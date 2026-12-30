// ================= quick match and help (inside Rooms, after views.js)
root.querySelector('style').append(`
#app.v-quick,#app.v-help{width:100%}.mb .li{width:30px;height:30px;flex:none;display:block}.mb .li svg{width:30px;height:30px;display:block}
.spk.hlp{right:72px;font-size:26px;font-weight:800}.qk{display:grid;grid-template-columns:1fr 1fr;flex:none;gap:0}.qk button{min-height:86px;color:#fff;display:grid;align-content:center;justify-items:center;gap:8px;font-size:18px;font-weight:800;padding:8px}.qk .h{background:#A92A2C}.qk .a{background:#2459AD}.qk span{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700}.qk .i{--u:2px}
.hp{background:#F6E7C1;padding:14px 12px;border-bottom:var(--u) solid #A56F42}.hp h2{font:600 22px/1 Pix,Read,sans-serif;margin-bottom:10px}.hp ul{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:10px 8px}.hp li{display:grid;grid-template-columns:46px 1fr;gap:9px;align-items:center;font-size:16px;line-height:18px;font-weight:700}.hp li small{display:block;font-size:14px;font-weight:500}
.hp .p{width:46px;height:46px;display:grid;place-items:center;background:#2B1D2E;position:relative}.hp .p>svg{width:32px;height:32px;display:block}.hp .p.g{background:#54883d}.hp .p.g>span,.hp .p .sp{--u:1.6px}.hp .p.w{background:#a9c79c}.hp .p.y{background:#b9a832}
@media (min-width:900px){.hp ul{grid-template-columns:repeat(3,1fr)}}`);
let qk={h:'',a:''},qi=0,helpM=1;const QO=()=>{const L=BD.quickR;return L[(qi++)%L.length]},
 qkMake=s=>{const o=BD.team(qk[s]);if(o&&!BD.live(o))BD.drop(o);let r=QO();const z=BD.team(qk[s==='h'?'a':'h']);if(z&&z.r===r)r=QO();qk[s]=BD.quickTeam(r).id},
 circ=g=>`<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.6" fill="#14181a" stroke="#fff" stroke-width="1.6"/>${g}</svg>`,
 HAND=n=>pxs(['...ww.....','...ww.....','...ww.....','...wwww...','.w.wwwwww.','.wwwwwwww.','..wwwwwww.','..wwwwwww.','...wwwww..'].map((r,i)=>r+(n&&i<3?['.gg','g..','.gg'][i]:'...')),c=>c==='w'?'#FFF3D2':'#F2C230'),
 hp=(pic,t,s='',c='')=>`<li><span class="p ${c}">${pic}</span><span>${t}${s?`<small>${s}</small>`:''}</span></li>`;
Object.assign(V,{
quick(){const[A,Z]=[BD.team(qk.h),BD.team(qk.a)],side=(s,t)=>`<button class="${s}" data-a="qs" data-k="${s}" aria-label="Another team for ${s==='h'?'red':'blue'}"><b>${esc(t.r)}</b><span>${cw2(REP,'#fff')}Change</span></button>`;return head('Quick match')+scn(()=>faceScene(qk),wideT()?150:120)+`<div class="qk">${side('h',A)}${side('a',Z)}</div>`+brick('')+`<footer class="ft">${B('qgo','pb go','Play'+cur('play'))}</footer>`},
help(){return head('Help')+brick(
 `<section class="hp"><h2>Touch</h2><ul>${hp(HAND(0),'Tap a player','to move')+hp(HAND(1),'Hold a player','to see the card')+hp('','White square','within reach','w')+hp('','Gold square','rush: roll 2+','y')}</ul></section>
 <section class="hp"><h2>Actions</h2><ul>${hp(limIco('bz'),'Blitz','move and block')+hp(limIco('ps'),'Pass')+hp(limIco('ho'),'Hand-off','next to you')+hp(limIco('su'),'Secure','safe pick-up, 2+')+hp(limIco('fo'),'Foul','a downed player')+hp(limIco('qm'),'Everything','a player can do')}</ul><p style="font-size:15px;margin-top:10px">Grey means used this turn.</p></section>
 <section class="hp"><h2>Block dice</h2><ul>${[[1,'Player down','attacker falls'],[2,'Both down','Block skill stands'],[3,'Push back',''],[5,'Stumble','Dodge skill: push'],[6,'Pow!','defender falls']].map(([n,t,s])=>hp(bdie(n),t,s)).join('')+hp(bdie(6).replace(/#14181a/,'#d0202c'),'Red dice','the defender picks')}</ul></section>
 <section class="hp"><h2>Marks</h2><ul>${hp(circ('<path d="M5.5 8l4.5 5 4.5-5" fill="none" stroke="#ffb02e" stroke-width="2.6"/>'),'Prone','standing costs 3','g')+hp(circ('<path d="M10 4.2l1.7 3.9 4.2.4-3.2 2.8 1 4.1L10 13.2l-3.7 2.2 1-4.1-3.2-2.8 4.2-.4z" fill="#ffe14d"/>'),'Stunned','misses a turn','g')+hp(circ('<circle cx="10" cy="10" r="4.6" fill="none" stroke="#ff5a5f" stroke-width="2"/><path d="M6.6 13.4L13.4 6.6" stroke="#ff5a5f" stroke-width="2"/>'),'Distracted','marks nobody','g')+hp(circ('<path d="M5.5 10.5l3 3 6-7" fill="none" stroke="#cfd6d2" stroke-width="2.4"/>'),'Done','has acted','g')}</ul></section>
 <section class="hp"><h2>Buttons</h2><ul>${hp(cw2(['....k','...kk','..kkk','.kkkk','..kkk','...kk','....k'],'#FFF3D2'),'Look back','no dice since: play on from there')+hp('<svg viewBox="0 0 9 6"><path d="M0 1h2v2H0zM3 1h2v2H3zM6 1h2v2H6z" fill="#F2C230"/></svg>','Under the score','re-rolls left')}</ul></section>`)}
});
{const b0=ACT.back,g0=ACT.go,t0=ACT.tm;Object.assign(ACT,{
 back(){if(scr==='help'){if(helpM&&BD.match()){return close()}helpM=1;return goto('title')}if(scr==='quick'){BD.quickDrop();return goto('title')}return b0()},
 go(d){if(d.k==='help'){helpM=0;return goto('help')}if(d.k==='quick'){if(BD.match()){back='title';return goto('finish')}BD.quickDrop();BD.quickR.sort(()=>rnd(100)-50);qi=0;qk={h:'',a:''};qkMake('h');qkMake('a');return goto('quick')}if(d.k==='title')helpM=1;return g0(d)},
 tm(d){const t=BD.team(d.k);if(t&&t.qk)return ACT.go({k:'quick'});return t0(d)},
 qs(d){qkMake(d.k);render()},qgo(){const A=BD.team(qk.h),Z=BD.team(qk.a);if(!A||!Z)return;close(1);back='title';BD.quickGo(A,Z)}})}
// the full-time screen's Again after a quick match: the same two teams, and a tap still changes them
queueMicrotask(()=>{BD.quick=()=>{const L=TEAMS.filter(t=>t.qk);if(BD.match()||L.length!==2)return ACT.go({k:'quick'});qk={h:L[0].id,a:L[1].id};goto('quick')}});
