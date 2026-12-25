// SVG chart for the prototype. The same rules carry over to Chart.js in the app.
const motionOk = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

function niceTicks(max, n = 4) {
  if (max <= 0) return [0, 1];
  const raw = max / n, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw);
  const out = [0];
  while (out[out.length - 1] < max) out.push(out.length * step);
  return out;
}

/*
  days: ['2026-12-01', ...]; series: [{ name, values, color }]
  gap: tint the space between the first and second line
  ref: { value, name } dashed reference line
*/
function lineChart(host, { days, series, gap, ref, label, fmtAxis, fmtVal, fmtDay }) {
  let geo = null, idx = null, first = true;
  const uid = 'c' + Math.random().toString(36).slice(2, 8);
  // monotone cubic: smooth, but never bulges past the real values
  const curve = pts => {
    const n = pts.length; if (n < 3) return pts.map(p => p.join(',')).join('L');
    const d = [], t = [];
    for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    for (let i = 0; i < n; i++) t.push(!i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    let s = pts[0].map(v => v.toFixed(1)).join(',');
    for (let i = 0; i < n - 1; i++) { const h = (pts[i + 1][0] - pts[i][0]) / 3; s += `C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`; }
    return s;
  };
  function draw() {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;
    const m = { t: ref ? 26 : 12, r: 10, b: 28, l: 58 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const ticks = niceTicks(Math.max(...series.flatMap(s => s.values), ref ? ref.value : 0));
    const top = ticks[ticks.length - 1];
    const x = i => m.l + (days.length > 1 ? i / (days.length - 1) * iw : iw / 2);
    const y = v => m.t + ih - v / top * ih;
    geo = { x, y, m, iw, ih };
    let s = '';
    for (const t of ticks) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${m.l - 12}" y="${y(t) + 4}" text-anchor="end">${fmtAxis(t)}</text>`;
    const every = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(iw / 90))));
    for (let i = 0; i < days.length; i += every) {
      if (i && x(i) > W - m.r - 24) continue;
      s += `<text x="${x(i)}" y="${H - 6}" text-anchor="${i ? 'middle' : 'start'}">${fmtDay(days[i])}</text>`;
    }
    if (gap) {
      // each line closed to the bottom (below) or to the top (above); the overlaps are profit and loss
      const [a, b] = series.map(q => curve(q.values.map((v, i) => [x(i), y(v)]))), L = x(0), R = x(days.length - 1);
      const close = (c, e) => `M${c}L${R},${e}L${L},${e}Z`;
      s += `<clipPath id="${uid}a"><path d="${close(a, 0)}"/></clipPath><clipPath id="${uid}b"><path d="${close(b, 0)}"/></clipPath>
        <g class="gap"><path d="${close(b, H)}" clip-path="url(#${uid}a)" fill="var(--rev)" opacity=".2"/><path d="${close(a, H)}" clip-path="url(#${uid}b)" fill="var(--spend)" opacity=".28"/></g>`;
    }
    if (ref) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(ref.value)}" y2="${y(ref.value)}" class="ref"/><text class="ref-t" x="${m.l + 6}" y="${y(ref.value) - 8}">${ref.name} ${fmtVal(ref.value)}</text>`;
    for (const q of series) s += `<path class="ln" pathLength="1" d="M${curve(q.values.map((v, i) => [x(i), y(v)]))}" stroke="${q.color}"/>`;
    host.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${label}" class="${first && motionOk() ? 'draw' : ''}">${s}<g class="hov"></g></svg>`;
    first = false;
  }
  function show(i, cy) {
    idx = i;
    const { x, y, m, ih } = geo;
    host.querySelector('.hov').innerHTML = `<line x1="${x(i)}" x2="${x(i)}" y1="${m.t}" y2="${m.t + ih}" class="cross"/>` + series.map(q => `<circle cx="${x(i)}" cy="${y(q.values[i])}" r="5" fill="${q.color}" stroke="var(--panel)" stroke-width="2"/>`).join('');
    const r = host.getBoundingClientRect();
    const rows = [...series].reverse().map(q => [q.color, q.name, fmtVal(q.values[i])]);
    if (gap) rows.push(['', 'Net', fmtVal(series[1].values[i] - series[0].values[i])]);
    showTip(tipHtml(fmtDay(days[i], true), rows), r.left + x(i), cy ?? r.top + r.height / 2);
  }
  const clear = () => { if (idx === null) return; idx = null; const h = host.querySelector('.hov'); if (h) h.innerHTML = ''; hideTip(); };
  host.tabIndex = 0;
  host.onpointermove = e => {
    if (!geo) return;
    const r = host.getBoundingClientRect();
    const i = Math.round((e.clientX - r.left - geo.m.l) / geo.iw * (days.length - 1));
    show(Math.max(0, Math.min(days.length - 1, i)), e.clientY);
  };
  host.onpointerleave = clear;
  host.onblur = clear;
  host.onkeydown = e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const back = e.key === 'ArrowLeft', from = idx ?? (back ? days.length : -1);
    show(Math.max(0, Math.min(days.length - 1, from + (back ? -1 : 1))));
  };
  draw();
  let w = host.clientWidth;
  const ro = new ResizeObserver(() => { if (!host.isConnected) return ro.disconnect(); if (host.clientWidth !== w) { w = host.clientWidth; draw(); } });
  ro.observe(host);
}
