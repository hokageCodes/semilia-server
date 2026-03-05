import crypto from 'crypto';
import { Request, Response } from 'express';
import Order from '../models/Order';
import axios from 'axios';

// Paystack Webhook Handler
export const paystackWebhook = async (req: Request, res: Response) => {
  const secret = process.env.PAYSTACK_SECRET_KEY as string;
  const hash = crypto.createHmac('sha512', secret)
    .update(JSON.stringify(req.body))
    .digest('hex');
  if (hash !== req.headers['x-paystack-signature']) {
    return res.status(401).json({ message: 'Invalid signature' });
  }
  const event = req.body;
  if (event.event === 'charge.success') {
    const reference = event.data.reference;
    // Verify transaction with Paystack
    try {
      const verifyRes = await axios.get(`https://api.paystack.co/transaction/verify/${reference}`,
        { headers: { Authorization: `Bearer ${secret}` } });
      if (verifyRes.data.data.status === 'success') {
        // Idempotency: Only update if not already paid
        const order = await Order.findOne({ _id: event.data.metadata.orderId });
        if (order && order.paymentStatus !== 'paid') {
          order.paymentStatus = 'paid';
          order.orderStatus = 'confirmed';
          await order.save();
        }
      }
    } catch (err) {
      return res.status(500).json({ message: 'Verification failed', error: err });
    }
  }
  res.sendStatus(200);
};
