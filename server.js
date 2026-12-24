/* node server.js  ->  http://localhost:4000
   Reads and saves data/*.json. No packages to install.
   COACH_PASSWORD  asks for this password (needed to run anywhere but your own computer)
   ADMIN_PASSWORD  asks for this password on /admin. Without it, /admin only opens when no COACH_PASSWORD is set
   EVENTS_KEY      lets your booking page or Make.com post to /api/events with an x-key header
   HOST, PORT      default 127.0.0.1 and 4000
   SITE_URL        your public address, such as https://hannah.example (used in emails; otherwise the address you open the dashboard on)
   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET   Falcoon's Google app, for the Connect Google button
   Everything else (Stripe, PayPal, Zoom, email, Make.com) is connected in the dashboard, under Connections. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const S = require('./assets/coach/store.js');
const { COACH_PASSWORD = '', ADMIN_PASSWORD = '', EVENTS_KEY = '', HOST = '127.0.0.1', PORT = 4000 } = process.env;
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
if (!['127.0.0.1', 'localhost', '::1'].includes(HOST) && !COACH_PASSWORD) {
  console.error('Set COACH_PASSWORD first. Without it, anyone could open your clients\u2019 details.'); process.exit(1);
}
const file = f => path.join(DATA, f + '.json');
const Types = require('./assets/coach/types.js');
if (!fs.existsSync(file('page'))) fs.writeFileSync(file('page'), JSON.stringify(Types.blank(), null, 2) + '\n');
const Auto = require('./assets/coach/auto.js');
if (!fs.existsSync(file('auto'))) fs.writeFileSync(file('auto'), JSON.stringify(Auto.blank(), null, 2) + '\n'); // first run after an update
const read = () => { const s = Object.fromEntries(S.FILES.map(f => [f, JSON.parse(fs.readFileSync(file(f), 'utf8'))])); s.auto = Auto.fill(s.auto); return s; };
function write(old, next) {
  S.FILES.forEach(f => {
    const t = JSON.stringify(next[f], null, 2) + '\n';
    if (t === JSON.stringify(old[f], null, 2) + '\n') return;
    fs.writeFileSync(file(f) + '.tmp', t); fs.renameSync(file(f) + '.tmp', file(f));
  });
}
const same = (a, b) => { const h = v => crypto.createHash('sha256').update(String(v)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };
function signedIn(req, want = COACH_PASSWORD) {
  if (!want) return true;
  const t = Buffer.from((req.headers.authorization || '').replace(/^Basic /, ''), 'base64').toString();
  return same(t.slice(t.indexOf(':') + 1), want);
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const send = (res, code, body, type) => { res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN' }); res.end(body); };
const json = (res, code, o) => send(res, code, JSON.stringify(o));
function body(req, done) {
  let t = ''; req.setEncoding('utf8');
  req.on('data', c => { t += c; if (t.length > 6e6) req.destroy(); });
  req.on('end', () => { let o; try { o = JSON.parse(t); } catch (e) { o = null; } done(o && typeof o === 'object' ? o : null); });
}
/* Falcoon's own list of coaches. If this coach is switched off there, their page closes and nobody new can book. */
const Adm = require('./assets/coach/adm.js');
if (!fs.existsSync(file('admin'))) fs.writeFileSync(file('admin'), JSON.stringify(Adm.blank(Date.now()), null, 2) + '\n');
const admin = () => JSON.parse(fs.readFileSync(file('admin'), 'utf8'));
const saveAdmin = a => { fs.writeFileSync(file('admin') + '.tmp', JSON.stringify(a, null, 2) + '\n'); fs.renameSync(file('admin') + '.tmp', file('admin')); };
const isOpen = s => s.page.published && !Adm.shut(admin());
const full = s => Object.assign(s, { paused: Adm.shut(admin()) }); // what the coach's dashboard gets
function change(res, action, payload) {
  const old = read(), out = S.apply(old, action, payload, Date.now());
  write(old, out.state); return out;
}
const site = () => (process.env.SITE_URL || C.site() || 'http://localhost:' + PORT).replace(/\/+$/, '');
const C = require('./connect.js')({ DATA, read, env: process.env, site: () => site(), change: (a, p) => change(null, a, p).result });
const stripe = C.stripe, say = C.say, soon = () => setImmediate(C.tick), pub = () => { const l = read().auto.links, o = {}; if (C.stripeKeys()) o.stripe = C.stripeKeys().pk; if (C.keys().paypal && l.paypal && l.paypal.on) o.paypal = l.paypal.pub; return o; };
/* the page waits a moment for the private meeting link, then goes on without it */
async function withLink(r) { if (r && r.bookingId) { await Promise.race([C.meeting(r.bookingId).catch(() => {}), new Promise(x => setTimeout(x, 6000))]); const b = S.byId(read().bookings, r.bookingId); if (b && b.link) r.meetingLink = b.link; soon(); } return r; }
/* Turns a finished payment into a booking. Safe to run twice for the same payment. */
async function finish(pi) {
  const m = pi.metadata || {};
  if (m.app !== 'falcoon-coach') return null;
  if (pi.status !== 'succeeded') throw say('That payment hasn\u2019t gone through');
  try { return change(null, 'event.paid', { stripeId: pi.id, amount: pi.amount, serviceId: m.serviceId, start: m.start, token: m.token, name: m.name, email: m.email, phone: m.phone, wa: m.wa }).result; }
  catch (e) {
    if (e.message !== 'taken') throw e;
    await stripe('POST', 'refunds', { payment_intent: pi.id }, 'refund-' + pi.id);
    if (!(read().hours.refunded || []).includes(pi.id)) change(null, 'event.refunded', { stripeId: pi.id });
    throw say('Sorry, that time was taken while you were paying. We\u2019ve refunded you in full. Please pick another time.');
  }
}
/* PayPal orders waiting to be paid, kept on disk so a restart loses nothing */
const PEND = path.join(DATA, 'pending.json');
const pending = o => { let p = {}; try { p = JSON.parse(fs.readFileSync(PEND, 'utf8')); } catch (e) {} if (o) { Object.keys(p).forEach(k => { if (p[k].t < Date.now() - 1728e5) delete p[k]; }); Object.assign(p, o); fs.writeFileSync(PEND, JSON.stringify(p), { mode: 0o600 }); } return p; };
async function finishPaypal(id) {
  const q = pending()[id]; if (!q) throw say('That payment isn\u2019t for this page');
  let o; try { o = await C.paypal('POST', '/v2/checkout/orders/' + id + '/capture', {}, 'cap-' + id); } catch (e) { o = await C.paypal('GET', '/v2/checkout/orders/' + id); if (o.status !== 'COMPLETED') throw e.status === 422 ? say('PayPal couldn\u2019t take that payment. Please try another way to pay.') : e; }
  const cap = o.purchase_units[0].payments.captures[0], paid = Math.round(cap.amount.value * 100);
  if (cap.status !== 'COMPLETED' || paid !== q.amount || cap.amount.currency_code.toLowerCase() !== q.currency) throw say('PayPal is still checking that payment. We\u2019ll be in touch.');
  try { return change(null, 'event.paid', Object.assign({}, q, { stripeId: 'paypal_' + id, captureId: cap.id })).result; }
  catch (e) {
    if (e.message !== 'taken') throw e;
    await C.paypal('POST', '/v2/payments/captures/' + cap.id + '/refund', {}, 'refund-' + id);
    if (!(read().hours.refunded || []).includes('paypal_' + id)) change(null, 'event.refunded', { stripeId: 'paypal_' + id });
    throw say('Sorry, that time was taken while you were paying. We\u2019ve refunded you in full. Please pick another time.');
  }
}
/* sends the money back where it came from, then marks it */
async function refund(id) {
  const b = S.byId(read().bookings, id); if (!b || b.payment !== 'paid') throw say('This one hasn\u2019t been paid');
  if (/^pi_/.test(b.stripeId || '')) { if (!C.stripeKeys()) throw say('Connect Stripe again first'); await stripe('POST', 'refunds', { payment_intent: b.stripeId }, 'refund-' + b.stripeId); }
  else if (b.captureId) { if (!C.keys().paypal) throw say('Connect PayPal again first'); await C.paypal('POST', '/v2/payments/captures/' + b.captureId + '/refund', {}, 'refund-' + b.captureId); }
  return change(null, 'markRefunded', { id });
}
function fromStripe(raw, header) {
  const WH = (C.stripeKeys() || {}).wh;
  const v = String(header || '').split(',').map(x => x.split('=')), t = (v.find(x => x[0] === 't') || [])[1];
  if (!WH || !t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const want = Buffer.from(crypto.createHmac('sha256', WH).update(t + '.' + raw).digest('hex'));
  return v.some(x => { const g = Buffer.from(x[1] || ''); return x[0] === 'v1' && g.length === want.length && crypto.timingSafeEqual(g, want); });
}
function rawBody(req, done) { const c = []; let n = 0; req.on('data', b => { n += b.length; n > 1e6 ? req.destroy() : c.push(b); }); req.on('end', () => done(Buffer.concat(c).toString('utf8'))); }

let tries = []; // posts from the page in the last hour
/* visits are counted on this server, with no cookies and nothing about the person */
let seen = {}, starts = new Set();
const count = k => { const d = S.dayOf(Date.now(), read().account.timezone); (seen[d] = seen[d] || { v: 0, s: 0 })[k]++; };
setInterval(() => { const x = seen; seen = {}; Object.keys(x).forEach(day => change(null, 'event.stat', { day, v: x[day].v, s: x[day].s })); if (starts.size > 5000) starts.clear(); }, 20000).unref();
setInterval(C.tick, 30000); setTimeout(C.tick, 1500);
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x').pathname;
  const later = fn => fn().catch(e => { if (!e.expected) console.error(e.service ? e.message : e); json(res, e.expected ? 400 : 502, { error: e.expected ? e.message : e.service && !url.startsWith('/api/connect') ? e.service + ' isn\u2019t answering right now. Please try again.' : 'Something went wrong. Please try again.' }); });
  const guard = fn => { try { fn(); } catch (e) { if (!e.expected) console.error(e); json(res, e.expected ? 400 : 500, { error: e.expected ? e.message : 'Something went wrong while saving' }); } };

  /* bookings, payments, moves and cancellations from your page, Make.com or a webhook */
  if (url === '/api/events' && req.method === 'POST') {
    if (!EVENTS_KEY || !same(req.headers['x-key'] || '', EVENTS_KEY)) return json(res, 401, { error: 'Wrong or missing key' });
    return body(req, p => guard(() => { if (!p) return json(res, 400, { error: 'Send JSON' }); if (p.type === 'booking' && Adm.shut(admin())) return json(res, 400, { error: 'New bookings are paused right now' }); json(res, 200, { ok: true, ...change(res, 'event.' + (['booking', 'payment', 'move', 'cancel'].includes(p.type) ? p.type : ''), p).result }); soon(); }));
  }
  /* the public landing page: no password, no client details */
  const asset = u => fs.readFile(path.join(__dirname, u), (e, buf) => e ? send(res, 404, 'Not found', 'text/plain') : send(res, 200, buf, TYPES[path.extname(u)] || 'application/octet-stream'));
  if (req.method === 'GET' && /^\/page(\.html|\/[\w-]+)?$/.test(url) && url !== '/page/photo') return guard(() => {
    /* name and photo in the page itself, so the link looks right in WhatsApp, Instagram and Facebook */
    const s = read(), p = Types.fill(s.page), e = v => String(v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), open = isOpen(s), key = (/^\/page\/([\w-]+)$/.exec(url) || [])[1], one = key && open && S.findSession(s.services.filter(v => v.on), key);
    if (key && !one) { res.writeHead(302, { Location: '../page' }); return res.end(); } // a session that's gone: show the main page
    const site = (/^https/.test(req.headers['x-forwarded-proto'] || '') ? 'https' : 'http') + '://' + (req.headers.host || 'localhost');
    const pic = one && one.image || p.photo, title = one ? one.name + ' with ' + s.account.name : open ? s.account.name + ', ' + p.role : 'Opening soon', meta = [['og:type', 'website'], ['og:title', title], ['og:description', open ? one && one.summary || p.about || 'Book a session online.' : ''], ['og:image', open && pic ? (pic.startsWith('data:') ? site + '/page/photo' + (pic === p.photo ? '' : '?s=' + one.id) : pic) : ''], ['og:url', site + '/page' + (one ? '/' + S.slug(s.services, one) : '')]];
    send(res, 200, fs.readFileSync(path.join(__dirname, 'page.html'), 'utf8').replace('<head>', '<head>\n<base href="' + (key ? '../' : './') + '" />').replace('<script src', '<script>window.PAGE_PATHS = 1</script>\n<script src').replace(/<title>.*<\/title>/, () => '<title>' + e(title) + '</title>\n<meta name="description" content="' + e(meta[2][1]) + '" />\n' + meta.filter(m => m[1]).map(m => '<meta property="' + m[0] + '" content="' + e(m[1]) + '" />').join('\n')), TYPES['.html']);
  });
  if (req.method === 'GET' && url === '/page/photo') return guard(() => { const s = read(), p = s.page, v = S.byId(s.services, new URL(req.url, 'http://x').searchParams.get('s')), m = isOpen(s) && /^data:(image\/\w+);base64,(.+)$/.exec((v ? v.on && v.image : p.photo) || ''); m ? send(res, 200, Buffer.from(m[2], 'base64'), m[1]) : send(res, 404, 'Not found', 'text/plain'); });
  if (req.method === 'GET' && /^\/assets\/coach\/[\w-][\w.-]*$/.test(url)) return asset(url);
  if (url === '/api/page' && req.method === 'GET') return guard(() => { const s = read(); json(res, 200, isOpen(s) ? Object.assign(S.publicView(s, Date.now(), new URL(req.url, 'http://x').searchParams.get('t')), pub()) : { closed: true, name: s.account.name, page: { brand: Types.fill(s.page).brand } }); });
  if (url === '/api/stripe' && req.method === 'POST') return rawBody(req, raw => {
    if (!fromStripe(raw, req.headers['stripe-signature'])) return json(res, 400, { error: 'Bad signature' });
    later(async () => { const e = JSON.parse(raw); if (e.type === 'payment_intent.succeeded') { await finish(e.data.object).catch(x => { if (!x.expected) throw x; }); soon(); } json(res, 200, { received: true }); });
  });
  if (url === '/api/stat' && req.method === 'POST') { req.resume(); if (isOpen(read())) count('v'); return json(res, 200, {}); }
  if (req.method === 'GET' && /^\/invoice\/[a-f0-9]{24}$/.test(url)) return guard(() => { const s = read(), b = s.bookings.find(x => x.invoice && x.invoice.key === url.slice(9)); b ? send(res, 200, Auto.invoice(s, b, new URL(req.url, 'http://x').searchParams.has('credit')), TYPES['.html']) : send(res, 404, 'Not found', 'text/plain'); });
  const money = { '/api/checkout': 'stripe', '/api/paid': 'stripe', '/api/pporder': 'paypal', '/api/pppaid': 'paypal' }[url];
  if (money && req.method === 'POST') {
    if (!pub()[money]) return json(res, 400, { error: 'That way to pay isn\u2019t set up' });
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Send JSON' });
    const t = Date.now(); tries = tries.filter(x => x > t - 36e5); if (tries.length >= 200) return json(res, 429, { error: 'It\u2019s busy right now. Please try again in a few minutes.' }); tries.push(t);
    return body(req, p => later(async () => {
      if (!p) throw say('Send JSON');
      if (url === '/api/paid') { if (!/^pi_\w+$/.test(p.id || '')) throw say('That payment link isn\u2019t valid'); const r = await finish(await stripe('GET', 'payment_intents/' + p.id)); if (!r) throw say('That payment isn\u2019t for this page'); return json(res, 200, await withLink(r)); }
      if (url === '/api/pppaid') { if (!/^[A-Z0-9]{8,30}$/.test(p.id || '')) throw say('That payment isn\u2019t valid'); return json(res, 200, await withLink(await finishPaypal(p.id))); }
      if (Adm.shut(admin())) throw say('New bookings are paused right now');
      const q = change(null, 'event.checkout', p).result;
      if (money === 'paypal') {
        const o = await C.paypal('POST', '/v2/checkout/orders', { intent: 'CAPTURE', purchase_units: [{ description: q.service.slice(0, 120), amount: { currency_code: q.currency.toUpperCase(), value: (q.amount / 100).toFixed(2) } }], application_context: { shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' } });
        pending({ [o.id]: { t: Date.now(), amount: q.amount, currency: q.currency, serviceId: p.serviceId, start: q.start, token: p.token, name: q.name, email: q.email, phone: q.phone, wa: q.wa } });
        return json(res, 200, { id: o.id, until: q.until, amount: q.amount });
      }
      const pi = await stripe('POST', 'payment_intents', { amount: q.amount, currency: q.currency, 'allowed_payment_method_types[]': 'card', receipt_email: q.email, description: q.service + ', ' + q.start.slice(0, 10),
        'metadata[app]': 'falcoon-coach', 'metadata[serviceId]': p.serviceId, 'metadata[start]': q.start, 'metadata[token]': p.token, 'metadata[name]': q.name, 'metadata[email]': q.email, 'metadata[phone]': q.phone, 'metadata[wa]': q.wa });
      json(res, 200, { clientSecret: pi.client_secret, until: q.until, amount: q.amount });
    }));
  }
  const open = { '/api/book': 'event.book', '/api/hold': 'event.hold', '/api/review': 'event.review' }[url];
  if (open && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Send JSON' });
    const t = Date.now(); tries = tries.filter(x => x > t - 36e5); if (tries.length >= 200) return json(res, 429, { error: 'It\u2019s busy right now. Please try again in a few minutes.' }); tries.push(t);
    return body(req, p => later(async () => { if (!p) throw say('Send JSON'); if (open !== 'event.review' && Adm.shut(admin())) throw say('New bookings are paused right now'); const r = change(res, open, p).result; if (open === 'event.hold' && p.token && !starts.has(p.token)) { starts.add(p.token); count('s'); } json(res, 200, open === 'event.book' ? await withLink(r) : r); }));
  }
  /* Falcoon's admin dashboard: its own password, never the coach's */
  if (/^\/admin(\/|$)/.test(url)) {
    if (!ADMIN_PASSWORD && COACH_PASSWORD) return send(res, 404, 'Set ADMIN_PASSWORD to use the admin dashboard', 'text/plain');
    if (!signedIn(req, ADMIN_PASSWORD)) { res.setHeader('WWW-Authenticate', 'Basic realm="Falcoon admin"'); return send(res, 401, 'Sign in to continue', 'text/plain'); }
    if (url === '/admin/photo' && req.method === 'GET') return guard(() => { const m = /^data:(image\/\w+);base64,(.+)$/.exec(read().page.photo || ''); m ? send(res, 200, Buffer.from(m[2], 'base64'), m[1]) : send(res, 404, 'Not found', 'text/plain'); });
    const view = a => Adm.join(a, read());
    if (url === '/admin/api/state' && req.method === 'GET') return guard(() => { const a = admin(); if (Adm.sweep(a, Date.now())) saveAdmin(a); json(res, 200, view(a)); });
    if (url === '/admin/api/action' && req.method === 'POST') {
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Send JSON' });
      return body(req, p => guard(() => { if (!p) return json(res, 400, { error: 'Send JSON' }); const o = Adm.apply(admin(), p.action, p.payload, Date.now(), read().account.name); saveAdmin(o.state); json(res, 200, { state: view(o.state), result: o.result }); }));
    }
    return url === '/admin' && req.method === 'GET' ? asset('/admin.html') : send(res, 404, 'Not found', 'text/plain');
  }
  if (!signedIn(req)) { res.setHeader('WWW-Authenticate', 'Basic realm="Falcoon"'); return send(res, 401, 'Sign in to continue', 'text/plain'); }

  if (req.headers.host && /^[\w.:-]+$/.test(req.headers.host) && (url === '/' || url === '/connect/google')) C.site((/^https/.test(req.headers['x-forwarded-proto'] || '') ? 'https' : 'http') + '://' + req.headers.host);
  const go = to => { res.writeHead(302, { Location: to, 'Cache-Control': 'no-store' }); res.end(); };
  if (url === '/connect/google' && req.method === 'GET') { try { return go(C.googleStart()); } catch (e) { return go('/#connections/' + encodeURIComponent(e.message)); } }
  if (url === '/connect/google/back' && req.method === 'GET') return C.googleBack(new URL(req.url, 'http://x').searchParams).then(() => { soon(); go('/#connections/google'); }, e => { if (!e.expected) console.error(e.message); go('/#connections/' + encodeURIComponent(e.expected ? e.message : 'Google didn\u2019t answer. Please try again.')); });
  if (['/api/connect', '/api/disconnect', '/api/retry', '/api/refund'].includes(url) && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Send JSON' });
    return body(req, p => later(async () => {
      if (!p) throw say('Send JSON');
      if (url === '/api/connect') await C.connect(p.name, p.fields); else if (url === '/api/disconnect') await C.disconnect(p.name); else if (url === '/api/retry') await C.retry(p.key); else await refund(p.id);
      soon(); json(res, 200, { state: full(read()), result: {} });
    }));
  }
  if (url === '/api/can' && req.method === 'GET') return json(res, 200, { google: C.hasGoogle() });
  if (url === '/api/state' && req.method === 'GET') return guard(() => { const s = read(), old = JSON.parse(JSON.stringify(s)); if (S.sweep(s, Date.now())) write(old, s); json(res, 200, full(s)); });
  if (url === '/api/action' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Send JSON' });
    return body(req, p => guard(() => { if (!p || String(p.action).startsWith('event.')) return json(res, 400, { error: 'Unknown action' }); const o = change(res, p.action, p.payload); json(res, 200, { state: full(o.state), result: o.result }); soon(); }));
  }
  if (req.method !== 'GET') return json(res, 405, { error: 'Not allowed' });
  if (url !== '/' && url !== '/index.html') return send(res, 404, 'Not found', 'text/plain');
  asset('/index.html');
}).listen(PORT, HOST, () => console.log('Coach dashboard: http://' + (HOST === '127.0.0.1' ? 'localhost' : HOST) + ':' + PORT));
