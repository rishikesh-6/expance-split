import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServer = null;

export const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;

    if (mongoUri && !mongoUri.includes('memory')) {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 4000,
      });
      console.log(`[MongoDB] Connected to remote/local instance at: ${mongoUri.split('@').pop() || mongoUri}`);
      return;
    }

    // Fallback or explicit in-memory MongoDB (Zero-setup portable requirement)
    console.log('[MongoDB] Bootstrapping embedded MongoDB Memory Server for instant academic runtime...');
    mongoMemoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'splitmate_db',
      }
    });
    const memoryUri = mongoMemoryServer.getUri();
    await mongoose.connect(memoryUri);
    console.log(`[MongoDB] Embedded MongoDB server running and connected at: ${memoryUri}`);
  } catch (error) {
    console.warn(`[MongoDB] Connection attempt failed: ${error.message}`);
    // If standard URI failed, attempt memory server fallback
    try {
      console.log('[MongoDB] Falling back to embedded MongoDB Memory Server...');
      mongoMemoryServer = await MongoMemoryServer.create();
      const memoryUri = mongoMemoryServer.getUri();
      await mongoose.connect(memoryUri);
      console.log(`[MongoDB] Connected via in-memory server fallback at: ${memoryUri}`);
    } catch (fallbackError) {
      console.error('[MongoDB] Fatal: Could not establish MongoDB connection:', fallbackError.message);
      process.exit(1);
    }
  }
};

export const closeDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
  }
};
