// Order confirmation email template
import { IOrderItem } from '../types';

export interface OrderEmailData {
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
  paymentUrl?: string;
  subjectOverride?: string;
}

function formatNGN(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

function buildItemsTableRows(items: IOrderItem[]): string {
  return items.map((item) => {
    const name = (item as any).productSnapshot?.name ?? (item as any).name ?? 'Product';
    const variant = item.variant
      ? Object.values(item.variant).filter(Boolean).join(' · ')
      : '';
    const lineTotal = item.price * item.quantity;
    return `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #f0ede8;font-size:13px;color:#2c2c2c;">
          ${name}${variant ? `<br><span style="font-size:11px;color:#999;">${variant}</span>` : ''}
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #f0ede8;font-size:13px;color:#999;text-align:center;">${item.quantity}</td>
        <td style="padding:12px 0;border-bottom:1px solid #f0ede8;font-size:13px;color:#2c2c2c;text-align:right;">${formatNGN(lineTotal)}</td>
      </tr>`;
  }).join('');
}

export function orderConfirmationTemplate(data: OrderEmailData): string {
  const {
    orderId,
    customerName,
    items,
    totalPrice,
    shippingFee,
    shippingFeePending,
    discount,
    shippingAddress,
    deliveryMode,
    note,
    reference,
    paymentUrl,
  } = data;

  const shortId = orderId?.slice(-8).toUpperCase() ?? '—';
  const addr = shippingAddress ?? {};
  const addrLine = [addr.street, addr.city, addr.state, addr.country].filter(Boolean).join(', ');
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  const isPaymentRequest = !!paymentUrl;
  const heading = isPaymentRequest
    ? 'Your shipping fee has been confirmed.'
    : 'Your order has been received.';
  const subheading = isPaymentRequest
    ? `We've calculated the shipping fee for your international order. Please complete your payment below.`
    : `Thank you${customerName ? `, ${customerName}` : ''}. We've received your order and will begin processing it shortly.`;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
</head>
<body style="margin:0;padding:0;background:#f5f4f0;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f4f0;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="580" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:4px;overflow:hidden;border:1px solid #e8e3dc;">

          <!-- Header -->
          <tr>
            <td style="background:#1a1208;padding:36px 48px 28px;">
              <p style="margin:0;font-family:Georgia,serif;font-size:26px;font-weight:400;color:#ffffff;letter-spacing:0.15em;text-transform:uppercase;">SEMILIA</p>
              <p style="margin:6px 0 0;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.35em;text-transform:uppercase;">Contemporary African Fashion</p>
            </td>
          </tr>

          <!-- Hero -->
          <tr>
            <td style="padding:40px 48px 28px;border-bottom:1px solid #f0ede8;">
              <p style="margin:0 0 10px;font-family:Georgia,serif;font-size:22px;color:#1a1208;line-height:1.35;">${heading}</p>
              <p style="margin:0;font-family:Arial,sans-serif;font-size:13px;color:#666;line-height:1.8;">${subheading}</p>
            </td>
          </tr>

          <!-- Order meta -->
          <tr>
            <td style="padding:24px 48px;background:#faf9f7;border-bottom:1px solid #f0ede8;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-family:Arial,sans-serif;font-size:11px;font-weight:700;color:#C8B560;letter-spacing:0.2em;text-transform:uppercase;padding-bottom:4px;">Order ID</td>
                  <td style="font-family:Arial,sans-serif;font-size:11px;font-weight:700;color:#C8B560;letter-spacing:0.2em;text-transform:uppercase;padding-bottom:4px;text-align:right;">Delivery</td>
                </tr>
                <tr>
                  <td style="font-family:Georgia,serif;font-size:15px;color:#1a1208;">#${shortId}</td>
                  <td style="font-family:Arial,sans-serif;font-size:12px;color:#444;text-align:right;">${deliveryMode ?? '—'}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Items -->
          <tr>
            <td style="padding:28px 48px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <th style="font-family:Arial,sans-serif;font-size:10px;font-weight:700;color:#999;letter-spacing:0.15em;text-transform:uppercase;text-align:left;padding-bottom:12px;border-bottom:2px solid #f0ede8;">Item</th>
                  <th style="font-family:Arial,sans-serif;font-size:10px;font-weight:700;color:#999;letter-spacing:0.15em;text-transform:uppercase;text-align:center;padding-bottom:12px;border-bottom:2px solid #f0ede8;">Qty</th>
                  <th style="font-family:Arial,sans-serif;font-size:10px;font-weight:700;color:#999;letter-spacing:0.15em;text-transform:uppercase;text-align:right;padding-bottom:12px;border-bottom:2px solid #f0ede8;">Total</th>
                </tr>
                ${buildItemsTableRows(items)}
              </table>
            </td>
          </tr>

          <!-- Totals -->
          <tr>
            <td style="padding:0 48px 28px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #f0ede8;padding-top:16px;">
                ${discount && discount > 0 ? `
                <tr>
                  <td style="font-family:Arial,sans-serif;font-size:12px;color:#999;padding:4px 0;">Subtotal</td>
                  <td style="font-family:Arial,sans-serif;font-size:12px;color:#999;text-align:right;padding:4px 0;">${formatNGN(subtotal)}</td>
                </tr>
                <tr>
                  <td style="font-family:Arial,sans-serif;font-size:12px;color:#C8B560;padding:4px 0;">Discount</td>
                  <td style="font-family:Arial,sans-serif;font-size:12px;color:#C8B560;text-align:right;padding:4px 0;">-${formatNGN(discount)}</td>
                </tr>` : ''}
                ${shippingFeePending ? `
                <tr>
                  <td style="font-family:Arial,sans-serif;font-size:12px;color:#999;padding:4px 0;">Shipping</td>
                  <td style="font-family:Arial,sans-serif;font-size:12px;color:#f59e0b;text-align:right;padding:4px 0;">To be confirmed</td>
                </tr>` : shippingFee != null ? `
                <tr>
                  <td style="font-family:Arial,sans-serif;font-size:12px;color:#999;padding:4px 0;">Shipping</td>
                  <td style="font-family:Arial,sans-serif;font-size:12px;color:#444;text-align:right;padding:4px 0;">${formatNGN(shippingFee)}</td>
                </tr>` : ''}
                <tr>
                  <td style="font-family:Georgia,serif;font-size:15px;font-weight:400;color:#1a1208;padding-top:12px;border-top:1px solid #f0ede8;">Total</td>
                  <td style="font-family:Georgia,serif;font-size:15px;font-weight:400;color:#1a1208;text-align:right;padding-top:12px;border-top:1px solid #f0ede8;">${formatNGN(totalPrice)}</td>
                </tr>
              </table>
            </td>
          </tr>

          ${paymentUrl ? `
          <!-- Payment CTA -->
          <tr>
            <td style="padding:0 48px 36px;text-align:center;">
              <a href="${paymentUrl}" style="display:inline-block;padding:16px 40px;background:#C8B560;color:#1a1208;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;text-decoration:none;border-radius:2px;">
                Complete Payment →
              </a>
              <p style="margin:12px 0 0;font-family:Arial,sans-serif;font-size:11px;color:#999;">This link is unique to your order. Do not share it.</p>
            </td>
          </tr>` : ''}

          ${reference ? `
          <!-- Reference -->
          <tr>
            <td style="padding:0 48px 28px;">
              <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;color:#bbb;">Payment ref: ${reference}</p>
            </td>
          </tr>` : ''}

          <!-- Shipping address -->
          ${addrLine ? `
          <tr>
            <td style="padding:0 48px 28px;">
              <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:10px;font-weight:700;color:#C8B560;letter-spacing:0.2em;text-transform:uppercase;">Ship to</p>
              <p style="margin:0;font-family:Arial,sans-serif;font-size:13px;color:#444;line-height:1.7;">
                ${addr.fullName ?? customerName ?? ''}<br/>
                ${addrLine}
                ${addr.phone ? `<br/>${addr.phone}` : ''}
              </p>
            </td>
          </tr>` : ''}

          ${note ? `
          <!-- Note -->
          <tr>
            <td style="padding:0 48px 28px;">
              <p style="margin:0 0 4px;font-family:Arial,sans-serif;font-size:10px;font-weight:700;color:#C8B560;letter-spacing:0.2em;text-transform:uppercase;">Note</p>
              <p style="margin:0;font-family:Arial,sans-serif;font-size:13px;color:#666;font-style:italic;">"${note}"</p>
            </td>
          </tr>` : ''}

          <!-- Footer -->
          <tr>
            <td style="background:#1a1208;padding:24px 48px;">
              <p style="margin:0 0 4px;font-family:Arial,sans-serif;font-size:10px;color:rgba(255,255,255,0.3);">Questions? Reply to this email or contact us at hello@semilia.com</p>
              <p style="margin:0;font-family:Arial,sans-serif;font-size:10px;color:rgba(255,255,255,0.2);">© ${new Date().getFullYear()} Semilia by Tailorgirl Fashion. All rights reserved.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
