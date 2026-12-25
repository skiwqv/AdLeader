'use strict';
/* ---------- session, theme, routing helpers ---------- */
let user = store.get('user', null);
let wanted = null;   // where the visitor was heading before sign-in
let demo = null;     // 'loading' | 'error': preview of screen states
const isAdmin = () => user && user.role === 'admin';

const themePref = () => { try { return localStorage.getItem('adl.theme') || 'system'; } catch { return 'system'; } };
const darkMq = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => document.documentElement.dataset.theme === 'dark';
function applyTheme(pref) {
  if (pref) try { localStorage.setItem('adl.theme', pref); } catch {}
  const p = pref || themePref();
  const set = () => { document.documentElement.dataset.theme = p === 'dark' || (p === 'system' && darkMq.matches) ? 'dark' : 'light'; const b = $('#theme-btn'); if (b) b.innerHTML = themeInner(); };
  document.startViewTransition && motionOk() ? document.startViewTransition(set) : set();
}
darkMq.addEventListener('change', () => themePref() === 'system' && applyTheme());

function parse() {
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}
function setQuery(patch, push) {
  const { parts, q } = parse();
  for (const [k, v] of Object.entries(patch)) v === null || v === '' || v === undefined ? q.delete(k) : q.set(k, v);
  const s = q.toString().replace(/%2C/g, ','), h = '#/' + parts.join('/') + (s ? '?' + s : '');
  push ? history.pushState(null, '', h) : history.replaceState(null, '', h);
}
const go = h => { if (location.hash === h) render(); else location.hash = h; };
async function copyLink() {
  try { await navigator.clipboard.writeText(location.href); toast('Link with filters copied'); }
  catch { toast('The browser blocked the clipboard. Copy the address bar instead'); }
}

/* ---------- shared pieces ---------- */
const NAV = [['dashboard', 'dash', 'Dashboard'], ['transactions', 'tx', 'Transactions'], ['campaigns', 'camp', 'Campaigns'], ['clients', 'client', 'Clients'], ['settings', 'set', 'Settings']];
const themeInner = () => `${ic(isDark() ? 'sun' : 'moon')}<span>${isDark() ? 'Light theme' : 'Dark theme'}</span>`;
const logo = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#58c7d8"/><path d="M14 10h-4M14 16H7M14 22h-3" stroke="#222f40" stroke-width="3.600" stroke-linecap="round"/><path d="M18.500 10H25M18.500 16h3.500M18.500 22h5" stroke="#fff" stroke-width="3.600" stroke-linecap="round"/></svg>`;
const dot = c => `<i class="dot" style="background:var(--${c})"></i>`;
const channelTag = c => `<span class="pill" style="--c:var(--ch-${c})">${CHANNELS[c]}</span>`;
const channelsText = a => `<span class="tags">${a.map(channelTag).join('')}</span>`;
const statusTag = s => `<span class="st st-${s}"><i></i>${STATUSES[s]}</span>`;
const typeTag = t => `<span class="tag">${dot({ spend: 'spend', revenue: 'rev', refund: 'refund' }[t])}${TYPES[t]}</span>`;
const HUES = [222, 16, 172, 322, 44, 262, 140, 200];
const avatar = (name, big = '') => `<i class="av ${big}" style="--h:${HUES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length]}" aria-hidden="true">${esc(name[0] || '')}</i>`;

const channelItems = Object.entries(CHANNELS).map(([id, name]) => ({ id, name, pre: dot('ch-' + id) }));
const statusItems = Object.entries(STATUSES).map(([id, name]) => ({ id, name, pre: `<span class="st st-${id}"><i></i></span>` }));
const clientItems = () => [...DB.clients].sort((a, b) => a.name.localeCompare(b.name)).map(c => ({ id: c.id, name: c.name, sub: c.industry, pre: avatar(c.name) }));
const plain = a => a.map(n => ({ id: n, name: n }));
const INDUSTRIES = [...new Set(DB.clients.map(c => c.industry))].sort(), COUNTRIES = [...new Set(DB.clients.map(c => c.country))].sort();

const moneyTip = (title, l, r, roi = true) => tip(title, [['var(--rev)', 'Revenue', money(r)], ['var(--spend)', 'Spend', money(l)], ['', 'Net', money(r - l)], ...(roi && l ? [['', 'ROI', pct((r - l) / l, 1)]] : [])]);
// spend to the left of the axis, revenue to the right, shared scale
function spine(l, r, max, t = '') {
  const w = v => (max ? Math.max(v > 0 ? 1 : 0, v / max * 100) : 0).toFixed(1) + '%';
  return `<span class="spine"${t}><span><i class="l" style="width:${w(l)}"></i></span><span><i class="r" style="width:${w(r)}"></i></span></span>`;
}
// one full-width bar split between spend, refunds and revenue
function split(parts) {
  const sum = parts.reduce((a, p) => a + p[2], 0) || 1;
  return `<div class="split">${parts.filter(p => p[2] > 0).map(([c, n, v]) => `<i style="flex-grow:${(v / sum).toFixed(4)};background:var(--${c})"${tip(n, [[`var(--${c})`, 'Amount', money(v)], ['', 'Share of turnover', pct(v / sum, 1)]])}></i>`).join('')}</div>`;
}
const delta = (cur, prev, { pp, neutral } = {}) => {
  if (prev === null || cur === null || (!pp && !prev)) return '<span class="delta">Nothing to compare</span>';
  const r = Math.round((pp ? (cur - prev) * 100 : (cur - prev) / prev * 100) * 10) / 10;
  return `<span class="delta ${neutral || !r ? '' : r > 0 ? 'good' : 'bad'}">${r ? ic(r > 0 ? 'aup' : 'adown') : ''}${num(Math.abs(r))}${pp ? ' pts' : '%'}</span>`;
};
const total = (label, html, c = '') => `<div><span>${c ? dot(c) : ''}${label}</span>${html}</div>`;

const skeleton = kind => `<div class="skel" aria-busy="true" aria-label="Loading">${kind === 'table' ? '<b style="height:44px;width:60%"></b>' + '<b class="r"></b>'.repeat(12) : '<b style="height:180px"></b><b style="height:340px"></b>'}</div>`;
const errorState = () => `<div class="state" role="alert"><div class="state-i bad">${ic('warn')}</div><h2>Couldn’t load the data</h2><p>The server took too long to respond. Your filters are still here.</p><button class="btn primary" data-retry>Try again</button></div>`;
const emptyState = (h, p, btn = '') => `<div class="state"><div class="state-i">${ic('search')}</div><h2>${h}</h2><p>${p}</p>${btn}</div>`;

/* ---------- aggregates ---------- */
let agg = null;
function aggregates() {
  if (agg) return agg;
  agg = { spent: {}, client: {} };
  for (const t of DB.txs) {
    const r = agg.client[t.clientId] ??= { l: 0, r: 0 };
    if (t.type === 'spend') { r.l += t.amount; agg.spent[t.campaignId] = (agg.spent[t.campaignId] || 0) + t.amount; } else r.r += t.type === 'revenue' ? t.amount : -t.amount;
  }
  return agg;
}
const spentOf = id => aggregates().spent[id] || 0;
const flow = id => aggregates().client[id] || { l: 0, r: 0 };
const pace = k => { const part = spentOf(k.id) / k.budget, time = Math.max(0, Math.min(1, diffDays(k.start, TODAY) / diffDays(k.start, k.end))); return { part, time, over: part > 1, fast: k.status === 'active' && part > time + .08 }; };
const activeOf = id => DB.campaigns.filter(k => k.clientId === id && k.status === 'active').length;

/* ---------- sign in ---------- */
function renderLogin() {
  const byDay = {};
  for (const t of DB.txs) if (t.date > addDays(TODAY, -30)) (byDay[t.date] ??= { l: 0, r: 0 })[t.type === 'revenue' ? 'r' : 'l'] += t.amount;
  const days = Object.entries(byDay), max = Math.max(...days.flatMap(([, d]) => [d.l, d.r]));
  root.innerHTML = `<div class="login">
    <section class="login-art navy" aria-hidden="true"><div class="login-cap"><span>Spent</span><span>Earned</span></div><div class="login-bars">${days.map(([, v], i) => `<div style="--i:${i}">${spine(v.l, v.r, max)}</div>`).join('')}</div><p>Sample agency data, last 30 days</p></section>
    <main class="login-form"><div class="login-in">
      <div class="brand">${logo}AdLedger</div>
      <h1>Every campaign, down to the last dollar</h1>
      <div class="demo"><button data-demo="admin"><i>${ic('edit')}</i><span>Continue as Admin<small>View and edit everything</small></span>${ic('right')}</button>
        <button data-demo="viewer"><i>${ic('eye')}</i><span>Continue as Viewer<small>Read-only access</small></span>${ic('right')}</button></div>
      <p class="or"><span>or sign in with email</span></p>
      <form novalidate><div class="fld"><label class="lbl" for="email">Email</label><input class="input" id="email" type="email" placeholder="you@company.com" autocomplete="username"></div>
        <div class="fld"><label class="lbl" for="pass">Password</label><div class="pw"><input class="input" id="pass" type="password" autocomplete="current-password"><button type="button" id="peek" class="btn icon ghost" aria-label="Show password" aria-pressed="false">${ic('eye')}</button></div></div>
        <p class="err" role="alert"></p><button class="btn primary big">Sign in</button></form>
    </div></main></div>`;
  document.title = 'Sign in to AdLedger';
  $$('[data-demo]').forEach(b => b.onclick = () => { user = { role: b.dataset.demo, email: b.dataset.demo + '@adledger.demo' }; store.set('user', user); const t = wanted || '#/dashboard'; wanted = null; go(t); });
  $('#peek').onclick = e => { const p = $('#pass'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; e.currentTarget.innerHTML = ic(on ? 'hide' : 'eye'); e.currentTarget.setAttribute('aria-pressed', on); };
  $('form').onsubmit = e => {
    e.preventDefault();
    $('.err').textContent = !/^\S+@\S+\.\S+$/.test($('#email').value.trim()) ? 'Enter an email like name@company.com' : !$('#pass').value ? 'Enter your password' : 'No account with these details. Only the two demo accounts work in this prototype';
  };
}

/* ---------- app shell: stays mounted between pages ---------- */
const setRail = on => { document.documentElement.classList.toggle('rail', on); const b = $('#rail'), n = on ? 'Expand sidebar' : 'Collapse sidebar'; if (b) { b.setAttribute('aria-expanded', !on); b.setAttribute('aria-label', n); b.dataset.tip = JSON.stringify([n + ', Ctrl B', []]); } };
function toggleRail() { const on = !document.documentElement.classList.contains('rail'); store.set('rail', on); hideTip(); setRail(on); }
setRail(store.get('rail', innerWidth < 1120));
// sidebar width: drag the edge; dragging it far left collapses, dragging back out expands
const SIDE = [200, 360, 236];
const setSide = w => { w = Math.max(SIDE[0], Math.min(SIDE[1], Math.round(w))); document.documentElement.style.setProperty('--side', w + 'px'); $('.edge-rz')?.setAttribute('aria-valuenow', w); return w; };
setSide(store.get('side', SIDE[2]));
function wireEdge() {
  const h = $('.edge-rz'), cls = document.documentElement.classList;
  const railTo = on => { if (cls.contains('rail') !== on) { setRail(on); store.set('rail', on); } };
  h.onpointerdown = e => {
    if (e.button) return;
    e.preventDefault(); h.setPointerCapture(e.pointerId); hideTip();
    cls.add('resizing');
    const was = store.get('side', SIDE[2]); // collapsing keeps the width it had before the drag
    h.onpointermove = m => { const small = m.clientX < 140; cls.toggle('sizing', !small && !cls.contains('rail')); railTo(small); store.set('side', setSide(small ? was : m.clientX)); };
    h.onpointerup = h.onpointercancel = () => { h.onpointermove = null; cls.remove('resizing', 'sizing'); };
  };
  h.ondblclick = () => { railTo(false); store.set('side', setSide(SIDE[2])); };
  h.onkeydown = e => { const d = { ArrowLeft: -16, ArrowRight: 16 }[e.key]; if (!d) return; e.preventDefault(); if (cls.contains('rail')) { if (d > 0) railTo(false); return; } const w = store.get('side', SIDE[2]); if (w + d < SIDE[0] && d < 0) railTo(true); else store.set('side', setSide(w + d)); };
}
function shell() {
  if ($('.app')) return;
  root.innerHTML = `<a class="skip" href="#main">Skip to content</a><div class="app">
    <aside class="side navy"><div class="side-top"><a class="brand" href="#/dashboard" aria-label="AdLedger, go to dashboard">${logo}<span>AdLedger</span></a></div>
      <button class="side-b side-search" id="open-palette" data-tip-rail${tip('Search, Ctrl K')}>${ic('search')}<span>Search</span><kbd>Ctrl K</kbd></button>
      <nav aria-label="Sections"><i class="nav-pill" aria-hidden="true"></i>${NAV.map(([h, i, n]) => `<a class="side-b" href="#/${h}" data-nav="${h}" aria-label="${n}" data-tip-rail${tip(n)}>${ic(i)}<span>${n}</span></a>`).join('')}</nav>
      <div class="side-foot"><button class="side-b" id="theme-btn" aria-label="Switch theme" data-tip-rail${tip('Switch theme')}>${themeInner()}</button>
        <button class="side-b me" id="logout" aria-label="Sign out" data-tip-rail${tip('Sign out')}>${avatar(isAdmin() ? 'Admin' : 'Viewer')}<span>${isAdmin() ? 'Admin' : 'Viewer'}<small>${isAdmin() ? 'Full access' : 'Read-only'}</small></span>${ic('out')}</button></div></aside>
    <div class="edge"><span class="edge-rz" role="separator" aria-orientation="vertical" aria-label="Sidebar width" aria-valuemin="${SIDE[0]}" aria-valuemax="${SIDE[1]}" tabindex="0"></span><button class="edge-b" id="rail"${tip('Collapse sidebar, Ctrl B')}>${ic('left')}</button></div>
    <main id="main" tabindex="-1"></main></div>`;
  $('.skip').onclick = e => { e.preventDefault(); $('#main').focus(); };
  $('#theme-btn').onclick = () => applyTheme(isDark() ? 'light' : 'dark');
  $('#logout').onclick = signOut;
  $('#open-palette').onclick = openPalette;
  $('#rail').onclick = toggleRail;
  wireEdge(); setSide(store.get('side', SIDE[2]));
  setRail(document.documentElement.classList.contains('rail'));
  new ResizeObserver(() => fitCols()).observe($('#main'));
}
const signOut = () => { user = null; store.set('user', null); root.innerHTML = ''; go('#/login'); };
let lastPath = '';
function page({ sec, title, actions = '', back = '', body, fit }) {
  shell();
  const m = $('#main'), path = parse().parts.join('/');
  m.className = fit ? 'fit' : '';
  m.innerHTML = `<header class="head"><div>${back}<h1>${title}</h1></div><div class="acts">${actions}</div></header>${body}`;
  if (path !== lastPath) { m.scrollTop = 0; m.classList.add('enter'); setTimeout(() => m.classList.remove('enter'), 900); }
  lastPath = path;
  $$('[data-nav]').forEach((a, i) => { const on = a.dataset.nav === sec; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on) $('.nav-pill').style.setProperty('--n', i); });
  document.title = title.replace(/<i.*?<\/i>|<[^>]+>/g, '').replace(/&amp;/g, '&') + ' – AdLedger';
  moveThumbs(); countUp(m);
}

/* ---------- dashboard ---------- */
function periodOf(q) {
  let from = q.get('from'), to = q.get('to'), preset = null;
  if (!from || !to) { preset = ['7', '30', '90'].includes(q.get('period')) ? q.get('period') : '30'; to = TODAY; from = addDays(TODAY, 1 - preset); }
  const len = diffDays(from, to) + 1;
  return { from, to, preset, pTo: addDays(from, -1), pFrom: addDays(from, -len) };
}
const between = (l, a, b) => l.filter(t => t.date >= a && t.date <= b);
const daySeries = (l, from, to) => {
  const days = [], ix = {};
  for (let d = from; d <= to; d = addDays(d, 1)) { ix[d] = days.length; days.push(d); }
  const spend = days.map(() => 0), rev = days.map(() => 0);
  for (const t of l) { const i = ix[t.date]; if (i === undefined) continue; if (t.type === 'spend') spend[i] += t.amount; else rev[i] += t.type === 'revenue' ? t.amount : -t.amount; }
  return { days, spend, rev: rev.map(v => Math.max(0, v)) };
};
let asTable = false;

function renderDashboard({ q }) {
  const p = periodOf(q);
  const head = body => {
    page({
      sec: 'dashboard', title: 'Dashboard', body,
      actions: `${seg('Period', [['7', '7 days'], ['30', '30 days'], ['90', '90 days']], p.preset)}<button class="btn" id="range" aria-haspopup="dialog" aria-expanded="false">${ic('cal')}${dayRange(p.from, p.to)}${ic('down')}</button>`,
    });
    $$('.head .seg button').forEach(b => b.onclick = () => { setQuery({ period: b.dataset.v, from: null, to: null }, true); render(); $(`.head .seg [data-v="${b.dataset.v}"]`).focus(); });
    $('#range').onclick = e => calPop(e.currentTarget, { from: p.from, to: p.to, max: TODAY, onApply: (from, to) => { setQuery({ from, to, period: null }, true); render(); $('#range').focus(); } });
  };
  if (demo) return head(demo === 'error' ? `<section class="panel">${errorState()}</section>` : skeleton());
  const cur = between(DB.txs, p.from, p.to), prev = between(DB.txs, p.pFrom, p.pTo);
  if (!cur.length) return head(`<section class="panel">${emptyState('No transactions in this period', 'Records start on Jan 30, 2026. Pick other dates.')}</section>`);
  const s = sums(cur), o = sums(prev), inc = s.revenue - s.refund, incP = o.revenue - o.refund;
  const act = d => DB.campaigns.filter(k => ['active', 'done'].includes(k.status) && k.start <= d && k.end >= d).length;
  const ch = Object.keys(CHANNELS).map(c => { const l = cur.filter(t => t.channel === c), x = sums(l); return [c, x.spend, x.revenue - x.refund]; });
  const chMax = Math.max(...ch.map(c => c[1])), per = {};
  for (const t of cur) { const r = per[t.clientId] ??= { l: 0, r: 0 }; if (t.type === 'spend') r.l += t.amount; else r.r += t.type === 'revenue' ? t.amount : -t.amount; }
  const top = Object.entries(per).sort((a, b) => b[1].l - a[1].l).slice(0, 5), topMax = Math.max(...top.flatMap(([, v]) => [v.l, v.r]));
  const ds = daySeries(cur, p.from, p.to);
  const range = `from=${p.from}&to=${p.to}`;
  const card = (i, n, f, d, href, cls = '') => `<a class="card ${cls}" style="--i:${i}" href="#/${href}"><h2>${n}</h2><i class="go">${ic('go')}</i><div class="card-v">${f}${d}</div></a>`;

  head(`<section class="cards" aria-label="Totals for the period">
      ${card(0, 'Revenue', fig('d-rev', inc), delta(inc, incP), `transactions?type=revenue&${range}`, 'lead')}
      ${card(1, 'Spend', fig('d-spend', s.spend), delta(s.spend, o.spend, { neutral: true }), `transactions?type=spend&${range}`)}
      ${card(2, 'ROI', fig('d-roi', s.roi, 'pct1'), delta(s.roi, o.roi, { pp: true }), 'clients?sort=roi&order=desc')}
      ${card(3, 'Active campaigns', fig('d-act', act(p.to), 'num'), delta(act(p.to), act(p.pTo)), 'campaigns?status=active')}</section>
    <p class="note">Compared with ${dayRange(p.pFrom, p.pTo)}. Revenue is after refunds.</p>
  <div class="two">
    <section class="panel navy"><div class="panel-h"><h2>Spend and revenue by day</h2><div class="legend"><span>${dot('spend')}Spend</span><span>${dot('rev')}Revenue</span></div>
      ${seg('View', [['chart', 'Chart'], ['table', 'Table']], asTable ? 'table' : 'chart')}</div><div id="line"></div></section>
    <section class="panel"><div class="panel-h"><h2>Spend by channel</h2></div><div class="columns">${ch.map(([c, v, r], i) => `<a href="#/transactions?type=spend&channel=${c}&${range}" style="--i:${i}"${tip(CHANNELS[c], [['var(--spend)', 'Spend', money(v)], ['', 'Share of spend', pct(v / s.spend, 1)], ['var(--rev)', 'Revenue', money(r)], ['', 'ROI', pct(v ? (r - v) / v : null, 1)]])}><div class="col-t"><b>${moneyK(v)}</b><i style="--h:${(v / chMax).toFixed(3)}"></i></div><span>${CHANNELS[c]}</span></a>`).join('')}</div></section>
  </div>
  <section class="panel"><div class="panel-h"><h2>Top 5 clients by spend</h2><a class="btn small" href="#/clients">All clients</a></div><div class="tops">${top.map(([id, v]) => `<a href="#/clients/${id}"${moneyTip(clientName[id], v.l, v.r)}>${avatar(clientName[id])}<span class="n">${esc(clientName[id])}</span><span class="v">${moneyK(v.l)}</span>${spine(v.l, Math.max(0, v.r), topMax)}<span class="v">${moneyK(v.r)}</span></a>`).join('')}</div></section>`);
  const line = () => {
    const h = document.createElement('div'); h.id = 'line'; $('#line').replaceWith(h);
    h.className = asTable ? 'mini-scroll' : 'chart';
    if (asTable) h.innerHTML = `<table class="simple"><thead><tr><th>Day</th><th class="num">Spend</th><th class="num">Revenue</th><th class="num">Net</th></tr></thead><tbody>${ds.days.map((d, i) => `<tr><td>${day(d, true)}</td><td class="num">${money(ds.spend[i])}</td><td class="num">${money(ds.rev[i])}</td><td class="num">${money(ds.rev[i] - ds.spend[i])}</td></tr>`).reverse().join('')}</tbody></table>`;
    else lineChart(h, { days: ds.days, gap: true, series: [{ name: 'Spend', values: ds.spend, color: 'var(--spend)' }, { name: 'Revenue', values: ds.rev, color: 'var(--rev)' }], label: 'Spend and revenue by day', fmtAxis: moneyK, fmtVal: money, fmtDay: day });
  };
  line();
  $$('[data-seg="View"] button').forEach(b => b.onclick = () => { asTable = b.dataset.v === 'table'; $$('[data-seg="View"] button').forEach(x => x.setAttribute('aria-pressed', x === b)); moveThumbs(); line(); });
}

/* ---------- transactions ---------- */
const amountCell = (t, max) => {
  const out = t.type !== 'revenue', w = Math.max(3, t.amount / max * 100).toFixed(1) + '%', k = campaignById(t.campaignId), c = { spend: 'spend', revenue: 'rev', refund: 'refund' }[t.type];
  const bar = `<i style="width:${w};background:var(--${c})"></i>`;
  return `<div class="ac-w"><div class="ac ac-${t.type}"${tip(TYPES[t.type], [[`var(--${c})`, 'Amount', money2(t.amount)], ['', 'Channel', CHANNELS[t.channel]], ...(k ? [['', 'Share of campaign budget', pct(t.amount / k.budget, 2)]] : [])])}><span class="a">${out ? '−' + money2(t.amount) : ''}</span><span class="bl">${out ? bar : ''}</span><span class="br">${out ? '' : bar}</span><span class="a">${out ? '' : '+' + money2(t.amount)}</span></div></div>`;
};
const campName = id => campaignById(id)?.name || 'Deleted';
function txRows(q) {
  const g = k => q.get(k), cl = qSet(q, 'client'), ca = qSet(q, 'campaign'), ch = qSet(q, 'channel'), type = g('type'), min = g('min'), max = g('max'), from = g('from'), to = g('to'), r = RATES[currency];
  const s = (g('q') || '').trim().toLowerCase(), hit = s && new Set(DB.campaigns.filter(k => (k.name + ' ' + clientName[k.clientId]).toLowerCase().includes(s)).map(k => k.id));
  return DB.txs.filter(t => (!cl || cl.has(t.clientId)) && (!ca || ca.has(t.campaignId)) && (!ch || ch.has(t.channel)) && (!type || t.type === type) && (!min || t.amount * r >= +min) && (!max || t.amount * r <= +max) && (!from || t.date >= from) && (!to || t.date <= to) && (!s || hit.has(t.campaignId) || t.note.toLowerCase().includes(s) || String(t.id).includes(s)));
}
const TX = {
  sec: 'transactions', title: 'Transactions', placeholder: 'Search transactions', unit: ['transaction', 'transactions'], sort: ['date', 'desc'],
  filters: [
    { k: 'type', kind: 'seg', label: 'Type', opts: [['', 'All'], ...Object.entries(TYPES)] },
    { k: 'client', kind: 'multi', label: 'Client', items: clientItems, resets: 'campaign' },
    { k: 'campaign', kind: 'multi', label: 'Campaign', items: q => { const c = qSet(q, 'client'); return DB.campaigns.filter(k => k.status !== 'draft' && (!c || c.has(k.clientId))).map(k => ({ id: k.id, name: k.name, sub: clientName[k.clientId] })); } },
    { k: 'channel', kind: 'multi', label: 'Channel', items: () => channelItems },
    { k: 'sum', kind: 'range', label: 'Amount', keys: ['min', 'max'] },
    { k: 'date', kind: 'dates', label: 'Dates', keys: ['from', 'to'], max: TODAY },
  ],
  cols: {
    date: { n: 'Date', w: 130, wn: 112, desc: 1, get: t => t.date, cell: t => day(t.date, true) },
    id: { n: 'Number', w: 100, off: 1, desc: 1, get: t => t.id, cell: t => t.id },
    client: { n: 'Client', w: 185, wn: 152, get: t => clientName[t.clientId], cell: t => `<span class="who">${avatar(clientName[t.clientId])}<b>${esc(clientName[t.clientId])}</b></span>` },
    campaign: { n: 'Campaign', w: 180, wn: 142, get: t => campName(t.campaignId), cell: t => esc(campName(t.campaignId)) },
    channel: { n: 'Channel', w: 125, wn: 100, get: t => t.channel, cell: t => channelTag(t.channel) },
    type: { n: 'Type', w: 105, wn: 92, get: t => t.type, cell: t => typeTag(t.type) },
    amount: { n: 'Amount', w: 285, wn: 112, cls: 'mid', desc: 1, get: t => t.amount, cell: amountCell },
    note: { n: 'Note', w: 160, cls: 'dim', get: t => t.note, cell: t => esc(t.note) },
  },
  rows: txRows, ctx: p => Math.max(...p.map(t => t.amount)), open: id => openTx(+id),
  totals(l) {
    const s = sums(l);
    return total('Found', fig('t-n', s.count, 'num')) + total('Spend', fig('t-s', s.spend), 'spend') + total('Refunds', fig('t-f', s.refund), 'refund') + total('Revenue', fig('t-r', s.revenue), 'rev') + total('Net', fig('t-b', s.net)) + split([['spend', 'Spend', s.spend], ['refund', 'Refunds', s.refund], ['rev', 'Revenue', s.revenue]]);
  },
};
function renderTransactions() {
  listPage({ ...TX, actions: `<button class="btn ghost" id="copy">${ic('link')}<span>Copy link</span></button><button class="btn" id="csv">${ic('dl')}<span>Download CSV</span></button>` });
  $('#copy').onclick = copyLink;
  $('#csv').onclick = () => {
    const { q } = parse(), l = sorted(txRows(q), q), cell = v => `"${String(v).replace(/"/g, '""')}"`;
    const csv = '\ufeff' + [['Number', 'Date', 'Client', 'Campaign', 'Channel', 'Type', 'Amount, USD', 'Note'], ...l.map(t => [t.id, t.date, clientName[t.clientId], campName(t.campaignId), CHANNELS[t.channel], TYPES[t.type], t.amount, t.note])].map(r => r.map(cell).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `adledger-transactions-${TODAY}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast(`Downloaded ${count(l.length, 'row')}`);
  };
}
function openTx(id) {
  const t = DB.txs.find(x => x.id === id), k = campaignById(t.campaignId);
  guardClose = null;
  drawer.setAttribute('aria-labelledby', 'dr-t');
  drawer.innerHTML = `<header><h2 id="dr-t">Transaction ${t.id}</h2><button class="btn icon ghost" data-close aria-label="Close">${ic('x')}</button></header><div class="dr-body">
    <p class="fig dr-sum">${t.type === 'revenue' ? '+' : '−'}${money2(t.amount)}</p>
    <dl class="dl"><dt>Type</dt><dd>${typeTag(t.type)}</dd><dt>Date</dt><dd>${day(t.date, true)}</dd><dt>Client</dt><dd><a href="#/clients/${t.clientId}">${esc(clientName[t.clientId])}</a></dd><dt>Campaign</dt><dd>${k ? `<a href="#/campaigns/${k.id}">${esc(k.name)}</a>` : 'Deleted'}</dd><dt>Channel</dt><dd>${channelTag(t.channel)}</dd><dt>Note</dt><dd>${esc(t.note)}</dd></dl>
    <div class="stack-b"><a class="btn" href="#/transactions?client=${t.clientId}">All transactions of this client</a>${k ? `<a class="btn" href="#/transactions?campaign=${k.id}">All transactions of this campaign</a>` : ''}</div></div>`;
  drawer.onclose = () => $(`tr[data-id="${id}"]`)?.focus();
  drawer.showModal();
}

/* ---------- campaigns ---------- */
function budgetBar(k, big = '') {
  const sp = spentOf(k.id), p = pace(k), left = k.budget - sp, word = p.over ? 'Over budget' : p.fast ? 'Fast pace' : '';
  const t = tip(k.name, [['var(--spend)', 'Spent', `${money(sp)}, ${pct(p.part)}`], ['', left < 0 ? 'Over by' : 'Left', money(Math.abs(left))], ['', 'Budget', money(k.budget)], ...(k.status === 'active' ? [['var(--ink)', 'Time passed', pct(p.time)]] : [])]);
  return `<div class="bud ${big}"${t}><div class="bud-t"><span><b>${money(sp)}</b> of ${money(k.budget)}</span>${word ? `<span class="warn">${ic('warn')}${word}</span>` : `<span class="dim">${pct(p.part)}</span>`}</div><div class="bud-b ${word ? 'hot' : ''}">${sp ? `<i style="width:${Math.min(100, p.part * 100).toFixed(1)}%"></i>` : ''}${k.status === 'active' ? `<u style="left:${(p.time * 100).toFixed(1)}%"></u>` : ''}</div></div>`;
}
const campBase = q => {
  const cl = qSet(q, 'client'), ch = qSet(q, 'channel'), g = k => q.get(k), s = (g('q') || '').trim().toLowerCase(), r = RATES[currency];
  return DB.campaigns.filter(k => (!cl || cl.has(k.clientId)) && (!ch || k.channels.some(c => ch.has(c))) && (!g('min') || k.budget * r >= +g('min')) && (!g('max') || k.budget * r <= +g('max')) && (!g('from') || k.end >= g('from')) && (!g('to') || k.start <= g('to')) && (g('risk') !== '1' || pace(k).over || pace(k).fast) && (!s || (k.name + ' ' + clientName[k.clientId]).toLowerCase().includes(s)));
};
const CAMP = {
  sec: 'campaigns', title: 'Campaigns', placeholder: 'Search campaigns', unit: ['campaign', 'campaigns'], sort: ['status', 'asc'],
  filters: [
    { k: 'status', kind: 'seg', label: 'Status', opts: [['', 'All'], ...Object.entries(STATUSES)], count: (v, q) => campBase(q).filter(k => !v || k.status === v).length },
    { k: 'client', kind: 'multi', label: 'Client', items: clientItems },
    { k: 'channel', kind: 'multi', label: 'Channel', items: () => channelItems },
    { k: 'sum', kind: 'range', label: 'Budget', keys: ['min', 'max'] },
    { k: 'date', kind: 'dates', label: 'Running in', keys: ['from', 'to'] },
    { k: 'risk', kind: 'toggle', label: 'Budget issues', icon: 'warn' },
  ],
  cols: {
    name: { n: 'Campaign', w: 185, get: k => k.name, cell: k => `<a class="main-a" tabindex="-1" href="#/campaigns/${k.id}">${esc(k.name)}</a>` },
    client: { n: 'Client', w: 170, get: k => clientName[k.clientId], cell: k => `<span class="who">${avatar(clientName[k.clientId])}<span>${esc(clientName[k.clientId])}</span></span>` },
    status: { n: 'Status', w: 125, get: k => k.status, cell: k => statusTag(k.status) },
    channels: { n: 'Channels', w: 175, get: k => k.channels.join(), cell: k => channelsText(k.channels) },
    dates: { n: 'Dates', w: 210, desc: 1, get: k => k.start, cell: k => dayRange(k.start, k.end) },
    budget: { n: 'Budget', w: 280, desc: 1, get: k => k.budget, cell: k => budgetBar(k) },
  },
  rows: q => campBase(q).filter(k => !q.get('status') || k.status === q.get('status')), open: id => go('#/campaigns/' + id),
  totals(l) {
    const b = l.reduce((a, k) => a + k.budget, 0), s = l.reduce((a, k) => a + spentOf(k.id), 0), risk = l.filter(k => pace(k).over || pace(k).fast).length;
    return total('Found', fig('k-n', l.length, 'num')) + total('Budget', fig('k-b', b)) + total('Spent', fig('k-s', s), 'spend') + total('Budget issues', fig('k-r', risk, 'num'), 'refund');
  },
};
function renderCampaigns({ parts }) {
  if (parts[1]) return renderCampaign(parts[1]);
  listPage({ ...CAMP, actions: isAdmin() ? `<button class="btn primary" id="new">${ic('plus')}New campaign</button>` : '' });
  if ($('#new')) $('#new').onclick = () => campaignForm();
}

const back = (h, n) => `<a class="back" href="${h}">${ic('left')}${n}</a>`;
const kpis = a => `<div class="kpis three">${a.map(([n, v, c]) => `<div class="kpi"><h2>${c ? dot(c) : ''}${n}</h2>${v}</div>`).join('')}</div>`;
const notFound = (sec, n) => page({ sec, title: 'Not found', back: back('#/' + sec, n), body: `<section class="panel">${emptyState('This page doesn’t exist', 'The record was deleted or the link is wrong.', `<a class="btn primary" href="#/${sec}">Back to the list</a>`)}</section>` });
const states = () => demo === 'error' ? `<section class="panel">${errorState()}</section>` : skeleton();

function renderCampaign(id) {
  const k = campaignById(id);
  if (!k) return notFound('campaigns', 'Campaigns');
  const l = DB.txs.filter(t => t.campaignId === id), s = sums(l), last = l.slice(-8).reverse(), mx = Math.max(...last.map(t => t.amount));
  page({
    sec: 'campaigns', title: esc(k.name), back: back('#/campaigns', 'Campaigns'),
    actions: isAdmin() ? `<button class="btn icon ghost" id="del" aria-label="Delete campaign"${tip('Delete campaign')}>${ic('bin')}</button>${k.status !== 'done' ? `<button class="btn" id="run">${ic(k.status === 'active' ? 'pause' : 'play')}${k.status === 'active' ? 'Pause' : 'Launch'}</button>` : ''}<button class="btn primary" id="edit">${ic('edit')}Edit</button>` : '',
    body: demo ? states() : `<div class="meta">${statusTag(k.status)}<a class="who" href="#/clients/${k.clientId}">${avatar(clientName[k.clientId])}${esc(clientName[k.clientId])}</a>${channelsText(k.channels)}<span>${dayRange(k.start, k.end)}</span></div>
    <section class="panel">${kpis([['Spend', fig('c-s', s.spend), 'spend'], ['Revenue', fig('c-r', s.revenue - s.refund), 'rev'], ['ROI', s.roi === null ? '<b class="fig">n/a</b>' : fig('c-o', s.roi, 'pct1')]])}${budgetBar(k, 'big')}</section>
    ${l.length ? `<section class="panel"><div class="panel-h"><h2>Spend to date</h2></div><div class="chart" id="line"></div></section><section class="panel"><div class="panel-h"><h2>Latest transactions</h2><a class="btn small" href="#/transactions?campaign=${id}">View all ${num(l.length)}</a></div><div class="xscroll"><table class="simple"><thead><tr><th>Date</th><th>Type</th><th>Channel</th><th class="mid">Amount</th><th>Note</th></tr></thead><tbody>${last.map(t => `<tr><td>${day(t.date, true)}</td><td>${typeTag(t.type)}</td><td>${channelTag(t.channel)}</td><td class="mid">${amountCell(t, mx)}</td><td class="dim">${esc(t.note)}</td></tr>`).join('')}</tbody></table></div></section>` : `<section class="panel">${emptyState('No transactions yet', 'They appear here once the campaign starts running.')}</section>`}`,
  });
  if ($('#line')) {
    const ds = daySeries(l, k.start < l[0].date ? k.start : l[0].date, k.end < TODAY ? k.end : TODAY); let a = 0;
    lineChart($('#line'), { days: ds.days, series: [{ name: 'Spent so far', values: ds.spend.map(v => a += v), color: 'var(--spend)' }], ref: { value: k.budget, name: 'Budget' }, label: 'Cumulative campaign spend', fmtAxis: moneyK, fmtVal: money, fmtDay: day });
  }
  if (!isAdmin()) return;
  $('#edit').onclick = () => campaignForm(k);
  if ($('#run')) $('#run').onclick = () => { const p = k.status === 'active'; k.status = p ? 'paused' : 'active'; toast(p ? 'Campaign paused' : 'Campaign launched'); render(); $('#run').focus(); };
  $('#del').onclick = async () => { if (!(await ask({ title: `Delete “${k.name}”?`, text: 'The campaign leaves the list. Its transactions stay in the ledger.', ok: 'Delete', danger: true }))) return; DB.campaigns.splice(DB.campaigns.indexOf(k), 1); toast('Campaign deleted'); go('#/campaigns'); };
}

function campaignForm(k, clientId = '') {
  const v = k || { name: '', clientId, channels: [], budget: '', start: TODAY, end: addDays(TODAY, 29), status: 'draft' }, clients = clientItems();
  formDrawer({
    title: k ? 'Edit campaign' : 'New campaign', submit: k ? 'Save changes' : 'Create campaign',
    body: field('name', 'Name', textInput('name', v.name, 'maxlength="80" placeholder="Spring collection launch"'))
      + field('clientId', 'Client', selectInput('clientId', clients, v.clientId, 'Choose a client'))
      + `<fieldset class="fld" data-f="channels"><legend class="lbl">Channels</legend><div class="picks">${Object.entries(CHANNELS).map(([c, n]) => `<label class="pickc"><input type="checkbox" name="channels" value="${c}" ${v.channels.includes(c) ? 'checked' : ''}><span>${dot('ch-' + c)}${n}${ic('check')}</span></label>`).join('')}</div><p class="err" id="channels-e"></p></fieldset>`
      + field('budget', 'Budget', `<span class="pre"><i>$</i>${textInput('budget', v.budget, 'type="number" min="1" step="any" inputmode="decimal" placeholder="10000"')}<em>USD</em></span>`)
      + field('dates', 'Dates', `<button type="button" class="input select" id="dates" data-from="${v.start}" data-to="${v.end}" aria-haspopup="dialog" aria-expanded="false">${ic('cal')}<span>${dayRange(v.start, v.end)}</span>${ic('down')}</button>`)
      + field('status', 'Status', selectInput('status', statusItems, v.status, '')),
    wire(f) {
      wireSelect(f, 'clientId', clients); wireSelect(f, 'status', statusItems);
      const d = $('#dates', f);
      d.onclick = () => { const s = d.dataset.from; calPop(d, { from: s, to: d.dataset.to, presets: [30, 60, 90].map(n => [`${n} days`, s, addDays(s, n - 1)]), onApply: (a, b) => { d.dataset.from = a; d.dataset.to = b; $('span', d).textContent = dayRange(a, b); d.dispatchEvent(new Event('input', { bubbles: true })); } }); };
    },
    read: f => ({ name: $('#name', f).value.trim(), clientId: $('#clientId', f).dataset.value, channels: $$('[name=channels]:checked', f).map(c => c.value), budget: $('#budget', f).value === '' ? '' : +$('#budget', f).value, start: $('#dates', f).dataset.from, end: $('#dates', f).dataset.to, status: $('#status', f).dataset.value }),
    check: d => ({ name: d.name.length < 3 ? 'Use at least 3 characters' : '', clientId: d.clientId ? '' : 'Choose a client', channels: d.channels.length ? '' : 'Pick at least one channel', budget: d.budget === '' ? 'Enter a budget' : d.budget > 0 ? '' : 'Budget must be above zero', dates: d.end > d.start ? '' : 'The campaign must run for at least 2 days' }),
    onSave(d) { const isNew = !k; if (k) Object.assign(k, d); else DB.campaigns.push(k = { id: 'k' + Date.now(), ...d }); toast(isNew ? 'Campaign created' : 'Changes saved'); go('#/campaigns/' + k.id); },
  });
}

/* ---------- clients ---------- */
const CLIENTS = {
  sec: 'clients', title: 'Clients', placeholder: 'Search clients', unit: ['client', 'clients'], sort: ['spend', 'desc'],
  filters: [
    { k: 'industry', kind: 'multi', label: 'Industry', items: () => plain(INDUSTRIES) },
    { k: 'country', kind: 'multi', label: 'Country', items: () => plain(COUNTRIES) },
    { k: 'sum', kind: 'range', label: 'Spend', keys: ['min', 'max'] },
    { k: 'active', kind: 'toggle', label: 'Has active campaigns', icon: 'camp' },
  ],
  cols: {
    name: { n: 'Client', w: 210, get: c => c.name, cell: c => `<a class="main-a who" tabindex="-1" href="#/clients/${c.id}">${avatar(c.name)}<b>${esc(c.name)}</b></a>` },
    industry: { n: 'Industry', w: 140, get: c => c.industry, cell: c => esc(c.industry) },
    country: { n: 'Country', w: 140, get: c => c.country, cell: c => esc(c.country) },
    contact: { n: 'Contact', w: 300, off: 1, get: c => c.contact, cell: c => `${esc(c.contact)} <span class="dim">${esc(c.email)}</span>` },
    active: { n: 'Active', w: 112, cls: 'num', desc: 1, get: c => activeOf(c.id), cell: c => activeOf(c.id) || '<span class="dim">0</span>' },
    spend: { n: 'Spend', w: 120, cls: 'num', desc: 1, get: c => flow(c.id).l, cell: c => money(flow(c.id).l) },
    ratio: { n: 'Spend vs revenue', w: 230, cls: 'mid', desc: 1, get: c => flow(c.id).r - flow(c.id).l, cell: (c, m) => { const f = flow(c.id); return spine(f.l, Math.max(0, f.r), m, moneyTip(c.name, f.l, f.r)); } },
    revenue: { n: 'Revenue', w: 120, cls: 'num', desc: 1, get: c => flow(c.id).r, cell: c => money(flow(c.id).r) },
    roi: { n: 'ROI', w: 90, cls: 'num', desc: 1, get: c => { const f = flow(c.id); return f.l ? (f.r - f.l) / f.l : -9; }, cell: c => { const f = flow(c.id); return pct(f.l ? (f.r - f.l) / f.l : null); } },
  },
  ctx: p => Math.max(...p.flatMap(c => [flow(c.id).l, flow(c.id).r])), open: id => go('#/clients/' + id),
  rows(q) {
    const i = qSet(q, 'industry'), n = qSet(q, 'country'), g = k => q.get(k), s = (g('q') || '').trim().toLowerCase(), r = RATES[currency];
    return DB.clients.filter(c => (!i || i.has(c.industry)) && (!n || n.has(c.country)) && (!g('min') || flow(c.id).l * r >= +g('min')) && (!g('max') || flow(c.id).l * r <= +g('max')) && (g('active') !== '1' || activeOf(c.id)) && (!s || [c.name, c.industry, c.country, c.contact, c.email].join(' ').toLowerCase().includes(s)));
  },
  totals(l) {
    const s = l.reduce((a, c) => a + flow(c.id).l, 0), r = l.reduce((a, c) => a + flow(c.id).r, 0);
    return total('Found', fig('l-n', l.length, 'num')) + total('Spend', fig('l-s', s), 'spend') + total('Revenue', fig('l-r', r), 'rev') + total('ROI', s ? fig('l-o', (r - s) / s, 'pct1') : '<b class="fig">n/a</b>') + split([['spend', 'Spend', s], ['rev', 'Revenue', Math.max(0, r)]]);
  },
};
function renderClients({ parts }) {
  if (parts[1]) return renderClient(parts[1]);
  listPage({ ...CLIENTS, actions: isAdmin() ? `<button class="btn primary" id="new">${ic('plus')}New client</button>` : '' });
  if ($('#new')) $('#new').onclick = () => clientForm();
}
function renderClient(id) {
  const c = clientById(id);
  if (!c) return notFound('clients', 'Clients');
  const f = flow(id), ks = DB.campaigns.filter(k => k.clientId === id).sort((a, b) => a.start < b.start ? 1 : -1);
  page({
    sec: 'clients', title: `${avatar(c.name, 'lg')}${esc(c.name)}`, back: back('#/clients', 'Clients'),
    actions: `<a class="btn" href="#/transactions?client=${id}">${ic('tx')}Transactions</a>${isAdmin() ? `<button class="btn" id="edit">${ic('edit')}Edit</button><button class="btn primary" id="new">${ic('plus')}New campaign</button>` : ''}`,
    body: demo ? states() : `<div class="meta"><span>${esc(c.industry)}</span><span>${esc(c.country)}</span><span>${esc(c.contact)}</span><a href="mailto:${esc(c.email)}">${esc(c.email)}</a><span>Client since ${day(c.since, true)}</span></div>
    <section class="panel">${kpis([['Total spend', fig('u-s', f.l), 'spend'], ['Total revenue', fig('u-r', f.r), 'rev'], ['ROI', f.l ? fig('u-o', (f.r - f.l) / f.l, 'pct1') : '<b class="fig">n/a</b>']])}${f.l ? split([['spend', 'Spend', f.l], ['rev', 'Revenue', Math.max(0, f.r)]]) : ''}</section>
    <section class="panel"><div class="panel-h"><h2>Campaigns</h2></div>${ks.length ? `<div class="xscroll"><table class="simple rows"><thead><tr><th>Campaign</th><th>Status</th><th>Channels</th><th>Dates</th><th class="w-bud">Budget</th></tr></thead><tbody>${ks.map(k => `<tr><td><a class="main-a" href="#/campaigns/${k.id}">${esc(k.name)}</a></td><td>${statusTag(k.status)}</td><td>${channelsText(k.channels)}</td><td>${dayRange(k.start, k.end)}</td><td>${budgetBar(k)}</td></tr>`).join('')}</tbody></table></div>` : emptyState('No campaigns yet', isAdmin() ? 'Create the first one to start tracking spend.' : 'They appear here once someone creates one.')}</section>`,
  });
  if (isAdmin()) { $('#edit').onclick = () => clientForm(c); $('#new').onclick = () => campaignForm(null, id); }
}
function clientForm(c) {
  const v = c || { name: '', industry: '', country: '', contact: '', email: '' }, ind = plain(INDUSTRIES), cou = plain(COUNTRIES);
  formDrawer({
    title: c ? 'Edit client' : 'New client', submit: c ? 'Save changes' : 'Create client',
    body: field('name', 'Company name', textInput('name', v.name, 'maxlength="80" placeholder="Northwind Coffee"'))
      + `<div class="pair">${field('industry', 'Industry', selectInput('industry', ind, v.industry, 'Choose'))}${field('country', 'Country', selectInput('country', cou, v.country, 'Choose'))}</div>`
      + field('contact', 'Contact person', textInput('contact', v.contact, 'maxlength="80" placeholder="Full name"')) + field('email', 'Contact email', textInput('email', v.email, 'type="email" placeholder="name@company.com"'), 'Reports and invoices go to this address.'),
    wire(f) { wireSelect(f, 'industry', ind); wireSelect(f, 'country', cou); },
    read: f => ({ name: $('#name', f).value.trim(), industry: $('#industry', f).dataset.value, country: $('#country', f).dataset.value, contact: $('#contact', f).value.trim(), email: $('#email', f).value.trim() }),
    check: d => ({ name: d.name.length < 2 ? 'Enter the company name' : DB.clients.some(x => x !== c && x.name.toLowerCase() === d.name.toLowerCase()) ? 'A client with this name already exists' : '', industry: d.industry ? '' : 'Choose an industry', country: d.country ? '' : 'Choose a country', contact: d.contact ? '' : 'Enter a contact person', email: /^\S+@\S+\.\S+$/.test(d.email) ? '' : 'Enter an email like name@company.com' }),
    onSave(d) { const isNew = !c; if (c) Object.assign(c, d); else DB.clients.push(c = { id: 'c' + Date.now(), since: TODAY, ...d }); clientName[c.id] = c.name; toast(isNew ? 'Client created' : 'Changes saved'); go('#/clients/' + c.id); },
  });
}

/* ---------- settings ---------- */
function renderSettings() {
  page({
    sec: 'settings', title: 'Settings', body: `<div class="panel sets">
    <section><div><h2>Theme</h2><p>System follows your device settings.</p></div>${seg('Theme', [['light', 'Light'], ['dark', 'Dark'], ['system', 'System']], themePref())}</section>
    <section><div><h2>Display currency</h2><p>Amounts are stored in USD. Rates in this prototype are samples.</p></div>${seg('Currency', [['USD', 'USD'], ['EUR', 'EUR'], ['GBP', 'GBP']], currency)}</section>
    <section><div><h2>Screen states</h2><p>Prototype only. Opens the transactions screen in that state.</p></div><div class="acts"><button class="btn" data-demo="loading">Loading</button><button class="btn" data-demo="empty">Empty</button><button class="btn" data-demo="error">Error</button></div></section>
    <section><div><h2>Account</h2><p>${esc(user.email)}, ${isAdmin() ? 'full access' : 'read-only'}</p></div><button class="btn" id="logout2">${ic('out')}Sign out</button></section></div>`,
  });
  $('#logout2').onclick = signOut;
  $$('.sets .seg button').forEach(b => b.onclick = () => {
    if (b.closest('.seg').dataset.seg === 'Theme') applyTheme(b.dataset.v); else { currency = b.dataset.v; store.set('currency', currency); }
    render(); $(`.sets [data-v="${b.dataset.v}"]`).focus();
  });
  $$('[data-demo]').forEach(b => b.onclick = () => {
    const d = b.dataset.demo;
    if (d === 'empty') return go('#/transactions?q=nothing+here');
    demo = d; go('#/transactions');
    if (d === 'loading') setTimeout(() => { if (demo === 'loading') { demo = null; render(); } }, 3000);
  });
}

/* ---------- quick search ---------- */
function openPalette() {
  if (palette.open || drawer.open || confirmDlg.open) return;
  closePop(); hideTip();
  const acts = [...(isAdmin() ? [{ n: 'New campaign', s: 'Action', i: ic('plus'), f: () => campaignForm() }, { n: 'New client', s: 'Action', i: ic('plus'), f: () => clientForm() }] : []), { n: isDark() ? 'Switch to light theme' : 'Switch to dark theme', s: 'Action', i: ic(isDark() ? 'sun' : 'moon'), f: () => applyTheme(isDark() ? 'light' : 'dark') }];
  const nav = NAV.map(([h, i, n]) => ({ h: '#/' + h, n, s: 'Page', i: ic(i) }));
  const all = [...nav, ...acts, ...DB.clients.map(c => ({ h: '#/clients/' + c.id, n: c.name, s: 'Client', i: avatar(c.name) })), ...DB.campaigns.map(k => ({ h: '#/campaigns/' + k.id, n: k.name, s: clientName[k.clientId], i: ic('camp') }))];
  let cur = 0, shown = [];
  palette.innerHTML = `<div class="field-ic">${ic('search')}<input class="input" placeholder="Page, client, campaign or action" aria-label="Quick search" role="combobox" aria-expanded="true" aria-controls="pal-l" autocomplete="off"></div><div class="list" id="pal-l" role="listbox"></div>`;
  const inp = $('input', palette), box = $('.list', palette);
  const draw = () => {
    const s = inp.value.trim().toLowerCase();
    shown = (s ? all.filter(a => (a.n + ' ' + a.s).toLowerCase().includes(s)) : [...nav, ...acts]).slice(0, 12);
    cur = Math.max(0, Math.min(cur, shown.length - 1));
    box.innerHTML = shown.map((a, i) => `<div role="option" id="pal-${i}" class="opt ${i === cur ? 'cur' : ''}" aria-selected="${i === cur}" data-n="${i}">${a.i}<span>${esc(a.n)}</span><small>${esc(a.s)}</small></div>`).join('') || '<p class="hint pad">Nothing found. Try part of a name.</p>';
    inp.setAttribute('aria-activedescendant', 'pal-' + cur);
  };
  const choose = n => { const a = shown[n]; if (!a) return; palette.close(); a.f ? a.f() : go(a.h); };
  inp.oninput = () => { cur = 0; draw(); };
  inp.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { cur += e.key === 'ArrowDown' ? 1 : -1; draw(); e.preventDefault(); } if (e.key === 'Enter') { e.preventDefault(); choose(cur); } };
  box.onclick = e => { const o = e.target.closest('.opt'); o && choose(+o.dataset.n); };
  palette.onpointerdown = e => { if (e.target === palette) palette.close(); };
  draw(); palette.showModal(); inp.focus();
}

/* ---------- router and shortcuts ---------- */
const VIEWS = { dashboard: renderDashboard, transactions: renderTransactions, campaigns: renderCampaigns, clients: renderClients, settings: renderSettings };
function render() {
  closePop(); hideTip(); list = null;
  if (drawer.open) { guardClose = null; drawer.onclose = null; drawer.close(); }
  const r = parse(), p = r.parts[0];
  if (!user) { if (p && p !== 'login') wanted = location.hash; if (p !== 'login') history.replaceState(null, '', '#/login'); return renderLogin(); }
  if (!VIEWS[p]) { history.replaceState(null, '', '#/dashboard'); return renderDashboard(parse()); }
  VIEWS[p](r);
}
addEventListener('hashchange', render);
document.addEventListener('click', e => { if (e.target.closest('[data-retry]')) { demo = null; render(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && popAnchor) return closePop(true);
  if (!user) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.code === 'KeyK') { e.preventDefault(); openPalette(); }
  else if (mod && e.code === 'KeyB') { e.preventDefault(); toggleRail(); }
  else if (e.code === 'Slash' && !mod && !e.altKey && !e.target.closest('input,dialog') && $('#q')) { e.preventDefault(); $('#q').focus(); }
});
render();
