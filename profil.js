/* Hodočasnik: vatrice i profil hodočasnika.
   Vatrica je završeni dnevni put, a niz su dani zaredom. Putove presuđuje i broji poslužitelj, a u pregledniku je njihova kopija
   (Veza.uskladi), pa vatrice rade i bez profila. Profil je dobrovoljan: nadimak i tajni ključ, bez e-pošte i lozinke.
   S profilom su dnevni putovi i ormar vezani uz profil, ključem se vraćaju na drugom uređaju,
   a igrač može pratiti druge (kodom, poveznicom ili po nadimku ako su to dopustili) i gledati njihove vatrice. */
{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const DB = { url: 'https://tmpfbnpftxolfasczxed.supabase.co', key: 'sb_publishable_ufx6n1lR9Zxmdm0ZQWVnLg_s8kXQPXM' };
const PKEY = 'hodocasnik2:profil', RE_DAN = /^hodocasnik2:(\d{4}-\d{2}-\d{2})$/;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const jd = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11) ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many;
const rod = t => window.Ormar && Ormar.rod ? Ormar.rod(t) : String(t).replace(/\[([^|\]]*)\|([^\]]*)\]/g, '$1');
const rodZa = (lik, t) => String(t).replace(/\[([^|\]]*)\|([^\]]*)\]/g, (m, a, b) => lik === 'z' ? b : a);
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ut = k => Date.parse(k + 'T12:00:00Z');
const dayBack = (k, i) => new Date(ut(k) - i * 864e5).toISOString().slice(0, 10);
const KRATKO = ['Ne', 'Po', 'Ut', 'Sr', 'Če', 'Pe', 'Su'];
const PREGLED = /^#dan-\d{4}-\d{2}-\d{2}$/.test(location.hash);
const DAN = keyOf(new Date());
const cistiKljuc = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const oblikKljuca = s => cistiKljuc(s).replace(/(.{5})(?=.)/g, '$1-');

/* Pikselna vatrica (14×14). Ugašena je siva. */
const PLAMEN = '<svg class="plamen" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><rect x="7" y="0" width="1" height="1" fill="#1f1724"/><rect x="6" y="1" width="1" height="1" fill="#1f1724"/><rect x="7" y="1" width="1" height="1" fill="#c0392f"/><rect x="8" y="1" width="1" height="1" fill="#1f1724"/><rect x="6" y="2" width="1" height="1" fill="#1f1724"/><rect x="7" y="2" width="2" height="1" fill="#c0392f"/><rect x="9" y="2" width="1" height="1" fill="#1f1724"/><rect x="5" y="3" width="1" height="1" fill="#1f1724"/><rect x="6" y="3" width="3" height="1" fill="#c0392f"/><rect x="9" y="3" width="1" height="1" fill="#1f1724"/><rect x="2" y="4" width="1" height="1" fill="#1f1724"/><rect x="5" y="4" width="1" height="1" fill="#1f1724"/><rect x="6" y="4" width="1" height="1" fill="#c0392f"/><rect x="7" y="4" width="1" height="1" fill="#e8731f"/><rect x="8" y="4" width="2" height="1" fill="#c0392f"/><rect x="10" y="4" width="1" height="1" fill="#1f1724"/><rect x="1" y="5" width="1" height="1" fill="#1f1724"/><rect x="2" y="5" width="1" height="1" fill="#c0392f"/><rect x="3" y="5" width="1" height="1" fill="#1f1724"/><rect x="5" y="5" width="1" height="1" fill="#1f1724"/><rect x="6" y="5" width="1" height="1" fill="#c0392f"/><rect x="7" y="5" width="2" height="1" fill="#e8731f"/><rect x="9" y="5" width="1" height="1" fill="#c0392f"/><rect x="10" y="5" width="1" height="1" fill="#1f1724"/><rect x="1" y="6" width="1" height="1" fill="#1f1724"/><rect x="2" y="6" width="2" height="1" fill="#c0392f"/><rect x="4" y="6" width="2" height="1" fill="#1f1724"/><rect x="6" y="6" width="1" height="1" fill="#c0392f"/><rect x="7" y="6" width="3" height="1" fill="#e8731f"/><rect x="10" y="6" width="1" height="1" fill="#c0392f"/><rect x="11" y="6" width="1" height="1" fill="#1f1724"/><rect x="1" y="7" width="1" height="1" fill="#1f1724"/><rect x="2" y="7" width="4" height="1" fill="#c0392f"/><rect x="6" y="7" width="2" height="1" fill="#e8731f"/><rect x="8" y="7" width="1" height="1" fill="#f2b134"/><rect x="9" y="7" width="1" height="1" fill="#e8731f"/><rect x="10" y="7" width="2" height="1" fill="#c0392f"/><rect x="12" y="7" width="1" height="1" fill="#1f1724"/><rect x="1" y="8" width="1" height="1" fill="#1f1724"/><rect x="2" y="8" width="2" height="1" fill="#c0392f"/><rect x="4" y="8" width="3" height="1" fill="#e8731f"/><rect x="7" y="8" width="2" height="1" fill="#f2b134"/><rect x="9" y="8" width="2" height="1" fill="#e8731f"/><rect x="11" y="8" width="1" height="1" fill="#c0392f"/><rect x="12" y="8" width="1" height="1" fill="#1f1724"/><rect x="1" y="9" width="1" height="1" fill="#1f1724"/><rect x="2" y="9" width="1" height="1" fill="#c0392f"/><rect x="3" y="9" width="2" height="1" fill="#e8731f"/><rect x="5" y="9" width="3" height="1" fill="#f2b134"/><rect x="8" y="9" width="1" height="1" fill="#fff1b8"/><rect x="9" y="9" width="1" height="1" fill="#f2b134"/><rect x="10" y="9" width="1" height="1" fill="#e8731f"/><rect x="11" y="9" width="1" height="1" fill="#c0392f"/><rect x="12" y="9" width="1" height="1" fill="#1f1724"/><rect x="1" y="10" width="1" height="1" fill="#1f1724"/><rect x="2" y="10" width="1" height="1" fill="#c0392f"/><rect x="3" y="10" width="1" height="1" fill="#e8731f"/><rect x="4" y="10" width="2" height="1" fill="#f2b134"/><rect x="6" y="10" width="3" height="1" fill="#fff1b8"/><rect x="9" y="10" width="1" height="1" fill="#f2b134"/><rect x="10" y="10" width="2" height="1" fill="#e8731f"/><rect x="12" y="10" width="1" height="1" fill="#1f1724"/><rect x="2" y="11" width="1" height="1" fill="#1f1724"/><rect x="3" y="11" width="1" height="1" fill="#c0392f"/><rect x="4" y="11" width="1" height="1" fill="#e8731f"/><rect x="5" y="11" width="1" height="1" fill="#f2b134"/><rect x="6" y="11" width="3" height="1" fill="#fff1b8"/><rect x="9" y="11" width="1" height="1" fill="#f2b134"/><rect x="10" y="11" width="1" height="1" fill="#e8731f"/><rect x="11" y="11" width="1" height="1" fill="#1f1724"/><rect x="3" y="12" width="2" height="1" fill="#1f1724"/><rect x="5" y="12" width="1" height="1" fill="#e8731f"/><rect x="6" y="12" width="3" height="1" fill="#f2b134"/><rect x="9" y="12" width="1" height="1" fill="#e8731f"/><rect x="10" y="12" width="2" height="1" fill="#1f1724"/><rect x="5" y="13" width="5" height="1" fill="#1f1724"/></svg>';
const plamen = (gori, cls = '') => PLAMEN.replace('class="plamen"', `class="plamen${gori ? '' : ' ugasla'}${cls ? ' ' + cls : ''}"`);

/* ===== BAZA ===== */
function rpc(fn, args, ms = 9000) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), ms) : 0;
  return fetch(DB.url + '/rest/v1/rpc/' + fn, { method: 'POST', signal: ctl ? ctl.signal : undefined,
    headers: { apikey: DB.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: args || {} }) })
    .then(async x => {
      const txt = await x.text();
      let d = null; try { d = txt ? JSON.parse(txt) : null; } catch (e) { }
      if (x.ok) return d;
      const m = d && d.code === 'P0001' && d.message;
      const err = new Error(m || 'Baza trenutačno ne odgovara. Pokušaj malo poslije.');
      err.kljuc = !!(d && d.hint === 'kljuc');
      throw err;
    }, () => { throw new Error('Nema veze s bazom igre. Provjeri internet i pokušaj ponovno.'); })
    .finally(() => { if (t) clearTimeout(t); });
}

/* ===== VATRICE IZ PREGLEDNIKA ===== */
function dani() {
  const L = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), m = RE_DAN.exec(k || '');
      if (!m || m[1] > dayBack(DAN, -1)) continue;
      const v = store.get(k);
      if (v && v.phase === 'end' && Array.isArray(v.res)) L.push({ d: m[1], v });
    }
  } catch (e) { }
  return L.sort((a, b) => a.d.localeCompare(b.d));
}
function vatre() {
  const L = dani(), set = new Set(L.map(x => x.d));
  let niz = 0;
  for (let k = set.has(DAN) ? DAN : dayBack(DAN, 1); set.has(k); k = dayBack(k, 1)) niz++;
  let best = 0, run = 0, prev = null;
  L.forEach(({ d }) => { run = prev && Math.round((ut(d) - ut(prev)) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; });
  return { niz, danas: set.has(DAN), ukupno: L.length, najdulji: best, set };
}

/* ===== GUMB U ZAGLAVLJU ===== */
const btn = $('#vatraBtn');
function osvjeziGumb() {
  if (!btn) return;
  const v = vatre();
  btn.querySelector('.plamen').classList.toggle('ugasla', !v.danas);
  btn.querySelector('.n').textContent = v.niz;
  const t = `Vatrice: ${v.niz} ${jd(v.niz, 'dan', 'dana', 'dana')} zaredom${v.danas ? '' : ', današnja još nije upaljena'}${P ? '' : '. Profil hodočasnika'}`;
  btn.setAttribute('aria-label', t); btn.title = t;
  // nova kartica tjedna čeka: točkica na gumbu (i na izborniku)
  const nova = typeof novaKartica === 'function' && novaKartica();
  btn.classList.toggle('new', !!nova);
  if (nova) btn.setAttribute('aria-label', t + '. Stigla je nova kartica tjedna.');
}

/* ===== PROFIL ===== */
let P = store.get(PKEY);            // { kljuc, id, nadimak, kod } na ovom uređaju
if (P && (!P.kljuc || !P.id)) { P = null; store.del(PKEY); }
let MOJ = null, PRIJ = null;        // sažetak profila i prijatelji iz baze
let poziv = null;                   // { kod, profil } iz poveznice #prati-KOD
let tudjiKljuc = null;              // ključ iz poveznice #kljuc-… kad je na uređaju već drugi profil
let mozeOsvjeziti = () => false, mojaIgra = () => null, OD = null, pokrenuto = false;
const spremiP = () => { if (P) store.set(PKEY, P); else store.del(PKEY); };
const izgled = () => window.Ormar && Ormar.izgled ? Ormar.izgled() : {};
const ormarStanje = () => window.Ormar && Ormar.stanje ? Ormar.stanje() : null;

let sync = null;
function sinkroniziraj(prijava) {
  if (!P || PREGLED || !window.Veza) return Promise.resolve();
  if (sync) return sync;
  const ja = P;   // ako se igrač u međuvremenu odjavi ili prijavi drugim ključem, ovo usklađivanje staje
  sync = (async () => {
    /* Profil se veže na prijavu ovog uređaja; putove u profil upisuje poslužitelj, iz igara koje je sam presudio. */
    let prof = (await Veza.rpc('profil_povezi', { p: { kljuc: ja.kljuc, dan: DAN } })).profil;
    if (P !== ja) return;
    /* Usklađivanje dana ne smije zaustaviti vraćanje profila (ormar, nadimak, kod): ako padne, pokušat će se pri sljedećem otvaranju. */
    const vraceno = await Veza.uskladi(OD).catch(e => { if (window.console) console.warn('Hodočasnik: usklađivanje dana nije uspjelo', e); return []; });
    if (P !== ja) return;
    if (prijava && prof.ormar && window.Ormar && Ormar.vrati) Ormar.vrati(prof.ormar);
    else if (vraceno.length && window.Ormar && Ormar.osvjezi) Ormar.osvjezi();
    if (vraceno.length && window.Album) Album.osvjezi();
    const iz = izgled();
    if (!prof.ormar || JSON.stringify(iz) !== JSON.stringify(prof.izgled)) prof = (await rpc('profil_spremi', { kljuc: ja.kljuc, dan: DAN, izgled: iz, ormar: ormarStanje() })).profil;
    if (P !== ja) return;
    MOJ = prof; P.nadimak = prof.nadimak; P.kod = prof.kod; spremiP();
    osvjeziGumb();
    if (vraceno.includes(DAN) && mozeOsvjeziti()) { location.reload(); return; }
    if (!box.hidden) crtaj();
  })().catch(e => { if (e.kljuc && P === ja) odjavi('Ključ s ovog uređaja više ne vrijedi (možda je napravljen novi ključ ili je profil obrisan). Prijavi se novim ključem.'); else throw e; })
    .finally(() => { sync = null; });
  return sync;
}
/* Isti profil ima jedan dnevni put: ako je danas već započet na drugom uređaju, nastavlja se taj. Provjerava se kad je igra
   učitana i nakon prijave ključem (poveznica #kljuc-… može povezati profil i prije nego se igra učita). */
async function istiPut() {
  if (!P || PREGLED || !mojaIgra()) return;
  const d = await Veza.rpc('put_dana', { p_dan: DAN }).catch(() => null);
  if (d && mojaIgra() && d.igra !== mojaIgra() && mozeOsvjeziti()) location.reload();
}
let ormarT = 0;
function ormarPromijenjen() {
  if (!P || PREGLED) return;
  clearTimeout(ormarT);
  ormarT = setTimeout(() => { const ja = P; if (ja) rpc('profil_spremi', { kljuc: ja.kljuc, dan: DAN, izgled: izgled(), ormar: ormarStanje() }).then(r => { if (P === ja) MOJ = r.profil; }).catch(() => { }); }, 2500);
}
function odjavi(poruka) {
  if (P && window.Veza) Veza.rpc('profil_odvezi', {}).catch(() => { });   // sljedeći putovi s ovog uređaja više ne idu u taj profil
  clearTimeout(ormarT); P = null; MOJ = null; PRIJ = null; spremiP(); osvjeziGumb();
  stanje = { pogled: 'glavni', poruka };
  if (!box.hidden) crtaj();
}
async function prijavi(kljuc) {
  const k = cistiKljuc(kljuc);
  if (k.length !== 20) throw new Error('Ključ ima 20 znakova, npr. ABCDE-FGHJK-LMNPQ-RSTUV.');
  const r = await rpc('profil_ja', { kljuc: k, dan: DAN });
  P = { kljuc: oblikKljuca(k), id: r.profil.id, nadimak: r.profil.nadimak, kod: r.profil.kod }; spremiP();
  MOJ = r.profil;
  /* Ključ je prihvaćen i profil je već spremljen na uređaj. Greška u usklađivanju ne smije igraču javiti da prijava nije uspjela. */
  await sinkroniziraj(true).catch(e => { if (window.console) console.warn('Hodočasnik: usklađivanje nakon prijave nije uspjelo', e); });
  if (!P) throw new Error('Ključ nije prepoznat.');
  await istiPut();
  if (poziv && poziv.profil && poziv.profil.id !== P.id) await prati({ kod: poziv.kod }).catch(() => { });
  poziv = null;
}
async function napravi(nadimak, trazljiv) {
  const r = await rpc('profil_novi', { nadimak, trazljiv, dan: DAN, izgled: izgled(), ormar: ormarStanje() });
  P = { kljuc: r.kljuc, id: r.profil.id, nadimak: r.profil.nadimak, kod: r.profil.kod }; spremiP();
  MOJ = r.profil;
  await sinkroniziraj().catch(() => { });
  if (poziv) { await prati({ kod: poziv.kod }).catch(() => { }); poziv = null; }
  osvjeziGumb();
}
async function prati(a) {
  const r = await rpc('prati', Object.assign({ kljuc: P.kljuc, dan: DAN }, a));
  PRIJ = null;
  return r;
}
async function ucitajPrijatelje() {
  const ja = P, r = await rpc('prijatelji', { kljuc: ja.kljuc, dan: DAN });
  if (P !== ja) return r;
  MOJ = r.ja; PRIJ = r;
  return r;
}

/* ===== CRTEŽI ===== */
/* Avatar je Ghibli lik sprijeda. Vlastiti lik dolazi iz ormara, a prijateljev iz izgleda koji baza pamti (gh, od migracije
   izgled_ghibli); bez njega prijatelj je početni hodočasnik ili hodočasnica. Dok se slojevi ne učitaju, crta se stari mali lik. */
const POCETNI_SKIN = { m: 'm01_mladi_hodocasnik', z: 'z01_mlada_hodocasnica' };
function avatar(iz, w) {
  const c = document.createElement('canvas');
  try {
    const src = window.Scena.lik(Object.assign({ lik: 'm' }, iz || {}), 0);
    c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0);
  } catch (e) { c.width = c.height = 1; }
  c.className = 'olik'; c.style.width = w + 'px'; c.setAttribute('aria-hidden', 'true');
  const S = window.Scena, O = window.Ormar, sp = iz && iz.lik === 'z' ? 'z' : 'm', gh = iz && iz.gh && Array.isArray(iz.gh.i) && iz.gh.i.length ? iz.gh : null;
  // Ghibli lik iz ormara (faza 4), kao na putu. Izgled bez gh (spremljen prije novog ormara ili prije nego što ga je baza
  // počela pamtiti) crta se kao početni Ghibli hodočasnik ili hodočasnica, a ne više kao stari chibi.
  if (O && O.ghibli && O.ghSlika) { O.ghibli().then(() => {
    const izg = gh || (O.ghPocetni && O.ghPocetni(sp)); if (!izg) return;
    const src = O.ghSlika(sp, izg); if (!src) return;
    c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0);
    c.className = 'olik ochibi oghibli'; c.style.width = ''; c.dataset.gh = '1';
  }).catch(() => { }); return c; }
  if (S && S.likList && S.likovi) S.likovi().then(sl => {
    const lik = iz && iz.chibi && iz.chibi.odabir ? iz.chibi : sl.komplet(POCETNI_SKIN[iz && iz.lik === 'z' ? 'z' : 'm']);
    return lik && sl.slozi('A', lik);
  }).then(sh => {
    if (!sh) return;
    c.width = 64; c.height = 96; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(sh, 0, 0, 64, 96, 0, 0, 64, 96);
    c.className = 'olik ochibi'; c.style.width = '';
  }).catch(() => { });
  return c;
}
const avatarMjesto = (iz, velik) => `<span class="pav${velik ? ' velik' : ''}" data-iz="${esc(JSON.stringify(iz || {}))}"></span>`;
function nacrtajAvatare(el) {
  el.querySelectorAll('.pav[data-iz]').forEach(s => { let iz = {}; try { iz = JSON.parse(s.dataset.iz); } catch (e) { } s.replaceChildren(avatar(iz, s.classList.contains('golem') ? 110 : s.classList.contains('velik') ? 44 : 24)); });
  // u junaku profila Isus stoji uz hodočasnika, kao u igri
  const isus = el.querySelector('.pf-isus'), S = window.Scena;
  // Ghibli Isus sprijeda (likovi/put), u istom izrezu kao hodočasnik iz ormara, pa su iste visine
  const GJ = window.GhibliPut && GhibliPut.list('j');
  if (isus && GJ && GJ.anim.spr) {
    const c = document.createElement('canvas'), x0 = 70 - 48, y0 = 36; c.width = 120; c.height = 184; c.className = 'olik ochibi oghibli';
    c.getContext('2d').drawImage(GJ.c, GJ.anim.spr[0] * 160 + x0, y0, 120, 184, 0, 0, 120, 184);
    isus.replaceChildren(c); return;
  }
  if (isus && S && S.likovi) S.likovi().then(sl => sl.slozi('A', sl.komplet('isus'))).then(sh => {
    if (!sh || !isus.isConnected) return;
    const c = document.createElement('canvas'); c.width = 64; c.height = 96; c.className = 'olik ochibi';
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(sh, 0, 0, 64, 96, 0, 0, 64, 96);
    isus.replaceChildren(c);
  }).catch(() => { });
}
function danasTekst(x) {
  if (x.danas != null) return `danas ${x.danas} km`;
  return rodZa(x.izgled && x.izgled.lik, 'danas još nije [krenuo|krenula]');
}
async function kopiraj(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch (e) { return false; }
}
const poveznica = (vrsta, v) => `${location.origin}${location.pathname}#${vrsta}-${v}`;

/* ===== PLOČA ===== */
const box = $('#profil');
let stanje = { pogled: 'glavni' }, zadnjiFokus = null;
function poruka(t, greska) { const m = $('#pMsg'); if (m) { m.textContent = t || ''; m.classList.toggle('err', !!greska); } }
function zauzet(gumb, on) { if (gumb) { gumb.disabled = on; gumb.setAttribute('aria-busy', on); } }

/* ===== PROFIL KAO NA DUOLINGU: junak, graf, pregled, rekordi, postignuća ===== */
const PG = () => window.Postignuca;
const lokalniDani = () => dani().map(({ d, v }) => ({ d, km: v.km || 0, sat: v.sat, res: v.res }));
const tudjiDani = x => (x && x.dani || []).map(d => ({ d: d.dan, km: d.km || 0, sat: d.sat, res: d.res || [] }));
const mojLik = () => (izgled().lik === 'z' ? 'z' : 'm');
const datum = d => d ? `${Number(d.slice(8))}. ${Number(d.slice(5, 7))}. ${d.slice(0, 4)}.` : '';
const kratkiDatum = d => d ? `${Number(d.slice(8))}. ${Number(d.slice(5, 7))}.` : '';
const KRIZIC = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="3"/></svg>';
const STRELICA = '<svg width="20" height="18" viewBox="0 0 20 18" aria-hidden="true"><path d="M9 2L2 9l7 7M2 9h16" fill="none" stroke="currentColor" stroke-width="3"/></svg>';

function junakHTML(iz, km, tudji) {
  const z = PG().zonaZa(km || 0);
  const boje = `--pfg:${z.gr || '#b4b296'};--pfh:${z.hill || '#6a8460'};--pff:${z.far || '#8b9a88'}`;
  const lijevo = tudji ? `<button class="pf-ik" type="button" data-a="natrag" aria-label="Natrag na moj profil">${STRELICA}</button>`
    : `<button class="pf-ik" id="pX" type="button" aria-label="Zatvori profil">${KRIZIC}</button>`;
  const desno = tudji ? '<span class="pf-ik prazno" aria-hidden="true"></span>' : '<button class="btn gold mali" type="button" data-a="ormar">Ormar</button>';
  const P0 = window.Scena && Scena.pozadina ? Scena.pozadina(km || 0) : null;   // naslikana slika mjesta gdje je igrač
  const poz = P0 ? `;--poz:url('${P0.src}')` : '';
  return `<div class="pf-junak${P0 ? ' poz' : ''}" style="${boje}${poz}"><div class="pf-traka">${lijevo}<span class="pf-zona">${esc(z.n)}${z.d ? ` · ${esc(z.d)}` : ''}</span>${desno}</div>
    <div class="pf-tlo" aria-hidden="true"></div><span class="pav golem" data-iz="${esc(JSON.stringify(iz || {}))}"></span><span class="pf-isus" aria-hidden="true"></span></div>`;
}
function zastaveHTML(km) {
  const z = PG().zemlje(km), pok = z.vidjene.slice(0, 3), vise = z.vidjene.length - pok.length;
  return `<div class="pf-stat"><div class="pf-zast">${pok.map(x => `<span class="zast zast-${x.k}" title="${esc(x.n)}"></span>`).join('')}${vise > 0 ? `<b>+${vise}</b>` : ''}${pok.length < 3 && z.vidjene.length < z.ukupno ? '<span class="zast zast-nema" title="Sljedeća zemlja"></span>' : ''}</div>
    <span>${z.vidjene.length} od ${z.ukupno} ${jd(z.ukupno, 'zemlje', 'zemlje', 'zemalja')}</span></div>`;
}
/* Sveci iz albuma (na svom profilu, umjesto zemalja): aureola s križem za svakog skupljenog sveca, siva za sljedećeg */
const AUR = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.4" fill="none" stroke="currentColor" stroke-width="2"/><rect x="8" y="4" width="2" height="10" fill="currentColor"/><rect x="5" y="7" width="8" height="2" fill="currentColor"/></svg>';
function sveciHTML() {
  const A = window.Album && Album.stanje ? Album.stanje() : null, n = A ? A.sveci : 0, uk = window.Album && Album.SV ? Album.SV.length : 10;
  const lit = Math.min(3, n), ik = Array.from({ length: lit + (n < uk && lit < 3 ? 1 : 0) || 1 }, (_, i) => `<span class="pf-sv${i < lit ? ' on' : ''}">${AUR}</span>`).join('');
  return `<div class="pf-stat"><div class="pf-zast">${ik}${n > 3 ? `<b>+${n - 3}</b>` : ''}</div><span>${n} od ${uk} svetaca</span></div>`;
}
function imeHTML(o) {
  return `<div class="pf-pad"><h2 class="pf-ime" id="pT">${esc(o.ime)}</h2><p class="pf-pod">${esc(o.pod)}</p>
    <div class="pf-stats">${o.sveci ? sveciHTML() : zastaveHTML(o.km)}${o.stat.map(([n, t]) => `<div class="pf-stat"><b>${PG().broj(n)}</b><span>${t}</span></div>`).join('')}</div>
    ${o.gumbi ? `<div class="pf-gumbi">${o.gumbi}</div>` : ''}</div>`;
}
/* Tjedni graf: km po danu. Na tuđem profilu prijateljeva linija je puna, a tvoja isprekidana. */
function grafHTML(t, t2, ime2) {
  const X = i => 42 + i * (270 / 6), Y = km => 140 - Math.min(1200, km || 0) / 10, f = n => n.toFixed(1);
  const dan = d => KRATKO[new Date(ut(d)).getUTCDay()];
  const glavni = t2 || t, cls = t2 ? 'l2' : 'l1';
  const naj = glavni.reduce((m, x, i) => (x.km || 0) > (glavni[m].km || 0) ? i : m, 0);
  const crta = (T, c) => `<polyline class="pf-${c}" points="${T.map((x, i) => `${f(X(i))},${f(Y(x.km))}`).join(' ')}"/>`;
  const tocke = (T, c) => T.map((x, i) => `<circle class="pf-t${c}${x.km === null ? ' prazna' : ''}${i === 6 ? ' danas' : ''}" cx="${f(X(i))}" cy="${f(Y(x.km))}" r="${i === 6 ? 6.5 : 4.5}"><title>${dan(x.d)} ${kratkiDatum(x.d)}: ${x.km === null ? 'bez puta' : x.km + ' km'}</title></circle>`).join('');
  const zbr = T => T.reduce((s, x) => s + (x.km || 0), 0);
  const opis = (t2 ? `${ime2}: ${glavni.map(x => x.km || 0).join(', ')}; ti: ` : 'Kilometri po danu, zadnjih 7 dana: ') + t.map(x => x.km || 0).join(', ');
  return `<section class="pf-sek"><h3 class="pf-h">${t2 ? 'Ovaj tjedan' : 'Tjedni napredak'} <small>km po danu</small></h3><div class="pf-kut pf-graf">
    <svg viewBox="0 0 330 172" role="img" aria-label="${esc(opis)}">
      <g class="pf-mreza"><path d="M36 20H318M36 60H318M36 100H318"/><path class="nula" d="M36 140H318"/></g>
      <g class="pf-os"><text x="28" y="24">1200</text><text x="28" y="64">800</text><text x="28" y="104">400</text><text x="28" y="144">0</text></g>
      ${t2 ? crta(t, 'l1 isprek') : ''}${crta(glavni, cls)}${tocke(glavni, cls === 'l2' ? '2' : '1')}
      ${glavni[naj].km ? `<text class="pf-vr" x="${f(X(naj))}" y="${f(Y(glavni[naj].km) - 12)}">${glavni[naj].km}</text>` : ''}
      <g class="pf-dani">${glavni.map((x, i) => `<text x="${f(X(i))}" y="164"${i === 6 ? ' class="danas"' : ''}>${dan(x.d)}</text>`).join('')}</g>
    </svg>
    <div class="pf-leg">${t2 ? `<div><span><i class="l2"></i>${esc(ime2)}</span><b class="c2">${PG().broj(zbr(t2))} km</b></div>` : ''}<div><span><i class="l1${t2 ? ' tanka' : ''}"></i>Ti</span><b>${PG().broj(zbr(t))} km</b></div></div>
  </div></section>`;
}
const IK_KRIZ = '<svg class="pf-pik" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true"><path d="M6 0h2v3h3v2H8v9H6V5H3V3h3z" fill="#f2b134"/></svg>';
const IK_TITULA = '<svg class="pf-pik" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 1h10v6l-1 2-2 2-2 2-2-2-2-2-1-2z" fill="#5fd6bb"/><path d="M5 4h4v3H5z" fill="#1f1724"/></svg>';
const IK_PUT = '<svg class="pf-pik" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 12h12v2H1zM3 4h2v8H3zM9 4h2v8H9zM2 2h10v2H2zM6 1h2v1H6z" fill="#bfd6e0"/></svg>';
function pregledHTML(s, tit) {
  const G = PG().GOAL, pct = Math.round(((s.ukupno % G) / G) * 100), n = s.hodocasca + 1;
  const pl = (b, t, ik, cl) => `<div class="pf-kut pf-pl">${ik}<div><b${cl ? ` class="${cl}"` : String(b).length > 11 ? ' class="dug"' : ''}>${b}</b><span>${t}</span></div></div>`;
  return `<section class="pf-sek"><h3 class="pf-h">Pregled</h3><div class="pf-mreza2">
    ${pl(s.niz, `${jd(s.niz, 'dan', 'dana', 'dana')} zaredom`, plamen(s.niz > 0, 'pf-pik'))}
    ${pl(s.hodocasca, `${jd(s.hodocasca, 'hodočašće', 'hodočašća', 'hodočašća')} do Jeruzalema`, IK_KRIZ)}
    ${pl(esc(tit), 'titula tjedna', IK_TITULA, 'tit')}
    ${pl(PG().broj(s.ukupno), 'km ukupno', IK_PUT)}</div>
    <div class="pf-kut pf-do"><div><span>Do ${n}. Jeruzalema</span><b>još ${PG().broj(s.doSljedeceg)} km</b></div><div class="pf-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Napredak do sljedećeg Jeruzalema"><i style="width:${pct}%"></i></div></div></section>`;
}
function rekordiHTML(s) {
  const st = s.najdalje.km ? PG().postajaZa(s.najdalje.km) : null;
  const k = (b, cls, t, d) => `<div class="pf-rek"><b class="${cls}">${b}</b><span>${t}</span><small>${d || '—'}</small></div>`;
  return `<section class="pf-sek"><h3 class="pf-h">Osobni rekordi</h3><div class="pf-rekordi">
    ${k(s.najdulji.n, 'r1', 'Najdulji niz', datum(s.najdulji.d))}
    ${k(PG().broj(s.najdalje.km), 'r2', 'Najdalje u danu', s.najdalje.d ? `${kratkiDatum(s.najdalje.d)}${st ? ` · ${esc(st.n)}` : ''}` : '')}
    ${k(s.jetDan.n, 'r3', 'Mlažnjaka u danu', datum(s.jetDan.d))}</div></section>`;
}
const znacka = n => `<span class="pf-oct${n.otkljucano ? '' : ' zak'}" style="--b:${n.boja}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${n.ik}"/></svg></span>`;
function nagradePregledHTML(L) {
  const top = L.slice().sort((a, b) => b.razina - a.razina || b.pct - a.pct).slice(0, 3);
  return `<section class="pf-sek"><div class="pf-hred"><h3 class="pf-h">Postignuća</h3><button class="pf-link" type="button" data-a="postignuca">Sva →</button></div>
    <div class="pf-nag3">${top.map(n => `<div class="pf-nag">${znacka(n)}<b>${esc(n.ime)}</b><span>${n.razina ? `razina ${n.razina} od ${n.max}` : 'zaključano'}</span></div>`).join('')}</div></section>`;
}
function nagradeHTML(L) {
  return `<section class="pf-sek"><h3 class="pf-h">Nagrade</h3><ul class="pf-nagrade">${L.map(n => `<li class="pf-nag">${znacka(n)}<b>${esc(n.ime)}</b><small>${esc(n.opis)}</small>
    <span class="raz">${n.razina ? `razina ${n.razina} od ${n.max}` : 'zaključano'}</span><span class="pf-bar mali" aria-hidden="true"><i style="width:${n.pct}%"></i></span><small class="nap">${esc(n.napredak)}</small></li>`).join('')}</ul>
    <p class="pf-nap">Svaka nova razina dolazi iz istih brojki kao i ormar: munje, odgovori iz prve, mlažnjaci i istraživanja.</p></section>`;
}
/* Brojke za profil: vlastiti iz preglednika, prijateljev iz baze. */
function mojeBrojke() {
  const L = lokalniDani(), uz = PRIJ ? PRIJ.pratim.filter(x => x.prati_mene).length : 0;
  const s = PG().zbroj(L, DAN, { uzajamnih: uz }), t = PG().tjedan(L, DAN), lik = mojLik();
  const zadnji = L.find(x => x.d === DAN) || L[L.length - 1];
  return { L, s, t, lik, km: zadnji ? zadnji.km : 0, tit: PG().titula(t, lik), nag: PG().nagrade(s, lik) };
}
function tudjeBrojke(x) {
  const L = tudjiDani(x), lik = x.izgled && x.izgled.lik === 'z' ? 'z' : 'm';
  const s = PG().zbroj(L, DAN, { uzajamnih: x.uzajamnih || 0 }), t = PG().tjedan(L, DAN);
  const zadnji = L.find(d => d.d === DAN) || L[L.length - 1];
  return { L, s, t, lik, km: zadnji ? zadnji.km : 0, tit: PG().titula(t, lik), nag: PG().nagrade(s, lik) };
}
/* ===== KARTICA HODOČASNIKA (kartica.js): profil je kartica s ocjenom, okvirom i šest vrijednosti ===== */
const KT = () => window.Kartica;
const KDRUSTVO = 'hodocasnik2:kartica-drustvo', KVIDJENA = 'hodocasnik2:kartica-vidjena';
const H = { esc, plamen, jd, datum, kratkiDatum, broj: n => PG().broj(n) };
/* Zajedništvo: uzajamni prijatelji i najdulja trenutna zajednička vatrica. Prijatelji dolaze iz baze tek nakon otvaranja,
   pa se zadnje poznato stanje pamti na uređaju, da ocjena ne skače dok se učitavaju. */
function mojeDrustvo() {
  if (PRIJ) {
    const uz = PRIJ.pratim.filter(x => x.prati_mene);
    const d = { uzajamnih: uz.length, zajedno: uz.reduce((m, x) => Math.max(m, x.zajedno ? +x.zajedno.niz || 0 : 0), 0) };
    store.set(KDRUSTVO, d); return d;
  }
  return P ? store.get(KDRUSTVO) || { uzajamnih: 0, zajedno: 0 } : { uzajamnih: 0, zajedno: 0 };
}
const mojaKartica = () => KT().stanje(lokalniDani(), DAN, mojeDrustvo(), vatre().danas);
/* Kartica tjedna koju igrač još nije vidio (za nedjeljno slavlje i točkicu na gumbu). */
function novaKartica() {
  if (!KT() || PREGLED) return null;
  const t = KT().zadnjaNedjelja(lokalniDani(), DAN, vatre().danas);
  return t && store.get(KVIDJENA) !== t ? t : null;
}
const uputa = () => stanje.okrenuta ? 'Dodirni za lice kartice' : 'Dodirni karticu: vrijednosti uživo';
function karticaScenaHTML(st, o, km, tudji) {
  const P0 = window.Scena && Scena.pozadina ? Scena.pozadina(km || 0) : null;
  const lijevo = tudji ? `<button class="pf-ik" type="button" data-a="natrag" aria-label="Natrag na moj profil">${STRELICA}</button>`
    : `<button class="pf-ik" id="pX" type="button" aria-label="Zatvori profil">${KRIZIC}</button>`;
  const desno = tudji ? '<span class="pf-ik prazno" aria-hidden="true"></span>' : '<button class="btn gold mali" type="button" data-a="ormar">Ormar</button>';
  const lice = Object.assign({ poz: P0 ? P0.src : null, gumb: !tudji && st.rodjena }, o);
  return `<div class="kt-vrh"><div class="pf-traka">${lijevo}<span class="kt-natpis">${tudji ? 'KARTICA SUPUTNIKA' : 'KARTICA HODOČASNIKA'}</span>${desno}</div>
    <div class="kt-scena">${stanje.okrenuta && !tudji && st.rodjena ? KT().nalicjeHTML(st, H, lokalniDani().find(x => x.d === DAN)) : KT().liceHTML(st, lice, H)}</div>
    ${!tudji && st.rodjena ? `<p class="kt-savjet" id="ktUputa">${uputa()}</p>` : ''}</div>`;
}
/* Šest pločica statistike ispod kartice (sve brojke su u pogledu Statistika). */
function ploceHTML(b) {
  const K = KT().brojke(b.L), A = window.Album && Album.stanje ? Album.stanje() : null, SVu = window.Album && Album.SV ? Album.SV.length : 10;
  const pl = (n, t, zl) => `<div class="kt-pl"><b${zl ? ' class="zl"' : ''}>${n}</b><span>${t}</span></div>`;
  return `<section class="pf-sek"><div class="pf-hred"><h3 class="pf-h">Statistika</h3><button class="pf-link" type="button" data-a="kt-statistika">Sve brojke ›</button></div>
    <div class="kt-ploce">${pl(PG().broj(b.s.ukupno), 'km ukupno', true)}${pl(b.s.hodocasca, jd(b.s.hodocasca, 'hodočašće', 'hodočašća', 'hodočašća'))}${pl(b.s.dani, jd(b.s.dani, 'vatrica', 'vatrice', 'vatrica'))}
    ${pl(`${K.pitanja ? Math.round(K.izPrve / K.pitanja * 100) : 0} %`, 'točno iz prve')}${pl(PG().broj(b.s.najdalje.km), 'km rekord')}${pl(`${A ? A.sveci : 0} / ${SVu}`, 'svetaca')}</div></section>`;
}
function mojProfilHTML() {
  const b = mojeBrojke(), iz = Object.assign({}, MOJ && MOJ.izgled, izgled()), ime = P ? P.nadimak : rod('[Hodočasnik|Hodočasnica]');
  if (!KT()) return junakHTML(iz, b.km) + imeHTML({ ime, pod: b.s.prvi ? `na putu od ${datum(b.s.prvi)}` : 'put tek počinje', km: b.s.najdalje.km, stat: [], sveci: true })
    + grafHTML(b.t) + pregledHTML(b.s, b.tit) + rekordiHTML(b.s) + nagradePregledHTML(b.nag) + `<div class="pf-pad pf-dno">${P ? prijateljiHTML() : bezProfilaHTML()}</div>`;
  const st = mojaKartica();
  const info = [P ? `Kod ${esc(P.kod || '…')}` : '', b.s.prvi ? `na putu od ${datum(b.s.prvi)}` : 'put tek počinje'].filter(Boolean).join(' · ');
  const pr = P ? `<div class="kt-pratnja"><span><b>${PG().broj(MOJ ? MOJ.pratim : 0)}</b> pratiš</span><span><b>${PG().broj(MOJ ? MOJ.prate_me : 0)}</b> prate te</span></div>` : '';
  const gumbi = P ? '<div class="pf-gumbi"><button class="btn gold" type="button" data-a="dijeli">Pozovi prijatelje</button><button class="btn line" type="button" data-a="dodaj">Dodaj prijatelja</button></div>' : '';
  const dva = st.rodjena ? `<div class="kt-dva"><button class="btn gold" type="button" data-a="kartica-dijeli">Podijeli karticu</button><button class="btn" type="button" data-a="kt-racun">Kako se računa?</button></div>` : '';
  return karticaScenaHTML(st, { ime, iz, niz: vatre().niz }, b.km)
    + `<div class="pf-pad kt-info"><h2 class="pf-ime kt-sr" id="pT">${esc(ime)}</h2><p class="pf-pod">${info}</p>${pr}${gumbi}
      <p class="omsg" id="pMsg" role="status" aria-live="polite"></p>${pozivHTML()}</div>`
    + (st.rodjena ? `<section class="pf-sek">${KT().sljedeciHTML(st, H)}</section>` : '')
    + ploceHTML(b) + (dva ? `<div class="pf-pad">${dva}</div>` : '')
    + nagradePregledHTML(b.nag)
    + `<div class="pf-pad pf-dno">${P ? prijateljiHTML() : bezProfilaHTML()}</div>`;
}
function karticaPogledHTML(pogled) {
  const st = mojaKartica();
  if (pogled === 'kt-racun') return KT().racunHTML(st, H);
  if (pogled === 'kt-napredak') return KT().napredakHTML(st, H);
  if (pogled === 'kt-statistika') { const b = mojeBrojke(); return KT().statistikaHTML(b.L, b.s, H, { graf: grafHTML(b.t), rekordi: rekordiHTML(b.s), pregled: pregledHTML(b.s, b.tit) }); }
  if (pogled === 'kt-nova' && st.zadnja) {
    store.set(KVIDJENA, st.zadnja.d); osvjeziGumb();
    const b = mojeBrojke(), iz = Object.assign({}, MOJ && MOJ.izgled, izgled()), P0 = window.Scena && Scena.pozadina ? Scena.pozadina(b.km || 0) : null;
    return KT().novaHTML(st, { ime: P ? P.nadimak : rod('[Hodočasnik|Hodočasnica]'), iz, niz: vatre().niz, poz: P0 ? P0.src : null }, H) + '<p class="omsg kt-msg" id="pMsg" role="status" aria-live="polite"></p>';
  }
  return null;
}
/* Okretanje kartice: pola okreta, zamjena lica, pola okreta natrag. */
function okreni() {
  const sc = box.querySelector('.kt-scena'); if (!sc) return;
  stanje.okrenuta = !stanje.okrenuta;
  const zamijeni = () => {
    const st = mojaKartica(), b = mojeBrojke(), iz = Object.assign({}, MOJ && MOJ.izgled, izgled()), P0 = window.Scena && Scena.pozadina ? Scena.pozadina(b.km || 0) : null;
    sc.innerHTML = stanje.okrenuta ? KT().nalicjeHTML(st, H, lokalniDani().find(x => x.d === DAN))
      : KT().liceHTML(st, { ime: P ? P.nadimak : rod('[Hodočasnik|Hodočasnica]'), iz, niz: vatre().niz, poz: P0 ? P0.src : null, gumb: true }, H);
    nacrtajAvatare(sc);
    const k = sc.querySelector('[data-a]'); k.onclick = () => akcija('okreni', k); k.focus({ preventScroll: true });
    const u = box.querySelector('#ktUputa'); if (u) u.textContent = uputa();
    if (!reduce) { k.classList.add('kt-unu'); k.addEventListener('animationend', () => k.classList.remove('kt-unu'), { once: true }); }
  };
  const k = sc.querySelector('.kt-kartica');
  if (reduce || !k) { zamijeni(); return; }
  k.classList.add('kt-van'); k.addEventListener('animationend', zamijeni, { once: true });
}
async function dijeliKarticu(a) {
  const st = mojaKartica(), izazov = a === 'kartica-izazov', url = P && P.kod ? poveznica('prati', P.kod) : location.origin + location.pathname;
  const tekst = KT().tekst(st, izazov) + (izazov && P && P.kod ? ` Moj kod: ${P.kod}` : '');
  if (a === 'kartica-wa') { window.open(`https://wa.me/?text=${encodeURIComponent(`${tekst}\n${url}`)}`, '_blank', 'noopener'); return; }
  if (a !== 'kartica-kopiraj' && navigator.share) { try { await navigator.share({ title: 'Hodočasnik', text: tekst, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  poruka(await kopiraj(`${tekst}\n${url}`) ? 'Kartica je kopirana. Zalijepi je prijateljima.' : `Pošalji prijateljima ovu poveznicu: ${url}`);
}
function tudjiProfilHTML() {
  const x = stanje.prijatelj;
  if (!x) return `<div class="pf-pad pf-vrh"><button class="pf-ik" type="button" data-a="natrag" aria-label="Natrag na moj profil">${STRELICA}</button><h2 class="pf-ime" id="pT">Profil</h2></div>
    <div class="pf-pad"><p class="omsg" id="pMsg" role="status" aria-live="polite"></p><p class="ref">${stanje.greskaP ? esc(stanje.greskaP) : 'Učitavam profil…'}</p></div>`;
  const b = tudjeBrojke(x), ja = mojeBrojke(), zena = b.lik === 'z';
  const gumbi = x.ja_pratim
    ? `<button class="btn line pf-pratis" type="button" data-a="prestani" data-id="${esc(x.id)}"><svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true"><path d="M1 7l5 5L15 2" fill="none" stroke="currentColor" stroke-width="3"/></svg>Pratiš</button>`
    : `<button class="btn gold" type="button" data-a="zaprati" data-id="${esc(x.id)}">${x.prati_mene ? 'Zaprati i ti' : 'Zaprati'}</button>`;
  /* Prijateljeva kartica iz njegovih dana. Za zajedništvo baza daje uzajamne prijatelje i zajedničku vatricu s tobom. */
  const moj = PRIJ && PRIJ.pratim.find(y => y.id === x.id), zaj = moj && moj.zajedno ? +moj.zajedno.niz || 0 : 0;
  const vrh = KT() ? karticaScenaHTML(KT().stanje(b.L, DAN, { uzajamnih: x.uzajamnih || 0, zajedno: zaj }, b.L.some(d => d.d === DAN)), { ime: x.nadimak, iz: x.izgled, niz: b.s.niz }, b.km, true)
    : junakHTML(x.izgled, b.km, true);
  return vrh
    + imeHTML({ ime: x.nadimak, pod: b.s.prvi ? `na putu od ${datum(b.s.prvi)}` : 'put tek počinje', km: b.s.najdalje.km, stat: [[x.pratim || 0, 'Prati'], [x.prate_me || 0, zena ? 'Prate je' : 'Prate ga']], gumbi })
    + `<div class="pf-pad"><p class="omsg" id="pMsg" role="status" aria-live="polite"></p>${x.prati_mene ? `<p class="pf-nap">${esc(x.nadimak)} prati tebe.</p>` : ''}</div>`
    + grafHTML(ja.t, b.t, x.nadimak) + pregledHTML(b.s, b.tit) + rekordiHTML(b.s) + nagradePregledHTML(b.nag);
}
function postignucaHTML() {
  const x = stanje.od, b = x ? tudjeBrojke(x) : mojeBrojke(), ime = x ? x.nadimak : (P ? P.nadimak : rod('[Hodočasnik|Hodočasnica]'));
  const n = b.nag.filter(y => y.otkljucano).length;
  return `<div class="pf-pad pf-vrh"><button class="pf-ik" type="button" data-a="natrag-nagrade" aria-label="Natrag na profil">${STRELICA}</button>
    <div><h2 class="pf-ime" id="pT">Postignuća</h2><p class="pf-pod">${esc(ime)} · ${n} od ${b.nag.length} otključano</p></div></div>
    ${rekordiHTML(b.s)}${nagradeHTML(b.nag)}`;
}

function pozivHTML() {
  if (!poziv || !poziv.profil) return '';
  const x = poziv.profil;
  if (P && x.id === P.id) return `<div class="ppoziv"><p>Ovo je tvoja poveznica za praćenje. Pošalji je prijateljima.</p></div>`;
  return `<div class="ppoziv in">${avatarMjesto(x.izgled, true)}<div><b>${esc(x.nadimak)}</b><span>poziva te na put · ${plamen(true, 'mali')} ${x.niz} ${jd(x.niz, 'dan', 'dana', 'dana')} zaredom</span></div>
    ${P ? `<button class="btn gold" type="button" data-a="poziv-prati">Zaprati</button>` : `<span class="ref">Za praćenje napravi profil ispod.</span>`}</div>`;
}
function bezProfilaHTML() {
  return `<h3 class="oh3">Profil hodočasnika</h3>
    <p>Napravi profil i tvoj put ostaje spremljen: igraj na mobitelu i na računalu, prati prijatelje i gledaj njihove vatrice. Ne trebaš e-poštu ni lozinku, samo nadimak.</p>
    <form class="pform" id="pNovi" autocomplete="off">
      <label class="plbl" for="pNad">Nadimak</label>
      <div class="prow"><input type="text" id="pNad" maxlength="20" placeholder="npr. Mali Zakej" autocapitalize="words" spellcheck="false"><button class="btn gold" type="submit">Napravi profil</button></div>
      <label class="pchk"><input type="checkbox" id="pTraz"> Drugi me smiju pronaći po nadimku</label>
      <p class="ref">Nadimak vide oni koji te prate. Ne upisuj puno ime i prezime.</p>
    </form>
    <details class="pkljuc"${stanje.kljucOtvoren ? ' open' : ''}><summary>Već imam ključ hodočasnika</summary>
      <form class="pform" id="pPrijava" autocomplete="off"><div class="prow"><input type="text" id="pKljuc" placeholder="ABCDE-FGHJK-LMNPQ-RSTUV" autocapitalize="characters" spellcheck="false" aria-label="Ključ hodočasnika"><button class="btn" type="submit">Prijavi se</button></div></form>
    </details>`;
}
function redHTML(x, k, ja) {
  const lice = `${avatarMjesto(ja ? Object.assign({}, x.izgled, izgled()) : x.izgled)}
    <span class="pime"><b>${esc(x.nadimak)}${ja ? ' <small>(ti)</small>' : ''}</b><small>${plamen(x.niz > 0 && x.danas != null, 'mali')} ${x.niz} · ${esc(danasTekst(x))}</small></span>`;
  return `<li class="pred${ja ? ' ja' : ''}"><span class="prk">${k + 1}.</span>${ja ? `<span class="pred-lice">${lice}</span>` : `<button class="pred-lice" type="button" data-a="profil" data-id="${esc(x.id)}" aria-label="Profil: ${esc(x.nadimak)}">${lice}</button>`}
    <span class="pkm">${PG().broj(x.tjedan)} km</span>
    ${ja ? '' : `<button class="px-ne" type="button" data-a="ne-prati" data-id="${esc(x.id)}" aria-label="Prestani pratiti: ${esc(x.nadimak)}" title="Prestani pratiti">×</button>`}</li>`;
}
function prijateljiHTML() {
  const p = PRIJ, ja = MOJ || { nadimak: P.nadimak, kod: P.kod, izgled: izgled(), niz: 0, danas: null, tjedan: 0 };
  let lista = '<p class="ref">Učitavam prijatelje…</p>';
  if (p) {
    const svi = [Object.assign({}, p.ja, { _ja: true }), ...p.pratim].sort((a, b) => b.tjedan - a.tjedan || b.niz - a.niz || (a._ja ? -1 : 1));
    lista = `<ol class="plista">${svi.map((x, k) => redHTML(x, k, x._ja)).join('')}</ol>`
      + (p.pratim.length ? '' : '<p class="ref">Još nikoga ne pratiš. Pošalji prijateljima svoj kod ili upiši njihov.</p>');
  }
  const prate = p && p.prate_me.length ? `<h3 class="pf-h">Prate te</h3><ul class="plista prate">${p.prate_me.map(x => `<li class="pred">${avatarMjesto(x.izgled)}
      <span class="pime"><b>${esc(x.nadimak)}</b><small>${plamen(x.niz > 0 && x.danas != null, 'mali')} ${x.niz} · ${esc(danasTekst(x))}</small></span>
      <span class="pgumbi">${x.pratim ? '<span class="ref">pratiš</span>' : `<button class="btn line mali" type="button" data-a="prati-id" data-id="${esc(x.id)}">Zaprati i ti</button>`}
      <button class="skip" type="button" data-a="ukloni" data-id="${esc(x.id)}" aria-label="Ukloni pratitelja: ${esc(x.nadimak)}">Ukloni</button></span></li>`).join('')}</ul>` : '';
  const nadjeni = stanje.nadjeni ? (stanje.nadjeni.length ? `<ul class="plista nadjeni">${stanje.nadjeni.map(x => `<li class="pred">${avatarMjesto(x.izgled)}
      <span class="pime"><b>${esc(x.nadimak)}</b><small>${plamen(x.niz > 0 && x.danas != null, 'mali')} ${x.niz} ${jd(x.niz, 'dan', 'dana', 'dana')} zaredom</small></span>
      <span class="pgumbi">${x.pratim ? '<span class="ref">pratiš</span>' : `<button class="btn gold mali" type="button" data-a="prati-id" data-id="${esc(x.id)}">Zaprati</button>`}</span></li>`).join('')}</ul>`
    : '<p class="ref">Nitko s tim nadimkom ne dopušta pretragu. Zamoli prijatelja za kod.</p>') : '';
  return `<h3 class="pf-h">Prijatelji <small>km u zadnjih 7 dana</small></h3>${lista}
    <h3 class="pf-h" id="pfZaprati">Zaprati</h3>
    <form class="pform" id="pTrazi" autocomplete="off"><div class="prow"><input type="text" id="pQ" placeholder="Kod ili nadimak" spellcheck="false" aria-label="Kod ili nadimak hodočasnika"><button class="btn" type="submit">Traži</button></div></form>
    ${nadjeni}${prate}
    <details class="ppost"${stanje.postOtvoren ? ' open' : ''}><summary>Postavke profila</summary>
      <form class="pform" id="pIme" autocomplete="off"><label class="plbl" for="pNad2">Nadimak</label>
        <div class="prow"><input type="text" id="pNad2" maxlength="20" value="${esc(ja.nadimak)}" spellcheck="false"><button class="btn line" type="submit">Spremi</button></div></form>
      <label class="pchk"><input type="checkbox" id="pTraz2"${MOJ && MOJ.trazljiv ? ' checked' : ''}> Drugi me smiju pronaći po nadimku</label>
      <h4>Ključ hodočasnika</h4>
      <p class="ref">Ključem vraćaš profil na drugom uređaju. Tko ima tvoj ključ, ulazi u tvoj profil, pa ga ne šalji drugima.</p>
      <div class="row"><button class="btn line" type="button" data-a="pokazi-kljuc">Prikaži ključ</button><button class="btn line" type="button" data-a="novi-kljuc">Napravi novi ključ</button></div>
      <div class="row"><button class="btn line" type="button" data-a="odjava">Odjavi se s ovog uređaja</button><button class="btn line opasno" type="button" data-a="obrisi">Obriši profil</button></div>
    </details>
    <p class="pf-priv">Tvoj profil s grafom i postignućima vide samo oni koje pratiš i koji tebe prate. Bez imena, slike i poruka.</p>`;
}
function kljucHTML() {
  return `<h3 class="oh3">${stanje.novi ? 'Tvoj profil je spreman!' : 'Tvoj ključ hodočasnika'}</h3>
    <p>${stanje.novi ? 'Ovo je tvoj ključ hodočasnika. ' : ''}Njime vraćaš profil na drugom uređaju ili ako obrišeš podatke preglednika. Spremi ga negdje sigurno: u bilješke, upravitelj lozinki ili na papir. Bez ključa profil se ne može vratiti.</p>
    <p class="pkljucv" id="pKljucV">${esc(P.kljuc)}</p>
    <div class="row"><button class="btn gold" type="button" data-a="kopiraj-kljuc">Kopiraj ključ</button><button class="btn line" type="button" data-a="kopiraj-prijavu">Kopiraj poveznicu za prijavu</button></div>
    <p class="ref pnap">Poveznica za prijavu otvara igru već prijavljenu. Ne dijeli je s drugima.</p>
    <div class="row"><button class="btn" type="button" data-a="gotovo">${rod('[Spremio|Spremila] sam ključ')}</button></div>`;
}
function tudjiKljucHTML() {
  return `<h3 class="oh3">Prijava drugim ključem</h3>
    <p>Na ovom si uređaju ${rod('[prijavljen|prijavljena]')} kao <b>${esc(P.nadimak)}</b>. Poveznica koju si ${rod('[otvorio|otvorila]')} vodi u drugi profil.</p>
    <div class="row"><button class="btn gold" type="button" data-a="tudji-da">Prijavi se tim ključem</button><button class="btn line" type="button" data-a="tudji-ne">Ostani ${esc(P.nadimak)}</button></div>`;
}
/* titula tjedna (Hodočasnik, Navjestiteljica…) stoji u jednom retku: slova se smanje koliko treba da riječ stane u pločicu */
function stisniTitule(el) {
  el.querySelectorAll('.pf-pl b.tit').forEach(b => {
    b.style.fontSize = ''; const w = b.clientWidth, sw = b.scrollWidth; if (!w || sw <= w) return;
    const px = parseFloat(getComputedStyle(b).fontSize); b.style.fontSize = Math.max(12, Math.floor(px * w / sw * 10) / 10) + 'px';
  });
}
function crtaj() {
  const pogled = stanje.pogled;
  let tijelo;
  if (pogled === 'kljuc' && P) tijelo = `<div class="pf-pad pf-vrh"><h2 class="pf-ime" id="pT">Ključ hodočasnika</h2><button class="btn line mali" id="pX" type="button">Zatvori</button></div><div class="pf-pad"><p class="omsg" id="pMsg" role="status" aria-live="polite"></p>${kljucHTML()}</div>`;
  else if (pogled === 'tudji' && P && tudjiKljuc) tijelo = `<div class="pf-pad pf-vrh"><h2 class="pf-ime" id="pT">Prijava</h2><button class="btn line mali" id="pX" type="button">Zatvori</button></div><div class="pf-pad"><p class="omsg" id="pMsg" role="status" aria-live="polite"></p>${tudjiKljucHTML()}</div>`;
  else if (pogled === 'prijatelj' && P) tijelo = tudjiProfilHTML();
  else if (pogled === 'postignuca') tijelo = postignucaHTML();
  else if (KT() && /^kt-/.test(pogled)) tijelo = karticaPogledHTML(pogled);
  if (!tijelo) { if (pogled !== 'glavni' && pogled !== 'kljuc' && pogled !== 'tudji' && pogled !== 'prijatelj') stanje.pogled = 'glavni'; tijelo = mojProfilHTML(); }
  const stari = box.querySelector('.card'), vrh = stanje.naVrh || !stari ? 0 : stari.scrollTop;
  stanje.naVrh = false;
  box.innerHTML = `<div class="card orm prof pf" role="dialog" aria-modal="true" aria-labelledby="pT">${tijelo}</div>`;
  box.querySelector('.card').scrollTop = vrh;
  if (stanje.poruka) { poruka(stanje.poruka, stanje.greska); stanje.poruka = null; stanje.greska = false; }
  nacrtajAvatare(box);
  stisniTitule(box); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => stisniTitule(box));
  const x = box.querySelector('#pX'); if (x) x.onclick = zatvori;
  veze();
  if (P && !PRIJ && (pogled === 'glavni' || pogled === 'prijatelj') && !stanje.ucitavam) {
    stanje.ucitavam = true;
    ucitajPrijatelje().then(() => { stanje.ucitavam = false; if (!box.hidden && (stanje.pogled === 'glavni' || stanje.pogled === 'prijatelj')) crtaj(); })
      .catch(e => { stanje.ucitavam = false; if (e.kljuc) odjavi('Ključ s ovog uređaja više ne vrijedi. Prijavi se novim ključem.'); else poruka(e.message, true); });
  }
}
/* Prijateljev profil: podaci iz baze (vide ga samo oni koji se prate). */
async function otvoriPrijatelja(id) {
  stanje = { pogled: 'prijatelj', id, naVrh: true }; crtaj();
  try {
    const x = await rpc('profil_pogled', { kljuc: P.kljuc, dan: DAN, id });
    if (stanje.pogled === 'prijatelj' && stanje.id === id) { stanje.prijatelj = x; stanje.naVrh = true; crtaj(); }
  } catch (e) {
    if (e.kljuc) { odjavi('Ključ s ovog uređaja više ne vrijedi. Prijavi se novim ključem.'); return; }
    if (stanje.pogled === 'prijatelj' && stanje.id === id) { stanje.greskaP = e.message; crtaj(); }
  }
}
function veze() {
  const f = id => box.querySelector(id);
  const novi = f('#pNovi');
  if (novi) novi.onsubmit = async e => {
    e.preventDefault(); const g = novi.querySelector('button');
    if (f('#pNad').value.trim().length < 3) { poruka('Nadimak treba imati od 3 do 20 znakova.', true); f('#pNad').focus(); return; }
    zauzet(g, true); poruka('Pravim profil…');
    try { await napravi(f('#pNad').value, f('#pTraz').checked); stanje = { pogled: 'kljuc', novi: true }; crtaj(); const k = f('[data-a="kopiraj-kljuc"]'); if (k) k.focus(); }
    catch (err) { poruka(err.message, true); zauzet(g, false); f('#pNad').focus(); }
  };
  const pr = f('#pPrijava');
  if (pr) {
    pr.parentElement.ontoggle = () => { stanje.kljucOtvoren = pr.parentElement.open; };
    pr.onsubmit = async e => {
      e.preventDefault(); const g = pr.querySelector('button'); zauzet(g, true); poruka('Prijavljujem…');
      try { await prijavi(f('#pKljuc').value); stanje = { pogled: 'glavni', poruka: `Dobro ${rod('[došao|došla]')} natrag, ${P.nadimak}! Tvoj put je vraćen na ovaj uređaj.` }; crtaj(); }
      catch (err) { poruka(err.message, true); zauzet(g, false); }
    };
  }
  const tr = f('#pTrazi');
  if (tr) tr.onsubmit = async e => {
    e.preventDefault(); const q = f('#pQ').value.trim(), g = tr.querySelector('button'); if (!q) return;
    zauzet(g, true); poruka('Tražim…');
    try {
      const kod = cistiKljuc(q);
      if (kod.length === 6 && /^[A-HJ-NP-Z2-9]{6}$/.test(kod)) {
        try { const x = await prati({ kod }); stanje.nadjeni = null; stanje.poruka = `Sad pratiš: ${x.nadimak}.`; await ucitajPrijatelje(); crtaj(); return; }
        catch (err) { if (!/kodom/.test(err.message) || q.length < 3) throw err; }
      }
      if (q.length < 3) throw new Error('Upiši barem 3 slova nadimka ili cijeli kod od 6 znakova.');
      stanje.nadjeni = await rpc('trazi_hodocasnike', { kljuc: P.kljuc, dan: DAN, q }); stanje.q = q;
      crtaj(); const i = f('#pQ'); if (i) { i.value = q; } poruka(stanje.nadjeni.length ? `Pronađeno: ${stanje.nadjeni.length}` : '');
    } catch (err) { poruka(err.message, true); zauzet(g, false); }
  };
  const post = f('.ppost');
  if (post) post.ontoggle = () => { stanje.postOtvoren = post.open; };
  const ime = f('#pIme');
  if (ime) ime.onsubmit = async e => {
    e.preventDefault(); const g = ime.querySelector('button'); zauzet(g, true);
    try { const r = await rpc('profil_spremi', { kljuc: P.kljuc, dan: DAN, nadimak: f('#pNad2').value }); MOJ = r.profil; P.nadimak = MOJ.nadimak; spremiP(); PRIJ = null; stanje.poruka = `Nadimak je sada ${MOJ.nadimak}.`; crtaj(); }
    catch (err) { poruka(err.message, true); zauzet(g, false); }
  };
  const tz = f('#pTraz2');
  if (tz) tz.onchange = async () => {
    try { const r = await rpc('profil_spremi', { kljuc: P.kljuc, dan: DAN, trazljiv: tz.checked }); MOJ = r.profil; poruka(MOJ.trazljiv ? 'Drugi te sad mogu pronaći po nadimku.' : 'Više te nitko ne može pronaći po nadimku. Prijatelji te i dalje mogu zapratiti tvojim kodom.'); }
    catch (err) { tz.checked = !tz.checked; poruka(err.message, true); }
  };
  box.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => akcija(b.dataset.a, b); });
}
const dvaput = (b, tekst) => { if (b.dataset.sigurno) return true; b.dataset.sigurno = '1'; b.dataset.prije = b.textContent; b.textContent = tekst; setTimeout(() => { if (b.isConnected) { b.textContent = b.dataset.prije; delete b.dataset.sigurno; } }, 4000); return false; };
async function akcija(a, b) {
  try {
    if (a === 'gotovo') { stanje = { pogled: 'glavni' }; crtaj(); return; }
    if (a === 'profil') { await otvoriPrijatelja(b.dataset.id); return; }
    if (a === 'natrag') { stanje = { pogled: 'glavni', naVrh: true }; crtaj(); return; }
    if (a === 'okreni') { okreni(); return; }
    if (a === 'kt-racun' || a === 'kt-napredak' || a === 'kt-statistika') { stanje = { pogled: a, naVrh: true }; crtaj(); const n = box.querySelector('.pf-vrh .pf-ik'); if (n) n.focus({ preventScroll: true }); return; }
    if (/^kartica-/.test(a)) { await dijeliKarticu(a); return; }
    if (a === 'postignuca') { stanje = { pogled: 'postignuca', od: stanje.pogled === 'prijatelj' ? stanje.prijatelj : null, id: stanje.id, naVrh: true }; crtaj(); return; }
    if (a === 'natrag-nagrade') { stanje = stanje.od ? { pogled: 'prijatelj', id: stanje.id, prijatelj: stanje.od, naVrh: true } : { pogled: 'glavni', naVrh: true }; crtaj(); return; }
    if (a === 'dodaj') { const q = box.querySelector('#pQ'), h = box.querySelector('#pfZaprati'); if (h) h.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); if (q) q.focus({ preventScroll: true }); return; }
    if (a === 'ormar') { zatvori(); if (window.Ormar && Ormar.otvori) Ormar.otvori(); return; }
    if (a === 'zaprati') { zauzet(b, true); await prati({ id: b.dataset.id }); stanje.prijatelj.ja_pratim = true; stanje.prijatelj.prate_me = (stanje.prijatelj.prate_me || 0) + 1; stanje.poruka = `Sad pratiš: ${stanje.prijatelj.nadimak}.`; crtaj(); return; }
    if (a === 'prestani') { if (!dvaput(b, 'Ne prati?')) { b.setAttribute('aria-label', 'Klikni ponovno za potvrdu'); return; } zauzet(b, true); await rpc('ne_prati', { kljuc: P.kljuc, id: b.dataset.id }); PRIJ = null; stanje.prijatelj.ja_pratim = false; stanje.prijatelj.prate_me = Math.max(0, (stanje.prijatelj.prate_me || 1) - 1); stanje.poruka = `Više ne pratiš: ${stanje.prijatelj.nadimak}.`; crtaj(); return; }
    if (a === 'pokazi-kljuc') { stanje = { pogled: 'kljuc' }; crtaj(); return; }
    if (a === 'kopiraj-kljuc') { poruka(await kopiraj(P.kljuc) ? 'Ključ je kopiran.' : 'Kopiranje ovdje nije dopušteno. Označi ključ i kopiraj ga ručno.'); return; }
    if (a === 'kopiraj-prijavu') { poruka(await kopiraj(poveznica('kljuc', cistiKljuc(P.kljuc))) ? 'Poveznica za prijavu je kopirana. Otvori je na drugom uređaju.' : 'Kopiranje ovdje nije dopušteno.'); return; }
    if (a === 'dijeli') {
      const url = poveznica('prati', P.kod), tekst = `Prati me na Hodočasniku, dnevnom kvizu o katoličkoj vjeri! Moj kod: ${P.kod}`;
      if (navigator.share) { try { await navigator.share({ title: 'Hodočasnik', text: tekst, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      poruka(await kopiraj(`${tekst}\n${url}`) ? 'Poziv je kopiran. Zalijepi ga prijateljima.' : `Pošalji prijateljima ovu poveznicu: ${url}`); return;
    }
    if (a === 'poziv-prati') { zauzet(b, true); const x = await prati({ kod: poziv.kod }); poziv = null; stanje.poruka = `Sad pratiš: ${x.nadimak}.`; await ucitajPrijatelje(); crtaj(); return; }
    if (a === 'prati-id') { zauzet(b, true); const x = await prati({ id: b.dataset.id }); if (stanje.nadjeni) stanje.nadjeni.forEach(y => { if (y.id === x.id) y.pratim = true; }); stanje.poruka = `Sad pratiš: ${x.nadimak}.`; await ucitajPrijatelje(); crtaj(); return; }
    if (a === 'ne-prati') { if (!dvaput(b, 'Ne prati?')) { b.setAttribute('aria-label', 'Klikni ponovno za potvrdu'); return; } zauzet(b, true); await rpc('ne_prati', { kljuc: P.kljuc, id: b.dataset.id }); stanje.poruka = 'Više ne pratiš tog hodočasnika.'; await ucitajPrijatelje(); crtaj(); return; }
    if (a === 'ukloni') { if (!dvaput(b, 'Sigurno?')) return; zauzet(b, true); await rpc('ukloni_pratitelja', { kljuc: P.kljuc, id: b.dataset.id }); stanje.poruka = 'Taj te hodočasnik više ne prati.'; await ucitajPrijatelje(); crtaj(); return; }
    if (a === 'novi-kljuc') { if (!dvaput(b, 'Stari ključ prestaje vrijediti. Klikni ponovno.')) return; zauzet(b, true); const r = await rpc('profil_novi_kljuc', { kljuc: P.kljuc }); P.kljuc = r.kljuc; spremiP(); stanje = { pogled: 'kljuc' }; crtaj(); return; }
    if (a === 'odjava') { if (!dvaput(b, 'Imaš spremljen ključ? Klikni ponovno.')) return; odjavi(`${rod('[Odjavljen|Odjavljena]')} si s ovog uređaja. Profil i dalje postoji, a vraćaš ga ključem. Putovi odigrani na ovom uređaju ostaju.`); return; }
    if (a === 'obrisi') { if (!dvaput(b, 'Briše se sve. Klikni ponovno.')) return; zauzet(b, true); await rpc('profil_obrisi', { kljuc: P.kljuc }); odjavi('Profil je obrisan, zajedno sa spremljenim putovima i praćenjima. Putovi odigrani na ovom uređaju ostaju.'); return; }
    if (a === 'tudji-da') { zauzet(b, true); const k = tudjiKljuc; tudjiKljuc = null; await prijavi(k); stanje = { pogled: 'glavni', poruka: `${rod('[Prijavljen|Prijavljena]')} si kao ${P.nadimak}.` }; PRIJ = null; crtaj(); return; }
    if (a === 'tudji-ne') { tudjiKljuc = null; stanje = { pogled: 'glavni' }; crtaj(); return; }
  } catch (err) { zauzet(b, false); if (err.kljuc) odjavi('Ključ s ovog uređaja više ne vrijedi. Prijavi se novim ključem.'); else poruka(err.message, true); }
}
function otvori() {
  zadnjiFokus = document.activeElement;
  if (stanje.pogled !== 'kljuc' && stanje.pogled !== 'tudji') stanje = { pogled: 'glavni', poruka: stanje.poruka, greska: stanje.greska, kljucOtvoren: stanje.kljucOtvoren, naVrh: true };
  // u nedjelju (ili kasnije) profil se otvara novom karticom tjedna, osim kad dolazi poruka ili poziv prijatelja
  if (stanje.pogled === 'glavni' && !stanje.poruka && !poziv && novaKartica()) stanje.pogled = 'kt-nova';
  PRIJ = null; box.hidden = false; crtaj();
  const fokus = box.querySelector('#pX, #pNad'); if (fokus) fokus.focus({ preventScroll: true });
  if (P) sinkroniziraj().catch(() => { });
}
function zatvori() {
  box.hidden = true; box.innerHTML = '';
  if (stanje.pogled === 'kljuc' || stanje.pogled === 'tudji') stanje = { pogled: 'glavni' };
  stanje.nadjeni = null;
  (zadnjiFokus && zadnjiFokus.focus ? zadnjiFokus : btn).focus({ preventScroll: true });
}
if (btn && box) {
  btn.onclick = otvori;
  box.onclick = e => { if (e.target === box) zatvori(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) zatvori(); });
}

/* ===== POVEZNICE: #prati-KOD i #kljuc-KLJUČ ===== */
async function poveznice() {
  const m = /^#(prati|kljuc)-([A-Za-z0-9-]+)$/.exec(location.hash);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (PREGLED || !box) return;
  if (m[1] === 'prati') {
    const kod = cistiKljuc(m[2]);
    try {
      const x = await rpc('profil_po_kodu', { kod, dan: DAN });
      if (!x) { stanje = { pogled: 'glavni', poruka: 'Poveznica za praćenje ne vrijedi. Zamoli prijatelja za novu.', greska: true }; otvori(); return; }
      poziv = { kod, profil: x }; otvori();
    } catch (e) { stanje = { pogled: 'glavni', poruka: e.message, greska: true }; otvori(); }
    return;
  }
  const k = cistiKljuc(m[2]);
  if (P && cistiKljuc(P.kljuc) === k) return;
  if (P) { tudjiKljuc = k; stanje = { pogled: 'tudji' }; otvori(); return; }
  try { await prijavi(k); stanje = { pogled: 'glavni', poruka: `Dobro ${rod('[došao|došla]')} natrag, ${P.nadimak}! Tvoj put je vraćen na ovaj uređaj.` }; }
  catch (e) { stanje = { pogled: 'glavni', poruka: e.message, greska: true, kljucOtvoren: true }; }
  otvori();
}

/* ===== VEZA S IGROM ===== */
/* Kraj dnevnog puta: vatrica i poziv na profil. */
function kraj(el, dnevni) {
  osvjeziGumb();
  if (!el || !dnevni) return;
  const v = vatre();
  el.innerHTML = `<div class="vkraj in">${plamen(true, 'velik')}<div><b>${v.niz > 1 ? `${v.niz} dana zaredom!` : 'Prva vatrica gori!'}</b>
    <span>${P ? 'Vrati se sutra da vatra ne utrne. Prijatelji vide tvoju vatricu.' : 'Vrati se sutra da vatra ne utrne. S profilom hodočasnika vatrice ostaju spremljene, a prijatelji ih vide.'}</span></div>
    <button class="skip" type="button">${P ? 'Moj profil' : 'Napravi profil'}</button></div>`;
  el.querySelector('button').onclick = otvori;
  if (P && !PREGLED) sinkroniziraj().catch(() => { });
}
/* Na početku dana: podsjetnik da niz čeka. */
function poticaj() {
  const v = vatre();
  if (v.danas || !v.niz) return '';
  return `<p class="vpot">${plamen(false, 'mali')} Niz od ${v.niz} dana čeka današnji put.</p>`;
}
/* Igra javlja da je učitala dan: sad smijemo uskladiti s bazom (i, ako treba, ponovno učitati stranicu). */
function pokreni(o) {
  if (o && o.mozeOsvjeziti) mozeOsvjeziti = o.mozeOsvjeziti;
  if (o && o.igra) mojaIgra = o.igra;
  if (o && o.od) OD = o.od;
  if (pokrenuto) return; pokrenuto = true;
  osvjeziGumb();
  if (P) sinkroniziraj().then(istiPut).catch(() => { });
}

/* Zajedničke vatrice za slavlje na kraju dana: uzajamni prijatelji i niz dana kad ste oboje prošli put (baza: igra.zajednicki_niz).
   Ako baza još nema moj današnji put, a prijatelj je danas već prošao, niz je ipak narastao. */
async function zajedno() {
  if (!P) return null;
  const r = await ucitajPrijatelje(), ja = vatre().danas;
  const lista = (r && r.pratim || []).filter(x => x.prati_mene && x.zajedno).map(x => {
    let z = { niz: +x.zajedno.niz || 0, danas: !!x.zajedno.danas };
    if (!z.danas && ja && x.danas != null) z = { niz: z.niz + 1, danas: true };
    return { id: x.id, nadimak: x.nadimak, izgled: x.izgled, zajedno: z, prosao: x.danas != null, zena: !!(x.izgled && x.izgled.lik === 'z') };
  });
  return { ja: { nadimak: P.nadimak, izgled: izgled() }, lista };
}

osvjeziGumb();
poveznice();
window.Profil = { otvori, kraj, poticaj, pokreni, ormar: ormarPromijenjen, vatre, zajedno, avatar, get prijavljen() { return !!P; }, get nadimak() { return P ? P.nadimak : null; },
  pratiLink: () => P && P.kod ? poveznica('prati', P.kod) : null };   // za poziv prijatelju u podijeli.js
}
