import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { addToCart, updateCartItem, removeCartItem, getCart, clearCart } from '../controllers/cartController';

const router = Router();

router.get('/', authMiddleware, getCart);
router.post('/add', authMiddleware, addToCart);
router.put('/update', authMiddleware, updateCartItem);
router.delete('/remove', authMiddleware, removeCartItem);
router.delete('/', authMiddleware, clearCart);

export default router;
