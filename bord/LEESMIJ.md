# Doorgeefprogramma voor Autodarts

Dit programma draait op de computer bij het dartbord, naast Autodarts. Elke pijl die de camera's herkennen, stuurt het door naar De Dart Struners. Je telefoon, tablet of computer telt dan automatisch mee.

## Starten

1. Dubbelklik op **Start DartStrunersCamera.bat**. De eerste keer downloadt hij Node.js (eenmalig, ongeveer 30 MB).
   Zegt Windows *Windows heeft uw pc beschermd*? Klik op **Meer info** en dan **Toch uitvoeren**.
2. Er opent een **scherm** in de stijl van de app. Dat helpt je stap voor stap: website, Autodarts, camera's en telefoon. Is een stap klaar, dan wordt hij groen en gaat het vanzelf verder.
3. Bij **Start nu Autodarts** open je Autodarts. Vindt het programma de snelkoppeling van Autodarts, dan staat er een knop **Autodarts openen**.

Staat alles op groen, dan opent **Naar het spel** de website in je gewone browser. Het scherm mag je sluiten, de camera blijft dan tellen. Terughalen: start het programma nog een keer, dan opent alleen het scherm. Laat het kleine zwarte venster op de taakbalk open; sluit je dat, dan stopt het programma. Het scherm is alleen op deze laptop zelf te openen (`http://127.0.0.1:31801/`).

## Starten vanaf de website

De eerste keer vraagt het scherm of je het programma voortaan vanaf de website wilt starten. Kies **Ja, graag**. Daarna hoef je het niet meer zelf te openen:

- Staat het programma uit, dan staat op de website bij **Spelen**, onder **Camera's koppelen**, de knop **Start koppelprogramma** (alleen op een Windows-computer). In een spel zie je bij de camera ook een rode balk met de knop **Programma starten**.
- Tik erop **op de laptop bij het bord**. De browser vraagt één keer of je het programma wilt openen (soms heet het daar "Windows-opdrachtprocessor"). Vink "altijd toestaan" aan en kies **Openen**.
- Het zwarte venster start klein op de taakbalk; de koppelcode en meldingen staan op het scherm.
- Draait het al? Dan opent alleen het scherm: er draait nooit meer dan één.
- Later aan- of uitzetten: `"Start DartStrunersCamera.bat" --website-aan` of `"Start DartStrunersCamera.bat" --website-uit`.
- Map verplaatst of een nieuwe zip uitgepakt? Start daar één keer Start DartStrunersCamera.bat, dan klopt de knop weer.

Veilig: de knop kan alleen dit programma starten. Er gaat niets van de website mee naar het programma.

## Bijwerken gaat vanzelf

Bij elke start kijkt het programma of er op de website een nieuwere versie staat. Zo ja, dan haalt het die op, controleert het bestand en start opnieuw. De vorige versie blijft bewaard als `bord-vorige.js`. Loopt de nieuwe versie vast, dan zet Start DartStrunersCamera.bat de vorige terug. Geen internet? Dan start gewoon de versie die er al staat. Eén keer overslaan: `"Start DartStrunersCamera.bat" --geen-update`.

De eerste keer (of op een nieuwe laptop): open de website op de laptop, ga naar **Spelen** en kies onder **Camera's koppelen** voor **Downloaden**. Pak de zip uit en start Start DartStrunersCamera.bat. De koppelcode blijft hetzelfde.

## Koppelen (één keer)

Open op je telefoon (of tablet/computer) de wedstrijd of het checkout-spel en tik op **Camera**. Typ de koppelcode en tik op **Koppelen**. Het bolletje wordt groen. Je apparaat onthoudt de code, dus de volgende keer tik je alleen op **Camera**.

Werkt overal: in de competitie, in een vriendensessie en bij het checkout-spel voor iedereen.

## Spelen

- Gooi: elke pijl verschijnt vanzelf.
- Pijlen eruit halen = volgende beurt.
- Klopt een pijl niet? Tik op het vakje en kies de goede.
- **Bullen** tik je zelf aan.
- Camera uit = gewoon zelf invullen.
- Ziet de camera een pijl niet en vul je hem zelf in (bijv. **Mis**)? Haal de pijlen gewoon uit het bord: Autodarts ziet dat zelf en staat binnen een paar seconden weer klaar voor de volgende speler. De laptop reset Autodarts **niet** vanzelf (dat liet Autodarts soms lang op oranje hangen). Blijft hij toch hangen, tik dan in de app onder Camera op **Autodarts resetten**.
- Bovenin de wedstrijd zie je een gekleurde balk: **groen** = de camera telt mee, **oranje** = de laptop is verbonden maar Autodarts telt niet, **rood** = geen verbinding met de laptop (vul dan zelf in). Valt de laptop weg, dan wordt de balk binnen ongeveer 12 seconden rood.

## Andere locatie of nieuwe code

Start `"Start DartStrunersCamera.bat" --opnieuw`. Dan zoekt hij Autodarts opnieuw (op deze computer of in het netwerk) en krijg je een nieuwe koppelcode.

## Testen zonder camera's

Start in een opdrachtvenster: `"Start DartStrunersCamera.bat" --test`. Dan typ je zelf pijlen (bijv. `T20`, `D16`, `BULL`, `M` voor mis, `W` voor pijlen eruit).

## Gaat er iets mis?

In deze map komt het bestand **bord-log.txt** met wat Autodarts precies doorgaf. Stuur dat (of een foto van het venster) naar Patrick.
- De koppelcode blijft altijd hetzelfde, ook als je een nieuwe zip in een andere map uitpakt (het programma onthoudt de koppeling ook in je gebruikersmap). Alleen met `"Start DartStrunersCamera.bat" --opnieuw` krijg je een nieuwe code.
- Valt de website even weg (bijvoorbeeld bij Website bijwerken), dan blijft het programma het gewoon opnieuw proberen. Wat er gebeurt, staat ook in `bord-verbinding.txt`.
- Start het programma maar één keer. Start je het per ongeluk nog een keer, dan opent alleen het scherm van het programma dat al draait. Draait er toch een oud venster met dezelfde code (bijv. een oudere versie), dan telt alleen het nieuwste en zie je in de app een melding om het oude te sluiten.
- Staat de **monitor-weergave** open, dan laat die je **echte bord** zien, met je eigen pijlen erin. Het beeld komt van Autodarts en wordt na elke pijl en na het uithalen ververst. Ligt het niet precies goed? Kies op het scherm van de laptop **Bord bijstellen**. Geeft jouw versie van Autodarts dit beeld niet, of gooit de computer of een tegenstander op afstand, dan tekent de monitor het bord zelf. Zonder monitor-weergave worden er geen beelden verstuurd.
- Het programma grijpt nooit zelf in bij Autodarts: het kalibreert alleen als je op het scherm op **Camera's kalibreren** drukt (niet met pijlen in het bord), en reset alleen als je op het scherm of in de app op **Resetten** drukt. Meldt Autodarts zelf dat een camera niet gekalibreerd is, of blijft Autodarts lang op oranje staan, dan zie je alleen een melding in de app.
