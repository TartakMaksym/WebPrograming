interface Sensor {
    id: string;
    name: string;
    district: string;
    noiseLevel: number;
    status: 'active' | 'inactive';
}

// Для постійного підключення можна задати адресу в атрибуті data-api елемента html.
const configured = new URLSearchParams(location.search).get('api') || document.documentElement.dataset.api;
const offline = !configured && location.protocol === 'file:';
const API_URL = configured || './api/v1/sensors';
let system = createSystem([]);
function byId<T extends HTMLElement = HTMLElement>(id: string): T {
    const element = document.getElementById(id);
    if (!element) throw new Error('Відсутній елемент #' + id);
    return element as T;
}
const district = byId<HTMLSelectElement>('district');
const filters = byId('filters');
const labels = { normal: 'Норма', warning: 'Увага', critical: 'Критично' };
const format = (value: number) => value.toLocaleString('uk-UA', { maximumFractionDigits: 2 });

const districtFilter = byId<HTMLSelectElement>('district-filter');
const criticalFilter = byId<HTMLInputElement>('critical-filter');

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

// Декоративні піктограми для району, адреси та показника.
const paths = {
    pin: 'M12 22S5 15 5 9a7 7 0 1 1 14 0c0 6-7 13-7 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    building: 'M2 21h20M4 21V7h6m0 14V3h10v18M7 11v1m0 3v1m6-9h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1m-3 6v-3h2v3',
    sound: 'M2 11v2m5-6v10m5-14v18m5-14v10m5-6v2'
};

function createRow(icon: keyof typeof paths, text: string) {
    const row = document.createElement('p');
    row.textContent = text;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', paths[icon]);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(path);
    row.prepend(svg);
    return row;
}

function createSensorCard(sensor: Sensor) {
    const status = NoiseMeasurement.classify(sensor.noiseLevel);
    const card = document.createElement('div');
    card.classList.add('sensor-card', `sensor-card--${status}`);

    const header = document.createElement('header');
    const title = document.createElement('h3');
    title.textContent = sensor.name;
    const badge = document.createElement('span');
    badge.textContent = sensor.status;
    badge.className = sensor.status;
    header.append(title, badge);

    const district = createRow('pin', sensor.district + ' район');
    const location = createRow("building", "ID " + sensor.id + " · " + status);
    const level = createRow('sound', 'Рівень шуму:');
    const value = document.createElement('strong');
    value.textContent = sensor.noiseLevel.toLocaleString('uk-UA') + ' дБ';
    level.append(value);
    card.append(header, district, location, level);
    return card;
}

function renderSensors(sensors: Sensor[]): void {
    const container = document.querySelector<HTMLDivElement>('#sensors');
    if (!container) return;
    container.replaceChildren();
    sensors.forEach(sensor => container.append(createSensorCard(sensor)));
}

async function loadSensors(): Promise<void> {
    const message = byId('source-status');
    const button = byId<HTMLButtonElement>('reload');
    button.disabled = true;
    message.classList.remove('error');
    message.textContent = 'Завантаження…';
    try {
        let data: unknown;
        let source;
        if (offline) {
            // Chrome обмежує fetch для file://. Без URL доступний окремий режим перегляду.
            data = JSON.parse(byId('offline-data').textContent ?? '[]');
            source = 'Демонстраційні дані з файлу · без HTTP';
        } else {
            if (configured && !/^https:\/\/[a-z0-9-]+\.mockapi\.io\/api\/v1\/sensors\/?$/i.test(API_URL)) {
                throw new Error('Вкажіть HTTPS-адресу MockAPI зі шляхом /api/v1/sensors.');
            }
            const response = await fetch(API_URL, { method: 'GET', cache: 'no-store' });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            data = await response.json();
            source = (configured ? 'MockAPI' : 'Локальний ресурс') + ' · GET ' + response.status;
        }
        const sensors: Sensor[] = parseSensors(data);
        system = createSystem(sensors);
        updateDistricts();
        render();
        byId('feedback').textContent = '';
        message.textContent = source + (sensors.length ? ' · Сенсорів у мережі — ' + sensors.length : ' · Сенсорів немає');
    } catch (error) {
        console.error('Не вдалося завантажити сенсори', error);
        const reason = error instanceof SyntaxError ? 'Некоректний JSON.' :
            error instanceof TypeError && error.message.includes('fetch') ? 'Перевірте мережу й адресу.' :
            error instanceof Error ? error.message : 'Невідома помилка.';
        message.classList.add('error');
        message.textContent = 'Не вдалося завантажити сенсори. ' + reason +
            (system.sensors.length ? ' Показано попередні дані.' : '');
        if (!system.sensors.length) render();
        byId<HTMLDetailsElement>('settings').open = true;
    } finally {
        button.disabled = false;
    }
}

filters.addEventListener('input', renderCards);
filters.addEventListener('submit', event => event.preventDefault());
filters.addEventListener('reset', () => queueMicrotask(renderCards));

districtFilter.addEventListener('change', applyFilters);
criticalFilter.addEventListener('change', applyFilters);
byId<HTMLInputElement>('endpoint').value = configured || '';
byId<HTMLButtonElement>('reload').addEventListener('click', loadSensors);
loadSensors();
