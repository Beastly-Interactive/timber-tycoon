// The hired crew: nobody gets stuck on the log deck or other buildings, and fallers section up stems they didn't fell.
import {load,ev,raw,sleep,done,size,errs} from './harness.mjs';
let bad = 0; const check = (ok,what) => { console.log(ok ? 'PASS' : 'FAIL',what); if (!ok) bad++; };
await load(); await size(1280,760); await raw(`document.getElementById('play').click()`); await sleep(400); await ev('mode="test"');
// walk between points all round every building, with and without the kiln
if (await ev('typeof go') !== 'function'){ errs.push('the game did not start'); await done(); }
for (const kiln of [false,true]){
  const r = JSON.parse(await ev(`(()=>{S.kiln=${kiln};const pts=[];for(const w of [...walls,[17.5,22.5,-16,-12]])for(const f of [0,.25,.5,.75,1]){const x=w[0]+(w[1]-w[0])*f,z=w[2]+(w[3]-w[2])*f;pts.push([x,w[2]-1.5],[x,w[3]+1.5],[w[0]-1.5,z],[w[1]+1.5,z])}
    let n=0;const stuck=[];for(const a of pts)for(const b of pts){if(a===b)continue;n++;const m={x:a[0],z:a[1],ph:0};let i=0;while(i<1200&&!go(m,b[0],b[1],3.1,.05,1.25))i++;if(i>=1200)stuck.push([a,b,[m.x,m.z]].map(p=>p.map(v=>+v.toFixed(1))))}return JSON.stringify({n,stuck:stuck.length,eg:stuck.slice(0,3)})})()`));
  check(!r.stuck,`${r.n} walks round the yard${kiln ? ' with the kiln' : ''}, ${r.stuck} stuck ${r.stuck ? JSON.stringify(r.eg) : ''}`);
}
// a stem somebody else felled, on the far side of the deck from the faller
const setup = `S.kiln=false;S.fallers=1;S.haulers=S.sawyers=0;syncCrew();[...pieces].forEach(p=>{dropPiece(p);killMesh(p)});for(const t of T)t.g=.1;P.x=0;P.z=30;men[0].x=-13;men[0].z=-9;men[0].st="idle";men[0].t=0;`;
const run = s => ev(`for(let i=0;i<${s*20};i++)tickMen(.05)`), lens = async () => JSON.parse(await ev('JSON.stringify(pieces.map(p=>+p.len.toFixed(1)))'));
await ev(setup + 'addPiece({sp:0,q:1,a:0,len:14.5,r0:.3,r1:.15,x:-20,z:-30})'); await run(90);
let l = await lens(); check(l.length === 4 && l.every(v => v < 4.5),'faller sections up a stem left on the ground: ' + JSON.stringify(l));
check(await ev('men[0].st==="idle"&&!men[0].log&&pieces.every(p=>!p.taken)'),'faller is free again and the logs are free to haul');
// the player's own half-made cut is left alone; walking away hands it over
await ev(setup + 'addPiece({sp:0,q:1,a:0,len:9,r0:.3,r1:.2,x:-4,z:28});pieces[0].dmg=1;pieces[0].cutS=4'); await run(30); l = await lens(); check(l.length === 1,'leaves the stem you are cutting: ' + JSON.stringify(l));
await ev('P.x=60'); await run(60); l = await lens(); check(l.length === 2,'takes over once you walk away: ' + JSON.stringify(l));
// the stem is taken away while the faller is on it
await ev(setup + 'addPiece({sp:0,q:1,a:0,len:14.5,r0:.3,r1:.15,x:-20,z:-6})'); await run(5); await ev('window.p0=pieces[0];dropPiece(p0);killMesh(p0)'); await run(5); check(await ev('men[0].st==="idle"&&!men[0].log'),'carries on if the stem is hauled off');
// a log lying inside the deck's footprint can still be fetched
await ev(setup + 'S.fallers=0;S.haulers=1;syncCrew();S.deck=[];men[0].x=-13;men[0].z=-24;addPiece({sp:0,q:1,a:0,len:4,r0:.3,r1:.25,x:-15,z:-14.5})'); await run(40); check(await ev('S.deck.length===1&&!pieces.length'),'hauler fetches a log lying in the deck');
if (bad) errs.push(bad + ' checks failed'); done();
