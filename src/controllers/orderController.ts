import { Request, Response } from 'express';
import Order from '../models/Order';
import OrderItem from '../models/OrderItem';
import { getUserOrders } from '../services/orderService';

export const createOrder = async (req: Request, res: Response) => {
    try {
        const orderData = req.body;
        // You should import and use createOrder from service if needed, or implement here
        // const newOrder = await createOrder(orderData.userId, orderData.items);
        const newOrder = {}; // Placeholder
        res.status(201).json(newOrder);
    } catch (error) {
        res.status(500).json({ message: 'Error creating order', error: error instanceof Error ? error.message : 'Unknown error' });
    }
};

export const getOrderHistory = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id; // Assuming user ID is stored in req.user
        const orders = await getUserOrders(userId);
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving order history', error: error instanceof Error ? error.message : 'Unknown error' });
    }
};