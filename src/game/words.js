// ================= few words: what a prompt shows, and (PC) the bubble beside the players it is about
// Rule strings, asking.text, the log and the buttons' textContent stay as they are: only what is drawn changes
let wSpot=null,wKey='',wAt=null,wLeft='';
const wCap=s=>s?s[0].toUpperCase()+s.slice(1):'',wSk=t=>SK.filter(a=>a[1].length>3&&t.includes(a[1])).sort((a,b)=>b[1].length-a[1].length)[0],
 wName=/^(?:\d+|[A-Z])\s[^\s:.]+(?=:| is | can | caught| trains)/,wDice=L=>L.map(n=>bdie(+(Object.keys(BN).find(k=>BN[k]===n)||3))).join(''),
 WHOUR=pxH(['wwwwwww','.w...w.','.wgggw.','..wgw..','...g...','..w.w..','.w.g.w.','.wgggw.','wwwwwww']);
function pxH(R){return`<svg class="whg" viewBox="0 0 7 9" shape-rendering="crispEdges" aria-hidden="true">${R.map((w,y)=>[...w].map((c,x)=>c==='.'?'':`<rect x="${x}" y="${y}" width="1" height="1" fill="${c==='g'?'#F2C230':'currentColor'}"/>`).join('')).join('')}</svg>`}
// a question -> {ic, dice, t, sub, ok, n}. ok 'rr' = re-roll icon on the green button, n = how many are left
function wAsk(a){let t=a.text,m,o={ic:'',dice:'',t:'',sub:'',ok:'',n:''};
 if(t==='Sending')return o;
 const roll=s=>{let k;if(k=/^Rolled (\d)/.exec(s))o.dice=die(+k[1]);else if(k=/^Rolled (.+)$/.exec(s))o.dice=wDice(k[1].split(', '));else if(k=/^(.+?) failed on a (\d)$/.exec(s)){o.t=k[1];o.dice=die(+k[2])}else if(k=/^(.+?) was (\w+) on a (\d)$/.exec(s)){o.t=k[1];o.sub=wCap(k[2]);o.dice=die(+k[3])}else if(k=/^(\w+) fumbled on a (\d)$/.exec(s)){o.t=k[1];o.dice=die(+k[2])}else o.t=s;return o};
 if(m=/^(.*)\. Use a team re-roll\? (\d+) left$/.exec(t)){roll(m[1]);o.ok='rr';o.n=m[2];return o}
 if(m=/^(.*)\. Try Pro on a 3\+\?$/.exec(t)){roll(m[1]);o.ic=skIco('PR');o.t=(o.t?o.t+' · ':'')+'Pro 3+';o.ok='rr';return o}
 if(m=/^(Rolled .+?)\. (.+?): re-roll/.exec(t)){roll(m[1]);const k=wSk(m[2]);o.ic=k?skIco(k[0]):aIco('XS');o.t=m[2];o.ok='rr';return o}
 if(m=/^(Rolled \d) for direction\. (.+?):/.exec(t)){roll(m[1]);o.t=m[2];o.ok='rr';return o}
 if(m=/^Scattered (.+?)\. Bullseye/.exec(t)){o.dice=m[1].split(', ').map(v=>die8(+v)).join('');o.t='Bullseye';o.ok='rr';return o}
 if(m=/^Armour roll (\d)\+(\d) (breaks|holds)\. Old Pro/.exec(t)){o.dice=die(+m[1])+die(+m[2]);o.t='Old Pro 3+';o.sub='Armour '+m[3];o.ok='rr';return o}
 if(/apothecary/.test(t)){o.ic=ico('apo',26);o.t=/knocked out/.test(t)?'KO':/badly hurt/.test(t)?'Badly hurt':wCap((/: (.+?)\. Use/.exec(t)||[])[1]);return o}
 if(m=/bribe\? (\d+)/.exec(t)){o.ic=ico('bribe',26);o.t='Sent off';o.n=m[1];return o}
 if(m=/intercept.* on a (\d)\+/.exec(t)){o.t=`Intercept ${m[1]}+`;return o}
 if(/^Follow up/.test(t)){o.ic=aIco('mv');o.t='Follow up?';return o}
 if(/^(Push |No free square)/.test(t)){o.ic=aIco('bk');o.t='Push';return o}
 if(/^(Attacker|Defender) \(/.test(t))return o;
 if(/^Use the chainsaw/.test(t)){o.ic=aIco('CS');o.t='Chainsaw +3';o.sub='Kick-back 2+';return o}
 if(m=/^(Solid Defence|Quick Snap)/.exec(t)){const n=/(\d+) left/.exec(t);if(n)wLeft=n[1];o.t=m[1]+(wLeft?' '+wLeft:'');return o}
 if(m=/^(High Kick|Touchback)/.exec(t)){o.t=m[1];return o}
 if(/^Pick a square for the ball/.test(t)){o.ic=skIco('SB');o.t='Ball';return o}
 if(/^Pick the second opponent/.test(t)){o.ic=skIco('MU');o.t='Second block';return o}
 if(/caught the bomb/.test(t)){o.ic=aIco('BO');o.t='Throw it on';return o}
 if(m=/^Weather mage rolled (\d+)/.exec(t)){o.t='Weather '+m[1];return o}
 if(/pick (a group|the skill)$/.test(t)&&wName.test(t)){o.t='New skill';return o}
 if(m=/^Ball & Chain: rush.*?(\d)\+/.exec(t)){o.ic=aIco('BC');o.t=`Rush ${m[1]}+`;return o}
 if(m=/^Ball & Chain:.*\((-?\d+) left/.exec(t)){o.ic=aIco('BC');o.t='Way '+(m[1]>0?m[1]:'');return o}
 if(m=/^Kick: re-roll the (\w+)/.exec(t)){o.ic=skIco('KI');o.t=wCap(m[1]);o.ok='rr';return o}
 t=t.replace(wName,'').replace(/^:\s*/,'').replace(/^Both Down\.\s*(\d+ [^:]+: )?/,'');
 const k=wSk(t),h=/^([^:?.]+)[:?.]/.exec(t),nm=k?k[1]:h?h[1]:t;o.ic=k?skIco(k[0]):aIco('XS');o.t=nm+(/−2/.test(t)?' −2':/on a (\d\+)/.test(t)?' '+/on a (\d\+)/.exec(t)[1]:'')+(a.cells||a.opts||/\d\+\??$/.test(t)||nm.endsWith('!')?'':'?');
 // a star player's own rule: nobody knows them all, so one short line says what it does
 if(!k&&!a.cells&&!a.opts&&(m=/^[^:]+:\s*(.+)$/.exec(t)))o.sub=wCap(m[1]);if(/re-roll/.test(t))o.ok='rr';return o}
// what a finished roll leaves on screen: one line
const KOW={2:'Get the Ref · bribe each',3:'Time-out',4:'Solid Defence',5:'High Kick',6:'Cheering Fans',7:'Brilliant Coaching',8:'Weather',9:'Quick Snap',10:'Charge!',11:'Dodgy Snack',12:'Pitch Invasion'},
 wSide=s=>/both teams|red and blue/.test(s)?'both':/\bred\b/.test(s)?'red':/\bblue\b/.test(s)?'blue':'';
function wRes(text){let L=text.split(' · ').filter(s=>s&&!/^(Turnover!|Turn ends)/.test(s)),m;
 if(L[0]==='Kick-off'||L[0]==='The kick comes down'){const s=L.slice(1).join(' · '),tb=/touchback/.test(s)?'Touchback':'';let e='';
  if(m=/^Charge!.*activate (\d+)/.exec(s))e=`Charge! · ${m[1]} players`;else if(/^Get the Ref/.test(s))e=KOW[2];else if(m=/^Time-out.*(forward|back)/.exec(s))e='Time-out · clock '+(m[1]==='back'?'−1':'+1');
  else if(/^Cheering Fans/.test(s))e=`Cheering Fans · ${wSide(s)} +1 assist`;else if(/^Brilliant/.test(s))e=`Brilliant Coaching · ${wSide(s)} +1 re-roll`;else if(m=/^Changing Weather: ([^·]+)/.exec(s))e=m[1].trim();
  else if(m=/^Dodgy Snack.*(locker room|MA and AV)/.exec(s))e='Dodgy Snack · '+(m[1][0]==='l'?'misses drive':'−1 MA, AV');else if(/^Pitch Invasion/.test(s)){const n=(s.match(/stunned/g)||[]).length;e=`Pitch Invasion · ${n} stunned`}else if(m=/^(Solid Defence|Quick Snap|High Kick)/.exec(s))e=m[1];
  return[e,tb].filter(Boolean).join(' · ')||'Ball down'}
 if(/Must bite a Thrall/i.test(text))return'Bite a Thrall';if(/^Stalling/.test(L[0]))return'Stalling · Knocked down';
 const inj=s=>(m=/(armour holds|stunned|knocked out|badly hurt|serious injury|serious|lasting injury|dead|patched up|stays up)/i.exec(s))?wCap(m[1]==='knocked out'?'KO':m[1]):'';
 if(L[0]==='Fell over')return[(L[1]||'').replace(/ .*/,'')+' failed',inj(L.slice(2).join(' · '))].filter(Boolean).join(' · ');
 if(/^Failed to pick up/.test(L[0]))return'Pick-up failed';if(/^Failed to stand/.test(L[0]))return'Can’t stand up';
 if(/^Player down/.test(L[0]))return['Player down',inj(L.slice(1).join(' · '))].filter(Boolean).join(' · ');
 if(/^Both down/.test(L[0]))return['Both down',inj((L.find(s=>/attacker/.test(s))||''))].filter(Boolean).join(' · ');
 if(/ pass$|^Hand-off/.test(L[0])){const s=L.join(' · ');return/intercepted/.test(s)?'Intercepted':/fumbled/.test(s)?'Fumbled':/inaccurate/.test(s)?'Inaccurate':'Not caught'}
 if(/^Foul /.test(L[0]))return[inj(L.slice(1).join(' · ')),/bribe/.test(text)?'Bribed':/sent off|caught|rolled|Scrutiny|referee/i.test(text)?'Sent off':''].filter(Boolean).join(' · ')||'Foul';
 if(m=/^([^:]+): distracted, activation over/.exec(L[0]))return m[1]+' · Distracted';if(/^Took root/.test(L[0]))return'Rooted';if(/^Unchannelled/.test(L[0]))return'Unchannelled Fury';
 return L.slice(0,3).map(s=>wCap(s)).join(' · ')}
// nothing to say after a success: dice and pitch have shown it
const wQuiet=(t,o)=>!o.turn&&!o.nr&&!/must bite|Give and Go|refuses|must block/.test(t)&&(!!o.blk||!!o.pass||!!o.foul||/^(Made it!|Stood up|Secured the ball)/.test(t)),
 // the box that shows a roll: what is being rolled, then how it came out
 wLab=(l,note,done)=>{l=l.replace(/^Block · .*/,'').replace(/^Kick deviates$|^Distance$/,'Kick').replace(/^Kick-off event$/,done&&note?'':'Kick-off').replace(/ \([^)]*\)/,'');if(!done&&!note)return esc(l);if(!note)return esc(l);
  if(note==='Team re-roll')return esc(l)+ico('rr',18);if(/ re-roll$/.test(note)){const k=wSk(note);return esc(l)+(k?skIco(k[0]):'')+ico('rr',18)}
  if(/ squares/.test(note))return'Kick '+esc(note.replace(/ squares.*/,''));if(/^Injury/.test(l))note=note.replace(/,.*/,'').replace('Knocked out','KO');if(/^(Armour|Injury|Casualty|Weather|Lasting)/.test(l)||!l)return esc(wCap(note));const k=wSk(note);return esc(l)+(l?' ':'')+(k&&note===k[1]?skIco(k[0]):'· '+esc(note))};
// ---- where the bubble goes: in pitch pixels. main: the square the hand is on; hard: squares that must stay in sight; soft: [x,y,weight]
function wPlace(w,h,main,hard,soft,key){const B=$('board'),W=B.clientWidth,H=B.clientHeight,c=W/cols(),R=([x,y])=>{const[a,b]=scr(x,y);return[a*c,b*c-.26*c,(a+1)*c,(b+1)*c]},ov=(p,q)=>Math.max(0,Math.min(p[2],q[2])-Math.max(p[0],q[0]))*Math.max(0,Math.min(p[3],q[3])-Math.max(p[1],q[1]))/(c*c);
 const pad=p=>[p[0]-9,p[1]-6,p[2]+9,p[3]+9],Hd=hard.map(p=>pad(R(p))),hs=new Set(hard.map(String)),Sf=[...S.p.filter(p=>!hs.has(p.x+','+p.y)).map(p=>[R([p.x,p.y]),p.s?2:3]),...soft.map(([x,y,v])=>[R([x,y]),v])];if(S.b&&!at(...S.b))Sf.push([R(S.b),6]);
 const m=R(main),mx=(m[0]+m[2])/2,my=(m[1]+m[3])/2,g=c/3;let best=null;
 for(let y=8;y<=H-h-8;y+=g)for(let x=8;x<=W-w-8;x+=g){const r=[x,y,x+w,y+h],dx=Math.max(r[0]-mx,0,mx-r[2]),dy=Math.max(r[1]-my,0,my-r[3]),d=Math.hypot(dx,dy)/c;if(d>9)continue;let k=d*1.1+Math.max(0,d-2.2)*5+Math.abs((r[0]+r[2])/2-mx)/c*.12+(r[1]>my?.5:0);
  if(wAt&&wAt.key===key)k+=Math.min(2,(Math.abs(wAt.x+wAt.w/2-x-w/2)+Math.abs(wAt.y-y))/c*.35);
  for(const q of Hd){const v=ov(r,q);if(v)k+=40+v*60}if(best&&k>=best.k)continue;for(const[q,v]of Sf){const e=ov(r,q);if(e>.02)k+=v*(.35+e)}if(!best||k<best.k)best={x,y,k}}
 return best||{x:Math.max(4,(W-w)/2),y:4,k:999}}
const fxHome=()=>{const f=$('fx'),b=$('board');if(f.parentNode!==b)b.insertBefore(f,$('lb'))},
 // a roll on the pitch (PC): beside the player, not on him or his opponent
 wShow=(x,y)=>{wSpot=[x,y];if(!wide())return;const f=$('fx'),q=mode&&S.p.find(p=>p.id===mode.id),h=[[x,y]];if(q&&near(q,x,y,3))h.push([q.x,q.y]);const p=wPlace(f.offsetWidth+34,f.offsetHeight,[x,y],h,[],'a'+(q?q.id:''));wAt={key:'a'+(q?q.id:''),x:p.x,y:p.y,w:f.offsetWidth+34};f.style.left=p.x+'px';f.style.top=p.y+'px';f.style.translate='none'};
function wordsR(){const C=$('chip'),T=$('chipT'),ok=$('chipOk'),X=$('chipX'),fx=$('fx'),desk=wide(),m=mode,q=m&&S.p.find(p=>p.id===m.id);for(const k of['bub','lin','mut','few'])C.classList.remove(k);if(!asking&&!anim)wLeft='';
 if(!m){wKey='';C.style.left=C.style.top='';if(!anim)wSpot=null;return}if(asking&&$('tst').className)$('tst').hidden=true;
 const s=askSide(),opp=!!s&&s!==(anim?runT():turn()),wt=!!(asking&&asking.wait);let o={ic:'',dice:'',t:'',sub:'',ok:'',n:''},main=null,hard=[],soft=[],key='';
 if(asking){o=wAsk(asking);key='q'+fxAskT;const cs=asking.cells||[];if(mark)main=mark;else if(wSpot&&!cs.length)main=wSpot;if(cs.length&&cs.length<10){hard=cs.map(c=>[...c]);main=wSpot&&cs.some(c=>near({x:c[0],y:c[1]},...wSpot,2))?wSpot:cs[0]}else if(cs.length)main=null;if(main){hard.push(main);if(q)hard.push([q.x,q.y]);if(wSpot&&near({x:wSpot[0],y:wSpot[1]},main[0],main[1],3))hard.push(wSpot)}}
 else if(m.t==='anim')C.classList.add('mut');
 else if(m.t==='result'){o.t=wRes(m.text);if(m.pk||m.rp){if(o.sub=m.log.join(' · '),!o.t)o.t=m.text}else{const p=q||wSpot&&{x:wSpot[0],y:wSpot[1]};main=/^(Kick-off|The kick)/.test(m.text)&&S.b?S.b:p?[p.x,p.y]:S.b;if(main)hard=[main];key='r'+m.text}T.title=m.text}
 else if(q){const G=()=>gates(q).map(g=>g.n),R2=()=>q.act==='z'&&(q.u||0)>=mvs(q).ma?['Rush '+(has(q,'DR')?3:2)+'+']:[];if(m.to){main=m.to;hard=[[q.x,q.y],m.to]}key=m.t+m.id+m.to;
  if(m.t==='move'){if(m.to){const n={};for(const x of rolls(q,m.segs,m.base||0).list)n[x.n]=(n[x.n]||0)+1;o.t=sec&&!onBall()?'':Object.entries(n).map(([k,v])=>k+(v>1?' ×'+v:'')).join(' · ');soft=m.segs.flat().map(p=>[p[0],p[1],7]);if(sec&&!onBall()){o.ic=aIco('su')}}
   else if(m.jump)o.t='Jump';else{const v=mvs(q),u=m.spent||0;o.ic=sec?aIco('su'):'';o.t=`<i class="sqw"></i>${Math.max(0,v.ma-u)}<i class="sqw y"></i>${Math.max(0,Math.min(v.rush,v.ma+v.rush-u))}`;o.h=1}}
  else if(m.t==='block'){if(m.to){const t=at(...m.to),d=t&&dice(q,t);if(d)o.t=`${d[0]} v ${d[1]}`;o.sub=[...R2(),...G()].join(' · ')}else{o.ic=aIco('bk');o.t='Block'}}
  else if(m.t==='btarget'){o.ic=aIco('bz');o.t='Blitz'}
  else if(m.t==='foul'){o.ic=aIco('fo');const t=m.to&&at(...m.to);if(t){const n=assists(q,t,1)-assists(t,q,2);o.t=`${t.av}+`+(n?` · ${n>0?'+':'−'}${Math.abs(n)}`:'');o.sub=G().join(' · ')}else o.t='Foul'}
  else if(m.t==='pass'){const I=m.can&&m.to&&passInfo(q,m.to);if(I){const c=I.c?`Catch ${cl(I.cT)}+`:'';o.t=I.hand?c:[I.hm?'Hail Mary':`Pass ${cl(I.T)}+`,c].filter(Boolean).join(' · ');o.sub=[I.it?`Intercept ${cl(I.it.T)}+`:'',...G()].filter(Boolean).join(' · ')}else{o.ic=aIco(m.can?q.act==='h'?'ho':'ps':'pr');o.t=m.can?q.act==='h'?'Hand-off':'Pass':'Range'}}
  else if(m.t==='spec'){o.ic=aIco(m.k);o.t=m.k==='BI'?'Bite':m.k==='XS'?q.sr:sname(m.k);o.sub=m.to?G().join(' · '):'';}
  else if(m.t==='kick'){o.t='Kick';main=null}}
 T.innerHTML=`${s?`<span class="wfl">${Rooms.flag(teamOf(S.tm[s].id)||S.tm[s])}</span>`:''}${wt?WHOUR:''}${o.ic?`<span class="wic">${o.ic}</span>`:''}${o.dice?`<span class="wdi">${o.dice}</span>`:''}<span class="wtx">${s&&(opp||N.on&&s!==N.me)?`<small class="wnm ${s}">${esc(S.tm[s].n)}</small>`:''}${o.t?`<b>${o.h?o.t:esc(o.t)}</b>`:''}${o.sub?`<span class="sub">${esc(o.sub)}</span>`:''}</span>`;
 if(!T.title||m.t!=='result')T.title=asking?asking.text:'';T.classList.toggle('long',o.t.length>24&&!o.h);T.setAttribute('aria-label',T.title);
 // green tick, cream cross. The words stay in the buttons for screen readers and keys
 const w=X.textContent;X.classList.toggle('wx',w!=='Now');X.setAttribute('aria-label',w);ok.className=o.ok==='rr'?'wrr':'wk';ok.dataset.n=o.n;ok.setAttribute('aria-label',ok.textContent+(o.n?` (${o.n} left)`:''));ok.title=ok.textContent;X.title=w;
 if(!desk)C.style.left=C.style.top='';if(!desk||m.t==='anim'&&!asking)return;
 const pd=fx.className.startsWith('pick')||fx.className==='pre';if(asking&&!pd)fx.hidden=true;
 const B=main&&back0===null;if(B&&pd&&!fx.hidden){if(asking&&asking.opts)for(const e of T.querySelectorAll('.wdi'))e.remove();C.insertBefore(fx,ok);fx.style.cssText=''}
 if(!B){C.style.left=C.style.top='';if(m.t!=='result'&&!(asking&&asking.opts))C.classList.add('lin');wKey='';if(asking&&asking.opts){C.insertBefore(fx,ok);fx.style.cssText=''}return}
 C.classList.add('bub');if(fx.parentNode===C&&fx.classList.contains('many'))C.classList.add('few');
 const b=$('board').getBoundingClientRect(),cw=C.offsetWidth,ch=C.offsetHeight,k=key+'|'+cw+'x'+ch+'|'+b.x+','+b.y+','+b.width;if(k!==wKey){const a='a'+(q?q.id:''),p=wPlace(cw,ch,main,hard,soft,a);wKey=k;wAt={key:a,x:p.x,y:p.y,w:cw}}C.style.left=b.x+wAt.x+'px';C.style.top=b.y+wAt.y+'px'}
// ---- small pictures for the match menu
const WMI={snd:['...w....w..','..ww.....w.','wwww..w..w.','wwww...w.w.','wwww...w.w.','wwww..w..w.','..ww.....w.','...w....w..'],mut:['...w.......','..ww.r...r.','wwww..r.r..','wwww...r...','wwww..r.r..','wwww.r...r.','..ww.......','...w.......'],dug:['...........','nnnnnnnnnnn','n.........n','n.ss...ss.n','n.rr...rr.n','nnnnnnnnnnn','.o.......o.','.o.......o.'],log:['.wwwwww....','w......w...','w..w...w.w.','w..w..wwwww','w..www..www','w........w.','w......w...','.wwwwww....'],help:['..ggggg....','.gg...gg...','......gg...','.....gg....','....gg.....','....gg.....','...........','....gg.....'],opt:['ww.gg.wwwww','...gg......','wwwwwww.gg.','........gg.','w.gg.wwwwww','..gg.......'],con:['oo.........','oowwwwwww..','oowwwwwwww.','oowwwwwww..','oowwwwww...','oo.........','oo.........','oo.........'],home:['.....w.....','....www....','...wwwww...','..wwwwwww..','.wwwwwwwww.','..ww...ww..','..ww...ww..','..ww...ww..'],claim:['.ggggggggg.','gggggggggwg','g.ggggggg.g','.gggggggg..','...ggggg...','.....g.....','...ooooo...']},
 wMi=k=>`<span class="wmi"><svg viewBox="0 0 11 ${WMI[k].length}" shape-rendering="crispEdges" aria-hidden="true">${pxR(WMI[k],c=>SPAL[c]||'#fff')}</svg></span>`;
