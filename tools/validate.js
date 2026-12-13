// node tools/validate.js story/c2.js [story/c3.js ...]   (no args = all story files)
const fs = require('fs'), path = require('path'), vm = require('vm');
const BG = 'lutece_night lutece_roofs lutece_hangar skyship_deck skyship_cabin sky_open rustworks forge garden_ruins giant_hall night_market shadow_theatre cathedral crypt storm flagship silence_isles white_forest dreamscape akatsuki akatsuki_palace dojo hollow_descent hollow_throne dawn campfire black'.split(' ');
const MUS = 'title lutece rust garden market choir storm silence akatsuki throne battle boss camp dawn sad tension'.split(' ');
const CH = 'mira kai otto bram nuvola sable malachar vedova raiden revuoto elise grinza pip hanzo guard soldier monk merchant villager child elder voice'.split(' ');
const BASES = 'guard soldier monk merchant villager child elder noble samurai'.split(' ');
const MOODS = 'neutral happy sad angry surprised serious hurt'.split(' ');
const ROLES = 'brute fast caster tank boss'.split(' ');
const LOOKS = 'drone soldier beast wraith golem cultist samurai mech boss_crane boss_glass boss_admiral boss_shogun boss_king boss_hunger moth spark'.split(' ');
// aspetti propri del bestiario (js/bestiary.js): letti dal file, così un nome sbagliato si vede subito
const SKINS = (() => { const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'bestiary.js'), 'utf8'); const out = new Set([...src.matchAll(/BEST\.(\w+) =/g)].map(m => m[1])); const hm = src.match(/const HUMAN = \{([\s\S]*?)\n  \};/); if (hm) [...hm[1].matchAll(/^\s+(\w+): \{/gm)].forEach(m => out.add(m[1])); return out; })();
const SK = 'strike heavy multi sweep drain poison stun heal guard charge'.split(' ');
const ITEMS = 'tonico etere fenice bomba te'.split(' ');
const ALLIES = 'kai otto bram nuvola sable'.split(' ');
const SFX = 'thunder hit explosion door chime magic heal wind bell step alarm'.split(' ');
const FX = 'shake flash fadeout fadein redflash'.split(' ');
const KEYS = 'cine bg music sfx fx title sub choice if then else set add aff join leave item n money lore battle lose heal go map next ending wait'.split(' ');
const ENDINGS = 'alba_di_tutti prezzo_luce ronin_cartografa corona_ferro regina_notte tradimento notte_eterna'.split(' ');

const dir = path.join(__dirname, '..', 'story');
let files = process.argv.slice(2);
if (!files.length) files = fs.readdirSync(dir).filter(f => /\.js$/.test(f)).map(f => path.join(dir, f));
const chapters = [];
const CINE = {};
const G = { chapter: c => chapters.push(c), ending: () => {}, cine: (id, shots) => { CINE[id] = shots; } };
let errs = 0, warns = 0;
const err = m => { errs++; console.log('  ERRORE: ' + m); };
const warn = m => { warns++; console.log('  avviso: ' + m); };
for (const f of files) {
  try { vm.runInNewContext(fs.readFileSync(f, 'utf8'), { G, console }, { filename: f }); }
  catch (e) { console.log(f + ': errore di sintassi/esecuzione: ' + e.message); errs++; }
}
const allScenes = {};
chapters.forEach(c => Object.keys(c.scenes || {}).forEach(k => { if (allScenes[k]) err('scena duplicata ' + k); allScenes[k] = c.id; }));
for (const c of chapters) {
  console.log(`[${c.id}] ${c.title}`);
  const npcs = c.npcs || {}, en = c.enemies || {}, bt = c.battles || {}, lore = c.lore || {};
  for (const [k, n] of Object.entries(npcs)) if (!BASES.includes(n.base)) err(`npc ${k} base ${n.base}`);
  for (const [k, e] of Object.entries(en)) {
    if (!ROLES.includes(e.role)) err(`nemico ${k} role ${e.role}`);
    if (!LOOKS.includes(e.look) && !(e.look[0] === '@' && chapters.some(cc => cc.npcs && cc.npcs[e.look.slice(1)]))) err(`nemico ${k} look ${e.look}`);
    if (e.skin && !SKINS.has(e.skin)) err(`nemico ${k} skin ${e.skin}`);
    (e.skills || []).forEach(s => SK.includes(s) || err(`nemico ${k} skill ${s}`));
    if (e.phase2) { const p = e.phase2; if (p.look && !LOOKS.includes(p.look)) err(`nemico ${k} phase2 look ${p.look}`); (p.skills || []).forEach(s => SK.includes(s) || err(`nemico ${k} phase2 skill ${s}`)); if (!(p.hp > 0 && p.hp <= 1)) err(`nemico ${k} phase2 hp ${p.hp}`); }
    if (!e.lv) err(`nemico ${k} senza lv`);
  }
  for (const [k, b] of Object.entries(bt)) {
    (b.enemies || []).forEach(e => en[e] || chapters.some(cc => cc.enemies && cc.enemies[e]) || err(`battaglia ${k}: nemico ${e} non definito`));
    if (b.bg && !BG.includes(b.bg)) err(`battaglia ${k} bg ${b.bg}`);
  }
  if (!allScenes[c.start]) err('start inesistente ' + c.start);
  if (c.music && !MUS.includes(c.music)) err('music ' + c.music);
  if (!BG.includes(c.map?.bg)) err('map.bg ' + c.map?.bg);
  const nodeIds = new Set();
  for (const n of c.map?.nodes || []) {
    nodeIds.add(n.id);
    if (n.scene && !allScenes[n.scene]) err(`nodo ${n.id}: scena ${n.scene} inesistente`);
    if (n.battle && !bt[n.battle]) err(`nodo ${n.id}: battaglia ${n.battle}`);
    if (n.stock) n.stock.forEach(i => ITEMS.includes(i) || err('stock ' + i));
    if (n.req) try { new Function('f', 'a', 'has', 'lv', 'return (' + n.req + ')'); } catch (e) { err(`req nodo ${n.id}: ${n.req}`); }
  }
  for (const l of c.map?.links || []) l.forEach(id => nodeIds.has(id) || err('link a nodo inesistente ' + id));
  let words = 0, hasNext = false;
  const walk = (steps, where) => {
    if (!Array.isArray(steps)) return err(where + ': non è un array');
    for (const s of steps) {
      if (typeof s === 'string') {
        words += s.split(/\s+/).length;
        const m = s.match(/^@(\w+)(?::(\w+))?/);
        if (s.startsWith('@')) {
          if (!m) err(where + ': battuta malformata ' + s.slice(0, 40));
          else {
            if (!CH.includes(m[1]) && !npcs[m[1]] && !chapters.some(cc => cc.npcs && cc.npcs[m[1]])) err(`${where}: personaggio @${m[1]}`);
            if (m[2] && !MOODS.includes(m[2])) err(`${where}: mood ${m[2]}`);
          }
        }
        if (s.length > 320) warn(`${where}: battuta lunga (${s.length})`);
        continue;
      }
      if (!s || typeof s !== 'object') { err(where + ': passo non valido'); continue; }
      Object.keys(s).forEach(k => KEYS.includes(k) || err(`${where}: chiave sconosciuta "${k}"`));
      if (s.bg && !BG.includes(s.bg)) err(`${where}: bg ${s.bg}`);
      if ('music' in s && s.music !== null && !MUS.includes(s.music)) err(`${where}: music ${s.music}`);
      if (s.sfx && !SFX.includes(s.sfx)) err(`${where}: sfx ${s.sfx}`);
      if (s.fx && !FX.includes(s.fx)) err(`${where}: fx ${s.fx}`);
      if (s.cine && !CINE[s.cine]) err(`${where}: cine ${s.cine} inesistente`);
      if (s.go && !allScenes[s.go]) err(`${where}: go ${s.go} inesistente`);
      if (s.lose && !allScenes[s.lose]) err(`${where}: lose ${s.lose}`);
      if (s.battle && !bt[s.battle] && !chapters.some(cc => cc.battles && cc.battles[s.battle])) err(`${where}: battaglia ${s.battle}`);
      if (s.lore && !lore[s.lore]) err(`${where}: lore ${s.lore}`);
      if (s.item && !ITEMS.includes(s.item)) err(`${where}: item ${s.item}`);
      if (s.join && !ALLIES.includes(s.join)) err(`${where}: join ${s.join}`);
      if (s.leave && !ALLIES.includes(s.leave)) err(`${where}: leave ${s.leave}`);
      if (s.aff) Object.keys(s.aff).forEach(k => ALLIES.includes(k) || err(`${where}: aff ${k}`));
      if (s.next) hasNext = true;
      if (s.ending && !ENDINGS.includes(s.ending)) err(`${where}: ending ${s.ending}`);
      if (s.if) try { new Function('f', 'a', 'has', 'lv', 'return (' + s.if + ')'); } catch (e) { err(`${where}: if ${s.if}`); }
      if (s.choice) s.choice.forEach((o, i) => {
        if (!o.t) err(where + ': opzione senza t');
        if (o.go && !allScenes[o.go]) err(`${where}: go ${o.go}`);
        if (o.if) try { new Function('f', 'a', 'has', 'lv', 'return (' + o.if + ')'); } catch (e) { err(`${where}: if ${o.if}`); }
        if (o.aff) Object.keys(o.aff).forEach(k => ALLIES.includes(k) || err(`${where}: aff ${k}`));
        if (o.then) walk(o.then, where + '>opt' + i);
      });
      if (s.then && !s.choice) walk(s.then, where);
      if (s.else) walk(s.else, where);
    }
  };
  for (const [k, steps] of Object.entries(c.scenes || {})) walk(steps, k);
  if (!hasNext && c.num < 9) warn('nessun {next:...} nel capitolo');
  console.log(`  scene: ${Object.keys(c.scenes || {}).length}, nodi: ${(c.map?.nodes || []).length}, parole: ~${words}`);
}
for (const [id, shots] of Object.entries(CINE)) shots.forEach((s, i) => { if (s.bg && !BG.includes(s.bg)) err(`cine ${id}[${i}] bg ${s.bg}`); if (s.music && !MUS.includes(s.music)) err(`cine ${id}[${i}] music ${s.music}`); (s.actors || []).forEach(a => a.k === 'enemy' && !LOOKS.includes(a.look) && err(`cine ${id} look ${a.look}`)); });
console.log(`Cinematiche: ${Object.keys(CINE).length}`);
console.log(`\n${errs} errori, ${warns} avvisi`);
process.exit(errs ? 1 : 0);
