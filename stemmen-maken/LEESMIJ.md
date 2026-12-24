# Stemmen en pijlgeluiden maken

Alleen nodig om geluiden te veranderen of een naam toe te voegen. De website gebruikt deze map niet; hij gebruikt het eindresultaat in `public/stem/`.

**Een naam erbij:** zet hem in de lijst `NL` in `namen.js` (alleen de voornaam; deze repository is openbaar). Klinkt hij verkeerd, zet hem dan met klankschrift in `EIGEN` in `rustig.py`.

Werk in een lege map buiten de repository:

1. `node <repo>/stemmen-maken/namen.js` maakt `namen.json`.
2. Zet `kokoro-v1.0.onnx` en `voices-v1.0.bin` (project kokoro-onnx, "model-files-v1.0") in `kok/`. Python 3.12 met `kokoro-onnx num2words soundfile`: `python rustig.py 0 1` maakt alle rustige zinnen en namen van omroeper 1 in `rustig/`. Op 4 rekenkernen tegelijk: `0 4` tot en met `3 4`.
3. Python 3.11 met `chatterbox-tts faster-whisper num2words librosa`: `python omzetten.py` zet diezelfde zinnen om naar de stem van omroeper 2, in `kalm2/`. Ongeveer een halfuur. Klinkt daar een score onduidelijk, dan maakt `python herstel.py 4 yr_115` die opnieuw.
4. Felle zinnen, alleen als die moeten veranderen (lang): `python fel.py 0 4 <voorbeeld.wav> felb 1` voor omroeper 1 (het voorbeeld is een paar zinnen van de Kokoro-stem bm_lewis achter elkaar) en `python fel.py 0 4 eigen feld 1` voor omroeper 2.
5. `python pijlen.py` maakt de pijlgeluiden in `pijl/` (eerst de opnames van freesound.org ophalen; de nummers staan in `BESLISSINGEN.md`).
6. `python inpakken.py <repo>/public/stem` schrijft alles weg (heeft ffmpeg met rubberband nodig). Verhoog daarna `OMR_V` in `04-stem-en-wedstrijd.js` (en `PIJL_V` in `00-geluid.js` bij andere pijlen) en draai `npm test`.

Bestaande geluiden slaan de scripts over. Zijn de mappen er niet meer, dan moeten alle stappen opnieuw: `inpakken.py` schrijft altijd de volledige bestanden.
Licenties: Kokoro-82M Apache 2.0, Chatterbox MIT, opnames CC0. Geen nagemaakte stem van een echte omroeper.
