import { Resend } from 'resend';
import { welcomeEmailTemplate } from '../emailTemplates/welcome';
import { newsletterConfirmationTemplate } from '../emailTemplates/newsletterConfirmation';
import nodemailer from 'nodemailer';

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM = process.env.EMAIL_FROM || 'Semilia <no-reply@semilia.org>';

let etherealTransport: nodemailer.Transporter | null = null;
let etherealReady: Promise<void> | null = null;

if (process.env.NODE_ENV !== 'production') {
  etherealReady = nodemailer.createTestAccount().then(testAccount => {
    etherealTransport = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('[Ethereal] Test account created. Emails will be preview-only in dev.');
  }).catch(err => {
    console.error('[Ethereal] Failed to create test account:', err);
    etherealTransport = null;
  });
}

// Unified mailer function — all emails go through here
export async function sendMail({
    to,
    subject,
    html,
    text,
    from,
    attachments,
}: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    from?: string;
    attachments?: any[];
}) {
    if (process.env.NODE_ENV !== 'production') {
        if (etherealReady) await etherealReady;
        if (etherealTransport) {
            try {
                const info = await etherealTransport.sendMail({
                    from: from || FROM,
                    to,
                    subject,
                    html,
                    text,
                    attachments,
                });
                console.log('Ethereal email preview URL:', nodemailer.getTestMessageUrl(info));
                // Extract code if present in HTML (for verification emails)
                const codeMatch = html.match(/<p[^>]*>([0-9]{4,8})<\/p>/);
                if (codeMatch) {
                  console.log('[Ethereal] Verification code:', codeMatch[1]);
                }
                return;
            } catch (err) {
                console.error('[Ethereal] Email send failed:', err);
                // Fallback to logging email content
                const codeMatch = html.match(/<p[^>]*>([0-9]{4,8})<\/p>/);
                if (codeMatch) {
                  console.log('[Ethereal] Verification code:', codeMatch[1]);
                } else {
                  console.log('[Ethereal] Would send:', { to, subject, html });
                }
                return;
            }
        } else {
            // Fallback: log email content if transporter is not ready
            const codeMatch = html.match(/<p[^>]*>([0-9]{4,8})<\/p>/);
            if (codeMatch) {
              console.log('[Ethereal] Verification code:', codeMatch[1]);
            } else {
              console.log('[Ethereal] Transporter not ready. Would send:', { to, subject, html });
            }
            return;
        }
    }
    // Send with Resend
    const { error } = await resend.emails.send({
        from: from || FROM,
        to,
        subject,
        html,
        text,
    });

    if (error) {
        throw new Error(`Resend error: ${error.message}`);
    }
}

// Newsletter confirmation
export async function sendNewsletterConfirmation(to: string, link?: string) {
    const html = newsletterConfirmationTemplate(link || `${process.env.FRONTEND_URL || 'https://semilia-client.vercel.app'}/new-in`);
    await sendMail({
        to,
        subject: 'Welcome to Semilia Newsletter',
        html,
    });
}

// Email verification code
export async function sendVerificationEmail(to: string, name: string, code: string) {
    const html = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f5f4f0;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f4f0;padding:40px 0;">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0" style="background:#1a1208;border-radius:4px;overflow:hidden;">
        <tr>
          <td style="padding:36px 48px 28px;border-bottom:1px solid rgba(255,255,255,0.08);">
            <p style="margin:0;font-family:Georgia,serif;font-size:26px;color:#ffffff;letter-spacing:0.15em;text-transform:uppercase;">SEMILIA</p>
            <p style="margin:6px 0 0;font-family:Arial,sans-serif;font-size:9px;font-weight:700;color:#C8B560;letter-spacing:0.35em;text-transform:uppercase;">Contemporary African Fashion</p>
          </td>
        </tr>
        <tr>
          <td style="padding:40px 48px 32px;">
            <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:22px;color:#ffffff;">Verify your email${name ? `, ${name.split(' ')[0]}` : ''}.</p>
            <p style="margin:0 0 32px;font-family:Arial,sans-serif;font-size:13px;color:rgba(255,255,255,0.5);line-height:1.7;">Use the code below to verify your Semilia account. It expires in 15 minutes.</p>
            <div style="background:rgba(200,181,96,0.12);border:1px solid rgba(200,181,96,0.3);border-radius:4px;padding:24px;text-align:center;margin-bottom:28px;">
              <p style="margin:0;font-family:monospace;font-size:36px;font-weight:700;color:#C8B560;letter-spacing:0.3em;">${code}</p>
            </div>
            <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;color:rgba(255,255,255,0.25);line-height:1.7;">If you didn't create a Semilia account, you can safely ignore this email.</p>
          </td>
        </tr>
        <tr>
          <td style="background:rgba(0,0,0,0.2);padding:20px 48px;">
            <p style="margin:0;font-family:Arial,sans-serif;font-size:10px;color:rgba(255,255,255,0.2);">© ${new Date().getFullYear()} Semilia by Tailorgirl Fashion.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
    await sendMail({ to, subject: 'Your Semilia verification code', html });
}

// Welcome email for new users
export async function sendWelcomeEmail(to: string, name: string) {
    const html = welcomeEmailTemplate(name);
    await sendMail({
        to,
        subject: 'Welcome to Semilia',
        html,
    });
}
