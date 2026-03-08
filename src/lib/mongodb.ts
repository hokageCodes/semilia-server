import mongoose from 'mongoose';
import { MONGODB_URI } from '../config/environment';

// Cache the connection across serverless invocations
let isConnected = false;

export async function connectDB() {
  if (isConnected) return;
  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return;
  }
  await mongoose.connect(MONGODB_URI);
  isConnected = true;
}
