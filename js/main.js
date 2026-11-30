window.__app=1;
const d=document,h=d.documentElement,$=s=>[...d.querySelectorAll(s)],q=s=>d.querySelector(s);
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const lg=q('#lg'),th=q('#th'),mn=q('#mn'),nv=q('nav'),pg=q('#pg');
const PL=h.dataset.pl,ALT=h.dataset.alt;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

if(!PL){
  $('[data-ar]').forEach(e=>e.dataset.en=e.innerHTML);
  $('[data-href-ar]').forEach(e=>e.dataset.hrefEn=e.getAttribute('href'));
}

function lang(l,keep){
  if(!PL){
    h.lang=l;h.dir=l=='ar'?'rtl':'ltr';
    $('[data-ar]').forEach(e=>e.innerHTML=l=='ar'?e.dataset.ar:e.dataset.en);
    $('[data-href-ar]').forEach(e=>e.setAttribute('href',l=='ar'?e.dataset.hrefAr:e.dataset.hrefEn));
    const bt=d.body.dataset;d.title=bt.ptEn?(l=='ar'?bt.ptAr+' — عبدالله محمد':bt.ptEn+' — Abdallah Mohamed'):(l=='ar'?'عبدالله محمد — مصمم هوية بصرية':'Abdallah Mohamed — Brand Identity Designer');
  }
  lg.textContent=l=='ar'?'EN':'عربي';lg.lang=l=='ar'?'en':'ar';
  lg.setAttribute('aria-label',l=='ar'?'Switch to English':'التبديل إلى العربية');
  mn.setAttribute('aria-label',l=='ar'?'القائمة':'Menu');
  if(keep)put('l',l);
}
function theme(t){
  h.dataset.theme=t;
  th.setAttribute('aria-pressed',t=='dark');
  th.setAttribute('aria-label',t=='dark'?'Switch to light mode':'Switch to dark mode');
  put('t',t);
}
function menu(open){
  nv.classList.toggle('open',open);
  mn.setAttribute('aria-expanded',open);
  mn.textContent=open?'✕':'☰';
}

lg.addEventListener('click',()=>{
  if(PL&&ALT){put('l',PL=='ar'?'en':'ar');location.href=ALT+location.hash}
  else lang(h.lang=='ar'?'en':'ar',true);
});
th.addEventListener('click',()=>{
  const t=h.dataset.theme=='dark'?'light':'dark';
  if(d.startViewTransition&&!calm){
    h.classList.add('vt-th');
    d.startViewTransition(()=>theme(t)).finished.catch(()=>{}).then(()=>h.classList.remove('vt-th'));
  }else theme(t);
});
mn.addEventListener('click',()=>menu(!nv.classList.contains('open')));
$('#menu a').forEach(a=>a.addEventListener('click',()=>menu(false)));

theme(get('t')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));
lang(PL||get('l')||(/^ar/i.test(navigator.language||'')?'ar':'en'));

/* ---- Motion: things arrive as you scroll, one after another ---- */
try{
  /* repeated items (tiles, screenshots, chips...) reveal one by one instead of the whole grid at once */
  $('.scr,.pa,.rv,.la,.gd,.sv,.xg,.prs,.about-grid,.wl,.chips,.pfg,.st,.skills-grid,.tools-grid').forEach(g=>{
    const k=[...g.children];
    if(k.length<2)return;
    g.classList.remove('r');
    k.forEach(x=>x.classList.add('r'));
  });
  if('IntersectionObserver' in window){
    /* whatever enters in the same moment is staggered in reading order (max 6 steps, 70ms each) */
    const io=new IntersectionObserver(es=>{
      let n=0;
      es.forEach(x=>{
        if(!x.isIntersecting)return;
        x.target.style.setProperty('--rd',Math.min(n++,6)*70+'ms');
        x.target.classList.add('in');
        io.unobserve(x.target);
      });
    },{threshold:.12});
    $('.r').forEach(e=>io.observe(e));
  }else $('.r').forEach(e=>e.classList.add('in'));
  /* once an item has arrived, give its transitions back to its own hover rules */
  d.addEventListener('transitionend',e=>{
    const t=e.target;
    if(e.propertyName=='translate'&&t.classList.contains('r')&&t.classList.contains('in')){
      t.classList.remove('r','in');t.style.removeProperty('--rd');
    }
  });
}catch(err){$('.r').forEach(e=>e.classList.add('in'))}

/* ---- Motion: stat numbers count up once ---- */
if(!calm&&'IntersectionObserver' in window)try{
  const co=new IntersectionObserver(es=>es.forEach(x=>{
    if(!x.isIntersecting)return;
    const el=x.target;co.unobserve(el);
    const m=el._m,t0=performance.now()+(el.closest('.hero')?850:0),D=1400;
    el.style.minWidth=el.offsetWidth+'px';
    const tick=t=>{
      const p=Math.min(1,Math.max(0,(t-t0)/D)),e=1-Math.pow(1-p,3);
      el.textContent=m[1]+Math.round(+m[2]*e)+m[3];
      if(p<1)requestAnimationFrame(tick);else{el.textContent=el._t;el.style.minWidth=''}
    };
    requestAnimationFrame(tick);
  }),{threshold:.6});
  $('.pfg .d,.exp .d,.st .d').forEach(el=>{
    if(el.dataset.ar)return;
    const m=el.textContent.trim().match(/^(\D*?)(\d+)([^\d/]*)$/);
    if(!m||+m[2]<2)return;
    el._m=m;el._t=el.textContent;co.observe(el);
  });
}catch(err){}

addEventListener('scroll',()=>{pg.style.width=scrollY/Math.max(1,h.scrollHeight-innerHeight)*100+'%'},{passive:true});

/* ---- Work: category bar highlight ---- */
const wnA=$('.wn a'),cats=$('.cat');
let curCat='';
function spy(){
  let c='';
  cats.forEach(e=>{const r=e.getBoundingClientRect();if(r.top<=170&&r.bottom>170)c=e.id});
  if(c===curCat)return;curCat=c;
  wnA.forEach(a=>{const on=a.getAttribute('href')=='#'+c;on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on)a.scrollIntoView({inline:'center',block:'nearest'})});
}
if(cats.length){addEventListener('scroll',()=>requestAnimationFrame(spy),{passive:true});spy()}

/* ---- Work: full-size viewer ---- */
const lb=q('#lb');
if(lb&&lb.showModal){
  const im=q('#lb img'),cb=q('#lb figcaption b'),cs=q('#lb figcaption span'),cn=q('#lb .n');
  let list=[],i=0,sx=0;
  const show=n=>{
    i=(n+list.length)%list.length;
    const a=list[i],f=a.closest('figure'),b=f&&f.querySelector('figcaption b'),s=f&&f.querySelector('figcaption span');
    im.classList.remove('on');im.onload=()=>im.classList.add('on');
    im.src=a.href;im.alt=a.querySelector('img').alt;
    cb.textContent=b?b.textContent:'';cs.textContent=s?s.textContent:'';
    cn.textContent=(i+1)+' / '+list.length;
    [1,-1].forEach(d=>{const x=list[(i+d+list.length)%list.length];if(x)new Image().src=x.href});
  };
  const step=d=>show(i+d);
  d.addEventListener('click',e=>{
    const a=e.target.closest('a[data-lb]');if(!a)return;
    e.preventDefault();
    list=[...a.closest('.cat').querySelectorAll('a[data-lb]')];
    h.classList.add('lbo');lb.showModal();show(list.indexOf(a));
  });
  q('#lb .lbc').addEventListener('click',()=>lb.close());
  q('#lb .lbp').addEventListener('click',()=>step(-1));
  q('#lb .lbn').addEventListener('click',()=>step(1));
  lb.addEventListener('click',e=>{if(e.target===lb)lb.close()});
  lb.addEventListener('close',()=>h.classList.remove('lbo'));
  lb.addEventListener('keydown',e=>{
    const rtl=h.dir=='rtl';
    if(e.key=='ArrowRight'){e.preventDefault();step(rtl?-1:1)}
    if(e.key=='ArrowLeft'){e.preventDefault();step(rtl?1:-1)}
  });
  lb.addEventListener('touchstart',e=>{sx=e.changedTouches[0].clientX},{passive:true});
  lb.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)step((dx<0)!==(h.dir=='rtl')?1:-1)},{passive:true});
}

if(matchMedia('(prefers-reduced-motion:reduce)').matches)$('video').forEach(v=>{v.removeAttribute('autoplay');v.pause()});
