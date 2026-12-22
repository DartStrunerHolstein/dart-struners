// Controle 8: het checkout-spel (public/app/09-checkout-spel.js) en de twee ranglijsten op de server.
// 41-60: 3 pijlen per getal. 61-141: 20 verschillende getallen, 6 pijlen (2 beurten van 3, met 2 spelers om en om), bust = getal voorbij.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, ADMIN, check, startServer, req } = require('./hulp');

module.exports = async function () {
  console.log('\nCheckout-spel: 41–60 en 61–141');
  const leeg = () => {};
  const code = ['03-scorebord.js', '09-checkout-spel.js'].map(f => fs.readFileSync(path.join(ROOT, 'public/app', f), 'utf8')).join('\n');
  const ctx = { S: { dout: 1 }, SPELP: false, SID: 'x', msg: '', document: { addEventListener: leeg, getElementById: () => null }, window: { scrollTo: leeg },
    DEF: () => ({ spel: { px: 3, n: 1, names: ['', ''], on: false, done: false, target: 0, cur: 0, darts: [], hits: [0, 0], tries: [0, 0], hist: [], order: [], idx: 0 } }),
    save: leeg, render: leeg, renderOv: leeg, say: leeg, ev: leeg, caller: () => false, camTurnDone: leeg, spXY: null, splFind: () => null, nk: n => String(n).toLowerCase(), prOf: () => null, fetch: async () => { throw new Error('geen net'); } };
  vm.createContext(ctx);
  vm.runInContext(code + '\n;Object.assign(this,{SP,spStart,spRem,spOver,spRoutes,gooi:(n,m)=>{spMod=m;spDart(n)}});', ctx);
  const p = ctx.SP(), g = ctx.gooi, mis3 = () => { g(0, 1); g(0, 1); g(0, 1); };
  const start = (px, n, ...order) => { p.px = px; p.n = n; ctx.spStart(); order.forEach((t, i) => { p.order[i] = t; }); if (order.length) p.target = order[0]; };

  start(3, 1);
  check('41–60: alle 20 getallen precies één keer', p.order.slice().sort((a, b) => a - b).join() === Array.from({ length: 20 }, (_, i) => 41 + i).join());
  let goed = true;
  for (let i = 0; i < 50; i++) { start(6, 1); if (p.order.length !== 20 || new Set(p.order).size !== 20 || p.order.some(t => t < 61 || t > 141)) goed = false; }
  check('61–141: 20 verschillende getallen, allemaal tussen 61 en 141', goed);
  start(6, 1); let alle = true;
  for (let t = 61; t <= 141; t++) { p.target = t; if (!ctx.spRoutes(p).length) alle = false; }
  check('61–141: voor elk getal is er een uitgooi-voorstel', alle);

  start(3, 1, 41, 42); mis3();
  check('41–60: na 3 pijlen door naar het volgende getal', p.idx === 1 && p.tries[0] === 1 && p.hits[0] === 0);

  start(6, 1, 100, 90); mis3();
  check('6 pijlen: na 3 pijlen nog hetzelfde getal, nog 3 pijlen', p.idx === 0 && p.bt === 1 && ctx.spOver(p) === 3 && ctx.spRem(p) === 100);
  g(20, 3); g(20, 2);
  check('6 pijlen: uitgegooid in beurt 2 = 1 punt, volgende getal', p.hits[0] === 1 && p.idx === 1 && p.hist[0].r.length === 5 && ctx.spOver(p) === 6);
  g(20, 3); g(20, 3);
  check('6 pijlen: bust in beurt 1 = getal meteen voorbij', p.idx === 2 && p.tries[0] === 2 && p.hits[0] === 1);

  start(6, 1, 100); g(20, 1); g(20, 1); g(20, 1);
  check('6 pijlen: beurt 1 telt mee, 40 over', ctx.spRem(p) === 40); mis3();
  check('6 pijlen: na 6 pijlen niet uit = getal voorbij', p.idx === 1 && p.hits[0] === 0);

  start(6, 2, 100, 90); mis3();
  check('2 spelers: na 3 pijlen is speler 2', p.cur === 1 && p.bt === 0); g(20, 1); g(20, 1); g(20, 1);
  check('2 spelers: speler 1 krijgt zijn tweede beurt', p.cur === 0 && p.bt === 1 && ctx.spRem(p) === 100); mis3();
  check('2 spelers: speler 2 gaat verder op zijn eigen rest (40)', p.cur === 1 && ctx.spRem(p) === 40); g(20, 2);
  check('2 spelers: uit, volgende getal begint bij speler 1', p.hits.join() === '0,1' && p.idx === 1 && p.cur === 0 && p.bt === 0);
  g(20, 3); g(20, 3);
  check('2 spelers: speler 1 bust, speler 2 gooit', p.idx === 1 && p.cur === 1); mis3();
  check('2 spelers: speler 1 is klaar, speler 2 gooit meteen zijn tweede beurt', p.cur === 1 && p.bt === 1 && p.idx === 1); mis3();
  check('2 spelers: beiden klaar, volgende getal', p.idx === 2 && p.cur === 0);

  const s = await startServer();
  try {
    const post = (body, h) => req(s.url + (h ? '/api/spel/beheer' : '/api/spel/score'), { method: 'POST', body, headers: h || {} });
    const lijst = async () => { const t = (await req(s.url + '/api/spel/top')).json; return [t.list, t.list6].map(l => l.map(x => x.n + x.s).join()).join('|'); };
    await post({ name: 'Anna', score: 12 }); await post({ name: 'Anna', score: 5, spel: '6' });
    check('ranglijsten: 41–60 en 61–141 staan los van elkaar', await lijst() === 'Anna12|Anna5', await lijst());
    const r = await req(s.url + '/api/spelers/nieuw', { method: 'POST', body: { naam: 'Anna', pin: '2468' } });
    check('ranglijsten: beide scores gaan mee naar een nieuw profiel', (await req(s.url + '/api/spel/top')).json.list6[0].k === 'p:' + r.json.id && await lijst() === 'Anna12|Anna5', await lijst());
    await post({ clear: true, spel: '6' }, { 'X-Pin': ADMIN });
    check('ranglijsten: 61–141 wissen laat 41–60 staan', await lijst() === 'Anna12|', await lijst());
  } finally { await s.stop(); }
};
