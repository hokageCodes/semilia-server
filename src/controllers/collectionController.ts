import { Request, Response } from 'express';
import Collection from '../models/Collection';

// Create a new collection
export const createCollection = async (req: Request, res: Response) => {
    try {
        const collection = new Collection(req.body);
        await collection.save();
        res.status(201).json(collection);
    } catch (error) {
        res.status(500).json({ message: 'Error creating collection', error });
    }
};

// Get all collections
export const getAllCollections = async (req: Request, res: Response) => {
    try {
        const collections = await Collection.find();
        res.status(200).json(collections);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving collections', error });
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
        res.status(500).json({ message: 'Error retrieving collection', error });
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
        res.status(500).json({ message: 'Error updating collection', error });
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
        res.status(500).json({ message: 'Error deleting collection', error });
    }
};
