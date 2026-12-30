"""Two coaches in two browsers play over the real Firebase emulators. Reloads, lost line, a closed device; both boards must agree."""
import json,os,sys,re,time,random,threading,http.server,functools,urllib.request
from playwright.sync_api import sync_playwright as P
HERE=os.path.dirname(os.path.abspath(__file__));SH=HERE+'/shots';os.makedirs(SH,exist_ok=True)
class Q_(http.server.SimpleHTTPRequestHandler):
 def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',5055),functools.partial(Q_,directory=HERE+'/site'));threading.Thread(target=srv.serve_forever,daemon=True).start()
FS='http://127.0.0.1:8080/v1/projects/demo-bb/databases/(default)/documents/'
def seed(path,f):
 r=urllib.request.Request(FS+path,method='PATCH',headers={'Authorization':'Bearer owner','Content-Type':'application/json'},data=json.dumps({'fields':f}).encode());urllib.request.urlopen(r).read()
def fsget(path):
 return json.loads(urllib.request.urlopen(urllib.request.Request(FS+path,headers={'Authorization':'Bearer owner'})).read())
# builds a team object from rosters
import json,re
s=open(HERE+'/../src/board.html').read()
i=s.index(' ROS=')+5;ROS=json.JSONDecoder().raw_decode(s[i:])[0]
def team(r,id,picks,**kw):
 pl=[];n=0
 for pos,k in picks:
  for _ in range(k):
   n+=1;pl.append({'i':f'{id}{n}','n':f'{pos[:8]} {n}','no':n,'pos':pos,'sk':[],'hk':[],'up':{},'dn':{},'spp':0,'adv':0,'val':0,'ni':0,'mng':0,'out':0,'jm':0,'sp':None,'st':{}})
 t={'id':id,'n':kw.get('n',r+' XI'),'r':r,'g':100,'rr':kw.get('rr',3),'co':1,'ch':1,'ap':ROS[r]['apo'],'fa':2,'ph':'ready','w':0,'d':0,'l':0,'u':1,'pl':pl,'hist':[]};return t
def auto(r,id,**kw):
 left=13;pk=[]
 for p in ROS[r]['pos'][1:]:
  k=min(p['max'],2,left-4);
  if k>0:pk.append((p['n'],k));left-=k
 pk.append((ROS[r]['pos'][0]['n'],max(1,left)));return team(r,id,pk,**kw)

class D:
 def __init__(s,b,u,team):
  s.c=b.new_context(viewport={'width':412,'height':840});s.g=s.c.new_page();s.u=u;s.errs=[];s.miss=[];s.g.on('response',lambda r:s.miss.append(r.url) if r.status==404 else 0);s.g.on('pageerror',lambda e:s.errs.append(str(e)[:300]));s.g.on('console',lambda m:m.type in('error','warning') and s.errs.append(m.text[:300]))
  s.url='http://127.0.0.1:5055/index.html';s.g.goto(s.url);s.g.evaluate("t=>{localStorage.setItem('bb-teams',JSON.stringify([t]));localStorage.setItem('bb-spd','4');localStorage.setItem('bb-snd','{\"v\":0}')}",team);s.team=team
  s.g.wait_for_selector('#gin:not([hidden])');s.g.evaluate("([m,n])=>window.__signIn(m,n).then(()=>1)",[u+'@x.com',u.title()])
 def ready(s):s.g.wait_for_selector('#gate',state='detached',timeout=20000);s.g.wait_for_timeout(700)
 def open(s):
  s.g.goto(s.url);s.ready();s.R('[data-k=online]');s.g.wait_for_timeout(500);s.R('[data-a=om]')
 def R(s,q,t=9000):s.g.locator('#rooms').locator(q).first.click(timeout=t);s.g.wait_for_timeout(200)
 def scr(s):return s.g.evaluate("(()=>{const e=document.getElementById('rooms');return !e?'gate':e.hidden?'pitch':(e.shadowRoot.querySelector('#app').className.match(/v-(\\w+)/)||[])[1]})()")
 def shot(s,n):s.g.screenshot(path=f'{SH}/{n}.png')
Q="""()=>{const q=s=>document.querySelector(s);if(!q('#rooms').hidden)return['rooms'];const n=__N(),S=__S();
 const chip=!q('#chip').hidden,X=q('#chipX'),ok=q('#chipOk'),t=q('#chipT').innerText,nn=[n.cur,n.top,n.busy,n.pro,n.err];
 if(chip&&!X.hidden&&X.textContent==='OK'&&!n.pro)return['ok',t];
 const as=__A()[1];if(as&&n.me!==(q('#chip').className.match(/q([ha])/)||[])[1])return['wait'];
 if(as&&q('#fx.pick button'))return['pick',t];
 if(as&&!ok.hidden)return['yes',t];
 const cs=[...document.querySelectorAll('#over rect[fill="#f2c230"][fill-opacity="0.6"]')];
 if(as&&cs.length){const r=cs[Math.floor(Math.random()*cs.length)].getBoundingClientRect();return['cell',t,r.x+r.width/2,r.y+r.height/2]}
 if(!n.can()||as||n.cur<n.top)return['wait'];
 if(chip&&!ok.hidden)return['conf',t];
 const b=q('#sbar button[data-st=next],#sbar button[data-st=no]');if(b)return['stage',b.textContent,b.dataset.st];if(chip)return['chip',t,__A()[2]];return['idle']}"""
def cell(d,x,y):
 b=d.g.evaluate("(()=>{const r=document.getElementById('board').getBoundingClientRect();return[r.x,r.y,r.width,r.height]})()")
 c=(b[0]+(y+.5)*b[2]/15,b[1]+(25-x+.5)*b[3]/26) if b[3]>b[2] else (b[0]+(x+.5)*b[2]/26,b[1]+(y+.5)*b[3]/15)
 d.g.mouse.click(*c);d.g.wait_for_timeout(25)
vis=lambda d,s:d.g.locator(s).is_visible()
def act(d):
 G=d.g;v=G.evaluate(Q)
 if v[0]=='ok':G.evaluate("document.querySelector('#chipX').click()")
 elif v[0]=='pick':G.evaluate("(()=>{const b=document.querySelectorAll('#fx.pick button');b[Math.floor(Math.random()*b.length)].click()})()")
 elif v[0]=='yes':G.evaluate(f"document.querySelector('{'#chipOk' if random.random()<.75 else '#chipX'}').click()")
 elif v[0]=='conf':G.evaluate("document.querySelector('#chipOk').click()")
 elif v[0]=='cell':G.mouse.click(v[2],v[3])
 elif v[0]=='stage':
  G.evaluate(f"document.querySelector('#sbar [data-st={'auto' if v[2]=='no' else 'next'}]').click()")
 elif v[0]=='chip':
  S=G.evaluate('__S()')
  if v[2]=='kick':cell(d,random.randint(17,22) if S.get('kk')=='h' else random.randint(3,8),random.randint(4,10));G.evaluate("document.querySelector('#chipOk').click()")
  elif vis(d,'#chipX'):G.evaluate("document.querySelector('#chipX').click()")
 elif v[0]=='idle':
  S=G.evaluate('__S()');me=[p for p in S['p'] if p['t']==S['turn'] and p.get('a')!=2 and p.get('s',0)<2]
  if me and random.random()<.6:
   B=S.get('b');C=[q for q in S['p'] if B and [q['x'],q['y']]==B[:2]];p=random.choice(me)
   if C and C[0] in me and random.random()<.7:p=C[0]
   elif B and not C and random.random()<.7:p=min(me,key=lambda q:max(abs(q['x']-B[0]),abs(q['y']-B[1])))
   if random.random()<.15:
    k=random.choice(['bz','ps','ho','su','fo','qm']);G.evaluate(f"document.querySelector('#lim [data-lim={k}]')?.click()")
   cell(d,p['x'],p['y'])
   if vis(d,'#pop'):
    b=G.locator('#pop button:not([disabled])')
    if b.count():
     G.evaluate("(()=>{const b=[...document.querySelectorAll('#pop button:not([disabled])')];b[Math.floor(Math.random()*b.length)]?.click()})()")
    else:G.keyboard.press('Escape')
   if vis(d,'#chip'):
    dx=1 if p['t']=='h' else -1;foe=[q for q in S['p'] if q['t']!=p['t'] and max(abs(q['x']-p['x']),abs(q['y']-p['y']))==1]
    if C and p is C[0]:
     for st in(8,6,5,4,3,2,1):
      cell(d,max(0,min(25,p['x']+dx*st)),p['y'])
      if vis(d,'#chipOk') or not vis(d,'#chip'):break
    elif B and not C:cell(d,B[0],B[1])
    elif foe and random.random()<.7:cell(d,foe[0]['x'],foe[0]['y'])
    else:cell(d,max(0,min(25,p['x']+dx*random.randint(1,4))),max(0,min(14,p['y']+random.randint(-1,1))))
    if vis(d,'#chipOk'):G.evaluate("document.querySelector('#chipOk').click()")
   elif vis(d,'#pop'):G.keyboard.press('Escape')
  else:
   G.evaluate("document.querySelector('#end').click()");G.wait_for_timeout(20)
   if 'left' in G.inner_text('#end'):G.evaluate("document.querySelector('#end').click()")
 return v
def norm(s):
 s=json.loads(json.dumps(s))
 for k in('cf',):s.pop(k,None)
 return s
def same(A,B):
 "compare both positions when both are settled at the same log entry"
 q="()=>{const n=__N(),a=__A();return[n.cur,n.top,n.busy,n.pro,a[0],a[1],n.base]}";a=A.g.evaluate(q);b=B.g.evaluate(q)
 if a[0]!=b[0] or a[0]!=a[1] or b[0]!=b[1] or any(a[2:6]) or any(b[2:6]):return None
 x,y=json.loads(a[6]),json.loads(b[6]);dif=[k for k in set(x)|set(y) if x.get(k)!=y.get(k)]
 if dif:
  out=[]
  for k in dif:
   if k=='p':
    for u,v in zip(x['p'],y['p']):
     if u!=v:out.append((u['l'],{q:(u.get(q),v.get(q)) for q in set(u)|set(v) if u.get(q)!=v.get(q)}))
    if len(x['p'])!=len(y['p']):out.append(('len',len(x['p']),len(y['p'])))
   else:out.append((k,str(x.get(k))[:120],str(y.get(k))[:120]))
  return (a[0],out[:6])
 return True

def main():
 random.seed(int(os.environ.get('SEED','7')));T=float(os.environ.get('SECS','260'))
 seed('allowed/ann@x.com',{'admin':{'booleanValue':True}})
 with P() as p:
  b=p.chromium.launch(args=['--disable-features=WebRtcHideLocalIpsWithMdns']);A=D(b,'ann',auto('Orc','tA',n='Mossy Fangs'));A.ready();B=D(b,'bob',auto('Skaven','tB',n='Gutter Kings'));B.g.wait_for_timeout(2500)
  assert 'guest list' in B.g.inner_text('#gate'),B.g.inner_text('#gate');B.shot('1 not on the list')
  A.R('[data-k=online]');A.g.wait_for_timeout(500);A.R('[data-k=guests]');A.shot('2 guest list');A.R('[data-a=gyes]');B.ready();print('let in ok')
  A.R('[data-a=back],header button');A.g.wait_for_timeout(900);A.R('[data-a=onew]');A.g.wait_for_timeout(600);A.R('text=Bob');A.shot('3 invite');A.R('[data-a=ogo]');A.g.wait_for_timeout(800)
  B.R('[data-k=online]');B.g.wait_for_timeout(800);B.R('[data-a=oj]');B.R('[data-a=ogo]');A.g.wait_for_timeout(1000)
  for d in(A,B):d.R('[data-a=om]')
  for i in range(60):
   for d in(A,B):
    L=d.g.locator('#rooms')
    if d.scr()!='olob':continue
    if L.locator('[data-a=ordy]').count():d.R('[data-a=ordy]')
    elif L.locator('[data-a=ost]').count():d.R('[data-a=ost]')
   if A.scr()==B.scr()=='pitch':break
   A.g.wait_for_timeout(250)
  assert A.scr()==B.scr()=='pitch',(A.scr(),B.scr(),A.errs,B.errs);print('match started');assert not A.miss,A.miss
  t0=time.time();ok=bad=ln=0;ev=dict(reload=0,offline=0,away=0);last=None;still=time.time()
  while time.time()-t0<T:
   for d in(A,B):
    if d.scr()=='pitch':act(d)
    d.g.wait_for_timeout(15);r=random.random()
    if r<.004:ev['reload']+=1;d.open()
    elif r<.01:ev['offline']+=1;d.c.set_offline(True);d.g.wait_for_timeout(random.randint(300,2500));act(d) if d.scr()=='pitch' else 0;d.c.set_offline(False)
    elif r<.012:
     ev['away']+=1;d.g.goto('about:blank');o=B if d is A else A
     for i in range(25):
      if o.scr()=='pitch':act(o)
      o.g.wait_for_timeout(60)
     d.open()
   if A.scr()!='pitch' and B.scr()!='pitch':break
   if A.scr()==B.scr()=='pitch':
    ln+=bool(A.g.evaluate('__N().up()'));r=same(A,B)
    if r is True:ok+=1
    elif r:bad+=1;print('DIVERGED',r)
   cu=[d.g.evaluate('__N().cur') if d.scr()=='pitch' else 0 for d in(A,B)]
   if cu!=last:last=cu;still=time.time()
   elif time.time()-still>45:A.shot('stuck a');B.shot('stuck b');print('STUCK',[d.g.evaluate("(n=>[n.cur,n.top,n.busy,n.pro,n.sent,n.err,__A(),n.actor()])(__N())") for d in(A,B)]);bad+=1;break
  A.shot('4 ann');B.shot('5 bob');assert ln>5,'no direct line';print('direct line',ln,'agreed',ok,'bad',bad,ev,last,A.scr(),B.scr(),A.g.evaluate("(({st,hf,turn,tc,sc})=>({st,hf,turn,tc,sc}))(__S())"));print('console',sorted(set(A.errs))[:12],sorted(set(B.errs))[:12])
  if A.scr()=='full':
   for i in range(16):
    for d in(A,B):
     L=d.g.locator('#rooms')
     if d.scr()=='post' and L.locator('footer button',has_text='Random').count():L.locator('footer button',has_text='Random').click();d.g.wait_for_timeout(250)
     t=[x for x in L.locator('footer button').all() if x.is_visible()]
     if d.scr()=='online':
      if i>5 and L.locator('[data-a=om]').count():L.locator('[data-a=om]').first.click()
     elif d.scr()!='result' and t and t[-1].is_enabled():t[-1].click()
     d.g.wait_for_timeout(500)
   print('left',len(fsget('matches').get('documents',[])));A.shot('6 result');R_=[d.g.evaluate("JSON.parse(localStorage.getItem('bb-teams')).filter(t=>!t.om).map(t=>[t.n,t.on||0,t.w,t.d,t.l])") for d in(A,B)];print('teams',R_)
   assert all(sum(t[2:])==1 and not t[1] for x in R_ for t in x),'result not kept'
  A.g.evaluate("document.dispatchEvent(new Event('x'))");A.g.wait_for_timeout(7000);teams=fsget('users/'+A.g.evaluate("BBNET.user().uid")+'/data');assert any('t_tA' in d['fields'] for d in teams.get('documents',[]));print('cloud teams ok')
  assert ok>5 and not bad
main()
