# Missioni

Le presentazioni narrative dei capitoli sono definite in `content/capitoli.json`: `firstMission` è l'ID che apre automaticamente la presentazione una volta per sessione, `missions` elenca le missioni associate, mentre `title`, `period` e `story` contengono il testo. Dalle schede operative delle missioni associate si può rileggere l'introduzione. ID inesistenti o assegnati a più capitoli vengono rifiutati dalla build.

La campagna iniziale ha un file JSON per missione in `content/missions/`, con l'ordine definito in `content/missions/index.json`; i cinque scenari sperimentali sono separati in `content/scenari-prova.json` e compaiono nel selettore con il prefisso «Prova». Dopo aver modificato i dati, esegui `npm run build` per incorporarli in `gioco.html` e `index.html`, poi `npm test`. Non serve un server per giocare al file generato. Il formato non è ancora stabilizzato. Ogni missione dovrebbe avere un `id` stabile e unico: serve per conservare il miglior punteggio se si cambia l'ordine delle missioni.

Ogni missione richiede `title`, `objective`, `playerFleet` ed `enemyFleet`. `sectorTag`, `story` e `tacticalTip` sono mostrati nel briefing. I velivoli hanno `id` unico, `name`, `planeClass`, `dx`, `dy` (relativi al centro della mappa (2560×1920 per impostazione predefinita)) e `angle` in radianti. `planeClass` è l’ID di un modello in `content/aircraft/`, ad esempio `spitfire`, `bf109` o `ju88`. Ogni aereo è indipendente dalla squadra che lo usa.

`objective.type` può essere `eliminate_all`, `assassinate_boss`, `destroy_ground`, `protect_ground`, `protect_targets` o `engage_air`; le missioni con obiettivi specifici richiedono un `targetId` presente nella missione. `engage_air` usa `minTurns`: dopo quei turni completi vince al primo colpo aria-aria; se l’ultimo avversario è abbattuto prima, la missione si conclude allo scadere dei turni. Con `protect_targets`, `targetId` identifica una struttura alleata da proteggere e `requiredIds` elenca gli ID dei velivoli nemici obbligatori, comprese eventuali ondate future. La scorta non elencata non è obbligatoria. `objective.label` è il testo del briefing. `islands` definisce rilievi con `x`, `y`, `baseR`, `seed` e `name`; `windStreams` usa `x`, `y`, `radius`, `angle`, `strength` e `label`; `groundUnits` contiene ID, nome, squadra, tipo, coordinate, HP, gittata e danni. Consulta gli esempi nella campagna e il codice del prototipo per i dettagli.

La cresta scura di ogni rilievo usa lo stesso poligono sia per bloccare il fuoco sia per le collisioni degli aerei. Un impatto distrugge il velivolo; la costa e le aree chiare intorno alla cresta restano sorvolabili. La rotta selezionata diventa rossa se è previsto un impatto. Posizionare i velivoli iniziali fuori dalle creste.

La missione del porto usa `visualTheme: "naval_chart"` e `gridRotation: 15` per una prova cartografica. `terrainLayout.bay` definisce un'insenatura e i suoi promontori; la costa e il ritaglio delle curve di livello usano la stessa geometria. Le `flatAreas` sono zone pianeggianti decorative, con `x`, `y`, `radius` e ampiezza della `transition`. Una struttura con `visualType: "chart_port"` disegna i moli dalla costa verso la rada, insieme agli accessi terrestri. Questi elementi non modificano le regole del combattimento.

Le missioni mostrano racconto, obiettivo e suggerimento nella stessa scheda operativa; `lesson: "turn"` mostra lì anche il diagramma della virata. La scheda raggruppa i velivoli alleati e i nemici avvistati all'inizio usando lo stesso disegno del gioco. Per i bombardieri visualizza i settori ricavati dalle postazioni effettive. `enemyNumbersHidden: true` nasconde il numero dei nemici e `enemyTypesHidden: true` nasconde anche il tipo. I rinforzi non vengono sommati alla formazione iniziale. `aircraftStyle: "chart"` usa le sagome cartografiche, mentre `visualType: "chart_airfield"` e `"chart_flak"` usano simboli coerenti con la carta.

La verifica della build intercetta dati essenziali mancanti, ID duplicati, tipi di obiettivo sconosciuti e bersagli inesistenti. Non garantisce il bilanciamento né verifica tutte le proprietà possibili: prova ogni missione nel gioco.

## Rinforzi

Un array facoltativo `reinforcements` permette a una o più pattuglie alleate (`player`) o nemiche (`enemy`) di arrivare all'inizio di un turno successivo. `edge` indica il bordo (`west`, `east`, `north`, `south`); `x` e `y` sono coordinate assolute sulla mappa. Per est e ovest conta `y` con lo scostamento `dy` di ogni velivolo; per nord e sud contano `x` e `dx`. Il centro dei velivoli è posizionato 40 unità all'interno del bordo, per evitare una collisione immediata; l'angolo deve puntare verso l'interno. Gli ID devono essere unici nell'intera missione e i punti d'ingresso devono essere liberi dai rilievi. Esempio:

```json
"reinforcements": [{
  "turn": 3, "team": "enemy", "edge": "east", "x": 2560, "y": 960,
  "message": "Radio: rinforzi nemici da est!",
  "fleet": [{"id":"e3", "name":"Rinforzo", "planeClass":"bf109", "dx":0, "dy":0, "angle":3.14159}]
}]
```

I rinforzi diventano visibili nel turno precedente all'arrivo: le sagome e il radar mostrano il punto d'ingresso, accompagnati da una comunicazione radio con squadra, numero e direzione. La voce usa la sintesi del dispositivo quando disponibile e quando l'audio è attivo. La scheda non anticipa turni né direzioni; `turn` e `edge` rimangono dati di configurazione. Nel turno d'arrivo le unità diventano operative.

## Stelle e vittoria

Il successo vale sempre una stella. L'array facoltativo `stars` contiene al massimo due condizioni aggiuntive, ciascuna con `label` mostrata nel briefing:

Con `cumulativeStars: true` la terza stella richiede anche la condizione della seconda. Se omesso, le condizioni rimangono indipendenti, per compatibilità con gli scenari precedenti.

```json
"stars": [
  {"type":"structure_health", "targetId":"base", "minPercent":70, "label":"Base almeno al 70%"},
  {"type":"max_losses", "max":0, "label":"Nessuna perdita alleata"}
]
```

Si può usare anche `{"type":"max_turn","max":5,"label":"Entro il turno 5"}`. Le condizioni sono valutate alla fine del turno in cui l'obiettivo viene raggiunto: le perdite contano gli aerei alleati effettivamente abbattuti fino a quel momento; l'integrità usa HP attuali divisi per HP iniziali. Le missioni senza condizioni extra danno una stella. Il numero di stelle non blocca il passaggio alla missione successiva.

Se restano nemici o ondate nemiche in arrivo, il giocatore può concludere subito o continuare. Se non ne restano, la vittoria si conclude direttamente. Vittoria e stelle sono fissate al successo anche se dopo si perdono aerei o strutture. Durante la continuazione le ondate previste arrivano normalmente; si può concludere manualmente oppure la battaglia termina quando non rimangono nemici né ondate nemiche, o quando non rimangono alleati né rinforzi alleati. Il miglior risultato per `id` viene memorizzato in `localStorage` sul browser e mostrato nel selettore: non è sincronizzato tra dispositivi e può andare perso cancellando i dati del sito. La missione casuale non salva stelle senza un ID stabile.

## Missili sperimentali

Lo scenario «Prova E» è separato dalla campagna. `missileLoadout` associa a ciascun ID il numero intero di missili disponibili. `missileSystem` contiene:

- `speed`: unità mappa al secondo; `maxTurnRate`: radianti al secondo; `damage` e `hitRadius`: danno e raggio d'impatto.
- `maxLifetime`: secondi di simulazione; `maxDistance`: unità di mappa percorse. Sono limiti indipendenti: il missile si esaurisce al primo raggiunto. I tempi di pianificazione non fanno avanzare il missile.
- `launchRange` e `launchHalfAngle`: distanza e semiampliezza del settore di lancio in radianti, misurati dalla posizione e dalla direzione dell'aereo all'inizio del turno. `requireLineOfSight` richiede visuale libera; `requireFire` vieta il lancio quando la manovra attiva impedisce il fuoco. Un lancio non valido non consuma munizioni.
- `lostTarget`: `self_destruct` o `straight` quando il bersaglio è distrutto. `unreachable` opzionale: `continue` (predefinito), `self_destruct` o `straight` quando la posizione attuale del bersaglio supera la distanza residua percorribile; questa è una stima che non prevede il movimento futuro. In modalità `straight` il missile prosegue senza agganciare un nuovo bersaglio fino a scadenza.
- `enemyAutoFire: true` abilita i lanci dei nemici dotati di missili. La guida usa la posizione corrente del bersaglio, non la sua rotta pianificata. Un missile è eliminato se tocca una cresta o esce dalla mappa. Il settore tratteggiato mostra i limiti di lancio; la linea indica la posizione attuale del bersaglio e non promette una traiettoria o un colpo certo. Tocca MISSILI, seleziona un nemico valido e premi ESEGUI. La stessa scelta permette di annullare il lancio prima dell'esecuzione.

Con `abilityLimits` si possono introdurre gradualmente le abilità del giocatore: ad esempio `{"spitfire":["tight_turn"]}` mostra ai caccia solo la virata stretta. Una classe non indicata mantiene tutte le sue abilità; un array vuoto le disabilita. Le abilità dell'IA non vengono modificate.

`enemyAbilityLimits` applica la stessa regola separatamente ai nemici, per esempio `{"bf109":["tight_turn"]}`. Se omesso, i nemici possono valutare tutti i bonus della propria classe; nella scuola di volo (`tutorial: true`) i bonus dei caccia nemici sono disattivati per impostazione predefinita. Imposta `enemyAbilityLimits` esplicitamente per un comportamento diverso. L'IA rispetta le ricariche anche a difficoltà Cadetto.

Con `abilityPresentation` è possibile modificare simbolo e testo mostrati in un singolo scenario, ad esempio `{"tight_turn":{"symbol":"↶","label":"Virata"}}`. Questi campi cambiano solo la presentazione; i parametri del bonus sono nel catalogo descritto sotto. `tutorial: true` attiva la guida iniziale e il diagramma nel briefing; non rende automaticamente una missione adatta all'addestramento.

## Cataloghi degli aerei e dei bonus

`content/aircraft/` contiene le caratteristiche dei velivoli e `content/abilities.json` contiene i bonus, separati dalle missioni. Per aggiungere un velivolo, copia una definizione, assegna un nome file e un `key` uguali, aggiorna le statistiche e imposta `renderClass` su una delle sagome disponibili (`fighter`, `bomber`, `scout`, `thunderbolt`, `jet`). Collega i bonus tramite `abilityIds`. Per aggiungere o modificare un bonus, aggiorna il catalogo e i riferimenti dell'aereo; per rimuoverlo elimina prima i riferimenti dalle definizioni e dalle missioni.

I bonus possono combinare gli effetti e i parametri già interpretati dal motore (ad esempio moltiplicatori e ricarica). Manovre con logiche nuove richiedono codice; non esiste ancora un editor visuale. `renderClass` riusa una sagoma esistente: importare grafiche personalizzate non è ancora supportato.

I bombardieri con `bombDamage` e `bombRadius` sganciano automaticamente una bomba quando sorvolano una struttura nemica entro il raggio configurato: al massimo una bomba per aereo e turno. La bomba colpisce una struttura, non gli aerei né gli alleati; i parametri sono valori arcade da bilanciare. Selezionando un bombardiere alleato, i cerchi sui bersagli mostrano l'area da sorvolare. Le armi frontali mantengono un danno separato e ridotto contro le strutture.

## Armi e postazioni

Ogni voce dell'array `weapons` in `content/aircraft/` è una **postazione indipendente**: può rappresentare anche un gruppo di mitragliatrici che spara insieme e ingaggia comunque un solo bersaglio per intervallo di fuoco. Una seconda voce rappresenta una seconda postazione, capace di colpire contemporaneamente un altro bersaglio. Le definizioni precedenti prive di `weapons` continuano a usare l'arma frontale e, se presente, la torretta legacy.

```json
{
  "id": "rear", "position": {"forward": -20, "right": 0},
  "angle": 3.141592653589793, "halfAngle": 0.7853981633974483,
  "range": 195, "airDamage": 1.45, "groundDamage": 0,
  "retarget": "when_invalid", "allowFocus": true,
  "abilityCone": false, "abilityDamage": false,
  "abilityNoFire": false, "ambush": false
}
```

`position.forward` e `position.right` sono scostamenti rispetto al centro dell'aereo; valori negativi indicano rispettivamente retro e sinistra. Si può così collocare la postazione davanti, dietro, di lato o al centro. `angle` orienta il settore rispetto alla prua e `halfAngle` è la sua semiampiezza, entrambi in radianti e positivi in senso orario. La posizione centrale **non implica** copertura circolare: per 360° impostare esplicitamente `halfAngle` a π. Posizione e settore ruotano con l'aereo.

`range` è la gittata contro bersagli aerei e, per impostazione predefinita, anche terrestri; `groundRange` può specificare una gittata diversa per il suolo. `airDamage` e `groundDamage` sono i danni per intervallo: zero esclude il tipo di bersaglio. A parità di altre condizioni vengono scelti prima gli aerei, poi gli obiettivi al suolo, e il più vicino entro ciascuna categoria. A pari distanza si preferisce un bersaglio non già ingaggiato. L'ostacolo interrompe sempre la linea di tiro.

Con `retarget: "when_invalid"` la postazione mantiene il bersaglio finché è valido e può cercarne un altro quando viene distrutto, esce dal settore o dalla gittata oppure è coperto. Con `"never"` rimane vincolata al primo bersaglio per la sortita, anche quando non può più colpirlo. `allowFocus: true` permette di concentrarsi sullo stesso bersaglio di un'altra postazione solo se anche quest'ultima lo consente; `false` lo impedisce. Queste regole valgono per ogni intervallo e non fanno corrispondere automaticamente le canne disegnate al numero di bersagli.

I flag `abilityCone`, `abilityDamage`, `abilityNoFire` e `ambush` indicano rispettivamente se la postazione risente del modificatore di cono del bonus, del modificatore di danno, della manovra che impedisce il fuoco e del bonus imboscata aria-aria. Ogni modello definisce le proprie postazioni senza variazioni automatiche legate alla squadra. Per i velivoli esistenti sono state create postazioni esplicite con i valori precedenti, incluse le rispettive torrette dei bombardieri; i campi legacy restano disponibili per compatibilità ma, se esiste `weapons`, la configurazione delle postazioni determina il fuoco e gli archi mostrati.

In pianificazione gli archi alleati rappresentano la posizione prevista a fine rotta. Selezionando un velivolo si leggono le postazioni aggiuntive e le relative gittate; ispezionando un nemico si vedono quelle nella sua posizione attuale, senza rivelarne la rotta. I settori sono limitati dai rilievi e solo una postazione configurata esplicitamente a 360° produce un anello completo.

## Carta e obiettivi

Le missioni sono definite in `content/missions/`; le caratteristiche dei velivoli sono condivise in `content/aircraft/`. Per le mappe costiere, `terrainLayout` definisce costa, eventuale baia, promontori e zone pianeggianti; `islands` contiene i rilievi e `groundUnits` posizioni e tipi delle strutture. Per il Blitz, `terrainLayout.nightMap` contiene i punti di fiume e strade e i centri e raggi dei quartieri. Le dimensioni predefinite sono 2560 × 1920 unità; un file di missione può impostare `"mapSize": {"width": 3840, "height": 2560}`. Le coordinate `dx`, `dy` sono relative al centro della mappa configurata; rilievi, strutture e rinforzi usano coordinate assolute.

Il motore in `src/presentation.js` interpreta questi dati; per strutture e mappe senza immagine usa i disegni programmati già esistenti. Ogni aereo deve avere un proprio asset grafico esterno. Alcuni dettagli decorativi, come ponti e fasci di ricerca del Blitz, sono ancora definiti nel codice per le mappe prive di immagine. Dopo una modifica, eseguire `npm test` per rigenerare e verificare `gioco.html` e `index.html`.

### Vocabolario delle strutture

Ogni struttura riutilizzabile ha un file in `content/structures/`: `airfield`, `port`, `city` e `flak`. Le missioni le collocano in `groundUnits` con `structure`, `id`, `name`, `team`, `x` e `y`. Il caricatore unisce i valori del modello alla singola istanza; eventuali campi nella missione, come `damage`, prevalgono sul modello. Le strutture possono usare un’immagine oppure i disegni di `src/presentation.js`.

Le coordinate delle mappe sono nella missione stessa: costa, baia, aree piane e `nightMap` in `terrainLayout`; rilievi in `islands`; strutture in `groundUnits`. I ponti e i fasci di ricerca notturni restano decorazioni definite nel codice. Gli ID delle missioni già esistenti rimangono invariati per conservare i punteggi salvati, anche dove contengono un vecchio nome interno.

### Immagini delle strutture

Ogni struttura ha il proprio file in `content/structures/`. Per usare un’immagine, aggiungi alla sua definizione un oggetto come questo:

```json
"image": {
  "src": "content/grafica/mio-porto.png",
  "width": 260,
  "height": 180,
  "rotation": 0
}
```

`src` indica un file dentro `content/` (PNG, JPEG, WebP o SVG); larghezza e altezza sono in unità della mappa e la rotazione facoltativa è in gradi, in senso orario. L’immagine è centrata sulle coordinate della struttura. Usa preferibilmente un’immagine con sfondo trasparente. Il campo può essere specificato anche nella singola unità della missione, per sostituire l’immagine del modello in quella missione.

La build valida il riferimento e incorpora il file nell’HTML, che resta utilizzabile offline. Se il caricamento dell’immagine fallisce, il gioco usa il disegno programmato disponibile per quel tipo. L’immagine è puramente grafica: non modifica portata, danni, bersagli o dimensioni delle aree di gioco. Per un porto illustrato, l’immagine sostituisce anche le banchine disegnate dal motore, quindi deve comprendere tutti i dettagli desiderati.

### Immagini degli aerei e delle mappe

In ciascun file di `content/aircraft/`, `image` indica l’immagine di quel modello. Per esempio, nel file dello Spitfire:

```json
"image": {"src": "content/grafica/spitfire.png", "width": 80, "height": 65, "rotation": 0}
```

Il Bf 109 e gli altri velivoli hanno ciascuno il proprio file e possono avere immagini, armi, statistiche e abilità completamente indipendenti.

Le dimensioni sono in unità di gioco e `rotation`, facoltativa, è in gradi. Le immagini sono centrate sul velivolo; a rotazione zero la prua deve puntare verso destra. Possono essere ad alta risoluzione e trasparenti: larghezza e altezza qui specificate regolano la dimensione nel gioco, non la risoluzione del file. La stessa immagine è usata nel briefing e durante la partita.

Una missione può sostituire le immagini dei modelli tramite `aircraftImages`, un oggetto indicizzato per ID del modello, ad esempio `"aircraftImages": {"spitfire": {"src": "content/grafica/malta/spitfire.webp", "width": 101, "height": 101}}`. Ogni immagine segue le stesse regole di `image`, inclusa la rotazione facoltativa. La build rifiuta gli ID di modelli sconosciuti.

La missione [La rotta dei rifornimenti](../content/missions/07-convoglio.json) usa `"visualTheme": "painted"` per i pannelli verde petrolio, le sfumature delle nuvole, l'inquadratura e le etichette del convoglio. Le miniature sono viste dall'alto prerenderizzate su fondo trasparente, con il muso a destra. Il gioco ricava l'ombra dalla sagoma e la proietta in una direzione costante. La carta è un'interpretazione illustrata di Malta.

Per una mappa disegnata, nel file della missione aggiungi:

```json
"mapImage": {"src": "content/grafica/carta-londra.png", "showGrid": true}
```

L'immagine copre l'intera area della mappa; preparala con le stesse proporzioni della mappa configurata (4:3 per quella predefinita). `showGrid` è facoltativo e vale `true` per impostazione predefinita; con `false` nasconde la griglia e la rosa generate dal motore. Un'immagine di mappa sostituisce il disegno geografico procedurale, mentre strutture, rilievi interattivi, rotte e indicatori sono livelli separati. La geometria di costa e rilievi configurata nella missione continua a determinare le regole: occorre allinearla alla carta illustrata.

Il campo facoltativo `aircraftSet` sceglie una raccolta condivisa da `content/aircraft-sets.json`. Le immagini di `aircraftImages` nella missione sostituiscono le singole miniature della raccolta.

Facoltativamente, `mapImage.bounds` definisce l'area illustrata in coordinate del mondo, ad esempio `"bounds": {"x": -100, "y": -100, "width": 2760, "height": 2120}`. `x` e `y` devono essere finiti e possono essere negativi; `width` e `height` devono essere finiti e positivi. La carta e la minimappa ritagliano l’immagine esattamente sul bordo del mondo giocabile. Senza `bounds`, l'immagine copre l'intera mappa come descritto sopra.

Per tutti questi elementi la build valida e incorpora immagini PNG, JPEG, WebP o SVG da `content/`, mantenendo possibile aprire `gioco.html` offline. Le immagini mancanti sono segnalate durante la build. Se una struttura o mappa non viene caricata, si usa la grafica procedurale; per un aereo viene mostrato un semplice indicatore. Gli SVG provvisori dei velivoli sono in `content/grafica/aerei/` e possono essere sostituiti con PNG o altri asset senza cambiare il motore.

## Prova dell’Atto II e scelta del fronte

Le missioni dell’Atto II hanno `axisBriefing`: il selettore **Fronte** scambia le flotte controllate, la proprietà delle strutture e dei rinforzi, mantenendo posizione e tempi. L’obiettivo condiviso usa `attackerTeam` o `runnerTeam` e produce risultati opposti in base al fronte; le stelle dell’Asse sono in `axisBriefing.stars`, salvate separatamente. Sono disponibili gli obiettivi `raid`, `pursuit`, `convoy` ed `escape`. Le navi con `motion` avanzano durante la simulazione verso una destinazione; nell’uscita dei bombardieri `escaped` è distinto da un abbattimento.

La capacità `gas` lascia nubi che durano cinque secondi di simulazione e danneggiano gli avversari nell’area, senza colpire gli alleati. È ancora soggetta a bilanciamento. Il sistema corrente consente un solo bonus attivo per aereo.

### Estensioni dell’Atto III

- Con `convoy`, `motion.waypoints` è una lista facoltativa di punti con coordinate x e y. Il movimento conserva la distanza residua al cambio di tratta. Il campo `objective.arrivalText` personalizza il messaggio di arrivo.
- Con `survive`, indicare `defenderTeam`, gli identificatori iniziali `survivorIds`, il turno conclusivo `limitTurn` e la chiamata `successCall`. Conta la situazione a fine turno. La perdita dell’ultimo componente prevale sul raggiungimento del limite. L’eliminazione degli inseguitori senza riserve conclude prima la partita.
- `objective.finishOnSuccess` chiude la missione alla vittoria. Le carte usano `terrainLayout.east` per la seconda costa, `orchards` per gli agrumeti e `valley` per i punti di passaggio degli aerei in fuga, ordinati come `bomberIds`. I rilievi effettivi restano in `islands`.

- Con `crossing`, `targetIds` elenca gli approdi e `required` indica quanti devono chiudere. Con `exit` il secondo obiettivo richiede il passaggio di tutti i superstiti dell’attaccante, compresi i rinforzi e almeno un bombardiere che ha chiuso un molo. I passaggi valgono dopo la chiusura degli approdi e lasciano gli aerei pilotabili e vulnerabili, come in `pursuit` con `extractSurvivors`.
- Una batteria con `readyTurn` è visibile in montaggio e si attiva all’inizio del turno indicato. Con `showWaves` il briefing dettaglia solo i rinforzi del giocatore.
- In `escape` con `transit`, la missione segue il gruppo fino all’ultimo bombardiere o alla scadenza, a meno che la quota diventi irraggiungibile. La stella `escaped` conta i bombardieri usciti rispetto a `min`.
