import { Router } from 'express';
import { 
    createProduct, 
    getProductById, 
    updateProduct, 
    deleteProduct, 
    getAllProducts 
} from '../controllers/productController';

const router = Router();

router.post('/', createProduct);
router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);

export default router;