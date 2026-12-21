import { NoiseSensor } from './NoiseSensor.js';

export class MobileNoiseSensor extends NoiseSensor {
    constructor(id, district, location, noiseLevel, batteryLevel) {
        super(id, district, location, noiseLevel);
        if (!Number.isFinite(batteryLevel) || batteryLevel < 0 || batteryLevel > 100) {
            throw new RangeError('Заряд має бути в межах 0–100 %');
        }
        this.batteryLevel = batteryLevel;
    }

    needsCharging() {
        return this.batteryLevel <= 20;
    }
}
