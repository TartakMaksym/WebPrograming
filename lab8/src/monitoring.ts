function renderSensorCard(sensor: NoiseSensor) {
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
    card.querySelector('b')!.textContent = 'ID ' + sensor.id;
    card.querySelector('h3')!.textContent = sensor.district + ' район';
    card.querySelector('p')!.textContent = sensor.name;
    card.querySelector('small')!.textContent = 'Статус · ' + sensor.status;
    card.querySelector('form')!.addEventListener('submit', event => {
        event.preventDefault();
        sensor.updateNoiseLevel(card.querySelector('input')!.valueAsNumber);
        render();
        byId('feedback').textContent = `${sensor.id} · ${format(sensor.noiseLevel)} дБ · ${labels[sensor.getStatus()]}`;
        document.getElementById("reading-" + sensor.id)?.querySelector('input')!.focus({ preventScroll: true });
    });
    return card;
}

function renderCards() {
    const id = byId<HTMLInputElement>('search').value.trim().toUpperCase();
    let sensors = district.value ? system.getSensorsByDistrict(district.value) : system.sensors;
    if (id) {
        const match = system.findSensorById(id);
        sensors = sensors.filter(sensor => sensor === match);
    }
    if (byId<HTMLInputElement>('critical').checked) {
        const critical = system.getCriticalSensors();
        sensors = sensors.filter(sensor => critical.includes(sensor));
    }
    byId('cards').replaceChildren(...sensors.map(renderSensorCard));
    if (!sensors.length) byId('cards').textContent = 'Датчиків за цими умовами немає.';
}

function render() {
    applyFilters();
    const critical = system.getCriticalSensors();
    byId('total').textContent = String(system.sensors.length);
    byId('average').textContent = system.sensors.length ? format(system.getAverageNoiseLevel() ?? 0) + ' дБ' : '—';
    byId('critical-count').textContent = String(critical.length);
    byId('warning').hidden = !critical.length;
    byId('warning').querySelector('p')!.textContent = critical.map(sensor =>
        `${sensor.location} — ${format(sensor.noiseLevel)} дБ`
    ).join(' · ');
    renderCards();

    const history = byId<HTMLTableSectionElement>('history');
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

