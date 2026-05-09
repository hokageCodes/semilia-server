import { Request, Response } from 'express';
import Product from '../models/Product';

// Admin: Update product and variant stock
export const updateProductStock = async (req: Request, res: Response) => {
    try {
        const { countInStock, variants } = req.body;
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        if (typeof countInStock === 'number') {
            product.countInStock = countInStock;
        }
        // Update variant stock if provided
        if (Array.isArray(variants)) {
            for (const variantUpdate of variants) {
                const variant = product.variants.find(v => v.name === variantUpdate.name);
                if (variant && Array.isArray(variant.options) && Array.isArray(variantUpdate.options)) {
                    for (const optionUpdate of variantUpdate.options) {
                        const option = variant.options.find(o => o.value === optionUpdate.value);
                        if (option && typeof optionUpdate.stock === 'number') {
                            option.stock = optionUpdate.stock;
                        }
                    }
                }
            }
        }
        await product.save();
        res.status(200).json(product);
    } catch (error) {
        res.status(500).json({ message: 'Error updating stock' });
    }
};

// Create a new product
export const createProduct = async (req: Request, res: Response) => {
    try {
        const productData = req.body;
        const newProduct = new Product(productData);
        await newProduct.save();
        res.status(201).json(newProduct);
    } catch (error) {
        res.status(500).json({ message: 'Error creating product' });
    }
};

// Get all products (public listing with filtering, pagination, and variant support)
export const getAllProducts = async (req: Request, res: Response) => {
    try {
        const { page = 1, limit = 20, category, search, minPrice, maxPrice, isFeatured, status, sortBy, sortOrder } = req.query;
        const match: any = {};
        if (category) {
            const raw = String(category).trim();
            const main =
                /^female$/i.test(raw) ? 'Women' : /^male$/i.test(raw) ? 'Men' : raw;
            match['category.main'] = main;
        }
        if (status) match.status = status;
        if (isFeatured) match.isFeatured = isFeatured === 'true';
        if (minPrice) match.price = { ...match.price, $gte: Number(minPrice) };
        if (maxPrice) match.price = { ...match.price, $lte: Number(maxPrice) };
        if (search) match.$text = { $search: search };

        const safeLimit = Math.min(Number(limit), 100);
        const skip = (Number(page) - 1) * safeLimit;

        // Whitelist sortBy to prevent arbitrary field injection
        const SORTABLE_FIELDS = new Set(['price', 'createdAt', 'name', 'countInStock', 'rating', 'purchaseCount']);
        const sort: any = {};
        if (sortBy && SORTABLE_FIELDS.has(sortBy as string)) {
            sort[sortBy as string] = sortOrder === 'asc' ? 1 : -1;
        } else {
            sort.createdAt = -1;
        }

        const pipeline: any[] = [
            { $match: match },
            { $sort: sort },
            { $skip: skip },
            { $limit: safeLimit },
            { $project: { __v: 0 } },
        ];
        const products = await Product.aggregate(pipeline);
        const total = await Product.countDocuments(match);
        res.status(200).json({
            products,
            page: Number(page),
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit),
        });
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving products' });
    }
};

// Get a product by ID (public detail view with variants, images, and reviews)
export const getProductById = async (req: Request, res: Response) => {
    try {
        const product = await Product.findById(req.params.id)
            .select('-__v')
            .lean();
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.status(200).json(product);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving product' });
    }
};

// Update a product
export const updateProduct = async (req: Request, res: Response) => {
    try {
        const body = { ...req.body };
        // Always derive mainImage from images array
        if (Array.isArray(body.images) && body.images.length > 0) {
            body.mainImage = body.images[0].url;
        } else if (Array.isArray(body.images) && body.images.length === 0) {
            body.mainImage = '';
        }
        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            { $set: body },
            { new: true, runValidators: true }
        );
        if (!updatedProduct) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.status(200).json(updatedProduct);
    } catch (error) {
        console.error('[updateProduct] error:', error);
        res.status(500).json({ message: 'Error updating product' });
    }
};

// Delete a product
export const deleteProduct = async (req: Request, res: Response) => {
    try {
        const deletedProduct = await Product.findByIdAndDelete(req.params.id);
        if (!deletedProduct) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting product' });
    }
};