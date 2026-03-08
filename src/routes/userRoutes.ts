import { Router } from 'express';
import {
    getUserProfile,
    updateUserProfile,
    deleteUser,
    getAllCustomers,
    getCustomerById,
    updateCustomer,
    deleteCustomer,
} from '../controllers/userController';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Admin: Customer CRUD
router.get('/admin/all', authMiddleware, adminMiddleware, getAllCustomers);
router.get('/admin/:id', authMiddleware, adminMiddleware, getCustomerById);
router.put('/admin/:id', authMiddleware, adminMiddleware, updateCustomer);
router.delete('/admin/:id', authMiddleware, adminMiddleware, deleteCustomer);

// User: Own profile
router.get('/profile', authMiddleware, getUserProfile);
router.put('/profile', authMiddleware, updateUserProfile);
router.delete('/account', authMiddleware, deleteUser);

export default router;
