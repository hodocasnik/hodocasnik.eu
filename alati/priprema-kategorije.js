#!/usr/bin/env node
/* Priprema kategorije: provjera uzoraka prije nego kategorija uđe u raspored (i popis ispravaka za cijelu banku).
   Ništa ne mijenja, ni datoteke ni bazu: samo ispisuje nalaze i prijedloge u Markdownu.
   Upotreba:
     node alati/priprema-kategorije.js                      cijela banka iz data/kategorije.json
     node alati/priprema-kategorije.js --id apostoli        jedna kategorija iz pričuve
     node alati/priprema-kategorije.js --datoteka nova.json  nova kategorija (isti oblik kao u pričuvi)
   Provjere:
   1. vlastito ime: judge na točnom imenu odgovora mora dati taj odgovor (motor v2 to jamči pravilom o imenu);
   2. uzorci bez imena: ista provjera, ali samo uzorcima (ime uz jednu riječ viška, pa pravilo o imenu ne pomaže). Predlaže
      se uzorak od riječi imena i provjerava da popravlja to ime, a ne mijenja presudu ni za jedno drugo ime iz kategorije;
   3. glavni dio imena („Bl. Alojzije Stepinac” iz „– 10. veljače”): motor ga prima, a uzorci autora ne. Za sam početak rečenice
      („Bože” iz „Bože, čuvaj Hrvatsku”) igra pita, pa ga ovdje nema. Autor odlučuje: ostaje, ili
      ga treba odbiti krivim odgovorom;
   4. krivi odgovor koji igra ipak prima kao točan;
   5. preširoki uzorci: koliko imena iz drugih kategorija uzorak odgovora prihvaća (uzorak 200 imena, stalno sjeme);
   6. kratke osnove: osnova od 3 slova sa zvjezdicom (grm*) hvata svaku riječ koja tako počinje.
   Za cijelu banku ispisuju se svi nalazi 1 do 4 i 40 najširih uzoraka; za jednu kategoriju sve. */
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
/* Samo uzorci: riječ koja ne postoji ni u jednom uzorku isključuje pravilo o imenu, a uzorke ne dira. */
const uzorcima = (c, u) => M.judge(c, u + ' qxqxqx');
const glavni = n => { const g = n.replace(/\s*\([^)]*\)(?=\s+[^\s–—(-])/g, '').split(/\s+[–—-]\s+|,\s|\s*\(|:\s/)[0]; return /„[^”“"]*$/.test(g) ? n : g; };
const r = M.rng(20261207);
const jedna = cilj.length === 1, izlaz = [], siroki = [], dijelovi = [], brojac = { vlastito: 0, uzorci: 0, popravljivo: 0, krivi: 0, siroko: 0, kratko: 0 };
for (const c0 of cilj) {
  const c = kopija(c0), nalazi = [];
  c.A.forEach((e, i) => {
    // 1. vlastito ime
    const j = M.judge(c, e.n);
    if (!(j && j.kind === 'a' && j.e === e)) { brojac.vlastito++; nalazi.push(`| vlastito ime | ${e.n} | judge daje ${oznaka(j)} | ručno: dva odgovora s istim imenom? |`); }
    // 2. uzorci bez imena
    const u = uzorcima(c, e.n), samoStop = M.toks(e.n + ' qxqxqx').length < 2;   // ime od samih stop-riječi (Isus, Sveti) čita jedino pravilo o imenu
    if (!samoStop && !(u && u.kind === 'a' && u.e === e)) {
      brojac.uzorci++;
      const uz = prijedlog(e), c2 = sDodanim(c0, i, uz), u2 = uzorcima(c2, e.n);
      const popravlja = u2 && u2.kind === 'a' && u2.e.n === e.n;
      const lomi = c.A.filter((x, k) => k !== i).filter(x => oznaka(uzorcima(c, x.n)) !== oznaka(uzorcima(c2, x.n))).map(x => x.n);
      const ok = popravlja && !lomi.length; if (ok) brojac.popravljivo++;
      nalazi.push(`| uzorci bez imena | ${e.n} | uzorci daju ${oznaka(u)} | ${ok ? `dodati uzorak \`${uz}\`` : `ručno${lomi.length ? ` (uzorak \`${uz}\` mijenja: ${lomi.join(', ')})` : ` (uzorak \`${uz}\` ne pomaže)`}`} |`);
    }
    // 3. glavni dio imena koji uzorci ne primaju
    const g = glavni(e.n), m = g === e.n ? null : M.judge(c, g);
    if (m && m.kind === 'a' && m.e === e && m.kako === 'ime') { const v = uzorcima(c, g); if (!(v && v.kind === 'a' && v.e === e)) dijelovi.push(`| \`${c.id}\` | ${g} | ${e.n} | ${oznaka(v)} |`); }
  });
  // 4. krivi odgovor koji igra prima kao točan
  (c0.w || []).forEach(w => w.split('|')[0].split(';').forEach(x => {
    const t = x.replace(/\*/g, '').trim(), j = t && M.judge(c, t);
    if (j && j.kind === 'a') { brojac.krivi++; nalazi.push(`| krivi odgovor | \`${x.trim()}\` | igra ga prima kao ${oznaka(j)} | ukloniti krivi odgovor ili suziti uzorak točnog |`); }
  }));
  // 5. preširoki uzorci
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
  // 6. kratki uzorci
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
console.log(`- Imena koja judge ne čita kao vlastiti odgovor: ${brojac.vlastito}`);
console.log(`- Imena koja sami uzorci ne čitaju kao vlastiti odgovor: ${brojac.uzorci} (uzorak od riječi imena popravlja ${brojac.popravljivo}, bez promjene ostalih presuda)`);
console.log(`- Glavni dio imena koji motor prima, a uzorci ne: ${dijelovi.length}`);
console.log(`- Krivi odgovor koji igra prima kao točan: ${brojac.krivi}`);
console.log(`- Preširoki uzorci (3 ili više od 200 tuđih imena): ${brojac.siroko}`);
console.log(`- Kratke osnove sa zvjezdicom (3 slova): ${brojac.kratko}`);
console.log(izlaz.join('\n'));
if (dijelovi.length) console.log(`\n## Glavni dio imena koji motor prima, a uzorci ne (${dijelovi.length})\n\n| Kategorija | Upisano | Prizna se | Samo uzorci bi dali |\n|---|---|---|---|\n${dijelovi.join('\n')}`);
if (siroki.length) {
  console.log(`\n## Najširi uzorci (${Math.min(40, siroki.length)} od ${siroki.length})\n\n| Kategorija | Odgovor | Nalaz | Prijedlog |\n|---|---|---|---|`);
  siroki.sort((a, b) => b.n - a.n).slice(0, 40).forEach(x => console.log(x.red));
}
