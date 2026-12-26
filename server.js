/* npm run dev starts Next.js and this data/API service.
   node server.js          ->  http://localhost:4000 (API service)
   node server.js --demo   the same, with a button that opens the sample coach and practice connections. Only for your own computer.
   Reads and saves data/*.json. Settings go in a file called .env (copy .env.example).

   Where things are
     /register  /login  /forgot     a coach makes an account or logs in (email and password, or Google)
     /hannah-whitlock/              that coach's dashboard, only for them
     /hannah-whitlock/page          that coach's landing page, for everyone
     /admin                         Falcoon's own dashboard (ADMIN_PASSWORD) */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
try { fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/).forEach(l => { const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(l); if (m && m[2] && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2'); }); } catch (e) { if (e.code !== 'ENOENT') throw e; }
const S = require('./assets/coach/store.js'), Types = require('./assets/coach/types.js'), Auto = require('./assets/coach/auto.js'), Adm = require('./assets/coach/adm.js');
const env = process.env, { ADMIN_PASSWORD = '', EVENTS_KEY = '', HOST = '127.0.0.1', PORT = 4000 } = env, DEMO = process.argv.includes('--demo') || env.FALCOON_DEMO === '1';
const DATA = env.DATA_DIR || path.join(__dirname, 'data'), HOME = ['127.0.0.1', 'localhost', '::1'].includes(HOST);
if (DEMO && !HOME) { console.error('--demo is only for your own computer. Leave out HOST, or leave out --demo.'); process.exit(1); }
if (!HOME && (!ADMIN_PASSWORD || !/^https:\/\//.test(env.SITE_URL || ''))) { console.error('To run online, set ADMIN_PASSWORD and SITE_URL (starting with https://) in .env first.'); process.exit(1); }
const A = require('./accounts.js')(DATA), say = A.say;
const ROOT = (env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''), COOKIE = /^https:/.test(ROOT) ? '__Host-falcoon' : 'falcoon';

/* ---- one coach: their own folder, connections and counts. k1, the first coach, uses data/ itself; the rest are in data/coaches/ ---- */
const made = new Map(), dirOf = id => id === 'k1' ? DATA : path.join(DATA, 'coaches', id);
function writeIn(dir, old, next) {
  S.FILES.forEach(f => {
    const t = JSON.stringify(next[f], null, 2) + '\n';
    if (old && t === JSON.stringify(old[f], null, 2) + '\n') return;
    fs.writeFileSync(path.join(dir, f + '.json.tmp'), t); fs.renameSync(path.join(dir, f + '.json.tmp'), path.join(dir, f + '.json'));
  });
}
function coach(id) {
  if (made.has(id)) return made.get(id);
  const dir = dirOf(id), file = f => path.join(dir, f + '.json'), info = A.coach(id) || { slug: 'coach' };
  if (!fs.existsSync(file('page'))) fs.writeFileSync(file('page'), JSON.stringify(Types.blank(), null, 2) + '\n');
  if (!fs.existsSync(file('auto'))) fs.writeFileSync(file('auto'), JSON.stringify(Auto.blank(), null, 2) + '\n'); // first run after an update
  const k = { id, dir, slug: info.slug, tries: [], seen: {}, starts: new Set() };
  k.site = () => ROOT + '/' + k.slug;
  k.read = () => { const s = Object.fromEntries(S.FILES.map(f => [f, JSON.parse(fs.readFileSync(file(f), 'utf8'))])); s.auto = Auto.fill(s.auto); return s; };
  k.write = (old, next) => writeIn(dir, old, next);
  k.change = (action, payload) => { const old = k.read(), out = S.apply(old, action, payload, Date.now()); k.write(old, out.state); return out; };
  k.C = require('./connect.js')({ DATA: dir, id, read: k.read, env, demo: DEMO, site: k.site, root: () => ROOT, change: (a, p) => k.change(a, p).result });
  k.soon = () => setImmediate(k.C.tick);
  /* visits are counted on this server, with no cookies and nothing about the person */
  k.count = w => { const d = S.dayOf(Date.now(), k.read().account.timezone); (k.seen[d] = k.seen[d] || { v: 0, s: 0 })[w]++; };
  k.pub = () => { const l = k.read().auto.links, o = {}, st = k.C.stripeKeys(), pp = k.C.paypalKeys(); if (st) { o.stripe = st.pk; if (st.acct) o.stripeAccount = st.acct; } if (pp && l.paypal && l.paypal.on) { o.paypal = l.paypal.pub; if (pp.merchant) o.paypalMerchant = pp.merchant; } return o; };
  made.set(id, k); return k;
}
fs.mkdirSync(DATA, { recursive: true });
if (!fs.existsSync(path.join(DATA, 'account.json'))) writeIn(DATA, null, require('./seed.js')(Date.now(), true));
{ const n = JSON.parse(fs.readFileSync(path.join(DATA, 'account.json'), 'utf8')).name; if (!A.coach('k1') && n !== 'Your name') A.addCoach(n, 'k1'); } // the coach who was here before logins
const everyone = fn => A.coaches().forEach(c => { try { fn(coach(c.id)); } catch (e) { console.error('Coach ' + c.id + ':', e.message); } });

/* ---- a new coach: their own folder, one starter session, and a place in Falcoon's list, waiting for approval ---- */
function newCoach(c, who) {
  const dir = dirOf(c.id); fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const s = require('./seed.js')(Date.now(), true);
  Object.assign(s.account, { name: who.name, email: who.email });
  s.services = [Object.assign(s.services[0], { name: 'First session', price: 50, image: '', video: '', faqs: [], summary: 'Not sure where to start? Start here.', detail: 'We talk through where you are now and what you want, and agree your next step.', includes: ['60 minutes one to one on video', 'Time for all your questions', 'A clear next step to take away'] })];
  writeIn(dir, null, s);
}

/* ---- Falcoon's own list of coaches. A page is open only while Falcoon has it live and the coach has it switched on ---- */
const ADMINFILE = path.join(DATA, 'admin.json');
if (!fs.existsSync(ADMINFILE)) fs.writeFileSync(ADMINFILE, JSON.stringify(Adm.blank(Date.now()), null, 2) + '\n');
const saveAdmin = a => { fs.writeFileSync(ADMINFILE + '.tmp', JSON.stringify(a, null, 2) + '\n'); fs.renameSync(ADMINFILE + '.tmp', ADMINFILE); };
function admin() {
  const a = JSON.parse(fs.readFileSync(ADMINFILE, 'utf8')); let more = false;
  A.coaches().forEach(c => { if (c.id === 'k1' || a.coaches.some(x => x.id === c.id)) return; more = true; const u = A.userOf(c.id) || {}; a.coaches.push({ id: c.id, name: u.name || c.slug, business: '', type: '', place: '', photo: '', status: 'new', fee: 19, email: u.email || '', phone: '', joined: c.createdAt, approvedAt: '', liveAt: '', steps: {}, answers: {}, pays: [], meets: '', note: '', why: '' }); });
  if (more) saveAdmin(a); return a;
}
const statusOf = k => { const a = admin(); return k.id === 'k1' ? (Adm.shut(a) ? 'off' : 'live') : (a.coaches.find(c => c.id === k.id) || {}).status || 'new'; };
const shut = k => statusOf(k) !== 'live', isOpen = (k, s) => s.page.published && !shut(k);
const full = (k, s) => Object.assign(s, { paused: statusOf(k) === 'off' }); // what the coach's dashboard gets
/* the admin screen sees every real coach's name, sessions sold and connections. Never their private notes about clients. */
function adminView(a) {
  a = JSON.parse(JSON.stringify(a)); const NAMES = { stripe: 'Stripe', paypal: 'PayPal', google: 'Google Meet', zoom: 'Zoom' };
  a.coaches.forEach(c => {
    if (c.id === 'k1' || !A.coach(c.id)) return; const s = coach(c.id).read(), on = n => s.auto.links[n] && s.auto.links[n].on, v = s.services.find(x => x.on);
    Object.assign(c, { name: s.account.name, business: s.account.business, email: s.account.email || c.email, phone: s.account.phone, type: s.page.type || c.type, place: s.page.place || '', photo: s.page.photo ? s.page.photo.startsWith('data:') ? 'admin/photo?c=' + c.id : s.page.photo : '', pays: ['stripe', 'paypal'].filter(on).map(n => NAMES[n]), meets: ['google', 'zoom'].filter(on).map(n => NAMES[n])[0] || '' });
    c.answers = Object.assign({}, c.answers, { offer: v ? v.name + ', ' + v.minutes + ' minutes, \u00a3' + v.price : '', payments: c.pays.join(' and ') || 'Not connected yet', assets: s.page.photo ? 'Photo added' : 'No photo yet' });
    s.bookings.forEach(b => { const x = s.clients.find(y => y.id === b.clientId); if (b.status !== 'cancelled' || b.payment === 'refunded') a.sales.push({ id: c.id + '-' + b.id, coachId: c.id, client: x ? x.name : '', email: x ? x.email : '', what: b.service, amount: b.price, status: b.payment, at: b.createdAt }); });
  });
  return Adm.join(a, coach('k1').read());
}

const same = (a, b) => { const h = v => crypto.createHash('sha256').update(String(v)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };
const cookie = (req, n) => { const m = (req.headers.cookie || '').split(/; */).find(x => x.startsWith(n + '=')); return m ? m.slice(n.length + 1) : ''; };
const setCookie = (res, n, v, secs) => { const l = [].concat(res.getHeader('Set-Cookie') || []); l.push(n + '=' + v + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + secs + (/^__Host-/.test(n) ? '; Secure' : '')); res.setHeader('Set-Cookie', l); };
const userOf = req => A.who(cookie(req, COOKIE)), letIn = (res, u) => setCookie(res, COOKIE, A.open(u), u.admin ? 86400 : 30 * 86400);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const send = (res, code, body, type) => { res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin' }); res.end(body); };
const json = (res, code, o) => send(res, code, JSON.stringify(o));
function body(req, done) {
  let t = ''; req.setEncoding('utf8');
  req.on('data', c => { t += c; if (t.length > 6e6) req.destroy(); });
  req.on('end', () => { let o; try { o = JSON.parse(t); } catch (e) { o = null; } done(o && typeof o === 'object' ? o : null); });
}
/* the page waits a moment for the private meeting link, then goes on without it */
async function withLink(k, r) { if (r && r.bookingId) { await Promise.race([k.C.meeting(r.bookingId).catch(() => {}), new Promise(x => setTimeout(x, 6000))]); const b = S.byId(k.read().bookings, r.bookingId); if (b && b.link) r.meetingLink = b.link; k.soon(); } return r; }
/* Turns a finished payment into a booking. Safe to run twice for the same payment. */
async function finish(k, pi) {
  const m = pi.metadata || {};
  if (m.app !== 'falcoon-coach') return null;
  if (pi.status !== 'succeeded') throw say('That payment hasn\u2019t gone through');
  try { return k.change('event.paid', { stripeId: pi.id, amount: pi.amount, serviceId: m.serviceId, start: m.start, token: m.token, name: m.name, email: m.email, phone: m.phone, wa: m.wa }).result; }
  catch (e) {
    if (e.message !== 'taken') throw e;
    await k.C.stripe('POST', 'refunds', { payment_intent: pi.id }, 'refund-' + pi.id);
    if (!(k.read().hours.refunded || []).includes(pi.id)) k.change('event.refunded', { stripeId: pi.id });
    throw say('Sorry, that time was taken while you were paying. We\u2019ve refunded you in full. Please pick another time.');
  }
}
/* PayPal orders waiting to be paid, kept on disk so a restart loses nothing */
const pending = (k, o) => { const PEND = path.join(k.dir, 'pending.json'); let p = {}; try { p = JSON.parse(fs.readFileSync(PEND, 'utf8')); } catch (e) {} if (o) { Object.keys(p).forEach(x => { if (p[x].t < Date.now() - 1728e5) delete p[x]; }); Object.assign(p, o); fs.writeFileSync(PEND, JSON.stringify(p), { mode: 0o600 }); } return p; };
async function finishPaypal(k, id) {
  const q = pending(k)[id]; if (!q) throw say('That payment isn\u2019t for this page');
  let o; try { o = await k.C.paypal('POST', '/v2/checkout/orders/' + id + '/capture', {}, 'cap-' + id); } catch (e) { o = await k.C.paypal('GET', '/v2/checkout/orders/' + id); if (o.status !== 'COMPLETED') throw e.status === 422 ? say('PayPal couldn\u2019t take that payment. Please try another way to pay.') : e; }
  const cap = o.purchase_units[0].payments.captures[0], paid = Math.round(cap.amount.value * 100);
  if (cap.status !== 'COMPLETED' || paid !== q.amount || cap.amount.currency_code.toLowerCase() !== q.currency) throw say('PayPal is still checking that payment. We\u2019ll be in touch.');
  try { return k.change('event.paid', Object.assign({}, q, { stripeId: 'paypal_' + id, captureId: cap.id })).result; }
  catch (e) {
    if (e.message !== 'taken') throw e;
    await k.C.paypal('POST', '/v2/payments/captures/' + cap.id + '/refund', {}, 'refund-' + id);
    if (!(k.read().hours.refunded || []).includes('paypal_' + id)) k.change('event.refunded', { stripeId: 'paypal_' + id });
    throw say('Sorry, that time was taken while you were paying. We\u2019ve refunded you in full. Please pick another time.');
  }
}
/* sends the money back where it came from, then marks it */
async function refund(k, id) {
  const b = S.byId(k.read().bookings, id); if (!b || b.payment !== 'paid') throw say('This one hasn\u2019t been paid');
  if (/^pi_/.test(b.stripeId || '')) { if (!k.C.stripeKeys()) throw say('Connect Stripe again first'); await k.C.stripe('POST', 'refunds', { payment_intent: b.stripeId }, 'refund-' + b.stripeId); }
  else if (b.captureId) { if (!k.C.paypalKeys()) throw say('Connect PayPal again first'); await k.C.paypal('POST', '/v2/payments/captures/' + b.captureId + '/refund', {}, 'refund-' + b.captureId); }
  return k.change('markRefunded', { id });
}
function fromStripe(raw, header, WH) {
  const v = String(header || '').split(',').map(x => x.split('=')), t = (v.find(x => x[0] === 't') || [])[1];
  if (!WH || !t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const want = Buffer.from(crypto.createHmac('sha256', WH).update(t + '.' + raw).digest('hex'));
  return v.some(x => { const g = Buffer.from(x[1] || ''); return x[0] === 'v1' && g.length === want.length && crypto.timingSafeEqual(g, want); });
}
function rawBody(req, done) { const c = []; let n = 0; req.on('data', b => { n += b.length; n > 1e6 ? req.destroy() : c.push(b); }); req.on('end', () => done(Buffer.concat(c).toString('utf8'))); }

setInterval(() => everyone(k => { const x = k.seen; k.seen = {}; Object.keys(x).forEach(day => k.change('event.stat', { day, v: x[day].v, s: x[day].s })); if (k.starts.size > 5000) k.starts.clear(); }), 20000).unref();
const tickAll = () => everyone(k => { k.C.tick(); }); setInterval(tickAll, 30000); setTimeout(tickAll, 1500);

const DEMOKEY = crypto.randomBytes(18).toString('hex'), anyone = () => A.coaches().length ? coach(A.coaches()[0].id) : { C: require('./connect.js')({ DATA, env, root: () => ROOT, site: () => ROOT, read: () => null, change: () => {} }) };
/* what the landing page's first section and its payment buttons need, before anything else loads */
const topOf = (k, s, p, open, owner, inner) => { const b = k.pub(), o = {}; if (b.stripeAccount) o.stripeAccount = b.stripeAccount; if (b.paypalMerchant) o.paypalMerchant = b.paypalMerchant; return open && !inner ? Object.assign(o, { top: { name: s.account.name, role: p.role || '', about: p.about || '', photo: p.photo ? p.photo.startsWith('data:') ? 'page/photo' : p.photo : '', brand: p.brand || '#012169', experience: p.experience || '', place: p.place || '', mine: owner } }) : o; };

/* photos and the setup steps save straight into the coach's files */
const isPhoto = v => typeof v === 'string' && v.length < 3e6 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(v);
const text = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max);
const WORK = ['nutrition', 'training', 'yoga', 'counselling', 'life', 'physio'];
const MINE = {
  photo(s, p) { if (p.data !== '' && !isPhoto(p.data)) throw say('Choose a JPG or PNG photo'); if (p.slot === 'me') s.page.photo = p.data; else { const v = S.byId(s.services, p.slot); if (!v) throw say('That session isn\u2019t there any more'); v.image = p.data; } },
  about(s, p) {
    const name = text(p.name, 80); if (name.length < 2) throw say('Add your name'); if (!WORK.includes(p.type)) throw say('Choose what you do');
    if (s.page.type !== p.type && !s.page.published) { const old = s.page; s.page = Object.assign(Types.blank(p.type), { photo: old.photo || '' }); if (!s.page.type) s.page.type = p.type; } // starter wording for this work; never over a finished page
    Object.assign(s.account, { name, business: text(p.business, 80) }); s.page.place = text(p.place, 80);
  },
  session(s, p) {
    const v = s.services[0], name = text(p.name, 60), minutes = Math.round(+p.minutes), price = Math.round(+p.price * 100) / 100; if (name.length < 2) throw say('Give the session a name'); if (!(minutes >= 10 && minutes <= 240)) throw say('Choose how long it is'); if (!(price >= 0 && price <= 5000)) throw say('Check the price');
    v.includes = (v.includes || []).map(x => x.replace(/^\d+ minutes/, minutes + ' minutes')); Object.assign(v, { name, minutes, price, on: true });
  },
  paylink(s, p) { const u = text(p.url, 300); if (u && !/^https:\/\/[^\s"'<>]+$/.test(u)) throw say('Paste the full link, starting with https://'); s.account.paymentLink = u; },
  finish(s) { s.page.published = true; } // it opens to visitors when Falcoon puts the coach live
};
function mine(k, u) {
  const s = k.read(), l = s.auto.links || {}, links = {};
  ['stripe', 'paypal', 'google', 'zoom', 'mail', 'whatsapp', 'make'].forEach(n => { const x = l[n] || {}; links[n] = { on: !!x.on, wait: !!x.wait, note: x.note || '' }; });
  return { me: { name: u ? u.name : s.account.name, email: u ? u.email : '' }, account: { name: s.account.name, business: s.account.business, email: s.account.email, paymentLink: s.account.paymentLink }, page: { type: s.page.type || '', place: s.page.place || '', photo: s.page.photo || '', published: !!s.page.published }, services: s.services.map(v => ({ id: v.id, name: v.name, minutes: v.minutes, price: v.price, on: v.on, image: v.image || '' })), links, ready: k.C.ready(), status: statusOf(k), address: k.site() + '/page', demo: DEMO, sample: !u };
}
http.createServer((req, res) => {
  let U; try { U = new URL(req.url, 'http://x'); } catch (e) { return send(res, 400, 'Bad request', 'text/plain'); }
  let url = U.pathname, k = null, slug = '';
  const later = fn => fn().catch(e => { if (!e.expected) console.error(e.service ? e.message : e); json(res, e.expected ? 400 : 502, { error: e.expected ? e.message : e.service && !/\/api\/connect$/.test(url) ? e.service + ' isn\u2019t answering right now. Please try again.' : 'Something went wrong. Please try again.' }); });
  const guard = fn => { try { fn(); } catch (e) { if (!e.expected) console.error(e); json(res, e.expected ? 400 : 500, { error: e.expected ? e.message : 'Something went wrong while saving' }); } };
  const go = to => { res.writeHead(302, { Location: to, 'Cache-Control': 'no-store' }); res.end(); };
  const isJson = () => /^application\/json/.test(req.headers['content-type'] || '') || (json(res, 415, { error: 'Send JSON' }), false);
  const asset = u => { const file = u.startsWith('/assets/') ? path.join(__dirname, 'public', u) : path.join(__dirname, u); fs.readFile(file, (e, buf) => e ? send(res, 404, 'Not found', 'text/plain') : send(res, 200, buf, TYPES[path.extname(u)] || 'application/octet-stream')); };
  const home = u => { const c = A.coach(u.coach), s = coach(c.id); return '/' + c.slug + (s.read().page.published ? '/' : '/setup'); };
  try {
    /* /hannah-whitlock/... belongs to that coach. Calls without the name (older links) use the page they came from, then who is signed in. */
    const seg = /^\/([a-z0-9-]+)(\/.*)?$/.exec(url), hit = seg && A.bySlug(seg[1]);
    if (hit) { if (!seg[2]) return go('/' + hit.slug + '/page' + U.search); slug = hit.slug; k = coach(hit.id); url = seg[2]; }
  } catch (e) { console.error(e); return send(res, 500, 'Something went wrong', 'text/plain'); }
  if (req.method === 'GET' && /^\/assets\/(coach|start)\/[\w-][\w.-]*$/.test(url)) return asset(url);

  /* ---- making an account and logging in ---- */
  if (!slug) {
    if (req.method === 'GET' && ['/register', '/login', '/forgot', '/reset', '/admin/login'].includes(url)) { const u = userOf(req); if (u && url !== '/reset' && url !== '/admin/login') return go(home(u)); return send(res, 204, '', 'text/plain'); }
    if (req.method === 'GET' && url === '/') { const u = userOf(req); return go(u ? home(u) : '/login'); }
    if (req.method === 'GET' && url === '/auth/can') return json(res, 200, { google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), sample: DEMO && !!A.coach('k1') });
    if (req.method === 'POST' && url.startsWith('/auth/')) {
      if (!isJson()) return;
      return body(req, p => later(async () => {
        if (!p) throw say('Send JSON');
        if (url === '/auth/register') { A.throttle('new', 60)(); const u = await A.register(p, newCoach); letIn(res, u); return json(res, 200, { go: '/' + A.coach(u.coach).slug + '/setup' }); }
        if (url === '/auth/login') { const u = await A.login(p); letIn(res, u); return json(res, 200, { go: home(u) }); }
        if (url === '/auth/logout') { A.close(cookie(req, COOKIE)); setCookie(res, COOKIE, '', 0); return json(res, 200, { go: '/login' }); }
        if (url === '/auth/reset') { const u = await A.reset(p); letIn(res, u); return json(res, 200, { go: home(u) }); }
        if (url === '/auth/forgot') { // the answer is the same whether or not there's an account
          A.throttle('forgot:' + String(p.email || '').toLowerCase().slice(0, 200), 3)(); const f = A.forgot(p.email);
          if (f) { const to = ROOT + '/reset#' + f.token; if (DEMO) console.log('Password link for ' + f.user.email + ': ' + to); else anyone().C.falcoonMail(f.user.email, 'Choose a new Falcoon password', 'Hello' + (f.user.name ? ' ' + f.user.name : '') + ',\n\nUse this link to choose a new password. It works once, for an hour.\n\n' + to + '\n\nIf you didn\u2019t ask for this, you can ignore it.').catch(e => console.error('Password email:', e.message)); }
          return json(res, 200, { sent: true });
        }
        if (url === '/auth/admin') { const miss = A.throttle('admin', 8); if (!ADMIN_PASSWORD || !same(p.password || '', ADMIN_PASSWORD)) { miss(); throw say('That password isn\u2019t right'); } setCookie(res, COOKIE + '-admin', A.open({ admin: A.adminMark(ADMIN_PASSWORD) }), 86400); return json(res, 200, { go: '/admin' }); }
        if (url === '/auth/sample' && DEMO && A.coach('k1')) { setCookie(res, 'falcoon-sample', DEMOKEY, 86400); return json(res, 200, { go: '/' + A.coach('k1').slug + '/' }); }
        json(res, 404, { error: 'Not found' });
      }));
    }
    if (req.method === 'GET' && url === '/auth/google') {
      if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return go('/login'); const st = crypto.randomBytes(18).toString('hex'); setCookie(res, 'falcoon-g', st, 900);
      return go((env.TEST_API ? env.TEST_API + '/google-signin' : 'https://accounts.google.com/o/oauth2/v2/auth') + '?' + new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: ROOT + '/auth/google/back', response_type: 'code', state: st, scope: 'openid email profile', prompt: 'select_account' }));
    }
    if (req.method === 'GET' && url === '/auth/google/back') return (async () => {
      const st = cookie(req, 'falcoon-g'), q = U.searchParams; setCookie(res, 'falcoon-g', '', 0); if (!st || !same(st, q.get('state') || '') || !q.get('code')) return go('/login#' + encodeURIComponent('Google sign-in didn\u2019t finish. Please try again.'));
      const r = await fetch(env.TEST_API ? env.TEST_API + '/google-token' : 'https://oauth2.googleapis.com/token', { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000), body: new URLSearchParams({ code: q.get('code'), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: ROOT + '/auth/google/back', grant_type: 'authorization_code' }) });
      const t = await r.json(), i = JSON.parse(Buffer.from(String(t.id_token).split('.')[1], 'base64url').toString()); // straight from Google over HTTPS
      if (i.aud !== env.GOOGLE_CLIENT_ID || !i.sub || !i.email || i.email_verified !== true) throw new Error('Google sent no checked email');
      const u = A.google({ sub: i.sub, email: i.email, name: text(i.name, 80) }, newCoach); letIn(res, u); go(home(u));
    })().catch(e => { console.error('Google sign-in:', e.message); go('/login#' + encodeURIComponent('Google didn\u2019t answer. Please try again.')); });

    /* Falcoon's admin dashboard: its own password, never a coach's */
    if (/^\/admin(\/|$)/.test(url)) {
      if (!ADMIN_PASSWORD && !DEMO) return send(res, 404, 'Set ADMIN_PASSWORD in .env to use the admin dashboard', 'text/plain');
      if (ADMIN_PASSWORD && !A.admin(cookie(req, COOKIE + '-admin'), ADMIN_PASSWORD)) return url === '/admin' && req.method === 'GET' ? go('/admin/login') : json(res, 401, { error: 'Please log in again' });
      if (url === '/admin/photo' && req.method === 'GET') return guard(() => { const c = A.coach(U.searchParams.get('c') || 'k1'), m = c && /^data:(image\/\w+);base64,(.+)$/.exec(coach(c.id).read().page.photo || ''); m ? send(res, 200, Buffer.from(m[2], 'base64'), m[1]) : send(res, 404, 'Not found', 'text/plain'); });
      if (url === '/admin/api/state' && req.method === 'GET') return guard(() => { const a = admin(); if (Adm.sweep(a, Date.now())) saveAdmin(a); json(res, 200, adminView(a)); });
      if (url === '/admin/api/action' && req.method === 'POST') { if (!isJson()) return; return body(req, p => guard(() => { if (!p) return json(res, 400, { error: 'Send JSON' }); const o = Adm.apply(admin(), p.action, p.payload, Date.now(), coach('k1').read().account.name); saveAdmin(o.state); json(res, 200, { state: adminView(o.state), result: o.result }); })); }
      return url === '/admin' && req.method === 'GET' ? asset('/admin.html') : send(res, 404, 'Not found', 'text/plain');
    }
    /* one Stripe webhook for every coach: Stripe says whose account it was */
    if (url === '/api/stripe/coaches' && req.method === 'POST') return rawBody(req, raw => {
      if (!fromStripe(raw, req.headers['stripe-signature'], env.STRIPE_WEBHOOK_SECRET)) return json(res, 400, { error: 'Bad signature' });
      later(async () => {
        const e = JSON.parse(raw), c = A.coaches().map(x => coach(x.id)).find(x => { const s = x.C.keys().stripe; return s && s.acct && s.acct === e.account; });
        if (c && e.type === 'payment_intent.succeeded') { await finish(c, e.data.object).catch(x => { if (!x.expected) throw x; }); c.soon(); }
        if (c && e.type === 'account.application.deauthorized') c.C.gone('stripe'); // the coach disconnected on Stripe's side
        json(res, 200, { received: true });
      });
    });
  }
  const user = userOf(req), sample = DEMO && same(cookie(req, 'falcoon-sample'), DEMOKEY);
  if (!k) { const m = /^https?:\/\/[^/]+\/([a-z0-9-]+)\//.exec(req.headers.referer || ''), c = m && A.bySlug(m[1]) || user && !/^\/page/.test(url) && A.coach(user.coach) || A.coach('k1'); if (!c) return send(res, 404, 'Not found', 'text/plain'); k = coach(c.id); }
  const owner = !!(user && user.coach === k.id) || sample && k.id === 'k1';
  const C = k.C, read = k.read, soon = k.soon, change = k.change;

  /* bookings, payments, moves and cancellations from your page, Make.com or a webhook */
  if (url === '/api/events' && req.method === 'POST') {
    if (!EVENTS_KEY || !same(req.headers['x-key'] || '', EVENTS_KEY)) return json(res, 401, { error: 'Wrong or missing key' });
    return body(req, p => guard(() => { if (!p) return json(res, 400, { error: 'Send JSON' }); if (p.type === 'booking' && shut(k)) return json(res, 400, { error: 'New bookings are paused right now' }); json(res, 200, { ok: true, ...change('event.' + (['booking', 'payment', 'move', 'cancel'].includes(p.type) ? p.type : ''), p).result }); soon(); }));
  }
  /* the public landing page: no password, no client details */
  if (req.method === 'GET' && /^\/page(\.html|\/[\w-]+)?$/.test(url) && url !== '/page/photo') return guard(() => {
    /* name and photo in the page itself, so the link looks right in WhatsApp, Instagram and Facebook */
    const s = read(), p = Types.fill(s.page), e = v => String(v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), open = isOpen(k, s) || owner, key = (/^\/page\/([\w-]+)$/.exec(url) || [])[1], one = key && open && S.findSession(s.services.filter(v => v.on), key);
    if (key && !one) { res.writeHead(302, { Location: '../page' }); return res.end(); } // a session that's gone: show the main page
    const site = k.site();
    const pic = one && one.image || p.photo, title = one ? one.name + ' with ' + s.account.name : open ? s.account.name + ', ' + p.role : 'Opening soon', meta = [['og:type', 'website'], ['og:title', title], ['og:description', open ? one && one.summary || p.about || 'Book a session online.' : ''], ['og:image', open && pic ? (pic.startsWith('data:') ? site + '/page/photo' + (pic === p.photo ? '' : '?s=' + one.id) : pic) : ''], ['og:url', site + '/page' + (one ? '/' + S.slug(s.services, one) : '')]];
    send(res, 200, fs.readFileSync(path.join(__dirname, 'page.html'), 'utf8').replace('<head>', '<head>\n<base href="' + (key ? '../' : './') + '" />').replace('<script src', () => '<script>window.PAGE_PATHS = 1; window.FALCOON = ' + JSON.stringify(topOf(k, s, p, open, owner, !!key)).replace(/</g, '\\u003c') + ';</script>\n<script src').replace(/<title>.*<\/title>/, () => '<title>' + e(title) + '</title>\n<meta name="description" content="' + e(meta[2][1]) + '" />\n' + meta.filter(m => m[1]).map(m => '<meta property="' + m[0] + '" content="' + e(m[1]) + '" />').join('\n')), TYPES['.html']);
  });
  if (req.method === 'GET' && url === '/page/photo') return guard(() => { const s = read(), p = s.page, v = S.byId(s.services, new URL(req.url, 'http://x').searchParams.get('s')), m = (isOpen(k, s) || owner) && /^data:(image\/\w+);base64,(.+)$/.exec((v ? v.on && v.image : p.photo) || ''); m ? send(res, 200, Buffer.from(m[2], 'base64'), m[1]) : send(res, 404, 'Not found', 'text/plain'); });
  if (url === '/api/page' && req.method === 'GET') return guard(() => { const s = read(), open = isOpen(k, s) || owner; json(res, 200, open ? Object.assign(S.publicView(s, Date.now(), U.searchParams.get('t')), k.pub(), { mine: owner }) : { closed: true, name: s.account.name, page: { brand: Types.fill(s.page).brand }, mine: owner }); });
  if (url === '/api/stripe' && req.method === 'POST') return rawBody(req, raw => {
    if (!fromStripe(raw, req.headers['stripe-signature'], (C.stripeKeys() || {}).wh)) return json(res, 400, { error: 'Bad signature' });
    later(async () => { const e = JSON.parse(raw); if (e.type === 'payment_intent.succeeded') { await finish(k, e.data.object).catch(x => { if (!x.expected) throw x; }); soon(); } json(res, 200, { received: true }); });
  });
  if (url === '/api/stat' && req.method === 'POST') { req.resume(); if (isOpen(k, read()) && !owner) k.count('v'); return json(res, 200, {}); }
  if (req.method === 'GET' && /^\/invoice\/[a-f0-9]{24}$/.test(url)) return guard(() => { const s = read(), b = s.bookings.find(x => x.invoice && x.invoice.key === url.slice(9)); b ? send(res, 200, Auto.invoice(s, b, new URL(req.url, 'http://x').searchParams.has('credit')), TYPES['.html']) : send(res, 404, 'Not found', 'text/plain'); });
  const money = { '/api/checkout': 'stripe', '/api/paid': 'stripe', '/api/pporder': 'paypal', '/api/pppaid': 'paypal' }[url];
  if (money && req.method === 'POST') {
    if (!k.pub()[money]) return json(res, 400, { error: 'That way to pay isn\u2019t set up' });
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Send JSON' });
    const t = Date.now(), tries = k.tries = k.tries.filter(x => x > t - 36e5); if (tries.length >= 200) return json(res, 429, { error: 'It\u2019s busy right now. Please try again in a few minutes.' }); tries.push(t);
    return body(req, p => later(async () => {
      if (!p) throw say('Send JSON');
      if (url === '/api/paid') { if (!/^pi_\w+$/.test(p.id || '')) throw say('That payment link isn\u2019t valid'); const r = await finish(k, await C.stripe('GET', 'payment_intents/' + p.id)); if (!r) throw say('That payment isn\u2019t for this page'); return json(res, 200, await withLink(k, r)); }
      if (url === '/api/pppaid') { if (!/^[A-Z0-9]{8,30}$/.test(p.id || '')) throw say('That payment isn\u2019t valid'); return json(res, 200, await withLink(k, await finishPaypal(k, p.id))); }
      if (shut(k)) throw say('New bookings are paused right now');
      const q = change('event.checkout', p).result;
      if (money === 'paypal') {
        const o = await C.paypal('POST', '/v2/checkout/orders', { intent: 'CAPTURE', purchase_units: [Object.assign(k.pub().paypalMerchant ? { payee: { merchant_id: k.pub().paypalMerchant } } : {}, { description: q.service.slice(0, 120), amount: { currency_code: q.currency.toUpperCase(), value: (q.amount / 100).toFixed(2) } })], application_context: { shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' } });
        pending(k, { [o.id]: { t: Date.now(), amount: q.amount, currency: q.currency, serviceId: p.serviceId, start: q.start, token: p.token, name: q.name, email: q.email, phone: q.phone, wa: q.wa } });
        return json(res, 200, { id: o.id, until: q.until, amount: q.amount });
      }
      const pi = await C.stripe('POST', 'payment_intents', { amount: q.amount, currency: q.currency, 'allowed_payment_method_types[]': 'card', receipt_email: q.email, description: q.service + ', ' + q.start.slice(0, 10),
        'metadata[app]': 'falcoon-coach', 'metadata[serviceId]': p.serviceId, 'metadata[start]': q.start, 'metadata[token]': p.token, 'metadata[name]': q.name, 'metadata[email]': q.email, 'metadata[phone]': q.phone, 'metadata[wa]': q.wa });
      json(res, 200, { clientSecret: pi.client_secret, until: q.until, amount: q.amount });
    }));
  }
  const open = { '/api/book': 'event.book', '/api/hold': 'event.hold', '/api/review': 'event.review' }[url];
  if (open && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Send JSON' });
    const t = Date.now(), tries = k.tries = k.tries.filter(x => x > t - 36e5); if (tries.length >= 200) return json(res, 429, { error: 'It\u2019s busy right now. Please try again in a few minutes.' }); tries.push(t);
    return body(req, p => later(async () => { if (!p) throw say('Send JSON'); if (open !== 'event.review' && shut(k)) throw say('New bookings are paused right now'); const r = change(open, p).result; if (open === 'event.hold' && p.token && !k.starts.has(p.token)) { k.starts.add(p.token); k.count('s'); } json(res, 200, open === 'event.book' ? await withLink(k, r) : r); }));
  }
  /* ---- the brand sends the coach back here after they've signed in there. The cookie says which coach it is ---- */
  const ret = /^\/connect\/(google|stripe|zoom|paypal)\/back$/.exec(url);
  if (ret && !slug && req.method === 'GET') {
    if (!user) return go('/login'); const mk = coach(user.coach), to = '/' + mk.slug + (mk.read().page.published ? '/connect' : '/setup') + '#';
    return mk.C.signedIn(ret[1], U.searchParams).then(() => { mk.soon(); go(to + ret[1]); }, e => { if (!e.expected) console.error(e.message); go(to + 'say:' + encodeURIComponent(e.expected ? e.message : 'That didn\u2019t connect. Please try again.')); });
  }

  /* ---- from here on, only the coach it belongs to ---- */
  if (!owner) return req.method === 'GET' && !url.startsWith('/api/') ? go(user ? home(user) : '/login') : json(res, 401, { error: 'Please log in again' });
  if (!slug && req.method === 'GET' && !url.startsWith('/api/')) return go('/' + k.slug + url + U.search);
  if (req.method === 'GET' && ['/setup', '/connect', '/photos'].includes(url)) return asset('/me.html');
  const out = /^\/connect\/(google|stripe|zoom|paypal|mail|whatsapp)$/.exec(url);
  if (out && req.method === 'GET') {
    const from = '/' + k.slug + (U.searchParams.has('setup') ? '/setup' : '/connect') + '#';
    if (DEMO && !C.ready()[out[1]]) return asset('/practice.html');
    return C.signIn(out[1]).then(go, e => { if (!e.expected) console.error(e.message); go(from + 'say:' + encodeURIComponent(e.expected ? e.message : 'That didn\u2019t open. Please try again.')); });
  }
  if (url === '/api/me' && req.method === 'GET') return guard(() => json(res, 200, mine(k, user && user.coach === k.id ? user : null)));
  if (url === '/api/me' && req.method === 'POST') { if (!isJson()) return; return body(req, p => guard(() => {
    if (!p || !Object.prototype.hasOwnProperty.call(MINE, p.do)) throw say('Unknown action'); const old = read(), s = JSON.parse(JSON.stringify(old)); MINE[p.do](s, p); k.write(old, s); json(res, 200, mine(k, user && user.coach === k.id ? user : null)); })); }
  if (url === '/api/practice' && req.method === 'POST') { if (!isJson()) return; return body(req, p => guard(() => { C.practice(p && p.name); json(res, 200, {}); })); }
  if (['/api/connect', '/api/disconnect', '/api/retry', '/api/refund'].includes(url) && req.method === 'POST') {
    if (!isJson()) return;
    return body(req, p => later(async () => {
      if (!p) throw say('Send JSON');
      if (url === '/api/connect') await C.connect(p.name, p.fields); else if (url === '/api/disconnect') await C.disconnect(p.name); else if (url === '/api/retry') await C.retry(p.key); else await refund(k, p.id);
      soon(); json(res, 200, { state: full(k, read()), result: {} });
    }));
  }
  if (url === '/api/can' && req.method === 'GET') return json(res, 200, { google: C.hasGoogle() });
  if (url === '/api/state' && req.method === 'GET') return guard(() => { const s = read(), old = JSON.parse(JSON.stringify(s)); if (S.sweep(s, Date.now())) k.write(old, s); json(res, 200, full(k, s)); });
  if (url === '/api/action' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Send JSON' });
    return body(req, p => guard(() => { if (!p || String(p.action).startsWith('event.')) return json(res, 400, { error: 'Unknown action' }); const o = change(p.action, p.payload); json(res, 200, { state: full(k, o.state), result: o.result }); soon(); }));
  }
  if (req.method !== 'GET') return json(res, 405, { error: 'Not allowed' });
  if (url !== '/' && url !== '/index.html') return send(res, 404, 'Not found', 'text/plain');
  asset('/index.html');
}).listen(PORT, HOST, () => {
  console.log('Falcoon web: ' + ROOT + '\nFalcoon API: http://' + HOST + ':' + PORT);
  const r = anyone() && anyone().C.ready(), no = r ? Object.keys(r).filter(x => !r[x]) : []; if (no.length) console.log('Still to set up in .env: ' + no.join(', ') + (DEMO ? ' (you can practise with them here)' : ''));
});
