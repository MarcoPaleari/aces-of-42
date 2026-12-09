# Aces of '42 — progetto del gioco web

## Obiettivo

Ricostruire il prototipo come gioco arcade di combattimento aereo a turni, ambientato nella Seconda guerra mondiale, aperto ai contributi della comunità. Il file HTML originale rimane nella posizione attuale e non viene modificato.

## Scelte di progetto

Sono stati considerati due approcci: riorganizzare una copia del prototipo, oppure ricostruire un'applicazione modulare usando il prototipo come riferimento. È stato scelto il secondo, per rendere più facile evolvere gioco e contenuti. La ricostruzione procederà per risultati giocabili verificabili.

Il gioco sarà un'unica applicazione web statica, fruibile da link su PC, telefono e tablet, senza versioni native separate. Il supporto offline è un obiettivo da verificare sui browser, in particolare Safari su iPhone e iPad; non è una funzionalità già garantita. Aprire direttamente il file HTML dal dispositivo non è un requisito della nuova versione.

## Gioco

Il giocatore pianifica le rotte dei propri aerei, quindi tutte le unità eseguono simultaneamente il turno. Classi, abilità, combattimento e comportamento nemico del prototipo sono il riferimento per la ricostruzione e potranno essere migliorati. Le montagne offrono copertura e bloccano la linea di tiro; le missioni possono includere strutture a terra e vento. Tali effetti devono essere comprensibili durante la pianificazione.

Prima dell'implementazione occorre inventariare le meccaniche effettive del prototipo e definire quali ricostruire, adattare o lasciare per dopo: la parità funzionale non è ancora stabilita né verificata.

La campagna segue una squadriglia come reparto, senza storie personali dei piloti. Le missioni assegnano formazioni prestabilite e sono indipendenti: non conservano perdite o condizioni delle unità tra una missione e l'altra. La narrazione si sviluppa con briefing e scenari; gli aerei evolvono con il periodo. Gli eventi storici usati dovranno essere verificati e le eventuali licenze narrative distinte dai fatti. L'arco narrativo e il numero di missioni restano da progettare; le 20 missioni originali non vengono migrate automaticamente.

L'eventuale sblocco progressivo delle missioni è una scelta ancora aperta, distinta dalla persistenza dei piloti e degli aerei, che non è prevista.

## Contenuti configurabili

Missioni, campagne e caratteristiche degli aerei sono dati esterni versionati, documentati e validati. Una missione definisce briefing, mappa, terreno, vento, unità, posizioni e condizioni di vittoria e sconfitta tramite tipi supportati dal motore. I dati non eseguono codice arbitrario. Errori di formato, ID duplicati, riferimenti inesistenti e obiettivi incompatibili devono produrre messaggi utili agli autori. Nuove regole richiedono modifiche al motore. Un futuro editor visuale potrà usare lo stesso formato; la sua realizzazione non fa parte del primo progetto.

## Interfaccia, grafica e audio

Il campo usa un rendering adatto al browser, con interfaccia adattabile e controlli per mouse e touch. Pianificazione, selezione, spostamento della visuale e zoom devono essere utilizzabili su schermi piccoli e con orientamenti diversi. Qualità grafica, leggibilità e prestazioni vanno migliorate e verificate sui dispositivi; lo stile definitivo resta da definire.

La colonna sonora comprende almeno due brani adatti all'ambientazione, selezionabili singolarmente o in shuffle. Le opzioni consentono di regolare e disattivare musica ed effetti separatamente. L'audio viene inizializzato dopo un'interazione dell'utente quando richiesto dal browser. Provenienza e licenze degli asset devono consentirne l'uso e la distribuzione nel progetto.

## Struttura indicativa

```text
src/engine/       regole, turni, rotte, combattimento, IA e obiettivi
src/rendering/    mappa, velivoli, animazioni ed effetti
src/input/        controlli mouse e touch, fotocamera
src/ui/           briefing, menu, comandi e opzioni
src/audio/        musica ed effetti
src/content/      caricamento e validazione dei dati
content/aircraft/ caratteristiche degli aerei
content/missions/ missioni
content/campaigns/ ordine e metadati delle campagne
assets/           grafica, musica e suoni con attribuzioni
docs/             avvio, contributi e formato dei contenuti
tests/            verifiche di regole e contenuti
```

Questa struttura è indicativa; strumenti e dettagli tecnici saranno scelti nel piano. Il gioco e i dati devono essere pubblicabili su hosting statico con percorsi compatibili con una sottocartella, come GitHub Pages.

## Verifica e avanzamento

Il primo traguardo è una missione dimostrativa con pianificazione, esecuzione simultanea e copertura del terreno. Seguono strutture, vento, abilità e obiettivi; poi campagna, rifiniture grafiche e audio. Ogni fase produce un risultato verificabile. Le prove copriranno regole e validazione dei dati, flussi di gioco, mouse e touch, layout mobile, audio dopo interazione, pubblicazione statica e, se realizzato, offline. I test su dispositivi fisici saranno dichiarati separatamente dalle simulazioni e dai test automatizzati.

Non sono previsti nel primo rilascio editor visuale, versioni native, multiplayer o gestione persistente di piloti e velivoli. Una campagna con persistenza resta possibile tramite sviluppo successivo.
