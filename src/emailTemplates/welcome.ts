const LOGO_URL = `${process.env.FRONTEND_URL || 'https://semilia-client.vercel.app'}/semilia-logo-nobg.png`;
const SHOP_URL = process.env.FRONTEND_URL || 'https://semilia-client.vercel.app';

export function welcomeEmailTemplate(name: string): string {
  const firstName = name ? name.split(' ')[0] : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <meta http-equiv="X-UA-Compatible" content="IE=edge"/>
  <title>Welcome to Semilia</title>
</head>
<body style="margin:0;padding:0;background:#f5f4f0;font-family:Georgia,serif;-webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f4f0;padding:48px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;background:#1a1208;border-radius:6px;overflow:hidden;">

          <!-- Header -->
          <tr>
            <td style="padding:40px 48px 32px;text-align:center;border-bottom:2px solid #C8B560;">
              <img src="${LOGO_URL}" alt="SEMILIA" width="130" style="display:inline-block;width:130px;height:auto;max-width:130px;" />
              <p style="margin:10px 0 0;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.4em;text-transform:uppercase;">Contemporary African Fashion</p>
            </td>
          </tr>

          <!-- Welcome body -->
          <tr>
            <td style="padding:48px 48px 12px;">
              <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.35em;text-transform:uppercase;">You&rsquo;re in.</p>
              <p style="margin:0 0 20px;font-family:Georgia,serif;font-size:26px;color:#f5ede4;line-height:1.3;">
                Welcome${firstName ? `, ${firstName}` : ''}.
              </p>
              <p style="margin:0 0 20px;font-family:Arial,sans-serif;font-size:13px;color:rgba(245,237,228,0.55);line-height:1.85;">
                Your account is ready. Explore contemporary African fashion crafted for the woman who moves with intention — bold, refined, and unapologetically herself.
              </p>
              <p style="margin:0 0 36px;font-family:Arial,sans-serif;font-size:13px;color:rgba(245,237,228,0.55);line-height:1.85;">
                New arrivals, exclusive drops, and curated edits — all waiting for you.
              </p>
              <a href="${SHOP_URL}/products"
                 style="display:inline-block;padding:15px 40px;background:#C8B560;color:#1a1208;font-family:Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:0.25em;text-transform:uppercase;text-decoration:none;border-radius:3px;">
                Shop the Collection
              </a>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:36px 48px 0;">
              <div style="height:1px;background:rgba(200,181,96,0.15);"></div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 48px 36px;text-align:center;">
              <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:10px;color:rgba(245,237,228,0.2);line-height:1.7;">
                You&rsquo;re receiving this because you created an account at semilia.org.<br/>
                If this wasn&rsquo;t you, contact us at <a href="mailto:hello@semilia.org" style="color:#C8B560;text-decoration:none;">hello@semilia.org</a>.
              </p>
              <p style="margin:8px 0 0;font-family:Arial,sans-serif;font-size:10px;color:rgba(245,237,228,0.15);">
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
