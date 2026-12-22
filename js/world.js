// The 3D scene: renderer, terrain, trees, the yard, particles and weather, logs on the ground.
// All game files share one scope: they are loaded in order by index.html, so a file can use
// anything from a file above it at load time, and anything from any file inside functions.

// ================= scene =================
let R;
try { R = new THREE.WebGLRenderer({canvas:$('view'), antialias:true, powerPreference:'high-performance'}); }
catch(e){ $('warn').hidden = false; $('warn').textContent = 'This browser could not start 3D graphics (WebGL). Turn on hardware acceleration in the browser settings and reload.'; $('play').textContent = '3D not available'; throw e; }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#dcebdc',70,330);
const cam = new THREE.PerspectiveCamera(72,1,.06,900); cam.rotation.order = 'YXZ'; scene.add(cam);
const hemi = new THREE.HemisphereLight('#cfe4f5','#8a7c55',2.7); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d4',3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:10,far:260}); scene.add(sun, sun.target);
const SUNDIR = new V3(.62,.66,.42).normalize();
const matV = new THREE.MeshLambertMaterial({vertexColors:true, flatShading:true});
const mat = c => new THREE.MeshLambertMaterial({color:c, flatShading:true});

// Kit: many coloured primitives merged into one geometry
class Kit {
  constructor(){ this.p = []; this.n = []; this.c = []; }
  add(g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    g = g.index ? g.toNonIndexed() : g;
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(x,y,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)), new V3(1,1,1)));
    const c = new THREE.Color(col), n = g.attributes.position.count;
    this.p.push(...g.attributes.position.array); this.n.push(...g.attributes.normal.array);
    for (let i = 0; i < n; i++) this.c.push(c.r,c.g,c.b);
    return this;
  }
  box(w,h,d,col,...a){ return this.add(new THREE.BoxGeometry(w,h,d),col,...a); }
  cyl(r0,r1,h,col,seg,...a){ return this.add(new THREE.CylinderGeometry(r1,r0,h,seg||8),col,...a); }
  wheel(r,w,x,y,z){ this.cyl(r,r,w,'#1f1f1f',12,x,y,z,0,0,Math.PI/2); return this.cyl(r*.5,r*.5,w+.03,'#8b8f93',8,x,y,z,0,0,Math.PI/2); }
  geo(){ const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3)); return g; }
  mesh(){ const m = new THREE.Mesh(this.geo(),matV); m.castShadow = m.receiveShadow = true; return m; }
}

// ================= terrain =================
let seed = 7; const rnd = () => { seed = (seed*16807) % 2147483647; return (seed-1)/2147483646; };
const YARD = 37, EDGE = 160, MAXR = 172;
function H(x,z){
  const d = Math.hypot(x,z), b = smooth(YARD,88,d);
  const n = 4.2*Math.sin(x*.021+1)*Math.cos(z*.019) + 2.1*Math.sin(x*.047+z*.031) + 1.1*Math.sin(z*.063-x*.02);
  return n*b + smooth(150,235,d)*34;
}
const sector = (x,z) => Math.floor((((Math.atan2(z,x) - Math.PI + Math.PI/6) % (Math.PI*2)) + Math.PI*2) % (Math.PI*2) / (Math.PI/3)) % 6;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(520,520,190,190).rotateX(-Math.PI/2), new THREE.MeshLambertMaterial({vertexColors:true}));
ground.receiveShadow = true;
{ const p = ground.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i,H(p.getX(i),p.getZ(i))); ground.geometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(p.count*3),3)); ground.geometry.computeVertexNormals(); }
scene.add(ground);
function paintGround(){
  const p = ground.geometry.attributes.position, c = ground.geometry.attributes.color, g = new THREE.Color(season().grass), duff = new THREE.Color(SEA === 3 ? '#dfe7ea' : '#7d6a41'), dirt = new THREE.Color(SEA === 3 ? '#c5c1b8' : SEA === 0 ? '#7a5c3d' : '#a5845a'), k = new THREE.Color();
  for (let i = 0; i < p.count; i++){
    const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x,z), n = .5 + .5*Math.sin(x*.31+Math.sin(z*.23)*2)*Math.cos(z*.27);
    k.copy(g).lerp(duff, smooth(46,70,d)*(.25+.5*n)); k.lerp(dirt, (1-smooth(25,36,d + n*5))*.92);
    const v = .92 + .1*n; c.setXYZ(i,k.r*v,k.g*v,k.b*v);
  }
  c.needsUpdate = true;
}
const sky = new THREE.Mesh(new THREE.SphereGeometry(700,24,16), new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.BackSide, fog:false, depthWrite:false, toneMapped:false}));
sky.geometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(sky.geometry.attributes.position.count*3),3)); sky.renderOrder = -2; scene.add(sky);
const mts = new THREE.Group(); scene.add(mts);
const mtMats = [new THREE.MeshBasicMaterial({fog:false}), new THREE.MeshBasicMaterial({fog:false}), new THREE.MeshBasicMaterial({fog:false})];
for (let k = 0; k < 2; k++) for (let i = 0; i < 22; i++){
  const a = i/22*Math.PI*2 + k*.15 + rnd()*.1, r = k ? 470 : 600, h = (k ? 95 : 190)*(0.7+rnd()*.7), m = new THREE.Mesh(new THREE.ConeGeometry(h*1.05,h,5),mtMats[k]);
  m.position.set(Math.cos(a)*r,h/2-12,Math.sin(a)*r); m.rotation.y = rnd()*6; mts.add(m);
  if (!k && h > 160){ const c = new THREE.Mesh(new THREE.ConeGeometry(h*.31,h*.295,5),mtMats[2]); c.position.copy(m.position); c.position.y += h*.355; c.rotation.y = m.rotation.y; mts.add(c); }
}
const clouds = new THREE.Group(); { const cm = new THREE.MeshBasicMaterial({color:'#ffffff',fog:false,transparent:true,opacity:.85}); for (let i = 0; i < 12; i++){ const g = new THREE.Group(); for (let j = 0; j < 5; j++){ const s = new THREE.Mesh(new THREE.IcosahedronGeometry(10+rnd()*9,1),cm); s.scale.y = .42; s.position.set(j*13-26,rnd()*4,rnd()*10); g.add(s); } const a = rnd()*6.28; g.position.set(Math.cos(a)*(200+rnd()*260),150+rnd()*60,Math.sin(a)*(200+rnd()*260)); g.rotation.y = rnd()*6; clouds.add(g); } } scene.add(clouds);
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(26,24),new THREE.MeshBasicMaterial({color:'#fffbe6',fog:false,toneMapped:false})); sunDisc.position.copy(SUNDIR).multiplyScalar(660); sunDisc.lookAt(0,0,0); scene.add(sunDisc);

// ================= trees =================
// One trunk mesh and one foliage mesh per species, instanced. Foliage has a colour set for each look.
function treeGeo(s){
  const tr = new THREE.CylinderGeometry(.06,.32,s.h,8); tr.translate(0,s.h/2,0);
  const k = new Kit(), y0 = s.h*s.bare, span = s.h*1.04 - y0;
  for (let i = 0; i < s.n; i++){
    const f = i/s.n, r = s.w*(1-f*.78)*(s === SPECIES[2] ? (i ? 1 : .75) : 1), hh = span/s.n*1.75;
    const c = new THREE.ConeGeometry(r,hh,8); const p = c.attributes.position;
    for (let j = 0; j < p.count; j++) if (p.getY(j) < 0){ const a = Math.atan2(p.getZ(j),p.getX(j)), w = 1 + .16*Math.sin(a*4+i*2); p.setX(j,p.getX(j)*w); p.setZ(j,p.getZ(j)*w); p.setY(j,p.getY(j) - .18*Math.cos(a*4+i)); }
    c.computeVertexNormals(); k.add(c,s.leaf,0,y0+f*span+hh*.42,0,0,i*.7,0);
  }
  const g = k.geo(); g.computeVertexNormals();
  const paint = (base,snow) => { const pos = g.attributes.position, nor = g.attributes.normal, a = new Float32Array(pos.count*3), c = new THREE.Color(), b = new THREE.Color(base), w = new THREE.Color('#f3f8fb');
    for (let i = 0; i < pos.count; i++){ c.copy(b).multiplyScalar(.72+.5*pos.getY(i)/s.h); if (snow) c.lerp(w,nor.getY(i) > .12 ? .72 : 0); a.set([c.r,c.g,c.b],i*3); } return new THREE.Float32BufferAttribute(a,3); };
  return {tr, lf:g, looks:[paint(s.leaf),paint(s.leaf),paint(s.fall||s.leaf),paint(s.winter||s.leaf,!s.winter)]};
}
const GEO = SPECIES.map(treeGeo), barkM = SPECIES.map(s => mat(s.bark)), woodM = mat('#e8c48a');
const leafM = new THREE.MeshLambertMaterial({vertexColors:true, flatShading:true});
const T = [], DECOR = [];
function place(list,n,r0,r1,gap,sec){
  let tries = 0, made = 0;
  while (made < n && tries++ < n*40){
    const a = rnd()*Math.PI*2, r = Math.sqrt(lerp(r0*r0,r1*r1,rnd())), x = Math.cos(a)*r, z = Math.sin(a)*r;
    if (sec != null && sector(x,z) !== sec) continue;
    if (list.some(t => (t.x-x)**2 + (t.z-z)**2 < gap*gap)) continue;
    const tr = TRACTS[sec == null ? 1 : sec], sp = tr.sp[Math.floor(rnd()*tr.sp.length)], size = tr.size*(.84+rnd()*.34);
    list.push({i:list.length, x, z, y:H(x,z), sp:sec == null ? Math.floor(rnd()*4) : sp, size, rot:rnd()*6.28, g:1, dmg:0, sec, burl:sec != null && rnd() < .06 ? rnd()*6.28+.01 : 0}); made++;
  }
}
for (let s = 0; s < 6; s++) place(T,135,43,EDGE,5.6,s);
place(DECOR,620,EDGE+9,238,5,null);
const grid = new Map(), gk = (x,z) => Math.floor(x/10)*1000 + Math.floor(z/10);
for (const t of T){ const k = gk(t.x,t.z); if (!grid.has(k)) grid.set(k,[]); grid.get(k).push(t); }
function near(x,z,r){ const out = []; for (let i = Math.floor((x-r)/10); i <= Math.floor((x+r)/10); i++) for (let j = Math.floor((z-r)/10); j <= Math.floor((z+r)/10); j++){ const c = grid.get(i*1000+j); if (c) for (const t of c) if ((t.x-x)**2+(t.z-z)**2 < r*r) out.push(t); } return out; }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), VA = new V3(), VB = new V3(), VC = new V3(), ZERO = new THREE.Matrix4().makeScale(0,0,0);
function instance(list,shadow){
  return SPECIES.map((s,k) => {
    const sub = list.filter(t => t.sp === k), a = new THREE.InstancedMesh(GEO[k].tr,barkM[k],Math.max(1,sub.length)), b = new THREE.InstancedMesh(GEO[k].lf,leafM,Math.max(1,sub.length));
    a.count = b.count = sub.length; a.frustumCulled = b.frustumCulled = false; a.castShadow = b.castShadow = shadow; b.receiveShadow = shadow;
    sub.forEach((t,j) => { t.j = j; const v = .86 + ((t.i*37)%29)/100; b.setColorAt(j,new THREE.Color(v,v,v*.96)); }); scene.add(a,b); return {a,b};
  });
}
const IT = instance(T,true), ID = instance(DECOR,false);
const stumps = new THREE.InstancedMesh(new Kit().cyl(.4,.34,.45,'#6b4b32',9,0,.2,0).cyl(.31,.31,.03,'#e8c48a',9,0,.43,0).geo(),matV,T.length); stumps.frustumCulled = false; stumps.castShadow = stumps.receiveShadow = true; scene.add(stumps);
const burlI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.3,1),mat('#a4602c'),T.length); burlI.frustumCulled = false; scene.add(burlI);
const scaleOf = t => t.g <= 0 ? 0 : t.size*Math.max(.1,t.g);
function putTree(t,m){
  const s = t.down ? 0 : scaleOf(t); M4.compose(VA.set(t.x,t.y-.1,t.z),Q.setFromAxisAngle(UP,t.rot),VB.set(s*(t.size > 1.3 ? 1.25 : 1),s,s*(t.size > 1.3 ? 1.25 : 1)));
  m[t.sp].a.setMatrixAt(t.j,M4); m[t.sp].b.setMatrixAt(t.j,M4); m[t.sp].a.instanceMatrix.needsUpdate = m[t.sp].b.instanceMatrix.needsUpdate = true;
  if (m === IT){
    stumps.setMatrixAt(t.i, t.g < .45 ? M4.compose(VA.set(t.x,t.y-.05,t.z),Q,VB.set(t.size,1,t.size)) : ZERO); stumps.instanceMatrix.needsUpdate = true;
    burlI.setMatrixAt(t.i, t.burl && t.g >= 1 && !t.down ? M4.compose(VA.set(t.x+Math.cos(t.burl)*.3*t.size,t.y+1.45,t.z+Math.sin(t.burl)*.3*t.size),Q,VB.set(1,1,1)) : ZERO); burlI.instanceMatrix.needsUpdate = true;
  }
}
const redrawTrees = () => { for (const t of T) putTree(t,IT); for (const t of DECOR) putTree(t,ID); };
const ready = t => t.g >= .6 && !t.down;
const trunkR = t => .32*scaleOf(t)*(t.size > 1.3 ? 1.25 : 1);

// undergrowth, rocks, tract stakes
{ const rock = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.8,0),mat('#8d918c'),90), fern = new THREE.InstancedMesh(new THREE.ConeGeometry(.5,.55,5),mat('#5f8f45'),900);
  for (let i = 0; i < 90; i++){ const a = rnd()*6.28, r = 42+rnd()*150, x = Math.cos(a)*r, z = Math.sin(a)*r, s = .4+rnd()*1.1; rock.setMatrixAt(i,M4.compose(VA.set(x,H(x,z),z),Q.setFromEuler(E3.set(rnd()*3,rnd()*3,0)),VB.set(s*1.3,s*.8,s))); }
  for (let i = 0; i < 900; i++){ const a = rnd()*6.28, r = 40+rnd()*130, x = Math.cos(a)*r, z = Math.sin(a)*r, s = .5+rnd()*.9; fern.setMatrixAt(i,M4.compose(VA.set(x,H(x,z)+.12,z),Q.setFromEuler(E3.set(0,rnd()*6,0)),VB.set(s,s*.7,s))); }
  rock.frustumCulled = fern.frustumCulled = false; rock.castShadow = true; rock.receiveShadow = fern.receiveShadow = true; scene.add(rock,fern); scene.userData.fern = fern; }
const stakeG = new Kit().box(.1,1.3,.1,'#d9c19a',0,.6,0).box(.16,.28,.16,'#ff5a1a',0,1.15,0).geo(), stakes = new THREE.InstancedMesh(stakeG,matV,6*18);
for (let s = 0; s < 6; s++) for (let i = 0; i < 18; i++){ const a = Math.PI - Math.PI/6 + s*Math.PI/3, r = 41+i*7, x = Math.cos(a)*r, z = Math.sin(a)*r; stakes.setMatrixAt(s*18+i,M4.makeTranslation(x,H(x,z),z)); }
stakes.frustumCulled = false; stakes.castShadow = true; scene.add(stakes);

// ================= yard =================
const MX = 0, MZ = -14, DECK = {x:-13,z:-14}, STACK = {x:11.5,z:-14}, OFFICE = {x:21,z:6};
const walls = [[-3.4,3.4,-15.2,-12.8],[-16.6,-9.4,-17,-11.4],[9.4,13.6,-16.6,-11.4],[17.8,25,2.6,9.2]];
function sign(text,w,x,y,z,ry){
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#7a4d28'; g.fillRect(0,0,512,128); g.strokeStyle = '#4c2d15'; g.lineWidth = 12; g.strokeRect(6,6,500,116);
  g.fillStyle = '#fbeccb'; g.font = '400 66px "Alfa Slab One", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text,256,70,470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.BoxGeometry(w,w/4,.1),[0,1,2,3,4,5].map(i => i > 3 ? new THREE.MeshLambertMaterial({map:t}) : mat('#5d3a1d')));
  m.position.set(x,y,z); m.rotation.y = ry||0; m.castShadow = true; scene.add(m);
}
{ const k = new Kit();
  for (const [x,z] of [[-6,-18],[6,-18],[-6,-10],[6,-10],[0,-18]]) k.box(.3,4.3,.3,'#7a5433',x,2.1,z);
  k.box(13.6,.16,5,'#9a4a34',0,4.95,-16.2,.2).box(13.6,.16,5,'#b25a3e',0,4.95,-11.8,-.2).box(12.4,.28,.28,'#6a4729',0,4.3,-10).box(12.4,.28,.28,'#6a4729',0,4.3,-18);
  for (let i = 0; i < 7; i++) k.box(1.7,2.6,.1,i%2 ? '#9b7350' : '#8a6544',-5.2+i*1.74,1.4,-18);
  // log deck skids and board bunks
  for (const x of [-15.6,-13,-10.4]) k.box(.35,.35,6.4,'#6b4a2c',x,.17,-14.2);
  for (const z of [-16,-14,-12]) k.box(4,.22,.25,'#6b4a2c',11.5,.11,z);
  // office cabin
  k.box(6.4,.4,5.8,'#6f6a62',21.4,.2,6);
  for (let i = 0; i < 9; i++){ const c = i%2 ? '#a5744a' : '#95663e'; k.cyl(.19,.19,6.4,c,7,21.4,.6+i*.34,3.3,0,0,Math.PI/2).cyl(.19,.19,6.4,c,7,21.4,.6+i*.34,8.7,0,0,Math.PI/2).cyl(.19,.19,5.6,c,7,24.5,.6+i*.34,6,Math.PI/2).cyl(.19,.19,5.6,c,7,18.3,.6+i*.34,6,Math.PI/2); }
  k.box(.12,2.1,1.1,'#3f6b4e',18.05,1.5,6.9).box(.14,.9,1.3,'#ffe2a0',18.05,2,4.9).box(8,.18,4.2,'#3d5d4a',21.4,4.45,4.3,-.42).box(8,.18,4.2,'#47705a',21.4,4.45,7.7,.42).box(.8,2.2,.8,'#8b8780',23.2,5.2,7);
  scene.add(k.mesh()); }
document.fonts?.load('66px "Alfa Slab One"').catch(() => {}).finally(() => { sign('Log deck',3.4,-13,3,-18.2); sign('Sawmill',4.4,0,4.2,-9.75); sign('Boards',2.8,11.5,3,-17.6); sign('Office',2.6,17.95,3.3,6,-Math.PI/2); const k = new Kit(); for (const x of [-14.3,-11.7,10.4,12.6]) k.box(.16,3,.16,'#6a4729',x,1.5,x < 0 ? -18.3 : -17.7); scene.add(k.mesh()); });

const pileM = new THREE.InstancedMesh(new Kit().cyl(.27,.24,4,'#7a5a3c',8,0,0,0,Math.PI/2).cyl(.22,.22,4.03,'#e8c48a',8,0,0,0,Math.PI/2).geo(),matV,66); pileM.castShadow = pileM.receiveShadow = true; pileM.frustumCulled = false; scene.add(pileM);
{ let i = 0; for (let r = 0; r < 11 && i < 66; r++) for (let c = 0; c < 11-r && i < 66; c++,i++) pileM.setMatrixAt(i,M4.makeTranslation(-15.7+c*.54+r*.27,.6+r*.46,-14.2)); }
const boardM = new THREE.InstancedMesh(new THREE.BoxGeometry(.36,.07,4.4),new THREE.MeshLambertMaterial(),320); boardM.castShadow = boardM.receiveShadow = true; boardM.frustumCulled = false; scene.add(boardM);
for (let i = 0; i < 320; i++){ const l = Math.floor(i/10); boardM.setMatrixAt(i,M4.makeTranslation(9.75+(i%10)*.39,.27+l*.085,-14)); const v = .86+rnd()*.14; boardM.setColorAt(i,new THREE.Color('#ebc88d').multiplyScalar(v)); }
const kilnG = new Kit().box(5,3,4,'#8e4f3a',20,1.5,-14).box(5.6,.2,4.6,'#4c4a46',20,3.1,-14).box(1.6,2.2,.1,'#2f2a26',20,1.1,-11.95).cyl(.25,.25,2,'#5c5a56',8,21.6,4,-15).mesh(); scene.add(kilnG);

// mill machinery: a fixed part and a moving part for each tier
const MILLS = [
  [new Kit().box(.14,1.2,.14,'#8a6238',-1.5,.5,.3,.5).box(.14,1.2,.14,'#8a6238',-1.5,.5,-.3,-.5).box(.14,1.2,.14,'#8a6238',1.5,.5,.3,.5).box(.14,1.2,.14,'#8a6238',1.5,.5,-.3,-.5), new Kit().box(.04,.22,1.3,'#d4d9dd',0,.12,0).box(.07,.2,.3,'#a5672f',0,.2,.75)],
  [new Kit().box(.3,.7,1,'#7a5433',-1.5,.35,0).box(.3,.7,1,'#7a5433',1.5,.35,0).box(4.6,.06,.08,'#b9bec2',0,1.42,.42).box(4.6,.06,.08,'#b9bec2',0,1.42,-.42), new Kit().box(.1,.14,1.2,'#c6cbcf',0,.2,0).box(.4,.36,.45,'#ff7a1a',0,.45,.6).box(.5,.06,1,'#777d82',0,.33,0)],
  [new Kit().box(5.4,.18,.12,'#4c5459',0,.5,.45).box(5.4,.18,.12,'#4c5459',0,.5,-.45).box(.12,.5,1.1,'#4c5459',-2.3,.25,0).box(.12,.5,1.1,'#4c5459',0,.25,0).box(.12,.5,1.1,'#4c5459',2.3,.25,0), new Kit().box(.35,.5,2.1,'#e8731c',0,.95,0).box(.3,1.1,.25,'#e8731c',0,.3,.9).box(.3,1.1,.25,'#e8731c',0,.3,-.9).box(.5,.4,.5,'#2f3438',0,1.35,.5).box(.1,.03,1.6,'#e9eef0',0,.15,0)],
  [new Kit().box(6.4,.12,.1,'#61696e',0,.3,.45).box(6.4,.12,.1,'#61696e',0,.3,-.45).box(.9,.9,.9,'#2f3f36',0,.45,-1).box(.4,.4,.9,'#e8731c',0,.8,-1.2), null],
  [new Kit().box(7,.35,1.1,'#3b4348',0,.35,0).box(1.3,2.1,1.7,'#e8731c',0,1.2,-.15).box(.9,.7,.1,'#22282c',0,1.1,.72).box(1.34,.16,1.74,'#22282c',0,2.28,-.15), null]
].map(([a,b],i) => { const g = new THREE.Group(), s = a.mesh(), h = b ? b.mesh() : new THREE.Group(); g.add(s,h); g.position.set(MX,0,MZ); g.visible = false; scene.add(g);
  if (i === 3){ const disc = new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.04,20).rotateX(Math.PI/2),mat('#d5dade')); disc.position.set(0,1,-.12); g.add(disc); g.userData.disc = disc; }
  g.userData.head = h; return g; });
const bedLog = new THREE.Mesh(new THREE.CylinderGeometry(.24,.28,4,10).rotateZ(Math.PI/2),[barkM[0],woodM,woodM]); bedLog.castShadow = true; bedLog.visible = false; scene.add(bedLog);
const bedCut = new THREE.Mesh(new THREE.BoxGeometry(1,.42,.46),new THREE.MeshLambertMaterial({color:'#edca90'})); bedCut.visible = false; scene.add(bedCut);

// ================= particles and weather =================
const PN = 420, PM = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial(),PN), PP = []; PM.frustumCulled = false; scene.add(PM);
for (let i = 0; i < PN; i++){ PP.push({l:0}); PM.setMatrixAt(i,ZERO); PM.setColorAt(i,new THREE.Color('#fff')); }
let pi = 0; const pc = new THREE.Color();
function puff(x,y,z,n,col,spd,size,up){
  for (let i = 0; i < n; i++){ const p = PP[pi]; Object.assign(p,{x,y,z,vx:(Math.random()-.5)*spd,vy:Math.random()*spd*(up||.8),vz:(Math.random()-.5)*spd,l:.5+Math.random()*.8,s:size*(.5+Math.random())}); PM.setColorAt(pi,pc.set(col).multiplyScalar(.8+Math.random()*.3)); pi = (pi+1)%PN; }
  PM.instanceColor.needsUpdate = true;
}
function tickPuffs(dt){ for (let i = 0; i < PN; i++){ const p = PP[i]; if (p.l <= 0) continue; p.l -= dt; p.vy -= 7*dt; p.x += p.vx*dt; p.y = Math.max(H(p.x,p.z)+.02,p.y+p.vy*dt); p.z += p.vz*dt; if (p.l <= 0) PM.setMatrixAt(i,ZERO); else { const s = p.s*Math.min(1,p.l*3); PM.setMatrixAt(i,M4.compose(VA.set(p.x,p.y,p.z),Q.setFromEuler(E3.set(p.l*5,p.l*4,0)),VB.set(s,s*.5,s))); } } PM.instanceMatrix.needsUpdate = true; }
const FN = 900, flakes = new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:'#fff',size:.09,transparent:true,opacity:.9})); flakes.frustumCulled = false;
{ const a = new Float32Array(FN*3); for (let i = 0; i < FN*3; i++) a[i] = Math.random()*40; flakes.geometry.setAttribute('position',new THREE.BufferAttribute(a,3)); } scene.add(flakes);
function tickWeather(dt){
  const rain = SEA === 0 && Math.sin(S.play/29) > .45; flakes.visible = SEA === 3 || rain; if (!flakes.visible) return;
  const a = flakes.geometry.attributes.position, v = rain ? 16 : 1.6; flakes.material.size = rain ? .05 : .09;
  for (let i = 0; i < FN; i++){ let y = a.getY(i) - v*dt*(.7+(i%7)*.1); if (y < 0) y += 40; a.setY(i,y); if (!rain) a.setX(i,(a.getX(i)+Math.sin(S.play+i)*dt*.6+40)%40); }
  a.needsUpdate = true; flakes.position.set(cam.position.x-20,cam.position.y-12,cam.position.z-20);
}

// ================= logs on the ground =================
// piece: butt end at (x,z), lying along angle a, length len, radii r0 (butt) and r1 (top)
let pieces = [];
const ringG = new THREE.CylinderGeometry(1,1,.07,12,1,true), ringM = new THREE.MeshBasicMaterial({color:'#ff5a1a',side:THREE.DoubleSide});
function pieceMesh(p){
  const m = new THREE.Mesh(new THREE.CylinderGeometry(p.r1,p.r0,p.len,10),[barkM[p.sp],woodM,woodM]); m.castShadow = m.receiveShadow = true;
  for (let s = LOG; s < p.len - 1; s += LOG){ const k = new THREE.Mesh(ringG,ringM), r = lerp(p.r0,p.r1,s/p.len)+.012; k.scale.set(r,1,r); k.position.y = s - p.len/2; m.add(k); }
  return m;
}
function ends(p){ const c = Math.cos(p.a), s = Math.sin(p.a), bx = p.x+c*p.len, bz = p.z+s*p.len; p.A = new V3(p.x,H(p.x,p.z)+p.r0*.9+(p.lift||0),p.z); p.B = new V3(bx,H(bx,bz)+p.r1*.9+(p.lift||0),bz); }
function lay(p){ ends(p); p.mesh.position.copy(p.A).add(p.B).multiplyScalar(.5); p.mesh.quaternion.setFromUnitVectors(UP,VA.copy(p.B).sub(p.A).normalize()); p.mesh.scale.set(1,1,1); scene.add(p.mesh); }
function addPiece(o){ const p = Object.assign({dmg:0,cutS:null},o); p.mesh = pieceMesh(p); lay(p); pieces.push(p); return p; }
function killMesh(p){ p.mesh.parent?.remove(p.mesh); p.mesh.geometry.dispose(); if (p.nm){ p.nm.parent?.remove(p.nm); p.nm = null; } }
function dropPiece(p){ pieces = pieces.filter(q => q !== p); }
function split(p,s,quiet){
  dropPiece(p); killMesh(p); const r = lerp(p.r0,p.r1,s/p.len), c = Math.cos(p.a), n = Math.sin(p.a), base = {sp:p.sp,q:p.q,a:p.a}; let kept = 0;
  for (const [x,len,r0,r1] of [[0,s,p.r0,r],[s+.04,p.len-s-.04,r,p.r1]]) if (len >= 1.5){ addPiece({...base,x:p.x+c*x,z:p.z+n*x,len,r0,r1}); kept++; } else puff(p.x+c*(x+len/2),H(p.x,p.z)+.4,p.z+n*(x+len/2),10,'#c79a5c',2.5,.14);
  if (!quiet) SFX.log(); return kept;
}
const isTrue = len => Math.abs(len-LOG) < .3;
const units = p => p.len/LOG;
