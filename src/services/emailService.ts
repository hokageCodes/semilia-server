import nodemailer from 'nodemailer';
import { IOrderItem } from '../types';

interface OrderEmailData {
  orderId: string;
  customerEmail: string;
  customerName?: string;
  items: IOrderItem[];
  totalPrice: number;
  shippingFee?: number;
  shippingFeePending?: boolean;
  discount?: number;
  shippingAddress?: any;
  deliveryMode?: string;
  note?: string;
  reference?: string;
}

function createTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

function formatNGN(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

function buildItemsTableRows(items: IOrderItem[]): string {
  return items.map((item) => {
    const name = (item as any).productSnapshot?.name ?? 'Product';
    const variant = item.variant
      ? Object.values(item.variant).filter(Boolean).join(' · ')
      : '';
    const lineTotal = item.price * item.quantity;
    return `
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #f0ede8; font-size: 13px; color: #2c2c2c;">
          ${name}${variant ? `<br><span style="font-size: 11px; color: #999;">${variant}</span>` : ''}
        </td>
        <td style="padding: 12px 0; border-bottom: 1px solid #f0ede8; font-size: 13px; color: #999; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #f0ede8; font-size: 13px; color: #2c2c2c; text-align: right;">${formatNGN(lineTotal)}</td>
      </tr>`;
  }).join('');
}

function buildCustomerConfirmationEmail(data: OrderEmailData): string {
  const subtotal = data.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const discount = data.discount ?? 0;
  const shipping = data.shippingFee ?? 0;
  const addr = data.shippingAddress;

  const addressBlock = addr
    ? `<p style="margin: 0; font-size: 13px; color: #666; line-height: 1.8;">
        ${addr.fullName ? `<strong style="color: #2c2c2c;">${addr.fullName}</strong><br>` : ''}
        ${addr.phone ? `${addr.phone}<br>` : ''}
        ${addr.address ? `${addr.address}<br>` : ''}
        ${(addr.city || addr.state) ? `${[addr.city, addr.state].filter(Boolean).join(', ')}` : ''}
      </p>`
    : '<p style="font-size: 13px; color: #999;">No address provided</p>';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Order Confirmed — Semilia</title>
</head>
<body style="margin: 0; padding: 0; background: #faf9f7; font-family: 'Helvetica Neue', Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background: #faf9f7; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background: #ffffff; border-radius: 2px; overflow: hidden;">

          <!-- Header -->
          <tr>
            <td style="background: #2c2c2c; padding: 36px 40px; text-align: center;">
              <p style="margin: 0; font-family: Georgia, serif; font-size: 28px; color: #d4af7a; letter-spacing: 0.05em;">Semilia</p>
              <p style="margin: 6px 0 0; font-size: 9px; letter-spacing: 0.4em; text-transform: uppercase; color: rgba(255,255,255,0.4);">by Tailorgirl Fashion</p>
            </td>
          </tr>

          <!-- Status bar -->
          <tr>
            <td style="background: #d4af7a; padding: 10px 40px; text-align: center;">
              <p style="margin: 0; font-size: 9px; letter-spacing: 0.35em; text-transform: uppercase; color: #ffffff;">Order Confirmed</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 40px 40px 0;">
              <p style="margin: 0 0 6px; font-family: Georgia, serif; font-size: 22px; color: #2c2c2c;">Hey friend!</p>
              <p style="margin: 0 0 20px; font-size: 13px; color: #666; line-height: 1.7;">
                Thank you for your purchase. Your order is confirmed and our team is already on it.
                We'll send you another update once your order ships.
              </p>

              <!-- Order meta -->
              <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #f0ede8; border-radius: 2px; margin-bottom: 28px;">
                <tr>
                  <td style="padding: 14px 18px; border-bottom: 1px solid #f0ede8;">
                    <p style="margin: 0; font-size: 9px; letter-spacing: 0.3em; text-transform: uppercase; color: #bbb;">Order ID</p>
                    <p style="margin: 4px 0 0; font-size: 12px; font-family: 'Courier New', monospace; color: #2c2c2c;">${data.orderId}</p>
                  </td>
                  ${data.reference ? `<td style="padding: 14px 18px; border-bottom: 1px solid #f0ede8; border-left: 1px solid #f0ede8;">
                    <p style="margin: 0; font-size: 9px; letter-spacing: 0.3em; text-transform: uppercase; color: #bbb;">Payment Ref</p>
                    <p style="margin: 4px 0 0; font-size: 12px; font-family: 'Courier New', monospace; color: #2c2c2c;">${data.reference}</p>
                  </td>` : ''}
                </tr>
              </table>

              <!-- Items -->
              <p style="margin: 0 0 12px; font-size: 9px; letter-spacing: 0.3em; text-transform: uppercase; color: #bbb;">Items</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <thead>
                  <tr>
                    <th style="padding-bottom: 8px; font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase; color: #bbb; text-align: left; border-bottom: 1px solid #f0ede8; font-weight: normal;">Product</th>
                    <th style="padding-bottom: 8px; font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase; color: #bbb; text-align: center; border-bottom: 1px solid #f0ede8; font-weight: normal;">Qty</th>
                    <th style="padding-bottom: 8px; font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase; color: #bbb; text-align: right; border-bottom: 1px solid #f0ede8; font-weight: normal;">Total</th>
                  </tr>
                </thead>
                <tbody>${buildItemsTableRows(data.items)}</tbody>
              </table>

              <!-- Totals -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 16px; border-top: 1px solid #f0ede8; padding-top: 16px;">
                <tr>
                  <td style="padding: 4px 0; font-size: 12px; color: #999;">Subtotal</td>
                  <td style="padding: 4px 0; font-size: 12px; color: #999; text-align: right;">${formatNGN(subtotal)}</td>
                </tr>
                ${discount > 0 ? `<tr>
                  <td style="padding: 4px 0; font-size: 12px; color: #d4af7a;">Discount</td>
                  <td style="padding: 4px 0; font-size: 12px; color: #d4af7a; text-align: right;">−${formatNGN(discount)}</td>
                </tr>` : ''}
                <tr>
                  <td style="padding: 4px 0; font-size: 12px; color: #999;">Shipping</td>
                  <td style="padding: 4px 0; font-size: 12px; color: #999; text-align: right;">${data.shippingFeePending ? 'To be confirmed' : shipping === 0 ? '—' : formatNGN(shipping)}</td>
                </tr>
                <tr>
                  <td style="padding: 12px 0 0; font-size: 14px; font-weight: 600; color: #2c2c2c; border-top: 1px solid #f0ede8;">Total</td>
                  <td style="padding: 12px 0 0; font-size: 14px; font-weight: 600; color: #2c2c2c; text-align: right; border-top: 1px solid #f0ede8;">${formatNGN(data.totalPrice)}</td>
                </tr>
              </table>

              <!-- Shipping address -->
              ${addr ? `<div style="margin-top: 28px; padding-top: 24px; border-top: 1px solid #f0ede8;">
                <p style="margin: 0 0 10px; font-size: 9px; letter-spacing: 0.3em; text-transform: uppercase; color: #bbb;">Shipping To</p>
                ${addressBlock}
              </div>` : ''}

              ${data.note ? `<div style="margin-top: 24px; padding: 14px 18px; background: #faf9f7; border-radius: 2px; border-left: 2px solid #d4af7a;">
                <p style="margin: 0 0 4px; font-size: 9px; letter-spacing: 0.3em; text-transform: uppercase; color: #bbb;">Note to Seller</p>
                <p style="margin: 0; font-size: 12px; color: #666; line-height: 1.6;">${data.note}</p>
              </div>` : ''}

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 40px; text-align: center; border-top: 1px solid #f0ede8; margin-top: 40px;">
              <p style="margin: 0 0 12px; font-size: 12px; color: #999; line-height: 1.7;">
                For exchanges, please contact us within 7 days of delivery.<br>
                Items can only be exchanged — no cash refunds unless we are unable to fulfil the exchange.
              </p>
              <p style="margin: 0 0 6px; font-size: 10px; color: #ccc; letter-spacing: 0.2em;">IG @semilia.tgf &nbsp;·&nbsp; tailorgirlfashion@gmail.com</p>
              <p style="margin: 16px 0 0; font-family: Georgia, serif; font-size: 20px; color: #e0dbd3;">Semilia</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildAdminNotificationEmail(data: OrderEmailData): string {
  const subtotal = data.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const addr = data.shippingAddress;

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>New Order — Semilia Admin</title></head>
<body style="margin: 0; padding: 20px; background: #f5f5f5; font-family: 'Helvetica Neue', Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; margin: 0 auto; background: #fff; border-radius: 4px; overflow: hidden; border: 1px solid #e0e0e0;">
    <tr>
      <td style="background: #2c2c2c; padding: 20px 24px;">
        <p style="margin: 0; font-family: Georgia, serif; font-size: 20px; color: #d4af7a;">Semilia</p>
        <p style="margin: 4px 0 0; font-size: 10px; color: rgba(255,255,255,0.5); letter-spacing: 0.2em; text-transform: uppercase;">New Order Received</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 24px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 20px;">
          <tr>
            <td style="font-size: 11px; color: #999; padding-bottom: 4px;">Order ID</td>
            <td style="font-size: 12px; font-family: monospace; color: #2c2c2c; text-align: right;">${data.orderId}</td>
          </tr>
          <tr>
            <td style="font-size: 11px; color: #999; padding-bottom: 4px;">Customer</td>
            <td style="font-size: 12px; color: #2c2c2c; text-align: right;">${data.customerName || '—'} &lt;${data.customerEmail}&gt;</td>
          </tr>
          <tr>
            <td style="font-size: 11px; color: #999; padding-bottom: 4px;">Delivery</td>
            <td style="font-size: 12px; color: #2c2c2c; text-align: right;">${data.deliveryMode ?? '—'}</td>
          </tr>
          ${data.reference ? `<tr>
            <td style="font-size: 11px; color: #999; padding-bottom: 4px;">Payment Ref</td>
            <td style="font-size: 12px; font-family: monospace; color: #2c2c2c; text-align: right;">${data.reference}</td>
          </tr>` : ''}
        </table>

        <p style="margin: 0 0 10px; font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; color: #999; border-bottom: 1px solid #eee; padding-bottom: 8px;">Items</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 16px;">
          ${data.items.map(item => {
            const name = (item as any).productSnapshot?.name ?? 'Product';
            const variant = item.variant ? Object.values(item.variant).filter(Boolean).join(' · ') : '';
            return `<tr>
              <td style="font-size: 12px; color: #2c2c2c; padding: 6px 0; border-bottom: 1px solid #f5f5f5;">${name}${variant ? ` <span style="color:#999;">(${variant})</span>` : ''}</td>
              <td style="font-size: 12px; color: #999; text-align: center; padding: 6px 0; border-bottom: 1px solid #f5f5f5;">×${item.quantity}</td>
              <td style="font-size: 12px; color: #2c2c2c; text-align: right; padding: 6px 0; border-bottom: 1px solid #f5f5f5;">${formatNGN(item.price * item.quantity)}</td>
            </tr>`;
          }).join('')}
        </table>

        <p style="margin: 0; font-size: 14px; font-weight: 600; color: #2c2c2c; text-align: right;">Total: ${formatNGN(data.totalPrice)}</p>

        ${addr ? `<div style="margin-top: 20px; padding: 14px; background: #fafafa; border-radius: 2px;">
          <p style="margin: 0 0 6px; font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; color: #999;">Ship To</p>
          <p style="margin: 0; font-size: 12px; color: #555; line-height: 1.8;">
            ${[addr.fullName, addr.phone, addr.address, [addr.city, addr.state].filter(Boolean).join(', ')].filter(Boolean).join('<br>')}
          </p>
        </div>` : ''}

        ${data.note ? `<div style="margin-top: 14px; padding: 12px 14px; background: #fff8ee; border-left: 3px solid #d4af7a; border-radius: 2px;">
          <p style="margin: 0 0 4px; font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; color: #d4af7a;">Note from Customer</p>
          <p style="margin: 0; font-size: 12px; color: #555;">${data.note}</p>
        </div>` : ''}

      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOrderConfirmationEmail(data: OrderEmailData): Promise<void> {
  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"Semilia" <${process.env.GMAIL_USER}>`,
    to: data.customerEmail,
    subject: `Order Confirmed — ${data.orderId.slice(-8).toUpperCase()}`,
    html: buildCustomerConfirmationEmail(data),
  });
}

export async function sendAdminOrderNotification(data: OrderEmailData): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) return;
  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"Semilia Orders" <${process.env.GMAIL_USER}>`,
    to: adminEmail,
    subject: `🛍 New Order — ${formatNGN(data.totalPrice)} — ${data.orderId.slice(-8).toUpperCase()}`,
    html: buildAdminNotificationEmail(data),
  });
}
