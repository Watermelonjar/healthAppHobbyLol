const STORAGE_KEY = "pulsepair-v1";
const today = "2026-06-02";
const ABSORPTION_MINUTES = 30;
const CAFFEINE_HALF_LIFE_HOURS = 6;

const demoState = {
  supplements: [
    { id: 1, date: "2026-06-01", name: "Vitamin D3", amount: "2000", unit: "IU", time: "08:15", note: "With breakfast" },
    { id: 2, date: "2026-06-01", name: "Creatine", amount: "5", unit: "g", time: "09:00", note: "" },
    { id: 3, date: "2026-06-01", name: "Magnesium glycinate", amount: "200", unit: "mg", time: "21:30", note: "Before bed" },
    { id: 4, date: "2026-05-31", name: "Vitamin D3", amount: "2000", unit: "IU", time: "08:10", note: "" },
    { id: 5, date: "2026-05-31", name: "Creatine", amount: "5", unit: "g", time: "09:00", note: "" },
    { id: 6, date: "2026-05-30", name: "Magnesium glycinate", amount: "200", unit: "mg", time: "21:45", note: "" },
    { id: 7, date: "2026-05-29", name: "Vitamin D3", amount: "2000", unit: "IU", time: "08:20", note: "" },
    { id: 8, date: "2026-05-29", name: "Creatine", amount: "5", unit: "g", time: "09:10", note: "" },
    { id: 9, date: "2026-05-28", name: "Magnesium glycinate", amount: "200", unit: "mg", time: "22:00", note: "" },
    { id: 10, date: "2026-05-27", name: "Vitamin D3", amount: "2000", unit: "IU", time: "08:00", note: "" },
    { id: 11, date: "2026-05-26", name: "Creatine", amount: "5", unit: "g", time: "09:05", note: "" },
  ],
  caffeine: [
    { id: 101, date: "2026-06-02", product: "Cold brew", mg: "180", unit: "mg", time: "08:20" },
    { id: 102, date: "2026-06-02", product: "Green tea", mg: "45", unit: "mg", time: "13:10" },
    { id: 103, date: "2026-06-01", product: "Espresso", mg: "75", unit: "mg", time: "16:30" },
  ],
  stats: [
    { date: "2026-05-26", sleep: 7.1, rhr: 64, steps: 8420, readiness: 72, active: 54 },
    { date: "2026-05-27", sleep: 7.4, rhr: 63, steps: 10142, readiness: 75, active: 61 },
    { date: "2026-05-28", sleep: 7.8, rhr: 61, steps: 9350, readiness: 80, active: 48 },
    { date: "2026-05-29", sleep: 7.6, rhr: 62, steps: 11204, readiness: 78, active: 72 },
    { date: "2026-05-30", sleep: 8.1, rhr: 59, steps: 7634, readiness: 84, active: 43 },
    { date: "2026-05-31", sleep: 7.3, rhr: 61, steps: 9872, readiness: 79, active: 65 },
    { date: "2026-06-01", sleep: 7.9, rhr: 58, steps: 6821, readiness: 82, active: 37 },
    { date: "2026-06-02", sleep: 7.5, rhr: 60, steps: 7432, readiness: 79, active: 42 },
  ],
};

let state = loadState();
let activeDate = today;

const els = {
  activeDate: document.querySelector("#active-date"),
  dayLabel: document.querySelector("#day-label"),
  title: document.querySelector("#page-title"),
  stack: document.querySelector("#today-stack"),
  stackTitle: document.querySelector("#stack-title"),
  metrics: document.querySelector("#metrics-grid"),
  chart: document.querySelector("#trend-chart"),
  insights: document.querySelector("#insight-grid"),
  journal: document.querySelector("#journal-list"),
  caffeineGraph: document.querySelector("#caffeine-graph"),
  caffeineLog: document.querySelector("#caffeine-log"),
  caffeineForm: document.querySelector("#caffeine-form"),
  caffeineModal: document.querySelector("#caffeine-modal"),
  modal: document.querySelector("#supplement-modal"),
  form: document.querySelector("#supplement-form"),
};

function loadState() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (!saved) return structuredClone(demoState);
  return {
    ...structuredClone(demoState),
    ...saved,
    supplements: saved.supplements || structuredClone(demoState.supplements),
    caffeine: saved.caffeine || structuredClone(demoState.caffeine),
    stats: saved.stats || structuredClone(demoState.stats),
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function prettyDate(date, options = {}) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(new Date(`${date}T12:00:00Z`));
}

function statFor(date) {
  return state.stats.find((stat) => stat.date === date) || state.stats.at(-1);
}

function renderToday() {
  const stat = statFor(activeDate);
  const items = state.supplements.filter((item) => item.date === activeDate);
  els.activeDate.value = activeDate;
  els.dayLabel.textContent = prettyDate(activeDate, { weekday: "long", month: "long", day: "numeric" });
  document.querySelector("#readiness-score").textContent = stat.readiness;
  els.stackTitle.textContent = `${items.length} supplement${items.length === 1 ? "" : "s"}`;
  els.stack.innerHTML = items.length
    ? items.map((item) => stackItem(item)).join("")
    : `<p class="empty-state">Nothing logged yet. Add today's first supplement to start your journal.</p>`;

  const metrics = [
    ["☾", formatSleep(stat.sleep), "Sleep duration", "+18m vs avg"],
    ["♥", `${stat.rhr} bpm`, "Resting heart rate", "-3 bpm vs avg"],
    ["↟", stat.steps.toLocaleString(), "Steps", `${Math.round(stat.steps / 100)}% of 10k`],
    ["⚡", `${stat.active} min`, "Active zone minutes", "Daily movement"],
  ];
  els.metrics.innerHTML = metrics.map(([icon, value, label, change]) => `
    <article class="metric-card">
      <div class="metric-top"><span class="metric-icon">${icon}</span><span class="metric-change">${change}</span></div>
      <strong>${value}</strong><span>${label}</span>
    </article>
  `).join("");
}

function stackItem(item, includeDelete = true) {
  return `<div class="stack-item">
    <span class="supplement-badge">${item.name.charAt(0).toUpperCase()}</span>
    <div><strong>${item.name}</strong><small>${item.amount} ${item.unit} · ${formatTime(item.time)}${item.note ? ` · ${item.note}` : ""}</small></div>
    ${includeDelete ? `<button class="delete-button" data-delete="${item.id}" aria-label="Delete ${item.name}">×</button>` : ""}
  </div>`;
}

function formatSleep(hours) {
  const whole = Math.floor(hours);
  return `${whole}h ${Math.round((hours - whole) * 60)}m`;
}

function formatTime(time) {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(`2026-01-01T${time}:00`));
}

function renderChart() {
  const stats = state.stats.slice(-7);
  const avgSleep = stats.reduce((sum, stat) => sum + stat.sleep, 0) / stats.length;
  const avgRhr = stats.reduce((sum, stat) => sum + stat.rhr, 0) / stats.length;
  document.querySelector("#weekly-sleep").textContent = formatSleep(avgSleep);
  document.querySelector("#weekly-rhr").textContent = `${Math.round(avgRhr)} bpm`;
  els.chart.innerHTML = stats.map((stat) => `
    <div class="chart-day">
      <div class="bar-area">
        <div class="bar sleep" title="${formatSleep(stat.sleep)} sleep" style="height:${stat.sleep * 12}px"></div>
        <div class="bar heart" title="${stat.rhr} bpm resting HR" style="height:${(stat.rhr - 40) * 4}px"></div>
      </div>
      <span>${prettyDate(stat.date, { weekday: "short" })}</span>
    </div>
  `).join("");
}

function average(items, key) {
  return items.length ? items.reduce((sum, item) => sum + item[key], 0) / items.length : 0;
}

function renderInsights() {
  const names = [...new Set(state.supplements.map((item) => item.name))];
  els.insights.innerHTML = names.length ? names.map((name) => {
    const takenDates = new Set(state.supplements.filter((item) => item.name === name).map((item) => item.date));
    const taken = state.stats.filter((stat) => takenDates.has(stat.date));
    const skipped = state.stats.filter((stat) => !takenDates.has(stat.date));
    const sample = state.supplements.find((item) => item.name === name);
    const sleepDelta = average(taken, "sleep") - average(skipped, "sleep");
    const rhrDelta = average(taken, "rhr") - average(skipped, "rhr");
    const readinessDelta = average(taken, "readiness") - average(skipped, "readiness");
    return `<article class="insight-card">
      <div class="insight-title"><span class="supplement-badge">${name.charAt(0)}</span><div><h3>${name}</h3><span class="journal-date">${sample.amount} ${sample.unit} · ${taken.length} tracked days</span></div></div>
      <p class="eyebrow">Taken days vs other days</p>
      ${comparison("Sleep duration", `${signed(sleepDelta * 60)} min`, sleepDelta)}
      ${comparison("Resting heart rate", `${signed(rhrDelta)} bpm`, -rhrDelta)}
      ${comparison("Readiness score", signed(readinessDelta), readinessDelta)}
    </article>`;
  }).join("") : `<p class="empty-state">Log supplements to begin spotting patterns.</p>`;
}

function comparison(label, value, sentiment) {
  const css = sentiment >= 0 ? "positive" : "negative";
  return `<div class="comparison-row"><span>${label}</span><span>Difference</span><strong class="${css}">${value}</strong></div>`;
}

function signed(value) {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? "+" : ""}${rounded}`;
}

function renderJournal() {
  const grouped = [...state.supplements]
    .sort((a, b) => b.date.localeCompare(a.date))
    .reduce((days, item) => {
      (days[item.date] ||= []).push(item);
      return days;
    }, {});
  els.journal.innerHTML = Object.keys(grouped).length ? Object.entries(grouped).map(([date, items]) => `
    <article class="journal-day">
      <h3>${prettyDate(date, { weekday: "long", month: "long", day: "numeric" })}</h3>
      ${items.map((item) => stackItem(item)).join("")}
    </article>
  `).join("") : `<p class="empty-state">Your journal is empty. Log a supplement to get started.</p>`;
}

function minutesFromTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function dateToMinutes(date) {
  return new Date(`${date}T00:00:00Z`).getTime() / 60000;
}

function caffeineAbsorbed(entry, targetDate, targetMinute) {
  const elapsedMinutes = dateToMinutes(targetDate) + targetMinute - dateToMinutes(entry.date) - minutesFromTime(entry.time);
  const dose = Number(entry.mg) || 0;
  if (elapsedMinutes <= 0) return 0;
  if (elapsedMinutes < ABSORPTION_MINUTES) return dose * (elapsedMinutes / ABSORPTION_MINUTES);
  const decayHours = (elapsedMinutes - ABSORPTION_MINUTES) / 60;
  return dose * Math.pow(0.5, decayHours / CAFFEINE_HALF_LIFE_HOURS);
}

function totalCaffeineAt(targetDate, targetMinute) {
  return state.caffeine.reduce((total, entry) => total + caffeineAbsorbed(entry, targetDate, targetMinute), 0);
}

function currentMinuteFor(date) {
  if (date !== today) return 22 * 60;
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function renderCaffeine() {
  const entries = state.caffeine
    .filter((entry) => entry.date === activeDate)
    .sort((a, b) => a.time.localeCompare(b.time));
  const graphPoints = Array.from({ length: 49 }, (_, index) => {
    const minute = index * 30;
    return { minute, value: totalCaffeineAt(activeDate, minute) };
  });
  const maxValue = Math.max(100, ...graphPoints.map((point) => point.value));
  const points = graphPoints.map((point, index) => {
    const x = (index / (graphPoints.length - 1)) * 100;
    const y = 100 - (point.value / maxValue) * 86;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");
  const nowValue = totalCaffeineAt(activeDate, currentMinuteFor(activeDate));
  const totalLogged = entries.reduce((sum, entry) => sum + (Number(entry.mg) || 0), 0);
  const peak = Math.max(...graphPoints.map((point) => point.value));

  document.querySelector("#caffeine-now").textContent = `${Math.round(nowValue)} mg`;
  document.querySelector("#caffeine-total").textContent = `${Math.round(totalLogged)} mg`;
  document.querySelector("#caffeine-peak").textContent = `${Math.round(peak)} mg`;
  document.querySelector("#caffeine-log-title").textContent = `${entries.length} product${entries.length === 1 ? "" : "s"}`;
  els.caffeineGraph.innerHTML = `
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Estimated caffeine curve">
      <defs>
        <linearGradient id="caffeine-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="#f0b35e" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#f0b35e" stop-opacity="0.04" />
        </linearGradient>
      </defs>
      <polyline class="grid-line" points="0,25 100,25"></polyline>
      <polyline class="grid-line" points="0,55 100,55"></polyline>
      <polygon class="caffeine-fill" points="0,100 ${points} 100,100"></polygon>
      <polyline class="caffeine-line" points="${points}"></polyline>
    </svg>`;
  els.caffeineLog.innerHTML = entries.length
    ? entries.map((entry) => caffeineItem(entry)).join("")
    : `<p class="empty-state">No caffeine logged for this day yet.</p>`;
}

function caffeineItem(entry) {
  return `<div class="stack-item">
    <span class="supplement-badge caffeine-badge">C</span>
    <div><strong>${entry.product}</strong><small>${entry.mg} ${entry.unit} · ${formatTime(entry.time)}</small></div>
    <button class="delete-button" data-caffeine-delete="${entry.id}" aria-label="Delete ${entry.product}">×</button>
  </div>`;
}

function renderAll() {
  renderToday();
  renderChart();
  renderInsights();
  renderCaffeine();
  renderJournal();
}

function openModal() {
  els.form.elements.date.value = activeDate;
  els.modal.showModal();
  setTimeout(() => els.form.elements.name.focus(), 0);
}

function openCaffeineModal() {
  els.caffeineForm.elements.date.value = activeDate;
  els.caffeineModal.showModal();
  setTimeout(() => els.caffeineForm.elements.product.focus(), 0);
}

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item, .view").forEach((element) => element.classList.remove("active"));
    button.classList.add("active");
    document.querySelector(`#${button.dataset.view}-view`).classList.add("active");
    const titles = {
      today: "Good morning, Nicholas",
      analysis: "Your supplement insights",
      caffeine: "Your caffeine curve",
      journal: "Your daily journal",
    };
    els.title.textContent = titles[button.dataset.view];
  });
});

document.querySelectorAll("#open-log-modal, #quick-add").forEach((button) => button.addEventListener("click", openModal));
document.querySelector("#open-caffeine-modal").addEventListener("click", openCaffeineModal);
els.activeDate.addEventListener("change", (event) => {
  activeDate = event.target.value;
  renderToday();
  renderCaffeine();
});
els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(els.form));
  state.supplements.push({ id: Date.now(), ...data });
  saveState();
  els.form.reset();
  els.modal.close();
  renderAll();
});
els.caffeineForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(els.caffeineForm));
  state.caffeine.push({ id: Date.now(), ...data, unit: "mg" });
  saveState();
  els.caffeineForm.reset();
  els.caffeineModal.close();
  renderAll();
});
document.addEventListener("click", (event) => {
  const id = Number(event.target.dataset.delete);
  const caffeineId = Number(event.target.dataset.caffeineDelete);
  if (id) {
    state.supplements = state.supplements.filter((item) => item.id !== id);
    saveState();
    renderAll();
  }
  if (caffeineId) {
    state.caffeine = state.caffeine.filter((item) => item.id !== caffeineId);
    saveState();
    renderAll();
  }
});
document.querySelector("#reset-demo").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  state = structuredClone(demoState);
  activeDate = today;
  renderAll();
});

renderAll();
