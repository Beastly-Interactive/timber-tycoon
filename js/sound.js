// Sound effects, made with WebAudio (no sound files).
// All game files share one scope: they are loaded in order by index.html, so a file can use
// anything from a file above it at load time, and anything from any file inside functions.

// ================= sound =================
let AC = null, eng = null;
function ac(){
  if (!S.set.snd) return null;
  if (!AC){ try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ return null; } }
  if (AC.state === 'suspended') AC.resume().catch(() => {});
  return AC;
}
function tone(type,f0,f1,dur,vol,delay){
  const a = ac(); if (!a) return; const t = a.currentTime + (delay||0), o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t+dur+.02);
}
function noise(dur,vol,freq,type){
  const a = ac(); if (!a) return; const n = Math.floor(a.sampleRate*dur), b = a.createBuffer(1,n,a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random()*2-1)*Math.pow(1-i/n,2);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = type||'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start();
}
const SFX = {
  chop(p){ noise(.1,.5+.4*p,1200); tone('triangle',210,90,.09,.3*p); },
  miss(){ noise(.12,.12,900,'bandpass'); },
  step(){ noise(.07,.1,SEA === 3 ? 2400 : 500); },
  crack(){ for (let i = 0; i < 4; i++) setTimeout(() => noise(.06,.5,2600,'bandpass'), i*130 + Math.random()*60); },
  thud(v){ noise(.7,.9*v,220); tone('sine',80,32,.5,.5*v); },
  log(){ noise(.09,.4,500); tone('triangle',150,80,.1,.25); },
  cash(){ tone('sine',880,880,.08,.12); tone('sine',1320,1320,.14,.12,.07); },
  buy(){ tone('triangle',392,523,.1,.15); tone('triangle',523,784,.14,.15,.09); },
  bind(){ tone('square',120,50,.3,.12); noise(.2,.3,900); },
  stroke(){ noise(.12,.22,2300,'bandpass'); },
  bird(){ const f = 2200 + Math.random()*1600; for (let i = 0; i < 3; i++) tone('sine',f,f*(1.1+Math.random()*.3),.07,.018,i*.12); },
  horse(){ noise(.06,.16,380); }
};
function engine(freq,vol,bright){
  const a = AC; if (!a || !S.set.snd){ if (eng) eng.g.gain.value = 0; return; }
  if (!eng){
    const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass';
    o.connect(f); o2.connect(f); f.connect(g).connect(a.destination); g.gain.value = 0; o.start(); o2.start(); eng = {o,o2,f,g};
  }
  const t = a.currentTime; eng.o.frequency.setTargetAtTime(freq,t,.05); eng.o2.frequency.setTargetAtTime(freq*.502,t,.05); eng.f.frequency.setTargetAtTime(bright,t,.05); eng.g.gain.setTargetAtTime(vol,t,.05);
}
