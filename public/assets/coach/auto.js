/* What happens by itself: emails, reminders, invoices, Make.com events, and the numbers in the business report.
   Nothing here talks to the internet. server.js asks "what is due?", sends it, and writes down that it was sent. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.Auto = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MIN = 60000, HOUR = 36e5, DAY = 864e5;
  /* {name} {session} {date} {time} {amount} {coach} are filled in for each client */
  const RULES = [
    { k: 'meet', at: 'As soon as someone books', label: 'Make a private meeting link', sub: 'A new Google Meet or Zoom link for every booking' },
    { k: 'confirm', at: 'As soon as someone books', label: 'Booking confirmation', sub: 'Time, join link, calendar file and invoice', subject: 'You\u2019re booked in: {session}, {date}', body: 'Hi {name},\n\nYou\u2019re booked in for your {session} on {date} at {time}. I\u2019m looking forward to it.\n\n{coach}' },
    { k: 'unpaid', at: 'A day after, if they haven\u2019t paid', label: 'Payment reminder', sub: 'One polite email with the payment link', subject: 'Your payment for {date}', body: 'Hi {name},\n\nYour {session} on {date} is saved for you. The {amount} payment is still to do, and you can pay with the button below.\n\nIf you\u2019ve just paid, please ignore this.\n\n{coach}' },
    { k: 'day', at: 'The day before', label: 'Reminder', sub: '24 hours before, with the join link', subject: 'Reminder: {session}, {date} at {time}', body: 'Hi {name},\n\nA quick reminder about your {session} on {date} at {time}. Your link is below.\n\nIf you can\u2019t make it, reply to this email.\n\n{coach}' },
    { k: 'hour', at: 'An hour before', label: 'Starting soon', sub: 'The join link, right when they need it', subject: 'We start at {time}', body: 'Hi {name},\n\nWe start at {time}. Use the button below to join.\n\n{coach}' },
    { k: 'thanks', at: 'An hour after', label: 'Thank you and review', sub: 'A link to leave stars and a few words', subject: 'How was your session?', body: 'Hi {name},\n\nThank you for your {session}. Would you leave a short review? It takes about a minute and helps other people decide.\n\n{coach}' },
    { k: 'moved', at: 'If something changes', label: 'New time', sub: 'When a session is moved', subject: 'New time: {date} at {time}', body: 'Hi {name},\n\nYour {session} has moved to {date} at {time}. Reply if that doesn\u2019t work for you.\n\n{coach}' },
    { k: 'cancelled', at: 'If something changes', label: 'Cancelled', sub: 'When a session is cancelled', subject: 'Cancelled: {session}, {date}', body: 'Hi {name},\n\nYour {session} on {date} at {time} has been cancelled. Reply to this email if you\u2019d like another time.\n\n{coach}' },
    { k: 'refunded', at: 'If something changes', label: 'Refund sent', sub: 'When you give the money back', subject: 'Your refund of {amount}', body: 'Hi {name},\n\nI\u2019ve refunded {amount} for your {session}. It can take a few days to reach your account.\n\n{coach}' }
  ];
  const LINKS = ['stripe', 'paypal', 'google', 'zoom', 'mail', 'whatsapp', 'make'];
  const blank = () => ({ rules: {}, links: {}, meetBy: '', since: {}, log: [], stats: {}, invoice: { on: true, legal: '', address: '', tax: 'none', taxNo: '', rate: 20, prefix: 'INV-', next: 1, nextCredit: 1 } });
  const fill = a => { const b = blank(); return Object.assign(b, a, { invoice: Object.assign(b.invoice, a && a.invoice) }); };
  const rule = (a, k) => Object.assign({ on: true }, RULES.find(r => r.k === k), a.rules[k]);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const money = (s, n) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: s.account.currency, minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const cash2 = (cur, n) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: cur }).format(n);
  const fdate = (s, t, o) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: s.account.timezone }, o || { weekday: 'long', day: 'numeric', month: 'long' })).format(new Date(t));
  const ftime = (s, t) => fdate(s, t, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const first = n => n.replace(/^(Dr|Mr|Mrs|Ms|Miss)\.? /, '').split(' ')[0];
  const T = v => Date.parse(v || '') || 0;
  const ends = b => T(b.start) + b.minutes * MIN;
  const mailBy = a => a.links.google && a.links.google.on ? 'google' : a.links.mail && a.links.mail.on ? 'mail' : '';
  const meetBy = a => ['google', 'zoom'].filter(k => a.links[k] && a.links[k].on).sort((x, y) => (y === a.meetBy) - (x === a.meetBy))[0] || '';
  const join = (s, b) => b.link || s.account.meetingLink;
  const payLink = (s, b) => ((s.services.find(v => v.id === b.serviceId) || {}).payLink) || s.account.paymentLink;

  /* WhatsApp only allows messages it has approved, so these are fixed. No session name: a phone screen is easy to read over a shoulder. */
  const WA = {
    confirm: { name: 'falcoon_booked', text: 'Hi {{1}}, you\u2019re booked in with {{2}} on {{3}} at {{4}}.\n\nYour link to join: {{5}}\n\nSee you then.', eg: ['Maya', 'Hannah Whitlock', 'Tuesday 5 January', '10:00', 'https://meet.google.com/abc-defg-hij'] },
    day: { name: 'falcoon_reminder', text: 'Hi {{1}}, a reminder that you\u2019re meeting {{2}} on {{3}} at {{4}}.\n\nYour link to join: {{5}}\n\nSee you then.', eg: ['Maya', 'Hannah Whitlock', 'Tuesday 5 January', '10:00', 'https://meet.google.com/abc-defg-hij'] },
    hour: { name: 'falcoon_soon', text: 'Hi {{1}}, your session with {{2}} on {{3}} starts at {{4}}.\n\nYour link to join: {{5}}\n\nSee you soon.', eg: ['Maya', 'Hannah Whitlock', 'Tuesday 5 January', '10:00', 'https://meet.google.com/abc-defg-hij'] }
  };
  function whatsapp(s, job) {
    const b = s.bookings.find(x => x.id === job.bookingId), c = s.clients.find(x => x.id === job.clientId);
    return { to: b.wa, name: WA[job.kind.slice(3)].name, params: [first(c.name), s.account.name, fdate(s, b.start), ftime(s, b.start), join(s, b) || 'see your email'] };
  }

  /* every email and event that should go out now and hasn't yet */
  function due(s, now) {
    const a = fill(s.auto), out = [], done = new Set(a.log.map(l => l.key)), on = k => rule(a, k).on;
    const from = a.since.mail || Infinity, makeFrom = a.since.make || Infinity;
    const mail = mailBy(a), hook = a.links.make && a.links.make.on;
    const add = (kind, key, b, extra) => { if (!done.has(key)) out.push(Object.assign({ kind, key, bookingId: b.id, clientId: b.clientId }, extra)); };
    const recent = (t, start) => T(t) >= start && T(t) > now - DAY && T(t) <= now;
    s.bookings.forEach(b => {
      const c = s.clients.find(x => x.id === b.clientId), t = T(b.start), left = t - now, made = T(b.createdAt), live = b.status === 'booked', owes = b.payment === 'unpaid' && b.price > 0;
      if (mail && c && c.email) {
        if (on('confirm') && live && left > 0 && recent(b.createdAt, from)) add('confirm', 'confirm:' + b.id, b);
        if (on('moved') && live && left > 0 && recent(b.movedAt, from)) add('moved', 'moved:' + b.id + ':' + b.start, b);
        if (on('cancelled') && b.status === 'cancelled' && recent(b.cancelledAt, from)) add('cancelled', 'cancelled:' + b.id, b);
        if (on('refunded') && b.payment === 'refunded' && recent(b.refundedAt, from)) add('refunded', 'refunded:' + b.id, b);
        if (on('unpaid') && live && owes && left > 0 && made >= from && now - made > DAY && now - made < 3 * DAY && payLink(s, b)) add('unpaid', 'unpaid:' + b.id, b);
        if (on('day') && live && left <= DAY && left > 3 * HOUR && t - made > DAY) add('day', 'day:' + b.id + ':' + b.start, b);
        if (on('hour') && live && left <= HOUR && left > 0 && t - made > 2 * HOUR) add('hour', 'hour:' + b.id + ':' + b.start, b);
        const after = now - ends(b); if (on('thanks') && live && !b.reviewed && after >= HOUR && after < 2 * DAY && ends(b) >= from) add('thanks', 'thanks:' + b.id, b);
      }
      const w = a.links.whatsapp;
      if (w && w.on && !w.wait && b.wa && c && live && left > 0) {
        if (on('confirm') && recent(b.createdAt, a.since.whatsapp || Infinity)) add('wa:confirm', 'wa:confirm:' + b.id, b);
        if (on('day') && left <= DAY && left > 3 * HOUR && t - made > DAY) add('wa:day', 'wa:day:' + b.id + ':' + b.start, b);
        if (on('hour') && left <= HOUR && t - made > 2 * HOUR) add('wa:hour', 'wa:hour:' + b.id + ':' + b.start, b);
      }
      if (hook) {
        const ev = (name, at) => { if (T(at) >= makeFrom && T(at) > now - 3 * DAY && T(at) <= now) add('make', 'make:' + name + ':' + b.id + ':' + at, b, { event: name }); };
        ev('booked', b.createdAt); ev('paid', b.paidAt); ev('moved', b.movedAt); ev('cancelled', b.cancelledAt); ev('refunded', b.refundedAt);
        if (live && ends(b) <= now) ev('finished', new Date(ends(b)).toISOString());
      }
    });
    return out;
  }
  /* what Make.com receives */
  function event(s, job, site) {
    const b = s.bookings.find(x => x.id === job.bookingId), c = s.clients.find(x => x.id === job.clientId) || {};
    return { event: job.event, id: job.key, coach: s.account.name, client: { name: c.name, email: c.email, phone: c.phone },
      booking: { id: b.id, session: b.service, start: b.start, date: fdate(s, b.start), time: ftime(s, b.start), minutes: b.minutes, price: b.price, currency: s.account.currency, status: b.status, payment: b.payment, joinLink: join(s, b), invoice: b.invoice ? b.invoice.no : '', invoiceLink: b.invoice && site ? site + '/invoice/' + b.invoice.key : '' } };
  }

  /* ---- one email ---- */
  const said = (s, b, c, t) => t.replace(/\{(\w+)\}/g, (m, k) => { const v = { name: first(c.name), session: b.service.toLowerCase(), date: fdate(s, b.start), time: ftime(s, b.start), amount: money(s, b.price), coach: s.account.name }[k]; return v == null ? m : v; });
  function mail(s, job, site) {
    const a = fill(s.auto), b = s.bookings.find(x => x.id === job.bookingId), c = s.clients.find(x => x.id === job.clientId), r = rule(a, job.kind), brand = s.page && /^#[0-9a-f]{6}$/i.test(s.page.brand) ? s.page.brand : '#012169';
    const owes = b.payment === 'unpaid' && b.price > 0 && b.status === 'booked', link = join(s, b), inv = b.invoice && site ? site + '/invoice/' + b.invoice.key : '';
    const upcoming = ['confirm', 'moved', 'day', 'hour'].includes(job.kind), btn = [];
    if ((job.kind === 'confirm' || job.kind === 'unpaid') && owes && payLink(s, b)) btn.push(['Pay ' + money(s, b.price), payLink(s, b)]);
    if (upcoming && link) btn.push(['Join the call', link]);
    if (job.kind === 'thanks' && site && b.reviewKey) btn.push(['Leave a review', site + '/page?review=' + b.reviewKey]);
    if (job.kind === 'cancelled' && site) btn.push(['Book another time', site + '/page']);
    const more = [];
    if (job.kind === 'confirm' && inv) more.push(['Your invoice (' + b.invoice.no + ')', inv]);
    if (job.kind === 'refunded' && b.credit && site) more.push(['Your credit note (' + b.credit.no + ')', inv + '?credit=1']);
    const subject = said(s, b, c, r.subject).replace(/[\r\n]+/g, ' '), body = said(s, b, c, r.body);
    const box = upcoming ? [['When', fdate(s, b.start) + ', ' + ftime(s, b.start) + ' to ' + ftime(s, ends(b)) + (s.account.timezone === 'Europe/London' ? ' (UK time)' : '')], ['Session', b.service], b.price ? ['Price', money(s, b.price) + (b.payment === 'paid' ? ', paid' : '')] : null].filter(Boolean) : [];
    const text = body + (box.length ? '\n\n' + box.map(x => x[0] + ': ' + x[1]).join('\n') : '') + btn.concat(more).map(x => '\n\n' + x[0] + ': ' + x[1]).join('');
    const html = '<!doctype html><html lang="en-GB"><meta charset="utf-8"><body style="margin:0;background:#f4f5f7;padding:28px 12px;font:17px/1.55 Georgia,serif;color:#1a1d23"><div style="max-width:520px;margin:0 auto;background:#fff;border-radius:14px;padding:30px 28px"><p style="margin:0 0 22px;font-size:20px;color:' + brand + '"><b>' + esc(s.account.business || s.account.name) + '</b></p>' +
      body.split(/\n{2,}/).map(p => '<p style="margin:0 0 16px">' + esc(p).replace(/\n/g, '<br>') + '</p>').join('') + (box.length ? '<table role="presentation" style="width:100%;border-top:1px solid #dfe2e7;border-bottom:1px solid #dfe2e7;margin:20px 0;font:15.5px/1.5 Arial,sans-serif">' + box.map(x => '<tr><td style="padding:7px 0;color:#5b616b;width:80px;vertical-align:top">' + x[0] + '</td><td style="padding:7px 0">' + esc(x[1]) + '</td></tr>').join('') + '</table>' : '') +
      btn.map((x, i) => '<p style="margin:16px 0"><a href="' + esc(x[1]) + '" style="display:inline-block;padding:13px 24px;border-radius:9px;font:bold 16px Arial,sans-serif;text-decoration:none;' + (i ? 'color:' + brand + ';border:1px solid ' + brand : 'color:#fff;background:' + brand) + '">' + esc(x[0]) + '</a></p>').join('') + more.map(x => '<p style="margin:14px 0 0;font:15px Arial,sans-serif"><a href="' + esc(x[1]) + '" style="color:' + brand + '">' + esc(x[0]) + '</a></p>').join('') + '</div></body></html>';
    return { to: c.email, toName: c.name, subject, text, html, ics: job.kind === 'confirm' || job.kind === 'moved' ? ics(s, b) : '' };
  }
  function ics(s, b) {
    const z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), x = v => String(v).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Falcoon//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + b.id + '-' + T(b.createdAt) + '@falcoon', 'SEQUENCE:' + Math.floor(T(b.movedAt) / 1000), 'DTSTAMP:' + z(T(b.movedAt) || T(b.createdAt)), 'DTSTART:' + z(b.start), 'DTEND:' + z(ends(b)), 'SUMMARY:' + x(b.service + ' with ' + s.account.name), 'LOCATION:' + x(join(s, b) || ''), 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  }

  /* ---- invoices. The details are copied in when it's made, so an old invoice never changes. ---- */
  const TAX = { none: '', VAT: 'VAT', GST: 'GST' };
  function invoiceFor(s, b, now, key) {
    const a = s.auto, i = a.invoice, c = s.clients.find(x => x.id === b.clientId) || { name: '' }, taxed = i.tax !== 'none' && i.taxNo;
    const tax = taxed ? Math.round(b.price * i.rate / (100 + i.rate) * 100) / 100 : 0;
    b.invoice = { no: i.prefix + String(i.next).padStart(4, '0'), key, at: new Date(now).toISOString(), from: { name: i.legal || s.account.business || s.account.name, trading: i.legal && s.account.business && i.legal !== s.account.business ? s.account.business : '', address: i.address, email: (s.page && s.page.email) || s.account.email }, to: { name: c.name, email: c.email || '' }, currency: s.account.currency, total: b.price, tax: taxed ? { name: i.tax, no: i.taxNo, rate: i.rate, amount: tax } : null };
    i.next++;
  }
  function creditFor(s, b, now) { const i = s.auto.invoice; b.credit = { no: 'CN-' + String(i.nextCredit).padStart(4, '0'), at: new Date(now).toISOString() }; i.nextCredit++; }
  function invoice(s, b, credit) {
    const v = b.invoice, brand = s.page && /^#[0-9a-f]{6}$/i.test(s.page.brand) ? s.page.brand : '#012169', d = t => fdate(s, t, { day: 'numeric', month: 'long', year: 'numeric' }), m = n => (credit && n ? '\u2212' : '') + cash2(v.currency, n), t = v.tax, net = v.total - (t ? t.amount : 0), CN = credit && b.credit;
    const row = (x, y, big) => '<tr' + (big ? ' class="b"' : '') + '><td>' + x + '</td><td>' + y + '</td></tr>';
    return '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + (CN ? 'Credit note ' + CN.no : 'Invoice ' + v.no) + '</title><style>body{margin:0;background:#fff;color:#1a1d23;font:16px/1.5 "Source Sans 3",Arial,sans-serif}main{max-width:700px;margin:0 auto;padding:44px 26px}h1{font:500 34px/1.1 "Playfair Display",Georgia,serif;margin:0;color:' + brand + '}p{margin:0}.top,.who{display:flex;justify-content:space-between;gap:20px 40px;flex-wrap:wrap}.top{border-bottom:2px solid ' + brand + ';padding-bottom:20px}.who{margin:26px 0 30px}.who div{max-width:300px;overflow-wrap:anywhere}small{display:block;font-size:14px;color:#5b616b}table{width:100%;border-collapse:collapse}td{padding:11px 0;border-bottom:1px solid #dfe2e7;vertical-align:top}td:last-child{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.b td{font-weight:700;font-size:19px;border:0}.paid{margin-top:16px;font-weight:600;color:#1c6b43}button{margin-top:30px;font:600 16px Arial,sans-serif;min-height:46px;padding:0 24px;border:0;border-radius:9px;background:' + brand + ';color:#fff;cursor:pointer}@media print{button{display:none}main{padding:0}}</style></head><body><main><div class="top"><div><h1>' + (CN ? 'Credit note' : 'Invoice') + '</h1><p>' + esc(CN ? CN.no : v.no) + '</p>' + (CN ? '<small>For invoice ' + esc(v.no) + '</small>' : '') + '</div><div><small>Date</small>' + d(CN ? CN.at : v.at) + '<small>Session date</small>' + d(b.start) + '</div></div>' +
      '<div class="who"><div><small>From</small><b>' + esc(v.from.name) + '</b>' + (v.from.trading ? '<br>Trading as ' + esc(v.from.trading) : '') + (v.from.address ? '<br>' + esc(v.from.address).replace(/\n/g, '<br>') : '') + (v.from.email ? '<br>' + esc(v.from.email) : '') + (t ? '<br>' + esc(t.name) + ' number ' + esc(t.no) : '') + '</div><div><small>To</small><b>' + esc(v.to.name) + '</b>' + (v.to.email ? '<br>' + esc(v.to.email) : '') + '</div></div>' +
      '<table>' + row('<b>' + esc(b.service) + '</b><small>' + b.minutes + ' minutes, one to one' + (t ? '. Quantity 1' : '') + '</small>', m(net)) + (t ? row('Total before ' + esc(t.name), m(net)) + row(esc(t.name) + ' at ' + t.rate + '%', m(t.amount)) : '') + row('Total', m(v.total), 1) + '</table>' +
      '<p class="paid">' + (CN ? 'Refunded on ' + d(CN.at) : 'Paid on ' + d(b.paidAt || v.at)) + '</p><button onclick="print()">Save or print</button></main></body></html>';
  }

  /* ---- the business report ---- */
  function report(s, a, z) {
    const st = fill(s.auto).stats, inside = t => T(t) >= a && T(t) < z, day = d => T(d + 'T12:00:00Z');
    const paid = s.bookings.filter(b => b.price > 0 && b.paidAt && inside(b.paidAt)), kept = paid.filter(b => b.payment === 'paid'), back = s.bookings.filter(b => b.payment === 'refunded' && inside(b.refundedAt || b.start));
    const sum = l => l.reduce((n, b) => n + b.price, 0), who = new Set(kept.map(b => b.clientId)), again = [...who].filter(id => s.bookings.filter(b => b.clientId === id && b.payment === 'paid').length > 1).length;
    const past = s.bookings.filter(b => inside(b.start) && b.status !== 'cancelled' && ends(b) <= Date.now()), missed = past.filter(b => b.status === 'no-show');
    const kinds = {}; kept.forEach(b => { const k = kinds[b.service] = kinds[b.service] || { name: b.service, money: 0, n: 0 }; k.money += b.price; k.n++; });
    let visits = 0, started = 0; Object.keys(st).forEach(d => { if (day(d) >= a && day(d) < z) { visits += st[d].v || 0; started += st[d].s || 0; } });
    return { money: sum(kept), payments: kept.length, refunds: sum(back), visits, started, booked: s.bookings.filter(b => b.web && inside(b.createdAt)).length, kinds: Object.values(kinds).sort((x, y) => y.money - x.money), clients: who.size, again, each: who.size ? sum(kept) / who.size : 0, sessions: past.length, missed: missed.length, hours: past.filter(b => b.status !== 'no-show').reduce((n, b) => n + b.minutes, 0) / 60, tax: kept.reduce((n, b) => n + (b.invoice && b.invoice.tax ? b.invoice.tax.amount : 0), 0) };
  }
  return { WA, whatsapp, RULES, LINKS, TAX, blank, fill, rule, due, event, mail, mailBy, meetBy, ics, invoiceFor, creditFor, invoice, report };
});
