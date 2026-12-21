// Декоративні піктограми для району, адреси та показника.
const paths = {
    pin: 'M12 22S5 15 5 9a7 7 0 1 1 14 0c0 6-7 13-7 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    building: 'M2 21h20M4 21V7h6m0 14V3h10v18M7 11v1m0 3v1m6-9h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1m-3 6v-3h2v3',
    sound: 'M2 11v2m5-6v10m5-14v18m5-14v10m5-6v2'
};

function createRow(icon, text) {
    const row = document.createElement('p');
    row.textContent = text;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', paths[icon]);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(path);
    row.prepend(svg);
    return row;
}

export function createSensorCard(sensor) {
    const status = sensor.getStatus();
    const card = document.createElement('article');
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

export function renderSensors(sensors) {
    const container = document.querySelector('#sensors-list');
    container.replaceChildren();
    sensors.forEach(sensor => container.append(createSensorCard(sensor)));
}
