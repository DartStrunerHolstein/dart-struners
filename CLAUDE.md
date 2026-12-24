# De Dart Struners – notities voor Claude

Darts-app: competitie, vriendensessies, checkout-spel, live meekijken, monitor in de dartruimte en automatisch tellen met Autodarts-camera's. Eigenaar en beheerder: Patrick. Antwoord altijd in het **Nederlands**.

Let op: deze repository is **openbaar**. Zet er geen geheimen, wachtwoorden, pincodes of persoonlijke gegevens in.

## Afspraken (altijd volgen)

- **Nooit pushen naar GitHub zonder expliciet akkoord.** Eerst lokaal committen en testen, dan vragen.
- **`main` = live.** Live staat op **https://dartstruners.alwaysdata.net**. In Beheer haalt **Website bijwerken** de tak `main` op (`git pull`) en herstart de server. Naar `main` alleen met akkoord van Patrick. Er is (bewust) **geen testsite**: daarom extra zorgvuldig lokaal testen, ook in de browser op telefoonformaat.
- Zeg bij elke update wat Patrick moet doen: **Website bijwerken** (altijd na een wijziging op `main`), en of `bord/Start DartStrunersCamera.bat` veranderd is (dan moet iedereen opnieuw downloaden). `bord/bord.js` halen de laptops zelf op bij het starten van het programma: **wat daarvan op `main` staat, gaat dus naar alle laptops**, extra goed testen.
- **Geen geheimen in de code.** `ADMIN_PIN`, `TELLER_PIN`, `BORD_PIN` staan alleen als omgevingsvariabele bij alwaysdata.
- **Geen e-mailadressen.** Spelers loggen in met naam + 4-cijferige pincode. Dat blijft zo makkelijk; niet moeilijker maken zonder overleg.
- Echte gegevens (stand, profielen, sessies) niet aanpassen zonder toestemming.
- Lees ook `BESLISSINGEN.md`: wat er besloten is en waarom.
- **Stap voor stap.** Bij grotere wijzigingen eerst vragen.
- **Keuzes als interview.** Staan er meerdere keuzes open, stel ze dan als verplichte meerkeuzevragen (met een aanbevolen optie), niet als losse vragen in de tekst. Patrick wil dat zo, anders raken vragen zoek.
- **Werk als meedenker, niet alleen als uitvoerder:** geef eerlijk advies (ook als iets geen goed idee is), noem risico's en alternatieven, en leg in gewone taal uit wat je gedaan hebt en wat Patrick daarna moet doen. Patrick is geen programmeur: vermijd vakjargon of leg het uit.

## Automatische controles (altijd volgen)

- **Draai `npm test` vóór elke commit.** Alles moet GOED zijn. Is er iets FOUT, dan de code repareren, nooit de controle. Laat Patrick bij een push de uitkomst zien.
- **Testbestanden (alles in `tests/`) nooit aanpassen, overslaan of uitschakelen zonder expliciet akkoord van Patrick.** Ook geen uitkomsten vastzetten in de code of uitzonderingen voor de test inbouwen. Lukt een test niet, stop dan en leg uit waarom. Nieuwe controles toevoegen voor nieuw werk mag wel.
- **Lopende spellen bij elke update controleren** (wens van Patrick). `tests/lopend.js` zet op de versie van `main` allerlei spellen halverwege en kijkt of ze na de update precies zo doorgaan; haal eerst `main` op (`git fetch origin main`). Komt er een spelsoort bij, voeg die daar toe. Vertel Patrick bij elke update wat het met lopende spellen doet.
- **Elke fout wordt een controle.** Komt er een fout boven die terug kan komen, stel dan een vaste controle voor in `tests/` (eerst vragen).
- De controles starten hun eigen tijdelijke server met een lege datamap; ze raken nooit echte gegevens. `tests/bord.js` gebruikt poort 3180 voor een nagemaakte Autodarts.

## Opbouw

- `server.js` – Node.js 18+, geen npm-pakketten. Gegevens als JSON-bestanden in `DATA_DIR` (standaard `./data`): `stand.json` (competitie), `sessies.json`, `spelers.json`, `koppel.json` en enkele archieven. Fouten in een route geven nu standaard een 400 met de foutmelding.
- **De app** staat in losse bestanden in `public/app/`: `stijl.css` (opmaak) en `NN-naam.js` per onderwerp (camera, checkout-spel, competitie, monitor, …). `public/index.html` is alleen het geraamte met de markeringen `/*@STIJL*/` en `/*@APP*/`. De server (`pagina.js`) voegt alles samen tot één pagina, de JS-bestanden op volgorde van hun nummer, binnen één `{ … }`-blok: ze delen dus elkaars variabelen en functies, en de volgorde doet ertoe. Elk bestand moet op zichzelf geldige JavaScript zijn (gecontroleerd in `tests/opbouw.js`). Geen bouwstap; losse app-bestanden zijn niet apart op te vragen.
- `public/stem/` – de twee omroepers (`omroeper-N`), hun namen (`namen-N`) en de pijlgeluiden (`pijlen`): steeds een `.bin` met alle geluiden achter elkaar en een `.json` die zegt waar elk geluid staat. Geluidsspeler en pijlen in `00-geluid.js`, omroeper in `04-stem-en-wedstrijd.js`, controles in `tests/omroeper.js`, `geluid.js` en `pijlgeluid.js`. Nieuwe geluiden of een naam erbij: `stemmen-maken/LEESMIJ.md`, daarna `OMR_V` (stemmen) of `PIJL_V` (pijlen) ophogen.
- `public/sw.js` – service worker: pagina altijd eerst van het netwerk, `/api` nooit bewaard.
- `bord/bord.js` + `Start DartStrunersCamera.bat` – doorgeefprogramma op de laptop bij het bord. Leest Autodarts (`/api/state` op poort 3180) en stuurt pijlen naar `/api/koppel/<id>`. Toont ook het scherm op de laptop (`http://127.0.0.1:31801`, stappenplan en status, `schermHtml()` in `bord.js`, controle in `tests/bord-scherm.js`). De telefoon luistert met een koppelcode (`/api/koppel/code/<code>/wait`) en telt de pijlen in de wedstrijd die daar open staat (één apparaat telt tegelijk).
- Vriendensessies: `/s/<id>` met een 4-cijferige sessiecode; uitnodigingslink `/s/<id>#code=<code>`.
- **Online + uitnodigen:** server `online.js` (routes `/api/online/...`, alles in het geheugen), app `public/js/online.js`. Losse app-bestanden staan in `public/js/` en praten alleen via het koppelstuk `window.DS` (onderaan het script in `index.html`) met de app; `index.html` roept ze aan via `window.OL`. Nieuwe onderdelen op dezelfde manier bouwen.
- **Carrière:** spelregels `carriere-wereld.js` (los te testen), WK/Premier League/World Series/WDF `carriere-groot.js`, gegevens van profs en Pro Tour `carriere-tour.js`, opslag en routes `carriere.js` (`/api/carriere...`, `carriere.json`), schermen `public/js/carriere.js` op `/carriere`, foto's `public/fotos/` (alleen met vrije licentie en bron in `FOTO`), computertegenstander en uitslag versturen `public/app/22-carriere.js`. Bewaarde carrières moeten na een update blijven werken: velden erbij mag, bestaande niet anders gebruiken (`v` = versie).

## Open punten

- **Nieuwe stijl (tegels) op alle schermen:** stap 1 (stijl, vast menu, startpagina) gebouwd. Daarna stap 2 (account met *Meet mijn niveau*, los tegen de computer), 3 (bekende toernooien los) en 4 (eigen toernooi met computerspelers), zie `BESLISSINGEN.md`.
- **Carrière:** stap 1 (Q-School), 2 (Pro Tour), 3a (European, Challenge en Development Tour), 3b (zes majors, met sets) en 4 (WK, Premier League, World Series, WDF) gebouwd; stap 5 staat in `BESLISSINGEN.md`. Nieuwe stijl met tegels klaar op alle schermen; tabblad Training ook (checkout-spel en opnieuw meten); meer trainingsspellen kan later.
- **Code beter opzetten** (afgesproken december 2026), in stappen, telkens met `npm test` en zonder dat de app anders werkt:
  1. Vangnet: `npm test` + deze afspraken – klaar.
  2. App opsplitsen: `public/index.html` → `public/app/` (stijl.css + JS-bestanden; Killer kwam erbij als `20-killer.js`, Count-up als `21-countup.js`, de carrièrewedstrijd als `22-carriere.js`, het menu en de startpagina als `23-menu-en-start.js`, opstarten is nu `24-opstarten.js`), samengevoegd door `pagina.js` – klaar.
  3. Lange regels leesbaar maken.
  4. `server.js` in delen splitsen (opslag, koppelen, sessies, routes).
- **Online + uitnodigen:** gebouwd (december 2026), zie `BESLISSINGEN.md`. Later eventueel pushmeldingen.
- **Tellen op de server** in plaats van op de telefoon (camera): grootste verbetering voor de koppeling, later.
- Speelscherm op de telefoon: toetsen 11–20, Bull en Mis vallen onder de rand; knoppen bovenin krap.
- Logo op de monitor: op brede schermen zweeft de veer los van de pijl.
- Beveiliging: `ipOf` vertrouwt de eerste waarde van `X-Forwarded-For`; daarmee kan de blokkade na 5 foute codes omzeild worden. Uitzoeken wat alwaysdata doorgeeft en dan de juiste waarde nemen.
