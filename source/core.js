/* NEVERA — core: utils, icons, data model, simulation engine (DEMO / SIMULATED) */
(function () {
const N = window.N = {};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
N.$ = $; N.$$ = $$;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const gauss = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2);
N.clamp = clamp; N.lerp = lerp;
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
N.rng = mulberry32;
const hash = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
// smooth value noise in [-1,1]
N.noise = (key, t) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(key * 131 + i), hash(key * 131 + i + 1), u) * 2 - 1; };
const i24 = (arr, h) => { h = ((h % 24) + 24) % 24; const i = Math.floor(h), f = h - i; return arr[i] * (1 - f) + arr[(i + 1) % 24] * f; };
N.i24 = i24;

/* ---------- formatters ---------- */
const F = N.F = {
  int: v => Math.round(v).toLocaleString('en-US'),
  dec: (v, d = 1) => (+v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }),
  k: v => { const a = Math.abs(v); return a >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : a >= 1e4 ? (v / 1e3).toFixed(1) + 'k' : F.int(v); },
  usd: v => (v < 0 ? '−' : '') + '$' + F.k(Math.abs(v)),
  usd0: v => (v < 0 ? '−$' : '$') + F.int(Math.abs(v)),
  pct: (v, d = 0) => (v * 100).toFixed(d) + '%',
  mw: kw => (kw / 1000).toFixed(2),
  hm: h => { h = ((h % 24) + 24) % 24; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); },
  hh: h => String(Math.floor(((h % 24) + 24) % 24)).padStart(2, '0') + ':00',
  sign: (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d),
};
N.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- icons (stroke) ---------- */
const P = {
  overview: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  twin: '<path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="m3 7 9 5 9-5M12 12v10"/>',
  visitors: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16.5 14.2c2.6.2 4.4 2 5 4.8"/>',
  hotel: '<path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-5h6v5M8 10h.01M12 10h.01M16 10h.01M8 13.5h.01M12 13.5h.01M16 13.5h.01"/>',
  dining: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v6M5 3v6M17 21V3c-2 1.5-3 4-3 7h3"/>',
  ent: '<circle cx="12" cy="10" r="7"/><path d="M12 3v14M5 10h14M7 5l10 10M17 5 7 15M8 21l4-4 4 4"/>',
  transport: '<rect x="4" y="3" width="16" height="13" rx="3"/><path d="M4 10h16M8 19l-1.5 2M16 19l1.5 2M8 13h.01M16 13h.01"/>',
  energy: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  water: '<path d="M12 2.5c3.5 4.4 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2.5-6.6 6-11z"/>',
  env: '<path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 16-10-1 12-5 16-9 17z"/><path d="M4 21c3-5 6-8 10-10"/>',
  waste: '<path d="M4 6h16M9 6V4h6v2M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
  security: '<path d="M12 2 4 5v6c0 5.2 3.4 9.4 8 11 4.6-1.6 8-5.8 8-11V5z"/><path d="m9 12 2 2 4-4"/>',
  maint: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  finance: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-7"/><path d="M15 7h5v5"/>',
  staff: '<circle cx="12" cy="7" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>',
  events: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8 13h3v3H8z"/>',
  ai: '<rect x="5" y="7" width="14" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9.5 15.5h5M2 12v3M22 12v3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  export: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  car: '<path d="M5 17h14v-5l-2-5H7l-2 5z"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>',
  flame: '<path d="M12 22c4 0 7-2.7 7-7 0-4-3-6-4-9-1 2-2 3-3 3 0-2 0-4-2-7-1 4-5 7-5 13 0 4.3 3 7 7 7z"/>',
  cam: '<rect x="2" y="7" width="14" height="10" rx="2"/><path d="m16 11 6-3v8l-6-3"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 16-10-1 12-5 16-9 17z"/>',
  play: '<path d="m7 4 13 8-13 8z"/>',
  pause: '<path d="M7 4h4v16H7zM14 4h4v16h-4z"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>',
  drop: '<path d="M12 2.5c3.5 4.4 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2.5-6.6 6-11z"/>',
  send: '<path d="m22 2-11 11M22 2 15 22l-4-9-9-4z"/>',
  filter: '<path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3z" transform="translate(0 2)"/><path d="M13 6v2M13 11v2M13 16v2"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  gauge: '<path d="M4 18a9 9 0 1 1 16 0"/><path d="m12 13 4-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  route: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5"/>',
  solar: '<path d="M3 20 6 9h12l3 11z"/><path d="M4.5 14.5h15M9.5 9 8 20M14.5 9l1.5 11M12 2v3M5 4l1.5 1.5M19 4l-1.5 1.5"/>',
  battery: '<rect x="2" y="7" width="18" height="10" rx="2"/><path d="M22 11v2M6 10v4M10 10v4"/>',
  temp: '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',
  recycle: '<path d="M7 19H4.8a1.8 1.8 0 0 1-1.6-2.7L5 13M11 19h8.2a1.8 1.8 0 0 0 1.6-2.7l-1.2-2M14 16l-3 3 3 3M8.3 13.4 5 13l-1 3.3M9.3 4.6a1.8 1.8 0 0 1 3.1-.1L16.8 12M18.4 8.3l-1.6 3.7-3.7-.9"/>',
};
N.icon = (n, cls = '') => `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="ic ${cls}">${P[n] || P.info}</svg>`;

/* ---------- simulation clock ---------- */
const SIM = N.SIM = { speed: 1, ms: Date.now(), lastPerf: performance.now(), paused: false };
const cairoOffset = (() => {
  try {
    const d = new Date(); const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).map(x => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(d.getTime() / 1000) * 1000;
  } catch (e) { return 2 * 3600e3; }
})();
SIM.local = () => new Date(SIM.ms + cairoOffset); // use getUTC* on this
SIM.vms = 0; // visual clock for vehicle animation (kept watchable at any speed)
SIM.vf = () => Math.max(10, Math.min(SIM.speed, 40));
SIM.advance = () => { const now = performance.now(); if (!SIM.paused) { SIM.ms += (now - SIM.lastPerf) * SIM.speed; SIM.vms += (now - SIM.lastPerf) * SIM.vf(); } SIM.lastPerf = now; };
N.vnow = () => SIM.vms + (SIM.paused ? 0 : (performance.now() - SIM.lastPerf) * SIM.vf());
SIM.setHour = h => { const d = SIM.local(); const cur = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600; SIM.ms += (h - cur) * 3600e3; };
SIM.goLive = () => { SIM.ms = Date.now(); SIM.speed = 1; };
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
N.MON = MON; N.DOW = DOW;

/* ---------- static master data ---------- */
const D = N.D = {};
D.zones = [
  { id: 'park', name: 'NEVERA Entertainment Park', short: 'Entertainment Park', cap: 9500, x: -30, z: -16, cat: 'ent' },
  { id: 'hotels', name: 'Luxury Hotels & Resorts', short: 'Hotels & Resorts', cap: 7000, x: 14, z: -31, cat: 'hotel' },
  { id: 'conf', name: 'Conference & Convention Center', short: 'Conference Center', cap: 8000, x: 52, z: -12, cat: 'conf' },
  { id: 'lake', name: 'Central Lake & Fountain Plaza', short: 'Lake Plaza', cap: 5000, x: 12, z: -2, cat: 'ent' },
  { id: 'media', name: 'Media Production City', short: 'Media City', cap: 2500, x: 72, z: 4, cat: 'media' },
  { id: 'retail', name: 'Retail & Dining District', short: 'Retail & Dining', cap: 9000, x: -46, z: 6, cat: 'retail' },
  { id: 'expo', name: 'Exhibition Center', short: 'Exhibition Center', cap: 6000, x: 12, z: 22, cat: 'museum' },
  { id: 'cultural', name: 'Cultural Village & Crafts Souq', short: 'Cultural Village', cap: 2000, x: -18, z: 30, cat: 'ent' },
  { id: 'res', name: 'Residential & VIP Zone', short: 'Residential & VIP', cap: 1800, x: -56, z: 35, cat: 'res' },
  { id: 'sports', name: 'Sports & Leisure Complex', short: 'Sports & Leisure', cap: 7000, x: 62, z: 32, cat: 'sports' },
  { id: 'sl', name: 'Sound & Light Show Area', short: 'Sound & Light', cap: 2500, x: -78, z: -46, cat: 'ent' },
];
D.zoneById = Object.fromEntries(D.zones.map(z => [z.id, z]));
// zone share of day-visitors-inside by hour (weights)
const ZW = {
  park: h => 0.05 + 1.18 * gauss(h, 13.8, 2.9), hotels: h => 0.12 + 0.1 * gauss(h, 13, 4), conf: h => 0.02 + 0.55 * gauss(h, 12.5, 3),
  lake: h => 0.12 + 0.35 * gauss(h, 19.5, 2.2), media: h => 0.01 + 0.16 * gauss(h, 13, 3), retail: h => 0.12 + 0.55 * gauss(h, 19, 3.2),
  expo: h => 0.02 + 0.42 * gauss(h, 12.5, 3.2), cultural: h => 0.02 + 0.14 * gauss(h, 15, 3.5), res: h => 0.06,
  sports: h => 0.03 + 0.36 * gauss(h, 17, 3), sl: h => 0.0 + 0.22 * gauss(h, 19.6, 1.1),
};
N._zoneShare = (zid, h) => ZW[zid](h) / Object.values(ZW).reduce((s, f) => s + f(h), 0);

// managed + external facilities. kw = peak electrical demand (kW)
D.hotels = [
  { id: 'H1', name: 'NEVERA Grand Palace', stars: '5★ Luxury', rooms: 420, adr: 342, occ: .86, x: 2, z: -31, kw: 2400, staff: 610, csat: 4.7, floors: 12 },
  { id: 'H2', name: 'Nile Crown Resort & Spa', stars: '5★ Resort', rooms: 360, adr: 296, occ: .84, x: 22, z: -33, kw: 2000, staff: 520, csat: 4.6, floors: 10 },
  { id: 'H3', name: 'Horizon Pyramids Suites', stars: '5★ Boutique', rooms: 180, adr: 415, occ: .91, x: -10, z: -36, kw: 1000, staff: 260, csat: 4.8, floors: 7 },
  { id: 'H4', name: 'Oasis Garden Hotel', stars: '4★ Premium', rooms: 300, adr: 168, occ: .79, x: 36, z: -25, kw: 1350, staff: 290, csat: 4.3, floors: 8 },
  { id: 'H5', name: 'Lotus Business Hotel', stars: '4★ Business', rooms: 260, adr: 184, occ: .74, x: 70, z: -27, kw: 1200, staff: 250, csat: 4.4, floors: 9 },
  { id: 'H6', name: 'Desert Pearl Villas', stars: 'Luxury Villas', rooms: 60, adr: 980, occ: .70, x: -66, z: 40, kw: 450, staff: 120, csat: 4.9, floors: 2 },
];
D.extHotels = [
  { id: 'X1', name: 'Mena House area hotels', note: 'Existing · historic hotel cluster at the plateau foot', x: -40, z: -55 },
  { id: 'X2', name: 'Pyramids Road hotel cluster', note: 'Existing · mid-scale & 4★ properties', x: -28, z: -50 },
  { id: 'X3', name: 'Pyramids View inns & guesthouses', note: 'Existing · small view properties', x: -62, z: -52 },
];
D.restaurants = [
  { id: 'R01', name: 'Ra Terrace', type: 'Egyptian Fine Dining', zone: 'hotels', x: 6, z: -24, in: 90, out: 60, check: 78, rating: 4.8, kw: 260 },
  { id: 'R02', name: 'Sunset Rooftop', type: 'Grill & Lounge', zone: 'hotels', x: 24, z: -26, in: 60, out: 140, check: 64, rating: 4.7, kw: 220 },
  { id: 'R03', name: 'The Papyrus Lounge', type: 'Tea House & Café', zone: 'hotels', x: -8, z: -27, in: 70, out: 50, check: 21, rating: 4.6, kw: 110 },
  { id: 'R04', name: 'Nile Spice Kitchen', type: 'Egyptian & Levantine', zone: 'retail', x: -52, z: 2, in: 160, out: 80, check: 26, rating: 4.5, kw: 280 },
  { id: 'R05', name: 'Obelisk Grill', type: 'Steakhouse', zone: 'retail', x: -40, z: 10, in: 120, out: 40, check: 52, rating: 4.5, kw: 300 },
  { id: 'R06', name: 'Saffron & Lotus', type: 'Asian Fusion', zone: 'retail', x: -58, z: 10, in: 110, out: 30, check: 38, rating: 4.4, kw: 240 },
  { id: 'R07', name: 'Lakeside Café', type: 'Café & Bakery', zone: 'lake', x: 2, z: 3, in: 80, out: 120, check: 16, rating: 4.6, kw: 120 },
  { id: 'R08', name: 'Oasis Juice & Gelato', type: 'Desserts & Juice', zone: 'lake', x: 22, z: 3, in: 30, out: 90, check: 9, rating: 4.5, kw: 80 },
  { id: 'R09', name: "Pharaoh's Feast Hall", type: 'Banquet & Buffet', zone: 'conf', x: 46, z: -6, in: 600, out: 0, check: 34, rating: 4.3, kw: 420 },
  { id: 'R10', name: 'Funland Food Court', type: 'Family Food Court', zone: 'park', x: -22, z: -8, in: 420, out: 200, check: 14, rating: 4.1, kw: 360 },
  { id: 'R11', name: 'Studio Diner', type: 'Casual American', zone: 'media', x: 64, z: 10, in: 90, out: 30, check: 19, rating: 4.2, kw: 130 },
  { id: 'R12', name: 'Arena Bites', type: 'Sports Bar & Food Hall', zone: 'sports', x: 54, z: 38, in: 260, out: 60, check: 17, rating: 4.2, kw: 210 },
];
D.extRestaurants = [
  { id: 'XR1', name: 'Pyramids Road dining cluster', note: 'Existing · ~40 independent restaurants', x: -26, z: -48 },
  { id: 'XR2', name: 'Mena House area restaurants', note: 'Existing · hotel & heritage dining', x: -44, z: -58 },
];
D.attractions = [
  { id: 'A1', name: 'NEVERA Entertainment Park', zone: 'park', type: 'Amusement Park', cap: 9500, open: [9, 23], price: 45, daily: 9600, kw: 3400, csat: 4.6, x: -30, z: -16 },
  { id: 'A2', name: 'Sound & Light Show', zone: 'sl', type: 'Cultural Show', cap: 2500, open: [18, 22], price: 22, daily: 4000, kw: 520, csat: 4.5, x: -78, z: -46, shows: ['18:30', '19:45', '21:00'] },
  { id: 'A3', name: 'Exhibition Center', zone: 'expo', type: 'Museum & Exhibitions', cap: 6000, open: [9, 21], price: 18, daily: 4200, kw: 1900, csat: 4.7, x: 12, z: 22 },
  { id: 'A4', name: 'Conference & Convention Center', zone: 'conf', type: 'MICE', cap: 8000, open: [7, 23], price: 0, daily: 5200, kw: 2200, csat: 4.5, x: 52, z: -12 },
  { id: 'A5', name: 'Media Production City', zone: 'media', type: 'Studio Tours & Filming', cap: 2500, open: [8, 20], price: 30, daily: 1150, kw: 1700, csat: 4.4, x: 72, z: 4 },
  { id: 'A6', name: 'Sports & Leisure Complex', zone: 'sports', type: 'Sports & Aquatics', cap: 7000, open: [6, 23], price: 20, daily: 2600, kw: 1800, csat: 4.4, x: 62, z: 32 },
  { id: 'A7', name: 'Retail & Dining District', zone: 'retail', type: 'Shopping', cap: 9000, open: [10, 24], price: 0, daily: 14800, kw: 2400, csat: 4.5, x: -46, z: 6 },
  { id: 'A8', name: 'Lake Fountain Show', zone: 'lake', type: 'Water & Light Show', cap: 5000, open: [17, 23], price: 0, daily: 6500, kw: 650, csat: 4.8, x: 12, z: -2, shows: ['18:00', '19:30', '21:30'] },
  { id: 'A9', name: 'Cultural Village & Crafts Souq', zone: 'cultural', type: 'Cultural Experience', cap: 2000, open: [10, 22], price: 12, daily: 1800, kw: 380, csat: 4.6, x: -18, z: 30 },
];
D.heritage = [
  { id: 'E1', name: 'The Pyramids of Giza', note: 'UNESCO World Heritage · external, partner ticketing link', x: -50, z: -70 },
  { id: 'E2', name: 'Grand Egyptian Museum (GEM)', note: 'External · shuttle Heritage Link B', x: -8, z: -62 },
  { id: 'E3', name: 'Saqqara Necropolis', note: 'External · ≈17 km south, coach excursions', x: 40, z: -94 },
];
// other technical facilities
D.tech = [
  { id: 'T1', name: 'NEVERA Solar Field', cat: 'energy', x: -108, z: 26, kw: 0 },
  { id: 'T2', name: 'Battery Energy Storage (BESS)', cat: 'energy', x: -104, z: 52, kw: 0 },
  { id: 'T3', name: 'Smart Operations Center & Data Center', cat: 'tech', x: 38, z: 46, kw: 800 },
  { id: 'T4', name: 'Water Treatment & Recycling Plant', cat: 'utility', x: 84, z: 46, kw: 700 },
  { id: 'T5', name: 'Medical & Emergency Center', cat: 'emergency', x: -10, z: 44, kw: 260 },
  { id: 'T6', name: 'Fire & Rescue Station', cat: 'emergency', x: 84, z: -32, kw: 90 },
  { id: 'T7', name: 'Administration HQ', cat: 'admin', x: 24, z: 44, kw: 450 },
  { id: 'T8', name: 'Waste Transfer & Recycling Center', cat: 'utility', x: 100, z: 28, kw: 160 },
];
D.parking = [
  { id: 'P1', name: 'P1 Giza Gate', cap: 2200, x: -82, z: 10, w: .30 },
  { id: 'P2', name: 'P2 Hadayek Gate', cap: 2600, x: 30, z: 52, w: .30 },
  { id: 'P3', name: 'P3 Conference', cap: 1400, x: 76, z: -18, w: .17 },
  { id: 'P4', name: 'P4 Entertainment Park', cap: 1800, x: -58, z: -26, w: .18 },
  { id: 'P5', name: 'P5 VIP Valet', cap: 300, x: -40, z: 40, w: .05 },
];
D.stations = [
  { id: 'S1', name: 'Giza Gate Station', x: -90, z: -2 }, { id: 'S2', name: 'Hadayek Gate Station', x: 12, z: 50 },
  { id: 'S3', name: 'Central Plaza Station', x: 12, z: -12 }, { id: 'S4', name: 'GEM Link Station', x: -4, z: -46 },
  { id: 'S5', name: 'Sports Arena Station', x: 64, z: 18 }, { id: 'S6', name: 'Retail District Station', x: -46, z: -6 },
];

/* ---------- geometry: roads & routes (plan coords; 1 unit ≈ 20 m) ---------- */
const ellipse = (cx, cz, rx, rz, n = 64, a0 = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [cx + rx * Math.cos(a), cz + rz * Math.sin(a)]; });
D.roads = {
  ring: { name: 'NEVERA Ring Boulevard', pts: ellipse(0, 4, 94, 49, 72), w: 2.6 },
  axis: { name: 'Al Wahat Road — Central Axis', pts: [[-122, -2], [-94, -2], [-60, -2], [-10, -2], [34, -2], [94, -2]], w: 3.2 },
  ns: { name: 'Heritage Boulevard (N–S)', pts: [[12, 64], [12, 53], [12, 20], [12, -12], [12, -44], [-4, -54], [-8, -60]], w: 2.4 },
  hadayek: { name: 'Hadayek Al Ahram Road', pts: [[-125, 58], [-60, 61], [0, 63], [60, 64], [125, 64]], w: 4.2 },
  desert: { name: 'Cairo–Alexandria Desert Road', pts: [[52, -100], [86, -62], [108, -26], [116, 10], [120, 66]], w: 4.6 },
  pyr: { name: 'Pyramids Road link', pts: [[-94, -2], [-100, -24], [-88, -42], [-66, -56], [-40, -62], [-8, -60]], w: 2.4 },
  gem: { name: 'GEM access', pts: [[-8, -60], [20, -66], [52, -70], [86, -62]], w: 2.2 },
};
function polyLen(pts) { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; } return { L, seg }; }
N.along = (pts, t, meta) => { meta = meta || (pts._m || (pts._m = polyLen(pts))); t = ((t % 1) + 1) % 1; let d = t * meta.L; for (let i = 0; i < meta.seg.length; i++) { if (d <= meta.seg[i]) { const f = d / meta.seg[i]; const a = pts[i], b = pts[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0])]; } d -= meta.seg[i]; } const l = pts[pts.length - 1]; return [l[0], l[1], 0]; };
const loop = pts => pts.concat(pts.slice(0, -1).reverse()); // out & back
D.routes = [
  { id: 'A', name: 'Loop A · Ring Shuttle', color: 's1', pts: ellipse(0, 4, 94, 49, 72), minutes: 26 },
  { id: 'B', name: 'Loop B · Heritage Link (GEM · Pyramids)', color: 's4', pts: loop([[12, 50], [12, 20], [12, -12], [12, -44], [-4, -54], [-8, -60], [-40, -62], [-66, -56], [-88, -42], [-100, -24], [-94, -2], [-60, -2], [-10, -2]]), minutes: 48 },
  { id: 'C', name: 'Loop C · Central Axis', color: 's3', pts: loop([[-94, -2], [-60, -2], [-10, -2], [34, -2], [94, -2]]), minutes: 18 },
  { id: 'V', name: 'VIP On-Demand', color: 's5', pts: loop([[-56, 40], [-40, 46], [0, 52], [12, 50], [12, 20], [12, -12], [12, -44], [-4, -54], [-8, -60]]), minutes: 30 },
];
D.fleet = [];
(() => {
  const r = mulberry32(77); let n = 1;
  const add = (type, route, count, prefix, cap) => { for (let i = 0; i < count; i++) D.fleet.push({ id: `${prefix}-${String(n++).padStart(3, '0')}`, type, route, cap, phase: i / count + r() * .03, soc: .35 + r() * .6, driver: DRIVERS[Math.floor(r() * DRIVERS.length)], km: Math.round(28000 + r() * 60000), status: r() < .08 ? 'Charging' : r() < .04 ? 'Maintenance' : 'In service' }); };
  const DRIVERS = ['Ahmed Fathy', 'Mona Saleh', 'Karim Adel', 'Youssef Nabil', 'Sara Hamdy', 'Omar Farouk', 'Hany Mostafa', 'Laila Ibrahim', 'Tarek Samir', 'Nour El-Din', 'Mahmoud Reda', 'Dina Kamal', 'Amr Hassan', 'Rania Fouad', 'Sherif Lotfy', 'Heba Magdy'];
  add('E-Shuttle', 'A', 10, 'ES', 40); add('E-Shuttle', 'C', 6, 'ES', 40); add('Heritage Coach', 'B', 8, 'HC', 52);
  add('VIP EV Limo', 'V', 6, 'VL', 4); add('EV Cart', 'A', 10, 'EC', 6); add('EV Cart', 'C', 8, 'EC', 6);
})();

/* ---------- climatology & profiles ---------- */
const PROF = {
  hotel: [.62, .58, .56, .55, .56, .6, .7, .8, .82, .78, .74, .72, .72, .72, .72, .74, .8, .9, .97, 1, .98, .92, .82, .7],
  restaurant: [.15, .1, .1, .1, .1, .15, .35, .6, .65, .55, .55, .8, .95, .9, .65, .55, .6, .8, .98, 1, .95, .75, .45, .25],
  park: [.08, .06, .06, .06, .06, .08, .15, .35, .7, .9, .95, 1, 1, 1, 1, 1, .98, .95, .95, .9, .85, .6, .2, .1],
  conf: [.15, .15, .15, .15, .15, .2, .4, .75, .95, 1, 1, 1, 1, 1, 1, .95, .85, .7, .55, .45, .35, .25, .2, .15],
  museum: [.18, .18, .18, .18, .18, .2, .3, .6, .9, 1, 1, 1, 1, 1, 1, 1, .95, .9, .85, .8, .75, .4, .2, .18],
  retail: [.25, .15, .12, .12, .12, .12, .15, .25, .4, .75, .9, .95, .95, .95, .95, .95, .97, 1, 1, 1, 1, .95, .85, .55],
  sports: [.15, .1, .1, .1, .1, .2, .55, .7, .75, .7, .65, .65, .65, .7, .75, .85, .95, 1, 1, .95, .85, .7, .4, .2],
  media: [.25, .2, .2, .2, .2, .25, .45, .8, .95, 1, 1, 1, 1, 1, 1, .95, .9, .8, .6, .45, .35, .3, .28, .25],
  res: [.55, .5, .48, .48, .5, .6, .75, .8, .7, .6, .55, .55, .58, .6, .6, .62, .7, .85, .95, 1, .98, .9, .78, .65],
  lighting: [1, 1, 1, 1, 1, .85, .25, 0, 0, 0, 0, 0, 0, 0, 0, 0, .15, .8, 1, 1, 1, 1, 1, 1],
  admin: [.25, .25, .25, .25, .25, .3, .45, .8, .95, 1, 1, 1, 1, 1, 1, .95, .8, .55, .4, .32, .28, .26, .25, .25],
  ev: [.2, .25, .3, .3, .25, .2, .25, .45, .6, .55, .5, .5, .55, .6, .6, .65, .7, .75, .7, .6, .5, .4, .3, .25],
  dc: Array(24).fill(.92),
  utility: [.55, .5, .5, .55, .75, .9, .95, .85, .75, .7, .7, .72, .75, .75, .72, .7, .72, .78, .85, .95, 1, .9, .7, .6],
  show: [.05, .05, .05, .05, .05, .05, .05, .05, .05, .05, .05, .08, .08, .08, .08, .1, .2, .5, 1, 1, 1, .95, .3, .08],
};
// Energy load groups (peak kW) — drives Energy, Finance, AI
D.loadGroups = [
  { id: 'hotels', name: 'Hotels & resorts', prof: 'hotel', kw: D.hotels.reduce((s, h) => s + h.kw, 0), vis: .25 },
  { id: 'rest', name: 'Restaurants', prof: 'restaurant', kw: Math.round(D.restaurants.reduce((s, r) => s + r.kw, 0) * .75), vis: .5 },
  { id: 'ent', name: 'Entertainment facilities', prof: 'park', kw: Math.round((3400 + 1800 + 1700 + 520 + 380 + 650) * .72), vis: .6 },
  { id: 'conf', name: 'Conference center', prof: 'conf', kw: 1650, vis: .4 },
  { id: 'museum', name: 'Museums & exhibitions', prof: 'museum', kw: 1450, vis: .4, anomaly: 1.17 },
  { id: 'retail', name: 'Retail district', prof: 'retail', kw: 1800, vis: .5 },
  { id: 'res', name: 'Residential & VIP', prof: 'res', kw: 1150, vis: 0 },
  { id: 'light', name: 'Outdoor lighting', prof: 'lighting', kw: 950, vis: 0 },
  { id: 'admin', name: 'Administrative buildings', prof: 'admin', kw: 450, vis: 0 },
  { id: 'ev', name: 'Transportation & EV charging', prof: 'ev', kw: 1100, vis: .3 },
  { id: 'dc', name: 'Data center & technical', prof: 'dc', kw: 800, vis: 0 },
  { id: 'util', name: 'Water & utilities', prof: 'utility', kw: 760, vis: .2 },
];
D.solar = { field: 24000, roof: 4000, get total() { return this.field + this.roof; } }; // kWp
D.bess = { mwh: 30, mw: 10 };
D.tariff = { peak: 0.135, off: 0.085, peakHours: [17, 22] }; // USD/kWh (DEMO)
D.waterTariff = 0.62; // USD/m3 potable (DEMO)
D.seasonVis = [1.06, 1.04, 1.10, 1.02, .88, .78, .82, .80, .90, 1.02, 1.12, 1.08]; // Jan..Dec
D.seasonEnergy = [.9, .92, .98, 1.05, 1.18, 1.32, 1.34, 1.25, 1.08, .96, .93, .92];

const weather = h => {
  const T = 18 + 6 * Math.cos(2 * Math.PI * (h - 14.5) / 24) + N.noise(3, h * 2) * .4;
  const RH = 54 - 14 * Math.cos(2 * Math.PI * (h - 14.5) / 24) + N.noise(4, h) * 2;
  const wind = 12 + 5 * gauss(h, 15, 4) + N.noise(5, h * 3) * 2;
  const sunrise = 6.33, sunset = 16.97;
  const day = h > sunrise && h < sunset;
  const uv = day ? Math.max(0, 4.6 * Math.sin(Math.PI * (h - sunrise) / (sunset - sunrise))) : 0;
  const pm10 = 78 + 26 * gauss(h, 15, 3) + 18 * gauss(h, 8, 1.5) + N.noise(6, h * 2) * 6;
  const pm25 = pm10 * .42;
  const aqi = Math.round(pm25 <= 35.4 ? 51 + (pm25 - 12.1) / (35.4 - 12.1) * 49 : 101 + (pm25 - 35.5) / 20 * 49);
  return { T, RH, wind, windDir: 'NNW', uv, pm10, pm25, aqi, sunrise, sunset, day, cond: day ? (uv > 2 ? 'Sunny · light haze' : 'Clear') : 'Clear night', vis: 9 - pm10 / 60 };
};
N.weather = weather;

/* ---------- day model (precomputed at 5-min resolution) ---------- */
const STEP = 1 / 12, NS = 24 * 12 + 1;
const dayCache = {};
function dayKey(d) { return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }
function buildDay(key, dow, month) {
  const seed = [...key].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7);
  const r = mulberry32(seed);
  const weekend = dow === 5 || dow === 6;
  const VDAY = Math.round(43500 * D.seasonVis[month] * (weekend ? 1.12 : 1) * (0.97 + r() * 0.06) / 10) * 10;
  const arr = h => (h < 6 || h > 23.3) ? 0 : 0.55 * gauss(h, 10.2, 1.6) + 0.30 * gauss(h, 16.6, 1.5) + 0.15 * gauss(h, 19.3, 1.0);
  const dep = h => (h < 8) ? 0 : 0.30 * gauss(h, 14.6, 1.7) + 0.25 * gauss(h, 18.6, 1.4) + 0.45 * gauss(h, 22.0, 1.0);
  let sa = 0, sd = 0; const A = [], Dp = [];
  for (let i = 0; i < NS; i++) { const h = i * STEP; sa += arr(h); sd += dep(h); A.push(sa); Dp.push(sd); }
  const nA = VDAY / sa, nD = VDAY / sd;
  const inside = [], cumA = [], cumD = [];
  for (let i = 0; i < NS; i++) { const a = A[i] * nA; let d = Dp[i] * nD; d = Math.min(d, a * 0.995); cumA.push(a); cumD.push(d); inside.push(a - d); }
  const occRooms = D.hotels.reduce((s, h) => s + h.rooms * h.occ, 0);
  const guests = Math.round(occRooms * 1.85);
  const peakInside = Math.max(...inside);
  // energy
  const load = [], solar = [], batt = [], soc = [], grid = [], byGroup = [];
  let SOC = 0.42 * D.bess.mwh * 1000; // kWh
  const cloud = 0.9 + r() * 0.06;
  for (let i = 0; i < NS; i++) {
    const h = i * STEP; const w = weather(h); const visR = inside[i] / peakInside;
    const tf = 1 + 0.018 * Math.max(0, w.T - 21) + 0.01 * Math.max(0, 15 - w.T);
    const g = D.loadGroups.map(G => { let v = G.kw * i24(PROF[G.prof], h) * (1 - G.vis * 0.35 + G.vis * 0.35 * (0.4 + 0.6 * visR) / 0.7) * tf; if (G.anomaly && h > 8 && h < 21.5) v *= G.anomaly; return v; });
    const L = g.reduce((a, b) => a + b, 0);
    const sp = (h > w.sunrise && h < w.sunset) ? D.solar.total * Math.pow(Math.sin(Math.PI * (h - w.sunrise) / (w.sunset - w.sunrise)), 1.25) * 0.84 * cloud : 0;
    let b = 0; // + discharge, - charge (kW)
    const cap = D.bess.mwh * 1000;
    if (sp > L) b = -Math.min(D.bess.mw * 1000, sp - L, (cap - SOC) / STEP);       // store solar surplus
    else if (h >= 1 && h < 5 && SOC < 0.5 * cap) b = -3000;                     // off-peak grid charging
    else if (h >= 16.8 && h < 22.5 && SOC > 0.12 * cap) b = Math.min(D.bess.mw * 1000 * 0.78, L * 0.3);  // evening peak shaving
    SOC = clamp(SOC - b * STEP * (b < 0 ? 0.94 : 1), 0, cap);
    load.push(L); solar.push(sp); batt.push(b); soc.push(SOC / cap); grid.push(Math.max(0, L - sp - b)); byGroup.push(g);
  }
  // water (m3/h)
  const water = [], waterSplit = [];
  for (let i = 0; i < NS; i++) {
    const h = i * STEP; const vis = inside[i];
    const hotel = guests * 0.62 / 24 * (0.4 + 1.5 * gauss(h, 7.5, 1.4) + 1.2 * gauss(h, 19.5, 2)) * 1.0;
    const rest = 380 / 24 * i24(PROF.restaurant, h) * 2.0;
    const irrig = 2050 / 3.4 * (gauss(h, 5.5, .7) + gauss(h, 20.8, .6)) / 1.25;
    const lake = 680 / 24;
    const ent = vis * 0.0055 + 12;
    const other = vis * 0.0032 + 9;
    const res = 520 / 24 * i24(PROF.res, h) * 1.35;
    const leak = 3.4; // hidden: Residential W-RES-07
    waterSplit.push([hotel, rest, irrig, lake, ent, other, res + leak]);
    water.push(hotel + rest + irrig + lake + ent + other + res + leak);
  }
  const integ = arr => { const c = [0]; for (let i = 1; i < NS; i++) c.push(c[i - 1] + (arr[i] + arr[i - 1]) / 2 * STEP); return c; };
  const day = { key, dow, month, VDAY, inside, cumA, cumD, guests, occRooms, peakInside, load, solar, batt, soc, grid, byGroup, water, waterSplit, weekend };
  day.cLoad = integ(load); day.cSolar = integ(solar); day.cGrid = integ(grid); day.cWater = integ(water);
  day.cGridCost = integ(grid.map((g, i) => { const h = i * STEP; return g * (h >= D.tariff.peakHours[0] && h < D.tariff.peakHours[1] ? D.tariff.peak : D.tariff.off); }));
  day.cBattOut = integ(batt.map(b => Math.max(0, b)));
  return day;
}
N.getDay = (d = SIM.local()) => { const k = dayKey(d); if (!dayCache[k]) dayCache[k] = buildDay(k, d.getUTCDay(), d.getUTCMonth()); return dayCache[k]; };
N.dayOffset = n => { const d = SIM.local(); d.setUTCDate(d.getUTCDate() + n); return N.getDay(d); };
const at = (arr, h) => { const x = clamp(h / STEP, 0, NS - 1); const i = Math.floor(x), f = x - i; return i >= NS - 1 ? arr[NS - 1] : arr[i] * (1 - f) + arr[i + 1] * f; };
N.at = at;

/* ---------- revenue model ---------- */
const accr = (day, h) => day.cumA.length ? at(day.cumA, h) / day.VDAY : 0;
D.sectors = [
  { id: 'hotel', name: 'Hotels', color: 's1' }, { id: 'rest', name: 'Restaurants', color: 's2' }, { id: 'ticket', name: 'Ticketing', color: 's3' },
  { id: 'ent', name: 'Entertainment', color: 's4' }, { id: 'retail', name: 'Retail', color: 's5' }, { id: 'events', name: 'Events & Conference', color: 's6' }, { id: 'transport', name: 'Transportation', color: 's1' },
];
function dailyRevenue(day) {
  const vf = day.VDAY / 46000;
  const hotel = D.hotels.reduce((s, h) => s + h.rooms * h.occ * h.adr, 0);
  const rest = D.restaurants.reduce((s, r) => s + restCovers(r, day) * r.check, 0);
  const ticket = D.attractions.reduce((s, a) => s + a.daily * vf * a.price, 0);
  return { hotel, rest, ticket, ent: 168000 * vf, retail: 395000 * vf, events: 186000, transport: 41500 * vf };
}
function restCovers(r, day) { const seats = r.in + r.out; const turns = r.check > 50 ? 1.5 : r.check > 25 ? 2.4 : 4.2; return Math.round(seats * turns * (day.VDAY / 46000) * (0.92 + hash(seats) * 0.12)); }
N.restCovers = restCovers;
N.dailyRevenue = dailyRevenue;

/* ---------- snapshot (everything "now") ---------- */
let S = null;
N.snapshot = () => {
  SIM.advance();
  const loc = SIM.local(); const day = N.getDay(loc);
  const h = loc.getUTCHours() + loc.getUTCMinutes() / 60 + loc.getUTCSeconds() / 3600;
  const t = SIM.ms / 1000; // seconds, for noise
  const nz = (k, amp) => 1 + N.noise(k, t / 40) * amp;
  const w = weather(h);
  const dayInside = at(day.inside, h) * nz(1, .012);
  const inside = dayInside + day.guests;
  const totalToday = at(day.cumA, h);
  // zones
  const wsum = Object.values(ZW).reduce((s, f) => s + f(h), 0);
  const zones = D.zones.map((z, i) => {
    let c = dayInside * ZW[z.id](h) / wsum; if (z.id === 'hotels') c += day.guests * (0.55 + 0.25 * gauss(h, 20, 5)); if (z.id === 'res') c += 420;
    c *= nz(10 + i, .03); const occ = c / z.cap;
    return { ...z, count: Math.round(c), occ, status: occ >= .95 ? 'crit' : occ >= .85 ? 'warn' : 'ok' };
  });
  // energy
  const load = at(day.load, h) * nz(20, .015), solar = at(day.solar, h) * nz(21, .03), batt = at(day.batt, h), soc = at(day.soc, h);
  const grid = Math.max(0, load - solar - batt);
  const groups = D.loadGroups.map((G, i) => ({ ...G, now: day.byGroup[Math.min(NS - 1, Math.round(h / STEP))][i] * nz(30 + i, .02) }));
  const eToday = at(day.cLoad, h), eSolarToday = at(day.cSolar, h), eGridToday = at(day.cGrid, h), gridCost = at(day.cGridCost, h);
  // water
  const waterFlow = at(day.water, h) * nz(40, .02), waterToday = at(day.cWater, h);
  // revenue accrued
  const rev = dailyRevenue(day); const af = accr(day, h);
  const hourFrac = h / 24;
  const revNow = { hotel: rev.hotel * hourFrac, rest: rev.rest * (i24cum(PROF.restaurant, h)), ticket: rev.ticket * af, ent: rev.ent * af, retail: rev.retail * i24cum(PROF.retail, h), events: rev.events * i24cum(PROF.conf, h), transport: rev.transport * af };
  const revTotal = Object.values(revNow).reduce((a, b) => a + b, 0), revDay = Object.values(rev).reduce((a, b) => a + b, 0);
  // hotels
  const hotelRooms = D.hotels.reduce((s, x) => s + x.rooms, 0), occRooms = day.occRooms;
  // restaurants live occupancy
  const restOcc = i24(PROF.restaurant, h) * (0.82 + 0.1 * (dayInside / day.peakInside));
  // parking
  const parkFill = clamp(0.08 + 0.92 * dayInside / day.peakInside * 0.93, 0, 1);
  const parking = D.parking.map((p, i) => { const o = clamp(parkFill * (p.id === 'P5' ? .7 : p.id === 'P4' ? 1.06 * (0.6 + 0.6 * gauss(h, 15, 3.5)) : p.id === 'P3' ? (0.5 + 0.6 * gauss(h, 12.5, 3)) : 1) * nz(50 + i, .03), 0, .99); return { ...p, occ: o, used: Math.round(p.cap * o) }; });
  // waste
  const wasteToday = 46.5 * (day.VDAY / 46000) * i24cum(PROF.restaurant, h);
  // sustainability score (0-100)
  const renewShare = eToday > 0 ? eSolarToday / eToday : 0;
  const renewProj = day.cSolar[NS - 1] / day.cLoad[NS - 1];
  const sScore = Math.round(clamp(35 + renewProj * 55 + 0.34 * 30 + 0.61 * 20 - Math.max(0, w.aqi - 100) * 0.1, 0, 100));
  S = { renewProj, loc, h, day, w, inside, dayInside, totalToday, zones, load, solar, batt, soc, grid, groups, eToday, eSolarToday, eGridToday, gridCost, waterFlow, waterToday, rev, revNow, revTotal, revDay, hotelRooms, occRooms, hotelOcc: occRooms / hotelRooms, restOcc, parking, wasteToday, renewShare, sScore, t };
  S.entActivity = (zones.find(z => z.id === 'park').count + zones.find(z => z.id === 'sl').count + zones.find(z => z.id === 'sports').count + zones.find(z => z.id === 'lake').count) / (12000 + 2500 + 7000 + 5000);
  S.capacityDaily = 65000;
  S.chargersBusy = Math.round(64 * clamp(i24(PROF.ev, h) * 0.78 * nz(60, .05), 0, 1));
  S.staffOnDuty = Math.round(6850 * (h >= 6 && h < 14 ? .43 : h >= 14 && h < 22 ? .39 : .16) * 0.955);
  return S;
};
function i24cum(arr, h) { let s = 0, tot = 0; for (let i = 0; i < 24; i++) { tot += arr[i]; if (i + 1 <= h) s += arr[i]; else if (i < h) s += arr[i] * (h - i); } return s / tot; }
N.i24cum = i24cum;
N.S = () => S || N.snapshot();

/* ---------- monthly history (12 months to current) ---------- */
N.months = (() => {
  let cache = null, ck = '';
  return () => {
    const loc = SIM.local(); const key = loc.getUTCFullYear() + '-' + loc.getUTCMonth(); if (cache && ck === key) return cache;
    const r = mulberry32(1234); const out = [];
    const base = N.getDay(); const revBase = dailyRevenue(base); const revDayBase = Object.values(revBase).reduce((a, b) => a + b, 0) * (43500 * D.seasonVis[base.month] / base.VDAY) / D.seasonVis[base.month];
    for (let k = 11; k >= 0; k--) {
      const d = new Date(Date.UTC(loc.getUTCFullYear(), loc.getUTCMonth() - k, 1)); const m = d.getUTCMonth(); const days = new Date(Date.UTC(d.getUTCFullYear(), m + 1, 0)).getUTCDate();
      const sv = D.seasonVis[m], se = D.seasonEnergy[m], g = k === 0 ? 1 : 1 - k * 0.006 + (r() - .5) * 0.03;
      const visitors = Math.round(43500 * sv * days * g);
      const revenue = revDayBase * sv * days * g;
      const share = { hotel: .165 + (1 - sv) * .05, rest: .135, ticket: .29 - (1 - sv) * .04, ent: .07, retail: .165, events: .078 + (1 - sv) * .02, transport: .017 };
      const ss = Object.values(share).reduce((a, b) => a + b, 0); for (const kk in share) share[kk] = revenue * share[kk] / ss;
      const seNow = D.seasonEnergy[base.month]; const sf = m >= 3 && m <= 8 ? 1.22 : m >= 10 || m <= 1 ? 1 : 1.1;
      const energyMWh = base.cLoad[NS - 1] / 1000 * se / seNow * days * (0.98 + r() * .03); const solarMWh = base.cSolar[NS - 1] / 1000 * sf * days * (0.96 + r() * .05);
      const gridMWh = base.cGrid[NS - 1] / 1000 / base.cLoad[NS - 1] * 1000 * energyMWh - (solarMWh - base.cSolar[NS - 1] / 1000 * days) * .97;
      const energyCost = gridMWh * 1000 * 0.104 + 182000; // grid + O&M
      const waterM3 = 8550 * (1 + (se - 1) * .55) * days;
      const exp = { staff: 9.6e6 * (0.98 + r() * .03), cogs: revenue * .162, energy: energyCost, water: waterM3 * 0.48 + 41000, maint: 2.55e6 * (0.92 + r() * .16), marketing: revenue * .088, ops: 7.9e6 * (0.97 + r() * .06), admin: 3.15e6, events: share.events * .42 };
      const opex = Object.values(exp).reduce((a, b) => a + b, 0);
      const plan = { revenue: revenue * (0.97 + r() * .05), opex: opex * (0.96 + r() * .05), energy: energyCost * (0.95 + r() * .04) };
      out.push({ label: MON[m] + (k === 0 ? '*' : ''), m, y: d.getUTCFullYear(), days, visitors, revenue, share, energyMWh, solarMWh, gridMWh, energyCost, waterM3, exp, opex, capex: 6.4e6 * (0.8 + r() * .5), da: 8.4e6, interest: 3.1e6, plan, hotelOcc: clamp(.66 + sv * .17 + (r() - .5) * .03, 0, .97), csat: 4.45 + sv * .12 + (r() - .5) * .08 });
    }
    out.forEach(o => { o.ebitda = o.revenue - o.opex; o.ebt = o.ebitda - o.da - o.interest; o.net = o.ebt * (o.ebt > 0 ? 0.775 : 1); });
    cache = out; ck = key; return out;
  };
})();
// last-N-days visitors (for 7D / 30D ranges)
N.daysBack = n => { const out = []; for (let i = n - 1; i >= 0; i--) { const d = N.dayOffset(-i); const dd = new Date(Date.UTC(+d.key.slice(0, 4), +d.key.slice(5, 7) - 1, +d.key.slice(8))); out.push({ day: d, label: i === 0 ? 'Today' : (dd.getUTCDate() + ' ' + MON[dd.getUTCMonth()]), dow: DOW[d.dow].slice(0, 3) }); } return out; };

/* ---------- event bus ---------- */
const subs = {};
N.on = (e, f) => { (subs[e] = subs[e] || []).push(f); return () => { subs[e] = subs[e].filter(x => x !== f); }; };
N.emit = (e, d) => (subs[e] || []).slice().forEach(f => { try { f(d); } catch (err) { console.error(err); } });

/* ---------- app state ---------- */
N.state = { range: 'today', zone: 'all', theme: 'dark', autoTheme: false, motion: true, view: 'overview' };
})();
