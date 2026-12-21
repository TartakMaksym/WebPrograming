import 'dotenv/config';
import mongoose from 'mongoose';
import connectDatabase from '../src/config/database.js';
import Sensor from '../src/models/sensor.model.js';
import { seedIfEmpty } from '../src/services/seed.js';

try {
  await connectDatabase();
  await seedIfEmpty();
} catch (error) {
  console.error('Seed failed:', error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
