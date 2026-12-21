import {load,shot,ev,raw,sleep,done,mouse,key,size} from './harness.mjs';
await load(); await size(1440,820); await raw(`document.getElementById('play').click()`); await sleep(500);
await ev(`(()=>{const t=T.filter(t=>t.sec===0&&Math.hypot(t.x,t.z)<70).find(t=>{for(let i=0;i<16;i++){const a=i*Math.PI/8;if(!blockers(t,Math.cos(a),Math.sin(a),stemLen(t)).length){t.A_=a;return 1}}});P.x=t.x-Math.cos(t.A_)*2.3;P.z=t.z-Math.sin(t.A_)*2.3;P.y=H(P.x,P.z);P.yaw=Math.atan2(-(t.x-P.x),-(t.z-P.z));P.pitch=-.12;})()`); await sleep(500); await shot('guide');
console.log('ms per frame incl. GPU finish', await ev(`(()=>{const g=R.getContext(),px=new Uint8Array(4);let a=[];for(let i=0;i<30;i++){const t=performance.now();step(.016);findAim();work(.016);hud();R.render(scene,cam);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);a.push(performance.now()-t)}a.sort((x,y)=>x-y);return a[15].toFixed(1)+' median, '+a[28].toFixed(1)+' worst'})()`));
// early game pace by real rules: one tree -> boards -> sale
await ev('S.money=0;S.ach={};[...pieces].forEach(p=>{dropPiece(p);killMesh(p)});S.deck=[{sp:0,len:4,q:1},{sp:0,len:4,q:1},{sp:0,len:4,q:1}];for(const l of S.deck.splice(0))sawn([l],1.1);'); console.log('one lodgepole, 3 logs, sells for',await ev('boardsValue(S.boards).toFixed(0)'));
// esc pauses, resume works, retire path, windstorm, burl
await key('Escape','Escape'); console.log('esc ->',await ev('mode')); await raw(`document.getElementById('play').click()`); await ev('S.trees=20;S.evTimer=.01;Math.random=(o=>()=>.9)(Math.random)'); await sleep(5500); console.log('storm stems',await ev('pieces.length'));
await ev('S.run=200000;act("retire");act("retire")'); console.log('retired',await ev('JSON.stringify([S.rep,S.money,S.land,pieces.length])')); done();
