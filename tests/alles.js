// Alle controles achter elkaar: npm test
// Alles moet GOED zijn. Is iets FOUT, dan de code repareren, niet de controle.
'use strict';
const { uitslag } = require('./hulp');

(async () => {
  const delen = ['./syntax', './server', './bord', './bord-scherm', './online', './opbouw', './killer', './countup', './checkout', './bijwerken', './carriere', './carriere-tour', './carriere-tours', './carriere-schema', './lopend', './inloggen', './carriere-kalender', './omroeper', './carriere-scherm', './carriere-training', './carriere-majors', './geluid', './carriere-groot', './menu', './pijlgeluid'];
  for (const d of delen) {
    try { await require(d)(); }
    catch (e) { const { check } = require('./hulp'); check('onderdeel ' + d + ' liep vast', false, e.stack); }
  }
  const { goed, fout } = uitslag();
  console.log('\n' + (fout ? `FOUT: ${fout} controle(s) mislukt, ${goed} goed.` : `GOED: alle ${goed} controles geslaagd.`));
  process.exit(fout ? 1 : 0);
})();
