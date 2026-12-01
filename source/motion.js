/* NEVERA — motion layer: rolling live numbers, staggered card entrances, charts that draw in */
(function () {
const UI = N.ui;
const NUM = /-?\d[\d,]*(?:\.\d+)?/;
const tw = new Map(); let raf = 0;
const ease = x => 1 - Math.pow(1 - x, 3);
function fmt(v, tm) {
  const dec = (tm.split('.')[1] || '').length; const comma = tm.includes(','); const pad = /^-?0\d/.test(tm) ? tm.replace('-', '').split('.')[0].length : 0;
  let s = Math.abs(v).toFixed(dec); let [a, b] = s.split('.'); if (pad) a = a.padStart(pad, '0'); if (comma) a = a.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (v < 0 && Math.abs(v) >= Math.pow(10, -dec) / 2 ? '-' : '') + a + (b ? '.' + b : '');
}
function loop(now) {
  raf = 0; tw.forEach((o, el) => {
    if (!el.isConnected || (o.w != null && el.innerHTML !== o.w)) { tw.delete(el); return; }
    const e = ease(Math.min(1, (now - o.t0) / o.d)); const cur = o.a + (o.b - o.a) * e; o.cur = cur;
    if (e >= 1) { el.innerHTML = o.v; tw.delete(el); return; }
    o.w = o.v.replace(NUM, fmt(cur, o.tm)); el.innerHTML = o.w; o.w = el.innerHTML;
  });
  if (tw.size) raf = requestAnimationFrame(loop);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
// tween el from `from` (string or number) to the string `to`; returns false if the two strings are not numerically comparable
function roll(el, from, to, d = 700) {
  const mb = to.match(NUM); if (!mb || to.slice(0, mb.index).includes('<')) return false;
  let a; if (typeof from === 'number') a = from; else { const ma = from.match(NUM); if (!ma || from.replace(NUM, '\u0001') !== to.replace(NUM, '\u0001')) return false; a = +ma[0].replace(/,/g, ''); }
  const b = +mb[0].replace(/,/g, ''); if (!isFinite(a) || !isFinite(b) || a === b) return false;
  const prev = tw.get(el); if (prev && prev.cur != null) a = prev.cur;
  tw.set(el, { a, b, t0: performance.now(), d, v: to, tm: mb[0], w: null }); kick(); return true;
}
N.roll = roll;
UI.updateLive = S => {
  const anim = N.state.motion && !document.hidden;
  document.querySelectorAll('[data-live]').forEach(el => { const f = N.live[el.dataset.live]; if (!f) return; const v = f(S); if (el._v === v) return; const old = el._v; el._v = v; if (anim && old != null && roll(el, old, v)) return; tw.delete(el); el.innerHTML = v; });
  document.querySelectorAll('[data-live-w]').forEach(el => { const f = N.live[el.dataset.liveW]; if (f) el.style.width = Math.min(100, f(S) * 100) + '%'; });
};
N.motion = {
  enter(host) {
    if (!host || !N.state.motion) return;
    let i = 0; host.querySelectorAll('.card').forEach(c => { if (c.closest('.hero') || i > 36) return; c.style.setProperty('--cd', Math.min(i, 16) * 38 + 'ms'); c.classList.add('cin'); i++; c.addEventListener('animationend', ev => { if (ev.target === c) c.classList.remove('cin'); }, { once: false }); });
    host.querySelectorAll('.card .kpi-v > span').forEach(el => { const t = el.innerHTML; const m = t.match(NUM); if (!m || t.slice(0, m.index).includes('<')) return; const b = +m[0].replace(/,/g, ''); if (!isFinite(b) || b === 0) return; el.innerHTML = t.replace(NUM, fmt(0, m[0])); roll(el, 0, t, 1100); });
    host.querySelectorAll('.card svg:not(.ic) path[fill="none"][stroke]:not([stroke-dasharray])').forEach(p => { if (p.closest('.cc') || p.closest('.hov')) return; p.setAttribute('pathLength', '1'); p.classList.add('draw'); p.addEventListener('animationend', () => { p.classList.remove('draw'); p.removeAttribute('pathLength'); }, { once: true }); });
    host.querySelectorAll('.card svg path[fill^="url"]').forEach(p => p.classList.add('fadein'));
    host.querySelectorAll('.card svg').forEach(s => s.querySelectorAll('.bm').forEach((b, j) => { b.style.setProperty('--bi', Math.min(j, 30)); b.classList.add('grow'); }));
  },
};
})();
