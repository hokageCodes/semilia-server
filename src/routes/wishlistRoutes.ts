import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { addToWishlist, removeFromWishlist, getWishlist, getPublicWishlist } from '../controllers/wishlistController';

const router = Router();

router.post('/add', authMiddleware, addToWishlist);
router.delete('/remove', authMiddleware, removeFromWishlist);
router.get('/', authMiddleware, getWishlist);
router.get('/:userId/public', getPublicWishlist);

export default router;
