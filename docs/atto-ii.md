# Atto II — Il Mediterraneo in fiamme

**Periodo: 1942.** Le schede dettagliate sotto descrivono anche possibili sviluppi oltre alla versione di prova. Dopo la difesa dell’Inghilterra, la guerra si sposta sulle rotte mediterranee: isole sotto pressione, convogli da proteggere e forze americane che entrano in scena. Malta e l’operazione Torch sono riferimenti riconoscibili; obiettivi e situazioni sono pensati per il gioco.

## Versione di prova giocabile

Le cinque missioni sono ora configurate in `content/missions/` e si possono avviare dal selettore dell’Atto II; il menu **Fronte** passa fra Alleati e Asse mantenendo posizioni e tempistiche. Questa prima versione prova i ruoli arcade, non realizza ancora ogni dettaglio della proposta sottostante:

| Missione | Alleati iniziali | Asse iniziale | Meccanica da provare |
| --- | --- | --- | --- |
| L’isola sotto attacco | 2 Spitfire, Hurricane, Mosquito | 2 Ju 88, 2 Bf 109, Bf 110 | Attacco / difesa della pista |
| Ritorno alla base | 2 Spitfire, Hurricane, Mosquito | 3 Bf 109, 2 Bf 110 | Inseguimento, isola e rinforzi |
| La rotta dei rifornimenti | 2 Spitfire, Hurricane, Mosquito | 2 Ju 88, He 111, 2 Bf 109, Bf 110 | Petroliera e mercantili in movimento |
| Nuove insegne | Spitfire, Hurricane, Mosquito, 2 P-40 | 2 Ju 88, 2 Bf 109, Bf 110 | Intercettazione da gruppi separati |
| Ultima rotta | Spitfire, Mosquito, P-40 | 2 Ju 88, He 111, 2 Bf 109, Bf 110 | Fuga dal settore, ondate per entrambi |

Gli SVG dei nuovi velivoli e delle strutture sono asset provvisori. Hurricane e P-40 hanno caratteristiche distinte; He 111 è più robusto ma più lento del Ju 88. La scia fumogena, disponibile su Hurricane, Mosquito e Bf 110, danneggia solo gli avversari dentro le nubi, che durano circa cinque secondi di simulazione; va bilanciata giocando. La riparazione non disabilita più tiro e virata, e mantiene la propria ricarica. Al momento è selezionabile **un solo bonus per aereo alla volta**: le combinazioni, la spirale sempre disponibile, i caccia italiani e il P-38 restano da realizzare. I valori delle stelle nella prova usano condizioni di perdite e tempo per entrambi i fronti, e non ancora tutte le condizioni specifiche proposte sotto.

Il convoglio raggiunge la zona del porto; se la petroliera arriva oppure tutti gli attaccanti vengono abbattuti, vincono gli Alleati, se viene distrutta vince l’Asse. Nel finale, un bombardiere fuggito è distinto da un bombardiere abbattuto. I punteggi per fronte sono separati. Queste regole sono coperte da test automatici, ma difficoltà, grafica e manovrabilità richiedono una prova umana.

## Introduzione dell’Atto

Una schermata narrativa con il testo sulla carta della prima missione, come nell’Atto I. Un’eventuale illustrazione deve integrarsi con la carta e lasciare il testo leggibile.

**Fronte alleato**

> Il mare è diventato una via di rifornimento e un campo di battaglia. Ogni nave che raggiunge un porto tiene aperta la resistenza; ogni pista perduta allontana la speranza. Nel Mediterraneo, la guerra si combatte ora su più fronti — e nuovi alleati stanno arrivando.

**Fronte tedesco / Asse**

> Nel Mediterraneo, ogni rotta può decidere il destino della battaglia. Le formazioni partono verso isole, convogli e coste lontane; il tempo per colpire e tornare si fa sempre più breve. All’orizzonte compaiono nuove insegne.

## Principi di gioco

- Ogni missione può essere giocata dal **fronte alleato** oppure dal **fronte tedesco / Asse**. È la stessa situazione: stessa carta, formazioni, direzioni, tempi e unità iniziali; cambiano aerei controllati, briefing, radio e obiettivi. Gli aerei italiani eventualmente presenti sono alleati della formazione tedesca e mantengono le proprie insegne.
- Chi gioca controlla le unità aeree del fronte selezionato, compresi i bombardieri: il bombardamento sotto il velivolo resta automatico. Gli obiettivi devono essere speculari sul risultato fondamentale, ma non devono avere le stesse stelle o la stessa difficoltà.
- Nessun numero nemico nel briefing. Quando un’ondata viene rilevata, la radio può comunicarne numero e provenienza. Insegne, voce e colori si adattano al fronte scelto.
- Una stella per la vittoria, più una per ciascuna condizione aggiuntiva indipendente. Punteggio e miglior risultato vanno conservati **separatamente per fronte**, preservando le stelle alleate già salvate. Si può continuare dopo il successo quando restano avversari o sono attese ondate; niente richiesta quando non ce ne sono.
- Quantità e turni seguenti sono una base per i test, non un bilanciamento già verificato. Il tempo annunciato alla radio e le sagome appaiono solo nel turno di avvistamento. Le ondate non sono obbligatorie in ogni missione.

## Aerei e capacità: proposta

I modelli hanno file e grafica indipendenti. Nessuna formazione deve essere composta solo da copie dello stesso aereo. Le capacità sono una proposta di dotazione, non attributi già garantiti dal gioco:

| Modello | Ruolo | Dotazione proposta |
| --- | --- | --- |
| Spitfire | Caccia agile, duelli | Virata stretta; spirale evasiva |
| Hurricane | Caccia più robusto, copertura | Fuoco concentrato; spirale evasiva |
| Beaufighter | Bimotore pesante, armi frontali | Accelerazione; fuoco concentrato; postazione posteriore se configurata |
| P-40F | Caccia USA equilibrato | Accelerazione; virata stretta |
| P-38 | Bimotore veloce, intercettazione | Accelerazione; inversione / looping |
| Bf 109 | Caccia rapido, inseguimento | Accelerazione; virata stretta |
| Bf 110 | Caccia pesante con copertura posteriore | Fuoco concentrato; accelerazione; postazione posteriore |
| Re.2001 / M.C.202 | Caccia italiano agile, duello | Virata stretta; spirale evasiva |
| Ju 88 / He 111 | Bombardieri diversi per robustezza e difesa | Bombe; postazioni con propri archi; riparazione in volo dove assegnata |

Non occorre introdurli tutti insieme: Spitfire e Bf 109 possono tornare, ma affiancati ad altri modelli e con compiti diversi. P-40F e P-38 rendono riconoscibile l’arrivo degli Stati Uniti; il P-38 entrò in servizio su larga scala nella campagna nordafricana nel novembre 1942 ([National Museum of the USAF](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/196280/AFmuseum/lockheed-p-38l-lightning/)). Il Re.2001 operò su Malta nel 1942 ([profilo storico](https://www.gruppofalchi.com/files/Profile-Publications-Aircraft-244---Reggiane-Re-2001.pdf)). Le scelte restano subordinate a leggibilità e divertimento.

La **spirale evasiva** dovrebbe essere sempre disponibile sugli aerei che la possiedono: protezione moderata, traiettoria più vincolata / virata più ampia, senza riduzione obbligatoria di velocità; proposta combinabile con accelerazione. Le manovre potenti richiedono ricarica. Il **fuoco concentrato** si ricarica per surriscaldamento e dovrebbe combinarsi con una manovra soltanto quando questa consente di sparare. La riparazione in volo deve essere lenta da ricaricare, senza vincoli pesanti aggiuntivi. Valori, animazioni, singole dotazioni e combinazioni vanno bilanciati: il motore attuale ha un solo bonus attivo per aereo e le configurazioni esistenti non realizzano ancora tutte queste regole.

## Missioni

### 1. L’isola sotto attacco — Malta, primavera 1942

**Racconto.** Le piste sono sotto assedio. Se i bombardieri passano, i caccia non potranno più difendere l’isola; sopra il mare le pattuglie hanno pochi minuti per intercettarli.

**Carta.** Isola centro-sud, pista in pianura, promontorio e creste a est, rotta più ampia sul mare a ovest. Le quote si raccordano ai rilievi; le parti sorvolabili sono leggibili. La distanza lascia circa due turni per il posizionamento.

**Formazioni iniziali.** Da sud-ovest: 2 Spitfire e 2 Hurricane. Da nord e nord-est: 2 Ju 88, 2 Bf 109 e 1 Re.2001, distribuiti fra bombardieri e scorta. Nessun rinforzo: cinque modelli in una battaglia 4 contro 5.

**Fronte alleato.** Proteggere la pista e abbattere i due bombardieri; la scorta è facoltativa. +★ Nessun caccia alleato perduto. +★ Pista almeno al 70%.

**Fronte tedesco / Asse.** Distruggere la pista con i bombardieri e la scorta. +★ Almeno un bombardiere sopravvive. +★ Non perdere più di due aerei controllati. Se entrambi i bombardieri sono abbattuti prima che la pista sia distrutta, l’attacco fallisce: i caccia rimasti non cambiano il risultato.

**Capacità e tattica.** Spitfire e Re.2001 privilegiano il duello; gli Hurricane possono coprire la rotta e usare fuoco concentrato. Chi difende può separarsi fra passaggio a ovest e copertura a est; chi attacca sceglie se tenere compatta la scorta o mandarla avanti.

### 2. Ritorno alla base — Mediterraneo centrale, estate 1942

**Racconto.** Una formazione danneggiata rientra inseguita. Una piccola isola offre l’unica copertura prima del mare aperto. La radio promette aiuto, ma bisogna arrivarci vivi.

**Carta.** Isola indipendente al centro, circondata dal mare, con una cresta irregolare e due passaggi realmente sorvolabili fra i rilievi. Le quote seguono la stessa geometria delle creste che bloccano tiro e volo. Si può anche aggirare l’isola via mare: più spazio ma meno copertura. Nessun corridoio è una finta apertura.

**Formazioni iniziali.** Davanti, verso sud-ovest: 2 Spitfire, 1 Hurricane e 1 Beaufighter. Dietro, sulla stessa direttrice: 3 Bf 109 e 2 M.C.202. All’inizio del turno 7 arrivano dal sud-ovest 1 Spitfire e 1 Hurricane; radio e sagome compaiono nel turno precedente. Distanza iniziale: prima decisione prima del tiro, senza attesa lunga.

**Fronte alleato.** Mantenere in volo almeno uno dei quattro aerei iniziali fino all’arrivo dei rinforzi; se tutti gli inseguitori sono abbattuti prima, vittoria immediata. +★ Sopravvivono almeno tre aerei iniziali. +★ Sopravvive il Beaufighter. Le perdite dei rinforzi non contano per queste condizioni.

**Fronte tedesco / Asse.** Abbattere tutti e quattro gli aerei iniziali prima che arrivino i rinforzi. +★ Completare entro il turno 5. +★ Perdere al massimo un aereo della formazione iniziale.

**Capacità e tattica.** La spirale serve a uscire dalla linea di tiro, l’accelerazione a guadagnare distanza o chiuderla; il bimotore può coprire il rientro con la sua postazione posteriore. Inseguimento, creste e passaggi devono funzionare per entrambi i fronti.

**Da implementare.** Sopravvivenza fino all’ingresso di un gruppo, vittoria valutata all’arrivo, IA di inseguimento e isola con passaggi verificabili. Se l’ultimo aereo in fuga e l’ultimo inseguitore sono distrutti nello stesso istante, prevale la sconfitta della formazione in fuga.

### 3. La rotta dei rifornimenti — convoglio per Malta, agosto 1942

**Racconto.** Una petroliera porta il carburante necessario a tenere in volo i caccia dell’isola. La rotta verso il porto è aperta, ma le formazioni d’attacco arrivano da più direzioni.

**Formazioni.** Petroliera e due mercantili navigano da sud-ovest verso nord-est. La scorta comprende 2 Spitfire, 1 Hurricane e 1 Beaufighter, distribuiti davanti e ai lati. Dall’altro fronte arrivano 2 Ju 88, 1 He 111, 2 Bf 109 e 1 M.C.202, inizialmente da nord ed est. Nessuna seconda ondata prevista.

**Fronte alleato.** Portare la petroliera all’ingresso del porto oppure eliminare tutti gli attaccanti lasciando viva la petroliera. +★ Sopravvive almeno un mercantile secondario. +★ Petroliera almeno al 70%.

**Fronte tedesco / Asse.** Affondare la petroliera prima che entri nel porto. +★ Affondare almeno un mercantile secondario. +★ Riportare almeno due bombardieri ancora in volo al successo.

**Capacità e tattica.** Le difese posteriori e la riparazione lenta distinguono i bombardieri; il Beaufighter può contrastare una direttrice mentre i caccia proteggono l’altra. Bombe sotto l’aereo: niente siluri obbligatori o meccaniche nuove superflue per questa missione.

**Da implementare.** Navi mobili, bombardamento e fuoco contro bersagli navali, porto e arrivo alla destinazione, IA che difende o attacca il convoglio. Se la scorta aerea alleata è abbattuta ma la petroliera è ancora in navigazione, la missione prosegue: dal fronte alleato si può attendere l’esito con un comando rapido, dal fronte Asse si continua l’attacco. Se la petroliera è distrutta prima di entrare nella zona, vince l’Asse; se entra viva prima del danno fatale, vince il fronte alleato. Se gli eventi sono simultanei nello stesso intervallo, la distruzione prevale. I combattimenti possono continuare dopo il successo quando restano nemici.

### 4. Nuove insegne — operazione Torch, novembre 1942

**Racconto.** Dopo anni di guerra, nuove insegne attraversano il cielo. Sulla costa nordafricana britannici e americani convergono mentre i bombardieri puntano alla zona di sbarco.

**Formazioni.** Sul mare a nord-ovest: 2 Spitfire e 1 Beaufighter. Nell’entroterra a sud-est: 2 P-40F e 1 P-38, tutti controllabili dall’inizio sul fronte alleato. Da est: 2 Ju 88, 1 Bf 110, 2 Bf 109 e 1 M.C.202. La zona di sbarco è sulla costa; due creste interne creano passaggi senza coprire la struttura. Nessuna ondata obbligatoria.

**Fronte alleato.** Difendere lo sbarco e abbattere i due bombardieri. +★ Perdere al massimo un aereo. +★ Zona di sbarco almeno al 70%.

**Fronte tedesco / Asse.** Distruggere la zona di sbarco prima di perdere entrambi i bombardieri. +★ Conservare almeno un bombardiere. +★ Perdere al massimo due aerei.

**Capacità e tattica.** I P-40F sono equilibrati; il P-38 usa velocità e inversione per intercettare dal fianco. Bf 110 e Beaufighter sono più pesanti e hanno coperture diverse. Il P-40F fu impiegato a supporto di Torch ([Air Force Medical Service](https://www.airforcemedicine.af.mil/News/Display/Article/1686400/76-years-ago-remembering-medical-support-for-Operation-Torch/)).

**Da implementare.** Modelli P-40F, P-38 e M.C.202, loro asset e dotazioni; eventuale postazione posteriore; carta e struttura dello sbarco.

### 5. Ultima rotta — finale dell’Atto, fine 1942

**Racconto.** Una formazione cerca di uscire dal settore con il favore dei rilievi. Le pattuglie sono disperse: l’intercettazione deve riuscire prima che il corridoio si chiuda.

**Formazioni.** La costa e due rilievi delimitano un corridoio nord-est/sud-ovest. Gli alleati iniziano divisi: 2 Spitfire a nord-ovest e 1 P-40F a sud-est. Nel corridoio: 2 Ju 88, 1 He 111, 2 Bf 109 e 1 Bf 110 diretti all’uscita sud-ovest. Tre contro sei all’inizio: intenzionalmente difficile, ma con circa due turni per preparare l’attacco. Due P-38 alleati arrivano all’inizio del turno 4; due Bf 109 dell’Asse all’inizio del turno 5, ciascuna ondata annunciata solo al proprio avvistamento. Questi tempi sono provvisori.

**Fronte alleato.** Abbattere tutti e tre i bombardieri prima che uno qualunque attraversi l’uscita; la scorta non è obbligatoria. +★ Perdere al massimo un aereo alleato. +★ Fermare i bombardieri entro il turno 8.

**Fronte tedesco / Asse.** Portare almeno un bombardiere attraverso l’uscita. +★ Conservare almeno due bombardieri al momento del primo attraversamento, incluso quello che esce. +★ Perdere al massimo due aerei controllati prima del successo. I caccia possono coprire la rotta o attaccare gli intercettori; i bombardieri sono pilotabili e hanno difese diverse.

**Equità e tensione.** Una fuga completata vince per l’Asse e perde per gli alleati; l’abbattimento di tutti i bombardieri produce l’esito inverso. L’uscita va registrata come fuga, non come abbattimento o impatto sul bordo. Conta l’ordine effettivo fra attraversamento e danno; nello stesso intervallo prevale l’attraversamento se il bombardiere è ancora vivo al momento dell’ingresso. La scorta può restare in battaglia dopo l’obiettivo. La missione va collaudata su entrambi i fronti: tre contro sei non deve tradursi in una sconfitta inevitabile prima che arrivino gli aiuti.

**Da implementare.** Zona e stato di fuga, ordine temporale degli eventi, IA di rotta e scorta, selezione del fronte, rinforzi e stelle per entrambi i lati. Non ridurre automaticamente la formazione avversaria in base al fronte scelto.

## Regole comuni per i due fronti

Le condizioni di vittoria devono valutare lo stesso evento nel mondo di gioco per entrambe le prospettive: distruzione della pista, sopravvivenza degli aerei iniziali, arrivo / affondamento della petroliera, distruzione dello sbarco, fuga / abbattimento dei bombardieri. Le precedenze degli eventi simultanei devono essere definite una volta sola. Dopo il successo, il giocatore può continuare se restano avversari o ondate nemiche in arrivo; la vittoria e le stelle restano fissate.

La scelta del fronte richiede lavoro sul motore: proprietà di squadre e unità, controllo e IA di entrambi i lati, obiettivi e stelle per prospettiva, identificazione di bersagli e strutture, radio, tutorial / briefing e salvataggi distinti. Occorre provare ogni missione in entrambe le prospettive: specularità del risultato non garantisce equità o durata equivalente.

## Spazio e ritmo

Evitare come schema predefinito alleati a sinistra e nemici a destra, frontali. Disegnare ogni formazione rispetto a obiettivo, costa e rotta; prevedere spazio per almeno un paio di turni di posizionamento quando la missione lo richiede. Alcune missioni possono invece iniziare sotto pressione.

La mappa attuale misura 2560 × 1920 unità ed è condivisa dal motore. Prima di promettere mappe fisicamente più grandi occorre rendere configurabili dimensioni, bordi, ingressi dei rinforzi e radar, verificando leggibilità e prestazioni su telefono. Mappe più grandi non devono significare automaticamente più tempo vuoto: conviene regolare separatamente distanza iniziale e inquadratura.

## Riferimenti storici

- [Operation Pedestal e il convoglio per Malta](https://www.um.edu.mt/library/oar/bitstream/123456789/54718/1/70th%20anniversary%20of%20Operation%20Pedestal%20known%20in%20Malta%20as%20the%20Santa%20Maria%20Convoy.pdf).
- [Operation Torch: sbarchi alleati in Nord Africa](https://www.history.navy.mil/browse-by-topic/wars-conflicts-and-operations/world-war-ii/1942/operation-torch.html).
