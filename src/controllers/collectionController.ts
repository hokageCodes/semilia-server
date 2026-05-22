import { Request, Response } from 'express';
import Collection from '../models/Collection';

// Create a new collection
export const createCollection = async (req: Request, res: Response) => {
    try {
        const collection = new Collection(req.body);
        await collection.save();
        res.status(201).json(collection);
    } catch (error) {
        res.status(500).json({ message: 'Error creating collection' });
    }
};

// Public — all collections (storefront)
export const getAllCollections = async (_req: Request, res: Response) => {
    try {
        const collections = await Collection.find().sort({ createdAt: -1 });
        res.status(200).json(collections);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving collections' });
    }
};

// Admin — paginated list with optional search
export const getAdminCollections = async (req: Request, res: Response) => {
    try {
        const { page = 1, limit = 10, search } = req.query;
        const match: Record<string, unknown> = {};
        if (typeof search === 'string' && search.trim()) {
            const q = search.trim();
            match.$or = [
                { name: { $regex: q, $options: 'i' } },
                { description: { $regex: q, $options: 'i' } },
                { season: { $regex: q, $options: 'i' } },
            ];
        }

        const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
        const skip = (Math.max(Number(page) || 1, 1) - 1) * safeLimit;

        const [collections, total, allTotal, withBanner] = await Promise.all([
            Collection.find(match).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
            Collection.countDocuments(match),
            Collection.countDocuments(),
            Collection.countDocuments({ bannerImage: { $exists: true, $nin: [null, ''] } }),
        ]);

        res.status(200).json({
            collections,
            page: Number(page) || 1,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit) || 1,
            stats: {
                total: allTotal,
                withBanner,
            },
        });
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving collections' });
    }
};

// Get a collection by ID
export const getCollectionById = async (req: Request, res: Response) => {
    try {
        const collection = await Collection.findById(req.params.id);
        if (!collection) {
            return res.status(404).json({ message: 'Collection not found' });
        }
        res.status(200).json(collection);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving collection' });
    }
};

// Update a collection
export const updateCollection = async (req: Request, res: Response) => {
    try {
        const updatedCollection = await Collection.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedCollection) {
            return res.status(404).json({ message: 'Collection not found' });
        }
        res.status(200).json(updatedCollection);
    } catch (error) {
        res.status(500).json({ message: 'Error updating collection' });
    }
};

// Delete a collection
export const deleteCollection = async (req: Request, res: Response) => {
    try {
        const deletedCollection = await Collection.findByIdAndDelete(req.params.id);
        if (!deletedCollection) {
            return res.status(404).json({ message: 'Collection not found' });
        }
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting collection' });
    }
};
