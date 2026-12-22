// The player: walking, aiming, sawing at the mill, and the hired crew.
// All game files share one scope: they are loaded in order by index.html, so a file can use
// anything from a file above it at load time, and anything from any file inside functions.

// ================= player =================
const P = {x:0,z:12,y:0,vy:0,air:false,yaw:0,pitch:-.05,rig:null,carry:null,more:[],mill:false,bob:0,wind:-1,strike:0,hold:0,kick:0};
const K = {w:0,a:0,s:0,d:0,shift:0}; let LMB = false, shake = 0, stepT = 0;
const hands = new THREE.Group(); cam.add(hands);
const glove = (k,x,y,z) => k.box(.1,.1,.13,'#c98b3c',x,y,z).box(.12,.12,.4,'#b8322c',x*1.15,y-.05,z+.25,.25);
const axe = new THREE.Group(); axe.add(glove(glove(new Kit().cyl(.022,.026,.95,'#b5803f',7,0,0,-.2,Math.PI/2-.0).box(.05,.1,.2,'#a33a2a',0,-.05,-.62).box(.045,.2,.12,'#c9ced2',0,-.13,-.62).box(.02,.24,.05,'#eef2f4',0,-.24,-.62),0,0,.05),0,0,-.22).mesh()); hands.add(axe);
const saw = new THREE.Group(); saw.add(glove(glove(new Kit().box(.2,.2,.34,'#ff6a13',0,0,0).box(.22,.08,.2,'#2b2b2b',0,.13,0).box(.05,.15,.62,'#cfd4d8',.04,-.02,-.46).box(.06,.02,.66,'#333',.04,.06,-.47).box(.04,.05,.3,'#2b2b2b',-.08,.18,-.1),0,.17,.16),-.12,.17,-.12).mesh()); hands.add(saw);
for (const g of [axe,saw]){ g.scale.setScalar(.72); g.traverse(o => { o.castShadow = false; }); }
function toolPose(dt){
  const show = !P.rig && !P.carry && !P.mill && mode === 'play'; axe.visible = show && S.tool === 0; saw.visible = show && S.tool === 1;
  const b = Math.sin(P.bob)*.018, c = Math.cos(P.bob*2)*.012;
  if (P.strike > 0) P.strike = Math.max(0,P.strike-dt*5.5);
  const w = P.wind >= 0 ? clamp(P.wind/.45,0,1) : 0, s = P.strike, sw = s > 0 ? Math.sin((1-s)*Math.PI*.95) : 0;
  axe.position.set(.36-w*.02-sw*.3+b,-.31+w*.22+sw*.12+c,-.56-sw*.3); axe.rotation.set(.55+w*.75-sw*.95,.25-w*.7+sw*.5,-.35-w*.5+sw*1.5);
  const j = LMB && S.tool === 1 ? (Math.random()-.5)*.012 : 0, on = LMB && aim && (aim.tree || aim.piece) ? 1 : 0; P.hold = lerp(P.hold,on,1-Math.exp(-dt*10));
  saw.position.set(.3-P.hold*.14+b+j,-.36+P.hold*.1+c+j,-.58-P.hold*.16); saw.rotation.set(.1,.18,-P.hold*(aim && aim.tree ? 1.45 : .1));
}
function setDown(){
  if (!P.carry) return; const all = [P.carry,...P.more]; P.carry = null; P.more = []; all.forEach((p,i) => putDown(p,i,all.length));
}
function putDown(p,i,n){
  if (atDeck(P.x,P.z)){ toDeck(p); SFX.log(); toast(n > 1 ? n + ' logs on the deck' : isTrue(p.len) ? 'Log on the deck' : 'Odd-length log on the deck'); return; }
  const [fx,fz] = fwd(P.yaw); p.a = Math.atan2(fz,fx); p.x = P.x+fx*.6-fz*(.5+i*.6); p.z = P.z+fz*.6+fx*(.5+i*.6); scene.attach(p.mesh); p.lift = 0; lay(p); pieces.push(p); SFX.log();
}
function pickUp(p){ dropPiece(p); const k = P.carry ? P.more.push(p) : 0; if (!k) P.carry = p; p.taken = null; if (p.nm){ p.mesh.remove(p.nm); p.nm = null; p.cutS = null; p.dmg = 0; } cam.add(p.mesh); p.mesh.position.set(.72+(k%2)*.42,-.5+Math.floor(k/2)*.4,-.3-k*.07); p.mesh.quaternion.setFromEuler(new THREE.Euler(-Math.PI/2+.03,0,0)); SFX.log(); }
function enter(r){ P.rig = r; P.yaw = r.yaw; P.pitch = -.12; SFX.log(); }
function leave(){ const r = P.rig, [fx,fz] = fwd(r.yaw); r.v = 0; if (r.arm) r.arm.goal = null; P.rig = null; P.x = r.x+fz*(r.d.r+.8); P.z = r.z-fx*(r.d.r+.8); pushOut(P,.4); P.y = H(P.x,P.z); cutHold = 0; }
function walk(dt){
  if (knockT > 0){ knockT -= dt; return; }
  const [fx,fz] = fwd(P.yaw), f = K.w-K.s, s = K.d-K.a, n = Math.hypot(f,s)||1, sp = (P.carry ? (K.shift ? 4.2 : 3.3) : K.shift ? 8 : 4.8)*(1+.07*up('boots'));
  P.x += (fx*f-fz*s)/n*sp*dt; P.z += (fz*f+fx*s)/n*sp*dt; pushOut(P,.4);
  for (const id in rigs){ const r = rigs[id], dx = P.x-r.x, dz = P.z-r.z, d = Math.hypot(dx,dz), m = r.d.r*.8+.3; if (d < m && d > .01){ P.x = r.x+dx/d*m; P.z = r.z+dz/d*m; } }
  const g = H(P.x,P.z); if (P.air){ P.vy -= 17*dt; P.y += P.vy*dt; if (P.y <= g){ P.y = g; P.air = false; SFX.step(); } } else P.y = lerp(P.y,g,1-Math.exp(-dt*18));
  if ((f||s) && !P.air){ P.bob += dt*sp*1.75; stepT -= sp*dt; if (stepT < 0){ stepT = 2.1; SFX.step(); } }
}

// ================= aiming =================
let aim = null; const O = new V3(), D = new V3();
function raySeg(a,b){ VA.copy(b).sub(a); VB.copy(O).sub(a); const B = D.dot(VA), C = VA.dot(VA), d = D.dot(VB), e = VA.dot(VB), den = C-B*B; const s = clamp(den < 1e-6 ? 0 : (e-B*d)/den,0,1), t = Math.max(0,B*s-d); return {s,t,d:VC.copy(VB).addScaledVector(D,t).addScaledVector(VA,-s).length()}; }
const tA = new V3(), tB = new V3();
const STATIONS = [{id:'mill',x:0,y:1.1,z:-13.6,r:2.4,reach:6},{id:'stack',x:11.5,y:1,z:-13.6,r:2,reach:6},{id:'deck',x:-13,y:1,z:-13.6,r:2.6,reach:6.5},{id:'office',x:18.3,y:1.6,z:6.3,r:2,reach:6}];
function findAim(){
  aim = null; if (P.mill) return;
  cam.getWorldPosition(O); cam.getWorldDirection(D); let best = 1e9; const r = P.rig, reach = r ? r.d.reach+3 : 3.3+.35*up('reach'), fat = r ? .45 : .1;
  const take = (t,o) => { if (t < best){ best = t; aim = o; } };
  const room = !P.carry || P.more.length+1 < carryCap();
  if (room){
    if (!P.carry && (!r || r.d.kind === 'fell')) for (const t of near(O.x,O.z,reach+1)) if (!t.down && t.g > .15){
      const h = raySeg(tA.set(t.x,t.y,t.z),tB.set(t.x,t.y+5,t.z)); if (h.d < trunkR(t)+fat && h.t < reach && (!r || Math.hypot(t.x-r.x,t.z-r.z) < r.d.reach)) take(h.t,{tree:t,y:t.y+h.s*5});
    }
    for (const p of pieces){ if (Math.abs(p.x-O.x) > 34 || Math.abs(p.z-O.z) > 34) continue; const h = raySeg(p.A,p.B); if (h.d < p.r0+fat+.04 && h.t < reach+(r ? 1 : 0)) take(h.t,{piece:p,s:h.s*p.len}); }
  }
  if (!r){
    if (!P.carry) for (const id in rigs){ const g = rigs[id]; const h = raySeg(tA.set(g.x,g.g.position.y+.5,g.z),tB.set(g.x,g.g.position.y+2.4,g.z)); if (h.d < g.d.r+.2 && h.t < g.d.r+3.4) take(Math.max(.1,h.t-g.d.r),{rig:g}); }
    for (const s of STATIONS){ const h = raySeg(tA.set(s.x,s.y,s.z),tB.set(s.x,s.y+.6,s.z)); if (h.d < s.r && h.t < s.reach) take(h.t,{st:s.id}); }
  }
}
const mine = t => !!S.land[t.sec];
let cutHold = 0, proc = null;
function work(dt){
  guide.visible = false; const r = P.rig; let dx = D.x, dz = D.z; const n = Math.hypot(dx,dz)||1; dx /= n; dz /= n;
  if (r && r.arm) r.arm.goal = proc ? r.arm.goal : null;
  if (aim && aim.tree && ready(aim.tree) && mine(aim.tree) && !(r && r.d.proc)){ aim.bad = showGuide(aim.tree,dx,dz); }
  if (r){
    if (r.d.kind === 'fell' && !proc){
      if (LMB && aim && (aim.piece && aim.piece.len > LOG+.5 || aim.tree && ready(aim.tree) && mine(aim.tree))){
        const t = aim.tree, p = aim.piece; if (cutHold && cutHold.o !== (t||p)) cutHold = 0; cutHold = cutHold || {o:t||p,t:0,s:p ? snap(p,aim.s) : 0}; cutHold.t += dt*mult()/r.d.time/(t ? Math.max(.8,scaleOf(t)) : .6);
        const gx = t ? t.x : lerp(p.A.x,p.B.x,cutHold.s/p.len), gz = t ? t.z : lerp(p.A.z,p.B.z,cutHold.s/p.len); r.arm.goal = new V3(gx-dx*.5,H(gx,gz)+1.15,gz-dz*.5); if (Math.random() < .6) puff(gx,H(gx,gz)+.45,gz,2,'#f0d09a',3,.07);
        if (cutHold.t >= 1){ cutHold = 0; if (p){ split(p,clamp(snap(p,aim.s),.3,p.len-.3)); } else if (r.d.proc) startProc(r,t,dx,dz); else fell(t,dx,dz,{mine:true,soft:r.d.soft}); }
      } else cutHold = 0;
    }
    return;
  }
  if (P.carry || P.mill || knockT > 0) return;
  if (S.tool === 0){
    if (LMB){ if (P.wind < 0) P.wind = 0; P.wind += dt*handPower(); }
    else if (P.wind >= 0){
      const pw = clamp(P.wind/.45,.25,1); P.wind = -1; P.strike = 1;
      setTimeout(() => {
        if (aim && aim.tree && chopOk(aim.tree)){ SFX.chop(pw); shake = .1; if (aim.y-aim.tree.y < 2.4){ if (!hitTree(aim.tree,pw,aim.y,dx,dz)) toast('Off the notch. Aim at the pale cut'); } else toast('Too high. Aim lower on the trunk'); }
        else if (aim && aim.piece){ if (aim.piece.len > 1.9){ SFX.chop(pw); shake = .08; hitPiece(aim.piece,pw,aim.s); } }
        else if (!aim || !aim.tree) SFX.miss();
      },110);
    }
  } else if (LMB){
    P.kick += dt; P.pitch += (Math.sin(P.kick*7)*.10+.05)*dt; P.yaw += Math.sin(P.kick*5.3)*.08*dt;
    if (aim && aim.tree && chopOk(aim.tree,true)) hitTree(aim.tree,2.7*dt,Math.min(aim.y,aim.tree.y+2),dx,dz,'saw');
    else if (aim && aim.piece && aim.piece.len > 1.9){ if (hitPiece(aim.piece,3.4*dt,aim.s)) LMB = false; }
  }
}
let nagT = 0;
function chopOk(t,quiet){
  const m = !mine(t) ? 'That timber is on ' + TRACTS[t.sec].name + '. Buy the tract at the office' : !ready(t) ? 'Too young to cut. Give it time' : '';
  if (m && S.play > nagT){ toast(m); nagT = S.play+2.5; } return !m;
}
// harvester: hold the stem, feed it through the head, drop exact logs
function startProc(r,t,dx,dz){
  const len = stemLen(t), rad = trunkR(t), y = t.y+1.3; S.trees++; SFX.crack();
  const p = {sp:t.sp,q:SPECIES[t.sp].q*Math.pow(t.size,1.2),r0:rad*.95,r1:rad*.4,len}; const m = pieceMesh(p); m.children.slice().forEach(c => m.remove(c)); scene.add(m);
  proc = {r,p,m,t:0,n:0,x:t.x,z:t.z,y,ax:-dz,az:dx,N:Math.max(1,Math.floor(len/LOG+.05)),dx,dz}; puff(t.x,t.y+8,t.z,40,SPECIES[t.sp].leaf,6,.3); t.g = -.12; t.dmg = 0; if (t.nm){ scene.remove(t.nm); t.nm = null; } putTree(t,IT); treeDown(t); r.arm.goal = new V3(t.x,y+.3,t.z);
}
function tickProc(dt){
  if (!proc) return; const c = proc, p = c.p; c.t += dt*mult(); const fed = Math.min(p.len,Math.max(0,c.t-.35)*8.5), tilt = Math.min(1,c.t/.35);
  VA.set(c.ax*tilt,1-tilt+.001,c.az*tilt).normalize(); c.m.quaternion.setFromUnitVectors(UP,VA); c.m.position.set(c.x,c.y,c.z).addScaledVector(VA,p.len/2-fed);
  if (Math.random() < .7) puff(c.x,c.y,c.z,2,SPECIES[p.sp].leaf,3,.12);
  while (c.n < c.N && fed >= (c.n+1)*LOG-.01 || (c.n < c.N && fed >= p.len)){ const k = c.n*LOG, L = Math.min(LOG,p.len-k), o = c.n; addPiece({sp:p.sp,q:p.q,len:L,r0:lerp(p.r0,p.r1,k/p.len),r1:lerp(p.r0,p.r1,Math.min(1,(k+L)/p.len)),x:c.x-c.ax*(L+.4)+c.dx*(o%3)*.65,z:c.z-c.az*(L+.4)+c.dz*(o%3)*.65,a:Math.atan2(c.az,c.ax),lift:Math.floor(o/3)*.4}); c.n++; SFX.log(); }
  if (fed >= p.len){ scene.remove(c.m); c.m.geometry.dispose(); c.r.arm.goal = null; proc = null; }
}
function click(){
  const r = P.rig;
  if (r && r.d.kind === 'haul' && aim && aim.piece){
    const p = aim.piece; if (!r.d.long && !canCarry(p)) return toast('Too long for this rig. Buck it into logs first');
    if (loadUnits(r)+units(p) > rigCap(r.d.t)+.6) return toast('Full load. Take it to the log deck');
    if (r.arm){ r.arm.goal = p.A.clone().add(p.B).multiplyScalar(.5); r.arm.goal.y += .8; const a = r.arm; setTimeout(() => { a.goal = null; },380); } loadPiece(r,p); SFX.log();
  }
}
function use(){
  if (P.mill) return stopMill(); if (P.rig) return leave(); if (knockT > 0) return;
  if (P.carry){ if (aim && aim.piece && canCarry(aim.piece) && !atDeck(P.x,P.z)) pickUp(aim.piece); else setDown(); return; }
  if (!aim) return;
  if (aim.rig) return enter(aim.rig);
  if (aim.piece){ if (!canCarry(aim.piece)) return toast('Too heavy. Cut it at an orange ring first'); return pickUp(aim.piece); }
  if (aim.tree && aim.tree.burl && aim.tree.g >= 1 && mine(aim.tree)){ const v = Math.round(40+Math.min(S.run*.03,4000)+Math.random()*40); aim.tree.burl = 0; putTree(aim.tree,IT); earn(v); S.burls++; SFX.cash(); return toast('Cut a burl off the trunk. A woodturner paid ' + cash(v)); }
  if (aim.st === 'mill') return startMill(); if (aim.st === 'stack') return sellBoards(); if (aim.st === 'office') return openOffice();
  if (aim.st === 'deck') return toast(S.deck.length ? S.deck.length + ' logs waiting for the saw' : 'Bring logs here for the mill');
}
function useF(){ if (P.rig && P.rig.d.kind === 'haul') return unloadRig(P.rig); if (P.mill || !P.rig && Math.hypot(P.x,P.z) < 34) return deliver(); toast('Head back to the yard to deliver'); }

// ================= sawing =================
let op = null;
function startMill(){ if (!S.deck.length) return toast('No logs on the deck. Bring some in from the woods'); P.mill = true; nextLog(); }
function stopMill(){ if (op) S.deck.unshift(...op.logs); op = null; P.mill = false; P.x = 0; P.z = -10.9; P.y = 0; P.yaw = 0; P.pitch = -.1; }
function nextLog(){
  const m = MILL[S.millT], logs = S.deck.splice(0,m.batch); if (!logs.length){ op = null; stopMill(); toast('Deck is empty. ' + fmt(S.boards) + ' boards on the stack'); return; }
  op = {logs,p:0,str:0,clean:0,t:0,bound:0,knot:2+Math.random()*2,kn:0,mv:0,ph:0}; bedLog.material = [barkM[logs[0].sp],woodM,woodM];
}
function sawn(logs,care){ const m = MILL[S.millT]; let n = 0, q = 0; for (const l of logs){ const b = Math.max(1,Math.round(m.yield*l.len/LOG*(isTrue(l.len) ? 1 : .85))); n += b; q += b*l.q*m.grade*care; } addBoards(n,q/n); return n; }
function tickMill(dt){
  const m = MILL[S.millT], g = MILLS[S.millT], moving = S.millT > 2; let busy = false;
  if (op){
    op.t += dt; let rate = 0;
    if (S.millT === 0){ const raw = op.mv/Math.max(dt,.001); op.mv = 0; op.sm = lerp(op.sm||0,raw,1-Math.exp(-dt*7)); op.str = clamp(op.sm/2600,0,1); rate = m.rate*clamp(op.sm/900,0,1.25); if (op.str >= .45 && op.str <= .9) op.clean += dt; }
    else {
      const feed = LMB || K.w; op.knot -= dt*(feed ? 1 : 0); if (op.knot < 0){ op.kn = .75; op.knot = 2+Math.random()*2.5; } op.kn -= dt;
      if (op.bound > 0) op.bound -= dt; else { op.str = clamp(op.str+(feed ? (op.kn > 0 ? 1.9 : .62) : -1.1)*dt,0,1.02); rate = feed ? m.rate*(.45+op.str) : 0; if (op.str >= .45 && op.str <= .9) op.clean += dt; if (op.str > 1){ op.bound = 1.2; op.str = .25; op.clean -= .6; SFX.bind(); shake = .2; } }
    }
    rate *= mult()*(1+.12*up('teeth')); busy = rate > .01; op.p += rate*dt; if (busy && Math.random() < .7){ const x = moving ? .1 : -1.9+op.p*3.8; puff(x,1,MZ+.35,2,'#f0d09a',2.4,.05); }
    if (op.p >= 1){ const care = .92+.28*clamp(op.clean/Math.max(.1,op.t),0,1), n = sawn(op.logs,care); SFX.log(); toast('+' + n + ' boards' + (care > 1.08 ? ', clean cut' : care < .99 ? ', rough cut' : '')); nextLog(); }
  }
  const ar = autoRate(); if (ar > 0 && S.deck.length && !op){ S.auto += ar*dt; busy = true; while (S.auto >= 1 && S.deck.length){ S.auto--; sawn(S.deck.splice(0,1),1); } } else if (!S.deck.length) S.auto = 0;
  const prog = op ? op.p : S.auto%1, show = op || busy; bedLog.visible = !!show; bedCut.visible = show && prog > .02; const hd = g.userData.head, bx = moving ? -2.4+prog*4.8 : 0, y = S.millT === 0 ? 1.16 : S.millT === 1 ? .98 : S.millT === 4 ? .82 : .88;
  bedLog.position.set(bx,y,MZ); const cutX = moving ? 0 : -1.95+prog*3.9; if (show) { const a = -1.99+bx, b = moving ? Math.min(bx+1.99,0) : cutX; if (moving){ const e = bx+1.99; bedCut.visible = e > .05; bedCut.scale.set(Math.max(.01,e-Math.max(0,a)),1.06,1.06); bedCut.position.set((e+Math.max(0,a))/2,y,MZ); } else { bedCut.scale.set(Math.max(.01,b-a),1.06,1.06); bedCut.position.set((a+b)/2,y,MZ); } }
  if (!moving){ if (op && S.millT === 0) op.ph += rateWave(dt); hd.position.set(show ? cutX : -2.2,S.millT === 0 ? y+.1 : S.millT === 1 ? y+.2 : .6,S.millT === 0 ? .25+Math.sin(op ? op.ph : S.play*9*(busy ? 1 : 0))*.3 : 0); }
  if (g.userData.disc) g.userData.disc.rotation.z += dt*(busy ? 24 : 0);
  return busy;
}
const rateWave = dt => op.str*26*dt;

// ================= crew =================
const men = [];
function makeMan(role){
  const shirt = {faller:'#b8322c',hauler:'#2f5f8a',sawyer:'#5a7d3a'}[role], g = new THREE.Group(); g.add(new Kit().box(.48,.62,.28,shirt,0,1.12,0).box(.1,.62,.3,'#3a2a1c',-.14,1.12,0).box(.1,.62,.3,'#3a2a1c',.14,1.12,0).box(.28,.28,.28,'#e8bd93',0,1.58,0).box(.3,.14,.2,'#5a3a22',0,1.49,-.08).cyl(.2,.17,.16,'#ff8a1a',9,0,1.78,0).box(.42,.03,.42,'#ff8a1a',0,1.7,-.03).mesh());
  const limb = (x,y,c,h) => { const l = new THREE.Group(); l.position.set(x,y,0); l.add(new Kit().box(.16,h,.18,c,0,-h/2,0).box(.17,.12,.24,'#2d2016',0,-h,-.02).mesh()); g.add(l); return l; };
  const m = {role,g,x:(Math.random()-.5)*8,z:4+Math.random()*5,legs:[limb(-.13,.82,'#34456a',.74),limb(.13,.82,'#34456a',.74)],arms:[limb(-.32,1.4,shirt,.6),limb(.32,1.4,shirt,.6)],st:'idle',t:0,ph:0,yaw:0};
  if (role === 'faller'){ const a = new Kit().cyl(.02,.02,.8,'#b5803f',6,0,-.6,-.35,Math.PI/2).box(.05,.22,.16,'#c9ced2',0,-.66,-.7).mesh(); m.arms[1].add(a); }
  scene.add(g); men.push(m);
}
function syncCrew(){ for (const [role,n] of [['faller',S.fallers],['hauler',S.haulers],['sawyer',S.sawyers]]){ let have = men.filter(m => m.role === role); while (have.length < n){ makeMan(role); have = men.filter(m => m.role === role); } while (have.length > n){ const m = have.pop(); if (m.log) m.log.taken = null; scene.remove(m.g); men.splice(men.indexOf(m),1); } } }
// Where to head next to reach (x,z) without walking into a building: straight there, or the first corner of the shortest way round.
const KILN_BOX = [17.5,22.5,-16,-12];
function crosses(w,ax,az,bx,bz){ // does the line a-b pass through building w, with a little room for shoulders?
  let lo = 0, hi = 1; for (const [a,d,p,q] of [[ax,bx-ax,w[0]-.25,w[1]+.25],[az,bz-az,w[2]-.25,w[3]+.25]]){ if (Math.abs(d) < 1e-6){ if (a <= p || a >= q) return false; } else { const u = (p-a)/d, v = (q-a)/d; lo = Math.max(lo,Math.min(u,v)); hi = Math.min(hi,Math.max(u,v)); } } return lo < hi;
}
function route(ax,az,x,z){
  const bs = S.kiln ? [...walls,KILN_BOX] : walls, open = (a,b) => !bs.some(w => crosses(w,a[0],a[1],b[0],b[1])), from = [ax,az], to = [x,z]; if (open(from,to)) return to;
  const c = bs.flatMap(w => [[w[0]-.6,w[2]-.6],[w[1]+.6,w[2]-.6],[w[0]-.6,w[3]+.6],[w[1]+.6,w[3]+.6]]), far = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]), cost = c.map(p => open(p,to) ? far(p,to) : 1e9), left = new Set(c.keys());
  while (left.size){ let i = -1; for (const k of left) if (i < 0 || cost[k] < cost[i]) i = k; left.delete(i); if (cost[i] >= 1e9) break; for (const k of left){ const v = cost[i]+far(c[i],c[k]); if (v < cost[k] && open(c[i],c[k])) cost[k] = v; } }
  let best = to, bd = 1e9; c.forEach((p,i) => { const d = far(from,p); if (d > .2 && cost[i]+d < bd && open(from,p)){ bd = cost[i]+d; best = p; } }); return best;
}
function go(m,x,z,sp,dt,stop){
  for (const w of S.kiln ? [...walls,KILN_BOX] : walls) if (x > w[0]-.3 && x < w[1]+.3 && z > w[2]-.3 && z < w[3]+.3) z = w[3]+.6; // a log lying inside a building is reached from its front
  if (Math.hypot(x-m.x,z-m.z) < stop) return true; [x,z] = route(m.x,m.z,x,z); const dx = x-m.x, dz = z-m.z, d = Math.hypot(dx,dz)||1; m.yaw = Math.atan2(-dx,-dz); const o = {x:m.x+dx/d*sp*dt,z:m.z+dz/d*sp*dt}; if (pushOut(o,.3)){ o.x += -dz/d*sp*dt*.9; o.z += dx/d*sp*dt*.9; pushOut(o,.3); } m.x = o.x; m.z = o.z; m.ph += dt*sp*2; m.walk = true; return false; }
// Stems on the ground that still need cutting to length, whoever felled them. Not the one the player is part-way through.
const needsBuck = p => p.len > LOG+.5 && !(p.dmg > 0 && Math.hypot((p.A.x+p.B.x)/2-P.x,(p.A.z+p.B.z)/2-P.z) < p.len/2+4);
function findStem(m){ let b = null, bd = 1e9; for (const p of pieces) if (!p.taken && needsBuck(p)){ const d = Math.hypot(p.x-m.x,p.z-m.z); if (d < bd){ bd = d; b = p; } } return b; }
function buckStem(m,dt){
  const p = m.log; if (!pieces.includes(p) || p.taken !== m || !needsBuck(p)){ if (p.taken === m) p.taken = null; m.log = null; m.st = 'idle'; m.t = .5; return; }
  const x = p.x+Math.cos(p.a)*LOG, z = p.z+Math.sin(p.a)*LOG;
  if (m.st === 'tostem'){ if (go(m,x,z,3.1,dt,1.1)){ m.st = 'buck'; m.t = 4/mult()/(1+S.cutT*.45); } return; }
  m.yaw = Math.atan2(-(x-m.x),-(z-m.z)); m.ph += dt*8; m.swing = 1; m.t -= dt; if (m.t > 0) return;
  const rest = split(p,LOG,true) > 1 ? pieces[pieces.length-1] : null; m.log = null; m.st = 'idle'; m.t = .5;
  if (rest && needsBuck(rest)){ rest.taken = m; m.log = rest; m.st = 'tostem'; }
}
function tickMen(dt){
  let si = 0;
  for (const m of men){
    m.walk = false; m.swing = 0;
    if (m.role === 'sawyer'){ const k = si++; if (go(m,-2.4+k*1.6,-12.1,2.6,dt,.5)){ m.yaw = 0; if (S.deck.length || op){ m.ph += dt*9; m.swing = .5; } } }
    else if (m.role === 'faller'){
      if (m.log) buckStem(m,dt);
      else if (m.st === 'idle'){ m.t -= dt; if (m.t <= 0){ m.t = 2; const stem = findStem(m); if (stem){ stem.taken = m; m.log = stem; m.st = 'tostem'; } else if (pieces.length < 70){ let b = null, bd = 1e9; for (const t of T) if (!t.taken && mine(t) && ready(t) && t.g >= 1){ const d = Math.hypot(t.x,t.z)*.6+Math.hypot(t.x-m.x,t.z-m.z)+(Math.hypot(t.x-P.x,t.z-P.z) < 9 ? 60 : 0); if (d < bd){ bd = d; b = t; } } if (b){ b.taken = m; m.tree = b; m.st = 'go'; } } } }
      else if (!ready(m.tree)){ m.tree.taken = null; m.st = 'idle'; }
      else if (m.st === 'go'){ if (go(m,m.tree.x,m.tree.z,3.1,dt,1.25)){ m.st = 'cut'; m.t = 15*Math.max(.8,m.tree.size)/mult()/(1+S.cutT*.45); } }
      else { m.yaw = Math.atan2(-(m.tree.x-m.x),-(m.tree.z-m.z)); m.ph += dt*8; m.swing = 1; m.t -= dt; if (m.t <= 0){ const t = m.tree; let dx = 0, dz = 0, bw = 1e9; for (let i = 0; i < 12; i++){ const a = i*Math.PI/6+t.rot, x = Math.cos(a), z = Math.sin(a), L = stemLen(t), s = clamp((P.x-t.x)*x+(P.z-t.z)*z,0,L), w = blockers(t,x,z,L).length*2+(Math.hypot(P.x-t.x-x*s,P.z-t.z-z*s) < 3 ? 9 : 0)+((m.x-t.x)*x+(m.z-t.z)*z > .3 ? 3 : 0); if (w < bw){ bw = w; dx = x; dz = z; } } t.taken = null; fell(t,dx,dz,{buck:true}); m.st = 'idle'; m.t = 3; } }
    } else {
      if (m.st === 'idle'){ m.t -= dt; if (m.t <= 0){ m.t = 1.5; let b = null, bd = 1e9; for (const p of pieces) if (!p.taken && canCarry(p)){ const d = Math.hypot(p.x-m.x,p.z-m.z); if (d < bd){ bd = d; b = p; } } if (b){ b.taken = m; m.log = b; m.st = 'go'; } else go(m,-9,-5,2.5,dt*8,2); } }
      else if (m.st === 'go'){ if (!pieces.includes(m.log) || m.log.taken !== m){ m.log = null; m.st = 'idle'; } else if (go(m,(m.log.A.x+m.log.B.x)/2,(m.log.A.z+m.log.B.z)/2,3.6,dt,1.1)){ dropPiece(m.log); if (m.log.nm){ m.log.mesh.remove(m.log.nm); m.log.nm = null; } m.g.add(m.log.mesh); m.log.mesh.position.set(.32,1.75,0); m.log.mesh.quaternion.setFromEuler(new THREE.Euler(-Math.PI/2,0,0)); m.st = 'back'; } }
      else if (go(m,DECK.x+1.5,DECK.z+4.2,2.7*(1+S.haulT*.12),dt,1.6)){ m.log.taken = null; toDeck(m.log); m.log = null; m.st = 'idle'; m.t = .3; }
    }
    m.g.position.set(m.x,H(m.x,m.z),m.z); m.g.rotation.y = m.yaw; const w = m.walk ? Math.sin(m.ph)*.6 : 0; m.legs[0].rotation.x = w; m.legs[1].rotation.x = -w; const sw = m.swing ? 1.1+Math.sin(m.ph)*.7*m.swing : 0; m.arms[0].rotation.x = m.swing ? sw : -w; m.arms[1].rotation.x = m.swing ? sw : m.st === 'back' ? 2.6 : w;
  }
}
