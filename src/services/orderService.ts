import { Order } from '../models/Order';
import { OrderItem } from '../models/OrderItem';

export const createOrder = async (userId: string, items: OrderItem[]) => {
    const totalPrice = items.reduce((total, item) => total + item.price * item.quantity, 0);
    const order = new Order({
        userId,
        items,
        totalPrice,
        status: 'pending',
    });
    return await order.save();
};

export const getOrderById = async (orderId: string) => {
    return await Order.findById(orderId).populate('items.productId');
};

export const getUserOrders = async (userId: string) => {
    return await Order.find({ userId }).populate('items.productId');
};

export const updateOrderStatus = async (orderId: string, status: string) => {
    return await Order.findByIdAndUpdate(orderId, { status }, { new: true });
};