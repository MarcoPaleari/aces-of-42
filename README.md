# Aces of '42 — Cieli d'Europa

Gioco arcade tattico a turni ispirato a SteamBirds. Consulta il [piano di lavoro](docs/ROADMAP.md) e l’[indice della campagna](docs/CAMPAIGN.md).

## Giocare

Apri **`gioco.html`** nel browser, anche senza connessione: missioni, immagini, stili e font sono incorporati. Per un'esperienza su iPhone apri il file o un sito che lo ospita in Safari; la compatibilità su dispositivo fisico va ancora verificata.

**Inizia campagna** apre la Scuola di volo. Basta una stella per sbloccare la missione successiva. **Continua campagna** apre la prossima missione e ogni scheda attiva permette di rigiocare quella missione. **Missioni** riapre la selezione durante la partita e **Torna** riprende il turno in corso. Avviare una missione dalla scheda ricomincia dal briefing. Rigiocare conserva i migliori risultati.

Da **Menu** puoi passare dagli Alleati (predefiniti) all’Asse e accedere al Laboratorio. Gli sblocchi sono condivisi, le stelle separate per fazione. Il browser conserva i risultati e la preferenza di fazione sul dispositivo, se la memoria locale è disponibile. I vecchi salvataggi danno accesso fino alla missione successiva all’ultima vinta, anche se mancano risultati intermedi.

Il bordo della mappa è pericoloso: pianifica per tempo la virata. Una rotta che tocca il bordo viene segnalata e l'aereo viene perso se il turno viene eseguito. Il gioco non modifica la traiettoria per evitare l'impatto.

Inizia dalla **Scuola di volo** e segui le indicazioni sulla mappa. Tocca un aereo per selezionarlo e pianifica la rotta trascinando il mirino. I bonus disponibili compaiono accanto alla destinazione della rotta; toccali per attivarli o disattivarli. Premi **Esegui** per risolvere simultaneamente le mosse. Il pulsante `?` apre la guida e le opzioni della colonna sonora. Al lancio della missione, la musica del briefing sfuma in quella di attesa. La modalità automatica usa estratti alternati e reagisce agli allarmi e ai contatti. Se un’unità alleata subisce danni che la portano al 35% di integrità o meno, la tensione sale. Due turni tranquilli riportano all’attesa. Vittoria e sconfitta hanno un finale di circa cinque secondi, senza ripetizioni. Dal Menu o dalla guida puoi anche ascoltare un brano intero, alternarli tutti o disattivare la musica. Le trasmissioni sono scritte e segnalate da un breve fruscio e due bip. Il comando audio di gioco silenzia gli effetti. Per l'apertura locale conserva la cartella `assets` accanto a `gioco.html`. I crediti sono in [assets/music/README.md](assets/music/README.md).

## IA nemica

L’IA confronta combinazioni di rotte della squadriglia e proietta alcuni turni senza leggere le rotte impostate dal giocatore. I parametri `horizon` (turni, predefinito 2), `beamWidth`, `maxNodes`, `choicesPerPlane` e `combinations` sono in `src/team-ai.js`: dopo una modifica eseguire `npm run build`. Il limite `maxNodes` riguarda i nodi di ricerca, non le singole rotte generate; tempi e combinazioni crescono aumentando i parametri e il numero di aerei.

La previsione è approssimata: valuta posizioni e opportunità di tiro, ma non simula danni, missili, rinforzi o tutti gli eventi lungo le traiettorie. Le tre ipotesi di virata del giocatore servono a valutare il turno corrente della proiezione; nei turni successivi si usa una posizione stimata in volo rettilineo.

## Modificare le missioni

Modifica `content/missions/` per le missioni, `content/aircraft/` per i velivoli, `content/structures/` per il vocabolario delle strutture e `content/abilities.json` per i bonus. Il gioco contiene dieci missioni di campagna giocabili in due atti e consente di scegliere entrambe le prospettive; la Scuola di volo è separata. I cinque scenari sperimentali, incluso quello con missili, sono in `content/scenari-prova.json` e nel Menu hanno il prefisso «Prova»: appartengono al laboratorio, non alla campagna. Il traguardo deciso è di venti missioni in quattro atti, cinque per atto, oltre all’addestramento; gli atti III e IV sono ancora proposte. Consulta [docs/CAMPAIGN.md](docs/CAMPAIGN.md) per indice, stato e punti da collaudare. Esegui `npm run build` con Node.js 20 o successivo. La build valida i riferimenti e genera `gioco.html` e `index.html` dai sorgenti del progetto. Il prototipo originale resta un riferimento storico e non viene letto. Il template `src/game-template.html` include il programma principale `src/game.js.in`. I segnaposto `@@MODULE:nome.js@@` indicano dove inserire ciascun modulo JavaScript di `src/`. Dopo ogni modifica esegui `npm test`. Il formato è descritto in [docs/missioni.md](docs/missioni.md).

Per ospitare il gioco online pubblica `index.html` su un hosting statico. `npm run serve` è facoltativo e serve soltanto per provarlo in locale; per giocare aprendo `gioco.html` non occorre.

Per distribuire il gioco servono `gioco.html` (oppure `index.html`) e la cartella `assets/music/` con i dodici MP3 della colonna sonora. Il vecchio `malta.mp3` è escluso. I crediti musicali sono in [assets/music/README.md](assets/music/README.md). Le licenze di Tailwind e dei font sono incluse nel file HTML.

### Stili e font

La build incorpora `src/tailwind.css` e i WOFF2 in `src/fonts/`, senza scaricare dipendenze. Gli stili sono compilati con Tailwind CSS 3.4.17 (licenza [MIT](src/TAILWIND-LICENSE.txt)); Cinzel e Inter provengono da Google Fonts e sono distribuiti con licenza SIL Open Font License 1.1 ([Cinzel](src/fonts/CINZEL-OFL.txt), [Inter](src/fonts/INTER-OFL.txt)). `src/fonts/fonts.css` conserva gli intervalli Unicode e i riferimenti ai file originali; la build li sostituisce con dati incorporati.

Quando cambiano le classi Tailwind nel template o nei sorgenti JavaScript, rigenera `src/tailwind.css` dalla radice con `npx --yes tailwindcss@3.4.17 -i src/tailwind-input.css -o src/tailwind.css --content './src/**/*.{html,js,in}'`, quindi esegui `npm test` e includi il CSS aggiornato. Questo comando di manutenzione può richiedere la rete per acquisire Tailwind; `npm run build` e `npm test` non la richiedono. Le classi generate dinamicamente devono comparire intere nei sorgenti, affinché Tailwind le rilevi.

## Repository e pubblicazione

Il codice è su [GitHub: MarcoPaleari/aces-of-42](https://github.com/MarcoPaleari/aces-of-42). Il branch `main` viene pubblicato con GitHub Pages all'indirizzo [marcopaleari.github.io/aces-of-42](https://marcopaleari.github.io/aces-of-42/), usato per provare il gioco sui diversi dispositivi.

Dopo modifiche al gioco, esegui `npm run build` e `npm test`, includi nel commit i file generati aggiornati, poi esegui `git push origin main`. Verifica l'esito della pubblicazione nella pagina [GitHub Actions](https://github.com/MarcoPaleari/aces-of-42/actions). Se il remote non è configurato, aggiungilo con `git remote add origin https://github.com/MarcoPaleari/aces-of-42.git`. L'accesso in scrittura richiede un account GitHub autorizzato; non inserire credenziali nei file del progetto.

Le istruzioni di lavoro per Codex e altri agenti sono in [AGENTS.md](AGENTS.md).

## Stato

Lo stato della campagna e i collaudi narrativi ancora da fare sono in [docs/CAMPAIGN.md](docs/CAMPAIGN.md). Verifiche tecniche e limiti sono descritti in [docs/test.md](docs/test.md); gli scenari di laboratorio restano distinti dalle missioni di campagna.

Strutture, aerei e mappe possono usare immagini configurabili, incorporate nella build per l’uso offline: vedi [Immagini delle strutture](docs/missioni.md#immagini-delle-strutture) e [Immagini degli aerei e delle mappe](docs/missioni.md#immagini-degli-aerei-e-delle-mappe).

## Regola fondamentale per gli insegnamenti

Le nuove meccaniche si introducono con dimostrazioni grafiche che usano gli stessi velivoli e simboli del gioco. Le parole sono brevi indicazioni di supporto: non sostituiscono immagini, confronti visivi o esempi guidati.

Dopo aver premuto **Esegui**, scegli **Rivedi turno** durante la pianificazione successiva o nella schermata del risultato. Premi **½×** per rallentare la riproduzione. Alla fine torni automaticamente alla partita. Puoi interrompere il replay con **Chiudi** o Esc. Il gioco conserva in memoria soltanto l’ultimo turno della missione corrente.
