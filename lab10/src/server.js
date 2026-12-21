import express from 'express';
import sensors from './data/sensors.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'Acoustic Watch API is running' });
});

app.get('/api/sensors', (req, res) => {
  res.json(sensors);
});

// Конкретні шляхи реєструємо до /:id, щоб Express не сприймав їх як ID.
app.get('/api/sensors/active', (req, res) => {
  res.json(sensors.filter(sensor => sensor.status === 'active'));
});

app.get('/api/sensors/district/:district', (req, res) => {
  const district = req.params.district.trim().toLocaleLowerCase('uk-UA');
  const matches = sensors.filter(sensor =>
    sensor.district.toLocaleLowerCase('uk-UA') === district
  );
  res.json(matches);
});

app.get('/api/sensors/stats', (req, res) => {
  // До статистики входять останні показники всіх датчиків.
  const levels = sensors.map(sensor => sensor.noiseLevel);
  const sum = levels.reduce((total, level) => total + level, 0);
  res.json({
    total: sensors.length,
    active: sensors.filter(sensor => sensor.status === 'active').length,
    averageNoiseLevel: levels.length ? Number((sum / levels.length).toFixed(2)) : null,
    minNoiseLevel: levels.length ? Math.min(...levels) : null,
    maxNoiseLevel: levels.length ? Math.max(...levels) : null
  });
});

app.get('/api/sensors/:id', (req, res) => {
  const sensorId = Number(req.params.id);
  const sensor = sensors.find(item => item.id === sensorId);
  if (!sensor || !/^\d+$/.test(req.params.id)) {
    return res.status(404).json({ message: 'Sensor not found' });
  }
  res.json(sensor);
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: 'Invalid request' });
  }
  console.error(error);
  res.status(500).json({ message: 'Internal server error' });
});

// Під час тестів сервер запускається на вільному порту.
if (import.meta.main) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

export default app;
