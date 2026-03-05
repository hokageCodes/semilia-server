import mongoose, { Document, Schema } from 'mongoose';


import { IVariant } from '../types';

interface IImage {
    url: string;
    public_id: string;
}

interface IReview {
    user: mongoose.Types.ObjectId;
    name?: string;
    rating: number;
    comment?: string;
    createdAt?: Date;
}

interface ICategory {
    main: 'Women' | 'Men' | 'Accessories' | 'Kids';
    sub: string;
}

export interface IProduct extends Document {
    name: string;
    description: string;
    brand?: string;
    category: ICategory;
    price: number;
    originalPrice?: number;
    discount?: number;
    countInStock: number;
    rating: number;
    numReviews: number;
    isFeatured: boolean;
    status: 'active' | 'inactive' | 'draft' | 'archived';
    slug: string;
    metaTitle?: string;
    metaDescription?: string;
    variants: IVariant[];
    lowStockThreshold?: number;
    trackInventory?: boolean;
    viewCount?: number;
    purchaseCount?: number;
    tags?: string[];
    createdBy?: mongoose.Types.ObjectId;
    mainImage?: string;
    images: IImage[];
    reviews: IReview[];
    createdAt?: Date;
    updatedAt?: Date;
    isInStock(quantity?: number): boolean;
}

const ProductSchema: Schema<IProduct> = new Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    brand: { type: String },
    category: {
        main: { type: String, enum: ['Women', 'Men', 'Accessories', 'Kids'], required: true },
        sub: { type: String, required: true },
    },
    price: {
        type: Number,
        required: true,
        min: [0, 'Price cannot be negative'],
        validate: {
            validator: (v: number) => v >= 0,
            message: 'Price must be a positive number',
        },
    },
    originalPrice: { type: Number, min: [0, 'Original price cannot be negative'] },
    discount: { type: Number, min: [0, 'Discount cannot be negative'], max: [100, 'Discount cannot exceed 100%'], default: 0 },
    countInStock: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['active', 'inactive', 'draft', 'archived'], default: 'active' },
    slug: { type: String, unique: true, lowercase: true, trim: true },
    metaTitle: { type: String },
    metaDescription: { type: String },
    variants: [
        {
            name: { type: String, required: true, trim: true },
            options: [
                {
                    value: { type: String, required: true, trim: true },
                    stock: { type: Number, default: 0 },
                }
            ],
            required: { type: Boolean, default: false },
        },
    ],
    lowStockThreshold: { type: Number, default: 10 },
    trackInventory: { type: Boolean, default: true },
    viewCount: { type: Number, default: 0 },
    purchaseCount: { type: Number, default: 0 },
    tags: [{ type: String }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    mainImage: { type: String, default: '' },
    images: [
        {
            url: { type: String, required: true },
            public_id: { type: String, required: true },
        },
    ],
    reviews: [
        {
            user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
            name: { type: String },
            rating: { type: Number, required: true },
            comment: { type: String },
            createdAt: { type: Date, default: Date.now },
        },
    ],
}, { timestamps: true });

// Indexes
ProductSchema.index({ isFeatured: 1, createdAt: -1 });
ProductSchema.index({ 'category.main': 1, 'category.sub': 1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ rating: -1 });
ProductSchema.index({ name: 'text', description: 'text', tags: 'text' });
ProductSchema.index({ countInStock: 1 });
ProductSchema.index({ createdAt: -1 });
ProductSchema.index({ status: 1 });
ProductSchema.index({ tags: 1 });
ProductSchema.index({ viewCount: -1 });
ProductSchema.index({ purchaseCount: -1 });

// Pre-save middleware
ProductSchema.pre<IProduct>('save', function (next) {
    if (this.images && this.images.length > 0 && !this.mainImage) {
        this.mainImage = this.images[0].url;
    }
    if (this.isModified('name') && !this.slug) {
        this.slug = this.name
            .toLowerCase()
            .replace(/[^a-z0-9 -]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-+|-+$/g, '');
    }
    if (this.originalPrice && this.originalPrice > this.price) {
        this.discount = Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
    }
    next();
});

ProductSchema.methods.isInStock = function (quantity = 1) {
    return this.countInStock >= quantity;
};

const Product = mongoose.model<IProduct>('Product', ProductSchema);
export default Product;
import mongoose, { Schema, Document } from 'mongoose';

interface IProduct extends Document {
    name: string;
    description: string;
    price: number;
    variants: string[];
    images: string[];
    stock: number;
    category: string;
    createdAt: Date;
    updatedAt: Date;
}

const ProductSchema: Schema = new Schema({
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    variants: { type: [String], default: [] },
    images: { type: [String], default: [] },
    stock: { type: Number, required: true, default: 0 },
    category: { type: String, required: true },
}, {
    timestamps: true,
});

const Product = mongoose.model<IProduct>('Product', ProductSchema);

export default Product;