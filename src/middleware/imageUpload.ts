import { Request, Response, NextFunction, RequestHandler } from 'express';
import multer from 'multer';
import streamifier from 'streamifier';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary';

type UploadedFile = Express.Multer.File;

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
/** Vercel request body ~4.5MB — stay under that with multipart overhead */
const maxSize = 4 * 1024 * 1024;

const storage = multer.memoryStorage();
const multerUpload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, and WEBP images are allowed'));
    }
    cb(null, true);
  },
  limits: { fileSize: maxSize },
});

/** Wrap multer so LIMIT_FILE_SIZE and filter errors return JSON (not generic 500). */
export const upload = {
  single: (field: string): RequestHandler => (req, res, next) => {
    multerUpload.single(field)(req, res, (err: unknown) => {
      if (!err) return next();
      const m = err as { code?: string; message?: string };
      if (m.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ message: 'Image must be 4MB or smaller' });
      }
      return res.status(400).json({ message: m.message || 'Invalid upload' });
    });
  },
  array: (field: string, max: number): RequestHandler => (req, res, next) => {
    multerUpload.array(field, max)(req, res, (err: unknown) => {
      if (!err) return next();
      const m = err as { code?: string; message?: string };
      if (m.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ message: 'Each image must be 4MB or smaller' });
      }
      return res.status(400).json({ message: m.message || 'Invalid upload' });
    });
  },
};

const uploadOptions = {
  folder: 'semilia/products',
  resource_type: 'image' as const,
};

/** Cloudinary SDK often throws plain objects, not Error instances. */
export function cloudinaryErrorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object') {
    const e = error as Record<string, unknown>;
    if (typeof e.message === 'string') return e.message;
    const inner = e.error;
    if (inner && typeof inner === 'object' && typeof (inner as { message?: string }).message === 'string') {
      return (inner as { message: string }).message;
    }
    try {
      return JSON.stringify(e);
    } catch {
      /* fall through */
    }
  }
  return String(error);
}

function mapCloudinaryError(error: unknown): { message: string; status: number } {
  const msg = cloudinaryErrorText(error);
  if (/invalid api_key|unknown api key|401|unauthorized/i.test(msg)) {
    return {
      status: 502,
      message:
        'Cloudinary rejected the API key. Copy fresh key/secret/cloud name from console.cloudinary.com into Vercel, then redeploy.',
    };
  }
  if (/invalid signature|api_secret|secret/i.test(msg)) {
    return {
      status: 502,
      message: 'Cloudinary rejected the API secret. Update CLOUDINARY_API_SECRET on Vercel, then redeploy.',
    };
  }
  if (/file size too large|max bytes|413/i.test(msg)) {
    return { status: 413, message: 'Image is too large for Cloudinary. Use a file under 4MB.' };
  }
  return { status: 500, message: msg || 'Cloudinary upload failed' };
}

function uploadBufferToCloudinary(buffer: Buffer): Promise<{ secure_url: string; public_id: string }> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(uploadOptions, (err, result) => {
      if (err) return reject(err);
      if (!result?.secure_url || !result.public_id) {
        return reject(new Error('Cloudinary returned an empty result'));
      }
      resolve({ secure_url: result.secure_url, public_id: result.public_id });
    });
    streamifier.createReadStream(buffer).pipe(stream);
  });
}

export const uploadToCloudinary = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  if (!isCloudinaryConfigured()) {
    return res.status(503).json({ message: 'Image upload is not configured on the server' });
  }

  try {
    const result = await uploadBufferToCloudinary(req.file.buffer);
    (req as any).cloudinaryUrl = result.secure_url;
    (req as any).cloudinaryPublicId = result.public_id;
    next();
  } catch (error) {
    const detail = cloudinaryErrorText(error);
    console.error('[Cloudinary] upload failed:', detail);
    const mapped = mapCloudinaryError(error);
    return res.status(mapped.status).json({ message: mapped.message });
  }
};

export async function uploadFileToCloudinary(file: UploadedFile): Promise<{
  url: string;
  public_id: string;
}> {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured');
  }
  const result = await uploadBufferToCloudinary(file.buffer);
  return { url: result.secure_url, public_id: result.public_id };
}
