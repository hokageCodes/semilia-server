import { Resend } from 'resend';
import { welcomeEmailTemplate } from '../emailTemplates/welcome';
import { newsletterConfirmationTemplate } from '../emailTemplates/newsletterConfirmation';
import { verificationEmailTemplate } from '../emailTemplates/verification';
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
    const html = verificationEmailTemplate(name, code);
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
