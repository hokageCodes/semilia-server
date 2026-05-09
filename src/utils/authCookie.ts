import type { CookieOptions, Response } from 'express';

/** Single httpOnly session cookie (store + admin). Last successful login wins. */
export const AUTH_COOKIE_NAME = 'semilia_auth';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function baseCookieOptions(): CookieOptions {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: WEEK_MS,
  };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, baseCookieOptions());
}

export function clearAuthCookie(res: Response): void {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(AUTH_COOKIE_NAME, {
    path: '/',
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  });
}

/** In production, JWT is only in httpOnly cookie (mitigates XSS token theft). Dev may also return token in JSON for cross-origin local testing. */
export function shouldIncludeJwtInResponseBody(): boolean {
  return process.env.NODE_ENV !== 'production';
}
