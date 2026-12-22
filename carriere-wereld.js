// De Dart Struners – Carrière: de spelregels van de dartwereld (geen scherm, geen opslag, geen netwerk).
// Stap 1: Q-School (UK en European), zoals in 2026:
//   First Stage  3 dagen, best of 9. Wie bij de laatste 16 komt, gaat door. De rest van het veld van 128 komt van de puntenlijst.
//   Final Stage  4 dagen, best of 11, 128 spelers. De laatste twee van elke dag krijgen een Tour Card (2 jaar).
//                Daarna nog kaarten via de Order of Merit: 5 in de UK, 8 in Europa.
//   1 punt per gewonnen wedstrijd (voorronde telt niet mee); bij gelijke punten telt het saldo in legs.
// Stap 2: de Pro Tour. 128 Tour Card-houders spelen Players Championships en de Players Championship Finals. Aan het eind van het
//   jaar houdt de top 64 van de Order of Merit zijn kaart, net als wie een kaart heeft die nog een jaar geldt. De rest moet terug naar Q-School.
// Keuzes en redenen: BESLISSINGEN.md (Carrière).
'use strict';
const zlib = require('zlib');
const TOUR = require('./carriere-tour');

const JIJ = 'jij', VELD_FIRST = 384, VELD_FINAL = 128, VRIJ = 32;
const SCHOOL = { uk: { naam: 'UK Q-School', plaats: 'Milton Keynes', viaLijst: 5 }, eu: { naam: 'European Q-School', plaats: 'Kalkar', viaLijst: 8 } };
const FASE = {
  first: { naam: 'First Stage', dagen: 3, doel: 16, bo: { echt: 9, kort: 5 } },
  final: { naam: 'Final Stage', dagen: 4, doel: 2, bo: { echt: 11, kort: 7 } }
};
const LANDEN = {
  NED: 'Nederland', BEL: 'België', GER: 'Duitsland', ENG: 'Engeland', SCO: 'Schotland', WAL: 'Wales', NIR: 'Noord-Ierland', IRL: 'Ierland',
  FRA: 'Frankrijk', ESP: 'Spanje', POR: 'Portugal', ITA: 'Italië', AUT: 'Oostenrijk', SUI: 'Zwitserland', POL: 'Polen', CZE: 'Tsjechië', HUN: 'Hongarije',
  CRO: 'Kroatië', SVN: 'Slovenië', LAT: 'Letland', LTU: 'Litouwen', DEN: 'Denemarken', SWE: 'Zweden', NOR: 'Noorwegen', FIN: 'Finland',
  USA: 'Verenigde Staten', CAN: 'Canada', AUS: 'Australië', NZL: 'Nieuw-Zeeland', RSA: 'Zuid-Afrika', JPN: 'Japan'
};
const UKLAND = ['ENG', 'SCO', 'WAL', 'NIR', 'IRL', 'USA', 'CAN', 'AUS', 'NZL', 'RSA', 'JPN'];
const schoolVan = land => UKLAND.includes(land) ? 'uk' : 'eu';

// Bekende namen die op Q-School 2026 stonden en toen geen Tour Card haalden: [naam, land, sterkte, meteen naar Final Stage].
// De sterkte is onze eigen inschatting. De volledige spelersdatabase komt in stap 2.
const ECHT = {
  uk: [['Steve Beaton', 'ENG', 86], ['John Part', 'CAN', 76], ['Keegan Brown', 'ENG', 84], ['Mark Dudbridge', 'ENG', 80], ['Andy Hamilton', 'ENG', 82], ['Alan Norris', 'ENG', 82],
    ['Kevin Painter', 'ENG', 78], ['John Henderson', 'SCO', 82], ['Ted Evetts', 'ENG', 87, 1], ['Jack Tweddell', 'ENG', 84, 1], ['Sam Spivey', 'ENG', 84, 1], ['Scott Waites', 'ENG', 84, 1],
    ['Scott Campbell', 'SCO', 83, 1], ['Graham Hall', 'ENG', 84, 1], ['Lee Cocks', 'ENG', 83, 1], ['Joe Hunt', 'ENG', 83, 1], ['Ryan Branley', 'ENG', 83, 1], ['James Beeton', 'ENG', 83, 1],
    ['Fallon Sherrock', 'ENG', 82, 1], ['Devon Petersen', 'RSA', 83, 1], ['Darren Beveridge', 'SCO', 84, 1], ['Steve Lennon', 'IRL', 86, 1], ['Matthew Dennant', 'ENG', 84, 1],
    ['Dylan Slevin', 'IRL', 86, 1], ['Adam Hunt', 'ENG', 84, 1], ['Jim Williams', 'WAL', 86, 1], ['Robert Grundy', 'ENG', 83, 1], ['Nathan Rafferty', 'NIR', 85, 1], ['William Borland', 'SCO', 85, 1],
    ['Brett Claydon', 'ENG', 83, 1], ['George Killington', 'ENG', 82, 1]],
  eu: [['Andreas Harrysson', 'SWE', 86], ['Boris Krčmar', 'CRO', 85]]
};
// Voor- en achternamen voor de verzonnen spelers, per land
const NAMEN = {
  ENG: ['Jack Harry Lewis Callum Dean Craig Lee Gary Paul Ryan Kieran Josh Connor Mark Stuart Tony Alfie Archie Freddie Jude Reece Toby Zach', 'Whitlock Barnes Fletcher Holland Pearce Marsden Croft Hartley Bostock Ellwood Tranter Hollis Rudge Kirkby Stubbs Lomas Ashdown Penrose'],
  SCO: ['Ross Fraser Callum Euan Gordon Craig Scott Finlay Lewis Rory', 'Buchan Lockhart Menzies Strachan Geddes Rennie Haldane Moffat'],
  WAL: ['Rhys Gareth Owain Dylan Ieuan Huw Tomos Macsen', 'Prosser Bevan Gethin Llewellyn Probert Maddocks'],
  NIR: ['Conor Ryan Stephen Darren', 'McKeown Magill Hanna Devlin McAuley'],
  IRL: ['Cian Declan Eoin Padraig Sean Oisin Fionn', 'Brophy Kinsella Tierney Mulcahy Fallon Quirke'],
  NED: ['Bas Daan Joost Kevin Mike Niels Patrick Rick Sander Tim Wesley Stefan Luuk Sem Thijs Jesse Milan', 'Hoekstra Vermeer Kuipers Blom Schouten Verhagen Postma Dijkman Roelofs Terpstra Wiersma Groeneveld Molenaar'],
  BEL: ['Bram Jeroen Kobe Stijn Wout Yannick Lars Senne', 'Claessens Goossens Wouters Peeters Lemmens Aerts Verstraete'],
  GER: ['Florian Jan Kai Lukas Marcel Niko Sven Tobias Dennis Timo Finn Jonas Leon', 'Brandt Hartwig Kessler Lorenz Reimann Seidel Vogt Winkler Albrecht Dietz Ziegler'],
  AUT: ['Lukas Markus Stefan Harald', 'Gruber Pichler Steiner Moser'],
  POL: ['Tomasz Marek Kamil Jakub', 'Wrona Zielak Kowalik Sikora'],
  CZE: ['Jakub Petr Tomas David', 'Horak Kolar Benes Vesely'],
  HUN: ['Bence Gergely Zoltan', 'Farkas Balogh Szalai'],
  DEN: ['Mikkel Rasmus Jonas', 'Holm Kjaer Bruun'], SWE: ['Oskar Viktor Emil', 'Lindholm Sandberg Ekstrom'], FIN: ['Mika Janne Teemu', 'Laine Heikkila Rantanen'],
  ESP: ['Carlos Javier Sergio', 'Ortega Navarro Molina'], FRA: ['Thibault Lucas Julien', 'Marchand Girard Renaud'], ITA: ['Marco Andrea Luca', 'Ferri Galli Conti']
};
const VERDEELD = {
  uk: 'ENG ENG ENG ENG ENG ENG ENG ENG SCO SCO WAL WAL NIR IRL IRL'.split(' '),
  eu: 'NED NED NED NED GER GER GER GER GER BEL BEL AUT POL CZE HUN DEN SWE FIN ESP FRA ITA'.split(' ')
};

const kies = (a, rnd) => a[Math.floor(rnd() * a.length)];
const normaal = rnd => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const tussen = (v, a, b) => Math.max(a, Math.min(b, v));
function schud(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- spelers ----------
const alleNamen = c => new Set([c.speler.naam].concat(...[c.spelers, c.tour, c.ander].map(m => Object.values(m || {}).map(x => x.n)), (c.gestopt || []).map(x => x.n)));
function vulSpelers(c, rnd) {
  const bezet = alleNamen(c);
  const nieuw = x => { c.nr = (c.nr || 0) + 1; c.spelers['s' + c.nr] = x; bezet.add(x.n); };
  if (!c.nr) for (const [n, l, r, vrij] of ECHT[c.school]) if (!bezet.has(n)) nieuw(Object.assign({ n, l, r, e: 1 }, vrij && Object.values(c.spelers).filter(x => x.vrij).length < VRIJ ? { vrij: 1 } : {}));
  const maak = (gem, sd, vrij) => {
    for (let i = 0; ; i++) {
      const l = kies(VERDEELD[c.school], rnd), [v, a] = NAMEN[l].map(t => t.split(' '));
      const n = kies(v, rnd) + ' ' + kies(a, rnd) + (i > 200 ? ' jr. ' + i : '');
      if (bezet.has(n)) continue;
      return nieuw(Object.assign({ n, l, r: Math.round(tussen(gem + sd * normaal(rnd), 58, 92) * 10) / 10 }, vrij ? { vrij: 1 } : {}));
    }
  };
  const tel = vrij => Object.values(c.spelers).filter(x => !!x.vrij === vrij).length;
  // Te veel met een vrijstelling: de sterkste 32 gaan meteen naar de Final Stage. Te veel deelnemers: de zwakste verzonnen spelers stoppen.
  const V = Object.values(c.spelers).filter(x => x.vrij).sort((a, b) => b.r - a.r); for (const x of V.slice(VRIJ)) delete x.vrij;
  const G = Object.keys(c.spelers).filter(id => !c.spelers[id].vrij).sort((a, b) => (c.spelers[b].e || 0) - (c.spelers[a].e || 0) || c.spelers[b].r - c.spelers[a].r); for (const id of G.slice(VELD_FIRST - 1)) delete c.spelers[id];
  while (tel(true) < VRIJ) maak(82, 3, true);
  while (tel(false) < VELD_FIRST - 1) maak(72, 6, false); // -1: jij doet ook mee
}

// Gemiddelde waarmee een tegenstander tegen jou gooit. 80 = precies jouw niveau; daarboven en daaronder kleinere stappen
// (k = 0,6), behalve bij Realistisch (k = 1). Zo blijft de moeilijkheid de hele carrière in verhouding tot jouw niveau.
const gemVan = (c, r) => tussen(c.niveau.b * (1 + c.niveau.k * (r - 80) / 80), 12, 112);

// ---------- wedstrijden ----------
const nodig = bo => Math.ceil(bo / 2);
function speelSim(ra, rb, bo, rnd) {
  const p = 1 / (1 + Math.exp(-0.06 * (ra - rb))), need = nodig(bo); let a = 0, b = 0;
  while (a < need && b < need) if (rnd() < p) a++; else b++;
  return [a, b];
}
function tel(c, id, ptn, saldo) { const q = c.punten[id] = c.punten[id] || [0, 0]; q[0] += ptn; q[1] += saldo; }
const volgorde = c => Object.keys(c.punten).sort((a, b) => c.punten[b][0] - c.punten[a][0] || c.punten[b][1] - c.punten[a][1] || (a < b ? -1 : 1));
const sp = (c, id) => (c.tour && c.tour[id]) || c.spelers[id] || (c.ander && c.ander[id]) || {};
const naamVan = (c, id) => id === JIJ ? c.speler.naam : sp(c, id).n || '?';

function rondeNaam(fase, n) {
  if (n > 256) return 'Voorronde';
  if (fase === 'final' && n === 8) return 'Kwartfinale';
  if (fase === 'final' && n === 4) return 'Halve finale';
  return 'Laatste ' + n;
}
const openWed = c => c.wed.find(w => w.st === 'open') || null;

function startDag(c, rnd) {
  let veld;
  if (c.fase === 'first') veld = Object.keys(c.spelers).filter(id => !c.spelers[id].vrij).concat(c.zonder ? [] : [JIJ]).filter(id => !c.door.includes(id));
  else {
    const kaart = new Set(c.kaarten.map(k => k.id));
    veld = c.veld.filter(id => !kaart.has(id));
    while (veld.length < VELD_FINAL && c.reserve.length) veld.push(c.reserve.shift());
    c.veld = veld;
  }
  c.over = schud(veld, rnd); c.dagOpen = true;
  loop(c, rnd);
}

// Speelt de dag door tot jij aan de beurt bent, of tot de dag klaar is
function loop(c, rnd) {
  const F = FASE[c.fase];
  while (c.over.length > F.doel) {
    const n = c.over.length, voor = n > 256, m = voor ? n - 256 : n / 2; // voorronde: precies genoeg wedstrijden om op 256 te komen
    const paren = []; for (let i = 0; i < m; i++) paren.push([c.over[2 * i], c.over[2 * i + 1]]);
    const mijn = paren.find(p => p.includes(JIJ)), ronde = rondeNaam(c.fase, n);
    let w = null;
    if (mijn) {
      w = c.wed.find(x => x.jaar === c.jaar && x.fase === c.fase && x.dag === c.dag && x.ronde === ronde);
      if (!w) {
        const tg = c.spelers[mijn[0] === JIJ ? mijn[1] : mijn[0]], tid = mijn[0] === JIJ ? mijn[1] : mijn[0];
        const gem = Math.round(tussen(gemVan(c, tg.r) * (1 + 0.03 * normaal(rnd)), 12, 115) * 10) / 10; // dagvorm: een paar procent
        const id = nieuwId(rnd);
        c.wed.push({ id, jaar: c.jaar, toernooi: SCHOOL[c.school].naam, fase: c.fase, dag: c.dag, ronde, tid, tn: tg.n, tl: tg.l, gem, bo: F.bo[c.lengte], st: 'open' });
        return;
      }
      if (w.st === 'open') return;
    }
    const door = [];
    for (const p of paren) {
      const s = p === mijn ? (p[0] === JIJ ? w.legs : [w.legs[1], w.legs[0]]) : speelSim(c.spelers[p[0]].r, c.spelers[p[1]].r, F.bo.echt, rnd);
      const wint = s[0] > s[1] ? 0 : 1, sal = Math.abs(s[0] - s[1]);
      if (!voor) { tel(c, p[wint], 1, sal); tel(c, p[1 - wint], 0, -sal); }
      door.push(p[wint]);
    }
    c.over = schudVrij(door, c.over.slice(2 * m), rnd);
  }
  eindeDag(c);
}
// Na de voorronde komen de vrijgelote spelers erbij; daarna ligt het schema vast
const schudVrij = (door, vrij, rnd) => vrij.length ? schud(door.concat(vrij), rnd) : door;

function eindeDag(c) {
  c.dagOpen = false;
  c.dagen.push({ fase: c.fase, dag: c.dag, wie: c.over.slice() });
  if (c.fase === 'first') { c.door.push(...c.over); return; }
  for (const id of c.over) c.kaarten.push({ id, hoe: 'dag ' + c.dag });
  if (c.dag === FASE.final.dagen) {
    const heeft = new Set(c.kaarten.map(k => k.id));
    for (const id of volgorde(c).filter(x => !heeft.has(x)).slice(0, SCHOOL[c.school].viaLijst)) c.kaarten.push({ id, hoe: 'Order of Merit' });
    c.eind = volgorde(c).slice(0, 200).map(id => id); c.fase = 'klaar';
    if (c.kaarten.some(k => k.id === JIJ)) c.kaart = { van: c.jaar, tot: c.jaar + 1 };
  }
}

// Naar de volgende dag (of van First naar Final Stage)
function verder(c, rnd = Math.random) {
  if (c.fase === 'klaar') throw new Error('Deze Q-School is afgelopen');
  if (openWed(c)) throw new Error('Speel eerst je wedstrijd');
  if (c.fase === 'first' && c.dag === FASE.first.dagen) {
    const vrij = Object.keys(c.spelers).filter(id => c.spelers[id].vrij), lijst = volgorde(c).filter(id => !c.door.includes(id));
    const plek = VELD_FINAL - vrij.length - c.door.length;
    c.stand1 = volgorde(c).slice(0, 200).map(id => [id].concat(c.punten[id]));
    c.veld = c.door.concat(vrij, lijst.slice(0, plek)); c.reserve = lijst.slice(plek, plek + 20);
    c.fase = 'final'; c.dag = 1; c.punten = {};
  } else c.dag++;
  startDag(c, rnd);
}

// ---------- een nieuwe carrière, en het volgende jaar ----------
function schoon(t, max) { return String(t == null ? '' : t).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max); }
function nieuw(b, rnd = Math.random) {
  const naam = schoon(b.naam, 24), leeftijd = Math.floor(+b.leeftijd), basis = +b.niveau;
  if (naam.length < 2) throw new Error('Vul de naam van je darter in');
  if (!Object.prototype.hasOwnProperty.call(LANDEN, b.land)) throw new Error('Kies een land');
  if (!(leeftijd >= 16 && leeftijd <= 80)) throw new Error('Je darter moet 16 tot 80 jaar zijn');
  if (!(basis >= 15 && basis <= 110)) throw new Error('Kies een niveau tussen 15 en 110 gemiddeld');
  const c = {
    v: 2, seizoen: ['vol', 'kort'].includes(b.seizoen) ? b.seizoen : null, jaar: +b.jaar || new Date().getFullYear() + (new Date().getMonth() > 0 ? 1 : 0),
    speler: { naam, bijnaam: schoon(b.bijnaam, 24), land: b.land, leeftijd, hand: b.hand === 'links' ? 'links' : 'rechts' },
    niveau: { b: Math.round(basis * 10) / 10, k: b.hoe === 'realistisch' ? 1 : 0.6, hoe: ['meting', 'zelf', 'realistisch'].includes(b.hoe) ? b.hoe : 'zelf' },
    lengte: b.lengte === 'kort' ? 'kort' : 'echt', school: schoolVan(b.land), spelers: {}, wed: [], hist: [], kaart: null
  };
  maakTour(c, rnd); beginSchool(c, rnd); return c;
}
function beginSchool(c, rnd) {
  Object.assign(c, { fase: 'first', dag: 1, dagen: [], punten: {}, door: [], kaarten: [], veld: [], reserve: [], stand1: null, eind: null, nu: null });
  if (c.jijVrij) c.door.push(JIJ); // wie zijn kaart verliest, begint in de Final Stage
  vulSpelers(c, rnd); startDag(c, rnd);
}

// ---------- de Pro Tour ----------
const rond50 = v => Math.round(v / 50) * 50;
const geldVan = (c, soort, i) => c.seizoen === 'kort' && soort === 'pc' ? rond50(TOUR.SOORT[soort].geld[i] * TOUR.PC.length / TOUR.KORT.length) : TOUR.SOORT[soort].geld[i];
// Het seizoen: [{ soort, naam, maand, plaats }], de Finals als laatste
function kalender(c) {
  const L = (c.seizoen === 'kort' ? TOUR.KORT.map(i => TOUR.PC[i]) : TOUR.PC).map(([maand, plaats], i) => ({ soort: 'pc', naam: TOUR.SOORT.pc.naam + ' ' + (i + 1), maand, plaats }));
  return L.concat({ soort: 'pcf', naam: TOUR.SOORT.pcf.naam, maand: 'november', plaats: 'Minehead' });
}
// De startwereld: alle 128 Tour Card-houders van 2026. Wie buiten de top 64 stond en geen tweejarige kaart had, moet naar Q-School.
function maakTour(c, rnd) {
  c.tour = {}; c.ander = {}; c.evs = []; c.prijs = [];
  const bezet = new Set(Object.values(c.spelers).map(x => x.n)); bezet.add(c.speler.naam);
  for (const p of TOUR.PROFS) {
    if (bezet.has(p.n)) continue;
    const x = { n: p.n, l: p.l, r: Math.round((100 - 3.6 * Math.log(p.nr)) * 10) / 10, e: 1, pos: p.nr };
    if (p.nr <= 64 || p.twee) c.tour['t' + p.nr] = Object.assign(x, { tot: c.jaar, van: c.jaar });
    else verlies(c, 't' + p.nr, x);
  }
  vulAnder(c, rnd); leeftijden(c, rnd);
}
// Tour Card kwijt: volgend jaar met vrijstelling naar Q-School
function verlies(c, id, x) { delete x.tot; delete x.van; delete x.pos; x.vrij = 1; (schoolVan(x.l) === c.school ? c.spelers : c.ander)[id] = x; }
// De sterkste spelers van de andere Q-School (die spelen we niet helemaal uit)
function vulAnder(c, rnd) {
  const school = c.school === 'uk' ? 'eu' : 'uk', bezet = alleNamen(c);
  const erbij = x => { c.nr = (c.nr || 0); c.anr = (c.anr || 0) + 1; c.ander['a' + c.anr] = x; bezet.add(x.n); };
  if (!c.anr) for (const [n, l, r] of ECHT[school]) if (!bezet.has(n)) erbij({ n, l, r, e: 1 });
  for (let i = 0; Object.keys(c.ander).length < 64; i++) {
    const l = kies(VERDEELD[school], rnd), [v, a] = NAMEN[l].map(t => t.split(' ')), n = kies(v, rnd) + ' ' + kies(a, rnd) + (i > 400 ? ' jr. ' + i : '');
    if (!bezet.has(n)) erbij({ n, l, r: Math.round(tussen(79 + 4 * normaal(rnd), 66, 92) * 10) / 10 });
  }
}

// ---------- ouder worden, stoppen en nieuw talent ----------
const alleSpelers = c => [c.tour, c.spelers, c.ander].flatMap(m => Object.entries(m).map(([id, x]) => ({ m, id, x })));
// gb = geboortejaar. gs = 1: bij een echte speler is het geschat, dat tonen we niet
function leeftijden(c, rnd) {
  for (const { x } of alleSpelers(c)) if (!x.gb) {
    if (x.e && TOUR.GEBOREN[x.n]) x.gb = TOUR.GEBOREN[x.n];
    else { x.gb = c.jaar - Math.round(tussen(32 + 8 * normaal(rnd), 18, 52)); if (x.e) x.gs = 1; }
  }
}
// Kans om na dit jaar te stoppen. Wie zijn Tour Card kwijt is, stopt eerder; wie bij de beste 32 hoort, gaat langer door.
function stopKans(lt, kaart, plek) {
  const k = lt < 38 ? 0 : lt < 42 ? 0.02 : lt < 46 ? 0.05 : lt < 50 ? 0.1 : lt < 55 ? 0.18 : lt < 60 ? 0.3 : lt < 65 ? 0.5 : 0.7;
  return tussen(k * (kaart ? 1 : 1.6) * (plek && plek <= 32 ? 0.6 : 1), 0, 0.95);
}
// Na elk seizoen: spelers stoppen, voor elke gestopte prof komt een jong talent, jong groeit en oud levert in
function generatie(c, rnd) {
  const jaar = c.jaar, weg = [], talent = [], bezet = alleNamen(c); let n = 0; leeftijden(c, rnd);
  c.gestopt = c.gestopt || [];
  for (const { m, id, x } of alleSpelers(c)) {
    const lt = jaar - x.gb, prof = m === c.tour || x.exprof === jaar;
    if (rnd() >= stopKans(lt, m === c.tour, prof ? x.pos || x.expos : 0)) continue;
    delete m[id]; if (!prof) continue;
    const g = { n: x.n, l: x.l, j: jaar }; if (!x.gs) g.lt = lt; weg.push(g); n++;
  }
  c.gestopt = weg.concat(c.gestopt).slice(0, 300); for (const g of weg) bezet.add(g.n);
  while (n-- > 0) {
    const school = rnd() < 0.5 ? 'uk' : 'eu'; let l, nm, i = 0;
    do { l = kies(VERDEELD[school], rnd); const [v, a] = NAMEN[l].map(t => t.split(' ')); nm = kies(v, rnd) + ' ' + kies(a, rnd) + (i++ > 200 ? ' jr. ' + i : ''); } while (bezet.has(nm));
    // top: hoe goed dit talent uiteindelijk kan worden, verdeeld zoals de profs van nu
    const top = Math.round((100 - 3.6 * Math.log(1 + 127 * rnd())) * 10) / 10, x = { n: nm, l, gb: jaar + 1 - 17 - Math.floor(rnd() * 5), top, r: Math.round((top - 2 - 4 * rnd()) * 10) / 10 };
    bezet.add(nm); c.tnr = (c.tnr || 0) + 1; (school === c.school ? c.spelers : c.ander)['j' + c.tnr] = x; talent.push({ n: nm, l, lt: jaar + 1 - x.gb });
  }
  for (const { x } of alleSpelers(c)) {
    const lt = jaar + 1 - x.gb, groei = x.top && lt < 27 ? Math.max(0, x.top - x.r) * 0.3 : lt >= 55 ? -0.9 : lt >= 48 ? -0.5 : lt >= 42 ? -0.2 : 0;
    x.r = Math.round(tussen(x.r + groei + 1.3 * normaal(rnd), 58, 101) * 10) / 10;
  }
  c.nieuws = { jaar: jaar + 1, weg, talent };
}

// ---------- ranglijsten ----------
// Een toernooi telt mee tot hetzelfde toernooi 1 jaar (ProTour) of 2 jaar (Order of Merit) later weer gespeeld is,
// en alleen vanaf het jaar waarin iemand zijn kaart kreeg.
const LIJST = {
  oom: { naam: 'Order of Merit', jaren: 2, ok: () => true }, pro: { naam: 'ProTour Order of Merit', jaren: 1, ok: e => e.s === 'pc' },
  pc: { naam: 'Players Championship Order of Merit', jaren: 0, ok: e => e.s === 'pc' }
};
const kaartVan = (c, id) => id === JIJ ? c.kaart : c.tour[id];
function ranglijst(c, welk) {
  const Q = LIJST[welk], evs = c.evs, l = evs[evs.length - 1], geld = {};
  for (const id of Object.keys(c.tour)) geld[id] = 0;
  if (c.kaart) geld[JIJ] = 0;
  // pc: alleen dit jaar. Tussen twee seizoenen in is dat het laatst gespeelde jaar.
  const nu = c.fase === 'tour' || !l ? c.jaar : l.j;
  for (const e of evs) {
    if (!Q.ok(e) || (Q.jaren ? (l.j - e.j) * 1000 + l.i - e.i >= Q.jaren * 1000 : e.j !== nu)) continue;
    e.p.forEach((ids, k) => { const g = geldVan(c, e.s, k); for (const id of ids) if (geld[id] !== undefined && (kaartVan(c, id).van || 0) <= e.j) geld[id] += g; });
  }
  const pos = id => id === JIJ ? 900 : c.tour[id].pos || 500;
  return Object.keys(geld).sort((a, b) => geld[b] - geld[a] || pos(a) - pos(b) || (a < b ? -1 : 1)).map(id => ({ id, geld: geld[id] }));
}

// ---------- een seizoen ----------
function startSeizoen(c, lengte, rnd = Math.random) {
  if (c.fase !== 'klaar') throw new Error('Speel eerst Q-School uit');
  if (!c.seizoen) { if (!['vol', 'kort'].includes(lengte)) throw new Error('Kies een volledig of kort seizoen'); c.seizoen = lengte; }
  delete c.terug;
  const kaart = (m, id, tot) => { const x = m[id]; delete m[id]; delete x.vrij; c.tour[id] = Object.assign(x, { van: c.jaar, tot, pos: 0 }); };
  for (const k of c.kaarten) if (k.id !== JIJ && c.spelers[k.id]) kaart(c.spelers, k.id, c.jaar + 1);
  // De andere school: de sterksten, met een flinke dosis dagvorm
  const sterk = m => { const S = {}; for (const id of Object.keys(m)) S[id] = m[id].r + 4 * normaal(rnd); return Object.keys(S).sort((a, b) => S[b] - S[a]); };
  const n = 8 + SCHOOL[c.school === 'uk' ? 'eu' : 'uk'].viaLijst;
  for (const id of sterk(c.ander).slice(0, n)) kaart(c.ander, id, c.jaar + 1);
  // De laatste kaarten gaan (vereenvoudigd) naar de beste overblijvers, zoals via de Challenge en Development Tour
  const over = 128 - Object.keys(c.tour).length - (c.kaart ? 1 : 0), rest = Object.assign({}, c.spelers, c.ander);
  sterk(rest).slice(0, Math.max(0, over)).forEach((id, i) => kaart(c.spelers[id] ? c.spelers : c.ander, id, c.jaar + (i < 6 ? 1 : 0)));
  leeftijden(c, rnd); c.fase = 'tour'; c.ev = 0; c.nu = null; c.laatst = null;
}

// Plaatsingsschema: 1 en 2 kunnen elkaar pas in de finale treffen
function plekken(n) { let a = [0]; while (a.length < n) { const m = a.length * 2; a = a.flatMap(x => [x, m - 1 - x]); } return a; }
function veldVan(c, E, mee, rnd) {
  if (E.soort === 'pcf') { const L = ranglijst(c, 'pc').slice(0, 64).map(x => x.id); return plekken(64).map(i => L[i]); }
  let L = ranglijst(c, 'pro').map(x => x.id); if (!mee) L = L.filter(id => id !== JIJ);
  const inval = Object.keys(c.spelers).sort((a, b) => c.spelers[b].r - c.spelers[a].r); // iemand zonder kaart vult een lege plek
  while (L.length < 128) L.push(inval.shift());
  // 32 geplaatste spelers verdeeld over het schema, de rest wordt geloot
  const vrij = schud(L.slice(32), rnd), p = plekken(32), uit = [];
  for (const i of p) uit.push(L[i], vrij.pop(), vrij.pop(), vrij.pop());
  return uit;
}
const geplaatst = c => ranglijst(c, 'pc').slice(0, 64).some(x => x.id === JIJ);

function volgendToernooi(c, mee, rnd = Math.random) {
  if (c.fase !== 'tour') throw new Error('Er is nu geen seizoen bezig');
  if (c.nu) throw new Error('Speel eerst je wedstrijd');
  const K = kalender(c), E = K[c.ev];
  if (mee && !(E.soort === 'pc' ? c.kaart : c.kaart && geplaatst(c))) throw new Error('Je bent niet geplaatst voor dit toernooi');
  if (E.soort === 'pcf' && !mee && c.kaart && geplaatst(c)) throw new Error('Je bent geplaatst voor de Finals: die sla je niet over');
  if (!mee) delete c.terug;
  const veld = veldVan(c, E, mee, rnd), vorm = {};
  for (const id of veld) if (id !== JIJ) vorm[id] = Math.round((sp(c, id).r + 4 * normaal(rnd)) * 10) / 10;
  c.nu = { s: E.soort, over: veld, vorm, uit: [] };
  toernooiLoop(c, rnd);
}
const boVan = (soort, lengte, n) => { const b = TOUR.SOORT[soort].bo[lengte]; return b[n] || b.x; };
const tourRonde = n => n === 2 ? 'Finale' : n === 4 ? 'Halve finale' : n === 8 ? 'Kwartfinale' : 'Laatste ' + n;
function toernooiLoop(c, rnd) {
  const T = c.nu, E = kalender(c)[c.ev];
  while (T.over.length > 1) {
    const n = T.over.length, ronde = tourRonde(n), door = [], weg = [];
    const k = T.over.indexOf(JIJ); let w = null;
    if (k >= 0) {
      w = c.wed.find(x => x.jaar === c.jaar && x.fase === 'tour' && x.ev === c.ev && x.ronde === ronde);
      if (!w) {
        const tid = T.over[k ^ 1], tg = sp(c, tid);
        c.wed.push({ id: nieuwId(rnd), jaar: c.jaar, toernooi: E.naam, fase: 'tour', ev: c.ev, ronde, tid, tn: tg.n, tl: tg.l, gem: Math.round(tussen(gemVan(c, tg.r) * (1 + 0.03 * normaal(rnd)), 12, 115) * 10) / 10, bo: boVan(T.s, c.lengte, n), st: 'open' });
        return;
      }
      if (w.st === 'open') return;
    }
    for (let i = 0; i < n; i += 2) {
      const a = T.over[i], b = T.over[i + 1];
      const s = a === JIJ ? w.legs : b === JIJ ? [w.legs[1], w.legs[0]] : speelSim(T.vorm[a], T.vorm[b], boVan(T.s, 'echt', n), rnd);
      if (s[0] > s[1]) { door.push(a); weg.push(b); } else { door.push(b); weg.push(a); }
    }
    if (n <= 64) T.uit.unshift(weg);
    if (weg.includes(JIJ)) T.jij = { ronde, geld: n <= 64 ? geldVan(c, T.s, Math.log2(n)) : 0 };
    T.over = door;
  }
  T.uit.unshift(T.over);
  if (T.over[0] === JIJ) T.jij = { ronde: 'Winnaar', geld: geldVan(c, T.s, 0) };
  c.evs.push({ j: c.jaar, i: c.ev, s: T.s, p: T.uit });
  c.evs = c.evs.filter(e => e.j > c.jaar - 2 || (e.j === c.jaar - 2 && e.i > c.ev));
  if (T.jij) c.prijs.push(Object.assign({ j: c.jaar, i: c.ev, naam: E.naam }, T.jij));
  c.laatst = { naam: E.naam, wie: naamVan(c, T.over[0]), jij: T.jij || null };
  c.nu = null; c.ev++;
  if (c.ev === kalender(c).length) eindeSeizoen(c);
}
// Wie houdt zijn kaart? Top 64 van de Order of Merit, of een kaart die nog een jaar geldt
function eindeSeizoen(c) {
  const O = ranglijst(c, 'oom'); c.fase = 'einde';
  O.forEach((x, i) => { const k = kaartVan(c, x.id); if (i < 64) k.tot = Math.max(k.tot, c.jaar + 1); if (x.id !== JIJ) k.pos = i + 1; });
  const me = O.findIndex(x => x.id === JIJ);
  c.balans = { jaar: c.jaar, plek: me + 1, geld: me < 0 ? 0 : O[me].geld, houdt: !!c.kaart && c.kaart.tot > c.jaar, een: naamVan(c, O[0].id) };
}

// Naar het volgende jaar. Zonder Tour Card wordt het hele seizoen eerst zonder jou gespeeld.
function volgendJaar(c, rnd = Math.random, lengte) {
  if (c.fase !== 'klaar' && c.fase !== 'einde') throw new Error('Dit jaar is nog bezig');
  if (c.fase === 'klaar') {
    if (c.kaart) throw new Error('Begin eerst aan het seizoen');
    const pl = c.eind.indexOf(JIJ) + 1;
    c.hist.push({ jaar: c.jaar, wat: SCHOOL[c.school].naam, uit: pl ? 'Final Stage, plaats ' + pl + ' op de lijst' : 'First Stage' });
    startSeizoen(c, lengte || 'vol', rnd); while (c.fase === 'tour') volgendToernooi(c, false, rnd);
  } else c.hist.push({ jaar: c.jaar, wat: 'Pro Tour', uit: c.balans.plek + 'e op de Order of Merit' });
  delete c.terug;
  const had = !!c.kaart;
  if (c.kaart && c.kaart.tot <= c.jaar) c.kaart = null;
  // Vrijstelling geldt één keer
  for (const m of [c.spelers, c.ander]) for (const x of Object.values(m)) delete x.vrij;
  for (const id of Object.keys(c.tour)) if (c.tour[id].tot <= c.jaar) { const x = c.tour[id]; delete c.tour[id]; x.exprof = c.jaar; x.expos = x.pos; verlies(c, id, x); }
  generatie(c, rnd);
  // De andere school blijft een groep van 64: de zwaksten stoppen
  const A = Object.keys(c.ander).sort((a, b) => c.ander[b].r - c.ander[a].r); for (const id of A.slice(56)) delete c.ander[id];
  vulAnder(c, rnd);
  c.jaar++; c.speler.leeftijd++;
  c.jijVrij = had && !c.kaart; c.zonder = !!c.kaart;
  beginSchool(c, rnd);
  if (c.zonder) { while (c.fase !== 'klaar') verder(c, rnd); startSeizoen(c, null, rnd); }
  else if (c.jijVrij) while (c.fase === 'first') verder(c, rnd);
}
function nieuwId(rnd) { let id = 'w'; for (let i = 0; i < 9; i++) id += Math.floor(rnd() * 36).toString(36); return id; }

// Saves van vóór de Pro Tour (v1) krijgen de dartwereld erbij; alles wat al gespeeld is blijft staan
function migreer(c, rnd = Math.random) { if (c.v >= 2) return false; maakTour(c, rnd); for (const id of Object.keys(c.spelers)) if (/^t/.test(id)) { c.ander[id] = c.spelers[id]; delete c.spelers[id]; } c.v = 2; c.seizoen = null; return true; }

// ---------- uitslagen ----------
const STATS = { darts: 1e5, sum: 1e6, t180: 200, t140: 500, t100: 1000, hi: 180, hco: 170, dAtt: 1e4, dHit: 100, best: 1000, wDarts: 1e5, wLegs: 100, f9s: 1e5, f9d: 1e4 };
function stSchoon(s) { if (!s || typeof s !== 'object') return null; const o = {}; for (const [k, max] of Object.entries(STATS)) o[k] = tussen(Math.round(+s[k]) || 0, 0, max); return o; }
function legsOk(legs, bo) {
  const n = nodig(bo);
  if (!Array.isArray(legs) || legs.length !== 2 || !legs.every(x => Number.isInteger(x) && x >= 0) || Math.max(...legs) !== n || Math.min(...legs) >= n) throw new Error('Dat kan niet bij best of ' + bo + ': de winnaar heeft ' + n + ' legs, de verliezer minder');
}
const speelDoor = (c, rnd) => c.fase === 'tour' ? toernooiLoop(c, rnd) : loop(c, rnd);
// Verwerkt een uitslag. Dezelfde uitslag twee keer = één keer tellen. Een andere uitslag voor dezelfde wedstrijd = verbeteren.
// Geeft de nieuwe carrière terug (bij verbeteren wordt vanaf de stand van vóór die wedstrijd opnieuw doorgespeeld).
function uitslag(c, id, u, rnd = Math.random) {
  let w = c.wed.find(x => x.id === id);
  if (!w) throw new Error('Deze wedstrijd hoort niet (meer) bij je carrière');
  legsOk(u.legs, w.bo);
  const vul = x => Object.assign(x, { st: 'klaar', legs: u.legs.slice(), bron: ['app', 'hand', 'koppel'].includes(u.bron) ? u.bron : 'hand', at: Date.now(), s: [stSchoon(u.s && u.s[0]), stSchoon(u.s && u.s[1])] }, u.wk ? { wk: u.wk } : {});
  if (w.st === 'klaar') {
    const gelijk = w.legs[0] === u.legs[0] && w.legs[1] === u.legs[1];
    if (gelijk && (!u.s || JSON.stringify(w.s) === JSON.stringify([stSchoon(u.s[0]), stSchoon(u.s[1])]))) return { c, dubbel: true };
    if (gelijk) { vul(w); return { c, verbeterd: true }; }
    if (c.terug && c.terug.id === id) {
      const oud = JSON.parse(c.terug.z ? zlib.inflateRawSync(Buffer.from(c.terug.z, 'base64')).toString('utf8') : c.terug.c); w = oud.wed.find(x => x.id === id);
      const terug = c.terug; if (!oud.tour) migreer(oud, rnd);
      vul(w); speelDoor(oud, rnd); oud.terug = terug;
      return { c: oud, verbeterd: true };
    }
    throw new Error('Alleen de uitslag van je laatste wedstrijd kun je nog verbeteren; daarna is er al verder gespeeld');
  }
  const kopie = Object.assign({}, c); delete kopie.terug;
  c.terug = { id, z: zlib.deflateRawSync(JSON.stringify(kopie)).toString('base64') };
  vul(w); speelDoor(c, rnd);
  return { c };
}

// ---------- wat de app te zien krijgt ----------
function view(c) {
  const rij = (id, p, i) => ({ nr: i + 1, n: naamVan(c, id), l: id === JIJ ? c.speler.land : sp(c, id).l, p: p[0], s: p[1], jij: id === JIJ ? 1 : 0 });
  const lijst = L => { const A = L.map(([id, a, b], i) => rij(id, [a, b], i)), me = A.find(x => x.jij); return { top: A.slice(0, 20), jij: me && me.nr > 20 ? me : null, n: A.length }; };
  const nu = volgorde(c).map(id => [id].concat(c.punten[id])), F = FASE[c.fase];
  const pro = c.fase === 'tour' || c.fase === 'einde', K = pro ? kalender(c) : null, E = c.fase === 'tour' ? K[c.ev] : null, O = pro ? ranglijst(c, 'oom') : null;
  const plek = L => { const i = L.findIndex(x => x.id === JIJ); return i < 0 ? null : { nr: i + 1, geld: L[i].geld }; };
  const vandaag = c.wed.filter(w => w.jaar === c.jaar && w.fase === c.fase && w.dag === c.dag);
  return {
    jaar: c.jaar, speler: c.speler, land: LANDEN[c.speler.land], niveau: c.niveau, lengte: c.lengte, kaart: c.kaart, hist: c.hist,
    school: { naam: SCHOOL[c.school].naam, plaats: SCHOOL[c.school].plaats, viaLijst: SCHOOL[c.school].viaLijst },
    seizoen: c.seizoen, prijs: c.prijs, nieuws: c.nieuws && c.nieuws.jaar === c.jaar ? c.nieuws : null, jijVrij: !!c.jijVrij,
    tour: pro ? { nr: c.ev, van: K.length, volgende: E && Object.assign({ geld: geldVan(c, E.soort, 0), bo: boVan(E.soort, c.lengte, E.soort === 'pc' ? 128 : 64), ronden: (E.soort === 'pc' ? [128] : []).concat(64, 32, 16, 8, 4, 2).map(n => ({ r: tourRonde(n), bo: boVan(E.soort, c.lengte, n), geld: n > 64 ? 0 : geldVan(c, E.soort, Math.log2(n)) })), mag: !!c.kaart && (E.soort === 'pc' || geplaatst(c)) }, E), bezig: !!c.nu, laatst: c.laatst, balans: c.fase === 'einde' ? c.balans : null, oom: plek(O), pro: plek(ranglijst(c, 'pro')), pc: plek(ranglijst(c, 'pc')) } : null,
    fase: c.fase, faseNaam: F ? F.naam : pro ? 'Pro Tour' : 'Afgelopen', dag: c.dag, dagen: F ? F.dagen : 0,
    open: openWed(c), over: vandaag.length > 0 || c.over.includes(JIJ),
    meedoen: c.fase === 'first' ? !c.door.includes(JIJ) || c.dagen.some(d => d.fase === 'first' && d.dag === c.dag && d.wie.includes(JIJ)) : c.fase === 'final' ? c.veld.includes(JIJ) : false,
    door: c.door.includes(JIJ), stand1: c.stand1 ? lijst(c.stand1) : c.fase === 'first' ? lijst(nu) : null, stand2: c.fase === 'first' ? null : lijst(nu),
    dagLijst: c.dagen.map(d => ({ fase: FASE[d.fase].naam, dag: d.dag, wie: d.wie.map(id => ({ n: naamVan(c, id), jij: id === JIJ ? 1 : 0 })) })),
    kaarten: c.kaarten.map(k => ({ n: naamVan(c, k.id), hoe: k.hoe, jij: k.id === JIJ ? 1 : 0 })),
    wed: c.wed, laatste: c.terug ? c.terug.id : null
  };
}

// Het grotere overzicht: ranglijsten, spelers en kalender (alleen opgehaald als je die tabbladen opent)
function wereld(c) {
  const N = id => ({ n: naamVan(c, id), l: id === JIJ ? c.speler.land : sp(c, id).l, jij: id === JIJ ? 1 : 0 }), begonnen = !!c.seizoen;
  const titels = {}; for (const e of c.evs) titels[e.p[0][0]] = (titels[e.p[0][0]] || 0) + 1;
  const oom = ranglijst(c, 'oom');
  return {
    lijsten: Object.keys(LIJST).map(k => ({ k, naam: LIJST[k].naam, L: ranglijst(c, k).map(x => Object.assign(N(x.id), { g: x.geld })) })),
    gestopt: c.gestopt || [],
    spelers: oom.map((x, i) => Object.assign(N(x.id), { nr: i + 1, g: x.geld, t: titels[x.id] || 0, tot: (kaartVan(c, x.id) || {}).tot, gem: x.id === JIJ ? null : Math.round(gemVan(c, c.tour[x.id].r) * 10) / 10, e: x.id === JIJ || c.tour[x.id].e ? 1 : 0, lt: x.id === JIJ ? c.speler.leeftijd : c.tour[x.id].gs || !c.tour[x.id].gb ? null : c.jaar - c.tour[x.id].gb })),
    kalender: begonnen ? kalender(c).map((E, i) => {
      const e = c.evs.find(q => q.j === c.jaar && q.i === i), p = c.prijs.find(q => q.j === c.jaar && q.i === i);
      return Object.assign({}, E, { klaar: !!e, nu: c.fase === 'tour' && c.ev === i ? 1 : 0, geld: geldVan(c, E.soort, 0), jij: p ? { ronde: p.ronde, geld: p.geld } : null }, e ? { top: e.p.slice(0, 4).map(ids => ids.map(N)) } : {});
    }) : []
  };
}

module.exports = { startSeizoen, volgendToernooi, ranglijst, kalender, wereld, migreer, naamVan, geldVan, nieuw, verder, uitslag, volgendJaar, view, openWed, gemVan, nodig, legsOk, schoolVan, LANDEN, JIJ };
