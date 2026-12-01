/* NEVERA — lightweight SVG chart kit (theme-aware via CSS variables, hover tooltips) */
(function () {
const C = N.charts = {};
let tip;
const T = () => tip || (tip = document.getElementById('tip'));
C.tip = (html, ev) => { const t = T(); t.innerHTML = html; t.classList.add('on'); const r = t.getBoundingClientRect(); let x = ev.clientX + 14, y = ev.clientY + 14; if (x + r.width > innerWidth - 8) x = ev.clientX - r.width - 14; if (y + r.height > innerHeight - 8) y = ev.clientY - r.height - 14; t.style.left = x + 'px'; t.style.top = y + 'px'; };
C.hide = () => T() && T().classList.remove('on');
const col = c => c && c.startsWith('#') ? c : `var(--${c || 's1'})`;
C.col = col;
const tr = (name, val, c, dash) => `<div class="tr"><span style="display:flex;align-items:center;gap:6px">${c ? `<i style="background:${col(c)}${dash ? ';height:2px;width:10px' : ''}"></i>` : ''}${name}</span><b>${val}</b></div>`;
C.tr = tr;
function nice(min, max, n = 4) {
  if (max === min) { max = min + 1; }
  const span = max - min, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step; const ticks = []; for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(10));
  return { lo, hi, ticks };
}
const W = el => Math.max(220, el.clientWidth || el.parentElement.clientWidth || 500);
const legend = (series, force) => (series.length < 2 && !force) ? '' : `<div class="legend">${series.map(s => `<span><i class="${s.type === 'line' || s.line ? 'ln' : ''} ${s.dash ? 'dash' : ''}" style="background:${col(s.color)};border-color:${col(s.color)}"></i>${s.name}</span>`).join('')}</div>`;
let gid = 0;

/* ---- line / area ---- */
C.line = (el, o) => {
  if (!el) return;
  const w = W(el), h = o.height || 220, pl = o.padL || 46, pr = 12, pt = 10, pb = 24;
  const n = o.labels.length; const iw = w - pl - pr, ih = h - pt - pb;
  let all = []; const stacked = o.stacked;
  const stackTops = stacked ? o.series.map((s, si) => s.data.map((v, i) => o.series.slice(0, si + 1).reduce((a, ss) => a + (ss.data[i] || 0), 0))) : null;
  o.series.forEach((s, si) => (stacked ? stackTops[si] : s.data).forEach(v => v != null && all.push(v)));
  const sc = nice(o.yMin != null ? Math.min(o.yMin, ...all) : Math.min(0, ...all), o.yMax != null ? o.yMax : Math.max(...all) * 1.04, o.ticks || 4);
  const x = i => pl + (n === 1 ? iw / 2 : i / (n - 1) * iw), y = v => pt + ih - (v - sc.lo) / (sc.hi - sc.lo) * ih;
  const fmt = o.yFmt || N.F.k; const every = o.xEvery || Math.ceil(n / Math.max(2, Math.floor(iw / 62)));
  const id = 'g' + (++gid);
  let s = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`;
  s += `<defs>${o.series.map((se, i) => `<linearGradient id="${id}a${i}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col(se.color)}" stop-opacity="${stacked ? .55 : .22}"/><stop offset="1" stop-color="${col(se.color)}" stop-opacity="${stacked ? .35 : 0}"/></linearGradient>`).join('')}</defs>`;
  sc.ticks.forEach(t => { s += `<line x1="${pl}" x2="${w - pr}" y1="${y(t)}" y2="${y(t)}" stroke="var(--grid)"/><text x="${pl - 8}" y="${y(t) + 3.5}" text-anchor="end">${fmt(t)}</text>`; });
  o.labels.forEach((l, i) => { if (i % every === 0 || (o.lastLabel && i === n - 1)) s += `<text x="${x(i)}" y="${h - 6}" text-anchor="middle">${l}</text>`; });
  if (o.band) s += `<rect x="${x(o.band[0])}" y="${pt}" width="${Math.max(0, x(o.band[1]) - x(o.band[0]))}" height="${ih}" fill="var(--warn-bg)"/><text x="${x(o.band[0]) + 4}" y="${pt + 11}" style="fill:var(--warn)">${o.bandLabel || ''}</text>`;
  if (o.refLine != null) s += `<line x1="${pl}" x2="${w - pr}" y1="${y(o.refLine)}" y2="${y(o.refLine)}" stroke="var(--crit)" stroke-dasharray="4 4" stroke-width="1.2"/><text x="${w - pr}" y="${y(o.refLine) - 5}" text-anchor="end" style="fill:var(--crit)">${o.refLabel || ''}</text>`;
  const series = o.series.slice();
  (stacked ? series.map((se, i) => i).reverse() : series.map((se, i) => i)).forEach(si => {
    const se = series[si]; const dat = stacked ? stackTops[si] : se.data;
    const pts = dat.map((v, i) => v == null ? null : [x(i), y(v)]);
    const segs = []; let cur = []; pts.forEach(p => { if (p) cur.push(p); else if (cur.length) { segs.push(cur); cur = []; } }); if (cur.length) segs.push(cur);
    segs.forEach(sg => {
      const d = 'M' + sg.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L');
      if (se.area || stacked) { const base = stacked && si > 0 ? stackTops[si - 1] : null; const startI = pts.indexOf(sg[0]);
        const bottom = base ? sg.map((p, k) => [p[0], y(base[startI + k])]).reverse() : [[sg[sg.length - 1][0], y(Math.max(sc.lo, 0))], [sg[0][0], y(Math.max(sc.lo, 0))]];
        s += `<path d="${d}L${bottom.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L')}Z" fill="url(#${id}a${si})"/>`; }
      s += `<path d="${d}" fill="none" stroke="${col(se.color)}" stroke-width="${se.width || 2}" stroke-linejoin="round" stroke-linecap="round" ${se.dash ? 'stroke-dasharray="5 4"' : ''}/>`;
    });
  });
  if (o.nowIdx != null) s += `<line x1="${x(o.nowIdx)}" x2="${x(o.nowIdx)}" y1="${pt}" y2="${pt + ih}" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="${x(o.nowIdx) + 4}" y="${pt + 10}" style="fill:var(--gold)">${o.nowLabel || 'Now'}</text>`;
  s += `<g class="hov" style="display:none"><line class="hl" y1="${pt}" y2="${pt + ih}" stroke="var(--axis)" stroke-dasharray="2 3"/>${series.map((se, i) => `<circle class="hd" r="4.5" fill="${col(se.color)}" stroke="var(--panel-solid)" stroke-width="2"/>`).join('')}</g>`;
  s += `<rect class="ov" x="${pl}" y="${pt}" width="${iw}" height="${ih}" fill="transparent"/></svg>`;
  el.innerHTML = legend(series) + `<div class="chart">${s}</div>`;
  const svg = el.querySelector('svg'), hov = svg.querySelector('.hov'), hl = hov.querySelector('.hl'), dots = hov.querySelectorAll('.hd');
  svg.querySelector('.ov').addEventListener('mousemove', ev => {
    const r = svg.getBoundingClientRect(); const i = Math.round(N.clamp((ev.clientX - r.left - pl) / iw, 0, 1) * (n - 1));
    hov.style.display = ''; hl.setAttribute('x1', x(i)); hl.setAttribute('x2', x(i));
    series.forEach((se, k) => { const v = stacked ? stackTops[k][i] : se.data[i]; if (v == null) { dots[k].style.display = 'none'; return; } dots[k].style.display = ''; dots[k].setAttribute('cx', x(i)); dots[k].setAttribute('cy', y(v)); });
    const tf = o.tipFmt || fmt;
    C.tip(`<div class="tt">${o.tipLabels ? o.tipLabels[i] : o.labels[i]}</div>` + series.map(se => se.data[i] == null ? '' : tr(se.name, tf(se.data[i]), se.color, se.dash)).join('') + (stacked ? tr('Total', tf(stackTops[series.length - 1][i])) : ''), ev);
  });
  svg.querySelector('.ov').addEventListener('mouseleave', () => { hov.style.display = 'none'; C.hide(); });
};

/* ---- vertical bars (grouped or stacked) ---- */
C.bars = (el, o) => {
  if (!el) return;
  const w = W(el), h = o.height || 220, pl = o.padL || 46, pr = 10, pt = 10, pb = 26;
  const n = o.labels.length, iw = w - pl - pr, ih = h - pt - pb; const ser = o.series;
  const tops = o.labels.map((_, i) => o.stacked ? ser.reduce((a, s) => a + Math.max(0, s.data[i] || 0), 0) : Math.max(...ser.map(s => s.data[i] || 0)));
  const mins = o.labels.map((_, i) => Math.min(0, ...ser.map(s => s.data[i] || 0)));
  const sc = nice(Math.min(0, ...mins), Math.max(...tops, o.refLine || 0) * 1.05, 4);
  const y = v => pt + ih - (v - sc.lo) / (sc.hi - sc.lo) * ih;
  const bw = iw / n, gap = Math.min(10, bw * .22), inner = bw - gap * 2; const fmt = o.yFmt || N.F.k;
  const every = o.xEvery || Math.ceil(n / Math.max(2, Math.floor(iw / 48)));
  let s = `<svg width="${w}" height="${h}">`;
  sc.ticks.forEach(t => { s += `<line x1="${pl}" x2="${w - pr}" y1="${y(t)}" y2="${y(t)}" stroke="var(--grid)"/><text x="${pl - 8}" y="${y(t) + 3.5}" text-anchor="end">${fmt(t)}</text>`; });
  const rb = (x, y0, bw2, y1, c, top) => { const hgt = Math.abs(y0 - y1); if (hgt < .5) return ''; const r = Math.min(4, bw2 / 2, hgt); const yt = Math.min(y0, y1);
    return top ? `<path class="bm" d="M${x},${yt + hgt}V${yt + r}Q${x},${yt} ${x + r},${yt}H${x + bw2 - r}Q${x + bw2},${yt} ${x + bw2},${yt + r}V${yt + hgt}Z" fill="${c}"/>` : `<rect class="bm" x="${x}" y="${yt}" width="${bw2}" height="${hgt}" fill="${c}"/>`; };
  o.labels.forEach((l, i) => {
    const x0 = pl + i * bw + gap;
    if (o.stacked) { let acc = 0; ser.forEach((se, k) => { const v = Math.max(0, se.data[i] || 0); const last = ser.slice(k + 1).every(ss => !(ss.data[i] > 0)); s += rb(x0, y(acc), inner, y(acc + v) + (k > 0 ? 1 : 0), col(se.color), last); acc += v; }); }
    else { const bw2 = inner / ser.length; ser.forEach((se, k) => { const v = se.data[i] || 0; s += rb(x0 + k * bw2 + (ser.length > 1 ? 1 : 0), y(0), bw2 - (ser.length > 1 ? 2 : 0), y(v), col(se.color), v >= 0); }); }
    if (i % every === 0) s += `<text x="${x0 + inner / 2}" y="${h - 8}" text-anchor="middle">${l}</text>`;
    s += `<rect class="hit" data-i="${i}" x="${pl + i * bw}" y="${pt}" width="${bw}" height="${ih}" fill="transparent"/>`;
  });
  if (o.refLine != null) s += `<line x1="${pl}" x2="${w - pr}" y1="${y(o.refLine)}" y2="${y(o.refLine)}" stroke="var(--crit)" stroke-dasharray="4 4"/><text x="${w - pr}" y="${y(o.refLine) - 4}" text-anchor="end" style="fill:var(--crit)">${o.refLabel || ''}</text>`;
  if (o.highlight != null) s += `<rect x="${pl + o.highlight * bw + 1}" y="${pt}" width="${bw - 2}" height="${ih}" fill="none" stroke="var(--gold)" stroke-dasharray="3 3" rx="4"/>`;
  s += '</svg>';
  el.innerHTML = legend(ser) + `<div class="chart">${s}</div>`;
  el.querySelectorAll('.hit').forEach(r => { r.addEventListener('mousemove', ev => { const i = +r.dataset.i; const tf = o.tipFmt || fmt; C.tip(`<div class="tt">${o.tipLabels ? o.tipLabels[i] : o.labels[i]}</div>` + ser.map(se => tr(se.name, tf(se.data[i] || 0), se.color)).join('') + (o.stacked && ser.length > 1 ? tr('Total', tf(tops[i])) : ''), ev); r.setAttribute('fill', 'rgba(127,140,150,.08)'); });
    r.addEventListener('mouseleave', () => { C.hide(); r.setAttribute('fill', 'transparent'); }); if (o.onClick) { r.style.cursor = 'pointer'; r.addEventListener('click', () => o.onClick(+r.dataset.i)); } });
};

/* ---- horizontal rank bars (HTML) ---- */
C.rank = (el, o) => {
  if (!el) return; const max = o.max || Math.max(...o.items.map(i => i.value)) || 1; const fmt = o.fmt || N.F.k;
  el.innerHTML = `<div class="rank">${o.items.map((it, i) => `<div class="ri" data-i="${i}" ${o.onClick ? 'style="cursor:pointer"' : ''}><span>${it.name}${it.tag ? ' ' + it.tag : ''}</span><b>${fmt(it.value)}${it.suffix || ''}</b><div class="rb"><i style="width:${Math.max(1.5, it.value / max * 100)}%;background:${col(it.color || o.color || 's1')}"></i></div></div>`).join('')}</div>`;
  el.querySelectorAll('.ri').forEach(r => { const it = o.items[+r.dataset.i]; r.addEventListener('mousemove', ev => C.tip(`<div class="tt">${it.name}</div>${tr(o.label || 'Value', fmt(it.value) + (it.suffix || ''), it.color || o.color)}${it.sub ? `<div class="tr" style="color:var(--muted)">${it.sub}</div>` : ''}`, ev)); r.addEventListener('mouseleave', C.hide); if (o.onClick) r.addEventListener('click', () => o.onClick(it)); });
};

/* ---- donut ---- */
C.donut = (el, o) => {
  if (!el) return; const size = o.size || 168, r = size / 2 - 4, ri = r * (o.thin ? .78 : .66), cx = size / 2, cy = size / 2;
  const tot = o.items.reduce((s, i) => s + i.value, 0) || 1; const fmt = o.fmt || N.F.k; let a0 = -Math.PI / 2;
  let s = `<svg width="${size}" height="${size}">`;
  o.items.forEach((it, i) => {
    const a1 = a0 + it.value / tot * Math.PI * 2 - (o.items.length > 1 ? 0.025 : 0); const large = a1 - a0 > Math.PI ? 1 : 0;
    const p = (a, rr) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    const [x1, y1] = p(a0, r), [x2, y2] = p(a1, r), [x3, y3] = p(a1, ri), [x4, y4] = p(a0, ri);
    if (it.value > 0) s += `<path class="seg" data-i="${i}" d="M${x1},${y1}A${r},${r} 0 ${large} 1 ${x2},${y2}L${x3},${y3}A${ri},${ri} 0 ${large} 0 ${x4},${y4}Z" fill="${col(it.color)}" style="transition:opacity .2s"/>`;
    a0 = a1 + (o.items.length > 1 ? 0.025 : 0);
  });
  if (o.center) s += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" style="fill:var(--text);font-size:${o.centerSize || 20}px;font-weight:600">${o.center.value}</text><text x="${cx}" y="${cy + 15}" text-anchor="middle" style="font-size:10px">${o.center.label}</text>`;
  s += '</svg>';
  const leg = o.legend === false ? '' : `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;font-size:11.5px">${o.items.map(it => `<div class="between"><span class="flex" style="gap:7px;min-width:0"><i style="width:9px;height:9px;border-radius:3px;background:${col(it.color)};flex:none"></i><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${it.name}</span></span><b class="num" style="font-weight:600">${o.pct ? N.F.pct(it.value / tot, 0) : fmt(it.value)}</b></div>`).join('')}</div>`;
  el.innerHTML = `<div class="flex" style="gap:18px;align-items:center">${s}${leg}</div>`;
  el.querySelectorAll('.seg').forEach(p => { const it = o.items[+p.dataset.i]; p.addEventListener('mousemove', ev => { C.tip(`<div class="tt">${it.name}</div>${tr(o.label || 'Value', fmt(it.value), it.color)}${tr('Share', N.F.pct(it.value / tot, 1))}`, ev); el.querySelectorAll('.seg').forEach(q => q.style.opacity = q === p ? 1 : .45); }); p.addEventListener('mouseleave', () => { C.hide(); el.querySelectorAll('.seg').forEach(q => q.style.opacity = 1); }); });
};

/* ---- gauge (semicircle) ---- */
C.gauge = (el, o) => {
  if (!el) return; const w = o.width || 200, h = w * .62, r = w / 2 - 12, cx = w / 2, cy = h - 10; const v = N.clamp(o.value, 0, 1);
  const arc = (a0, a1) => { const p = a => [cx + r * Math.cos(a), cy + r * Math.sin(a)]; const [x1, y1] = p(a0), [x2, y2] = p(a1); return `M${x1},${y1}A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x2},${y2}`; };
  const c = o.color || (o.status ? `var(--${o.status})` : 'var(--tq)');
  el.innerHTML = `<svg width="${w}" height="${h}" style="display:block;margin:auto"><path d="${arc(Math.PI, 2 * Math.PI)}" stroke="var(--steel)" stroke-width="11" fill="none" stroke-linecap="round"/><path d="${arc(Math.PI, Math.PI + Math.PI * Math.max(.001, v))}" stroke="${c}" stroke-width="11" fill="none" stroke-linecap="round" style="filter:drop-shadow(0 0 6px ${c})"/>
  <text x="${cx}" y="${cy - 16}" text-anchor="middle" style="fill:var(--text);font-size:${w / 7.5}px;font-weight:600">${o.text}</text><text x="${cx}" y="${cy + 2}" text-anchor="middle" style="font-size:10.5px">${o.label || ''}</text></svg>`;
};

/* ---- sparkline (string) ---- */
C.spark = (data, color = 's1', w = 84, h = 24) => {
  if (!data || data.length < 2) return ''; const mn = Math.min(...data), mx = Math.max(...data), rg = mx - mn || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * (w - 4) + 2, h - 3 - (v - mn) / rg * (h - 6)]);
  const d = 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L');
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}L${w - 2},${h}L2,${h}Z" fill="${col(color)}" opacity=".12"/><path d="${d}" fill="none" stroke="${col(color)}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="2.4" fill="${col(color)}"/></svg>`;
};

/* ---- heatmap (sequential, single hue) ---- */
C.heat = (el, o) => {
  if (!el) return; const rows = o.rows, cols = o.cols; const w = W(el), lw = o.labelW || 110, cw = (w - lw) / cols.length, chh = o.cellH || 22;
  const mx = o.max || Math.max(...o.v.flat()); const fmt = o.fmt || N.F.int;
  let s = `<svg width="${w}" height="${rows.length * chh + 22}">`;
  rows.forEach((r, i) => { s += `<text x="${lw - 8}" y="${i * chh + chh / 2 + 4}" text-anchor="end">${r}</text>`; cols.forEach((c, j) => { const v = o.v[i][j]; const a = .06 + .9 * Math.pow(v / mx, .9); s += `<rect class="hc" data-i="${i}" data-j="${j}" x="${lw + j * cw + 1}" y="${i * chh + 1}" width="${cw - 2}" height="${chh - 2}" rx="3" fill="rgba(var(--seqH),${a.toFixed(3)})"/>`; }); });
  const every = Math.ceil(cols.length / Math.floor((w - lw) / 34));
  cols.forEach((c, j) => { if (j % every === 0) s += `<text x="${lw + j * cw + cw / 2}" y="${rows.length * chh + 15}" text-anchor="middle">${c}</text>`; });
  s += '</svg>';
  el.innerHTML = `<div class="chart">${s}</div><div class="note" style="margin-top:4px">Low <span style="display:inline-block;width:90px;height:7px;border-radius:4px;background:linear-gradient(90deg,rgba(var(--seqH),.06),rgba(var(--seqH),.96))"></span> High ${o.unit ? '· ' + o.unit : ''}</div>`;
  el.querySelectorAll('.hc').forEach(r => { r.addEventListener('mousemove', ev => { const i = +r.dataset.i, j = +r.dataset.j; C.tip(`<div class="tt">${rows[i]} · ${cols[j]}</div>${tr(o.label || 'Value', fmt(o.v[i][j]))}`, ev); r.setAttribute('stroke', 'var(--text)'); }); r.addEventListener('mouseleave', () => { C.hide(); r.removeAttribute('stroke'); }); });
};

/* ---- ring (health) ---- */
C.ring = (v, status, size = 64) => { const r = size / 2 - 5, c = 2 * Math.PI * r; return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--steel)" stroke-width="5" fill="none"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--${status || 'tq'})" stroke-width="5" fill="none" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v)}" stroke-linecap="round"/></svg><b>${Math.round(v * 100)}</b></div>`; };
})();
