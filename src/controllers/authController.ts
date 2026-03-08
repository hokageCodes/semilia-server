import { Request, Response, NextFunction } from 'express';
import { registerUser, loginUser } from '../services/authService';
import { userRegistrationSchema, userLoginSchema } from '../utils/validators';
import { ValidationError } from '../utils/CustomError';

export const register = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = userRegistrationSchema.safeParse(req.body);
        if (!parsed.success) {
            const message = parsed.error.issues.map(e => e.message).join(', ');
            return next(new ValidationError(message));
        }
        const user = await registerUser(parsed.data);
        res.status(201).json({
            status: 'success',
            message: 'Account created successfully',
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = userLoginSchema.safeParse(req.body);
        if (!parsed.success) {
            const message = parsed.error.issues.map(e => e.message).join(', ');
            return next(new ValidationError(message));
        }
        const { email, password } = parsed.data;
        const { token, user } = await loginUser(email, password);
        res.status(200).json({
            status: 'success',
            message: 'Login successful',
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        next(error);
    }
};
