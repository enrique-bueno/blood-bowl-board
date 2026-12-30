// ================= extra time, shoot-out, conceding, friendlies, mercenaries, trapdoors, Charge!
const TRAP=[[6,1],[19,13]],trapOn=()=>pry('h',1)||pry('a',1),onTrap=(x,y)=>TRAP.some(s=>s[0]===x&&s[1]===y),
 winner=()=>S.con?other(S.con):S.pen&&S.pen.w?S.pen.w:sco('h')===sco('a')?'':sco('h')>sco('a')?'h':'a',
 // what comes after the last turn of a half
 overEr=()=>{const tie=!!S.ko&&sco('h')===sco('a'),h=S.hf||1;return h<2?'half':tie?(h>2?'pen':'ot'):'full'},
 cleanPen=o=>{const L=k=>(Array.isArray(o?.[k])?o[k]:[]).filter(v=>int(v,1,6)).slice(0,60),h=L('h'),a=L('a');return o&&h.length&&h.length===a.length?{h,a,w:o.w==='a'?'a':'h'}:null},
 rollOff=()=>{let h=0,a=0;while(h===a){h=d6();a=d6()}return[h>a?'h':'a',h,a]};
// extra time: eight more turns, a new roll-off, re-rolls carry over and are not refilled
function otHalf(out){const k={};for(const t in TN){const m=S.tm[t];k[t]=[m.rr,m.mas,m.br,m.hb||0]}const[w,h,a]=rollOff();S.hf=3;newHalf(w);S.f1=w;S.chf=1;for(const t in TN){const m=S.tm[t];[m.rr,m.mas,m.br,m.hb]=k[t];m.ld=1}out.push([w,S.tm[w].n,`Receives (${w==='h'?h+'–'+a:a+'–'+h})`,1])}
// five roll-offs, ties again
function shootOut(){act(()=>{const P={h:[],a:[],w:''},n={h:0,a:0};while(n.h+n.a<5){const h=d6(),a=d6();P.h.push(h);P.a.push(a);if(h!==a)n[h>a?'h':'a']++}P.w=n.h>n.a?'h':'a';S.pen=P;S.st='pens'})}
const penN=s=>S.pen?S.pen[s].filter((v,i)=>v>S.pen[other(s)][i]).length:0,
 // [side, free of penalty] if a coach may give up now, else null
 canCon=()=>{if(!inMatch()||anim||back0!==null||S.con)return null;const s=setSide();if(s){const n=S.p.filter(p=>p.t===s).length+dug()[s].r.filter(p=>!p.sh).length;return n<3?[s,1]:null}
  if(stage()!=='play'||S.over||S.chg||S.air||S.bz||S.ps||S.ho||S.fo||S.su||(S.xu||[]).length)return null;const t=turn();return S.p.some(p=>p.t===t&&p.a)?null:[t,0]},
 concede0=side=>{const c=canCon();if(!c||(side&&side!==c[0]))return false;sel=mode=null;closePop();act(()=>{const s=c[0],w=other(s);S.con=s;S.cnp=c[1];S.sc={h:0,a:0,[w]:Math.max(2,sco(w))};S.over=1;S.st='end';S.er='full';S.dv=0});dopen=false;render();return true},
 stats1=s=>{const o={td:0,cas:0,cp:0,in:0,bk:0,to:S.tm?.[s]?.to||0};for(const[k,e]of Object.entries(S.ev||{}))if(k[0]===s)for(const f of['td','cas','cp','in','bk'])o[f]+=e[f]||0;return o};
// after a conceded match with penalties: the three-upgrade players may walk out
function quitters(t,R0,out){for(const p of[...t.pl])if(!p.star&&!p.jm&&(p.adv||0)>=3){const v=rnd(6);if(v<4){p.dead=1;R0.rows.push([p.i,p.no,p.n,`Quit (${v})`,'dead',spOf(t,p)]);out.push(`${p.n} left the team`)}}}
// ---- mercenaries: a roster player for one match, 30,000 dearer, Loner 4+
const mercs=t=>t.pl.filter(p=>p.merc),mercRoom=(t,P)=>{const on=alive(t).filter(p=>!p.mng&&!p.out&&p.pos===P.n&&!p.jm).length,bg=ROS[t.r].bg,big=P.kw.includes('Big_Guy');return Math.max(0,Math.min(3-mercs(t).length,P.max-on,16-alive(t).length,big&&bg?bg-alive(t).filter(p=>!p.mng&&!p.star!==!p.merc&&posOf(t,p).kw.includes('Big_Guy')).length:9))},
 mercList=t=>ROS[t.r].pos.map(P=>{const n=mercs(t).filter(p=>p.pos===P.n).length;return[P,n,n+mercRoom(t,P)]}).filter(e=>e[2]).map(([P,n,m])=>['mc:'+P.n,'Mercenary '+P.n,P.c+30,m,'Loner 4+',n]),
 mercDo=(t,k,d)=>{const P=ROS[t.r].pos.find(p=>p.n===k.slice(3));if(!P)return;if(d>0){if(mercRoom(t,P)&&P.c+30<=indRoom(t))t.pl.push({...blank(P.n),n:newName(),no:freeNo(t),star:1,merc:1,sk:['LN'],val:30})}else{const p=mercs(t).filter(p=>p.pos===P.n).pop();if(p)t.pl=t.pl.filter(e=>e!==p)}indPay(t);saveT(t)};
// ---- trapdoors: anyone who enters one falls on a 1. Returns text
async function trapFall(X,p){if(!trapOn()||!S.p.includes(p)||!onTrap(p.x,p.y))return'';const x=p.x,y=p.y,v=X.roll();await show(x,y,'Trapdoor 2+',[v],{ok:v>1});X.log.push(`Trapdoor ${nmo(p)}: ${v} ${v>1?'✓':'✗'}`);if(v>1)return'';
 const hb=hasBall(p);await popOff(p,0,'overboard');S.p=S.p.filter(e=>e!==p);if(hb)S.b=null;render();await wait(150);let o=` · ${nmo(p)} falls through a trapdoor, `+await X.hurt(x,y,p,{noarm:1,crowd:1,src:'crowd',raw:1});if(hb)o+=' · '+await X.land(x,y,'drop');return o}
const trapArt=()=>trapOn()?TRAP.map(([x,y])=>{const[c,r]=scr(x,y);return`<g shape-rendering="crispEdges"><rect x="${c+.06}" y="${r+.06}" width=".88" height=".88" fill="#2b1d2e"/><rect x="${c+.12}" y="${r+.12}" width=".35" height=".76" fill="#9c6240"/><rect x="${c+.53}" y="${r+.12}" width=".35" height=".76" fill="#9c6240"/><rect x="${c+.4}" y="${r+.44}" width=".2" height=".12" fill="#f2c230"/></g>`}).join(''):'',
 airArt=()=>{if(!S.air||S.air[2])return'';const[c,r]=scr(S.air[0],S.air[1]);return`<ellipse cx="${c+.5}" cy="${r+.7}" rx=".36" ry=".18" fill="#000" fill-opacity=".45"/><rect x="${c+.05}" y="${r+.05}" width=".9" height=".9" fill="none" stroke="#f2c230" stroke-width=".08" stroke-dasharray=".18 .12"/>`};
// ---- prayers where the coach chooses. L: his players on the pitch
async function prayPick(X,s,v,L,m){if(v===5)L=L.filter(p=>!has(p,'MB'));if(!L.length)return m;const p=L[await X.cell(`${m}: pick a player`,L.map(p=>[p.x,p.y]),1,s)]||L[0];if(v===4)p.av=Math.min(11,p.av+1);else if(!has(p,'MB'))p.sk=[...p.sk,'MB'];return m+' · '+nmo(p)}
async function praySkill(X,s,p,m){const t=teamOf(S.tm[s].id),q=t&&t.pl.find(e=>e.i===p.rid);if(!q)return m;const P=posOf(t,q),A=[...P.a].filter(c=>inCat(t,q,c).length);if(!A.length)return m;const nm=c=>`<b class="wopt">${c}</b>`,c=A.length>1?A[Math.min(A.length-1,await X.pick(`${nmo(p)} trains: pick a group`,A.map(c=>nm(CATN[c])),s))]:A[0],K=inCat(t,q,c),k=K[Math.min(K.length-1,await X.pick(`${nmo(p)}: pick the skill`,K.map(c=>nm(sname(c))),s))]||K[0];
 if(k==='D')p.d=1;else if(k==='G')p.g=1;else if(!has(p,k))p.sk=[...p.sk,k];return m+` · ${nmo(p)} gains ${sname(k)}`}
// ---- a bomb is thrown like a pass: same modifiers, and the other side may intercept it
const bombT=(p,to)=>{const b=R[Math.abs(to[0]-p.x)]?.[Math.abs(to[1]-p.y)],a=BAND[b]?b:'B';return p.pa+BAND[a][1]+(wx(3)?1:0)+(has(p,'NS')?0:mks(p,p.x,p.y))+distp(p,p.x,p.y)-(has(p,'AC')&&(a==='Q'||a==='S')?1:0)-(has(p,'CN')&&(a==='L'||a==='B')?1:0)};
async function bombInt(X,p,x,y,oc){if(!onP(x,y))return null;for(const c of interferer(p,x,y,oc==='accurate'?3:2))if(await X.askP(c.e,`${nmo(c.e)} can try to intercept the bomb on a ${cl(c.T)}+. Try it?`,'Intercept')){if(await X.test({n:`Intercept (${c.e.l}) ${cl(c.T)}+`,T:c.T,b:0,sk:0,nofall:1},c.e.x,c.e.y,{team:false}))return c.e;return null}return null}
// ---- Charge!: the ball stays up until the charge is over, then lands
let airT=0;const airDue=()=>!!(S.air&&!S.chg&&S.tm&&S.st==='play'&&!anim&&!asking&&back0===null&&!pend);
function airCheck(){$('chip').dataset.s=asking&&asking.s||'';if(asking&&asking.opts&&asking.opts.length>4)$('fx').className='pick many';if(airDue()&&!airT)airT=setTimeout(()=>{airT=0;if(airDue()&&!get('bb-run'))airLand()},60)}
async function airLand0(rep){const A=S.air,K0=S.kk,Rc=other(K0),half=x=>Rc==='h'?x<13:x>12,q=S.p.find(p=>p.t===Rc)||S.p[0];if(!A||!q)return;if(!rep||rep.live)runArgs('air');const X=runner(q,rep||null,[],1);X.kick=half;let res='',tb=A[2],to=null;
 if(!tb){res=await X.land(A[0],A[1],'scat');if(!S.b||!half(S.b[0]))tb=1}if(tb)res=await touchBack(X,Rc);X.kick=null;S.air=null;to=S.b||[A[0],A[1]];X.end(`The kick comes down · ${res}`,{nr:1,to});render()}
async function touchBack(X,Rc){S.b=null;const C=S.p.filter(p=>p.t===Rc&&!p.s&&!has(p,'NB'));if(!C.length)return'touchback';const p=C[await X.cell('Touchback: pick who gets the ball',C.map(p=>[p.x,p.y]),0,Rc)]||C[0];S.b=[p.x,p.y];return`touchback to ${nmo(p)}`}
// ---- the plain shoot-out panel
const penHTML=()=>{const w=S.pen.w;return`<h2>${esc(S.tm[w].n)} win ${penN(w)} – ${penN(other(w))}</h2><div class="pens">${S.pen.h.map((h,i)=>{const a=S.pen.a[i];return`<p class="${h===a?'tie':''}"><span class="${h>a?'w':''}">${die(h,h<=a)}</span><span class="${a>h?'w':''}">${die(a,a<=h)}</span></p>`}).join('')}</div>`};
// ---- star rules: two fouls a turn only if one is the Black Gobbo's; Dribl and Drull help each other's stabs too
const SNK='Sneakiest of the Lot',foOK=q=>!S.fn||q.sr===SNK||S.p.some(p=>p.t===q.t&&p.sr===SNK&&p.a&&p.act==='f'),
 sneakP=(X,q,t)=>{if(q.sr!=='A Sneaky Pair'||!S.p.some(p=>p!==q&&p.t===q.t&&p.sr===q.sr&&!p.s&&adj(p,t)))return 0;X.log.push('A Sneaky Pair: +1');return 1};
