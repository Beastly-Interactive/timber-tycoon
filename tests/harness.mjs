// Test harness: serves the game folder on a local port, opens it in headless Chrome and
// lets a test script read game state, press keys, click and take screenshots.
// Needs Node 22+ and Google Chrome. Set CHROME=/path/to/chrome if Chrome is somewhere unusual.
import {spawn} from 'node:child_process'; import fs from 'node:fs'; import http from 'node:http';
import os from 'node:os'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..'), SHOTS = path.join(HERE, 'shots');
const TYPES = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.json':'application/json'};
const srv = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', TYPES[path.extname(p)] || 'application/octet-stream'); r.end(fs.readFileSync(p));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const CHROME = process.env.CHROME || {darwin:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  win32:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', linux:'google-chrome'}[process.platform];
const port = srv.address().port, dp = 9333 + Math.floor(Math.random()*500), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'timber-test-'));
const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port='+dp, '--user-data-dir='+prof, '--no-first-run', '--window-size=1280,760', '--mute-audio', 'about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms)); let tabs;
for (let i = 0; i < 40; i++){ try { tabs = await (await fetch(`http://127.0.0.1:${dp}/json`)).json(); if (tabs.length) break; } catch {} await sleep(250); }
if (!tabs) { console.error('Could not start Chrome at ' + CHROME + ' (set CHROME=...)'); process.exit(1); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = {}; export const errs = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) pend[d.id](d);
  else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  else if (d.method === 'Runtime.consoleAPICalled' && /error|warn/.test(d.params.type)) errs.push(d.params.type + ': ' + d.params.args.map(a => a.value || a.description).join(' ').slice(0, 300)); };
export const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({id:i, method, params})); });
await cdp('Runtime.enable'); await cdp('Page.enable');
// The game's top-level names (S, P, T, rigs...) are global, so an indirect eval can read and set them.
await cdp('Page.addScriptToEvaluateOnNewDocument', {source:'window.__e = s => (0, eval)(s);'});
/** Run page JavaScript and return its (JSON-able) value. */
export const raw = async s => { const r = await cdp('Runtime.evaluate', {expression:s, returnByValue:true, awaitPromise:true, userGesture:true});
  if (!r.result) { if (!/chain/.test(r.error?.message)) errs.push('CDP ' + r.error?.message); return; }
  if (r.result.exceptionDetails) errs.push('EVAL ' + (r.result.exceptionDetails.exception?.description || '')); return r.result.result?.value; };
/** Run a game expression, e.g. ev('S.money'). */
export const ev = s => raw('__e(' + JSON.stringify(s) + ')');
export const shot = async n => { fs.mkdirSync(SHOTS, {recursive:true}); const r = await cdp('Page.captureScreenshot', {format:'png'}); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(r.result.data, 'base64')); };
export const load = async () => { await cdp('Page.navigate', {url:`http://127.0.0.1:${port}/`}); await sleep(5000); };
export const size = (w, h) => cdp('Emulation.setDeviceMetricsOverride', {width:w, height:h, deviceScaleFactor:1, mobile:false});
export const key = async (code, k, ms = 60) => { await cdp('Input.dispatchKeyEvent', {type:'keyDown', code, key:k}); await sleep(ms); await cdp('Input.dispatchKeyEvent', {type:'keyUp', code, key:k}); };
export const mouse = (type, x = 640, y = 380, b = 'left') => cdp('Input.dispatchMouseEvent', {type, x, y, button:b, clickCount:1, buttons:type === 'mousePressed' ? 1 : 0});
/** Print any page errors, close Chrome and exit. */
export const done = async () => { const e = [...new Set(errs)].filter(x => !/WrongDocumentError|pointer lock|are deprecated with r150/i.test(x));
  console.log('ERRORS', e.length ? e.slice(0, 12) : 'none'); ch.kill(); srv.close(); await sleep(500); fs.rmSync(prof, {recursive:true, force:true}); process.exit(e.length ? 1 : 0); };
export {sleep};
