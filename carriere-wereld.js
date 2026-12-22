// De Dart Struners – Carrière: de spelregels van de dartwereld (geen scherm, geen opslag, geen netwerk).
// Stap 1: Q-School (UK en European), zoals in 2026:
//   First Stage  3 dagen, best of 9. Wie bij de laatste 16 komt, gaat door. De rest van het veld van 128 komt van de puntenlijst.
//   Final Stage  4 dagen, best of 11, 128 spelers. De laatste twee van elke dag krijgen een Tour Card (2 jaar).
//                Daarna nog kaarten via de Order of Merit: 5 in de UK, 8 in Europa.
//   1 punt per gewonnen wedstrijd (voorronde telt niet mee); bij gelijke punten telt het saldo in legs.
// Keuzes en redenen: BESLISSINGEN.md (Carrière).
'use strict';

const JIJ = 'jij', VELD_FIRST = 384, VELD_FINAL = 128, VRIJ = 32;
const SCHOOL = { uk: { naam: 'UK Q-School', plaats: 'Milton Keynes', viaLijst: 5 }, eu: { naam: 'European Q-School', plaats: 'Kalkar', viaLijst: 8 } };
const FASE = {
  first: { naam: 'First Stage', dagen: 3, doel: 16, bo: { echt: 9, kort: 5 } },
  final: { naam: 'Final Stage', dagen: 4, doel: 2, bo: { echt: 11, kort: 7 } }
};
const LANDEN = {
  NED: 'Nederland', BEL: 'België', GER: 'Duitsland', ENG: 'Engeland', SCO: 'Schotland', WAL: 'Wales', NIR: 'Noord-Ierland', IRL: 'Ierland',
  FRA: 'Frankrijk', ESP: 'Spanje', POR: 'Portugal', ITA: 'Italië', AUT: 'Oostenrijk', SUI: 'Zwitserland', POL: 'Polen', CZE: 'Tsjechië', HUN: 'Hongarije',
  CRO: 'Kroatië', SVN: 'Slovenië', DEN: 'Denemarken', SWE: 'Zweden', NOR: 'Noorwegen', FIN: 'Finland',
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
  ENG: ['Jack Harry Lewis Callum Dean Craig Lee Gary Paul Ryan Kieran Josh Connor Mark Stuart Tony', 'Whitlock Barnes Fletcher Holland Pearce Marsden Croft Hartley Bostock Ellwood Tranter Hollis Rudge Kirkby Stubbs Lomas Ashdown Penrose'],
  SCO: ['Ross Fraser Callum Euan Gordon Craig Scott', 'Buchan Lockhart Menzies Strachan Geddes Rennie Haldane Moffat'],
  WAL: ['Rhys Gareth Owain Dylan Ieuan Huw', 'Prosser Bevan Gethin Llewellyn Probert Maddocks'],
  NIR: ['Conor Ryan Stephen Darren', 'McKeown Magill Hanna Devlin McAuley'],
  IRL: ['Cian Declan Eoin Padraig Sean', 'Brophy Kinsella Tierney Mulcahy Fallon Quirke'],
  NED: ['Bas Daan Joost Kevin Mike Niels Patrick Rick Sander Tim Wesley Stefan', 'Hoekstra Vermeer Kuipers Blom Schouten Verhagen Postma Dijkman Roelofs Terpstra Wiersma Groeneveld Molenaar'],
  BEL: ['Bram Jeroen Kobe Stijn Wout Yannick', 'Claessens Goossens Wouters Peeters Lemmens Aerts Verstraete'],
  GER: ['Florian Jan Kai Lukas Marcel Niko Sven Tobias Dennis Timo', 'Brandt Hartwig Kessler Lorenz Reimann Seidel Vogt Winkler Albrecht Dietz Ziegler'],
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
function vulSpelers(c, rnd) {
  const bezet = new Set(Object.values(c.spelers).map(x => x.n)); bezet.add(c.speler.naam);
  const nieuw = x => { c.nr = (c.nr || 0) + 1; c.spelers['s' + c.nr] = x; bezet.add(x.n); };
  if (!c.nr) for (const [n, l, r, vrij] of ECHT[c.school]) if (!bezet.has(n)) nieuw(Object.assign({ n, l, r, e: 1 }, vrij ? { vrij: 1 } : {}));
  const maak = (gem, sd, vrij) => {
    for (let i = 0; ; i++) {
      const l = kies(VERDEELD[c.school], rnd), [v, a] = NAMEN[l].map(t => t.split(' '));
      const n = kies(v, rnd) + ' ' + kies(a, rnd) + (i > 200 ? ' jr. ' + i : '');
      if (bezet.has(n)) continue;
      return nieuw(Object.assign({ n, l, r: Math.round(tussen(gem + sd * normaal(rnd), 58, 92) * 10) / 10 }, vrij ? { vrij: 1 } : {}));
    }
  };
  const tel = vrij => Object.values(c.spelers).filter(x => !!x.vrij === vrij).length;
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
const naamVan = (c, id) => id === JIJ ? c.speler.naam : (c.spelers[id] || {}).n || '?';

function rondeNaam(fase, n) {
  if (n > 256) return 'Voorronde';
  if (fase === 'final' && n === 8) return 'Kwartfinale';
  if (fase === 'final' && n === 4) return 'Halve finale';
  return 'Laatste ' + n;
}
const openWed = c => c.wed.find(w => w.st === 'open') || null;

function startDag(c, rnd) {
  let veld;
  if (c.fase === 'first') veld = Object.keys(c.spelers).filter(id => !c.spelers[id].vrij).concat(JIJ).filter(id => !c.door.includes(id));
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
        let id = 'w'; for (let i = 0; i < 9; i++) id += Math.floor(rnd() * 36).toString(36);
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
    v: 1, jaar: +b.jaar || new Date().getFullYear() + (new Date().getMonth() > 0 ? 1 : 0),
    speler: { naam, bijnaam: schoon(b.bijnaam, 24), land: b.land, leeftijd, hand: b.hand === 'links' ? 'links' : 'rechts' },
    niveau: { b: Math.round(basis * 10) / 10, k: b.hoe === 'realistisch' ? 1 : 0.6, hoe: ['meting', 'zelf', 'realistisch'].includes(b.hoe) ? b.hoe : 'zelf' },
    lengte: b.lengte === 'kort' ? 'kort' : 'echt', school: schoolVan(b.land), spelers: {}, wed: [], hist: [], kaart: null
  };
  beginSchool(c, rnd); return c;
}
function beginSchool(c, rnd) {
  Object.assign(c, { fase: 'first', dag: 1, dagen: [], punten: {}, door: [], kaarten: [], veld: [], reserve: [], stand1: null, eind: null });
  vulSpelers(c, rnd); startDag(c, rnd);
}
function volgendJaar(c, rnd = Math.random) {
  if (c.fase !== 'klaar') throw new Error('Deze Q-School is nog bezig');
  if (c.kaart) throw new Error('Je hebt al een Tour Card');
  const pl = c.eind.indexOf(JIJ) + 1;
  c.hist.push({ jaar: c.jaar, wat: SCHOOL[c.school].naam, uit: pl ? 'Final Stage, plaats ' + pl + ' op de lijst' : 'First Stage' });
  for (const k of c.kaarten) delete c.spelers[k.id]; // zij spelen nu op de tour
  for (const x of Object.values(c.spelers)) x.r = Math.round(tussen(x.r + 1.5 * normaal(rnd), 58, 92) * 10) / 10;
  c.jaar++; c.speler.leeftijd++;
  beginSchool(c, rnd);
}

// ---------- uitslagen ----------
const STATS = { darts: 1e5, sum: 1e6, t180: 200, t140: 500, t100: 1000, hi: 180, hco: 170, dAtt: 1e4, dHit: 100, best: 1000, wDarts: 1e5, wLegs: 100, f9s: 1e5, f9d: 1e4 };
function stSchoon(s) { if (!s || typeof s !== 'object') return null; const o = {}; for (const [k, max] of Object.entries(STATS)) o[k] = tussen(Math.round(+s[k]) || 0, 0, max); return o; }
function legsOk(legs, bo) {
  const n = nodig(bo);
  if (!Array.isArray(legs) || legs.length !== 2 || !legs.every(x => Number.isInteger(x) && x >= 0) || Math.max(...legs) !== n || Math.min(...legs) >= n) throw new Error('Dat kan niet bij best of ' + bo + ': de winnaar heeft ' + n + ' legs, de verliezer minder');
}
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
      const oud = JSON.parse(c.terug.c); w = oud.wed.find(x => x.id === id);
      const terug = c.terug; vul(w); loop(oud, rnd); oud.terug = terug;
      return { c: oud, verbeterd: true };
    }
    throw new Error('Alleen de uitslag van je laatste wedstrijd kun je nog verbeteren; daarna is er al verder gespeeld');
  }
  const kopie = Object.assign({}, c); delete kopie.terug;
  c.terug = { id, c: JSON.stringify(kopie) };
  vul(w); loop(c, rnd);
  return { c };
}

// ---------- wat de app te zien krijgt ----------
function view(c) {
  const rij = (id, p, i) => ({ nr: i + 1, n: naamVan(c, id), l: id === JIJ ? c.speler.land : (c.spelers[id] || {}).l, p: p[0], s: p[1], jij: id === JIJ ? 1 : 0 });
  const lijst = L => { const A = L.map(([id, a, b], i) => rij(id, [a, b], i)), me = A.find(x => x.jij); return { top: A.slice(0, 20), jij: me && me.nr > 20 ? me : null, n: A.length }; };
  const nu = volgorde(c).map(id => [id].concat(c.punten[id])), F = FASE[c.fase];
  const vandaag = c.wed.filter(w => w.jaar === c.jaar && w.fase === c.fase && w.dag === c.dag);
  return {
    jaar: c.jaar, speler: c.speler, land: LANDEN[c.speler.land], niveau: c.niveau, lengte: c.lengte, kaart: c.kaart, hist: c.hist,
    school: { naam: SCHOOL[c.school].naam, plaats: SCHOOL[c.school].plaats, viaLijst: SCHOOL[c.school].viaLijst },
    fase: c.fase, faseNaam: F ? F.naam : 'Afgelopen', dag: c.dag, dagen: F ? F.dagen : 0,
    open: openWed(c), over: vandaag.length > 0 || c.over.includes(JIJ),
    meedoen: c.fase === 'first' ? !c.door.includes(JIJ) || c.dagen.some(d => d.fase === 'first' && d.dag === c.dag && d.wie.includes(JIJ)) : c.fase === 'final' ? c.veld.includes(JIJ) : false,
    door: c.door.includes(JIJ), stand1: c.stand1 ? lijst(c.stand1) : c.fase === 'first' ? lijst(nu) : null, stand2: c.fase === 'first' ? null : lijst(nu),
    dagLijst: c.dagen.map(d => ({ fase: FASE[d.fase].naam, dag: d.dag, wie: d.wie.map(id => ({ n: naamVan(c, id), jij: id === JIJ ? 1 : 0 })) })),
    kaarten: c.kaarten.map(k => ({ n: naamVan(c, k.id), hoe: k.hoe, jij: k.id === JIJ ? 1 : 0 })),
    wed: c.wed, laatste: c.terug ? c.terug.id : null
  };
}

module.exports = { nieuw, verder, uitslag, volgendJaar, view, openWed, gemVan, nodig, legsOk, schoolVan, LANDEN, JIJ };
