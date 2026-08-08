import mongoose from 'mongoose';

const connectDB = async (retryCount = 0) => {
  const maxRetries = 5;
  const retryIntervalMs = 5000;
  const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ngo_relief_db';

  try {
    const conn = await mongoose.connect(mongoURI);
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[Database Error] Connection failed (Attempt ${retryCount + 1}/${maxRetries}): ${error.message}`);
    
    if (retryCount < maxRetries) {
      console.log(`[Database] Retrying connection in ${retryIntervalMs / 1000} seconds...`);
      setTimeout(() => {
        connectDB(retryCount + 1);
      }, retryIntervalMs);
    } else {
      console.error(`[Database Critical] Could not connect to MongoDB after ${maxRetries} attempts. Server will remain active without DB.`);
    }
  }
};

export default connectDB;
