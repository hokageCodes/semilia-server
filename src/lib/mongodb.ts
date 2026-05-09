import mongoose from 'mongoose';
import { MONGODB_URI } from '../config/environment';

// Don't buffer queries — fail immediately if there's no connection
mongoose.set('bufferCommands', false);

// Cache the connection across serverless invocations (same container reuse)
let isConnected = false;

export async function connectDB() {
  if (isConnected) return;
  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return;
  }

  await mongoose.connect(MONGODB_URI, {
    maxPoolSize: 1,               // 1 connection per serverless instance is enough
    minPoolSize: 0,               // allow pool to shrink when idle
    serverSelectionTimeoutMS: 5000, // fail fast instead of default 30s
    socketTimeoutMS: 45000,
    connectTimeoutMS: 10000,
    family: 4,                    // force IPv4 — avoids slow DNS SRV IPv6 lookups on Vercel
  });

  isConnected = true;
  if (process.env.NODE_ENV !== 'production') {
    console.log('MongoDB connected successfully');
  }
}
