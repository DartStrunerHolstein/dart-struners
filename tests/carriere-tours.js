// Controle 12: Carrière – European Tour, Challenge Tour en Development Tour (carriere-wereld.js).
'use strict';
const { check } = require('./hulp');
const W = require('../carriere-wereld');
const T = require('../carriere-tour');

const reeks = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const maak = (rnd, o) => W.nieuw(Object.assign({ naam: 'Test Darter', land: 'NED', leeftijd: 30, hoe: 'zelf', niveau: 50, lengte: 'echt', seizoen: 'kort', jaar: 2027 }, o), rnd);
const fout = f => { try { f(); return ''; } catch (e) { return e.message; } };
const winst = (c, rnd, ja) => { const w = W.openWed(c), n = W.nodig(w.bo); return W.uitslag(c, w.id, { legs: ja ? [n, 1] : [1, n], bron: 'app' }, rnd).c; };
function school(c, rnd, ja) { while (c.fase !== 'klaar') { if (W.openWed(c)) c = winst(c, rnd, ja); else W.verder(c, rnd); } return c; }
const E = c => W.kalender(c)[c.ev], aantal = c => Object.keys(c.tour).length + (c.kaart ? 1 : 0);
const pot = s => T.SOORT[s].geld.reduce((q, g, i) => q + g * (s === 'et' && i === 6 ? 16 : i ? 2 ** (i - 1) : 1), 0);
const naar = (c, rnd, s) => { while (E(c).soort !== s) W.volgendToernooi(c, false, rnd); };
const mijn = (c, k) => W.ranglijst(c, k).find(x => x.id === W.JIJ);

module.exports = async function () {
  console.log('\nCarrière: European Tour');
  check('prijzenpot: European Tour 230.000, Challenge en Development Tour 20.000', pot('et') === 230000 && pot('ct') === 20000 && pot('dt') === 20000, [pot('et'), pot('ct'), pot('dt')]);
  const K = s => W.kalender({ seizoen: s }), tel = (s, k) => K(s).filter(e => e.soort === k).length;
  check('volledig: 15 European, 24 Challenge en 24 Development; kort: 5, 8 en 8', ['et', 'ct', 'dt'].map(k => tel('vol', k) + '/' + tel('kort', k)).join() === '15/5,24/8,24/8');
  check('elke tour is in een kort seizoen evenveel waard', ['et', 'ct', 'dt'].every(k => Math.abs(W.geldVan({ seizoen: 'kort' }, k, 0) * tel('kort', k) - T.SOORT[k].geld[0] * tel('vol', k)) < 500));
  const M = 'januari februari maart april mei juni juli augustus september oktober november december'.split(' ');
  check('kalender loopt van januari naar december, met de Finals en het WK als laatste', K('vol').every((e, i, A) => !i || M.indexOf(e.maand) >= M.indexOf(A[i - 1].maand)) && K('vol').slice(-2).map(e => e.soort).join() === 'pcf,wk');

  let rnd = reeks(31), c = school(maak(rnd), rnd, true); W.startSeizoen(c, null, rnd);
  check('met Tour Card: Challenge Tour wordt vanzelf gespeeld, jij begint op de Pro Tour', E(c).soort === 'pc' && c.klein.some(e => e.s === 'ct'));
  naar(c, rnd, 'et'); W.volgendToernooi(c, true, rnd);
  check('nieuwe prof speelt eerst kwalificatie', /^Kwalificatie/.test(W.openWed(c).ronde) && W.openWed(c).bo === 11);
  let n = 0; while (c.nu && c.nu.kwal) { c = winst(c, rnd, true); n++; }
  const veld = c.nu.over;
  check('kwalificatie is 3 of 4 wedstrijden, daarna het hoofdtoernooi', (n === 3 || n === 4) && W.openWed(c).ronde === 'Laatste 48', n);
  check('hoofdtoernooi: 48 spelers, 16 met een vrije eerste ronde', veld.filter(Boolean).length === 48 && new Set(veld.filter(Boolean)).size === 48 && c.nu.top.every(id => veld[veld.indexOf(id) + 1] === null));
  const bos = []; while (c.nu) { bos.push(W.openWed(c).bo); c = winst(c, rnd, true); }
  check('formaat: 4 keer best of 11, dan 13 en 15', bos.join() === '11,11,11,11,13,15', bos);
  check('winst telt op de European Tour-lijst, de ProTour en de Order of Merit', ['et', 'pro', 'oom'].every(k => mijn(c, k).geld === W.geldVan(c, 'et', 0)) && mijn(c, 'pc').geld === 0);
  naar(c, rnd, 'et'); const ev = c.ev;
  check('nu geplaatst via de Order of Merit', W.etVeld(c, true).top.includes(W.JIJ));
  W.volgendToernooi(c, true, rnd); check('geplaatst: je begint in de laatste 32', W.openWed(c).ronde === 'Laatste 32');
  const oud = mijn(c, 'oom').geld; c = winst(c, rnd, false); const p = c.prijs[c.prijs.length - 1];
  check('geplaatst en meteen verloren: wel prijzengeld, niet op de ranglijst', p.i === ev && p.geld === W.geldVan(c, 'et', 5) && p.los === 1 && mijn(c, 'oom').geld === oud);

  console.log('\nCarrière: Challenge Tour');
  rnd = reeks(32); c = school(maak(rnd), rnd, false); W.startSeizoen(c, null, rnd);
  check('zonder Tour Card begin je op de Challenge Tour', !c.kaart && E(c).soort === 'ct' && W.kan(c, E(c)));
  check('geen Pro Tour of Development Tour (30 jaar)', !['pc', 'et', 'pcf', 'dt'].some(s => W.kan(c, { soort: s })));
  W.volgendToernooi(c, true, rnd);
  check('veld: 128 zonder Tour Card', c.nu.over.length === 128 && new Set(c.nu.over).size === 128 && !c.nu.over.some(id => c.tour[id]));
  while (c.nu) c = winst(c, rnd, true);
  check('na je toernooi staat weer een Challenge Tour klaar, de Pro Tour is ertussen gespeeld', E(c).soort === 'ct');
  check('je laatste wedstrijd is daarna nog te verbeteren', !!c.terug && W.uitslag(c, c.wed[c.wed.length - 1].id, { legs: [2, 5] }, rnd).c.prijs[0].ronde === 'Finale');
  while (c.fase === 'tour') { if (c.nu) c = winst(c, rnd, true); else W.volgendToernooi(c, true, rnd); }
  check('eerste op de Challenge Tour: Tour Card', c.balans.ct === 1 && c.balans.via === 'Challenge Tour');
  check('vier Tour Cards via beide tours, niet aan iemand die er al een heeft', c.promo.length === 4 && new Set(c.promo.map(x => x.id)).size === 4 && c.promo.every(x => x.id === W.JIJ || !(c.tour[x.id] && c.tour[x.id].tot > c.jaar)));
  W.volgendJaar(c, rnd);
  check('volgend jaar prof voor twee jaar, 128 kaarten', c.kaart.van === 2028 && c.kaart.tot === 2029 && c.fase === 'tour' && aantal(c) === 128);
  check('Challenge Tour-geld telt niet voor de Order of Merit', mijn(c, 'oom').geld === 0);
  rnd = reeks(33); c = school(maak(rnd), rnd, false); W.startSeizoen(c, null, rnd);
  let i = 0; while (c.fase === 'tour') { if (c.nu) c = winst(c, rnd, i++ % 6 !== 5); else W.volgendToernooi(c, true, rnd); }
  W.volgendJaar(c, rnd);
  check('plaats 3 tot en met 16: meteen in de Final Stage', c.balans.via || (c.balans.ct <= 18 ? c.fase === 'final' : c.fase === 'first'), JSON.stringify(c.balans));

  console.log('\nCarrière: Development Tour');
  rnd = reeks(34); c = school(maak(rnd, { leeftijd: 19 }), rnd, false); W.startSeizoen(c, null, rnd);
  naar(c, rnd, 'dt'); W.volgendToernooi(c, true, rnd);
  const jong = c.nu.over.filter(id => id && id !== W.JIJ).map(id => c.jaar - (c.tour[id] || c.spelers[id] || c.ander[id]).gb);
  check('19 jaar mag meedoen, iedereen is 16 tot en met 24', c.nu.over.includes(W.JIJ) && jong.length > 40 && jong.every(l => l >= 16 && l <= 24), jong.length);
  while (c.nu) c = winst(c, rnd, true);
  check('winst telt op de Development Tour-lijst', mijn(c, 'dt').geld === W.geldVan(c, 'dt', 0));
  c.speler.leeftijd = 25; check('25 jaar: niet meer', !W.kan(c, { soort: 'dt' }) && !!fout(() => { naar(c, rnd, 'dt'); W.volgendToernooi(c, true, rnd); }));

  console.log('\nCarrière: overgang naar de nieuwe kalender');
  // Een seizoen dat al liep vóór stap 3a: zonder kv, met alleen Players Championships
  rnd = reeks(35); c = school(maak(rnd), rnd, true); W.startSeizoen(c, null, rnd);
  for (const k of ['kv', 'los', 'klein', 'promo', 'vrij16']) delete c[k]; Object.assign(c, { ev: 0, evs: [] });
  check('lopend seizoen houdt de oude kalender (12 en de Finals)', W.kalender(c).length === 13);
  W.volgendToernooi(c, true, rnd); while (c.nu) c = winst(c, rnd, true); while (c.fase === 'tour') W.volgendToernooi(c, W.kan(c, E(c)), rnd) || (W.openWed(c) && (c = winst(c, rnd, false)));
  check('en kan worden uitgespeeld', c.fase === 'einde' && c.balans.plek > 0); W.view(c); W.wereld(c);
  const geld = mijn(c, 'oom').geld; W.volgendJaar(c, rnd);
  check('daarna de nieuwe kalender, met behoud van prijzengeld', c.fase === 'tour' && W.kalender(c).some(e => e.soort === 'et') && mijn(c, 'oom').geld === geld && aantal(c) === 128);

  rnd = reeks(36); c = school(maak(rnd, { seizoen: 'vol' }), rnd, true); W.startSeizoen(c, null, rnd); let max = 0, vol = true;
  for (let j = 0; j < 3; j++) { while (c.fase === 'tour') { if (c.nu) c = winst(c, rnd, rnd() < 0.55); else W.volgendToernooi(c, W.kan(c, E(c)), rnd); } max = Math.max(max, JSON.stringify(c).length); W.volgendJaar(c, rnd); if (c.fase !== 'tour') { c = school(c, rnd, true); W.startSeizoen(c, null, rnd); } vol = vol && aantal(c) === 128; }
  check('drie volledige seizoenen: steeds 128 profs, save onder 400 KB', vol && max < 400000, max);
};
