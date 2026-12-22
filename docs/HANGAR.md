# Hangar sperimentale

L’Hangar è separato dalla campagna. Ogni fronte ha tre tappe, con sblocco della successiva dopo una vittoria. La prova libera rende subito disponibili i sei profili e non modifica gli sblocchi. I progressi dell’Hangar usano la chiave locale `aces-of-42-hangar-v1`.

La formazione ha tre slot modificabili, almeno uno occupato e al massimo due velivoli dello stesso modello. Il preset finale contiene un velivolo per modello.

I profili, le azioni, l’energia e gli scenari sono in [content/hangar.json](../content/hangar.json). Il compilatore valida i riferimenti ai velivoli e alle miniature esistenti. [src/hangar.js](../src/hangar.js) genera missioni autonome dalla campagna e gestisce gli sblocchi. I test dedicati sono in [tests/hangar.test.js](../tests/hangar.test.js).

I valori dell’energia sono sperimentali. Il bilanciamento e la leggibilità delle azioni restano da valutare giocando.
