import { PORT } from './config/environment';
import app from './app';
import { connectDB } from './lib/mongodb';

const port = PORT || 5000;

// Connect to DB first, then open the port so the first request is never slow
connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
      const keyOk = Boolean(process.env.RESEND_API_KEY?.trim());
      const fromSet = Boolean(process.env.EMAIL_FROM?.trim());
      console.log(
        `[Email] RESEND_API_KEY: ${keyOk ? 'configured' : 'MISSING — OTP and transactional mail will fail'}`,
      );
      if (process.env.NODE_ENV === 'production') {
        console.log(`[Email] EMAIL_FROM: ${fromSet ? 'configured' : 'not set (using Resend default)'}`);
      } else {
        console.log(
          `[Email] EMAIL_FROM: ${fromSet ? process.env.EMAIL_FROM!.trim() : 'not set — using onboarding@resend.dev (use your verified domain in production)'}`,
        );
      }
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err);
    process.exit(1);
  });
