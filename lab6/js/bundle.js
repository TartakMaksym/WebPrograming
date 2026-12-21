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
    title.textContent = sensor.id;
    const badge = document.createElement("span");
    badge.textContent = status;
    header.append(title, badge);
    const district2 = createRow("pin", sensor.district + " район");
    const location = createRow("building", sensor.location);
    const level = createRow("sound", "Рівень шуму:");
    const value = document.createElement("strong");
    value.textContent = sensor.noiseLevel.toLocaleString("uk-UA") + " дБ";
    level.append(value);
    card.append(header, district2, location, level);
    return card;
  }
  function initActiveSensors(sensors) {
    const sensorList = document.querySelector(".sensor-list");
    const districtFilter = document.querySelector("#district-filter");
    const criticalFilter = document.querySelector("#critical-filter");
    for (const district2 of new Set(sensors.map((sensor) => sensor.district))) {
      const option = document.createElement("option");
      option.value = district2;
      option.textContent = district2;
      districtFilter.append(option);
    }
    function renderSensors(sensorArray) {
      sensorList.replaceChildren();
      sensorArray.forEach((sensor) => sensorList.append(createSensorCard(sensor)));
    }
    function applyFilters() {
      const selectedDistrict = districtFilter.value;
      const criticalOnly = criticalFilter.checked;
      const filteredSensors = sensors.filter((sensor) => {
        const matchesDistrict = selectedDistrict === "all" || sensor.district === selectedDistrict;
        const matchesStatus = !criticalOnly || sensor.getStatus() === "critical";
        return matchesDistrict && matchesStatus;
      });
      renderSensors(filteredSensors);
    }
    districtFilter.addEventListener("change", applyFilters);
    criticalFilter.addEventListener("change", applyFilters);
    return applyFilters;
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
    constructor(id, district2, location, noiseLevel) {
      if (![id, district2, location].every((item) => typeof item === "string" && item.trim())) {
        throw new TypeError("Вкажіть ID, район і адресу");
      }
      this.id = id.trim();
      this.district = district2.trim();
      this.location = location.trim();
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

  // js/models/MobileNoiseSensor.js
  var MobileNoiseSensor = class extends NoiseSensor {
    constructor(id, district2, location, noiseLevel, batteryLevel) {
      super(id, district2, location, noiseLevel);
      if (!Number.isFinite(batteryLevel) || batteryLevel < 0 || batteryLevel > 100) {
        throw new RangeError("Заряд має бути в межах 0–100 %");
      }
      this.batteryLevel = batteryLevel;
    }
    needsCharging() {
      return this.batteryLevel <= 20;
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
  var sensorsData = [
    { id: "NS-01", district: "Галицький", location: "просп. Свободи, 14", noiseLevel: 52 },
    { id: "NS-02", district: "Франківський", location: "вул. Наукова, 8", noiseLevel: 68 },
    { id: "NS-03", district: "Шевченківський", location: "просп. Чорновола, 21", noiseLevel: 83, batteryLevel: 18 },
    { id: "NS-04", district: "Сихівський", location: "вул. Зелена, 102", noiseLevel: 49 },
    { id: "NS-05", district: "Личаківський", location: "вул. Пасічна, 30", noiseLevel: 71 },
    { id: "NS-06", district: "Залізничний", location: "вул. Городоцька, 155", noiseLevel: 86 }
  ];
  function createSystem() {
    const system2 = new MonitoringSystem();
    const sensors = sensorsData.map(
      ({ id, district: district2, location, noiseLevel, batteryLevel }) => batteryLevel === void 0 ? new NoiseSensor(id, district2, location, noiseLevel) : new MobileNoiseSensor(id, district2, location, noiseLevel, batteryLevel)
    );
    sensors.forEach((sensor) => system2.addSensor(sensor));
    return system2;
  }

  // js/app.js
  var system = createSystem();
  var refreshActiveSensors = initActiveSensors(system.sensors);
  var byId = (id) => document.getElementById(id);
  var district = byId("district");
  var filters = byId("filters");
  var labels = { normal: "Норма", warning: "Увага", critical: "Критично" };
  var format = (value) => value.toLocaleString("uk-UA", { maximumFractionDigits: 2 });
  for (const name of new Set(system.sensors.map((sensor) => sensor.district))) {
    district.add(new Option(name, name));
  }
  function renderSensorCard(sensor) {
    const status = sensor.getStatus();
    const card = document.createElement("article");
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
      card.querySelector("small").textContent = `Мобільний · заряд ${sensor.batteryLevel}%` + (sensor.needsCharging() ? " · підзарядіть" : "");
    }
    card.querySelector("form").addEventListener("submit", (event) => {
      event.preventDefault();
      sensor.updateNoiseLevel(card.querySelector("input").valueAsNumber);
      render();
      byId("feedback").textContent = `${sensor.id} · ${format(sensor.noiseLevel)} дБ · ${labels[sensor.getStatus()]}`;
      byId(sensor.id)?.querySelector("input").focus({ preventScroll: true });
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
    refreshActiveSensors();
    const critical = system.getCriticalSensors();
    byId("total").textContent = system.sensors.length;
    byId("average").textContent = format(system.getAverageNoiseLevel()) + " дБ";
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
      row.insertCell().textContent = sensor.id + " · " + sensor.location;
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
  render();
})();
