import crypto from 'crypto';
import { Request, Response } from 'express';
import Order from '../models/Order';
import User from '../models/User';
import axios from 'axios';
import { sendOrderConfirmationEmail, sendAdminOrderNotification } from '../services/emailService';

// Paystack Webhook Handler
export const paystackWebhook = async (req: Request, res: Response) => {
  const secret = process.env.PAYSTACK_SECRET_KEY as string;
  // req.body is a raw Buffer (express.raw middleware) — hash it directly
  const hash = crypto.createHmac('sha512', secret)
    .update(req.body)
    .digest('hex');
  if (hash !== req.headers['x-paystack-signature']) {
    // Return 200 so Paystack stops retrying — an invalid signature is a
    // spoofed/misconfigured request, not a transient server error.
    console.error('[Webhook] Invalid signature — possible spoofed request');
    return res.status(200).json({ received: true });
  }
  const event = JSON.parse(req.body.toString());
  console.log('[Webhook] Event received:', event.event, event.data.reference);
  if (event.event === 'charge.success') {
    const reference = event.data.reference;
    // Verify transaction with Paystack
    try {
      const verifyRes = await axios.get(`https://api.paystack.co/transaction/verify/${reference}`,
        { headers: { Authorization: `Bearer ${secret}` } });
      const tx = verifyRes.data.data;
      if (tx.status === 'success') {
        // Idempotency: Only update if not already paid
        const order = await Order.findOne({ _id: event.data.metadata.orderId });
        if (order && order.paymentStatus !== 'paid') {
          // Guard against underpayment: reject if paid amount is less than order total.
          // An attacker could craft a charge.success webhook with a valid orderId but
          // a ₦1 payment by calling Paystack's API directly or using another terminal.
          const paidKobo = tx.amount;
          const expectedKobo = Math.round(order.totalPrice * 100);
          if (paidKobo < expectedKobo) {
            console.error(`[Webhook] Amount mismatch for order ${order._id}: paid ${paidKobo} kobo, expected ${expectedKobo} kobo`);
            return res.status(200).json({ received: true });
          }
          order.paymentStatus = 'paid';
          order.orderStatus = 'processing';
          await order.save();
          console.log('[Webhook] Order marked as paid:', order._id);

          // Resolve customer email: guest email > registered user DB lookup > Paystack fallback
          let customerEmail: string = (order as any).guestEmail || '';
          if (!customerEmail && order.userId) {
            const user = await User.findById(order.userId).select('email').lean();
            customerEmail = (user as any)?.email || '';
          }
          if (!customerEmail) {
            customerEmail = verifyRes.data.data.customer?.email || '';
          }

          if (customerEmail) {
            // International orders already got "Order Confirmed" at placement —
            // use "Payment Received" subject so the customer isn't confused by a duplicate
            const isInternational = order.deliveryMode === 'international';
            const emailData = {
              orderId: order._id.toString(),
              customerEmail,
              customerName: (order.shippingAddress as any)?.fullName,
              items: order.items,
              totalPrice: order.totalPrice,
              shippingFee: order.shippingFee,
              shippingFeePending: false,
              discount: order.discount,
              shippingAddress: order.shippingAddress,
              deliveryMode: order.deliveryMode,
              note: (order as any).note,
              reference,
              ...(isInternational && {
                subjectOverride: `Payment Received — ${order._id.toString().slice(-8).toUpperCase()}`,
              }),
            };
            Promise.all([
              sendOrderConfirmationEmail(emailData),
              sendAdminOrderNotification(emailData),
            ])
              .then(() => console.log('[Webhook] Emails sent for order', order._id))
              .catch((emailErr) => console.error('[Webhook] Email send failed:', emailErr));
          }
        }
      }
    } catch (err) {
      console.error('[Webhook] Verification failed:', err);
      return res.status(500).json({ message: 'Verification failed' });
    }
  }
  res.sendStatus(200);
};
