// ================= online play. One append-only log per match; both devices run the same engine over it.
// Entries: b begin · r a run (move with dice, block, pass...) · x a step both devices work out (end turn, next drive) · a an answer · f the end.
// Dice: together, half from each device (link.js); alone, from the time the server stamped on the other coach's last delivery.
let NRG=null;const rr=()=>NRG?NRG():Math.random(),ask1=o=>N.app?N.ask(o):new Promise(f=>{asking={...o,f};render()});
const seedR=str=>{let h=1779033703^str.length;for(let i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19}const nx=()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return(h^=h>>>16)>>>0};let a=nx(),b=nx(),c=nx(),d=nx();const f=()=>{a|=0;b|=0;c|=0;d|=0;const t=(a+b|0)+d|0;d=d+1|0;a=b^b>>>9;b=c+(c<<3)|0;c=c<<21|c>>>11;c=c+t|0;return(t>>>0)/4294967296};for(let i=0;i<12;i++)f();return f};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},
 pack=async o=>{const s=new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'));return b64(new Uint8Array(await new Response(s).arrayBuffer()))},
 unpack=async z=>{const s=new Blob([Uint8Array.from(atob(z),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return JSON.parse(await new Response(s).text())};
const N={on:false,app:0,me:'',mid:'',m:null,log:new Map,cur:0,top:0,busy:0,pro:0,sent:0,wake:[],lv:[],base:'',sq:0,sk:[],at0:null,sy:0,by:'',skip:false,catch:false,late:0,err:'',res:null,
 fb:()=>window.BBNET,uid:()=>window.BBNET?.user()?.uid||'',
 side:m=>m.p.h===N.uid()?'h':m.p.a===N.uid()?'a':'',
 cid:(mid,s)=>'o-'+mid+'-'+s,
 // whose decision the board waits for: h, a, or b (either)
 actor:()=>{if(!S.tm)return'';const s=stage();return setSide()||(s==='kick'?kicker():s==='play'?S.chg?S.chg.t:turn():'b')},
 mine:()=>{const a=N.actor();return a===N.me||a==='b'},
 can:()=>!N.on||(!N.busy&&!N.pro&&!N.app&&N.mine()),
 name:s=>S.tm?.[s]?.n||N.m?.nm?.[s]||TN[s],
 here:()=>!!N.up()||Date.now()-N.heard<120000,
 seed(e){NRG=seedR(N.mid+'|'+e.n+'|'+(e.r||e.at.s+'.'+e.at.ns))},
 steps:()=>TL.slice(N.sy+1,TV+1).map(e=>{const g=e.l&&LOG.find(x=>x.k===e.l);let l=null;if(g){l={...g};delete l.before}return{s:e.s,l}}),
 // ---- reading
 async next(){while(!N.log.has(N.cur+1))await new Promise(r=>N.wake.push(r));N.pro=1;const e=N.log.get(++N.cur);N.by=e.by;return{...e,z:e.z?await unpack(e.z):{}}},
 got(L){for(const e of L)if(!N.log.has(e.n)){N.log.set(e.n,e);N.top=Math.max(N.top,e.n)}const w=N.wake;N.wake=[];for(const f of w)f()},
 fast:()=>N.skip||N.cur<=N.late,
 async loop(){for(;;){const e=await N.next();await(N.mx=(N.mx||Promise.resolve()).then(()=>N.handle(e)).catch(x=>{console.error('net',x);N.app=0;NRG=null;anim=false;asking=null;rush=false;N.err=String(x&&x.message||x)}));N.after(e)}},
 async handle(e){const z=e.z;N.pro=1;mode=sel=null;arm=null;closePop();if(back0!==null)resume();
  if(e.t==='b'){for(const s of['h','a'])N.team(z['t'+s],s);S=clean(z.s);TL=[];TV=-1;LOG=[];dopen=true;render();await 0;N.settle()}
  else if(e.t==='r'||e.t==='x'){const own=e.by===N.uid()&&N.sent===e.n;if(!own)await N.play(z.f||[],N.fast());rush=N.fast();S=clean(z.s);pend=null;N.lv=[];N.seed(e);DC++;N.app=1;
   try{const q=z.id?S.p.find(p=>p.id===z.id):null,a=z.a||[];if(e.t==='x')await N.ops[z.k](...a);else if(q||z.k==='air')await N.runs[z.k](q,...a)}
   finally{N.app=0;NRG=null;rush=false;anim=false;asking=null}
   DC++;render();await 0;await 0;N.settle();
   if(!N.fast()&&(e.by!==N.uid()||N.catch)&&mode&&mode.t==='result'&&N.log.has(N.cur+1))await N.nap(1300)}
  else if(e.t==='f'){for(const s of['h','a'])N.team(z['t'+s],s);N.res=z;N.merge()}},
 after(e){N.pro=0;if(!N.sent||N.cur>=N.sent){N.busy=0;N.sent=0}if(N.cur>=N.top){N.skip=false;N.catch=false;N.late=0;N.hand(e);if(N.lvd)N.live(N.lvd)}
  if(N.res){Rooms.net('res');return}if(!N.mine()&&mode&&mode.t==='kick')mode=null;if(stage()==='kick'&&N.actor()===N.me&&!mode&&N.cur>=N.top)startKick();render();Rooms.net('')},
 settle(){N.sy=TL.length-1;N.base=JSON.stringify(S);N.lv=[]},
 nap:ms=>new Promise(r=>{const t=setTimeout(r,ms/SPD[spd]);N.cutNap=()=>{clearTimeout(t);r()}}),
 // the other coach's plain moves: walk them if we are watching, else just take the position
 key:f=>f.l?f.l.k:f.s.length+':'+f.s.slice(-60),
 async play(f,fast){let k=0;while(k<N.lv.length&&k<f.length&&N.lv[k]===N.key(f[k]))k++;if(k<N.lv.length){S=clean(JSON.parse(k?f[k-1].s:N.base));mode=null;render()}
  for(;k<f.length;k++){const{s,l}=f[k];if(l&&l.segs&&l.segs.length&&!fast){const q=S.p.find(p=>p.x===l.from[0]&&p.y===l.from[1]);if(q){N.app=1;try{await animate0(q,l.segs,{dice:[...l.dice],trr:l.trr,idx:-1,ch:[...(l.ch||[])]},!!l.sec,l.fr)}finally{N.app=0;anim=false;rush=false}}}
   if(l)LOG.unshift({...l,m:MID,before:JSON.stringify(S)});S=clean(JSON.parse(s));mode=null;mark=null;render();await 0;await 0}
  N.lv=f.map(N.key)},
 async live(d){N.lvd=d;if(N.pro||N.busy||N.cur<N.top||d.n!==N.cur||N.mine())return;N.lvd=null;const f=(await unpack(d.z)).f;await(N.mx=(N.mx||Promise.resolve()).then(async()=>{const c=N.cur;if(d.n!==c||N.top>c)return;N.pro=1;try{await N.play(f)}finally{if(N.cur===c)N.pro=0;render()}}).catch(()=>{}));if(N.lvd)N.live(N.lvd)},
 // ---- questions inside a run
 ask(o){return new Promise(res=>{const k=N.cur+1;(async()=>{const e=await N.next();N.seed(e);DC++;asking=null;if(o.s2)mark=null;if(!N.fast())rush=false;$('fx').className=$('fx').className.replace('pick','');render();res(e.z.v)})();
   if(N.log.has(k))return;N.skip=false;N.late=0;rush=false;asking={...o,f:()=>{}};const s=askSide()||o.s;asking.s=s;
   if(s===N.me)asking.f=v=>{asking={text:'Sending',s:N.me,cells:[],f(){},wait:1};render();N.send({t:'a'},{v},k)};else{asking.wait=1;if(!o.opts)asking.cells=o.cells||[]}
   N.asked=s;render();if(!N.up()&&s!==N.me)N.flush(s);N.catch=false})},
 // ---- writing
 async send(e,z,n=N.cur+1,patch={}){N.sent=n;const slow=setTimeout(()=>{N.err='Waiting for connection';N.paint()},2500);try{const en={t:e.t,n,by:N.uid(),z:await pack(z)};if(N.up()&&e.t!=='f'){const v=await N.propose({...en,at:{s:Math.floor(N.fb().now()/1000),ns:0}});if(v==='lost'){if(N.sent===n){N.busy=0;N.sent=0}return}if(v)return}
  if(N.log.has(n))throw Error('taken');
  // alone at the board and it is this coach's move: the step is played and kept here. It goes out when the move passes to the other coach
  if(e.t==='a'||(e.t==='r'||e.t==='x'&&z.k!=='claim')&&N.actor()===N.me){N.got([{...en,r:'~'+N.sq+'.'+N.at0,at:{s:Math.floor(N.fb().now()/1000),ns:0}}]);N.keepU();return}
  N.pend0=1;try{await N.save([en],patch)}finally{N.pend0=0}N.err=''}catch(x){if(N.sent===n){N.busy=0;N.sent=0}if(!N.log.has(n)){N.err='';note('Not sent')}render()}finally{clearTimeout(slow);if(N.err==='Waiting for connection')N.err='';N.paint()}},
 go(t,k,id,a){if(N.busy||N.pro||N.app||back0!==null)return;commit();N.busy=1;const f=N.steps(),s=JSON.parse(JSON.stringify(S));mode=sel=null;closePop();render();N.send({t},{k,id,a,s,f},undefined,k==='turn'?{wait:other(turn())}:{})},
 // something the rules start by themselves: the coach whose turn it is starts it, the other steps in if he is away
 auto(k,id,a){if(N.actor()!==N.me&&!N.up())return;const d=N.actor()===N.me?0:N.here(other(N.me))?6000:1500,c=N.cur;setTimeout(()=>{if(N.cur===c&&!N.busy&&!N.pro)N.go('r',k,id,a)},d)},
 // the move has passed to the other coach: deliver everything he has not got, in one write. With a direct line he already has it
 hand(e){if(N.res)return;const w=N.wnow();if(N.up()){if(w==='e'&&e.by===N.uid())N.flush();return}if(w!==N.me)N.flush()},
 seen(){if(!N.on||document.hidden||N.pro&&!asking)return;const c=N.cur;if(c>(N.sn||0)){N.sn=c;try{localStorage.setItem('bbs-'+N.mid,c)}catch{}}},
 share(){if(!N.on||!N.can()||N.actor()!==N.me||N.cur<N.top)return;const f=N.steps(),j=N.cur+'|'+f.map(N.key).join();if(j===N.lj)return;N.lj=j;try{localStorage.setItem('bbn-'+N.mid,JSON.stringify({n:N.cur,f}))}catch{}if(!N.up())return;clearTimeout(N.lt);N.lt=setTimeout(async()=>{const o={k:'lv',n:N.cur,z:await pack({f})};if(N.up())N.tx(o)},120)},
 // ---- teams: the match works on copies; the coach's own team is updated once, at the end
 team(t,s,mid=N.mid){const c=cleanTeam(t);c.id=N.cid(mid,s);c.om=mid;delete c.on;TEAMS=TEAMS.filter(x=>x.id!==c.id);TEAMS.push(c);return c},
 own:m=>TEAMS.find(t=>t.id===m.id?.[N.side(m)]&&t.on===m.id_),
 merge(m=N.m,c=teamOf(N.cid(N.mid,N.me))){const own=N.own(m);if(own&&c){const n=cleanTeam(JSON.parse(JSON.stringify({...c,kit:own.kit,flag:own.flag,lu:own.lu,n:own.n,cap:own.cap})));n.id=own.id;delete n.on;TEAMS=TEAMS.map(t=>t===own?n:t);saveT(n)}},
 unlock(m,s){const t=TEAMS.find(t=>t.id===m.id[s]&&t.on===m.id_);if(t){delete t.on;clearInd(t,1);saveT(t)}},
 // ---- opening a match
 async open(m,on){N.on=true;N.mid=m.id_;N.m=m;N.me=N.side(m);NSP='o:'+N.mid+':';MID='o'+N.mid;S={p:[],b:null,d:{},turn:'h',first:'h',sc:{h:0,a:0}};TL=[];TV=-1;LOG=[];LK0=0;back0=null;pend=null;mode=sel=null;asking=null;ckP=false;seats='s';
  N.sq=0;N.log=new Map;m=await new Promise((ok,no)=>{let f=1;const t=setTimeout(()=>no(Error('offline')),15000);N.off=[N.fb().watchMatch(N.mid,x=>{if(f){f=0;clearTimeout(t);ok(x);return}if(!N.rdy){N.m=x;return}N.card(x);N.paint();Rooms.net('m')})]});N.m=m;
  let ls=0;try{ls=+localStorage.getItem('bbs-'+N.mid)||0}catch{}const seen=Math.max(m.seen?.[N.me]||0,ls),all=[...m.L];N.sq=m.seq||0;
  // steps agreed between the devices that the server has not got yet
  try{const u=JSON.parse(localStorage.getItem('bbu-'+N.mid));if(u&&u.L.length&&u.L[u.L.length-1].n>N.sq&&u.q===N.sq&&(u.L[0].t==='r'||u.L[0].t==='x'||u.L[0].n===N.sq+1))all.push(...u.L.filter(e=>e.n>N.sq))}catch{}all.sort((a,b)=>a.n-b.n);for(const e of all)N.top=Math.max(N.top,e.n);
  // start from the newest entry that carries the whole position and that we have already watched
  let from=1;for(const e of all)if((e.t==='b'||e.t==='r'||e.t==='x')&&e.n<=Math.max(seen,1))from=e.n;if(!all.some(e=>e.n===from+1)&&from<N.top)from=(all.find(e=>e.n>from&&(e.t==='r'||e.t==='x'))||{n:from}).n;
  const B=all.find(e=>e.t==='b');if(B&&from>1){const z=await unpack(B.z);for(const s of['h','a'])N.team(z['t'+s],s)}
  N.cur=from-1;N.late=seen;N.catch=N.top>seen;N.got(all);document.body.classList.add('net');
  N.rdy=1;N.loop();N.card(N.m,1);if(!N.pc)N.offer();
  document.addEventListener('visibilitychange',()=>{N.seen();if(!document.hidden&&!N.up()&&Date.now()-N.offT>20000)N.offer()});addEventListener('pagehide',()=>N.hang());
  setInterval(()=>{if(!N.up()&&!N.pend0&&N.cur>=N.top&&(asking?N.asked!==N.me:N.wnow()!==N.me))N.flush(asking&&N.asked)},30000);
  // moves made here but not sent yet
  try{const o=JSON.parse(localStorage.getItem('bbn-'+N.mid));if(o&&o.n===N.top&&o.f.length)N.mineF=o}catch{}
  const w=setInterval(()=>{if(N.cur<N.top||N.pro||N.busy)return;clearInterval(w);if(N.mineF&&N.mineF.n===N.cur&&N.actor()===N.me){for(const{s,l}of N.mineF.f){if(l)LOG.unshift({...l,m:MID,before:JSON.stringify(S)});S=clean(JSON.parse(s));commit()}mode=sel=null;render()}N.mineF=null;N.auto0()},200)},
 // a pending automatic step from before the page was closed
 auto0(){const p=stage()==='play'&&S.p.find(p=>p.a===2&&p.stl&&hasBall(p)&&!p.s&&p.t===turn());if(p&&!halfOver())N.auto('stall',p.id,[])},
 // seven days without a move from the other side: the match can be claimed
 claim:()=>{const w=N.asked&&asking?asking.s:N.actor(),t=N.log.get(N.top)?.at.s||0;return N.on&&!N.pro&&w===other(N.me)&&N.fb().now()/1000-t>604800},
 leave(v){try{sessionStorage.setItem('bb-go',v||'title')}catch{}location.reload()},
 // ---- what the runs and shared steps are called in the log
 runs:{move:(q,g,sc,fr)=>animate0(q,g,null,sc,fr),pass:(q,to)=>throwBall0(q,to),blk:(q,x,y)=>{const t=at(x,y);return t&&blockAnim0(q,t)},foul:(q,x,y)=>{const t=at(x,y);return t&&foulAnim0(q,t)},spec:(q,k,to,m)=>specAnim0(q,k,to||undefined,m||undefined),kick:(q,to)=>kickOff0(q,to),stall:q=>stallAnim0(q.id),air:()=>airLand0()},
 ops:{turn:async()=>{const sp=S.p.find(p=>p.t===turn()&&hasBall(p)&&!p.s&&(p.a===1?p.stl:!p.a&&!halfOver()&&walkIn(p)));if(sp){sp.stl=1;await stallAnim0(sp.id,1)}else act(endTurn);Snd.play('turn')},next:async()=>{stageNext0();await 0},con:async()=>{concede0()},
  claim:async s=>{act(()=>{const w=other(s);S.con=s;S.cnp=0;S.sc={h:0,a:0,[w]:Math.max(2,sco(w))};S.chg=null;S.air=null;S.over=1;S.st='end';S.er='full';S.dv=0})}},
 // a walk that cannot need a die stays here, so it can still be taken back, until something is rolled
 free(q,g,sc,fr){if(sc||fr||q.s||q.bu||gates(q).length||hasBall(q)||S.chg||S.air||trapOn()||q.ch||q.rt)return false;const st=S.p.find(p=>p!==q&&p.a===1&&p.stl&&hasBall(p)&&!p.s);if(st)return false;const P=g.flat();if(!P.length||g.some(s=>s.length&&s.some(p=>p[2])))return false;if(S.b&&P.some(p=>p[0]===S.b[0]&&p[1]===S.b[1]))return false;try{return!rolls(q,g,q.u||0).list.length}catch{return false}},
 paint(){const e=$('nst');if(!e)return;$('chip').classList.toggle('wt',!!(N.on&&asking&&asking.wait&&N.asked&&N.asked!==N.me));const w=N.on&&!Rooms.isOpen()&&S.tm&&!mode&&!asking&&(!N.can()||N.err||N.catch);e.hidden=!w;$('bar').classList.toggle('nw',!!w);if(w){const a=N.actor(),o=a===N.me?N.me:other(N.me);e.className=o;e.innerHTML=`<i class="${N.here(other(N.me))?'on':''}"></i>${a===N.me?'':WHOUR}<span></span>${N.catch?'<button id="nsk">Skip</button>':''}`;e.querySelector('span').textContent=(N.err==='Waiting for connection'?'No connection':N.err)||(N.catch?'Catching up':N.busy||a!==N.me&&N.top>N.sq&&!N.up()?'Sending':a===N.me?'Your turn':N.name(other(N.me)))}}
};
const nr=(k,f,ser,fr)=>(...a)=>{const rep=a[fr];if(!N.on||N.app||rep||back0!==null)return f(...a);if(k==='move'&&N.free(a[0],a[1],a[3],a[4])){N.app=0;return f(...a)}const[id,z]=ser(...a);if(k==='stall'||k==='air')return N.auto(k,id,z);N.go('r',k,id,z)},
 animate=nr('move',animate0,(q,g,r,sc,fr)=>[q.id,[g,!!sc,fr||0]],2),throwBall=nr('pass',throwBall0,(q,to)=>[q.id,[to]],2),blockAnim=nr('blk',blockAnim0,(q,t)=>[q.id,[t.x,t.y]],2),foulAnim=nr('foul',foulAnim0,(q,t)=>[q.id,[t.x,t.y]],2),
 specAnim=nr('spec',specAnim0,(q,k,to,m)=>[q.id,[k,to||null,m||null]],4),kickOff=nr('kick',kickOff0,(q,to)=>[q.id,[to]],2),stallAnim=nr('stall',stallAnim0,id=>[id,[]],9),airLand=nr('air',airLand0,()=>[0,[]],0),
 op=(k,f)=>(...a)=>!N.on||N.app?f(...a):(N.go('x',k,0,a),true),stageNext=()=>{const s=stage();return N.on&&!N.app&&!(s==='kick'||s==='pens'||s==='end'&&S.er==='full')?(s==='setK'||s==='setR')&&setupIssues(setSide()).length?0:N.go('x','next',0,[]):stageNext0()},concede=op('con',concede0);
// only the coach to move can touch the match; the other can look
const gate=e=>{if(!N.on||Rooms.isOpen())return;const P=e.composedPath(),i=k=>P.some(n=>n.id===k),stop=()=>{e.stopImmediatePropagation();e.preventDefault()};if(['menu','pop','tback','tfwd','nst','shade'].some(i))return;if(i('chip')&&mode&&mode.t==='result')return;
 if(asking){if(asking.wait&&(i('chip')||i('fx')||i('board')||i('bar')))stop();return}if(N.can())return;if(back0!==null)return;
 if(i('board')&&!anim){stop();if(e.type!=='click')return;const[x,y]=pos(e),o=int(x,0,25)&&int(y,0,14)&&at(x,y);if(o){pieceMenu(o);place(e)}else if(mode&&mode.t==='result'){mode=null;render()}else closePop();return}
 if(i('bar')||P.some(n=>n.classList&&n.classList.contains('dgp')&&!P.some(b=>b.dataset&&b.dataset.dq==='x')))stop()};
for(const t of['click','contextmenu'])addEventListener(t,gate,true);
addEventListener('keydown',e=>{if(N.on&&!Rooms.isOpen()&&(e.key==='Enter'&&(!N.can()&&!(asking&&!asking.wait))))e.stopImmediatePropagation()},true);
{const n=document.createElement('div');n.id='nst';n.hidden=true;$('bar').append(n);n.addEventListener('click',e=>{if(e.target.id==='nsk'){N.skip=true;rush=true;N.cutNap?.();cutF&&cutF();N.catch=false;N.paint()}})}
document.head.append(Object.assign(document.createElement('style'),{textContent:`#chip.wt::after{content:'Waiting';align-self:center;margin-left:auto;flex:none;padding:8px 14px;font-weight:800;font-size:17px;color:#fff;background:var(--ink)}#nst{position:absolute;left:92px;right:0;top:0;bottom:0;display:flex;align-items:center;gap:10px;padding:0 14px;background:var(--red);color:#fff;font-size:18px;font-weight:800;z-index:1}#nst.a{background:var(--blue)}#nst span{flex:1}#nst i{width:12px;height:12px;background:#0005;box-shadow:0 0 0 2px #fff8;flex:none}#nst i.on{background:#7df08a}#nst button{height:48px;padding:0 18px;font-size:17px;font-weight:800;color:var(--ink);background:var(--cream)}#nst[hidden]{display:none}#bar.nw>#lim,#bar.nw>#end,#bar.nw>#sbar{visibility:hidden}@media (min-width:900px) and (min-height:500px){#nst{left:50%;right:auto;width:640px;translate:-50% 0;top:6px;bottom:6px}}`}));
