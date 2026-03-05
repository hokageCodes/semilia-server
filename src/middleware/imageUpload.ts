import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import streamifier from 'streamifier';

// Multer config for memory storage
const storage = multer.memoryStorage();
export const upload = multer({ storage });

// Middleware to upload image to Cloudinary
export const uploadToCloudinary = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }
  try {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'semilia/products' },
      (error, result) => {
        if (error || !result) {
          return res.status(500).json({ message: 'Cloudinary upload failed', error });
        }
        (req as any).cloudinaryUrl = result.secure_url;
        (req as any).cloudinaryPublicId = result.public_id;
        next();
      }
    );
    streamifier.createReadStream(req.file.buffer).pipe(stream);
  } catch (error) {
    return res.status(500).json({ message: 'Cloudinary upload error', error });
  }
};
