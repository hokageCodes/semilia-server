import { Request, Response, NextFunction } from 'express';
import Coupon from '../models/Coupon';
import User from '../models/User';
import { Types } from 'mongoose';

// Admin: Create a new coupon
export const createCoupon = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, type, value, expiry, usageLimit, minOrder, isActive } = req.body;
    const coupon = await Coupon.create({
      code,
      type,
      value,
      expiry,
      usageLimit,
      minOrder,
      isActive,
    });
    res.status(201).json({ success: true, coupon });
  } catch (err) {
    next(err);
  }
};

// Admin: Get all coupons
export const getAllCoupons = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (err) {
    next(err);
  }
};

// Admin: Delete a coupon
export const deleteCoupon = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    await Coupon.findByIdAndDelete(id);
    res.json({ success: true, message: 'Coupon deleted' });
  } catch (err) {
    next(err);
  }
};

// User: Validate and apply coupon
export const validateCoupon = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, userId, orderTotal } = req.body;
    const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found or inactive' });
    }
    if (coupon.expiry < new Date()) {
      return res.status(400).json({ success: false, message: 'Coupon expired' });
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ success: false, message: 'Coupon usage limit reached' });
    }
    if (coupon.minOrder && orderTotal < coupon.minOrder) {
      return res.status(400).json({ success: false, message: `Minimum order for this coupon is ${coupon.minOrder}` });
    }
    if (coupon.usedBy.includes(new Types.ObjectId(userId))) {
      return res.status(400).json({ success: false, message: 'You have already used this coupon' });
    }
    // Calculate discount
    let discount = 0;
    if (coupon.type === 'percent') {
      discount = (coupon.value / 100) * orderTotal;
    } else {
      discount = coupon.value;
    }
    // Don't allow discount to exceed order total
    if (discount > orderTotal) discount = orderTotal;
    res.json({ success: true, discount, coupon });
  } catch (err) {
    next(err);
  }
};

// Mark coupon as used (to be called after successful order)
export const markCouponUsed = async (couponId: string, userId: string) => {
  await Coupon.findByIdAndUpdate(couponId, {
    $inc: { usedCount: 1 },
    $addToSet: { usedBy: userId },
  });
};
