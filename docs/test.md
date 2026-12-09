# Verifiche

`npm test` verifica la generazione della pagina dal prototipo, l'inclusione delle missioni esterne e le condizioni di fine missione per eliminazione, distruzione e protezione. La suite va estesa con test delle altre regole, della validazione e dell'interfaccia.

Nel browser di test sono stati controllati caricamento del briefing e delle missioni, chiusura del briefing, esecuzione di un turno, correzione della vittoria anticipata in una missione con bersaglio a terra, visibilità dei comandi e apertura della guida a 390×844 pixel. La simulazione di una dimensione mobile non equivale a una prova touch su iPhone.

Restano da verificare su dispositivi reali: trascinamento, doppio tocco, pinch, cambio orientamento, audio Safari e apertura del file; anche completamento e bilanciamento di tutte le missioni richiedono una prova completa. Non è implementato il supporto offline delle risorse di stile e dei font.
