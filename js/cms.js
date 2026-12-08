/* يقرا التعديلات من Supabase ويطبقها فوق الصفحة. لو فشل أي حاجة، الموقع بيفضل زي ما هو. */
(async()=>{
  const C=window.CMS;
  if(!C||!C.url||C.url.includes('YOUR-'))return;
  try{
    const r=await fetch(C.url+'/rest/v1/site_content?select=key,lang,value&limit=5000',{headers:{apikey:C.key,Authorization:'Bearer '+C.key}});
    if(!r.ok)return;
    const rows=await r.json(),h=document.documentElement,q=(a,k)=>document.querySelectorAll('['+a+'="'+k+'"]'),last={};
    rows.filter(x=>x.key.startsWith('cl.')&&!x.key.includes(':')).sort((a,b)=>a.key<b.key?-1:1).forEach(x=>{
      try{
        const of=JSON.parse(x.value).of,o=q('data-i',of)[0];if(!o)return;
        const c=o.cloneNode(true);
        [c,...c.querySelectorAll('[data-k],[data-m],[data-i]')].forEach(e=>['k','m','i'].forEach(a=>{if(e.dataset[a])e.dataset[a]=x.key+':'+e.dataset[a]}));
        c.dataset.i=x.key;c.classList.add('in');c.querySelectorAll('.r').forEach(e=>e.classList.add('in'));
        (last[of]||o).after(c);last[of]=c;
      }catch(e){}
    });
    rows.forEach(({key,lang,value})=>{
      q('data-k',key).forEach(el=>{
        if(lang==='en'){el.dataset.en=value;if(h.lang==='en')el.innerHTML=value}
        else{el.dataset.ar=value;if(h.lang==='ar')el.innerHTML=value}
      });
      if(lang!=='en')return;
      q('data-m',key).forEach(el=>{if(el.tagName==='IMG'){el.src=value;el.removeAttribute('srcset')}else el.setAttribute('href',value)});
      if(value==='hide')q('data-i',key).forEach(el=>el.style.setProperty('display','none','important'));
    });
  }catch(e){}
})();
