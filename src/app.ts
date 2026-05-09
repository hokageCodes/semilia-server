import './config/environment';
import express, { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import { securityMiddleware, corsOptions } from './middleware/security';
import { connectDB } from './lib/mongodb';
// Wishlist routes removed
import couponRoutes from './routes/couponRoutes';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';
import errorHandler from './middleware/errorHandler';
import paystackRoutes from './routes/paystackRoutes';
import paystackWebhookRoutes from './routes/paystackWebhook';
import expressRaw from 'express';
import collectionRoutes from './routes/collectionRoutes';
import newsletterRoutes from './routes/newsletterRoutes';
import cartRoutes from './routes/cartRoutes';
import logbookRoutes from './routes/logbookRoutes';
import fxRateRoutes from './routes/fxRateRoutes';

const app = express();

// Security Middleware
securityMiddleware.forEach(mw => app.use(mw));
// Handle CORS preflight for all routes
app.options('*', cors(corsOptions));

// Paystack webhook MUST be registered before express.json() so the raw body
// is captured for HMAC signature verification. express.json() consumes the
// stream and sets req._body = true, which causes express.raw() to skip — so
// the order here is critical.
app.use('/api/paystack/webhook', expressRaw.raw({ type: 'application/json' }), paystackWebhookRoutes);

// JSON body parser (all other routes)
app.use(express.json());

// Ensure DB is connected before every request (safe for serverless cold starts)
app.use(async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(503).json({ message: 'Database unavailable', error: err });
  }
});

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  const emailFrom = process.env.EMAIL_FROM?.trim();
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV ?? 'development',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    email: {
      resendApiKeyConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
      fromAddress: emailFrom || 'Semilia <onboarding@resend.dev>',
    },
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/paystack', paystackRoutes);
// Wishlist routes removed
app.use('/api/coupons', couponRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/logbook', logbookRoutes);
app.use('/api/fx-rates', fxRateRoutes);

// Error handling middleware
app.use(errorHandler);

export default app;
