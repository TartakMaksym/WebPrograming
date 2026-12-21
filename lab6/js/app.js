import { initActiveSensors } from './active-sensors.js';
import { createSystem } from './data.js';
import { NoiseMeasurement } from './models/NoiseMeasurement.js';
import { MobileNoiseSensor } from './models/MobileNoiseSensor.js';

const system = createSystem();
const refreshActiveSensors = initActiveSensors(system.sensors);
const byId = id => document.getElementById(id);
const district = byId('district');
const filters = byId('filters');
const labels = { normal: 'Норма', warning: 'Увага', critical: 'Критично' };
const format = value => value.toLocaleString('uk-UA', { maximumFractionDigits: 2 });

for (const name of new Set(system.sensors.map(sensor => sensor.district))) {
    district.add(new Option(name, name));
}

function renderSensorCard(sensor) {
    const status = sensor.getStatus();
    const card = document.createElement('article');
    card.className = `monitor-card monitor-main ${status}`;
    card.id = sensor.id;
    card.innerHTML = `
        <div class="card-top"><b>${sensor.id}</b><span class="status-dot">${labels[status]} · ${status}</span></div>
        <h3>${sensor.district} район</h3>
        <p>${sensor.location}</p>
        <div class="level"><strong>${format(sensor.noiseLevel)}</strong><span>дБ</span></div>
        <div class="meter"><span style="width:${sensor.noiseLevel / 2}%"></span></div>
        <small>Стаціонарний датчик</small>
        <form>
            <label>Нове вимірювання, дБ
                <input type="number" min="0" max="200" step="0.01" placeholder="0–200" required>
            </label>
            <button class="btn btn-primary">Додати</button>
        </form>`;
    if (sensor instanceof MobileNoiseSensor) {
        card.querySelector('small').textContent = `Мобільний · заряд ${sensor.batteryLevel}%` +
            (sensor.needsCharging() ? ' · підзарядіть' : '');
    }
    card.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        sensor.updateNoiseLevel(card.querySelector('input').valueAsNumber);
        render();
        byId('feedback').textContent = `${sensor.id} · ${format(sensor.noiseLevel)} дБ · ${labels[sensor.getStatus()]}`;
        byId(sensor.id)?.querySelector('input').focus({ preventScroll: true });
    });
    return card;
}

function renderCards() {
    const id = byId('search').value.trim().toUpperCase();
    let sensors = district.value ? system.getSensorsByDistrict(district.value) : system.sensors;
    if (id) {
        const match = system.findSensorById(id);
        sensors = sensors.filter(sensor => sensor === match);
    }
    if (byId('critical').checked) {
        const critical = system.getCriticalSensors();
        sensors = sensors.filter(sensor => critical.includes(sensor));
    }
    byId('cards').replaceChildren(...sensors.map(renderSensorCard));
    if (!sensors.length) byId('cards').textContent = 'Датчиків за цими умовами немає.';
}

function render() {
    refreshActiveSensors();
    const critical = system.getCriticalSensors();
    byId('total').textContent = system.sensors.length;
    byId('average').textContent = format(system.getAverageNoiseLevel()) + ' дБ';
    byId('critical-count').textContent = critical.length;
    byId('warning').hidden = !critical.length;
    byId('warning').querySelector('p').textContent = critical.map(sensor =>
        `${sensor.location} — ${format(sensor.noiseLevel)} дБ`
    ).join(' · ');
    renderCards();

    const history = byId('history');
    history.replaceChildren();
    for (const { sensor, reading } of system.getHistory().slice(0, 10)) {
        const row = history.insertRow();
        row.insertCell().textContent = reading.measuredAt.toLocaleTimeString('uk-UA');
        row.insertCell().textContent = sensor.id + ' · ' + sensor.location;
        row.insertCell().textContent = format(reading.value) + ' дБ';
        const status = NoiseMeasurement.classify(reading.value);
        const badge = document.createElement('span');
        badge.className = 'table-status ' + status;
        badge.textContent = labels[status];
        row.insertCell().append(badge);
    }
}

filters.addEventListener('input', renderCards);
filters.addEventListener('submit', event => event.preventDefault());
filters.addEventListener('reset', () => queueMicrotask(renderCards));
render();
