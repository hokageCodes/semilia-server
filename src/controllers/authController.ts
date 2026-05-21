import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { registerUser, loginUser, generateVerificationCode } from '../services/authService';
import { sendWelcomeEmail, sendVerificationEmail } from '../utils/mailer';
import { userRegistrationSchema, userLoginSchema } from '../utils/validators';
import { ValidationError, CustomError } from '../utils/CustomError';
import { setAuthCookie, shouldIncludeJwtInResponseBody } from '../utils/authCookie';

function logAuthEmailFailure(label: string) {
    return (err: unknown) => {
        console.error(`[Auth] ${label}:`, err instanceof Error ? err.message : err);
    };
}

// POST /api/auth/register
export const register = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = userRegistrationSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new ValidationError(parsed.error.issues.map(e => e.message).join(', ')));
        }
        const { user, code } = await registerUser(parsed.data);
        // Must await on serverless (e.g. Vercel): the invocation freezes after res.json()
        // and fire-and-forget email sends never complete.
        try {
            await sendVerificationEmail(user.email, user.name || '', code);
        } catch (err) {
            logAuthEmailFailure('Verification email failed (register)')(err);
            return res.status(503).json({
                status: 'error',
                message:
                    'Account was created but we could not send the verification email. Please use "Resend code" from the login page.',
                email: user.email,
            });
        }
        res.status(201).json({
            status: 'success',
            message: 'Account created. Check your email for a verification code.',
            email: user.email,
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/verify-email
export const verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, code } = req.body;
        if (!email || !code) return res.status(400).json({ message: 'Email and code are required.' });

        const user = await User.findOne({ email: String(email).trim() })
            .collation({ locale: 'en', strength: 2 })
            .select('+emailVerificationCode +emailVerificationExpiry +emailVerified');

        // Use the same error for "no user" and "already verified" — don't reveal account state
        if (!user || user.emailVerified) {
            return res.status(400).json({ message: 'Invalid or expired code. Request a new one.' });
        }

        if (
            !user.emailVerificationCode ||
            user.emailVerificationCode !== String(code).trim() ||
            !user.emailVerificationExpiry ||
            user.emailVerificationExpiry < new Date()
        ) {
            return res.status(400).json({ message: 'Invalid or expired code. Request a new one.' });
        }

        user.emailVerified = true;
        user.emailVerificationCode = undefined;
        user.emailVerificationExpiry = undefined;
        await user.save();

        try {
            await sendWelcomeEmail(user.email, user.name || '');
        } catch (err) {
            logAuthEmailFailure('Welcome email failed')(err);
        }

        // Return token so the client can auto-login
        const secret = process.env.JWT_SECRET!;
        const token = jwt.sign(
            { id: user._id, email: user.email, role: user.role },
            secret,
            { expiresIn: '7d' },
        );
        setAuthCookie(res, token);
        res.status(200).json({
            status: 'success',
            message: 'Email verified.',
            ...(shouldIncludeJwtInResponseBody() && { token }),
            user: { _id: user._id, name: user.name, email: user.email, role: user.role },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/resend-verification
export const resendVerification = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: 'Email is required.' });

        // Always return 200 — never reveal whether an account exists or its verified state.
        // This prevents email enumeration via different response codes/messages.
        const GENERIC_OK = { status: 'success', message: 'If that email is registered and unverified, a new code has been sent.' };

        const user = await User.findOne({ email: String(email).trim() })
            .collation({ locale: 'en', strength: 2 })
            .select('+emailVerificationCode +emailVerificationExpiry +emailVerified');

        if (!user || user.emailVerified) {
            return res.status(200).json(GENERIC_OK);
        }

        const code = generateVerificationCode();
        user.emailVerificationCode = code;
        user.emailVerificationExpiry = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        try {
            await sendVerificationEmail(user.email, user.name || '', code);
        } catch (err) {
            logAuthEmailFailure('Verification email failed (resend)')(err);
        }
        res.status(200).json(GENERIC_OK);
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/login
export const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = userLoginSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new ValidationError(parsed.error.issues.map(e => e.message).join(', ')));
        }
        const { email, password } = parsed.data;
        const { token, user } = await loginUser(email, password);
        setAuthCookie(res, token);
        res.status(200).json({
            status: 'success',
            message: 'Login successful',
            ...(shouldIncludeJwtInResponseBody() && { token }),
            user: { _id: user._id, name: user.name, email: user.email, role: user.role },
        });
    } catch (error: any) {
        // Surface "needs verification" as a structured response so client can redirect
        if (error instanceof CustomError && error.statusCode === 403) {
            return res.status(403).json({
                message: error.message,
                needsVerification: true,
            });
        }
        next(error);
    }
};

// POST /api/auth/admin/login
export const adminLogin = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = userLoginSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new ValidationError(parsed.error.issues.map(e => e.message).join(', ')));
        }
        const { email, password } = parsed.data;
        const { token, user } = await loginUser(email, password);
        if (String(user.role ?? '').trim().toLowerCase() !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admins only.' });
        }
        setAuthCookie(res, token);
        res.status(200).json({
            status: 'success',
            message: 'Login successful',
            token,
            accessToken: token,
            user: { _id: user._id, name: user.name, email: user.email, role: user.role },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/resend-welcome
export const resendWelcome = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: 'Email is required' });
        const user = await User.findOne({ email: String(email).trim() }).collation({
            locale: 'en',
            strength: 2,
        });
        if (!user) return res.status(404).json({ message: 'User not found' });
        await sendWelcomeEmail(user.email, user.name || '');
        res.json({ status: 'success', message: 'Welcome email resent' });
    } catch (error) {
        next(error);
    }
};
