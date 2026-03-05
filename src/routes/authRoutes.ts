import { Router } from 'express';
import { register, login } from '../controllers/authController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();


// Registration and login
router.post('/register', register);
router.post('/login', login);

// Authenticated user info
router.get('/me', authMiddleware, (req, res) => {
	res.json({ user: (req as any).user });
});

// Logout (client should just delete token, but endpoint for completeness)
router.post('/logout', authMiddleware, (req, res) => {
	// No server-side session to destroy for JWT, but can be extended for blacklisting
	res.json({ message: 'Logged out successfully' });
});

export default router;