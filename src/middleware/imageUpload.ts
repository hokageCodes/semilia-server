import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import streamifier from 'streamifier';

// File type and size validation
const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxSize = 5 * 1024 * 1024; // 5MB

const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, and WEBP images are allowed'));
    }
    cb(null, true);
  },
  limits: { fileSize: maxSize },
});

// Middleware to upload image to Cloudinary with optimization
export const uploadToCloudinary = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }
  try {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'semilia/products',
        transformation: [
          { width: 800, height: 800, crop: 'limit', quality: 'auto', fetch_format: 'auto' },
        ],
        resource_type: 'image',
      },
      (error, result) => {
        if (error || !result) {
          console.error('[Cloudinary] upload_stream failed:', error);
          return res.status(500).json({ message: 'Cloudinary upload failed' });
        }
        (req as any).cloudinaryUrl = result.secure_url;
        (req as any).cloudinaryPublicId = result.public_id;
        next();
      }
    );
    streamifier.createReadStream(req.file.buffer).pipe(stream);
  } catch (error) {
    console.error('[Cloudinary] upload error:', error);
    return res.status(500).json({ message: 'Cloudinary upload error' });
  }
};
