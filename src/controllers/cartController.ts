// Get current user's cart with product details
export const getCart = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const cart = await Cart.findOne({ userId }).populate('items.productId');
    if (!cart) {
      return res.status(200).json({ userId, items: [] });
    }
    res.status(200).json(cart);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving cart', error });
  }
};
// Remove item from cart
export const removeCartItem = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const { productId, variant } = req.body;
    let cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }
    const initialLength = cart.items.length;
    cart.items = cart.items.filter(
      item => !(item.productId.toString() === productId && JSON.stringify(item.variant) === JSON.stringify(variant))
    );
    if (cart.items.length === initialLength) {
      return res.status(404).json({ message: 'Cart item not found' });
    }
    await cart.save();
    res.status(200).json(cart);
  } catch (error) {
    res.status(500).json({ message: 'Error removing cart item', error });
  }
};
// Update item in cart
export const updateCartItem = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const { productId, quantity, variant } = req.body;
    let cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }
    const item = cart.items.find(
      item => item.productId.toString() === productId && JSON.stringify(item.variant) === JSON.stringify(variant)
    );
    if (!item) {
      return res.status(404).json({ message: 'Cart item not found' });
    }
    if (quantity > 0) {
      item.quantity = quantity;
    } else {
      // Remove item if quantity is set to 0 or less
      cart.items = cart.items.filter(
        item => !(item.productId.toString() === productId && JSON.stringify(item.variant) === JSON.stringify(variant))
      );
    }
    await cart.save();
    res.status(200).json(cart);
  } catch (error) {
    res.status(500).json({ message: 'Error updating cart item', error });
  }
};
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

// Clear all items from user's cart
export const clearCart = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const cart = await Cart.findOne({ userId });
    if (cart) {
      cart.items = [];
      await cart.save();
    }
    res.status(200).json({ message: 'Cart cleared' });
  } catch (error) {
    res.status(500).json({ message: 'Error clearing cart', error });
  }
};
