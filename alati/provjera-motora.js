#!/usr/bin/env node
/* Provjera motora za prepoznavanje odgovora (motor.js) na cijeloj banci.
   Mjeri dvije stvari:
   - judge: stara presuda (ono što igra boduje bez pitanja igrača);
   - pregled: pomoćni sudac (Šalje se / Misliš na X? / Ima više odgovora), ako ga motor ima.
   Upotreba: node alati/provjera-motora.js [--motor put/do/motor.js] [--stari stari/motor.js [--strogo]] [--json izlaz.json] [--prag 5] [--uzorak 0.25]
   Izlazni kod je 1 ako točnih imena promaši više od praga ili ako padne neki prirodni unos. */
'use strict';
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const KORIJEN = path.join(__dirname, '..');
const M = require(path.resolve(arg('--motor', path.join(KORIJEN, 'motor.js'))));
const K = JSON.parse(fs.readFileSync(path.join(KORIJEN, 'data/kategorije.json'), 'utf8')).map(c => M.parse(JSON.parse(JSON.stringify(c))));
const byId = Object.fromEntries(K.map(c => [c.id, c]));
const PRAG = +arg('--prag', 5), UZORAK = +arg('--uzorak', 1);
const imaPregled = typeof M.pregled === 'function';
const IMENIK = M.imenik ? M.imenik(K) : null;   // kao u igri: imena iz cijele banke

/* Presuda kakvu igra donosi: s pregledom 'tocno' i 'pitaj' su prijedlog odgovora, inače judge. */
function presuda(c, u) {
  const j = M.judge(c, u);
  const J = !j ? { k: 'prazno' } : j.kind === 'a' ? { k: 'a', e: j.e, multi: !!j.multi } : j.kind === 'w' ? { k: 'w' } : { k: 'none' };
  if (!imaPregled) return { j: J, p: J.k === 'a' ? { k: 'tocno', e: J.e, multi: J.multi } : { k: J.k === 'w' ? 'krivo' : 'nema' } };
  const p = M.pregled(c, u, IMENIK);
  const P = !p ? { k: 'prazno' } : { k: p.stanje, e: p.e, multi: !!p.multi, nesigurno: !!p.nesigurno };
  return { j: J, p: P };
}
const ime = e => e ? e.n : '';

/* ===== 1. Točna imena ===== */
function tocnaImena() {
  let n = 0, jOk = 0, pOk = 0, pPitaj = 0; const promasaji = [];
  for (const c of K) for (const e of c.A) {
    n++;
    const r = presuda(c, e.n);
    if (r.j.k === 'a' && r.j.e === e) jOk++;
    if (r.p.k === 'tocno' && r.p.e === e) pOk++;
    else if (r.p.k === 'pitaj' && r.p.e === e) pPitaj++;
    else promasaji.push({ k: c.id, u: e.n, p: r.p.k + (r.p.e ? ': ' + ime(r.p.e) : '') });
  }
  return { n, jOk, pOk, pPitaj, promasaji };
}

/* ===== 2. Prirodni unosi (očekivani odgovor po imenu; KRIVO = poznata zabuna; VISE = nabrajanje) ===== */
const PRIRODNI = [
  ['apostoli', 'Tmoa', 'Toma'],
  ['bozicniobicajiusvi', 'Krmapus', 'Krampus'],
  ['biblija-m', 'Marija Magdalena', 'Marija Magdalena'],
  ['biblija-m', 'Mariji Magdaleni', 'Marija Magdalena'],
  ['biblija-m', 'Mraija Magdalena', 'Marija Magdalena'],
  ['biblija-m', 'Marija Magdalana', 'Marija Magdalena'],
  ['susreti', 'Marija Magdalena', null],
  ['pape', 'Ivan Pavao I', 'Ivan Pavao I.'],
  ['pape', 'Ivan Pavao 1', 'Ivan Pavao I.'],
  ['pape', 'Ivan Pavao 2', 'Ivan Pavao II.'],
  ['pape', 'Ivan Pavao drugi', 'Ivan Pavao II.'],
  ['pape', 'Ivan Pavao II', 'Ivan Pavao II.'],
  ['q133-pape-prvih-stoljeca', 'Siksto I', 'Sv. Siksto I.'],
  ['q133-pape-prvih-stoljeca', 'Siksto drugi', 'Sv. Siksto II.'],
  ['uskrsli', 'Kleofa', 'Kleofa'],
  ['zastitnicieuropgr', 'u Bariju', 'Bari – sv. Nikola'],
  ['svetkovine', 'Svi sveti', 'Svi sveti'],
  ['vjerskiblagdanikao', 'Svi sveti', null],
  ['q078-blagdani-koje-su-uveli-pape', 'svisveti', 'Svi sveti'],
  ['svetkovine', 'svisveti', 'Svi sveti'],
  ['djetinjstvo', 'Joakim i Ana', 'Joakim i Ana'],
  ['samokodmateja', 'Juda se objesio', 'Juda se objesio'],
  ['q137-krsna-imena-papa', 'Wojtyła', 'Karol Wojtyła (Ivan Pavao II.)'],
  ['q137-krsna-imena-papa', 'Karol Wojtila', 'Karol Wojtyła (Ivan Pavao II.)'],
  ['blagdani', 'Presveto Srce Isusovo', 'Presveto Srce Isusovo'],
  ['ikonografija', 'Sveta obitelj', 'Sveta obitelj'],
  ['izrazisasveti', 'Sveti red', 'Sveti red'],
  ['apostoli', 'Matija', 'Matija'],
  ['biblijskaimenauhrv', 'Ivana', 'Ivana'],
  ['abraham', 'Sara Izak Lot', 'VISE'],
  ['q030-od-bozica-do-bogojavljenja', 'Božić', 'KRIVO'],
  ['q030-od-bozica-do-bogojavljenja', 'Bozic', 'KRIVO'],
  // NISTA: ne smije se prihvatiti ni ponuditi (drugo ime iz banke, drugi papa, autor ih je izričito odbio)
  ['oceviubibliji', 'Azarija', 'NISTA'],
  ['q218-knjige-iz-suzanjstva', 'Nehemija', 'NISTA'],
  ['q234-pape-18-stoljeca', 'Benedikt XVI.', 'NISTA'],
  ['marsvijet', 'Rim', 'NISTA'],
  ['q222-proroci-bez-knjige', 'Mihej', 'NISTA'],
];
function prirodni() {
  const rez = [];
  for (const [kid, u, ocek0] of PRIRODNI) {
    const c = byId[kid]; if (!c) { rez.push({ kid, u, ocek: ocek0, preskoceno: 'nema kategorije' }); continue; }
    let ocek = ocek0;
    if (ocek === null) {   // isto ime kao u kategoriji
      const e = c.A.find(e => M.norm(e.n).startsWith(M.norm(u))); ocek = e ? e.n : 'NEMA';
    }
    const r = presuda(c, u);
    const ok = x => ocek === 'KRIVO' ? x.k === 'w' || x.k === 'krivo'
      : ocek === 'NISTA' ? !['a', 'tocno', 'pitaj'].includes(x.k)
      : ocek === 'VISE' ? !!x.multi || x.k === 'dvosmisleno'
      : (x.k === 'a' || x.k === 'tocno' || x.k === 'pitaj') && x.e && x.e.n === ocek;
    rez.push({ kid, u, ocek, judge: r.j.k + (r.j.e ? ': ' + ime(r.j.e) : '') + (r.j.multi ? ' [vise]' : ''), jOk: ok(r.j),
      pregled: r.p.k + (r.p.e ? ': ' + ime(r.p.e) : '') + (r.p.multi ? ' [vise]' : ''), pOk: ok(r.p) });
  }
  return rez;
}

/* ===== 3. Tipfeleri ===== */
const QWERTZ = ['qwertzuiopš', 'asdfghjklčć', 'yxcvbnm'];
const susjed = ch => { for (const red of QWERTZ) { const i = red.indexOf(ch); if (i >= 0) return red[i + 1] || red[i - 1]; } return null; };
const bezKvacica = s => s.replace(/[čć]/g, 'c').replace(/[ČĆ]/g, 'C').replace(/š/g, 's').replace(/Š/g, 'S').replace(/ž/g, 'z').replace(/Ž/g, 'Z').replace(/đ/g, 'd').replace(/Đ/g, 'D');
function tipfeleri(ime, r) {
  const s = ime.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const slova = [...s].map((ch, i) => ({ ch, i })).filter(x => /\p{L}/u.test(x.ch));
  // samo riječi od barem 5 slova; mijenja se jedna takva riječ
  const rijeci = [...s.matchAll(/\p{L}{5,}/gu)];
  if (!rijeci.length) return [];
  const w = rijeci[Math.floor(r() * rijeci.length)], a = w.index, L = w[0].length;
  const pos = a + 1 + Math.floor(r() * (L - 2));   // ne prvo ni zadnje slovo
  const out = [];
  out.push(['zamjena susjednih', s.slice(0, pos) + s[pos + 1] + s[pos] + s.slice(pos + 2)]);
  out.push(['brisanje', s.slice(0, pos) + s.slice(pos + 1)]);
  out.push(['umetanje', s.slice(0, pos) + s[pos] + s.slice(pos)]);
  const sus = susjed(s[pos].toLowerCase()); if (sus) out.push(['zamjena slova', s.slice(0, pos) + sus + s.slice(pos + 1)]);
  if (bezKvacica(s) !== s) out.push(['bez kvačica', bezKvacica(s)]);
  const kraj = a + L;   // padež na kraju te riječi
  const pad = /[aA]$/.test(w[0]) ? s.slice(0, kraj - 1) + 'i' + s.slice(kraj) : s.slice(0, kraj) + 'u' + s.slice(kraj);
  out.push(['padež', pad]);
  void slova;
  return out;
}
function tipfeleriTest() {
  const r = M.rng(20261207), po = {}; let n = 0;
  const z = { n: 0, jIsti: 0, jDrugi: 0, pIsti: 0, pPitajIsti: 0, pDrugi: 0, pDvo: 0 };
  const primjeriDrugi = [];
  for (const c of K) for (const e of c.A) {
    if (UZORAK < 1 && r() > UZORAK) continue;
    for (const [vrsta, u] of tipfeleri(e.n, r)) {
      // ako je varijanta slučajno ime drugog odgovora iste kategorije, preskoči
      if (c.A.some(x => x !== e && M.norm(x.n) === M.norm(u))) continue;
      const x = presuda(c, u), b = po[vrsta] || (po[vrsta] = { n: 0, jIsti: 0, jDrugi: 0, pIsti: 0, pDrugi: 0 });
      n++; z.n++; b.n++;
      const jI = x.j.k === 'a' && x.j.e === e, jD = x.j.k === 'a' && x.j.e !== e;
      const pI = (x.p.k === 'tocno' || x.p.k === 'pitaj') && x.p.e === e, pD = (x.p.k === 'tocno' || x.p.k === 'pitaj') && x.p.e !== e;
      if (jI) { z.jIsti++; b.jIsti++; } if (jD) { z.jDrugi++; b.jDrugi++; }
      if (pI) { z.pIsti++; b.pIsti++; if (x.p.k === 'pitaj') z.pPitajIsti++; } if (pD) { z.pDrugi++; b.pDrugi++; if (primjeriDrugi.length < 25) primjeriDrugi.push({ k: c.id, ime: e.n, u, dobio: x.p.k + ': ' + ime(x.p.e) }); }
      if (x.p.k === 'dvosmisleno') z.pDvo++;
    }
  }
  return { z, po, primjeriDrugi };
}

/* ===== 3b. Tipfeleri na ključnoj riječi: najkraći uzorak odgovora bez zvjezdice (kako igrači najčešće pišu) ===== */
function kljucnaRijec(e) {
  // jednorječni uzorci; za osnovu sa zvjezdicom uzima se riječ iz imena odgovora koja tako počinje (magdalen* → magdalena)
  const imeT = M.norm(e.n).split(' ');
  const rijeci = e.P.map(pp => pp[0]).filter(t => t.length === 1).map(t => t[0]).map(w => {
    if (!w.endsWith('*')) return w;
    const s = w.slice(0, -1); return imeT.find(x => x.startsWith(s)) || null;
  }).filter(w => w && w.length >= 4);
  return rijeci.sort((a, b) => a.length - b.length)[0] || null;
}
function kljucneTest() {
  const r = M.rng(77), z = { n: 0, jIsti: 0, jDrugi: 0, pIsti: 0, pPitaj: 0, pDrugi: 0, pDvo: 0 }, primjeri = [];
  for (const c of K) for (const e of c.A) {
    if (UZORAK < 1 && r() > UZORAK) continue;
    const w = kljucnaRijec(e); if (!w || w.length < 4) continue;
    for (const [vrsta, u] of tipfeleri(w, r)) {
      if (vrsta === 'bez kvačica') continue;
      if (c.A.some(x => x !== e && M.norm(x.n) === M.norm(u))) continue;
      const x = presuda(c, u); z.n++;
      if (x.j.k === 'a' && x.j.e === e) z.jIsti++; else if (x.j.k === 'a') z.jDrugi++;
      const pe = (x.p.k === 'tocno' || x.p.k === 'pitaj') ? x.p.e : null;
      if (pe === e) { z.pIsti++; if (x.p.k === 'pitaj') z.pPitaj++; }
      else if (pe) { z.pDrugi++; if (primjeri.length < 25) primjeri.push({ k: c.id, ime: e.n, u, dobio: x.p.k + ': ' + ime(pe) }); }
      if (x.p.k === 'dvosmisleno') z.pDvo++;
    }
  }
  return { z, primjeri };
}

/* ===== 4. Lažni pogoci: imena iz drugih kategorija i poznati krivi odgovori ===== */
function lazniTest() {
  const r = M.rng(4242), svaImena = K.flatMap(c => c.A.map(e => e.n));
  const z = { n: 0, jPrihvaceno: 0, pTocno: 0, pPitaj: 0, krivih: 0, krivihOstaloKrivo: 0, krivihJudge: 0, tn: 0, tj: 0, tTocno: 0, tPitaj: 0 };
  const primjeri = [], primjeriT = [], primjeriK = [];
  for (const c of K) {
    const imena = new Set(c.A.map(e => M.norm(e.n)));
    for (let i = 0; i < 25; i++) {
      const u = svaImena[Math.floor(r() * svaImena.length)];
      if (imena.has(M.norm(u))) continue;
      const x = presuda(c, u); z.n++;
      if (x.j.k === 'a') z.jPrihvaceno++;
      if (x.p.k === 'tocno') z.pTocno++;
      if (x.p.k === 'pitaj') { z.pPitaj++; if (primjeri.length < 25) primjeri.push({ k: c.id, u, dobio: 'pitaj: ' + ime(x.p.e) }); }
      // isto ime s jednim tipfelerom: više nije točno ime iz banke, pa se vidi koliko prijedloga „procuri”
      const V = tipfeleri(u, r).filter(v => v[0] !== 'bez kvačica');
      if (!V.length) continue;
      const v = V[Math.floor(r() * V.length)][1];
      if (imena.has(M.norm(v))) continue;
      const y = presuda(c, v); z.tn++;
      if (y.j.k === 'a') z.tj++;
      if (y.p.k === 'tocno') z.tTocno++;
      if (y.p.k === 'pitaj') { z.tPitaj++; if (primjeriT.length < 40) primjeriT.push({ k: c.id, u: v, dobio: 'pitaj: ' + ime(y.p.e) }); }
    }
    for (const w of c.W) for (const pp of w.P) {
      const u = pp[0].join(' ').replace(/\*/g, ''); if (!u.trim()) continue;
      const x = presuda(c, u); z.krivih++;
      if (x.j.k === 'w') z.krivihJudge++;
      if (x.p.k === 'krivo' || x.p.k === 'nema') z.krivihOstaloKrivo++;
      else if (primjeriK.length < 10) primjeriK.push({ k: c.id, u, dobio: x.p.k + ': ' + ime(x.p.e) });
    }
  }
  return { z, primjeri, primjeriT, primjeriK };
}

/* ===== izvještaj ===== */
const t0 = process.hrtime.bigint();
const R = { motor: arg('--motor', 'motor.js'), imaPregled, tocna: tocnaImena(), prirodni: prirodni(), tipfeleri: tipfeleriTest(), kljucne: kljucneTest(), lazni: lazniTest() };
const ms = Number(process.hrtime.bigint() - t0) / 1e6;
// brzina: najveća kategorija
const najveca = K.reduce((a, c) => c.A.length > a.A.length ? c : a);
const t1 = process.hrtime.bigint(); for (let i = 0; i < 500; i++) presuda(najveca, najveca.A[i % najveca.A.length].n.slice(0, 7) + 'x');
R.brzinaMs = Number(process.hrtime.bigint() - t1) / 1e6 / 500; R.najvecaKategorija = najveca.A.length;

const pct = (a, b) => b ? (100 * a / b).toFixed(1) + ' %' : '-';
const T = R.tocna, P = R.prirodni, Z = R.tipfeleri.z, L = R.lazni.z;
console.log(`Motor: ${R.motor}${imaPregled ? ' (s pregledom)' : ' (bez pregleda)'} · ${K.length} kategorija · ${T.n} odgovora · ${Math.round(ms / 1000)} s`);
console.log(`\n1. Točna imena: judge ${T.jOk}/${T.n} · pregled siguran ${T.pOk}, pita ${T.pPitaj}, promašaj ${T.promasaji.length}`);
T.promasaji.slice(0, 20).forEach(p => console.log(`   ${p.k}: „${p.u}” → ${p.p}`));
console.log(`\n2. Prirodni unosi: judge ${P.filter(x => x.jOk).length}/${P.length} · pregled ${P.filter(x => x.pOk).length}/${P.length}`);
P.forEach(x => console.log(`   ${x.pOk ? 'DA ' : 'NE '} ${x.kid}: „${x.u}” očekivano ${x.ocek} | judge ${x.judge} | pregled ${x.pregled}`));
console.log(`\n3. Tipfeleri (${Z.n}): judge isti ${pct(Z.jIsti, Z.n)}, drugi ${pct(Z.jDrugi, Z.n)} · pregled isti ${pct(Z.pIsti, Z.n)} (od toga pita ${pct(Z.pPitajIsti, Z.n)}), drugi ${pct(Z.pDrugi, Z.n)}, „ima više” ${pct(Z.pDvo, Z.n)}`);
for (const [v, b] of Object.entries(R.tipfeleri.po)) console.log(`   ${v.padEnd(18)} n=${String(b.n).padStart(5)}  judge isti ${pct(b.jIsti, b.n).padStart(7)} drugi ${pct(b.jDrugi, b.n).padStart(6)} · pregled isti ${pct(b.pIsti, b.n).padStart(7)} drugi ${pct(b.pDrugi, b.n).padStart(6)}`);
const Q = R.kljucne.z;
console.log(`\n3b. Tipfeleri na ključnoj riječi (${Q.n}): judge isti ${pct(Q.jIsti, Q.n)}, drugi ${pct(Q.jDrugi, Q.n)} · pregled isti ${pct(Q.pIsti, Q.n)} (od toga pita ${pct(Q.pPitaj, Q.n)}), drugi ${pct(Q.pDrugi, Q.n)}, „ima više” ${pct(Q.pDvo, Q.n)}`);
console.log(`\n4. Lažni pogoci: tuđa imena ${L.n}: judge prihvaća ${pct(L.jPrihvaceno, L.n)} · pregled siguran ${pct(L.pTocno, L.n)}, pita ${pct(L.pPitaj, L.n)}`);
console.log(`   tuđa imena s tipfelerom ${L.tn}: judge prihvaća ${pct(L.tj, L.tn)} · pregled siguran ${pct(L.tTocno, L.tn)}, pita ${pct(L.tPitaj, L.tn)}`);
console.log(`   poznati krivi ${L.krivih}: judge krivo ${pct(L.krivihJudge, L.krivih)} · pregled ostaje krivo/nema ${pct(L.krivihOstaloKrivo, L.krivih)}`);
console.log(`\nBrzina: ${R.brzinaMs.toFixed(3)} ms po presudi (kategorija od ${R.najvecaKategorija} odgovora, Node)`);
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(R, (k, v) => k === 'e' ? undefined : v, 1));
/* Judge mora ostati isti: usporedba sa starim motorom na svim unosima iz testova. */
if (arg('--stari')) {
  const S = require(path.resolve(arg('--stari')));
  const KS = JSON.parse(fs.readFileSync(path.join(KORIJEN, 'data/kategorije.json'), 'utf8')).map(c => S.parse(c));
  const r = M.rng(99), oz = j => !j ? 'null' : j.kind + (j.e ? ':' + j.e.n : '') + (j.multi ? '+' : '') + (j.m ? ':' + j.m : '');
  let n = 0, raz = 0;
  K.forEach((c, i) => { const cs = KS[i]; c.A.forEach(e => { for (const u of [e.n, ...tipfeleri(e.n, r).map(x => x[1])]) { n++; if (oz(M.judge(c, u)) !== oz(S.judge(cs, u))) raz++; } }); });
  const d = ['2026-12-07', '2027-01-01', '2026-06-30'].every(k => JSON.stringify(M.dayCats(k, K, {}, 8)) === JSON.stringify(S.dayCats(k, KS, {}, 8)));
  console.log(`\nParitet sa starim motorom: judge ${n - raz}/${n} isto · dayCats ${d ? 'isto' : 'RAZLIKA'}`);
  R.paritet = { n, raz, dayCats: d };
  if ((raz || !d) && process.argv.includes('--strogo')) process.exitCode = 1;   // za promjene koje ne smiju dirati judge
}
const pad = T.promasaji.length > PRAG || P.some(x => !x.pOk && !x.preskoceno);
if (pad) process.exitCode = 1;
