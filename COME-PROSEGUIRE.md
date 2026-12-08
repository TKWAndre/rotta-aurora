# Come proseguire Rotta d'Aurora

Note per riprendere il lavoro senza dover rileggere tutto il codice. Aggiornate l'8 dicembre 2026.

## 1. Dove siamo

La storia è completa e giocabile dall'inizio alla fine: 9 capitoli, 158 scene, 57 battaglie, 7 finali.
`node tools/check.js` non trova riferimenti rotti. L'ultima pubblicazione è `aurora-20261120-164547`.

**Attenzione:** questo repository contiene la versione web pubblicata. Il documento di design (GDD),
la SPEC e gli strumenti di build e test originali sono sull'SSD di Andrea (`/Volumes/TKWDrive`), non qui.
Se si modifica il gioco da qui e poi si ripubblica dall'SSD, le modifiche fatte qui vanno riportate là.

## 2. Come è fatta una scena

Ogni capitolo chiama `G.chapter({...})` con `id`, `num`, `title`, `subtitle`, `music`, `start` (scena iniziale),
`map` (nodi e collegamenti), `npcs`, `enemies`, `battles`, `lore` e `scenes`.

Una scena è una lista di passi, eseguiti in ordine:

| Passo | Effetto |
| --- | --- |
| `"testo"` | narrazione |
| `"@kai:happy testo"` | battuta di un personaggio (espressioni: happy, sad, angry, surprised, serious, hurt) |
| `"@elise[Lettera di Élise] testo"` | battuta con nome mostrato diverso |
| `{bg:'lutece_night'}` | cambia sfondo (registro `BG` in `js/art.js`) |
| `{music:'storm'}` / `{music:null}` | cambia o ferma la musica (`THEMES` in `js/audio.js`) |
| `{sfx:'chime'}` | effetto sonoro (`sfxF` in `js/audio.js`) |
| `{fx:'shake'}` | shake, flash, redflash, fadeout, fadein |
| `{title:'…', sub:'…'}` | cartello a tutto schermo |
| `{cine:'c7_bram'}` | cinematica da `story/cinematics.js` |
| `{set:{flag:true}}` / `{add:{dark:1}}` | imposta o somma un flag |
| `{aff:{kai:1}}` | affinità con un compagno |
| `{join:'otto'}` / `{leave:'sable'}` | entra o esce dal gruppo |
| `{item:'tonico', n:2}` / `{money:40}` / `{lore:'c1_notte'}` / `{heal:true}` | oggetti, Lumen, codex, cura |
| `{battle:'c1_boss', lose:'scena'}` | battaglia; alla sconfitta si può riprovare (anche in modalità Storia); con `lose` compare anche «Ritirati», che porta a quella scena |
| `{choice:[{t:'…', if:'…', set/add/aff, then:[…], go:'scena'}]}` | scelta; `if` la rende visibile solo se vera |
| `{if:'…', then:[…], else:[…]}` | ramo condizionale |
| `{go:'scena'}` / `{next:'c3'}` / `{ending:'prezzo_luce'}` | salta a una scena, al capitolo successivo o a un finale |

Le condizioni sono espressioni JavaScript con `f` (flag), `a` (affinità), `has('bram')` (è nel gruppo) e `lv` (livello).
Un flag mai impostato vale 0. I nodi della mappa usano la stessa sintassi in `req`.

## 3. I finali

Si decidono nel capitolo 9 (`c9_finale` → `c9_furto` / `c9_patto` / `c9_tentazione` → `c9_scelta`):

| Finale | Come si ottiene |
| --- | --- |
| L'Alba di Tutti | Bram vivo, Vedova e Malachar risparmiati, nessun patto con Malachar, Sable leale o redenta, affinità Kai, Otto e Nuvola ≥ 6, oscurità ≤ 2 |
| Il Rōnin e la Cartografa | affinità Kai ≥ 8 |
| Il Prezzo della Luce | lasciar andare Nuvola (sempre disponibile) |
| Corona di Ferro | patto con Malachar e scegliere di onorarlo |
| La Regina della Notte | oscurità ≥ 6 e prendere l'Aurora per sé |
| Il Furto dell'Alba | Sable ha tradito e non è stata redenta |
| La Notte Eterna | rifiutare il sacrificio di Nuvola, oppure perdere contro il Re Vuoto e ritirarsi |

## 4. Prima di pubblicare

1. `node tools/check.js` deve finire con «Tutto a posto».
2. Se si aggiunge un file in `js/`, `story/` o `cine/`, va aggiunto anche in `index.html` (lista `FILES`) e in `sw.js`
   (`CORE` o `EXTRA`). Il controllo lo segnala.
3. Cambiare `const V` in `sw.js` con la data e l'ora del rilascio.
4. Provarlo in locale (`python3 -m http.server 8000`) e su iPhone.

## 5. Idee per il futuro

- Selezione del capitolo dal menu dopo aver finito il gioco.
- Altre illustrazioni per le inquadrature che oggi usano solo lo sfondo disegnato (es. `c7_bram`, terza inquadratura dei finali).
- Playtest e bilanciamento delle battaglie capitolo per capitolo.
- Un test automatico che gioca una partita intera nel browser.
