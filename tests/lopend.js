// Controle 14: gaan lopende spellen gewoon door na een update? Start de versie die nu op main staat, zet spellen halverwege,
// stopt die server en start deze versie op dezelfde (tijdelijke) gegevens.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { ROOT, ADMIN, check, sleep, tmpDir, vrijePoort, startServer, req } = require('./hulp');

const git = (...a) => spawnSync('git', a, { cwd: ROOT, maxBuffer: 1e8 });
// main zoals hij op GitHub staat; is dat precies deze versie, dan de versie daarvoor
function vorige() {
  const h = r => { const x = git('rev-parse', '--verify', '-q', r + '^{commit}'); return x.status === 0 ? String(x.stdout).trim() : ''; };
  if (process.env.OUD) return h(process.env.OUD); // zelf een oudere versie kiezen: OUD=<commit> npm test
  const kop = h('HEAD'), main = h('origin/main'), anders = git('status', '--porcelain').stdout.length > 0;
  return main && (main !== kop || anders) ? main : anders ? kop : h('HEAD~1');
}
async function startOud(map, data) {
  const port = await vrijePoort(), url = 'http://127.0.0.1:' + port;
  const child = spawn(process.execPath, [path.join(map, 'server.js')], { cwd: map, env: Object.assign({}, process.env, { ADMIN_PIN: ADMIN, DATA_DIR: data, PORT: String(port), HOST: '127.0.0.1', TUNNEL: '' }), stdio: 'ignore' });
  for (let i = 0; i < 100; i++) { try { if ((await fetch(url + '/healthz')).ok) break; } catch (e) {} await sleep(100); }
  return { url, stop: () => new Promise(r => { child.once('exit', r); child.kill(); }) };
}

module.exports = async function () {
  console.log('\nLopende spellen na een update');
  const ref = vorige(), map = tmpDir('oud'), data = tmpDir('data');
  const tar = ref ? git('archive', '--format=tar', ref) : { status: 1 };
  if (tar.status !== 0) return check('vorige versie gevonden om mee te vergelijken', false, 'haal main op met: git fetch origin main');
  spawnSync('tar', ['-x', '-C', map], { input: tar.stdout });
  let s = await startOud(map, data);
  const J = async (p, body, headers) => { const r = await req(s.url + p, { method: body ? 'POST' : 'GET', body, headers }); if (r.status !== 200) throw new Error(p + ': ' + r.text); return r.json; };
  try {
    const pr = await J('/api/spelers/nieuw', { naam: 'Karel Test', pin: '1234' }), H = n => ({ 'X-Speler-Id': pr.id, 'X-Speler-Token': pr.t, 'X-Save': String(n) });
    // De competitie en vier vriendensessies, allemaal halverwege
    await J('/api/state', { S: { players: ['Anna', 'Bram'], started: true, results: { M1: { a: 0, b: 1, sa: 1, sb: 0 } } } }, { 'X-Pin': ADMIN });
    const beurt = [{ leg: 1, side: 0, score: 60, bust: false }], spellen = {
      '1 tegen 1': { kind: 'single', game: 501, dout: 1, single: { names: ['Anna', 'Bram'], bo: 5, solo: 0, mode: '1v1' }, results: { X: { a: 0, b: 1, sa: 1, sb: 0 } }, turns: { X: { a: 0, b: 1, first: 0, list: beurt } } },
      'Killer': { kind: 'killer', killer: { on: 1, names: ['Anna', 'Bram'], list: [20, 5, 20] } },
      'Count-up': { kind: 'countup', countup: { on: 1, names: ['Anna', 'Bram'], list: [60, 20] } },
      'Checkout-spel': { kind: 'spel', spel: { on: 1, names: ['Anna'], list: [41, 42] } }
    }, ses = {};
    for (const [n, S] of Object.entries(spellen)) { const x = ses[n] = await J('/api/sessie', {}); await J('/api/s/' + x.id + '/state', { S: Object.assign({ players: [], started: false, seeds: [], results: {}, turns: {}, comp: { players: [], started: false }, single: { names: ['', ''], bo: 3 } }, S) }, { 'X-Pin': x.code }); }
    // Carrière: wedstrijd halverwege, tussen twee wedstrijden in, en niveau meten
    const nieuw = n => J('/api/carriere/nieuw', { naam: 'Darter ' + n, land: 'NED', leeftijd: 20, hoe: 'zelf', niveau: 50, lengte: 'kort', seizoen: 'kort' }, H(n));
    await nieuw(1); const cs = await J('/api/carriere/speel', { dev: 'abcdefghij' }, H(1)), CS = (await J('/api/s/' + cs.sid + '/state')).S;
    CS.results = { X: { a: 0, b: 1, sa: 2, sb: 1 } }; await J('/api/s/' + cs.sid + '/state', { S: CS }, { 'X-Pin': cs.code });
    let c2 = await nieuw(2);
    for (let i = 0; i < 80 && !(c2.c.tour && c2.c.open); i++) {
      const c = c2.c, P = (p, b) => J('/api/carriere/' + p, b, H(2));
      c2 = c.open ? await P('uitslag', { id: c.open.id, legs: [Math.ceil(c.open.bo / 2), 0] }) : c.fase === 'klaar' ? await P('seizoen', {}) : c.tour ? await P('toernooi', { mee: true, ev: c.tour.nr }) : await P('verder', {});
    }
    const ms = await J('/api/carriere/meting', { dev: 'abcdefghij' }, H(3));
    const beeld = async () => {
      const o = { competitie: (await J('/api/state')).S }; // alleen de gegevens; het camerageheugen begint bij elke herstart leeg
      for (const [n, x] of Object.entries(ses)) o[n] = (await J('/api/s/' + x.id + '/state')).S;
      o['carrièrewedstrijd'] = (await J('/api/s/' + cs.sid + '/state')).S; o['niveaumeting'] = (await J('/api/s/' + ms.sid + '/state')).S;
      return o;
    };
    const wat = c => JSON.stringify([c.jaar, c.fase, c.dag, c.speler, c.niveau, c.kaart, c.wed, c.prijs, c.tour && [c.tour.nr, c.tour.oom]]);
    const voor = await beeld(), car = []; for (const n of [1, 2]) car.push(wat((await J('/api/carriere', undefined, H(n))).c));
    await sleep(900); await s.stop();

    s = await startServer({ DATA_DIR: data });
    const na = await beeld();
    for (const k of Object.keys(voor)) check(k + ': staat er na de update precies zo', JSON.stringify(na[k]) === JSON.stringify(voor[k]));
    const nu = []; for (const n of [1, 2]) nu.push((await J('/api/carriere', undefined, H(n))).c);
    check('carrière op Q-School: speler, uitslagen en open wedstrijd gelijk', wat(nu[0]) === car[0]);
    check('carrière midden in een Pro Tour-toernooi: alles gelijk', !!nu[1].tour && !!nu[1].open && wat(nu[1]) === car[1]);
    const x = ses['1 tegen 1'], S = na['1 tegen 1']; S.results.X.sa = 2;
    await J('/api/s/' + x.id + '/state', { S }, { 'X-Pin': x.code });
    check('vriendensessie: verder tellen met dezelfde code', (await J('/api/s/' + x.id + '/state')).S.results.X.sa === 2);
    const st = [{ darts: 60, sum: 1800 }, { darts: 60, sum: 1500 }];
    check('carrièrewedstrijd uitspelen: uitslag telt mee', (await J('/api/s/' + cs.sid + '/carriere', { mid: CS.carr.mid, game: 501, dout: 1, bo: CS.single.bo, legs: [3, 1], s: st }, { 'X-Pin': cs.code })).ok && (await J('/api/carriere', undefined, H(1))).c.wed[0].legs.join() === '3,1');
    const w = nu[1].open; check('Pro Tour-wedstrijd uitspelen: uitslag telt mee', (await J('/api/carriere/uitslag', { id: w.id, legs: [Math.ceil(w.bo / 2), 1] }, H(2))).c.wed.find(q => q.id === w.id).st === 'klaar');
    check('niveaumeting afmaken', (await J('/api/s/' + ms.sid + '/carriere', { mid: na['niveaumeting'].carr.mid, game: 501, dout: 1, legs: [4, 0], s: [{ darts: 120, sum: 2004 }] }, { 'X-Pin': ms.code })).gem === 50.1);
  } finally { await s.stop(); fs.rmSync(map, { recursive: true, force: true }); }
};
