// Admin: Get all orders
export const getAllOrders = async (req: Request, res: Response) => {
    try {
        const orders = await Order.find().sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving all orders', error });
    }
};

// Admin: Update order status
export const updateOrderStatus = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.params;
        const { orderStatus, paymentStatus } = req.body;
        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        if (orderStatus) order.orderStatus = orderStatus;
        if (paymentStatus) order.paymentStatus = paymentStatus;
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
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting order', error });
    }
};
import Cart from '../models/Cart';
import Product from '../models/Product';
import Coupon from '../models/Coupon';
import { markCouponUsed } from './couponController';
// Create order (checkout)
export const checkoutOrder = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const cart = await Cart.findOne({ userId }).populate('items.productId');
        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ message: 'Cart is empty' });
        }
        // Check stock for each item (variant-aware)
        for (const item of cart.items) {
            const product = item.productId;
            if (!product || product.status !== 'active') {
                return res.status(400).json({ message: `Product unavailable: ${item.productId}` });
            }
            // Check global stock
            if (typeof product.countInStock === 'number' && product.countInStock < item.quantity) {
                return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
            }
            // Check variant stock if applicable
            if (item.variant && product.variants && Array.isArray(product.variants)) {
                for (const variantDef of product.variants) {
                    if (variantDef.options && Array.isArray(variantDef.options)) {
                        for (const option of variantDef.options) {
                            if (
                                (item.variant[variantDef.name] &&
                                    option.value === item.variant[variantDef.name]) &&
                                typeof option.stock === 'number' &&
                                option.stock < item.quantity
                            ) {
                                return res.status(400).json({ message: `Insufficient stock for ${product.name} (${variantDef.name}: ${option.value})` });
                            }
                        }
                    }
                }
            }
        }
        // Build product snapshot for each item
        const items = cart.items.map(item => ({
            productId: item.productId._id,
            productSnapshot: {
                name: item.productId.name,
                price: item.productId.price,
                images: item.productId.images,
                variants: item.productId.variants,
                mainImage: item.productId.mainImage,
                brand: item.productId.brand,
                category: item.productId.category,
            },
            quantity: item.quantity,
            price: item.productId.price,
            variant: item.variant,
        }));
        let totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

        // Coupon logic
        let appliedCoupon = null;
        let discount = 0;
        if (req.body.couponCode) {
            const coupon = await Coupon.findOne({ code: req.body.couponCode.toUpperCase(), isActive: true });
            if (!coupon) {
                return res.status(400).json({ message: 'Invalid or inactive coupon code' });
            }
            if (coupon.expiry < new Date()) {
                return res.status(400).json({ message: 'Coupon expired' });
            }
            if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
                return res.status(400).json({ message: 'Coupon usage limit reached' });
            }
            if (coupon.minOrder && totalPrice < coupon.minOrder) {
                return res.status(400).json({ message: `Minimum order for this coupon is ${coupon.minOrder}` });
            }
            if (coupon.usedBy.includes(userId)) {
                return res.status(400).json({ message: 'You have already used this coupon' });
            }
            // Calculate discount
            if (coupon.type === 'percent') {
                discount = (coupon.value / 100) * totalPrice;
            } else {
                discount = coupon.value;
            }
            if (discount > totalPrice) discount = totalPrice;
            totalPrice = totalPrice - discount;
            appliedCoupon = coupon._id;
        }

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
        });
        await order.save();
        // Mark coupon as used if applied
        if (appliedCoupon) {
            await markCouponUsed(appliedCoupon, userId);
        }
        // Clear cart after order
        cart.items = [];
        await cart.save();
        res.status(201).json(order);
    } catch (error) {
        res.status(500).json({ message: 'Error creating order', error });
    }
};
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
        const userId = (req as any).user._id;
        const orders = await Order.find({ userId }).sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving order history', error });
    }
};