// De Dart Struners – Carrière: gegevens van de profs en de Pro Tour (alleen gegevens, geen rekenwerk).
// Namen, landen en volgorde: de 128 Tour Card-houders van 2026, op volgorde van de PDC Order of Merit (stand december 2026,
// bronnen: Wikipedia en dartsrankings.com). De sterkte volgt uit die volgorde en is onze eigen inschatting.
'use strict';

const PROFS = `Luke Littler;ENG|Gian van Veen;NED|Gerwyn Price;WAL|Luke Humphries;ENG|Jonny Clayton;WAL|Ross Smith;ENG|James Wade;ENG|Martin Schindler;GER|Wessel Nijman;NED|Nathan Aspinall;ENG
Ryan Searle;ENG|Danny Noppert;NED|Josh Rock;NIR|Stephen Bunting;ENG|Gary Anderson;SCO|Kevin Doets;NED|Jermaine Wattimena;NED|Krzysztof Ratajski;POL|Michael van Gerwen;NED|Luke Woodhouse;ENG
Chris Dobey;ENG|Damon Heta;AUS|Rob Cross;ENG|Dirk van Duijvenbode;NED|Niels Zonneveld;NED|Cameron Menzies;SCO|Andrew Gilding;ENG|Ryan Joyce;ENG|Niko Springer;GER|William O'Connor;IRL
Daryl Gurney;NIR|Dave Chisnall;ENG|Joe Cullen;ENG|Justin Hood;ENG|Karel Sedláček;CZE|Michael Smith;ENG|Mike De Decker;BEL|Ricardo Pietreczko;GER|Sebastian Białecki;POL|Gabriel Clemens;GER
Kim Huybrechts;BEL|Jeffrey de Graaf;SWE|Peter Wright;SCO|James Hurrell;ENG|Callan Rydz;ENG|Bradley Brooks;ENG|Ricky Evans;ENG|Raymond van Barneveld;NED|Scott Williams;ENG|Mickey Mansell;IRL
Mensur Suljović;AUT|Brendan Dolan;IRL|Alan Soutar;SCO|Madars Razma;LAT|Ritchie Edhouse;ENG|Keane Barry;IRL|Connor Scutt;ENG|Richard Veenstra;NED|Max Hopp;GER|Lukas Wenig;GER
Maik Kuivenhoven;NED|Cam Crabtree;ENG|Ian White;ENG|Beau Greaves;ENG|Cristo Reyes;ESP;2|Rob Owen;WAL|Mario Vandenbogaerde;BEL|Tom Sykes;ENG;2|Cor Dekker;NOR|Wesley Plaisier;NED
Tom Bissell;ENG|Charlie Manby;ENG;2|Dimitri Van den Bergh;BEL|Martin Lukeman;ENG|Ryan Meikle;ENG|Nick Kenny;WAL|Darryl Pilgrim;ENG|Christian Kist;NED|Adam Lipscombe;ENG|Thibault Tricole;FRA
Adam Gawlas;CZE;2|Jim Long;CAN|Darius Labanauskas;LTU|Dominik Grüllich;GER|Jimmy van Schie;NED;2|Andy Boulton;SCO|Alexander Merkx;NED;2|Leon Weber;GER|Owen Bates;ENG|Jurjen van der Velde;NED;2
Oskar Lukasiak;SWE|Greg Ritchie;SCO|Jeffrey de Zwaan;NED;2|Thomas Lovely;ENG|Viktor Tingström;SWE|Shane McGuirk;IRL;2|Marvin van Velzen;NED|Rusty-Jake Rodriguez;AUT|Tavis Dudeney;ENG|Kai Gotthardt;GER
Adam Paxton;ENG|David Sharp;SCO;2|Stephen Burton;ENG;2|Chris Landman;NED;2|Mervyn King;ENG;2|Benjamin Pratnemer;SVN;2|Dennie Olde Kalter;NED|Adam Warner;ENG|Jeffrey Sparidaans;NED;2|Tyler Thorpe;ENG;2
Sietse Lap;NED;2|Niall Culleton;IRL;2|Stefan Bellmont;SUI|Adam Leek;AUS;2|Carl Sneyd;ENG;2|Arno Merk;GER;2|Maximilian Czerwinski;GER|Stephen Rosney;IRL;2|Rhys Griffin;WAL;2|Stefaan Henderyck;BEL
Tytus Kanik;POL|Samuel Price;ENG;2|Yorick Hofkens;GER;2|Pascal Rupprecht;GER;2|Marvin Kraft;GER;2|Pero Ljubić;CRO|Filip Bereza;POL;2|Matthias Ehlers;GER;2`
  .split(/[|\n]/).map((t, i) => { const [n, l, k] = t.split(';'); return { n, l, twee: k === '2', nr: i + 1 }; }); // twee: kaart via Q-School 2026, dus nog een jaar geldig

// Seizoen naar het schema van 2026 (de kalender van 2027 is nog niet bekend): [maand, plaats]. Plaats leeg = niet gevonden.
const H = 'Hildesheim', L = 'Leicester', W = 'Wigan', M = 'Milton Keynes';
const PC = [['februari', H], ['februari', H], ['februari', W], ['februari', W], ['februari', L], ['februari', L], ['maart', L], ['maart', L], ['april', W], ['april', W], ['april', M], ['april', M],
  ['mei', H], ['mei', H], ['mei', L], ['mei', L], ['mei', L], ['mei', L], ['juni', M], ['juni', M], ['juni', W], ['juni', W], ['juli', L], ['juli', L], ['juli', H], ['juli', ''],
  ['september', ''], ['september', ''], ['oktober', ''], ['oktober', ''], ['oktober', ''], ['oktober', ''], ['november', ''], ['november', '']];
const KORT = [0, 2, 5, 7, 9, 12, 15, 19, 22, 27, 30, 33]; // welke 12 er in een kort seizoen overblijven

// Datums (maand + dag) om alle tours door elkaar op volgorde te zetten; een paar najaarsdata zijn geschat
const PCD = [209, 210, 216, 217, 224, 225, 330, 331, 413, 414, 427, 428, 504, 505, 512, 513, 518, 519, 602, 603, 616, 617, 706, 707, 728, 729, 915, 916, 1006, 1007, 1028, 1029, 1104, 1105];
// European Tour 2026: naam, datum, plaats. k = zit ook in een kort seizoen
const ET = [['Poland Darts Open', 220, 'Krakau', 1], ['European Darts Trophy', 313, 'Göttingen'], ['Belgian Darts Open', 320, 'Wieze'], ['German Darts Grand Prix', 404, 'München', 1], ['European Darts Grand Prix', 417, 'Sindelfingen'],
  ['Austrian Darts Open', 508, 'Graz'], ['International Darts Open', 522, 'Riesa'], ['Baltic Sea Darts Open', 529, 'Kiel'], ['Slovak Darts Open', 619, 'Bratislava'], ['European Darts Open', 710, 'Leverkusen', 1],
  ['Hungarian Darts Trophy', 828, 'Boedapest'], ['Czech Darts Open', 904, 'Praag'], ['Flanders Darts Trophy', 911, 'Antwerpen', 1], ['Swiss Darts Trophy', 1009, 'Bazel'], ['Dutch Darts Championship', 1016, 'Maastricht', 1]];
// Challenge en Development Tour: weekenden van vijf (de laatste vier) toernooien: [datum, plaats, hoeveel, hoeveel in een kort seizoen]
const CT = [[116, M, 5, 2], [327, L, 5, 2], [501, H, 5, 1], [814, M, 5, 2], [926, W, 4, 1]];
const DT = [[220, L, 5, 2], [424, M, 5, 2], [605, M, 5, 1], [731, H, 5, 2], [1003, W, 4, 1]];

// Prijzengeld 2026 in ponden: winnaar, finalist, halve finale, kwartfinale, laatste 16, laatste 32, laatste 64 (laatste 128 krijgt niets)
// Legs (best of) per ronde, gerekend vanaf het aantal spelers dat nog over is
const SOORT = {
  pc: { naam: 'Players Championship', geld: [15000, 10000, 6500, 4000, 3000, 2000, 1250], bo: { echt: { 2: 15, 4: 13, x: 11 }, kort: { 2: 9, 4: 7, x: 7 } } },
  et: { naam: 'European Tour', geld: [35000, 15000, 10000, 8000, 5000, 3500, 2000], bo: { echt: { 2: 15, 4: 13, x: 11 }, kort: { 2: 9, 4: 7, x: 7 } } },
  // De lengte van de eerste rondes op de Challenge en Development Tour is niet gevonden; vanaf de kwartfinale is het best of 9
  ct: { naam: 'Challenge Tour', geld: [3000, 2000, 1000, 750, 350, 250, 100], bo: { echt: { x: 9 }, kort: { x: 5 } } },
  dt: { naam: 'Development Tour', geld: [3000, 2000, 1000, 750, 350, 250, 100], bo: { echt: { x: 9 }, kort: { x: 5 } } },
  pcf: { naam: 'Players Championship Finals', geld: [130000, 70000, 40000, 27500, 15000, 7000, 4000], bo: { echt: { 2: 21, 4: 21, 8: 19, 16: 19, x: 11 }, kort: { 2: 13, 4: 13, 8: 11, 16: 11, x: 7 } } },
  // De zes majors van stap 3b (prijzengeld en formaat van 2026; bron: Wikipedia). maj = met kwalificatie via de ranglijsten, d = begindatum,
  // dagen = hoe lang na de eerste dag het eindigt. sets: 3 of 5 = best of zoveel legs per set (best of telt dan sets).
  // tm = winnen met twee legs verschil; pas bij 3 legs extra beslist één leg. De verkorte lengtes zijn eigen keuze.
  wm: { naam: 'World Masters', maj: 1, plaats: 'Milton Keynes', d: 129, dagen: 3, sets: 3, geld: [100000, 50000, 30000, 17500, 10000, 5000, 2500, 1000, 750], bo: { echt: { 2: 11, 4: 9, 8: 7, 16: 7, x: 5 }, kort: { 2: 7, x: 5, 32: 3, v: 3 } } },
  uk: { naam: 'UK Open', maj: 1, plaats: 'Minehead', d: 306, dagen: 2, geld: [120000, 60000, 35000, 20000, 12500, 7500, 3000, 2000, 1250], bo: { echt: { 2: 21, 4: 21, v: 11, x: 19 }, kort: { 2: 13, 4: 13, v: 7, x: 11 } } },
  wmp: { naam: 'World Matchplay', maj: 1, plaats: 'Blackpool', d: 718, dagen: 8, tm: 1, geld: [225000, 125000, 65000, 35000, 22500, 12500], bo: { echt: { 2: 35, 4: 33, 8: 31, 16: 21, x: 19 }, kort: { 2: 17, 4: 15, 8: 13, x: 11 } } },
  wgp: { naam: 'World Grand Prix', maj: 1, plaats: 'Leicester', d: 928, dagen: 6, sets: 5, geld: [150000, 80000, 50000, 35000, 20000, 7500], bo: { echt: { 2: 11, 4: 9, 8: 5, 16: 5, x: 3 }, kort: { 2: 5, x: 3 } } },
  ek: { naam: 'European Championship', maj: 1, plaats: 'Dortmund', d: 1022, dagen: 3, geld: [150000, 80000, 50000, 35000, 20000, 7500], bo: { echt: { 2: 21, 4: 21, 32: 11, x: 19 }, kort: { 2: 13, 4: 13, 32: 7, x: 11 } } },
  gs: { naam: 'Grand Slam', maj: 1, plaats: 'Wolverhampton', d: 1114, dagen: 8, geld: [200000, 100000, 60000, 35000, 20000, 12500, 5000], bo: { echt: { 2: 31, 4: 31, 8: 31, 16: 19, g: 9, x: 11 }, kort: { 2: 15, 4: 13, 8: 13, 16: 11, g: 5, x: 7 } } }
};

// Geboortejaren (bron: Wikidata, december 2026). Wie hier ontbreekt, krijgt in het spel een geschatte leeftijd die niet getoond wordt.
const GEBOREN = {};
for (const r of `1966: Mervyn King
1967: Raymond van Barneveld
1968: Jim Long
1970: Andrew Gilding, Gary Anderson, Ian White, Peter Wright
1972: Mensur Suljović
1973: Andy Boulton, Brendan Dolan, Mario Vandenbogaerde, Stefaan Henderyck
1974: Jonny Clayton
1976: Darius Labanauskas
1977: Krzysztof Ratajski
1978: Alan Soutar
1979: Benjamin Pratnemer
1980: Dave Chisnall
1981: Chris Landman, Richard Veenstra
1983: Gabriel Clemens, James Wade, Ritchie Edhouse
1984: James Hurrell, Tytus Kanik
1985: Gerwyn Price, Kim Huybrechts, Martin Lukeman, Ryan Joyce, Stephen Bunting
1986: Christian Kist, Daryl Gurney, William O'Connor
1987: Cor Dekker, Cristo Reyes, Damon Heta, Darryl Pilgrim, Niall Culleton, Ryan Searle, Stephen Burton, Tom Bissell
1988: Jermaine Wattimena, Luke Woodhouse, Madars Razma, Maik Kuivenhoven, Sietse Lap
1989: Cameron Menzies, Joe Cullen, Michael van Gerwen, Ross Smith, Stefan Bellmont, Thibault Tricole
1990: Chris Dobey, Danny Noppert, Jeffrey de Graaf, Michael Smith, Ricky Evans, Rob Cross, Scott Williams, Wesley Plaisier
1991: Dennie Olde Kalter, Nathan Aspinall, Oskar Lukasiak
1992: Adam Lipscombe, Arno Merk, Dirk van Duijvenbode, Tom Sykes
1993: Jeffrey Sparidaans, Jimmy van Schie, Justin Hood, Nick Kenny
1994: Alexander Merkx, Dimitri Van den Bergh, Lukas Wenig, Ricardo Pietreczko
1995: Greg Ritchie, Kai Gotthardt, Luke Humphries, Mike De Decker, Shane McGuirk, Stephen Rosney
1996: Connor Scutt, Jeffrey de Zwaan, Martin Schindler, Max Hopp, Ryan Meikle, Thomas Lovely
1997: Adam Warner, Rhys Griffin
1998: Callan Rydz, Filip Bereza, Kevin Doets, Maximilian Czerwinski, Niels Zonneveld
1999: Adam Leek, Adam Paxton
2000: Bradley Brooks, Marvin van Velzen, Niko Springer, Pascal Rupprecht, Rusty-Jake Rodriguez, Wessel Nijman
2001: Josh Rock, Viktor Tingström
2002: Adam Gawlas, Dominik Grüllich, Gian van Veen, Jurjen van der Velde, Keane Barry, Leon Weber, Owen Bates, Tyler Thorpe
2003: Cam Crabtree, Sebastian Białecki
2004: Beau Greaves, Tavis Dudeney
2005: Charlie Manby
2007: Luke Littler, Yorick Hofkens`.split('\n')) { const [j, n] = r.split(': '); for (const x of n.split(', ')) GEBOREN[x] = +j; }

module.exports = { GEBOREN, PROFS, PC, PCD, ET, CT, DT, KORT, SOORT };
