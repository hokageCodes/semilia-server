import { Request, Response } from 'express';
import Review from '../models/Review';
import Product from '../models/Product';
import Order from '../models/Order';

// POST /products/:id/reviews (authenticated, only if purchased)
export const createReview = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const productId = req.params.id;
    const { rating, comment } = req.body;
    // Check if user has purchased the product
    const hasOrdered = await Order.exists({ userId, 'items.productId': productId, paymentStatus: 'paid' });
    if (!hasOrdered) {
      return res.status(403).json({ message: 'You can only review products you have purchased.' });
    }
    // Create review (unique index enforces one per user per product)
    const review = await Review.create({ user: userId, product: productId, rating, comment });
    // Add review ref to product
    await Product.findByIdAndUpdate(productId, { $push: { reviews: review._id } });
    // Update product rating/numReviews
    const product = await Product.findById(productId).populate('reviews');
    if (product) {
      const allReviews = await Review.find({ product: productId });
      (product as any).numReviews = allReviews.length;
      (product as any).rating = allReviews.length ? allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length : 0;
      await product.save();
    }
    res.status(201).json(review);
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'You have already reviewed this product.' });
    }
    res.status(500).json({ message: 'Error creating review', error });
  }
};

// GET /products/:id/reviews (public, paginated)
export const getProductReviews = async (req: Request, res: Response) => {
  try {
    const productId = req.params.id;
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const reviews = await Review.find({ product: productId })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));
    const total = await Review.countDocuments({ product: productId });
    res.status(200).json({ reviews, page: Number(page), limit: Number(limit), total });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reviews', error });
  }
};

// DELETE /products/:id/reviews/:reviewId (user or admin)
export const deleteReview = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const { id: productId, reviewId } = req.params;
    const review = await Review.findById(reviewId);
    if (!review) return res.status(404).json({ message: 'Review not found' });
    if (review.user.toString() !== userId.toString() && (req as any).user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this review' });
    }
    await Review.findByIdAndDelete(reviewId);
    await Product.findByIdAndUpdate(productId, { $pull: { reviews: reviewId } });
    // Update product rating/numReviews
    const product = await Product.findById(productId).populate('reviews');
    if (product) {
      const allReviews = await Review.find({ product: productId });
      (product as any).numReviews = allReviews.length;
      (product as any).rating = allReviews.length ? allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length : 0;
      await product.save();
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ message: 'Error deleting review', error });
  }
};
