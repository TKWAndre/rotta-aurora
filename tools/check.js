#!/usr/bin/env node
// ROTTA D'AURORA — controllo di integrità dei contenuti.
// Uso:  node tools/check.js        (dalla cartella del repo, serve solo Node, nessuna dipendenza)
// Carica i capitoli e le cinematiche come fa il gioco e verifica che ogni riferimento esista:
// scene, battaglie, nemici, codex, oggetti, personaggi che parlano, sfondi, musiche, effetti,
// condizioni (flag letti ma mai impostati), cinematiche, immagini in cine/, capitolo successivo, mappa, e che index.html e sw.js elenchino tutti i file.
// Esce con codice 1 se trova errori, così si può usare prima di ogni pubblicazione.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const errors = [], warnings = [];
const err = m => errors.push(m), warn = m => warnings.push(m);

// ---------- carica i dati della storia con un G finto ----------
const CH = {}, CINE = {};
const ctx = vm.createContext({ G: { chapter: c => { CH[c.id] = c; }, cine: (id, shots) => { CINE[id] = shots; } }, console });
const STORY = fs.readdirSync(path.join(ROOT, 'story')).filter(f => f.endsWith('.js')).sort();
for (const f of STORY) {
  try { vm.runInContext(read('story/' + f), ctx, { filename: 'story/' + f }); }
  catch (e) { err(`story/${f}: non si carica (${e.message})`); }
}

// ---------- registri del motore (letti dal sorgente) ----------
const engine = read('js/engine.js'), art = read('js/art.js'), audio = read('js/audio.js');
const objKeys = (src, name) => {
  const m = src.match(new RegExp('const ' + name + ' = \\{([\\s\\S]*?)\\n  \\};'));
  if (!m) { err(`impossibile leggere ${name}`); return new Set(); }
  return new Set([...m[1].matchAll(/^\s{4}(\w+):/gm)].map(x => x[1]));
};
const lineKeys = (src, name) => {
  const m = src.match(new RegExp('const ' + name + ' = (\\{[^\\n]*\\});'));
  return new Set(m ? Object.keys(vm.runInNewContext('(' + m[1] + ')')) : []);
};
const NAMES = lineKeys(engine, 'NAMES'), ENDINGS = new Set();
{ const m = engine.match(/const ENDINGS = \{([\s\S]*?)\};/); if (m) for (const x of m[1].matchAll(/(\w+):\s*['"]/g)) ENDINGS.add(x[1]); }
const ITEMS = objKeys(engine, 'ITEMS'), BG = objKeys(art, 'BG'), THEMES = objKeys(audio, 'THEMES'), SFX = objKeys(audio, 'sfxF');
const ORDER = (engine.match(/const ORDER = \[([^\]]*)\]/) || [, ''])[1].match(/\w+/g) || [];

// ---------- unisce i registri dei capitoli ----------
const SC = {}, EN = {}, BA = {}, LO = {}, NP = {}, where = {};
for (const c of Object.values(CH)) {
  for (const [k, v] of Object.entries(c.scenes || {})) { if (SC[k]) err(`scena duplicata ${k} (${where[k]} e ${c.id})`); SC[k] = v; where[k] = c.id; }
  for (const [reg, obj, label] of [[EN, c.enemies, 'nemico'], [BA, c.battles, 'battaglia'], [LO, c.lore, 'codex'], [NP, c.npcs, 'png']])
    for (const [k, v] of Object.entries(obj || {})) { if (reg[k] && JSON.stringify(reg[k]) !== JSON.stringify(v)) warn(`${label} ridefinito: ${k} (${c.id})`); reg[k] = v; }
}
for (const id of ORDER) if (!CH[id]) err(`capitolo ${id} in ORDER ma non caricato`);
for (const id of Object.keys(CH)) if (!ORDER.includes(id)) err(`capitolo ${id} caricato ma assente da ORDER`);

// ---------- percorre le scene ----------
const reached = new Set(), endingsUsed = new Set(), cineUsed = new Set();
const flagsSet = new Set(['dark']), conds = []; // dark parte da 0 anche se mai sommato
const addCond = (expr, where) => { if (expr) conds.push([expr, where]); };
const ref = (cond, msg) => { if (!cond) err(msg); };
function step(s, sid) {
  if (typeof s === 'string') {
    const m = s.match(/^@(\w+)/);
    if (m && !NAMES.has(m[1]) && !NP[m[1]]) err(`${sid}: chi parla? @${m[1]}`);
    return;
  }
  if (!s || typeof s !== 'object') return err(`${sid}: passo non valido ${JSON.stringify(s)}`);
  for (const k of Object.keys(s.set || {}).concat(Object.keys(s.add || {}))) flagsSet.add(k);
  if (s.if != null) addCond(s.if, sid);
  for (const k of ['go', 'lose']) if (s[k]) { reached.add(s[k]); ref(SC[s[k]], `${sid}: ${k} → scena ${s[k]} mancante`); }
  if (s.bg) ref(BG.has(s.bg) || s.bg === 'black', `${sid}: sfondo ${s.bg} mancante`);
  if (s.music) ref(THEMES.has(s.music), `${sid}: musica ${s.music} mancante`);
  if (s.sfx) ref(SFX.has(s.sfx), `${sid}: effetto ${s.sfx} mancante`);
  if (s.battle) ref(BA[s.battle], `${sid}: battaglia ${s.battle} mancante`);
  if (s.lore) ref(LO[s.lore], `${sid}: codex ${s.lore} mancante`);
  if (s.item) ref(ITEMS.has(s.item), `${sid}: oggetto ${s.item} mancante`);
  if (s.cine) { cineUsed.add(s.cine); ref(CINE[s.cine], `${sid}: cinematica ${s.cine} mancante`); }
  if (s.next) ref(CH[s.next], `${sid}: capitolo successivo ${s.next} mancante`);
  if (s.ending) { endingsUsed.add(s.ending); ref(ENDINGS.has(s.ending), `${sid}: finale ${s.ending} non registrato in ENDINGS`); }
  for (const k of ['join', 'leave']) if (s[k]) ref(NAMES.has(s[k]), `${sid}: ${k} ${s[k]} sconosciuto`);
  if (s.aff) for (const k of Object.keys(s.aff)) ref(NAMES.has(k), `${sid}: affinità con ${k} sconosciuto`);
  if (s.choice) s.choice.forEach((o, i) => {
    if (!o.t) err(`${sid}: scelta ${i + 1} senza testo`);
    for (const k of Object.keys(o.set || {}).concat(Object.keys(o.add || {}))) flagsSet.add(k);
    addCond(o.if, `${sid} (scelta ${i + 1})`);
    if (o.go) { reached.add(o.go); ref(SC[o.go], `${sid}: scelta → scena ${o.go} mancante`); }
    if (o.aff) for (const k of Object.keys(o.aff)) ref(NAMES.has(k), `${sid}: affinità con ${k} sconosciuto`);
    (o.then || []).forEach(x => step(x, sid));
  });
  (s.then || []).forEach(x => step(x, sid));
  (s.else || []).forEach(x => step(x, sid));
}
for (const [id, steps] of Object.entries(SC)) Array.isArray(steps) ? steps.forEach(s => step(s, id)) : err(`scena ${id} non è una lista`);

// ---------- mappe, battaglie ----------
for (const c of Object.values(CH)) {
  reached.add(c.start); ref(SC[c.start], `${c.id}: scena iniziale ${c.start} mancante`);
  if (c.music) ref(THEMES.has(c.music), `${c.id}: musica ${c.music} mancante`);
  const nodes = c.map?.nodes || [];
  if (c.map?.bg) ref(BG.has(c.map.bg), `${c.id}: sfondo mappa ${c.map.bg} mancante`);
  const ids = new Set(nodes.map(n => n.id));
  for (const n of nodes) {
    addCond(n.req, `${c.id}/${n.id}`);
    if (n.scene) { reached.add(n.scene); ref(SC[n.scene], `${c.id}/${n.id}: scena ${n.scene} mancante`); }
    if (n.battle) ref(BA[n.battle], `${c.id}/${n.id}: battaglia ${n.battle} mancante`);
    for (const it of n.stock || []) ref(ITEMS.has(it), `${c.id}/${n.id}: oggetto in negozio ${it} mancante`);
    if (n.x < 0 || n.x > 1 || n.y < 0 || n.y > 1) warn(`${c.id}/${n.id}: posizione fuori mappa`);
  }
  for (const l of c.map?.links || []) for (const x of l) ref(ids.has(x), `${c.id}: collegamento verso nodo ${x} inesistente`);
  if (!CINE[c.id + '_intro']) warn(`${c.id}: nessuna cinematica ${c.id}_intro`);
}
for (const [b, v] of Object.entries(BA)) {
  for (const e of v.enemies || []) ref(EN[e], `battaglia ${b}: nemico ${e} mancante`);
  if (v.bg) ref(BG.has(v.bg), `battaglia ${b}: sfondo ${v.bg} mancante`);
}
for (const s of Object.keys(SC)) if (!reached.has(s)) warn(`scena mai raggiunta: ${s}`);
for (const e of ENDINGS) {
  if (!endingsUsed.has(e)) err(`finale ${e} non raggiungibile da nessuna scena`);
  if (!CINE['end_' + e]) warn(`finale ${e}: nessuna cinematica end_${e}`);
}

// ---------- condizioni: flag mai impostati, affinità con chi non esiste, sintassi ----------
for (const [expr, w] of conds) {
  try { new Function('f', 'a', 'has', 'lv', 'return (' + expr + ')'); } catch (e) { err(`${w}: condizione non valida «${expr}»`); continue; }
  for (const m of expr.matchAll(/\bf\.(\w+)/g)) if (!flagsSet.has(m[1])) err(`${w}: la condizione legge f.${m[1]}, che nessuna scena imposta`);
  for (const m of expr.matchAll(/\ba\.(\w+)/g)) ref(NAMES.has(m[1]), `${w}: affinità con ${m[1]} sconosciuto`);
  for (const m of expr.matchAll(/has\('(\w+)'\)/g)) ref(NAMES.has(m[1]), `${w}: has('${m[1]}') sconosciuto`);
}

// ---------- cinematiche e immagini ----------
const usedImgs = new Set();
for (const [id, shots] of Object.entries(CINE)) shots.forEach((sh, i) => {
  if (sh.img) { usedImgs.add(sh.img); ref(fs.existsSync(path.join(ROOT, 'cine', sh.img + '.jpg')), `cinematica ${id}#${i + 1}: cine/${sh.img}.jpg mancante`); }
  if (sh.bg) ref(BG.has(sh.bg) || sh.bg === 'black', `cinematica ${id}#${i + 1}: sfondo ${sh.bg} mancante`);
  if (sh.music) ref(THEMES.has(sh.music), `cinematica ${id}#${i + 1}: musica ${sh.music} mancante`);
  if (sh.sfx) ref(SFX.has(sh.sfx), `cinematica ${id}#${i + 1}: effetto ${sh.sfx} mancante`);
});
const jpgs = fs.readdirSync(path.join(ROOT, 'cine')).filter(f => f.endsWith('.jpg')).map(f => f.slice(0, -4));
for (const j of jpgs) if (!usedImgs.has(j)) warn(`cine/${j}.jpg non usata da nessuna cinematica`);

// ---------- index.html e service worker ----------
const scripts = [...fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f), ...STORY.map(f => 'story/' + f)];
const index = read('index.html'), sw = read('sw.js');
for (const f of scripts) {
  ref(index.includes(`'${f}'`), `index.html non carica ${f}`);
  ref(sw.includes(`'./${f}'`), `sw.js non mette in cache ${f}`);
}
const swCine = (sw.match(/\[([^\]]*)\]\.map\(n => '\.\/cine\//) || [, ''])[1].match(/'(\w+)'/g)?.map(x => x.slice(1, -1)) || [];
for (const j of jpgs) ref(swCine.includes(j), `sw.js non mette in cache cine/${j}.jpg`);
for (const j of swCine) ref(jpgs.includes(j), `sw.js elenca cine/${j}.jpg che non esiste`);
const ver = (sw.match(/const V = '([^']+)'/) || [])[1];
if (!ver) err('sw.js: versione della cache (const V) non trovata');

// ---------- rapporto ----------
const n = o => Object.keys(o).length;
console.log(`Rotta d'Aurora — ${n(CH)} capitoli, ${n(SC)} scene, ${n(BA)} battaglie, ${n(EN)} nemici, ${n(LO)} voci di codex, ${n(CINE)} cinematiche, ${ENDINGS.size} finali. Cache: ${ver}`);
if (warnings.length) console.log(`\nAvvisi (${warnings.length}):\n  ` + warnings.join('\n  '));
if (errors.length) { console.log(`\nERRORI (${errors.length}):\n  ` + errors.join('\n  ')); process.exit(1); }
console.log('\nTutto a posto: nessun riferimento rotto.');
