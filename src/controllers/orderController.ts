import { Request, Response } from 'express';
import Order from '../models/Order';
import OrderItem from '../models/OrderItem';
import { createOrderService, getOrderHistoryService } from '../services/orderService';

export const createOrder = async (req: Request, res: Response) => {
    try {
        const orderData = req.body;
        const newOrder = await createOrderService(orderData);
        res.status(201).json(newOrder);
    } catch (error) {
        res.status(500).json({ message: 'Error creating order', error: error.message });
    }
};

export const getOrderHistory = async (req: Request, res: Response) => {
    try {
        const userId = req.user.id; // Assuming user ID is stored in req.user
        const orders = await getOrderHistoryService(userId);
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving order history', error: error.message });
    }
};