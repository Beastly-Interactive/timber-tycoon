import {load,shot,ev,raw,sleep,done,mouse,key,size} from './harness.mjs';
await load(); await size(1280,760); await raw(`document.getElementById('play').click()`); await sleep(600);
console.log('gpu',await ev(`(()=>{const g=R.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()`));
await ev('S.money=9e6;for(let i=0;i<4;i++)act("cut");for(let i=0;i<5;i++)act("haul");for(let i=1;i<6;i++)act("land"+i)'); await ev('P.x=-8;P.z=8;P.yaw=Math.PI*.9;P.pitch=-.1'); await sleep(700); await shot('r_yard'); console.log('rigs',await ev('Object.keys(rigs).join()'));
const txt=()=>raw(`document.getElementById('aim').innerText.replace(/\\n/g,' | ')`);
const look=(x,y,z)=>ev(`(()=>{const x=${x},y=${y},z=${z};cam.getWorldPosition(O);P.yaw=Math.atan2(-(x-O.x),-(z-O.z));P.pitch=Math.atan2(y-O.y,Math.hypot(x-O.x,z-O.z));})()`);
// enter by E from on foot
await ev('P.x=rigs.horse.x+2.6;P.z=rigs.horse.z+.2'); await look(...JSON.parse(await ev('JSON.stringify([rigs.horse.x,1.4,rigs.horse.z])'))); await sleep(300); console.log(await txt()); await key('KeyE','e'); console.log('in',await ev('P.rig?.id'));
// felling rigs
for(const id of ['skid','buncher','harvester']){
 await ev(`(()=>{const r=rigs.${id};P.rig=r;let b=null;for(const t of T){if(!ready(t)||t.sec!==0)continue;for(let i=0;i<24;i++){const a=i*Math.PI/12,d=r.d.r+2.4,x=t.x-Math.cos(a)*d,z=t.z-Math.sin(a)*d;if(near(x,z,r.d.r+1.5).some(q=>q!==t&&q.g>.4))continue;if(blockers(t,Math.cos(a),Math.sin(a),stemLen(t)).length)continue;b={t,x,z,a};break}if(b)break}window.bt=b.t;r.x=b.x;r.z=b.z;r.yaw=Math.atan2(-Math.cos(b.a),-Math.sin(b.a));P.yaw=r.yaw;r.v=0;window.pn=pieces.length})()`); await sleep(400);
 await look(...JSON.parse(await ev('JSON.stringify([bt.x,bt.y+1.6,bt.z])'))); await sleep(250); console.log(id,await txt()); await mouse('mousePressed'); await sleep(500); await shot('r_'+id); let w=0; while(w++<20 && !(await ev('bt.down||bt.g<.5'))) await sleep(150); await sleep(id==='harvester'?900:0); await mouse('mouseReleased'); if(id==='harvester') await shot('r_harv2'); await sleep(3300); console.log(' pieces+',await ev('JSON.stringify(pieces.slice(pn).map(p=>+p.len.toFixed(1)))')); }
// haulers
for(const id of ['horse','atv','skidder','forwarder','truck']){
 await ev(`(()=>{const r=rigs.${id};P.rig=r;r.x=0;r.z=26;r.yaw=Math.PI/2;r.v=0;P.yaw=r.yaw;for(const p of [...pieces]){dropPiece(p);killMesh(p)}for(let i=0;i<${id==='horse'?3:id==='atv'?6:10};i++)addPiece({sp:i%5,q:1,a:0,len:4,r0:.26,r1:.22,x:-7+(i%3)*.7,z:21+i*.6})})()`); await sleep(400);
 let n=0; while(n++<14 && await ev('pieces.length')){ await look(...JSON.parse(await ev('(()=>{const p=pieces[0];return JSON.stringify([(p.A.x+p.B.x)/2,p.A.y,(p.A.z+p.B.z)/2])})()'))); await sleep(200); await mouse('mousePressed'); await mouse('mouseReleased'); await sleep(180);} await sleep(500);
 console.log(id,'loaded',await ev('P.rig.load.length'),'left',await ev('pieces.length'),await txt()); await ev('P.yaw=P.rig.yaw+2.6;P.pitch=-.35'); await sleep(250); await shot('h_'+id); await ev('P.yaw=P.rig.yaw;P.pitch=-.12');
 const x0=await ev('P.rig.x'); await key('KeyW','w',1500); await shot('d_'+id); console.log('  drove',(x0-await ev('P.rig.x')).toFixed(1),'v',await ev('P.rig.v.toFixed(1)'));
 await ev('P.rig.x=-13;P.rig.z=-6.5;P.rig.v=0;S.deck=[]'); await sleep(200); await key('KeyF','f'); await sleep(1500); console.log('  deck',await ev('S.deck.length')); await key('KeyE','e'); await ev(`rigs.${id}.x=rigs.${id}.d.park[0];rigs.${id}.z=rigs.${id}.d.park[1]`); }
// crew, sped up by extra steps
await ev('for(let i=0;i<3;i++){act("faller");act("hauler");act("sawyer")}S.deck=[];window.b0=S.made;window.t0_=S.trees;P.x=0;P.z=4;P.yaw=0;P.pitch=-.05'); for(let k=0;k<12;k++) await ev('for(let i=0;i<400;i++){step(.05);tickMill(.05)}'); await sleep(400); await shot('crew'); console.log('crew 240s: trees',await ev('S.trees-t0_'),'boards',await ev('S.made-b0'),'deck',await ev('S.deck.length'),'loose',await ev('pieces.length'),await ev('JSON.stringify(men.map(m=>m.role[0]+":"+m.st))'));
for(const [i,n] of [[1,'summer'],[2,'fall'],[3,'winter']]){ await ev(`S.play=${i*240+20};applySeason();P.x=-30;P.z=-30;P.y=H(P.x,P.z);P.yaw=.9;P.pitch=.05`); await sleep(700); await shot('s_'+n);} 
// reload
const before=await ev('save();JSON.stringify([S.money,S.trees,S.made,pieces.length,S.land,S.millT])'); await load(); console.log('play label',await raw(`document.getElementById('play').textContent`)); console.log(before,'\n'+await ev('JSON.stringify([S.money,S.trees,S.made,pieces.length,S.land,S.millT])'));
// old-save import
await raw(`localStorage.clear();window.__e('t0=false');localStorage.setItem('timberTycoon.v1',JSON.stringify({money:5432,cutT:2,haulT:3,millT:2,land:2,rep:4,earned:99999,trees:500,fallers:9}))`); await load(); await size(760,700); await sleep(300); await shot('imp'); await raw(`document.getElementById('import').click()`); await sleep(500); console.log('import',await ev('JSON.stringify([S.money,S.cutT,S.haulT,S.land,S.rep,S.fallers,mode])'),await raw(`!!localStorage.getItem('timberTycoon.v1')`)); await shot('small');
done();
