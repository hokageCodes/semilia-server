const LOGO_URL = `${process.env.FRONTEND_URL || 'https://semilia-client.vercel.app'}/semilia-logo-nobg.png`;
const SUPPORT_EMAIL = 'hello@semilia.org';

export function orderPendingPaymentTemplate(opts: {
  customerName?: string;
  orderNumber: string;
  totalPrice: number;
  payUrl: string;
  trackUrl: string;
}): string {
  const { customerName, orderNumber, totalPrice, payUrl, trackUrl } = opts;
  const first = customerName?.split(' ')[0] ?? '';
  const formatted = `&#8358;${totalPrice.toLocaleString('en-NG')}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Complete your payment — Semilia</title>
</head>
<body style="margin:0;padding:0;background:#f5f4f0;font-family:Georgia,serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f4f0;padding:48px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:6px;overflow:hidden;border:1px solid #e8e0d6;">
          <tr>
            <td style="background:#1a1208;padding:32px 40px;text-align:center;border-bottom:2px solid #C8B560;">
              <img src="${LOGO_URL}" alt="SEMILIA" width="120" style="display:inline-block;max-width:120px;height:auto;" />
              <p style="margin:10px 0 0;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.35em;text-transform:uppercase;">Semilia</p>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 40px 28px;">
              <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.3em;text-transform:uppercase;">Almost there</p>
              <p style="margin:0 0 16px;font-family:Georgia,serif;font-size:22px;color:#1a1208;line-height:1.35;">
                ${first ? `${first}, complete` : 'Complete'} your payment
              </p>
              <p style="margin:0 0 20px;font-family:Arial,sans-serif;font-size:13px;color:#6a5d52;line-height:1.75;">
                We&rsquo;ve reserved your order <strong style="color:#1a1208;">#${orderNumber}</strong> for a total of <strong style="color:#1a1208;">${formatted}</strong>.
                Use the secure link below to pay with Paystack. If you already paid, you can ignore this message — you&rsquo;ll get a confirmation shortly.
              </p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0;">
                <tr>
                  <td>
                    <a href="${payUrl}" style="display:inline-block;padding:14px 36px;background:#C8B560;color:#1a1208;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;text-decoration:none;border-radius:3px;">Pay now</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:12px;color:#8a7b6e;">
                <a href="${trackUrl}" style="color:#C8B560;text-decoration:none;">Track this order</a> anytime with your order number.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#faf7f3;padding:24px 40px;text-align:center;border-top:1px solid #ede8e1;">
              <p style="margin:0;font-family:Arial,sans-serif;font-size:10px;color:#9a8878;line-height:1.6;">
                Questions? <a href="mailto:${SUPPORT_EMAIL}" style="color:#C8B560;">${SUPPORT_EMAIL}</a>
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
