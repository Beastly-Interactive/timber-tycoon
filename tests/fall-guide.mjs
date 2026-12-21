import {load,shot,ev,raw,sleep,done,size} from './harness.mjs';
await load(); await size(1440,820); await raw(`document.getElementById('play').click()`); await sleep(400);
const at=b=>ev(`(()=>{const t=T.filter(t=>t.sec===0&&Math.hypot(t.x,t.z)<75).find(t=>{for(let i=0;i<16;i++){const a=i*Math.PI/8;if(!!blockers(t,Math.cos(a),Math.sin(a),stemLen(t)).length===${b}){t.A_=a;return 1}}});P.x=t.x-Math.cos(t.A_)*2.3;P.z=t.z-Math.sin(t.A_)*2.3;P.y=H(P.x,P.z);P.yaw=Math.atan2(-(t.x-P.x),-(t.z-P.z));P.pitch=-.2;toastQ=[];toastT=0})()`);
await at(false); await sleep(600); await shot('g1'); await at(true); await sleep(600); await shot('g2'); done();
