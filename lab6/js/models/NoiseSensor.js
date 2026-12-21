import { NoiseMeasurement } from './NoiseMeasurement.js';

export class NoiseSensor {
    constructor(id, district, location, noiseLevel) {
        if (![id, district, location].every(item => typeof item === 'string' && item.trim())) {
            throw new TypeError('Вкажіть ID, район і адресу');
        }
        this.id = id.trim();
        this.district = district.trim();
        this.location = location.trim();
        this.measurements = [];
        this.updateNoiseLevel(noiseLevel);
    }

    static isValidNoiseLevel(value) {
        return NoiseMeasurement.isValid(value);
    }

    getStatus() {
        return NoiseMeasurement.classify(this.noiseLevel);
    }

    updateNoiseLevel(value) {
        if (!NoiseSensor.isValidNoiseLevel(value)) throw new RangeError('Некоректний рівень шуму');
        this.addMeasurement(new NoiseMeasurement(value));
    }

    addMeasurement(measurement) {
        if (!(measurement instanceof NoiseMeasurement)) throw new TypeError('Очікується NoiseMeasurement');
        this.measurements.push(measurement);
        this.noiseLevel = measurement.value;
    }
}
