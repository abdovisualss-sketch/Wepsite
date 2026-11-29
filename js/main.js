window.__app=1;
const d=document,h=d.documentElement,$=s=>[...d.querySelectorAll(s)],q=s=>d.querySelector(s);
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const lg=q('#lg'),th=q('#th'),mn=q('#mn'),nv=q('nav'),pg=q('#pg');

$('[data-ar]').forEach(e=>e.dataset.en=e.innerHTML);
$('[data-href-ar]').forEach(e=>e.dataset.hrefEn=e.getAttribute('href'));

function lang(l,keep){
  h.lang=l;h.dir=l=='ar'?'rtl':'ltr';
  $('[data-ar]').forEach(e=>e.innerHTML=l=='ar'?e.dataset.ar:e.dataset.en);
  $('[data-href-ar]').forEach(e=>e.setAttribute('href',l=='ar'?e.dataset.hrefAr:e.dataset.hrefEn));
  lg.textContent=l=='ar'?'EN':'عربي';lg.lang=l=='ar'?'en':'ar';
  lg.setAttribute('aria-label',l=='ar'?'Switch to English':'التبديل إلى العربية');
  mn.setAttribute('aria-label',l=='ar'?'القائمة':'Menu');
  const bt=d.body.dataset;d.title=bt.ptEn?(l=='ar'?bt.ptAr+' — عبدالله محمد':bt.ptEn+' — Abdallah Mohamed'):(l=='ar'?'عبدالله محمد — مصمم جرافيك':'Abdallah Mohamed — Graphic Designer');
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

lg.addEventListener('click',()=>lang(h.lang=='ar'?'en':'ar',true));
th.addEventListener('click',()=>theme(h.dataset.theme=='dark'?'light':'dark'));
mn.addEventListener('click',()=>menu(!nv.classList.contains('open')));
$('#menu a').forEach(a=>a.addEventListener('click',()=>menu(false)));

theme(get('t')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));
lang(get('l')||(/^ar/i.test(navigator.language||'')?'ar':'en'));

if('IntersectionObserver' in window){
  const io=new IntersectionObserver(a=>a.forEach(x=>x.isIntersecting&&(x.target.classList.add('in'),io.unobserve(x.target))),{threshold:.12});
  $('.r').forEach(e=>io.observe(e));
}else $('.r').forEach(e=>e.classList.add('in'));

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
