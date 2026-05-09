import dotenv from 'dotenv';

dotenv.config();

/** Fail fast in production when critical secrets are missing (Vercel loads app.ts per deployment). */
export function assertProductionSecrets(): void {
  if (process.env.NODE_ENV !== 'production') return;
  const missing: string[] = [];
  if (!process.env.JWT_SECRET?.trim()) missing.push('JWT_SECRET');
  if (!process.env.PAYSTACK_SECRET_KEY?.trim()) missing.push('PAYSTACK_SECRET_KEY');
  if (!process.env.MONGODB_URI?.trim()) missing.push('MONGODB_URI');
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

export const PORT = process.env.PORT || 5000;
export const MONGODB_URI = process.env.MONGODB_URI || '';
export const JWT_SECRET = process.env.JWT_SECRET || '';
export const CLOUDINARY_URL = process.env.CLOUDINARY_URL || '';
export const environment = {
    PORT: process.env.PORT || 3000,
    MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/semilia',
    JWT_SECRET: process.env.JWT_SECRET || '',
    NODE_ENV: process.env.NODE_ENV || 'development',
};