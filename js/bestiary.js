// ROTTA D'AURORA — bestiario: un aspetto proprio per ogni nemico in battaglia.
// Le persone hanno l'abito della loro fazione (Armata, Coro, Akatsuki, corsari, mercato...);
// le creature hanno ognuna la sua forma (un ratto è un ratto, un cannone è un cannone).
// Il campo `skin` del nemico (story/cN.js) sceglie la voce qui sotto; `look` resta la famiglia per la mappa e le cinematiche.
(() => {
  const { canvas, tone, ramp, outline2, charSprite } = PIX;
  const mk = (w, h, f, tint) => { const S = canvas(w, h, w >> 1, h - 2); f(S); return outline2(S.c, tint); };
  const ell = (cx, cy, rx, ry, fn) => { for (let y = Math.floor(-ry); y <= Math.ceil(ry); y++) for (let x = Math.floor(-rx); x <= Math.ceil(rx); x++) { const nx = x / (rx + .3), ny = y / (ry + .3); if (nx * nx + ny * ny <= 1) fn(Math.round(cx + x), Math.round(cy + y), nx, ny); } };
  const poly = (pts, fn) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + .5) !== (yj > y + .5) && x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi) inside = !inside; } if (inside) fn(x, y); } };
  const line = (px, x0, y0, x1, y1, col) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), typeof col === 'function' ? col(i, n) : col); };
  const lit = (R, nx, ny, b = .62) => (x, y) => tone(R, Math.max(0, Math.min(1, b - nx * .32 - ny * .26)), x, y);
  const EYE = (px, x, y, col) => { px(x, y, '#ffffff'); px(x + 1, y, col); };

  // ---------- persone: fazioni ----------
  const BASE = { skin: '#d8b090', hair: '#2a2228', hs: 'short', eye: '#3a2a2a', rim: '#ffffff', extra: [] };
  const HUMAN = {
    armata: { cloth: '#2c3a52', extra: ['shako', 'epaulettes', 'rifle'], col: 1 },                                   // Soldato dell'Armata: kepì, spalline, fucile
    sergente: { cloth: '#3a4258', hs: 'short', hair: '#4a3a2a', extra: ['cap', 'mustache', 'epaulettes', 'cutlass', 'big'], col: 1 },
    svuotato: { skin: '#aaa6b6', hair: '#4a4458', hs: 'messy', cloth: '#3a3646', extra: ['helmet', 'voideyes', 'cutlass'], col: 1 },   // esploratore dell'Armata svuotato dalla Fame
    tiratore: { skin: '#aaa6b6', hair: '#4a4458', cloth: '#423c50', extra: ['hood', 'voideyes', 'scarf', 'rifle'], col: 1 },
    borseggiatore: { skin: '#d0a07a', hair: '#3a2a1a', hs: 'messy', cloth: '#5a4a34', cloth2: '#a08c6a', extra: ['hood', 'scarf', 'dagger'] }, // mercato: cappuccio, sciarpa sul viso, coltello
    ashigaru: { cloth: '#4a1a1a', cloth2: '#b03a2e', hatc: '#231a1e', extra: ['jingasa', 'armor', 'spear'] },          // Akatsuki: cappello a cono, lancia
    lacca: { cloth: '#8a1e1e', cloth2: '#e0b84a', hatc: '#b03a2e', extra: ['jingasa', 'armor', 'rifle'] },              // ashigaru di lacca rossa, archibugio
    ombra_vuota: { skin: '#9890a8', hair: '#111', hs: 'topknot', cloth: '#2e2440', cloth2: '#8a6ac8', extra: ['kabuto', 'armor', 'voideyes', 'katana'] },
    cavaliere: { skin: '#9890a8', cloth: '#2a2040', cloth2: '#c9a24a', extra: ['helmet', 'armor', 'epaulettes', 'voideyes', 'spear', 'big'] },
    padre: { skin: '#d8b088', hair: '#111', hs: 'topknot', cloth: '#5c1f1f', cloth2: '#e8c25a', crest: 'antlers', extra: ['kabuto', 'armor', 'katana', 'mustache', 'ghost', 'big'] },
    corsaro: { skin: '#c89870', hair: '#2a1a10', hs: 'messy', cloth: '#22301e', extra: ['bandana', 'cutlass', 'grease', 'mustache'], col: 1 },
    fante: { cloth: '#2e3848', cloth2: '#8a96a8', extra: ['sailorcap', 'highcollar', 'rifle'] },                        // fante di marina del Leviatano
    guardia_nera: { cloth: '#1a1c22', cloth2: '#ff4a3a', extra: ['helmet', 'visor', 'armor', 'spear', 'big'] },
    corista: { skin: '#e0d6e2', hs: 'bald', cloth: '#4a3470', extra: ['hood', 'mask'], col: 1 },                         // Coro: tunica viola, maschera di vetro nero
    campanaro: { skin: '#e0d6e2', hs: 'bald', cloth: '#3a2858', extra: ['hood', 'mask', 'bell', 'big'], col: 1 },
    penitente: { skin: '#e0d6e2', hs: 'bald', cloth: '#2a2040', cloth2: '#8a7ab0', extra: ['veil', 'mask', 'chains'] },
    salmista: { skin: '#e0d6e2', hs: 'bald', cloth: '#5a4890', extra: ['hood', 'mask', 'book'], col: 1 },
  };
  const BEST = {};
  Object.entries(HUMAN).forEach(([id, d]) => { BEST[id] = (col, fr) => { const L = Object.assign({}, BASE, d); if (d.col) L.cloth2 = col; L._k = 'sk_' + id; return charSprite('sk_' + id + '|' + L.cloth2, L, 0, fr); }; });

  // ---------- creature ----------
  // Segugio a Vapore: cane meccanico con caldaia, comignolo che sbuffa, zampe a pistone, faro per occhio
  BEST.steamhound = (col, fr) => mk(36, 34, ({ px, rect, ball }) => {
    const B = ramp('#9a7a52'), M = ramp('#5e626e'), bob = fr % 2, G = ramp(col);
    [[-10, 0], [-6, 1], [2, 0], [6, 1]].forEach(([x, ph]) => { const up = (fr + ph) % 2; for (let y = -8; y < -1 - up; y++) { px(x, y, M[y < -5 ? 3 : 2]); px(x + 1, y, M[1]); } rect(x - 1, -2 - up, 3, 1, M[0]); });
    ell(-2, -12 - bob, 10, 5, (x, y, nx, ny) => px(x, y, lit(B, nx, ny)(x, y)));
    for (let y = -16; y <= -8; y++) { px(-7, y - bob, B[0]); px(1, y - bob, B[0]); } [-15, -12, -9].forEach(y => { px(-7, y - bob, B[4]); px(1, y - bob, B[4]); });
    rect(-6, -23 - bob, 3, 7, M[1]); px(-6, -23 - bob, M[3]); rect(-7, -24 - bob, 5, 1, M[2]);
    const puff = fr % 4; ball(-5 + (puff >> 1), -27 - puff - bob, 1.6 + puff * .3, 1.4 + puff * .3, ramp('#c8ccd4'), .7);
    ell(10, -15 - bob, 5, 4, (x, y, nx, ny) => px(x, y, lit(M, nx, ny, .7)(x, y)));
    rect(12, -13 - bob, 4, 2, M[2]); px(15, -13 - bob, '#1a1418'); for (let x = 12; x < 16; x += 2) px(x, -11 - bob, '#e8e8f0');
    px(8, -20 - bob, M[3]); px(9, -21 - bob, M[3]); px(9, -20 - bob, M[1]);
    ball(12, -17 - bob, 1.6, 1.4, G, 1); px(12, -18 - bob, '#ffffff');
    line(px, -12, -13 - bob, -15, -18 - bob, (i) => i % 2 ? M[3] : M[1]);
  });
  // Ratto di Ferraglia: ratto vero, con placche di rottame inchiodate sul dorso e coda a catena
  BEST.rat = (col, fr) => mk(36, 26, ({ px, rect, ball }) => {
    const F = ramp(col), M = ramp('#7a7e88'), R = ramp('#9a4a2a'), bob = fr % 2;
    line(px, -9, -5, -16, -3 + bob, (i) => i % 2 ? M[3] : M[1]); px(-17, -2 + bob, M[2]);
    ell(-1, -7 - bob, 8, 5, (x, y, nx, ny) => px(x, y, lit(F, nx, ny)(x, y)));
    ell(8, -8 - bob, 4.5, 3.5, (x, y, nx, ny) => px(x, y, lit(F, nx, ny, .7)(x, y)));
    px(13, -8 - bob, '#e08a9a'); px(12, -7 - bob, F[1]); [[11, -6], [12, -5]].forEach(([x, y]) => px(x, y - bob, '#f0f0f0'));
    ball(6, -12 - bob, 2, 2, F, .9); px(6, -12 - bob, '#d07a8a');
    px(9, -10 - bob, '#ff3a3a'); px(10, -10 - bob, '#1a0a0a');
    rect(-6, -12 - bob, 4, 2, M[3]); px(-6, -12 - bob, M[4]); rect(-1, -13 - bob, 3, 2, R[2]); px(1, -12 - bob, R[0]); px(-4, -11 - bob, M[0]);
    [-5, 3].forEach((x, i) => { const s = (fr + i) % 2; rect(x - s, -2, 3, 2, F[1]); px(x - s, -1, F[0]); });
    [[14, -9], [15, -8], [14, -7]].forEach(([x, y]) => px(x, y - bob, '#d8d0c8'));
  });
  // Sciacallo di Nebbia: canide magro, orecchie alte, le zampe che sfumano nella nebbia
  BEST.jackal = (col, fr) => mk(36, 36, ({ px, rect, ball }) => {
    const F = ramp(col), bob = fr % 2;
    for (let i = 0; i < 6; i++) { const x = -12 - i, y = -17 - (i >> 1) - bob; px(x, y, F[3]); px(x, y + 1, F[2]); }
    ell(-1, -15 - bob, 9, 3.6, (x, y, nx, ny) => px(x, y, lit(F, nx, ny)(x, y)));
    poly([[5, -18], [8, -24], [11, -24], [10, -16], [6, -13]], (x, y) => px(x, y - bob, tone(F, .6 - (x - 5) / 20, x, y)));
    ell(10, -24 - bob, 3.4, 2.8, (x, y, nx, ny) => px(x, y, lit(F, nx, ny, .72)(x, y)));
    for (let x = 12; x <= 16; x++) px(x, -23 - bob + (x > 14 ? 1 : 0), F[x > 14 ? 2 : 3]); px(16, -22 - bob, '#1a1418');
    [[8, -28], [8, -27], [9, -27], [11, -28], [11, -27], [10, -27]].forEach(([x, y]) => px(x, y - bob, F[2]));
    px(11, -25 - bob, '#ffffff'); px(12, -25 - bob, '#bfe8ff');
    [[-8, 0], [-4, 1], [3, 0], [6, 1]].forEach(([x, ph]) => { const s = (fr + ph) % 2 ? 1 : 0; for (let y = -12; y < 0; y++) { const fade = y > -6; if (fade && (x + y) & 1) continue; px(x + (y > -7 ? s : 0), y, fade ? F[4] : F[2]); } });
    for (let x = -14; x <= 12; x++) if ((x + fr) % 3 !== 0) px(x, -1 - ((x & 2) >> 1), (x & 1) ? '#dfe6ee' : '#c4ccd8');
  });
  // Fame Strisciante: una massa d'ombra bassa che si trascina con artigli, piena di bocche
  BEST.crawler = (col, fr) => mk(38, 26, ({ px, rect }) => {
    const D = ramp(col), w = fr % 2;
    ell(-1, -7, 14 + w, 6, (x, y, nx, ny) => px(x, y, lit(D, nx, ny, .55)(x, y)));
    for (let i = 0; i < 5; i++) { const x = -12 + i * 6 + ((fr + i) % 2), h = 3 + (i * 7 % 4); for (let y = 0; y < h; y++) px(x, -12 - y, D[y > h - 2 ? 3 : 1]); }
    [[12, -6, 17, -2], [10, -3, 15, 0], [-12, -4, -16, 0]].forEach(([a, b, c, d], i) => { line(px, a, b, c + ((fr + i) % 2), d, D[2]); px(c + 1 + ((fr + i) % 2), d, '#e8e0f0'); });
    [[-7, -8], [0, -6], [6, -9]].forEach(([x, y], i) => { const open = (fr + i) % 2; for (let k = -2; k <= 2; k++) { px(x + k, y, '#0a0410'); if (open) px(x + k, y + 1, '#0a0410'); if (k % 2 === 0) px(x + k, y - 1 + (open ? 0 : 0), '#f4eef8'); else if (open) px(x + k, y + 2, '#f4eef8'); } });
    [[-3, -11], [3, -12], [9, -11], [-10, -10]].forEach(([x, y]) => px(x, y, '#ff4a5a'));
  });
  // Rottame Senziente: un mucchio di ferraglia che si regge su sé stesso, un faro per occhio
  BEST.junk = (col, fr) => mk(36, 36, ({ px, rect, ball, cyl }) => {
    const R = ramp(col), M = ramp('#6a6e78'), bob = fr % 2;
    poly([[-14, -1], [-10, -16], [-3, -26], [5, -25], [11, -15], [14, -1]], (x, y) => px(x, y, tone((x * 7 + y * 3) % 5 === 0 ? M : R, .7 - (y + 26) / 60 - x / 50 - (((x >> 2) + (y >> 2)) & 1 ? .12 : 0), x, y)));
    rect(-8, -18, 6, 4, M[3]); px(-8, -18, M[4]); px(-3, -15, M[0]); rect(2, -10, 7, 3, R[3]); [[-6, -8], [6, -20], [-11, -5], [9, -4]].forEach(([x, y]) => px(x, y, M[4]));
    ell(7, -6, 3.5, 3.5, (x, y, nx, ny) => px(x, y, Math.abs(nx * nx + ny * ny - .55) < .25 ? M[1] : M[3])); px(7, -6, M[0]);
    line(px, -11, -14 - bob, -17, -8, (i) => i % 2 ? M[3] : M[2]); px(-17, -7, M[4]); px(-16, -6, M[4]);
    line(px, 10, -16 + bob, 15, -20, (i) => i % 2 ? R[3] : R[1]); px(16, -19, M[3]); px(16, -18, M[1]); px(15, -17, M[3]);
    ball(1, -19 - bob, 3.2, 3, ramp('#ffe08a'), 1); px(0, -20 - bob, '#ffffff'); rect(-2, -23 - bob, 7, 1, M[1]);
    rect(-4, -30, 2, 5, M[1]); if (fr % 2) { px(-3, -32, '#ffcf6a'); px(-4, -33, '#ff8a3a'); }
  });
  // Guardiano di Muschio: un masso tondo coperto di muschio e fiori, braccia di pietra
  BEST.moss = (col, fr) => mk(38, 38, ({ px, ball }) => {
    const S = ramp('#6a6872'), G = ramp(col), bob = fr % 2;
    ball(-5, -3, 3.4, 2.4, S, .8); ball(5, -3, 3.4, 2.4, S, .8);
    ell(0, -15 - bob, 11, 10, (x, y, nx, ny) => { const moss = ny < -.15 + Math.sin(x * .9) * .18 || (nx > .5 && ny < .2 && (x + y) % 3 === 0); px(x, y, (moss ? lit(G, nx, ny, .66) : lit(S, nx, ny))(x, y)); });
    ball(-13, -11 - bob, 3.4, 5, S, .85); ball(13, -11 + bob, 3.4, 5, S, .85); px(-13, -16 - bob, G[3]); px(-14, -15 - bob, G[2]); px(13, -16 + bob, G[3]);
    for (let x = -4; x <= 4; x++) if (Math.abs(x) > 1) px(x, -14 - bob, S[0]); px(-3, -14 - bob, '#b8ff8a'); px(3, -14 - bob, '#b8ff8a'); px(-3, -15 - bob, G[4]); px(3, -15 - bob, G[4]);
    [[-6, -22, '#ffe6f0'], [4, -24, '#ffffff'], [8, -19, '#ffd86a'], [-1, -25, '#ffb0c8']].forEach(([x, y, c]) => { px(x, y - bob, c); px(x, y + 1 - bob, G[1]); });
    [[1, -26], [2, -27], [0, -27], [2, -28], [3, -29]].forEach(([x, y]) => px(x, y - bob, G[3]));
  });
  // Sentinella dell'Archivio: una libreria in piedi, scaffali di dorsi colorati, una lente al posto dell'occhio
  BEST.archive = (col, fr) => mk(34, 42, ({ px, rect, box }) => {
    const W = ramp('#6a4630'), bob = fr % 2, SP = ['#8a2a2a', '#2a4a7a', '#3a6a3a', '#b08a3a', '#5a3a6a', '#7a5a3a'];
    box(-7, -6, 5, 4, 1, W); box(2, -6, 5, 4, 1, W);
    box(-10, -34 - bob, 20, 27, 2, W);
    for (let r = 0; r < 3; r++) { const y0 = -24 + r * 7 - bob; for (let x = -8; x <= 7; x++) { const c = SP[((x * 5 + r * 3 + 9) % 6 + 6) % 6], h = 4 + ((x + r) % 3 === 0 ? 0 : 1); for (let y = 0; y < h; y++) px(x, y0 + 5 - h + y + 1, y === 0 ? ramp(c)[3] : ramp(c)[2]); } for (let x = -9; x <= 8; x++) px(x, y0 + 6, W[0]); }
    ell(0, -29 - bob, 3, 3, (x, y, nx, ny) => px(x, y, nx * nx + ny * ny > .5 ? '#c9a24a' : tone(ramp(col), .8 - ny * .3, x, y))); px(-1, -30 - bob, '#ffffff');
    rect(-14, -24 - bob, 4, 3, W[2]); rect(10, -22 - bob, 4, 3, W[2]); px(-14, -24 - bob, '#c9a24a'); px(13, -22 - bob, '#c9a24a');
    [[-15, -30 + bob], [14, -32 - bob], [12, -14 + bob]].forEach(([x, y]) => { px(x, y, '#f4efe0'); px(x + 1, y, '#d8d2c0'); px(x, y + 1, '#e8e2d0'); });
  });
  // Ulmo il Divorato: un Custode di pietra come Bram, ma la Fame l'ha svuotato (stessa forma, venature viola)
  BEST.ulmo = (col, fr) => { const L = { robot: 1, cloth: '#45434f', cloth2: '#2a1e3a', eye: '#c27aff', rim: '#c27aff', extra: [], _k: 'sk_ulmo' }; return charSprite('sk_ulmo', L, 0, fr); };
  // Campanone: golem a forma di campana di bronzo, batacchio tra le gambe, due campanelle per mani
  BEST.campanone = (col, fr) => mk(46, 54, ({ px, rect, ball }) => {
    const B = ramp('#9a7a3a'), I = ramp('#3a3446'), P = ramp(col), sw = fr % 2 ? 1 : -1, bob = fr % 2;
    rect(-8, -6, 4, 5, I[2]); rect(4, -6, 4, 5, I[2]); rect(-9, -2, 6, 2, I[1]); rect(3, -2, 6, 2, I[1]);
    ball(sw, -8, 3, 3, I, .9);
    for (let y = -44; y <= -9; y++) { const k = (y + 44) / 35, w = Math.round(5 + k * 11 + (k > .85 ? (k - .85) * 30 : 0)); for (let x = -w; x <= w; x++) { const u = x / (w + .5); let t = .7 - u * .38 - (Math.abs(u) > .85 ? .15 : 0) - k * .12; if (y === -30 || y === -29 || y === -14) t -= .25; px(x, y - bob, tone(B, Math.max(0, Math.min(1, t)), x, y)); } }
    for (let x = -3; x <= 3; x++) px(x, -47 - bob, B[3]); px(-3, -46 - bob, B[2]); px(3, -46 - bob, B[1]); px(-3, -45 - bob, B[2]); px(3, -45 - bob, B[1]);
    [[-6, -35], [-5, -35], [-4, -35], [4, -35], [5, -35], [6, -35]].forEach(([x, y]) => { px(x, y - bob, '#ffffff'); px(x, y + 1 - bob, P[4]); px(x, y - 1 - bob, '#2a1e10'); });
    for (let i = 0; i < 8; i++) px(1 + (i % 2), -40 + i * 3 - bob, '#2a1e10');
    for (let x = -12; x <= 12; x += 3) px(x, -22 - bob, P[3]);
    [[-1, sw], [1, -sw]].forEach(([s, o]) => { for (let i = 0; i < 6; i++) px(s * (15 + (i >> 1)), -30 + i * 2 - bob + (i > 3 ? o : 0), i % 2 ? I[3] : I[1]); const hx = s * 18, hy = -18 - bob + o; for (let yy = 0; yy < 5; yy++) for (let xx = -1 - (yy >> 1); xx <= 1 + (yy >> 1); xx++) px(hx + xx, hy + yy, B[xx < 0 ? 4 : xx > 0 ? 1 : 3]); px(hx, hy + 5, I[1]); });
  });
  // Doccione di Vetro: gargoyle accovacciato, ali di vetrata colorata con i piombi
  BEST.gargoyle = (col, fr) => mk(40, 34, ({ px, ball }) => {
    const S = ramp(col), flap = fr % 2, GL = ['#7a5cff', '#4ad8ff', '#ffcf6a', '#ff6a9a'];
    [-1, 1].forEach(s => poly([[s * 5, -20], [s * (18 - flap), -26 + flap * 2], [s * 17, -15], [s * 13, -11], [s * 7, -12]], (x, y) => { const lead = ((x % 4) + 4) % 4 === 0 || ((y % 4) + 4) % 4 === 0; px(x, y, lead ? '#1a1424' : ramp(GL[((x >> 2) + (y >> 2) + 40) % 3])[(x + y) & 1 ? 2 : 3]); }));
    ell(0, -10, 7, 6, (x, y, nx, ny) => px(x, y, lit(S, nx, ny)(x, y)));
    ell(4, -19, 4.5, 4, (x, y, nx, ny) => px(x, y, lit(S, nx, ny, .7)(x, y)));
    px(2, -25, S[3]); px(1, -26, S[4]); px(7, -24, S[3]); px(8, -25, S[4]);
    px(3, -20, '#ffe08a'); px(6, -20, '#ffe08a'); for (let x = 3; x <= 7; x++) px(x, -16, '#0c0814'); px(8, -17, S[1]); px(9, -16, '#9ad8ff'); if (fr % 2) px(10, -14, '#9ad8ff');
    [[-6, -2], [-3, -2], [3, -2], [6, -2]].forEach(([x, y]) => { px(x, y, S[1]); px(x, y + 1, S[0]); });
    line(px, -7, -6, -13, -3, S[2]); px(-14, -4, S[3]);
    px(-3, -13, S[4]); px(-2, -14, S[4]);
  });
  // Sentinella Spezzata: statua di marmo senza un braccio, crepe, spada rotta, piedistallo
  BEST.broken = (col, fr) => mk(34, 42, ({ px, rect, box, ball }) => {
    const M = ramp(col), bob = fr % 2;
    box(-9, -5, 18, 4, 2, ramp('#6a6a74'));
    rect(-5, -12, 4, 7, M[2]); rect(1, -12, 4, 7, M[1]);
    poly([[-7, -27], [7, -27], [6, -12], [-6, -12]], (x, y) => px(x, y, tone(M, .7 - x / 22 - (y + 27) / 60, x, y)));
    ball(0, -31, 4.5, 4.5, M, .9); for (let x = -3; x <= 3; x++) px(x, -32, M[1]); px(-2, -31, '#7fd1ff'); px(2, -31, '#7fd1ff');
    rect(-10, -26, 3, 9, M[3]); rect(-10, -17, 3, 2, M[2]);
    rect(7, -26, 3, 2, M[2]); px(9, -25, M[0]); px(8, -24, M[1]);
    line(px, -9, -17, -9, -28 - bob, (i) => i > 8 ? '#9aa0aa' : '#c8ccd6'); px(-10, -16, '#8a6a3a'); px(-8, -16, '#8a6a3a');
    [[1, -26, 3, -22], [-4, -20, -2, -15], [2, -35, 0, -31], [4, -17, 6, -14]].forEach(([a, b, c, d]) => line(px, a, b, c, d, '#3a3a44'));
    [[12, -20 - bob], [13, -14 + bob], [-13, -9 - bob]].forEach(([x, y]) => { px(x, y, M[3]); px(x + 1, y, M[1]); });
  });
  // Custode d'Ossidiana: corpo di schegge di vetro vulcanico, un nucleo viola che pulsa
  BEST.obsidian = (col, fr) => mk(38, 46, ({ px }) => {
    const O = ramp(col), V = ramp('#8a5aff'), bob = fr % 2;
    // prisma: faccia sinistra in luce, destra in ombra, spigolo centrale chiaro
    const prism = (cx, top, bot, w, tip) => { for (let y = top; y <= bot; y++) { const k = (y - top) / Math.max(1, tip), ww = y - top < tip ? Math.round(w * k) : w; for (let x = -ww; x <= ww; x++) px(cx + x, y - bob, x === 0 ? O[4] : x < 0 ? tone(O, .62 + x / (w * 6), x, y) : tone(O, .3 - x / (w * 8), x, y)); } };
    prism(-4, -11, -1, 2, 2); prism(4, -11, -1, 2, 2);
    prism(0, -36, -10, 8, 6);
    prism(-12, -30, -14, 3, 5); prism(12, -28, -12, 3, 5); prism(-16, -24, -16, 2, 4); prism(15, -22, -14, 2, 4);
    prism(-5, -42, -30, 2, 5); prism(5, -40, -30, 2, 4);
    [[-3, -28, -1, -24], [4, -22, 2, -18], [-5, -16, -3, -13], [10, -22, 11, -18]].forEach(([a, b, c, d]) => { let x = a, y = b; const n = Math.max(Math.abs(c - a), Math.abs(d - b)); for (let i = 0; i <= n; i++) px(Math.round(a + (c - a) * i / n), Math.round(b + (d - b) * i / n) - bob, V[3]); });
    const p = fr % 2 ? 4 : 3; for (let y = -24; y <= -18; y++) for (let x = -3; x <= 3; x++) { const d = Math.abs(x) + Math.abs(y + 21); if (d <= 3) px(x, y - bob, d <= 1 ? '#ffffff' : V[p]); }
    px(-2, -33 - bob, V[4]); px(2, -33 - bob, V[4]);
  });
  // Cannoniere di Ferro: piccolo automa tozzo con un cannone per braccio e una palla in mano
  BEST.cannoneer = (col, fr) => mk(40, 36, ({ px, rect, ball, box }) => {
    const I = ramp('#5a5e6a'), B = ramp(col), bob = fr % 2;
    [-6, 2].forEach((x, i) => { box(x, -9, 5, 7, 1, ramp('#3a3e48')); rect(x - 1, -2, 7, 2, I[0]); });
    box(-9, -24 - bob, 16, 14, 2, I); rect(-9, -16 - bob, 16, 2, B[2]); px(-7, -21 - bob, I[4]); px(4, -21 - bob, I[4]);
    ball(-1, -27 - bob, 4, 3, I, .9); rect(-3, -28 - bob, 5, 1, '#1a1418'); px(0, -28 - bob, B[4]); px(1, -28 - bob, '#ffffff');
    for (let x = 6; x <= 18; x++) for (let y = -3; y <= 2; y++) { const u = y / 3.5; px(x, -18 + y - bob, x % 5 === 0 ? B[y < 0 ? 3 : 1] : tone(I, .66 - u * .4, x, y)); }
    for (let y = -4; y <= 3; y++) px(19, -18 + y - bob, B[3]); for (let y = -2; y <= 1; y++) px(19, -18 + y - bob, '#120c08');
    if (fr % 4 < 2) { ball(21, -20 - bob, 1.5, 1.5, ramp('#d8d8e0'), .6); px(22, -17 - bob, '#c8c8d0'); }
    ball(-12, -14 - bob, 2.6, 2.6, ramp('#2a2a32'), 1); px(-13, -15 - bob, '#8a8a9a'); rect(-11, -19 - bob, 2, 4, I[2]);
  });
  // Relitto Infestato: un pezzo di scafo con l'albero spezzato, oblò accesi di luce fantasma
  BEST.wreck = (col, fr) => mk(40, 44, ({ px, rect }) => {
    const W = ramp('#5a4a3a'), G = ramp('#9affd8'), bob = fr % 2;
    poly([[-16, -18], [14, -22], [12, -6], [6, -1], [-12, -1], [-16, -8]], (x, y) => px(x, y - bob, tone(W, .62 - (y + 22) / 50 - x / 60 - ((y + 40) % 4 === 0 ? .25 : 0), x, y)));
    poly([[-15, -18], [14, -22], [14, -20], [-15, -16]], (x, y) => px(x, y - bob, W[3]));
    [[-8, -12], [0, -13], [7, -14]].forEach(([x, y], i) => { const on = (fr + i) % 3 !== 0; for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) px(x + xx, y + yy - bob, Math.abs(xx) + Math.abs(yy) === 2 ? '#8a8e98' : on ? G[3] : G[1]); });
    rect(-3, -38 - bob, 2, 18, W[1]); px(-3, -38 - bob, W[3]); [[-1, -36], [0, -35], [-1, -34]].forEach(([x, y]) => px(x, y - bob, W[0]));
    poly([[-1, -34], [9, -31], [7, -24], [-1, -25]], (x, y) => { if ((x * 3 + y) % 7 !== 0) px(x, y - bob, ramp('#c8c0aa')[((x + y) & 1) + 2]); });
    for (let i = 0; i < 7; i++) px(12 - (i >> 1), -10 + i - bob, i % 2 ? '#8a8e98' : '#5a5e68');
    rect(9, -3 - bob, 4, 1, '#5a5e68'); px(9, -4 - bob, '#5a5e68'); px(12, -4 - bob, '#5a5e68');
    [[-12, -26], [8, -40], [14, -30]].forEach(([x, y], i) => { const yy = y - ((fr + i) % 3); px(x, yy, G[4]); px(x, yy + 1, G[2]); });
  });
  // Cannone Brasse: cannone a canna lunga su affusto con ruota a raggi, fasce d'ottone, marchio B
  BEST.brasse = (col, fr) => mk(40, 34, ({ px, rect, ball }) => {
    const I = ramp(col), BR = ramp('#c9a24a'), W = ramp('#5a3a22'), rec = fr % 4 === 0 ? 1 : 0;
    poly([[-16, -1], [-14, -3], [2, -9], [4, -7]], (x, y) => px(x, y, W[2]));
    for (let i = 0; i <= 26; i++) { const x = -10 + i - rec, y = -9 - Math.round(i * .55); for (let k = -2; k <= 2; k++) px(x, y + k, i % 6 === 0 ? BR[k < 0 ? 4 : 2] : tone(I, .66 - k * .12, x, y + k)); }
    for (let k = -3; k <= 3; k++) px(17 - rec, -23 + k, I[1]); for (let k = -1; k <= 1; k++) px(17 - rec, -23 + k, '#0a0806');
    ell(-1, -7, 6.5, 6.5, (x, y, nx, ny) => { const r = nx * nx + ny * ny; px(x, y, r > .7 ? W[3] : r < .08 ? BR[3] : (Math.abs(nx) < .12 || Math.abs(ny) < .12 || Math.abs(nx - ny) < .1) ? W[1] : null); });
    ell(-5, -16, 2.2, 2.2, (x, y) => px(x, y, BR[3])); px(-5, -16, '#3a2a10'); px(-6, -17, '#3a2a10');
    if (fr % 2) { px(-12, -13, '#ffcf6a'); px(-13, -14, '#ff8a3a'); } rect(-12, -12, 1, 2, '#3a3a3a');
  });
  // Drone Segugio: drone con artiglio penzolante e un raggio rosso che fiuta il terreno
  BEST.drone_hound = (col, fr) => mk(34, 40, ({ px, rect, ball }) => {
    const M = ramp('#5a5f6c'), C = ramp(col), bob = fr % 2, y = -26 - bob;
    for (let x = -13; x <= 13; x++) if (Math.abs(x) > 5) px(x, y - 5, (x + fr) % 3 ? '#c8ccd8' : '#7a7e8a'); rect(-6, y - 4, 1, 2, M[1]); rect(5, y - 4, 1, 2, M[1]);
    ball(0, y, 7, 4.5, M, .9); poly([[2, y], [9, y + 3], [3, y + 4]], (x, yy) => px(x, yy, M[2])); px(9, y + 3, C[4]);
    ball(-2, y, 2.4, 2, C, 1); px(-3, y - 1, '#ffffff');
    for (let i = 1; i < 7; i++) px(0, y + 4 + i, i % 2 ? M[3] : M[1]); const o = fr % 2; px(-2 + o, y + 11, M[3]); px(-3 + o, y + 12, M[4]); px(2 - o, y + 11, M[3]); px(3 - o, y + 12, M[4]);
    for (let i = 0; i < 12; i += 2) px(9 + (i >> 1), y + 4 + i, C[(i + fr) % 4 < 2 ? 4 : 2]);
  });
  // Scheggia del Rosone: un frammento di vetrata che vola, a spicchi colorati, con schegge in orbita
  BEST.shard = (col, fr) => mk(32, 40, ({ px }) => {
    const GL = [col, '#4ad8ff', '#ffcf6a', '#ff6a9a'], y0 = -22 - (fr % 2) * 2;
    poly([[0, y0 - 13], [9, y0 - 2], [2, y0 + 12], [-8, y0 + 1]], (x, y) => { const lead = ((x - y) % 5 + 5) % 5 === 0 || ((x + y + 40) % 6) === 0; px(x, y, lead ? '#1a1424' : ramp(GL[(((x - y) / 5 | 0) + 40) % 4])[(x + y) & 1 ? 3 : 2]); });
    line(px, 0, y0 - 13, 9, y0 - 2, '#c9a24a'); line(px, -8, y0 + 1, 0, y0 - 13, '#e8c25a');
    [[-12, -6], [12, 4], [-10, 10]].forEach(([dx, dy], i) => { const a = fr * .8 + i * 2.1, x = Math.round(Math.cos(a) * 12), y = Math.round(y0 + Math.sin(a) * 9); px(x, y, ramp(GL[i + 1])[4]); px(x + 1, y + 1, ramp(GL[i + 1])[2]); });
    px(-1, y0 - 6, '#ffffff'); px(0, y0 - 7, '#ffffff');
  });
  // Drone Parafulmine: drone con un'antenna da parafulmine e scintille che corrono sulla punta
  BEST.rod = (col, fr) => mk(34, 44, ({ px, rect, ball }) => {
    const M = ramp('#4a5262'), C = ramp(col), bob = fr % 2, y = -16 - bob;
    for (let x = -13; x <= 13; x++) if (Math.abs(x) > 6) px(x, y - 4, (x + fr) % 3 ? '#c8ccd8' : '#7a7e8a');
    ball(0, y, 8, 5, M, .9); for (let x = -6; x <= 6; x += 3) px(x, y + 2, '#c9a24a'); ball(0, y + 1, 2.4, 2, C, 1); px(-1, y, '#ffffff');
    for (let yy = y - 5; yy > y - 22; yy--) px(0, yy, (yy & 1) ? '#c9a24a' : '#9a7a3a'); px(-1, y - 12, '#c9a24a'); px(1, y - 12, '#c9a24a'); px(-1, y - 16, '#c9a24a'); px(1, y - 16, '#c9a24a');
    px(0, y - 23, '#ffffff'); const Y = ['#fff6a0', '#e6ff6a'];
    if (fr % 2) [[-2, -24], [-3, -26], [-4, -25], [2, -22], [3, -24], [4, -23]].forEach(([x, yy], i) => px(x, y + yy, Y[i % 2])); else [[2, -26], [3, -27], [-2, -21], [-3, -22]].forEach(([x, yy], i) => px(x, y + yy, Y[i % 2]));
  });
  // Lanterna Spia: una lanterna di carta (chōchin) con un occhio solo e la lingua di fuori
  BEST.lantern = (col, fr) => mk(30, 42, ({ px, rect }) => {
    const P = ramp(col), bob = fr % 2, cy = -20 - bob * 2;
    line(px, 0, cy - 16, 0, -40, '#2a2028');
    for (let y = -11; y <= 11; y++) { const w = Math.round(Math.sqrt(1 - (y / 12) ** 2) * 9); for (let x = -w; x <= w; x++) { const rib = (y + 12) % 4 === 0; px(x, cy + y, rib ? P[1] : tone(P, .78 - x / 22 - Math.abs(y) / 40, x, y)); } }
    rect(-5, cy - 13, 11, 2, '#1a1418'); rect(-5, cy + 12, 11, 2, '#1a1418');
    const blink = fr % 4 === 3; for (let x = -4; x <= 4; x++) for (let y = -3; y <= 3; y++) if ((x / 4.5) ** 2 + (y / 3.2) ** 2 <= 1) px(x, cy - 3 + y, blink ? (y === 0 ? '#1a1418' : null) : (x * x + y * y <= 3 ? (x === -1 && y === -1 ? '#ffffff' : '#1a0a0a') : '#fff8ee'));
    for (let y = 0; y < 6; y++) { px(1, cy + 4 + y, '#d0303a'); px(2, cy + 4 + y, y > 3 ? '#a02028' : '#e04a52'); } px(1, cy + 10, '#a02028');
    for (let x = -3; x <= 5; x++) px(x, cy + 3, '#3a1414');
  });
  // Fame Minore: una pozza d'ombra piccola, tutta bocca
  BEST.hunger = (col, fr) => mk(30, 30, ({ px }) => {
    const D = ramp(col), w = fr % 2;
    ell(0, -10, 9 + w, 8 - w, (x, y, nx, ny) => px(x, y, lit(D, nx, ny, .5)(x, y)));
    for (let x = -10; x <= 10; x += 3) { const h = 2 + ((x + 12 + fr) % 3); for (let y = 0; y < h; y++) px(x, -3 + y, D[1]); }
    const open = fr % 2 ? 3 : 2; for (let x = -6; x <= 6; x++) for (let y = 0; y < open; y++) px(x, -9 + y, '#08030c');
    for (let x = -6; x <= 6; x += 2) { px(x, -9, '#f4eef8'); px(x + 1, -9 + open - 1, '#f4eef8'); }
    px(-4, -14, '#ffffff'); px(4, -14, '#ffffff'); px(-4, -13, '#c8a0ff'); px(4, -13, '#c8a0ff');
  });
  // Eco Spettrale: fantasma con la bocca a «O» e onde di suono ai lati
  BEST.echo = (col, fr) => mk(36, 40, ({ px }) => {
    const C = ramp(col), bob = fr % 2;
    for (let y = -32; y < -2; y++) { const w = 6 - Math.abs(y + 19) * .14 + (y > -9 ? Math.sin(y * .9 + fr) * 1.2 : 0); for (let x = -Math.round(w); x <= Math.round(w); x++) px(x, y - bob, tone(C, .75 - x / (w * 2.2) - (y + 32) / 70, x, y)); }
    px(-3, -26 - bob, '#1a1024'); px(2, -26 - bob, '#1a1024');
    for (let y = -22; y <= -18; y++) for (let x = -2; x <= 1; x++) if (Math.abs(x + .5) + Math.abs(y + 20) < 3) px(x, y - bob, Math.abs(x + .5) + Math.abs(y + 20) < 1.6 ? '#0a0612' : C[1]);
    const r = 9 + (fr % 2) * 2; [-1, 1].forEach(s => { for (let k = 0; k < 2; k++) for (let y = -4; y <= 4; y++) { const x = s * (r + k * 4 - Math.round(y * y / 6)); px(x, -20 + y - bob, C[4 - k]); } });
  });
  // Raffica Viva: un piccolo tornado verde, stretto in basso, con detriti e due occhi
  BEST.gust = (col, fr) => mk(36, 44, ({ px }) => {
    const C = ramp(col);
    for (let y = -38; y < -1; y++) { const k = (y + 38) / 37, w = Math.round(13 - k * 10), off = Math.round(Math.sin(y * .35 + fr * 1.6) * (1 + k * 2)); for (let x = -w; x <= w; x++) { const band = ((x + Math.round(y * 1.6) + fr * 3) % 9 + 9) % 9; if (band < 3) px(x + off, y, C[band === 0 ? 4 : band === 1 ? 3 : 2]); else if (band === 5 && Math.abs(x) < w - 1 && (y & 1)) px(x + off, y, C[1]); } }
    px(-3, -30, '#ffffff'); px(3, -30, '#ffffff'); px(-3, -29, '#2a3a10'); px(3, -29, '#2a3a10');
    [[-14, -20], [13, -12], [-10, -6], [11, -32]].forEach(([x, y], i) => { const yy = y - ((fr + i) % 3); px(x, yy, i % 2 ? '#8a6a3a' : '#7a8088'); px(x + 1, yy, '#5a4a2a'); });
  });
  // Eco Smarrita: un piccolo fantasma incappucciato con una lanterna spenta, lo sguardo a terra
  BEST.lost = (col, fr) => mk(32, 38, ({ px, rect }) => {
    const C = ramp(col), bob = fr % 2;
    for (let y = -28; y < -1; y++) { const w = 5 + (y + 28) * .14 + (y > -6 ? Math.sin(y + fr) : 0); for (let x = -Math.round(w); x <= Math.round(w); x++) if (y < -4 || (x + y + fr) & 1) px(x, y - bob, tone(C, .72 - x / 16 - (y + 28) / 60, x, y)); }
    for (let y = -26; y <= -20; y++) for (let x = -2; x <= 3; x++) if (Math.abs(x - .5) + Math.abs(y + 23) < 4) px(x + 1, y - bob, '#1a1a26');
    px(1, -21 - bob, '#e8f0ff'); px(3, -21 - bob, '#e8f0ff');
    px(6, -12 - bob, '#5a5e68'); rect(5, -11 - bob, 3, 4, '#3a3e48'); px(6, -10 - bob, '#6a6a5a'); px(6, -9 - bob, '#4a4a3a');
  });
  // Riflesso: uno specchio ovale in piedi; dentro, la tua sagoma scura con gli occhi bianchi
  BEST.mirror = (col, fr) => mk(32, 42, ({ px, rect }) => {
    const F = ramp('#b8c0cc'), cy = -20;
    rect(-1, -4, 3, 3, F[1]); rect(-5, -2, 11, 2, F[2]);
    for (let y = -16; y <= 16; y++) for (let x = -10; x <= 10; x++) { const q = (x / 10.5) ** 2 + (y / 16.5) ** 2; if (q > 1) continue; if (q > .78) px(x, cy + y, tone(F, .75 - x / 24 - y / 40, x, y)); else px(x, cy + y, tone(ramp(col), .55 + y / 60 - x / 40, x, y)); }
    const sh = '#14101e'; for (let y = -10; y <= 12; y++) { const w = y < -3 ? Math.round(Math.sqrt(1 - ((y + 7) / 4.5) ** 2) * 4.5) : y < 0 ? 2 : Math.min(6, 3 + (y >> 1)); for (let x = -w; x <= w; x++) px(x, cy + y, sh); }
    for (let x = -5; x <= 5; x++) for (let y = -12; y <= -6; y++) if (Math.abs(x) > 3 && y > -10) px(x, cy + y, sh);
    px(-2, cy - 7, '#ffffff'); px(2, cy - 7, '#ffffff');
    [[3, -12], [4, -11], [4, -10], [5, -9], [6, -9]].forEach(([x, y]) => px(x, cy + y, '#f4f8ff'));
    if (fr % 4 === 0) { px(-6, cy - 12, '#ffffff'); px(-7, cy - 11, '#ffffff'); }
  });
  // Il Custode del Silenzio: alta figura velata e bianca, un dito sulle labbra, un'aureola, la veste che si sfalda
  BEST.custode = (col, fr) => mk(48, 56, ({ px, rect }) => {
    const W = ramp(col), H = ramp('#9ad8ff'), bob = fr % 2;
    for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; px(Math.round(Math.cos(t) * 8), Math.round(-44 + Math.sin(t) * 3.5) - bob, H[(a + fr) % 3 ? 3 : 4]); }
    for (let y = -40; y < -1; y++) { const k = (y + 40) / 39, w = Math.round(5 + k * 12 + Math.sin(y * .6 + fr) * (k > .7 ? 1.5 : 0)); for (let x = -w; x <= w; x++) { if (y > -5 && ((x + y + fr) % 3 === 0)) continue; const fold = ((x + 40) % 5 === 0) ? .15 : 0; px(x, y - (y < -8 ? bob : 0), tone(W, .78 - x / (w * 2.6) - k * .25 - fold, x, y)); } }
    for (let y = -39; y <= -29; y++) for (let x = -5; x <= 5; x++) { const q = (x / 5.4) ** 2 + ((y + 34) / 5.6) ** 2; if (q <= 1) px(x, y - bob, q > .62 ? tone(ramp('#8a92a8'), .4, x, y) : tone(ramp('#f4f0ea'), .7 - x / 20, x, y)); }
    [-2, 2].forEach(x => { px(x - 1, -34 - bob, '#5a5a6e'); px(x, -33 - bob, '#5a5a6e'); px(x + 1, -34 - bob, '#5a5a6e'); });
    px(-1, -31 - bob, '#b89aa8'); px(0, -31 - bob, '#b89aa8');
    for (let y = -30; y <= -24; y++) px(-2, y - bob, W[4]); px(-1, -30 - bob, W[4]); px(-3, -24 - bob, W[3]); px(-1, -24 - bob, W[3]);
    for (let i = 0; i < 4; i++) { px(9 + i, -18 + i - bob, W[3]); } const fl = fr % 2; px(13, -13 - bob, '#ff6a7a'); px(12, -14 - bob, '#ff8a9a'); px(14, -14 - bob - fl, '#ff6a7a'); px(13, -12 - bob, '#5a8a4a');
    [[-16, -10], [15, -4], [-12, -2], [10, -40]].forEach(([x, y], i) => { const yy = y - ((fr + i) % 3); px(x, yy, W[4]); });
  });
  // Onryō del Tributo: kimono bianco, capelli neri lunghi sul volto, braccia avanti, fuochi fatui blu
  BEST.onryo = (col, fr) => mk(36, 44, ({ px, rect, ball }) => {
    const W = ramp(col), Hr = ramp('#141018'), bob = fr % 2;
    for (let y = -26; y < -2; y++) { const w = Math.round(5 + (y + 26) * .16); for (let x = -w; x <= w; x++) { if (y > -7 && ((x + y + fr) & 1)) continue; px(x, y - bob, tone(W, .75 - x / 18 - (y + 26) / 70, x, y)); } }
    for (let i = 0; i < 7; i++) { px(-2 + (i >> 1), -24 + i - bob, '#8a8a98'); }
    for (let y = -38; y < -14; y++) for (let x = -6; x <= 6; x++) { const top = y < -32 ? (x / 6.5) ** 2 + ((y + 32) / 6) ** 2 <= 1 : Math.abs(x) <= 5 - (y > -20 ? (y + 20) >> 1 : 0); if (top) px(x, y - bob, tone(Hr, .55 - x / 30 + ((x + 7) % 3 === 0 ? .2 : 0), x, y)); }
    px(-2, -29 - bob, '#e8e0f0'); px(-1, -29 - bob, '#1a1018'); px(-2, -28 - bob, '#c8c0d0');
    [-1, 1].forEach(s => { for (let i = 0; i < 6; i++) px(s * 6 + i * (s > 0 ? 1 : 0) + (s < 0 ? i : 0), -20 + (i >> 2) - bob, W[3]); rect(s > 0 ? 12 : 5, -20 - bob, 2, 1, '#f0f4ff'); });
    [[-13, -30], [13, -34], [-11, -12]].forEach(([x, y], i) => { const yy = y - ((fr + i) % 2) * 2; ball(x, yy, 1.6, 2, ramp('#4a8aff'), .7); px(x, yy - 3, '#9ac8ff'); });
  });
  // Eco Vuota: sagoma di buio con un contorno viola e stelle dentro, occhi bianchi vuoti
  BEST.voidecho = (col, fr) => mk(34, 40, ({ px }) => {
    const C = ramp(col), bob = fr % 2;
    for (let y = -32; y < -1; y++) { const w = 6.5 - Math.abs(y + 18) * .16 + (y > -9 ? Math.sin(y * .9 + fr) * 1.4 : 0); for (let x = -Math.round(w); x <= Math.round(w); x++) { const edge = Math.abs(x) >= Math.round(w) - 0; px(x, y - bob, edge ? C[3] : ((x * 7 + y * 13) % 29 === 0 ? '#ffffff' : (x * 5 + y * 3) % 23 === 0 ? C[4] : '#07040e')); } }
    for (let y = -27; y <= -24; y++) { px(-3, y - bob, '#ffffff'); px(-2, y - bob, '#ffffff'); px(2, y - bob, '#ffffff'); px(3, y - bob, '#ffffff'); }
  });
  // Falena di Cenere: ali sbrindellate grigio cenere, bordi bruciati, braci che cadono
  BEST.ashmoth = (col, fr) => mk(36, 40, ({ px }) => {
    const C = ramp(col), y = -22 - (fr % 2) * 2, flap = fr % 2 ? 1 : 0;
    for (let i = 0; i < 2; i++) { const sx = i ? 1 : -1; for (let yy = -7 + flap; yy <= 6 - flap; yy++) for (let xx = 1; xx <= 12 - Math.abs(yy) * .55; xx++) { const rag = xx > 8 && ((xx + yy * 3) % 4 === 0); if (rag) continue; const burnt = xx > 10 - Math.abs(yy) * .55; px(sx * (xx + 1), y + yy, burnt ? '#3a3030' : tone(C, .72 - xx / 18 - (yy > 0 ? .18 : 0), xx, yy)); } px(sx * 6, y - 2, '#ff8a3a'); px(sx * 9, y + 3, '#ffcf6a'); }
    for (let yy = -5; yy <= 6; yy++) px(0, y + yy, '#4a4040'); px(-1, y - 7, '#4a4040'); px(1, y - 7, '#4a4040'); px(-2, y - 8, '#4a4040'); px(2, y - 8, '#4a4040');
    [[-4, 10], [5, 14], [0, 18]].forEach(([x, d], i) => { const yy = y + d - ((fr * 3 + i * 5) % 8); px(x, yy, i % 2 ? '#ff8a3a' : '#bdb4a8'); });
  });

  PIX.BEST = BEST;
})();
