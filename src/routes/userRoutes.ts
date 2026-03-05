import { Router } from 'express';
import { getUserProfile, updateUserProfile, deleteUser } from '../controllers/userController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Get user profile
router.get('/profile', authMiddleware, getUserProfile);

// Update user profile
router.put('/profile', authMiddleware, updateUserProfile);

// Delete user account
router.delete('/account', authMiddleware, deleteUser);

export default router;