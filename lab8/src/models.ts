const NOISE_LIMITS = Object.freeze({ normalMax: 55, warningMax: 71 });

class NoiseMeasurement {
    readonly value: number;
    readonly measuredAt: Date;
    constructor(value: number, measuredAt = new Date()) {
        if (!NoiseMeasurement.isValid(value)) throw new RangeError('Допустимий рівень від 0 до 200 дБ');
        if (!(measuredAt instanceof Date) || !Number.isFinite(measuredAt.getTime())) {
            throw new TypeError('Неправильна дата');
        }
        this.value = value;
        this.measuredAt = new Date(measuredAt);
        Object.freeze(this);
    }

    static isValid(value: unknown): value is number {
        return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 200;
    }

    static classify(value: number): 'normal' | 'warning' | 'critical' {
        if (value <= NOISE_LIMITS.normalMax) return 'normal';
        if (value <= NOISE_LIMITS.warningMax) return 'warning';
        return 'critical';
    }

    toString() {
        return `${this.measuredAt.toLocaleTimeString('uk-UA')} · ${this.value} дБ`;
    }
}


class NoiseSensor implements Sensor {
    readonly id: string;
    readonly district: string;
    readonly location: string;
    name: string;
    status: Sensor['status'] = 'active';
    noiseLevel!: number;
    readonly measurements: NoiseMeasurement[];

    constructor(id: string, district: string, location: string, noiseLevel: number) {
        if (![id, district, location].every(item => typeof item === 'string' && item.trim())) {
            throw new TypeError('Вкажіть ID, район і адресу');
        }
        this.id = id.trim();
        this.district = district.trim();
        this.location = location.trim();
        this.name = this.location;
        this.measurements = [];
        this.updateNoiseLevel(noiseLevel);
    }

    static isValidNoiseLevel(value: unknown) {
        return NoiseMeasurement.isValid(value);
    }

    getStatus() {
        return NoiseMeasurement.classify(this.noiseLevel);
    }

    updateNoiseLevel(value: number) {
        if (!NoiseSensor.isValidNoiseLevel(value)) throw new RangeError('Некоректний рівень шуму');
        this.addMeasurement(new NoiseMeasurement(value));
    }

    addMeasurement(measurement: NoiseMeasurement) {
        if (!(measurement instanceof NoiseMeasurement)) throw new TypeError('Очікується NoiseMeasurement');
        this.measurements.push(measurement);
        this.noiseLevel = measurement.value;
    }
}


class MobileNoiseSensor extends NoiseSensor {
    constructor(id: string, district: string, location: string, noiseLevel: number, readonly batteryLevel: number) {
        super(id, district, location, noiseLevel);
        if (!Number.isFinite(batteryLevel) || batteryLevel < 0 || batteryLevel > 100) {
            throw new RangeError('Заряд має бути в межах 0–100 %');
        }
    }

    needsCharging() {
        return this.batteryLevel <= 20;
    }
}


class MonitoringSystem {
    readonly sensors: NoiseSensor[] = [];

    addSensor(sensor: NoiseSensor) {
        if (!(sensor instanceof NoiseSensor)) throw new TypeError('Очікується NoiseSensor');
        if (this.findSensorById(sensor.id)) throw new Error(`Датчик ${sensor.id} вже існує`);
        this.sensors.push(sensor);
    }

    findSensorById(id: string) {
        return this.sensors.find(sensor => sensor.id === id);
    }

    getSensorsByDistrict(district: string) {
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
        ).sort((a, b) => b.reading.measuredAt.getTime() - a.reading.measuredAt.getTime());
    }
}


// Типи TypeScript не перевіряють JSON під час виконання.
function parseSensors(data: unknown): Sensor[] {
    if (!Array.isArray(data)) throw new Error('Очікується масив сенсорів.');
    return data.map((item: unknown, index: number): Sensor => {
        if (item && typeof item === 'object') {
            const { id, name, district, noiseLevel, status } = item as Record<string, unknown>;
            if (typeof id === 'string' && id.trim() &&
                typeof name === 'string' && name.trim() &&
                typeof district === 'string' && district.trim() &&
                NoiseMeasurement.isValid(noiseLevel) &&
                (status === 'active' || status === 'inactive')) {
                return { id: id.trim(), name: name.trim(), district: district.trim(), noiseLevel, status };
            }
        }
        throw new Error(`Перевірте формат запису №${index + 1}.`);
    });
}

function createSystem(records: Sensor[]): MonitoringSystem {
    const system = new MonitoringSystem();
    for (const { id, district, name, noiseLevel, status } of records) {
        const sensor = new NoiseSensor(id, district, name, noiseLevel);
        sensor.status = status;
        system.addSensor(sensor);
    }
    return system;
}
