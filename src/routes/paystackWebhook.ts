import { Router } from 'express';
import { paystackWebhook } from '../controllers/paystackWebhookController';

const router = Router();

// Paystack webhook endpoint
// Mounted at /api/paystack/webhook in app.ts — route matches '/' relative to that prefix
router.post('/', paystackWebhook);

export default router;
