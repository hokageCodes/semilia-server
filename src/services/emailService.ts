import { sendMail } from '../utils/mailer';
import { orderConfirmationTemplate } from '../emailTemplates/orderConfirmation';
import { orderPendingPaymentTemplate } from '../emailTemplates/orderPendingPayment';
import { orderStatusUpdateTemplate, orderStatusUpdateSubject } from '../emailTemplates/orderStatusUpdate';

const CLIENT_URL = process.env.FRONTEND_URL || 'https://semilia-client.vercel.app';

// Order confirmation email
export async function sendOrderConfirmationEmail(order: any) {
  const recipientEmail = order.customerEmail || order.email;
  const html = orderConfirmationTemplate({
    orderId: order.orderId || order._id?.toString?.(),
    customerEmail: recipientEmail,
    customerName: order.customerName || order.name,
    items: order.items,
    totalPrice: order.totalPrice,
    shippingFee: order.shippingFee,
    shippingFeePending: order.shippingFeePending,
    discount: order.discount,
    shippingAddress: order.shippingAddress,
    deliveryMode: order.deliveryMode,
    note: order.note,
    reference: order.reference,
    subjectOverride: order.subjectOverride,
  });
  await sendMail({
    to: recipientEmail,
    subject: order.subjectOverride ?? 'Order Confirmation – Semilia',
    html,
  });
}

/** Domestic / guest checkout: payment still pending — nudge customer to Paystack pay page. */
export async function sendOrderPendingPaymentEmail(opts: {
  customerEmail: string;
  customerName?: string;
  orderNumber: string;
  totalPrice: number;
}) {
  const base = CLIENT_URL.replace(/\/$/, '');
  const html = orderPendingPaymentTemplate({
    customerName: opts.customerName,
    orderNumber: opts.orderNumber,
    totalPrice: opts.totalPrice,
    payUrl: `${base}/pay/${encodeURIComponent(opts.orderNumber)}`,
    trackUrl: `${base}/track-order`,
  });
  await sendMail({
    to: opts.customerEmail,
    subject: `Complete your payment — Order #${opts.orderNumber}`,
    html,
  });
}

/** Customer-facing fulfilment / payment status updates (admin dashboard changes). */
export async function sendOrderStatusUpdateEmail(
  data: Parameters<typeof orderStatusUpdateTemplate>[0] & { customerEmail: string },
) {
  const { customerEmail, ...rest } = data;
  const subject = orderStatusUpdateSubject(rest);
  const html = orderStatusUpdateTemplate(rest);
  await sendMail({ to: customerEmail, subject, html });
}

// Admin notification email
export async function sendAdminOrderNotification(order: any, opts?: { subject?: string }) {
  const html = orderConfirmationTemplate({
    orderId: order.orderId || order._id?.toString?.(),
    customerEmail: order.customerEmail || order.email,
    customerName: order.customerName || order.name,
    items: order.items,
    totalPrice: order.totalPrice,
    shippingFee: order.shippingFee,
    shippingFeePending: order.shippingFeePending,
    discount: order.discount,
    shippingAddress: order.shippingAddress,
    deliveryMode: order.deliveryMode,
    note: order.note,
    reference: order.reference,
    subjectOverride: 'New Order (Admin)',
  });
  await sendMail({
    to: process.env.ADMIN_EMAIL || '',
    subject: opts?.subject ?? 'New Order Received – Semilia',
    html,
  });
}

// Shipping fee confirmed — sends payment link to customer
export async function sendShippingFeeConfirmedEmail(data: {
  orderId: string;
  customerEmail: string;
  customerName?: string;
  items: any[];
  totalPrice: number;
  shippingFee?: number;
  discount?: number;
  shippingAddress?: any;
  deliveryMode?: string;
  paymentUrl: string;
}) {
  const html = orderConfirmationTemplate({
    orderId: data.orderId,
    customerEmail: data.customerEmail,
    customerName: data.customerName,
    items: data.items,
    totalPrice: data.totalPrice,
    shippingFee: data.shippingFee,
    shippingFeePending: false,
    discount: data.discount,
    shippingAddress: data.shippingAddress,
    deliveryMode: data.deliveryMode,
    paymentUrl: data.paymentUrl,
  });
  await sendMail({
    to: data.customerEmail,
    subject: 'Your Shipping Fee is Ready — Complete Your Payment',
    html,
  });
}

// Shipping fee notification email (no payment link)
export async function sendShippingFeeEmail(order: any, fee: number) {
  const html = orderConfirmationTemplate({
    orderId: order._id?.toString?.() || order.orderId,
    customerEmail: order.email,
    customerName: order.name,
    items: order.items,
    totalPrice: order.totalPrice,
    shippingFee: fee,
    shippingFeePending: false,
    discount: order.discount,
    shippingAddress: order.shippingAddress,
    deliveryMode: order.deliveryMode,
    note: order.note,
    reference: order.reference,
    subjectOverride: 'Shipping Fee Payment',
  });
  await sendMail({
    to: order.email,
    subject: 'Shipping Fee Payment – Semilia',
    html,
  });
}
