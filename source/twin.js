/* NEVERA — 3D Digital Twin (Three.js). Procedural model built on the same coordinates as the site plan. */
(function () {
const TW = N.twin = {}; const D = N.D, F = N.F;
let THREE, R, scene, cam, ctl, ray, ptr, host = null, labelsEl = null, mode = 'full', running = false, built = false;
const L = { buildings: true, labels: true, heat: false, peds: true, vehicles: true, traffic: false, routes: false, energy: false, water: false, cctv: false, emergency: false, trees: true };
let catFilter = 'all';
const G = {}; const facs = []; const anim = {}; const pick = []; const nightMats = []; const lampMats = [];
let sun, hemi, amb, selRing, selected = null, flyAnim = null, isNight = true;
const CATS = [['all', 'All facilities'], ['heritage', 'Heritage (external)'], ['hotel', 'NEVERA hotels'], ['ext', 'Existing hotels & dining'], ['rest', 'Restaurants & cafés'], ['ent', 'Entertainment & culture'], ['conf', 'Conference & media'], ['retail', 'Shopping & retail'], ['sports', 'Sports & leisure'], ['res', 'Residential & VIP'], ['mob', 'Parking & transport'], ['util', 'Utilities & emergency']];
TW.CATS = CATS;

/* ---------- textures ---------- */
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
let facadeTex, facadeEm, glowTex, sandTex;
function makeTextures() {
  facadeTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = '#5d7c8c'; g.fillRect(x * 16 + 2, y * 16 + 4, 12, 9); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x * 16 + 2, y * 16 + 4, 12, 2); } });
  facadeEm = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const r = N.rng(9); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { if (r() < .72) { g.fillStyle = r() < .8 ? '#ffcf8a' : '#9fe8ff'; g.fillRect(x * 16 + 2, y * 16 + 4, 12, 9); } } });
  glowTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  glowTex.wrapS = glowTex.wrapT = THREE.ClampToEdgeWrapping;
  sandTex = canvasTex(256, 256, (g, w, h) => { const r = N.rng(4); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${150 + r() * 60},${120 + r() * 50},${80 + r() * 40},${r() * .12})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } });
}
function fMat(color, rx = 1, ry = 1, o = {}) {
  const map = facadeTex.clone(); map.needsUpdate = true; map.repeat.set(rx, ry); const em = facadeEm.clone(); em.needsUpdate = true; em.repeat.set(rx, ry);
  const m = new THREE.MeshStandardMaterial({ color, map, emissiveMap: em, emissive: new THREE.Color(o.em || '#ffd59a'), emissiveIntensity: 0, roughness: o.rough ?? .55, metalness: o.metal ?? .15 });
  nightMats.push([m, o.night ?? 1.15]); return m;
}
const sMat = (color, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .75, metalness: o.metal ?? .05, emissive: new THREE.Color(o.em || '#000'), emissiveIntensity: 0, transparent: !!o.opacity, opacity: o.opacity ?? 1 }); if (o.night) nightMats.push([m, o.night]); return m; };

/* ---------- geometry helpers ---------- */
function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; }
function box(w, h, d, color, x, z, o = {}) { const fm = fMat(color, Math.max(1, w / 3.2), Math.max(1, h / 2.4), o), rm = sMat(o.roof || '#b9b3a6'); const m = mesh(new THREE.BoxGeometry(w, h, d), [fm, fm, rm, rm, fm, fm], x, (o.y || 0) + h / 2, z); if (o.ry) m.rotation.y = o.ry; return m; }
function arcSlab(rIn, rOut, a0, a1, h, color, o = {}) {
  const s = new THREE.Shape(); const n = 40; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const p = [Math.cos(a) * rOut, Math.sin(a) * rOut]; i ? s.lineTo(...p) : s.moveTo(...p); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; s.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-Math.PI / 2);
  const fm = fMat(color, (rOut * (a1 - a0)) / 3.2, h / 2.4, o); return mesh(g, [sMat(o.roof || '#c9c3b6'), fm]);
}
function ring(rIn, rOut, h, color, o) { return arcSlab(rIn, rOut, 0, Math.PI * 2, h, color, o); }
function ribbon(pts, width, y, mat) {
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const nx = -dz * width / 2, nz = dx * width / 2; pos.push(pts[i][0] + nx, y, pts[i][1] + nz, pts[i][0] - nx, y, pts[i][1] - nz); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); mat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
function densify(pts, step = 2) { const out = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([N.lerp(a[0], b[0], k / n), N.lerp(a[1], b[1], k / n)]); } out.push(pts[pts.length - 1]); return out; }
function fac(id, name, cat, x, z, children, h = 6) { const g = new THREE.Group(); g.position.set(x, 0, z); children.forEach(c => g.add(c)); g.userData = { fid: id, name, cat, h }; g.traverse(o => { if (o.isMesh) { o.userData.fid = id; pick.push(o); } }); G.buildings.add(g); facs.push(g); return g; }

/* ---------- build ---------- */
function build() {
  THREE = window.THREE; makeTextures();
  scene = new THREE.Scene(); scene.fog = new THREE.Fog('#6C503C', 260, 520);
  ['buildings', 'ground', 'roads', 'trees', 'heat', 'peds', 'vehicles', 'traffic', 'routes', 'energy', 'water', 'cctv', 'emergency', 'lamps', 'fx'].forEach(k => { G[k] = new THREE.Group(); scene.add(G[k]); });
  hemi = new THREE.HemisphereLight('#dfefff', '#a08a66', 1.2); scene.add(hemi);
  amb = new THREE.AmbientLight('#ffffff', .25); scene.add(amb);
  sun = new THREE.DirectionalLight('#fff1dc', 2.6); sun.position.set(-120, 160, 90); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 130, bottom: -130, near: 10, far: 500 }); sun.shadow.bias = -0.0006; scene.add(sun);

  // --- desert terrain with dunes
  const tg = new THREE.PlaneGeometry(560, 420, 140, 105); tg.rotateX(-Math.PI / 2); const tp = tg.attributes.position; const cols = []; const c1 = new THREE.Color('#d9c294'), c2 = new THREE.Color('#c7a874');
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); const inDev = ((x) / 104) ** 2 + ((z - 4) / 58) ** 2; let y = (N.noise(1, x * .035 + 50) * .6 + N.noise(2, z * .04 + 90) * .5 + N.noise(7, (x + z) * .02 + 20) * .8) * 1.6; if (inDev < 1.15) y *= Math.max(0, (inDev - .85) / .3); if (z > 56 || (x > 50 && z < -60 && x > -z * .9)) y *= .2; tp.setY(i, Math.max(-.6, y) - .25); const cc = c1.clone().lerp(c2, (N.noise(3, x * .05 + z * .03) + 1) / 2); cols.push(cc.r, cc.g, cc.b); }
  tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); tg.computeVertexNormals();
  const tmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: sandTex }); sandTex.repeat.set(10, 8);
  G.ground.add(mesh(tg, tmat, 0, 0, 0, false));
  // development landscape
  const dev = new THREE.Mesh(new THREE.CircleGeometry(1, 96), sMat('#6f8f5b', { rough: .95 })); dev.rotation.x = -Math.PI / 2; dev.scale.set(96, 51, 1); dev.position.set(0, .05, 4); dev.receiveShadow = true; G.ground.add(dev);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(1, 64), sMat('#d8d0bf', { rough: .9 })); plaza.rotation.x = -Math.PI / 2; plaza.scale.set(30, 12, 1); plaza.position.set(12, .07, -2); G.ground.add(plaza);
  // urban context (Giza & Hadayek)
  const urb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), sMat('#cdbb9c', { rough: .9 }), 900); const r = N.rng(21); const m4 = new THREE.Matrix4(); let k = 0;
  for (let i = 0; i < 2400 && k < 900; i++) { const x = -160 + r() * 330, z = -130 + r() * 230; const top = z < -60 && x > 60 + (-z - 100) * -.9 && x > (z + 100) * -.6 + 56; const right = x > 122; const bottom = z > 70; if (!(top || right || bottom)) continue; if (Math.abs(z - 64) < 6 || (x > 100 && x < 125)) continue; const w = 3 + r() * 5, hh = 1.5 + r() * (bottom ? 5 : 9), d = 3 + r() * 5; m4.compose(new THREE.Vector3(x, hh / 2, z), new THREE.Quaternion(), new THREE.Vector3(w, hh, d)); urb.setMatrixAt(k++, m4); }
  urb.count = k; urb.castShadow = urb.receiveShadow = true; G.ground.add(urb);

  // --- roads
  const asphalt = sMat('#3c4248', { rough: .9 }), mark = new THREE.MeshBasicMaterial({ color: '#e9e2d5' });
  Object.entries(D.roads).forEach(([key, rd]) => { const pts = densify(rd.pts, 2); G.roads.add(ribbon(pts, rd.w, .12, asphalt)); if (rd.w > 3) G.roads.add(ribbon(pts, .18, .14, mark)); });
  // street lamps along ring + axis (night only)
  const lampPts = []; ['ring', 'axis', 'ns', 'hadayek'].forEach(key => { const pts = densify(D.roads[key].pts, 7); pts.forEach(p => lampPts.push(p)); });
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffd18a' }); lampMats.push(lampMat);
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.35, 8, 6), lampMat, lampPts.length); lampPts.forEach((p, i) => { m4.makeTranslation(p[0] + 1.8, 1.6, p[1]); lamps.setMatrixAt(i, m4); }); G.lamps.add(lamps);
  const glowM = new THREE.SpriteMaterial({ map: glowTex, color: '#ffbf6b', transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending });
  lampPts.forEach((p, i) => { if (i % 2) return; const s = new THREE.Sprite(glowM); s.position.set(p[0] + 1.8, 1.6, p[1]); s.scale.set(5, 5, 1); G.lamps.add(s); });

  // --- heritage: pyramids (external)
  const stone = new THREE.MeshStandardMaterial({ color: '#d6b98a', roughness: .95, emissive: new THREE.Color('#ffb347'), emissiveIntensity: 0, map: sandTex }); nightMats.push([stone, .32]);
  const pyr = (r0, h, x, z) => { const g = new THREE.ConeGeometry(r0, h, 4, 1); g.rotateY(Math.PI / 4); return mesh(g, stone, x, h / 2, z); };
  fac('E1', 'The Pyramids of Giza', 'heritage', 0, 0, [pyr(9.5, 12.5, -60, -72), pyr(8.6, 12, -49, -70), pyr(5.2, 6.8, -39, -68), pyr(1.6, 2, -35, -64), pyr(1.6, 2, -33, -66), pyr(1.6, 2, -31, -68)]).userData.anchor = [-50, 14, -70];
  // GEM
  const gs = new THREE.Shape([[-13, 4], [-8, -5], [14, -7], [12, 3], [-2, 6]].map(p => new THREE.Vector2(...p))); const gg = new THREE.ExtrudeGeometry(gs, { depth: 3.4, bevelEnabled: true, bevelSize: .6, bevelThickness: .6 }); gg.rotateX(-Math.PI / 2);
  const gemM = fMat('#efe9dc', 6, 1.4, { night: .9 });
  const gem = mesh(gg, [sMat('#d6cfc0'), gemM]); const gemRoof = mesh(new THREE.ConeGeometry(4, 3, 3), sMat('#c8bfa9'), 6, 4.2, -2);
  fac('E2', 'Grand Egyptian Museum (GEM)', 'heritage', -8, -61, [gem, gemRoof]).userData.anchor = [-8, 7, -61];
  // Saqqara step pyramid
  const sq = []; for (let i = 0; i < 6; i++) sq.push(mesh(new THREE.BoxGeometry(9 - i * 1.3, 1.1, 6.5 - i * 1), stone, 0, .55 + i * 1.1, 0));
  fac('E3', 'Saqqara (≈17 km, direction)', 'heritage', 40, -96, sq).userData.anchor = [40, 9, -96];
  // Sound & Light seating + beams
  const slg = []; for (let i = 0; i < 4; i++) { const a = arcSlab(4 + i * 1.6, 5.4 + i * 1.6, Math.PI * 1.1, Math.PI * 1.9, .4 + i * .45, '#bfae90'); slg.push(a); }
  const slF = fac('A2', 'Sound & Light Show Area', 'ent', -78, -46, slg); slF.userData.zone = 'sl';
  anim.beams = []; const beamM = new THREE.MeshBasicMaterial({ color: '#7fe7ff', transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  [['#7fe7ff', -58], ['#ffcf7a', -49], ['#c58bff', -40]].forEach(([c, tx], i) => { const m = beamM.clone(); m.color.set(c); const g = new THREE.ConeGeometry(2.4, 32, 16, 1, true); g.translate(0, -16, 0); const b = new THREE.Mesh(g, m); b.position.set(-74 + i * 3, 1, -50); b.lookAt(tx, 10, -71); b.rotateX(Math.PI / 2); G.fx.add(b); anim.beams.push(b); });

  // --- existing hotel cluster (Mena House area) - external, gold rings
  const extM = { roof: '#bda988' };
  [[-40, -55], [-28, -50], [-62, -52]].forEach(([x, z], ci) => { const kids = []; const rr = N.rng(40 + ci); for (let i = 0; i < 6; i++) kids.push(box(2.5 + rr() * 3, 2 + rr() * 3.5, 2.5 + rr() * 3, '#d8c7a6', (rr() - .5) * 9, (rr() - .5) * 6, extM)); const gr = new THREE.Mesh(new THREE.RingGeometry(7.5, 8.1, 48), new THREE.MeshBasicMaterial({ color: '#C5A77A', transparent: true, opacity: .8 })); gr.rotation.x = -Math.PI / 2; gr.position.y = .2; kids.push(gr); fac(['X1', 'X2', 'X3'][ci], D.extHotels[ci].name, 'ext', x, z, kids); });

  // --- NEVERA hotels
  const H = id => D.hotels.find(h => h.id === id);
  { const a = arcSlab(9, 12.5, Math.PI * 1.08, Math.PI * 1.92, 9.5, '#f1ece2'); const b = arcSlab(9, 12.5, Math.PI * 1.15, Math.PI * 1.85, 2, '#f1ece2', { y: 0 }); b.position.y = 9.5; b.scale.set(.96, 1, .96); const pool = mesh(new THREE.CircleGeometry(3.4, 32), sMat('#3fc3d8', { rough: .1, metal: .2, em: '#3fc3d8', night: .6 }), 0, .2, -2, false); pool.rotation.x = -Math.PI / 2; fac('H1', H('H1').name, 'hotel', 2, -25, [a, b, pool]); }
  { const kids = [box(16, 7.5, 5, '#ebe6dc', 0, 0), box(5, 9, 5, '#ebe6dc', -6, -1), box(5, 9, 5, '#ebe6dc', 6, -1)]; fac('H2', H('H2').name, 'hotel', 24, -34, kids); }
  { const kids = [box(6, 6, 6, '#e7dccb', 0, 0, { ry: .3 }), box(4, 4, 4, '#e7dccb', -5, 3, { ry: .3 })]; fac('H3', H('H3').name, 'hotel', -10, -36, kids); }
  fac('H4', H('H4').name, 'hotel', 36, -25, [box(11, 5.5, 5.5, '#efe3cf', 0, 0, { ry: -.15 })]);
  fac('H5', H('H5').name, 'hotel', 70, -27, [box(7, 7, 7, '#dfe6ea', 0, 0, { metal: .4, rough: .3 })]);
  { const kids = []; for (let i = 0; i < 8; i++) kids.push(box(2.6, 1.6, 2.6, '#efe7d8', (i % 4) * 4.5 - 7, Math.floor(i / 4) * 5 - 2)); fac('H6', H('H6').name, 'hotel', -66, 40, kids); }

  // --- Entertainment park (wheel, coaster, rides, dome)
  { const kids = []; const ws = new THREE.Group(); const tor = mesh(new THREE.TorusGeometry(6, .18, 8, 48), sMat('#e9e2d5', { metal: .6, rough: .3, em: '#ff7ad9', night: 1.4 })); ws.add(tor);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const sp = mesh(new THREE.CylinderGeometry(.06, .06, 6), sMat('#cfd6db')); sp.rotation.z = a; sp.position.set(Math.cos(a + Math.PI / 2) * 3, Math.sin(a + Math.PI / 2) * 3, 0); ws.add(sp); const cab = mesh(new THREE.BoxGeometry(.8, .8, .8), sMat(['#28B7C5', '#C5A77A', '#ff7ad9', '#9b8cff'][i % 4], { em: ['#28B7C5', '#ffcf7a', '#ff7ad9', '#9b8cff'][i % 4], night: 1.2 })); cab.position.set(Math.cos(a) * 6, Math.sin(a) * 6, 0); ws.add(cab); }
    ws.position.set(8, 7.4, -2); kids.push(ws); anim.wheel = ws;
    const leg = new THREE.CylinderGeometry(.18, .25, 8); [-1, 1].forEach(s => { const l = mesh(leg, sMat('#cfd6db'), 8 + s * 1.6, 3.6, -2); l.rotation.z = s * .2; kids.push(l); });
    const cpts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; cpts.push(new THREE.Vector3(-4 + Math.cos(a) * 11, 1.5 + 3 * Math.max(0, Math.sin(a * 2)) + 1.6 * Math.sin(a * 5) ** 2, Math.sin(a) * 6)); }
    const curve = new THREE.CatmullRomCurve3(cpts, true); anim.curve = curve; kids.push(mesh(new THREE.TubeGeometry(curve, 200, .2, 6, true), sMat('#e04f6a', { em: '#ff5a7a', night: .9, metal: .3 })));
    const train = new THREE.Group(); for (let i = 0; i < 4; i++) { const c = mesh(new THREE.BoxGeometry(.9, .5, .6), sMat('#ffd166', { em: '#ffd166', night: 1 })); train.add(c); } kids.push(train); anim.train = train;
    const dome = mesh(new THREE.SphereGeometry(3.2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), sMat('#c79ad6', { opacity: .85, metal: .3, rough: .2, em: '#b07cff', night: .9 }), -12, 0, 5); kids.push(dome);
    const rr = N.rng(5); for (let i = 0; i < 9; i++) { const c = mesh(new THREE.ConeGeometry(1 + rr(), 2 + rr() * 2, 8), sMat(['#ef8fa7', '#7ec8e3', '#f3c969', '#a38ff0'][i % 4], { em: ['#ff8fb0', '#7ee8ff', '#ffd36b', '#b49bff'][i % 4], night: .7 }), -16 + rr() * 22, 1.4, -8 + rr() * 16); kids.push(c); }
    const pf = fac('A1', 'NEVERA Entertainment Park', 'ent', -30, -16, kids, 13); pf.userData.zone = 'park'; }
  // --- Lake + fountain
  { const water = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: '#2d9bb5', roughness: .08, metalness: .55, emissive: new THREE.Color('#0d6f86'), emissiveIntensity: 0 })); nightMats.push([water.material, .55]); water.rotation.x = -Math.PI / 2; water.scale.set(19, 6.5, 1); water.position.y = .15;
    const base = mesh(new THREE.CylinderGeometry(2.4, 2.8, .7, 24), sMat('#e6e0d3'), 0, .4, 0);
    const n = 700, pos = new Float32Array(n * 3), seeds = []; for (let i = 0; i < n; i++) seeds.push([Math.random() * Math.PI * 2, .5 + Math.random(), Math.random()]);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#bff6ff', size: .32, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending })); anim.fountain = { pts, seeds };
    const lf = fac('A8', 'Central Lake & Fountain Plaza', 'ent', 12, -2, [water, base, pts], 6); lf.userData.zone = 'lake'; }
  // --- Conference & convention center
  { const kids = [ring(8, 13.5, 3.2, '#e8e3d8'), mesh(new THREE.SphereGeometry(8.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), sMat('#9fc6d6', { metal: .7, rough: .15, em: '#55dce8', night: .55 }), 0, 1.5, 0)]; kids[1].scale.y = .42; const g = fac('A4', 'Conference & Convention Center', 'conf', 52, -12, kids, 6); g.scale.set(1.05, 1, .66); g.userData.zone = 'conf'; }
  // --- Media production city
  { const kids = [box(8, 4, 6, '#d8dde2', -7, -3, { metal: .3 }), box(8, 4, 6, '#d8dde2', 3, -3, { metal: .3 }), box(6, 6, 5, '#e7e2d8', -6, 5), box(5, 8, 5, '#dfe6ea', 4, 5, { metal: .4 }), box(4, 3, 4, '#d8dde2', 10, 3)];
    const dish = new THREE.Group(); const bowl = mesh(new THREE.SphereGeometry(2.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 3.2), sMat('#eef2f4', { metal: .5, rough: .3 })); bowl.material.side = THREE.DoubleSide; bowl.rotation.x = Math.PI * .75; dish.add(bowl); dish.add(mesh(new THREE.CylinderGeometry(.25, .4, 3), sMat('#9aa5ad'), 0, -1.5, 0)); dish.position.set(12, 3.4, -6); kids.push(dish); anim.dish = dish;
    const g = fac('A5', 'Media Production City', 'conf', 72, 4, kids, 8); g.userData.zone = 'media'; }
  // --- Retail & dining district (ring buildings)
  { const kids = [[-10, -3], [2, -4], [12, 2], [-4, 5]].map(([x, z], i) => { const m = ring(2.5, 5, 3 + (i % 2), '#e9e1d2'); m.position.set(x, 0, z); return m; }); [[-14, 5], [8, 6]].forEach(([x, z]) => kids.push(box(5, 3, 3, '#e2d7c4', x, z)));
    const g = fac('A7', 'Retail & Dining District', 'retail', -46, 6, kids, 6); g.userData.zone = 'retail'; }
  // --- Exhibition center (wave roof)
  { const roof = mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), sMat('#dcd3c4', { metal: .7, rough: .25, em: '#d9a86a', night: .22 })); roof.scale.set(17, 4.2, 7); roof.position.y = 1.4; const base = box(28, 1.8, 9, '#e9e4da', 0, 0);
    const g = fac('A3', 'Exhibition Center', 'ent', 12, 22, [roof, base], 6); g.userData.zone = 'expo'; }
  // --- Cultural village
  { const kids = []; const rr = N.rng(8); for (let i = 0; i < 10; i++) { const x = -6 + (i % 5) * 3, z = -3 + Math.floor(i / 5) * 5; kids.push(box(2.4, 1.8 + rr(), 2.4, '#e5d2b0', x, z, { roof: '#d2bb93' })); if (i % 3 === 0) kids.push(mesh(new THREE.SphereGeometry(.9, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), sMat('#efe6d4'), x, 2.6, z)); }
    const g = fac('A9', 'Cultural Village & Crafts Souq', 'ent', -18, 30, kids, 4); g.userData.zone = 'cultural'; }
  // --- Residential villas (instanced)
  { const n = 96, vg = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), sMat('#efe7d8', { em: '#ffcf8a', night: .14 }), n); const pg = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), sMat('#45c6dc', { rough: .1, em: '#45c6dc', night: .6 }), n); let j = 0;
    for (let i = 0; i < n; i++) { const cx = -19 + (i % 12) * 3.5, cz = -7 + Math.floor(i / 12) * 2.1 * 1; if (Math.abs(cx + 1) < 1.2) continue; m4.compose(new THREE.Vector3(cx, .9, cz), new THREE.Quaternion(), new THREE.Vector3(2.2, 1.8, 1.5)); vg.setMatrixAt(j, m4); m4.compose(new THREE.Vector3(cx + .6, .18, cz + .95), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), new THREE.Vector3(1, .45, 1)); pg.setMatrixAt(j, m4); j++; }
    vg.count = pg.count = j; vg.castShadow = true; vg.receiveShadow = true; const g = fac('res', 'Residential & VIP Zone', 'res', -58, 36, [vg, pg], 3); g.userData.zone = 'res'; }
  // --- Sports & leisure
  { const st = ring(7.5, 11, 4, '#e6e8ea', { metal: .4 }); st.scale.set(1.25, 1, 1); const pitch = mesh(new THREE.CircleGeometry(1, 32), sMat('#3f9a54'), 0, .2, 0, false); pitch.rotation.x = -Math.PI / 2; pitch.scale.set(9, 7.5, 1);
    const kids = [st, pitch]; [[-6, 12, '#2f7fc1'], [0, 12, '#2f7fc1'], [6, 12, '#3f9a54'], [12, 8, '#2f7fc1']].forEach(([x, z, c]) => { const p = mesh(new THREE.PlaneGeometry(4.5, 3), sMat(c), x, .18, z, false); p.rotation.x = -Math.PI / 2; kids.push(p); });
    const g = fac('A6', 'Sports & Leisure Complex', 'sports', 62, 30, kids, 6); g.userData.zone = 'sports'; }
  // --- tech & utilities
  { const n = 260, pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .12, 1), new THREE.MeshStandardMaterial({ color: '#1f3f66', metalness: .6, roughness: .25 }), n); let j = 0; const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.45);
    for (let r2 = 0; r2 < 13; r2++) for (let c = 0; c < 20; c++) { m4.compose(new THREE.Vector3(-10 + c * 1.05, .9, -14 + r2 * 2.3), q, new THREE.Vector3(1, 1, 1.6)); pm.setMatrixAt(j++, m4); }
    pm.castShadow = true; fac('T1', 'NEVERA Solar Field (24 MWp)', 'util', -109, 27, [pm], 3); }
  { const kids = []; for (let i = 0; i < 6; i++) kids.push(box(1.6, 1.4, 4, '#e8eef2', -4 + i * 1.9, 0, { metal: .3 })); fac('T2', 'Battery Energy Storage (30 MWh)', 'util', -104, 52, kids, 3); }
  fac('T3', 'Smart Operations Center & Data Center', 'util', 38, 46, [box(8, 4, 6, '#d5e2ea', 0, 0, { metal: .5, em: '#55dce8' })], 5);
  { const kids = [box(6, 3, 5, '#dfe3e6', -4, 0)]; [[3, -2], [7, -2], [3, 3], [7, 3]].forEach(([x, z]) => kids.push(mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.2, 24), sMat('#4aa7c4', { rough: .2, em: '#2a8fb0', night: .5 }), x, .6, z))); [[11, 0]].forEach(([x, z]) => kids.push(mesh(new THREE.CylinderGeometry(1.6, 1.6, 4.5, 20), sMat('#e8ecef', { metal: .4 }), x, 2.25, z))); fac('T4', 'Water Treatment & Recycling Plant', 'util', 84, 46, kids, 5); }
  { const k1 = box(7, 3.2, 5, '#f4f4f2', 0, 0); const cr = new THREE.Group(); [[2.6, .7], [.7, 2.6]].forEach(([w, d]) => cr.add(mesh(new THREE.BoxGeometry(w, .1, d), new THREE.MeshBasicMaterial({ color: '#e24b45' }), 0, 3.3, 0, false))); fac('T5', 'Medical & Emergency Center', 'util', -10, 44, [k1, cr], 4); }
  fac('T6', 'Fire & Rescue Station', 'util', 84, -32, [box(6, 2.6, 4, '#c9473f', 0, 0, { roof: '#9a332d' })], 3);
  fac('T7', 'Administration HQ', 'util', 24, 44, [box(6, 5, 5, '#dfe6ea', 0, 0, { metal: .35 })], 5);
  fac('T8', 'Waste Transfer & Recycling Center', 'util', 100, 28, [box(7, 2.5, 5, '#c8c2b3', 0, 0), mesh(new THREE.CylinderGeometry(1, 1, 3, 12), sMat('#5b8a5f'), 5, 1.5, 0)], 3);
  // restaurants markers (small pavilions)
  D.restaurants.forEach(rs => fac(rs.id, rs.name, 'rest', rs.x, rs.z, [mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.3, 8), sMat('#e8d9bd', { em: '#ffb36b', night: .9 }), 0, .65, 0), mesh(new THREE.ConeGeometry(1.5, .9, 8), sMat('#C5A77A'), 0, 1.75, 0)], 2.5));
  // parking lots with cars
  anim.lots = []; const carGeo = new THREE.BoxGeometry(.8, .5, 1.5); const carCols = ['#d9dee2', '#2b2f33', '#8c96a0', '#a8423a', '#3b5d8a', '#e9e2d5'];
  D.parking.forEach(p => { const w = p.id === 'P5' ? 8 : 16, d = p.id === 'P5' ? 6 : 11; const lot = mesh(new THREE.PlaneGeometry(w, d), sMat('#555b61', { rough: .9 }), 0, .16, 0, false); lot.rotation.x = -Math.PI / 2; const slots = []; for (let r2 = 0; r2 < Math.floor(d / 1.9); r2++) for (let c = 0; c < Math.floor(w / 1.05); c++) slots.push([-w / 2 + .6 + c * 1.05, -d / 2 + 1 + r2 * 1.9]);
    const cars = new THREE.InstancedMesh(carGeo, new THREE.MeshStandardMaterial({ roughness: .4, metalness: .5 }), slots.length); slots.forEach((s, i) => { m4.makeTranslation(s[0], .45, s[1]); cars.setMatrixAt(i, m4); cars.setColorAt(i, new THREE.Color(carCols[(i * 7) % carCols.length])); }); cars.castShadow = true;
    fac(p.id, p.name, 'mob', p.x, p.z, [lot, cars], 1.5); anim.lots.push({ p, cars, slots }); });
  D.stations.forEach(st => fac(st.id, st.name, 'mob', st.x, st.z, [mesh(new THREE.BoxGeometry(3, .15, 1.4), sMat('#28B7C5', { em: '#55dce8', night: 1 }), 0, 1.6, 0), mesh(new THREE.CylinderGeometry(.08, .08, 1.6), sMat('#cfd6db'), -1.3, .8, 0), mesh(new THREE.CylinderGeometry(.08, .08, 1.6), sMat('#cfd6db'), 1.3, .8, 0)], 2));

  // --- trees
  { const pts = []; const rr = N.rng(31); const roadPts = densify(D.roads.ring.pts, 4).concat(densify(D.roads.axis.pts, 4), densify(D.roads.ns.pts, 4)); roadPts.forEach((p, i) => { if (i % 2) return; pts.push([p[0] + 3.2, p[1] + 2.2]); pts.push([p[0] - 3.2, p[1] - 2.2]); });
    for (let i = 0; i < 260; i++) { const a = rr() * Math.PI * 2, rad = Math.sqrt(rr()); const x = Math.cos(a) * 92 * rad, z = 4 + Math.sin(a) * 48 * rad; if (Object.values(N.ui.ZSHAPE).some(s => s[0] === 'e' ? ((x - s[1]) / s[3]) ** 2 + ((z - s[2]) / s[4]) ** 2 < 1.1 : x > s[1] - 1 && x < s[1] + s[3] + 1 && z > s[2] - 1 && z < s[2] + s[4] + 1)) continue; pts.push([x, z]); }
    const tr = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), sMat('#4f7d45', { rough: .9 }), pts.length); const tk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .16, 1.4, 5), sMat('#6b5a44'), pts.length);
    pts.forEach((p, i) => { const s = .55 + rr() * .5; m4.compose(new THREE.Vector3(p[0], 1.4 + s * .5, p[1]), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.15, s)); tr.setMatrixAt(i, m4); m4.makeTranslation(p[0], .7, p[1]); tk.setMatrixAt(i, m4); });
    tr.castShadow = true; G.trees.add(tr, tk);
    const palms = new THREE.InstancedMesh(new THREE.ConeGeometry(1.3, .8, 6), sMat('#5f8f4a'), 120); for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2; m4.makeTranslation(12 + Math.cos(a) * 23, 4.2, -2 + Math.sin(a) * 9); palms.setMatrixAt(i, m4); } G.trees.add(palms); }

  // --- heat discs (per zone)
  anim.heat = D.zones.map(z => { const m = new THREE.MeshBasicMaterial({ map: glowTex, color: '#28B7C5', transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending }); const d = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); d.rotation.x = -Math.PI / 2; d.position.set(z.x, .6, z.z); G.heat.add(d); return { z, d }; });
  // --- pedestrians (points around zones)
  { const n = 1400, pos = new Float32Array(n * 3), seeds = []; const rr = N.rng(12); for (let i = 0; i < n; i++) seeds.push({ zi: i % D.zones.length, a: rr() * Math.PI * 2, r: .3 + rr() * .9, s: (.1 + rr() * .3) * (rr() < .5 ? 1 : -1), ph: rr() });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffe3b0', size: .55, transparent: true, opacity: .95, depthWrite: false })); G.peds.add(pts); anim.peds = { pts, seeds }; }
  // --- fleet vehicles
  { const geo = new THREE.BoxGeometry(1.1, .9, 2.6); const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .35, metalness: .4, emissive: '#000' }), D.fleet.length); D.fleet.forEach((v, i) => im.setColorAt(i, new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--' + D.routes.find(r => r.id === v.route).color).trim() || '#28B7C5'))); im.castShadow = true; G.vehicles.add(im); anim.fleet = im;
    const tg = new THREE.BoxGeometry(.8, .55, 1.6); const n = 110; const tm = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: .4, metalness: .5 }), n); const rr = N.rng(3); anim.traffic = { im: tm, cars: [] };
    for (let i = 0; i < n; i++) { const road = ['hadayek', 'desert', 'axis', 'pyr', 'ring'][i % 5]; anim.traffic.cars.push({ road, t: rr(), dir: rr() < .5 ? 1 : -1, sp: .6 + rr() * .5 }); tm.setColorAt(i, new THREE.Color(carCols[i % carCols.length])); } G.vehicles.add(tm); }
  // --- traffic overlay ribbons
  anim.trafficRibbons = ['hadayek', 'desert', 'axis', 'ring', 'ns', 'pyr'].map(k => { const m = new THREE.MeshBasicMaterial({ color: '#3CC48B', transparent: true, opacity: .75, depthWrite: false }); const rb = ribbon(densify(D.roads[k].pts, 2), D.roads[k].w * .55, .3, m); G.traffic.add(rb); return { k, m }; });
  // --- routes overlay
  D.routes.forEach(r => { const c = getComputedStyle(document.documentElement).getPropertyValue('--' + r.color).trim() || '#28B7C5'; const rb = ribbon(densify(r.pts, 2), .7, .35, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9 })); G.routes.add(rb); });
  // --- energy & water flows (arcs with moving particles)
  const flows = (grp, from, targets, color, key) => { const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .55 }); const curves = targets.map(t => { const a = new THREE.Vector3(from[0], 1, from[1]), b = new THREE.Vector3(t[0], 1, t[1]); const mid = a.clone().lerp(b, .5); mid.y = 6 + a.distanceTo(b) * .08; const cv = new THREE.QuadraticBezierCurve3(a, mid, b); grp.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 40, .16, 5), mat)); return cv; });
    const n = curves.length * 6; const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.42, 8, 6), new THREE.MeshBasicMaterial({ color }), n); grp.add(im); anim[key] = { curves, im }; };
  flows(G.energy, [-109, 27], [[2, -25], [24, -34], [-30, -16], [52, -12], [12, 22], [-46, 6], [72, 4], [62, 30], [38, 46], [-58, 36]], '#ffd166', 'eflow');
  flows(G.water, [84, 46], [[2, -25], [24, -34], [12, -2], [-46, 6], [62, 30], [-58, 36], [-30, -16], [12, 22]], '#55c8f0', 'wflow');
  // --- CCTV markers
  { const rr = N.rng(15); const cm = new THREE.MeshBasicMaterial({ color: '#9fe8ff' }), off = new THREE.MeshBasicMaterial({ color: '#ef5f57' }); N.security && N.security.cams().forEach(c => { const m = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.2, 4), c.status === 'Online' ? cm : off); m.position.set(c.x, 3, c.z); m.rotation.x = Math.PI; G.cctv.add(m); }); }
  // --- emergency & evacuation
  { const em = new THREE.MeshBasicMaterial({ color: '#3CC48B', transparent: true, opacity: .85 }); D.zones.forEach(z => { const gate = z.x < 0 ? [-92, -2] : [12, 52]; const pts = densify([[z.x, z.z], [z.x * .5 + gate[0] * .5, z.z * .3 + gate[1] * .7], gate], 2); G.emergency.add(ribbon(pts, .6, .4, em)); });
    [[-10, 44], [84, -32]].forEach(p => { const m = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 12, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ef5f57', transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false })); m.position.set(p[0], 6, p[1]); G.emergency.add(m); }); }
  // selection ring
  selRing = new THREE.Mesh(new THREE.RingGeometry(1, 1.2, 64), new THREE.MeshBasicMaterial({ color: '#55DCE8', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false })); selRing.rotation.x = -Math.PI / 2; selRing.visible = false; scene.add(selRing);

  // renderer + camera
  R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false }); R.setPixelRatio(Math.min(2, devicePixelRatio)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  cam = new THREE.PerspectiveCamera(42, 1, 1, 2000); cam.position.set(8, 88, 128);
  ctl = new window.OrbitControls(cam, R.domElement); ctl.target.set(0, 0, -8); ctl.enableDamping = true; ctl.dampingFactor = .07; ctl.maxPolarAngle = Math.PI * .47; ctl.minDistance = 25; ctl.maxDistance = 420; ctl.screenSpacePanning = false;
  ray = new THREE.Raycaster(); ptr = new THREE.Vector2();
  let down = null; R.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; ctl.autoRotate = false; });
  R.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const r = R.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam); const hit = ray.intersectObjects(pick, false).find(h => h.object.visible && isVisible(h.object)); if (hit) TW.select(hit.object.userData.fid); else if (mode === 'full') TW.select(null); });
  R.domElement.addEventListener('pointermove', e => { const r = R.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam); const hit = ray.intersectObjects(pick, false)[0]; R.domElement.style.cursor = hit ? 'pointer' : 'grab'; });
  buildExtras(); built = true; applyLayers(); TW.setTheme(N.state.theme);
}
function isVisible(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }

/* ---------- labels ---------- */
const LBL = () => [
  ...D.zones.map(z => ({ id: z.id, att: (D.attractions.find(a => a.zone === z.id) || {}).id || z.id, p: [z.x, (facs.find(f => f.userData.zone === z.id) || { userData: { h: 6 } }).userData.h + 3, z.z], name: z.short, cat: catOfZone(z.id), val: S => { const q = S.zones.find(x => x.id === z.id); return `${F.k(q.count)} · ${F.pct(q.occ)}`; }, st: S => S.zones.find(x => x.id === z.id).status })),
  ...D.hotels.filter(h => h.id !== 'H6').map(h => ({ id: h.id, p: [h.x, 13, h.z], name: h.name.replace('NEVERA ', ''), cat: 'hotel', val: () => F.pct(h.occ) + ' occ', st: () => 'ok', minor: true })),
  { id: 'E1', p: [-50, 16, -70], name: 'Pyramids of Giza', cat: 'heritage', val: () => 'External', st: () => 'ext' },
  { id: 'E2', p: [-8, 9, -61], name: 'Grand Egyptian Museum', cat: 'heritage', val: () => 'External', st: () => 'ext' },
  { id: 'E3', p: [40, 10, -96], name: 'Saqqara ≈17 km', cat: 'heritage', val: () => '', st: () => 'ext' },
  { id: 'X1', p: [-40, 7, -55], name: 'Existing hotels · Mena House area', cat: 'ext', val: () => '', st: () => 'ext', minor: true },
  { id: 'T1', p: [-109, 5, 27], name: 'Solar Field', cat: 'util', val: S => F.mw(S.solar) + ' MW', st: () => 'ok' },
  { id: 'T2', p: [-104, 5, 52], name: 'BESS', cat: 'util', val: S => F.pct(S.soc) + ' SoC', st: S => S.soc < .18 ? 'warn' : 'ok', minor: true },
  { id: 'T5', p: [-10, 6, 44], name: 'Medical Center', cat: 'util', val: () => '', st: () => 'ok', minor: true },
  ...D.parking.map(p => ({ id: p.id, p: [p.x, 3.5, p.z], name: p.id, cat: 'mob', val: S => F.pct(S.parking.find(q => q.id === p.id).occ), st: S => N.ui.occStatus(S.parking.find(q => q.id === p.id).occ), minor: true, only: 'mob' })),
  ...D.restaurants.map(r => ({ id: r.id, p: [r.x, 4, r.z], name: r.name, cat: 'rest', val: () => '', st: () => 'ok', minor: true, only: 'rest' })),
];
function catOfZone(z) { return { park: 'ent', hotels: 'hotel', conf: 'conf', lake: 'ent', media: 'conf', retail: 'retail', expo: 'ent', cultural: 'ent', res: 'res', sports: 'sports', sl: 'ent' }[z]; }
let labelDefs = [];
function buildLabels() { labelsEl.innerHTML = ''; labelDefs = LBL().map(d => { const el = document.createElement('div'); el.className = 'l3'; el.innerHTML = `<i></i><span>${d.name}</span><em></em>`; el.addEventListener('click', () => TW.select(d.att || d.id)); labelsEl.appendChild(el); return { ...d, el, v3: new THREE.Vector3(...d.p) }; }); }
function updateLabels(full) {
  if (!labelsEl) return; const S = N.S(); const w = host.clientWidth, h = host.clientHeight;
  labelDefs.forEach(d => {
    const near = cam.position.distanceTo(d.v3) < 75; const show = L.labels && (!d.only || catFilter === d.only) && (mode === 'full' || !d.minor) && !(mode === 'mini' && d.cat === 'util') && (!d.minor || near || catFilter === d.cat);
    if (!show) { d.el.style.display = 'none'; return; }
    const p = d.v3.clone().project(cam); if (p.z > 1 || Math.abs(p.x) > 1.1 || Math.abs(p.y) > 1.1) { d.el.style.display = 'none'; return; }
    d.el.style.display = ''; d.el.style.left = ((p.x + 1) / 2 * w) + 'px'; d.el.style.top = ((-p.y + 1) / 2 * h) + 'px';
    d.el.classList.toggle('dim', catFilter !== 'all' && d.cat !== catFilter); d.el.style.zIndex = Math.round((1 - p.z) * 10000);
    if (full) { const st = d.st(S); d.el.className = 'l3 ' + (st === 'ok' ? '' : st) + (catFilter !== 'all' && d.cat !== catFilter ? ' dim' : ''); if (mode === 'full') d.el.querySelector('em').textContent = d.val(S); else d.el.querySelector('em').textContent = ''; }
  });
}

/* ---------- live updates ---------- */
function liveUpdate() {
  const S = N.S(); if (!built) return;
  const col = new THREE.Color(); anim.heat.forEach(({ z, d }) => { const q = S.zones.find(x => x.id === z.id); const s = 10 + Math.sqrt(q.count) * .38; d.scale.set(s, s, 1); const o = q.occ; col.set(o < .4 ? '#2b6cb0' : o < .7 ? '#28B7C5' : o < .85 ? '#E6B54A' : '#EF5F57'); d.material.color.copy(col); d.material.opacity = .35 + Math.min(.5, o * .55); });
  anim.lots.forEach(({ p, cars, slots }) => { const q = S.parking.find(x => x.id === p.id); cars.count = Math.round(slots.length * q.occ); });
  anim.trafficRibbons.forEach(({ k, m }) => { const c = N.congestion(k, S); m.color.set(c < .45 ? '#3CC48B' : c < .7 ? '#E6B54A' : '#EF5F57'); });
}
N.congestion = (road, S) => { const base = { hadayek: .55, desert: .62, axis: .4, ring: .3, ns: .32, pyr: .5 }[road] || .4; const rush = Math.exp(-0.5 * ((S.h - 9) / 1.3) ** 2) * .35 + Math.exp(-0.5 * ((S.h - 17.5) / 1.6) ** 2) * .42 + Math.exp(-0.5 * ((S.h - 22.3) / .8) ** 2) * .2; return N.clamp(base * .55 + rush * (road === 'ring' || road === 'ns' ? .7 : 1) + S.dayInside / S.day.peakInside * .12, 0, 1); };

/* ---------- extras: patrol drones, fireworks, live-scenario effects ---------- */
const X = { base: null };
const smx = (a, b, x) => { const t = N.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function fxTex() { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.28, 'rgba(255,255,255,.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function buildExtras() {
  const tex = X.tex = fxTex(); const add = THREE.AdditiveBlending;
  const bodyM = new THREE.MeshStandardMaterial({ color: '#2b3038', metalness: .6, roughness: .35 }), armM = new THREE.MeshStandardMaterial({ color: '#3d444d', roughness: .5 });
  X.drones = [[12, -2, 44, 24, .07, 26, 0], [62, 32, 28, 18, -.09, 22, 2], [-56, 30, 36, 18, .06, 24, 4]].map(([cx, cz, rx, rz, sp, h, ph]) => {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, .4, 1.5), bodyM)); const rotors = [];
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, .14, .2), armM); arm.position.set(a * .62, 0, b * .62); arm.rotation.y = -Math.atan2(b, a); g.add(arm);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .03, 18), new THREE.MeshBasicMaterial({ color: '#d8ecff', transparent: true, opacity: .35, depthWrite: false })); r.position.set(a * 1.2, .22, b * 1.2); g.add(r); rotors.push(r); });
    const led = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ff3b30', transparent: true, depthWrite: false, blending: add })); led.scale.set(2.4, 2.4, 1); led.position.y = -.3; g.add(led);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(5, h, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: .06, side: THREE.DoubleSide, depthWrite: false })); cone.position.y = -h / 2; g.add(cone);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(5, 32), new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: .16, depthWrite: false })); spot.rotation.x = -Math.PI / 2;
    G.fx.add(g); G.fx.add(spot); return { g, led, cone, spot, rotors, cx, cz, rx, rz, sp, h, ph };
  });
  const NP = 1600, geo = new THREE.BufferGeometry(), pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) pos[i * 3 + 1] = -999;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  X.fw = { pts: new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.7, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: add, sizeAttenuation: true })), P: Array.from({ length: NP }, () => ({ on: false })), i: 0, next: 0, pal: ['#ffd27a', '#7fe6ff', '#ff7ac8', '#ffffff', '#aaff9c', '#ff9a5a'].map(c => new THREE.Color(c)) };
  X.fw.pts.frustumCulled = false; G.fx.add(X.fw.pts);
  X.beacon = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 46, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ff4d4d', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: add })); X.beacon.position.set(-66, 23, 25); G.fx.add(X.beacon);
  X.ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.35, 48), new THREE.MeshBasicMaterial({ color: '#ff4d4d', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); X.ring.rotation.x = -Math.PI / 2; X.ring.position.set(-66, .6, 25); G.fx.add(X.ring);
  X.guards = [0, 1, 2].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#5aa9ff', transparent: true, depthWrite: false, blending: add })); sp.scale.set(4, 4, 1); sp.visible = false; G.fx.add(sp); return sp; });
  X.lights = [0, 1, 2, 3].map(() => { const pv = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(4, 90, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#d6ecff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: add })); c.rotation.x = Math.PI; c.position.y = 45; pv.add(c); pv.position.set(62, 1, 32); pv.visible = false; G.fx.add(pv); return { pv, m: c.material }; });
  const carM = new THREE.MeshStandardMaterial({ color: '#111418', metalness: .7, roughness: .3 });
  X.convoy = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, .9, 2.4), carM); m.visible = false; G.fx.add(m); return m; });
  X.siren = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#3d8bff', transparent: true, depthWrite: false, blending: add })); X.siren.scale.set(5, 5, 1); X.siren.visible = false; G.fx.add(X.siren);
  X.vipPath = [[12, 66], [12, 53], [12, 20], [12, 4], [12, -12], [13, -26]];
  // ambient: stars, plane, balloons, boats, Sound & Light lasers
  { const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * .92), r = 560; p[i * 3] = r * Math.sin(ph) * Math.cos(th); p[i * 3 + 1] = r * Math.cos(ph) + 20; p[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(p, 3)); X.stars = new THREE.Points(gg, new THREE.PointsMaterial({ color: '#fff6e0', size: 1.6, sizeAttenuation: false, transparent: true, opacity: .85, fog: false, depthWrite: false })); X.stars.frustumCulled = false; G.fx.add(X.stars); }
  { const pl = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: .4, roughness: .5 }); pl.add(new THREE.Mesh(new THREE.BoxGeometry(7, .9, .9), m)); const w = new THREE.Mesh(new THREE.BoxGeometry(1.6, .15, 8), m); w.position.x = .4; pl.add(w); const t = new THREE.Mesh(new THREE.BoxGeometry(1, .1, 2.6), m); t.position.x = -3.1; pl.add(t);
    const lt = c => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: c, transparent: true, depthWrite: false, blending: add })); sp.scale.set(3, 3, 1); return sp; };
    X.pl = { g: pl, r: lt('#ff3b3b'), gn: lt('#3cff8f'), s: lt('#ffffff') }; X.pl.r.position.set(.4, 0, -4); X.pl.gn.position.set(.4, 0, 4); X.pl.s.position.set(-3.4, .4, 0); pl.add(X.pl.r, X.pl.gn, X.pl.s); G.fx.add(pl); }
  X.balloons = [['#e85d4a', -58, 30, -88], ['#f2b134', -44, 36, -80], ['#3fa7d6', -30, 26, -92]].map(([c, x, y, z], i) => { const b = new THREE.Group(); const env = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 16), new THREE.MeshStandardMaterial({ color: c, roughness: .6 })); env.scale.y = 1.18; b.add(env);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(.9, .7, .9), new THREE.MeshStandardMaterial({ color: '#6b4a2b' })); bk.position.y = -3.7; b.add(bk); b.position.set(x, y, z); G.fx.add(b); return { b, x, y, z, i }; });
  X.boats = [0, 1].map(i => { const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, .5, .9), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: .4 })); G.fx.add(b); return b; });
  X.lasers = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: '#55dce8', transparent: true, opacity: .75, depthWrite: false, blending: add })); m.visible = false; G.fx.add(m); return m; });
  X.wash = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#55dce8', transparent: true, opacity: 0, depthWrite: false, blending: add })); X.wash.scale.set(46, 22, 1); X.wash.position.set(-50, 6, -70); G.fx.add(X.wash);
  X.amb = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ff3b3b', transparent: true, depthWrite: false, blending: add })); X.amb.scale.set(5, 5, 1); X.amb.visible = false; G.fx.add(X.amb);
  X.ambCar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 2.8), new THREE.MeshStandardMaterial({ color: '#ffffff' })); X.ambCar.visible = false; G.fx.add(X.ambCar);
  X.c = { laser: ['#55dce8', '#ff5ac8', '#ffd26e', '#78ffa0'].map(c => new THREE.Color(c)), water: new THREE.Color('#5aaaff'), white: new THREE.Color('#ffffff'), sand: new THREE.Color('#b98a55'), heatSun: new THREE.Color('#ffb36b'), heatFogD: new THREE.Color('#f0d2a8'), heatFogN: new THREE.Color('#8a5a3a'), red: new THREE.Color('#ff4d4d'), green: new THREE.Color('#3CC48B'), blue: new THREE.Color('#3d8bff'), redS: new THREE.Color('#ff3b3b') };
}
function fwSlot() { const F = X.fw; for (let n = 0; n < F.P.length; n++) { F.i = (F.i + 1) % F.P.length; if (!F.P[F.i].on) return F.P[F.i]; } F.i = (F.i + 1) % F.P.length; return F.P[F.i]; }
function captureBase() { if (!scene || !scene.fog) return; X.base = { bg: scene.background.clone(), fog: scene.fog.color.clone(), near: scene.fog.near, far: scene.fog.far, sunC: sun.color.clone(), sunI: sun.intensity }; }
function updateExtras(dt, tt, S) {
  if (!X.drones) return; const v = N.scn ? N.scn.vis() : null; const k = v ? v.k : 0;
  X.drones.forEach((d, i) => { const a = tt * d.sp + d.ph; let x = d.cx + d.rx * Math.cos(a), z = d.cz + d.rz * Math.sin(a); if (v && v.id === 'intrusion' && i === 2) { x = N.lerp(x, -66, k); z = N.lerp(z, 22, k); }
    d.g.position.set(x, d.h + Math.sin(tt * 1.3 + i) * .6, z); d.g.rotation.y = -a; d.spot.position.set(x, .35, z); d.rotors.forEach(r => r.rotation.y += dt * 40);
    d.led.material.opacity = Math.sin(tt * 6 + i) > .3 ? 1 : .12; d.cone.material.opacity = isNight ? .085 : .04; d.spot.material.opacity = isNight ? .24 : .12; });
  // fireworks
  const F = X.fw, sites = N.scn ? N.scn.fw(S) : [];
  sites.forEach(st => { F.next -= dt * st.rate; if (F.next <= 0) { F.next = .3 + Math.random() * .5; const c = st.at === 'A6' ? [62, 32] : [12, -2]; const q = fwSlot(); Object.assign(q, { on: true, rocket: true, x: c[0] + (Math.random() - .5) * 10, y: 1, z: c[1] + (Math.random() - .5) * 6, vx: (Math.random() - .5) * 2, vy: 30 + Math.random() * 8, vz: (Math.random() - .5) * 2, ty: 28 + Math.random() * 16, l: 0, L: 3, c: F.pal[Math.floor(Math.random() * F.pal.length)] }); } });
  const pos = F.pts.geometry.attributes.position, col = F.pts.geometry.attributes.color; let any = false;
  F.P.forEach((q, i) => {
    if (!q.on) { if (pos.array[i * 3 + 1] !== -999) { pos.setXYZ(i, 0, -999, 0); any = true; } return; } any = true; q.l += dt;
    if (q.rocket) { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y >= q.ty) { q.on = false; const n = 60 + Math.floor(Math.random() * 40), s0 = 9 + Math.random() * 6, c2 = F.pal[Math.floor(Math.random() * F.pal.length)];
        for (let j = 0; j < n; j++) { const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), sp = s0 * (.75 + Math.random() * .3); const p = fwSlot(); Object.assign(p, { on: true, rocket: false, x: q.x, y: q.y, z: q.z, vx: r * Math.cos(th) * sp, vy: u * sp, vz: r * Math.sin(th) * sp, l: 0, L: 1.5 + Math.random() * .9, c: j % 3 === 0 ? c2 : q.c }); } }
      pos.setXYZ(i, q.x, q.y, q.z); col.setXYZ(i, q.c.r * .9, q.c.g * .9, q.c.b * .9); return; }
    if (q.l >= q.L) { q.on = false; pos.setXYZ(i, 0, -999, 0); return; }
    const damp = 1 - 1.2 * dt; q.vx *= damp; q.vy = q.vy * damp - 6 * dt; q.vz *= damp; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const a = Math.pow(1 - q.l / q.L, 1.3) * (isNight ? 1 : .7);
    pos.setXYZ(i, q.x, q.y, q.z); col.setXYZ(i, q.c.r * a, q.c.g * a, q.c.b * a); });
  if (any) { pos.needsUpdate = true; col.needsUpdate = true; }
  // intrusion: beacon, pulse ring, converging patrols
  const intr = v && v.id === 'intrusion', done = intr && v.p >= .8;
  X.beacon.material.opacity = intr ? k * (.22 + .12 * Math.sin(tt * 5)) : 0; X.beacon.material.color.copy(done ? X.c.green : X.c.red);
  const u = (tt * .8) % 1; X.ring.scale.setScalar(1 + u * 14); X.ring.material.opacity = intr ? (1 - u) * .9 * k : 0; X.ring.material.color.copy(done ? X.c.green : X.c.red);
  const gp = intr ? smx(.18, .78, v.p) : 0; [[-112, 6], [-20, 52], [-30, 4]].forEach(([sx, sz], j) => { const sp = X.guards[j]; sp.visible = !!intr; if (intr) sp.position.set(N.lerp(sx, -66 + (j - 1) * 3, gp), 1.6, N.lerp(sz, 27, gp)); });
  // concert searchlights
  const con = v && v.id === 'concert' && isNight; X.lights.forEach((l, j) => { l.pv.visible = !!con; if (con) { l.m.opacity = .1 * k; l.pv.rotation.set(Math.sin(tt * .6 + j * 1.7) * .45, 0, Math.cos(tt * .5 + j * 1.3) * .45); } });
  // VIP motorcade along the Heritage Boulevard into the hotel district
  const vip = v && v.id === 'vip'; const lead = vip ? smx(.02, .86, v.p) : 0;
  X.convoy.forEach((m, j) => { const t = lead - j * .022; m.visible = vip && t > 0; if (!m.visible) return; const q = N.along(X.vipPath, Math.min(t, .999)); m.position.set(q[0], .65, q[1]); m.rotation.y = -q[2] + Math.PI / 2; });
  X.siren.visible = vip && lead > 0; if (X.siren.visible) { const q = N.along(X.vipPath, Math.min(lead, .999)); X.siren.position.set(q[0], 2.2, q[1]); X.siren.material.color.copy(Math.sin(tt * 14) > 0 ? X.c.blue : X.c.redS); }
  // ambient
  X.stars.visible = isNight; X.stars.material.opacity = .55 + .3 * Math.sin(tt * .7);
  { const u = (tt % 48) / 48, k2 = u / .62, on = u < .62; X.pl.g.visible = on; if (on) { const a = new THREE.Vector3(-420, 82, -170), b = new THREE.Vector3(420, 70, 60); X.pl.g.position.lerpVectors(a, b, k2); X.pl.g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); const bl = Math.sin(tt * 7) > .85; X.pl.s.material.opacity = bl ? 1 : 0; X.pl.r.material.opacity = X.pl.gn.material.opacity = isNight ? 1 : .35; } }
  X.balloons.forEach(o => { o.b.visible = !isNight; o.b.position.set(o.x + Math.sin(tt * .05 + o.i * 2) * 14, o.y + Math.sin(tt * .5 + o.i) * .8, o.z + Math.cos(tt * .04 + o.i) * 6); });
  X.boats.forEach((b, i) => { const sp = i ? -.03 : .045, a = tt * sp * Math.PI * 2 + i * 2.4, rx = i ? 11 : 15, rz = i ? 3.6 : 4.8; b.position.set(12 + rx * Math.cos(a), .35, -2 + rz * Math.sin(a)); b.rotation.y = -Math.atan2(rz * Math.cos(a), -rx * Math.sin(a)) * Math.sign(sp); });
  { const show = isNight && S.h >= 18.5 && S.h < 22; const src = new THREE.Vector3(-78, 1.5, -46), tg = [[-60, 8, -72], [-49, 7, -70], [-39, 4, -68]], up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
    X.lasers.forEach((m, j) => { m.visible = show; if (!show) return; const t = tg[j % 3]; tmp.set(t[0] + Math.sin(tt * (.6 + j * .17) + j * 2) * 4, t[1] + Math.cos(tt * .7 + j), t[2]); const d = tmp.clone().sub(src), L = d.length(); m.position.copy(src).addScaledVector(d, .5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(up, d.normalize()); m.material.color.copy(X.c.laser[(j + Math.floor(tt / 3)) % 4]); });
    X.wash.material.opacity = show ? .28 + .1 * Math.sin(tt * 2) : 0; if (show) X.wash.material.color.copy(X.c.laser[Math.floor(tt / 3) % 4]); }
  // water-main leak beacon (reuses the intrusion beacon)
  if (v && v.id === 'leak') { const fixed = v.p >= .82; X.beacon.position.set(-46, 23, 8); X.ring.position.set(-46, .6, 8); X.beacon.material.opacity = k * (.2 + .1 * Math.sin(tt * 4)); X.beacon.material.color.copy(fixed ? X.c.green : X.c.water); X.ring.material.opacity = (1 - u) * .9 * k; X.ring.material.color.copy(fixed ? X.c.green : X.c.water); }
  else { X.beacon.position.set(-66, 23, 25); X.ring.position.set(-66, .6, 25); }
  // medical emergency: ambulance AMB-2 from the Medical Center to the park and back
  { const med = v && v.id === 'medical'; X.amb.visible = X.ambCar.visible = !!med; if (med) { const t = smx(.1, .45, v.p) - smx(.62, .9, v.p); const x = N.lerp(-10, -26, t), z = N.lerp(44, -12, t); X.ambCar.position.set(x, .75, z); X.ambCar.rotation.y = Math.atan2(-16, -56); X.amb.position.set(x, 2.4, z); X.amb.material.color.copy(Math.sin(tt * 16) > 0 ? X.c.redS : X.c.white); } }
  // atmosphere: sandstorm fog, heat haze, blackout
  if (!X.base) captureBase(); const B = X.base; if (!B) return;
  scene.background.copy(B.bg); scene.fog.color.copy(B.fog); scene.fog.near = B.near; scene.fog.far = B.far; sun.color.copy(B.sunC); sun.intensity = B.sunI;
  if (v && k > 0) {
    if (v.id === 'sand') { scene.background.lerp(X.c.sand, .85 * k); scene.fog.color.lerp(X.c.sand, .9 * k); scene.fog.near = N.lerp(B.near, 25, k); scene.fog.far = N.lerp(B.far, 220, k); sun.intensity = B.sunI * (1 - .5 * k); }
    if (v.id === 'heat') { sun.color.lerp(X.c.heatSun, .7 * k); sun.intensity = B.sunI * (1 + .25 * k); scene.fog.color.lerp(isNight ? X.c.heatFogN : X.c.heatFogD, .5 * k); }
  }
  if (v && v.id === 'outage' && isNight) { const on = v.p < .07 ? (Math.random() < .5 ? 0 : 1) : 1 - k; G.lamps.visible = on > .5; nightMats.forEach(([m, kk]) => m.emissiveIntensity = kk * Math.max(.12, on)); X.outage = true; }
  else if (X.outage) { X.outage = false; G.lamps.visible = isNight; nightMats.forEach(([m, kk]) => m.emissiveIntensity = isNight ? kk : 0); }
}

/* ---------- frame loop ---------- */
let last = 0, frame = 0;
function loop(now) {
  if (!running) return; requestAnimationFrame(loop); if (TW.off || document.hidden) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; frame++;
  if (flyAnim) { flyAnim.t = Math.min(1, flyAnim.t + dt / flyAnim.d); const e = 1 - Math.pow(1 - flyAnim.t, 3); cam.position.lerpVectors(flyAnim.p0, flyAnim.p1, e); ctl.target.lerpVectors(flyAnim.t0, flyAnim.t1, e); if (flyAnim.t >= 1) flyAnim = null; }
  ctl.update();
  const tt = now / 1000, S = N.S(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  if (anim.wheel) anim.wheel.rotation.z = tt * .25;
  if (anim.dish) anim.dish.rotation.y = Math.sin(tt * .3) * .8;
  if (anim.train) anim.train.children.forEach((c, i) => { const u = (tt * .06 + i * .008) % 1; const p = anim.curve.getPointAt(u); c.position.copy(p).add(new THREE.Vector3(0, .35, 0)); c.lookAt(anim.curve.getPointAt((u + .002) % 1).add(new THREE.Vector3(0, .35, 0))); });
  if (anim.fountain) { const { pts, seeds } = anim.fountain; const a = pts.geometry.attributes.position; const k = isNight ? 1.25 : 1; seeds.forEach((s, i) => { const u = (tt * .55 * s[1] + s[2]) % 1; const rr = u * 3.4 * s[1]; a.setXYZ(i, Math.cos(s[0]) * rr * 1.2, .7 + (11 * k * s[1]) * u * (1 - u) * 1.6, Math.sin(s[0]) * rr * .55); }); a.needsUpdate = true; }
  anim.beams && anim.beams.forEach((b, i) => { b.material.opacity = isNight ? .1 + .07 * Math.sin(tt * 1.4 + i * 2) : 0; });
  if (L.peds && anim.peds) { const { pts, seeds } = anim.peds; const a = pts.geometry.attributes.position; const zs = S.zones; let vis = 0; seeds.forEach((s, i) => { const z = zs[s.zi]; const want = z.count / 60; const idx = i / D.zones.length; if (idx > want) { a.setXYZ(i, 0, -50, 0); return; } const sh = N.ui.ZSHAPE[z.id]; const rx = sh[0] === 'e' ? sh[3] : sh[3] / 2, rz = sh[0] === 'e' ? sh[4] : sh[4] / 2; const cx = sh[0] === 'e' ? sh[1] : sh[1] + sh[3] / 2, cz = sh[0] === 'e' ? sh[2] : sh[2] + sh[4] / 2; const an = s.a + tt * s.s * .25; a.setXYZ(i, cx + Math.cos(an) * rx * s.r * 1.05, .5, cz + Math.sin(an * 1.3 + s.ph) * rz * s.r * 1.05); vis++; }); a.needsUpdate = true; }
  if (L.vehicles && anim.fleet) { D.fleet.forEach((v, i) => { const p = N.vehPos(v, S); V.set(p[0], .75, p[1]); Q.setFromAxisAngle(up, -p[2] + Math.PI / 2); const sc = v.type === 'EV Cart' ? .6 : v.type === 'VIP EV Limo' ? .75 : 1; M.compose(V, Q, new THREE.Vector3(sc, sc, sc)); anim.fleet.setMatrixAt(i, M); }); anim.fleet.instanceMatrix.needsUpdate = true;
    const tr = anim.traffic; tr.cars.forEach((c, i) => { const rd = D.roads[c.road]; const cong = N.congestion(c.road, S); c.t = (c.t + c.dir * dt * c.sp * (1.1 - cong) * .012 + 1) % 1; const p = N.along(rd.pts, c.t); const off = c.dir * (rd.w * .22); V.set(p[0] + Math.cos(p[2] + Math.PI / 2) * off, .45, p[1] + Math.sin(p[2] + Math.PI / 2) * off); Q.setFromAxisAngle(up, -p[2] + Math.PI / 2); M.compose(V, Q, one); tr.im.setMatrixAt(i, M); }); tr.im.instanceMatrix.needsUpdate = true; }
  const flowAnim = (key, sp) => { const f = anim[key]; if (!f) return; let j = 0; f.curves.forEach((cv, ci) => { for (let k = 0; k < 6; k++) { const u = (tt * sp + k / 6 + ci * .07) % 1; M.makeTranslation(cv.getPoint(u)); f.im.setMatrixAt(j++, M); } }); f.im.instanceMatrix.needsUpdate = true; };
  if (L.energy) flowAnim('eflow', .18 * (S.solar > 100 ? 1 : .35)); if (L.water) flowAnim('wflow', .12);
  if (selRing.visible) { const s = 1 + .08 * Math.sin(tt * 4); selRing.scale.set(selRing.userData.r * s, selRing.userData.r * s, 1); }
  updateExtras(dt, tt, S);
  R.render(scene, cam);
  updateLabels(frame % 20 === 0);
}

/* ---------- public API ---------- */
TW.mount = (el, m = 'full') => {
  if (!window.THREE) { el.innerHTML = '<div class="empty">3D engine unavailable</div>'; return; }
  if (!built) { try { build(); } catch (e) { console.error(e); el.innerHTML = '<div class="empty">WebGL is not available in this browser.</div>'; return; } }
  host = el; mode = m; el.appendChild(R.domElement); labelsEl = document.createElement('div'); labelsEl.className = 'labels3d'; el.appendChild(labelsEl); buildLabels();
  R.setPixelRatio(Math.min(m === 'mini' ? 1.5 : 2, devicePixelRatio)); TW.off = false; if (TW.io) TW.io.disconnect(); if (window.IntersectionObserver) { TW.io = new IntersectionObserver(e => { TW.off = !e[0].isIntersecting; }); TW.io.observe(el); }
  TW.resize(); if (m === 'mini') { ctl.autoRotate = true; ctl.autoRotateSpeed = .6; ctl.enableZoom = false; TW.preset('overview', true); } else { ctl.autoRotate = false; ctl.enableZoom = true; }
  if (!running) { running = true; requestAnimationFrame(loop); } liveUpdate(); updateLabels(true);
};
TW.unmount = () => { running = false; host = null; selected = null; if (TW.io) { TW.io.disconnect(); TW.io = null; } };
TW.resize = () => { if (!host || !R) return; const w = host.clientWidth, h = host.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
TW.tick = () => { if (running) { liveUpdate(); if (selected) TW.renderInfo(); } };
TW.setTheme = th => {
  isNight = th === 'dark'; if (!built) return; const THREE = window.THREE;
  scene.background = new THREE.Color(isNight ? '#6C503C' : '#cfe0ea'); scene.fog.color.set(isNight ? '#765742' : '#d8e5ec'); scene.fog.near = isNight ? 200 : 280; scene.fog.far = isNight ? 480 : 620;
  sun.intensity = isNight ? .8 : 2.7; sun.color.set(isNight ? '#e0bf94' : '#fff1dc'); hemi.intensity = isNight ? .7 : 1.15; hemi.color.set(isNight ? '#9a7a58' : '#dfefff'); amb.intensity = isNight ? .18 : .25;
  R.toneMappingExposure = isNight ? 1.05 : 1.0;
  nightMats.forEach(([m, k]) => m.emissiveIntensity = isNight ? k : 0);
  G.lamps.visible = isNight; anim.beams.forEach(b => b.visible = isNight);
  X.outage = false; captureBase();
};
TW.layer = (k, v) => { L[k] = v; applyLayers(); updateLabels(true); };
TW.layers = () => ({ ...L });
TW.filter = c => { catFilter = c; facs.forEach(f => { const match = c === 'all' || f.userData.cat === c; f.traverse(o => { if (o.isMesh || o.isPoints) { const mats = Array.isArray(o.material) ? o.material : [o.material]; mats.forEach(m => { if (m._o == null) { m._o = m.opacity; m._t = m.transparent; } m.transparent = !match || m._t; m.opacity = match ? m._o : .12; m.needsUpdate = true; }); } }); }); updateLabels(true); };
function applyLayers() { if (!built) return; G.buildings.visible = L.buildings; G.trees.visible = L.trees; G.heat.visible = L.heat; G.peds.visible = L.peds; G.vehicles.visible = L.vehicles; G.traffic.visible = L.traffic; G.routes.visible = L.routes; G.energy.visible = L.energy; G.water.visible = L.water; G.cctv.visible = L.cctv; G.emergency.visible = L.emergency; if (labelsEl) labelsEl.style.display = L.labels ? '' : 'none'; }
const PRESETS = { overview: [[8, 88, 128], [4, 0, -6]], top: [[0, 260, 1], [0, 0, 0]], pyramids: [[-20, 40, 0], [-50, 4, -68]], hotels: [[40, 45, 20], [14, 4, -30]], park: [[-5, 40, 25], [-30, 2, -16]], south: [[30, 70, 120], [10, 0, 10]], energy: [[-60, 60, 70], [-100, 0, 35]] };
TW.preset = (k, instant) => { const p = PRESETS[k]; if (!p) return; const THREE = window.THREE; if (instant) { cam.position.set(...p[0]); ctl.target.set(...p[1]); ctl.update(); return; } flyAnim = { t: 0, d: 1.4, p0: cam.position.clone(), p1: new THREE.Vector3(...p[0]), t0: ctl.target.clone(), t1: new THREE.Vector3(...p[1]) }; };
TW.autoRotate = v => { ctl.autoRotate = v; ctl.autoRotateSpeed = 1.1; };
TW.select = fid => {
  selected = fid; const info = document.querySelector('.twin-info');
  if (!fid) { selRing.visible = false; info && info.classList.remove('on'); return; }
  const g = facs.find(f => f.userData.fid === fid) || facs.find(f => f.userData.zone === fid); const z = D.zoneById[fid];
  const pos = g ? (g.userData.anchor ? new THREE.Vector3(g.userData.anchor[0], 0, g.userData.anchor[2]) : g.position.clone()) : z ? new THREE.Vector3(z.x, 0, z.z) : null;
  if (pos) { selRing.position.set(pos.x, .5, pos.z); const b = g ? new THREE.Box3().setFromObject(g) : null; selRing.userData.r = b ? Math.max(3, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * .55) : 8; selRing.visible = true;
    if (mode === 'full') { const dir = cam.position.clone().sub(ctl.target).normalize(); const dist = Math.max(38, selRing.userData.r * 4.2); flyAnim = { t: 0, d: 1.2, p0: cam.position.clone(), p1: pos.clone().add(dir.multiplyScalar(dist)).setY(Math.max(22, dist * .55)), t0: ctl.target.clone(), t1: pos.clone() }; } }
  if (mode === 'mini') { N.go('twin'); setTimeout(() => TW.select(fid), 400); return; }
  TW.renderInfo();
};
TW.renderInfo = () => {
  const info = document.querySelector('.twin-info'); if (!info || !selected) return; const S = N.S(); const f = N.findFac(selected); if (!f) return;
  const z = S.zones.find(q => q.id === (f.zone || selected)); const g = facs.find(x => x.userData.fid === selected); const cat = g ? g.userData.cat : '';
  const ext = ['heritage', 'ext'].includes(cat); let rows = '';
  if (ext) rows = `<div><small>Ownership</small><b style="font-size:12px">External</b></div><div><small>Data feed</small><b style="font-size:12px">Context only</b></div>`;
  else if (D.hotels.includes(f)) rows = `<div><small>Occupancy</small><b>${F.pct(f.occ)}</b></div><div><small>Rooms</small><b>${f.rooms}</b></div><div><small>ADR</small><b>$${f.adr}</b></div><div><small>Guest rating</small><b>${f.csat}</b></div>`;
  else if (z) rows = `<div><small>Visitors now</small><b>${F.int(z.count)}</b></div><div><small>Utilisation</small><b style="color:${z.status === 'ok' ? '' : 'var(--' + z.status + ')'}">${F.pct(z.occ)}</b></div><div><small>Capacity</small><b>${F.int(z.cap)}</b></div><div><small>Status</small><b style="font-size:12px">${f.open ? (S.h >= f.open[0] && S.h < f.open[1] ? 'Open' : 'Closed') : 'Open'}</b></div>`;
  else if (selected === 'T1') rows = `<div><small>Output now</small><b>${F.mw(S.solar)} MW</b></div><div><small>Installed</small><b>28 MWp</b></div><div><small>Today</small><b>${F.int(S.eSolarToday / 1000)} MWh</b></div><div><small>Panels</small><b>48,600</b></div>`;
  else if (selected === 'T2') rows = `<div><small>State of charge</small><b>${F.pct(S.soc)}</b></div><div><small>Power</small><b>${F.mw(Math.abs(S.batt))} MW</b></div><div><small>Mode</small><b style="font-size:12px">${S.batt > 50 ? 'Discharging' : S.batt < -50 ? 'Charging' : 'Idle'}</b></div><div><small>Capacity</small><b>30 MWh</b></div>`;
  else if (D.parking.includes(f)) { const p = S.parking.find(q => q.id === f.id); rows = `<div><small>Occupied</small><b>${F.int(p.used)}</b></div><div><small>Free</small><b>${F.int(p.cap - p.used)}</b></div>`; }
  else if (D.restaurants.includes(f)) rows = `<div><small>Seats</small><b>${f.in + f.out}</b></div><div><small>Rating</small><b>${f.rating}</b></div><div><small>Avg. check</small><b>$${f.check}</b></div><div><small>Load now</small><b>${F.pct(S.restOcc)}</b></div>`;
  else rows = `<div><small>Status</small><b style="font-size:12px">Operational</b></div><div><small>Monitoring</small><b style="font-size:12px">BMS online</b></div>`;
  info.innerHTML = `<div class="between"><span class="tag ${ext ? 'ext' : ''}">${ext ? 'External · context' : 'NEVERA facility'}</span><button class="icon-btn" style="width:26px;height:26px" data-x>${N.icon('close')}</button></div><h3 style="margin-top:8px">${f.name}</h3><div class="muted small">${f.type || f.stars || f.note || ''}</div><div class="ig">${rows}</div><div class="flex"><button class="btn sm primary" data-open>Open dashboard</button><button class="btn sm" data-cam>Close-up</button></div>`;
  info.classList.add('on');
  info.querySelector('[data-x]').onclick = () => TW.select(null);
  info.querySelector('[data-open]').onclick = () => N.openFacility(f.att || selected);
  info.querySelector('[data-cam]').onclick = () => { const p = selRing.position; flyAnim = { t: 0, d: 1.2, p0: cam.position.clone(), p1: new THREE.Vector3(p.x + 14, 14, p.z + 18), t0: ctl.target.clone(), t1: new THREE.Vector3(p.x, 2, p.z) }; };
};
})();
