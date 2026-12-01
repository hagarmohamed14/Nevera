/* NEVERA — live scenario engine: simulated events that ripple through every module (visitors, energy, weather, traffic, CCTV, alerts) */
(function () {
const F = N.F, I = N.icon, UI = N.ui;
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const SC = N.scn = { active: null, cong: {}, carry: { day: '', arr: 0, rev: 0 }, auto: ls('nevera-auto-events') !== 'off', lastId: null };
const sm = (a, b, x) => { const t = N.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const Z = (S, id) => S.zones.find(z => z.id === id);
function zadd(S, id, f, add = 0) { const z = Z(S, id); if (!z) return 0; const b = z.count; z.count = Math.max(0, Math.round(z.count * f + add)); z.occ = z.count / z.cap; z.status = z.occ >= .95 ? 'crit' : z.occ >= .85 ? 'warn' : 'ok'; return z.count - b; }
const people = (S, d) => { S.inside += d; S.dayInside += d; };
const regrid = S => { S.grid = Math.max(0, S.load - S.solar - S.batt - (S.gen || 0)); };
const park = (S, id, a) => { const p = S.parking.find(q => q.id === id); if (p) { p.occ = N.clamp(p.occ + a, 0, .99); p.used = Math.round(p.cap * p.occ); } };
const grp = (S, id, kw) => { const g = S.groups.find(x => x.id === id); if (g) g.now += kw; };
const cong = r => Math.round(N.congestion(r, N.S()) * 100) + '/100';
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* each step: [progress, severity, title, body, module, facility, cctvEvent?] */
const LIST = SC.list = [
  { id: 'concert', name: 'Arena concert surge', icon: 'events', tone: 'warn', dur: 95, go: () => N.cctv.openZone('sports'), goLbl: 'Arena cameras',
    desc: 'A sold-out arena show pulls 6,000 extra fans into Sports & Leisure. Crowds, traffic, parking and power all react.',
    tags: ['Crowds', 'Traffic', 'Parking', 'Power', 'CCTV'], phases: ['Doors open', 'Crowd peak', 'Finale & egress'],
    apply(S, k) { const d = zadd(S, 'sports', 1, 6200 * k) + zadd(S, 'retail', 1, 900 * k) + zadd(S, 'lake', 1, 700 * k); people(S, d); park(S, 'P2', .32 * k); park(S, 'P3', .14 * k); park(S, 'P1', .06 * k); S.load += 2400 * k; grp(S, 'ent', 2400 * k); regrid(S); SC.cong = { hadayek: .32 * k, desert: .18 * k, ring: .3 * k, axis: .22 * k }; SC.carry.arr = Math.max(SC.carry.arr, 6200 * k); SC.carry.rev = Math.max(SC.carry.rev, 6200 * 45 * k); },
    metrics: S => [['Arena', F.pct(Z(S, 'sports').occ), Z(S, 'sports').occ >= .95 ? 'crit' : 'warn'], ['Hadayek Rd', cong('hadayek')], ['P2 parking', F.pct(S.parking.find(p => p.id === 'P2').occ)], ['Site load', F.mw(S.load) + ' MW']],
    steps: [[.02, 'info', 'Arena doors open: sold-out show', '6,200 extra ticket holders expected at Sports & Leisure within 40 min. Shuttle frequency doubled on S-routes.', 'events', 'A6'],
      [.24, 'warn', 'Ticket-gate queues above 12 min', 'Opening 4 extra lanes at Arena gates B–E; stewards redeployed from the Exhibition Center.', 'transport', 'P2', ['CAM-SPT-12', 'Group / crowd forming', 'info']],
      [.42, 'crit', 'Crowd density: Arena north concourse', 'Density 4.1 people/m² near concourse A. One-way flow and holding pens activated; CCTV analytics tracking.', 'security', 'A6', ['CAM-SPT-11', 'Crowd density high', 'warn']],
      [.72, 'info', 'Finale fireworks over the Arena', 'Pyrotechnics window 3 min. Drone patrol D-02 holding at 120 m outside the show box.', 'events', 'A6'],
      [.88, 'ok', 'Egress plan complete', 'Arena cleared in 24 min; Hadayek Rd signal plan B reverting to normal.', 'transport', 'P2']] },
  { id: 'heat', name: 'Heatwave 46 °C', icon: 'temp', tone: 'warn', dur: 90, go: () => N.go('energy'), goLbl: 'Energy',
    desc: 'An extreme-heat day. Cooling load and water demand spike while visitors move into air-conditioned venues.',
    tags: ['Weather', 'Cooling load', 'Water', 'Visitor flow'], phases: ['Temperature rising', 'Peak heat', 'Cooling down'],
    apply(S, k) { const w = S.w; const tgt = w.day ? 46 : 36; if (tgt > w.T) w.T += (tgt - w.T) * k; w.RH *= 1 - .55 * k; if (w.day) w.uv = Math.min(11.5, w.uv + 4 * k); if (k > .35) w.cond = 'Extreme heat';
      let d = 0; ['park', 'lake', 'sl', 'cultural'].forEach(z => d += zadd(S, z, 1 - .35 * k)); ['retail', 'expo', 'conf'].forEach(z => d += zadd(S, z, 1 + .24 * k)); d += zadd(S, 'hotels', 1 + .06 * k); people(S, d);
      S.load += 6800 * k; grp(S, 'hotels', 3000 * k); grp(S, 'retail', 1600 * k); grp(S, 'conf', 1100 * k); grp(S, 'ent', 1100 * k); regrid(S); S.waterFlow *= 1 + .24 * k; },
    metrics: S => [['Air temp', Math.round(S.w.T) + ' °C', 'warn'], ['Site load', F.mw(S.load) + ' MW'], ['Water', F.int(S.waterFlow) + ' m³/h'], ['Retail & Expo', F.int(Z(S, 'retail').count + Z(S, 'expo').count)]],
    steps: [[.03, 'warn', 'Extreme heat advisory: 46 °C', 'Heat index above 50 °C on open plazas from 12:00–16:00. Outdoor shows rescheduled to evening.', 'environment', 'lake'],
      [.22, 'warn', 'Chiller plant at 96% of capacity', 'District cooling loop at full duty; BESS peak-shaving and pre-cooling of hotels engaged.', 'energy', 'T2'],
      [.36, 'info', 'Cooling measures activated', 'Misting fans, shaded queues and free water stations deployed across 14 outdoor queues. Medical teams pre-positioned.', 'visitors', 'park'],
      [.9, 'ok', 'Heat advisory lifted', 'Temperatures easing; outdoor programme back on schedule.', 'environment', 'lake']] },
  { id: 'outage', name: 'Grid outage: islanded mode', icon: 'bolt', tone: 'crit', dur: 85, go: () => N.go('energy'), goLbl: 'Energy',
    desc: 'The 66 kV utility feed trips. Solar, the 30 MWh battery and standby gensets keep NEVERA running while non-critical loads are shed.',
    tags: ['Grid', 'Battery', 'Load shedding', 'Lighting'], phases: ['Feed lost · switchover', 'Islanded operation', 'Resynchronising'],
    apply(S, k, p) { if (k <= 0) return; S.load *= 1 - .14 * k; const g0 = Math.max(0, S.load - S.solar - S.batt); S.grid = g0 * (1 - k); const need = S.load - S.solar - S.grid; S.batt = N.clamp(need, -10000, 10000); S.gen = Math.max(0, need - 10000);
      S.soc = N.clamp(S.soc - .32 * sm(.04, .85, p) * (need > 0 ? 1 : -.3), .06, 1); },
    metrics: S => [['Grid import', F.mw(S.grid) + ' MW', 'crit'], ['Battery', (S.batt >= 0 ? 'Discharging ' : 'Charging ') + F.mw(Math.abs(S.batt)) + ' MW'], ['Battery charge', F.pct(S.soc)], ['Gensets', F.mw(S.gen || 0) + ' MW']],
    steps: [[.01, 'crit', 'Utility grid feed lost: 66 kV incomer', 'NEVERA islanded in 180 ms. Battery and solar carrying the site; 2 × 2 MW gensets on standby.', 'energy', 'T2'],
      [.12, 'warn', 'Load shedding stage 1 active', 'Non-critical HVAC set-points +2 °C, façade lighting and fountain pumps paused. Life-safety loads protected.', 'energy', 'T2'],
      [.2, 'info', 'CCTV & security on UPS', 'All online cameras and access control running on UPS. No video lost.', 'security', 'T2'],
      [.88, 'ok', 'Grid restored: resynchronised', 'Utility feed back; battery recharge scheduled off-peak. Shed loads restored in 3 stages.', 'energy', 'T2']] },
  { id: 'sand', name: 'Khamsin sandstorm', icon: 'wind', tone: 'warn', dur: 95, go: () => N.go('environment'), goLbl: 'Environment',
    desc: 'A desert khamsin cuts visibility to 600 m. Outdoor rides pause, solar output drops and cameras lose clarity.',
    tags: ['Air quality', 'Visibility', 'Solar', 'Rides', 'CCTV'], phases: ['Dust front arriving', 'Storm peak', 'Clearing'],
    apply(S, k) { const w = S.w; w.vis += (.6 - w.vis) * k; w.wind += (58 - w.wind) * k; w.pm10 += (680 - w.pm10) * k; w.pm25 = w.pm10 * .42; w.aqi = Math.round(w.aqi + (320 - w.aqi) * k); w.windDir = k > .3 ? 'SW' : w.windDir; if (k > .35) w.cond = 'Sandstorm';
      S.solar *= 1 - .62 * k; let d = 0; ['park', 'lake', 'sl', 'cultural'].forEach(z => d += zadd(S, z, 1 - .5 * k)); ['retail', 'expo'].forEach(z => d += zadd(S, z, 1 + .18 * k)); people(S, d); regrid(S); SC.cong = { hadayek: .2 * k, desert: .25 * k, ring: .18 * k, axis: .12 * k }; },
    metrics: S => [['Visibility', F.dec(S.w.vis, 1) + ' km', 'warn'], ['PM10', F.int(S.w.pm10) + ' µg/m³'], ['Wind', Math.round(S.w.wind) + ' km/h'], ['Solar', F.mw(S.solar) + ' MW']],
    steps: [[.03, 'warn', 'Khamsin sandstorm warning', 'Gusts to 58 km/h and visibility down to 600 m for ~2 h. Outdoor operations on standby.', 'environment', 'lake'],
      [.2, 'warn', 'Outdoor rides & Sky Wheel suspended', 'Outdoor rides paused; guests guided to indoor attractions and the Exhibition Center.', 'visitors', 'A1'],
      [.32, 'warn', 'CCTV visibility degraded', 'Dust haze on outdoor cameras. Analytics switched to thermal fusion where available.', 'security', 'lake', ['CAM-GTE-09', 'Camera tamper / blur', 'warn']],
      [.45, 'info', 'Solar output down 60%', 'Dust attenuation and panel soiling; robotic dry-cleaning scheduled after the storm.', 'energy', 'T1'],
      [.9, 'ok', 'Sandstorm clearing', 'Visibility recovering above 5 km; rides re-opening after inspection.', 'environment', 'lake']] },
  { id: 'intrusion', name: 'Perimeter intrusion: VIP zone', icon: 'security', tone: 'crit', dur: 80, cam: 'CAM-RES-11', go: () => N.cctv.open('CAM-RES-11'), goLbl: 'Open camera',
    desc: 'A fence sensor trips on the Residential & VIP perimeter. CCTV tracks the subject while patrols converge.',
    tags: ['CCTV', 'Patrols', 'Access control'], phases: ['Breach detected', 'Tracking & response', 'Area secured'],
    apply() { },
    metrics: (S, p, el) => [['Status', p < .8 ? 'Tracking subject' : 'Intercepted', p < .8 ? 'crit' : 'ok'], ['Patrols', p < .18 ? 'Dispatching' : p < .8 ? '3 units converging' : 'On scene'], ['Camera', 'CAM-RES-11'], ['Response', mmss(Math.min(el, 58))]],
    steps: [[.02, 'crit', 'Perimeter breach: Residential & VIP fence', 'Fence sensor FZ-07 tripped. CAM-RES-11 tracking 1 person heading towards the villas.', 'security', 'res', ['CAM-RES-11', 'Restricted area intrusion', 'crit']],
      [.18, 'info', '3 patrol units dispatched', 'Units P-04, P-09 and K9-2 en route, ETA 90 s. Villa access lock-down engaged.', 'security', 'res'],
      [.45, 'warn', 'Subject tracked across 3 cameras', 'Re-identification match CAM-RES-04 → CAM-RES-07. Last seen near villa cluster C.', 'security', 'res', ['CAM-RES-07', 'Loitering > 5 min', 'warn']],
      [.8, 'ok', 'Intruder intercepted: area secured', 'Subject handed to site police. Fence segment FZ-07 under inspection.', 'security', 'res']] },
  { id: 'vip', name: 'VIP motorcade arrival', icon: 'car', tone: 'info', dur: 80, go: () => N.go('transport'), goLbl: 'Transport',
    desc: 'A head-of-state motorcade enters through the Hadayek Gate to the Royal hotel under a rolling road closure.',
    tags: ['Traffic', 'Gates', 'Security'], phases: ['Inbound on Hadayek Rd', 'Through the gate', 'Arrived'],
    apply(S, k) { SC.cong = { hadayek: .4 * k, axis: .28 * k, ring: .1 * k }; },
    metrics: (S, p) => [['Convoy', p < .45 ? 'Hadayek Rd' : p < .6 ? 'Hadayek Gate' : p < .85 ? 'Central axis' : 'Arrived', p < .85 ? 'info' : 'ok'], ['Road closure', p < .85 ? 'Rolling · 12 min' : 'Lifted'], ['Hadayek Rd', cong('hadayek')], ['Security', 'Level 2']],
    steps: [[.02, 'info', 'VIP motorcade inbound', 'Convoy of 7 vehicles on Hadayek Al Ahram Rd, ETA 4 min. Hadayek Gate VIP lane reserved.', 'transport', 'P2'],
      [.15, 'warn', 'Rolling closure on Hadayek Al Ahram Rd', 'Traffic held for 12 min; signage diverting to the Giza Gate (P1).', 'transport', 'P1', ['CAM-GTE-06', 'Vehicle detected', 'info']],
      [.5, 'info', 'Motorcade through Hadayek Gate', 'ANPR verified 7/7 plates; ceremonial route on the central axis secured.', 'security', 'hotels', ['CAM-GTE-05', 'Vehicle detected', 'info']],
      [.86, 'ok', 'VIP arrived: Royal suite secured', 'Closure lifted and traffic recovering. Protocol team on standby for departure.', 'hotels', 'hotels']] },
  { id: 'leak', name: 'Water main leak', icon: 'water', tone: 'warn', dur: 80, go: () => N.go('water'), goLbl: 'Water',
    desc: 'A DN400 water main bursts under the Retail & Dining District. Smart meters spot the loss, valves isolate it and a crew repairs it.',
    tags: ['Water', 'Pressure', 'Valves', 'Field crew'], phases: ['Leak detected', 'Isolation & repair', 'Restored'],
    apply(S, k, p) { const loss = k * (1 - sm(.27, .36, p)); S.waterFlow *= 1 + .42 * loss; },
    metrics: (S, p) => [['Network flow', F.int(S.waterFlow) + ' m³/h', p < .3 ? 'warn' : ''], ['Pressure', p < .28 ? (4.2 - 1.6 * SC.k(p)).toFixed(1) + ' bar' : p < .82 ? '3.9 bar · rerouted' : '4.3 bar', p < .28 ? 'crit' : p < .82 ? 'warn' : 'ok'], ['Valve V-14', p < .28 ? 'Open' : p < .82 ? 'Closed' : 'Re-opened'], ['Crew W-3', p < .3 ? 'Dispatching' : p < .45 ? 'En route' : p < .82 ? 'Repairing' : 'Done']],
    steps: [[.02, 'warn', 'Pressure drop on DN400 main: Retail District', 'Smart meters show 22% unaccounted flow; pressure falling to 2.6 bar near valve V-14.', 'water', 'retail'],
      [.28, 'info', 'Valve V-14 closed automatically', 'Section isolated in 40 s and supply rerouted through the ring main. 6 restaurants on reduced pressure.', 'water', 'retail'],
      [.45, 'info', 'Repair crew W-3 on site', 'Excavation started; estimated repair time 2 h.', 'maintenance', 'retail'],
      [.85, 'ok', 'Water main restored', 'Pressure back to 4.3 bar; 38 m³ lost and logged to the water balance.', 'water', 'retail']] },
  { id: 'medical', name: 'Medical emergency', icon: 'alert', tone: 'crit', dur: 75, go: () => N.cctv.open('CAM-ENT-02'), goLbl: 'Open camera',
    desc: 'A visitor collapses in the Entertainment Park. First responders and ambulance AMB-2 are dispatched while CCTV guides the crew.',
    tags: ['Emergency', 'CCTV', 'Ambulance'], phases: ['Call received', 'Response & treatment', 'Transfer'],
    apply(S, k) { SC.cong = { axis: .12 * k }; },
    metrics: (S, p, el) => [['Status', p < .45 ? 'Ambulance en route' : p < .62 ? 'Treating on scene' : p < .9 ? 'To medical center' : 'Handed over', p < .62 ? 'crit' : 'ok'], ['Response time', mmss(Math.min(el, .45 * 75))], ['Unit', 'AMB-2 · 2 medics'], ['Camera', 'CAM-ENT-02']],
    steps: [[.02, 'crit', 'Medical emergency: Entertainment Park', 'Visitor collapsed near the Sky Wheel queue. First-aid team F-1 on scene in 90 s.', 'security', 'A1', ['CAM-ENT-02', 'Group / crowd forming', 'info']],
      [.1, 'info', 'Ambulance AMB-2 dispatched', 'Service road cleared; ETA 3 min.', 'transport', 'A1'],
      [.5, 'info', 'Patient stabilised on scene', 'Medics on site; stewards diverting the queue around the area.', 'security', 'A1'],
      [.9, 'ok', 'Patient at NEVERA Medical Center', 'Handover complete and incident report filed.', 'security', 'A1']] },
  { id: 'fireworks', name: 'Lagoon fireworks show', icon: 'star', tone: 'ok', dur: 60, go: () => N.go('overview'), goLbl: 'Watch',
    desc: 'A fountain and fireworks show over the Central Lagoon draws spectators to the waterfront.',
    tags: ['Crowds', 'Entertainment', 'Fountain'], phases: ['Crowd gathering', 'Show', 'Dispersal'],
    apply(S, k) { const d = zadd(S, 'lake', 1, 2600 * k) + zadd(S, 'park', 1, 500 * k) + zadd(S, 'retail', 1, 400 * k); people(S, d); },
    metrics: S => [['Lake plaza', F.pct(Z(S, 'lake').occ), Z(S, 'lake').occ >= .85 ? 'warn' : 'ok'], ['Spectators', F.int(Z(S, 'lake').count)], ['Fountain', 'Show mode']],
    steps: [[.02, 'info', 'Fireworks show at the Central Lagoon', 'Fountain show and fireworks start in 2 min. Promenade lighting dimmed; drones holding outside the show box.', 'events', 'A8'],
      [.88, 'ok', 'Fireworks show complete', 'Spectators dispersing via the north and south promenades.', 'events', 'A8']] },
];
const byId = id => LIST.find(s => s.id === id);

/* ---------- state & intensity ---------- */
SC.k = p => sm(0, .18, p) * (1 - sm(.78, 1, p));
SC.p = () => SC.active ? N.clamp(SC.active.el / SC.active.def.dur, 0, 1) : 0;
SC.vis = () => { const a = SC.active; if (!a) return null; const p = SC.p(); return { id: a.def.id, p, k: SC.k(p) }; };
SC.fw = S => { const out = []; const v = SC.vis(); if (v && v.id === 'fireworks' && v.p > .12 && v.p < .86) out.push({ at: 'A8', rate: 1.7 }); if (v && v.id === 'concert' && v.p > .7 && v.p < .9) out.push({ at: 'A6', rate: 1.9 });
  S = S || N.S(); if (S.h >= 21 && S.h < 21.12 && !out.length) out.push({ at: 'A8', rate: 1.2 }); return out; };

/* ---------- hooks into the core model ---------- */
const baseSnap = N.snapshot;
N.snapshot = () => { const S = baseSnap(); try { SC.apply(S); } catch (e) { console.error(e); } return S; };
const baseCong = N.congestion;
N.congestion = (road, S) => N.clamp(baseCong(road, S) + (SC.cong[road] || 0), 0, 1);
SC.apply = S => {
  if (SC.carry.day !== S.day.key) SC.carry = { day: S.day.key, arr: 0, rev: 0 };
  const a = SC.active; SC.cong = {};
  if (a) { const p = SC.p(); a.def.apply(S, SC.k(p), p); }
  if (SC.carry.arr) S.totalToday += SC.carry.arr;
  if (SC.carry.rev) { S.revTotal += SC.carry.rev; S.revNow.ticket += SC.carry.rev; }
  const zc = id => Z(S, id).count; S.entActivity = (zc('park') + zc('sl') + zc('sports') + zc('lake')) / (12000 + 2500 + 7000 + 5000);
};

/* ---------- alerts ---------- */
function raise(a, st) {
  const S = N.S(); const al = { id: 'scn-' + a.def.id + '-' + Math.random().toString(36).slice(2, 7), at: S.h, sev: st[1], title: st[2], body: st[3], module: st[4], fac: st[5], read: false, key: 'scn-' + a.def.id + st[0], scn: a.def.id };
  N.alerts.unshift(al); a.alerts.push(al); N.emit('alert', al);
  if (st[6] && N.cctv && N.cctv.raise) N.cctv.raise(st[6][0], st[6][1], st[6][2]);
}

/* ---------- start / stop ---------- */
SC.start = (id, auto) => {
  const def = byId(id); if (!def) return; if (SC.active) SC.stop(true);
  SC.active = { def, el: 0, fired: new Set(), alerts: [], auto: !!auto }; SC.lastId = id;
  if (def.cam && N.cctv) { const c = N.cctv.cams.find(x => x.id === def.cam); if (c) c.motionUntil = performance.now() + def.dur * 1000; }
  bar(); N.tickNow && N.tickNow(); drawPop(); N.emit('scenario', { id, state: 'start' });
};
SC.stop = silent => {
  const a = SC.active; if (!a) return; a.alerts.forEach(x => { if (x.sev === 'crit' || x.sev === 'warn') x.resolved = true; });
  SC.active = null; SC.cong = {}; N.tickNow && N.tickNow();
  if (!silent) { const b = barEl(); b.classList.add('done'); b.querySelector('[data-sb-sub]').textContent = 'Scenario complete · systems recovered'; b.querySelector('.sb-prog i').style.width = '100%'; setTimeout(() => { if (!SC.active) { b.classList.remove('on', 'done'); mainOn(false); } }, 4200); }
  else { barEl().classList.remove('on', 'done'); mainOn(false); }
  drawPop(); schedule(); N.emit('scenario', { id: a.def.id, state: 'end' });
};

/* ---------- run loop (real time, pauses with the simulation) ---------- */
let lastT = performance.now(), nextAuto = 0;
const schedule = first => { nextAuto = performance.now() + (first ? 45000 : (160 + Math.random() * 120) * 1000); };
setInterval(() => {
  const now = performance.now(), dt = (now - lastT) / 1000; lastT = now;
  const a = SC.active;
  if (a) {
    if (!N.SIM.paused) a.el += dt; const p = SC.p();
    a.def.steps.forEach((st, i) => { if (p >= st[0] && !a.fired.has(i)) { a.fired.add(i); raise(a, st); } });
    updBar(); if (p >= 1) SC.stop();
  } else if (SC.auto && !(N.intro && N.intro.open) && document.getElementById('view')) {
    if (!nextAuto) schedule(true);
    else if (now > nextAuto) { const pool = LIST.filter(s => s.id !== SC.lastId); SC.start(pool[Math.floor(Math.random() * pool.length)].id, true); }
  }
  const pop = document.getElementById('pScn'); if (pop && pop.classList.contains('open')) updPopFoot();
}, 250);
SC.setAuto = on => { SC.auto = on; ls('nevera-auto-events', on ? 'on' : 'off'); if (on) schedule(true); drawPop(); };
SC.nextIn = () => SC.auto && !SC.active && nextAuto ? Math.max(0, (nextAuto - performance.now()) / 1000) : null;

/* ---------- live banner ---------- */
function barEl() {
  let b = document.getElementById('scnBar'); if (b) return b;
  b = document.createElement('div'); b.id = 'scnBar'; b.className = 'scn-bar';
  b.innerHTML = `<div class="sb-ic"></div><div class="sb-t"><small data-sb-sub></small><b data-sb-name></b></div><div class="sb-m" data-sb-m></div>
    <div class="sb-r"><span class="sb-time" data-sb-time></span><button class="btn sm" data-sb-go></button><button class="icon-btn sb-x" data-sb-stop title="Stop scenario">${I('close')}</button></div><div class="sb-prog"><i></i></div>`;
  const tb = document.querySelector('.topbar'); if (tb) tb.after(b); else document.body.appendChild(b);
  b.querySelector('[data-sb-stop]').onclick = () => SC.stop(true);
  b.querySelector('[data-sb-go]').onclick = () => SC.active && SC.active.def.go();
  return b;
}
const mainOn = on => { const m = document.querySelector('.main'); if (m) m.classList.toggle('scn-on', on); setTimeout(() => { const v = N.views[N.state.view], h = document.querySelector('#view > *'); if (v && v.resize && h) v.resize(h); }, 500); };
function bar() { const a = SC.active; const b = barEl(); b.className = 'scn-bar on tone-' + a.def.tone; mainOn(true); b.querySelector('.sb-ic').innerHTML = I(a.def.icon); b.querySelector('[data-sb-name]').textContent = a.def.name; b.querySelector('[data-sb-go]').innerHTML = a.def.goLbl + ' ' + I('send'); updBar(); }
function updBar() {
  const a = SC.active; if (!a) return; const b = barEl(); const p = SC.p(); const ph = p < .18 ? 0 : p < .78 ? 1 : 2;
  b.querySelector('[data-sb-sub]').innerHTML = `<span class="sb-live"></span>${a.auto ? 'Auto event' : 'Live'} · ${ph + 1}/3 ${a.def.phases[ph]}`;
  b.querySelector('.sb-prog i').style.width = (p * 100).toFixed(1) + '%';
  b.querySelector('[data-sb-time]').textContent = `${mmss(a.el)} / ${mmss(a.def.dur)}`;
  const m = a.def.metrics(N.S(), p, a.el).map(([l, v, s]) => `<span class="sb-k ${s || ''}"><small>${l}</small><b>${v}</b></span>`).join('');
  const mm = b.querySelector('[data-sb-m]'); if (mm._v !== m) { mm._v = m; mm.innerHTML = m; }
}

/* ---------- launcher popover ---------- */
function btnState() { const b = document.getElementById('gScn'); if (b) { b.classList.toggle('auto', !!SC.auto); b.classList.toggle('live', !!SC.active); b.title = SC.active ? 'Scenario running: ' + SC.active.def.name : 'Live scenarios'; } }
function drawPop() {
  btnState(); const pop = document.getElementById('pScn'); if (!pop) return; const a = SC.active;
  pop.innerHTML = `<div class="pop-h"><span>Live scenarios</span><span class="chip info nodot">Simulation</span></div>
    <div class="scn-intro muted small">Run an event and watch it ripple through visitors, energy, weather, traffic, CCTV and alerts in every module.</div>
    <div class="scn-list">${LIST.map(s => { const on = a && a.def.id === s.id; return `<div class="scn-card ${on ? 'on' : ''} tone-${s.tone}"><div class="scn-ic">${I(s.icon)}</div><div class="scn-b"><b>${s.name}</b><p>${s.desc}</p><div class="scn-tags">${s.tags.map(t => `<span>${t}</span>`).join('')}<em>≈ ${Math.round(s.dur / 6) / 10} min</em></div></div>
      <button class="btn sm ${on ? '' : 'primary'}" data-scn="${s.id}">${on ? I('pause') + 'Stop' : I('play') + 'Run'}</button></div>`; }).join('')}</div>
    <div class="scn-foot"><div><b>Auto events</b><small data-scn-next></small></div><button class="toggle ${SC.auto ? 'on' : ''}" data-scn-auto></button></div>`;
  pop.querySelectorAll('[data-scn]').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.scn; if (SC.active && SC.active.def.id === id) SC.stop(true); else { SC.start(id); pop.classList.remove('open'); } });
  pop.querySelector('[data-scn-auto]').onclick = e => { e.stopPropagation(); SC.setAuto(!SC.auto); };
  updPopFoot();
}
function updPopFoot() { const el = document.querySelector('[data-scn-next]'); if (!el) return; const n = SC.nextIn(); el.textContent = !SC.auto ? 'Off: run scenarios manually' : SC.active ? 'Event running now' : n != null ? `Next random event in ${mmss(n)}` : 'Random events every 3–5 min'; }
SC.mountUI = () => {
  const btn = document.getElementById('gScn'), pop = document.getElementById('pScn'); if (!btn || !pop) return;
  btn.onclick = e => { e.stopPropagation(); const open = !pop.classList.contains('open'); N.$$('.pop').forEach(x => x.classList.remove('open')); pop.classList.toggle('open', open); if (open) { drawPop(); const r = btn.getBoundingClientRect(), tr = btn.parentElement.getBoundingClientRect(); pop.style.right = 'auto'; pop.style.left = Math.max(8, Math.min(r.left - tr.left - 20, tr.width - 482)) + 'px'; } };
  btnState();
  pop.addEventListener('click', e => e.stopPropagation());
};
SC.button = () => `<button class="scn-btn" id="gScn" title="Live scenarios">${I('play')}<span>Scenarios</span><i></i></button><div class="pop scn-pop" id="pScn"></div>`;
})();
