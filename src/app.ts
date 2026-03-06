import express from 'express';
import mongoose from 'mongoose';
import { json, raw } from 'body-parser';
import { securityMiddleware } from './middleware/security';
import wishlistRoutes from './routes/wishlistRoutes';
import couponRoutes from './routes/couponRoutes';
import { MONGODB_URI, PORT } from './config/environment';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';
import errorHandler from './middleware/errorHandler';
import paystackRoutes from './routes/paystackRoutes';

const app = express();

// Security Middleware
securityMiddleware.forEach(mw => app.use(mw));
// JSON body parser
app.use(json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/paystack', paystackRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/coupons', couponRoutes);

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