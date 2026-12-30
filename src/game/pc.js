// ================= looking without touching: rosters, player cards, what the mouse is over, keys
// Nothing here writes to S, mode, sel or a question. Keys press the same buttons as the mouse, so every guard still holds
var pcP=null,pcR0=null,rsO='',rsC=0,pcHx='',pcPul=0;
const RSM=(c,g)=>`<svg class="rm" viewBox="0 0 20 20" role="img" aria-label="${c}"><circle cx="10" cy="10" r="9" fill="#14181a" stroke="#fff" stroke-width="1.6"/>${g}</svg>`,
 RSI={p:RSM('Prone','<path d="M5.5 8l4.5 5 4.5-5" fill="none" stroke="#ffb02e" stroke-width="2.8"/>'),s:RSM('Stunned','<path d="M10 4.2l1.7 3.9 4.2.4-3.2 2.8 1 4.1L10 13.2l-3.7 2.2 1-4.1-3.2-2.8 4.2-.4z" fill="#ffe14d"/>'),z:RSM('Distracted','<circle cx="10" cy="10" r="4.6" fill="none" stroke="#ff5a5f" stroke-width="2"/><path d="M6.6 13.4L13.4 6.6" stroke="#ff5a5f" stroke-width="2"/>'),d:RSM('Has acted','<path d="M5.5 10.5l3 3 6-7" fill="none" stroke="#cfd6d2" stroke-width="2.6"/>')},
 RSS=[['','Pitch'],['r','Bench'],['k','KO'],['c','Hurt'],['s','Off']],
 pcAny=id=>S.p.find(p=>p.id===id)||(full2()?dfind(id)?.p:null)||null,
 pcSt=p=>[['MA',p.ma],['ST',p.st],['AG',p.ag+'+'],['PA',p.pa>6?'–':p.pa+'+'],['AV',p.av+'+']],
 pcRec=p=>{const t=S.tm&&teamOf(S.tm[p.t]?.id);return t&&t.pl.find(e=>e.i===p.rid)},
 // his name, or the position when the name only repeats it
 pcNm=p=>{const n=p.n||p.pn||K[p.k][0],b=n.replace(/ \d+$/,'');return p.pn&&p.pn.startsWith(b)?p.pn:n},
 pcFig=(p,z)=>{const t=S.tm&&teamOf(S.tm[p.t]?.id),q=pcRec(p),L=t&&Rooms.pc.fig(t,q||{...blank(p.pn),sp:p.sp},p.sp);if(L&&z===2&&L.w>31)z=62/L.w;return L?`<i style="width:${L.w*z}px;height:${L.h*z}px;background:url(${L.u}) 0 0/100% 100%;image-rendering:pixelated"></i>`:''},
 pcSk=p=>SK.filter(a=>a[0]!=='XS'&&has(p,a[0])),
 pcPar=(p,c)=>c==='LN'?` ${p.ln||4}+`:c==='BU'?` ${p.bl||3}+`:c==='AN'&&p.an?` ${p.an}`:c==='HA'&&p.hk?` ${p.hk}`:'';
function pcRow(p,b){const s=b?'':(p.s===2?RSI.s:p.s===1?RSI.p:'')+(p.z?RSI.z:'')+(p.a===2?RSI.d:''),k=pcSk(p);
 return`<button class="rsr${b?' out':''}" data-rs="${p.id}" title="${esc(pcNm(p))}"><b>${esc(p.l)}</b><span class="rsf">${pcFig(p,1.5)}</span><span class="rsn"><em>${esc(pcNm(p))}</em>${!b&&hasBall(p)?`<span class="rsb" role="img" aria-label="Has the ball">${ballSvg}</span>`:''}${s}</span><span class="rst5">${pcSt(p).map(e=>`<i>${e[1]}</i>`).join('')}</span><span class="rsk">${p.sr?skIco('XS'):''}${k.slice(0,k.length>3?2:3).map(a=>skIco(a[0])).join('')}${k.length>3?`<u>+${k.length-2}</u>`:''}</span></button>`}
function pcList(t){const D=dug()[t],by=(a,b)=>(parseInt(a.l)||99)-(parseInt(b.l)||99),st=`<span class="rst5">${['MA','ST','AG','PA','AV'].map(e=>`<i>${e}</i>`).join('')}</span>`;let first=1;
 return RSS.map(([b,n])=>{const L=(b?D[b]:S.p.filter(p=>p.t===t)).slice().sort(by);if(!L.length)return'';const h=`<div class="rsh"><b>${n} ${L.length}</b>${first?st:''}</div>`;first=0;return`<div class="rsg">${h}${L.map(p=>pcRow(p,b)).join('')}</div>`}).join('')}
function pcCard(p){const r=pcRec(p),nm=pcNm(p),st=[p.pn&&p.pn!==nm?p.pn:'',['','Prone','Stunned'][p.s||0],p.z?'Distracted':'',p.rt?'Rooted':'',p.ni?`Niggling ×${p.ni}`:''].filter(Boolean).join(' · ');
 return`<div class="cd2 ${p.t}" data-cp="${p.id}"><span class="cf2">${pcFig(p,2)}</span><div class="cn2"><b>${esc(p.l)}</b><strong>${esc(nm)}</strong>${st?`<span>${esc(st)}</span>`:''}</div><dl>${pcSt(p).map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><div class="ck2">${p.sr?`<button data-ck="XS">${skIco('XS')}<span>${esc(p.sr)}</span></button>`:''}${pcSk(p).map(a=>`<button data-ck="${a[0]}" aria-label="${esc(a[1])}">${skIco(a[0])}<span>${esc(a[1]+pcPar(p,a[0]))}</span></button>`).join('')}</div><p class="ct2" hidden></p></div>`}
const pcSet2=(e,h)=>{if(e.pcH===h)return;const y=e.scrollTop;e.pcH=h;e.innerHTML=h;e.scrollTop=y};
// ---- the highlighted player: the selection's gold outline, on its own layer, so the match never knows
const rhl=Object.assign(document.createElement('div'),{id:'rhl',hidden:true}),hr=document.createElementNS('http://www.w3.org/2000/svg','svg');hr.id='hr';hr.setAttribute('preserveAspectRatio','none');$('board').append(hr,rhl);
const rsp=Object.assign(document.createElement('div'),{id:'rsp',hidden:true}),rspc=Object.assign(document.createElement('div'),{id:'rspc',hidden:true});$('fit').after(rsp,rspc);
const rtb=['h','a'].map(t=>{const b=document.createElement('button');b.className='rtb';b.dataset.rt=t;b.hidden=true;document.querySelector('header').append(b);return b});
function pcCards(){if(!full2()||Rooms.isOpen())return;const w=wide(),q=mode&&S.p.find(p=>p.id===mode.id)||S.p.find(p=>p.id===sel),t2=mode&&mode.to&&at(...mode.to),mk=asking&&mark&&at(...mark),pk=pcP!==null&&pcAny(pcP);
 if(w)for(const t of['h','a'])$(t==='h'?'pcH':'pcA').pcD=(p=>{pcSet2($(t==='h'?'pcH':'pcA'),p?pcCard(p):'');return p&&p.id})([hovT&&pcAny(hovT.id),pk,mk,t2,q].find(p=>p&&p.t===t));
 for(const e of document.querySelectorAll('.rsr')){const id=+e.dataset.rs;e.classList.toggle('on',id===pcP);e.classList.toggle('lit',!!hovT&&hovT.id===id)}
 for(const e of document.querySelectorAll('.sdb [data-did]')){const id=+e.dataset.did;e.classList.toggle('rsd',id===pcP||id===pcR0)}
 const id=pcR0??pcP,p=id!==null&&S.p.find(p=>p.id===id);rhl.hidden=!p||back0!==null&&!S.p.includes(p);if(p){const[c,r]=scr(p.x,p.y);rhl.style.cssText=`left:${c*100/cols()}%;top:${r*100/rows()}%;width:${100/cols()}%;height:${100/rows()}%`;if(pcPul&&pcPul!==rhl.pul){rhl.pul=pcPul;rhl.classList.remove('pul');void rhl.offsetWidth;rhl.classList.add('pul')}}
 // phone: the card stands at the far end of the pitch from him
 const s=!w&&rsC&&pk&&!rsO;rspc.hidden=!s;if(s){const c=$('chip');rspc.style.setProperty('--rq',(c.classList.contains('opp')&&!c.hidden?c.offsetHeight:0)+'px');pcSet2(rspc,pcCard(pk));const r=p?scr(p.x,p.y)[1]/rows():0;rspc.className=(p?(document.body.classList.contains('flip')?1-r:r):0)<.5?'lo':'hi'}}
function pcR(){const on=full2()&&!Rooms.isOpen(),w=wide();document.body.classList.toggle('rsa',on&&anim);if(!on||w){rsO='';rsC=0}if(!on){pcP=pcR0=null;hovT=null;rhl.hidden=rspc.hidden=rsp.hidden=true;for(const b of rtb)b.hidden=true;document.body.classList.remove('rso');pcHov();return}
 if(pcP!==null&&!pcAny(pcP))pcP=null;
 if(w)for(const t of['h','a'])pcSet2($(t==='h'?'rsH':'rsA'),pcList(t));
 {const T=$('tp'),x=T.offsetLeft,W=T.offsetWidth;rtb.forEach((b,i)=>{b.hidden=w;b.setAttribute('aria-label',S.tm[b.dataset.rt].n+': players');b.style.left=(i?x+W-62:x)+'px'})}
 rsp.hidden=!rsO;document.body.classList.toggle('rso',!!rsO);
 if(rsO){const c=$('chip');rsp.style.setProperty('--rq',(c.classList.contains('opp')&&!c.hidden?c.offsetHeight:0)+'px');pcSet2(rsp,`<div class="rsw ${rsO}"><div class="rtt">${['h','a'].map(t=>`<button data-rt="${t}" class="${t}" aria-pressed="${t===rsO}">${Rooms.flag(teamOf(S.tm[t].id)||S.tm[t])}<b>${esc(S.tm[t].n)}</b></button>`).join('')}</div><div class="rsl">${pcList(rsO)}</div></div>`)}
 if(w){[...$('lim').children].forEach((b,i)=>{b.title=b.title.replace(/ \(\d\)$/,'')+` (${i+1})`});$('end').title='End turn (E)';$('tback').title='Back in time (←)';$('tfwd').title='Forward in time (→)';$('chipOk').title='Enter';$('chipX').title='Esc'}
 pcCards();pcHov()}
const pcPick=id=>{pcP=id;pcPul=performance.now();rsC=!wide()&&id!==null?1:0;if(id!==null)rsO='';pcR();if(id!==null)document.querySelector(`.rst [data-rs="${id}"]`)?.scrollIntoView({block:'nearest'})},
 pcShut=()=>{if(!rsO&&!rsC)return 0;if(rsC)pcP=null;rsO='';rsC=0;pcR();return 1};
// right click, or a click on an opponent: the card in his column instead of one over the pitch
function pcPin(q){if(!wide()||!full2()||setSide()===q.t)return 0;closePop();pcPick(q.id);return 1}
addEventListener('click',e=>{const P=e.composedPath(),f=k=>P.find(n=>n.dataset&&n.dataset[k]!==undefined);let b;if(Rooms.isOpen())return;
 if(b=f('rs')){const id=+b.dataset.rs;pcPick(pcP===id&&wide()?null:id)}
 else if(b=f('rt')){const t=b.dataset.rt;rsO=rsO===t&&b.className==='rtb'?'':t;rsC=0;pcR()}
 else if(b=f('ck')){pcTx(b,!b.classList.contains('on'))}
 else if(P.includes(rspc)){rsC=0;rsO=pcAny(pcP)?.t||'h';pcR();rsp.querySelector(`[data-rs="${pcP}"]`)?.scrollIntoView({block:'center'})}
 else if(e.target===rsp){rsO='';pcR()}});
// the pitch is touched: the outline has done its job. The touch itself goes on to the match
for(const z of[$('board'),shade])z.addEventListener('pointerdown',()=>{if(pcP!==null){pcP=null;rsC=0;pcCards()}},true);
const pcTx=(b,on)=>{const c=b.closest('.cd2'),t=c.querySelector('.ct2'),k=b.dataset.ck,p=pcAny(+c.dataset.cp);for(const x of c.querySelectorAll('[data-ck]'))x.classList.toggle('on',on&&x===b);t.hidden=!on;if(on)t.textContent=k==='XS'?SKM.get('XS')?.[3]||'':SKM.get(k)[3]};
for(const k of['pcH','pcA']){$(k).addEventListener('pointerover',e=>{const b=e.target.closest('[data-ck]');if(b&&e.pointerType==='mouse')pcTx(b,true)});$(k).addEventListener('pointerout',e=>{const b=e.target.closest('[data-ck]');if(b&&e.pointerType==='mouse')pcTx(b,false)})}
for(const k of['rsH','rsA']){$(k).addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const b=e.target.closest('.rsr'),id=b?+b.dataset.rs:null;if(id!==pcR0){pcR0=id;pcCards()}});$(k).addEventListener('pointerleave',()=>{pcR0=null;pcCards()})}
// ---- hover on the pitch: the route and the rolls a click would bring. No chances, by the client's wish
let hvX=null;const HT=(x,y,n,g,c)=>{const f=Math.max(.46,15.5/c),h=f*1.12,w=f*(.5+.62*n.length);return`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" fill="${g}" stroke="#14181a" stroke-width=".06"/><text x="${x}" y="${y+f*.36}" font-size="${f}" font-weight="800" text-anchor="middle" fill="#14181a">${n}</text>`};
function pcHov(){let s='';const q=wide()&&mode&&!anim&&!asking&&back0===null&&S.p.find(p=>p.id===mode.id),c=PCG?.c||30,W='#fffdf2',G='#f2c230';
 if(q&&hvX&&!$('hov').hidden||q&&mode.to){const[x,y]=hvX&&!$('hov').hidden?hvX:mode.to,o=at(x,y),ctr=(x,y)=>{const[a,b]=scr(x,y);return[a+.5,b+.5]};
  if(mode.t==='move'&&!mode.jump){const og=mode.to||[q.x,q.y],nw=!o&&!(x===og[0]&&y===og[1])&&reach(q,og[0],og[1],mode.spent||0).has(x+','+y)&&best(q,og[0],og[1],mode.spent||0,x,y,mode.segs,mode.base||0),all=nw?(mode.segs||[]).concat([nw.path]):mode.to?mode.segs:[];
   if(all.length){const U=rules(q),P=all.flatMap((g,n)=>n?g.slice(1):g),pt=P.map(e=>ctr(e[0],e[1]));let cum=mode.base||0;
    if(nw){const d='M'+pt.map(e=>e.join(' ')).join('L');s+=`<path d="${d}" fill="none" stroke="#14181a" stroke-width=".24" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width=".11" stroke-linejoin="round"/>`}
    for(let i=1;i<P.length;i++){const[X,Y,j]=P[i],[a,b]=P[i-1],pc=cum;cum+=j?2:1;const L=U.edge(a,b,X,Y,j,pc,cum).map(r=>[(r.n.match(/(\d\+)$/)||[])[1],/^Rush/.test(r.n)]).filter(r=>r[0]),h=Math.max(.46,15.5/c)*1.12;L.forEach(([n,ru],k)=>{s+=HT(pt[i][0],pt[i][1]+(k-(L.length-1)/2)*h,n,ru?G:W,c)})}}
   if(!mode.to&&!mode.mv&&o&&o.t!==q.t&&!q.z&&!mode.fr&&!sec&&(!q.s||has(q,'JU')&&q.s===1&&!q.a)&&blockable(q,o)&&(!q.a||q.act==='z'&&!q.bk&&o.id===q.bt))s+=pcDice(q,o)}
  else if(mode.t==='block'&&!mode.to&&o&&blockable(q,o)&&(q.act!=='z'||o.id===q.bt))s+=pcDice(q,o);
  else if(mode.t==='pass'&&mode.can){const I=passInfo(q,[x,y]);if(I&&!(x===q.x&&y===q.y)){const A=ctr(q.x,q.y),B=ctr(x,y);s+=mode.to&&mode.to[0]===x&&mode.to[1]===y?'':`<path d="M${A.join(' ')}L${B.join(' ')}" stroke="#14181a" stroke-width=".24"/><path d="M${A.join(' ')}L${B.join(' ')}" stroke="#fff" stroke-width=".11" stroke-dasharray=".35 .25"/>`;if(!I.hand)s+=HT(...A,cl(I.T)+'+',W,c);if(I.c)s+=HT(...B,cl(I.cT)+'+',W,c);if(I.it)s+=HT(...ctr(I.it.e.x,I.it.e.y),cl(I.it.T)+'+','#ff9a90',c)}}}
 if(hr.pcH===s)return;hr.pcH=s;hr.setAttribute('viewBox',`0 0 ${cols()} ${rows()}`);hr.innerHTML=s}
const pcDice=(q,o)=>{const[A,D]=dice(q,o),n=A===D?1:Math.max(A,D)>2*Math.min(A,D)?3:2,red=A<D,[a,b]=scr(o.x,o.y),z=.8,y=b>1?b-z-.35:b+1.1,x0=Math.min(Math.max(a+.5-n*z/2,0),cols()-n*z);let s='';for(let i=0;i<n;i++)s+=`<svg x="${x0+i*z}" y="${y}" width="${z*.94}" height="${z*.94}" viewBox="0 0 15 15">${bdie(6).replace(/^<svg[^>]*>|<\/svg>$/g,'')}${red?'<rect x="1" y="1" width="13" height="13" fill="none" stroke="#d0202c" stroke-width="2"/>':''}</svg>`;return s};
{let raf=0;for(const z of[$('board'),shade])z.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!wide())return;const[x,y]=pos(e),i=int(x,0,25)&&int(y,0,14);if(i&&hvX&&hvX[0]===x&&hvX[1]===y)return;hvX=i?[x,y]:null;const o=i&&at(x,y)||null,ch=(hovT&&hovT.id)!==(o&&o.id);hovT=o;if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(ch||hovT!==o)pcCards();pcHov()})});
 for(const z of[$('board'),shade])z.addEventListener('pointerleave',()=>{hvX=null;if(hovT){hovT=null;pcCards()}pcHov()})}
// ---- keys, on a PC
let tzK=null;const pcSee=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&!e.disabled,
 pcMine=()=>!N.on||N.can(),
 pcNext=d=>{const L=S.p.filter(p=>p.t===turn()&&!p.a&&canGo(p)).sort((a,b)=>(parseInt(a.l)||99)-(parseInt(b.l)||99));if(!L.length)return;const c=mode&&mode.t!=='result'?mode.id:sel??pcNext.id,l=pcNext.l&&S.p.find(p=>p.id===c)?parseInt(S.p.find(p=>p.id===c).l)||99:d>0?-1:1e3,n=d>0?L.find(p=>(parseInt(p.l)||99)>l)||L[0]:[...L].reverse().find(p=>(parseInt(p.l)||99)<l)||L[L.length-1];pcNext.id=n.id;pcNext.l=1;arm=null;mode=null;sel=null;pcP=null;closePop();if(!autoSel(n))otherMenu(n)};
addEventListener('keydown',e=>{if(Rooms.isOpen())return;if(e.repeat&&/^(Enter|Escape| )$/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();return}if(e.key==='Escape'&&(rsO||rsC||pcP!==null)&&!asking&&!mode){pcP=null;rsO='';rsC=0;pcR()}},true);
addEventListener('keydown',e=>{if(Rooms.isOpen()||!wide()||!full2()||ckP||e.ctrlKey||e.metaKey||e.altKey||e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const k=e.key,K1=k.toLowerCase(),tab=e.target.closest?.('#rsp,.rst,.pcc,#pop,#ptab,#menu,#sbar');
 if(k===' '&&!tab){e.preventDefault();if(N.on&&!N.can()&&!(asking&&!asking.wait))return;if(asking||mode?.to)$('chipOk').click();else if(mode&&mode.t==='result')$('chipX').click();return}
 if(asking){if(asking.opts&&!asking.wait&&/^[1-3]$/.test(k)&&performance.now()-fxAskT>($('chip').classList.contains('opp')?600:250))$('fx').querySelectorAll('button')[+k-1]?.click();return}
 if(K1==='m'){muteT();return}
 if(k==='ArrowLeft'||k==='ArrowRight'){const b=$(k==='ArrowLeft'?'tback':'tfwd');if(!tab&&!b.disabled&&pcSee(b)){e.preventDefault();b.click()}return}
 if(K1==='t'){if(tzK===null){tzK=tz;tz=other(N.on?N.me:turn());drawOver()}return}
 if(anim||back0!==null||stage()!=='play'||!Pp.hidden)return;
 if(k==='Tab'){if(tab||!pcMine())return;e.preventDefault();document.activeElement?.blur?.();pcNext(e.shiftKey?-1:1);return}
 if(/^[1-6]$/.test(k)){const b=$('lim').children[+k-1];if(pcSee(b)&&(!mode||mode.t==='move'&&!mode.to||mode.t==='result'))b.click();return}
 if(K1==='e'&&pcMine()&&pcSee($('end'))&&(!mode||mode.t==='result')){if(mode){mode=sel=null;render()}$('end').click()}});
const tzUp=()=>{if(tzK===null)return;tz=tzK;tzK=null;drawOver()};addEventListener('keyup',e=>{if(e.key.toLowerCase()==='t')tzUp()});addEventListener('blur',tzUp);
// a clicked button must not stay in focus, or the next Space would press it again
addEventListener('click',e=>{if(wide()&&!Rooms.isOpen()&&e.detail>0){const a=document.activeElement;if(a&&a.tagName==='BUTTON'&&!a.closest('#pop'))a.blur()}});
