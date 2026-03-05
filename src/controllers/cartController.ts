import { Request, Response } from 'express';
import Cart from '../models/Cart';
import Product from '../models/Product';

// Add item to cart
export const addToCart = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const { productId, quantity = 1, variant } = req.body;
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    let cart = await Cart.findOne({ userId });
    if (!cart) {
      cart = new Cart({ userId, items: [] });
    }
    // Check if item with same product and variant exists
    const existingItem = cart.items.find(
      item => item.productId.toString() === productId && JSON.stringify(item.variant) === JSON.stringify(variant)
    );
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({ productId, quantity, variant });
    }
    await cart.save();
    res.status(200).json(cart);
  } catch (error) {
    res.status(500).json({ message: 'Error adding to cart', error });
  }
};
