import { Resend } from 'resend';
import { welcomeEmailTemplate } from '../emailTemplates/welcome';
import { newsletterConfirmationTemplate } from '../emailTemplates/newsletterConfirmation';

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM = process.env.EMAIL_FROM || 'Semilia <no-reply@semilia.com>';

// Unified mailer function — all emails go through here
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
    attachments?: any[]; // kept for API compatibility, not used by Resend
}) {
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

// Welcome email for new users
export async function sendWelcomeEmail(to: string, name: string) {
    const html = welcomeEmailTemplate(name);
    await sendMail({
        to,
        subject: 'Welcome to Semilia',
        html,
    });
}
