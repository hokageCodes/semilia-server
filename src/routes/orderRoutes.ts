import { Router } from 'express';
import { createOrder, getOrderHistory, checkoutOrder, getAllOrders, updateOrderStatus, deleteOrder } from '../controllers/orderController';
import { adminMiddleware, authMiddleware } from '../middleware/authMiddleware';
// Admin endpoints
router.get('/admin/all', authMiddleware, adminMiddleware, getAllOrders);
router.patch('/admin/:orderId', authMiddleware, adminMiddleware, updateOrderStatus);
router.delete('/admin/:orderId', authMiddleware, adminMiddleware, deleteOrder);
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Route to create a new order (checkout)
router.post('/checkout', authMiddleware, checkoutOrder);

// Route to get order history for a user
router.get('/', authMiddleware, getOrderHistory);

export default router;