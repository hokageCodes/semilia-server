import { v2 as cloudinary } from 'cloudinary';

function parseCloudinaryUrl(url: string): { cloud_name: string; api_key: string; api_secret: string } | null {
  try {
    const m = url.trim().match(/^cloudinary:\/\/([^:]+):([^@]+)@([^/]+)/);
    if (!m) return null;
    return { api_key: m[1], api_secret: m[2], cloud_name: m[3] };
  } catch {
    return null;
  }
}

function configureCloudinary(): void {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const api_key = process.env.CLOUDINARY_API_KEY?.trim();
  const api_secret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloud_name && api_key && api_secret) {
    cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
    return;
  }

  const url = process.env.CLOUDINARY_URL?.trim();
  if (url) {
    const parsed = parseCloudinaryUrl(url);
    if (parsed) {
      cloudinary.config({ ...parsed, secure: true });
      return;
    }
  }

  cloudinary.config({ secure: true });
}

configureCloudinary();

export function isCloudinaryConfigured(): boolean {
  const c = cloudinary.config();
  return Boolean(c.cloud_name && c.api_key && c.api_secret);
}

export default cloudinary;
