import mongoose, { Schema, Document } from 'mongoose';

import { IOrderItem } from '../types';

const ShippingAddressSchema = new Schema({
    fullName: { type: String, required: true, maxlength: 120, trim: true },
    phone:    { type: String, required: true, maxlength: 30,  trim: true },
    address:  { type: String, required: true, maxlength: 300, trim: true },
    city:     { type: String, required: true, maxlength: 100, trim: true },
    state:    { type: String, maxlength: 100, trim: true },
    country:  { type: String, maxlength: 100, trim: true },
    zipCode:  { type: String, maxlength: 20,  trim: true },
}, { _id: false });

interface IShippingAddress {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    state?: string;
    country?: string;
    zipCode?: string;
}

interface IOrder extends Document {
    orderNumber: string;
    userId?: mongoose.Types.ObjectId;
    guestEmail?: string;
    items: IOrderItem[];
    totalPrice: number;
    shippingAddress: IShippingAddress;
    paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
    orderStatus: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
    coupon?: mongoose.Types.ObjectId;
    deliveryMode?: string;
    shippingFee?: number;
    shippingFeePending?: boolean;
    discount?: number;
    note?: string;
    trackingNumber?: string;
    createdAt?: Date;
    updatedAt?: Date;
}


const OrderItemSchema: Schema = new Schema({
    productId: { type: Schema.Types.ObjectId, required: true, ref: 'Product' },
    productSnapshot: { type: Schema.Types.Mixed, required: true },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true },
    isPreorder: { type: Boolean, default: false },
    variant: {
        size: { type: String },
        color: { type: String },
    },
}, { _id: false });


const OrderSchema: Schema = new Schema({
    orderNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: false, ref: 'User' },
    guestEmail: { type: String },
    items: { type: [OrderItemSchema], required: true },
    totalPrice: { type: Number, required: true },
    shippingAddress: { type: ShippingAddressSchema, required: true },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    orderStatus: { type: String, enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'], default: 'pending' },
    coupon: { type: Schema.Types.ObjectId, ref: 'Coupon' },
    deliveryMode: { type: String },
    shippingFee: { type: Number, default: 0 },
    shippingFeePending: { type: Boolean, default: false },
    discount: { type: Number },
    note: { type: String },
    trackingNumber: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// Indexes for performance
OrderSchema.index({ userId: 1 });
OrderSchema.index({ userId: 1, paymentStatus: 1 });
OrderSchema.index({ userId: 1, deliveryMode: 1 });
OrderSchema.index({ guestEmail: 1 });
OrderSchema.index({ 'items.productId': 1 });

const Order = mongoose.model<IOrder>('Order', OrderSchema);
export default Order;