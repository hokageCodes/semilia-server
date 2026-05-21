import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary';

type UploadedFile = Express.Multer.File;

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxSize = 5 * 1024 * 1024; // 5MB

const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, and WEBP images are allowed'));
    }
    cb(null, true);
  },
  limits: { fileSize: maxSize },
});

const uploadOptions = {
  folder: 'semilia/products',
  resource_type: 'image' as const,
  transformation: [
    { width: 800, height: 800, crop: 'limit', quality: 'auto', fetch_format: 'auto' },
  ],
};

/** Buffer upload — reliable on Vercel serverless (stream callbacks can fail silently). */
async function uploadBufferToCloudinary(buffer: Buffer, mimetype: string) {
  const dataUri = `data:${mimetype};base64,${buffer.toString('base64')}`;
  return cloudinary.uploader.upload(dataUri, uploadOptions);
}

export const uploadToCloudinary = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  if (!isCloudinaryConfigured()) {
    console.error(
      '[Cloudinary] Not configured — set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET on the API host',
    );
    return res.status(503).json({ message: 'Image upload is not configured on the server' });
  }

  try {
    const result = await uploadBufferToCloudinary(req.file.buffer, req.file.mimetype);
    (req as any).cloudinaryUrl = result.secure_url;
    (req as any).cloudinaryPublicId = result.public_id;
    next();
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error('[Cloudinary] upload failed:', detail);
    return res.status(500).json({ message: 'Cloudinary upload failed' });
  }
};

/** Used by multi-file route — keeps stream path for compatibility. */
export async function uploadFileToCloudinary(file: UploadedFile): Promise<{
  url: string;
  public_id: string;
}> {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured');
  }
  const result = await uploadBufferToCloudinary(file.buffer, file.mimetype);
  return { url: result.secure_url, public_id: result.public_id };
}
