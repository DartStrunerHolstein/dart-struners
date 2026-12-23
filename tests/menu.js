// Controle: het vaste menu, de startpagina en het kiezen van een spel (public/app/23-menu-en-start.js)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check } = require('./hulp');

module.exports = async function () {
  console.log('\nMenu en startpagina');
  const code = fs.readFileSync(path.join(ROOT, 'public/app/23-menu-en-start.js'), 'utf8');
  const m = new Map();
  const ctx = { WED: { list: [] }, nk: x => String(x).toLowerCase(), esc: x => String(x), sessionStorage: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) } };
  vm.createContext(ctx);
  vm.runInContext(`var S={},SID='abc',ver=0,n=0,adm=true;const ADM=()=>adm,save=()=>{n++};` + code +
    `;this.a={menuHtml,homeWed,soortZet,zet:(id,k)=>{nieuwSoort=k;soortBewaar(id)},stand:(s,v,a)=>{S=s;ver=v;adm=a;n=0},uit:()=>S.kind,n:()=>n};`, ctx);
  const a = ctx.a, kies = (id, k, s, v = 0, adm = true) => { a.stand(s, v, adm); a.zet(id, k); a.soortZet(); return a.uit(); };
  const h = a.menuHtml('spelen');
  check('menu: zes onderdelen, precies één staat aan', (h.match(/<a /g) || []).length === 6 && (h.match(/class="on"/g) || []).length === 1 && /href="\/spelen" class="on"/.test(h));
  check('menu op Live kijken: wisselen zonder de pagina te herladen', (a.menuHtml('live', true).match(/data-ktab/g) || []).length === 3);
  check('gekozen spel staat klaar in de nieuwe sessie', kies('abc', 'killer', { kind: 'toernooi' }) === 'killer' && a.n() === 1);
  a.stand({ kind: 'toernooi' }, 0, true); a.soortZet();
  check('de keuze geldt één keer', a.uit() === 'toernooi');
  check('keuze voor een andere sessie telt niet', kies('xyz', 'killer', { kind: 'toernooi' }) === 'toernooi');
  check('sessie waar al iets in gebeurd is, blijft zoals hij was', kies('abc', 'killer', { kind: 'single' }, 5) === 'single' && kies('abc', 'killer', { kind: 'toernooi', started: true }) === 'toernooi');
  check('carrièrewedstrijd en meekijker blijven zoals ze waren', kies('abc', 'killer', { kind: 'single', carr: {} }) === 'single' && kies('abc', 'killer', { kind: 'toernooi' }, 0, false) === 'toernooi');
  ctx.WED.list = [{ win: 1, players: [{ n: 'Anna', pid: 'p1', t: 0 }, { n: 'Bram', t: 1 }] }, { win: 0, players: [{ n: 'Kees', t: 0 }, { n: 'Femke', t: 1 }] }];
  check('startpagina: alleen je eigen wedstrijden, op profiel of op naam', a.homeWed({ id: 'p1', n: 'Nieuwe naam' }).length === 1 && a.homeWed({ id: 'p2', n: 'bram' })[0].t === 1 && a.homeWed({ id: 'p9', n: 'Anna' }).length === 0 && a.homeWed(null).length === 0);
};
