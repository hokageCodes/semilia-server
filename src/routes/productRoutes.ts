import { Router } from 'express';
import { 
    createProduct, 
    getProductById, 
    updateProduct, 
    deleteProduct, 
    getAllProducts, 
    updateProductStock 
} from '../controllers/productController';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware';
import { validateProduct } from '../utils/validators';
import { upload, uploadToCloudinary } from '../middleware/imageUpload';
import { createReview, getProductReviews, deleteReview } from '../controllers/reviewController';

const router = Router();

// Admin: Update product and variant stock
router.patch('/:id/stock', authMiddleware, adminMiddleware, updateProductStock);

// Image upload endpoints (admin/shop owner only)
// Secure, validated, optimized single image upload
router.post('/upload-image', authMiddleware, adminMiddleware, upload.single('image'), uploadToCloudinary, (req, res) => {
    res.json({ url: (req as any).cloudinaryUrl, public_id: (req as any).cloudinaryPublicId });
});

// Secure, validated, optimized multiple image upload
router.post('/upload-images', authMiddleware, adminMiddleware, upload.array('images', 5), async (req, res, next) => {
    const files = (req as any).files;
    if (!files || !Array.isArray(files)) {
        return res.status(400).json({ message: 'No files uploaded' });
    }
    const results: any[] = [];
    for (const file of files) {
        await new Promise((resolve, reject) => {
            // Use uploadToCloudinary for each file
            const fakeReq = { ...req, file };
            uploadToCloudinary(fakeReq as any, res, (err: any) => {
                if (err) return reject(err);
                results.push({ url: (fakeReq as any).cloudinaryUrl, public_id: (fakeReq as any).cloudinaryPublicId });
                resolve(null);
            });
        });
    }
    res.json({ images: results });
});

// Product reviews
router.post('/:id/reviews', authMiddleware, createReview);
router.get('/:id/reviews', getProductReviews);
router.delete('/:id/reviews/:reviewId', authMiddleware, deleteReview);

// Admin/shop owner only CRUD
router.post('/', authMiddleware, adminMiddleware, validateProduct, createProduct);
router.put('/:id', authMiddleware, adminMiddleware, validateProduct, updateProduct);
router.delete('/:id', authMiddleware, adminMiddleware, deleteProduct);

// Public endpoints
router.get('/', getAllProducts);
router.get('/:id', getProductById);

export default router;