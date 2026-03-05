import { Request, Response } from 'express';
import { registerUser, loginUser } from '../services/authService';
import { userRegistrationSchema, userLoginSchema } from '../utils/validators';

export const register = async (req: Request, res: Response) => {
    try {
        const parsed = userRegistrationSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ message: parsed.error.issues.map(e => e.message).join(', ') });
        }
        const user = await registerUser(parsed.data);
        res.status(201).json({ message: 'User registered successfully', user });
    } catch (error) {
        res.status(400).json({ message: error instanceof Error ? error.message : 'Unknown error' });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const parsed = userLoginSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ message: parsed.error.issues.map(e => e.message).join(', ') });
        }
        const { email, password } = parsed.data;
        const { token, user } = await loginUser(email, password);
        res.status(200).json({ message: 'Login successful', token, user });
    } catch (error) {
        res.status(401).json({ message: error instanceof Error ? error.message : 'Unknown error' });
    }
};