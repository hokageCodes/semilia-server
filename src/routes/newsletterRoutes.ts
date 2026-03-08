import { Router } from 'express';
import {
    subscribe,
    getAllSubscribers,
    deleteSubscriber,
    exportCSV,
} from '../controllers/newsletterController';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware';
import { authRateLimit } from '../middleware/security';

const router = Router();

// Public — rate-limited to prevent spam
router.post('/subscribe', authRateLimit, subscribe);

// Admin-protected
router.get('/', authMiddleware, adminMiddleware, getAllSubscribers);
router.get('/export', authMiddleware, adminMiddleware, exportCSV);
router.delete('/:id', authMiddleware, adminMiddleware, deleteSubscriber);

export default router;
