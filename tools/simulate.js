// node tools/simulate.js [runs]  — random playthroughs of the whole story (battles always won)
const fs = require('fs'), path = require('path'), vm = require('vm');
const CH = {}, SC = {};
const G = { chapter: c => { CH[c.id] = c; Object.assign(SC, c.scenes); }, ending() { }, cine() { } };
const dir = path.join(__dirname, '..', 'story');
fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().forEach(f => vm.runInNewContext(fs.readFileSync(path.join(dir, f), 'utf8'), { G }));
const runs = +process.argv[2] || 2000;
const endings = {}, problems = {}; let words = 0;
const prob = m => problems[m] = (problems[m] || 0) + 1;
for (let r = 0; r < runs; r++) {
  const S = { flags: {}, aff: {}, party: ['mira'], lv: 1, done: {} };
  const zp = o => new Proxy(o, { get: (x, k) => (k in x ? x[k] : 0) });
  const cond = e => { if (e == null || e === '') return true; try { return !!new Function('f', 'a', 'has', 'lv', 'return (' + e + ')')(zp(S.flags), zp(S.aff), id => S.party.includes(id), S.lv); } catch (err) { prob('expr error: ' + e); return false; } };
  // bias: some runs are "good", some "dark", some random
  const style = r % 3;
  const pick = opts => {
    if (style === 2 || opts.length === 1) return opts[Math.floor(Math.random() * opts.length)];
    const score = o => { let s = 0; for (const v of Object.values(o.o.aff || {})) s += v; const d = (o.o.add || {}).dark || 0; return style === 0 ? s * 2 - d * 3 + (o.o.if ? 1 : 0) : d * 3 - s + (o.o.if ? 1 : 0); };
    const sorted = [...opts].sort((a, b) => score(b) - score(a));
    return Math.random() < .8 ? sorted[0] : opts[Math.floor(Math.random() * opts.length)];
  };
  let steps = 0, ch = 'c1', ended = null;
  function exec(list) {
    for (const s of list) {
      if (++steps > 200000) { prob('loop?'); return { stop: 1 }; }
      if (typeof s === 'string') { if (r === 0) words += s.split(/\s+/).length; continue; }
      if (s.set) Object.assign(S.flags, s.set);
      if (s.add) for (const [k, v] of Object.entries(s.add)) S.flags[k] = (S.flags[k] || 0) + v;
      if (s.aff) for (const [k, v] of Object.entries(s.aff)) S.aff[k] = (S.aff[k] || 0) + v;
      if (s.join && !S.party.includes(s.join)) S.party.push(s.join);
      if (s.leave) S.party = S.party.filter(x => x !== s.leave);
      if (s.battle) { S.lv++; if (s.lose && Math.random() < .03) return { go: s.lose }; }
      if (s.choice) {
        const vis = s.choice.map((o, i) => ({ o, i })).filter(x => cond(x.o.if));
        if (!vis.length) { prob('choice with no visible option'); continue; }
        const { o } = pick(vis);
        if (o.set) Object.assign(S.flags, o.set);
        if (o.add) for (const [k, v] of Object.entries(o.add)) S.flags[k] = (S.flags[k] || 0) + v;
        if (o.aff) for (const [k, v] of Object.entries(o.aff)) S.aff[k] = (S.aff[k] || 0) + v;
        if (o.then) { const x = exec(o.then); if (x) return x; }
        if (o.go) return { go: o.go };
      }
      if (s.if != null && !s.choice) { const br = cond(s.if) ? s.then : s.else; if (br) { const x = exec(br); if (x) return x; } }
      if (s.go) return { go: s.go }; if (s.map) return { map: 1 }; if (s.next) return { next: s.next }; if (s.ending) return { ending: s.ending };
    }
    return null;
  }
  function scene(id) { let cur = id, res; for (let k = 0; k < 50; k++) { if (!SC[cur]) { prob('missing scene ' + cur); return null; } res = exec(SC[cur]); if (res && res.go) { cur = res.go; continue; } return res; } prob('go chain too long'); return null; }
  outer: while (ch && !ended) {
    const c = CH[ch]; if (!c) { prob('missing chapter ' + ch); break; }
    let res = scene(c.start);
    if (res && res.next) { ch = res.next; continue; }
    if (res && res.ending) { ended = res.ending; break; }
    for (let visits = 0; visits < 80; visits++) {
      const nodes = c.map.nodes.filter(n => cond(n.req) && (n.type === 'main' || n.type === 'side' || n.type === 'lore' || n.type === 'camp') && !S.done[ch + n.id]);
      // visit side nodes first with 70% probability, main last
      const side = nodes.filter(n => n.type !== 'main'), main = nodes.filter(n => n.type === 'main');
      const n = (side.length && (Math.random() < .7 || !main.length)) ? side[Math.floor(Math.random() * side.length)] : main[0];
      if (!n) { prob(`${ch}: stuck on map (no unvisited node and no next)`); break outer; }
      res = scene(n.scene); S.done[ch + n.id] = 1;
      if (res && res.next) { ch = res.next; continue outer; }
      if (res && res.ending) { ended = res.ending; break outer; }
    }
    prob(ch + ': too many visits'); break;
  }
  endings[ended || 'NONE'] = (endings[ended || 'NONE'] || 0) + 1;
}
console.log('Parole totali (un percorso): ~' + words);
console.log('Finali raggiunti su ' + runs + ' partite:', endings);
console.log('Problemi:', Object.keys(problems).length ? problems : 'nessuno');
if (Object.keys(problems).length) process.exitCode = 1; // il controllo automatico su GitHub fallisce se una simulazione trova problemi
