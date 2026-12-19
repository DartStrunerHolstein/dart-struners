// Hulpjes voor de controles: een eigen tijdelijke server starten, verzoeken doen, resultaten tellen.
// Geen extra pakketten nodig. De echte gegevens worden nooit aangeraakt: elke server krijgt een lege tijdelijke map.
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');

const ROOT = path.join(__dirname, '..');
const ADMIN = '9876';

let goed = 0, fout = 0;
function check(naam, ok, extra) {
  if (ok) { goed++; console.log('  GOED  ' + naam); }
  else { fout++; console.log('  FOUT  ' + naam + (extra !== undefined ? '  →  ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); }
}
function uitslag() { return { goed, fout }; }

const sleep = ms => new Promise(r => setTimeout(r, ms));
const tmpDir = naam => fs.mkdtempSync(path.join(os.tmpdir(), 'ds-' + naam + '-'));

function vrijePoort() {
  return new Promise((res, rej) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); s.on('error', rej); });
}

// Start server.js met een lege datamap. Geeft { url, stop, data, log } terug.
async function startServer(env = {}) {
  const port = await vrijePoort(), data = tmpDir('data');
  const child = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    cwd: ROOT, env: Object.assign({}, process.env, { ADMIN_PIN: ADMIN, DATA_DIR: data, PORT: String(port), HOST: '127.0.0.1', TUNNEL: '' }, env),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let log = '';
  child.stdout.on('data', d => { log += d; });
  child.stderr.on('data', d => { log += d; });
  const url = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(url + '/healthz'); if (r.ok) break; } catch (e) {}
    if (child.exitCode !== null) throw new Error('Server stopte meteen:\n' + log);
    await sleep(100);
  }
  return {
    url, data, child,
    log: () => log,
    stop: () => new Promise(r => { if (child.exitCode !== null) return r(); child.once('exit', () => r()); child.kill(); })
  };
}

// Verzoek doen; geeft { status, json, text } terug
async function req(url, { method = 'GET', body, headers = {}, timeout = 8000 } = {}) {
  const r = await fetch(url, {
    method, signal: AbortSignal.timeout(timeout),
    headers: Object.assign(body !== undefined ? { 'Content-Type': 'application/json' } : {}, headers),
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch (e) {}
  return { status: r.status, json, text, headers: r.headers };
}

module.exports = { ROOT, ADMIN, check, uitslag, sleep, tmpDir, vrijePoort, startServer, req };
