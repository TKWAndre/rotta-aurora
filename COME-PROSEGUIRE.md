# Come proseguire Rotta d'Aurora

Note per riprendere il lavoro senza dover rileggere tutto il codice. Aggiornate l'8 dicembre 2026.

## 1. Dove siamo

La storia è completa e giocabile dall'inizio alla fine: 9 capitoli, 158 scene, 57 battaglie, 7 finali,
circa 50.000 parole per percorso. L'ultima pubblicazione è `aurora-20261120-164547` (20 novembre 2026).

Stato dei controlli all'8 dicembre:
- `node tools/check.js`: nessun errore.
- `node tools/validate.js`: 0 errori, 0 avvisi.
- `node tools/simulate.js 500`: tutti e 7 i finali raggiunti, nessun problema.

L'ultimo lavoro fatto (20 novembre) è stata una revisione di coerenza della trama: la Lunga Notte dura cent'anni
ovunque, la bussola di Élise ha un'unica origine (ago dalle Isole del Silenzio sessant'anni fa, cassa d'ottone
regalata da Bram quarantun anni fa), Sable ha un fratello, Theo, la figlia di Ilse si chiama Lieve.
Rispettare queste scelte nelle scene nuove.

## 2. Dove sta il codice

Fino all'8 dicembre la fonte era una cartella di lavoro sull'SSD di Andrea:
`/Volumes/TKWDrive/Export sessioni Claude 2026-12-08/Cartelle di lavoro/scratch-2026-11-19-0e690c/game/`.
Lì `tools/publish.sh` copiava il gioco in `dist/` (che era il clone di questo repository) e faceva il push.
I file del gioco sull'SSD sono identici a quelli qui.

Da adesso questo repository contiene tutto: gioco, `GDD.md`, `SPEC.md` e gli strumenti in `tools/`.
**Conviene lavorare da una copia di questo repository** (`git clone`) invece che dalla cartella dell'SSD.
Se si usa ancora la vecchia cartella, `tools/publish.sh` ora fa prima `git pull` in `dist/`,
così non va in conflitto con le modifiche fatte su GitHub; ma le modifiche ai documenti e agli strumenti
fatte qui non arrivano da sole sull'SSD.

Aspetto dei nemici (13 dicembre): ogni nemico in `story/cN.js` ha `skin`, il disegno pixel di `js/bestiary.js`
(le fazioni umane usano `charSprite` con colori propri, le creature hanno un disegno a mano). `look` resta per
il disegno vettoriale di riserva. Per un nemico nuovo: riusare la skin della sua fazione o aggiungerne una in
`bestiary.js`; `tools/validate.js` segnala le skin che non esistono. Volti dei ritratti: sesso ed età di ogni
personaggio stanno nella tabella `WHO` di `js/art.js`; i secondari prendono pelle, capelli e acconciatura da
`hashOf(id)`. La musica è composta in `compose()` di `js/audio.js` (32 battute A A B C).

## 3. Come scrivere o modificare una scena

Il formato completo è in `SPEC.md`: struttura di un capitolo, tutti i passi di una scena, le espressioni
delle condizioni, i flag condivisi tra capitoli, gli ID di personaggi, sfondi, musiche, nemici e oggetti.
La storia, i personaggi e i finali previsti sono in `GDD.md`.

Due cose che `SPEC.md` non dice:
- `{cine:'id'}` riproduce una cinematica da `story/cinematics.js`. Quelle `<capitolo>_intro` e `end_<finale>`
  partono da sole all'inizio del capitolo e prima dei titoli del finale.
- Una battaglia persa offre sempre «Riprova» e «Riprova (modalità Storia)»; con `lose:'scena'` compare anche
  «Ritirati», che porta a quella scena.

## 4. I finali, come sono davvero nel codice

Si decidono nel capitolo 9 (`c9_finale` → `c9_furto` / `c9_patto` / `c9_tentazione` → `c9_scelta`):

| Finale | Come si ottiene |
| --- | --- |
| L'Alba di Tutti | Bram vivo, Vedova e Malachar risparmiati, nessun patto con Malachar, Sable leale o redenta, affinità Kai ≥ 28, Otto ≥ 22, Nuvola ≥ 16, oscurità ≤ 3 |
| Il Rōnin e la Cartografa | affinità Kai ≥ 38 |
| Il Prezzo della Luce | lasciar andare Nuvola (sempre disponibile) |
| Corona di Ferro | patto con Malachar e scegliere di onorarlo |
| La Regina della Notte | oscurità ≥ 6 e prendere l'Aurora per sé |
| Il Furto dell'Alba | Sable ha tradito e non è stata redenta |
| La Notte Eterna | rifiutare il sacrificio di Nuvola, oppure perdere contro il Re Vuoto e ritirarsi |

Le soglie sono state alzate l'8 dicembre perché l'affinità si accumula molto (un giocatore gentile chiude con
Kai intorno a 45). Diverse scelte «pratiche» nei capitoli 1, 3, 5, 6, 8 e 9 non aggiungono più oscurità.
In simulazione un giocatore gentile arriva all'Alba di Tutti circa 4 volte su 10; uno casuale mai.
Con oscurità ≥ 8 le cure di Mira sono più deboli e i suoi colpi più forti.

## 5. Prima di pubblicare

1. `node tools/check.js`, `node tools/validate.js` e `node tools/simulate.js 3000` senza errori.
2. Se si aggiunge un file in `js/`, `story/` o `cine/`, va aggiunto anche in `index.html` (lista `FILES`) e in `sw.js`
   (`CORE` o `EXTRA`). `check.js` lo segnala.
3. Provarlo in locale (`python3 -m http.server 8791`) e, se possibile, `node tools/regress.mjs` (serve Chrome su macOS).
4. `sh tools/publish.sh`: cambia da solo `const V` in `sw.js`, fa commit e push. Gli iPhone si aggiornano alla prima apertura online.

## 6. Idee per il futuro

Già fatte (dicembre 2026): Scegli capitolo dopo un finale, prezzi che crescono col capitolo, più scelte nelle scene lunghe,
canvas a 3x con ritorno automatico a 2x, dissolvenze a retinatura e panoramiche che non si fermano al bordo nelle cinematiche,
controlli automatici su GitHub (`.github/workflows/controlli.yml`), seconda fase del Re Vuoto (`phase2` nei nemici),
modalità Difficile (si sblocca dopo il primo finale), soglia «✦ profondo» nei Legami (38, quella del finale del Rōnin),
rilettura completa della trama con 25 incoerenze corrette.

Restano:
- Altre illustrazioni con gli script in `tools/blender/` per le inquadrature che oggi usano solo lo sfondo disegnato (serve Blender sul Mac).
- Bilanciare l'oscurità (vedi sezione 4) capitolo per capitolo.
- Da verificare nella trama: Pip e il fischietto di c1, il lasciapassare di Sorba, Fenn (la rilettura non li ha seguiti fino in fondo).
