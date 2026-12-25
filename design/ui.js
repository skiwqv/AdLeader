'use strict';
// Shared building blocks: helpers, tooltip, popovers, dropdown, calendar, drawer, toasts.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const root = $('#root'), pop = $('#pop'), tipEl = $('#tip'), drawer = $('#drawer'), confirmDlg = $('#confirm'), palette = $('#palette');

const store = {
  get(k, d) { try { const v = localStorage.getItem('adl.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { v === null ? localStorage.removeItem('adl.' + k) : localStorage.setItem('adl.' + k, JSON.stringify(v)); } catch {} },
};

/* ---------- formatting ---------- */
const RATES = { USD: 1, EUR: .9, GBP: .78 }; // sample rates, not real ones
let currency = store.get('currency', 'USD');
if (!RATES[currency]) currency = 'USD';
const money = (v, o = {}) => new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0, minimumFractionDigits: 0, ...o }).format(v * RATES[currency]).replace('-', '−');
const money2 = v => money(v, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const moneyK = v => money(v, { notation: 'compact', maximumFractionDigits: 1 });
const symbol = () => ({ USD: '$', EUR: '€', GBP: '£' }[currency]);
const num = v => new Intl.NumberFormat('en-US').format(v);
const pct = (v, d = 0) => v === null || !isFinite(v) ? 'n/a' : (v * 100).toFixed(d).replace('-', '−') + '%';
const MON = 'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec'.split(',');
const MONTH = 'January,February,March,April,May,June,July,August,September,October,November,December'.split(',');
const day = (s, y) => `${MON[+s.slice(5, 7) - 1]} ${+s.slice(8)}${y ? ', ' + s.slice(0, 4) : ''}`;
const dayRange = (a, b) => `${day(a, a.slice(0, 4) !== b.slice(0, 4))} – ${day(b, true)}`;
const count = (n, one, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`;

/* ---------- icons ---------- */
const ICONS = {
  dash: '<rect x="4" y="4" width="7" height="9" rx="1.5"/><rect x="4" y="16" width="7" height="4" rx="1.5"/><rect x="14" y="4" width="6" height="4" rx="1.5"/><rect x="14" y="11" width="6" height="9" rx="1.5"/>',
  tx: '<path d="M4 8h14l-3.500-3.500M20 16H6l3.500 3.500"/>',
  camp: '<path d="M4 10v4h3l9 5V5L7 10zM19.500 10v4"/>', client: '<circle cx="9" cy="8" r="3.500"/><path d="M3 19.500c0-3 2.500-5 6-5s6 2 6 5M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.800c1.900.7 3 2.300 3 4.700"/>',
  set: '<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.500"/><circle cx="9" cy="17" r="2.500"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1 1M17.400 17.400l1 1M5.600 18.400l1-1M17.400 6.600l1-1"/>', moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>',
  out: '<path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9.500"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4 4"/>', x: '<path d="m7 7 10 10M17 7 7 17"/>',
  down: '<path d="m8 10 4 4 4-4"/>', left: '<path d="m14 8-4 4 4 4"/>', right: '<path d="m10 8 4 4-4 4"/>', go: '<path d="M8 16 16 8M9 8h7v7"/>', aup: '<path d="M12 18V6M7 11l5-5 5 5"/>', adown: '<path d="M12 6v12M7 13l5 5 5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', cols: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M9.500 5v14M14.500 5v14"/>', dl: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l2.500-2.500a4 4 0 0 0-6-6L11.500 6.500M14 10a4 4 0 0 0-6 0l-2.500 2.500a4 4 0 0 0 6 6l1-1"/>',
  cal: '<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>', check: '<path d="m6 12.500 4 4L18 8"/>', pause: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5.500v13l10-6.500z"/>', edit: '<path d="m4.500 19.500 1-4L16 5l3 3L8.500 18.500z"/>', bin: '<path d="M5 7h14M10 4h4M7 7l.8 12.200a1 1 0 0 0 1 .8h6.400a1 1 0 0 0 1-.8L17 7"/>', warn: '<path d="M12 4.500 3.500 19.500h17zM12 10.500v4M12 17v.3"/>',
  dots: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.600"/>', hide: '<path d="M4 4l16 16M9.500 5.800A9 9 0 0 1 12 5.500c5 0 8 4 9 6.500a12 12 0 0 1-2.700 3.800M6 8a12 12 0 0 0-3 4c1 2.500 4 6.500 9 6.500a9 9 0 0 0 3.800-.8"/>', eye: '<path d="M3 12c1-2.500 4-6.500 9-6.500s8 4 9 6.500c-1 2.500-4 6.500-9 6.500S4 14.500 3 12z"/><circle cx="12" cy="12" r="2.500"/>',
  grip: '<path d="M9 7h.01M9 12h.01M9 17h.01M15 7h.01M15 12h.01M15 17h.01" stroke-width="2.400"/>', reset: '<path d="M5 12a7 7 0 1 0 2.300-5.200L5 9M5 4.500V9h4.500"/>', side: '<rect x="4" y="5" width="16" height="14" rx="2.500"/><path d="M9.500 5v14"/>', user: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20c0-3.500 3-5.500 7-5.500s7 2 7 5.500"/>',
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

/* ---------- tooltip: any element with data-tip ---------- */
const tipHtml = (title, rows = []) => `<div class="tip-h ${rows.length ? '' : 'solo'}">${esc(title)}</div>${rows.map(([c, l, v]) => `<div class="tip-r"><i style="background:${c || 'transparent'}"></i><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}`;
const tip = (title, rows) => ` data-tip="${esc(JSON.stringify([title, rows || []]))}"`;
function showTip(html, x, y) {
  if (tipEl._h !== html) { tipEl.innerHTML = html; tipEl._h = html; }
  tipEl.hidden = false;
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  tipEl.style.transform = `translate(${Math.round(Math.max(8, x + 16 + w > innerWidth - 8 ? x - w - 16 : x + 16))}px, ${Math.round(Math.max(8, Math.min(y - h / 2, innerHeight - h - 8)))}px)`;
}
const hideTip = () => { tipEl.hidden = true; };
let tipFrom = null;
const tipOf = t => t && (!t.hasAttribute('data-tip-rail') || document.documentElement.classList.contains('rail')) ? t : null;
document.addEventListener('pointermove', e => {
  const t = tipOf(e.target.closest?.('[data-tip]'));
  if (t) { tipFrom = t; showTip(tipHtml(...JSON.parse(t.dataset.tip)), e.clientX, e.clientY); }
  else if (tipFrom) { tipFrom = null; hideTip(); }
}, true); // capture: runs before the chart shows its own tooltip
document.addEventListener('focusin', e => {
  const t = tipOf(e.target.closest?.('[data-tip]'));
  if (!t || !e.target.matches(':focus-visible')) return;
  const r = t.getBoundingClientRect();
  tipFrom = t; showTip(tipHtml(...JSON.parse(t.dataset.tip)), r.right - 8, r.top + r.height / 2);
});
document.addEventListener('focusout', () => { if (tipFrom) { tipFrom = null; hideTip(); } });
addEventListener('scroll', () => { if (tipFrom) { tipFrom = null; hideTip(); } }, true);

/* ---------- popover ---------- */
let popAnchor = null;
function openPop(anchor, html, { cls = '', setup, focus } = {}) {
  if (popAnchor === anchor) return closePop(true);
  closePop();
  popAnchor = anchor;
  anchor.setAttribute('aria-expanded', 'true');
  (anchor.closest('dialog') || document.body).append(pop); // inside a modal the popover must live in it
  pop.className = 'pop ' + cls;
  pop.innerHTML = html; pop.hidden = false;
  setup && setup(pop);
  placePop();
  (focus ? $(focus, pop) : $('input,button', pop))?.focus();
}
function placePop() {
  if (!popAnchor) return;
  const r = popAnchor.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  pop.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
  const below = r.bottom + 6, up = below + h > innerHeight - 8 && r.top - h - 6 > 8;
  pop.style.top = (up ? r.top - h - 6 : Math.max(8, Math.min(below, innerHeight - h - 8))) + 'px';
}
function closePop(refocus) {
  if (!popAnchor) return;
  const a = popAnchor; popAnchor = null;
  pop.hidden = true; pop.innerHTML = ''; document.body.append(pop);
  a.setAttribute('aria-expanded', 'false');
  if (refocus) (a.isConnected ? a : a.id && document.getElementById(a.id))?.focus();
}
// filters redraw while a multi-select stays open: attach it to the new button
function reanchor() {
  if (!popAnchor || popAnchor.isConnected) return;
  const a = popAnchor.id && document.getElementById(popAnchor.id);
  if (!a) return closePop();
  popAnchor = a; a.setAttribute('aria-expanded', 'true'); placePop();
}
document.addEventListener('pointerdown', e => { if (popAnchor && !pop.contains(e.target) && !popAnchor.contains(e.target)) closePop(); });
addEventListener('resize', () => closePop());

/* ---------- dropdown: single or multi, optional search ---------- */
function pickPop(anchor, { items, value = [], multi, search = items.length > 8, onPick }) {
  let sel = new Set(value), cur = Math.max(0, items.findIndex(i => sel.has(i.id))), shown = [];
  openPop(anchor, `${search ? `<div class="field-ic">${ic('search')}<input class="input" placeholder="Search" role="combobox" aria-label="Search options" aria-expanded="true" aria-controls="pick-l" autocomplete="off"></div>` : ''}<div class="list" id="pick-l" role="listbox" ${multi ? 'aria-multiselectable="true"' : ''} ${search ? '' : 'tabindex="0"'}></div>${multi ? '<div class="pop-foot"><button type="button" class="btn ghost small" data-none>Clear</button><button type="button" class="btn small" data-done>Done</button></div>' : ''}`, {
    cls: 'pick', focus: search ? 'input' : '.list',
    setup(el) {
      const inp = $('input', el), box = $('.list', el), keys = inp || box;
      const draw = scroll => {
        const s = inp ? inp.value.trim().toLowerCase() : '';
        shown = items.filter(i => (i.name + ' ' + (i.sub || '')).toLowerCase().includes(s));
        cur = Math.max(0, Math.min(cur, shown.length - 1));
        box.innerHTML = shown.map((i, n) => `<div role="option" id="opt-${n}" class="opt ${n === cur ? 'cur' : ''}" data-n="${n}" aria-selected="${sel.has(i.id)}">${multi ? `<i class="box">${ic('check')}</i>` : ''}${i.pre || ''}<span>${esc(i.name)}${i.sub ? `<small>${esc(i.sub)}</small>` : ''}</span>${!multi && sel.has(i.id) ? ic('check', 'tick') : ''}</div>`).join('') || '<p class="hint pad">No matches. Check the spelling.</p>';
        keys.setAttribute('aria-activedescendant', 'opt-' + cur);
        if (scroll) $('.cur', box)?.scrollIntoView({ block: 'nearest' });
      };
      const choose = n => {
        const it = shown[n]; if (!it) return;
        if (!multi) { closePop(true); return onPick(it.id); }
        sel.has(it.id) ? sel.delete(it.id) : sel.add(it.id);
        cur = n; draw(); onPick([...sel]);
      };
      if (inp) inp.oninput = () => { cur = 0; draw(); };
      keys.onkeydown = e => {
        const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (d) { cur += d; draw(true); e.preventDefault(); }
        if (e.key === 'Enter' || (e.key === ' ' && !inp)) { e.preventDefault(); choose(cur); }
      };
      box.onpointermove = e => { const o = e.target.closest('.opt'); if (o && +o.dataset.n !== cur) { $('.cur', box)?.classList.remove('cur'); cur = +o.dataset.n; o.classList.add('cur'); } };
      box.onclick = e => { const o = e.target.closest('.opt'); o && choose(+o.dataset.n); };
      if (multi) {
        $('[data-none]', el).onclick = () => { sel.clear(); draw(); onPick([]); };
        $('[data-done]', el).onclick = () => closePop(true);
      }
      draw(); requestAnimationFrame(() => $('.cur', box)?.scrollIntoView({ block: 'nearest' }));
    },
  });
}

/* ---------- calendar: range with presets ---------- */
const monthStart = d => d.slice(0, 8) + '01';
const addMonths = (d, n) => { const m = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + n; return `${Math.floor(m / 12)}-${String(m % 12 + 1).padStart(2, '0')}-01`; };
const PAST = () => [['Last 7 days', addDays(TODAY, -6), TODAY], ['Last 30 days', addDays(TODAY, -29), TODAY], ['Last 90 days', addDays(TODAY, -89), TODAY], ['This month', monthStart(TODAY), TODAY], ['Last month', addMonths(TODAY, -1), addDays(monthStart(TODAY), -1)], ['This year', TODAY.slice(0, 4) + '-01-01', TODAY]];
function calPop(anchor, { from = '', to = '', max = '', presets = PAST(), onApply, clearable }) {
  let a = from || '', b = to || '', picking = false, hover = '', foc = b || a || TODAY;
  const two = innerWidth > 820 && !anchor.closest('dialog'), n = two ? 2 : 1;
  let view = addMonths(b || a || TODAY, two && (!a || max) ? -1 : 0);
  if (!max && a) view = monthStart(a);
  openPop(anchor, `<div class="cal-pre">${presets.map(([t], i) => `<button type="button" data-pre="${i}">${t}</button>`).join('')}</div><div class="cal-main"><div class="cal-ms"></div><div class="cal-foot"><span class="cal-v" aria-live="polite"></span>${clearable ? '<button type="button" class="btn ghost small" data-clear>Any dates</button>' : ''}<button type="button" class="btn primary small" data-ok>Apply</button></div></div>`, {
    cls: 'cal' + (two ? '' : ' one'), focus: '.d[tabindex="0"]',
    setup(el) {
      const ms = $('.cal-ms', el);
      const paint = () => {
        const end = picking ? hover || a : b, lo = a && end && end < a ? end : a, hi = a && end && end < a ? a : end;
        $$('.d', ms).forEach(x => { const d = x.dataset.d; x.classList.toggle('in', !!lo && d >= lo && d <= hi); x.classList.toggle('s', d === lo); x.classList.toggle('e', d === hi); x.tabIndex = d === foc ? 0 : -1; x.setAttribute('aria-pressed', !!lo && d >= lo && d <= hi); });
        $('.cal-v', el).textContent = picking ? `${day(a, true)} – pick an end date` : a && b ? `${dayRange(a, b)}${two ? `, ${count(diffDays(a, b) + 1, 'day')}` : ''}` : 'Pick a start date';
        $('[data-ok]', el).disabled = picking || !a || !b;
        $$('[data-pre]', el).forEach(x => { const p = presets[x.dataset.pre]; x.setAttribute('aria-pressed', !picking && p[1] === a && p[2] === b); });
      };
      const draw = dir => {
        ms.innerHTML = Array.from({ length: n }, (_, i) => {
          const m = addMonths(view, i), lead = (new Date(toMs(m)).getUTCDay() + 6) % 7, len = diffDays(m, addMonths(m, 1));
          return `<div class="cal-m" ${dir ? `style="--dir:${dir}"` : ''}><header>${i ? '<span></span>' : `<button type="button" class="btn icon ghost" data-mv="-1" aria-label="Previous month">${ic('left')}</button>`}<b>${MONTH[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}</b>${i === n - 1 ? `<button type="button" class="btn icon ghost" data-mv="1" aria-label="Next month">${ic('right')}</button>` : '<span></span>'}</header><div class="cal-g">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(x => `<em>${x}</em>`).join('')}${Array.from({ length: len }, (_, k) => { const d = addDays(m, k); return `<button type="button" class="d ${d === TODAY ? 'today' : ''}" data-d="${d}" ${k ? '' : `style="grid-column-start:${lead + 1}"`} ${max && d > max ? 'disabled' : ''} aria-label="${day(d, true)}">${k + 1}</button>`; }).join('')}</div></div>`;
        }).join('');
        const last = addDays(addMonths(view, n), -1);
        if (foc < view || foc > last) foc = foc < view ? view : monthStart(last);
        if (max && foc > max) foc = max;
        $$('[data-mv]', ms).forEach(x => x.onclick = () => { const v = +x.dataset.mv; view = addMonths(view, v); draw(v); $(`[data-mv="${v}"]`, ms).focus(); });
        paint();
      };
      ms.onclick = e => { const x = e.target.closest('.d'); if (!x) return; const d = foc = x.dataset.d; if (!picking) { a = d; b = ''; hover = d; picking = true; } else { if (d < a) { b = a; a = d; } else b = d; picking = false; } paint(); };
      ms.onpointerover = e => { const x = e.target.closest('.d'); if (x && picking) { hover = x.dataset.d; paint(); } };
      ms.onkeydown = e => {
        const st = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        if (!st || !e.target.closest('.d')) return;
        e.preventDefault();
        const d = addDays(foc, st); if (max && d > max) return;
        foc = d; if (picking) hover = d;
        if (d < view) { view = addMonths(view, -1); draw(-1); } else if (d >= addMonths(view, n)) { view = addMonths(view, 1); draw(1); } else paint();
        $(`[data-d="${d}"]`, ms).focus();
      };
      const apply = (x, y) => { closePop(true); onApply(x, y); };
      $$('[data-pre]', el).forEach(x => x.onclick = () => apply(presets[x.dataset.pre][1], presets[x.dataset.pre][2]));
      $('[data-ok]', el).onclick = () => apply(a, b);
      const c = $('[data-clear]', el); if (c) c.onclick = () => apply('', '');
      draw();
    },
  });
}

function rangePop(anchor, { min, max, prefix, onApply }) {
  openPop(anchor, `<form class="rng"><div class="pair"><label class="lbl">Min<span class="pre"><i>${prefix}</i><input class="input" name="min" type="number" min="0" step="any" inputmode="decimal" placeholder="0" value="${esc(min || '')}"></span></label><label class="lbl">Max<span class="pre"><i>${prefix}</i><input class="input" name="max" type="number" min="0" step="any" inputmode="decimal" placeholder="Any" value="${esc(max || '')}"></span></label></div><p class="err" role="alert"></p><div class="row-end"><button type="button" class="btn ghost small" data-clear>Clear</button><button class="btn primary small">Apply</button></div></form>`, {
    setup(el) {
      const f = $('form', el);
      f.onsubmit = e => { e.preventDefault(); const a = f.min.value, b = f.max.value; if (a && b && +a > +b) return void ($('.err', el).textContent = 'Min is higher than max'); closePop(true); onApply(a, b); };
      $('[data-clear]', el).onclick = () => { closePop(true); onApply('', ''); };
    },
  });
}

/* ---------- segmented control with a sliding thumb ---------- */
const seg = (name, opts, cur) => `<div class="seg" data-seg="${name}" role="group" aria-label="${name}">${opts.map(([v, n, extra]) => `<button type="button" data-v="${v}" aria-pressed="${cur === v}">${n}${extra !== undefined ? `<em>${extra}</em>` : ''}</button>`).join('')}</div>`;
let thumbs = {};
function moveThumbs(animate = true) {
  $$('.seg').forEach(s => {
    const b = $('[aria-pressed="true"]', s), k = s.dataset.seg;
    let t = $('.thumb', s);
    if (!t) { t = document.createElement('span'); t.className = 'thumb'; s.prepend(t); }
    t.hidden = !b;
    if (!b) return void delete thumbs[k];
    const now = { transform: `translateX(${b.offsetLeft}px)`, width: b.offsetWidth + 'px' }, old = thumbs[k];
    Object.assign(t.style, now);
    if (animate && old && old.transform !== now.transform && motionOk()) t.animate([old, now], { duration: 260, easing: 'cubic-bezier(.2,.8,.25,1)' });
    thumbs[k] = now;
  });
}
document.fonts?.ready.then(() => moveThumbs(false));
addEventListener('resize', () => moveThumbs(false));

/* ---------- numbers that count to their new value ---------- */
const lastNum = {};
function countUp(el = document) {
  $$('[data-count]', el).forEach(n => {
    const [key, to, f] = JSON.parse(n.dataset.count), fmt = { money, num, pct1: v => pct(v, 1) }[f];
    const from = lastNum[key] ?? 0; lastNum[key] = to;
    if (from === to || to === null || !motionOk()) return;
    const t0 = performance.now(), final = n.textContent;
    const step = t => { if (!n.isConnected) return; const k = Math.min(1, (t - t0) / 600), e = 1 - (1 - k) ** 4; n.textContent = k === 1 ? final : fmt(f === 'pct1' ? from + (to - from) * e : Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
const fig = (key, v, f = 'money') => `<b class="fig" data-count="${esc(JSON.stringify([key, v, f]))}">${{ money, num, pct1: x => pct(x, 1) }[f](v)}</b>`;

/* ---------- toasts and dialogs ---------- */
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.innerHTML = ic('check'); t.append(msg);
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 200); }, 3400);
}
function ask({ title, text, ok, cancel = 'Cancel', danger }) {
  return new Promise(res => {
    confirmDlg.setAttribute('aria-labelledby', 'cf-t');
    confirmDlg.innerHTML = `<h2 id="cf-t">${esc(title)}</h2><p>${esc(text)}</p><div class="row-end"><button class="btn" data-v="">${cancel}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-v="1">${ok}</button></div>`;
    let v = false;
    confirmDlg.onclick = e => { const b = e.target.closest('button'); if (b) { v = !!b.dataset.v; confirmDlg.close(); } };
    confirmDlg.onclose = () => res(v);
    confirmDlg.showModal();
  });
}
let guardClose = null; // returns true while a form has unsaved edits
async function closeDrawer() {
  if (confirmDlg.open) return;
  closePop();
  if (guardClose && guardClose() && !(await ask({ title: 'Discard changes?', text: 'What you entered in this form will be lost.', ok: 'Discard', cancel: 'Keep editing', danger: true }))) return;
  guardClose = null; drawer.close();
}
// closedby="none" in the markup stops the browser closing the form on Esc by itself
drawer.addEventListener('keydown', e => { if (e.key !== 'Escape') return; e.preventDefault(); popAnchor ? closePop(true) : closeDrawer(); });
drawer.addEventListener('cancel', e => { if (e.target === drawer) { e.preventDefault(); closeDrawer(); } });
drawer.addEventListener('pointerdown', e => { if (e.target === drawer) closeDrawer(); });
drawer.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeDrawer(); });
addEventListener('beforeunload', e => { if (guardClose && guardClose()) e.preventDefault(); });

/* ---------- form drawer ---------- */
const field = (id, label, control, hint = '') => `<div class="fld" data-f="${id}"><label class="lbl" for="${id}">${label}</label>${control}${hint ? `<p class="hint">${hint}</p>` : ''}<p class="err" id="${id}-e"></p></div>`;
const textInput = (id, v, extra = '') => `<input class="input" id="${id}" aria-describedby="${id}-e" value="${esc(v)}" ${extra}>`;
// button that looks like a field and opens our own dropdown; value lives in data-value
const selectInput = (id, items, v, ph) => { const i = items.find(x => x.id === v); return `<button type="button" class="input select" id="${id}" data-value="${esc(v)}" aria-haspopup="listbox" aria-expanded="false" aria-describedby="${id}-e">${i ? `${i.pre || ''}<span>${esc(i.name)}</span>` : `<span class="ph">${ph}</span>`}${ic('down')}</button>`; };
function wireSelect(form, id, items) {
  const b = $('#' + id, form);
  b.onclick = () => pickPop(b, { items, value: [b.dataset.value], onPick: v => { const i = items.find(x => x.id === v); b.dataset.value = v; b.innerHTML = `${i.pre || ''}<span>${esc(i.name)}</span>${ic('down')}`; b.dispatchEvent(new Event('input', { bubbles: true })); } });
}
function formDrawer({ title, submit, body, wire, read, check, onSave }) {
  drawer.setAttribute('aria-labelledby', 'dr-t');
  drawer.innerHTML = `<header><h2 id="dr-t">${title}</h2><button class="btn icon ghost" data-close aria-label="Close">${ic('x')}</button></header>
    <form novalidate class="dr-form"><div class="dr-body">${body}</div><footer><span class="dirty" hidden>Unsaved changes</span><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">${submit}</button></footer></form>`;
  const form = $('form', drawer), was = JSON.stringify(read(form)), dirty = () => JSON.stringify(read(form)) !== was, touched = new Set();
  const paint = () => {
    const e = check(read(form));
    for (const n in e) { const m = touched.has(n) ? e[n] : ''; $(`#${n}-e`, form).textContent = m; $(`[data-f="${n}"]`, form).classList.toggle('bad', !!m); $('#' + n, form)?.setAttribute('aria-invalid', !!m); }
    $('.dirty', form).hidden = !dirty();
    return e;
  };
  wire && wire(form);
  form.addEventListener('focusout', e => { const n = e.target.closest('[data-f]')?.dataset.f; if (n && dirty() && !(e.relatedTarget && pop.contains(e.relatedTarget)) && !e.target.closest('.picks,.select')) { touched.add(n); paint(); } });
  form.addEventListener('input', e => { const f = e.target.closest('[data-f]'); if (f && e.target.matches('.select,[type=checkbox]')) touched.add(f.dataset.f); paint(); });
  form.onsubmit = e => {
    e.preventDefault();
    const er = check(read(form)); Object.keys(er).forEach(n => touched.add(n)); paint();
    const bad = Object.keys(er).find(n => er[n]);
    if (bad) return void $(`[data-f="${bad}"] :is(input,button)`, form).focus();
    guardClose = null; drawer.close(); onSave(read(form));
  };
  drawer.onclose = null; guardClose = dirty;
  drawer.showModal(); $('input', form).focus();
}
