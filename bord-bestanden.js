// Het doorgeefprogramma (map bord/) aanbieden via de website:
//   /api/bord/versie                   vingerafdruk van bord.js, zodat de laptops weten of er iets nieuws is
//   /api/bord/bord.js                  het programma zelf (haalt de laptop op als de vingerafdruk anders is)
//   /api/bord/DartStruners-Bord.zip    alles bij elkaar, voor de eerste keer
// De bestanden komen rechtstreeks uit de map bord/; na 'Website bijwerken' is dat vanzelf de nieuwste versie.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function crc32(buf) { let c = 0xFFFFFFFF; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

// Een gewoon zipbestand zonder compressie (geen extra pakket nodig). bestanden = [[naam, inhoud]]
function maakZip(bestanden) {
  const delen = [], lijst = []; let plek = 0;
  for (const [naam, data] of bestanden) {
    const n = Buffer.from(naam, 'utf8'), k = Buffer.alloc(26);
    k.writeUInt16LE(20, 0); k.writeUInt16LE(0x0800, 2); // versie, namen in UTF-8
    k.writeUInt16LE(0, 4); k.writeUInt16LE(0, 6); k.writeUInt16LE(0x5C21, 8); // geen compressie, vaste datum (1-1-2026)
    k.writeUInt32LE(crc32(data), 10); k.writeUInt32LE(data.length, 14); k.writeUInt32LE(data.length, 18); k.writeUInt16LE(n.length, 22);
    delen.push(Buffer.from('PK\x03\x04', 'latin1'), k, n, data);
    const staart = Buffer.alloc(14); staart.writeUInt32LE(plek, 10);
    lijst.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), k, staart, n);
    plek += 4 + k.length + n.length + data.length;
  }
  const inhoud = Buffer.concat(lijst), eind = Buffer.alloc(22);
  eind.write('PK\x05\x06', 0, 'latin1'); eind.writeUInt16LE(bestanden.length, 8); eind.writeUInt16LE(bestanden.length, 10);
  eind.writeUInt32LE(inhoud.length, 12); eind.writeUInt32LE(plek, 16);
  return Buffer.concat([...delen, inhoud, eind]);
}

// Windows wil in .bat- en .txt-bestanden regeleinden van Windows
const crlf = buf => Buffer.from(buf.toString('utf8').replace(/\r?\n/g, '\r\n'), 'utf8');

function bordBestanden(map) {
  const js = fs.readFileSync(path.join(map, 'bord.js'));
  return {
    js, versie: { sha256: crypto.createHash('sha256').update(js).digest('hex'), size: js.length },
    zip: maakZip([
      ['DartStruners-Bord/Start DartStrunersCamera.bat', crlf(fs.readFileSync(path.join(map, 'Start DartStrunersCamera.bat')))],
      ['DartStruners-Bord/bord.js', js],
      ['DartStruners-Bord/LEESMIJ.txt', crlf(fs.readFileSync(path.join(map, 'LEESMIJ.md')))]
    ])
  };
}
module.exports = { bordBestanden, maakZip };
