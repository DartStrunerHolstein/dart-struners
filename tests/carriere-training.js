// Controle 18: Carrière – Training: checkout-rondes bewaren en je niveau opnieuw meten (tussen toernooien, eerst zien, dan kiezen).
'use strict';
const { check, startServer, req } = require('./hulp');
const W = require('../carriere-wereld');

module.exports = async function () {
  console.log('\nCarrière: training en opnieuw meten');
  let c = W.nieuw({ naam: 'Test Darter', land: 'NED', leeftijd: 30, hoe: 'realistisch', niveau: 80, lengte: 'kort', seizoen: 'kort', jaar: 2027 }); W.kalenderAan(c);
  let f = ''; try { W.niveauZetten(c, 60); } catch (e) { f = e.message; }
  check('midden in een speeldag verandert het niveau niet', !!f && c.niveau.b === 80);
  while (W.openWed(c)) c = W.uitslag(c, W.openWed(c).id, { legs: [0, W.nodig(W.openWed(c).bo)], bron: 'app' }).c;
  const w = c.wed[c.wed.length - 1]; W.niveauZetten(c, 54.32);
  check('daarna wel, en de tegenstanders veranderen mee', c.niveau.b === 54.3 && W.gemVan(c, 80) === 54.3 && c.niveau.hoe === 'meting');
  c = W.uitslag(c, w.id, { legs: [W.nodig(w.bo), 0], bron: 'hand' }).c;
  check('laatste uitslag verbeteren draait het nieuwe niveau niet terug', c.niveau.b === 54.3);

  const s = await startServer();
  try {
    const pr = (await req(s.url + '/api/spelers/nieuw', { method: 'POST', body: { naam: 'Karel Test', pin: '1234' } })).json, H = { 'X-Speler-Id': pr.id, 'X-Speler-Token': pr.t };
    const post = (pad, body) => req(s.url + '/api/carriere' + pad, { method: 'POST', headers: H, body: body || {} }), get = async () => (await req(s.url + '/api/carriere', { headers: H })).json, dev = 'abcdefghij';
    check('zonder carrière geen training', (await post('/training', { px: 3, score: 10 })).status === 400);
    let r = await post('/nieuw', { naam: 'Karel', land: 'NED', leeftijd: 30, hoe: 'zelf', niveau: 50, lengte: 'kort', seizoen: 'kort' });
    check('opnieuw meten kan niet midden in een toernooi', (await post('/meting', { dev })).status === 400 && r.json.training.mag === false);
    const speel = (await post('/speel', { dev })).json;
    check('en een wedstrijd die al klaarstaat blijft staan', (await req(s.url + '/api/s/' + speel.sid + '/state')).json.S.carr.soort === 'wedstrijd');
    r = await post('/training', { px: 3, score: 12 }); check('checkout-ronde bewaard', r.status === 200 && r.json.training.lijst.length === 1 && r.json.training.lijst[0].v === 12);
    check('onzin wordt geweigerd', (await Promise.all([{ px: 3, score: 21 }, { px: 4, score: 1 }, { px: 6, score: '5' }].map(b => post('/training', b)))).every(x => x.status === 400));
    for (let i = 0; i < 35; i++) await post('/training', { px: 6, score: i % 21 });
    r = await get(); check('van elke soort blijven de laatste 30 staan', r.training.lijst.filter(x => x.s === 'co6').length === 30 && r.training.lijst.filter(x => x.s === 'co3').length === 1);
    while (r.c.open) r = (await post('/uitslag', { id: r.c.open.id, legs: [0, W.nodig(r.c.open.bo)] })).json;
    const meet = async pijlen => { const m = (await post('/meting', { dev })).json, S = (await req(s.url + '/api/s/' + m.sid + '/state')).json.S; const stuur = n => req(s.url + '/api/s/' + m.sid + '/carriere', { method: 'POST', headers: { 'X-Pin': m.code }, body: { mid: S.carr.mid, game: 501, dout: 1, legs: [4, 0], s: [{ darts: n, sum: 2004 }] } }); await stuur(pijlen); return { S, stuur }; };
    let m = await meet(120); r = await get();
    check('gemeten: je ziet het eerst, er verandert nog niets', m.S.carr.her === 1 && r.training.keus.gem === 50.1 && r.c.niveau.b === 50 && r.c.niveau.hoe === 'zelf');
    await m.stuur(100); r = await get();
    check('laatste pijl verbeterd: één meting in de lijst, met de nieuwe uitkomst', r.training.keus.gem === 60.1 && r.training.lijst.filter(x => x.s === 'niveau').length === 1);
    r = (await post('/niveau', { over: false, mid: r.training.keus.mid })).json;
    check('oude niveau houden', r.c.niveau.b === 50 && !r.training.keus && r.training.lijst.some(x => x.s === 'niveau' && x.v === 60.1));
    await m.stuur(90); check('een verwerkte meting komt niet terug', !(await get()).training.keus);
    await meet(100); r = await get(); const mid = r.training.keus.mid; r = (await post('/niveau', { over: true, mid })).json;
    check('overnemen', r.c.niveau.b === 60.1 && !r.training.keus);
    check('dubbel tikken telt niet nog eens', (await post('/niveau', { over: true, mid })).status === 400);
    r = (await post('/verder')).json; check('de volgende tegenstander past bij het nieuwe niveau', r.c.open && r.c.open.gem > 45 && r.c.open.gem < 75, r.c.open && r.c.open.gem);
    await post('/stop', { zeker: true }); r = await get(); check('carrière gewist: training ook leeg', !r.c && !r.training);
  } finally { await s.stop(); }
};
