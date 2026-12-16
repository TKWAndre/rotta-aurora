// ROTTA D'AURORA — engine
'use strict';
const G = (() => {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clone = o => JSON.parse(JSON.stringify(o));
  const rnd = (a, b) => a + Math.random() * (b - a);
  // motion: preferenza di sistema "riduci movimento" e curve di easing
  const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const EZ = { inQ: k => k * k, outC: k => 1 - Math.pow(1 - k, 3), inOutC: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, outBack: (k, c = 1.6) => 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2), smooth: k => k * k * (3 - 2 * k) };
  // affondo d'attacco: caricamento, scatto, colpo al picco (200 ms), tenuta, ritorno
  const LUNGE_HIT = .2;
  function lungeOff(t, dist) { if (t < 0) return 0; if (t < .09) return -6 * EZ.inQ(t / .09); if (t < .2) return -6 + (dist + 6) * EZ.outBack((t - .09) / .11); if (t < .27) return dist; if (t < .49) return dist * (1 - EZ.inOutC((t - .27) / .22)); return 0; }

  // ---------- data registries ----------
  const CH = {}, SCENES = {}, ENEMIES = {}, BATTLES = {}, LORE = {}, NPCS = {};
  const ORDER = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];
  function chapter(c) {
    CH[c.id] = c; Object.assign(SCENES, c.scenes || {}); Object.assign(ENEMIES, c.enemies || {});
    Object.assign(BATTLES, c.battles || {}); Object.assign(NPCS, c.npcs || {});
    for (const [k, v] of Object.entries(c.lore || {})) LORE[k] = Object.assign({ ch: c.num }, v);
  }
  const NAMES = { mira: 'Mira', kai: 'Kai', otto: 'Otto', bram: 'Bram', nuvola: 'Nuvola', sable: 'Sable', malachar: 'Ammiraglio Malachar', vedova: 'La Vedova di Vetro', raiden: 'Shōgun Raiden', revuoto: 'Il Re Vuoto', elise: 'Nonna Élise', grinza: 'Capitano Grinza', pip: 'Pip', hanzo: 'Hanzō', guard: 'Guardia', soldier: "Soldato dell'Armata", monk: 'Corista', merchant: 'Mercante', villager: 'Abitante', child: 'Bambino', elder: 'Anziano', voice: 'Voce' };
  const ENDINGS = {
    alba_di_tutti: "L'Alba di Tutti", prezzo_luce: 'Il Prezzo della Luce', ronin_cartografa: 'Il Rōnin e la Cartografa',
    corona_ferro: 'Corona di Ferro', regina_notte: 'La Regina della Notte', tradimento: "Il Furto dell'Alba", notte_eterna: 'La Notte Eterna'
  };
  const END_HINT = { // indizi per i finali non ancora scoperti: dicono la direzione, non la ricetta
    alba_di_tutti: 'Nessuno lasciato indietro: compagni vicini, mani pulite, nessun patto con il nemico.',
    prezzo_luce: 'Alla fine, lasciar andare chi ami perché il sole torni per tutti.',
    ronin_cartografa: 'Un legame più forte di ogni altro con chi porta la spada: nei Legami, accanto al suo nome, comparirà ✦ profondo.',
    corona_ferro: "Un patto con l'Ammiraglio, mantenuto fino in fondo.",
    regina_notte: "Lasciare che l'oscurità cresca, e prendere l'Aurora per sé.",
    tradimento: 'Una ladra che tradisce, e che nessuno riporta indietro.',
    notte_eterna: "Rifiutare l'ultimo prezzo, o fuggire davanti al Re Vuoto."
  };
  const endList = cur => '<div class="endgrid">' + Object.entries(ENDINGS).map(([k, v]) => P.endings[k] ? `<div class="card${k === cur ? ' new' : ''}">✦ <b>${v}</b></div>` : `<div class="card lock"><span class="q">✧ ???</span><small>${END_HINT[k] || ''}</small></div>`).join('') + '</div>';
  const ITEMS = {
    tonico: { name: 'Tonico', desc: 'Cura il 50% della salute di un alleato.', price: 30, t: 'ally' },
    etere: { name: 'Etere', desc: "Ripristina il 50% dell'Etere di un alleato.", price: 50, t: 'ally' },
    fenice: { name: 'Piuma di Fenice', desc: 'Rianima un alleato al 50%.', price: 120, t: 'ko' },
    bomba: { name: 'Bomba a Mano', desc: 'Danni a tutti i nemici.', price: 70, t: 'enemies' },
    te: { name: 'Tè di Akatsuki', desc: 'Cura il 35% a tutto il gruppo e rimuove gli stati.', price: 100, t: 'party' },
  };
  const ALLY = {
    mira: { b: [62, 30, 9, 6, 12, 10], g: [12, 4, 2.2, 1.6, 2.8, 1.2] },
    kai: { b: [72, 20, 13, 7, 5, 13], g: [14, 3, 3, 1.8, 1, 1.5] },
    otto: { b: [66, 26, 10, 8, 10, 9], g: [13, 3.5, 2.4, 2, 2.4, 1] },
    bram: { b: [110, 16, 11, 12, 6, 5], g: [22, 2, 2.5, 2.8, 1.2, .6] },
    nuvola: { b: [52, 40, 6, 5, 15, 11], g: [10, 5, 1.2, 1.3, 3.3, 1.3] },
    sable: { b: [60, 22, 12, 6, 6, 16], g: [12, 3, 2.7, 1.5, 1.2, 1.8] },
  };
  // skills: t = enemy|enemies|ally|allies|self|ko ; lv = unlock level
  const SKILLS = {
    mira: [
      { id: 'lampo', n: 'Lampo di Lanterna', mp: 6, t: 'enemy', lv: 1, d: 'Luce magica, può accecare.', fx: { mag: 1.4, blind: .4 } },
      { id: 'cura', n: "Cura d'Etere", mp: 7, t: 'ally', lv: 1, d: 'Cura un alleato.', fx: { heal: 2.4 } },
      { id: 'mappa', n: 'Mappa Stellare', mp: 10, t: 'allies', lv: 5, d: 'Attacco +30% al gruppo (3 turni).', fx: { buff: 'atk' } },
      { id: 'alba', n: 'Alba Interiore', mp: 18, t: 'enemies', lv: 12, d: 'Luce su tutti i nemici.', fx: { mag: 1.6 } },
    ],
    kai: [
      { id: 'iai', n: 'Fendente Iai', mp: 5, t: 'enemy', lv: 1, d: 'Colpo rapido, critico 45%.', fx: { atk: 1.6, crit: .45 } },
      { id: 'danza', n: 'Danza delle Lame', mp: 9, t: 'rand3', lv: 5, d: '3 colpi su nemici casuali.', fx: { atk: .85 } },
      { id: 'vento', n: 'Postura del Vento', mp: 6, t: 'self', lv: 8, d: 'Contrattacca e schiva (2 turni).', fx: { counter: 1 } },
      { id: 'taglio', n: "Taglio dell'Alba", mp: 16, t: 'enemy', lv: 14, d: 'Colpo devastante.', fx: { atk: 3.1 } },
    ],
    otto: [
      { id: 'chiave', n: 'Chiave Esplosiva', mp: 6, t: 'enemies', lv: 1, d: 'Esplosione su tutti i nemici.', fx: { atk: .8 } },
      { id: 'ripara', n: 'Riparazione Rapida', mp: 6, t: 'ally', lv: 1, d: 'Cura un alleato.', fx: { heal: 2 } },
      { id: 'torretta', n: 'Torretta Brasse', mp: 10, t: 'self', lv: 6, d: 'Spara ogni turno (3 turni).', fx: { turret: 1 } },
      { id: 'cannone', n: 'Cannone Brasse', mp: 16, t: 'enemy', lv: 13, d: 'Colpo di cannone enorme.', fx: { mag: 3 } },
    ],
    bram: [
      { id: 'scudo', n: 'Scudo di Pietra', mp: 4, t: 'ally', lv: 1, d: 'Protegge un alleato (2 turni).', fx: { protect: 1 } },
      { id: 'pugno', n: 'Pugno Antico', mp: 5, t: 'enemy', lv: 1, d: 'Può stordire.', fx: { atk: 1.5, stun: .3 } },
      { id: 'ricordo', n: "Ricordo dell'Alba", mp: 12, t: 'allies', lv: 7, d: 'Cura tutto il gruppo.', fx: { heal: 1.4 } },
      { id: 'sentinella', n: 'Sentinella', mp: 10, t: 'allies', lv: 12, d: 'Difesa +50% al gruppo (3 turni).', fx: { buff: 'def' } },
    ],
    nuvola: [
      { id: 'pioggia', n: 'Pioggia di Stelle', mp: 8, t: 'enemies', lv: 1, d: 'Stelle su tutti i nemici.', fx: { mag: 1 } },
      { id: 'bruma', n: 'Bruma', mp: 6, t: 'allies', lv: 1, d: 'Il gruppo schiva (2 turni).', fx: { buff: 'evade' } },
      { id: 'canto', n: 'Canto della Nube', mp: 14, t: 'ko', lv: 6, d: 'Rianima un alleato.', fx: { revive: .5 } },
      { id: 'frammento', n: "Frammento d'Aurora", mp: 20, t: 'enemy', lv: 12, d: 'Luce pura.', fx: { mag: 3.3 } },
    ],
    sable: [
      { id: 'veleno', n: 'Pugnale Avvelenato', mp: 5, t: 'enemy', lv: 1, d: 'Danno + veleno.', fx: { atk: 1.1, poison: 1 } },
      { id: 'furto', n: 'Furto', mp: 3, t: 'enemy', lv: 1, d: 'Ruba Lumen o oggetti.', fx: { atk: .7, steal: 1 } },
      { id: 'ombra', n: 'Ombra', mp: 6, t: 'self', lv: 5, d: 'Schiva; prossimo colpo critico.', fx: { shadow: 1 } },
      { id: 'esecuzione', n: 'Esecuzione', mp: 14, t: 'enemy', lv: 12, d: 'x2, x4 se il nemico è sotto il 30%.', fx: { atk: 2, exec: 1 } },
    ],
  };
  const ROLE = { brute: { hp: 1.15, atk: 1.1 }, fast: { hp: .8, spd: 1.5, atk: .92 }, caster: { hp: .85, mag: 1.25, def: .8 }, tank: { hp: 1.5, def: 1.5, atk: .85 }, boss: { hp: 1, atk: 1.15, def: 1.2, spd: 1.1, mag: 1.15 } };

  // ---------- persistent state ----------
  const LS = { get(k, d) { try { const v = localStorage.getItem('ra_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('ra_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
  const P = { read: LS.get('read', {}), endings: LS.get('endings', {}), set: Object.assign({ speed: 28, music: .55, sfx: .8, auto: 1 }, LS.get('settings', {})) };
  const saveP = () => { LS.set('read', P.read); LS.set('endings', P.endings); LS.set('settings', P.set); };
  let S = null;
  // i prezzi crescono con i capitoli (circa +30% a capitolo), come le ricompense in Lumen delle battaglie
  const priceOf = k => Math.round(ITEMS[k].price * (1 + .3 * (((CH[S && S.ch] || {}).num || 1) - 1)) / 5) * 5;
  function fresh() { return { ch: 'c1', flags: {}, aff: {}, party: ['mira'], active: ['mira'], met: { mira: 1 }, lv: 1, xp: 0, hp: {}, mp: {}, items: { tonico: 3, etere: 1 }, money: 60, done: {}, lore: {}, scene: null, node: null, bg: 'black', time: 0, diff: 'normal', ng: 0, snap: null }; }

  // ---------- expression eval ----------
  const zp = obj => new Proxy(obj, { get: (o, k) => (k in o ? o[k] : 0) });
  function cond(expr) {
    if (expr == null || expr === '') return true;
    try { return !!new Function('f', 'a', 'has', 'lv', 'return (' + expr + ')')(zp(S.flags), zp(S.aff), id => S.party.includes(id), S.lv); }
    catch (e) { console.warn('expr', expr, e); return false; }
  }

  // ---------- canvas & render loop ----------
  const cv = $('cv'), ctx = cv.getContext('2d');
  let W = 390, H = 844, DPR = 1;
  const R = { bg: null, bgPrev: null, bgFade: 0, portrait: null, pAlpha: 0, mode: 'title', shake: 0, flash: 0, flashCol: '#fff', fade: 0, fadeTarget: 0, enemies: [], pops: [], parts: [], map: null, t: 0, freeze: 0, pxN: 0, pOld: null };
  // nitidezza: a 3x il canvas coincide con i pixel dello schermo (blocchi netti); se il telefono fatica si torna a 2x e lo si ricorda
  let dprCap = +(localStorage.getItem('ra_dprcap') || 3), slowF = [], slowW = 0, dprMode = '', dprSkip = 0;
  function watchDpr(dt) {
    if (DPR <= 2 || document.hidden) return;
    if (R.mode !== dprMode) { dprMode = R.mode; dprSkip = 120; slowF.length = 0; } // dopo un cambio di modalità (caricamenti) si aspetta ~2 s
    if (dprSkip > 0) { dprSkip--; return; }
    if (dt <= 0 || dt > .3) return; // pausa o app in background: non conta
    slowF.push(dt); if (slowF.length < 120) return;
    const med = slowF.sort((a, b) => a - b)[60]; slowF.length = 0;
    // mediana oltre ~27 fps per due finestre di fila: si torna a 2x (30 fps del risparmio energetico non bastano a farlo scattare)
    if (med > 1 / 27) { if (++slowW >= 2) { dprCap = 2; try { localStorage.setItem('ra_dprcap', '2'); } catch (e) { } resize(true); } } else slowW = 0;
  }
  function resize(dprOnly) {
    DPR = Math.min(dprCap, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (R.bg) R.bg = ART.prepare(R.bg.id, W, H, DPR);
    if (!dprOnly) R.bgPrev = null;
    if (R.mode === 'map' && S && !dprOnly) { ROOMS.build(CH[S.ch], W, H); ROOMS.placeAt(S.mapAt); renderMapNodes(); } // cambio di sola nitidezza: la mappa resta com'è
    if (B) { layoutEnemies(); B.enemies.forEach((e, i) => { const d = $('eb' + i); if (d) { d.style.left = e.x + 'px'; d.style.top = barTop(e) + 'px'; d.style.width = ebW(); } }); }
  }
  function setBg(id) {
    if (R.bg && R.bg.id === id) return;
    R.bgPrev = R.bg; R.bgFade = 1; R.bg = ART.prepare(id, W, H, DPR); if (S) S.bg = id;
  }
  // retro pass: downsample the painted frame, posterize with ordered dithering, upscale with hard pixels
  const PXC = document.createElement('canvas'), PXG = PXC.getContext('2d', { willReadFrequently: true });
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - .5));
  function quantize(g, w, h, cine) { // riduzione colori con retinatura Bayer, come il passaggio retrò
    const d = g.getImageData(0, 0, w, h), a = d.data, st = 255 / (cine === 'tex' ? 22 : cine ? 28 : 16), f = cine === 'tex' ? .55 : cine ? .15 : .25; // 'tex': retinatura impressa nell'illustrazione, si muove con lei
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const b = BAYER[(y & 3) * 4 + (x & 3)] * st * f; a[i] = Math.round((a[i] + b) / st) * st; a[i + 1] = Math.round((a[i + 1] + b) / st) * st; a[i + 2] = Math.round((a[i + 2] + b) / st) * st; }
    g.putImageData(d, 0, 0);
  }
  const pxK = () => Math.max(3, Math.round(Math.min(W, H) / 130));
  function pixelate(reuse) {
    const k = Math.max(3, Math.round(Math.min(W, H) / 130)), pw = Math.ceil(W / k), ph = Math.ceil(H / k);
    if (reuse && PXC.width === pw && PXC.height === ph) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(PXC, 0, 0, pw * k * DPR, ph * k * DPR); ctx.restore(); return; }
    if (PXC.width !== pw || PXC.height !== ph) { PXC.width = pw; PXC.height = ph; }
    PXG.imageSmoothingEnabled = true; PXG.drawImage(cv, 0, 0, cv.width, cv.height, 0, 0, pw, ph);
    quantize(PXG, pw, ph, R.mode === 'cine');
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(PXC, 0, 0, pw * k * DPR, ph * k * DPR); ctx.restore();
  }
  let last = performance.now();
  function frame(now) {
    const raw = (now - last) / 1000; let dt = Math.min(.05, raw); last = now;
    if (R.freeze > 0) { R.freeze -= dt; dt = 0; } // hit-stop
    R.t += dt; if (S && R.mode !== 'title') S.time += dt;
    if (R.mode === 'map' || R.mode === 'scene' || R.mode === 'battle') watchDpr(raw);
    ctx.save();
    if (R.shake > 0) { const A = RM ? 0 : 18 * Math.pow(R.shake, 1.5); ctx.translate(Math.round(A * Math.sin(R.t * 55)), Math.round(A * Math.sin(R.t * 47 + 1))); R.shake *= Math.exp(-dt * 7); if (R.shake < .02) R.shake = 0; }
    if (R.bg) ART.drawBg(ctx, R.bg, R.t, dt);
    else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
    if (R.bgPrev && R.bgFade > 0) { ctx.globalAlpha = EZ.smooth(Math.min(1, R.bgFade)); ART.drawBg(ctx, R.bgPrev, R.t, 0); ctx.globalAlpha = 1; R.bgFade -= dt * 1.6; if (R.bgFade <= 0) R.bgPrev = null; }
    if (R.mode === 'map' && R.map) drawMap(dt);
    if (R.mode === 'world') WORLD.drawWorldMap(ctx, R.t, W, H);
    if (R.mode === 'cine') drawCine(dt);
    if (R.mode === 'battle') drawBattle(dt);
    // portrait
    if (R.mode === 'scene') {
      const p = R.portrait; const target = p ? 1 : 0;
      // cambio di chi parla: il vecchio ritratto esce scivolando, il nuovo entra salendo
      if (p && R.pShown && p.id !== R.pShown.id && R.pAlpha > .05) { R.pOld = { id: R.pShown.id, mood: R.pShown.mood, a: R.pAlpha }; R.pAlpha = 0; R.pShown = p; }
      R.pAlpha += (target - R.pAlpha) * Math.min(1, dt * 9);
      const land = W > H, sc = land ? H * .98 / 380 : Math.min(W / 300 * .95, H * .62 / 380), px0 = land ? Math.max(W * .18, sc * 150 + 10) : W / 2, py0 = land ? H + 30 : H - 150;
      if (R.pOld) { R.pOld.a -= dt * 7; if (R.pOld.a <= 0) R.pOld = null; else ART.drawPortrait(ctx, R.pOld.id, R.pOld.mood, px0 - (1 - R.pOld.a) * 12, py0, sc, R.t, R.pOld.a, NPCS[R.pOld.id]); }
      if (R.pShown && R.pAlpha > .01) { const k = EZ.outC(Math.min(1, R.pAlpha)); ART.drawPortrait(ctx, R.pShown.id, R.pShown.mood, px0, py0 + (1 - k) * 16, sc, R.t, R.pAlpha, NPCS[R.pShown.id]); }
      if (p) R.pShown = p;
    }
    const cr = R.mode === 'cine' ? 'pixelated' : ''; if (cv.style.imageRendering !== cr) cv.style.imageRendering = cr; // su iPhone a 3x l'ingrandimento del canvas resta netto in cinematica
    if (!(R.mode === 'cine' && R.cineTex) && R.mode !== 'map' && R.mode !== 'battle') pixelate(false); // passaggio retrò a ogni fotogramma (le illustrazioni delle cinematiche sono già pixelate)
    if (R.mode === 'world' && WORLD.drawWorldLabels) WORLD.drawWorldLabels(ctx, W, H);
    // popups
    for (let i = R.pops.length - 1; i >= 0; i--) {
      const p = R.pops[i]; p.t += dt; const life = p.big ? 1.1 : .9; if (p.t >= life) { R.pops.splice(i, 1); continue; }
      const a = p.t > life - .3 ? (life - p.t) / .3 : 1, s = p.t < .12 ? 1.6 - .6 * EZ.outBack(p.t / .12) : 1, y = p.y - 28 * EZ.outC(Math.min(1, p.t / .5));
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, y); ctx.scale(s, s); ctx.font = `bold ${p.big ? 30 : 22}px "Iowan Old Style",Palatino,Georgia,serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(p.txt, 0, 0); ctx.fillStyle = p.col; ctx.fillText(p.txt, 0, 0); ctx.restore();
    }
    ctx.restore();
    if (R.flash > 0) { ctx.fillStyle = R.flashCol; ctx.globalAlpha = Math.min(R.flash, RM ? .25 : .7); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; R.flash *= Math.exp(-dt * 6); if (R.flash < .01) R.flash = 0; }
    R.fade += (R.fadeTarget - R.fade) * Math.min(1, dt * 4);
    if (R.fade > .005) { ctx.fillStyle = `rgba(0,0,0,${R.fade})`; ctx.fillRect(0, 0, W, H); }
    requestAnimationFrame(frame);
  }
  const pop = (x, y, txt, col = '#fff', big) => R.pops.push({ x, y, txt: String(txt), col, t: 0, big });

  // ---------- UI helpers ----------
  const show = (id, on = true) => $(id).classList.toggle('hidden', !on);
  function toast(html) { const t = el('div', 'toast', html); $('toasts').appendChild(t); setTimeout(() => t.remove(), 2700); }
  function overlay(html, swap) {
    const o = $('ovl'), cur = o.firstElementChild;
    // cambio scheda nel menu: stesso pannello, niente nuovo fade dello sfondo (evita il lampo della mappa)
    if (swap && cur && o.children.length === 1 && cur.classList.contains('ov') && !cur.classList.contains('closing')) { cur.innerHTML = html; cur.classList.add('swap'); cur.scrollTop = 0; return cur; }
    o.innerHTML = ''; if (html == null) return null; const d = el('div', 'ov', html); o.appendChild(d); return d;
  }
  function closeOverlay() {
    const o = $('ovl'), kids = [...o.children];
    if (RM || !kids.length || !kids[0].animate) { o.innerHTML = ''; return; }
    kids.forEach(v => { v.classList.add('closing'); v.style.pointerEvents = 'none'; v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).onfinish = () => v.remove(); });
  }
  function ask(text) { return new Promise(res => { const box = el('div', 'ov', `<div style="margin-top:30vh"><div class="card" style="text-align:center;font-size:17px">${text}</div><button class="btn" id="askY">Sì</button><button class="btn small" id="askN">No</button></div>`); box.style.zIndex = 50; $('ovl').appendChild(box); box.querySelector('#askY').onclick = () => { box.remove(); res(true); }; box.querySelector('#askN').onclick = () => { box.remove(); res(false); }; }); }
  function setTop() { if (R.mode !== 'map') { document.body.classList.remove('bigmap'); if (ROOMS.level) ROOMS.level.big = false; } const on = (R.mode === 'map' || R.mode === 'scene') && !R.intro; show('menuBtn', on); }

  // ---------- party stats ----------
  function stats(id, lv = S.lv) { const a = ALLY[id]; const k = ['hp', 'mp', 'atk', 'def', 'mag', 'spd']; const o = {}; k.forEach((n, i) => o[n] = Math.round(a.b[i] + a.g[i] * (lv - 1))); return o; }
  function fullHeal(id) { const s = stats(id); S.hp[id] = s.hp; S.mp[id] = s.mp; }
  function healAll() { S.party.forEach(fullHeal); }
  const xpNeed = lv => 25 * lv + 5 * lv * lv;
  function gainXp(n) {
    S.xp += n; let up = false;
    while (S.xp >= xpNeed(S.lv) && S.lv < 40) {
      S.xp -= xpNeed(S.lv); const before = {}; S.party.forEach(id => before[id] = stats(id)); S.lv++; up = true;
      S.party.forEach(id => { const s = stats(id); S.hp[id] = Math.min(s.hp, (S.hp[id] ?? s.hp) + (s.hp - before[id].hp)); S.mp[id] = Math.min(s.mp, (S.mp[id] ?? s.mp) + (s.mp - before[id].mp)); });
      S.party.forEach(id => SKILLS[id].forEach(sk => { if (sk.lv === S.lv) toast(`✦ ${NAMES[id]} impara <b>${sk.n}</b>`); }));
    }
    return up;
  }

  // ---------- save / load ----------
  function snapshot() { return clone(S.snap || S); }
  function autosave() { if (!S || S.ended) return; if (ROOMS.level && ROOMS.level.ch === CH[S.ch]) { const sr = { ch: S.ch, k: [...ROOMS.level.seen] }; S.seenRooms = sr; if (S.snap) S.snap.seenRooms = sr; } const data = S.scene ? clone(S.snap) : clone(S); data.savedAt = Date.now(); LS.set('save_auto', data); saveP(); }
  function saveSlot(n) { const data = S.scene ? clone(S.snap) : clone(S); data.savedAt = Date.now(); if (LS.set('save_' + n, data)) toast('Partita salvata'); else toast('<span style="color:#ff9a8a">Salvataggio non riuscito: memoria piena o navigazione privata</span>'); }
  function describeSave(d) { if (!d) return '<i>vuoto</i>'; const c = CH[d.ch]; const dt = new Date(d.savedAt || 0); const h = Math.floor(d.time / 3600), m = Math.floor(d.time / 60) % 60; return `<b>Cap. ${c ? c.num : '?'} — ${c ? c.title : ''}</b><br><small>Liv. ${d.lv} · ${h}h ${m}m · ${dt.toLocaleDateString('it-IT')} ${dt.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</small>`; }
  function contLine(d) { const c = CH[d.ch], h = Math.floor((d.time || 0) / 3600), m = Math.floor((d.time || 0) / 60) % 60; return `Cap. ${c ? c.num : '?'} · Liv.&nbsp;${d.lv} · ${h}h&nbsp;${m}m`; }
  async function loadState(d) {
    runId++; B = null; cv.onclick = null; $('bt').innerHTML = '';
    S = Object.assign(fresh(), clone(d)); if (!CH[S.ch]) { S.ch = 'c1'; S.scene = null; } if (S.scene && !SCENES[S.scene]) S.scene = null; // salvataggi vecchi o incompleti
    if (!S.scene && CH[S.ch].start && S.introOf !== S.ch && !Object.keys(S.done || {}).some(k => k.startsWith(S.ch + ':'))) S.scene = CH[S.ch].start; // autosalvataggio fatto durante l'intro
    if (S.scene && CH[S.ch].music) AUDIO.play(CH[S.ch].music);
    closeOverlay(); if (S.bg) setBg(S.bg); mapStale = true;
    if (S.scene) runScene(S.scene, S.node); else openMap();
  }

  // ---------- dialogue ----------
  let tapResolve = null, typing = false, typeDone = null, autoOn = false, skipOn = false, typeTimer = null;
  function cancelDialog() { clearTimeout(typeTimer); typing = false; typeDone = null; tapResolve = null; show('tb', false); $('ch').innerHTML = ''; R.portrait = null; }
  const LOG = [];
  function onTap() { if (typing) { typeDone && typeDone(); return; } if (tapResolve) { const r = tapResolve; tapResolve = null; AUDIO.sfx('tick'); r(); } }
  $('tb').addEventListener('click', e => { if (e.target.closest('#tbb')) return; onTap(); });
  $('bAuto').onclick = e => { e.stopPropagation(); autoOn = !autoOn; skipOn = false; updTB(); if (autoOn && tapResolve && !typing) onTap(); };
  $('bSkip').onclick = e => { e.stopPropagation(); skipOn = !skipOn; autoOn = false; updTB(); if (skipOn && tapResolve && !typing) onTap(); };
  $('bLog').onclick = e => { e.stopPropagation(); const o = overlay(`<h1>Registro</h1>${LOG.slice(-60).map(l => `<div class="card">${l.n ? `<b>${l.n}</b><br>` : ''}${l.t}</div>`).join('')}<button class="btn" id="lgx">Chiudi</button>`); o.scrollTop = 1e9; $('lgx').onclick = closeOverlay; };
  function updTB() { $('bAuto').classList.toggle('on', autoOn); $('bSkip').classList.toggle('on', skipOn); }
  const PARSE = /^@(\w+)(?::(\w+))?(?:\[([^\]]*)\])?\s+([\s\S]*)$/;
  async function say(raw, key) {
    let who = null, mood = 'neutral', nm = null, text = raw;
    const m = raw.match(PARSE); if (m) { who = m[1]; mood = m[2] || 'neutral'; nm = m[3] ?? (NPCS[who] ? NPCS[who].name : NAMES[who] || who); text = m[4]; }
    const wasRead = !!P.read[key]; P.read[key] = 1;
    if (skipOn && !wasRead) { skipOn = false; updTB(); }
    show('tb'); const nmEl = $('nm'), tx = $('tx');
    if (who) { nmEl.textContent = nm; nmEl.style.color = (ART.LOOK[who] || ART.LOOK[NPCS[who]?.base] || {}).rim || '#fff'; if (NPCS[who]?.color) nmEl.style.color = NPCS[who].color; show('nm'); } else show('nm', false);
    tx.classList.toggle('narr', !who);
    R.portrait = who && who !== 'voice' ? { id: who, mood } : null; $('tb').classList.toggle('solo', !R.portrait);
    if (!R.portrait) R.pShown = R.pShown; // fade out
    LOG.push({ n: who ? nm : '', t: text }); if (LOG.length > 200) LOG.shift();
    $('adv').style.visibility = 'hidden';
    // typewriter
    if (skipOn) { tx.textContent = text; }
    else {
      typing = true; tx.textContent = '';
      await new Promise(res => {
        let i = 0; const sp = P.set.speed; let tm;
        typeDone = () => { clearTimeout(tm); tx.textContent = text; res(); };
        // il resto del testo è già impaginato ma invisibile: le parole non saltano di riga mentre compaiono
        const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        const stepT = () => {
          if (i >= text.length) return res(); const n = sp >= 60 ? 3 : 1; i = Math.min(text.length, i + n);
          tx.innerHTML = esc(text.slice(0, i)) + '<span class="ghost">' + esc(text.slice(i)) + '</span>'; if (who && i % 3 === 0) AUDIO.blip(who);
          const c = text[i - 1], nx = text[i], brk = i < text.length && (nx === ' ' || nx === '\n'), u = 1000 / sp;
          const pause = !brk ? 0 : c === '…' || (c === '.' && text[i - 2] === '.') ? u * 9 : /[.!?]/.test(c) ? u * 6 : /[,;:]/.test(c) ? u * 2.5 : 0;
          typeTimer = tm = setTimeout(stepT, sp >= 60 ? 8 : u + pause);
        };
        stepT();
      });
      typing = false; typeDone = null;
    }
    $('adv').style.visibility = 'visible';
    await new Promise(res => {
      tapResolve = res;
      if (skipOn) setTimeout(() => tapResolve === res && onTap(), 45);
      else if (autoOn) setTimeout(() => tapResolve === res && autoOn && onTap(), 900 + text.length * 32 / P.set.auto);
    });
  }
  async function choose(opts, key) {
    skipOn = false; updTB();
    const vis = opts.map((o, i) => ({ o, i })).filter(x => cond(x.o.if));
    const box = $('ch'); box.innerHTML = '';
    if (!vis.length) return -1;
    const myRun = runId;
    return new Promise(res => {
      vis.forEach(({ o, i }, k) => {
        const b = el('button', '', o.t + (o.if ? `<span class="req">✦ scelta sbloccata</span>` : ''));
        b.style.animationDelay = (k * .07) + 's';
        b.onclick = () => { if (box.dataset.busy) return; box.dataset.busy = 1; AUDIO.sfx('choice'); b.classList.add('picked'); [...box.children].forEach(x => x !== b && x.classList.add('gone')); LOG.push({ n: '➤', t: o.t }); setTimeout(() => { delete box.dataset.busy; if (runId !== myRun) return; box.innerHTML = ''; res(i); }, RM ? 60 : 200); };
        box.appendChild(b);
      });
    });
  }
  async function titleCard(t, sub, top) {
    const o = $('ovl'); o.innerHTML = ''; const d = el('div', '', ''); d.id = 'card'; d.innerHTML = `${top ? `<h4>${top}</h4>` : ''}<h1>${t}</h1>${sub ? `<p>${sub}</p>` : ''}`; o.appendChild(d);
    AUDIO.sfx('chime');
    await new Promise(r => { let done = false; const fin = () => { if (done) return; done = true; r(); }; setTimeout(() => d.onclick = fin, 600); setTimeout(fin, skipOn ? 600 : 3800); });
    d.style.transition = 'opacity .5s'; d.style.opacity = 0; await wait(500); d.remove();
  }

  // ---------- scene interpreter ----------
  let runId = 0;
  async function runScene(id, node) {
    cancelDialog(); const my = ++runId;
    const steps = SCENES[id];
    if (!steps) { console.error('scena mancante', id); toast('Scena mancante: ' + id); return openMap(); }
    R.mode = 'scene'; setTop(); show('map', false); $('map').innerHTML = ''; $('mapHead').innerHTML = ''; $('bt').innerHTML = '';
    if (S.sceneWin && S.sceneWin.id !== id) delete S.sceneWin;
    if (ROOMS.level && ROOMS.level.ch === CH[S.ch]) S.seenRooms = { ch: S.ch, k: [...ROOMS.level.seen] };
    S.scene = id; S.node = node; S.snap = null; S.snap = clone(S); autosave();
    let res;
    try { res = await exec(steps, id, ''); } catch (e) { if (e === 'abort') return; throw e; }
    if (my !== runId) return;
    delete S.sceneWin;
    R.portrait = null; show('tb', false); $('ch').innerHTML = '';
    if (res && res.go) return runScene(res.go, node);
    if (res && res.next) return startChapter(res.next);
    if (res && res.ending) return showEnding(res.ending);
    if (node) S.done[S.ch + ':' + node] = 1;
    openMap(node);
  }
  async function exec(steps, sid, path) {
    const my = runId;
    for (let i = 0; i < steps.length; i++) {
      if (my !== runId) throw 'abort';
      const s = steps[i], key = sid + ':' + path + i;
      if (typeof s === 'string') { await say(s, key); continue; }
      if (s.bg) { setBg(s.bg); if (!s.choice) await wait(skipOn ? 50 : 350); }
      if ('music' in s) AUDIO.play(s.music);
      if (s.sfx) AUDIO.sfx(s.sfx);
      if (s.fx) await doFx(s.fx);
      if (s.wait) await wait(skipOn ? 0 : s.wait);
      if (s.cine) { R.portrait = null; show('tb', false); await playCine(s.cine); R.mode = 'scene'; }
      if (s.title) { R.portrait = null; show('tb', false); await titleCard(s.title, s.sub); }
      if (s.set) Object.assign(S.flags, s.set);
      if (s.add) for (const [k, v] of Object.entries(s.add)) { S.flags[k] = (S.flags[k] || 0) + v; if (k === 'dark' && v > 0) { AUDIO.sfx('dark'); toast('<span style="color:#c08aff">◆ L\'oscurità cresce in te</span>'); } }
      if (s.aff) applyAff(s.aff);
      if (s.join) { if (!S.party.includes(s.join)) { S.party.push(s.join); S.met[s.join] = 1; fullHeal(s.join); if (S.active.length < 4) S.active.push(s.join); toast(`✦ <b>${NAMES[s.join]}</b> si unisce al gruppo`); AUDIO.sfx('levelup'); } }
      if (s.leave) { S.party = S.party.filter(x => x !== s.leave); S.active = S.active.filter(x => x !== s.leave); fillActive(); toast(`<b>${NAMES[s.leave]}</b> lascia il gruppo`); }
      if (s.item) { S.items[s.item] = (S.items[s.item] || 0) + (s.n || 1); toast(`Ottenuto: <b>${ITEMS[s.item].name}</b> ×${s.n || 1}`); AUDIO.sfx('chime'); }
      if (s.money) { S.money = Math.max(0, S.money + s.money); toast(s.money > 0 ? `+${s.money} Lumen` : `${s.money} Lumen`); }
      if (s.lore) { if (!S.lore[s.lore]) { S.lore[s.lore] = 1; toast(`📜 Codex: <b>${LORE[s.lore]?.title || s.lore}</b>`); AUDIO.sfx('chime'); } }
      if (s.heal) healAll();
      if (s.battle) {
        show('tb', false); R.portrait = null;
        // scontro già vinto in questa scena prima di chiudere l'app: non si rigioca
        const sw = S.sceneWin && S.sceneWin.id === sid ? S.sceneWin.b : [];
        let r = 'win';
        if (!sw.includes(key)) {
          r = await battle(s.battle, !!s.lose);
          if (r === 'win' && S.snap) { S.sceneWin = { id: sid, b: sw.concat(key) }; Object.assign(S.snap, clone({ lv: S.lv, xp: S.xp, sceneWin: S.sceneWin })); autosave(); } // solo esperienza: i passi prima dello scontro vengono rigiocati sul salvataggio
        }
        R.mode = 'scene'; setTop(); $('bt').innerHTML = '';
        if (r === 'lose' && s.lose) return { go: s.lose };
      }
      if (s.choice) {
        const idx = await choose(s.choice, key); const o = s.choice[idx];
        if (!o) continue; // nessuna opzione disponibile: prosegui invece di bloccarti
        if (o.set) Object.assign(S.flags, o.set);
        if (o.add) for (const [k, v] of Object.entries(o.add)) { S.flags[k] = (S.flags[k] || 0) + v; if (k === 'dark' && v > 0) { AUDIO.sfx('dark'); toast('<span style="color:#c08aff">◆ L\'oscurità cresce in te</span>'); } }
        if (o.aff) applyAff(o.aff);
        if (o.then) { const r = await exec(o.then, sid, path + i + 'c' + idx + '.'); if (r) return r; }
        if (o.go) return { go: o.go };
      }
      if (s.if != null && !s.choice) {
        const br = cond(s.if) ? s.then : s.else;
        if (br) { const r = await exec(br, sid, path + i + (cond(s.if) ? 't' : 'e') + '.'); if (r) return r; }
      }
      if (s.go) return { go: s.go };
      if (s.map) return { map: true };
      if (s.next) return { next: s.next };
      if (s.ending) return { ending: s.ending };
    }
    return null;
  }
  const DEEP = 38; // soglia dei legami che aprono un finale (Kai: il Rōnin e la Cartografa)
  function applyAff(o) { for (const [k, v] of Object.entries(o)) { const old = S.aff[k] || 0; S.aff[k] = old + v; if (k === 'kai' && old < DEEP && S.aff[k] >= DEEP) setTimeout(() => toast(`<span style="color:#ffd27a">✦ Il legame con ${NAMES[k]} è profondo</span>`), 900); if (v > 0) { toast(`<span style="color:#ff8aa8">♥ ${NAMES[k]} apprezza</span>`); AUDIO.sfx('love'); } else if (v < 0) toast(`<span style="color:#9aa">♡ ${NAMES[k]} non approva</span>`); } }
  function fillActive() { S.party.forEach(id => { if (S.active.length < 4 && !S.active.includes(id)) S.active.push(id); }); if (!S.active.includes('mira')) S.active.unshift('mira'); }
  async function doFx(f) {
    switch (f) {
      case 'shake': R.shake = 1; AUDIO.sfx('hit'); break;
      case 'flash': R.flash = .9; R.flashCol = '#fff'; AUDIO.sfx('flash'); break;
      case 'redflash': R.flash = .8; R.flashCol = '#ff2a2a'; break;
      case 'fadeout': R.fadeTarget = 1; show('tb', false); R.portrait = null; await wait(skipOn ? 100 : 900); break;
      case 'fadein': R.fadeTarget = 0; await wait(skipOn ? 100 : 700); break;
    }
  }

  // ---------- cinematics ----------
  const CINE = {};
  function cine(id, shots) { CINE[id] = shots; }
  const IMG = {};
  function img(name) { if (!IMG[name]) { const im = new Image(); im.src = 'cine/' + name + '.jpg'; IMG[name] = im; } return IMG[name]; }
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  let CS = null;
  function playCine(id) {
    const shots = (CINE[id] || []).filter(s => cond(s.if));
    if (!shots.length) return Promise.resolve();
    shots.forEach(s => s.img && img(s.img));
    return new Promise(res => {
      const prevMode = R.mode; R.mode = 'cine'; setTop(); show('tb', false); R.portrait = null; R.pShown = null;
      const o = $('ovl'); o.innerHTML = '';
      const ui = el('div', '', `<div id="cineTx"></div><button id="cineSkip">SALTA ▸▸</button>`); ui.id = 'cineUI'; o.appendChild(ui);
      CS = { shots, i: -1, t0: 0, res, prevMode, bgCache: {} };
      const next = () => {
        // dissolvenza incrociata: fotografa l'inquadratura che finisce e la sfuma sopra la nuova
        const nx = CS.shots[CS.i + 1];
        if (CS.i >= 0 && nx && nx.cut !== 'black' && !RM) { const c = CS.prev || (CS.prev = document.createElement('canvas')); if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height; } const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(cv, 0, 0); CS.prevT = R.t; } else CS.prevT = -9;
        CS.i++; if (CS.i >= CS.shots.length) return end(); const s = CS.shots[CS.i]; CS.t0 = R.t; CS.dur = (s.dur || (3200 + (s.text || '').length * 48)) / 1000;
        if (s.music !== undefined) AUDIO.play(s.music); if (s.sfx) AUDIO.sfx(s.sfx); if (s.fx === 'flash') { R.flash = .8; R.flashCol = '#ffe9b8'; } if (s.fx === 'shake') R.shake = 1; if (s.fx === 'redflash') { R.flash = .9; R.flashCol = '#ff2a2a'; }
        if (s.img && IMG[s.img] && IMG[s.img].complete && IMG[s.img].naturalWidth) cineTex(IMG[s.img], s.img, zMean(s)); // prepara l'illustrazione prima del primo fotogramma
        if (!s.img && s.bg && !CS.bgCache[s.bg]) CS.bgCache[s.bg] = ART.prepare(s.bg, W, H, DPR);
        const tx = $('cineTx'), my = CS.i; tx.classList.remove('on'); clearTimeout(CS.txIn); clearTimeout(CS.txOut);
        CS.txIn = setTimeout(() => { if (!CS || CS.i !== my) return; tx.innerHTML = s.title ? `<b>${s.title}</b>${s.text ? '<br>' + s.text : ''}` : (s.text || ''); tx.classList.toggle('big', !!s.title); tx.classList.toggle('solo', !!s.title && !s.img && (!s.bg || s.bg === 'black')); if (s.text || s.title) tx.classList.add('on'); }, 450);
        CS.txOut = setTimeout(() => { if (CS && CS.i === my) tx.classList.remove('on'); }, Math.max(1200, CS.dur * 1000 - 600));
        clearTimeout(CS.tm); CS.tm = setTimeout(() => CS && next(), CS.dur * 1000);
      };
      const end = () => { R.cineTex = false; if (!CS) return; clearTimeout(CS.tm); clearTimeout(CS.txIn); clearTimeout(CS.txOut); CS = null; o.innerHTML = ''; R.mode = prevMode === 'cine' ? 'scene' : prevMode; setTop(); res(); };
      ui.onclick = e => { if (e.target.id === 'cineSkip') { AUDIO.sfx('back'); return end(); } if (R.t - CS.t0 > .6) next(); };
      R.fadeTarget = 0; next();
    });
  }
  // illustrazioni delle cinematiche pixelate una volta sola: la panoramica scorre a passi di pixel del dispositivo, senza scatti
  // texel alla scala media dello zoom dell'inquadratura (stessa grandezza dei pixel del resto del gioco),
  // poi ingrandimento intero una volta sola e disegno con filtro bilineare: bordi netti, nessuno sfarfallio durante lo zoom
  const CTEX = new Map(); let ACT = null;
  function cineTex(im, key, zr) {
    const k = pxK(), id = key + '@' + W + 'x' + H + '@' + zr.toFixed(3) + '@' + DPR; if (CTEX.has(id)) return CTEX.get(id);
    const s0 = Math.max(W / im.naturalWidth, H / im.naturalHeight) * zr, tw = Math.ceil(im.naturalWidth * s0 / k), th = Math.ceil(im.naturalHeight * s0 / k);
    const c = document.createElement('canvas'); c.width = tw; c.height = th; const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, tw, th); quantize(g, tw, th, 'tex');
    const m = Math.max(1, Math.min(Math.round(k * DPR), Math.floor(Math.sqrt(6e6 / (tw * th))))), u = document.createElement('canvas'); u.width = tw * m; u.height = th * m; const ug = u.getContext('2d'); ug.imageSmoothingEnabled = false; ug.drawImage(c, 0, 0, u.width, u.height);
    const t = { u, tw, th }; CTEX.set(id, t); while (CTEX.size > 1) CTEX.delete(CTEX.keys().next().value); // solo l'inquadratura attuale
    return t;
  }
  // dissolvenza a retinatura: ogni blocco di pixel è o della vecchia o della nuova inquadratura, mai metà e metà
  let DM = null;
  function ditherOut(prev, k) {
    const b = pxK() * DPR, mw = Math.ceil(cv.width / b), mh = Math.ceil(cv.height / b);
    if (!DM) { DM = { m: document.createElement('canvas'), t: document.createElement('canvas') }; }
    const m = DM.m, t = DM.t; if (m.width !== mw || m.height !== mh) { m.width = mw; m.height = mh; }
    if (t.width !== cv.width || t.height !== cv.height) { t.width = cv.width; t.height = cv.height; }
    const mg = m.getContext('2d'); if (!DM.d || DM.d.width !== mw || DM.d.height !== mh) DM.d = mg.createImageData(mw, mh); const d = DM.d, a = d.data;
    for (let y = 0, i = 3; y < mh; y++) for (let x = 0; x < mw; x++, i += 4) a[i] = BAYER[(y & 3) * 4 + (x & 3)] + .5 + ((x * 7 + y * 13) % 5) / 80 >= k ? 255 : 0;
    mg.putImageData(d, 0, 0);
    const tg = t.getContext('2d'); tg.globalCompositeOperation = 'copy'; tg.drawImage(prev, 0, 0); tg.globalCompositeOperation = 'destination-in'; tg.imageSmoothingEnabled = false; tg.drawImage(m, 0, 0, mw * b, mh * b); tg.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(t, 0, 0); ctx.restore();
  }
  const zMean = s => { const c = s.cam || [[.5, .5, 1.08], [.5, .5, 1.0]]; return (c[0][2] + c[1][2]) / 2; };
  function drawCine(dt) {
    R.cineTex = false;
    if (!CS) return; const s = CS.shots[CS.i]; if (!s) return;
    const k = Math.min(1, (R.t - CS.t0) / CS.dur), e = RM ? 1 : k * .85 + Math.sin(k * Math.PI / 2) * .15; // camera quasi lineare: il movimento non si ferma ai bordi dell'inquadratura
    const cam = s.cam || [[.5, .5, 1.08], [.5, .5, 1.0]];
    const cx = cam[0][0] + (cam[1][0] - cam[0][0]) * e, cy = cam[0][1] + (cam[1][1] - cam[0][1]) * e, z = cam[0][2] + (cam[1][2] - cam[0][2]) * e;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const im = s.img && IMG[s.img];
    ctx.save();
    if (im && im.complete && im.naturalWidth) {
      const sc = Math.max(W / im.naturalWidth, H / im.naturalHeight) * z, iw = im.naturalWidth * sc, ih = im.naturalHeight * sc;
      // estremi della panoramica riportati dentro l'immagine prima di interpolare: il movimento non resta fermo contro il bordo
      const cl = (v, half) => Math.min(1 - half, Math.max(half, v)), hx = W / 2 / iw, hy = H / 2 / ih;
      const qx = cl(cam[0][0], hx) + (cl(cam[1][0], hx) - cl(cam[0][0], hx)) * e, qy = cl(cam[0][1], hy) + (cl(cam[1][1], hy) - cl(cam[0][1], hy)) * e;
      let x = W / 2 - qx * iw, y = H / 2 - qy * ih; x = Math.min(0, Math.max(W - iw, x)); y = Math.min(0, Math.max(H - ih, y));
      const tx = cineTex(im, s.img, zMean(s)); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.drawImage(tx.u, x, y, iw, ih); R.cineTex = true; CS.grid = { x, y, T: iw / tx.tw };
    } else {
      const bg = CS.bgCache[s.bg || 'black'] || (CS.bgCache[s.bg || 'black'] = ART.prepare(s.bg || 'black', W, H, DPR));
      ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W * cx, -H * cy); ART.drawBg(ctx, bg, R.t, dt);
    }
    ctx.restore();
    // attori e particelle: sopra un'illustrazione vanno su un livello a parte, pixelato come il resto
    const over = R.cineTex && ((s.actors && s.actors.length) || ['snow', 'rain', 'embers', 'petals'].includes(s.fx));
    let g = ctx;
    if (over) { if (!ACT) { ACT = document.createElement('canvas'); ACT.s = document.createElement('canvas'); } const aw = Math.ceil(W), ah = Math.ceil(H); if (ACT.width !== aw || ACT.height !== ah) { ACT.width = aw; ACT.height = ah; } g = ACT.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, aw, ah); const m = ctx.getTransform(); g.setTransform(m.a / DPR, m.b / DPR, m.c / DPR, m.d / DPR, m.e / DPR, m.f / DPR); } // livello a risoluzione CSS, con lo stesso tremolio dello schermo
    (s.actors || []).forEach(a => {
      const p0 = a.from || [.5, .5], p1 = a.to || p0, ax = (p0[0] + (p1[0] - p0[0]) * (a.lin ? k : e)) * W, ay = (p0[1] + (p1[1] - p0[1]) * (a.lin ? k : e)) * H;
      const sc = (a.scale || 1) * Math.min(W, H) / 400;
      if (a.k === 'ship') { g.save(); g.translate(ax, ay + Math.sin(R.t * 2) * 2); g.scale(sc * 1.6, sc * 1.6); WORLD.ship(g, 0, 0, a.face || 1, R.t); g.restore(); }
      else if (a.k === 'enemy') ART.drawEnemy(g, a.look, a.color || '#fff', ax, ay, 100 * sc, R.t, 0, 0);
      else (a.ids || [a.id]).forEach((id, i) => WORLD.walker(g, id, ax - (a.face || 1) * i * 30 * sc, ay, sc * 1.4, R.t + i, p1[0] !== p0[0], a.face || 1));
    });
    if (s.fx === 'lightning' && !RM && Math.random() < .005 && R.t - (CS.lastL || 0) > 1.5) { CS.lastL = R.t; R.flash = .45; R.flashCol = '#c8ffe0'; AUDIO.sfx('thunder'); }
    if (s.fx === 'snow' || s.fx === 'rain' || s.fx === 'embers' || s.fx === 'petals') { const pb = CS.bgCache['_p_' + s.fx] || (CS.bgCache['_p_' + s.fx] = { parts: [] }); /* light overlay particles */ g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 60; i++) { const sd = i * 97.13; const px = ((sd * 13.7 + R.t * (s.fx === 'rain' ? -120 : 12) * (1 + i % 3)) % (W + 40) + W + 40) % (W + 40) - 20; const py = ((sd * 7.3 + R.t * (s.fx === 'rain' ? 700 : s.fx === 'embers' ? -30 : 30) * (1 + i % 4 * .3)) % (H + 40) + H + 40) % (H + 40) - 20; if (s.fx === 'rain') { g.strokeStyle = 'rgba(170,220,255,.35)'; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 3, py + 14); g.stroke(); } else ART.glowCircle(g, px, py, s.fx === 'embers' ? 4 : 3, s.fx === 'embers' ? '#ffb547' : s.fx === 'petals' ? '#ff6a8a' : '#ffffff', .8); } g.restore(); }
    if (over) { // stessa griglia dell'illustrazione: un attore fermo resta fermo durante la panoramica
      const G = CS.grid, T = G.T, ox = ((G.x % T) + T) % T, oy = ((G.y % T) + T) % T, pw = Math.ceil(W / T) + 2, ph = Math.ceil(H / T) + 2, sm = ACT.s;
      if (sm.width !== pw || sm.height !== ph) { sm.width = pw; sm.height = ph; } const sg = sm.getContext('2d', { willReadFrequently: true });
      sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, pw, ph); sg.imageSmoothingEnabled = true; sg.setTransform(1 / T, 0, 0, 1 / T, 1 - ox / T, 1 - oy / T); sg.drawImage(ACT, 0, 0, W, H); sg.setTransform(1, 0, 0, 1, 0, 0);
      const hasA = s.actors && s.actors.length, d = sg.getImageData(0, 0, pw, ph), a = d.data; for (let i = 3; i < a.length; i += 4) a[i] = hasA ? (a[i] < 110 ? 0 : 255) : Math.ceil(a[i] / 85) * 85; sg.putImageData(d, 0, 0); if (hasA) quantize(sg, pw, ph, true);
      ctx.save(); ctx.setTransform(DPR * T, 0, 0, DPR * T, DPR * (ox - T), DPR * (oy - T)); ctx.imageSmoothingEnabled = false; if (!hasA) ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(sm, 0, 0); ctx.restore();
    }
    // fade at shot start/end
    // passaggio dal nero solo all'inizio, al nero solo alla fine o con cut:'black'; tra le inquadrature dissolvenza incrociata
    const first = CS.i === 0, lastShot = CS.i === CS.shots.length - 1, el = R.t - CS.t0;
    const fin = first || s.cut === 'black' ? Math.min(1, el / .6) : 1, fout = lastShot || (CS.shots[CS.i + 1] || {}).cut === 'black' ? Math.min(1, (CS.dur - el) / .5) : 1;
    if (CS.prev && !first && s.cut !== 'black' && R.t - CS.prevT < .8) ditherOut(CS.prev, EZ.smooth((R.t - CS.prevT) / .8));
    const a = 1 - Math.min(fin, fout); if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, W, H); }
    // letterbox
    const bar = Math.round(H * (W > H ? .1 : .17) / pxK()) * pxK(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
    const vh = W > H ? 120 : 220, gk = W + 'x' + H; if (!CS.vg || CS.vgK !== gk) { CS.vgK = gk; CS.vg = ctx.createLinearGradient(0, H - bar - vh, 0, H - bar); CS.vg.addColorStop(0, 'rgba(0,0,0,0)'); CS.vg.addColorStop(1, `rgba(0,0,0,${W > H ? .55 : .8})`); }
    ctx.fillStyle = CS.vg; ctx.fillRect(0, H - bar - vh, W, vh);
  }

  // ---------- chapters & map ----------
  async function startChapter(id) {
    const c = CH[id];
    if (!c) { overlay(`<h1>Continua...</h1><div class="card">Il capitolo <b>${id}</b> non è ancora disponibile in questa versione.</div><button class="btn" id="bk">Titolo</button>`); $('bk').onclick = () => { closeOverlay(); titleScreen(); }; return; }
    const prev = S.ch && S.ch !== id ? S.ch : id;
    S.ch = id; S.node = null; S.mapAt = null; mapStale = true; $('ch').innerHTML = ''; if (prev !== id) healAll(); R.portrait = null; show('tb', false); // nuovo capitolo: si riparte in forze
    // se l'app va in background durante viaggio e cartello, la ripresa riparte dalla scena iniziale del capitolo
    S.scene = c.start; S.snap = null; S.snap = clone(S); autosave();
    if (!S.ng) { const ck = LS.get('chk', {}); ck[id] = Object.assign(clone(S.snap), { savedAt: Date.now() }); LS.set('chk', ck); } // in Nuova Partita+ i punti di partenza della prima partita restano // punto di partenza del capitolo, per «Scegli capitolo» dopo il finale
    const my = ++runId; R.intro = true; setTop();
    // travel map: the Libellula flies to the next island
    await showWorld(prev, id, true); if (my !== runId) { R.intro = false; return; }
    await playCine(id + '_intro'); if (my !== runId) { R.intro = false; return; }
    R.mode = 'scene'; setBg(c.map.bg); AUDIO.play(c.music || 'title'); R.fadeTarget = 0;
    await titleCard(c.title, c.subtitle, `Capitolo ${c.num}`); R.intro = false; setTop(); if (my !== runId) return;
    runScene(c.start, null);
  }
  function showWorld(from, to, auto) {
    return new Promise(res => {
      const prevMode = R.mode; R.mode = 'world'; R.fadeTarget = 0; setTop(); document.body.classList.add('bigmap'); WORLD.worldMapStart(W, H, from, to); // il viaggio si vede anche dopo una dissolvenza al nero di fine capitolo
      if (auto) { AUDIO.play('title'); AUDIO.sfx('wind'); }
      const o = $('ovl'); o.innerHTML = '';
      const d = el('div', '', `<div class="tap" style="bottom:calc(30px + var(--sab))">${auto ? 'TOCCA PER CONTINUARE' : 'TOCCA PER CHIUDERE'}</div>`); d.style.cssText = 'position:absolute;inset:0'; o.appendChild(d);
      let done = false; const fin = () => { if (done) return; done = true; o.innerHTML = ''; WORLD.clearWorld(); document.body.classList.remove('bigmap'); R.mode = auto ? 'scene' : prevMode; setTop(); res(); };
      setTimeout(() => d.onclick = fin, 500); if (auto) setTimeout(fin, skipOn ? 800 : 4200);
    });
  }
  function visibleNodes() { const c = CH[S.ch]; return c.map.nodes.filter(n => cond(n.req)); }
  const isDone = n => !!S.done[S.ch + ':' + n.id] && !n.repeat;
  const tempBack = b => typeof b.storyTemp === 'string' ? b.storyTemp : 'normal'; // difficoltà da ripristinare dopo lo scontro in modalità Storia
  let battleStoryTemp = false; // «Riprova (modalità Storia)» vale solo per quello scontro (poi b.storyTemp)
  let mapStale = true; // la mappa va ricostruita a ogni avvio/caricamento di capitolo (porte, casse e nemici ripartono)
  function openMap(atNode) {
    runId++; cancelDialog(); const c = CH[S.ch]; S.scene = null; S.node = null; S.snap = null;
    R.mode = 'map'; R.portrait = null; R.pShown = null; show('tb', false); $('ch').innerHTML = ''; $('bt').innerHTML = '';
    setBg(c.map.bg); AUDIO.play(c.music || 'title'); AUDIO.sfx('map'); R.fadeTarget = 0;
    const L0 = ROOMS.level, fresh = mapStale || !L0 || L0.ch !== c || L0.W !== W || L0.H !== H; mapStale = false;
    if (fresh) { ROOMS.build(c, W, H); if (S.seenRooms && S.seenRooms.ch === S.ch) S.seenRooms.k.forEach(k => ROOMS.level.seen.add(k)); }
    S.seenRooms = { ch: S.ch, k: [...ROOMS.level.seen] }; // stanze esplorate, ricordate anche dopo la riapertura
    if (atNode) S.mapAt = atNode;
    S.introOf = S.ch; // l'introduzione del capitolo è finita: «Continua» non la ripropone
    if (S.mapAt || fresh) ROOMS.placeAt(S.mapAt || c.map.nodes.filter(n => cond(n.req)).sort((a, b) => b.y - a.y)[0]?.id);
    autosave(); setTop(); renderMapNodes();
  }
  function renderMapNodes() {
    const c = CH[S.ch];
    const vis = visibleNodes(); let left = vis.filter(n => n.type === 'main' && !isDone(n));
    // nessuna tappa principale aperta: l'obiettivo è il nodo che sblocca la prossima (es. il falò prima del trono)
    if (!left.length) left = vis.filter(n => !isDone(n) && n.scene && c.map.nodes.some(m => m.type === 'main' && !isDone(m) && !vis.includes(m) && new RegExp('(^|[^!\\w.])f\\.' + n.scene + '(?![\\w])').test(m.req || '')));
    $('mapHead').innerHTML = `<h2>${c.title}</h2><div>Cap. ${c.num} · Liv. ${S.lv} · ${S.money} Lumen</div>${left.length ? `<div style="margin-top:6px;font-style:normal;color:var(--gold)">◆ Obiettivo: ${left[0].name}</div>` : ''}`;
    R.map = { nodes: vis };
  }
  const MAPINFO = {
    hits: [], get visible() { return R.map ? R.map.nodes : []; }, done: isDone,
    get party() { const p = S.active.filter(id => S.party.includes(id)); S.party.forEach(id => { if (!p.includes(id)) p.push(id); }); return p; },
    npcFor(n) { if (n._npc !== undefined) return n._npc; const st = SCENES[n.scene] || []; let found = null; const allies = ['mira', 'kai', 'otto', 'bram', 'nuvola', 'sable', 'voice']; const scan = arr => { for (const s of arr) { if (found) return; if (typeof s === 'string') { const m = s.match(/^@(\w+)/); if (m && !allies.includes(m[1])) found = m[1]; } else if (s && s.choice) s.choice.forEach(o => o.then && scan(o.then)); else if (s && s.then) scan(s.then); } }; scan(st); n._npc = found ? { id: found, def: NPCS[found] } : null; return n._npc; },
    enemiesFor(n) { const b = BATTLES[n.battle]; return b ? b.enemies.map(e => ENEMIES[e]).filter(Boolean) : []; },
    shopkeeper: true,
  };
  function drawMap(dt) {
    const big = !!(ROOMS.level && ROOMS.level.big); if (document.body.classList.contains('bigmap') !== big) document.body.classList.toggle('bigmap', big);
    const arrived = ROOMS.update(dt, MAPINFO); ROOMS.draw(ctx, R.t, dt, MAPINFO);
    if (arrived && R.mode === 'map') { const done = isDone(arrived); enterNode(arrived, done); }
  }
  // input della mappa: tocco = vai lì, trascinamento = joystick, minimappa = mappa grande
  const mapInput = () => R.mode === 'map' && ![...$('ovl').children].some(c => !c.classList.contains('closing'));
  let ptr = null;
  cv.addEventListener('pointerdown', ev => { if (!mapInput() || ptr !== null) return; ptr = ev.pointerId; try { cv.setPointerCapture(ev.pointerId); } catch (e) { } ROOMS.pointer('down', ev.clientX, ev.clientY, MAPINFO); });
  cv.addEventListener('pointermove', ev => { if (ev.pointerId !== ptr) return; ROOMS.pointer('move', ev.clientX, ev.clientY, MAPINFO); });
  cv.addEventListener('pointerup', ev => { if (ev.pointerId !== ptr) return; ptr = null; if (mapInput()) ROOMS.pointer('up', ev.clientX, ev.clientY, MAPINFO); else ROOMS.pointer('cancel'); });
  cv.addEventListener('pointercancel', ev => { if (ev.pointerId !== ptr) return; ptr = null; ROOMS.pointer('cancel'); });
  addEventListener('keydown', ev => { if (!mapInput() || ev.repeat && !/^Arrow|Key[WASD]/.test(ev.code)) return; if (ROOMS.key(ev.code, true, MAPINFO)) ev.preventDefault(); });
  addEventListener('keyup', ev => { ROOMS.key(ev.code, false, MAPINFO); });
  addEventListener('blur', () => ROOMS.releaseKeys());
  async function enterNode(n, done) {
    ROOMS.releaseKeys(); AUDIO.sfx('select'); S.mapAt = n.id;
    if (n.type === 'shop') return shop(n);
    if (done && n.type !== 'camp') { toast('Già visitato'); return; }
    if (n.type === 'battle') { $('mapHead').innerHTML = ''; const r = await battle(n.battle, true, !!n.repeat); if (r === 'win') S.done[S.ch + ':' + n.id] = 1; return openMap(n.id); }
    if (n.type === 'camp') { healAll(); toast('🔥 Il gruppo riposa: salute ed etere ripristinati'); if (done) return; }
    $('mapHead').innerHTML = '';
    runScene(n.scene, n.id);
  }
  function shop(n) {
    const draw = () => {
      const low = n.stock.every(k => S.money < priceOf(k));
      const o = overlay(`<h1>${n.name}</h1><div style="text-align:center"><span class="wallet">${S.money} ✦ Lumen</span></div>${low ? '<div class="small-note">Lumen insufficienti per qualsiasi acquisto.</div>' : ''}<div class="shopgrid">` + n.stock.map(k => `<div class="card" data-row="${k}"><div class="row"><div><b>${ITEMS[k].name}</b> <small>(hai ${S.items[k] || 0})</small><br><small>${ITEMS[k].desc}</small></div><button class="btn small" style="width:auto;padding:9px 14px" data-k="${k}" ${S.money < priceOf(k) ? 'disabled' : ''}>${priceOf(k)} ✦</button></div></div>`).join('') + `</div><button class="btn" id="shx">Esci</button>`);
      o.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (S.money < priceOf(k)) return AUDIO.sfx('deny'); S.money -= priceOf(k); S.items[k] = (S.items[k] || 0) + 1; AUDIO.sfx('buy'); draw(); const rw = document.querySelector(`#ovl [data-row="${k}"]`); if (rw) rw.classList.add('bought'); });
      $('shx').onclick = () => { closeOverlay(); renderMapNodes(); autosave(); };
    };
    draw();
  }

  // ---------- battle ----------
  let B = null;
  function enemyStats(def) {
    const L = def.lv, r = ROLE[def.role] || {}; const easy = S.diff === 'story' ? .65 : 1, hard = S.diff === 'hard';
    const ng = 1 + S.ng * .15;
    return {
      maxhp: Math.round((22 + 13 * L) * (def.role === 'boss' ? Math.min(9, 4.2 + .2 * L) : (r.hp || 1)) * (def.phase2 ? .75 : 1) * (hard ? 1.3 : 1) * easy * ng) /* boss: più leggeri all'inizio (cap.1 ×4.8), più resistenti in fondo (cap.9 ×8.2) */, atk: (7 + 2.6 * L) * (r.atk || 1) * (hard ? 1.2 : 1) * easy * ng, def: (3 + 1.5 * L) * (r.def || 1),
      mag: (7 + 2.6 * L) * (r.mag || 1) * (hard ? 1.2 : 1) * easy * ng, spd: (7 + L) * (r.spd || 1), xp: Math.round((8 + 6 * L) * (def.role === 'boss' ? 6 : 1)), money: Math.round((4 + 2.2 * L) * (def.role === 'boss' ? 5 : 1))
    };
  }
  function battle(bid, canLose, repeat) {
    return new Promise(resolve => {
      const bd = BATTLES[bid]; if (!bd) { console.error('battaglia mancante', bid); return resolve('win'); }
      R.parts.length = 0;
      const pre = { hp: clone(S.hp), mp: clone(S.mp), items: clone(S.items) };
      if (bd.bg) setBg(bd.bg);
      const isBoss = bd.enemies.some(e => ENEMIES[e]?.role === 'boss');
      const prevMusic = AUDIO.theme; AUDIO.play(isBoss ? 'boss' : 'battle');
      R.mode = 'battle'; setTop(); show('tb', false); R.portrait = null; R.pShown = null;
      const n = bd.enemies.length;
      const enemies = bd.enemies.map((eid, i) => { const d = ENEMIES[eid] || { name: eid, lv: S.lv, role: 'brute', look: 'wraith', color: '#f0f', skills: ['strike'] }; const st = enemyStats(d); return Object.assign({ key: eid, name: d.name, look: d.look, skin: d.skin, color: d.color || '#ff6a6a', skills: d.skills && d.skills.length ? d.skills : ['strike'], lv: d.lv, boss: d.role === 'boss', hp: st.maxhp, st: {}, buf: {}, hurt: 0, dead: 0, slot: i, n }, st); });
      const allies = S.active.filter(id => S.party.includes(id)).slice(0, 4).map(id => { const s = stats(id); return { id, ally: true, name: NAMES[id], maxhp: s.hp, maxmp: s.mp, hp: Math.max(0, Math.min(s.hp, S.hp[id] ?? s.hp)), mp: Math.min(s.mp, S.mp[id] ?? s.mp), atk: s.atk, def: s.def, mag: s.mag, spd: s.spd, st: {}, buf: {} }; });
      allies.forEach(a => { if (a.hp <= 0) a.hp = 1; });
      B = { enemies, allies, auto: false, resolve, canLose, pre, prevMusic, bid, repeat, storyTemp: battleStoryTemp, over: false, round: 0, bg: bd.bg };
      layoutEnemies(); buildBattleUI(); log(isBoss ? `⚔ ${enemies.find(e => e.boss).name}!` : 'Nemici in vista!');
      setTimeout(battleLoop, 700);
    });
  }
  const ebW = () => Math.round(Math.min(140, (W > H ? W * .5 / B.enemies.length : W / (B.enemies.length + 1)) - 6)) + 'px'; // etichette che non si sovrappongono
  function layoutEnemies() { const es = B.enemies, n = es.length, land = W > H; es.forEach((e, i) => { if (land) { const sz = e.boss ? H * .42 : Math.min(W * .5 / (n + .3), H * .3); e.size = sz; e.x = W * .46 + W * .5 * (i + .5) / n; e.y = H * (e.boss ? .38 : .28) + (n > 2 && i % 2 ? 22 : 0); } else { const sz = e.boss ? Math.min(W * .55, 230) : Math.min(W / (n + .6), 120); e.size = sz; e.x = W * (i + 1) / (n + 1); e.y = H * (e.boss ? .29 : .32) + (n > 2 && i % 2 ? 36 : 0); } }); }
  // pixel arena + pixel sprites
  let ARENA = null;
  function arena() {
    const bg = B.bg || CH[S.ch]?.map?.bg || 'lutece_night', px = Math.max(2, Math.round(Math.min(W, H) / 130));
    if (ARENA && ARENA.bg === bg && ARENA.W === W && ARENA.H === H) return ARENA;
    const th = PIX.theme(bg), T = PIX.T, bw = Math.ceil(W / px), bh = Math.ceil(H / px), c = PIX.mk(bw, bh), g = c.getContext('2d'), r = PIX.rngOf(bg.length * 97 + 3);
    const wallH = Math.round(bh * (W > H ? .34 : .3)), tilesX = Math.ceil(bw / T) + 1;
    for (let y = wallH - 32; y < bh; y += T) for (let x = 0; x < tilesX; x++) PIX.floorTile(g, th, x * T, y, x, Math.floor(y / T), r);
    for (let x = 0; x < tilesX; x++) PIX.wallFace(g, th, x * T, wallH - 32, x, r);
    g.fillStyle = th.cap; g.fillRect(0, 0, bw, Math.max(0, wallH - 32));
    for (let i = 0; i < 6; i++) { const t = th.props[i % th.props.length], x = Math.round((i + .5) / 6 * bw + (r() - .5) * 20); const sp = PIX.propSprite(t, th, i % 3); g.drawImage(sp, x - 20, wallH + 4 - 46); }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, wallH, bw, 3);
    const vg = g.createRadialGradient(bw / 2, bh * .6, bh * .2, bw / 2, bh * .6, bw * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(${th.amb.join(',')},${.35 + th.dark * .6})`); g.fillStyle = vg; g.fillRect(0, 0, bw, bh);
    return ARENA = { bg, W, H, c, px, th };
  }
  let SATv = null; const SAT = () => SATv ?? (SATv = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0);
  const eLook = e => e.skin || e.look; // aspetto in battaglia: quello proprio del bestiario, se c'è
  const eTall = e => PIX.enemyTall(eLook(e), e.color || '#ff6a6a'); // altezza dello sprite in pixel d'arte (per il nome sopra la testa)
  function eScale(e) { // scala intera dello sprite; un boss alto si rimpicciolisce finché il nome sta sopra la testa
    const px = Math.max(2, Math.round(Math.min(W, H) / 130)); let sc = Math.round(px * (e.boss ? (W > H ? 1.6 : 2) : 1) * (e.size > 150 && !e.boss ? 1.5 : 1));
    if (e.boss) while (sc > px && e.y + e.size * .5 - eTall(e) * sc - 30 < 36 + SAT()) sc--;
    return sc;
  }
  function barTop(e) { return Math.max(36 + SAT(), e.y + e.size * .5 - eTall(e) * eScale(e) - 30); }
  function blit(img, x, y, sc, flip, alpha = 1) { ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1); ctx.drawImage(img, -img.width / 2 * sc, -img.height * sc, img.width * sc, img.height * sc); ctx.restore(); }
  function drawBattle(dt) {
    if (!B) return;
    const A = arena(), px = A.px; ctx.imageSmoothingEnabled = false; ctx.drawImage(A.c, 0, 0, A.c.width * px, A.c.height * px);
    const fr = Math.floor(R.t * 6) % 4;
    B.enemies.forEach(e => {
      if (e.dead >= 1) return; if (e.hp <= 0) e.dead = Math.min(1, (e.dead || 0) + dt * 2.2); e.hurt = Math.max(0, e.hurt - dt * 3);
      const sc = eScale(e), img = PIX.enemySprite(eLook(e), e.color || '#ff6a6a', fr), base = e.y + e.size * .5;
      // rinculo smorzato dopo il colpo e affondo verso il gruppo nel turno nemico
      const h = e.hitT != null ? R.t - e.hitT : 9, kb = RM || h > .6 ? 0 : 7 * Math.exp(-12 * h) * Math.sin(Math.min(h * 30, Math.PI)); // rinculo: spinta all'indietro e assestamento
      const lo = e.lungeT0 != null && !RM ? -lungeOff(R.t - e.lungeT0, 24) : 0, land = W > H;
      const ex = Math.round(e.x + (land ? kb + lo : 0)), ey = Math.round(base + (land ? 0 : -kb - lo));
      ctx.fillStyle = `rgba(0,0,0,${.35 * (1 - (e.dead || 0))})`; const shw = 14 * sc * (land ? 1 : Math.max(.5, 1 - Math.abs(lo) / 48)); ctx.fillRect(ex - shw / 2, base - sc, shw, 2 * sc);
      if (e.dead > 0) { // morte: lampo bianco, poi schiacciamento e dissolvenza
        const k = Math.max(0, (e.dead - .25) / .75), sy = 1 - .8 * EZ.inQ(k), sx = 1 + .3 * EZ.inQ(k);
        ctx.save(); ctx.globalAlpha = 1 - k; ctx.imageSmoothingEnabled = false; ctx.translate(ex, ey); ctx.scale(-sx, sy); ctx.drawImage(img, -img.width / 2 * sc, -img.height * sc, img.width * sc, img.height * sc); ctx.restore();
        if (e.dead < .25) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; blit(img, ex, ey, sc, true, 1); ctx.restore(); }
      } else if (e.riseT != null && R.t - e.riseT < 1.3 && !RM) { // seconda fase: si rialza dal buio, prima schiacciato e luminoso
        const k = EZ.outC((R.t - e.riseT) / 1.3);
        ctx.save(); ctx.globalAlpha = .3 + .7 * k; ctx.imageSmoothingEnabled = false; ctx.translate(ex, ey); ctx.scale(-(1.3 - .3 * k), .2 + .8 * k); ctx.drawImage(img, -img.width / 2 * sc, -img.height * sc, img.width * sc, img.height * sc); ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; blit(img, ex, ey, sc, true, 1 - k); ctx.restore();
      } else blit(img, ex, ey, sc, true, 1);
      if (e.hurt > .6 && !e.dead) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; blit(img, ex, ey, sc, true, Math.min(1, (e.hurt - .6) * 2.5)); ctx.restore(); }
      if (e.charging && !RM && !e.dead) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; blit(img, ex, ey, sc, true, .35 + .25 * Math.sin(R.t * 25)); ctx.restore(); }
    });
    for (let i = R.parts.length - 1; i >= 0; i--) { const q = R.parts[i]; q.t += dt; if (q.t > q.life) { R.parts.splice(i, 1); continue; } q.vy += 600 * dt; q.x += q.vx * dt; q.y += q.vy * dt; ctx.globalAlpha = 1 - q.t / q.life; ctx.fillStyle = q.c; ctx.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s); }
    ctx.globalAlpha = 1;
    const n = B.allies.length, land = W > H;
    B.allies.forEach((a, i) => {
      const x = land ? W * (.07 + i * .095) + (i % 2) * 10 : W * (i + 1) / (n + 1), base = land ? H * .7 - (i % 2) * 14 : H * .69; const act = B.actor === a; a.actE = (a.actE || 0) + ((act ? 1 : 0) - (a.actE || 0)) * Math.min(1, dt * 12); const lt = act && B.lungeT0 != null ? R.t - B.lungeT0 : -1; const lunge = Math.round(a.actE * 10 + (act ? lungeOff(lt, 44) : 0)); a.sx = x; a.sy = base - 70;
      const AL = ART.look(a.id), img = PIX.charSprite(AL._k, AL, land ? 2 : 1, lt >= 0 && lt < .49 ? fr : 0);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - 6 * px, base - px, 12 * px, 2 * px);
      if (a.hp <= 0) { ctx.save(); ctx.globalAlpha = .45; ctx.translate(x, base); ctx.rotate(-Math.PI / 2); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, -img.width / 2 * px, -img.height * px, img.width * px, img.height * px); ctx.restore(); }
      else { if (act) { ctx.fillStyle = `rgba(255,230,160,${.25 + .15 * Math.sin(R.t * 6)})`; ctx.fillRect(x - 8 * px, base - px, 16 * px, 2 * px); } blit(img, land ? x + lunge : x, land ? base : base - lunge, px, false); }
    });
    if (B.pick) B.enemies.forEach(e => { if (e.hp > 0) {
      const base = e.y + e.size * .5; ctx.fillStyle = `rgba(242,196,109,${.6 + .4 * Math.sin(R.t * 6)})`; const w = 16 * px; ctx.fillRect(e.x - w / 2, base + px, w, 2 * px); ctx.fillRect(e.x - w / 2, base - 2 * px, 2 * px, 3 * px); ctx.fillRect(e.x + w / 2 - 2 * px, base - 2 * px, 2 * px, 3 * px);
      const ay = Math.round(barTop(e) - 14 + 3 * Math.sin(R.t * 6)), s2 = Math.max(3, px * 2); ctx.fillStyle = '#f2c46d'; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x - s2 * 1.6, ay - s2 * 1.4); ctx.lineTo(e.x + s2 * 1.6, ay - s2 * 1.4); ctx.lineTo(e.x, ay + s2 * .4); ctx.closePath(); ctx.stroke(); ctx.fill();
    } });
    updEnemyBars();
  }
  function buildBattleUI() {
    const bt = $('bt'); bt.innerHTML = `<button class="autoB" id="autoB">AUTO</button><div class="blog" id="blog"></div><div class="ebars" id="ebars"></div><div class="acts" id="acts"></div><div class="party" id="pcs"></div>`;
    $('autoB').onclick = () => { if (!B) return; B.auto = !B.auto; $('autoB').classList.toggle('on', B.auto); if (B.auto && B.waiting) B.waiting(null); };
    $('ebars').innerHTML = B.enemies.map((e, i) => `<div class="eb" id="eb${i}"><div>${e.name}</div><div class="bar"><i></i></div><div class="st"></div></div>`).join('');
    B.enemies.forEach((e, i) => { const d = $('eb' + i); d.style.left = e.x + 'px'; d.style.top = barTop(e) + 'px'; d.style.width = ebW(); d.style.pointerEvents = 'auto'; d.onclick = () => B.pick && B.pick(e); });
    cv.onclick = ev => { if (!B || !B.pick) return; const t = B.enemies.filter(e => e.hp > 0).sort((a, b) => Math.hypot(a.x - ev.clientX, a.y - ev.clientY) - Math.hypot(b.x - ev.clientX, b.y - ev.clientY))[0]; if (t && Math.hypot(t.x - ev.clientX, t.y - ev.clientY) < t.size) B.pick(t); };
    updParty();
  }
  function updEnemyBars() { if (!B) return; B.enemies.forEach((e, i) => { const d = $('eb' + i); if (!d) return; d.style.opacity = e.hp > 0 ? 1 : 0; d.querySelector('i').style.width = (100 * e.hp / e.maxhp) + '%'; const st = []; if (e.st.poison) st.push('☠'); if (e.st.stun) st.push('✧stordito'); if (e.st.blind) st.push('◌accecato'); if (e.charging) st.push('⚠ CARICA'); if (e.buf.def) st.push('🛡'); d.querySelector('.st').textContent = st.join(' '); }); }
  function updParty(act) {
    if (!B || !$('pcs')) return;
    $('pcs').innerHTML = B.allies.map(a => `<div class="pc ${a === act ? 'act' : ''} ${a.hp <= 0 ? 'ko' : ''}" id="pc_${a.id}"><div class="n"><span>${a.name}</span></div><div class="bar"><i style="width:${100 * a.hp / a.maxhp}%"></i></div><div class="v">${Math.ceil(a.hp)}/${a.maxhp}</div><div class="bar mp"><i style="width:${100 * a.mp / a.maxmp}%"></i></div><div class="v">${Math.floor(a.mp)} ✦ ${[a.st.poison ? '☠' : '', a.st.stun ? '✧' : '', a.buf.evade ? '≋' : '', a.buf.atk ? '⚔↑' : '', a.buf.def ? '🛡' : '', a.buf.protectBy ? '⛨' : '', a.buf.turret ? '⚙' : ''].join('')}</div></div>`).join('');
  }
  function log(t) { const b = $('blog'); if (b) b.innerHTML = t; }
  function allyPos(a) { if (a.sx) return [a.sx, a.sy]; const d = $('pc_' + a.id); if (!d) return [W / 2, H - 80]; const r = d.getBoundingClientRect(); return [r.left + r.width / 2, r.top]; }
  const alive = arr => arr.filter(u => u.hp > 0);
  const STALE = {}; // battaglia chiusa (caricamento, titolo) mentre un'azione era in corso
  const bw = (b0, ms) => wait(ms).then(() => { if (B !== b0 || !B) throw STALE; });
  async function battleLoop() {
    const b0 = B; if (!b0) return;
    try { await battleRounds(b0); } catch (x) { if (x !== STALE) throw x; }
  }
  async function battleRounds(b0) {
    while (B === b0 && !B.over) {
      B.round++;
      const order = [...alive(B.allies), ...alive(B.enemies)].sort((a, b) => (b.spd + rnd(0, 4)) - (a.spd + rnd(0, 4)));
      for (const u of order) {
        if (B !== b0 || B.over) return;
        if (u.hp <= 0) continue;
        // start-of-turn effects
        for (const k of Object.keys(u.buf)) if (typeof u.buf[k] === 'number' && k !== 'shadow') { u.buf[k]--; if (u.buf[k] <= 0) delete u.buf[k]; }
        if (u.st.poison) { const d = Math.max(1, Math.round(u.maxhp * .06)); u.hp = Math.max(1, u.hp - d); popAt(u, '-' + d, '#a3e635'); u.st.poison--; if (!u.st.poison) delete u.st.poison; await wait(300); }
        if (u.st.stun) { delete u.st.stun; log(`${u.name} è stordito!`); await wait(700); continue; }
        if (u.ally) {
          if (u.buf.turret) { const t = pickRand(alive(B.enemies)); if (t) { await wait(200); dealDmg(u, t, u.mag * .9, 'mag'); log('⚙ La torretta di Otto spara!'); await wait(500); if (checkEnd()) return; } }
          updParty(u); B.actor = u; alive(B.enemies).forEach(x => { if (x.charging) x.armed = 1; }); // il colpo caricato parte solo dopo che il giocatore ha potuto reagire
          const act = await allyTurn(u); if (B !== b0 || B.over) return;
          await doAction(u, act);
        } else { B.actor = null; await enemyTurn(u); }
        updParty(); if (checkEnd()) return;
        await wait((B.auto ? 150 : 250) + (B.hold || 0)); if (B) B.hold = 0;
      }
    }
  }
  function popAt(u, txt, col, big) { u.popN = ((u.popN || 0) + 1) % 3; const dx = [0, 10, -10][u.popN]; if (u.ally) { const [x, y] = allyPos(u); pop(x + dx, y, txt, col, big); } else pop(u.x + dx, u.y - u.size * .3, txt, col, big); }
  const pickRand = arr => arr[Math.floor(Math.random() * arr.length)];
  function allyTurn(u) {
    if (B.auto) return Promise.resolve(autoAction(u));
    return new Promise(res => {
      B.waiting = r => { B.waiting = null; B.pick = null; $('acts').innerHTML = ''; res(r || autoAction(u)); };
      const acts = $('acts'); log(`Turno di <b>${u.name}</b>`);
      const main = () => {
        B.pick = null; const sk = SKILLS[u.id].filter(s => s.lv <= S.lv);
        acts.innerHTML = `<button id="aA">⚔ Attacca<small>Colpo base</small></button><button id="aS">✦ Tecniche<small>${Math.floor(u.mp)} Etere</small></button><button id="aI">✚ Oggetti<small>${Object.values(S.items).reduce((a, b) => a + b, 0)} disponibili</small></button><button id="aD">🛡 Difendi<small>Danni dimezzati, +Etere</small></button>`;
        $('aA').onclick = () => target('enemy', t => B.waiting({ k: 'atk', t }));
        $('aS').onclick = () => { acts.innerHTML = sk.map((s, i) => `<button data-i="${i}" ${u.mp < s.mp ? 'disabled' : ''}>${s.n}<small>${s.mp} ✦ · ${s.d}</small></button>`).join('') + `<button class="full" id="bk">← Indietro</button>`; acts.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const s = sk[+b.dataset.i]; target(s.t, t => B.waiting({ k: 'skill', s, t })); }); $('bk').onclick = main; };
        $('aI').onclick = () => { const ks = Object.keys(S.items).filter(k => S.items[k] > 0); acts.innerHTML = ks.map(k => `<button data-k="${k}">${ITEMS[k].name} ×${S.items[k]}<small>${ITEMS[k].desc}</small></button>`).join('') + `<button class="full" id="bk">← Indietro</button>`; acts.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; target(ITEMS[k].t, t => B.waiting({ k: 'item', it: k, t })); }); $('bk').onclick = main; };
        $('aD').onclick = () => B.waiting({ k: 'def' });
      };
      const target = (t, cb) => {
        AUDIO.sfx('select');
        if (t === 'enemies' || t === 'allies' || t === 'self' || t === 'rand3' || t === 'party') return cb(null);
        if (t === 'enemy') { const es = alive(B.enemies); if (es.length === 1) return cb(es[0]); log('Scegli un bersaglio'); acts.innerHTML = es.map((e, i) => `<button data-i="${i}">${e.name}<small>${Math.ceil(e.hp)}/${e.maxhp}</small></button>`).join('') + `<button class="full" id="bk">← Indietro</button>`; acts.querySelectorAll('[data-i]').forEach(b => b.onclick = () => cb(es[+b.dataset.i])); $('bk').onclick = main; B.pick = e => cb(e); return; }
        const pool = t === 'ko' ? B.allies.filter(a => a.hp <= 0) : alive(B.allies);
        if (!pool.length) { toast('Nessun bersaglio valido'); return main(); }
        acts.innerHTML = pool.map((a, i) => `<button data-i="${i}">${a.name}<small>${Math.ceil(a.hp)}/${a.maxhp}</small></button>`).join('') + `<button class="full" id="bk">← Indietro</button>`;
        acts.querySelectorAll('[data-i]').forEach(b => b.onclick = () => cb(pool[+b.dataset.i])); $('bk').onclick = main;
      };
      main();
    });
  }
  function autoAction(u) {
    const sk = SKILLS[u.id].filter(s => s.lv <= S.lv && u.mp >= s.mp);
    const hurt = alive(B.allies).filter(a => a.hp / a.maxhp < .4).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0];
    const heal = sk.find(s => s.fx.heal);
    if (hurt && heal) return { k: 'skill', s: heal, t: heal.t === 'ally' ? hurt : null };
    const ko = B.allies.find(a => a.hp <= 0); const rev = sk.find(s => s.fx.revive); if (ko && rev) return { k: 'skill', s: rev, t: ko };
    const es = alive(B.enemies); const tgt = es.sort((a, b) => a.hp - b.hp)[0];
    const dmg = sk.filter(s => (s.fx.atk || s.fx.mag) && (s.t === 'enemy' || s.t === 'enemies' || s.t === 'rand3'));
    if (dmg.length && u.mp > u.maxmp * .35 && Math.random() < .6) { const s = es.length > 1 ? (dmg.find(s => s.t !== 'enemy') || dmg[dmg.length - 1]) : dmg[dmg.length - 1]; return { k: 'skill', s, t: s.t === 'enemy' ? tgt : null }; }
    return { k: 'atk', t: tgt };
  }
  function dealDmg(src, tgt, power, kind = 'atk', o = {}) {
    if (tgt.hp <= 0) return 0;
    if (tgt.ally && tgt.buf.protectBy) { const p = B.allies.find(a => a.id === 'bram' && a.hp > 0); if (p && p !== tgt) { tgt = p; power *= .6; } }
    const evade = (tgt.buf.evade ? .5 : 0) + (tgt.buf.counter ? .35 : 0) + (tgt.buf.shadowEv ? .6 : 0);
    if ((!src.ally && src.st.blind && Math.random() < (src.boss ? .25 : .5)) || Math.random() < evade) { popAt(tgt, 'Mancato', '#ccc'); if (src.st.blind) delete src.st.blind; if (tgt.buf.counter && !src.ally) { setTimeout(() => { dealDmg(tgt, src, tgt.atk * 1.2); log(`${tgt.name} contrattacca!`); }, 250); } return 0; }
    let def = kind === 'mag' ? tgt.def * .3 : tgt.def * .5; if (tgt.buf.def) def *= 1.5;
    let d = power * 1.5 - def; if (src.buf && src.buf.atk && kind === 'atk') d *= 1.3;
    if (src.ally && src.id === 'mira' && S.flags.dark >= 8) d *= 1.2;
    let crit = Math.random() < (o.crit || .07); if (src.buf && src.buf.shadow) { crit = true; delete src.buf.shadow; }
    if (crit) d *= 1.7; if (tgt.defending) d *= .5;
    d = Math.max(1, Math.round(d * rnd(.9, 1.1)));
    tgt.hp = Math.max(0, tgt.hp - d);
    if (!tgt.ally) { tgt.hurt = 1; tgt.hitT = R.t; if (!RM) R.freeze = Math.max(R.freeze, crit ? .11 : .07); R.shake = Math.max(R.shake, crit ? .35 : .18); }
    else R.shake = Math.max(R.shake, crit ? .5 : .35);
    if (tgt.hp <= 0 && !tgt.ally) { tgt.charging = false; const px = Math.max(2, Math.round(Math.min(W, H) / 130)), by = tgt.y + tgt.size * .2; for (let i = 0; i < 12; i++) R.parts.push({ x: tgt.x + rnd(-14, 14), y: by + rnd(-20, 10), vx: rnd(-120, 120), vy: rnd(-260, -80), s: px * (1 + (i % 2)), c: i % 3 ? (tgt.color || '#ff6a6a') : '#fff4d6', t: 0, life: rnd(.5, .8) }); }
    popAt(tgt, (crit ? '✦' : '') + d, tgt.ally ? '#ff8a8a' : crit ? '#ffe066' : '#fff', crit);
    AUDIO.sfx(crit ? 'crit' : 'hit');
    if (tgt.hp <= 0) { if (!tgt.ally) AUDIO.sfx('enemyDie'); else log(`${tgt.name} è a terra!`); }
    return d;
  }
  function healU(u, amt, src) { if (u.hp <= 0) return; if (src && src.id === 'mira' && S.flags.dark >= 8) amt *= .8; amt = Math.round(amt); u.hp = Math.min(u.maxhp, u.hp + amt); popAt(u, '+' + amt, '#7dffa0'); }
  async function doAction(u, a) {
    const b0 = B;
    u.defending = false;
    if (a.k === 'def') { u.defending = true; u.mp = Math.min(u.maxmp, u.mp + u.maxmp * .12); log(`${u.name} si difende`); AUDIO.sfx('select'); await bw(b0, 400); return; }
    if (a.k === 'atk') { const t = a.t && a.t.hp > 0 ? a.t : pickRand(alive(B.enemies)); log(`${u.name} attacca`); AUDIO.sfx('swing'); B.lungeT0 = R.t; await bw(b0, LUNGE_HIT * 1000); dealDmg(u, t, u.atk); await bw(b0, 450); return; }
    if (a.k === 'item') {
      const it = a.it; S.items[it]--; const st = ITEMS[it]; log(`${u.name} usa ${st.name}`); AUDIO.sfx('heal');
      if (it === 'tonico') healU(a.t, a.t.maxhp * .5);
      if (it === 'etere') { a.t.mp = Math.min(a.t.maxmp, a.t.mp + a.t.maxmp * .5); popAt(a.t, '+✦', '#8ab4ff'); }
      if (it === 'fenice') { a.t.hp = Math.round(a.t.maxhp * .5); a.t.st = {}; popAt(a.t, 'Rianimato', '#ffe066'); }
      if (it === 'te') alive(B.allies).forEach(x => { healU(x, x.maxhp * .35); x.st = {}; });
      if (it === 'bomba') { R.flash = .5; R.flashCol = '#ffb04a'; AUDIO.sfx('explosion'); alive(B.enemies).forEach(e => { e.hp = Math.max(0, e.hp - (30 + 12 * S.lv)); e.hurt = 1; e.hitT = R.t; popAt(e, 30 + 12 * S.lv, '#ffb04a'); if (e.hp <= 0) { e.charging = false; AUDIO.sfx('enemyDie'); } }); R.shake = Math.max(R.shake, .4); }
      await bw(b0, 600); return;
    }
    const s = a.s, fx = s.fx; u.mp -= s.mp; log(`${u.name}: <b>${s.n}</b>`); AUDIO.sfx(fx.heal || fx.revive ? 'heal' : 'magic');
    R.flash = .25; R.flashCol = ART.LOOK[u.id]?.rim || '#fff';
    if (['enemy', 'enemies', 'rand3'].includes(s.t)) { B.lungeT0 = R.t; await bw(b0, LUNGE_HIT * 1000); } else await bw(b0, 250); // affondo solo per le tecniche offensive
    const es = alive(B.enemies);
    const pw = fx.mag ? u.mag * fx.mag : u.atk * (fx.atk || 1); const kind = fx.mag ? 'mag' : 'atk';
    if (s.t === 'enemy') { const t = a.t && a.t.hp > 0 ? a.t : pickRand(es); let p = pw; if (fx.exec && t.hp / t.maxhp < .3) p *= 2; dealDmg(u, t, p, kind, { crit: fx.crit }); if (fx.blind && Math.random() < fx.blind * (t.boss ? .5 : 1)) t.st.blind = 1; if (fx.stun && Math.random() < fx.stun && !t.boss) t.st.stun = 1; if (fx.poison) t.st.poison = 3; if (fx.steal) { if (Math.random() < .6) { const m = 10 + S.lv * 4; S.money += m; popAt(t, `+${m} Lumen`, '#ffe066'); } else { const it = pickRand(['tonico', 'etere', 'tonico', 'bomba']); S.items[it] = (S.items[it] || 0) + 1; toast(`Rubato: ${ITEMS[it].name}`); } } }
    else if (s.t === 'enemies') { R.shake = .4; es.forEach(t => dealDmg(u, t, pw, kind)); }
    else if (s.t === 'rand3') { for (let i = 0; i < 3; i++) { const t = pickRand(alive(B.enemies)); if (!t) break; dealDmg(u, t, pw, kind); await bw(b0, 220); } }
    else if (s.t === 'ally' && fx.heal) healU(a.t, u.mag * fx.heal + 10, u);
    else if (s.t === 'allies' && fx.heal) alive(B.allies).forEach(x => healU(x, u.mag * fx.heal + 8, u));
    else if (s.t === 'allies' && fx.buff) alive(B.allies).forEach(x => { x.buf[fx.buff] = 3; popAt(x, { atk: 'ATT ↑', def: 'DIF ↑', evade: 'Bruma' }[fx.buff], '#ffe066'); });
    else if (s.t === 'ally' && fx.protect) { a.t.buf.protectBy = 2; popAt(a.t, 'Protetto', '#9fd8ff'); }
    else if (s.t === 'ko') { a.t.hp = Math.round(a.t.maxhp * fx.revive); a.t.st = {}; popAt(a.t, 'Rianimato', '#ffe066'); }
    else if (s.t === 'self') { if (fx.counter) { u.buf.counter = 2; popAt(u, 'Postura', '#ffe066'); } if (fx.turret) { u.buf.turret = 3; popAt(u, 'Torretta!', '#ffe066'); } if (fx.shadow) { u.buf.shadow = 1; u.buf.shadowEv = 2; popAt(u, 'Ombra', '#c08aff'); } }
    await bw(b0, 550);
  }
  async function enemyTurn(e) {
    const b0 = B;
    const targets = alive(B.allies); if (!targets.length) return;
    const actions = e.boss && e.hp < e.maxhp * .5 ? 2 : 1;
    for (let k = 0; k < actions; k++) {
      if (B.over || e.hp <= 0) return;
      const tg = alive(B.allies); if (!tg.length) return;
      const t = pickRand(tg);
      if (e.charging && !e.armed) { log(`<b>${e.name}</b> continua a caricare…`); await bw(b0, 500); return; }
      if (e.charging) { e.charging = false; e.armed = 0; log(`<b>${e.name}</b> scatena il colpo caricato!`); e.lungeT0 = R.t; await bw(b0, LUNGE_HIT * 1000); R.flash = .5; R.flashCol = '#ff4a2a'; AUDIO.sfx('explosion'); await bw(b0, 100); dealDmg(e, t, e.atk * 2.2); updParty(); await bw(b0, 700); continue; }
      let sk = pickRand(e.skills);
      if (sk === 'heal' && e.hp > e.maxhp * .6) sk = 'strike';
      if (sk === 'guard' && e.buf.def) sk = 'strike';
      const nm = { strike: 'attacca', heavy: 'sferra un colpo pesante', multi: 'colpisce a raffica', sweep: 'attacca tutto il gruppo', drain: 'prosciuga energia', poison: 'avvelena', stun: 'tenta di stordire', heal: 'si rigenera', guard: 'si protegge', charge: 'sta caricando un colpo devastante! (Difendi dimezza il danno)' }[sk];
      log(`<b>${e.name}</b> ${nm}`); await bw(b0, 150);
      if (!['heal', 'guard', 'charge'].includes(sk)) { e.lungeT0 = R.t; await bw(b0, LUNGE_HIT * 1000); } else await bw(b0, 200);
      switch (sk) {
        case 'strike': dealDmg(e, t, e.atk); break;
        case 'heavy': R.shake = .5; dealDmg(e, t, e.atk * 1.6); break;
        case 'multi': dealDmg(e, t, e.atk * .6); await bw(b0, 200); dealDmg(e, pickRand(alive(B.allies)) || t, e.atk * .6); break;
        case 'sweep': R.shake = .6; alive(B.allies).forEach(a => dealDmg(e, a, e.atk * .65)); break;
        case 'drain': { const d = dealDmg(e, t, e.mag * .9, 'mag'); if (e.hp > 0) e.hp = Math.min(e.maxhp, e.hp + d * .5); break; }
        case 'poison': if (dealDmg(e, t, e.atk * .6)) t.st.poison = 3; break;
        case 'stun': if (dealDmg(e, t, e.atk * .8) && Math.random() < .3) { t.st.stun = 1; popAt(t, 'Stordito', '#ffe066'); } break;
        case 'heal': { const amt = e.maxhp * .22; e.hp = Math.min(e.maxhp, e.hp + amt); popAt(e, '+' + Math.round(amt), '#7dffa0'); AUDIO.sfx('heal'); break; }
        case 'guard': e.buf.def = 2; popAt(e, 'DIF ↑', '#9fd8ff'); break;
        case 'charge': e.charging = true; AUDIO.sfx('alarm'); updParty(); await bw(b0, 420); return; // il colpo arriva al turno dopo: il giocatore deve poter reagire
      }
      updParty(); await bw(b0, 420);
    }
  }
  // seconda fase: un nemico con phase2 non muore al primo colpo fatale, si rialza trasformato
  function phaseShift() {
    const e = B.enemies.find(x => x.hp <= 0 && !x.phased && ENEMIES[x.key]?.phase2); if (!e) return false;
    const p = ENEMIES[e.key].phase2; e.phased = true;
    e.hp = Math.round(e.maxhp * (p.hp || .4)); e.dead = 0; e.riseT = R.t; B.hold = 1500; e.st = {}; e.buf = {}; e.charging = false; e.armed = 0;
    if (p.skills) e.skills = p.skills; if (p.color) e.color = p.color; if (p.look) { e.look = p.look; e.skin = p.skin; } if (p.atk) { e.atk *= p.atk; e.mag *= p.atk; }
    if (p.name) { e.name = p.name; const d = $('eb' + B.enemies.indexOf(e)); if (d) d.firstElementChild.textContent = p.name; }
    R.flash = .8; R.flashCol = p.flash || '#b04aff'; R.shake = .8; AUDIO.sfx('explosion');
    popAt(e, p.pop || 'Si rialza!', '#ff6af0'); log(p.line || `<b>${e.name}</b> si rialza!`); updEnemyBars();
    return true;
  }
  function checkEnd() {
    if (!B) return true;
    if (!alive(B.enemies).length && phaseShift()) return false;
    if (!alive(B.enemies).length) { finishBattle(true); return true; }
    if (!alive(B.allies).length) { finishBattle(false); return true; }
    return false;
  }
  async function finishBattle(win) {
    B.over = true; B.pick = null; $('acts').innerHTML = '';
    const b = B;
    await wait(RM ? 250 : win ? 800 : 650); // lascia vedere il colpo finale e la caduta prima del riepilogo
    if (B !== b) return;
    if (win) {
      AUDIO.sfx('victory');
      S.won = S.won || {}; const reps = b.repeat ? S.won[b.bid] || 0 : 0; if (b.repeat) S.won[b.bid] = reps + 1; // le ronde ripetibili rendono poco dopo la prima vittoria
      const xp = b.enemies.reduce((a, e) => a + e.xp, 0), money = Math.round(b.enemies.reduce((a, e) => a + e.money, 0) * (reps ? .3 : 1));
      const bonus = b.enemies[0] && b.enemies[0].lv > S.lv ? 1.4 : 1;
      // persist hp/mp
      b.allies.forEach(a => { S.hp[a.id] = Math.max(1, Math.round(a.hp + (S.diff === 'story' ? a.maxhp : a.maxhp * (S.diff === 'hard' ? .1 : .25)))); S.mp[a.id] = Math.round(Math.min(a.maxmp, a.mp + a.maxmp * (S.diff === 'hard' ? .15 : .25))); if (S.hp[a.id] > a.maxhp) S.hp[a.id] = a.maxhp; });
      if (b.storyTemp) { S.diff = tempBack(b); setTimeout(() => toast(`Di nuovo in modalità ${DIFF_N[S.diff]} (cambiabile in Opzioni)`), 600); }
      S.money += money; const lv0 = S.lv, xp0 = 100 * S.xp / xpNeed(S.lv); gainXp(Math.round(xp * bonus));
      let drop = ''; if (Math.random() < (reps ? .1 : .3)) { const it = pickRand(['tonico', 'tonico', 'etere', 'bomba', 'fenice']); S.items[it] = (S.items[it] || 0) + 1; drop = `<br>Trovato: <b>${ITEMS[it].name}</b>`; }
      if (S.lv > lv0) AUDIO.sfx('levelup');
      const o = overlay(`<div class="vict endbox"><h1>Vittoria!</h1><div class="card" style="text-align:center">+${Math.round(xp * bonus)} XP · +${money} Lumen${drop}${S.lv > lv0 ? `<br><b style="font-size:20px">✦ Livello ${S.lv}! ✦</b>` : ''}<div class="bar xp" style="margin-top:10px"><i id="vxp" style="width:${S.lv > lv0 ? 0 : xp0}%"></i></div></div><button class="btn" id="vk">Continua</button></div>`);
      o.style.background = 'rgba(4,3,12,.6)'; setTimeout(() => { const x = $('vxp'); if (x) { x.style.transition = 'width .7s cubic-bezier(.2,.8,.2,1)'; x.style.width = (100 * S.xp / xpNeed(S.lv)) + '%'; } }, 380);
      await new Promise(r => $('vk').onclick = r);
      closeOverlay(); R.mode = 'scene'; B = null; cv.onclick = null; AUDIO.play(b.prevMusic); b.resolve('win');
    } else {
      const o = overlay(`<div class="defeat endbox"><h1>Sconfitta</h1><div class="card">La notte si richiude su di voi... ma il viaggio non è finito.</div><button class="btn" id="rt">Riprova</button><button class="btn small" id="rte">Riprova (modalità Storia)</button>${b.canLose ? '<button class="btn small" id="rtx">Ritirati</button>' : ''}</div>`);
      const retry = (st) => { closeOverlay(); S.hp = b.pre.hp; S.mp = b.pre.mp; S.items = b.pre.items; B = null; battleStoryTemp = st || false; battle(b.bid, b.canLose, b.repeat).then(b.resolve); battleStoryTemp = false; };
      $('rt').onclick = () => { if (b.storyTemp) S.diff = tempBack(b); retry(false); }; $('rte').onclick = () => { const t = b.storyTemp || (S.diff !== 'story' && S.diff); S.diff = 'story'; toast('Modalità Storia per questo scontro'); retry(t); };
      if (b.canLose) $('rtx').onclick = async () => { if (b.retreating) return; b.retreating = true; if (!(await ask('Ritirarti? La storia proseguirà da questa sconfitta, e può cambiare il finale.'))) { b.retreating = false; return; } if (b.storyTemp) S.diff = tempBack(b); closeOverlay(); S.hp = b.pre.hp; S.mp = b.pre.mp; S.party.forEach(id => { if (!(S.hp[id] > 0)) S.hp[id] = 1; }); B = null; cv.onclick = null; AUDIO.play(b.prevMusic); b.resolve('lose'); };
    }
  }

  // ---------- endings ----------
  async function showEnding(id) {
    P.endings[id] = { at: Date.now(), lv: S.lv }; saveP(); LS.set('ng_base', { lv: S.lv, items: clone(S.items), money: S.money, ng: S.ng || 0 }); LS.set('save_auto', null); S.ended = true;
    R.portrait = null; show('tb', false); R.mode = 'scene'; setTop();
    await playCine('end_' + id);
    const n = Object.keys(P.endings).length;
    await titleCard(ENDINGS[id] || id, `Finale ${n} di 7 scoperti`, 'Fine');
    const h = Math.floor(S.time / 3600), m = Math.floor(S.time / 60) % 60;
    const o = overlay(`<h1>${ENDINGS[id]}</h1><div class="card" style="text-align:center">Tempo di gioco: <b>${h}h ${m}m</b> · Livello ${S.lv}<br>Finali scoperti: <b>${n}/7</b></div>
      <div class="card"><b>Grazie per aver viaggiato sulla Libellula.</b><br><br>Ogni scelta cambia la rotta: prova a risparmiare chi hai condannato, a fidarti di chi hai respinto, o a cedere all'oscurità. Con <i>Nuova Partita+</i> mantieni livello e oggetti, e il pulsante SALTA scorre il testo già letto.</div>
      <h3>Finali</h3>${endList(id)}
      <button class="btn" id="eg">Torna al titolo</button>`);
    $('eg').onclick = () => { closeOverlay(); titleScreen(); };
  }

  // ---------- menus ----------
  $('menuBtn').onclick = () => { if (performance.now() - (ROOMS.level?.bigClosedAt || 0) < 450) return; AUDIO.sfx('select'); openMenu('gruppo'); };
  function openMenu(tab) {
    const tabs = { mappa: 'Mondo', gruppo: 'Gruppo', legami: 'Legami', oggetti: 'Oggetti', codex: 'Codex', salva: 'Salva/Carica', opzioni: 'Opzioni' };
    if (tab === 'mappa') { closeOverlay(); showWorld(S.ch, S.ch, false); return; }
    const body = { gruppo: menuParty, legami: menuBonds, oggetti: menuItems, codex: menuCodex, salva: menuSave, opzioni: menuOptions }[tab]();
    const o = overlay(`<div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${v}</button>`).join('')}</div>${body}<button class="btn" id="mx">Chiudi</button><button class="btn small" id="mtitle">Torna al titolo</button>`, true);
    o.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { AUDIO.sfx('select'); openMenu(b.dataset.t); });
    $('mx').onclick = () => { closeOverlay(); if (R.mode === 'map') renderMapNodes(); };
    $('mtitle').onclick = async () => { if (await ask('Tornare al titolo? Il gioco ha salvato automaticamente all\'inizio della scena.')) { runId++; closeOverlay(); titleScreen(); } };
    bindMenu(tab, o);
  }
  function menuParty() {
    const h = Math.floor(S.time / 3600), m = Math.floor(S.time / 60) % 60;
    return `<h1>Gruppo</h1><div class="card"><div class="row"><span>Livello <b>${S.lv}</b></span><span>${S.money} Lumen</span><span>${h}h ${m}m</span></div><div class="bar xp"><i style="width:${100 * S.xp / xpNeed(S.lv)}%"></i></div><small>XP ${S.xp}/${xpNeed(S.lv)}</small></div>` +
      S.party.map(id => { const s = stats(id); const act = S.active.includes(id); return `<div class="card"><div class="row"><b>${NAMES[id]}</b>${id === 'mira' ? '<small>capitana</small>' : `<button class="btn small" style="width:auto;padding:6px 12px;margin:0" data-act="${id}">${act ? 'In squadra ✓' : 'In riserva · aggiungi'}</button>`}</div><div class="bar"><i style="width:${100 * (S.hp[id] ?? s.hp) / s.hp}%"></i></div><small>Salute&nbsp;${S.hp[id] ?? s.hp}/${s.hp} · Etere&nbsp;${S.mp[id] ?? s.mp}/${s.mp} · Att&nbsp;${s.atk} · Dif&nbsp;${s.def} · Mag&nbsp;${s.mag} · Vel&nbsp;${s.spd}</small><br><small style="color:var(--dim)">${SKILLS[id].map(k => k.lv <= S.lv ? k.n : `🔒 ${k.n} (liv.${k.lv})`).join(' · ')}</small></div>`; }).join('') +
      `<div class="small-note">Massimo 4 in squadra durante i combattimenti.</div>`;
  }
  const BIO = { kai: 'Rōnin di Akatsuki. Lingua tagliente, lama più tagliente.', otto: 'Meccanica geniale, ex-ingegnera dell\'Armata.', bram: 'Automa guardiano del Giardino dei Giganti.', nuvola: 'Bambina-spirito fatta di nube.', sable: 'Ladra elegante. Non fidarti. O forse sì.' };
  function menuBonds() {
    const ids = ['kai', 'otto', 'bram', 'nuvola', 'sable'].filter(id => S.met[id]);
    return `<h1>Legami</h1>` + (ids.length ? ids.map(id => { const v = Math.max(0, Math.min(10, (S.aff[id] || 0) / 4)); /* le affinità della storia arrivano a ~40: 5 cuori = 40 */ return `<div class="card"><div class="row"><b>${NAMES[id]}${id === 'kai' && (S.aff[id] || 0) >= DEEP ? ' <span style="color:#ffd27a;font-weight:normal">✦ profondo</span>' : ''}</b><span class="hearts">${'♥'.repeat(Math.round(v / 2))}${'♡'.repeat(5 - Math.round(v / 2))}</span></div><small>${BIO[id]}${S.party.includes(id) ? '' : ' <i>(non è con voi)</i>'}</small></div>`; }).join('') : '<div class="card">Nessun legame... ancora.</div>') +
      (S.flags.dark ? `<div class="card"><div class="row"><b style="color:#c08aff">Oscurità</b><span style="color:#c08aff">${'◆'.repeat(Math.min(10, S.flags.dark))}</span></div><small>Le scelte crudeli lasciano un segno.</small></div>` : '');
  }
  function menuItems() {
    const ks = Object.keys(S.items).filter(k => S.items[k] > 0);
    return `<h1>Oggetti</h1>` + (ks.length ? ks.map(k => `<div class="card"><div class="row"><div><b>${ITEMS[k].name}</b> ×${S.items[k]}<br><small>${ITEMS[k].desc}</small></div>${['tonico', 'te', 'etere', 'fenice'].includes(k) ? `<button class="btn small" style="width:auto;padding:8px 12px;margin:0" data-use="${k}">Usa</button>` : ''}</div></div>`).join('') : '<div class="card">Borsa vuota.</div>');
  }
  function menuCodex() {
    const ks = Object.keys(LORE).filter(k => S.lore[k]);
    return `<h1>Codex</h1><div class="small-note">${ks.length}/${Object.keys(LORE).length} voci scoperte</div>` + ks.map(k => `<div class="card"><b>${LORE[k].title}</b><br>${LORE[k].text}</div>`).join('');
  }
  function menuSave() {
    let h = `<h1>Salva / Carica</h1>`;
    for (let i = 1; i <= 3; i++) { const d = LS.get('save_' + i, null); h += `<div class="card">${describeSave(d)}<div class="row" style="margin-top:8px"><button class="btn small" data-save="${i}">Salva qui</button><button class="btn small" data-load="${i}" ${d ? '' : 'disabled'}>Carica</button></div></div>`; }
    return h + `<div class="small-note">Il gioco salva anche automaticamente all'inizio di ogni scena.</div>`;
  }
  function menuOptions() {
    return `<h1>Opzioni</h1><div class="card">Velocità testo<input type="range" min="10" max="70" value="${P.set.speed}" id="oSp"></div><div class="card">Velocità Auto<input type="range" min=".5" max="2.5" step=".1" value="${P.set.auto}" id="oAu"></div><div class="card">Musica<input type="range" min="0" max="1" step=".05" value="${P.set.music}" id="oMu"></div><div class="card">Effetti<input type="range" min="0" max="1" step=".05" value="${P.set.sfx}" id="oSf"></div>
      ${S ? `<div class="card"><div class="row"><span>Difficoltà</span><button class="btn small" style="width:auto;margin:0;padding:8px 14px" id="oDf">${DIFF_N[S.diff] || 'Normale'}</button></div></div>` : ''}
      <div class="small-note">Se non senti audio su iPhone, controlla che l'interruttore silenzioso sia disattivato.</div>`;
  }
  function bindMenu(tab, o) {
    o.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { const id = b.dataset.act; if (S.active.includes(id)) S.active = S.active.filter(x => x !== id); else if (S.active.length < 4) S.active.push(id); else toast('Squadra piena (4)'); openMenu('gruppo'); });
    o.querySelectorAll('[data-use]').forEach(b => b.onclick = () => {
      const k = b.dataset.use; const tg = S.party;
      if (k === 'te') { tg.forEach(id => { const s = stats(id); S.hp[id] = Math.min(s.hp, (S.hp[id] ?? s.hp) + s.hp * .35 | 0); }); S.items[k]--; AUDIO.sfx('heal'); return openMenu('oggetti'); }
      const list = overlay(`<h1>Su chi?</h1>${tg.map(id => { const s = stats(id); return `<button class="btn" data-on="${id}">${NAMES[id]} — ${S.hp[id] ?? s.hp}/${s.hp} · ✦${S.mp[id] ?? s.mp}/${s.mp}</button>`; }).join('')}<button class="btn small" id="cx">Annulla</button>`);
      list.querySelectorAll('[data-on]').forEach(x => x.onclick = () => { const id = x.dataset.on, s = stats(id); if (k === 'tonico' || k === 'fenice') S.hp[id] = Math.min(s.hp, (S.hp[id] ?? s.hp) + s.hp * .5 | 0); if (k === 'etere') S.mp[id] = Math.min(s.mp, (S.mp[id] ?? s.mp) + s.mp * .5 | 0); S.items[k]--; AUDIO.sfx('heal'); openMenu('oggetti'); });
      $('cx').onclick = () => openMenu('oggetti');
    });
    o.querySelectorAll('[data-save]').forEach(b => b.onclick = async () => { const n = b.dataset.save; if (LS.get('save_' + n, null) && !(await ask(`Sovrascrivere lo slot ${n}?`))) return; saveSlot(n); openMenu('salva'); });
    o.querySelectorAll('[data-load]').forEach(b => b.onclick = async () => { const d = LS.get('save_' + b.dataset.load, null); if (d && await ask('Caricare questa partita?')) { runId++; loadState(d); } });
    bindOptions();
  }
  function bindOptions() {
    const sp = $('oSp'); if (!sp) return;
    sp.oninput = () => { P.set.speed = +sp.value; saveP(); };
    $('oAu').oninput = () => { P.set.auto = +$('oAu').value; saveP(); };
    $('oMu').oninput = () => { P.set.music = +$('oMu').value; AUDIO.setVol(P.set.music, P.set.sfx); saveP(); };
    $('oSf').oninput = () => { P.set.sfx = +$('oSf').value; AUDIO.setVol(P.set.music, P.set.sfx); AUDIO.sfx('select'); saveP(); };
    const df = $('oDf'); if (df) df.onclick = () => { const ls = hardOk() ? ['story', 'normal', 'hard'] : ['story', 'normal']; S.diff = ls[(ls.indexOf(S.diff) + 1) % ls.length]; df.textContent = DIFF_N[S.diff]; };
  }

  // ---------- title ----------
  function titleScreen() {
    runId++; cancelDialog(); R.mode = 'title'; B = null; cv.onclick = null; setTop(); show('tb', false); show('map', false); $('mapHead').innerHTML = ''; $('bt').innerHTML = ''; $('ch').innerHTML = ''; R.portrait = null; R.pShown = null; R.fadeTarget = 0;
    setBg('lutece_night'); AUDIO.play('title');
    const auto = LS.get('save_auto', null); const ends = Object.keys(P.endings).length;
    const o = $('ovl'); o.innerHTML = '';
    const d = el('div', '', `<div class="logo"><h1>ROTTA<br>D'AURORA</h1><p>Un viaggio verso l'alba</p></div><div class="menu">
      ${auto ? `<button class="btn" id="tCont">Continua<small>${contLine(auto)}</small></button>` : ''}
      <button class="btn" id="tNew">Nuova partita</button>
      ${ends ? `<button class="btn" id="tNg">Nuova Partita+ <small>(mantieni livello e oggetti)</small></button>` : ''}
      <button class="btn small" id="tLoad">Carica</button>
      ${ends && Object.keys(LS.get('chk', {})).some(k => CH[k]) ? '<button class="btn small" id="tChap">Scegli capitolo</button>' : ''}
      <button class="btn small" id="tExtra">Finali (${ends}/7) e Opzioni</button></div>`);
    d.id = 'title'; o.appendChild(d); offBadge();
    const go = fn => () => { AUDIO.init(); AUDIO.sfx('choice'); fn(); };
    if (auto) $('tCont').onclick = go(() => loadState(auto));
    $('tNew').onclick = go(async () => { if (auto && !(await ask('Iniziare una nuova partita? Il salvataggio automatico verrà sostituito (gli slot manuali restano).'))) return; newGame(); });
    if (ends) $('tNg').onclick = go(async () => { const base = LS.get('ng_base', null) || auto || LS.get('save_1', null); const hard = base ? await ask('Giocare la Nuova Partita+ in <b>Difficile</b>?<br><small>Nemici più forti, meno cure dopo ogni battaglia. Puoi cambiarla in Opzioni.</small>') : false; newGame(base ? { lv: Math.max(base.lv, 1), items: base.items, money: base.money, ng: base.ng || 0 } : null, hard); });
    $('tLoad').onclick = go(() => { let h = '<h1>Carica</h1>'; for (let i = 1; i <= 3; i++) { const sd = LS.get('save_' + i, null); h += `<div class="card">${describeSave(sd)}${sd ? `<button class="btn small" data-l="${i}">Carica</button>` : ''}</div>`; } const ov = overlay(h + '<button class="btn" id="lx">Indietro</button>'); ov.querySelectorAll('[data-l]').forEach(b => b.onclick = () => loadState(LS.get('save_' + b.dataset.l))); $('lx').onclick = titleScreen; });
    if ($('tChap')) $('tChap').onclick = go(() => {
      const ck = LS.get('chk', {}), ids = Object.keys(CH).filter(k => ck[k]).sort((a, b) => CH[a].num - CH[b].num);
      const ov = overlay(`<h1>Scegli capitolo</h1><div class="small-note" style="margin:-6px auto 12px">Riparti dall'inizio di un capitolo con il gruppo, il livello e le scelte che avevi l'ultima volta che ci sei arrivato.</div><div class="chapgrid">` + ids.map(k => `<button class="btn chap" data-c="${k}"><b class="n">${CH[k].num}</b><span class="t">${CH[k].title}</span><small>Liv. ${ck[k].lv} · ${new Date(ck[k].savedAt).toLocaleDateString('it-IT')}</small></button>`).join('') + '</div><button class="btn small" id="cx">Indietro</button>');
      ov.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
        const k = b.dataset.c;
        if (auto && !(await ask(`Ripartire dal <b>Capitolo ${CH[k].num} · ${CH[k].title}</b>?<br><small style="color:var(--dim)">Il salvataggio automatico verrà sostituito (gli slot manuali restano).</small>`))) return;
        const diff = S && S.diff, pv = Object.keys(CH).find(x => CH[x].num === CH[k].num - 1);
        S = Object.assign(fresh(), clone(ck[k])); delete S.ended; S.snap = null; if (diff) S.diff = diff; S.ch = pv || null; closeOverlay(); LOG.length = 0; AUDIO.sfx('choice'); startChapter(k);
      });
      $('cx').onclick = titleScreen;
    });
    $('tExtra').onclick = go(() => { const ov = overlay(`<h1>Finali</h1>${endList()}${menuOptions()}<button class="btn" id="ex">Indietro</button>`); bindOptions(); $('ex').onclick = titleScreen; });
  }
  // stato offline (dal service worker)
  let OFF = null;
  function offBadge() {
    const t = document.querySelector('#title .menu'); if (!t || location.protocol !== 'https:') return;
    let b = document.getElementById('offB'); if (!b) { b = el('div', ''); b.id = 'offB'; t.appendChild(b); }
    b.textContent = !OFF ? 'Preparazione per l\'offline…' : OFF.err ? 'Offline non disponibile' : OFF.cached >= OFF.total ? '✓ Pronto per giocare offline' : `Download per l'offline: ${OFF.cached}/${OFF.total}`;
    b.style.cssText = 'font-size:12px;text-align:center;margin-top:6px;color:' + (OFF && !OFF.err && OFF.cached >= OFF.total ? '#8fe3b0' : 'var(--dim)');
  }
  const DIFF_N = { story: 'Storia (facile)', normal: 'Normale', hard: 'Difficile' };
  const hardOk = () => !!(S && S.ng) || Object.keys(P.endings || {}).length > 0; // Difficile si sblocca dopo il primo finale
  function newGame(ng, hard) {
    S = fresh(); if (ng) { S.lv = ng.lv; S.items = Object.assign({}, ng.items); S.money = ng.money; S.ng = Math.min(3, (ng.ng || 0) + 1); if (hard) S.diff = 'hard'; }
    healAll(); closeOverlay(); LOG.length = 0;
    startChapter('c1');
  }

  // avviso discreto: la versione nuova è già scaricata, il tasto salva e ricarica
  function offerUpdate() {
    if (R.mode === 'title' || $('upd')) return;
    if (R.mode === 'battle' || R.mode === 'cine') { setTimeout(offerUpdate, 3000); return; } // mai a metà battaglia o cinematica
    const d = el('div', '', `<span>Nuova versione pronta</span><button>Aggiorna</button>`); d.id = 'upd'; d.setAttribute('role', 'status');
    d.querySelector('button').onclick = () => { autosave(); location.reload(); };
    document.getElementById('app').appendChild(d);
  }
  function boot() {
    addEventListener('resize', () => setTimeout(resize, 100)); resize();
    AUDIO.setVol(P.set.music, P.set.sfx);
    const d = el('div', '', `<div class="logo"><h1>ROTTA<br>D'AURORA</h1><p>Un viaggio verso l'alba</p></div><div class="tap">TOCCA PER INIZIARE</div>`); d.id = 'title';
    setBg('lutece_night'); requestAnimationFrame(frame);
    $('ovl').appendChild(d); d.onclick = () => { AUDIO.init(); AUDIO.play('title'); titleScreen(); };
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'status') { OFF = e.data; offBadge(); } });
      const ask = () => navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage('status'));
      navigator.serviceWorker.register('sw.js').then(reg => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'redundant' && !navigator.serviceWorker.controller) { OFF = { err: 1 }; offBadge(); } }); return ask(); }).catch(() => { OFF = { err: 1 }; offBadge(); });
      // aggiornamento: se c'era già una versione, ricarica appena sei al titolo (mai a metà partita)
      let had = !!navigator.serviceWorker.controller, going = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        ask(); if (!had) { had = true; return; } if (going) return; going = true; autosave();
        const go = () => { if (R.mode === 'title') location.reload(); else setTimeout(go, 3000); }; go();
        offerUpdate(); // se non sei al titolo: avviso piccolo con il tasto «Aggiorna»
      });
      const chk = () => { if (navigator.onLine !== false) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => { }); };
      addEventListener('online', chk); setInterval(chk, 300000); // al ritorno della rete e ogni 5 minuti
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { autosave(); return; }
      if (R.mode !== 'title') AUDIO.init(); // iOS: l'audio resta «interrupted» dopo una chiamata o il background
      if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => { }); // l'app sulla Home non ricarica: controlla qui gli aggiornamenti
    });
    addEventListener('pointerdown', () => { if (R.mode !== 'title') AUDIO.init(); }, { capture: true, passive: true });
    // debug hooks
    ART.setChapter(() => S && S.ch); ART.setNpcs(NPCS);
    window.__G = { get S() { return S; }, openMapAt: (ch) => { S.ch = ch; openMap(); }, CH, SCENES, runScene: (id) => runScene(id, null), startChapter, newGame, fresh: () => { S = fresh(); healAll(); }, openMap, battle, gainXp, healAll, get R() { return R; }, visible: () => visibleNodes(), isDone: n => isDone(n), enter: id => { const n = CH[S.ch].map.nodes.find(x => x.id === id); if (n) enterNode(n, isDone(n)); }, playCine, CINE, get B() { return B; } };
  }
  return { chapter, boot, cine, ending: () => { } };
})();
