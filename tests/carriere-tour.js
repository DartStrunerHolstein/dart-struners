// Controle 11: Carrière – de Pro Tour (carriere-wereld.js, carriere-tour.js): seizoen, prijzengeld, ranglijsten, Tour Cards houden of
// verliezen, en het bijwerken van saves van vóór de Pro Tour.
'use strict';
const fs = require('fs');
const path = require('path');
const { check, startServer, req } = require('./hulp');
const W = require('../carriere-wereld');
const T = require('../carriere-tour');

const reeks = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const maak = (rnd, o) => W.nieuw(Object.assign({ naam: 'Test Darter', land: 'NED', leeftijd: 30, hoe: 'zelf', niveau: 50, lengte: 'echt', seizoen: 'kort', jaar: 2027 }, o), rnd);
const fout = f => { try { f(); return ''; } catch (e) { return e.message; } };
const winst = (c, rnd, ja) => { const w = W.openWed(c), n = W.nodig(w.bo); return W.uitslag(c, w.id, { legs: ja ? [n, 1] : [1, n], bron: 'app' }, rnd).c; };
function school(c, rnd, ja) { while (c.fase !== 'klaar') { if (W.openWed(c)) c = winst(c, rnd, ja); else W.verder(c, rnd); } return c; }
// Andere tours (European Tour) overslaan tot het volgende Players Championship of de Finals
const soort = c => W.kalender(c)[c.ev].soort;
const naarPc = (c, rnd) => { while (!['pc', 'pcf'].includes(soort(c))) W.volgendToernooi(c, false, rnd); };
const tel = (c, s) => W.kalender(c).filter(e => e.soort === s).length;
const soort1 = r => r.json.c.tour.volgende.soort;
const aantal = c => Object.keys(c.tour).length + (c.kaart ? 1 : 0);

module.exports = async function () {
  console.log('\nCarrière: Pro Tour');
  check('128 profs, zonder dubbele namen; 34 toernooien', T.PROFS.length === 128 && new Set(T.PROFS.map(x => x.n)).size === 128 && T.PC.length === 34 && T.PROFS.every(x => W.LANDEN[x.l]));
  check('prijzenpot Players Championship is 150.000 pond, Finals 750.000', ['pc', 'pcf'].map(k => T.SOORT[k].geld.reduce((s, g, i) => s + g * (i ? 2 ** (i - 1) : 1), 0)).join() === '150000,750000');
  let rnd = reeks(11), c = school(maak(rnd), rnd, true);
  check('seizoen pas na Q-School, en alleen met een keuze', !!fout(() => W.startSeizoen(maak(rnd), 'vol', rnd)) && !!fout(() => W.startSeizoen(Object.assign(JSON.parse(JSON.stringify(c)), { seizoen: null }), 'x', rnd)));
  W.startSeizoen(c, null, rnd);
  check('128 Tour Cards aan het begin van het seizoen, ook voor jou', aantal(c) === 128 && c.kaart && c.fase === 'tour');
  check('kort seizoen: 12 toernooien en de Finals, volledig: 34 en de Finals', tel(c, 'pc') === 12 && tel(c, 'pcf') === 1 && tel({ seizoen: 'vol' }, 'pc') === 34 && tel({ seizoen: 'vol' }, 'pcf') === 1);
  check('kort seizoen is ongeveer evenveel geld waard', Math.abs(W.geldVan(c, 'pc', 0) * 12 - 15000 * 34) < 1000);
  W.volgendToernooi(c, true, rnd);
  const veld = c.nu.over;
  check('veld van 128 zonder dubbele, jij doet mee', veld.length === 128 && new Set(veld).size === 128 && veld.includes(W.JIJ));
  const top = W.ranglijst(c, 'pro').slice(0, 32).map(x => x.id);
  check('de 32 geplaatste spelers ontlopen elkaar tot de laatste 32', [...Array(32).keys()].every(i => veld.slice(i * 4, i * 4 + 4).filter(x => top.includes(x)).length === 1));
  check('volgend toernooi kan niet met een open wedstrijd', !!fout(() => W.volgendToernooi(c, false, rnd)));
  const bos = []; while (c.nu) { bos.push(W.openWed(c).bo); c = winst(c, rnd, true); }
  check('formaat: 5 keer best of 11, dan 13 en 15', bos.join() === '11,11,11,11,11,13,15', bos);
  check('winnaar krijgt het volle prijzengeld en staat 1e', c.prijs[0].ronde === 'Winnaar' && c.prijs[0].geld === W.geldVan(c, 'pc', 0) && W.ranglijst(c, 'oom')[0].id === W.JIJ && W.ranglijst(c, 'oom')[0].geld === c.prijs[0].geld);
  const laatste = c.wed[c.wed.length - 1].id, vb = W.uitslag(c, laatste, { legs: [3, 8] }, rnd).c;
  check('finale verbeteren naar verlies: tweede prijs, niet dubbel', vb.prijs.length === 1 && vb.prijs[0].ronde === 'Finale' && vb.prijs[0].geld === W.geldVan(vb, 'pc', 1) && vb.evs.length === 1);
  naarPc(c, rnd); const ev1 = c.ev; W.volgendToernooi(c, true, rnd); c = winst(c, rnd, false);
  check('verlies in de eerste ronde: geen prijzengeld, toernooi uitgespeeld', c.prijs[1].geld === 0 && c.prijs[1].ronde === 'Laatste 128' && !c.nu && c.ev > ev1);
  naarPc(c, rnd); const ev2 = c.ev; W.volgendToernooi(c, false, rnd);
  check('overslaan: gespeeld zonder jou', c.prijs.length === 2 && c.ev > ev2 && !c.evs.find(e => e.i === ev2).p.flat().includes(W.JIJ));
  while (soort(c) !== 'pcf') W.volgendToernooi(c, false, rnd);
  check('Finals sla je niet over als je geplaatst bent', !!fout(() => W.volgendToernooi(c, false, rnd)));
  W.volgendToernooi(c, true, rnd);
  check('Finals: de top 64 van het seizoen', c.nu.over.length === 64 && W.openWed(c).ronde === 'Laatste 64');
  c = winst(c, rnd, false);
  check('na de Finals komt het WK', soort(c) === 'wk'); W.volgendToernooi(c, false, rnd);
  check('einde seizoen: kaart gehouden', c.fase === 'einde' && c.balans.houdt && c.balans.plek > 0);
  const geld = W.ranglijst(c, 'oom').find(x => x.id === W.JIJ).geld;
  W.volgendJaar(c, rnd);
  check('volgend jaar met kaart: meteen het seizoen in, Order of Merit telt door', c.jaar === 2028 && c.fase === 'tour' && aantal(c) === 128 && !W.openWed(c) && W.ranglijst(c, 'oom').find(x => x.id === W.JIJ).geld === geld);
  check('dit seizoen begint weer op nul', W.ranglijst(c, 'pc').every(x => x.geld === 0));
  while (c.fase === 'tour') W.volgendToernooi(c, false, rnd);
  c.kaart.tot = 2029; // een jaar langer, om te zien dat het geld vervalt
  W.volgendJaar(c, rnd); while (c.fase === 'tour') W.volgendToernooi(c, false, rnd);
  check('na twee jaar is het geld van 2027 vervallen', W.ranglijst(c, 'oom').find(x => x.id === W.JIJ).geld === 0);
  check('buiten de top 64 en kaart verlopen: Tour Card kwijt', c.balans.houdt === false);
  W.volgendJaar(c, rnd);
  check('daarna Q-School, meteen in de Final Stage', !c.kaart && c.fase === 'final' && c.veld.includes(W.JIJ) && c.veld.length === 128);
  c = school(c, rnd, false); W.volgendJaar(c, rnd);
  check('zonder kaart: seizoen zonder jou gespeeld, dan weer Q-School vanaf de First Stage', c.fase === 'first' && !!W.openWed(c) && c.evs.some(e => e.j === c.jaar - 1));
  check('save blijft klein genoeg (onder 250 KB)', JSON.stringify(c).length < 250000, JSON.stringify(c).length);

  console.log('\nCarrière: pensioen en nieuw talent');
  rnd = reeks(21); c = maak(rnd); const begin = new Set(T.PROFS.map(x => x.n)); let vol = true, gelijk = true, dubbel = false, sterk = [];
  for (let j = 0; j < 20; j++) {
    c = school(c, rnd, false); W.volgendJaar(c, rnd);
    const A = [c.tour, c.spelers, c.ander].flatMap(m => Object.values(m)); vol = vol && Object.keys(c.spelers).length === 415; gelijk = gelijk && c.nieuws.weg.length === c.nieuws.talent.length;
    dubbel = dubbel || new Set(A.map(x => x.n)).size !== A.length || c.gestopt.some(g => A.some(x => x.n === g.n));
    if (j % 5 === 4) sterk.push(Object.values(c.tour).map(x => x.r).sort((a, b) => b - a).slice(0, 64));
  }
  const nu = Object.values(c.tour);
  check('na 20 jaar is minstens de helft van de profs vervangen', nu.filter(x => begin.has(x.n)).length < 64 && c.gestopt.length > 40, nu.filter(x => begin.has(x.n)).length + ' over, ' + c.gestopt.length + ' gestopt');
  check('voor elke gestopte prof een nieuw talent, veld altijd vol', gelijk && vol);
  check('geen dubbele namen, gestopte spelers komen niet terug', !dubbel);
  check('niveau blijft gelijk: nummer 1 tussen 92 en 101, nummer 64 tussen 80 en 90', sterk.every(s => s[0] >= 92 && s[0] <= 101 && s[63] >= 80 && s[63] <= 90), sterk.map(s => s[0] + '/' + s[63]).join(' '));
  check('niemand jonger dan 38 stopt', c.gestopt.every(g => !g.lt || g.lt >= 38));
  check('jong talent haalt de Pro Tour', nu.some(x => x.top), nu.filter(x => x.top).length);
  check('save blijft klein genoeg na 20 jaar', JSON.stringify(c).length < 250000, JSON.stringify(c).length);

  console.log('\nCarrière: saves van vóór de Pro Tour');
  // Een save zoals versie 1 hem opsloeg: zonder dartwereld
  const oud = school(maak(rnd), rnd, true); for (const k of ['tour', 'ander', 'evs', 'prijs', 'seizoen', 'anr', 'terug']) delete oud[k]; oud.v = 1;
  const wed = JSON.stringify(oud.wed), s0 = await startServer();
  const pr = (await req(s0.url + '/api/spelers/nieuw', { method: 'POST', body: { naam: 'Karel Test', pin: '1234' } })).json;
  const post = (p, body) => req(s0.url + '/api/carriere' + p, { method: 'POST', body, headers: { 'X-Speler-Id': pr.id, 'X-Speler-Token': pr.t } });
  try {
    W.migreer(oud, rnd);
    check('oude save: wedstrijden en kaart blijven, dartwereld erbij', oud.v === 2 && JSON.stringify(oud.wed) === wed && !!oud.kaart && Object.keys(oud.tour).length > 60);
    check('twee keer bijwerken verandert niets', W.migreer(oud, rnd) === false);
    W.startSeizoen(oud, 'vol', rnd); check('oude save kan de Pro Tour op', aantal(oud) === 128 && tel(oud, 'pc') === 34);
    let r = await post('/nieuw', { naam: 'Karel', land: 'NED', leeftijd: 30, hoe: 'zelf', niveau: 50, lengte: 'kort', seizoen: 'kort' });
    for (let i = 0; i < 60 && r.json.c.fase !== 'klaar'; i++) r = r.json.c.open ? await post('/uitslag', { id: r.json.c.open.id, legs: [Math.ceil(r.json.c.open.bo / 2), 0] }) : await post('/verder', {});
    check('via de server: Tour Card gehaald', !!(r.json.c && r.json.c.kaart), r.json.error);
    r = await post('/seizoen', {}); check('seizoen gestart via de server', soort1(r) === 'pc' && r.json.c.tour.volgende.mag);
    const e0 = r.json.c.tour.nr; r = await post('/toernooi', { mee: false, ev: e0 }); const e1 = r.json.c.tour.nr;
    check('dubbel tikken slaat maar één toernooi over', r.json.c.tour.no === 2 && (await post('/toernooi', { mee: false, ev: e0 })).status === 400);
    let ev = e1; while (soort1(r) !== 'pc') { r = await post('/toernooi', { mee: false, ev }); ev = r.json.c.tour.nr; }
    r = await post('/toernooi', { mee: true, ev }); check('meedoen zet een wedstrijd klaar', r.json.c.open.fase === 'tour' && r.json.c.open.bo === 7);
    r = await req(s0.url + '/api/carriere/wereld', { headers: { 'X-Speler-Id': pr.id, 'X-Speler-Token': pr.t } });
    check('ranglijsten, spelers en kalender op te halen', ['oom', 'pro', 'pc'].every(k => r.json.lijsten.some(x => x.k === k)) && r.json.spelers.length === 128 && r.json.kalender.filter(e => e.soort === 'pc').length === 12 && r.json.kalender[0].klaar);
    check('dartwereld niet zonder profiel', (await req(s0.url + '/api/carriere/wereld')).status === 401);
  } finally { await s0.stop(); }
};
