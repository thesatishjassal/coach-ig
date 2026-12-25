/* Register, log in, forgot and reset password, and Falcoon's own login. One small page. */
(function () {
  'use strict';
  var door = document.getElementById('door'), at = location.pathname, key = '';
  if (at === '/reset') { key = location.hash.slice(1); history.replaceState(null, '', at); }
  var first = at === '/login' && location.hash.length > 1 ? decodeURIComponent(location.hash.slice(1)) : '';
  if (first) history.replaceState(null, '', at);
  var esc = function (v) { return String(v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var field = function (label, name, type, auto, more) { return '<label class="f"><span>' + label + '</span><input name="' + name + '" type="' + type + '" autocomplete="' + auto + '" required ' + (more || '') + '></label>'; };
  var pass = function (label, auto, more) { return '<div class="f"><label for="pw">' + label + '</label><div class="eye"><input id="pw" name="password" type="password" autocomplete="' + auto + '" required ' + (more || '') + '><button type="button" aria-label="Show password" aria-pressed="false">Show</button></div></div>'; };
  var V = {
    '/register': { t: 'Create your account', to: 'register', b: 'Create account', g: 'Sign up with Google', f: field('Your name', 'name', 'text', 'name', 'maxlength="80"') + field('Email', 'email', 'email', 'email') + pass('Password, 8 or more characters', 'new-password', 'minlength="8"'), foot: 'Already have an account? <a href="/login">Log in</a>' },
    '/login': { t: 'Log in', to: 'login', b: 'Log in', g: 'Log in with Google', f: field('Email', 'email', 'email', 'username') + pass('Password', 'current-password'), foot: '<a href="/forgot">Forgot your password?</a><br>New to Falcoon? <a href="/register">Create an account</a>' },
    '/forgot': { t: 'Forgot your password?', lead: 'We\u2019ll email you a link to choose a new one.', to: 'forgot', b: 'Email me a link', f: field('Email', 'email', 'email', 'username'), foot: '<a href="/login">Back to log in</a>' },
    '/reset': { t: 'Choose a new password', to: 'reset', b: 'Save and log in', f: pass('New password, 8 or more characters', 'new-password', 'minlength="8"'), foot: '<a href="/login">Back to log in</a>' },
    '/admin/login': { t: 'Falcoon admin', to: 'admin', b: 'Log in', f: pass('Admin password', 'current-password'), foot: 'Are you a coach? <a href="/login">Log in here</a>' }
  }[at];
  document.title = V.t + ' | Falcoon';
  door.innerHTML = '<div class="box"><p class="mark">Falcoon</p><h1>' + V.t + '</h1>' + (V.lead ? '<p class="lead">' + V.lead + '</p>' : '') + '<div data-g></div><form novalidate>' + V.f + '<p class="err" role="alert">' + esc(first) + '</p><button class="btn wide">' + V.b + '</button></form><p class="foot">' + V.foot + '</p><div data-sample></div></div>';
  var form = door.querySelector('form'), err = door.querySelector('.err'), btn = form.querySelector('.btn');
  async function post(to, o) {
    var r, j; try { r = await fetch('/auth/' + to, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }); j = await r.json(); } catch (e) { throw new Error('Couldn\u2019t reach Falcoon. Check your internet and try again.'); }
    if (!r.ok) throw new Error(j.error); return j;
  }
  door.addEventListener('click', function (e) { var b = e.target.closest('.eye button'); if (!b) return; var i = b.previousSibling, on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Hide password' : 'Show password'); });
  form.addEventListener('submit', async function (e) {
    e.preventDefault(); err.textContent = '';
    var bad = Array.from(form.elements).find(function (x) { return x.name && !x.checkValidity(); });
    if (bad) { err.textContent = bad.name === 'email' ? 'Check the email address' : bad.name === 'name' ? 'Add your name' : bad.value ? 'Use 8 or more characters for the password' : 'Add your password'; bad.focus(); return; }
    btn.disabled = true;
    try {
      var o = Object.fromEntries(new FormData(form)); if (key) o.token = key; var j = await post(V.to, o);
      if (j.go) { location.href = j.go; return; }
      form.innerHTML = '<p>If there\u2019s an account for <b>' + esc(o.email) + '</b>, a link is on its way. It works for an hour. Check your spam folder too.</p>';
    } catch (x) { err.textContent = x.message; }
    btn.disabled = false;
  });
  if (matchMedia('(min-width:700px)').matches) form.elements[0].focus();
  if (V.g) fetch('/auth/can').then(function (r) { return r.json(); }).then(function (c) {
    if (c.google) door.querySelector('[data-g]').innerHTML = '<a class="btn quiet wide" href="/auth/google"><img src="/assets/start/logo-google.svg" alt="">' + V.g + '</a><p class="or" style="margin-top:14px">or</p>';
    if (c.sample) { var d = door.querySelector('[data-sample]'); d.innerHTML = '<button class="link">Open the sample coach</button>'; d.firstChild.onclick = async function () { location.href = (await post('sample', {})).go; }; }
  }).catch(function () {});
})();
