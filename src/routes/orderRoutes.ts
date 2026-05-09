import { Router } from 'express';
import { getOrderHistory, checkoutOrder, getAllOrders, updateOrderStatus, deleteOrder, getMyOrderById, guestCheckoutOrder, trackOrder } from '../controllers/orderController';
import { adminMiddleware, authMiddleware } from '../middleware/authMiddleware';
import { guestCheckoutLimit, publicLookupRateLimit } from '../middleware/security';

const router = Router();

// Admin endpoints
router.get('/admin/all', authMiddleware, adminMiddleware, getAllOrders);
router.patch('/admin/:orderId', authMiddleware, adminMiddleware, updateOrderStatus);
router.delete('/admin/:orderId', authMiddleware, adminMiddleware, deleteOrder);

// Route to create a new order (checkout)
router.post('/checkout', authMiddleware, checkoutOrder);

// Guest checkout (no auth required — rate limited by IP + per-email)
router.post('/guest-checkout', guestCheckoutLimit, guestCheckoutOrder);

// Public: Track order by order number (no auth required)
router.get('/track/:orderId', publicLookupRateLimit, trackOrder);

// Route to get order history for a user
router.get('/', authMiddleware, getOrderHistory);

// Route to get a single order by ID
router.get('/:orderId', authMiddleware, getMyOrderById);

export default router;
