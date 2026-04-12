import { Request, Response } from 'express';
import Order from '../models/Order';
import Cart from '../models/Cart';
import Coupon from '../models/Coupon';
import User from '../models/User';
import { markCouponUsed } from './couponController';
import { getDeliveryFee, isValidDeliveryMode, DELIVERY_OPTIONS } from '../config/delivery';
import { sendOrderConfirmationEmail, sendAdminOrderNotification, sendShippingFeeConfirmedEmail } from '../services/emailService';

const CLIENT_URL = process.env.FRONTEND_URL || 'https://semilia-client.vercel.app';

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
        res.status(500).json({ message: 'Error retrieving orders' });
    }
};

// Admin: Update order status
export const updateOrderStatus = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.params;
        const { orderStatus, paymentStatus, shippingFee, trackingNumber } = req.body;
        const order = await Order.findById(orderId);
        if (!order) return res.status(404).json({ message: 'Order not found' });

        const wasShippingFeePending = !!order.shippingFeePending;

        if (orderStatus) order.orderStatus = orderStatus;
        if (paymentStatus) order.paymentStatus = paymentStatus;
        if (trackingNumber !== undefined) order.trackingNumber = trackingNumber.trim() || undefined;

        if (shippingFee !== undefined && typeof shippingFee === 'number' && shippingFee >= 0) {
            // Replace previous fee rather than stacking: subtract old, add new
            const previousFee = order.shippingFee ?? 0;
            order.shippingFee = Math.round(shippingFee);
            order.totalPrice = Math.round(order.totalPrice - previousFee + shippingFee);
            order.shippingFeePending = false;
        }

        await order.save();
        res.status(200).json(order);

        // If shipping fee was just confirmed, email the customer a payment link
        if (wasShippingFeePending && !order.shippingFeePending) {
            try {
                let customerEmail: string | undefined;
                let customerName: string | undefined;
                if (order.guestEmail) {
                    customerEmail = order.guestEmail;
                    customerName = (order.shippingAddress as any)?.fullName;
                } else if (order.userId) {
                    const user = await User.findById(order.userId).select('email firstName').lean();
                    if (user) {
                        customerEmail = (user as any).email;
                        customerName = (order.shippingAddress as any)?.fullName || (user as any).firstName;
                    }
                }
                if (customerEmail) {
                    const paymentUrl = `${CLIENT_URL}/pay/${order._id.toString()}`;
                    sendShippingFeeConfirmedEmail({
                        orderId: order._id.toString(),
                        customerEmail,
                        customerName,
                        items: order.items,
                        totalPrice: order.totalPrice,
                        shippingFee: order.shippingFee,
                        discount: order.discount,
                        shippingAddress: order.shippingAddress,
                        deliveryMode: order.deliveryMode,
                        paymentUrl,
                    }).catch((err) => console.error('[Order] Shipping fee confirmed email failed:', err));
                }
            } catch (err: any) {
                console.error('[Order] Failed to send shipping fee confirmed email:', err);
            }
        }
    } catch (error) {
        res.status(500).json({ message: 'Error updating order' });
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
        res.status(500).json({ message: 'Error deleting order' });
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
        // Add shipping fee after coupon discount, round to whole naira
        totalPrice = Math.round(totalPrice + shippingFee);

        // Generate secure order number
        const { generateOrderNumber } = await import('../utils/orderNumber');
        const orderNumber = await generateOrderNumber(Order);
        const order = new Order({
            orderNumber,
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
            ...(req.body.note ? { note: req.body.note } : {}),
        });
        await order.save();
        if (appliedCoupon) await markCouponUsed(appliedCoupon.toString(), userId.toString());
        cart.items = [];
        await cart.save();
        res.status(201).json(order);

        // For international orders: send emails immediately at placement (no payment yet)
        if (shippingFeePending) {
            const user = await User.findById(userId).select('email firstName').lean();
            if (user) {
                const emailData = {
                    orderId: order._id.toString(),
                    customerEmail: user.email,
                    customerName: (order.shippingAddress as any)?.fullName || (user as any).firstName,
                    items: order.items,
                    totalPrice: order.totalPrice,
                    shippingFee: order.shippingFee,
                    shippingFeePending: true,
                    discount: order.discount,
                    shippingAddress: order.shippingAddress,
                    deliveryMode: order.deliveryMode,
                    note: (order as any).note,
                };
                Promise.all([
                    sendOrderConfirmationEmail(emailData),
                    sendAdminOrderNotification(emailData),
                ]).catch((err) => console.error('[Order] International placement emails failed:', err));
            }
        }
    } catch (error) {
        res.status(500).json({ message: 'Error creating order' });
    }
};

// User: Get own order history — only show confirmed (paid) or international (deferred) orders
export const getOrderHistory = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const orders = await Order.find({
            userId,
            $or: [
                { paymentStatus: 'paid' },
                { deliveryMode: 'international' },
                { orderStatus: { $nin: ['pending'] } }, // already progressed (processing/shipped/delivered)
            ],
        }).sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving order history' });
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
        res.status(500).json({ message: 'Error retrieving order' });
    }
};

export const createOrder = checkoutOrder;

// Public: Track order by ID (no auth — returns safe subset of order data)
export const trackOrder = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.params;
        if (!orderId || orderId.length < 10) {
            return res.status(400).json({ message: 'Invalid order ID' });
        }
        // Try by orderNumber first, then fallback to _id
        let order = await Order.findOne({ orderNumber: orderId })
            .select('_id orderNumber orderStatus paymentStatus items totalPrice discount shippingFee shippingFeePending deliveryMode trackingNumber shippingAddress createdAt updatedAt')
            .lean();
        if (!order) {
            // fallback to MongoDB _id
            order = await Order.findById(orderId)
                .select('_id orderNumber orderStatus paymentStatus items totalPrice discount shippingFee shippingFeePending deliveryMode trackingNumber shippingAddress createdAt updatedAt')
                .lean();
        }
        if (!order) return res.status(404).json({ message: 'Order not found' });
        res.status(200).json(order);
    } catch (error) {
        res.status(404).json({ message: 'Order not found' });
    }
};

// Guest: Checkout without account
export const guestCheckoutOrder = async (req: Request, res: Response) => {
    try {
        const { guestEmail, cartItems, shippingAddress, deliveryMode, couponCode, note } = req.body;

        if (!guestEmail || typeof guestEmail !== 'string' || !guestEmail.includes('@')) {
            return res.status(400).json({ message: 'A valid email address is required for guest checkout' });
        }
        if (!Array.isArray(cartItems) || cartItems.length === 0) {
            return res.status(400).json({ message: 'Cart is empty' });
        }
        if (!deliveryMode || !isValidDeliveryMode(deliveryMode)) {
            return res.status(400).json({ message: 'Please select a delivery option' });
        }

        // Fetch products server-side to build snapshots and verify prices
        const Product = (await import('../models/Product')).default;
        const items: any[] = [];
        for (const entry of cartItems) {
            const product = await Product.findById(entry.productId);
            if (!product || product.status !== 'active') {
                return res.status(400).json({ message: `Product unavailable` });
            }
            items.push({
                productId: product._id,
                productSnapshot: {
                    name: product.name,
                    price: product.price,
                    mainImage: product.mainImage,
                    brand: product.brand,
                    category: product.category,
                },
                quantity: entry.quantity,
                price: product.price,
                variant: entry.variant,
            });
        }

        const shippingFee = getDeliveryFee(deliveryMode);
        const shippingFeePending = DELIVERY_OPTIONS[deliveryMode].international;

        let totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        let discount = 0;
        if (couponCode) {
            const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
            if (!coupon) return res.status(400).json({ message: 'Invalid or inactive coupon code' });
            if (coupon.expiry < new Date()) return res.status(400).json({ message: 'Coupon expired' });
            discount = coupon.type === 'percent' ? (coupon.value / 100) * totalPrice : coupon.value;
            if (discount > totalPrice) discount = totalPrice;
            totalPrice = totalPrice - discount;
        }
        totalPrice = Math.round(totalPrice + shippingFee);

            // Generate secure order number
            const { generateOrderNumber } = await import('../utils/orderNumber');
            const orderNumber = await generateOrderNumber(Order);
        const order = new Order({
                orderNumber,
                guestEmail: guestEmail.toLowerCase().trim(),
            items,
            totalPrice,
            shippingAddress,
            paymentStatus: 'pending',
            orderStatus: 'pending',
            discount,
            deliveryMode,
            shippingFee,
            shippingFeePending,
            ...(note ? { note } : {}),
        });
        await order.save();
        res.status(201).json(order);

        // For international orders: send emails immediately at placement (no payment yet)
        if (shippingFeePending) {
            const emailData = {
                orderId: order._id.toString(),
                customerEmail: order.guestEmail!,
                customerName: (order.shippingAddress as any)?.fullName,
                items: order.items,
                totalPrice: order.totalPrice,
                shippingFee: order.shippingFee,
                shippingFeePending: true,
                discount: order.discount,
                shippingAddress: order.shippingAddress,
                deliveryMode: order.deliveryMode,
                note: (order as any).note,
            };
            Promise.all([
                sendOrderConfirmationEmail(emailData),
                sendAdminOrderNotification(emailData),
            ]).catch((err) => console.error('[Order] Guest international placement emails failed:', err));
        }
    } catch (error) {
        res.status(500).json({ message: 'Error creating guest order' });
    }
};
