import { Request, Response } from 'express';
import Wishlist from '../models/Wishlist';
import Product from '../models/Product';

// POST /wishlist/add (add product to wishlist)
export const addToWishlist = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const { productId } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    let wishlist = await Wishlist.findOne({ user: userId });
    if (!wishlist) {
      wishlist = await Wishlist.create({ user: userId, products: [productId] });
    } else {
      if (wishlist.products.includes(productId)) {
        return res.status(400).json({ message: 'Product already in wishlist' });
      }
      wishlist.products.push(productId);
      await wishlist.save();
    }
    res.status(200).json(wishlist);
  } catch (error) {
    res.status(500).json({ message: 'Error adding to wishlist', error });
  }
};

// DELETE /wishlist/remove (remove product from wishlist)
export const removeFromWishlist = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const { productId } = req.body;
    const wishlist = await Wishlist.findOne({ user: userId });
    if (!wishlist) return res.status(404).json({ message: 'Wishlist not found' });
    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== productId
    );
    await wishlist.save();
    res.status(200).json(wishlist);
  } catch (error) {
    res.status(500).json({ message: 'Error removing from wishlist', error });
  }
};

// GET /wishlist (get user’s wishlist, paginated)
export const getWishlist = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const wishlist = await Wishlist.findOne({ user: userId })
      .populate({ path: 'products', select: '-__v' })
      .lean();
    if (!wishlist) return res.status(200).json({ products: [], page: 1, limit, total: 0 });
    const total = wishlist.products.length;
    const paginated = wishlist.products.slice(skip, skip + Number(limit));
    res.status(200).json({ products: paginated, page: Number(page), limit: Number(limit), total });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching wishlist', error });
  }
};

// GET /wishlist/:userId/public (public wishlist sharing)
export const getPublicWishlist = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const wishlist = await Wishlist.findOne({ user: userId, isPublic: true })
      .populate({ path: 'products', select: '-__v' })
      .lean();
    if (!wishlist) return res.status(404).json({ message: 'Public wishlist not found' });
    res.status(200).json({ products: wishlist.products });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching public wishlist', error });
  }
};
