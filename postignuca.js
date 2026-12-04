/* Hodočasnik: brojke za profil hodočasnika (kao na Duolingu): pregled, osobni rekordi, postignuća s razinama, tjedni graf i zemlje.
   Sve se računa iz dnevnih zapisa: vlastitih iz preglednika ili prijateljevih iz baze (funkcija profil_pogled).
   Zapis dana: { d: 'GGGG-MM-DD', km, sat (sat završetka, 0–23, ako je zapisan), res: [{ v (vozilo), x (bonus), tries ili n (krivi pokušaji), ist }] }.
   Postignuća i ormar broje iste stvari (munja = bonus ×1,3, iz prve, mlažnjak, istraživač), pa se brojke slažu. */
{
const GOAL = 1200;
const ut = k => Date.parse(k + 'T12:00:00Z');
const razmak = (a, b) => Math.round((ut(b) - ut(a)) / 864e5);
const dayBack = (k, i) => new Date(ut(k) - i * 864e5).toISOString().slice(0, 10);
const broj = n => Number(n || 0).toLocaleString('hr-HR');
const rodZa = (lik, t) => String(t).replace(/\[([^|\]]*)\|([^\]]*)\]/g, (m, a, b) => lik === 'z' ? b : a);

/* Zemlje i krajolici idu iz scene (scena.js, ZONES); more se ne broji kao zemlja. Zastava je pikselna (CSS klasa zast-…). */
const ZASTAVE = { 'Italija': 'it', 'Slovenija': 'si', 'Hrvatska': 'hr', 'Crna Gora': 'me', 'Albanija': 'al', 'Sjeverna Makedonija': 'mk', 'Grčka': 'gr', 'Turska': 'tr', 'Cipar': 'cy', 'Sveta Zemlja': 'sz' };
const ZONE_PRICUVA = [[-99, 'Italija'], [108, 'Slovenija'], [127, 'Hrvatska'], [275, 'Crna Gora'], [316, 'Albanija'], [366, 'Sjeverna Makedonija'], [420, 'Grčka'], [600, 'Turska'], [976, 'Sredozemno more'], [1040, 'Cipar'], [1066, 'Sredozemno more'], [1168, 'Sveta Zemlja']]
  .map(([a, n], i, L) => ({ a, b: i + 1 < L.length ? L[i + 1][0] : 9999, n, d: '' }));
const zone = () => (window.Scena && Scena.ZONES) || ZONE_PRICUVA;
const postaje = () => (window.Scena && Scena.ST) || [];
function zonaZa(km) { const Z = zone(); return Z.find(z => km >= z.a && km < z.b) || Z[0]; }
function zemlje(km) {
  const vidjene = [], sve = [];
  zone().forEach(z => { if (!ZASTAVE[z.n] || sve.includes(z.n)) return; sve.push(z.n); if (z.a <= Math.max(0, km)) vidjene.push(z.n); });
  return { vidjene: vidjene.map(n => ({ n, k: ZASTAVE[n] })), ukupno: sve.length };
}
function postajaZa(km) { let p = null; postaje().forEach(s => { if (s.km <= km) p = s; }); return p; }

/* Blagdani na kojima odigran put broji za postignuće Svetkovine. */
const SVETKOVINE = new Set(['2026-12-06', '2026-12-08', '2026-12-13', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2027-01-01', '2027-01-06',
  '2027-02-02', '2027-02-10', '2027-03-19', '2027-03-21', '2027-03-25', '2027-03-26', '2027-03-28', '2027-03-29']);
/* Adventski vijenac 2026.: svijeća se pali kad u adventskom tjednu završiš barem 4 dnevna puta. */
const ADVENT = [['2026-11-29', '2026-12-05'], ['2026-12-06', '2026-12-12'], ['2026-12-13', '2026-12-19'], ['2026-12-20', '2026-12-24']];

/* Sve brojke iz popisa dana (poredanih po datumu). */
function zbroj(dani, danas, dodatno) {
  const L = (dani || []).filter(x => x && x.d).slice().sort((a, b) => a.d.localeCompare(b.d));
  const s = { dani: L.length, prvi: L.length ? L[0].d : null, ukupno: 0, najdalje: { km: 0, d: null }, jetDan: { n: 0, d: null }, najdulji: { n: 0, d: null }, niz: 0,
    munja: 0, izprve: 0, drugi: 0, ist: 0, mlaz: 0, rani: 0, bdjenje: 0, svet: 0, advent: 0, uzajamnih: (dodatno && dodatno.uzajamnih) || 0 };
  let run = 0, prev = null;
  for (const x of L) {
    const km = x.km || 0;
    s.ukupno += km;
    if (km > s.najdalje.km) s.najdalje = { km, d: x.d };
    run = prev && razmak(prev, x.d) === 1 ? run + 1 : 1; prev = x.d;
    if (run >= s.najdulji.n) s.najdulji = { n: run, d: x.d };
    let jet = 0;
    (x.res || []).forEach(r => {
      if (!r || !r.v) return;
      const krivih = Array.isArray(r.tries) ? r.tries.length : (r.n || 0);
      if (krivih) s.drugi++; else s.izprve++;
      if (r.v === 'jet') { jet++; s.mlaz++; }
      if (r.x > 1.2) s.munja++;
      if (r.ist) s.ist++;
    });
    if (jet > s.jetDan.n) s.jetDan = { n: jet, d: x.d };
    if (typeof x.sat === 'number') { if (x.sat < 8) s.rani++; if (x.sat >= 22) s.bdjenje++; }
    if (SVETKOVINE.has(x.d)) s.svet++;
  }
  s.niz = prev && danas && razmak(prev, danas) <= 1 ? run : 0;
  s.advent = ADVENT.filter(([od, doo]) => L.filter(x => x.d >= od && x.d <= doo).length >= 4).length;
  s.hodocasca = Math.floor(s.ukupno / GOAL);
  s.doSljedeceg = GOAL - (s.ukupno % GOAL);
  return s;
}

/* Zadnjih 7 dana za graf (od najstarijeg prema danas); km je null kad tog dana nije bilo puta. */
function tjedan(dani, danas) {
  const m = {}; (dani || []).forEach(x => { if (x && x.d) m[x.d] = x.km || 0; });
  return [6, 5, 4, 3, 2, 1, 0].map(i => { const d = dayBack(danas, i); return { d, km: d in m ? m[d] : null }; });
}

/* Titula tjedna: po najduljem danu u zadnjih 7 dana. Za ženski lik ženski oblik. */
const TITULE = [[950, '[Navjestitelj|Navjestiteljica]'], [700, '[Apostol|Apostolica]'], [500, '[Pustinjak|Pustinjakinja]'], [300, '[Hodočasnik|Hodočasnica]'], [0, '[Putnik|Putnica]']];
function titula(t, lik) { const max = Math.max(0, ...t.map(x => x.km || 0)); const r = TITULE.find(([p]) => max >= p); return rodZa(lik, r[1]); }

/* Postignuća: razina je broj dosegnutih pragova. ik = put ikone (24×24, crta). */
const NAGRADE = [
  { id: 'munja', ime: 'Munja', opis: 'Odgovor s bonusom za brzinu ×1,3', pragovi: [3, 10, 25, 50, 100], boja: '#f2b134', ik: 'M13 2L4 14h7l-1 8 9-12h-7z', v: s => s.munja },
  { id: 'izprve', ime: 'Iz prve', opis: 'Točno bez krivog pokušaja', pragovi: [5, 25, 50, 100, 250], boja: '#9fd0ee', ik: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0', v: s => s.izprve },
  { id: 'rani', ime: '[Rani hodočasnik|Rana hodočasnica]', opis: 'Put završen prije 8 sati', pragovi: [1, 3, 7, 14, 30], boja: '#5fd6bb', ik: 'M7 16a5 5 0 0 1 10 0M12 5v3M5 9.5l2 1.5M19 9.5l-2 1.5M3 19h18', v: s => s.rani },
  { id: 'bdjenje', ime: 'Bdjenje', opis: 'Put završen nakon 22 sata', pragovi: [1, 3, 7, 14, 30], boja: '#b39ce0', ik: 'M15 4a8 8 0 1 0 5 12a6.5 6.5 0 0 1-5-12z', v: s => s.bdjenje },
  { id: 'drugi', ime: 'Drugi pokušaj', opis: 'Točno nakon krivog pokušaja', pragovi: [1, 5, 10, 25, 50], boja: '#f08a5d', ik: 'M5 12a7 7 0 1 0 2.5-5.4M5 4v4h4', v: s => s.drugi },
  { id: 'ist', ime: '[Istraživač|Istraživačica]', opis: 'Novi točan odgovor koji igra nije znala', pragovi: [1, 3, 5, 10], boja: '#e8a3c7', ik: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M15.5 8.5l-2 5-5 2 2-5z', v: s => s.ist },
  { id: 'mlaz', ime: 'Mlažnjak', opis: 'Najrjeđi odgovori', pragovi: [1, 5, 10, 25, 50], boja: '#8fb4ee', ik: 'M3 11l18-7-7 18-3-8z', v: s => s.mlaz },
  { id: 'postaje', ime: 'Postaje', opis: 'Najdalje u jednom danu', postaje: ['Split', 'Kotor', 'Carigrad', 'Efez', 'Jeruzalem'], boja: '#e8784e', ik: 'M6 21V4M6 4h12l-3 4 3 4H6', v: s => s.najdalje.km },
  { id: 'hodocasca', ime: 'Hodočašća', opis: 'Svakih 1200 km ukupno', pragovi: [1, 3, 5, 10, 25], boja: '#d1ad78', ik: 'M11 3h2v5h5v2h-5v11h-2V10H6V8h5z', v: s => s.hodocasca },
  { id: 'advent', ime: 'Adventski vijenac', opis: 'Barem 4 puta u adventskom tjednu', pragovi: [1, 2, 3, 4], boja: '#8fc46a', ik: 'M10 10h4v10h-4zM12 3.5c1.6 2 1.6 3.6 0 4.6-1.6-1-1.6-2.6 0-4.6zM6 20h12', v: s => s.advent, jed: ['svijeća', 'svijeće', 'svijeća'] },
  { id: 'prijatelji', ime: 'Prijatelji', opis: 'Prijatelji koji te i sami prate', pragovi: [1, 3, 5, 10], boja: '#f29b9b', ik: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20c0-3 3-5 6-5s6 2 6 5M15 15c3 0 7 1.5 7 5', v: s => s.uzajamnih },
  { id: 'svet', ime: 'Svetkovine', opis: 'Put odigran na blagdan', pragovi: [1, 3, 5, 10], boja: '#f7d774', ik: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z', v: s => s.svet, sljedeci: true }
];
function nagrade(s, lik) {
  const st = postaje();
  return NAGRADE.map(n => {
    const val = n.v(s) || 0;
    let pragovi = n.pragovi, imena = null;
    if (n.postaje) { imena = n.postaje.map(ime => st.find(p => p.n === ime)).filter(Boolean); pragovi = imena.map(p => p.km); }
    const razina = pragovi.filter(p => val >= p).length, max = pragovi.length, sljedeci = pragovi[razina];
    let napredak;
    if (n.postaje) {
      const do_ = postajaZa(val);
      napredak = razina >= max ? `Jeruzalem u jednom danu` : `${do_ && val > 0 ? `do: ${do_.n} · ` : ''}sljedeće: ${imena[razina].n}`;
    } else if (razina >= max) napredak = 'najviša razina';
    else napredak = `${broj(val)} / ${broj(sljedeci)}`;
    if (n.id === 'svet' && val === 0) { const d = [...SVETKOVINE].find(x => x >= new Date().toISOString().slice(0, 10)); if (d) napredak = `sljedeća: ${Number(d.slice(8))}. ${Number(d.slice(5, 7))}.`; }
    return { id: n.id, ime: rodZa(lik, n.ime), opis: n.opis, boja: n.boja, ik: n.ik, razina, max, val,
      pct: razina >= max ? 100 : Math.max(0, Math.min(100, Math.round(val / sljedeci * 100))), napredak, otkljucano: razina > 0 };
  });
}

window.Postignuca = { zbroj, tjedan, titula, nagrade, zemlje, zonaZa, postajaZa, broj, GOAL, NAGRADE, SVETKOVINE, ADVENT };
}
