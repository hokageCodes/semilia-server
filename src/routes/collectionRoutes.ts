import { Router } from 'express';
import {
    createCollection,
    getAllCollections,
    getCollectionById,
    updateCollection,
    deleteCollection
} from '../controllers/collectionController';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Admin/shop owner only CRUD
router.post('/', authMiddleware, adminMiddleware, createCollection);
router.put('/:id', authMiddleware, adminMiddleware, updateCollection);
router.delete('/:id', authMiddleware, adminMiddleware, deleteCollection);

// Public endpoints
router.get('/', getAllCollections);
router.get('/:id', getCollectionById);

export default router;
