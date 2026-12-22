// Controle 9: het doorgeefprogramma downloaden via de website en vanzelf laten bijwerken.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { ROOT, check, sleep, tmpDir, startServer, req } = require('./hulp');

// Zipbestand uitlezen via de inhoudsopgave achterin
function leesZip(b) {
  const uit = {}, e = b.length - 22; let o = b.readUInt32LE(e + 16);
  for (let i = 0; i < b.readUInt16LE(e + 10); i++) {
    const n = b.readUInt16LE(o + 28), len = b.readUInt32LE(o + 24), plek = b.readUInt32LE(o + 42), naam = b.toString('utf8', o + 46, o + 46 + n);
    const s = plek + 30 + b.readUInt16LE(plek + 26); uit[naam] = b.subarray(s, s + len); o += 46 + n;
  }
  return uit;
}

module.exports = async function () {
  console.log('\nKoppelprogramma: downloaden en bijwerken');
  const echt = fs.readFileSync(path.join(ROOT, 'bord/bord.js'));
  const oud = Buffer.concat([echt, Buffer.from('\n// oudere versie\n')]);
  const s = await startServer();
  const map = () => { const m = tmpDir('bij'); fs.writeFileSync(path.join(m, 'bord.js'), oud); return m; };
  const lees = (m, f) => { try { return fs.readFileSync(path.join(m, f)); } catch (e) { return Buffer.alloc(0); } };
  // Start het programma (testmodus, zonder camera's) tot het stopt of de koppelcode toont
  const start = async (m, site, env = {}, extra = []) => {
    const c = spawn(process.execPath, ['bord.js', '--test', '--opnieuw', '--site=' + site, ...extra], { cwd: m, env: Object.assign({}, process.env, { HOME: m, USERPROFILE: m, BORD_HERSTART: '', BORD_NA_UPDATE: '' }, env), stdio: ['pipe', 'pipe', 'pipe'] });
    let log = ''; c.stdout.on('data', d => { log += d; }); c.stderr.on('data', d => { log += d; });
    for (let i = 0; i < 100 && c.exitCode === null && !/KOPPELCODE/.test(log); i++) await sleep(100);
    const code = c.exitCode;
    if (code === null) { const weg = new Promise(r => c.once('exit', r)); c.kill(); await weg; }
    return { code, log };
  };
  let nep;
  try {
    let r = await req(s.url + '/api/bord/versie');
    check('website geeft de vingerafdruk van bord.js', r.json && r.json.sha256 === crypto.createHash('sha256').update(echt).digest('hex'), r.json);
    const z = leesZip(Buffer.from(await (await fetch(s.url + '/api/bord/DartStruners-Bord.zip')).arrayBuffer())), D = 'DartStruners-Bord/';
    check('download bevat Start DartStrunersCamera.bat, bord.js en LEESMIJ.txt', Object.keys(z).join() === ['Start DartStrunersCamera.bat', 'bord.js', 'LEESMIJ.txt'].map(x => D + x).join(), Object.keys(z));
    check('bord.js in de download is de nieuwste', z[D + 'bord.js'] && z[D + 'bord.js'].equals(echt));
    check('Start DartStrunersCamera.bat heeft overal Windows-regeleinden', !/[^\r]\n/.test(String(z[D + 'Start DartStrunersCamera.bat'])));

    // De startknop op de website: nieuwe én oude naam van het startbestand, ook in een map met haakjes
    const bron = String(echt), stuk = r => (r.exec(bron) || [''])[0];
    const kies = er => new Function('fs', 'path', '__dirname', stuk(/const startBestand = .*/) + ';return startBestand()')({ existsSync: p => er.includes(path.basename(p)) }, path, '/x');
    check('startknop gebruikt Start DartStrunersCamera.bat', kies(['Start DartStrunersCamera.bat', 'START-BORD.bat']) === 'Start DartStrunersCamera.bat');
    check('startknop blijft werken met alleen het oude START-BORD.bat', kies(['START-BORD.bat']) === 'START-BORD.bat');
    const opdracht = new Function(stuk(/function startOpdracht[\s\S]*?\n}/) + ';return startOpdracht')();
    check('startknop: gewone map', opdracht('C:\\Mijn map', 'a b.bat', 'cmd').endsWith('/min "C:\\Mijn map\\a b.bat" --website'), opdracht('C:\\Mijn map', 'a b.bat', 'cmd'));
    check('startknop: map met haakjes start vanuit die map', opdracht('C:\\Bord (1)', 'a b.bat', 'cmd').endsWith('/d "C:\\Bord (1)" cmd /s /c ""a b.bat" --website""'), opdracht('C:\\Bord (1)', 'a b.bat', 'cmd'));

    let m = map(); r = await start(m, s.url, { BORD_HERSTART: '1' });
    check('oude versie werkt zichzelf bij en vraagt om een herstart (code 75)', r.code === 75 && lees(m, 'bord.js').equals(echt), r.code + ' ' + r.log.slice(-300));
    check('vorige versie blijft bewaard', lees(m, 'bord-vorige.js').equals(oud));
    r = await start(m, s.url, { BORD_HERSTART: '1' });
    check('nieuwste versie start gewoon door', r.code === null && !/Bijwerken/.test(r.log), r.log.slice(-300));

    m = map(); r = await start(m, s.url);
    check('met een oude START-BORD.bat: bijgewerkt, maar deze keer gewoon doorstarten', r.code === null && lees(m, 'bord.js').equals(echt), r.log.slice(-300));
    m = map(); r = await start(m, s.url, { BORD_HERSTART: '1' }, ['--geen-update']);
    check('--geen-update laat de versie staan', r.code === null && lees(m, 'bord.js').equals(oud));
    m = map(); r = await start(m, s.url, { BORD_HERSTART: '1', BORD_NA_UPDATE: '2' });
    check('teruggezet na vastlopen: niet meteen weer bijwerken', r.code === null && lees(m, 'bord.js').equals(oud) && /teruggezet/.test(r.log), r.log.slice(-300));

    // Een website die iets verkeerds geeft: de koppeling zelf gaat door naar de echte tijdelijke server
    let versie, inhoud;
    nep = http.createServer((q, a) => {
      if (q.url === '/api/bord/versie') return a.end(JSON.stringify(versie));
      if (q.url === '/api/bord/bord.js') return a.end(inhoud);
      if (q.url === '/api/koppel/nieuw') return fetch(s.url + q.url, { method: 'POST' }).then(x => x.text()).then(t => a.end(t));
      a.statusCode = 404; a.end();
    });
    await new Promise(k => nep.listen(0, '127.0.0.1', k));
    const U = 'http://127.0.0.1:' + nep.address().port, vinger = b => crypto.createHash('sha256').update(b).digest('hex');
    versie = { sha256: vinger(echt) }; inhoud = echt.subarray(0, 500);
    m = map(); r = await start(m, U, { BORD_HERSTART: '1' });
    check('half binnengekomen bestand wordt niet gebruikt', r.code === null && lees(m, 'bord.js').equals(oud) && !fs.existsSync(path.join(m, 'bord-nieuw.js')), r.log.slice(-300));
    inhoud = Buffer.from('dit is { geen programma'); versie = { sha256: vinger(inhoud) };
    m = map(); r = await start(m, U, { BORD_HERSTART: '1' });
    check('kapot programma wordt niet gebruikt', r.code === null && lees(m, 'bord.js').equals(oud), r.log.slice(-300));
  } finally { if (nep) { nep.closeAllConnections && nep.closeAllConnections(); nep.close(); } await s.stop(); }
};
