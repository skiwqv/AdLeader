'use strict';
// One list screen for transactions, campaigns and clients:
// search, filters in the URL, totals, sorting, column resize / hide / reorder, paging.
const qSet = (q, k) => { const v = q.get(k); return v ? new Set(v.split(',')) : null; };
let list = null; // current list screen config

const colCfg = c => {
  const def = Object.entries(c.cols).map(([k, x]) => ({ k, on: !x.off })), v = store.get('cols.' + c.sec, null);
  return Array.isArray(v) && v.length === def.length && v.every(x => c.cols[x.k]) ? v : def;
};

function listPage(c) {
  list = c;
  const { q } = parse();
  page({
    sec: c.sec, title: c.title, actions: c.actions, fit: true,
    body: `<div class="bar"><div class="field-ic search">${ic('search')}<input id="q" class="input" type="search" placeholder="${c.placeholder}" aria-label="${c.placeholder}" value="${esc(q.get('q') || '')}"><kbd>/</kbd></div><div id="fbar"></div><button class="btn" id="cols" aria-haspopup="dialog" aria-expanded="false">${ic('cols')}Columns</button></div><section class="panel list-panel" id="res"></section>`,
  });
  let timer;
  $('#q').oninput = e => { clearTimeout(timer); const v = e.target.value; timer = setTimeout(() => { if (list === c && $('#res')) setF({ q: v }); }, 250); };
  $('#cols').onclick = e => colsPop(e.currentTarget);
  drawList();
}
const setF = (patch, focus) => { setQuery({ page: null, ...patch }); drawList(focus); };

function drawFilters(q) {
  const c = list, keys = c.filters.flatMap(f => f.keys || [f.k]);
  const chip = (f, val, n) => `<span class="chip ${val ? 'on' : ''}"><button id="f-${f.k}" aria-haspopup="dialog" aria-expanded="false">${val ? `<span class="sr">${f.label}: </span><span class="chip-v">${esc(val)}</span>` : f.label}${n > 1 ? `<em>${n}</em>` : ''}${val ? '' : ic('down')}</button>${val ? `<button data-clear="${f.k}" aria-label="Clear ${f.label} filter">${ic('x')}</button>` : ''}</span>`;
  const span = (a, b, fmt, join) => a && b ? join(a, b) : a ? `From ${fmt(a)}` : b ? `Up to ${fmt(b)}` : '';
  $('#fbar').innerHTML = c.filters.map(f => {
    if (f.kind === 'seg') return seg(f.label, f.opts.map(([v, n]) => f.count ? [v, n, f.count(v, q)] : [v, n]), q.get(f.k) || '');
    if (f.kind === 'toggle') return `<button class="chip-t" id="f-${f.k}" aria-pressed="${q.get(f.k) === '1'}">${f.icon ? ic(f.icon) : ''}${f.label}</button>`;
    if (f.kind === 'multi') { const s = qSet(q, f.k), it = s && f.items(q).filter(i => s.has(i.id)); return chip(f, it && (it.length > 1 ? f.label : it[0]?.name), it?.length); }
    const a = q.get(f.keys[0]), b = q.get(f.keys[1]);
    return chip(f, f.kind === 'dates' ? span(a, b, day, dayRange) : span(a, b, v => symbol() + num(+v), (x, y) => `${symbol()}${num(+x)} – ${num(+y)}`));
  }).join('') + (keys.some(k => q.get(k)) || q.get('q') ? '<button class="btn ghost" id="reset">Clear all</button>' : '');
  const byK = k => c.filters.find(f => f.k === k);
  $$('#fbar .seg').forEach(s => { const f = c.filters.find(x => x.label === s.dataset.seg); $$('button', s).forEach(b => b.onclick = () => setF({ [f.k]: b.dataset.v }, `[data-seg="${f.label}"] [data-v="${b.dataset.v}"]`)); });
  $$('#fbar [data-clear]').forEach(b => b.onclick = () => { const f = byK(b.dataset.clear); setF(Object.fromEntries((f.keys || [f.k]).map(k => [k, null])), '#f-' + f.k); });
  for (const f of c.filters) {
    const b = $('#f-' + f.k); if (!b) continue;
    if (f.kind === 'toggle') b.onclick = () => setF({ [f.k]: q.get(f.k) === '1' ? null : '1' }, '#f-' + f.k);
    if (f.kind === 'multi') b.onclick = () => pickPop(b, { multi: true, items: f.items(parse().q), value: [...(qSet(parse().q, f.k) || [])], onPick: v => setF({ [f.k]: v.join(','), ...(f.resets ? { [f.resets]: null } : {}) }) });
    if (f.kind === 'range') b.onclick = () => rangePop(b, { min: q.get(f.keys[0]), max: q.get(f.keys[1]), prefix: symbol(), onApply: (x, y) => setF({ [f.keys[0]]: x, [f.keys[1]]: y }, '#f-' + f.k) });
    if (f.kind === 'dates') b.onclick = () => calPop(b, { from: q.get(f.keys[0]), to: q.get(f.keys[1]), max: f.max, clearable: true, onApply: (x, y) => setF({ [f.keys[0]]: x, [f.keys[1]]: y }, '#f-' + f.k) });
  }
  if ($('#reset')) $('#reset').onclick = resetList;
}
function resetList() {
  $('#q').value = '';
  setF(Object.fromEntries(['q', ...list.filters.flatMap(f => f.keys || [f.k])].map(k => [k, null])), '#q');
}

const sortKey = q => list.cols[q.get('sort')] ? q.get('sort') : list.sort[0];
const sortDir = q => ['asc', 'desc'].includes(q.get('order')) ? q.get('order') : list.sort[1];
function sorted(rows, q) {
  const g = list.cols[sortKey(q)].get, m = sortDir(q) === 'asc' ? 1 : -1;
  return rows.map(r => [g(r), r]).sort(([a, x], [b, y]) => a < b ? -m : a > b ? m : String(y.id).localeCompare(String(x.id), 'en', { numeric: true })).map(x => x[1]);
}

function drawList(focus) {
  const c = list, { q } = parse(), res = $('#res');
  drawFilters(q); moveThumbs(); reanchor();
  if (demo) return void (res.innerHTML = demo === 'error' ? errorState() : skeleton('table'));
  const rows = c.rows(q);
  if (!rows.length) {
    res.innerHTML = emptyState(`No ${c.unit[1]} match these filters`, 'Remove one of the filters or clear them all.', '<button class="btn primary" id="reset2">Clear filters</button>');
    return void ($('#reset2').onclick = resetList);
  }
  const sk = sortKey(q), dir = sortDir(q), size = [25, 50, 100].includes(+q.get('size')) ? +q.get('size') : 50;
  const pages = Math.ceil(rows.length / size), pg = Math.max(1, Math.min(pages, Math.floor(+q.get('page')) || 1));
  const part = sorted(rows, q).slice((pg - 1) * size, pg * size), ctx = c.ctx ? c.ctx(part) : null;
  const on = colCfg(c).filter(x => x.on && c.cols[x.k]).map(x => x.k), left = $('.tscroll', res)?.scrollLeft || 0;
  res.innerHTML = `<div class="totals">${c.totals(rows)}</div>
  <div class="tscroll" tabindex="-1"><table class="dt"><colgroup>${on.map(k => `<col data-c="${k}">`).join('')}<col data-c=""></colgroup><thead><tr>${on.map(k => {
    const x = c.cols[k], s = sk === k;
    return `<th data-k="${k}" class="${x.cls || ''}" aria-sort="${s ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><div class="th"><button class="th-s" data-sort="${k}"><span>${x.n}</span>${ic(s && dir === 'asc' ? 'aup' : 'adown')}</button><button class="th-m" id="m-${k}" data-menu="${k}" aria-label="${x.n} column options" aria-haspopup="listbox" aria-expanded="false">${ic('dots')}</button></div><span class="rz" data-rz="${k}" role="separator" aria-orientation="vertical" tabindex="0" aria-label="Resize ${x.n} column"></span></th>`;
  }).join('')}<th class="fill" aria-hidden="true"></th></tr></thead>
  <tbody>${part.map((r, i) => `<tr data-id="${r.id}" tabindex="${i ? -1 : 0}">${on.map(k => `<td class="${c.cols[k].cls || ''}">${c.cols[k].cell(r, ctx)}</td>`).join('')}<td class="fill"></td></tr>`).join('')}</tbody></table></div>
  <footer class="pager"><button class="psize" id="size" aria-haspopup="listbox" aria-expanded="false">${size} per page${ic('down')}</button><span class="grow"></span><span>${num((pg - 1) * size + 1)}–${num(Math.min(pg * size, rows.length))} of ${num(rows.length)}</span>
    <button class="btn icon" id="prev" aria-label="Previous page" ${pg === 1 ? 'disabled' : ''}>${ic('left')}</button><label class="pno"><span class="sr">Page</span><input id="pno" class="input" inputmode="numeric" value="${pg}"> of ${num(pages)}</label><button class="btn icon" id="next" aria-label="Next page" ${pg === pages ? 'disabled' : ''}>${ic('right')}</button></footer>`;
  fitCols(); countUp(res);
  $('.tscroll', res).scrollLeft = left;

  const sortBy = (k, o) => setF({ sort: k, order: o }, `[data-sort="${k}"]`);
  $$('[data-sort]', res).forEach(b => b.onclick = () => { const k = b.dataset.sort; sortBy(k, sk === k ? (dir === 'desc' ? 'asc' : 'desc') : c.cols[k].desc ? 'desc' : 'asc'); });
  $$('[data-menu]', res).forEach(b => b.onclick = () => {
    const k = b.dataset.menu;
    pickPop(b, {
      items: [{ id: 'asc', name: 'Sort ascending', pre: ic('aup') }, { id: 'desc', name: 'Sort descending', pre: ic('adown') }, { id: 'reset', name: 'Reset widths', pre: ic('reset') }, ...(on.length > 1 ? [{ id: 'hide', name: 'Hide column', pre: ic('hide') }] : [])],
      onPick: v => {
        if (v === 'reset') { store.set('w.' + c.sec, null); return fitCols(); }
        if (v !== 'hide') return sortBy(k, v);
        store.set('cols.' + c.sec, colCfg(c).map(x => x.k === k ? { ...x, on: false } : x)); drawList('#cols');
        toast(`${c.cols[k].n} hidden. Bring it back from Columns`);
      },
    });
  });
  $$('[data-rz]', res).forEach(wireResize);
  $('#size').onclick = e => pickPop(e.currentTarget, { items: [25, 50, 100].map(n => ({ id: String(n), name: `${n} per page` })), value: [String(size)], onPick: v => setF({ size: v }, '#size') });
  const toPage = (n, f) => { setQuery({ page: n > 1 ? n : null }); drawList(f); };
  $('#prev').onclick = () => toPage(pg - 1, '#prev');
  $('#next').onclick = () => toPage(pg + 1, '#next');
  $('#pno').onchange = e => toPage(Math.max(1, Math.min(pages, Math.floor(+e.target.value) || pg)), '#pno');
  const tb = $('tbody', res);
  tb.onclick = e => { const r = e.target.closest('tr'); if (r && !e.target.closest('a')) c.open(r.dataset.id); };
  tb.onkeydown = e => {
    const r = e.target.closest('tr'); if (!r) return;
    const n = e.key === 'ArrowDown' ? r.nextElementSibling : e.key === 'ArrowUp' ? r.previousElementSibling : null;
    if (n) { r.tabIndex = -1; n.tabIndex = 0; n.focus(); }
    if (n || e.key === 'Enter') e.preventDefault();
    if (e.key === 'Enter') c.open(r.dataset.id);
  };
  if (focus) { const el = $(focus); el && !el.disabled && el.focus({ preventScroll: true }); }
}

/* widths: until the user drags, columns stretch to fill the table; after that their sizes are kept */
function fitCols() {
  const t = $('.dt'); if (!t || !list) return;
  const saved = store.get('w.' + list.sec, null), avail = t.parentElement.clientWidth, cols = $$('col', t);
  const base = cols.slice(0, -1).map(x => saved?.[x.dataset.c] || (innerWidth < 1000 && list.cols[x.dataset.c].wn) || list.cols[x.dataset.c].w);
  const sum = base.reduce((a, b) => a + b, 0), k = saved ? 1 : Math.max(1, avail / sum), w = base.map(v => Math.floor(v * k)), total = w.reduce((a, b) => a + b, 0);
  w.forEach((v, i) => { cols[i].style.width = v + 'px'; });
  cols[cols.length - 1].style.width = Math.max(0, avail - total) + 'px';
  t.style.width = Math.max(avail, total) + 'px';
}
function wireResize(h) {
  const k = h.dataset.rz, sec = list.sec;
  const snap = () => ({ ...store.get('w.' + sec, {}), ...Object.fromEntries($$('.dt col').slice(0, -1).map(x => [x.dataset.c, parseInt(x.style.width)])) });
  const put = (w, v) => { w[k] = Math.max(72, Math.min(700, Math.round(v))); store.set('w.' + sec, w); fitCols(); };
  h.onpointerdown = e => {
    e.preventDefault(); h.setPointerCapture(e.pointerId);
    const w = snap(), x0 = e.clientX, w0 = w[k];
    document.documentElement.classList.add('resizing'); h.classList.add('on');
    h.onpointermove = m => put(w, w0 + m.clientX - x0);
    h.onpointerup = h.onpointercancel = () => { h.onpointermove = null; document.documentElement.classList.remove('resizing'); h.classList.remove('on'); };
  };
  h.ondblclick = () => { const w = snap(); put(w, list.cols[k].w); };
  h.onkeydown = e => { const d = { ArrowLeft: -16, ArrowRight: 16 }[e.key]; if (d) { e.preventDefault(); const w = snap(); put(w, w[k] + d); } };
}

function colsPop(anchor) {
  const c = list;
  openPop(anchor, '<div class="cols"></div>', {
    cls: 'pick',
    setup(el) {
      let drag = null;
      const save = (v, fc) => { store.set('cols.' + c.sec, v); drawList(); draw(); fc && ($(fc, el) || $('input', el)).focus(); placePop(); };
      const move = (i, j, fc) => { const v = [...colCfg(c)]; if (j < 0 || j >= v.length) return; v.splice(j, 0, v.splice(i, 1)[0]); save(v, fc); };
      const draw = () => {
        const v = colCfg(c), on = v.filter(x => x.on).length;
        $('.cols', el).innerHTML = v.map((x, i) => `<div class="col-row" draggable="true" data-i="${i}">${ic('grip')}<label><input type="checkbox" role="switch" class="switch" data-k="${x.k}" ${x.on ? 'checked' : ''} ${x.on && on === 1 ? 'disabled' : ''}><span>${c.cols[x.k].n}</span></label><button class="btn icon ghost" data-up="${x.k}" aria-label="Move ${c.cols[x.k].n} left" ${i ? '' : 'disabled'}>${ic('aup')}</button><button class="btn icon ghost" data-dn="${x.k}" aria-label="Move ${c.cols[x.k].n} right" ${i < v.length - 1 ? '' : 'disabled'}>${ic('adown')}</button></div>`).join('') + `<div class="pop-foot"><button class="btn ghost small" id="cols-reset">${ic('reset')}Reset columns</button></div>`;
        $$('input', el).forEach(b => b.onchange = () => save(colCfg(c).map(x => x.k === b.dataset.k ? { ...x, on: b.checked } : x), `[data-k="${b.dataset.k}"]`));
        $$('.col-row', el).forEach(r => {
          const i = +r.dataset.i;
          $('[data-up]', r).onclick = e => move(i, i - 1, `[data-up="${e.currentTarget.dataset.up}"]:not(:disabled)`);
          $('[data-dn]', r).onclick = e => move(i, i + 1, `[data-dn="${e.currentTarget.dataset.dn}"]:not(:disabled)`);
          r.ondragstart = () => { drag = i; r.classList.add('drag'); }; r.ondragend = () => r.classList.remove('drag');
          r.ondragover = e => e.preventDefault(); r.ondrop = e => { e.preventDefault(); if (drag !== null && drag !== i) move(drag, i); };
        });
        $('#cols-reset', el).onclick = () => { store.set('w.' + c.sec, null); store.set('cols.' + c.sec, null); drawList(); draw(); };
      };
      draw();
    },
  });
}
