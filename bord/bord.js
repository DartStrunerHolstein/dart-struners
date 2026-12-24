// De Dart Struners – doorgeefprogramma voor Autodarts
// Leest de pijlen die Autodarts op deze computer (of in het netwerk) herkent
// en stuurt ze door naar de website. Geen extra pakketten nodig (Node.js 18+).
//
// Starten:   node bord.js            (zoekt Autodarts en toont een koppelcode)
//            node bord.js --opnieuw  (nieuwe koppelcode en Autodarts opnieuw zoeken)
//            node bord.js --test     (zonder camera's: typ zelf pijlen, bijv. T20)
//            node bord.js --geen-update (sla het bijwerken via de website over)
//            node bord.js --site=https://…  (andere website, standaard dartstruners.alwaysdata.net)

'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');

const CONFIG = path.join(__dirname, 'bord-instellingen.json');
// Vaste kopie in de gebruikersmap: pak je de zip in een andere map uit, dan blijft de koppelcode toch hetzelfde
const CONFIG_VAST = path.join(require('os').homedir(), '.dart-struners-bord.json');
const args = process.argv.slice(2);
const TEST = args.includes('--test');
// Gestart via de knop 'Programma starten' op de website (dartstruners-bord://), zie websiteKoppeling()
const VANAF_WEBSITE = args.includes('--website');
const WIN = process.platform === 'win32';
const START = Date.now();
// Elke HB ms een teken van leven naar de website, zodat de telefoon snel ziet of de laptop nog verbonden is
const HB = 4000;
const SITE = ((args.find(a => a.startsWith('--site=')) || '').slice(7) || 'https://dartstruners.alwaysdata.net').replace(/\/+$/, '');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const lijnen = [], wachters = [];
rl.on('line', l => { const w = wachters.shift(); if (w) w(String(l || '').trim()); else lijnen.push(String(l || '').trim()); });
const ask = q => { process.stdout.write(q); return lijnen.length ? Promise.resolve(lijnen.shift()) : new Promise(r => wachters.push(r)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tijd = () => new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
// Alles wat in het venster komt, gaat ook naar bord-verbinding.txt (handig om achteraf te zien waarom iets wegviel)
const VLOG = path.join(__dirname, 'bord-verbinding.txt');
const log = (...a) => {
  console.log(`[${tijd()}]`, ...a);
  sch.regels.push('[' + tijd() + '] ' + a.join(' ')); if (sch.regels.length > 40) sch.regels.shift();
  try {
    if (fs.existsSync(VLOG) && fs.statSync(VLOG).size > 2e6) fs.renameSync(VLOG, VLOG.replace('.txt', '-oud.txt'));
    fs.appendFileSync(VLOG, `[${new Date().toLocaleString('nl-NL')}] ${a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')}\n`);
  } catch (e) {}
};

async function get(url, ms = 1500) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r;
}

// ---------- website ----------
async function nieuweCode() {
  const r = await fetch(SITE + '/api/koppel/nieuw', { method: 'POST', signal: AbortSignal.timeout(10000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.id) throw new Error(d.error || 'website antwoordt ' + r.status);
  return d;
}
async function stuur(cfg, events, status) {
  const r = await fetch(SITE + '/api/koppel/' + cfg.id, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Secret': cfg.secret },
    body: JSON.stringify({ events, status: status && typeof status === 'object' ? { ...status, hb: HB } : status, t0: START }),
    signal: AbortSignal.timeout(8000)
  });
  if (r.status === 401 || r.status === 404) {
    // Alleen als de website zelf zegt dat dit bord onbekend is; een 404 van een tussenstation (bijv. tijdens het bijwerken) telt niet
    const t = await r.text().catch(() => '');
    const e = new Error('website antwoordt ' + r.status + (/Onbekend bord|Onjuist geheim/.test(t) ? ' (koppeling onbekend)' : '')); if (/Onbekend bord|Onjuist geheim/.test(t)) e.code = 404; throw e;
  }
  if (!r.ok) throw new Error('website antwoordt ' + r.status);
  return r.json().catch(() => ({}));
}
function toonCode(code) {
  console.log('');
  console.log('  ╔══════════════════════════════════════╗');
  console.log('  ║        KOPPELCODE:   ' + code.split('').join(' ') + '         ║');
  console.log('  ╚══════════════════════════════════════╝');
  console.log('  Tik op je telefoon (of tablet/computer) in de wedstrijd op "Camera"');
  console.log('  en typ deze code. Dat hoeft maar één keer: hij wordt onthouden.\n');
}

// ---------- Autodarts zoeken ----------
async function isAutodarts(base) {
  try { const r = await get(base + '/api/state', 1200); const d = await r.json(); return d && typeof d === 'object' && ('numThrows' in d || 'status' in d || 'connected' in d); }
  catch (e) { return false; }
}
async function zoekInNetwerk() {
  const nets = [];
  for (const list of Object.values(os.networkInterfaces())) for (const n of list || []) {
    if (n.family === 'IPv4' && !n.internal && /^(10|172|192)\./.test(n.address)) nets.push(n.address.split('.').slice(0, 3).join('.'));
  }
  const uniek = [...new Set(nets)], gevonden = [];
  if (!uniek.length) return gevonden;
  console.log('Zoeken in ' + uniek.map(n => n + '.x').join(', ') + ' … (duurt hooguit een halve minuut)');
  for (const net of uniek) {
    const ips = Array.from({ length: 254 }, (_, i) => `${net}.${i + 1}`);
    for (let i = 0; i < ips.length; i += 64) {
      await Promise.all(ips.slice(i, i + 64).map(async ip => { if (await isAutodarts(`http://${ip}:3180`)) gevonden.push(`http://${ip}:3180`); }));
    }
  }
  return gevonden;
}

// ---------- Autodarts automatisch vinden ----------
async function vindBord(oud, netwerk = true) {
  if (oud && await isAutodarts(oud)) return oud;
  for (const b of ['http://127.0.0.1:3180', 'http://localhost:3180']) if (await isAutodarts(b)) return b;
  if (!netwerk) return null;
  const g = await zoekInNetwerk();
  if (g.length === 1) return g[0];
  if (g.length > 1) {
    console.log('Meerdere borden gevonden:');
    g.forEach((b, i) => console.log(`  ${i + 1}) ${b}`));
    // kiezen kan op het scherm of door hier het nummer te typen
    const opScherm = new Promise(r => { sch.kies = r; }); sch.borden = g; sch.ad = 'kies';
    const c = await Promise.race([ask('Welk bord? Typ het nummer: '), opScherm]);
    sch.kies = null; sch.borden = []; sch.ad = 'zoekt';
    return g[Number(c) - 1] || g[0];
  }
  return null;
}

// ---------- pijlen omzetten ----------
// Autodarts geeft pijlen in verschillende vormen door, afhankelijk van de versie, bijv.
//   { segment: { name: 'T20', number: 20, multiplier: 3, bed: 'Triple' } }
//   { segmentName: 'T20', number: 20, multiplier: 3 }   of   { name: 'D16', score: 32 }
// We lezen alles wat er is en vallen terug op de naam van het vak.
const getal = v => { const x = Number(v); return v === null || v === undefined || v === '' || !Number.isFinite(x) ? null : x; };
function uitNaam(name) {
  const a = String(name || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!a) return null;
  if (/^(BULL|BULLSEYE|DB|D25|DBULL|INNERBULL|50)$/.test(a)) return { n: 25, m: 2 };
  if (/^(25|SB|OB|S25|SBULL|OUTERBULL|SINGLEBULL)$/.test(a)) return { n: 25, m: 1 };
  if (/^(M\d*|MISS|MIS|OUT|OUTSIDE|BOUNCE|BOUNCER|0)$/.test(a)) return { n: 0, m: 0 };
  let x = /^(SO|SI|S|D|T|TRIPLE|DOUBLE|SINGLE)?-?(\d{1,2})$/.exec(a);
  if (x && +x[2] >= 1 && +x[2] <= 20) { const p = x[1] || 'S'; return { n: +x[2], m: p[0] === 'T' ? 3 : p[0] === 'D' ? 2 : 1 }; }
  return null;
}
function uitBed(bed) {
  const b = String(bed || '').toLowerCase();
  if (!b) return null;
  if (b.includes('outside') || b.includes('miss')) return 0;
  if (b.includes('triple') || b.includes('treble')) return 3;
  if (b.includes('double')) return 2;
  if (b.includes('single')) return 1;
  return null;
}
function omzet(t) {
  t = t && typeof t === 'object' ? t : {};
  const sg = t.segment && typeof t.segment === 'object' ? t.segment : {};
  const naam = sg.name ?? sg.segmentName ?? t.segmentName ?? t.segment_name ?? (typeof t.segment === 'string' ? t.segment : undefined) ?? t.name ?? t.field ?? '';
  let n = getal(sg.number ?? t.number ?? t.segmentNumber ?? t.sector);
  let m = getal(sg.multiplier ?? t.multiplier ?? t.mult);
  if (m === null) m = uitBed(sg.bed ?? t.bed);
  const score = getal(t.score ?? sg.score ?? t.points ?? t.value);
  const vn = uitNaam(naam);
  if (vn && (n === null || m === null)) { if (n === null) n = vn.n; if (m === null) m = vn.m; }
  if (n !== null && m === null) m = n === 0 ? 0 : 1;
  if (n === null && score !== null && m) n = score / m;
  if (n === null && vn) { n = vn.n; m = vn.m; }
  if (n === null) { n = 0; m = 0; }
  if (n === 50) { n = 25; m = 2; }
  if (n === 25 && m >= 2) m = 2;
  if (t.bouncer === true || t.bounceOut === true) { n = 0; m = 0; }
  if (m === 0 || !(n === 25 || (n >= 1 && n <= 20))) { n = 0; m = 0; }
  const out = { n, m, name: n === 0 ? 'Mis' : n === 25 ? (m === 2 ? 'Bull' : '25') : (m === 3 ? 'T' : m === 2 ? 'D' : '') + n };
  // plek op het bord (voor het dartbord op de monitor): bull = (0,0), y omhoog = richting de 20
  // Autodarts v2 geeft coordsX/coordsY (1 = buitenrand dubbel); oudere versies coords: {x, y}
  const c = t.coords && typeof t.coords === 'object' ? t.coords : null;
  const cx = getal(t.coordsX) !== null ? getal(t.coordsX) : c ? getal(c.x) : null, cy = getal(t.coordsY) !== null ? getal(t.coordsY) : c ? getal(c.y) : null;
  if (cx !== null && cy !== null && !(t.bouncer === true)) { out.x = cx; out.y = cy; }
  return out;
}
// Ruwe gegevens van de eerste pijlen bewaren, zodat we kunnen zien wat Autodarts precies stuurt
const LOGF = path.join(__dirname, 'bord-log.txt');
let gelogd = 0;
function bewaarRuw(t, p) {
  if (gelogd >= 60) return;
  gelogd++;
  try { fs.appendFileSync(LOGF, `[${new Date().toISOString()}] ${p.name}  <=  ${JSON.stringify(t)}\n`); } catch (e) {}
  if (gelogd <= 3 || p.name === 'Mis') console.log('   (Autodarts gaf: ' + JSON.stringify(t).slice(0, 220) + ')');
}

// ---------- hoofdlus ----------
let onbekendSinds = 0, onbekendGemeld = false, queue = [], bezig = false, laatsteStatus = null, fouten = 0, telefoon = null, fotoGewild = false;
async function verstuur(cfg, force) {
  if (bezig || (!queue.length && !force)) return;
  bezig = true;
  const batch = queue.slice(0, 20);
  try {
    const d = await stuur(cfg, batch, laatsteStatus);
    queue = queue.slice(batch.length);
    if (d && typeof d.foto === 'boolean') fotoGewild = d.foto;
    if (d && d.oud) { log('Er draait een nieuwer doorgeefprogramma met dezelfde koppelcode. Dit venster stopt nu.'); process.exit(0); }
    if (d && typeof d.telefoon === 'boolean' && d.telefoon !== telefoon) { const was = telefoon; telefoon = d.telefoon; if (telefoon) log('Telefoon gekoppeld ✓ De pijlen tellen mee.'); else if (was) log('Geen telefoon meer gekoppeld. Koppelcode: ' + cfg.code); }
    if (fouten) log('Weer verbonden met de website ✓ (na ' + fouten + ' mislukte pogingen)');
    fouten = 0; onbekendSinds = 0; sch.verstuurd = true;
  } catch (e) {
    // Nooit zomaar stoppen: blijven proberen. Alleen als de website een kwartier lang zegt dat de koppeling onbekend is, een duidelijke melding.
    if (e.code === 404) { if (!onbekendSinds) onbekendSinds = Date.now(); if (Date.now() - onbekendSinds > 15 * 60e3 && !onbekendGemeld) { onbekendGemeld = true; log('De website kent deze koppeling niet meer. Sluit dit venster en start opnieuw met: "Start DartStrunersCamera.bat" --opnieuw'); } }
    else onbekendSinds = 0;
    if (fouten++ % 10 === 0) log('Website niet bereikbaar (' + e.message + '). Ik probeer het steeds opnieuw…');
  }
  bezig = false;
  if (queue.length) setTimeout(() => verstuur(cfg), fouten ? 2000 : 0);
}
// Elke pijl krijgt een eigen nummer, zodat de website hem niet dubbel telt als hij opnieuw verstuurd wordt
const RUN = Math.random().toString(36).slice(2, 10).replace(/[^a-z0-9]/g, 'x').padEnd(6, 'x'); let evNr = 0;
function pijl(cfg, ev) { ev.u = RUN + '-' + (++evNr); queue.push(ev); verstuur(cfg); }

async function telCameras(cfg) {
  // Autodarts geeft ook voor niet-bestaande camera's een (leeg) plaatje; vraag daarom eerst hoeveel camera's er zijn
  try { const d = await (await get(cfg.board + '/api/system', 2500)).json(), c = d && d.calibration && d.calibration.cams; if (Array.isArray(c) && c.length) return Math.min(6, c.length); } catch (e) {}
  let n = 0;
  for (let i = 0; i < 3; i++) { try { const r = await fetch(cfg.board + '/api/img/cams/' + i, { signal: AbortSignal.timeout(3000) }); await r.arrayBuffer(); if (!r.ok) break; n++; } catch (e) { break; } }
  return n;
}
// ---------- je echte bord: het rechtgetrokken beeld van Autodarts ----------
// Autodarts kan het camerabeeld recht van voren geven, met de eigen kalibratie erin verwerkt (warp=true). Dat beeld gaat na elke pijl
// en na het uithalen naar het scherm op de laptop en naar de monitor-weergave. Geeft deze Autodarts het niet, dan tekent de monitor het bord zelf.
// z = halve beeldbreedte ten opzichte van de buitenrand van de dubbel; bij te stellen op het scherm ('Bord bijstellen').
const beeld = { v: 0, buf: null, ok: null, naam: '', nodig: null, t: null, bezig: false, probeerAt: 0, reeks: 0 };
const BEELD_Z = 1.33;
const beeldZ = cfg => cfg && cfg.beeldZ >= 0.9 && cfg.beeldZ <= 2.4 ? cfg.beeldZ : BEELD_Z, beeldCam = cfg => cfg && cfg.beeldCam > 0 && cfg.beeldCam < 6 ? Math.floor(cfg.beeldCam) : 0;
// Uit een doorlopende stroom plaatjes (MJPEG) precies het eerste hele plaatje halen
function eersteJpeg(buf, kop) {
  const a = buf.indexOf(Buffer.from([0xff, 0xd8])); if (a < 0) return null;
  const l = kop ? /content-length:\s*(\d+)/i.exec(buf.subarray(0, a).toString('latin1')) : null;
  if (l) return buf.length >= a + +l[1] ? buf.subarray(a, a + +l[1]) : null;
  const e = buf.indexOf(Buffer.from([0xff, 0xd9]), a + 2); return e < 0 ? null : buf.subarray(a, e + 2);
}
async function haalBordbeeld(cfg) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000);
  try {
    const r = await fetch(cfg.board + '/api/streams/live?cam=' + beeldCam(cfg) + '&warp=true&update=always', { signal: stop.signal, cache: 'no-store' });
    const soort = r.headers.get('content-type') || '';
    if (!r.ok || !/^(multipart\/|image\/jpeg)/i.test(soort)) throw new Error('geen beeld (' + r.status + ')');
    let buf = Buffer.alloc(0);
    for await (const d of r.body) {
      buf = Buffer.concat([buf, Buffer.from(d)]);
      const j = eersteJpeg(buf, /^multipart/i.test(soort)); if (j) return Buffer.from(j);
      if (buf.length > 3e6) break;
    }
    throw new Error('geen heel beeld');
  } finally { clearTimeout(t); stop.abort(); }
}
const beeldGewild = () => !TEST && (fotoGewild || Date.now() - sch.gezien < 5000);
function vraagBeeld(cfg, naam, ms = 250) { // even wachten tot de pijl stil zit
  if (!beeldGewild()) return;
  beeld.nodig = naam; clearTimeout(beeld.t); beeld.t = setTimeout(() => nieuwBeeld(cfg), ms);
}
async function nieuwBeeld(cfg) {
  if (beeld.bezig || beeld.nodig === null) return;
  beeld.bezig = true; const naam = beeld.nodig; beeld.nodig = null; beeld.probeerAt = Date.now();
  try {
    beeld.buf = await haalBordbeeld(cfg); beeld.v++; beeld.naam = naam;
    if (beeld.ok !== true) log('Autodarts geeft het beeld van je echte bord door ✓');
    beeld.ok = true;
    if (fotoGewild) await stuurBeeld(cfg);
  } catch (e) { if (!beeld.v && beeld.ok === null) { beeld.ok = false; log('Deze Autodarts geeft geen beeld van het hele bord door (' + e.message + '). De monitor tekent het bord dan zelf.'); } else if (beeld.ok) log('Bordbeeld lukte even niet (' + e.message + ').'); }
  beeld.bezig = false;
  if (beeld.nodig !== null) nieuwBeeld(cfg);
}
let beeldVerstuurd = 0;
async function stuurBeeld(cfg) {
  // pijlen gaan altijd voor: eerst wachten tot alle pijlberichten verstuurd zijn
  for (let w = 0; w < 30 && (bezig || queue.length); w++) await sleep(100);
  if (beeld.nodig !== null) return; // er komt al een nieuwer beeld aan
  const v = beeld.v;
  const r = await fetch(SITE + '/api/koppel/' + cfg.id + '/foto?b=' + (++beeld.reeks) + '&c=0&n=1&w=1&z=' + beeldZ(cfg) + '&t0=' + START + '&p=' + encodeURIComponent(beeld.naam), { method: 'POST', headers: { 'Content-Type': 'image/jpeg', 'X-Secret': cfg.secret }, body: beeld.buf, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('website ' + r.status);
  beeldVerstuurd = v;
}
// Gaat het scherm of de monitor open, dan hoort er meteen een beeld te staan; lukt het niet, dan eens per halve minuut opnieuw proberen
function houBeeldBij(cfg) {
  if (!beeldGewild() || beeld.bezig || beeld.nodig !== null || Date.now() - beeld.probeerAt < (beeld.ok === false || beeld.probeerAt && !beeld.v ? 30000 : 3000)) return;
  if (!beeld.v || (fotoGewild && beeldVerstuurd !== beeld.v)) vraagBeeld(cfg, beeld.naam, 0);
}

// Opdrachten van de telefoon: Autodarts resetten als de beurt in de app al klaar is
// (bijv. een gemiste pijl met de hand als Mis ingevuld), anders wacht Autodarts nog op die pijl.
let negeerTakeoutTot = 0;
async function resetBord(cfg) {
  for (const m of ['POST', 'PUT']) {
    try {
      const r = await fetch(cfg.board + '/api/reset', { method: m, signal: AbortSignal.timeout(3000) });
      if (r.ok) { negeerTakeoutTot = Date.now() + 5000; log('Autodarts gereset ✓'); return true; }
    } catch (e) {}
  }
  log('Autodarts resetten lukte niet. Druk zo nodig in Autodarts zelf op Reset.');
  return false;
}
// ---------- Autodarts in de gaten houden (alleen meldingen, geen automatische acties) ----------
// gz = gezondheid: 'ok' | 'hangt' (blijft op oranje/takeout) | 'kalib' (Autodarts meldt zelf: niet gekalibreerd) | 'weg'
const gezond = { gz: 'ok', gm: '', kb: '', kbAt: 0, hangtSinds: 0 };
function zetGezond(gz, gm) { if (gezond.gz !== gz || gezond.gm !== gm) { gezond.gz = gz; gezond.gm = gm; if (gz !== 'ok') log('⚠ ' + gm); else log('Autodarts weer in orde ✓'); verstuurLater(); } }
let verstuurT = null;
function verstuurLater() { clearTimeout(verstuurT); verstuurT = setTimeout(() => { if (CFG) verstuur(CFG, true); }, 300); }
let CFG = null;
// Alleen kijken, nooit zelf ingrijpen: kalibreren en resetten gebeurt alleen als iemand op de knop drukt.
// Autodarts zegt zelf of de camera's gekalibreerd zijn (/api/system → calibration)
let sysAt = 0, kalStatus = 'ok', kalSnelTot = 0; // kalSnelTot: na de knop Kalibreren even vaker kijken
async function checkSysteem(cfg) {
  if (Date.now() - sysAt < (kalStatus === 'bezig' || Date.now() < kalSnelTot ? 2000 : 30000)) return; sysAt = Date.now();
  try {
    const d = await (await get(cfg.board + '/api/system', 2500)).json(), c = d && d.calibration;
    if (!c || typeof c !== 'object') return;
    const cams = Array.isArray(c.cams) ? c.cams : [], bezig = cams.some(x => x && x.calibrating);
    const fout = cams.map((x, i) => x && (x.calibrated === false || x.fitFailed) ? i + 1 : 0).filter(Boolean);
    const nu = bezig ? 'bezig' : (c.calibrated === false || fout.length) ? 'nee' : 'ok';
    sch.cams = cams.map(x => !x ? '' : x.calibrating ? 'bezig' : x.calibrated === false || x.fitFailed ? 'nee' : 'ok');
    if (nu === kalStatus) return; kalStatus = nu;
    if (nu === 'bezig') { gezond.kb = 'gestart'; verstuurLater(); }
    else if (nu === 'nee') zetGezond('kalib', fout.length ? 'Camera ' + fout.join(' en ') + ' meldt in Autodarts: niet gekalibreerd. Kalibreer in Autodarts zelf.' : 'Autodarts meldt: niet gekalibreerd. Kalibreer in Autodarts zelf.');
    else { if (gezond.kb === 'gestart' || gezond.kb === 'bezig') gezond.kb = 'klaar'; if (gezond.gz === 'kalib') zetGezond('ok', ''); else verstuurLater(); }
  } catch (e) {}
}
// Blijft Autodarts lang op takeout (oranje) staan terwijl er niets gebeurt? Dan alleen een melding.
function checkStatus(num, status) {
  const st = String(status || ''), take = /takeout/i.test(st), bezig = /progress|started/i.test(st);
  if (!(take && (bezig || num < 3))) { gezond.hangtSinds = 0; if (gezond.gz === 'hangt') zetGezond('ok', ''); return; }
  if (!gezond.hangtSinds) gezond.hangtSinds = Date.now();
  if (Date.now() - gezond.hangtSinds > 45000 && gezond.gz !== 'hangt') zetGezond('hangt', 'Autodarts staat al even op oranje en telt niet. Druk zo nodig op Reset.');
}

async function luisterNaarOpdrachten(cfg) {
  let n = null;
  for (;;) {
    try {
      const r = await fetch(SITE + '/api/koppel/' + cfg.id + '/opdracht?n=' + (n === null ? -1 : n), { headers: { 'X-Secret': cfg.secret }, signal: AbortSignal.timeout(35000), cache: 'no-store' });
      if (r.status === 404 || r.status === 401) { await sleep(10000); continue; }
      const d = await r.json();
      if (d && Number.isFinite(d.n)) {
        if (n !== null && d.n !== n && d.cmd === 'reset') { if (TEST) log('(test) Opdracht ontvangen: Autodarts resetten'); else await resetBord(cfg); }
        n = d.n;
      }
    } catch (e) { await sleep(3000); }
  }
}

async function luisterNaarBord(cfg) {
  let vorige = null, weg = 0;
  log('Luisteren naar Autodarts op ' + cfg.board + ' …');
  for (;;) {
    try {
      const d = await (await get(cfg.board + '/api/state', 2000)).json();
      if (weg) { if (weg > 3) log('Autodarts weer bereikbaar ✓'); weg = 0; }
      const throws = Array.isArray(d.throws) ? d.throws : Array.isArray(d.darts) ? d.darts : Array.isArray(d.data && d.data.throws) ? d.data.throws : [];
      const num = Math.max(Number.isFinite(d.numThrows) ? d.numThrows : 0, throws.length);
      const nu = { num, names: throws.map(t => omzet(t).name), status: d.status, event: d.event };
      laatsteStatus = { connected: d.connected !== false, running: d.running !== false, status: String(d.status || ''), gz: gezond.gz, gm: gezond.gm, kb: gezond.kb, t0: START };
      checkStatus(num, d.status);
      checkSysteem(cfg);
      if (vorige === null) {
        log(`Verbonden met Autodarts ✓ (status: ${d.status || 'onbekend'}). Gooi maar!`);
      } else {
        // Minder pijlen dan net? Dan zijn de pijlen eruit gehaald (volgende beurt). Soms is er tussen twee metingen
        // alweer gegooid (bijv. Autodarts antwoordde even niet): dan zijn de pijlen die er nu staan nieuw, geen verbetering.
        let vanaf = vorige.num;
        if (num < vorige.num) {
          if (Date.now() < negeerTakeoutTot) negeerTakeoutTot = 0; // dit kwam door onze eigen reset
          else { log(num ? 'Pijlen eruit en alweer gegooid, nieuwe beurt' : 'Pijlen eruit, volgende beurt'); pijl(cfg, { k: 'takeout' }); }
          vanaf = 0; if (!num) vraagBeeld(cfg, '', 900);
        } else {
          // verbeterde pijl (in Autodarts aangepast)
          for (let i = 0; i < vorige.num; i++) {
            if (throws[i] && vorige.names[i] !== nu.names[i]) { const p = omzet(throws[i]); log(`Pijl ${i + 1} verbeterd: ${vorige.names[i]} → ${p.name}`); pijl(cfg, { k: 'fix', i, ...p }); }
          }
        }
        // nieuwe pijlen
        for (let i = vanaf; i < num; i++) {
          if (!throws[i]) continue;
          const p = omzet(throws[i]);
          log(`Pijl ${i + 1}: ${p.name}`);
          bewaarRuw(throws[i], p);
          pijl(cfg, { k: 'dart', i, ...p });
          vraagBeeld(cfg, p.name);
        }
        if (vorige.status !== nu.status && nu.status && !/^Throw$|^Takeout/.test(nu.status)) log('Autodarts: ' + nu.status);
      }
      vorige = nu; sch.num = num; sch.worp = nu.names; if (nu.names.length) sch.laatst = nu.names[nu.names.length - 1];
      houBeeldBij(cfg);
      if (sch.camAantal === null) { sch.camAantal = 0; telCameras(cfg).then(n => { sch.camAantal = n; }).catch(() => {}); }
    } catch (e) {
      // pas na een paar mislukte pogingen achter elkaar melden: één trage keer is geen storing
      if (weg >= 3) laatsteStatus = { connected: false, running: false, status: 'Niet bereikbaar', gz: 'weg', gm: 'Autodarts is niet bereikbaar op deze laptop. Staat Autodarts aan?', t0: START };
      if (weg++ % 25 === 3) log('Autodarts antwoordt niet op ' + cfg.board + '. Staat het programma aan?');
      await sleep(1000);
    }
    await sleep(150);
  }
}

// Testmodus: zelf pijlen typen
async function testModus(cfg) {
  laatsteStatus = { connected: true, running: true, status: 'Test', t0: START };
  console.log('\nTESTMODUS: typ een pijl en druk op Enter.');
  console.log('  Voorbeelden: 20  T20  D16  25  BULL  M (mis)   W = pijlen eruit   Q = stoppen\n');
  let i = 0;
  for (;;) {
    const a = (await ask('pijl> ')).toUpperCase();
    if (a === 'Q') process.exit(0);
    if (a === 'W') { pijl(cfg, { k: 'takeout' }); i = 0; continue; }
    let n, m;
    if (a === 'M' || a === '0') { n = 0; m = 0; }
    else if (a === 'BULL' || a === 'DB' || a === '50') { n = 25; m = 2; }
    else { const x = /^([SDT]?)(\d{1,2})$/.exec(a); if (!x) { console.log('Niet begrepen.'); continue; } n = +x[2]; m = x[1] === 'T' ? 3 : x[1] === 'D' ? 2 : 1; if (!((n >= 1 && n <= 20) || (n === 25 && m < 3))) { console.log('Bestaat niet.'); continue; } }
    const name = n === 0 ? 'Mis' : n === 25 ? (m === 2 ? 'Bull' : '25') : (m === 3 ? 'T' : m === 2 ? 'D' : '') + n;
    pijl(cfg, { k: 'dart', i: i, n, m, name });
    i = (i + 1) % 3;
  }
}

// ---------- het scherm op de laptop ----------
// Een gewoon venster in onze eigen stijl (Edge of Chrome zonder adresbalk) in plaats van het zwarte venster.
// Dit programma maakt de pagina zelf en is alleen op deze computer te bereiken (127.0.0.1). Knoppen werken alleen
// vanaf dat scherm zelf: een andere website kan ze niet indrukken (eigen kopregel, Host en Origin worden gecontroleerd).
// Alles staat in dit ene bestand, want alleen bord.js wordt op de laptops vanzelf bijgewerkt.
const SCHERM_POORT = 31801; // ook het slot: er draait maar één doorgeefprogramma tegelijk
const SCHERM = 'http://127.0.0.1:' + SCHERM_POORT + '/';
// ad: 'zoekt' | 'kies' (meerdere borden gevonden) | 'ok'
const sch = { cfg: null, ad: 'zoekt', borden: [], kies: null, vraag: false, website: null, worp: [], num: 0, laatst: '', cams: null, camAantal: null, regels: [], gezien: 0, wfout: '' };
function schermStatus() {
  const s = laatsteStatus || {}, adWeg = sch.ad === 'ok' && gezond.gz !== 'dubbel' && s.gz === 'weg';
  return {
    app: 'dartstruners', t0: START, test: TEST, code: sch.cfg && sch.cfg.code || '', web: !sch.cfg || !sch.verstuurd ? (sch.wfout || fouten ? 'weg' : 'wacht') : fouten >= 2 ? 'weg' : 'ok',
    telefoon: !!telefoon, ad: adWeg ? 'weg' : sch.ad, borden: sch.borden, adKnop: !!zoekAutodarts(), adUrl: sch.ad === 'ok' && sch.cfg && !TEST ? sch.cfg.board : '',
    running: s.running !== false, connected: s.connected !== false, take: /takeout/i.test(s.status || ''), worp: sch.worp, num: sch.num, laatst: sch.laatst,
    gz: gezond.gz, gm: gezond.gm, kal: kalStatus, cams: sch.cams, camAantal: sch.camAantal, vraag: sch.vraag, beeld: { v: beeld.v, ok: beeld.ok, z: beeldZ(sch.cfg), cam: beeldCam(sch.cfg) + 1 }, regels: sch.regels.slice(-14)
  };
}
// Snelkoppeling van Autodarts zoeken in het startmenu en op het bureaublad: dan maakt het niet uit waar het programma zelf staat
let adLnk, adLnkAt = 0;
function zoekAutodarts() {
  if (!WIN) return null;
  if (adLnk && fs.existsSync(adLnk)) return adLnk;
  if (Date.now() - adLnkAt < 30000) return null;
  adLnkAt = Date.now(); adLnk = null;
  const e = process.env, thuis = os.homedir();
  const mappen = [e.APPDATA && path.join(e.APPDATA, 'Microsoft/Windows/Start Menu/Programs'), e.ProgramData && path.join(e.ProgramData, 'Microsoft/Windows/Start Menu/Programs'), path.join(thuis, 'Desktop'), e.OneDrive && path.join(e.OneDrive, 'Desktop'), e.OneDrive && path.join(e.OneDrive, 'Bureaublad'), e.PUBLIC && path.join(e.PUBLIC, 'Desktop')];
  adLnk = vindSnelkoppeling(mappen.filter(Boolean));
  return adLnk;
}
function vindSnelkoppeling(mappen) {
  const kijk = (map, diep) => {
    let l; try { l = fs.readdirSync(map, { withFileTypes: true }); } catch (e) { return null; }
    const f = l.find(x => x.isFile() && /autodarts/i.test(x.name) && /\.lnk$/i.test(x.name) && !/uninstall|verwijder|installeren/i.test(x.name));
    if (f) return path.join(map, f.name);
    if (diep > 0) for (const x of l) if (x.isDirectory()) { const r = kijk(path.join(map, x.name), diep - 1); if (r) return r; }
    return null;
  };
  for (const m of mappen) { const r = kijk(m, /Desktop$|Bureaublad$/.test(m) ? 0 : 2); if (r) return r; }
  return null;
}
function startLos(exe, a) {
  try { const k = require('child_process').spawn(exe, a, { detached: true, stdio: 'ignore' }); k.on('error', () => {}); k.unref(); return true; } catch (e) { return false; }
}
function openScherm() {
  if (!WIN) { console.log('  Scherm: ' + SCHERM); return; }
  const e = process.env, plek = [e['ProgramFiles(x86)'], e.ProgramFiles, e.LOCALAPPDATA].filter(Boolean);
  const exe = ['Microsoft/Edge/Application/msedge.exe', 'Google/Chrome/Application/chrome.exe'].flatMap(x => plek.map(p => path.join(p, x))).find(f => fs.existsSync(f));
  if (exe) startLos(exe, ['--app=' + SCHERM, '--window-size=820,900']);
  else startLos('explorer.exe', [SCHERM]);
}
async function kalibreer() {
  if (TEST || !sch.cfg || sch.ad !== 'ok') return 'Autodarts is nog niet verbonden.';
  if (sch.num || /takeout/i.test(laatsteStatus && laatsteStatus.status || '')) return 'Haal eerst de pijlen uit het bord.';
  if (kalStatus === 'bezig') return 'Autodarts is al aan het kalibreren.';
  try {
    // Zelfde verzoek als de knop Calibrate in Autodarts zelf. Alleen na een druk op de knop, nooit vanzelf.
    const r = await fetch(sch.cfg.board + '/api/config/calibration/auto', { method: 'POST', signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('antwoord ' + r.status);
    sysAt = 0; kalSnelTot = Date.now() + 60000; log('Autodarts kalibreert de camera\'s (knop op het scherm)'); return '';
  } catch (e) { log('Kalibreren lukte niet (' + e.message + ').'); return 'Kalibreren lukte niet. Doe het in Autodarts zelf.'; }
}
async function schermActie(naam) {
  if (naam === 'autodarts') { const l = zoekAutodarts(); return l && startLos('explorer.exe', [l]) ? '' : 'Autodarts is niet gevonden op deze laptop. Open het zelf.'; }
  if (naam === 'reset') { if (TEST || !sch.cfg || sch.ad !== 'ok') return 'Autodarts is nog niet verbonden.'; return await resetBord(sch.cfg) ? '' : 'Resetten lukte niet. Druk in Autodarts zelf op Reset.'; }
  if (naam === 'kalibreer') return kalibreer();
  if (naam === 'spel') { if (WIN) startLos('explorer.exe', [SITE + '/']); return ''; } // in de gewone browser, waar je al ingelogd bent
  if (/^beeld-(groter|kleiner|camera)$/.test(naam) && sch.cfg && sch.ad === 'ok' && sch.bewaar) {
    if (naam === 'beeld-camera') sch.cfg.beeldCam = (beeldCam(sch.cfg) + 1) % Math.max(1, sch.camAantal || 1);
    else sch.cfg.beeldZ = Math.round(Math.max(0.9, Math.min(2.4, beeldZ(sch.cfg) + (naam === 'beeld-groter' ? 0.02 : -0.02))) * 100) / 100;
    sch.bewaar(); vraagBeeld(sch.cfg, beeld.naam, 0); return '';
  }
  if ((naam === 'website-ja' || naam === 'website-nee') && sch.vraag && sch.website) return sch.website(naam === 'website-ja');
  const b = /^bord-(\d+)$/.exec(naam);
  if (b && sch.kies && sch.borden[+b[1]]) { sch.kies(String(+b[1] + 1)); return ''; }
  return 'Dat kan nu niet.';
}
async function schermVraag(q, r) {
  const kop = { 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin', 'Referrer-Policy': 'no-referrer' };
  const klaar = (st, soort, b) => { r.writeHead(st, { ...kop, 'Content-Type': soort }); r.end(b); };
  const json = (st, d) => klaar(st, 'application/json; charset=utf-8', JSON.stringify(d));
  try {
    q.resume();
    const host = String(q.headers.host || ''), van = q.headers.origin;
    if (host !== '127.0.0.1:' + SCHERM_POORT || (van && van !== 'http://' + host)) return json(403, { fout: 'Niet toegestaan' });
    const p = String(q.url).split('?')[0];
    if (q.method === 'GET' && p === '/') {
      kop['Content-Security-Policy'] = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' " + SITE + "; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'";
      return klaar(200, 'text/html; charset=utf-8', schermHtml());
    }
    if (q.method === 'GET' && p === '/status') { if (q.headers['x-struners'] === 'scherm') sch.gezien = Date.now(); return json(200, schermStatus()); }
    const c = /^\/cam\/([0-5])$/.exec(p);
    if (q.method === 'GET' && c && sch.cfg && sch.ad === 'ok' && !TEST) {
      const a = await fetch(sch.cfg.board + '/api/img/cams/' + c[1], { signal: AbortSignal.timeout(3000), cache: 'no-store' });
      const soort = a.headers.get('content-type') || '';
      if (!a.ok || !/^image\/(jpeg|png|webp)/.test(soort)) return json(404, { fout: 'Geen beeld' });
      return klaar(200, soort, Buffer.from(await a.arrayBuffer()));
    }
    if (q.method === 'GET' && p === '/bord' && beeld.buf) return klaar(200, 'image/jpeg', beeld.buf);
    const d = /^\/actie\/([a-z0-9-]+)$/.exec(p);
    if (q.method === 'POST' && d) { if (q.headers['x-struners'] !== 'scherm') return json(403, { fout: 'Niet toegestaan' }); return json(200, { fout: await schermActie(d[1]) || '' }); }
    json(404, { fout: 'Niet gevonden' });
  } catch (e) { if (!r.headersSent) json(502, { fout: 'Lukte niet' }); else r.end(); }
}
const schermHtml = () => `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>De Dart Struners – Camera</title><link rel="icon" href="${SITE}/icons/icon-192.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600;800&display=swap">
<style>
:root{color-scheme:dark;--ink:#ffeaf4;--mut:#d3a8bf;--line:#4b1a35;--card:#2a0c1d;--pink:#ff2d8a;--rand:#8f0a48;--ok:#4be08a;--or:#ffb03a;--fout:#ff6b6b;--knop:linear-gradient(#f73a92,#d3146b)}
*{box-sizing:border-box;min-width:0}body{margin:0;min-height:100vh;background:radial-gradient(60% 420px at 92% 0,#7a0f4a88,transparent 70%) no-repeat #14060e;color:var(--ink);font:16px/1.45 Inter,system-ui,sans-serif}
main{max-width:800px;margin:0 auto;padding:24px 24px 32px}
.top{display:flex;align-items:center;gap:14px;margin-bottom:20px}.top img{width:56px;height:56px;border-radius:14px}
h1{font:400 28px/1.15 Anton,Impact,sans-serif;text-transform:uppercase;margin:0}.top p{margin:0;color:var(--mut)}
ol{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.st{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;padding:16px;border:2px solid var(--line);border-radius:16px;background:var(--card)}
.st>i{width:44px;height:44px;flex:none;border-radius:50%;display:grid;place-items:center;font:400 22px Anton,Impact,sans-serif;background:var(--line)}
.st.ok>i{background:var(--ok);color:#06331a}.st.nu{border-color:var(--pink);background:#3d0f29}.st.nu>i{background:var(--pink);color:#14060e}
.st>div{flex:1 1 240px}.st b{font-size:18px;display:block}.st span{color:var(--mut)}.st.nu span{color:var(--ink)}
.btn{font:800 16px Inter,system-ui,sans-serif;color:#fff;border:2px solid var(--line);background:var(--card);border-radius:999px;min-height:48px;padding:0 22px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.btn:hover{filter:brightness(1.15)}.btn:disabled{opacity:.5;cursor:default}
.pri{background:var(--knop);border-color:var(--rand);box-shadow:inset 0 2px 0 #ffffff59,0 5px 0 var(--rand);margin-bottom:5px}
:focus-visible{outline:3px solid #ffe14d;outline-offset:2px}
.big{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;border:2px solid var(--k);background:var(--b);border-radius:18px;padding:18px 22px}
.big>i{width:26px;height:26px;border-radius:50%;background:var(--k);flex:none}.big>div{flex:1 1 300px}.big b{font:400 30px/1.2 Anton,Impact,sans-serif;display:block}
.g{--k:var(--ok);--b:#0d2c1b}.o{--k:var(--or);--b:#36230a}.r{--k:var(--fout);--b:#3a1014}
.code{font:400 34px/1 Anton,Impact,sans-serif;letter-spacing:.12em;color:#fff;background:#14060e;border-radius:12px;padding:12px 14px 12px 18px}
.st .code{color:#fff}
.worp{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:14px 0}.worp div{border:2px solid var(--line);border-radius:14px;background:var(--card);min-height:76px;display:grid;place-items:center;font:400 32px Anton,Impact,sans-serif}.worp .leeg{color:var(--mut)}
#cams{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:14px 0}#cams:empty{display:none}
.cam{margin:0;border:2px solid var(--line);border-radius:14px;overflow:hidden;background:#1c0812}.cam img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#0b0307}
.cam figcaption{padding:9px 12px;font-weight:600;display:flex;justify-content:space-between;gap:8px}.cam em{font-style:normal;color:var(--ok)}.cam em.x{color:var(--fout)}
.row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:14px}
#bord{margin:14px 0;text-align:center}#bord svg{width:min(100%,56vh,520px);min-width:min(100%,280px);height:auto}#bord .lijn{fill:none;stroke:#ffe14d;stroke-width:1;vector-effect:non-scaling-stroke}#bord p{color:var(--mut);margin:0}#bord .row{justify-content:center}
.vraag{border:2px solid var(--pink);background:#3d0f29;border-radius:16px;padding:16px;margin-top:14px}.vraag p{margin:0}
.voet{color:var(--mut);margin:20px 0 0}details{margin-top:12px;color:var(--mut)}summary{cursor:pointer;min-height:44px;display:flex;align-items:center;text-decoration:underline}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.5 Consolas,monospace;background:#0b0307;border-radius:12px;padding:12px;margin:0}
[hidden]{display:none!important}
</style></head><body><main>
<div id="hoofd" aria-live="polite"></div><div id="bord" hidden></div><div id="cams"></div><div id="onder"></div>
<div id="voet"><p class="voet">Dit scherm mag je kleiner maken of sluiten, de camera blijft dan tellen. Helemaal stoppen? Sluit het zwarte venster op de taakbalk.</p>
<details><summary>Wat gebeurt er precies?</summary><pre id="log"></pre></details></div>
</main><script>
'use strict';
var S=null,mis=0,zeker='',fout='',bezig=false,oud={},t0=0,camSig='',camAt=0,stel=false,bordV=0,naarSpel=false,LOGO=${JSON.stringify(SITE + '/icons/icon-192.png')};
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function zet(i,h){if(oud[i]!==h){var f=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.a:'';oud[i]=h;$(i).innerHTML=h;if(f){var k=document.querySelector('[data-a="'+f+'"]');if(k)k.focus()}}}
function knop(a,t,pri){return'<button type="button" class="btn'+(pri?' pri':'')+'" data-a="'+a+'"'+(bezig?' disabled':'')+'>'+t+'</button>'}
function top_(t,s){return'<div class="top"><img src="'+esc(LOGO)+'" alt=""><div><h1>'+t+'</h1><p>'+s+'</p></div></div>'}
function balk(k,t,s,x){return'<div class="big '+k+'"><i></i><div><b>'+t+'</b>'+s+'</div>'+(x||'')+'</div>'}
function code(){return S.code?'<span class="code" aria-label="Koppelcode '+esc(S.code.split('').join(' '))+'">'+esc(S.code)+'</span>':''}
function telUit(){return'Open je spel op je telefoon, tik op <strong>Camera</strong> en typ deze code. Dat hoeft maar één keer.'}
function stappen(){
  var l=[],open=S.adKnop?knop('autodarts','Autodarts openen',true):'';
  l.push(S.web==='ok'?[1,'Verbonden met de website','']:S.web==='weg'?[0,'Geen verbinding met de website','Heeft deze laptop internet? Ik blijf het proberen.']:[0,'Verbinden met de website','Even geduld…']);
  l.push(S.ad==='ok'?[1,'Autodarts draait','']:S.ad==='kies'?[0,'Welk bord is van jou?','Er zijn er meer gevonden.',S.borden.map(function(b,i){return knop('bord-'+i,esc(b.replace(/^http:..|:3180$/g,'')))}).join('')]
    :[0,S.ad==='weg'?'Autodarts is gestopt':'Start nu Autodarts',(S.adKnop?'':'Open het programma Autodarts op deze laptop. ')+'Zodra het draait, ga ik vanzelf verder.',open]);
  var au=S.adUrl?'<a class="btn" href="'+esc(S.adUrl)+'" target="_blank" rel="noopener">Naar Autodarts</a>':'';
  l.push(S.ad!=='ok'?[0,"Camera's controleren",'Gebeurt vanzelf.']:!S.connected||!S.running?[0,'Zet de herkenning aan','Druk in Autodarts op <strong>Start</strong>.',au]
    :S.kal==='bezig'?[0,"Camera's kalibreren",'Even wachten en niet gooien…']:S.kal==='nee'?[0,"Camera's kalibreren",esc((S.gm||'').replace(/ Kalibreer in Autodarts zelf\\.$/,'')||'Een camera is niet gekalibreerd.')+' Zorg dat het bord leeg is.',knop('kalibreer?','Kalibreren',true)+au]:[1,"Camera's staan goed",'']);
  l.push(S.telefoon?[1,'Telefoon gekoppeld','']:[0,'Koppel je telefoon',S.code?telUit():'De code komt zo in beeld.',code()]);
  return l}
function teken(){
  if(!S)return;
  if(mis>=6){zet('hoofd',top_('Programma gestopt',"De pijlen worden nu niet geteld")+balk('r','Start het programma opnieuw','Doe dat met deze knop of via de website, bij Spelen.','<a class="btn pri" data-a="start" href="dartstruners-bord://start">Opnieuw starten</a>'));zet('onder','');$('cams').hidden=true;$('bord').hidden=true;$('voet').hidden=true;return}
  $('voet').hidden=false;
  var l=stappen(),klaar=l[0][0]&&l[1][0]&&l[2][0]||(S.web==='weg'&&S.code&&l[1][0]&&l[2][0]),h;
  if(!klaar){var n=l.findIndex(function(x){return!x[0]}),rest=l.filter(function(x){return!x[0]}).length;
    h=top_('Camera klaarzetten',rest===1?'Nog 1 stap en je kunt gooien':'Nog '+rest+' stappen en je kunt gooien')+'<ol>'+l.map(function(x,i){return'<li class="st '+(x[0]?'ok':i===n?'nu':'')+'"'+(i===n?' aria-current="step"':'')+'><i>'+(x[0]?'✓':i+1)+'</i><div><b>'+x[1]+'</b>'+(x[2]?'<span>'+x[2]+'</span>':'')+'</div>'+(i===n||i===3?x[3]||'':'')+'</li>'}).join('')+'</ol>'}
  else{
    h=top_("Dart Struners camera",S.laatst?'Laatste pijl: '+esc(S.laatst):'Nog geen pijl gezien')
     +(S.web==='weg'?balk('r','Geen verbinding met de website','Vul de pijlen zolang zelf in op je telefoon. Ik blijf het proberen.')
      :S.gz==='hangt'?balk('o','Autodarts blijft hangen','Haal de pijlen eruit en druk dan op resetten.')
      :S.kal==='bezig'?balk('o',"Camera's kalibreren",'Even wachten en niet gooien.')
      :S.take?balk('o','Pijlen eruit halen','Daarna springt hij vanzelf weer op groen.')
      :S.telefoon?balk('g','Klaar, gooi maar!','Website, Autodarts en telefoon zijn verbonden.')
      :balk('g','Klaar! Koppel nu je telefoon',telUit(),code()))
     +'<div class="worp">'+[0,1,2].map(function(i){return S.worp[i]?'<div>'+esc(S.worp[i])+'</div>':'<div class="leeg" aria-label="Nog niet gegooid">–</div>'}).join('')+'</div>'}
  zet('hoofd',h);bordBij(klaar);
  var o='';
  if(zeker==='kalibreer')o+='<div class="vraag"><p><strong>Is het bord leeg en gooit er niemand?</strong> Kalibreren duurt even. De camera telt dan niet.</p><div class="row">'+knop('kalibreer','Ja, kalibreren',true)+knop('nee','Annuleren')+'</div></div>';
  else if(zeker==='reset')o+='<div class="vraag"><p><strong>Zijn alle pijlen uit het bord?</strong> Zitten er nog pijlen in, dan kan Autodarts lang op oranje blijven staan.</p><div class="row">'+knop('reset','Ja, resetten',true)+knop('nee','Annuleren')+'</div></div>';
  else if(klaar&&!S.test)o+='<div class="row">'+(S.gz==='hangt'?'':knop('spel','Naar het spel',true))+knop('reset?','Autodarts resetten',S.gz==='hangt')+knop('kalibreer?',"Camera's kalibreren")+(klaar&&S.code&&S.telefoon?'<span>Koppelcode: <strong>'+esc(S.code)+'</strong></span>':'')+'</div>';
  if(fout)o+='<div class="row" role="alert">'+balk('r','Dat lukte niet',esc(fout))+'</div>';
  if(S.vraag)o+='<div class="vraag"><p><strong>Dit programma voortaan starten vanaf de website?</strong> Dan staat er op deze laptop een startknop bij Spelen.</p><div class="row">'+knop('website-ja','Ja, graag',true)+knop('website-nee','Nee')+'</div></div>';
  zet('onder',o);
  camsBij(klaar&&S.kal==='ok');
  var t=S.regels.join('\\n');if($('log').textContent!==t)$('log').textContent=t}
// Beelden zuinig verversen: na een nieuwe pijl en verder om de 10 seconden, alleen als het scherm te zien is
// Je echte bord: beeld van Autodarts, recht van voren. Bij 'Bord bijstellen' komen er gele lijnen overheen
function bordBij(klaar){
  var d=$('bord');d.hidden=!klaar||S.test;if(d.hidden)return;
  if(!S.beeld.v){zet('bord',S.beeld.ok===false?'<p>Deze Autodarts geeft geen beeld van het hele bord door. De monitor tekent het bord dan zelf.</p>':'<p>Beeld van je bord ophalen…</p>');bordV=0;return}
  var z=S.beeld.z*100,ring=function(r){return'<circle class="lijn" r="'+r+'"/>'};
  if(oud.bord!=='b'+stel+bezig+S.beeld.cam+z){oud.bord='b'+stel+bezig+S.beeld.cam+z;
    d.innerHTML='<svg viewBox="-128 -128 256 256" role="img" aria-label="Je eigen dartbord met de pijlen"><clipPath id="r"><circle r="126"/></clipPath><circle r="126" fill="#0b0307"/><g clip-path="url(#r)"><image id="bimg" x="'+-z+'" y="'+-z+'" width="'+2*z+'" height="'+2*z+'" preserveAspectRatio="xMidYMid slice" href="/bord?v='+S.beeld.v+'"/></g>'+(stel?ring(100)+ring(62.9)+ring(9.35)+'<path class="lijn" d="M0 -126V-100"/>':'')+'</svg>'
     +(stel?'<p>De buitenste gele cirkel hoort op de buitenrand van de dubbels te liggen, het streepje bij de 20.</p><div class="row">'+knop('beeld-kleiner','Beeld kleiner')+knop('beeld-groter','Beeld groter')+(S.camAantal>1?knop('beeld-camera','Andere camera (nu '+S.beeld.cam+')'):'')+knop('stelklaar','Klaar',true)+'</div>':'<div class="row">'+knop('stel','Bord bijstellen')+'</div>');bordV=S.beeld.v}
  else if(bordV!==S.beeld.v){var v=bordV=S.beeld.v,p=new Image();p.onload=function(){var i=$('bimg');if(i&&v===bordV)i.setAttribute('href',p.src)};p.src='/bord?v='+v}}
function camsBij(weg){
  var n=!weg&&S.ad==='ok'&&S.camAantal||0,c=$('cams');c.hidden=!n;
  if(c.children.length!==n){c.innerHTML='';for(var i=0;i<n;i++){var f=document.createElement('figure');f.className='cam';f.innerHTML='<img alt="Beeld van camera '+(i+1)+'"><figcaption>Camera '+(i+1)+'<em></em></figcaption>';c.appendChild(f)}camSig=''}
  for(var k=0;k<n;k++){var s=S.cams&&S.cams[k],e=c.children[k].querySelector('em'),t=s==='ok'?'✓ goed':s==='nee'?'✕ niet goed':s==='bezig'?'bezig…':'';if(e.textContent!==t)e.textContent=t;e.className=s==='nee'?'x':''}
  var g=n+'|'+S.worp.join()+'|'+S.kal;
  if(n&&!document.hidden&&(g!==camSig||Date.now()-camAt>10000)){camSig=g;camAt=Date.now();for(var j=0;j<n;j++)c.children[j].querySelector('img').src='/cam/'+j+'?t='+camAt}}
async function haal(){
  try{var r=await fetch('/status',{cache:'no-store',headers:{'X-Struners':'scherm'},signal:AbortSignal.timeout(3000)});if(!r.ok)throw 0;S=await r.json();mis=0;
    if(t0&&t0!==S.t0){location.reload();return}t0=S.t0}
  catch(e){mis++}
  teken()}
document.addEventListener('click',async function(e){
  var k=e.target.closest('[data-a]');if(!k||k.tagName!=='BUTTON'||bezig)return;var a=k.dataset.a;fout='';
  if(a==='nee'){zeker='';teken();return}
  if(a==='stel'||a==='stelklaar'){stel=a==='stel';teken();return}
  if(a.slice(-1)==='?'){zeker=a.slice(0,-1);teken();var b=document.querySelector('[data-a="'+zeker+'"]');if(b){b.focus();b.scrollIntoView({block:'nearest'})}return}
  zeker='';bezig=true;teken();
  try{var r=await fetch('/actie/'+a,{method:'POST',headers:{'X-Struners':'scherm'}});fout=(await r.json()).fout||''}catch(x){fout='Het programma antwoordt niet.'}
  bezig=false;if(a==='spel'&&!fout)window.close();haal()});
(async function(){for(;;){await haal();await new Promise(function(r){setTimeout(r,500)})}})();
</script></body></html>`;

// Maar één doorgeefprogramma tegelijk op deze computer (anders telt elke pijl dubbel)
// ---------- starten vanaf de website ----------
// Meldt bij Windows (alleen voor deze gebruiker, geen beheerdersrechten nodig) de link dartstruners-bord:// aan.
// Een klik op 'Programma starten' op de website opent dan Start DartStrunersCamera.bat, klein op de taakbalk.
// Uit de link gaat bewust niets mee naar het programma (geen %1): een website kan er alleen dit programma mee starten.
const PROTO_KEY = 'HKCU\\Software\\Classes\\dartstruners-bord';
// Het startbestand heette eerst START-BORD.bat; wie dat nog heeft, kan het gewoon blijven gebruiken
const startBestand = () => ['Start DartStrunersCamera.bat', 'START-BORD.bat'].find(f => fs.existsSync(path.join(__dirname, f))) || 'Start DartStrunersCamera.bat';
// Staan er haakjes of andere bijzondere tekens in de map (bijv. 'DartStruners-Bord (1)'), dan haalt Windows de aanhalingstekens
// om het pad weg en vindt hij het bestand niet. Dan eerst naar de map gaan en alleen de bestandsnaam starten.
function startOpdracht(map, bestand, cmd) {
  const venster = 'start "De Dart Struners - Camera" /min ';
  if (!/[&<>()@^|]/.test(map)) return '"' + cmd + '" /c ' + venster + '"' + map + '\\' + bestand + '" --website';
  return '"' + cmd + '" /s /c "' + venster + '/d "' + map + '" cmd /s /c ""' + bestand + '" --website""';
}
let knopWerkt = false; // de startknop op de website is op deze laptop aangemeld
function websiteKoppeling(aan) {
  if (!WIN) return false;
  const { execFileSync } = require('child_process');
  const reg = a => execFileSync('reg', a, { stdio: 'ignore', windowsHide: true });
  try {
    if (!aan) { try { reg(['delete', PROTO_KEY, '/f']); } catch (e) {} return true; }
    const cmd = startOpdracht(__dirname, startBestand(), process.env.ComSpec || 'C:\\Windows\\System32\\cmd.exe');
    reg(['add', PROTO_KEY, '/ve', '/d', 'URL:De Dart Struners Bord', '/f']);
    reg(['add', PROTO_KEY, '/v', 'URL Protocol', '/d', '', '/f']);
    reg(['add', PROTO_KEY + '\\shell\\open\\command', '/ve', '/d', cmd, '/f']);
    return true;
  } catch (e) { return false; }
}
async function regelWebsiteStart(opgeslagen) {
  if (!WIN || TEST) return opgeslagen.website;
  let wil = opgeslagen.website;
  if (args.includes('--website-aan')) wil = true;
  else if (args.includes('--website-uit')) wil = false;
  else if (wil === undefined && !VANAF_WEBSITE) sch.vraag = true; // de vraag staat op het scherm, zie sch.website
  if (wil === true) {
    // Elke keer opnieuw aanmelden: staat de map ergens anders (nieuwe zip uitgepakt), dan klopt de link weer
    if (websiteKoppeling(true)) { knopWerkt = true; if (opgeslagen.website !== true || opgeslagen.vers) log('Starten vanaf de website staat aan ✓ (uitzetten: "Start DartStrunersCamera.bat" --website-uit)'); }
    else log('Starten vanaf de website instellen lukte niet. Start het programma dan gewoon zelf.');
  } else if (wil === false && (opgeslagen.website !== false || opgeslagen.vers)) {
    websiteKoppeling(false);
    console.log('Starten vanaf de website staat uit (aanzetten: "Start DartStrunersCamera.bat" --website-aan).');
  }
  return wil;
}

// ---------- vanzelf bijwerken via de website ----------
// Bij het starten: heeft de website een andere bord.js, dan halen we die op. Hij wordt pas gebruikt als de vingerafdruk klopt
// en het bestand leesbaar is; de vorige blijft bewaard als bord-vorige.js. Lukt er iets niet, dan starten we gewoon met wat er is.
// Start DartStrunersCamera.bat zet BORD_HERSTART=1 en start bij code 75 opnieuw; loopt de nieuwe versie vast, dan zet hij de vorige terug.
const HERSTART = 75;
async function werkBij() {
  if (args.includes('--geen-update') || process.env.BORD_NA_UPDATE) return false;
  if (!/^https:\/\//.test(SITE) && !/^http:\/\/(127\.0\.0\.1|localhost)(:|$)/.test(SITE)) return false; // alleen via een beveiligde verbinding
  if (fs.existsSync(path.join(__dirname, '..', '.git'))) return false; // map van de ontwikkelaar: niet overschrijven
  const vinger = b => require('crypto').createHash('sha256').update(b).digest('hex');
  const nieuw = path.join(__dirname, 'bord-nieuw.js'), eigen = __filename;
  try {
    const v = await (await get(SITE + '/api/bord/versie', 5000)).json(), nu = fs.readFileSync(eigen);
    if (!v || !/^[0-9a-f]{64}$/.test(v.sha256) || v.sha256 === vinger(nu)) return false;
    console.log('Er is een nieuwe versie van dit programma. Bijwerken…');
    const b = Buffer.from(await (await get(SITE + '/api/bord/bord.js', 15000)).arrayBuffer());
    if (vinger(b) !== v.sha256) throw new Error('het bestand kwam niet goed aan');
    fs.writeFileSync(nieuw, b);
    require('child_process').execFileSync(process.execPath, ['--check', nieuw], { stdio: 'ignore', windowsHide: true });
    fs.writeFileSync(path.join(__dirname, 'bord-vorige.js'), nu);
    fs.renameSync(nieuw, eigen);
    log('Bijgewerkt naar de nieuwste versie ✓');
    return true;
  } catch (e) {
    try { fs.unlinkSync(nieuw); } catch (_) {}
    log('Bijwerken lukte niet (' + String(e.message).split('\n')[0] + '). Ik ga verder met de versie die er al staat.');
    return false;
  }
}

function slot() {
  return new Promise(res => {
    const srv = require('http').createServer(schermVraag);
    srv.once('error', () => res(false));
    srv.listen(SCHERM_POORT, '127.0.0.1', () => res(true));
    srv.unref();
  });
}
(async () => {
  console.log('\n  ===============================');
  console.log('    DE DART STRUNERS – BORD');
  console.log('  ===============================\n');
  if (!(await slot())) {
    // Draait er al een met een scherm? Dan alleen dat scherm (weer) openen.
    try { const d = await (await get(SCHERM + 'status', 2000)).json(); if (d && d.app === 'dartstruners') { console.log('Het programma draait al. Het scherm wordt geopend, dit venster mag je sluiten.'); openScherm(); await sleep(500); process.exit(0); } } catch (e) {}
    if (VANAF_WEBSITE) { console.log('Het doorgeefprogramma draait al. Dit venster sluit.'); process.exit(0); }
    console.log('Het doorgeefprogramma draait al in een ander venster op deze computer.');
    console.log('Gebruik dat venster, of sluit het eerst en start dan opnieuw. Dit venster sluit over 15 seconden.');
    await sleep(15000); process.exit(0);
  }
  if (typeof fetch !== 'function') { console.log('Deze Node.js is te oud. Gebruik Start DartStrunersCamera.bat, die regelt de juiste versie.'); process.exit(1); }
  if (process.env.BORD_NA_UPDATE === '2') log('De nieuwe versie liep vast. De vorige versie is teruggezet.');
  if (await werkBij()) {
    if (process.env.BORD_HERSTART === '1') process.exit(HERSTART);
    log('De nieuwe versie wordt gebruikt zodra je dit programma opnieuw start.');
  }
  // Staat het scherm nog open van de vorige keer, dan pakt dat de draad zelf weer op; anders een nieuw scherm openen
  setTimeout(() => { if (!sch.gezien) openScherm(); }, 1800);
  let cfg = {}, opgeslagen = {};
  for (const f of [CONFIG, CONFIG_VAST]) {
    try { const c = JSON.parse(fs.readFileSync(f, 'utf8')); if (c && c.id && c.secret) { opgeslagen = c; if (f === CONFIG_VAST && !args.includes('--opnieuw')) console.log('Koppeling van een eerdere map gevonden: de code blijft ' + c.code + '.'); break; } } catch (e) {}
  }
  if (!args.includes('--opnieuw')) cfg = { ...opgeslagen };
  if (cfg.site && cfg.site !== SITE) cfg = { board: cfg.board };
  // starten vanaf de website: blijft bewaard, ook bij --opnieuw
  const website = await regelWebsiteStart(opgeslagen);
  if (website !== undefined) cfg.website = website; else delete cfg.website;
  const bewaar = () => { for (const f of [CONFIG, CONFIG_VAST]) { try { fs.writeFileSync(f, JSON.stringify(cfg, null, 2)); } catch (e) {} } };
  sch.bewaar = bewaar;
  sch.website = async ja => {
    const w = await regelWebsiteStart({ website: ja, vers: true });
    sch.vraag = false; cfg.website = w; if (cfg.id) bewaar();
    return ja && !knopWerkt ? 'De startknop instellen lukte niet. Start het programma dan gewoon zelf.' : '';
  };
  // koppelcode
  while (!cfg.id) {
    try { const d = await nieuweCode(); cfg = { ...cfg, id: d.id, secret: d.secret, code: d.code, site: SITE }; }
    catch (e) { sch.wfout = e.message; console.log('Kan ' + SITE + ' niet bereiken (' + e.message + '). Heeft deze laptop internet? Ik probeer het over 5 seconden opnieuw…'); await sleep(5000); }
  }
  sch.cfg = cfg; bewaar(); // meteen bewaren: ook als Autodarts nog niet draait, blijft de code dezelfde
  // Vast een teken van leven sturen terwijl we op Autodarts wachten: de telefoon ziet dan wat er nog moet gebeuren
  laatsteStatus = { connected: false, running: false, status: 'Niet bereikbaar', gz: 'weg', gm: 'Start Autodarts op de laptop bij het bord.', t0: START };
  setInterval(() => verstuur(cfg, true), HB);
  verstuur(cfg, true);
  // Autodarts: op deze computer elke 2 seconden kijken, in het netwerk eens per halve minuut
  if (!TEST) {
    console.log('Autodarts zoeken…');
    let b = null, netAt = 0, gemeld = false;
    while (!b) {
      const net = Date.now() - netAt > 30000;
      b = await vindBord(cfg.board, net); if (net) netAt = Date.now();
      if (!b) { if (!gemeld) { gemeld = true; log('Autodarts niet gevonden. Start het Autodarts-programma; ik blijf zoeken…'); } await sleep(2000); }
    }
    cfg.board = b; laatsteStatus = null;
    console.log('Autodarts gevonden op ' + b + ' ✓');
  }
  sch.ad = 'ok';
  bewaar();
  toonCode(cfg.code);
  if (knopWerkt && !VANAF_WEBSITE) {
    console.log('  Goed bezig! Vanaf nu start je dit programma via de website:');
    console.log('  Spelen > Camera\'s koppelen > Start koppelprogramma.');
    console.log('  Laat deze map wel staan: ' + __dirname + '\n');
  }
  console.log('Laat dit venster open zolang je speelt.\n');
  setInterval(() => { if (!telefoon) toonCode(cfg.code); }, 120000);
  verstuur(cfg, true);
  CFG = cfg;
  luisterNaarOpdrachten(cfg);
  if (TEST) return testModus(cfg);
  rl.close();
  luisterNaarBord(cfg);
})();
