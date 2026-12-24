(function () {
  'use strict';
  const $ = (q, el) => (el || document).querySelector(q), $$ = (q, el) => [...(el || document).querySelectorAll(q)];
  const main = $('#main'), side = $('[data-side]'), bar = $('[data-bar]'), panel = $('[data-panel]'), pin = $('[data-panel-in]'), corner = $('[data-corner]');
  const { MIN, DAY, DAYS, byId, statusOf, start, end } = Store;
  let S = null, seen = '';
  const ui = { week: null, day: null, period: 'month', pay: 'all', q: '', tab: 'sessions', focus: null };
  const now = () => Date.now(), tz = () => S.account.timezone;

  /* ---- small helpers ---- */
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const money = n => new Intl.NumberFormat('en-GB', { style: 'currency', currency: S.account.currency, minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
  const fmt = (t, o) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: tz() }, o)).format(typeof t === 'number' ? t : new Date(t));
  const fday = (d, o) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'UTC' }, o)).format(new Date(d + 'T12:00:00Z'));
  const day = t => Store.dayOf(typeof t === 'number' ? t : Date.parse(t), tz());
  const time = t => Store.timeOf(typeof t === 'number' ? t : Date.parse(t), tz());
  const today = () => day(now());
  const monday = d => Store.addDays(d, -Store.weekday(d));
  function dayName(d) {
    const t = today();
    return d === t ? 'Today' : d === Store.addDays(t, 1) ? 'Tomorrow' : d === Store.addDays(t, -1) ? 'Yesterday'
      : fday(d, Object.assign({ weekday: 'short', day: 'numeric', month: 'short' }, d.slice(0, 4) !== t.slice(0, 4) && { year: 'numeric' }));
  }
  const whenText = t => dayName(day(t)) + ', ' + time(t);
  const midText = t => whenText(t).replace(/^(Today|Tomorrow|Yesterday)/, m => m.toLowerCase());
  const span = ms => { const m = Math.max(1, Math.round(ms / MIN)); return m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : Math.round(m / 1440) + (m < 2160 ? ' day' : ' days'); };
  const ago = t => { const ms = now() - Date.parse(t); return ms < 90000 ? 'Just now' : ms < 36e5 ? Math.round(ms / MIN) + ' min ago' : time(t); };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const client = id => byId(S.clients, id) || { id, name: 'Removed client', phone: '', email: '' };
  const first = c => c.name.split(' ')[0];
  const I = {
    today: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    sales: '<path d="M5 20v-7M12 20V5M19 20v-10"/>', clients: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.5-6 6-6s6 2.500 6 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3 2.800 3 5.500"/>',
    notifications: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4"/>', settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    page: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9h16M8 13h4M8 16h3M15 13h2v3h-2z"/>',
    review: '<path d="m12 4 2.400 5 5.600.700-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', up: '<path d="m6 14 6-6 6 6"/>', down: '<path d="m6 10 6 6 6-6"/>', chat: '<path d="M4 19.500 5.300 16A8 8 0 1 1 8.500 19z"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', away: '<path d="M4 19h16M6 19c0-6 2-9 6-9s6 3 6 9M12 10V5M8 6l4-2 4 2"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>', offer: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.500" cy="8.500" r="1"/>', theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/>', eye: '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.500"/>',
    business: '<path d="M4 19V5M4 19h16M8 15l4-4 3 2.500L20 8"/>', auto: '<path d="M13 3 5 13.500h6L10 21l8-10.500h-6z"/>', links: '<path d="M9 7V4M15 7V4M7 7h10v4a5 5 0 0 1-10 0zM12 16v4"/>', invoice: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', meet: '<rect x="3" y="7" width="12" height="10" rx="2"/><path d="m15 11 6-3v8l-6-3z"/>', mailbox: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
    tick: '<path d="m5 13 4.500 4.500L19 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', left: '<path d="m14 6-6 6 6 6"/>', right: '<path d="m10 6 6 6-6 6"/>',
    booking: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 15l2 2 4-4"/>', payment: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10.500h18M7 15h3"/>',
    moved: '<path d="M4 8h14l-3.500-3.500M20 16H6l3.500 3.500"/>', cancelled: '<circle cx="12" cy="12" r="8"/><path d="m9 9 6 6M15 9l-6 6"/>', soon: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>'
  };
  const letters = n => n.replace(/^(Dr|Mr|Mrs|Ms|Miss)\.? /, '').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const ava = (n, cls) => '<span class="ava ' + (cls || '') + '" aria-hidden="true">' + esc(letters(n)) + '</span>';
  const mine = cls => S.page.photo ? '<span class="ava ' + (cls || '') + '"><img src="' + esc(S.page.photo) + '" alt="" style="object-position:' + esc(S.page.photoPosition || '50%') + ' 20%"></span>' : ava(S.account.name, cls);
  const icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>';

  /* ---- messages open the coach's own WhatsApp or email ---- */
  const wa = (c, text) => { const p = (c.phone || '').replace(/[^\d+]/g, '').replace(/^\+/, '').replace(/^00/, '').replace(/^0/, '44'); return p ? 'https://wa.me/' + p + '?text=' + encodeURIComponent(text) : ''; };
  const mail = (c, text) => c.email ? 'mailto:' + encodeURIComponent(c.email).replace('%40', '@') + '?subject=' + encodeURIComponent('Your session') + '&body=' + encodeURIComponent(text) : '';
  const sign = () => '\n\n' + S.account.name.split(' ')[0];
  const on = b => fday(day(b.start), { weekday: 'long', day: 'numeric', month: 'long' }) + ' at ' + time(b.start);
  const words = {
    hello: c => 'Hi ' + first(c) + ',' + sign(),
    unpaid: (c, b) => 'Hi ' + first(c) + ', your ' + b.service.toLowerCase() + ' is on ' + on(b) + '. The ' + money(b.price) + ' payment is still to do' + (S.account.paymentLink ? '. You can pay here: ' + S.account.paymentLink : '.') + sign(),
    moved: (c, b) => 'Hi ' + first(c) + ', I\u2019ve moved your ' + b.service.toLowerCase() + ' to ' + on(b) + '. Let me know if that doesn\u2019t work for you.' + sign(),
    cancelled: (c, b) => 'Hi ' + first(c) + ', I\u2019ve had to cancel your ' + b.service.toLowerCase() + ' on ' + on(b) + '. Reply here and we\u2019ll find another time.' + sign(),
    review: (c, b) => 'Hi ' + first(c) + ', thanks for your ' + b.service.toLowerCase() + '. Could you leave a short review? It takes a minute: ' + pageUrl() + '?review=' + b.reviewKey + sign(),
    booked: (c, b) => 'Hi ' + first(c) + ', you\u2019re booked in for your ' + b.service.toLowerCase() + ' on ' + on(b) + '.' + (joinLink(b) ? ' Join here: ' + joinLink(b) : '') + sign()
  };
  /* the public address of the page, or of one session */
  const pageUrl = v => new URL(Api.saves ? 'page' + (v ? '/' + Store.slug(S.services, v) : '') : 'page.html' + (v ? '#' + Store.slug(S.services, v) : ''), location.href.split(/[?#]/)[0]).href;
  const joinLink = b => b.link || S.account.meetingLink;
  const ext = (url, label, cls) => url ? '<a class="btn ' + (cls || '') + '" href="' + esc(url) + '" target="_blank" rel="noopener">' + label + '</a>' : '';
  const message = (c, kind, b, cls) => { const t = words[kind](c, b); return wa(c, t) ? ext(wa(c, t), 'WhatsApp ' + esc(first(c)), cls) : ext(mail(c, t), 'Email ' + esc(first(c)), cls); };

  /* ---- numbers, all worked out from bookings.json ---- */
  const sorted = () => S.bookings.slice().sort((a, b) => a.start < b.start ? -1 : 1);
  const paidIn = (a, z) => S.bookings.filter(b => b.payment === 'paid' && Date.parse(b.paidAt) >= a && Date.parse(b.paidAt) < z);
  const sum = l => l.reduce((n, b) => n + b.price, 0);
  const at0 = d => Store.toTs(d, '00:00', tz());
  const addMonths = (d, n) => { const m = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + n; return Math.floor(m / 12) + '-' + String(m % 12 + 1).padStart(2, '0') + '-01'; };
  const toPay = () => sorted().filter(b => b.payment === 'unpaid' && b.status !== 'cancelled' && b.price > 0);
  const toRefund = () => sorted().filter(b => b.payment === 'paid' && b.status === 'cancelled');
  function payTag(b) {
    if (b.payment === 'refunded') return '<span class="tag">Refunded</span>';
    if (b.payment === 'paid') return b.status === 'cancelled' ? '<span class="tag bad">Refund due</span>' : '<span class="tag good">Paid</span>';
    return b.price ? b.status === 'cancelled' ? '<span class="tag">Not charged</span>' : '<span class="tag wait">Not paid</span>' : '<span class="tag">Free</span>';
  }
  const stTag = b => ({ upcoming: '', now: '<span class="tag good">On now</span>', done: '<span class="tag">Done</span>', cancelled: '<span class="tag bad">Cancelled</span>', 'no-show': '<span class="tag wait">No-show</span>' })[statusOf(b, now())];
  const head = (t, right) => '<div class="head"><h1>' + t + '</h1><div class="row">' + (right || '') + '</div></div>';

  /* ---- screens ---- */
  const view = {
    today() {
      const t = now(), d = today(), list = sorted().filter(b => day(b.start) === d && b.status !== 'cancelled');
      const nx = sorted().find(b => b.status === 'booked' && end(b) > t);
      const isT = nx && day(nx.start) === d, c = nx && client(nx.clientId), live = nx && start(nx) <= t;
      const m0 = d.slice(0, 7) + '-01', p0 = addMonths(d, -1), month = sum(paidIn(at0(m0), t + 1));
      const sameDay = Math.min(at0(m0), at0(p0) + (t - at0(m0))), prev = sum(paidIn(at0(p0), sameDay)), diff = month - prev;
      const wk = S.bookings.filter(b => b.status === 'booked' && start(b) > t && start(b) < t + 7 * DAY).length;
      const todo = toRefund().map(b => ({ b, t: 'Refund ' + money(b.price) + ' to ' + client(b.clientId).name, s: 'Cancelled ' + b.service.toLowerCase() + ', ' + dayName(day(b.start)) }))
        .concat(toPay().map(b => ({ b, t: client(b.clientId).name + ' owes ' + money(b.price), s: b.service + ', ' + midText(b.start) })));
      /* today's clients as circles: tap one to open it */
      const stories = list.length ? '<ul class="stories" aria-label="Today\u2019s sessions">' + list.map(b => { const s = statusOf(b, t), n = client(b.clientId); return '<li><button data-booking="' + b.id + '" class="' + s + '" aria-label="' + esc(n.name + ', ' + b.service + ', ' + time(b.start) + (s === 'done' ? ', done' : s === 'now' ? ', on now' : '')) + '">' + ava(n.name, 'xl') + '<b>' + esc(first(n)) + '</b><span class="num">' + (s === 'now' ? 'On now' : time(b.start)) + '</span></button></li>'; }).join('') + '</ul>' : '<p class="empty">No sessions today. Enjoy the quiet.</p>';
      return '<div class="home">' + head(fday(d, { weekday: 'long', day: 'numeric', month: 'long' })) + stories +
        (nx ? '<section class="next"><p class="t">' + (live ? 'On now, ' + span(end(nx) - t) + ' left' : (isT ? 'Next, in ' + span(start(nx) - t) : 'Next, ' + midText(nx.start))) + '</p><h2><button class="link" data-booking="' + nx.id + '">' + esc(c.name) + '</button></h2><p>' + esc(nx.service) + ', ' + (isT ? time(nx.start) + ' to ' + time(end(nx)) : nx.minutes + ' min') + (nx.payment === 'unpaid' && nx.price ? ', not paid yet' : '') + '</p><div class="row">' + ext(joinLink(nx), 'Join', 'main') + message(c, nx.payment === 'unpaid' && nx.price ? 'unpaid' : 'hello', nx) + '</div></section>' : '') +
        '<a class="cash" href="#sales"><span><b>' + fday(d, { month: 'long' }) + ' so far</b><span class="mute">' + (diff === 0 ? 'Same as this point last month' : money(Math.abs(diff)) + (diff > 0 ? ' more' : ' less') + ' than this point last month') + '</span></span><span class="big num">' + money(month) + '</span>' + icon('right') + '</a>' +
        (todo.length ? '<section><h2 class="sub">To sort out</h2><ul class="feed">' + todo.slice(0, 5).map(x => { const n = client(x.b.clientId), refund = x.b.payment === 'paid'; return '<li><button class="tap" data-booking="' + x.b.id + '">' + ava(n.name) + '<span><b>' + esc(x.t) + '</b><span class="mute">' + esc(x.s) + '</span></span></button>' + (refund ? '<button class="btn" data-do="refund" data-id="' + x.b.id + '">Refund</button>' : message(n, 'unpaid', x.b).replace(/>(WhatsApp|Email) [^<]*</, '>Ask<') || '<button class="btn" data-booking="' + x.b.id + '">View</button>') + '</li>'; }).join('') + '</ul>' + (todo.length > 5 ? '<a class="text" href="#sales" data-do="payments-due">See all ' + todo.length + '</a>' : '') + '</section>' : '<p class="empty">All paid and up to date. ' + plural(wk, 'session') + ' in the next 7 days.</p>') + '</div>';
    },

    calendar() {
      const t = now(), d0 = today(), sel = ui.day = ui.day || d0, wk = ui.week = monday(sel);
      const days = [0, 1, 2, 3, 4, 5, 6].map(i => Store.addDays(wk, i)), PX = 60;
      const evs = S.bookings.filter(b => b.status !== 'cancelled' && days.includes(day(b.start))), blk = S.hours.blocks.filter(k => days.includes(day(k.start)));
      let lo = 540, hi = 1020;
      DAYS.forEach(k => S.hours.week[k].forEach(([a, z]) => { lo = Math.min(lo, Store.mins(a)); hi = Math.max(hi, Store.mins(z)); }));
      evs.concat(blk).forEach(e => { const m = Store.mins(time(e.start)); lo = Math.min(lo, m); hi = Math.max(hi, Math.min(1440, m + (e.minutes || (Date.parse(e.end) - Date.parse(e.start)) / MIN))); });
      lo = Math.floor(lo / 60) * 60; hi = Math.ceil(hi / 60) * 60;
      ui.lo = lo; ui.px = PX;
      const y = m => (m - lo) / 60 * PX, H = y(hi);
      const box = (m, len) => 'top:' + (y(m) + 1) + 'px;height:' + Math.max(20, len / 60 * PX - 2) + 'px';
      let lines = ''; for (let m = lo + 60; m < hi; m += 60) lines += '<i class="hr" style="top:' + y(m) + 'px"></i>';
      let hrs = ''; for (let m = lo + 60; m < hi; m += 60) hrs += '<span class="num" style="top:' + y(m) + 'px">' + Store.hhmm(m) + '</span>';
      const title = fday(days[0], { day: 'numeric', month: 'short' }) + ' to ' + fday(days[6], { day: 'numeric', month: 'short', year: 'numeric' });
      return head(title, '<button class="btn icon" data-do="week" data-n="-7" aria-label="Week before">' + icon('left') + '</button><button class="btn" data-do="week" data-n="0">Today</button><button class="btn icon" data-do="week" data-n="7" aria-label="Week after">' + icon('right') + '</button>') +
        '<div class="cal"><div class="days"><div class="gap"></div>' + days.map((d, i) => '<button data-day="' + d + '" class="' + (d === d0 ? 'is ' : '') + (d === sel ? 'on' : '') + '" aria-label="' + fday(d, { weekday: 'long', day: 'numeric', month: 'long' }) + '">' + fday(d, { weekday: 'short' }) + '<b class="num">' + +d.slice(8) + '</b></button>').join('') + '</div><div class="grid" style="height:' + H + 'px"><div class="hrs">' + hrs + '</div>' +
        days.map((d, i) => {
          const off = Store.isOff(S, d), m = Store.mins(time(t));
          return '<div class="col ' + (d === sel ? 'on' : '') + '" data-col="' + d + '">' + (off ? '' : S.hours.week[DAYS[i]].map(([a, z]) => '<i class="open" style="top:' + y(Store.mins(a)) + 'px;height:' + (Store.mins(z) - Store.mins(a)) / 60 * PX + 'px"></i>').join('')) + lines +
            (off ? '<span class="offl">' + esc(off.label) + '</span>' : '') +
            blk.filter(k => day(k.start) === d).map(k => '<button class="ev blk" data-block="' + k.id + '" style="' + box(Store.mins(time(k.start)), (Date.parse(k.end) - Date.parse(k.start)) / MIN) + '">Blocked</button>').join('') +
            evs.filter(b => day(b.start) === d).map(b => { const st = statusOf(b, t); return '<button class="ev ' + (st === 'done' || st === 'no-show' ? 'past' : b.payment === 'unpaid' && b.price ? 'un' : '') + '" data-booking="' + b.id + '" style="' + box(Store.mins(time(b.start)), b.minutes) + '" aria-label="' + esc(client(b.clientId).name + ', ' + b.service + ', ' + whenText(b.start)) + '"><em>' + (b.minutes < 40 ? time(b.start) + ' ' : '') + esc(client(b.clientId).name) + '</em>' + (b.minutes >= 40 ? '<span>' + time(b.start) + (b.payment === 'unpaid' && b.price ? ', not paid' : ' ' + esc(b.service)) + '</span>' : '') + '</button>'; }).join('') +
            (d === d0 && m > lo && m < hi ? '<i class="nowl" style="top:' + y(m) + 'px"></i>' : '') + '</div>';
        }).join('') + '</div></div><p class="mute small" style="margin-top:12px">Tap an empty time to book someone in or block it.</p>';
    },

    /* the business report: money, visitors to bookings, what sells, and the payments behind it */
    sales() {
      const d = today(), P = ui.period, step = { month: 1, quarter: 3, year: 12 }[P] || 1, from = addMonths(d, 1 - step), to = addMonths(d, 1), bars = [];
      if (P === 'month') for (let x = from; x < to; x = Store.addDays(x, 1)) { const n = +x.slice(8); bars.push([x, Store.addDays(x, 1), String(n), fday(x, { weekday: 'short', day: 'numeric', month: 'long' }), n === 1 || n % 7 === 0]); }
      else if (P === 'quarter') for (let x = monday(from); x < to; x = Store.addDays(x, 7)) bars.push([x < from ? from : x, Store.addDays(x, 7), fday(x, { day: 'numeric', month: 'short' }), 'Week of ' + fday(x, { day: 'numeric', month: 'long' }), bars.length % 4 === 0]);
      else for (let x = from, i = 0; x < to; x = addMonths(x, 1), i++) bars.push([x, addMonths(x, 1), fday(x, { month: 'short' }), fday(x, { month: 'long', year: 'numeric' }), i % 3 === 2]);
      const t = now(), a0 = at0(from), r = Auto.report(S, a0, t + 1), p0 = at0(addMonths(from, -step)), prev = Auto.report(S, p0, Math.min(a0, p0 + (t - a0))), diff = r.money - prev.money;
      const max = Math.max(1, ...bars.map(b => b[5] = sum(paidIn(at0(b[0]), at0(b[1]))))); ui.bars = bars;
      const list = paidIn(a0, at0(to)), rows = (ui.pay === 'due' ? toRefund().concat(toPay()) : ui.pay === 'refunded' ? S.bookings.filter(b => b.payment === 'refunded') : list).sort((a, b) => (b.paidAt || b.start) < (a.paidAt || a.start) ? -1 : 1); ui.rows = rows;
      const seg = (k, v, opts) => '<div class="seg full">' + opts.map(o => '<button data-set="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
      const pct = (n, of) => of ? (n / of * 100 < 10 ? Math.round(n / of * 1000) / 10 : Math.round(n / of * 100)) + '%' : '\u2013', hb = (label, n, of, note) => '<li><span>' + label + '</span><b class="num">' + n + '</b><i><em style="width:' + (of ? Math.max(1, n / of * 100) : 0) + '%"></em></i><span class="mute small">' + note + '</span></li>';
      const lost = r.visits > 50 ? (r.started < r.visits * .06 ? 'Most visitors leave before they pick a time. Try a stronger first line, or a short intro video.' : r.booked < r.started * .5 ? 'More than half the people who pick a time don\u2019t finish. Check your price and how you take payment.' : 'Once people pick a time, most of them book. More visitors should mean more bookings.') : 'Share your page to see how visitors turn into bookings.';
      const fact = (n, l) => '<li><b class="num">' + n + '</b><span class="mute">' + l + '</span></li>', top = r.kinds[0], big = r.kinds.reduce((m, k) => Math.max(m, k.money), 1);
      return head('Business', seg('period', P, [['month', 'This month'], ['quarter', '3 months'], ['year', '12 months']])) +
        '<div class="biz"><section><p class="big num">' + money(r.money) + '</p><p class="mute">' + (prev.money ? money(Math.abs(diff)) + (diff < 0 ? ' less' : ' more') + ' than the same days before' : plural(r.payments, 'payment')) + (r.refunds ? '. ' + money(r.refunds) + ' refunded' : '') + (r.tax ? '. Includes ' + money(r.tax) + ' ' + S.auto.invoice.tax : '') + '</p>' +
        '<div class="chart" data-chart><div class="bars">' + bars.map((b, i) => '<div class="bar" tabindex="0" role="img" data-bar="' + i + '" aria-label="' + esc(b[3] + ': ' + money(b[5])) + '"><i style="height:' + (b[5] ? Math.max(2, b[5] / max * 100) : 0) + '%"></i></div>').join('') + '</div><div class="xs" aria-hidden="true">' + bars.map(b => '<span class="num ' + (b[4] ? 'k' : '') + '">' + b[2] + '</span>').join('') + '</div></div></section>' +
        '<section class="block"><h2>From visit to booking</h2><ul class="fun">' + hb('Opened your page', r.visits, r.visits, 'visits') + hb('Picked a time', r.started, r.visits, pct(r.started, r.visits) + ' of visits') + hb('Booked', r.booked, r.visits, pct(r.booked, r.visits) + ' of visits') + '</ul><p class="tipline">' + lost + '</p></section>' +
        '<section class="block"><h2>What sells</h2>' + (top ? '<ul class="fun">' + r.kinds.map(k => hb(esc(k.name), money(k.money), 0, plural(k.n, 'session')).replace('width:0%', 'width:' + k.money / big * 100 + '%')).join('') + '</ul>' : '<p class="empty">Nothing sold in this period yet.</p>') + '</section>' +
        '<section class="block wide"><h2>Your clients</h2><ul class="facts3">' + fact(r.clients, r.clients === 1 ? 'paying client' : 'paying clients') + fact(r.clients ? Math.round(r.again / r.clients * 100) + '%' : '\u2013', 'came back') + fact(r.clients ? money(Math.round(r.each)) : '\u2013', 'from each client') + fact(Math.round(r.hours * 10) / 10, 'hours coached') + fact(r.missed, r.missed === 1 ? 'no-show' : 'no-shows') + '</ul></section></div>' +
        '<div class="head" style="margin:34px 0 10px"><h2 class="sub" style="margin:0">Payments</h2>' + (rows.length ? '<button class="text" data-do="csv">Download for your accountant</button>' : '') + '</div>' + seg('pay', ui.pay, [['all', 'Paid'], ['due', 'To sort out'], ['refunded', 'Refunded']]) +
        (rows.length ? '<ul class="feed">' + rows.slice(0, ui.more ? 999 : 12).map(b => '<li><button class="tap" data-booking="' + b.id + '">' + ava(client(b.clientId).name) + '<span><b>' + esc(client(b.clientId).name) + '</b><span class="mute">' + esc(b.service) + ', ' + (ui.pay === 'due' || !b.paidAt ? dayName(day(b.start)) : 'paid ' + dayName(day(b.paidAt)).replace(/^(Today|Tomorrow|Yesterday)/, m => m.toLowerCase())) + '</span></span><b class="num">' + money(b.price) + '</b></button>' + (b.invoice ? '<button class="ico" data-do="invoice" data-id="' + b.id + '" aria-label="Invoice ' + esc(b.invoice.no) + '">' + icon('invoice') + '</button>' : '') + '</li>').join('') + '</ul>' + (rows.length > 12 && !ui.more ? '<button class="text" data-do="more">See all ' + rows.length + '</button>' : '')
          : '<p class="empty">' + ({ all: 'No payments in this period yet.', due: 'Everyone has paid and there\u2019s nothing to refund.', refunded: 'No refunds.' })[ui.pay] + '</p>');
    },

    /* what happens by itself, in the order it happens */
    automations() {
      const a = S.auto, mail = Auto.mailBy(a), meet = Auto.meetBy(a), pays = ['stripe', 'paypal'].some(k => linked(k));
      const need = [[pays, 'Take payment', 'Connect Stripe or PayPal', pays ? 'Clients pay when they book' : 'Until then, clients see your payment link'], [!!meet, 'Make meeting links', 'Connect Google or Zoom', meet ? 'A new ' + (meet === 'google' ? 'Google Meet' : 'Zoom') + ' link each time' : 'Until then, everyone gets the same link'], [!!mail, 'Send emails', 'Connect Gmail or another email', mail ? 'From ' + esc((a.links[mail] || {}).note) : 'Until then, no emails go out'], [!!a.invoice.address, 'Send proper invoices', 'Add your business address', 'Made for every payment']];
      const left = need.filter(n => !n[0]).length; let last = '';
      const steps = Auto.RULES.map(x => { const r = Auto.rule(a, x.k), group = r.at !== last ? (last ? '</ul></li>' : '') + '<li><h2>' + r.at + '</h2><ul class="feed parts">' : ''; last = r.at; const ready = x.k === 'meet' ? meet : mail;
        return group + '<li><button class="tap" data-do="rule" data-k="' + x.k + '"><span><b>' + x.label + '</b><span class="mute">' + (ready || !r.on ? x.sub : x.k === 'meet' ? 'Waiting for Google or Zoom' : 'Waiting for your email') + '</span></span></button><label class="sw"><input type="checkbox" role="switch" data-flip="rule:' + x.k + '"' + (r.on ? ' checked' : '') + ' aria-label="' + x.label + '"></label></li>'; }).join('') + '</ul></li>';
      const log = a.log.slice(0, ui.more ? 200 : 6), what = l => l.kind.startsWith('wa:') ? 'WhatsApp: ' + Auto.RULES.find(r => r.k === l.kind.slice(3)).label.toLowerCase() : l.kind === 'make' ? 'Make.com: ' + l.event : Auto.RULES.find(r => r.k === l.kind).label;
      return '<div class="home">' + head('Automations') + (left ? '<section class="ready"><h2>' + (left === 4 ? 'Four steps, then it runs by itself' : plural(left, 'step') + ' left, then it runs by itself') + '</h2><ul class="feed">' + need.map((n, i) => '<li class="' + (n[0] ? 'ok' : '') + '"><a class="tap" href="' + (i === 3 ? '#settings/invoice' : '#connections') + '"><span class="chk">' + (n[0] ? icon('tick') : '') + '</span><span><b>' + (n[0] ? n[1] : n[2]) + '</b><span class="mute">' + n[3] + '</span></span></a></li>').join('') + '</ul></section>' : '<p class="lead">Everything\u2019s connected. From booking to review, it runs by itself.</p>') +
        '<ol class="flow">' + steps + '</ol><h2 class="sub">What went out</h2>' + (log.length ? '<ul class="feed">' + log.map(l => { const c = client(l.clientId), bad = l.status === 'failed'; return '<li><button class="tap" data-booking="' + l.bookingId + '">' + ava(c.name) + '<span><b>' + esc(what(l)) + '</b><span class="mute">' + esc(c.name) + ', ' + midText(l.at) + '</span>' + (bad ? '<span class="badt">' + esc(l.error) + '</span>' : '') + '</span></button>' + (bad ? '<button class="btn" data-do="again" data-k="' + esc(l.key) + '">Try again</button>' : '<span class="tag ' + (l.status === 'sent' ? 'good">Sent' : 'wait">Sending') + '</span>') + '</li>'; }).join('') + '</ul>' + (a.log.length > 6 && !ui.more ? '<button class="text" data-do="more">See more</button>' : '') : '<p class="empty">Every email and event is listed here once it\u2019s sent.</p>') + '</div>';
    },

    connections(say) {
      const c = (k, ic, name, sub) => { const l = S.auto.links[k] || {}; return '<li><button class="tap" data-do="link" data-k="' + k + '"><span class="ico ' + (l.on ? 'yes' : '') + '">' + icon(ic) + '</span><span><b>' + name + '</b><span class="mute">' + (l.on ? esc(l.note) || 'Connected' : sub) + '</span></span></button>' + (l.on ? (l.wait ? '<span class="tag wait">Waiting</span>' : '<span class="tag good">Connected</span>') : '<button class="btn" data-do="link" data-k="' + k + '">Connect</button>') + '</li>'; };
      const g = linked('google') && linked('zoom'); const msg = say && !['google'].includes(say) ? decodeURIComponent(say) : '';
      return '<div class="home">' + head('Connections') + (msg ? '<p class="err" role="alert">' + esc(msg) + '</p>' : '') + '<h2 class="sub">Get paid</h2><ul class="feed parts">' + c('stripe', 'payment', 'Stripe', 'Cards, Apple Pay and Google Pay') + c('paypal', 'payment', 'PayPal', 'A PayPal button next to the card') + '<li><button class="tap" data-do="link" data-k="paylink"><span class="ico ' + (S.account.paymentLink ? 'yes' : '') + '">' + icon('link') + '</span><span><b>Another payment link</b><span class="mute">' + (S.account.paymentLink ? esc(new URL(S.account.paymentLink).hostname) : 'SumUp, Razorpay or any other') + '</span></span></button>' + (S.account.paymentLink ? '<span class="tag good">Added</span>' : '<button class="btn" data-do="link" data-k="paylink">Add</button>') + '</li></ul><h2 class="sub">Meet clients</h2><ul class="feed parts">' + c('google', 'meet', 'Google', 'Meet links, your calendar and Gmail, in one go') + c('zoom', 'meet', 'Zoom', 'A new Zoom link for every booking') + '</ul>' +
        (g ? '<div class="theme"><b>Make links with</b><div class="seg">' + [['google', 'Google Meet'], ['zoom', 'Zoom']].map(o => '<button data-do="meet-by" data-k="' + o[0] + '" aria-pressed="' + (Auto.meetBy(S.auto) === o[0]) + '">' + o[1] + '</button>').join('') + '</div></div>' : '') +
        '<h2 class="sub">Send messages</h2><ul class="feed parts">' + c('mail', 'mailbox', 'Gmail or other email', 'With an app password, no Google sign-in') + c('whatsapp', 'chat', 'WhatsApp', 'Booking and reminder messages, sent for you') + '</ul><h2 class="sub">Everything else</h2><ul class="feed parts">' + c('make', 'auto', 'Make.com', 'Sheets, WhatsApp, Mailchimp and thousands more') + '</ul></div>';
    },

    clients() {
      return '<div class="home">' + head('Clients') + '<input type="search" data-q placeholder="Search" aria-label="Search clients by name, email or phone" value="' + esc(ui.q) + '"><div data-list>' + clientRows() + '</div></div>';
    },

    notifications() {
      const un = S.notifications.some(n => !n.read); let last = '', out = '';
      S.notifications.forEach(n => {
        const d = day(n.at), g = d === today() || d === Store.addDays(today(), -1) ? dayName(d) : fday(d, { weekday: 'long', day: 'numeric', month: 'long' });
        if (g !== last) { out += (last ? '</ul>' : '') + '<h2 class="sub">' + g + '</h2><ul class="feed">'; last = g; }
        const x = say(n);
        out += '<li><button class="tap ' + (n.read ? '' : 'new') + '" data-note="' + n.id + '"><span class="face">' + ava(client(n.clientId).name) + '<i class="ic ' + n.type + '">' + icon(n.type) + '</i></span><span>' + x.title + '<span class="mute">' + x.detail + '</span></span><span class="mute small num">' + ago(n.at) + '</span>' + (n.read ? '' : '<span class="dot"><span class="vh">Unread</span></span>') + '</button></li>';
      });
      return '<div class="home">' + head('Notifications', un ? '<button class="text" data-do="read-all">Mark all as read</button>' : '') + (out ? out + '</ul>' : '<p class="empty">New bookings, payments, moved and cancelled sessions show up here.</p>') + '</div>';
    },

    /* the coach's profile: what clients see, tap anything to change it */
    page() {
      const p = Types.fill(S.page), m0 = at0(today().slice(0, 7) + '-01'), rated = p.reviews.filter(r => r.stars > 0), avg = rated.length ? (rated.reduce((n, r) => n + r.stars, 0) / rated.length).toFixed(1) : '\u2013';
      const stat = (href, n, l) => '<li><a href="' + href + '"><b class="num">' + n + '</b>' + l + '</a></li>';
      const tiles = '<div class="tiles">' + S.services.map(v => '<button class="tile ' + (v.on ? '' : 'off') + '" data-do="session" data-id="' + v.id + '"><span class="pic">' + (v.image ? '<img src="' + esc(v.image) + '" alt="">' : '<b class="num">' + v.minutes + '<small>min</small></b>') + (v.on ? '' : '<i>Hidden</i>') + '</span><b>' + esc(v.name) + '</b><span class="mute num">' + (v.price ? money(v.price) : 'Free') + ', ' + v.minutes + ' min</span></button>').join('') + '<button class="tile add" data-do="session" data-id=""><span class="pic">' + icon('plus') + '</span><b>New session</b></button></div>';
      const vis = p.sections, row = (k, label, sub, tools) => '<li><button class="tap" data-do="part" data-k="' + k + '"><span><b>' + label + '</b><span class="mute">' + sub + '</span></span></button>' + (tools || '<span class="go" aria-hidden="true">' + icon('right') + '</span>') + '</li>';
      const about = { pains: ['Does this sound like you?', p.pains.length + ' lines'], about: ['About you', esc(p.about) || 'Add a short paragraph'], gains: ['What we\u2019ll work on', p.gains.length + ' points'], sessions: ['Your sessions', p.layout === 'list' ? 'As a list' : 'As a grid'], steps: ['How it works', p.steps.length + ' steps'], reviews: ['Reviews', p.reviews.length ? plural(p.reviews.length, 'review') : 'None yet'], faqs: ['Questions', p.faqs.length + ' answered'] };
      const o = p.offer, parts = '<ul class="feed parts">' + row('top', 'Top of the page', esc(p.line)) + vis.map((k, i) => { const off = p.hidden.includes(k); return row(k, about[k][0], off ? 'Hidden' : about[k][1], '<span class="tools"><button data-do="shift" data-k="' + k + '" data-n="-1" aria-label="Move ' + about[k][0] + ' up"' + (i ? '' : ' disabled') + '>' + icon('up') + '</button><button data-do="shift" data-k="' + k + '" data-n="1" aria-label="Move ' + about[k][0] + ' down"' + (i < vis.length - 1 ? '' : ' disabled') + '>' + icon('down') + '</button><label class="sw"><input type="checkbox" role="switch" data-flip="' + k + '"' + (off ? '' : ' checked') + ' aria-label="Show ' + about[k][0] + '"></label></span>'); }).join('') + '</ul><h2 class="sub">Everywhere</h2><ul class="feed parts">' +
        row('brand', 'Colour and logo', '<i class="sw1" style="background:' + esc(p.brand) + '"></i>' + (p.logo ? 'Logo added' : 'No logo')) + row('foot', 'Header and footer', [p.email && 'Email', p.instagram && 'Instagram', p.facebook && 'Facebook', p.youtube && 'YouTube', p.address && 'Address'].filter(Boolean).join(', ') || 'Add your contact details') + row('offer', 'Offer with a countdown', o.on && o.ends ? o.percent + '% off until ' + fday(o.ends, { day: 'numeric', month: 'short' }) : 'Off') + row('thanks', 'After they book', esc(p.thanks)) + '</ul>';
      return '<div class="split"><div class="me"><div class="mehead">' + '<button data-do="part" data-k="top" aria-label="Change your photo and name">' + mine('xxl') + '</button><ul class="stats">' + stat('#page', S.services.filter(v => v.on).length, 'sessions') + stat('#clients', S.clients.length, 'clients') + stat('#sales', money(Math.round(sum(paidIn(m0, now() + 1)))), 'this month') + '</ul></div><h1>' + esc(S.account.name) + '</h1><p class="mute">' + esc(p.role) + (rated.length ? ', ' + avg + ' stars' : '') + '</p><p class="line1">' + esc(p.line) + '</p>' +
        '<div class="mebtns"><button class="btn" data-do="part" data-k="top">Edit profile</button>' + (wide.matches ? '' : '<button class="btn" data-do="look-full">See my page</button>') + (window.PAGE_HTML ? '' : wide.matches ? '<a class="btn" href="' + esc(pageUrl()) + '" target="_blank" rel="noopener">Open page</a><button class="btn" data-do="copy-link">Copy link</button>' : '<button class="btn icon" data-do="copy-link" aria-label="Copy link to your page">' + icon('link') + '</button>') + '</div>' +
        '<label class="sw live"><span><b>' + (S.page.published ? 'Your page is live' : 'Your page is off') + '</b><span class="mute">' + (S.page.published ? 'Anyone with the link can book' : 'Only you can see it') + '</span></span><input type="checkbox" role="switch" data-flip="published"' + (S.page.published ? ' checked' : '') + '></label>' +
        '<div class="tabs" role="group" aria-label="Show">' + [['sessions', 'Sessions'], ['page', 'Landing page']].map(x => '<button data-set="tab" data-v="' + x[0] + '" aria-pressed="' + (ui.tab === x[0]) + '">' + x[1] + '</button>').join('') + '</div>' + (ui.tab === 'page' ? parts : tiles) + '</div>' +
        (wide.matches ? '<div class="look"><div class="seg">' + [['phone', 'Phone'], ['wide', 'Computer']].map(o => '<button type="button" data-do="look" data-v="' + o[0] + '" aria-pressed="' + ((ui.look || 'phone') === o[0]) + '">' + o[1] + '</button>').join('') + '</div>' + stage(ui.look || 'phone') + '</div>' : '') + '</div>';
    },

    settings() {
      const go = (h, ic, label, sub) => '<li><a class="tap" href="#' + h + '"><span class="ico">' + icon(ic) + '</span><span><b>' + label + '</b><span class="mute">' + sub + '</span></span></a><span class="go" aria-hidden="true">' + icon('right') + '</span></li>';
      const h = S.hours, a = S.account, open = DAYS.filter(d => h.week[d].length), row = (k, ic, label, sub) => '<li><button class="tap" data-do="set" data-k="' + k + '"><span class="ico">' + icon(ic) + '</span><span><b>' + label + '</b><span class="mute">' + sub + '</span></span></button><span class="go" aria-hidden="true">' + icon('right') + '</span></li>';
      return '<div class="home">' + head('Settings') + '<label class="sw live"><span><b>Take new bookings</b><span class="mute">' + (a.takingBookings ? 'Clients can book from your page' : 'Paused. Your page still shows') + '</span></span><input type="checkbox" role="switch" data-flip="taking"' + (a.takingBookings ? ' checked' : '') + '></label><ul class="feed parts">' +
        row('hours', 'clock', 'Working hours', open.length ? open.map(d => d[0].toUpperCase() + d.slice(1)).join(', ') : 'Closed every day') + row('off', 'away', 'Time off', h.timeOff.length ? esc(h.timeOff[0].label) + ', ' + dayName(h.timeOff[0].from) : 'None planned') + row('profile', 'link', 'Contact and links', a.meetingLink ? 'Email, phone, video call link' : 'Add your video call link') + row('cards', 'notifications', 'Notifications', 'What pops up in the corner') + '</ul><h2 class="sub">Runs by itself</h2><ul class="feed parts">' + go('automations', 'auto', 'Automations', 'Emails, reminders and reviews') + go('connections', 'links', 'Connections', Auto.LINKS.filter(linked).length + ' of ' + Auto.LINKS.length + ' connected') + row('invoice', 'invoice', 'Invoices and tax', S.auto.invoice.tax === 'none' ? 'No VAT or GST added' : S.auto.invoice.tax + ' at ' + S.auto.invoice.rate + '%') + '</ul>' +
        '<div class="theme"><b>Appearance</b><div class="seg">' + [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match device']].map(o => '<button data-do="theme" data-v="' + o[0] + '" aria-pressed="' + (Theme.get() === o[0]) + '">' + o[1] + '</button>').join('') + '</div></div></div>';
    }
  };
  const linked = k => !!(S.auto.links[k] && S.auto.links[k].on);
  const wide = matchMedia('(min-width:1081px)');
  const stage = cls => '<div class="stage ' + cls + '" data-stage><iframe title="Preview of your page" data-frame ' + (window.PAGE_HTML ? '' : 'src="page.html?draft"') + '></iframe></div>';

  function clientRows() {
    const q = ui.q.trim().toLowerCase(), t = now();
    const list = S.clients.filter(c => !q || (c.name + ' ' + c.email + ' ' + c.phone.replace(/\s/g, '') + ' ' + c.phone).toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
    if (!list.length) return '<p class="empty">' + (q ? 'No one matches \u201c' + esc(ui.q) + '\u201d.' : 'No clients yet. They\u2019re added when they book, or when you book them in.') + '</p>';
    return '<ul class="feed">' + list.map(c => {
      const b = sorted().filter(b => b.clientId === c.id), nx = b.find(x => x.status === 'booked' && end(x) > t), done = b.filter(x => statusOf(x, t) === 'done'), u = wa(c, words.hello(c)) || mail(c, words.hello(c));
      return '<li><button class="tap" data-client="' + c.id + '">' + ava(c.name) + '<span><b>' + esc(c.name) + '</b><span class="mute">' + (nx ? 'Next: ' + midText(nx.start) : done.length ? 'Last seen ' + dayName(day(done[done.length - 1].start)).replace(/^(Today|Tomorrow|Yesterday)/, m => m.toLowerCase()) : 'No sessions yet') + '</span></span></button>' + (u ? '<a class="ico" href="' + esc(u) + '" target="_blank" rel="noopener" aria-label="Message ' + esc(first(c)) + '">' + icon('chat') + '</a>' : '') + '</li>';
    }).join('') + '</ul>';
  }

  const field = (label, name, val, extra, hint) => '<label class="f"><span>' + label + '</span><input name="' + name + '" value="' + esc(val) + '" ' + (extra || '') + '>' + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
  const sw = (name, onn, label) => '<label class="sw"><input type="checkbox" role="switch" name="' + name + '"' + (onn ? ' checked' : '') + '><span>' + label + '</span></label>';
  const save = '<p class="err" role="alert" hidden></p><button class="btn main">Save</button>';
  const link1 = 'type="url" placeholder="https://"';
  const pic = (k, val, label) => '<div class="shot"><img data-shot="' + k + '" class="' + k + '" alt="" ' + (val ? 'src="' + esc(val) + '"' : 'hidden') + '><div><label class="btn">' + label + '<input class="vh" type="file" accept="image/*" data-photo="' + k + '"></label><button type="button" class="text" data-do="photo-x" data-k="' + k + '"' + (val ? '' : ' hidden') + '>Remove</button></div></div><input type="hidden" name="' + k + '" value="' + esc(val) + '">';
  const area = (label, name, val, extra, hint) => '<label class="f"><span>' + label + '</span><textarea name="' + name + '" ' + (extra || '') + '>' + esc(val) + '</textarea>' + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
  const fold = (label, html) => '<details class="more"><summary>' + label + '</summary>' + html + '</details>';
  const saveBar = '<div class="savebar"><p class="err" role="alert" hidden></p><button class="btn main">Save</button></div>';
  function openSession(id) {
    const v = byId(S.services, id) || { id: '', name: '', minutes: 60, price: '', on: true, includes: [], faqs: [] }, i = S.services.indexOf(v);
    ui.focus = { id: id || 'new' };
    open(ptop(id ? esc(v.name) : 'New session') + '<form data-form="saveSession" data-id="' + esc(id) + '">' + pic('image', v.image, 'Photo') + field('Name', 'name', v.name, 'required maxlength="80" placeholder="First consultation"') + '<div class="pair">' + field('Price (£)', 'price', v.price, 'type="number" min="0" step="0.01" required') + field('Minutes', 'minutes', v.minutes, 'type="number" min="5" max="480" required') + '</div>' +
      field('Who is it for?', 'summary', v.summary, 'maxlength="140" placeholder="You\u2019re tired of starting again every Monday."', 'One line, in their words. It\u2019s the first thing they read.') + area('What happens', 'detail', v.detail, 'maxlength="800"') + area('What they get', 'includes', (v.includes || []).join('\n'), '', 'One on each line.') +
      fold('Video, questions and payment link', field('Intro video', 'video', v.video, link1, 'YouTube, Vimeo or a direct .mp4 link.') + '<p class="lab">Questions about this session</p><div data-list-of="faqs">' + (v.faqs || []).map(faqRow).join('') + '</div><button type="button" class="text" data-do="faq-add">Add a question</button>' + field('Payment link', 'payLink', v.payLink, link1, 'Only needed if card payments aren\u2019t set up.')) +
      sw('on', v.on, 'Show on my page') + saveBar + '</form>' + (id ? '<div class="under">' + (window.PAGE_HTML ? '' : '<button class="text" data-do="copy-link" data-id="' + id + '">Copy link to this session</button>') + (i > 0 ? '<button class="text" data-do="sess-first" data-id="' + id + '">Show it first</button>' : '') + (S.services.length > 1 ? '<button class="text badt" data-do="sess-x" data-id="' + id + '">Delete session</button>' : '') + '</div>' : ''), 'lft');
    sendPreview();
  }
  const rng = (a, z) => '<div class="rng"><input type="time" value="' + a + '" aria-label="Start"><span>to</span><input type="time" value="' + z + '" aria-label="Finish"><button type="button" class="btn icon" data-do="rng-x" aria-label="Remove these hours">' + icon('x') + '</button></div>';
  const LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const pick = (label, name, val, opts) => '<label class="f"><span>' + label + '</span><select name="' + name + '">' + (opts.some(o => o[0] === val) ? opts : opts.concat([[val, String(val)]])).map(o => '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>';
  const CARD = { booking: 'New booking', payment: 'Payment received', moved: 'Client moved a session', cancelled: 'Client cancelled', soon: 'Session starts in 10 minutes', review: 'New review' };
  const faqRow = f => '<div class="item">' + field('Question', 'q', f.q, 'maxlength="120"') + '<label class="f"><span>Answer</span><textarea name="a" rows="2" maxlength="600">' + esc(f.a) + '</textarea></label><button type="button" class="text" data-do="item-x">Remove</button></div>';
  const revRow = r => '<div class="item" data-id="' + esc(r.id) + '" data-mine="' + (r.fromClient ? 1 : '') + '">' + (r.fromClient ? '<p><b>' + esc(r.name) + '</b>, ' + r.stars + ' out of 5</p><p class="mute">' + esc(r.words) + '</p>' + sw('show', !r.hidden, 'Show their words on my page') + '<p class="mute small">Their stars always count, so your rating stays honest.</p>'
    : '<div class="pair">' + field('Client\u2019s name', 'name', r.name, 'maxlength="60"') + '<label class="f"><span>Stars</span><select name="stars">' + [5, 4, 3, 2, 1].map(n => '<option' + (n === r.stars ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label></div><label class="f"><span>What they said</span><textarea name="words" rows="2" maxlength="400">' + esc(r.words) + '</textarea></label><label class="f"><span>Which session was it?</span><select name="serviceId"><option value="">Not sure</option>' + S.services.map(v => '<option value="' + v.id + '"' + (v.id === r.serviceId ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('') + '</select></label>' + field('Or a video link', 'video', r.video, link1, 'YouTube, Vimeo or a direct .mp4 link.') + '<button type="button" class="text" data-do="item-x">Remove</button>') + '</div>';
  /* the page form, as it stands now */
  const cut = v => v.split('\n').map(x => x.trim()).filter(Boolean);
  const rowsOf = (box, k) => $$('[data-list-of=' + k + '] .item', box).map(r => { const g = n => { const x = $('[name=' + n + ']', r); return x ? x.value.trim() : ''; };
    return k !== 'reviews' ? { q: g('q'), a: g('a') } : r.dataset.mine ? Object.assign({}, Types.fill(S.page).reviews.find(x => x.id === r.dataset.id), { hidden: !$('[name=show]', r).checked }) : { id: r.dataset.id, name: g('name'), stars: +g('stars'), words: g('words'), video: g('video'), serviceId: g('serviceId') }; });
  /* each part of the landing page has its own small form */
  const TITLES = { top: 'Edit profile', pains: 'Does this sound like you?', about: 'About you', gains: 'What we\u2019ll work on', sessions: 'Your sessions', steps: 'How it works', reviews: 'Reviews', faqs: 'Questions', brand: 'Colour and logo', offer: 'Offer with a countdown', thanks: 'After they book', foot: 'Header and footer' };
  const PART = {
    top: p => pic('photo', p.photo, 'Change photo') + '<input type="hidden" name="photoPosition" value="' + esc(p.photoPosition) + '">' + field('Name', 'name', S.account.name, 'required maxlength="80"') + field('One line to your clients', 'line', p.line, 'maxlength="80"', 'The first thing they read. Say it the way you\u2019d say it to them.') + '<div class="pair"><label class="f"><span>Type of coach</span><select name="type">' + Object.keys(Types.T).map(k => '<option value="' + k + '"' + (k === p.type ? ' selected' : '') + '>' + Types.T[k].label + '</option>').join('') + '</select></label>' + field('Occupation', 'role', p.role, 'maxlength="60"') + '</div>',
    about: p => area('Your story, in a few lines', 'about', p.about, 'maxlength="320" rows="5"', 'Up to 320 letters.') + field('Experience', 'experience', p.experience, 'maxlength="80" placeholder="8 years of coaching"') + field('Where you work', 'place', p.place, 'maxlength="80" placeholder="Leeds, and online"') + field('Languages', 'languages', p.languages, 'maxlength="80" placeholder="English"'),
    pains: p => area('What your clients are feeling', 'pains', p.pains.join('\n'), 'rows="9"', 'One on each line, up to 6. Use words they\u2019d say themselves.'),
    gains: p => area('What you\u2019ll work on together', 'gains', p.gains.join('\n'), 'rows="7"', 'One on each line, up to 6. Only promise what you can do.'),
    steps: p => '<div data-list-of="steps">' + p.steps.map(faqRow).join('').replace(/<span>Question</g, '<span>Step<').replace(/<span>Answer</g, '<span>What happens<') + '</div>',
    sessions: p => '<fieldset class="two-way"><legend class="lab">Show them as</legend>' + [['grid', 'Grid'], ['list', 'List']].map(l => '<label><input type="radio" name="layout" value="' + l[0] + '"' + (l[0] === p.layout ? ' checked' : '') + '><span>' + l[1] + '</span></label>').join('') + '</fieldset><p class="mute small" style="margin:14px 0 20px">To change a session, tap it on your profile.</p>',
    reviews: p => '<p class="mute small">Ask for one from any finished session. You can also add words or a video a real client gave you.</p><div data-list-of="reviews">' + p.reviews.map(revRow).join('') + '</div><button type="button" class="text" data-do="rev-add">Add a review</button>',
    faqs: p => '<div data-list-of="faqs">' + p.faqs.map(faqRow).join('') + '</div><button type="button" class="text" data-do="faq-add">Add a question</button>',
    brand: p => '<div class="lab">Colour</div><div class="dots">' + ['#012169', '#1a5fb4', '#23606e', '#1f6b43', '#8a3560', '#b3202f', '#c2410c', '#4b3bb3', '#2b2f36'].map(c => '<button type="button" data-do="brand" data-v="' + c + '" style="background:' + c + '" aria-label="Use ' + c + '"></button>').join('') + '<label>Your own<input type="color" name="brand" value="' + esc(p.brand) + '"></label></div><p class="lab">Logo</p>' + pic('logo', p.logo, 'Add a logo'),
    offer: p => sw('offerOn', p.offer.on, 'Run an offer') + '<div class="pair">' + field('Discount (%)', 'percent', p.offer.percent, 'type="number" min="1" max="90"') + field('Last day', 'ends', p.offer.ends, 'type="date"') + '</div><p class="mute small" style="margin-bottom:16px">Your normal price comes back by itself. Don\u2019t restart the same offer again and again: UK law bans countdowns that aren\u2019t real.</p>' + fold('Using payment links?', field('Stripe discount code', 'code', p.offer.code, 'maxlength="40"', 'Make the same discount in Stripe so the price matches there.')),
    foot: p => '<p class="mute small" style="margin-bottom:16px">The menu follows the parts you\u2019ve switched on. Anything you leave empty here stays off the page.</p>' + field('Email clients can write to', 'email', p.email, 'type="email" maxlength="120"') + field('Instagram link', 'instagram', p.instagram, link1) + field('Facebook link', 'facebook', p.facebook, link1) + field('YouTube link', 'youtube', p.youtube, link1) + field('Business address', 'address', p.address, 'maxlength="160"', 'UK businesses selling online need to show one.') + field('Privacy policy link', 'privacy', p.privacy, link1) + field('Terms link', 'terms', p.terms, link1),
    thanks: p => field('What you say after they book', 'thanks', p.thanks, 'maxlength="160"') + sw('whatsapp', p.whatsapp, 'Let people ask me on WhatsApp') + '<p class="mute small" style="margin-bottom:12px">Uses the phone number in Settings.</p>'
  };
  function openPart(k) {
    ui.focus = { key: { top: 'hero', brand: 'hero', offer: 'close', thanks: 'faqs', foot: 'foot' }[k] || k };
    open(ptop(TITLES[k]) + '<form data-form="savePart" data-k="' + k + '">' + PART[k](Types.fill(S.page)) + saveBar + '</form>', 'lft'); sendPreview();
  }
  /* what the open form would change, and the whole page with that change in it */
  function partOf(f) {
    const k = f.dataset.k, v = Object.fromEntries([...new FormData(f)].filter(x => typeof x[1] === 'string').map(x => [x[0], x[1].trim()])), was = Types.T[Types.fill(S.page).type];
    if (k === 'pains' || k === 'gains') return { [k]: cut(v[k]) };
    if (k === 'steps' || k === 'faqs' || k === 'reviews') return { [k]: rowsOf(f, k).filter(x => k === 'reviews' || x.q) };
    if (k === 'offer') return { offer: { on: f.elements.offerOn.checked, percent: +v.percent, ends: v.ends, code: v.code } };
    if (k === 'thanks') return { thanks: v.thanks, whatsapp: f.elements.whatsapp.checked };
    if (k === 'top') ['role', 'line'].forEach(n => { if (v[n] === was[n] || v[n] === Types.T[v.type][n]) v[n] = ''; }); // starter words follow the type
    return v;
  }
  const pageWith = patch => Object.assign({ name: S.account.name }, patch.name && { name: patch.name }, (({ name, ...x }) => Types.fill(Object.assign({}, S.page, x)))(patch));
  const savePage = patch => act('savePage', pageWith(patch));
  const sessionOf = f => { const v = fdata(f); return { id: f.dataset.id, name: v.name, minutes: v.minutes, price: v.price, on: f.elements.on.checked, image: v.image, video: v.video, summary: v.summary, detail: v.detail, includes: cut(v.includes), payLink: v.payLink, faqs: rowsOf(f, 'faqs') }; };
  const withSession = v => byId(S.services, v.id) ? S.services.map(x => x.id === v.id ? v : x) : S.services.concat(v);
  function sendPreview() {
    const fr = $('[data-frame]'); if (!fr || !fr.contentWindow) return;
    const f = $('form', pin), part = f && f.dataset.form === 'savePart', one = f && f.dataset.form === 'saveSession';
    const pf = pageWith(part ? partOf(f) : {}), sv = one && sessionOf(f), list = one ? withSession(Object.assign({}, sv, { id: sv.id || 'new', on: true, name: sv.name || 'New session', minutes: Math.max(5, +sv.minutes || 60), price: +sv.price || 0 })) : S.services;
    const pub = Store.publicView(Object.assign({}, S, { services: list, page: pf, account: Object.assign({}, S.account, { name: pf.name }) }), now()); pub.try = !!window.PAGE_HTML;
    fr.contentWindow.postMessage({ falcoon: 'draft', data: pub, focus: f ? ui.focus : ui.focus && {} }, '*'); if (!f) ui.focus = null;
  }
  function fitPreview() {
    const st = $('[data-stage]'); if (!st) return; const w = st.classList.contains('wide') ? 1280 : 390, k = Math.min(1, st.clientWidth / w), fr = $('[data-frame]');
    fr.style.cssText = 'width:' + w + 'px;height:' + st.clientHeight / k + 'px;transform:scale(' + k + ');left:' + (st.clientWidth - w * k) / 2 + 'px';
  }
  function startPreview() { const fr = $('[data-frame]'); if (!fr) return; if (window.PAGE_HTML) fr.srcdoc = window.PAGE_HTML; fitPreview(); }
  window.addEventListener('resize', fitPreview);
  window.addEventListener('message', async e => {
    const fr = $('[data-frame]'), m = e.data; if (!fr || e.source !== fr.contentWindow || !m) return;
    if (m.falcoon === 'ready') sendPreview();
    if (m.falcoon === 'book' && window.PAGE_HTML) { // the demo file only: a booking made in the preview reaches the dashboard
      try { const r = await act(['event.hold', 'event.checkout', 'event.paid'].includes(m.action) ? m.action : 'event.book', m.payload); fr.contentWindow.postMessage({ falcoon: 'booked', result: r }, '*'); drawSide(); collect(); }
      catch (x) { fr.contentWindow.postMessage({ falcoon: 'booked', error: x.message }, '*'); }
    }
  });
  let pv = 0; const soon = () => { clearTimeout(pv); pv = setTimeout(sendPreview, 180); };
  function readPhoto(file, done, logo) {
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { const k = logo === 'x' ? 1 : logo ? Math.min(1, 480 / im.width, 160 / im.height) : Math.min(1, 800 / Math.min(im.width, im.height), 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); done(logo ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .82)); };
    im.onerror = () => { URL.revokeObjectURL(u); tell('That file isn\u2019t a photo we can read'); };
    im.src = u;
  }
  const set = {
    profile() {
      const a = S.account;
      return '<form data-form="saveProfile">' + field('Your name', 'name', a.name, 'required autocomplete="name"') + field('Business name', 'business', a.business) + field('Email', 'email', a.email, 'type="email"') + field('Phone', 'phone', a.phone, 'type="tel"') + field('Video call link', 'meetingLink', a.meetingLink, link1, 'Your Google Meet or Zoom link. The Join button opens it.') + field('Payment link', 'paymentLink', a.paymentLink, link1, 'From Stripe or PayPal. Added when you ask someone to pay.') + saveBar + '</form>';
    },
    hours() {
      const h = S.hours;
      return '<form data-form="saveHours">' + DAYS.map((d, i) => '<div class="day" data-d="' + d + '"><span class="sw">' + LONG[i] + '</span><div class="times">' + h.week[d].map(r => rng(r[0], r[1])).join('') + '<span class="none"' + (h.week[d].length ? ' hidden style="display:none"' : '') + '>Closed</span></div><button type="button" class="text" data-do="rng-add">Add hours</button></div>').join('') + '<div style="height:20px"></div>' +
        pick('Gap between sessions', 'gap', h.gap, [[0, 'None'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [30, '30 min']]) + pick('Shortest notice', 'noticeHours', h.noticeHours, [[1, '1 hour'], [4, '4 hours'], [12, '12 hours'], [24, '1 day'], [48, '2 days']]) + pick('How far ahead', 'aheadDays', h.aheadDays, [[14, '2 weeks'], [30, '1 month'], [60, '2 months'], [90, '3 months']]) + saveBar + '</form>';
    },
    off() {
      const h = S.hours;
      return  (h.timeOff.length ? '<ul class="lines">' + h.timeOff.map(o => '<li class="row" style="justify-content:space-between"><span><b>' + esc(o.label) + '</b><br><span class="mute">' + dayName(o.from) + (o.to !== o.from ? ' to ' + dayName(o.to) : '') + '</span></span><button class="text" data-do="off-x" data-id="' + o.id + '">Remove</button></li>').join('') + '</ul>' : '<p class="mute">No time off planned.</p>') +
        '<form data-form="addTimeOff" style="margin-top:16px"><div class="pair">' + field('From', 'from', '', 'type="date" required') + field('To', 'to', '', 'type="date" required') + '</div>' + field('Label', 'label', '', 'placeholder="Holiday"') + '<p class="err" role="alert" hidden></p><button class="btn main">Add time off</button></form>';
    },
    cards: () => '<form data-form="saveCards"><p class="mute" style="margin-bottom:12px">Everything is kept in Notifications. Choose what also pops up in the corner.</p>' + Object.keys(CARD).map(k => sw(k, S.account.cards[k] !== false, CARD[k])).join('') + saveBar + '</form>'
  };
  set.invoice = () => { const i = S.auto.invoice, taxed = i.tax !== 'none'; return '<form data-form="saveInvoice"><p class="mute" style="margin-bottom:14px">Every payment gets its own numbered invoice. You don\u2019t have to do anything.</p>' + sw('on', i.on, 'Make invoices for me') + field('Name on the invoice', 'legal', i.legal, 'maxlength="120" placeholder="' + esc(S.account.business || S.account.name) + '"', 'Your own name, or your registered company name.') + area('Business address', 'address', i.address, 'rows="3" maxlength="300"') +
    '<fieldset class="two-way tax"><legend class="lab">Do you charge tax?</legend>' + [['none', 'No'], ['VAT', 'VAT (UK)'], ['GST', 'GST']].map(o => '<label><input type="radio" name="tax" value="' + o[0] + '"' + (o[0] === i.tax ? ' checked' : '') + '><span>' + o[1] + '</span></label>').join('') + '</fieldset><p class="mute small" style="margin:10px 0 16px">Not registered for VAT or GST? Choose No. If you\u2019re not sure, ask an accountant before you switch it on.</p><div data-tax' + (taxed ? '' : ' hidden') + '><div class="pair">' + field('Tax number', 'taxNo', i.taxNo, 'maxlength="30"') + field('Rate (%)', 'rate', i.rate, 'type="number" min="0" max="50" step="0.1"') + '</div><p class="mute small" style="margin-bottom:16px">Your prices already include it. A \u00a360 session stays \u00a360.</p></div>' + fold('Invoice numbers', field('Starts with', 'prefix', i.prefix, 'maxlength="12"', 'The next one is ' + esc(i.prefix) + String(i.next).padStart(4, '0') + '.')) + saveBar + '</form>' + '<div class="under"><button class="text" data-do="invoice" data-id="">See the latest invoice</button></div>'; };
  function openInvoice(id, credit) {
    const b = id ? byId(S.bookings, id) : S.bookings.filter(b => b.invoice).sort((x, y) => x.invoice.at < y.invoice.at ? 1 : -1)[0]; if (!b || !b.invoice) return tell('Your first invoice appears after your first payment');
    open(ptop(credit ? 'Credit note ' + esc(b.credit.no) : 'Invoice ' + esc(b.invoice.no), esc(client(b.clientId).name)) + '<div class="paper"><iframe title="Invoice" data-paper></iframe></div><div class="acts"><button class="btn main" data-do="print">Save as PDF or print</button>' + (Api.saves ? '<button class="btn" data-do="copy" data-v="' + esc(new URL('invoice/' + b.invoice.key + (credit ? '?credit=1' : ''), location.href.split(/[?#]/)[0]).href) + '">Copy link</button>' : '') + (b.credit ? '<button class="btn wide" data-do="invoice" data-id="' + b.id + '" data-credit="' + (credit ? '' : 1) + '">' + (credit ? 'See the invoice' : 'See the credit note') + '</button>' : '') + '</div>', 'full');
    $('[data-paper]').srcdoc = Auto.invoice(S, b, credit).replace('</style>', 'button{display:none}main{padding:26px 22px}</style>');
  }
  /* one step: its words, and exactly what the client gets */
  function openRule(k) {
    const r = Auto.rule(S.auto, k), b = S.bookings.find(b => statusOf(b, now()) === 'upcoming' && b.price) || S.bookings[S.bookings.length - 1];
    if (k === 'meet') return open(ptop(r.label) + '<p style="margin-bottom:18px">When someone books, a new link is made and put in their confirmation, your calendar and this dashboard. If the session moves, the meeting moves too. If it\u2019s cancelled, the meeting goes.</p><a class="btn main full" href="#connections">' + (Auto.meetBy(S.auto) ? 'Change how links are made' : 'Connect Google or Zoom') + '</a>');
    open(ptop(r.label, r.at) + '<form data-form="saveRule" data-k="' + k + '">' + field('Subject', 'subject', r.subject, 'maxlength="140" required') + area('Message', 'body', r.body, 'rows="9" maxlength="2000"', '{name}, {session}, {date} and {time} fill themselves in.') + '<p class="lab">What they get</p><div class="paper mailp"><iframe title="The email" data-mail></iframe></div>' + saveBar + '</form>');
    showMail();
  }
  function showMail() {
    const f = $('[data-form=saveRule]'); if (!f) return; const b = S.bookings.find(b => statusOf(b, now()) === 'upcoming' && b.price) || S.bookings[S.bookings.length - 1], fr = $('[data-mail]'); if (!b) { fr.parentNode.hidden = true; return; }
    const k = f.dataset.k, a = Object.assign({}, S.auto, { rules: Object.assign({}, S.auto.rules, { [k]: { subject: f.elements.subject.value, body: f.elements.body.value } }) });
    fr.srcdoc = Auto.mail(Object.assign({}, S, { auto: a, page: Types.fill(S.page), bookings: [Object.assign({}, b, { reviewKey: 'x' }, k === 'unpaid' && { payment: 'unpaid' })] }), { kind: k, bookingId: b.id, clientId: b.clientId }, 'https://example.com').html.replace('padding:28px 12px', 'padding:12px').replace('<body', '<base target="_blank"><body');
  }
  /* connecting an account: short steps, then the boxes to fill in */
  const LINK = {
    stripe: ['Stripe', ['Sign in to Stripe and open Developers, then API keys.', 'Copy the two keys here. Start with the test keys, then swap to live.'], () => field('Publishable key', 'pk', '', 'required autocomplete="off" placeholder="pk_test_"') + field('Secret key', 'sk', '', 'required type="password" autocomplete="off" placeholder="sk_test_"', 'Kept on your server. Never shown again.'), 'Clients pay by card inside the booking window. Refunds go back to their card from here.'],
    paypal: ['PayPal', ['Open developer.paypal.com, then Apps and Credentials.', 'Create an app and copy its client ID and secret.'], () => field('Client ID', 'id', '', 'required autocomplete="off"') + field('Secret', 'secret', '', 'required type="password" autocomplete="off"', 'Kept on your server. Never shown again.') + sw('live', false, 'These are live keys'), 'Adds a PayPal button to your booking window.'],
    zoom: ['Zoom', ['Open marketplace.zoom.us, then Develop, Build App, Server-to-Server OAuth.', 'Under Scopes, add create, update and delete a meeting.', 'Activate the app and copy its three codes.'], () => field('Account ID', 'account', '', 'required autocomplete="off"') + field('Client ID', 'id', '', 'required autocomplete="off"') + field('Client secret', 'secret', '', 'required type="password" autocomplete="off"', 'Kept on your server. Never shown again.'), 'Makes a new Zoom link for every booking.'],
    mail: ['Gmail or other email', ['For Gmail, turn on 2-Step Verification.', 'Open myaccount.google.com/apppasswords and make an app password.', 'Paste it here. Don\u2019t use your normal password.'], () => field('Email address', 'user', S.account.email, 'required type="email"') + field('App password', 'pass', '', 'required type="password" autocomplete="off"', 'Kept on your server. Never shown again.') + fold('Not using Gmail?', field('Mail server', 'host', 'smtp.gmail.com', '', 'Ask your email provider for the SMTP server. It needs to use port 465.')), 'Sends confirmations and reminders from your own address.'],
    whatsapp: ['WhatsApp', ['Open developers.facebook.com, create a business app and add WhatsApp to it.', 'Add your business number. It can\u2019t stay in the normal WhatsApp app unless Meta offers you both.', 'Copy the two IDs and a permanent access token here.'], () => field('Phone number ID', 'phone', '', 'required inputmode="numeric" autocomplete="off"') + field('WhatsApp Business account ID', 'waba', '', 'required inputmode="numeric" autocomplete="off"') + field('Access token', 'token', '', 'required type="password" autocomplete="off"', 'Kept on your server. Never shown again.'), 'Sends the confirmation and both reminders on WhatsApp to clients who tick the box when they book. We send the messages to Meta for approval for you. Meta charges for some messages.'],
    make: ['Make.com', ['In Make, start a scenario with Webhooks, Custom webhook.', 'Copy its address and paste it here. We send a test straight away.', 'Add what should happen next: a row in Google Sheets, a WhatsApp message, a Mailchimp contact.'], () => field('Webhook address', 'url', '', 'required type="url" placeholder="https://hook.eu2.make.com/"'), 'We tell Make when someone books, pays, moves, cancels, gets a refund or finishes a session. Zapier webhooks work too.']
  };
  async function openLink(k) {
    if (k === 'paylink') return open(ptop('Another payment link') + '<p style="margin-bottom:16px">Clients see this after they book when Stripe and PayPal aren\u2019t connected. It also goes in payment reminders. You mark these as paid yourself.</p><form data-form="savePayLink">' + field('Payment link', 'url', S.account.paymentLink, link1, 'Leave it empty to remove it.') + saveBar + '</form>');
    const l = S.auto.links[k] || {}, name = k === 'google' ? 'Google' : LINK[k][0];
    if (l.on) return open(ptop(name, 'Connected') + '<p style="margin-bottom:18px">' + esc(l.note) + '</p><button class="btn bad full" data-do="unlink" data-k="' + k + '">Disconnect</button>');
    if (k === 'google') { const can = window.COACH_DATA || (await Api.can()).google; return open(ptop('Google') + '<p style="margin-bottom:14px">Sign in once and three things run by themselves:</p><ul class="ticks">' + ['A new Meet link for every booking', 'Sessions added to your Google Calendar', 'Confirmations and reminders sent from your Gmail'].map(x => '<li>' + icon('tick') + x + '</li>').join('') + '</ul>' + (can ? (window.COACH_DATA ? '<button class="btn main full" data-do="try-link" data-k="google">Continue with Google</button>' : '<a class="btn main full" href="connect/google">Continue with Google</a>') + '<p class="mute small" style="margin-top:12px">Tick both boxes on Google\u2019s page. We can\u2019t read your emails.</p>' : '<p class="ask" style="margin-top:0">Google sign-in isn\u2019t switched on for this server yet. Until it is, use \u201cGmail or other email\u201d for emails and Zoom for links.</p>')); }
    const L = LINK[k]; open(ptop(name) + '<p style="margin-bottom:14px">' + L[3] + '</p><ol class="how2">' + L[1].map(x => '<li>' + x + '</li>').join('') + '</ol><form data-form="link" data-k="' + k + '" autocomplete="off">' + L[2]() + '<div class="savebar"><p class="err" role="alert" hidden></p><button class="btn main">Connect ' + name.replace(' or other email', '') + '</button></div></form>');
  }
  const openSet = k => open(ptop({ invoice: 'Invoices and tax', profile: 'Contact and links', hours: 'Working hours', off: 'Time off', cards: 'Notifications' }[k]) + set[k]());

  /* ---- what a notification says ---- */
  function say(n) {
    const c = client(n.clientId), b = byId(S.bookings, n.bookingId) || { service: 'Session', price: 0, start: n.start || n.at, payment: '' }, who = '<b>' + esc(c.name) + '</b>', at = midText(n.start || b.start);
    return {
      booking: { title: who + ' booked a session', detail: esc(b.service) + ', ' + at },
      payment: { title: who + ' paid ' + money(b.price), detail: esc(b.service) + ', ' + at },
      moved: { title: who + ' moved a session', detail: 'From ' + midText(n.from || b.start) + ' to ' + at },
      cancelled: { title: who + ' cancelled', detail: esc(b.service) + ', ' + at + (b.payment === 'paid' ? '. ' + money(b.price) + ' to refund' : '') },
      review: { title: who + ' left a review', detail: (n.stars || 0) + ' out of 5 stars, ' + esc(b.service).toLowerCase() },
      soon: { title: who + ' is up next', detail: esc(b.service) + ' at ' + time(n.start || b.start) }
    }[n.type];
  }

  /* ---- bottom right: one card at a time, stepped through, never a pile ---- */
  let queue = [], hideT = 0, saidT = 0, said = '';
  const shownAt = { get() { try { return localStorage.getItem('falcoon-shown') || ''; } catch (e) { return this.v || ''; } }, set(v) { this.v = v; try { localStorage.setItem('falcoon-shown', v); } catch (e) {} } };
  function collect() {
    const from = shownAt.get(), fresh = S.notifications.filter(n => !n.read && n.at > from && S.account.cards[n.type] !== false);
    if (S.notifications[0] && S.notifications[0].at > from) shownAt.set(S.notifications[0].at);
    queue = queue.filter(id => { const n = byId(S.notifications, id); return n && !n.read; });
    if (fresh.length) { queue = fresh.map(n => n.id).concat(queue).slice(0, 5); }
    drawCorner(!!fresh.length);
  }
  function drawCorner(restart) {
    const hide = !queue.length || location.hash.startsWith('#notifications') || panel.open;
    let html = '';
    if (!hide) {
      const n = byId(S.notifications, queue[0]), x = say(n), b = byId(S.bookings, n.bookingId), join = n.type === 'soon' && b && joinLink(b);
      html = '<section class="card" aria-label="Notification"><button class="tap" data-note="' + n.id + '"><span class="face">' + ava(client(n.clientId).name) + '<i class="ic ' + n.type + '">' + icon(n.type) + '</i></span><span>' + x.title + '<span class="mute">' + x.detail + '</span></span></button>' + (join ? ext(join, 'Join', 'main') : '') + '<button class="x" data-do="card-x" aria-label="Close">' + icon('x') + '</button>' + (queue.length > 1 ? '<a class="text" href="#notifications">' + plural(queue.length - 1, 'more notification') + '</a>' : '') + '</section>';
    }
    if (said) html += '<p class="said">' + esc(said) + '</p>';
    if (corner.dataset.h !== html) { corner.dataset.h = html; corner.innerHTML = html; }
    if (restart || hide) { clearTimeout(hideT); if (!hide) wait(); }
  }
  const wait = () => { clearTimeout(hideT); hideT = setTimeout(() => { if (corner.matches(':hover') || corner.contains(document.activeElement)) return wait(); queue = []; drawCorner(); }, 10000); };
  function tell(t) { said = t; drawCorner(); clearTimeout(saidT); saidT = setTimeout(() => { said = ''; drawCorner(); }, 3500); }

  /* ---- side panel ---- */
  const ptop = (t, sub) => '<div class="ptop"><div><h2 id="panel-t">' + t + '</h2>' + (sub ? '<p class="mute">' + sub + '</p>' : '') + '</div><button class="btn icon" data-do="close" aria-label="Close">' + icon('x') + '</button></div>';
  function open(html, cls) { panel.className = 'panel ' + (cls || ''); pin.innerHTML = html; if (!panel.open) panel.showModal(); panel.scrollTop = 0; drawCorner(); }
  const byCard = b => /^pi_/.test(b.stripeId || '') || !!b.captureId;
  const autoMail = (b, k) => { const c = client(b.clientId); return !!(c.email && Auto.mailBy(S.auto) && Auto.rule(S.auto, k).on); };
  function openBooking(id, after) {
    const b = byId(S.bookings, id); if (!b) return tell('That booking no longer exists');
    const c = client(b.clientId), st = statusOf(b, now()), live = st === 'upcoming' || st === 'now', due = b.payment === 'unpaid' && b.price > 0 && b.status !== 'cancelled', refund = b.payment === 'paid' && b.status === 'cancelled';
    let ask = '';
    if ((after === 'moved' || after === 'cancelled' || after === 'booked') && autoMail(b, { booked: 'confirm' }[after] || after)) ask = '<div class="ask"><p style="margin:0">' + ({ moved: 'Moved. ', cancelled: 'Cancelled. ', booked: 'Booked. ' })[after] + 'An email is on its way to ' + esc(first(c)) + '.</p></div>';
    else if (after === 'moved' || after === 'cancelled' || after === 'booked') ask = '<div class="ask"><p>' + ({ moved: 'Moved. ', cancelled: 'Cancelled. ', booked: 'Booked. ' })[after] + esc(first(c)) + ' hasn\u2019t been told yet.</p>' + (message(c, after, b, 'main') || '<p class="mute">Add a phone number or email to message them from here.</p>') + '</div>';
    if (after === 'review') ask = '<div class="ask"><p>Send ' + esc(first(c)) + ' a link to leave stars and a few words. It shows on your page once they send it.</p>' + (message(c, 'review', b, 'main') || '<p class="mute">Add a phone number or email to message them from here.</p>') + '</div>';
    if (after === 'cancel') ask = '<div class="ask"><p>Cancel this session?' + (b.payment === 'paid' && b.price ? (byCard(b) ? ' You can refund ' + money(b.price) + ' in one tap after.' : ' You\u2019ll need to refund ' + money(b.price) + ' yourself.') : '') + '</p><div class="row"><button class="btn bad" data-act="cancelBooking" data-id="' + b.id + '" data-then="cancelled">Yes, cancel it</button><button class="btn" data-booking="' + b.id + '">Keep it</button></div></div>';
    if (after === 'refund') ask = byCard(b) ? '<div class="ask"><p>Send ' + money(b.price) + ' back to ' + esc(first(c)) + '? It goes to the ' + (b.captureId ? 'PayPal account' : 'card') + ' they paid with and can\u2019t be undone.</p><div class="row"><button class="btn main" data-do="pay-back" data-id="' + b.id + '">Refund ' + money(b.price) + '</button><button class="btn" data-booking="' + b.id + '">Not yet</button></div></div>'
      : '<div class="ask"><p>This one wasn\u2019t paid through your booking page, so send the ' + money(b.price) + ' back yourself first. This only updates your records.</p><div class="row"><button class="btn main" data-act="markRefunded" data-id="' + b.id + '" data-say="Marked as refunded">Yes, it\u2019s refunded</button><button class="btn" data-booking="' + b.id + '">Not yet</button></div></div>';
    const btns = ask && (after === 'cancel' || after === 'refund') ? '' : '<div class="acts">' + (live ? ext(joinLink(b), 'Join', 'main wide') : '') +
      (due ? message(c, 'unpaid', b, 'wide').replace('>WhatsApp ', '>Ask for payment on WhatsApp, ').replace('>Email ', '>Ask for payment by email, ').replace(/, [^<]*<\/a>/, '</a>') + '<button class="btn wide" data-act="markPaid" data-id="' + b.id + '" data-say="Marked as paid">Mark as paid</button>' : '') +
      (refund ? '<button class="btn main wide" data-do="refund" data-id="' + b.id + '">' + (byCard(b) ? 'Refund ' + money(b.price) : 'Mark as refunded') + '</button>' : '') + (b.wa && b.status === 'booked' ? '<button class="btn wide" data-act="stopWhatsapp" data-id="' + b.id + '" data-say="No more WhatsApp messages">Stop WhatsApp messages</button>' : '') + (b.invoice ? '<button class="btn wide" data-do="invoice" data-id="' + b.id + '"' + (b.credit ? ' data-credit="1"' : '') + '>' + (b.credit ? 'Credit note' : 'Invoice') + '</button>' : b.payment === 'paid' && b.price ? '<button class="btn wide" data-act="makeInvoice" data-id="' + b.id + '" data-say="Invoice made">Make an invoice</button>' : '') +
      (after ? '' : (due ? '' : message(c, 'hello', b))) + (after || due ? '' : ext(mail(c, words.hello(c)), 'Email')) +
      (b.status === 'booked' && st !== 'done' ? '<button class="btn" data-do="move" data-id="' + b.id + '">Move</button><button class="btn bad" data-do="cancel" data-id="' + b.id + '">Cancel</button>' : '') +
      (st === 'done' && !after ? b.reviewed ? '' : '<button class="btn wide" data-do="review" data-id="' + b.id + '">Ask for a review</button>' : '') +
      (st === 'done' || st === 'now' ? '<button class="btn wide" data-act="noShow" data-on="1" data-id="' + b.id + '" data-say="Marked as a no-show">They didn\u2019t show up</button>' : '') +
      (st === 'no-show' ? '<button class="btn wide" data-act="noShow" data-id="' + b.id + '" data-say="Changed back">They did show up</button>' : '') + '</div>';
    open(ptop(esc(b.service), '<button class="text" data-client="' + c.id + '" style="min-height:32px">' + esc(c.name) + '</button>') +
      '<div class="row">' + stTag(b) + payTag(b) + '</div><dl class="facts"><dt>When</dt><dd>' + fday(day(b.start), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '<br>' + time(b.start) + ' to ' + time(end(b)) + '</dd><dt>Price</dt><dd>' + money(b.price) + (b.payment === 'paid' ? ', paid ' + dayName(day(b.paidAt)).replace(/^(Today|Tomorrow|Yesterday)/, m => m.toLowerCase()) : '') + '</dd>' + (c.phone ? '<dt>Phone</dt><dd>' + esc(c.phone) + '</dd>' : '') + (c.email ? '<dt>Email</dt><dd>' + esc(c.email) + '</dd>' : '') + '</dl>' + btns + ask);
  }
  function openClient(id) {
    const c = byId(S.clients, id); if (!c) return;
    const l = sorted().filter(b => b.clientId === id).reverse();
    open(ptop(esc(c.name), 'Client since ' + fmt(c.since, { month: 'long', year: 'numeric' })) + '<div class="acts">' + ext(wa(c, words.hello(c)), 'WhatsApp') + ext(mail(c, words.hello(c)), 'Email') + (c.phone ? '<a class="btn" href="tel:' + esc(c.phone.replace(/\s/g, '')) + '">Call</a>' : '') + '<button class="btn main" data-do="new" data-client-id="' + c.id + '">Book in</button></div>' +
      '<hr><form data-form="saveNote" data-id="' + c.id + '"><label class="f"><span>Private note</span><textarea name="note">' + esc(c.note) + '</textarea><small>Only you see this.</small></label><button class="btn">Save note</button></form><hr><h2>' + plural(l.length, 'booking') + '</h2><ul class="lines">' +
      l.map(b => '<li><button class="line" style="grid-template-columns:minmax(0,1fr) auto" data-booking="' + b.id + '"><span><b>' + esc(b.service) + '</b><span class="mute num">' + whenText(b.start) + '</span></span>' + (b.status !== 'booked' && !(b.payment === 'paid' && b.status === 'cancelled') ? stTag(b) : payTag(b)) + '</button></li>').join('') + '</ul>');
  }
  /* booking someone in, moving a session, tapping an empty time */
  function timePick(d, minutes, chosen, ignore) {
    const list = Store.openTimes(S, d, minutes, now(), ignore);
    if (chosen && !list.includes(chosen)) { const t = Store.toTs(d, chosen, tz()); if (t > now() && !Store.clash(S, t, t + minutes * MIN, ignore)) list.push(chosen); }
    list.sort();
    return '<label class="f"><span>Day</span><input type="date" name="day" value="' + d + '" min="' + today() + '" required></label><div class="f" role="group" aria-label="Time"><span class="lab">Time</span>' + (list.length ? '<div class="slots">' + list.map(x => '<label><input type="radio" name="time" value="' + x + '" required' + (x === chosen ? ' checked' : '') + '><span>' + x + '</span></label>').join('') + '</div>' : '<p class="mute">No free times this day. Try another.</p>') + '</div>';
  }
  function openNew(o) {
    o = o || {}; const list = S.services.filter(s => s.on); if (!list.length) return tell('Turn on a session in Settings first');
    const d = o.day || today(), people = S.clients.slice().sort((a, b) => a.name.localeCompare(b.name));
    open(ptop('Book someone in') + '<form data-form="addBooking"><label class="f"><span>Client</span><select name="clientId"><option value="">New client</option>' + people.map(c => '<option value="' + c.id + '"' + (c.id === o.clientId ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></label><div data-newc' + (o.clientId ? ' hidden' : '') + '>' + field('Name', 'name', '', 'autocomplete="off"') + '<div class="pair">' + field('Phone', 'phone', '', 'type="tel" autocomplete="off"') + field('Email', 'email', '', 'type="email" autocomplete="off"') + '</div></div><label class="f"><span>Session</span><select name="serviceId">' + list.map(s => '<option value="' + s.id + '">' + esc(s.name) + ', ' + s.minutes + ' min, ' + money(s.price) + '</option>').join('') + '</select></label><div data-times data-chosen="' + (o.time || '') + '">' + timePick(d, list[0].minutes, o.time) + '</div>' + sw('paid', false, 'Already paid') + '<p class="err" role="alert" hidden></p><button class="btn main" style="width:100%;margin-top:8px">Book in</button></form>');
  }
  function openCreate() {
    const row = (d, ic, label, sub, more) => '<li><button class="tap" data-do="' + d + '" ' + (more || '') + '><span class="ico">' + icon(ic) + '</span><span><b>' + label + '</b><span class="mute">' + sub + '</span></span></button></li>';
    open(ptop('Create') + '<ul class="feed">' + row('new', 'booking', 'Booking', 'Book someone in yourself') + row('block-new', 'clock', 'Blocked time', 'Keep an hour or more free') + row('session', 'page', 'Session', 'Something new to sell', 'data-id=""') + row('part', 'offer', 'Offer', 'A discount with an end date', 'data-k="offer"') + '<li><a class="tap" href="#connections"><span class="ico">' + icon('links') + '</span><span><b>Connection</b><span class="mute">Payments, WhatsApp, email, Zoom and more</span></span></a></li>' + row('ask-list', 'review', 'Review request', 'Send a client a link to leave stars') + '</ul>');
  }
  function openBlock() {
    open(ptop('Block time') + '<form data-form="block">' + field('Day', 'day', today(), 'type="date" required min="' + today() + '"') + '<div class="pair">' + field('From', 'time', '09:00', 'type="time" required') + '<label class="f"><span>For</span><select name="len"><option value="30">30 min</option><option value="60" selected>1 hour</option><option value="120">2 hours</option><option value="240">4 hours</option></select></label></div><p class="err" role="alert" hidden></p><button class="btn main full">Block time</button></form>');
  }
  function openAskList() {
    const l = sorted().filter(b => statusOf(b, now()) === 'done' && !b.reviewed).reverse().slice(0, 12);
    open(ptop('Ask for a review') + (l.length ? '<ul class="feed">' + l.map(b => '<li><button class="tap" data-do="review" data-id="' + b.id + '">' + ava(client(b.clientId).name) + '<span><b>' + esc(client(b.clientId).name) + '</b><span class="mute">' + esc(b.service) + ', ' + midText(b.start) + '</span></span></button></li>').join('') + '</ul>' : '<p class="empty">When a session is finished, you can ask for a review here.</p>'));
  }
  function openMove(id) {
    const b = byId(S.bookings, id);
    open(ptop('Move session', esc(client(b.clientId).name) + ', now ' + midText(b.start)) + '<form data-form="moveBooking" data-id="' + id + '"><div data-times data-min="' + b.minutes + '" data-ignore="' + id + '">' + timePick(day(b.start), b.minutes, '', id) + '</div><p class="err" role="alert" hidden></p><div class="row"><button class="btn main">Move session</button><button type="button" class="btn" data-booking="' + id + '">Back</button></div></form>');
  }
  function openSlot(d, t) {
    const past = Store.toTs(d, t, tz()) <= now(), len = [['30', '30 min'], ['60', '1 hour'], ['120', '2 hours'], ['240', '4 hours']];
    if (past) return tell('That time has passed');
    open(ptop(whenDay(d) + ', ' + t) + '<button class="btn main" style="width:100%" data-do="new" data-day="' + d + '" data-time="' + t + '">Book someone in</button><hr><form data-form="block" data-day="' + d + '" data-time="' + t + '"><label class="f"><span>Or block this time for</span><select name="len">' + len.map(l => '<option value="' + l[0] + '"' + (l[0] === '60' ? ' selected' : '') + '>' + l[1] + '</option>').join('') + '</select></label><p class="err" role="alert" hidden></p><button class="btn">Block time</button></form>');
  }
  const whenDay = d => fday(d, { weekday: 'long', day: 'numeric', month: 'long' });

  /* ---- drawing and saving ---- */
  const NAV = [['today', 'Home'], ['calendar', 'Calendar'], ['clients', 'Clients'], ['sales', 'Business'], ['automations', 'Automations'], ['connections', 'Connections'], ['notifications', 'Notifications'], ['page', 'Profile'], ['settings', 'Settings']];
  const route = () => { const h = location.hash.slice(1), i = h.indexOf('/'), p = i < 0 ? h : h.slice(0, i), t = i < 0 ? undefined : h.slice(i + 1); return [view[p] ? p : 'today', t]; };
  function drawSide() {
    const r = route()[0], un = S.notifications.filter(n => !n.read).length;
    const count = un ? '<span class="count">' + un + '<span class="vh"> unread</span></span>' : '', name = esc(S.account.business || S.account.name);
    const item = n => '<a href="#' + n[0] + '" class="n-' + n[0] + '"' + (n[0] === r ? ' aria-current="page"' : '') + '>' + (n[0] === 'page' ? mine('sm') : icon({ sales: 'business', automations: 'auto', connections: 'links' }[n[0]] || n[0])) + '<span>' + n[1] + '</span>' + (n[0] === 'notifications' ? count : '') + '</a>';
    side.innerHTML = '<a class="who" href="#today">' + name + '</a>' + NAV.slice(0, 2).map(item).join('') + '<button class="make" data-do="create"><i>' + icon('plus') + '</i><span>Create</span></button>' + NAV.slice(2).map(item).join('') + (Api.saves ? '' : '<p class="where mute small">' + (window.COACH_DATA ? 'Preview. Changes reset when you reload.' : 'Changes are saved in this browser only') + '</p>');
    bar.innerHTML = (r === 'settings' ? '<a class="ico" href="#page" aria-label="Back to your profile">' + icon('left') + '</a>' : r === 'connections' || r === 'automations' ? '<a class="ico" href="#settings" aria-label="Back to settings">' + icon('left') + '</a>' : r === 'sales' ? '<a class="ico" href="#today" aria-label="Back to home">' + icon('left') + '</a>' : '') + '<b class="who">' + name + '</b><a class="ico" href="#notifications" aria-label="Notifications' + (un ? ', ' + un + ' unread' : '') + '">' + icon('notifications') + count + '</a>' + (r === 'page' ? '<a class="ico" href="#settings" aria-label="Settings">' + icon('settings') + '</a>' : '');
    document.title = (un ? '(' + un + ') ' : '') + (NAV.find(n => n[0] === r) || ['', 'Connections'])[1] + ' · Falcoon';
  }
  function draw() { const r = route(); drawSide(); main.innerHTML = (S.paused && ['today', 'page'].includes(r[0]) ? '<p class="paused"><b>Falcoon has paused your page.</b> New clients can\u2019t book. Sessions already booked still go ahead. Contact Falcoon to switch it back on.</p>' : '') + view[r[0]](r[1]); if (r[0] === 'settings' && r[1] === 'invoice') { history.replaceState(null, '', '#settings'); openSet('invoice'); } if (r[0] === 'page') startPreview(); }
  /* redraw the profile but keep the preview where it is */
  function keepLook() { const old = $('.look'); if (route()[0] !== 'page' || !old) return draw(); drawSide(); const t = document.createElement('div'); t.innerHTML = view.page(); $('.me').replaceWith($('.me', t)); sendPreview(); }
  function take(s) { S = s; seen = JSON.stringify(s); }
  async function act(action, payload) { const o = await Api.send(action, payload); take(o.state); return o.result || {}; }
  const quiet = () => !['settings', 'page', 'connections'].includes(route()[0]) && !main.contains(document.activeElement); // don't redraw under someone's hands
  async function refresh() {
    if (document.hidden) return;
    try {
      const s = await Api.load(), changed = JSON.stringify(s) !== seen; take(s);
      if (offline) { offline = false; tell('Back online'); }
      if (changed) { drawSide(); collect(); }
      if (quiet()) draw();
    } catch (e) { if (!offline) { offline = true; tell('Can\u2019t reach the server. Trying again.'); } }
  }
  let offline = false;

  /* ---- clicks ---- */
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-do],[data-act],[data-note],[data-booking],[data-client],[data-set],[data-day],[data-block],[data-col]');
    if (!el) { if (e.target === panel) panel.close(); return; }
    const D = el.dataset;
    try {
      if (D.act) {
        el.disabled = true;
        await act(D.act, { id: D.id, on: D.on === '1' }); draw();
        if (D.then) openBooking(D.id, D.then); else { openBooking(D.id); tell(D.say); }
      } else if (D.note) {
        const n = byId(S.notifications, D.note); if (!n) return;
        queue = queue.filter(id => id !== n.id);
        openBooking(n.bookingId);
        if (!n.read) { await act('read', { id: n.id }); draw(); }
      } else if (D.do) await doing[D.do](D, el);
      else if (D.booking) openBooking(D.booking);
      else if (D.client) openClient(D.client);
      else if (D.set) { ui[D.set] = D.v; ui.more = false; draw(); const f = $('[data-set="' + D.set + '"][data-v="' + D.v + '"]'); if (f) f.focus(); }
      else if (D.day) { ui.day = D.day; draw(); }
      else if (D.block) { const k = byId(S.hours.blocks, D.block); open(ptop('Blocked time', whenText(k.start) + ' to ' + time(k.end)) + '<button class="btn" data-do="unblock" data-id="' + k.id + '">Open this time again</button>'); }
      else if (D.col) { const m = ui.lo + Math.floor((e.clientY - el.getBoundingClientRect().top) / ui.px * 2) * 30; openSlot(D.col, Store.hhmm(Math.min(1410, Math.max(0, m)))); }
    } catch (x) { el.disabled = false; tell(x.message); }
  });
  const ask = async (what, p) => { const o = await Api.ask(what, p); take(o.state); };
  /* in the preview file nothing real is connected; it only shows how it looks */
  const tryLink = async (k, on) => { await act('event.linked', { name: k, on, note: 'Preview only, not really connected' }); draw(); };
  const doing = {
    more: () => { ui.more = true; draw(); }, invoice: D => openInvoice(D.id, !!D.credit), print: () => $('[data-paper]').contentWindow.print(), rule: D => openRule(D.k), link: D => openLink(D.k),
    copy: async D => { try { await navigator.clipboard.writeText(D.v); tell('Link copied'); } catch (e) { tell(D.v); } },
    'meet-by': async D => { await act('saveMeetBy', { by: D.k }); draw(); },
    'try-link': async D => { await tryLink(D.k, true); panel.close(); tell('Connected in this preview only'); },
    unlink: async D => { window.COACH_DATA ? await tryLink(D.k, false) : await ask('disconnect', { name: D.k }); panel.close(); draw(); tell('Disconnected'); },
    again: async (D, el) => { el.disabled = true; await ask('retry', { key: D.k }); draw(); },
    'pay-back': async (D, el) => { el.disabled = true; window.COACH_DATA ? await act('markRefunded', { id: D.id }) : await ask('refund', { id: D.id }); draw(); openBooking(D.id); tell('Refund sent'); },
    close: () => panel.close(),
    theme: (D, el) => { Theme.set(D.v); $$('[data-do=theme]').forEach(b => b.setAttribute('aria-pressed', b === el)); },
    new: D => openNew({ clientId: D.clientId, day: D.day, time: D.time }),
    review: async D => { await act('reviewLink', { id: D.id }); openBooking(D.id, 'review'); },
    move: D => openMove(D.id), cancel: D => openBooking(D.id, 'cancel'), refund: D => openBooking(D.id, 'refund'),
    week: D => { ui.day = +D.n ? Store.addDays(ui.day, +D.n) : today(); draw(); },
    'payments-due': () => { ui.pay = 'due'; },
    'read-all': async () => { await act('read', { all: true }); queue = []; draw(); drawCorner(); },
    'card-x': () => { queue = []; drawCorner(); },
    create: () => openCreate(), 'block-new': () => openBlock(), 'ask-list': () => openAskList(), set: D => openSet(D.k), part: D => openPart(D.k), session: D => openSession(D.id),
    shift: async D => { const l = Types.fill(S.page).sections, i = l.indexOf(D.k), j = i + +D.n; [l[i], l[j]] = [l[j], l[i]]; await savePage({ sections: l }); ui.focus = { key: D.k }; keepLook(); const b = $('[data-do=shift][data-k=' + D.k + '][data-n="' + D.n + '"]'); if (b) b.focus(); },
    'sess-first': async D => { const v = byId(S.services, D.id); await act('saveServices', { services: [v].concat(S.services.filter(x => x !== v)) }); panel.close(); keepLook(); tell('It shows first now'); },
    'sess-x': (D, el) => { el.outerHTML = '<div class="ask"><p>Delete this session? Bookings you already have stay in your calendar.</p><div class="row"><button class="btn bad" data-do="sess-xx" data-id="' + D.id + '">Yes, delete it</button><button class="btn" data-do="session" data-id="' + D.id + '">Keep it</button></div></div>'; const b = $('[data-do=sess-xx]'); b.scrollIntoView({ block: 'nearest' }); b.focus(); },
    'sess-xx': async D => { await act('saveServices', { services: S.services.filter(x => x.id !== D.id) }); panel.close(); keepLook(); tell('Session deleted'); },
    'look-full': () => { open(ptop('My page') + stage('phone'), 'full'); startPreview(); },
    'faq-add': (D, el) => { const box = el.closest('details, form'), l = $('[data-list-of=faqs]', box); l.insertAdjacentHTML('beforeend', faqRow({ q: '', a: '' })); $('.item:last-child input', l).focus(); },
    'rev-add': () => { $('[data-list-of=reviews]').insertAdjacentHTML('beforeend', revRow({ name: '', words: '', stars: 5 })); $('[data-list-of=reviews] .item:last-child textarea').focus(); },
    'item-x': (D, el) => { el.closest('.item').remove(); soon(); },
    'photo-x': (D, el) => { const f = el.closest('form'); f.elements[D.k].value = ''; $('[data-shot=' + D.k + ']', f).hidden = true; el.hidden = true; soon(); },
    brand: (D, el) => { const f = el.closest('form'); f.elements.brand.value = D.v; soon(); },
    look: (D, el) => { ui.look = D.v; const st = $('[data-stage]'); st.className = 'stage ' + D.v; $$('[data-do=look]').forEach(b => b.setAttribute('aria-pressed', b === el)); fitPreview(); },
    'copy-link': async D => { const u = pageUrl(D.id && byId(S.services, D.id)); try { await navigator.clipboard.writeText(u); tell('Link copied'); } catch (e) { tell(u); } },
    unblock: async D => { await act('unblock', { id: D.id }); panel.close(); draw(); tell('Time opened again'); },
    'off-x': async D => { await act('removeTimeOff', { id: D.id }); draw(); openSet('off'); tell('Time off removed'); },
    'rng-add': (D, el) => { const d = el.closest('.day'), l = $$('.rng', d), z = l.length ? $$('input', l[l.length - 1])[1].value : ''; const a = z && z < '20:00' ? Store.hhmm(Store.mins(z) + 60) : '09:00'; $('.none', d).style.display = 'none'; $('.none', d).insertAdjacentHTML('beforebegin', rng(a, z ? Store.hhmm(Math.min(1425, Store.mins(a) + 180)) : '17:00')); },
    'rng-x': (D, el) => { const d = el.closest('.day'); el.closest('.rng').remove(); if (!$('.rng', d)) { $('.none', d).hidden = false; $('.none', d).style.display = ''; } },
    csv: () => {
      const cell = v => { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      const rows = [['Invoice', 'Paid on', 'Client', 'Email', 'Session', 'Session date', 'Payment', 'Before tax', 'Tax', 'Total', 'Credit note', 'Refunded on']].concat(ui.rows.map(b => { const c = client(b.clientId), x = b.invoice && b.invoice.tax ? b.invoice.tax.amount : 0; return [b.invoice ? b.invoice.no : '', b.paidAt ? day(b.paidAt) : '', c.name, c.email, b.service, day(b.start) + ' ' + time(b.start), b.payment, (b.price - x).toFixed(2), x.toFixed(2), b.price.toFixed(2), b.credit ? b.credit.no : '', b.refundedAt ? day(b.refundedAt) : '']; }));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'payments-' + today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  };

  /* ---- forms ---- */
  const fdata = f => Object.fromEntries(new FormData(f));
  document.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, k = f.dataset.form, v = fdata(f), err = $('.err', f), btn = $('button:not([type=button])', f);
    const on = n => !!(f.elements[n] && f.elements[n].checked);
    let p = v;
    if (k === 'savePart') p = pageWith(partOf(f));
    if (k === 'saveRule') p = Object.assign(v, { k: f.dataset.k });
    if (k === 'saveInvoice') p = Object.assign(v, { on: on('on') });
    if (k === 'link') p = { name: f.dataset.k, fields: Object.assign(v, f.elements.live && { live: on('live') }) };
    if (k === 'saveNote') p = { id: f.dataset.id, note: v.note };
    if (k === 'saveSession') p = { services: withSession(sessionOf(f)) };
    if (k === 'saveHours') p = Object.assign(v, { takingBookings: S.account.takingBookings, week: Object.fromEntries($$('.day', f).map(d => [d.dataset.d, $$('.rng', d).map(r => $$('input', r).map(i => i.value))])) });
    if (k === 'saveCards') p = { cards: Object.fromEntries(Object.keys(CARD).map(c => [c, on(c)])) };
    if (k === 'moveBooking') p = { id: f.dataset.id, start: v.time && Store.toTs(v.day, v.time, tz()) };
    if (k === 'addBooking') p = { clientId: v.clientId, client: { name: v.name, email: v.email, phone: v.phone }, serviceId: v.serviceId, start: v.time && Store.toTs(v.day, v.time, tz()), paid: on('paid') };
    if (k === 'block') { const a = Store.toTs(f.dataset.day || v.day, f.dataset.time || v.time, tz()); p = { start: a, end: a + v.len * MIN }; }
    if (err) err.hidden = true;
    btn.disabled = true;
    try {
      if ((k === 'moveBooking' || k === 'addBooking') && !v.time) throw new Error('Pick a time');
      if (k === 'link') { btn.textContent = 'Checking\u2026'; try { window.COACH_DATA ? await tryLink(p.name, true) : await ask('connect', p); } finally { btn.textContent = 'Connect'; } panel.close(); draw(); return tell(window.COACH_DATA ? 'Connected in this preview only' : 'Connected'); }
      const r = await act({ savePart: 'savePage', saveSession: 'saveServices' }[k] || k, p);
      if (k === 'moveBooking') { draw(); openBooking(p.id, 'moved'); }
      else if (k === 'addBooking') { draw(); openBooking(r.bookingId, 'booked'); }
      else if (k === 'addTimeOff') { draw(); openSet('off'); tell('Time off added'); }
      else { if (k !== 'saveNote') panel.close(); if (k === 'savePart' || k === 'saveSession') { if (k === 'savePart') ui.tab = f.dataset.k === 'top' ? ui.tab : 'page'; else ui.tab = 'sessions'; if (route()[0] !== 'page') location.hash = '#page'; else keepLook(); } else draw(); tell(k === 'block' ? 'Time blocked' : 'Saved'); }
    } catch (x) { if (err) { err.textContent = x.message; err.hidden = false; } else tell(x.message); }
    btn.disabled = false;
  });
  document.addEventListener('input', e => { if (e.target.closest('[data-form=saveRule]')) { clearTimeout(pv); pv = setTimeout(showMail, 250); }
    if (e.target.closest('[data-form=savePart],[data-form=saveSession]')) soon(); if (e.target.matches('[data-q]')) { ui.q = e.target.value; $('[data-list]').innerHTML = clientRows(); } });
  /* switches save by themselves */
  async function flip(el) {
    const k = el.dataset.flip, yes = el.checked;
    try {
      if (k.startsWith('rule:')) { await act('saveRule', { k: k.slice(5), on: yes }); draw(); } else
      if (k === 'published') { await savePage({ published: yes }); keepLook(); tell(yes ? 'Your page is live' : 'Your page is off'); }
      else if (k === 'taking') { await act('saveHours', Object.assign({}, S.hours, { takingBookings: yes })); draw(); tell(yes ? 'Taking bookings again' : 'Bookings paused'); }
      else { const h = Types.fill(S.page).hidden.filter(x => x !== k); await savePage({ hidden: yes ? h : h.concat(k) }); ui.focus = yes ? { key: k } : null; keepLook(); }
      const n = $('[data-flip="' + k + '"]'); if (n) n.focus();
    } catch (x) { el.checked = !yes; tell(x.message); }
  }
  document.addEventListener('change', e => {
    if (e.target.dataset.flip) return flip(e.target);
    const f = e.target.closest('form'); if (!f) return;
    if (e.target.name === 'tax') { $('[data-tax]', f).hidden = e.target.value === 'none'; return; }
    if (e.target.matches('[data-photo]')) { const file = e.target.files[0], k = e.target.dataset.photo; if (file) readPhoto(file, u => { f.elements[k].value = u; if (k === 'photo') f.elements.photoPosition.value = '50%'; const im = $('[data-shot=' + k + ']', f); im.src = u; im.hidden = false; $('[data-do=photo-x][data-k=' + k + ']', f).hidden = false; soon(); }, k === 'logo'); return; }
    if (e.target.name === 'type') { const a = Types.T[f.dataset.was || Types.fill(S.page).type], b = Types.T[e.target.value]; ['role', 'line'].forEach(n => { if (f.elements[n].value === a[n]) f.elements[n].value = b[n]; }); f.dataset.was = e.target.value; soon(); return; }
    if (e.target.name === 'clientId') $('[data-newc]', f).hidden = !!e.target.value;
    const box = $('[data-times]', f);
    if (e.target.name === 'time') box.dataset.chosen = e.target.value;
    if (box && (e.target.name === 'day' || e.target.name === 'serviceId') && f.elements.day.value) box.innerHTML = timePick(f.elements.day.value, box.dataset.min ? +box.dataset.min : byId(S.services, f.elements.serviceId.value).minutes, box.dataset.chosen, box.dataset.ignore);
  });
  /* chart hover */
  const tip = e => {
    const c = $('[data-chart]'); if (!c) return; const old = $('.tip', c), b = e.target.closest && e.target.closest('[data-bar]');
    if (old) old.remove(); if (!b || e.type === 'focusout') return;
    const x = ui.bars[+b.dataset.bar], t = document.createElement('div'); t.className = 'tip num'; t.textContent = x[3] + ', ' + money(x[5]); c.append(t);
    const w = t.offsetWidth / 2, at = b.offsetLeft + b.offsetWidth / 2; t.style.left = Math.max(w, Math.min(c.offsetWidth - w, at)) + 'px';
  };
  ['mouseover', 'focusin', 'focusout'].forEach(k => document.addEventListener(k, tip));
  panel.addEventListener('close', () => { const frame = $('[data-frame]', pin); pin.innerHTML = ''; drawCorner(true); if (!frame && ui.focus) sendPreview(); });
  wide.addEventListener('change', () => { if (route()[0] === 'page') draw(); });
  window.addEventListener('hashchange', () => { if (panel.open) panel.close(); draw(); drawCorner(); window.scrollTo(0, 0); main.focus({ preventScroll: true }); });
  document.addEventListener('visibilitychange', refresh);

  (async function () {
    try { take(await Api.load()); }
    catch (e) { main.innerHTML = '<h1>The dashboard can\u2019t find its data</h1><p class="empty">Open a terminal in this folder, run <b>node server.js</b>, then go to <b>http://localhost:4000</b>.</p>'; return; }
    draw(); collect(); setInterval(refresh, 10000);
  })();
})();
