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
    console.error('[Webhook] Invalid signature', { received: req.headers['x-paystack-signature'], computed: hash });
    return res.status(401).json({ message: 'Invalid signature' });
  }
  const event = JSON.parse(req.body.toString());
  console.log('[Webhook] Event received:', event.event, event.data.reference);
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
