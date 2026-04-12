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

const LOGO_URL = `${process.env.FRONTEND_URL || 'https://semilia-client.vercel.app'}/semilia-logo-nobg.png`;
const SUPPORT_EMAIL = 'hello@semilia.org';

function formatNGN(amount: number): string {
  return `&#8358;${amount.toLocaleString('en-NG')}`;
}

function buildItemRows(items: IOrderItem[]): string {
  return items.map((item) => {
    const name = (item as any).productSnapshot?.name ?? (item as any).name ?? 'Product';
    const image = (item as any).productSnapshot?.mainImage;
    const variant = item.variant
      ? Object.values(item.variant).filter(Boolean).join(' · ')
      : '';
    const lineTotal = item.price * item.quantity;

    return `
      <tr>
        <td style="padding:14px 0;border-bottom:1px solid #f0ebe4;vertical-align:middle;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              ${image ? `
              <td style="width:48px;padding-right:14px;vertical-align:middle;">
                <img src="${image}" alt="${name}" width="48" style="display:block;width:48px;height:60px;object-fit:cover;border-radius:3px;border:1px solid #ede8e1;" />
              </td>` : ''}
              <td style="vertical-align:middle;">
                <p style="margin:0;font-family:Georgia,serif;font-size:13px;color:#1a1208;line-height:1.4;">${name}</p>
                ${variant ? `<p style="margin:3px 0 0;font-family:Arial,sans-serif;font-size:11px;color:#a89880;">${variant}</p>` : ''}
                <p style="margin:3px 0 0;font-family:Arial,sans-serif;font-size:11px;color:#a89880;">Qty: ${item.quantity}</p>
              </td>
              <td style="text-align:right;vertical-align:middle;font-family:Georgia,serif;font-size:13px;font-weight:400;color:#1a1208;white-space:nowrap;padding-left:12px;">${formatNGN(lineTotal)}</td>
            </tr>
          </table>
        </td>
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

  const firstName = customerName ? customerName.split(' ')[0] : '';
  const shortId = orderId?.slice(-8).toUpperCase() ?? '—';
  const addr = shippingAddress ?? {};
  // Use 'address' field from ShippingAddressSchema (not 'street')
  const addrLine = [addr.address, addr.city, addr.state, addr.country].filter(Boolean).join(', ');
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  const isPaymentRequest = !!paymentUrl;

  const heading = isPaymentRequest
    ? `Your shipping fee is confirmed${firstName ? `, ${firstName}` : ''}.`
    : shippingFeePending
      ? `Order received${firstName ? `, ${firstName}` : ''}.`
      : `Thank you${firstName ? `, ${firstName}` : ''}.`;

  const subheading = isPaymentRequest
    ? `We've calculated the international shipping fee for your order. Complete your payment below to get things moving.`
    : shippingFeePending
      ? `Your international order is in. Our team will calculate the shipping fee and email you a payment link — usually within 1–2 business days.`
      : `Your order has been received and we're getting it ready. You'll hear from us once it ships.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <meta http-equiv="X-UA-Compatible" content="IE=edge"/>
  <title>Order Confirmation — Semilia</title>
</head>
<body style="margin:0;padding:0;background:#f5f4f0;font-family:Georgia,serif;-webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f4f0;padding:48px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="580" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;width:100%;background:#ffffff;border-radius:6px;overflow:hidden;border:1px solid #e8e0d6;">

          <!-- Header -->
          <tr>
            <td style="background:#1a1208;padding:36px 48px 28px;text-align:center;border-bottom:2px solid #C8B560;">
              <img src="${LOGO_URL}" alt="SEMILIA" width="130" style="display:inline-block;width:130px;height:auto;max-width:130px;" />
              <p style="margin:10px 0 0;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.4em;text-transform:uppercase;">Contemporary African Fashion</p>
            </td>
          </tr>

          <!-- Hero section -->
          <tr>
            <td style="padding:40px 48px 32px;border-bottom:1px solid #f0ebe4;">
              <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.35em;text-transform:uppercase;">
                ${isPaymentRequest ? 'Payment Required' : shippingFeePending ? 'International Order' : 'Order Confirmed'}
              </p>
              <p style="margin:0 0 14px;font-family:Georgia,serif;font-size:24px;color:#1a1208;line-height:1.3;">${heading}</p>
              <p style="margin:0;font-family:Arial,sans-serif;font-size:13px;color:#7a6a5a;line-height:1.8;">${subheading}</p>
            </td>
          </tr>

          <!-- Order meta strip -->
          <tr>
            <td style="background:#faf7f3;padding:18px 48px;border-bottom:1px solid #f0ebe4;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td>
                    <p style="margin:0 0 3px;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.25em;text-transform:uppercase;">Order Reference</p>
                    <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:15px;font-weight:700;color:#1a1208;">#${shortId}</p>
                  </td>
                  ${deliveryMode ? `
                  <td style="text-align:right;">
                    <p style="margin:0 0 3px;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.25em;text-transform:uppercase;">Delivery</p>
                    <p style="margin:0;font-family:Arial,sans-serif;font-size:13px;color:#3a2e24;text-transform:capitalize;">${deliveryMode}</p>
                  </td>` : ''}
                </tr>
              </table>
            </td>
          </tr>

          <!-- Items -->
          <tr>
            <td style="padding:28px 48px 8px;">
              <p style="margin:0 0 4px;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.3em;text-transform:uppercase;">Items Ordered</p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 48px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                ${buildItemRows(items)}
              </table>
            </td>
          </tr>

          <!-- Totals -->
          <tr>
            <td style="padding:20px 48px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf7f3;border-radius:4px;padding:0;">
                <tr>
                  <td style="padding:16px 20px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      ${subtotal !== totalPrice ? `
                      <tr>
                        <td style="font-family:Arial,sans-serif;font-size:12px;color:#9a8878;padding:3px 0;">Subtotal</td>
                        <td style="font-family:Arial,sans-serif;font-size:12px;color:#9a8878;text-align:right;padding:3px 0;">${formatNGN(subtotal)}</td>
                      </tr>` : ''}
                      ${discount && discount > 0 ? `
                      <tr>
                        <td style="font-family:Arial,sans-serif;font-size:12px;color:#7a9a78;padding:3px 0;">Discount applied</td>
                        <td style="font-family:Arial,sans-serif;font-size:12px;color:#7a9a78;text-align:right;padding:3px 0;">&#8722;${formatNGN(discount)}</td>
                      </tr>` : ''}
                      <tr>
                        <td style="font-family:Arial,sans-serif;font-size:12px;color:#9a8878;padding:3px 0;">Shipping</td>
                        <td style="font-family:Arial,sans-serif;font-size:12px;text-align:right;padding:3px 0;${shippingFeePending ? 'color:#d4923c;' : 'color:#9a8878;'}">
                          ${shippingFeePending ? 'To be confirmed' : shippingFee != null && shippingFee > 0 ? formatNGN(shippingFee) : 'Free'}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding-top:12px;border-top:1px solid #e8e0d6;font-family:Georgia,serif;font-size:16px;font-weight:400;color:#1a1208;padding-bottom:0;">Total</td>
                        <td style="padding-top:12px;border-top:1px solid #e8e0d6;font-family:Georgia,serif;font-size:16px;font-weight:400;color:#1a1208;text-align:right;padding-bottom:0;">${formatNGN(totalPrice)}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          ${paymentUrl ? `
          <!-- Payment CTA -->
          <tr>
            <td style="padding:0 48px 36px;text-align:center;">
              <a href="${paymentUrl}"
                 style="display:inline-block;padding:16px 48px;background:#C8B560;color:#1a1208;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.25em;text-transform:uppercase;text-decoration:none;border-radius:3px;">
                Complete Payment &rarr;
              </a>
              <p style="margin:14px 0 0;font-family:Arial,sans-serif;font-size:11px;color:#a89880;">This link is unique to your order — do not share it.</p>
            </td>
          </tr>` : ''}

          ${reference ? `
          <!-- Payment ref -->
          <tr>
            <td style="padding:0 48px 24px;">
              <p style="margin:0 0 3px;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.25em;text-transform:uppercase;">Payment Reference</p>
              <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:12px;color:#7a6a5a;">${reference}</p>
            </td>
          </tr>` : ''}

          ${addrLine ? `
          <!-- Ship to -->
          <tr>
            <td style="padding:0 48px 28px;">
              <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.25em;text-transform:uppercase;">Ship To</p>
              <div style="background:#faf7f3;border-radius:4px;padding:14px 16px;font-family:Arial,sans-serif;font-size:13px;color:#3a2e24;line-height:1.7;">
                ${addr.fullName ? `<strong>${addr.fullName}</strong><br/>` : ''}
                ${addrLine}${addr.phone ? `<br/>${addr.phone}` : ''}
              </div>
            </td>
          </tr>` : ''}

          ${note ? `
          <!-- Note -->
          <tr>
            <td style="padding:0 48px 28px;">
              <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.25em;text-transform:uppercase;">Order Note</p>
              <p style="margin:0;font-family:Georgia,serif;font-size:13px;color:#7a6a5a;font-style:italic;line-height:1.7;">&ldquo;${note}&rdquo;</p>
            </td>
          </tr>` : ''}

          <!-- Footer -->
          <tr>
            <td style="background:#1a1208;padding:28px 48px;text-align:center;">
              <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:10px;color:rgba(245,237,228,0.4);line-height:1.7;">
                Questions? Email us at <a href="mailto:${SUPPORT_EMAIL}" style="color:#C8B560;text-decoration:none;">${SUPPORT_EMAIL}</a>
              </p>
              <p style="margin:0;font-family:Arial,sans-serif;font-size:10px;color:rgba(245,237,228,0.2);">
                &copy; ${new Date().getFullYear()} Semilia by Tailorgirl Fashion. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
