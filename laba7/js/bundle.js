(() => {
  // js/active-sensors.js
  var paths = {
    pin: "M12 22S5 15 5 9a7 7 0 1 1 14 0c0 6-7 13-7 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
    building: "M2 21h20M4 21V7h6m0 14V3h10v18M7 11v1m0 3v1m6-9h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1m-3 6v-3h2v3",
    sound: "M2 11v2m5-6v10m5-14v18m5-14v10m5-6v2"
  };
  function createRow(icon, text) {
    const row = document.createElement("p");
    row.textContent = text;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", paths[icon]);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.append(path);
    row.prepend(svg);
    return row;
  }
  function createSensorCard(sensor) {
    const status = sensor.getStatus();
    const card = document.createElement("article");
    card.classList.add("sensor-card", `sensor-card--${status}`);
    const header = document.createElement("header");
    const title = document.createElement("h3");
    title.textContent = sensor.name;
    const badge = document.createElement("span");
    badge.textContent = sensor.status;
    badge.className = sensor.status;
    header.append(title, badge);
    const district2 = createRow("pin", sensor.district + " район");
    const location2 = createRow("building", "ID " + sensor.id + " · " + status);
    const level = createRow("sound", "Рівень шуму:");
    const value = document.createElement("strong");
    value.textContent = sensor.noiseLevel.toLocaleString("uk-UA") + " дБ";
    level.append(value);
    card.append(header, district2, location2, level);
    return card;
  }
  function renderSensors(sensors) {
    const container = document.querySelector("#sensors-list");
    container.replaceChildren();
    sensors.forEach((sensor) => container.append(createSensorCard(sensor)));
  }

  // js/models/NoiseMeasurement.js
  var NOISE_LIMITS = Object.freeze({ normalMax: 55, warningMax: 71 });
  var NoiseMeasurement = class _NoiseMeasurement {
    constructor(value, measuredAt = /* @__PURE__ */ new Date()) {
      if (!_NoiseMeasurement.isValid(value)) throw new RangeError("Допустимий рівень від 0 до 200 дБ");
      if (!(measuredAt instanceof Date) || !Number.isFinite(measuredAt.getTime())) {
        throw new TypeError("Неправильна дата");
      }
      this.value = value;
      this.measuredAt = new Date(measuredAt);
      Object.freeze(this);
    }
    static isValid(value) {
      return Number.isFinite(value) && value >= 0 && value <= 200;
    }
    static classify(value) {
      if (value <= NOISE_LIMITS.normalMax) return "normal";
      if (value <= NOISE_LIMITS.warningMax) return "warning";
      return "critical";
    }
    toString() {
      return `${this.measuredAt.toLocaleTimeString("uk-UA")} · ${this.value} дБ`;
    }
  };

  // js/models/NoiseSensor.js
  var NoiseSensor = class _NoiseSensor {
    constructor(id, district2, location2, noiseLevel) {
      if (![id, district2, location2].every((item) => typeof item === "string" && item.trim())) {
        throw new TypeError("Вкажіть ID, район і адресу");
      }
      this.id = id.trim();
      this.district = district2.trim();
      this.location = location2.trim();
      this.measurements = [];
      this.updateNoiseLevel(noiseLevel);
    }
    static isValidNoiseLevel(value) {
      return NoiseMeasurement.isValid(value);
    }
    getStatus() {
      return NoiseMeasurement.classify(this.noiseLevel);
    }
    updateNoiseLevel(value) {
      if (!_NoiseSensor.isValidNoiseLevel(value)) throw new RangeError("Некоректний рівень шуму");
      this.addMeasurement(new NoiseMeasurement(value));
    }
    addMeasurement(measurement) {
      if (!(measurement instanceof NoiseMeasurement)) throw new TypeError("Очікується NoiseMeasurement");
      this.measurements.push(measurement);
      this.noiseLevel = measurement.value;
    }
  };

  // js/services/MonitoringSystem.js
  var MonitoringSystem = class {
    constructor() {
      this.sensors = [];
    }
    addSensor(sensor) {
      if (!(sensor instanceof NoiseSensor)) throw new TypeError("Очікується NoiseSensor");
      if (this.findSensorById(sensor.id)) throw new Error(`Датчик ${sensor.id} вже існує`);
      this.sensors.push(sensor);
    }
    findSensorById(id) {
      return this.sensors.find((sensor) => sensor.id === id);
    }
    getSensorsByDistrict(district2) {
      return this.sensors.filter((sensor) => sensor.district === district2);
    }
    getCriticalSensors() {
      return this.sensors.filter((sensor) => sensor.getStatus() === "critical");
    }
    getAverageNoiseLevel() {
      if (!this.sensors.length) return null;
      const sum = this.sensors.reduce((total, sensor) => total + sensor.noiseLevel, 0);
      return sum / this.sensors.length;
    }
    getHistory() {
      return this.sensors.flatMap(
        (sensor) => sensor.measurements.map((reading) => ({ sensor, reading }))
      ).sort((a, b) => b.reading.measuredAt - a.reading.measuredAt);
    }
  };

  // js/data.js
  function createSystem(records) {
    if (!Array.isArray(records)) throw new Error("Очікується JSON-масив сенсорів.");
    const system2 = new MonitoringSystem();
    for (const record of records) {
      const { id, name, district: district2, noiseLevel, status } = record ?? {};
      if (!(typeof id === "string" || Number.isInteger(id)) || typeof name !== "string" || !name.trim() || !["active", "inactive"].includes(status)) {
        throw new Error("Перевірте поля id, name та status у відповіді API.");
      }
      const sensor = new NoiseSensor(String(id), district2, name, noiseLevel);
      sensor.name = name.trim();
      sensor.status = status;
      system2.addSensor(sensor);
    }
    return system2;
  }

  // js/app.js
  var configured = new URLSearchParams(location.search).get("api") || document.documentElement.dataset.api;
  var offline = !configured && location.protocol === "file:";
  var API_URL = configured || "./api/v1/sensors";
  var system = createSystem([]);
  var byId = (id) => document.getElementById(id);
  var district = byId("district");
  var filters = byId("filters");
  var labels = { normal: "Норма", warning: "Увага", critical: "Критично" };
  var format = (value) => value.toLocaleString("uk-UA", { maximumFractionDigits: 2 });
  var districtFilter = byId("district-filter");
  var criticalFilter = byId("critical-filter");
  function applyFilters() {
    const filtered = system.sensors.filter(
      (sensor) => (districtFilter.value === "all" || sensor.district === districtFilter.value) && (!criticalFilter.checked || sensor.getStatus() === "critical")
    );
    renderSensors(filtered);
  }
  function updateDistricts() {
    for (const select of [districtFilter, district]) {
      const previous = select.value;
      select.replaceChildren(select.options[0]);
      for (const name of new Set(system.sensors.map((sensor) => sensor.district))) {
        select.add(new Option(name, name));
      }
      if ([...select.options].some((option) => option.value === previous)) select.value = previous;
    }
  }
  function renderSensorCard(sensor) {
    const status = sensor.getStatus();
    const card = document.createElement("article");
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
    card.querySelector("b").textContent = "ID " + sensor.id;
    card.querySelector("h3").textContent = sensor.district + " район";
    card.querySelector("p").textContent = sensor.name;
    card.querySelector("small").textContent = "Статус · " + sensor.status;
    card.querySelector("form").addEventListener("submit", (event) => {
      event.preventDefault();
      sensor.updateNoiseLevel(card.querySelector("input").valueAsNumber);
      render();
      byId("feedback").textContent = `${sensor.id} · ${format(sensor.noiseLevel)} дБ · ${labels[sensor.getStatus()]}`;
      byId("reading-" + sensor.id)?.querySelector("input").focus({ preventScroll: true });
    });
    return card;
  }
  function renderCards() {
    const id = byId("search").value.trim().toUpperCase();
    let sensors = district.value ? system.getSensorsByDistrict(district.value) : system.sensors;
    if (id) {
      const match = system.findSensorById(id);
      sensors = sensors.filter((sensor) => sensor === match);
    }
    if (byId("critical").checked) {
      const critical = system.getCriticalSensors();
      sensors = sensors.filter((sensor) => critical.includes(sensor));
    }
    byId("cards").replaceChildren(...sensors.map(renderSensorCard));
    if (!sensors.length) byId("cards").textContent = "Датчиків за цими умовами немає.";
  }
  function render() {
    applyFilters();
    const critical = system.getCriticalSensors();
    byId("total").textContent = system.sensors.length;
    byId("average").textContent = system.sensors.length ? format(system.getAverageNoiseLevel()) + " дБ" : "—";
    byId("critical-count").textContent = critical.length;
    byId("warning").hidden = !critical.length;
    byId("warning").querySelector("p").textContent = critical.map(
      (sensor) => `${sensor.location} — ${format(sensor.noiseLevel)} дБ`
    ).join(" · ");
    renderCards();
    const history = byId("history");
    history.replaceChildren();
    for (const { sensor, reading } of system.getHistory().slice(0, 10)) {
      const row = history.insertRow();
      row.insertCell().textContent = reading.measuredAt.toLocaleTimeString("uk-UA");
      row.insertCell().textContent = sensor.id + " · " + sensor.name;
      row.insertCell().textContent = format(reading.value) + " дБ";
      const status = NoiseMeasurement.classify(reading.value);
      const badge = document.createElement("span");
      badge.className = "table-status " + status;
      badge.textContent = labels[status];
      row.insertCell().append(badge);
    }
  }
  filters.addEventListener("input", renderCards);
  filters.addEventListener("submit", (event) => event.preventDefault());
  filters.addEventListener("reset", () => queueMicrotask(renderCards));
  async function loadSensors() {
    const message = byId("source-status");
    const button = byId("reload");
    button.disabled = true;
    message.classList.remove("error");
    message.textContent = "Завантаження…";
    try {
      let sensors;
      let source;
      if (offline) {
        sensors = JSON.parse(byId("offline-data").textContent);
        source = "Демонстраційні дані з файлу · без HTTP";
      } else {
        if (configured && !/^https:\/\/[a-z0-9-]+\.mockapi\.io\/api\/v1\/sensors\/?$/i.test(API_URL)) {
          throw new Error("Вкажіть HTTPS-адресу MockAPI зі шляхом /api/v1/sensors.");
        }
        const response = await fetch(API_URL, { method: "GET", cache: "no-store" });
        if (!response.ok) throw new Error("HTTP " + response.status);
        sensors = await response.json();
        source = (configured ? "MockAPI" : "Локальний ресурс") + " · GET " + response.status;
      }
      system = createSystem(sensors);
      updateDistricts();
      render();
      byId("feedback").textContent = "";
      message.textContent = source + (sensors.length ? " · Сенсорів у мережі — " + sensors.length : " · Сенсорів немає");
    } catch (error) {
      console.error("Не вдалося завантажити сенсори", error);
      const reason = error instanceof SyntaxError ? "Некоректний JSON." : error instanceof TypeError && error.message.includes("fetch") ? "Перевірте мережу й адресу." : error.message;
      message.classList.add("error");
      message.textContent = "Не вдалося завантажити сенсори. " + reason + (system.sensors.length ? " Показано попередні дані." : "");
      if (!system.sensors.length) render();
      byId("settings").open = true;
    } finally {
      button.disabled = false;
    }
  }
  districtFilter.addEventListener("change", applyFilters);
  criticalFilter.addEventListener("change", applyFilters);
  byId("endpoint").value = configured || "";
  byId("reload").addEventListener("click", loadSensors);
  loadSensors();
})();
