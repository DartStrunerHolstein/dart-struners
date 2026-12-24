// Controle: het scherm van het doorgeefprogramma op de laptop (http://127.0.0.1:31801).
// Volgt de stappen: eerst zonder Autodarts, dan met een nagemaakte Autodarts op poort 3180, dan gooien, resetten en kalibreren.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { ROOT, check, sleep, tmpDir, startServer, req } = require('./hulp');

const SCHERM = 'http://127.0.0.1:31801';
function vraag(pad, opties = {}) {
  return new Promise(res => {
    const q = http.request(SCHERM + pad, { method: opties.method || 'GET', headers: opties.headers || {} }, r => {
      const d = []; r.on('data', x => d.push(x)); r.on('end', () => { const t = Buffer.concat(d).toString(); let j = null; try { j = JSON.parse(t); } catch (e) {} res({ status: r.statusCode, tekst: t, json: j }); });
    });
    q.on('error', e => res({ status: 0, tekst: e.message, json: null })); q.end();
  });
}
const actie = (naam, headers = { 'X-Struners': 'scherm' }) => vraag('/actie/' + naam, { method: 'POST', headers });
async function wacht(voorwaarde, ms = 8000) {
  let s; for (const eind = Date.now() + ms; Date.now() < eind; await sleep(150)) { s = (await vraag('/status')).json; if (s && voorwaarde(s)) return s; }
  return null;
}
function nepAutodarts() {
  const st = { status: 'Throw', numThrows: 0, throws: [], connected: true, running: true }, gevraagd = [], uit = { stroom: false };
  const cams = [{ calibrated: true }, { calibrated: false }, { calibrated: true }];
  const srv = http.createServer((q, r) => {
    if (q.method === 'POST') gevraagd.push(q.url);
    const json = d => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(d)); };
    if (q.url === '/api/state') return json(st);
    if (q.url === '/api/system') return json({ calibration: { calibrated: cams.every(c => c.calibrated), cams } });
    if (q.url === '/api/reset') { st.throws = []; st.numThrows = 0; return r.end('ok'); }
    if (q.url === '/api/config/calibration/auto') { cams.forEach(c => { c.calibrated = true; }); return r.end('ok'); }
    // rechtgetrokken bordbeeld: een doorlopende stroom; elk beeld heeft een eigen nummer achter de JPEG-kop
    if (q.url.startsWith('/api/streams/live?') && /warp=true/.test(q.url)) {
      if (uit.stroom) { r.statusCode = 404; return r.end(); }
      r.setHeader('Content-Type', 'multipart/x-mixed-replace; boundary=nep');
      const jpg = Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.from('bord' + st.numThrows), Buffer.from([0xff, 0xd9])]);
      r.write('--nep\r\nContent-Type: image/jpeg\r\nContent-Length: ' + jpg.length + '\r\n\r\n'); r.write(jpg.subarray(0, 3)); return setTimeout(() => r.write(jpg.subarray(3)), 30);
    }
    if (q.url.startsWith('/api/img/cams/')) { r.setHeader('Content-Type', 'image/jpeg'); return r.end('beeld'); }
    r.statusCode = 404; r.end();
  });
  return new Promise((res, rej) => { srv.once('error', rej); srv.listen(3180, '127.0.0.1', () => res({
    gevraagd, st, zet: namen => { st.throws = namen.map(n => ({ segment: { name: n } })); st.numThrows = namen.length; },
    stop: () => new Promise(r => { srv.closeAllConnections && srv.closeAllConnections(); srv.close(() => r()); }) })); });
}

module.exports = async function () {
  console.log('\nScherm van het doorgeefprogramma');
  const s = await startServer(), map = tmpDir('scherm');
  fs.copyFileSync(path.join(ROOT, 'bord/bord.js'), path.join(map, 'bord.js'));
  const start = () => { const k = spawn(process.execPath, ['bord.js', '--site=' + s.url], { cwd: map, env: Object.assign({}, process.env, { HOME: map, USERPROFILE: map }), stdio: ['ignore', 'pipe', 'pipe'] }); k.log = ''; k.stdout.on('data', d => { k.log += d; }); k.stderr.on('data', d => { k.log += d; }); return k; };
  const bord = start(); let ad = null;
  try {
    let st = await wacht(d => d.web === 'ok');
    check('scherm werkt al voordat Autodarts draait: website verbonden, wacht op Autodarts', !!st && st.ad === 'zoekt' && /^[A-Z0-9]{4}$/.test(st.code), st || bord.log.slice(-400));
    if (!st) return;
    const w = await req(s.url + '/api/koppel/code/' + st.code + '/wait');
    check('telefoon ziet dan al dat de laptop aan staat en Autodarts nog niet', !!(w.json && w.json.st && w.json.st.connected === false && /Start Autodarts/.test(w.json.st.gm)), w.json && w.json.st);
    const pagina = await vraag('/'), js = /<script>([\s\S]*)<\/script>/.exec(pagina.tekst);
    let geldig = false; try { new Function(js[1]); geldig = true; } catch (e) {}
    check('pagina van het scherm is er en de code erin klopt', pagina.status === 200 && geldig);
    check('andere website kan de knoppen niet indrukken', (await actie('reset', {})).status === 403 && (await actie('reset', { 'X-Struners': 'scherm', Origin: 'https://voorbeeld.nl' })).status === 403 && (await vraag('/status', { headers: { Host: 'voorbeeld.nl:31801' } })).status === 403);

    ad = await nepAutodarts();
    st = await wacht(d => d.ad === 'ok' && d.kal === 'nee' && d.camAantal === 3);
    check('Autodarts starten: scherm gaat vanzelf verder en noemt de camera die niet goed staat', !!st && st.cams.join() === 'ok,nee,ok', st);
    check('camerabeeld komt door op het scherm', (await vraag('/cam/0')).tekst === 'beeld');
    // De monitor-weergave vraagt om beelden (f=1): het echte bord moet daar na elke pijl en na het uithalen aankomen
    const kijk = async (goed) => { for (let i = 0; i < 40; i++) { await vraag('/status', { headers: { 'X-Struners': 'scherm' } }); const w = await req(s.url + '/api/koppel/code/' + st.code + '/wait?bv=-1&f=1'), f = w.json && w.json.foto; if (f && f.w) { const b = await req(s.url + '/api/koppel/code/' + st.code + '/foto/0?v=' + f.v); if (goed(b.text, f)) return f; } await sleep(250); } return null; };
    check('je echte bord komt op de monitor zodra die opengaat', !!(await kijk((t, f) => t.includes('bord0') && f.n === 1 && f.z === 1.33)));
    ad.zet(['T20']); st = await wacht(d => d.worp.join() === 'T20');
    check('na een pijl staat het nieuwe beeld op de monitor en op het scherm', !!(await kijk(t => t.includes('bord1'))) && (await vraag('/bord')).tekst.includes('bord1'));
    check('gegooide pijl staat op het scherm', !!st && st.laatst === 'T20', st);
    const nee = await actie('kalibreer');
    check('kalibreren mag niet met pijlen in het bord', !!(nee.json && nee.json.fout) && !ad.gevraagd.some(u => /calibration/.test(u)), nee.json);
    check('er wordt niets vanzelf gereset of gekalibreerd', ad.gevraagd.length === 0, ad.gevraagd);
    const re = await actie('reset'); st = await wacht(d => d.num === 0);
    check('resetten met de knop werkt', re.json && re.json.fout === '' && !!st && ad.gevraagd.includes('/api/reset'), re.json);
    check('na het uithalen staat het lege bord er weer', !!(await kijk(t => t.includes('bord0'))));
    await actie('beeld-groter'); st = await wacht(d => d.beeld.z === 1.35);
    check('bord bijstellen wordt onthouden en gaat mee naar de monitor', !!st && JSON.parse(fs.readFileSync(path.join(map, 'bord-instellingen.json'), 'utf8')).beeldZ === 1.35 && !!(await kijk((t, f) => f.z === 1.35)), st && st.beeld);
    const ka = await actie('kalibreer'); st = await wacht(d => d.kal === 'ok');
    check('kalibreren met de knop werkt', ka.json && ka.json.fout === '' && !!st, ka.json);

    const code = st && st.code, tweede = start(), uit = await Promise.race([new Promise(r => tweede.on('exit', c => r(c))), sleep(8000).then(() => 'bleef draaien')]);
    if (uit === 'bleef draaien') tweede.kill();
    check('nog een keer starten opent alleen het scherm, er draait er maar één', uit === 0 && /draait al/.test(tweede.log) && (await vraag('/status')).json.code === code, tweede.log);
    await ad.stop(); ad = null;
    st = await wacht(d => d.ad === 'weg', 15000);
    check('Autodarts sluiten: scherm zegt dat Autodarts gestopt is', !!st);
  } finally { bord.kill(); if (ad) await ad.stop(); await s.stop(); }
};
