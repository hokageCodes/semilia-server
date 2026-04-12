import express from 'express';
import { initializePaystackPayment, payOrder } from '../controllers/paystackController';
import { paystackWebhook } from '../controllers/paystackWebhookController';

const router = express.Router();

// POST /api/paystack/initialize
router.post('/initialize', initializePaystackPayment);

// POST /api/paystack/pay-order — pay for an existing international order once fee is confirmed
router.post('/pay-order', payOrder);

// Paystack Webhook endpoint
router.post('/webhook', express.raw({ type: 'application/json' }), paystackWebhook);

export default router;
