// ---- the direct line between two devices that are both in the match. The match card only introduces them (one note each way);
// after that every move, roll and "I am here" goes straight across. Dice: each device adds half of a random number, sealed before it sees the other half.
const STUN=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}],hex=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>b.toString(16).padStart(2,'0')).join(''),
 sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
Object.assign(N,{link:0,pc:null,ch:null,offId:'',offT:0,sg:null,heard:0,ps:0,pp:null,q:null,
 up(){return N.link&&N.ch&&N.ch.readyState==='open'},
 tx(o){const s=JSON.stringify(o),k=15000,n=Math.ceil(s.length/k)||1;for(let i=0;i<n;i++)N.ch.send((i===n-1?'1':'0')+s.slice(i*k,i*k+k))},
 hang(){const p=N.pc;N.pc=N.ch=null;N.link=0;try{p&&p.close()}catch{}},
 mk(){N.hang();const pc=N.pc=new RTCPeerConnection({iceServers:STUN});pc.ondatachannel=e=>N.wire(pc,e.channel);let t=0;pc.onconnectionstatechange=()=>{const s=pc.connectionState;clearTimeout(t);if(pc!==N.pc)return;if(s==='failed'||s==='closed')N.down();if(s==='disconnected')t=setTimeout(()=>pc===N.pc&&N.down(),4000)};return pc},
 ice:pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,2500);pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}}}),
 note(o){return N.fb().patch(N.mid,{['sig.'+N.me]:{...o,t:'TS'}},1)},
 async offer(){if(!N.on||N.up()||!window.RTCPeerConnection||!N.can1())return;try{const pc=N.mk(),id=N.offId=hex(4);N.offT=Date.now();N.wire(pc,pc.createDataChannel('b'));await pc.setLocalDescription(await pc.createOffer());await N.ice(pc);if(pc!==N.pc)return;await N.note({id,sdp:pc.localDescription.sdp})}catch(x){console.warn('line',x)}},
 can1:()=>N.m&&N.m.pl&&N.m.pl.length===2&&N.m.st==='play',
 async answer(s){if(N.up())return;try{const pc=N.mk();N.offId='';await pc.setRemoteDescription({type:'offer',sdp:s.sdp});await pc.setLocalDescription(await pc.createAnswer());await N.ice(pc);if(pc!==N.pc)return;await N.note({id:hex(4),re:s.id,sdp:pc.localDescription.sdp})}catch(x){console.warn('line',x)}},
 // a note from the other device
 sig(m,first){const s=m.sig?.[other(N.me)];if(!s||s.id===N.sg)return;N.sg=s.id;const age=N.fb().now()/1000-(s.t?.s||0);if(!first||age<60)N.heard=Date.now();if(s.re){if(s.re===N.offId&&N.pc&&N.pc.signalingState==='have-local-offer')N.pc.setRemoteDescription({type:'answer',sdp:s.sdp}).catch(()=>{});return}
  if(first&&age>15){N.offer();return}
  if(N.me==='h'&&N.offId&&Date.now()-N.offT<10000){setTimeout(()=>{if(!N.up()&&N.sg===s.id)N.answer(s)},6000);return}N.answer(s)},
 wire(pc,ch){ch.onopen=()=>{if(pc!==N.pc)return;N.ch=ch;N.buf='';N.tx({k:'hi',v:window.BBCFG?.v||0,top:N.top,cur:N.cur})};ch.onclose=()=>pc===N.pc&&N.down();ch.onmessage=e=>{if(pc!==N.pc)return;N.heard=Date.now();N.buf+=e.data.slice(1);if(e.data[0]==='1'){const s=N.buf;N.buf='';let o;try{o=JSON.parse(s)}catch{return}N.rx(o).catch(x=>console.warn('line',x))}}},
 down(){const was=N.link;N.hang();if(N.pp){N.pp.res(false)}N.q=null;N.paint();if(!was)return;setTimeout(()=>{if(!N.up())N.flush(asking&&N.asked)},N.me==='h'?6000:10000);if(!document.hidden)setTimeout(()=>{if(!N.up()&&!document.hidden)N.offer()},N.me==='h'?3000:12000)},
 async rx(o){
  if(o.k==='hi'){if(o.v&&window.BBCFG&&o.v!==BBCFG.v){if(o.v>BBCFG.v)N.fb().newer(o.v);N.hang();return}N.link=1;N.ps=Math.max(N.ps,o.cur);if(o.top<N.top){const L=[];for(let n=o.top+1;n<=N.top;n++)if(N.log.has(n))L.push(N.log.get(n));if(L.length===N.top-o.top)N.tx({k:'es',L})}N.paint();N.lj='';N.share();return}
  if(o.k==='es'){const L=o.L.filter(e=>e.n>N.top).sort((a,b)=>a.n-b.n);if(L.length&&L[0].n===N.top+1){N.got(L);N.keepU()}return}
  if(o.k==='lv'){N.live(o);return}
  if(o.k==='p'){const e=o.e;if(e.n!==N.top+1||N.pend0||N.pp&&N.me==='h'||e.by!==N.m.p[other(N.me)]){N.tx({k:'no',n:e.n});return}if(N.pp)N.pp.res('lost');N.q={e,c:o.c,b:hex(16)};N.ps=Math.max(N.ps,e.n-1);N.tx({k:'b',n:e.n,b:N.q.b});return}
  if(o.k==='b'){const p=N.pp;if(!p||p.e.n!==o.n)return;p.e.r=p.a+o.b;N.tx({k:'g',n:o.n,a:p.a});N.ps=Math.max(N.ps,o.n-1);N.got([p.e]);N.keepU();p.res(true);return}
  if(o.k==='no'){if(N.pp&&N.pp.e.n===o.n)N.pp.res(false);return}
  if(o.k==='g'){const q=N.q;N.q=null;if(!q||q.e.n!==o.n||N.log.has(o.n)||await sha(o.a)!==q.c)return;q.e.r=o.a+q.b;N.got([q.e]);N.keepU()}},
 // offer an entry across the line. true: both have it · false: use the server · 'lost': the other coach was first
 async propose(e){const a=hex(16),c=await sha(a);if(!N.up())return false;return new Promise(r=>{const t=setTimeout(()=>res(false),3000),res=v=>{clearTimeout(t);N.pp=null;r(v)};N.pp={e,a,res};N.tx({k:'p',e,c})})},
 // entries only the two devices have so far are kept here too, until they are saved
 keepU(){const k='bbu-'+N.mid,L=[...N.log.values()].filter(e=>e.n>N.sq&&e.n>=N.from()).sort((a,b)=>a.n-b.n);try{L.length?localStorage.setItem(k,JSON.stringify({q:N.sq,L})):localStorage.removeItem(k)}catch{}},
 // the oldest entry anybody still needs: the newest full position that both coaches have watched
 from(){const m=Math.min(N.cur,Math.max(N.ps,N.m.seen?.[other(N.me)]||0));let f=2;for(const e of N.log.values())if((e.t==='r'||e.t==='x')&&e.n<=m&&e.n>f)f=e.n;return f},
 wnow(ask){const er=stage()==='end'&&S.er==='full'||stage()==='pens';return ask||(er?'e':N.actor())},
 sum:()=>({sc:[sco('h'),sco('a')],hf:S.hf||1,tc:[tno('h'),tno('a')],tu:turn()}),
 // save to the server: everything it lacks that is still needed, in one write
 save(list,patch={}){const run=async()=>{const top=list.length?list[list.length-1].n:N.top;if(top<=N.sq){if(list.length)throw Error('taken');return}const f=N.from(),L=[...N.log.values()].filter(e=>e.n>N.sq&&e.n>=f&&e.n<=top&&!list.some(l=>l.n===e.n)).concat(list).sort((a,b)=>a.n-b.n),old={};for(const n of N.sk)if(n>1&&n<f)old['L.'+n]='DEL';
   await N.fb().append(N.mid,L,top,{['seen.'+N.me]:N.cur,sum:N.sum(),wait:N.wnow(),...old,...patch})};return N.wq=(N.wq||Promise.resolve()).catch(()=>{}).then(run)},
 async flush(w){if(!N.on||N.res||N.cur<N.top||N.app&&!asking||N.top<=N.sq)return;try{await N.save([],w?{wait:w}:{})}catch(x){console.warn('save',String(x))}N.paint()},
 // the match card changed
 card(m,first){N.m=m;const L=m.L||[];if(L.length)N.at0=L[L.length-1].at.s+'.'+L[L.length-1].at.ns;N.sk=L.map(e=>e.n);for(const e of L){const o=N.log.get(e.n);if(o&&o.z!==e.z&&e.n<=(m.seq||0)){try{localStorage.removeItem('bbu-'+N.mid);localStorage.removeItem('bbn-'+N.mid)}catch{}N.leave('online');return}}
  if((m.seq||0)>N.sq){N.sq=m.seq;N.heard=L.some(e=>e.n>N.top&&e.by!==N.uid())&&!first?Date.now():N.heard}const nw=L.filter(e=>e.n>N.top).sort((a,b)=>a.n-b.n);if(nw.length){if(!first&&nw[0].n!==N.top+1){N.leave('online');return}if(!first&&nw.length>2)N.catch=true;N.got(nw)}N.keepU();N.sig(m,first)}
});
