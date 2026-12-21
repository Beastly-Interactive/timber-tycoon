import {load,shot,ev,raw,sleep,done,mouse,key,size} from './harness.mjs';
await load(); await size(1280,760); await sleep(500); await shot('1title');
console.log(await raw(`document.getElementById('play').textContent`));
const b=await raw(`(()=>{const r=document.getElementById('play').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); await mouse('mousePressed',...b); await mouse('mouseReleased',...b); await sleep(1500);
console.log('mode',await ev('JSON.stringify({mode,locked,free,n:T.length,per:T.reduce((a,t)=>(a[t.sec]=(a[t.sec]||0)+1,a),{})})'));
await shot('2yard');
// put the player at a home tree, aim at the trunk and really click
await ev(`(()=>{const t=T.filter(t=>t.sec===0&&Math.hypot(t.x,t.z)>60).find(t=>{for(let i=0;i<16;i++){const a=i*Math.PI/8;if(!blockers(t,Math.cos(a),Math.sin(a),stemLen(t)).length){t.A_=a;return 1}}});window.tt=t;P.x=t.x-Math.cos(t.A_)*1.9;P.z=t.z-Math.sin(t.A_)*1.9;P.y=H(P.x,P.z);P.yaw=Math.atan2(-(t.x-P.x),-(t.z-P.z));P.pitch=-.3;})()`); await sleep(400); await shot('3tree');
console.log(await raw(`document.getElementById('aim').innerText`));
let n=0; while(n<14 && !(await ev('S.trees'))){ await mouse('mousePressed'); await sleep(520); if(n===2) await shot('4wind'); await mouse('mouseReleased'); await sleep(330); n++; if(n===4) await shot('5notch'); }
console.log('swings',n,'trees',await ev('S.trees')); await sleep(900); await shot('6fall'); await sleep(2600); await shot('7down');
console.log(await ev('JSON.stringify(pieces.map(p=>[p.len,p.r0,p.A.y,H(p.x,p.z)]))'));
done();
