// Controle 20: de omroeper klinkt ook als het grote geluidsbestand nog niet binnen is (trage verbinding).
// Was fout: de app viel dan terug op de stem van het toestel (op een telefoon vaak stil) en begon elke 15 seconden opnieuw met ophalen.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check, startServer } = require('./hulp');

module.exports = async function () {
  console.log('\nOmroeper bij een trage verbinding');
  const code = fs.readFileSync(path.join(ROOT, 'public/app/04-stem-en-wedstrijd.js'), 'utf8'), stuk = code.slice(code.indexOf('const OMR_N='), code.indexOf('const spelOpen='));
  const lijst = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/stem/omroeper-1.json'), 'utf8')), opgehaald = []; let klok = 1e6, binnen;
  const ctx = { openId: 'C0', S: { tid: 1, comp: { players: [] } }, caller: () => true, Date: { now: () => klok }, Math, JSON, Object, Array, Promise, Error, AbortController, setTimeout: () => 0, clearTimeout() {}, URL: { createObjectURL: () => 'blob:x' },
    fetch: async u => { opgehaald.push(u); return { ok: true, json: async () => lijst, blob: () => new Promise(r => { binnen = r; }) }; } };
  vm.createContext(ctx); vm.runInContext(stuk + '\n;Object.assign(this,{omrUrls,omrLaad,omrNr})', ctx);
  const wacht = () => new Promise(r => setImmediate(r)), n = ctx.omrNr();
  ctx.omrLaad(n); for (let i = 0; i < 5; i++) await wacht();
  const u = ctx.omrUrls([['37']]) || [];
  check('score klinkt al terwijl het grote bestand nog onderweg is', u.length === 1 && u[0].startsWith('/stem/omroeper-' + n + '/37.mp3'), u);
  for (let i = 0; i < 10; i++) { klok += 20000; ctx.omrLaad(n); ctx.omrUrls([['60']]); await wacht(); }
  check('het grote bestand wordt maar één keer opgehaald, hoe lang het ook duurt', opgehaald.filter(x => x.includes('.bin')).length === 1, opgehaald);
  binnen({ slice: () => ({}) }); for (let i = 0; i < 5; i++) await wacht();
  check('daarna komt het geluid uit het grote bestand', (ctx.omrUrls([['37']]) || [])[0] === 'blob:x');

  const s = await startServer();
  try {
    const bin = fs.readFileSync(path.join(ROOT, 'public/stem/omroeper-1.bin')), [a, l] = lijst['37'], pad = s.url + '/stem/omroeper-1/37.mp3', lees = async r => Buffer.from(await r.arrayBuffer());
    const r = await fetch(pad), deel = await fetch(pad, { headers: { Range: 'bytes=0-1' } }), rest = await fetch(pad, { headers: { Range: 'bytes=100-' } });
    check('de server geeft precies dat ene geluid', r.status === 200 && r.headers.get('content-type') === 'audio/mpeg' && (await lees(r)).equals(bin.subarray(a, a + l)));
    check('ook in stukjes, zoals een iPhone het vraagt', deel.status === 206 && deel.headers.get('content-range') === `bytes 0-1/${l}` && (await lees(deel)).length === 2 && (await lees(rest)).equals(bin.subarray(a + 100, a + l)));
    check('een geluid dat niet bestaat geeft een nette fout', (await Promise.all(['omroeper-1/bestaatniet', 'omroeper-9/37', 'omroeper-1/constructor'].map(x => fetch(s.url + '/stem/' + x + '.mp3')))).every(x => x.status === 404));
  } finally { await s.stop(); }
};
