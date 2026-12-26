/* Two public pages: the coach's profile (sessions, reviews, questions) and one page for each session, with booking in a window. Everything comes from the coach's dashboard. */
(function () {
  'use strict';
  const root = document.getElementById('page'), $ = (q, e) => (e || document).querySelector(q);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const ic = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const TICK = ic('<path d="m5 13 4.500 4.500L19 7"/>'), STAR = ic('<path d="m12 2.500 2.900 6.200 6.800.800-5 4.600 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.600 6.800-.800z"/>'), X = ic('<path d="M6 6l12 12M18 6 6 18"/>');
  const qs = new URLSearchParams(location.search), draft = window.PAGE_DRAFT || qs.has('draft');
  const token = Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, '0')).join('');
  let D = null, st = {}, live = null, skew = 0;
  const now = () => Date.now() + skew, add = (d, n) => Store.addDays(d, n);
  const f = (d, o) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'UTC' }, o)).format(new Date(d + 'T12:00:00Z'));
  const long = d => f(d, { weekday: 'long', day: 'numeric', month: 'long' });
  const money = n => n ? new Intl.NumberFormat('en-GB', { style: 'currency', currency: D.currency, minimumFractionDigits: n % 1 ? 2 : 0 }).format(n) : 'Free';
  const svc = () => D.services.find(s => s.id === st.id), days = m => D.slots[m] || {};
  const two = n => String(n).padStart(2, '0');

  /* one brand colour, made safe to read */
  function paint(hex) {
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = c => c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
    const c = rgb(/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#012169'), L = lum(c); let d = c.slice(); while (1.05 / (lum(d) + .05) < 5) d = d.map(v => v * .93);
    let h = d.slice(); while (1.05 / (lum(h) + .05) < 13) h = h.map(v => v * .93);
    const r = document.documentElement.style; r.setProperty('--hero', h.map(Math.round).join()); r.setProperty('--brand', 'rgb(' + c.join() + ')'); r.setProperty('--on', 1.05 / (L + .05) >= 4.5 ? '#fff' : '#16181d'); r.setProperty('--deep', 'rgb(' + d.map(Math.round).join() + ')');
  }
  const stars = n => '<span class="st" aria-hidden="true">' + [0, 1, 2, 3, 4].map(i => { const p = Math.max(0, Math.min(1, n - i)); return '<span><span class="o">' + STAR + '</span><span class="f" style="width:' + p * 100 + '%">' + STAR + '</span></span>'; }).join('') + '</span>';
  const was = s => s.was > s.price ? '<s aria-label="Usually ' + money(s.was) + '">' + money(s.was) + '</s>' : '';
  const faqs = l => '<div class="qs">' + l.map(q => '<details><summary>' + esc(q.q) + '</summary><p>' + esc(q.a) + '</p></details>').join('') + '</div>';
  function clock() { // the offer countdown, to the second it really ends
    const s = Math.max(0, Math.floor((D.offer.until - now()) / 1000)), d = Math.floor(s / 86400);
    return (d ? d + 'd ' : '') + two(Math.floor(s / 3600) % 24) + 'h ' + two(Math.floor(s / 60) % 60) + 'm ' + two(s % 60) + 's';
  }
  const PREV = ic('<path d="m14 6-6 6 6 6"/>'), NEXT = ic('<path d="m10 6 6 6-6 6"/>'), md = () => $('.md'), short = d => f(d, { weekday: 'short', day: 'numeric', month: 'short' });
  const mon = d => add(d, -Store.weekday(d));

  let at = '';                                               // '' = profile, or a session's id
  const PLAY = ic('<path d="M8 5v14l11-7z"/>');
  const nextOf = s => { const o = days(s.minutes), d = Object.keys(o).sort()[0]; return D.takingBookings && d ? short(d) + ', ' + o[d][0] : ''; };
  const face = c => '<span class="' + c + '">' + (D.page.photo ? '<img src="' + esc(D.page.photo) + '" alt="' + (c === 'pic' ? esc(D.name) : '') + '" style="object-position:' + esc(D.page.photoPosition) + ' 20%">' : esc(D.name.replace(/^(Dr|Mr|Mrs|Ms|Miss)\.? /, '').split(' ').map(x => x[0]).slice(0, 2).join(''))) + '</span>';
  const cover = s => s.image ? '<img src="' + esc(s.image) + '" alt="" loading="lazy">' : '<span class="blank"><b>' + s.minutes + '</b>minutes</span>';
  const said = (l, all) => '<div class="rv">' + l.slice(0, 6).map(v => '<figure>' + (v.stars ? '<div>' + stars(v.stars) + '<span class="vh">' + v.stars + ' out of 5</span></div>' : '') + (v.video ? '<button class="vid" data-v="' + D.page.reviews.indexOf(v) + '" aria-label="Play ' + esc(v.name) + '’s video"><i>' + PLAY + '</i>Play video</button>' : '') + (v.words ? '<blockquote>\u201c' + esc(v.words) + '\u201d</blockquote>' : '') + '<figcaption><span class="ini" aria-hidden="true">' + esc(v.name[0]) + '</span>' + esc(v.name) + '</figcaption></figure>').join('') + '</div>';
  const on = () => D.takingBookings && D.services.length;

  /* every session has its own address: /page/first-consultation, or #first-consultation on plain hosting */
  const find = k => k && D.services.find(s => s.id === k) || D.services.find(s => s.slug === k) || D.services.find(s => s.old.includes(k));
  const here = () => { const k = decodeURIComponent((/\/page\/([^/]+)\/?$/.exec(location.pathname) || [])[1] || location.hash.slice(1)), s = find(k); return s ? s.id : ''; };
  const url = s => window.PAGE_PATHS ? (s ? 'page/' + s.slug : 'page') : (s ? '#' + s.slug : location.pathname + location.search);
  const link = (s, cls, inner, more) => '<a class="' + cls + '" data-go="' + (s ? esc(s.id) : '') + '" href="' + esc(draft ? '#' : url(s)) + '"' + (more || '') + '>' + inner + '</a>';
  function show(data) {
    D = data; if (D.now) skew = D.now - Date.now();
    paint(D.page.brand);
    if (D.closed) { root.innerHTML = '<div class="one"><h1>Opening soon</h1><p>' + esc(D.name) + '’s page isn’t open yet.</p></div>'; return; }
    if (!draft) at = here();
    render();
  }
  /* ---- header and footer. The menu only lists parts that are on the page. ---- */
  const MENU = [['about', 'About'], ['sessions', 'Sessions'], ['steps', 'How it works'], ['reviews', 'Reviews'], ['faqs', 'Questions']];
  const has = (p, k) => p.sections.includes(k) && (k === 'sessions' ? D.services.length : p[k] && p[k].length);
  const menu = p => MENU.filter(m => has(p, m[0])).map(m => '<li><a data-nav="' + m[0] + '" href="' + esc(draft ? '#' : url(null).split('?')[0] + '#' + m[0]) + '">' + m[1] + '</a></li>').join('');
  const brand = p => link(null, 'logo', p.logo ? '<img src="' + esc(p.logo) + '" alt="">' : esc(D.business || D.name), ' aria-label="' + esc(D.business || D.name) + ', home"');
  function header(p, s) {
    const m = menu(p);
    return (on() && D.offer ? '<p class="strip"><span><b>' + D.offer.percent + '% off</b> every session until ' + short(D.offer.ends) + '</span><b class="n" data-clock role="timer" aria-live="off">' + clock() + '</b></p>' : '') +
      '<header class="top"><div class="w">' + brand(p) + '<nav aria-label="Main"><ul class="nav" id="nav">' + m + '</ul></nav>' + (on() ? '<button class="btn hb" data-book="' + esc((s || D.services[0]).id) + '">Book a session</button>' : '') + (m ? '<button class="burger" data-menu="1" aria-expanded="false" aria-controls="nav" aria-label="Menu"><i></i><i></i></button>' : '') + '</div></header>';
  }
  function footer(p) {
    const out = (u, t) => u ? '<li><a href="' + esc(u) + '" target="_blank" rel="noopener">' + t + '</a></li>' : '', name = esc(D.business || D.name);
    const talk = (p.email ? '<li><a href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a></li>' : '') + (D.whatsapp ? out('https://wa.me/' + D.whatsapp, 'WhatsApp') : '') + out(p.instagram, 'Instagram') + out(p.facebook, 'Facebook') + out(p.youtube, 'YouTube');
    const col = (h, l) => l ? '<div><h2>' + h + '</h2><ul>' + l + '</ul></div>' : '';
    return '<footer class="foot" id="foot"><div class="w"><div class="cols4"><div class="fb">' + brand(p) + '<p>' + esc(D.name) + ', ' + esc(p.role) + (p.place ? '<br>' + esc(p.place) : '') + '</p></div>' +
      col('Sessions', D.services.slice(0, 6).map(v => '<li>' + link(v, '', esc(v.name)) + '</li>').join('')) + col('Explore', menu(p)) + col('Get in touch', talk) + '</div>' +
      '<div class="end"><p>\u00a9 ' + D.today.slice(0, 4) + ' ' + name + (p.address ? '. ' + esc(p.address) : '') + '</p>' + (p.privacy || p.terms ? '<ul>' + out(p.privacy, 'Privacy') + out(p.terms, 'Terms') + '</ul>' : '') + '</div></div></footer>';
  }
  function render() {
    const p = D.page, s = D.services.find(x => x.id === at);
    if (!s) at = '';
    if (!draft) document.title = (s ? s.name + ' with ' : '') + D.name + (s ? '' : ', ' + p.role);
    root.innerHTML = header(p, s) +
      '<div class="mainp">' + (s ? sessionPage(s) : profilePage()) + '</div>' + footer(p) + '<dialog class="md" aria-labelledby="bt"><div class="bk"></div></dialog>';
    watch();
    $('.md').addEventListener('close', () => { if (st.step !== 'done') st = {}; });
  }
  function go(id, back) {
    at = id; if (!draft && !back) { try { history.pushState(null, '', url(find(id))); } catch (e) {} }
    render(); (draft ? document.scrollingElement : window).scrollTo({ top: 0, behavior: 'instant' }); const h = $('h1'); if (h) h.focus({ preventScroll: true });
  }

  const ONE = STAR.replace('<svg', '<svg class="one5"');
  const ask = s => D.whatsapp ? '<p class="ask">Not sure yet? <a href="https://wa.me/' + D.whatsapp + '?text=' + encodeURIComponent('Hi ' + D.name.split(' ')[0] + ', I have a question' + (s ? ' about the ' + s.name.toLowerCase() : '') + '.') + '" target="_blank" rel="noopener">Ask ' + esc(D.name.split(' ')[0]) + ' on WhatsApp</a></p>' : '';
  const first = n => n.replace(/^(Dr|Mr|Mrs|Ms|Miss)\.? /, '').split(' ')[0];
  /* session cards, used on the long page and under each session */
  const cardsOf = l => '<div class="ss ' + (D.page.layout === 'list' ? 'list' : 'grid') + '">' + l.map(s => link(s, 's', '<span class="cv">' + cover(s) + '</span><span class="in"><span class="d">' + esc(s.summary || s.name) + '</span><span class="t">' + esc(s.name) + '</span><span class="pf n"><span><span class="p">' + money(s.price) + was(s) + '</span><span class="mute">' + s.minutes + ' min</span></span><span class="go">See more' + NEXT + '</span></span></span>')).join('') + '</div>';
  const soonest = () => on() && D.services.map(nextOf).filter(Boolean)[0];
  const act1 = () => on() ? '<button class="btn" data-book="' + esc(D.services[0].id) + '">Book a session</button>' + (soonest() ? '<button class="nf" data-first="1">Next free<br><b>' + soonest() + '</b></button>' : '') : '<p><b>Bookings are paused.</b> Please check back soon.</p>';
  const sec = (k, cls, html) => '<section id="' + k + '" class="' + cls + '"><div class="w">' + html + '</div></section>';
  /* the parts of the long page. The coach picks which ones show, and in what order. */
  const part = {
    pains: p => p.pains.length && sec('pains', 'pains', '<div class="side2"><h2>Does this sound like you?</h2><div><ul>' + p.pains.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' + (on() ? '<p class="turn">If you said yes, you\u2019re in the right place. <button class="lnk" data-to="sessions">See how we can start</button></p>' : '') + '</div></div>'),
    about: p => p.about && sec('about', 'me', '<div class="mebox">' + face('ava') + '<div><h2>Hi, I\u2019m ' + esc(first(D.name)) + '</h2><p class="bio">' + esc(p.about) + '</p>' + facts(p) + '</div></div>'),
    gains: p => p.gains.length && sec('gains', 'band', '<h2>What we\u2019ll work on</h2><ul class="inc">' + p.gains.map(i => '<li>' + TICK + '<span>' + esc(i) + '</span></li>').join('') + '</ul>'),
    sessions: () => D.services.length && sec('sessions', '', '<h2>Choose where to start</h2>' + cardsOf(D.services)),
    steps: p => p.steps.length && sec('steps', '', '<h2>How it works</h2><ol class="how">' + p.steps.map(x => '<li><h3>' + esc(x.q) + '</h3><p>' + esc(x.a) + '</p></li>').join('') + '</ol>'),
    reviews: p => p.reviews.length && sec('reviews', 'band', '<h2>What clients say</h2>' + said(p.reviews)),
    faqs: p => p.faqs.length && sec('faqs', '', '<div class="side2"><h2>Good to know</h2><div>' + faqs(p.faqs) + (p.note ? '<p class="note">' + esc(p.note) + '</p>' : '') + ask() + '</div></div>')
  };
  const facts = p => { const l = [p.experience, p.place, p.languages && 'Speaks ' + p.languages].filter(Boolean); return l.length ? '<ul class="facts2">' + l.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : ''; };
  const from = () => { const l = D.services.map(s => s.price), m = Math.min(...l); return !l.length ? '' : (D.where === 'Video call' || /Meet|Zoom/.test(D.where) ? 'One to one, on video' : 'One to one') + (m ? ', from ' + money(m) + '.' : '. Your first session can be free.'); };
  function profilePage() {
    const p = D.page, r = D.rating;
    return '<section id="hero" class="hero' + (p.photo ? '' : ' plain') + '">' + (p.photo ? '<div class="ph"><img src="' + esc(p.photo) + '" alt="' + esc(D.name) + '" style="--fx:' + esc(p.photoPosition) + '"></div>' : '') + '<div class="w"><div class="tx"><h1 tabindex="-1">' + esc(D.name) + '</h1><p class="role">' + esc(p.role) + '</p><p class="voice">' + esc(p.line) + '</p></div>' +
      '<div class="more"><p class="bio">' + (p.sections.includes('about') ? from() : esc(p.about) || from()) + '</p><div class="act">' + act1() + '</div>' + (r ? '<p class="stats n">' + stars(r.average) + '<b>' + r.average.toFixed(1) + '</b><span class="vh">out of 5</span> from ' + r.count + (r.count === 1 ? ' review' : ' reviews') + '</p>' : '') + '</div></div></section>' +
      '<div class="long">' + p.sections.map(k => part[k](p) || '').join('') + '</div>' +
      '<section id="close" class="close"><div class="w"><p class="voice">' + esc(p.line) + '</p>' + (on() && D.offer ? '<p class="ofr">' + D.offer.percent + '% off every session until ' + long(D.offer.ends) + '<b class="n" data-clock role="timer" aria-live="off">' + clock() + '</b></p>' : '') + '<div class="act">' + act1() + '</div></div></section>' +
      (on() ? '<div class="buy float" data-float><div class="w"><p class="pr n"><span>' + (soonest() ? 'Next free<br><b>' + soonest() + '</b>' : 'One to one, online') + '</span></p><button class="btn" data-book="' + esc(D.services[0].id) + '">Book a session</button></div></div>' : '');
  }
  /* the small book button follows along, but only while the big ones are off screen */
  let eye = null;
  function watch() {
    if (eye) eye.disconnect(); const big = [...document.querySelectorAll('.hero .act, .close, .foot')], seen = new Set(big); document.body.classList.remove('gone');
    if (!big.length || !window.IntersectionObserver) return;
    eye = new IntersectionObserver(l => { l.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target)); document.body.classList.toggle('gone', !seen.size); }); big.forEach(b => eye.observe(b));
  }
  /* the next free times, one tap from booking */
  let qday = '';
  function quick(s) {
    const o = days(s.minutes), all = Object.keys(o).sort().slice(0, 4); if (!on() || !all.length) return '<p class="mute">' + (on() ? 'No free times right now.' : 'Bookings are paused.') + '</p>';
    if (!all.includes(qday)) qday = all[0]; const l = o[qday], show = l.length <= 6 ? l : [0, 1, 2, 3, 4, 5].map(i => l[Math.round(i * (l.length - 1) / 5)]);
    return '<div class="qd n">' + all.map(d => '<button data-q="' + d + '" aria-pressed="' + (d === qday) + '" aria-label="' + long(d) + '">' + f(d, { weekday: 'short' }) + '<b>' + +d.slice(8) + '</b></button>').join('') + '</div><div class="tm n">' + show.map(t => '<button data-qt="' + t + '">' + t + '</button>').join('') + '</div><button class="lnk" data-book="' + esc(s.id) + '">See all dates and times</button>';
  }
  function sessionPage(s) {
    const p = D.page, mine = p.reviews.filter(r => r.serviceId === s.id), nx = nextOf(s);
    const media = s.video ? '<button class="media" data-play="1" aria-label="Play the intro video">' + cover(s) + '<i>' + PLAY + '</i></button>' : s.image ? '<div class="media">' + cover(s) + '</div>' : '';
    const price = '<p class="pr n"><span class="p">' + money(s.price) + was(s) + '</span><span class="mute">' + s.minutes + ' minutes</span></p>';
    return '<div class="w page one-s">' + link(null, 'back', PREV + 'All sessions') + '<div class="cols"><div class="main">' + media + '<h1 tabindex="-1">' + esc(s.name) + '</h1><div class="host">' + face('ava') + '<p><b>' + esc(D.name) + '</b><br><span class="mute">' + esc(p.role) + '</span></p>' + (s.rating ? '<p class="hr n">' + ONE + '<b>' + s.rating.average.toFixed(1) + '</b> <span class="mute">(' + s.rating.count + ')</span></p>' : '') + '</div>' +
      (s.summary ? '<p class="voice">' + esc(s.summary) + '</p>' : '') + (s.detail ? '<p class="say">' + esc(s.detail) + '</p>' : '') + '<section class="q"><h2>Pick a time</h2><div data-quick>' + quick(s) + '</div></section>' +
      (s.includes.length ? '<section><h2>What you get</h2><ul class="inc">' + s.includes.map(i => '<li>' + TICK + '<span>' + esc(i) + '</span></li>').join('') + '</ul></section>' : '') +
      (p.reviews.length ? '<section class="love"><h2>What clients say</h2>' + said(mine.length ? mine : p.reviews) + '</section>' : '') + (p.sections.includes('steps') ? '<section><h2>How it works</h2><ol class="how">' + p.steps.map(x => '<li><h3>' + esc(x.q) + '</h3><p>' + esc(x.a) + '</p></li>').join('') + '</ol></section>' : '') + '<section><h2>Good to know</h2>' + faqs([{ q: 'Where do we meet?', a: 'Online, on ' + (D.where === 'Video call' ? 'a video call' : D.where) + '. You get the link when you book.' }].concat(s.faqs, p.faqs.filter(x => !/how do we meet/i.test(x.q)))) + (p.note ? '<p class="note">' + esc(p.note) + '</p>' : '') + ask(s) + '</section></div>' +
      '<aside><div class="bookc">' + price + (s.was > s.price && D.offer ? '<p class="save">You save ' + money(s.was - s.price) + ' until ' + short(D.offer.ends) + '</p>' : '') + '<h2>Next free times</h2><div data-quick>' + quick(s) + '</div><p class="sm">UK time. Pay online after you pick.</p></div></aside></div>' + (D.services.length > 1 ? '<section><h2>Not quite right? Try one of these</h2>' + cardsOf(D.services.filter(x => x !== s).slice(0, 3)) + '</section>' : '') + '</div>' +
      '<div class="buy"><div class="w">' + price + '<button class="btn" data-book="' + esc(s.id) + '"' + (on() && nx ? '' : ' disabled') + '>' + (on() ? 'Book now' : 'Paused') + '</button></div></div>';
  }
  const shut = yes => { const b = $('.burger'); if (!b) return; b.setAttribute('aria-expanded', !yes); $('.top').classList.toggle('open', !yes); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.top.open')) { shut(true); $('.burger').focus(); } });
  const toPart = k => { const el = document.getElementById(k); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };
  function openBook(id, any) { st = { id, step: 'time', any }; step(); if (!md().open) md().showModal(); }

  /* ---- the booking window: time, your details, pay ---- */
  const LOCK = ic('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
  const DEMO = '<label class="fl"><span>Card number</span><input value="4242 4242 4242 4242" readonly></label><div class="duo"><label class="fl"><span>Expiry</span><input value="12 / 34" readonly></label><label class="fl"><span>Security code</span><input value="123" readonly></label></div>';
  /* the card form: Stripe's own secure fields, styled to match. In the preview file it's a fixed sample card. */
  const cards = () => (D.stripe || D.paypal) && !draft || !D.stripe && (window.PAGE_ACT || D.try);
  let pay = null;
  const script = (src, why) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => { e.remove(); no(new Error(why)); }; document.head.append(e); });
  const loadStripe = () => window.Stripe ? Promise.resolve() : script('https://js.stripe.com/endive/stripe.js', 'The card form didn’t load. Check your connection and try again.');
  async function mountPaypal(s) {
    try {
      if (!window.paypal) await script('https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(D.paypal) + '&currency=' + D.currency + '&intent=capture&components=buttons', 'PayPal didn’t load. Check your connection and try again.');
      const box = $('#pp'); if (st.step !== 'pay' || !box) return; box.innerHTML = '';
      window.paypal.Buttons({ style: { layout: 'horizontal', tagline: false, height: 48, shape: 'rect', color: 'gold' },
        createOrder: async () => { payError(''); st.busy = true; try { const q = await act('event.pporder', order()); st.until = q.until; if (q.amount !== Math.round(s.price * 100)) { await again(); step(); throw new Error('The price has changed to ' + money(q.amount / 100) + '. Please check it before you pay.'); } return q.id; } catch (x) { payError(x.message); throw x; } },
        onApprove: async d => { st.busy = true; try { st.done = await act('event.pppaid', { id: d.orderID }); st.step = 'done'; st.busy = false; await again(); step('h2'); toTop(); } catch (x) { if (/just gone|was taken/.test(x.message)) { st.step = 'time'; st.time = ''; st.error = x.message; st.busy = false; await again(); step('.er'); } else payError(x.message); } },
        onCancel: () => { st.busy = false; }, onError: () => { const e = $('.bk .er'); if (e && e.hidden) payError('PayPal couldn’t finish. Please try again.'); st.busy = false; }
      }).render('#pp');
    } catch (x) { payError(x.message); }
  }
  const payError = m => { const e = $('.bk .er'), b = $('[data-pay] .btn'); if (e) { e.textContent = m; e.hidden = !m; if (m) e.focus({ preventScroll: true }); } if (b) { b.disabled = false; b.textContent = st.paidId ? 'Check my booking' : 'Pay ' + money(svc().price); } st.busy = false; };
  async function mountCard(s) {
    try {
      await loadStripe(); if (st.step !== 'pay') return;
      const css = getComputedStyle(document.documentElement), hex = v => '#' + css.getPropertyValue(v).match(/\d+/g).slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('');
      const st1 = window.Stripe(D.stripe), elements = st1.elements({ mode: 'payment', amount: Math.round(s.price * 100), currency: D.currency.toLowerCase(), allowedPaymentMethodTypes: ['card'], locale: 'en-GB',
        appearance: { theme: 'stripe', variables: { colorPrimary: hex('--deep'), colorText: '#1a1d23', colorDanger: '#a8112a', borderRadius: '10px', fontFamily: '"Source Sans 3", "Gill Sans", Arial, sans-serif', fontSizeBase: '16px', spacingUnit: '4px' } } });
      const el = elements.create('payment', { layout: { type: 'tabs', defaultCollapsed: false }, defaultValues: { billingDetails: { name: st.name, email: st.email, address: { country: 'GB' } } } });
      $('#card').innerHTML = ''; el.mount('#card'); el.on('ready', () => { const b = $('[data-pay] .btn'); if (b) b.disabled = false; }); el.on('loaderror', () => payError('The card form didn’t load. Please try again.'));
      pay = { st1, elements };
    } catch (x) { payError(x.message); }
  }
  const order = () => ({ serviceId: st.id, day: st.day, time: st.time, token, client: { name: st.name, email: st.email, phone: st.phone, wa: !!st.wa } });
  async function payNow() {
    if (st.busy) return; st.busy = true; const b = $('[data-pay] .btn'), s = svc(); $('.bk .er').hidden = true; b.disabled = true; b.textContent = 'Paying…';
    try {
      if (!D.stripe) { const q = await act('event.checkout', order()); st.done = await act('event.paid', { stripeId: 'preview-' + Date.now(), amount: q.amount, serviceId: st.id, start: q.start, token, name: q.name, email: q.email, phone: q.phone, wa: q.wa }); }
      else {
        if (!st.paidId) {
        const v = await pay.elements.submit(); if (v.error) return payError(v.error.message);
        if (!st.secret) { const q = await act('event.checkout', order()); if (q.amount !== Math.round(s.price * 100)) { await again(); pay = null; step('.er'); st.error = ''; return payError('The price has changed to ' + money(q.amount / 100) + '. Please check it before you pay.'); } st.secret = q.clientSecret; st.until = q.until; }
        const r = await pay.st1.confirmPayment({ elements: pay.elements, clientSecret: st.secret, confirmParams: { return_url: location.href.split(/[?#]/)[0] }, redirect: 'if_required' });
        if (r.error) return payError(r.error.message || 'Your card wasn’t accepted. Please try another.');
        st.paidId = r.paymentIntent.id;
        }
        try { st.done = await act('event.paid', { id: st.paidId }); } catch (x) { if (/was taken/.test(x.message)) throw x; throw new Error('Your payment went through, but we couldn’t confirm the booking yet. Press the button to check again. You won’t be charged twice.'); }
      }
      st.step = 'done'; st.busy = false; await again(); step('h2'); toTop();
    } catch (x) { if (/just gone|was taken/.test(x.message)) { st.secret = st.paidId = ''; st.step = 'time'; st.time = ''; st.error = x.message; st.busy = false; await again(); step('.er'); } else payError(x.message); }
  }
  function step(focus) {
    const box = $('.bk'), s = svc(); if (!box) return;
    if (!s) return;
    const n = { time: 1, you: 2, pay: 3, done: 3 }[st.step];
    const top = t => '<div class="bh"><h2 id="bt" tabindex="-1">' + t + '</h2><button class="x" data-b="x" aria-label="Close">' + X + '</button><p class="way" role="img" aria-label="Step ' + n + ' of 3"><i class="on"></i><i class="' + (n > 1 ? 'on' : '') + '"></i><i class="' + (n > 2 ? 'on' : '') + '"></i></p></div>';
    const er = st.error ? '<p class="er" role="alert" tabindex="-1">' + esc(st.error) + '</p>' : '';
    if (st.step === 'time') {
      const open = days(s.minutes), all = Object.keys(open).sort(), last = all[all.length - 1] || D.today;
      if (!st.day || !open[st.day]) { st.day = all[0] || ''; st.time = ''; st.from = mon(D.today); if (st.day) st.from = mon(st.day); }
      if (st.time && !(open[st.day] || []).includes(st.time)) st.time = '';
      const a = st.from, z = add(a, 6), ma = f(a, { month: 'long' }), mz = f(z, { month: 'long' }), list = open[st.day] || [];
      box.innerHTML = top('When suits you?') + (st.any && D.services.length > 1 ? '<div class="opts" role="radiogroup" aria-label="Session">' + D.services.map(v => '<label><input type="radio" name="svc" value="' + esc(v.id) + '"' + (v.id === s.id ? ' checked' : '') + '><span><b>' + esc(v.name) + '</b><span class="n">' + money(v.price) + ', ' + v.minutes + ' min</span></span></label>').join('') + '</div>' : '<p class="chosen n"><b>' + esc(s.name) + '</b>, ' + money(s.price) + ', ' + s.minutes + ' min</p>') + er +
        (all.length ? '<div class="mo"><span>' + (ma === mz ? ma : ma + ' to ' + mz) + '</span><div><button data-m="-1" aria-label="Week before"' + (a <= mon(all[0]) ? ' disabled' : '') + '>' + PREV + '</button><button data-m="1" aria-label="Week after"' + (z >= last ? ' disabled' : '') + '>' + NEXT + '</button></div></div>' +
          '<div class="wk n">' + [0, 1, 2, 3, 4, 5, 6].map(i => { const d = add(a, i); return '<button data-d="' + d + '" aria-pressed="' + (d === st.day) + '" aria-label="' + long(d) + (open[d] ? '' : ', no free times') + '"' + (open[d] ? '' : ' disabled') + '>' + f(d, { weekday: 'short' }) + '<b>' + +d.slice(8) + '</b></button>'; }).join('') + '</div>' +
          '<p class="dh">' + (st.day >= a && st.day <= z ? long(st.day) : 'No free times this week') + '</p>' + (st.day >= a && st.day <= z ? '<div class="tm n">' + list.map(t => '<button data-t="' + t + '" aria-pressed="' + (t === st.time) + '"' + (st.busy ? ' disabled' : '') + '>' + t + '</button>').join('') + '</div><p class="sm uk">UK time</p>' : '') : '<p style="margin-top:24px">There are no free times at the moment. Please check back soon.</p>');
    }
    if (st.step === 'you') box.innerHTML = top('Your details') + '<div class="hold"><span><b>' + short(st.day) + ', ' + st.time + '</b><br><span class="mute n">' + esc(s.name) + ', ' + money(s.price) + '</span></span><span class="hh">Held for you<b class="n" data-hold role="timer" aria-live="off">' + holdText() + '</b></span></div>' + er +
      '<form>' + fld('name', 'Full name', 'text', 'name') + fld('email', 'Email', 'email', 'email') + fld('phone', 'Mobile (optional)', 'tel', 'tel', true) + (D.wa ? '<label class="yes2"><input type="checkbox" name="wa"' + (st.wa ? ' checked' : '') + '><span>Send my booking and reminders on WhatsApp too</span></label>' : '') + '<div class="sumy"><button class="btn"' + (st.busy ? ' disabled' : '') + '>' + (!s.price ? 'Book my session' : cards() ? 'Continue to payment' : 'Book, then pay ' + money(s.price)) + '</button></div><button type="button" class="lnk" data-b="time">Pick another time</button></form>';
    if (st.step === 'pay') {
      const demo = !D.stripe && !D.paypal, card = D.stripe || demo;
      box.innerHTML = top('Payment') + '<div class="hold"><span><b>' + short(st.day) + ', ' + st.time + '</b><br><span class="mute">' + esc(s.name) + ', ' + money(s.price) + '</span></span><span class="hh">Held for you<b class="n" data-hold role="timer" aria-live="off">' + holdText() + '</b></span></div>' +
        '<form data-pay="1">' + (card ? '<div class="card" id="card">' + (D.stripe ? '<p class="wait">Loading the secure card form…</p>' : DEMO) + '</div>' : '') + '<p class="er" role="alert" tabindex="-1" hidden></p>' + (card ? '<button class="btn full"' + (D.stripe ? ' disabled' : '') + '>Pay ' + money(s.price) + '</button>' : '') + (D.paypal ? (card ? '<p class="or"><span>or</span></p>' : '') + '<div id="pp"><p class="wait">Loading PayPal…</p></div>' : '') +
        '<p class="safe">' + LOCK + '<span>' + (demo ? 'Preview only. This is a sample card and nothing is charged.' : 'Paid securely through ' + (D.stripe && D.paypal ? 'Stripe or PayPal' : D.stripe ? 'Stripe' : 'PayPal') + '. ' + esc(first(D.name)) + ' never sees your card details.') + '</span></p></form>';
      if (D.stripe) mountCard(s); if (D.paypal) mountPaypal(s);
    }
    if (st.step === 'done' && st.done.paid) {
      const r = st.done, t = Date.parse(r.start), d = Store.dayOf(t, D.timezone);
      box.innerHTML = '<div class="bye"><button class="x" data-b="x" aria-label="Close">' + X + '</button><div class="faces">' + face('ava') + '<i>' + TICK + '</i></div><h2 id="bt" tabindex="-1">Thank you' + (st.name ? ', ' + esc(first(st.name)) : '') + '</h2><p class="say2">' + esc(D.page.thanks) + '</p>' +
        '<div class="tk"><div class="dt"><span>' + f(d, { month: 'short' }) + '</span><b class="n">' + +d.slice(8) + '</b><span>' + f(d, { weekday: 'short' }) + '</span></div><div><b>' + esc(r.service) + '</b><span class="n">' + Store.timeOf(t, D.timezone) + ' to ' + Store.timeOf(t + r.minutes * 60000, D.timezone) + ', UK time</span><span class="ok">' + TICK + money(r.price) + ' paid</span></div></div>' +
        '<button class="btn full" data-b="ics">Add to my calendar</button>' + (r.meetingLink ? '<p class="jn">Join on the day at<br><a href="' + esc(r.meetingLink) + '" target="_blank" rel="noopener">' + esc(r.meetingLink.replace('https://', '')) + '</a></p>' : '') + (D.stripe && st.email ? '<p class="sm">Your receipt will go to ' + esc(st.email) + '.</p>' : '') + '</div>';
    }
    if (st.step === 'done' && !st.done.paid) {
      const r = st.done, t = Date.parse(r.start), d = Store.dayOf(t, D.timezone), due = r.price && r.paymentLink;
      box.innerHTML = '<div class="done">' + top('You’re booked in, ' + esc(first(st.name))) + '<div class="yes">' + face('ava') + '<p>' + esc(D.page.thanks) + '</p></div>' + '<div class="hold"><span><b>' + long(d) + '<br>' + Store.timeOf(t, D.timezone) + ' to ' + Store.timeOf(t + r.minutes * 60000, D.timezone) + '</b><br><span class="mute">' + esc(r.service) + ' with ' + esc(D.name) + '</span></span></div>' +
        '<ol class="todo">' + (r.price ? '<li><span>' + (due ? '<b>Pay ' + money(r.price) + '</b>, to finish your booking' : esc(D.name) + ' will be in touch about the ' + money(r.price) + ' payment') + '</span>' + (due ? '<a class="btn" href="' + esc(r.paymentLink) + '" target="_blank" rel="noopener">Pay now</a>' : '') + '</li>' : '') + '<li><span><b>Save the date</b> in your calendar</span><button class="btn line" data-b="ics">Add</button></li>' + (r.meetingLink ? '<li><span><b>Join online</b> on the day<br><a href="' + esc(r.meetingLink) + '" target="_blank" rel="noopener">' + esc(r.meetingLink.replace('https://', '')) + '</a></span></li>' : '') + '</ol></div>';
    }
    if (focus) { const e = $(focus, box); if (e) e.focus({ preventScroll: true }); }
  }
  const fld = (k, label, type, auto, opt) => '<label class="fl"><span>' + label + '</span><input name="' + k + '" type="' + type + '" autocomplete="' + auto + '"' + (opt ? '' : ' required') + ' maxlength="100" value="' + esc(st[k]) + '"></label>';
  const toTop = () => { if (md()) md().scrollTop = 0; };
  const holdText = () => { const s = Math.max(0, Math.min(600, Math.ceil((st.until - now()) / 1000))); return Math.floor(s / 60) + ':' + two(s % 60); };
  setInterval(() => {
    if (!D || D.closed) return;
    if (D.offer) { if (D.offer.until <= now()) { if (!draft && !window.PAGE_ACT) location.reload(); else { D.offer = null; } return; } const c = clock(); document.querySelectorAll('[data-clock]').forEach(e => { e.textContent = c; }); }
    if ((st.step === 'you' || st.step === 'pay') && !st.busy && !st.paidId) { const h = $('[data-hold]'); if (h) h.textContent = holdText(); if (st.until <= now()) { st.error = 'We couldn\u2019t keep that time any longer. Pick it again, or choose another.'; st.step = 'time'; st.time = ''; again().then(() => step('.er')); } }
  }, 1000);

  /* ---- talking to the server (or to the dashboard's preview) ---- */
  async function act(action, payload) {
    if (window.PAGE_ACT) return window.PAGE_ACT(action, payload);
    if (draft) {
      if (!D.try) { if (action === 'event.hold') return { until: now() + 6e5 }; throw new Error('This is a preview. Open your page to test a booking.'); }
      parent.postMessage({ falcoon: 'book', action, payload }, '*');
      return new Promise((ok, no) => { live = m => m.error ? no(new Error(m.error)) : ok(m.result); });
    }
    if (window.PAGE_LOCAL) return (await Api.send(action, payload)).result;
    const r = await fetch('api/' + action.slice(6), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => { throw new Error('No connection. Please try again.'); });
    const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.error || 'Something went wrong. Please try again.'); return o;
  }
  async function fetchPage() {
    try { const r = await fetch('api/page?t=' + token, { cache: 'no-store' }); if (!r.ok) throw 0; return await r.json(); }
    catch (e) { const s = await Api.load(); window.PAGE_LOCAL = 1; return s.page.published ? Store.publicView(s, Date.now(), token) : { closed: true, name: s.account.name, page: { brand: Types.fill(s.page).brand } }; }
  }
  async function again() { if (draft) return; // only the live page can ask for fresh times
    try { const n = window.PAGE_AGAIN ? window.PAGE_AGAIN(token) : await fetchPage(); D.slots = n.slots; D.left = n.left; const v = D.services.find(s => s.id === at); if (v) document.querySelectorAll('[data-quick]').forEach(q => { q.innerHTML = quick(v); }); } catch (e) {} }

  document.addEventListener('click', async e => {
    if (md() && e.target === md()) { if (st.step !== 'you') md().close(); return; } // a stray tap never loses what they typed
    const b = e.target.closest('[data-go],[data-book],[data-first],[data-q],[data-qt],[data-play],[data-b],[data-m],[data-d],[data-t],[data-v],[data-to],[data-nav],[data-menu]'); if (!b || !D) return; const x = b.dataset;
    if (x.go != null) { if (!draft && (e.metaKey || e.ctrlKey || e.shiftKey)) return; e.preventDefault(); return go(x.go); }
    if (x.menu) return shut(b.getAttribute('aria-expanded') === 'true');
    if (x.nav) { if (!draft && (e.metaKey || e.ctrlKey || e.shiftKey)) return; e.preventDefault(); if (at) go(''); shut(true); return toPart(x.nav); }
    if (x.to) return toPart(x.to);
    if (x.book) return openBook(x.book, !at);
    if (x.first) { const v = D.services.find(nextOf), o = days(v.minutes), d = Object.keys(o).sort()[0]; st = { id: v.id, step: 'time', any: true, day: d, time: o[d][0] }; st.from = mon(st.day); step(); md().showModal(); return hold(); }
    if (x.q || x.qt) { const v = D.services.find(s => s.id === at); if (x.q) { qday = x.q; document.querySelectorAll('[data-quick]').forEach(q => { const here = q.contains(b); q.innerHTML = quick(v); if (here) $('[data-q="' + qday + '"]', q).focus(); }); return; }
      st = { id: at, step: 'time', day: qday, time: x.qt }; st.from = mon(st.day); step(); md().showModal(); return hold(); }
    if (x.play) return play(b, D.services.find(s => s.id === at).video, 'media');
    if (x.v && root.contains(b)) return play(b, D.page.reviews[+x.v].video);
    if (x.m) { st.from = add(st.from, 7 * +x.m); const o = days(svc().minutes), d = [0, 1, 2, 3, 4, 5, 6].map(i => add(st.from, i)).find(d => o[d]); if (d) st.day = d; st.time = ''; step('[data-m="' + x.m + '"]'); return; }
    if (x.d) { st.day = x.d; st.time = ''; st.error = ''; return step('[data-d="' + x.d + '"]'); }
    if (x.t) { st.time = x.t; return hold(); }
    if (x.b === 'x') return md().close();
    if (x.b === 'ics') return ics();
    if (x.b === 'time') { st.step = 'time'; st.error = ''; await again(); step('h2'); return toTop(); }
  });
  document.addEventListener('change', e => { if (e.target.name === 'svc') { st.id = e.target.value; st.error = ''; step('[name=svc]:checked'); } });
  document.addEventListener('submit', async e => {
    const v = Object.fromEntries(new FormData(e.target)); e.preventDefault();
    if (e.target.dataset.review) return sendReview(e.target, v);
    if (!$('.bk') || !$('.bk').contains(e.target)) return;
    if (e.target.dataset.pay) return payNow();
    v.wa = !!v.wa; if (v.wa && v.phone.replace(/\D/g, '').length < 9) { Object.assign(st, v, { error: 'Add your mobile number, or untick WhatsApp' }); return step('.er'); }
    if (svc().price && cards()) { Object.assign(st, v, { error: '', secret: '', paidId: '', step: 'pay' }); step('h2'); return toTop(); }
    Object.assign(st, v, { busy: true, error: '' }); step();
    try { st.done = await act('event.book', { serviceId: st.id, day: st.day, time: st.time, token, client: { name: st.name, email: st.email, phone: st.phone, wa: !!st.wa } }); st.step = 'done'; await again(); }
    catch (x) { st.error = x.message; if (/just gone/.test(x.message)) { await again(); st.step = 'time'; st.time = ''; } }
    st.busy = false; step(st.error ? '.er' : 'h2'); toTop();
  });
  async function hold() {
    st.busy = true; st.error = ''; step();
    try { st.until = (await act('event.hold', { serviceId: st.id, day: st.day, time: st.time, token })).until; st.step = 'you'; st.busy = false; step('[name=name]'); toTop(); }
    catch (y) { st.busy = false; st.error = y.message; st.time = ''; await again(); step('.er'); }
  }
  function play(b, url, cls) {
    let m, src = ''; if ((m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{6,})/.exec(url))) src = 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1'; else if ((m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url))) src = 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1';
    const w = document.createElement('div'); w.className = cls || 'vid';
    if (src) w.innerHTML = '<iframe src="' + src + '" allow="autoplay; fullscreen" allowfullscreen title="Video"></iframe>';
    else if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) w.innerHTML = '<video src="' + esc(url) + '" controls autoplay playsinline></video>';
    else return window.open(url, '_blank', 'noopener');
    b.replaceWith(w);
  }
  function ics() {
    const r = st.done, z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), t = Date.parse(r.start), x = v => String(v).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Falcoon//EN', 'BEGIN:VEVENT', 'UID:' + r.bookingId + '-' + t + '@falcoon', 'DTSTAMP:' + z(Date.now()), 'DTSTART:' + z(t), 'DTEND:' + z(t + r.minutes * 60000), 'SUMMARY:' + x(r.service + ' with ' + D.name), 'LOCATION:' + x(r.meetingLink || ''), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' })); a.download = 'session.ics'; a.click();
  }

  /* ---- a client leaving a review, from the link the coach sent ---- */
  function reviewForm(data) {
    D = data; paint(D.page.brand); document.title = 'Leave a review';
    root.innerHTML = '<div class="one"><h1>How was your session with ' + esc(D.name) + '?</h1><p class="mute">Your stars, name and words show on ' + esc(D.name.split(' ')[0]) + '\u2019s page.</p><form data-review="1"><fieldset><legend class="vh">Stars</legend><div class="pick5">' + [5, 4, 3, 2, 1].map(n => '<label>' + STAR + '<input type="radio" name="stars" value="' + n + '" required aria-label="' + n + (n === 1 ? ' star' : ' stars') + '"></label>').join('') + '</div></fieldset><label class="fl"><span>A few words</span><textarea name="words" rows="4" maxlength="400"></textarea></label><label class="fl"><span>Your first name</span><input name="name" required maxlength="40" autocomplete="given-name"></label><p class="er" role="alert" hidden></p><button class="btn full">Send review</button></form></div>';
  }
  async function sendReview(form, v) {
    const er = $('.er', form), b = $('.btn', form); er.hidden = true; b.disabled = true;
    try { await act('event.review', { key: qs.get('review'), stars: v.stars, words: v.words, name: v.name }); root.innerHTML = '<div class="one"><h1 tabindex="-1">Thank you</h1><p>Your review has been sent.</p></div>'; $('h1').focus(); }
    catch (x) { er.textContent = x.message; er.hidden = false; b.disabled = false; }
  }

  async function backFromBank() { // some banks send people away to approve a payment, then back here
    const id = qs.get('payment_intent'); if (!id || !D.stripe) return;
    try { st = { step: 'done', done: await act('event.paid', { id }) }; st.id = D.services[0].id; } catch (x) { st = { id: D.services[0].id, step: 'time', any: true, error: x.message }; }
    history.replaceState(null, '', location.pathname); await again(); step(); md().showModal();
  }
  window.CoachPage = { show(d) { if (md() && md().open) md().close(); show(d); }, token };
  const moved = () => { if (D && !D.closed && D.services && here() !== at) go(here(), true); };
  window.addEventListener('hashchange', moved); window.addEventListener('popstate', moved);
  if (draft) {
    window.addEventListener('message', e => { if (e.source !== parent || !e.data) return; if (e.data.falcoon === 'draft') { const y = scrollY, f = e.data.focus, k = f && f.key; if (f) at = f.id || ''; window.CoachPage.show(e.data.data); if (k) { const el = document.getElementById(k); if (el) scrollTo({ top: el.offsetTop - 70, behavior: 'instant' }); } else if (f) scrollTo(0, 0); else scrollTo(0, y); } if (e.data.falcoon === 'booked' && live) live(e.data); });
    parent.postMessage({ falcoon: 'ready' }, '*');
  } else if (!window.PAGE_WAIT) fetchPage().then(d => { if (qs.get('review')) return reviewForm(d); show(d); if (!window.PAGE_LOCAL && !d.closed) fetch('api/stat', { method: 'POST' }).catch(() => {}); const k = location.hash.slice(1); if (!at && k && document.getElementById(k)) document.getElementById(k).scrollIntoView(); return backFromBank(); }).catch(() => { root.innerHTML = '<div class="one"><h1>This page can\u2019t load right now</h1><p>Please try again in a few minutes.</p></div>'; });
})();
