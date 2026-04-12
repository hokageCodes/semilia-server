
import { Router } from 'express';
import { register, login, adminLogin, resendWelcome, verifyEmail, resendVerification } from '../controllers/authController';
import { authMiddleware } from '../middleware/authMiddleware';
import { authRateLimit } from '../middleware/security';

const router = Router();

// Resend welcome email
router.post('/resend-welcome', authRateLimit, resendWelcome);

// Registration and login (rate-limited)
router.post('/register', authRateLimit, register);
router.post('/verify-email', authRateLimit, verifyEmail);
router.post('/resend-verification', authRateLimit, resendVerification);
router.post('/login', authRateLimit, login);
router.post('/admin/login', authRateLimit, adminLogin);

// Authenticated user info
router.get('/me', authMiddleware, (req, res) => {
	res.json({ user: (req as any).user });
});

// Logout (client should just delete token, but endpoint for completeness)
router.post('/logout', authMiddleware, (_req, res) => {
	// No server-side session to destroy for JWT, but can be extended for blacklisting
	res.json({ message: 'Logged out successfully' });
});

export default router;