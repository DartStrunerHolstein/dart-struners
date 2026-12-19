// De Dart Struners – Online: wie is er online, elkaar uitnodigen en samen in een lobby (een vriendensessie).
// Alles staat alleen in het geheugen: na een herstart van de server is de Online-lijst even leeg en vervallen open uitnodigingen.
// Keuzes en redenen: zie BESLISSINGEN.md (Online + uitnodigen).
'use strict';
const crypto = require('crypto');

const ONLINE_MS = 35000;      // zo lang na het laatste teken van leven geldt iemand als online
const UITN_MS = 60000;        // een uitnodiging vervalt na een minuut
const BEWAAR_MS = 30 * 60e3;  // afgehandelde uitnodigingen blijven een half uur zichtbaar in de lobby
const WACHT_MS = 25000;       // zo lang wacht een verzoek op nieuws (long polling)
const MAX_NAAR = 7;           // maximaal zoveel spelers per keer uitnodigen
const MAX_PER_MIN = 10;       // maximaal zoveel uitnodigingen per minuut per speler

// deps: functies van server.js, zodat dit bestand niets van de opslag hoeft te weten
//   splOk(id, token)          klopt de sleutel van dit profiel?
//   splNaam(id)               huidige naam van het profiel (of '')
//   sessieMaken()             nieuwe vriendensessie: { id, code } of null als het niet kan
//   sessieCheck(id, code)     bestaat de sessie en klopt de code?
//   sessieHost(id[, profiel]) host van de sessie opvragen, of zetten als er nog geen is
//   send(res, status, body), readBody(req)
module.exports = function maakOnline(deps) {
  const { splOk, splNaam, sessieMaken, sessieCheck, sessieHost, send, readBody } = deps;
  const aan = new Map();    // profiel-id -> { at, zicht, bezig }
  const uitn = new Map();   // iid -> { iid, van, naar, sid, code, at, st: 'wacht' | 'ja' | 'nee' | 'weg' }
  const hits = new Map();   // profiel-id -> [tijden van uitnodigingen]
  const wachters = new Set();
  let v = 1;

  function wijzig() { v++; for (const w of [...wachters]) w.klaar(); }

  function opruimen() {
    const now = Date.now(); let ch = false;
    for (const [id, x] of aan) if (now - x.at > ONLINE_MS || !splNaam(id)) { aan.delete(id); ch = true; }
    for (const [iid, u] of uitn) {
      if (u.st === 'wacht' && now - u.at > UITN_MS) { u.st = 'weg'; ch = true; }
      if (now - u.at > BEWAAR_MS) { uitn.delete(iid); ch = true; }
    }
    for (const [id, l] of hits) { const n = l.filter(t => now - t < 60000); if (n.length) hits.set(id, n); else hits.delete(id); }
    if (ch) wijzig();
  }
  setInterval(opruimen, 5000).unref();

  // Wie doet het verzoek? Profiel via de koppen X-Speler-Id en X-Speler-Token (zoals het apparaat het onthoudt)
  function wie(req) {
    const id = String(req.headers['x-speler-id'] || ''), t = String(req.headers['x-speler-token'] || '');
    return id && splOk(id, t) ? id : null;
  }

  function lobbyView(sid) {
    const host = sessieHost(sid);
    const per = new Map();
    for (const u of uitn.values()) if (u.sid === sid) { const o = per.get(u.naar); if (!o || o.at < u.at) per.set(u.naar, u); }
    const leden = [...per.values()].sort((a, b) => a.at - b.at).map(u => ({ id: u.naar, n: splNaam(u.naar), st: u.st })).filter(x => x.n);
    return { sid, host: host ? { id: host, n: splNaam(host) } : null, leden };
  }

  function view(me, sid) {
    const now = Date.now();
    const out = { v, ik: null, online: [], voorMij: [], lobby: null };
    if (me) {
      const x = aan.get(me) || {};
      out.ik = { id: me, n: splNaam(me), zicht: x.zicht !== false };
      out.online = [...aan].filter(([id, y]) => id !== me && y.zicht).map(([id, y]) => ({ id, n: splNaam(id), bezig: !!y.bezig }))
        .filter(y => y.n).sort((a, b) => a.n.localeCompare(b.n, 'nl'));
      out.voorMij = [...uitn.values()].filter(u => u.naar === me && u.st === 'wacht' && now - u.at < UITN_MS)
        .map(u => ({ iid: u.iid, van: u.van, vanN: splNaam(u.van), over: UITN_MS - (now - u.at) }));
    }
    if (sid) out.lobby = lobbyView(sid);
    return out;
  }

  async function route(req, res, p, url) {
    // Live: wie is er online, uitnodigingen voor mij, en (met sessiecode) de lobby van deze sessie
    if (req.method === 'GET' && p === '/api/online/wait') {
      const me = wie(req);
      const sidQ = String(url.searchParams.get('sid') || '').toLowerCase();
      const sid = /^[a-z0-9]{6}$/.test(sidQ) && sessieCheck(sidQ, req.headers['x-sessie-code']) ? sidQ : null;
      if (me) {
        const zicht = url.searchParams.get('zicht') !== '0', bezig = url.searchParams.get('bezig') === '1';
        const x = aan.get(me), nieuw = !x || x.zicht !== zicht || x.bezig !== bezig;
        aan.set(me, { at: Date.now(), zicht, bezig });
        if (nieuw) wijzig();
      }
      if (Number(url.searchParams.get('v')) !== v || wachters.size > 500) return send(res, 200, view(me, sid));
      const w = {
        klaar() { if (this.af) return; this.af = true; clearTimeout(this.t); wachters.delete(this); if (me && aan.has(me)) aan.get(me).at = Date.now(); send(res, 200, view(me, sid)); }
      };
      w.t = setTimeout(() => w.klaar(), WACHT_MS);
      wachters.add(w);
      req.on('close', () => { if (!w.af) { w.af = true; clearTimeout(w.t); wachters.delete(w); } });
      return true;
    }

    // App dicht of naar de achtergrond: meteen uit de lijst
    if (req.method === 'POST' && p === '/api/online/weg') {
      const me = wie(req);
      if (me && aan.delete(me)) wijzig();
      return send(res, 200, { ok: true });
    }

    // Uitnodigen: vanuit Spelen (dan maakt de server een nieuwe lobby) of vanuit een lobby (sid + code)
    if (req.method === 'POST' && p === '/api/online/uitnodigen') {
      const me = wie(req);
      if (!me) return send(res, 401, { error: 'Log eerst in met je profiel' });
      const b = await readBody(req);
      const now = Date.now(), l = (hits.get(me) || []).filter(t => now - t < 60000);
      const naar = [...new Set(Array.isArray(b.naar) ? b.naar.map(String) : [])]
        .filter(id => id !== me && aan.has(id) && aan.get(id).zicht && splNaam(id)).slice(0, MAX_NAAR);
      if (!naar.length) return send(res, 400, { error: 'Die speler is niet (meer) online' });
      if (l.length + naar.length > MAX_PER_MIN) return send(res, 429, { error: 'Even rustig aan: te veel uitnodigingen. Probeer het over een minuut opnieuw.' });
      let sid = null, code = null, nieuw = false;
      if (b.sid) {
        sid = String(b.sid).toLowerCase();
        code = String(b.code || '');
        if (!/^[a-z0-9]{6}$/.test(sid) || !sessieCheck(sid, code)) return send(res, 403, { error: 'Deze sessie bestaat niet of de code klopt niet' });
        const host = sessieHost(sid, me);
        if (host !== me) return send(res, 403, { error: 'Alleen ' + (splNaam(host) || 'de host') + ' kan vanuit deze lobby uitnodigen. Deel anders de link.' });
      } else {
        const s = sessieMaken();
        if (!s) return send(res, 503, { error: 'Er zijn nu te veel sessies. Probeer het later opnieuw.' });
        sid = s.id; code = s.code; nieuw = true;
        sessieHost(sid, me);
      }
      for (const id of naar) {
        l.push(now);
        const oud = [...uitn.values()].find(u => u.van === me && u.naar === id && u.sid === sid && (u.st === 'wacht' || u.st === 'ja'));
        if (oud) { if (oud.st === 'wacht') oud.at = now; continue; }
        const iid = crypto.randomBytes(8).toString('hex');
        uitn.set(iid, { iid, van: me, naar: id, sid, code, at: now, st: 'wacht' });
      }
      hits.set(me, l);
      wijzig();
      return send(res, 200, nieuw ? { ok: true, sid, code } : { ok: true, sid });
    }

    // Antwoord op een uitnodiging. Bij ja krijgt alleen de genodigde de sessiecode.
    if (req.method === 'POST' && p === '/api/online/antwoord') {
      const me = wie(req);
      if (!me) return send(res, 401, { error: 'Log eerst in met je profiel' });
      const b = await readBody(req);
      const u = uitn.get(String(b.iid || ''));
      if (!u || u.naar !== me) return send(res, 404, { error: 'Deze uitnodiging bestaat niet (meer)' });
      if (u.st !== 'wacht' || Date.now() - u.at > UITN_MS) return send(res, 410, { error: 'Deze uitnodiging is verlopen' });
      if (!sessieCheck(u.sid, u.code)) { u.st = 'weg'; wijzig(); return send(res, 410, { error: 'Deze lobby bestaat niet meer' }); }
      u.st = b.ja === true ? 'ja' : 'nee';
      wijzig();
      return send(res, 200, u.st === 'ja' ? { ok: true, sid: u.sid, code: u.code } : { ok: true });
    }

    return false;
  }

  return { route };
};
