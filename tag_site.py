import re, json, os
from bs4 import BeautifulSoup
from collections import defaultdict, deque
SRC='/home/claude/site/New folder'; OUT='/home/claude/out'
PAGES=['index','about','services','work','experience','guidelines','apps','manzoor','contact','experiments']
SEL='.scr,.pa,.rv,.la,.gd,.sv,.xg,.prs,.about-grid,.wl,.chips,.pfg,.st,.skills-grid,.tools-grid'
T={};I={};M={};ROOT={}
pos=lambda e:(e.sourceline,e.sourcepos)
url=lambda e:(e.get('src') if e.name=='img' else e.get('href')) or ''
plain=lambda h:BeautifulSoup(h,'html.parser').get_text(' ',strip=True)
def scan(soup):
    seen={}
    for g in soup.select(SEL):
        k=[c for c in g.children if getattr(c,'name',None)]
        if len(k)>=2:
            for c in k:seen[id(c)]=c
    return sorted(seen.values(),key=pos),[e for e in soup.find_all(['img','a']) if 'assets/' in url(e)]
def write(s,soup,ins,p,out,pre):
    st=[0]
    for ln in s.split('\n'):st.append(st[-1]+len(ln)+1)
    for e,txt in sorted(ins,key=lambda x:-(st[x[0].sourceline-1]+x[0].sourcepos)):
        o=st[e.sourceline-1]+e.sourcepos+1+len(e.name);s=s[:o]+txt+s[o:]
    tag=f'<script src="{pre}js/cms-config.js"></script>\n<script src="{pre}js/cms.js" defer></script>'
    s,c=re.subn(r'(<script[^>]*src="[^"]*js/main\.js"[^>]*>\s*</script>)',r'\1\n'+tag,s,count=1)
    if not c:s=s.replace('</body>',tag+'\n</body>',1)
    os.makedirs(os.path.dirname(out),exist_ok=True);open(out,'w',encoding='utf-8').write(s)
for p in PAGES:
    # ---- الصفحة الإنجليزي ----
    s=open(f'{SRC}/{p}.html',encoding='utf-8').read();soup=BeautifulSoup(s,'html.parser')
    ins=defaultdict(str);E={};tk={};mk={}
    n=0
    for e in soup.find_all(attrs={'data-ar':True}):
        if any(a.has_attr('data-ar') for a in e.parents):continue
        n+=1;k=f'{p}.{n}';ins[id(e)]+=f' data-k="{k}"';E[id(e)]=e;tk[id(e)]=k
        T[k]={'p':p,'en':e.decode_contents(),'ar':e['data-ar']}
    items,media=scan(soup)
    for i,e in enumerate(items,1):ins[id(e)]+=f' data-i="{p}.i{i}"';E[id(e)]=e
    for i,e in enumerate(media,1):
        k=f'{p}.m{i}';ins[id(e)]+=f' data-m="{k}"';E[id(e)]=e;mk[id(e)]=k;M[k]={'p':p,'src':url(e)}
    iset={id(e) for e in items}
    for i,e in enumerate(items,1):
        d=[e]+e.find_all(True)
        t=[tk[id(x)] for x in d if id(x) in tk];m=[mk[id(x)] for x in d if id(x) in mk]
        lab=plain(T[t[0]]['en'])[:48] if t else ''
        I[f'{p}.i{i}']={'p':p,'t':t,'m':m,'l':lab or f"{e.name}.{' '.join(e.get('class',[]))}",'top':not any(id(a) in iset for a in e.parents)}
    write(s,soup,[(E[k],v) for k,v in ins.items()],p,f'{OUT}/{p}.html','')
    txt=defaultdict(deque)
    for k,v in T.items():
        if v['p']==p:txt[v['ar'].strip()].append(k)
    ROOT[p]=(txt,[(e.name,tuple(e.get('class',[]))) for e in items],[os.path.basename(url(e)) for e in media],len(items),len(media))
    # ---- نسخة ar/ ----
    f=f'{SRC}/ar/{p}.html'
    if not os.path.exists(f):continue
    s=open(f,encoding='utf-8').read();soup=BeautifulSoup(s,'html.parser');ins=defaultdict(str);E={}
    txt={k:deque(v) for k,v in ROOT[p][0].items()};hit=0
    for e in soup.find_all(True):
        a=e.decode_contents().strip()
        if a in txt and txt[a]:ins[id(e)]+=f' data-k="{txt[a].popleft()}"';E[id(e)]=e;hit+=1
    items,media=scan(soup);ok=[]
    if [(e.name,tuple(e.get('class',[]))) for e in items]==ROOT[p][1]:
        for i,e in enumerate(items,1):ins[id(e)]+=f' data-i="{p}.i{i}"';E[id(e)]=e
        ok.append('items')
    if [os.path.basename(url(e)) for e in media]==ROOT[p][2]:
        for i,e in enumerate(media,1):ins[id(e)]+=f' data-m="{p}.m{i}"';E[id(e)]=e
        ok.append('media')
    write(s,soup,[(E[k],v) for k,v in ins.items()],p,f'{OUT}/ar/{p}.html','../')
    print(f'{p}: root texts {n}, ar texts matched {hit}, ar synced: {ok or "texts only"}')
json.dump({'T':T,'I':I,'M':M},open(f'{OUT}/js/content-map.json','w',encoding='utf-8'),ensure_ascii=False)
print('texts',len(T),'items',len(I),'media',len(M))
