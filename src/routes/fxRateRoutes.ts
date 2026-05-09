import { Router } from 'express';
import { getFxRates, updateFxRates } from '../controllers/fxRateController';
import { adminMiddleware, authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Public: read current FX rates
router.get('/', getFxRates);

// Admin: safely update current FX rates
router.put('/admin', authMiddleware, adminMiddleware, updateFxRates);

export default router;
