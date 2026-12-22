// De Dart Struners – Carrière: de schermen op /carriere (dashboard, mijn speler, wedstrijden, toernooi, statistieken).
// Praat met de app via window.DS en met de server via /api/carriere. De wedstrijd zelf speel je op het gewone speelscherm
// (public/app/22-carriere.js). Keuzes en redenen: BESLISSINGEN.md (Carrière).
(function () {
  'use strict';
  const DS = window.DS;
  if (!DS || location.pathname.replace(/\/+$/, '').toLowerCase() !== '/carriere') return;
  const esc = DS.esc, IKK = 'dartstruners-carriere-ik', CK = 'dartstruners-carriere-nieuw';
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const TABS = [['dash', 'Dashboard'], ['speler', 'Mijn speler'], ['wed', 'Wedstrijden'], ['toernooi', 'Toernooi'], ['stats', 'Statistieken']];

  let D = null, van = '', laden = false, fout = '', bezig = false, tab = 'dash', hand = '', stop = false;
  let F = { naam: '', bijnaam: '', land: 'NED', leeftijd: '', hand: 'rechts', hoe: 'meting', niveau: '', lengte: '' };
  try { F = Object.assign(F, JSON.parse(get(CK) || '{}')); } catch (e) {}
  // Welke save is open? Onthouden zolang dit tabblad open is, zodat je na een wedstrijd weer in dezelfde save uitkomt
  const SK = 'dartstruners-carriere-save'; let save = 0;
  try { save = +sessionStorage.getItem(SK) || 0; } catch (e) {}
  const zetSave = n => { save = n; try { sessionStorage.setItem(SK, String(n)); } catch (e) {} };
  const hash = location.hash.slice(1); if (TABS.some(t => t[0] === hash)) tab = hash;

  function ik() { const L = DS.profielen(); return L.find(x => x.id === get(IKK)) || L[0] || null; }
  async function api(pad, body) {
    const p = ik(), h = { 'X-Speler-Id': p.id, 'X-Speler-Token': p.t, 'X-Save': String(save || 1) };
    if (body) h['Content-Type'] = 'application/json';
    let r; try { r = await fetch('/api/carriere' + pad, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }); }
    catch (e) { throw new Error('Geen verbinding met de server'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Dat lukte niet');
    return d;
  }
  async function haal() {
    const p = ik(), sv = save; if (!p || laden) return; laden = true; fout = '';
    try { const d = await api(''); D = d; } catch (e) { fout = e.message; }
    van = p.id; laden = false;
    if (save !== sv || ik() && ik().id !== p.id) { D = null; van = ''; }
    DS.render();
  }
  async function doe(pad, body, na) {
    if (bezig) return; bezig = true; fout = ''; DS.render();
    try { const d = await api(pad, body); if (d.c !== undefined) D = d; if (na) na(d); } catch (e) { fout = e.message; }
    bezig = false; DS.render();
  }
  // Naar het speelscherm: de carrièresessie openen (zonder hem tussen de vriendensessies te zetten)
  const speel = d => { put('dartstruners-pin-' + d.sid, d.code); location.href = '/s/' + d.sid; };
  addEventListener('pageshow', e => { if (e.persisted) haal(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && D && D.c) haal(); });

  // ---------- hulpjes ----------
  const dis = () => bezig ? ' disabled' : '';
  const knop = (a, t, kl, extra) => `<button class="btn ${kl || ''}" data-ca="${a}"${extra || ''}${dis()}>${t}</button>`;
  const faseVan = w => (w.fase === 'first' ? 'First Stage' : 'Final Stage') + ' dag ' + w.dag;
  const land = l => l ? `<small class="cal" title="${esc((D.landen || {})[l] || l)}">${esc(l)}</small>` : '';
  const gem = s => s && s.darts ? s.sum / s.darts * 3 : 0;
  const tegel = (l, v) => `<div class="cat"><small>${l}</small><b>${v}</b></div>`;
  const LEN = { echt: 'Echte lengte', kort: 'Verkort' }, BRON = { app: 'automatisch', hand: 'met de hand', koppel: 'gekoppeld' };
  const datum = t => { try { return new Date(t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } };

  // ---------- nieuwe carrière ----------
  function vNieuw() {
    const m = D.meting, opt = (v, l) => `<option value="${v}"${String(F[l]) === String(v) ? ' selected' : ''}>`;
    const keuze = (naam, v, t, uitleg) => `<label class="cak${F[naam] === v ? ' on' : ''}"><input type="radio" name="${naam}" data-cf="${naam}" value="${v}"${F[naam] === v ? ' checked' : ''}><span><b>${t}</b><small>${uitleg}</small></span></label>`;
    return `<h2>Nieuwe carrière</h2><p class="stat">Save ${save}</p><p class="stat">Je begint zonder Tour Card, op Q-School.</p>
    <form id="cnieuw" class="caf">
     <h3>Je darter</h3>
     <div class="cag"><label>Naam<input type="text" data-cf="naam" maxlength="24" autocomplete="off" value="${esc(F.naam || ik().n)}"></label>
     <label>Bijnaam (mag leeg)<input type="text" data-cf="bijnaam" maxlength="24" autocomplete="off" value="${esc(F.bijnaam)}"></label>
     <label>Land<select data-cf="land">${Object.entries(D.landen).map(([k, n]) => opt(k, 'land') + esc(n) + '</option>').join('')}</select></label>
     <label>Leeftijd<input type="text" inputmode="numeric" data-cf="leeftijd" maxlength="2" autocomplete="off" value="${esc(F.leeftijd)}"></label>
     <label>Gooihand<select data-cf="hand">${opt('rechts', 'hand')}Rechts</option>${opt('links', 'hand')}Links</option></select></label></div>
     <h3>Hoe sterk zijn je tegenstanders?</h3>
     ${keuze('hoe', 'meting', 'Meet mijn niveau', m ? 'Gemeten: gemiddeld <b>' + DS.f1(m.gem) + '</b>. Tegenstanders gooien rond jouw niveau.' : 'Gooi 4 keer 501 uit. Daarna gooien tegenstanders de hele carrière rond jouw niveau.')}
     ${F.hoe === 'meting' ? `<div class="row">${knop('meet', m ? 'Opnieuw meten' : 'Meting starten', m ? '' : 'pri', ' type="button"')}</div>` : ''}
     ${keuze('hoe', 'zelf', 'Zelf kiezen', 'Vul het gemiddelde in dat bij je past.')}
     ${F.hoe === 'zelf' ? `<div class="cag"><label>Gemiddelde (15 tot 110)<input type="text" inputmode="decimal" data-cf="niveau" maxlength="5" autocomplete="off" value="${esc(F.niveau)}"></label></div>` : ''}
     ${keuze('hoe', 'realistisch', 'Realistisch', 'Zoals in het echt: op Q-School rond de 70 tot 85, later tot boven de 100.')}
     <p class="stat">Hoe hoger de competitie, hoe beter ze worden, in kleine stappen. Dit staat vast voor de hele carrière.</p>
     <h3>Hoe lang duren je wedstrijden?</h3>
     ${keuze('lengte', 'echt', 'Echt', 'First Stage best of 9, Final Stage best of 11.')}
     ${keuze('lengte', 'kort', 'Verkort', 'First Stage best of 5, Final Stage best of 7.')}
     <div class="err">${esc(fout)}</div>
     <div class="row"><button class="btn pri big"${dis()}>Start carrière</button></div>
    </form>`;
  }

  // ---------- dashboard ----------
  function handHtml(w, verbeter) {
    const n = Math.ceil(w.bo / 2), op = v => Array.from({ length: n + 1 }, (_, i) => `<option${i === v ? ' selected' : ''}>${i}</option>`).join('');
    const K = verbeter ? [] : D.koppelbaar || [];
    return `<form class="conf cah" data-chand="${esc(w.id)}"><b>${verbeter ? 'Uitslag verbeteren' : 'Uitslag met de hand invoeren'}</b><small>Best of ${w.bo}: de winnaar heeft ${n} legs.</small>
     <div class="cag"><label>${esc(D.c.speler.naam)}<select name="a">${op(w.legs ? w.legs[0] : 0)}</select></label><label>${esc(w.tn)}<select name="b">${op(w.legs ? w.legs[1] : 0)}</select></label></div>
     <div class="row"><button class="btn pri"${dis()}>Opslaan</button>${knop('handweg', 'Annuleren', '', ' type="button"')}</div>
     ${verbeter ? '' : `<b>Of koppel een gespeelde wedstrijd</b>${K.length ? `<ul class="list">${K.map(x => `<li><span class="n">${datum(x.at)} · tegen ${esc(x.tegen)} · ${x.legs[0]} – ${x.legs[1]}</span>${knop('koppel', 'Koppel', '', ` type="button" data-k="${esc(x.k)}"`)}</li>`).join('')}</ul>` : `<small>Geen passende wedstrijd gevonden. Het moet 1 tegen 1 zijn, 501, best of ${w.bo}, onder jouw profiel en van de laatste 14 dagen.</small>`}`}
    </form>`;
  }
  function vNu() {
    const c = D.c, w = c.open;
    if (w) return `<section class="can"><small>${esc(w.toernooi)} · ${faseVan(w)} · ${esc(w.ronde)}</small>
      <div class="cavs"><b>${esc(c.speler.naam)}</b><i>tegen</i><b>${esc(w.tn)}</b></div><p>${land(w.tl)} Gooit rond de ${DS.f1(w.gem)} · best of ${w.bo} legs</p>
      ${knop('speel', 'Speel wedstrijd', 'pri big')}
      ${hand === w.id ? handHtml(w) : `<p><button class="lnk" data-ca="hand" data-id="${esc(w.id)}">Al gespeeld? Uitslag invoeren of koppelen</button></p>`}</section>`;
    if (c.fase === 'klaar') return c.kaart
      ? `<section class="can"><small>${esc(c.school.naam)} ${c.jaar}</small><div class="cagr">Tour Card!</div><p>Gefeliciteerd, je bent prof. Je kaart geldt voor ${c.kaart.van} en ${c.kaart.tot}.</p><p class="stat">De Pro Tour komt in de volgende stap van de carrièremodus. Je carrière blijft bewaard.</p></section>`
      : `<section class="can"><small>${esc(c.school.naam)} ${c.jaar}</small><div class="cagr">Geen Tour Card</div><p>Volgend jaar is er weer een Q-School.</p>${knop('opnieuw', 'Naar Q-School ' + (c.jaar + 1), 'pri big')}</section>`;
    const L = c.wed.filter(x => x.jaar === c.jaar && x.fase === c.fase && x.dag === c.dag), l = L[L.length - 1];
    const vandaag = c.dagLijst.find(d => d.fase === c.faseNaam && d.dag === c.dag);
    const jij = vandaag && vandaag.wie.some(x => x.jij);
    let kop, tekst;
    if (c.fase === 'first' && c.door) { kop = 'Je bent door'; tekst = 'Je staat in de Final Stage. ' + (jij ? 'Je haalde de laatste 16.' : 'Vandaag speelden de anderen.'); }
    else if (jij) { kop = 'Tour Card!'; tekst = 'Je bent een van de laatste twee van vandaag. De andere dagen worden zonder jou gespeeld.'; }
    else if (l) { kop = 'Uitgeschakeld'; tekst = 'Je dag is voorbij in ronde: ' + esc(l.ronde) + '. ' + (c.dag < c.dagen ? 'Morgen krijg je een nieuwe kans.' : ''); }
    else if (c.kaarten.some(k => k.jij)) { kop = 'Je hebt je Tour Card'; tekst = 'Vandaag speelden de anderen.'; }
    else { kop = 'Niet geplaatst'; tekst = 'Je zit nu niet in het veld van de Final Stage. Valt er een plek vrij, dan kun je alsnog instromen.'; }
    const nx = c.dag < c.dagen ? 'Naar dag ' + (c.dag + 1) : c.fase === 'first' ? 'Naar de Final Stage' : 'Verder';
    return `<section class="can"><small>${esc(c.school.naam)} · ${esc(c.faseNaam)} dag ${c.dag} van ${c.dagen}</small><div class="cagr">${kop}</div><p>${tekst}</p>${knop('verder', nx, 'pri big')}</section>`;
  }
  function stand(s, titel, uitleg) {
    if (!s || !s.n) return '';
    const rij = x => `<tr class="${x.jij ? 'cij' : ''}"><td>${x.nr}</td><td class="tn">${esc(x.n)} ${land(x.l)}</td><td class="pt">${x.p}</td><td>${x.s > 0 ? '+' + x.s : x.s}</td></tr>`;
    return `<h3 class="cah3">${titel}</h3><p class="stat">${uitleg}</p><table class="tbl"><thead><tr><th>#</th><th class="tn">Speler</th><th>Punten</th><th>Legs +/−</th></tr></thead><tbody>${s.top.map(rij).join('')}${s.jij ? rij(s.jij) : ''}</tbody></table>`;
  }
  const mijnPlek = s => s ? (s.jij || s.top.find(x => x.jij) || null) : null;
  function vDash() {
    const c = D.c, s = totaal(), p = mijnPlek(c.fase === 'first' ? c.stand1 : c.stand2);
    return vNu() + `<div class="cats">${tegel('Status', c.kaart ? 'Prof' : 'Geen kaart')}${tegel('Plaats op de lijst', p ? p.nr + 'e' : '–')}${tegel('Gewonnen', s.w + ' van ' + s.n)}${tegel('Gemiddelde', DS.f1(s.gem))}</div>` + wedLijst(c.wed.filter(w => w.st === 'klaar').slice(-3).reverse(), 'Laatste wedstrijden');
  }

  // ---------- de andere tabbladen ----------
  function wedLijst(L, titel) {
    if (!L.length) return `<h3 class="cah3">${titel}</h3><p class="empty">Nog geen wedstrijden gespeeld.</p>`;
    return `<h3 class="cah3">${titel}</h3><ul class="cawl">${L.map(w => { const won = w.legs[0] > w.legs[1], g = w.s && w.s[0] ? DS.f1(gem(w.s[0])) + ' tegen ' + DS.f1(gem(w.s[1])) + ' gemiddeld · ' : '';
      return `<li class="${won ? 'w' : 'v'}"><i>${won ? 'W' : 'V'}</i><span><b>${esc(w.tn)}</b><small>${w.jaar} · ${faseVan(w)} · ${esc(w.ronde)}</small><small>${g}${BRON[w.bron] || ''}</small></span><strong>${w.legs[0]} – ${w.legs[1]}</strong>${tab === 'wed' && D.c.laatste === w.id ? knop('hand', 'Verbeteren', '', ` data-id="${esc(w.id)}"`) : ''}${tab === 'wed' && hand === w.id ? handHtml(w, true) : ''}</li>`; }).join('')}</ul>`;
  }
  function vWed() { return '<h2>Wedstrijden</h2>' + (D.c.open ? vNu() : '') + wedLijst(D.c.wed.filter(w => w.st === 'klaar').reverse(), 'Gespeeld') + '<p class="stat">Alleen de uitslag van je laatste wedstrijd kun je nog verbeteren.</p>'; }
  function vToernooi() {
    const c = D.c, namen = d => d.wie.map(x => x.jij ? `<b class="cam">${esc(x.n)}</b>` : esc(x.n)).join(', ');
    return `<h2>${esc(c.school.naam)} ${c.jaar}</h2><p class="stat">${esc(c.school.plaats)} · ${esc(c.faseNaam)}${c.dagen ? ' dag ' + c.dag + ' van ' + c.dagen : ''}</p>
     <details class="cad"${c.dagLijst.length || c.stand1 && c.stand1.n ? '' : ' open'}><summary>Zo werkt Q-School</summary><ul><li><b>First Stage:</b> 3 dagen. Bij de laatste 16 van een dag ben je door. De overige plekken in het veld van 128 gaan naar de hoogste op de puntenlijst.</li><li><b>Final Stage:</b> 4 dagen. De laatste twee van elke dag krijgen een Tour Card. Na dag 4 gaan er nog ${c.school.viaLijst} kaarten naar de hoogste op de Order of Merit.</li><li>Elke gewonnen wedstrijd is 1 punt, behalve in de voorronde. Bij gelijke punten telt het saldo in legs.</li></ul></details>
     ${c.kaarten.length ? `<h3 class="cah3">Tour Cards</h3><ul class="cakl">${c.kaarten.map(k => `<li><span>${k.jij ? `<b class="cam">${esc(k.n)}</b>` : esc(k.n)}</span><small>${esc(k.hoe)}</small></li>`).join('')}</ul>` : ''}
     ${stand(c.stand2, 'Q-School Order of Merit', 'Final Stage')}
     ${stand(c.stand1, 'Puntenlijst First Stage', 'Voor de overige plekken in de Final Stage')}
     ${c.dagLijst.filter(d => d.fase === 'First Stage').map(d => `<h3 class="cah3">Door na dag ${d.dag}</h3><p>${namen(d)}</p>`).join('')}`;
  }
  function totaal() {
    const L = D.c.wed.filter(w => w.st === 'klaar'), S = L.map(w => w.s && w.s[0]).filter(Boolean), som = k => S.reduce((q, s) => q + (s[k] || 0), 0), max = k => S.reduce((q, s) => Math.max(q, s[k] || 0), 0);
    const be = S.map(s => s.best).filter(Boolean), dA = som('dAtt'), f9 = som('f9d');
    return { n: L.length, w: L.filter(w => w.legs[0] > w.legs[1]).length, lv: L.reduce((q, w) => q + w.legs[0], 0), lt: L.reduce((q, w) => q + w.legs[1], 0), gem: som('darts') ? som('sum') / som('darts') * 3 : 0,
      f9: f9 ? som('f9s') / f9 * 3 : 0, t180: som('t180'), t140: som('t140'), t100: som('t100'), hco: max('hco'), hi: max('hi'), best: be.length ? Math.min(...be) : 0, uit: dA ? Math.round(som('dHit') / dA * 100) + '%' : '–', top: Math.max(0, ...S.map(gem)), met: S.length };
  }
  function vStats() {
    const s = totaal();
    return `<h2>Statistieken</h2><p class="stat">Je hele carrière. Uitslagen die met de hand zijn ingevoerd tellen mee voor winst en verlies, niet voor de gemiddeldes.</p>
     <div class="cats">${tegel('Wedstrijden', s.n)}${tegel('Gewonnen', s.w)}${tegel('Legs', s.lv + ' – ' + s.lt)}${tegel('Gemiddelde', DS.f1(s.gem))}${tegel('Eerste 9', DS.f1(s.f9))}${tegel('Beste gemiddelde', DS.f1(s.top))}${tegel("180's", s.t180)}${tegel('140+', s.t140)}${tegel('100+', s.t100)}${tegel('Hoogste uitgooi', s.hco || '–')}${tegel('Uitgooi-%', s.uit)}${tegel('Beste leg', s.best ? s.best + ' pijlen' : '–')}</div>`;
  }
  function vSpeler() {
    const c = D.c, p = c.speler, r = (l, v) => `<tr><th>${l}</th><td>${v}</td></tr>`;
    return `<h2>${esc(p.naam)}</h2>${p.bijnaam ? `<p class="stat">"${esc(p.bijnaam)}"</p>` : ''}
     <table class="tbl cast"><tbody>${r('Land', esc(c.land))}${r('Leeftijd', p.leeftijd)}${r('Gooihand', p.hand === 'links' ? 'Links' : 'Rechts')}${r('Status', c.kaart ? 'Tour Card ' + c.kaart.van + ' en ' + c.kaart.tot : 'Geen Tour Card')}${r('Niveau', DS.f1(c.niveau.b) + ' (' + ({ meting: 'gemeten', zelf: 'zelf gekozen', realistisch: 'realistisch' }[c.niveau.hoe] || '') + ')')}${r('Wedstrijden', LEN[c.lengte])}</tbody></table>
     ${c.hist.length ? `<h3 class="cah3">Eerdere jaren</h3><ul class="cakl">${c.hist.map(h => `<li><span>${h.jaar} · ${esc(h.wat)}</span><small>${esc(h.uit)}</small></li>`).join('')}</ul>` : ''}
     <h3 class="cah3">Opnieuw beginnen</h3>${stop ? `<div class="conf"><p style="margin:0 0 10px"><b>De carrière in save ${save} wordt gewist.</b> Dit kun je niet terugdraaien.</p><div class="row">${knop('stopja', 'Ja, wissen')}${knop('stopnee', 'Annuleren')}</div></div>` : `<div class="row">${knop('stop', 'Carrière wissen')}</div>`}`;
  }

  // Keuzescherm: drie saves per account
  function vSaves() {
    return `<h2>Carrière</h2><p class="stat">Je hebt 3 saves. Ze horen bij je account, dus je speelt op elk apparaat verder. Kies er een.</p><div class="hgrid">${D.saves.map(s => `<button class="hc" data-ca="save" data-nr="${s.nr}"${dis()}><span class="hi canr">${s.nr}</span><span class="ht"><b>${s.leeg ? 'Lege save' : esc(s.naam)}</b><small>${s.leeg ? 'Nieuwe carrière beginnen' : `${esc(s.wat)} ${s.jaar} · ${s.kaart ? 'Tour Card' : 'geen Tour Card'} · ${s.n} ${s.n === 1 ? 'wedstrijd' : 'wedstrijden'}`}</small></span><span class="ha" aria-hidden="true">›</span></button>`).join('')}</div><div class="err">${esc(fout)}</div>`;
  }
  function kop() {
    const L = DS.profielen(), p = ik();
    return `<p class="stat topnav"><a href="/">← Startpagina</a><a href="/spelen">Spelen</a>${save && D ? `<button class="lnk" data-ca="saves">Save ${save} van 3 · wisselen</button>` : ''}</p>` + (L.length > 1 ? `<div class="prq"><small>Carrière van:</small>${L.map(x => `<button type="button" data-ca="ik" data-id="${esc(x.id)}" aria-pressed="${x.id === p.id}" class="${x.id === p.id ? 'on' : ''}">${esc(x.n)}</button>`).join('')}</div>` : '');
  }
  function html() {
    const p = ik();
    if (!p) return kop() + `<h2>Carrière</h2><p class="stat">Speel jezelf van Q-School naar de top. Log in met je profiel, dan blijft je carrière bewaard.</p>` + DS.profielHtml();
    if (van !== p.id) { if (!laden) setTimeout(haal, 0); return kop() + '<p class="empty">Laden…</p>'; }
    if (!D) return kop() + `<div class="err">${esc(fout)}</div><div class="row">${knop('haal', 'Opnieuw proberen')}</div>`;
    if (!save) return kop() + vSaves();
    if (!D.c) return kop() + vNieuw();
    return kop() + (fout ? `<div class="err" role="alert">${esc(fout)}</div>` : '') + ({ dash: vDash, speler: vSpeler, wed: vWed, toernooi: vToernooi, stats: vStats }[tab] || vDash)();
  }
  const nav = () => save && ik() && D && D.c && van === ik().id ? TABS.map(([k, l]) => `<button data-ctb="${k}" class="${tab === k ? 'on' : ''}"${tab === k ? ' aria-current="page"' : ''}>${l}</button>`).join('') : '';

  // ---------- knoppen en velden ----------
  const DOE = {
    haal: () => { van = ''; DS.render(); },
    ik: t => { put(IKK, t.dataset.id); zetSave(0); van = ''; D = null; hand = ''; stop = false; DS.render(); },
    save: t => { zetSave(+t.dataset.nr); tab = 'dash'; hand = ''; stop = false; van = ''; D = null; DS.render(); scrollTo(0, 0); },
    saves: () => { zetSave(0); hand = ''; stop = false; van = ''; D = null; DS.render(); scrollTo(0, 0); },
    meet: () => doe('/meting', { dev: DS.dev() }, speel),
    speel: () => doe('/speel', { dev: DS.dev() }, speel),
    verder: () => doe('/verder', {}, () => scrollTo(0, 0)),
    opnieuw: () => doe('/opnieuw', {}, () => scrollTo(0, 0)),
    hand: t => { hand = hand === t.dataset.id ? '' : t.dataset.id; fout = ''; DS.render(); },
    handweg: () => { hand = ''; fout = ''; DS.render(); },
    koppel: t => doe('/koppel', { k: t.dataset.k }, () => { hand = ''; }),
    stop: () => { stop = true; DS.render(); }, stopnee: () => { stop = false; DS.render(); },
    stopja: () => doe('/stop', { zeker: true }, () => { stop = false; tab = 'dash'; zetSave(0); })
  };
  document.addEventListener('click', e => {
    const n = e.target.closest('[data-ctb]');
    if (n) { tab = n.dataset.ctb; hand = ''; stop = false; fout = ''; try { history.replaceState(null, '', '#' + tab); } catch (_) {} DS.render(); scrollTo(0, 0); return; }
    const t = e.target.closest('[data-ca]'); if (t && !t.disabled && DOE[t.dataset.ca]) DOE[t.dataset.ca](t);
  });
  function veld(e) { const k = e.target.dataset && e.target.dataset.cf; if (!k) return; F[k] = e.target.value; put(CK, JSON.stringify(F)); if (e.target.type === 'radio') { e.target.blur(); DS.render(); } }
  document.addEventListener('input', veld); document.addEventListener('change', veld);
  document.addEventListener('submit', e => {
    if (e.target.id === 'cnieuw') {
      e.preventDefault(); if (document.activeElement) document.activeElement.blur();
      if (!F.lengte) { fout = 'Kies hoe lang je wedstrijden duren'; DS.render(); return; }
      doe('/nieuw', Object.assign({}, F, { naam: F.naam || ik().n, niveau: parseFloat(String(F.niveau).replace(',', '.')) }), () => { try { localStorage.removeItem(CK); } catch (_) {} tab = 'dash'; scrollTo(0, 0); });
    } else if (e.target.dataset.chand) {
      e.preventDefault(); const f = e.target;
      doe('/uitslag', { id: f.dataset.chand, legs: [+f.elements.a.value, +f.elements.b.value] }, () => { hand = ''; });
    }
  });
  window.CR = { html, nav };
  DS.render();
})();
