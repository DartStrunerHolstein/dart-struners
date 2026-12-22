// Controle 7: Count-up (public/app/21-countup.js).
// Regels zoals afgesproken (december 2026): om de beurt 3 pijlen, 8 beurten, hoogste totaal wint; gelijk bovenaan = bullen.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check } = require('./hulp');

module.exports = async function () {
  console.log('\nCount-up: spelregels');
  const code = fs.readFileSync(path.join(ROOT, 'public/app/21-countup.js'), 'utf8');
  const leeg = () => {};
  const ctx = { S: {}, document: { addEventListener() {} }, window: { scrollTo: leeg }, msg: '',
    save: leeg, render: leeg, renderOv: leeg, say: leeg, play: leeg, ev: leeg, caller: () => false, gate: (n, f) => f(n),
    T: { score: String, noscore: () => '0' }, bdR: (e, n, m) => typeof e.x === 'number' ? Math.hypot(e.x, e.y) : n === 25 ? (m >= 2 ? 0.02 : 0.065) : 0.4 };
  vm.createContext(ctx);
  vm.runInContext(code + '\n;Object.assign(this,{CU,cuStand,cuBull,cuCam,cuStart,cuUndo,cuDart,cuBullWin,cuBullWeer,zetXY:v=>{cuXY=v}});', ctx);
  const K = ctx.CU();
  const start = (...n) => { K.names = n; ctx.cuStart(); };
  const beurt = (n, m) => { for (let i = 0; i < 3; i++) ctx.cuDart(n, m); };
  const st = () => ctx.cuStand(K);

  start('Anna', 'Bram', 'Cas');
  beurt(20, 3);
  check('3x T20 = 180, daarna is Bram', st().t[0] === 180 && st().cur === 1);
  ctx.cuDart(25, 2); ctx.cuDart(25, 1); ctx.cuDart(0, 0);
  check('Bull 50 + 25 + mis = 75, daarna is Cas', st().t[1] === 75 && st().cur === 2);
  beurt(1, 1);
  check('na iedereen 1 keer: Anna weer, beurt 2', st().cur === 0 && st().beurt === 2);
  for (let r = 0; r < 6; r++) for (let s = 0; s < 3; s++) beurt(1, 1);
  check('beurt 8 loopt nog', K.on && st().beurt === 8);
  beurt(1, 1); beurt(1, 1); beurt(1, 1);
  check('na 8 beurten wint het hoogste totaal (Anna 201)', K.done && !K.on && K.win === 0 && st().t[0] === 201);
  check('iedereen heeft precies 8 beurten gehad', st().b.every(b => b.length === 8));
  ctx.cuUndo();
  check('laatste pijl terug na de uitslag: spel loopt weer', K.on && !K.done && st().cur === 2 && st().darts.length === 2);

  start('Anna');
  for (let r = 0; r < 8; r++) beurt(20, 1);
  check('alleen spelen kan: klaar na 8 beurten met 480', K.done && st().t[0] === 480 && !K.bull);

  start('Anna', 'Bram', 'Cas');
  for (let r = 0; r < 8; r++) { beurt(20, 1); beurt(5, 1); beurt(20, 1); }
  check('gelijk bovenaan: alleen Anna en Cas bullen', K.on && !K.done && K.bull && K.bull.ps.join() === '0,2');
  ctx.cuBullWin(1);
  check('Bram kan het bullen niet winnen', !K.done);
  const cam = (k, i, n, m, xy) => { ctx.zetXY(xy || null); ctx.cuCam({ k, i }, n, m); };
  cam('takeout'); cam('dart', 0, 25, 1, { x: 0.05, y: 0 }); cam('dart', 1, 25, 1, { x: 0, y: 0.05 });
  check('camera: even dichtbij = nog een keer', ctx.cuBull(K.bull).done && ctx.cuBull(K.bull).win === null);
  ctx.cuBullWeer(); cam('takeout');
  cam('dart', 0, 20, 1, { x: 0, y: 0.3 }); cam('dart', 1, 25, 1, { x: 0.06, y: 0 });
  check('camera: Cas zit het dichtst bij', ctx.cuBull(K.bull).win === 2);
  cam('fix', 0, 25, 2, { x: 0.01, y: 0 });
  check('camera: bullpijl van Anna verbeterd, nu is zij het dichtst bij', ctx.cuBull(K.bull).win === 0);
  ctx.cuBullWin(0);
  check('winnaar van het bullen wint het spel', K.done && K.win === 0);
  ctx.cuUndo();
  check('terug na het bullen: bullen staat weer open', K.on && !K.done && K.bull && K.bull.ps.join() === '0,2');

  start('Anna', 'Bram');
  cam('dart', 0, 20, 1); cam('dart', 1, 20, 1); cam('fix', 1, 20, 3);
  check('camera: pijl 2 verbeterd naar T20', st().t[0] === 80 && st().darts.length === 2);
  cam('dart', 2, 5, 1); cam('fix', 2, 20, 1);
  check('camera: pijl 3 verbeterd nadat de beurt al door was', st().t[0] === 100 && st().cur === 1);
  cam('takeout');
  check('camera: pijlen eruit na 3 pijlen slaat niemand over', st().cur === 1);
  cam('dart', 0, 20, 1); cam('takeout');
  check('camera: pijlen eruit na 1 pijl = beurt klaar, rest is mis', st().cur === 0 && st().beurt === 2 && st().t[1] === 20);
};
