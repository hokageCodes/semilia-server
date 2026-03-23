import { Request, Response } from 'express';
import Order from '../models/Order';
import Cart from '../models/Cart';
import Coupon from '../models/Coupon';
import { markCouponUsed } from './couponController';
import { getDeliveryFee, isValidDeliveryMode, DELIVERY_OPTIONS } from '../config/delivery';

// Admin: Get all orders with pagination + filters
export const getAllOrders = async (req: Request, res: Response) => {
    try {
        const { page = 1, limit = 20, status, paymentStatus } = req.query;
        const match: any = {};
        if (status) match.orderStatus = status;
        if (paymentStatus) match.paymentStatus = paymentStatus;

        const skip = (Number(page) - 1) * Number(limit);
        const [orders, total] = await Promise.all([
            Order.find(match).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
            Order.countDocuments(match),
        ]);

        res.status(200).json({
            orders,
            page: Number(page),
            limit: Number(limit),
            total,
            totalPages: Math.ceil(total / Number(limit)),
        });
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving orders', error });
    }
};

// Admin: Update order status
export const updateOrderStatus = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.params;
        const { orderStatus, paymentStatus, shippingFee } = req.body;
        const order = await Order.findById(orderId);
        if (!order) return res.status(404).json({ message: 'Order not found' });
        if (orderStatus) order.orderStatus = orderStatus;
        if (paymentStatus) order.paymentStatus = paymentStatus;
        if (shippingFee !== undefined && typeof shippingFee === 'number') {
            order.shippingFee = shippingFee;
            order.totalPrice = order.totalPrice + shippingFee; // add on top of items total
            order.shippingFeePending = false;
        }
        await order.save();
        res.status(200).json(order);
    } catch (error) {
        res.status(500).json({ message: 'Error updating order', error });
    }
};

// Admin: Delete order
export const deleteOrder = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.params;
        const order = await Order.findByIdAndDelete(orderId);
        if (!order) return res.status(404).json({ message: 'Order not found' });
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting order', error });
    }
};

// User: Checkout
export const checkoutOrder = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const cart = await Cart.findOne({ userId }).populate('items.productId');
        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ message: 'Cart is empty' });
        }
        for (const item of cart.items) {
            const product = item.productId as any;
            if (!product || product.status !== 'active') {
                return res.status(400).json({ message: 'Product unavailable' });
            }
            if (typeof product.countInStock === 'number' && product.countInStock < item.quantity) {
                return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
            }
        }
        const items = cart.items.map((item: any) => ({
            productId: item.productId._id,
            productSnapshot: {
                name: item.productId.name,
                price: item.productId.price,
                mainImage: item.productId.mainImage,
                brand: item.productId.brand,
                category: item.productId.category,
            },
            quantity: item.quantity,
            price: item.productId.price,
            variant: item.variant,
        }));
        // Delivery fee — calculated server-side, never trusted from client
        const deliveryMode = req.body.deliveryMode as string;
        if (!deliveryMode || !isValidDeliveryMode(deliveryMode)) {
            return res.status(400).json({ message: 'Please select a delivery option' });
        }
        const shippingFee = getDeliveryFee(deliveryMode);
        const shippingFeePending = DELIVERY_OPTIONS[deliveryMode].international;

        let totalPrice = items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);
        let appliedCoupon = null;
        let discount = 0;
        if (req.body.couponCode) {
            const coupon = await Coupon.findOne({ code: req.body.couponCode.toUpperCase(), isActive: true });
            if (!coupon) return res.status(400).json({ message: 'Invalid or inactive coupon code' });
            if (coupon.expiry < new Date()) return res.status(400).json({ message: 'Coupon expired' });
            if (coupon.usedBy.includes(userId)) return res.status(400).json({ message: 'You have already used this coupon' });
            discount = coupon.type === 'percent' ? (coupon.value / 100) * totalPrice : coupon.value;
            if (discount > totalPrice) discount = totalPrice;
            totalPrice = totalPrice - discount;
            appliedCoupon = coupon._id;
        }
        // Add shipping fee after coupon discount
        totalPrice = totalPrice + shippingFee;

        const order = new Order({
            userId,
            items,
            totalPrice,
            shippingAddress: req.body.shippingAddress,
            paymentStatus: 'pending',
            orderStatus: 'pending',
            createdBy: userId,
            coupon: appliedCoupon,
            discount,
            deliveryMode,
            shippingFee,
            shippingFeePending,
        });
        await order.save();
        if (appliedCoupon) await markCouponUsed(appliedCoupon.toString(), userId.toString());
        cart.items = [];
        await cart.save();
        res.status(201).json(order);
    } catch (error) {
        res.status(500).json({ message: 'Error creating order', error });
    }
};

// User: Get own order history
export const getOrderHistory = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const orders = await Order.find({ userId }).sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving order history', error });
    }
};

// User: Get single order by ID (must belong to the requesting user)
export const getMyOrderById = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const order = await Order.findOne({ _id: req.params.orderId, userId });
        if (!order) return res.status(404).json({ message: 'Order not found' });
        res.status(200).json(order);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving order', error });
    }
};

export const createOrder = checkoutOrder;
