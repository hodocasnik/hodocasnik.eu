/* Hodočasnik: vatrice i profil hodočasnika.
   Vatrica je završeni dnevni put, a niz su dani zaredom. Računaju se iz putova spremljenih u pregledniku
   (kao ormar), pa rade i bez profila. Profil je dobrovoljan: nadimak i tajni ključ, bez e-pošte i lozinke.
   S profilom se dnevni putovi i ormar spremaju u bazu, ključem se vraćaju na drugom uređaju,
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
const attempts = r => r ? (r.tries ? r.tries.length : 0) + (r.v ? 1 : 0) : 0;
const zaBazu = ({ d, v }) => ({ dan: d, km: v.km || 0, tocnih: v.res.filter(r => r && r.v).length, pokusaja: v.res.reduce((s, r) => s + attempts(r), 0), podaci: v });
function tjedanHTML(set) {
  return `<ol class="vtjedan" aria-label="Zadnjih sedam dana">${[6, 5, 4, 3, 2, 1, 0].map(i => {
    const d = dayBack(DAN, i), on = set.has(d), dt = new Date(ut(d));
    return `<li class="${on ? 'on' : ''}${i === 0 ? ' dan' : ''}"><span class="sr">${dt.getUTCDate()}. ${dt.getUTCMonth() + 1}.: ${on ? 'vatrica' : 'bez vatrice'}</span>${plamen(on)}<b aria-hidden="true">${KRATKO[dt.getUTCDay()]}</b></li>`;
  }).join('')}</ol>`;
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
}

/* ===== PROFIL ===== */
let P = store.get(PKEY);            // { kljuc, id, nadimak, kod } na ovom uređaju
if (P && (!P.kljuc || !P.id)) { P = null; store.del(PKEY); }
let MOJ = null, PRIJ = null;        // sažetak profila i prijatelji iz baze
let poziv = null;                   // { kod, profil } iz poveznice #prati-KOD
let tudjiKljuc = null;              // ključ iz poveznice #kljuc-… kad je na uređaju već drugi profil
let mozeOsvjeziti = () => false, pokrenuto = false;
const spremiP = () => { if (P) store.set(PKEY, P); else store.del(PKEY); };
const izgled = () => window.Ormar && Ormar.izgled ? Ormar.izgled() : {};
const ormarStanje = () => window.Ormar && Ormar.stanje ? Ormar.stanje() : null;

let sync = null;
function sinkroniziraj(prijava) {
  if (!P || PREGLED) return Promise.resolve();
  if (sync) return sync;
  const ja = P;   // ako se igrač u međuvremenu odjavi ili prijavi drugim ključem, ovo usklađivanje staje
  sync = (async () => {
    const L = dani();
    const r = await rpc('profil_ja', { kljuc: ja.kljuc, dan: DAN, lokalno: L.map(x => ({ d: x.d, km: x.v.km || 0 })) });
    if (P !== ja) return;
    const vraceno = [];
    (r.dani || []).forEach(d => { if (d.podaci && Array.isArray(d.podaci.res)) { store.set('hodocasnik2:' + d.dan, d.podaci); vraceno.push(d.dan); } });
    const posalji = new Set(r.posalji || []);
    let prof = r.profil;
    const up = L.filter(x => posalji.has(x.d)).map(zaBazu);
    for (let i = 0; i < up.length; i += 100) prof = (await rpc('profil_dani_spremi', { kljuc: ja.kljuc, dan: DAN, dani: up.slice(i, i + 100) })).profil;
    if (P !== ja) return;
    if (prijava && prof.ormar && window.Ormar && Ormar.vrati) Ormar.vrati(prof.ormar);
    else if (vraceno.length && window.Ormar && Ormar.osvjezi) Ormar.osvjezi();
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
let ormarT = 0;
function ormarPromijenjen() {
  if (!P || PREGLED) return;
  clearTimeout(ormarT);
  ormarT = setTimeout(() => { const ja = P; if (ja) rpc('profil_spremi', { kljuc: ja.kljuc, dan: DAN, izgled: izgled(), ormar: ormarStanje() }).then(r => { if (P === ja) MOJ = r.profil; }).catch(() => { }); }, 2500);
}
function odjavi(poruka) {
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
  await sinkroniziraj(true);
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
/* Avatar je chibi lik sprijeda. Vlastiti lik dolazi iz ormara (iz.chibi), a prijatelji se vide kao početni hodočasnik
   ili hodočasnica, jer baza za druge pamti samo koji je lik. Dok se likovi ne učitaju, crta se stari mali lik. */
const POCETNI_SKIN = { m: 'm01_mladi_hodocasnik', z: 'z01_mlada_hodocasnica' };
function avatar(iz, w) {
  const c = document.createElement('canvas');
  try {
    const src = window.Scena.lik(Object.assign({ lik: 'm' }, iz || {}), 0);
    c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0);
  } catch (e) { c.width = c.height = 1; }
  c.className = 'olik'; c.style.width = w + 'px'; c.setAttribute('aria-hidden', 'true');
  const S = window.Scena;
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
  el.querySelectorAll('.pav[data-iz]').forEach(s => { let iz = {}; try { iz = JSON.parse(s.dataset.iz); } catch (e) { } s.replaceChildren(avatar(iz, s.classList.contains('velik') ? 44 : 24)); });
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

function vatreHTML(v) {
  const pod = v.danas ? 'Današnja vatrica gori. Vrati se sutra da vatra ne utrne.'
    : v.niz ? 'Završi današnji put da vatra ne utrne.' : 'Završi dnevni put i upali prvu vatricu.';
  return `<div class="vglava">${plamen(v.danas, 'velik')}<div><p class="vbroj"><b>${v.niz}</b> ${jd(v.niz, 'dan', 'dana', 'dana')} zaredom</p><p class="vpod">${pod}</p></div></div>
    ${tjedanHTML(v.set)}
    <dl class="ostat vstat"><div><dt>Vatrice</dt><dd>${v.ukupno}</dd></div><div><dt>Najdulji niz</dt><dd>${v.najdulji}</dd></div>${MOJ ? `<div><dt>Pratiš</dt><dd>${MOJ.pratim}</dd></div><div><dt>Prate te</dt><dd>${MOJ.prate_me}</dd></div>` : ''}</dl>`;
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
  return `<li class="pred${ja ? ' ja' : ''}"><span class="prk">${k + 1}.</span>${avatarMjesto(ja ? Object.assign({}, x.izgled, izgled()) : x.izgled)}
    <span class="pime"><b>${esc(x.nadimak)}${ja ? ' <small>(ti)</small>' : ''}</b><small>${plamen(x.niz > 0 && x.danas != null, 'mali')} ${x.niz} · ${esc(danasTekst(x))}</small></span>
    <span class="pkm">${x.tjedan} km</span>
    ${ja ? '' : `<button class="px-ne" type="button" data-a="ne-prati" data-id="${esc(x.id)}" aria-label="Prestani pratiti: ${esc(x.nadimak)}" title="Prestani pratiti">×</button>`}</li>`;
}
function profilHTML() {
  const p = PRIJ, ja = MOJ || { nadimak: P.nadimak, kod: P.kod, izgled: izgled(), niz: 0, danas: null, tjedan: 0 };
  let lista = '<p class="ref">Učitavam prijatelje…</p>';
  if (p) {
    const svi = [Object.assign({}, p.ja, { _ja: true }), ...p.pratim].sort((a, b) => b.tjedan - a.tjedan || b.niz - a.niz || (a._ja ? -1 : 1));
    lista = `<ol class="plista">${svi.map((x, k) => redHTML(x, k, x._ja)).join('')}</ol>`
      + (p.pratim.length ? '' : '<p class="ref">Još nikoga ne pratiš. Pošalji prijateljima svoj kod ili upiši njihov.</p>');
  }
  const prate = p && p.prate_me.length ? `<h3 class="oh3">Prate te</h3><ul class="plista prate">${p.prate_me.map(x => `<li class="pred">${avatarMjesto(x.izgled)}
      <span class="pime"><b>${esc(x.nadimak)}</b><small>${plamen(x.niz > 0 && x.danas != null, 'mali')} ${x.niz} · ${esc(danasTekst(x))}</small></span>
      <span class="pgumbi">${x.pratim ? '<span class="ref">pratiš</span>' : `<button class="btn line mali" type="button" data-a="prati-id" data-id="${esc(x.id)}">Zaprati i ti</button>`}
      <button class="skip" type="button" data-a="ukloni" data-id="${esc(x.id)}" aria-label="Ukloni pratitelja: ${esc(x.nadimak)}">Ukloni</button></span></li>`).join('')}</ul>` : '';
  const nadjeni = stanje.nadjeni ? (stanje.nadjeni.length ? `<ul class="plista nadjeni">${stanje.nadjeni.map(x => `<li class="pred">${avatarMjesto(x.izgled)}
      <span class="pime"><b>${esc(x.nadimak)}</b><small>${plamen(x.niz > 0 && x.danas != null, 'mali')} ${x.niz} ${jd(x.niz, 'dan', 'dana', 'dana')} zaredom</small></span>
      <span class="pgumbi">${x.pratim ? '<span class="ref">pratiš</span>' : `<button class="btn gold mali" type="button" data-a="prati-id" data-id="${esc(x.id)}">Zaprati</button>`}</span></li>`).join('')}</ul>`
    : '<p class="ref">Nitko s tim nadimkom ne dopušta pretragu. Zamoli prijatelja za kod.</p>') : '';
  return `<div class="pja">${avatarMjesto(Object.assign({}, ja.izgled, izgled()), true)}<div><b class="pnad">${esc(ja.nadimak)}</b><span>Tvoj kod za praćenje: <b class="pkod">${esc(P.kod || '')}</b></span></div>
      <button class="btn line mali" type="button" data-a="dijeli">Pozovi prijatelje</button></div>
    <h3 class="oh3">Prijatelji <small>· km u zadnjih 7 dana</small></h3>${lista}
    <h3 class="oh3">Zaprati</h3>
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
    </details>`;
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
function crtaj() {
  const v = vatre();
  let tijelo;
  if (stanje.pogled === 'kljuc' && P) tijelo = kljucHTML();
  else if (stanje.pogled === 'tudji' && P && tudjiKljuc) tijelo = tudjiKljucHTML();
  else tijelo = vatreHTML(v) + pozivHTML() + (P ? profilHTML() : bezProfilaHTML());
  box.innerHTML = `<div class="card orm prof" role="dialog" aria-modal="true" aria-labelledby="pT">
    <div class="ohd"><h2 class="px" id="pT">${P ? 'Vatrice i prijatelji' : 'Vatrice'}</h2><button class="btn line" id="pX" type="button">Zatvori</button></div>
    <p class="omsg" id="pMsg" role="status" aria-live="polite"></p>
    ${tijelo}</div>`;
  if (stanje.poruka) { poruka(stanje.poruka, stanje.greska); stanje.poruka = null; stanje.greska = false; }
  nacrtajAvatare(box);
  box.querySelector('#pX').onclick = zatvori;
  veze();
  if (P && !PRIJ && stanje.pogled === 'glavni' && !stanje.ucitavam) {
    stanje.ucitavam = true;
    ucitajPrijatelje().then(() => { stanje.ucitavam = false; if (!box.hidden && stanje.pogled === 'glavni') crtaj(); })
      .catch(e => { stanje.ucitavam = false; if (e.kljuc) odjavi('Ključ s ovog uređaja više ne vrijedi. Prijavi se novim ključem.'); else poruka(e.message, true); });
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
    if (a === 'odjava') { if (!dvaput(b, 'Imaš spremljen ključ? Klikni ponovno.')) return; odjavi(`${rod('[Odjavljen|Odjavljena]')} si s ovog uređaja. Profil i dalje postoji, a vraćaš ga ključem. Tvoji putovi na ovom uređaju ostaju.`); return; }
    if (a === 'obrisi') { if (!dvaput(b, 'Briše se sve. Klikni ponovno.')) return; zauzet(b, true); await rpc('profil_obrisi', { kljuc: P.kljuc }); odjavi('Profil je obrisan, zajedno sa spremljenim putovima i praćenjima. Putovi na ovom uređaju ostaju.'); return; }
    if (a === 'tudji-da') { zauzet(b, true); const k = tudjiKljuc; tudjiKljuc = null; await prijavi(k); stanje = { pogled: 'glavni', poruka: `${rod('[Prijavljen|Prijavljena]')} si kao ${P.nadimak}.` }; PRIJ = null; crtaj(); return; }
    if (a === 'tudji-ne') { tudjiKljuc = null; stanje = { pogled: 'glavni' }; crtaj(); return; }
  } catch (err) { zauzet(b, false); if (err.kljuc) odjavi('Ključ s ovog uređaja više ne vrijedi. Prijavi se novim ključem.'); else poruka(err.message, true); }
}
function otvori() {
  zadnjiFokus = document.activeElement;
  if (stanje.pogled !== 'kljuc' && stanje.pogled !== 'tudji') stanje = { pogled: 'glavni', poruka: stanje.poruka, greska: stanje.greska, kljucOtvoren: stanje.kljucOtvoren };
  PRIJ = null; box.hidden = false; crtaj();
  const fokus = box.querySelector('#pNad, #pX'); if (fokus) fokus.focus({ preventScroll: true });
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
    <button class="skip" type="button">${P ? 'Prijatelji' : 'Napravi profil'}</button></div>`;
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
  if (pokrenuto) return; pokrenuto = true;
  osvjeziGumb();
  if (P) sinkroniziraj().catch(() => { });
}

osvjeziGumb();
poveznice();
/* Za kartu puta: prijatelji koje pratiš i koji su danas krenuli, s današnjim kilometrima. */
async function prijateljiDanas() {
  if (!P || PREGLED) return [];
  const r = PRIJ || await ucitajPrijatelje();
  return ((r && r.pratim) || []).filter(x => x.danas != null).map(x => ({ ime: x.nadimak, km: x.danas }));
}
window.Profil = { otvori, kraj, poticaj, pokreni, ormar: ormarPromijenjen, vatre, prijateljiDanas, get prijavljen() { return !!P; } };
}
