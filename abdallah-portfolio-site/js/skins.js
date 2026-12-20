(() => {
  const D = document, H = D.documentElement, ar = H.lang === 'ar', P = ar ? '../' : '';
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = D.querySelector('.hero'), hc = D.querySelector('.hero .hc'); if (!hero || !hc) return;

  const ls = D.createElement('script'); ls.src = P + 'js/logos.js'; D.head.append(ls); // real vector logos
  const BEHANCE = 'https://www.behance.net/abdo_visuals';
  // Paste each project's own Behance link here. Empty means the buttons open your profile.
  const LINK = {
    TT: 'https://www.behance.net/gallery/254194405/DLight-Tuesday-Talk',
    Away: 'https://www.behance.net/gallery/256786459/Away-Sub-brand-Visual-Identity-Guidelines',
    Seha: 'https://www.behance.net/gallery/255750177/Seha-Academy-Brand-Identity-Guidelines',
  };

  // Images for every story live in assets/stories/<id>/: t = tile, c = cover, g1..g6 = the work
  const A = 'assets/stories/';
  const pics = id => ({ t: A + id + '/t.webp', c: A + id + '/c.webp', g: [1, 2, 3, 4, 5, 6].map(i => A + id + '/g' + i + '.webp') });

  // Real brand colors, read from each brand's own guideline pages
  const K = {
    TT: { id: 'tt', name: ar ? 'حديث الثلاثاء' : 'Tuesday Talk', bg: '#212121', ink: '#F4F4F4', ac: '#F21C1C', logo: A + 'tt/logo.webp',
          pal: ['#F21C1C', '#36B37E', '#3B82F6', '#171717', '#FFC857'], d: 'DLight Tuesday Talk' },
    Away: { id: 'away', sel: '#away-home', bg: '#13103E', ink: '#FFF2D7', ac: '#F05751',
            pal: ['#13103E', '#0780A8', '#F05751', '#F2C477', '#FFF2D7'] },
    Seha: { id: 'seha', sel: '#seha-home', bg: '#F5FAFF', ink: '#1B408A', ac: '#396CB2',
            pal: ['#1B408A', '#24529F', '#396CB2', '#5F94CE', '#F5FAFF'] },
  };
  const nm = n => K[n].name || n;
  const T = ar
    ? { l: 'شوف الموقع بهوية واحد من البراندات:', o: 'هويتي', bh: 'حكايات ورا الشغل.', bp: 'اختار حكاية. Tuesday Talk و Away و Seha بيغيّروا شكل الموقع كله، وهايسنس بتفتح دراسة الحالة.', w: 'شوف الحكاية', wear: 'الموقع بهوية ', back: 'رجوع لهويتي', e: 'ادخل الموقع بهوية', n: 'ادخل', x: 'إغلاق', be: 'شوف المشروع على Behance' }
    : { l: "See this site wearing a client's identity:", o: 'My style', bh: 'Stories behind the work.', bp: 'Pick a story. Tuesday Talk, Away and Seha restyle the whole site; Hisense opens its case study.', w: 'Watch the story', wear: 'Wearing ', back: 'Back to my style', e: 'Enter the site as', n: 'Enter', x: 'Close', be: 'View on Behance' };

  const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = c => (.2126 * c[0] + .7152 * c[1] + .0722 * c[2]) / 255;
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => `rgb(${c})`;
  const el = (t, c, h) => { const e = D.createElement(t); if (c) e.className = c; if (h != null) e.textContent = h; return e; };

  const ctl = [];
  const mark = n => { ctl.forEach(c => c.el.setAttribute('aria-pressed', String(c.n === n))); chip.hidden = !n; chipT.textContent = n ? T.wear + nm(n) : ''; };
  const set = n => {
    const st = H.style, V = ['--bg', '--ink', '--mute', '--paper', '--red'];
    if (!n) { V.forEach(v => st.removeProperty(v)); H.removeAttribute('data-skin'); return mark(null); }
    const bg = rgbOf(K[n].bg), ink = rgbOf(K[n].ink);
    st.setProperty('--bg', rgb(bg)); st.setProperty('--ink', rgb(ink)); st.setProperty('--red', rgb(rgbOf(K[n].ac)));
    st.setProperty('--paper', rgb(mix(bg, ink, .08))); st.setProperty('--mute', rgb(mix(ink, bg, .4)));
    H.dataset.skin = n; mark(n);
  };

  // A circle grows from the pressed element and fills the screen
  const vt = (src, fn) => {
    if (rm || !D.startViewTransition) { fn(); return Promise.resolve(); }
    const r = src.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = D.startViewTransition(fn);
    t.ready.then(() => H.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
      { duration: 850, easing: 'cubic-bezier(.7,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    return t.finished.catch(() => {});
  };

  // Images are loaded before the story starts. A missing file is dropped, a slow one is kept.
  const load = u => new Promise(res => {
    const i = new Image(); let done = false;
    const end = v => { if (!done) { done = true; res(v); } };
    i.onload = () => end(i); i.onerror = () => end(null);
    setTimeout(() => end({ src: P + u }), 2500);
    i.src = P + u;
  });

  // ---------------------------------------------------------------------
  // The brand's story: logo, cover, colors, work, the way in. Flat, one thing at a time.
  // Hold to pause, tap a side (or use the arrow keys) to skip.
  // ---------------------------------------------------------------------
  const story = (n, src) => {
    const k = K[n], L = window.BL && window.BL[n], I = pics(k.id);
    const d = k.d || (k.sel && D.querySelector(k.sel)?.closest('article')?.querySelector('.gl-d')?.textContent || '').trim();
    const ready = Promise.all([I.c, ...I.g].map(load));

    const o = el('div'); o.id = 'bs'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', nm(n));
    o.style.cssText = `--sb:${k.bg};--sk:${k.ink};--sa:${k.ac}`;
    const pr = el('div', 'bs-p'), x = el('button', 'bs-x', '×'); x.type = 'button'; x.setAttribute('aria-label', T.x);
    o.append(pr, x);

    const img = (u, c) => Object.assign(el('img', c), { src: u, alt: '', draggable: false });
    // The brand's main logo: its raster file when it has one, otherwise the real vector from logos.js
    const logo = w => {
      if (k.logo) { const i = img(P + k.logo, 'bs-lg'); i.style.setProperty('--w', w || '480px'); i.alt = nm(n); return i; }
      if (L) { const b = el('div', 'bs-lg'); b.style.setProperty('--w', L.w); b.innerHTML = L.svg; b.setAttribute('role', 'img'); b.setAttribute('aria-label', nm(n)); return b; }
      return null;
    };
    const scenes = [];   // { ms, build(sc) }  ms = 0 means it waits for the visitor

    scenes.push({ ms: 3000, build: sc => {
      const lg = logo();
      if (lg) {
        sc.append(lg);
        if (!k.logo && L.t) { const t = el('div', 'bs-d'); t.append(el('span', '', L.t[0]), el('b', '', L.t[1])); t.style.fontSize = 'clamp(1.6rem, 4vw, 2.6rem)'; sc.append(t); }
      } else sc.append(el('h2', 'bs-t', nm(n)));
      if (d) sc.append(el('p', 'bs-d', d));
    } });

    scenes.push({ ms: 3000, build: sc => {
      const palette = el('div', 'bs-pl');
      k.pal.forEach((h, i) => {
        const s = el('div', 'bs-sw'); s.style.cssText = `--c:${h};--t:${lum(rgbOf(h)) > .55 ? '#141414' : '#fcfaeb'};--i:${i}`;
        if (k.pn) s.append(el('span', '', k.pn[i])); s.append(el('span', 'hx', h)); palette.append(s);
      });
      sc.append(palette);
    } });

    const start = ([c, ...g0]) => {
      const g = g0.filter(Boolean);
      const list = [scenes[0]];
      if (c) list.push({ ms: 3000, build: sc => sc.append(img(c.src, 'bs-cv')) });
      list.push(scenes[1]);
      if (g.length) {
        const S = 1600;
        list.push({ ms: g.length * S, build: sc => {
          const gl = el('div', 'bs-gl'); gl.style.setProperty('--s', S + 'ms');
          g.forEach((im, i) => { const e = img(im.src); e.style.setProperty('--d', i * S + 'ms'); if (i === g.length - 1) e.className = 'last'; gl.append(e); });
          sc.append(gl);
        } });
      }
      list.push({ ms: 0, build: sc => {
        const row = el('div', 'bs-e'), en = el('button', 'main', T.n), be = el('a', 'bs-be', T.be), cl = el('button', '', T.x);
        en.type = cl.type = 'button'; en.onclick = () => enter(en); cl.onclick = close;
        be.href = LINK[n] || BEHANCE; be.target = '_blank'; be.rel = 'noopener noreferrer';
        row.append(en, be, cl); sc.append(el('p', 'bs-ey', T.e), logo(k.logo ? '380px' : null) || el('h3', 'bs-nm', nm(n)), row);
      } });
      return list;
    };

    // ---- the player ----
    let list = [], idx = 0, sc = null, dead = false, downAt = 0;
    const show = i => {
      idx = Math.max(0, Math.min(list.length - 1, i));
      sc && sc.remove(); sc = el('div', 'bs-sc'); list[idx].build(sc); o.append(sc);
      [...pr.children].forEach((b, j) => {
        b.className = ''; if (j < idx || (j === idx && !list[idx].ms)) b.className = 'done';
      });
      if (list[idx].ms && !rm) { const b = pr.children[idx]; b.style.setProperty('--dur', list[idx].ms + 'ms'); void b.offsetWidth; b.className = 'on'; }
    };
    pr.addEventListener('animationend', e => { if (e.animationName === 'bs-fill') show(idx + 1); });

    const kd = e => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') show(idx + (ar ? -1 : 1));
      else if (e.key === 'ArrowLeft') show(idx + (ar ? 1 : -1));
      else if (e.key === 'Tab') {
        const f = [...o.querySelectorAll('button,a[href]')], i = f.indexOf(D.activeElement);
        if (!f.length) return;
        if (e.shiftKey && i <= 0) { f[f.length - 1].focus(); e.preventDefault(); }
        else if (!e.shiftKey && i === f.length - 1) { f[0].focus(); e.preventDefault(); }
      }
    };
    const done = () => { dead = true; D.removeEventListener('keydown', kd); o.remove(); H.style.overflow = ''; };
    const close = () => { done(); src.focus(); };
    const enter = b => vt(b, () => { done(); set(n); });
    x.onclick = close;

    // hold anywhere to pause; a quick tap on the left or right side goes back or forward
    o.addEventListener('pointerdown', e => { if (e.target.closest('button,a')) return; o.classList.add('hold'); downAt = performance.now(); });
    const up = e => {
      if (!o.classList.contains('hold')) return; o.classList.remove('hold');
      if (e.type === 'pointerup' && performance.now() - downAt < 300) show(idx + ((e.clientX > innerWidth / 2) !== ar ? 1 : -1));
    };
    o.addEventListener('pointerup', up); o.addEventListener('pointercancel', up); o.addEventListener('pointerleave', up);
    D.addEventListener('keydown', kd);

    vt(src, () => { D.body.append(o); H.style.overflow = 'hidden'; }).then(() => ready).then(res => {
      if (dead) return; x.focus();
      list = start(res); list.forEach(() => { const b = el('i'); b.append(el('u')); pr.append(b); });
      show(0);
    });
  };

  // Chip that stays on screen while a brand is worn, so the way back is always there
  const chip = el('div', 'sk-chip'); chip.hidden = true;
  const chipT = el('span'), chipB = el('button', '', T.back); chipB.type = 'button';
  chipB.onclick = () => vt(chipB, () => set(null)); chip.append(chipT, chipB); D.body.append(chip);

  // 1. Small pills in the hero
  const box = el('div', 'sk'); box.append(el('p', '', T.l));
  const pill = (n, label, dot) => {
    const b = el('button', '', ''); b.type = 'button'; const i = el('i'); i.style.setProperty('--c', dot); b.append(i, label);
    b.onclick = () => n ? story(n, b) : vt(b, () => set(null)); ctl.push({ el: b, n }); box.append(b); b.setAttribute('aria-pressed', String(!n));
  };
  pill(null, T.o, 'var(--red)'); Object.keys(K).forEach(n => pill(n, nm(n), K[n].bg)); hc.append(box);

  // 2. A big band right under the hero: one tile per identity
  const band = el('section'); band.id = 'bb';
  band.innerHTML = '<div class="w"><div class="sh"><h2 class="d"></h2></div><p class="bbp"></p><div class="bbg"></div></div>';
  band.querySelector('h2').textContent = T.bh; band.querySelector('.bbp').textContent = T.bp;
  const grid = band.querySelector('.bbg');
  Object.keys(K).forEach(n => {
    const t = el('button', 'bt'); t.type = 'button'; t.style.cssText = `--sb:${K[n].bg};--sk:${K[n].ink};--sa:${K[n].ac}`;
    const im = Object.assign(el('img'), { src: P + pics(K[n].id).t, alt: '', loading: 'lazy', decoding: 'async' });
    im.onerror = () => im.replaceWith(el('div', 'bt-ph', K[n].d || nm(n)));
    t.append(im, el('span', 'bt-n', nm(n)), el('span', 'bt-s', T.w));
    t.onclick = () => story(n, t); ctl.push({ el: t, n }); t.setAttribute('aria-pressed', 'false'); grid.append(t);
  });
  const hs = el('a', 'bt'), isAr = D.documentElement.lang === 'ar';
  hs.href = 'hisense.html'; hs.style.cssText = '--sb:#0b1f1f;--sk:#fff;--sa:#2cc6c9';
  hs.append(Object.assign(el('img'), { src: P + 'assets/hisense/m2.webp', alt: '', loading: 'lazy' }), el('span', 'bt-n', isAr ? 'هايسنس' : 'Hisense'), el('span', 'bt-s', isAr ? 'اقرأ الحكاية' : 'Read the story'));
  grid.append(hs); grid.classList.add('four');
  hero.after(band);
})();
