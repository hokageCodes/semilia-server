import mongoose, { Schema, Document } from 'mongoose';

export interface ICoupon extends Document {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  expiry: Date;
  usageLimit: number;
  minOrder?: number;
  usedCount: number;
  usedBy: mongoose.Types.ObjectId[];
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const CouponSchema: Schema = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['percent', 'fixed'], required: true },
  value: { type: Number, required: true },
  expiry: { type: Date, required: true },
  usageLimit: { type: Number, required: true },
  minOrder: { type: Number },
  usedCount: { type: Number, default: 0 },
  usedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const Coupon = mongoose.model<ICoupon>('Coupon', CouponSchema);
export default Coupon;import mongoose, { Document, Schema } from 'mongoose';

export interface ICoupon extends Document {
  code: string;
  description?: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderValue?: number;
  maxDiscountValue?: number;
  startDate?: Date;
  endDate?: Date;
  usageLimit?: number;
  usedCount?: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const CouponSchema: Schema<ICoupon> = new Schema({
  code: { type: String, required: true, unique: true, trim: true },
  description: { type: String },
  discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
  discountValue: { type: Number, required: true },
  minOrderValue: { type: Number },
  maxDiscountValue: { type: Number },
  startDate: { type: Date },
  endDate: { type: Date },
  usageLimit: { type: Number },
  usedCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const Coupon = mongoose.model<ICoupon>('Coupon', CouponSchema);
export default Coupon;
