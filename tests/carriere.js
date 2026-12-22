// Controle 10: Carrière – spelregels van Q-School (carriere-wereld.js), de koppeling met de wedstrijd (carriere.js)
// en de sterkte van de computertegenstander (public/app/22-carriere.js).
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check, startServer, req } = require('./hulp');
const W = require('../carriere-wereld');

// Vaste reeks 'toevalsgetallen', zodat de controle elke keer hetzelfde doet
const reeks = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const maak = (rnd, o) => W.nieuw(Object.assign({ naam: 'Test Darter', land: 'NED', leeftijd: 30, hoe: 'zelf', niveau: 50, lengte: 'echt', jaar: 2027 }, o), rnd);
const fout = f => { try { f(); return ''; } catch (e) { return e.message; } };
function speelUit(c, rnd, winst) {
  for (let i = 0; i < 300 && c.fase !== 'klaar'; i++) {
    const w = W.openWed(c); if (!w) { W.verder(c, rnd); continue; }
    const n = W.nodig(w.bo); c = W.uitslag(c, w.id, { legs: winst(c) ? [n, 1] : [1, n], bron: 'app' }, rnd).c;
  }
  return c;
}

module.exports = async function () {
  console.log('\nCarrière: Q-School');
  let rnd = reeks(1), c = maak(rnd), w = W.openWed(c);
  check('begint op European Q-School, First Stage dag 1', c.school === 'eu' && c.fase === 'first' && c.dag === 1);
  check('Engelse darter speelt UK Q-School', maak(rnd, { land: 'ENG' }).school === 'uk');
  check('veld: 383 tegenstanders en 32 direct geplaatst voor de Final Stage', Object.values(c.spelers).filter(x => !x.vrij).length === 383 && Object.values(c.spelers).filter(x => x.vrij).length === 32);
  check('namen zijn uniek', new Set(Object.values(c.spelers).map(x => x.n)).size === 415);
  check('First Stage is best of 9, verkort best of 5', w.bo === 9 && W.openWed(maak(rnd, { lengte: 'kort' })).bo === 5);
  check('onmogelijke uitslag wordt geweigerd', !!fout(() => W.uitslag(c, w.id, { legs: [4, 2] }, rnd)) && !!fout(() => W.uitslag(c, w.id, { legs: [5, 5] }, rnd)) && !!fout(() => W.uitslag(c, w.id, { legs: [9, 0] }, rnd)));
  check('verder kan niet met een open wedstrijd', !!fout(() => W.verder(c, rnd)));

  c = W.uitslag(c, w.id, { legs: [5, 2] }, rnd).c;
  const na = JSON.stringify(c), dub = W.uitslag(c, w.id, { legs: [5, 2] }, rnd);
  check('dezelfde uitslag twee keer telt één keer', dub.dubbel === true && JSON.stringify(dub.c) === na);
  check('na winst staat de volgende ronde klaar', W.openWed(c) && W.openWed(c).ronde !== w.ronde);
  const verb = W.uitslag(c, w.id, { legs: [2, 5] }, rnd);
  check('laatste uitslag verbeteren naar verlies: uitgeschakeld, geen open wedstrijd', verb.verbeterd && !W.openWed(verb.c) && verb.c.wed.length === 1);
  const weer = W.uitslag(verb.c, w.id, { legs: [5, 4] }, rnd);
  check('en weer terug naar winst', !!W.openWed(weer.c) && weer.c.wed[0].legs[1] === 4);
  const w2 = W.openWed(weer.c), v2 = W.uitslag(weer.c, w2.id, { legs: [5, 0] }, rnd).c;
  check('een oudere uitslag omdraaien kan niet meer', /laatste/.test(fout(() => W.uitslag(v2, w.id, { legs: [0, 5] }, rnd))));

  rnd = reeks(2); let k = speelUit(maak(rnd), rnd, () => true);
  check('alles winnen: Tour Card voor twee jaar', k.kaart && k.kaart.van === 2027 && k.kaart.tot === 2028);
  check('Europa: 16 Tour Cards, zonder dubbele', k.kaarten.length === 16 && new Set(k.kaarten.map(x => x.id)).size === 16);
  check('First Stage: elke dag 16 door', k.dagen.filter(d => d.fase === 'first').every(d => d.wie.length === 16));
  check('Final Stage is best of 11', k.wed.filter(x => x.fase === 'final').every(x => x.bo === 11));
  rnd = reeks(3); k = speelUit(maak(rnd, { land: 'SCO' }), rnd, () => false);
  check('UK: 13 Tour Cards', k.kaarten.length === 13);
  check('alles verliezen: geen kaart, drie wedstrijden gespeeld', !k.kaart && k.wed.length === 3);
  W.volgendJaar(k, rnd);
  check('volgend jaar: nieuwe Q-School met een vol veld, een jaar ouder', k.jaar === 2028 && k.speler.leeftijd === 31 && Object.keys(k.spelers).length === 415 && k.fase === 'first' && !!W.openWed(k));
  let punten = 0; { rnd = reeks(4); const q = maak(rnd); for (let i = 0; i < 9 && !(q.fase === 'first' && !W.openWed(q)); i++) { const o = W.openWed(q); Object.assign(q, W.uitslag(q, o.id, { legs: [1, 5] }, rnd).c); } punten = Object.values(q.punten).reduce((a, x) => a + x[0], 0); }
  check('puntenlijst na dag 1: 128+64+32+16 = 240 punten (voorronde telt niet mee)', punten === 240, punten);

  const nv = { niveau: { b: 50, k: 0.6 } };
  check('niveau: sterkere spelers gooien beter, in kleine stappen', W.gemVan(nv, 80) === 50 && W.gemVan(nv, 100) > 55 && W.gemVan(nv, 100) < 60 && W.gemVan(nv, 72) < 50 && W.gemVan(nv, 72) > 45);

  console.log('\nCarrière: computertegenstander');
  const L = f => fs.readFileSync(path.join(ROOT, 'public/app', f), 'utf8'), pak = (f, re) => re.exec(L(f))[0];
  const ctx = { S: { dout: 1 }, Math, setInterval() {} }; vm.createContext(ctx);
  vm.runInContext(pak('03-scorebord.js', /const DBL=[\s\S]*?const LAST=.*\n/) + pak('03-scorebord.js', /function checkout[\s\S]*?\n}\n/) + pak('07-monitorbord.js', /const BORD=.*\nconst RB=.*\n/) + pak('12-tekenen-en-knoppen.js', /function boardHit[\s\S]*?return\{n:0,m:1\}\}/) + '\n' + L('22-carriere.js') + '\n;Object.assign(this,{carrGooi,carrDoel})', ctx);
  let mis = '';
  for (let r = 2; r <= 501; r++) for (const n of [1, 2, 3]) { const [g, m] = ctx.carrDoel(r, n), v = g * m; if (!(v > 0) || r - v < 0 || r - v === 1 || (r === v && m !== 2)) mis += r + '/' + n + ' '; }
  check('mikt nooit op een worp die bust is', !mis, mis.slice(0, 80));
  for (const doel of [30, 50, 70, 90]) {
    const rn = reeks(doel); let som = 0, pijlen = 0;
    for (let i = 0; i < 700; i++) { let rest = 501; while (rest > 0) { let b = rest; for (let q = 0; q < 3; q++) { pijlen++; const x = ctx.carrGooi(b, 3 - q, doel, rn); b -= x.n * x.m; if (b === 0 && x.m === 2) break; if (b < 2) { pijlen += 2 - q; b = rest; break; } } rest = b; } som += 501; }
    const g = som / pijlen * 3; check('gemiddelde ' + doel + ' klopt binnen 3 punten', Math.abs(g - doel) < 3, g.toFixed(1));
  }

  console.log('\nCarrière: koppeling met de wedstrijd');
  const s = await startServer();
  try {
    const pr = (await req(s.url + '/api/spelers/nieuw', { method: 'POST', body: { naam: 'Karel Test', pin: '1234' } })).json, H = { 'X-Speler-Id': pr.id, 'X-Speler-Token': pr.t };
    const post = (p, body = {}, h = H) => req(s.url + '/api/carriere' + p, { method: 'POST', body, headers: h });
    check('pagina /carriere bestaat', (await req(s.url + '/carriere')).status === 200);
    check('zonder profiel geen toegang', (await req(s.url + '/api/carriere')).status === 401 && (await post('/nieuw', {}, {})).status === 401);
    const basis = { naam: 'Karel Test', land: 'NED', leeftijd: 30, lengte: 'kort' };
    check('niveau meten moet eerst gedaan zijn', (await post('/nieuw', Object.assign({ hoe: 'meting' }, basis))).status === 400);
    const dev = 'abcdefghij', m = (await post('/meting', { dev })).json, sess = (j, body, code) => req(s.url + '/api/s/' + j.sid + '/carriere', { method: 'POST', headers: { 'X-Pin': code || j.code }, body });
    const st = async j => (await req(s.url + '/api/s/' + j.sid + '/state')).json.S;
    let S = await st(m);
    check('meting staat klaar: solo, 4 legs 501 dubbel uit', S.carr.soort === 'meting' && S.single.solo === 1 && S.single.bo === 4 && S.game === 501 && S.dout === 1);
    check('halve meting wordt geweigerd', (await sess(m, { mid: S.carr.mid, game: 501, dout: 1, legs: [3, 0], s: [{ darts: 90, sum: 1503 }] })).status === 400);
    const mr = await sess(m, { mid: S.carr.mid, game: 501, dout: 1, legs: [4, 0], s: [{ darts: 120, sum: 2004 }] });
    check('meting: 4 legs in 120 pijlen = gemiddeld 50,1', mr.status === 200 && mr.json.gem === 50.1, mr.json);
    let r = await post('/nieuw', Object.assign({ hoe: 'meting' }, basis));
    check('carrière begonnen met het gemeten niveau', r.status === 200 && r.json.c.niveau.b === 50.1 && r.json.c.open, r.json && r.json.error);
    check('tweede carrière erbij kan niet', (await post('/nieuw', Object.assign({ hoe: 'zelf', niveau: 40 }, basis))).status === 400);
    const w0 = r.json.c.open, j = (await post('/speel', { dev })).json; S = await st(j);
    check('wedstrijd staat klaar tegen de juiste tegenstander', S.carr.mid === w0.id && S.single.names[1] === w0.tn && S.single.bo === 5 && j.sid === m.sid);
    const goed = { mid: w0.id, game: 501, dout: 1, bo: 5, legs: [3, 1], s: [{ darts: 90, sum: 1800 }, { darts: 90, sum: 1500 }] };
    check('verkeerde sessiecode: geweigerd', (await sess(j, goed, '0000')).status === 401);
    check('ander kenmerk (oefenwedstrijd): geweigerd', (await sess(j, Object.assign({}, goed, { mid: 'wxxxxxxxxx' }))).status === 400);
    check('verkeerd formaat: geweigerd', (await sess(j, Object.assign({}, goed, { bo: 3, legs: [2, 1] }))).status === 400 && (await sess(j, Object.assign({}, goed, { game: 301 }))).status === 400);
    await req(s.url + '/api/s/' + j.sid + '/state', { method: 'POST', headers: { 'X-Pin': j.code }, body: { S: Object.assign(S, { results: { X: { a: 0, b: 1, sa: 1, sb: 0 } } }) } });
    await post('/speel', { dev: 'zzzzzzzzzz' }); S = await st(j);
    check('opnieuw openen: gaat verder waar je was, op het nieuwe apparaat', S.results.X.sa === 1 && S.carr.dev === 'zzzzzzzzzz');
    check('goede uitslag wordt verwerkt', (await sess(j, goed)).status === 200);
    check('nog een keer sturen telt niet dubbel', (await sess(j, goed)).json.dubbel === true);
    r = await req(s.url + '/api/carriere', { headers: H });
    check('statistieken en volgende ronde staan klaar', r.json.c.wed.length === 2 && r.json.c.wed[0].s[0].sum === 1800 && r.json.c.open.id !== w0.id);
    // met de hand koppelen: een gewone 1 tegen 1 onder hetzelfde profiel
    const vs = (await req(s.url + '/api/sessie', { method: 'POST', body: {} })).json;
    const wed = (mid, bo) => req(s.url + '/api/s/' + vs.id + '/wedstrijd', { method: 'POST', headers: { 'X-Pin': vs.code }, body: { mid, soort: '1v1', game: 501, win: 0, legs: bo, players: [{ n: 'Karel Test', pid: pr.id, t: 0, s: { sum: 1503, darts: 80 } }, { n: 'Oefenmaat', t: 1, s: {} }] } });
    await wed('oefen001', [2, 0]); await wed('oefen002', [3, 2]);
    r = await req(s.url + '/api/carriere', { headers: H });
    check('gewone wedstrijden tellen niet vanzelf mee', r.json.c.wed.length === 2 && r.json.c.open);
    check('alleen passende wedstrijden zijn te koppelen', r.json.koppelbaar.length === 1 && r.json.koppelbaar[0].legs.join() === '3,2', r.json.koppelbaar);
    const kk = r.json.koppelbaar[0].k; r = await post('/koppel', { k: kk });
    check('met de hand koppelen verwerkt de uitslag', r.status === 200 && r.json.c.wed[1].st === 'klaar' && r.json.c.wed[1].bron === 'koppel');
    check('dezelfde wedstrijd kan niet nog eens gekoppeld worden', (await post('/koppel', { k: kk })).status === 400);
    r = await post('/uitslag', { id: r.json.c.open.id, legs: [0, 3] });
    check('uitslag met de hand invoeren', r.status === 200 && !r.json.c.open && r.json.c.wed[2].bron === 'hand');
    check('carrièrewedstrijden komen niet in het gewone archief', (await req(s.url + '/api/wedstrijden')).json.list.length === 2);
    r = await post('/verder'); check('verder naar dag 2', r.json.c.dag === 2 && !!r.json.c.open);
    await new Promise(z => setTimeout(z, 600));
    check('carrière staat in een eigen bestand', !!JSON.parse(fs.readFileSync(path.join(s.data, 'carriere.json'), 'utf8')).list[pr.id][1].c);
    const H2 = Object.assign({ 'X-Save': '2' }, H), H3 = Object.assign({ 'X-Save': '3' }, H), voor = JSON.stringify((await req(s.url + '/api/carriere', { headers: H })).json.c);
    r = await post('/nieuw', { naam: 'Tweede', land: 'ENG', leeftijd: 20, hoe: 'zelf', niveau: 60, lengte: 'echt' }, H2);
    const j2 = (await post('/speel', { dev }, H2)).json;
    check('tweede save: eigen carrière en eigen sessie', r.status === 200 && r.json.c.speler.naam === 'Tweede' && j2.sid && j2.sid !== j.sid);
    check('derde save kan ook, een vierde niet', (await post('/nieuw', { naam: 'Derde', land: 'NED', leeftijd: 20, hoe: 'zelf', niveau: 60 }, H3)).status === 200 && (await post('/nieuw', { naam: 'Vierde', land: 'NED', leeftijd: 20, hoe: 'zelf', niveau: 60 }, Object.assign({ 'X-Save': '4' }, H))).status === 400);
    const w22 = r.json.c.open; await sess(j2, { mid: w22.id, game: 501, dout: 1, bo: 9, legs: [5, 0], s: [] });
    r = await req(s.url + '/api/carriere', { headers: H });
    check('uitslag in save 2 verandert save 1 niet', JSON.stringify(r.json.c) === voor && r.json.saves.map(x => x.n || 0).join() === '3,1,0', r.json.saves);
    check('andere save: gekoppelde wedstrijd niet nog eens te gebruiken', !(await req(s.url + '/api/carriere', { headers: H3 })).json.koppelbaar.some(x => x.k === kk));
    await req(s.url + '/api/s/' + j2.sid + '/state', { method: 'POST', headers: { 'X-Pin': j2.code }, body: { S: await st(j2), live: { sum: { t: 'Carrière', a: 'a', b: 'b', sc: '0–0' } } } });
    check('carrièrewedstrijd staat niet bij Live kijken', !(await req(s.url + '/api/live')).json.list.some(x => x.sid === j2.sid));
    r = await post('/stop', { zeker: true }, H2);
    check('save 2 wissen laat save 1 en 3 staan', r.json.saves.map(x => x.leeg || 0).join() === '0,1,0');
  } finally { await s.stop(); }
};
