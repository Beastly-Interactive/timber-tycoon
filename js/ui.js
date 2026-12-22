// World clock and seasons, the on-screen HUD and the office (Tab) screens.
// All game files share one scope: they are loaded in order by index.html, so a file can use
// anything from a file above it at load time, and anything from any file inside functions.

// ================= world clock =================
let SEA = 0, growT = 0, truckFx = 0;
const lorry = new THREE.Group(); lorry.add(new Kit().wheel(.5,.35,-.95,.5,-1.8).wheel(.5,.35,.95,.5,-1.8).wheel(.5,.35,-.95,.5,1.6).wheel(.5,.35,.95,.5,1.6).box(2,1.5,1.5,'#3f6fa0',0,1.5,-1.9).box(2.1,.2,3.8,'#4b5358',0,1,.9).box(1.8,.7,.1,'#bfe0ee',0,1.8,-2.67).mesh()); scene.add(lorry);
function applySeason(){
  SEA = sIdx(); const s = season(), a = new THREE.Color(s.sky[0]), b = new THREE.Color(s.sky[1]), c = new THREE.Color(), p = sky.geometry.attributes.position, k = sky.geometry.attributes.color;
  for (let i = 0; i < p.count; i++){ c.copy(b).lerp(a,smooth(0,.55,p.getY(i)/700)); k.setXYZ(i,c.r,c.g,c.b); } k.needsUpdate = true;
  scene.fog.color.copy(b); sun.color.set(s.sun); hemi.groundColor.set(SEA === 3 ? '#b9c6cf' : '#8a7c55'); mtMats[0].color.copy(b).lerp(new THREE.Color('#4a6f92'),.45); mtMats[1].color.copy(b).lerp(new THREE.Color(SEA === 3 ? '#7f9aa6' : '#4c7560'),.6); mtMats[2].color.set('#f7fafb');
  GEO.forEach(g => { g.lf.setAttribute('color',g.looks[SEA]); }); scene.userData.fern.material.color.set(['#6fa04a','#62893f','#b0803a','#eef3f5'][SEA]); scene.userData.fern.material.needsUpdate = true; paintGround();
}
function tickWorld(dt){
  S.play += dt; if (sIdx() !== SEA){ applySeason(); toast(season().n + '. ' + season().d); }
  growT += dt; if (growT > 1.5){ const g = growT/430*season().g*(1+.25*S.planters); growT = 0; checkCleared(); for (const t of T) if (S.done[t.sec] && t.g < 1 && !t.down){ t.g = Math.min(1,t.g+g); putTree(t,IT); } }
  if (S.order){ S.order.left -= dt; if (S.order.left <= 0){ toast(S.order.who + ' found another supplier'); S.order = null; S.oTimer = 30; } } else if (S.made > 0 || S.deck.length){ S.oTimer -= dt; if (S.oTimer <= 0){ newOrder(); toast('New order from ' + S.order.who); } }
  if (endT > 0){ endT -= dt; if (endT <= 0){ endT = 0; ending(); return; } } if (findT > 0){ findT -= dt; if (findT <= 0) $('find').hidden = true; }
  if (S.ev){ S.ev.left -= dt; if (S.ev.left <= 0) S.ev = null; }
  S.evTimer -= dt; if (S.evTimer <= 0 && S.trees > 8){ S.evTimer = 320+Math.random()*260; if (Math.random() < .55){ S.ev = {type:'boom',left:90}; toast('Housing boom: lumber is up 30% for 90 seconds'); SFX.cash(); } else { const w = T.filter(t => mine(t) && ready(t) && !t.taken && Math.hypot(t.x-P.x,t.z-P.z) > 16).sort(() => Math.random()-.5).slice(0,5), a = Math.random()*6.28; w.forEach((t,i) => setTimeout(() => { if (ready(t)) fell(t,Math.cos(a),Math.sin(a),{}); },i*500)); if (w.length) toast('Windstorm. ' + w.length + ' trees are down in your woods'); } }
  if (S.truck){ S.truckT += dt; if (S.truckT > 30){ S.truckT = 0; const n = S.boards-reserved(); if (n > 0 && (!S.dispatch || market() >= 1.03)){ const v = boardsValue(n); S.boards -= n; earn(v); truckFx = 5; if (!P.rig) SFX.cash(); } } }
  truckFx = Math.max(0,truckFx-dt); lorry.position.set(15.6,0,-8+(truckFx > 0 ? -Math.pow(1-truckFx/5,2)*0+Math.sin((1-truckFx/5)*Math.PI)*26 : 0)); lorry.rotation.y = truckFx > 2.5 ? Math.PI : 0;
  for (let i = 0; i < GOALS.length; i++) if (!S.ach[i] && GOALS[i][1]()){ S.ach[i] = 1; if (GOALS[i][2]) earn(GOALS[i][2]); toast('Milestone: ' + GOALS[i][0] + (GOALS[i][2] ? ', +' + cash(GOALS[i][2]) : '')); SFX.buy(); break; }
  if (SEA !== 3 && Math.random() < dt*.22) SFX.bird();
  if (unload){ unload.t -= dt; if (unload.t <= 0){ unload.t = .07; const p = unload.r.load.pop(); if (p){ toDeck(p); SFX.log(); } if (!unload.r.load.length){ toast(unload.n + ' logs on the deck'); unload = null; } } }
}
function syncYard(){
  pileM.count = Math.min(66,S.deck.length); boardM.count = Math.min(320,S.boards); kilnG.visible = S.kiln; lorry.visible = S.truck; MILLS.forEach((g,i) => { g.visible = i === S.millT; });
}

// ================= HUD =================
let toastQ = [], toastT = 0;
function toast(m){ if (toastQ[toastQ.length-1] === m) return; toastQ.push(m); if (toastQ.length > 3) toastQ.shift(); if (toastT > .9) toastT = .9; }
function tickToast(dt){ toastT -= dt; if (toastT <= 0){ const m = toastQ.shift(); if (m){ $('toast').textContent = m; $('toast').classList.add('on'); toastT = 2.6; } else $('toast').classList.remove('on'); } }
const key = (k,t) => `<span><kbd>${k}</kbd> ${t}</span>`;
function aimText(){
  if (P.mill) return key('E','Step away') + (S.order && S.boards >= S.order.n ? key('F','Deliver the order') : '');
  const r = P.rig, a = aim; let h = '';
  if (r){
    if (a && a.piece) h = `<b>${SPECIES[a.piece.sp].name}, ${a.piece.len.toFixed(1)} m</b>` + key('Click',r.d.kind === 'haul' ? 'Load' : 'Hold to cut');
    else if (a && a.tree) h = treeText(a.tree,a.bad) + (ready(a.tree) && mine(a.tree) ? key('Click','Hold to cut') : '');
    if (r.d.kind === 'haul' && r.load.length) h += key('F',atDeck(r.x,r.z) ? 'Unload onto the deck' : 'Set logs down');
    return h + (Math.abs(r.v) < 1 ? key('E',r.id === 'horse' ? 'Dismount' : 'Climb out') : '');
  }
  if (P.carry && a && a.piece && canCarry(a.piece) && !atDeck(P.x,P.z)) return `<b>${P.more.length+1} of ${carryCap()} logs on your shoulder</b>` + key('E','Add this log');
  if (P.carry) return key('E',atDeck(P.x,P.z) ? (P.more.length ? 'Put the logs on the deck' : 'Put the log on the deck') : 'Set down');
  if (!a) return '';
  if (a.tree) return treeText(a.tree,a.bad) + (ready(a.tree) && mine(a.tree) ? key('Click',S.tool ? 'Hold to cut' : 'Hold, then let go to swing') : '') + (a.tree.burl && a.tree.g >= 1 && mine(a.tree) ? key('E','Cut off the burl') : '');
  if (a.piece) return `<b>${SPECIES[a.piece.sp].name}, ${a.piece.len.toFixed(1)} m${isTrue(a.piece.len) ? ', true length' : ''}</b>` + (canCarry(a.piece) ? key('E','Carry') : '') + (a.piece.len > LOG+.5 ? key('Click','Cut at an orange ring') : '');
  if (a.rig) return `<b>${a.rig.d.name}</b>` + key('E',a.rig.id === 'horse' ? 'Mount up' : 'Climb in');
  if (a.st === 'mill') return `<b>${MILL[S.millT].name}, ${S.deck.length} logs waiting</b>` + key('E','Run the saw');
  if (a.st === 'stack'){ const n = S.boards-reserved(); return `<b>${fmt(S.boards)} boards</b>` + (n > 0 ? key('E','Sell ' + fmt(n) + ' for ' + cash(boardsValue(n))) : '') + (S.order && S.boards >= S.order.n ? key('F','Deliver order for ' + cash(S.order.pay)) : ''); }
  if (a.st === 'deck') return `<b>Log deck, ${S.deck.length} logs</b>`;
  if (a.st === 'office') return '<b>Office</b>' + key('E','Buy, hire and sell');
  return '';
}
function treeText(t,bad){ return `<b>${SPECIES[t.sp].name}${!mine(t) ? ', ' + TRACTS[t.sec].name + ' (not yours)' : !ready(t) ? ', young' : bad == null ? '' : bad ? ', <span class="down" style="margin:0">will hit another tree</span>' : ', <span class="up" style="margin:0">clear to fall</span>'}</b>`; }
function hint(){
  if (P.mill) return S.millT ? 'Hold the left button or W to feed. Keep the needle in the green and ease off when it hits a knot.' : 'Move the mouse side to side in long, steady strokes.';
  if (P.rig) return P.rig.d.kind === 'haul' ? (P.rig.load.length >= rigCap(P.rig.d.t) ? 'Full load. Follow the compass to Mill and press F at the log deck.' : 'Look at a log and click to load it. Drive up beside the log deck and press F to unload.') : 'Look at a trunk and hold the left button. The strip on the ground shows where it will fall.';
  if (!S.trees) return 'Walk left of the sawmill into the timber. Aim low on a trunk, hold the left button to wind up and let go to swing. The strip on the ground shows where it will fall.';
  if (!S.made && !S.deck.length && !P.carry) return pieces.some(canCarry) ? 'Press E on a log to shoulder it, then carry it to the log deck.' : 'Cut the stem at its orange rings to make 4 m logs.';
  if (P.carry) return 'Carry it to the log deck beside the sawmill.';
  if (!S.made) return 'Logs are on the deck. Look at the saw under the red roof and press E.';
  if (S.boards && S.run < 40) return 'Sell boards at the stack to the right of the mill, or save them for the order.';
  if (S.order && S.boards >= S.order.n) return 'The order is ready. Press F in the yard to deliver it.';
  if (!Object.keys(S.up).length && S.money >= 12) return 'You can afford a first upgrade. Press Tab and try boots or stronger arms.';
  if (S.cutT === 0 && S.money >= 120) return 'You can afford a chainsaw. Press Tab to open the office.';
  if (S.haulT === 0 && S.money >= 250) return 'A draft horse pulls three logs at a time. Press Tab to buy one.';
  if (!T.some(t => mine(t) && ready(t))) return 'Nothing left to cut on your land. Buy the next tract in the office.';
  const last = [0,1,2,3,4,5].find(i => S.land[i] && !S.done[i] && standing(i) < 15); if (last != null) return 'Only ' + standing(last) + ' trees left on ' + TRACTS[last].name + '. The compass points to them, and finishing pays ' + cash(BONUS[last]) + '.';
  if (S.deck.length > 25) return 'Logs are stacking up at the mill. Run the saw, hire a sawyer or buy a bigger mill.';
  return '';
}
const cc = $('compass').getContext('2d');
function compass(){
  const c = $('compass'), w = c.clientWidth, h = 38, d = Math.min(2,devicePixelRatio||1); if (!w) return; if (c.width !== Math.round(w*d)){ c.width = Math.round(w*d); c.height = h*d; } cc.setTransform(d,0,0,d,0,0); cc.clearRect(0,0,w,h); cc.textAlign = 'center'; cc.shadowColor = 'rgba(0,0,0,.8)'; cc.shadowBlur = 3;
  const px = P.rig ? P.rig.x : P.x, pz = P.rig ? P.rig.z : P.z;
  const put = (a,t,col,y,big) => { let o = ((a-P.yaw) % (Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI; o = -o/(Math.PI*.6)*w/2; const edge = Math.abs(o) > w/2-22; if (edge && !big) return; cc.fillStyle = col; cc.font = '700 14px Barlow, system-ui, sans-serif'; cc.fillText(t,w/2+clamp(o,-w/2+24,w/2-24),y); };
  for (let i = 0; i < 8; i++) put(-i*Math.PI/4,['N','NE','E','SE','S','SW','W','NW'][i],'rgba(255,255,255,.85)',14);
  const to = (x,z) => Math.atan2(-(x-px),-(z-pz)), dist = (x,z) => Math.round(Math.hypot(x-px,z-pz));
  if (dist(0,-12) > 22) put(to(0,-12),'Mill ' + dist(0,-12) + ' m','#ffc27a',33,true);
  const sc = sector(px,pz); if (S.land[sc] && !S.done[sc] && Math.hypot(px,pz) > 40){ const l = T.filter(t => t.sec === sc && t.g >= 1 && !t.down); if (l.length && l.length < 15){ l.sort((a,b) => dist(a.x,a.z)-dist(b.x,b.z)); put(to(l[0].x,l[0].z),l.length + ' left, ' + dist(l[0].x,l[0].z) + ' m','#b6f2a0',33,true); } }
  if (!P.rig){ let b = null; for (const id in rigs){ const r = rigs[id]; if (Math.hypot(r.x,r.z) > 40 && (!b || dist(r.x,r.z) < dist(b.x,b.z))) b = r; } if (b && dist(b.x,b.z) > 8) put(to(b.x,b.z),b.d.name,'#a6e6ff',33); }
}
const canUp = u => up(u.id) < u.max && (!u.rig || S.haulT > 0) && S.money >= upCost(u);
let html = {}; const set = (id,h) => { if (html[id] !== h){ html[id] = h; $(id).innerHTML = h; } };
function hud(){
  set('cash',cash(S.money)); const m = market(), up = market() >= marketAt(S.play-4)*(S.ev ? 1.3 : 1); set('mkt',`Lumber <span class="${m >= 1 ? 'up' : 'down'}">${Math.round(m*100)}% of normal, ${up ? 'rising' : 'falling'}</span>`);
  const here = sector(P.x,P.z), out = Math.hypot(P.x,P.z) > 40, n = UPS.filter(u => canUp(u)).length + (S.cutT < 4 && S.money >= CUT[S.cutT+1].cost) + (S.haulT < 5 && S.money >= HAUL[S.haulT+1].cost) + (S.millT < 4 && S.money >= MILL[S.millT+1].cost);
  set('prog',(out ? `<b>${TRACTS[here].name}</b>${S.land[here] ? ' ' + pct(cleared(here)) + (S.done[here] ? ', replanted' : ' cleared') : ', not yours yet'}<div class="pb"><i style="width:${cleared(here)*100}%"></i></div>` : '') + `<b>Whole valley</b> ${pct(valley())} cleared<div class="pb"><i style="width:${valley()*100}%"></i></div>`);
  set('ready',n ? `<kbd>Tab</kbd> ${n} ${n > 1 ? 'upgrades' : 'upgrade'} you can afford` : '');
  set('season',season().n + ', year ' + (Math.floor(S.play/YEAR)+1)); set('seasonNote',season().d); const o = S.order; $('order').hidden = !o;
  if (o){ set('oT',o.who); set('oS',`${fmt(Math.min(S.boards,o.n))} of ${fmt(o.n)} boards, pays ${cash(o.pay)}, ${clock(o.left)} left`); $('obar').firstElementChild.style.width = Math.min(100,S.boards/o.n*100) + '%'; }
  set('aim',aimText()); const hn = hint(); $('bl').hidden = !hn; set('bl',hn); const r = P.rig;
  set('br',r ? `<b>${r.d.name}</b>${r.d.kind === 'haul' ? Math.round(loadUnits(r)) + ' of ' + rigCap(r.d.t) + ' logs loaded' : Math.round(Math.abs(r.v)*3.6) + ' km/h'}` : P.mill ? '' : `<b>${P.carry ? 'Carrying ' + (P.more.length ? P.more.length+1 + ' logs' : 'a log') : CUT[S.tool].name}</b>${S.deck.length} logs on deck, ${fmt(S.boards)} boards`);
  let f = 0; if (cutHold) f = cutHold.t; else if (P.wind >= 0) f = P.wind/.45; else if (aim && aim.tree && aim.tree.dmg) f = aim.tree.dmg/treeHp(aim.tree); else if (aim && aim.piece && aim.piece.dmg) f = aim.piece.dmg/2; $('ring').setAttribute('stroke-dasharray',clamp(f,0,1)*138.2 + ' 200'); $('ring').setAttribute('stroke',P.wind >= 0 && f >= 1 ? '#7fd18b' : '#ff7a1a');
  $('cross').style.display = P.mill ? 'none' : ''; $('mill').hidden = !P.mill; if (op){ set('mT',`${MILL[S.millT].name}: ${op.logs.length > 1 ? op.logs.length + ' logs' : SPECIES[op.logs[0].sp].name}, ${S.deck.length} waiting`); $('mP').style.width = clamp(op.p,0,1)*100 + '%'; $('mG').style.left = clamp(op.str,0,1)*100 + '%'; set('mS',S.millT === 0 ? (op.str > .9 ? 'Too fast, the saw is skipping' : op.str < .45 ? 'Saw faster' : 'Good strokes') : op.bound > 0 ? 'Blade is bound. Wait for it to clear' : op.kn > 0 ? 'Knot! Ease off' : 'Feed pressure'); }
  compass();
}

// ================= office =================
let tab = 'Upgrades', armed = '';
const TABS = ['Upgrades','Gear','Land','Crew','Sales','Company'];
const item = (name,desc,stat,act,cost,done,off) => `<div class="item${off ? ' off' : ''}"><div><b>${name}</b><p>${desc}</p>${stat ? `<em>${stat}</em>` : ''}</div>${done ? `<span class="own">${done}</span>` : `<button class="buy" data-a="${act}" ${off || S.money < cost ? 'disabled' : ''}>${cost ? cash(cost) : 'Go'}</button>`}</div>`;
function office(){
  set('ocash',cash(S.money)); $('tabs').innerHTML = TABS.map(t => `<button data-tab="${t}" class="${t === tab ? 'on' : ''}">${t}</button>`).join(''); let h = '';
  const ladder = (title,list,cur,act) => `<h3>${title}</h3>` + list.map((x,i) => item(x.name,x.desc,x.stat,act,x.cost,i <= cur ? (i === cur ? 'Newest' : 'Owned') : '',i > cur+1)).join('');
  if (tab === 'Upgrades') h = '<h3>Upgrades</h3>' + UPS.filter(u => !u.rig || S.haulT > 0).map(u => { const n = up(u.id), full = n >= u.max; return `<div class="item"><div><b>${u.name}</b><p>${u.desc}</p><em>${n ? 'Now ' + u.fx(n) + (full ? '' : '. Next: ' + u.fx(n+1)) : 'Next: ' + u.fx(1)}</em><div class="lv" aria-label="Level ${n} of ${u.max}">${Array.from({length:u.max},(_,i) => `<i class="${i < n ? 'y' : ''}"></i>`).join('')}</div></div>${full ? '<span class="own">Maxed</span>' : `<button class="buy" data-a="up-${u.id}" ${canUp(u) ? '' : 'disabled'}>${cash(upCost(u))}</button>`}</div>`; }).join('') + (S.haulT ? '' : '<p>Buy a draft horse under Gear to unlock rig upgrades.</p>');
  if (tab === 'Gear') h = ladder('Felling',CUT,S.cutT,'cut') + ladder('Hauling',HAUL,S.haulT,'haul') + ladder('Sawmill',MILL,S.millT,'mill') + '<h3>Upkeep</h3>' + item('Sharpening and tuning, level ' + S.maint,'Sharp chains and tuned engines.','15% faster cutting and sawing per level','maint',maintCost(),S.maint >= 6 ? 'Maxed' : '') + (Object.keys(rigs).length ? '<div class="item"><div><b>Send for the rigs</b><p>Brings every parked rig back to the yard, wherever you left it.</p></div><button class="buy" data-a="park">Bring back</button></div>' : '');
  if (tab === 'Land') h = `<h3>The valley, ${pct(valley())} cleared</h3><div class="land"><canvas id="map" aria-label="Map of the valley showing standing trees and stumps"></canvas><div><p>Trees you cut stay down until the whole tract is cleared. Then you are paid a bonus, the tract is replanted and new timber grows.</p><p>Each tract has one keepsake hidden inside a tree. ${S.got.filter(Boolean).length} of 6 found.</p><p>Bright dots are standing trees, brown dots are stumps, and the orange marker is you.</p></div></div><h3>Tracts</h3>` + TRACTS.map((t,i) => { const own = T.filter(x => x.sec === i), sp = [...new Set(t.sp)].map(s => SPECIES[s].name + ' (×' + SPECIES[s].q + ')').join(', '); return item(t.name,sp + (t.size > 1.3 ? '. Very large trees' : ''),(S.done[i] ? 'Cleared and replanted. ' + own.filter(ready).length + ' new trees ready. ' : pct(cleared(i)) + ' cleared, ' + cash(BONUS[i]) + ' bonus at 100%. ') + 'Lies ' + ['west','northwest','northeast','east','southeast','southwest'][i] + ' of the yard','land' + i,t.cost,S.land[i] ? 'Yours' : ''); }).join('') + '<h3>Regrowth</h3>' + item('Tree planters, ' + S.planters + ' hired','Tend replanted tracts so the new timber is ready sooner.','25% faster regrowth each','planter',planterCost(),S.planters >= 5 ? 'Full crew' : '');
  if (tab === 'Crew') h = '<h3>Hands</h3>' + item('Faller, ' + S.fallers + ' hired','Walks your tracts, drops ripe trees and cuts any stem on the ground to length.','Leaves finished logs in the woods','faller',crewCost(400,S.fallers),S.fallers >= 4 ? 'Full crew' : '') + item('Log hauler, ' + S.haulers + ' hired','Carries loose logs to the deck, one at a time.','Faster with better hauling gear','hauler',crewCost(350,S.haulers),S.haulers >= 4 ? 'Full crew' : '') + item('Sawyer, ' + S.sawyers + ' hired','Keeps the mill turning while you are in the woods.','Saws faster on a bigger mill','sawyer',crewCost(450,S.sawyers),S.sawyers >= 4 ? 'Full crew' : '');
  if (tab === 'Sales'){ const n = S.boards-reserved(), o = S.order; h = `<h3>Stock</h3><div class="item"><div><b>${fmt(S.boards)} boards</b><p>${reserved() ? fmt(reserved()) + ' set aside for the order. ' : ''}Lumber is at ${Math.round(market()*100)}% of normal.</p></div><button class="buy" data-a="sellb" ${n > 0 ? '' : 'disabled'}>Sell ${cash(boardsValue(Math.max(0,n)))}</button></div><div class="item"><div><b>${S.deck.length} raw logs</b><p>Boards are worth more than twice as much, but logs sell right away.</p></div><button class="buy" data-a="selll" ${S.deck.length ? '' : 'disabled'}>Sell ${cash(deckValue())}</button></div><h3>Open order</h3>` + (o ? `<div class="item"><div><b>${o.who}</b><p>${fmt(o.n)} boards for ${cash(o.pay)}. ${clock(o.left)} left.</p></div><button class="buy" data-a="deliver" ${S.boards >= o.n ? '' : 'disabled'}>Deliver</button></div>` : '<p>No order right now. Another buyer will call soon.</p>') + '<h3>Yard</h3>' + item('Dry kiln','Dried lumber is worth more to every buyer.','Boards sell for 35% more','kiln',KILN,S.kiln ? 'Owned' : '') + item('Lumber truck','Takes spare boards to market every 30 seconds.','Keeps back what the order needs','truck',TRUCK,S.truck ? 'Owned' : '') + (S.truck ? item('Dispatcher','Holds the truck until prices are above normal.','','dispatch',DISPATCH,S.dispatch ? 'Hired' : '') : ''); }
  if (tab === 'Company'){ const g = repGain(); h = '<h3>Keepsakes</h3>' + FINDS.map((f,i) => `<div class="item${S.got[i] ? '' : ' off'}"><div><b>${S.got[i] ? f[0] : 'Not found yet'}</b><p>${S.got[i] ? f[1] : 'Somewhere on ' + TRACTS[i].name + '.'}</p></div></div>`).join('') + `<h3>Reputation</h3><div class="item"><div><b>${S.rep} points, +${S.rep*10}% on every sale</b><p>Sell the company to start again with the axe. Each point of reputation is permanent.</p><em>${g >= 2 ? 'Selling now is worth ' + g + ' points' : cash(S.run) + ' of ' + cash(SELL_MIN) + ' earned before anyone will buy'}</em></div><button class="buy" data-a="retire" ${g >= 2 ? '' : 'disabled'}>${armed === 'retire' ? 'Click to confirm' : 'Sell company'}</button></div><h3>Records</h3>` + [['Trees felled',fmt(S.trees)],['Boards milled',fmt(S.made)],['Orders filled',fmt(S.orders)],['Burls found',S.burls],['Earned, lifetime',cash(S.earned)]].map(r => `<div class="st"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('') + '<h3>Milestones</h3>' + GOALS.map((m,i) => `<div class="st"><span>${m[0]}</span><b class="${S.ach[i] ? 'up' : ''}">${S.ach[i] ? 'Done' : m[2] ? cash(m[2]) : ''}</b></div>`).join('') + `<div class="item"><div><b>Start over</b><p>Erases this company, its reputation and its records.</p></div><button class="x" data-a="reset">${armed === 'reset' ? 'Click to confirm' : 'Erase save'}</button></div>`; }
  const top = $('body').scrollTop; $('body').innerHTML = h; $('body').scrollTop = top; if (tab === 'Land') drawMap();
}
function drawMap(){
  const c = $('map'), w = c.clientWidth||380, d = Math.min(2,devicePixelRatio||1); c.width = c.height = w*d; const g = c.getContext('2d'); g.setTransform(d,0,0,d,0,0); const m = w/2, k = (m-4)/166;
  for (let i = 0; i < 6; i++){ const a = Math.PI-Math.PI/6+i*Math.PI/3; g.beginPath(); g.moveTo(m,m); g.arc(m,m,165*k,a,a+Math.PI/3); g.closePath(); g.fillStyle = S.done[i] ? '#3f6b3a' : S.land[i] ? '#6f6238' : '#22332a'; g.fill(); g.strokeStyle = '#0f1f17'; g.lineWidth = 2; g.stroke(); }
  for (const t of T){ g.globalAlpha = S.land[t.sec] ? 1 : .4; g.fillStyle = t.g >= 1 && !t.down ? ['#a6dd8b','#7fd0a0','#cfe07a','#e8d25a','#6fc7b0'][t.sp] : S.done[t.sec] ? '#7fae6a' : '#3d2a1a'; g.beginPath(); g.arc(m+t.x*k,m+t.z*k,(t.g >= 1 ? 3.1 : 1.7)*w/400,0,7); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = '#a5845a'; g.beginPath(); g.arc(m,m,38*k,0,7); g.fill(); g.font = '700 14px Barlow, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#1a120a'; g.fillText('Yard',m,m+5);
  for (let i = 0; i < 6; i++){ const a = Math.PI+i*Math.PI/3, x = m+Math.cos(a)*104*k, y = m+Math.sin(a)*112*k; g.lineWidth = 4; g.strokeStyle = 'rgba(10,20,14,.85)'; g.fillStyle = '#fff'; for (const [q,o] of [[TRACTS[i].name,-3],[S.land[i] ? pct(cleared(i)) : cash(TRACTS[i].cost),14]]){ g.strokeText(q,x,y+o); g.fillText(q,x,y+o); } }
  g.save(); g.translate(m+P.x*k,m+P.z*k); g.rotate(-P.yaw); g.fillStyle = '#ff7a1a'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0,-9); g.lineTo(6,7); g.lineTo(-6,7); g.closePath(); g.fill(); g.stroke(); g.restore();
}
function act(a){
  const m = a.match(/^land(\d)$/); let ok = true;
  const hire = (k,base) => { if (S[k] < 4 && pay(crewCost(base,S[k]))){ S[k]++; syncCrew(); return true; } return false; };
  if (m){ const i = +m[1]; if (!S.land[i] && pay(TRACTS[i].cost)){ S.land[i] = 1; toast(TRACTS[i].name + ' is yours'); } else ok = false; }
  else if (a.startsWith('up-')){ const u = UPS.find(x => x.id === a.slice(3)); if (u && canUp(u) && pay(upCost(u))) S.up[u.id] = up(u.id)+1; else ok = false; }
  else if (a === 'cut' && S.cutT < 4 && pay(CUT[S.cutT+1].cost)){ S.cutT++; if (S.cutT === 1) S.tool = 1; toast(CUT[S.cutT].name + (S.cutT > 1 ? ' is parked in the yard' : ' in hand')); }
  else if (a === 'haul' && S.haulT < 5 && pay(HAUL[S.haulT+1].cost)){ S.haulT++; toast(HAUL[S.haulT].name + ' is waiting in the yard'); }
  else if (a === 'mill' && S.millT < 4 && pay(MILL[S.millT+1].cost)){ S.millT++; toast(MILL[S.millT].name + ' is set up'); }
  else if (a === 'maint' && S.maint < 6 && pay(maintCost())) S.maint++;
  else if (a === 'planter' && S.planters < 5 && pay(planterCost())) S.planters++;
  else if (a === 'faller') ok = hire('fallers',400); else if (a === 'hauler') ok = hire('haulers',350); else if (a === 'sawyer') ok = hire('sawyers',450);
  else if (a === 'kiln' && !S.kiln && pay(KILN)) S.kiln = true; else if (a === 'truck' && !S.truck && pay(TRUCK)) S.truck = true; else if (a === 'dispatch' && !S.dispatch && pay(DISPATCH)) S.dispatch = true;
  else if (a === 'sellb'){ sellBoards(); ok = false; } else if (a === 'selll'){ sellLogs(); ok = false; } else if (a === 'deliver'){ deliver(); ok = false; } else if (a === 'park') parkAll();
  else if (a === 'retire' || a === 'reset'){ if (armed !== a){ armed = a; setTimeout(() => { armed = ''; if (mode === 'office') office(); },3500); ok = false; } else { armed = ''; const o = S, g = repGain(); if (a === 'retire' && g < 2) return; S = fresh(); S.set = o.set; if (a === 'retire') Object.assign(S,{rep:o.rep+g,earned:o.earned,trees:o.trees,made:o.made,orders:o.orders,burls:o.burls,ach:o.ach,play:o.play}); rebuild(); toast(a === 'retire' ? 'Company sold. Everything you sell now earns ' + S.rep*10 + '% more' : 'Fresh start. Grab your axe'); } }
  else ok = false;
  if (ok) SFX.buy(); syncRigs(); syncYard(); save(); office();
}
$('tabs').addEventListener('click',e => { const b = e.target.closest('[data-tab]'); if (b){ tab = b.dataset.tab; $('body').scrollTop = 0; office(); } });
$('body').addEventListener('click',e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a); });
$('close').addEventListener('click',() => play());
