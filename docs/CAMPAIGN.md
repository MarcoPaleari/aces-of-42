# Campagna di Aces of ’42

Il piano comprende **20 missioni in quattro atti**, cinque per atto. Sono giocabili le prime quindici su entrambi i fronti. La Scuola di volo è separata. I cinque scenari «Prova» appartengono al laboratorio.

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

| III · Oltre lo Stretto (1943–44) | Alleati | Asse |
|---|---|---|
| 11. Una voce sul mare | Riunire i due dispersi ancora in volo o eliminare gli intercettori senza perderli | Fermare almeno un disperso |
| 12. La notte dello Stretto | Chiudere due moli entro T8 e riportare un B-25 che ne ha chiuso uno al segnale entro T14 | Salvare due moli o impedire il rientro |
| 13. Pista di fortuna | Difendere la pista per 13 turni o eliminare i due Ju 88 | Colpire la pista entro T13 |
| 14. Fra le creste | Eliminare i quattro avversari | Eliminare i tre avversari |
| 15. La finestra sul mare | A fine T9 avere uno Spitfire nel varco o eliminare tutti gli avversari | Negare il varco o eliminare la pattuglia |

Le [schede di progetto](atti-iii-iv.md) descrivono anche le missioni 16–20, ancora da realizzare.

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

### Prove sulle aperture e sull’Atto III

In Chrome offline, con ordini programmati per gli Alleati verso l’avversario più vicino e seme 42, il primo contatto nelle cinque aperture dell’Atto I avviene al turno 3. Nell’Atto II, invariato, avviene al turno 2 nelle prime tre e al turno 3 nelle ultime due. La prova si ferma dopo quattro turni.

Per l’Atto III le prove seguenti usano i semi 42, 73 e 125 a difficoltà Veterano salvo diversa indicazione. Sono esempi di gioco, non stime della probabilità di vittoria. Il contatto iniziale osservato avviene dal turno 3, con possibili variazioni in base alle scelte di volo.

- **11**. I due dispersi diretti al cerchio con la scorta verso il contatto più vicino vincono una volta su tre. Invertendo il fronte, varianti di inseguimento sul secondo disperso danno sia vittorie che sconfitte.
- **12**. Puntare sui moli esterni senza rientrare perde tre volte su tre. Pianificando anche il ritorno e gestendo la scorta, gli esterni vincono una volta su tre e nord più centro vincono tre volte su tre. L’Asse ha vinto una prova su tre seguendo il primo B-25.
- **13**. Inseguendo i bombardieri, gli Alleati vincono una volta su tre. Con i due Ju 88 diretti alla pista l’Asse vince una volta su tre. Un singolo passaggio può chiudere la pista.
- **14**. Inseguire sempre il più vicino perde tre volte per parte. Usando il pianificatore del motore anche per la squadra del giocatore si sono osservati entrambi gli esiti per ciascun fronte, compresa una vittoria dell’Asse col seme 76. Alcuni scontri durano più di 20 turni.
- **15**. Senza ordini gli Alleati perdono al nono turno con seme 42. Rientrando nel varco dal sesto turno vincono tre volte su tre. L’Asse ha vinto una volta su tre seguendo gli avversari più vicini.

I test della progressione iniettano eventi conclusivi e verificano sblocchi e punteggi. Restano da valutare il ritmo e la difficoltà con giocatori.

Il contesto di luglio 1943 si basa sul [resoconto RAF della campagna siciliana](https://www.raf.mod.uk/what-we-do/our-history/air-historical-branch/second-world-war-campaign-narratives/sicilian-campaign-june-august-1943/#page=43), che documenta gli Spitfire basati a Malta per Husky, e sullo [studio RAF sulla difesa degli aeroporti](https://www.raf.mod.uk/what-we-do/our-history/air-historical-branch/second-world-war-thematic-studies/ground-based-air-defences/#page=82), che registra Bf 109 sull'isola dopo lo sbarco.

L’[U.S. Army Center of Military History](https://history.army.mil/portals/143/Images/Publications/catalog/6-2.pdf#page=398) documenta il ripiegamento via mare.
