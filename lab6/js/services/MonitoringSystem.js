import { NoiseSensor } from '../models/NoiseSensor.js';

export class MonitoringSystem {
    constructor() {
        this.sensors = [];
    }

    addSensor(sensor) {
        if (!(sensor instanceof NoiseSensor)) throw new TypeError('Очікується NoiseSensor');
        if (this.findSensorById(sensor.id)) throw new Error(`Датчик ${sensor.id} вже існує`);
        this.sensors.push(sensor);
    }

    findSensorById(id) {
        return this.sensors.find(sensor => sensor.id === id);
    }

    getSensorsByDistrict(district) {
        return this.sensors.filter(sensor => sensor.district === district);
    }

    getCriticalSensors() {
        return this.sensors.filter(sensor => sensor.getStatus() === 'critical');
    }

    getAverageNoiseLevel() {
        if (!this.sensors.length) return null;
        const sum = this.sensors.reduce((total, sensor) => total + sensor.noiseLevel, 0);
        return sum / this.sensors.length;
    }

    getHistory() {
        return this.sensors.flatMap(sensor =>
            sensor.measurements.map(reading => ({ sensor, reading }))
        ).sort((a, b) => b.reading.measuredAt - a.reading.measuredAt);
    }
}
