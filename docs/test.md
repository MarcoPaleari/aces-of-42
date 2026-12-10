# Verifiche

`npm test` rigenera le pagine e verifica le regole automatiche: condizioni di missione, bersagli prioritari e ondate non ancora arrivate, rinforzi alleati, valutazione e conservazione delle stelle (con archivio del browser simulato), vittoria mantenuta dopo la continuazione, rotte e collisioni, guida e limiti dei missili, danno e mancato consumo di munizioni per un lancio non valido. I test confrontano anche un bersaglio fermo colpito con una manovra laterale che evita un missile a virata limitata.

Nel browser di test sono stati controllati caricamento del briefing e delle missioni, chiusura del briefing, esecuzione di un turno, correzione della vittoria anticipata in una missione con bersaglio a terra, visibilità dei comandi e apertura della guida a 390×844 pixel. La simulazione di una dimensione mobile non equivale a una prova touch su iPhone.

I casi di laboratorio sono prototipi con soglie provvisorie, non una campagna bilanciata. Restano da verificare con partite complete e dispositivi reali: leggibilità di marcatori e controlli, selezione touch del bersaglio e manovre evasive, prestazioni con più missili, trascinamento, pinch, cambio orientamento, audio Safari, persistenza delle stelle e apertura del file. La simulazione di una dimensione mobile non equivale a una prova su iPhone. Non è implementato il supporto offline delle risorse di stile e dei font.

I test sulle armi verificano la selezione di un solo bersaglio per postazione, postazioni indipendenti e fuoco concentrato, settori ruotati, gittata, copertura, cambio bersaglio configurabile, danni aria/suolo, bonus, continuità dei parametri legacy e uso delle stesse postazioni da parte dell'IA e degli archi grafici. La prova del bilanciamento in partite complete resta distinta da queste verifiche.
