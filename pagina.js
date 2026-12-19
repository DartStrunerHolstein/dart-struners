// De Dart Struners – de app-pagina samenstellen.
// public/index.html is het geraamte. Daarin komen:
//   /*@STIJL*/  →  public/app/stijl.css
//   /*@APP*/    →  alle public/app/NN-naam.js achter elkaar, op volgorde van het nummer
// Zo staat de app in overzichtelijke losse bestanden, maar krijgt de browser precies één pagina
// (zoals vroeger): geen bouwstap nodig, en de app werkt ook zonder verbinding net als altijd.
'use strict';
const fs = require('fs');
const path = require('path');

function appBestanden(PUBLIC) {
  const dir = path.join(PUBLIC, 'app');
  return fs.readdirSync(dir).filter(f => /^\d\d-[a-z0-9-]+\.js$/.test(f)).sort().map(f => path.join(dir, f));
}

function bouwPagina(PUBLIC) {
  const t = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(PUBLIC, 'app', 'stijl.css'), 'utf8');
  const js = appBestanden(PUBLIC).map(f => fs.readFileSync(f, 'utf8')).join('');
  for (const m of ['/*@STIJL*/\n', '/*@APP*/\n']) if (t.split(m).length !== 2) throw new Error('index.html: markering ' + m.trim() + ' moet er precies één keer in staan');
  return Buffer.from(t.replace('/*@STIJL*/\n', () => css).replace('/*@APP*/\n', () => js));
}

module.exports = { bouwPagina, appBestanden };
