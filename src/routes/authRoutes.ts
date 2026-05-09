
import { Router } from 'express';
import { register, login, adminLogin, resendWelcome, verifyEmail, resendVerification } from '../controllers/authController';
import { authMiddleware } from '../middleware/authMiddleware';
import { authRateLimit } from '../middleware/security';
import { clearAuthCookie } from '../utils/authCookie';

const router = Router();

// Resend welcome email
router.post('/resend-welcome', authRateLimit, resendWelcome);

// Registration and login (rate-limited)
router.post('/register', authRateLimit, register);
router.post('/verify-email', authRateLimit, verifyEmail);
router.post('/resend-verification', authRateLimit, resendVerification);
router.post('/login', authRateLimit, login);
router.post('/admin/login', authRateLimit, adminLogin);

// Authenticated user info (never expose password hash)
router.get('/me', authMiddleware, (req, res) => {
	const u = (req as any).user;
	res.json({
		user: {
			_id: u._id,
			name: u.name,
			email: u.email,
			role: u.role,
			addresses: u.addresses,
			emailVerified: u.emailVerified,
		},
	});
});

// Clears httpOnly auth cookie (no auth required — safe clear even if JWT expired)
router.post('/logout', (_req, res) => {
	clearAuthCookie(res);
	res.json({ message: 'Logged out successfully' });
});

export default router;