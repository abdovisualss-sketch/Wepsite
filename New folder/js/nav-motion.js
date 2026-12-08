/* nav-motion.js — pairs with css/nav-motion.css. No dependencies; the nav links themselves are untouched. */
(function () {
  var nav = document.querySelector('nav'), menu = document.getElementById('menu'), mn = document.getElementById('mn');
  if (!nav || !menu) return;

  var cs = getComputedStyle, s = document.createElement('div');
  var G = null, on = false, hov = null;
  var reduce = matchMedia('(prefers-reduced-motion:reduce)');

  s.className = 'nfx-s'; s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<span class="nfx-p"></span>';
  menu.appendChild(s);

  function act() { return menu.querySelector('a[aria-current="page"]'); }
  function geo(a) {
    var q = a.getBoundingClientRect(), m = menu.getBoundingClientRect(), h = Math.min(q.height + 14, 38);
    return { x: q.left - m.left - menu.clientLeft - 12, y: q.top - m.top - menu.clientTop + q.height / 2 - h / 2, w: q.width + 24, h: h };
  }
  function setG(g) { G = g; ['x', 'y', 'w', 'h'].forEach(function (n) { s.style.setProperty('--' + n, g[n] + 'px'); }); }
  function hit(a) {
    [].forEach.call(menu.querySelectorAll('.nfx-hit'), function (n) { if (n !== a) n.classList.remove('nfx-hit'); });
    if (a) a.classList.add('nfx-hit');
  }
  function snap(fn) { s.classList.add('nt'); fn(); void s.offsetWidth; s.classList.remove('nt'); }

  function put(a) { setG(geo(a)); hit(a); s.classList.add('on'); }
  function rest() { var a = act(); hov = null; if (a) put(a); else { s.classList.remove('on'); hit(null); } }
  function refit() {
    if (!on || !s.classList.contains('on')) return;
    var a = hov || act(); if (a) snap(function () { setG(geo(a)); });
  }

  function start() {
    var a = act(), p = null;
    try { p = JSON.parse(sessionStorage.getItem('nfx')); sessionStorage.removeItem('nfx'); } catch (e) {}
    if (p && p.g && Date.now() - p.t < 4000) {   // came from a menu click: glide on from the old position
      snap(function () { setG(p.g); s.classList.add('on'); });
      setTimeout(rest, 60);
    } else if (a) {
      snap(function () { setG(geo(a)); });
      rest();
    }
  }

  function mode() {            // desktop layout only (where the burger button is hidden)
    var d = !mn || cs(mn).display === 'none';
    if (d === on) return;
    on = d; document.documentElement.classList.toggle('nfx-on', on);
    if (on) start(); else { s.classList.remove('on'); hit(null); }
  }

  menu.addEventListener('mouseover', function (e) { var a = e.target.closest('a'); if (on && a) { hov = a; put(a); } });
  menu.addEventListener('focusin', function (e) { var a = e.target.closest('a'); if (on && a) { hov = a; put(a); } });
  menu.addEventListener('mouseleave', function () { if (on) rest(); });
  menu.addEventListener('focusout', function () { if (on) rest(); });

  menu.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!on || !a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduce.matches) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname === location.pathname) return;
    e.preventDefault();
    put(a); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go');
    try { sessionStorage.setItem('nfx', JSON.stringify({ g: G, t: Date.now() })); } catch (err) {}
    setTimeout(function () { location.href = a.href; }, 300);
  });

  addEventListener('resize', function () { mode(); refit(); });
  addEventListener('pageshow', function (e) { if (e.persisted && on) { s.classList.remove('go'); rest(); } });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  mode();
})();
