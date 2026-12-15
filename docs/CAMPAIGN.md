# Campagna di Aces of ’42

Il piano comprende **20 missioni in quattro atti**, cinque per atto. Sono disponibili le prime dieci e una prima versione di III-1, con prospettive Alleati e Asse; III-1 è in collaudo. La Scuola di volo è separata. I cinque scenari «Prova» appartengono al laboratorio.

## Atti e obiettivi attuali

| I · I cieli d’Inghilterra (1940–1941) | Alleati | Asse |
|---|---|---|
| 1. Pattuglia sul Canale | Eliminare i caccia nemici | Eliminare i caccia nemici |
| 2. Allarme sulla costa | Salvare la base eliminando i bombardieri | Distruggere la base |
| 3. Il porto tra i rilievi | Salvare il deposito eliminando i bombardieri | Distruggere la base costiera |
| 4. Corridoio sul Canale | Eliminare tutta la formazione nemica | Eliminare tutta la formazione nemica |
| 5. La notte del Blitz | Salvare la città eliminando i bombardieri delle due ondate | Distruggere la città |

| II · Mediterraneo (1942) | Alleati | Asse |
|---|---|---|
| 1. L’isola sotto attacco | Difendere la pista di Malta | Distruggere la pista |
| 2. Ritorno alla base | Portare almeno un velivolo all’uscita ovest | Fermare tutti i fuggitivi prima dell’uscita |
| 3. La rotta dei rifornimenti | Salvare la petroliera fino all’arrivo o eliminare gli attaccanti | Affondare la petroliera prima dell’arrivo |
| 4. Nuove insegne | Proteggere lo sbarco | Distruggere la zona di sbarco |
| 5. Tempesta sul porto | Difendere il porto eliminando i bombardieri | Distruggere il porto |

Le [dieci schede degli atti III e IV](atti-iii-iv.md) propongono Italia ed Europa continentale. III-1 è in collaudo; le altre sono in progettazione. La numerazione di campagna va da 11 a 20, senza contare la Scuola di volo.

Per II-3 si possono [confrontare la carta A e la planimetria giocabile](../malta.html). La costa, le profondità e la città sono interpretazioni grafiche. La carta occupa le stesse coordinate del mondo di gioco, da (0, 0) a (2560, 1920).

## Punti da collaudare

- **Atto I**. Le [fonti storiche](fonti-atto-i.md) accompagnano le cinque introduzioni. I-4 richiede di eliminare tutti gli avversari su entrambi i fronti.
- **II-3**. La petroliera al centro del convoglio arriva al turno 13 se sopravvive. Una stella extra premia l’integrità di almeno il 70%, l’altra richiede entrambi i mercantili vivi. Per l’Asse valgono il limite di due perdite e la conclusione entro il turno 10. Restano da confrontare le esperienze dei giocatori sui due fronti. Proposta opzionale per l’Asse dopo la vittoria sulla petroliera, da valutare senza aggiungere una ventunesima missione — far rientrare il maggior numero possibile di aerei e conservare la vittoria primaria.
- Per entrambe le prospettive verificare in partita gli esiti, i rinforzi e le stelle. La presenza nel selettore conferma la disponibilità, il bilanciamento resta da provare.

## Riferimenti

Vedi [missioni](../content/missions/), [capitoli](../content/capitoli.json), [regole di vittoria](../src/mission-rules.js) e [scenari di prova](../content/scenari-prova.json). Le [schede dell’Atto II](atto-ii.md) contengono anche proposte di sviluppo. Le priorità sono nel [piano di lavoro](ROADMAP.md).

### Fonti per l’introduzione di II-3

Il testo distingue il convoglio storico dalle tre navi della missione di fantasia. Heritage Malta documenta [le privazioni e le quattordici navi di Pedestal](https://heritagemalta.mt/app/uploads/2022/11/WWII-Publication.pdf) e [l’arrivo di cinque navi nel Porto Grande](https://heritagemalta.mt/news/commemoration-of-the-george-cross-award-and-santa-marija-convoy-at-the-national-war-museum/). Il [diario della Royal Navy](https://cd.royalnavy.mod.uk/-/media/rnweb/locations-and-operations/navy-historical-branch/pdfs/1942/war_diary_naval_1942_08---day-16-to-day-31.pdf#page=82) registra l’arrivo a rimorchio della Ohio il 15 agosto 1942.

### Revisione cartografica degli atti I e II

- I-1 e I-4 mantengono il mare aperto con onde leggere. I-2, I-3, II-1, II-4 e II-5 aggiungono tre batimetriche e quartieri derivati dalla planimetria di Malta. La disposizione dipende dalla costa. Gli isolati sono riutilizzati tra più carte.
- I-5 conserva il Tamigi e la notte con gli isolati in inchiostro blu. II-2 mantiene i rilievi delle isole con una fascia di bassofondo. II-3 resta la carta di riferimento.
- II-4 e II-5 usano lo stesso insieme di miniature. Il P-40 riutilizza il suo disegno SVG con la scala e le ombre comuni.
- Chrome offline, verifica delle inquadrature di apertura su PC e controllo delle coordinate del velivolo selezionato sui due fronti a 390×844 simulati. Non sono state rigiocate per intero tutte le missioni.

### Prima versione III-1

«Una voce sul mare» si sblocca dopo II-5. Nel collaudo offline in Chrome su Veterano, con semi 42, 73 e 125, il primo contatto avviene al turno 1 e la partita finisce tra i turni 4 e 6. Per gli Alleati la rotta diretta vince 3 volte su 3 e il ricongiungimento iniziale 2 su 3. Per l’Asse l’inseguimento separato vince 3 volte su 3 e concentrare entrambi su Gabbiano 1 perde 3 volte su 3. Sono dodici simulazioni con ordini programmati, senza uso delle azioni speciali da parte del giocatore. Il bilanciamento resta da valutare con giocatori. Il punto d’incontro conta solo se almeno un disperso è vivo alla fine del turno. Se l’ultimo viene abbattuto dopo l’arrivo nello stesso turno, prevale l’Asse. La costa e la città sono interpretazioni grafiche, non una carta geografica esatta. La radio e gli equipaggi sono di fantasia.

Il contesto di luglio 1943 si basa sul [resoconto RAF della campagna siciliana](https://www.raf.mod.uk/what-we-do/our-history/air-historical-branch/second-world-war-campaign-narratives/sicilian-campaign-june-august-1943/#page=43), che documenta gli Spitfire basati a Malta per Husky, e sullo [studio RAF sulla difesa degli aeroporti](https://www.raf.mod.uk/what-we-do/our-history/air-historical-branch/second-world-war-thematic-studies/ground-based-air-defences/#page=82), che registra Bf 109 sull'isola dopo lo sbarco.
