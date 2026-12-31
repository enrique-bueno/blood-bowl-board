import json,re,sys,runpy
P='/home/claude/panel/build/';J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
h=open('/home/claude/panel/A.html').read()   # fonts, cleaned sprite sheet and boxes come from the prototype build
fonts=''.join(re.findall(r'@font-face\{[^}]*\}',h));png=re.search(r'\.sp\{background-image:url\((data:image/png;base64,[^)]*)\)',h).group(1);BX=json.JSONDecoder().raw_decode(h[h.index('BX=')+3:])[0]
acss=open(P+'app.css').read();acss=re.sub(r'\n(html,body|body)\{[^\n]*','',acss).replace(':root{',':host{').replace('#app{','#app{font:600 16px/1.2 Read,system-ui,sans-serif;color:var(--ink);font-feature-settings:"tnum";').replace('100dvh','100%')
acss='\n'.join(l for l in acss.split('\n') if not l.startswith('.B '))
css=acss+open('rooms.css').read()+open('season.css').read()+open('pcrooms.css').read()
js=open('rooms.js').read().replace('/*EM*/',J(json.load(open(P+'emblems.json')))).replace('/*GEAR*/',J(json.load(open('/home/claude/panel/gear/gear.json')))).replace('/*AN*/',J({int(k):[v['n'],v['e'],v['t']] for k,v in json.load(open(P+'anchors.json')).items()}))
rooms="const Rooms=(()=>{\nconst host=document.createElement('div');host.id='rooms';host.hidden=true;document.body.append(host);const root=host.attachShadow({mode:'open'});root.innerHTML='<style>'+"+J(css).replace('</','<\\/')+"+'.sp{background-image:url('+SHEET+')}</style><div id=\"app\" role=\"main\"></div>';const SRC=SHEET,BX="+J(BX)+";\n"+js+"\n"+open('views.js').read()+open('duov.js').read()+"\n"+open('pcart.js').read()+"""
"""+open('season.js').read()+"\n"+open('netv.js').read()+"""
IMG.onload=()=>{BD.render();if(!host.hidden)render()};IMG.src=SRC;document.fonts?.ready.then(()=>{if(!host.hidden)render()});
setTimeout(startNet,0);
return{net:netN,open,close,isOpen:()=>!host.hidden,onTitle:()=>!host.hidden&&scr==='title',sync(){if(!host.hidden){if(T&&!BD.team(T.id))goto('teams');else{if(T&&BD.team(T.id)!==T)use(BD.team(T.id));render()}}},flag:(t,c)=>t.pl?flT(t,c):flagI(as({...ex(t.r)},()=>flag()),c),bench,cols:benchCols,paintBench,pc:{stad,pitchPx,dugH,dugC,cardH,rosH,wx:n=>wxI(n),ok:()=>IMG.complete&&IMG.naturalWidth?1:0,fig:figU,figV,teamV,TLV},
 look:(t,p,sp)=>IMG.complete&&IMG.naturalWidth?as(t,()=>{if(plain(p))return null;const i=sp??spO(p),L=lk(i,p);L.u||(L.u=L.c.toDataURL());const[,,w,h]=BX[i];return{u:L.u,w:L.w,h:L.h,pad:L.pad,w0:w,h0:h}}):null}})();"""
b=open('fx.js').read()+'\n'+open('board.js').read().replace('/*RULES3*/',open('rules3.js').read()).replace('/*NET*/',open('net.js').read()+'\n'+open('link.js').read());b=b.replace('const BD={',open('duo.js').read()+'\n'+open('pc.js').read()+'\nconst BD={',1);b=b.replace('/*ROOMS*/','const SHEET="'+png+'";\n'+rooms)
b=b.replace('const BD={',open('words.js').read()+'\nconst BD={',1)
head='<title>Blood Bowl board</title>\n<link rel="artifact-thumbnail" href="thumb.png">\n<meta name="claude:search" content="A pixel-art Blood Bowl game for two coaches on one screen. Draft a League or Custom team from 32 rosters in a changing room, dress it in kits, hats and a flag, then play full matches with animated dice, sound, dugouts, MVP and level-ups. Quick match with ready-made teams, friendlies, a local season with a table and cup final, extra time and penalties, picture help.">\n<meta name="claude:viewport-fit-sides" content="cover">\n'
def scope(o):
 # one test for the PC layout: wide() in board.js sets html.desk. The old width tests become that class, with the same weight in the cascade
 for t,p in(('@media (min-width:900px) and (min-height:500px){',':where(html.desk) '),('@media (max-width:899px),(max-height:499px){',':where(html:not(.desk)) '),('@media not all and (min-width:900px) and (min-height:500px){',':where(html:not(.desk)) '),('@half{',':where(html.desk.half) '),('@full{',':where(html.desk:not(.half)) ')):
  while t in o:
   i=o.index(t);j=k=i+len(t);d=1
   while d:d+={'{':1,'}':-1}.get(o[k],0);k+=1
   body=o[j:k-1];r=[];a=0
   while a<len(body):
    b=body.find('{',a)
    if b<0:break
    e=body.index('}',b);sel=re.sub(r'/\*.*?\*/','',body[a:b]).strip();S=[];q=0;c=''
    for ch in sel:
     q+=(ch=='(')-(ch==')')
     if ch==','and q==0:S.append(c);c=''
     else:c+=ch
    S.append(c);r.append(','.join(p+x.strip() for x in S)+body[b:e+1]);a=e+1
   o=o[:i]+''.join(r)+o[k:]
 return o
out=head+'<style>'+fonts+open('board2.css').read()+open('pc.css').read()+open('pc2.css').read()+'</style>'+open('body2.html').read()+'<script>'+b+'</script>\n';out=out.replace('</style>',open('words.css').read()+'</style>',1);out=scope(out)
open('/home/claude/blood-bowl-board.html','w').write(out);open('/tmp/claude-0/s/067581515746/scratchpad/all.js','w').write(b);print(len(out))
