import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';

const allowedOrigins = [
  'http://localhost:3000',
  process.env.FRONTEND_URL?.replace(/\/+$/, ''), // strip trailing slash — browsers never include it in Origin header
].filter(Boolean) as string[];

export const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow server-to-server calls (no origin header) and whitelisted origins
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: origin ${origin} not allowed`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

export const securityMiddleware = [
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        "script-src": [
          "'self'",
          "https://js.paystack.co",
          "'unsafe-inline'",
        ],
        "frame-src": [
          "'self'",
          "https://js.paystack.co",
        ],
        "img-src": [
          "'self'",
          "data:",
          "https:"
        ],
        "object-src": ["'none'"],
        "base-uri": ["'self'"],
        // Add any other Paystack domains if needed
      },
    },
  }),
  cors(corsOptions),
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many requests, please try again later." },
  }),
  mongoSanitize(),
];

// Stricter limiter for auth endpoints — 10 attempts per 15 min per IP
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    statusCode: 429,
    message: 'Too many attempts. Please wait 15 minutes and try again.',
  },
});

// Public endpoints that accept identifiers or emails (tracking, newsletter status).
export const publicLookupRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    statusCode: 429,
    message: 'Too many requests. Please try again in a few minutes.',
  },
});

// Paystack (initialize / verify / pay-order) — tighter than global limit; still allows retries.
export const paystackRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    statusCode: 429,
    message: 'Too many payment requests. Please wait a few minutes and try again.',
  },
});

// Guest checkout limiter — 5 orders per IP per 15 min.
// Prevents coupon exhaustion, inventory abuse, and email harassment.
export const guestCheckoutLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    statusCode: 429,
    message: 'Too many orders from this IP. Please try again later or create an account.',
  },
});
