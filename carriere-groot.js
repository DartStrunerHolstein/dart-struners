// De Dart Struners – Carrière, stap 4: WK, Premier League, World Series en WDF (alleen spelregels; carriere-wereld.js speelt de rondes).
//   WK              128 spelers: 40 via de Order of Merit (top 32 geplaatst), 40 via de ProTour, 4 via de kwalificatie voor profs, de beste
//                   twee van de Challenge en de Development Tour, en de rest uit andere landen.
//   Premier League  8 spelers op uitnodiging, gekozen aan het begin van het seizoen. Elke avond een klein toernooi; de top 4 speelt de Finals.
//   World Series    de top 8 van de wereld tegen 8 spelers uit de regio. De punten geven plekken in de World Series Finals.
//   WDF             de andere bond, voor wie geen Tour Card heeft: opens met punten, en aan het eind het eigen WK (Lakeside).
// Alleen het WK telt voor de Order of Merit. Keuzes en redenen: BESLISSINGEN.md (Carrière).
'use strict';
const TOUR = require('./carriere-tour');

module.exports = function maakGroot(H) {
  const { JIJ, ranglijst, profs, plekken, schud, normaal, alleSpelers, alleNamen, isMajor, vervallen } = H;
  const S = TOUR.SOORT, isWdf = s => !!S[s] && S[s].los === 'wdf', isPl = s => s === 'pl' || s === 'plf';
  const zonder = (L, ...weg) => { const W = new Set(weg.flat()); return L.filter(x => !W.has(x)); };

  // ---------- de spelers buiten de Pro Tour ----------
  function gasten(c) {
    if (c.gast) return; const bezet = alleNamen(c); c.gast = {};
    TOUR.GAST.forEach((x, i) => { if (!bezet.has(x.n)) c.gast['g' + (i + 1)] = Object.assign({ e: 1 }, x); });
  }
  // Iedereen zonder Tour Card, de sterkste eerst, met een flinke dosis dagvorm. extra = voorsprong voor een groep
  function buiten(c, rnd, extra = () => 0) {
    const Q = {}; for (const { m, id, x } of alleSpelers(c)) if (m !== c.tour) Q[id] = x.r + 5 * normaal(rnd) + extra(x);
    for (const [id, x] of Object.entries(c.gast || {})) Q[id] = x.r + 5 * normaal(rnd) + extra(x);
    return Object.keys(Q).sort((a, b) => Q[b] - Q[a]);
  }
  // Kwalificatie: 64 plekken in het schema; zijn er minder spelers, dan hebben de hoogste een vrije ronde
  function kwal(L, mee, rnd) {
    L = L.slice(0, 64); if (mee && !L.includes(JIJ)) L.splice(Math.min(L.length, 63), 1, JIJ);
    const vrij = 64 - L.length, P = L.slice(0, vrij).map(id => [id, null]), R = schud(L.slice(vrij), rnd);
    while (R.length) P.push([R.pop(), R.pop()]);
    return schud(P, rnd).flat();
  }

  // ---------- WK ----------
  const kleinTop = (c, k) => ranglijst(c, k).map(x => x.id).filter(id => id === JIJ ? !c.kaart : !c.tour[id]).slice(0, 2);
  function wkPlek(c, mee) {
    const O = profs(c, 'oom', mee), top = O.slice(0, 40), direct = zonder(profs(c, 'pro', mee), top).slice(0, 40);
    return { top, direct, rest: zonder(O, top, direct) };
  }
  function wkVia(c) {
    if (!c.kaart) return kleinTop(c, 'ct').includes(JIJ) ? 'ct' : kleinTop(c, 'dt').includes(JIJ) ? 'dt' : null;
    const V = wkPlek(c, true), i = V.top.indexOf(JIJ); return i >= 0 ? (i < 32 ? 'geplaatst' : 'direct') : V.direct.includes(JIJ) ? 'direct' : 'kwal';
  }
  function wkVeld(c, T, mee, rnd) { const V = wkPlek(c, mee); T.kwal = 4; T.top = V.top; T.direct = V.direct; T.mee = mee ? 1 : 0; return kwal(V.rest, mee && c.kaart && V.rest.includes(JIJ), rnd); }
  function wkHoofd(c, T, rnd) {
    const jong = [...new Set(kleinTop(c, 'ct').concat(kleinTop(c, 'dt')))].filter(id => id !== JIJ || T.mee), al = T.top.concat(T.direct, T.over.filter(Boolean), jong);
    const V = al.concat(zonder(buiten(c, rnd, x => x.e && !x.w ? 6 : 0), al)).slice(0, 128), U = schud(V.slice(32), rnd); // V: de 32 geplaatste spelers staan vooraan
    return plekken(32).flatMap(i => [V[i], U.pop(), U.pop(), U.pop()]);
  }

  // ---------- Premier League ----------
  // De top 4 van de Order of Merit, en vier wildcards: eerst wie het afgelopen jaar een major won, daarna de volgende op de ranglijst
  function plKies(c, rnd) {
    const O = profs(c, 'oom', true), l = c.evs[c.evs.length - 1], won = c.evs.filter(e => isMajor(e.s) && !vervallen(c, e, l, 1)).map(e => e.p[0][0]);
    const wie = O.slice(0, 4); for (const L of [O.filter(id => won.includes(id)), O]) for (const id of L) if (wie.length < 8 && !wie.includes(id)) wie.push(id);
    c.pl = { wie, loot: schud(wie, rnd), st: Object.fromEntries(wie.map(id => [id, [0, 0]])), n: 0 }; // st: id -> [punten, gewonnen avonden]; n = gespeelde avonden
  }
  const lid = c => !!c.pl && c.pl.wie.includes(JIJ);
  const plStand = c => c.pl.wie.slice().sort((a, b) => c.pl.st[b][0] - c.pl.st[a][0] || c.pl.st[b][1] - c.pl.st[a][1] || c.pl.wie.indexOf(a) - c.pl.wie.indexOf(b));
  // Zeven avonden tegen telkens een ander in de kwartfinale; elke achtste avond volgens de stand (1 tegen 8, 4 tegen 5, ...)
  function plVeld(c, mee) {
    const r = c.pl.n % 8; let V;
    if (r === 7) { const Q = plStand(c); V = plekken(8).map(i => Q[i]); }
    else { const [vast, ...R] = c.pl.loot, D = [vast].concat(R.slice(r), R.slice(0, r)); V = [0, 3, 1, 2].flatMap(i => [D[i], D[7 - i]]); }
    return V.map(id => id === JIJ && !mee ? null : id); // sla je een avond over, dan heeft je tegenstander een vrije kwartfinale
  }
  function plNa(c, uit) { uit.forEach((ids, k) => { for (const id of ids) if (id) { c.pl.st[id][0] += TOUR.PLPTN[k]; if (!k) c.pl.st[id][1]++; } }); c.pl.n++; }
  function plfVeld(c, mee) { const Q = plStand(c).filter(id => mee || id !== JIJ).slice(0, 4); return [Q[0], Q[3], Q[1], Q[2]]; }
  // Wie de Finals niet speelt, krijgt prijzengeld voor zijn plaats in de eindstand
  function plEind(c, T) {
    if (!lid(c) || T.jij) return null; const in4 = T.uit.flat(), i = plStand(c).filter(id => !in4.includes(id)).indexOf(JIJ);
    return i < 0 ? null : { ronde: 'Eindstand: ' + (5 + i) + 'e', geld: TOUR.PLEIND[i] };
  }
  const plTabel = c => c.pl ? plStand(c).map(id => ({ id, p: c.pl.st[id][0], w: c.pl.st[id][1] })) : null;

  // ---------- World Series ----------
  const wsTop = (c, mee) => profs(c, 'oom', mee).slice(0, 8);
  function wsVeld(c, E, mee, rnd) {
    const P = wsTop(c, mee), landen = (TOUR.WS.find(x => x[0] === E.naam) || [])[3] || [], land = id => (c.gast[id] || c.spelers[id] || c.ander[id]).l;
    const B = buiten(c, rnd), R = schud(B.filter(id => landen.includes(land(id))).concat(B.filter(id => !landen.includes(land(id)))).slice(0, 8), rnd);
    return plekken(8).flatMap(i => [P[i], R.pop()]);
  }
  // Finals: 24 via de punten, 4 via de Order of Merit en 4 via kwalificatie voor Tour Card-houders
  function wsfPlek(c, mee) {
    const top = ranglijst(c, 'ws').map(x => x.id).filter(id => mee || id !== JIJ).slice(0, 24), O = zonder(profs(c, 'oom', mee), top), direct = O.slice(0, 28 - top.length);
    return { top, direct, rest: zonder(O, direct) };
  }
  const wsfVia = c => { const V = wsfPlek(c, true); return V.top.includes(JIJ) ? 'punten' : V.direct.includes(JIJ) ? 'direct' : 'kwal'; };
  function wsfVeld(c, T, mee, rnd) { const V = wsfPlek(c, mee); T.kwal = 4; T.top = V.top; T.direct = V.direct; return kwal(V.rest, mee && V.rest.includes(JIJ), rnd); }
  function wsfHoofd(c, T, rnd) { const V = T.top.concat(T.direct, T.over), U = schud(V.slice(8), rnd); return plekken(8).flatMap(i => [V[i], U.pop(), U.pop(), U.pop()]); }

  // ---------- WDF ----------
  function wdfVeld(c, mee, rnd) { const L = buiten(c, rnd, x => x.w ? 4 : 0).slice(0, mee ? 63 : 64); return schud(mee ? L.concat(JIJ) : L, rnd); }
  // WDF-WK: de top 16 van de WDF-ranglijst begint in de tweede ronde, de volgende 28 in de eerste, en 4 via de laatste kwalificatie
  function lkPlek(c, mee) { const L = ranglijst(c, 'wdf').filter(x => x.geld > 0 && (x.id === JIJ ? mee && !c.kaart : !c.tour[x.id])).map(x => x.id); return { top: L.slice(0, 16), direct: L.slice(16, 44) }; }
  const lkVia = c => { const V = lkPlek(c, true); return V.top.includes(JIJ) ? 'geplaatst' : V.direct.includes(JIJ) ? 'direct' : 'kwal'; };
  function lkVeld(c, T, mee, rnd) {
    const V = lkPlek(c, mee), al = V.top.concat(V.direct), B = zonder(buiten(c, rnd, x => x.w ? 4 : 0), al), vul = B.splice(0, 44 - al.length), W = al.concat(vul);
    T.kwal = 4; T.top = W.slice(0, 16); T.direct = W.slice(16); return kwal(B, mee && !al.includes(JIJ), rnd);
  }
  function lkHoofd(c, T, rnd) { const U = schud(T.direct.concat(T.over), rnd); return plekken(16).flatMap(i => [T.top[i], null, U.pop(), U.pop()]); }

  // ---------- samen ----------
  // Mag jij meedoen? undefined = geen toernooi van stap 4
  function kan(c, s) {
    if (s === 'wk') return !!wkVia(c);
    if (s === 'pl') return lid(c);
    if (s === 'plf') return lid(c) && plStand(c).slice(0, 4).includes(JIJ);
    if (s === 'ws') return !!c.kaart && wsTop(c, true).includes(JIJ);
    if (s === 'wsf') return !!c.kaart;
    if (isWdf(s)) return !c.kaart;
  }
  const via = (c, s) => s === 'wk' ? wkVia(c) : s === 'wsf' ? c.kaart ? wsfVia(c) : null : s === 'lk' ? c.kaart ? null : lkVia(c) : null;
  function veld(c, E, mee, rnd) {
    const T = c.nu, s = E.soort;
    return s === 'wk' ? wkVeld(c, T, mee, rnd) : s === 'pl' ? plVeld(c, mee) : s === 'plf' ? plfVeld(c, mee) : s === 'ws' ? wsVeld(c, E, mee, rnd) : s === 'wsf' ? wsfVeld(c, T, mee, rnd) : s === 'lk' ? lkVeld(c, T, mee, rnd) : isWdf(s) ? wdfVeld(c, mee, rnd) : null;
  }
  const HOOFD = { wk: wkHoofd, wsf: wsfHoofd, lk: lkHoofd };
  // Stopt de tijd voor dit toernooi (i = nummer in de kalender)? WDF-opens zijn een extraatje: alleen als je bent ingeschreven, of geplaatst voor het WDF-WK
  function stopt(c, E, i) {
    if (E.soort === 'plf') return lid(c); // je wilt weten hoe je geëindigd bent
    if (isWdf(E.soort)) return !c.kaart && ((c.in || []).includes(i) || E.soort === 'lk' && lkVia(c) !== 'kwal');
    return kan(c, E.soort);
  }
  // Alles van stap 4 in de kalender, behalve het WK zelf (dat komt na de Finals)
  function kalender(kort, bij) {
    let nr = 0; TOUR.PL.forEach(([d, plaats], i) => { if (!kort || i % 2 === 0) bij(d, 'pl', 'Premier League avond ' + ++nr, plaats); });
    for (const [naam, d, plaats, , k] of TOUR.WS) if (!kort || k) bij(d, 'ws', naam, plaats);
    for (const [s, naam, d, plaats, k] of TOUR.WDF) if (!kort || k) bij(d, s, naam, plaats);
    for (const s of ['plf', 'wsf', 'lk']) bij(S[s].d, s, S[s].naam, S[s].plaats);
  }
  return { isWdf, isPl, gasten, kan, via, veld, hoofd: (c, T, rnd) => HOOFD[T.s](c, T, rnd), stopt, kalender, plKies, plNa, plEind, plTabel, lid };
};
