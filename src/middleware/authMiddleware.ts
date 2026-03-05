// Middleware to check for admin or shop owner role
import { NextFunction, Request, Response } from 'express';
// ...existing code...

export const adminMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user || (user.role !== 'admin' && user.role !== 'shopOwner')) {
        return res.status(403).json({ message: 'Access denied. Admins or shop owners only.' });
    }
    next();
};
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
        return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
        const user = await User.findById((decoded as any).id);

        if (!user) {
            return res.status(401).json({ message: 'Invalid token.' });
        }

        (req as any).user = user;
        next();
    } catch (error) {
        return res.status(400).json({ message: 'Invalid token.' });
    }
};