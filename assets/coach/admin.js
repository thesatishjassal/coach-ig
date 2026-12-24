(function () {
  'use strict';
  const $ = (q, el) => (el || document).querySelector(q);
  const main = $('#main'), side = $('[data-side]'), bar = $('[data-bar]'), panel = $('[data-panel]'), pin = $('[data-panel-in]'), corner = $('[data-corner]');
  const TZ = Adm.TZ, DAY = Store.DAY;
  let S = null, local = null, live = null;
  const ui = { money: 'sales', period: 'year', show: 'all', q: '', cq: '', coach: '', pay: 'all', bars: [] };

  const now = () => Date.now(), today = () => Store.dayOf(now(), TZ);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const money = n => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
  const fday = (d, o) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'UTC' }, o)).format(new Date(d + 'T12:00:00Z'));
  const day = t => Store.dayOf(typeof t === 'number' ? t : Date.parse(t), TZ);
  const date = t => { if (!t) return ''; const d = day(t), y = today(); return d === y ? 'Today' : d === Store.addDays(y, -1) ? 'Yesterday' : fday(d, Object.assign({ day: 'numeric', month: 'short' }, d.slice(0, 4) !== y.slice(0, 4) && { year: 'numeric' })); };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const I = { home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', coaches: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20c.5-4 3.500-6 7.500-6s7 2 7.500 6"/>', clients: '<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3 2.800 3 5.500"/>', payments: '<path d="M4 19V5M4 19h16M8 15l4-4 3 2.500L20 8"/>', activity: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', left: '<path d="m14 6-6 6 6 6"/>', theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/>' };
  const icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>';
  const letters = n => n.replace(/^(Dr|Mr|Mrs|Ms|Miss)\.? /, '').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const ava = (c, cls) => '<span class="ava ' + (cls || '') + '"' + (c.photo ? '' : ' aria-hidden="true"') + '>' + (c.photo ? '<img src="' + esc(c.photo) + '" alt="">' : esc(letters(c.name || '?'))) + '</span>';
  const NOBODY = { name: 'Removed coach', id: '' }, coach = id => S.coaches.find(c => c.id === id) || NOBODY;
  const job = c => (Types.T[c.type] || Types.T.nutrition).label;
  const STATUS = { new: ['wait', 'Waiting for approval'], setup: ['wait', 'Setting up'], live: ['good', 'Live'], off: ['bad', 'Off'], declined: ['', 'Declined'] };
  const ORDER = ['new', 'setup', 'live', 'off', 'declined'];
  const tag = c => '<span class="tag ' + STATUS[c.status][0] + '">' + STATUS[c.status][1] + '</span>';
  const PAY = { paid: ['good', 'Paid'], unpaid: ['wait', 'Not paid'], refunded: ['', 'Refunded'], due: ['wait', 'Due'] };
  const payTag = s => '<span class="tag ' + PAY[s][0] + '">' + PAY[s][1] + '</span>';

  /* ---- where the data comes from: the server, or sample data in the preview ---- */
  const Data = {
    async load() {
      if (window.ADMIN_DATA) { local = local || window.ADMIN_DATA; Adm.sweep(local, now()); return Adm.join(local, window.COACH_DATA); }
      const r = await fetch('admin/api/state', { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json();
    },
    async send(action, payload) {
      if (local) { const o = Adm.apply(local, action, payload, now(), window.COACH_DATA.account.name); local = o.state; return { state: Adm.join(local, window.COACH_DATA), result: o.result }; }
      const r = await fetch('admin/api/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, payload }) }).catch(() => { throw new Error('Can\u2019t reach the server. Nothing was saved.'); });
      const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.error || 'Couldn\u2019t save. Try again.'); return o;
    }
  };
  async function act(a, p) { const o = await Data.send(a, p); S = o.state; live = JSON.stringify(S); return o.result; }
  let sayT; const tell = t => { corner.innerHTML = '<div class="said">' + esc(t) + '</div>'; clearTimeout(sayT); sayT = setTimeout(() => { corner.innerHTML = ''; }, 4000); };

  /* ---- numbers ---- */
  const sales = id => S.sales.filter(x => !id || x.coachId === id), fees = id => S.fees.filter(x => !id || x.coachId === id);
  const got = (kind, id) => (kind === 'fees' ? fees(id).filter(f => f.status === 'paid').map(f => ({ at: f.paidAt, amount: f.amount })) : sales(id).filter(x => x.status === 'paid')).map(x => ({ t: Date.parse(x.at), amount: x.amount }));
  const sum = (l, a, z) => l.reduce((n, x) => n + (x.t >= a && x.t < z ? x.amount : 0), 0);
  const at0 = d => Store.toTs(d, '00:00', TZ);
  const addMonths = (d, n) => { const m = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + n; return Math.floor(m / 12) + '-' + String(m % 12 + 1).padStart(2, '0') + '-01'; };
  function spanOf(P) { const d = today(); return [addMonths(d, 1 - ({ month: 1, quarter: 3, year: 12 })[P]), addMonths(d, 1)]; }
  function trend(kind, id, P) {
    const l = got(kind, id), [from, to] = spanOf(P), bars = [];
    if (P === 'month') for (let x = from; x < to; x = Store.addDays(x, 1)) { const n = +x.slice(8); bars.push([x, Store.addDays(x, 1), String(n), fday(x, { weekday: 'short', day: 'numeric', month: 'long' }), n === 1 || n % 7 === 0]); }
    else if (P === 'quarter') for (let x = Store.addDays(from, -Store.weekday(from)); x < to; x = Store.addDays(x, 7)) bars.push([x < from ? from : x, Store.addDays(x, 7) > to ? to : Store.addDays(x, 7), fday(x, { day: 'numeric', month: 'short' }), 'Week of ' + fday(x, { day: 'numeric', month: 'long' }), bars.length % 4 === 0]);
    else for (let x = from, i = 0; x < to; x = addMonths(x, 1), i++) bars.push([x, addMonths(x, 1), fday(x, { month: 'short' }), fday(x, { month: 'long', year: 'numeric' }), i % 3 === 2]);
    const max = Math.max(1, ...bars.map(b => b[5] = sum(l, at0(b[0]), at0(b[1])))); ui.bars = bars;
    return '<div class="chart" data-chart style="box-shadow:none;padding:34px 0 0;margin:12px 0 4px"><div class="bars">' + bars.map((b, i) => '<div class="bar" tabindex="0" role="img" data-bar="' + i + '" aria-label="' + esc(b[3] + ': ' + money(b[5])) + '"><i style="height:' + (b[5] ? Math.max(2, b[5] / max * 100) : 0) + '%"></i></div>').join('') + '</div><div class="xs" aria-hidden="true">' + bars.map(b => '<span class="num ' + (b[4] ? 'k' : '') + '">' + (P === 'year' || b[4] ? b[2] : '') + '</span>').join('') + '</div></div>';
  }
  /* this month against the same number of days last month */
  function pace(kind, id) {
    const l = got(kind, id), d = today(), m0 = at0(addMonths(d, 0)), p0 = at0(addMonths(d, -1)), t = now() + 1, a = sum(l, m0, t), b = sum(l, p0, Math.min(m0, p0 + t - m0)), x = Math.round((a - b) * 100) / 100;
    return { now: a, words: x ? money(Math.abs(x)) + (x > 0 ? ' more' : ' less') + ' than this point last month' : 'Same as this point last month' };
  }
  const seg = (name, val, opts) => '<div class="seg" role="group">' + opts.map(o => '<button data-do="set" data-k="' + name + '" data-v="' + o[0] + '" aria-pressed="' + (o[0] === val) + '">' + o[1] + '</button>').join('') + '</div>';
  const KIND = [['sales', 'Coach sales'], ['fees', 'Falcoon fees']], PER = [['month', 'Month'], ['quarter', '3 months'], ['year', '12 months']];
  const head = (t, right) => '<div class="head"><h1>' + t + '</h1><div class="row">' + (right || '') + '</div></div>';
  const cmpAt = (a, b) => a.at < b.at ? 1 : -1;
  const left = c => Adm.STEPS.filter(x => !(c.steps || {})[x[0]]);
  const waiting = () => S.coaches.filter(c => c.status === 'new' || c.status === 'setup').sort((a, b) => a.joined < b.joined ? 1 : -1);

  function toFix() {
    const l = [];
    S.coaches.filter(c => c.status === 'live').forEach(c => {
      if (!(c.pays || []).length) l.push([c, 'No way to take payment', 'Clients can book but can\u2019t pay online']);
      const mine = sales(c.id), lastSale = mine.reduce((m, x) => x.at > m ? x.at : m, '');
      if (now() - Date.parse(c.liveAt) > 30 * DAY && (!lastSale || now() - Date.parse(lastSale) > 30 * DAY)) l.push([c, 'No sales for 30 days', lastSale ? 'Last one ' + date(lastSale) : 'None yet']);
      if (c.here && (!c.pageOn || !c.taking)) l.push([c, c.pageOn ? 'Bookings paused' : 'Page closed', 'Switched off by the coach']);
    });
    S.fees.filter(f => f.status === 'due').forEach(f => l.push([coach(f.coachId), money(f.amount) + ' fee due', 'Since ' + date(f.at)]));
    return l;
  }

  const personRow = c => '<button class="person" data-go="coach/' + c.id + '">' + ava(c) + '<span><b>' + esc(c.name) + '</b><span class="mute">' + esc(job(c)) + (c.place ? ', ' + esc(c.place.split(',')[0]) : '') + '</span></span></button>';
  function coachRows() {
    const q = ui.q.trim().toLowerCase(), l = S.coaches.filter(c => (ui.show === 'all' || (ui.show === 'waiting' ? ['new', 'setup'].includes(c.status) : ui.show === 'off' ? ['off', 'declined'].includes(c.status) : c.status === ui.show)) && (!q || [c.name, c.business, c.email, c.place, job(c)].join(' ').toLowerCase().includes(q))).sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
    if (!l.length) return '<p class="empty">' + (q ? 'Nobody matches \u201c' + esc(ui.q) + '\u201d.' : 'Nobody here right now.') + '</p>';
    const m0 = at0(addMonths(today(), 0));
    return '<div class="scroll"><table><thead><tr><th>Coach</th><th class="hide">Status</th><th class="hide r">Clients</th><th class="r">This month</th><th class="r">On</th></tr></thead><tbody>' + l.map(c => '<tr data-go="coach/' + c.id + '"><td>' + personRow(c) + '</td><td class="hide">' + tag(c) + '</td><td class="hide r num">' + S.clients.filter(x => x.coachId === c.id).length + '</td><td class="r num">' + money(sum(got('sales', c.id), m0, now() + 1)) + '</td><td class="r">' + (['live', 'off'].includes(c.status) ? '<label class="sw"><input type="checkbox" role="switch" data-onoff="' + c.id + '" aria-label="' + esc(c.name) + ', page and bookings"' + (c.status === 'live' ? ' checked' : '') + '></label>' : '<button class="btn" data-go="coach/' + c.id + '">' + (c.status === 'setup' ? 'Set up' : c.status === 'new' ? 'Review' : 'View') + '</button>') + '</td></tr>').join('') + '</tbody></table></div>';
  }
  const PAGE = 60;
  function clientRows() {
    const q = ui.cq.trim().toLowerCase(), l = S.clients.filter(x => (!ui.coach || x.coachId === ui.coach) && (!q || (x.name + ' ' + x.email + ' ' + x.phone).toLowerCase().includes(q))).sort((a, b) => a.last < b.last ? 1 : -1);
    if (!l.length) return '<p class="empty">No clients to show.</p>';
    return '<p class="mute" style="margin-bottom:10px">' + plural(l.length, 'client') + ', ' + money(l.reduce((n, x) => n + x.spent, 0)) + ' paid in total' + (l.length > (ui.cmax || PAGE) ? '. Showing the ' + (ui.cmax || PAGE) + ' most recent' : '') + '</p><div class="scroll"><table><thead><tr><th>Client</th><th class="hide">Coach</th><th class="hide r">Sessions</th><th class="r">Paid</th><th class="hide r">Latest</th></tr></thead><tbody>' + l.slice(0, ui.cmax || PAGE).map(x => '<tr data-client="' + esc(x.coachId + '|' + (x.email || x.name)) + '"><td><button class="person" data-client="' + esc(x.coachId + '|' + (x.email || x.name)) + '"><span><b>' + esc(x.name) + '</b><span class="mute">' + esc(x.email) + '</span></span></button></td><td class="hide">' + esc(coach(x.coachId).name) + '</td><td class="hide r num">' + x.sessions + '</td><td class="r num">' + money(x.spent) + '</td><td class="hide r">' + date(x.last) + '</td></tr>').join('') + '</tbody></table></div>' + (l.length > (ui.cmax || PAGE) ? '<button class="text" data-do="moreclients">Show more</button>' : '');
  }
  function saleTable(l, withCoach, max) {
    return '<div class="scroll"><table><thead><tr><th>' + (withCoach ? 'Coach and client' : 'Client') + '</th><th class="hide">For</th><th class="hide">Date</th><th class="r">Amount</th><th class="r">Status</th></tr></thead><tbody>' + l.slice(0, max).map(x => '<tr data-go="coach/' + x.coachId + '"><td><button class="person" data-go="coach/' + x.coachId + '"><span><b>' + esc(withCoach ? coach(x.coachId).name : x.client) + '</b><span class="mute">' + (withCoach ? esc(x.client || '') : '') + '</span>' + (withCoach ? '' : '<span class="mute onphone">' + esc(x.what) + '</span>') + '</span></button></td><td class="hide">' + esc(x.what) + '</td><td class="hide">' + date(x.at) + '</td><td class="r num">' + money(x.amount) + '</td><td class="r">' + payTag(x.status) + (x.fee && x.status === 'due' ? ' <button class="btn" data-do="feepaid" data-id="' + x.id + '">Mark paid</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
  }
  const feeRows = id => fees(id).map(f => ({ fee: true, id: f.id, coachId: f.coachId, client: '', what: 'Monthly fee', amount: f.amount, status: f.status, at: f.paidAt || f.at })).sort(cmpAt);
  const inPeriod = l => { const [a, z] = spanOf(ui.period); return l.filter(x => { const d = day(x.at); return d >= a && d < z; }); };
  const payList = () => inPeriod(ui.money === 'fees' ? feeRows() : sales().sort(cmpAt)).filter(x => ui.pay === 'all' || (ui.pay === 'open' ? ['unpaid', 'due'].includes(x.status) : x.status === ui.pay));

  /* ---- screens ---- */
  const view = {
    home() {
      const w = waiting(), p = pace(ui.money), fix = toFix(), m0 = at0(addMonths(today(), 0));
      const rank = S.coaches.map(c => [c, sum(got('sales', c.id), m0, now() + 1)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5);
      return head(fday(today(), { weekday: 'long', day: 'numeric', month: 'long' }), '<button class="btn main" data-do="add">' + icon('plus') + 'Add a coach</button>') + '<div class="biz">' +
        (w.length ? '<section class="block"><h2>Waiting for you</h2><ul class="feed">' + w.map(c => '<li><button class="tap" data-go="coach/' + c.id + '">' + ava(c) + '<span><b>' + esc(c.name) + '</b><span class="mute">' + (c.status === 'new' ? job(c) + ', applied ' + date(c.joined).replace(/^[TY]/, x => x.toLowerCase()) : left(c).length ? 'Setting up, ' + plural(left(c).length, 'step') + ' left' : 'Ready to go live') + '</span></span></button>' + (c.status === 'new' ? '<button class="btn main" data-do="approve" data-id="' + c.id + '">Approve</button>' : '<button class="btn" data-go="coach/' + c.id + '">Set up</button>') + '</li>').join('') + '</ul></section>' : '') +
        '<section class="block wide"><div class="chead"><h2>' + fday(today(), { month: 'long' }) + ' so far</h2>' + seg('money', ui.money, KIND) + '</div><p class="big num">' + money(p.now) + '</p><p class="mute">' + p.words + '</p>' + trend(ui.money, null, 'year') + '</section>' +
        '<section class="block"><h2>Needs a look</h2>' + (fix.length ? '<ul class="feed">' + fix.slice(0, 6).map(x => '<li><button class="tap" data-go="coach/' + x[0].id + '">' + ava(x[0]) + '<span><b>' + esc(x[0].name) + '</b><span class="mute">' + esc(x[1]) + '. ' + esc(x[2]) + '</span></span></button></li>').join('') + '</ul>' : '<p class="empty">Every live coach can take bookings and payments.</p>') + '</section>' +
        '<section class="block"><h2>Top coaches this month</h2>' + (rank.length ? '<ul class="rank">' + rank.map(x => '<li><button data-go="coach/' + x[0].id + '"><span><b>' + esc(x[0].name) + '</b><b class="num">' + money(x[1]) + '</b></span><i><em style="width:' + x[1] / rank[0][1] * 100 + '%"></em></i></button></li>').join('') + '</ul>' : '<p class="empty">No sales yet this month.</p>') + '<div class="facts3" style="margin-top:14px"><div><b class="num">' + S.coaches.filter(c => c.status === 'live').length + '</b><span class="mute">live coaches</span></div><div><b class="num">' + S.clients.length + '</b><span class="mute">clients</span></div></div></section></div>';
    },
    coaches() {
      return head('Coaches', '<button class="btn main" data-do="add">' + icon('plus') + 'Add a coach</button>') + '<div class="filters"><input type="search" data-q="q" value="' + esc(ui.q) + '" placeholder="Search name, business or place" aria-label="Search coaches">' + seg('show', ui.show, [['all', 'All'], ['waiting', 'Waiting'], ['live', 'Live'], ['off', 'Off']]) + '</div><div data-list>' + coachRows() + '</div>';
    },
    coach(id) {
      const c = S.coaches.find(x => x.id === id); if (!c) return head('Coach not found') + '<a class="text" href="#coaches">See all coaches</a>';
      const l = sales(id).sort(cmpAt), cl = S.clients.filter(x => x.coachId === id), p = pace('sales', id), a = c.answers || {}, todo = left(c), fl = feeRows(id), sold = l.length > 0;
      const wa = (c.phone || '').replace(/[^\d+]/g, '').replace(/^\+|^00/, '').replace(/^0/, '44');
      const facts = o => '<dl class="facts">' + o.filter(x => x[1]).map(x => '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>').join('') + '</dl>';
      const buttons = c.status === 'new' ? '<button class="btn main" data-do="approve" data-id="' + id + '">Approve</button><button class="btn" data-do="decline" data-id="' + id + '">Decline</button>' : c.status === 'declined' ? '<button class="btn main" data-do="approve" data-id="' + id + '">Approve after all</button>' : c.status === 'live' || c.status === 'off' ? '<label class="sw"><input type="checkbox" role="switch" data-onoff="' + id + '"' + (c.status === 'live' ? ' checked' : '') + '><b>Page and bookings</b></label>' : '';
      return '<a class="text back" href="#coaches">' + icon('left') + 'Coaches</a><div class="prof">' + ava(c, 'xxl') + '<div><h1>' + esc(c.name) + '</h1><p class="mute">' + esc([c.business, job(c), (c.place || '').split(',')[0]].filter(Boolean).join(', ')) + '</p>' + tag(c) + (c.why ? '<p class="mute" style="margin-top:6px">' + esc(c.why) + '</p>' : '') + '</div><div class="row">' + buttons + (c.here && !window.ADMIN_DATA ? '<a class="btn" href="page" target="_blank" rel="noopener">View page</a>' : '') + '</div></div><div class="biz">' +
        (a.offer ? '<section class="block wide"><h2>What they told us</h2>' + facts([['Sells', esc(a.offer)], ['Page', esc(a.page)], ['Photos and video', esc(a.assets)], ['Payments', esc(a.payments)], ['Web address', esc(a.domain)]]) + '</section>' : '') +
        (c.status === 'setup' ? '<section class="block wide"><h2>Before going live</h2><div class="steps">' + Adm.STEPS.map(x => '<label class="sw"><input type="checkbox" role="switch" data-step="' + x[0] + '" data-id="' + id + '"' + ((c.steps || {})[x[0]] ? ' checked' : '') + '><span>' + x[1] + '</span></label>').join('') + '</div><button class="btn main" data-do="golive" data-id="' + id + '"' + (todo.length ? ' disabled' : '') + '>Put live</button>' + (todo.length ? '<p class="mute small" style="margin-top:8px">' + plural(todo.length, 'step') + ' left</p>' : '') + '</section>' : '') +
        (sold ? '<section class="block wide"><div class="chead"><h2>Sales in ' + fday(today(), { month: 'long' }) + '</h2></div><p class="big num">' + money(p.now) + '</p><p class="mute">' + p.words + '</p>' + trend('sales', id, 'year') + '<div class="facts3" style="padding-top:14px"><div><b class="num">' + money(got('sales', id).reduce((n, x) => n + x.amount, 0)) + '</b><span class="mute">since the start</span></div><div><b class="num">' + cl.length + '</b><span class="mute">clients</span></div><div><b class="num">' + cl.filter(x => x.sessions > 1).length + '</b><span class="mute">came back</span></div></div></section>' : '') +
        '<section class="block"><div class="chead"><h2>Details</h2><button class="text" data-do="edit" data-id="' + id + '">Edit</button></div>' + facts([['Email', '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>'], ['Phone', wa ? '<a href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">' + esc(c.phone) + '</a>' : ''], ['Joined', date(c.joined)], ['Live since', date(c.liveAt)], ['Gets paid by', ['new', 'setup', 'declined'].includes(c.status) ? '' : esc((c.pays || []).join(', ')) || '<span class="badt">Not connected</span>'], ['Meets on', esc(c.meets)], ['Monthly fee', c.fee ? money(c.fee) : 'None']]) + '</section>' +
        '<section class="block"><h2>Note</h2><form data-form="note" data-id="' + id + '"><label class="f"><span class="vh">Note</span><textarea name="note" maxlength="2000" placeholder="Only Falcoon sees this">' + esc(c.note) + '</textarea></label><button class="btn">Save note</button></form></section>' +
        (fl.length ? '<section class="block wide"><div class="chead"><h2>Falcoon fees</h2></div><ul class="feed">' + fl.slice(0, 4).map(f => '<li><div class="tap"><span><b class="num">' + money(f.amount) + '</b><span class="mute">' + date(f.at) + '</span></span>' + payTag(f.status) + '</div>' + (f.status === 'due' ? '<button class="btn" data-do="feepaid" data-id="' + f.id + '">Mark paid</button>' : '') + '</li>').join('') + '</ul></section>' : '') + '</div>' +
        (cl.length ? '<div class="chead" style="margin:28px 0 8px"><h2>Latest payments</h2><button class="text" data-do="theirclients" data-id="' + id + '">See ' + plural(cl.length, 'client') + '</button></div>' + saleTable(l, false, 10) : '');
    },
    clients() {
      return head('Clients') + '<div class="filters"><input type="search" data-q="cq" value="' + esc(ui.cq) + '" placeholder="Search name, email or phone" aria-label="Search clients"><select data-coach aria-label="Coach"><option value="">All coaches</option>' + S.coaches.filter(c => S.clients.some(x => x.coachId === c.id)).map(c => '<option value="' + c.id + '"' + (c.id === ui.coach ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></div><div data-list>' + clientRows() + '</div>';
    },
    payments() {
      const [a, z] = spanOf(ui.period), all = got(ui.money), total = sum(all, at0(a), at0(z)), l = payList(), max = ui.pmax || PAGE, every = inPeriod(ui.money === 'fees' ? feeRows() : sales()), open = every.filter(x => ['unpaid', 'due'].includes(x.status)), back = every.filter(x => x.status === 'refunded'), add = x => x.reduce((n, y) => n + y.amount, 0);
      return head('Payments', '<button class="btn" data-do="csv">Download list</button>') + '<div class="filters">' + seg('money', ui.money, KIND) + seg('period', ui.period, PER) + '</div><section class="block" style="margin-bottom:20px"><p class="mute">' + (ui.money === 'fees' ? 'Fees paid to Falcoon' : 'Paid to coaches by their clients') + '</p><p class="big num">' + money(total) + '</p>' + trend(ui.money, null, ui.period) + '<div class="facts3" style="padding-top:14px"><div><b class="num">' + every.filter(x => x.status === 'paid').length + '</b><span class="mute">payments</span></div><div><b class="num">' + money(add(open)) + '</b><span class="mute">' + (ui.money === 'fees' ? 'due' : 'not paid yet') + '</span></div>' + (ui.money === 'fees' ? '' : '<div><b class="num">' + money(add(back)) + '</b><span class="mute">refunded</span></div>') + '</div></section>' +
        '<div class="filters">' + seg('pay', ui.pay, [['all', 'All'], ['paid', 'Paid'], ['open', ui.money === 'fees' ? 'Due' : 'Not paid']].concat(ui.money === 'fees' ? [] : [['refunded', 'Refunded']])) + '</div>' + (l.length ? saleTable(l, true, max) + (l.length > max ? '<button class="text" data-do="morepay">Show more</button>' : '') : '<p class="empty">No payments to show.</p>') + (ui.money === 'fees' ? '<p class="mute small" style="margin-top:12px">A fee is added each month for every live coach. Nothing is charged automatically, so mark it paid when the money arrives.</p>' : '');
    },
    activity() {
      return '<div class="home">' + head('Activity') + (S.log.length ? '<ul class="feed">' + S.log.slice(0, 100).map(x => '<li><button class="tap" data-go="coach/' + x.coachId + '">' + ava(coach(x.coachId) === NOBODY ? { name: x.name } : coach(x.coachId)) + '<span><b>' + esc(x.name) + '</b><span class="mute">' + esc(x.what) + (x.why ? '. ' + esc(x.why) : '') + '</span></span><span class="mute small">' + (day(x.at) === today() ? Store.timeOf(Date.parse(x.at), TZ) : date(x.at)) + '</span></button></li>').join('') + '</ul>' : '<p class="empty">Approvals, switches and changes you make are listed here.</p>') + '</div>';
    }
  };

  /* ---- frame ---- */
  const NAV = [['home', 'Home'], ['coaches', 'Coaches'], ['clients', 'Clients'], ['payments', 'Payments'], ['activity', 'Activity']];
  const route = () => { const r = location.hash.slice(1).split('/'); return view[r[0]] ? r : ['home']; };
  const THEME = { auto: 'Match device', light: 'Light', dark: 'Dark' };
  function draw() {
    const r = route(), on = r[0] === 'coach' ? 'coaches' : r[0], n = S.coaches.filter(c => c.status === 'new').length;
    side.innerHTML = '<a class="who" href="#home">Falcoon</a>' + NAV.map(([k, t]) => '<a href="#' + k + '"' + (on === k ? ' aria-current="page"' : '') + '>' + icon(k) + '<span>' + t + '</span>' + (k === 'coaches' && n ? '<span class="count" aria-label="' + n + ' waiting for approval">' + n + '</span>' : '') + '</a>').join('') + '<button class="themeb" data-do="theme">' + icon('theme') + '<span>' + THEME[Theme.get()] + '</span></button>' + (S.coaches.some(c => c.sample) ? '<p class="sidenote mute small">Sample coaches and clients' + (window.ADMIN_DATA ? '. Changes reset when you reload.' : '') + '</p>' : '');
    bar.innerHTML = '<b class="who">Falcoon</b><button class="ico" data-do="theme" aria-label="Colours: ' + THEME[Theme.get()] + '">' + icon('theme') + '</button>';
    main.innerHTML = view[r[0]](r[1]); document.title = (r[0] === 'coach' ? coach(r[1]).name : NAV.find(x => x[0] === r[0])[1]) + ' | Falcoon admin';
  }
  function open(title, html) { pin.innerHTML = '<div class="ptop"><h2 id="panel-t">' + title + '</h2><button class="ico" data-do="close" aria-label="Close">' + icon('x') + '</button></div>' + html; if (!panel.open) panel.showModal(); }
  const field = (label, name, v, attrs) => '<label class="f"><span>' + label + '</span><input name="' + name + '" value="' + esc(v) + '" ' + (attrs || '') + '></label>';
  const why = (label, k, id, btn) => '<form data-form="' + k + '" data-id="' + id + '"><label class="f"><span>' + label + '</span><textarea name="why" maxlength="300"></textarea></label><p class="err" hidden></p><div class="acts"><button type="button" class="btn" data-do="close">Cancel</button><button class="btn main">' + btn + '</button></div></form>';
  function form(c) {
    const n = !c; c = c || { type: 'nutrition', fee: 19 };
    open(n ? 'Add a coach' : 'Edit ' + esc(c.name), '<form data-form="' + (n ? 'add' : 'edit') + '" data-id="' + (c.id || '') + '">' + (c.here ? '<p class="mute" style="margin-bottom:16px">' + esc(c.name.split(' ')[0]) + ' changes their own name and contact details in their dashboard.</p>' : field('Name', 'name', c.name, 'required maxlength="80"') + field('Business', 'business', c.business) + '<label class="f"><span>Type of coach</span><select name="type">' + Object.keys(Types.T).map(k => '<option value="' + k + '"' + (k === c.type ? ' selected' : '') + '>' + Types.T[k].label + '</option>').join('') + '</select></label>' + field('Email', 'email', c.email, 'type="email" required') + field('Phone', 'phone', c.phone, 'type="tel"') + field('Town or city', 'place', c.place)) + field('Monthly fee, \u00a3', 'fee', c.fee, 'type="number" min="0" max="10000" step="0.01" required inputmode="decimal"') + '<p class="err" hidden></p><div class="savebar"><button class="btn main">' + (n ? 'Add coach' : 'Save') + '</button></div></form>');
  }
  /* after a decision, offer to tell the coach from your own WhatsApp or email */
  function told(c, title, words) {
    const t = 'Hi ' + c.name.replace(/^Dr /, '').split(' ')[0] + ', ' + words + '\n\nFalcoon', p = (c.phone || '').replace(/[^\d+]/g, '').replace(/^\+|^00/, '').replace(/^0/, '44');
    open(title, '<p class="ask" style="white-space:pre-line;margin:0 0 16px">' + esc(t) + '</p><div class="acts">' + (p ? '<a class="btn main" target="_blank" rel="noopener" href="https://wa.me/' + esc(p) + '?text=' + encodeURIComponent(t) + '">WhatsApp</a>' : '') + (c.email ? '<a class="btn" href="mailto:' + esc(c.email) + '?subject=' + encodeURIComponent('Your Falcoon page') + '&body=' + encodeURIComponent(t) + '">Email</a>' : '') + '<button class="btn wide" data-do="close">Not now</button></div>');
  }
  const pageUrl = c => c.here && !window.ADMIN_DATA ? ' ' + new URL('page', location.href.split(/[?#]/)[0]).href : '';
  const words = { approve: 'you\u2019re approved. Next we\u2019ll book a short call to plan your page. Which day this week suits you?', golive: 'your page is live and ready to take bookings.', on: 'your page is back on and taking bookings again.' };

  const doing = {
    close: () => panel.close(), add: () => form(), edit: D => form(coach(D.id)),
    set: D => { ui[D.k] = D.v; ui.pmax = 0; if (D.k === 'money') ui.pay = 'all'; draw(); const b = $('[data-k="' + D.k + '"][data-v="' + D.v + '"]'); if (b) b.focus({ preventScroll: true }); },
    theme: () => { const k = Object.keys(THEME); Theme.set(k[(k.indexOf(Theme.get()) + 1) % 3]); draw(); },
    approve: async D => { await act('approve', { id: D.id }); draw(); const c = coach(D.id); told(c, esc(c.name) + ' is approved', words.approve); },
    decline: D => open('Decline ' + esc(coach(D.id).name) + '?', why('Reason, for your own records (optional)', 'decline', D.id, 'Decline')),
    golive: async D => { await act('golive', { id: D.id }); draw(); const c = coach(D.id); told(c, esc(c.name) + ' is live', words.golive); },
    feepaid: async D => { await act('feePaid', { id: D.id }); draw(); tell('Fee marked paid'); },
    moreclients: () => { ui.cmax = (ui.cmax || PAGE) + PAGE; draw(); }, morepay: () => { ui.pmax = (ui.pmax || PAGE) + PAGE; draw(); },
    theirclients: D => { ui.coach = D.id; ui.cq = ''; ui.cmax = 0; location.hash = '#clients'; },
    csv: () => {
      const cell = v => { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      const rows = [['Date', 'Coach', 'Client', 'For', 'Amount', 'Status']].concat(payList().map(x => [day(x.at), coach(x.coachId).name, x.client, x.what, x.amount.toFixed(2), PAY[x.status][1]]));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = (ui.money === 'fees' ? 'falcoon-fees-' : 'coach-sales-') + today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  };
  function showClient(key) {
    const x = S.clients.find(c => c.coachId + '|' + (c.email || c.name) === key); if (!x) return;
    const l = S.sales.filter(s => s.coachId === x.coachId && (x.email ? s.email === x.email : s.client === x.name)).sort(cmpAt);
    open(esc(x.name), '<dl class="facts" style="margin-top:0">' + [['Coach', esc(coach(x.coachId).name)], ['Email', x.email ? '<a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a>' : ''], ['Phone', esc(x.phone)], ['Client since', date(x.since)], ['Sessions', x.sessions], ['Paid', money(x.spent)]].filter(f => f[1] !== '').map(f => '<dt>' + f[0] + '</dt><dd>' + f[1] + '</dd>').join('') + '</dl><h2>Payments</h2><ul class="feed">' + l.slice(0, 20).map(s => '<li><div class="tap"><span><b>' + esc(s.what) + '</b><span class="mute">' + date(s.at) + ', ' + money(s.amount) + '</span></span>' + payTag(s.status) + '</div></li>').join('') + '</ul>' + (l.length > 20 ? '<p class="mute small">Showing the latest 20 of ' + l.length + '</p>' : ''));
  }

  document.addEventListener('click', async e => {
    if (e.target === panel) return panel.close();
    if (e.target.closest('label.sw')) return;
    const b = e.target.closest('[data-do]');
    if (b) { b.disabled = true; try { await doing[b.dataset.do](b.dataset, b); } catch (x) { tell(x.message); } b.disabled = false; return; }
    if (e.target.closest('a')) return;
    const c = e.target.closest('[data-client]'); if (c) return showClient(c.dataset.client);
    const g = e.target.closest('[data-go]'); if (g && g.dataset.go !== route().join('/')) location.hash = '#' + g.dataset.go;
  });
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.matches('[data-coach]')) { ui.coach = el.value; ui.cmax = 0; $('[data-list]').innerHTML = clientRows(); return; }
    try {
      if (el.dataset.step) { await act('step', { id: el.dataset.id, k: el.dataset.step, on: el.checked }); const k = el.dataset.step; draw(); $('[data-step="' + k + '"]').focus(); }
      if (el.dataset.onoff) {
        const c = coach(el.dataset.onoff);
        if (!el.checked) { el.checked = true; return open('Switch off ' + esc(c.name) + '?', '<p style="margin-bottom:16px">Their page closes and nobody new can book. Sessions already booked still go ahead, and ' + esc(c.name.replace(/^Dr /, '').split(' ')[0]) + ' can still sign in to see them.</p>' + why('Reason, for your own records (optional)', 'off', c.id, 'Switch off')); }
        await act('on', { id: c.id }); draw(); told(coach(c.id), esc(c.name) + ' is back on', words.on);
      }
    } catch (x) { if (el.type === 'checkbox') el.checked = !el.checked; tell(x.message); }
  });
  document.addEventListener('input', e => { const k = e.target.dataset.q; if (!k) return; ui[k] = e.target.value; if (k === 'cq') ui.cmax = 0; $('[data-list]').innerHTML = k === 'q' ? coachRows() : clientRows(); });
  document.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, k = f.dataset.form, btn = $('button:not([type=button])', f), err = $('.err', f), v = Object.assign(Object.fromEntries(new FormData(f)), { id: f.dataset.id });
    btn.disabled = true; if (err) err.hidden = true;
    try {
      const r = await act(k, v); if (panel.open) panel.close();
      if (k === 'add') location.hash = '#coach/' + r.id; else draw();
      tell({ add: 'Coach added', edit: 'Saved', note: 'Note saved', off: 'Switched off', decline: 'Declined' }[k]);
    } catch (x) { if (err) { err.textContent = x.message; err.hidden = false; } else tell(x.message); }
    btn.disabled = false;
  });
  const tip = e => {
    const c = $('[data-chart]'); if (!c) return; const old = $('.tip', c), b = e.target.closest && e.target.closest('[data-bar]');
    if (old) old.remove(); if (!b || e.type === 'focusout') return;
    const x = ui.bars[+b.dataset.bar], t = document.createElement('div'); t.className = 'tip num'; t.style.top = '30px'; t.textContent = x[3] + ', ' + money(x[5]); c.append(t);
    const w = t.offsetWidth / 2; t.style.left = Math.max(w, Math.min(c.offsetWidth - w, b.offsetLeft + b.offsetWidth / 2)) + 'px';
  };
  ['mouseover', 'focusin', 'focusout'].forEach(k => document.addEventListener(k, tip));
  panel.addEventListener('close', () => { pin.innerHTML = ''; });
  window.addEventListener('hashchange', () => { if (panel.open) panel.close(); draw(); window.scrollTo(0, 0); main.focus({ preventScroll: true }); });
  /* new bookings and payments appear by themselves, unless you're in the middle of something */
  async function refresh() {
    if (document.hidden || panel.open || window.ADMIN_DATA || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName)) return;
    try { const s = await Data.load(), t = JSON.stringify(s); if (t !== live) { S = s; live = t; draw(); } } catch (e) {}
  }
  document.addEventListener('visibilitychange', refresh);
  (async function () {
    try { S = await Data.load(); live = JSON.stringify(S); } catch (e) { main.innerHTML = '<h1>The admin dashboard can\u2019t find its data</h1><p class="empty">Open a terminal in this folder, run <b>node server.js</b>, then go to <b>http://localhost:4000/admin</b>.</p>'; return; }
    draw(); setInterval(refresh, 15000);
  })();
})();
