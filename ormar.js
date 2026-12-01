/* Hodočasnik: Ormar. Predmeti za hodočasnika osvajaju se igrom, a sve se računa iz dnevnih rezultata
   koje igra već sprema u pregledniku (hodocasnik2:GGGG-MM-DD). Ništa se ne prodaje. Bez profila ništa ne ide u bazu;
   s profilom hodočasnika (profil.js) ormar i izgled lika spremaju se uz profil, a dani se vraćaju na drugom uređaju.
   Mijenja se samo igračev lik (hodočasnik ili hodočasnica), Isus nikad. Crtež predmeta je u scena.js (pilgrim, auti u AUTI, helikopteri u HELI,
   avioni u AVM), a ovdje su popis, uvjeti, ploča i izbor lika. Svaki lik pamti svoju odjeću, auto, helikopter i avion s bojom,
   a osvojeni predmeti vrijede za oba. Boja aviona je slobodna. */
{
const SCN = window.Scena;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const KEY = 'hodocasnik2:ormar';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const LIKOVI = { m: 'Hodočasnik', z: 'Hodočasnica' };
/* Šale i poruke igraču: [muški|ženski] oblik, a starije šale iz baze mijenjaju se po popisu ispod. */
const ZENSKI = [['Ti si izgubio', 'Ti si izgubila'], ['ti si brzo odgovorio', 'ti si brzo odgovorila'], ['Brži od Petra', 'Brža od Petra']];
const MJESTA = [{ id: 'kapa', n: 'Kapa' }, { id: 'sal', n: 'Šal' }, { id: 'odjeca', n: 'Odjeća' }, { id: 'oprema', n: 'Oprema' }, { id: 'auto', n: 'Auto' }, { id: 'heli', n: 'Helikopter' }, { id: 'avion', n: 'Avion' }];
const POCETNO = { kapa: 'kacket', sal: 'bez', odjeca: 'majica', oprema: 'bez', auto: 'kupe', heli: 'civilni', avion: 'mlaznjak', avionBoja: 'crvena' };
// boje aviona: oznake su iste kao u scena.js (AV_BOJE), a uzorak boje dolazi iz scene
const BOJE = [['crvena', 'Crvena'], ['zuta', 'Žuta'], ['plava', 'Plava'], ['zelena', 'Zelena'], ['polarna', 'Polarna'], ['grafit', 'Grafit']].filter(([k]) => !SCN || !SCN.avionBoje || SCN.avionBoje[k]);
/* Predmet bez puta je početni i uvijek otključan. p = prag na tom putu. */
const PREDMETI = [
  { m: 'kapa', v: 'kacket', n: 'Crvena šilterica' },   // id 'kacket' ostaje zbog spremljene odjeće
  { m: 'kapa', v: 'slamnati', n: 'Slamnati šešir', put: 'dani', p: 3 },
  { m: 'kapa', v: 'vunena', n: 'Vunena kapa', put: 'niz', p: 7 },
  { m: 'kapa', v: 'pilotska', n: 'Pilotska kapa', put: 'jet', p: 1 },
  { m: 'kapa', v: 'ribarska', n: 'Petrova ribarska kapa', put: 'izprve', p: 10, navod: 'usp. Mt 4,18-20' },
  { m: 'kapa', v: 'hodocasnicki', n: 'Hodočasnički šešir sa školjkom', put: 'dani', p: 30 },
  { m: 'kapa', v: 'pastirska', n: 'Pastirska marama', put: 'niz', p: 40, navod: 'usp. Lk 2,8' },
  { m: 'sal', v: 'bez', n: 'Bez šala' },
  { m: 'sal', v: 'zeleni', n: 'Zeleni šal', put: 'dani', p: 1 },
  { m: 'sal', v: 'plavi', n: 'Plavi šal', put: 'niz', p: 3 },
  { m: 'sal', v: 'mornarski', n: 'Mornarski šal', put: 'munja', p: 10 },
  { m: 'sal', v: 'crveni', n: 'Crveni šal', put: 'veliki', p: 800 },
  { m: 'sal', v: 'zlatni', n: 'Zlatni šal', put: 'veliki', p: 1200 },
  { m: 'odjeca', v: 'majica', n: 'Tirkizna majica' },
  { m: 'odjeca', v: 'jakna', n: 'Vunena jakna', put: 'dani', p: 14 },
  { m: 'odjeca', v: 'kabanica', n: 'Crvena kabanica', put: 'niz', p: 21 },
  { m: 'odjeca', v: 'plast', n: 'Hodočasnički plašt', put: 'dani', p: 50 },
  { m: 'odjeca', v: 'ribarska', n: 'Ribarska košulja', put: 'izprve', p: 50 },
  { m: 'oprema', v: 'bez', n: 'Bez opreme' },
  { m: 'oprema', v: 'stap', n: 'Štap s tikvicom', put: 'dani', p: 7 },
  { m: 'oprema', v: 'svjetiljka', n: 'Svjetiljka', put: 'niz', p: 14, navod: 'usp. Ps 119,105' },
  { m: 'oprema', v: 'skoljka', n: 'Školjka na ruksaku', put: 'dani', p: 100 },
  // auto kojim Isus vozi na dionici „Auto”; bijeli kupe je početni
  { m: 'auto', v: 'kupe', n: 'Bijeli kupe' },
  { m: 'auto', v: 'zuti', n: 'Žuti hatchback', put: 'dani', p: 5 },
  { m: 'auto', v: 'plavi', n: 'Sivoplavi kupe', put: 'niz', p: 10 },
  { m: 'auto', v: 'sivi', n: 'Sivi oldtimer', put: 'izprve', p: 25 },
  { m: 'auto', v: 'crveni', n: 'Crveni GT', put: 'munja', p: 25 },
  { m: 'auto', v: 'crni', n: 'Crna limuzina', put: 'dani', p: 70 },
  { m: 'auto', v: 'policija', n: 'Policijski auto', put: 'niz', p: 21 },
  // helikopter kojim Isus leti na dionici „Helikopter”; crveni civilni je početni
  { m: 'heli', v: 'civilni', n: 'Crveni helikopter' },
  { m: 'heli', v: 'zeleni', n: 'Zeleni izviđač', put: 'dani', p: 10 },
  { m: 'heli', v: 'maslinasti', n: 'Maslinasti helikopter', put: 'niz', p: 5 },
  { m: 'heli', v: 'nocni', n: 'Noćni plavi', put: 'izprve', p: 40 },
  { m: 'heli', v: 'tamni', n: 'Tamni transportni', put: 'munja', p: 15 },
  { m: 'heli', v: 'sivi', n: 'Sivi jurišni', put: 'jet', p: 3 },
  { m: 'heli', v: 'pjescani', n: 'Pješčani jurišni', put: 'dani', p: 40 },
  { m: 'heli', v: 'dvorotorni', n: 'Dvorotorni teretni', put: 'veliki', p: 500 },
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

const jd = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11) ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many;
const PUTOVI = [
  { id: 'dani', n: 'Dani na putu', u: p => `${p} ${jd(p, 'dan', 'dana', 'dana')} na putu` },
  { id: 'niz', n: 'Niz dana', u: p => `${p} ${jd(p, 'dan', 'dana', 'dana')} zaredom` },
  { id: 'izprve', n: 'Iz prve', u: p => `${p} ${jd(p, 'točan odgovor', 'točna odgovora', 'točnih odgovora')} iz prvog pokušaja` },
  { id: 'jet', n: 'Mlažnjak', u: p => p === 1 ? 'prvi mlažnjak, najrjeđi odgovor' : `${p} ${jd(p, 'mlažnjak', 'mlažnjaka', 'mlažnjaka')}` },
  { id: 'munja', n: 'Munjevito', u: p => `${p} ${jd(p, 'odgovor', 'odgovora', 'odgovora')} s bonusom ×1,3` },
  { id: 'veliki', n: 'Veliki dani', u: p => p >= 1200 ? 'stići u Jeruzalem u jednom danu' : `${p} km u jednom danu` }
];
const PUT = Object.fromEntries(PUTOVI.map(x => [x.id, x]));

/* ===== BROJAČ: samo završeni dnevni putovi, bez vježbe i pregleda ===== */
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ut = k => Date.parse(k + 'T12:00:00Z');
function brojac() {
  const st = { dani: 0, niz: 0, nizSad: 0, izprve: 0, jet: 0, munja: 0, veliki: 0 }, days = [];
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
    });
  }
  const today = dayKey(new Date()), gap = prev ? Math.round((ut(today) - ut(prev)) / 864e5) : 99;
  st.nizSad = gap <= 1 ? run : 0;
  return st;
}
const otkljucan = (x, st) => !x.put || (st[x.put] || 0) >= x.p;
/* TESTNA FAZA: sva vozila (auti, helikopteri i avioni) su otključana, da ih se može isprobati.
   Uvjeti (put i p) ostaju zapisani u PREDMETI. Za pravu igru stavi TEST_VOZILA = false i vozila se opet osvajaju igrom.
   Testno otključavanje ne pali oznaku „Novo” ni najave na kraju dana, pa se prave nagrade poslije javljaju kako treba. */
const TEST_VOZILA = true;
const VOZILA = ['auto', 'heli', 'avion'];
const dostupan = (x, st) => otkljucan(x, st) || (TEST_VOZILA && VOZILA.includes(x.m));

/* ===== STANJE ORMARA ===== */
function ucitaj() {
  const s = store.get(KEY);
  const o = s && typeof s === 'object' ? s : { prvi: true };
  o.nosiLik = o.nosiLik && typeof o.nosiLik === 'object' ? o.nosiLik : { m: o.nosi || {} };
  delete o.nosi;
  for (const k of Object.keys(LIKOVI)) o.nosiLik[k] = Object.assign({}, POCETNO, o.nosiLik[k] || {});
  if (o.lik && !LIKOVI[o.lik]) o.lik = 'm';
  o.vidjeno = Array.isArray(o.vidjeno) ? o.vidjeno : [];
  o.najavljeno = Array.isArray(o.najavljeno) ? o.najavljeno : null;
  return o;
}
const likOd = o => o.lik || 'm';
function obuceno(st, o) {
  const n = { lik: likOd(o) }, nosi = o.nosiLik[n.lik];
  MJESTA.forEach(({ id }) => { const x = byId[id + ':' + nosi[id]]; n[id] = x && dostupan(x, st) ? x.v : POCETNO[id]; });
  n.avionBoja = BOJE.some(([k]) => k === nosi.avionBoja) ? nosi.avionBoja : POCETNO.avionBoja;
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
if (!O.najavljeno) { O.najavljeno = PREDMETI.filter(x => x.put && otkljucan(x, ST)).map(x => x.id); delete O.prvi; store.set(KEY, O); }
const spremi = () => { store.set(KEY, O); if (window.Profil && Profil.ormar) Profil.ormar(); };
const primijeni = () => {
  if (SCN && SCN.odjeca) SCN.odjeca(obuceno(ST, O));
  const cv = $('#cv'); if (cv) cv.setAttribute('aria-label', `Pikselna animacija: ${likOd(O) === 'z' ? 'hodočasnica' : 'hodočasnik'} i Isus putuju od Rima do Jeruzalema`);
};
primijeni();

/* ===== CRTEŽI ===== */
function lik(outfit, f = 0, cls = '') {
  const src = SCN.lik(outfit, f), c = document.createElement('canvas');   // kopija: sprajt iz scene je u međuspremniku i dijeli se
  c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0);
  c.className = 'olik' + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true');
  return c;
}
const saPredmetom = (x, osnova) => Object.assign({}, osnova, { [x.m]: x.v });
/* auto s Isusom i likom u njemu; f = sličica vrtnje kotača */
function autoSlika(id, f = 0, cls = '') {
  const c = SCN.auto(id, true, 1, f);
  c.style.width = ''; c.className = 'olik oauto' + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true');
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
const slicica = (x, nos, f = 0, cls = '') => x.m === 'auto' ? autoSlika(x.v, f, cls) : x.m === 'heli' ? heliSlika(x.v, f, cls) : x.m === 'avion' ? avionSlika(x.v, nos.avionBoja, f, cls) : lik(saPredmetom(x, nos), f, cls);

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
let mjesto = 'kapa', proba = null, anim = null, fr = 0;
function slika() {
  const fig = $('#ormFig'); if (!fig) return;
  const o = proba ? saPredmetom(proba, obuceno(ST, O)) : obuceno(ST, O);
  const cls = proba && !dostupan(proba, ST) ? 'proba' : '';
  const ff = reduce ? 0 : fr;
  fig.classList.toggle('zrak', mjesto === 'avion');
  fig.replaceChildren(mjesto === 'auto' ? autoSlika(o.auto, ff, cls) : mjesto === 'heli' ? heliSlika(o.heli, ff, cls) : mjesto === 'avion' ? avionSlika(o.avion, o.avionBoja, ff, cls) : lik(o, ff, cls));
}
function poruka(t) { const m = $('#ormMsg'); if (m) m.textContent = t; }
function statHTML() {
  const s = ST, row = (n, v) => `<div><dt>${n}</dt><dd>${v}</dd></div>`;
  return row('Dani na putu', s.dani) + row('Niz dana', s.nizSad + (s.niz > s.nizSad ? ` <small>(najbolji ${s.niz})</small>` : '')) + row('Iz prve', s.izprve)
    + row('Mlažnjaci', s.jet) + row('Munjevito', s.munja) + row('Najbolji dan', `${s.veliki} km`);
}
function gridHTML() {
  const nos = obuceno(ST, O);
  return PREDMETI.filter(x => x.m === mjesto).map(x => {
    const ok = dostupan(x, ST), on = nos[x.m] === x.v, nov = otkljucan(x, ST) && x.put && !O.vidjeno.includes(x.id);
    const voz = x.m === 'auto' || x.m === 'heli' || x.m === 'avion', sub = on ? (voz ? 'Na putu' : 'Nosiš') : ok ? (voz ? 'Odaberi' : 'Obuci') : `Zaključano: ${PUT[x.put].u(x.p)}`;
    return `<li><button type="button" class="otile${on ? ' on' : ''}${ok ? '' : ' lock'}" data-id="${x.id}" aria-pressed="${on}">
      <span class="ofr" data-lik="${x.id}"></span><b>${esc(x.n)}</b><small>${esc(sub)}</small>${nov ? '<span class="onew">Novo</span>' : ''}</button></li>`;
  }).join('');
}
function putHTML() {
  return PUTOVI.map(p => {
    const L = PREDMETI.filter(x => x.put === p.id).sort((a, b) => a.p - b.p), v = ST[p.id] || 0, nx = L.find(x => v < x.p);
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
    <div class="otop"><div class="ofig" id="ormFig"></div>
      <div class="oinfo"><div class="olikovi" role="group" aria-label="Lik">${Object.entries(LIKOVI).map(([k, n]) => `<button type="button" class="otab" data-lik="${k}" aria-pressed="${likOd(O) === k}">${n}</button>`).join('')}</div>
      <dl class="ostat">${statHTML()}</dl>
      <p class="omsg" id="ormMsg" aria-live="polite">${prazno ? 'Prvi predmet stiže kad završiš prvi dnevni put.' : 'Odaberi predmet. Zaključane možeš probati.'}</p></div></div>
    <div class="otabs" role="tablist" aria-label="Mjesta na liku">${MJESTA.map(m => `<button type="button" role="tab" class="otab" data-m="${m.id}" aria-selected="${m.id === mjesto}">${m.n}</button>`).join('')}</div>
    <p class="note otest" id="ormTest" hidden>Testna faza: sva vozila su otključana. U pravoj igri osvajat će se putovima ispod.</p>
    <ul class="ogrid" id="ormGrid" role="tabpanel"></ul>
    <div class="oboje" id="ormBoje" role="group" aria-label="Boja aviona" hidden></div>
    <h3 class="oh3">Putovi</h3>
    <div class="oputovi">${putHTML()}</div>
    <p class="ref">Ormar se računa iz tvojih dnevnih putova. ${window.Profil && Profil.prijavljen ? 'Spremljen je uz tvoj profil hodočasnika, pa ga ključem vraćaš i na drugom uređaju.' : 'Bez profila hodočasnika putovi su samo u ovom pregledniku: ako ih obrišeš ili prijeđeš na drugi uređaj, ormar kreće ispočetka.'} Svaki lik pamti svoju odjeću, auto, helikopter i avion. Isus se ne presvlači: mijenja se samo tvoj lik, a auto, helikopter i avion uvijek vodi on.</p></div>`;
  crtajMjesto();
  slika();
  box.querySelector('#ormX').onclick = zatvori;
  box.querySelector('.olikovi').onclick = e => {
    const b = e.target.closest('[data-lik]'); if (!b || b.dataset.lik === likOd(O)) return;
    O.lik = b.dataset.lik; proba = null; spremi(); primijeni();
    box.querySelectorAll('.olikovi [data-lik]').forEach(t => t.setAttribute('aria-pressed', t === b));
    crtajMjesto(); slika(); poruka(`Na put kreće: ${LIKOVI[O.lik]}. Odjeća je zapamćena za svaki lik posebno.`);
  };
  box.querySelector('.otabs').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mjesto = b.dataset.m; proba = null; box.querySelectorAll('.otab').forEach(t => t.setAttribute('aria-selected', t === b)); crtajMjesto(); slika(); };
}
function crtajMjesto() {
  const g = $('#ormGrid'); g.innerHTML = gridHTML();
  const tn = $('#ormTest'); if (tn) tn.hidden = !(TEST_VOZILA && VOZILA.includes(mjesto));
  const nos = obuceno(ST, O);
  g.querySelectorAll('[data-lik]').forEach(el => el.appendChild(slicica(byId[el.dataset.lik], nos)));
  crtajBoje(nos);
  g.onclick = e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const x = byId[b.dataset.id];
    if (dostupan(x, ST)) {
      O.nosiLik[likOd(O)][x.m] = x.v; proba = null; spremi(); primijeni(); crtajMjesto(); slika();
      poruka(x.m === 'auto' ? `Na put idete autom: ${x.n}. Isus vozi.` : x.m === 'heli' ? `Letite helikopterom: ${x.n}. Isus pilotira.` : x.m === 'avion' ? `Letite avionom: ${x.n}. Isus pilotira.` : `Nosiš: ${x.n}${x.navod ? ` (${x.navod})` : ''}.`);
      const nb = $(`#ormGrid [data-id="${x.id}"]`); if (nb) nb.focus();
    } else {
      proba = x; slika(); crtajBoje(obuceno(ST, O));
      poruka(`Probaš: ${x.n}${x.navod ? ` (${x.navod})` : ''}. Otključava se: ${PUT[x.put].u(x.p)}. Sad imaš ${ST[x.put] || 0}${x.put === 'veliki' ? ' km' : ''}.`);
    }
  };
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
function otvori() {
  ST = brojac(); O = ucitaj(); proba = null;
  crtajPlocu(); box.hidden = false;
  O.vidjeno = PREDMETI.filter(x => x.put && otkljucan(x, ST)).map(x => x.id); spremi(); tockica();
  clearInterval(anim); if (!reduce) anim = setInterval(() => { fr = (fr + 1) % 4; slika(); }, 220);
  $('#ormX').focus();
}
function zatvori() { box.hidden = true; clearInterval(anim); anim = null; proba = null; if (btn) btn.focus(); }
if (btn && box) {
  btn.onclick = otvori;
  box.onclick = e => { if (e.target === box) zatvori(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) zatvori(); });
}

/* ===== KRAJ DANA: što je danas osvojeno, ili koliko fali do sljedećeg ===== */
function kraj(el, dnevni, dan) {
  if (!el || !dnevni) return;
  ST = brojac(); O = ucitaj();
  let ids, prvi = false;
  if (O.najava && O.najava.d === dan) ids = O.najava.ids;
  else {
    ids = PREDMETI.filter(x => x.put && otkljucan(x, ST) && !O.najavljeno.includes(x.id)).map(x => x.id);
    O.najava = { d: dan, ids }; O.najavljeno = [...new Set([...O.najavljeno, ...ids])]; spremi(); prvi = ids.length > 0;
  }
  tockica();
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
    <p>Odaberi lik. Isus ide s tobom cijelim putem od Rima do Jeruzalema. Lik možeš promijeniti kad god želiš u Ormaru.</p>
    <div class="likovi">${Object.entries(LIKOVI).map(([k, n]) => `<button type="button" class="likb" data-lik="${k}"><span class="likf"></span><b>${n}</b></button>`).join('')}</div></div>`;
  document.body.appendChild(el);
  let f = 0, t = null;
  const crtaj = () => el.querySelectorAll('[data-lik]').forEach(b => {
    const o = Object.assign({}, obuceno(ST, Object.assign({}, O, { lik: b.dataset.lik })));
    b.querySelector('.likf').replaceChildren(lik(o, reduce ? 0 : f));
  });
  crtaj(); if (!reduce) t = setInterval(() => { f = (f + 1) % 4; crtaj(); }, 240);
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
if (!O.lik) izborLika();

tockica();
/* Za profil hodočasnika: izgled lika (za prijatelje), stanje ormara i vraćanje s drugog uređaja. */
function osvjezi() { ST = brojac(); O = ucitaj(); primijeni(); tockica(); }
function vrati(o) {
  if (!o || typeof o !== 'object') return;
  store.set(KEY, o); osvjezi();
  const lb = document.getElementById('likBox'); if (lb && O.lik) { if (lb._stop) lb._stop(); lb.remove(); }
}
window.Ormar = { otvori, kraj, rod, lik: () => likOd(O), brojac: () => brojac(), PREDMETI, PUTOVI,
  izgled: () => obuceno(ST, O), stanje: () => JSON.parse(JSON.stringify(O)), vrati, osvjezi };
}
