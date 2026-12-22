// Controle 15: als wie ben je ingelogd op dit apparaat? (public/app/08-spelen-en-profielen.js)
// Eén hoofdspeler; Carrière en Online horen bij hem. Wisselen gaat door uit te loggen en opnieuw in te loggen.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check } = require('./hulp');

module.exports = async function () {
  console.log('\nInloggen: als wie speel je?');
  const code = fs.readFileSync(path.join(ROOT, 'public/app/08-spelen-en-profielen.js'), 'utf8');
  const P = { id: 'aaaaaaaaaa', n: 'Patrick', t: 'x' }, F = { id: 'bbbbbbbbbb', n: 'Frank', t: 'y' };
  const app = begin => {
    const m = new Map(Object.entries(begin || {})), ctx = { HOME: false, render() {}, fetch: async () => ({ ok: false }), setTimeout() {}, setInterval() {},
      esc: x => String(x), document: { getElementById: () => null, addEventListener() {} }, navigator: { userAgent: '' }, matchMedia: () => ({ matches: false }), location: { pathname: '/' },
      localStorage: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } } };
    ctx.window = { addEventListener() {} }; vm.createContext(ctx);
    vm.runInContext(code + '\n;this.a={prIk,prAdd,prUit,prList,vProfiel};', ctx);
    return Object.assign(ctx.a, { wie: () => (ctx.a.prIk() || {}).n || null });
  };
  const L = JSON.stringify([F, P]);
  check('update: je blijft wie je in Carrière had gekozen', app({ 'dartstruners-profielen': L, 'dartstruners-carriere-ik': P.id }).wie() === 'Patrick');
  check('update: zonder keuze de eerste van de lijst, net als eerst', app({ 'dartstruners-profielen': L }).wie() === 'Frank');
  let a = app(); check('niemand ingelogd', a.wie() === null && /Ik heb al een profiel/.test(a.vProfiel(1)));
  a.prAdd(P, true); check('inloggen: je bent Patrick, met een knop Uitloggen', a.wie() === 'Patrick' && /Patrick[^]*Uitloggen/.test(a.vProfiel(1)));
  a.prAdd(F); check('Frank vult zijn pincode in voor een potje: je blijft Patrick', a.wie() === 'Patrick' && a.prList().length === 2);
  a.prAdd(F, true); check('nog iemand inloggen bij Spelen: je blijft Patrick', a.wie() === 'Patrick');
  a.prUit(P.id); check('uitloggen: niemand ingelogd, niet vanzelf Frank', a.wie() === null && !/Uitloggen/.test(a.vProfiel(1)) && a.prList().length === 1);
  a.prAdd(F, true); check('daarna inloggen als Frank: je bent Frank', a.wie() === 'Frank');
  const c = fs.readFileSync(path.join(ROOT, 'public/js/carriere.js'), 'utf8');
  check('Carrière heeft geen eigen spelerkeuze meer', !/Carrière van:/.test(c) && /DS\.ik\(\)/.test(c));
};
