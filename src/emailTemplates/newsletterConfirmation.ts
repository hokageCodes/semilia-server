// Newsletter confirmation email template
export function newsletterConfirmationTemplate(link: string): string {
  return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f5f4f0;font-family:Georgia,serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f4f0;padding:40px 0;">
        <tr>
            <td align="center">
                <table width="560" cellpadding="0" cellspacing="0" style="background:#1a1a1a;border-radius:4px;overflow:hidden;">
                    <!-- Header -->
                    <tr>
                        <td style="padding:40px 48px 32px;border-bottom:1px solid rgba(255,255,255,0.08);">
                            <p style="margin:0;font-family:Georgia,serif;font-size:28px;font-weight:400;color:#ffffff;letter-spacing:0.15em;text-transform:uppercase;">
                                SEMILIA
                            </p>
                            <p style="margin:6px 0 0;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.35em;text-transform:uppercase;">
                                Contemporary African Fashion
                            </p>
                        </td>
                    </tr>
                    <!-- Body -->
                    <tr>
                        <td style="padding:48px 48px 40px;">
                            <p style="margin:0 0 16px;font-family:Georgia,serif;font-size:24px;color:#ffffff;line-height:1.3;">
                                Welcome to the inner circle.
                            </p>
                            <p style="margin:0 0 24px;font-family:Arial,sans-serif;font-size:13px;color:rgba(255,255,255,0.55);line-height:1.8;">
                                You've just joined the Semilia community — where contemporary African fashion meets intentional style.
                                Expect first looks at new arrivals, exclusive offers, and behind-the-scenes moments delivered straight to your inbox.
                            </p>
                            <p style="margin:0 0 32px;font-family:Arial,sans-serif;font-size:13px;color:rgba(255,255,255,0.55);line-height:1.8;">
                                In the meantime, explore what's already waiting for you.
                            </p>
                            <a href="${link}"
                               style="display:inline-block;padding:14px 32px;background:#C8B560;color:#1a1a1a;font-family:Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;text-decoration:none;border-radius:2px;">
                                Shop New Arrivals
                            </a>
                        </td>
                    </tr>
                    <!-- Divider -->
                    <tr>
                        <td style="padding:0 48px;">
                            <div style="height:1px;background:rgba(255,255,255,0.08);"></div>
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style="padding:28px 48px 40px;">
                            <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:10px;color:rgba(255,255,255,0.25);line-height:1.7;">
                                You're receiving this because you subscribed at semilia.com.
                                If this wasn't you, you can safely ignore this email.
                            </p>
                            <p style="margin:0;font-family:Arial,sans-serif;font-size:10px;color:rgba(255,255,255,0.2);">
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
