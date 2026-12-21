import { NoiseSensor } from './models/NoiseSensor.js';
import { MobileNoiseSensor } from './models/MobileNoiseSensor.js';
import { MonitoringSystem } from './services/MonitoringSystem.js';

const sensorsData = [
    { id: 'NS-01', district: 'Галицький', location: 'просп. Свободи', noiseLevel: 58 },
    { id: 'NS-02', district: 'Франківський', location: 'вул. Наукова', noiseLevel: 74 },
    { id: 'NS-03', district: 'Шевченківський', location: 'просп. Чорновола', noiseLevel: 83, batteryLevel: 18 }
];

export function createSystem() {
    const system = new MonitoringSystem();
    const sensors = sensorsData.map(({ id, district, location, noiseLevel, batteryLevel }) =>
        batteryLevel === undefined
            ? new NoiseSensor(id, district, location, noiseLevel)
            : new MobileNoiseSensor(id, district, location, noiseLevel, batteryLevel)
    );
    sensors.forEach(sensor => system.addSensor(sensor));
    return system;
}
