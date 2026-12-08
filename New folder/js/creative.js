(() => {
  const D = document, H = D.documentElement, ar = H.lang === 'ar';
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = D.querySelector('.hero'), h = D.querySelector('.hero h1');

  /* 1. Hero: letters lift toward the cursor (English); a red light follows it (Arabic, so letters stay joined) */
  if (hero && h && !rm) {
    if (ar) {
      hero.addEventListener('pointermove', e => {
        const r = h.getBoundingClientRect();
        h.style.setProperty('--mx', e.clientX - r.left + 'px');
        h.style.setProperty('--my', e.clientY - r.top + 'px');
      });
    } else {
      const t = h.textContent.trim(), L = [];
      h.setAttribute('aria-label', t); h.textContent = '';
      t.split(' ').forEach((w, i, a) => {
        const s = D.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.style.whiteSpace = 'nowrap';
        [...w].forEach(c => { const l = D.createElement('span'); l.className = 'hl'; l.textContent = c; s.append(l); L.push(l); });
        h.append(s); if (i < a.length - 1) h.append(' ');
      });
      let raf = 0;
      hero.addEventListener('pointermove', e => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => L.forEach(l => {
          const r = l.getBoundingClientRect(), cx = r.left + r.width / 2;
          const k = Math.max(0, 1 - Math.hypot(e.clientX - cx, e.clientY - r.top - r.height / 2) / 170);
          l.style.transform = `translateY(${-k * 18}px) rotate(${k * (e.clientX < cx ? -7 : 7)}deg)`;
          l.classList.toggle('on', k > .35);
        }));
      });
      hero.addEventListener('pointerleave', () => L.forEach(l => { l.style.transform = ''; l.classList.remove('on'); }));
    }
  }

  /* 2. Sections take the strongest color of the project in view */
  const tintOf = img => {
    try {
      const c = D.createElement('canvas'); c.width = c.height = 8;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, 8, 8);
      const p = x.getImageData(0, 0, 8, 8).data; let best = null, m = -1;
      for (let k = 0; k < p.length; k += 4) {
        const s = Math.max(p[k], p[k + 1], p[k + 2]) - Math.min(p[k], p[k + 1], p[k + 2]);
        if (s > m) { m = s; best = `rgb(${p[k]},${p[k + 1]},${p[k + 2]})`; }
      }
      return best;
    } catch (e) { return null; }
  };
  ['featured', 'guidelines'].forEach(id => {
    const s = D.getElementById(id); if (!s) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const i = e.target.querySelector('img'); if (!i) return;
      const go = () => { const c = tintOf(i); if (c) s.style.setProperty('--tint', c); };
      i.complete && i.naturalWidth ? go() : i.addEventListener('load', go, { once: true });
    }), { rootMargin: '-45% 0px -45% 0px' });
    s.querySelectorAll('figure').forEach(f => io.observe(f));
  });

  /* 3. Lettering playground: type a name, see it in five styles */
  const x = D.getElementById('explore'); if (!x) return;
  const T = ar
    ? { h: 'اكتب اسمك', p: 'شوف اسمك أو اسم البراند بخمس أنماط خط.', l: 'اسمك أو اسم البراند', d: 'عبدالله', c: 'عايز اللوجو بتاعك بجد؟ كلمني', m: 'أهلاً عبدالله، شفت الـ portfolio وعايز أعمل لوجو لـ ', s: ['كوفي', 'رقعة', 'نسخ', 'عريض', 'سيريف'] }
    : { h: 'Type your name', p: 'See your name or brand in five lettering styles.', l: 'Your name or brand', d: 'Abdallah', c: 'Want it as a real logo? Message me', m: "Hi Abdallah, I saw your portfolio and I'd like a logo for ", s: ['Kufi', 'Ruqaa', 'Naskh', 'Bold', 'Serif'] };
  const F = ["'Reem Kufi'", "'Aref Ruqaa'", "'Amiri'", "'Lalezar'", "'DM Serif Display'"];
  const lk = D.createElement('link'); lk.rel = 'stylesheet';
  lk.href = 'https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@600&family=Aref+Ruqaa:wght@700&family=Amiri:wght@700&family=Lalezar&family=DM+Serif+Display&display=swap';
  D.head.append(lk);
  const sec = D.createElement('section'); sec.id = 'pg';
  sec.innerHTML = '<div class="w"><div class="sh"><h2 class="d"></h2></div><p class="pgp"></p><div class="pgi"><input type="text" maxlength="24" autocomplete="off"><a class="btn"></a></div><div class="pgg"></div></div>';
  sec.querySelector('h2').textContent = T.h; sec.querySelector('.pgp').textContent = T.p;
  const inp = sec.querySelector('input'), cta = sec.querySelector('a'), g = sec.querySelector('.pgg');
  inp.value = T.d; inp.setAttribute('aria-label', T.l); cta.textContent = T.c;
  const cards = F.map((f, i) => {
    const c = D.createElement('div'); c.className = 'pgc';
    const b = D.createElement('b'); b.style.setProperty('--f', f); b.style.fontWeight = i === 4 ? 400 : 700; b.dir = 'auto';
    const sm = D.createElement('small'); sm.textContent = T.s[i];
    c.append(b, sm); g.append(c); return b;
  });
  const upd = () => {
    const v = inp.value.trim() || T.d;
    cards.forEach(b => b.textContent = v);
    cta.href = 'https://wa.me/201024720951?text=' + encodeURIComponent(T.m + v);
  };
  inp.addEventListener('input', upd); upd();
  x.before(sec);
})();
