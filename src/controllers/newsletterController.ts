import { Request, Response, NextFunction } from 'express';
import Newsletter from '../models/Newsletter';
import { CustomError, ValidationError } from '../utils/CustomError';
import { z } from 'zod';
import { sendNewsletterConfirmation } from '../utils/mailer';

const emailSchema = z.object({
    email: z.string().email('Please enter a valid email address'),
    source: z.string().optional(),
});

/** Same payload in all success paths — avoids email / subscription enumeration. */
const SUBSCRIBE_OK = { status: 'success', message: "You're on the list. Watch your inbox." };
const UNSUBSCRIBE_OK = { status: 'success', message: 'Preference updated.' };

// POST /api/newsletter/subscribe — public
export const subscribe = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = emailSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new ValidationError(parsed.error.issues.map(e => e.message).join(', ')));
        }

        const { email, source = 'website' } = parsed.data;

        const existing = await Newsletter.findOne({ email });
        if (existing) {
            if (existing.status === 'active') {
                return res.status(200).json(SUBSCRIBE_OK);
            }
            existing.status = 'active';
            await existing.save();
            return res.status(200).json(SUBSCRIBE_OK);
        }

        await Newsletter.create({ email, source });

        try {
            await sendNewsletterConfirmation(email);
        } catch (err: unknown) {
            console.error('[Newsletter] confirmation email failed:', err);
        }

        res.status(200).json(SUBSCRIBE_OK);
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

        const [subscribers, total, activeCount, unsubscribedCount] = await Promise.all([
            Newsletter.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Newsletter.countDocuments(filter),
            Newsletter.countDocuments({ status: 'active' }),
            Newsletter.countDocuments({ status: 'unsubscribed' }),
        ]);

        res.status(200).json({
            subscribers,
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit) || 1,
            stats: {
                active: activeCount,
                unsubscribed: unsubscribedCount,
                total: activeCount + unsubscribedCount,
            },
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

// GET /api/newsletter/me-status — authenticated; status only for the signed-in user's email
export const getMyNewsletterStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const email = String((req as any).user?.email ?? '')
            .trim()
            .toLowerCase();
        if (!email) {
            return res.status(400).json({ message: 'Email required' });
        }
        const record = await Newsletter.findOne({ email }).collation({ locale: 'en', strength: 2 });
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
        const record = await Newsletter.findOne({ email }).collation({ locale: 'en', strength: 2 });
        if (record && record.status === 'active') {
            record.status = 'unsubscribed';
            await record.save();
        }
        res.status(200).json(UNSUBSCRIBE_OK);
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
