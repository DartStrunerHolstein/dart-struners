# Beslissingen

Wat er besloten is en waarom. Nieuwste bovenaan.

## December 2026

### Carrière
- **Eigen darter, van Q-School naar de top** (wens van Patrick), in stappen gebouwd: 1. speler + Q-School (**klaar**); 2. dartwereld, spelersdatabase, Players Championships, prijzengeld en eerste rankings (**klaar**); 3a. European, Challenge en Development Tour (**klaar**); 3b. zes majors, met sets (**klaar**); 4. WK, Premier League, World Series, WDF en opens (**klaar**, 's nachts gebouwd op verzoek van Patrick: de keuzes hieronder bij stap 4 zijn van Claude en mogen nog anders); 5. historie, prijzenkast, uitgebreide statistieken. Een tabblad komt er pas bij als het werkt.
- **Je speelt alleen, 3 saves per account** (Patrick): een carrière hoort bij het spelersprofiel en is op elk apparaat te openen. Elke save heeft een eigen sessie. Carrièrewedstrijden staan niet bij Live kijken.
- **De computer gooit voor de tegenstander** (Patrick). Hij mikt echt op het bord met een spreiding die bij zijn gemiddelde hoort (tabel `CARRSP`, nagemeten in `tests/carriere.js`).
- **Niveau** (Patrick): meten met 4 keer 501, zelf kiezen, of realistisch. Aanpassen kan daarna alleen door opnieuw te meten bij Training. Sterkere spelers gooien beter, maar in kleine stappen (`gemVan`, k = 0,6; realistisch k = 1).
- **Lengte** kiezen bij de start (Patrick): echt of verkort. In jouw toernooi speelt iedereen de lengte die jij koos (vraag van Patrick: 5–0 bij best of 5 klopte niet, en het verschil in legs telde oneerlijk). Toernooien die je overslaat zijn altijd echte lengte.
- **De tijd gaat vooruit als jij verder gaat** (Patrick), niet met de echte kalender.
- **Koppeling:** Autodarts geeft alleen pijlen door; de app telt. Een carrièrewedstrijd wordt door de server klaargezet in een eigen sessie met een kenmerk (`S.carr.mid`). Alleen dat kenmerk met het juiste formaat telt, en maar één keer. Oefenwedstrijden tellen dus nooit vanzelf mee. Met de hand invoeren, een gespeelde 1 tegen 1 koppelen en de laatste uitslag verbeteren kan wel. Oudere uitslagen niet: daarna is er al doorgespeeld.
- Carrièrewedstrijden komen **niet** in de gewone statistieken (daar staan alleen echte spelers).
- **Q-School** naar 2026: First Stage 3 dagen (best of 9, laatste 16 door, rest via punten), Final Stage 4 dagen (best of 11, 128 spelers, laatste twee een kaart), daarna 5 (UK) of 8 (Europa) kaarten via de lijst. Vereenvoudigd: altijd 384 deelnemers en 32 direct geplaatst; land bepaalt de school.
- **Pro Tour (stap 2):** 128 Tour Card-houders (de echte van 2026, `carriere-tour.js`), Players Championships (best of 11, halve finale 13, finale 15) en de Finals voor de top 64. Prijzengeld naar 2026.
- **Seizoen kiezen per save** (Patrick): volledig (34) of kort (12, prijzengeld per toernooi omgerekend). Overslaan mag, behalve de Finals als je geplaatst bent.
- **Geen Tour Card = zelf kiezen** (Patrick, stap 3a): de Challenge Tour spelen, of het jaar overslaan.
- **Kalender zoals in FM en FIFA** (Patrick): maandkalender met datums (schema van 2026, elk jaar dezelfde weekdag). *Verder* laat de dagen doorlopen tot het eerstvolgende toernooi waar je aan mee mag doen. Inschrijven doe je zelf, per toernooi of in één keer voor een soort. Vergeten kan niet: op de dag zelf vraagt hij *Alsnog meedoen* of *Overslaan*. Toernooien waar je niet aan mee mag, worden pas gespeeld als de tijd verder gaat (`c.vd` = de dag, `c.in` = inschrijvingen). Inschrijvingen gelden per seizoen.
- **Je speelt als wie je bent ingelogd** (Patrick): geen spelerkeuze meer in Carrière. Wisselen = uitloggen op de startpagina en inloggen als de ander. Per apparaat is er één hoofdspeler (`dartstruners-ik`), ook voor Online; wie erbij inlogt voor een potje samen verandert dat niet.
- **Toernooischema** (feedback van de eerste spelers): het hele schema met uitslagen bij Toernooi, ook op Q-School, en op je wedstrijdkaart tegen wie je hierna speelt. De andere wedstrijden van een ronde worden daarom gespeeld zodra jouw wedstrijd klaarstaat. Alleen het laatste toernooi blijft bewaard (`c.schema`).
- **Stap 3 in twee delen** (Patrick): 3a de andere tours, 3b de majors (lengte volgt de keuze Echt of Verkort).
- **European Tour:** 48 spelers: top 16 Order of Merit (vrije eerste ronde), 16 via de ProTour, 10 via kwalificatie en 6 'uit de regio' (vereenvoudigd: sterke spelers zonder kaart). Geplaatst en meteen verloren = wel geld, geen ranglijst.
- **Challenge Tour** zonder kaart, **Development Tour** alleen van 16 tot en met 24 jaar (Patrick) en buiten de top 64. Van elk krijgen de beste twee zonder kaart een Tour Card voor twee jaar; de top 16 begint in de Final Stage. Toernooien waar je niet aan mee mag doen, worden vanzelf gespeeld.
- Een seizoen dat al liep vóór stap 3a wordt met de oude kalender uitgespeeld (`kv`).
- **Zes majors (stap 3b):** World Masters, UK Open, World Matchplay, World Grand Prix, European Championship en Grand Slam. Velden, formaten, data en prijzengeld van 2026 (Wikipedia); de verkorte lengtes zijn onze eigen keuze. Inschrijven hoeft niet: ben je geplaatst, dan mag je meedoen of overslaan. Niet geplaatst = de major wordt vanzelf gespeeld.
- **World Grand Prix zonder dubbel in** (Patrick): wel sets, maar elke leg begint gewoon.
- **Majors vanaf je volgende seizoen** (Patrick): een seizoen dat al liep (`kv` 3) wordt zonder uitgespeeld. De World Masters komt pas in het tweede seizoen van een carrière, want die plaatst op de ranglijst van het jaar ervoor.
- **Sets en twee legs verschil:** `S.single.sets` (legs per set) en `S.single.tm`, alleen in de carrière. `bo` en de uitslag tellen dan sets. De setstand volgt uit de beurten (`setStand`), zodat terugdraaien vanzelf klopt. Twee legs verschil: na 3 extra legs beslist één leg.
- Vereenvoudigd bij de majors: World Masters met een voorronde van 64 in plaats van groepen; UK Open met 160 spelers (128 profs en 32 zonder kaart), zonder Tour Card kun je zelf niet meedoen; Grand Slam: 38 op uitslagen van het afgelopen jaar en 10 via kwalificatie, gelijk in de groep = saldo, dan legs voor, dan plaatsing.
- **Tempo van de computer** (Patrick, december 2026): ongeveer 3 seconden na jouw beurt en ruim 1 seconde per pijl, elke keer net anders (`carrWacht`; was 1,5 en 0,85).
- **Majors tellen pas mee als je ze zelf kunt spelen** (Patrick, stap 3/4). Bedragen op de Order of Merit zijn daardoor lager dan in het echt.
- **Stap 4 vanaf je volgende seizoen**, net als de majors: een seizoen dat al liep (`kv` 4) wordt zonder uitgespeeld. Regels in `carriere-groot.js`, gegevens van 2026 (Wikipedia) in `carriere-tour.js`.
- **WK na de Finals**, tot in januari. Daarna pas wordt bepaald wie zijn Tour Card houdt. 128 spelers: 40 Order of Merit (top 32 geplaatst), 40 ProTour, 4 via kwalificatie voor profs, de beste twee van de Challenge en de Development Tour (ook zonder kaart), de rest uit andere landen. Sets van best of 5; in de laatste set twee legs verschil, bij 5–5 beslist één leg (`S.single.bs`). Vereenvoudigd: geen losse landenkwalificaties.
- **Premier League:** 8 spelers, gekozen aan het begin van het seizoen: top 4 van de Order of Merit en vier wildcards (eerst wie het afgelopen jaar een major won, dan de volgende op de ranglijst). 16 avonden (kort: 8) met 5, 3 en 2 punten; daarna de Finals voor de top 4. Een avond overslaan mag, je tegenstander heeft dan vrij. Gelijke punten: gewonnen avonden, dan volgorde van uitnodigen (eigen keuze).
- **World Series:** top 8 van de wereld tegen 8 spelers uit de regio, 6 toernooien (kort: 3) en de Finals (24 via punten, 4 Order of Merit, 4 kwalificatie). De lengte per ronde staat niet in de bron en is deels geschat.
- **WDF alleen zonder Tour Card.** 10 opens (kort: 4), 64 spelers, echte WDF-punten; prijzengeld per ronde en lengte zijn geschat. Top 44 van de ranglijst naar het WDF-WK, 4 via kwalificatie. Anders dan bij de PDC stopt de tijd alleen voor de WDF als je bent ingeschreven; Centraal toont wel een tip.
- Premier League, World Series en WDF tellen **niet** voor de Order of Merit.
- Uitslagen krijgen sinds stap 4 de dag van het jaar mee (`d`), zodat toernooien ook met een nieuwe kalender precies één of twee jaar meetellen.
- **Ranglijsten:** Order of Merit 2 jaar, ProTour 1 jaar, seizoenslijst per jaar. Geld telt vanaf het jaar waarin je je kaart kreeg. Een kaart geldt twee jaar; daarna houdt alleen de top 64 hem. Kaart kwijt = volgend jaar meteen in de Final Stage.
- **Spelers stoppen en er komt nieuw talent bij** (Patrick): na elk seizoen, met een kans die vanaf 38 jaar oploopt (`stopKans`; geen kaart = eerder, top 32 = later). Voor elke gestopte prof komt een verzonnen talent van 17 tot 21 jaar op Q-School, dat tot zijn 27e naar zijn eigen top groeit. Vanaf 42 leveren spelers langzaam in. Geboortejaren uit Wikidata; onbekende worden geschat en niet getoond. Je eigen darter hoeft nooit te stoppen.
- Vereenvoudigd: de andere Q-School en de laatste kaarten (Challenge/Development Tour) worden kort uitgerekend; de kalender volgt het schema van 2026, onbekende plaatsen blijven leeg; toernooien waar jij niet aan meedoet altijd op echte lengte.
- Saves van versie 1 worden bij het starten van de server bijgewerkt (`migreer`); het oude bestand blijft staan als `carriere.json.v1`.
- Echte namen mogen, **geen PDC-logo's** (openbare site). Hun sterkte is onze eigen inschatting.
- **Foto's van een paar toppers als aankleding** (Patrick, december 2026; was: geen foto's). Niet bij iedereen en niet overal. Alleen foto's met een vrije licentie en met bronvermelding: nu 13 van één fotograaf via Wikimedia Commons (CC BY-SA 4.0), bijgesneden zodat er geen goklogo's op staan. Heeft een speler geen foto, dan een dartbord, nooit het gezicht van een ander. Vraagt een speler of de fotograaf om weghalen: bestand in `public/fotos/` en regel in `FOTO` weg.
- **Beginscherm met tegels zoals in FIFA** (Patrick, december 2026): *Centraal*, in een donkere arena in het eigen roze. Het menu ging van 9 naar 6; Wedstrijden, Prijzengeld en Statistieken zitten onder *Mijn darter*. Daarna kregen ook de andere schermen dezelfde tegels (Patrick). In de spelerslijst staat een klein fotootje of de voorletters.
- **Tabblad Training** (Patrick, december 2026): checkout-spel 41–60 en 61–141 en je niveau opnieuw meten; later meer trainingsspellen. Trainen levert **geen voordeel** op in de carrière. Hele rondes worden per save bewaard (`train`, laatste 30 per soort) en tellen ook voor het gewone leaderboard. Checkout vanuit Training is `/spel?training=<save>`.
- **Niveau opnieuw meten** (was: staat vast voor de hele carrière): zo vaak je wilt, maar **alleen tussen toernooien of speeldagen**. Eerst zie je oud en nieuw, dan kies je overnemen of houden. Overnemen vanuit Realistisch betekent overstappen naar tegenstanders rond je eigen niveau.
- Best of 9 en 11 zijn nu ook in een gewone wedstrijd te kiezen, zodat die te koppelen is.

### Omroeper
- **Twee ingebouwde AI-omroepers, elke wedstrijd willekeurig één** (Patrick, december 2026; eerst waren het er drie). Hij koos op gehoor de twee die het natuurlijkst klinken. Ook in Killer, Count-up en het checkout-spel. De keuze volgt uit het kenmerk van de wedstrijd (`omrNr`), zodat telefoon en monitor dezelfde stem hebben.
- **Omroepen zoals op tv** (Patrick): totaal van de beurt, "No score" bij bust, "You require 40" als het uit kan, wie de leg opent en "Game shot". Losse pijlen niet.
- **Elk geluid is ook los op te halen** (`/stem/omroeper-N/<geluid>.mp3`). Zolang het hele bestand (5 MB) nog binnenkomt, gebruikt de app die. Daarvoor viel hij bij een trage verbinding terug op de stem van het toestel, die op een telefoon vaak stil blijft: Patrick hoorde zijn score pas halverwege de leg.
- **Met namen** (Patrick, december 2026; eerst was het zonder): "Patrick, you require 40" en "Game shot, and the second leg, Patrick! Third leg, Frank to throw first. Game on!". Zelfde stem als de rest. Alle profs en gasten uit de carrière voluit, plus een lange algemene lijst voornamen; daardoor staat nergens wie er bij ons speelt. Naam niet in de lijst? Dan dezelfde zin zonder naam. Bestanden `public/stem/namen-N`, de app haalt alleen de namen van de wedstrijd op.
- **Feller vanaf 100, het felst bij 180 en de matchwinst** (Patrick). Onder de 60 rustig, 60–99 iets levendiger. De felle zinnen zijn gemaakt met Chatterbox (MIT) en elke zin is gecontroleerd met spraakherkenning. **Geen kunstmatige toonhoogte of melodie erop:** dat klonk als een robot (Patrick). Alleen de felle zinnen zijn iets langer aangehouden. Betaalde stemmen (Runway) zijn bekeken en niet gekozen. Zo opnieuw te maken: `stemmen-maken/LEESMIJ.md`.
- **Eén doorlopende geluidsmotor** (`00-geluid.js`), in plaats van een los audio-element per zin. Dat viel op telefoons tussen twee zinnen in slaap (het begin van de score viel weg) en speelde al terwijl het geluid nog binnenkwam (hakkelen bij traag internet). Nu speelt een geluid pas als het er helemaal is, en blijft de uitgang wakker zolang er een spel open is.
- **Een score die klinkt wordt altijd afgemaakt.** Alleen wat nog moest beginnen vervalt als er een nieuwe score is. De computer wacht aan het begin van een leg tot de omroeper klaar is.
- **Pijlgeluid alleen als de computer gooit** (Patrick): zes inslagen, vier tegen het ijzerdraad (als de pijl binnen zo'n 2 mm van een draad zit) en twee naast het bord. De inslagen komen uit echte opnames zonder auteursrecht (CC0, freesound.org nummers 62455 en 540132). De tik van het draad is ook echt opgenomen metaal (CC0, nummers 698136, 738634, 139652, 259553 en 450874), zacht gemengd: een nagemaakte tik klonk nep (Patrick).
- **Vooraf gemaakt, niet live:** gratis, werkt op elk toestel en zonder dienst van buiten. Omroeper 1 is Kokoro-82M (Apache 2.0), stem bm_lewis; omroeper 2 is de standaardstem van Chatterbox (MIT). Geen nagemaakte stem van een bekende omroeper: daar is toestemming voor nodig.
- Per stem één bestand met inhoudsopgave in `public/stem/`, opgehaald zodra er een spel open is en daarna bewaard door de browser. Nieuwe geluiden? Verhoog `OMR_V` in `04-stem-en-wedstrijd.js`. Zolang het bestand er nog niet is, praat de stem van het toestel.
- **Engels is standaard**, Nederlands (stem van het toestel) blijft een keuze bij Stem. Oude sessies bewaarden altijd `nl`, ook zonder keuze; die krijgen nu ook de omroeper.

### Nieuwe stijl: tegels op alle schermen (december 2026)
- **De hele website in de stijl van Carrière** (Patrick, gekozen uit drie voorbeelden: A, Tegels). De app is daardoor altijd donker en volgt licht/donker van het toestel niet meer. De PDF van de competitie blijft wit.
- **Eén vast menu op elke pagina:** Start, Spelen, Carrière, Live, Statistieken, Competitie. Carrière en een lopend toernooi hebben hun eigen menu op die plek, met links terug. Bij één wedstrijd volgen, op de monitor en in het scorescherm staat er geen menu.
- **Startpagina:** Spelen blijft het grootst (met de bal en de pijl), daarnaast Carrière, wat er nu live is, Online, de competitiestand en je laatste wedstrijden. Alles komt uit gegevens die al openbaar waren.
- **Spel kiezen op Spelen:** de vijf spellen zijn tegels; een tik maakt een sessie waarin dat spel al klaarstaat. De knop "Nieuwe sessie" is daardoor weg.
- **Bouwplan daarna** (akkoord Patrick), elke stap los te testen: (2) account met *Meet mijn niveau* en los spelen tegen de computer (op jouw niveau, aan te passen; bestaande carrières: per carrière vragen of het nieuwe niveau overgenomen wordt); (3) kopje **Toernooien**: WK, Premier League en de zes majors los te spelen; (4) eigen toernooi met vrienden, de computer vult lege plekken. Toernooien komt pas in het menu als het werkt.

### Startpagina (eerder)
- **Spelen staat centraal** als grote spelknop (wens van Patrick, met een spelmenu als voorbeeld); Live kijken, Statistieken en Monitor klein eronder. In de eigen roze stijl gehouden.
- **Knoppen** (Patrick, december 2026): belangrijke knoppen roze met een dikke donkere onderrand (`.btn.pri`), de knop die een spel start extra groot (`.btn.big`), al het andere wit en rustig. Per scherm zo min mogelijk roze knoppen, anders valt niets meer op. Kleuren staan als `--knop`, `--rand` en `--dik` bovenaan `stijl.css`.
- **Logo en kop:** groot logo alleen op de startpagina, elders een smalle balk; geen uitlegtekst en geen sterretjes meer. De pijl vliegt erin bij het openen en als je op het logo tikt. Wie op het apparaat 'minder beweging' heeft aanstaan, ziet geen animatie.
- **Geen losse knop Checkout-spel meer op Spelen** (Patrick): het is één van de spellen binnen een sessie. De pagina `/spel` blijft bestaan voor wie de link heeft.

### Count-up (spelvorm)
- Gekozen door Patrick: om de beurt 3 pijlen, **8 beurten**, hoogste totaal wint; bij gelijk bovenaan **bullen** (alleen de spelers die gelijk staan). Alleen in vriendensessies. Geen ranglijst of statistieken (kan later).
- 1 tot 8 spelers, net als bij Killer (maximaal 8).
- Alles staat in `public/app/21-countup.js`, getest in `tests/countup.js`. Alle pijlen staan in één lijst en de stand wordt daaruit berekend; daardoor kan elke pijl terug. Het opstartbestand heet nu `22-opstarten.js`.

### Checkout-spel 61–141 met 6 pijlen
- Gekozen door Patrick: 20 verschillende getallen uit 61–141 (willekeurig, elk spel andere), 6 pijlen per getal; met 2 spelers **om en om per 3**; **bust = getal meteen voorbij**, ook in de eerste beurt.
- **Eigen leaderboard**, los van 41–60: de scores zijn niet te vergelijken. In `spel.json` staat het als `list6` naast het bestaande `list`.
- Geen statistieken per getal: elk getal komt te weinig langs om er iets aan te hebben. Getest in `tests/checkout.js`.

### Killer (spelvorm)
- Spelregels zo gekozen door Patrick: eigen getal gooien met de **andere hand** (bezet, mis of bull = opnieuw); enkel 1, dubbel 2, triple 3; op je eigen getal tot **5 punten** = killer (5 is het maximum); een killer haalt punten af bij anderen; een killer die zijn eigen getal raakt verliest zelf punten (de waarde van de pijl: 1, 2 of 3); onder de 5 geen killer meer, terug naar 5 gooien; **onder de 0** = eruit; de laatste die overblijft wint.
- Alleen in vriendensessies (niet in de competitie van de hoofdsite), 2 tot 8 spelers. Geen statistieken of ranglijst voor Killer (kan later).
- Alles van Killer staat in `public/app/20-killer.js`; de spelregels zitten in één functie (`klRegel`) die los getest wordt in `tests/killer.js`. Het opstartbestand heet daarom nu `21-opstarten.js` (het moet als laatste).
- Op de monitor eigen meldingen **KILLER** (geel) en **ERUIT**; de winnaar krijgt **GAME SHOT**.

### Online + uitnodigen
- Een tabblad **Online** onder Spelen: spelers met een profiel die de app nu open hebben. Uitnodigen → de ander krijgt een melding met **Accepteren / Weigeren** → samen in een **lobby** (een vriendensessie) waar het spel gekozen wordt.
- **Onzichtbaar:** ja, met een schakelaar "Zichtbaar voor anderen" (standaard aan).
- **Groepen:** meerdere spelers in één lobby uitnodigen kan (met z'n drieën, 2 tegen 2, toernooi).
- **Wie kiest het spel:** alleen degene die uitnodigt. De anderen zien de keuze en gaan vanzelf mee.
- **Melding:** alleen als de app open staat; geen pushmeldingen (op iPhone wisselvallig en veel werk). Eventueel later.
- **De uitnodigingslink blijft**, voor iedereen zonder profiel of die de app niet open heeft (WhatsApp e.d.). Die komt in dezelfde lobby uit.
- Alleen spelers met een profiel zien de Online-lijst; uitnodigingen vervallen na 60 seconden en zijn beperkt in aantal (tegen lastigvallen).
- **Gebouwd (december 2026):** server in `online.js`, app in `public/js/online.js`. Online-lijst en uitnodigingen staan alleen in het geheugen (na een herstart even leeg); de host wordt bij de sessie bewaard (`host` in `sessies.json`).
- **Lobby = vriendensessie.** Uitnodigen vanuit Spelen maakt een nieuwe sessie; de genodigde krijgt de sessiecode pas na *Accepteren*. Wie zonder profiel via de link binnenkomt, ziet de lobby ook en wacht net als de anderen.
- **Alleen de host nodigt uit vanuit de lobby** (de server controleert dat). Anderen kunnen wel de link delen.
- **Niet-hosts** zien "<host> kiest het spel" en doen vanzelf mee zodra de host een wedstrijd start (één keer per wedstrijd). Met "Toch zelf kiezen" kan iemand het overnemen, bijvoorbeeld als de host weg is. Dit wordt alleen in de app geregeld, niet op de server: het zijn vrienden onder elkaar.
- **Geen pincodevraag voor lobbyleden.** Normaal vraagt de app de pincode als je een profielnaam gebruikt die niet op jouw apparaat staat. Voor spelers die in de lobby zitten (host + wie accepteerde) niet: zij hebben zelf ja gezegd.
- De Online-lijst staat op de pagina Spelen, onder het profiel, en rechts op de startpagina (op de telefoon onder de knoppen). Dat laatste vroeg Patrick: op Spelen viel hij niet op.

### Werkwijze
- **App opgesplitst door samenvoegen op de server** (december 2026): de code staat in `public/app/`, de server plakt het bij het opvragen weer aan elkaar tot precies de oude pagina. Gekozen boven losse scriptbestanden in de browser: dan zou alles anders gaan samenwerken (variabelen delen, laadvolgorde, zonder verbinding openen via de service worker) en is het risico op stille fouten groter. Bewijs bij het opsplitsen: de samengestelde pagina was letter voor letter gelijk aan de oude.
- **Eerst een vangnet** (`npm test`), daarna pas verbouwen. Reden: de app is één groot bestand zonder controles; zonder vangnet is opsplitsen gokken.
- **Geen testsite.** Wat op `main` staat gaat met *Website bijwerken* live. Daarom extra lokaal testen.
- **Render is niet meer in gebruik:** `render.yaml` en het Render-deel van de handleiding zijn weg. De app draait bij alwaysdata.

### Speelscherm
- **Gemiddelde naast Laatste** (vraag van een speler, december 2026): *Laatste* blijft staan, want daarmee tel je na en herstel je een fout. *Gem.* is per 3 pijlen over de hele wedstrijd, dezelfde som als bij Statistieken. Met z'n drieën op de telefoon is het te smal voor drie getallen; daar valt *Pijlen* weg.

### Camera-koppeling
- **Startbestand heet `Start DartStrunersCamera.bat`** (was `START-BORD.bat`; naam gekozen door Patrick). `bord.js` herkent ook de oude naam, zodat bestaande laptops blijven werken. Uitleg op Spelen in drie stappen: downloaden, starten, "Goed bezig!".
- **Koppelprogramma downloaden en vanzelf bijwerken** (december 2026): blok "Camera's koppelen" op Spelen met Start en Downloaden; het programma vergelijkt bij het starten zijn vingerafdruk met die van de website en haalt zo nodig de nieuwe `bord.js` op. Reden: Patrick stuurde elke nieuwe versie met de hand rond. Patrick koos voor vanzelf (niet eerst vragen); Autodarts zelf start hij met de hand. Alleen via https van de eigen website, met controle vooraf en terugval op de vorige versie. Gevolg: **wie op de website kan inbreken, kan code op die laptops zetten**, en een fout in `bord.js` op `main` gaat naar iedereen. `Start DartStrunersCamera.bat` wordt niet vanzelf bijgewerkt.
- **Programma starten vanaf de website** (december 2026): eigen link `dartstruners-bord://`, één keer aangemeld bij Windows voor de eigen gebruiker (geen beheerdersrechten). Knop in de rode camerabalk en bij het koppelen, alleen op Windows; start klein op de taakbalk. Uit de link gaat niets mee naar het programma, zodat een website er niets anders mee kan. Gekozen boven 'website praat zelf met Autodarts' (werkt niet vanaf een telefoon, browsers blokkeren het) en 'via het Autodarts-account' (niet officieel).
- **Eigen scherm met stappenplan op de laptop** (december 2026): in plaats van het zwarte venster een scherm in onze stijl (website, Autodarts, camera's, telefoon), daarna status, laatste pijlen en de knoppen Naar het spel, Resetten en Kalibreren. Losse camerabeelden alleen bij het klaarzetten. Autodarts blijft de pijlen herkennen; eigen herkenning is afgeraden (veel werk, onzeker). Het scherm zit in `bord.js`, zodat het vanzelf op alle laptops komt, en is alleen op die laptop te openen (127.0.0.1:31801). De knop **Kalibreren** is terug, maar alleen met de hand, na een vraag en met een leeg bord. `Start DartStrunersCamera.bat` is bewust niet veranderd: het zwarte venster helemaal verbergen en vanzelf starten met Windows komt later in één keer, dan hoeft iedereen maar één keer opnieuw te downloaden.
- **Getekend bord op de monitor, geen camerabeeld** (Patrick, december 2026): het beeld van het eigen bord (zoals bij Autodarts) is gebouwd en bekeken, maar Patrick koos voor een getekend bord dat er echter uitziet (sisal, staaldraad, metalen cijfers) met onze roze pijlen. De losse camerafoto's onder het bord zijn weg: die voegden niets toe. Er gaan dus geen beelden meer naar de website.
- **Hierna gepland:** bord vast aan je naam koppelen met *Mijn camera's* bij Instellingen; daarna een slimme reset (ongeveer 10 s op oranje én 0 pijlen geteld), eerst alleen bij Patrick.
- **Geen automatische reset van Autodarts.** Een reset terwijl de pijlen nog in het bord zitten liet Autodarts 20–50 s op oranje hangen. Autodarts ziet het uittrekken zelf. Resetten alleen met de knop in de app.
- **Teken van leven elke 4 s** (was 10 s); de app toont rood na 3 gemiste keren (ca. 12 s). Oude doorgeefprogramma's sturen geen `hb` mee en houden de oude grens van 35 s, zodat ze niet ten onrechte rood worden.
- **Minder pijlen dan net = nieuwe beurt**, ook als er al weer gegooid is (was: werd als verbetering van pijl 1 gezien).
- **Statusbalk** groen (telt mee) / oranje (Autodarts staat stil) / rood (geen verbinding met de laptop).
