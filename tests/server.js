// Controle 2: de server zelf. Pagina's, inloggen, vriendensessies, spelersprofielen en het koppelen met de camera.
// Draait op een eigen tijdelijke server met een lege datamap.
'use strict';
const { ADMIN, check, startServer, req } = require('./hulp');

// Elk fout-geprobeerd verzoek telt mee voor de blokkade per adres; daarom krijgt elke 'foute' poging een eigen adres
let ipNr = 10;
const ander = () => ({ 'X-Forwarded-For': '10.0.0.' + (ipNr++) });

module.exports = async function () {
  const s = await startServer();
  const U = s.url;
  try {
    console.log('\nPagina\'s');
    for (const p of ['/', '/spelen', '/spel', '/kijk', '/monitor', '/beheer', '/s/abc234', '/s/abc234/monitor', '/s/abc234/kijk']) {
      const r = await req(U + p);
      check(p + ' geeft de app', r.status === 200 && /<html/i.test(r.text), r.status);
    }
    for (const p of ['/sw.js', '/manifest.webmanifest', '/icons/icon-192.png', '/favicon.ico', '/healthz']) {
      const r = await req(U + p);
      check(p + ' is bereikbaar', r.status === 200, r.status);
    }
    check('onbekende pagina geeft 404', (await req(U + '/bestaatniet')).status === 404);

    console.log('\nBeheerder');
    let r = await req(U + '/api/login', { method: 'POST', body: { pin: ADMIN } });
    check('inloggen met de beheerderscode lukt', r.status === 200 && r.json.role === 'admin', r.json);
    r = await req(U + '/api/login', { method: 'POST', body: { pin: '0000' }, headers: ander() });
    check('verkeerde code wordt geweigerd', r.status === 401, r.status);
    const blok = ander();
    for (let i = 0; i < 5; i++) await req(U + '/api/login', { method: 'POST', body: { pin: '1111' }, headers: blok });
    r = await req(U + '/api/login', { method: 'POST', body: { pin: ADMIN }, headers: blok });
    check('na 5 foute pogingen even geblokkeerd (ook met de goede code)', r.status === 429, r.status);
    r = await req(U + '/api/state', { method: 'POST', headers: { 'X-Pin': ADMIN }, body: { S: { players: ['Anna', 'Bram'] } } });
    check('beheerder kan de stand opslaan', r.status === 200 && r.json.ok, r.json);
    r = await req(U + '/api/state');
    check('de opgeslagen stand komt terug', r.json && r.json.S && r.json.S.players.join() === 'Anna,Bram', r.json && r.json.S);
    r = await req(U + '/api/state', { method: 'POST', headers: Object.assign({ 'X-Pin': '0000' }, ander()), body: { S: { players: [] } } });
    check('zonder goede code geen stand opslaan', r.status === 401, r.status);

    console.log('\nVriendensessies');
    r = await req(U + '/api/sessie', { method: 'POST', body: {} });
    const sid = r.json && r.json.id, scode = r.json && r.json.code;
    check('nieuwe sessie krijgt een link en code', r.status === 200 && /^[a-z0-9]{6}$/.test(sid) && /^\d{4}$/.test(scode), r.json);
    r = await req(U + '/api/s/' + sid + '/login', { method: 'POST', body: { pin: scode } });
    check('inloggen in de sessie met de code (zoals de uitnodigingslink doet)', r.status === 200 && r.json.ok, r.json);
    r = await req(U + '/api/s/' + sid + '/login', { method: 'POST', body: { pin: scode === '1234' ? '4321' : '1234' }, headers: ander() });
    check('verkeerde sessiecode wordt geweigerd', r.status === 401, r.status);
    r = await req(U + '/api/s/' + sid + '/state', { method: 'POST', headers: { 'X-Pin': scode }, body: { S: { players: ['Cas', 'Dirk'] }, by: 'apparaat1' } });
    const sv = r.json && r.json.v;
    check('sessie-stand opslaan', r.status === 200 && sv > 1, r.json);
    r = await req(U + '/api/s/' + sid + '/state');
    check('tweede apparaat ziet dezelfde stand', r.json && r.json.S && r.json.S.players.join() === 'Cas,Dirk', r.json);
    r = await req(U + '/api/s/' + sid + '/wait?v=' + (sv - 1), { timeout: 3000 });
    check('meekijken krijgt meteen de nieuwere stand', r.status === 200 && r.json && r.json.v === sv, r.json);
    // Live: wachten tot er iets verandert, dan meteen antwoord
    const wacht = req(U + '/api/s/' + sid + '/wait?v=' + sv, { timeout: 8000 });
    await new Promise(t => setTimeout(t, 300));
    await req(U + '/api/s/' + sid + '/state', { method: 'POST', headers: { 'X-Pin': scode }, body: { S: { players: ['Cas', 'Dirk', 'Eva'] } } });
    r = await wacht;
    check('een wijziging komt live door bij wie meekijkt', r.json && r.json.v === sv + 1, r.json);
    check('onbekende sessie geeft 404', (await req(U + '/api/s/zzzzzz/state')).status === 404);

    console.log('\nSpelersprofielen');
    r = await req(U + '/api/spelers/nieuw', { method: 'POST', body: { naam: 'Freek', pin: '2468' } });
    const pid = r.json && r.json.id, ptok = r.json && r.json.t;
    check('profiel maken (naam + pincode)', r.status === 200 && pid && ptok, r.json);
    r = await req(U + '/api/spelers/nieuw', { method: 'POST', body: { naam: 'freek', pin: '1357' } });
    check('zelfde naam kan niet nog een keer', r.status === 409, r.status);
    r = await req(U + '/api/spelers/nieuw', { method: 'POST', body: { naam: 'Gijs', pin: '12a4' } });
    check('pincode moet 4 cijfers zijn', r.status === 400, r.status);
    r = await req(U + '/api/spelers/login', { method: 'POST', body: { naam: 'Freek', pin: '2468' } });
    check('inloggen met naam + pincode', r.status === 200 && r.json.id === pid && r.json.t === ptok, r.json);
    r = await req(U + '/api/spelers/login', { method: 'POST', body: { naam: 'Freek', pin: '0000' }, headers: ander() });
    check('verkeerde pincode wordt geweigerd', r.status === 401, r.status);
    r = await req(U + '/api/spelers/check', { method: 'POST', body: { list: [{ id: pid, t: ptok }, { id: pid, t: 'x'.repeat(32) }] } });
    check('apparaat onthoudt profiel alleen met de juiste sleutel', r.json && r.json.list.length === 1 && r.json.list[0].n === 'Freek', r.json);
    r = await req(U + '/api/spelers');
    check('profielenlijst bevat geen pincodes', r.status === 200 && !/salt|"h"/.test(r.text), r.text.slice(0, 200));

    console.log('\nKoppelen met de camera (laptop ↔ telefoon)');
    r = await req(U + '/api/koppel/nieuw', { method: 'POST' });
    const k = r.json || {};
    check('laptop krijgt een koppelcode', r.status === 200 && /^[A-Z0-9]{4}$/.test(k.code) && k.id && k.secret, r.json);
    const stuur = (body, secret = k.secret) => req(U + '/api/koppel/' + k.id, { method: 'POST', headers: { 'X-Secret': secret }, body });
    const st = { connected: true, running: true, status: 'Throw', hb: 4000 };
    r = await stuur({ events: [{ k: 'dart', i: 0, n: 20, m: 3, name: 'T20', u: 'test01-1' }], status: st, t0: 1 });
    check('laptop stuurt een pijl', r.status === 200 && r.json.ok, r.json);
    r = await stuur({ events: [{ k: 'dart', i: 0, n: 20, m: 3, name: 'T20', u: 'test01-1' }, { k: 'dart', i: 1, n: 16, m: 2, name: 'D16', u: 'test01-2' }], status: st, t0: 1 });
    check('dezelfde pijl opnieuw sturen (antwoord kwam niet aan)', r.status === 200, r.json);
    r = await stuur({ events: [], status: st, t0: 1 }, 'f'.repeat(36));
    check('verkeerd geheim wordt geweigerd', r.status === 401, r.status);
    r = await req(U + '/api/koppel/code/' + k.code.toLowerCase() + '/wait');
    const darts = (r.json && r.json.ev || []).filter(e => e.k === 'dart');
    check('telefoon ziet de pijlen (code ook in kleine letters)', r.status === 200 && darts.map(e => e.name).join() === 'T20,D16', r.json && r.json.ev);
    check('dubbel ontvangen pijl telt maar één keer', darts.length === 2, darts.length);
    check('telefoon krijgt door hoe vaak de laptop zich meldt (hb)', r.json && r.json.st && r.json.st.hb === 4000, r.json && r.json.st);
    // Regressie (december 2026): laptop die net opstart stuurt nog geen status → mocht geen fout 400 geven
    r = await stuur({ events: [], status: null, t0: 2 });
    check('laptop zonder status (net opgestart) geeft geen fout', r.status === 200, r.status + ' ' + r.text);
    r = await stuur({ events: [], status: { connected: true, running: true, status: 'Throw' }, t0: 2 });
    check('oud doorgeefprogramma zonder hb wordt nog geaccepteerd', r.status === 200, r.status);
    r = await stuur({ events: [], status: st, t0: 1 });
    check('ouder venster met dezelfde code krijgt "stop" (oud)', r.status === 200 && r.json.oud === true, r.json);
    check('onbekende koppelcode geeft 404', (await req(U + '/api/koppel/code/ZZZZ/wait')).status === 404 || k.code === 'ZZZZ');
    r = await req(U + '/api/koppel/code/' + k.code + '/reset', { method: 'POST' });
    check('telefoon vraagt om Autodarts te resetten', r.status === 200, r.status);
    r = await req(U + '/api/koppel/' + k.id + '/opdracht?n=-1', { headers: { 'X-Secret': k.secret } });
    check('laptop krijgt de reset-opdracht', r.json && r.json.cmd === 'reset' && r.json.n === 1, r.json);
  } finally {
    await s.stop();
  }
};
