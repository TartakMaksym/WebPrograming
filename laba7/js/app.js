import { renderSensors } from './active-sensors.js';
import { createSystem } from './data.js';
import { NoiseMeasurement } from './models/NoiseMeasurement.js';
// Для постійного підключення можна задати адресу в атрибуті data-api елемента html.
const configured = new URLSearchParams(location.search).get('api') || document.documentElement.dataset.api;
const offline = !configured && location.protocol === 'file:';
const API_URL = configured || './api/v1/sensors';
let system = createSystem([]);
const byId = id => document.getElementById(id);
const district = byId('district');
const filters = byId('filters');
const labels = { normal: 'Норма', warning: 'Увага', critical: 'Критично' };
const format = value => value.toLocaleString('uk-UA', { maximumFractionDigits: 2 });

const districtFilter = byId('district-filter');
const criticalFilter = byId('critical-filter');

function applyFilters() {
    const filtered = system.sensors.filter(sensor =>
        (districtFilter.value === 'all' || sensor.district === districtFilter.value) &&
        (!criticalFilter.checked || sensor.getStatus() === 'critical')
    );
    renderSensors(filtered);
}

function updateDistricts() {
    for (const select of [districtFilter, district]) {
        const previous = select.value;
        select.replaceChildren(select.options[0]);
        for (const name of new Set(system.sensors.map(sensor => sensor.district))) {
            select.add(new Option(name, name));
        }
        if ([...select.options].some(option => option.value === previous)) select.value = previous;
    }
}

function renderSensorCard(sensor) {
    const status = sensor.getStatus();
    const card = document.createElement('article');
    card.className = `monitor-card monitor-main ${status}`;
    card.id = "reading-" + sensor.id;
    card.innerHTML = `
        <div class="card-top"><b></b><span class="status-dot">${labels[status]} · ${status}</span></div>
        <h3></h3>
        <p></p>
        <div class="level"><strong>${format(sensor.noiseLevel)}</strong><span>дБ</span></div>
        <div class="meter"><span style="width:${sensor.noiseLevel / 2}%"></span></div>
        <small></small>
        <form>
            <label>Нове вимірювання, дБ
                <input type="number" min="0" max="200" step="0.01" placeholder="0–200" required>
            </label>
            <button class="btn btn-primary">Додати</button>
        </form>`;
    card.querySelector('b').textContent = 'ID ' + sensor.id;
    card.querySelector('h3').textContent = sensor.district + ' район';
    card.querySelector('p').textContent = sensor.name;
    card.querySelector('small').textContent = 'Статус · ' + sensor.status;
    card.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        sensor.updateNoiseLevel(card.querySelector('input').valueAsNumber);
        render();
        byId('feedback').textContent = `${sensor.id} · ${format(sensor.noiseLevel)} дБ · ${labels[sensor.getStatus()]}`;
        byId("reading-" + sensor.id)?.querySelector('input').focus({ preventScroll: true });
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
    applyFilters();
    const critical = system.getCriticalSensors();
    byId('total').textContent = system.sensors.length;
    byId('average').textContent = system.sensors.length ? format(system.getAverageNoiseLevel()) + ' дБ' : '—';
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
        row.insertCell().textContent = sensor.id + ' · ' + sensor.name;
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

async function loadSensors() {
    const message = byId('source-status');
    const button = byId('reload');
    button.disabled = true;
    message.classList.remove('error');
    message.textContent = 'Завантаження…';
    try {
        let sensors;
        let source;
        if (offline) {
            // Chrome обмежує fetch для file://. Без URL доступний окремий режим перегляду.
            sensors = JSON.parse(byId('offline-data').textContent);
            source = 'Демонстраційні дані з файлу · без HTTP';
        } else {
            if (configured && !/^https:\/\/[a-z0-9-]+\.mockapi\.io\/api\/v1\/sensors\/?$/i.test(API_URL)) {
                throw new Error('Вкажіть HTTPS-адресу MockAPI зі шляхом /api/v1/sensors.');
            }
            const response = await fetch(API_URL, { method: 'GET', cache: 'no-store' });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            sensors = await response.json();
            source = (configured ? 'MockAPI' : 'Локальний ресурс') + ' · GET ' + response.status;
        }
        system = createSystem(sensors);
        updateDistricts();
        render();
        byId('feedback').textContent = '';
        message.textContent = source + (sensors.length ? ' · Сенсорів у мережі — ' + sensors.length : ' · Сенсорів немає');
    } catch (error) {
        console.error('Не вдалося завантажити сенсори', error);
        const reason = error instanceof SyntaxError ? 'Некоректний JSON.' :
            error instanceof TypeError && error.message.includes('fetch') ? 'Перевірте мережу й адресу.' : error.message;
        message.classList.add('error');
        message.textContent = 'Не вдалося завантажити сенсори. ' + reason +
            (system.sensors.length ? ' Показано попередні дані.' : '');
        if (!system.sensors.length) render();
        byId('settings').open = true;
    } finally {
        button.disabled = false;
    }
}

districtFilter.addEventListener('change', applyFilters);
criticalFilter.addEventListener('change', applyFilters);
byId('endpoint').value = configured || '';
byId('reload').addEventListener('click', loadSensors);
loadSensors();
