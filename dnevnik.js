/* Hodočasnik: Dnevnik. Svaki dan jedno pitanje i jedna tvoja rečenica, odvojeno od Pisama.
   Spaja ono što je dogovoreno na platnu „Profil hodočasnika” (19 Dnevnik promišljanja, 35 Moj odgovor na pitanje dana):
   - pitanje dana, isto za sve igrače: za blagdan (prema liturgija.js) ili datum svoje pitanje, inače pitanja liturgijskog
     vremena (došašće, Božić, korizma, Uskrs, kroz godinu) redom po danu (dan se broji od 1. 1. 2026.); pitanja su u data/dnevnik.json;
   - jedna rečenica (najviše 160 znakova), ponude za brži početak, „Promijeni” i „Obriši zapis” za današnju stranicu;
   - nakon mjesec dana pitanje je li molitva uslišana (molitva koja je uslišana postaje zahvala);
   - moja knjiga: sve stranice s rimskim brojem, uslišane posebno.
   Zapisi ostaju samo na ovom uređaju (hodocasnik2:dnevnik) i ne šalju se nikamo. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const KLJUC = 'hodocasnik2:dnevnik', MAX = 160, PRVIH = 30;
const pad = n => String(n).padStart(2, '0');
const kljucDana = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
const razmak = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
const EPOHA = Date.UTC(2026, 0, 1), danBroj = k => Math.floor((utc(k) - EPOHA) / 864e5);
const datum = k => `${+k.slice(8, 10)}. ${+k.slice(5, 7)}.`;
const jucer = k => { const d = new Date(utc(k) - 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const MJESECI = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];
const jd = (n, a, b, c) => { const m = n % 10, s = n % 100; return m === 1 && s !== 11 ? a : (m >= 2 && m <= 4 && (s < 12 || s > 14) ? b : c); };
function rimski(n) {
  let s = '';
  for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v; }
  return s || 'I';
}
const reduciraj = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const cisto = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, MAX);

/* ===== PITANJA ===== */
const ZADANO = { id: 'g-hvala', pitanje: 'Za što ćeš danas zahvaliti, a ne samo moliti?', pocetak: 'Hvala ti ', ponude: ['za mamu', 'za zdravlje', 'za prijatelja', 'za mirnu noć'] };
let Q = null, ucitava = null;
const valjano = x => x && typeof x.id === 'string' && typeof x.pitanje === 'string' && x.pitanje.trim();
function ucitaj() {
  if (Q) return Promise.resolve(Q);
  if (ucitava) return ucitava;
  ucitava = (async () => {
    let P = [];
    try { const r = await fetch('data/dnevnik.json', { cache: 'no-cache' }); if (r.ok) P = await r.json(); } catch (e) { P = []; }
    P = Array.isArray(P) ? P.filter(valjano) : [];
    Q = P.length ? P : [ZADANO];
    return Q;
  })();
  ucitava.finally(() => { ucitava = null; });
  return ucitava;
}
function pitanjeDana(d) {
  const L = Q && Q.length ? Q : [ZADANO], LT = window.Liturgija;
  const lit = LT ? LT.dan(d) : '', vr = LT && LT.vrijeme ? LT.vrijeme(d) : 'kroz-godinu', mmdd = `${d.getMonth() + 1}-${d.getDate()}`;
  const md = s => String(s).split('-').map(Number).join('-');
  const bl = L.find(x => x.blagdan && x.blagdan === lit) || L.find(x => x.datum && md(x.datum) === mmdd);
  if (bl) return bl;
  const po = id => [...L].filter(x => (x.vrijeme || []).includes(id)).sort((a, b) => a.id.localeCompare(b.id));
  let bazen = po(vr);
  if (!bazen.length) bazen = po('kroz-godinu');
  if (!bazen.length) bazen = L.filter(x => !x.blagdan && !x.datum);
  if (!bazen.length) return ZADANO;
  const n = danBroj(kljucDana(d));
  return bazen[((n % bazen.length) + bazen.length) % bazen.length];
}

/* ===== MOJA KNJIGA (samo na uređaju) ===== */
const knjiga = () => { const k = store.get(KLJUC); return k && typeof k === 'object' && k.d && typeof k.d === 'object' ? k : { d: {} }; };
function nizDana(k, danas) {   // dani zaredom sa zapisom; ako danas još nije, broji se do jučer
  let n = 0, d = k.d[danas] ? danas : jucer(danas);
  for (; k.d[d]; n++) d = jucer(d);
  return n;
}
const redom = k => Object.keys(k.d).sort();
const stranica = (k, dan) => { const R = redom(k), i = R.indexOf(dan); return i < 0 ? R.filter(x => x < dan).length + 1 : i + 1; };
const zaPitati = (k, danas) => Object.entries(k.d)
  .filter(([d, z]) => z.t && z.usl === undefined && razmak(danas, d) >= 27 && razmak(danas, d) <= 40)
  .sort((a, b) => a[0].localeCompare(b[0]));

/* ===== EKRAN ===== */
const box = $('#dnevnik'), btn = $('#dnevnikBtn');
let kamo = null, DANAS = null, PIT = null, uredi = false, filt = 'sve', sviPrikazani = false;
function tockica() {
  if (!btn) return;
  const k = knjiga(), danas = kljucDana(new Date()), ima = Object.keys(k.d).length > 0;
  const nova = (ima && !k.d[danas]) || zaPitati(k, danas).length > 0;   // novome igraču ne treperi; Pisma su mu prvi poziv
  btn.classList.toggle('new', nova);
  const t = nova ? 'Dnevnik: današnja stranica te čeka' : 'Dnevnik';
  btn.setAttribute('aria-label', t); btn.title = t;
}

async function otvori() {
  if (!box) return;
  kamo = document.activeElement; uredi = false; filt = 'sve'; sviPrikazani = false;
  box.innerHTML = `<div class="dv" role="dialog" aria-modal="true" aria-labelledby="dvT">
    <div class="dv-vrh"><button class="dv-x" type="button" id="dvX" aria-label="Zatvori dnevnik"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>
      <h2 id="dvT">Dnevnik</h2><span class="dv-chip"><svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><rect x="1" y="6" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M3.5 6V4.2a2.5 2.5 0 015 0V6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>Samo tvoj</span></div>
    <div class="dv-poz" aria-live="polite"><p class="dv-msg">Otvaram dnevnik…</p></div></div>`;
  box.hidden = false; document.documentElement.classList.add('dv-otvoren');
  box.querySelector('#dvX').onclick = zatvori;
  box.querySelector('#dvX').focus({ preventScroll: true });
  await ucitaj();
  if (box.hidden) return;
  const d = new Date(); DANAS = kljucDana(d);
  const z = knjiga().d[DANAS];
  const dn = pitanjeDana(d);
  PIT = z && z.q && z.p !== dn.id ? { id: z.p, pitanje: z.q } : dn;   // zapisana stranica čuva svoje pitanje
  crtaj(d);
}
function zatvori() {
  if (!box || box.hidden) return;
  box.hidden = true; box.innerHTML = '';
  document.documentElement.classList.remove('dv-otvoren'); tockica();
  if (kamo && kamo.focus && document.contains(kamo)) kamo.focus({ preventScroll: true });
}

function crtaj(d) {
  const lit = window.Liturgija ? window.Liturgija.dan(d) : '';
  box.querySelector('.dv-poz').innerHTML = `
    <header class="dv-korica">
      <div class="dv-str"><small>Stranica</small><b id="dvRim"></b></div>
      <div class="dv-dan"><b>${d.getDate()}. ${MJESECI[d.getMonth()]}</b><span>${esc(lit || '')}</span></div>
      <div class="dv-brojke" id="dvBrojke"></div>
    </header>
    <article class="dv-list" aria-labelledby="dvPit">
      <i class="dv-vrpca" aria-hidden="true"></i>
      <small class="dv-oz">Pitanje dana</small>
      <h3 id="dvPit">${esc(PIT.pitanje)}</h3>
      <div id="dvPis"></div>
    </article>
    <div id="dvMost"></div>
    <div id="dvPrije"></div>
    <section class="dv-sek" aria-labelledby="dvKnj"><div class="dv-sekh"><h3 id="dvKnj">Moja knjiga</h3><span id="dvKnjBr"></span></div><div class="dv-filt" id="dvFilt"></div><div id="dvKnjiga"></div></section>
    <p class="dv-nap">Dnevnik je samo tvoj. Zapisi ostaju na ovom uređaju i ne šalju se nikamo, pa ih ne vidi ni urednički tim. Ako obrišeš podatke preglednika, brišu se i zapisi.</p>`;
  zaglavlje(); pisanje(); prijeMjesec(); knjigaPopis();
}
function zaglavlje() {
  const k = knjiga(), n = Object.keys(k.d).length, niz = nizDana(k, DANAS), usl = Object.values(k.d).filter(z => z.usl).length;
  box.querySelector('#dvRim').textContent = rimski(stranica(k, DANAS));
  box.querySelector('#dvBrojke').innerHTML = `<div><b>${n}</b><span>${jd(n, 'zapis', 'zapisa', 'zapisa')}</span></div><div><b>${niz}</b><span>${jd(niz, 'dan', 'dana', 'dana')} zaredom</span></div><div><b>${usl}</b><span>${jd(usl, 'uslišana', 'uslišane', 'uslišanih')}</span></div>`;
}

function pisanje(kako) {
  const W = box.querySelector('#dvPis'), z = knjiga().d[DANAS];
  if (z && !uredi) {
    const k = knjiga();
    W.innerHTML = `<p class="dv-zapis">„${esc(z.t)}”</p>
      <div class="dv-pecat-red"><span class="dv-pecat${kako === 'novo' && !reduciraj() ? ' pada' : ''}">Zapisano · ${datum(DANAS)}</span><button class="dv-link" type="button" id="dvPromijeni">Promijeni</button></div>
      ${kako === 'novo' ? `<p class="dv-gotovo" role="status"><b>Stranica ${rimski(stranica(k, DANAS))} je ispisana.</b> Sutra te čeka novo pitanje.</p>` : ''}`;
    W.querySelector('#dvPromijeni').onclick = () => { uredi = true; pisanje(); };
    most();
    return;
  }
  const P = PIT.ponude && PIT.ponude.length ? PIT.ponude.slice(0, 4) : [];
  W.innerHTML = `${P.length ? `<div class="dv-ponude" role="group" aria-label="Za brži početak">${P.map((p, i) => `<button class="dv-pon" type="button" data-i="${i}">${esc(p)}</button>`).join('')}</div>` : ''}
    <label class="sr" for="dvOdg">Tvoja rečenica</label>
    <textarea id="dvOdg" class="dv-odg" rows="3" maxlength="${MAX}" placeholder="${esc(PIT.pocetak ? PIT.pocetak.trim() + '…' : 'Jedna rečenica…')}">${esc(z ? z.t : '')}</textarea>
    <div class="dv-ispod"><span>Jedna rečenica. Vidiš je samo ti.</span><span id="dvBroj" aria-hidden="true"></span></div>
    <button class="dv-btn dv-tamni" type="button" id="dvZapisi">${z ? 'Spremi promjenu' : 'Zapiši u svoju knjigu'}</button>
    ${z ? '<div class="dv-red"><button class="dv-link" type="button" id="dvOdustani">Odustani</button><button class="dv-link dv-crveni" type="button" id="dvObrisi">Obriši zapis</button></div>' : ''}
    <p class="dv-status" id="dvStatus" role="status"></p>`;
  const t = W.querySelector('#dvOdg'), b = W.querySelector('#dvZapisi'), br = W.querySelector('#dvBroj');
  const osvjezi = () => { const n = t.value.length; br.textContent = `${n}/${MAX}`; b.disabled = !cisto(t.value); };
  t.oninput = osvjezi; osvjezi();
  W.querySelectorAll('.dv-pon').forEach(x => x.onclick = () => {
    const p = P[+x.dataset.i], v = t.value.trim();
    t.value = (v ? `${v.replace(/[.,;]$/, '')}, ${p}` : `${PIT.pocetak || ''}${p}`).slice(0, MAX);
    osvjezi(); t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length);
  });
  b.onclick = () => {
    const v = cisto(t.value); if (!v) return;
    const k = knjiga(), stari = k.d[DANAS] || {};
    k.d[DANAS] = Object.assign({}, stari, { p: PIT.id, q: PIT.pitanje, t: v, at: Date.now() });
    if (!store.set(KLJUC, k)) { W.querySelector('#dvStatus').textContent = 'Zapis se nije spremio. Ima li preglednik dopušteno spremanje?'; return; }
    const novo = !stari.t; uredi = false;
    pisanje(novo ? 'novo' : ''); zaglavlje(); knjigaPopis(); tockica();
  };
  if (z) {
    W.querySelector('#dvOdustani').onclick = () => { uredi = false; pisanje(); };
    W.querySelector('#dvObrisi').onclick = () => {
      const k = knjiga(); delete k.d[DANAS]; store.set(KLJUC, k); uredi = false;
      pisanje(); zaglavlje(); knjigaPopis(); tockica();
      box.querySelector('#dvMost').innerHTML = '';
      const s = box.querySelector('#dvStatus'); if (s) s.textContent = 'Današnji zapis je obrisan.';
    };
  }
  if (z) t.focus({ preventScroll: true });
}

/* most prema Pismima: kad je stranica ispisana, a današnje pismo još nije zapečaćeno Amenom */
function most() {
  const W = box.querySelector('#dvMost'); if (!W) return;
  const pis = window.Pisma;
  if (!pis || !pis.amenDanas || pis.amenDanas() || !document.querySelector('#pismaBtn')) { W.innerHTML = ''; return; }
  W.innerHTML = `<button class="dv-most" type="button" id="dvPisma"><svg width="22" height="18" viewBox="0 0 22 18" aria-hidden="true"><rect x="1" y="1" width="20" height="16" rx="2" fill="#f6ecd2" stroke="#2a1d14" stroke-width="2"/><path d="M2 2l9 8 9-8" fill="none" stroke="#2a1d14" stroke-width="2"/><circle cx="11" cy="10" r="3" fill="#9c2a1d"/></svg><span><b>Danas ti je stiglo pismo</b><small>Pročitaj ga i reci Amen</small></span></button>`;
  W.querySelector('#dvPisma').onclick = () => { zatvori(); pis.otvori(); };
}

/* prije mjesec dana: molitva koja je uslišana postaje zahvala */
function prijeMjesec(poruka) {
  const W = box.querySelector('#dvPrije'); if (!W) return;
  if (poruka) { W.innerHTML = `<div class="dv-prije dv-hvala" role="status"><b>Hvala Bogu!</b><span>${esc(poruka)}</span></div>`; return; }
  const kand = zaPitati(knjiga(), DANAS);
  if (!kand.length) { W.innerHTML = ''; return; }
  const [d, z] = kand[0], n = razmak(DANAS, d);
  W.innerHTML = `<div class="dv-prije"><small>Tvoja rečenica od prije ${n} ${jd(n, 'dan', 'dana', 'dana')}</small>${z.q ? `<span class="dv-pq">${esc(z.q)}</span>` : ''}<p>„${esc(z.t)}”</p><span>Je li se nešto promijenilo? Molitva koja je uslišana postaje zahvala.</span>
    <div class="dv-red"><button class="dv-btn dv-zlatni" type="button" data-u="1">Da, uslišano!</button><button class="dv-btn dv-svijetli" type="button" data-u="0">Još molim</button></div></div>`;
  W.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = knjiga(); if (k.d[d]) { k.d[d].usl = b.dataset.u === '1'; store.set(KLJUC, k); }
    zaglavlje(); knjigaPopis(); tockica();
    if (b.dataset.u === '1') prijeMjesec(`Stranica ${rimski(stranica(k, d))} sada nosi pečat USLIŠANO.`); else prijeMjesec();
  });
}

function knjigaPopis() {
  const W = box.querySelector('#dvKnjiga'), F = box.querySelector('#dvFilt'); if (!W) return;
  const k = knjiga(), R = redom(k), usl = R.filter(d => k.d[d].usl).length;
  const br = box.querySelector('#dvKnjBr'); if (br) br.textContent = R.length ? `${R.length} ${jd(R.length, 'zapis', 'zapisa', 'zapisa')}${usl ? ` · ${usl} ${jd(usl, 'uslišana', 'uslišane', 'uslišanih')}` : ''}` : '';
  if (!usl && filt === 'usl') filt = 'sve';
  F.innerHTML = usl ? `<button type="button" class="dv-f${filt === 'sve' ? ' sad' : ''}" data-f="sve" aria-pressed="${filt === 'sve'}">Sve</button><button type="button" class="dv-f${filt === 'usl' ? ' sad' : ''}" data-f="usl" aria-pressed="${filt === 'usl'}">Uslišane</button>` : '';
  F.querySelectorAll('button').forEach(b => b.onclick = () => { filt = b.dataset.f; sviPrikazani = false; knjigaPopis(); });
  if (!R.length) { W.innerHTML = '<p class="dv-prazno">Ovdje će stajati tvoje stranice, jedna za svaki dan.</p>'; return; }
  const E = R.map((d, i) => [d, k.d[d], i + 1]).filter(([, z]) => filt !== 'usl' || z.usl).reverse();
  const V = sviPrikazani ? E : E.slice(0, PRVIH);
  W.innerHTML = V.map(([d, z, s]) => `<div class="dv-zap${z.usl ? ' usl' : ''}"><div class="dv-dat"><b>${rimski(s)}</b><span>${datum(d)}</span></div><div class="dv-tij">${z.q ? `<span class="dv-zq">${esc(z.q)}</span>` : ''}<p>„${esc(z.t)}”</p></div>${z.usl ? '<em class="dv-usl">Uslišano</em>' : ''}</div>`).join('')
    + (E.length > V.length ? `<button class="dv-link dv-jos" type="button" id="dvJos">Prikaži sve (${E.length})</button>` : '');
  const j = W.querySelector('#dvJos'); if (j) j.onclick = () => { sviPrikazani = true; knjigaPopis(); };
}

if (btn && box) {
  btn.onclick = () => otvori();
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) zatvori(); });
  window.addEventListener('storage', e => { if (e.key === KLJUC) tockica(); });
  tockica();
}
window.Dnevnik = {
  otvori, zatvori, ucitaj,
  zapisanoDanas: () => !!knjiga().d[kljucDana(new Date())],
  pitanjeDana: d => pitanjeDana(d || new Date())
};
})();
