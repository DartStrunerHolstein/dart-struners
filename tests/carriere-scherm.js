// Controle 17: Carrière – het beginscherm: menu, foto's van profs met bronvermelding, en oude adressen die blijven werken.
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, check, startServer, req } = require('./hulp');

module.exports = async function () {
  console.log('\nCarrière: beginscherm en foto\'s');
  const c = fs.readFileSync(path.join(ROOT, 'public/js/carriere.js'), 'utf8');
  const blok = (/const FOTO = \{(.*)\};/.exec(c) || [])[1] || '', namen = [...blok.matchAll(/(?:^ ?|, )'([^']+)': /g)].map(m => m[1]);
  const bestanden = fs.readdirSync(path.join(ROOT, 'public/fotos')).sort(), verwacht = namen.map(n => n.toLowerCase().replace(/ /g, '-') + '.jpg').sort();
  check('elke foto heeft een bronvermelding en andersom', namen.length > 0 && JSON.stringify(bestanden) === JSON.stringify(verwacht), { bestanden, verwacht });
  check('de licentie en de fotograaf staan op het scherm', /Sandro Halank/.test(c) && /creativecommons\.org\/licenses\/by-sa\/4\.0/.test(c));
  const profs = fs.readFileSync(path.join(ROOT, 'carriere-tour.js'), 'utf8');
  check('de namen bij de foto\'s zijn precies die van de profs', namen.every(n => new RegExp('[`|\\n]' + n + ';').test(profs)), namen);
  check('foto\'s zijn klein genoeg voor de telefoon (elk onder 100 kB)', bestanden.every(f => fs.statSync(path.join(ROOT, 'public/fotos', f)).size < 1e5));
  const menu = /const TABS = (\[\[.*\]\]);/.exec(c)[1], onder = /const DARTER = (\[\[.*\]\]);/.exec(c)[1];
  check('alle negen schermen zijn nog te bereiken', ['dash', 'toernooi', 'kal', 'rank', 'db', 'speler', 'wed', 'geld', 'stats'].every(k => (menu + onder).includes("['" + k + "'")));
  const s = await startServer();
  try {
    const r = await req(s.url + '/fotos/' + bestanden[0]);
    check('de server geeft een foto', r.status === 200 && r.headers.get('content-type') === 'image/jpeg', r.status);
    const w = await Promise.all(['/fotos/bestaat-niet.jpg', '/fotos/', '/fotos/..%2f..%2fserver.js'].map(p => req(s.url + p)));
    check('en niets anders uit die map', w.every(x => x.status === 404), w.map(x => x.status));
  } finally { await s.stop(); }
};
