// Controle 3: het doorgeefprogramma (bord/bord.js) met een nagemaakte Autodarts.
// Start een tijdelijke server, een nep-Autodarts op poort 3180 en het echte doorgeefprogramma,
// en kijkt of de pijlen goed aankomen.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { ROOT, check, sleep, tmpDir, startServer, req } = require('./hulp');

function nepAutodarts() {
  const st = { status: 'Throw', numThrows: 0, throws: [], connected: true, running: true };
  const srv = http.createServer((q, r) => {
    if (q.url === '/api/state') { r.setHeader('Content-Type', 'application/json'); return r.end(JSON.stringify(st)); }
    if (q.url === '/api/system') { r.setHeader('Content-Type', 'application/json'); return r.end('{}'); }
    if (q.url === '/api/reset') { st.throws = []; st.numThrows = 0; return r.end('ok'); }
    r.statusCode = 404; r.end();
  });
  return new Promise((res, rej) => {
    srv.once('error', rej);
    srv.listen(3180, '127.0.0.1', () => res({
      zet: namen => { st.throws = namen.map(n => ({ segment: { name: n } })); st.numThrows = namen.length; },
      stop: () => new Promise(r => srv.close(() => r()))
    }));
  });
}

module.exports = async function () {
  console.log('\nDoorgeefprogramma met nagemaakte Autodarts');
  let ad;
  try { ad = await nepAutodarts(); }
  catch (e) { check('nep-Autodarts kan starten op poort 3180 (staat er al iets anders?)', false, e.message); return; }
  const s = await startServer();
  // bord.js schrijft instellingen en logboeken naast zichzelf en in de gebruikersmap: daarom een tijdelijke kopie
  const map = tmpDir('bord');
  fs.copyFileSync(path.join(ROOT, 'bord/bord.js'), path.join(map, 'bord.js'));
  const bord = spawn(process.execPath, ['bord.js', '--opnieuw', '--site=' + s.url], {
    cwd: map, env: Object.assign({}, process.env, { HOME: map, USERPROFILE: map }), stdio: ['ignore', 'pipe', 'pipe']
  });
  let log = '';
  bord.stdout.on('data', d => { log += d; }); bord.stderr.on('data', d => { log += d; });
  try {
    let code = null;
    for (let i = 0; i < 100 && !code; i++) { const m = /KOPPELCODE:\s*([A-Z0-9 ]{7})/.exec(log); if (m) code = m[1].replace(/ /g, ''); else await sleep(100); }
    check('doorgeefprogramma vindt Autodarts en toont een koppelcode', !!code, log.slice(-400));
    if (!code) return;
    for (let i = 0; i < 50 && !/Verbonden met Autodarts/.test(log); i++) await sleep(100);
    const stap = async namen => { ad.zet(namen); await sleep(500); };
    // Gewone beurt, pijlen eruit, en dan de lastige: pijlen eruit en meteen weer gegooid tussen twee metingen
    await stap(['T20']); await stap(['T20', 'S5']); await stap(['T20', 'S5', 'T1']);
    await stap(['D16']);                 // eruit + nieuwe pijl in één keer
    await stap(['D16', 'S7']); await stap(['D16', 'T7']); // pijl 2 in Autodarts verbeterd
    await stap([]);                      // gewoon eruit
    await sleep(800);
    const r = await req(s.url + '/api/koppel/code/' + code + '/wait');
    const ev = (r.json && r.json.ev || []).map(e => e.k === 'takeout' ? 'eruit' : (e.k === 'fix' ? 'fix:' : '') + e.name);
    const verwacht = ['T20', '5', 'T1', 'eruit', 'D16', '7', 'fix:T7', 'eruit'];
    check('pijlen komen in de goede volgorde aan', ev.join() === verwacht.join(), ev.join() + '  (verwacht ' + verwacht.join() + ')');
    check('pijlen eruit en meteen weer gooien = nieuwe beurt (geen "verbetering")', ev[3] === 'eruit' && ev[4] === 'D16', ev.slice(3, 5));
    check('verbetering in Autodarts komt door als verbetering', ev.includes('fix:T7'));
    check('laptop meldt hoe vaak hij een teken van leven stuurt', r.json && r.json.st && r.json.st.hb > 0 && r.json.st.hb <= 10000, r.json && r.json.st);
    check('geen foutmeldingen van de website in het venster', !/website antwoordt 4\d\d/.test(log), (log.match(/.*website antwoordt.*/) || [''])[0]);
  } finally {
    bord.kill();
    await ad.stop();
    await s.stop();
  }
};
