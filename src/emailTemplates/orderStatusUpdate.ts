const LOGO_URL = `${process.env.FRONTEND_URL || 'https://semilia-client.vercel.app'}/semilia-logo-nobg.png`;
const SUPPORT_EMAIL = 'hello@semilia.org';

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface OrderStatusUpdateEmailData {
  customerName?: string;
  orderNumber: string;
  orderStatus: OrderStatus;
  /** Set to the status before this update (for subject/body logic). */
  previousOrderStatus?: OrderStatus;
  paymentStatus: PaymentStatus;
  previousPaymentStatus?: PaymentStatus;
  trackingNumber?: string;
  trackingUpdated?: boolean;
  trackOrderUrl: string;
}

function titleForStatus(s: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    pending: 'Order received',
    processing: 'We&rsquo;re preparing your order',
    shipped: 'Your order is on the way',
    delivered: 'Delivered',
    cancelled: 'Order update',
  };
  return map[s] ?? 'Order update';
}

export function orderStatusUpdateSubject(data: OrderStatusUpdateEmailData): string {
  const { orderStatus, paymentStatus, previousPaymentStatus, previousOrderStatus, trackingUpdated } = data;

  if (
    trackingUpdated &&
    previousOrderStatus === orderStatus &&
    previousPaymentStatus === paymentStatus
  ) {
    return 'Tracking update — Semilia';
  }

  if (previousPaymentStatus !== undefined && paymentStatus !== previousPaymentStatus) {
    if (paymentStatus === 'failed') return 'Payment unsuccessful — Semilia';
    if (paymentStatus === 'refunded') return 'Refund processed — Semilia';
    if (paymentStatus === 'paid') return 'Payment confirmed — Semilia';
  }

  switch (orderStatus) {
    case 'processing':
      return 'We\'re preparing your order — Semilia';
    case 'shipped':
      return 'Your order has shipped — Semilia';
    case 'delivered':
      return 'Delivered — thank you — Semilia';
    case 'cancelled':
      return 'Order cancelled — Semilia';
    default:
      return 'Order update — Semilia';
  }
}

export function orderStatusUpdateTemplate(data: OrderStatusUpdateEmailData): string {
  const {
    customerName,
    orderNumber,
    orderStatus,
    paymentStatus,
    previousPaymentStatus,
    trackingNumber,
    trackingUpdated,
    trackOrderUrl,
  } = data;

  const first = customerName?.split(' ')[0] ?? '';
  const greeting = first ? `Hi ${first},` : 'Hello,';

  let lead = '';
  let detail = '';

  if (previousPaymentStatus && paymentStatus !== previousPaymentStatus) {
    if (paymentStatus === 'failed') {
      lead = 'We couldn&rsquo;t complete your payment';
      detail =
        'Your payment didn&rsquo;t go through. You can try again from your order page or contact us if you need help.';
    } else if (paymentStatus === 'refunded') {
      lead = 'Your refund is on its way';
      detail =
        'We&rsquo;ve processed a refund for this order. Depending on your bank, it may take a few business days to appear.';
    } else if (paymentStatus === 'paid') {
      lead = 'Payment received';
      detail = 'Thank you — we&rsquo;ve received your payment and will continue processing your order.';
    }
  }

  if (!lead && trackingUpdated && trackingNumber) {
    lead = 'Tracking information';
    detail = `You can track your shipment with: <strong style="color:#1a1208;">${escapeHtml(trackingNumber)}</strong>`;
  }

  if (!lead) {
    lead = titleForStatus(orderStatus);
    switch (orderStatus) {
      case 'processing':
        detail =
          'Our team is carefully packing your pieces. You&rsquo;ll get another email when your order ships.';
        break;
      case 'shipped':
        detail = trackingNumber
          ? `Your package is on the way. Use the tracking details below to follow delivery.`
          : `Your order has left our studio. You&rsquo;ll receive tracking information if applicable.`;
        break;
      case 'delivered':
        detail = 'We hope you love your Semilia pieces. Thank you for supporting intentional African fashion.';
        break;
      case 'cancelled':
        detail =
          'This order has been cancelled. If you didn&rsquo;t request this or have questions, please reply to this email.';
        break;
      default:
        detail = 'Here&rsquo;s the latest on your order.';
    }
  }

  if (!(trackingUpdated && trackingNumber)) {
    if (trackingNumber && (orderStatus === 'shipped' || orderStatus === 'delivered')) {
      detail += `<br/><br/><strong style="color:#1a1208;">Tracking:</strong> ${escapeHtml(trackingNumber)}`;
    }
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Order update — Semilia</title>
</head>
<body style="margin:0;padding:0;background:#f5f4f0;font-family:Georgia,serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f4f0;padding:48px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:6px;overflow:hidden;border:1px solid #e8e0d6;">
          <tr>
            <td style="background:#1a1208;padding:32px 40px;text-align:center;border-bottom:2px solid #C8B560;">
              <img src="${LOGO_URL}" alt="SEMILIA" width="120" style="display:inline-block;max-width:120px;height:auto;" />
            </td>
          </tr>
          <tr>
            <td style="padding:36px 40px 28px;">
              <p style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.3em;text-transform:uppercase;">Order #${escapeHtml(orderNumber)}</p>
              <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:13px;color:#6a5d52;">${greeting}</p>
              <p style="margin:0 0 16px;font-family:Georgia,serif;font-size:22px;color:#1a1208;line-height:1.35;">${lead}</p>
              <div style="margin:0 0 24px;font-family:Arial,sans-serif;font-size:13px;color:#6a5d52;line-height:1.75;">${detail}</div>
              <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;color:#9a8878;text-transform:uppercase;letter-spacing:0.15em;">Status</p>
              <p style="margin:0 0 20px;font-family:Arial,sans-serif;font-size:14px;color:#1a1208;text-transform:capitalize;">
                ${escapeHtml(orderStatus.replace(/-/g, ' '))}
                ${paymentStatus !== 'pending' ? ` · Payment: ${escapeHtml(paymentStatus)}` : ''}
              </p>
              <a href="${trackOrderUrl}" style="display:inline-block;padding:12px 28px;border:1px solid #1a1208;color:#1a1208;font-family:Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;text-decoration:none;border-radius:3px;">Track order</a>
            </td>
          </tr>
          <tr>
            <td style="background:#faf7f3;padding:22px 40px;text-align:center;">
              <p style="margin:0;font-family:Arial,sans-serif;font-size:10px;color:#9a8878;">
                <a href="mailto:${SUPPORT_EMAIL}" style="color:#C8B560;text-decoration:none;">${SUPPORT_EMAIL}</a>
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

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
