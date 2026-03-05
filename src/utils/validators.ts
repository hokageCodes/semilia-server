import { z } from 'zod';

export const userRegistrationSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export const userLoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export const productSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  description: z.string().optional(),
  price: z.number().positive('Price must be a positive number'),
  stock: z.number().int().nonnegative('Stock must be a non-negative integer'),
  images: z.array(z.string().url('Invalid image URL')).optional(),
  variants: z.array(z.object({
    name: z.string().min(1, 'Variant name is required'),
    options: z.array(z.string().min(1, 'Variant option is required')).min(1, 'At least one option required'),
    required: z.boolean().optional(),
  })).optional(),
});

// Middleware for validating product input
import { Request, Response, NextFunction } from 'express';
export const validateProduct = (req: Request, res: Response, next: NextFunction) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.errors.map(e => e.message).join(', ') });
  }
  req.body = parsed.data;
  next();
};

export const orderSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  items: z.array(z.object({
    productId: z.string().min(1, 'Product ID is required'),
    quantity: z.number().int().positive('Quantity must be a positive integer'),
  })).nonempty('Order must contain at least one item'),
});