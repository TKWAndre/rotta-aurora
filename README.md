# Rotta d'Aurora

Gioco narrativo 2D per iPhone, in italiano. Si gioca nel browser e si installa come app (PWA):
dopo il primo avvio completo funziona anche offline.

Mira Valloire, lampionaia e cartografa di Lutèce, eredita dalla nonna Élise una bussola che non punta
il nord ma l'Aurora, il cuore di luce inghiottito cent'anni fa. Con la Libellula, un vecchio aeroveliero,
attraversa il Mare di Nubi verso Est, fino ad Akatsuki e al Trono Vuoto.

## Cosa contiene

- **9 capitoli**, ciascuno con una mappa a nodi (storia, missioni secondarie, negozi, battaglie, codex, falò).
- **158 scene** di dialogo con scelte, affinità con i compagni e un indicatore nascosto di oscurità (`dark`).
- **57 battaglie** a turni con 6 compagni giocabili: Mira, Kai, Otto, Bram, Nuvola, Sable.
- **7 finali**, decisi dalle scelte fatte in tutto il gioco (vedi `COME-PROSEGUIRE.md`).
- **18 cinematiche** con 12 illustrazioni in `cine/`; le altre inquadrature usano gli sfondi disegnati dal codice.
- Musica ed effetti generati dal codice (Web Audio), nessun file audio.
- 3 slot di salvataggio più l'autosalvataggio, e Nuova Partita+ dopo il primo finale.

| Cap. | Titolo |
| --- | --- |
| 1 | Lutèce, la Città delle Lampade |
| 2 | Le Officine di Ruggine |
| 3 | Il Giardino Sommerso dei Giganti |
| 4 | Il Mercato delle Lanterne |
| 5 | La Cattedrale del Coro Silente |
| 6 | La Tempesta Eterna |
| 7 | Le Isole del Silenzio |
| 8 | Akatsuki, la Città dell'Alba Spenta |
| 9 | Il Trono Vuoto |

## Struttura

```
index.html          interfaccia, stile e caricatore degli script (in ordine, con ritentativi)
sw.js               service worker: cache offline, versione in `const V`
manifest.json       dati dell'app installabile
js/engine.js        motore: stato, interprete delle scene, battaglie, menu, salvataggi, finali
js/art.js           sfondi procedurali (registro BG)
js/world.js, rooms.js, pixel.js, sprites.js, modern.js   mappa esplorabile, personaggi, resa pixel
js/audio.js         musica (registro THEMES) ed effetti (sfxF)
story/c1.js … c9.js un file per capitolo: mappa, PNG, nemici, battaglie, codex, scene
story/cinematics.js cinematiche (<capitolo>_intro, end_<finale>, altre richiamate con {cine:'id'})
cine/*.jpg          illustrazioni delle cinematiche
icons/              icone dell'app
tools/check.js      controllo di integrità dei contenuti
```

## Provarlo in locale

Serve un server qualsiasi, perché il service worker non parte da `file://`:

```
python3 -m http.server 8000
```

poi apri `http://localhost:8000`.

## Controllo prima di pubblicare

```
node tools/check.js
```

Verifica che ogni scena, battaglia, nemico, voce di codex, oggetto, personaggio, sfondo, musica, effetto,
cinematica, immagine e capitolo citato esista davvero, che ogni condizione legga flag impostati da qualche
scena, che tutti e 7 i finali siano raggiungibili e che `index.html` e `sw.js` elenchino tutti i file.
Esce con errore se qualcosa non torna.

## Pubblicazione

Il sito è servito da GitHub Pages (`.nojekyll`). Per ogni rilascio cambia `const V` in `sw.js`
(es. `aurora-AAAAMMGG-hhmmss`), altrimenti gli iPhone continuano a usare la versione in cache.
