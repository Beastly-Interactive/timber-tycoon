// Mouse and keyboard input, saving and loading, the main loop and start-up. Loaded last.
// All game files share one scope: they are loaded in order by index.html, so a file can use
// anything from a file above it at load time, and anything from any file inside functions.

// ================= modes and input =================
let mode = 'title', locked = false, everLocked = false, free = false, mx = .5, my = .5, t0 = false;
const cv = $('view');
function lock(){ if (locked) return; try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(lockFail); } catch(e){ lockFail(); } }
// A refusal can be temporary (no window focus, or right after Esc), so every click tries again. Until it works, the free mouse steers.
function lockFail(e){ if (e && e.name) console.warn('Mouse capture refused: ' + e.name + ' ' + e.message); if (mode !== 'play' || locked) return; if (everLocked) return toast('Click to take control'); if (!free) toast('Click in the woods to capture the mouse, or move it to an edge to keep turning'); free = true; }
document.addEventListener('pointerlockerror',lockFail);
document.addEventListener('pointerlockchange',() => { const was = locked; locked = document.pointerLockElement === cv; if (locked){ everLocked = true; free = false; } else if (was && mode === 'play') pause(); });
function play(){ mode = 'play'; t0 = true; $('title').hidden = $('office').hidden = true; $('hud').hidden = false; clearKeys(); ac(); lock(); document.activeElement?.blur?.(); }
function pause(){ mode = 'title'; $('title').hidden = false; $('office').hidden = true; $('hud').hidden = true; $('play').textContent = 'Back to work'; $('tagline').textContent = 'Paused. Your company is saved in this browser.'; $('import').hidden = true; clearKeys(); save(); }
function openOffice(){ mode = 'office'; clearKeys(); $('office').hidden = false; office(); if (document.pointerLockElement) document.exitPointerLock(); }
function clearKeys(){ for (const k in K) K[k] = 0; LMB = false; P.wind = -1; cutHold = 0; }
$('play').addEventListener('click',play);
$('keep').addEventListener('click',() => { $('ending').hidden = true; play(); });
cv.addEventListener('mousedown',e => { if (mode !== 'play') return; if (!locked){ lock(); if (!free) return; } if (e.button === 0){ LMB = true; click(); } });
addEventListener('mouseup',e => { if (e.button === 0) LMB = false; });
addEventListener('contextmenu',e => { if (mode === 'play') e.preventDefault(); });
addEventListener('mousemove',e => {
  mx = e.clientX/innerWidth; my = e.clientY/innerHeight; if (mode !== 'play' || !(locked || free)) return;
  const dx = clamp(e.movementX,-250,250), dy = clamp(e.movementY,-250,250); if (P.mill){ if (op){ const d = Math.sign(dx); if (S.millT === 0 && d && d !== op.dir){ op.dir = d; SFX.stroke(); } op.mv += Math.abs(dx); } return; }
  const k = .0021*S.set.sens; P.yaw -= dx*k; P.pitch = clamp(P.pitch-dy*k*(S.set.inv ? -1 : 1),-1.45,1.4);
});
const MAP = {KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyA:'a',ArrowLeft:'a',KeyD:'d',ArrowRight:'d',ShiftLeft:'shift',ShiftRight:'shift'};
addEventListener('keydown',e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Tab' && (mode === 'play' || mode === 'office')){ e.preventDefault(); if (!e.repeat) mode === 'office' ? play() : openOffice(); return; }
  if (e.code === 'Escape'){ if (mode === 'office') play(); else if (mode === 'play') pause(); return; }
  if (mode !== 'play') return; if (MAP[e.code]){ K[MAP[e.code]] = 1; e.preventDefault(); return; } if (e.repeat) return;
  if (e.code === 'Space'){ e.preventDefault(); if (!P.rig && !P.mill && !P.air && !P.carry){ P.air = true; P.vy = 5.6; } }
  else if (e.code === 'KeyE') use(); else if (e.code === 'KeyF') useF(); else if (e.code === 'Digit1') S.tool = 0; else if (e.code === 'Digit2'){ if (S.cutT >= 1) S.tool = 1; else toast('You do not own a chainsaw yet'); }
});
addEventListener('keyup',e => { if (MAP[e.code]) K[MAP[e.code]] = 0; });
addEventListener('blur',clearKeys);
document.documentElement.addEventListener('mouseleave',() => { mx = my = .5; });
document.addEventListener('visibilitychange',() => { if (document.hidden) save(); });
function settings(){ $('sens').value = S.set.sens; $('inv').checked = S.set.inv; $('snd').checked = S.set.snd; $('shad').checked = S.set.shad; applyShadow(); }
function applyShadow(){ sun.castShadow = S.set.shad; }
$('sens').addEventListener('input',e => { S.set.sens = +e.target.value; save(); }); $('inv').addEventListener('change',e => { S.set.inv = e.target.checked; save(); });
$('snd').addEventListener('change',e => { S.set.snd = e.target.checked; if (!e.target.checked) engine(60,0,200); save(); }); $('shad').addEventListener('change',e => { S.set.shad = e.target.checked; applyShadow(); save(); });
function size(){ const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio||1,1.6)); R.setSize(w,h,false); cam.aspect = w/h; cam.updateProjectionMatrix(); } addEventListener('resize',size);

// ================= save =================
const packP = p => [p.sp,+p.q.toFixed(3),+p.x.toFixed(2),+p.z.toFixed(2),+p.a.toFixed(3),+p.len.toFixed(2),+p.r0.toFixed(3),+p.r1.toFixed(3),+(p.lift||0).toFixed(2)];
const unpack = a => ({sp:a[0],q:a[1],x:a[2],z:a[3],a:a[4],len:a[5],r0:a[6],r1:a[7],lift:a[8]});
function snapshot(){
  S.growth = {}; for (const t of T){ if (t.g < 1 || t.down) S.growth[t.i] = +t.g.toFixed(3); } S.noBurl = T.filter(t => t.hadBurl && !t.burl).map(t => t.i);
  S.pieces = pieces.map(packP); if (P.carry) for (const p of [P.carry,...P.more]){ p.x = P.x; p.z = P.z; S.pieces.push(packP(p)); } for (const m of men) if (m.st === 'back' && m.log){ m.log.x = m.x; m.log.z = m.z; S.pieces.push(packP(m.log)); }
  S.rigs = {}; for (const id in rigs){ const r = rigs[id]; S.rigs[id] = {x:+r.x.toFixed(2),z:+r.z.toFixed(2),yaw:+r.yaw.toFixed(3),load:r.load.map(packP)}; }
  S.pos = P.rig ? [P.rig.x+2.5,P.rig.z,P.yaw] : [P.x,P.z,P.yaw]; const o = {...S}; if (op) o.deck = [...op.logs,...S.deck]; return o;
}
function save(){ if (!t0) return; try { localStorage.setItem(KEY,JSON.stringify(snapshot())); } catch(e){} }
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
function rebuild(){
  for (const p of pieces) killMesh(p); pieces = []; if (P.carry) [P.carry,...P.more].forEach(killMesh); P.carry = null; P.more = []; P.rig = null; P.mill = false; op = null; proc = null; unload = null; falls.splice(0).forEach(f => scene.remove(f.g));
  for (const m of men.splice(0)) scene.remove(m.g); for (const id in rigs){ scene.remove(rigs[id].g); delete rigs[id]; }
  const gone = new Set(S.noBurl||[]); for (const t of T){ t.hadBurl = t.hadBurl||t.burl; t.burl = gone.has(t.i) ? 0 : t.hadBurl; t.g = S.growth[t.i] ?? 1; if (t.g < 1 && !S.done[t.sec]) t.g = -.12; t.down = false; t.dmg = 0; t.taken = null; if (t.nm){ scene.remove(t.nm); t.nm = null; } }
  if (!S.hide) S.hide = [0,1,2,3,4,5].map(i => { const l = T.filter(t => t.sec === i && t.g >= 1); return l.length ? l[Math.floor(Math.random()*l.length)].i : -1; });
  $('find').hidden = true; endT = 0;
  for (const a of S.pieces) addPiece(unpack(a)); syncRigs(); for (const id in S.rigs) if (rigs[id]){ const r = rigs[id], s = S.rigs[id]; r.x = s.x; r.z = s.z; r.yaw = s.yaw; poseRig(r,0); for (const a of s.load||[]) loadPiece(r,addPiece(unpack(a)),true); poseRig(r,.1); }
  [P.x,P.z,P.yaw] = S.pos; P.pitch = -.05; pushOut(P,.4); P.y = H(P.x,P.z); if (S.tool > S.cutT) S.tool = 0; syncCrew(); applySeason(); redrawTrees(); syncYard(); settings();
}
$('import').addEventListener('click',() => {
  const o = read(OLD); if (!o) return; const n = (v,m) => clamp(Math.floor(+v||0),0,m);
  S = Object.assign(fresh(),{money:Math.max(0,+o.money||0),cutT:n(o.cutT,4),haulT:n(o.haulT,5),millT:n(o.millT,4),land:TRACTS.map((_,i) => i <= n(o.land,5) ? 1 : 0),boards:n(o.boards,1e9),fallers:n(o.fallers,4),sawyers:n(o.sawyers,4),planters:n(o.planters,5),kiln:!!o.kiln,truck:!!o.truck,dispatch:!!o.dispatch,maint:n(o.maint,6),rep:n(o.rep,1e6),run:+o.runEarned||0,earned:+o.earned||0,trees:n(o.trees,1e12),made:n(o.made,1e12),orders:n(o.contractsDone,1e9),burls:n(o.burls,1e9)});
  if (S.cutT) S.tool = 1; rebuild(); play();
});

// ================= loop =================
let last = performance.now(), hudT = 0, saveT = 0, spin = 0;
function step(dt){
  if (P.rig){ drive(P.rig,dt); P.x = P.rig.x; P.z = P.rig.z; } else if (!P.mill) walk(dt);
  if (free && mode === 'play' && !P.mill){ const e = v => v < .12 ? (v-.12)/.12 : v > .88 ? (v-.88)/.12 : 0; P.yaw -= e(mx)*dt*2; P.pitch = clamp(P.pitch-e(my)*dt,-1.4,1.4); }
  tickWorld(dt); tickFalls(dt); tickProc(dt); tickMen(dt); for (const id in rigs) poseRig(rigs[id],dt);
}
function frame(now){
  const dt = Math.min(.05,(now-last)/1000); last = now; let sawing = false;
  if (mode === 'play') step(dt);
  if (mode !== 'title') sawing = tickMill(dt);
  if (mode === 'title' && !t0){ spin += dt*.035; const a = Math.sin(spin)*.35; cam.position.set(-9+Math.sin(a)*14,5.2,13); cam.lookAt(5,4.6,-16); }
  else {
    shake = Math.max(0,shake-dt*1.2); const sx = (Math.random()-.5)*shake*.06, sy = (Math.random()-.5)*shake*.06;
    if (P.mill){ VA.set(S.millT > 2 ? 1.4 : .6,2.25,MZ+3.1); cam.position.lerp(VA,1-Math.exp(-dt*9)); cam.rotation.set(lerp(cam.rotation.x,-.42,1-Math.exp(-dt*9)),.12,0); }
    else if (P.rig){ const s = P.rig.d.seat; cam.position.copy(P.rig.g.localToWorld(VA.set(...s))); if (P.rig.id === 'horse') cam.position.y += Math.abs(Math.sin(P.rig.anim*1.7))*.07; cam.rotation.set(P.pitch+sy,P.yaw+sx,0); }
    else { cam.position.set(P.x,P.y+(knockT > .5 ? .5 : 1.72)+Math.abs(Math.sin(P.bob))*.05,P.z); cam.rotation.set(P.pitch+sy,P.yaw+sx,knockT > .5 ? .7 : 0); }
  }
  cam.updateMatrixWorld(); sky.position.copy(cam.position); clouds.rotation.y += dt*.0016;
  if (mode === 'play'){ findAim(); work(dt); const r = P.rig;
    if (S.tool === 1 && !r && !P.carry && !P.mill) engine(LMB ? 148 : 62,LMB ? .07 : .018,LMB ? 2600 : 700); else if (P.mill && S.millT) engine(sawing ? 190-op?.str*50 : 120,sawing ? .05 : .02,sawing ? 3000 : 900); else if (r && r.id !== 'horse') engine(38+Math.abs(r.v)*5+(cutHold || proc ? 45 : 0),.055,420+Math.abs(r.v)*40+(cutHold || proc ? 900 : 0)); else engine(60,0,300);
  } else { guide.visible = false; if (eng) engine(60,0,300); }
  toolPose(dt); tickPuffs(dt); tickWeather(dt); tickToast(dt);
  const fx = cam.position.x, fz = cam.position.z; sun.target.position.set(Math.round(fx/3)*3,0,Math.round(fz/3)*3); sun.position.copy(sun.target.position).addScaledVector(SUNDIR,130);
  hudT += dt; if (hudT > .07){ hudT = 0; syncYard(); if (mode === 'play') hud(); } saveT += dt; if (saveT > 6){ saveT = 0; if (mode === 'office') office(); save(); }
  R.render(scene,cam); requestAnimationFrame(frame);
}
function start(data){
  const s = data && data.v ? data : read(KEY); if (s && s.v) { const f = fresh(); S = Object.assign(f,s); S.set = Object.assign(fresh().set,s.set); t0 = false; }
  rebuild(); size(); const touch = matchMedia('(hover:none) and (pointer:coarse)').matches;
  $('play').disabled = false; $('play').textContent = s && s.v ? 'Continue' : 'Start work'; if (s && s.v) $('tagline').textContent = 'Your company is where you left it: ' + cash(S.money) + ' in the bank, ' + S.land.filter(Boolean).length + (S.land.filter(Boolean).length > 1 ? ' tracts' : ' tract') + ' of timber.';
  const old = read(OLD); $('import').hidden = !(old && S.trees < 5 && !S.rep && (old.earned > 0 || old.money > 0)); if (touch){ $('warn').hidden = false; $('warn').textContent = 'This game needs a mouse and keyboard. Open it on a computer to play.'; }
  window.claude?.hot?.snapshot?.(() => snapshot()); requestAnimationFrame(t => { last = t; frame(t); });
}
const hot = window.claude?.hot; hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
