// Fictional data for the prototype. Seeded generator, so numbers are the same on every load.
const DAY = 864e5;
const TODAY = '2026-12-25';
const toMs = s => Date.parse(s + 'T00:00:00Z');
const toIso = ms => new Date(ms).toISOString().slice(0, 10);
const addDays = (s, n) => toIso(toMs(s) + n * DAY);
const diffDays = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);

const CHANNELS = { google: 'Google', meta: 'Meta', tiktok: 'TikTok', display: 'Display' };
const STATUSES = { active: 'Active', paused: 'Paused', draft: 'Draft', done: 'Completed' };
const TYPES = { spend: 'Spend', revenue: 'Revenue', refund: 'Refund' };

const DB = (() => {
  let seed = 20261225;
  const rnd = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = a => a[Math.floor(rnd() * a.length)];

  const names = `Norvik Outdoor|Sports|Norway;Tarelka Foods|Food delivery|Poland;Lumen Dental|Healthcare|Germany;Brightloaf|Bakery|United Kingdom;Kovcheg Travel|Travel|Czechia;Pinehall Homes|Real estate|United States;Orbita Fitness|Sports|Ukraine;Saltmere|Beauty|France;Velotrek|Cycling|Netherlands;Mira Optics|Healthcare|Poland;Fjordline Gear|Sports|Norway;Copperpot|Home & kitchen|United States;Zernovka|Coffee|Ukraine;Hollis & Wray|Furniture|United Kingdom;Tidewell Bank|Finance|Ireland;Aurelle|Beauty|France;Petruscha Toys|Kids|Czechia;Gridlane|SaaS|Germany;Solnik|Groceries|Poland;Westbarn Farms|Groceries|United States;Quillmark|Education|United Kingdom;Domovoy Service|Home & kitchen|Ukraine;Alpenrad|Cycling|Austria;Nimbusly|SaaS|United States;Casa Verdina|Furniture|Italy;Teplo Studio|Furniture|Ukraine;Larkspur Clinic|Healthcare|Ireland;Voltara Cars|Automotive|Germany;Bergamot Hotel|Travel|Italy;Stitch & Hem|Apparel|United Kingdom;Polyana Kids|Kids|Poland;Runebook|Education|Sweden;Marlowe Legal|Services|United States;Sever Knit|Apparel|Finland;Oakline Tools|Tools|United States;Tessaro Shoes|Apparel|Italy;Medovik Bakery|Bakery|Ukraine;Blauwerk|Tools|Germany;Halcyon Tours|Travel|Greece;Paywren|Finance|Estonia;Greenmoth|Groceries|Netherlands;Studio Kolibri|Services|Spain;Harborlight|Real estate|Portugal;Izba Coffee|Coffee|Poland;Trailmoss|Sports|Sweden;Nordveil|Beauty|Denmark;Lexicon Lab|Education|Czechia;Autohof Plus|Automotive|Austria;Cloudberry IT|SaaS|Finland;Maison Perle|Apparel|France`.split(';');
  const people = 'Hanna Weiss,Marek Nowak,Olena Tkach,Tom Ashby,Lucie Moreau,Jan Dvorak,Ingrid Dahl,Paolo Ricci,Sofia Lind,Daria Melnyk,Peter Voss,Emma Doyle'.split(',');
  const clients = names.map((s, i) => {
    const [name, industry, country] = s.split('|');
    const slug = name.toLowerCase().replace(/[^a-z]+/g, '');
    return { id: 'c' + (i + 1), name, industry, country, contact: people[i % people.length], email: `ads@${slug}.example`, since: addDays(TODAY, -int(380, 1400)), weight: .35 + rnd() * rnd() * 3 };
  });

  const themes = 'Winter sale,Collection launch,Cart retargeting,Brand awareness,Brand search,New customers,Newsletter signups,Summer season,Black Friday,App installs,Local sales,Video reviews,Win-back,Holiday bundles,Free trial,Autumn catalog'.split(',');
  const campaigns = [];
  for (let i = 0; i < 300; i++) {
    const cl = i < 50 ? clients[i] : pick(clients);
    const start = addDays(TODAY, 14 - Math.floor(rnd() ** 1.3 * 345)); // the agency grows: more recent campaigns
    const end = addDays(start, int(40, 165));
    let status = start > TODAY ? 'draft' : end < TODAY ? 'done' : rnd() < .16 ? 'paused' : 'active';
    if (status === 'active' && rnd() < .04) status = 'draft';
    const channels = Object.keys(CHANNELS).filter(() => rnd() < .32);
    if (!channels.length) channels.push(pick(['google', 'google', 'meta', 'meta', 'tiktok', 'display']));
    campaigns.push({ id: 'k' + (i + 1), clientId: cl.id, name: pick(themes) + (rnd() < .45 ? ' ' + pick(['Q1', 'Q2', 'Q3', 'Q4', '2026', 'EU']) : ''), channels, status, budget: Math.max(3000, Math.round(int(6, 48) * cl.weight) * 1000), start, end });
  }

  const notes = {
    spend: ['Impressions charge', 'Clicks charge', 'Video promotion', 'Daily budget charge', 'Auction adjustment'],
    revenue: ['Order payment', 'Landing page sales', 'Qualified lead', 'Promo code sales'],
    refund: ['Cancelled order', 'Invalid clicks', 'Invoice correction'],
  };
  const txs = [];
  for (const k of campaigns) {
    if (k.status === 'draft') continue;
    const total = diffDays(k.start, k.end);
    let until = k.end < TODAY ? k.end : TODAY;
    if (k.status === 'paused') until = addDays(k.start, Math.max(1, Math.round(diffDays(k.start, until) * .8)));
    const elapsed = Math.max(1, diffDays(k.start, until));
    const pace = .72 + rnd() * .42;
    const roas = 1.05 + rnd() * 1.1;
    const n = Math.round(elapsed * .92) + 6;
    const rows = [];
    let w = 0;
    for (let j = 0; j < n; j++) {
      let d = addDays(k.start, int(0, elapsed));
      const dow = new Date(toMs(d)).getUTCDay();
      if ((dow === 0 || dow === 6) && rnd() < .45) d = addDays(d, -2) < k.start ? d : addDays(d, -2);
      if (d > TODAY) d = TODAY;
      const r = rnd();
      const type = j === 0 || r < .54 ? 'spend' : r < .95 ? 'revenue' : 'refund';
      const v = .3 + rnd() * 1.2;
      if (type === 'spend') w += v;
      rows.push({ d, type, v });
    }
    const unit = k.budget * Math.min(1, elapsed / total) * pace / w;
    for (const r of rows) {
      const factor = r.type === 'spend' ? 1 : r.type === 'revenue' ? roas * 1.32 : .4;
      txs.push({ campaignId: k.id, clientId: k.clientId, channel: pick(k.channels), type: r.type, amount: Math.max(4, Math.round(unit * r.v * factor * 100) / 100), date: r.d, note: pick(notes[r.type]) });
    }
  }
  txs.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  txs.forEach((t, i) => { t.id = 100001 + i; });
  return { clients, campaigns, txs };
})();

const clientById = id => DB.clients.find(c => c.id === id);
const campaignById = id => DB.campaigns.find(c => c.id === id);
const clientName = Object.fromEntries(DB.clients.map(c => [c.id, c.name]));

function sums(list) {
  const s = { spend: 0, revenue: 0, refund: 0, count: list.length };
  for (const t of list) s[t.type] += t.amount;
  s.net = s.revenue - s.refund - s.spend;
  s.roi = s.spend ? s.net / s.spend : null;
  return s;
}
