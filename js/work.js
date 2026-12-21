// Felling trees, clearing tracts, and the machines (rigs).
// All game files share one scope: they are loaded in order by index.html, so a file can use
// anything from a file above it at load time, and anything from any file inside functions.

// ================= felling =================
const falls = [];
const standing = i => T.reduce((a,t) => a + (t.sec === i && t.g >= 1 && !t.down ? 1 : 0),0), SIZE = [0,1,2,3,4,5].map(i => T.filter(t => t.sec === i).length);
const cleared = i => S.done[i] ? 1 : 1-standing(i)/SIZE[i], valley = () => [0,1,2,3,4,5].reduce((a,i) => a+cleared(i)*SIZE[i],0)/T.length;
const pct = f => (f >= 1 ? 100 : Math.min(99,Math.floor(f*100))) + '%';
let findT = 0, endT = 0;
// Called for every tree that comes down, whoever cut it.
function treeDown(t){
  const i = t.sec; if (S.done[i]) return;
  if (S.hide && S.hide[i] === t.i && !S.got[i]){ S.got[i] = 1; const f = FINDS[i]; earn(f[2]); $('find').innerHTML = `<b>${f[0]}</b>${f[1]}<br><br>Found inside the tree. Worth ${cash(f[2])}. It is kept in the office under Company.`; $('find').hidden = false; findT = 14; SFX.buy(); }
  const c = cleared(i), m = Math.floor(c*4); if (m > S.mark[i] && m < 4){ S.mark[i] = m; toast(TRACTS[i].name + ' is ' + m*25 + '% cleared'); }
}
function checkCleared(){
  for (let i = 0; i < 6; i++) if (!S.done[i] && S.land[i] && !T.some(t => t.sec === i && (t.g >= 1 || t.down))){
    S.done[i] = 1; earn(BONUS[i]); SFX.cash(); SFX.buy(); toast(TRACTS[i].name + ' is 100% cleared, +' + cash(BONUS[i])); toast('It has been replanted. New trees will grow there');
    for (const t of T) if (t.sec === i){ t.g = .02+((t.i*7)%10)/100; putTree(t,IT); } save();
  }
  if (!S.won && S.done.every(Boolean) && !endT) endT = 5;
}
function ending(){
  S.won = true; mode = 'end'; clearKeys(); $('hud').hidden = true; $('ending').hidden = false; if (document.pointerLockElement) document.exitPointerLock(); const h = Math.floor(S.play/3600), m = Math.floor(S.play/60)%60;
  $('endStats').innerHTML = [['Time on the job',(h ? h + ' h ' : '') + m + ' min'],['Trees felled',fmt(S.trees)],['Boards milled',fmt(S.made)],['Earned',cash(S.earned)]].map(x => `<div class="st"><span>${x[0]}</span><b>${x[1]}</b></div>`).join(''); SFX.cash(); save();
}
function stemLen(t){ return SPECIES[t.sp].h*scaleOf(t)*.8; }
function blockers(t,dx,dz,len){ return near(t.x+dx*len/2,t.z+dz*len/2,len/2+2).filter(o => o !== t && o.g > .35 && !o.down && (() => { const s = clamp((o.x-t.x)*dx+(o.z-t.z)*dz,0,len); return s > 1 && (o.x-t.x-dx*s)**2+(o.z-t.z-dz*s)**2 < .9; })()); }
function fell(t,dx,dz,opt){
  opt = opt || {}; const s = scaleOf(t), g = new THREE.Group(), wide = t.size > 1.3 ? 1.25 : 1;
  const a = new THREE.Mesh(GEO[t.sp].tr,barkM[t.sp]), b = new THREE.Mesh(GEO[t.sp].lf,leafM); a.castShadow = b.castShadow = true; g.add(a,b); g.scale.set(s*wide,s,s*wide); g.position.set(t.x,t.y+.4,t.z); g.quaternion.setFromAxisAngle(UP,t.rot); scene.add(g);
  const len = stemLen(t), rad = trunkR(t);
  falls.push({g,t,dx,dz,a:0,v:.1,len,rad,q0:g.quaternion.clone(),opt,q:SPECIES[t.sp].q*Math.pow(t.size,1.2),size:s});
  t.down = true; t.g = -.12; t.dmg = 0; if (t.nm){ scene.remove(t.nm); t.nm = null; } S.trees++; putTree(t,IT); treeDown(t); SFX.crack();
}
function tickFalls(dt){
  for (let i = falls.length-1; i >= 0; i--){
    const f = falls[i], t = f.t, hx = t.x+f.dx*f.len, hz = t.z+f.dz*f.len, stop = Math.PI/2 - Math.atan2(H(hx,hz)-t.y,f.len);
    f.v += (2.3*Math.sin(f.a)+.22)*dt*(f.opt.soft ? 1.6 : 1); f.a = Math.min(stop,f.a+f.v*dt);
    f.g.quaternion.setFromAxisAngle(VA.set(f.dz,0,-f.dx),f.a).multiply(f.q0);
    if (f.a >= stop) { falls.splice(i,1); land(f,hx,hz); }
  }
}
function land(f,hx,hz){
  const t = f.t; scene.remove(f.g); t.down = false; putTree(t,IT);
  const d = Math.hypot(P.x-t.x,P.z-t.z), loud = clamp(1.2-d/90,.1,1); SFX.thud(loud); shake = Math.max(shake,loud*.5);
  for (let s = 2; s < f.len*1.2; s += 1.1) puff(t.x+f.dx*s,H(t.x+f.dx*s,t.z+f.dz*s)+.6,t.z+f.dz*s,5,s > f.len*.4 ? SPECIES[t.sp].leaf : (SEA === 3 ? '#ffffff' : '#a08a68'),5,.3,1);
  let len = f.len; const hit = f.opt.soft ? [] : blockers(t,f.dx,f.dz,f.len*.95);
  if (hit.length){ len = Math.max(LOG*1.02,f.len-LOG); if (f.opt.mine) toast('It hit a standing tree and the top broke off. Aim for a gap'); }
  else if (f.opt.mine && S.trees > 1) toast('Clean drop');
  const p = {sp:t.sp,q:f.q,a:Math.atan2(f.dz,f.dx),x:t.x+f.dx*.5,z:t.z+f.dz*.5,r0:f.rad*.95,r1:f.rad*(1-len/f.len*.6),len};
  if (f.opt.buck) bucked(p); else addPiece(p);
  // standing under it
  if (!P.rig && !P.mill){ const s = clamp((P.x-t.x)*f.dx+(P.z-t.z)*f.dz,0,f.len); if (s > 1.2 && Math.hypot(P.x-t.x-f.dx*s,P.z-t.z-f.dz*s) < 1.1) knockOut(); }
}
function bucked(p){
  const n = Math.max(1,Math.floor(p.len/LOG+.05)), c = Math.cos(p.a), s = Math.sin(p.a);
  for (let i = 0; i < n; i++){ const k = i*LOG; if (p.len-k < 1.5) break; addPiece({...p,mesh:null,x:p.x+c*(k+i*.15),z:p.z+s*(k+i*.15),len:Math.min(LOG,p.len-k),r0:lerp(p.r0,p.r1,k/p.len),r1:lerp(p.r0,p.r1,Math.min(1,(k+LOG)/p.len))}); }
}
let knockT = 0;
function knockOut(){ knockT = 2.6; if (P.carry) setDown(); $('knock').style.opacity = .96; SFX.thud(1); toast('The tree clipped you. Stay out of the fall line'); setTimeout(() => { $('knock').style.opacity = 0; },1900); }

// fall line guide and notch
const guide = new THREE.Mesh(new THREE.PlaneGeometry(1,1,1,14).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#7fff9a',transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide})); guide.visible = false; guide.frustumCulled = false; scene.add(guide);
function showGuide(t,dx,dz){
  const len = stemLen(t), bad = blockers(t,dx,dz,len*.95).length, p = guide.geometry.attributes.position; guide.visible = true; guide.material.color.set(bad ? '#ff4a36' : '#f6ffd0');
  for (let i = 0; i <= 14; i++) for (let j = 0; j < 2; j++){ const s = .6+i/14*len, w = (j ? 1 : -1)*(.95+Math.pow(i/14,2)*2.3), x = t.x+dx*s-dz*w, z = t.z+dz*s+dx*w; p.setXYZ(i*2+j,x,H(x,z)+.16,z); }
  p.needsUpdate = true; return bad;
}
const notchG = new THREE.BoxGeometry(1,.13,1), notchM = new THREE.MeshLambertMaterial({color:'#f1cf96'});
function notchTree(t,f){ if (!t.nm){ t.nm = new THREE.Mesh(notchG,notchM); scene.add(t.nm); } const r = trunkR(t); t.nm.scale.set(r*1.5,1,r*2*Math.max(.12,f)); t.nm.position.set(t.x-t.nx*(r*1.02-r*f),t.ny,t.z-t.nz*(r*1.02-r*f)); t.nm.rotation.y = Math.atan2(t.nx,t.nz); }
function notchPiece(p,f){ if (!p.nm){ p.nm = new THREE.Mesh(new THREE.BoxGeometry(1,.06,1),notchM); p.mesh.add(p.nm); } const r = lerp(p.r0,p.r1,p.cutS/p.len); p.nm.scale.set(r*2.08,1,r*2.08*Math.max(.25,f)); p.nm.position.y = p.cutS-p.len/2; }
function hitTree(t,power,y,dx,dz,who){
  if (t.ny == null || !t.dmg){ t.ny = y; t.nx = dx; t.nz = dz; }
  const clean = Math.abs(y-t.ny) < .2; t.dmg += power*(clean ? 1 : .4)*handPower(); const hp = treeHp(t), r = trunkR(t);
  puff(t.x-dx*r,t.ny,t.z-dz*r,who === 'saw' ? 2 : 8,'#f0d09a',2.6,.07); if (t.dmg >= hp) fell(t,dx,dz,{mine:true}); else notchTree(t,t.dmg/hp);
  return clean;
}
const treeHp = t => 5.4*Math.pow(scaleOf(t),1.5);
const snap = (p,s) => { const m = Math.round(s/LOG)*LOG; return m > 0 && m < p.len-.6 && Math.abs(s-m) < .4 ? m : s; };
function hitPiece(p,power,s){
  if (p.cutS == null || Math.abs(p.cutS-s) > .45){ p.cutS = snap(p,clamp(s,.3,p.len-.3)); p.dmg = 0; }
  p.dmg += power*handPower(); const c = Math.cos(p.a), n = Math.sin(p.a); puff(p.x+c*p.cutS,H(p.x+c*p.cutS,p.z+n*p.cutS)+p.r0*1.8,p.z+n*p.cutS,4,'#f0d09a',2.2,.06);
  if (p.dmg >= 2){ const good = isTrue(p.cutS); const k = split(p,p.cutS); toast(good ? 'True-length log' : k ? 'Off the mark. Cut on the orange rings for full value' : 'Trimmed'); return true; }
  notchPiece(p,p.dmg/2);
}

// ================= rigs =================
const RIGS = {
  horse:{name:'Draft horse', kind:'haul', t:1, v:6.5, acc:7, turn:2, r:1, seat:[0,2.45,.1], back:2.2, drag:1, reach:6.5, park:[-22,12]},
  atv:{name:'ATV', kind:'haul', t:2, v:13, acc:9, turn:2, r:1, seat:[0,1.62,.35], back:2.6, drag:1, reach:6.5, park:[-17,16]},
  skidder:{name:'Skidder', kind:'haul', t:3, v:9, acc:6, turn:1.5, r:1.7, seat:[0,2.95,.2], back:3, drag:1, reach:16, long:1, park:[-10,19]},
  forwarder:{name:'Forwarder', kind:'haul', t:4, v:8.5, acc:5, turn:1.25, r:1.8, seat:[0,3,-2.2], back:1.1, reach:10, arm:[0,2.5,-.7,4.6,4.6], park:[-2,22]},
  truck:{name:'Log truck', kind:'haul', t:5, v:15, acc:5, turn:1.05, r:1.9, seat:[-.45,2.85,-3], back:1.8, reach:10, arm:[0,2.6,-1.3,4.6,4.6], park:[7,21]},
  skid:{name:'Skid steer', kind:'fell', t:2, v:6.5, acc:8, turn:2.3, r:1.25, seat:[0,2.05,.2], time:1.5, reach:6, arm:[.85,1.75,-.4,2.5,2.6], park:[-27,4]},
  buncher:{name:'Feller buncher', kind:'fell', t:3, v:5.5, acc:6, turn:1.7, r:1.7, seat:[-.3,3,-.2], time:.8, soft:1, reach:8, arm:[.5,2.4,-.9,3.4,3.6], park:[-28,-3]},
  harvester:{name:'Harvester', kind:'fell', t:4, v:6, acc:6, turn:1.5, r:1.8, seat:[-.3,3.1,-.7], time:.7, soft:1, proc:1, reach:11, arm:[.6,2.7,-1.1,5,5], park:[-27,-11]}
};
function cab(k,x,y,z,w,h,d,c){ for (const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) k.box(.09,h,.09,c,x+a*w/2,y+h/2,z+b*d/2); return k.box(w+.2,.1,d+.2,c,x,y+h,z).box(.5,.14,.5,'#2b2b2b',x,y+.42,z+.15).box(.5,.6,.12,'#2b2b2b',x,y+.75,z+.42); }
function tracks(k,x,l){ for (const s of [-x,x]){ k.box(.5,.75,l,'#242424',s,.42,0); for (let i = 0; i < 5; i++) k.cyl(.22,.22,.54,'#7b7f83',8,s,.36,-l/2+.4+i*(l-.8)/4,0,0,Math.PI/2); } return k; }
const BODY = {
  horse(){ const c = '#8a5630', k = new Kit(); k.cyl(.48,.55,1.9,c,9,0,1.55,.1,Math.PI/2).box(.34,1.1,.5,c,0,2.05,-1.05,-.6).box(.28,.34,.78,c,0,2.5,-1.6,.35).box(.1,1,.3,'#2e1c10',0,2.25,-.85,-.6).box(.06,.2,.1,c,-.1,2.78,-1.3).box(.06,.2,.1,c,.1,2.78,-1.3).box(.14,.9,.14,'#2e1c10',0,1.35,1.2,.25).box(.8,.12,.7,'#54301a',0,2.08,.15).cyl(.5,.5,.16,'#3a2416',10,0,1.75,-.7,1.2).box(.05,.05,2.6,'#4a3018',-.62,1.3,.9).box(.05,.05,2.6,'#4a3018',.62,1.3,.9); return k; },
  atv(){ const k = new Kit(); for (const x of [-.6,.6]) for (const z of [-.8,.8]) k.wheel(.38,.32,x,.38,z); k.box(.8,.35,1.9,'#c23a2c',0,.8,0).box(1.35,.1,.6,'#a52f23',0,.95,-.8).box(1.35,.1,.6,'#a52f23',0,.95,.8).box(.4,.16,.8,'#222',0,1.05,.3).box(.9,.05,.05,'#222',0,1.28,-.45).box(.1,.4,.1,'#222',0,1.1,-.5).box(.22,.14,.1,'#ffeeb0',0,1,-1).wheel(.34,.2,-.7,.34,2).wheel(.34,.2,.7,.34,2).box(.07,1,.07,'#6d7378',-.55,.8,2,0,0,-.35).box(.07,1,.07,'#6d7378',.55,.8,2,0,0,.35).box(.8,.08,.08,'#6d7378',0,1.28,2).box(.07,.07,1.3,'#6d7378',0,.75,1.5); return k; },
  skidder(){ const k = new Kit(), c = '#6f9130'; for (const x of [-1.15,1.15]) for (const z of [-1.6,1.35]) k.wheel(.85,.6,x,.85,z); k.box(1.4,.8,1.9,c,0,1.5,-1.75).box(1.5,.5,2,c,0,1.3,.7).box(2.4,.8,.15,'#8f979c',0,.75,-2.9).box(.14,.8,.14,'#333',.4,2.3,-2).box(1.5,1.5,.2,c,0,2,1.7).cyl(.3,.3,1,'#444',10,0,1.75,1.35,0,0,Math.PI/2); return cab(k,0,1.75,.2,1.35,1.7,1.3,'#2d3a1b'); },
  forwarder(){ const k = new Kit(), c = '#e4ac1c'; for (const x of [-1.15,1.15]) for (const z of [-2.7,.6,2.1]) k.wheel(.75,.55,x,.75,z); k.box(1.7,.6,2.6,c,0,1.4,-2.3).box(1.6,.25,4.6,'#4b5358',0,1.25,1.4).box(1.4,.6,.7,c,0,1.9,-3.4).box(2.2,1.8,.1,'#4b5358',0,2.2,-.55); for (const z of [0,1.7,3.4]) for (const x of [-1.05,1.05]) k.box(.1,1.7,.1,'#5c666c',x,2.1,z); return cab(k,0,1.75,-2.2,1.5,1.75,1.4,'#333'); },
  truck(){ const k = new Kit(), c = '#b8362a'; for (const x of [-1.05,1.05]) for (const z of [-4.2,.2,1.3,4,5]) k.wheel(.55,.4,x,.55,z); k.box(.9,.25,10,'#3d4448',0,.95,.6).box(2,1,1.4,c,0,1.6,-4.6).box(2.1,.9,1.7,c,0,1.55,-3).box(2,.3,.15,'#d4d9dc',0,.9,-5.35).box(.5,.3,.1,'#fff2b8',-.7,1.5,-5.32).box(.5,.3,.1,'#fff2b8',.7,1.5,-5.32).cyl(.08,.08,2.2,'#d4d9dc',8,1,2.6,-2,0,0,0); for (const z of [.2,2.4,4.8]){ k.box(2.2,.16,.16,'#5c666c',0,1.2,z); for (const x of [-1.08,1.08]) k.box(.1,1.8,.1,'#5c666c',x,2,z); } return cab(k,0,1.6,-3,2,1.75,1.6,c); },
  skid(){ const k = new Kit(), c = '#e8731c'; for (const x of [-.8,.8]) for (const z of [-.6,.6]) k.wheel(.42,.36,x,.42,z); k.box(1.2,.8,1.8,c,0,.95,.2).box(.16,.16,1.6,c,-.72,1.7,.1).box(.16,.16,1.6,c,.72,1.7,.1).box(1.1,.6,.5,'#2d2d2d',0,1.5,1); return cab(k,0,1.05,.05,1.1,1.45,1.1,'#2d2d2d'); },
  buncher(){ const k = tracks(new Kit(),1.15,3.6), c = '#e4ac1c'; k.box(2.5,.9,2.7,c,0,1.4,.4).box(1.1,.8,1,c,.6,2.2,1.1).box(.14,.7,.14,'#333',.9,2.8,1.3); return cab(k,-.35,1.8,-.2,1.3,1.75,1.3,'#333'); },
  harvester(){ const k = new Kit(), c = '#2f8a57'; for (const x of [-1.2,1.2]) for (const z of [-1.9,-.6,1.9]) k.wheel(.75,.55,x,.75,z); k.box(1.9,.7,2.4,c,0,1.5,-1).box(1.8,1.1,2,c,0,1.8,1.7).box(1.5,.1,1.4,'#1f5d3a',0,2.4,1.7).box(.14,.7,.14,'#333',.6,2.8,2.1); return cab(k,-.35,1.85,-.7,1.3,1.75,1.4,'#333'); }
};
const rigs = {};
function makeRig(id){
  const d = RIGS[id], g = new THREE.Group(); g.add(BODY[id]().mesh()); g.rotation.order = 'YXZ';
  const r = {id,d,g,x:d.park[0],z:d.park[1],yaw:id === 'truck' || id === 'forwarder' ? Math.PI/2 : Math.PI/2,v:0,load:[],anim:0};
  if (id === 'horse'){ r.legs = []; for (const [x,z] of [[-.25,-.6],[.25,-.6],[-.25,.8],[.25,.8]]){ const l = new THREE.Group(); l.position.set(x,1.25,z); l.add(new Kit().box(.17,1.1,.19,'#7a4a28',0,-.55,0).box(.21,.2,.25,'#2e1c10',0,-1.12,0).mesh()); g.add(l); r.legs.push(l); } }
  if (d.arm){
    const [ax,ay,az,l1,l2] = d.arm, base = new THREE.Group(), s1 = new THREE.Group(), s2 = new THREE.Group(), hd = new THREE.Group(), col = {skid:'#e8731c',harvester:'#2f8a57'}[id]||'#e4ac1c'; base.position.set(ax,ay,az);
    s1.add(new Kit().box(.26,.3,l1,col,0,0,-l1/2).cyl(.07,.07,l1*.6,'#d5dade',6,.2,-.1,-l1*.45,Math.PI/2).mesh()); s2.position.z = -l1; s2.add(new Kit().box(.2,.22,l2,col,0,0,-l2/2).cyl(.16,.16,.34,'#333',8,0,0,0,0,0,Math.PI/2).mesh()); hd.position.z = -l2;
    hd.add(d.kind === 'fell' ? new Kit().box(.5,1,.4,'#33383c',0,-.3,.1).box(.1,.14,.6,'#c9ced2',-.3,-.1,-.2,0,.5).box(.1,.14,.6,'#c9ced2',.3,-.1,-.2,0,-.5).cyl(.34,.34,.05,'#dfe3e6',14,0,-.78,-.15).box(.52,.14,.42,col,0,.2,.1).mesh() : new Kit().box(.2,.4,.2,'#333',0,-.2,0).box(.09,.7,.16,'#4b5358',-.28,-.65,0,0,0,.35).box(.09,.7,.16,'#4b5358',.28,-.65,0,0,0,-.35).mesh());
    s2.add(hd); s1.add(s2); base.add(s1); g.add(base); r.arm = {base,s1,s2,hd,cur:new V3(ax,ay-.2,az-l1*.95-.3),rest:new V3(ax,ay+.1,az-l1*.95-.3),goal:null}; if (d.kind === 'haul') r.arm.rest.set(ax,ay+1.6,az+2.4); r.arm.cur.copy(r.arm.rest);
  }
  scene.add(g); rigs[id] = r; poseRig(r,0); return r;
}
function owned(id){ const d = RIGS[id]; return d.kind === 'haul' ? S.haulT >= d.t : S.cutT >= d.t; }
function syncRigs(){ for (const id in RIGS) if (owned(id) && !rigs[id]) makeRig(id); }
function fwd(yaw){ return [-Math.sin(yaw),-Math.cos(yaw)]; }
function poseRig(r,dt){
  const [fx,fz] = fwd(r.yaw), L = r.d.r, a = H(r.x+fx*L,r.z+fz*L), b = H(r.x-fx*L,r.z-fz*L), c = H(r.x-fz*L*.7,r.z+fx*L*.7), e = H(r.x+fz*L*.7,r.z-fx*L*.7);
  r.g.position.set(r.x,(a+b+c+e)/4,r.z); r.g.rotation.set(Math.atan2(a-b,L*2),r.yaw,Math.atan2(c-e,L*1.4)*1);
  r.anim += r.v*dt; if (r.legs) r.legs.forEach((l,i) => { l.rotation.x = Math.sin(r.anim*1.7+(i === 0 || i === 3 ? 0 : Math.PI))*.5*clamp(Math.abs(r.v)/2,0,1); });
  if (r.arm) poseArm(r,dt); r.g.updateMatrixWorld();
  for (const p of r.load) if (p.k < 1){ p.k = Math.min(1,p.k+dt*2.6); const u = p.k*p.k*(3-2*p.k); p.mesh.position.lerpVectors(p.p0,p.p1,u); p.mesh.position.y += Math.sin(u*Math.PI)*1.6; p.mesh.quaternion.slerpQuaternions(p.q0,p.q1,u); }
}
function poseArm(r,dt){
  const A = r.arm, [ax,ay,az,l1,l2] = r.d.arm; VA.copy(A.goal ? r.g.worldToLocal(VB.copy(A.goal)) : A.rest); A.cur.lerp(VA,1-Math.exp(-dt*9));
  const dx = A.cur.x-ax, dy = A.cur.y-ay, dz = A.cur.z-az, u = Math.hypot(dx,dz), D = clamp(Math.hypot(u,dy),Math.abs(l1-l2)+.2,l1+l2-.02), q = Math.atan2(dy,u), k = Math.acos(clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1)), a1 = q+k;
  const a2 = Math.atan2(D*Math.sin(q)-l1*Math.sin(a1),D*Math.cos(q)-l1*Math.cos(a1));
  A.base.rotation.y = Math.atan2(-dx,-dz); A.s1.rotation.x = a1; A.s2.rotation.x = a2-a1; A.hd.rotation.x = -a2;
}
const loadUnits = r => r.load.reduce((a,p) => a+units(p),0);
const canCarry = p => p.len <= LOG+1.2;
function slot(r,p,i){
  if (r.d.drag){ const w = r.d.long ? 5 : 3, c = i%w, row = Math.floor(i/w); p.p1 = new V3((c-(w-1)/2)*.52,.5+row*.4+(r.id === 'atv' ? .12 : 0),r.d.back+p.len/2); p.q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2+.1,0,0)); }
  else { const two = r.id === 'truck', bay = two ? Math.floor(i/5)%2 : 0, c = i%5, row = Math.floor(i/(two ? 10 : 5)); p.p1 = new V3((c-2)*.42,1.6+row*.38,r.d.back+(r.id === 'truck' ? -.2+bay*3.2 : .6)); p.q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,0)); }
}
function loadPiece(r,p,instant){ dropPiece(p); p.taken = null; if (p.nm){ p.mesh.remove(p.nm); p.nm = null; p.cutS = null; p.dmg = 0; } r.g.updateMatrixWorld(); r.g.attach(p.mesh); p.p0 = p.mesh.position.clone(); p.q0 = p.mesh.quaternion.clone(); slot(r,p,r.load.length); p.k = instant ? .999 : 0; r.load.push(p); }
function toDeck(p){ S.deck.push({sp:p.sp,len:+p.len.toFixed(2),q:+p.q.toFixed(3)}); killMesh(p); }
const atDeck = (x,z) => Math.hypot(x-DECK.x,z-DECK.z) < 10.5;
let unload = null;
function unloadRig(r){
  if (!r.load.length) return toast('Nothing loaded');
  if (atDeck(r.x,r.z)) unload = {r,t:0,n:r.load.length};
  else { const [fx,fz] = fwd(r.yaw); r.load.forEach((p,i) => { p.x = r.x-fx*(r.d.r+1.5)+fz*(i%5-2)*.6; p.z = r.z-fz*(r.d.r+1.5)-fx*(i%5-2)*.6; p.a = Math.atan2(-fz,-fx); p.lift = Math.floor(i/5)*.45; scene.attach(p.mesh); lay(p); pieces.push(p); }); r.load = []; toast('Logs set down'); }
}
function parkAll(){ for (const id in rigs){ const r = rigs[id]; if (r === P.rig) continue; [r.x,r.z] = r.d.park; r.yaw = Math.PI/2; r.v = 0; poseRig(r,0); } toast('Rigs are back in the yard'); }
function pushOut(o,r){
  let hit = false;
  for (const w of walls){ const cx = clamp(o.x,w[0],w[1]), cz = clamp(o.z,w[2],w[3]), dx = o.x-cx, dz = o.z-cz, d = Math.hypot(dx,dz); if (d < r){ hit = true; if (d > 1e-4){ o.x = cx+dx/d*r; o.z = cz+dz/d*r; } else o.z = w[3]+r; } }
  if (S.kiln){ const cx = clamp(o.x,17.5,22.5), cz = clamp(o.z,-16,-12), dx = o.x-cx, dz = o.z-cz, d = Math.hypot(dx,dz); if (d < r && d > 1e-4){ o.x = cx+dx/d*r; o.z = cz+dz/d*r; hit = true; } }
  for (const t of near(o.x,o.z,r+1.2)) if (t.g > .4 && !t.down){ const dx = o.x-t.x, dz = o.z-t.z, d = Math.hypot(dx,dz), m = r+trunkR(t); if (d < m && d > 1e-4){ o.x = t.x+dx/d*m; o.z = t.z+dz/d*m; hit = true; } }
  const d = Math.hypot(o.x,o.z); if (d > MAXR){ o.x *= MAXR/d; o.z *= MAXR/d; hit = true; }
  return hit;
}
function drive(r,dt){
  const f = (K.w ? 1 : 0)-(K.s ? 1 : 0), st = (K.a ? 1 : 0)-(K.d ? 1 : 0), max = r.d.v*season().v*(1+.07*up('motor'))*(r.d.kind === 'haul' ? 1-.25*loadUnits(r)/rigCap(r.d.t) : 1), goal = f*(f < 0 ? max*.5 : max);
  r.v += clamp(goal-r.v,-r.d.acc*dt*(f ? 1 : 1.3),r.d.acc*dt);
  const tank = r.d.kind === 'fell', sp = tank ? .55+.45*Math.min(1,Math.abs(r.v)/3) : clamp(r.v/3.2,-1,1), dy = st*r.d.turn*sp*dt*(tank ? 1 : 1-.35*Math.abs(r.v)/r.d.v);
  r.yaw += dy; P.yaw += dy; const [fx,fz] = fwd(r.yaw), ox = r.x, oz = r.z; r.x += fx*r.v*dt; r.z += fz*r.v*dt;
  if (pushOut(r,r.d.r) && Math.abs(r.v) > 2.5){ const real = Math.hypot(r.x-ox,r.z-oz)/dt; if (real < Math.abs(r.v)*.7){ SFX.log(); shake = .25; r.v *= .3; } }
  if (r.id === 'horse'){ horseT -= Math.abs(r.v)*dt; if (horseT < 0){ horseT = 1.5; SFX.horse(); } }
  if (Math.abs(r.v) > 4 && SEA !== 3 && Math.random() < dt*9) puff(r.x-fx*r.d.r,H(r.x,r.z)+.2,r.z-fz*r.d.r,1,SEA ? '#b59a70' : '#6d5136',1.5,.18);
}
let horseT = 1;
