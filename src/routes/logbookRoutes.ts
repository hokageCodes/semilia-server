import { Router } from 'express';
import {
    getActiveEntries,
    getAllEntries,
    getEntryById,
    createEntry,
    updateEntry,
    deleteEntry,
} from '../controllers/logbookController';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware';
import { upload, uploadToCloudinary } from '../middleware/imageUpload';

const router = Router();

// Public
router.get('/', getActiveEntries);

// Admin — all entries + CRUD
router.get('/all', authMiddleware, adminMiddleware, getAllEntries);
router.get('/:id', authMiddleware, adminMiddleware, getEntryById);
router.post('/', authMiddleware, adminMiddleware, createEntry);
router.put('/:id', authMiddleware, adminMiddleware, updateEntry);
router.delete('/:id', authMiddleware, adminMiddleware, deleteEntry);

// Image upload (reuses same Cloudinary middleware)
router.post('/upload-image', authMiddleware, adminMiddleware, upload.single('image'), uploadToCloudinary, (req, res) => {
    res.json({ url: (req as any).cloudinaryUrl, public_id: (req as any).cloudinaryPublicId });
});

export default router;
