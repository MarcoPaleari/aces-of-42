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
| 11. Una voce sul mare | Riportare almeno un disperso al punto d’incontro | Fermare i due dispersi |
| 12. La notte dello Stretto | Chiudere due approdi entro il turno 8 | Mantenere due approdi o fermare i B-25 |
| 13. Pista di fortuna | Salvare la pista dai due gruppi | Distruggere la pista |
| 14. Il valico | Bloccare le due vie di fuga | Portare almeno un velivolo al cerchio ovest |
| 15. Risponde la squadriglia | Tenere in volo un disperso fino a fine turno 6 o eliminare gli inseguitori | Fermare i dispersi prima dell’arrivo della scorta |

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

### Prima versione III-1

«Una voce sul mare» si sblocca dopo II-5. Nel collaudo offline in Chrome su Veterano, con semi 42, 73 e 125, il primo contatto avviene al turno 1 e la partita finisce tra i turni 4 e 6. Per gli Alleati la rotta diretta vince 3 volte su 3 e il ricongiungimento iniziale 2 su 3. Per l’Asse l’inseguimento separato vince 3 volte su 3 e concentrare entrambi su Gabbiano 1 perde 3 volte su 3. Sono dodici simulazioni con ordini programmati, senza uso delle azioni speciali da parte del giocatore. Il bilanciamento resta da valutare con giocatori. Il punto d’incontro conta solo se almeno un disperso è vivo alla fine del turno. Se l’ultimo viene abbattuto dopo l’arrivo nello stesso turno, prevale l’Asse. La costa e la città sono interpretazioni grafiche, non una carta geografica esatta. La radio e gli equipaggi sono di fantasia.

Il contesto di luglio 1943 si basa sul [resoconto RAF della campagna siciliana](https://www.raf.mod.uk/what-we-do/our-history/air-historical-branch/second-world-war-campaign-narratives/sicilian-campaign-june-august-1943/#page=43), che documenta gli Spitfire basati a Malta per Husky, e sullo [studio RAF sulla difesa degli aeroporti](https://www.raf.mod.uk/what-we-do/our-history/air-historical-branch/second-world-war-thematic-studies/ground-based-air-defences/#page=82), che registra Bf 109 sull'isola dopo lo sbarco.

### Verifiche delle missioni 12–15

In Chrome da file, senza rete, sono state provate rotte programmate con le due prospettive. Esempi di esiti osservati durante il collaudo a difficoltà Veterano.

- **12**. L’[U.S. Army Center of Military History](https://history.army.mil/portals/143/Images/Publications/catalog/6-2.pdf#page=398) documenta il ripiegamento via mare. Il gioco rappresenta la traversata con tre approdi alternativi. Due Spitfire accompagnano i B-25 contro tre difensori. Una stella extra premia il molo centrale, una richiede che entrambe le scorte siano entro 220 unità dal rispettivo bombardiere a fine missione. Con semi 42, 73 e 125 il primo contatto avviene al turno 2. Puntando alla massima velocità sui moli esterni senza ordini alla scorta si vince con una stella al quinto turno in 3 prove su 3. Con nord e centro e le scorte sulle posizioni previste dei B-25 si ottengono tre stelle in 2 prove su 3 e due stelle nella terza. La vittoria base rimane facile.
- **13**. Con il seme 73 gli Alleati hanno salvato la pista al turno 8 dividendosi, mentre concentrandosi sul gruppo nord hanno perso al turno 12. Per l’Asse si sono osservate vittorie ai turni 5 e 6. La durata può superare i 4–6 turni previsti.
- **14**. Inseguimento separato e concentrato hanno prodotto esiti opposti con seme 42. Il passaggio dei due fuggitivi su corridoi diversi è stato provato fino all’uscita. La partita può chiudersi già al secondo turno.
- **15**. Con seme 125 sono state osservate sia la resistenza al turno 6 sia una vittoria anticipata degli inseguitori al turno 3. La scorta chiude l’episodio via radio. Le stelle del riepilogo sono i migliori punteggi per il fronte selezionato.

I test della progressione iniettano eventi conclusivi per controllare sblocchi, appello e punteggi dal capitolo precedente al termine del terzo atto. Le prove su schermo stretto sono simulazioni. Restano da valutare giocabilità e difficoltà con persone e dispositivi fisici.
