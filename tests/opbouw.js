// Controle 5: de opbouw van de app-pagina (pagina.js).
// De app staat in losse bestanden in public/app/; de server voegt ze samen tot één pagina.
// Deze controle bewaakt dat dat samenvoegen goed gaat en dat elk los bestand op zichzelf klopt.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check, startServer, req } = require('./hulp');
const { bouwPagina, appBestanden } = require('../pagina');

module.exports = async function () {
  console.log('\nOpbouw van de app (losse bestanden → één pagina)');
  const PUBLIC = path.join(ROOT, 'public');
  const L = appBestanden(PUBLIC);
  check('er zijn app-bestanden in public/app/', L.length >= 10, L.length);
  const alle = fs.readdirSync(path.join(PUBLIC, 'app'));
  const vreemd = alle.filter(f => f !== 'stijl.css' && !/^\d\d-[a-z0-9-]+\.js$/.test(f));
  check('alle bestanden in public/app/ hebben een geldige naam (NN-naam.js of stijl.css)', !vreemd.length, vreemd);
  const nrs = L.map(f => path.basename(f).slice(0, 2));
  check('geen twee app-bestanden met hetzelfde nummer', new Set(nrs).size === nrs.length, nrs);
  for (const f of L) {
    const naam = 'public/app/' + path.basename(f);
    try { new vm.Script(fs.readFileSync(f, 'utf8'), { filename: naam }); check(naam + ' is op zichzelf geldig', true); }
    catch (e) { check(naam + ' is op zichzelf geldig', false, e.message); }
  }
  let pagina = '';
  try { pagina = bouwPagina(PUBLIC).toString('utf8'); check('pagina samenstellen lukt', true); }
  catch (e) { check('pagina samenstellen lukt', false, e.message); return; }
  check('geen markeringen meer in de samengestelde pagina', !pagina.includes('/*@STIJL*/') && !pagina.includes('/*@APP*/'));
  check('stijl staat in de pagina', pagina.includes(fs.readFileSync(path.join(PUBLIC, 'app', 'stijl.css'), 'utf8')));
  const scripts = [...pagina.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  check('samengestelde pagina heeft het app-script', scripts.some(s => s.length > 100000), scripts.map(s => s.length));
  scripts.forEach((s, i) => {
    try { new vm.Script(s, { filename: 'samengestelde pagina script ' + (i + 1) }); check('samengestelde pagina: script ' + (i + 1) + ' is geldig', true); }
    catch (e) { check('samengestelde pagina: script ' + (i + 1) + ' is geldig', false, e.message); }
  });
  check('pagina laadt nog steeds /js/online.js', /<script src="\/js\/online\.js"><\/script>/.test(pagina));

  const s = await startServer();
  try {
    for (const p of ['/', '/spelen', '/s/abc234']) {
      const r = await req(s.url + p);
      check('server geeft de samengestelde pagina op ' + p, r.status === 200 && r.text === pagina, r.status);
    }
    const r = await req(s.url + '/app/01-basis-en-chat.js');
    check('losse app-bestanden zijn niet apart op te vragen (alleen via de pagina)', r.status === 404, r.status);
  } finally {
    await s.stop();
  }
};
