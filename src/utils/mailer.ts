import { Resend } from 'resend';
import { welcomeEmailTemplate } from '../emailTemplates/welcome';
import { newsletterConfirmationTemplate } from '../emailTemplates/newsletterConfirmation';
import { verificationEmailTemplate } from '../emailTemplates/verification';

const FROM = process.env.EMAIL_FROM || 'Semilia <onboarding@resend.dev>';

function getResend(): Resend {
    const key = process.env.RESEND_API_KEY;
    if (!key) {
        throw new Error('RESEND_API_KEY is not set — cannot send email.');
    }
    return new Resend(key);
}

/** All transactional mail goes through Resend only (no Nodemailer / SMTP). */
export async function sendMail({
    to,
    subject,
    html,
    text,
    from,
}: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    from?: string;
    attachments?: unknown[];
}) {
    const resend = getResend();
    const { data, error } = await resend.emails.send({
        from: from || FROM,
        to,
        subject,
        html,
        text,
    });

    if (error) {
        console.error('[Resend] Send failed:', error.message, { to, subject });
        throw new Error(`Resend error: ${error.message}`);
    }

    if (process.env.NODE_ENV !== 'production') {
        console.log('[Resend] Email queued:', { to, subject, id: data?.id });
    }
}

export async function sendNewsletterConfirmation(to: string, link?: string) {
    const base =
        process.env.FRONTEND_URL ||
        process.env.CLIENT_URL ||
        'https://semilia-client.vercel.app';
    const shopLink = link || `${base.replace(/\/$/, '')}/new-in`;
    const html = newsletterConfirmationTemplate(shopLink);
    await sendMail({
        to,
        subject: 'Welcome to Semilia Newsletter',
        html,
    });
}

export async function sendVerificationEmail(to: string, name: string, code: string) {
    const html = verificationEmailTemplate(name, code);
    await sendMail({ to, subject: 'Your Semilia verification code', html });
}

export async function sendWelcomeEmail(to: string, name: string) {
    const html = welcomeEmailTemplate(name);
    await sendMail({
        to,
        subject: 'Welcome to Semilia',
        html,
    });
}
