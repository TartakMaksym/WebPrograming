import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import app from '../src/server.js';

let server, base;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
});
after(() => server.close());

async function get(path, status = 200) {
  const response = await fetch(base + path);
  assert.equal(response.status, status);
  assert.match(response.headers.get('content-type'), /^application\/json/);
  return response.json();
}

test('Перевірка роботи сервера', async () => {
  assert.deepEqual(await get('/'), { message: 'Acoustic Watch API is running' });
});
test('Повна колекція', async () => {
  const sensors = await get('/api/sensors');
  assert.deepEqual(sensors.map(s => s.id), [1, 2, 3, 4, 5]);
});
test('Пошук за ID', async () => {
  assert.deepEqual(await get('/api/sensors/1'), {
    id: 1, name: 'Сенсор Центр', district: 'Галицький', noiseLevel: 72, status: 'active'
  });
});
test('Відсутній ID', async () => {
  assert.deepEqual(await get('/api/sensors/999', 404), { message: 'Sensor not found' });
});
test('Некоректний ID', async () => {
  for (const id of ['abc', '1.5', '1e0', '-1']) await get('/api/sensors/' + id, 404);
});
test('Активні датчики', async () => {
  assert.deepEqual((await get('/api/sensors/active')).map(s => s.id), [1, 2, 4, 5]);
});
test('Район незалежно від регістру', async () => {
  assert.deepEqual((await get('/api/sensors/district/сихівський')).map(s => s.id), [2, 5]);
});
test('Район без датчиків', async () => {
  assert.deepEqual(await get('/api/sensors/district/Невідомий'), []);
});
test('Агреговані дані', async () => {
  assert.deepEqual(await get('/api/sensors/stats'), {
    total: 5, active: 4, averageNoiseLevel: 66.4, minNoiseLevel: 58, maxNoiseLevel: 76
  });
});
test('Невідомий маршрут', async () => {
  assert.deepEqual(await get('/missing', 404), { message: 'Route not found' });
});
