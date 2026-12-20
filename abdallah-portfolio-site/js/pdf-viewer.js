/*! In-site PDF viewer for the brand-guideline PDFs.
 *  Any same-origin link that ends in .pdf opens in a full-screen viewer instead of a new tab.
 *  Ctrl/Cmd/Shift-click, middle-click, links with [download] or [data-pdf-native] keep the normal behaviour,
 *  and if anything fails the viewer offers an "open in a new tab" link.
 *  Renders with PDF.js (Apache-2.0, self-hosted in js/vendor/pdfjs/), loaded only on first open.
 *  Optional: data-pdf-title="…" on the link sets the viewer title. */
(function () {
  'use strict';
  if (window.__pdfv) return;
  window.__pdfv = true;

  var cs = document.currentScript || document.querySelector('script[src*="pdf-viewer"]');
  var BASE = cs && cs.src ? cs.src : location.href;
  var LIB = new URL('vendor/pdfjs/pdf.min.js', BASE).href;
  var WORKER = new URL('vendor/pdfjs/pdf.worker.min.js', BASE).href;

  var root = document.documentElement;
  var AR = /^ar/i.test(root.lang || '');
  var T = AR ? {
    loading: 'جارٍ التحميل…', prev: 'الصفحة السابقة', next: 'الصفحة التالية', page: 'الصفحة',
    zin: 'تكبير', zout: 'تصغير', fit: 'ملاءمة الشاشة', dl: 'تحميل الـ PDF', nt: 'فتح في تبويب جديد',
    close: 'إغلاق', err: 'تعذّر عرض الملف هنا.', errLink: 'افتح الـ PDF في تبويب جديد'
  } : {
    loading: 'Loading…', prev: 'Previous page', next: 'Next page', page: 'Page',
    zin: 'Zoom in', zout: 'Zoom out', fit: 'Fit to screen', dl: 'Download PDF', nt: 'Open in a new tab',
    close: 'Close', err: 'This file could not be shown here.', errLink: 'Open the PDF in a new tab'
  };

  var ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
  var MAXPX = 9e6; // canvas pixel budget per page (keeps phones safe)
  var supported = !!(window.HTMLDialogElement && window.IntersectionObserver && window.Promise);

  var dlg = null, el = {}, S = null, libP = null;

  /* ---------- icons ---------- */
  function svg(d) {
    return '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  }
  var I = {
    up: svg('<path d="M18 15l-6-6-6 6"/>'),
    down: svg('<path d="M6 9l6 6 6-6"/>'),
    minus: svg('<path d="M5 12h14"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    dl: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
    ext: svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    x: svg('<path d="M18 6L6 18M6 6l12 12"/>')
  };

  /* ---------- DOM ---------- */
  function btn(a, label, icon, extra) {
    return '<button type="button" class="pdfv-b' + (extra ? ' ' + extra : '') + '" data-a="' + a + '" aria-label="' + label + '" title="' + label + '">' + icon + '</button>';
  }
  function build() {
    if (dlg) return;
    dlg = document.createElement('dialog');
    dlg.className = 'pdfv';
    dlg.innerHTML =
      '<div class="pdfv-bar">' +
        '<div class="pdfv-t" role="heading" aria-level="2"></div>' +
        '<div class="pdfv-n">' +
          btn('prev', T.prev, I.up) +
          '<label class="pdfv-pg"><span class="pdfv-sr">' + T.page + '</span>' +
            '<input type="number" min="1" value="1" inputmode="numeric"><span class="pdfv-of"></span></label>' +
          btn('next', T.next, I.down) +
        '</div>' +
        '<div class="pdfv-z">' +
          btn('zout', T.zout, I.minus) +
          '<button type="button" class="pdfv-b pdfv-zv" data-a="fit" aria-label="' + T.fit + '" title="' + T.fit + '">100%</button>' +
          btn('zin', T.zin, I.plus) +
          '<a class="pdfv-b pdfv-dl" data-a="dl" download aria-label="' + T.dl + '" title="' + T.dl + '">' + I.dl + '</a>' +
          '<a class="pdfv-b pdfv-nt" data-a="nt" target="_blank" rel="noopener noreferrer" aria-label="' + T.nt + '" title="' + T.nt + '">' + I.ext + '</a>' +
        '</div>' +
        btn('close', T.close, I.x, 'pdfv-x') +
      '</div>' +
      '<div class="pdfv-pr"><i></i></div>' +
      '<div class="pdfv-sc" tabindex="0" data-lenis-prevent><div class="pdfv-pages"></div></div>' +
      '<div class="pdfv-ms" role="status" hidden></div>';
    document.body.appendChild(dlg);

    el.t = dlg.querySelector('.pdfv-t');
    el.in = dlg.querySelector('.pdfv-pg input');
    el.of = dlg.querySelector('.pdfv-of');
    el.prev = dlg.querySelector('[data-a=prev]');
    el.next = dlg.querySelector('[data-a=next]');
    el.zv = dlg.querySelector('.pdfv-zv');
    el.zin = dlg.querySelector('[data-a=zin]');
    el.zout = dlg.querySelector('[data-a=zout]');
    el.dl = dlg.querySelector('.pdfv-dl');
    el.nt = dlg.querySelector('.pdfv-nt');
    el.pr = dlg.querySelector('.pdfv-pr');
    el.bar = el.pr.firstChild;
    el.sc = dlg.querySelector('.pdfv-sc');
    el.pages = dlg.querySelector('.pdfv-pages');
    el.ms = dlg.querySelector('.pdfv-ms');

    dlg.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]');
      if (!b || !S) return;
      var a = b.getAttribute('data-a');
      if (a === 'close') dlg.close();
      else if (a === 'prev') go(S.cur - 1);
      else if (a === 'next') go(S.cur + 1);
      else if (a === 'zin') zoomStep(1);
      else if (a === 'zout') zoomStep(-1);
      else if (a === 'fit') setZoom(1);
    });
    dlg.addEventListener('close', onClose);
    dlg.addEventListener('keydown', onKey);
    el.sc.addEventListener('scroll', onScroll, { passive: true });
    el.sc.addEventListener('wheel', onWheel, { passive: false });
    el.in.addEventListener('change', function () { if (S && S.n) go(parseInt(el.in.value, 10) || S.cur); });
    window.addEventListener('resize', onResize);
    window.addEventListener('popstate', function () {
      if (dlg && dlg.open) { if (S) S.popped = true; dlg.close(); }
    });
  }

  function msg(text) { el.ms.textContent = text || ''; el.ms.hidden = !text; }

  function fail(e) {
    if (window.console) console.error('[pdf-viewer]', e);
    el.pr.hidden = true;
    el.ms.textContent = '';
    var p = document.createElement('p');
    p.textContent = T.err;
    var a = document.createElement('a');
    a.className = 'pdfv-lk';
    a.href = S.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = T.errLink;
    el.ms.appendChild(p); el.ms.appendChild(a);
    el.ms.hidden = false;
  }

  /* ---------- PDF.js ---------- */
  function loadLib() {
    if (!libP) {
      libP = import(LIB).then(function (m) {
        m.GlobalWorkerOptions.workerSrc = WORKER;
        return m;
      }).catch(function (e) { libP = null; throw e; });
    }
    return libP;
  }

  /* ---------- open / close ---------- */
  function open(url, title) {
    build();
    if (dlg.open) return;
    var token = {};
    S = {
      token: token, url: url, doc: null, task: null, n: 0, zoom: 1, cur: 1, gen: 0,
      recs: [], vis: {}, sz: {}, aw: 16, ah: 9, active: false, io: null, first: false,
      pushed: false, popped: false, tm: 0, raf: 0, lock: 0, cw: 0, ch: 0
    };
    el.t.textContent = title;
    dlg.setAttribute('aria-label', title);
    el.dl.href = url; el.nt.href = url;
    el.pages.textContent = '';
    el.bar.style.width = '0'; el.pr.hidden = false;
    el.in.value = 1; el.in.removeAttribute('max'); el.of.textContent = '/ …';
    el.zv.textContent = '100%';
    el.prev.disabled = el.next.disabled = true;
    el.zin.disabled = el.zout.disabled = false;
    msg(T.loading);

    root.classList.add('pdfv-open');
    dlg.showModal();
    try { history.pushState({ pdfv: 1 }, ''); S.pushed = true; } catch (_) {}
    el.sc.focus({ preventScroll: true });

    loadLib().then(function (lib) {
      if (!S || S.token !== token) return;
      var task = lib.getDocument({
        url: url,
        isEvalSupported: false,
        disableAutoFetch: true,
        rangeChunkSize: 524288
      });
      S.task = task;
      task.onProgress = function (p) {
        if (S && S.token === token && p.total) el.bar.style.width = Math.min(100, p.loaded / p.total * 100) + '%';
      };
      return task.promise.then(function (doc) {
        if (!S || S.token !== token) { doc.destroy(); return; }
        S.doc = doc; S.n = doc.numPages;
        return doc.getPage(1).then(function (pg) {
          var v = pg.getViewport({ scale: 1 });
          S.aw = v.width; S.ah = v.height;
          if (S && S.token === token) init();
        });
      });
    }).catch(function (e) { if (S && S.token === token) fail(e); });
  }

  function onClose() {
    root.classList.remove('pdfv-open');
    var s = S; S = null;
    if (!s) return;
    clearTimeout(s.tm);
    if (s.raf) cancelAnimationFrame(s.raf);
    if (s.io) s.io.disconnect();
    s.recs.forEach(function (r) { if (r && r.task) { try { r.task.cancel(); } catch (_) {} } });
    if (s.task) { try { s.task.destroy(); } catch (_) {} }
    el.pages.textContent = '';
    if (s.pushed && !s.popped) { try { history.back(); } catch (_) {} }
  }

  /* ---------- layout ---------- */
  function dims(i) { return S.sz[i] || [S.aw, S.ah]; }

  function avail() {
    var c = getComputedStyle(el.sc);
    var w = el.sc.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
    var h = el.sc.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom);
    return [Math.max(w, 120), Math.max(h, 120)];
  }

  function layout() {
    var av = avail();
    S.cw = el.sc.clientWidth; S.ch = el.sc.clientHeight;
    for (var i = 1; i <= S.n; i++) {
      var d = dims(i), a = d[0] / d[1];
      var w = Math.min(av[0], av[1] * a) * S.zoom;
      var st = S.recs[i].el.style;
      st.width = Math.round(w) + 'px';
      st.height = Math.round(w / a) + 'px';
    }
  }

  function anchor() {
    var sr = el.sc.getBoundingClientRect();
    var cy = sr.top + el.sc.clientHeight / 2, best = S.cur, f = .5;
    for (var i = 1; i <= S.n; i++) {
      var r = S.recs[i].el.getBoundingClientRect();
      if (r.bottom >= cy) { best = i; f = r.height ? (cy - r.top) / r.height : 0; break; }
    }
    var wide = el.sc.scrollWidth > el.sc.clientWidth;
    return { i: best, f: f, fx: wide ? (el.sc.scrollLeft + el.sc.clientWidth / 2) / el.sc.scrollWidth : .5 };
  }
  function restore(a) {
    var sr = el.sc.getBoundingClientRect();
    var rr = S.recs[a.i].el.getBoundingClientRect();
    el.sc.scrollTop = rr.top - sr.top + el.sc.scrollTop + a.f * rr.height - el.sc.clientHeight / 2;
    el.sc.scrollLeft = a.fx * el.sc.scrollWidth - el.sc.clientWidth / 2;
  }
  function relayout() {
    var a = anchor();
    layout();
    restore(a);
    schedule();
  }
  function schedule() {
    clearTimeout(S.tm);
    S.tm = setTimeout(newGen, 140);
  }
  function newGen() {
    if (!S) return;
    S.gen++;
    for (var i = 1; i <= S.n; i++) {
      var r = S.recs[i];
      if (r.task) { try { r.task.cancel(); } catch (_) {} }
    }
    pump();
  }

  function init() {
    var frag = document.createDocumentFragment();
    for (var i = 1; i <= S.n; i++) {
      var d = document.createElement('div');
      d.className = 'pdfv-p';
      d.setAttribute('role', 'img');
      d.setAttribute('aria-label', T.page + ' ' + i + ' / ' + S.n);
      d.setAttribute('data-n', i);
      frag.appendChild(d);
      S.recs[i] = { el: d, cv: null, gen: -1, task: null };
    }
    el.pages.appendChild(frag);
    el.in.max = S.n;
    el.of.textContent = '/ ' + S.n;
    msg('');
    layout();
    S.io = new IntersectionObserver(onIO, { root: el.sc, rootMargin: '120% 0px' });
    for (var k = 1; k <= S.n; k++) S.io.observe(S.recs[k].el);
    updateCur();
  }

  function onIO(entries) {
    if (!S) return;
    entries.forEach(function (en) {
      var i = +en.target.getAttribute('data-n');
      if (en.isIntersecting) S.vis[i] = 1;
      else { delete S.vis[i]; unload(i); }
    });
    pump();
  }

  function unload(i) {
    var r = S.recs[i];
    if (!r) return;
    if (r.task) { try { r.task.cancel(); } catch (_) {} }
    if (r.cv) { r.cv.remove(); r.cv.width = r.cv.height = 0; r.cv = null; }
    r.el.classList.remove('is-on');
    r.gen = -1;
  }

  /* ---------- rendering (one page at a time, nearest to the current page first) ---------- */
  function pump() {
    if (!S || S.active || !S.doc || !S.n) return;
    var pick = 0, best = 1e9;
    for (var k in S.vis) {
      var i = +k;
      if (S.recs[i].gen !== S.gen) {
        var d = Math.abs(i - S.cur);
        if (d < best) { best = d; pick = i; }
      }
    }
    if (!pick) return;
    var s = S;
    s.active = true;
    render(pick).then(function () {
      if (S === s) { s.active = false; pump(); }
    });
  }

  function render(i) {
    var s = S, rec = s.recs[i], gen = s.gen;
    return s.doc.getPage(i).then(function (page) {
      if (S !== s || gen !== s.gen) return;
      var v1 = page.getViewport({ scale: 1 });
      var d = dims(i);
      if (Math.abs(v1.width / v1.height - d[0] / d[1]) > .005) {
        s.sz[i] = [v1.width, v1.height];
        var a = anchor(); layout(); restore(a);
      }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var scale = rec.el.clientWidth * dpr / v1.width;
      var px = v1.width * scale * v1.height * scale;
      if (px > MAXPX) scale *= Math.sqrt(MAXPX / px);
      var vp = page.getViewport({ scale: scale });
      var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.floor(vp.width));
      cv.height = Math.max(1, Math.floor(vp.height));
      var task = page.render({ canvasContext: cv.getContext('2d', { alpha: false }), viewport: vp, background: '#ffffff' });
      rec.task = task;
      return task.promise.then(function () {
        if (S !== s) return;
        if (rec.cv) rec.cv.remove();
        rec.el.appendChild(cv);
        rec.cv = cv; rec.gen = gen;
        rec.el.classList.add('is-on');
        page.cleanup();
        if (!s.first) { s.first = true; el.pr.hidden = true; }
      });
    }).catch(function (e) {
      if (e && e.name === 'RenderingCancelledException') return;
      if (window.console) console.error('[pdf-viewer] page ' + i, e);
      if (S === s) rec.gen = gen; // don't retry a broken page in a loop
    }).then(function () { rec.task = null; });
  }

  /* ---------- navigation ---------- */
  function onScroll() {
    if (!S || S.raf) return;
    S.raf = requestAnimationFrame(function () { if (S) { S.raf = 0; updateCur(); } });
  }

  function updateCur() {
    if (!S || !S.n || Date.now() < S.lock) return;
    var sc = el.sc, best = 1;
    if (sc.scrollTop <= 2) best = 1;
    else if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) best = S.n;
    else {
      var sr = sc.getBoundingClientRect(), cy = sr.top + sc.clientHeight / 2, bd = 1e9;
      for (var i = 1; i <= S.n; i++) {
        var r = S.recs[i].el.getBoundingClientRect();
        var d = Math.abs((r.top + r.bottom) / 2 - cy);
        if (d < bd) { bd = d; best = i; } else break;
      }
    }
    setCur(best);
  }

  function setCur(n) {
    var changed = n !== S.cur;
    S.cur = n;
    if (document.activeElement !== el.in) el.in.value = n;
    el.prev.disabled = n <= 1;
    el.next.disabled = n >= S.n;
    if (changed) pump();
  }

  function go(n) {
    if (!S || !S.n) return;
    n = Math.max(1, Math.min(S.n, n | 0));
    var sr = el.sc.getBoundingClientRect();
    var rr = S.recs[n].el.getBoundingClientRect();
    var off = Math.max((el.sc.clientHeight - rr.height) / 2, 8);
    var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    S.lock = Date.now() + (rm ? 50 : 550);
    setCur(n);
    el.sc.scrollTo({ top: rr.top - sr.top + el.sc.scrollTop - off, behavior: rm ? 'auto' : 'smooth' });
    var s = S;
    setTimeout(function () { if (S === s) updateCur(); }, rm ? 80 : 600);
  }

  /* ---------- zoom ---------- */
  function setZoom(z) {
    if (!S || !S.n) return;
    z = Math.max(ZOOMS[0], Math.min(ZOOMS[ZOOMS.length - 1], z));
    if (z === S.zoom) return;
    S.zoom = z;
    el.zv.textContent = Math.round(z * 100) + '%';
    el.zin.disabled = z >= ZOOMS[ZOOMS.length - 1];
    el.zout.disabled = z <= ZOOMS[0];
    relayout();
  }
  function zoomStep(dir) {
    if (!S) return;
    var i = 0;
    for (var k = 0; k < ZOOMS.length; k++) if (ZOOMS[k] <= S.zoom + .001) i = k;
    setZoom(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + dir))]);
  }

  function onWheel(e) {
    if (!e.ctrlKey || !S || !S.n) return;
    e.preventDefault();
    var now = Date.now();
    if (now - (S.wt || 0) < 140) return;
    S.wt = now;
    zoomStep(e.deltaY < 0 ? 1 : -1);
  }

  function onResize() {
    if (!S || !S.n || !dlg.open) return;
    if (Math.abs(el.sc.clientWidth - S.cw) < 2 && Math.abs(el.sc.clientHeight - S.ch) < 2) return;
    relayout();
  }

  function onKey(e) {
    if (!S || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.target && e.target.tagName === 'INPUT') {
      if (e.key === 'Enter') {
        e.preventDefault();
        go(parseInt(el.in.value, 10) || S.cur);
        el.sc.focus({ preventScroll: true });
      }
      return;
    }
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowRight':
        if (el.sc.scrollWidth > el.sc.clientWidth + 1) return; // zoomed in: let it pan
        e.preventDefault();
        go(S.cur + ((e.key === 'ArrowRight') !== (root.dir === 'rtl') ? 1 : -1));
        break;
      case '+': case '=': e.preventDefault(); zoomStep(1); break;
      case '-': case '_': e.preventDefault(); zoomStep(-1); break;
      case '0': e.preventDefault(); setZoom(1); break;
    }
  }

  /* ---------- hook into the page ---------- */
  function titleFrom(a, u) {
    var box = a.closest('article, section');
    var h = box && box.querySelector('h2, h3');
    var t = h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
    if (t) return t;
    try { return decodeURIComponent(u.pathname.split('/').pop()).replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '); }
    catch (_) { return 'PDF'; }
  }

  document.addEventListener('click', function (e) {
    if (!supported || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || a.hasAttribute('data-pdf-native') || (dlg && dlg.contains(a))) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (_) { return; }
    if (u.origin !== location.origin || !/\.pdf$/i.test(u.pathname)) return;
    e.preventDefault();
    open(u.href, a.getAttribute('data-pdf-title') || titleFrom(a, u));
  });
})();
