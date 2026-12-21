import test from 'node:test';
import assert from 'node:assert/strict';
import { createSystem } from '../js/data.js';
import { NoiseMeasurement } from '../js/models/NoiseMeasurement.js';
import { NoiseSensor } from '../js/models/NoiseSensor.js';
import { MonitoringSystem } from '../js/services/MonitoringSystem.js';

test('Стартові значення, пошук та фільтрація', () => {
    const system = createSystem();
    assert.deepEqual(system.sensors.map(s => s.getStatus()), ['normal', 'warning', 'critical', 'normal', 'warning', 'critical']);
    assert.equal(system.getAverageNoiseLevel().toFixed(2), '68.17');
    assert.equal(system.findSensorById('NS-02').noiseLevel, 68);
    assert.deepEqual(system.getSensorsByDistrict('Галицький'), [system.sensors[0]]);
    assert.deepEqual(system.getCriticalSensors(), [system.sensors[2], system.sensors[5]]);
    assert.equal(system.findSensorById('NS-07'), undefined);
});

test('Прототип і незалежність стану', () => {
    const [sensorA, sensorB] = createSystem().sensors;
    const expected = [true, true, false];
    const actual = [
        sensorA.getStatus === sensorB.getStatus,
        Object.hasOwn(sensorA, 'noiseLevel'),
        Object.hasOwn(sensorA, 'getStatus')
    ];
    console.log('Прогноз', expected, 'Результат', actual);
    assert.deepEqual(actual, expected);
    assert.equal(Object.getPrototypeOf(sensorA), NoiseSensor.prototype);
    sensorA.updateNoiseLevel(40);
    assert.equal(sensorB.noiseLevel, 68);
    assert.notEqual(sensorA.measurements, sensorB.measurements);
});

test('Межі категорій та перевірка даних', () => {
    const sensor = createSystem().sensors[0];
    for (const [value, status] of [[0,'normal'], [55,'normal'], [55.01,'warning'],
        [71,'warning'], [71.01,'critical'], [200,'critical']]) {
        sensor.updateNoiseLevel(value);
        assert.equal(sensor.getStatus(), status);
    }
    for (const value of [-1, 201, '58', NaN, Infinity, null]) {
        assert.throws(() => sensor.updateNoiseLevel(value));
    }
    assert.equal(sensor.noiseLevel, 200);
    assert.equal(sensor.measurements.length, 7);
});

test('Вимірювання, історія та спадкування', () => {
    const system = createSystem();
    const mobile = system.sensors[2];
    assert.ok(mobile instanceof NoiseSensor && mobile.needsCharging());
    const reading = new NoiseMeasurement(54);
    mobile.addMeasurement(reading);
    assert.equal(mobile.measurements.at(-1), reading);
    assert.equal(mobile.getStatus(), 'normal');
    assert.equal(system.getHistory().length, 7);
    assert.equal(system.getAverageNoiseLevel(), 380 / 6);
    assert.throws(() => mobile.addMeasurement({ value: 80 }));
});

test('Порожня колекція, дублікати і типи', () => {
    const system = new MonitoringSystem();
    assert.equal(system.getAverageNoiseLevel(), null);
    assert.deepEqual(system.getCriticalSensors(), []);
    assert.throws(() => system.addSensor({}));
    system.addSensor(createSystem().sensors[0]);
    assert.throws(() => system.addSensor(createSystem().sensors[0]));
});
