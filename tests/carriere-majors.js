// Controle 19: Carrière – de zes majors (stap 3b): veld, formaat, prijzengeld, sets, twee legs verschil, groepen, en seizoenen die al liepen.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check, startServer, req } = require('./hulp');
const W = require('../carriere-wereld');
const T = require('../carriere-tour');

const reeks = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const maak = (rnd, o) => W.nieuw(Object.assign({ naam: 'Test Darter', land: 'NED', leeftijd: 30, hoe: 'zelf', niveau: 50, lengte: 'echt', seizoen: 'kort', jaar: 2027 }, o), rnd);
const fout = f => { try { f(); return ''; } catch (e) { return e.message; } };
const winst = (c, rnd, ja) => { const w = W.openWed(c), n = W.nodig(w.bo); return W.uitslag(c, w.id, { legs: ja ? [n, 0] : [0, n], bron: 'app' }, rnd).c; };
function prof(rnd, o) { let c = maak(rnd, o); while (c.fase !== 'klaar') { if (W.openWed(c)) c = winst(c, rnd, true); else W.verder(c, rnd); } W.startSeizoen(c, null, rnd); return c; }
const E = c => W.kalender(c)[c.ev], M = ['wm', 'uk', 'wmp', 'wgp', 'ek', 'gs'];
const naar = (c, rnd, s) => { while (E(c).soort !== s) { const pc = E(c).soort === 'pc' || E(c).soort === 'et'; W.volgendToernooi(c, pc, rnd); while (c.nu) c = winst(c, rnd, true); } return c; };
// Speel een major helemaal uit en onthoud onderweg de rondes en formaten
function speel(c, rnd, verlies) { const L = []; W.volgendToernooi(c, true, rnd); while (c.nu) { const w = W.openWed(c); L.push(w); W.view(c); W.wereld(c); c = winst(c, rnd, w.ronde !== verlies); } return { c, L }; }
const bos = L => L.map(w => w.bo).join();

module.exports = async function () {
  console.log('\nCarrière: majors');
  const K = W.kalender({ seizoen: 'vol' }).map(e => e.soort);
  check('vijf majors in elk seizoen, de World Masters pas als er een ranglijst van vorig jaar is', M.slice(1).every(s => K.filter(x => x === s).length === 1) && !K.includes('wm') && W.kalender({ seizoen: 'kort', evs: [1] })[2].soort === 'wm');
  let rnd = reeks(51), c = prof(rnd);
  c = naar(c, rnd, 'uk'); const veldUk = () => c.nu.over.concat(...c.nu.wacht);
  W.volgendToernooi(c, true, rnd);
  check('UK Open: als topper stroom je in ronde 4 in', W.openWed(c).ronde === 'Ronde 4' && W.openWed(c).bo === 19 && new Set(veldUk()).size === 64);
  let n = []; while (c.nu) { n.push(W.openWed(c).ronde); check('UK Open: loting is nog onbekend na ' + W.openWed(c).ronde, W.view(c).hierna === null); c = winst(c, rnd, true); }
  check('UK Open: ronde 4 tot en met 6, kwartfinale, halve finale en finale', n.join() === 'Ronde 4,Ronde 5,Ronde 6,Kwartfinale,Halve finale,Finale', n);
  const pot = s => { const e = c.evs.find(x => x.s === s); return e.p.reduce((q, ids, k) => q + ids.length * W.geldVan(c, s, k), 0); };
  check('UK Open: winnaar 120.000, de hele pot is 750.000', c.prijs[c.prijs.length - 1].geld === 120000 && pot('uk') === 750000, pot('uk'));

  c = naar(c, rnd, 'wmp'); let r = speel(c, rnd); c = r.c;
  check('World Matchplay: 32 spelers, best of 19, 21, 31, 33 en 35 met twee legs verschil, pot 1 miljoen', bos(r.L) === '19,21,31,33,35' && r.L.every(w => w.tm === 1) && pot('wmp') === 1e6, bos(r.L));
  const R = c.schema.delen[0].ron.flatMap(x => x.p);
  check('World Matchplay: niemand wint met één leg verschil, behalve na 3 extra legs', R.every(p => W.uitslagKlaar([p[2], p[3]], { bo: r.L[Math.log2(32 / c.schema.delen[0].ron.find(q => q.p.includes(p)).n)].bo, tm: 1 }) && Math.abs(p[2] - p[3]) >= 1));
  const w0 = { bo: 19, tm: 1 }, ok = (...l) => !fout(() => W.legsOk(l, 19, w0));
  check('uitslag met twee verschil: wat wel en niet kan', ok(10, 8) && ok(11, 9) && ok(13, 11) && ok(13, 12) && ok(3, 10) && !ok(10, 9) && !ok(11, 8) && !ok(12, 11) && !ok(14, 12) && !ok(13, 10));

  c = naar(c, rnd, 'wgp'); r = speel(c, rnd); c = r.c;
  check('World Grand Prix: sets (best of 5 legs), best of 3, 5, 5, 9 en 11 sets', bos(r.L) === '3,5,5,9,11' && r.L.every(w => w.sets === 5) && pot('wgp') === 750000, bos(r.L));
  check('uitslag in sets: 2 – 1 kan, 3 – 1 niet bij best of 3', !fout(() => W.legsOk([2, 1], 3, { sets: 5 })) && /sets/.test(fout(() => W.legsOk([3, 1], 3, { sets: 5 }))));
  c = naar(c, rnd, 'ek'); const top = W.ranglijst(c, 'et').slice(0, 32).map(x => x.id).sort().join(); r = speel(c, rnd); c = r.c;
  check('European Championship: precies de top 32 van de European Tour', c.schema.delen[0].ron[0].p.flat().filter(x => typeof x === 'string').sort().join() === top && bos(r.L) === '11,19,19,21,21' && pot('ek') === 750000, bos(r.L));

  c = naar(c, rnd, 'gs'); W.volgendToernooi(c, true, rnd); const G = c.nu.groep;
  check('Grand Slam: 48 spelers in 16 groepen van drie, elk met een geplaatste speler', G.length === 16 && new Set(G.flat()).size === 48 && G.every(g => g.length === 3 && g.every(Boolean)));
  const g0 = W.view(c).tour.groep; check('Grand Slam: je ziet je eigen groep', g0.length === 3 && g0.filter(x => x.jij).length === 1);
  n = []; const kopie = JSON.parse(JSON.stringify(c)); while (c.nu) { n.push(W.openWed(c).bo); c = winst(c, rnd, true); }
  check('Grand Slam: twee groepswedstrijden (best of 9), daarna 19, 31, 31 en 31, pot 1 miljoen', n.join() === '9,9,19,31,31,31' && pot('gs') === 1e6, [n.join(), pot('gs')]);
  c = kopie; while (c.nu) c = winst(c, rnd, false);
  check('Grand Slam: twee keer verliezen is laatste in de groep, 5.000 pond', c.prijs[c.prijs.length - 1].ronde === 'Groepsfase' && c.prijs[c.prijs.length - 1].geld === 5000 && pot('gs') === 1e6);
  check('een major telt voor de Order of Merit, niet voor de ProTour', W.ranglijst(c, 'oom')[0].id === W.JIJ && W.ranglijst(c, 'oom')[0].geld - W.ranglijst(c, 'pro').find(x => x.id === W.JIJ).geld >= 120000 + 225000 + 150000 + 150000);
  check('inschrijven voor een major hoeft niet en kan niet', !!fout(() => W.inschrijven(c, { soort: 'uk' }, true)));

  while (c.fase === 'tour') { W.volgendToernooi(c, W.kan(c, E(c)), rnd); while (c.nu) c = winst(c, rnd, false); }
  W.volgendJaar(c, rnd); c = naar(c, rnd, 'wm');
  check('tweede seizoen: World Masters op de ranglijst van vorig jaar', c.jaar === 2028 && W.majorVia(c, 'wm') === 'geplaatst');
  r = speel(c, rnd); c = r.c;
  check('World Masters: sets (best of 3 legs), best of 5, 7, 7, 9 en 11 sets, pot 500.000', bos(r.L) === '5,7,7,9,11' && r.L.every(w => w.sets === 3) && pot('wm') === 500000, [bos(r.L), pot('wm')]);
  check('World Masters: 32 spelers na een voorronde van 64', c.schema.delen[0].ron[0].n === 64 && c.schema.delen[1].ron[0].n === 32 && new Set(c.schema.delen[1].ron[0].p.flat().filter(x => typeof x === 'string')).size === 32);

  // Niet geplaatst: de major wordt vanzelf gespeeld, en kwalificatie voor de Grand Slam mag altijd
  rnd = reeks(52); c = prof(rnd, { lengte: 'kort' }); let mis = 0, seen = {};
  while (c.fase === 'tour') { const s = E(c).soort, kan = W.kan(c, E(c)); if (M.includes(s)) { seen[s] = W.majorVia(c, s); if (!kan) mis++; } W.volgendToernooi(c, s !== 'pcf' && kan && ['uk', 'gs'].includes(s), rnd); while (c.nu) c = winst(c, rnd, false); }
  check('zonder uitslagen: geen Matchplay, Grand Prix of EK, wel de UK Open en kwalificatie voor de Grand Slam', mis === 0 && /^uk[12]$/.test(seen.uk) && seen.gs === 'kwal' && !seen.wmp && !seen.wgp && !seen.ek && c.evs.filter(e => M.includes(e.s)).length === 5, seen);
  check('elke major heeft een volledig veld zonder dubbele spelers', c.evs.filter(e => M.includes(e.s)).every(e => { const a = e.p.flat(); return new Set(a).size === a.length && a.every(Boolean) && a.length >= 32; }));

  // Een seizoen dat al liep vóór stap 3b (kv 3) houdt de oude kalender
  rnd = reeks(53); c = prof(rnd); Object.assign(c, { kv: 3, ev: 0, evs: [], klein: [], prijs: [] }); delete c.wm;
  check('lopend seizoen: geen majors ertussen', !W.kalender(c).some(e => M.includes(e.soort)));
  W.view(c); W.wereld(c); while (c.fase === 'tour') { W.volgendToernooi(c, W.kan(c, E(c)), rnd); while (c.nu) c = winst(c, rnd, false); }
  W.volgendJaar(c, rnd); if (c.fase !== 'tour') { while (c.fase !== 'klaar') { if (W.openWed(c)) c = winst(c, rnd, true); else W.verder(c, rnd); } W.startSeizoen(c, null, rnd); }
  check('volgend seizoen: alle zes', M.every(s => W.kalender(c).some(e => e.soort === s)));

  console.log('\nCarrière: wedstrijd met sets op het speelscherm');
  const app = fs.readFileSync(path.join(ROOT, 'public/app/03-scorebord.js'), 'utf8');
  const ctx = { S: { game: 501, dout: 1, single: { names: ['Ik', 'Computer'], bo: 3, sets: 5, mode: '1v1' }, results: { X: { a: 0, b: 1, sa: 0, sb: 0 } }, turns: { X: { a: 0, b: 1, first: 0, list: [] } } }, openId: 'X', R: null, Math, isC: () => false };
  vm.createContext(ctx); vm.runInContext(app.slice(app.indexOf('function isC(')).replace(/^function isC.*\n/, '') + '\n;Object.assign(this,{getO,live,legNr})', ctx);
  const X = () => ctx.live('X'), leg = kant => { const l = X(); ctx.S.turns.X.list.push({ leg: l.leg, side: l.cur, score: 60, bust: false }); if (X().cur !== kant) ctx.S.turns.X.list.push({ leg: l.leg, side: X().cur, score: 60, bust: false }); ctx.S.turns.X.list.push({ leg: l.leg, side: kant, score: X().rem[kant], bust: false, out: true }); ctx.S.results.X[kant ? 'sb' : 'sa']++; };
  const begin = []; for (const k of [0, 1, 0, 1, 1]) { begin.push(X().cur); leg(k); }
  check('in een set begint om de beurt een ander', begin.join('') === '01010', begin);
  check('set van vijf legs: 2 – 3 in legs is 0 – 1 in sets', X().o.sa === 0 && X().o.sb === 1 && X().o.z.l.join() === '0,0' && ctx.legNr(X()) === 'set 2, leg 1');
  check('wie de vorige set niet begon, begint de volgende', X().cur === 1);
  for (let i = 0; i < 3; i++) leg(0); check('gelijk in sets: nog niet klaar', X().o.sa === 1 && X().o.win === null && X().cur === 0);
  for (let i = 0; i < 3; i++) leg(0); check('twee sets: gewonnen', X().o.win === 0 && X().o.sa === 2);
  ctx.S.turns.X.list.pop(); ctx.S.results.X.sa--; check('laatste pijl terug: de wedstrijd is weer open op dezelfde stand', X().o.win === null && X().o.z.l.join() === '2,0');
  Object.assign(ctx.S.single, { bo: 19, sets: 0, tm: 1 }); const stand = (a, b) => { ctx.S.results.X = { a: 0, b: 1, sa: a, sb: b }; return ctx.getO('X').win; };
  check('twee legs verschil: 10 – 9 speelt door, 11 – 9 en 13 – 12 is klaar', stand(10, 9) === null && stand(11, 9) === 0 && stand(12, 12) === null && stand(12, 13) === 1);

  // De carrière staat al halverwege: eerst een profiel maken, dan dezelfde datamap met de carrière erin opnieuw starten
  let s = await startServer(), pr;
  try { pr = (await req(s.url + '/api/spelers/nieuw', { method: 'POST', body: { naam: 'Karel Test', pin: '1234' } })).json; await new Promise(r => setTimeout(r, 600)); } finally { await s.stop(); }
  const headers = { 'X-Speler-Id': pr.id, 'X-Speler-Token': pr.t };
  rnd = reeks(54); c = naar(prof(rnd, { lengte: 'kort' }), rnd, 'wgp'); W.volgendToernooi(c, true, rnd); W.kalenderAan(c);
  fs.writeFileSync(path.join(s.data, 'carriere.json'), JSON.stringify({ list: { [pr.id]: { 1: { c } } } }));
  s = await startServer({ DATA_DIR: s.data });
  try {
    const w = W.openWed(c), j = (await req(s.url + '/api/carriere/speel', { method: 'POST', headers, body: { dev: 'abcdefghij' } })).json, S = (await req(s.url + '/api/s/' + j.sid + '/state')).json.S;
    check('via de server: een wedstrijd met sets staat klaar', S.single.sets === 5 && S.single.bo === 3 && S.carr.mid === w.id);
    const stuur = o => req(s.url + '/api/s/' + j.sid + '/carriere', { method: 'POST', headers: { 'X-Pin': j.code }, body: Object.assign({ mid: w.id, game: 501, dout: 1, bo: 3, legs: [2, 1], s: [] }, o) });
    check('uitslag zonder sets wordt geweigerd, met sets telt hij', (await stuur({})).status === 400 && (await stuur({ sets: 5 })).status === 200);
  } finally { await s.stop(); }
};
