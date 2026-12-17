/* Hodočasnik: Pisma. Svaki dan jedan svetac ili apostol piše hodočasniku u prvom licu.
   Ekran spaja ono što je dogovoreno na platnu „Profil hodočasnika” (promišljanja 19, 32–37):
   - pismo dana (tko piše, odakle, naslov, tekst, stih s navodom) i zbirka onih koji su ti pisali;
   - tri koraka: čitaj, razmisli (pitanje i tvoja rečenica), moli (30 sekundi tišine), pa Amen i pečat;
   - moja knjiga: pročitana pisma, tvoje rečenice i, nakon mjesec dana, pitanje je li molitva uslišana;
   - liturgijski dan i boja (liturgija.js), dijeljenje pisma (sustavni izbornik ili kopiranje).
   Pisma pišu agenti u bazu (igra.pisma, docs/agenti.md); igra preko javne funkcije pisma() dobiva samo odobrena i aktivna.
   Dok baza nema pisama (ili nema veze), vrijede pisma iz data/pisma.json. Izbor je isti za sve igrače:
   pismo s današnjim datumom, a bez njega pisma bez datuma redom po danu (dan se broji od 1. 1. 2026.).
   Tvoje rečenice ostaju samo na ovom uređaju (hodocasnik2:pisma), ne šalju se nikamo. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const KLJUC = 'hodocasnik2:pisma', PODACI = 'hodocasnik2:pisma-popis', TISINA = 30;
const pad = n => String(n).padStart(2, '0');
const kljucDana = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
const razmak = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
const EPOHA = Date.UTC(2026, 0, 1), danBroj = k => Math.floor((utc(k) - EPOHA) / 864e5);
const datum = k => `${+k.slice(8, 10)}. ${+k.slice(5, 7)}.`;
const MJESECI = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];
const jd = (n, a, b, c) => { const m = n % 10, s = n % 100; return m === 1 && s !== 11 ? a : (m >= 2 && m <= 4 && (s < 12 || s > 14) ? b : c); };
const SLIKE = new Set(['petar', 'franjo', 'klara', 'antun', 'duje', 'vlaho', 'nikola', 'pavao', 'josip', 'jelena']);   // likovi/album/sveci
const KORACI = ['Čitaj', 'Razmisli', 'Moli', 'Amen'];
const reduciraj = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ===== LITURGIJSKA BOJA ===== */
function boja(naziv) {
  const n = naziv || '';
  if (/Cvjetnica|Veliki petak|Duhovi|Petar i Pavao|Stjepan/.test(n)) return ['crvena', '#b3261e'];
  if (/Došašć|Korizm|Pepelnica|Veliki tjedan|Velika subota|Dušni dan/.test(n)) return ['ljubičasta', '#5b3480'];
  if (/kroz godinu/.test(n)) return ['zelena', '#3d7a3f'];
  return ['bijela', '#b8862a'];
}

/* ===== PISMA ===== */
let L = null, ucitava = null;
const valjano = x => x && x.id && x.ime && x.naslov && x.tekst;
function postavi(P) { L = (Array.isArray(P) ? P : []).filter(valjano); return L.length > 0; }
async function lokalna() {
  try { const r = await fetch('data/pisma.json', { cache: 'no-cache' }); return r.ok ? await r.json() : []; } catch (e) { return []; }
}
function ucitaj() {
  if (ucitava) return ucitava;
  const danas = kljucDana(new Date()), sp = store.get(PODACI);
  if (sp && Array.isArray(sp.L) && sp.dan === danas && postavi(sp.L)) return (ucitava = Promise.resolve(true));
  ucitava = (async () => {
    let P = null;
    if (window.Veza) try { P = await window.Veza.rpc('pisma'); } catch (e) { P = null; }
    if (Array.isArray(P) && P.filter(valjano).length) { postavi(P); store.set(PODACI, { dan: danas, izvor: 'baza', L: P }); return true; }
    if (sp && Array.isArray(sp.L) && sp.izvor === 'baza' && postavi(sp.L)) return true;   // jučerašnja iz baze bolja su od ugrađenih
    postavi(await lokalna());
    return L.length > 0;
  })();
  ucitava.then(ok => { if (!ok) ucitava = null; }, () => { ucitava = null; });
  return ucitava;
}
function pismoDana(danas) {
  if (!L || !L.length) return null;
  const tog = L.filter(x => x.dan === danas);
  if (tog.length) return tog.sort((a, b) => String(a.id).localeCompare(String(b.id)))[0];
  const bez = L.filter(x => !x.dan).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (!bez.length) return null;
  return bez[((danBroj(danas) % bez.length) + bez.length) % bez.length];
}

/* ===== MOJA KNJIGA (samo na uređaju) ===== */
const knjiga = () => { const k = store.get(KLJUC); return k && typeof k === 'object' && k.d ? k : { d: {} }; };
function zapisi(dan, p, promjena) {
  const k = knjiga(), z = k.d[dan] || { id: p.id, od: p.posiljatelj || '', ime: p.ime, naslov: p.naslov };
  Object.assign(z, promjena); k.d[dan] = z; store.set(KLJUC, k); return z;
}
const jucer = k => { const d = new Date(utc(k) - 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
function nizAmen(k, danas) {   // dani zaredom s Amen; ako danas još nije, broji se do jučer
  let n = 0, d = k.d[danas] && k.d[danas].amen ? danas : jucer(danas);
  for (; k.d[d] && k.d[d].amen; n++) d = jucer(d);
  return n;
}

/* ===== EKRAN ===== */
const box = $('#pisma'), btn = $('#pismaBtn');
let kamo = null, tajmer = null, P = null, DANAS = null;
function tockica() {
  if (!btn) return;
  const danas = kljucDana(new Date()), z = knjiga().d[danas], nova = !(z && z.amen) && !!(L && L.length);
  btn.classList.toggle('new', nova);
  const t = nova ? 'Pisma: današnje pismo te čeka' : 'Pisma';
  btn.setAttribute('aria-label', t); btn.title = t;
}
function lik(p, vel) {
  const id = String(p.posiljatelj || '').toLowerCase();
  if (SLIKE.has(id)) return `<span class="pi-lik" style="--v:${vel}px"><img src="likovi/album/sveci/${id}.png" alt="" width="${vel}" height="${vel}" decoding="async"></span>`;
  return `<span class="pi-lik pi-slovo" style="--v:${vel}px" aria-hidden="true">${esc((p.ime || '?').trim().charAt(0))}</span>`;
}
function odlomci(tekst) {
  const D = String(tekst).split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
  return D.map((d, i) => i ? `<p>${esc(d)}</p>` : `<p class="pi-prvi"><span class="pi-inic" aria-hidden="true">${esc(d.charAt(0))}</span><span class="sr">${esc(d.charAt(0))}</span>${esc(d.slice(1))}</p>`).join('');
}

async function otvori() {
  if (!box) return;
  kamo = document.activeElement;
  box.innerHTML = `<div class="pi" role="dialog" aria-modal="true" aria-labelledby="piT">
    <div class="pi-vrh"><button class="pi-x" type="button" id="piX" aria-label="Zatvori pisma"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>
      <h2 id="piT">Pisma</h2><span class="pi-chip" id="piBr"></span></div>
    <div class="pi-poz" aria-live="polite"><p class="pi-msg">Otvaram pisma…</p></div></div>`;
  box.hidden = false; document.documentElement.classList.add('pi-otvoren');
  box.querySelector('#piX').onclick = zatvori;
  box.querySelector('#piX').focus({ preventScroll: true });
  const ok = await ucitaj();
  if (box.hidden) return;
  DANAS = kljucDana(new Date()); P = pismoDana(DANAS);
  if (!ok || !P) { box.querySelector('.pi-poz').innerHTML = '<p class="pi-msg">Danas još nema pisma. Pogledaj ponovno malo kasnije.</p>'; return; }
  crtaj();
}
function zatvori() {
  if (!box || box.hidden) return;
  stani(); box.hidden = true; box.innerHTML = ''; box.classList.remove('tisina');
  document.documentElement.classList.remove('pi-otvoren'); tockica();
  if (kamo && kamo.focus && document.contains(kamo)) kamo.focus({ preventScroll: true });
}
const stani = () => { if (tajmer) { clearInterval(tajmer); tajmer = null; } };

function crtaj() {
  const k = knjiga(), z = k.d[DANAS] || {}, n = Object.keys(k.d).length;
  box.querySelector('#piBr').textContent = n ? `${n} ${jd(n, 'pismo', 'pisma', 'pisama')}` : 'Prvo pismo';
  const lit = window.Liturgija ? window.Liturgija.dan(new Date()) : '', [bn, bc] = boja(lit), d = new Date();
  const poz = box.querySelector('.pi-poz');
  poz.innerHTML = `
    <div class="pi-lit" style="--lb:${bc}"><span class="pi-tocka" aria-hidden="true"></span><div><small>Danas u Crkvi</small><b>${esc(lit || 'Dan Gospodnji')}</b><span>${d.getDate()}. ${MJESECI[d.getMonth()]} · boja: ${bn}</span></div></div>
    <article class="pi-list" aria-labelledby="piNas">
      <div class="pi-od">${lik(P, 50)}<div><small>Piše ti</small><b>${esc(P.ime)}</b>${P.mjesto ? `<span>${esc(P.mjesto)}</span>` : ''}</div></div>
      <ol class="pi-koraci" aria-label="Koraci"></ol>
      <h3 id="piNas">${esc(P.naslov)}</h3>
      <div class="pi-tekst">${odlomci(P.tekst)}</div>
      ${P.stih ? `<blockquote class="pi-stih">${esc(P.stih)}${P.navod ? ` <cite>${esc(P.navod)}</cite>` : ''}</blockquote>` : ''}
      <div class="pi-korak" id="piKorak"></div>
      <p class="pi-izvor">Zamišljeno pismo${P.izvor ? `, ${esc(P.izvor)}` : ''}.</p>
    </article>
    <div class="pi-dijeli"><button class="pi-btn pi-line" type="button" id="piDijeli">Podijeli pismo</button><p class="pi-status" id="piStatus" role="status"></p></div>
    <div id="piPrije"></div>
    <section class="pi-sek" aria-labelledby="piKnj"><div class="pi-sekh"><h3 id="piKnj">Moja knjiga</h3><span id="piKnjBr"></span></div><div id="piKnjiga"></div></section>
    <section class="pi-sek" aria-labelledby="piTko"><div class="pi-sekh"><h3 id="piTko">Tko ti je pisao</h3><span id="piTkoBr"></span></div><div class="pi-tko" id="piTkoL"></div></section>
    <p class="pi-nap">Pisma su zamišljena: sveci i apostoli govore u prvom licu, prema Evanđelju i predaji Crkve. Tvoje rečenice vidiš samo ti, na ovom uređaju.</p>`;
  box.querySelector('#piDijeli').onclick = dijeli;
  korak(z.amen ? 3 : (z.k || 0), z.amen ? 'gotovo' : '');
  prijeMjesec(); knjigaPopis(); tkoPopis();
}

function trakaKoraka(i) {
  const ol = box.querySelector('.pi-koraci'); if (!ol) return;
  ol.innerHTML = KORACI.map((t, j) => `<li class="${j < i ? 'gotov' : j === i ? 'sad' : ''}"${j === i ? ' aria-current="step"' : ''}><i></i>${t}</li>`).join('');
}
function korak(i, kako) {
  stani(); trakaKoraka(i); box.classList.toggle('tisina', i === 2);
  const K = box.querySelector('#piKorak'), z = knjiga().d[DANAS] || {}, ime = (P.ime || '').split(/[ ,]/)[0];
  if (i > 0 && i < 3) zapisi(DANAS, P, { k: i });
  if (i === 0) {
    K.innerHTML = `<button class="pi-btn pi-tamni" type="button" id="piDalje">Pročitano, idem razmisliti</button>`;
    K.querySelector('#piDalje').onclick = () => korak(1);
  } else if (i === 1) {
    K.innerHTML = `<div class="pi-pit"><small>${esc(ime)} te pita</small><p>${esc(P.pitanje || 'Što ti je iz ovog pisma ostalo u srcu?')}</p></div>
      <label class="pi-lab" for="piOdg">Tvoja rečenica <span>(vidiš je samo ti)</span></label>
      <textarea id="piOdg" class="pi-odg" rows="2" maxlength="160" placeholder="Jedna rečenica…">${esc(z.odg || '')}</textarea>
      <div class="pi-red"><button class="pi-btn pi-tamni" type="button" id="piZapisi">Zapiši i idi moliti</button><button class="pi-link" type="button" id="piBez">Dalje bez zapisa</button></div>`;
    const t = K.querySelector('#piOdg');
    K.querySelector('#piZapisi').onclick = () => { const v = t.value.replace(/\s+/g, ' ').trim().slice(0, 160); zapisi(DANAS, P, { odg: v || undefined }); korak(2); };
    K.querySelector('#piBez').onclick = () => korak(2);
    if (kako !== 'tiho') t.focus({ preventScroll: true });
  } else if (i === 2) {
    const R = 54, O = +(2 * Math.PI * R).toFixed(1);
    K.innerHTML = `<div class="pi-moli"><svg class="pi-krug" width="140" height="140" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="${R}" fill="none" stroke="#e2d2ab" stroke-width="6"/>
        <circle id="piLuk" cx="60" cy="60" r="${R}" fill="none" stroke="#9c2a1d" stroke-width="6" stroke-linecap="round" stroke-dasharray="${O}" stroke-dashoffset="${O}" transform="rotate(-90 60 60)"/>
        <rect x="52" y="54" width="16" height="40" rx="3" fill="#f6f1e4" stroke="#2a1d14" stroke-width="2"/>
        <path class="pi-plamen" d="M60 30c7 8 7 15 0 18-7-3-7-10 0-18z" fill="#ffb453" stroke="#c0392f" stroke-width="1.5"/></svg>
      <p class="pi-molitva">${esc(P.molitva || 'Isuse, evo me. Vidi me i ovdje.')}</p>
      <p class="pi-sekunde" id="piSek">${TISINA} sekundi tišine</p>
      <button class="pi-btn pi-amen" type="button" id="piAmen" hidden>Amen</button>
      <button class="pi-link" type="button" id="piRanije">Završi ranije</button></div>`;
    const luk = K.querySelector('#piLuk'), sek = K.querySelector('#piSek'), amen = K.querySelector('#piAmen'), ran = K.querySelector('#piRanije');
    const t0 = Date.now(), gotovo = () => { stani(); luk.style.strokeDashoffset = 0; sek.textContent = 'Tišina je gotova.'; amen.hidden = false; ran.hidden = true; amen.focus({ preventScroll: true }); };
    tajmer = setInterval(() => {
      const s = (Date.now() - t0) / 1000;
      if (s >= TISINA) return gotovo();
      luk.style.strokeDashoffset = (O * (1 - s / TISINA)).toFixed(1);
      const ost = Math.ceil(TISINA - s); sek.textContent = `${ost} ${jd(ost, 'sekunda', 'sekunde', 'sekundi')} tišine`;
    }, 250);
    amen.onclick = () => zapecati();
    ran.onclick = () => zapecati();
  } else {
    const k = knjiga(), n = Object.values(k.d).filter(x => x.amen).length, niz = nizAmen(k, DANAS);
    K.innerHTML = `<div class="pi-pecat-w"><svg class="pi-pecat${kako === 'novo' && !reduciraj() ? ' pada' : ''}" width="112" height="112" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="#9c2a1d"/><circle cx="50" cy="50" r="44" fill="none" stroke="#6e1b12" stroke-width="3"/>
        <circle cx="50" cy="50" r="34" fill="none" stroke="#e8a090" stroke-width="1.5" stroke-dasharray="3 3"/>
        <text x="50" y="58" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="900" font-size="21" fill="#fbe2d8">AMEN</text></svg>
      <p class="pi-gotovo"><b>${kako === 'novo' ? 'Pismo je u tvojoj knjizi.' : 'Današnje Amen je zapisano.'}</b> Sutra ti piše netko drugi.</p>
      <div class="pi-brojke"><div><b>${n}</b><span>${jd(n, 'Amen', 'Amena', 'Amena')} ukupno</span></div><div><b>${niz}</b><span>${jd(niz, 'dan', 'dana', 'dana')} zaredom</span></div></div></div>`;
  }
}
function zapecati() {
  stani(); box.classList.remove('tisina');
  zapisi(DANAS, P, { k: 3, amen: Date.now() });
  korak(3, 'novo'); knjigaPopis(); tkoPopis(); tockica();
  const n = Object.keys(knjiga().d).length; box.querySelector('#piBr').textContent = `${n} ${jd(n, 'pismo', 'pisma', 'pisama')}`;
}

/* prije mjesec dana si napisao…: molitva koja je uslišana postaje zahvala */
function prijeMjesec() {
  const W = box.querySelector('#piPrije'); if (!W) return;
  const k = knjiga(), kand = Object.entries(k.d).filter(([d, z]) => z.odg && z.usl === undefined && razmak(DANAS, d) >= 27 && razmak(DANAS, d) <= 40).sort((a, b) => a[0].localeCompare(b[0]));
  if (!kand.length) { W.innerHTML = ''; return; }
  const [d, z] = kand[0];
  W.innerHTML = `<div class="pi-prije"><small>Tvoja rečenica od prije ${razmak(DANAS, d)} dana</small><p>„${esc(z.odg)}”</p><span>Je li se nešto promijenilo? Molitva koja je uslišana postaje zahvala.</span>
    <div class="pi-red"><button class="pi-btn pi-zlatni" type="button" data-u="1">Da, uslišano!</button><button class="pi-btn pi-svijetli" type="button" data-u="0">Još molim</button></div></div>`;
  W.querySelectorAll('button').forEach(b => b.onclick = () => {
    const kk = knjiga(); if (kk.d[d]) { kk.d[d].usl = b.dataset.u === '1'; store.set(KLJUC, kk); }
    prijeMjesec(); knjigaPopis();
  });
}
function knjigaPopis() {
  const W = box.querySelector('#piKnjiga'); if (!W) return;
  const E = Object.entries(knjiga().d).sort((a, b) => b[0].localeCompare(a[0]));
  const br = box.querySelector('#piKnjBr'), usl = E.filter(([, z]) => z.usl).length;
  if (br) br.textContent = E.length ? `${E.length} ${jd(E.length, 'pismo', 'pisma', 'pisama')}${usl ? ` · ${usl} ${jd(usl, 'uslišana', 'uslišane', 'uslišanih')}` : ''}` : '';
  if (!E.length) { W.innerHTML = '<p class="pi-prazno">Ovdje će stajati pisma koja pročitaš.</p>'; return; }
  W.innerHTML = E.slice(0, 30).map(([d, z]) => `<div class="pi-zap"><span class="pi-dat">${datum(d)}</span><div><span class="pi-zn">${esc(z.ime)} · ${esc(z.naslov)}${z.usl ? ' <em class="pi-usl">uslišano</em>' : ''}</span>${z.odg ? `<p>„${esc(z.odg)}”</p>` : ''}</div>${z.amen ? '<i class="pi-mali-pecat" title="Amen" aria-label="Amen"></i>' : ''}</div>`).join('');
}
function tkoPopis() {
  const W = box.querySelector('#piTkoL'); if (!W) return;
  const M = new Map();
  for (const z of Object.values(knjiga().d)) { const id = z.od || z.ime; const m = M.get(id) || { od: z.od, ime: z.ime, n: 0 }; m.n++; M.set(id, m); }
  const A = [...M.values()].sort((a, b) => b.n - a.n || a.ime.localeCompare(b.ime));
  const br = box.querySelector('#piTkoBr'); if (br) br.textContent = A.length ? String(A.length) : '';
  W.innerHTML = A.length ? A.map(a => `<div class="pi-tk">${lik({ posiljatelj: a.od, ime: a.ime }, 52)}<span>${esc(a.ime.split(',')[0])}</span>${a.n > 1 ? `<small>${a.n}×</small>` : ''}</div>`).join('')
    : '<p class="pi-prazno">Svaki svetac i apostol koji ti piše ostaje u ovoj zbirci.</p>';
}

async function dijeli() {
  const t = `${P.ime} piše hodočasnicima: „${P.naslov}”\n${P.stih || ''}${P.navod ? ` (${P.navod})` : ''}\nhodocasnik.eu`.replace(/\n\n+/g, '\n');
  const st = box.querySelector('#piStatus');
  try {
    if (navigator.share) { await navigator.share({ title: 'Hodočasnik · Pismo dana', text: t }); return; }
    await navigator.clipboard.writeText(t); st.textContent = 'Kopirano. Zalijepi gdje želiš.';
  } catch (e) { if (e && e.name !== 'AbortError') st.textContent = 'Dijeljenje nije uspjelo na ovom uređaju.'; }
}

if (btn && box) {
  btn.onclick = () => otvori();
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) zatvori(); });
  ucitaj().then(tockica, () => { });
}
window.Pisma = { otvori, zatvori, ucitaj, pismoDana: d => pismoDana(d || kljucDana(new Date())) };
})();
