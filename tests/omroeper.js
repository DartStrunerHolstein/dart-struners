// Controle: de ingebouwde omroepers. Heeft elke stem alles wat de app kan roepen, en geeft de server de bestanden?
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, check, startServer, req } = require('./hulp');

module.exports = async function () {
  console.log('\nOmroepers');
  const code = fs.readFileSync(path.join(ROOT, 'public/app/04-stem-en-wedstrijd.js'), 'utf8'), n = +(/OMR_N=(\d)/.exec(code) || [])[1];
  check('er zijn drie omroepers', n === 3, n);
  const reeks = (a, b, f) => Array.from({ length: b - a + 1 }, (_, i) => f(a + i));
  const nodig = [...reeks(0, 180, String), ...reeks(1, 170, i => 'yr_' + i), ...reeks(1, 15, i => 'gs_' + i), ...reeks(1, 15, i => 'leg_' + i), 'gameshot', 'matchshot', 'gameon', 'killer', 'eruit', 'winnaar'];
  const s = await startServer();
  try {
    for (let i = 1; i <= n; i++) {
      const j = await req(s.url + '/stem/omroeper-' + i + '.json'), r = await fetch(s.url + '/stem/omroeper-' + i + '.bin'), b = Buffer.from(await r.arrayBuffer());
      check('omroeper ' + i + ': bestanden zijn op te halen', j.status === 200 && r.status === 200);
      const x = j.json || {}, mist = nodig.filter(k => !x[k]);
      check('omroeper ' + i + ': alle ' + nodig.length + ' zinnen zijn er', !mist.length, mist);
      check('omroeper ' + i + ': elk geluid klopt met de inhoudsopgave', Object.values(x).every(([a, l]) => l > 1000 && a + l <= b.length && b[a] === 0xff && (b[a + 1] & 0xe0) === 0xe0));
    }
    check('andere bestanden zijn zo niet op te vragen', (await req(s.url + '/stem/..%2findex.html')).status === 404);
  } finally { await s.stop(); }
};
