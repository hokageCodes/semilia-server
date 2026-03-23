import { Router } from 'express';
import { getOrderHistory, checkoutOrder, getAllOrders, updateOrderStatus, deleteOrder, getMyOrderById, guestCheckoutOrder } from '../controllers/orderController';
import { adminMiddleware, authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Admin endpoints
router.get('/admin/all', authMiddleware, adminMiddleware, getAllOrders);
router.patch('/admin/:orderId', authMiddleware, adminMiddleware, updateOrderStatus);
router.delete('/admin/:orderId', authMiddleware, adminMiddleware, deleteOrder);

// Route to create a new order (checkout)
router.post('/checkout', authMiddleware, checkoutOrder);

// Guest checkout (no auth required)
router.post('/guest-checkout', guestCheckoutOrder);

// Route to get order history for a user
router.get('/', authMiddleware, getOrderHistory);

// Route to get a single order by ID
router.get('/:orderId', authMiddleware, getMyOrderById);

export default router;
