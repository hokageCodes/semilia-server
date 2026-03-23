import crypto from 'crypto';
import { Request, Response } from 'express';
import Order from '../models/Order';
import Product from '../models/Product';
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
    return res.status(401).json({ message: 'Invalid signature' });
  }
  const event = JSON.parse(req.body.toString());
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
          // Deduct stock for each item (variant-aware)
          for (const item of order.items) {
            const product = await Product.findById(item.productId);
            if (!product) continue;
            // Deduct from countInStock (global)
            if (typeof product.countInStock === 'number') {
              product.countInStock = Math.max(0, product.countInStock - item.quantity);
            }
            // Deduct from variant stock if applicable
            if (item.variant && product.variants && Array.isArray(product.variants)) {
              for (const variantDef of product.variants) {
                if (variantDef.options && Array.isArray(variantDef.options)) {
                  for (const option of variantDef.options) {
                    // Match by value (e.g., size or color)
                    if (
                      (item.variant[variantDef.name] &&
                        option.value === item.variant[variantDef.name]) &&
                      typeof option.stock === 'number'
                    ) {
                      option.stock = Math.max(0, option.stock - item.quantity);
                    }
                  }
                }
              }
            }
            await product.save();
          }
          order.paymentStatus = 'paid';
          order.orderStatus = 'processing';
          await order.save();

          // Send emails (non-blocking — don't fail webhook on email error)
          const customerEmail: string =
            (order as any).guestEmail ||
            verifyRes.data.data.customer?.email ||
            '';

          if (customerEmail) {
            const emailData = {
              orderId: order._id.toString(),
              customerEmail,
              customerName: (order.shippingAddress as any)?.fullName,
              items: order.items,
              totalPrice: order.totalPrice,
              shippingFee: order.shippingFee,
              shippingFeePending: order.shippingFeePending,
              discount: order.discount,
              shippingAddress: order.shippingAddress,
              deliveryMode: order.deliveryMode,
              note: (order as any).note,
              reference,
            };
            Promise.all([
              sendOrderConfirmationEmail(emailData),
              sendAdminOrderNotification(emailData),
            ]).catch((emailErr) => console.error('Email send failed:', emailErr));
          }
        }
      }
    } catch (err) {
      return res.status(500).json({ message: 'Verification failed' });
    }
  }
  res.sendStatus(200);
};
