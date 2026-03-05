import express from 'express';
import { initializePaystackPayment } from '../controllers/paystackController';
import { paystackWebhook } from '../controllers/paystackWebhookController';

const router = express.Router();

// POST /api/paystack/initialize
router.post('/initialize', initializePaystackPayment);

// Paystack Webhook endpoint
router.post('/webhook', express.raw({ type: 'application/json' }), paystackWebhook);

export default router;
