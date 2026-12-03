/* brief.js — "Brief me": a live brief builder for the contact page. No dependencies; pairs with css/brief.css.
   Builds the form inside #bf-app, writes a clean written brief as you type, and hands it to email, WhatsApp or the clipboard.
   Language follows <html lang>. Nothing is stored or sent anywhere by this script. */
(function () {
  var app = document.getElementById('bf-app');
  if (!app) return;
  var h = document.documentElement, MAIL = 'contact@abdovisuals.com', WA = '201024720951';
  var NEEDS = ['brand', 'logo', 'guide', 'edu', 'info', 'other'], WHEN = ['asap', 'month', 'quarter', 'flex'];

  var T = {
    en: {
      need: 'What do you need?', hintN: 'Pick one or more', name: 'Your name', org: 'Company or project name',
      about: 'The project, in a few lines', aboutPh: 'What is it, who is it for, and what should it achieve?',
      when: 'When do you need it?', budget: 'Budget (optional)', budgetPh: 'A range, or “let’s talk”',
      needs: { brand: 'Brand identity', logo: 'Logo', guide: 'Brand guidelines', edu: 'Educational design and book layout', info: 'Infographic and motion', other: 'Something else' },
      whens: { asap: 'As soon as possible', month: 'Within a month', quarter: 'In 2–3 months', flex: 'Flexible' },
      r: { name: 'Name', org: 'Company or project', need: 'Needs', when: 'Timeline', budget: 'Budget', about: 'About the project' },
      title: 'Brief', to: 'To Abdallah Mohamed', group: 'Live preview of your brief',
      email: 'Send by email', wa: 'Send on WhatsApp', copy: 'Copy brief', copied: 'Copied',
      wait: 'Pick at least one service and add a line about the project to send it.',
      ready: 'Ready. Email opens your mail app; if nothing opens, copy the brief and paste it anywhere.',
      fail: 'Could not copy. Select the text in the preview and copy it by hand.',
      hi: 'Hello Abdallah,', intro: 'I’d like to talk about a project.', sig: 'Sent from abdovisuals.com', subj: 'Project brief: ', sep: ', ', loc: 'en-GB'
    },
    ar: {
      need: 'محتاج إيه؟', hintN: 'اختار واحد أو أكتر', name: 'اسمك', org: 'اسم الشركة أو المشروع',
      about: 'المشروع في كام سطر', aboutPh: 'إيه هو، لمين، وعايز يحقق إيه؟',
      when: 'محتاجه إمتى؟', budget: 'الميزانية (اختياري)', budgetPh: 'نطاق تقريبي، أو «نتكلم»',
      needs: { brand: 'Brand Identity', logo: 'Logo', guide: 'Brand Guideline', edu: 'Educational Design و Book Layout', info: 'Infographics و Motion', other: 'حاجة تانية' },
      whens: { asap: 'في أسرع وقت', month: 'خلال شهر', quarter: 'خلال شهرين أو تلاتة', flex: 'مرن' },
      r: { name: 'الاسم', org: 'الشركة أو المشروع', need: 'المطلوب', when: 'الميعاد', budget: 'الميزانية', about: 'عن المشروع' },
      title: 'Brief', to: 'إلى عبدالله محمد', group: 'معاينة حيّة للـ Brief',
      email: 'ابعت بالـ Email', wa: 'ابعت على WhatsApp', copy: 'انسخ الـ Brief', copied: 'اتنسخ',
      wait: 'اختار خدمة واحدة على الأقل واكتب سطر عن المشروع عشان تقدر تبعته.',
      ready: 'جاهز. الـ Email بيفتح تطبيق البريد عندك؛ ولو ما فتحش انسخ الـ Brief والصقه في أي مكان.',
      fail: 'ما قدرتش أنسخ. حدّد النص في المعاينة وانسخه بإيدك.',
      hi: 'أهلًا عبدالله،', intro: 'حابب أتكلم معاك عن مشروع.', sig: 'مبعوت من abdovisuals.com', subj: 'Brief مشروع: ', sep: '، ', loc: 'ar-EG-u-nu-latn'
    }
  };
  var L = function () { return h.lang === 'ar' ? 'ar' : 'en'; }, t = function () { return T[L()]; };

  function el(tag, props, kids) {
    var e = document.createElement(tag), k;
    for (k in props || {}) e.setAttribute(k, props[k]);
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  var binds = [];                       // [element, attribute|null, fn(strings)] re-applied when the language changes
  function bind(e, fn, attr) { binds.push([e, attr || null, fn]); return e; }
  function paint() {
    var s = t();
    binds.forEach(function (b) { var v = b[2](s); if (b[1]) b[0].setAttribute(b[1], v); else b[0].textContent = v; });
  }

  /* ---- the form ---- */
  var S = { needs: [], name: '', org: '', about: '', when: '', budget: '' };
  function chips(group, keys, type, label) {
    var box = el('div', { 'class': 'bf-ch' });
    keys.forEach(function (k) {
      var i = el('input', { type: type, name: group, value: k });
      box.appendChild(el('label', { 'class': 'bf-c' }, [i, bind(el('span'), function (s) { return s[label][k]; })]));
    });
    return box;
  }
  function field(id, tag, label, ph, max) {
    var i = el(tag, { id: id, maxlength: max });
    if (tag === 'input') i.type = 'text';
    if (id === 'bf-name') i.setAttribute('autocomplete', 'name');
    if (id === 'bf-org') i.setAttribute('autocomplete', 'organization');
    var l = bind(el('label', { 'class': 'bf-l', 'for': id }), function (s) { return s[label]; });
    if (ph) bind(i, function (s) { return s[ph]; }, 'placeholder');
    return { wrap: el('div', { 'class': 'bf-g' }, [l, i]), input: i };
  }

  var fN = el('fieldset', {}, [
    el('legend', {}, [bind(el('span'), function (s) { return s.need; }), bind(el('small'), function (s) { return s.hintN; })]),
    chips('need', NEEDS, 'checkbox', 'needs')
  ]);
  var fName = field('bf-name', 'input', 'name', '', 80), fOrg = field('bf-org', 'input', 'org', '', 80);
  var fAbout = field('bf-about', 'textarea', 'about', 'aboutPh', 1000);
  var fW = el('fieldset', {}, [
    el('legend', {}, [bind(el('span'), function (s) { return s.when; })]),
    chips('when', WHEN, 'radio', 'whens')
  ]);
  var fBud = field('bf-bud', 'input', 'budget', 'budgetPh', 60);

  var form = el('div', { 'class': 'bf-f' }, [fN, el('div', { 'class': 'bf-2' }, [fName.wrap, fOrg.wrap]), fAbout.wrap, fW, fBud.wrap]);

  /* ---- the live brief (preview) ---- */
  var dd = {}, rows = el('dl', { 'class': 'bf-rows' });
  ['name', 'org', 'need', 'when', 'budget'].forEach(function (k) {
    dd[k] = el('dd', { dir: 'auto' });
    rows.appendChild(el('div', {}, [bind(el('dt'), function (s) { return s.r[k]; }), dd[k]]));
  });
  var dAb = el('p', { 'class': 'bf-ab', dir: 'auto' }), dDate = el('span', { 'class': 'bf-dt' });
  var prev = el('div', { 'class': 'bf-p', role: 'group' }, [
    el('div', { 'class': 'bf-ph' }, [bind(el('span', { 'class': 'd' }), function (s) { return s.title; }), dDate]),
    bind(el('p', { 'class': 'bf-to' }), function (s) { return s.to + ' · ' + MAIL; }),
    rows,
    bind(el('p', { 'class': 'bf-al' }), function (s) { return s.r.about; }), dAb
  ]);
  bind(prev, function (s) { return s.group; }, 'aria-label');

  /* ---- actions ---- */
  var em = el('a', { 'class': 'btn', href: '#' }), cp = el('button', { 'class': 'btn o', type: 'button' });
  var wa = el('a', { 'class': 'btn o', href: '#', target: '_blank', rel: 'noopener noreferrer' });
  wa.innerHTML = '<svg class="ic" aria-hidden="true" focusable="false"><use href="#i-wa"/></svg><span></span>';
  bind(em, function (s) { return s.email; }); bind(cp, function (s) { return s.copy; });
  bind(wa.lastChild, function (s) { return s.wa; });
  var st = el('p', { 'class': 'bf-st', role: 'status' });
  var act = el('div', { 'class': 'bf-a' }, [el('div', { 'class': 'bf-b' }, [em, wa, cp]), st]);

  app.textContent = '';
  [el('div', { 'class': 'bf-fa' }, [form]), el('div', { 'class': 'bf-pa' }, [prev]), el('div', { 'class': 'bf-aa' }, [act])].forEach(function (n) { app.appendChild(n); });

  /* ---- the message ---- */
  function need() { var s = t(); return S.needs.map(function (k) { return s.needs[k]; }).join(s.sep); }
  function rowsOut() {
    var s = t(), o = [];
    if (S.name) o.push([s.r.name, S.name]);
    if (S.org) o.push([s.r.org, S.org]);
    if (S.needs.length) o.push([s.r.need, need()]);
    if (S.when) o.push([s.r.when, s.whens[S.when]]);
    if (S.budget) o.push([s.r.budget, S.budget]);
    return o;
  }
  function message() {
    var s = t(), o = [s.hi, '', s.intro, ''];
    rowsOut().forEach(function (r) { o.push(r[0] + ': ' + r[1]); });
    if (S.about) o.push('', s.r.about + ':', S.about);
    o.push('', s.sig);
    return o.join('\n');
  }
  var ready = function () { return S.needs.length > 0 && S.about.length > 0; }, was = null, hold = 0;

  function render() {
    var s = t(), ok = ready(), m = message(), e = '—';
    dd.name.textContent = S.name || e; dd.org.textContent = S.org || e;
    dd.need.textContent = S.needs.length ? need() : e;
    dd.when.textContent = S.when ? s.whens[S.when] : e; dd.budget.textContent = S.budget || e;
    dAb.textContent = S.about || e;
    ['name', 'org', 'need', 'when', 'budget'].forEach(function (k) { dd[k].className = dd[k].textContent === e ? 'bf-e' : ''; });
    dAb.className = 'bf-ab' + (S.about ? '' : ' bf-e');
    try { dDate.textContent = new Date().toLocaleDateString(s.loc, { day: '2-digit', month: 'short', year: 'numeric' }); } catch (x) {}
    var subj = s.subj + (S.needs.length ? need() : '') + (S.org ? ' — ' + S.org : S.name ? ' — ' + S.name : '');
    em.href = ok ? 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(m.replace(/\n/g, '\r\n')) : '#';
    wa.href = ok ? 'https://wa.me/' + WA + '?text=' + encodeURIComponent(m) : '#';
    [em, wa, cp].forEach(function (b) { if (ok) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true'); });
    if (ok !== was && !hold) { st.textContent = ok ? s.ready : s.wait; was = ok; }
  }
  function read() {
    S.needs = [].map.call(form.querySelectorAll('input[name=need]:checked'), function (i) { return i.value; });
    var w = form.querySelector('input[name=when]:checked'); S.when = w ? w.value : '';
    S.name = fName.input.value.trim(); S.org = fOrg.input.value.trim();
    S.about = fAbout.input.value.trim(); S.budget = fBud.input.value.trim();
    render();
  }
  form.addEventListener('input', read); form.addEventListener('change', read);

  [em, wa, cp].forEach(function (b) {
    b.addEventListener('click', function (e) {
      if (b.getAttribute('aria-disabled') !== 'true') return;
      e.preventDefault(); st.textContent = t().wait;
    });
  });
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = el('textarea', { 'aria-hidden': 'true', tabindex: '-1', readonly: '' });
      ta.value = text; ta.style.cssText = 'position:fixed;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false; try { ok = document.execCommand('copy'); } catch (x) {}
      ta.parentNode.removeChild(ta); ok ? res() : rej();
    });
  }
  cp.addEventListener('click', function () {
    if (cp.getAttribute('aria-disabled') === 'true') return;
    clearTimeout(hold); var s = t();
    copy(message()).then(function () { cp.textContent = s.copied; st.textContent = s.copied; }, function () { st.textContent = s.fail; });
    hold = setTimeout(function () { hold = 0; paint(); was = null; render(); }, 2200);
  });

  new MutationObserver(function () { paint(); render(); }).observe(h, { attributes: true, attributeFilter: ['lang'] });
  paint(); read();
})();
