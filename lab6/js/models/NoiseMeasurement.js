export const NOISE_LIMITS = Object.freeze({ normalMax: 55, warningMax: 71 });

export class NoiseMeasurement {
    constructor(value, measuredAt = new Date()) {
        if (!NoiseMeasurement.isValid(value)) throw new RangeError('Допустимий рівень від 0 до 200 дБ');
        if (!(measuredAt instanceof Date) || !Number.isFinite(measuredAt.getTime())) {
            throw new TypeError('Неправильна дата');
        }
        this.value = value;
        this.measuredAt = new Date(measuredAt);
        Object.freeze(this);
    }

    static isValid(value) {
        return Number.isFinite(value) && value >= 0 && value <= 200;
    }

    static classify(value) {
        if (value <= NOISE_LIMITS.normalMax) return 'normal';
        if (value <= NOISE_LIMITS.warningMax) return 'warning';
        return 'critical';
    }

    toString() {
        return `${this.measuredAt.toLocaleTimeString('uk-UA')} · ${this.value} дБ`;
    }
}
