import mongoose, { Schema, Document } from 'mongoose';

interface IOrderItem {
    productId: mongoose.Types.ObjectId;
    quantity: number;
    price: number;
}

interface IOrder extends Document {
    userId: mongoose.Types.ObjectId;
    items: IOrderItem[];
    totalPrice: number;
    status: string;
}

const OrderItemSchema: Schema = new Schema({
    productId: { type: Schema.Types.ObjectId, required: true, ref: 'Product' },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true }
});

const OrderSchema: Schema = new Schema({
    userId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
    items: { type: [OrderItemSchema], required: true },
    totalPrice: { type: Number, required: true },
    status: { type: String, required: true, enum: ['pending', 'completed', 'canceled'], default: 'pending' }
});

const Order = mongoose.model<IOrder>('Order', OrderSchema);

export default Order;