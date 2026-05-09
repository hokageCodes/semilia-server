import crypto from 'crypto';
import { Request, Response } from 'express';
import Order from '../models/Order';
import User from '../models/User';
import axios from 'axios';
import { sendOrderConfirmationEmail, sendAdminOrderNotification } from '../services/emailService';
import { orderIdFromPaystackTx } from '../utils/paystackMetadata';

const isDev = process.env.NODE_ENV !== 'production';

// Paystack Webhook Handler
export const paystackWebhook = async (req: Request, res: Response) => {
  const secret = process.env.PAYSTACK_SECRET_KEY as string;
  // req.body is a raw Buffer (express.raw middleware) — hash it directly
  const hash = crypto.createHmac('sha512', secret)
    .update(req.body)
    .digest('hex');
  if (hash !== req.headers['x-paystack-signature']) {
    console.error('[Webhook] Invalid signature — possible spoofed request');
    // Non-production: fail closed so misconfiguration is obvious. Production: 200 stops Paystack retries.
    if (process.env.NODE_ENV !== 'production') {
      return res.status(401).json({ message: 'Invalid webhook signature' });
    }
    return res.status(200).json({ received: true });
  }

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(req.body.toString());
  } catch {
    console.error('[Webhook] Invalid JSON body');
    return res.status(200).json({ received: true });
  }

  if (isDev && event.event) {
    console.log('[Webhook] Event received:', event.event, event.data?.reference);
  }

  if (event.event === 'charge.success') {
    const reference = event.data?.reference;
    if (!reference) {
      return res.status(200).json({ received: true });
    }
    try {
      const verifyRes = await axios.get(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${secret}` } },
      );
      const tx = verifyRes.data.data;
      if (tx.status !== 'success') {
        return res.status(200).json({ received: true });
      }

      // Always take order id from Paystack-verified transaction metadata, not the raw event
      // (event payload is not trusted until signature passes, but verify response is canonical).
      const metaOrderId = orderIdFromPaystackTx(tx);
      if (!metaOrderId) {
        console.error('[Webhook] Missing orderId in verified transaction metadata', { reference });
        return res.status(200).json({ received: true });
      }

      const order = await Order.findById(metaOrderId);
      if (order && order.paymentStatus !== 'paid') {
        const paidKobo = tx.amount;
        const expectedKobo = Math.round(order.totalPrice * 100);
        if (paidKobo < expectedKobo) {
          console.error(
            `[Webhook] Amount mismatch for order ${order._id}: paid ${paidKobo} kobo, expected ${expectedKobo} kobo`,
          );
          return res.status(200).json({ received: true });
        }
        order.paymentStatus = 'paid';
        order.orderStatus = 'processing';
        await order.save();
        if (isDev) {
          console.log('[Webhook] Order marked as paid:', order._id);
        }

        let customerEmail: string = (order as any).guestEmail || '';
        if (!customerEmail && order.userId) {
          const user = await User.findById(order.userId).select('email').lean();
          customerEmail = (user as any)?.email || '';
        }
        if (!customerEmail) {
          customerEmail = verifyRes.data.data.customer?.email || '';
        }

        if (customerEmail) {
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
            .then(() => {
              if (isDev) console.log('[Webhook] Emails sent for order', order._id);
            })
            .catch((emailErr) => console.error('[Webhook] Email send failed:', emailErr));
        }
      }
    } catch (err) {
      console.error('[Webhook] Verification failed:', err);
      return res.status(500).json({ message: 'Verification failed' });
    }
  }
  res.sendStatus(200);
};
