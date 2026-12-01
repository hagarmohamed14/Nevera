/* NEVERA — UI kit: KPI, cards, tables, drawer, modal, toasts, site plan, alerts engine, live bindings */
(function () {
const UI = N.ui = {}; const F = N.F, I = N.icon, D = N.D;

/* ---------- small components ---------- */
UI.chip = (s, t) => `<span class="chip ${s}">${t}</span>`;
UI.status = s => ({ ok: UI.chip('ok', 'Normal'), warn: UI.chip('warn', 'Watch'), crit: UI.chip('crit', 'Critical'), info: UI.chip('info', 'Info') }[s] || UI.chip('neu', s));
UI.card = (title, body, o = {}) => `<div class="card ${o.cls || ''}" ${o.id ? `id="${o.id}"` : ''} ${o.style ? `style="${o.style}"` : ''}>${title ? `<div class="card-h"><h3>${title}</h3>${o.sub ? `<span class="sub">${o.sub}</span>` : ''}<div class="r">${o.right || ''}</div></div>` : ''}${body}</div>`;
UI.kpi = o => `<div class="card kpi ${o.go ? 'click' : ''}" ${o.go ? `data-go="${o.go}"` : ''} ${o.drill ? `data-drill="${o.drill}"` : ''}>
  <div class="kpi-l">${I(o.icon || 'info')}${o.label}</div>
  <div class="kpi-v num"><span ${o.live ? `data-live="${o.live}"` : ''}>${o.value != null ? o.value : '—'}</span>${o.unit ? `<small>${o.unit}</small>` : ''}</div>
  <div class="kpi-f"><span>${o.delta != null ? `<span class="delta ${o.dir || (String(o.delta).startsWith('−') || String(o.delta).startsWith('-') ? 'down' : 'up')}">${o.delta}</span> ` : ''}<span ${o.footLive ? `data-live="${o.footLive}"` : ''}>${o.foot || ''}</span></span>${o.spark ? N.charts.spark(o.spark, o.color || 's1') : ''}</div>
  ${o.bar != null ? `<div class="bar-mini"><i ${o.barLive ? `data-live-w="${o.barLive}"` : ''} style="width:${Math.min(100, o.bar * 100)}%;${o.barColor ? 'background:var(--' + o.barColor + ')' : ''}"></i></div>` : ''}</div>`;
UI.pageHead = (eyebrow, title, desc, tools = '') => `<div class="page-h"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div><div class="tools">${tools}<span class="demo-tag">Demo · Simulated data</span></div></div>`;
UI.seg = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(o => `<button data-v="${o[0]}" class="${o[0] === cur ? 'on' : ''}">${o[1]}</button>`).join('')}</div>`;
UI.bindSeg = (root, name, cb) => { const s = root.querySelector(`[data-seg="${name}"]`); if (!s) return; s.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; s.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); cb(b.dataset.v); }); };
UI.li = (sev, title, sub, right, icon) => `<div class="li"><div class="ic ${sev}">${I(icon || (sev === 'crit' ? 'alert' : sev === 'warn' ? 'alert' : sev === 'ok' ? 'check' : 'info'))}</div><div style="min-width:0"><div class="lt">${title}</div><small>${sub || ''}</small></div><div class="lr">${right || ''}</div></div>`;
UI.pbar = (v, c) => `<span class="pbar"><i style="width:${Math.min(100, v * 100)}%;${c ? 'background:var(--' + c + ')' : ''}"></i></span>`;
UI.occStatus = v => v >= .95 ? 'crit' : v >= .85 ? 'warn' : 'ok';
UI.stars = v => `<span class="gold">★</span> ${v.toFixed(1)}`;

/* ---------- partner logos ---------- */
UI.logo = (k, size = '') => k === 'aveva' ? `<span class="av-logo ${size}"><img src="${window.NEVERA_IMG.aveva}" alt="AVEVA"></span>` : `<span class="se-logo ${size}"><img src="${window.NEVERA_IMG.se}" alt="Schneider Electric"></span>`;
UI.poweredBy = (...ks) => `<span class="flex small muted powered">Powered by ${ks.map(k => UI.logo(k, 'sm')).join('<i class="pw-sep"></i>')}</span>`;

/* ---------- live bindings ---------- */
N.live = {};
UI.updateLive = S => {
  document.querySelectorAll('[data-live]').forEach(el => { const f = N.live[el.dataset.live]; if (f) { const v = f(S); if (el._v !== v) { el._v = v; el.innerHTML = v; } } });
  document.querySelectorAll('[data-live-w]').forEach(el => { const f = N.live[el.dataset.liveW]; if (f) el.style.width = Math.min(100, f(S) * 100) + '%'; });
};

/* ---------- tables ---------- */
N.tables = [];
UI.table = (el, cfg) => {
  if (!el) return; const st = { q: '', sort: cfg.sort || null, asc: cfg.asc || false, f: {} };
  const reg = { name: cfg.name || 'table', cfg, rows: () => cfg.rows }; N.tables.push(reg);
  el.innerHTML = `<div class="tbl-tools">${cfg.search !== false ? `<input placeholder="Search ${cfg.name ? cfg.name.toLowerCase() : ''}…" data-q>` : ''}${(cfg.filters || []).map(f => `<select data-f="${f.k}"><option value="">${f.label}: All</option>${[...new Set(cfg.rows.map(r => r[f.k]))].sort().map(v => `<option>${v}</option>`).join('')}</select>`).join('')}<span class="cnt"></span><button class="btn sm" data-x>${I('export')}CSV</button></div><div class="tbl-wrap" style="${cfg.maxH ? 'max-height:' + cfg.maxH + 'px' : ''}"><table class="tbl"><thead><tr>${cfg.cols.map(c => `<th data-k="${c.k}" class="${c.num ? 'n' : ''}">${c.label}</th>`).join('')}</tr></thead><tbody></tbody></table></div>`;
  const tb = el.querySelector('tbody'), cnt = el.querySelector('.cnt');
  const render = () => {
    let rows = cfg.rows.slice(); const zf = N.state.zone;
    if (cfg.zoneKey !== false && zf !== 'all') rows = rows.filter(r => !r[cfg.zoneKey || 'zone'] || r[cfg.zoneKey || 'zone'] === zf || r._zone === zf);
    if (st.q) { const q = st.q.toLowerCase(); rows = rows.filter(r => cfg.cols.some(c => String(r[c.k] ?? '').toLowerCase().includes(q))); }
    for (const k in st.f) if (st.f[k]) rows = rows.filter(r => String(r[k]) === st.f[k]);
    if (st.sort) { const c = cfg.cols.find(c => c.k === st.sort); rows.sort((a, b) => { const va = c && c.sortV ? c.sortV(a) : a[st.sort], vb = c && c.sortV ? c.sortV(b) : b[st.sort]; return (va > vb ? 1 : va < vb ? -1 : 0) * (st.asc ? 1 : -1); }); }
    tb.innerHTML = rows.length ? rows.map((r, i) => `<tr data-i="${cfg.rows.indexOf(r)}" class="${cfg.onRow ? 'click' : ''}">${cfg.cols.map(c => `<td class="${c.num ? 'n' : ''}">${c.fmt ? c.fmt(r[c.k], r) : (r[c.k] ?? '')}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cfg.cols.length}" class="empty">No records match the current filters</td></tr>`;
    cnt.textContent = `${rows.length} of ${cfg.rows.length} records`;
    el.querySelectorAll('th').forEach(th => { th.classList.toggle('sorted', th.dataset.k === st.sort); th.classList.toggle('asc', th.dataset.k === st.sort && st.asc); });
  };
  el.querySelector('[data-q]')?.addEventListener('input', e => { st.q = e.target.value; render(); });
  el.querySelectorAll('[data-f]').forEach(s => s.addEventListener('change', () => { st.f[s.dataset.f] = s.value; render(); }));
  el.querySelectorAll('th').forEach(th => th.addEventListener('click', () => { if (st.sort === th.dataset.k) st.asc = !st.asc; else { st.sort = th.dataset.k; st.asc = false; } render(); }));
  el.querySelector('[data-x]').addEventListener('click', () => UI.csv(cfg.name || 'table', cfg.cols, cfg.rows));
  if (cfg.onRow) tb.addEventListener('click', e => { const tr = e.target.closest('tr[data-i]'); if (tr) cfg.onRow(cfg.rows[+tr.dataset.i]); });
  render(); reg.render = render; return reg;
};
UI.csv = (name, cols, rows) => {
  const strip = s => String(s ?? '').replace(/<[^>]+>/g, '').replace(/"/g, '""');
  const csv = '# NEVERA Smart Destination Platform — DEMO / SIMULATED DATA\n' + cols.map(c => `"${strip(c.label)}"`).join(',') + '\n' + rows.map(r => cols.map(c => `"${strip(c.csv ? c.csv(r[c.k], r) : (typeof r[c.k] === 'number' ? r[c.k] : (c.fmt ? c.fmt(r[c.k], r) : r[c.k])))}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `nevera-${name.toLowerCase().replace(/\W+/g, '-')}.csv`; a.click();
  UI.toast('ok', 'Report exported', `${name} · ${rows.length} rows (CSV)`);
};

/* ---------- drawer / modal / toast ---------- */
UI.drawer = (title, sub, html, after) => {
  const d = N.$('#drawer'); d.querySelector('.drawer-h h2').innerHTML = title; d.querySelector('.drawer-h p').innerHTML = sub || ''; d.querySelector('.drawer-b').innerHTML = html;
  d.classList.add('on'); N.$('#scrim').classList.add('on'); if (after) requestAnimationFrame(() => after(d.querySelector('.drawer-b')));
};
UI.closeDrawer = () => { N.$('#drawer').classList.remove('on'); N.$('#modal').classList.remove('on'); N.$('#scrim').classList.remove('on'); };
UI.modal = (title, html, after) => { const m = N.$('#modal'); m.querySelector('.pop-h span').innerHTML = title; m.querySelector('.pop-b').innerHTML = html; m.classList.add('on'); N.$('#scrim').classList.add('on'); if (after) after(m.querySelector('.pop-b')); };
UI.toast = (sev, title, body, onclick) => {
  const t = document.createElement('div'); t.className = 'toast ' + sev; t.innerHTML = `<b>${title}</b><small>${body || ''}</small>`; N.$('#toasts').appendChild(t);
  t.addEventListener('click', () => { onclick && onclick(); t.remove(); }); setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = 0; setTimeout(() => t.remove(), 400); }, 5200);
  while (N.$('#toasts').children.length > 4) N.$('#toasts').firstChild.remove();
};

/* ---------- SITE PLAN (2D map, shared coordinates with 3D twin) ---------- */
const ZSHAPE = {
  park: ['e', -30, -16, 21, 12], hotels: ['r', -18, -39, 62, 14, 6], conf: ['e', 52, -12, 14, 9], lake: ['e', 12, -2, 19, 6.5], media: ['r', 59, -4, 27, 17, 3],
  retail: ['r', -64, -1, 36, 16, 5], expo: ['e', 12, 22, 18, 7.5], cultural: ['r', -27, 25, 17, 10, 3], res: ['r', -82, 27, 46, 18, 5], sports: ['e', 62, 32, 15, 10], sl: ['e', -78, -46, 9, 5],
};
UI.ZSHAPE = ZSHAPE;
const shape = (s, attrs) => s[0] === 'e' ? `<ellipse cx="${s[1]}" cy="${s[2]}" rx="${s[3]}" ry="${s[4]}" ${attrs}/>` : `<rect x="${s[1]}" y="${s[2]}" width="${s[3]}" height="${s[4]}" rx="${s[5]}" ${attrs}/>`;
const pathD = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
UI.pathD = pathD;
UI.plan = (o = {}) => {
  const L = Object.assign({ zones: true, labels: true, roads: true, roadLabels: true, heritage: true, ext: true, hotels: true, rest: false, parking: false, stations: false, solar: true, tech: false, heat: false, routes: false }, o.layers || {});
  const id = o.id || 'plan' + Math.random().toString(36).slice(2, 7); const S = N.S();
  let s = `<svg class="plan" id="${id}" viewBox="-125 -102 250 172" preserveAspectRatio="xMidYMid meet" style="height:${o.height || 420}px">`;
  s += `<defs><pattern id="${id}u" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="var(--plan-desert)"/><rect x=".6" y=".6" width="3" height="3" rx=".4" fill="var(--plan-urban)"/></pattern>
  <pattern id="${id}s" width="3" height="2.2" patternUnits="userSpaceOnUse"><rect width="3" height="2.2" fill="#13314a"/><rect y=".2" width="3" height="1.3" fill="#2c5f86"/></pattern>
  <radialGradient id="${id}h"><stop offset="0" stop-color="var(--crit)" stop-opacity=".55"/><stop offset=".5" stop-color="var(--warn)" stop-opacity=".25"/><stop offset="1" stop-color="var(--warn)" stop-opacity="0"/></radialGradient></defs>`;
  s += `<rect x="-125" y="-102" width="250" height="172" fill="var(--plan-desert)"/>`;
  s += `<path d="M60 -102 L125 -102 L125 70 L118 70 L108 -26 L86 -62 L52 -100Z" fill="url(#${id}u)" opacity=".9"/><path d="M-125 60 L125 66 L125 70 L-125 70Z" fill="url(#${id}u)"/>`;
  s += `<text x="112" y="-86" text-anchor="end" style="font-size:3.6px;fill:var(--muted);letter-spacing:.3px">GIZA (URBAN)</text><text x="-120" y="69" style="font-size:3px;fill:var(--muted)">HADAYEK AL AHRAM</text>`;
  s += `<ellipse cx="0" cy="4" rx="96" ry="51" fill="var(--plan-ground)" stroke="var(--plan-zone-s)" stroke-width=".5" stroke-dasharray="2 1.5"/>`;
  if (L.solar) { s += `<rect x="-120" y="12" width="22" height="30" rx="1.5" fill="url(#${id}s)" stroke="var(--gold)" stroke-width=".4"/><text x="-109" y="47" text-anchor="middle" style="font-size:2.9px;fill:var(--gold)">Solar Field 24 MWp</text><rect x="-110" y="49" width="12" height="7" rx="1" fill="var(--panel-solid)" stroke="var(--s3)" stroke-width=".5"/><text x="-104" y="54" text-anchor="middle" style="font-size:2.6px;fill:var(--plan-text)">BESS</text>`; }
  if (L.roads) Object.entries(D.roads).forEach(([k, r]) => { s += `<path id="${id}rd${k}" d="${pathD(r.pts)}" fill="none" stroke="var(--plan-road)" stroke-width="${r.w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${pathD(r.pts)}" fill="none" stroke="var(--plan-road2)" stroke-width=".25" stroke-dasharray="2 2"/>`; });
  if (L.roads && L.roadLabels) {
    s += `<text style="font-size:3.2px;fill:var(--plan-text);font-weight:600;letter-spacing:.2px"><textPath href="#${id}rdhadayek" startOffset="18%">Hadayek Al Ahram Road</textPath></text>`;
    s += `<text style="font-size:3.2px;fill:var(--plan-text);font-weight:600"><textPath href="#${id}rdaxis" startOffset="2%">Al Wahat Rd · Central Axis</textPath></text>`;
    s += `<text style="font-size:3px;fill:var(--plan-text);font-weight:600"><textPath href="#${id}rddesert" startOffset="8%">Cairo–Alexandria Desert Road</textPath></text>`;
  }
  if (L.heritage) {
    [[-60, -72, 7], [-49, -70, 9], [-39, -68, 5.5]].forEach(([x, z, r]) => s += `<path d="M${x - r} ${z + r * .7}L${x} ${z - r * .8}L${x + r} ${z + r * .7}Z" fill="var(--gold)" opacity=".9"/><path d="M${x} ${z - r * .8}L${x + r} ${z + r * .7}L${x + r * .15} ${z + r * .7}Z" fill="#000" opacity=".18"/>`);
    s += `<text x="-50" y="-80" text-anchor="middle" style="font-size:3.4px;fill:var(--gold);font-weight:600">Pyramids of Giza</text>`;
    s += `<path d="M-20 -60 L-8 -67 L6 -61 L2 -55 L-16 -55Z" fill="var(--panel-solid)" stroke="var(--gold)" stroke-width=".6"/><text x="-7" y="-70" text-anchor="middle" style="font-size:3.1px;fill:var(--gold);font-weight:600">Grand Egyptian Museum</text>`;
    s += `<path d="M40 -86 L40 -97 M36 -93 L40 -98 L44 -93" stroke="var(--gold)" stroke-width=".8" fill="none"/><text x="46" y="-92" style="font-size:3.1px;fill:var(--gold);font-weight:600">Saqqara ≈17 km</text>`;
  }
  if (L.ext) {
    D.extHotels.forEach(h => s += `<g class="zone" data-ext="${h.id}"><circle cx="${h.x}" cy="${h.z}" r="2.6" fill="none" stroke="var(--gold)" stroke-width=".6" stroke-dasharray="1 .8"/><circle cx="${h.x}" cy="${h.z}" r="1" fill="var(--gold)"/></g>`);
    D.extRestaurants.forEach(h => s += `<g class="zone" data-ext="${h.id}"><rect x="${h.x - 1.6}" y="${h.z - 1.6}" width="3.2" height="3.2" fill="none" stroke="var(--gold)" stroke-width=".6" stroke-dasharray="1 .8" transform="rotate(45 ${h.x} ${h.z})"/></g>`);
    s += `<text x="-46" y="-49" text-anchor="middle" style="font-size:2.7px;fill:var(--muted)">Existing hotels · Mena House area</text>`;
  }
  if (L.zones) D.zones.forEach(z => {
    const zs = S.zones.find(q => q.id === z.id); const fill = z.id === 'lake' ? 'var(--plan-water)' : 'var(--plan-zone)';
    s += `<g class="zone" data-zone="${z.id}" style="opacity:${N.state.zone !== 'all' && N.state.zone !== z.id ? .35 : 1}">${shape(ZSHAPE[z.id], `fill="${fill}" stroke="var(--plan-zone-s)" stroke-width=".5"`)}${L.labels ? `<text x="${z.x}" y="${z.z + (z.id === 'hotels' ? 1 : 1)}" text-anchor="middle" style="font-size:3.1px;fill:var(--plan-text);font-weight:600;pointer-events:none">${z.short}</text>` : ''}</g>`;
  });
  if (L.heat) S.zones.forEach(z => { const r = 8 + Math.sqrt(z.count) * .16; s += `<circle class="heat" data-z="${z.id}" cx="${z.x}" cy="${z.z}" r="${r}" fill="url(#${id}h)" opacity="${Math.min(1, .25 + z.occ)}"/>`; });
  if (L.hotels) D.hotels.forEach(h => s += `<g class="zone" data-fac="${h.id}"><rect x="${h.x - 1.7}" y="${h.z - 1.7}" width="3.4" height="3.4" rx=".6" fill="var(--tq)" stroke="var(--panel-solid)" stroke-width=".4"/></g>`);
  if (L.rest) D.restaurants.forEach(r => s += `<g class="zone" data-fac="${r.id}"><circle cx="${r.x}" cy="${r.z}" r="1.5" fill="var(--s2)" stroke="var(--panel-solid)" stroke-width=".35"/></g>`);
  if (L.parking) S.parking.forEach(p => s += `<g class="zone" data-park="${p.id}"><rect x="${p.x - 3}" y="${p.z - 2.4}" width="6" height="4.8" rx="1" fill="var(--panel-solid)" stroke="var(--${UI.occStatus(p.occ)})" stroke-width=".6"/><text x="${p.x}" y="${p.z + 1.2}" text-anchor="middle" style="font-size:3px;font-weight:700;fill:var(--plan-text)">P</text></g>`);
  if (L.stations) D.stations.forEach(st => s += `<g class="zone" data-st="${st.id}"><rect x="${st.x - 1.8}" y="${st.z - 1.8}" width="3.6" height="3.6" fill="var(--s3)" transform="rotate(45 ${st.x} ${st.z})" stroke="var(--panel-solid)" stroke-width=".4"/></g>`);
  if (L.tech) D.tech.filter(t => t.cat !== 'energy').forEach(t => s += `<g class="zone" data-tech="${t.id}"><circle cx="${t.x}" cy="${t.z}" r="2.2" fill="var(--panel-solid)" stroke="var(--${t.cat === 'emergency' ? 'crit' : 's3'})" stroke-width=".7"/><text x="${t.x}" y="${t.z + 1.1}" text-anchor="middle" style="font-size:2.6px;font-weight:700;fill:var(--${t.cat === 'emergency' ? 'crit' : 's3'})">${t.cat === 'emergency' ? '+' : t.cat === 'tech' ? 'D' : t.cat === 'admin' ? 'A' : 'U'}</text></g>`);
  if (L.routes) D.routes.forEach(r => s += `<path d="${pathD(r.pts)}" fill="none" stroke="var(--${r.color})" stroke-width=".9" stroke-dasharray="${r.id === 'A' ? '0' : '2.5 1.5'}" opacity=".9"/>`);
  if (o.extra) s += o.extra;
  s += `<g class="ovl"></g><g class="veh-layer"></g></svg>`;
  return s;
};
UI.bindPlan = (root, handlers = {}) => {
  root.querySelectorAll('[data-zone]').forEach(g => g.addEventListener('click', () => (handlers.zone || N.openZone)(g.dataset.zone)));
  root.querySelectorAll('[data-fac]').forEach(g => g.addEventListener('click', e => { e.stopPropagation(); N.openFacility(g.dataset.fac); }));
  root.querySelectorAll('[data-ext]').forEach(g => g.addEventListener('click', e => { e.stopPropagation(); N.openFacility(g.dataset.ext); }));
  root.querySelectorAll('[data-park]').forEach(g => g.addEventListener('click', e => { e.stopPropagation(); N.openFacility(g.dataset.park); }));
  root.querySelectorAll('[data-tech]').forEach(g => g.addEventListener('click', e => { e.stopPropagation(); N.openFacility(g.dataset.tech); }));
  const tipFor = el => {
    const S = N.S();
    if (el.dataset.zone) { const z = S.zones.find(q => q.id === el.dataset.zone); return `<div class="tt">${z.name}</div>${N.charts.tr('Visitors now', F.int(z.count))}${N.charts.tr('Capacity', F.pct(z.occ))}`; }
    if (el.dataset.fac) { const f = N.findFac(el.dataset.fac); return `<div class="tt">${f.name}</div><div class="tr">${f.stars || f.type || ''}</div>`; }
    if (el.dataset.ext) { const f = N.findFac(el.dataset.ext); return `<div class="tt">${f.name}</div><div class="tr" style="color:var(--gold)">${f.note}</div>`; }
    if (el.dataset.park) { const p = S.parking.find(q => q.id === el.dataset.park); return `<div class="tt">${p.name}</div>${N.charts.tr('Occupied', F.int(p.used) + ' / ' + F.int(p.cap))}`; }
    if (el.dataset.st) { const p = D.stations.find(q => q.id === el.dataset.st); return `<div class="tt">${p.name}</div><div class="tr">Transit stop · shuttle loops</div>`; }
    if (el.dataset.tech) { const p = D.tech.find(q => q.id === el.dataset.tech); return `<div class="tt">${p.name}</div>`; }
    if (el.dataset.tip) return el.dataset.tip;
  };
  root.querySelectorAll('[data-zone],[data-fac],[data-ext],[data-park],[data-st],[data-tech],[data-tip]').forEach(g => { g.style.cursor = 'pointer'; g.addEventListener('mousemove', ev => N.charts.tip(tipFor(g), ev)); g.addEventListener('mouseleave', N.charts.hide); });
};
// vehicles on plan, updated each tick
UI.planVehicles = (svg, filter) => {
  if (!svg) return; const layer = svg.querySelector('.veh-layer'); const S = N.S();
  const fleet = D.fleet.filter(v => !filter || filter(v));
  if (!layer._built) { layer.innerHTML = fleet.map(v => `<g class="veh" data-v="${v.id}" data-tip="<div class='tt'>${v.id} · ${v.type}</div><div class='tr'>${D.routes.find(r => r.id === v.route).name}</div>"><circle r="${v.type === 'EV Cart' ? 1.1 : 1.6}" fill="var(--${D.routes.find(r => r.id === v.route).color})" stroke="var(--panel-solid)" stroke-width=".45"/></g>`).join(''); layer._built = true;
    layer.querySelectorAll('.veh').forEach(g => { g.addEventListener('mousemove', ev => N.charts.tip(g.dataset.tip, ev)); g.addEventListener('mouseleave', N.charts.hide); g.addEventListener('click', () => N.openVehicle(g.dataset.v)); g.style.cursor = 'pointer'; }); }
  fleet.forEach(v => { const p = N.vehPos(v, S); const g = layer.querySelector(`[data-v="${v.id}"]`); if (g) { g.style.transform = `translate(${p[0]}px,${p[1]}px)`; g.style.opacity = v.status === 'In service' ? 1 : .35; } });
};
N.vehPos = (v, S) => { const r = D.routes.find(x => x.id === v.route); if (v.status !== 'In service') { const st = D.stations[(v.id.charCodeAt(4) + v.id.charCodeAt(5)) % D.stations.length]; return [st.x + 2, st.z + 2, 0]; } return N.along(r.pts, v.phase + (N.vnow() / 60000) / r.minutes / (r.id === 'B' || r.id === 'C' || r.id === 'V' ? 2 : 1)); };

/* ---------- facility lookup + drill-down drawer ---------- */
N.findFac = id => D.hotels.find(x => x.id === id) || D.restaurants.find(x => x.id === id) || D.attractions.find(x => x.id === id) || D.extHotels.find(x => x.id === id) || D.extRestaurants.find(x => x.id === id) || D.heritage.find(x => x.id === id) || D.tech.find(x => x.id === id) || D.parking.find(x => x.id === id) || D.zones.find(x => x.id === id);
N.hourly = (fn, step = 1) => { const out = []; for (let h = 0; h < 24; h += step) out.push(fn(h)); return out; };
N.openZone = zid => { const z = D.zoneById[zid]; const att = D.attractions.find(a => a.zone === zid); if (att) N.openFacility(att.id); else N.openFacility(zid); };
N.openFacility = id => {
  const f = N.findFac(id); if (!f) return; const S = N.S(); const day = S.day;
  const isHotel = D.hotels.includes(f), isRest = D.restaurants.includes(f), isAtt = D.attractions.includes(f), isExt = D.extHotels.includes(f) || D.extRestaurants.includes(f) || D.heritage.includes(f);
  let kv = '', chart = '', extra = '', sub = '';
  const hours = N.hourly(h => F.hh(h));
  const hi = Math.floor(S.h);
  if (isExt) {
    sub = f.note;
    extra = `<div class="card" style="margin-top:6px"><div class="flex">${I('info')}<b>External property — not managed by NEVERA</b></div><p class="muted" style="margin:8px 0 0">Shown for destination context only. NEVERA receives no operational feed from this property; figures such as occupancy or revenue are intentionally not displayed. Partnership integrations (ticketing, shuttle links, demand sharing) can be connected through the platform's API gateway.</p></div>`;
    kv = `<div class="kv"><div><small>Type</small><b style="font-size:13px">${D.heritage.includes(f) ? 'Heritage site' : D.extHotels.includes(f) ? 'Hotel cluster' : 'Dining cluster'}</b></div><div><small>Distance to NEVERA gate</small><b>${F.dec(Math.hypot(f.x + 92, f.z + 2) * 0.02, 1)} km</b></div><div><small>Data feed</small><b style="font-size:13px">None</b></div></div>`;
    UI.drawer(f.name, sub, kv + extra); return;
  }
  if (isHotel) {
    const occRooms = Math.round(f.rooms * f.occ); const prof = N.hourly(h => f.kw * N.i24([.62, .58, .56, .55, .56, .6, .7, .8, .82, .78, .74, .72, .72, .72, .72, .74, .8, .9, .97, 1, .98, .92, .82, .7], h) / 1000);
    sub = `${f.stars} · ${f.rooms} keys · NEVERA-operated`;
    kv = `<div class="kv"><div><small>Occupancy</small><b>${F.pct(f.occ)}</b></div><div><small>Rooms available</small><b>${F.int(f.rooms - occRooms)}</b></div><div><small>ADR</small><b>$${F.int(f.adr)}</b></div><div><small>RevPAR</small><b>$${F.int(f.adr * f.occ)}</b></div><div><small>Room revenue / day</small><b>${F.usd(occRooms * f.adr)}</b></div><div><small>Guest satisfaction</small><b>${UI.stars(f.csat)}</b></div><div><small>Check-ins today</small><b>${Math.round(occRooms * .31)}</b></div><div><small>Check-outs today</small><b>${Math.round(occRooms * .29)}</b></div><div><small>Staff on roster</small><b>${f.staff}</b></div><div><small>Energy now</small><b>${F.dec(f.kw * N.i24([.62, .58, .56, .55, .56, .6, .7, .8, .82, .78, .74, .72, .72, .72, .72, .74, .8, .9, .97, 1, .98, .92, .82, .7], S.h) / 1000, 2)} MW</b></div><div><small>Water today</small><b>${F.int(occRooms * 1.85 * .62 * S.h / 24 + 40)} m³</b></div><div><small>Open maint. requests</small><b>${(f.rooms % 7) + 2}</b></div></div>`;
    chart = `<h4 style="margin:16px 0 6px">Electrical load profile — today (MW)</h4><div id="dch"></div>`;
    UI.drawer(f.name, sub, kv + chart + housekeeping(f, occRooms), b => N.charts.line(b.querySelector('#dch'), { labels: hours, series: [{ name: 'Load', data: prof, color: 's1', area: true }], yFmt: v => v.toFixed(1), nowIdx: hi, height: 180 })); return;
  }
  if (isRest) {
    const seats = f.in + f.out; const covers = N.restCovers(f, day); const prof = N.hourly(h => Math.round(seats * N.i24([.05, 0, 0, 0, 0, 0, .1, .35, .45, .3, .2, .45, .8, .75, .45, .3, .35, .55, .85, .95, .9, .6, .3, .12], h) * (f.check > 50 ? .85 : 1)));
    sub = `${f.type} · ${D.zoneById[f.zone].short} · NEVERA-operated`;
    kv = `<div class="kv"><div><small>Seats (in / out)</small><b>${f.in} / ${f.out}</b></div><div><small>Occupied now</small><b>${F.int(prof[hi])}</b></div><div><small>Covers today (proj.)</small><b>${F.int(covers)}</b></div><div><small>Avg. check</small><b>$${f.check}</b></div><div><small>Sales today (proj.)</small><b>${F.usd(covers * f.check)}</b></div><div><small>Rating</small><b>${UI.stars(f.rating)}</b></div></div>`;
    UI.drawer(f.name, sub, kv + `<h4 style="margin:16px 0 6px">Seated guests by hour — today</h4><div id="dch"></div>`, b => N.charts.bars(b.querySelector('#dch'), { labels: hours, series: [{ name: 'Seated guests', data: prof, color: 's2' }], height: 180, highlight: hi })); return;
  }
  if (isAtt || D.zones.includes(f)) {
    const zid = isAtt ? f.zone : f.id; const z = S.zones.find(q => q.id === zid);
    const profile = N.hourly(h => Math.round(N.zoneAt(zid, h)));
    sub = isAtt ? `${f.type} · ${D.zoneById[f.zone].name}` : 'Zone';
    kv = `<div class="kv"><div><small>Visitors now</small><b>${F.int(z.count)}</b></div><div><small>Capacity</small><b>${F.int(z.cap)}</b></div><div><small>Utilisation</small><b style="color:var(--${z.status})">${F.pct(z.occ)}</b></div>${isAtt ? `<div><small>Opening hours</small><b>${F.hh(f.open[0])}–${F.hh(f.open[1])}</b></div><div><small>Ticket price</small><b>${f.price ? '$' + f.price : 'Free'}</b></div><div><small>Satisfaction</small><b>${UI.stars(f.csat)}</b></div>` : ''}</div>`;
    const rec = z.occ >= .85 ? `<div class="rec" style="margin-top:14px"><div class="rh">AI recommendation</div><span class="chip ${z.status}">${z.status === 'crit' ? 'Critical' : 'Watch'}</span><div class="rd"><span>Issue</span><span>Utilisation ${F.pct(z.occ)} — above the 85% comfort threshold</span><span>Action</span><span>Divert new arrivals to ${N.altZone(zid)}; open overflow queue lanes; push app notification with wait times</span><span>Expected effect</span><span>−8 to −12 pts utilisation within 30 min</span></div></div>` : '';
    const photo = isAtt && N.ATT_IMG && N.ATT_IMG[f.id] ? `<div class="att-img lg" style="background-image:url(${window.NEVERA_CCTV[N.ATT_IMG[f.id]]})"></div>` : '';
    UI.drawer(f.name, sub, photo + kv + rec + `<h4 style="margin:16px 0 6px">Visitors in zone — today</h4><div id="dch"></div>`, b => N.charts.line(b.querySelector('#dch'), { labels: hours, series: [{ name: 'Visitors', data: profile, color: 's1', area: true }], refLine: z.cap * .85, refLabel: '85% comfort limit', nowIdx: hi, height: 190 })); return;
  }
  if (D.parking.includes(f)) { const p = S.parking.find(q => q.id === f.id); UI.drawer(f.name, 'Parking facility · smart bay sensors', `<div class="kv"><div><small>Occupied</small><b>${F.int(p.used)}</b></div><div><small>Capacity</small><b>${F.int(p.cap)}</b></div><div><small>Free bays</small><b>${F.int(p.cap - p.used)}</b></div><div><small>EV bays</small><b>${Math.round(p.cap * .08)}</b></div><div><small>Utilisation</small><b>${F.pct(p.occ)}</b></div><div><small>Avg. dwell</small><b>3h 40m</b></div></div>`); return; }
  UI.drawer(f.name, 'Technical facility', `<div class="kv"><div><small>Status</small><b style="color:var(--ok)">Operational</b></div><div><small>Peak demand</small><b>${f.kw ? F.int(f.kw) + ' kW' : '—'}</b></div><div><small>Monitoring</small><b>BMS · SCADA</b></div></div>`);
};
function housekeeping(f, occRooms) {
  const dirty = Math.round(occRooms * .18), clean = Math.round((f.rooms - occRooms) * .82), insp = Math.round((f.rooms - occRooms) * .14), ooo = f.rooms - occRooms - clean - insp;
  return `<h4 style="margin:16px 0 8px">Housekeeping status</h4><div class="kv"><div><small>Clean & vacant</small><b>${clean}</b></div><div><small>Inspected</small><b>${insp}</b></div><div><small>Occupied · due service</small><b>${dirty}</b></div><div><small>Out of order</small><b>${Math.max(0, ooo)}</b></div><div><small>Attendants on shift</small><b>${Math.round(f.staff * .22)}</b></div><div><small>Avg. turnaround</small><b>34 min</b></div></div>`;
}
N.zoneAt = (zid, h) => { const S = N.S(); const day = S.day; const di = N.at(day.inside, h); const z = D.zoneById[zid]; return N._zoneShare(zid, h) * di + (zid === 'hotels' ? day.guests * (0.55 + 0.25 * Math.exp(-0.5 * ((h - 20) / 5) ** 2)) : zid === 'res' ? 420 : 0); };
N.altZone = zid => ({ park: 'Cultural Village & Lake Plaza (Loop C, 6 min)', retail: 'Lakeside promenade & Cultural Village souq', lake: 'Retail promenade terraces', sl: 'later show at 21:00 (seats available)', expo: 'Cultural Village workshops', conf: 'Exhibition Center foyer', sports: 'Aquatic center & courts', hotels: 'Lake Plaza', media: 'Exhibition Center', cultural: 'Retail District', res: 'Lake Plaza' }[zid] || 'adjacent zones');
N.openVehicle = vid => { const v = D.fleet.find(x => x.id === vid); const r = D.routes.find(x => x.id === v.route); UI.drawer(`${v.id}`, `${v.type} · ${r.name}`, `<div class="kv"><div><small>Status</small><b>${v.status}</b></div><div><small>Battery</small><b>${F.pct(v.soc)}</b></div><div><small>Capacity</small><b>${v.cap} pax</b></div><div><small>Driver</small><b style="font-size:13px">${v.driver}</b></div><div><small>Odometer</small><b>${F.int(v.km)} km</b></div><div><small>Load now</small><b>${Math.round(v.cap * (.35 + .5 * N.S().dayInside / N.S().day.peakInside))} pax</b></div></div><p class="note" style="margin-top:12px">${N.icon('info')}GPS position simulated along the route geometry. Replace with fleet telematics API.</p>`); };

/* ---------- alerts engine (rule-based, cognitive links) ---------- */
N.alerts = [];
const seedAlerts = [
  [-5.2, 'warn', 'Abnormal energy: Exhibition Center', 'HVAC chiller CH-2 drawing ~17% above learned baseline since 08:00.', 'energy', 'A3'],
  [-3.6, 'warn', 'Possible leak · meter W-RES-07', 'Night-flow analysis: 3.4 m³/h continuous draw in Residential & VIP zone.', 'water', 'res'],
  [-2.4, 'crit', 'Escalator ES-04 out of service', 'Retail District, level 1. Work order WO-2318 dispatched, ETA 45 min.', 'maintenance', 'A7'],
  [-1.7, 'info', 'VIP delegation arriving 17:30', 'Ministerial delegation · motorcade via Hadayek Gate · protocol team assigned.', 'events', 'H1'],
  [-1.1, 'warn', '3 CCTV cameras offline', 'Sports Complex north concourse — network switch SW-S12 rebooting.', 'security', 'A6'],
  [-.6, 'ok', 'Solar field at 94% of forecast', 'Production tracking forecast; battery charging from surplus.', 'energy', 'T1'],
];
UI.initAlerts = S => { seedAlerts.forEach((a, i) => N.alerts.push({ id: 'seed' + i, at: S.h + a[0], sev: a[1], title: a[2], body: a[3], module: a[4], fac: a[5], read: i < 2, key: 'seed' + i })); };
const active = {};
N.evalRules = S => {
  const fire = (key, sev, title, body, module, fac) => { if (active[key]) return; active[key] = true; const a = { id: key + ':' + Math.round(S.t), at: S.h, sev, title, body, module, fac, read: false, key }; N.alerts.unshift(a); N.emit('alert', a); };
  const clear = key => { if (active[key]) { delete active[key]; const a = N.alerts.find(x => x.key === key && !x.resolved); if (a) a.resolved = true; } };
  S.zones.forEach(z => { const k = 'crowd-' + z.id; if (z.occ >= .85) fire(k, z.occ >= .95 ? 'crit' : 'warn', `Crowding risk: ${z.short}`, `Utilisation ${F.pct(z.occ)}. Recommend routing new arrivals to ${N.altZone(z.id)}.`, 'visitors', z.id); else if (z.occ < .8) clear(k); });
  S.parking.forEach(p => { const k = 'park-' + p.id; if (p.occ >= .9) fire(k, 'warn', `${p.name} nearly full`, `${F.int(p.cap - p.used)} bays left — dynamic signage redirecting to ${p.id === 'P2' ? 'P1 Giza Gate' : 'P2 Hadayek Gate'}.`, 'transport', p.id); else if (p.occ < .85) clear(k); });
  if (S.soc < .18 && S.h > 17) fire('bess-low', 'warn', 'Battery reserve below 18%', 'Peak-shaving reserve nearly used; grid import will rise until 22:00.', 'energy', 'T2'); else if (S.soc > .25) clear('bess-low');
  if (S.solar > S.load * .9) fire('solar-surplus', 'ok', 'Solar surplus — battery charging', `PV ${F.mw(S.solar)} MW vs load ${F.mw(S.load)} MW. Est. savings today rising.`, 'energy', 'T1'); else if (S.solar < S.load * .7) clear('solar-surplus');
  if (S.hotelOcc > .82 && S.h > 12 && S.h < 13) fire('hk-staff', 'info', 'High occupancy forecast: housekeeping', `Hotel occupancy ${F.pct(S.hotelOcc)} — schedule +18 attendants for the evening turndown.`, 'hotels', 'H1');
  if (S.w.pm10 > 118) fire('dust', 'warn', 'Elevated dust (PM10)', `PM10 ${Math.round(S.w.pm10)} µg/m³ — sprinkler dust suppression activated on internal roads.`, 'environment', 'lake'); else if (S.w.pm10 < 105) clear('dust');
};
})();
