import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import sensorsRouter from './routes/sensor.routes.js';

const app = express();
const origins = (process.env.CORS_ORIGIN || 'http://localhost:4200')
  .split(',').map(origin => origin.trim()).filter(Boolean);
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '32kb' }));

app.get('/', (req, res) => res.json({
  service: 'Acoustic Guard',
  endpoints: ['/health', '/api/sensors', '/api/sensors/search',
    ...['summary', 'by-location', 'by-status', 'low-battery', 'top-noise']
      .map(name => '/api/sensors/statistics/' + name)]
}));
app.get('/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json(connected
    ? { status: 'ok', database: 'connected' }
    : { status: 'error', database: 'disconnected' });
});
app.use('/api/sensors', sensorsRouter);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  if (['ValidationError', 'CastError'].includes(err.name)) {
    return res.status(400).json({ error: 'Invalid sensor data' });
  }
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err.name);
  res.status(500).json({ error: 'Internal server error' });
});
export default app;
