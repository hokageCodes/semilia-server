import { Router } from 'express';
import {
    createCollection,
    getAllCollections,
    getAdminCollections,
    getCollectionById,
    updateCollection,
    deleteCollection
} from '../controllers/collectionController';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Admin
router.get('/admin/all', authMiddleware, adminMiddleware, getAdminCollections);
router.post('/', authMiddleware, adminMiddleware, createCollection);
router.put('/:id', authMiddleware, adminMiddleware, updateCollection);
router.delete('/:id', authMiddleware, adminMiddleware, deleteCollection);

// Public
router.get('/', getAllCollections);
router.get('/:id', getCollectionById);

export default router;
