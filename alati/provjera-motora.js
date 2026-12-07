#!/usr/bin/env node
/* Provjera motora za prepoznavanje odgovora (motor.js) na cijeloj banci.
   Mjeri dvije stvari:
   - judge: presuda bez pitanja igrača (naknadno priznavanje i „Ne, pošalji kako piše”);
   - pregled: ono što igrač stvarno dobije (točno, „Misliš na X?”, „Ima više odgovora”), ako ga motor ima.
   Upotreba: node alati/provjera-motora.js [--motor put/do/motor.js] [--stari stari/motor.js [--strogo]] [--razlike izlaz.md]
             [--json izlaz.json] [--uzorak 0.25]
   Uz --stari ispisuje svaku razliku judgea prema starom motoru i razvrstava je: vlastito ime, rimski broj (isti broj drukčije
   napisan), stop-riječ, izjednačenje ili krivi broj (stari je primao drugog papu ili susjednu godinu). Razlika koja ne pripada nijednoj vrsti ruši test. --strogo ruši test na svakoj razlici (za promjene koje
   ne smiju dirati judge).
   Izlazni kod je 1 ako ne prođe bilo koji cilj iz popisa na kraju ispisa. */
'use strict';
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const KORIJEN = path.join(__dirname, '..');
const M = require(path.resolve(arg('--motor', path.join(KORIJEN, 'motor.js'))));
const K = JSON.parse(fs.readFileSync(path.join(KORIJEN, 'data/kategorije.json'), 'utf8')).map(c => M.parse(JSON.parse(JSON.stringify(c))));
const byId = Object.fromEntries(K.map(c => [c.id, c]));
const UZORAK = +arg('--uzorak', 1);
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
/* Glavni dio imena, napisan neovisno o motoru: prije „ – ”, zareza, zagrade ili dvotočke, a zagrada usred imena se preskače; rečenica u navodnicima se ne reže. */
const glavni = n => { const g = n.replace(/\s*\([^)]*\)(?=\s+[^\s–—(-])/g, '').split(/\s+[–—-]\s+|,\s|\s*\(|:\s/)[0]; return /„[^”“"]*$/.test(g) ? n : g; };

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
/* 4. polje 'pitaj': premetnuta slova, padež i ime bez razmaka smiju proći samo uz potvrdu igrača, nikad tiho */
const PRIRODNI = [
  ['apostoli', 'Tmoa', 'Toma', 'pitaj'],
  ['bozicniobicajiusvi', 'Krmapus', 'Krampus', 'pitaj'],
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
  ['zastitnicieuropgr', 'u Bariju', 'Bari – sv. Nikola', 'pitaj'],
  ['svetkovine', 'Svi sveti', 'Svi sveti'],
  ['vjerskiblagdanikao', 'Svi sveti', null],
  ['q078-blagdani-koje-su-uveli-pape', 'svisveti', 'Svi sveti', 'pitaj'],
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
/* Dodatni unosi za pravila motora v2 (broje se odvojeno, da ciljani broj 37 ostane usporediv) */
const DODATNI = [
  ['q133-pape-prvih-stoljeca', 'siksto i', 'Sv. Siksto I.'],                      // malo slovo na kraju je rimski broj
  ['novozavjetninaa', 'Ana', 'Ana proročica'],                                    // uzorak autora prije glavnog dijela drugog imena
  ['novozavjetninaa', 'Ananija', 'Ananija iz Damaska'],
  ['q001-sveci-lijecnici', 'Sv. Josip', 'NISTA'],                                 // nije „Sv. Josip (Giuseppe) Moscati”
  ['q001-sveci-lijecnici', 'Josip Moscati', 'Sv. Josip (Giuseppe) Moscati'],
  ['q090-psalmi-za-prigode', 'Benedikt XVI.', 'NISTA'],                           // sam rimski broj nije „Psalam 16”
  ['brojeviunasojvjeri', 'Sv. Marcel I.', 'NISTA'],                               // ni „1 – jedan Bog”
  ['q210-spomendani-hrvatskih-svetaca', 'Bl. Alojzije Stepinac', 'Bl. Alojzije Stepinac – 10. veljače'],
  ['svetiimenomstjepan', 'sv. Stjepan Uagrski', 'sv. Stjepan Ugarski', 'pitaj'],  // a ne tiho Stjepan Prvomučenik
  ['q015-biblijska-mjesta-na-b', 'Betelhem', 'Betlehem', 'pitaj'],                // a ne tiho Betel
  // stvarni unosi igrača na kojima je motor griješio
  ['svetiimenompetarip', 'pavao 6', 'Sv. Pavao VI.'],
  ['q234-pape-18-stoljeca', 'Pio 6', 'Pio VI.'],
  ['q234-pape-18-stoljeca', 'Pio VIII', 'NISTA'],                                 // nije Pio VII.
  ['pape', 'Ivan Pavao III', 'NISTA'],
  ['pape', 'benedikt 14', 'NISTA'],                                               // nije Benedikt XVI.
  ['pape', 'pavao6', 'Pavao VI.', 'pitaj'],
  ['ivani', 'Ivan Pavao I', 'Bl. Ivan Pavao I. (Albino Luciani)'],                // autor je ovu grešku zapisao u napomenu odgovora
  ['ivani', 'ivan', 'KRIVO'],
  ['svetiimenomstjepan', 'Stjepan I.', 'sv. Stjepan I., papa'],
  ['svetiimenomstjepan', 'stjepan uagrski', 'sv. Stjepan Ugarski', 'pitaj'],
  ['bezgresno', '1855', 'NISTA'],                                                 // dogma je iz 1854.
  ['bezgresno', '1854', 'Dogma iz 1854.'],
  ['q140-crkveni-raskoli', '1045', 'NISTA'],
  ['q151-blagoslovljena-voda', 'blagoslov auta', 'NISTA'],                        // ne nudi „Blagoslov kuća”
  ['q321-biblijski-zagovornici', 'terezija', 'NISTA'],                            // ne nudi Jeremiju
  ['blazenstva', 'žena', 'NISTA'],
  ['biblijskilikovinah', 'horeus', 'NISTA'],
  ['marijinaukazanjako', 'lu4d', 'Lurd (1858.)', 'pitaj'],
  ['draguljiikovineubi', 'mijed', 'Bakar (mjed)', 'pitaj'],
  ['q208-strani-sveci-na-hrvatskom-tlu', 'mauro', 'Sv. Mavro Porečki', 'pitaj'],
  ['q128-biblijska-mjesta-na-k', 'kafar aum', 'Kafarnaum', 'pitaj'],
  // početak molitve, pjesme ili rečenice nije cijeli odgovor: igra pita
  ['hrvatskecrkvenepje', 'Bože', 'Bože, čuvaj Hrvatsku', 'pitaj'],
  ['hrvatskecrkvenepje', 'boze!', 'Bože, čuvaj Hrvatsku', 'pitaj'],
  ['q032-molitve-svetaca', 'zdravo', 'Zdravo, Kraljice (Salve Regina)', 'pitaj'],
  ['velikipetak', 'Oče', 'Oče, oprosti im', 'pitaj'],
  ['trsat', 'Predaja', 'Predaja: sliku je naslikao sv. Luka', 'pitaj'],
  ['svijecnica', 'Krist', 'Krist – svjetlo naroda', 'pitaj'],
  ['svetiimenomstjepan', 'sv. Stjepan I.', 'sv. Stjepan I., papa'],               // puno ime, a ne početak: bez pitanja
  ['q224-galilejci-u-bibliji', 'Ivana', 'Ivana, žena Huzina'],
  // nepotpun odgovor: samo dio imena koji uzorci ne prepoznaju (stvarni unosi igrača)
  ['rijeci', 'Bože', 'Bože moj, Bože moj, zašto si me ostavio?', 'pitaj'],
  ['q235-renesansni-pape', 'aleksandar', 'Aleksandar VI.', 'pitaj'],
  ['q203-americki-sveci', 'tereza', 'Sv. Terezija od Anda', 'pitaj'],
  ['q203-americki-sveci', 'juan', 'Sv. Juan Diego', 'pitaj'],
  ['zagrebackatedrala', 'barok', 'Barokni oltari preneseni u druge crkve', 'pitaj'],
  ['q252-sakramentalni-pojmovi-na-p', 'pomaz', 'Pomazanje bolesnika', 'pitaj'],
  ['papeuhrvatskoj', 'Benedkit XVI', 'Benedikt XVI. u Zagrebu 2011.', 'pitaj'],
  ['q234-pape-18-stoljeca', 'benedikt', 'VISE'],                                  // Benedikt XIII. i XIV.: traži još koju riječ
  ['pape', 'Pavao', 'VISE'],
  ['q140-crkveni-raskoli', 'crkveni', 'NISTA'],                                   // riječi iz samog pitanja ne otkrivaju odgovor
  ['isusovekusnjeipust', 'kušnje', 'NISTA'],
  ['papeuhrvatskoj', 'Benedikt XIV', 'NISTA'],
  ['q235-renesansni-pape', 'aleksandar VII', 'NISTA'],
  ['slavnecrkvesvijeta', 'maria', 'VISE'],                                       // Santa Maria Maggiore ili tipfeler za Marka: ne bira se
  ['bastina', 'senjska ploča', 'NISTA'],                                          // postoji, i nije Sinjska alka
  ['q097-biskupijske-ustanove', 'biskupski pastoral', 'NISTA'],
];
function prirodni(popis) {
  const rez = [];
  for (const [kid, u, ocek0, nacin] of popis) {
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
    rez.push({ kid, u, ocek, nacin: nacin || '', judge: r.j.k + (r.j.e ? ': ' + ime(r.j.e) : '') + (r.j.multi ? ' [vise]' : ''), jOk: ok(r.j),
      pregled: r.p.k + (r.p.e ? ': ' + ime(r.p.e) : '') + (r.p.multi ? ' [vise]' : ''), pOk: ok(r.p) && (nacin !== 'pitaj' || r.p.k === 'pitaj' && r.j.k !== 'a' || r.p.k === 'pitaj' && r.j.e !== r.p.e) });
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

/* ===== 3c. Sveci bez naslova: u banci piše „Sv. Stjepan Ugarski”, a igrači pišu „stjepan ugarski” ===== */
function bezNaslovaTest() {
  const r = M.rng(11), z = { n: 0, ok: 0, krivi: 0, tn: 0, tIsti: 0, tPita: 0, tKrivi: 0 }, primjeri = [], g = n => n.replace(/\s*\([^)]*\)/g, '').split(/\s+[–—]\s+|,\s|:\s/)[0].trim();
  for (const c of K) for (const e of c.A) {
    const m = /^(sv|bl)\.\s+(.+)$/i.exec(g(e.n)); if (!m) continue;
    const n = m[2]; if (c.A.some(x => x !== e && M.norm(g(x.n).replace(/^(sv|bl)\.\s+/i, '')) === M.norm(n))) continue;
    for (const u of [n, 'sveti ' + n.toLowerCase()]) { const p = presuda(c, u).p; z.n++; if (p.e === e) z.ok++; else if (p.e) z.krivi++; }
    for (const [v, u] of tipfeleri(n, r)) { if (v === 'bez kvačica') continue; const p = presuda(c, u).p; z.tn++; if (p.e === e) { z.tIsti++; if (p.k === 'pitaj') z.tPita++; } else if (p.e) { z.tKrivi++; primjeri.push(`${c.id}: „${u}” → ${p.k} ${ime(p.e)}, treba ${e.n}`); } }
  }
  return { z, primjeri };
}

/* ===== 4. Lažni pogoci: imena iz drugih kategorija i poznati krivi odgovori ===== */
/* Poznati krivi odgovori kao unosi: riječi uzorka kako ih motor čita i uzorak kako ga je autor napisao (sa stop-riječima) */
function kriviUnosi(c) {
  const out = new Set();
  for (const w of c.w || []) for (const x of w.split('|')[0].split(';')) { const t = x.replace(/\*/g, '').trim(); if (t) { out.add(t); out.add(M.toks(x, 1).join(' ').replace(/\*/g, '')); } }
  return [...out].filter(x => x.trim());
}
function lazniTest() {
  const r = M.rng(4242), svaImena = K.flatMap(c => c.A.map(e => e.n));
  const z = { n: 0, jPrihvaceno: 0, pTocno: 0, pPitaj: 0, krivih: 0, krivihOstaloKrivo: 0, krivihJudge: 0, tn: 0, tj: 0, tTocno: 0, tPitaj: 0 };
  const primjeri = [], primjeriT = [], primjeriK = [];
  for (const c of K) {
    // isto ime ili glavni dio imena odgovora ove kategorije nije tuđe (Krštenje Gospodinovo, blagdan)
    const imena = new Set(c.A.flatMap(e => [M.norm(e.n), M.norm(glavni(e.n))]));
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
    for (const u of kriviUnosi(c)) {
      const x = presuda(c, u); z.krivih++;
      if (x.j.k === 'w') z.krivihJudge++;
      if (x.p.k === 'krivo' || x.p.k === 'nema') z.krivihOstaloKrivo++;
      else if (primjeriK.length < 10) primjeriK.push({ k: c.id, u, dobio: x.p.k + ': ' + ime(x.p.e) });
    }
  }
  return { z, primjeri, primjeriT, primjeriK };
}

/* ===== 4b. Brojevi: isti broj drukčije napisan je isti odgovor, a drugi broj uz isto ime nije ===== */
const RV = { II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16 };
function brojeviTest() {
  const z = { isti: 0, istiLose: [], drugi: 0, drugiLose: [], godina: 0, godinaLose: [] };
  const prima = (c, u, e) => { const r = presuda(c, u); return r.j.e === e || r.p.e === e; };
  for (const c of K) for (const e of c.A) {
    const a = /^(.*?)\b([IVX]+)\b\.?$/.exec(e.n.replace(/\s*\(.*/, '')), b = /^(.*?)\b([IVX]{2,})\b\.?/.exec(e.n);
    if (a && RV[a[2]]) for (const u of [a[1] + RV[a[2]], (a[1] + RV[a[2]] + '.').toLowerCase(), (a[1] + a[2]).toLowerCase()]) { z.isti++; const r = presuda(c, u); if (r.j.e !== e) z.istiLose.push(`${c.id}: „${u}” → ${ime(r.j.e) || 'ništa'}, treba ${e.n}`); }
    if (b && RV[b[2]]) for (const x of ['II', 'III', 'VI', 'IX', 'XIII', 'XX', '19']) if (x !== b[2]) { z.drugi++; if (prima(c, b[1] + x, e)) z.drugiLose.push(`${c.id}: „${b[1] + x}” → ${e.n}`); }
    const god = new Set(e.P.filter(p => p[0].length === 1 && /^\d{4}$/.test(p[0][0])).map(p => +p[0][0]));
    for (const g of god) for (const u of [g + 1, g - 1]) if (!god.has(u)) { z.godina++; if (prima(c, String(u), e)) z.godinaLose.push(`${c.id}: „${u}” → ${e.n}`); }
  }
  return z;
}

/* ===== 4c. Svojstva koja vrijede za svaki unos: pregled i judge se slažu, a način pisanja ne mijenja presudu ===== */
function svojstvaTest() {
  const r = M.rng(7), lose = []; let n = 0;
  const provjeri = (c, u) => {
    n++; let j, p; try { j = M.judge(c, u); p = M.pregled(c, u, IMENIK); } catch (e) { lose.push(`iznimka: ${c.id} „${u}” ${e.message}`); return ''; }
    const kriv = !j !== !p || p && (p.stanje === 'tocno' && (j.kind !== 'a' || j.e !== p.e) || p.stanje === 'krivo' && j.kind !== 'w' || p.stanje === 'nema' && j.kind !== 'none' || p.stanje === 'pitaj' && j.kind === 'a' && j.e === p.e);
    if (kriv) lose.push(`neslaganje: ${c.id} „${u}” judge ${j && j.kind} ${j && ime(j.e)}, pregled ${p && p.stanje} ${p && ime(p.e)}`);
    return p ? `${j.kind} ${ime(j.e)} ${p.stanje} ${ime(p.e)}` : '';
  };
  const NACIN = { 'velika slova': u => u.toUpperCase(), 'mala slova': u => u.toLowerCase(), 'bez kvačica': bezKvacica, 'đ kao dj': u => u.replace(/đ/g, 'dj').replace(/Đ/g, 'Dj'), 'znak na kraju': u => u + '!', 'razmaci': u => '  ' + u.replace(/ /g, '   ') + ' ',
    'tvrdi razmak': u => u.replace(/ /g, '\u00a0'), 'navodnici': u => '"' + u + '"', 'NFD': u => u.normalize('NFD'), 'crtice': u => u.replace(/ /g, '-'), 'nevidljivi znak': u => u + '\u200b' };
  for (const c of K) for (const e of c.A) if (r() < .2) { const o = provjeri(c, e.n); for (const [k, f] of Object.entries(NACIN)) { const v = f(e.n); if (v !== e.n && provjeri(c, v) !== o) lose.push(`ovisi o zapisu (${k}): ${c.id} „${v}”`); } }
  const zn = [...'abcčćdđefghijklmnoprsštuvzžIVX0123456789 .,-–()\'"„”*|;:/\\<>&%$#@!?\u00a0\u200b🙏łøß'];
  for (let i = 0; i < 20000; i++) {
    const c = K[Math.floor(r() * K.length)], a = c.A[Math.floor(r() * c.A.length)].n, b = K[Math.floor(r() * K.length)].A[0].n;
    provjeri(c, r() < .4 ? Array.from({ length: Math.floor(r() * 30) }, () => zn[Math.floor(r() * zn.length)]).join('') : r() < .5 ? a.slice(0, Math.floor(r() * a.length)) + b.slice(Math.floor(r() * b.length)) : a.split(' ').filter(() => r() < .6).concat(b.split(' ').filter(() => r() < .2)).join(' '));
  }
  for (const u of [null, undefined, '', ' ', '*', '.', '|', 0, 123, '__proto__', 'constructor', 'a'.repeat(5000), 'ab '.repeat(3000)]) provjeri(K[0], u);
  return { n, lose };
}

/* ===== 5. Razlike judgea prema starom motoru ===== */
const ARAP = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15, xvi: 16, xvii: 17, xviii: 18, xix: 19, xx: 20, xxi: 21, xxii: 22, xxiii: 23 };
const arapski = u => u.replace(/(\s)([IVXivx]+)\.?(?=\s|$)/g, (m, r, b) => ARAP[b.toLowerCase()] ? r + ARAP[b.toLowerCase()] : m);
const RIMB = Object.fromEntries(Object.entries(ARAP).map(([a, b]) => [b, a]));
const rimskim = u => u.replace(/(\s)(\d{1,2})\.?(?=\s|$)/g, (m, r, b) => RIMB[b] ? r + RIMB[b].toUpperCase() : m);
/* Stari motor primio je odgovor, a broj u unosu ne pripada tom odgovoru: ni po imenu ni po uzorcima. */
function kriviBroj(c, u, e) {
  u = u.replace(/[()]/g, ' ');
  const br = s => [...M.norm(arapski(s)).matchAll(/\b\d+\b|\d+$/g)].map(x => x[0]), bu = br(' ' + u), uz = (c.a.find(s => s.split('|')[0] === e.n) || '').split('|')[3] || '', svoji = new Set([...br(e.n), ...uz.split(';').flatMap(x => br(' ' + x))]);
  return bu.length > 0 && svoji.size > 0 && !bu.some(x => svoji.has(x));
}
const rijeci = s => M.norm(s.replace(/\*/g, ' ')).split(' ').filter(Boolean);
const zb = s => rijeci(s).join('');
const razmak = (u, n) => Math.min(M.lev(zb(u), zb(n)), M.lev(zb(u), zb(glavni(n))));
/* Vrsta razlike određuje se neovisno o novom motoru: starim judgeom na izmijenjenom unosu, imenima i uzorcima iz banke. */
function vrstaRazlike(S, c, cs, u, st, no) {
  if (no && no.kind === 'a') {
    const n = no.e.n, x = rijeci(u).join(' ');
    if (x === rijeci(n).join(' ') || x === rijeci(glavni(n)).join(' ')) return 'vlastito ime';
    for (const ar of [arapski(u), rimskim(u)]) if (ar !== u) { const j = S.judge(cs, ar); if (j && j.kind === 'a' && j.e.n === n || rijeci(ar).join(' ') === rijeci(arapski(n)).join(' ') || rijeci(ar).join(' ') === rijeci(n).join(' ')) return 'rimski broj'; }
    if (st.kind === 'none') {
      const sve = rijeci(u), uz = (c.a.find(s => s.split('|')[0] === n) || '').split('|')[3] || '';
      const ima = uz.split(';').some(p => p.trim() && M.norm(p).split(' ').every(w => w.endsWith('*') ? sve.some(t => t.startsWith(w.slice(0, -1))) : sve.includes(w) || M.toks(w + ' x', 1).length < 2));
      if (ima) return 'stop-riječ';
    }
    if (st.kind === 'a' && st.e.n !== n && razmak(u, n) < razmak(u, st.e.n)) return 'izjednačenje';
    // isti odgovor, ali stari je uz njega brojio i odgovor sa susjednom godinom (Zagreb 1994. i 1998.)
    if (st.kind === 'a' && st.e.n === n && st.multi && !no.multi && /\d{3}/.test(u)) return 'krivi broj';
    return st.kind === 'a' && kriviBroj(c, u, st.e) ? 'krivi broj' : 'NERAZVRSTANO';
  }
  if (no && no.kind === 'w' && st.kind === 'none') return arapski(u) !== u || rimskim(u) !== u ? 'rimski broj' : 'stop-riječ';
  if (st.kind === 'a' && kriviBroj(c, u, st.e)) return 'krivi broj';
  return 'NERAZVRSTANO';
}
function razlikeTest(S) {
  const KS = JSON.parse(fs.readFileSync(path.join(KORIJEN, 'data/kategorije.json'), 'utf8')).map(c => S.parse(c)), ks = Object.fromEntries(KS.map(c => [c.id, c]));
  const oz = j => !j ? 'prazno' : j.kind === 'a' ? `${j.e.n}${j.multi ? ' (više pojmova)' : ''}` : j.kind === 'w' ? 'krivi odgovor' : 'ništa';
  const r = M.rng(99), R5 = { n: 0, popis: [], krivPostaoTocan: [], tudja: { n: 0, st: 0, no: 0, novi: [] } }, vidjeno = new Set();
  const usporedi = (skupina, c, u) => {
    const a = S.judge(ks[c.id], u), b = M.judge(c, u); R5.n++;
    if (oz(a) === oz(b)) return [a, b];
    const k = c.id + '\n' + u; if (!vidjeno.has(k)) { vidjeno.add(k); R5.popis.push({ skupina, k: c.id, u, staro: oz(a), novo: oz(b), vrsta: vrstaRazlike(S, c, ks[c.id], u, a, b) }); }
    return [a, b];
  };
  for (const c of K) for (const e of c.A) {
    usporedi('ime', c, e.n); usporedi('glavni dio imena', c, glavni(e.n));
    for (const [v, u] of tipfeleri(e.n, r)) usporedi('tipfeler: ' + v, c, u);
    const w = kljucnaRijec(e); if (w) for (const [v, u] of tipfeleri(w, r)) usporedi('ključna riječ: ' + v, c, u);
  }
  for (const [kid, u] of PRIRODNI.concat(DODATNI)) if (byId[kid]) usporedi('prirodni unos', byId[kid], u);
  for (const c of K) for (const u of kriviUnosi(c)) { const [a, b] = usporedi('poznati krivi', c, u); if (a && b && a.kind !== 'a' && b.kind === 'a') R5.krivPostaoTocan.push({ k: c.id, u, novo: oz(b) }); }
  const sva = K.flatMap(c => c.A.map(e => e.n)), r2 = M.rng(5);
  for (const c of K) {
    const svoja = new Set(c.A.flatMap(e => [M.norm(e.n), M.norm(glavni(e.n))]));
    for (let i = 0; i < 100; i++) {
      const u = sva[Math.floor(r2() * sva.length)]; if (svoja.has(M.norm(u))) continue;
      const [a, b] = usporedi('tuđe ime', c, u); R5.tudja.n++;
      if (a.kind === 'a') R5.tudja.st++; if (b.kind === 'a') { R5.tudja.no++; if (a.kind !== 'a') R5.tudja.novi.push({ k: c.id, u, novo: oz(b) }); }
    }
  }
  const dani = []; for (let d = 0; d < 400; d++) dani.push(new Date(Date.UTC(2026, 10, 29) + d * 864e5).toISOString().slice(0, 10));
  const rasp = JSON.parse(fs.readFileSync(path.join(KORIJEN, 'data/raspored.json'), 'utf8'));
  R5.isti = {
    dayCats: dani.every(d => [rasp, {}].every(x => JSON.stringify(M.dayCats(d, K, x, 8)) === JSON.stringify(S.dayCats(d, KS, x, 8)))),
    kod: ['dayCats', 'rng', 'seedOf', 'shuffle'].every(f => M[f].toString() === S[f].toString()),
  };
  return R5;
}

/* ===== 6. Ista datoteka u pregledniku (skripta), u Nodeu (require) i u Denu (modul, bez module i this) ===== */
async function okruzenja() {
  const src = fs.readFileSync(path.resolve(arg('--motor', path.join(KORIJEN, 'motor.js'))), 'utf8'), out = { node: typeof M.judge === 'function' };
  const API = ['norm', 'toks', 'lev', 'parse', 'judge', 'pregled', 'imenik', 'rng', 'seedOf', 'shuffle', 'dayCats'];
  try { const ctx = require('vm').createContext({}); ctx.window = ctx; require('vm').runInContext(src, ctx); out.preglednik = API.every(f => typeof ctx.Motor[f] === 'function'); } catch (e) { out.preglednik = false; }
  try { delete globalThis.Motor; await import('data:text/javascript,' + encodeURIComponent(src)); out.modul = !!globalThis.Motor && API.every(f => typeof globalThis.Motor[f] === 'function'); } catch (e) { out.modul = false; }
  return out;
}

/* ===== 7. Brzina na najvećoj kategoriji i unosu od 80 znakova ===== */
function brzina() {
  const uzoraka = c => c.A.concat(c.W).reduce((s, e) => s + e.P.length, 0), c = K.reduce((a, x) => uzoraka(x) > uzoraka(a) ? x : a);
  const unosi = { 'obična rečenica': 'mislim da je to bio onaj svetac iz Italije koji je propovijedao pticama i vukovima',
    'imena s tipfelerima': c.A.map(e => e.n.slice(1)).join(' ').slice(0, 80), 'kratke riječi': 'ab cd ef gh ij kl mn op qr st uv wx yz ac bd ce df eg fh gi hj ik jl km ln mo np q', 'jedna riječ': 'nabukodonozor'.repeat(7).slice(0, 80) };
  const rez = [];
  for (const [ime, u] of Object.entries(unosi)) for (const f of ['judge', 'pregled']) {
    if (typeof M[f] !== 'function') continue;
    for (let i = 0; i < 100; i++) M[f](c, u, IMENIK);
    const t = process.hrtime.bigint(); for (let i = 0; i < 300; i++) M[f](c, u, IMENIK);
    rez.push({ f, ime, ms: Number(process.hrtime.bigint() - t) / 1e6 / 300 });
  }
  return { kategorija: c.id, odgovora: c.A.length, uzoraka: uzoraka(c), rez, max: f => Math.max(0, ...rez.filter(x => x.f === f).map(x => x.ms)) };
}

/* 4d. Početak imena prije zareza ili dvotočke, ili jedna riječ ispred crtice, koji ne prepoznaje nijedan uzorak (Bože iz „Bože,
   čuvaj Hrvatsku”): judge ga sam ne prima, a pregled pita za taj odgovor ili kaže da ih ima više. */
function pocetakTest() {
  const z = { n: 0, pita: 0, vise: 0 }, lose = [];
  for (const c of K) for (const e of c.A) {
    const g = glavni(e.n); if (g === e.n || !rijeci(g).some(t => M.toks(t + ' qxqxqx').length > 1 && !/^isus/.test(t))) continue;   // same pomoćne riječi (O, Ja sam, Isuse) nisu ni početak
    const iza = e.n.slice(e.n.indexOf(g) + g.length); if (e.n.indexOf(g) !== 0 || !(/^[,:]\s/.test(iza) || /^\s+[–—-]\s/.test(iza) && rijeci(g).length === 1)) continue;
    if (M.judge(c, g + ' qxqxqx').kind !== 'none') continue;
    const uP = new Set(rijeci((c.q || '') + ' ' + (c.k || ''))); if (rijeci(g).every(t => uP.has(t) || M.toks(t + ' qxqxqx').length < 2)) continue;   // sve su riječi iz samog pitanja
    const j = M.judge(c, g), p = M.pregled ? M.pregled(c, g, IMENIK) : null; z.n++;
    if (j.kind === 'a') lose.push(`${c.id}: judge prima „${g}” kao ${j.e.n}`);
    else if (p && p.stanje === 'pitaj' && p.e === e) z.pita++;
    else if (p && p.stanje === 'dvosmisleno') z.vise++;
    else lose.push(`${c.id}: „${g}” → ${p ? p.stanje : 'ništa'}, očekivano pitanje za „${e.n}”`);
  }
  return { z, lose };
}

/* 4e. Nepotpun odgovor: jedna prava riječ iz imena (bez zagrade) koju judge ne prepoznaje. Ako je pregled za nju pita, mora pitati za
   odgovor u čijem je imenu ta riječ, a ako je ima više odgovora, ne smije izabrati jedan. Za riječ kojom ime počinje mora pitati ili reći da
   ih ima više, a riječi iz samog pitanja ne smiju ništa otkriti. */
function nepotpunTest() {
  const z = { n: 0, pita: 0, vise: 0, nema: 0, q: 0, prvih: 0, prvihOk: 0 }, lose = [], loseQ = [];
  const prava = t => t.length >= 4 && !/^\d+$/.test(t) && M.toks(t + ' qxqxqx').length > 1 && !/^isus/.test(t), tijelo = n => rijeci(n.replace(/\([^)]*\)/g, ' '));
  const oblik = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= Math.min(4, Math.min(a.length, b.length) - 1); };   // ista riječ u drugom obliku (goru, gora)
  for (const c of K) {
    const uPitanju = new Set(rijeci((c.q || '') + ' ' + (c.k || '')).filter(prava)), I = c.A.map(e => [e, new Set(tijelo(e.n))]), gledano = new Set(), pocetne = new Set(c.A.map(e => tijelo(e.n).find(t => !/^\d+$/.test(t) && M.toks(t + ' qxqxqx').length > 1 && !/^isus/.test(t))));
    for (const t of uPitanju) {
      const p = M.pregled && M.judge(c, t).kind === 'none' ? M.pregled(c, t, IMENIK) : null; if (!p) continue;
      z.q++; if (p.stanje === 'pitaj' && I.some(([e, w]) => e === p.e && w.has(t))) loseQ.push(`${c.id}: riječ iz pitanja „${t}” otkriva ${p.e.n}`);
    }
    for (const [, w] of I) for (const t of w) {
      if (gledano.has(t) || uPitanju.has(t) || !prava(t)) continue; gledano.add(t);
      if (!M.pregled || M.judge(c, t).kind !== 'none') continue;
      const p = M.pregled(c, t, IMENIK), tko = I.filter(x => x[1].has(t)).map(x => x[0]); z.n++;
      if (pocetne.has(t) && ![...uPitanju].some(q => oblik(t, q))) { z.prvih++; if (p.stanje === 'pitaj' || p.stanje === 'dvosmisleno') z.prvihOk++; }
      if (p.stanje === 'pitaj') { z.pita++; if (!tko.includes(p.e)) lose.push(`${c.id}: „${t}” → ${p.e.n}, a riječ je u ${tko.map(e => e.n).join(' / ')}`); else if (tko.length > 1) lose.push(`${c.id}: „${t}” → ${p.e.n}, a riječ je u ${tko.length} odgovora`); }
      else if (p.stanje === 'dvosmisleno') z.vise++; else z.nema++;
    }
  }
  return { z, lose, loseQ };
}

/* ===== izvještaj ===== */
(async () => {
const t0 = process.hrtime.bigint();
const R = { motor: arg('--motor', 'motor.js'), imaPregled, tocna: tocnaImena(), prirodni: prirodni(PRIRODNI), dodatni: prirodni(DODATNI), tipfeleri: tipfeleriTest(), kljucne: kljucneTest(), bezNaslova: bezNaslovaTest(), lazni: lazniTest(), brojevi: brojeviTest(), svojstva: imaPregled ? svojstvaTest() : null, pocetak: pocetakTest(), nepotpun: nepotpunTest() };
R.okruzenja = await okruzenja(); R.brzina = brzina();
const ms = Number(process.hrtime.bigint() - t0) / 1e6;
const pct = (a, b, d = 1) => b ? (100 * a / b).toFixed(d).replace('.', ',') + ' %' : '-';
const T = R.tocna, P = R.prirodni, D = R.dodatni, Z = R.tipfeleri.z, L = R.lazni.z, B = R.brzina;
console.log(`Motor: ${R.motor}${imaPregled ? ' (s pregledom)' : ' (bez pregleda)'} · ${K.length} kategorija · ${T.n} odgovora · ${Math.round(ms / 1000)} s`);
console.log(`\n1. Točna imena: judge ${T.jOk}/${T.n} · pregled siguran ${T.pOk}, pita ${T.pPitaj}, promašaj ${T.promasaji.length}`);
T.promasaji.slice(0, 20).forEach(p => console.log(`   ${p.k}: „${p.u}” → ${p.p}`));
console.log(`\n2. Prirodni unosi: judge ${P.filter(x => x.jOk).length}/${P.length} · pregled ${P.filter(x => x.pOk).length}/${P.length} · dodatni: pregled ${D.filter(x => x.pOk).length}/${D.length}`);
P.concat(D).forEach(x => console.log(`   ${x.pOk ? 'DA ' : 'NE '} ${x.kid}: „${x.u}” očekivano ${x.ocek}${x.nacin ? ` (${x.nacin})` : ''} | judge ${x.judge} | pregled ${x.pregled}`));
console.log(`\n3. Tipfeleri (${Z.n}): judge isti ${pct(Z.jIsti, Z.n)}, drugi ${pct(Z.jDrugi, Z.n, 2)} · pregled isti ${pct(Z.pIsti, Z.n)} (od toga pita ${pct(Z.pPitajIsti, Z.n)}), drugi ${pct(Z.pDrugi, Z.n, 2)}, „ima više” ${pct(Z.pDvo, Z.n)}`);
for (const [v, b] of Object.entries(R.tipfeleri.po)) console.log(`   ${v.padEnd(18)} n=${String(b.n).padStart(5)}  judge isti ${pct(b.jIsti, b.n).padStart(7)} drugi ${pct(b.jDrugi, b.n).padStart(6)} · pregled isti ${pct(b.pIsti, b.n).padStart(7)} drugi ${pct(b.pDrugi, b.n).padStart(6)}`);
const Q = R.kljucne.z;
console.log(`\n3b. Tipfeleri na ključnoj riječi (${Q.n}): judge isti ${pct(Q.jIsti, Q.n)}, drugi ${pct(Q.jDrugi, Q.n, 2)} · pregled isti ${pct(Q.pIsti, Q.n)} (od toga pita ${pct(Q.pPitaj, Q.n)}), drugi ${pct(Q.pDrugi, Q.n, 2)}, „ima više” ${pct(Q.pDvo, Q.n)}`);
const BN = R.bezNaslova.z;
console.log(`\n3c. Sveci bez „sv.” i „bl.”: pravi ${BN.ok}/${BN.n}, krivi ${BN.krivi} · s tipfelerom (${BN.tn}): pravi ${pct(BN.tIsti, BN.tn)} (od toga pita ${pct(BN.tPita, BN.tn)}), krivi ${pct(BN.tKrivi, BN.tn, 2)}`); R.bezNaslova.primjeri.slice(0, 4).forEach(x => console.log('      ' + x));
console.log(`\n4. Lažni pogoci: tuđa imena ${L.n}: judge prihvaća ${L.jPrihvaceno} (${pct(L.jPrihvaceno, L.n, 2)}) · pregled siguran ${L.pTocno} (${pct(L.pTocno, L.n, 2)}), pita ${L.pPitaj} (${pct(L.pPitaj, L.n, 2)})`);
console.log(`   tuđa imena s tipfelerom ${L.tn}: judge prihvaća ${pct(L.tj, L.tn, 2)} · pregled siguran ${pct(L.tTocno, L.tn, 2)}, pita ${pct(L.tPitaj, L.tn, 2)}`);
console.log(`   poznati krivi ${L.krivih}: judge krivo ${pct(L.krivihJudge, L.krivih)} · pregled ostaje krivo/nema ${L.krivihOstaloKrivo} (${pct(L.krivihOstaloKrivo, L.krivih)})`);
R.lazni.primjeriK.forEach(x => console.log(`      ${x.k}: „${x.u}” → ${x.dobio}`));
const BR = R.brojevi, SV = R.svojstva, pr5 = L5 => L5.slice(0, 5).forEach(x => console.log('      ' + x));
console.log(`\n4b. Brojevi: isti broj drukčije napisan, ne prepozna ${BR.istiLose.length}/${BR.isti} · drugi broj uz isto ime, prima ili nudi ${BR.drugiLose.length}/${BR.drugi} · susjedna godina, prima ${BR.godinaLose.length}/${BR.godina}`); pr5(BR.istiLose); pr5(BR.drugiLose); pr5(BR.godinaLose);
if (SV) { console.log(`\n4c. Svojstva na ${SV.n} unosa (način pisanja, nasumični unosi, pregled i judge): ${SV.lose.length} povreda`); pr5(SV.lose); }
const PO = R.pocetak; console.log(`\n4d. Početak imena koji uzorci ne prepoznaju (Bože): ${PO.z.n} · pita ${PO.z.pita}, ima ih više ${PO.z.vise}, krivo ${PO.lose.length}`); pr5(PO.lose);
const NP = R.nepotpun; console.log(`\n4e. Nepotpun odgovor, jedna riječ iz imena koju judge ne prepoznaje: ${NP.z.n} · pita ${NP.z.pita}, ima ih više ${NP.z.vise}, ništa ${NP.z.nema}, krivo ${NP.lose.length} · njome ime počinje ${NP.z.prvih}, pita ili ima ih više ${NP.z.prvihOk} · riječi iz pitanja ${NP.z.q}, otkriva ${NP.loseQ.length}`); pr5(NP.lose); pr5(NP.loseQ);
console.log(`\n5. Okruženja: Node ${R.okruzenja.node ? 'da' : 'NE'} · preglednik ${R.okruzenja.preglednik ? 'da' : 'NE'} · modul (Deno) ${R.okruzenja.modul ? 'da' : 'NE'}`);
console.log(`\n6. Brzina: kategorija ${B.kategorija} (${B.odgovora} odgovora, ${B.uzoraka} uzoraka), unos od 80 znakova, najsporije: judge ${B.max('judge').toFixed(2)} ms, pregled ${B.max('pregled').toFixed(2)} ms`);

const CILJEVI = [
  ['točna imena: judge 100 %', T.jOk === T.n], ['točna imena: pregled 100 % bez pitanja', T.pOk === T.n],
  [`prirodni unosi ${P.length}/${P.length}`, P.every(x => x.pOk)], ['dodatni unosi motora v2', D.every(x => x.pOk)],
  ['tipfeler na krivom odgovoru ispod 1 % (pregled)', Z.pDrugi < Z.n * .01 && Q.pDrugi < Q.n * .01 && BN.tKrivi < BN.tn * .01], ['svetac bez naslova prepoznat u barem 99,5 %', BN.ok >= BN.n * .995], ['tipfeler na krivom odgovoru ispod 1 % (judge)', Z.jDrugi < Z.n * .01 && Q.jDrugi < Q.n * .01],
  ['isti broj drukčije napisan je isti odgovor', !BR.istiLose.length], ['drugi broj uz isto ime i susjedna godina nisu isti odgovor', !BR.drugiLose.length && !BR.godinaLose.length], ['pregled i judge se slažu, a način pisanja ne mijenja presudu', !!SV && !SV.lose.length],
  ['početak molitve ili rečenice traži potvrdu igrača', !PO.lose.length],
  ['za nepotpun odgovor pita samo kad je jedan, a riječi iz pitanja ništa ne otkrivaju', imaPregled && NP.z.prvihOk >= NP.z.prvih * .98 && !NP.lose.length && !NP.loseQ.length],
  ['judge i pregled ispod 2 ms', B.rez.every(x => x.ms < 2)], ['isti motor.js u Nodeu, pregledniku i kao modul', R.okruzenja.node && R.okruzenja.preglednik && R.okruzenja.modul],
];
if (arg('--stari')) {
  const S = require(path.resolve(arg('--stari'))), R5 = R.razlike = razlikeTest(S), po = {};
  R5.popis.forEach(x => { (po[x.vrsta] = po[x.vrsta] || []).push(x); });
  console.log(`\n7. Razlike judgea prema starom motoru: ${R5.popis.length} različitih unosa (uspoređeno ${R5.n})`);
  const VR = ['vlastito ime', 'rimski broj', 'stop-riječ', 'izjednačenje', 'krivi broj', 'NERAZVRSTANO'], redak = x => `${x.k}: „${x.u}” | ${x.staro} → ${x.novo}`;
  VR.forEach(v => console.log(`   ${v.padEnd(14)} ${(po[v] || []).length}`));
  VR.forEach(v => { if (po[v]) { console.log(`\n   ${v}:`); po[v].forEach(x => console.log(`     [${x.skupina}] ${redak(x)}`)); } });
  if (arg('--razlike')) fs.writeFileSync(arg('--razlike'), `# Razlike judgea prema starom motoru\n\n${VR.filter(v => po[v]).map(v => `## ${v} (${po[v].length})\n\n| Unos iz testa | Kategorija | Unos | Prije | Sada |\n|---|---|---|---|---|\n${po[v].map(x => `| ${x.skupina} | \`${x.k}\` | ${x.u} | ${x.staro} | ${x.novo} |`).join('\n')}`).join('\n\n')}\n`);
  console.log(`\n   Poznati krivi koji je postao točan: ${R5.krivPostaoTocan.length}`); R5.krivPostaoTocan.forEach(x => console.log(`     ${x.k}: „${x.u}” → ${x.novo}`));
  console.log(`   Tuđa imena koja judge prihvaća (${R5.tudja.n}): prije ${R5.tudja.st} (${pct(R5.tudja.st, R5.tudja.n, 3)}), sada ${R5.tudja.no} (${pct(R5.tudja.no, R5.tudja.n, 3)})`); R5.tudja.novi.forEach(x => console.log(`     ${x.k}: „${x.u}” → ${x.novo}`));
  console.log(`   dayCats, rng, seedOf, shuffle: ${R5.isti.dayCats && R5.isti.kod ? 'isto' : 'RAZLIKA'}`);
  CILJEVI.push(['svaka razlika judgea je razvrstana', !po.NERAZVRSTANO], ['nijedan poznati krivi nije postao točan', !R5.krivPostaoTocan.length],
    ['tuđa imena: postotak nije porastao', R5.tudja.no <= R5.tudja.st], ['dayCats, rng, seedOf i shuffle su isti', R5.isti.dayCats && R5.isti.kod]);
  if (process.argv.includes('--strogo')) CILJEVI.push(['judge je isti kao stari (--strogo)', !R5.popis.length]);
}
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(R, (k, v) => k === 'e' ? undefined : v, 1));
console.log('\nCiljevi:'); CILJEVI.forEach(([n, ok]) => console.log(`   ${ok ? 'DA ' : 'NE '} ${n}`));
if (CILJEVI.some(x => !x[1])) process.exitCode = 1;
})();
