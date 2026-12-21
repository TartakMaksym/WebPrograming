import 'dotenv/config';
import app from './app.js';
import connectDatabase from './config/database.js';
import Sensor from './models/sensor.model.js';
import { seedIfEmpty } from './services/seed.js';

const port = process.env.PORT || 3000;
try {
  await connectDatabase();
  await Sensor.init();
  if (process.env.SEED_ON_START === "true") await seedIfEmpty();
  app.listen(port, '0.0.0.0', () => console.log('HTTP port', port));
} catch (error) {
  console.error('Startup failed:', error.name);
  process.exit(1);
}
