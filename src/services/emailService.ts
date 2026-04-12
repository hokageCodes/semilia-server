import { sendMail } from '../utils/mailer';
import { orderConfirmationTemplate } from '../emailTemplates/orderConfirmation';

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

// Admin notification email
export async function sendAdminOrderNotification(order: any) {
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
    subject: 'New Order Received – Semilia',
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
