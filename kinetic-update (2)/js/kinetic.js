/* kinetic.js — scroll-linked motion layer. No dependencies. Pairs with css/kinetic.css.
   Pure decoration: every module runs inside its own try/catch, so if one fails the site still reads and works.
   Does nothing at all when the visitor has "reduce motion" turned on. */
(() => {
  'use strict';
  const W = window, D = document, H = D.documentElement;
  if (W.__kx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in W)) return;                 // very old browsers: no layer, site stays as it was
  W.__kx = 1;

  const $ = (s, r = D) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isAr = () => H.lang === 'ar';
  const guard = (name, fn) => { try { fn(); } catch (e) { console.warn('[kinetic] ' + name, e); } };

  let vw = W.innerWidth, vh = W.innerHeight, sy = W.scrollY, vel = 0, dir = 1, dirT = 1;
  const reads = [], writes = [];                          // each frame: every read first, then every write (no layout thrash)
  const frame = (r, w) => { if (r) reads.push(r); if (w) writes.push(w); };
  
  /* Splits the words of an element (text nodes only, so <br>, <a>, <b> inside survive). */
  const WS = /^[ \t\r\n\f]+$/, SPLIT = /([ \t\r\n\f]+)/;
  const split = (root, wrap) => {
    const out = [], nodes = [], tw = D.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      if (n.nodeValue.trim() && !n.parentElement.closest('script,style,svg,noscript,textarea')) nodes.push(n);
    }
    nodes.forEach(n => {
      const f = D.createDocumentFragment();
      n.nodeValue.split(SPLIT).forEach(p => {
        if (!p) return;
        if (WS.test(p)) f.append(p);
        else { const el = wrap(p, out.length); out.push(el); f.append(el); }
      });
      n.replaceWith(f);
    });
    return out;
  };

  /* Keeps a list of items flagged .vis while they are near the screen, so per-frame work only touches what is visible. */
  const watchVis = (items, margin = '15% 0px') => {
    const map = new Map(items.map(it => [it.el, it]));
    const io = new IntersectionObserver(es => es.forEach(e => { const it = map.get(e.target); if (it) it.vis = e.isIntersecting; }), { rootMargin: margin });
    items.forEach(it => io.observe(it.el));
  };

  /* Re-runs `redo` when something else (language switch, CMS) replaces the element's content. */
  const rewatch = (el, redo) => {
    const mo = new MutationObserver(() => { redo(); mo.takeRecords(); });
    mo.observe(el, { childList: true });
  };

  /* ───────── 1. Words light up as you scroll through a paragraph ───────── */
  guard('words', () => {
    const lit = [];
    const wrapW = w => { const s = D.createElement('kw-w'); s.className = 'kw'; s.textContent = w; return s; };
    const prog = (it, r) => clamp((vh * .88 - r.top) / (vh * .34 + r.height));
    const apply = it => {
      const n = Math.round(it.p * it.ws.length);
      if (n === it.n) return;
      it.n = n;
      it.ws.forEach((w, i) => (i < n ? w.removeAttribute('data-o') : w.setAttribute('data-o', '0')));
    };
    const intro = it => {                                   // text already on screen at load: words come in one by one
      it.hold = true;
      it.ws.forEach((w, i) => { w.dataset.o = '0'; w.style.transitionDelay = i * 26 + 'ms'; });
      setTimeout(() => {
        it.ws.forEach(w => w.removeAttribute('data-o'));
        setTimeout(() => { it.ws.forEach(w => (w.style.transitionDelay = '')); it.hold = false; it.n = -1; }, it.ws.length * 26 + 700);
      }, 650);
    };

    $('p.sub, p.pri, p.lead, p.gl-d, p.ab-note, p.tg').forEach(el => {
      el.classList.remove('r');                             // the lit words replace the plain fade-in
      const it = { el, ws: [], n: -1, p: 0, vis: false, hold: false };
      const build = () => { it.ws = split(el, wrapW); it.n = -1; it.hold = false; };
      build();
      if (!it.ws.length) return;
      lit.push(it);
      rewatch(el, build);
    });

    lit.forEach(it => {                                     // first paint: right state, no flash
      const r = it.el.getBoundingClientRect();
      it.p = prog(it, r);
      if (it.p >= 1 && r.top < vh && r.bottom > 0) intro(it);
      else apply(it);
    });
    watchVis(lit, '12% 0px');

    frame(
      () => lit.forEach(it => { if (it.vis && !it.hold) it.p = prog(it, it.el.getBoundingClientRect()); }),
      () => lit.forEach(it => { if (it.vis && !it.hold) apply(it); })
    );
  });

  /* ───────── 2. Headlines: words rise out of a mask when they arrive ───────── */
  guard('headings', () => {
    const heads = [];
    const wrapH = (w, i) => {
      const o = D.createElement('kl-w'), x = D.createElement('kl-i');   // custom elements: the site's own span/i rules never touch them
      o.className = 'kl'; x.style.setProperty('--i', i); x.textContent = w; o.append(x); return o;
    };
    $('h2.d, h1.d').forEach(el => {
      if (el.closest('.hero, .kxt, #bs')) return;
      const sh = el.closest('.sh'); if (sh) sh.classList.remove('r');   // the mask rise replaces the block fade
      const it = { el, seen: false };
      /* A heading whose words run the other way from the page (English words in an Arabic page, or the reverse) is not split:
         separate boxes would be ordered by the page direction and "Brand Identity" would read "Identity Brand".
         It rises as one piece instead. */
      const RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/, LTR = /[A-Za-z\u00C0-\u024F]/;
      const mixed = () => { const t = el.textContent; return getComputedStyle(el).direction === 'rtl' ? LTR.test(t) : RTL.test(t); };
      const build = () => {
        const whole = mixed();
        el.setAttribute('data-kx-h', whole ? 'whole' : '');
        if (!whole) split(el, wrapH);
        if (it.seen) { el.classList.remove('kx-in'); void el.offsetWidth; requestAnimationFrame(() => el.classList.add('kx-in')); }  // replay after a language switch
      };
      build();
      heads.push(it);
      rewatch(el, build);
    });
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const it = heads.find(h => h.el === e.target); if (!it) return;
      it.seen = true; e.target.classList.add('kx-in'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: .15 });
    heads.forEach(it => io.observe(it.el));
  });

  /* ───────── 3. Hero: photo and text move with the scroll; photo tilts toward the cursor ───────── */
  guard('hero', () => {
    const hero = $('.hero')[0]; if (!hero) return;
    const ph = $('.ph', hero)[0], img = $('.ph img', hero)[0], hc = $('.hc', hero)[0];
    let tx = 0, ty = 0, cx = 0, cy = 0, p = 0, h = vh;
    if (fine) {
      hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; });
      hero.addEventListener('pointerleave', () => { tx = ty = 0; });
    }
    frame(
      () => { h = hero.offsetHeight || vh; p = clamp(sy / h); },
      () => {
        cx += (tx - cx) * .08; cy += (ty - cy) * .08;
        if (p >= 1 && Math.abs(cx) < .001 && Math.abs(cy) < .001) return;
        if (img) img.style.transform = `translate3d(${(-cx * 16).toFixed(2)}px, ${(p * 70 - cy * 12).toFixed(2)}px, 0) scale(1.14)`;
        if (ph && fine) ph.style.transform = `perspective(1100px) rotateY(${(cx * 8).toFixed(2)}deg) rotateX(${(-cy * 6).toFixed(2)}deg)`;
        if (hc) { hc.style.transform = `translate3d(0, ${(-p * 56).toFixed(2)}px, 0)`; hc.style.opacity = (1 - p * .6).toFixed(3); }
      }
    );
  });

  /* ───────── 4. Figures drift at slightly different speeds (columns separate as you scroll) ───────── */
  guard('drift', () => {
    const items = [];
    $('.scr, .la, .pa, .rv').forEach(g => {
      [...g.children].forEach((el, i) => { if (el.tagName === 'FIGURE') items.push({ el, k: 1 + (i % 3) * .5, y: 0, ty: 0, vis: false }); });
    });
    if (!items.length) return;
    watchVis(items, '10% 0px');
    const amp = () => (vw < 860 ? 9 : 24);
    frame(
      () => items.forEach(it => {
        if (!it.vis) return;
        const r = it.el.getBoundingClientRect();
        const c = clamp(((r.top - it.y) + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2), -1, 1);   // -1 leaving at the top … 1 entering at the bottom
        it.ty = -c * amp() * it.k;
      }),
      () => items.forEach(it => {
        if (!it.vis) return;
        it.y += (it.ty - it.y) * .12;
        it.el.style.transform = `translate3d(0, ${it.y.toFixed(2)}px, 0)`;
      })
    );
  });

  /* ───────── 5. Long lists: rows far from the middle of the screen soften, rows at the middle are sharp ───────── */
  guard('rows', () => {
    const rows = $('.wl li').map(el => ({ el, s: 0, v: 0, vis: false }));
    if (!rows.length) return;
    watchVis(rows, '0px');
    frame(
      () => rows.forEach(it => {
        if (!it.vis) return;
        const r = it.el.getBoundingClientRect();
        const d = Math.abs((r.top + r.height / 2) / vh - .5) * 2;
        it.s = clamp((d - .6) / .4);
      }),
      () => rows.forEach(it => {
        if (!it.vis || Math.abs(it.s - it.v) < .02) return;
        it.v = it.s;
        it.el.style.setProperty('--kb', (it.s * 2.6).toFixed(2) + 'px');
        it.el.style.setProperty('--ko', (1 - it.s * .55).toFixed(2));
        it.el.style.setProperty('--kn', it.s.toFixed(2));
      })
    );
  });

  /* ───────── 6. Marquees: speed follows scroll speed, direction follows scroll direction ───────── */
  const tracks = [];
  const measure = t => {
    const el = t.el, kids = el.children;
    if (kids.length < 2) return;
    const pitch = kids[1].offsetLeft - kids[0].offsetLeft;
    if (!pitch) { t.period = 0; return; }
    t.period = pitch * t.k;
    for (let g = 0; el.offsetWidth < t.period + vw + 80 && g < 40; g++) {   // enough content to the right of the loop point on any screen
      const c = kids[g % t.n0].cloneNode(true); c.setAttribute('aria-hidden', 'true'); el.append(c);
    }
  };
  const addTrack = (el, base, sign) => {
    const t = { el, base, sign, x: 0, period: 0, n0: el.children.length, k: Math.max(1, Math.floor(el.children.length / 2)), vis: true, slow: false };
    if (t.n0 < 2) return null;
    measure(t); tracks.push(t);
    const box = el.parentElement;
    watchVis([{ el: box, get vis() { return t.vis; }, set vis(v) { t.vis = v; } }], '10% 0px');
    if (fine) { box.addEventListener('pointerenter', () => (t.slow = true)); box.addEventListener('pointerleave', () => (t.slow = false)); }
    return t;
  };
  guard('marquees', () => {
    $('.cvt > div').forEach(el => addTrack(el, 80, -1));
    $('.mq > div').forEach((el, i) => addTrack(el, 70, i % 2 ? 1 : -1));
    const remeasure = () => tracks.forEach(measure);
    W.addEventListener('resize', remeasure);
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(remeasure);
    new MutationObserver(remeasure).observe(H, { attributes: true, attributeFilter: ['lang'] });
  });

  /* Big ticker above the footer: two rows, opposite directions (hide with .kxt { display: none }) */
  guard('ticker', () => {
    const foot = D.querySelector('footer'); if (!foot || D.querySelector('.kxt')) return;
    const L = {
      en: [['Brand identity', 'Arabic typography', 'Logos', 'Posters'], ['Posters', 'Logos', 'Arabic typography', 'Brand identity']],
      ar: [['هوية بصرية', 'تايبوجرافي عربي', 'شعارات', 'بوسترات'], ['بوسترات', 'شعارات', 'تايبوجرافي عربي', 'هوية بصرية']]
    };
    const box = D.createElement('div'); box.className = 'kxt'; box.setAttribute('aria-hidden', 'true');
    const rows = [0, 1].map(i => {
      const r = D.createElement('div'), t = D.createElement('div');
      r.className = 'kxt-r' + (i ? ' o' : ''); t.className = 'kxt-t'; r.append(t); box.append(r); return t;
    });
    const fill = () => rows.forEach((t, i) => {
      t.textContent = '';
      for (let n = 0; n < 2; n++) {
        const s = D.createElement('span');
        L[isAr() ? 'ar' : 'en'][i].forEach(w => { s.append(w); const b = D.createElement('b'); b.textContent = '\u2726'; s.append(b); });
        t.append(s);
      }
    });
    fill(); foot.before(box);
    rows.forEach((t, i) => addTrack(t, 110, i ? 1 : -1));
    new MutationObserver(() => { fill(); rows.forEach((t, i) => { const tr = tracks.find(x => x.el === t); if (tr) measure(tr); }); }).observe(H, { attributes: true, attributeFilter: ['lang'] });
  });

  guard('marquee-run', () => {
    frame(null, c => tracks.forEach(t => {
      if (!t.vis || !t.period) return;
      const boost = 1 + Math.min(Math.abs(c.vel) * .1, 7);
      t.x += t.sign * t.base * (t.slow ? .2 : 1) * boost * c.dir * c.dt;
      t.x %= t.period; if (t.x > 0) t.x -= t.period;
      t.el.style.transform = `translate3d(${t.x.toFixed(2)}px, 0, 0) skewX(${clamp(-c.vel * .1, -9, 9).toFixed(2)}deg)`;
    }));
  });

  /* ───────── 7. Stamp badge spins with the page ───────── */
  guard('stamp', () => {
    const st = $('.stamp').map(el => ({ el, a: 0, vis: false }));
    if (!st.length) return;
    watchVis(st, '10% 0px');
    frame(null, c => st.forEach(s => { if (!s.vis) return; s.a += c.dt * 14 + c.vel * .12; s.el.style.transform = `rotate(${s.a.toFixed(2)}deg)`; }));
  });

  /* ───────── 8. Cursor: dot + trailing ring, ring grows over links and zoomable images ───────── */
  guard('cursor', () => {
    if (!fine) return;
    const ring = D.createElement('div'), dot = D.createElement('div');
    ring.className = 'kxc'; dot.className = 'kxd';
    [ring, dot].forEach(e => e.setAttribute('aria-hidden', 'true'));
    D.body.append(ring, dot);
    let mx = -100, my = -100, rx = -100, ry = -100, shown = false;
    const show = on => { shown = on; ring.classList.toggle('on', on); dot.classList.toggle('on', on); };
    D.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      if (!shown) { rx = mx; ry = my; show(true); }
    }, { passive: true });
    D.addEventListener('mouseleave', () => show(false));
    H.addEventListener('mouseleave', () => show(false));
    W.addEventListener('blur', () => show(false));
    D.addEventListener('pointerover', e => {
      const t = e.target.closest ? e.target : e.target.parentElement; if (!t) return;
      ring.classList.toggle('h', !!t.closest('a, button, [role=button], input, summary, label'));
      ring.classList.toggle('z', !!t.closest('[data-lb]'));
    });
    frame(null, () => {
      rx += (mx - rx) * .17; ry += (my - ry) * .17;
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
    });
  });

  /* ───────── 9. Magnetic buttons ───────── */
  guard('magnet', () => {
    if (!fine) return;
    const ms = $('.btn, .nc, .soc a').map(el => { el.setAttribute('data-kxm', ''); return { el, x: 0, y: 0, tx: 0, ty: 0, on: false }; });
    if (!ms.length) return;
    let px = -999, py = -999;
    D.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true });
    frame(
      () => ms.forEach(m => {
        const r = m.el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) { m.tx = m.ty = 0; return; }
        const cx = r.left + r.width / 2 - m.x, cy = r.top + r.height / 2 - m.y;      // centre without the shift we applied
        const dx = px - cx, dy = py - cy;
        if (Math.hypot(dx, dy) < Math.max(r.width, r.height) / 2 + 55) { m.tx = clamp(dx * .28, -10, 10); m.ty = clamp(dy * .34, -8, 8); }
        else m.tx = m.ty = 0;
      }),
      () => ms.forEach(m => {
        m.x += (m.tx - m.x) * .18; m.y += (m.ty - m.y) * .18;
        if (!m.tx && !m.ty && Math.abs(m.x) < .02 && Math.abs(m.y) < .02) { if (m.on) { m.el.style.transform = ''; m.on = false; } return; }
        m.on = true; m.el.style.transform = `translate3d(${m.x.toFixed(2)}px, ${m.y.toFixed(2)}px, 0)`;
      })
    );
  });

  /* ───────── Loop ───────── */
  const ctx = { dt: .016, vel: 0, dir: 1 };
  const run = list => {
    for (let i = 0; i < list.length; i++) {
      try { list[i](ctx); } catch (e) { console.warn('[kinetic] a module stopped', e); list.splice(i--, 1); }
    }
  };
  let prev = performance.now();
  const loop = t => {
    const dt = Math.min(.05, Math.max(.001, (t - prev) / 1000)); prev = t;
    const ny = W.scrollY, d = ny - sy; sy = ny;
    vel += (d / (dt * 60) - vel) * .14;
    if (Math.abs(d) > .4) dirT = d > 0 ? 1 : -1;
    dir += (dirT - dir) * .08;
    ctx.dt = dt; ctx.vel = vel; ctx.dir = dir;
    run(reads); run(writes);
    requestAnimationFrame(loop);
  };
  W.addEventListener('resize', () => { vw = W.innerWidth; vh = W.innerHeight; }, { passive: true });
  H.classList.add('kx', 'kx-ready');                        // only now: if anything above had thrown, the site stays exactly as it was
  void H.offsetWidth;                                       // let the browser settle the hidden start state with transitions still off...
  H.classList.add('kx-go');                                 // ...then switch transitions on, so the entrances really play
  requestAnimationFrame(loop);
})();
