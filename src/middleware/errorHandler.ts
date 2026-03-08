import { Request, Response, NextFunction } from 'express';
import { CustomError } from '../utils/CustomError';

const isDev = process.env.NODE_ENV !== 'production';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const errorHandler = (err: any, req: Request, res: Response, _next: NextFunction) => {
    // ─── Dev logging (full detail) ───────────────────────────────────────────
    if (isDev) {
        console.error(`\n[ERROR] ${req.method} ${req.originalUrl}`);
        console.error('  Message :', err.message);
        if (err.code)       console.error('  Code    :', err.code);
        if (err.keyValue)   console.error('  KeyValue:', err.keyValue);
        if (err.stack)      console.error('  Stack   :', err.stack);
    } else {
        console.error(`[ERROR] ${req.method} ${req.originalUrl} — ${err.message}`);
    }

    // ─── MongoDB duplicate key (e.g. unique email) ───────────────────────────
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0] ?? 'field';
        const userMessage = field === 'email'
            ? 'An account with this email address already exists.'
            : `This ${field} is already taken.`;
        return res.status(409).json({
            status: 'error',
            statusCode: 409,
            message: userMessage,
            ...(isDev && { devDetail: err.message, keyValue: err.keyValue }),
        });
    }

    // ─── Mongoose schema validation errors ───────────────────────────────────
    if (err.name === 'ValidationError' && err.errors) {
        const messages = Object.values(err.errors as Record<string, { message: string }>)
            .map(e => e.message)
            .join(', ');
        return res.status(400).json({
            status: 'error',
            statusCode: 400,
            message: messages || 'Validation failed',
            ...(isDev && { devDetail: err.message }),
        });
    }

    // ─── JWT errors ───────────────────────────────────────────────────────────
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            status: 'error',
            statusCode: 401,
            message: 'Invalid session. Please sign in again.',
            ...(isDev && { devDetail: err.message }),
        });
    }

    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            status: 'error',
            statusCode: 401,
            message: 'Your session has expired. Please sign in again.',
            ...(isDev && { devDetail: err.message }),
        });
    }

    // ─── Zod parse errors that escape controllers ─────────────────────────────
    if (err.name === 'ZodError') {
        const messages = (err.issues ?? []).map((i: { message: string }) => i.message).join(', ');
        return res.status(400).json({
            status: 'error',
            statusCode: 400,
            message: messages || 'Invalid request data',
            ...(isDev && { devDetail: err.message }),
        });
    }

    // ─── Our CustomError (ValidationError, NotFoundError, etc.) ──────────────
    if (err instanceof CustomError) {
        return res.status(err.statusCode).json({
            status: 'error',
            statusCode: err.statusCode,
            message: err.message,
        });
    }

    // ─── Fallback ─────────────────────────────────────────────────────────────
    const statusCode = typeof err.statusCode === 'number' ? err.statusCode : 500;
    return res.status(statusCode).json({
        status: 'error',
        statusCode,
        message: isDev ? err.message : 'Something went wrong. Please try again later.',
        ...(isDev && { stack: err.stack }),
    });
};

export default errorHandler;
