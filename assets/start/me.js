/* Three short screens for a coach: setup (4 steps), connections, photos. */
(function () {
  'use strict';
  var $ = function (q, el) { return (el || document).querySelector(q); }, mid = $('#mid'), said = $('#said'), here = location.pathname.split('/').pop(), base = location.pathname.replace(/[^/]+$/, ''), M, step = 0, T;
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var tell = function (m) { said.textContent = m; clearTimeout(T); T = setTimeout(function () { said.textContent = ''; }, 6000); };
  async function api(to, o) {
    var r, j; try { r = await fetch(base + 'api/' + to, o ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) } : {}); j = await r.json(); } catch (e) { throw new Error('Couldn\u2019t reach Falcoon. Check your internet and try again.'); }
    if (r.status === 401) { location.href = '/login'; throw new Error(j.error); }
    if (!r.ok) throw new Error(j.error); return j;
  }
  var mine = async function (o) { M = await api('me', o); };

  /* ---- photos ---- */
  var ICON = { me: '<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4 20.500c.6-4.400 3.600-6.500 8-6.500s7.400 2.100 8 6.500"/></svg>', s: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.500"/><circle cx="8.5" cy="10" r="1.500"/><path d="m4 17 5-4 3.500 2.500L16 12l5 4"/></svg>' };
  function pic(slot, src, label) {
    var me = slot === 'me';
    return '<div data-pic="' + slot + '"><label class="pic ' + (me ? 'me' : 'wide') + (src ? ' has' : '') + '">' + (src ? '<img src="' + esc(src) + '" alt="' + esc(label) + '">' : '<span>' + ICON[me ? 'me' : 's'] + '<b>Add a photo</b><small>' + (me ? 'A phone photo is fine' : 'Optional') + '</small></span>') + '<input type="file" accept="image/*" aria-label="' + esc((src ? 'Change photo: ' : 'Add photo: ') + label) + '"></label>' + (src ? '<div class="under"><button type="button" class="link" data-off>Remove</button></div>' : '') + '</div>';
  }
  /* shrinks it on the phone or laptop first, so any photo works and nothing big is sent */
  async function shrink(file) {
    var b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Error('That photo can\u2019t be opened here. Try a JPG or PNG.'); }
    var k = Math.min(1, 1200 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .84);
  }
  async function putPic(box, file) {
    var slot = box.dataset.pic, l = $('.pic', box), focus = document.activeElement && box.contains(document.activeElement); l.classList.add('busy');
    try {
      await mine({ do: 'photo', slot: slot, data: file ? await shrink(file) : '' });
      var v = slot === 'me' ? null : M.services.find(function (s) { return s.id === slot; }), d = document.createElement('div'); d.innerHTML = pic(slot, v ? v.image : M.page.photo, v ? v.name : 'You'); box.replaceWith(d.firstChild);
      if (focus) $('[data-pic="' + slot + '"] input').focus(); tell(file ? 'Photo saved' : 'Photo removed');
    } catch (e) { l.classList.remove('busy'); tell(e.message); }
  }
  mid.addEventListener('change', function (e) { var b = e.target.closest('[data-pic]'); if (b && e.target.files && e.target.files[0]) putPic(b, e.target.files[0]); });
  ['dragover', 'dragleave', 'drop'].forEach(function (n) { mid.addEventListener(n, function (e) { var b = e.target.closest('[data-pic]'); if (!b) return; e.preventDefault(); $('.pic', b).classList.toggle('over', n === 'dragover'); if (n === 'drop' && e.dataTransfer.files[0]) putPic(b, e.dataTransfer.files[0]); }); });
  document.addEventListener('paste', function (e) { var f = e.clipboardData && e.clipboardData.files[0], b = document.activeElement.closest('[data-pic]') || $('[data-pic]'); if (f && b && /^image\//.test(f.type)) putPic(b, f); });

  /* ---- connections: a logo, a name and one button ---- */
  var C = {
    stripe: ['Stripe', 'Cards, Apple Pay and Google Pay', 'stripe', 1], paypal: ['PayPal', 'A PayPal button next to the card', 'paypal'],
    google: ['Google Meet', 'Meet links, your calendar and Gmail', 'meet'], zoom: ['Zoom', 'A Zoom link for every booking', 'zoom'],
    mail: ['Email', 'Confirmations and reminders, sent for you', 'gmail'], whatsapp: ['WhatsApp', 'Reminders to clients who say yes', 'whatsapp']
  };
  function row(n) {
    var c = C[n], l = M.links[n], by = n === 'mail' && !l.on && M.links.google.on, on = l.on || by, tap = n === 'mail' || n === 'whatsapp';
    if (n === 'mail') c = [c[0], c[1], M.links.google.on ? 'gmail' : ''];
    var soon = !on && !M.ready[n] && !M.demo;
    return '<li><span class="logo">' + (c[2] ? '<img ' + (c[3] ? 'class="long" ' : '') + 'src="/assets/start/logo-' + c[2] + '.svg" alt="">' : '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="#1a1d23" stroke-width="1.700" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>') + '</span><div class="t"><b>' + c[0] + '</b><span>' + esc(by ? 'Sent from your Gmail' : on && l.note ? l.note : c[1]) + '</span></div>' +
      '<div class="act">' + (on ? '<span class="tag' + (l.wait ? ' w' : '') + '">' + (l.wait ? 'Waiting' : tap ? 'On' : 'Connected') + '</span>' + (by ? '' : '<button class="link" data-cut="' + n + '" aria-label="' + (tap ? 'Turn off ' : 'Disconnect ') + c[0] + '">' + (tap ? 'Turn off' : 'Disconnect') + '</button>') : soon ? '<span class="tag w">Coming soon</span>' : tap && M.ready[n] ? '<button class="btn quiet small" data-tap="' + n + '" aria-label="Turn on ' + c[0] + '">Turn on</button>' : '<a class="btn quiet small" href="connect/' + n + '" aria-label="' + (tap ? 'Turn on ' : 'Connect ') + c[0] + '">' + (tap ? 'Turn on' : 'Connect') + '</a>') + '</div></li>';
  }
  var rows = function (l) { return '<ul class="rows">' + l.map(row).join('') + '</ul>'; };
  mid.addEventListener('click', async function (e) {
    var b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.off !== undefined) return putPic(b.closest('[data-pic]'), null);
      if (b.dataset.tap) { b.disabled = true; b.textContent = 'One moment…'; await api('connect', { name: b.dataset.tap, fields: { falcoon: true } }); await mine(); draw(); tell(C[b.dataset.tap][0] + ' is on'); }
      if (b.dataset.cut) { if (!b.dataset.sure) { var was = b.textContent; b.dataset.sure = 1; b.textContent = 'Tap again to confirm'; setTimeout(function () { if (b.isConnected) { delete b.dataset.sure; b.textContent = was; } }, 4000); return; } b.disabled = true; await api('disconnect', { name: b.dataset.cut }); await mine(); draw(); }
      if (b.dataset.back !== undefined) { step--; draw(1); }
      if (b.dataset.go !== undefined) { if (step === 3) await mine({ do: 'finish' }); step++; draw(1); }
      if (b.dataset.copy !== undefined) { await navigator.clipboard.writeText(M.address); tell('Link copied'); }
      if (b.dataset.makeoff !== undefined) { await api('disconnect', { name: 'make' }); await mine(); draw(); }
    } catch (x) { tell(x.message); if (b.isConnected) { b.disabled = false; if (b.dataset.tap) b.textContent = 'Turn on'; } }
  });

  /* ---- setup ---- */
  var WORK = [['nutrition', 'Nutrition'], ['training', 'Personal training'], ['yoga', 'Yoga'], ['counselling', 'Counselling'], ['life', 'Life coaching'], ['physio', 'Physio']];
  var inp = function (l, n, v, more) { return '<label class="f"><span>' + l + '</span><input name="' + n + '" value="' + esc(v) + '" ' + (more || '') + '></label>'; };
  var next = function (b, back, sub) { return '<div class="next"><button class="btn" ' + (sub ? '' : 'type="button" data-go') + '>' + b + '</button>' + (back ? '<button type="button" class="link" data-back>Back</button>' : '') + '</div>'; };
  var STEPS = [
    function () { return '<h1>About you</h1><form data-do="about" novalidate><div class="two">' + pic('me', M.page.photo, 'You') + '<div style="display:grid;gap:14px">' + inp('Your name', 'name', M.account.name, 'autocomplete="name" maxlength="80"') + inp('Business name, if you have one', 'business', M.account.business, 'autocomplete="organization" maxlength="80"') + inp('Where you work', 'place', M.page.place, 'placeholder="Leeds, and online" maxlength="80"') + '</div></div><fieldset class="pick"><legend>What do you do?</legend>' + WORK.map(function (w) { return '<label><input type="radio" name="type" value="' + w[0] + '"' + (M.page.type === w[0] ? ' checked' : '') + '>' + w[1] + '</label>'; }).join('') + '</fieldset><p class="err" role="alert"></p>' + next('Next', 0, 1) + '</form>'; },
    function () { var s = M.services[0]; return '<h1>Your first session</h1><p class="lead">What can people book? You can add more later.</p><form data-do="session" novalidate style="margin-top:22px">' + inp('Session name', 'name', s.name, 'maxlength="60"') + '<div class="pair"><label class="f"><span>How long</span><select name="minutes">' + [15, 20, 30, 45, 60, 75, 90, 120].map(function (m) { return '<option value="' + m + '"' + (m === s.minutes ? ' selected' : '') + '>' + m + ' minutes</option>'; }).join('') + '</select></label>' + inp('Price in £', 'price', s.price, 'inputmode="decimal"') + '</div><p class="err" role="alert"></p>' + next('Next', 1, 1) + '</form>'; },
    function () { return '<h1>Get paid</h1><p class="lead">Money goes straight to your own account. Press Connect and log in.</p>' + rows(['stripe', 'paypal']) + next(M.links.stripe.on || M.links.paypal.on ? 'Next' : 'Do this later', 1); },
    function () { return '<h1>Meet your clients</h1><p class="lead">Every booking gets its own private link. Choose one.</p>' + rows(['google', 'zoom']) + next(M.links.google.on || M.links.zoom.on ? 'Finish' : 'Finish, and do this later', 1); },
    function () { var live = M.status === 'live'; return '<h1>' + (live ? 'Your page is live' : 'You\u2019re all set') + '</h1><p class="lead">' + (live ? 'Share this link with clients, or put it in your Instagram bio.' : 'Falcoon will check your page and switch it on. This will be your link:') + '</p><p class="share"><span>' + esc(M.address.replace(/^https?:\/\//, '')) + '</span><button class="btn quiet small" data-copy>Copy</button></p><div class="next"><a class="btn" href="' + base + '">Go to my dashboard</a><a class="btn quiet" href="page">See my page</a></div>'; }
  ];
  mid.addEventListener('submit', async function (e) {
    e.preventDefault(); var f = e.target, err = $('.err', f), b = $('.btn', f), o = Object.fromEntries(new FormData(f)); if (err) err.textContent = ''; b.disabled = true;
    try {
      if (f.dataset.do === 'make') { await api('connect', { name: 'make', fields: { url: o.url } }); await mine(); draw(); return tell('Make.com is connected'); }
      o.do = f.dataset.do; await mine(o); if (o.do === 'paylink') { draw(); return tell('Link saved'); } step++; draw(1);
    } catch (x) { err ? err.textContent = x.message : tell(x.message); b.disabled = false; }
  });

  var VIEW = {
    setup: function () { return (step < 4 ? '<div class="steps" role="img" aria-label="Step ' + (step + 1) + ' of 4">' + [0, 1, 2, 3].map(function (i) { return '<i' + (i <= step ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' : '') + STEPS[step](); },
    connect: function () {
      return '<h1>Connections</h1><p class="lead">Press Connect, log in, and you\u2019re done.</p><h2>Get paid</h2>' + rows(['stripe', 'paypal']) + '<h2>Meet clients</h2>' + rows(['google', 'zoom']) + '<h2>Send messages</h2>' + rows(['mail', 'whatsapp']) +
        '<details' + (M.links.make.on || M.account.paymentLink && !M.sample ? ' open' : '') + '><summary>More</summary><form data-do="paylink"><label class="f"><span>Another payment link, such as SumUp</span></label><div class="inline" style="margin:0 0 20px"><input name="url" type="url" aria-label="Payment link" placeholder="https://" value="' + esc(M.account.paymentLink) + '"><button class="btn quiet">Save</button></div></form>' +
        (M.links.make.on ? '<ul class="rows"><li><span class="logo"><img src="/assets/start/logo-make.svg" alt=""></span><div class="t"><b>Make.com</b><span>' + esc(M.links.make.note) + '</span></div><button class="link" data-makeoff>Disconnect</button></li></ul>' : '<form data-do="make"><label class="f"><span style="display:flex;gap:8px;align-items:center"><img src="/assets/start/logo-make.svg" alt="" width="20" height="20">Make.com webhook address</span></label><div class="inline" style="margin:0"><input name="url" type="url" aria-label="Make.com webhook address" placeholder="https://hook.eu2.make.com/"><button class="btn quiet">Connect</button></div></form>') + '</details>';
    },
    photos: function () { return '<h1>Photos</h1><h2 style="margin-top:22px">You</h2><p class="soft" style="margin:4px 0 14px">Head and shoulders, looking at the camera. We fit it to the page.</p>' + pic('me', M.page.photo, 'You') + '<h2>Sessions</h2><div class="grid">' + M.services.map(function (s) { return '<div>' + pic(s.id, s.image, s.name) + '<p>' + esc(s.name) + '</p></div>'; }).join('') + '</div>'; }
  };
  function draw(jump) {
    var links = here === 'setup' && step < 4 && !M.page.published ? '' : '<a href="' + base + '">Dashboard</a><a href="connect"' + (here === 'connect' ? ' aria-current="page"' : '') + '>Connections</a><a href="photos"' + (here === 'photos' ? ' aria-current="page"' : '') + '>Photos</a>';
    $('#top').innerHTML = '<div><a class="mark" href="' + base + '">' + esc(M.account.business || M.account.name) + '</a><nav aria-label="Account">' + links + '<button data-out>Log out</button></nav></div>';
    $('[data-out]').onclick = async function () { await fetch('/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); location.href = '/login'; };
    mid.innerHTML = VIEW[here](); document.title = $('h1', mid).textContent + ' | Falcoon'; if (jump) { scrollTo(0, 0); mid.focus(); }
  }
  (async function () {
    try { await mine(); } catch (e) { mid.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; return; }
    var h = decodeURIComponent(location.hash.slice(1)), name = C[h] ? h : ''; if (h) history.replaceState(null, '', location.pathname);
    if (here === 'setup') { var kept = ''; try { kept = sessionStorage.getItem('falcoon-step'); } catch (e) {} step = name === 'google' || name === 'zoom' ? 3 : name ? 2 : h ? +kept || 2 : 0; }
    draw(); if (/^say:/.test(h)) tell(h.slice(4)); else if (name && M.links[name].on) tell(C[name][0] + (name === 'mail' || name === 'whatsapp' ? ' is on' : ' is connected'));
    mid.addEventListener('click', function (e) { if (e.target.closest('a[href^="connect/"]')) try { sessionStorage.setItem('falcoon-step', step); } catch (x) {} });
  })();
})();
