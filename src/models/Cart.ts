import mongoose, { Document, Schema } from 'mongoose';


import { IOrderItem } from '../types';

type ICartItem = IOrderItem;

export interface ICart extends Document {
  userId: mongoose.Types.ObjectId;
  items: ICartItem[];
  updatedAt?: Date;
}

const CartItemSchema = new Schema<ICartItem>({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  variant: {
    size: { type: String, trim: true },
    color: { type: String, trim: true },
  },
}, { _id: false });

const CartSchema = new Schema<ICart>({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: { type: [CartItemSchema], default: [] },
}, { timestamps: true });

// Index for userId
CartSchema.index({ userId: 1 });

const Cart = mongoose.model<ICart>('Cart', CartSchema);
export default Cart;
