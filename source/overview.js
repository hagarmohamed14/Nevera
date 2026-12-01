/* NEVERA — Overview (immersive hero over the destination photo) + Digital Twin page */
(function () {
const V = N.views = N.views || {}; const F = N.F, I = N.icon, UI = N.ui, C = N.charts, D = N.D;
const IMG = { w: 1672, h: 941 };
// marker positions in image pixels: [id, day x,y, night x,y, kind]
const MK = [
  ['E1', 455, 95, 430, 95, 'ext'], ['E2', 760, 140, 700, 150, 'ext'], ['E3', 1075, 40, 1000, 40, 'ext'],
  ['A2', 190, 232, 230, 240, 'att'], ['X1', 430, 198, 420, 190, 'ext'], ['hotels', 930, 265, 940, 265, 'zone'],
  ['A4', 1225, 355, 1225, 365, 'att'], ['A1', 680, 290, 660, 300, 'att'], ['A8', 940, 445, 930, 450, 'att'],
  ['A5', 1370, 480, 1390, 490, 'att'], ['A7', 470, 500, 460, 510, 'att'], ['A3', 950, 575, 905, 600, 'att'],
  ['res', 330, 640, 330, 650, 'zone'], ['A6', 1360, 640, 1300, 670, 'att'], ['G1', 130, 430, 140, 430, 'gate'], ['G2', 980, 835, 955, 800, 'gate'],
];
const ROADS = {
  day: [[[0, 665], [250, 740], [560, 805], [850, 850], [1150, 880], [1450, 890], [1672, 880]], [[1080, 0], [1180, 95], [1300, 200], [1420, 320], [1530, 450], [1620, 580], [1672, 660]], [[60, 445], [230, 330], [350, 265], [520, 225], [760, 205], [1000, 205], [1180, 232]], [[130, 440], [420, 432], [700, 420], [940, 445], [1180, 430], [1500, 470]]],
  night: [[[0, 690], [250, 760], [560, 815], [850, 855], [1150, 880], [1450, 885], [1672, 870]], [[1030, 0], [1150, 110], [1280, 230], [1400, 350], [1520, 470], [1620, 600], [1672, 680]], [[70, 450], [230, 335], [350, 270], [520, 230], [760, 210], [1000, 210], [1180, 240]], [[140, 440], [420, 440], [700, 430], [930, 450], [1180, 440], [1500, 480]]],
};
const HO = { markers: true, crowd: true, traffic: true, scan: true, drones: true, fill: false };
let heroRAF = null, cars = [];

function heroMarkerInfo(id, S) {
  if (id === 'G1' || id === 'G2') { const p = S.parking.find(q => q.id === (id === 'G1' ? 'P1' : 'P2')); const vph = Math.round(S.dayInside / S.day.peakInside * 1400 + 120); return { name: id === 'G1' ? 'Main Entrance · Giza Gate' : 'Main Entrance · Hadayek Gate', rows: [['Inbound flow', F.int(vph * (id === 'G1' ? .46 : .54)) + ' veh/h'], ['Gate parking', F.pct(p.occ)], ['Queue', Math.round(2 + N.congestion(id === 'G1' ? 'axis' : 'hadayek', S) * 9) + ' min']], st: N.ui.occStatus(p.occ) }; }
  const f = N.findFac(id); if (!f) return null;
  if (['E1', 'E2', 'E3', 'X1'].includes(id)) return { name: f.name, rows: [['Status', 'External · context'], ['Distance', F.dec(Math.hypot(f.x - 12, f.z + 2) * .02, 1) + ' km']], st: 'ext' };
  const zid = f.zone || id; const z = S.zones.find(q => q.id === zid);
  const rows = [['Visitors now', F.int(z.count)], ['Utilisation', F.pct(z.occ)]];
  if (id === 'hotels') rows.push(['Hotel occupancy', F.pct(S.hotelOcc)]); else if (f.open) rows.push(['Hours', F.hh(f.open[0]) + '–' + F.hh(f.open[1])]);
  return { name: f.name, rows, st: z.status };
}
function layoutHero(root) {
  const st = root.querySelector('.hero-stage'); if (!st) return; const W = st.clientWidth, H = st.clientHeight; const fill = HO.fill; const sc = fill ? Math.max(W / IMG.w, H / IMG.h) : Math.min(W / IMG.w, H / IMG.h); const dw = IMG.w * sc, dh = IMG.h * sc, ox = (W - dw) / 2, oy = (H - dh) / 2;
  st._map = { sc, ox, oy, dw, dh }; const night = N.state.theme === 'dark';
  st.querySelectorAll('.mk').forEach(m => { const d = MK.find(k => k[0] === m.dataset.id); const x = night ? d[3] : d[1], y = night ? d[4] : d[2]; m.style.left = (ox + x * sc) + 'px'; m.style.top = (oy + y * sc) + 'px'; m.classList.toggle('flip', x > IMG.w * .7); });
  const cv = st.querySelector('canvas'); cv.width = W * Math.min(2, devicePixelRatio); cv.height = H * Math.min(2, devicePixelRatio); cv._s = Math.min(2, devicePixelRatio);
}
/* ---- hero FX: patrol drones, fireworks, live-scenario overlays ---- */
const MKP = (id, night) => { const k = MK.find(q => q[0] === id); return night ? [k[3], k[4]] : [k[1], k[2]]; };
const sm2 = (a, b, x) => { const t = N.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const FW_COL = ['255,214,120', '120,230,255', '255,120,200', '255,250,240', '170,255,160', '255,150,90'];
const DRONES = [['A8', 230, 120, .045, 0], ['A6', 150, 95, -.06, 2], ['res', 190, 95, .05, 4]];
const VIP = { day: [[0, 665], [250, 740], [560, 805], [850, 850], [980, 835], [975, 700], [950, 580], [940, 445], [930, 285]], night: [[0, 690], [250, 760], [560, 815], [850, 855], [955, 805], [955, 700], [935, 560], [930, 450], [940, 290]] };
const FX = { parts: [], rockets: [], next: 0, dust: null };
function heroFX(g, P, m, tt, dt, night, S) {
  const sc = Math.max(.7, m.sc), v = N.scn ? N.scn.vis() : null, X0 = m.ox, Y0 = m.oy, W = m.dw, H = m.dh;
  const nowT = performance.now(); const fdt = Math.min(.25, (nowT - (FX.last || nowT)) / 1000); FX.last = nowT; dt = fdt;
  if (v && v.k > 0) { const k = v.k;
    if (v.id === 'heat') { g.fillStyle = `rgba(255,128,40,${.15 * k})`; g.fillRect(X0, Y0, W, H); g.strokeStyle = `rgba(255,226,190,${.09 * k})`; g.lineWidth = 2;
      for (let j = 0; j < 16; j++) { const yy = Y0 + (((j * 67 - tt * 22) % H) + H) % H; g.beginPath(); for (let xx = 0; xx <= W; xx += 22) { const yv = yy + Math.sin(xx * .03 + tt * 2.2 + j) * 4; xx ? g.lineTo(X0 + xx, yv) : g.moveTo(X0, yv); } g.stroke(); } }
    if (v.id === 'sand') { g.fillStyle = `rgba(184,132,72,${.46 * k})`; g.fillRect(X0, Y0, W, H); if (!FX.dust) FX.dust = Array.from({ length: 200 }, () => ({ x: Math.random() * 1.1, y: Math.random(), l: .015 + Math.random() * .05, s: .07 + Math.random() * .12 }));
      g.strokeStyle = `rgba(240,206,152,${.4 * k})`; g.lineWidth = 1.2; g.beginPath(); FX.dust.forEach(d => { d.x = (d.x + d.s * dt) % 1.15; const x = X0 + (d.x - .06) * W, y = Y0 + d.y * H; g.moveTo(x, y); g.lineTo(x + d.l * W, y + d.l * W * .07); }); g.stroke(); }
    if (v.id === 'outage') { const fl = v.p < .07 ? (Math.random() < .5 ? .78 : .08) : 0; g.fillStyle = `rgba(4,6,10,${Math.max(fl, (night ? .52 : .16) * k)})`; g.fillRect(X0, Y0, W, H); }
    if (v.id === 'concert' && night) { const c = MKP('A6', true); const [x, y] = P(c[0], c[1]); for (let j = 0; j < 4; j++) { const ang = -Math.PI / 2 + Math.sin(tt * .7 + j * 1.6) * .75; const L = 300 * m.sc; const gr = g.createLinearGradient(x, y, x + Math.cos(ang) * L, y + Math.sin(ang) * L); gr.addColorStop(0, `rgba(205,232,255,${.38 * k})`); gr.addColorStop(1, 'rgba(205,232,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang - .05) * L, y + Math.sin(ang - .05) * L); g.lineTo(x + Math.cos(ang + .05) * L, y + Math.sin(ang + .05) * L); g.closePath(); g.fill(); } }
    if (v.id === 'intrusion') { const c = MKP('res', night); const tx = c[0] - 40, ty = c[1] - 50; const [x, y] = P(tx, ty); const done = v.p >= .8;
      for (let j = 0; j < 3; j++) { const u = (tt * .8 + j / 3) % 1; g.strokeStyle = done ? `rgba(60,196,139,${(1 - u) * .85})` : `rgba(239,95,87,${(1 - u) * .95})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, (8 + u * 48) * sc, 0, 7); g.stroke(); }
      const gp = sm2(.18, .78, v.p); [[tx - 270, ty + 130], [tx + 300, ty + 40], [tx + 70, ty + 240]].forEach(([sx, sy], j) => { const [gx, gy] = P(N.lerp(sx, tx + (j - 1) * 16, gp), N.lerp(sy, ty + 14, gp)); const [ox, oy] = P(sx, sy);
        g.strokeStyle = 'rgba(90,170,255,.55)'; g.lineWidth = 1.4; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(ox, oy); g.lineTo(gx, gy); g.stroke(); g.setLineDash([]); g.fillStyle = '#5aa9ff'; g.beginPath(); g.arc(gx, gy, 4.2 * sc, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke(); });
      tag(g, x + 14 * sc, y - 18 * sc, done ? 'AREA SECURED · FZ-07' : 'INTRUSION · FENCE FZ-07', done ? '60,196,139' : '239,95,87'); }
    if (v.id === 'leak') { const c = MKP('A7', night); const [x, y] = P(c[0] + 40, c[1] + 30); const fixed = v.p >= .82;
      for (let j = 0; j < 3; j++) { const u = (tt * .9 + j / 3) % 1; g.strokeStyle = fixed ? `rgba(60,196,139,${(1 - u) * .8})` : `rgba(90,170,255,${(1 - u) * .95})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, (6 + u * 40) * sc, (6 + u * 40) * sc * .55, 0, 0, 7); g.stroke(); }
      if (!fixed) blit(g, glow('90,170,255', .6, .2), x, y, 18 * sc); const cp = sm2(.3, .6, v.p); const [vx, vy] = P(N.lerp(c[0] - 260, c[0] + 34, cp), N.lerp(c[1] + 150, c[1] + 36, cp)); g.fillStyle = '#ffb02e'; g.beginPath(); g.arc(vx, vy, 4 * sc, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke();
      tag(g, x + 14 * sc, y - 18 * sc, fixed ? 'MAIN RESTORED · V-14' : 'LEAK · DN400 MAIN · V-14 CLOSED', fixed ? '60,196,139' : '90,170,255'); }
    if (v.id === 'medical') { const a = MKP('A1', night), med = [a[0] - 120, a[1] + 330]; const [ix, iy] = P(a[0] + 30, a[1] + 40);
      const out = sm2(.1, .45, v.p), back = sm2(.62, .9, v.p); const t = out - back; const [x, y] = P(N.lerp(med[0], a[0] + 30, t), N.lerp(med[1], a[1] + 40, t)); const [mx, my] = P(med[0], med[1]);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.setLineDash([4, 4]); g.lineWidth = 1.4; g.beginPath(); g.moveTo(mx, my); g.lineTo(ix, iy); g.stroke(); g.setLineDash([]);
      if (v.p < .62) for (let j = 0; j < 2; j++) { const u = (tt * .9 + j / 2) % 1; g.strokeStyle = `rgba(255,80,80,${(1 - u) * .9})`; g.lineWidth = 2; g.beginPath(); g.arc(ix, iy, (6 + u * 34) * sc, 0, 7); g.stroke(); }
      const bl = Math.sin(tt * 16) > 0; blit(g, glow(bl ? '255,60,60' : '255,255,255', .85, .3), x, y, 14 * sc); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3.2 * sc, 0, 7); g.fill();
      tag(g, x + 12 * sc, y - 14 * sc, v.p < .45 ? 'AMB-2 · EN ROUTE' : v.p < .62 ? 'AMB-2 · ON SCENE' : 'AMB-2 · TO MEDICAL CENTER', '255,120,120'); }
    if (v.id === 'vip') { const path = VIP[night ? 'night' : 'day']; const lead = sm2(.02, .86, v.p);
      for (let j = 6; j >= 0; j--) { const t = lead - j * .011; if (t <= 0) continue; const q = N.along(path, Math.min(t, .999)); const [x, y] = P(q[0], q[1]);
        if (j === 0) { const bl = Math.sin(tt * 14) > 0; const c = bl ? '61,139,255' : '255,59,59'; blit(g, glow(c, .85, .3), x, y, 16 * sc); tag(g, x + 12 * sc, y - 14 * sc, 'VIP MOTORCADE', '230,181,74'); }
        g.fillStyle = j === 0 ? '#fff' : 'rgba(255,240,210,.95)'; g.beginPath(); g.arc(x, y, (j === 0 ? 3.4 : 2.6) * sc, 0, 7); g.fill(); } }
  }
  if (HO.drones) DRONES.forEach(([id, rx, ry, sp, ph], i) => {
    const c = MKP(id, night); const a = tt * sp * Math.PI * 2 + ph; let ix = c[0] + rx * Math.cos(a), iy = c[1] - 30 + ry * Math.sin(a);
    if (v && v.id === 'intrusion' && i === 2) { const r = MKP('res', night); ix = N.lerp(ix, r[0] - 60, v.k); iy = N.lerp(iy, r[1] - 80, v.k); }
    const [x, y] = P(ix, iy); const fx = x + 10 * sc, fy = y + 28 * sc, fr = 24 * sc;
    blit(g, glow('120,230,255', night ? .26 : .2, night ? .1 : .07), fx, fy, fr, .55);
    g.strokeStyle = `rgba(120,230,255,${night ? .4 : .3})`; g.lineWidth = 1; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(x, y); g.lineTo(fx, fy); g.stroke(); g.setLineDash([]);
    const s = 5.5 * sc; g.strokeStyle = night ? 'rgba(235,240,245,.95)' : 'rgba(28,34,42,.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x + s, y - s); g.lineTo(x - s, y + s); g.stroke();
    g.fillStyle = night ? 'rgba(235,240,245,.22)' : 'rgba(28,34,42,.18)'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, w]) => { g.beginPath(); g.arc(x + u * s, y + w * s, 2.7 * sc, 0, 7); g.fill(); g.stroke(); });
    const bl = Math.sin(tt * 6 + i * 1.7) > .35; g.fillStyle = bl ? '#ff4d4d' : 'rgba(255,77,77,.3)'; g.beginPath(); g.arc(x, y, 2 * sc, 0, 7); g.fill();
    if (m.sc > .55) { g.font = '600 9.5px Inter, system-ui, sans-serif'; g.fillStyle = night ? 'rgba(235,245,250,.85)' : 'rgba(20,28,36,.8)'; g.fillText('D-0' + (i + 1), x + 9 * sc, y - 7 * sc); }
  });
  const sites = N.scn ? N.scn.fw(S) : [];
  sites.forEach(st => { FX.next -= dt * st.rate; if (FX.next <= 0) { FX.next = .3 + Math.random() * .5; const c = MKP(st.at, night); FX.rockets.push({ x0: c[0] + (Math.random() - .5) * 90, y0: c[1], x1: c[0] + (Math.random() - .5) * 240, y1: c[1] - 190 - Math.random() * 150, t: 0, d: .7 + Math.random() * .35, col: FW_COL[Math.floor(Math.random() * FW_COL.length)] }); } });
  if (!FX.rockets.length && !FX.parts.length) return;
  g.globalCompositeOperation = 'lighter';
  FX.rockets = FX.rockets.filter(r => { r.t += dt; const u = Math.min(1, r.t / r.d), e = 1 - (1 - u) * (1 - u); const [x, y] = P(N.lerp(r.x0, r.x1, e), N.lerp(r.y0, r.y1, e)); const e0 = Math.max(0, e - .14); const [tx, ty] = P(N.lerp(r.x0, r.x1, e0), N.lerp(r.y0, r.y1, e0));
    g.strokeStyle = `rgba(${r.col},.45)`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.stroke(); g.fillStyle = `rgba(${r.col},.95)`; g.beginPath(); g.arc(x, y, 1.8 * sc, 0, 7); g.fill();
    if (u >= 1) { const n = 64 + Math.floor(Math.random() * 40), sp = 95 + Math.random() * 70, c2 = FW_COL[Math.floor(Math.random() * FW_COL.length)]; for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2 + Math.random() * .12, s = sp * (.55 + Math.random() * .5); FX.parts.push({ x: r.x1, y: r.y1, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 0, L: 1.6 + Math.random() * 1.1, col: j % 3 === 0 ? c2 : r.col }); }
      const [bx, by] = P(r.x1, r.y1); blit(g, glow(r.col, .5, .18), bx, by, 60 * sc); return false; } return true; });
  FX.parts = FX.parts.filter(q => { q.l += dt; if (q.l >= q.L) return false; q.vx *= 1 - 1.1 * dt; q.vy = q.vy * (1 - 1.1 * dt) + 40 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const a = Math.pow(1 - q.l / q.L, 1.2);
    const [x, y] = P(q.x, q.y), [x0, y0] = P(q.x - q.vx * .14, q.y - q.vy * .14); g.strokeStyle = `rgba(${q.col},${(a * .9).toFixed(3)})`; g.lineWidth = 2.4 * sc; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
    g.fillStyle = `rgba(${q.col},${(a * .32).toFixed(3)})`; g.beginPath(); g.arc(x, y, 5 * sc, 0, 7); g.fill(); g.fillStyle = `rgba(255,255,255,${(a * .95).toFixed(3)})`; g.beginPath(); g.arc(x, y, 1.7 * sc, 0, 7); g.fill(); return true; });
  if (FX.parts.length > 1800) FX.parts.splice(0, FX.parts.length - 1800);
  g.globalCompositeOperation = 'source-over';
}
function tag(g, x, y, txt, rgb) { g.font = '700 10px Inter, system-ui, sans-serif'; const w = g.measureText(txt).width + 14; g.fillStyle = 'rgba(8,12,18,.78)'; g.strokeStyle = `rgba(${rgb},.9)`; g.lineWidth = 1; g.beginPath(); g.roundRect ? g.roundRect(x, y - 10, w, 20, 6) : g.rect(x, y - 10, w, 20); g.fill(); g.stroke(); g.fillStyle = `rgb(${rgb})`; g.fillText(txt, x + 7, y + 3.5); }
/* ---- ambient life: plane, hot-air balloons, birds, lagoon boats, Sound & Light lasers ---- */
const BAL = [[560, 58, '232,93,74'], [655, 112, '242,177,52'], [330, 40, '63,167,214']];
const LASER = ['85,220,232', '255,90,200', '255,210,110', '120,255,160'];
const SC_FX = { leak: ['A7', '90,170,255'], medical: ['A1', '255,80,80'] };
function ambient(g, P, m, tt, dt, night, S) {
  const sc = Math.max(.7, m.sc);
  // Sound & Light show over the pyramids (evening show hours)
  if (night && S.h >= 18.5 && S.h < 22) { const src = MKP('A2', true); const [sx, sy] = P(src[0], src[1] - 10); const tg = [[330, 110], [440, 70], [545, 104]];
    g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 4; j++) { const t = tg[j % 3]; const sw = Math.sin(tt * (.6 + j * .17) + j * 2.1) * 26; const [tx, ty] = P(t[0] + sw, t[1] + Math.cos(tt * .7 + j) * 10); const col = LASER[(j + Math.floor(tt / 3)) % 4];
      g.strokeStyle = `rgba(${col},.55)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx, sy); g.lineTo(tx, ty); g.stroke(); g.strokeStyle = `rgba(${col},.12)`; g.lineWidth = 5; g.stroke(); blit(g, glow(col, .5, .15), tx, ty, 9 * sc); }
    const wash = LASER[Math.floor(tt / 3) % 4]; const [px, py] = P(440, 92); blit(g, glow(wash, .28 + .1 * Math.sin(tt * 2), .1), px, py, 95 * sc, .45);
    g.globalCompositeOperation = 'source-over'; }
  // lagoon boats
  const L = MKP('A8', night); [[.045, 0, 118, 30], [-.032, 2.4, 92, 22]].forEach(([sp, ph, rx, ry]) => { const a = tt * sp * Math.PI * 2 + ph; const ix = L[0] + rx * Math.cos(a), iy = L[1] + 12 + ry * Math.sin(a); const [x, y] = P(ix, iy); const ang = Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)) * Math.sign(sp);
    g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = night ? 'rgba(180,230,255,.35)' : 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-5 * sc, 0); g.lineTo(-16 * sc, -4 * sc); g.moveTo(-5 * sc, 0); g.lineTo(-16 * sc, 4 * sc); g.stroke();
    g.fillStyle = night ? 'rgba(235,240,245,.9)' : '#fff'; g.beginPath(); g.ellipse(0, 0, 5.5 * sc, 2.2 * sc, 0, 0, 7); g.fill(); if (night) { g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(3 * sc, 0, 1.3 * sc, 0, 7); g.fill(); } g.restore(); });
  // hot-air balloons over the plateau (daytime)
  if (!night) BAL.forEach(([bx, by, col], i) => { const ix = bx + ((tt * (3 + i)) % 240) - 120, iy = by + Math.sin(tt * .5 + i * 2) * 5; const [x, y] = P(ix, iy); const r = 8.5 * sc;
    g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(x + 26 * sc, y + 60 * sc, r * .9, r * .35, 0, 0, 7); g.fill();
    g.fillStyle = `rgb(${col})`; g.beginPath(); g.ellipse(x, y, r, r * 1.15, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(x, y, r * .32, r * 1.13, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(60,40,20,.7)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - r * .55, y + r * .9); g.lineTo(x - r * .25, y + r * 1.7); g.moveTo(x + r * .55, y + r * .9); g.lineTo(x + r * .25, y + r * 1.7); g.stroke(); g.fillStyle = '#6b4a2b'; g.fillRect(x - r * .28, y + r * 1.65, r * .56, r * .38); });
  // birds (daytime)
  if (!night) { const u = (tt % 70) / 70; g.strokeStyle = 'rgba(40,40,40,.55)'; g.lineWidth = 1.1; g.beginPath();
    for (let j = 0; j < 7; j++) { const ox = (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 14, oy = Math.ceil(j / 2) * 9; const [x, y] = P(-60 + u * 1800 - Math.abs(ox) * .3, 170 + oy + Math.sin(u * 9) * 18 + ox * .2); const f = Math.sin(tt * 9 + j) * 2.6 * sc; g.moveTo(x - 5 * sc, y - f); g.lineTo(x, y); g.lineTo(x + 5 * sc, y - f); }
    g.stroke(); }
  // aircraft crossing the sky (blinking nav lights at night, contrail by day)
  const pu = (tt % 48) / 48; if (pu < .62) { const k = pu / .62; const ix = -80 + k * 1830, iy = 150 - k * 190; const [x, y] = P(ix, iy); const ang = Math.atan2(-190, 1830);
    if (night) { if (Math.sin(tt * 7) > .85) { g.fillStyle = '#fff'; blit(g, glow('255,255,255', .9, .3), x, y, 7 * sc); } g.fillStyle = '#ff4d4d'; g.beginPath(); g.arc(x - 3 * sc, y + 2 * sc, 1.4 * sc, 0, 7); g.fill(); g.fillStyle = '#3cff8f'; g.beginPath(); g.arc(x + 3 * sc, y - 2 * sc, 1.4 * sc, 0, 7); g.fill(); }
    else { const [cx, cy] = P(ix - 260, iy + 27); const gr = g.createLinearGradient(cx, cy, x, y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.75)'); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
      g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = 'rgba(40,46,56,.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6 * sc, 0); g.lineTo(6 * sc, 0); g.moveTo(1 * sc, -5 * sc); g.lineTo(-1 * sc, 5 * sc); g.moveTo(-5 * sc, -2 * sc); g.lineTo(-5 * sc, 2 * sc); g.stroke(); g.restore(); } }
}
/* ---- live activity feed: simulated events streamed from the model ---- */
const TK = { timer: 0, off: null };
const pick = a => a[Math.floor(Math.random() * a.length)];
function tickEvent(S) {
  const z = pick(S.zones.filter(q => q.count > 50)), h = pick(D.hotels), r = pick(D.restaurants), a = pick(D.attractions.filter(x => !x.open || (S.h >= x.open[0] && S.h < x.open[1])) .concat(D.attractions.slice(0, 1))), st = pick(D.stations), v = pick(D.fleet);
  const gateRate = Math.round(S.dayInside / S.day.peakInside * 95 + 8 + Math.random() * 12);
  const L = [
    [5, 'visitors', 'info', () => `${pick(['Giza Gate', 'Hadayek Gate'])} · ${gateRate} entries in the last minute`],
    [5, 'ticket', 'info', () => `Ticket scan · ${a.name} · queue ${Math.max(1, Math.round(z.occ * 14 + Math.random() * 4))} min`],
    [4, 'hotel', 'ok', () => `Check-in · ${h.name} · room ${Math.floor(1 + Math.random() * 9)}${String(Math.floor(Math.random() * 40) + 1).padStart(2, '0')}`],
    [5, 'dining', 'ok', () => `POS · ${r.name} · $${(r.check * (1 + Math.floor(Math.random() * 4))).toFixed(0)} paid by card`],
    [4, 'transport', 'info', () => `Shuttle ${v ? v.id : 'S-04'} arrived at ${st.name}`],
    [3, 'solar', 'ok', () => `Solar ${F.mw(S.solar)} MW · battery ${F.pct(S.soc)} · grid ${F.mw(S.grid)} MW`],
    [3, 'cam', 'info', () => { const e = N.cctv && N.cctv.events && N.cctv.events[0]; return e ? `CCTV ${e.cam} · ${e.type.toLowerCase()}` : 'CCTV analytics · 130 streams healthy'; }],
    [2, 'car', 'info', () => `EV charger ${Math.floor(1 + Math.random() * 64)} · session started · ${S.chargersBusy}/64 busy`],
    [2, 'water', 'info', () => `Water network · ${F.int(S.waterFlow)} m³/h · pressure 4.${Math.floor(1 + Math.random() * 8)} bar`],
    [2, 'pin', z.occ > .85 ? 'warn' : 'info', () => `${z.short} · ${F.int(z.count)} visitors · ${F.pct(z.occ)} of capacity`],
  ];
  let t = Math.random() * L.reduce((s, x) => s + x[0], 0); for (const x of L) { t -= x[0]; if (t <= 0) return { ic: x[1], sev: x[2], txt: x[3]() }; } return { ic: 'info', sev: 'info', txt: 'All systems nominal' };
}
function tickPush(root, e) {
  const tr = root.querySelector('[data-ticker]'); if (!tr) return; const S = N.S();
  const it = document.createElement('div'); it.className = 'tk-item ' + e.sev; it.innerHTML = `${I(e.ic)}<b class="num">${F.hm(S.h)}:${String(S.loc.getUTCSeconds()).padStart(2, '0')}</b><span>${N.esc(e.txt)}</span>`;
  tr.prepend(it); while (tr.children.length > 12) tr.lastElementChild.remove();
}
function tickStart(root) {
  tickStop(); const loop = () => { if (!root.isConnected) return; if (!document.hidden && !N.SIM.paused) tickPush(root, tickEvent(N.S())); const S = N.S(); TK.timer = setTimeout(loop, N.clamp(2600 - S.inside / 14, 650, 2600) / (N.SIM.speed > 1 ? 1.6 : 1)); };
  for (let i = 0; i < 6; i++) tickPush(root, tickEvent(N.S())); TK.timer = setTimeout(loop, 900);
  TK.off = N.on('alert', a => tickPush(root, { ic: a.sev === 'ok' ? 'check' : 'alert', sev: a.sev === 'crit' ? 'crit' : a.sev === 'warn' ? 'warn' : a.sev === 'ok' ? 'ok' : 'info', txt: a.title }));
}
function tickStop() { clearTimeout(TK.timer); if (TK.off) { TK.off(); TK.off = null; } }
const GLOW = {}; // cached radial-glow sprites (much cheaper than a new gradient per frame)
function glow(rgb, a0, a1) { const key = rgb + a0 + a1; if (GLOW[key]) return GLOW[key]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, `rgba(${rgb},${a0})`); gr.addColorStop(.55, `rgba(${rgb},${a1})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (GLOW[key] = c); }
const blit = (g, spr, x, y, r, sy = 1) => g.drawImage(spr, x - r, y - r * sy, r * 2, r * 2 * sy);
function heroAnim(root) {
  const st = root.querySelector('.hero-stage'), cv = st.querySelector('canvas'), g = cv.getContext('2d');
  const r = N.rng(99); cars = Array.from({ length: 70 }, (_, i) => ({ road: i % 4, t: r(), dir: r() < .5 ? 1 : -1, sp: .5 + r() * .6 }));
  const lens = {}; const plen = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
  let last = performance.now();
  const frame = now => {
    heroRAF = requestAnimationFrame(frame); if (!st.isConnected) { cancelAnimationFrame(heroRAF); return; }
    if (st._off || document.hidden) { last = performance.now(); return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now; const m = st._map; if (!m) return; const s = cv._s; const night = N.state.theme === 'dark'; const S = N.S(); const tt = now / 1000;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(s, 0, 0, s, 0, 0); g.save(); g.beginPath(); g.rect(m.ox, m.oy, m.dw, m.dh); g.clip();
    const P = (x, y) => [m.ox + x * m.sc, m.oy + y * m.sc];
    if (!night && HO.scan) { // drifting cloud shadows
      for (let i = 0; i < 3; i++) { const cx = ((tt * 6 + i * 600) % 2400) - 400, cy = 200 + i * 230; const [x, y] = P(cx, cy); const rad = 260 * m.sc; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(20,30,40,.10)'); gr.addColorStop(1, 'rgba(20,30,40,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rad * 1.6, rad * .7, 0, 0, Math.PI * 2); g.fill(); }
    }
    if (HO.crowd) MK.forEach(k => { const f = N.findFac(k[0]); if (!f || ['E1', 'E2', 'E3', 'X1'].includes(k[0]) || k[5] === 'gate') return; const z = S.zones.find(q => q.id === (f.zone || k[0])); if (!z) return; const [x, y] = P(night ? k[3] : k[1], night ? k[4] : k[2]); const rad = (24 + Math.sqrt(z.count) * 1.05) * m.sc * (1 + .06 * Math.sin(tt * 2 + k[1]));
      const c = z.occ >= .85 ? '239,95,87' : z.occ >= .7 ? '230,181,74' : '85,220,232'; blit(g, glow(c, night ? .42 : .34, night ? .14 : .1), x, y, rad); });
    if (HO.traffic) { const roads = ROADS[night ? 'night' : 'day'];
      const lw = (night ? 2.6 : 2.1) * Math.max(.7, m.sc), tl = 16 * m.sc; const B = { hf: [], ht: [], tf: [], tt: [] };
      cars.forEach(c => { const pts = roads[c.road]; const key = (night ? 'n' : 'd') + c.road; const L = lens[key] || (lens[key] = plen(pts)); const cong = N.congestion(['hadayek', 'desert', 'ring', 'axis'][c.road], S); c.t = (c.t + c.dir * dt * c.sp * (1.15 - cong) * 60 / L + 1) % 1; const p = N.along(pts, c.t); const [x, y] = P(p[0], p[1]);
        const head = c.dir > 0; const ang = p[2] + (head ? 0 : Math.PI); const dx = Math.cos(ang) * tl, dy = Math.sin(ang) * tl; (head ? B.hf : B.tf).push(x, y, x - dx * .45, y - dy * .45); (head ? B.ht : B.tt).push(x - dx * .45, y - dy * .45, x - dx, y - dy); });
      const run = (arr, col, al) => { if (!arr.length) return; g.strokeStyle = `rgba(${col},${al})`; g.beginPath(); for (let i = 0; i < arr.length; i += 4) { g.moveTo(arr[i], arr[i + 1]); g.lineTo(arr[i + 2], arr[i + 3]); } g.stroke(); };
      g.lineWidth = lw; g.lineCap = 'round'; const cH = night ? '255,236,200' : '255,255,255', cT = night ? '255,80,70' : '255,210,160';
      run(B.hf, cH, night ? .95 : .85); run(B.ht, cH, night ? .32 : .28); run(B.tf, cT, night ? .95 : .85); run(B.tt, cT, night ? .32 : .28);
      if (night) { g.lineWidth = lw * 3.2; run(B.hf, cH, .12); run(B.tf, cT, .12); }
      // shuttle pulses along central axis
      const ax = roads[3]; for (let i = 0; i < 5; i++) { const p = N.along(ax, (tt * .018 + i / 5) % 1); const [x, y] = P(p[0], p[1]); g.fillStyle = 'rgba(85,220,232,.95)'; g.beginPath(); g.arc(x, y, 3.2 * Math.max(.8, m.sc), 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(85,220,232,.35)'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 6 * Math.max(.8, m.sc), 0, Math.PI * 2); g.stroke(); }
    }
    if (HO.scan) { // digital-twin scan sweep
      const W = st.clientWidth, H = st.clientHeight; const sx = ((tt * 70) % (W + 400)) - 200; void W; const gr = g.createLinearGradient(sx - 120, 0, sx + 6, 0); gr.addColorStop(0, 'rgba(85,220,232,0)'); gr.addColorStop(.92, `rgba(85,220,232,${night ? .10 : .07})`); gr.addColorStop(1, `rgba(85,220,232,${night ? .55 : .4})`); g.fillStyle = gr; g.fillRect(sx - 120, 0, 126, H);
      g.strokeStyle = `rgba(85,220,232,${night ? .05 : .045})`; g.lineWidth = 1; for (let x = (sx % 60); x < W; x += 60) { if (Math.abs(x - sx) < 160) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } }
    }
    if (night) { const k = MK.find(q => q[0] === 'A8'); const [x, y] = P(k[3], k[4]); blit(g, glow('150,240,255', .35, .12), x, y, 40 * m.sc * (1 + .25 * Math.sin(tt * 3))); }
    ambient(g, P, m, tt, dt, night, S);
    heroFX(g, P, m, tt, dt, night, S);
    g.restore();
  };
  if (window.IntersectionObserver) { const io = new IntersectionObserver(e => { st._off = !e[0].isIntersecting; }); io.observe(st); }
  cancelAnimationFrame(heroRAF); heroRAF = requestAnimationFrame(frame);
}
const wxIcon = w => w.day ? `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="9" fill="#E6B54A"/><g stroke="#E6B54A" stroke-width="2.4" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="${24 + 14 * Math.cos(a * Math.PI / 180)}" y1="${24 + 14 * Math.sin(a * Math.PI / 180)}" x2="${24 + 19 * Math.cos(a * Math.PI / 180)}" y2="${24 + 19 * Math.sin(a * Math.PI / 180)}"/>`).join('')}</g></svg>` : `<svg viewBox="0 0 48 48"><path d="M33 30a12 12 0 1 1-12-17 10 10 0 0 0 12 17z" fill="#C5A77A"/><circle cx="36" cy="12" r="1.4" fill="#E9E2D5"/><circle cx="40" cy="22" r="1" fill="#E9E2D5"/></svg>`;

/* ---- live keys ---- */
Object.assign(N.live, {
  inside: S => F.int(S.inside), totalToday: S => F.int(S.totalToday), hotelOcc: S => F.pct(S.hotelOcc, 1), loadMW: S => F.mw(S.load), revToday: S => F.usd(S.revTotal),
  alertsOpen: S => String(N.alerts.filter(a => !a.resolved && a.sev !== 'ok').length), sScore: S => String(S.sScore), restOcc: S => F.pct(S.restOcc), entAct: S => F.pct(S.entActivity),
  solarMW: S => F.mw(S.solar), renewShare: S => F.pct(S.renewShare), waterToday: S => F.int(S.waterToday), wasteState: S => `${F.dec(S.wasteToday, 1)} t`, capUse: S => F.pct(S.totalToday / S.capacityDaily),
  insideFoot: S => `${F.pct(S.dayInside / 36000)} of instant capacity`, totalFoot: S => `of ${F.int(S.day.VDAY)} forecast today`, solarFoot: S => `${F.pct(S.solar / S.load)} of current demand`,
  loadFoot: S => `Solar ${F.mw(S.solar)} · Grid ${F.mw(S.grid)}${S.batt > 50 ? ' · BESS ' + F.mw(S.batt) : ''} MW`, revFoot: S => `Day projection ${F.usd(S.revDay)}`,
  wxT: S => Math.round(S.w.T) + '°C', wxCond: S => S.w.cond, wxRH: S => Math.round(S.w.RH) + '%', wxWind: S => Math.round(S.w.wind) + ' km/h', wxAQI: S => `${S.w.aqi} <span class="muted" style="font-weight:400">${S.w.aqi > 100 ? 'USG' : 'Mod.'}</span>`, wxUV: S => S.w.uv.toFixed(1), wxPM: S => Math.round(S.w.pm10) + ' µg', wxVis: S => F.dec(S.w.vis, 1) + ' km',
  waterFoot: S => `${F.int(S.waterFlow)} m³/h now · 34% recycled`, eToday: S => F.int(S.eToday / 1000), hourLbl: S => F.hm(S.h), dayLbl: S => N.DOW[S.loc.getUTCDay()] + ' ' + S.loc.getUTCDate() + ' ' + N.MON[S.loc.getUTCMonth()],
  sim: S => (N.SIM.speed === 1 ? 'Live' : '×' + N.SIM.speed),
});

V.overview = {
  flush: true,
  render() {
    const S = N.S();
    const mk = MK.map(k => `<div class="mk ${k[5] === 'ext' ? 'ext' : ''}" data-id="${k[0]}"><div class="dot"></div><div class="mcard"></div></div>`).join('');
    const hk = (label, live, unit, foot, go, bar) => `<div class="glass hk" data-go="${go}"><small class="muted">${label}</small><b><span data-live="${live}"></span>${unit ? `<em>${unit}</em>` : ''}</b><div class="hkf muted" data-live="${foot}"></div>${bar ? `<div class="bar-mini"><i data-live-w="${bar}"></i></div>` : ''}</div>`;
    N.live.insideW = S => S.dayInside / 36000; N.live.hotelW = S => S.hotelOcc; N.live.sW = S => S.sScore / 100; N.live.capW = S => S.totalToday / S.capacityDaily;
    N.live.alertsFoot = S => { const c = N.alerts.filter(a => !a.resolved && a.sev === 'crit').length; return `${c} critical · ${N.alerts.filter(a => !a.resolved && a.sev === 'warn').length} warnings`; };
    N.live.sFoot = S => `Renewables ${F.pct(S.renewProj)} of today's energy`; N.live.hotelFoot = S => `${F.int(S.occRooms)} of ${F.int(S.hotelRooms)} rooms`;
    const opsRow = (label, live) => `<div class="orow"><span class="live-dot" style="color:var(--ok)"></span><span>${label}</span><span data-live="${live}"></span></div>`;
    N.live.opsGates = S => `<span class="chip ok">2/2 open</span>`; N.live.opsShuttle = S => `<span class="chip ok">${D.fleet.filter(v => v.status === 'In service').length}/${D.fleet.length} active</span>`;
    N.live.opsGrid = S => S.grid > 22000 ? `<span class="chip warn">High import</span>` : `<span class="chip ok">Stable</span>`; N.live.opsBess = S => `<span class="chip ${S.soc < .18 ? 'warn' : 'info'}">${F.pct(S.soc)} SoC</span>`;
 N.live.opsWater = S => `<span class="chip warn">1 leak watch</span>`;
    const seLogo = `<span class="se-logo"><img src="${window.NEVERA_IMG.se}" alt="Schneider Electric"></span>`;
    return `<section class="hero ${HO.fill ? 'fill' : ''}">
      <div class="hero-frame">
        <div class="hero-backdrop day" style="background-image:url(${window.NEVERA_IMG.day})"></div><div class="hero-backdrop night" style="background-image:url(${window.NEVERA_IMG.night})"></div>
        <div class="hero-stage"><div class="hero-img day" style="inset:0;animation:none;background-image:url(${window.NEVERA_IMG.day})"></div><div class="hero-img night" style="inset:0;animation:none;background-image:url(${window.NEVERA_IMG.night})"></div><canvas></canvas>${mk}</div>
        <div class="hero-tools">
          <div class="glass htog" data-htog>${[['markers', 'pin', 'Markers'], ['crowd', 'visitors', 'Crowd'], ['traffic', 'car', 'Traffic'], ['drones', 'cam', 'Drones'], ['scan', 'layers', 'Scan']].map(([k, ic, l]) => `<button data-k="${k}" class="${HO[k] ? 'on' : ''}">${I(ic)}${l}</button>`).join('')}</div>
          <div class="glass timeline">${I('clock', '')}<span>Sim time</span><input type="range" min="0" max="23.9" step=".1" data-scrub value="${S.h.toFixed(1)}"><b data-live="hourLbl" class="num"></b><button class="btn sm" data-live-btn style="height:26px">Live</button></div>
          <div class="glass htog"><button data-fit class="${HO.fill ? '' : 'on'}">${I('full')}${HO.fill ? 'Fill screen' : 'Full view'}</button><button data-open3d>${I('twin')}3D twin</button></div>
        </div>
      </div>
      <div class="hero-ticker"><span class="tk-lbl"><i class="live-dot"></i>Live activity</span><div class="tk-track" data-ticker></div></div>
      <div class="hero-kpis">
        ${hk('Visitors inside', 'inside', '', 'insideFoot', 'visitors', 'insideW')}${hk('Total visitors today', 'totalToday', '', 'totalFoot', 'visitors', 'capW')}${hk('Hotel occupancy', 'hotelOcc', '', 'hotelFoot', 'hotels', 'hotelW')}
        ${hk('Power demand', 'loadMW', 'MW', 'loadFoot', 'energy')}${hk('Revenue today', 'revToday', '', 'revFoot', 'finance')}${hk('Operational alerts', 'alertsOpen', 'open', 'alertsFoot', 'ai')}${hk('Sustainability score', 'sScore', '/100', 'sFoot', 'environment', 'sW')}
      </div>
    </section>
    <div class="ov-body">
      <div class="grid g-311" style="margin-bottom:22px">
        <div class="card intro"><div class="eyebrow">Smart Destination Operating System</div><h1>NEVERA · Cairo</h1><p class="muted">Live digital twin of Egypt's next-generation tourism destination — connecting the Pyramids of Giza, the Grand Egyptian Museum and Saqqara with luxury hospitality, entertainment and smart infrastructure.</p>
          <div class="hs"><span class="chip ok"><span data-live="sim"></span>&nbsp;· <span data-live="hourLbl"></span></span><span class="chip gold nodot" data-live="dayLbl"></span><span class="chip info nodot">${N.state.theme === 'dark' ? 'Night view' : 'Day view'}</span></div>
          <div class="divider"></div><div class="partner"><span class="muted small">Energy management &amp;<br>smart infrastructure</span>${seLogo}</div><div class="partner" style="margin-top:12px"><span class="muted small">Industrial software &amp;<br>digital twin</span>${UI.logo('aveva')}</div></div>
        <div class="card wx"><div class="between"><b style="font-size:13px">Weather & environment</b><span class="small muted" data-live="wxCond"></span></div><div class="wt" style="margin-top:8px"><span data-wxicon>${wxIcon(S.w)}</span><b data-live="wxT"></b><div class="small muted" style="margin-left:auto;text-align:right">Giza Plateau · simulated<br>Sunrise 06:20 · Sunset 16:58</div></div>
          <div class="wg"><div><small class="muted">Humidity</small><span data-live="wxRH"></span></div><div><small class="muted">Wind NNW</small><span data-live="wxWind"></span></div><div><small class="muted">AQI</small><span data-live="wxAQI"></span></div><div><small class="muted">UV index</small><span data-live="wxUV"></span></div><div><small class="muted">PM10</small><span data-live="wxPM"></span></div><div><small class="muted">Visibility</small><span data-live="wxVis"></span></div></div></div>
        <div class="card ops"><div class="between" style="margin-bottom:6px"><b style="font-size:13px">Live operational status</b><span class="small muted">auto · 1s</span></div>${opsRow('Entry gates', 'opsGates')}${opsRow('Shuttle fleet', 'opsShuttle')}${opsRow('Grid connection', 'opsGrid')}${opsRow('Battery storage', 'opsBess')}${opsRow('CCTV network', 'opsCCTV')}${opsRow('Water network', 'opsWater')}</div>
      </div>
      ${UI.pageHead('Destination pulse', 'Key Indicators', 'All 13 headline indicators update every second from the shared simulation engine. Select any card to open its module.')}
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(205px,1fr))">
        ${UI.kpi({ label: 'Total visitors', icon: 'visitors', live: 'totalToday', footLive: 'totalFoot', go: 'visitors', bar: S.totalToday / S.capacityDaily, barLive: 'capW' })}
        ${UI.kpi({ label: 'Current visitors inside', icon: 'pin', live: 'inside', footLive: 'insideFoot', go: 'visitors', bar: .5, barLive: 'insideW' })}
        ${UI.kpi({ label: 'Daily visitor capacity', icon: 'gauge', value: F.int(65000), foot: '', footLive: 'capUse', go: 'visitors' })}
        ${UI.kpi({ label: 'Hotel occupancy', icon: 'hotel', live: 'hotelOcc', footLive: 'hotelFoot', go: 'hotels', bar: S.hotelOcc })}
        ${UI.kpi({ label: 'Restaurant occupancy', icon: 'dining', live: 'restOcc', foot: '12 NEVERA venues · seats in use', go: 'restaurants' })}
        ${UI.kpi({ label: 'Entertainment activity', icon: 'ent', live: 'entAct', foot: 'Park · shows · sports · plaza', go: 'entertainment' })}
        ${UI.kpi({ label: 'Energy consumption', icon: 'energy', live: 'eToday', unit: 'MWh today', footLive: 'loadFoot', go: 'energy' })}
        ${UI.kpi({ label: 'Renewable production', icon: 'solar', live: 'solarMW', unit: 'MW', footLive: 'solarFoot', go: 'energy' })}
        ${UI.kpi({ label: 'Water consumption', icon: 'water', live: 'waterToday', unit: 'm³ today', footLive: 'waterFoot', go: 'water' })}
        ${UI.kpi({ label: 'Waste management', icon: 'waste', live: 'wasteState', foot: 'collected today · 61% diverted', go: 'waste' })}
        ${UI.kpi({ label: 'Total revenue', icon: 'money', live: 'revToday', footLive: 'revFoot', go: 'finance' })}
        ${UI.kpi({ label: 'Operational alerts', icon: 'alert', live: 'alertsOpen', footLive: 'alertsFoot', go: 'ai' })}
        ${UI.kpi({ label: 'Sustainability score', icon: 'leaf', live: 'sScore', unit: '/100', footLive: 'sFoot', go: 'environment', bar: S.sScore / 100, barLive: 'sW', barColor: 'ok' })}
      </div>
      <div class="grid g-311 mt">
        ${UI.card('Visitor activity — today', '<div id="ovVis"></div>', { sub: 'inside now vs. forecast', right: `<button class="btn sm" data-go="visitors">Details</button>` })}
        ${UI.card('3D destination preview', `<div class="twin-mini" id="ovTwin"></div>`, { sub: 'drag to rotate', right: `<button class="btn sm primary" data-go="twin">${I('twin')}Full twin</button>` })}
        ${UI.card('Live alerts', '<div class="list" id="ovAlerts" style="max-height:290px;overflow:auto"></div>', { right: `<button class="btn sm" data-go="ai">AI center</button>` })}
      </div>
      <div class="grid g-21 mt">
        ${UI.card('Destination map — NEVERA & surroundings', `<div id="ovPlan">${UI.plan({ id: 'ovp', height: 470, layers: { rest: true, stations: true, parking: true, tech: true } })}</div>
          <div class="legend" style="margin:10px 0 0"><span><i style="background:var(--tq)"></i>NEVERA hotels</span><span><i style="background:var(--s2);border-radius:50%"></i>NEVERA restaurants</span><span><i style="background:transparent;border:1.5px dashed var(--gold);border-radius:50%"></i>Existing hotels (Mena House area)</span><span><i style="background:transparent;border:1.5px dashed var(--gold);transform:rotate(45deg)"></i>Existing restaurants</span><span><i style="background:var(--gold)"></i>Heritage sites</span><span><i style="background:var(--s3);transform:rotate(45deg)"></i>Transit stations</span><span><i style="background:var(--plan-road)"></i>Roads</span></div>`, { sub: 'schematic, oriented as the masterplan view', right: '<span class="tag">Al Wahat axis & Hadayek Al Ahram Rd preserved</span>' })}
        ${UI.card('Quick access — destination zones', `<div class="zone-btns" id="ovZones"></div><div class="divider"></div><div class="between small"><span class="muted">Existing (external) properties are shown for context only and carry no NEVERA operational data.</span></div>`, { sub: 'live utilisation' })}
      </div>
      <div class="grid g3 mt">
        ${UI.card('Energy mix — today', '<div id="ovEnergy"></div>', { sub: 'MW', right: `<button class="btn sm" data-go="energy">Energy</button>` })}
        ${UI.card('Revenue by sector — today so far', '<div id="ovRev"></div>', { right: `<button class="btn sm" data-go="finance">Finance</button>` })}
        ${UI.card('Environment now', '<div id="ovEnv"></div>', { right: `<button class="btn sm" data-go="environment">Environment</button>` })}
      </div>
    </div>`;
  },
  mount(root) {
    layoutHero(root); heroAnim(root); this.fillMarkers(root);
    root.querySelectorAll('.mk').forEach(m => m.addEventListener('click', () => { const id = m.dataset.id; if (id === 'G1' || id === 'G2') N.go('transport'); else N.openFacility(id); }));
    root.querySelector('[data-htog]').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; HO[b.dataset.k] = !HO[b.dataset.k]; b.classList.toggle('on', HO[b.dataset.k]); root.querySelectorAll('.mk').forEach(m => m.style.display = HO.markers ? '' : 'none'); });
    const sc = root.querySelector('[data-scrub]'); sc.addEventListener('input', () => { N.SIM.setHour(+sc.value); N.tickNow(); });
    root.querySelector('[data-live-btn]').addEventListener('click', () => { N.SIM.goLive(); N.setSpeed(1); N.tickNow(); });
    root.querySelector('[data-open3d]').addEventListener('click', () => N.go('twin'));
    root.querySelector('[data-fit]').addEventListener('click', e => { HO.fill = !HO.fill; root.querySelector('.hero').classList.toggle('fill', HO.fill); e.currentTarget.classList.toggle('on', !HO.fill); e.currentTarget.innerHTML = I('full') + (HO.fill ? 'Fill screen' : 'Full view'); layoutHero(root); });
    UI.bindPlan(root.querySelector('#ovPlan')); N.twin.mount(root.querySelector('#ovTwin'), 'mini'); tickStart(root);
    this.charts(root); this.update(root, N.S());
  },
  charts(root) {
    const S = N.S(), day = S.day; const hrs = N.hourly(h => F.hh(h)); const hi = Math.floor(S.h);
    const actual = N.hourly(h => h <= S.h ? Math.round(N.at(day.inside, h) + day.guests) : null); const fc = N.hourly(h => h >= hi ? Math.round(N.at(day.inside, h) + day.guests) : null);
    C.line(root.querySelector('#ovVis'), { labels: hrs, series: [{ name: 'Inside (actual)', data: actual, color: 's1', area: true }, { name: 'AI forecast', data: fc, color: 's4', dash: true }], nowIdx: hi, height: 250 });
    const sol = N.hourly(h => +(N.at(day.solar, h) / 1000).toFixed(2)), grid = N.hourly(h => +(N.at(day.grid, h) / 1000).toFixed(2)), bat = N.hourly(h => +(Math.max(0, N.at(day.batt, h)) / 1000).toFixed(2));
    C.line(root.querySelector('#ovEnergy'), { labels: hrs, series: [{ name: 'Solar', data: sol, color: 's4' }, { name: 'Battery', data: bat, color: 's3' }, { name: 'Grid', data: grid, color: 's1' }], stacked: true, yFmt: v => v.toFixed(0), tipFmt: v => v.toFixed(2) + ' MW', nowIdx: hi, height: 200 });
    C.donut(root.querySelector('#ovRev'), { items: D.sectors.map((s, i) => ({ name: s.name, value: S.revNow[s.id], color: ['s1', 's2', 's3', 's4', 's5', 's6', 's1'][i] })).slice(0, 6).concat([]), fmt: F.usd, center: { value: F.usd(S.revTotal), label: 'so far today' }, size: 160 });
    const env = root.querySelector('#ovEnv'); const w = S.w;
    env.innerHTML = `<div class="kv" style="grid-template-columns:repeat(2,1fr)"><div><small>Air quality (AQI)</small><b>${w.aqi}</b> ${UI.chip(w.aqi > 100 ? 'warn' : 'ok', w.aqi > 100 ? 'Unhealthy (sens.)' : 'Moderate')}</div><div><small>Temperature</small><b>${w.T.toFixed(1)}°C</b></div><div><small>Dust PM10</small><b>${Math.round(w.pm10)} µg/m³</b></div><div><small>Noise (plaza)</small><b>${Math.round(58 + S.dayInside / S.day.peakInside * 9)} dB(A)</b></div><div><small>Carbon today</small><b>${F.dec(S.eGridToday / 1000 * .47, 1)} tCO₂e</b></div><div><small>Renewable share</small><b>${F.pct(S.renewShare)}</b></div></div>`;
  },
  fillMarkers(root) { const S = N.S(); root.querySelectorAll('.mk').forEach(m => { const inf = heroMarkerInfo(m.dataset.id, S); if (!inf) return; m.classList.toggle('warn', inf.st === 'warn'); m.classList.toggle('crit', inf.st === 'crit'); m.querySelector('.mcard').innerHTML = `<b>${inf.name}</b>${inf.rows.map(r => `<div class="mr"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('')}`; }); },
  update(root, S) {
    this.fillMarkers(root);
    const sc = root.querySelector('[data-scrub]'); if (sc && document.activeElement !== sc) sc.value = S.h.toFixed(1);
    const wi = root.querySelector('[data-wxicon]'); if (wi) wi.innerHTML = wxIcon(S.w);
    const za = root.querySelector('#ovZones'); if (za) { za.innerHTML = S.zones.map(z => `<button class="zb" data-z="${z.id}"><b>${z.short}</b><small><span>${F.int(z.count)} visitors</span><span style="color:var(--${z.status})">${F.pct(z.occ)}</span></small><div class="bar-mini"><i style="width:${Math.min(100, z.occ * 100)}%;background:var(--${z.status === 'ok' ? 'tq' : z.status})"></i></div></button>`).join(''); za.querySelectorAll('.zb').forEach(b => b.onclick = () => N.openZone(b.dataset.z)); }
    const al = root.querySelector('#ovAlerts'); if (al) al.innerHTML = N.alerts.filter(a => !a.resolved).slice(0, 8).map(a => UI.li(a.sev, a.title, a.body, F.hm(a.at))).join('') || '<div class="empty">No open alerts</div>';
    if (Math.floor(S.t) % 15 === 0 || N.SIM.speed > 1) this.charts(root);
  },
  resize(root) { layoutHero(root); N.twin.resize(); },
  unmount() { cancelAnimationFrame(heroRAF); tickStop(); N.twin.unmount(); },
};

/* ---------- TAB 02: 3D DIGITAL TWIN ---------- */
V.twin = {
  render() {
    const L = N.twin.layers ? N.twin.layers() : {};
    const lay = [['buildings', '3D buildings', 's1'], ['labels', 'Labels & live values', 's4'], ['heat', 'Visitor density heatmap', 's2'], ['peds', 'Pedestrian movement', 's4'], ['vehicles', 'Vehicles & shuttles', 's3'], ['traffic', 'Traffic conditions', 's6'], ['routes', 'Shuttle access routes', 's5'], ['energy', 'Energy flow', 's4'], ['water', 'Water network', 's1'], ['cctv', 'CCTV cameras', 's3'], ['emergency', 'Emergency & evacuation', 's6'], ['trees', 'Landscape & trees', 's6']];
    return `${UI.pageHead('TAB 02 · Digital twin', '3D Digital Twin', 'Zoom, rotate and explore NEVERA. Select any building for live status. Layers and category filters update the model in real time.', `${UI.poweredBy('aveva')}${UI.seg('tw2d', [['3d', '3D model'], ['2d', '2D site plan']], '3d')}`)}
    <div class="twin-wrap" id="twinWrap">
      <div class="glass twin-panel"><h4>Map layers</h4>${lay.map(([k, l, c]) => `<label class="chk"><input type="checkbox" data-layer="${k}" ${(L[k] ?? ['buildings', 'labels', 'peds', 'vehicles', 'trees'].includes(k)) ? 'checked' : ''}><i style="background:var(--${c})"></i>${l}</label>`).join('')}
        <h4>Filter by category</h4><select class="sel" data-cat style="width:100%;height:32px">${N.twin.CATS.map(c => `<option value="${c[0]}">${c[1]}</option>`).join('')}</select>
        <h4>Live layer legend</h4><div class="small muted" style="line-height:1.7"><span style="color:#3CC48B">■</span> Free-flow / normal &nbsp;<span style="color:#E6B54A">■</span> Busy &nbsp;<span style="color:#EF5F57">■</span> Congested</div></div>
      <div class="glass twin-info"></div>
      <div class="glass twin-bottom">${[['overview', 'Overview'], ['pyramids', 'Pyramids'], ['hotels', 'Hotels'], ['park', 'Park'], ['energy', 'Solar & BESS'], ['south', 'South gate'], ['top', 'Top-down']].map(p => `<button data-preset="${p[0]}">${p[1]}</button>`).join('')}<button data-orbit>${I('play')} Fly-around</button></div>
    </div>
    <div id="twin2d" class="card hide" style="margin-top:0"><div id="tw2plan">${UI.plan({ id: 'tw2', height: Math.max(520, innerHeight - 250), layers: { rest: true, stations: true, parking: true, tech: true, routes: true, heat: true } })}</div></div>
    <div class="grid g4 mt" id="twKpis"></div>`;
  },
  mount(root) {
    N.twin.mount(root.querySelector('#twinWrap'), 'full'); N.twin.preset('overview');
    root.querySelectorAll('[data-layer]').forEach(c => c.addEventListener('change', () => N.twin.layer(c.dataset.layer, c.checked)));
    root.querySelector('[data-cat]').addEventListener('change', e => N.twin.filter(e.target.value));
    root.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => N.twin.preset(b.dataset.preset)));
    const ob = root.querySelector('[data-orbit]'); let orb = false; ob.addEventListener('click', () => { orb = !orb; N.twin.autoRotate(orb); ob.innerHTML = orb ? I('pause') + ' Stop' : I('play') + ' Fly-around'; });
    UI.bindSeg(root, 'tw2d', v => { root.querySelector('#twinWrap').classList.toggle('hide', v === '2d'); root.querySelector('#twin2d').classList.toggle('hide', v !== '2d'); if (v === '3d') N.twin.resize(); });
    UI.bindPlan(root.querySelector('#tw2plan')); this.update(root, N.S());
  },
  update(root, S) {
    const k = root.querySelector('#twKpis'); if (k) k.innerHTML = [
      UI.kpi({ label: 'Visitors inside', icon: 'visitors', value: F.int(S.inside), foot: `${S.zones.filter(z => z.status !== 'ok').length} zones above comfort level` }),
      UI.kpi({ label: 'Vehicles in service', icon: 'transport', value: D.fleet.filter(v => v.status === 'In service').length, unit: '/ ' + D.fleet.length, foot: `${F.pct(N.congestion('hadayek', S))} congestion on Hadayek Rd` }),
      UI.kpi({ label: 'Power demand', icon: 'energy', value: F.mw(S.load), unit: 'MW', foot: `Solar ${F.mw(S.solar)} MW · BESS ${F.pct(S.soc)}` }),
      UI.kpi({ label: 'Parking occupancy', icon: 'car', value: F.pct(S.parking.reduce((s, p) => s + p.used, 0) / S.parking.reduce((s, p) => s + p.cap, 0)), foot: `${F.int(S.parking.reduce((s, p) => s + p.cap - p.used, 0))} free bays` })].join('');
    const vl = root.querySelector('#tw2plan svg'); if (vl && !root.querySelector('#twin2d').classList.contains('hide')) UI.planVehicles(vl);
  },
  resize() { N.twin.resize(); },
  unmount() { N.twin.unmount(); },
};
})();
