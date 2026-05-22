import { Router } from 'express';
import { 
    createProduct, 
    getProductById, 
    updateProduct, 
    deleteProduct, 
    getAllProducts,
    getAdminProducts,
} from '../controllers/productController';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware';
import { validateProduct } from '../utils/validators';
import { upload, uploadToCloudinary, uploadFileToCloudinary } from '../middleware/imageUpload';
import { createReview, getProductReviews, deleteReview } from '../controllers/reviewController';

const router = Router();

// Image upload endpoints (admin/shop owner only)
// Secure, validated, optimized single image upload
router.post('/upload-image', authMiddleware, adminMiddleware, upload.single('image'), uploadToCloudinary, (req, res) => {
    res.json({ url: (req as any).cloudinaryUrl, public_id: (req as any).cloudinaryPublicId });
});

// Secure, validated, optimized multiple image upload
router.post('/upload-images', authMiddleware, adminMiddleware, upload.array('images', 5), async (req, res) => {
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files?.length) {
        return res.status(400).json({ message: 'No files uploaded' });
    }
    try {
        const images = await Promise.all(
            files.map(async (file) => {
                const { url, public_id } = await uploadFileToCloudinary(file);
                return { url, public_id };
            }),
        );
        res.json({ images });
    } catch {
        res.status(500).json({ message: 'Cloudinary upload failed' });
    }
});

// Product reviews
router.post('/:id/reviews', authMiddleware, createReview);
router.get('/:id/reviews', getProductReviews);
router.delete('/:id/reviews/:reviewId', authMiddleware, deleteReview);

// Admin list (before /:id)
router.get('/admin/all', authMiddleware, adminMiddleware, getAdminProducts);

// Admin/shop owner only CRUD
router.post('/', authMiddleware, adminMiddleware, validateProduct, createProduct);
router.put('/:id', authMiddleware, adminMiddleware, validateProduct, updateProduct);
router.delete('/:id', authMiddleware, adminMiddleware, deleteProduct);

// Public endpoints
router.get('/', getAllProducts);
router.get('/:id', getProductById);

export default router;