#!/usr/bin/env node
/* Provjera promjene u banci prije upisa u bazu.
   Upotreba: node alati/provjeri_promjenu.js kategorija.json promjena.json
   kategorija.json: ono što vraća SQL  select igra.kategorija_json('<id>')  (objekt s poljima a, w, ...).
   promjena.json: {
     "vrsta": "novi" | "uzorci" | "krivi",
     "odgovor": "Naziv|razina|izvor|uzorci|napomena"   (za "novi"; napomena smije izostati),
     "naziv": "Naziv postojećeg odgovora", "uzorci": "a*;b*"   (za "uzorci": dodaje uzorke tom odgovoru),
     "krivi": "uzorci|objašnjenje"                         (za "krivi"),
     "testovi": [{"unos": "što je igrač upisao", "ocekivano": "Naziv odgovora" | "krivo" | "nista"}],
     "povijest": [{"unos": "...", "odgovor": "Naziv koji je igra priznala"}]   (točni upisi igrača iz baze)
   }
   Ispisuje JSON {ok, nova_kategorija, padovi}. ok=false znači: NE upisivati, pitati autora. */
const fs = require('fs'), path = require('path');
const M = require(path.join(__dirname, '..', 'motor.js'));
const [cf, pf] = process.argv.slice(2);
const cat = JSON.parse(fs.readFileSync(cf, 'utf8')), P = JSON.parse(fs.readFileSync(pf, 'utf8'));
const c0 = M.parse(cat), nova = JSON.parse(JSON.stringify(cat)), padovi = [];
const nazivOf = s => s.split('|')[0];
if (P.vrsta === 'novi') {
  const f = P.odgovor.split('|');
  if (f.length < 4 || !f[0] || !/^[1-7]$/.test(f[1]) || !f[3]) padovi.push('Odgovor mora biti „naziv|razina|izvor|uzorci”.');
  if (nova.a.some(a => M.norm(nazivOf(a)) === M.norm(f[0]))) padovi.push('Odgovor s tim nazivom već postoji: dodaj uzorke (vrsta "uzorci").');
  if (+f[1] > (cat.razine === 7 ? 7 : 4)) padovi.push(`Razina ${f[1]} ne postoji u ovoj kategoriji (najviše ${cat.razine === 7 ? 7 : 4}).`);
  nova.a.push(P.odgovor);
} else if (P.vrsta === 'uzorci') {
  const i = nova.a.findIndex(a => nazivOf(a) === P.naziv);
  if (i < 0) padovi.push(`Nema odgovora „${P.naziv}”.`);
  else { const f = nova.a[i].split('|'); f[3] = f[3] + ';' + P.uzorci; nova.a[i] = f.join('|'); }
} else if (P.vrsta === 'krivi') {
  const f = P.krivi.split('|');
  if (f.length !== 2 || !f[0] || !f[1]) padovi.push('Krivi odgovor mora biti „uzorci|objašnjenje”.');
  nova.w = (nova.w || []).concat([P.krivi]);
} else padovi.push('Nepoznata vrsta promjene.');
let c1;
try { c1 = M.parse(nova); } catch (e) { padovi.push('Motor ne može pročitati novu kategoriju: ' + e.message); }
const res = (c, t) => { const m = M.judge(c, t); return !m || m.kind === 'none' ? 'nista' : m.kind === 'w' ? 'krivo' : m.e.n; };
if (c1) {
  for (const t of P.testovi || []) {
    const r = res(c1, t.unos);
    if (r !== t.ocekivano) padovi.push(`Test: „${t.unos}” daje „${r}”, a očekivano je „${t.ocekivano}”.`);
  }
  // Ništa što je prije vrijedilo ne smije promijeniti značenje: nazivi i osnove uzoraka svih postojećih odgovora.
  const changed = P.vrsta === 'uzorci' ? P.naziv : null;
  for (const a of cat.a) {
    const f = a.split('|'), probe = [f[0]].concat(f[3].split(';').map(u => u.replace(/\*/g, '').trim()).filter(u => u.length > 2));
    for (const t of probe) {
      const r0 = res(c0, t), r1 = res(c1, t);
      if (r0 !== r1 && f[0] !== changed) padovi.push(`Regresija: „${t}” je prije davao „${r0}”, a sad daje „${r1}”.`);
    }
  }
  for (const h of P.povijest || []) {
    const r1 = res(c1, h.unos);
    if (r1 !== h.odgovor) padovi.push(`Povijest: igrač je upisao „${h.unos}” i dobio „${h.odgovor}”, a sad bi dobio „${r1}”.`);
  }
}
process.stdout.write(JSON.stringify({ ok: !padovi.length, padovi, nova_kategorija: nova }, null, 1) + '\n');
process.exit(padovi.length ? 1 : 0);
