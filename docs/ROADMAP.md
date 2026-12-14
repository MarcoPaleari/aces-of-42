# Aces of ’42 · Piano di lavoro

Il giocatore traccia poche rotte, prende una decisione e osserva le conseguenze in un turno simultaneo. La pianificazione deve essere leggibile anche al primo tocco. Durante l’esecuzione, suono e immagine devono far capire cosa è successo. Il gioco resta un arcade HTML statico per PC e touch, avviabile anche da file.

La [campagna](CAMPAIGN.md) racconta la guerra dal punto di vista della squadriglia. Il piano comprende 20 missioni in quattro atti, oltre alla scuola di volo. Prima di produrre gli atti III e IV, consolidare il motore e provare la qualità desiderata su una missione esistente.

## Stato verificato

- **Atto I e guida**. Contesto storico, voci narrative e messaggi distinti per i due fronti. Miniature condivise dalla Scuola fino a II-3. Il bordo reale coincide con la cornice della carta. L’avviso indica anche gli aerei non selezionati.

- **2A e primo intervento grafico su II-3**. Scelta la carta nautica illustrata con miniature dipinte, ombre staccate e nuvole leggere in movimento. La prima applicazione giocabile è «La rotta dei rifornimenti». Per la fase 2B sono in prova l’ormeggio animato, le trasmissioni scritte ai turni 3 e 7 e due racconti di fantasia preceduti dal contesto storico. La colonna sonora automatica usa dodici brani in base alla situazione, con selezione manuale dal Menu. L’IA segue il convoglio in movimento. Prima dell’aggiunta della seconda contraerea, in Chrome offline a difficoltà Veterano, con i semi 42, 73 e 125 e le rotte automatiche iniziali a ogni turno, il giocatore perde su entrambi i fronti. Con il pianificatore di squadra anche sul lato del giocatore (scambio temporaneo di squadre e limiti prima del turno) l’Asse vince quattro partite su sei. Il campione è piccolo e il bilanciamento va valutato anche con partite umane.

- **1A–1C**. Build indipendente dal prototipo, correzione della camera per II-5 e stili e font incorporati. Chrome ha completato il primo turno da file con rete disattivata e riprodotto un MP3 locale. Restano da verificare i dispositivi fisici.
- **1D, parziale**. Il ciclo a 60 passi e gli eventi del movimento sono separati. Il replay visivo conserva 61 fotogrammi dell’ultimo turno, compreso quello iniziale. In Chrome sono stati verificati rallentatore, ripristino degli ordini e del risultato, conteggio delle scritture dei progressi e cancellazione al riavvio. Per completare la separazione restano le dipendenze dalla scena dei moduli richiamati durante il turno e la separazione completa della casualità. Nuvole, particelle e vibrazioni hanno ora un generatore dedicato. Il replay funziona senza ricalcolare l’esito.

## Sequenza degli incarichi

| Fase | Consegna | Prova di accettazione |
|---|---|---|
| 1A | Sorgenti e build autonomi | Il prototipo rimane intatto. La build funziona in sua assenza, incorpora le risorse configurate e produce pagine equivalenti alla versione di riferimento d9ad654. |
| 1B | Avvio e camera | A 390×844, in orizzontale e su PC, il mezzo selezionato e il suo comando sono visibili fuori dai pannelli. Verificare anche cambio missione, fronte e orientamento. |
| 1C | Apertura locale | Con rete disattivata funzionano interfaccia, font, turni e risorse locali. Documentare esattamente i file da distribuire e le relative licenze. |
| 1D | Simulazione separata dalla scena | Da stato, ordini e seme identici si ottengono gli stessi eventi e lo stesso esito senza DOM. Il replay dell’ultimo turno usa quegli eventi e non assegna due volte le stelle. |
| 2A | Direzione artistica per Malta | Confrontare tre immagini della stessa situazione di II-3 a parità di informazioni e scala. Scegliere con il proprietario prima della produzione degli asset. |
| 2B | La rotta dei rifornimenti | Giocare fino all’esito dai due fronti. Verificare stelle, leggibilità, ritmo e mix audio. Separare fonte storica, racconto di fantasia e ordini. |
| 3 | Una missione in cameretta | Con lo stesso motore caricare un pacchetto con aeroplanini di mattoncini, ventilatore, trenino, interfaccia e audio propri. Controllare che salvataggi e tema restino separati. |
| 4 | Tutorial, personalità e difficoltà | Verificare che un principiante impari a tracciare una rotta. Confrontare partite riproducibili ai vari livelli, verificare che l’IA ignori gli ordini privati e raccogliere riscontri di gioco. |
| 5 | Campagna completa | Collaudare obiettivi e progressione dei quattro atti su entrambi i fronti. Indicare per ciascuna missione prove effettuate, esiti e limiti. |

## Metodo per le chat

- Prima di intervenire, leggere il punto pertinente e verificare lo stato corrente dei file. Il piano descrive obiettivi, non certifica che siano già raggiunti.
- Un solo incarico alla volta sui sorgenti condivisi e sulle pagine generate. In parallelo sono adatti lavori indipendenti su documentazione o risorse distinte.
- Usare Terra a sforzo medio come base. Luna è adatto a controlli meccanici e documentazione circoscritta. Aumentare il costo solo davanti a un problema identificato che il modello di base non riesce a risolvere.
- Trasmettere alla chat successiva il commit di partenza, il difetto riproducibile, i file interessati e la prova attesa. Evitare di rileggere l’intera cronologia o stampare pagine con risorse incorporate.
- Durante un lavoro coordinato, la chat incaricata dell’integrazione controlla le differenze, verifica le prove e cura la pubblicazione. Distinguere i risultati automatici dalle partite complete e le viewport simulate dai dispositivi reali.
