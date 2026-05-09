import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { AUTH_COOKIE_NAME } from '../utils/authCookie';

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    const token =
        req.header('Authorization')?.replace('Bearer ', '') ||
        (req.cookies?.[AUTH_COOKIE_NAME] as string | undefined);

    if (!token) {
        return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
        const user = await User.findById((decoded as any).id).select('+emailVerified');

        if (!user) {
            return res.status(401).json({ message: 'Invalid token.' });
        }

        if (!user.emailVerified) {
            return res.status(401).json({ message: 'Email not verified.', needsVerification: true });
        }

        (req as any).user = user;
        next();
    } catch {
        return res.status(401).json({ message: 'Invalid token.' });
    }
};

// Middleware to check for admin or shop owner role
export const adminMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admins only.' });
    }
    next();
};
