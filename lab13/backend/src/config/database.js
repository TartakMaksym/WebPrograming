import mongoose from 'mongoose';
async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing');
  }
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MONGODB_DB || 'acoustic_guard_lab13',
    serverSelectionTimeoutMS: 10000
  });
  console.log('MongoDB connected');
}
export default connectDatabase;
