import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import { json } from 'body-parser';
import { securityMiddleware, corsOptions } from './middleware/security';
import wishlistRoutes from './routes/wishlistRoutes';
import couponRoutes from './routes/couponRoutes';
import { MONGODB_URI } from './config/environment';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';
import errorHandler from './middleware/errorHandler';
import paystackRoutes from './routes/paystackRoutes';
import collectionRoutes from './routes/collectionRoutes';
import newsletterRoutes from './routes/newsletterRoutes';
import cartRoutes from './routes/cartRoutes';

const app = express();

// Security Middleware
securityMiddleware.forEach(mw => app.use(mw));
// Handle CORS preflight for all routes
app.options('*', cors(corsOptions));
// JSON body parser
app.use(json());

// Health check
app.get(`/api/health`, (_req, res) => {
  res.json({
    status: `ok`,
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV ?? `development`,
    db: mongoose.connection.readyState === 1 ? `connected` : `disconnected`,
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/paystack', paystackRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/cart', cartRoutes);

// Error handling middleware
app.use(errorHandler);

// Database connection
mongoose.connect(MONGODB_URI, {})
.then(() => {
    console.log('Connected to MongoDB');
})
.catch(err => {
    console.error('MongoDB connection error:', err);
});

export default app;