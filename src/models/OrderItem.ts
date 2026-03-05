import mongoose, { Schema, Document } from 'mongoose';

export interface IOrderItem extends Document {
    productId: mongoose.Types.ObjectId;
    quantity: number;
    price: number;
}

const OrderItemSchema: Schema = new Schema({
    productId: {
        type: mongoose.Types.ObjectId,
        required: true,
        ref: 'Product'
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
    price: {
        type: Number,
        required: true
    }
});

export default mongoose.model<IOrderItem>('OrderItem', OrderItemSchema);