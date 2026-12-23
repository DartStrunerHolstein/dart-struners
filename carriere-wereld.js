// De Dart Struners – Carrière: de spelregels van de dartwereld (geen scherm, geen opslag, geen netwerk).
// Stap 1: Q-School (UK en European), zoals in 2026:
//   First Stage  3 dagen, best of 9. Wie bij de laatste 16 komt, gaat door. De rest van het veld van 128 komt van de puntenlijst.
//   Final Stage  4 dagen, best of 11, 128 spelers. De laatste twee van elke dag krijgen een Tour Card (2 jaar).
//                Daarna nog kaarten via de Order of Merit: 5 in de UK, 8 in Europa.
//   1 punt per gewonnen wedstrijd (voorronde telt niet mee); bij gelijke punten telt het saldo in legs.
// Stap 2: de Pro Tour. 128 Tour Card-houders spelen Players Championships en de Players Championship Finals. Aan het eind van het
//   jaar houdt de top 64 van de Order of Merit zijn kaart, net als wie een kaart heeft die nog een jaar geldt. De rest moet terug naar Q-School.
// Stap 3a: European Tour (48 spelers, met kwalificatie), Challenge Tour (zonder Tour Card) en Development Tour (16 tot en met 24 jaar).
// Stap 3b: zes majors. World Masters (sets), UK Open (elke ronde opnieuw loten), World Matchplay (twee legs verschil), World Grand Prix (sets),
//   European Championship en de Grand Slam (groepen van drie).
// Stap 4: WK, Premier League, World Series en WDF. De regels daarvan staan in carriere-groot.js.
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
  CRO: 'Kroatië', SVN: 'Slovenië', LAT: 'Letland', LTU: 'Litouwen', TUR: 'Turkije', DEN: 'Denemarken', SWE: 'Zweden', NOR: 'Noorwegen', FIN: 'Finland',
  USA: 'Verenigde Staten', CAN: 'Canada', AUS: 'Australië', NZL: 'Nieuw-Zeeland', RSA: 'Zuid-Afrika', JPN: 'Japan',
  PHI: 'Filipijnen', HKG: 'Hongkong', CHN: 'China', IND: 'India', MAS: 'Maleisië', SIN: 'Singapore'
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
const alleNamen = c => new Set([c.speler.naam].concat(...[c.spelers, c.tour, c.ander, c.gast].map(m => Object.values(m || {}).map(x => x.n)), (c.gestopt || []).map(x => x.n)));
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
// Een wedstrijd met sets (uitslag in sets) of met twee legs verschil; w = { bo, sets, tm }
function speelMaj(ra, rb, w, rnd) {
  if (!w.sets && !w.tm) return speelSim(ra, rb, w.bo, rnd);
  const s = [0, 0], p = 1 / (1 + Math.exp(-0.06 * (ra - rb)));
  while (!uitslagKlaar(s, w)) { if (w.sets) { const l = speelSim(ra, rb, w.sets, rnd); s[l[0] > l[1] ? 0 : 1]++; } else s[rnd() < p ? 0 : 1]++; }
  return s;
}
// Is het beslist? Bij twee legs verschil (tm) hooguit 3 legs langer: 10-8, 11-9, 12-10, 13-11 of 13-12
function uitslagKlaar(s, w) { const n = nodig(w.bo), h = Math.max(...s); return h >= n && (!w.tm || h - Math.min(...s) >= 2 || h >= n + 3); }
function tel(c, id, ptn, saldo) { const q = c.punten[id] = c.punten[id] || [0, 0]; q[0] += ptn; q[1] += saldo; }
const volgorde = c => Object.keys(c.punten).sort((a, b) => c.punten[b][0] - c.punten[a][0] || c.punten[b][1] - c.punten[a][1] || (a < b ? -1 : 1));
const sp = (c, id) => (c.tour && c.tour[id]) || c.spelers[id] || (c.ander && c.ander[id]) || (c.gast && c.gast[id]) || {};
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

// ---------- het toernooischema (bracket) ----------
// c.schema = { k, naam, sub, delen: [{ naam, eind, ron: [{ r, n, p: [[a, b, legs a, legs b], ...] }] }] }. Een deel is een stuk waarin de
// winnaars steeds naast elkaar doorschuiven (kwalificatie en hoofdtoernooi zijn dus twee delen); eind = hoeveel er dan overblijven.
// Iedereen speelt de lengte die jij koos; alleen toernooien waar jij niet aan meedoet zijn altijd echte lengte.
// De andere wedstrijden van een ronde worden gespeeld zodra jouw wedstrijd klaarstaat. Zo weet je tegen wie je daarna moet.
function schemaVan(c, houder, k, naam, sub) { if (!houder.schema || houder.schema.k !== k) houder.schema = { k, naam, sub, delen: [] }; return houder.schema; }
function rondeIn(sch, deel, eind, r, n, paren, sim) {
  let d = sch.delen[sch.delen.length - 1]; if (!d || d.naam !== deel) sch.delen.push(d = { naam: deel, eind, ron: [] });
  let R = d.ron[d.ron.length - 1];
  if (!R || R.n !== n) d.ron.push(R = { r, n, p: paren.map(([a, b]) => !a || !b || a === JIJ || b === JIJ ? [a, b] : [a, b].concat(sim(a, b))) });
  return R;
}
const winnaarVan = p => !p[1] ? p[0] : !p[0] ? p[1] : p[2] === undefined ? null : p[2] > p[3] ? p[0] : p[1];
// Tegen wie speel je als je deze wedstrijd wint?
function hierna(c) {
  const d = c.schema && c.schema.delen[c.schema.delen.length - 1], R = d && d.ron[d.ron.length - 1]; if (!R || !openWed(c) || R.p.length <= d.eind) return null;
  const q = R.p[R.p.findIndex(p => p.includes(JIJ)) ^ 1], id = q && winnaarVan(q); if (!id) return null;
  const x = sp(c, id), l = q[0] === id ? q[1] : q[0];
  return Object.assign({ n: x.n, l: x.l, gem: Math.round(gemVan(c, x.r) * 10) / 10 }, l ? { van: naamVan(c, l), legs: [Math.max(q[2], q[3]), Math.min(q[2], q[3])] } : {});
}
function schemaUit(c) {
  const S = c.schema; if (!S) return null;
  const N = id => id ? [naamVan(c, id), id === JIJ ? c.speler.land : sp(c, id).l, id === JIJ ? 1 : 0] : null;
  return { k: S.k, naam: S.naam, sub: S.sub, delen: S.delen.map(d => {
    const l = d.ron[d.ron.length - 1], later = []; for (let n = l.p.length; n > d.eind; n /= 2) later.push(d.eind === 8 && !S.sub ? 'Voorronde' : S.sub ? rondeNaam(S.sub.startsWith('Final') ? 'final' : 'first', n) : d.naam === 'Kwalificatie' ? 'Kwalificatie' : tourRonde(n));
    return { naam: d.naam, eind: d.eind, later, ron: d.ron.map(R => ({ r: R.r, p: R.p.map(([a, b, x, y]) => [N(a), N(b)].concat(x === undefined ? [] : [x, y])) })) };
  }) };
}

// Speelt de dag door tot jij aan de beurt bent, of tot de dag klaar is
function loop(c, rnd) {
  const F = FASE[c.fase];
  while (c.over.length > F.doel) {
    const n = c.over.length, voor = n > 256, m = voor ? n - 256 : n / 2; // voorronde: precies genoeg wedstrijden om op 256 te komen
    const paren = []; for (let i = 0; i < m; i++) paren.push([c.over[2 * i], c.over[2 * i + 1]]);
    const mijn = paren.find(p => p.includes(JIJ)), ronde = rondeNaam(c.fase, n);
    const sch = schemaVan(c, c, c.jaar + '/' + c.fase + '/' + c.dag, SCHOOL[c.school].naam, F.naam + ' dag ' + c.dag);
    const R = rondeIn(sch, voor ? 'Voorronde' : 'Schema', voor ? m : F.doel, ronde, n, paren, (a, b) => speelSim(c.spelers[a].r, c.spelers[b].r, F.bo[c.zonder ? 'echt' : c.lengte], rnd));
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
    if (mijn) R.p[paren.indexOf(mijn)].splice(2, 2, ...(mijn[0] === JIJ ? w.legs : [w.legs[1], w.legs[0]]));
    for (const [i, p] of paren.entries()) {
      const s = R.p[i].slice(2);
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
// Kort seizoen: minder toernooien, met het prijzengeld omgerekend zodat het jaar evenveel waard is
const KORTER = { pc: TOUR.PC.length / TOUR.KORT.length, et: TOUR.ET.length / TOUR.ET.filter(x => x[3]).length, ct: 24 / 8, dt: 24 / 8, pl: 2, ws: 2 };
const geldVan = (c, soort, i) => c.seizoen === 'kort' && KORTER[soort] ? rond50(TOUR.SOORT[soort].geld[i] * KORTER[soort]) : TOUR.SOORT[soort].geld[i];
// De majors met kwalificatie via de ranglijsten. Een seizoen dat al liep vóór stap 3b (kv 3) wordt zonder uitgespeeld. De World Masters
// plaatst op de Order of Merit van vorig jaar: in het allereerste seizoen van een carrière is die er nog niet, dus dan is hij er niet (c.wm).
const MAJORS = Object.keys(TOUR.SOORT).filter(k => TOUR.SOORT[k].maj), isMajor = s => MAJORS.includes(s);
const MAAND = ' januari februari maart april mei juni juli augustus september oktober november december'.split(' ');
// Datums als 'jjjj-mm-dd'. Het schema van 2026 schuift elk jaar hooguit een paar dagen op, zodat elk toernooi op dezelfde weekdag blijft.
const DAGMS = 864e5, iso = ms => new Date(ms).toISOString().slice(0, 10);
const week1 = j => { const d = Date.UTC(j, 0, 4); return d - ((new Date(d).getUTCDay() + 6) % 7) * DAGMS; }; // de maandag van week 1
const dagIn = (jaar, md, erbij = 0) => iso(Date.UTC(2026, Math.floor(md / 100) - 1, md % 100) - week1(2026) + week1(jaar) + erbij * DAGMS);
const BEGIN = 112; // de dag na Q-School begint het seizoen
const later = (c, d) => { if (c.vd && d > c.vd) c.vd = d; };
// De dagen van Q-School: 3 dagen First Stage (vanaf 5 januari), daarna 4 dagen Final Stage
const qsDag = (c, fase, dag) => dagIn(c.jaar, 105, (fase === 'final' ? 3 : 0) + dag - 1);
// Het seizoen: [{ soort, naam, maand, plaats, van, tot }], de Finals als laatste.
// Een seizoen dat al liep toen de andere tours erbij kwamen (geen kv), wordt uitgespeeld met alleen de Players Championships.
const oudSeizoen = c => !c.kv && (c.fase === 'tour' || c.fase === 'einde');
function kalender(c) {
  const kort = c.seizoen === 'kort', loopt = c.fase === 'tour' || c.fase === 'einde', stap4 = !loopt || c.kv >= 5, L = [], bij = (d, soort, naam, plaats, maand, e = 0) => L.push({ d, soort, naam, maand: maand || MAAND[Math.floor(d / 100)], plaats, van: dagIn(c.jaar || 2026, d, e), tot: dagIn(c.jaar || 2026, d, e + (soort === 'et' || soort === 'pcf' ? 2 : TOUR.SOORT[soort].dagen || 0)) }); // e: zoveelste dag van een weekend
  (kort ? TOUR.KORT : TOUR.PC.map((_, i) => i)).forEach((q, i) => bij(TOUR.PCD[q], 'pc', TOUR.SOORT.pc.naam + ' ' + (i + 1), TOUR.PC[q][1], TOUR.PC[q][0]));
  if (!oudSeizoen(c)) {
    for (const [naam, d, plaats, k] of TOUR.ET) if (!kort || k) bij(d, 'et', naam, plaats);
    for (const [soort, W] of [['ct', TOUR.CT], ['dt', TOUR.DT]]) { let nr = 0; for (const [d, plaats, n, k] of W) for (let i = 0; i < (kort ? k : n); i++) bij(d, soort, TOUR.SOORT[soort].naam + ' ' + ++nr, plaats, null, Math.floor(i / 2)); }
    if (!loopt || c.kv >= 4) for (const s of MAJORS) if (s !== 'wk') if (s !== 'wm' || (loopt ? c.wm : (c.evs || []).length)) bij(TOUR.SOORT[s].d, s, TOUR.SOORT[s].naam, TOUR.SOORT[s].plaats);
    if (stap4) G.kalender(kort, bij); // een seizoen dat al liep vóór stap 4 (kv 4) wordt zonder uitgespeeld
    L.sort((a, b) => (a.van < b.van ? -1 : a.van > b.van ? 1 : a.d - b.d));
  }
  bij(1127, 'pcf', TOUR.SOORT.pcf.naam, 'Minehead');
  if (stap4 && !oudSeizoen(c)) bij(TOUR.SOORT.wk.d, 'wk', TOUR.SOORT.wk.naam, TOUR.SOORT.wk.plaats); // tot in januari; daarna wordt bepaald wie zijn kaart houdt
  return L.map(({ soort, naam, maand, plaats, van, tot }) => ({ soort, naam, maand, plaats, van, tot }));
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
  oom: { naam: 'Order of Merit', jaren: 2, ok: () => true }, pro: { naam: 'ProTour Order of Merit', jaren: 1, ok: e => e.s === 'pc' || e.s === 'et' },
  pc: { naam: 'Players Championship Order of Merit', jaren: 0, ok: e => e.s === 'pc' },
  et: { naam: 'European Tour Order of Merit', jaren: 0, ok: e => e.s === 'et' },
  ct: { naam: 'Challenge Tour Order of Merit', los: 'ct' }, dt: { naam: 'Development Tour Order of Merit', los: 'dt' }, // eigen lijst, ook voor spelers zonder kaart
  ws: { naam: 'World Series Order of Merit', los: 'ws', pt: 1 }, wdf: { naam: 'WDF-ranglijst', los: 'wdf', pt: 1 } // pt: punten in plaats van geld
};
// Hoe ver in het jaar een toernooi valt (0 tot 1). Zo kloppen de periodes ook als de kalender het ene jaar langer is dan het andere.
// d = de dag van het jaar (sinds stap 4: dan klopt het ook als er toernooien bij komen); oudere uitslagen rekenen met hun nummer in de kalender.
const plekInJaar = (c, e) => e.d !== undefined ? e.d / 365 : (e.i + 1) / (e.n || (c.seizoen === 'kort' ? 13 : 35));
const dagVan = E => Math.round((Date.parse(E.van) - week1(+E.van.slice(0, 4))) / DAGMS);
// Uitslagen van vóór stap 4 krijgen alsnog hun dag: het toernooi van die soort dat er qua nummer het dichtst bij ligt
function dagenBij(c, K) {
  for (const e of c.evs) if (e.d === undefined) {
    const doel = plekInJaar(c, e) * K.length - 1, i = e.j === c.jaar && K[e.i] && K[e.i].soort === e.s ? e.i : K.reduce((b, E, q) => E.soort === e.s && (b < 0 || Math.abs(q - doel) < Math.abs(b - doel)) ? q : b, -1);
    e.d = i < 0 ? Math.round(plekInJaar(c, e) * 330) : dagVan(K[i]);
  }
}
const vervallen = (c, e, l, jaren) => l.j - e.j > jaren || (l.j - e.j === jaren && plekInJaar(c, l) >= plekInJaar(c, e));
const kaartVan = (c, id) => id === JIJ ? c.kaart : c.tour[id];
function ranglijst(c, welk) {
  if (LIJST[welk].los) { const G = (c.los || {})[LIJST[welk].los] || {}, O = welk === 'ws' ? ranglijst(c, 'oom').map(x => x.id) : [], n = id => (O.indexOf(id) + 1) || 999; // World Series: bij gelijke punten telt de Order of Merit
    return Object.keys(G).sort((a, b) => G[b] - G[a] || n(a) - n(b) || (a < b ? -1 : 1)).map(id => ({ id, geld: G[id] })); }
  const Q = LIJST[welk], evs = c.evs, l = evs[evs.length - 1], geld = {};
  for (const id of Object.keys(c.tour)) geld[id] = 0;
  if (c.kaart) geld[JIJ] = 0;
  // pc: alleen dit jaar. Tussen twee seizoenen in is dat het laatst gespeelde jaar.
  const nu = c.fase === 'tour' || !l ? c.jaar : l.j;
  for (const e of evs) {
    if (!Q.ok(e) || (Q.jaren ? vervallen(c, e, l, Q.jaren) : e.j !== nu)) continue;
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
  const n = Math.max(0, Math.min(8 + SCHOOL[c.school === 'uk' ? 'eu' : 'uk'].viaLijst, 128 - Object.keys(c.tour).length - (c.kaart ? 1 : 0)));
  for (const id of sterk(c.ander).slice(0, n)) kaart(c.ander, id, c.jaar + 1);
  // De laatste kaarten gaan (vereenvoudigd) naar de beste overblijvers, voor een jaar (het eerste seizoen zes voor twee jaar: toen was er nog geen Challenge en Development Tour)
  const over = 128 - Object.keys(c.tour).length - (c.kaart ? 1 : 0), rest = Object.assign({}, c.spelers, c.ander);
  sterk(rest).slice(0, Math.max(0, over)).forEach((id, i) => kaart(c.spelers[id] ? c.spelers : c.ander, id, c.jaar + (!c.promo && i < 6 ? 1 : 0)));
  leeftijden(c, rnd); c.fase = 'tour'; c.ev = 0; c.nu = null; c.laatst = null;
  c.kv = 5; c.wm = c.evs.length ? 1 : 0; c.los = { ct: {}, dt: {}, ws: {}, wdf: {} }; c.klein = []; G.gasten(c); G.plKies(c, rnd);
  if (c.vd) { c.vd = dagIn(c.jaar, BEGIN); c.in = []; } else doorspoelen(c, rnd);
}

// Plaatsingsschema: 1 en 2 kunnen elkaar pas in de finale treffen
function plekken(n) { let a = [0]; while (a.length < n) { const m = a.length * 2; a = a.flatMap(x => [x, m - 1 - x]); } return a; }
const jeugd = lt => lt >= 16 && lt <= 24;
// Mag jij meedoen? Met kaart: Pro Tour en European Tour. Zonder: Challenge Tour. Development Tour: 16 tot en met 24 en niet in de top 64.
function kan(c, E) {
  if (E.soort === 'ct') return !c.kaart;
  if (E.soort === 'dt') return jeugd(c.speler.leeftijd) && !(c.kaart && ranglijst(c, 'oom').slice(0, 64).some(x => x.id === JIJ));
  const g = G.kan(c, E.soort); if (g !== undefined) return g;
  if (isMajor(E.soort)) return !!c.kaart && !!majorVia(c, E.soort);
  return !!c.kaart && (E.soort !== 'pcf' || geplaatst(c));
}
// Hoe doe jij mee aan een major? null = niet geplaatst
function majorVia(c, s) {
  if (s === 'wk') return G.via(c, s);
  if (s === 'uk') return 'uk' + Math.min(4, 1 + Math.floor((127 - plekOp(c, 'oom')) / 32)); // hoe hoger je staat, hoe later je instroomt
  if (s === 'gs') return gsVeld(c, true).top.includes(JIJ) ? 'geplaatst' : 'kwal';
  if (s === 'ek') return plekOp(c, 'et') < 32 ? 'direct' : null;
  if (s === 'wm') { const p = plekOp(c, 'oom'); return p < 16 ? 'geplaatst' : p < 24 ? 'direct' : p < 88 ? 'voor' : null; }
  const V = etVeld(c, true); return V.top.includes(JIJ) ? 'geplaatst' : V.direct.includes(JIJ) ? 'direct' : null;
}
const plekOp = (c, k) => { const i = ranglijst(c, k).findIndex(x => x.id === JIJ); return i < 0 ? 999 : i; };
// Vraagt dit toernooi iets van jou? Meedoen kan, of het zijn de Finals en je bent prof. Bij de WDF alleen als je bent ingeschreven.
const stopt = (c, E, i) => { const g = G.kan(c, E.soort) === undefined ? undefined : G.stopt(c, E, i); return g !== undefined ? g : kan(c, E) || E.soort === 'pcf' && !!c.kaart; };
// Toernooien waar jij niet aan mee kunt doen, worden vanzelf gespeeld (behalve de Finals als je prof bent: dat wil je weten)
function doorspoelen(c, rnd) {
  const K = kalender(c);
  while (c.fase === 'tour' && !c.nu && !stopt(c, K[c.ev], c.ev)) volgendToernooi(c, false, rnd, true);
}
// ---------- de kalender: de tijd loopt, jij schrijft je in ----------
// c.vd = welke dag het is, c.in = de toernooien (nummers in de kalender) waar jij voor ingeschreven staat.
// Zonder c.vd speelt doorspoelen meteen na jouw toernooi alles waar je niet aan mee mag; met c.vd gebeurt dat pas als de tijd verder gaat.
function kalenderAan(c) {
  if (c.vd) return false;
  c.in = []; c.vd = dagIn(c.jaar, BEGIN);
  if (c.fase === 'tour' || c.fase === 'einde') { const K = kalender(c); for (const E of K.slice(0, c.ev)) later(c, E.tot); if (c.nu) later(c, K[c.ev].van); else if (K[c.ev] && K[c.ev].van < c.vd) c.vd = K[c.ev].van; }
  return true;
}
// Het eerstvolgende toernooi waar jij iets mee moet
function volgendVoorJou(c, K = kalender(c)) {
  const mag = {}, m = (E, i) => G.isWdf(E.soort) ? stopt(c, E, i) : mag[E.soort] === undefined ? mag[E.soort] = stopt(c, E, i) : mag[E.soort];
  for (let i = c.ev; i < K.length; i++) if (c.nu || m(K[i], i)) return i;
  return -1;
}
// Naar het eerstvolgende moment: tussendoor wordt alles gespeeld waar jij niet aan mee mag doen
function tijd(c, rnd = Math.random) {
  if (c.fase !== 'tour') throw new Error('Er is nu geen seizoen bezig');
  if (c.nu) throw new Error('Speel eerst je wedstrijd');
  if (c.laatst && c.laatst.jij) c.laatst = null;
  delete c.terug; doorspoelen(c, rnd);
  if (c.fase === 'tour') later(c, kalender(c)[c.ev].van);
}
// welke: { i } voor één toernooi of { soort } voor alles van die soort dat nog komt
function inschrijven(c, welke, aan) {
  if (c.fase !== 'tour') throw new Error('Er is nu geen seizoen bezig');
  const K = kalender(c), start = c.ev + (c.nu ? 1 : 0), S = new Set(c.in);
  const L = K.map((_, i) => i).filter(i => i >= start && K[i].soort !== 'pcf' && !isMajor(K[i].soort) && !TOUR.SOORT[K[i].soort].uit && (welke.soort ? K[i].soort === welke.soort || welke.soort === 'wdf' && G.isWdf(K[i].soort) : i === welke.i));
  if (!L.length) throw new Error('Voor dit toernooi kun je je niet (meer) inschrijven');
  if (aan && !kan(c, K[L[0]])) throw new Error('Aan dit toernooi mag je niet meedoen');
  for (const i of L) if (aan) S.add(i); else S.delete(i);
  c.in = [...S].sort((a, b) => a - b);
}
// Zo kom jij op een European Tour-toernooi: top 16 Order of Merit geplaatst, volgende 16 via de ProTour, de rest via kwalificatie
function etVeld(c, mee) {
  const ok = x => mee || x.id !== JIJ, O = ranglijst(c, 'oom').filter(ok).map(x => x.id), top = O.slice(0, 16), P = ranglijst(c, 'pro').filter(ok).map(x => x.id).filter(id => !top.includes(id));
  return { top, direct: P.slice(0, 16), rest: P.slice(16) };
}
const etVia = c => { const V = etVeld(c, true); return V.top.includes(JIJ) ? 'geplaatst' : V.direct.includes(JIJ) ? 'direct' : 'kwal'; };
const loot = (L, n, rnd) => { const P = schud(L, rnd), uit = []; for (let i = 0; i < n / 2; i++) uit.push(P[i] || null, P[n / 2 + i] || null); return uit; }; // null = vrije doorgang
function veldVan(c, E, mee, rnd) {
  const V = G.veld(c, E, mee, rnd); if (V) return V;
  if (isMajor(E.soort)) return majorVeld(c, E.soort, mee, rnd);
  if (E.soort === 'pcf') { const L = ranglijst(c, 'pc').slice(0, 64).map(x => x.id); return plekken(64).map(i => L[i]); }
  if (E.soort === 'ct' || E.soort === 'dt') {
    const prof = new Set(ranglijst(c, 'oom').slice(0, 64).map(x => x.id)), S = {};
    for (const { m, id, x } of alleSpelers(c)) if (E.soort === 'ct' ? m !== c.tour : jeugd(c.jaar - x.gb) && !prof.has(id)) S[id] = x.r + 6 * normaal(rnd);
    const L = Object.keys(S).sort((a, b) => S[b] - S[a]).slice(0, mee ? 127 : 128); if (mee) L.push(JIJ);
    return loot(L, 128, rnd);
  }
  if (E.soort === 'et') {
    // Kwalificatie: 96 spelers voor 10 plekken; de 64 hoogste hebben een vrije eerste ronde
    return kwalVeld(etVeld(c, mee).rest, rnd);
  }
  let L = ranglijst(c, 'pro').map(x => x.id); if (!mee) L = L.filter(id => id !== JIJ);
  const inval = Object.keys(c.spelers).sort((a, b) => c.spelers[b].r - c.spelers[a].r); // iemand zonder kaart vult een lege plek
  while (L.length < 128) L.push(inval.shift());
  // 32 geplaatste spelers verdeeld over het schema, de rest wordt geloot
  const vrij = schud(L.slice(32), rnd), p = plekken(32), uit = [];
  for (const i of p) uit.push(L[i], vrij.pop(), vrij.pop(), vrij.pop());
  return uit;
}
function kwalVeld(rest, rnd) {
  const laag = schud(rest.slice(64, 96), rnd), P = rest.slice(0, 64).map(id => [id, null]);
  while (P.length < 80) P.push([laag.pop() || null, laag.pop() || null]);
  return schud(P, rnd).flat();
}
// ---------- de majors ----------
// Rondes vóór het vaste schema: [naam, plek in het prijzengeld]. T.voor = de hoeveelste je nu speelt.
const VOOR = { wm: [['Voorronde 1', 8], ['Voorronde 2', 7], ['Voorronde 3', 6]], uk: [['Ronde 1', null], ['Ronde 2', 8], ['Ronde 3', 7], ['Ronde 4', 6]] };
const profs = (c, k, mee) => ranglijst(c, k).map(x => x.id).filter(id => mee || id !== JIJ);
// Grand Slam: 38 spelers op uitslagen van het afgelopen jaar (finales van majors, winst op de European Tour en de Players Championships),
// aangevuld via de Order of Merit; 10 via kwalificatie
function gsVeld(c, mee) {
  const O = profs(c, 'oom', mee), l = c.evs[c.evs.length - 1], jaar = c.evs.filter(e => !vervallen(c, e, l, 1)), top = [];
  for (const L of [jaar.filter(e => e.s === 'pcf' || isMajor(e.s)).flatMap(e => e.p[0].concat(e.p[1])), jaar.filter(e => e.s === 'et').flatMap(e => e.p[0]), jaar.filter(e => e.s === 'pc').flatMap(e => e.p[0]), O])
    for (const id of O) if (top.length < 38 && L.includes(id) && !top.includes(id)) top.push(id);
  return { top: O.filter(id => top.includes(id)), rest: O.filter(id => !top.includes(id)) };
}
function majorVeld(c, s, mee, rnd) {
  const T = c.nu;
  if (s === 'gs') { const V = gsVeld(c, mee); T.kwal = 1; T.top = V.top; T.rest = V.rest; return kwalVeld(V.rest, rnd); }
  if (s === 'ek') { const L = profs(c, 'et', mee); return plekken(32).map(i => L[i]); }
  const O = profs(c, 'oom', mee);
  if (s === 'wm') { T.voor = 0; T.top = O.slice(0, 16); T.direct = O.slice(16, 24); return schud(O.slice(24, 88), rnd); }
  if (s === 'uk') { // 32 spelers zonder Tour Card in ronde 1; de profs stromen per 32 in, de besten pas in ronde 4
    const S = {}; for (const { m, id, x } of alleSpelers(c)) if (m !== c.tour) S[id] = x.r + 5 * normaal(rnd);
    const L = O.concat(Object.keys(S).sort((a, b) => S[b] - S[a])).slice(0, 160);
    T.voor = 0; T.wacht = [L.slice(64, 96), L.slice(32, 64), L.slice(0, 32)]; return schud(L.slice(96), rnd);
  }
  const V = etVeld(c, mee), U = schud(V.direct, rnd); return plekken(16).flatMap(i => [V.top[i], U.pop()]);
}
// Grand Slam: 16 groepen van drie, elk met een geplaatste speler. T.gst = de stand: id -> [punten, saldo, legs voor]
const GROEPR = [[0, 1], [1, 2], [0, 2]];
function gsGroepen(c, T, rnd) {
  const L = T.top.concat(T.over.filter(Boolean)); for (const id of T.rest) if (L.length < 48 && !L.includes(id)) L.push(id);
  const O = ranglijst(c, 'oom').map(x => x.id), S = L.sort((a, b) => O.indexOf(a) - O.indexOf(b)), B = schud(S.slice(16, 32), rnd), C = schud(S.slice(32), rnd);
  T.kwal = 0; delete T.rest; T.groep = plekken(16).map(i => [S[i], B[i], C[i]]); T.gr = 0; T.gst = {}; for (const id of S) T.gst[id] = [0, 0, 0];
  T.over = T.groep.flatMap(g => GROEPR[0].map(i => g[i])); vormVan(c, T, rnd);
}
const groepStand = (T, g) => g.slice().sort((a, b) => T.gst[b][0] - T.gst[a][0] || T.gst[b][1] - T.gst[a][1] || T.gst[b][2] - T.gst[a][2] || g.indexOf(a) - g.indexOf(b));
function naGroepRonde(c, T, P) {
  for (const [a, b, x, y] of P) { T.gst[x > y ? a : b][0] += 2; for (const [id, v, t] of [[a, x, y], [b, y, x]]) { T.gst[id][1] += v - t; T.gst[id][2] += v; } }
  if (++T.gr < 3) { T.over = T.groep.flatMap(g => GROEPR[T.gr].map(i => g[i])); return; }
  const S = T.groep.map(g => groepStand(T, g)); T.uit = [S.map(g => g[1]), S.map(g => g[2])]; T.over = S.map(g => g[0]);
  const k = T.uit.findIndex(L => L.includes(JIJ)); if (k >= 0) T.jij = { ronde: 'Groepsfase', geld: geldVan(c, T.s, 5 + k) };
  delete T.groep;
}
// T.kwal: 1 = kwalificatie voor 10 plekken, groter = voor zoveel plekken
const kwalDoel = T => T.kwal > 1 ? T.kwal : 10;
// Alles over de ronde die nu gespeeld wordt: naam, deel van het schema (en hoeveel er daarna over zijn), lengte en plek in het prijzengeld
function rondeInfo(T, n) {
  const V = VOOR[T.s];
  if (T.groep) return { ronde: 'Groepsfase, wedstrijd ' + (T.gr + 1), deel: 'Groepsfase ' + (T.gr + 1), eind: 16, len: 'g', k: null };
  if (V && T.voor < V.length) return { ronde: V[T.voor][0], deel: T.s === 'uk' ? V[T.voor][0] : 'Voorronde', eind: T.s === 'uk' ? 32 : 8, len: T.s === 'uk' && T.voor === 3 ? 64 : 'v', k: V[T.voor][1] };
  const ronde = T.s === 'uk' ? ukRonde(n) : rondeVan(T, n);
  return { ronde, deel: T.kwal ? 'Kwalificatie' : T.s === 'uk' ? ronde : 'Hoofdtoernooi', eind: T.kwal ? kwalDoel(T) : T.s === 'uk' ? n / 2 : 1, len: T.kwal > 1 ? 'k' : n, k: (n <= 64 || T.s === 'wk') && !T.kwal ? Math.log2(n) : null };
}
const ukRonde = n => n === 32 ? 'Ronde 5' : n === 16 ? 'Ronde 6' : tourRonde(n);
// Na een ronde: wie stromen er in, en wordt er opnieuw geloot?
function naRonde(c, T, door, rnd) {
  if (T.s === 'uk') door = schud(door.concat(T.wacht.shift() || []), rnd);
  if (T.voor !== undefined) T.voor++;
  if (T.s === 'wm' && T.voor === 3) { const U = schud(T.direct.concat(door), rnd); door = plekken(16).flatMap(i => [T.top[i], U.pop()]); }
  return door;
}
// Na de kwalificatie: 16 geplaatste spelers met een vrije eerste ronde, 16 via de ProTour, 10 via kwalificatie en 6 uit de regio
function etHoofd(c, T, rnd) {
  const S = {}; for (const { m, id, x } of alleSpelers(c)) if (m !== c.tour) S[id] = x.r + 5 * normaal(rnd);
  const U = schud(T.direct.concat(T.over.filter(Boolean), Object.keys(S).sort((a, b) => S[b] - S[a]).slice(0, 6 + T.over.filter(x => !x).length)), rnd);
  T.kwal = 0; T.over = plekken(16).flatMap(i => [T.top[i], null, U.pop(), U.pop()]); vormVan(c, T, rnd);
}
function vormVan(c, T, rnd) { for (const id of T.over) if (id && id !== JIJ && T.vorm[id] === undefined) T.vorm[id] = Math.round((sp(c, id).r + 4 * normaal(rnd)) * 10) / 10; }
const geplaatst = c => ranglijst(c, 'pc').slice(0, 64).some(x => x.id === JIJ);

function volgendToernooi(c, mee, rnd = Math.random, auto = false) {
  if (c.fase !== 'tour') throw new Error('Er is nu geen seizoen bezig');
  if (c.nu) throw new Error('Speel eerst je wedstrijd');
  if (c.vd && !auto) doorspoelen(c, rnd);
  if (c.fase !== 'tour') return;
  const K = kalender(c), E = K[c.ev]; later(c, E.van);
  if (mee && !kan(c, E)) throw new Error('Je bent niet geplaatst voor dit toernooi');
  if (E.soort === 'pcf' && !mee && c.kaart && geplaatst(c)) throw new Error('Je bent geplaatst voor de Finals: die sla je niet over');
  if (!mee && !auto) delete c.terug;
  const T = c.nu = { s: E.soort, over: [], vorm: {}, uit: [] };
  if (auto) T.auto = 1;
  if (E.soort === 'et') { const V = etVeld(c, mee); T.kwal = 1; T.top = V.top; T.direct = V.direct; }
  T.over = veldVan(c, E, mee, rnd); vormVan(c, T, rnd);
  toernooiLoop(c, rnd);
}
const boVan = (soort, lengte, n) => { const b = TOUR.SOORT[soort].bo[lengte]; return b[n] || b.x; };
// Lengte van een wedstrijd: best of, en bij sommige majors in sets of met twee legs verschil
const formaat = (soort, lengte, n, kwal) => { const S = TOUR.SOORT[soort], w = { bo: boVan(soort, lengte, n) }; if (S.sets && !kwal) { w.sets = S.sets; if (S.bs) w.bs = 1; } if (S.tm) w.tm = 1; return w; };
const tourRonde = n => n === 2 ? 'Finale' : n === 4 ? 'Halve finale' : n === 8 ? 'Kwartfinale' : 'Laatste ' + n;
const rondeVan = (T, n) => T.kwal > 1 ? 'Kwalificatie, ' + (n === 2 * T.kwal ? 'laatste ronde' : 'ronde ' + (7 - Math.log2(n))) : T.kwal ? { 160: 'Kwalificatie, ronde 1', 80: 'Kwalificatie, ronde 2', 40: 'Kwalificatie, ronde 3', 20: 'Kwalificatie, laatste ronde' }[n] : (T.s === 'et' || T.s === 'lk') && n === 64 ? 'Laatste 48' : tourRonde(n);
function toernooiLoop(c, rnd) {
  const T = c.nu, E = kalender(c)[c.ev], sch = schemaVan(c, T.auto ? T : c, c.jaar + '/' + c.ev, E.naam);
  while (T.over.length > 1) {
    if (T.kwal > 1 && T.over.length === T.kwal) { T.over = G.hoofd(c, T, rnd); T.kwal = 0; vormVan(c, T, rnd); continue; }
    if (T.kwal === 1 && T.over.length === 10) { (T.s === 'gs' ? gsGroepen : etHoofd)(c, T, rnd); continue; }
    const n = T.over.length, I = rondeInfo(T, n), ronde = I.ronde, door = [], weg = [];
    const paren = []; for (let i = 0; i < n; i += 2) paren.push([T.over[i], T.over[i + 1]]);
    const R = rondeIn(sch, I.deel, I.eind, ronde, n, paren, (a, b) => speelMaj(T.vorm[a], T.vorm[b], formaat(T.s, T.auto ? 'echt' : c.lengte, I.len, T.kwal), rnd));
    const k = T.over.indexOf(JIJ); let w = null;
    if (k >= 0 && T.over[k ^ 1]) {
      w = c.wed.find(x => x.jaar === c.jaar && x.fase === 'tour' && x.ev === c.ev && x.ronde === ronde);
      if (!w) {
        const tid = T.over[k ^ 1], tg = sp(c, tid);
        c.wed.push({ id: nieuwId(rnd), jaar: c.jaar, toernooi: E.naam, fase: 'tour', ev: c.ev, ronde, tid, tn: tg.n, tl: tg.l, gem: Math.round(tussen(gemVan(c, tg.r) * (1 + 0.03 * normaal(rnd)), 12, 115) * 10) / 10, ...formaat(T.s, c.lengte, I.len, T.kwal), st: 'open' });
        return;
      }
      if (w.st === 'open') return;
    }
    for (let i = 0; i < n; i += 2) {
      const a = T.over[i], b = T.over[i + 1];
      if (!a || !b) { door.push(a || b); continue; }
      if (a === JIJ || b === JIJ) R.p[i / 2].splice(2, 2, ...(a === JIJ ? w.legs : [w.legs[1], w.legs[0]]));
      const s = R.p[i / 2].slice(2);
      if (s[0] > s[1]) { door.push(a); weg.push(b); } else { door.push(b); weg.push(a); }
    }
    if (T.groep) { naGroepRonde(c, T, R.p); continue; }
    // Wie geplaatst is op de European Tour en zijn eerste wedstrijd verliest, krijgt wel geld maar geen plek op de ranglijsten
    const zonder = T.s === 'et' && !T.kwal && n === 32 ? weg.filter(id => T.top.includes(id)) : [];
    if (I.k !== null) T.uit.unshift(weg.filter(id => !zonder.includes(id)));
    if (weg.includes(JIJ)) T.jij = Object.assign({ ronde, geld: I.k !== null ? geldVan(c, T.s, I.k) : 0 }, zonder.includes(JIJ) ? { los: 1 } : {});
    T.over = naRonde(c, T, door, rnd); if (isMajor(T.s)) vormVan(c, T, rnd);
  }
  T.uit.unshift(T.over);
  if (T.over[0] === JIJ) T.jij = { ronde: 'Winnaar', geld: geldVan(c, T.s, 0) };
  if (T.s === 'pl') G.plNa(c, T.uit);
  if (T.s === 'plf') T.jij = T.jij || G.plEind(c, T);
  if (TOUR.SOORT[T.s].los || TOUR.SOORT[T.s].uit) { // telt niet voor de Order of Merit: alleen de tussenstand en de laatste acht bewaren
    const Q = TOUR.SOORT[T.s], L = c.los[Q.los]; if (L) T.uit.forEach((ids, k) => { const g = Q.ptn ? Q.ptn[k] : geldVan(c, T.s, k); if (g) for (const id of ids) if (id) L[id] = (L[id] || 0) + g; });
    c.klein.push({ j: c.jaar, i: c.ev, s: T.s, p: T.uit.slice(0, 4) });
  } else {
    const K = kalender(c), l = { j: c.jaar, i: c.ev, n: K.length, d: dagVan(E), s: T.s, p: T.uit }; dagenBij(c, K); c.evs.push(l);
    c.evs = c.evs.filter(e => !vervallen(c, e, l, 2));
  }
  if (T.jij) c.prijs.push(Object.assign({ j: c.jaar, i: c.ev, naam: E.naam }, T.jij));
  if (!T.auto) c.laatst = { naam: E.naam, wie: naamVan(c, T.over[0]), jij: T.jij || null };
  if (!T.auto && T.jij) later(c, E.tot);
  c.nu = null; c.ev++;
  if (c.ev === kalender(c).length) eindeSeizoen(c);
  else if (!T.auto && !c.vd) doorspoelen(c, rnd);
}
// Wie houdt zijn kaart? Top 64 van de Order of Merit, of een kaart die nog een jaar geldt
function eindeSeizoen(c) {
  const O = ranglijst(c, 'oom'); c.fase = 'einde';
  O.forEach((x, i) => { const k = kaartVan(c, x.id); if (i < 64) k.tot = Math.max(k.tot, c.jaar + 1); if (x.id !== JIJ) k.pos = i + 1; });
  const me = O.findIndex(x => x.id === JIJ);
  // De beste twee zonder kaart van de Challenge en de Development Tour krijgen een Tour Card, de top 16 een plek in de Final Stage
  const heeft = id => (kaartVan(c, id) || { tot: 0 }).tot > c.jaar, L = { ct: ranglijst(c, 'ct').map(x => x.id), dt: ranglijst(c, 'dt').map(x => x.id) };
  c.promo = []; for (const k of ['ct', 'dt']) c.promo.push(...L[k].filter(id => !heeft(id) && !c.promo.some(p => p.id === id)).slice(0, 2).map(id => ({ id, hoe: TOUR.SOORT[k].naam })));
  c.vrij16 = L.ct.slice(0, 16).concat(L.dt.slice(0, 16)).filter(id => !heeft(id) && !c.promo.some(p => p.id === id));
  const jijP = c.promo.find(p => p.id === JIJ);
  c.balans = { jaar: c.jaar, plek: me + 1, geld: me < 0 ? 0 : O[me].geld, houdt: !!c.kaart && c.kaart.tot > c.jaar, een: naamVan(c, O[0].id), via: jijP ? jijP.hoe : null, ct: L.ct.indexOf(JIJ) + 1, dt: L.dt.indexOf(JIJ) + 1, wdf: ranglijst(c, 'wdf').findIndex(x => x.id === JIJ) + 1, vrij: c.vrij16.includes(JIJ), promo: c.promo.map(p => ({ n: naamVan(c, p.id), hoe: p.hoe, jij: p.id === JIJ ? 1 : 0 })) };
}

// Naar het volgende jaar. Zonder Tour Card wordt het hele seizoen eerst zonder jou gespeeld.
function volgendJaar(c, rnd = Math.random, lengte) {
  if (c.fase !== 'klaar' && c.fase !== 'einde') throw new Error('Dit jaar is nog bezig');
  const speelde = c.fase === 'einde'; if (!speelde && c.kaart) throw new Error('Begin eerst aan het seizoen');
  if (!c.kaart) { const pl = c.eind.indexOf(JIJ) + 1; c.hist.push({ jaar: c.jaar, wat: SCHOOL[c.school].naam, uit: pl ? 'Final Stage, plaats ' + pl + ' op de lijst' : 'First Stage' }); }
  if (!speelde) { startSeizoen(c, lengte || 'vol', rnd); while (c.fase === 'tour') volgendToernooi(c, false, rnd); }
  else {
    const B = c.balans, uit = p => p + 'e op de Order of Merit';
    if (c.kaart) c.hist.push({ jaar: c.jaar, wat: 'Pro Tour', uit: uit(B.plek) });
    if (B.ct) c.hist.push({ jaar: c.jaar, wat: 'Challenge Tour', uit: uit(B.ct) });
    if (B.dt) c.hist.push({ jaar: c.jaar, wat: 'Development Tour', uit: uit(B.dt) });
    if (B.wdf) c.hist.push({ jaar: c.jaar, wat: 'WDF', uit: B.wdf + 'e op de WDF-ranglijst' });
  }
  delete c.terug;
  const had = !!c.kaart;
  if (c.kaart && c.kaart.tot <= c.jaar) c.kaart = null;
  // Vrijstelling geldt één keer
  for (const m of [c.spelers, c.ander]) for (const x of Object.values(m)) delete x.vrij;
  for (const id of Object.keys(c.tour)) if (c.tour[id].tot <= c.jaar) { const x = c.tour[id]; delete c.tour[id]; x.exprof = c.jaar; x.expos = x.pos; verlies(c, id, x); }
  generatie(c, rnd);
  for (const { id } of c.promo || []) {
    if (id === JIJ) { c.kaart = c.kaart || { van: c.jaar + 1 }; c.kaart.tot = c.jaar + 2; continue; }
    const m = [c.spelers, c.ander, c.tour].find(q => q[id]); if (!m) continue; // net gestopt
    const x = m[id]; delete m[id]; delete x.vrij; c.tour[id] = Object.assign(x, { van: m === c.tour ? x.van : c.jaar + 1, tot: c.jaar + 2, pos: x.pos || 0 });
  }
  for (const id of c.vrij16 || []) if (c.spelers[id]) c.spelers[id].vrij = 1;
  // De andere school blijft een groep van 64: de zwaksten stoppen
  const A = Object.keys(c.ander).sort((a, b) => c.ander[b].r - c.ander[a].r); for (const id of A.slice(56)) delete c.ander[id];
  vulAnder(c, rnd);
  c.jaar++; c.speler.leeftijd++;
  c.jijVrij = !c.kaart && (had || (c.vrij16 || []).includes(JIJ)); c.zonder = !!c.kaart;
  beginSchool(c, rnd);
  if (c.zonder) { while (c.fase !== 'klaar') verder(c, rnd); startSeizoen(c, null, rnd); }
  else if (c.jijVrij) while (c.fase === 'first') verder(c, rnd);
}
function nieuwId(rnd) { let id = 'w'; for (let i = 0; i < 9; i++) id += Math.floor(rnd() * 36).toString(36); return id; }

// Saves van vóór de Pro Tour (v1) krijgen de dartwereld erbij; alles wat al gespeeld is blijft staan
function migreer(c, rnd = Math.random) { if (c.v >= 2) return false; maakTour(c, rnd); for (const id of Object.keys(c.spelers)) if (/^t/.test(id)) { c.ander[id] = c.spelers[id]; delete c.spelers[id]; } c.v = 2; c.seizoen = null; return true; }

// Een wedstrijd die al klaarstond voordat het schema er was: de rest van die ronde er alsnog bij
function schemaBij(c, rnd = Math.random) { if (c.schema || !openWed(c)) return false; speelDoor(c, rnd); return true; }

// ---------- uitslagen ----------
const STATS = { darts: 1e5, sum: 1e6, t180: 200, t140: 500, t100: 1000, hi: 180, hco: 170, dAtt: 1e4, dHit: 100, best: 1000, wDarts: 1e5, wLegs: 100, f9s: 1e5, f9d: 1e4 };
function stSchoon(s) { if (!s || typeof s !== 'object') return null; const o = {}; for (const [k, max] of Object.entries(STATS)) o[k] = tussen(Math.round(+s[k]) || 0, 0, max); return o; }
function legsOk(legs, bo, w = {}) {
  const n = nodig(bo);
  if (w.tm) {
    const h = Array.isArray(legs) ? Math.max(...legs) : 0, l = Array.isArray(legs) ? Math.min(...legs) : 0;
    if (!Array.isArray(legs) || legs.length !== 2 || !legs.every(x => Number.isInteger(x) && x >= 0) || !(h === n ? h - l >= 2 : h > n && h < n + 3 ? h - l === 2 : h === n + 3 && (h - l === 1 || h - l === 2)))
      throw new Error('Dat kan niet: je wint met ' + n + ' legs en twee verschil. Lukt dat niet, dan beslist bij ' + (n + 2) + ' – ' + (n + 2) + ' één leg.');
    return;
  }
  if (!Array.isArray(legs) || legs.length !== 2 || !legs.every(x => Number.isInteger(x) && x >= 0) || Math.max(...legs) !== n || Math.min(...legs) >= n) throw new Error('Dat kan niet bij best of ' + bo + ': de winnaar heeft ' + n + (w.sets ? ' sets' : ' legs') + ', de verliezer minder');
}
const speelDoor = (c, rnd) => c.fase === 'tour' ? toernooiLoop(c, rnd) : loop(c, rnd);
// Verwerkt een uitslag. Dezelfde uitslag twee keer = één keer tellen. Een andere uitslag voor dezelfde wedstrijd = verbeteren.
// Opnieuw meten (Training) mag alleen als er geen toernooi of speeldag loopt: dan verandert je tegenstander nooit halverwege
const metenMag = c => !openWed(c) && !c.nu;
function niveauZetten(c, gem) {
  if (!metenMag(c)) throw new Error('Speel eerst je toernooi af. Daarna kun je je niveau aanpassen.');
  if (!(gem >= 15 && gem <= 110)) throw new Error('Meet eerst je niveau');
  c.niveau = { b: Math.round(gem * 10) / 10, k: 0.6, hoe: 'meting' };
}
// Geeft de nieuwe carrière terug (bij verbeteren wordt vanaf de stand van vóór die wedstrijd opnieuw doorgespeeld).
function uitslag(c, id, u, rnd = Math.random) {
  let w = c.wed.find(x => x.id === id);
  if (!w) throw new Error('Deze wedstrijd hoort niet (meer) bij je carrière');
  legsOk(u.legs, w.bo, w);
  const vul = x => Object.assign(x, { st: 'klaar', legs: u.legs.slice(), bron: ['app', 'hand', 'koppel'].includes(u.bron) ? u.bron : 'hand', at: Date.now(), s: [stSchoon(u.s && u.s[0]), stSchoon(u.s && u.s[1])] }, u.wk ? { wk: u.wk } : {});
  if (w.st === 'klaar') {
    const gelijk = w.legs[0] === u.legs[0] && w.legs[1] === u.legs[1];
    if (gelijk && (!u.s || JSON.stringify(w.s) === JSON.stringify([stSchoon(u.s[0]), stSchoon(u.s[1])]))) return { c, dubbel: true };
    if (gelijk) { vul(w); return { c, verbeterd: true }; }
    if (c.terug && c.terug.id === id) {
      const oud = JSON.parse(c.terug.z ? zlib.inflateRawSync(Buffer.from(c.terug.z, 'base64')).toString('utf8') : c.terug.c); w = oud.wed.find(x => x.id === id);
      const terug = c.terug; if (!oud.tour) migreer(oud, rnd);
      vul(w); oud.niveau = c.niveau; if (c.in && oud.jaar === c.jaar) oud.in = c.in; speelDoor(oud, rnd); oud.terug = terug;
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
function majorRonden(c, s) {
  const bo = n => boVan(s, c.lengte, n), rij = (r, len, k) => ({ r, bo: bo(len), geld: k === null ? 0 : geldVan(c, s, k) });
  const voor = (VOOR[s] || []).map(([r, k], i) => rij(r, s === 'uk' && i === 3 ? 64 : 'v', k)), groep = s === 'gs' ? [rij('Groepsfase, 3e', 'g', 6), rij('Groepsfase, 2e', 'g', 5)] : [];
  return voor.concat(groep, (s === 'gs' ? [16, 8, 4, 2] : s === 'wk' ? [128, 64, 32, 16, 8, 4, 2] : [32, 16, 8, 4, 2]).map(n => rij(s === 'uk' ? ukRonde(n) : tourRonde(n), n, Math.log2(n))));
}
// De groep waarin jij speelt (Grand Slam)
function mijnGroep(c) {
  const T = c.nu, g = T && T.groep && T.groep.find(q => q.includes(JIJ)); if (!g) return null;
  return groepStand(T, g).map(id => ({ n: naamVan(c, id), l: id === JIJ ? c.speler.land : sp(c, id).l, p: T.gst[id][0], s: T.gst[id][1], jij: id === JIJ ? 1 : 0 }));
}
function tourInfo(c, E) {
  const nu = E.soort, S = TOUR.SOORT[nu];
  const form = Object.assign({}, S.sets ? { sets: S.sets } : {}, S.tm ? { tm: 1 } : {}, S.bs ? { bs: 1 } : {}, S.uit ? { uit: 1 } : {}, G.isWdf(nu) ? { wdf: 1 } : {});
  if (S.maj) return Object.assign({ maj: 1, geld: geldVan(c, nu, 0), ronden: majorRonden(c, nu), mag: kan(c, E), via: c.kaart || nu === 'wk' ? majorVia(c, nu) : null }, form, E);
  const max = S.veld || (nu === 'pcf' || nu === 'et' ? 64 : 128), R = [128, 64, 32, 16, 8, 4, 2].filter(n => n <= max), via = G.via(c, nu);
  return Object.assign({ geld: geldVan(c, nu, 0), bo: boVan(nu, c.lengte, R[0]), ronden: R.map(n => ({ r: rondeVan({ s: nu }, n), bo: boVan(nu, c.lengte, n), geld: n > 64 ? 0 : geldVan(c, nu, Math.log2(n)) })), mag: kan(c, E) }, nu === 'et' && c.kaart ? { via: etVia(c) } : via ? { via } : {}, form, E);
}
// Het hoeveelste toernooi is dit voor jou? Alleen de tours waar jij aan mee kunt doen tellen
function telMee(c, K, nu) {
  const mag = {}, vast = E => mag[E.soort] === undefined ? mag[E.soort] = kan(c, E) : mag[E.soort];
  const mijn = (E, i) => E.soort === 'ct' ? !c.kaart : E.soort === 'dt' ? jeugd(c.speler.leeftijd) : G.isWdf(E.soort) ? stopt(c, E, i) || c.prijs.some(p => p.j === c.jaar && p.i === i) : TOUR.SOORT[E.soort].uit || E.soort === 'wk' ? vast(E) : !!c.kaart;
  return { no: K.slice(0, nu + 1).filter(mijn).length, van: K.filter(mijn).length };
}
// De stand in de Premier League
const plUit = c => c.pl && G.plTabel(c).map(({ id, p, w }) => ({ n: naamVan(c, id), l: id === JIJ ? c.speler.land : sp(c, id).l, p, w, jij: id === JIJ ? 1 : 0 }));
function view(c) {
  const rij = (id, p, i) => ({ nr: i + 1, n: naamVan(c, id), l: id === JIJ ? c.speler.land : sp(c, id).l, p: p[0], s: p[1], jij: id === JIJ ? 1 : 0 });
  const lijst = L => { const A = L.map(([id, a, b], i) => rij(id, [a, b], i)), me = A.find(x => x.jij); return { top: A.slice(0, 20), jij: me && me.nr > 20 ? me : null, n: A.length }; };
  const nu = volgorde(c).map(id => [id].concat(c.punten[id])), F = FASE[c.fase];
  const pro = c.fase === 'tour' || c.fase === 'einde', K = pro ? kalender(c) : null, ei = c.fase === 'tour' ? volgendVoorJou(c, K) : -1, E = ei < 0 ? null : K[ei], O = pro ? ranglijst(c, 'oom') : null;
  const plek = L => { const i = L.findIndex(x => x.id === JIJ); return i < 0 ? null : { nr: i + 1, geld: L[i].geld }; };
  // Zonder Tour Card: het eerstvolgende WDF-toernooi waar je je nog voor kunt inschrijven (de tijd stopt daar niet vanzelf)
  const wi = c.fase === 'tour' && !c.nu && !c.kaart ? K.findIndex((q, i) => i >= c.ev && (ei < 0 || i < ei) && G.isWdf(q.soort) && !(c.in || []).includes(i)) : -1;
  const plNu = E && G.isPl(E.soort) ? plUit(c) : null;
  const vandaag = c.wed.filter(w => w.jaar === c.jaar && w.fase === c.fase && w.dag === c.dag);
  return {
    jaar: c.jaar, speler: c.speler, land: LANDEN[c.speler.land], niveau: c.niveau, lengte: c.lengte, kaart: c.kaart, hist: c.hist,
    school: { naam: SCHOOL[c.school].naam, plaats: SCHOOL[c.school].plaats, viaLijst: SCHOOL[c.school].viaLijst },
    seizoen: c.seizoen, prijs: c.prijs, nieuws: c.nieuws && c.nieuws.jaar === c.jaar ? c.nieuws : null, jijVrij: !!c.jijVrij,
    tour: pro ? Object.assign({ nr: c.ev, volgende: E && Object.assign(tourInfo(c, E), { i: ei, in: (c.in || []).includes(ei) }), datum: c.vd || null, vandaag: !!E && !!c.vd && E.van <= c.vd, in: c.in || [], bezig: !!c.nu, groep: mijnGroep(c), pl: plNu, wdfTip: wi < 0 ? null : { i: wi, naam: K[wi].naam, plaats: K[wi].plaats, van: K[wi].van, tot: K[wi].tot }, laatst: c.laatst, balans: c.fase === 'einde' ? c.balans : null, jong: jeugd(c.speler.leeftijd) }, telMee(c, K, ei < 0 ? K.length : ei),
      ...Object.keys(LIJST).map(k => ({ [k]: plek(k === 'oom' ? O : ranglijst(c, k)) }))) : null,
    fase: c.fase, faseNaam: F ? F.naam : pro ? (c.kaart ? 'Pro Tour' : 'Challenge Tour') : 'Afgelopen', dag: c.dag, dagen: F ? F.dagen : 0,
    open: openWed(c), hierna: hierna(c), over: vandaag.length > 0 || c.over.includes(JIJ),
    meedoen: c.fase === 'first' ? !c.door.includes(JIJ) || c.dagen.some(d => d.fase === 'first' && d.dag === c.dag && d.wie.includes(JIJ)) : c.fase === 'final' ? c.veld.includes(JIJ) : false,
    door: c.door.includes(JIJ), stand1: c.stand1 ? lijst(c.stand1) : c.fase === 'first' ? lijst(nu) : null, stand2: c.fase === 'first' ? null : lijst(nu),
    dagLijst: c.dagen.map(d => ({ fase: FASE[d.fase].naam, dag: d.dag, wie: d.wie.map(id => ({ n: naamVan(c, id), jij: id === JIJ ? 1 : 0 })) })),
    kaarten: c.kaarten.map(k => ({ n: naamVan(c, k.id), hoe: k.hoe, jij: k.id === JIJ ? 1 : 0 })),
    wed: c.wed, laatste: c.terug ? c.terug.id : null
  };
}

// Het grotere overzicht: ranglijsten, spelers en kalender (alleen opgehaald als je die tabbladen opent)
function wereld(c) {
  const N = id => ({ n: naamVan(c, id), l: id === JIJ ? c.speler.land : sp(c, id).l, jij: id === JIJ ? 1 : 0 }), begonnen = !!c.seizoen, mag = {};
  for (const E of [{ soort: 'pc' }, { soort: 'et' }, { soort: 'ct' }, { soort: 'dt' }]) mag[E.soort] = kan(c, E);
  mag.pcf = !!c.kaart; const mee = {}; for (const s of MAJORS) { mag[s] = !!c.kaart; mee[s] = kan(c, { soort: s }); }
  const loopt = c.fase === 'tour' || c.fase === 'einde', stap4 = loopt && c.kv >= 5;
  if (mee.wk) mag.wk = true;
  for (const s of Object.keys(TOUR.SOORT)) if (TOUR.SOORT[s].uit || G.isWdf(s)) { mee[s] = stap4 && kan(c, { soort: s }); mag[s] = s === 'plf' ? stap4 && G.lid(c) : G.isWdf(s) ? !c.kaart : mee[s]; }
  const F = ['first', 'final'].flatMap(f => Array.from({ length: FASE[f].dagen }, (_, i) => ({ soort: 'qs', naam: FASE[f].naam + ' dag ' + (i + 1), plaats: SCHOOL[c.school].plaats, van: qsDag(c, f, i + 1), tot: qsDag(c, f, i + 1), klaar: c.dagen.some(d => d.fase === f && d.dag === i + 1), nu: c.fase === f && c.dag === i + 1 ? 1 : 0 })));
  const titels = {}; for (const e of c.evs) titels[e.p[0][0]] = (titels[e.p[0][0]] || 0) + 1;
  const oom = ranglijst(c, 'oom');
  return {
    lijsten: Object.keys(LIJST).map(k => ({ k, naam: LIJST[k].naam, pt: LIJST[k].pt || 0, L: ranglijst(c, k).map(x => Object.assign(N(x.id), { g: x.geld })) })),
    qs: F, vandaag: FASE[c.fase] ? qsDag(c, c.fase, c.dag || 1) : c.vd && c.fase !== 'klaar' ? c.vd : qsDag(c, 'final', FASE.final.dagen), mag, mee,
    pl: stap4 ? { n: c.pl.n, L: plUit(c) } : null, gestopt: c.gestopt || [], schema: schemaUit(c),
    spelers: oom.map((x, i) => Object.assign(N(x.id), { nr: i + 1, g: x.geld, t: titels[x.id] || 0, tot: (kaartVan(c, x.id) || {}).tot, gem: x.id === JIJ ? null : Math.round(gemVan(c, c.tour[x.id].r) * 10) / 10, e: x.id === JIJ || c.tour[x.id].e ? 1 : 0, lt: x.id === JIJ ? c.speler.leeftijd : c.tour[x.id].gs || !c.tour[x.id].gb ? null : c.jaar - c.tour[x.id].gb })),
    kalender: begonnen ? kalender(c).map((E, i) => {
      const e = c.evs.concat(c.klein || []).find(q => q.j === c.jaar && q.i === i), p = c.prijs.find(q => q.j === c.jaar && q.i === i);
      return Object.assign({}, E, { i, in: (c.in || []).includes(i) ? 1 : 0, klaar: !!e, nu: c.fase === 'tour' && c.ev === i ? 1 : 0, geld: geldVan(c, E.soort, 0), jij: p ? { ronde: p.ronde, geld: p.geld } : null }, e ? { top: e.p.slice(0, 4).map(ids => ids.filter(Boolean).map(N)) } : {});
    }) : []
  };
}

// Stap 4 gebruikt de hulpjes hierboven
const G = require('./carriere-groot')({ JIJ, ranglijst, profs, plekken, schud, normaal, alleSpelers, alleNamen, isMajor, vervallen });

module.exports = { majorVia, uitslagKlaar, metenMag, niveauZetten, kalenderAan, tijd, inschrijven, dagIn, schemaBij, kan, etVeld, startSeizoen, volgendToernooi, ranglijst, kalender, wereld, migreer, naamVan, geldVan, nieuw, verder, uitslag, volgendJaar, view, openWed, gemVan, nodig, legsOk, schoolVan, LANDEN, JIJ };
