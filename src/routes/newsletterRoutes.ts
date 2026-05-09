import { Router } from 'express';
import {
    subscribe,
    unsubscribe,
    getMyNewsletterStatus,
    getAllSubscribers,
    deleteSubscriber,
    exportCSV,
} from '../controllers/newsletterController';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware';
import { authRateLimit } from '../middleware/security';

const router = Router();

// Public
router.post('/subscribe', authRateLimit, subscribe);
router.post('/unsubscribe', authRateLimit, unsubscribe);
router.get('/me-status', authMiddleware, getMyNewsletterStatus);

// Admin-protected
router.get('/', authMiddleware, adminMiddleware, getAllSubscribers);
router.get('/export', authMiddleware, adminMiddleware, exportCSV);
router.delete('/:id', authMiddleware, adminMiddleware, deleteSubscriber);

export default router;
