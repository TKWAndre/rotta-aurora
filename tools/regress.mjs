// Regressione automatica in Chrome headless (iPhone orizzontale).
// node tools/regress.mjs [url] [fasi]   fasi: load,perf,flows,play,offline (default: tutte tranne offline)
// Senza url avvia da solo un piccolo server sulla cartella del gioco. Chrome: quello di macOS, oppure CHROME=/percorso/del/browser.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';

let URL0 = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null;
let srv = null;
if (!URL0) { // server statico interno sulla cartella del gioco
  const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
  const MIME = { html: 'text/html', js: 'text/javascript', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', css: 'text/css', webmanifest: 'application/manifest+json' };
  srv = createServer((q, r) => { let u; try { u = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400); return r.end(); } if (u.endsWith('/')) u += 'index.html'; const f = join(ROOT, u); if (!(f === ROOT || f.startsWith(ROOT + sep)) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[f.split('.').pop()] || 'application/octet-stream' }); r.end(readFileSync(f)); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); URL0 = `http://127.0.0.1:${srv.address().port}/`;
}
const PHASES = (process.argv[3] || 'load,perf,flows,play').split(',');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 500);
const dir = mkdtempSync(join(tmpdir(), 'ra-chrome-'));
const proc = spawn(CHROME, ['--headless=new', ...(process.platform === 'linux' ? ['--no-sandbox'] : []), `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
proc.on('error', e => { console.log('Chrome non avviabile: ' + e.message); if (srv) srv.close(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let page;
for (let i = 0; i < 50 && !page; i++) { await sleep(200); try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); page = l.find(t => t.type === 'page'); } catch (e) { } }
if (!page) { console.log('Chrome non avviato'); try { proc.kill(); } catch {} if (srv) srv.close(); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(), listeners = [];
ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else listeners.forEach(f => f(m)); };
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const problems = [];
const note = (kind, msg) => { problems.push(`[${kind}] ${msg}`); };
listeners.push(m => {
  if (m.method === 'Runtime.exceptionThrown') note('ECCEZIONE', (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n').slice(0, 3).join(' | '));
  if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) note('CONSOLE ' + m.params.type, m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 200));
  if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) note('HTTP ' + m.params.response.status, m.params.response.url);
  if (m.method === 'Network.loadingFailed' && !m.params.canceled) note('RETE', m.params.errorText + ' ' + (m.params.type || ''));
});
await send('Runtime.enable'); await send('Network.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 3, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true });
await send('Network.setCacheDisabled', { cacheDisabled: true });
const ev = async (expr, timeout = 600000) => { const r = await Promise.race([send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }), sleep(timeout).then(() => ({ timeout: true }))]); if (r.timeout) return { error: 'timeout' }; if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text }; return r.result?.result?.value; };
async function load(url) { const done = new Promise(r => { const f = m => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(f), 1); r(); } }; listeners.push(f); }); await send('Page.navigate', { url }); await done; await sleep(500); }
const out = {};

// ---------- 1. caricamento ----------
await load(URL0);
if (PHASES.includes('load')) {
  out.load = await ev(`(async () => {
    const nav = performance.getEntriesByType('navigation')[0], res = performance.getEntriesByType('resource');
    const big = res.map(r => ({ n: r.name.split('/').slice(-2).join('/'), kb: Math.round((r.transferSize || r.encodedBodySize) / 1024), ms: Math.round(r.duration) })).sort((a, b) => b.ms - a.ms).slice(0, 6);
    const t = performance.now(); ART.prepare('lutece_night', innerWidth, innerHeight, 2); const prep = performance.now() - t;
    let worst = 0, wid = ''; for (const id of Object.keys(ART.BG)) { const t1 = performance.now(); ART.prepare(id, innerWidth, innerHeight, 2); const d = performance.now() - t1; if (d > worst) { worst = d; wid = id; } }
    return { domContentLoaded: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), risorse: res.length, totaleKB: Math.round(res.reduce((a, r) => a + (r.transferSize || r.encodedBodySize), 0) / 1024), piuLente: big, prepareTitolo: Math.round(prep), prepareSfondoPeggiore: wid + ' ' + Math.round(worst) + 'ms', scene: Object.keys(__G.SCENES).length };
  })()`);
}

// ---------- 2. prestazioni per modalità ----------
const frameStats = `(ms => new Promise(res => { const d = []; let last = performance.now(); const t0 = last; const f = now => { d.push(now - last); last = now; if (now - t0 < ms) requestAnimationFrame(f); else { d.sort((a, b) => a - b); res({ fps: Math.round(1000 / (d.reduce((a, b) => a + b, 0) / d.length)), p95ms: Math.round(d[Math.floor(d.length * .95)]), maxms: Math.round(d[d.length - 1]) }); } }; requestAnimationFrame(f); }))`;
if (PHASES.includes('perf')) {
  out.perf = {};
  await ev(`__G.fresh(); document.getElementById('ovl').innerHTML=''; __G.S.party=['mira','kai','otto','bram','nuvola']; __G.S.active=['mira','kai','otto','bram']; __G.gainXp(20000); __G.healAll(); 1`);
  out.perf.costruzioneStanze = await ev(`(() => { const r = {}; for (const ch of ['c1','c2','c3','c4','c5','c6','c7','c8','c9']) { __G.S.ch = ch; __G.S.mapAt = null; const t = performance.now(); __G.openMap(); r[ch] = Math.round(performance.now() - t) + 'ms'; } return r; })()`);
  out.perf.mappa = await ev(frameStats + '(3000)');
  await ev(`__G.S.ch='c2'; __G.runScene('c2_intro'); 1`); await sleep(800);
  out.perf.dialogo = await ev(frameStats + '(3000)');
  await ev(`__G.battle(Object.keys(__G.CH.c2.battles)[0], true); 1`); await sleep(800);
  out.perf.battaglia = await ev(frameStats + '(3000)');
  await ev(`document.getElementById('autoB')?.click(); 1`);
}

// ---------- 3. flussi: cinematiche, salvataggio, menu ----------
if (PHASES.includes('flows')) {
  await load(URL0);
  out.flows = await ev(`(async () => {
    const r = {}, sleep = ms => new Promise(x => setTimeout(x, ms)), $ = id => document.getElementById(id);
    __G.fresh(); $('ovl').innerHTML = ''; __G.S.party = ['mira','kai','otto','bram','nuvola','sable']; __G.S.ch = 'c1';
    // immagini delle cinematiche
    const imgs = new Set(); Object.values(__G.CINE).forEach(sh => sh.forEach(s => s.img && imgs.add(s.img)));
    r.immagini = {}; await Promise.all([...imgs].map(n => new Promise(ok => { const im = new Image(); im.onload = () => { r.immagini[n] = im.naturalWidth + 'x' + im.naturalHeight; ok(); }; im.onerror = () => { r.immagini[n] = 'ERRORE'; ok(); }; im.src = 'cine/' + n + '.jpg'; })));
    // ogni cinematica parte e si chiude con SALTA
    r.cinematiche = {}; for (const id of Object.keys(__G.CINE)) { const p = __G.playCine(id); await sleep(120); const sk = $('cineSkip'); if (sk) sk.click(); const ok = await Promise.race([p.then(() => 'ok'), sleep(3000).then(() => 'BLOCCATA')]); r.cinematiche[id] = ok; }
    // menu
    __G.S.ch = 'c1'; __G.openMap(); await sleep(300); $('menuBtn').click(); await sleep(300);
    const tabs = [...document.querySelectorAll('#ovl [data-tab], #ovl .tabs button')].map(b => b.textContent.trim()); r.menuTabs = tabs;
    for (const b of document.querySelectorAll('#ovl [data-tab], #ovl .tabs button')) { if (/mappa|mondo/i.test(b.textContent)) continue; b.click(); await sleep(150); }
    $('ovl').innerHTML = '';
    // salvataggio e ripresa
    __G.S.flags.test_regress = 1; __G.S.mapAt = 'tetti';
    const keys = Object.keys(localStorage).filter(k => k.startsWith('ra_')); r.chiaviSalvataggio = keys;
    return r;
  })()`, 120000);
  // resume after reload
  await ev(`document.dispatchEvent(new Event('visibilitychange')); 1`);
  await load(URL0);
  out.flows.ripresa = await ev(`(async () => { const sleep = ms => new Promise(x => setTimeout(x, ms)); document.getElementById('ovl').firstElementChild?.click(); await sleep(500); const b = [...document.querySelectorAll('#ovl button')].map(x => x.textContent.trim()); const c = [...document.querySelectorAll('#ovl button')].find(x => /Continua/i.test(x.textContent)); if (c) { c.click(); await sleep(1500); } return { pulsanti: b, ripreso: !!c, mode: __G.R.mode, ch: __G.S && __G.S.ch, flag: __G.S && __G.S.flags.test_regress }; })()`);
}

// ---------- 4. partite automatiche complete ----------
const DRIVER = `window.__auto = async ({ maxMs, style, seed }) => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const t0 = performance.now(), log = { righe: 0, scelte: 0, battaglie: 0, nodi: 0, riprove: 0, capitoli: [], livelloLumen: {}, finale: null, bloccato: null };
  let lastSig = '', lastT = performance.now(), battleSeen = false;
  while (performance.now() - t0 < maxMs) {
    await sleep(12);
    const R = __G.R, S = __G.S, ovl = $('ovl');
    const sig = [R.mode, S && S.ch, S && S.scene, $('tx').textContent, ovl.innerHTML.length, $('ch').children.length, S && S.mapAt, R.mode === 'battle' ? ($('blog') && $('blog').textContent) + ($('ebars') && $('ebars').textContent) + ($('pcs') && $('pcs').textContent) : ''].join('|');
    if (sig !== lastSig) { lastSig = sig; lastT = performance.now(); }
    else if (performance.now() - lastT > 20000) { log.bloccato = sig.slice(0, 160) + ' || overlay: ' + ovl.textContent.slice(0, 100); break; }
    if (S && !log.capitoli.includes(S.ch)) log.capitoli.push(S.ch); if (S && !(S.ch in log.livelloLumen)) log.livelloLumen[S.ch] = 'Liv.' + S.lv + ' ' + S.money + 'L';
    if ($('eg')) { log.finale = ovl.querySelector('h1')?.textContent; break; }
    if ($('cineSkip')) { $('cineSkip').click(); continue; }
    if ($('card')) { $('card').click(); continue; }
    if ($('vk')) { $('vk').click(); continue; }
    if (R.mode === 'world') { ovl.firstElementChild && ovl.firstElementChild.click(); continue; }
    if (R.mode === 'battle') {
      const ab = $('autoB'); if (ab && !ab.classList.contains('on') && !battleSeen) { ab.click(); battleSeen = true; log.battaglie++; }
      const btns = [...ovl.querySelectorAll('button')]; const retry = btns.find(b => /Storia/.test(b.textContent)) || btns.find(b => /Riprova/.test(b.textContent));
      if (retry) { __G.gainXp(800); __G.healAll(); retry.click(); log.riprove++; battleSeen = false; await sleep(100); }
      continue;
    }
    battleSeen = false;
    let chb = [...$('ch').querySelectorAll('button')]; if (chb.length > 1) chb = chb.filter(b => !/^Torna/.test(b.textContent.trim()));
    if (chb.length) { const k = style === 'first' ? 0 : style === 'last' ? chb.length - 1 : Math.floor(rnd() * chb.length); chb[k].click(); log.scelte++; await sleep(30); continue; }
    if (!$('tb').classList.contains('hidden')) { $('tb').click(); log.righe++; continue; }
    if (R.mode === 'map' && !ovl.children.length) {
      const vis = __G.visible().filter(n => !__G.isDone(n) && ['main', 'side', 'lore', 'camp'].includes(n.type));
      const side = vis.filter(n => n.type !== 'main'), main = vis.filter(n => n.type === 'main');
      const n = side.length && (rnd() < .6 || !main.length) ? side[Math.floor(rnd() * side.length)] : main[0];
      if (!n) { await sleep(500); continue; }
      __G.enter(n.id); log.nodi++; await sleep(80); continue;
    }
    const b = ovl.querySelector('button'); if (b && R.mode !== 'title') { b.click(); await sleep(50); }
  }
  log.secondi = Math.round((performance.now() - t0) / 1000); return log;
};`;
if (PHASES.includes('play')) {
  out.partite = [];
  const GAMES = (process.env.GAMES || 'random:7,first:11,last:23,random:99').split(',').map(g => g.split(':'));
  for (const [style, seed] of GAMES) {
    await load(URL0); await ev(`localStorage.clear(); 1`); await load(URL0);
    await ev(DRIVER);
    await ev(`(async () => { const $ = id => document.getElementById(id); $('ovl').firstElementChild.click(); await new Promise(r => setTimeout(r, 400)); [...document.querySelectorAll('#ovl button')].find(b => /Nuova/.test(b.textContent)).click(); await new Promise(r => setTimeout(r, 400)); const st = [...document.querySelectorAll('#ovl button')].find(b => /Storia/.test(b.textContent)); if (st) st.click(); return 1; })()`);
    const before = problems.length;
    const r = await ev(`__auto({ maxMs: 1500000, style: '${style}', seed: ${seed} })`, 1560000);
    r.stile = style; r.nuoviProblemi = problems.length - before; out.partite.push(r);
    console.log('partita', JSON.stringify(r));
  }
}

// ---------- 4b. rete instabile: uno script bloccato deve mostrare 'Riprova', non schermo nero ----------
if (PHASES.includes('fault')) {
  await send('Network.setBlockedURLs', { urls: ['*story/c5.js*'] });
  await load(URL0); await sleep(4500);
  out.fault = await ev(`({ messaggio: [...document.querySelectorAll('body > div')].some(d => /Caricamento non riuscito/.test(d.textContent)), avviato: typeof __G !== 'undefined' })`);
  await send('Network.setBlockedURLs', { urls: [] });
  problems.length = 0;
}

// ---------- 5. offline (solo su https) ----------
if (PHASES.includes('offline')) {
  await send('Network.setCacheDisabled', { cacheDisabled: false });
  await load(URL0); await sleep(4000);
  out.offline = { badge: await ev(`(async () => { document.getElementById('ovl').firstElementChild?.click(); await new Promise(r => setTimeout(r, 2500)); const b = document.getElementById('offB'); return b ? b.textContent : 'assente'; })()`), primaVisita: await ev(`(async () => { const r = await navigator.serviceWorker.getRegistration(); const k = await caches.keys(); let n = 0; for (const x of k) n += (await (await caches.open(x)).keys()).length; return { sw: !!(r && r.active), cache: k, file: n }; })()`) };
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  const before = problems.length;
  await load(URL0); await sleep(1500);
  out.offline.senzaRete = await ev(`(async () => { const ok = typeof __G !== 'undefined'; const im = new Image(); const img = await new Promise(r => { im.onload = () => r(im.naturalWidth); im.onerror = () => r('ERRORE'); im.src = 'cine/storm.jpg'; }); return { avviato: ok, scene: ok ? Object.keys(__G.SCENES).length : 0, immagine: img }; })()`);
  out.offline.problemiOffline = problems.slice(before);
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
}

console.log(JSON.stringify(out, null, 1));
console.log('\nPROBLEMI (' + problems.length + '):'); [...new Set(problems)].slice(0, 60).forEach(p => console.log(' ' + p));
ws.close(); proc.kill(); if (srv) srv.close(); await sleep(300); try { rmSync(dir, { recursive: true, force: true }); } catch (e) { }
process.exit(0);
