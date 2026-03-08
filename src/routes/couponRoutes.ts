import express from 'express';
import {
  createCoupon,
  getAllCoupons,
  deleteCoupon,
  validateCoupon
} from '../controllers/couponController';
import { authMiddleware as authenticate, adminMiddleware as authorizeAdmin } from '../middleware/authMiddleware';

const router = express.Router();

// Admin routes
router.post('/', authenticate, authorizeAdmin, createCoupon);
router.get('/', authenticate, authorizeAdmin, getAllCoupons);
router.delete('/:id', authenticate, authorizeAdmin, deleteCoupon);

// User route
router.post('/validate', authenticate, validateCoupon);

export default router;
