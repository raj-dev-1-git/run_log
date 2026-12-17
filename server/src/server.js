import app from './app.js';
import { connectDB } from './config/db.js';

const port = process.env.PORT || 5000;

try {
  await connectDB();
  app.listen(port, () => {
    console.log(`RunLog API listening on port ${port}`);
  });
} catch (error) {
  console.error('Failed to start RunLog API:', error);
  process.exitCode = 1;
}
