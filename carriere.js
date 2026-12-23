// De Dart Struners – Carrière: opslag en verzoeken (/api/carriere...). De spelregels staan in carriere-wereld.js.
// Drie carrières (saves) per spelersprofiel, elk met een eigen sessie, bewaard in DATA_DIR/carriere.json, los van competitie en sessies.
// Een carrièrewedstrijd wordt door de server klaargezet in een eigen sessie, met een kenmerk (mid) erbij. Alleen een uitslag
// met precies dat kenmerk en het juiste formaat telt; een oefenwedstrijd kan dus nooit per ongeluk meetellen.
'use strict';
const fs = require('fs');
const crypto = require('crypto');
const W = require('./carriere-wereld');

module.exports = function maakCarriere(deps) {
  const { bestand, splOk, splNaam, sessieZetten, wedstrijden, send, readBody } = deps;
  const SAVES = 3;
  let data = { list: {} }; // profiel-id -> { 1: save, 2: save, 3: save }; save = { c: carrière, meting: {mid, gem, at}, sid, code }
  try {
    if (fs.existsSync(bestand)) { const d = JSON.parse(fs.readFileSync(bestand, 'utf8')); if (d && d.list && typeof d.list === 'object') data = d; }
  } catch (e) {
    console.error('Kon de carrières niet lezen:', e.message);
    try { fs.copyFileSync(bestand, bestand + '.kapot'); } catch (_) {} // niet stilletjes overschrijven
  }
  // Saves van vóór de Pro Tour bijwerken; het oude bestand blijft als kopie bewaard
  try {
    const oud = Object.values(data.list).flatMap(x => Object.values(x)).filter(r => r && r.c && r.c.v < 2);
    if (oud.length) { if (!fs.existsSync(bestand + '.v1')) fs.copyFileSync(bestand, bestand + '.v1'); for (const r of oud) W.migreer(r.c); }
    for (const r of Object.values(data.list).flatMap(x => Object.values(x))) if (r && r.c) { W.schemaBij(r.c); W.kalenderAan(r.c); }
  } catch (e) { console.error('Carrières bijwerken mislukt:', e.message); }
  let timer = null;
  function bewaar() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const tmp = bestand + '.tmp';
      fs.writeFile(tmp, JSON.stringify(data), err => {
        if (err) return console.error('Carrières opslaan mislukt:', err.message);
        fs.rename(tmp, bestand, e => e && console.error('Carrières opslaan mislukt:', e.message));
      });
    }, 300);
  }

  function wie(req) {
    const id = String(req.headers['x-speler-id'] || ''), t = String(req.headers['x-speler-token'] || '');
    return id && splOk(id, t) ? id : null;
  }
  const savesVan = id => Object.values(data.list[id] || {});
  // Overzicht voor het keuzescherm
  const overzicht = id => Array.from({ length: SAVES }, (_, i) => {
    const r = (data.list[id] || {})[i + 1], c = r && r.c;
    return c ? { nr: i + 1, naam: c.speler.naam, land: c.speler.land, jaar: c.jaar, kaart: !!c.kaart, wat: c.fase === 'tour' || c.fase === 'einde' ? (c.kaart ? 'Pro Tour' : 'Challenge Tour') : c.school === 'uk' ? 'UK Q-School' : 'European Q-School', n: c.wed.filter(w => w.st === 'klaar').length } : { nr: i + 1, leeg: 1 };
  });
  const kijk = r => ({ meting: r && r.meting && r.meting.gem ? { gem: r.meting.gem } : null, c: r && r.c ? W.view(r.c) : null, landen: W.LANDEN,
    training: r && r.c ? { lijst: (r.train || []).map(({ mid, ...x }) => x), mag: W.metenMag(r.c), keus: r.meting && r.meting.her && r.meting.gem && !r.meting.klaar ? { mid: r.meting.mid, gem: r.meting.gem } : null } : null });
  // Trainingen bewaren om je vooruitgang te laten zien: van elke soort de laatste 30
  const trainBij = (r, x) => { const L = r.train = r.train || []; L.push(x); const Z = L.filter(q => q.s === x.s); if (Z.length > 30) L.splice(L.indexOf(Z[0]), 1); };

  // De beginstand van een wedstrijd in de sessie. Loopt deze wedstrijd daar al, dan blijft hij staan en gaan we verder.
  function klaarzetten(rec, carr, single) {
    const s = sessieZetten({ sid: rec.sid, code: rec.code }, oud => {
      if (oud && oud.carr && oud.carr.mid === carr.mid) { oud.carr.dev = carr.dev; return oud; }
      const S = { players: [], started: false, seeds: [], results: {}, turns: {}, kind: 'single', game: 501, dout: 1, comp: { players: [], started: false }, single, carr };
      S.zichtbaar = false; // de carrière speel je alleen: niet tussen de wedstrijden bij Live kijken
      for (const k of ['sound', 'voice', 'inmode']) if (oud && oud[k] !== undefined) S[k] = oud[k];
      return S;
    });
    if (!s) throw new Error('Er zijn nu te veel sessies. Probeer het later opnieuw.');
    rec.sid = s.sid; rec.code = s.code; bewaar();
    return { sid: s.sid, code: s.code };
  }

  // Gewone 1 tegen 1-wedstrijden van dit profiel die qua formaat bij de open carrièrewedstrijd passen
  function koppelbaar(id, c) {
    const w = W.openWed(c); if (!w || w.sets || w.tm) return []; // sets en twee legs verschil bestaan niet in een gewone wedstrijd
    const al = new Set(savesVan(id).flatMap(r => r.c ? r.c.wed.map(x => x.wk) : []).filter(Boolean)), out = [];
    for (const [k, x] of Object.entries(wedstrijden())) {
      if (al.has(k) || (x.soort || '1v1') !== '1v1' || x.game !== 501 || !Array.isArray(x.legs) || !x.players || x.players.length !== 2 || Date.now() - x.at > 14 * 864e5) continue;
      const ik = x.players.findIndex(p => p.pid === id); if (ik < 0) continue;
      const legs = [x.legs[ik], x.legs[1 - ik]];
      try { W.legsOk(legs, w.bo); } catch (e) { continue; }
      out.push({ k, at: x.at, tegen: x.players[1 - ik].n, legs, s: [x.players[ik].s, x.players[1 - ik].s] });
    }
    return out.sort((a, b) => b.at - a.at).slice(0, 10);
  }
  function verwerk(rec, id, u) { const r = W.uitslag(rec.c, id, u); rec.c = r.c; bewaar(); return { ok: true, dubbel: !!r.dubbel, verbeterd: !!r.verbeterd }; }

  // Uitslag uit de sessie van de carrière (de sessiecode is al gecontroleerd)
  function uitSessie(sid, b) {
    const rec = Object.keys(data.list).flatMap(savesVan).find(r => r.sid === sid);
    if (!rec || !b || typeof b.mid !== 'string') throw new Error('Deze sessie hoort niet bij een carrière');
    if (b.game !== 501 || !b.dout) throw new Error('Een carrièrewedstrijd is 501 dubbel uit');
    if (rec.meting && rec.meting.mid === b.mid) {
      const s = b.s && b.s[0] || {}, darts = +s.darts, sum = +s.sum;
      if (!Array.isArray(b.legs) || b.legs[0] !== 4 || sum !== 4 * 501 || !(darts >= 36 && darts < 5000)) throw new Error('Speel eerst 4 legs 501 uit');
      rec.meting.gem = Math.round(Math.max(15, Math.min(110, sum / darts * 3)) * 10) / 10;
      if (!rec.meting.klaar) { // nog een keer dezelfde meting (laatste pijl verbeterd of opnieuw verstuurd): geen tweede regel
        const al = (rec.train || []).find(x => x.mid === b.mid); if (al) al.v = rec.meting.gem; else trainBij(rec, { s: 'niveau', v: rec.meting.gem, at: Date.now(), mid: b.mid });
      }
      bewaar();
      return { ok: true, gem: rec.meting.gem };
    }
    if (!rec.c) throw new Error('Deze sessie hoort niet bij een carrière');
    const w = rec.c.wed.find(x => x.id === b.mid);
    if (w && (b.bo !== w.bo || (b.sets || 0) !== (w.sets || 0) || (b.tm || 0) !== (w.tm || 0) || (b.bs || 0) !== (w.bs || 0))) throw new Error('Het formaat klopt niet: dit is best of ' + w.bo);
    return verwerk(rec, b.mid, { legs: b.legs, s: b.s, bron: 'app' });
  }

  async function route(req, res, p) {
    const m = /^\/api\/carriere(?:\/(nieuw|meting|speel|verder|seizoen|toernooi|tijd|inschrijven|wereld|uitslag|koppel|opnieuw|stop|niveau|training))?$/.exec(p); if (!m) return false;
    const id = wie(req); if (!id) { send(res, 401, { error: 'Log eerst in met je spelersprofiel' }); return; }
    const nr = Number(req.headers['x-save'] || 1); if (!(Number.isInteger(nr) && nr >= 1 && nr <= SAVES)) throw new Error('Kies save 1, 2 of 3');
    const van = data.list[id] || {}, rec = van[nr], zet = r => { data.list[id] = van; van[nr] = r; return r; };
    if (req.method === 'GET' && !m[1]) { send(res, 200, Object.assign(kijk(rec), { saves: overzicht(id), koppelbaar: rec && rec.c ? koppelbaar(id, rec.c) : [] })); return; }
    if (req.method === 'GET' && m[1] === 'wereld') { if (!rec || !rec.c) throw new Error('Begin eerst een carrière'); send(res, 200, W.wereld(rec.c)); return; }
    if (req.method !== 'POST' || !m[1] || m[1] === 'wereld') return false;
    const b = await readBody(req), wat = m[1], dev = /^[a-z0-9]{10}$/.test(b.dev || '') ? b.dev : '';
    if (wat === 'meting') {
      const her = !!(rec && rec.c);
      if (her && !W.metenMag(rec.c)) throw new Error('Speel eerst je toernooi af. Daarna kun je je niveau opnieuw meten.');
      const r = rec || zet({});
      if (!r.meting || r.meting.gem || !!r.meting.her !== her) r.meting = { mid: 'm' + crypto.randomBytes(5).toString('hex'), at: Date.now(), ...(her ? { her: 1 } : {}) };
      send(res, 200, klaarzetten(r, { soort: 'meting', mid: r.meting.mid, dev, ...(her ? { her: 1 } : {}), titel: 'Niveau meten · 4 keer 501 uitgooien' }, { names: [splNaam(id), ''], bo: 4, solo: 1 })); return;
    }
    if (wat === 'nieuw') {
      if (rec && rec.c) throw new Error('Op deze plek staat al een carrière');
      const niveau = b.hoe === 'meting' ? (rec && rec.meting && rec.meting.gem) : b.hoe === 'realistisch' ? 80 : b.niveau;
      if (b.hoe === 'meting' && !niveau) throw new Error('Meet eerst je niveau: gooi 4 keer 501 uit');
      const c = W.nieuw(Object.assign({}, b, { niveau, jaar: undefined })); W.kalenderAan(c);
      const r = zet(Object.assign(rec || {}, { c })); bewaar();
      send(res, 200, Object.assign(kijk(r), { saves: overzicht(id), koppelbaar: koppelbaar(id, c) })); return;
    }
    if (!rec || !rec.c) throw new Error('Begin eerst een carrière');
    if (wat === 'niveau') { // de keuze na opnieuw meten: overnemen of het oude niveau houden
      const m2 = rec.meting; if (!m2 || !m2.her || !m2.gem || m2.klaar || m2.mid !== b.mid) throw new Error('Deze meting is al verwerkt. Ververs de pagina.');
      if (b.over === true) W.niveauZetten(rec.c, m2.gem);
      m2.klaar = 1; bewaar();
    }
    if (wat === 'training') { // een afgeronde ronde van het checkout-spel
      const px = b.px === 6 ? 6 : b.px === 3 ? 3 : 0;
      if (!px || !Number.isInteger(b.score) || b.score < 0 || b.score > 20) throw new Error('Ongeldige score');
      trainBij(rec, { s: 'co' + px, v: b.score, at: Date.now() }); bewaar();
    }
    if (wat === 'speel') {
      const w = W.openWed(rec.c); if (!w) throw new Error('Er staat nu geen wedstrijd klaar');
      send(res, 200, klaarzetten(rec, { soort: 'wedstrijd', mid: w.id, dev, gem: w.gem, titel: w.toernooi + ' · ' + (w.fase === 'tour' ? '' : (w.fase === 'first' ? 'First' : 'Final') + ' Stage · ') + w.ronde },
        { names: [rec.c.speler.naam, w.tn === rec.c.speler.naam ? w.tn + ' (2)' : w.tn], bo: w.bo, ...(w.sets ? { sets: w.sets } : {}), ...(w.tm ? { tm: 1 } : {}), ...(w.bs ? { bs: 1 } : {}), solo: 0, mode: '1v1' })); return;
    }
    if (wat === 'verder') { W.verder(rec.c); bewaar(); }
    else if (wat === 'opnieuw') {
      if (!rec.c.seizoen && !['vol', 'kort'].includes(b.seizoen)) throw new Error('Kies een volledig of kort seizoen');
      if (!rec.c.seizoen) rec.c.seizoen = b.seizoen;
      W.volgendJaar(rec.c); bewaar();
    } else if (wat === 'seizoen') { W.startSeizoen(rec.c, b.seizoen); bewaar(); }
    else if (wat === 'toernooi') {
      if (b.ev !== rec.c.ev) throw new Error('Dit toernooi is al geweest. Ververs de pagina.'); // dubbel tikken slaat nooit twee toernooien over
      W.volgendToernooi(rec.c, b.mee === true); bewaar();
    }
    else if (wat === 'tijd') {
      if (b.ev !== rec.c.ev || b.datum !== rec.c.vd) throw new Error('De tijd is al verder. Ververs de pagina.');
      W.tijd(rec.c); bewaar();
    } else if (wat === 'inschrijven') {
      if (b.jaar !== rec.c.jaar) throw new Error('Dit seizoen is al geweest. Ververs de pagina.');
      W.inschrijven(rec.c, typeof b.soort === 'string' ? { soort: b.soort } : { i: b.i }, b.aan === true); bewaar();
    }
    else if (wat === 'uitslag') {
      // Met de hand: alleen de legs; de wedstrijdstatistieken blijven leeg.
      verwerk(rec, String(b.id || ''), { legs: b.legs, bron: 'hand' });
    } else if (wat === 'koppel') {
      const w = W.openWed(rec.c), x = koppelbaar(id, rec.c).find(q => q.k === b.k);
      if (!w || !x) throw new Error('Deze wedstrijd past niet bij je carrièrewedstrijd');
      verwerk(rec, w.id, { legs: x.legs, s: x.s, bron: 'koppel', wk: x.k });
    } else if (wat === 'stop') {
      if (b.zeker !== true) throw new Error('Bevestig eerst dat je wilt stoppen');
      delete rec.c; delete rec.meting; delete rec.train; bewaar();
    }
    send(res, 200, Object.assign(kijk(rec), { saves: overzicht(id), koppelbaar: rec.c ? koppelbaar(id, rec.c) : [] }));
  }

  return {
    route, uitSessie,
    profielWeg: id => { if (data.list[id]) { delete data.list[id]; bewaar(); } },
    // Bij samenvoegen verhuizen de carrières naar de lege plekken van het andere profiel (wat daar al staat, gaat voor)
    profielSamen: (van, naar) => {
      const L = savesVan(van).filter(r => r.c); if (!data.list[van]) return;
      const doel = data.list[naar] || {};
      for (let i = 1; i <= SAVES && L.length; i++) if (!(doel[i] && doel[i].c)) doel[i] = L.shift();
      data.list[naar] = doel; delete data.list[van]; bewaar();
    }
  };
};
