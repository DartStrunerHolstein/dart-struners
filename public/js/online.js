// De Dart Struners – Online: wie is er online, elkaar uitnodigen, uitnodiging accepteren en samen in de lobby.
// Praat met de app via window.DS (zie 'aansluiting voor losse onderdelen' onderaan index.html) en met de server via /api/online/...
// Keuzes en redenen: BESLISSINGEN.md (Online + uitnodigen).
(function () {
  'use strict';
  const DS = window.DS;
  if (!DS || DS.kijk()) return; // monitor en meekijkpagina doen niet mee

  const IKK = 'dartstruners-online-ik', ZK = 'dartstruners-online-zicht';
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const esc = DS.esc;

  let st = { v: -1, ik: null, online: [], voorMij: [], lobby: null }, bekend = false;
  let fout = '', bezigMet = '', eigenKeuze = false, afgehandeld = new Set(), gejoind = new Set(), toast = '', toastT = 0;
  let ac = null, loop = false, gen = 0;

  // Met welk profiel van dit apparaat ben ik online? (meestal is er maar één)
  function ik() {
    const L = DS.profielen(); if (!L.length) return null;
    return L.find(x => x.id === get(IKK)) || L[0];
  }
  const zicht = () => get(ZK) !== '0';
  const lobbyCode = () => (DS.SID ? DS.pin() : '');
  const actief = () => !!(ik() || (DS.SID && lobbyCode()));

  function koppen(json) {
    const h = {}, p = ik();
    if (p) { h['X-Speler-Id'] = p.id; h['X-Speler-Token'] = p.t; }
    if (DS.SID && lobbyCode()) h['X-Sessie-Code'] = lobbyCode();
    if (json) h['Content-Type'] = 'application/json';
    return h;
  }
  async function post(pad, body) {
    const r = await fetch('/api/online/' + pad, { method: 'POST', headers: koppen(true), body: JSON.stringify(body || {}) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Dat lukte niet');
    return d;
  }

  // ---------- live verbinding ----------
  function herstart() { gen++; if (ac) try { ac.abort(); } catch (e) {} if (!loop) luister(); }
  async function luister() {
    if (loop) return; loop = true; const g = gen;
    while (actief() && document.visibilityState === 'visible') {
      try {
        ac = new AbortController();
        const q = 'v=' + st.v + '&zicht=' + (zicht() ? 1 : 0) + '&bezig=' + (DS.bezig() ? 1 : 0) + (DS.SID ? '&sid=' + DS.SID : '');
        const r = await fetch('/api/online/wait?' + q, { headers: koppen(), cache: 'no-store', signal: ac.signal });
        if (!r.ok) throw new Error(r.status);
        neem(await r.json());
      } catch (e) {
        if (e && e.name === 'AbortError') { if (gen !== g) { st.v = -1; } continue; }
        await new Promise(r => setTimeout(r, 3000));
      } finally { ac = null; }
    }
    loop = false;
  }
  let laatsteBezig = null;
  setInterval(() => { const b = DS.bezig(); if (laatsteBezig !== null && b !== laatsteBezig) herstart(); laatsteBezig = b; }, 2000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { st.v = -1; herstart(); }
    else weg();
  });
  addEventListener('pagehide', weg);
  function weg() { const p = ik(); if (!p) return; try { fetch('/api/online/weg', { method: 'POST', headers: koppen(), keepalive: true }).catch(() => {}); } catch (e) {} }

  function neem(d) {
    if (!d || typeof d !== 'object') return;
    const oudLobby = JSON.stringify(st.lobby), oudLijst = JSON.stringify([st.ik, st.online]);
    // Meldingen voor wie uitnodigde: iemand zei ja of nee
    if (st.lobby && d.lobby && st.lobby.sid === d.lobby.sid) {
      for (const x of d.lobby.leden || []) {
        const o = (st.lobby.leden || []).find(y => y.id === x.id);
        if (o && o.st === 'wacht' && x.st !== 'wacht') melding(x.st === 'ja' ? esc(x.n) + ' komt in de lobby' : x.st === 'nee' ? esc(x.n) + ' kan nu niet' : esc(x.n) + ' reageerde niet');
      }
    }
    st = { v: +d.v || 0, ik: d.ik || null, online: Array.isArray(d.online) ? d.online : [], voorMij: Array.isArray(d.voorMij) ? d.voorMij : [], lobby: d.lobby || null };
    bekend = true;
    popup();
    if ((oudLobby !== JSON.stringify(st.lobby) || oudLijst !== JSON.stringify([st.ik, st.online])) && !DS.openId()) DS.render();
  }

  // ---------- uitnodiging ontvangen: melding onderin, overal in de app ----------
  function popup() {
    let el = document.getElementById('olpop');
    const L = st.voorMij.filter(u => !afgehandeld.has(u.iid));
    const html = (toast ? `<div class="olt" role="status">${toast}</div>` : '') + L.slice(0, 3).map(u => `<div class="olu" role="alertdialog" aria-label="Uitnodiging van ${esc(u.vanN)}">
      <div><b>${esc(u.vanN)}</b> nodigt je uit om te darten</div>
      <div class="olk"><button type="button" class="olja" data-ol="ja" data-iid="${esc(u.iid)}">Accepteren</button><button type="button" data-ol="nee" data-iid="${esc(u.iid)}">Nu niet</button></div></div>`).join('');
    if (!html) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'olpop'; document.body.appendChild(el); }
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  function melding(t) { if (DS.openId()) return; // niet over de knoppen heen tijdens een wedstrijd
    toast = t; clearTimeout(toastT); toastT = setTimeout(() => { toast = ''; popup(); }, 5000); popup(); }

  async function antwoord(iid, ja) {
    afgehandeld.add(iid); popup();
    try {
      const d = await post('antwoord', { iid, ja });
      if (ja && d.sid && d.code) DS.naarSessie(d.sid, d.code);
    } catch (e) { melding(esc(e.message)); }
  }

  async function nodigUit(ids) {
    const p = ik(); if (!p || !ids.length) return;
    fout = ''; bezigMet = ids.join(); DS.render();
    try {
      const inLobby = DS.SID && lobbyCode();
      const d = await post('uitnodigen', inLobby ? { naar: ids, sid: DS.SID, code: lobbyCode() } : { naar: ids });
      bezigMet = '';
      if (!inLobby && d.sid && d.code) { DS.naarSessie(d.sid, d.code); return; }
      st.v = -1; herstart();
    } catch (e) { bezigMet = ''; fout = e.message; }
    DS.render();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ol]'); if (!b) return;
    const a = b.getAttribute('data-ol');
    if (a === 'ja' || a === 'nee') return antwoord(b.getAttribute('data-iid'), a === 'ja');
    if (a === 'uit') return nodigUit([b.getAttribute('data-id')]);
    if (a === 'zicht') { put(ZK, zicht() ? '0' : '1'); herstart(); DS.render(); return; }
    if (a === 'zelf') { eigenKeuze = true; DS.render(); return; }
  });
  document.addEventListener('change', e => {
    if (e.target && e.target.id === 'olik') { put(IKK, e.target.value); st.v = -1; herstart(); DS.render(); }
  });

  // ---------- stukjes voor de pagina's ----------
  const statusTxt = s => s === 'ja' ? 'in de lobby' : s === 'wacht' ? 'uitgenodigd…' : s === 'nee' ? 'kan nu niet' : 'reageerde niet';
  function lijstHtml(uitsluiten) {
    const L = st.online.filter(x => !uitsluiten.has(x.id));
    if (!bekend) return '<p class="olleeg">Even kijken wie er online is…</p>';
    if (!L.length) return DS.SID
      ? `<p class="olleeg">Er is nu niemand anders online. Iemand zonder de app open? Stuur een link met <b>Uitnodigen</b> hieronder.</p>`
      : `<p class="olleeg">Er is nu niemand anders online. Iemand zonder de app open? Maak een sessie en deel de link met <b>Uitnodigen</b>.</p>`;
    return `<ul class="olist">${L.map(x => `<li><i class="oldot${x.bezig ? ' bz' : ''}" aria-hidden="true"></i><span class="oln">${esc(x.n)}</span><small>${x.bezig ? 'speelt' : 'vrij'}</small>
      <button type="button" class="btn pri" data-ol="uit" data-id="${esc(x.id)}"${bezigMet ? ' disabled' : ''}>${bezigMet === x.id ? 'Bezig…' : 'Uitnodigen'}</button></li>`).join('')}</ul>`;
  }
  function wieBenIk() {
    const L = DS.profielen(), p = ik();
    const keuze = L.length > 1 ? `<select id="olik" aria-label="Online als">${L.map(x => `<option value="${esc(x.id)}"${x.id === p.id ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select>` : `<b>${esc(p.n)}</b>`;
    return `<div class="olik"><span>Online als ${keuze}</span><button type="button" class="olsw${zicht() ? ' on' : ''}" data-ol="zicht" role="switch" aria-checked="${zicht()}"><i></i>Zichtbaar voor anderen</button></div>`;
  }

  // Op Spelen: het Online-blok
  function spelenHtml() {
    if (!ik()) return `<section class="olb"><h2>Online</h2><p class="olleeg">Maak hierboven een profiel (of log in) om te zien wie er online is en elkaar uit te nodigen.</p></section>`;
    if (!loop) setTimeout(luister, 0);
    return `<section class="olb"><h2>Online</h2>${wieBenIk()}
      ${zicht() ? '' : '<p class="olleeg">Je bent onzichtbaar: anderen zien je niet en kunnen je niet uitnodigen.</p>'}
      ${lijstHtml(new Set())}${fout ? `<div class="err">${esc(fout)}</div>` : ''}</section>`;
  }

  // In een sessie: wie zit er in de lobby, en (voor de host) wie kun je nog uitnodigen
  function lobbyHtml() {
    if (!loop && actief()) setTimeout(luister, 0);
    const lb = st.lobby; if (!lb || !lb.host) return '';
    const p = ik(), host = isHost();
    const leden = `<ul class="olist oll"><li><i class="oldot" aria-hidden="true"></i><span class="oln">${esc(lb.host.n)}</span><small>kiest het spel</small></li>${lb.leden.map(x => `<li class="st-${esc(x.st)}"><i class="oldot${x.st === 'ja' ? '' : ' uit'}" aria-hidden="true"></i><span class="oln">${esc(x.n)}</span><small>${statusTxt(x.st)}</small></li>`).join('')}</ul>`;
    const al = new Set(lb.leden.filter(x => x.st === 'ja' || x.st === 'wacht').map(x => x.id));
    const meer = host && p ? `<h3>Nog iemand uitnodigen</h3>${lijstHtml(al)}${fout ? `<div class="err">${esc(fout)}</div>` : ''}` : '';
    return `<section class="olb ollobby"><h2>Lobby</h2>${leden}${meer}</section>`;
  }
  const isHost = () => { const lb = st.lobby; return !!(lb && lb.host && DS.profielen().some(x => x.id === lb.host.id)); };

  // Niet de host? Dan wachten tot de host het spel kiest (alleen in een lobby met host; gewone sessies werken als vroeger)
  function nietHost() { const lb = st.lobby; return !!(lb && lb.host && !isHost() && !eigenKeuze); }
  function wachtHtml() {
    const lb = st.lobby;
    return `<section class="olb olwacht"><p><b>${esc(lb.host.n)}</b> kiest het spel. Zodra de wedstrijd begint, doe je vanzelf mee.</p>
      <button type="button" class="lnk" data-ol="zelf">Toch zelf kiezen</button></section>`;
  }
  // Begint de host een wedstrijd, dan doet de rest vanzelf mee (één keer per wedstrijd: wie teruggaat naar de lobby, blijft daar)
  function autoMee(wedstrijd) { if (!nietHost() || !wedstrijd || gejoind.has(wedstrijd)) return false; gejoind.add(wedstrijd); return true; }

  // ---------- opmaak ----------
  const css = document.createElement('style');
  css.textContent = `
.olb{margin:24px 0;max-width:760px}.olb h2{margin-bottom:8px}.olb h3{font:18px Anton,sans-serif;text-transform:uppercase;margin:16px 0 6px;color:var(--pinkt)}
.olik{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;margin:0 0 10px;font-weight:600;color:var(--mut)}
.olik select{min-height:40px;padding:4px 10px}
.olsw{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0 14px 0 8px;border-radius:999px;border:2px solid var(--line);background:var(--card);color:var(--ink);font:700 14px Inter,sans-serif;cursor:pointer}
.olsw i{width:38px;height:22px;border-radius:999px;background:var(--line);position:relative;transition:background .15s}
.olsw i::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .15s}
.olsw.on i{background:#2fbf71}.olsw.on i::after{left:19px}
.olist{list-style:none;padding:0;margin:8px 0;display:grid;gap:8px}
.olist li{display:flex;align-items:center;gap:12px;background:var(--card);border:2px solid var(--line);border-radius:14px;padding:6px 6px 6px 14px;min-height:56px}
.olist .oln{flex:1;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.olist small{color:var(--mut);font-weight:600}
.olist .btn{min-height:44px;padding:0 16px}
.oldot{width:11px;height:11px;border-radius:50%;background:#2fbf71;box-shadow:0 0 0 3px rgba(47,191,113,.22);flex:none}.oldot.bz{background:#ffb84d;box-shadow:0 0 0 3px rgba(255,184,77,.25)}.oldot.uit{background:var(--line);box-shadow:none}
.oll li.st-nee,.oll li.st-weg{opacity:.6}
.olleeg{color:var(--mut);margin:6px 0}
.olwacht{background:var(--card);border:2px solid var(--pink);border-radius:16px;padding:14px 16px}.olwacht p{margin:0 0 6px}
#olpop{position:fixed;left:50%;transform:translateX(-50%);bottom:max(16px,env(safe-area-inset-bottom));z-index:9999;display:grid;gap:10px;width:min(440px,calc(100vw - 24px))}
#olpop .olu,#olpop .olt{background:#1a0512;color:#fff;border:2px solid #ff2d8a;border-radius:18px;padding:14px 16px;box-shadow:0 14px 40px rgba(0,0,0,.45);font:16px/1.4 Inter,sans-serif;animation:olin .2s ease-out}
#olpop .olt{border-color:rgba(255,255,255,.25);font-weight:600}
#olpop .olk{display:flex;gap:10px;margin-top:10px}
#olpop button{flex:1;min-height:48px;border-radius:999px;border:2px solid rgba(255,255,255,.25);background:none;color:#fff;font:800 15px Inter,sans-serif;cursor:pointer}
#olpop button.olja{background:#ff2d8a;border-color:#ff2d8a}
@keyframes olin{from{transform:translateY(12px);opacity:0}}@media (prefers-reduced-motion:reduce){#olpop .olu,#olpop .olt{animation:none}}`;
  document.head.appendChild(css);

  // Wie zit er (echt) in de lobby: de host en wie de uitnodiging accepteerde
  function inLobbyIds() { const lb = st.lobby; if (!lb || !lb.host) return []; return [lb.host.id].concat(lb.leden.filter(x => x.st === 'ja').map(x => x.id)); }
  const inLobby = id => inLobbyIds().includes(id);
  function namen() { const lb = st.lobby; if (!lb || !lb.host) return []; return [lb.host.n].concat(lb.leden.filter(x => x.st === 'ja').map(x => x.n)); }

  window.OL = { spelenHtml, lobbyHtml, nietHost, wachtHtml, autoMee, namen, inLobby };
  if (actief()) luister();
  DS.render();
})();
