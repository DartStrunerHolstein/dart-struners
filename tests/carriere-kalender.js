// Controle 16: Carrière – de kalender: datums, inschrijven, de tijd die doorloopt en het seintje op de dag zelf.
'use strict';
const { check, startServer, req } = require('./hulp');
const W = require('../carriere-wereld');

const reeks = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fout = f => { try { f(); return ''; } catch (e) { return e.message; } };
const speel = (c, rnd, ja) => { const w = W.openWed(c), n = W.nodig(w.bo); return W.uitslag(c, w.id, { legs: ja ? [n, 0] : [0, n], bron: 'app' }, rnd).c; };
function prof(rnd, o, kaart = true) {
  let c = W.nieuw(Object.assign({ naam: 'Test Darter', land: 'NED', leeftijd: 30, hoe: 'zelf', niveau: 50, lengte: 'kort', seizoen: 'kort', jaar: 2027 }, o), rnd); W.kalenderAan(c);
  while (c.fase !== 'klaar') { if (W.openWed(c)) c = speel(c, rnd, kaart); else W.verder(c, rnd); }
  W.startSeizoen(c, null, rnd); return c;
}

module.exports = async function () {
  console.log('\nCarrière: kalender en inschrijven');
  const wd = d => new Date(d).getUTCDay(), J = [2026, 2027, 2028, 2031, 2032, 2036].map(jaar => W.kalender({ jaar, kv: 3 }));
  check('datums staan op volgorde, elk jaar dezelfde weekdag', J.every(K => K.every((e, i) => (!i || e.van >= K[i - 1].van) && e.tot >= e.van && wd(e.van) === wd(J[0][i].van))));
  check('de echte datums van 2026: eerste Players Championship op 9 februari', J[0].find(e => e.soort === 'pc').van === '2026-02-09');

  let rnd = reeks(5), c = prof(rnd), K = W.kalender(c), v = () => W.view(c).tour;
  check('begin van het seizoen: januari, nog niets gespeeld en nergens ingeschreven', c.ev === 0 && c.vd.slice(0, 7) === '2027-01' && !c.in.length && !v().vandaag && v().volgende.soort === 'pc' && !v().volgende.in);
  const i1 = v().volgende.i; W.inschrijven(c, { i: i1 }, true); check('inschrijven voor één toernooi', c.in.join() === String(i1) && v().volgende.in);
  W.inschrijven(c, { soort: 'et' }, true); check('alles van een soort in één keer', c.in.length === 1 + K.filter(e => e.soort === 'et').length);
  W.inschrijven(c, { soort: 'et' }, false); check('en weer afmelden', c.in.join() === String(i1));
  check('niet voor een tour waar je niet aan mee mag, en niet voor de Finals', !!fout(() => W.inschrijven(c, { soort: 'ct' }, true)) && !!fout(() => W.inschrijven(c, { i: K.length - 1 }, true)));
  W.tijd(c, rnd); check('verder: stopt op de dag van je toernooi; wat ervoor kwam is gespeeld', c.vd === K[i1].van && v().vandaag && c.ev === i1 && c.klein.length === i1);
  const vd = c.vd; W.tijd(c, rnd); check('nog eens verder slaat het toernooi niet over', c.vd === vd && c.ev === i1);
  W.volgendToernooi(c, true, rnd); check('tijdens een toernooi staat de tijd stil', !!fout(() => W.tijd(c, rnd)));
  c = speel(c, rnd, false); check('na afloop loopt de rest pas door als jij verder gaat', c.ev === i1 + 1 && c.vd === vd && c.laatst.jij);
  W.inschrijven(c, { soort: 'pc' }, true); const n = c.in.length, w = c.wed[c.wed.length - 1];
  c = W.uitslag(c, w.id, { legs: [W.nodig(w.bo), 0] }, rnd).c; check('uitslag verbeteren: je inschrijvingen blijven staan', c.in.length === n && c.nu);
  while (c.nu) c = speel(c, rnd, false);
  let gemist = 0, ok = true; while (c.fase === 'tour') { W.tijd(c, rnd); if (c.fase !== 'tour') break; const E = W.kalender(c)[c.ev]; ok = ok && c.vd === E.van; if (!c.in.includes(c.ev)) gemist++; if (W.kan(c, E)) { W.volgendToernooi(c, false, rnd); } else W.volgendToernooi(c, false, rnd); }
  check('niet ingeschreven: de kalender stopt toch op de dag zelf', ok && gemist >= 4 && c.fase === 'einde', gemist);
  W.volgendJaar(c, rnd); check('nieuw seizoen: datum en inschrijvingen beginnen opnieuw', !c.vd.startsWith('2027') && !c.in.length);

  // Zonder Tour Card: alleen de Challenge Tour, daarna loopt het jaar vanzelf uit
  rnd = reeks(8); c = prof(rnd, {}, false); let d = 0;
  while (c.fase === 'tour' && d++ < 60) { W.tijd(c, rnd); if (c.fase === 'tour') { W.volgendToernooi(c, true, rnd); while (c.nu) c = speel(c, rnd, false); } if (c.fase === 'tour' && !W.view(c).tour.volgende) break; }
  check('na je laatste toernooi van het jaar kun je naar het eind van het seizoen', c.fase === 'tour' && c.prijs.length === 8 && (W.tijd(c, rnd), c.fase === 'einde'), c.prijs.length);

  // Een seizoen dat al liep vóór de kalender
  rnd = reeks(6); c = prof(rnd); delete c.vd; delete c.in; while (W.kalender(c)[c.ev].soort !== 'pc') W.volgendToernooi(c, false, rnd); W.volgendToernooi(c, true, rnd); const id = W.openWed(c).id, geld = JSON.stringify(c.los);
  W.kalenderAan(c); check('lopend seizoen van vóór de kalender: wedstrijd en geld blijven, de datum past erbij', W.openWed(c).id === id && JSON.stringify(c.los) === geld && c.vd >= W.kalender(c)[c.ev].van && !W.kalenderAan(c));
  while (c.nu) c = speel(c, rnd, true); W.tijd(c, rnd); check('en daarna gewoon verder met de kalender', c.fase === 'tour' && W.view(c).tour.vandaag);

  const s = await startServer();
  try {
    const pr = (await req(s.url + '/api/spelers/nieuw', { method: 'POST', body: { naam: 'Karel Test', pin: '1234' } })).json, headers = { 'X-Speler-Id': pr.id, 'X-Speler-Token': pr.t };
    const post = (p, body) => req(s.url + '/api/carriere' + p, { method: 'POST', body, headers }), wereld = async () => (await req(s.url + '/api/carriere/wereld', { headers })).json;
    let r = await post('/nieuw', { naam: 'Karel', land: 'NED', leeftijd: 30, hoe: 'zelf', niveau: 50, lengte: 'kort', seizoen: 'kort' });
    let q = await wereld(); check('Q-School staat ook in de kalender', q.qs.length === 7 && q.qs[0].nu === 1 && q.vandaag === q.qs[0].van);
    for (let i = 0; i < 60 && r.json.c.fase !== 'klaar'; i++) r = r.json.c.open ? await post('/uitslag', { id: r.json.c.open.id, legs: [Math.ceil(r.json.c.open.bo / 2), 0] }) : await post('/verder', {});
    r = await post('/seizoen', {}); const t = r.json.c.tour, jaar = r.json.c.jaar;
    r = await post('/inschrijven', { jaar, soort: 'pc', aan: true }); q = await wereld();
    check('via de server: ingeschreven voor alle Players Championships', r.json.c.tour.in.length === 12 && q.kalender.filter(e => e.in).every(e => e.soort === 'pc'));
    const a = await post('/tijd', { ev: t.nr, datum: t.datum }), b = await post('/tijd', { ev: t.nr, datum: t.datum });
    check('verder gaat één keer, ook bij dubbel tikken', a.json.c.tour.vandaag && a.json.c.tour.volgende.in && b.status === 400);
    check('inschrijven voor een vorig seizoen kan niet', (await post('/inschrijven', { jaar: jaar - 1, soort: 'pc', aan: true })).status === 400);
  } finally { await s.stop(); }
};
