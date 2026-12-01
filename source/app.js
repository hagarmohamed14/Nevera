/* NEVERA — app shell, router, global controls, live loop */
(function () {
const F = N.F, I = N.icon, UI = N.ui, D = N.D, V = N.views;
const NAV = [
  ['Command', [['overview', '01', 'Overview', 'overview'], ['twin', '02', '3D Digital Twin', 'twin'], ['ai', '17', 'Central Operation Center', 'ai']]],
  ['Tourism & Experience', [['visitors', '03', 'Tourism & Visitors', 'visitors'], ['hotels', '04', 'Hotels & Hospitality', 'hotel'], ['restaurants', '05', 'Restaurants & F&B', 'dining'], ['entertainment', '06', 'Entertainment', 'ent'], ['events', '16', 'Events & Operations', 'events']]],
  ['Mobility & Safety', [['transport', '07', 'Transport & Mobility', 'transport'], ['security', '12', 'Security & Safety', 'security'], ['cctv', 'CC', 'CCTV Surveillance', 'cam']]],
  ['Utilities & Sustainability', [['energy', '08', 'Energy Management', 'energy'], ['water', '09', 'Water Management', 'water'], ['environment', '10', 'Environment', 'env'], ['waste', '11', 'Waste Management', 'waste']]],
  ['Business', [['maintenance', '13', 'Maintenance & FM', 'maint'], ['finance', '14', 'Finance & BI', 'finance'], ['hr', '15', 'Staff & HR', 'staff']]],
];
const ALL = NAV.flatMap(g => g[1]);
const logo = `<svg width="38" height="38" viewBox="0 0 40 40"><defs><linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#E3C894"/><stop offset="1" stop-color="#A8864F"/></linearGradient></defs><path d="M20 3 L36 33 H4 Z" fill="none" stroke="url(#lg)" stroke-width="1.6"/><path d="M20 3 V33 M14 33 L20 14 L26 33" stroke="url(#lg)" stroke-width="1.3" fill="none"/><path d="M8 37 H32" stroke="#28B7C5" stroke-width="1.6" stroke-linecap="round"/><circle cx="20" cy="3" r="1.6" fill="#55DCE8"/></svg>`;

function shell() {
  document.body.innerHTML = `<div id="app">
  <aside class="sidebar"><div class="brand">${logo}<div class="bt"><b>NEVERA</b><span>Cairo · Smart OS</span></div></div>
    <nav class="nav">${NAV.map(([g, items]) => `<div class="nav-group">${g}</div>${items.map(([id, ix, l, ic]) => `<a href="#${id}" data-nav="${id}" title="${l}"><span class="ix">${ix}</span>${I(ic)}<span class="lbl">${l}</span>${id === 'ai' ? '<span class="badge-dot" data-live="navAlerts"></span>' : ''}</a>`).join('')}`).join('')}</nav>
    <div class="side-foot"><span class="live-dot" style="color:var(--ok)"></span><span class="sf-t">Digital twin synced · <span data-live="sim"></span></span></div><div class="side-partner" title="Technology partners: Schneider Electric · AVEVA"><small>Technology partners</small><div class="partners">${UI.logo('se')}<i class="pw-sep"></i>${UI.logo('aveva')}</div></div></aside>
  <div class="main">
    <header class="topbar">
      <button class="icon-btn" id="tgSide" title="Collapse menu">${I('menu')}</button>
      <div class="search">${I('search')}<input id="gsearch" placeholder="Search facilities, modules, KPIs…" autocomplete="off"><kbd>/</kbd><div class="search-res" id="sres"></div></div>
      <select class="sel" id="gRange" title="Date range"><option value="today">Today</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="12m">Last 12 months</option></select>
      <select class="sel" id="gZone" title="Location filter"><option value="all">All zones</option>${D.zones.map(z => `<option value="${z.id}">${z.short}</option>`).join('')}</select>
      <div class="speed" id="gSpeed" title="Simulation speed">${[[0, I('pause').replace('<svg', '<svg style="width:12px;height:12px;stroke:currentColor"')], [1, 'Live'], [60, '×60'], [600, '×600'], [3600, '×3600']].map(([v, l]) => `<button data-s="${v}" class="${v === 1 ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${N.scn.button()}
      <div class="clock"><b data-live="clock"></b><small data-live="clockDate"></small></div>
      <button class="sys-pill" id="gSys"><i></i><span data-live="sysTxt"></span></button>
      <div class="theme-switch" id="gTheme"><button data-t="light">${I('sun')}Day</button><button data-t="dark">${I('moon')}Night</button></div>
      <button class="icon-btn" id="gBell" title="Notifications">${I('bell')}<span class="cnt" data-live="unread"></span></button>
      <button class="icon-btn" id="gExport" title="Export reports">${I('export')}</button>
      <button class="icon-btn" id="gFull" title="Full screen">${I('full')}</button>
      <button class="icon-btn" id="gSet" title="Settings">${I('settings')}</button>
      <button class="avatar" id="gUser" title="User profile">OD</button>
      <div class="pop" id="pNotif"><div class="pop-h"><span>Notifications</span><button class="btn sm" id="nRead">Mark all read</button></div><div class="pop-b" id="nList"></div></div>
      <div class="pop" id="pUser" style="width:280px"><div class="pop-h"><span>Operations Director</span><span class="chip info nodot">Demo</span></div><div class="pop-b" style="padding:12px 14px"><div class="muted small">Role-based access · Full platform</div><div class="divider"></div><div class="row"><span>Shift</span><b>Day control room</b></div><div class="row"><span>Permissions</span><b>Admin · all modules</b></div><div class="row"><span>Language</span><b>English / العربية</b></div><div class="divider"></div><button class="btn sm" id="uSet">${I('settings')}Preferences</button></div></div>
    </header>
    <main id="view"></main>
  </div></div>
  <div class="scrim" id="scrim"></div>
  <aside class="drawer" id="drawer"><div class="drawer-h"><div style="flex:1"><h2></h2><p></p></div><button class="icon-btn" data-close>${I('close')}</button></div><div class="drawer-b"></div></aside>
  <div class="modal" id="modal"><div class="pop-h"><span></span><button class="icon-btn" data-close style="width:30px;height:30px">${I('close')}</button></div><div class="pop-b"></div></div>
  <div id="toasts"></div><div id="tip"></div>`;
}

/* ---------- live keys (global) ---------- */
Object.assign(N.live, {
  clock: S => F.hm(S.h) + ':' + String(S.loc.getUTCSeconds()).padStart(2, '0'), clockDate: S => `${N.DOW[S.loc.getUTCDay()].slice(0, 3)} ${S.loc.getUTCDate()} ${N.MON[S.loc.getUTCMonth()]} ${S.loc.getUTCFullYear()} · Cairo${N.SIM.speed !== 1 ? ' · SIM ×' + N.SIM.speed : ''}`,
  sysTxt: S => N.alerts.some(a => !a.resolved && a.sev === 'crit') ? 'Operational · 1 critical' : 'All systems operational', unread: S => { const n = N.alerts.filter(a => !a.read).length; return n ? String(n) : ''; },
  navAlerts: S => String(N.alerts.filter(a => !a.resolved && (a.sev === 'crit' || a.sev === 'warn')).length),
});

/* ---------- router ---------- */
let cur = null, curId = null;
N.go = id => { if (location.hash !== '#' + id) location.hash = id; else route(); };
function route() {
  const id = (location.hash || '#overview').slice(1).split('/')[0]; const v = V[id] ? id : 'overview';
  if (cur && cur.unmount) cur.unmount(); N.charts.hide(); UI.closeDrawer(); N.tables = [];
  const root = N.$('#view'); curId = v; cur = V[v]; N.state.view = v;
  root.className = cur.flush ? 'flush' : ''; root.scrollTop = 0; root.innerHTML = `<div class="view-enter">${cur.render()}</div>`;
  N.$$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === v));
  const host = root.firstElementChild; bindCommon(host); cur.mount && cur.mount(host); UI.updateLive(N.S());
  N.motion && N.motion.enter(host); if (!(N.intro && N.intro.open)) { try { localStorage.setItem('nevera-last', v); } catch (e) { } }
  const t = ALL.find(x => x[0] === v); document.title = `NEVERA · ${t ? t[2] : 'Overview'}`;
}
function bindCommon(root) { root.querySelectorAll('[data-go]').forEach(e => e.addEventListener('click', ev => { ev.stopPropagation(); N.go(e.dataset.go); })); }
N.rerender = () => route();

/* ---------- tick ---------- */
let lastAlertCount = 0;
N.tickNow = () => {
  const S = N.snapshot(); N.evalRules(S);
  if (N.state.autoTheme) { const want = (S.h >= S.w.sunset + .3 || S.h < S.w.sunrise - .2) ? 'dark' : 'light'; if (want !== N.state.theme) setTheme(want); }
  UI.updateLive(S);
  try { cur && cur.update && cur.update(N.$('#view').firstElementChild, S); } catch (e) { console.error(e); }
  N.twin.tick();
  if (N.$('#pNotif').classList.contains('open')) renderNotifs();
};
N.on('alert', a => { if (a.sev === 'ok') return; UI.toast(a.sev, a.title, a.body, () => openAlert(a)); });
function openAlert(a) { a.read = true; const map = { visitors: 'visitors', transport: 'transport', energy: 'energy', water: 'water', maintenance: 'maintenance', security: 'security', events: 'events', hotels: 'hotels', environment: 'environment' }; N.go(map[a.module] || 'ai'); if (a.fac) setTimeout(() => N.openFacility(a.fac), 350); }
N.setSpeed = s => { if (s === 0) { N.SIM.paused = !N.SIM.paused; } else { N.SIM.paused = false; N.SIM.speed = s; } N.$$('#gSpeed button').forEach(b => b.classList.toggle('on', (+b.dataset.s === 0 && N.SIM.paused) || (!N.SIM.paused && +b.dataset.s === N.SIM.speed))); };

/* ---------- theme ---------- */
function setTheme(t) { N.state.theme = t; document.documentElement.dataset.theme = t; N.$$('#gTheme button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); N.twin.setTheme(t); try { localStorage.setItem('nevera-theme', t); } catch (e) { } if (curId === 'overview' || curId === 'twin') { if (curId === 'overview') route(); } else if (cur && cur.resize) cur.resize(N.$('#view').firstElementChild); }
N.setTheme = setTheme;

/* ---------- search ---------- */
function searchIndex() {
  const idx = ALL.map(([id, ix, l, ic]) => ({ t: l, s: 'Module ' + ix, ic, go: () => N.go(id) }));
  D.zones.forEach(z => idx.push({ t: z.name, s: 'Zone', ic: 'pin', go: () => { N.go('visitors'); setTimeout(() => N.openZone(z.id), 300); } }));
  D.hotels.forEach(h => idx.push({ t: h.name, s: 'NEVERA hotel · ' + h.stars, ic: 'hotel', go: () => { N.go('hotels'); setTimeout(() => N.openFacility(h.id), 300); } }));
  D.restaurants.forEach(r => idx.push({ t: r.name, s: 'Restaurant · ' + r.type, ic: 'dining', go: () => { N.go('restaurants'); setTimeout(() => N.openFacility(r.id), 300); } }));
  D.attractions.forEach(a => idx.push({ t: a.name, s: 'Attraction · ' + a.type, ic: 'ent', go: () => { N.go('entertainment'); setTimeout(() => N.openFacility(a.id), 300); } }));
  [...D.extHotels, ...D.extRestaurants, ...D.heritage].forEach(x => idx.push({ t: x.name, s: 'External · context', ic: 'pin', go: () => N.openFacility(x.id) }));
  D.tech.forEach(x => idx.push({ t: x.name, s: 'Infrastructure', ic: 'settings', go: () => { N.go(x.cat === 'energy' ? 'energy' : x.cat === 'utility' ? 'water' : x.cat === 'emergency' ? 'security' : 'maintenance'); } }));
  D.parking.forEach(x => idx.push({ t: x.name, s: 'Parking', ic: 'car', go: () => { N.go('transport'); setTimeout(() => N.openFacility(x.id), 300); } }));
  D.fleet.forEach(v => idx.push({ t: v.id + ' · ' + v.type, s: 'Vehicle', ic: 'transport', go: () => { N.go('transport'); setTimeout(() => N.openVehicle(v.id), 300); } }));
  N.cctv.cams.forEach(c => idx.push({ t: c.id + ' · ' + c.name, s: 'CCTV · ' + N.cctv.ZONES.find(z => z.id === c.zone).name, ic: 'cam', go: () => N.cctv.open(c.id) }));
  N.cctv.ZONES.forEach(z => idx.push({ t: 'CCTV · ' + z.name, s: 'Security zone ' + z.no, ic: 'security', go: () => N.cctv.openZone(z.id) }));
  N.events.forEach(e => idx.push({ t: e.name, s: 'Event · ' + e.type, ic: 'events', go: () => { N.go('events'); setTimeout(() => N.openEvent(e.id), 300); } }));
  [['Energy consumption', 'energy'], ['Solar production', 'energy'], ['Battery storage', 'energy'], ['Hotel occupancy', 'hotels'], ['RevPAR / ADR', 'hotels'], ['Leak detection', 'water'], ['Air quality AQI', 'environment'], ['Carbon emissions', 'environment'], ['Smart bins', 'waste'], ['CCTV cameras', 'cctv'], ['Work orders', 'maintenance'], ['Profit & loss', 'finance'], ['Payroll', 'hr'], ['Ticket sales', 'visitors'], ['Crowd prediction', 'visitors'], ['What-if simulator', 'ai'], ['Parking occupancy', 'transport'], ['Food waste', 'restaurants'], ['Events calendar', 'events']].forEach(([t, m]) => idx.push({ t, s: 'KPI / feature', ic: 'gauge', go: () => N.go(m) }));
  return idx;
}
function bindSearch() {
  const inp = N.$('#gsearch'), res = N.$('#sres'); let idx = null, hl = 0, list = [];
  const draw = () => { const q = inp.value.trim().toLowerCase(); if (!q) { res.classList.remove('open'); return; } idx = idx || searchIndex(); list = idx.filter(x => (x.t + ' ' + x.s).toLowerCase().includes(q)).slice(0, 12); hl = 0;
    res.innerHTML = list.length ? list.map((x, i) => `<div class="sr ${i === hl ? 'hl' : ''}" data-i="${i}">${I(x.ic)}<span>${x.t.replace(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i'), '<b style="color:var(--cyan)">$1</b>')}</span><small>${x.s}</small></div>`).join('') : '<div class="empty">No results</div>'; res.classList.add('open');
    res.querySelectorAll('.sr').forEach(s => s.addEventListener('mousedown', e => { e.preventDefault(); pickIt(+s.dataset.i); })); };
  const pickIt = i => { const x = list[i]; if (!x) return; res.classList.remove('open'); inp.value = ''; inp.blur(); x.go(); };
  inp.addEventListener('input', draw); inp.addEventListener('blur', () => setTimeout(() => res.classList.remove('open'), 150));
  inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { hl = (hl + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length; res.querySelectorAll('.sr').forEach((s, i) => s.classList.toggle('hl', i === hl)); e.preventDefault(); } if (e.key === 'Enter') pickIt(hl); if (e.key === 'Escape') { res.classList.remove('open'); inp.blur(); } });
  document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); inp.focus(); } if (e.key === 'Escape') { UI.closeDrawer(); N.$$('.pop').forEach(p => p.classList.remove('open')); } });
}

/* ---------- notifications / settings / export ---------- */
function renderNotifs() { N.$('#nList').innerHTML = N.alerts.slice(0, 40).map((a, i) => `<div class="notif ${a.read ? '' : 'unread'}" data-i="${i}"><div class="li" style="padding:0;border:0;width:100%"><div class="ic ${a.sev}">${I(a.sev === 'ok' ? 'check' : a.sev === 'info' ? 'info' : 'alert')}</div><div style="min-width:0;flex:1"><div class="nt">${a.title} ${a.resolved ? UI.chip('neu', 'Resolved') : ''}</div><small>${a.body}</small></div><div class="lr">${F.hm(a.at)}</div></div></div>`).join('') || '<div class="empty">No notifications</div>';
  N.$$('#nList .notif').forEach(n => n.addEventListener('click', () => { const a = N.alerts[+n.dataset.i]; N.$('#pNotif').classList.remove('open'); openAlert(a); })); }
function settings() {
  UI.modal('Settings', `<div class="row"><div><b>Appearance</b><div class="muted small">Day uses the daylight masterplan photo; Night uses the illuminated view.</div></div><div class="theme-switch" id="sTh"><button data-t="light" class="${N.state.theme === 'light' ? 'on' : ''}">${I('sun')}Day</button><button data-t="dark" class="${N.state.theme === 'dark' ? 'on' : ''}">${I('moon')}Night</button></div></div>
    <div class="row"><div><b>Auto day/night</b><div class="muted small">Follow the simulation clock (sunset 16:58, sunrise 06:20)</div></div><button class="toggle ${N.state.autoTheme ? 'on' : ''}" id="sAuto"></button></div>
    <div class="row"><div><b>Simulation speed</b><div class="muted small">Time-lapse the whole destination</div></div><select class="sel" id="sSpd">${[[1, 'Real time'], [60, '1 min / s'], [600, '10 min / s'], [3600, '1 hour / s']].map(([v, l]) => `<option value="${v}" ${N.SIM.speed === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="row"><div><b>Intro video</b><div class="muted small">Plays the NEVERA flythrough before the dashboard opens</div></div><div class="flex" style="gap:8px"><button class="btn sm" id="sIntroPlay">${I('play')}Play now</button><button class="toggle ${N.intro.enabled() ? 'on' : ''}" id="sIntro" title="Show intro on start"></button></div></div>
    <div class="row"><div><b>Auto events</b><div class="muted small">Random live scenarios every 3–5 min (concerts, heatwave, outages, sandstorms…)</div></div><button class="toggle ${N.scn.auto ? 'on' : ''}" id="sAutoEv"></button></div>
    <div class="row"><div><b>Reduce motion</b><div class="muted small">Pause hero animation & Ken Burns effect</div></div><button class="toggle ${N.state.motion ? '' : 'on'}" id="sMot"></button></div>
    <div class="divider"></div><b>Data integration</b><p class="muted small" style="margin:4px 0 8px">Every module reads from a shared data model. Swap each simulated source for a live connector:</p>
    <table class="tbl"><tbody>${[['Visitor counters & ticketing', 'REST / webhook'], ['Hotel PMS (Opera/Protel)', 'HTNG / REST'], ['POS & inventory', 'REST'], ['BMS / SCADA / smart meters', 'BACnet · Modbus · MQTT'], ['Solar inverters & BESS', 'Modbus TCP · IEC 61850'], ['Water meters & SCADA', 'MQTT · DNP3'], ['CCTV / VMS', 'ONVIF · RTSP'], ['Fleet telematics', 'GTFS-RT · MQTT'], ['ERP / finance', 'OData · REST'], ['HRIS & rostering', 'REST']].map(r => `<tr><td>${r[0]}</td><td class="muted">${r[1]}</td><td>${UI.chip('warn', 'Simulated')}</td></tr>`).join('')}</tbody></table>`, m => {
    m.querySelectorAll('#sTh button').forEach(b => b.onclick = () => { m.querySelectorAll('#sTh button').forEach(x => x.classList.toggle('on', x === b)); N.state.autoTheme = false; m.querySelector('#sAuto').classList.remove('on'); setTheme(b.dataset.t); });
    m.querySelector('#sAuto').onclick = e => { N.state.autoTheme = !N.state.autoTheme; e.target.classList.toggle('on', N.state.autoTheme); N.tickNow(); };
    m.querySelector('#sSpd').onchange = e => N.setSpeed(+e.target.value);
    m.querySelector('#sIntro').onclick = e => { const on = !N.intro.enabled(); N.intro.setEnabled(on); e.currentTarget.classList.toggle('on', on); };
    m.querySelector('#sIntroPlay').onclick = () => { UI.closeDrawer(); N.intro.show(); };
    m.querySelector('#sAutoEv').onclick = e => { N.scn.setAuto(!N.scn.auto); e.currentTarget.classList.toggle('on', N.scn.auto); };
    m.querySelector('#sMot').onclick = e => { N.state.motion = !N.state.motion; e.target.classList.toggle('on', !N.state.motion); document.body.classList.toggle('reduce', !N.state.motion); };
  });
}
function exportDlg() {
  const S = N.S(); const t = ALL.find(x => x[0] === curId);
  UI.modal('Export reports', `<p class="muted" style="margin-top:0">Current view: <b>${t ? t[2] : 'Overview'}</b> · all exports are labelled DEMO / SIMULATED.</p>
    <div class="row"><span>Tables in this view (${N.tables.length})</span><button class="btn sm" id="xT" ${N.tables.length ? '' : 'disabled'}>${I('export')}CSV</button></div>
    <div class="row"><span>KPI snapshot — all modules</span><button class="btn sm" id="xK">${I('export')}JSON</button></div>
    <div class="row"><span>Printable report / PDF</span><button class="btn sm" id="xP">${I('export')}Print</button></div>`, m => {
    m.querySelector('#xT').onclick = () => N.tables.forEach(tb => UI.csv(tb.name, tb.cfg.cols, tb.cfg.rows));
    m.querySelector('#xK').onclick = () => { const snap = { platform: 'NEVERA Smart Destination OS', data: 'DEMO / SIMULATED', time: S.loc.toISOString().replace('Z', '') + ' (Cairo)', visitors: { today: Math.round(S.totalToday), inside: Math.round(S.inside), forecast: S.day.VDAY }, hotels: { occupancy: +S.hotelOcc.toFixed(3), rooms: S.hotelRooms }, energy: { demand_kW: Math.round(S.load), solar_kW: Math.round(S.solar), grid_kW: Math.round(S.grid), battery_soc: +S.soc.toFixed(3), today_MWh: +(S.eToday / 1000).toFixed(1) }, water: { today_m3: Math.round(S.waterToday) }, revenue: { today_usd: Math.round(S.revTotal), by_sector: Object.fromEntries(Object.entries(S.revNow).map(([k, v]) => [k, Math.round(v)])) }, sustainability_score: S.sScore, zones: S.zones.map(z => ({ id: z.id, count: z.count, utilisation: +z.occ.toFixed(3) })), alerts: N.alerts.filter(a => !a.resolved).map(a => ({ severity: a.sev, title: a.title })) };
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' })); a.download = 'nevera-kpi-snapshot.json'; a.click(); UI.toast('ok', 'KPI snapshot exported', 'JSON · all modules'); };
    m.querySelector('#xP').onclick = () => { UI.closeDrawer(); setTimeout(() => print(), 300); };
  });
}
function sysStatus() { UI.modal('System status', `<table class="tbl"><tbody>${[['Simulation engine', 'ok', 'Running · ' + (N.SIM.speed === 1 ? 'real time' : '×' + N.SIM.speed)], ['Digital twin (3D)', 'ok', 'WebGL renderer ready'], ['Smart meters', 'ok', '412 / 415 reporting'], (() => { const k = N.cctv.counts(); return ['CCTV network', k.offline ? 'warn' : 'ok', `${k.online} / ${k.total} online`]; })(), ['BMS / SCADA gateway', 'ok', 'Latency 140 ms (sim)'], ['Fleet telematics', 'ok', `${D.fleet.length} vehicles`], ['Water SCADA', 'warn', '1 leak investigation'], ['Ticketing & PMS', 'ok', 'Synced 1 s ago'], ['AI models', 'ok', 'Last retrain 03:00']].map(r => `<tr><td>${r[0]}</td><td>${UI.chip(r[1], r[1] === 'ok' ? 'Online' : 'Degraded')}</td><td class="muted">${r[2]}</td></tr>`).join('')}</tbody></table>`); }

/* ---------- boot ---------- */
function boot() {
  shell();
  let th = 'dark'; try { th = localStorage.getItem('nevera-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); } catch (e) { }
  N.state.theme = th; document.documentElement.dataset.theme = th; N.$$('#gTheme button').forEach(b => b.classList.toggle('on', b.dataset.t === th));
  const S = N.snapshot(); UI.initAlerts(S); N.evalRules(S);
  N.scn.mountUI(); const intro = N.intro && N.intro.enabled();
  N.$('#tgSide').onclick = () => { N.$('#app').classList.toggle('collapsed'); setTimeout(() => cur && cur.resize && cur.resize(N.$('#view').firstElementChild), 380); };
  N.$('#gTheme').onclick = e => { const b = e.target.closest('button'); if (b) { N.state.autoTheme = false; setTheme(b.dataset.t); } };
  N.$('#gSpeed').onclick = e => { const b = e.target.closest('button'); if (b) { N.setSpeed(+b.dataset.s); N.tickNow(); } };
  N.$('#gRange').onchange = e => { N.state.range = e.target.value; route(); };
  N.$('#gZone').onchange = e => { N.state.zone = e.target.value; route(); if (e.target.value !== 'all') UI.toast('info', 'Location filter applied', D.zoneById[e.target.value].name + ' · tables and maps filtered'); };
  const pop = id => { const p = N.$(id); const open = !p.classList.contains('open'); N.$$('.pop').forEach(x => x.classList.remove('open')); p.classList.toggle('open', open); return open; };
  N.$('#gBell').onclick = e => { e.stopPropagation(); if (pop('#pNotif')) renderNotifs(); };
  N.$('#nRead').onclick = () => { N.alerts.forEach(a => a.read = true); renderNotifs(); UI.updateLive(N.S()); };
  N.$('#gUser').onclick = e => { e.stopPropagation(); pop('#pUser'); }; N.$('#uSet').onclick = () => { N.$('#pUser').classList.remove('open'); settings(); };
  document.addEventListener('click', e => { if (!e.target.closest('.pop') && !e.target.closest('#gBell') && !e.target.closest('#gUser')) N.$$('.pop').forEach(p => p.classList.remove('open')); });
  N.$('#gSet').onclick = settings; N.$('#gExport').onclick = exportDlg; N.$('#gSys').onclick = sysStatus;
  N.$('#gFull').onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => UI.toast('warn', 'Full screen unavailable', 'Your browser blocked full-screen mode.')); else document.exitFullscreen(); };
  N.$('#scrim').onclick = UI.closeDrawer; N.$$('[data-close]').forEach(b => b.onclick = UI.closeDrawer);
  bindSearch(); window.addEventListener('hashchange', route);
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (cur && cur.resize) cur.resize(N.$('#view').firstElementChild); else route(); }, 220); });
  const welcome = () => UI.toast('info', 'NEVERA platform online', 'Demo mode: all data is simulated. Try the Scenarios button to trigger a live event.');
  if (intro) N.intro.show({ onDone: welcome });
  N.twin.setTheme(th); route(); N.tickNow(); setInterval(N.tickNow, 1000);
  if (!intro) setTimeout(welcome, 900);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
