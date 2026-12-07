/* Banka za testove motora i poslužitelja.
   data/kategorije.json više nije cijela banka, nego samo kategorije za vježbu bez veze. Testovi zato uzimaju zadnju cijelu banku
   koja je ionako javna, iz povijesti gita (849 kategorija, 16 706 odgovora). Tako su i brojke usporedive iz PR-a u PR.
   Druga banka: --banka put/do/datoteke.json (isti oblik). Nove kategorije iz baze ne spremaj u repozitorij. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const KORIJEN = path.join(__dirname, '..'), COMMIT = '248c8160581906b9241b3d9c71395dc3402f6ae0';
function izGita(f) {
  try { return JSON.parse(execFileSync('git', ['-C', KORIJEN, 'show', `${COMMIT}:${f}`], { maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] })); }
  catch (e) { console.error(`Nema commita ${COMMIT.slice(0, 7)} u ovom klonu. Dohvati ga: git fetch --depth=1 origin ${COMMIT}`); process.exit(2); }
}
const i = process.argv.indexOf('--banka');
module.exports = {
  banka: () => i > 0 ? JSON.parse(fs.readFileSync(process.argv[i + 1], 'utf8')) : izGita('data/kategorije.json'),
  raspored: () => izGita('data/raspored.json'),
};
