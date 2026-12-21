import {load,shot,ev,raw,sleep,done,mouse,key,size,errs} from './harness.mjs';
const ok=(n,c,x='')=>console.log(c?'PASS':'FAIL',n,x); const J=async s=>JSON.parse(await ev(`JSON.stringify(${s})`));
const clickSel=async q=>{ const b=JSON.parse(await raw(`(()=>{const e=document.querySelector('${q}');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2,e.disabled])})()`)); await mouse('mousePressed',b[0],b[1]); await mouse('mouseReleased',b[0],b[1]); await sleep(150); };
await load(); await size(1280,760);
// previous-version save: no up/done/hide, one stump, one half-grown tree
await raw(`localStorage.setItem('timberTycoon.fp1',JSON.stringify({v:1,money:500,cutT:1,haulT:1,millT:1,tool:1,land:[1,1,0,0,0,0],boards:5,boardQ:1,deck:[],trees:9,made:40,growth:{3:-0.1,4:0.5},pieces:[],rigs:{},pos:[0,12,0],order:null,ev:null,set:{sens:1.4,inv:false,snd:true,shad:true}}))`); await ev('t0=false'); await load();
ok('old save loads',(await ev('S.money'))===500&&(await ev('S.set.sens'))===1.4&&(await ev('S.cutT'))===1, await ev('pct(cleared(0))')+' standing '+await ev('standing(0)')); ok('keepsakes hidden on all tracts',(await J('S.hide')).every(x=>x>=0));
await raw(`localStorage.clear()`); await ev('t0=false'); await load(); await clickSel('#play'); await sleep(400);
// upgrades by real click
await ev('S.money=100'); await sleep(250); console.log('badge:',await raw(`document.getElementById('ready').innerText`)); await key('Tab','Tab'); await sleep(300); await shot('u1'); await clickSel('[data-a="up-boots"]'); await clickSel('[data-a="up-swing"]'); ok('bought by click',(await ev('up("boots")+up("swing")'))===2,'money '+await ev('S.money'));
await ev('S.money=1e4;act("up-carry");act("up-carry")'); await key('Tab','Tab'); await sleep(300); ok('back to play',(await ev('mode'))==='play');
// carry three
await ev(`for(let i=0;i<4;i++)addPiece({sp:0,q:1,a:0,len:4,r0:.26,r1:.22,x:-4,z:20+i*.8})`);
for(let i=0;i<3;i++){ await ev(`(()=>{const p=pieces[0],x=(p.A.x+p.B.x)/2,z=p.A.z;P.x=x;P.z=z-1.6;P.y=0;P.yaw=Math.atan2(-(x-P.x),-(z-P.z));P.pitch=Math.atan2(p.A.y-1.72,1.6)})()`); await sleep(250); if(i) console.log('  prompt:',await raw(`document.getElementById('aim').innerText.replace(/\\n/g,' | ')`)); await key('KeyE','e'); await sleep(150); }
ok('carrying 3',(await ev('P.more.length'))===2&&(await ev('pieces.length'))===1); await ev('P.pitch=0'); await sleep(200); await shot('u2'); const snap=await J('snapshot().pieces.length'); ok('carried logs are saved',snap===4,snap);
await ev('P.x=-13;P.z=-7;P.yaw=0'); await sleep(250); await key('KeyE','e'); ok('all 3 on deck',(await ev('S.deck.length'))===3);
// keepsake + partial clearing
await ev(`(()=>{const l=T.filter(t=>t.sec===0&&t.i!==S.hide[0]).slice(0,60);for(const t of l){t.g=-.12;putTree(t,IT)}P.x=-62;P.z=8;P.y=H(P.x,P.z);P.yaw=1.2;P.pitch=-.05;const t=T[S.hide[0]];fell(t,1,0,{})})()`); await sleep(500); await shot('u3'); ok('keepsake found',(await J('S.got'))[0]===1, await ev('pct(cleared(0))'));
await key('Tab','Tab'); await clickSel('[data-tab=Land]'); await sleep(200); await shot('u4'); await clickSel('[data-tab=Company]'); await shot('u5'); await key('Tab','Tab');
// nearly done: compass pointer
await ev(`for(const t of T.filter(t=>t.sec===0&&t.g>=1&&!t.down).slice(5)){t.g=-.12;putTree(t,IT)}`); await sleep(400); await shot('u6'); console.log('hint:',await raw(`document.getElementById('bl').innerText`)); const m0=await ev('S.money');
await ev(`T.filter(t=>t.sec===0&&t.g>=1).forEach(t=>fell(t,1,0,{}))`); await sleep(6500); ok('tract done and paid',(await J('S.done'))[0]===1,'+'+Math.round(await ev('S.money')-m0)); await sleep(800); await shot('u7');
await ev('for(let k=0;k<9600;k++){S.evTimer=99;step(.05)}'); ok('replanted timber ripens and stays at 100%',(await ev('T.filter(t=>t.sec===0&&ready(t)).length'))>100&&(await ev('cleared(0)'))===1, await ev('T.filter(t=>t.sec===0&&ready(t)).length'));
ok('stumps elsewhere stay down',await ev(`(()=>{S.land[1]=1;const t=T.find(t=>t.sec===1);t.g=-.12;for(let k=0;k<2000;k++)step(.05);return t.g===-.12})()`));
// ending
await ev('S.land=[1,1,1,1,1,1];S.evTimer=999;for(const t of T)if(!S.done[t.sec]&&t.g>=1)fell(t,1,0,{})'); await ev('for(let k=0;k<400&&mode==="play";k++)step(.05)'); await sleep(600); ok('ending shown',(await ev('mode'))==='end'&&(await J('S.got')).every(Boolean)); await shot('u8'); await key('Tab','Tab'); ok('tab ignored on ending',(await ev('mode'))==='end'); await clickSel('#keep'); await sleep(300); ok('keep logging',(await ev('mode'))==='play');
await ev('save()'); const a=await J('[S.done,S.got,S.won,S.up]'); await load(); const b=await J('[S.done,S.got,S.won,S.up]'); ok('progress survives reload',JSON.stringify(a)===JSON.stringify(b)); await clickSel('#play'); await sleep(1500); ok('ending does not repeat',(await ev('mode'))==='play');
// full rigs with upgraded loads
await ev('S.money=1e9;for(let i=0;i<5;i++)act("haul");for(let i=0;i<6;i++)act("up-chain")'); console.log('caps',await J('[1,2,3,4,5].map(rigCap)')); await ev(`(()=>{for(const id of ['truck','forwarder']){const r=rigs[id];for(let i=0;i<rigCap(r.d.t);i++)loadPiece(r,addPiece({sp:i%5,q:1,a:0,len:4,r0:.24,r1:.2,x:0,z:30}),true)}rigs.truck.x=-4;rigs.truck.z=24;rigs.forwarder.x=-4;rigs.forwarder.z=17;P.x=2;P.z=8;P.yaw=Math.PI*.82;P.pitch=.02})()`); await sleep(700); await shot('u9');
await size(700,640); await key('Tab','Tab'); await clickSel('[data-tab=Land]'); await sleep(300); await shot('u10'); done();
