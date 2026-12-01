/* NEVERA — cinematic intro: plays the destination video before the dashboard, with Skip / Go to Overview */
(function () {
const F = N.F, I = N.icon;
const IN = N.intro = { open: false };
const PAGES = { overview: 'Overview', twin: '3D Digital Twin', ai: 'Central Operation Center', visitors: 'Tourism & Visitors', hotels: 'Hotels', restaurants: 'Restaurants & F&B', entertainment: 'Entertainment', events: 'Events', transport: 'Transport', security: 'Security & Safety', cctv: 'CCTV Surveillance', energy: 'Energy', water: 'Water', environment: 'Environment', waste: 'Waste', maintenance: 'Maintenance', finance: 'Finance & BI', hr: 'Staff & HR' };
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
IN.enabled = () => ls('nevera-intro') !== 'off';
IN.setEnabled = on => ls('nevera-intro', on ? 'on' : 'off');
let el = null, vid = null, url = null, cdRAF = 0, cdLeft = 0, cdPaused = false, target = 'overview', onDone = null;
const SND_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const SND_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
const REPLAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>';
const LOGO = '<svg width="44" height="44" viewBox="0 0 40 40"><defs><linearGradient id="ilg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#F1DDB0"/><stop offset="1" stop-color="#B08A50"/></linearGradient></defs><path d="M20 3 L36 33 H4 Z" fill="none" stroke="url(#ilg)" stroke-width="1.6"/><path d="M20 3 V33 M14 33 L20 14 L26 33" fill="none" stroke="url(#ilg)" stroke-width="1"/><circle cx="20" cy="36.5" r="1.4" fill="#55DCE8"/></svg>';

function videoURL() {
  if (url) return url; const cfg = window.NEVERA_INTRO || {}; if (cfg.src) return (url = cfg.src); const b = cfg.mp4; if (!b) return null;
  const bin = atob(b); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  url = URL.createObjectURL(new Blob([u8], { type: 'video/mp4' })); return url;
}
function bootRows() {
  const S = N.S(); const k = N.cctv ? N.cctv.counts() : { total: 135, online: 130 }; const al = N.alerts.filter(a => !a.resolved && a.sev !== 'ok' && a.sev !== 'info').length;
  return [['Simulation engine', `Live · Cairo ${F.hm(S.h)}`], ['3D digital twin', `${N.D.zones.length} zones synced`], ['Visitors on site', F.int(S.inside)], ['CCTV network', `${k.online} / ${k.total} cameras online`], ['Energy & storage', `Solar ${F.mw(S.solar)} MW · BESS ${F.pct(S.soc)}`], ['Central operation center', `${al} active alert${al === 1 ? '' : 's'}`]];
}
IN.show = (opts = {}) => {
  if (el || performance.now() - (IN._closedAt || -1e9) < 600) return; IN.open = true; onDone = opts.onDone || null; try { document.activeElement && document.activeElement.blur(); } catch (e) { }
  const hash = (location.hash || '').slice(1).split('/')[0]; const last = ls('nevera-last');
  target = PAGES[hash] ? hash : PAGES[last] ? last : 'overview';
  const resume = target !== 'overview' ? `Resume · ${PAGES[target]}` : 'Straight to the dashboard';
  el = document.createElement('div'); el.id = 'intro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'NEVERA intro video');
  el.innerHTML = `<div class="in-media"><video playsinline preload="auto" poster="${(window.NEVERA_INTRO || {}).poster || ''}"></video></div>
    <div class="in-shade"></div><div class="in-grain"></div>
    <div class="in-load"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="p" cx="20" cy="20" r="17" pathLength="1"/></svg><span>Loading HD intro <b data-in-pct>0%</b></span></div>
    <div class="in-brand">${LOGO}<div><b>NEVERA</b><span>Cairo · Smart Destination OS</span></div></div>
    <div class="in-card"><div class="in-kicker"><i></i>Egypt's next-generation tourism destination</div>
      <h1>NEVERA <em>Cairo</em></h1><p>Smart destination operating system on the Giza Plateau — visitors, hotels, energy, water, mobility and security in one live digital twin.</p>
      <ul class="in-boot">${bootRows().map(([a, b], i) => `<li style="--d:${.25 + i * .22}s"><span class="ck">${I('check')}</span><span>${a}</span><b>${b}</b></li>`).join('')}</ul>
      <div class="in-partners"><small>Technology partners</small><img class="se" src="${window.NEVERA_IMG.se}" alt="Schneider Electric"><i></i><img class="av" src="${window.NEVERA_IMG.aveva}" alt="AVEVA"></div></div>
    <div class="in-ctl">
      <button class="in-ib" data-in="snd" title="Sound">${SND_OFF}<span>Sound off</span></button>
      <button class="in-ib" data-in="replay" title="Replay intro">${REPLAY}<span>Replay</span></button>
      <div class="in-time"><div class="in-bar"><i></i></div><small data-in-t>0:00 / 0:05</small></div>
      <button class="in-skip" data-in="skip"><b>Skip intro</b><small>${resume}</small><kbd>Esc</kbd></button>
      <button class="in-go" data-in="go"><svg class="in-cd" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"/><circle class="p" cx="18" cy="18" r="15.5" pathLength="1"/></svg><span><b>Go to Overview</b><small data-in-cd>Enter the live dashboard</small></span>${I('send')}</button>
    </div>`;
  document.body.appendChild(el); document.body.classList.add('intro-on');
  const v = vid = el.querySelector('video'); const root = el; const src = videoURL();
  const bar = el.querySelector('.in-bar i'), tl = el.querySelector('[data-in-t]');
  const fmt = s => `0:${String(Math.floor(s)).padStart(2, '0')}`;
  const sndBtn = el.querySelector('[data-in="snd"]');
  const setSnd = () => { sndBtn.innerHTML = (v.muted ? SND_OFF : SND_ON) + `<span>${v.muted ? 'Sound off' : 'Sound on'}</span>`; sndBtn.classList.toggle('hint', v.muted && !root.classList.contains('ended')); };
  if (!src) { finish(); } else {
    v.src = src; v.muted = false;
    v.addEventListener('timeupdate', () => { if (!v.duration) return; bar.style.width = (v.currentTime / v.duration * 100) + '%'; tl.textContent = `${fmt(v.currentTime)} / ${fmt(v.duration)}`; });
    v.addEventListener('ended', finish); v.addEventListener('error', finish);
    let started = false; const ring = root.querySelector('.in-load .p'), pct = root.querySelector('[data-in-pct]');
    const start = () => { if (started || el !== root) return; started = true; root.classList.remove('loading');
      const p = v.play(); if (p && p.catch) p.catch(() => { if (!root.isConnected || root.classList.contains('out')) return; v.muted = true; setSnd(); v.play().catch(finish); }); };
    if (src.startsWith('blob:')) start();
    else { // streamed from the server: buffer first so the HD video plays smoothly
      root.classList.add('loading'); v.preload = 'auto';
      const prog = () => { if (!v.duration || !v.buffered.length) return; const f = Math.min(1, v.buffered.end(v.buffered.length - 1) / v.duration); ring.style.strokeDashoffset = 1 - f; pct.textContent = Math.round(f * 100) + '%'; if (f >= .999) start(); };
      v.addEventListener('progress', prog); v.addEventListener('canplaythrough', start, { once: true }); setTimeout(start, 9000); v.load(); }
    setSnd();
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-in]'); if (!b) return; const a = b.dataset.in;
    if (a === 'snd') { v.muted = !v.muted; if (!v.muted && v.paused && !root.classList.contains('ended')) v.play(); setSnd(); }
    if (a === 'replay') { stopCountdown(); root.classList.remove('ended'); v.currentTime = 0; v.play().catch(() => { }); setSnd(); }
    if (a === 'skip') IN.close(target);
    if (a === 'go') IN.close('overview');
  });
  const ctl = el.querySelector('.in-ctl'); ctl.addEventListener('mouseenter', () => cdPaused = true); ctl.addEventListener('mouseleave', () => cdPaused = false);
  el._key = e => { if (e.key === 'Escape') { e.stopPropagation(); IN.close(target); } if (e.key === 'Enter') { e.preventDefault(); IN.close('overview'); } };
  document.addEventListener('keydown', el._key, true);
  function finish() {
    if (el !== root || root.classList.contains('ended')) return; root.classList.add('ended'); bar.style.width = '100%';
    root.querySelectorAll('.in-boot li b').forEach((b, i) => { b.textContent = bootRows()[i][1]; });
    setSnd(); startCountdown();
  }
};
function startCountdown() {
  const total = 12; cdLeft = total; let last = performance.now(); const ring = el.querySelector('.in-cd .p'), lab = el.querySelector('[data-in-cd]');
  const step = now => { if (!el) return; const dt = (now - last) / 1000; last = now; if (!cdPaused) cdLeft -= dt; ring.style.strokeDashoffset = Math.max(0, cdLeft / total); lab.textContent = cdPaused ? 'Auto-enter paused' : `Entering in ${Math.max(0, Math.ceil(cdLeft))} s`; if (cdLeft <= 0) { IN.close('overview'); return; } cdRAF = requestAnimationFrame(step); };
  el.classList.add('cd'); cdRAF = requestAnimationFrame(step);
}
function stopCountdown() { cancelAnimationFrame(cdRAF); if (!el) return; el.classList.remove('cd'); const r = el.querySelector('.in-cd .p'); if (r) r.style.strokeDashoffset = 1; const l = el.querySelector('[data-in-cd]'); if (l) l.textContent = 'Enter the live dashboard'; }
IN.close = (to = 'overview') => {
  if (!el || el.classList.contains('out')) return; cancelAnimationFrame(cdRAF); document.removeEventListener('keydown', el._key, true);
  const node = el, v = vid; node.classList.add('out'); try { v.pause(); } catch (e) { }
  el = null; vid = null; IN.open = false; IN._closedAt = performance.now();
  N.go(to); document.body.classList.add('app-in'); setTimeout(() => document.body.classList.remove('app-in'), 1300);
  setTimeout(() => { node.remove(); if (!el) document.body.classList.remove('intro-on'); }, 900);
  if (onDone) { const f = onDone; onDone = null; setTimeout(f, 700); }
};
IN.replay = () => IN.show();
})();
