/* NEVERA — CCTV Security & Surveillance: interactive masterplan → district → camera → live feed.
   All feeds are SIMULATED from still frames; real IP streams can be attached per camera (MP4/WebM/MJPEG URL). */
(function () {
const V = N.views, F = N.F, I = N.icon, UI = N.ui;
const W0 = 1672, H0 = 941;
const CC = N.cctv = { cams: [], events: [], mode: 'sim', streams: {}, zoneId: null, camId: null, wall: false, ctx: [], filters: { zone: 'all', status: 'all', q: '' }, page: 0, motionToday: 0 };
try { CC.streams = JSON.parse(localStorage.getItem('nevera-cctv-streams') || '{}'); CC.mode = localStorage.getItem('nevera-cctv-mode') || 'sim'; } catch (e) { }

/* ---------------- zones (image px of the CCTV masterplan) ---------------- */
const ZONES = [
  { id: 'park', no: 1, code: 'ENT', name: 'Entertainment Park', color: '#E15BFF', occ: 'park', badge: [640, 340], poly: [[250, 343], [290, 300], [370, 262], [470, 228], [590, 203], [700, 186], [778, 178], [800, 200], [825, 255], [850, 300], [838, 330], [760, 352], [690, 368], [600, 372], [480, 362], [360, 352], [280, 350]] },
  { id: 'hotels', no: 2, code: 'HTL', name: 'Luxury Hotels & Resorts', color: '#FFC24A', occ: 'hotels', badge: [995, 270], poly: [[780, 177], [900, 174], [1020, 176], [1140, 190], [1110, 240], [1075, 290], [1040, 320], [990, 333], [900, 333], [855, 310], [830, 262], [805, 205]] },
  { id: 'conf', no: 3, code: 'CNV', name: 'Conference & Convention Center', color: '#4CB8FF', occ: 'conf', badge: [1255, 316], poly: [[1143, 192], [1230, 203], [1310, 232], [1385, 270], [1425, 312], [1380, 335], [1300, 358], [1215, 375], [1130, 375], [1080, 350], [1062, 318], [1095, 265]] },
  { id: 'media', no: 4, code: 'MED', name: 'Media Production City', color: '#34E0B5', occ: 'media', badge: [1420, 448], poly: [[1167, 388], [1250, 368], [1340, 345], [1427, 313], [1500, 375], [1567, 453], [1610, 570], [1520, 565], [1420, 545], [1320, 515], [1230, 497], [1180, 490], [1163, 440]] },
  { id: 'retail', no: 5, code: 'RTL', name: 'Retail & Dining District', color: '#FF9F43', occ: 'retail', badge: [478, 458], poly: [[265, 385], [300, 377], [500, 372], [690, 380], [722, 405], [733, 440], [728, 480], [700, 512], [650, 522], [560, 510], [450, 492], [350, 470], [285, 450], [262, 420]] },
  { id: 'expo', no: 6, code: 'EXH', name: 'Exhibition Center', color: '#A78BFF', occ: 'expo', badge: [900, 566], poly: [[665, 520], [705, 488], [760, 465], [860, 462], [980, 468], [1100, 478], [1150, 500], [1150, 560], [1120, 600], [1050, 625], [940, 628], [820, 605], [720, 575], [672, 550]] },
  { id: 'res', no: 7, code: 'RES', name: 'Residential & VIP Zone', color: '#C8F04E', occ: 'res', badge: [365, 598], poly: [[70, 495], [110, 468], [160, 460], [300, 488], [450, 518], [630, 555], [780, 585], [900, 615], [905, 640], [880, 690], [800, 705], [650, 690], [450, 650], [250, 610], [120, 578], [70, 545]] },
  { id: 'sports', no: 8, code: 'SPT', name: 'Sports & Leisure Complex', color: '#4BE383', occ: 'sports', badge: [1415, 668], poly: [[1173, 500], [1230, 494], [1330, 512], [1430, 548], [1530, 572], [1610, 583], [1607, 700], [1580, 760], [1530, 790], [1380, 798], [1220, 793], [1193, 700], [1127, 627], [1150, 560]] },
  { id: 'lake', no: 9, code: 'LAG', name: 'Central Lagoon', color: '#5FE6F2', occ: 'lake', badge: [940, 418], label: true, poly: [[742, 378], [840, 350], [960, 343], [1060, 350], [1115, 378], [1140, 420], [1120, 456], [1040, 468], [930, 466], [820, 458], [752, 440], [735, 410]] },
  { id: 'gates', no: 10, code: 'GTE', name: 'Main Gates & Perimeter Roads', color: '#6FA8FF', occ: null, badge: [1004, 672], label: true, poly: [[830, 750], [870, 665], [930, 636], [1030, 640], [1130, 648], [1180, 690], [1200, 790], [1060, 800], [930, 798], [860, 782]] },
];
const RING = [[212, 330], [330, 252], [500, 203], [700, 170], [851, 152], [1000, 152], [1150, 170], [1300, 212], [1383, 243], [1480, 300], [1560, 385], [1620, 480], [1645, 600], [1625, 720], [1553, 803], [1400, 822], [1200, 815], [950, 790], [780, 768], [600, 745], [400, 712], [220, 672], [90, 632], [47, 615], [38, 540], [85, 452], [145, 385], [212, 330]];
CC.ZONES = ZONES; const ZB = Object.fromEntries(ZONES.map(z => [z.id, z]));

/* ---------------- cameras ---------------- */
const NAMES = {
  park: ['Main gate turnstiles', 'Sky Wheel queue', 'Roller coaster platform', 'Carousel plaza', 'Food & vendor street', 'Family zone', 'Arcade hall entrance', 'Lakeside promenade', 'Ride maintenance yard', 'Show stage', 'First-aid point', 'Ticket office', 'Exit plaza', 'Splash zone', 'P4 parking entry', 'Service road'],
  hotels: ['Grand Palace porte-cochère', 'Grand Palace lobby', 'Pool deck', 'Fountain terrace', 'Walkways & bridges', 'Ra Terrace restaurant', 'Sunset Rooftop', 'Nile Crown arrival', 'Spa entrance', 'Service yard', 'Staff entrance', 'Guest parking', 'Garden promenade', 'Horizon Suites entrance'],
  conf: ['Main forecourt', 'Flag plaza', 'Arrival drop-off', 'Coach bay', 'Interior mall atrium', 'Hall A doors', 'Registration hall', 'Escalator core', 'VIP entrance', 'P3 car park', 'Loading dock', 'Service corridor'],
  media: ['Studio 1 entrance', 'Studio 2 backlot', 'Outdoor set — street', 'Studio A', 'Broadcast truck bay', 'Main gate barrier', 'Crew parking', 'Equipment yard', 'Satellite uplink', 'Production offices', 'Set construction shop', 'Back gate'],
  retail: ['Central promenade', 'South Plaza', 'Fountain court', 'The Gallery arcade', 'Bistro terrace', 'Coffee corner', 'Fashion arcade', 'Escalator ES-04', 'Food hall', 'Upper deck', 'Loading bay', 'Taxi rank', 'P1 parking link', 'Night market lane'],
  expo: ['Main façade & forecourt', 'Grand Hall 1', 'Grand Hall 2', 'Foyer', 'Taxi & coach drop-off', 'Exhibitor loading dock', 'VIP lounge', 'Registration', 'East plaza', 'Service road', 'Visitor parking', 'Roof plant (critical)'],
  res: ['VIP gate barrier', 'Gatehouse', 'Main boulevard', 'Fountain roundabout', "Children's park", 'Villa street A', 'Villa street B', 'Villa street C', 'Desert Pearl Villas entry', 'Clubhouse', 'Perimeter fence — north', 'Perimeter fence — south', 'Pool garden', 'P5 valet parking', 'Service lane', 'Jogging track'],
  sports: ['Stadium bowl', 'North concourse A', 'North concourse B', 'North concourse C', 'Pitch-side', 'Arena aerial', 'Training pitches', 'Tennis & padel courts', 'Aquatic center', 'Sports parking', 'Fan zone', 'Ticket gates', "Athletes' entrance", 'Broadcast compound', 'Courts promenade', 'Stadium roof ring'],
};
const FEEDS = { park: ['f04', 'f05', 'f06'], hotels: ['f09', 'f10', 'f11'], conf: ['f12c', 'f13'], media: ['f14', 'f15'], retail: ['f16', 'f17'], expo: ['f18', 'f19'], res: ['f20', 'f21'], sports: ['f12s', 'fstad', 'farena'] };
const FEEDMAP = {
  sports: { 'Stadium bowl': ['fbowl', .5, .5, 1], 'North concourse A': ['fbowl', .85, .55, 1.6], 'North concourse B': ['fbowl', .2, .6, 1.5], 'North concourse C': ['farena', .5, .75, 1.6], 'Pitch-side': ['fstad', .5, .5, 1], 'Arena aerial': ['farena', .5, .5, 1], 'Training pitches': ['f12s', .62, .45, 1.5], 'Tennis & padel courts': ['fcourts', .5, .5, 1], 'Aquatic center': ['f12s', .85, .45, 1.7], 'Sports parking': ['fcourts', .8, .3, 1.8], 'Fan zone': ['fbowl', .55, .58, 1.8], 'Ticket gates': ['fcourts', .5, .86, 1.8], "Athletes' entrance": ['fstad', .3, .4, 1.6], 'Broadcast compound': ['f12s', .3, .5, 1.5], 'Courts promenade': ['fcourts', .32, .55, 1.6], 'Stadium roof ring': ['fbowl', .5, .22, 1.4] },
  lake: { 'Fountain island': ['flag1', .5, .45, 1.15], 'North promenade': ['flag1', .5, .5, 1], 'South promenade': ['flag2', .3, .62, 1.4], 'Boardwalk bridge': ['flag2', .76, .66, 1.5], 'Fountain show control': ['flag1', .5, .42, 1.8], 'Lakeside Café terrace': ['flag2', .5, .5, 1], 'Boat dock': ['flag1', .63, .74, 1.6] },
  gates: { 'North Gate ANPR': ['fanpr', .5, .5, 1], 'East Gate ANPR': ['fanpr', .36, .56, 1.4], 'West Gate ANPR': ['fgate', .5, .5, 1], 'South West Gate ANPR': ['fanpr', .72, .45, 1.5], 'Main Entrance plaza': ['fmain', .5, .5, 1], 'South Gate ANPR': ['fgate', .76, .64, 1.6], 'Main Entrance arrival lanes': ['fmain', .72, .74, 1.6], 'Main Entrance roundabout': ['fmain', .36, .7, 1.6], 'Hadayek Al Ahram Rd junction': ['fmain', .82, .84, 1.8], 'Sound & Light show approach': ['fholo', .5, .5, 1] },
};
const LAKE = [['Fountain island', 930, 455, 200], ['North promenade', 930, 420, 260], ['South promenade', 930, 495, 260], ['Boardwalk bridge', 1060, 470, 200], ['Fountain show control', 930, 455, 140], ['Lakeside Café terrace', 820, 470, 200], ['Boat dock', 1090, 430, 200], ['Pump house (critical)', 1010, 500, 160]];
const GATECAMS = [['North Gate ANPR', 851, 152, 760, 215, 240], ['East Gate ANPR', 1383, 243, 1220, 175, 200], ['West Gate ANPR', 212, 330, 210, 330, 220], ['South West Gate ANPR', 47, 615, 110, 560, 200], ['Main Entrance plaza', 950, 790, 950, 740, 240], ['South Gate ANPR', 1553, 803, 1550, 800, 220],
  ['Main Entrance arrival lanes', 880, 772, 760, 770, 200], ['Main Entrance roundabout', 1010, 700, 955, 700, 180], ['Ring road — north-west', 500, 203, 450, 300, 200], ['Ring road — east', 1640, 600, 1572, 560, 200], ['Ring road — south', 1300, 818, 1250, 830, 240], ['Ring road — west', 38, 540, 90, 480, 160], ['Hadayek Al Ahram Rd junction', 300, 690, 220, 735, 240], ['Desert Road interchange', 1560, 385, 1572, 330, 200], ['Sound & Light show approach', 405, 192, 300, 250, 220]];
const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { if (((p[i][1] > y) !== (p[j][1] > y)) && (x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0])) c = !c; } return c; };
const bbox = p => { const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
(function build() {
  const r = N.rng(2026); const types = ['Dome 4K', 'PTZ 30×', 'Bullet AI', 'Dome 4K', 'Bullet AI', 'Fisheye 360'];
  const mk = (z, i, name, x, y, feed, extra = {}) => { const id = `CAM-${z.code}-${String(i + 1).padStart(2, '0')}`; return Object.assign({ id, zone: z.id, name, x, y, feed, type: /fence|critical|Pump|roof ring/i.test(name) ? 'Thermal' : /ANPR/.test(name) ? 'ANPR' : /aerial|Ring road|interchange|junction/i.test(name) ? 'PTZ 30×' : types[Math.floor(r() * types.length)], status: 'Online', md: true, seed: r() * 100, ptz: { x: 0, y: 0, z: 1 }, ip: `10.40.${z.no}.${20 + i}`, res: r() < .6 ? '3840×2160' : '1920×1080', fps: r() < .7 ? 25 : 30, kbps: Math.round(3500 + r() * 6000), lat: Math.round(60 + r() * 90), motionUntil: 0, boxes: [], last: null }, extra); };
  ZONES.forEach(z => {
    if (z.id === 'lake') { LAKE.forEach(([n, cx, cy, w], i) => { const p = [[870, 380], [1010, 372], [905, 452], [1080, 425], [952, 405], [790, 415], [1110, 400], [1040, 452]][i]; CC.cams.push(mk(z, i, n, p[0], p[1], { k: 'night', r: [cx - w / 2, cy - w * .28125, w, w * .5625] })); }); return; }
    if (z.id === 'gates') { GATECAMS.forEach(([n, x, y, cx, cy, w], i) => CC.cams.push(mk(z, i, n, x, y, { k: 'night', r: [Math.max(0, Math.min(1672 - w, cx - w / 2)), Math.max(0, Math.min(941 - w * .5625, cy - w * .28125)), w, w * .5625] }))); return; }
    const names = NAMES[z.id]; const [x0, y0, x1, y1] = bbox(z.poly); const pts = [];
    const area = Math.abs(z.poly.reduce((a, p, i) => { const q = z.poly[(i + 1) % z.poly.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2; let minD = Math.max(20, .72 * Math.sqrt(area / names.length));
    let guard = 0; while (pts.length < names.length && guard++ < 20000) { if (guard % 2500 === 0) minD *= .88; const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (!inPoly(x, y, z.poly)) continue; const md = Math.min(...z.poly.map(q => Math.hypot(q[0] - x, q[1] - y))); if (md < 12) continue; if (pts.some(p => Math.hypot(p[0] - x, p[1] - y) < minD)) continue; pts.push([x, y]); }
    pts.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    names.forEach((n, i) => { const fk = FEEDS[z.id][i % FEEDS[z.id].length]; const first = i < FEEDS[z.id].length; CC.cams.push(mk(z, i, n, pts[i][0], pts[i][1], { k: fk }, { view: first ? { fx: .5, fy: .5, z: 1 } : { fx: .3 + r() * .4, fy: .32 + r() * .36, z: 1.25 + r() * .55 } })); });
  });
  CC.cams.forEach(c => { const o = (FEEDMAP[c.zone] || {})[c.name]; if (o) { c.feed = { k: o[0] }; c.view = { fx: o[1], fy: o[2], z: o[3] }; } if (!c.view) c.view = { fx: .5, fy: .5, z: 1.05 }; });
  Object.assign(CC.cams.find(c => c.name === 'Sound & Light show approach'), { type: 'PTZ 30×' });
  ['CAM-SPT-02', 'CAM-SPT-03', 'CAM-SPT-04'].forEach(id => Object.assign(CC.cams.find(c => c.id === id), { status: 'Offline', why: 'Network switch SW-S12 rebooting', since: -1.1 }));
  Object.assign(CC.cams.find(c => c.id === 'CAM-RES-12'), { status: 'Offline', why: 'PoE power fault — perimeter cabinet R-7', since: -3.4 });
  Object.assign(CC.cams.find(c => c.id === 'CAM-GTE-12'), { status: 'Offline', why: 'Fibre link down — ring road west', since: -0.6 });
})();
CC.zoneCams = zid => CC.cams.filter(c => c.zone === zid);
CC.counts = (list = CC.cams) => ({ total: list.length, online: list.filter(c => c.status === 'Online').length, offline: list.filter(c => c.status !== 'Online').length });
// expose to the rest of the platform (3D twin, Security tab, overview)
const toPlan = c => ({ x: (c.x - 850) * 0.119, z: -45 + (c.y - 160) * 0.153 });
N.security = N.security || {}; N.security.cams = () => CC.cams.map(c => ({ id: c.id, zone: c.zone, name: c.name, type: c.type, status: c.status, ...toPlan(c) }));
N.live.opsCCTV = () => { const k = CC.counts(); return `<span class="chip ${k.offline ? 'warn' : 'ok'}">${k.online}/${k.total} online</span>`; };

/* ---------------- motion detection & alert simulation ---------------- */
const ETYPES = [['Person detected', 'info', 46], ['Vehicle detected', 'info', 22], ['Group / crowd forming', 'info', 12], ['Loitering > 5 min', 'warn', 3], ['Crowd density high', 'warn', 2], ['Wrong-way vehicle', 'warn', 1.2], ['Restricted area intrusion', 'crit', .5], ['Camera tamper / blur', 'crit', .25], ['Abandoned object', 'warn', .8]];
const pickType = (r, cam) => { const pool = ETYPES.filter(e => !(e[0].startsWith('Vehicle') && ['expo', 'retail', 'lake'].includes(cam.zone) && !/park|drop|Taxi|dock|road|lane|Loading/i.test(cam.name))); const tot = pool.reduce((s, e) => s + e[2], 0); let x = r * tot; for (const e of pool) { if ((x -= e[2]) <= 0) return e; } return pool[0]; };
const simNow = () => N.SIM.local();
const stamp = d => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(2, '0')}`;
const hhmmss = d => stamp(d).slice(11);
function trigger(cam, e, when) {
  const now = performance.now(); cam.motionUntil = now + 6000 + Math.random() * 7000; cam.last = when || simNow();
  const n = e[0].startsWith('Group') || e[0].startsWith('Crowd') ? 4 : 1 + Math.floor(Math.random() * 2);
  cam.boxes = Array.from({ length: n }, () => ({ x: .15 + Math.random() * .6, y: .35 + Math.random() * .45, w: .05 + Math.random() * .06, h: .1 + Math.random() * .12, vx: (Math.random() - .5) * .02, vy: (Math.random() - .5) * .006, kind: e[0].startsWith('Vehicle') || e[0].startsWith('Wrong') ? 'VEHICLE' : 'PERSON', conf: 80 + Math.floor(Math.random() * 19) }));
  if (cam.boxes[0].kind === 'VEHICLE') cam.boxes.forEach(b => { b.w *= 1.6; b.h *= .7; });
  const ev = { id: 'EV' + Math.random().toString(36).slice(2, 8), cam: cam.id, zone: cam.zone, type: e[0], sev: e[1], at: when || simNow(), ack: e[1] === 'info' };
  CC.events.unshift(ev); if (CC.events.length > 250) CC.events.length = 250; CC.motionToday++;
  return ev;
}
(function seed() { const r = N.rng(77); const base = simNow(); for (let i = 0; i < 70; i++) { const cam = CC.cams[Math.floor(r() * CC.cams.length)]; if (cam.status !== 'Online') continue; const t = new Date(base.getTime() - (70 - i) * 26000); const e = pickType(r(), cam); const ev = trigger(cam, e[1] === 'info' ? e : ETYPES[0], t); ev.ack = true; cam.motionUntil = 0; }
  [['CAM-RTL-14', 'Loitering > 5 min', 'warn'], ['CAM-RES-11', 'Restricted area intrusion', 'crit'], ['CAM-ENT-02', 'Crowd density high', 'warn'], ['CAM-GTE-12', 'Camera tamper / blur', 'crit']].forEach(([id, t, s], i) => { const cam = CC.cams.find(c => c.id === id); const ev = trigger(cam, [t, s], new Date(base.getTime() - (4 - i) * 140000)); ev.ack = false; if (cam.status !== 'Online') cam.motionUntil = 0; });
  CC.motionToday = 0; })();
CC.raise = (camId, type, sev) => { const cam = CC.cams.find(c => c.id === camId); if (!cam || cam.status !== 'Online') return null; const ev = trigger(cam, [type, sev]); ev.ack = sev === 'info'; cam.motionUntil = performance.now() + 16000; return ev; };
function scnFx(g, Wc, Hc, cam, t, big) {
  const v = N.scn && N.scn.vis(); if (!v || v.k <= 0) return;
  if (v.id === 'sand' && cam.type !== 'Thermal') { const k = v.k; g.fillStyle = `rgba(176,124,66,${.38 * k})`; g.fillRect(0, 0, Wc, Hc); g.globalAlpha = .22 * k; const off = (t * (big ? 260 : 120)) % 192; g.drawImage(noise, -192 + off, -Math.random() * 40, Wc + 384, Hc + 80); g.globalAlpha = 1;
    g.strokeStyle = `rgba(235,200,150,${.28 * k})`; g.lineWidth = 1; for (let i = 0; i < (big ? 70 : 24); i++) { const y = ((i * 97.3 + t * 15) % Hc), x = ((i * 211.7 + t * (big ? 520 : 260)) % (Wc + 80)) - 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26 + i % 3 * 10, y + 2); g.stroke(); } }
  if (v.id === 'outage' && v.p < .07 && Math.random() < .55) { g.fillStyle = 'rgba(0,0,0,.88)'; g.fillRect(0, 0, Wc, Hc); g.fillStyle = '#E6B54A'; g.font = `600 ${Math.max(10, Hc / (big ? 22 : 9))}px ui-monospace,monospace`; g.textAlign = 'center'; g.fillText('UPS SWITCHOVER', Wc / 2, Hc / 2); g.textAlign = 'left'; }
}
CC.activeAlerts = () => CC.events.filter(e => !e.ack && e.sev !== 'info');
CC.motionCount = S => Math.round((S || N.S()).h * 1850 + CC.motionToday);
function simulate(S) {
  if (N.SIM.paused) return; const k = Math.min(4, N.SIM.speed === 1 ? 1 : 2.5);
  ZONES.forEach(z => { const cams = CC.zoneCams(z.id).filter(c => c.status === 'Online' && c.md); if (!cams.length) return; const occ = z.occ ? (S.zones.find(q => q.id === z.occ) || { occ: .3 }).occ : N.congestion('hadayek', S);
    const lam = 0.035 * cams.length / 12 * (0.35 + occ) * k; if (Math.random() < 1 - Math.exp(-lam)) { const cam = cams[Math.floor(Math.random() * cams.length)]; const ev = trigger(cam, pickType(Math.random(), cam)); if (ev.sev === 'crit') UI.toast('crit', `${ev.type} · ${cam.id}`, `${cam.name} — ${z.name}`, () => { N.go('cctv'); setTimeout(() => openCam(cam.id), 300); }); } });
}

/* ---------------- feed renderer ---------------- */
const IMG = {}; const img = k => { if (IMG[k]) return IMG[k]; const im = new Image(); im.src = k === 'night' ? window.NEVERA_IMG.night : (window.NEVERA_CCTV || {})[k]; IMG[k] = im; return im; };
const noise = (() => { const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'); const d = g.createImageData(192, 192); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return c; })();
function drawFeed(cv, cam, big, hudOnly) {
  const g = cv.getContext('2d'); const Wc = cv.width, Hc = cv.height; if (!Wc || !Hc) return; const t = performance.now() / 1000; const fs = Math.max(9, Hc / (big ? 36 : 15));
  g.save(); g.clearRect(0, 0, Wc, Hc);
  const offline = cam.status !== 'Online';
  if (!hudOnly) {
    if (offline) { g.fillStyle = '#0a0e14'; g.fillRect(0, 0, Wc, Hc); g.globalAlpha = .35; for (let k = 0; k < 3; k++) g.drawImage(noise, -Math.random() * 192, -Math.random() * 192, Wc + 192, Hc + 192); g.globalAlpha = 1; }
    else {
      const im = img(cam.feed.k); if (im.complete && im.naturalWidth) {
        let sx, sy, sw, sh; const z = Math.max(1, cam.view.z * cam.ptz.z); const drift = big ? .006 : .012;
        if (cam.feed.r) { const ks = im.naturalWidth / W0; const [rx, ry, rw, rh] = cam.feed.r.map(v => v * ks); sw = rw / cam.ptz.z; sh = rh / cam.ptz.z; sx = rx + (rw - sw) / 2 + cam.ptz.x * rw * .5 + Math.sin(t * .05 + cam.seed) * rw * drift; sy = ry + (rh - sh) / 2 + cam.ptz.y * rh * .5 + Math.cos(t * .04 + cam.seed) * rh * drift; }
        else { const iw = im.naturalWidth, ih = im.naturalHeight; sw = iw / z; sh = ih / z; sx = (cam.view.fx + cam.ptz.x * .5) * iw - sw / 2 + Math.sin(t * .05 + cam.seed) * iw * drift / z; sy = (cam.view.fy + cam.ptz.y * .5) * ih - sh / 2 + Math.cos(t * .043 + cam.seed) * ih * drift / z; sx = N.clamp(sx, 0, iw - sw); sy = N.clamp(sy, 0, ih - sh); }
        const sv = N.scn && N.scn.vis(); const dust = sv && sv.id === 'sand' && cam.type !== 'Thermal' ? sv.k : 0;
        if (cam.type === 'Thermal') g.filter = 'grayscale(1) contrast(1.55) brightness(1.08)'; else if (dust > .02) g.filter = `sepia(${(.7 * dust).toFixed(2)}) contrast(${(1 - .35 * dust).toFixed(2)}) blur(${(dust * (big ? 1.3 : .7)).toFixed(1)}px)`;
        g.drawImage(im, sx, sy, sw, sh, 0, 0, Wc, Hc); g.filter = 'none';
        if (cam.type === 'Thermal') { g.globalCompositeOperation = 'color'; const gr = g.createLinearGradient(0, 0, Wc, Hc); gr.addColorStop(0, '#3b0a6b'); gr.addColorStop(.5, '#c2185b'); gr.addColorStop(1, '#ff9800'); g.fillStyle = gr; g.fillRect(0, 0, Wc, Hc); g.globalCompositeOperation = 'source-over'; }
        if (cam.feed.k === 'night' && /Fountain|island|control/i.test(cam.name)) { const fx = Wc * .5, fy = Hc * .45, rr = Hc * (.25 + .05 * Math.sin(t * 3)); const gr = g.createRadialGradient(fx, fy, 0, fx, fy, rr); gr.addColorStop(0, 'rgba(170,240,255,.35)'); gr.addColorStop(1, 'rgba(170,240,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, Wc, Hc); }
      } else { g.fillStyle = '#0b1219'; g.fillRect(0, 0, Wc, Hc); }
      g.globalAlpha = big ? .055 : .07; g.drawImage(noise, -Math.random() * 192, -Math.random() * 192, Wc + 192, Hc + 192); g.globalAlpha = 1;
      if (big) { g.fillStyle = 'rgba(0,0,0,.06)'; for (let y = (t * 30) % 3; y < Hc; y += 3) g.fillRect(0, y, Wc, 1); }
      scnFx(g, Wc, Hc, cam, t, big);
      const vg = g.createRadialGradient(Wc / 2, Hc / 2, Hc * .35, Wc / 2, Hc / 2, Hc * .95); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, Wc, Hc);
    }
  }
  // motion boxes
  const motion = !offline && cam.md && performance.now() < cam.motionUntil;
  if (motion && cam.boxes.length && cam.type !== 'ANPR' || (motion && cam.type === 'ANPR')) cam.boxes.forEach(b => { b.x = N.clamp(b.x + b.vx / 60, .02, .9); b.y = N.clamp(b.y + b.vy / 60, .1, .85); const x = b.x * Wc, y = b.y * Hc, w = b.w * Wc, h = b.h * Hc; const col = b.kind === 'VEHICLE' ? '#F5B942' : '#4FE3F0'; g.strokeStyle = col; g.lineWidth = Math.max(1, Hc / 300); g.strokeRect(x, y, w, h); if (big || Hc > 160) { g.font = `600 ${fs * .62}px ui-monospace, Menlo, monospace`; const label = `${b.kind} ${b.conf}%`; const tw = g.measureText(label).width + 8; g.fillStyle = col; g.fillRect(x, y - fs * .8, tw, fs * .8); g.fillStyle = '#081018'; g.fillText(label, x + 4, y - fs * .2); } });
  // HUD
  const pad = Math.max(6, Hc * .035); g.font = `600 ${fs}px Inter, system-ui, sans-serif`; g.textBaseline = 'alphabetic';
  const shadow = (txt, x, y, col = '#fff', align = 'left') => { g.textAlign = align; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(txt, x + 1, y + 1); g.fillStyle = col; g.fillText(txt, x, y); };
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = Math.max(1, Hc / 360); const L = Hc * .07, m = pad * .6;
  [[m, m, 1, 1], [Wc - m, m, -1, 1], [m, Hc - m, 1, -1], [Wc - m, Hc - m, -1, -1]].forEach(([x, y, sx, sy]) => { g.beginPath(); g.moveTo(x + sx * L, y); g.lineTo(x, y); g.lineTo(x, y + sy * L); g.stroke(); });
  shadow(big ? `${cam.id} · ${cam.name.toUpperCase()}` : cam.id, pad * 1.4, pad + fs, '#fff');
  const live = CC.mode === 'live' && CC.streams[cam.id];
  if (big || Hc > 120) { g.font = `700 ${fs * .8}px Inter, system-ui, sans-serif`; shadow(offline ? 'NO SIGNAL' : live ? '● LIVE · IP' : CC.mode === 'live' ? '● SIM (no stream)' : '● LIVE · SIM', pad * 1.4, pad + fs * 2.05, offline ? '#FF6B6B' : live ? '#3DDC97' : CC.mode === 'live' ? '#F5B942' : '#3DDC97'); }
  g.font = `700 ${fs * .85}px Inter, system-ui, sans-serif`; if (!offline && Math.floor(t * 1.4) % 2 === 0) { g.fillStyle = '#FF4D4D'; g.beginPath(); g.arc(Wc - pad * 1.4 - g.measureText('REC').width - fs * .55, pad + fs * .62, fs * .3, 0, 7); g.fill(); } shadow(cam.clip ? `CLIP ${String(Math.floor((performance.now() - cam.clip) / 1000)).padStart(2, '0')}s` : 'REC', Wc - pad * 1.4, pad + fs * .95, cam.clip ? '#FF8A80' : '#fff', 'right');
  g.font = `500 ${fs * (big ? .82 : .78)}px ui-monospace, Menlo, monospace`; const d = simNow(); shadow(stamp(d), pad * 1.4, Hc - pad * 1.3, '#fff');
  if (big || Hc > 120) shadow(`ZOOM ${(cam.view.z * cam.ptz.z).toFixed(1)}x`, Wc - pad * 1.4, Hc - pad * 1.3, '#fff', 'right');
  if (motion) { g.font = `700 ${fs * .72}px Inter, system-ui, sans-serif`; const tx = 'MOTION'; const tw = g.measureText(tx).width + 10; g.fillStyle = 'rgba(245,185,66,.92)'; g.fillRect(Wc - pad * 1.4 - tw, pad + fs * 1.35, tw, fs * .95); g.fillStyle = '#1a1205'; g.textAlign = 'left'; g.fillText(tx, Wc - pad * 1.4 - tw + 5, pad + fs * 2.07); }
  if (offline) { g.textAlign = 'center'; g.font = `700 ${fs * 1.3}px Inter, system-ui, sans-serif`; shadow('NO SIGNAL', Wc / 2, Hc / 2, '#FF6B6B', 'center'); if (big) { g.font = `500 ${fs * .8}px Inter, system-ui, sans-serif`; shadow(cam.why || 'Connection lost', Wc / 2, Hc / 2 + fs * 1.4, '#cfd8e3', 'center'); } }
  g.restore();
}
// live registry & loop
const reg = new Set(); let raf = 0, lastThumb = 0;
function register(cv, cam, big, hudOnly) { const o = { cv, cam, big, hudOnly }; reg.add(o); size(o); if (!raf) raf = requestAnimationFrame(loop); return o; }
function size(o) { const r = o.cv.getBoundingClientRect(); const dpr = Math.min(o.big ? 2 : 1.5, devicePixelRatio || 1); o.cv.width = Math.max(2, Math.round(r.width * dpr)); o.cv.height = Math.max(2, Math.round(r.height * dpr)); }
function loop(now) { raf = requestAnimationFrame(loop); const thumbs = now - lastThumb > 110; if (thumbs) lastThumb = now; let any = false; reg.forEach(o => { if (!o.cv.isConnected) { reg.delete(o); return; } any = true; if (o.big || thumbs) drawFeed(o.cv, o.cam, o.big, o.hudOnly); }); if (!any) { cancelAnimationFrame(raf); raf = 0; } }
function mountFeed(host, cam, big) {
  host.innerHTML = ''; const url = CC.mode === 'live' && CC.streams[cam.id];
  if (url && cam.status === 'Online') { const isVid = /\.(mp4|webm|ogg|m3u8)(\?|#|$)/i.test(url); const m = document.createElement(isVid ? 'video' : 'img'); m.src = url; m.className = 'cc-media'; if (isVid) { m.muted = true; m.autoplay = true; m.loop = true; m.playsInline = true; m.play && m.play().catch(() => { }); } m.onerror = () => { host.classList.add('cc-err'); }; host.appendChild(m); }
  const cv = document.createElement('canvas'); cv.className = 'cc-cv'; host.appendChild(cv); return register(cv, cam, big, !!(url && cam.status === 'Online'));
}
CC.resizeFeeds = () => reg.forEach(size);

/* ---------------- view ---------------- */
let pinEls = [], badgeEls = [];
let root = null, map = null, world = null, pins = null, view = { s: 1, tx: 0, ty: 0 }, fitV = null, anim = null, hoverZone = null, dragging = null;
const zoneState = zid => { const cams = CC.zoneCams(zid); const k = CC.counts(cams); const al = CC.activeAlerts().filter(e => e.zone === zid); const st = al.some(e => e.sev === 'crit') ? 'crit' : (al.length || k.offline) ? 'warn' : 'ok'; return { ...k, alerts: al.length, st, label: st === 'crit' ? 'Alert' : st === 'warn' ? 'Watch' : 'Secure', motion10: CC.events.filter(e => e.zone === zid && (simNow() - e.at) < 600000).length }; };
const camStatus = c => c.status !== 'Online' ? 'off' : performance.now() < c.motionUntil && c.md ? 'mot' : 'on';
function stats() { const k = CC.counts(); const S = N.S(); return { ...k, alerts: CC.activeAlerts().length, motion: CC.motionCount(S) }; }
const pathD = pts => 'M' + pts.map(p => p.join(' ')).join('L');

V.cctv = {
  flush: true,
  render() {
    const k = stats();
    return `<div class="cc" id="cc">
      <header class="cc-head">
        <div class="cc-title"><div class="cc-eyebrow">CCTV · Security operations center</div><h1>NEVERA Security &amp; Surveillance</h1><div class="cc-crumbs" id="ccCrumbs"></div></div>
        <div class="cc-stats" id="ccStats">${statChips(k)}</div>
        <div class="cc-tools">
          <div class="cc-seg" id="ccMode" title="Feed source"><button data-m="live" class="${CC.mode === 'live' ? 'on' : ''}">Live</button><button data-m="sim" class="${CC.mode === 'sim' ? 'on' : ''}">Simulation</button></div>
          <div class="cc-search">${I('search')}<input id="ccQ" placeholder="Search camera ID or location…" autocomplete="off"><div class="cc-sres" id="ccSres"></div></div>
          <button class="cc-btn gold" id="ccWallBtn">${I('cam')}Monitoring wall</button>
        </div>
      </header>
      <div class="cc-map" id="ccMap">
        <div class="cc-world" id="ccWorld"><img src="${window.NEVERA_CCTV.masterplan}" alt="NEVERA masterplan" draggable="false">
          <svg viewBox="0 0 ${W0} ${H0}" class="cc-svg"><defs><filter id="ccGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
            <path id="ccMask" class="cc-mask" d="" fill-rule="evenodd"/>
            <g id="ccZones">${ZONES.map(z => `<g class="cc-z" data-z="${z.id}" style="--zc:${z.color}">${z.id === 'gates' ? `<path class="cc-ring-hit" d="${pathD(RING)}"/><path class="cc-zl cc-ring" d="${pathD(RING)}"/>` : ''}<polygon class="cc-zp" points="${z.poly.map(p => p.join(',')).join(' ')}"/></g>`).join('')}</g>
          </svg></div>
        <div class="cc-pins" id="ccPins"></div>
        <button class="cc-back" id="ccBack">${I('route')}Back to masterplan</button>
        <div class="cc-hover" id="ccHover"></div>
        <div class="cc-zstrip" id="ccStrip"></div>
        <div class="cc-ctl"><button data-zm="in" title="Zoom in">+</button><button data-zm="out" title="Zoom out">−</button><button data-zm="fit" title="Fit masterplan">${I('full')}</button></div>
        <aside class="cc-panel" id="ccPanel"></aside>
        <div class="cc-wall" id="ccWall"></div>
        <div class="cc-viewer" id="ccViewer"></div>
      </div>
    </div>`;
  },
  mount(r) {
    root = r; map = r.querySelector('#ccMap'); world = r.querySelector('#ccWorld'); pins = r.querySelector('#ccPins');
    // pins
    pins.innerHTML = ZONES.map(z => `<button class="cc-badge" data-zb="${z.id}" style="--zc:${z.color}"></button>`).join('') + CC.cams.map(c => `<button class="cc-pin" data-c="${c.id}" style="--zc:${ZB[c.zone].color}"><i>${I('cam')}</i><span>${c.id.replace('CAM-', '')}</span></button>`).join('');
    pinEls = [...pins.querySelectorAll('.cc-pin')].map(p => [p, CC.cams.find(c => c.id === p.dataset.c)]); badgeEls = [...pins.querySelectorAll('.cc-badge')].map(b => [b, ZB[b.dataset.zb]]);
    pins.querySelectorAll('.cc-pin').forEach(p => { p.addEventListener('click', e => { e.stopPropagation(); if (dragging && dragging.moved) return; const c = CC.cams.find(x => x.id === p.dataset.c); if (CC.zoneId !== c.zone) enterZone(c.zone, true); openCam(c.id); }); p.addEventListener('mouseenter', () => hoverCam(p, true)); p.addEventListener('mouseleave', () => hoverCam(p, false)); });
    pins.querySelectorAll('.cc-badge').forEach(b => { b.addEventListener('click', e => { e.stopPropagation(); enterZone(b.dataset.zb); }); b.addEventListener('mouseenter', () => setHover(b.dataset.zb)); b.addEventListener('mouseleave', () => setHover(null)); });
    r.querySelectorAll('.cc-z').forEach(g => { g.addEventListener('click', e => { if (dragging && dragging.moved) return; enterZone(g.dataset.z); }); g.addEventListener('mouseenter', e => setHover(g.dataset.z, e)); g.addEventListener('mousemove', e => moveTip(e)); g.addEventListener('mouseleave', () => setHover(null)); });
    // map pan/zoom
    map.addEventListener('wheel', e => { if (e.target.closest('.cc-panel,.cc-wall,.cc-viewer,.cc-zstrip')) return; e.preventDefault(); const rc = map.getBoundingClientRect(); zoomAt(e.clientX - rc.left, e.clientY - rc.top, Math.exp(-e.deltaY * .0016)); }, { passive: false });
    map.addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('.cc-panel,.cc-wall,.cc-viewer,.cc-zstrip,.cc-ctl,.cc-back,.cc-pin,.cc-badge')) return; dragging = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty, moved: false }; });
    window.addEventListener('pointermove', onDrag); window.addEventListener('pointerup', onUp);
    r.querySelectorAll('[data-zm]').forEach(b => b.onclick = () => { const v = b.dataset.zm; if (v === 'fit') { CC.zoneId ? enterZone(CC.zoneId) : toLanding(); return; } const rc = map.getBoundingClientRect(); zoomAt(rc.width / 2 - (CC.zoneId ? 210 : 0), rc.height / 2, v === 'in' ? 1.35 : 1 / 1.35, true); });
    r.querySelector('#ccBack').onclick = toLanding;
    r.querySelector('#ccWallBtn').onclick = () => openWall(CC.zoneId || 'all');
    r.querySelectorAll('#ccMode button').forEach(b => b.onclick = () => setMode(b.dataset.m));
    bindSearch(); drawStrip(); requestAnimationFrame(() => { computeFit(); view = { ...fitV }; apply(); refresh(); if (CC.camId) openCam(CC.camId); else if (CC.zoneId) enterZone(CC.zoneId, true); });
    this._key = e => { if (!root || !root.isConnected) return; if (CC.camId) { if (e.key === 'ArrowRight') stepCam(1); if (e.key === 'ArrowLeft') stepCam(-1); if (e.key === 'Escape') closeCam(); if (e.key.toLowerCase() === 'f' && document.activeElement.tagName !== 'INPUT') fullCam(); } else if (e.key === 'Escape') { if (CC.wall) closeWall(); else if (CC.zoneId) toLanding(); } };
    document.addEventListener('keydown', this._key);
  },
  update(r, S) { simulate(S); refresh(); },
  resize() { computeFit(); if (CC.zoneId) focusZone(CC.zoneId, true); else { view = { ...fitV }; apply(); } CC.resizeFeeds(); },
  unmount() { window.removeEventListener('pointermove', onDrag); window.removeEventListener('pointerup', onUp); document.removeEventListener('keydown', this._key); reg.clear(); root = null; },
};
function statChips(k) { return [['Total cameras', k.total, ''], ['Online', k.online, 'ok'], ['Offline', k.offline, k.offline ? 'crit' : ''], ['Active alerts', k.alerts, k.alerts ? 'warn' : ''], ['Motion events today', F.int(k.motion), 'info']].map(([l, v, c]) => `<div class="cc-stat ${c}"><small>${l}</small><b>${v}</b></div>`).join(''); }

/* ---- map transform ---- */
function computeFit() { const w = map.clientWidth, h = map.clientHeight; const s = Math.min(w / W0, (h - 4) / H0); fitV = { s, tx: (w - W0 * s) / 2, ty: (h - H0 * s) / 2 }; }
let wcT = 0; // keep a GPU layer only while moving, so the map re-renders sharp at the final zoom
function apply() { world.style.transform = `translate(${view.tx}px,${view.ty}px) scale(${view.s})`; world.style.willChange = 'transform'; clearTimeout(wcT); wcT = setTimeout(() => { world.style.willChange = 'auto'; }, 280); placePins(); }
function animateTo(t, ms = 750) { const f = { ...view }; const t0 = performance.now(); cancelAnimationFrame(anim); const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; const step = now => { const k = Math.min(1, (now - t0) / ms), e = ease(k); view = { s: f.s + (t.s - f.s) * e, tx: f.tx + (t.tx - f.tx) * e, ty: f.ty + (t.ty - f.ty) * e }; apply(); if (k < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step); }
function zoomAt(mx, my, f, smooth) { const s = N.clamp(view.s * f, fitV.s * .9, fitV.s * 6); const wx = (mx - view.tx) / view.s, wy = (my - view.ty) / view.s; const t = { s, tx: mx - wx * s, ty: my - wy * s }; if (smooth) animateTo(t, 300); else { cancelAnimationFrame(anim); view = t; apply(); } }
function onDrag(e) { if (!dragging) return; const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y; if (!dragging.moved && Math.hypot(dx, dy) < 5) return; dragging.moved = true; map.classList.add('dragging'); cancelAnimationFrame(anim); view.tx = dragging.tx + dx; view.ty = dragging.ty + dy; apply(); }
function onUp() { if (!dragging) return; const d = dragging; setTimeout(() => { if (dragging === d) dragging = null; }, 0); map && map.classList.remove('dragging'); }
function placePins() {
  const showAll = !CC.zoneId; const s = view.s;
  for (const [p, c] of pinEls) { const vis = showAll || c.zone === CC.zoneId; p.style.display = vis ? '' : 'none'; if (!vis) continue; p.style.transform = `translate(${view.tx + c.x * s}px,${view.ty + c.y * s}px)`; p.classList.toggle('lbl', !showAll); }
  for (const [b, z] of badgeEls) { b.style.display = showAll ? '' : 'none'; if (showAll) b.style.transform = `translate(${view.tx + z.badge[0] * s}px,${view.ty + z.badge[1] * s}px) translate(-50%,-50%)`; }
}
function focusZone(zid, instant) {
  const z = ZB[zid]; const pw = map.clientWidth > 1100 ? 430 : 0; const w = map.clientWidth - pw, h = map.clientHeight;
  let [x0, y0, x1, y1] = zid === 'gates' ? [20, 130, 1660, 840] : bbox(z.poly); const padX = 60, padY = 70; const bw = x1 - x0 + padX * 2, bh = y1 - y0 + padY * 2;
  const s = N.clamp(Math.min(w / bw, (h - 70) / bh), fitV.s * (zid === 'gates' ? .6 : 1), fitV.s * 2.6); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; const t = { s, tx: w / 2 - cx * s, ty: (h + 10) / 2 - cy * s };
  if (instant) { view = t; apply(); } else animateTo(t, 820);
}

/* ---- zones ---- */
function setHover(zid, e) { hoverZone = zid; root.querySelectorAll('.cc-z').forEach(g => g.classList.toggle('hover', g.dataset.z === zid)); root.querySelectorAll('.cc-zchip').forEach(g => g.classList.toggle('hover', g.dataset.z === zid)); const tip = root.querySelector('#ccHover'); if (!zid || CC.zoneId) { if (!pins.querySelector('.cc-pin:hover')) tip.classList.remove('on'); return; } const z = ZB[zid], st = zoneState(zid); const occ = z.occ ? N.S().zones.find(q => q.id === z.occ) : null;
  tip.innerHTML = `<div class="cc-ht"><i style="background:${z.color}"></i>Zone ${String(z.no).padStart(2, '0')} · ${z.name}</div><div class="cc-hg"><span>Cameras</span><b>${st.online}/${st.total} online</b><span>Status</span><b class="st-${st.st}">${st.label}</b><span>Active alerts</span><b>${st.alerts}</b><span>Motion (10 min)</span><b>${st.motion10}</b>${occ ? `<span>Visitors now</span><b>${F.int(occ.count)}</b>` : ''}</div><div class="cc-hint">Click to open district cameras</div>`; tip.classList.add('on'); if (e) moveTip(e); }
function moveTip(e) { const tip = root.querySelector('#ccHover'); if (!tip.classList.contains('on') || CC.zoneId) return; const rc = map.getBoundingClientRect(); let x = e.clientX - rc.left + 16, y = e.clientY - rc.top + 16; if (x + 260 > rc.width) x -= 290; if (y + 170 > rc.height) y -= 190; tip.style.left = x + 'px'; tip.style.top = y + 'px'; }
let hoverReg = null;
function hoverCam(p, on) { const tip = root.querySelector('#ccHover'); if (!on) { tip.classList.remove('on', 'cam'); if (hoverReg) { reg.delete(hoverReg); hoverReg = null; } return; } const c = CC.cams.find(x => x.id === p.dataset.c); tip.classList.add('on', 'cam'); tip.innerHTML = `<div class="cc-hfeed"></div><div class="cc-ht">${c.id}<span class="cc-st ${camStatus(c)}">${c.status === 'Online' ? 'Online' : 'Offline'}</span></div><div class="cc-hl">${c.name} · ${ZB[c.zone].name}</div>`; const rc = map.getBoundingClientRect(), pr = p.getBoundingClientRect(); let x = pr.left - rc.left + 18, y = pr.top - rc.top - 20; if (x + 250 > rc.width) x -= 280; if (y + 190 > rc.height) y = rc.height - 200; tip.style.left = x + 'px'; tip.style.top = y + 'px'; hoverReg = mountFeed(tip.querySelector('.cc-hfeed'), c, false); }
function drawStrip() { const el = root.querySelector('#ccStrip'); el.innerHTML = ZONES.map(z => { const st = zoneState(z.id); return `<button class="cc-zchip ${CC.zoneId === z.id ? 'sel' : ''}" data-z="${z.id}" style="--zc:${z.color}"><i></i><span><b>${String(z.no).padStart(2, '0')} ${z.name}</b><small>${st.online}/${st.total} cams · <em class="st-${st.st}">${st.label}</em></small></span></button>`; }).join('');
  el.querySelectorAll('.cc-zchip').forEach(b => { b.onclick = () => enterZone(b.dataset.z); b.onmouseenter = () => { if (!CC.zoneId) setHover(b.dataset.z); }; b.onmouseleave = () => setHover(null); }); }
function enterZone(zid, instant) {
  CC.zoneId = zid; root.querySelector('#cc').classList.add('zone'); root.querySelectorAll('.cc-z').forEach(g => g.classList.toggle('sel', g.dataset.z === zid));
  const z = ZB[zid]; const mask = root.querySelector('#ccMask'); mask.setAttribute('d', `M-2000 -2000H${W0 + 2000}V${H0 + 2000}H-2000Z ` + pathD(z.poly) + 'Z'); mask.classList.toggle('on', zid !== 'gates');
  root.querySelector('#ccHover').classList.remove('on'); focusZone(zid, instant); renderPanel(); crumbs(); drawStrip();
}
function toLanding() { closeCam(true); CC.zoneId = null; root.querySelector('#cc').classList.remove('zone'); root.querySelectorAll('.cc-z').forEach(g => g.classList.remove('sel')); root.querySelector('#ccMask').classList.remove('on'); root.querySelector('#ccPanel').classList.remove('on'); animateTo({ ...fitV }, 820); crumbs(); drawStrip(); }
function crumbs() { const el = root.querySelector('#ccCrumbs'); const z = CC.zoneId && ZB[CC.zoneId]; const c = CC.camId && CC.cams.find(x => x.id === CC.camId);
  el.innerHTML = `<a data-k="home">Masterplan</a>${z ? ` › <a data-k="zone">${z.name}</a>` : ''}${c ? ` › <span>${c.id}</span>` : ''}${CC.wall ? ' › <span>Monitoring wall</span>' : ''}`; el.querySelector('[data-k="home"]').onclick = () => { closeWall(); toLanding(); }; const zl = el.querySelector('[data-k="zone"]'); if (zl) zl.onclick = () => { closeWall(); closeCam(); }; }

/* ---- side panel ---- */
let panelFilter = 'all';
function renderPanel() {
  const el = root.querySelector('#ccPanel'); const z = ZB[CC.zoneId]; const st = zoneState(z.id); const occ = z.occ ? N.S().zones.find(q => q.id === z.occ) : null;
  el.innerHTML = `<div class="cc-ph" style="--zc:${z.color}"><div><div class="cc-eyebrow">Zone ${String(z.no).padStart(2, '0')} · District camera view</div><h2>${z.name}</h2></div><span class="cc-st big ${st.st}">${st.label}</span></div>
    <div class="cc-pk" id="ccPk"></div>
    <div class="cc-pf"><div class="cc-seg sm" id="ccPf">${[['all', 'All'], ['on', 'Online'], ['off', 'Offline'], ['mot', 'Motion']].map(([v, l]) => `<button data-f="${v}" class="${panelFilter === v ? 'on' : ''}">${l}</button>`).join('')}</div><button class="cc-btn sm" id="ccZWall">${I('overview')}Grid view</button></div>
    <div class="cc-list" id="ccList"></div>
    <div class="cc-pfoot"><button class="cc-btn" id="ccPBack">${I('route')}Back to masterplan</button></div>`;
  el.classList.add('on');
  el.querySelectorAll('#ccPf button').forEach(b => b.onclick = () => { panelFilter = b.dataset.f; el.querySelectorAll('#ccPf button').forEach(x => x.classList.toggle('on', x === b)); listCams(); });
  el.querySelector('#ccZWall').onclick = () => openWall(z.id); el.querySelector('#ccPBack').onclick = toLanding;
  panelStats(); listCams();
}
function panelStats() { const el = root && root.querySelector('#ccPk'); if (!el || !CC.zoneId) return; const z = ZB[CC.zoneId]; const st = zoneState(z.id); const occ = z.occ ? N.S().zones.find(q => q.id === z.occ) : null;
  el.innerHTML = [['Cameras', st.total], ['Online', st.online, 'ok'], ['Offline', st.offline, st.offline ? 'crit' : ''], ['Alerts', st.alerts, st.alerts ? 'warn' : ''], ['Motion 10m', st.motion10, 'info'], [occ ? 'Visitors' : 'Traffic', occ ? F.k(occ.count) : Math.round(N.congestion('hadayek', N.S()) * 100) + '%']].map(([l, v, c]) => `<div class="cc-stat sm ${c || ''}"><small>${l}</small><b>${v}</b></div>`).join(''); }
function listCams() {
  const el = root.querySelector('#ccList'); let cams = CC.zoneCams(CC.zoneId); if (panelFilter !== 'all') cams = cams.filter(c => camStatus(c) === panelFilter || (panelFilter === 'on' && camStatus(c) === 'mot'));
  CC.ctx = cams.map(c => c.id);
  el.innerHTML = cams.length ? cams.map(c => `<button class="cc-item" data-c="${c.id}"><div class="cc-thumb"></div><div class="cc-im"><b>${c.id}</b><span>${c.name}</span><small>${c.type} · ${c.ip}</small></div><span class="cc-st ${camStatus(c)}" data-cs="${c.id}">${camLabel(c)}</span></button>`).join('') : '<div class="cc-empty">No cameras match this filter</div>';
  el.querySelectorAll('.cc-item').forEach(b => { const c = CC.cams.find(x => x.id === b.dataset.c); mountFeed(b.querySelector('.cc-thumb'), c, false); b.onclick = () => openCam(c.id); b.onmouseenter = () => pins.querySelector(`.cc-pin[data-c="${c.id}"]`)?.classList.add('hl'); b.onmouseleave = () => pins.querySelector(`.cc-pin[data-c="${c.id}"]`)?.classList.remove('hl'); });
}
const camLabel = c => ({ off: 'Offline', mot: 'Motion', on: 'Online' })[camStatus(c)];

/* ---- camera viewer ---- */
function openCam(id) {
  const c = CC.cams.find(x => x.id === id); if (!c) return; CC.camId = id; if (!CC.ctx.includes(id)) CC.ctx = CC.zoneCams(c.zone).map(x => x.id);
  const el = root.querySelector('#ccViewer'); const z = ZB[c.zone]; const i = CC.ctx.indexOf(id);
  el.innerHTML = `<div class="cc-vbox" id="ccVbox">
    <div class="cc-vhead"><div><div class="cc-eyebrow" style="color:${z.color}">Zone ${String(z.no).padStart(2, '0')} · ${z.name}</div><h2>${c.id} <span>· ${c.name}</span></h2></div>
      <div class="cc-vnav"><button class="cc-btn" data-a="prev" title="Previous camera (←)">‹ Prev</button><span class="cc-pos">${i + 1} / ${CC.ctx.length}</span><button class="cc-btn" data-a="next" title="Next camera (→)">Next ›</button><button class="cc-btn" data-a="full" title="Full screen (F)">${I('full')}</button><button class="cc-btn" data-a="close" title="Close (Esc)">${I('close')}</button></div></div>
    <div class="cc-vbody"><div class="cc-vfeed" id="ccVfeed"></div>
      <aside class="cc-vinfo">
        <div class="cc-kv"><span>Camera ID</span><b>${c.id}</b><span>Location</span><b>${c.name}</b><span>Zone</span><b>${z.name}</b><span>Type</span><b>${c.type}</b><span>Status</span><b id="ccVst"></b><span>Motion detection</span><b id="ccVmd"></b><span>Last motion</span><b id="ccVlm"></b><span>Timestamp</span><b id="ccVts" class="mono"></b></div>
        <div class="cc-sub">Connection</div>
        <div class="cc-kv"><span>IP address</span><b class="mono">${c.ip}</b><span>Stream</span><b>${c.res} · ${c.fps} fps · H.265</b><span>Bitrate</span><b id="ccVbr"></b><span>Latency</span><b id="ccVlt"></b><span>Recording</span><b>NVR-02 · 30-day retention</b><span>Source</span><b id="ccVsrc"></b></div>
        ${c.status !== 'Online' ? `<div class="cc-off">${I('alert')}<div><b>Offline</b><br>${c.why || 'Connection lost'}</div><button class="cc-btn sm" data-a="reconnect">Reconnect</button></div>` : ''}
        <div class="cc-sub">IP stream integration</div>
        <div class="cc-ip"><input id="ccUrl" placeholder="rtsp→http gateway: MP4 / WebM / MJPEG URL" value="${N.esc(CC.streams[c.id] || '')}"><button class="cc-btn sm" data-a="url">${CC.streams[c.id] ? 'Update' : 'Connect'}</button></div>
        <div class="cc-note">Used in <b>Live</b> mode. Without a stream the camera stays in simulation.</div>
        <div class="cc-sub">Recent events</div><div class="cc-ev" id="ccVev"></div>
      </aside></div>
    <div class="cc-vctl">
      <div class="cc-ptz"><button data-p="l" title="Pan left">◀</button><button data-p="u" title="Tilt up">▲</button><button data-p="h" title="Home position">⌂</button><button data-p="d" title="Tilt down">▼</button><button data-p="r" title="Pan right">▶</button></div>
      <div class="cc-ptz"><button data-p="zo" title="Zoom out">−</button><span id="ccZl">1.0x</span><button data-p="zi" title="Zoom in">+</button></div>
      <button class="cc-btn" data-a="snap">${I('cam')}Snapshot</button><button class="cc-btn" data-a="clip" id="ccClip">${I('play')}Record clip</button><button class="cc-btn" data-a="md" id="ccMd"></button>
      <span class="cc-grow"></span><button class="cc-btn" data-a="zone">${I('pin')}Back to ${z.name.split(' ')[0]} cameras</button><button class="cc-btn gold" data-a="home">${I('route')}Back to masterplan</button></div>
  </div>`;
  el.classList.add('on'); const handle = mountFeed(el.querySelector('#ccVfeed'), c, true);
  const fe = el.querySelector('#ccVfeed'); fe.addEventListener('wheel', e => { e.preventDefault(); c.ptz.z = N.clamp(c.ptz.z * Math.exp(-e.deltaY * .0015), 1, 4); vInfo(); }, { passive: false });
  let pd = null; fe.addEventListener('pointerdown', e => { pd = { x: e.clientX, y: e.clientY, px: c.ptz.x, py: c.ptz.y }; fe.setPointerCapture(e.pointerId); }); fe.addEventListener('pointermove', e => { if (!pd) return; const r = fe.getBoundingClientRect(); c.ptz.x = N.clamp(pd.px - (e.clientX - pd.x) / r.width / c.ptz.z, -.6, .6); c.ptz.y = N.clamp(pd.py - (e.clientY - pd.y) / r.height / c.ptz.z, -.6, .6); }); fe.addEventListener('pointerup', () => pd = null);
  el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = b.dataset.p, st = .12 / c.ptz.z; if (p === 'l') c.ptz.x = N.clamp(c.ptz.x - st, -.6, .6); if (p === 'r') c.ptz.x = N.clamp(c.ptz.x + st, -.6, .6); if (p === 'u') c.ptz.y = N.clamp(c.ptz.y - st, -.6, .6); if (p === 'd') c.ptz.y = N.clamp(c.ptz.y + st, -.6, .6); if (p === 'h') c.ptz = { x: 0, y: 0, z: 1 }; if (p === 'zi') c.ptz.z = Math.min(4, c.ptz.z * 1.25); if (p === 'zo') c.ptz.z = Math.max(1, c.ptz.z / 1.25); vInfo(); });
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => camAction(b.dataset.a, c, handle));
  pins.querySelectorAll('.cc-pin').forEach(p => p.classList.toggle('sel', p.dataset.c === id)); crumbs(); vInfo();
}
function vInfo() {
  const el = root && root.querySelector('#ccViewer.on'); if (!el || !CC.camId) return; const c = CC.cams.find(x => x.id === CC.camId); const set = (id, h) => { const e = el.querySelector(id); if (e) e.innerHTML = h; };
  set('#ccVst', c.status === 'Online' ? '<span class="cc-st on">Online</span>' : '<span class="cc-st off">Offline</span>'); set('#ccVmd', c.status !== 'Online' ? '<span class="cc-st off">Unavailable (offline)</span>' : !c.md ? '<span class="cc-st">Disabled</span>' : camStatus(c) === 'mot' ? '<span class="cc-st mot">Motion detected</span>' : '<span class="cc-st on">Armed · no motion</span>');
  set('#ccVlm', c.last ? hhmmss(c.last) : '—'); set('#ccVts', stamp(simNow())); set('#ccVbr', c.status === 'Online' ? F.int(c.kbps * (0.92 + Math.random() * .16)) + ' kbps' : '0 kbps'); set('#ccVlt', c.status === 'Online' ? Math.round(c.lat * (0.85 + Math.random() * .3)) + ' ms' : '—');
  set('#ccVsrc', CC.mode === 'live' && CC.streams[c.id] ? '<span class="cc-st on">IP stream</span>' : '<span class="cc-st">Simulated feed</span>'); set('#ccZl', (c.view.z * c.ptz.z).toFixed(1) + 'x');
  set('#ccMd', `${I('alert')}Motion detection: ${c.md ? 'On' : 'Off'}`); set('#ccClip', c.clip ? `${I('pause')}Stop clip` : `${I('play')}Record clip`);
  set('#ccVev', CC.events.filter(e => e.cam === c.id).slice(0, 6).map(e => `<div class="cc-evr"><span class="mono">${hhmmss(e.at)}</span><span class="sev-${e.sev}">${e.type}</span></div>`).join('') || '<div class="cc-note">No events recorded in the last hour.</div>');
}
function camAction(a, c, handle) {
  if (a === 'prev') stepCam(-1); if (a === 'next') stepCam(1); if (a === 'close') closeCam(); if (a === 'full') fullCam(); if (a === 'home') { closeWall(); toLanding(); } if (a === 'zone') { closeWall(); closeCam(); if (CC.zoneId !== c.zone) enterZone(c.zone); }
  if (a === 'snap') { try { const cv = root.querySelector('#ccVfeed canvas'); const l = document.createElement('a'); l.download = `${c.id}_${stamp(simNow()).replace(/[/: ]/g, '')}.png`; l.href = cv.toDataURL('image/png'); l.click(); UI.toast('ok', 'Snapshot saved', `${c.id} · ${stamp(simNow())}`); } catch (e) { UI.toast('warn', 'Snapshot unavailable', 'The connected stream does not allow frame capture (CORS).'); } }
  if (a === 'clip') { if (c.clip) { const s = Math.round((performance.now() - c.clip) / 1000); c.clip = 0; UI.toast('ok', 'Clip saved to evidence locker', `${c.id} · ${s}s · simulated export`); } else c.clip = performance.now(); vInfo(); }
  if (a === 'md') { c.md = !c.md; vInfo(); refresh(); }
  if (a === 'reconnect') { const btn = root.querySelector('[data-a="reconnect"]'); btn.textContent = 'Connecting…'; btn.disabled = true; setTimeout(() => { if (/SW-S12/.test(c.why || '')) { UI.toast('warn', `${c.id} still offline`, 'Switch SW-S12 is rebooting — retry in a few minutes.'); btn.textContent = 'Reconnect'; btn.disabled = false; } else { c.status = 'Online'; c.why = null; UI.toast('ok', `${c.id} reconnected`, `${c.name} back online`); openCam(c.id); refresh(true); } }, 1600); }
  if (a === 'url') { const v = root.querySelector('#ccUrl').value.trim(); if (v) CC.streams[c.id] = v; else delete CC.streams[c.id]; try { localStorage.setItem('nevera-cctv-streams', JSON.stringify(CC.streams)); } catch (e) { } UI.toast('ok', v ? 'IP stream saved' : 'Stream removed', v ? `${c.id} will use this source in Live mode` : `${c.id} back to simulation`); if (v && CC.mode !== 'live') setMode('live'); else openCam(c.id); }
}
function stepCam(d) { const i = CC.ctx.indexOf(CC.camId); if (i < 0) return; openCam(CC.ctx[(i + d + CC.ctx.length) % CC.ctx.length]); }
function closeCam(silent) { if (!root) return; const el = root.querySelector('#ccViewer'); el.classList.remove('on'); el.innerHTML = ''; CC.camId = null; pins.querySelectorAll('.cc-pin.sel').forEach(p => p.classList.remove('sel')); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); if (!silent) crumbs(); }
function fullCam() { const b = root.querySelector('#ccVbox'); if (!b) return; if (document.fullscreenElement) document.exitFullscreen(); else (b.requestFullscreen ? b.requestFullscreen() : Promise.reject()).catch(() => UI.toast('warn', 'Full screen unavailable', 'Your browser blocked full-screen mode.')); }
document.addEventListener('fullscreenchange', () => setTimeout(CC.resizeFeeds, 120));
CC.open = (camId) => { N.go('cctv'); setTimeout(() => { const c = CC.cams.find(x => x.id === camId); if (!c || !root) return; enterZone(c.zone, true); openCam(camId); }, 350); };
CC.openZone = zid => { N.go('cctv'); setTimeout(() => root && enterZone(zid), 350); };

/* ---- monitoring wall ---- */
function openWall(zone) { CC.wall = true; CC.filters.zone = zone || 'all'; CC.page = 0; const el = root.querySelector('#ccWall'); el.classList.add('on'); drawWall(); crumbs(); }
function closeWall() { if (!root) return; CC.wall = false; const el = root.querySelector('#ccWall'); el.classList.remove('on'); el.innerHTML = ''; crumbs(); }
function wallCams() { const f = CC.filters; let l = CC.cams; if (f.zone !== 'all') l = l.filter(c => c.zone === f.zone); if (f.status !== 'all') l = l.filter(c => f.status === 'on' ? c.status === 'Online' : f.status === 'off' ? c.status !== 'Online' : camStatus(c) === 'mot'); if (f.type && f.type !== 'all') l = l.filter(c => c.type === f.type); if (f.q) { const q = f.q.toLowerCase(); l = l.filter(c => (c.id + ' ' + c.name + ' ' + ZB[c.zone].name).toLowerCase().includes(q)); } return l; }
function drawWall() {
  const el = root.querySelector('#ccWall'); const list = wallCams(); const per = 12; const pages = Math.max(1, Math.ceil(list.length / per)); CC.page = Math.min(CC.page, pages - 1); const pg = list.slice(CC.page * per, CC.page * per + per); CC.ctx = list.map(c => c.id);
  el.innerHTML = `<div class="cc-wh"><div><div class="cc-eyebrow">CCTV monitoring panel</div><h2>Monitoring wall</h2></div>
    <div class="cc-wf"><select id="cwZ"><option value="all">All zones</option>${ZONES.map(z => `<option value="${z.id}" ${CC.filters.zone === z.id ? 'selected' : ''}>${String(z.no).padStart(2, '0')} ${z.name}</option>`).join('')}</select>
      <select id="cwS">${[['all', 'All statuses'], ['on', 'Online'], ['off', 'Offline'], ['mot', 'Motion now']].map(([v, l]) => `<option value="${v}" ${CC.filters.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select id="cwT"><option value="all">All types</option>${[...new Set(CC.cams.map(c => c.type))].map(t => `<option ${CC.filters.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <input id="cwQ" placeholder="Search ID / location" value="${N.esc(CC.filters.q)}"><button class="cc-btn" id="cwX">${I('close')}Close wall</button></div></div>
    <div class="cc-wbody"><div><div class="cc-grid">${pg.map(c => `<button class="cc-tile" data-c="${c.id}"><div class="cc-tfeed"></div><div class="cc-tcap"><span><b>${c.id}</b> ${c.name}</span><span class="cc-st ${camStatus(c)}" data-cs="${c.id}">${camLabel(c)}</span></div></button>`).join('') || '<div class="cc-empty">No cameras match these filters</div>'}</div>
      <div class="cc-pager"><span>${list.length} cameras · page ${CC.page + 1} of ${pages}</span><button class="cc-btn sm" id="cwP" ${CC.page ? '' : 'disabled'}>‹ Prev</button><button class="cc-btn sm" id="cwN" ${CC.page < pages - 1 ? '' : 'disabled'}>Next ›</button></div></div>
      <aside class="cc-wside"><div class="cc-sub">Active alerts <em id="cwAc"></em></div><div class="cc-alerts" id="cwAl"></div><div class="cc-sub">Motion detection events</div><div class="cc-events" id="cwEv"></div><div class="cc-sub">Zone security status</div><div id="cwZs"></div></aside></div>`;
  el.querySelectorAll('.cc-tile').forEach(t => { const c = CC.cams.find(x => x.id === t.dataset.c); mountFeed(t.querySelector('.cc-tfeed'), c, false); t.onclick = () => openCam(c.id); });
  el.querySelector('#cwZ').onchange = e => { CC.filters.zone = e.target.value; CC.page = 0; drawWall(); }; el.querySelector('#cwS').onchange = e => { CC.filters.status = e.target.value; CC.page = 0; drawWall(); }; el.querySelector('#cwT').onchange = e => { CC.filters.type = e.target.value; CC.page = 0; drawWall(); };
  let qt; el.querySelector('#cwQ').oninput = e => { clearTimeout(qt); qt = setTimeout(() => { CC.filters.q = e.target.value; CC.page = 0; drawWall(); const q = root.querySelector('#cwQ'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 260); };
  el.querySelector('#cwX').onclick = closeWall; el.querySelector('#cwP').onclick = () => { CC.page--; drawWall(); }; el.querySelector('#cwN').onclick = () => { CC.page++; drawWall(); };
  wallSide();
}
function wallSide() {
  const el = root && root.querySelector('#ccWall.on'); if (!el) return; const al = CC.activeAlerts(); el.querySelector('#cwAc').textContent = al.length ? `(${al.length})` : '';
  el.querySelector('#cwAl').innerHTML = al.slice(0, 8).map(e => { const c = CC.cams.find(x => x.id === e.cam); return `<div class="cc-al ${e.sev}"><div><b>${e.type}</b><small>${e.cam} · ${c.name} · ${hhmmss(e.at)}</small></div><button class="cc-btn sm" data-open="${e.cam}">View</button><button class="cc-btn sm" data-ack="${e.id}">Ack</button></div>`; }).join('') || '<div class="cc-note">No active alerts</div>';
  el.querySelector('#cwEv').innerHTML = CC.events.slice(0, 40).map(e => `<div class="cc-evr click" data-open="${e.cam}"><span class="mono">${hhmmss(e.at)}</span><span class="sev-${e.sev}">${e.type}</span><span class="cc-evc">${e.cam}</span></div>`).join('');
  el.querySelector('#cwZs').innerHTML = ZONES.map(z => { const s = zoneState(z.id); return `<div class="cc-zs" data-z="${z.id}"><i style="background:${z.color}"></i><span>${z.name}</span><small>${s.online}/${s.total}</small><em class="st-${s.st}">${s.label}</em></div>`; }).join('');
  el.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openCam(b.dataset.open)); el.querySelectorAll('[data-ack]').forEach(b => b.onclick = () => { const e = CC.events.find(x => x.id === b.dataset.ack); if (e) e.ack = true; UI.toast('ok', 'Alert acknowledged', `${e.type} · ${e.cam}`); wallSide(); refresh(true); });
  el.querySelectorAll('.cc-zs').forEach(z => z.onclick = () => { closeWall(); enterZone(z.dataset.z); });
}

/* ---- search, mode, refresh ---- */
function bindSearch() { const inp = root.querySelector('#ccQ'), res = root.querySelector('#ccSres');
  inp.oninput = () => { const q = inp.value.trim().toLowerCase(); if (!q) { res.classList.remove('on'); return; } const l = CC.cams.filter(c => (c.id + ' ' + c.name + ' ' + ZB[c.zone].name + ' ' + c.ip).toLowerCase().includes(q)).slice(0, 10);
    res.innerHTML = l.map(c => `<div class="cc-sr" data-c="${c.id}"><span class="cc-st ${camStatus(c)}"></span><b>${c.id}</b><span>${c.name}</span><small>${ZB[c.zone].name}</small></div>`).join('') || '<div class="cc-note" style="padding:10px">No cameras found</div>'; res.classList.add('on');
    res.querySelectorAll('.cc-sr').forEach(s => s.onmousedown = e => { e.preventDefault(); const c = CC.cams.find(x => x.id === s.dataset.c); res.classList.remove('on'); inp.value = ''; inp.blur(); closeWall(); if (CC.zoneId !== c.zone) enterZone(c.zone); setTimeout(() => openCam(c.id), CC.zoneId === c.zone ? 0 : 500); }); };
  inp.onblur = () => setTimeout(() => res.classList.remove('on'), 150); inp.onkeydown = e => { if (e.key === 'Enter') { const f = res.querySelector('.cc-sr'); f && f.onmousedown(new Event('x')); } }; }
function setMode(m) { CC.mode = m; try { localStorage.setItem('nevera-cctv-mode', m); } catch (e) { } root.querySelectorAll('#ccMode button').forEach(b => b.classList.toggle('on', b.dataset.m === m)); const n = Object.keys(CC.streams).length;
  UI.toast(m === 'live' ? 'info' : 'ok', m === 'live' ? 'Live mode' : 'Simulation mode', m === 'live' ? `${n} of ${CC.cams.length} cameras have an IP stream configured — the rest stay in simulation (marked SIM).` : 'All feeds simulated from recorded frames; motion analytics simulated.');
  if (CC.camId) openCam(CC.camId); if (CC.zoneId) listCams(); if (CC.wall) drawWall(); }
let lastFull = 0;
function refresh(force) {
  if (!root || !root.isConnected) return; const k = stats(); root.querySelector('#ccStats').innerHTML = statChips(k);
  for (const [p, c] of pinEls) p.dataset.s = camStatus(c);
  badgeEls.forEach(([b]) => { const z = ZB[b.dataset.zb]; const s = zoneState(z.id); b.innerHTML = `${z.label ? `<b>${z.name}</b>` : ''}<span><i class="st-${s.st}"></i>${s.total} cams${s.alerts ? ` · ${s.alerts} alert${s.alerts > 1 ? 's' : ''}` : s.offline ? ` · ${s.offline} offline` : ''}</span>`; });
  root.querySelectorAll('[data-cs]').forEach(e => { const c = CC.cams.find(x => x.id === e.dataset.cs); e.className = 'cc-st ' + camStatus(c); e.textContent = camLabel(c); });
  const now = performance.now(); if (force || now - lastFull > 4000) { lastFull = now; drawStrip(); panelStats(); }
  vInfo(); wallSide(); crumbs();
}
CC.refresh = refresh;
})();
