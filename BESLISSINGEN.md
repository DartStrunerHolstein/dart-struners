# Beslissingen

Wat er besloten is en waarom. Nieuwste bovenaan.

## December 2026

### Online + uitnodigen (nog te bouwen)
- Een tabblad **Online** onder Spelen: spelers met een profiel die de app nu open hebben. Uitnodigen → de ander krijgt een melding met **Accepteren / Weigeren** → samen in een **lobby** (een vriendensessie) waar het spel gekozen wordt.
- **Onzichtbaar:** ja, met een schakelaar "Zichtbaar voor anderen" (standaard aan).
- **Groepen:** meerdere spelers in één lobby uitnodigen kan (met z'n drieën, 2 tegen 2, toernooi).
- **Wie kiest het spel:** alleen degene die uitnodigt. De anderen zien de keuze en gaan vanzelf mee.
- **Melding:** alleen als de app open staat; geen pushmeldingen (op iPhone wisselvallig en veel werk). Eventueel later.
- **De uitnodigingslink blijft**, voor iedereen zonder profiel of die de app niet open heeft (WhatsApp e.d.). Die komt in dezelfde lobby uit.
- Alleen spelers met een profiel zien de Online-lijst; uitnodigingen vervallen na 60 seconden en zijn beperkt in aantal (tegen lastigvallen).

### Werkwijze
- **Eerst een vangnet** (`npm test`), daarna pas verbouwen. Reden: de app is één groot bestand zonder controles; zonder vangnet is opsplitsen gokken.
- **Geen testsite.** Wat op `main` staat gaat met *Website bijwerken* live. Daarom extra lokaal testen.
- **Render is niet meer in gebruik:** `render.yaml` en het Render-deel van de handleiding zijn weg. De app draait bij alwaysdata.

### Camera-koppeling
- **Geen automatische reset van Autodarts.** Een reset terwijl de pijlen nog in het bord zitten liet Autodarts 20–50 s op oranje hangen. Autodarts ziet het uittrekken zelf. Resetten alleen met de knop in de app.
- **Teken van leven elke 4 s** (was 10 s); de app toont rood na 3 gemiste keren (ca. 12 s). Oude doorgeefprogramma's sturen geen `hb` mee en houden de oude grens van 35 s, zodat ze niet ten onrechte rood worden.
- **Minder pijlen dan net = nieuwe beurt**, ook als er al weer gegooid is (was: werd als verbetering van pijl 1 gezien).
- **Statusbalk** groen (telt mee) / oranje (Autodarts staat stil) / rood (geen verbinding met de laptop).
