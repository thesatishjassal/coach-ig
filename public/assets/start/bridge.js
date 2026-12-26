/* Joins the dashboard to the new screens without changing app.js:
   its Connections link opens the new one, and Photos and Log out are added to the menu. */
(function () {
  'use strict';
  var there = function (h) { return /^#connections(\/|$)/.test(h); }, go = function () { location.replace('connect'); };
  if (there(location.hash)) return go();
  addEventListener('hashchange', function () { if (there(location.hash)) go(); });
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href*="#connections"]'); if (a) { e.preventDefault(); e.stopPropagation(); location.href = 'connect'; } }, true);
  var side = document.querySelector('[data-side]'); if (!side) return;
  function add() {
    if (side.querySelector('[data-more]')) return; var like = side.querySelector('a[href], button'); if (!like) return;
    [['Photos', 'photos'], ['Log out', '']].forEach(function (x) {
      var a = document.createElement('a'); a.className = like.className; a.dataset.more = ''; a.textContent = x[0]; a.href = x[1] || '/login';
      if (!x[1]) a.onclick = function (e) { e.preventDefault(); fetch('/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(function () { location.href = '/login'; }); };
      var li = like.closest('li'), box = li ? document.createElement('li') : a; if (li) box.appendChild(a); (li ? li.parentNode : like.parentNode).appendChild(box);
    });
  }
  new MutationObserver(add).observe(side, { childList: true, subtree: true }); add();
})();
