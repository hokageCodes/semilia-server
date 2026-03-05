import { Router } from 'express';
import { addToCart, updateCartItem, removeCartItem, getCart } from '../controllers/cartController';
router.get('/', authMiddleware, getCart);
router.delete('/remove', authMiddleware, removeCartItem);
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

router.post('/add', authMiddleware, addToCart);
router.put('/update', authMiddleware, updateCartItem);

export default router;
