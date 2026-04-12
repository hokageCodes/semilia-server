import axios from 'axios';
import { Request, Response } from 'express';
import Order from '../models/Order';
import User from '../models/User';

// Initialize Paystack payment
export const initializePaystackPayment = async (req: Request, res: Response) => {
  try {
    let { email, amount, orderId } = req.body;
    if (!email || !amount || !orderId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    amount = Number(amount);
    if (isNaN(amount) || amount <= 0) {
      return res.status(400).json({ message: 'Invalid amount' });
    }
    // Ensure amount is a number, multiply by 100, and round to integer (Paystack expects integer kobo)
    const paystackAmount = Math.round(Number(amount) * 100);
    if (!Number.isInteger(paystackAmount) || paystackAmount <= 0) {
      return res.status(400).json({ message: 'Invalid Paystack amount', debug: { amount, paystackAmount } });
    }
    // Log for debugging
    console.log('[Paystack Init]', { email, amount, orderId, paystackAmount, callback_url: process.env.PAYMENT_SUCCESS_URL });
    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email,
        amount: paystackAmount,
        metadata: { orderId },
        callback_url: process.env.PAYMENT_SUCCESS_URL,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return res.status(200).json(response.data);
  } catch (error: any) {
    // Log error detail for debugging
    console.error('[Paystack Error]', error?.response?.data || error.message);
    return res.status(500).json({ message: 'Error initializing payment', error: error?.response?.data || error.message });
  }
};

// POST /api/paystack/verify — verify a completed payment and immediately mark the order as paid
// Called by the client on the order-success page so the order appears paid before webhook arrives
export const verifyPaystackPayment = async (req: Request, res: Response) => {
  try {
    const { reference, orderId } = req.body;
    if (!reference || !orderId) {
      return res.status(400).json({ message: 'reference and orderId are required' });
    }

    const secret = process.env.PAYSTACK_SECRET_KEY!;
    const verifyRes = await axios.get(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${secret}` },
    });

    if (verifyRes.data.data.status !== 'success') {
      return res.status(402).json({ message: 'Payment not yet confirmed by Paystack' });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Idempotent: only update if not already paid
    if (order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid';
      order.orderStatus = 'processing';
      await order.save();
    }

    res.status(200).json({ status: 'success', order });
  } catch (err: any) {
    console.error('[verifyPayment] Error:', err?.response?.data || err.message);
    res.status(500).json({ message: 'Verification failed' });
  }
};

// POST /api/paystack/pay-order — initialize payment for an existing order (used by international customers)
export const payOrder = async (req: Request, res: Response) => {
  try {
    const { orderId, email } = req.body;
    if (!orderId || !email || typeof email !== 'string') {
      return res.status(400).json({ message: 'orderId and email are required' });
    }

    const order = await Order.findById(orderId).lean();
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.paymentStatus === 'paid') return res.status(400).json({ message: 'This order has already been paid' });
    if (order.shippingFeePending) return res.status(400).json({ message: 'Shipping fee has not been confirmed yet. Please wait for our team to confirm it.' });

    // Verify the provided email matches the order owner — prevents anyone with an orderId from paying
    let orderEmail: string | undefined;
    if (order.guestEmail) {
      orderEmail = order.guestEmail;
    } else if (order.userId) {
      const user = await User.findById(order.userId).select('email').lean();
      orderEmail = (user as any)?.email;
    }
    if (!orderEmail || orderEmail.toLowerCase() !== email.toLowerCase().trim()) {
      return res.status(403).json({ message: 'The email address does not match this order' });
    }

    const paystackAmount = Math.round(order.totalPrice * 100);
    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email: orderEmail,
        amount: paystackAmount,
        metadata: { orderId: order._id.toString() },
        callback_url: process.env.PAYMENT_SUCCESS_URL,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return res.status(200).json(response.data);
  } catch (error: any) {
    console.error('[payOrder Error]', error?.response?.data || error.message);
    return res.status(500).json({ message: 'Error initializing payment' });
  }
};
