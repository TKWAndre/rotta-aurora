# Formato dati dei capitoli — ROTTA D'AURORA

Ogni capitolo è un file `story/cN.js` che chiama **una volta** `G.chapter({...})`. Tutto il testo per il giocatore è in **italiano**. Nessun `import`, nessuna dipendenza: JavaScript semplice (ES2020).

```js
G.chapter({
  id: 'c2', num: 2,
  title: 'Le Officine di Ruggine',
  subtitle: 'Dove le navi vanno a morire',
  music: 'rust',                 // tema della mappa
  start: 'c2_intro',             // scena eseguita all'inizio del capitolo (prima della mappa)
  map: {
    bg: 'rustworks',
    nodes: [
      // x,y in 0..1 (posizione sulla mappa verticale; y=0 in alto). Tieni i nodi tra 0.12 e 0.88.
      { id:'molo', name:'Il Molo', x:.25, y:.82, type:'main', scene:'c2_molo' },
      { id:'navi', name:'Cimitero di Navi', x:.6, y:.65, type:'main', scene:'c2_navi', req:"f.c2_molo" },
      { id:'cane', name:'Il Cane di Latta', x:.8, y:.78, type:'side', scene:'c2_cane', req:"f.c2_molo" },
      { id:'lore1', name:'Targa Arrugginita', x:.15, y:.5, type:'lore', scene:'c2_targa' },
      { id:'pattuglia', name:'Pattuglia dell\'Armata', x:.45, y:.45, type:'battle', battle:'c2_patrol', repeat:true },
      { id:'bottega', name:'Bottega di Mastro Ruggine', x:.3, y:.3, type:'shop', stock:['tonico','etere','bomba'] },
      { id:'falo', name:'Falò', x:.7, y:.35, type:'camp', scene:'c2_falo', req:"f.c2_navi" },
    ],
    links: [['molo','navi'],['molo','cane'],['navi','pattuglia'], ...] // sentieri disegnati (solo estetica)
  },
  npcs: { fenn: { name:'Madama Fenn', base:'merchant', color:'#d9a05b' } }, // personaggi minori
  enemies: { drone: { name:'Drone Sentinella', lv:4, role:'fast', look:'drone', color:'#7fd1ff', skills:['strike','multi'] } },
  battles: { c2_patrol: { enemies:['drone','soldato'], bg:'rustworks' } },
  lore: { c2_armata: { title:'L\'Armata di Ferro', text:'...' } },
  scenes: {
    c2_intro: [ ...passi... ],
  }
});
```

Regole mappa: un nodo è visibile se `req` (espressione) è vera o assente. Un nodo `main`/`side`/`lore`/`camp` diventa **completato** quando la sua scena finisce (fine dell'array o `{map:true}`), salvo `repeat:true`. Il capitolo deve avere **un solo** nodo che porta a `{next:'cN+1'}`. I nodi `camp` curano il gruppo. Non mettere `{map:true}` in fondo: la fine di una scena aperta da un nodo torna già alla mappa (lo puoi usare per uscire prima). La scena `start` alla fine apre la mappa.

## Passi di una scena (array)

| Passo | Significato |
|---|---|
| `"Testo"` | narrazione |
| `"@kai Testo"` | battuta di Kai (ritratto + nome) |
| `"@kai:angry Testo"` | battuta con espressione: `neutral happy sad angry surprised serious hurt` |
| `"@kai[???] Testo"` | nome mostrato sostituito (es. sconosciuto) |
| `"@mira:happy Testo"` | Mira è la protagonista, parla anch'essa |
| `{bg:'id'}` | cambia sfondo (lista sotto) |
| `{music:'id'}` | cambia musica (lista sotto); `{music:null}` silenzio |
| `{sfx:'id'}` | effetto: `thunder hit explosion door chime magic heal wind bell step alarm` |
| `{fx:'shake'}` | `shake flash fadeout fadein redflash` |
| `{title:'Testo grande', sub:'sottotitolo'}` | cartello a schermo intero |
| `{choice:[ {t:'Opzione', then:[...passi], aff:{kai:1}, set:{x:true}, add:{dark:1}, if:"a.kai>=3", go:'scena'} ]}` | scelta. `then` esegue passi poi prosegue dopo la scelta; `go` salta a un'altra scena; `if` nasconde l'opzione se falso |
| `{if:"espr", then:[...], else:[...]}` | ramo condizionale |
| `{set:{flag:valore}}` | imposta flag |
| `{add:{flag:n}}` | somma a flag numerico (es. `{add:{dark:1}}`) |
| `{aff:{kai:1, otto:-1}}` | modifica affinità (mostra notifica ♥) |
| `{join:'otto'}` / `{leave:'bram'}` | entra/esce dal gruppo |
| `{item:'tonico', n:2}` / `{money:150}` | dà oggetti/Lumen |
| `{lore:'id'}` | sblocca voce del Codex |
| `{battle:'id'}` | combattimento; alla vittoria prosegue. Opz. `lose:'scena'` (altrimenti "riprova") |
| `{heal:true}` | cura completa |
| `{go:'scena'}` | salta a scena |
| `{map:true}` | torna alla mappa |
| `{next:'c3'}` | capitolo successivo |
| `{ending:'id'}` | mostra il finale (solo Cap.9) |

### Espressioni (`if`, `req`)
JavaScript con: `f` (flag, valori mancanti = 0), `a` (affinità: `a.kai`), `has('bram')` (nel gruppo), `lv` (livello). Es.: `"f.c3_core && a.otto>=5"`.

### Flag canonici condivisi fra capitoli (USALI con questi nomi esatti)
`f.dark` (numerico, oscurità) · `f.saved_pip` · `f.nonna_map` · `f.grinza_spared` · `f.c3_core` · `f.kai_hint` · `f.vedova_spared` · `f.kai_secret` · `f.sable_betrayed` · `f.malachar_spared` · `f.malachar_pact` · `f.malachar_dead` · `f.bram_alive` · `f.nuvola_truth` · `f.sable_redeemed` · `f.raiden_forgiven`.
Per flag locali usa il prefisso del capitolo: `f.c4_lanterna`. Ogni scena del nodo principale imposta `{set:{cN_nomenodo:true}}` per sbloccare i nodi successivi.

### ID disponibili
**Personaggi** (`@id`): `mira kai otto bram nuvola sable malachar vedova raiden revuoto elise grinza pip hanzo` + generici `guard soldier monk merchant villager child elder voice` + quelli definiti in `npcs` del capitolo. `voice` = voce senza ritratto.
**base per npcs**: `guard soldier monk merchant villager child elder noble samurai`.
**Sfondi**: `lutece_night lutece_roofs lutece_hangar skyship_deck skyship_cabin sky_open rustworks forge garden_ruins giant_hall night_market shadow_theatre cathedral crypt storm flagship silence_isles white_forest dreamscape akatsuki akatsuki_palace dojo hollow_descent hollow_throne dawn campfire black`.
**Musica**: `title lutece rust garden market choir storm silence akatsuki throne battle boss camp dawn sad tension`.
**Nemici** — `role`: `brute fast caster tank boss`. `look`: `drone soldier beast wraith golem cultist samurai mech boss_crane boss_glass boss_admiral boss_shogun boss_king`. `skills` (da 1 a 4): `strike heavy multi sweep drain poison stun heal guard charge`. Le statistiche si calcolano da `lv` e `role` (boss = molto più forte). Livello consigliato del capitolo N ≈ 2N+1; i boss lv = 2N+2.
**Oggetti**: `tonico etere fenice bomba te`.
**Alleati**: `kai otto bram nuvola sable` (tecniche gestite dal motore).

### Stile
- Battute brevi (max ~220 caratteri per passo), ritmo da visual novel, molta personalità, umorismo e momenti emotivi.
- Ogni capitolo: 1 scena `start`, 4–6 nodi principali, 3–5 nodi secondari (inclusa una scena di affinità/falò), 1–2 pattuglie, 1 bottega, 4–6 voci di lore, almeno 4–6 scelte significative con effetti su affinità/flag/oscurità, 1 boss.
- Controlla il file con: `node tools/validate.js story/cN.js`
