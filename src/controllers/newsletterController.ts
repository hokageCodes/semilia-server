import { Request, Response, NextFunction } from 'express';
import Newsletter from '../models/Newsletter';
import { CustomError, ValidationError } from '../utils/CustomError';
import { z } from 'zod';
import { sendNewsletterConfirmation } from '../utils/mailer';

const emailSchema = z.object({
    email: z.string().email('Please enter a valid email address'),
    source: z.string().optional(),
});

// POST /api/newsletter/subscribe — public
export const subscribe = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = emailSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new ValidationError(parsed.error.issues.map(e => e.message).join(', ')));
        }

        const { email, source = 'website' } = parsed.data;

        // Check if already subscribed
        const existing = await Newsletter.findOne({ email });
        if (existing) {
            if (existing.status === 'active') {
                // Friendly — not an error
                return res.status(200).json({
                    status: 'success',
                    message: "You're already on the list!",
                    alreadySubscribed: true,
                });
            }
            // Was unsubscribed — re-activate
            existing.status = 'active';
            await existing.save();
            return res.status(200).json({
                status: 'success',
                message: "Welcome back — you're on the list again.",
            });
        }

        await Newsletter.create({ email, source });

        try {
            await sendNewsletterConfirmation(email);
        } catch (err: unknown) {
            console.error('[Newsletter] confirmation email failed:', err);
            // Subscriber is saved; still return success but surface email failure in logs
        }

        res.status(201).json({
            status: 'success',
            message: "You're on the list. Watch your inbox.",
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/newsletter — admin only
export const getAllSubscribers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = Math.max(1, parseInt(req.query.page as string) || 1);
        const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
        const search = (req.query.search as string)?.trim() || '';
        const status = (req.query.status as string) || '';

        const filter: Record<string, any> = {};
        if (search) {
            const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 100);
            filter.email = { $regex: escaped, $options: 'i' };
        }
        if (status === 'active' || status === 'unsubscribed') filter.status = status;

        const [subscribers, total] = await Promise.all([
            Newsletter.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Newsletter.countDocuments(filter),
        ]);

        res.status(200).json({
            subscribers,
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/newsletter/:id — admin only
export const deleteSubscriber = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const deleted = await Newsletter.findByIdAndDelete(req.params.id);
        if (!deleted) return next(new CustomError('Subscriber not found', 404));
        res.status(200).json({ status: 'success', message: 'Subscriber removed' });
    } catch (error) {
        next(error);
    }
};

// GET /api/newsletter/check?email=... — check subscription status
export const checkStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const email = (req.query.email as string)?.trim().toLowerCase();
        if (!email) return res.status(400).json({ message: 'Email is required' });
        const record = await Newsletter.findOne({ email });
        res.status(200).json({
            subscribed: record?.status === 'active',
            status: record?.status ?? null,
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/newsletter/unsubscribe — unsubscribe by email
export const unsubscribe = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = emailSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new ValidationError(parsed.error.issues.map(e => e.message).join(', ')));
        }
        const { email } = parsed.data;
        const record = await Newsletter.findOne({ email });
        if (!record || record.status === 'unsubscribed') {
            return res.status(200).json({ status: 'success', message: 'Already unsubscribed.' });
        }
        record.status = 'unsubscribed';
        await record.save();
        res.status(200).json({ status: 'success', message: 'You have been unsubscribed.' });
    } catch (error) {
        next(error);
    }
};
export const exportCSV = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const subscribers = await Newsletter.find({ status: 'active' })
            .sort({ createdAt: -1 })
            .lean();

        const rows = ['email,status,source,subscribed_at'];
        for (const s of subscribers) {
            const date = new Date(s.createdAt as Date).toISOString().split('T')[0];
            rows.push(`${s.email},${s.status},${s.source},${date}`);
        }

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="semilia-subscribers.csv"');
        res.status(200).send(rows.join('\n'));
    } catch (error) {
        next(error);
    }
};
