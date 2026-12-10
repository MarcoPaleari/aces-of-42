# Missioni

La campagna iniziale è un array JSON in `content/aurora.json`. Dopo averlo modificato, esegui `npm run build` per incorporarlo in `gioco.html` e `index.html`, poi `npm test`. Non serve un server per giocare al file generato. Il formato non è ancora stabilizzato.

Ogni missione richiede `title`, `objective`, `playerFleet` ed `enemyFleet`. `sectorTag`, `story` e `tacticalTip` sono mostrati nel briefing. I velivoli hanno `id` unico, `name`, `planeClass`, `dx`, `dy` (relativi al centro della mappa 2560×1920) e `angle` in radianti. Le classi disponibili sono quelle del prototipo: `fighter`, `bomber`, `scout`, `thunderbolt`, `jet`.

`objective.type` può essere `eliminate_all`, `assassinate_boss`, `destroy_ground` o `protect_ground`; gli ultimi tre richiedono un `targetId` presente nella missione. `objective.label` è il testo del briefing. `islands` definisce rilievi con `x`, `y`, `baseR`, `seed` e `name`; `windStreams` usa `x`, `y`, `radius`, `angle`, `strength` e `label`; `groundUnits` contiene ID, nome, squadra, tipo, coordinate, HP, gittata e danni. Consulta gli esempi nella campagna e il codice del prototipo per i dettagli.

La cresta scura di ogni rilievo usa lo stesso poligono sia per bloccare il fuoco sia per le collisioni degli aerei. Un impatto distrugge il velivolo; la costa e le aree chiare intorno alla cresta restano sorvolabili. La rotta selezionata diventa rossa se è previsto un impatto. Posizionare i velivoli iniziali fuori dalle creste.

La verifica della build intercetta dati essenziali mancanti, ID duplicati, tipi di obiettivo sconosciuti e bersagli inesistenti. Non garantisce il bilanciamento né verifica tutte le proprietà possibili: prova ogni missione nel gioco.

## Rinforzi

Un array facoltativo `reinforcements` permette a una o più pattuglie alleate (`player`) o nemiche (`enemy`) di arrivare all'inizio di un turno successivo. `x` e `y` sono coordinate assolute sulla mappa; `dx` e `dy` sono scostamenti rispetto al punto d'ingresso. Gli ID devono essere unici nell'intera missione, i velivoli devono comparire all'interno della mappa e fuori dai rilievi. Esempio:

```json
"reinforcements": [{
  "turn": 3, "team": "enemy", "x": 2200, "y": 960,
  "message": "Radio: rinforzi nemici da est!",
  "fleet": [{"id":"e3", "name":"Rinforzo", "planeClass":"fighter", "dx":0, "dy":0, "angle":3.14159}]
}]
```

L'arrivo compare dopo il turno precedente, con messaggio e mappa centrata sul punto d'ingresso. Le ondate sono inserite una sola volta e ripristinate al riavvio della missione. Negli obiettivi di eliminazione le ondate nemiche in attesa impediscono una vittoria anticipata; la perdita di tutti gli aerei alleati causa comunque la sconfitta. La vittoria per distruzione dell'obiettivo a terra può terminare la missione prima di un'ondata futura.

Con `abilityLimits` si possono introdurre gradualmente le abilità del giocatore: ad esempio `{"fighter":["tight_turn"]}` mostra ai caccia solo la virata stretta. Una classe non indicata mantiene tutte le sue abilità; un array vuoto le disabilita. Le abilità dell'IA non vengono modificate.

`enemyAbilityLimits` applica la stessa regola separatamente ai nemici, per esempio `{"fighter":["tight_turn"]}`. Se omesso, i nemici possono valutare tutti i bonus della propria classe; nella scuola di volo (`tutorial: true`) i bonus dei caccia nemici sono disattivati per impostazione predefinita. Imposta `enemyAbilityLimits` esplicitamente per un comportamento diverso. L'IA rispetta le ricariche anche a difficoltà Cadetto.

Con `abilityPresentation` è possibile modificare simbolo e testo mostrati in un singolo scenario, ad esempio `{"tight_turn":{"symbol":"↶","label":"Virata"}}`. Questi campi cambiano solo la presentazione; i parametri del bonus sono nel catalogo descritto sotto. `tutorial: true` attiva la guida iniziale e il diagramma nel briefing; non rende automaticamente una missione adatta all'addestramento.

## Cataloghi degli aerei e dei bonus

`content/aircraft.json` contiene le caratteristiche dei velivoli e `content/abilities.json` contiene i bonus, separati dalle missioni. Per aggiungere un velivolo, copia una definizione, assegna una chiave e un `key` uguali, aggiorna le statistiche e imposta `renderClass` su una delle sagome disponibili (`fighter`, `bomber`, `scout`, `thunderbolt`, `jet`). Collega i bonus tramite `abilityIds`. Per aggiungere o modificare un bonus, aggiorna il catalogo e i riferimenti dell'aereo; per rimuoverlo elimina prima i riferimenti dalle definizioni e dalle missioni.

I bonus possono combinare gli effetti e i parametri già interpretati dal motore (ad esempio moltiplicatori e ricarica). Manovre con logiche nuove richiedono codice; non esiste ancora un editor visuale. `renderClass` riusa una sagoma esistente: importare grafiche personalizzate non è ancora supportato.
