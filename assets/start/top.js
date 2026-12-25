/* 1. Draws the landing page's first section (see top.css). The words, the Book button and the next free time still come
      from page.js: this reads them from the section page.js made, hides that one, and passes every tap on to it.
      If page.js changes so much that this can't find them, the old section simply stays.
   2. Tells Stripe's and PayPal's own scripts which coach gets the money. */
(function () {
  'use strict';
  var F = window.FALCOON || {}, H = F.top;
  if (F.stripeAccount) { var real; Object.defineProperty(window, 'Stripe', { configurable: true, get: function () { return real; }, set: function (v) { real = typeof v !== 'function' ? v : Object.assign(function (k, o) { return v(k, Object.assign({ stripeAccount: F.stripeAccount }, o)); }, v); } }); }
  if (F.paypalMerchant) { var d = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src'); Object.defineProperty(HTMLScriptElement.prototype, 'src', { configurable: true, enumerable: true, get: d.get, set: function (v) { v = String(v); if (/^https:\/\/www\.paypal\.com\/sdk\/js\?/.test(v) && !/[?&]merchant-id=/.test(v)) v += '&merchant-id=' + encodeURIComponent(F.paypalMerchant); d.set.call(this, v); } }); }
  var page = document.getElementById('page'); if (!H || !page) return;
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  var words = function (e) { return e.textContent.replace(/\s+/g, ' ').trim(); };
  function draw() {
    if (page.querySelector('.ft')) return;
    var h1 = page.querySelector('h1'), old = h1 && (h1.closest('section') || h1.closest('header')); if (!old || old.closest('dialog')) return;
    var acts = Array.from(old.querySelectorAll('a,button')).filter(words), main = acts[0]; if (!main) return;
    /* the biggest line in the section is the hook */
    var hook = '', big = 0; old.querySelectorAll('h1,h2,p,strong,span,div').forEach(function (e) { if (Array.from(e.children).some(function (c) { return !/^(BR|EM|I|B|STRONG|SPAN)$/.test(c.tagName); }) || e.closest('a,button')) return; var s = parseFloat(getComputedStyle(e).fontSize), w = words(e); if (w.length > 5 && s > big + .5) { big = s; hook = w; } });
    if (!hook) return;
    var free = acts.slice(1).find(function (a) { return /\d{1,2}[:.]\d\d/.test(words(a)); });
    var stars = Array.from(old.querySelectorAll('span,p,a,button,div')).filter(function (e) { return /\breviews?\b/i.test(words(e)) && words(e).length < 50; }).pop(); while (stars && stars.parentElement !== old && words(stars.parentElement) === words(stars)) stars = stars.parentElement;
    var box = el('section', 'ft'), left = el('div'), who = el('div', 'ft-who'), t = el('div'), name = el('h1', '', hook === H.name ? '' : H.name);
    if (/^#[0-9a-f]{3,8}$/i.test(H.brand)) box.style.setProperty('--ft', H.brand);
    if (H.photo) { var dot = el('img', 'ft-dot'); dot.src = H.photo; dot.alt = ''; who.appendChild(dot); }
    if (name.textContent) t.appendChild(name); if (H.role) t.appendChild(el('span', '', H.role)); who.appendChild(t); left.appendChild(who);
    left.appendChild(el(name.textContent ? 'p' : 'h1', 'ft-hook', hook)); if (H.about) left.appendChild(el('p', 'ft-about', H.about));
    var act = el('div', 'ft-do'), b = el('button', 'ft-main', words(main)); b.type = 'button'; b.onclick = function () { main.click(); }; act.appendChild(b);
    if (free) { var n = el('button', 'ft-free'); n.type = 'button'; n.appendChild(el('i', '', 'Next free')); n.appendChild(document.createTextNode(words(free).replace(/^next free:?\s*/i, ''))); n.onclick = function () { free.click(); }; act.appendChild(n); }
    left.appendChild(act);
    var facts = el('div', 'ft-facts'); if (stars) { var c = stars.cloneNode(true); c.removeAttribute('id'); facts.appendChild(c); } [H.experience, H.place].forEach(function (x) { if (x) facts.appendChild(el('span', '', x)); }); if (facts.children.length) left.appendChild(facts);
    box.appendChild(left);
    if (H.photo) { var p = el('img', 'ft-pic'); p.src = H.photo; p.alt = H.name; p.onerror = function () { p.remove(); var o = who.querySelector('.ft-dot'); if (o) o.remove(); box.classList.add('solo'); }; box.appendChild(p); }
    else if (H.mine) { var a = el('a', 'ft-pic ft-add', 'Add your photo'); a.href = 'photos'; a.appendChild(el('small', '', 'Only you can see this box')); box.appendChild(a); }
    else box.classList.add('solo');
    old.style.setProperty('display', 'none', 'important'); old.parentNode.insertBefore(box, old);
  }
  new MutationObserver(draw).observe(page, { childList: true, subtree: true }); draw();
})();
