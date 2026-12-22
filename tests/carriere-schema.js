// Controle 13: Carrière – het toernooischema: klopt wat je ziet met wat er echt gebeurt?
'use strict';
const { check } = require('./hulp');
const W = require('../carriere-wereld');

const reeks = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const maak = (rnd, o) => W.nieuw(Object.assign({ naam: 'Test Darter', land: 'NED', leeftijd: 30, hoe: 'zelf', niveau: 50, lengte: 'echt', seizoen: 'kort', jaar: 2027 }, o), rnd);
const winst = (c, rnd, ja) => { const w = W.openWed(c), n = W.nodig(w.bo); return W.uitslag(c, w.id, { legs: ja ? [n, 1] : [1, n], bron: 'app' }, rnd).c; };
const win = p => !p[1] ? p[0] : !p[0] ? p[1] : p[2] > p[3] ? p[0] : p[1];
// Elke ronde bestaat precies uit de winnaars van de vorige ronde, in dezelfde volgorde
const sluit = c => c.schema.delen.every(d => d.ron.every((R, i) => !i || R.p.flat().filter(x => typeof x === 'string').join() === d.ron[i - 1].p.map(win).join()));

module.exports = async function () {
  console.log('\nCarrière: toernooischema');
  let rnd = reeks(41), c = maak(rnd), goed = true, n = 0;
  while (c.fase !== 'klaar') {
    if (!W.openWed(c)) { W.verder(c, rnd); continue; }
    const h = W.view(c).hierna; c = winst(c, rnd, true); const w = W.openWed(c);
    if (h) { n++; goed = goed && !!w && w.tn === h.n; } goed = goed && sluit(c);
  }
  check('Q-School: de aangekondigde volgende tegenstander klopt steeds, rondes sluiten aan', goed && n > 5, n);
  W.startSeizoen(c, null, rnd);
  while (W.kalender(c)[c.ev].soort !== 'et') W.volgendToernooi(c, false, rnd);
  W.volgendToernooi(c, true, rnd); goed = true; n = 0;
  check('andere wedstrijden van de ronde zijn al gespeeld, die van jou niet', c.schema.delen[0].ron[0].p.every(p => p.includes(W.JIJ) ? p.length === 2 : !p[0] || !p[1] || p.length === 4));
  while (c.nu) { const h = W.view(c).hierna, kwal = c.nu.kwal; c = winst(c, rnd, true); const w = W.openWed(c); if (h) { n++; goed = goed && !!w && w.tn === h.n; } else if (!kwal) goed = goed && !w; goed = goed && sluit(c); }
  check('European Tour: kwalificatie en hoofdtoernooi sluiten aan, volgende tegenstander klopt', goed && c.schema.delen.length === 2 && n >= 7, n);
  const S = W.wereld(c).schema, F = S.delen[1].ron[S.delen[1].ron.length - 1].p[0];
  check('schema blijft na afloop staan, met jou als winnaar van de finale', F.some(x => x && x[2] === 1) && !W.openWed(c) && c.laatst.wie === 'Test Darter');
  while (W.kalender(c)[c.ev].soort !== 'pc') W.volgendToernooi(c, false, rnd);
  W.volgendToernooi(c, true, rnd); c = winst(c, rnd, false);
  const e = c.evs[c.evs.length - 1], R = c.schema.delen[0].ron;
  check('na verlies: het hele toernooi staat erin, tot en met de echte winnaar', R.length === 7 && win(R[6].p[0]) === e.p[0][0] && sluit(c));
  const mijnW = c.wed[c.wed.length - 1], anders = R[0].p.filter(p => !p.includes(W.JIJ)).join('|');
  c = W.uitslag(c, mijnW.id, { legs: [6, 2] }, rnd).c;
  check('uitslag verbeteren: jouw wedstrijd verandert, de rest van die ronde blijft gelijk', !!W.openWed(c) && c.schema.delen[0].ron[0].p.filter(p => !p.includes(W.JIJ)).join('|') === anders && sluit(c));
  const id = W.openWed(c).id; delete c.schema; W.schemaBij(c, rnd);
  check('wedstrijd die al klaarstond vóór de update: schema komt erbij, wedstrijd blijft', W.openWed(c).id === id && c.schema.delen[0].ron[0].n === 64 && !!W.view(c).hierna);

  // Verkort: iedereen in jouw toernooi speelt dezelfde lengte als jij, ook als jij er al uit ligt
  for (const lengte of ['kort', 'echt']) {
    rnd = reeks(7); c = maak(rnd, { lengte }); goed = true; n = 0; let ev = 0;
    const kijk = () => { const w = W.openWed(c); if (!w) return; const d = c.schema.delen[c.schema.delen.length - 1], R = d.ron[d.ron.length - 1]; for (const p of R.p) if (p.length === 4) { n++; goed = goed && Math.max(p[2], p[3]) === W.nodig(w.bo); } };
    while (c.fase !== 'klaar') { kijk(); if (W.openWed(c)) c = winst(c, rnd, true); else W.verder(c, rnd); }
    W.startSeizoen(c, null, rnd);
    for (const soort of ['pc', 'et']) {
      while (W.kalender(c)[c.ev].soort !== soort) W.volgendToernooi(c, false, rnd);
      W.volgendToernooi(c, true, rnd); ev++;
      while (c.nu) { kijk(); c = winst(c, rnd, true); }
    }
    check((lengte === 'kort' ? 'Verkort' : 'Echt') + ': alle wedstrijden in het schema hebben jouw lengte', goed && n > 300 && ev === 2, n);
  }
  rnd = reeks(9); c = maak(rnd, { lengte: 'kort' }); while (!W.openWed(c)) W.verder(c, rnd);
  const bo1 = W.openWed(c).bo; c = winst(c, rnd, false); const na = c.schema.delen.flatMap(d => d.ron).slice(1).flatMap(R => R.p).filter(p => p.length === 4);
  check('Verkort: ook na jouw verlies speelt de rest dezelfde korte lengte', !W.openWed(c) && na.length > 100 && na.every(p => Math.max(p[2], p[3]) === W.nodig(bo1)), na.length);
};
