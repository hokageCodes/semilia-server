const LOGO_URL = `${process.env.FRONTEND_URL || 'https://semilia-client.vercel.app'}/semilia-logo-nobg.png`;

export function verificationEmailTemplate(name: string, code: string): string {
  const firstName = name ? name.split(' ')[0] : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <meta http-equiv="X-UA-Compatible" content="IE=edge"/>
  <title>Verify your email — Semilia</title>
</head>
<body style="margin:0;padding:0;background:#f5f4f0;font-family:Georgia,serif;-webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f4f0;padding:48px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="520" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;width:100%;background:#1a1208;border-radius:6px;overflow:hidden;">

          <!-- Header with logo -->
          <tr>
            <td style="padding:40px 48px 32px;text-align:center;border-bottom:1px solid rgba(200,181,96,0.2);">
              <img src="${LOGO_URL}" alt="SEMILIA" width="120" style="display:inline-block;width:120px;height:auto;max-width:120px;" />
              <p style="margin:10px 0 0;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.4em;text-transform:uppercase;">Contemporary African Fashion</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:44px 48px 36px;">
              <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:11px;font-weight:400;color:#C8B560;letter-spacing:0.3em;text-transform:uppercase;">Email Verification</p>
              <p style="margin:0 0 16px;font-family:Georgia,serif;font-size:24px;color:#f5ede4;line-height:1.3;">
                ${firstName ? `Hello, ${firstName}.` : 'One last step.'}
              </p>
              <p style="margin:0 0 36px;font-family:Arial,sans-serif;font-size:13px;color:rgba(245,237,228,0.55);line-height:1.8;">
                Use the code below to verify your Semilia account. It expires in <strong style="color:rgba(245,237,228,0.8);">15 minutes</strong>.
              </p>

              <!-- OTP Box -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:36px;">
                <tr>
                  <td style="background:rgba(200,181,96,0.1);border:1px solid rgba(200,181,96,0.35);border-radius:4px;padding:28px 20px;text-align:center;">
                    <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:10px;font-weight:700;color:rgba(200,181,96,0.6);letter-spacing:0.3em;text-transform:uppercase;">Your verification code</p>
                    <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:42px;font-weight:700;color:#C8B560;letter-spacing:0.35em;line-height:1;">${code}</p>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;color:rgba(245,237,228,0.2);line-height:1.7;">
                If you didn't create a Semilia account, you can safely ignore this email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:rgba(0,0,0,0.25);padding:20px 48px;border-top:1px solid rgba(200,181,96,0.1);">
              <p style="margin:0;font-family:Arial,sans-serif;font-size:10px;color:rgba(245,237,228,0.18);text-align:center;">
                © ${new Date().getFullYear()} Semilia by Tailorgirl Fashion. All rights reserved.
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
