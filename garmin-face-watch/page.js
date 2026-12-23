// Controls of the page. The faces themselves are in faces.js, generated from the watch code.
(() => {
"use strict";
const { World, Palettes, Astro, faces, create } = Watch;
const $ = id => document.getElementById(id);

const FACES = [
  ["cygnus", "Cygnus", "The dark matter wind across the local sky"], ["real-sky", "Real Sky", "A window south, with the real sun and moon"],
  ["phantom", "Phantom", "Two gratings, light where their slots line up"], ["fold", "The Fold", "The minutes cover the dial and invert it"],
  ["one-hand", "One Hand", "One hand, one turn in 24 hours"], ["origin", "Origin", "Solar ring and two hands, where it all started"],
  ["pure", "Pure", "Thin solar ring, twelve ticks, two hands"], ["curve", "Curve", "The height of the sun through the day"],
  ["type", "Type", "Hours over minutes, very large"], ["orbits", "Orbits", "Three dots instead of hands"],
  ["arch", "Arch", "The sun crosses an arch"], ["sector", "Sector", "A sector dial from the 1930s"],
  ["ruler", "Ruler", "The hours slide under a fixed mark"], ["eclipse", "Eclipse", "A disc uncovered from sunrise to sunset"],
  ["dots", "Dots", "One dot per half hour"], ["ridges", "Ridges", "The sun behind two mountain ranges"],
  ["tree-rings", "Tree Rings", "One ring per hour"], ["spiral", "Spiral", "The day in two turns"],
  ["words", "Words", "The time in words"], ["wandering", "Wandering Hour", "The hour travels along the minutes"]
].map(([id, name, text]) => ({ id, name, text }));
const ONE_FIELD = ["sector", "spiral", "tree-rings"], NO_ACCENT = ["fold", "real-sky", "words"]; // as in tools/generate.py

const PLACES = [
  ["San Francisco", 37.77, -122.42, "America/Los_Angeles"], ["New York", 40.71, -74.01, "America/New_York"], ["Quito", -0.18, -78.47, "America/Guayaquil"],
  ["Paris", 48.86, 2.35, "Europe/Paris"], ["Tromsø", 69.65, 18.96, "Europe/Oslo"], ["Tokyo", 35.68, 139.69, "Asia/Tokyo"], ["Sydney", -33.87, 151.21, "Australia/Sydney"]
];

// Garmin's data types: number, name, short name on the dial, sample value in Garmin's units.
const DATA = {
  "Watch and day": [[1, "Battery"], [17, "Notifications", "NOTIF", 3], [12, "Next event", "EVENT", "10:30"], [13, "Sunrise", "SUNRISE"], [14, "Sunset", "SUNSET"], [15, "Altitude", "ALT", 214], [16, "Pressure", "BARO", 101325]],
  "Health": [[18, "Heart rate", "HR", 62], [2, "Steps", "STEPS", 7345], [23, "Body battery", "BODY BATT", 71], [22, "Stress", "STRESS", 24], [3, "Calories", "CALS", 1640], [4, "Floors climbed", "FLOORS", 9], [5, "Intensity minutes", "INT MIN", 150], [42, "Sleep score", "SLEEP", 81], [21, "Recovery time", "RECOVERY", 1500], [35, "Pulse ox", "SPO2", 97], [36, "Respiration rate", "RESP", 14]],
  "Weather": [[38, "Temperature"], [8, "Conditions", "WEATHER"], [39, "High and low", "HI/LO", "H 16 / L 8"], [9, "Forecast, 1 day", "+1 DAY", "partly"], [10, "Forecast, 2 days", "+2 DAYS", "rain"], [11, "Forecast, 3 days", "+3 DAYS", "clear"]],
  "Training": [[26, "Training status", "STATUS", "Productive"], [24, "VO2 max, run", "VO2 RUN", 50], [25, "VO2 max, bike", "VO2 BIKE", 52], [19, "Weekly run distance", "RUN", 32000], [20, "Weekly bike distance", "BIKE", 118000], [41, "Last golf round", "GOLF", "85(+13)"]],
  "Race predictions": [[27, "5 km", "5K", 1510], [28, "10 km", "10K", 3140], [29, "Half marathon", "HALF", 6960], [30, "Marathon", "MARATHON", 14520], [31, "5 km pace", "5K", 3.31], [32, "10 km pace", "10K", 3.18], [33, "Half marathon pace", "HALF", 3.03], [34, "Marathon pace", "MARATHON", 2.9]]
};
const SKIES = { clear: ["Clear", "CLEAR"], partly: ["Partly cloudy", "PARTLY_CLOUDY"], cloudy: ["Cloudy", "CLOUDY"], rain: ["Rain", "RAIN"], snow: ["Snow", "SNOW"], fog: ["Fog", "FOG"] };
const condition = sky => Watch.Weather["CONDITION_" + SKIES[sky][1]];
const STYLES = ["As designed", "Olive", "Night", "Anthracite", "Fir", "Burgundy", "Ivory"];
const ACCENTS = ["Orange", "Red", "Pink", "Purple", "Blue", "Turquoise", "Green", "Yellow"];

const DEFAULTS = {
  moved: false, place: "0", screen: "on", style: "0", accent: "-1", spoken: "0", left: "1", right: "38", format: "0",
  sky: "clear", clock: "24", units: "metric", language: "eng"
};
const state = { face: 0, local: 0, ...DEFAULTS }; // moved: the time is no longer "now"

// ---------------------------------------------------------------- the simulated watch

const samples = {};
for (const [type, , short, value] of Object.values(DATA).flat()) {
  World.labels[type] = short;
  samples[type] = value in SKIES ? condition(value) : value;
}

// Hours ahead of UTC in a time zone.
function zoneOffset(zone, utc) {
  const part = {};
  new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
    .formatToParts(utc).forEach(p => { part[p.type] = +p.value; });
  return (Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute) - Math.floor(utc / 60000) * 60000) / 3600000;
}
const zones = new Map(); // the offset of an hour never changes, and asking for it is slow
function offsetAt(zone, local) {
  const key = zone + Math.floor(local / 3600000);
  if (!zones.has(key)) {
    const guess = zoneOffset(zone, local);
    zones.set(key, zoneOffset(zone, local - guess * 3600000));
  }
  return zones.get(key);
}

function setWorld() {
  const [, lat, lon, zone] = PLACES[state.place], year = new Date(state.local).getUTCFullYear();
  const now = offsetAt(zone, state.local), standard = Math.min(offsetAt(zone, Date.UTC(year, 0, 1)), offsetAt(zone, Date.UTC(year, 6, 1)));
  const midnight = Math.floor(state.local / 86400000) * 86400 - now * 3600;
  const sun = Astro.sunTimes(midnight, lat, lon), seconds = h => ((h % 24 + 24) % 24) * 3600;
  Object.assign(World, {
    local: state.local, place: [lat, lon], offset: standard, dst: now - standard, condition: condition(state.sky),
    temperature: state.sky === "snow" ? -2 : 14, language: state.language, is24: state.clock === "24", statute: state.units === "statute",
    fields: [+state.left, +state.right], data: 0xFFFFFF - state.format * 0x222222,
    value: { ...samples, 8: condition(state.sky), 13: seconds(sun[1]), 14: seconds(sun[2]) }
  });
}

// One watch per canvas.
function makeWatch(canvas, id) {
  const face = create(faces[id]);
  return {
    face,
    draw() {
      const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 3));
      if (!size) return;
      if (canvas.width !== size) {
        canvas.width = canvas.height = size;
        face._picture = null;
      }
      World.scale = size / World.size;
      const words = id === "words"; // its styles are languages and its accent colors are styles
      World.style = words ? +state.spoken : +state.style;
      World.accent = words ? (+state.style ? Palettes.styled(+state.style).dayArea : null) : (+state.accent < 0 ? null : Palettes.ACCENTS[state.accent][0]);
      face.forget();
      state.screen === "on" ? face.onExitSleep() : face.onEnterSleep();
      face.onUpdate(new Watch.Dc(canvas));
    }
  };
}

// ---------------------------------------------------------------- controls

const hex = c => "#" + c.toString(16).padStart(6, "0");
const options = (id, list) => { $(id).innerHTML = list.map(([v, n]) => `<option value="${v}">${n}</option>`).join(""); };
const chips = (id, list) => {
  $(id).innerHTML = list.map(([v, n, icon = "", hidden]) =>
    `<label${hidden ? ` title="${n}"` : ""}><input type="radio" name="${id}" value="${v}"${hidden ? ` aria-label="${n}"` : ""}><span>${icon}${hidden ? "" : n}</span></label>`).join("");
};
chips("screen", [["on", "Active"], ["low", "Always-on"]]);
chips("style", STYLES.map((n, i) => { const c = i && Palettes.styled(i); return [i, n, c ? `<i style="background:${hex(c.accent)};border-color:${hex(c.bg)}"></i>` : ""]; }));
chips("accent", [[-1, "From the colors"], ...ACCENTS.map((n, i) => [i, n, `<i style="background:${hex(Palettes.ACCENTS[i][0])}"></i>`, true])]);
options("spoken", [[0, "Same as the watch"], [11, "English"], [12, "Français"], [13, "Español"], [14, "Italiano"]]);
options("place", PLACES.map((p, i) => [i, p[0]]));
options("sky", Object.entries(SKIES).map(([k, v]) => [k, v[0]]));
options("clock", [["24", "24 hours"], ["12", "12 hours"]]);
options("units", [["metric", "Metric"], ["statute", "Imperial"]]);
options("language", [["eng", "English"], ["fre", "Français"]]);
for (const id of ["left", "right"]) {
  $(id).innerHTML = Object.entries(DATA).map(([group, list]) => `<optgroup label="${group}">${list.map(([v, n]) => `<option value="${v}">${n}</option>`).join("")}</optgroup>`).join("");
}
$("faces").innerHTML = FACES.map((f, i) => `<button type="button" data-face="${i}"><canvas aria-hidden="true"></canvas>${f.name}</button>`).join("");

// ---------------------------------------------------------------- the address: #cygnus?time=21:30&date=2026-06-21&place=paris

const slug = s => s.toLowerCase().replace("ø", "o").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const named = list => list.map(([v, n]) => [String(v), slug(n)]);
const data = named(Object.values(DATA).flat());
// Name in the address, setting, then its values and their names. Links are kept by others: never rename one.
const PARAMS = [
  ["place", "place", named(PLACES.map((p, i) => [i, p[0]]))], ["screen", "screen", [["on", "active"], ["low", "always-on"]]],
  ["colors", "style", named(STYLES.map((n, i) => [i, n]))], ["accent", "accent", named(ACCENTS.map((n, i) => [i, n]))],
  ["left", "left", data], ["right", "right", data], ["format", "format", [["0", "day"], ["1", "weekday"], ["2", "month"], ["3", "full"]]],
  ["weather", "sky", Object.keys(SKIES).map(k => [k, k])], ["clock", "clock", [["24", "24"], ["12", "12"]]],
  ["units", "units", [["metric", "metric"], ["statute", "imperial"]]], ["language", "language", [["eng", "en"], ["fre", "fr"]]],
  ["words", "spoken", [["11", "en"], ["12", "fr"], ["13", "es"], ["14", "it"]]]
];

function address() {
  const parts = [];
  if (state.moved) {
    const [date, time] = new Date(state.local).toISOString().split("T");
    parts.push("time=" + time.slice(0, 5), "date=" + date);
  }
  for (const [name, key, values] of PARAMS) {
    const found = state[key] !== DEFAULTS[key] && values.find(v => v[0] === state[key]);
    if (found) parts.push(`${name}=${found[1]}`);
  }
  return "#" + FACES[state.face].id + (parts.length ? "?" + parts.join("&") : "");
}

// Written once the settings rest: browsers refuse too many changes in a row.
let writing = 0;
function remember() {
  clearTimeout(writing);
  writing = setTimeout(() => { if (!playing) history.replaceState(null, "", address()); }, 300);
}

// Reads the address. What is missing or wrong takes its default.
function open() {
  play(false);
  const [face, query] = location.hash.slice(1).split("?"), given = new URLSearchParams(query);
  Object.assign(state, DEFAULTS);
  for (const [name, key, values] of PARAMS) {
    const found = values.find(v => v[1] === given.get(name));
    if (found) state[key] = found[0];
  }
  setNow();
  const today = new Date(state.local).toISOString(), date = given.get("date") || today.slice(0, 10), time = given.get("time") || today.slice(11, 16);
  const local = /^\d{4}-\d\d-\d\d$/.test(date) && /^\d\d:\d\d$/.test(time) ? Date.parse(`${date}T${time}Z`) : NaN;
  if ((given.has("date") || given.has("time")) && !isNaN(local)) {
    state.local = local;
    state.moved = true;
  }
  nameFormats();
  for (const id of ["screen", "style", "accent"]) document.querySelector(`#${id} [value="${state[id]}"]`).checked = true;
  for (const id of ["spoken", "left", "right", "place", "sky", "clock", "units", "language"]) $(id).value = state[id];
  choose(Math.max(0, FACES.findIndex(f => f.id === face)));
}

const small = [...document.querySelectorAll("#faces button")].map((button, i) => ({ button, seen: false, watch: makeWatch(button.firstChild, FACES[i].id) }));
let big = null, bigCanvas = $("dial");

const two = n => String(n).padStart(2, "0");
const longDate = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });
const newYear = local => Date.UTC(new Date(local).getUTCFullYear(), 0, 1);

function show() {
  const d = new Date(state.local), year = d.getUTCFullYear(), minutes = d.getUTCHours() * 60 + d.getUTCMinutes();
  $("time").value = minutes;
  $("date").max = (Date.UTC(year + 1, 0, 1) - newYear(state.local)) / 86400000;
  $("date").value = Math.floor((state.local - newYear(state.local)) / 86400000) + 1;
  const clock = state.clock === "24" ? `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}` : `${(d.getUTCHours() + 11) % 12 + 1}:${two(d.getUTCMinutes())} ${d.getUTCHours() < 12 ? "am" : "pm"}`;
  $("time-text").textContent = clock;
  $("date-text").textContent = longDate.format(d);
  $("time").setAttribute("aria-valuetext", clock);
  $("date").setAttribute("aria-valuetext", longDate.format(d));
  bigCanvas.setAttribute("aria-label", `${FACES[state.face].name} at ${clock}`);
  setWorld();
  big.draw();
  small.forEach(s => { s.late = true; });
  drawSmall();
}

// The small dials share the time left in each frame, so that the sliders stay smooth.
let drawing = 0, turn = 0;
function drawSmall() {
  cancelAnimationFrame(drawing);
  const start = performance.now();
  for (let i = 0; i < small.length; i++) {
    const s = small[turn];
    if (s.seen && s.late) {
      if (performance.now() - start > 6) { drawing = requestAnimationFrame(drawSmall); return; }
      s.watch.draw();
      s.late = false;
    }
    turn = (turn + 1) % small.length;
  }
}

let waiting = false;
function refresh() {
  if (waiting) return;
  waiting = true;
  remember();
  requestAnimationFrame(() => { waiting = false; show(); });
}

function choose(i) {
  state.face = (i + FACES.length) % FACES.length;
  const f = FACES[state.face];
  big = makeWatch(bigCanvas, f.id);
  $("name").textContent = f.name;
  $("text").textContent = f.text + ".";
  $("left-box").hidden = ONE_FIELD.includes(f.id);
  $("accent-box").hidden = NO_ACCENT.includes(f.id);
  $("spoken-box").hidden = f.id !== "words";
  small.forEach((s, k) => s.button.setAttribute("aria-pressed", k === state.face));
  refresh();
}

function setNow() {
  const utc = Math.floor(Date.now() / 60000) * 60000;
  state.local = utc + zoneOffset(PLACES[state.place][3], utc) * 3600000;
}

let playing = 0;
function play(on) {
  cancelAnimationFrame(playing);
  playing = 0;
  $("play").textContent = on ? "Pause" : "Play the day";
  remember();
  if (!on) return;
  state.moved = true;
  let last = performance.now(), exact = state.local;
  const step = t => {
    exact += (t - last) * 3600; // a day in 24 seconds
    last = t;
    state.local = Math.floor(exact / 60000) * 60000;
    show();
    playing = requestAnimationFrame(step);
  };
  playing = requestAnimationFrame(step);
}

$("options").addEventListener("change", e => { state[e.target.name || e.target.id] = e.target.value; if (e.target.id === "language") nameFormats(); if (e.target.id === "place" && !state.moved) setNow(); refresh(); });
$("options").addEventListener("submit", e => e.preventDefault());
$("time").addEventListener("input", e => { play(false); state.moved = true; state.local = Math.floor(state.local / 86400000) * 86400000 + e.target.value * 60000; refresh(); });
$("date").addEventListener("input", e => { play(false); state.moved = true; state.local = newYear(state.local) + (e.target.value - 1) * 86400000 + state.local % 86400000; refresh(); });
$("play").addEventListener("click", () => play(!playing));
$("now").addEventListener("click", () => { play(false); state.moved = false; setNow(); refresh(); });
$("prev").addEventListener("click", () => choose(state.face - 1));
$("next").addEventListener("click", () => choose(state.face + 1));
$("faces").addEventListener("click", e => {
  const button = e.target.closest("button");
  if (button) { choose(+button.dataset.face); $("stage").scrollIntoView(); }
});
addEventListener("hashchange", open);

// The field under the finger, found by the code of the watch.
bigCanvas.addEventListener("click", e => {
  if (state.screen !== "on") return;
  const box = bigCanvas.getBoundingClientRect(), k = World.size / box.width;
  const field = big.face.fieldAt([(e.clientX - box.left) * k, (e.clientY - box.top) * k]);
  if (field) $(field === big.face.field(1) ? "left" : field === big.face.field(2) ? "right" : "format").focus();
});

function nameFormats() {
  options("format", (state.language === "fre" ? ["22", "mar. 22", "22 déc.", "mar. 22 déc."] : ["22", "Tue 22", "22 Dec", "Tue 22 Dec"]).map((n, i) => [i, n]));
  $("format").value = state.format;
}

const watcher = new IntersectionObserver(list => {
  list.forEach(({ target, isIntersecting }) => { small.find(s => s.button === target).seen = isIntersecting; });
  refresh();
}, { rootMargin: "100px" });
small.forEach(s => watcher.observe(s.button));
addEventListener("resize", refresh);

open();
})();
