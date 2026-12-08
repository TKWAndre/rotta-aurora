# ROTTA D'AURORA — Game Design Document

*Gioco narrativo 2D per iPhone, offline, verticale. Visual novel + mappa d'esplorazione + combattimenti a turni. Lingua: italiano.*

---

## 0. Pilastri

1. **Il viaggio verso Est.** Ogni capitolo è un'isola più a oriente: il giocatore vive "il volo" Parigi→Tokyo trasfigurato in fantasy. All'inizio è notte fonda; alla fine (forse) sorge l'alba.
2. **Le scelte pesano.** Affinità con gli alleati, destino dei nemici, punti di Oscurità: tutto confluisce in 7 finali.
3. **Legami che crescono.** Gli alleati arrivano uno alla volta, hanno scene private (falò) e un arco personale.
4. **Bellezza procedurale.** Cieli dipinti in tempo reale: parallasse, nubi luminose, particelle, luci. Nessun asset esterno: tutto disegnato da codice, quindi leggerissimo e 100% offline.

**Durata obiettivo:** prima partita completa con side quest ~6–8 ore; con i 7 finali, scene di affinità esclusive, codex e rigiocate (con salto del testo già letto) si arriva a ~15 ore.

---

## 1. Narrativa

### 1.1 Premessa
Cento anni fa l'**Aurora** — il cuore di luce che fa sorgere il sole sul Mare di Nubi — è stata inghiottita. Da allora c'è **la Lunga Notte**: le isole volanti sopravvivono con lampade a etere. A Ovest c'è **Lutèce**, la Città delle Lampade; all'estremo Est, oltre la Tempesta Eterna, **Akatsuki**, la Città dell'Alba Spenta, dove leggende dicono che l'Aurora sia prigioniera.

**Mira Valloire**, 19 anni, apprendista accendilampade e cartografa, eredita dalla nonna **Élise** un aeroveliero, la *Libellula*, e una **Bussola d'Ottone** il cui ago non punta il nord ma l'Aurora. L'Armata di Ferro vuole la bussola. Il Coro Silente vuole distruggerla. Mira vuole solo una cosa: vedere un'alba, una volta.

### 1.2 Struttura in tre atti
| Atto | Capitoli | Tema | Svolta |
|---|---|---|---|
| I — La Partenza | 1–3 | Coraggio, trovare compagni | Bram rivela che l'Aurora non è stata *rubata* ma *inghiottita* dal Re Vuoto |
| II — La Traversata | 4–6 | Fiducia, prezzo delle scelte | Kai è figlio dello Shōgun; Sable può tradire; Malachar sconfitto |
| III — L'Alba | 7–9 + epiloghi | Sacrificio, identità | Nuvola è un frammento dell'Aurora; lo Shōgun ha stretto il patto col Re Vuoto |

### 1.3 Personaggi

**Protagonista**
- **Mira Valloire** — testarda, curiosa, ironica sotto pressione. Disegna mappe di posti mai visti. Arco: da "voglio vedere l'alba" a "voglio che tutti la vedano" (o, nel percorso oscuro, "l'alba è mia").

**Alleati** (si uniscono nel tempo)
| ID | Nome | Arriva | Chi è | Arco | Segreto |
|---|---|---|---|---|---|
| kai | **Kai Tenjō** | Cap.1 | Rōnin di Akatsuki, spadaccino, sarcastico, protettivo | Smettere di fuggire dal padre | È il figlio dello Shōgun Raiden |
| otto | **Ottavia "Otto" Brasse** | Cap.2 | Meccanica, ex-ingegnera dell'Armata, solare, rumorosa | Perdonarsi per le armi che ha costruito | Ha progettato i cannoni della nave di Malachar |
| bram | **Bram** | Cap.3 | Automa guardiano millenario, lento, saggio, parla in metafore | Accettare di essere "vivo" | Custodisce i ricordi dell'ultima alba; può sacrificarsi (Cap.7) |
| nuvola | **Nuvola** | Cap.4 | Bambina-spirito fatta di nube, curiosa, ride di tutto | Scoprire cosa è | È un frammento dell'Aurora stessa |
| sable | **Sable** | Cap.4/5 | Ladra e spia, elegante, bugiarda per mestiere | Scegliere una lealtà | Lavora per Malachar; tradisce se la fiducia è bassa (Cap.6) |

**Antagonisti**
| ID | Nome | Ruolo |
|---|---|---|
| grinza | **Capitano Grinza** | Luogotenente dell'Armata, crudele e codardo. Boss Cap.2. Risparmiabile. |
| malachar | **Ammiraglio Corvo Malachar** | Capo dell'Armata di Ferro. Vuole l'Aurora per illuminare solo le isole "meritevoli". Uomo d'onore distorto. Boss Cap.6. Risparmiabile → può tornare come alleato nel finale. |
| vedova | **La Vedova di Vetro (Sorella Ilse)** | Guida del Coro Silente, culto che venera la Notte ("nel buio nessuno vede le nostre ferite"). Boss Cap.5. Tragica: ha perso la figlia alla luce delle lampade di guerra. Risparmiabile. |
| raiden | **Shōgun Tenjō Raiden** | Padre di Kai, sovrano di Akatsuki. Ha stretto il patto col Re Vuoto: potere eterno in cambio della luce. Boss Cap.8. |
| revuoto | **Il Re Vuoto** | Entità primordiale, una fame a forma di corona. Ha inghiottito l'Aurora. Boss finale Cap.9. |

**Figure minori:** Nonna Élise (ricordi/sogni), Madama Fenn (mercante di lanterne), Pip (mozzo orfano a Lutèce), Mastro Ruggine (capo delle Officine), Sorella Nell (corista pentita), Hanzō (vecchio maestro di Kai).

### 1.4 Capitoli (trama)

**Cap.1 — Lutèce, la Città delle Lampade** *(Prologo)*
Funerale di Nonna Élise. Mira riceve la Bussola. Notte: l'Armata (Capitano Grinza) attacca il quartiere per prendere la bussola. Fuga sui tetti, incontro con Kai che la salva (e la deruba, quasi). Scelte: fidarsi di Kai; salvare Pip o la mappa della nonna. Decollo della *Libellula* sotto il fuoco. Tutorial combattimento.
*Flag:* `f.saved_pip`, `f.nonna_map`, affinità kai.

**Cap.2 — Le Officine di Ruggine**
Isola-discarica di relitti volanti. La *Libellula* è danneggiata: serve Otto. Otto è braccata dall'Armata (disertrice). Grinza torna. Boss: Grinza su un gru-mecha. Scelta: risparmiarlo o lasciarlo precipitare.
*Flag:* `f.grinza_spared`, `join otto`.

**Cap.3 — Il Giardino Sommerso dei Giganti**
Rovine di una civiltà antica avvolte da nubi. La bussola risveglia Bram. Prima rivelazione: il Re Vuoto. Side quest: trovare il **Nucleo di Riserva** (`f.c3_core`) che salverà Bram nel Cap.7.
*Flag:* `f.c3_core`, `join bram`, lore.

**Cap.4 — Il Mercato delle Lanterne**
Bazar galleggiante notturno. Nuvola appare (inseguita dai coristi). Sable ruba la bussola, poi propone un patto. Il Coro rapisce Nuvola alla fine. Kai viene riconosciuto da un samurai di Akatsuki: indizio del segreto.
*Flag:* `join nuvola`, `join sable` (temporaneo o pieno), `f.kai_hint`.

**Cap.5 — La Cattedrale del Coro Silente**
Infiltrazione nella cattedrale di vetro nero per salvare Nuvola. Storia di Sorella Ilse. Boss: Vedova di Vetro. Scelta: risparmiarla (`f.vedova_spared`) o distruggerla (+oscurità).

**Cap.6 — La Tempesta Eterna**
Attraversamento della tempesta; abbordaggio della ammiraglia *Leviatano*. Rivelazione: Kai è il figlio dello Shōgun (`f.kai_secret`). Sable: se `a.sable < 4` tradisce e consegna un frammento della bussola a Malachar (`f.sable_betrayed`). Boss: Malachar. Scelta: risparmiarlo (`f.malachar_spared`), ucciderlo, o accettarne il patto (`f.malachar_pact`, percorso "Corona di Ferro").

**Cap.7 — Le Isole del Silenzio**
Metà del viaggio, il punto più buio. La *Libellula* precipita. Bram si sacrifica per sostenere la nave — **salvo** se `f.c3_core` e `a.otto >= 5` (`f.bram_alive`). Sequenze di sogno con Nonna Élise. Rivelazione: Nuvola è un frammento dell'Aurora (`f.nuvola_truth`). Se Sable ha tradito, possibilità di redimerla (`f.sable_redeemed`).

**Cap.8 — Akatsuki, la Città dell'Alba Spenta**
La capitale dello Shōgun: bellissima e oppressa. Ribellione con Hanzō. Kai affronta il padre. Boss: Shōgun Raiden. Scelta di Kai (influenzata da `a.kai`): perdonare o condannare il padre.

**Cap.9 — Il Trono Vuoto**
Discesa nel cuore della notte sotto Akatsuki. Ogni alleato ha un momento finale. Boss: Il Re Vuoto. Scelta finale → finali.

### 1.5 Finali (7)
| ID | Titolo | Condizioni (indicative) |
|---|---|---|
| `alba_di_tutti` | **L'Alba di Tutti** (finale vero) | bram vivo, vedova e malachar risparmiati, sable non traditrice o redenta, a.kai/otto/nuvola ≥ 6, oscurità ≤ 2 |
| `prezzo_luce` | **Il Prezzo della Luce** | finale buono standard: l'alba torna ma Nuvola si dissolve per riaccenderla |
| `ronin_cartografa` | **Il Rōnin e la Cartografa** | a.kai ≥ 8, Mira sceglie di restare con Kai: alba parziale, nuova vita |
| `corona_ferro` | **Corona di Ferro** | patto con Malachar: luce solo per chi l'Armata ritiene degno |
| `regina_notte` | **La Regina della Notte** | oscurità ≥ 6: Mira assorbe l'Aurora e diventa la nuova sovrana del cielo |
| `tradimento` | **Il Furto dell'Alba** | Sable traditrice e non redenta ruba l'Aurora nel momento finale |
| `notte_eterna` | **La Notte Eterna** | sconfitta/rinuncia nel finale: il Re Vuoto vince |

---

## 2. Game Design

### 2.1 Core loop
`Scena narrativa → Mappa dell'isola (scegli nodo) → scena / combattimento / negozio / scoperta → ... → nodo principale finale → Capitolo successivo`

### 2.2 Sistemi
- **Dialoghi**: tap per avanzare, testo a macchina da scrivere, **Auto**, **Salta testo già letto** (fondamentale per i finali multipli), **Registro** delle ultime battute.
- **Scelte**: fino a 4 opzioni, alcune condizionate (mostrate solo se si soddisfano requisiti, es. affinità).
- **Affinità** (0–10+) con kai, otto, bram, nuvola, sable. Visibili come cuori nella schermata Legami. Sbloccano scene di falò e finali.
- **Oscurità** (`f.dark`): scelte crudeli o egoiste. Cambia l'aura di Mira in combattimento (+danno, −cura) e apre il finale oscuro.
- **Combattimento a turni**: gruppo fino a 4. Azioni: Attacca, Tecnica (costa Etere), Oggetto, Difendi. Ordine per Velocità. Nemici con intenti/abilità (colpo pesante, veleno, stordimento, cura, scudo, carica).
- **Progressione**: XP condivisa, livelli 1–30, statistiche automatiche. Tecniche nuove ai livelli 1/5/12/20.
- **Economia**: Lumen (monete), negozi su ogni isola: Tonico, Etere, Piuma di Fenice, Bomba a Mano, Tè di Akatsuki.
- **Codex**: voci di lore sbloccabili (≈40). **Galleria Finali**.
- **Salvataggio**: autosave ad ogni scena + 3 slot manuali. Funziona offline (localStorage).

### 2.3 Tecniche del gruppo
| Personaggio | Ruolo | Tecniche |
|---|---|---|
| Mira | Supporto/luce | Lampo di Lanterna (danno+acceca), Cura d'Etere, Mappa Stellare (buff attacco al gruppo), Alba Interiore (grande danno luce) |
| Kai | Attaccante | Fendente Iai (critico alto), Danza delle Lame (multi), Postura del Vento (contrattacco), Taglio dell'Alba |
| Otto | Tecnica | Chiave Inglese Esplosiva, Torretta (danno ogni turno), Riparazione Rapida, Cannone Brasse |
| Bram | Tank | Scudo di Pietra (protegge alleato), Pugno Antico, Ricordo dell'Alba (cura gruppo), Sentinella |
| Nuvola | Mago | Pioggia di Stelle (danno a tutti), Bruma (schivata), Canto della Nube (rianima), Frammento d'Aurora |
| Sable | Ladro | Pugnale Avvelenato, Furto (Lumen/oggetti), Ombra (evasione), Esecuzione |

### 2.4 Curva di difficoltà
Livello consigliato: Cap.N ≈ 2N+1 (Cap.1: 2, Cap.9: 19). Nodi "Pattuglia" ripetibili per livellare. Sconfitta → riprova dal combattimento (nessuna frustrazione in volo).

---

## 3. Level Design

Ogni isola è una **mappa a nodi** dipinta (vista dall'alto-prospettiva), 6–10 nodi collegati da sentieri luminosi.

Tipi di nodo:
- ◆ **Principale** (oro) — avanza la trama
- ● **Secondario** (azzurro) — side quest, scene d'affinità
- ✦ **Scoperta** (viola) — lore, oggetti
- ⚔ **Pattuglia** (rosso) — combattimento ripetibile
- ⌂ **Bottega** (verde) — negozio
- 🔥 **Falò** — scena d'affinità con un alleato, riposo (cura completa)

| Cap | Isola | Nodi principali | Side quest tipo |
|---|---|---|---|
| 1 | Lutèce | Funerale → Officina della Nonna → Tetti → Hangar | Pip il mozzo; il Lampionaio cieco; Mappa della Nonna |
| 2 | Officine di Ruggine | Molo → Cimitero di Navi → Laboratorio di Otto → Gru di Grinza | Pezzi per la Libellula; il robot-cane; debito di Otto |
| 3 | Giardino dei Giganti | Scalinata → Serra Sommersa → Sala del Gigante | Nucleo di Riserva; i fiori di luce; murales |
| 4 | Mercato delle Lanterne | Ingresso → Bancarelle → Teatro d'Ombre → Molo Est | Lanterna perduta; gioco d'azzardo; ricercato Kai |
| 5 | Cattedrale | Navata → Organo → Cripta → Rosone | Sorella Nell; vetrate; prigionieri |
| 6 | Tempesta | Ponte → Stiva → Ponte del Leviatano | Riparazioni in volo; fulmini; diario di Malachar |
| 7 | Isole del Silenzio | Relitto → Foresta Bianca → Specchio → Sogno | Ricordi di Élise; cimitero di navi; Sable |
| 8 | Akatsuki | Porto → Quartiere Basso → Dojo di Hanzō → Palazzo | Ribelli; tè cerimoniale; ciliegi neri |
| 9 | Trono Vuoto | Discesa → Prove degli alleati → Trono | Momenti finali di ogni alleato |

---

## 4. Art Direction (2D procedurale)
- **Palette per atto:** Atto I blu notte + oro lampade; Atto II viola, magenta, verde acido della tempesta; Atto III bianco-argento, rosso lacca, e infine rosa-oro dell'alba.
- **Sfondi**: 4–6 livelli di parallasse animati (cielo a gradiente, stelle scintillanti, luna con alone, nubi soffici, skyline/rovine in silhouette, primo piano), luci volumetriche, particelle (braci, lucciole, pioggia, petali, neve, scintille).
- **Ritratti**: busti stilizzati in silhouette con rim-light colorato, occhi luminosi, espressioni (neutro, felice, triste, arrabbiato, sorpreso, serio, ferito). Respirazione animata.
- **UI**: vetro smerigliato, bordi oro sottili, tipografia serif elegante per titoli.
- **Combattimento**: sagome nemiche procedurali (droni, soldati, bestie, spettri, boss giganti), numeri danno, flash, tremolio.

---

## 5. SFX Design (sintesi Web Audio, nessun file)
| Evento | Suono |
|---|---|
| Avanza testo | "tick" morbido di carillon, pitch leggermente casuale |
| Battitura testo | blip vocale per personaggio (Mira medio, Kai grave, Nuvola acuto, Bram metallico) |
| Scelta | doppia nota cristallina |
| Affinità ↑ | arpeggio ascendente + scintillio |
| Oscurità ↑ | nota bassa dissonante con riverbero |
| Attacco | rumore filtrato "whoosh" + impatto |
| Critico | impatto + campana |
| Cura | glissando ascendente |
| Sconfitta nemico | dissolvenza di rumore + nota |
| Vittoria | fanfara breve |
| Level up | arpeggio maggiore lungo |
| Apertura mappa | soffio di vento + campanella |
| Oggetto/Lore | carillon |
| Tuono (tempesta) | rumore a bassa frequenza |

## 6. Music Design (sequencer procedurale Web Audio)
Ogni area ha un **tema generativo**: tonalità, modo, tempo, strumenti sintetizzati (pad, arpa pizzicata, campane, basso, percussioni leggere). Loop dinamici senza file.

| Tema | Uso | Tonalità/modo | BPM | Carattere |
|---|---|---|---|---|
| `title` | Menu | Re dorico | 70 | malinconico, arpa e pad |
| `lutece` | Cap.1 | Fa maggiore | 84 | valzer-carillon, nostalgico |
| `rust` | Cap.2 | Mi minore | 100 | percussivo, metallico |
| `garden` | Cap.3 | La lidio | 66 | eterico, campane |
| `market` | Cap.4 | Re frigio | 108 | esotico, pizzicato |
| `choir` | Cap.5 | Do minore | 60 | organo, cori sintetici |
| `storm` | Cap.6 | Si minore | 120 | teso, basso pulsante |
| `silence` | Cap.7 | Mi eolio | 54 | rarefatto, pianoforte |
| `akatsuki` | Cap.8 | pentatonica (In) | 90 | koto sintetico, taiko |
| `throne` | Cap.9 | Do# minore | 72 | oscuro, epico |
| `battle` | Combattimento | La minore | 140 | energico |
| `boss` | Boss | Re minore | 150 | drammatico |
| `camp` | Falò | Sol maggiore | 72 | caldo, intimo |
| `dawn` | Finali buoni | Re maggiore | 76 | crescendo luminoso |
| `sad` | Momenti tristi | Si♭ minore | 58 | lento |
