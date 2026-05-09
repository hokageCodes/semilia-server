import axios from 'axios';
import { Request, Response } from 'express';
import Order from '../models/Order';
import User from '../models/User';
import { orderIdFromPaystackTx } from '../utils/paystackMetadata';

/** Same response for missing order + email mismatch — reduces order/email enumeration. */
const PAYMENT_INIT_DENIED =
  'Could not start payment. Check the order ID and the email address used at checkout.';

// ── Shared helper ──────────────────────────────────────────────────────────────

/** Resolve the canonical email for an order (registered user or guest). */
async function resolveOrderEmail(order: any): Promise<string | undefined> {
  if (order.guestEmail) return order.guestEmail;
  if (order.userId) {
    const user = await User.findById(order.userId).select('email').lean();
    return (user as any)?.email;
  }
  return undefined;
}

/**
 * Verify a Paystack transaction reference and confirm the paid amount
 * matches the expected amount (in kobo).  Returns the verification
 * payload on success, throws on any mismatch.
 */
async function verifyWithPaystack(reference: string, expectedKobo: number) {
  const secret = process.env.PAYSTACK_SECRET_KEY!;
  const verifyRes = await axios.get(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${secret}` } },
  );

  const tx = verifyRes.data.data;

  if (tx.status !== 'success') {
    throw Object.assign(new Error('Payment not yet confirmed by Paystack'), { code: 'NOT_PAID' });
  }

  // Guard against underpayment: paid amount (kobo) must equal the order total.
  if (tx.amount < expectedKobo) {
    throw Object.assign(
      new Error(`Payment amount mismatch: paid ${tx.amount} kobo, expected ${expectedKobo} kobo`),
      { code: 'AMOUNT_MISMATCH' },
    );
  }

  return tx;
}

// ── POST /api/paystack/initialize ─────────────────────────────────────────────
// Amount is ALWAYS read from the order record in the database.
// The client must never be trusted to supply the payment amount.
export const initializePaystackPayment = async (req: Request, res: Response) => {
  try {
    const { email, orderId } = req.body;
    if (!email || !orderId) {
      return res.status(400).json({ message: 'email and orderId are required' });
    }

    const order = await Order.findById(orderId).lean();
    if (!order) return res.status(404).json({ message: PAYMENT_INIT_DENIED });
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'This order has already been paid' });
    }

    // Verify the caller owns this order — prevents one user paying for another's order
    const orderEmail = await resolveOrderEmail(order);
    if (!orderEmail || orderEmail.toLowerCase() !== email.toLowerCase().trim()) {
      return res.status(404).json({ message: PAYMENT_INIT_DENIED });
    }

    // Use the server-stored total — client-provided amount is intentionally ignored
    const paystackAmount = Math.round((order as any).totalPrice * 100);

    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email: orderEmail,
        amount: paystackAmount,
        metadata: { orderId: (order as any)._id.toString() },
        callback_url: process.env.PAYMENT_SUCCESS_URL,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return res.status(200).json(response.data);
  } catch (error: any) {
    console.error('[Paystack/initialize]', error?.response?.data || error.message);
    return res.status(500).json({ message: 'Error initializing payment' });
  }
};

// ── POST /api/paystack/verify ─────────────────────────────────────────────────
// Called by the client on the order-success page so the order is marked paid
// immediately without waiting for the webhook.
// Validates: reference is genuine, reference belongs to this orderId, amount matches.
export const verifyPaystackPayment = async (req: Request, res: Response) => {
  try {
    const { reference, orderId } = req.body;
    if (!reference || !orderId) {
      return res.status(400).json({ message: 'reference and orderId are required' });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const expectedKobo = Math.round(order.totalPrice * 100);

    let tx: any;
    try {
      tx = await verifyWithPaystack(reference, expectedKobo);
    } catch (err: any) {
      if (err.code === 'NOT_PAID') {
        return res.status(402).json({ message: 'Payment not yet confirmed by Paystack' });
      }
      if (err.code === 'AMOUNT_MISMATCH') {
        console.error('[verifyPayment] Amount mismatch:', err.message, { orderId });
        return res.status(402).json({ message: 'Payment amount does not match order total' });
      }
      throw err;
    }

    // Ensure this reference was issued for this specific order — prevents a ₦1
    // payment reference from being used to mark a ₦50,000 order as paid.
    const metaOrderId = orderIdFromPaystackTx(tx);
    if (!metaOrderId) {
      console.error('[verifyPayment] Missing orderId in Paystack transaction metadata', { orderId });
      return res.status(403).json({ message: 'This payment reference does not belong to the specified order' });
    }
    if (metaOrderId !== orderId) {
      console.error('[verifyPayment] Reference/order mismatch:', { metaOrderId, orderId });
      return res.status(403).json({ message: 'This payment reference does not belong to the specified order' });
    }

    // Idempotent update
    if (order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid';
      order.orderStatus = 'processing';
      await order.save();
    }

    const orderPublic = {
      _id: order._id.toString(),
      orderNumber: order.orderNumber,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      totalPrice: order.totalPrice,
    };
    res.status(200).json({ status: 'success', order: orderPublic });
  } catch (err: any) {
    console.error('[verifyPayment]', err?.response?.data || err.message);
    res.status(500).json({ message: 'Verification failed' });
  }
};

// ── POST /api/paystack/pay-order ──────────────────────────────────────────────
// Initialize payment for an existing order (international customers paying after
// admin confirms shipping fee).  Amount is always read from the order record.
export const payOrder = async (req: Request, res: Response) => {
  try {
    const { orderId, email } = req.body;
    if (!orderId || !email || typeof email !== 'string') {
      return res.status(400).json({ message: 'orderId and email are required' });
    }

    const order = await Order.findById(orderId).lean();
    if (!order) return res.status(404).json({ message: PAYMENT_INIT_DENIED });
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'This order has already been paid' });
    }
    if (order.shippingFeePending) {
      return res.status(400).json({ message: 'Shipping fee has not been confirmed yet. Please wait for our team to confirm it.' });
    }

    const orderEmail = await resolveOrderEmail(order);
    if (!orderEmail || orderEmail.toLowerCase() !== email.toLowerCase().trim()) {
      return res.status(404).json({ message: PAYMENT_INIT_DENIED });
    }

    const paystackAmount = Math.round((order as any).totalPrice * 100);
    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email: orderEmail,
        amount: paystackAmount,
        metadata: { orderId: (order as any)._id.toString() },
        callback_url: process.env.PAYMENT_SUCCESS_URL,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return res.status(200).json(response.data);
  } catch (error: any) {
    console.error('[payOrder]', error?.response?.data || error.message);
    return res.status(500).json({ message: 'Error initializing payment' });
  }
};
