# De Dart Struners

De Dart Struners draait online op **https://dartstruners.alwaysdata.net**. Eén vaste link die werkt op je telefoon, op de monitor in de dartruimte en voor medespelers die thuis meekijken.

---

## Wat zit er in deze map

| Bestand | Wat het doet |
|---|---|
| `server.js` | Het programmaatje dat de app online aanbiedt en de stand bewaart |
| `public/index.html` | De app zelf |
| `bord-bestanden.js` | Biedt de map `bord/` aan als download en voor het bijwerken |
| `bord/` | Het doorgeefprogramma voor Autodarts (draait op de laptop bij het bord) |
| `tests/` | Automatische controles (`npm test`) |
| `package.json` | Vertelt hoe de app gestart wordt en hoe de controles draaien |

Er hoeven geen extra programma's geïnstalleerd te worden, alleen Node.js.

---

## Waar het draait (alwaysdata)

- De app draait bij **alwaysdata**, met de code van GitHub (tak `main`).
- Instellingen staan bij alwaysdata als omgevingsvariabele, nooit in de code:
  - `ADMIN_PIN` (verplicht): de beheerderscode, minimaal 4 tekens. Iedereen met deze code kan scores invoeren en uitslagen veranderen.
  - `TELLER_PIN` (optioneel): code die alleen scores mag invoeren.
  - `DATA_DIR` (optioneel): map waar de stand bewaard wordt, standaard de map `data` naast de app.
- **Bijwerken:** in **Beheer** op **Website bijwerken** tikken. De server haalt dan de nieuwste versie van `main` op GitHub op en herstart zichzelf. Er is geen aparte testsite: wat op `main` staat, gaat met deze knop meteen live.

---

## Gebruiken

| Wie | Link | Wat ze kunnen |
|---|---|---|
| Jij (beheerder) | `https://dartstruners.alwaysdata.net/beheer` | Inloggen met de code, scores invoeren, alles beheren |
| Monitor in de dartruimte | `https://dartstruners.alwaysdata.net/monitor` | Groot scorebord met live stand. Kies *Start met geluid* voor de omroeper |
| Medespelers | `https://dartstruners.alwaysdata.net/kijk` | Live meekijken op hun telefoon, zonder code. Ze kunnen niets veranderen |

Onderaan de app staan de links met een **Kopieer**-knop, zodat je ze makkelijk kunt delen.

### Startpagina
De hoofdlink (`dartstruners.alwaysdata.net`) opent de startpagina met een grote knop **Spelen**, daaronder **Live kijken**, **Statistieken** en **Monitor**, en rechts wie er **Online** is. Onder Spelen start je een nieuwe sessie met vrienden (daarin kies je het spel, ook het checkout-spel) of open je de sessie van een vriend. Beheren doe je via **Beheer (met code)** onderaan, of direct via `…/beheer`.

### Beheer en live wedstrijden
In **Beheer** staat alleen nog de **competitie**, plus het checkout-leaderboard, de chat, de links en **Website bijwerken**. Toernooi, 1 tegen 1, solo en het checkout-spel speel je via **Spelen**.
**Live kijken** heeft drie tabbladen: **Live** (alle wedstrijden die nu bezig zijn, competitie en sessies van vrienden; tik op *Kijken*), **Competitie** (stand en alle wedstrijden) en **Checkout-top**. De chat staat er altijd bij. Op de **monitor** kies je de wedstrijd op het startscherm of met **Wissel wedstrijd**. Een sessie kan zich verbergen met de knop *Zichtbaar in Live kijken*.

### Spelen op het grote scherm
In een wedstrijd (en in het checkout-spel) staat bovenin **Monitor**: dit apparaat toont dan het grote scherm met het dartbord. Met **✎ Aanpassen** ga je terug naar het invullen; tik je op het monitorscherm op een pijl-vakje, dan pas je die pijl meteen aan. Telt de camera mee, dan staan onder het dartbord na elke pijl de beelden van de camera's; tik erop om ze groot te bekijken.

### Samen spelen op afstand
In een sessie staat **Uitnodigen**: dat deelt een link waarmee je vriend meteen in de sessie zit (zonder code te typen). Start een wedstrijd; op het andere apparaat verschijnt **Meedoen**. Hebben jullie allebei een bord met camera's, koppel dan ieder zijn eigen camera en kies bij **Mijn camera telt voor:** je eigen naam. Dan telt elk bord alleen in de beurt van die speler, en zien jullie elkaars worpen live.

### Online spelen en uitnodigen
- Op de **startpagina** (rechts, op de telefoon onder de knoppen) en op **Spelen** staat **Online**: spelers met een profiel die de app nu open hebben. Een groen bolletje = vrij, oranje = speelt.
- Tik op **Uitnodigen**. Er wordt meteen een lobby voor jullie gemaakt. De ander krijgt onderin een melding met **Accepteren** of **Nu niet** (die vervalt na een minuut) en komt bij Accepteren vanzelf in de lobby, zonder code.
- In de lobby zie je wie er binnen is. Wie uitnodigde kiest het spel en kan nog meer spelers uitnodigen. Bij **Snel kiezen** staan alle spelers uit de lobby, zonder pincodevraag.
- Start de host een wedstrijd, dan doen de anderen vanzelf mee. Is de host weg? Tik op **Toch zelf kiezen**.
- Niet gestoord willen worden? Zet **Zichtbaar voor anderen** uit.
- Iemand zonder profiel of die de app niet open heeft? Gebruik in de lobby gewoon de knop **Uitnodigen** voor een link (WhatsApp e.d.).
- Een uitnodiging komt alleen binnen als de app open staat (geen pushmeldingen).

### Vriendensessies
Op het inlogscherm staat **Nieuwe sessie starten**. Vrienden krijgen dan een eigen link (`…/s/abc123`) met een eigen sessiecode, los van de competitie. In een sessie kies je **Toernooi**, **1 tegen 1**, het **Checkout-spel**, **Killer** of **Count-up**. Elke sessie heeft ook een eigen monitor- en meekijklink. Een sessie die 3 dagen niet gebruikt wordt, verdwijnt vanzelf. Maak je op hetzelfde apparaat een nieuwe sessie, dan wordt je vorige verwijderd (je krijgt eerst een melding). Op Spelen staat **Verder met je sessie**.

### Checkout-spel
Voor 1 of 2 spelers, in twee soorten:

**41–60 met 3 pijlen.** Alle 20 getallen van 41 tot en met 60 komen één keer langs, in willekeurige volgorde. Je hebt 3 pijlen per getal en de app toont de mogelijke routes. Uitgegooid = 1 punt, dus maximaal 20 punten. Bij 2 spelers gooien ze om de beurt op hetzelfde getal.

**61–141 met 6 pijlen.** Je krijgt 20 verschillende getallen tussen 61 en 141, elk spel andere. Per getal heb je 2 beurten van 3 pijlen; met 2 spelers gooi je om en om per 3. Gooi je jezelf kapot, dan is dat getal meteen voorbij. Ook hier maximaal 20 punten, met een eigen leaderboard. Statistieken per getal zijn er alleen voor 41–60.

Iedereen kan zonder code spelen via de link **`…/spel`**; in een sessie kies je het onder **Checkout-spel**. Het **leaderboard** is voor iedereen samen: het bewaart per naam de hoogste score, ook van spellen in vriendensessies. Kijkers zien het onder **Checkout-top**. Als beheerder kun je losse scores verwijderen (×) of het leaderboard wissen.

### Count-up
Voor 1 tot 8 spelers, in een vriendensessie (tabblad **Count-up**). Iedereen gooit om de beurt 3 pijlen, 8 beurten lang. Alle punten tellen op; het hoogste totaal wint. Staan er spelers gelijk bovenaan, dan gaan zij **bullen**: ieder één pijl, wie het dichtst bij de bull zit wint. De camera meet dat zelf; zonder camera wijs je de winnaar aan. Verkeerd ingevuld? **⌫** haalt de laatste pijl terug, ook uit een vorige beurt.

### Killer
Voor 2 tot 8 spelers, in een vriendensessie (tabblad **Killer**).
1. **Getal kiezen:** iedereen gooit om de beurt één pijl met de **andere hand**. Dat getal (1–20) is van hem. Mis, bull of een getal dat al bezet is: nog een keer.
2. Iedereen begint op 0 punten. **Enkel = 1, dubbel = 2, triple = 3.**
3. Gooi op je **eigen getal** tot je **5 punten** hebt: dan ben je **killer** (meer dan 5 kan niet).
4. Een killer gooit op het getal van een ander: die verliest punten. Raakt een killer zijn eigen getal, dan verliest hij zelf punten. Onder de 5 ben je geen killer meer en moet je eerst weer bijgooien.
5. Ga je door een treffer **onder de 0**, dan lig je eruit. Wie overblijft, wint.

3 pijlen per beurt. Op de knoppen staat bij elk getal van wie het is. Met **Beurt klaar** geef je de beurt eerder door, **⌫** zet een pijl terug. De camera telt ook mee: pijlen eruit halen = beurt klaar. Op de monitor zie je per speler het getal, de punten (5 bolletjes) en wie killer is.

### Solo en korte spellen
Onder **1 tegen 1** kies je ook **Solo**: alleen oefenen met een aantal legs (1, 3, 5 of 10). Je ziet je gemiddelde en het aantal pijlen. Bij elk spel kun je nu ook **101** en **201** kiezen.

### Bullen
Bij elke wedstrijd vraagt de app eerst wie het dichtst bij de bull gooide. Die speler begint de eerste leg; daarna wisselt het per leg.

### Chat voor kijkers
Op de meekijkpagina kunnen kijkers chatten met alleen een naam. Nieuwe berichten verschijnen ook even op de monitor. Je kunt als beheerder berichten verwijderen of de chat uitzetten. Elke ochtend om 6 uur begint de chat leeg.

**Tip:** zet de app op het beginscherm van je telefoon. Open de link, kies in het menu van je browser **Toevoegen aan beginscherm**, en hij opent voortaan als een gewone app.

---

## Spelersprofielen

- Op **Spelen** (en bij het checkout-spel) kan iedereen een profiel maken: naam + pincode van 4 cijfers. Geen e-mail nodig.
- Het apparaat onthoudt je daarna. Speel je op het apparaat van een ander, dan vraagt hij één keer je pincode.
- Gebruikt iemand een naam die bij een profiel hoort, dan moet eerst de pincode worden ingevuld. Wie geen profiel heeft, speelt gewoon als gast.
- Het checkout-leaderboard hangt aan het profiel: niemand kan een score onder jouw naam zetten.
- In **/beheer** onder "Spelersprofielen": naam wijzigen, pincode resetten (vergeten), twee profielen samenvoegen of een profiel verwijderen.
- Een competitiespeler met dezelfde naam als een profiel hoort automatisch bij dat profiel.

## Wedstrijd: solo, 1 tegen 1, met z'n drieën, 2 tegen 2

- In een sessie: **Wedstrijd** en kies met hoeveel jullie spelen.
- **Met z'n drieën**: ieder voor zich, om de beurt; wie als eerste uit is wint de leg.
- **2 tegen 2**: twee koppels, één score per koppel. Volgorde: koppel 1 speler 1, koppel 2 speler 1, koppel 1 speler 2, koppel 2 speler 2. Wie er gooit staat geel bij het koppel. Elke leg begint de andere speler van het koppel.

## Dubbels op maat

- De app telt per speler hoe vaak hij op elke dubbel gooit en raakt (competitie, enkele wedstrijden, toernooien en checkout-spel; alleen als er per pijl of met de camera wordt ingevuld).
- Bij Statistieken → speler staat onder **Dubbels** zijn raak-% per dubbel.
- Vanaf 20 pijlen op dubbels kiest de uitgooitip routes die op zijn beste dubbels eindigen (met evenveel pijlen). Een ★ achter de tip betekent: aangepast aan deze speler.

## Competitie downloaden

- In /beheer onder de stand: **Competitie downloaden (PDF)**. Je ziet een overzicht met stand, hoogtepunten, statistieken per speler en alle uitslagen per ronde. Tik op **Opslaan als PDF** en kies bij printer "Opslaan als PDF".
- **Nieuwe competitie** waarschuwt eerst dat de huidige competitie verdwijnt, met de knop **Eerst downloaden (PDF)**.

## Statistieken

- Via de startpagina (**Statistieken**) of Live kijken → tab **Statistieken**: kies eerst een onderdeel (**Competitie**, **1 tegen 1**, **Checkout-spel**, **Toernooien**), dan een speler, dan zie je de scores. Onderaan staat waar die speler nog meer in voorkomt.
- **Enkele wedstrijden**: elke afgelopen wedstrijd in een vriendensessie wordt bewaard (1 tegen 1, met z'n drieën, 2 tegen 2; solo niet). Gemiddelde, 180's en uitgooien per speler, winst/verlies per soort. Verwijderen kan in /beheer onder Enkele wedstrijden.

- **Live kijken → Spelers**: ranglijstjes van de competitie (hoogste gemiddelde, meeste 180's, hoogste uitgooi, beste leg, uitgooi-%, meeste 100+) en per speler alle cijfers: gemiddelde, eerste 9, 180/140+/100+, hoogste beurt en uitgooi, uitgooi-% op dubbels, beste leg, pijlen per leg, wedstrijden en legs, favoriete dubbel, vorm (laatste 5) en onderling.
- Alleen wedstrijden die met darts gescoord zijn tellen mee; een uitslag die alleen met − / + is ingevuld telt wel voor wedstrijden en legs.
- **Checkout-spel** (alleen met een profiel): gespeeld, beste en gemiddelde score, uitgooi-%, pijlen per uitgooi, laatste pijl, een kleurentabel per getal (41–60) en de laatste spellen. Na een spel staat er een link naar je statistieken.
- **Toernooien**: in een vriendensessie heeft een toernooi een tab **Statistieken** (ranglijstjes en een tabel per speler). Als het toernooi klaar is, wordt het bewaard in het archief, ook als de sessie verloopt. Je vindt het bij Live kijken → Spelers (lijst met toernooien, en per speler de tab Toernooien). Verwijderen kan in /beheer onder Toernooi-archief.
- Na elke wedstrijd staat er onder de winnaar een korte vergelijking van beide spelers.

## Spelen op het monitorscherm (aanraakscherm of laptop met muis)

- Start een wedstrijd of het checkout-spel en tik op **Monitor**. Het scherm gaat schermvullend.
- Tik of klik op het dartbord waar je pijl zit (invoer **Per pijl**). Onder het bord staan **Mis** en **⌫ Pijl terug**.
- Een pijl verbeteren: tik op het pijlvakje en daarna op het juiste vak.
- Bullen, **Nog een wedstrijd**, **Volgende wedstrijd** (competitie/toernooi), **Laatste beurt terug** en **Klaar** staan als grote knoppen op het scherm.
- **✎ Aanpassen** (rechtsboven) gaat terug naar het gewone scherm.
- Handig: laptop met HDMI aan de tv in de dartruimte, scores met de muis invullen.

## Goed om te weten

- **Reservekopie:** klik af en toe op **Exporteren** onderaan de app. Dan heb je een bestand met alle gegevens.
- **Code vergeten of wijzigen:** pas bij alwaysdata de omgevingsvariabele `ADMIN_PIN` aan en herstart de site.
- **Te vaak een verkeerde code:** na 5 foute pogingen wacht de app 5 minuten voordat je het opnieuw kunt proberen.
- **Bijwerken:** staat er een nieuwe versie op GitHub (tak `main`), tik dan in Beheer op **Website bijwerken**. Is `bord/bord.js` veranderd, dan halen de laptops bij het bord die vanzelf op zodra het koppelprogramma opnieuw start.

---

## Automatisch tellen met de camera's (Autodarts)

**Downloaden en starten** doe je op de pagina **Spelen**, onder **Camera's koppelen** (op de Windows-laptop bij het bord). Stuur anderen gewoon de link van de website; een zip rondsturen hoeft niet meer. Autodarts start je zelf.

In de map **bord** staat het doorgeefprogramma. Het draait op de laptop bij het bord, naast Autodarts, zoekt Autodarts zelf en toont een **koppelcode**. Tik op je telefoon (of tablet/computer) in de wedstrijd op **Camera** en typ die code één keer in; daarna tellen de pijlen vanzelf mee en kun je een verkeerde pijl gewoon verbeteren. Alles staat uitgelegd in `bord/LEESMIJ.md`.

## Schermen

De website past zich aan elk scherm aan: telefoon (staand en liggend), tablet, laptop, groot scherm en tv (ook 4K, dan wordt alles naar verhouding groter).
