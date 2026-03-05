import { Router } from 'express';
import { createOrder, getOrderHistory } from '../controllers/orderController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Route to create a new order
router.post('/', authMiddleware, createOrder);

// Route to get order history for a user
router.get('/', authMiddleware, getOrderHistory);

export default router;