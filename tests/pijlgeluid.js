// Controle: het geluid in de app. Pijlen van de computer (zes inslagen, ijzerdraad, naast het bord), namen in de zinnen,
// en vooral: een score wordt altijd helemaal uitgesproken, ook als de volgende al binnenkomt.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check, startServer, req } = require('./hulp');
const lees = f => fs.readFileSync(path.join(ROOT, 'public/app', f), 'utf8');

module.exports = async function () {
  console.log('\nGeluid: pijlen, namen en hele scores');
  const speler = lees('00-geluid.js'), stem = lees('04-stem-en-wedstrijd.js'), bord = lees('07-monitorbord.js');
  let klok = 1e6; const gespeeld = [], timers = [];
  // Nagemaakte geluidsmotor: onthoudt wat er speelt, wat afliep en wat werd afgebroken
  const knoop = () => ({ connect() {}, gain: { value: 1 }, threshold: {}, knee: {}, ratio: {}, attack: {}, release: {} });
  class Motor { constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 8000; } resume() { return Promise.resolve(); } suspend() {}
    createDynamicsCompressor() { return knoop(); } createGain() { return knoop(); } createBuffer(a, n) { return { getChannelData: () => new Float32Array(n) }; }
    createBufferSource() { const s = { connect() {}, start() { if (!s.loop) gespeeld.push(s); }, stop() { s.af = true; } }; return s; }
    decodeAudioData(a, ok) { ok({ duration: 2, u: a }); } }
  const ctx = { window: { AudioContext: Motor }, navigator: {}, document: { addEventListener() {} }, Math, JSON, Object, Array, Promise, Error, Map, Set, Float32Array, String, Date: { now: () => klok },
    setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, clearTimeout() {}, setInterval() {}, clearInterval() {}, Audio: class { play() { return Promise.resolve(); } pause() {} },
    fetch: async u => ({ ok: true, arrayBuffer: async () => u }), speechSynthesis: { cancel() {} }, ev() {}, tv: false, monLocal: false, S: { sound: 1 }, packUrls: () => null, omrUrls: s => s[0], caller: () => true };
  vm.createContext(ctx);
  const a = stem.indexOf('// Reserve voor toestellen'), b = stem.indexOf('const DK='), c = stem.indexOf('function say('), d = stem.indexOf('const EVENTS=');
  const n1 = stem.indexOf('function naamKey('), n2 = stem.indexOf('const spelOpen=');
  vm.runInContext('let aq=[],acur=null;' + speler + bord + stem.slice(n1, n2) + stem.slice(a, b) + stem.slice(c, d) + '\n;Object.assign(this,{say,gTik,pijlSoort,pijlKies,pijlSpeel,naamKey,zetB:o=>{pijlB=o}})', ctx);
  const rust = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); }, klaar = async () => { gespeeld[gespeeld.length - 1].onended(); await rust(); }, wat = () => gespeeld.map(s => s.buffer.u).join(' ');
  ctx.gTik();
  ctx.say('60', false, [['60']]); await rust(); ctx.say('x', false, [['yr_40']]); await rust();
  ctx.say('100', false, [['100']]); await rust();
  check('de score die klinkt wordt nooit afgebroken door de volgende', gespeeld.length === 1 && !gespeeld[0].af, wat());
  await klaar();
  check('daarna meteen de nieuwe score, niet het oude "you require"', wat() === '60 100', wat());
  await klaar();
  ctx.zetB({ raak_1: { duration: .3, u: 'pijl' } }); ctx.pijlSpeel('raak_1', 0); let start = -1;
  const oud = Motor.prototype.createBufferSource; Motor.prototype.createBufferSource = function () { const s = oud.call(this), st = s.start; s.start = t => { start = t; st(t); }; return s; };
  ctx.say('45', false, [['45']]); await rust();
  check('de omroeper wacht tot de pijl zit', start > .3 && start < .6, start);

  // Pijlen: waar komt hij neer?
  const R = (r, gr) => ctx.pijlSoort(Math.sin(gr * Math.PI / 180) * r, Math.cos(gr * Math.PI / 180) * r);
  check('midden in een vak klinkt als een gewone inslag', [R(.4, 0), R(.605, 0), R(.8, 18), R(0, 0)].every(x => x === 'raak'), [R(.4, 0), R(.605, 0), R(.8, 18), R(0, 0)]);
  check('op een draad tikt hij tegen het ijzer', [R(.582, 0), R(.953, 5), R(1, 0), R(.4, 9), R(.8, 27), R(.0935, 40)].every(x => x === 'draad'), [R(.582, 0), R(.953, 5), R(1, 0), R(.4, 9), R(.8, 27), R(.0935, 40)]);
  check('naast het bord klinkt weer anders', R(1.1, 30) === 'naast' && R(1.3, 200) === 'naast');
  const reeks = Array.from({ length: 300 }, () => ctx.pijlKies('raak'));
  check('zes verschillende inslagen, nooit twee keer dezelfde achter elkaar', new Set(reeks).size === 6 && reeks.every((x, i) => !i || x !== reeks[i - 1]));

  // Namen
  const x = { n_patrick: [0, 1], n_lukelittler: [0, 1], n_luke: [0, 1] };
  check('namen: voluit, voornaam, hoofdletters en onbekend', ctx.naamKey(x, 'n:Luke Littler') === 'n_lukelittler' && ctx.naamKey(x, 'v:Luke Littler (2)') === 'n_luke' && ctx.naamKey(x, 'n:PATRICK de Boer') === 'n_patrick' && ctx.naamKey(x, 'n:Xyz') === null && ctx.naamKey(null, 'n:Patrick') === null);
  const s = await startServer();
  try {
    // Het grote stemmenbestand maakt plaats voor een score die nu nodig is, en gaat daarna verder waar het was
    const bin1 = fs.readFileSync(path.join(ROOT, 'public/stem/omroeper-1.bin')), vraag = []; let onder;
    const c2 = { fetch: async (u, o) => { vraag.push(o.headers.Range || 'begin'); const r = await fetch(s.url + u, o); if (vraag.length > 1) return r;
      const l = r.body.getReader(); let k = 0; return { ok: true, status: 200, body: { getReader: () => ({ read: async () => { if (k++ < 2) return l.read(); if (k === 3) onder(); return new Promise((_, fout) => o.signal.addEventListener('abort', () => { l.cancel().catch(() => {}); fout(new Error('stop')); })); } }) } }; },
      AbortController, Blob, setTimeout, clearTimeout, Promise, Error, Math, OMR_V: 9 };
    vm.createContext(c2); vm.runInContext(stem.slice(stem.indexOf('let omrNood='), stem.indexOf('function omrUrls(')) + ';Object.assign(this,{omrBin,omrVoorrang,omrStuk})', c2);
    const o = { u: {} }, stil = new Promise(r => { onder = r; }), werk = c2.omrBin(1, o); await stil;
    const lijst = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/stem/omroeper-1.json'))), eerste = Object.keys(lijst).find(k => lijst[k][0] === 0), [, len] = lijst[eerste]; o.x = lijst;
    check('wat al binnen is, is meteen te gebruiken', o.len > len && Buffer.from(await c2.omrStuk(o, eerste).arrayBuffer()).equals(bin1.subarray(0, len)), o.len);
    const tot = o.len; c2.omrVoorrang(1); await new Promise(r => setTimeout(r, 250)); const inNood = vraag.length; c2.omrVoorrang(-1);
    const heel = Buffer.from(await (await werk).arrayBuffer());
    check('een score gaat voor: het grote bestand wacht zolang', inNood === 1, vraag);
    check('daarna gaat het verder waar het was en is het precies compleet', vraag.join() === 'begin,bytes=' + tot + '-' && heel.equals(bin1), vraag);
    const ix = {}; for (const f of ['pijlen', 'namen-1', 'namen-2', 'omroeper-1', 'omroeper-2']) {
      const j = await req(s.url + '/stem/' + f + '.json'); ix[f] = j.json || {}; const bin = fs.readFileSync(path.join(ROOT, 'public/stem', f + '.bin'));
      check(f + ': elk geluid klopt met de inhoudsopgave', j.status === 200 && Object.values(ix[f]).length > 11 && Object.values(ix[f]).every(([p, l]) => l > 500 && p + l <= bin.length && bin[p] === 0xff && (bin[p + 1] & 0xe0) === 0xe0)); }
    check('alle pijlgeluiden zijn er', ['raak_1', 'raak_6', 'draad_1', 'draad_4', 'naast_1', 'naast_2'].every(k => ix.pijlen[k]) && (await fetch(s.url + '/stem/pijlen.bin')).status === 200);
    const nieuw = ['start', 'wint', 'is_killer', 'is_eruit', ...Array.from({ length: 15 }, (_, i) => 'ln_' + (i + 1))];
    check('elke omroeper heeft de zinnen waar een naam in past', [1, 2].every(n => nieuw.every(k => ix['omroeper-' + n][k])));
    const profs = require('../carriere-tour').PROFS.map(p => p.n), mist = profs.filter(p => [1, 2].some(n => !ctx.naamKey(ix['namen-' + n], 'n:' + p)));
    check('elke prof wordt bij naam genoemd', !mist.length, mist);
    check('één naam is los op te halen, het hele namenbestand niet', (await fetch(s.url + '/stem/namen-1/n_patrick.mp3')).status === 200 && (await fetch(s.url + '/stem/namen-1.bin')).status === 404);
  } finally { await s.stop(); }
};
