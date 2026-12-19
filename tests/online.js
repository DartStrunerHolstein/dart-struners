// Controle 4: Online + uitnodigen (online.js en public/js/online.js).
// Drie spelers met een profiel; ze komen online, nodigen elkaar uit, accepteren of weigeren, en komen in de lobby.
'use strict';
const { execFileSync } = require('child_process');
const path = require('path');
const { ROOT, check, sleep, startServer, req } = require('./hulp');

module.exports = async function () {
  console.log('\nOnline + uitnodigen');
  for (const f of ['online.js', 'public/js/online.js']) {
    try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); check(f + ' is geldig', true); }
    catch (e) { check(f + ' is geldig', false, String(e.stderr || e.message).split('\n').slice(0, 4).join(' ')); }
  }
  const s = await startServer();
  const U = s.url;
  try {
    const maak = async naam => { const r = await req(U + '/api/spelers/nieuw', { method: 'POST', body: { naam, pin: '1234' } }); return { id: r.json.id, t: r.json.t, n: naam }; };
    const A = await maak('Anna'), B = await maak('Bram'), C = await maak('Cas');
    const kop = (p, extra) => Object.assign(p ? { 'X-Speler-Id': p.id, 'X-Speler-Token': p.t } : {}, extra || {});
    const wacht = (p, q = '', extra, timeout) => req(U + '/api/online/wait?v=-1' + q, { headers: kop(p, extra), timeout });
    const post = (pad, p, body) => req(U + '/api/online/' + pad, { method: 'POST', headers: kop(p), body });

    check('app-bestand /js/online.js wordt geserveerd', (await req(U + '/js/online.js')).status === 200);
    const pag = await req(U + '/spelen');
    check('de app laadt online.js', /src="\/js\/online\.js"/.test(pag.text));

    await wacht(A); await wacht(B); await wacht(C, '&zicht=0');
    let r = await wacht(A);
    const namen = (r.json && r.json.online || []).map(x => x.n);
    check('Anna ziet Bram online', namen.includes('Bram'), namen);
    check('Anna ziet zichzelf niet in de lijst', !namen.includes('Anna'), namen);
    check('onzichtbare speler (Cas) staat niet in de lijst', !namen.includes('Cas'), namen);
    r = await wacht(null);
    check('zonder profiel geen Online-lijst', r.status === 200 && r.json.online.length === 0 && r.json.ik === null, r.json);
    r = await wacht({ id: A.id, t: 'f'.repeat(32) });
    check('met een verkeerde sleutel geen Online-lijst', r.json && r.json.online.length === 0 && r.json.ik === null, r.json);

    r = await post('uitnodigen', A, { naar: [C.id] });
    check('onzichtbare speler kun je niet uitnodigen', r.status === 400, r.status);
    r = await post('uitnodigen', null, { naar: [B.id] });
    check('uitnodigen kan alleen met een profiel', r.status === 401, r.status);

    // Bram wacht live op nieuws; Anna nodigt uit → Bram krijgt het meteen
    const v0 = (await wacht(B)).json.v;
    const live = req(U + '/api/online/wait?v=' + v0, { headers: kop(B), timeout: 10000 });
    await sleep(300);
    const t0 = Date.now();
    r = await post('uitnodigen', A, { naar: [B.id] });
    const sid = r.json && r.json.sid, code = r.json && r.json.code;
    check('uitnodigen vanuit Spelen maakt een lobby (sessie met code)', r.status === 200 && /^[a-z0-9]{6}$/.test(sid) && /^\d{4}$/.test(code), r.json);
    const lr = await live;
    const u = lr.json && lr.json.voorMij && lr.json.voorMij[0];
    check('Bram krijgt de uitnodiging meteen (live)', u && u.vanN === 'Anna' && Date.now() - t0 < 3000, lr.json);
    check('de uitnodiging verraadt de sessiecode niet', !JSON.stringify(lr.json).includes(code) || code.length < 4);

    r = await post('antwoord', C, { iid: u.iid, ja: true });
    check('iemand anders kan de uitnodiging van Bram niet aannemen', r.status === 404, r.status);
    r = await post('antwoord', B, { iid: u.iid, ja: true });
    check('Bram accepteert en krijgt de lobby met code', r.status === 200 && r.json.sid === sid && r.json.code === code, r.json);
    r = await req(U + '/api/s/' + sid + '/login', { method: 'POST', body: { pin: code } });
    check('met die code komt Bram in de sessie', r.status === 200, r.status);
    r = await post('antwoord', B, { iid: u.iid, ja: true });
    check('een uitnodiging kun je maar één keer beantwoorden', r.status === 410, r.status);

    r = await wacht(B, '&sid=' + sid, { 'X-Sessie-Code': code });
    const lb = r.json && r.json.lobby;
    check('lobby toont de host (Anna)', lb && lb.host && lb.host.n === 'Anna', lb);
    check('lobby toont Bram als binnen', lb && lb.leden.some(x => x.n === 'Bram' && x.st === 'ja'), lb && lb.leden);
    r = await wacht(B, '&sid=' + sid, { 'X-Sessie-Code': '0000' === code ? '1111' : '0000' });
    check('zonder de juiste sessiecode geen lobby', r.json && r.json.lobby === null, r.json && r.json.lobby);
    r = await wacht(null, '&sid=' + sid, { 'X-Sessie-Code': code });
    check('gast zonder profiel (via de link) ziet de lobby wel', r.json && r.json.lobby && r.json.lobby.host.n === 'Anna', r.json && r.json.lobby);

    // Meer spelers in dezelfde lobby: Cas wordt zichtbaar, Anna nodigt uit vanuit de lobby, Cas weigert
    await wacht(C, '&zicht=1');
    r = await post('uitnodigen', B, { naar: [C.id], sid, code });
    check('alleen de host nodigt uit vanuit de lobby', r.status === 403, r.status);
    r = await post('uitnodigen', A, { naar: [C.id], sid, code });
    check('host nodigt nog iemand uit in dezelfde lobby', r.status === 200 && r.json.sid === sid && !r.json.code, r.json);
    const uc = (await wacht(C)).json.voorMij[0];
    r = await post('antwoord', C, { iid: uc.iid, ja: false });
    check('Cas kan weigeren', r.status === 200 && !r.json.code, r.json);
    r = await wacht(A, '&sid=' + sid, { 'X-Sessie-Code': code });
    check('Anna ziet in de lobby dat Cas niet kan', r.json.lobby.leden.some(x => x.n === 'Cas' && x.st === 'nee'), r.json.lobby.leden);
    r = await post('uitnodigen', A, { naar: [B.id], sid: 'zzzzzz', code: '1234' });
    check('uitnodigen voor een niet-bestaande lobby kan niet', r.status === 403, r.status);

    // Speelt / vrij en weggaan
    await wacht(B, '&bezig=1');
    r = await wacht(A);
    check('Anna ziet dat Bram aan het spelen is', r.json.online.some(x => x.n === 'Bram' && x.bezig), r.json.online);
    await post('weg', B);
    r = await wacht(A);
    check('wie de app sluit verdwijnt meteen uit de lijst', !r.json.online.some(x => x.n === 'Bram'), r.json.online);

    // Tegen lastigvallen: niet onbeperkt uitnodigen
    await wacht(B);
    let laatste = 0;
    for (let i = 0; i < 12; i++) laatste = (await post('uitnodigen', C, { naar: [B.id] })).status;
    check('te veel uitnodigingen per minuut wordt geweigerd', laatste === 429, laatste);
  } finally {
    await s.stop();
  }
};
