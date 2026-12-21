import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';

// Виконуємо той самий класичний скрипт, що й браузер.
const source = readFileSync(new URL('../dist/models.js', import.meta.url), 'utf8');
const { NoiseMeasurement, NoiseSensor, MobileNoiseSensor, MonitoringSystem, parseSensors, createSystem } =
    runInThisContext('(() => {' + source +
        '\nreturn {NoiseMeasurement, NoiseSensor, MobileNoiseSensor, MonitoringSystem, parseSensors, createSystem}; })()');

const records = JSON.parse(readFileSync(new URL('../api/v1/sensors', import.meta.url), 'utf8'));

test('Стартові значення, пошук та фільтрація', () => {
    const system = createSystem(records);
    assert.deepEqual(system.sensors.map(s => s.getStatus()), ['critical', 'warning', 'critical', 'warning', 'critical', 'warning']);
    assert.equal(system.getAverageNoiseLevel().toFixed(2), '70.00');
    assert.equal(system.findSensorById('2').noiseLevel, 58);
    assert.deepEqual(system.getSensorsByDistrict('Галицький'), [system.sensors[0]]);
    assert.deepEqual(system.getCriticalSensors(), [system.sensors[0], system.sensors[2], system.sensors[4]]);
    assert.equal(system.findSensorById('NS-07'), undefined);
});

test('Прототип і незалежність стану', () => {
    const [sensorA, sensorB] = createSystem(records).sensors;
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
    assert.equal(sensorB.noiseLevel, 58);
    assert.notEqual(sensorA.measurements, sensorB.measurements);
});

test('Межі категорій та перевірка даних', () => {
    const sensor = createSystem(records).sensors[0];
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
    const system = createSystem(records);
    const mobile = new MobileNoiseSensor('7', 'Сихівський', 'Парк', 79, 18);
    system.addSensor(mobile);
    assert.ok(mobile instanceof NoiseSensor && mobile.needsCharging());
    const reading = new NoiseMeasurement(54);
    mobile.addMeasurement(reading);
    assert.equal(mobile.measurements.at(-1), reading);
    assert.equal(mobile.getStatus(), 'normal');
    assert.equal(system.getHistory().length, 8);
    assert.equal(system.getAverageNoiseLevel(), 474 / 7);
    assert.throws(() => mobile.addMeasurement({ value: 80 }));
});

test('Порожня колекція, дублікати і типи', () => {
    const system = new MonitoringSystem();
    assert.equal(system.getAverageNoiseLevel(), null);
    assert.deepEqual(system.getCriticalSensors(), []);
    assert.throws(() => system.addSensor({}));
    system.addSensor(createSystem(records).sensors[0]);
    assert.throws(() => system.addSensor(createSystem(records).sensors[0]));
});

test('Формат API, порожній результат і зміна даних', () => {
    assert.throws(() => parseSensors({}));
    assert.throws(() => parseSensors([{ ...records[0], status: 'warning' }]));
    assert.throws(() => parseSensors([{ ...records[0], noiseLevel: '80' }]));
    assert.equal(createSystem([]).sensors.length, 0);
    const changed = createSystem([{ ...records[0], noiseLevel: 41 }]).sensors[0];
    assert.equal(changed.status, 'active');
    assert.equal(changed.getStatus(), 'normal');
});
