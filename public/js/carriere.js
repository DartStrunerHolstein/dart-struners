// De Dart Struners – Carrière: de schermen op /carriere (centraal, toernooi, kalender, ranglijsten, spelers en mijn darter).
// Praat met de app via window.DS en met de server via /api/carriere. De wedstrijd zelf speel je op het gewone speelscherm
// (public/app/22-carriere.js). Keuzes en redenen: BESLISSINGEN.md (Carrière).
(function () {
  'use strict';
  const DS = window.DS;
  if (!DS || location.pathname.replace(/\/+$/, '').toLowerCase() !== '/carriere') return;
  const esc = DS.esc, CK = 'dartstruners-carriere-nieuw';
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  // Het menu. Onder Mijn darter zitten vier schermen; hun oude adressen (#wed, #geld, #stats) blijven werken
  const TABS = [['dash', 'Centraal'], ['toernooi', 'Toernooi'], ['kal', 'Kalender'], ['rank', 'Ranglijsten'], ['db', 'Spelers'], ['training', 'Training'], ['speler', 'Mijn darter']];
  const DARTER = [['speler', 'Profiel'], ['wed', 'Wedstrijden'], ['geld', 'Prijzengeld'], ['stats', 'Statistieken']];
  document.documentElement.classList.add('cdonker');

  let D = null, van = '', laden = false, fout = '', bezig = false, tab = 'dash', hand = '', stop = false;
  let WD = null, wdBij = null, lijst = 'oom', zoek = '', meer = 50, kalF = '', kalM = '', kalD = '', loopt = '', szKeus = '', brk = null, brkNaar = true, brkPos = [0, 0]; // brk: gekozen ronde in het schema [deel, ronde] // WD: ranglijsten, spelers en kalender, opgehaald bij D = wdBij
  let F = { naam: '', bijnaam: '', land: 'NED', leeftijd: '', hand: 'rechts', hoe: 'meting', niveau: '', lengte: '', seizoen: '' };
  try { F = Object.assign(F, JSON.parse(get(CK) || '{}')); } catch (e) {}
  // Welke save is open? Onthouden zolang dit tabblad open is, zodat je na een wedstrijd weer in dezelfde save uitkomt
  const SK = 'dartstruners-carriere-save'; let save = 0, saveVan = '';
  const ik = () => DS.ik(); // je speelt altijd als degene die op dit apparaat is ingelogd
  try { const [n, w] = (sessionStorage.getItem(SK) || '').split(':'); save = +n || 0; saveVan = w || (ik() || {}).id || ''; } catch (e) {}
  const zetSave = n => { save = n; saveVan = (ik() || {}).id || ''; try { sessionStorage.setItem(SK, n + ':' + saveVan); } catch (e) {} };
  if (save) { if (saveVan) try { sessionStorage.setItem(SK, save + ':' + saveVan); } catch (e) {} else save = 0; } // oudere versie bewaarde alleen het nummer
  // Is er intussen iemand anders ingelogd (ook in een ander tabblad)? Dan niets van de vorige speler laten staan
  const anders = () => { const p = ik(); if (saveVan === (p ? p.id : '')) return false; zetSave(0); van = ''; D = null; WD = null; fout = ''; hand = ''; stop = false; return true; };
  addEventListener('storage', () => { if (anders()) DS.render(); });
  const hash = location.hash.slice(1); if (TABS.concat(DARTER).some(t => t[0] === hash)) tab = hash;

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
    if (bezig) return; bezig = true; brk = null; brkNaar = true; fout = ''; DS.render();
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
  const pond = v => '£\u00a0' + Number(v || 0).toLocaleString('nl-NL');
  const MAJ = ['wm', 'uk', 'wmp', 'wgp', 'ek', 'gs', 'wk']; // de majors: je doet vanzelf mee als je geplaatst bent, inschrijven hoeft niet
  const UIT = ['pl', 'plf', 'ws', 'wsf'], WDF = ['wdp', 'wdg', 'wds', 'lk'], VANZELF = MAJ.concat(UIT); // op uitnodiging: inschrijven hoeft ook niet
  const BESLIS = 'In de laatste set moet je twee legs voor staan. Bij 5 – 5 beslist één leg.';
  const lengte = w => w.sets ? `best of ${w.bo} sets (best of ${w.sets} legs per set)${w.bs ? '. ' + BESLIS : ''}` : `best of ${w.bo} legs${w.tm ? ', met twee legs verschil' : ''}`;
  const hoofd = t => t.charAt(0).toUpperCase() + t.slice(1);
  const faseVan = w => w.fase === 'tour' ? esc(w.toernooi) : (w.fase === 'first' ? 'First Stage' : 'Final Stage') + ' dag ' + w.dag;
  const land = l => l ? `<small class="cal" title="${esc((D.landen || {})[l] || l)}">${esc(l)}</small>` : '';
  const gem = s => s && s.darts ? s.sum / s.darts * 3 : 0;
  const tegel = (l, v) => `<div class="cat"><small>${l}</small><b>${v}</b></div>`;
  const LEN = { echt: 'Echte lengte', kort: 'Verkort' }, BRON = { app: 'automatisch', hand: 'met de hand', koppel: 'gekoppeld' };
  const datum = t => { try { return new Date(t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } };

  // Kalenderdagen ('jjjj-mm-dd')
  const dag = (d, o) => new Date(d + 'T00:00:00Z').toLocaleDateString('nl-NL', Object.assign({ timeZone: 'UTC' }, o));
  const dagLang = d => hoofd(dag(d, { weekday: 'long', day: 'numeric', month: 'long' })), dagKort = d => dag(d, { weekday: 'short', day: 'numeric', month: 'short' });
  const plusDag = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), dagen = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const wanneer = e => e.van === e.tot ? dagKort(e.van) : dag(e.van, e.van.slice(0, 7) === e.tot.slice(0, 7) ? { day: 'numeric' } : { day: 'numeric', month: 'short' }) + ' t/m ' + dag(e.tot, { day: 'numeric', month: 'short' });
  const SZ = { vol: 'Zoals in het echt. Pro Tour: 34 Players Championships, 15 European Tours, de majors en het WK. Challenge en Development Tour: elk 24, WDF: 11. Voor de top: 16 avonden Premier League en de World Series. Je kiest zelf waar je je voor inschrijft.', kort: 'Pro Tour: 12 Players Championships, 5 European Tours, de majors en het WK. Challenge en Development Tour: elk 8, WDF: 5. Voor de top: 8 avonden Premier League en de World Series. Het prijzengeld per toernooi is hoger, zodat het jaar evenveel waard is.' };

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
     ${keuze('hoe', 'meting', 'Meet mijn niveau', m ? 'Gemeten: gemiddeld <b>' + DS.f1(m.gem) + '</b>. Tegenstanders gooien rond jouw niveau.' : 'Gooi 4 keer 501 uit. Daarna gooien tegenstanders rond jouw niveau.')}
     ${F.hoe === 'meting' ? `<div class="row">${knop('meet', m ? 'Opnieuw meten' : 'Meting starten', m ? '' : 'pri', ' type="button"')}</div>` : ''}
     ${keuze('hoe', 'zelf', 'Zelf kiezen', 'Vul het gemiddelde in dat bij je past.')}
     ${F.hoe === 'zelf' ? `<div class="cag"><label>Gemiddelde (15 tot 110)<input type="text" inputmode="decimal" data-cf="niveau" maxlength="5" autocomplete="off" value="${esc(F.niveau)}"></label></div>` : ''}
     ${keuze('hoe', 'realistisch', 'Realistisch', 'Zoals in het echt: op Q-School rond de 70 tot 85, op de Pro Tour tot boven de 100.')}
     <p class="stat">Hoe hoger de competitie, hoe beter ze worden, in kleine stappen. Later opnieuw meten kan bij Training.</p>
     <h3>Hoe lang duren je wedstrijden?</h3>
     ${keuze('lengte', 'echt', 'Echt', 'Q-School best of 9 en 11, Players Championship best of 11, finale best of 15.')}
     ${keuze('lengte', 'kort', 'Verkort', 'Q-School best of 5 en 7, Players Championship best of 7, finale best of 9.')}
     <h3>Hoeveel toernooien per seizoen?</h3>
     ${keuze('seizoen', 'vol', 'Volledig', SZ.vol)}
     ${keuze('seizoen', 'kort', 'Kort', SZ.kort)}
     <div class="err">${esc(fout)}</div>
     <div class="row"><button class="btn pri big"${dis()}>Start carrière</button></div>
    </form>`;
  }

  // ---------- dashboard ----------
  function handHtml(w, verbeter) {
    const n = Math.ceil(w.bo / 2), op = v => Array.from({ length: n + (w.tm ? 4 : 1) }, (_, i) => `<option${i === v ? ' selected' : ''}>${i}</option>`).join('');
    const K = verbeter ? [] : D.koppelbaar || [];
    return `<form class="conf cah" data-chand="${esc(w.id)}"><b>${verbeter ? 'Uitslag verbeteren' : 'Uitslag met de hand invoeren'}</b><small>${w.tm ? `Best of ${w.bo}: ${n} legs en twee verschil. Bij ${n + 2} – ${n + 2} beslist één leg.` : `Best of ${w.bo}: de winnaar heeft ${n} ${w.sets ? 'sets' : 'legs'}.`}</small>
     <div class="cag"><label>${esc(D.c.speler.naam)}<select name="a">${op(w.legs ? w.legs[0] : 0)}</select></label><label>${esc(w.tn)}<select name="b">${op(w.legs ? w.legs[1] : 0)}</select></label></div>
     <div class="row"><button class="btn pri"${dis()}>Opslaan</button>${knop('handweg', 'Annuleren', '', ' type="button"')}</div>
     ${verbeter || w.sets || w.tm ? '' : `<b>Of koppel een gespeelde wedstrijd</b>${K.length ? `<ul class="list">${K.map(x => `<li><span class="n">${datum(x.at)} · tegen ${esc(x.tegen)} · ${x.legs[0]} – ${x.legs[1]}</span>${knop('koppel', 'Koppel', '', ` type="button" data-k="${esc(x.k)}"`)}</li>`).join('')}</ul>` : `<small>Geen passende wedstrijd gevonden. Het moet 1 tegen 1 zijn, 501, best of ${w.bo}, onder jouw profiel en van de laatste 14 dagen.${w.bo > 11 ? ' Best of ' + w.bo + ' kan alleen via Speel wedstrijd.' : ''}</small>`}`}
    </form>`;
  }
  function vNu() {
    const c = D.c, w = c.open;
    if (w) return `<section class="can"><small>${w.fase === 'tour' ? '' : esc(w.toernooi) + ' · '}${faseVan(w)} · ${esc(w.ronde)}</small>
      <div class="cavs"><b>${esc(c.speler.naam)}</b><i>tegen</i><b>${esc(w.tn)}</b></div><p>${land(w.tl)} Gooit rond de ${DS.f1(w.gem)} · ${lengte(w)}</p>${groep()}
      ${knop('speel', 'Speel wedstrijd', 'pri big')}
      ${c.hierna ? `<p class="cana"><small>Win je, dan is dit je volgende tegenstander</small><br><b>${esc(c.hierna.n)}</b> ${land(c.hierna.l)} gooit rond de ${DS.f1(c.hierna.gem)}${c.hierna.van ? `<br><small>Won met ${c.hierna.legs[0]} – ${c.hierna.legs[1]} van ${esc(c.hierna.van)}</small>` : ''}</p>` : ''}
      ${tab === 'toernooi' ? '' : `<p><button class="lnk" data-ca="schema">Bekijk het schema</button></p>`}
      ${hand === w.id ? handHtml(w) : `<p><button class="lnk" data-ca="hand" data-id="${esc(w.id)}">Al gespeeld? Uitslag invoeren${w.sets || w.tm ? '' : ' of koppelen'}</button></p>`}${plTabel(c.tour && c.tour.pl)}</section>`;
    if (c.tour) return vTourNu();
    if (c.fase === 'klaar') return c.kaart
      ? `<section class="can"><small>${esc(c.school.naam)} ${c.jaar}</small><div class="cagr">Tour Card!</div><p>Gefeliciteerd, je bent prof. Je kaart geldt voor ${c.kaart.van} en ${c.kaart.tot}.</p>${start(x => knop('seizoen', 'Naar de Pro Tour', 'pri big', x))}</section>`
      : `<section class="can"><small>${esc(c.school.naam)} ${c.jaar}</small><div class="cagr">Geen Tour Card</div><p>Speel dit jaar de Challenge Tour: de beste twee krijgen alsnog een Tour Card, de top 16 begint volgend jaar in de Final Stage van Q-School.${c.speler.leeftijd <= 24 ? ' Je bent jong genoeg om ook de Development Tour te spelen.' : ''}</p>${start(x => knop('seizoen', 'Challenge Tour', 'pri big', x) + `<p><button class="lnk" data-ca="opnieuw"${x}${dis()}>Sla dit jaar over, naar Q-School ${c.jaar + 1}</button></p>`)}</section>`;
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
  // Oudere saves hebben nog geen lengte van het seizoen gekozen: dan eerst die vraag, daarna pas de knoppen
  const SOORTN = { pc: 'Players Championship', et: 'European Tour', ct: 'Challenge Tour', dt: 'Development Tour', pcf: 'Finals' };
  const start = f => D.c.seizoen || szKeus ? f(szKeus ? ` data-sz="${szKeus}"` : '') : `<p><b>Hoe lang wil je seizoenen?</b> Dit staat daarna vast.</p>${[['vol', 'Volledig'], ['kort', 'Kort']].map(([k, n]) => `${knop('sz', n + ' seizoen', 'pri', ` data-sz="${k}"`)}<p class="stat">${SZ[k]}</p>`).join('')}`;
  const uitTekst = p => p.ronde === 'Winnaar' ? 'Gewonnen!' : p.ronde === 'Finale' ? 'Verloren in de finale' : p.ronde.startsWith('Eindstand') ? esc(p.ronde) : p.ronde.startsWith('Kwalificatie') || p.ronde.startsWith('Voorronde') ? 'Niet gekwalificeerd' : 'Uitgeschakeld: ' + p.ronde.toLowerCase();
  function vBalans(b) {
    const c = D.c, volg = c.jaar + 1, knopje = t => knop('opnieuw', t, 'pri big');
    const kaarten = b.promo && b.promo.length ? `<p class="stat">Via de Challenge en Development Tour krijgen een Tour Card: ${b.promo.map(naam).join(', ')}.</p>` : '';
    let kopje, tekst, naar;
    if (b.via) { kopje = 'Tour Card!'; tekst = `Je eindigt bij de beste twee van de ${b.via} zonder kaart. Je bent prof in ${volg} en ${volg + 1}.`; naar = 'Naar seizoen ' + volg; }
    else if (!b.plek) {
      kopje = 'Geen Tour Card'; naar = 'Naar Q-School ' + volg;
      const p = [b.ct && `${b.ct}e op de Challenge Tour`, b.dt && `${b.dt}e op de Development Tour`].filter(Boolean).join(' en ');
      tekst = (p ? `Je eindigt als ${p}. ` : '') + (b.vrij ? 'Je zit bij de top 16 en begint volgend jaar meteen in de Final Stage van Q-School.' : 'De beste twee krijgen een Tour Card. De top 16 begint in de Final Stage van Q-School.');
    } else {
      kopje = b.houdt ? 'Je houdt je Tour Card' : 'Tour Card kwijt'; naar = b.houdt ? 'Naar seizoen ' + volg : 'Naar Q-School ' + volg;
      tekst = `Je eindigt als <b>${b.plek}e</b> op de Order of Merit, met ${pond(b.geld)}. ${b.houdt ? (b.plek <= 64 ? 'De top 64 blijft prof.' : `Je staat buiten de top 64, maar je kaart geldt nog tot en met ${c.kaart.tot}.`) : 'Alleen de top 64 blijft prof. Je begint volgend jaar in de Final Stage van Q-School.'}`;
    }
    return `<section class="can"><small>Einde van seizoen ${b.jaar}</small><div class="cagr">${kopje}</div><p>${tekst}</p><p class="stat">Nummer 1 van de wereld: ${esc(b.een)}</p>${kaarten}${knopje(naar)}</section>`;
  }
  // De groep van drie op de Grand Slam: alleen de winnaar gaat door
  function groep() {
    const G = D.c.tour && D.c.tour.groep; if (!G) return '';
    return `<table class="czl czgroep"><caption>Jouw groep: alleen nummer 1 gaat door</caption><thead><tr><th>#</th><th class="tn">Speler</th><th class="pt">Punten</th><th class="pt">Legs +/−</th></tr></thead><tbody>${G.map((x, i) => `<tr class="${x.jij ? 'cij' : ''}"><td>${i + 1}</td><td class="tn">${naam(x)} ${land(x.l)}</td><td class="pt">${x.p}</td><td class="pt">${x.s > 0 ? '+' + x.s : x.s}</td></tr>`).join('')}</tbody></table>`;
  }
  // De stand in de Premier League: de top 4 speelt de Finals
  function plTabel(L, kop = 'Stand: de top 4 speelt de Finals') {
    if (!L) return '';
    return `<table class="czl czgroep"><caption>${kop}</caption><thead><tr><th>#</th><th class="tn">Speler</th><th class="pt">Winst</th><th class="pt">Punten</th></tr></thead><tbody>${L.map((x, i) => `<tr class="${x.jij ? 'cij' : ''}${i === 3 ? ' cagrens' : ''}"><td>${i + 1}</td><td class="tn">${naam(x)} ${land(x.l)}</td><td class="pt">${x.w}</td><td class="pt">${x.p}</td></tr>`).join('')}</tbody></table>`;
  }
  const VIAG = {
    wk: { geplaatst: 'Je bent geplaatst: top 32 van de Order of Merit.', direct: 'Je hebt je geplaatst via de ranglijst.', kwal: 'Je speelt eerst kwalificatie: de laatste kans voor profs, 4 plekken.', ct: 'Je hebt je geplaatst als een van de beste twee van de Challenge Tour.', dt: 'Je hebt je geplaatst als een van de beste twee van de Development Tour.' },
    wsf: { punten: 'Je hebt je geplaatst via de punten van de World Series.', direct: 'Je hebt je geplaatst via de Order of Merit.', kwal: 'Je speelt eerst kwalificatie: 64 profs voor 4 plekken.' },
    lk: { geplaatst: 'Je bent geplaatst (top 16 van de WDF-ranglijst) en begint in de tweede ronde.', direct: 'Je hebt je geplaatst via de WDF-ranglijst.', kwal: 'Je speelt eerst kwalificatie: 64 spelers voor 4 plekken.' }
  };
  const viaUit = e => e.soort === 'pl' ? 'Je bent uitgenodigd voor de Premier League: acht spelers, elke avond een klein toernooi.' : e.soort === 'plf' ? (e.mag ? 'Je staat bij de top 4 en speelt de Finals.' : 'De top 4 speelt de Finals. Jij hebt het niet gehaald, maar krijgt prijzengeld voor je plaats in de eindstand.') : e.soort === 'ws' ? 'Je bent uitgenodigd als een van de acht beste spelers van de wereld.' : (VIAG[e.soort] || {})[e.via] || '';
  const VIAM = { voor: 'Je begint in de voorronde: 64 spelers voor 8 plekken.', geplaatst: 'Je bent geplaatst op de Order of Merit.', direct: 'Je hebt je geplaatst via de ranglijst.', uk1: 'Je begint in ronde 1.', uk2: 'Je begint in ronde 2.', uk3: 'Je begint in ronde 3.', uk4: 'Je hoort bij de beste 32 en begint in ronde 4.' };
  const viaMaj = e => VIAG[e.soort] ? viaUit(e) : e.soort !== 'gs' ? VIAM[e.via] || '' : e.via === 'kwal' ? 'Je speelt eerst kwalificatie om een van de laatste 10 plekken.' : 'Je bent geplaatst door je uitslagen van het afgelopen jaar en begint in een groep van drie.';
  const VIA = { geplaatst: 'Je bent geplaatst (top 16) en begint in de tweede ronde.', direct: 'Je bent rechtstreeks geplaatst via de ProTour-ranglijst.', kwal: 'Je speelt eerst kwalificatie: 96 spelers voor 10 plekken. Dat zijn drie of vier wedstrijden.' };
  const nog = n => n <= 0 ? 'vandaag' : n === 1 ? 'morgen' : 'over ' + n + ' dagen';
  function vTourNu() {
    const c = D.c, t = c.tour, e = t.volgende, l = t.laatst, b = t.balans;
    const net = tab === 'dash' || tab === 'toernooi' || tab === 'kal' && !b ? ''  : l && !l.jij ? `<p class="stat">${esc(l.naam)}: gewonnen door <b>${esc(l.wie)}</b>, zonder jou.</p>` : l ? `<section class="can"><small>${esc(l.naam)}</small>${l.jij ? `<div class="cagr">${uitTekst(l.jij)}</div><p>Prijzengeld: <b>${pond(l.jij.geld)}</b></p>${l.jij.los ? '<p class="stat">Dit telt niet voor de ranglijsten: wie geplaatst is, moet eerst een wedstrijd winnen.</p>' : ''}` : ''}${l.jij && l.jij.ronde === 'Winnaar' ? '' : `<p>Winnaar: <b>${esc(l.wie)}</b></p>`}</section>` : '';
    if (b) return net + vBalans(b);
    const kalLink = tab === 'kal' ? '' : '<p><button class="lnk" data-ctb="kal">Open de kalender</button></p>', nu = `<div class="cagr" id="cadag">${dagLang(loopt || t.datum)}</div>`;
    const w = t.wdfTip, tip = w ? `<p class="cana"><small>Ook open voor jou, zonder Tour Card</small><br><b>${esc(w.naam)}</b> (WDF) · ${wanneer(w)}${w.plaats ? ' · ' + esc(w.plaats) : ''}<br><button class="lnk" data-ca="in" data-i="${w.i}" data-aan="1"${dis()}>Inschrijven</button></p>` : '';
    if (!e) return net + `<section class="can"><small>Vandaag</small>${nu}<p>Dit jaar zijn er geen toernooien meer waar je aan mee kunt doen.</p>${knop('tijd', 'Naar het eind van het seizoen', 'pri big')}${tip}${kalLink}</section>`;
    const geld = `De winnaar krijgt ${pond(e.geld)}.`, tour = e.maj ? '<small>Major</small>' : e.wdf ? '<small>WDF</small>' : e.soort === 'pl' ? '<small>5 punten voor de winnaar, 3 voor de finalist, 2 voor de halve finale</small>' : e.soort === 'ws' ? '<small>World Series</small>' : e.soort === 'et' ? '<small>European Tour</small>' : '', plaats = e.plaats ? ' · ' + esc(e.plaats) : '';
    if (!t.vandaag || loopt) {
      const n = dagen(loopt || t.datum, e.van);
      return net + `<section class="can"><small>Vandaag</small>${nu}<p>Eerstvolgende toernooi: <b>${esc(e.naam)}</b><br>${wanneer(e)}${plaats} · <span id="canog">${nog(n)}</span></p>
        ${e.maj || e.uit ? `<p>${e.maj ? viaMaj(e) : viaUit(e)}</p>` : e.soort === 'pcf' ? `<p>${e.mag ? `Je bent geplaatst als ${t.pc.nr}e.` : 'De top 64 speelt de Finals. Daar sta je nu niet bij.'}</p>` : `<p>${e.in ? '<b class="cam">✓ Je bent ingeschreven</b>' : 'Je bent nog niet ingeschreven.'} <button class="lnk" data-ca="in" data-i="${e.i}" data-aan="${e.in ? '' : 1}"${dis()}>${e.in ? 'Afmelden' : 'Inschrijven'}</button></p>`}
        ${e.soort === 'lk' && e.via !== 'kwal' ? `<p>${viaUit(e)}</p>` : ''}${knop('tijd', 'Verder', 'pri big')}${tip}${kalLink}</section>`;
    }
    return net + `<section class="can"><small>Vandaag · toernooi ${t.no} van ${t.van}</small>${nu}<h3 class="cavd">${esc(e.naam)}</h3>${tour}<p>${wanneer(e)}${plaats}</p><p>${e.soort === 'pcf' ? (e.mag ? `Je bent geplaatst als ${t.pc.nr}e.` : 'De top 64 van dit seizoen speelt de Finals. Jij hebt het net niet gehaald.') : geld}</p>${e.maj ? `<p class="stat">${viaMaj(e)}</p>` : e.uit || e.soort === 'lk' ? `<p class="stat">${viaUit(e)}</p>` : e.via ? `<p class="stat">${VIA[e.via]}</p>` : ''}
      ${!e.mag ? knop('sla', 'Speel zonder mij', 'pri big') : e.soort === 'pcf' || e.maj || e.uit || e.in || e.soort === 'lk' && e.via !== 'kwal' ? knop('mee', e.via === 'kwal' ? 'Speel kwalificatie' : 'Speel toernooi', 'pri big') : `<p><b>Je bent nog niet ingeschreven.</b> Dit is je laatste kans.</p>${knop('mee', 'Alsnog meedoen', 'pri big')}`}${e.mag && e.soort !== 'pcf' ? `<p><button class="lnk" data-ca="sla"${dis()}>${e.in ? 'Afmelden en overslaan' : 'Overslaan'}</button></p>` : ''}${kalLink}${plTabel(t.pl)}</section>`;
  }
  function stand(s, titel, uitleg) {
    if (!s || !s.n) return '';
    const rij = x => `<tr class="${x.jij ? 'cij' : ''}"><td>${x.nr}</td><td class="tn">${esc(x.n)} ${land(x.l)}</td><td class="pt">${x.p}</td><td>${x.s > 0 ? '+' + x.s : x.s}</td></tr>`;
    return `<h3 class="cah3">${titel}</h3><p class="stat">${uitleg}</p><table class="tbl"><thead><tr><th>#</th><th class="tn">Speler</th><th>Punten</th><th>Legs +/−</th></tr></thead><tbody>${s.top.map(rij).join('')}${s.jij ? rij(s.jij) : ''}</tbody></table>`;
  }
  const mijnPlek = s => s ? (s.jij || s.top.find(x => x.jij) || null) : null;
  // Na elk seizoen: wie er gestopt is en wie er nieuw bij komt
  const jr = x => x.lt ? ' (' + x.lt + ')' : '';
  function vNieuws() {
    const w = D.c.nieuws; if (!w || !w.weg.length) return '';
    const rij = L => `<ul class="cakl">${L.map(x => `<li><span>${esc(x.n)}${jr(x)}</span>${land(x.l)}</li>`).join('')}</ul>`;
    return `<details class="cad"><summary>Nieuw in ${w.jaar}: ${w.weg.length} ${w.weg.length === 1 ? 'prof is' : 'profs zijn'} gestopt</summary><h3 class="cah3">Met pensioen</h3>${rij(w.weg)}<h3 class="cah3">Nieuw talent</h3><p class="stat">Zij beginnen op Q-School en worden de komende jaren beter.</p>${rij(w.talent)}</details>`;
  }
  // ---------- het beginscherm: tegels, zoals in een voetbalmanager ----------
  // Foto's van een paar bekende profs als aankleding: public/fotos/<naam>.jpg. Allemaal vrij te gebruiken (CC BY-SA 4.0) mét
  // naamsvermelding: die staat onderaan elk scherm (vFotos). Een foto erbij? Alleen met zo'n licentie, en altijd met de bron.
  const B25 = '2025-04-03_Premier_League_Darts_Berlin_2025_by_Sandro_Halank–', B26 = '2026-03-26_Premier_League_Darts_–_Night_8_–_Berlin_2026_by_Sandro_Halank–';
  const FOTO = { 'Luke Littler': B26 + '168', 'Michael van Gerwen': B26 + '136', 'Luke Humphries': B26 + '049', 'Gian van Veen': B26 + '102', 'Gerwyn Price': B25 + '167', 'Stephen Bunting': B25 + '056', 'Nathan Aspinall': B25 + '016', 'Josh Rock': B26 + '130', 'Rob Cross': B25 + '100', 'James Wade': '2022-06-13_Play-offs_(2022_Premier_League_Darts)_by_Sandro_Halank–073', 'Jonny Clayton': B26 + '028_(cropped)', 'Chris Dobey': B25 + '158', 'Max Hopp': B26 + '123' };
  const heeftFoto = n => Object.prototype.hasOwnProperty.call(FOTO, n);
  const fotoVan = n => '/fotos/' + n.toLowerCase().replace(/ /g, '-') + '.jpg';
  // Geen foto van deze speler? Dan een dartbord, nooit het gezicht van een ander
  const beeld = (n, bij) => heeftFoto(n) ? `<img class="czf" src="${fotoVan(n)}" alt="${esc(n)}" width="560" height="525">${bij ? `<small class="czn">${esc(n)}</small>` : ''}` : '<i class="czb" aria-hidden="true"></i>';
  const vFotos = () => `<details class="cad czfo"><summary>Over de foto's</summary><p class="stat">Foto's: Sandro Halank, Wikimedia Commons, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, bijgesneden en verkleind. De spelers en de fotograaf hebben niets met deze app te maken.</p><p class="stat">${Object.keys(FOTO).map(n => `<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(FOTO[n])}.jpg" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p></details>`;
  const czKop = (t, naar) => `<h3 class="czh">${naar ? `<button type="button" data-ctb="${naar}">${t}<i aria-hidden="true">›</i></button>` : t}</h3>`;
  const czTegel = (kl, t, naar, inh) => `<section class="czt ${kl}"${naar ? ` data-ctb="${naar}"` : ''}>${czKop(t, naar)}${inh}</section>`;
  const vorm = L => L.length ? `<span class="czv" role="img" aria-label="Laatste wedstrijden, nieuwste rechts: ${L.map(w => w.legs[0] > w.legs[1] ? 'winst' : 'verlies').join(', ')}">${L.map(w => w.legs[0] > w.legs[1] ? '<i class="w">W</i>' : '<i>V</i>').join('')}</span>` : '<small>Nog niets gespeeld</small>';
  function czMij(s, gespeeld) {
    const c = D.c, t = c.tour, p = mijnPlek(c.fase === 'first' ? c.stand1 : c.stand2), k = (l, v) => `<div><small>${l}</small><b>${v}</b></div>`;
    const plek = !t ? ['Q-School', p] : c.kaart ? ['Order of Merit', t.oom] : ['Challenge Tour', t.ct];
    return `<section class="czk"><span class="cza" aria-hidden="true">${esc(letters(c.speler.naam))}</span>
      <div class="czw"><h2>${esc(c.speler.naam)}</h2><small>${c.speler.bijnaam ? '"' + esc(c.speler.bijnaam) + '" · ' : ''}${esc(c.land)} · ${c.kaart ? 'Tour Card t/m ' + c.kaart.tot : 'geen Tour Card'}</small></div>
      <div class="czc">${k(plek[0], plek[1] ? plek[1].nr + 'e' : '–')}${k('Gemiddelde', s.gem ? DS.f1(s.gem) : '–')}<div><small>Vorm</small>${vorm(gespeeld.slice(-5))}</div></div></section>`;
  }
  // Wat er net gebeurd is: jouw laatste toernooi, de laatste winnaar, of wie de nummer 1 is
  function czNieuws(al) { // al: wie er al groot naast staat, die foto niet nog eens
    const pic = n => beeld(n === al ? '' : n);
    const c = D.c, l = c.tour && c.tour.laatst, een = nr1();
    if (l) return `<section class="czt czs" data-ctb="kal">${l.jij && l.jij.ronde === 'Winnaar' ? beeld('') : pic(l.wie)}<div>${czKop(esc(l.naam), 'kal')}${l.jij ? `<b class="czg">${uitTekst(l.jij)}</b><p>Prijzengeld: <b>${pond(l.jij.geld)}</b>${l.jij.ronde === 'Winnaar' ? '' : `<br>Winnaar: <b>${esc(l.wie)}</b>`}</p>${l.jij.los ? '<p><small>Dit telt niet voor de ranglijsten: wie geplaatst is, moet eerst een wedstrijd winnen.</small></p>' : ''}` : `<b class="czg">${esc(l.wie)} wint</b><p>Zonder jou gespeeld.</p>`}</div></section>`;
    return `<section class="czt czs" data-ctb="rank">${pic(een && !een.jij ? een.n : '')}<div>${czKop('Nummer 1 van de wereld', 'rank')}<b class="czg">${een ? esc(een.n) : '…'}</b><p>${een && een.g ? pond(een.g) + ' in twee jaar' : 'Bovenaan de Order of Merit'}</p></div></section>`;
  }
  function czStand() {
    const c = D.c, rij = (nr, x, v) => `<tr class="${x.jij ? 'cij' : ''}"><td>${nr}</td><td class="tn">${naam(x)}</td><td class="pt">${v}</td></tr>`, tabel = R => `<table class="czl"><tbody>${R}</tbody></table>`;
    if (!c.tour) {
      const s = c.fase === 'first' ? c.stand1 : c.stand2, V = s && s.n ? s.top.slice(0, 5) : [], me = mijnPlek(s);
      return czTegel('', c.fase === 'first' ? 'Puntenlijst' : 'Q-School lijst', 'toernooi', V.length ? tabel(V.concat(me && me.nr > 5 ? [me] : []).map(x => rij(x.nr, x, x.p + ' pt')).join('')) : '<p>De stand komt hier na de eerste dag.</p>');
    }
    const k = c.kaart ? 'oom' : 'ct';
    return czTegel('', c.kaart ? 'Order of Merit' : 'Challenge Tour', 'rank', metWereld(() => {
      const L = (WD.lijsten.find(x => x.k === k) || { L: [] }).L, me = L.findIndex(x => x.jij);
      return (L.length ? tabel(L.slice(0, 5).map((x, i) => rij(i + 1, x, pond(x.g))).join('') + (me > 4 ? rij(me + 1, L[me], pond(L[me].g)) : '')) : '<p>Nog niets gespeeld dit seizoen.</p>') + `<small>${c.kaart ? 'De top 64 houdt zijn Tour Card.' : 'De beste twee worden prof.'}</small>`;
    }));
  }
  const czKal = () => czTegel('', 'Kalender', 'kal', metWereld(() => {
    const L = WD.qs.concat(WD.kalender).filter(e => !e.klaar && (e.soort === 'qs' || WD.mag[e.soort])).slice(0, 4);
    return L.length ? `<ul class="cze">${L.map(e => `<li><time>${dag(e.van, { day: 'numeric' })}<small>${dag(e.van, { month: 'short' })}</small></time><span><b>${esc(e.naam)}</b><small>${e.nu && (e.soort === 'qs' || D.c.tour && D.c.tour.bezig) ? '<b class="cam">Nu bezig</b>' : e.in ? '<b class="cam">✓ Ingeschreven</b>' : esc(e.plaats || '')}</small></span></li>`).join('')}</ul>` : '<p>Geen toernooien meer dit seizoen.</p>';
  }));
  let fotoNr = Math.floor(Math.random() * 1000); // tussen de toernooien: telkens als je Centraal opent een andere topper
  const nr1 = () => WD && !WD.mis && WD.lijsten[0].L[0];
  function nuWie() {
    const c = D.c, w = c.open, l = c.tour && c.tour.laatst, een = !l && nr1();
    const N = Object.keys(FOTO).filter(n => n !== (l ? l.wie : een ? een.n : 'Luke Littler')); // wie al in de nieuwstegel staat niet nog eens
    return w ? w.tn : c.tour && c.tour.balans || c.fase === 'klaar' ? '' : N[fotoNr % N.length];
  }
  const czNu = (kl = '') => `<section class="czt czp ${kl}">${beeld(nuWie(), true)}${vNu()}</section>`;
  const czVak = (kl, inh) => inh ? `<section class="czt ${kl}">${inh}</section>` : '';
  function vDash() {
    const c = D.c, s = totaal(), G = c.wed.filter(w => w.st === 'klaar');
    const cel = (l, v) => `<div><small>${l}</small><b>${v}</b></div>`;
    return `<div class="cz">${czMij(s, G)}
      ${vKeus()}${czNu()}${czNieuws(nuWie())}${czStand()}${czKal()}
      ${czTegel('', 'Mijn darter', 'stats', `<div class="czc">${cel('Gewonnen', s.w + ' van ' + s.n)}${cel('Prijzengeld ' + c.jaar, pond(som(c.prijs.filter(x => x.j === c.jaar))))}${cel("180's", s.t180)}${cel('Hoogste uitgooi', s.hco || '–')}</div>`)}
      ${czTegel('czr', 'Laatste wedstrijden', 'wed', G.length ? `<ul class="czu">${G.slice(-3).reverse().map(x => { const won = x.legs[0] > x.legs[1]; return `<li>${vorm([x])}<span><b>${esc(x.tn)}</b><small>${faseVan(x)} · ${esc(x.ronde)}</small></span><strong aria-label="${won ? 'gewonnen' : 'verloren'}">${x.legs[0]} – ${x.legs[1]}</strong></li>`; }).join('')}</ul>` : '<p>Nog geen wedstrijden gespeeld.</p>')}
    </div>${vNieuws()}`;
  }

  // ---------- de dartwereld ----------
  const som = L => L.reduce((q, x) => q + x.geld, 0);
  const naam = x => x.jij ? `<b class="cam">${esc(x.n)}</b>` : esc(x.n);
  async function haalWereld() {
    const bij = D; wdBij = bij;
    try { const d = await api('/wereld'); if (D === bij) WD = d; } catch (e) { fout = e.message; if (D === bij) WD = { mis: 1 }; }
    DS.render();
  }
  function metWereld(f) {
    if (wdBij !== D) { WD = null; setTimeout(() => { if (D && wdBij !== D) haalWereld(); }, 0); }
    return !WD ? '<p class="empty">Laden…</p>' : WD.mis ? `<div class="row">${knop('haal', 'Opnieuw proberen')}</div>` : f();
  }
  const UITLEG = { oom: 'Prijzengeld van de laatste twee jaar. De top 64 houdt aan het eind van het jaar zijn Tour Card.', pro: 'Prijzengeld van de Players Championships en de European Tour van de laatste twaalf maanden. Bepaalt wie geplaatst is en wie rechtstreeks naar de European Tour mag.', pc: 'Prijzengeld van de Players Championships van dit seizoen. De top 64 speelt de Players Championship Finals.', et: 'Prijzengeld van de European Tour van dit seizoen.', ws: 'Punten van de World Series van dit seizoen. De top 24 speelt de World Series Finals. Dit telt niet voor de Order of Merit.', wdf: 'Punten van de WDF-toernooien van dit seizoen, voor spelers zonder Tour Card. De top 44 speelt het WDF World Championship, de top 16 is daar geplaatst.', ct: 'Voor spelers zonder Tour Card. De beste twee zonder kaart worden prof, de top 16 begint in de Final Stage van Q-School.', dt: 'Voor spelers van 16 tot en met 24 jaar. De beste twee zonder kaart worden prof, de top 16 begint in de Final Stage van Q-School.' };
  const KORTN = { oom: 'Order of Merit', pro: 'ProTour', pc: 'Players Ch.', et: 'European', ct: 'Challenge', dt: 'Development', ws: 'World Series', wdf: 'WDF' };
  const GRENS = { oom: 64, pc: 64, ct: 2, dt: 2, ws: 24, wdf: 16 }; // hier komt de roze streep onder
  const vRank = () => '<h2>Ranglijsten</h2>' + metWereld(() => {
    const chips = `<div class="prq carlk">${WD.lijsten.map(x => [x.k, KORTN[x.k]]).concat(WD.pl ? [['pl', 'Premier League']] : []).map(([k, n]) => `<button type="button" data-ca="lijst" data-k="${k}" aria-pressed="${k === lijst}" class="${k === lijst ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (lijst === 'pl' && WD.pl) return `${chips}<div class="cz"><section class="czt czvol">${plTabel(WD.pl.L, `Premier League ${D.c.jaar} · ${WD.pl.n} ${WD.pl.n === 1 ? 'avond' : 'avonden'} gespeeld`)}<small>De top 4 van de Order of Merit en vier wildcards. Een wildcard gaat eerst naar wie het afgelopen jaar een major won, daarna naar de volgende op de ranglijst. Elke avond: 5 punten voor de winnaar, 3 voor de finalist, 2 voor de halve finale. De top 4 speelt de Finals. Het prijzengeld telt niet voor de Order of Merit.</small></section></div>`;
    const Q = WD.lijsten.find(x => x.k === lijst) || WD.lijsten[0], me = Q.L.findIndex(x => x.jij), geldP = v => Q.pt ? v + (v === 1 ? ' punt' : ' punten') : pond(v);
    const rij = (x, i) => `<tr class="${x.jij ? 'cij' : ''}${i + 1 === GRENS[Q.k] ? ' cagrens' : ''}"><td>${i + 1}</td><td class="tn">${naam(x)} ${land(x.l)}</td><td class="pt">${Q.pt ? x.g : pond(x.g)}</td></tr>`;
    const top = Q.L[0], start = !top || !top.g;
    return `${chips}
     <div class="cz"><div class="czkol">
      ${top ? `<section class="czt czs">${beeld(top.jij ? '' : top.n)}<div><h3 class="czh">Nummer 1 · ${esc(Q.naam)}</h3><b class="czg">${esc(top.n)}</b><p>${start ? 'Er is nog niets gespeeld' : geldP(top.g)}</p></div></section>` : ''}
      ${czVak('', `<h3 class="czh">Jouw plek</h3>${me >= 0 ? `<b class="czg cam czplek">${me + 1}e</b><p>${geldP(Q.L[me].g)}${GRENS[Q.k] === 64 && me > 63 && Q.L[63].g > Q.L[me].g ? `<br>Tekort voor de top 64: ${pond(Q.L[63].g - Q.L[me].g)}` : ''}</p>` : Q.pt ? '<p>Je hebt hier dit seizoen nog geen punten.</p>' : Q.k === 'ct' || Q.k === 'dt' ? '<p>Je hebt hier dit seizoen nog geen prijzengeld verdiend.</p>' : '<p>Zonder Tour Card sta je niet op deze lijst.</p>'}<small>${UITLEG[Q.k]}</small>`)}</div>
     <section class="czt czbr"><table class="czl czgr"><thead><tr><th>#</th><th class="tn">Speler</th><th class="pt">${Q.pt ? 'Punten' : 'Prijzengeld'}</th></tr></thead><tbody>${Q.L.length ? Q.L.map(rij).join('') : '<tr><td colspan="3">Nog niets gespeeld dit seizoen.</td></tr>'}</tbody></table></section></div>`;
  });
  // Rondje voor de naam: een foto als we die hebben, anders de voorletters
  const letters = n => n.trim().split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const kop2 = x => !x.jij && heeftFoto(x.n) ? `<img class="czo" src="${fotoVan(x.n)}" alt="" width="44" height="44" loading="lazy">` : `<i class="czo" aria-hidden="true">${esc(letters(x.n))}</i>`;
  function dbHtml() {
    const z = zoek.trim().toLowerCase(), L = WD.spelers.filter(x => !z || x.n.toLowerCase().includes(z) || String((D.landen || {})[x.l] || '').toLowerCase().includes(z));
    return `<p class="stat">${L.length} ${L.length === 1 ? 'speler' : 'spelers'}</p><ul class="cakl czsp">${L.slice(0, meer).map(x => `<li>${kop2(x)}<span>${x.nr}. ${naam(x)}<br><small>${esc((D.landen || {})[x.l] || x.l)}${x.lt ? ' · ' + x.lt + ' jaar' : ''} · kaart t/m ${x.tot}${x.e ? '' : ' · verzonnen'}</small></span><span class="cadr">${pond(x.g)}<br><small>${x.gem ? 'gooit rond ' + DS.f1(x.gem) : 'jij'}${x.t ? ' · ' + x.t + (x.t === 1 ? ' titel' : ' titels') : ''}</small></span></li>`).join('')}</ul>${L.length > meer ? `<div class="row">${knop('meer', 'Toon alles')}</div>` : ''}`;
  }
  const vDb = () => '<h2>Spelers</h2>' + metWereld(() => `<div class="cz czdrie">${WD.spelers.slice(0, 3).map(x => `<section class="czt czs">${beeld(x.jij ? '' : x.n)}<div><h3 class="czh">Nummer ${x.nr}</h3><b class="czg">${esc(x.n)}</b><p>${x.g ? pond(x.g) : esc((D.landen || {})[x.l] || x.l)}</p></div></section>`).join('')}</div>
    <div class="cz"><section class="czt czvol"><label class="cazk">Zoek op naam of land<input type="search" id="cazoek" autocomplete="off" value="${esc(zoek)}"></label><div id="cadb">${dbHtml()}</div><small>Alle spelers met een Tour Card. Hun gemiddelde past bij jouw niveau; hun sterkte is onze eigen inschatting. Prijzengeld en titels zijn van de laatste twee jaar.</small></section></div>${WD.gestopt.length ? `<details class="cad"><summary>Met pensioen (${WD.gestopt.length})</summary><ul class="cakl">${WD.gestopt.map(x => `<li><span>${esc(x.n)} ${land(x.l)}</span><small>${x.j}${x.lt ? ' · ' + x.lt + ' jaar' : ''}</small></li>`).join('')}</ul></details>` : ''}`);
  // ---------- de kalender: een maand per scherm, tik op een dag of blader ----------
  // Standaard alleen de tours waar jij aan mee mag doen; met de knoppen zie je de rest
  const KF = { jij: 0, pro: ['pc', 'et', 'pcf'].concat(MAJ, UIT), ct: ['ct'], dt: ['dt'], wdf: WDF }, MV = { pc: 'Players Championships', et: 'European Tours', ct: 'Challenge Tours', dt: 'Development Tours', wdf: 'WDF-toernooien' };
  const MAJK = { wm: 'WM', uk: 'UK', wmp: 'WMP', wgp: 'WGP', ek: 'EK', gs: 'GS', wk: 'WK', plf: 'PL F', ws: 'WS', wsf: 'WS F', wdp: 'WDF', wdg: 'WDF', wds: 'WDF', lk: 'WDF' };
  const kalNu = () => kalF || 'jij', kalOk = e => e.soort === 'qs' || (kalNu() === 'jij' ? WD.mag[e.soort] : KF[kalNu()].includes(e.soort));
  const kalAlles = () => WD.qs.concat(WD.kalender).filter(kalOk), kalMaand = () => kalM || (loopt || WD.vandaag).slice(0, 7);
  const code = e => e.soort === 'qs' ? 'Q' : e.soort === 'et' ? 'Euro' : e.soort === 'pcf' ? 'Finals' : MAJK[e.soort] || e.soort.toUpperCase() + ' ' + e.naam.replace(/\D/g, '');
  const kan = e => !!D.c.tour && !D.c.tour.balans && !e.klaar && !(e.nu && D.c.tour.bezig) && e.soort !== 'qs' && e.soort !== 'pcf' && !VANZELF.includes(e.soort) && WD.mag[e.soort];
  const kleur = e => e.klaar ? (e.jij ? 'kj' : 'kk') : e.in || e.soort === 'qs' && D.c.meedoen !== false || e.soort === 'pcf' && WD.mag.pcf || VANZELF.includes(e.soort) && WD.mee[e.soort] ? 'ki' : kan(e) ? 'km' : 'kk';
  function rooster() {
    const m = kalMaand(), eerste = m + '-01', van = plusDag(eerste, -((new Date(eerste + 'T00:00:00Z').getUTCDay() + 6) % 7)), nu = loopt || WD.vandaag, L = kalAlles(); let uit = '';
    for (let d = van, i = 0; i % 7 || i === 0 || d.slice(0, 7) === m; d = plusDag(d, 1), i++) {
      if (d.slice(0, 7) !== m) { uit += '<i></i>'; continue; }
      const E = L.filter(e => e.van <= d && d <= e.tot);
      uit += `<button type="button" data-ca="kd" data-d="${d}"${E.length ? '' : ' disabled'} class="${d === nu ? 'nu' : d < nu ? 'oud' : ''}${d === kalD ? ' on' : ''}" aria-pressed="${d === kalD}" aria-label="${esc(dagLang(d) + (d === nu ? ', vandaag' : '') + (E.length ? ': ' + E.map(e => e.naam + (e.in ? ' (ingeschreven)' : '')).join(', ') : ''))}"><b>${+d.slice(8)}</b>${E.slice(0, 2).map(e => `<em class="${kleur(e)}">${code(e)}</em>`).join('')}${E.length > 2 ? `<small>+${E.length - 2}</small>` : ''}</button>`;
    }
    return ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map(x => `<span>${x}</span>`).join('') + uit;
  }
  function kalItem(e) {
    const uitslag = e.klaar && e.top, st = e.soort === 'qs' ? (e.klaar ? 'Gespeeld' : e.nu ? '<b class="cam">Nu bezig</b>' : '') : e.klaar ? `Gewonnen door ${naam(e.top[0][0])}${e.jij ? ' · jij: ' + (e.jij.ronde === 'Winnaar' ? 'winnaar' : e.jij.ronde.toLowerCase()) : ''}` : e.soort === 'pcf' ? 'Alleen voor de top 64 van de Players Championships' : VANZELF.includes(e.soort) ? `${MAJ.includes(e.soort) ? 'Major · ' : ''}${VELD[e.soort]}${WD.mee[e.soort] ? '<br><b class="cam">Zoals het nu staat doe je mee</b>' : WD.mag[e.soort] || UIT.includes(e.soort) && D.c.kaart ? '<br>Zoals het nu staat ben je niet geplaatst' : ''}` : e.in ? '<b class="cam">✓ Ingeschreven</b>' : '';
    const k = `<span><b>${esc(e.naam)}</b><small>${wanneer(e)}${e.plaats ? ' · ' + esc(e.plaats) : ''}${e.geld ? ' · winnaar ' + pond(e.geld) : ''}${WDF.includes(e.soort) && e.soort !== 'lk' ? ' · WDF ' + ({ wdp: 'platina', wdg: 'goud', wds: 'zilver' })[e.soort] : ''}</small>${st ? `<small>${st}</small>` : ''}</span>`;
    return uitslag ? `<details class="cakt"><summary>${k}</summary><ul class="cakl">${[['Winnaar', 0], ['Finalist', 1], ['Halve finale', 2], ['Kwartfinale', 3]].filter(([, n]) => e.top[n]).map(([t, n]) => `<li><small>${t}</small><span class="cadr">${e.top[n].map(naam).join(', ')}</span></li>`).join('')}</ul></details>`
      : `<div class="cakt${e.nu && e.soort === 'qs' ? ' nu' : ''}${kan(e) ? ' kin' : ''}">${k}${kan(e) ? knop('in', e.in ? 'Afmelden' : 'Inschrijven', e.in ? '' : 'pri', ` data-i="${e.i}" data-aan="${e.in ? '' : 1}" aria-label="${e.in ? 'Afmelden voor' : 'Inschrijven voor'} ${esc(e.naam)}"`) : ''}</div>`;
  }
  const vKal = () => `<h2>Kalender ${D.c.jaar}</h2>${D.c.tour && !D.c.tour.balans ? D.c.open ? `<p><b>${esc(D.c.open.toernooi)}</b> is bezig. <button class="lnk" data-ctb="toernooi">Naar je wedstrijd</button></p>` : `<div class="cz">${czNu('czvol czlaag')}</div>` : ''}` + metWereld(() => {
    const m = kalMaand(), L = kalAlles(), M = L.filter(e => kalD ? e.van <= kalD && kalD <= e.tot : e.van.slice(0, 7) === m || e.tot.slice(0, 7) === m), j = +m.slice(5);
    const soorten = ['pc', 'et', 'ct', 'dt', 'wdf'].map(k => [k, WD.kalender.filter(e => (e.soort === k || k === 'wdf' && WDF.includes(e.soort)) && kan(e))]).filter(([, X]) => X.length);
    return (WD.kalender.length ? `<div class="prq carlk">${[['jij', 'Voor jou'], ['pro', 'Pro Tour'], ['ct', 'Challenge'], ['dt', 'Development'], ['wdf', 'WDF']].map(([k, n]) => `<button type="button" data-ca="kalf" data-k="${k}" aria-pressed="${k === kalNu()}" class="${k === kalNu() ? 'on' : ''}">${n}</button>`).join('')}</div>` : '<p>Zodra je na Q-School kiest hoe lang je seizoenen zijn, komen hier alle toernooien te staan.</p>') + `
     <div class="cz"><section class="czt czbr"><div class="cakm"><button type="button" class="btn" data-ca="km" data-n="-1" aria-label="Vorige maand"${j === 1 ? ' disabled' : ''}>‹</button><h3 id="camnd" aria-live="polite">${hoofd(dag(m + '-01', { month: 'long', year: 'numeric' }))}</h3><button type="button" class="btn" data-ca="km" data-n="1" aria-label="Volgende maand"${j === 12 ? ' disabled' : ''}>›</button></div>
     <div class="cakr" id="cagrid">${rooster()}</div>
     <p class="cakuit"><span><em class="ki">1</em> je doet mee</span><span><em class="km">1</em> inschrijven kan</span><span><em class="kj">1</em> gespeeld</span><span><em class="kk">1</em> zonder jou</span></p></section><div class="czkol">
     ${soorten.length ? `<section class="czt"><h3 class="czh">In één keer inschrijven</h3><div class="cakal">${soorten.map(([k, X]) => { const al = X.every(e => e.in); return knop('in', (al ? 'Afmelden voor alle ' : 'Alle ') + X.length + ' ' + MV[k], '', ` data-soort="${k}" data-aan="${al ? '' : 1}"`); }).join('')}<small class="stat">Je kunt je daarna per toernooi weer afmelden.</small></div></section>` : ''}
     <section class="czt"><h3 class="czh">${kalD ? dagLang(kalD) : 'Deze maand'}</h3>${kalD ? '<p><button class="lnk" data-ca="kd" data-d="">Toon de hele maand</button></p>' : ''}${M.length ? M.map(kalItem).join('') : '<p>Geen toernooien.</p>'}
     <small>Tik op een gespeeld toernooi voor de uitslag. De data volgen het schema van 2026; een paar najaarsdata zijn geschat.</small></section></div></div>`;
  });
  // De dagen zichtbaar laten doorlopen tot de nieuwe datum
  async function loopDagen(van, tot) {
    const n = dagen(van, tot); if (n < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ms = Math.max(30, Math.min(140, 1400 / n)), e = D.c.tour.volgende; kalM = ''; kalD = '';
    for (let i = 1; i <= n; i++) {
      loopt = plusDag(van, i); const el = id => document.getElementById(id);
      if (el('cadag')) el('cadag').textContent = dagLang(loopt);
      if (el('canog') && e) el('canog').textContent = nog(dagen(loopt, e.van));
      if (el('cagrid') && WD && !WD.mis) { el('cagrid').innerHTML = rooster(); el('camnd').textContent = hoofd(dag(loopt.slice(0, 7) + '-01', { month: 'long', year: 'numeric' })); }
      await new Promise(r => setTimeout(r, ms));
    }
  }
  function vGeld() {
    const P = D.c.prijs, J = [...new Set(P.map(x => x.j))].reverse(), best = P.reduce((q, x) => Math.max(q, x.geld), 0);
    return `<div class="cats">${tegel('Hele carrière', pond(som(P)))}${tegel('Dit jaar', pond(som(P.filter(x => x.j === D.c.jaar))))}${tegel('Hoogste prijs', pond(best))}${tegel('Toernooien', P.length)}</div><div class="cz">` + (P.length ? J.map(j => { const L = P.filter(x => x.j === j && (x.geld || !x.naam.startsWith('Premier League avond'))).reverse(); return czVak('czhalf', `<h3 class="czh">${j} · ${pond(som(L))}</h3><ul class="cakl">${L.map(x => `<li><span>${esc(x.naam)}<br><small>${esc(x.ronde)}${x.los ? ' · telt niet voor de ranglijst' : ''}</small></span><b>${pond(x.geld)}</b></li>`).join('')}</ul>`); }).join('') : czVak('czvol', '<p>Nog geen prijzengeld. Dat verdien je op de Pro Tour.</p>')) + '</div>';
  }

  // ---------- de andere tabbladen ----------
  function wedLijst(L, titel) {
    if (!L.length) return `<h3 class="cah3">${titel}</h3><p class="empty">Nog geen wedstrijden gespeeld.</p>`;
    return `<h3 class="cah3">${titel}</h3><ul class="cawl">${L.map(w => { const won = w.legs[0] > w.legs[1], g = w.s && w.s[0] ? DS.f1(gem(w.s[0])) + ' tegen ' + DS.f1(gem(w.s[1])) + ' gemiddeld · ' : '';
      return `<li class="${won ? 'w' : 'v'}"><i>${won ? 'W' : 'V'}</i><span><b>${esc(w.tn)}</b><small>${w.jaar} · ${faseVan(w)} · ${esc(w.ronde)}</small><small>${g}${BRON[w.bron] || ''}</small></span><strong>${w.legs[0]} – ${w.legs[1]}${w.sets ? '<small> sets</small>' : ''}</strong>${tab === 'wed' && D.c.laatste === w.id ? knop('hand', 'Verbeteren', '', ` data-id="${esc(w.id)}"`) : ''}${tab === 'wed' && hand === w.id ? handHtml(w, true) : ''}</li>`; }).join('')}</ul>`;
  }
  function vWed() { return (D.c.open ? `<div class="cz">${czNu('czvol czlaag')}</div>` : '') + wedLijst(D.c.wed.filter(w => w.st === 'klaar').reverse(), 'Gespeeld') + '<p class="stat">Alleen de uitslag van je laatste wedstrijd kun je nog verbeteren.</p>'; }
  // Het schema: elke kolom is een ronde. Je kiest vanaf welke ronde je kijkt; standaard is dat de ronde waarin jij speelt.
  const KORTR = r => r.startsWith('Laatste ') ? r.slice(8) : r.startsWith('Kwalificatie, ronde ') ? 'Kwal. ' + r.slice(20) : ({ 'Kwalificatie, laatste ronde': 'Kwal. 4', Kwartfinale: 'KF', 'Halve finale': 'HF', Finale: 'Finale' })[r] || r.replace('Groepsfase, wedstrijd', 'Groep').replace('Voorronde', 'Voor');
  function vSchema() {
    return metWereld(() => {
      const S = WD.schema; if (!S) return '';
      const mij = p => (p[0] && p[0][2]) || (p[1] && p[1][2]);
      let std = null; S.delen.forEach((d, i) => d.ron.forEach((R, j) => { if (R.p.some(mij)) std = [i, j]; }));
      if (!std) { const i = S.delen.length - 1; std = [i, Math.max(0, S.delen[i].ron.length - 4)]; }
      const [di, ri] = brk && S.delen[brk[0]] && S.delen[brk[0]].ron[brk[1]] ? brk : std, d = S.delen[di];
      const win = p => !p[1] ? p[0] : !p[0] ? p[1] : p.length < 4 ? null : p[2] > p[3] ? p[0] : p[1];
      const rij = (x, sc, w, vrij) => `<span class="${w ? 'bw' : ''}${x && x[2] ? ' bj' : ''}"><em>${x ? esc(x[0]) : vrij ? 'vrije ronde' : '…'}</em><b>${sc === undefined ? '' : sc}</b></span>`;
      const doos = p => { const a = p.length > 3; return `<li${p[0] && p[0][2] || p[1] && p[1][2] ? ' class="mij"' : ''}><div>${rij(p[0], p[2], a && p[2] > p[3], !p[0] && p[1] && !p.nog)}${rij(p[1], p[3], a && p[3] > p[2], !p[1] && p[0] && !p.nog)}</div></li>`; };
      const K = d.ron.slice(ri).map(R => ({ r: R.r, p: R.p }));
      let vorig = d.ron[d.ron.length - 1].p; for (const r of d.later) { const W = vorig.map(win), p = []; for (let i = 0; i < W.length; i += 2) p.push(Object.assign([W[i], W[i + 1]], { nog: 1 })); K.push({ r, p }); vorig = p.map(() => [null, null]); }
      setTimeout(() => { const el = document.getElementById('cabrk'); if (!el) return; const m = el.querySelector('.mij'); if (brkNaar && m) brkPos = [0, Math.max(0, m.offsetTop - el.clientHeight / 2 + 40)]; brkNaar = false; el.scrollLeft = brkPos[0]; el.scrollTop = brkPos[1]; }, 0);
      return `<h3 class="cah3">Schema</h3><p class="stat">${esc(S.naam)}${S.sub ? ' · ' + esc(S.sub) : ''}. Kies vanaf welke ronde je kijkt en schuif opzij voor de rest.</p>
       <div class="prq carlk">${S.delen.map((x, i) => x.ron.map((R, j) => `<button type="button" data-ca="brk" data-d="${i}" data-r="${j}" aria-label="${esc(R.r)}" aria-pressed="${i === di && j === ri}" class="${i === di && j === ri ? 'on' : ''}">${esc(KORTR(R.r))}</button>`).join('')).join('')}</div>
       <div class="cabrk" id="cabrk" tabindex="0" role="region" aria-label="Toernooischema"><div class="cabk">${K.map(x => `<section><h4>${esc(x.r)}</h4><ol>${x.p.map(doos).join('')}</ol></section>`).join('')}</div></div>`;
    });
  }
  const VELD = { pc: '128 spelers, 32 geplaatst op de ProTour Order of Merit, de rest geloot', pcf: 'de top 64 van dit seizoen, geplaatst op volgorde', et: '48 spelers: top 16 van de Order of Merit, 16 via de ProTour, 10 via kwalificatie en 6 uit de regio', ct: '128 spelers zonder Tour Card, geloot', dt: 'spelers van 16 tot en met 24 jaar buiten de top 64, geloot',
    wm: 'top 24 van de Order of Merit, 8 via de voorronde (nummer 25 tot en met 88)', uk: 'alle profs en 32 spelers zonder Tour Card; de besten stromen later in en elke ronde wordt opnieuw geloot', wmp: 'top 16 van de Order of Merit en 16 via de ProTour', wgp: 'top 16 van de Order of Merit en 16 via de ProTour', ek: 'de top 32 van de European Tour van dit seizoen', gs: '48 spelers in groepen van drie: 38 op uitslagen van het afgelopen jaar en 10 via kwalificatie',
    wk: '128 spelers: 40 via de Order of Merit, 40 via de ProTour, 4 via kwalificatie en de rest uit andere landen, met de beste twee van de Challenge en de Development Tour', pl: 'acht spelers op uitnodiging, elke avond een klein toernooi met punten', plf: 'de top 4 van de Premier League', ws: 'de top 8 van de Order of Merit tegen acht spelers uit de regio', wsf: '32 spelers: 24 via de punten van de World Series, 4 via de Order of Merit en 4 via kwalificatie',
    wdp: '64 spelers zonder Tour Card, geloot', wdg: '64 spelers zonder Tour Card, geloot', wds: '64 spelers zonder Tour Card, geloot', lk: '48 spelers: 44 via de WDF-ranglijst en 4 via kwalificatie' };
  function vToernooi() {
    const t = D.c.tour, e = t && t.volgende; if (!t) return vSchool();
    const M = D.c.wed.filter(w => w.fase === 'tour' && w.jaar === D.c.jaar && w.ev === t.nr && w.st === 'klaar').reverse();
    const prijzen = e ? `<section class="czt"><h3 class="czh">Prijzengeld</h3><table class="czl czgr czprijs"><thead><tr><th class="tn">Ronde</th><th>${e.sets ? 'Sets' : 'Best of'}</th><th class="pt">Verliezer</th></tr></thead><tbody>${e.ronden.map(r => `<tr><td class="tn">${r.r}</td><td>${r.bo}</td><td class="pt">${pond(r.geld)}</td></tr>`).join('')}<tr class="cij"><td class="tn"><b>Winnaar</b></td><td></td><td class="pt">${pond(e.geld)}</td></tr></tbody></table>${e.sets ? `<small>Best of zoveel sets. Een set is best of ${e.sets} legs.${e.bs ? ' ' + BESLIS : ''}</small>` : e.tm ? '<small>Je moet met twee legs verschil winnen. Na drie extra legs beslist één leg.</small>' : e.soort === 'pl' ? '<small>De winnaar krijgt ook 5 punten, de finalist 3 en de verliezers van de halve finale 2.</small>' : e.wdf && e.soort !== 'lk' ? '<small>Het prijzengeld per ronde is onze eigen inschatting.</small>' : ''}</section>` : '';
    return `${e ? `<h2>${esc(e.naam)}</h2><p class="stat">${wanneer(e)}${e.plaats ? ' · ' + esc(e.plaats) : ''} · ${VELD[e.soort]}</p>` : '<h2>Seizoen afgelopen</h2><p>De uitslagen staan bij Kalender.</p>'}<div class="cz">${czNu(e ? '' : 'czvol')}${prijzen}</div>${vSchema()}${M.length ? wedLijst(M, 'Jouw weg') : ''}<details class="cad"><summary>Q-School ${D.c.jaar}</summary>${vSchool()}</details>`;
  }
  function vSchool() {
    const c = D.c, namen = d => d.wie.map(x => x.jij ? `<b class="cam">${esc(x.n)}</b>` : esc(x.n)).join(', ');
    return `<h2>${esc(c.school.naam)} ${c.jaar}</h2><p class="stat">${esc(c.school.plaats)} ${c.tour ? '' : ' · ' + esc(c.faseNaam)}${c.dagen ? ' dag ' + c.dag + ' van ' + c.dagen : ''}</p>
     ${c.tour ? '' : `<div class="cz">${czNu('czvol czlaag')}</div>` + vSchema()}
     <details class="cad"${c.dagLijst.length || c.stand1 && c.stand1.n ? '' : ' open'}><summary>Zo werkt Q-School</summary><ul><li><b>First Stage:</b> 3 dagen. Bij de laatste 16 van een dag ben je door. De overige plekken in het veld van 128 gaan naar de hoogste op de puntenlijst.</li><li><b>Final Stage:</b> 4 dagen. De laatste twee van elke dag krijgen een Tour Card. Na dag 4 gaan er nog ${c.school.viaLijst} kaarten naar de hoogste op de Order of Merit.</li><li>Elke gewonnen wedstrijd is 1 punt, behalve in de voorronde. Bij gelijke punten telt het saldo in legs.</li></ul></details>
     <div class="cz">${czVak('czhalf', c.kaarten.length ? `<h3 class="cah3">Tour Cards</h3><ul class="cakl">${c.kaarten.map(k => `<li><span>${k.jij ? `<b class="cam">${esc(k.n)}</b>` : esc(k.n)}</span><small>${esc(k.hoe)}</small></li>`).join('')}</ul>` : '')}
     ${czVak('czhalf', stand(c.stand2, 'Q-School Order of Merit', 'Final Stage'))}
     ${czVak('czhalf', stand(c.stand1, 'Puntenlijst First Stage', 'Voor de overige plekken in de Final Stage'))}
     ${c.dagLijst.filter(d => d.fase === 'First Stage').map(d => czVak('czhalf', `<h3 class="cah3">Door na dag ${d.dag}</h3><p>${namen(d)}</p>`)).join('')}</div>`;
  }
  function totaal() {
    const L = D.c.wed.filter(w => w.st === 'klaar'), S = L.map(w => w.s && w.s[0]).filter(Boolean), som = k => S.reduce((q, s) => q + (s[k] || 0), 0), max = k => S.reduce((q, s) => Math.max(q, s[k] || 0), 0);
    const legs = (w, i) => !w.sets ? w.legs[i] : w.s && w.s[i] ? w.s[i].wLegs : 0; // bij sets is de uitslag in sets, de legs staan in de statistieken
    const be = S.map(s => s.best).filter(Boolean), dA = som('dAtt'), f9 = som('f9d');
    return { n: L.length, w: L.filter(w => w.legs[0] > w.legs[1]).length, lv: L.reduce((q, w) => q + legs(w, 0), 0), lt: L.reduce((q, w) => q + legs(w, 1), 0), gem: som('darts') ? som('sum') / som('darts') * 3 : 0,
      f9: f9 ? som('f9s') / f9 * 3 : 0, t180: som('t180'), t140: som('t140'), t100: som('t100'), hco: max('hco'), hi: max('hi'), best: be.length ? Math.min(...be) : 0, uit: dA ? Math.round(som('dHit') / dA * 100) + '%' : '–', top: Math.max(0, ...S.map(gem)), met: S.length };
  }
  // ---------- training: het checkout-spel en je niveau opnieuw meten ----------
  const trainL = s => (D.training ? D.training.lijst : []).filter(x => x.s === s);
  function vKeus() {
    const T = D.training, k = T && T.keus; if (!k) return '';
    const n = D.c.niveau, v = Math.round((k.gem - n.b) * 10) / 10;
    return `<section class="czt czvol czkeus" id="cakeus"><h3 class="czh">Je nieuwe meting</h3><div class="czc"><div><small>Nu</small><b>${DS.f1(n.b)}</b></div><div><small>Gemeten</small><b class="cam">${DS.f1(k.gem)}</b></div></div>
      <p>${v > 0 ? 'Je gooide beter. Neem je dit over, dan worden je tegenstanders sterker.' : v < 0 ? 'Je gooide minder. Neem je dit over, dan worden je tegenstanders makkelijker.' : 'Precies gelijk gebleven.'}${n.hoe === 'realistisch' ? ' Je stapt dan over van Realistisch naar tegenstanders rond jouw niveau.' : ''}</p>
      ${T.mag ? '' : '<p><b>Speel eerst je toernooi af.</b> Daarna kun je het nieuwe niveau overnemen.</p>'}
      <div class="row"><button class="btn pri" type="button" data-ca="niveau" data-over="1"${T.mag ? dis() : ' disabled'}>Overnemen</button>${knop('niveau', 'Oude niveau houden')}</div></section>`;
  }
  function vTraining() {
    const T = D.training || { lijst: [], mag: false }, n = D.c.niveau;
    const co = (px, t, uitleg) => { const L = trainL('co' + px), best = L.reduce((q, x) => Math.max(q, x.v), 0), vijf = L.slice(-5).map(x => x.v);
      return `<section class="czt czoef"><i class="czb" aria-hidden="true"></i><h3 class="czh">Checkout ${t}</h3><p>${uitleg}</p>
        <div class="czc"><div><small>Jouw beste</small><b>${L.length ? best + ' van 20' : '–'}</b></div><div><small>${vijf.length > 1 ? 'Laatste ' + vijf.length : 'Laatste'}</small><b>${vijf.length ? vijf.join(' · ') : '–'}</b></div></div>
        <a class="btn pri" href="/spel?training=${save}&amp;px=${px}">Start training</a></section>`; };
    const M = trainL('niveau').slice(-5).reverse(), alles = T.lijst.slice(-8).reverse(), NAAM = { co3: 'Checkout 41–60', co6: 'Checkout 61–141', niveau: 'Niveau gemeten' };
    return `<h2>Training</h2><div class="cz">${vKeus()}${co(3, '41–60', '20 getallen uitgooien, 3 pijlen per getal.')}${co(6, '61–141', '20 getallen uitgooien, 6 pijlen per getal.')}
      <section class="czt czoef"><h3 class="czh">Meet je niveau</h3><p>Gooi 4 keer 501 uit. Daarna kies je zelf of je tegenstanders meeveranderen.</p>
        <div class="czc"><div><small>Je niveau nu</small><b>${DS.f1(n.b)}</b></div><div><small>Laatst gemeten</small><b>${M.length ? DS.f1(M[0].v) : '–'}</b></div></div>
        ${T.mag ? knop('meet', 'Meting starten', 'pri') : '<p><small>Dit kan pas als je toernooi klaar is, zodat je tegenstander niet halverwege verandert.</small></p>'}</section>
      <section class="czt czvol"><h3 class="czh">Laatste trainingen</h3>${alles.length ? `<ul class="cakl">${alles.map(x => `<li><span>${NAAM[x.s] || ''}<br><small>${datum(x.at)}</small></span><b>${x.s === 'niveau' ? DS.f1(x.v) + ' gemiddeld' : x.v + ' van 20'}</b></li>`).join('')}</ul>` : '<p>Nog niet getraind.</p>'}<small>Je checkout-scores tellen ook mee voor het gewone leaderboard. Trainen verandert niets aan je carrière; alleen een nieuwe meting kan dat, als jij dat kiest.</small></section></div>`;
  }
  function vStats() {
    const s = totaal(), groep = (n, L) => czVak('czhalf', `<h3 class="czh">${n}</h3><div class="czc">${L.map(([l, v]) => `<div><small>${l}</small><b>${v}</b></div>`).join('')}</div>`);
    return `<div class="cz">${groep('Wedstrijden', [['Gespeeld', s.n], ['Gewonnen', s.w], ['Legs', s.lv + ' – ' + s.lt]])}${groep('Gemiddelde', [['Alles', DS.f1(s.gem)], ['Eerste 9', DS.f1(s.f9)], ['Beste wedstrijd', DS.f1(s.top)]])}${groep('Hoge scores', [["180's", s.t180], ['140+', s.t140], ['100+', s.t100]])}${groep('Uitgooien', [['Hoogste', s.hco || '–'], ['Raak', s.uit], ['Beste leg', s.best ? s.best + ' pijlen' : '–']])}</div><p class="stat">Je hele carrière. Uitslagen die met de hand zijn ingevoerd tellen mee voor winst en verlies, niet voor de gemiddeldes.</p>`;
  }
  function vSpeler() {
    const c = D.c, p = c.speler, r = (l, v) => `<tr><th>${l}</th><td>${v}</td></tr>`;
    return `<div class="cz"><section class="czt czhalf"><h3 class="czh">Gegevens</h3><table class="czl czgeg"><tbody>${r('Land', esc(c.land))}${r('Leeftijd', p.leeftijd)}${r('Gooihand', p.hand === 'links' ? 'Links' : 'Rechts')}${r('Status', c.kaart ? 'Tour Card tot en met ' + c.kaart.tot : 'Geen Tour Card')}${r('Niveau', DS.f1(c.niveau.b) + ' (' + ({ meting: 'gemeten', zelf: 'zelf gekozen', realistisch: 'realistisch' }[c.niveau.hoe] || '') + ')')}${r('Wedstrijden', LEN[c.lengte])}${c.seizoen ? r('Seizoen', c.seizoen === 'kort' ? 'Kort' : 'Volledig') : ''}</tbody></table></section>
     <section class="czt czhalf"><h3 class="czh">Eerdere jaren</h3>${c.hist.length ? `<ul class="cakl">${c.hist.map(h => `<li><span>${h.jaar} · ${esc(h.wat)}</span><small>${esc(h.uit)}</small></li>`).join('')}</ul>` : '<p>Dit is je eerste jaar.</p>'}
     <h3 class="czh czond">Opnieuw beginnen</h3>${stop ? `<div class="conf"><p style="margin:0 0 10px"><b>De carrière in save ${save} wordt gewist.</b> Dit kun je niet terugdraaien.</p><div class="row">${knop('stopja', 'Ja, wissen')}${knop('stopnee', 'Annuleren')}</div></div>` : `<div class="row">${knop('stop', 'Carrière wissen')}</div>`}</section></div>`;
  }

  // Keuzescherm: drie saves per account
  function vSaves() {
    return `<h2>Carrière</h2><p class="stat">Je speelt als <b>${esc(ik().n)}</b> en hebt 3 saves. Ze horen bij je account, dus je speelt op elk apparaat verder. Andere speler? Log dan eerst uit op de <a href="/">startpagina</a>.</p><div class="hgrid">${D.saves.map(s => `<button class="hc" data-ca="save" data-nr="${s.nr}"${dis()}><span class="hi canr">${s.nr}</span><span class="ht"><b>${s.leeg ? 'Lege save' : esc(s.naam)}</b><small>${s.leeg ? 'Nieuwe carrière beginnen' : `${esc(s.wat)} ${s.jaar} · ${s.kaart ? 'Tour Card' : 'geen Tour Card'} · ${s.n} ${s.n === 1 ? 'wedstrijd' : 'wedstrijden'}`}</small></span><span class="ha" aria-hidden="true">›</span></button>`).join('')}</div><div class="err">${esc(fout)}</div>`;
  }
  function kop() {
    return `<p class="stat topnav"><a href="/">← Startpagina</a><a href="/spelen">Spelen</a>${save && D ? `<button class="lnk" data-ca="saves">Save ${save} van 3 · wisselen</button>` : ''}</p>`;
  }
  function html() {
    anders(); const p = ik();
    if (!p) return kop() + `<h2>Carrière</h2><p class="stat">Speel jezelf van Q-School naar de top. Log in met je profiel, dan blijft je carrière bewaard.</p>` + DS.profielHtml();
    if (van !== p.id) { if (!laden) setTimeout(haal, 0); return kop() + '<p class="empty">Laden…</p>'; }
    if (!D) return kop() + `<div class="err">${esc(fout)}</div><div class="row">${knop('haal', 'Opnieuw proberen')}</div>`;
    if (!save) return kop() + vSaves();
    if (!D.c) return kop() + vNieuw();
    return kop() + (fout ? `<div class="err" role="alert">${esc(fout)}</div>` : '') + (DARTER.some(x => x[0] === tab) ? czMij(totaal(), D.c.wed.filter(w => w.st === 'klaar')) + `<div class="prq carlk czsub">${DARTER.map(([k, l]) => `<button type="button" data-ctb="${k}" aria-pressed="${k === tab}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</div>` : '') + ({ dash: vDash, speler: vSpeler, wed: vWed, toernooi: vToernooi, kal: vKal, rank: vRank, geld: vGeld, db: vDb, training: vTraining, stats: vStats }[tab] || vDash)() + vFotos();
  }
  const nav = () => save && ik() && D && D.c && van === ik().id ? TABS.map(([k, l]) => { const aan = tab === k || k === 'speler' && DARTER.some(x => x[0] === tab); return `<button data-ctb="${k}" class="${aan ? 'on' : ''}"${aan ? ' aria-current="page"' : ''}>${l}</button>`; }).join('') : '';

  // ---------- knoppen en velden ----------
  const DOE = {
    haal: () => { van = ''; DS.render(); },
    save: t => { zetSave(+t.dataset.nr); szKeus = ''; kalF = ''; kalM = ''; kalD = ''; tab = 'dash'; hand = ''; stop = false; van = ''; D = null; DS.render(); scrollTo(0, 0); },
    saves: () => { zetSave(0); hand = ''; stop = false; van = ''; D = null; DS.render(); scrollTo(0, 0); },
    meet: () => doe('/meting', { dev: DS.dev() }, speel),
    speel: () => doe('/speel', { dev: DS.dev() }, speel),
    niveau: t => doe('/niveau', { over: !!t.dataset.over, mid: D.training.keus.mid }),
    verder: () => doe('/verder', {}, () => scrollTo(0, 0)),
    opnieuw: t => doe('/opnieuw', { seizoen: t.dataset.sz }, () => scrollTo(0, 0)),
    seizoen: t => doe('/seizoen', { seizoen: t.dataset.sz }, () => scrollTo(0, 0)),
    mee: () => doe('/toernooi', { mee: true, ev: D.c.tour.nr }, () => scrollTo(0, 0)),
    sla: () => doe('/toernooi', { mee: false, ev: D.c.tour.nr }, d => { const t = d.c.tour; if (t && !t.balans && !(t.laatst && t.laatst.jij)) setTimeout(DOE.tijd, 0); }), // overslaan: meteen door naar het volgende moment, behalve als er een eindstand te zien is (Premier League)
    tijd: async () => {
      if (bezig) return; const t = D.c.tour; bezig = true; fout = ''; DS.render();
      try { const d = await api('/tijd', { ev: t.nr, datum: t.datum }); if (d.c.tour && !d.c.tour.balans) await loopDagen(t.datum, d.c.tour.datum); D = d; kalM = ''; kalD = ''; } catch (e) { fout = e.message; }
      loopt = ''; bezig = false; DS.render(); if (tab !== 'kal') scrollTo(0, 0);
    },
    // Na inschrijven blijft de kalender staan: alleen de vinkjes veranderen
    in: t => { const w = WD, was = wdBij === D; doe('/inschrijven', { jaar: D.c.jaar, aan: !!t.dataset.aan, soort: t.dataset.soort, i: t.dataset.i === undefined ? undefined : +t.dataset.i }, d => { if (!was || !w || w.mis) return; for (const e of w.kalender) e.in = d.c.tour.in.includes(e.i) ? 1 : 0; wdBij = d; }); },
    km: t => { const m = kalMaand(), n = +m.slice(5) + +t.dataset.n; kalM = m.slice(0, 5) + String(n).padStart(2, '0'); kalD = ''; DS.render(); },
    kd: t => { kalD = kalD === t.dataset.d ? '' : t.dataset.d; DS.render(); },
    schema: () => { tab = 'toernooi'; brk = null; brkNaar = true; hand = ''; try { history.replaceState(null, '', '#toernooi'); } catch (_) {} DS.render(); scrollTo(0, 0); },
    brk: t => { brk = [+t.dataset.d, +t.dataset.r]; brkNaar = true; brkPos = [0, 0]; DS.render(); },
    sz: t => { szKeus = t.dataset.sz; DS.render(); }, kalf: t => { kalF = t.dataset.k; DS.render(); },
    lijst: t => { lijst = t.dataset.k; DS.render(); }, meer: () => { meer = 999; DS.render(); },
    hand: t => { hand = hand === t.dataset.id ? '' : t.dataset.id; fout = ''; DS.render(); },
    handweg: () => { hand = ''; fout = ''; DS.render(); },
    koppel: t => doe('/koppel', { k: t.dataset.k }, () => { hand = ''; }),
    stop: () => { stop = true; DS.render(); }, stopnee: () => { stop = false; DS.render(); },
    stopja: () => doe('/stop', { zeker: true }, () => { stop = false; tab = 'dash'; zetSave(0); })
  };
  document.addEventListener('click', e => {
    const n = e.target.closest('[data-ctb]');
    if (n) { tab = n.dataset.ctb; if (tab === 'dash') fotoNr++; kalM = ''; kalD = ''; brk = null; brkNaar = true; zoek = ''; meer = 50; hand = ''; stop = false; fout = ''; try { history.replaceState(null, '', '#' + tab); } catch (_) {} DS.render(); scrollTo(0, 0); return; }
    const t = e.target.closest('[data-ca]'); if (t && anders()) { DS.render(); return; } if (t && !t.disabled && DOE[t.dataset.ca]) DOE[t.dataset.ca](t);
  });
  function veld(e) { const k = e.target.dataset && e.target.dataset.cf; if (!k) return; F[k] = e.target.value; put(CK, JSON.stringify(F)); if (e.target.type === 'radio') { e.target.blur(); DS.render(); } }
  // Zoeken werkt de lijst bij zonder het hele scherm te tekenen, anders verdwijnt het toetsenbord
  document.addEventListener('input', e => { if (e.target.id === 'cazoek' && WD) { zoek = e.target.value; document.getElementById('cadb').innerHTML = dbHtml(); } });
  document.addEventListener('scroll', e => { if (e.target.id === 'cabrk') brkPos = [e.target.scrollLeft, e.target.scrollTop]; }, true);
  document.addEventListener('input', veld); document.addEventListener('change', veld);
  document.addEventListener('submit', e => {
    if (e.target.id === 'cnieuw') {
      e.preventDefault(); if (document.activeElement) document.activeElement.blur();
      if (!F.lengte) { fout = 'Kies hoe lang je wedstrijden duren'; DS.render(); return; }
      if (!F.seizoen) { fout = 'Kies hoeveel toernooien je per seizoen wilt'; DS.render(); return; }
      doe('/nieuw', Object.assign({}, F, { naam: F.naam || ik().n, niveau: parseFloat(String(F.niveau).replace(',', '.')) }), () => { try { localStorage.removeItem(CK); } catch (_) {} tab = 'dash'; scrollTo(0, 0); });
    } else if (e.target.dataset.chand) {
      e.preventDefault(); const f = e.target;
      doe('/uitslag', { id: f.dataset.chand, legs: [+f.elements.a.value, +f.elements.b.value] }, () => { hand = ''; });
    }
  });
  window.CR = { html, nav };
  DS.render();
})();
