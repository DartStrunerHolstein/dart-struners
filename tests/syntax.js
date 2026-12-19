// Controle 1: zijn alle programmabestanden leesbaar voor Node/de browser (geen tikfouten die alles laten vastlopen)?
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, check } = require('./hulp');

module.exports = async function () {
  console.log('\nSchrijfwijze van de bestanden');
  for (const f of ['server.js', 'bord/bord.js', 'public/sw.js']) {
    try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); check(f + ' is geldig', true); }
    catch (e) { check(f + ' is geldig', false, String(e.stderr || e.message).split('\n').slice(0, 4).join(' ')); }
  }
  const html = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(s => s.trim());
  check('index.html bevat de app-code', scripts.length > 0);
  scripts.forEach((s, i) => {
    try { new vm.Script(s, { filename: 'index.html script ' + (i + 1) }); check('index.html script ' + (i + 1) + ' is geldig', true); }
    catch (e) { check('index.html script ' + (i + 1) + ' is geldig', false, e.message); }
  });
  for (const f of ['public/manifest.webmanifest']) {
    try { JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); check(f + ' is geldige JSON', true); }
    catch (e) { check(f + ' is geldige JSON', false, e.message); }
  }
};
