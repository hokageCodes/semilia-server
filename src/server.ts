import { PORT } from './config/environment';
import app from './app';
import { connectDB } from './lib/mongodb';

const port = PORT || 5000;

// Connect to DB first, then open the port so the first request is never slow
connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err);
    process.exit(1);
  });
