import {load,shot,ev,raw,sleep,done,mouse,key,size,cdp} from './harness.mjs';
await load(); await size(1280,760); await sleep(400); await shot('1title');
await raw(`document.getElementById('play').click()`); await sleep(800);
const txt=()=>raw(`document.getElementById('aim').innerText.replace(/\\n/g,' | ')`);
// buck with the axe at a ring
await ev(`(()=>{const t=T.filter(t=>t.sec===0)[5];fell(t,1,0,{mine:true});P.x=t.x;P.z=t.z+9;})()`); await sleep(4200);
const aimPiece=(s,off=1.7)=>ev(`(()=>{const p=pieces[0],k=${s}/p.len,x=lerp(p.A.x,p.B.x,k),y=lerp(p.A.y,p.B.y,k),z=lerp(p.A.z,p.B.z,k);P.x=x+Math.sin(p.a)*${off};P.z=z-Math.cos(p.a)*${off};P.y=H(P.x,P.z);P.yaw=Math.atan2(-(x-P.x),-(z-P.z));P.pitch=Math.atan2(y-P.y-1.72,Math.hypot(x-P.x,z-P.z));})()`);
console.log('stem',await ev('pieces.length+" "+pieces[0]?.len'));
await aimPiece(4.2); await sleep(400); console.log(await txt());
for(let i=0;i<3;i++){ await mouse('mousePressed'); await sleep(540); await mouse('mouseReleased'); await sleep(300);} 
console.log('after buck',await ev('JSON.stringify(pieces.map(p=>+p.len.toFixed(2)))')); await shot('2buck');
// chainsaw
await ev('S.money=5e6;act("cut")'); await aimPiece(2); await sleep(300); await shot('3saw');
console.log(await txt()); await key('KeyE','e'); await sleep(200); console.log('carry',await ev('P.carry?.len')); await shot('4carry');
await ev('P.x=-13;P.z=-8;P.yaw=0;P.pitch=-.1'); await sleep(300); console.log(await txt()); await key('KeyE','e'); console.log('deck',await ev('JSON.stringify(S.deck)'));
await ev('for(let i=0;i<23;i++)S.deck.push({sp:i%5,len:4,q:1.2})');
// mill each tier
for(let t=0;t<5;t++){ await ev(`S.millT=${t};syncYard();P.x=0;P.z=-10.5;P.y=0;P.yaw=0;P.pitch=-.35`); await sleep(400); if(!t) console.log('mill',await txt()); await key('KeyE','e'); await sleep(500); const b0=await ev('S.made'),d0=await ev('S.deck.length');
 const t0=Date.now(); if(t===0){ for(let i=0;i<60;i++){ for(let j=0;j<4;j++) await mouse('mouseMoved',500+(i%2?j:3-j)*80,380); await sleep(25);} } else { while(Date.now()-t0<4500){ const st=await ev('op?op.str+"|"+op.kn+"|"+op.bound:"9|0|0"'); const [a,k]=st.split('|').map(Number); if(a>(k>0?.5:.78)) await mouse('mouseReleased'); else await mouse('mousePressed'); await sleep(50);} }
 await shot('5mill'+t); await mouse('mouseReleased'); console.log('tier',t,'boards+',await ev('S.made')-b0,'logs used',d0-await ev('S.deck.length'),'prog',await ev('op&&op.p.toFixed(2)'),'secs',(Date.now()-t0)/1000); if(await ev('P.mill')) await key('KeyE','e'); await sleep(200); }
await ev('P.x=11.5;P.z=-9.4;P.yaw=0;P.pitch=-.2'); await sleep(300); console.log(await txt()); await shot('6stack'); await key('KeyE','e'); console.log('money',await ev('S.money'), 'order',await ev('JSON.stringify(S.order)'));
await key('Tab','Tab'); await sleep(500); for(const t of ['Gear','Land','Crew','Sales','Company']){ await raw(`document.querySelector('[data-tab=${t}]').click()`); await sleep(200); await shot('7'+t);} await key('Tab','Tab'); await sleep(300); console.log('mode',await ev('mode'));
let f=await ev(`new Promise(r=>{let n=0,t=performance.now();const g=()=>{n++;performance.now()-t>2000?r(n/2):requestAnimationFrame(g)};g()})`); console.log('fps',f,await ev('R.info.render.triangles+" tris "+R.info.render.calls+" calls"'));
done();
