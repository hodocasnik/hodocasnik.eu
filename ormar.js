/* Hodočasnik: Ormar. Lik je chibi složen iz dijelova (likovi/slagac.js i likovi/ormar.json), a predmeti se osvajaju igrom.
   Sve se računa iz završenih dnevnih putova. Njih presuđuje poslužitelj, a u pregledniku je kopija (hodocasnik2:GGGG-MM-DD, Veza.uskladi).
   Ništa se ne prodaje. Bez profila ormar ne ide u bazu; s profilom hodočasnika (profil.js) ormar i izgled lika spremaju se uz profil.
   Kartice: Skinovi (20 gotovih likova), Odjeća (svaki dio i njegove boje), Auto, Motor, Helikopter i Avion.
   Otključani skin otključa i svoje dijelove za karticu Odjeća. Mijenja se samo igračev lik (hodočasnik ili hodočasnica),
   Isus i Gospa nikad. Svaki lik pamti svoj izgled, auto, motor, helikopter i avion s bojom. Crtež vozila je u scena.js.
   TESTNA FAZA: TEST = true otključava skinove, dijelove i vozila. Oznaka „Novo”, najave na kraju dana i napredak
   na putovima i dalje broje samo stvarno osvojeno, pa se poslije testa nagrade javljaju kako treba. */
{
const TEST = true;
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
const MJESTA = [{ id: 'skin', n: 'Skinovi' }, { id: 'dio', n: 'Odjeća' }, { id: 'auto', n: 'Auto' }, { id: 'moto', n: 'Motor' }, { id: 'heli', n: 'Helikopter' }, { id: 'avion', n: 'Avion' }];
const POCETNO = { auto: 'kupe', moto: 'sportski', heli: 'civilni', avion: 'mlaznjak', avionBoja: 'crvena' };
const POCETNI_SKIN = { m: 'm01_mladi_hodocasnik', z: 'z01_mlada_hodocasnica' };
// boje aviona: oznake su iste kao u scena.js (AV_BOJE), a uzorak boje dolazi iz scene
const BOJE = [['crvena', 'Crvena'], ['zuta', 'Žuta'], ['plava', 'Plava'], ['zelena', 'Zelena'], ['polarna', 'Polarna'], ['grafit', 'Grafit']].filter(([k]) => !SCN || !SCN.avionBoje || SCN.avionBoje[k]);
/* Predmet bez puta je početni i uvijek otključan. p = prag na tom putu. Skinovi su gotovi likovi iz likovi/ormar.json. */
const PREDMETI = [
  { m: 'skin', v: 'm01_mladi_hodocasnik', n: 'Mladi hodočasnik' },
  { m: 'skin', v: 'z01_mlada_hodocasnica', n: 'Mlada hodočasnica' },
  { m: 'skin', v: 'm02_planinar', n: 'Planinar', put: 'dani', p: 3 },
  { m: 'skin', v: 'z02_planinarka', n: 'Planinarka', put: 'dani', p: 3 },
  { m: 'skin', v: 'm07_student', n: 'Student', put: 'niz', p: 3 },
  { m: 'skin', v: 'z06_studentica', n: 'Studentica', put: 'niz', p: 3 },
  { m: 'skin', v: 'm06_djed', n: 'Djed', put: 'dani', p: 7 },
  { m: 'skin', v: 'z05_baka', n: 'Baka', put: 'dani', p: 7 },
  { m: 'skin', v: 'm04_franjevac', n: 'Franjevac', put: 'niz', p: 7 },
  { m: 'skin', v: 'z04_casna_sestra', n: 'Časna sestra', put: 'niz', p: 7 },
  { m: 'skin', v: 'z10_izvidjacica', n: 'Izviđačica', put: 'munja', p: 10 },
  { m: 'skin', v: 'm03_jakovski_hodocasnik', n: 'Jakovski hodočasnik', put: 'dani', p: 14, navod: 'put sv. Jakova' },
  { m: 'skin', v: 'z03_jakovska_hodocasnica', n: 'Jakovska hodočasnica', put: 'dani', p: 14, navod: 'put sv. Jakova' },
  { m: 'skin', v: 'm09_pastir', n: 'Pastir', put: 'niz', p: 14, navod: 'usp. Lk 2,8' },
  { m: 'skin', v: 'z08_pastirica', n: 'Pastirica', put: 'niz', p: 14, navod: 'usp. Lk 2,8' },
  { m: 'skin', v: 'm08_srednjovjekovni_hodocasnik', n: 'Srednjovjekovni hodočasnik', put: 'izprve', p: 25 },
  { m: 'skin', v: 'z07_srednjovjekovna_hodocasnica', n: 'Srednjovjekovna hodočasnica', put: 'izprve', p: 25 },
  { m: 'skin', v: 'm10_narodna_nosnja', n: 'Hodočasnik u nošnji', put: 'dani', p: 30 },
  { m: 'skin', v: 'z09_narodna_nosnja', n: 'Hodočasnica u nošnji', put: 'dani', p: 30 },
  { m: 'skin', v: 'm05_svecenik', n: 'Svećenik', put: 'izprve', p: 50 },
  // auto kojim Isus vozi na dionici „Auto”; bijeli kupe je početni
  { m: 'auto', v: 'kupe', n: 'Bijeli kupe' },
  // auti iz PixelLaba (prosinac 2026.) umjesto starih crtanih; osvajaju se igrom, od lakših prema težima
  { m: 'auto', v: 'mali_krov', n: 'Mali zeleni auto', put: 'dani', p: 3 },
  { m: 'auto', v: 'retro', n: 'Crveni retro hatchback', put: 'niz', p: 5 },
  { m: 'auto', v: 'kombi', n: 'Obiteljski kombi', put: 'dani', p: 7 },
  { m: 'auto', v: 'srebrni_kupe', n: 'Srebrni kupe', put: 'niz', p: 10 },
  { m: 'auto', v: 'suv_kupe', n: 'Sivi SUV kupe', put: 'izprve', p: 15 },
  { m: 'auto', v: 'suv', n: 'Tamnosivi SUV', put: 'dani', p: 14 },
  { m: 'auto', v: 'pickup', n: 'Narančasti pick-up', put: 'munja', p: 15 },
  { m: 'auto', v: 'policija', n: 'Policijski auto', put: 'niz', p: 21 },
  { m: 'auto', v: 'terenac', n: 'Crni terenac', put: 'dani', p: 30 },
  { m: 'auto', v: 'zeleni_trkaci', n: 'Zeleni trkaći kupe', put: 'munja', p: 30 },
  { m: 'auto', v: 'hitna', n: 'Hitna pomoć', put: 'dani', p: 40 },
  { m: 'auto', v: 'bijeli_sportski', n: 'Bijeli sportski kupe', put: 'izprve', p: 40 },
  { m: 'auto', v: 'narancasti_super', n: 'Narančasti superauto', put: 'dani', p: 70 },
  { m: 'auto', v: 'plavi_super', n: 'Plavi superauto', put: 'izprve', p: 100 },
  // skriveni auti: ne vide se dok igrač ne upiše kod; kodovi su samo na poslužitelju (igra.ormar_kodovi), ne u ovom javnom kodu
  { m: 'auto', v: 'crni_hatch', n: 'Crni sportski hatchback', kod: true },
  { m: 'auto', v: 'rozi_mali', n: 'Rozi mali auto', kod: true },
  { m: 'auto', v: 'crni_karavan', n: 'Crni karavan', kod: true },
  { m: 'auto', v: 'crni_mali', n: 'Crni mali auto', kod: true },
  { m: 'auto', v: 'bijeli_gradski', n: 'Bijeli gradski auto', kod: true },
  { m: 'auto', v: 'crveni_hatch', n: 'Crveni hatchback', kod: true },
  // motor kojim Isus vozi na dionici „Motor”; plavi sportski je početni
  { m: 'moto', v: 'sportski', n: 'Plavi sportski' },
  { m: 'moto', v: 'kros', n: 'Žuti krosaš', put: 'dani', p: 4 },
  { m: 'moto', v: 'klasik', n: 'Zeleni klasik', put: 'niz', p: 5 },
  { m: 'moto', v: 'cruiser', n: 'Bordo cruiser', put: 'dani', p: 12 },
  { m: 'moto', v: 'enduro', n: 'Tirkizni enduro', put: 'munja', p: 8 },
  { m: 'moto', v: 'trkaci', n: 'Bijelo-zlatni trkaći', put: 'izprve', p: 30 },
  { m: 'moto', v: 'elektro', n: 'Električni motor', put: 'veliki', p: 700 },
  // helikopter kojim Isus leti na dionici „Helikopter”; crveni civilni je početni
  { m: 'heli', v: 'civilni', n: 'Crveni helikopter' },
  { m: 'heli', v: 'zeleni', n: 'Zeleni izviđač', put: 'dani', p: 10 },
  { m: 'heli', v: 'maslinasti', n: 'Maslinasti helikopter', put: 'niz', p: 5 },
  { m: 'heli', v: 'nocni', n: 'Noćni plavi', put: 'izprve', p: 40 },
  { m: 'heli', v: 'tamni', n: 'Tamni transportni', put: 'munja', p: 15 },
  { m: 'heli', v: 'sivi', n: 'Sivi jurišni', put: 'jet', p: 3 },
  { m: 'heli', v: 'pjescani', n: 'Pješčani jurišni', put: 'dani', p: 40 },
  { m: 'heli', v: 'dvorotorni', n: 'Dvorotorni teretni', put: 'veliki', p: 500 },
  // nagrada Istraživač: točan odgovor koji igra nije znala, a agent ga je provjerio i dodao
  { m: 'heli', v: 'zlatni', n: 'Zlatni helikopter', put: 'istrazivac', p: 1 },
  // avion kojim Isus leti na dionici „Mlažnjak”; mlažnjak za dvoje je početni, a boja se bira slobodno
  { m: 'avion', v: 'mlaznjak', n: 'Mlažnjak za dvoje' },
  { m: 'avion', v: 'dvokrilac', n: 'Dvokrilac', put: 'jet', p: 2 },
  { m: 'avion', v: 'akrobat', n: 'Akrobatski avion', put: 'jet', p: 3 },
  { m: 'avion', v: 'hidroavion', n: 'Hidroavion', put: 'jet', p: 5 },
  { m: 'avion', v: 'putnicki', n: 'Putnički avion', put: 'jet', p: 7 },
  { m: 'avion', v: 'retro', n: 'Retro mlažnjak', put: 'jet', p: 10 },
  { m: 'avion', v: 'mlazni', n: 'Mlazni lovac', put: 'jet', p: 14 },
  { m: 'avion', v: 'stealth', n: 'Stealth lovac', put: 'jet', p: 18 },
  { m: 'avion', v: 'krilo', n: 'Leteće krilo', put: 'jet', p: 25 }
].map(x => ({ ...x, id: x.m + ':' + x.v }));
const byId = Object.fromEntries(PREDMETI.map(x => [x.id, x]));
const SKINOVI = PREDMETI.filter(x => x.m === 'skin');
/* dijelovi koje igrač ne nosi: Isusova kosa i plašt, aureola, a kaciga ide sama na motor */
const NE_NOSI = new Set(['kosa/isusova', 'ogrtac/isusov', 'aureola/aureola', 'pokrivalo/kaciga']);
const KAN = { boja: 'Boja', boja2: 'Druga boja', oci: 'Boja očiju', obrve: 'Obrve' };

const jd = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11) ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many;
const PUTOVI = [
  { id: 'dani', n: 'Dani na putu', u: p => `${p} ${jd(p, 'dan', 'dana', 'dana')} na putu` },
  { id: 'niz', n: 'Niz dana', u: p => `${p} ${jd(p, 'dan', 'dana', 'dana')} zaredom` },
  { id: 'izprve', n: 'Iz prve', u: p => `${p} ${jd(p, 'točan odgovor', 'točna odgovora', 'točnih odgovora')} iz prvog pokušaja` },
  { id: 'jet', n: 'Mlažnjak', u: p => p === 1 ? 'prvi mlažnjak, najrjeđi odgovor' : `${p} ${jd(p, 'mlažnjak', 'mlažnjaka', 'mlažnjaka')}` },
  { id: 'munja', n: 'Munjevito', u: p => `${p} ${jd(p, 'odgovor', 'odgovora', 'odgovora')} s bonusom ×1,3` },
  { id: 'veliki', n: 'Veliki dani', u: p => p >= 1200 ? 'stići u Jeruzalem u jednom danu' : `${p} km u jednom danu` },
  { id: 'istrazivac', n: 'Istraživač', u: p => p === 1 ? 'pronađi točan odgovor koji igra još nije znala' : `${p} ${jd(p, 'pronađen odgovor', 'pronađena odgovora', 'pronađenih odgovora')} koje igra nije znala` }
];
const PUT = Object.fromEntries(PUTOVI.map(x => [x.id, x]));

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
/* otkljucan = stvarno osvojeno igrom; dostupan = smije se odabrati (u testnoj fazi sve) */
const otkljucan = (x, st) => !x.put || (st[x.put] || 0) >= x.p;
// skriveni predmet (kod) je dostupan samo kad je njegov kod upisan, i u testnoj fazi
const dostupan = (x, st, o = O) => x.kod ? !!(o && Array.isArray(o.kodovi) && o.kodovi.includes(x.id)) : TEST || otkljucan(x, st);

/* ===== STANJE ORMARA ===== */
function ucitaj() {
  const s = store.get(KEY);
  const o = s && typeof s === 'object' ? s : { prvi: true };
  o.nosiLik = o.nosiLik && typeof o.nosiLik === 'object' ? o.nosiLik : { m: o.nosi || {} };
  delete o.nosi;
  for (const k of Object.keys(LIKOVI)) {
    const n = Object.assign({}, POCETNO, o.nosiLik[k] || {});
    ['kapa', 'sal', 'odjeca', 'oprema'].forEach(x => delete n[x]);   // stara odjeća malog lika
    if (!n.chibi || typeof n.chibi !== 'object' || !n.chibi.odabir) { n.chibi = null; n.skin = null; }
    o.nosiLik[k] = n;
  }
  if (o.lik && !LIKOVI[o.lik]) o.lik = 'm';
  o.vidjeno = Array.isArray(o.vidjeno) ? o.vidjeno : [];
  o.kodovi = Array.isArray(o.kodovi) ? o.kodovi.filter(id => byId[id] && byId[id].kod) : [];
  o.najavljeno = Array.isArray(o.najavljeno) ? o.najavljeno : null;
  return o;
}
const likOd = o => o.lik || 'm';
const spolOd = k => k === 'z' ? 'f' : 'm';
let SL = null;   // slagač likova, kad se učita
const skinLik = id => SL && SL.komplet(id);
/* lik koji se nosi: spremljeni chibi ili početni skin za taj lik (dok se slagač ne učita: null) */
const chibiOd = (o, k) => o.nosiLik[k].chibi || skinLik(POCETNI_SKIN[k]) || null;
function obuceno(st, o) {
  const n = { lik: likOd(o) }, nosi = o.nosiLik[n.lik];
  ['auto', 'moto', 'heli', 'avion'].forEach(id => { const x = byId[id + ':' + nosi[id]]; n[id] = x && dostupan(x, st, o) ? x.v : POCETNO[id]; });
  n.avionBoja = BOJE.some(([k]) => k === nosi.avionBoja) ? nosi.avionBoja : POCETNO.avionBoja;
  const ch = chibiOd(o, n.lik);
  if (ch) n.chibi = ch;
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
// skinovi su novi popis: već osvojeni se ne najavljuju naknadno, nego samo dobiju oznaku „Novo” u ormaru
if (!O.najavljeno || !O.skinovi) { O.najavljeno = [...new Set([...(O.najavljeno || []), ...PREDMETI.filter(x => x.put && otkljucan(x, ST)).map(x => x.id)])]; O.skinovi = 1; delete O.prvi; store.set(KEY, O); }
const spremi = () => { store.set(KEY, O); if (window.Profil && Profil.ormar) Profil.ormar(); };
const primijeni = () => {
  if (SCN && SCN.odjeca) SCN.odjeca(obuceno(ST, O));
  const cv = $('#cv'); if (cv) cv.setAttribute('aria-label', `Pikselna animacija: ${likOd(O) === 'z' ? 'hodočasnica' : 'hodočasnik'} i Isus putuju od Rima do Jeruzalema`);
};
primijeni();

/* ===== CRTEŽI ===== */
const LISTOVI = new Map();
/* složeni list chibi lika (8×4 sličice): red 0 stoji sprijeda (stupci 0-3), red 1 hoda (0-7) */
function list(lik) {
  const k = JSON.stringify(lik);
  if (!LISTOVI.has(k)) { if (LISTOVI.size > 60) LISTOVI.clear(); LISTOVI.set(k, SL.slozi('A', lik)); }
  return LISTOVI.get(k);
}
function platno(cls = '') {
  const c = document.createElement('canvas'); c.width = 64; c.height = 96;
  c.className = 'olik ochibi' + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true');
  return c;
}
function crtaj(c, sh, col = 0, row = 0) {
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 64, 96);
  g.drawImage(sh, col * 64, row * 96, 64, 96, 0, 0, 64, 96);
}
function chibiSlika(lik, cls = '') {
  const c = platno(cls);
  if (SL && lik) list(lik).then(sh => crtaj(c, sh)).catch(() => {});
  return c;
}
/* auto s Isusom i likom u njemu; f = sličica vrtnje kotača */
function autoSlika(id, f = 0, cls = '') {
  const c = SCN.auto(id, true, 1, f);
  c.style.width = ''; c.className = 'olik oauto' + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true');
  return c;
}
/* motor s Isusom i likom na njemu; f = sličica vrtnje kotača */
function motoSlika(id, f = 0, cls = '') {
  const c = SCN.moto(id, true, 1, f);
  c.style.width = ''; c.className = 'olik oauto omoto' + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true');
  return c;
}
/* helikopter s Isusom i likom u njemu; f = sličica vrtnje rotora */
function heliSlika(id, f = 0, cls = '') {
  const c = SCN.heli(id, true, 1, f);
  c.style.width = ''; c.className = 'olik oauto oheli' + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true');
  return c;
}
/* avion s Isusom i likom u kabini, u odabranoj boji; f = sličica elise i plamena */
function avionSlika(id, boja, f = 0, cls = '') {
  const c = SCN.avion(id, boja, true, 1, f);
  c.style.width = ''; c.className = 'olik oauto oavion' + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true');
  return c;
}
const slicica = (x, nos, f = 0, cls = '') => x.m === 'auto' ? autoSlika(x.v, f, cls) : x.m === 'moto' ? motoSlika(x.v, f, cls) : x.m === 'heli' ? heliSlika(x.v, f, cls) : x.m === 'avion' ? avionSlika(x.v, nos.avionBoja, f, cls) : chibiSlika(skinLik(x.v), cls);

/* ===== DIJELOVI: dio je otključan ako je u nekom dostupnom skinu ili ga nema ni u jednom skinu ===== */
function skinoviSDijelom(slot, id) { return SL ? SKINOVI.filter(x => { const k = SL.komplet(x.v); return k && k.odabir[slot] && k.odabir[slot].id === id; }) : []; }
function dioOtvoren(slot, id) { const L = skinoviSDijelom(slot, id); return !L.length || L.some(x => dostupan(x, ST)); }
function dioUvjet(slot, id) {
  const L = skinoviSDijelom(slot, id).filter(x => x.put).sort((a, b) => (ST[b.put] || 0) / b.p - (ST[a.put] || 0) / a.p);
  return L.length ? `stiže sa skinom ${L[0].n} (${PUT[L[0].put].u(L[0].p)})` : '';
}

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
let mjesto = 'skin', utor = 'kosa', proba = null, anim = null, fr = 0, velikiKey = '', velikiList = null;
const vozilo = () => ['auto', 'moto', 'heli', 'avion'].includes(mjesto);
function slika() {
  const fig = $('#ormFig'); if (!fig) return;
  const nos = obuceno(ST, O), o = proba && proba.m !== 'skin' ? Object.assign({}, nos, { [proba.m]: proba.v }) : nos;
  const cls = proba && !dostupan(proba, ST) ? 'proba' : '';
  const ff = reduce ? 0 : fr % 4;
  fig.classList.toggle('zrak', mjesto === 'avion');
  if (vozilo()) { fig.replaceChildren(mjesto === 'auto' ? autoSlika(o.auto, ff, cls) : mjesto === 'moto' ? motoSlika(o.moto, ff, cls) : mjesto === 'heli' ? heliSlika(o.heli, ff, cls) : avionSlika(o.avion, o.avionBoja, ff, cls)); return; }
  // chibi: naizmjence stoji sprijeda, hoda i maše
  const lik = proba && proba.m === 'skin' ? skinLik(proba.v) : nos.chibi;
  let c = fig.querySelector('canvas.ochibi');
  if (!c) { c = platno('ovel'); fig.replaceChildren(c); }
  c.classList.toggle('proba', !!cls);
  if (!SL || !lik) return;
  const k = JSON.stringify(lik);
  if (k !== velikiKey) { velikiKey = k; velikiList = null; list(lik).then(sh => { if (velikiKey === k) { velikiList = sh; okvir(); } }).catch(() => {}); } else okvir();
}
function okvir() {
  const c = $('#ormFig canvas.ochibi'); if (!c || !velikiList) return;
  if (reduce) { crtaj(c, velikiList, 0, 0); return; }
  // stoji (oko 3,5 s), hoda (4,5 s), pa maše (2,5 s)
  const t = fr % 48;
  if (t < 16) crtaj(c, velikiList, [0, 0, 2, 2][Math.floor(t / 2) % 4], 0);
  else if (t < 36) crtaj(c, velikiList, t % 8, 1);
  else crtaj(c, velikiList, 4 + Math.floor(t / 2) % 2, 0);
}
function poruka(t) { const m = $('#ormMsg'); if (m) m.textContent = t; }
function statHTML() {
  const s = ST, row = (n, v) => `<div><dt>${n}</dt><dd>${v}</dd></div>`;
  return row('Dani na putu', s.dani) + row('Niz dana', s.nizSad + (s.niz > s.nizSad ? ` <small>(najbolji ${s.niz})</small>` : '')) + row('Iz prve', s.izprve)
    + row('Mlažnjaci', s.jet) + row('Munjevito', s.munja) + row('Najbolji dan', `${s.veliki} km`);
}
function gridHTML() {
  const nos = obuceno(ST, O), sk = O.nosiLik[likOd(O)].skin;
  return PREDMETI.filter(x => x.m === mjesto && (!x.kod || dostupan(x, ST))).map(x => {
    const ok = dostupan(x, ST), on = x.m === 'skin' ? sk === x.v : nos[x.m] === x.v, nov = otkljucan(x, ST) && x.put && !O.vidjeno.includes(x.id);
    const voz = x.m !== 'skin', uvjet = x.put ? PUT[x.put].u(x.p) : '';
    const sub = on ? (voz ? 'Na putu' : 'Nosiš') : x.kod ? 'Skriveni · Odaberi' : !x.put ? (voz ? 'Odaberi' : 'Početni lik') : otkljucan(x, ST) ? (voz ? 'Odaberi' : 'Obuci') : TEST ? `Test · inače: ${uvjet}` : `Zaključano: ${uvjet}`;
    return `<li><button type="button" class="otile${on ? ' on' : ''}${ok ? '' : ' lock'}" data-id="${x.id}" aria-pressed="${on}">
      <span class="ofr" data-lik="${x.id}"></span><b>${esc(x.n)}</b><small>${esc(sub)}</small>${nov ? '<span class="onew">Novo</span>' : ''}</button></li>`;
  }).join('');
}
function utori() { return SL.m.utori.filter(u => u.id !== 'aureola' && !(u.id === 'brada' && likOd(O) === 'z')); }
function dioHTML() {
  const lik = chibiOd(O, likOd(O)); if (!lik) return '';
  const L = utori(), u = L.find(x => x.id === utor) || L[0]; utor = u.id;
  const sel = lik.odabir[u.id], its = SL.m.predmeti.filter(p => p.slot === u.id && !NE_NOSI.has(p.slot + '/' + p.id));
  let h = `<div class="oslots" role="group" aria-label="Dio odjeće">${L.map(x => `<button type="button" class="ochip" data-utor="${x.id}" aria-pressed="${x.id === u.id}">${esc(x.ime)}</button>`).join('')}
    <button type="button" class="ochip orand" id="ormRnd">Nasumično</button></div>`;
  if (its.length > 1 || !u.obavezan) {
    h += `<div class="odio" role="group" aria-label="${esc(u.ime)}">` + (u.obavezan ? '' : `<button type="button" class="ochip" data-dio="" aria-pressed="${!sel}">Bez</button>`)
      + its.map(it => { const ok = dioOtvoren(u.id, it.id); return `<button type="button" class="ochip${ok ? '' : ' lock'}" data-dio="${esc(it.id)}" aria-pressed="${!!sel && sel.id === it.id}"${ok ? '' : ` title="${esc(dioUvjet(u.id, it.id))}"`}>${esc(it.ime)}</button>`; }).join('') + '</div>';
  }
  const cur = sel && SL.predmeti[u.id + '/' + sel.id];
  if (cur) for (const [ch, spec] of Object.entries(cur.kanali || {})) {
    if (u.id === 'lice' && ch === 'obrve' && lik.odabir.kosa) continue;
    const now = ((sel.boje || {})[ch] || spec.zadano).toLowerCase(), pal = SL.m.palete[spec.paleta];
    h += `<div class="okan"><small>${KAN[ch] || ch}</small><div class="odots" role="group" aria-label="${KAN[ch] || ch}">` + Object.entries(pal).map(([n, c]) =>
      `<button type="button" class="odot" title="${esc(n)}" aria-label="${esc(n)}" data-ch="${ch}" data-c="${c}" style="background:${c}" aria-pressed="${c.toLowerCase() === now}"></button>`).join('') + '</div></div>';
  }
  return h;
}
function putHTML() {
  return PUTOVI.map(p => {
    const L = PREDMETI.filter(x => x.put === p.id).sort((a, b) => a.p - b.p), v = ST[p.id] || 0, nx = L.find(x => v < x.p);
    if (!L.length) return '';
    const goal = nx ? nx.p : L[L.length - 1].p, prev = (L.filter(x => x.p <= v).pop() || { p: 0 }).p;
    const pct = nx ? Math.max(0, Math.min(100, (v - prev) / (goal - prev) * 100)) : 100;
    return `<div class="oput"><div class="oputh"><b>${p.n}</b><span>${nx ? `${Math.min(v, goal)} / ${goal}` : 'Sve osvojeno'}</span></div>
      <div class="obar" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <p class="osub">${nx ? `Sljedeće: <b>${esc(nx.n)}</b> · ${esc(p.u(nx.p))}` : 'Svi predmeti s ovog puta su tvoji.'}</p>
      <ul class="ochips">${L.map(x => `<li class="${v >= x.p ? 'on' : ''}">${esc(x.n)}</li>`).join('')}</ul></div>`;
  }).join('');
}
function crtajPlocu() {
  const prazno = ST.dani === 0;
  box.innerHTML = `<div class="card orm" role="dialog" aria-modal="true" aria-labelledby="ormT">
    <div class="ohd"><h2 class="px" id="ormT">Ormar</h2><button class="btn line" id="ormX" type="button">Zatvori</button></div>
    ${TEST ? '<p class="note otest">Testna faza: svi skinovi, dijelovi odjeće i vozila su otključani. U pravoj igri osvajat će se putovima ispod.</p>' : ''}
    <div class="otop"><div class="ofig" id="ormFig"></div>
      <div class="oinfo"><div class="olikovi" role="group" aria-label="Lik">${Object.entries(LIKOVI).map(([k, n]) => `<button type="button" class="otab" data-lik="${k}" aria-pressed="${likOd(O) === k}">${n}</button>`).join('')}</div>
      <dl class="ostat">${statHTML()}</dl>
      <p class="omsg" id="ormMsg" aria-live="polite">${prazno && !TEST ? 'Prvi novi predmet stiže kad završiš prvi dnevni put.' : 'Odaberi skin ili složi svoj lik u kartici Odjeća.'}</p></div></div>
    <div class="otabs" role="tablist" aria-label="Ormar">${MJESTA.map(m => `<button type="button" role="tab" class="otab" data-m="${m.id}" aria-selected="${m.id === mjesto}">${m.n}</button>`).join('')}</div>
    <ul class="ogrid" id="ormGrid" role="tabpanel"></ul>
    <div class="odijelovi" id="ormDio" role="tabpanel" hidden></div>
    <div class="oboje" id="ormBoje" role="group" aria-label="Boja aviona" hidden></div>
    <form class="okod" id="ormKod" autocomplete="off"><label for="ormKodU">Imaš kod?</label>
      <input id="ormKodU" type="text" inputmode="text" autocapitalize="none" spellcheck="false" maxlength="40" placeholder="Upiši kod">
      <button class="btn line" type="submit">Otključaj</button></form>
    <h3 class="oh3">Putovi</h3>
    <div class="oputovi">${putHTML()}</div>
    <p class="ref">Ormar se računa iz tvojih dnevnih putova. ${window.Profil && Profil.prijavljen ? 'Spremljen je uz tvoj profil hodočasnika, pa ga ključem vraćaš i na drugom uređaju.' : 'Bez profila hodočasnika putovi su vezani samo uz ovaj preglednik: ako obrišeš njegove podatke ili prijeđeš na drugi uređaj, ormar kreće ispočetka.'} Otključani skin otključa i svoje dijelove za karticu Odjeća. Svaki lik pamti svoj izgled, auto, motor, helikopter i avion. Isus i Gospa se ne presvlače: mijenja se samo tvoj lik, a auto, motor, helikopter i avion uvijek vodi Isus.</p></div>`;
  crtajMjesto();
  slika();
  box.querySelector('#ormX').onclick = zatvori;
  box.querySelector('.olikovi').onclick = e => {
    const b = e.target.closest('[data-lik]'); if (!b || b.dataset.lik === likOd(O)) return;
    O.lik = b.dataset.lik; proba = null; spremi(); primijeni();
    box.querySelectorAll('.olikovi [data-lik]').forEach(t => t.setAttribute('aria-pressed', t === b));
    crtajMjesto(); slika(); poruka(`Na put kreće: ${LIKOVI[O.lik]}. Izgled je zapamćen za svaki lik posebno.`);
  };
  box.querySelector('#ormKod').onsubmit = e => { e.preventDefault(); upisiKod(); };
  box.querySelector('.otabs').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mjesto = b.dataset.m; proba = null; box.querySelectorAll('.otabs .otab').forEach(t => t.setAttribute('aria-selected', t === b)); crtajMjesto(); slika(); };
}
/* Kod iz ormara: poslužitelj (ormar_kod) kaže koji skriveni predmet kod otključava. Kodovi nisu u ovom javnom kodu. */
let kodRadi = false;
async function upisiKod() {
  const u = $('#ormKodU'), kod = u ? u.value.trim() : '';
  if (!kod || kodRadi) return;
  if (!window.Veza) { poruka('Kod se sad ne može provjeriti. Pokušaj ponovno kad budeš na mreži.'); return; }
  kodRadi = true; poruka('Provjeravam kod…');
  try {
    const r = await Veza.rpc('ormar_kod', { p: { kod } }), x = r && byId[r.predmet];
    if (!x || !x.kod) { poruka('Taj kod ne postoji.'); return; }
    const bio = O.kodovi.includes(x.id);
    if (!bio) O.kodovi.push(x.id);
    O.nosiLik[likOd(O)][x.m] = x.v; proba = null; spremi(); primijeni();
    mjesto = x.m; box.querySelectorAll('.otabs .otab').forEach(t => t.setAttribute('aria-selected', t.dataset.m === mjesto));
    if (u) u.value = '';
    crtajMjesto(); slika();
    poruka(bio ? rod(`Taj kod si već [upisao|upisala]. Na put idete autom: ${x.n}.`) : `Otključan je skriveni auto: ${x.n}. Isus vozi.`);
    const nb = $(`#ormGrid [data-id="${x.id}"]`); if (nb) nb.focus();
  } catch (e) { poruka(e && e.message || 'Kod se sad ne može provjeriti. Pokušaj ponovno.'); }
  finally { kodRadi = false; }
}
/* obuci skin: skin određuje i lik (hodočasnik ili hodočasnica) */
function obuciSkin(x) {
  const k = x.v.startsWith('z') ? 'z' : 'm';
  O.lik = k; O.nosiLik[k].chibi = skinLik(x.v); O.nosiLik[k].skin = x.v; proba = null; spremi(); primijeni();
  box.querySelectorAll('.olikovi [data-lik]').forEach(t => t.setAttribute('aria-pressed', t.dataset.lik === k));
}
function crtajMjesto() {
  const g = $('#ormGrid'), d = $('#ormDio');
  g.hidden = mjesto === 'dio'; d.hidden = mjesto !== 'dio';
  if (mjesto === 'dio') { crtajDio(); crtajBoje(obuceno(ST, O)); return; }
  g.innerHTML = gridHTML();
  const nos = obuceno(ST, O);
  g.querySelectorAll('[data-lik]').forEach(el => el.appendChild(slicica(byId[el.dataset.lik], nos)));
  // auti iz PixelLaba crtaju se iz slika: kad se učitaju, sličice se nacrtaju ponovno
  if (mjesto === 'auto' && SCN && SCN.autoGotov) {
    const cekaj = PREDMETI.filter(x => x.m === 'auto' && (!x.kod || dostupan(x, ST)) && !SCN.autoGotov(x.v)).map(x => SCN.autoUcitaj(x.v));
    if (cekaj.length) Promise.all(cekaj).then(() => { if (mjesto === 'auto' && box && !box.hidden && $('#ormGrid')) { crtajMjesto(); slika(); } });
  }
  crtajBoje(nos);
  g.onclick = e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const x = byId[b.dataset.id];
    if (dostupan(x, ST)) {
      if (x.m === 'skin') obuciSkin(x); else { O.nosiLik[likOd(O)][x.m] = x.v; proba = null; spremi(); primijeni(); }
      crtajMjesto(); slika();
      poruka(x.m === 'auto' ? `Na put idete autom: ${x.n}. Isus vozi.` : x.m === 'moto' ? `Na put idete motorom: ${x.n}. Isus vozi, a ti se drži.` : x.m === 'heli' ? `Letite helikopterom: ${x.n}. Isus pilotira.` : x.m === 'avion' ? `Letite avionom: ${x.n}. Isus pilotira.` : `Nosiš: ${x.n}${x.navod ? ` (${x.navod})` : ''}.`);
      const nb = $(`#ormGrid [data-id="${x.id}"]`); if (nb) nb.focus();
    } else {
      proba = x; slika(); crtajBoje(obuceno(ST, O));
      poruka(`Probaš: ${x.n}${x.navod ? ` (${x.navod})` : ''}. Otključava se: ${PUT[x.put].u(x.p)}. Sad imaš ${ST[x.put] || 0}${x.put === 'veliki' ? ' km' : ''}.`);
    }
  };
}
/* kartica Odjeća: utori, dijelovi i boje za lik koji se sad nosi */
function crtajDio() {
  const d = $('#ormDio'); d.innerHTML = dioHTML();
  d.onclick = e => {
    const k = likOd(O), lik = JSON.parse(JSON.stringify(chibiOd(O, k)));
    const ut = e.target.closest('[data-utor]'), di = e.target.closest('[data-dio]'), dot = e.target.closest('[data-ch]');
    let msg = '';
    if (e.target.closest('#ormRnd')) { Object.assign(lik, nasumicno(k)); msg = 'Nasumični lik. Mijenjaj dijelove dok ti se ne svidi.'; }
    else if (ut) { utor = ut.dataset.utor; crtajDio(); const nb = $(`#ormDio [data-utor="${utor}"]`); if (nb) nb.focus(); return; }
    else if (di) {
      const id = di.dataset.dio;
      if (id && !dioOtvoren(utor, id)) { poruka(`Još zaključano: ${SL.predmeti[utor + '/' + id].ime} ${dioUvjet(utor, id)}.`); return; }
      if (!id) { delete lik.odabir[utor]; msg = 'Skinuto.'; }
      else {
        const prev = lik.odabir[utor], it = SL.predmeti[utor + '/' + id], boje = {};
        for (const ch of Object.keys(it.kanali || {})) if (prev && prev.boje && prev.boje[ch]) boje[ch] = prev.boje[ch];
        lik.odabir[utor] = { id, boje }; msg = `Nosiš: ${it.ime}.`;
      }
    } else if (dot) {
      const sel = lik.odabir[utor]; if (!sel) return;
      sel.boje = Object.assign({}, sel.boje, { [dot.dataset.ch]: dot.dataset.c });
    } else return;
    O.nosiLik[k].chibi = lik; O.nosiLik[k].skin = null; spremi(); primijeni(); slika();
    if (msg) poruka(msg);
    const key = e.target.closest('button').dataset, sel = di ? `[data-dio="${key.dio}"]` : dot ? `[data-c="${key.c}"][data-ch="${key.ch}"]` : '#ormRnd';
    crtajDio(); const nb = $('#ormDio ' + sel); if (nb) nb.focus();
  };
}
const pick = a => a[Math.floor(Math.random() * a.length)];
function nasumicno(k) {
  const spol = spolOd(k), od = {}, its = slot => SL.m.predmeti.filter(p => p.slot === slot && !NE_NOSI.has(p.slot + '/' + p.id) && dioOtvoren(slot, p.id));
  const boje = it => { const b = {}; for (const [ch, sp] of Object.entries(it.kanali || {})) b[ch] = pick(Object.values(SL.m.palete[sp.paleta])); return b; };
  const want = { koza: 1, lice: 1, kosa: .92, brada: spol === 'm' ? .4 : 0, gornji: 1, obuca: 1, pokrivalo: .4, ogrtac: .15, ruksak: .5, rekvizit: .3, u_ruci: .15, pojas: .2, vrat: .15, pregaca: .08, prsluk: .15 };
  for (const [slot, p] of Object.entries(want)) {
    if (Math.random() > p) continue;
    let L = its(slot);
    if (slot === 'kosa' && spol === 'm') L = L.filter(i => !['rep', 'punda', 'pletenice'].includes(i.id));
    if (!L.length) continue;
    const it = pick(L); od[slot] = { id: it.id, boje: boje(it) };
  }
  if (!od.gornji || !['halja', 'mantija', 'haljina'].includes(od.gornji.id)) { const L = its('donji'); if (L.length) { const it = pick(L); od.donji = { id: it.id, boje: boje(it) }; } }
  return { spol, odabir: od };
}
/* Boja aviona: slobodna za svaki avion osim izvornog mlažnjaka, koji ima svoje boje. Vrijedi i za probu zaključanog aviona. */
function crtajBoje(nos) {
  const el = $('#ormBoje'); if (!el) return;
  el.hidden = mjesto !== 'avion'; if (el.hidden) return;
  const sad = proba && proba.m === 'avion' ? proba.v : nos.avion, svoje = sad === 'mlaznjak', uz = (SCN && SCN.avionBoje) || {};
  el.innerHTML = `<b class="obh">Boja aviona</b>${BOJE.map(([k, n]) => `<button type="button" class="obj" data-boja="${k}" aria-pressed="${nos.avionBoja === k}"${svoje ? ' disabled' : ''}><i style="background:${esc(uz[k] ? uz[k][0] : '#888')}"></i>${n}</button>`).join('')}
    ${svoje ? '<small>Mlažnjak za dvoje ima svoje boje. Boja vrijedi za ostale avione.</small>' : ''}`;
  el.onclick = e => {
    const b = e.target.closest('[data-boja]'); if (!b || b.disabled) return;
    O.nosiLik[likOd(O)].avionBoja = b.dataset.boja; spremi(); primijeni(); crtajMjesto(); slika();
    poruka(`Boja aviona: ${BOJE.find(([k]) => k === b.dataset.boja)[1].toLowerCase()}.`);
    const nb = $(`#ormBoje [data-boja="${b.dataset.boja}"]`); if (nb) nb.focus();
  };
}
async function otvori() {
  if (!box) return;
  ST = brojac(); O = ucitaj(); proba = null;
  box.innerHTML = '<div class="card orm"><p class="omsg">Otvaram ormar…</p></div>'; box.hidden = false;
  try { await spreman; } catch (e) {
    box.innerHTML = '<div class="card orm"><p class="omsg">Likovi se nisu učitali. Osvježi stranicu.</p><button class="btn line" type="button" id="ormX">Zatvori</button></div>';
    $('#ormX').onclick = zatvori; return;
  }
  crtajPlocu();
  O.vidjeno = PREDMETI.filter(x => x.put && otkljucan(x, ST)).map(x => x.id); spremi(); tockica();
  clearInterval(anim); if (!reduce) anim = setInterval(() => { fr++; if (vozilo()) slika(); else okvir(); }, 220);
  $('#ormX').focus();
}
function zatvori() { box.hidden = true; clearInterval(anim); anim = null; proba = null; if (btn) btn.focus(); }
if (btn && box) {
  btn.onclick = otvori;
  box.onclick = e => { if (e.target === box) zatvori(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) zatvori(); });
}

/* ===== KRAJ DANA: što je danas osvojeno, ili koliko fali do sljedećeg ===== */
async function kraj(el, dnevni, dan) {
  if (!el || !dnevni) return;
  ST = brojac(); O = ucitaj();
  let ids, prvi = false;
  if (O.najava && O.najava.d === dan) ids = O.najava.ids.filter(id => byId[id]);
  else {
    ids = PREDMETI.filter(x => x.put && otkljucan(x, ST) && !O.najavljeno.includes(x.id)).map(x => x.id);
    O.najava = { d: dan, ids }; O.najavljeno = [...new Set([...O.najavljeno, ...ids])]; spremi(); prvi = ids.length > 0;
  }
  tockica();
  try { await spreman; } catch (e) { }
  const nos = obuceno(ST, O);
  if (ids.length) {
    el.innerHTML = `<div class="owon in"><b>U ormaru te čeka</b><ul>${ids.map(id => `<li data-lik="${id}"><span>${esc(byId[id].n)}</span></li>`).join('')}</ul>
      <button class="btn gold" type="button" id="ormKraj">Otvori ormar</button></div>`;
    el.querySelectorAll('[data-lik]').forEach(li => li.prepend(slicica(byId[li.dataset.lik], nos)));
    if (prvi && SCN.confetti) SCN.confetti(30);
  } else {
    const kand = PUTOVI.map(p => { const v = ST[p.id] || 0, x = PREDMETI.filter(y => y.put === p.id).sort((a, b) => a.p - b.p).find(y => v < y.p); return x && { x, p, v, r: (x.p - v) / x.p }; }).filter(Boolean).sort((a, b) => a.r - b.r)[0];
    if (!kand) { el.innerHTML = ''; return; }
    el.innerHTML = `<p class="note ostep">Do sljedećeg predmeta u ormaru: <b>${esc(kand.x.n)}</b> (${esc(kand.p.u(kand.x.p))}, sad ${kand.v}${kand.p.id === 'veliki' ? ' km' : ''}). <button class="skip" type="button" id="ormKraj">Otvori ormar</button></p>`;
  }
  el.querySelector('#ormKraj').onclick = otvori;
}

/* ===== IZBOR LIKA: pri prvom dolasku, a poslije u Ormaru ===== */
function izborLika() {
  const el = document.createElement('div');
  el.className = 'modal'; el.id = 'likBox';
  el.innerHTML = `<div class="card likc" role="dialog" aria-modal="true" aria-labelledby="likT">
    <h2 class="px" id="likT">Tko kreće na put?</h2>
    <p>Odaberi lik. Isus ide s tobom cijelim putem od Rima do Jeruzalema. Lik, odjeću i skin možeš promijeniti kad god želiš u Ormaru.</p>
    <div class="likovi">${Object.entries(LIKOVI).map(([k, n]) => `<button type="button" class="likb" data-lik="${k}"><span class="likf"></span><b>${n}</b></button>`).join('')}</div></div>`;
  document.body.appendChild(el);
  const c = {};
  el.querySelectorAll('[data-lik]').forEach(b => { const k = b.dataset.lik; c[k] = chibiSlika(chibiOd(O, k)); b.querySelector('.likf').appendChild(c[k]); });
  let f = 0, t = null;
  if (!reduce) t = setInterval(() => { f = (f + 1) % 4; for (const k of Object.keys(c)) list(chibiOd(O, k)).then(sh => crtaj(c[k], sh, [0, 0, 2, 2][f])).catch(() => {}); }, 260);
  el._stop = () => clearInterval(t);
  const izaberi = k => {
    O.lik = k; spremi(); primijeni(); clearInterval(t); el.remove();
    const go = $('#go'); if (go) go.focus({ preventScroll: true });
  };
  el.onclick = e => { const b = e.target.closest('[data-lik]'); if (b) izaberi(b.dataset.lik); else if (e.target === el) izaberi('m'); };
  const esc2 = e => { if (e.key === 'Escape' && document.body.contains(el)) { izaberi('m'); document.removeEventListener('keydown', esc2); } };
  document.addEventListener('keydown', esc2);
  el.querySelector('[data-lik]').focus();
}

/* ===== POKRETANJE: kad se slagač učita, lik bez spremljenog izgleda dobije početni skin ===== */
const spreman = LIKOVI_P.then(sl => {
  SL = sl;
  primijeni();
  if (!O.lik) { if (window.Prvi) Prvi.pokreni({ prvi: true }); else izborLika(); }
  return sl;
});
spreman.catch(() => {});

tockica();
/* Za profil hodočasnika: izgled lika (za prijatelje), stanje ormara i vraćanje s drugog uređaja. */
function osvjezi() { ST = brojac(); O = ucitaj(); primijeni(); tockica(); }
function vrati(o) {
  if (!o || typeof o !== 'object') return;
  store.set(KEY, o); osvjezi();
  const lb = document.getElementById('likBox'); if (lb && O.lik) { if (lb._stop) lb._stop(); lb.remove(); }
}
/* uvod pri prvom dolasku (prvi.js) sprema izabrani lik ovdje, kao i izbor lika */
function odaberi(k) { if (!LIKOVI[k]) return; O.lik = k; spremi(); primijeni(); }
window.Ormar = { otvori, kraj, rod, odaberi, lik: () => likOd(O), brojac: () => brojac(), PREDMETI, PUTOVI, TEST,
  izgled: () => obuceno(ST, O), stanje: () => JSON.parse(JSON.stringify(O)), vrati, osvjezi };
}
