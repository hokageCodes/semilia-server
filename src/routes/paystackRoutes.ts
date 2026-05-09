import express from 'express';
import { initializePaystackPayment, payOrder, verifyPaystackPayment } from '../controllers/paystackController';
import { paystackRateLimit } from '../middleware/security';

const router = express.Router();

router.use(paystackRateLimit);

// POST /api/paystack/initialize
router.post('/initialize', initializePaystackPayment);

// POST /api/paystack/verify — verify a completed payment and mark order as paid immediately
router.post('/verify', verifyPaystackPayment);

// POST /api/paystack/pay-order — pay for an existing international order once fee is confirmed
router.post('/pay-order', payOrder);

// NOTE: /webhook is NOT registered here — it is mounted early in app.ts (before
// express.json) so that express.raw captures the raw Buffer needed for HMAC verification.

export default router;
