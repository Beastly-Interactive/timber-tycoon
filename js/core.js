// Helpers, game data (tools, rigs, mills, species, tracts, seasons, upgrades, keepsakes, goals) and money.
// All game files share one scope: they are loaded in order by index.html, so a file can use
// anything from a file above it at load time, and anything from any file inside functions.

const $ = id => document.getElementById(id);
const V3 = THREE ? THREE.Vector3 : null;
const clamp = (v,a,b) => Math.max(a, Math.min(b, v)), lerp = (a,b,t) => a + (b-a)*t;
const smooth = (a,b,x) => { const t = clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const UP = new V3(0,1,0);

// ================= data =================
const LOG = 4;                       // target log length, metres
const CUT = [
  {name:'Axe', cost:0, desc:'Hold the button to wind up, let go to swing. Keep hitting the same notch.', stat:'About 6 good swings a tree'},
  {name:'Chainsaw', cost:120, desc:'Hold the button and keep the bar in the cut while it kicks.', stat:'About 2 seconds a tree, and much faster bucking'},
  {name:'Skid steer + grapple saw', cost:3000, desc:'Drive up, aim at a trunk and hold the button. Also bucks stems on the ground.', stat:'Cuts from the cab, 5 m reach'},
  {name:'Feller buncher', cost:12000, desc:'Grips the tree as it cuts and lays it down whole, so nothing breaks.', stat:'Under a second a tree, 7 m reach'},
  {name:'CTL harvester', cost:45000, desc:'Cuts the tree, feeds the stem through its head and bucks it to exact length.', stat:'Finished logs from one button, 10 m reach'}
];
const HAUL = [
  {name:'Hand carry', cost:0, cap:1, desc:'One log on your shoulder at a time.', stat:'1 log'},
  {name:'Draft horse', cost:250, cap:3, desc:'Ride to the logs, hitch them on and drag them home.', stat:'3 logs'},
  {name:'ATV + log arch', cost:1500, cap:6, desc:'Fast on a clear trail. Slow down in the timber.', stat:'6 logs'},
  {name:'Cable skidder', cost:8000, cap:14, desc:'The winch reaches 16 m and it can drag whole stems, so you can skip bucking.', stat:'14 logs, hauls full stems'},
  {name:'Forwarder', cost:25000, cap:22, desc:'Loads its bunk with a crane and carries the logs clean.', stat:'22 logs, 9 m crane'},
  {name:'Log truck', cost:80000, cap:44, desc:'Big loads at road speed. Wants a wide trail.', stat:'44 logs, 9 m crane'}
];
const MILL = [
  {name:'Hand saw', cost:0, yield:4, grade:1, rate:.15, batch:1, auto:0, crew:.02, desc:'Move the mouse side to side to saw.', stat:'4 boards a log'},
  {name:'Chainsaw mill', cost:200, yield:5, grade:1.08, rate:.17, batch:1, auto:0, crew:.03, desc:'A chainsaw on a rail. Feed it steadily and ease off at knots.', stat:'5 boards a log'},
  {name:'Band sawmill', cost:2000, yield:7, grade:1.18, rate:.32, batch:1, auto:0, crew:.05, desc:'A thin blade wastes less of the log.', stat:'7 boards a log'},
  {name:'Circular sawmill', cost:10000, yield:8, grade:1.25, rate:.42, batch:2, auto:.06, crew:.08, desc:'A carriage drives logs through the headsaw. Runs slowly on its own.', stat:'8 boards a log, 2 logs at a time'},
  {name:'Gang mill', cost:40000, yield:10, grade:1.32, rate:.55, batch:4, auto:.25, crew:.15, desc:'A bank of saws turns whole logs into boards in one pass.', stat:'10 boards a log, 4 logs at a time'}
];
const SPECIES = [
  {name:'Lodgepole pine', q:1, leaf:'#4f9257', bark:'#7a5a3c', h:14, w:1.5, bare:.36, n:5},
  {name:'Douglas fir', q:1.3, leaf:'#3f8259', bark:'#5b4030', h:16, w:2.3, bare:.2, n:6},
  {name:'Ponderosa pine', q:1.55, leaf:'#629c55', bark:'#b06d38', h:17, w:2.2, bare:.5, n:4},
  {name:'Western larch', q:1.85, leaf:'#74ab45', bark:'#83583a', h:16, w:1.7, bare:.34, n:6, fall:'#e8ac2e', winter:'#a38d62'},
  {name:'Western red cedar', q:2.4, leaf:'#3a7d60', bark:'#934a2c', h:17, w:3, bare:.1, n:6}
];
const TRACTS = [
  {name:'Home Forty', cost:0, sp:[0,0,0,0,1], size:1},
  {name:'Fir Bench', cost:600, sp:[1,1,1,0], size:1.05},
  {name:'Ponderosa Flats', cost:2500, sp:[2,2,2,1], size:1.08},
  {name:'Larch Basin', cost:8000, sp:[3,3,3,1], size:1.1},
  {name:'Cedar Hollow', cost:24000, sp:[4,4,4,1], size:1.14},
  {name:'Old Growth Ridge', cost:70000, sp:[4,3,2,1], size:1.42}
];
const SEASONS = [
  {n:'Spring', d:'Fast regrowth, muddy trails', g:1.6, v:.8, p:1, sky:['#5d9fd0','#dcebdc'], grass:'#7fb04c', sun:'#fff0d4'},
  {n:'Summer', d:'Dry trails, steady growth', g:1.2, v:1, p:1.02, sky:['#3f8fd2','#e6ecd6'], grass:'#83a045', sun:'#fff2d0'},
  {n:'Fall', d:'Best lumber prices', g:.8, v:1, p:1.12, sky:['#5b86b8','#f4d9b0'], grass:'#a99148', sun:'#ffd59a'},
  {n:'Winter', d:'Little regrowth, firm frozen trails', g:.3, v:1.12, p:.94, sky:['#8fb0c8','#eef2f3'], grass:'#eaf0f3', sun:'#fff7ee'}
];
const SEASON_LEN = 240, YEAR = SEASON_LEN*4;
// Small upgrades: cheap, many levels. up(id) gives the level owned.
const UPS = [
  {id:'boots', name:'Boots', desc:'Walk and run faster.', fx:n => '+' + n*7 + '% speed on foot', base:12, k:1.75, max:8},
  {id:'swing', name:'Strong arms', desc:'Hand tools bite deeper and wind up faster.', fx:n => '+' + n*14 + '% axe and chainsaw power', base:15, k:1.7, max:10},
  {id:'teeth', name:'Sharper mill blade', desc:'Logs go through the saw faster when you run it.', fx:n => '+' + n*12 + '% sawing speed', base:20, k:1.7, max:10},
  {id:'reach', name:'Longer reach', desc:'Cut and grab from further away.', fx:n => (3.3+n*.35).toFixed(1) + ' m reach on foot', base:25, k:2.1, max:5},
  {id:'carry', name:'Shoulder pad', desc:'Carry more logs per trip on foot.', fx:n => n+1 + (n ? ' logs' : ' log') + ' at a time', base:45, k:4.5, max:4},
  {id:'sell', name:'Haggling', desc:'Every buyer pays a little more.', fx:n => '+' + n*3 + '% on every sale', base:40, k:1.9, max:10},
  {id:'chain', name:'Load chains', desc:'Stack hauling rigs higher.', fx:n => '+' + n*12 + '% rig load, at least ' + n + (n === 1 ? ' log' : ' logs'), base:160, k:2.1, max:6, rig:1},
  {id:'motor', name:'Oats and engines', desc:'Every rig moves faster, the horse included.', fx:n => '+' + n*7 + '% rig speed', base:180, k:2, max:6, rig:1}
];
// One keepsake is hidden inside a random tree on each tract.
const FINDS = [
  ['Axe head, stamped 1911','It was driven deep into the trunk and the tree grew around it. The letters E.H. are scratched on the side.',60],
  ['Match tin with a note','"Fir Bench finished. Crew of nine, snow to the eaves." Signed E. Halloran.',300],
  ['Brass compass','The lid is engraved: "To Edith, who never once got us lost."',900],
  ['Photograph in oilcloth','Edith Halloran in front of your sawmill, before it had a roof. Every slope behind her is bare.',2500],
  ['Diary page','"They want us gone by fall. I have spent what is left on seedlings. Give it a hundred years and nobody will know it was cut."',7000],
  ['Iron key','It hangs on a leather cord. There is a locked box under the office floor that came with the place.',20000]
];
const BONUS = [1500,4000,10000,25000,60000,150000];
const CLIENTS = ['Ridgeline Builders','Cedar Hollow Cabins','North Fork Decking','Pine Crest Pallets','Timberline Barns','Granite Peak Homes','Riverbend Fence Co.','High Meadow Timber Frame','Elk Creek Lumber Yard','Summit Furniture Works'];
const LOG_PRICE = 7, BOARD_PRICE = 4, KEY = 'timberTycoon.fp1', OLD = 'timberTycoon.v1';
const KILN = 4000, TRUCK = 1200, DISPATCH = 9000, SELL_MIN = 100000;

const fresh = () => ({v:1, up:{}, done:[0,0,0,0,0,0], mark:[0,0,0,0,0,0], got:[0,0,0,0,0,0], hide:null, won:false, money:0, cutT:0, haulT:0, millT:0, tool:0, land:[1,0,0,0,0,0], boards:0, boardQ:1, deck:[], fallers:0, haulers:0, sawyers:0, planters:0,
  kiln:false, truck:false, dispatch:false, maint:0, rep:0, play:0, run:0, earned:0, trees:0, made:0, orders:0, burls:0, order:null, oTimer:30, ev:null, evTimer:300,
  ach:{}, growth:{}, pieces:[], rigs:{}, pos:[0,12,0], auto:0, truckT:0, set:{sens:1, inv:false, snd:true, shad:true}});
let S = fresh();

// ================= economy =================
const mult = () => Math.pow(1.15, S.maint), up = id => S.up[id]||0;
const upCost = u => Math.round(u.base*Math.pow(u.k,up(u.id))), handPower = () => mult()*(1+.14*up('swing')), carryCap = () => 1+up('carry');
const rigCap = t => Math.max(HAUL[t].cap+up('chain'),Math.round(HAUL[t].cap*(1+.12*up('chain'))));
const sIdx = (t = S.play) => Math.floor((t % YEAR)/SEASON_LEN);
const season = () => SEASONS[sIdx()];
const repMult = () => (1 + .1*S.rep)*(1 + .03*up('sell'));
const marketAt = t => (1 + .15*Math.sin(t/61) + .07*Math.sin(t/17 + 1) + .03*Math.sin(t/6.3 + 2))*SEASONS[sIdx(Math.max(0,t))].p;
const market = () => marketAt(S.play)*(S.ev && S.ev.type === 'boom' ? 1.3 : 1);
const boardBase = q => BOARD_PRICE*(S.kiln ? 1.35 : 1)*repMult()*q;
const boardsValue = n => n*boardBase(S.boardQ)*market();
const reserved = () => S.order ? Math.min(S.boards, S.order.n) : 0;
const deckValue = () => S.deck.reduce((a,l) => a + l.len/LOG*l.q, 0)*LOG_PRICE*market()*repMult();
const crewCost = (base,n) => Math.round(base*Math.pow(2.2,n));
const maintCost = () => Math.round(300*Math.pow(2.6,S.maint));
const planterCost = () => Math.round(250*Math.pow(1.9,S.planters));
const repGain = () => Math.floor(Math.sqrt(S.run/25000));
const autoRate = () => (MILL[S.millT].auto + S.sawyers*MILL[S.millT].crew)*mult();
const fmt = n => { if (n < 1000) return String(Math.floor(n)); const u = ['k','M','B','T']; let i = -1; while (n >= 1000 && i < 3){ n /= 1000; i++; } return n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + u[i]; };
const cash = n => '$' + (n < 100 && n % 1 ? n.toFixed(2) : n < 10000 ? Math.round(n).toLocaleString('en-US') : fmt(n));
const clock = s => Math.floor(s/60) + ':' + String(Math.floor(s%60)).padStart(2,'0');
function earn(v){ S.money += v; S.run += v; S.earned += v; }
function pay(c){ if (S.money < c) return false; S.money -= c; return true; }
function addBoards(n,q){ const t = S.boards + n; S.boardQ = t ? (S.boards*S.boardQ + n*q)/t : q; S.boards = t; S.made += n; }
function sellBoards(quiet){
  const n = S.boards - reserved(); if (n <= 0){ if (!quiet) toast(S.boards ? 'These boards are set aside for the order' : 'No boards to sell yet'); return; }
  const v = boardsValue(n); S.boards -= n; earn(v); SFX.cash(); toast('Sold ' + fmt(n) + ' boards for ' + cash(v));
}
function sellLogs(){ const v = deckValue(); if (!v) return; const n = S.deck.length; S.deck = []; earn(v); SFX.cash(); toast('Sold ' + n + ' logs for ' + cash(v)); }
function deliver(){
  const o = S.order; if (!o) return toast('No open order right now');
  if (S.boards < o.n) return toast('The order needs ' + fmt(o.n - S.boards) + ' more boards');
  S.boards -= o.n; earn(o.pay); S.orders++; S.order = null; S.oTimer = 25; SFX.cash(); toast(o.who + ' paid ' + cash(o.pay));
}
function newOrder(){
  const m = MILL[S.millT], cap = 1 + HAUL[S.haulT].cap*.55 + S.haulers*1.5;
  let n = Math.round(m.yield*cap*(1.6 + Math.random()*1.6)); if (!S.orders) n = 8; if (n > 30) n = Math.round(n/5)*5;
  const prem = 1.5 + Math.random()*.5;
  S.order = {n, pay:Math.round(n*boardBase(m.grade*(S.boards ? Math.max(1,S.boardQ/m.grade) : 1))*prem), left:420, who:CLIENTS[Math.floor(Math.random()*CLIENTS.length)]};
}
const GOALS = [
  ['First tree down', () => S.trees >= 1, 10], ['First boards sawn', () => S.made >= 1, 15], ['First order filled', () => S.orders >= 1, 60], ['Found a burl', () => S.burls >= 1, 50],
  ['25 trees felled', () => S.trees >= 25, 150], ['Second tract of timber', () => S.land.filter(Boolean).length >= 2, 200], ['500 boards milled', () => S.made >= 500, 300], ['First full year', () => S.play >= YEAR, 1000],
  ['10 orders filled', () => S.orders >= 10, 2000], ['200 trees felled', () => S.trees >= 200, 2000], ['Running a skidder', () => S.haulT >= 3, 1500], ['Running a harvester', () => S.cutT >= 4, 5000],
  ['Running a gang mill', () => S.millT >= 4, 5000], ['All six tracts', () => S.land.every(Boolean), 10000], ['20,000 boards milled', () => S.made >= 20000, 15000], ['$1M earned, lifetime', () => S.earned >= 1e6, 50000], ['Sold a company', () => S.rep >= 1, 0], ['First keepsake found', () => S.got.some(Boolean), 0], ['First tract cleared', () => S.done.some(Boolean), 0], ['Valley cleared', () => S.won, 0]
];
