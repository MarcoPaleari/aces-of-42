# Indicazioni per Aces of '42

- Per gli incarichi coordinati consulta la fase pertinente in [docs/ROADMAP.md](docs/ROADMAP.md) e, per la campagna, [docs/CAMPAIGN.md](docs/CAMPAIGN.md). Mantieni separati obiettivi pianificati e funzionalità già verificate.

- Il progetto è un gioco HTML statico ispirato a SteamBirds, utilizzabile su PC e dispositivi touch, anche aprendo `gioco.html` direttamente. Non introdurre un server obbligatorio per giocare.
- Non modificare `aces_of_42_cieli_d_europa (2).html`: è il prototipo originale. Modificare i sorgenti separati e rigenerare `gioco.html` e `index.html` con `npm run build`. Missioni, aerei e bonus sono nei file JSON di `content/`; i dettagli sono in `README.md` e `docs/missioni.md`.
- Per modifiche al gioco eseguire `npm test` e verifiche pertinenti. Non includere nel commit modifiche preesistenti o di altre chat senza averne accertato la pertinenza.
- Il repository di pubblicazione è https://github.com/MarcoPaleari/aces-of-42; il gioco di prova è https://marcopaleari.github.io/aces-of-42/. Il branch pubblicato è `main` tramite GitHub Pages.
- Il proprietario ha autorizzato commit e push degli aggiornamenti senza chiedere ogni volta. Dopo aver verificato le proprie modifiche, eseguire commit e push su `main`, senza includere lavoro altrui non pertinente. Accertare che la pubblicazione su Pages sia riuscita o segnalare se non è verificabile. Usare il remote `origin` se presente; se manca, usare l'URL del repository sopra. Non salvare credenziali nei file del progetto.
- Il lavoro di altre chat può essere presente nella stessa directory: controllare `git status` prima di intervenire e non sovrascrivere o ripristinare modifiche estranee.
