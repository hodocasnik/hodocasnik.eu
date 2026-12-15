/* Hodočasnik: Ormar (prosinac 2026., PixelLab). Hodočasnik i hodočasnica su Ghibli likovi iz PixelLaba, složeni od slojeva
   (likovi/ghibli/ormar_ghibli.json i atlasi m.png i z.png). Predmeti se osvajaju igrom, a sve se računa iz završenih dnevnih
   putova (hodocasnik2:GGGG-MM-DD, Veza.uskladi). Ništa se ne prodaje.
   Tri kartice: Likovi (gotovi kompleti), Odjeća (lice i kosa, gornje, donje, obuća, dodaci) i Vozila (auto, motor, helikopter,
   avion). Boje se biraju kružićima. Svaka kartica ima jedan put osvajanja i pokazuje samo sljedeću nagradu:
   likovi dolaze s danima na putu, auti s točnim odgovorima iz prve, motori s munjevitim odgovorima, helikopteri s danima
   zaredom, avioni s mlažnjacima. Koža, oči, kosa i svakodnevna odjeća su uvijek slobodni; posebna odjeća dolazi sa svojim likom.
   Scena (scena.js) zasad i dalje crta starog chibija i stara vozila: obuceno() joj daje stari komplet istog imena (chibi)
   i vozila, a novi izgled je u gh (Ghibli predmeti i boje) i boje (boja svakog vozila), za spajanje s novim vozilima. */
{
const TEST = false;
const SCN = window.Scena;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const KEY = 'hodocasnik2:ormar';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIKOVI_P = (SCN && SCN.likovi && SCN.likovi()) || (window.Slagac ? window.Slagac.ucitaj('likovi/', '5') : Promise.reject(new Error('nema slagac.js')));

const LIKOVI = { m: 'Hodočasnik', z: 'Hodočasnica' };
/* Šale i poruke igraču: [muški|ženski] oblik, a starije šale iz baze mijenjaju se po popisu ispod. */
const ZENSKI = [['Ti si izgubio', 'Ti si izgubila'], ['ti si brzo odgovorio', 'ti si brzo odgovorila'], ['Brži od Petra', 'Brža od Petra']];
const KARTICE = [{ id: 'skin', n: 'Likovi' }, { id: 'dio', n: 'Odjeća' }, { id: 'voz', n: 'Vozila' }];
const VRSTE = [{ id: 'auto', n: 'Auto' }, { id: 'moto', n: 'Motor' }, { id: 'heli', n: 'Helikopter' }, { id: 'avion', n: 'Avion' }];
const POCETNO = { auto: 'kupe', moto: 'sportski', heli: 'civilni', avion: 'mlaznjak', avionBoja: 'crvena' };
const POCETNI_SKIN = { m: 'm01_mladi_hodocasnik', z: 'z01_mlada_hodocasnica' };

/* Predmet bez puta je početni i uvijek otključan. p = prag na tom putu. put 'kod' = otključava se kodom (provjera na poslužitelju). */
const PREDMETI = [
  { m: 'skin', v: 'm01_mladi_hodocasnik', n: 'Mladi hodočasnik' },
  { m: 'skin', v: 'z01_mlada_hodocasnica', n: 'Mlada hodočasnica' },
  { m: 'skin', v: 'm02_planinar', n: 'Planinar', put: 'dani', p: 1 },
  { m: 'skin', v: 'z02_planinarka', n: 'Planinarka', put: 'dani', p: 1 },
  { m: 'skin', v: 'm07_student', n: 'Student', put: 'dani', p: 3 },
  { m: 'skin', v: 'z06_studentica', n: 'Studentica', put: 'dani', p: 3 },
  { m: 'skin', v: 'm06_djed', n: 'Djed', put: 'dani', p: 5 },
  { m: 'skin', v: 'z05_baka', n: 'Baka', put: 'dani', p: 5 },
  { m: 'skin', v: 'm09_pastir', n: 'Pastir', put: 'dani', p: 7, navod: 'usp. Lk 2,8' },
  { m: 'skin', v: 'z08_pastirica', n: 'Pastirica', put: 'dani', p: 7, navod: 'usp. Lk 2,8' },
  { m: 'skin', v: 'm03_jakovski_hodocasnik', n: 'Jakovski hodočasnik', put: 'dani', p: 10, navod: 'put sv. Jakova' },
  { m: 'skin', v: 'z03_jakovska_hodocasnica', n: 'Jakovska hodočasnica', put: 'dani', p: 10, navod: 'put sv. Jakova' },
  { m: 'skin', v: 'm04_franjevac', n: 'Franjevac', put: 'dani', p: 14 },
  { m: 'skin', v: 'z04_casna_sestra', n: 'Časna sestra', put: 'dani', p: 14 },
  { m: 'skin', v: 'm08_srednjovjekovni_hodocasnik', n: 'Srednjovjekovni hodočasnik', put: 'dani', p: 21 },
  { m: 'skin', v: 'z07_srednjovjekovna_hodocasnica', n: 'Srednjovjekovna hodočasnica', put: 'dani', p: 21 },
  { m: 'skin', v: 'm10_narodna_nosnja', n: 'Hodočasnik u nošnji', put: 'dani', p: 30 },
  { m: 'skin', v: 'z09_narodna_nosnja', n: 'Hodočasnica u nošnji', put: 'dani', p: 30 },
  // posebni likovi: ne dolaze s danima, nego s vještinom
  { m: 'skin', v: 'm05_svecenik', n: 'Svećenik', put: 'izprve', p: 50, poseban: 1 },
  { m: 'skin', v: 'z10_izvidjacica', n: 'Izviđačica', put: 'munja', p: 10, poseban: 1 },
  { m: 'skin', v: 'z11_kod1', n: 'Posebna hodočasnica', put: 'kod', p: 1, poseban: 1, skriven: 1 },
  // tajni kompleti iz #61 (13. 12.): predmeti su samo u njima, a kod je samo na poslužitelju (igra.ormar_kodovi)
  { m: 'skin', v: 'z12_kod2', n: 'Posebna hodočasnica II', put: 'kod', p: 1, poseban: 1, skriven: 1 },
  { m: 'skin', v: 'z13_kod3', n: 'Posebna hodočasnica III', put: 'kod', p: 1, poseban: 1, skriven: 1 },
  // auti iz PixelLaba (PR #60) umjesto starih crtanih: točni odgovori iz prve (oko 5 na dan), od lakših prema težima; bijeli kupe je početni
  { m: 'auto', v: 'kupe', n: 'Bijeli kupe' },
  { m: 'auto', v: 'mali_krov', n: 'Mali zeleni auto', put: 'izprve', p: 5, stalna: 1 },
  { m: 'auto', v: 'retro', n: 'Crveni retro hatchback', put: 'izprve', p: 10, stalna: 1 },
  { m: 'auto', v: 'kombi', n: 'Obiteljski kombi', put: 'izprve', p: 15, stalna: 1 },
  { m: 'auto', v: 'srebrni_kupe', n: 'Srebrni kupe', put: 'izprve', p: 25, stalna: 1 },
  { m: 'auto', v: 'suv_kupe', n: 'Sivi SUV kupe', put: 'izprve', p: 35, stalna: 1 },
  { m: 'auto', v: 'suv', n: 'Tamnosivi SUV', put: 'izprve', p: 50, stalna: 1 },
  { m: 'auto', v: 'pickup', n: 'Narančasti pick-up', put: 'izprve', p: 65, stalna: 1 },
  { m: 'auto', v: 'policija', n: 'Policijski auto', put: 'izprve', p: 80, stalna: 1 },
  { m: 'auto', v: 'terenac', n: 'Crni terenac', put: 'izprve', p: 100, stalna: 1 },
  { m: 'auto', v: 'zeleni_trkaci', n: 'Zeleni trkaći kupe', put: 'izprve', p: 120, stalna: 1 },
  { m: 'auto', v: 'hitna', n: 'Hitna pomoć', put: 'izprve', p: 150, stalna: 1 },
  { m: 'auto', v: 'bijeli_sportski', n: 'Bijeli sportski kupe', put: 'izprve', p: 180, stalna: 1 },
  { m: 'auto', v: 'narancasti_super', n: 'Narančasti superauto', put: 'izprve', p: 220, stalna: 1 },
  { m: 'auto', v: 'plavi_super', n: 'Plavi superauto', put: 'izprve', p: 260, stalna: 1 },
  // skriveni auti: ne vide se dok igrač ne upiše kod (kodovi su samo na poslužitelju, igra.ormar_kodovi)
  { m: 'auto', v: 'crni_hatch', n: 'Crni sportski hatchback', put: 'kod', p: 1, skriven: 1, stalna: 1 },
  { m: 'auto', v: 'rozi_mali', n: 'Rozi mali auto', put: 'kod', p: 1, skriven: 1, stalna: 1 },
  { m: 'auto', v: 'crni_karavan', n: 'Crni karavan', put: 'kod', p: 1, skriven: 1, stalna: 1 },
  { m: 'auto', v: 'crni_mali', n: 'Crni mali auto', put: 'kod', p: 1, skriven: 1, stalna: 1 },
  { m: 'auto', v: 'bijeli_gradski', n: 'Bijeli gradski auto', put: 'kod', p: 1, skriven: 1, stalna: 1 },
  { m: 'auto', v: 'crveni_hatch', n: 'Crveni hatchback', put: 'kod', p: 1, skriven: 1, stalna: 1 },
  // motori: munjeviti odgovori (bonus ×1,3, oko 1 na dan); plavi sportski je početni
  { m: 'moto', v: 'sportski', n: 'Sportski' },
  { m: 'moto', v: 'kros', n: 'Krosaš', put: 'munja', p: 1 },
  { m: 'moto', v: 'klasik', n: 'Klasik', put: 'munja', p: 3 },
  { m: 'moto', v: 'cruiser', n: 'Cruiser', put: 'munja', p: 6 },
  { m: 'moto', v: 'enduro', n: 'Enduro', put: 'munja', p: 10 },
  { m: 'moto', v: 'trkaci', n: 'Trkaći', put: 'munja', p: 15 },
  { m: 'moto', v: 'elektro', n: 'Električni', put: 'munja', p: 25 },
  // helikopteri: dani zaredom; crveni civilni je početni. Maslinasti i pješčani sada su samo boje.
  // noćni, transportni i dvorotorni su tamni vojni helikopteri iz PixelLaba: boja se ne mijenja (stalna), kao zlatni
  { m: 'heli', v: 'civilni', n: 'Civilni' },
  { m: 'heli', v: 'zeleni', n: 'Izviđač', put: 'niz', p: 2 },
  { m: 'heli', v: 'nocni', n: 'Noćni', put: 'niz', p: 3, stalna: 1 },
  { m: 'heli', v: 'tamni', n: 'Transportni', put: 'niz', p: 5, stalna: 1 },
  { m: 'heli', v: 'sivi', n: 'Jurišni', put: 'niz', p: 7 },
  { m: 'heli', v: 'dvorotorni', n: 'Dvorotorni', put: 'niz', p: 14, stalna: 1 },
  // nagrada Istraživač: točan odgovor koji igra nije znala, a agent ga je provjerio i dodao
  { m: 'heli', v: 'zlatni', n: 'Zlatni', put: 'istrazivac', p: 1, stalna: 1 },
  // avioni: mlažnjaci (najrjeđi odgovori, oko 0,6 na dan); mlažnjak za dvoje je početni
  { m: 'avion', v: 'mlaznjak', n: 'Mlažnjak za dvoje' },
  { m: 'avion', v: 'dvokrilac', n: 'Dvokrilac', put: 'jet', p: 1 },
  { m: 'avion', v: 'akrobat', n: 'Akrobatski', put: 'jet', p: 3 },
  { m: 'avion', v: 'hidroavion', n: 'Hidroavion', put: 'jet', p: 5 },
  { m: 'avion', v: 'putnicki', n: 'Putnički', put: 'jet', p: 8 },
  { m: 'avion', v: 'retro', n: 'Retro mlažnjak', put: 'jet', p: 12 },
  { m: 'avion', v: 'mlazni', n: 'Mlazni lovac', put: 'jet', p: 16 },
  { m: 'avion', v: 'stealth', n: 'Stealth lovac', put: 'jet', p: 20 },
  { m: 'avion', v: 'krilo', n: 'Leteće krilo', put: 'jet', p: 25 }
].map(x => ({ ...x, id: x.m + ':' + x.v }));
const byId = Object.fromEntries(PREDMETI.map(x => [x.id, x]));
const SKINOVI = PREDMETI.filter(x => x.m === 'skin');
const jeVozilo = m => m === 'auto' || m === 'moto' || m === 'heli' || m === 'avion';

/* Boje. Kružić s c: null je izvorna boja (bez prebojavanja). */
const KOZA = [['najsvjetlija', '#fdeee1'], ['svjetlija', '#fbe5cf'], ['vrlo svijetla', '#f8dcc0'], ['svijetla', null, '#f6c8a0'], ['svijetlo smeđa', '#e2aa7c'], ['preplanula', '#cf9466'], ['smeđa', '#a86b45'], ['tamna', '#6e4329']];
const KOSA_B = [['izvorna', null], ['crna', '#2b2127'], ['tamnosmeđa', '#45291a'], ['smeđa', '#6b4226'], ['riđa', '#a5492a'], ['zlatna', '#d8b25a'], ['platinasta', '#ecdcb0'], ['sijeda', '#b9b9bd']];
const ODJ_B = [['izvorna', null], ['crvena', '#c43b33'], ['tamnocrvena', '#7d2a2f'], ['narančasta', '#e07a2e'], ['žuta', '#e7b63a'], ['maslinasta', '#6e7a3a'], ['zelena', '#3f8a4a'], ['tirkizna', '#2f8f8a'], ['plava', '#3f6fb5'],
  ['tamnoplava', '#2b3f6b'], ['ljubičasta', '#6b4c9a'], ['ružičasta', '#e59ab0'], ['smeđa', '#7a4e2d'], ['bež', '#c9b08a'], ['bijela', '#eeeae0'], ['siva', '#8a8a90'], ['crna', '#2a2a30']];
/* boje vozila: ključevi aviona su isti kao u scena.js (AV_BOJE), bijela je ondje 'polarna' */
const VOZ_B = [['izvorna', null], ['crvena', '#d93a30'], ['zuta', '#f5c33b'], ['plava', '#2f62b8'], ['zelena', '#4e9a3b'], ['bijela', '#e8eef4'], ['grafit', '#4a4f5a']];
const POSEBNE_B = [
  { k: 'ljubicasta', n: 'Ljubičasta', c: '#7a4fa0', o: 'Došašće i korizma', put: 'kod' },
  { k: 'ruzicasta', n: 'Ružičasta', c: '#e9a2b8', o: 'Gaudete i Laetare nedjelja', put: 'kod' },
  { k: 'bozicna', n: 'Božićna', c: '#f4efe0', o: 'Božić i Uskrs', put: 'kod' },
  { k: 'zlatna', n: 'Zlatna', c: '#d9a440', o: 'Stigni u Jeruzalem u jednom danu', put: 'veliki', p: 1200 }
];
const IME_B = { izvorna: 'izvorna', crvena: 'crvena', zuta: 'žuta', plava: 'plava', zelena: 'zelena', bijela: 'bijela', grafit: 'grafit', ljubicasta: 'ljubičasta', ruzicasta: 'ružičasta', bozicna: 'božićna', zlatna: 'zlatna' };
const AV_KLJUC = { izvorna: 'crvena', crvena: 'crvena', zuta: 'zuta', plava: 'plava', zelena: 'zelena', bijela: 'polarna', grafit: 'grafit' };

const jd = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11) ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many;
const PUTOVI = [
  { id: 'dani', n: 'Dani na putu', u: p => `${p} ${jd(p, 'dan', 'dana', 'dana')} na putu`, k: p => `${p} ${jd(p, 'dan', 'dana', 'dana')}` },
  { id: 'niz', n: 'Niz dana', u: p => `${p} ${jd(p, 'dan', 'dana', 'dana')} zaredom`, k: p => `${p} zaredom` },
  { id: 'izprve', n: 'Iz prve', u: p => `${p} ${jd(p, 'točan odgovor', 'točna odgovora', 'točnih odgovora')} iz prvog pokušaja`, k: p => `${p} iz prve` },
  { id: 'jet', n: 'Mlažnjak', u: p => p === 1 ? 'prvi mlažnjak, najrjeđi odgovor' : `${p} ${jd(p, 'mlažnjak', 'mlažnjaka', 'mlažnjaka')}`, k: p => `${p} ${jd(p, 'mlažnjak', 'mlažnjaka', 'mlažnjaka')}` },
  { id: 'munja', n: 'Munjevito', u: p => `${p} ${jd(p, 'odgovor', 'odgovora', 'odgovora')} s bonusom ×1,3`, k: p => `${p} ${jd(p, 'munja', 'munje', 'munja')}` },
  { id: 'veliki', n: 'Veliki dani', u: p => p >= 1200 ? 'stići u Jeruzalem u jednom danu' : `${p} km u jednom danu`, k: p => `${p} km` },
  { id: 'istrazivac', n: 'Istraživač', u: p => p === 1 ? 'pronađi točan odgovor koji igra još nije znala' : `${p} ${jd(p, 'pronađen odgovor', 'pronađena odgovora', 'pronađenih odgovora')} koje igra nije znala`, k: () => 'istraživač' },
  { id: 'kod', n: 'Kod', u: () => 'upiši kod u ormaru', k: () => 'kod' }
];
const PUT = Object.fromEntries(PUTOVI.map(x => [x.id, x]));
/* jedan put po kartici: tekst za karticu i za vrstu vozila */
const PUT_ZA = { skin: 'dani', auto: 'izprve', moto: 'munja', heli: 'niz', avion: 'jet' };
const OPIS_PUTA = { skin: 'Likove osvajaš danima na putu. Dan se broji kad završiš dnevni put.', auto: 'Aute osvajaš točnim odgovorima iz prve.', moto: 'Motore osvajaš munjevitim odgovorima.', heli: 'Helikoptere osvajaš danima zaredom.', avion: 'Avione osvajaš mlažnjacima, odgovorima koje zna malo tko.' };

/* ===== BROJAČ: samo završeni dnevni putovi, bez vježbe i pregleda ===== */
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ut = k => Date.parse(k + 'T12:00:00Z');
function brojac() {
  const st = { dani: 0, niz: 0, nizSad: 0, izprve: 0, jet: 0, munja: 0, veliki: 0, istrazivac: 0 }, days = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), m = /^hodocasnik2:(\d{4}-\d{2}-\d{2})$/.exec(k || '');
      if (!m) continue;
      const v = store.get(k);
      if (v && v.phase === 'end' && Array.isArray(v.res)) days.push({ d: m[1], v });
    }
  } catch (e) { return st; }
  days.sort((a, b) => a.d.localeCompare(b.d));
  let run = 0, prev = null;
  for (const { d, v } of days) {
    st.dani++;
    run = prev && Math.round((ut(d) - ut(prev)) / 864e5) === 1 ? run + 1 : 1;
    st.niz = Math.max(st.niz, run); prev = d;
    st.veliki = Math.max(st.veliki, v.km || 0);
    v.res.forEach(r => {
      if (!r || !r.v) return;
      if (!r.tries || !r.tries.length) st.izprve++;
      if (r.v === 'jet') st.jet++;
      if (r.x > 1.2) st.munja++;
      if (r.ist) st.istrazivac++;
    });
  }
  const today = dayKey(new Date()), gap = prev ? Math.round((ut(today) - ut(prev)) / 864e5) : 99;
  st.nizSad = gap <= 1 ? run : 0;
  return st;
}
/* otkljucan = stvarno osvojeno igrom (ili kodom); dostupan = smije se odabrati */
const otkljucan = (x, st) => !x.put || (x.put === 'kod' ? (O.kodovi || []).includes(x.k || x.id) : (st[x.put] || 0) >= x.p);
const dostupan = (x, st) => TEST || otkljucan(x, st);
const vidljiv = x => !x.skriven || otkljucan(x, ST);

/* ===== GHIBLI LIKOVI: slojevi iz PixelLaba ===== */
let GH = null;   // ormar_ghibli.json s učitanim atlasima
const ucitajSliku = src => new Promise((ok, ne) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ne; i.src = src; });
const GH_V = 2;   // povećati kad se promijene atlasi ili popis predmeta (alati/likovi/ghibli/ormar_dodaj.py)
const GH_P = fetch('likovi/ghibli/ormar_ghibli.json?v=' + GH_V).then(r => r.json()).then(async d => {
  for (const sp of Object.keys(d.spol)) {
    const S = d.spol[sp];
    S.img = await ucitajSliku(S.atlas + '?v=' + GH_V);
    S.P = Object.fromEntries(S.predmeti.map(p => [p.id, p]));
  }
  d.K = Object.fromEntries(d.kompleti.map(k => [k.id, k]));
  GH = d; return d;
});
GH_P.catch(() => {});
/* sličice predmeta za ormar: cijeli predmet nacrtan sam za sebe (alati/likovi/ghibli/ikone_pakiraj.py); bez njih ostaje sloj s lika */
let IK = null;
const IK_V = 3;   // povećati kad se ponovno složi likovi/ghibli/ikone.json
const IK_P = fetch('likovi/ghibli/ikone.json?v=' + IK_V).then(r => r.json()).then(async d => {
  for (const S of Object.values(d.spol)) S.img = await ucitajSliku(S.atlas + '?v=' + d.v);
  IK = d.spol; return IK;
}).catch(() => null);
const ghKomplet = id => GH && GH.K[id];
const spOd = k => k === 'z' ? 'z' : 'm';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/* boja preko sjena: tamni obrub ostaje, svjetlina sloja vodi novu boju */
function oboji(g, w, h, hex) {
  const id = g.getImageData(0, 0, w, h), d = id.data, t = rgb(hex); let s = 0, n = 0;
  for (let p = 0; p < d.length; p += 4) { if (!d[p + 3]) continue; const Y = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255; if (Y > 0.13) { s += Y; n++; } }
  if (!n) return; const m = s / n;
  for (let p = 0; p < d.length; p += 4) {
    if (!d[p + 3]) continue; const Y = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255; if (Y <= 0.13) continue;
    const k = Y / m;
    for (let c = 0; c < 3; c++) d[p + c] = Math.max(0, Math.min(255, k <= 1 ? t[c] * k : t[c] + (255 - t[c]) * Math.min(1, (k - 1) * 0.9)));
  }
  g.putImageData(id, 0, 0);
}
/* koža: mijenjaju se samo topli tonovi kože, ne rublje, oči ni obrub */
const KOZA_REF = {};
function kozaMaska(d) {
  const m = new Uint8Array(d.length / 4);
  for (let p = 0, i = 0; p < d.length; p += 4, i++) {
    if (!d[p + 3]) continue; const r = d[p], g = d[p + 1], b = d[p + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510, s = mx ? (mx - mn) / mx : 0;
    const hue = (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180 / Math.PI + 360) % 360;
    if (s > 0.12 && l > 0.38 && (hue < 45 || hue > 350)) m[i] = 1;
  }
  return m;
}
function obojiKozu(g, w, h, hex, sp) {
  const id = g.getImageData(0, 0, w, h), d = id.data, m = kozaMaska(d), t = rgb(hex);
  if (!KOZA_REF[sp]) { const L = [[], [], []]; for (let i = 0; i < m.length; i++) if (m[i]) for (let c = 0; c < 3; c++) L[c].push(d[i * 4 + c]); KOZA_REF[sp] = L.map(a => a.sort((x, y) => x - y)[a.length >> 1] || 200); }
  const ref = KOZA_REF[sp];
  for (let i = 0; i < m.length; i++) if (m[i]) for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.max(0, Math.min(255, d[i * 4 + c] * t[c] / ref[c]));
  g.putImageData(id, 0, 0);
}
const RADNO = document.createElement('canvas'); RADNO.width = RADNO.height = 256;
/* jedan sloj (osnova ili predmet) na platno 256×256, po želji prebojan */
function sloj(g, S, r, boja, koza, sp) {
  const [x, y, w, h, ox, oy] = r, rg = RADNO.getContext('2d', { willReadFrequently: true });
  rg.clearRect(0, 0, w, h); rg.drawImage(S.img, x, y, w, h, 0, 0, w, h);
  if (koza) obojiKozu(rg, w, h, koza, sp); else if (boja) oboji(rg, w, h, boja);
  g.drawImage(RADNO, 0, 0, w, h, ox, oy, w, h);
}
const SLIKE = new Map();
/* složen lik: { i: [id predmeta], b: { id: '#boja' }, koza: '#boja' | null } → platno izrezano na okvir (100×184) */
function ghSlika(sp, gh) {
  const k = sp + JSON.stringify(gh);
  if (SLIKE.has(k)) return SLIKE.get(k);
  if (SLIKE.size > 120) SLIKE.clear();
  const S = GH.spol[sp], c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  sloj(g, S, S.osnova, null, gh.koza, sp);
  const its = (gh.i || []).map(id => S.P[id]).filter(Boolean);
  const skriva = its.some(p => p.skriva);
  its.sort((a, b) => GH.red.indexOf(a.m) - GH.red.indexOf(b.m));
  for (const p of its) { if (skriva && p.m === 'kosa') continue; sloj(g, S, p.r, (gh.b || {})[p.id], null, sp); }
  const [ox, oy, w, h] = GH.okvir, o = document.createElement('canvas'); o.width = w; o.height = h;
  o.getContext('2d').drawImage(c, ox, oy, w, h, 0, 0, w, h);
  SLIKE.set(k, o); return o;
}
/* kopija spremljene slike u novi <canvas> za DOM */
function platnoOd(src, cls = '') {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0);
  c.className = 'olik' + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true'); return c;
}
/* glava za kružić lika i pločice kose */
function glava(src, cls = '', y0 = 0, hh = 105) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = hh;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, y0, src.width, hh, 0, 0, src.width, hh);
  c.className = 'olik' + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true'); return c;
}
/* sam predmet, izrezan na svoj okvir */
function predmetSlika(sp, id, boja) {
  const ik = IK && IK[sp] && IK[sp].i[id];
  if (ik) {
    const [x, y, w, h] = ik, o = document.createElement('canvas'); o.width = w; o.height = h;
    const g = o.getContext('2d', { willReadFrequently: !!boja }); g.imageSmoothingEnabled = false;
    g.drawImage(IK[sp].img, x, y, w, h, 0, 0, w, h);
    if (boja) oboji(g, w, h, boja);
    o.className = 'olik opred oikona'; o.setAttribute('aria-hidden', 'true'); return o;
  }
  const S = GH.spol[sp], p = S.P[id], [, , w, h] = p.r, c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; sloj(g, S, p.r, boja, null, sp);
  const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(c, p.r[4], p.r[5], w, h, 0, 0, w, h);
  o.className = 'olik opred'; o.setAttribute('aria-hidden', 'true'); return o;
}

/* ===== STANJE ORMARA ===== */
function ucitaj() {
  const s = store.get(KEY);
  const o = s && typeof s === 'object' ? s : { prvi: true };
  o.nosiLik = o.nosiLik && typeof o.nosiLik === 'object' ? o.nosiLik : { m: o.nosi || {} };
  delete o.nosi;
  for (const k of Object.keys(LIKOVI)) {
    const n = Object.assign({}, POCETNO, o.nosiLik[k] || {});
    ['kapa', 'sal', 'odjeca', 'oprema'].forEach(x => delete n[x]);   // stara odjeća malog lika
    if (!n.chibi || typeof n.chibi !== 'object' || !n.chibi.odabir) { n.chibi = null; }
    if (n.heli === 'maslinasti') { n.heli = 'zeleni'; n.boje = Object.assign({}, n.boje, { heli: 'zelena' }); }
    if (n.heli === 'pjescani') { n.heli = 'sivi'; }
    n.boje = n.boje && typeof n.boje === 'object' ? n.boje : {};
    if (!n.boje.avion && n.avionBoja && n.avionBoja !== 'crvena') n.boje.avion = Object.keys(AV_KLJUC).find(b => b !== 'izvorna' && AV_KLJUC[b] === n.avionBoja) || 'izvorna';
    if (!n.gh || typeof n.gh !== 'object' || !Array.isArray(n.gh.i)) n.gh = null;   // popunjava se kad se učitaju Ghibli slojevi
    if (!n.gh && !n.skin) n.skin = POCETNI_SKIN[k];
    o.nosiLik[k] = n;
  }
  if (o.lik && !LIKOVI[o.lik]) o.lik = 'm';
  o.vidjeno = Array.isArray(o.vidjeno) ? o.vidjeno : [];
  o.najavljeno = Array.isArray(o.najavljeno) ? o.najavljeno : null;
  o.kodovi = Array.isArray(o.kodovi) ? o.kodovi : [];
  return o;
}
const likOd = o => o.lik || 'm';
const spolOd = k => k === 'z' ? 'f' : 'm';
let SL = null;   // stari slagač (scena), kad se učita
const skinLik = id => SL && SL.komplet(id);
const chibiOd = (o, k) => o.nosiLik[k].chibi || skinLik(POCETNI_SKIN[k]) || null;
/* Ghibli izgled koji se nosi; bez spremljenog: komplet koji se nosi ili početni */
function ghOd(o, k) {
  const n = o.nosiLik[k];
  if (n.gh) return n.gh;
  const kp = ghKomplet(n.skin) || ghKomplet(POCETNI_SKIN[k]);
  return kp ? { i: kp.i.slice(), b: Object.assign({}, kp.b || {}), koza: null } : { i: [], b: {}, koza: null };
}
const bojaVoz = (n, m) => { const b = (n.boje || {})[m] || 'izvorna'; const x = byId[m + ':' + n[m]]; return x && x.stalna ? 'izvorna' : b; };
function obuceno(st, o) {
  const n = { lik: likOd(o) }, nosi = o.nosiLik[n.lik];
  ['auto', 'moto', 'heli', 'avion'].forEach(id => { const x = byId[id + ':' + nosi[id]]; n[id] = x && dostupan(x, st) ? x.v : POCETNO[id]; });
  n.boje = {}; ['auto', 'moto', 'heli', 'avion'].forEach(id => { n.boje[id] = bojaVoz(Object.assign({}, nosi, { [id]: n[id] }), id); });
  n.avionBoja = AV_KLJUC[n.boje.avion] || nosi.avionBoja || POCETNO.avionBoja;
  const ch = chibiOd(o, n.lik);
  if (ch) n.chibi = ch;
  n.gh = ghOd(o, n.lik); n.skin = nosi.skin || null;
  return n;
}
function rod(t) {
  const z = likOd(O) === 'z';
  let r = String(t).replace(/\[([^|\]]*)\|([^\]]*)\]/g, (m, a, b) => z ? b : a);
  if (z) ZENSKI.forEach(([a, b]) => { r = r.split(a).join(b); });
  return r;
}
let ST = brojac(), O = ucitaj();
const novi = () => PREDMETI.filter(x => x.put && otkljucan(x, ST) && !O.vidjeno.includes(x.id));
// prvi put s novim ormarom: već osvojeno se ne najavljuje naknadno, nego samo dobije oznaku „Novo”
if (!O.najavljeno || O.skinovi !== 2) { O.najavljeno = [...new Set([...(O.najavljeno || []), ...PREDMETI.filter(x => x.put && otkljucan(x, ST)).map(x => x.id)])]; O.skinovi = 2; delete O.prvi; store.set(KEY, O); }
const spremi = () => { store.set(KEY, O); if (window.Profil && Profil.ormar) Profil.ormar(); };
const primijeni = () => {
  if (SCN && SCN.odjeca) SCN.odjeca(obuceno(ST, O));
  const cv = $('#cv'); if (cv) cv.setAttribute('aria-label', `Pikselna animacija: ${likOd(O) === 'z' ? 'hodočasnica' : 'hodočasnik'} i Isus putuju od Rima do Jeruzalema`);
};
primijeni();

/* ===== VOZILA: crtež je u scena.js, a boja se mijenja ovdje ===== */
function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
function izHsl(h, s, l) { const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0) * 255, f(8) * 255, f(4) * 255]; }
/* prebojaj glavnu boju karoserije: najčešću boju gornjeg dijela vozila (ton u boji, ili bijelu, sivu ili crnu) */
function prebojajVozilo(c, hex) {
  if (!hex) return c;
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
  const g = o.getContext('2d'); g.drawImage(c, 0, 0);
  const id = g.getImageData(0, 0, o.width, o.height), d = id.data, H = new Float32Array(d.length / 4 * 3);
  /* kroma (max − min) bolje od HSL zasićenja razlikuje bijelu i sivu od boje: svijetloplavkasta bijela ima visok HSL s, a malu kromu.
     Glavna boja broji se samo u gornjem dijelu sličice (karoserija), da kotači i felge ne preglasaju. Razredi: 12 tonova, svijetla i tamna neutralna. */
  const W = o.width, Hh = o.height, C = new Float32Array(d.length / 4);
  const razred = i => { const l = H[i * 3 + 2]; if (C[i] > .2 && l > .15 && l < .9) return Math.floor(H[i * 3] / 30) % 12; if (C[i] < .16 && l > .45) return 12; if (C[i] < .12 && l > .04 && l <= .3) return 13; return -1; };
  const bins = new Array(14).fill(0), tez = [...new Array(12).fill(1), .8, .7];
  for (let p = 0, i = 0; p < d.length; p += 4, i++) {
    if (!d[p + 3]) continue; const [h, s, l] = hsl(d[p], d[p + 1], d[p + 2]); H[i * 3] = h; H[i * 3 + 1] = s; H[i * 3 + 2] = l;
    C[i] = (Math.max(d[p], d[p + 1], d[p + 2]) - Math.min(d[p], d[p + 1], d[p + 2])) / 255;
    const r = razred(i); if (r >= 0 && Math.floor(i / W) < Hh * .68) bins[r] += tez[r];
  }
  const bi = bins.indexOf(Math.max(...bins)), hc = bi * 30 + 15, neutr = bi >= 12;
  const [th, ts, tl] = hsl(...rgb(hex));
  let sl = 0, sn = 0;
  /* neutralni razredi mijenjaju se samo iznad kotača; ton u boji svugdje gdje ga ima */
  const u = i => neutr ? razred(i) === bi && Math.floor(i / W) < Hh * .74 : (C[i] > .14 && H[i * 3 + 2] > .12 && Math.min(Math.abs(H[i * 3] - hc), 360 - Math.abs(H[i * 3] - hc)) < 32);
  for (let i = 0; i < d.length / 4; i++) if (d[i * 4 + 3] && u(i)) { sl += H[i * 3 + 2]; sn++; }
  if (!sn) return o; const ml = sl / sn;
  for (let i = 0; i < d.length / 4; i++) {
    if (!d[i * 4 + 3] || !u(i)) continue;
    const l = Math.max(0.04, Math.min(0.97, tl + (H[i * 3 + 2] - ml) * (tl > .8 || tl < .3 ? .7 : 1)));
    const [r, gg, b] = izHsl(th, ts < .1 ? ts : Math.min(1, ts * (neutr ? 1 : Math.max(.6, H[i * 3 + 1] / .7))), l);
    d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b;
  }
  g.putImageData(id, 0, 0); return o;
}
const hexBoje = k => { const a = VOZ_B.find(([x]) => x === k); if (a) return a[1]; const p = POSEBNE_B.find(x => x.k === k); return p ? p.c : null; };
/* prazno vozilo (likovi u vozilima dolaze s novim vozilima), u boji; f = sličica kotača, rotora ili elise */
function voziloSlika(m, v, boja, f = 0, cls = '') {
  const x = byId[m + ':' + v], hex = !(x && x.stalna) && boja !== 'izvorna' ? hexBoje(boja) : null;
  // auto, helikopter i avion prebojaju se u scena.js, na izvornoj veličini naslikane slike (i kad se slika učita kasnije)
  let c = m === 'auto' ? SCN.auto(v, false, 1, f, hex) : m === 'moto' ? SCN.moto(v, false, 1, f) : m === 'heli' ? SCN.heli(v, false, 1, f, hex)
    : SCN.avion(v, AV_KLJUC[boja] || 'crvena', false, 1, f, hex);
  if (hex && m === 'moto') c = prebojajVozilo(c, hex);
  c.style.width = ''; c.className = 'olik oauto o' + m + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true');
  return c;
}

/* ===== OBJAVE I SLIČICE ===== */
function komplet(x) { return ghKomplet(x.v); }
function ghKompletSlika(id, cls = '') {
  const kp = ghKomplet(id); if (!kp) return platnoOd(document.createElement('canvas'), cls);
  const koza = O.nosiLik[kp.s].gh ? O.nosiLik[kp.s].gh.koza : null;
  return platnoOd(ghSlika(kp.s, { i: kp.i, b: kp.b || {}, koza }), cls);
}
const slicica = (x, nos, f = 0, cls = '') => jeVozilo(x.m) ? voziloSlika(x.m, x.v, (nos.boje || {})[x.m] || 'izvorna', f, cls) : ghKompletSlika(x.v, cls);

/* ===== GUMB U ZAGLAVLJU ===== */
const btn = $('#ormBtn');
function tockica() {
  if (!btn) return;
  const n = novi().length;
  btn.classList.toggle('new', n > 0);
  const t = n ? `Ormar: ${n} ${jd(n, 'novi predmet', 'nova predmeta', 'novih predmeta')}` : 'Ormar';
  btn.setAttribute('aria-label', t); btn.title = t;
}

/* ===== PLOČA ===== */
const box = $('#ormar');
let kartica = 'skin', vrsta = 'auto', skupina = 'lice', proba = null, anim = null, fr = 0, posebne = false;
const IKONE = {
  skin: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 22v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/></svg>',
  dio: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M8 3L3 6l2 5 3-1v11h8V10l3 1 2-5-5-3c-1 2-2.5 3-4 3S9 5 8 3z"/></svg>',
  voz: '<svg width="20" height="18" viewBox="0 0 26 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M2 16v-4l3-1 3-5h9l4 5 3 1v4h-2"/><path d="M9 16h7"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="18.5" cy="16.5" r="2.5"/></svg>',
  lok: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  zv: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>',
  kv: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="square" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
  kocka: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="16" cy="16" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="16" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="16" r="1.4" fill="currentColor"/></svg>',
  plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
};
const SKUPINE = [
  { id: 'lice', n: 'Lice i kosa', utori: [['kosa', 'Frizura'], ['brada', 'Brada i brkovi', 1]] },
  { id: 'gornje', n: 'Gornje', utori: [['gornje', 'Gornji dio'], ['prsluk', 'Prsluk', 1], ['ramena', 'Na ramenima', 1]] },
  { id: 'donje', n: 'Donje', utori: [['donje', 'Donji dio'], ['pas', 'Oko pasa', 1]] },
  { id: 'obuca', n: 'Obuća', utori: [['obuca', 'Obuća']] },
  { id: 'dodaci', n: 'Dodaci', utori: [['glava', 'Na glavi', 1], ['ledja', 'Na leđima', 1], ['ruke', 'U ruci', 1]] }
];
function poruka(t) { const m = $('#ormMsg'); if (m) m.textContent = t; }
const sp = () => spOd(likOd(O));
const nosi = () => O.nosiLik[likOd(O)];
/* predmet iz kataloga je slobodan ili dolazi sa svojim likom */
const predmetSkin = p => p.k ? byId['skin:' + p.k] : null;
const predmetOtvoren = p => { const x = predmetSkin(p); return !x || dostupan(x, ST); };

/* napredak: sljedeća nagrada na putu kartice */
function napredakHTML(m) {
  const put = PUT_ZA[m], L = PREDMETI.filter(x => x.m === m && x.put === put).filter(x => m !== 'skin' || x.v[0] === likOd(O)).sort((a, b) => a.p - b.p);
  const v = ST[put] || 0, nx = L.find(x => v < x.p);
  const prev = (L.filter(x => x.p <= v).pop() || { p: 0 }).p;
  const ime = nx ? (m === 'skin' ? (() => { const par = PREDMETI.filter(y => y.m === 'skin' && y.put === put && y.p === nx.p).map(y => y.n); return par.join(' i '); })() : nx.n) : '';
  const pct = nx ? Math.max(0, Math.min(100, v / nx.p * 100)) : 100;
  return `<div class="onapr"><div class="onaprh"><b>${nx ? `Sljedeće: ${esc(ime)}` : 'Sve s ovog puta je tvoje'}</b><span>${nx ? `${v} / ${nx.p}${put === 'dani' ? ' ' + jd(nx.p, 'dan', 'dana', 'dana') : ''}` : ''}</span></div>
    <div class="obar" aria-hidden="true"><i style="width:${pct}%"></i></div><p class="osub">${esc(OPIS_PUTA[m])}</p></div>`;
}
/* pločica: on = odabrano, lok = zaključano (s uvjetom) */
function plocica({ id, n, on, lok, uvjet, nov, poseban, cls = '' }) {
  const st = on ? `<span class="ost on">${IKONE.kv}${cls.includes('ovoz') ? 'Na putu' : 'Nosiš'}</span>` : lok ? `<span class="ost">${poseban ? IKONE.zv : IKONE.lok}${esc(uvjet)}</span>` : '<span class="ost"></span>';
  return `<li><button type="button" class="otile2${on ? ' on' : ''}${lok ? ' lock' : ''}${poseban ? ' pos' : ''}${cls ? ' ' + cls : ''}" data-id="${esc(id)}" aria-pressed="${!!on}">${nov ? '<span class="onew">Novo</span>' : ''}<span class="ofr"></span><b>${esc(n)}</b>${st}</button></li>`;
}
function kruzici(naziv, lista, sad, data, extra = '') {
  return `<div class="okru"><div class="okruh"><b>${esc(naziv)}</b><span>${esc(IME_B[sad] || sad || '')}</span></div>
    <div class="okrug" role="group" aria-label="${esc(naziv)}">${lista.map(([k, c, prikaz]) => `<button type="button" class="okr${c || prikaz ? '' : ' izv'}" data-${data}="${esc(k)}" aria-label="${esc(IME_B[k] || k)}" aria-pressed="${k === sad}" style="--c:${esc(c || prikaz || 'transparent')}"></button>`).join('')}${extra}</div></div>`;
}
function crtajPlocu() {
  const k = likOd(O);
  box.innerHTML = `<div class="card orm orm2" role="dialog" aria-modal="true" aria-labelledby="ormT">
    <div class="ohd"><h2 class="px" id="ormT">Ormar</h2><button class="oikon" id="ormX" type="button" aria-label="Zatvori ormar">${IKONE.x}</button></div>
    <div class="ostage" id="ormFig"><div class="oime" id="ormIme"></div>
      <div class="olikovi" role="group" aria-label="Tko putuje">${Object.entries(LIKOVI).map(([kk, n]) => `<button type="button" class="oav" data-lik="${kk}" aria-label="${n}" aria-pressed="${k === kk}"></button>`).join('')}</div>
      <div class="olikf" id="ormLik"></div>
      <button type="button" class="orand" id="ormRnd" hidden>${IKONE.kocka}Nasumično</button></div>
    <div class="oproba" id="ormProba" hidden></div>
    <div class="otabs2" role="tablist" aria-label="Ormar">${KARTICE.map(m => `<button type="button" role="tab" class="otab2" data-k="${m.id}" aria-selected="${m.id === kartica}">${IKONE[m.id]}${m.n}</button>`).join('')}</div>
    <p class="omsg" id="ormMsg" aria-live="polite"></p>
    <div id="ormSad" role="tabpanel"></div>
    <p class="ref">Ormar se računa iz tvojih dnevnih putova. ${window.Profil && Profil.prijavljen ? 'Spremljen je uz tvoj profil hodočasnika, pa ga ključem vraćaš i na drugom uređaju.' : 'Bez profila hodočasnika putovi su vezani samo uz ovaj preglednik.'}</p></div>`;
  box.querySelector('#ormX').onclick = zatvori;
  box.querySelector('.olikovi').onclick = e => {
    const b = e.target.closest('[data-lik]'); if (!b || b.dataset.lik === likOd(O)) return;
    O.lik = b.dataset.lik; proba = null; spremi(); primijeni();
    box.querySelectorAll('.olikovi [data-lik]').forEach(t => t.setAttribute('aria-pressed', t === b));
    crtajSve(); poruka(`Na put kreće: ${LIKOVI[O.lik]}. Izgled je zapamćen za svaki lik posebno.`);
  };
  box.querySelector('.otabs2').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; kartica = b.dataset.k; proba = null; posebne = false; poruka(''); box.querySelectorAll('.otabs2 [data-k]').forEach(t => t.setAttribute('aria-selected', t === b)); crtajSve(); };
  box.querySelector('#ormRnd').onclick = () => { nosi().gh = nasumicno(sp()); nosi().skin = null; spremi(); primijeni(); crtajSve(); poruka('Nasumični izgled. Mijenjaj dijelove dok ti se ne svidi.'); };
  crtajSve();
}
function crtajSve() { avatari(); slika(); crtajKarticu(); }
/* Sličice jedne mreže u istom mjerilu, pa je mali auto manji od kombija, a kapa manja od jakne. Mjera je sličica na granici
   najširih 20 %: ona ispuni okvir, a nekoliko većih (pick-up, hitna) stane u okvir i ne smanji sve ostale.
   K je najveće povećanje, H najveća visina u px.
   Okvir slike je u svim pločicama mreže iste visine, pa imena i oznake stoje u istoj liniji. */
function razmjer(ul, K, H) {
  const sl = [...ul.querySelectorAll('.ofr > canvas')]; if (!sl.length) return;
  const sw = sl.map(c => c.width).sort((a, b) => b - a), mw = sw[Math.floor(sl.length * 0.2)];
  const mh = Math.max(...sl.map(c => c.height * Math.min(1, mw / c.width))), vh = Math.max(...sl.map(c => c.height));
  const k = H ? Math.min(K, H / vh) : K;
  sl.forEach(c => { c.style.width = `min(${(c.width / mw * 100).toFixed(2)}%, ${Math.round(c.width * k)}px)`; c.style.maxWidth = '100%'; c.style.height = 'auto'; });
  ul.querySelectorAll('.ofr').forEach(f => { f.style.aspectRatio = `${mw} / ${mh.toFixed(1)}`; f.style.maxHeight = Math.round(vh * k) + 'px'; });
}
/* Odjeća: svaki predmet stane u isti okvir (H px visine, cijela širina pločice); mali predmeti se povećaju najviše K puta,
   pa kapa ili rukavice nisu točkica, a haljina ne izlazi iz okvira. */
function uklopi(ul, H, K) {
  ul.querySelectorAll('.ofr').forEach(f => { f.style.height = H + 'px'; });
  ul.querySelectorAll('.ofr > canvas').forEach(c => { const k = c.classList.contains('oikona') ? 2 : K; c.style.width = `min(100%, ${Math.round(c.width * Math.min(k, H / c.height))}px)`; c.style.height = 'auto'; });
}
/* Kružići boja u jednakim redovima: do 9 boja u jednom redu kad stanu (najmanje 28 px), inače jednaki redovi (17 = 6+6+5 ili 9+8)
   s kružićima od najmanje 34 px. Najviše 44 px. */
function uravnotezi(root) {
  if (!root) return;
  root.querySelectorAll('.okrug').forEach(g => {
    const n = g.children.length, W = g.clientWidth - 6; if (!n || W <= 0) return;
    const min = n <= 9 ? 28 : 34, maxKol = Math.max(1, Math.floor((W + 6) / (min + 6))), redovi = Math.ceil(n / maxKol);
    g.style.setProperty('--kol', Math.ceil(n / redovi));
  });
}
let rsz = 0;
addEventListener('resize', () => { cancelAnimationFrame(rsz); rsz = requestAnimationFrame(() => { if (box && !box.hidden) uravnotezi(box); }); });
function avatari() {
  box.querySelectorAll('.oav').forEach(b => { const kk = b.dataset.lik; b.replaceChildren(glava(ghSlika(spOd(kk), ghOd(O, kk)), 'oavl', 2, 60)); });
}
/* pozornica: lik ili vozilo (ili proba zaključanog) */
function slika() {
  const fig = $('#ormFig'), el = $('#ormLik'), ime = $('#ormIme'); if (!fig || !el) return;
  const nos = obuceno(ST, O), ff = reduce ? 0 : fr % 4;
  const vozM = kartica === 'voz' ? vrsta : null;
  fig.classList.toggle('zrak', vozM === 'avion' || vozM === 'heli');
  $('#ormRnd').hidden = kartica !== 'dio';
  if (vozM) {
    const v = proba && proba.m === vozM ? proba.v : nos[vozM], x = byId[vozM + ':' + v];
    el.replaceChildren(voziloSlika(vozM, v, bojaVoz(Object.assign({}, nosi(), { [vozM]: v }), vozM), ff, proba ? 'proba' : ''));
    ime.textContent = (proba ? 'Proba · ' : '') + (x ? x.n : '');
    return;
  }
  let gh = ghOd(O, likOd(O)), naziv = 'Tvoj izgled', s = sp();
  if (proba && proba.m === 'skin') { const kp = komplet(proba); if (kp) { gh = { i: kp.i, b: kp.b || {}, koza: gh.koza }; s = kp.s; naziv = 'Proba · ' + proba.n; } }
  else if (nosi().skin && byId['skin:' + nosi().skin]) naziv = byId['skin:' + nosi().skin].n;
  el.replaceChildren(platnoOd(ghSlika(s, gh), 'ovel' + (proba ? ' proba' : '')));
  ime.textContent = naziv;
}
function crtajKarticu() {
  const el = $('#ormSad'); if (!el) return;
  probaHTML();
  if (kartica === 'skin') return crtajLikove(el);
  if (kartica === 'dio') return crtajOdjecu(el);
  return crtajVozila(el);
}
function probaHTML() {
  const el = $('#ormProba'); if (!el) return;
  if (!proba) { el.hidden = true; el.innerHTML = ''; return; }
  const x = proba, put = PUT[x.put], v = ST[x.put] || 0, pct = x.put === 'kod' ? 0 : Math.min(100, v / x.p * 100);
  const kp = x.m === 'skin' ? komplet(x) : null, S = kp && GH.spol[kp.s];
  const dijelovi = kp ? kp.i.map(id => S.P[id]).filter(p => p.k === x.v).map(p => p.n) : [];
  el.hidden = false;
  el.innerHTML = `<div class="oprh"><b>${esc(x.n)}</b>${x.navod ? `<small>${esc(x.navod)}</small>` : ''}</div>
    <div class="onapr"><div class="onaprh"><b>${IKONE.lok} ${esc(put.u(x.p))}</b><span>${x.put === 'kod' ? '' : `${Math.min(v, x.p)} / ${x.p}`}</span></div>
      <div class="obar" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <p class="osub">${x.put === 'kod' ? 'Kod se objavljuje u vijestima u igri.' : x.put === 'dani' ? 'Dani ne moraju biti zaredom.' : x.put === 'niz' ? 'Dani moraju biti zaredom.' : ''}</p></div>
    ${dijelovi.length ? `<p class="osub"><b>S njim stižu i u Odjeću:</b> ${esc(dijelovi.join(', '))}</p>` : ''}
    <button type="button" class="btn" id="ormVrati">Vrati moj izgled</button>`;
  el.querySelector('#ormVrati').onclick = () => { proba = null; slika(); probaHTML(); };
}
function crtajLikove(el) {
  const k = likOd(O), nn = nosi();
  const L = SKINOVI.filter(x => x.v[0] === k && vidljiv(x));
  el.innerHTML = napredakHTML('skin') + `<ul class="ogrid2 o3">${L.map(x => plocica({ id: x.id, n: (komplet(x) || {}).kratko || x.n, on: nn.skin === x.v && !proba, lok: !dostupan(x, ST), uvjet: PUT[x.put] ? PUT[x.put].k(x.p) : '', nov: otkljucan(x, ST) && x.put && !O.vidjeno.includes(x.id), poseban: x.poseban })).join('')}</ul>
    <p class="osub">Isprekidani okvir je poseban lik: ne dolazi s danima, nego s vještinom.</p>`;
  el.querySelectorAll('[data-id]').forEach(b => b.querySelector('.ofr').appendChild(slicica(byId[b.dataset.id], obuceno(ST, O))));
  el.onclick = e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const x = byId[b.dataset.id], kp = komplet(x);
    if (dostupan(x, ST)) {
      const n = nosi(); n.gh = { i: kp.i.slice(), b: Object.assign({}, kp.b || {}), koza: n.gh ? n.gh.koza : null }; n.skin = x.v;
      const ch = skinLik(x.v); if (ch) n.chibi = ch;
      proba = null; spremi(); primijeni(); crtajSve();
      poruka(`Nosiš: ${x.n}${x.navod ? ` (${x.navod})` : ''}.`);
      const nb = $(`#ormSad [data-id="${x.id}"]`); if (nb) nb.focus();
    } else { proba = x; slika(); probaHTML(); poruka(`Probaš: ${x.n}. Otključava se: ${PUT[x.put].u(x.p)}.`); }
  };
}
/* ===== ODJEĆA ===== */
function crtajOdjecu(el) {
  const s = sp(), S = GH.spol[s], gh = ghOd(O, likOd(O)), sk = SKUPINE.find(x => x.id === skupina) || SKUPINE[0];
  let h = `<div class="oskup" role="group" aria-label="Dio odjeće">${SKUPINE.map(x => `<button type="button" class="oskb" data-sk="${x.id}" aria-pressed="${x.id === sk.id}">${esc(x.n)}</button>`).join('')}</div>`;
  if (sk.id === 'lice') h += kruzici('Koža', KOZA.map(([n, c, p]) => [n, c, p]), (KOZA.find(([, c]) => c === gh.koza) || KOZA[3])[0], 'koza');
  let prvi = null;
  for (const [utor, naziv, neob] of sk.utori) {
    const its = S.predmeti.filter(p => p.m === utor); if (!its.length) continue;
    const sel = gh.i.find(id => S.P[id] && S.P[id].m === utor);
    if (!prvi && sel !== undefined) prvi = [utor, sel];
    const glavaUtor = utor === 'kosa' || utor === 'brada';
    h += `<h3 class="oh4">${esc(naziv)}</h3><ul class="ogrid2 ${'o3'}">` + (neob ? plocica({ id: 'bez:' + utor, n: 'Bez', on: sel === undefined, cls: 'obez' }) : '')
      + its.map(p => { const ok = predmetOtvoren(p), x = predmetSkin(p); return plocica({ id: utor + ':' + p.id, n: p.n, on: sel === p.id, lok: !ok, uvjet: x ? `s likom ${(komplet(x) || {}).kratko || x.n}` : '', cls: glavaUtor ? 'oglava' : 'opredt' }); }).join('') + '</ul>';
  }
  if (sk.id === 'lice') { const kosa = gh.i.find(id => S.P[id] && S.P[id].m === 'kosa'); if (kosa !== undefined) prvi = ['kosa', kosa]; }
  if (prvi) {
    const [utor, id] = prvi, lista = utor === 'kosa' || utor === 'brada' ? KOSA_B : ODJ_B, cur = (gh.b || {})[id] || null;
    h += kruzici(utor === 'kosa' ? 'Boja kose' : `Boja: ${S.P[id].n.toLowerCase()}`, lista, (lista.find(([, c]) => c === cur) || ['izvorna'])[0], 'boja').replace('class="okru"', `class="okru" data-za="${id}"`);
  }
  el.innerHTML = h;
  // sličice
  el.querySelectorAll('.otile2[data-id]').forEach(b => {
    const [utor, id] = b.dataset.id.split(':'); const fr2 = b.querySelector('.ofr');
    if (utor === 'bez') { fr2.textContent = '—'; return; }
    if (utor === 'kosa' || utor === 'brada') { const ii = gh.i.filter(x => S.P[x] && S.P[x].m !== 'kosa' && S.P[x].m !== 'brada' && S.P[x].m !== 'glava'); fr2.appendChild(glava(ghSlika(s, { i: [...ii, +id], b: { [id]: (gh.b || {})[id] }, koza: gh.koza }), 'oglavas', 0, 105)); }
    else fr2.appendChild(predmetSlika(s, +id, (gh.b || {})[id]));
  });
  el.querySelectorAll('.ogrid2').forEach(ul => { if (!ul.querySelector('.oglava')) uklopi(ul, 76, 1.5); });
  uravnotezi(el);
  el.onclick = e => {
    const skb = e.target.closest('[data-sk]'), t = e.target.closest('.otile2[data-id]'), kz = e.target.closest('[data-koza]'), bj = e.target.closest('[data-boja]');
    const n = nosi(), g2 = JSON.parse(JSON.stringify(ghOd(O, likOd(O)))); let msg = '';
    if (skb) { skupina = skb.dataset.sk; crtajOdjecu(el); const nb = $(`#ormSad [data-sk="${skupina}"]`); if (nb) nb.focus(); return; }
    if (t) {
      const [utor, id] = t.dataset.id.split(':');
      if (utor === 'bez') { g2.i = g2.i.filter(x => !S.P[x] || S.P[x].m !== id); msg = 'Skinuto.'; }
      else {
        const p = S.P[+id]; if (!predmetOtvoren(p)) { const x = predmetSkin(p); poruka(`Još zaključano: ${p.n}. Stiže s likom ${x.n} (${PUT[x.put].u(x.p)}).`); return; }
        g2.i = g2.i.filter(x => !S.P[x] || S.P[x].m !== p.m); g2.i.push(p.id); msg = `Nosiš: ${p.n}.`;
      }
    } else if (kz) { const c = (KOZA.find(([nn]) => nn === kz.dataset.koza) || [])[1]; g2.koza = c || null; }
    else if (bj) { const za = +bj.closest('[data-za]').dataset.za, lista = S.P[za].m === 'kosa' || S.P[za].m === 'brada' ? KOSA_B : ODJ_B; const c = (lista.find(([nn]) => nn === bj.dataset.boja) || [])[1]; g2.b = Object.assign({}, g2.b); if (c) g2.b[za] = c; else delete g2.b[za]; }
    else return;
    n.gh = g2; n.skin = null; spremi(); primijeni(); slika(); avatari();
    if (msg) poruka(msg);
    const key = (t && `[data-id="${t.dataset.id}"]`) || (kz && `[data-koza="${kz.dataset.koza}"]`) || (bj && `[data-boja="${bj.dataset.boja}"]`);
    crtajOdjecu(el); const nb = key && $('#ormSad ' + key); if (nb) nb.focus();
  };
}
const pick = a => a[Math.floor(Math.random() * a.length)];
function nasumicno(s) {
  const S = GH.spol[s], g = { i: [], b: {}, koza: ghOd(O, likOd(O)).koza };
  const want = { kosa: .95, brada: s === 'm' ? .35 : 0, gornje: 1, donje: 1, obuca: 1, glava: .35, ledja: .5, ramena: .1, pas: .3, prsluk: .1, ruke: .15 };
  for (const [utor, pr] of Object.entries(want)) {
    if (Math.random() > pr) continue;
    const L = S.predmeti.filter(p => p.m === utor && predmetOtvoren(p)); if (!L.length) continue;
    const p = pick(L); g.i.push(p.id);
    if (utor !== 'ruke' && Math.random() < .5) { const lista = utor === 'kosa' || utor === 'brada' ? KOSA_B : ODJ_B; g.b[p.id] = pick(lista.slice(1))[1]; }
  }
  return g;
}
/* ===== VOZILA ===== */
function crtajVozila(el) {
  const nos = obuceno(ST, O), n = nosi(), sad = proba && proba.m === vrsta ? proba.v : nos[vrsta], x = byId[vrsta + ':' + sad];
  const boja = bojaVoz(Object.assign({}, n, { [vrsta]: sad }), vrsta), stalna = x && x.stalna;
  const osn = VOZ_B;
  const plus = `<button type="button" class="okr opos" id="ormPos" aria-label="Posebne boje" aria-expanded="${posebne}">${IKONE.plus}</button>`;
  let h = `<div class="ovrste" role="group" aria-label="Vrsta vozila">${VRSTE.map(v => `<button type="button" class="ovrb" data-vr="${v.id}" aria-pressed="${v.id === vrsta}"><span class="ovri"></span>${v.n}</button>`).join('')}</div>`;
  h += stalna ? `<p class="osub">${esc(x.n)} ima stalne boje.</p>` : kruzici('Boja', osn, POSEBNE_B.some(p => p.k === boja) ? '' : boja, 'vb', plus);
  if (!stalna && posebne) h += `<div class="oposebne">${POSEBNE_B.map(p => { const ok = TEST || (p.put === 'kod' ? O.kodovi.includes('boja:' + p.k) : (ST[p.put] || 0) >= p.p); return `<button type="button" class="oposb${ok ? '' : ' lock'}" data-vb="${p.k}" aria-pressed="${boja === p.k}"${ok ? '' : ' aria-disabled="true"'}><i style="--c:${p.c}"></i><b>${p.n}</b><small>${ok ? 'otključana' : esc(p.o)}</small></button>`; }).join('')}</div>`;
  h += napredakHTML(vrsta);
  h += `<ul class="ogrid2 o2">${PREDMETI.filter(y => y.m === vrsta && vidljiv(y)).map(y => plocica({ id: y.id, n: y.n, on: nos[vrsta] === y.v && !proba, lok: !dostupan(y, ST), uvjet: y.put ? PUT[y.put].k(y.p) : '', nov: otkljucan(y, ST) && y.put && !O.vidjeno.includes(y.id), cls: 'ovoz' })).join('')}</ul>`;
  h += `<form class="okod" id="ormKod"><label for="ormKodU">Imaš kod?</label><div><input id="ormKodU" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="upiši kod"><button class="btn" type="submit">Upiši</button></div></form>`;
  el.innerHTML = h;
  el.querySelectorAll('.ovrb').forEach(b => b.querySelector('.ovri').appendChild(voziloSlika(b.dataset.vr, POCETNO[b.dataset.vr], 'izvorna', 0, 'ovrik')));
  el.querySelectorAll('.otile2[data-id]').forEach(b => { const y = byId[b.dataset.id]; b.querySelector('.ofr').appendChild(voziloSlika(y.m, y.v, y.stalna ? 'izvorna' : boja, 0)); });
  el.querySelectorAll('.ogrid2').forEach(ul => razmjer(ul, vrsta === 'moto' ? 2 : 1.6));
  uravnotezi(el);
  // auti iz PixelLaba (#60) crtaju se iz slika: kad se učitaju, kartica se nacrta ponovno (jednom, i kad slika ne stigne)
  if (vrsta === 'auto' && SCN && SCN.autoGotov) {
    const cekaj = PREDMETI.filter(y => y.m === 'auto' && vidljiv(y) && !SCN.autoGotov(y.v)).map(y => SCN.autoUcitaj(y.v));
    if (cekaj.length) Promise.all(cekaj).then(() => { if (kartica === 'voz' && vrsta === 'auto' && box && !box.hidden && el.isConnected) { crtajVozila(el); slika(); } });
  }
  el.onclick = e => {
    const vr = e.target.closest('[data-vr]'), t = e.target.closest('.otile2[data-id]'), vb = e.target.closest('[data-vb]');
    if (e.target.closest('#ormPos')) { posebne = !posebne; crtajVozila(el); const nb = $('#ormPos'); if (nb) nb.focus(); return; }
    if (vr) { vrsta = vr.dataset.vr; proba = null; crtajVozila(el); slika(); probaHTML(); const nb = $(`#ormSad [data-vr="${vrsta}"]`); if (nb) nb.focus(); return; }
    if (vb) {
      if (vb.getAttribute('aria-disabled') === 'true') { const p = POSEBNE_B.find(q => q.k === vb.dataset.vb); poruka(`${p.n} boja: ${p.put === 'kod' ? 'otključava se kodom iz vijesti.' : PUT[p.put].u(p.p) + '.'}`); return; }
      n.boje = Object.assign({}, n.boje, { [vrsta]: vb.dataset.vb }); if (vrsta === 'avion' && AV_KLJUC[vb.dataset.vb]) n.avionBoja = AV_KLJUC[vb.dataset.vb];
      spremi(); primijeni(); crtajVozila(el); slika(); poruka(`Boja: ${IME_B[vb.dataset.vb]}.`); const nb = $(`#ormSad [data-vb="${vb.dataset.vb}"]`); if (nb) nb.focus(); return;
    }
    if (t) {
      const y = byId[t.dataset.id];
      if (dostupan(y, ST)) { n[y.m] = y.v; proba = null; spremi(); primijeni(); crtajVozila(el); slika(); probaHTML(); poruka(y.m === 'auto' ? `Na put idete autom: ${y.n}. Isus vozi.` : y.m === 'moto' ? `Na put idete motorom: ${y.n}. Isus vozi, a ti se drži.` : `Letite: ${y.n}. Isus pilotira.`); const nb = $(`#ormSad [data-id="${y.id}"]`); if (nb) nb.focus(); }
      else { proba = y; slika(); probaHTML(); poruka(`Probaš: ${y.n}. Otključava se: ${PUT[y.put].u(y.p)}.`); }
    }
  };
  el.querySelector('#ormKod').onsubmit = async e => {
    e.preventDefault(); const u = $('#ormKodU'), kod = u.value.trim(); if (!kod) return;
    if (!window.Veza || !Veza.rpc) { poruka('Kodovi rade kad si spojen na internet.'); return; }
    poruka('Provjeravam kod…');
    try {
      const r = await Veza.rpc('ormar_kod', { p_kod: kod });
      const L = (r && Array.isArray(r.predmeti)) ? r.predmeti : [];
      if (!L.length) { poruka((r && r.poruka) || 'Taj kod ne postoji. Provjeri kako je napisan.'); return; }
      O.kodovi = [...new Set([...O.kodovi, ...L])]; spremi(); tockica(); u.value = '';
      poruka(r.poruka || 'Kod prihvaćen. Nagrada te čeka u ormaru.'); crtajVozila(el);
    } catch (err) { poruka('Kodovi još nisu uključeni. Pokušaj uskoro.'); }
  };
}
async function otvori() {
  if (!box) return;
  ST = brojac(); O = ucitaj(); proba = null; posebne = false;
  box.innerHTML = '<div class="card orm"><p class="omsg">Otvaram ormar…</p></div>'; box.hidden = false;
  try { await spreman; } catch (e) {
    box.innerHTML = '<div class="card orm"><p class="omsg">Likovi se nisu učitali. Osvježi stranicu.</p><button class="btn line" type="button" id="ormX">Zatvori</button></div>';
    $('#ormX').onclick = zatvori; return;
  }
  crtajPlocu();
  O.vidjeno = PREDMETI.filter(x => x.put && otkljucan(x, ST)).map(x => x.id); spremi(); tockica();
  clearInterval(anim); if (!reduce) anim = setInterval(() => { fr++; if (kartica === 'voz') slika(); }, 220);
  $('#ormX').focus();
}
function zatvori() { box.hidden = true; clearInterval(anim); anim = null; proba = null; if (btn) btn.focus(); }
if (btn && box) {
  btn.onclick = otvori;
  box.onclick = e => { if (e.target === box) zatvori(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) zatvori(); });
}

/* ===== KRAJ DANA: što je danas osvojeno, ili koliko fali do sljedećeg ===== */
const VRSTA_N = { skin: 'Lik', auto: 'Auto', moto: 'Motor', heli: 'Helikopter', avion: 'Avion' };
/* ormar otvoren na kartici predmeta (lik ili vrsta vozila) */
function otvoriNa(x) {
  if (x) { if (jeVozilo(x.m)) { kartica = 'voz'; vrsta = x.m; } else kartica = 'skin'; }
  return otvori();
}
async function kraj(el, dnevni, dan) {
  if (!el || !dnevni) return;
  ST = brojac(); O = ucitaj();
  let ids, prvi = false;
  if (O.najava && O.najava.d === dan) ids = O.najava.ids.filter(id => byId[id]);
  else {
    ids = PREDMETI.filter(x => x.put && x.put !== 'kod' && otkljucan(x, ST) && !O.najavljeno.includes(x.id)).map(x => x.id);
    O.najava = { d: dan, ids }; O.najavljeno = [...new Set([...O.najavljeno, ...ids])]; spremi(); prvi = ids.length > 0;
  }
  tockica();
  try { await spreman; } catch (e) { }
  const nos = obuceno(ST, O);
  // likovi se najavljuju samo za lik koji putuje
  ids = ids.filter(id => byId[id].m !== 'skin' || byId[id].v[0] === likOd(O));
  if (ids.length) {
    el.dataset.novo = prvi ? dan : '';   // igra.js pusti zvuk ormar_novo kad se stranica s rezultatom stvarno vidi
    // auti iz PixelLaba crtaju se iz slika: dok se ne učitaju, sličica bi pokazala zamjenski bijeli kupe (i ne bi se popravila)
    const auti = ids.map(id => byId[id]).filter(x => x.m === 'auto' && SCN && SCN.autoUcitaj && SCN.autoGotov && !SCN.autoGotov(x.v));
    if (auti.length) await Promise.race([Promise.all(auti.map(x => SCN.autoUcitaj(x.v))), new Promise(r => setTimeout(r, 5000))]);
    if (!el.isConnected) return;
    const pozornica = m => m === 'heli' || m === 'avion' ? 'zrak' : m === 'skin' ? 'lik' : 'cesta';
    el.innerHTML = `<div class="owon in"><b>U ormaru te čeka</b>
      <ul class="owon-l${ids.length === 1 ? ' jedan' : ''}">${ids.map(id => { const x = byId[id]; return `<li><button type="button" class="owon-p" data-lik="${esc(id)}">
        <span class="owon-f ${pozornica(x.m)}"><span class="onew">Novo</span></span>
        <span class="owon-n">${esc(x.n)}</span><small>${esc(VRSTA_N[x.m] || '')}${x.put && PUT[x.put] ? ` · ${esc(PUT[x.put].u(x.p))}` : ''}</small></button></li>`; }).join('')}</ul>
      <button class="btn gold" type="button" id="ormKraj">Otvori ormar</button></div>`;
    el.querySelectorAll('.owon-p[data-lik]').forEach(b => b.querySelector('.owon-f').prepend(slicica(byId[b.dataset.lik], nos)));
    el.querySelectorAll('.owon-p[data-lik]').forEach(b => { b.onclick = () => otvoriNa(byId[b.dataset.lik]); });
    el.querySelector('#ormKraj').onclick = () => otvoriNa(byId[ids[0]]);
    if (prvi && SCN.confetti) SCN.confetti(30);
    return;
  } else {
    const kand = Object.entries(PUT_ZA).map(([m, put]) => { const v = ST[put] || 0, x = PREDMETI.filter(y => y.m === m && y.put === put && (m !== 'skin' || y.v[0] === likOd(O))).sort((a, b) => a.p - b.p).find(y => v < y.p); return x && { x, p: PUT[put], v, r: (x.p - v) / x.p }; }).filter(Boolean).sort((a, b) => a.r - b.r)[0];
    if (!kand) { el.innerHTML = ''; return; }
    el.innerHTML = `<p class="note ostep">Do sljedećeg u ormaru: <b>${esc(kand.x.n)}</b> (${esc(kand.p.u(kand.x.p))}, sad ${kand.v}). <button class="skip" type="button" id="ormKraj">Otvori ormar</button></p>`;
  }
  el.querySelector('#ormKraj').onclick = otvori;
}

/* ===== IZBOR LIKA: pri prvom dolasku, a poslije u Ormaru ===== */
function izborLika() {
  const el = document.createElement('div');
  el.className = 'modal'; el.id = 'likBox';
  el.innerHTML = `<div class="card likc" role="dialog" aria-modal="true" aria-labelledby="likT">
    <h2 class="px" id="likT">Tko kreće na put?</h2>
    <p>Odaberi lik. Isus ide s tobom cijelim putem od Rima do Jeruzalema. Lik, odjeću i boje možeš promijeniti kad god želiš u Ormaru.</p>
    <div class="likovi">${Object.entries(LIKOVI).map(([k, n]) => `<button type="button" class="likb" data-lik="${k}"><span class="likf"></span><b>${n}</b></button>`).join('')}</div></div>`;
  document.body.appendChild(el);
  el.querySelectorAll('[data-lik]').forEach(b => { const k = b.dataset.lik; if (GH) b.querySelector('.likf').appendChild(platnoOd(ghSlika(spOd(k), ghOd(O, k)), 'olikg')); });
  el._stop = () => { };
  const izaberi = k => {
    O.lik = k; spremi(); primijeni(); el.remove();
    const go = $('#go'); if (go) go.focus({ preventScroll: true });
  };
  el.onclick = e => { const b = e.target.closest('[data-lik]'); if (b) izaberi(b.dataset.lik); else if (e.target === el) izaberi('m'); };
  const esc2 = e => { if (e.key === 'Escape' && document.body.contains(el)) { izaberi('m'); document.removeEventListener('keydown', esc2); } };
  document.addEventListener('keydown', esc2);
  el.querySelector('[data-lik]').focus();
}

/* ===== POKRETANJE: stari slagač za scenu i Ghibli slojevi za ormar ===== */
const spreman = Promise.all([LIKOVI_P.then(sl => { SL = sl; primijeni(); return sl; }), GH_P, IK_P]).then(([sl]) => {
  primijeni();   // s Ghibli slojevima zna se i izgled iz kompleta, pa ga scena dobije (lik na putu)
  if (!O.lik) { if (window.Prvi) Prvi.pokreni({ prvi: true }); else izborLika(); }
  return sl;
});
spreman.catch(() => {});

tockica();
function osvjezi() { ST = brojac(); O = ucitaj(); primijeni(); tockica(); }
function vrati(o) {
  if (!o || typeof o !== 'object') return;
  store.set(KEY, o); osvjezi();
  const lb = document.getElementById('likBox'); if (lb && O.lik) { if (lb._stop) lb._stop(); lb.remove(); }
}
/* uvod pri prvom dolasku (prvi.js) sprema izabrani lik ovdje, kao i izbor lika */
function odaberi(k) { if (!LIKOVI[k]) return; O.lik = k; spremi(); primijeni(); }
/* Za scenu i profil: izgled (stari chibi + vozila, i novi Ghibli izgled u gh i boje vozila u boje), stanje ormara i vraćanje.
   ghSlika(sp, gh) složi Ghibli lik sprijeda, prebojajVozilo(platno, '#boja') prebojava vozilo. */
window.Ormar = { otvori, kraj, rod, odaberi, lik: () => likOd(O), brojac: () => brojac(), PREDMETI, PUTOVI, TEST,
  izgled: () => obuceno(ST, O), stanje: () => JSON.parse(JSON.stringify(O)), vrati, osvjezi,
  ghibli: () => GH_P, ghSlika: (s, gh) => GH ? ghSlika(s, gh) : null, prebojajVozilo, hexBoje,
  // Ghibli izgled početnog kompleta (za prijatelje čiji izgled baza još ne zna)
  ghPocetni: k => { const kp = ghKomplet(POCETNI_SKIN[spOd(k)]); return kp ? { i: kp.i.slice(), b: Object.assign({}, kp.b || {}), koza: null } : null; } };
}
