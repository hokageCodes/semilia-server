import express from 'express';
import { initializePaystackPayment, payOrder, verifyPaystackPayment } from '../controllers/paystackController';
import { paystackWebhook } from '../controllers/paystackWebhookController';

const router = express.Router();

// POST /api/paystack/initialize
router.post('/initialize', initializePaystackPayment);

// POST /api/paystack/verify — verify a completed payment and mark order as paid immediately
router.post('/verify', verifyPaystackPayment);

// POST /api/paystack/pay-order — pay for an existing international order once fee is confirmed
router.post('/pay-order', payOrder);

// Paystack Webhook endpoint
router.post('/webhook', express.raw({ type: 'application/json' }), paystackWebhook);

export default router;
