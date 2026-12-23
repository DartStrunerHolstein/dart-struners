// Controle 21: Carrière – stap 4: WK, Premier League, World Series en WDF, het WK op het speelscherm, en seizoenen die al liepen.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check, startServer, req } = require('./hulp');
const W = require('../carriere-wereld');
const T = require('../carriere-tour');

const reeks = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fout = f => { try { f(); return ''; } catch (e) { return e.message; } };
const winst = (c, rnd, ja) => { const w = W.openWed(c), n = W.nodig(w.bo); return W.uitslag(c, w.id, { legs: ja ? [n, 0] : [0, n], bron: 'app' }, rnd).c; };
function begin(rnd, kaart, o) {
  let c = W.nieuw(Object.assign({ naam: 'Test Darter', land: 'NED', leeftijd: 30, hoe: 'zelf', niveau: 50, lengte: 'echt', seizoen: 'kort', jaar: 2027 }, o), rnd); W.kalenderAan(c);
  while (c.fase !== 'klaar') { if (W.openWed(c)) c = winst(c, rnd, kaart); else W.verder(c, rnd); }
  W.startSeizoen(c, null, rnd); return c;
}
const E = c => W.kalender(c)[c.ev], uniek = L => new Set(L).size === L.length, mijn = c => c.prijs[c.prijs.length - 1];
// Naar het eerstvolgende toernooi van een soort; onderweg alles overslaan of (win) winnen
function naar(c, rnd, s, win) { for (let i = 0; i < 300 && c.fase === 'tour'; i++) { W.tijd(c, rnd); if (c.fase !== 'tour' || E(c).soort === s) break; W.volgendToernooi(c, W.kan(c, E(c)) && (!!win || E(c).soort === 'pcf'), rnd); while (c.nu) c = winst(c, rnd, !!win); } return c; }
function speel(c, rnd, ja = () => true) { const L = []; W.volgendToernooi(c, true, rnd); while (c.nu) { const w = W.openWed(c); L.push(w); W.view(c); W.wereld(c); c = winst(c, rnd, ja(w)); } return { c, L }; }
const bos = L => L.map(w => w.bo).join();

module.exports = async function () {
  console.log('\nCarrière: WK');
  const pot = (s, n6) => T.SOORT[s].geld.reduce((q, g, i) => q + g * (i === 6 && n6 ? n6 : i ? 2 ** (i - 1) : 1), 0);
  check('prijzenpotten: WK 5 miljoen, World Series 100.000 en Finals 450.000, WDF-WK 146.000', [pot('wk'), pot('ws'), pot('wsf'), pot('lk', 16)].join() === '5000000,100000,450000,146000');
  check('spelers van buiten de Pro Tour: geen dubbele namen, land bekend', uniek(T.GAST.concat(T.PROFS).map(x => x.n)) && T.GAST.every(x => W.LANDEN[x.l]));
  let rnd = reeks(71), c = begin(rnd, true);
  check('het WK komt na de Finals en loopt door tot in januari', W.kalender(c).slice(-2).map(e => e.soort).join() === 'pcf,wk' && W.kalender(c).slice(-1)[0].tot.startsWith('2028-01'));
  let k = JSON.parse(JSON.stringify(c)); k = naar(k, rnd, 'wk');
  check('niets gewonnen: je speelt kwalificatie voor 4 plekken', W.majorVia(k, 'wk') === 'kwal' && W.view(k).tour.volgende.via === 'kwal');
  W.volgendToernooi(k, true, rnd); const kw = []; while (k.nu && k.nu.kwal) { const w = W.openWed(k); kw.push(w.bo + (w.sets ? 's' : '')); k = winst(k, rnd, true); }
  check('kwalificatie: 3 of 4 wedstrijden best of 11 in legs, daarna het hoofdtoernooi met sets', kw.length >= 3 && kw.length <= 4 && kw.every(x => x === '11') && W.openWed(k).ronde === 'Laatste 128' && W.openWed(k).sets === 5, kw);
  k = winst(k, rnd, false); check('eerste ronde verloren: 15.000 pond, en dan pas het einde van het seizoen', mijn(k).geld === 15000 && k.fase === 'einde' && k.balans.geld >= 15000);
  c = naar(c, rnd, 'wk', true); const top = W.ranglijst(c, 'oom').slice(0, 32).map(x => x.id);
  let r = speel(c, rnd); c = r.c;
  const D = c.schema.delen[1].ron, veld = D[0].p.flat().filter(x => typeof x === 'string');
  check('WK: 128 verschillende spelers', veld.length === 128 && uniek(veld));
  check('WK: de top 32 van de wereld ontloopt elkaar tot de laatste 32', [...Array(32).keys()].every(i => D[0].p.slice(i * 2, i * 2 + 2).flat().filter(x => top.includes(x)).length === 1));
  check('WK: best of 5, 5, 7, 7, 9, 11 en 13 sets, met de lange laatste set', bos(r.L) === '5,5,7,7,9,11,13' && r.L.every(w => w.sets === 5 && w.bs === 1), bos(r.L));
  check('wereldkampioen: 1 miljoen, telt voor de Order of Merit', mijn(c).geld === 1e6 && mijn(c).ronde === 'Winnaar' && c.evs.some(e => e.s === 'wk') && c.balans.plek === 1);
  check('de hele pot is verdeeld', c.evs.find(e => e.s === 'wk').p.reduce((q, ids, i) => q + ids.length * W.geldVan(c, 'wk', i), 0) === 5e6);

  console.log('\nCarrière: Premier League en World Series');
  W.volgendJaar(c, rnd); const wie = c.pl.wie, O = W.ranglijst(c, 'oom').map(x => x.id);
  check('acht spelers, met de top 4 van de wereld en jou erbij', wie.length === 8 && uniek(wie) && O.slice(0, 4).every(id => wie.includes(id)) && wie.includes(W.JIJ));
  c = naar(c, rnd, 'pl', true); const paren = []; let av = 0;
  while (E(c) && c.fase === 'tour' && c.pl.n < 8) { c = naar(c, rnd, 'pl'); const st = c.pl.n === 7 ? W.wereld(c).pl.L.map(x => x.n) : null; r = speel(c, rnd, w => w.ronde !== 'Finale' || av % 2 === 0); c = r.c; av++; const p = c.schema.delen[0].ron[0].p; if (st) check('elke achtste avond volgens de stand: 1 tegen 8, 4 tegen 5, 2 tegen 7, 3 tegen 6', p.map(q => [st.indexOf(W.naamVan(c, q[0])) + 1, st.indexOf(W.naamVan(c, q[1])) + 1].join('-')).join() === '1-8,4-5,2-7,3-6', p); else for (const q of p) paren.push(q.slice(0, 2).sort().join('/')); }
  check('zeven avonden lang in de kwartfinale telkens een ander', paren.length === 28 && uniek(paren), paren.length);
  const me = c.pl.st[W.JIJ]; check('punten: 5 voor winst, 3 voor de finale', me[0] === 4 * 5 + 4 * 3 && me[1] === 4, me);
  check('alle punten zijn uitgedeeld (12 per avond)', Object.values(c.pl.st).reduce((q, x) => q + x[0], 0) === 8 * 12);
  k = JSON.parse(JSON.stringify(c)); c = naar(c, rnd, 'plf'); r = speel(c, rnd); c = r.c;
  check('Finals: top 4, best of 19 en 21, winnaar 350.000', c.schema.delen[0].ron[0].n === 4 && bos(r.L) === '19,21' && mijn(c).geld === 350000);
  k.pl.st[W.JIJ] = [0, 0]; k = naar(k, rnd, 'plf'); check('laatste in de stand: geen Finals', E(k).soort === 'plf' && !W.kan(k, E(k)));
  W.volgendToernooi(k, false, rnd); check('wel prijzengeld voor je plaats: achtste, 80.000', mijn(k).ronde === 'Eindstand: 8e' && mijn(k).geld === 80000);
  c = naar(c, rnd, 'ws'); r = speel(c, rnd); c = r.c; const p = c.schema.delen[0].ron[0].p, ws = E => T.WS.find(x => x[0] === E)[3];
  check('World Series: 8 toppers tegen 8 spelers uit de regio', p.length === 8 && uniek(p.flatMap(q => q.slice(0, 2))) && p.every(q => (q[0] === W.JIJ || c.tour[q[0]]) && ws(c.schema.naam).includes((c.gast[q[1]] || c.spelers[q[1]] || c.ander[q[1]]).l)));
  check('winnaar: 12 punten op de World Series-lijst', W.ranglijst(c, 'ws')[0].id === W.JIJ && W.ranglijst(c, 'ws')[0].geld === 12);
  const oom = W.ranglijst(c, 'oom').find(x => x.id === W.JIJ).geld; c = naar(c, rnd, 'wsf'); check('geplaatst voor de Finals via de punten', W.view(c).tour.volgende.via === 'punten');
  r = speel(c, rnd); c = r.c; check('World Series Finals: 32 spelers, best of 11, 19, 19, 21 en 21, winnaar 100.000', uniek(c.schema.delen[1].ron[0].p.flatMap(q => q.slice(0, 2))) && c.schema.delen[1].ron[0].n === 32 && bos(r.L) === '11,19,19,21,21' && mijn(c).geld === 100000, bos(r.L));
  check('Premier League en World Series tellen niet voor de Order of Merit', W.ranglijst(c, 'oom').find(x => x.id === W.JIJ).geld <= oom && !c.evs.some(e => ['pl', 'plf', 'ws', 'wsf'].includes(e.s)));

  rnd = reeks(72); c = begin(rnd, true); check('nieuwe prof: geen Premier League of World Series', !W.kan(c, { soort: 'pl' }) && !W.kan(c, { soort: 'ws' }) && W.kan(c, { soort: 'wsf' }));
  check('inschrijven voor toernooien op uitnodiging kan niet, voor de WDF ook niet met een Tour Card', ['pl', 'ws', 'wsf', 'wk', 'wdf'].every(s => !!fout(() => W.inschrijven(c, { soort: s }, true))));
  // Een avond overslaan: je tegenstander heeft dan een vrije kwartfinale
  c.pl.wie[7] = W.JIJ; c.pl.loot[c.pl.loot.findIndex(id => !c.pl.wie.includes(id))] = W.JIJ; c.pl.st = Object.fromEntries(c.pl.wie.map(id => [id, [0, 0]]));
  c = naar(c, rnd, 'pl'); W.volgendToernooi(c, false, rnd); check('avond overslaan: gespeeld zonder jou, geen punten', c.pl.n === 1 && c.pl.st[W.JIJ][0] === 0 && Object.values(c.pl.st).reduce((q, x) => q + x[0], 0) === 12 && !c.nu); W.wereld(c);

  console.log('\nCarrière: WDF');
  rnd = reeks(73); c = begin(rnd, false); for (let i = 0; i < 2; i++) { W.tijd(c, rnd); W.volgendToernooi(c, false, rnd); } const tip = W.view(c).tour;
  check('zonder Tour Card: de Dutch Open komt als tip, de tijd stopt er alleen als je bent ingeschreven', W.kan(c, { soort: 'wdp' }) && tip.wdfTip.naam === 'Dutch Open' && tip.volgende.soort === 'ct');
  k = JSON.parse(JSON.stringify(c)); while (k.fase === 'tour') { W.tijd(k, rnd); if (k.fase === 'tour') W.volgendToernooi(k, false, rnd); } check('niet ingeschreven: geen enkel WDF-toernooi op je lijst, wel gespeeld', !k.prijs.length && k.klein.filter(e => T.SOORT[e.s].los === 'wdf').length === 5);
  W.inschrijven(c, { soort: 'wdf' }, true); check('alle vijf in één keer', c.in.length === 5);
  c = naar(c, rnd, 'wdp'); r = speel(c, rnd); c = r.c;
  check('Dutch Open: 64 spelers zonder Tour Card, 270 punten voor de winnaar', c.schema.delen[0].ron[0].n === 64 && r.L.length === 6 && c.schema.delen[0].ron[0].p.flatMap(q => q.slice(0, 2)).every(id => !c.tour[id]) && W.ranglijst(c, 'wdf')[0].geld === 270);
  c = naar(c, rnd, 'lk'); check('geplaatst voor het WDF-WK', W.view(c).tour.volgende.via === 'geplaatst');
  r = speel(c, rnd); c = r.c; const L = c.schema.delen[1].ron[0].p.flatMap(q => q.slice(0, 2)).filter(Boolean);
  check('WDF-WK: 48 spelers, sets, je begint in de tweede ronde, winnaar 50.000', L.length === 48 && uniek(L) && bos(r.L) === '5,5,7,9,11' && r.L.every(w => w.sets === 5) && mijn(c).geld === 50000, bos(r.L));
  while (c.fase === 'tour') { W.tijd(c, rnd); if (c.fase === 'tour') W.volgendToernooi(c, false, rnd); }
  check('WDF-geld telt niet voor de PDC, je plaats komt in je historie', c.balans.wdf === 1 && !c.balans.plek && (W.volgendJaar(c, rnd), c.hist.some(h => h.wat === 'WDF')));
  // Een van de beste twee van de Challenge Tour mag naar het echte WK
  rnd = reeks(74); c = begin(rnd, false); c = naar(c, rnd, 'wk', true); check('Challenge Tour gewonnen: naar het WK zonder Tour Card', c.fase === 'tour' && W.majorVia(c, 'wk') === 'ct' && W.kan(c, E(c)));
  r = speel(c, rnd, () => false); check('en je begint in de laatste 128', r.L.length === 1 && r.L[0].ronde === 'Laatste 128' && r.c.fase === 'einde');

  console.log('\nCarrière: overgang naar stap 4');
  // Een seizoen dat al liep vóór stap 4 (kv 4) houdt de oude kalender en de oude uitslagen
  for (const seizoen of ['kort', 'vol']) {
    rnd = reeks(75); c = begin(rnd, true, { seizoen }); const nieuw = W.kalender(c).length; Object.assign(c, { kv: 4 }); for (const x of ['pl', 'gast']) delete c[x]; delete c.los.ws; delete c.los.wdf; const oud = W.kalender(c);
    check(seizoen + ': lopend seizoen zonder de nieuwe toernooien, de Finals als laatste', oud.length === nieuw - (seizoen === 'kort' ? 19 : 36) && oud[oud.length - 1].soort === 'pcf' && !W.wereld(c).pl, [oud.length, nieuw]);
    for (let i = 0; i < 12; i++) { W.tijd(c, rnd); W.volgendToernooi(c, true, rnd); while (c.nu) c = winst(c, rnd, true); } for (const e of c.evs) delete e.d; const voor = JSON.stringify(W.ranglijst(c, 'oom')); W.view(c); W.wereld(c);
    W.tijd(c, rnd); const g = W.ranglijst(c, 'oom').find(x => x.id === W.JIJ).geld; W.volgendToernooi(c, true, rnd); while (c.nu) c = winst(c, rnd, true);
    check(seizoen + ': prijzengeld blijft staan en telt door', JSON.parse(voor).find(x => x.id === W.JIJ).geld <= g && W.ranglijst(c, 'oom').find(x => x.id === W.JIJ).geld >= g && c.evs.every(e => e.d > 0 && e.d < 340));
    check(seizoen + ': elke oude uitslag krijgt de dag van het juiste toernooi', c.evs.every(e => { const q = W.kalender(c)[e.i], dag = (Date.parse(q.van) - Date.parse(W.dagIn(2027, 105))) / 864e5 + 7; return q.soort === e.s && Math.abs(e.d - dag) < 1; }));
    while (c.fase === 'tour') { W.tijd(c, rnd); if (c.fase === 'tour') W.volgendToernooi(c, E(c).soort === 'pcf' && W.kan(c, E(c)), rnd); while (c.nu) c = winst(c, rnd, false); }
    const n = c.evs.length; W.volgendJaar(c, rnd); check(seizoen + ': daarna de nieuwe kalender, met behoud van uitslagen', c.kv === 5 && c.evs.length === n && ['wk', 'pl', 'ws', 'wdp', 'lk'].every(s => W.kalender(c).some(e => e.soort === s)));
    while (c.fase === 'tour') { W.tijd(c, rnd); if (c.fase === 'tour') W.volgendToernooi(c, false, rnd); }
    const Q = {}; for (const e of c.evs.filter(e => ['uk', 'wmp', 'gs', 'pcf'].includes(e.s))) (Q[e.s] = Q[e.s] || []).push(e.j); check(seizoen + ': elk toernooi telt precies twee jaar mee', Object.values(Q).every(j => j.join() === '2027,2028'), Q);
  }

  console.log('\nCarrière: de laatste set van het WK op het speelscherm');
  const app = fs.readFileSync(path.join(ROOT, 'public/app/03-scorebord.js'), 'utf8');
  const ctx = { S: { game: 501, dout: 1, single: { names: ['Ik', 'Computer'], bo: 5, sets: 5, bs: 1, mode: '1v1' }, results: {}, turns: {} }, openId: 'X', R: null, Math };
  vm.createContext(ctx); vm.runInContext(app.slice(app.indexOf('function isC(')) + '\n;Object.assign(this,{getO,setStand})', ctx);
  const st = t => { ctx.S.turns.X = { list: [...t].map((x, i) => ({ leg: i, side: +x, out: true })) }; return ctx.getO('X'); }, twee = '000111000111'; // 2 - 2 in sets
  check('gewone set: 3 – 2 is genoeg', st('00110').sa === 1);
  check('laatste set: 3 – 1 wint, 3 – 2 speelt door, 4 – 2 wint', st(twee + '0010').win === 0 && st(twee + '00110').win === null && st(twee + '001100').win === 0);
  check('laatste set: 5 – 4 speelt door, bij 5 – 5 beslist één leg', st(twee + '001101010').win === null && st(twee + '0011010101').win === null && st(twee + '00110101011').win === 1);
  ctx.S.single.bs = 0; check('zonder deze regel (andere majors): 3 – 2 wint', st(twee + '00110').win === 0);

  let s = await startServer(), pr;
  try { pr = (await req(s.url + '/api/spelers/nieuw', { method: 'POST', body: { naam: 'Karel Test', pin: '1234' } })).json; await new Promise(r => setTimeout(r, 600)); } finally { await s.stop(); }
  rnd = reeks(76); c = naar(begin(rnd, true, { lengte: 'kort' }), rnd, 'wk', true); W.volgendToernooi(c, true, rnd);
  fs.writeFileSync(path.join(s.data, 'carriere.json'), JSON.stringify({ list: { [pr.id]: { 1: { c } } } })); s = await startServer({ DATA_DIR: s.data });
  try {
    const w = W.openWed(c), j = (await req(s.url + '/api/carriere/speel', { method: 'POST', headers: { 'X-Speler-Id': pr.id, 'X-Speler-Token': pr.t }, body: { dev: 'abcdefghij' } })).json, S = (await req(s.url + '/api/s/' + j.sid + '/state')).json.S;
    const stuur = o => req(s.url + '/api/s/' + j.sid + '/carriere', { method: 'POST', headers: { 'X-Pin': j.code }, body: Object.assign({ mid: w.id, game: 501, dout: 1, bo: w.bo, sets: 5, legs: [2, 1], s: [] }, o) });
    check('via de server: WK-wedstrijd klaar met de lange laatste set, en alleen zo telt de uitslag', S.single.bs === 1 && S.single.sets === 5 && (await stuur({})).status === 400 && (await stuur({ bs: 1 })).status === 200);
  } finally { await s.stop(); }
};
