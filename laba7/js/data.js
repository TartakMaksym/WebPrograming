import { NoiseSensor } from './models/NoiseSensor.js';
import { MonitoringSystem } from './services/MonitoringSystem.js';

export function createSystem(records) {
    if (!Array.isArray(records)) throw new Error('Очікується JSON-масив сенсорів.');
    const system = new MonitoringSystem();
    for (const record of records) {
        const { id, name, district, noiseLevel, status } = record ?? {};
        if (!(typeof id === 'string' || Number.isInteger(id)) ||
            typeof name !== 'string' || !name.trim() || !['active', 'inactive'].includes(status)) {
            throw new Error('Перевірте поля id, name та status у відповіді API.');
        }
        const sensor = new NoiseSensor(String(id), district, name, noiseLevel);
        sensor.name = name.trim();
        sensor.status = status;
        system.addSensor(sensor);
    }
    return system;
}
