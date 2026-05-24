import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app';

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || '';

if (!MONGODB_URI || MONGODB_URI.includes('YOUR_USERNAME')) {
  console.error('❌  MONGODB_URI is not set in your .env file!');
  console.error('    Open server/.env and replace YOUR_USERNAME, YOUR_PASSWORD, YOUR_CLUSTER');
  process.exit(1);
}

const connectDB = async (): Promise<void> => {
  try {
    console.log('⏳  Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGODB_URI);

    const dbName = mongoose.connection.db?.databaseName ?? 'student_management';
    console.log(`✅  MongoDB Atlas connected  →  database: "${dbName}"`);
    console.log(`📦  Collections are created automatically by Mongoose on first write`);
  } catch (error) {
    console.error('❌  MongoDB connection failed:', (error as Error).message);
    console.error('    Check your MONGODB_URI, username, password, and Network Access in Atlas');
    process.exit(1);
  }
};

const startServer = async (): Promise<void> => {
  await connectDB();

  app.listen(PORT, () => {
    console.log('');
    console.log('─────────────────────────────────────────');
    console.log(`🚀  Server        →  http://localhost:${PORT}`);
    console.log(`📋  API Base      →  http://localhost:${PORT}/api`);
    console.log(`❤️   Health check  →  http://localhost:${PORT}/health`);
    console.log(`🔒  Encryption    →  AES-256-CBC  ×2 levels`);
    console.log('─────────────────────────────────────────');
    console.log('');
  });
};

// Graceful shutdown
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('\n👋  Server stopped gracefully');
  process.exit(0);
});

startServer();
