import { Request, Response } from 'express';
import { z } from 'zod';
import Logbook from '../models/Logbook';

const logbookCreateSchema = z.object({
    image: z.string().url().max(2048),
    caption: z.string().trim().min(1).max(2000),
    order: z.number().optional(),
    isActive: z.boolean().optional(),
});

const logbookUpdateSchema = logbookCreateSchema.partial();

// Public — returns up to 5 active entries sorted by order
export const getActiveEntries = async (_req: Request, res: Response) => {
    try {
        const entries = await Logbook.find({ isActive: true })
            .sort({ order: 1, createdAt: -1 })
            .limit(5);
        res.status(200).json(entries);
    } catch {
        res.status(500).json({ message: 'Error fetching logbook entries' });
    }
};

// Admin — returns all entries
export const getAllEntries = async (_req: Request, res: Response) => {
    try {
        const entries = await Logbook.find().sort({ order: 1, createdAt: -1 });
        res.status(200).json(entries);
    } catch {
        res.status(500).json({ message: 'Error fetching logbook entries' });
    }
};

export const getEntryById = async (req: Request, res: Response) => {
    try {
        const entry = await Logbook.findById(req.params.id);
        if (!entry) return res.status(404).json({ message: 'Entry not found' });
        res.status(200).json(entry);
    } catch {
        res.status(500).json({ message: 'Error fetching entry' });
    }
};

export const createEntry = async (req: Request, res: Response) => {
    try {
        const parsed = logbookCreateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
        }
        const entry = new Logbook(parsed.data);
        await entry.save();
        res.status(201).json(entry);
    } catch {
        res.status(500).json({ message: 'Error creating entry' });
    }
};

export const updateEntry = async (req: Request, res: Response) => {
    try {
        const parsed = logbookUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
        }
        if (Object.keys(parsed.data).length === 0) {
            return res.status(400).json({ message: 'No valid fields to update' });
        }
        const entry = await Logbook.findByIdAndUpdate(req.params.id, parsed.data, { new: true });
        if (!entry) return res.status(404).json({ message: 'Entry not found' });
        res.status(200).json(entry);
    } catch {
        res.status(500).json({ message: 'Error updating entry' });
    }
};

export const deleteEntry = async (req: Request, res: Response) => {
    try {
        const entry = await Logbook.findByIdAndDelete(req.params.id);
        if (!entry) return res.status(404).json({ message: 'Entry not found' });
        res.status(204).send();
    } catch {
        res.status(500).json({ message: 'Error deleting entry' });
    }
};
