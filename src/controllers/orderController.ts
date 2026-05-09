import { Request, Response } from 'express';
import Order from '../models/Order';
import Cart from '../models/Cart';
import Coupon from '../models/Coupon';
import Product from '../models/Product';
import User from '../models/User';
import { getDeliveryFee, isValidDeliveryMode, DELIVERY_OPTIONS } from '../config/delivery';
import {
    sendOrderConfirmationEmail,
    sendAdminOrderNotification,
    sendShippingFeeConfirmedEmail,
    sendOrderPendingPaymentEmail,
    sendOrderStatusUpdateEmail,
} from '../services/emailService';

const CLIENT_URL = process.env.FRONTEND_URL || 'https://semilia-client.vercel.app';

async function resolveCustomerContact(order: any): Promise<{ email: string; name?: string } | null> {
    if (order.guestEmail) {
        return { email: order.guestEmail, name: order.shippingAddress?.fullName };
    }
    if (order.userId) {
        const user = await User.findById(order.userId).select('email name').lean();
        if (user && (user as any).email) {
            return {
                email: (user as any).email,
                name: order.shippingAddress?.fullName || (user as any).name,
            };
        }
    }
    return null;
}

// Admin: Get all orders with pagination + filters
export const getAllOrders = async (req: Request, res: Response) => {
    try {
        const { page = 1, limit = 20, status, paymentStatus } = req.query;
        const match: any = {};
        if (status) match.orderStatus = status;
        if (paymentStatus) match.paymentStatus = paymentStatus;

        const safeLimit = Math.min(Number(limit), 100);
        const skip = (Number(page) - 1) * safeLimit;
        const [orders, total] = await Promise.all([
            Order.find(match).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
            Order.countDocuments(match),
        ]);

        res.status(200).json({
            orders,
            page: Number(page),
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit),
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
        const prevOrderStatus = order.orderStatus;
        const prevPaymentStatus = order.paymentStatus;
        const prevTracking = (order.trackingNumber || '').trim();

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

        const nextTracking = (order.trackingNumber || '').trim();
        const trackingChanged = trackingNumber !== undefined && nextTracking !== prevTracking;
        const orderStatusChanged = !!(orderStatus && order.orderStatus !== prevOrderStatus);
        const paymentChanged = !!(paymentStatus && order.paymentStatus !== prevPaymentStatus);
        const shouldSendStatusEmail = trackingChanged || orderStatusChanged || paymentChanged;

        if (shouldSendStatusEmail) {
            resolveCustomerContact(order)
                .then((contact) => {
                    if (!contact?.email) return;
                    return sendOrderStatusUpdateEmail({
                        customerEmail: contact.email,
                        customerName: contact.name,
                        orderNumber: order.orderNumber,
                        orderStatus: order.orderStatus as any,
                        previousOrderStatus: prevOrderStatus as any,
                        paymentStatus: order.paymentStatus as any,
                        previousPaymentStatus: prevPaymentStatus as any,
                        trackingNumber: order.trackingNumber,
                        trackingUpdated: trackingChanged,
                        trackOrderUrl: `${CLIENT_URL.replace(/\/$/, '')}/track-order`,
                    });
                })
                .catch((err) => console.error('[Order] Status update email failed:', err));
        }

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
                    // Use orderNumber in the URL — /pay/[orderId] fetches via the public
                    // track endpoint which does Order.findOne({ orderNumber: ... })
                    const paymentUrl = `${CLIENT_URL}/pay/${order.orderNumber}`;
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
                return res.status(400).json({ message: `"${product?.name ?? 'A product'}" is no longer available` });
            }
            if (product.countInStock < item.quantity) {
                return res.status(400).json({ message: `"${product.name}" has insufficient stock (${product.countInStock} available)` });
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
            // Atomic check-and-mark: prevents race conditions where two simultaneous
            // requests both pass the "already used" check before either records usage.
            const coupon = await Coupon.findOneAndUpdate(
                {
                    code: req.body.couponCode.toUpperCase(),
                    isActive: true,
                    expiry: { $gt: new Date() },
                    usedBy: { $ne: userId },
                    $expr: { $lt: ['$usedCount', '$usageLimit'] },
                },
                { $inc: { usedCount: 1 }, $addToSet: { usedBy: userId } },
                { new: true },
            );
            if (!coupon) return res.status(400).json({ message: 'Invalid, expired, or already used coupon' });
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
        // Atomically decrement stock for each item now that the order is confirmed
        await Promise.all(
            items.map((item: any) =>
                Product.findByIdAndUpdate(item.productId, { $inc: { countInStock: -item.quantity } }),
            ),
        );
        cart.items = [];
        await cart.save();
        res.status(201).json(order);

        // For international orders: send emails immediately at placement (no payment yet)
        if (shippingFeePending) {
            const user = await User.findById(userId).select('email name').lean();
            if (user) {
                const emailData = {
                    orderId: order._id.toString(),
                    customerEmail: user.email,
                    customerName: (order.shippingAddress as any)?.fullName || (user as any).name,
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
        } else {
            const user = await User.findById(userId).select('email name').lean();
            if (user && (user as any).email) {
                const customerName = (order.shippingAddress as any)?.fullName || (user as any).name;
                const adminPayload = {
                    orderId: order._id.toString(),
                    customerEmail: (user as any).email,
                    customerName,
                    items: order.items,
                    totalPrice: order.totalPrice,
                    shippingFee: order.shippingFee,
                    shippingFeePending: false,
                    discount: order.discount,
                    shippingAddress: order.shippingAddress,
                    deliveryMode: order.deliveryMode,
                    note: (order as any).note,
                };
                Promise.all([
                    sendOrderPendingPaymentEmail({
                        customerEmail: (user as any).email,
                        customerName,
                        orderNumber: order.orderNumber,
                        totalPrice: order.totalPrice,
                    }),
                    sendAdminOrderNotification(adminPayload, {
                        subject: 'New order — awaiting payment (Admin)',
                    }),
                ]).catch((err) => console.error('[Order] Pending payment emails failed:', err));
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

// Public: Track order by orderNumber only (no auth).
// shippingAddress and guestEmail are intentionally excluded — the public
// endpoint only exposes status/timeline data, not customer PII.
// The ObjectId fallback is removed: sequential IDs allow enumeration of all orders.
export const trackOrder = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.params;
        if (!orderId || orderId.length < 10) {
            return res.status(400).json({ message: 'Invalid order ID' });
        }
        const order = await Order.findOne({ orderNumber: orderId })
            .select('_id orderNumber orderStatus paymentStatus items totalPrice discount shippingFee shippingFeePending deliveryMode trackingNumber createdAt updatedAt')
            .lean();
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

        // Per-email order rate limit: max 3 guest orders per email per hour.
        // Prevents coupon exhaustion attacks and inbox harassment of arbitrary addresses.
        const recentOrderCount = await Order.countDocuments({
            guestEmail: guestEmail.toLowerCase().trim(),
            createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
        });
        if (recentOrderCount >= 3) {
            return res.status(429).json({ message: 'Too many orders placed with this email recently. Please try again later or create an account.' });
        }

        // Fetch products server-side to build snapshots, verify prices, and check stock
        const items: any[] = [];
        for (const entry of cartItems) {
            const product = await Product.findById(entry.productId);
            if (!product || product.status !== 'active') {
                return res.status(400).json({ message: `"${product?.name ?? 'A product'}" is no longer available` });
            }
            if (product.countInStock < entry.quantity) {
                return res.status(400).json({ message: `"${product.name}" has insufficient stock (${product.countInStock} available)` });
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
        let appliedCoupon = null;
        if (couponCode) {
            // Atomic: respect usageLimit even for guests (no per-user tracking without an account)
            const coupon = await Coupon.findOneAndUpdate(
                {
                    code: couponCode.toUpperCase(),
                    isActive: true,
                    expiry: { $gt: new Date() },
                    $expr: { $lt: ['$usedCount', '$usageLimit'] },
                },
                { $inc: { usedCount: 1 } },
                { new: true },
            );
            if (!coupon) return res.status(400).json({ message: 'Invalid, expired, or usage-limit-reached coupon' });
            discount = coupon.type === 'percent' ? (coupon.value / 100) * totalPrice : coupon.value;
            if (discount > totalPrice) discount = totalPrice;
            totalPrice = totalPrice - discount;
            appliedCoupon = coupon._id;
        }
        totalPrice = Math.round(totalPrice + shippingFee);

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
            ...(appliedCoupon ? { coupon: appliedCoupon } : {}),
            ...(note ? { note } : {}),
        });
        await order.save();
        // Atomically decrement stock now that the order is confirmed
        await Promise.all(
            items.map((item: any) =>
                Product.findByIdAndUpdate(item.productId, { $inc: { countInStock: -item.quantity } }),
            ),
        );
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
        } else {
            const customerName = (order.shippingAddress as any)?.fullName;
            const adminPayload = {
                orderId: order._id.toString(),
                customerEmail: order.guestEmail!,
                customerName,
                items: order.items,
                totalPrice: order.totalPrice,
                shippingFee: order.shippingFee,
                shippingFeePending: false,
                discount: order.discount,
                shippingAddress: order.shippingAddress,
                deliveryMode: order.deliveryMode,
                note: (order as any).note,
            };
            Promise.all([
                sendOrderPendingPaymentEmail({
                    customerEmail: order.guestEmail!,
                    customerName,
                    orderNumber: order.orderNumber,
                    totalPrice: order.totalPrice,
                }),
                sendAdminOrderNotification(adminPayload, {
                    subject: 'New order — awaiting payment (Admin)',
                }),
            ]).catch((err) => console.error('[Order] Guest pending payment emails failed:', err));
        }
    } catch (error) {
        res.status(500).json({ message: 'Error creating guest order' });
    }
};
