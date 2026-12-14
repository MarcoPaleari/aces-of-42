# Aces of '42 — Cieli d'Europa

Gioco arcade tattico a turni ispirato a SteamBirds. Consulta il [piano di lavoro](docs/ROADMAP.md) e l’[indice della campagna](docs/CAMPAIGN.md).

## Giocare

Apri **`gioco.html`** nel browser. Non è necessario avviare un server per caricare le missioni: il file generato le contiene già. Come il prototipo originale, la pagina utilizza Tailwind e font caricati dalla rete: senza connessione la presentazione potrebbe non funzionare correttamente. Per un'esperienza su iPhone apri il file o un sito che lo ospita in Safari; la compatibilità su dispositivo fisico va ancora verificata.

Il bordo della mappa è pericoloso: pianifica per tempo la virata. Una rotta che tocca il bordo viene segnalata e l'aereo viene perso se il turno viene eseguito. Il gioco non modifica la traiettoria per evitare l'impatto.

Inizia dalla **Scuola di volo** e segui le indicazioni sulla mappa. Tocca un aereo per selezionarlo e pianifica la rotta trascinando il mirino. I bonus disponibili compaiono accanto alla destinazione della rotta; toccali per attivarli o disattivarli. Premi **Esegui** per risolvere simultaneamente le mosse. Il pulsante `?` apre la guida e le opzioni della colonna sonora. I due brani MP3 in `assets/music/` partono dopo la prima interazione; puoi scegliere un brano, alternarli o disattivarli. Per l'apertura locale conserva la cartella `assets` accanto a `gioco.html`. I crediti sono in [assets/music/README.md](assets/music/README.md).

## IA nemica

L’IA confronta combinazioni di rotte della squadriglia e proietta alcuni turni senza leggere le rotte impostate dal giocatore. I parametri `horizon` (turni, predefinito 2), `beamWidth`, `maxNodes`, `choicesPerPlane` e `combinations` sono in `src/team-ai.js`: dopo una modifica eseguire `npm run build`. Il limite `maxNodes` riguarda i nodi di ricerca, non le singole rotte generate; tempi e combinazioni crescono aumentando i parametri e il numero di aerei.

La previsione è approssimata: valuta posizioni e opportunità di tiro, ma non simula danni, missili, rinforzi o tutti gli eventi lungo le traiettorie. Le tre ipotesi di virata del giocatore servono a valutare il turno corrente della proiezione; nei turni successivi si usa una posizione stimata in volo rettilineo.

## Modificare le missioni

Modifica `content/missions/` per le missioni, `content/aircraft/` per i velivoli, `content/structures/` per il vocabolario delle strutture e `content/abilities.json` per i bonus. Il gioco contiene dieci missioni di campagna giocabili in due atti e consente di scegliere entrambe le prospettive; la Scuola di volo è separata. I cinque scenari sperimentali, incluso quello con missili, sono in `content/scenari-prova.json` e nel selettore hanno il prefisso «Prova»: appartengono al laboratorio, non alla campagna. Il traguardo deciso è di venti missioni in quattro atti, cinque per atto, oltre all’addestramento; gli atti III e IV sono ancora proposte. Consulta [docs/CAMPAIGN.md](docs/CAMPAIGN.md) per indice, stato e punti da collaudare. Esegui `npm run build` con Node.js 20 o successivo. La build valida i riferimenti e genera `gioco.html` e `index.html` dai sorgenti del progetto. Il prototipo originale resta un riferimento storico e non viene letto. Il template `src/game-template.html` include il programma principale `src/game.js.in`. I segnaposto `@@MODULE:nome.js@@` indicano dove inserire ciascun modulo JavaScript di `src/`. Dopo ogni modifica esegui `npm test`. Il formato è descritto in [docs/missioni.md](docs/missioni.md).

Per ospitare il gioco online pubblica `index.html` su un hosting statico. `npm run serve` è facoltativo e serve soltanto per provarlo in locale; per giocare aprendo `gioco.html` non occorre.

## Repository e pubblicazione

Il codice è su [GitHub: MarcoPaleari/aces-of-42](https://github.com/MarcoPaleari/aces-of-42). Il branch `main` viene pubblicato con GitHub Pages all'indirizzo [marcopaleari.github.io/aces-of-42](https://marcopaleari.github.io/aces-of-42/), usato per provare il gioco sui diversi dispositivi.

Dopo modifiche al gioco, esegui `npm run build` e `npm test`, includi nel commit i file generati aggiornati, poi esegui `git push origin main`. Verifica l'esito della pubblicazione nella pagina [GitHub Actions](https://github.com/MarcoPaleari/aces-of-42/actions). Se il remote non è configurato, aggiungilo con `git remote add origin https://github.com/MarcoPaleari/aces-of-42.git`. L'accesso in scrittura richiede un account GitHub autorizzato; non inserire credenziali nei file del progetto.

Le istruzioni di lavoro per Codex e altri agenti sono in [AGENTS.md](AGENTS.md).

## Stato

Lo stato della campagna e i collaudi narrativi ancora da fare sono in [docs/CAMPAIGN.md](docs/CAMPAIGN.md). Verifiche tecniche e limiti sono descritti in [docs/test.md](docs/test.md); gli scenari di laboratorio restano distinti dalle missioni di campagna.

Strutture, aerei e mappe possono usare immagini configurabili, incorporate nella build per l’uso offline: vedi [Immagini delle strutture](docs/missioni.md#immagini-delle-strutture) e [Immagini degli aerei e delle mappe](docs/missioni.md#immagini-degli-aerei-e-delle-mappe).

## Regola fondamentale per gli insegnamenti

Le nuove meccaniche si introducono con dimostrazioni grafiche che usano gli stessi velivoli e simboli del gioco. Le parole sono brevi indicazioni di supporto: non sostituiscono immagini, confronti visivi o esempi guidati.
