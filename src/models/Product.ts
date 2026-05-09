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
    /** When true, show sold-out messaging. Purchase is blocked unless preorderAvailable. */
    soldOut: boolean;
    /** When true, orders are treated as preorders (fulfillment later). */
    preorderAvailable: boolean;
    rating: number;
    numReviews: number;
    isFeatured: boolean;
    status: 'active' | 'inactive' | 'draft' | 'archived';
    slug: string;
    metaTitle?: string;
    metaDescription?: string;
    variants: IVariant[];
    viewCount?: number;
    purchaseCount?: number;
    tags?: string[];
    createdBy?: mongoose.Types.ObjectId;
    updatedBy?: mongoose.Types.ObjectId;
    mainImage?: string;
    images: IImage[];
    reviews: mongoose.Types.ObjectId[];
    createdAt?: Date;
    updatedAt?: Date;
}

const ProductSchema: Schema<IProduct> = new Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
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
    soldOut: { type: Boolean, default: false, index: true },
    preorderAvailable: { type: Boolean, default: false },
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
                },
            ],
            required: { type: Boolean, default: false },
        },
    ],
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
    reviews: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Review' }],
}, { timestamps: true });

ProductSchema.index({ isFeatured: 1, createdAt: -1 });
ProductSchema.index({ 'category.main': 1, 'category.sub': 1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ rating: -1 });
ProductSchema.index({ name: 'text', description: 'text', tags: 'text' });
ProductSchema.index({ createdAt: -1 });
ProductSchema.index({ status: 1 });
ProductSchema.index({ tags: 1 });
ProductSchema.index({ viewCount: -1 });
ProductSchema.index({ purchaseCount: -1 });

ProductSchema.pre('save', function () {
    if (this.images && this.images.length > 0 && !this.mainImage) {
        this.mainImage = (this.images[0] as any).url;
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
});

const Product = mongoose.model<IProduct>('Product', ProductSchema);
export default Product;
