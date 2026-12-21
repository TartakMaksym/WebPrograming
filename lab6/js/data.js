import { NoiseSensor } from './models/NoiseSensor.js';
import { MobileNoiseSensor } from './models/MobileNoiseSensor.js';
import { MonitoringSystem } from './services/MonitoringSystem.js';

const sensorsData = [
    { id: 'NS-01', district: 'Галицький', location: 'просп. Свободи, 14', noiseLevel: 52 },
    { id: 'NS-02', district: 'Франківський', location: 'вул. Наукова, 8', noiseLevel: 68 },
    { id: 'NS-03', district: 'Шевченківський', location: 'просп. Чорновола, 21', noiseLevel: 83, batteryLevel: 18 },
    { id: 'NS-04', district: 'Сихівський', location: 'вул. Зелена, 102', noiseLevel: 49 },
    { id: 'NS-05', district: 'Личаківський', location: 'вул. Пасічна, 30', noiseLevel: 71 },
    { id: 'NS-06', district: 'Залізничний', location: 'вул. Городоцька, 155', noiseLevel: 86 }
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
