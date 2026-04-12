import { Request, Response } from 'express';
import Logbook from '../models/Logbook';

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
        const entry = new Logbook(req.body);
        await entry.save();
        res.status(201).json(entry);
    } catch {
        res.status(500).json({ message: 'Error creating entry' });
    }
};

export const updateEntry = async (req: Request, res: Response) => {
    try {
        const entry = await Logbook.findByIdAndUpdate(req.params.id, req.body, { new: true });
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
