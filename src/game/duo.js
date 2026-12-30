// ================= two people, one device: whose question it is, seats, line-ups, quick teams, the turn clock
document.head.append(Object.assign(document.createElement('style'),{textContent:`
#chip.qh,#chip.qa{border-top:6px solid var(--red);box-shadow:none}#chip.qa{border-color:var(--blue)}
.who{display:flex;align-items:center;gap:7px;font-size:15px;line-height:18px;font-weight:800;color:var(--red)}.who.a{color:var(--blue)}.who .fi{width:27px;height:19px}
#chip.opp{position:fixed;left:0;right:0;bottom:auto;top:calc(44px + env(safe-area-inset-top,0px));min-height:84px;z-index:37;box-shadow:0 6px 0 #0006;border-bottom:4px solid var(--red)}#chip.opp.qa{border-bottom-color:var(--blue)}
#chip.qh #chipT,#chip.qa #chipT{max-height:150px}#chip.turned{rotate:180deg}#bar.oq>:not(#chip){opacity:.35;pointer-events:none}
#fx.pick.qh{border-color:var(--red)}#fx.pick.qa{border-color:var(--blue)}#fx.pick .fl{white-space:nowrap}
#pz{width:48px;height:44px;flex:none;display:grid;place-items:center;color:var(--lt)}#pz svg{width:16px}
#pzv{position:absolute;inset:0;z-index:33;background:#2b1d2eee;color:var(--lt);display:grid;place-content:center;justify-items:center;gap:16px;text-align:center}#pzv b{font:600 34px/1 Pix,Read,sans-serif}#pzv button{width:210px;height:60px;font-size:20px;font-weight:800;background:var(--go);color:#fff;box-shadow:inset 0 0 0 2px var(--ink),inset 0 4px 0 #fff4,inset 0 -6px 0 #0003}
.lus{display:flex;gap:6px;padding:6px;background:var(--ink);overflow-x:auto}.lus button{flex:1 1 0;min-width:78px;height:48px;padding:0 6px;background:var(--cream2);color:var(--ink);font-size:15px;font-weight:700;box-shadow:inset 0 0 0 2px var(--ink),inset 0 4px 0 #fff8,inset 0 -6px 0 #0003;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px}.lus button[aria-pressed=true]{background:var(--gold)}
.tb [data-lu=add] svg{width:22px}.lup{display:grid;gap:8px}.lup input{height:48px;padding:0 12px;font-size:18px;font-weight:700;border:2px solid var(--ink);background:#fff}.lup .r2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.lup [data-lu=del]{color:var(--bad)}
body.flip{rotate:180deg}body.flip:has(#rooms:not([hidden])){rotate:none}
.flip #board{rotate:180deg}.flip #fx,.flip #lb,.flip .fxl>[role=status],.flip .pc>i,.flip .pc>.bd,.flip .pc>.mk{rotate:180deg}.flip #over text{rotate:180deg;transform-box:fill-box;transform-origin:center}
#fx.away{rotate:180deg}.flip #fx.away{rotate:none}
@media not all and (min-width:900px) and (min-height:500px){.flip #dgA{top:auto;bottom:calc(72px + max(0px,env(safe-area-inset-bottom,0px) - 6px));flex-direction:column-reverse}.flip #dgH{bottom:auto;top:calc(44px + env(safe-area-inset-top,0px));flex-direction:column}}
@media (min-width:900px) and (min-height:500px){#chip.opp{left:50%;right:auto;width:680px;translate:-50% 0;top:62px;height:auto;margin:0;border:4px solid var(--red);border-top-width:6px}#chip.opp.qa{border-color:var(--blue)}}
`}));
// ---- whose question
let seats=get('bb-seat')==='o'?'o':'s',askS='',duoKeep='h',dgSide='h';
for(const s of['h','a'])$(s==='h'?'dgH':'dgA').addEventListener('click',()=>dgSide=s,true);
const runT=()=>{const q=mode&&S.p.find(p=>p.id===mode.id);return q?q.t:anim&&mode&&mode.id===-1?dgSide:turn()},
 // the side a question belongs to. asking.s wins, except where the runner is the kicker and the receiver decides
 askSide=()=>{if(!asking)return'';const t=asking.text,b=runT(),byName=()=>{const p=S.p.find(p=>t.startsWith(nmo(p)));return p&&p.t};let m;
  if(/^(High Kick|Quick Snap|Touchback)/.test(t))return other(kicker());if(/^Solid Defence/.test(t))return kicker();
  if(m=/^(?:Attacker|Defender) \((Red|Blue)\)|Sidestep: (Red|Blue) picks|: (Red|Blue) coach picks|move (?:a|another) (red|blue) player/.exec(t))return/red/i.test(m[1]||m[2]||m[3]||m[4])?'h':'a';
  if(asking.s==='h'||asking.s==='a')return asking.s;
  if(/caught the bomb/.test(t))return byName()||b;
  // follow-up squares carry no player: they belong to whoever just said yes
  if(asking.cells&&/^(Trickster|Dump-off|On the Ball|Pick a square for the ball)/.test(t))return askS||b;
  if(!asking.cells&&!asking.opts&&mark){const p=at(...mark);if(p)return p.t}
  return b},
 // the seat the screen faces: whoever is acting. A result stays with the coach who made the move
 faceSide=()=>{if(!full2())return'h';if(mode&&mode.t==='result')return duoKeep;const s=stage(),k=setSide()||(s==='kick'?kicker():s==='play'?anim?runT():turn():duoKeep);return duoKeep=k},
 flipped=()=>seats==='o'&&!wide()&&faceSide()==='a',
 duoRect=r=>document.body.classList.contains('flip')?{left:innerWidth-r.left-r.width,width:r.width,top:innerHeight-r.bottom,bottom:innerHeight-r.top}:r;
function duoR(){const f=flipped(),B=document.body.classList,bd=$('board'),c=$('chip');B.toggle('flip',f);
 if(f){for(const e of $('pcs').querySelectorAll('.mk,.bd')){const s=e.style;if(e.className==='bd'){s.bottom='auto';s.top=0;continue}const v=[s.left,s.right,s.top,s.bottom];[s.right,s.left,s.bottom,s.top]=v.map(x=>x||'auto')}
  const m=/(-?[\d.]+)px$/.exec(bd.style.translate);if(m)bd.style.translate=`0 ${-m[1]}px`}
 const s=askSide(),opp=!!s&&s!==(anim?runT():turn()),fx=$('fx');if(s)askS=s;
 c.className=s?`q${s}${opp?' opp':''}${opp&&seats==='o'&&!wide()?' turned':''}`:'';$('bar').classList.toggle('oq',opp);fx.classList.toggle('away',opp&&seats==='o'&&!wide());fx.classList.toggle('qh',s==='h');fx.classList.toggle('qa',s==='a');
 if(s&&S.tm?.[s]){const w=document.createElement('span');w.className='who '+s;w.innerHTML=`${Rooms.flag(teamOf(S.tm[s].id)||S.tm[s])}<span></span>`;w.lastChild.textContent=S.tm[s].n;const x=$('chipT').firstChild;if(x&&x.nodeType===3)x.data=x.data.replace(/^(?:Attacker|Defender) \(.*$/,'Pick a die').replace(/ \(Sidestep: .*\)$/,'');$('chipT').prepend(w);
  // the top panel must not hide the players it asks about
  if(opp&&!wide()&&$('dgA').hidden&&$('dgH').hidden){const L=[...(asking.cells||[]),...(mark?[mark]:[])],q=mode&&S.p.find(p=>p.id===mode.id);if(q)L.push([q.x,q.y]);const R=L.map(e=>{const r=scr(...e)[1];return f?rows()-1-r:r});if(R.length&&Math.min(...R)<4&&Math.max(...R)<rows()-4)bd.style.translate=`0 ${c.offsetHeight}px`}}
 clockBtn()}
// a question for the other coach ignores taps until it can have been seen
addEventListener('click',e=>{if(asking&&$('chip').classList.contains('opp')&&performance.now()-fxAskT<600&&e.composedPath().some(n=>['chipOk','chipX','fx','shade'].includes(n.id))){e.stopImmediatePropagation();e.preventDefault()}},true);
const setSeat=v=>{seats=v==='o'?'o':'s';put('bb-seat',seats);render()};
// ---- the turn clock: only the acting coach's own thinking counts
let ck=(o=>o&&typeof o==='object'&&o.u&&typeof o.u==='object'?{m:String(o.m),u:o.u}:{m:'',u:{}})(get('bb-ck')),ckT=performance.now(),ckP=false,ckN=0;
const ckKey=()=>(S.hf||1)+turn()+tno(turn()),
 ckRun=()=>!!tmr&&full2()&&stage()==='play'&&!S.chg&&!S.over&&back0===null&&!ckP&&!document.hidden&&!Rooms.isOpen()&&!(anim&&!asking)&&!(asking&&askSide()!==turn())&&!(mode&&mode.t==='result'&&!S.p.some(p=>p.t===turn()&&p.a)),
 ckStep=()=>{const n=performance.now(),d=n-ckT;ckT=n;if(!ckRun())return;if(ck.m!==String(MID))ck={m:String(MID),u:{}};ck.u[ckKey()]=(ck.u[ckKey()]||0)+Math.min(d,1000);if(++ckN%5===0)put('bb-ck',ck)},
 ckMs=()=>ck.m===String(MID)?ck.u[ckKey()]||0:0;
setInterval(ckStep,250);addEventListener('pagehide',()=>put('bb-ck',ck));document.addEventListener('visibilitychange',()=>{ckT=performance.now();put('bb-ck',ck)});
const pz=Object.assign(document.createElement('button'),{id:'pz',hidden:true}),pzv=Object.assign(document.createElement('div'),{id:'pzv',hidden:true,innerHTML:'<b>Paused</b><button>Resume</button>'});
pz.innerHTML='<svg viewBox="0 0 7 8" shape-rendering="crispEdges"><path d="M0 0h2v8H0zM5 0h2v8H5z" fill="currentColor"/></svg>';pz.setAttribute('aria-label','Pause the clock');$('menu').before(pz);$('fit').append(pzv);
const pause=v=>{ckStep();ckP=v;put('bb-ck',ck);closePop();render()};pz.onclick=()=>{if(!anim||asking)pause(!ckP)};pzv.querySelector('button').onclick=()=>pause(false);
function clockBtn(){const on=!!tmr&&full2()&&stage()==='play'&&!S.over&&back0===null;if(!on)ckP=false;pz.hidden=!on;pzv.hidden=!ckP}
// nothing on the pitch or the bar works while the clock is stopped
addEventListener('click',e=>{if(ckP&&e.composedPath().some(n=>n.id==='bar'||n.id==='board'))e.stopImmediatePropagation(),e.preventDefault()},true);addEventListener('keydown',e=>{if(ckP&&!Rooms.isOpen()&&/^(Enter|Escape)$/.test(e.key)&&!e.target.closest?.('#pzv,#pz,#menu,#pop'))e.stopImmediatePropagation(),e.preventDefault()},true);
// ---- line-ups: t.lu={k:[],r:[]}, kicking and receiving. Squares are kept as red's half; s: [x,y,player,position]
const LUM=4,luKey=t=>kicker()===t?'k':'r',luOf=t=>{const T=S.tm?.[t]&&teamOf(S.tm[t].id);return T?((T.lu=T.lu||{k:[],r:[]})[luKey(t)]):[]},luX=(t,x)=>t==='h'?x:25-x,
 cleanLu=o=>{if(!o||typeof o!=='object')return{};const L=a=>(Array.isArray(a)?a:[]).filter(e=>e&&Array.isArray(e.s)).slice(0,LUM).map(e=>({n:String(e.n||'').slice(0,12),s:e.s.filter(q=>Array.isArray(q)&&int(q[0],0,12)&&int(q[1],0,14)).slice(0,11).map(q=>[q[0],q[1],String(q[2]||'').slice(0,20),String(q[3]||'').slice(0,40)])})).filter(e=>e.s.length);const k=L(o.k),r=L(o.r);return k.length||r.length?{lu:{k,r}}:{}},
 luNow=t=>S.p.filter(p=>p.t===t).map(p=>[luX(t,p.x),p.y,p.rid||'',p.pn||'']).sort((a,b)=>b[0]-a[0]||a[1]-b[1]),
 // two line-ups are the same when the same players would stand on the same squares
 luPlan=(t,L)=>{const pool=[...S.p.filter(p=>p.t===t),...dug()[t].r.filter(p=>!p.sh)],out=[],take=f=>{const i=pool.findIndex(f);return i<0?null:pool.splice(i,1)[0]},rest=[];
  for(const q of L.s){const p=take(p=>q[2]&&p.rid===q[2]);p?out.push([p,q]):rest.push(q)}
  const need=rest.splice(0);for(const q of need){const p=take(p=>p.pn===q[3]);p?out.push([p,q]):rest.push(q)}
  for(const q of rest){const p=take(p=>p.k==='L')||take(()=>1);if(p)out.push([p,q])}
  // more than this line-up had, up to eleven: fill in behind
  for(let i=0;out.length<11&&pool.length&&i<75;i++){const x=9-(i/15|0),y=[7,6,8,5,9,4,10][i%15];if(y===undefined||out.some(e=>e[1][0]===x&&e[1][1]===y))continue;out.push([pool.shift(),[x,y]])}
  return out},
 luSame=(t,L)=>{const P=luPlan(t,L),on=S.p.filter(p=>p.t===t);return P.length===on.length&&P.every(([p,q])=>on.includes(p)&&luX(t,p.x)===q[0]&&p.y===q[1])},
 luUse=(t,L)=>{sel=null;act(()=>{const P=luPlan(t,L);for(const p of S.p.filter(p=>p.t===t))bench(p,'r');for(const[p,q]of P)goPitch(p,luX(t,q[0]),q[1])});Snd.play('step')},
 luStrip=t=>{const L=luOf(t);return L.length?`<div class="lus">${L.map((e,i)=>`<button data-lu="${i}" aria-pressed="${luSame(t,e)}">${esc(e.n)}</button>`).join('')}</div>`:''},
 luAdd=t=>{const L=luOf(t),on=S.p.some(p=>p.t===t);return on&&!L.some(e=>luSame(t,e))?`<button data-lu="add" aria-label="Save this line-up"><svg viewBox="0 0 11 11" shape-rendering="crispEdges"><path d="M0 0h9v1h1v1h1v9H0z" fill="currentColor"/><path d="M2 0h6v4H2zM2 6h7v5H2z" fill="#2B1D2E"/><path d="M6 1h1v2H6zM3 7h5v1H3zM3 9h5v1H3z" fill="currentColor"/></svg></button>`:''},
 luPop=(t,i,r)=>{const e=luOf(t)[i];if(!e)return;ctx='lu';pop(`<div class="lup" data-i="${i}" data-t="${t}"><input maxlength="12" aria-label="Line-up name" value="${esc(e.n)}"><div class="r2"><button data-lu="del">Delete</button><button data-lu="ok">Done</button></div></div>`,r)},
 luSave=t=>{const T=teamOf(S.tm[t].id);if(T)saveT(T)};
addEventListener('click',e=>{const b=e.composedPath().find(n=>n.dataset&&n.dataset.lu!==undefined);if(!b)return;e.stopImmediatePropagation();const k=b.dataset.lu,P=b.closest('#pop'),t=P?P.querySelector('.lup').dataset.t:setSide(),L=t&&luOf(t);if(!L||anim)return;const r=b.getBoundingClientRect();
 if(P){const i=+P.querySelector('.lup').dataset.i;if(k==='del')L.splice(i,1);else L[i].n=P.querySelector('input').value.trim().slice(0,12)||L[i].n;luSave(t);closePop();render();return}
 if(k==='add'){if(L.length>=LUM){note(`${LUM} at most: tap one twice to delete it`);return}let n=1;while(L.some(e=>e.n==='Line-up '+n))n++;L.push({n:'Line-up '+n,s:luNow(t)});luSave(t);sel=null;render();luPop(t,L.length-1,r);return}
 if(luSame(t,L[+k]))luPop(t,+k,r);else{luUse(t,L[+k]);render()}},true);
Pp.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest('.lup')){e.preventDefault();e.stopPropagation();Pp.querySelector('[data-lu=ok]').click()}});
// ---- ready-made teams for a quick match
const QKR=['Human','Orc','Dwarf','Skaven','Wood Elf','Lizardmen','Norse','Amazon','Shambling Undead','Dark Elf','Black Orc','Nurgle'],
 quickTeam=r=>{const R=ROS[r],L=R.pos.find(p=>p.max===16&&p.kw.includes('Lineman'))||R.pos[0],n={},big=p=>p.kw.includes('Big_Guy');let g=1000-11*L.c,rr=0,ap=0;for(let i=0;i<2&&g>=R.rr;i++){rr++;g-=R.rr}if(R.apo&&g>=50){ap=1;g-=50}
  const P=R.pos.filter(p=>p!==L&&!(p.kw.includes('Lineman')&&p.c<L.c)).sort((a,b)=>big(a)-big(b)||b.c-a.c);let c=11;
  for(let k=0;k<4;k++)for(const p of P){const up=p.c-L.c;if((n[p.n]||0)<Math.min(p.max,big(p)?1:4)&&c>4&&g>=up&&!(big(p)&&P.some(o=>big(o)&&n[o.n]))){n[p.n]=(n[p.n]||0)+1;g-=up;c--}}
  while(g>=R.rr&&rr<3){rr++;g-=R.rr}let ln=c;while(g>=L.c&&ln-c<2){ln++;g-=L.c}n[L.n]=ln;
  const t=mkT({r,n:r+' '+['Reds','Rovers','Kings','Rangers','Wolves','Giants'][rnd(6)-1],mode:'league',qk:1,ph:'ready',g:0,rr,ap,bud:1000});t.qk=1;
  for(const p of R.pos)for(let i=0;i<(n[p.n]||0);i++)t.pl.push({...blank(p.n),n:newName(),no:freeNo(t)});t.g=0;saveT(t);return t},
 quickDrop=()=>{for(const t of TEAMS.filter(t=>t.qk&&!liveT(t)))dropT(t)},
 quickGo=(A,B)=>{const f=rnd(2)===1?'h':'a';startMatch(A,B,{w:7,fh:rnd(3),fa:rnd(3),first:f,fr:1,ko:0});S.fr=1;const t=other(kicker());autoSet(t);act(()=>{S.st='kick'});dopen=false;startKick()};
