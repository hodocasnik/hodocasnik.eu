#!/usr/bin/env node
/* Priprema kategorije: provjera uzoraka prije nego kategorija uđe u raspored (i popis ispravaka za cijelu banku).
   Ništa ne mijenja, ni datoteke ni bazu: samo ispisuje nalaze i prijedloge u Markdownu.
   Upotreba:
     node alati/priprema-kategorije.js                      cijela banka iz data/kategorije.json
     node alati/priprema-kategorije.js --id apostoli        jedna kategorija iz pričuve
     node alati/priprema-kategorije.js --datoteka nova.json  nova kategorija (isti oblik kao u pričuvi)
   Provjere:
   1. vlastito ime: judge na točnom imenu odgovora mora dati taj odgovor; ako ne da, predlaže se uzorak od riječi
      imena i provjerava da popravlja to ime, a ne mijenja presudu ni za jedno drugo ime iz kategorije;
   2. preširoki uzorci: koliko imena iz drugih kategorija uzorak odgovora prihvaća (uzorak 200 imena, stalno sjeme);
   3. kratke osnove: osnova od 3 slova sa zvjezdicom (grm*) hvata svaku riječ koja tako počinje.
   Za cijelu banku ispisuju se sva vlastita imena i 40 najširih uzoraka; za jednu kategoriju sve. */
'use strict';
const fs = require('fs'), path = require('path');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const KORIJEN = path.join(__dirname, '..');
const M = require(path.join(KORIJEN, 'motor.js'));
const svi = JSON.parse(fs.readFileSync(path.join(KORIJEN, 'data/kategorije.json'), 'utf8'));
const kopija = o => M.parse(JSON.parse(JSON.stringify(o)));
let cilj = svi;
if (arg('--id')) cilj = svi.filter(c => c.id === arg('--id'));
if (arg('--datoteka')) { const d = JSON.parse(fs.readFileSync(arg('--datoteka'), 'utf8')); cilj = Array.isArray(d) ? d : [d]; }
if (!cilj.length) { console.error('Nema takve kategorije.'); process.exit(2); }

const sviP = svi.map(kopija), svaImena = sviP.flatMap(c => c.A.map(e => ({ n: e.n, k: c.id })));
const oznaka = j => !j ? 'ništa' : j.kind === 'a' ? `„${j.e.n}”${j.multi ? ' (više pojmova)' : ''}` : j.kind === 'w' ? 'krivi odgovor' : 'ništa';
/* Prijedlog uzorka: riječi imena bez stop-riječi; dulje riječi dobiju osnovu sa zvjezdicom, da prođu i padeži. */
function prijedlog(e) {
  return M.toks(e.n).map(w => /^\d+$/.test(w) || w.length < 6 ? w : w.slice(0, w.length - 1) + '*').join(' ');
}
function sDodanim(c0, idx, uz) {
  const o = JSON.parse(JSON.stringify(c0)), f = o.a[idx].split('|');
  f[3] = (f[3] ? f[3] + ';' : '') + uz; o.a[idx] = f.join('|');
  return M.parse(o);
}
const r = M.rng(20261207);
const jedna = cilj.length === 1, izlaz = [], siroki = [], brojac = { vlastito: 0, popravljivo: 0, siroko: 0, kratko: 0 };
for (const c0 of cilj) {
  const c = kopija(c0), nalazi = [];
  // 1. vlastito ime
  c.A.forEach((e, i) => {
    const j = M.judge(c, e.n);
    if (j && j.kind === 'a' && j.e === e) return;
    brojac.vlastito++;
    const uz = prijedlog(e), c2 = sDodanim(c0, i, uz), j2 = M.judge(c2, e.n);
    const popravlja = j2 && j2.kind === 'a' && j2.e.n === e.n;
    const lomi = c.A.filter((x, k) => k !== i).filter(x => oznaka(M.judge(c, x.n)) !== oznaka(M.judge(c2, x.n))).map(x => x.n);
    const ok = popravlja && !lomi.length;
    if (ok) brojac.popravljivo++;
    nalazi.push(`| vlastito ime | ${e.n} | judge daje ${oznaka(j)} | ${ok ? `dodati uzorak \`${uz}\`` : `ručno${lomi.length ? ` (uzorak \`${uz}\` mijenja: ${lomi.join(', ')})` : ` (uzorak \`${uz}\` ne pomaže)`}`} |`);
  });
  // 2. preširoki uzorci
  const vlastita = new Set(c.A.map(e => M.norm(e.n))), po = new Map();
  for (let k = 0; k < 200; k++) {
    const x = svaImena[Math.floor(r() * svaImena.length)];
    if (x.k === c.id || vlastita.has(M.norm(x.n))) continue;
    const j = M.judge(c, x.n);
    if (j && j.kind === 'a') { const L = po.get(j.e) || []; L.push(x.n); po.set(j.e, L); }
  }
  for (const [e, L] of po) if (L.length >= 3) {
    brojac.siroko++;
    const red = `| preširok uzorak | ${e.n} | prima ${L.length} od 200 tuđih imena, npr. ${L.slice(0, 3).map(x => '„' + x + '”').join(', ')} | suziti uzorak ili dodati krivi odgovor |`;
    if (jedna) nalazi.push(red); else siroki.push({ n: L.length, red: red.replace('| preširok uzorak |', `| \`${c.id}\` |`) });
  }
  // 3. kratki uzorci
  c.A.forEach(e => e.P.forEach(pp => {
    const t = pp[0];
    if (t.length === 1 && t[0].endsWith('*') && t[0].length <= 4) {
      brojac.kratko++;
      if (jedna) nalazi.push(`| kratka osnova | ${e.n} | \`${t[0]}\` | osnova od 3 slova hvata svaku riječ koja tako počinje |`);
    }
  }));
  if (nalazi.length) izlaz.push(`\n### ${c.k} (\`${c.id}\`)\n\n| Vrsta | Odgovor | Nalaz | Prijedlog |\n|---|---|---|---|\n${nalazi.join('\n')}`);
}
console.log(`# Priprema kategorija: ${cilj.length} ${cilj.length === 1 ? 'kategorija' : 'kategorija'}\n`);
console.log(`- Imena koja judge ne čita kao vlastiti odgovor: ${brojac.vlastito} (uzorak od riječi imena popravlja ${brojac.popravljivo}, bez promjene ostalih presuda)`);
console.log(`- Preširoki uzorci (3 ili više od 200 tuđih imena): ${brojac.siroko}`);
console.log(`- Kratke osnove sa zvjezdicom (3 slova): ${brojac.kratko}`);
console.log(izlaz.join('\n'));
if (siroki.length) {
  console.log(`\n## Najširi uzorci (${Math.min(40, siroki.length)} od ${siroki.length})\n\n| Kategorija | Odgovor | Nalaz | Prijedlog |\n|---|---|---|---|`);
  siroki.sort((a, b) => b.n - a.n).slice(0, 40).forEach(x => console.log(x.red));
}
