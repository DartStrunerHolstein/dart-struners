// Controle 6: de spelregels van Killer (public/app/20-killer.js).
// Regels zoals afgesproken (december 2026): eigen getal gooien met de andere hand; enkel 1, dubbel 2, triple 3;
// eigen getal tot 5 = killer; killer haalt punten af bij anderen; killer op eigen getal verliest punten;
// onder de 0 = eruit; laatste die overblijft wint.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check } = require('./hulp');

module.exports = async function () {
  console.log('\nKiller: spelregels');
  const code = fs.readFileSync(path.join(ROOT, 'public/app/20-killer.js'), 'utf8');
  // Het bestand los inladen, met een nep-'document' (alleen de spelregels worden getest, geen scherm)
  const leeg = () => {};
  const ctx = { S: {}, document: { addEventListener() {} }, window: { scrollTo: leeg }, msg: '',
    save: leeg, render: leeg, renderOv: leeg, say: leeg, ev: leeg, caller: () => false, gate: (n, f) => f(n) };
  vm.createContext(ctx);
  vm.runInContext(code + '\n;this.klRegel=klRegel;this.KL_MAX=KL_MAX;this.KL=KL;this.klCam=klCam;this.klStart=klStart;this.klUndo=klUndo;', ctx);
  const { klRegel } = ctx;
  const naam = i => ['Anna', 'Bram', 'Cas'][i];
  const nieuw = n => ({ names: ['Anna', 'Bram', 'Cas'].slice(0, n), on: true, done: false, fase: 'getal', cur: 0,
    nums: [], pts: Array(n).fill(0), uit: Array(n).fill(false), darts: [], hist: [], log: [] });

  // 1. getallen verdelen
  let k = nieuw(3);
  klRegel(k, 0, 0, naam);
  check('getal kiezen: mis telt niet, zelfde speler gooit opnieuw', k.cur === 0 && !k.nums[0]);
  klRegel(k, 25, 2, naam);
  check('getal kiezen: bull telt niet', k.cur === 0 && !k.nums[0]);
  klRegel(k, 20, 1, naam);
  check('getal kiezen: Anna krijgt 20, dan is Bram', k.nums[0] === 20 && k.cur === 1);
  klRegel(k, 20, 3, naam);
  check('getal kiezen: bezet getal telt niet', k.nums[1] === undefined && k.cur === 1);
  klRegel(k, 5, 2, naam);
  klRegel(k, 1, 1, naam);
  check('getal kiezen: alle getallen verdeeld, spel begint bij Anna', k.fase === 'spel' && k.cur === 0 && k.nums.join() === '20,5,1');

  // 2. punten erbij tot killer
  klRegel(k, 20, 3, naam);
  check('triple op eigen getal geeft 3 punten', k.pts[0] === 3);
  klRegel(k, 5, 3, naam);
  check('niet-killer op getal van een ander: niets gebeurt', k.pts[1] === 0 && k.pts[0] === 3);
  klRegel(k, 20, 3, naam);
  check('maximaal 5 punten: Anna is killer', k.pts[0] === 5);
  check('na 3 pijlen is Bram aan de beurt', k.cur === 1 && k.darts.length === 0);
  klRegel(k, 0, 0, naam); klRegel(k, 0, 0, naam); klRegel(k, 0, 0, naam);
  klRegel(k, 0, 0, naam); klRegel(k, 0, 0, naam); klRegel(k, 0, 0, naam);
  check('beurt gaat rond: Anna weer', k.cur === 0);

  // 3. killer haalt af
  klRegel(k, 5, 2, naam); // Bram 0 → -2: eruit
  check('killer gooit Bram onder 0: Bram ligt eruit', k.uit[1] === true);
  klRegel(k, 20, 1, naam);
  check('killer op eigen getal verliest punten en is geen killer meer', k.pts[0] === 4);
  klRegel(k, 1, 3, naam);
  check('geen killer meer: getal van Cas doet niets', k.pts[2] === 0 && !k.uit[2]);
  check('beurt slaat wie eruit ligt over: Cas', k.cur === 2);

  // 4. winnen
  k = nieuw(2); k.fase = 'spel'; k.nums = [20, 5]; k.pts = [5, 1];
  klRegel(k, 5, 1, naam);
  check('Bram precies op 0 ligt er nog in', k.pts[1] === 0 && !k.uit[1] && !k.done);
  klRegel(k, 5, 1, naam);
  check('laatste die overblijft wint', k.done === true && k.on === false && k.win === 0);

  // 5. killer geraakt door andere killer is geen killer meer
  k = nieuw(2); k.fase = 'spel'; k.nums = [20, 5]; k.pts = [5, 5];
  klRegel(k, 5, 1, naam);
  check('killer die geraakt wordt zakt onder 5', k.pts[1] === 4);

  // 6. camera: pijlen tellen mee, verbeteren kan ook nadat de beurt na pijl 3 al door is
  const K = ctx.KL(); K.names = ['Anna', 'Bram']; ctx.klStart();
  const pijl = (i, n, m) => ctx.klCam({ k: 'dart', i }, n, m);
  pijl(0, 20, 1); pijl(0, 5, 1);
  check('camera: getallen verdeeld', K.fase === 'spel' && K.nums.join() === '20,5');
  pijl(0, 20, 1); pijl(1, 20, 1); pijl(2, 20, 1);
  check('camera: 3 pijlen, beurt naar Bram', K.cur === 1 && K.pts[0] === 3);
  ctx.klCam({ k: 'fix', i: 2 }, 20, 3);
  check('camera: pijl 3 verbeterd naar T20 (na de beurtwissel): Anna killer, Bram aan de beurt', K.pts[0] === 5 && K.cur === 1 && K.darts.length === 0);
  pijl(0, 0, 0); ctx.klCam({ k: 'takeout' });
  check('camera: pijlen eruit na 1 pijl = beurt klaar', K.cur === 0);
  ctx.klUndo();
  check('pijl terug na beurt klaar: Bram weer, met 1 pijl', K.cur === 1 && K.darts.length === 1);
};
