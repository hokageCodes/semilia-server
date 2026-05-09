import { Resend } from 'resend';
import { welcomeEmailTemplate } from '../emailTemplates/welcome';
import { newsletterConfirmationTemplate } from '../emailTemplates/newsletterConfirmation';
import { verificationEmailTemplate } from '../emailTemplates/verification';

/** Read at send time so dotenv / platform env is always applied (not module-load order). */
function resolveDefaultFrom(): string {
    const raw = process.env.EMAIL_FROM?.trim();
    return raw || 'Semilia <onboarding@resend.dev>';
}

function getResend(): Resend {
    const key = process.env.RESEND_API_KEY?.trim();
    if (!key) {
        throw new Error('RESEND_API_KEY is not set — cannot send email.');
    }
    return new Resend(key);
}

function logResendFailure(
    error: { message?: string; name?: string },
    context: { to: string; subject: string; from: string },
) {
    let hint = '';
    if (error.name === 'invalid_from_address') {
        hint =
            ' Use EMAIL_FROM with an address on your verified Resend domain (e.g. Semilia <noreply@yourdomain.com>).';
    } else if (error.name === 'missing_api_key' || error.name === 'invalid_api_Key') {
        hint = ' Set RESEND_API_KEY on this API server (same host that handles /api/auth/register).';
    }
    console.error('[Resend] Send failed:', error.name, error.message, context, hint);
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
    const recipient = String(to).trim();
    if (!recipient) {
        throw new Error('sendMail: recipient is empty');
    }

    const resend = getResend();
    const fromAddr = (from ?? resolveDefaultFrom()).trim();
    const { data, error } = await resend.emails.send({
        from: fromAddr,
        to: recipient,
        subject,
        html,
        text,
    });

    if (error) {
        logResendFailure(error, { to: recipient, subject, from: fromAddr });
        throw new Error(`Resend error (${error.name}): ${error.message}`);
    }

    if (process.env.NODE_ENV !== 'production') {
        console.log('[Resend] Sent:', { to: recipient, subject, id: data?.id });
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
