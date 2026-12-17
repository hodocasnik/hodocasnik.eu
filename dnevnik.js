/* Hodočasnik: Dnevnik hodočasnika. Svaki dan jedno pitanje i jedna tvoja rečenica, uz dan na putu od Rima do Jeruzalema.
   Izgled je tema igre (tlo, krem kartice s tamnoplavim obrubom i tvrdom sjenom, Cinzel za naslove, Nunito za pitanja i tekst):
   - gore naslikana postaja do koje si danas stigao (pozadina/<grad>.webp, isti crteži kao u sceni), s kilometrima;
   - tjedan u dnevniku (sedam pločica, današnja s plamenom), stranica u rimskim brojevima, dani zaredom, uslišane molitve;
   - pitanje dana, isto za sve igrače: za blagdan (Liturgija.dan) ili datum svoje pitanje, inače pitanja liturgijskog vremena
     (Liturgija.vrijeme: došašće, Božić, korizma, Uskrs, kroz godinu) redom po danu (dan se broji od 1. 1. 2026.); data/dnevnik.json;
   - jedna rečenica (najviše 160 znakova), ponude za brži početak, zeleni pečat ZAPISANO, „Promijeni” i „Obriši zapis”;
   - nakon 27 do 40 dana pitanje je li molitva uslišana (molitva koja je uslišana postaje zahvala);
   - moja knjiga: stranice sa sličicom postaje tog dana, uslišane posebno.
   Dan na putu čita se iz spremljenog dnevnog puta igre (hodocasnik2:YYYY-MM-DD, km), postaje iz Scena.ST.
   Zapisi ostaju samo na ovom uređaju (hodocasnik2:dnevnik) i ne šalju se nikamo. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const KLJUC = 'hodocasnik2:dnevnik', MAX = 160, PRVIH = 30, POZ_V = 2;
const pad = n => String(n).padStart(2, '0');
const kljucDana = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
const odUtc = t => { const d = new Date(t); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const razmak = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
const EPOHA = Date.UTC(2026, 0, 1), danBroj = k => Math.floor((utc(k) - EPOHA) / 864e5);
const datum = k => `${+k.slice(8, 10)}. ${+k.slice(5, 7)}.`;
const jucer = k => odUtc(utc(k) - 864e5);
const MJESECI = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];
const DANI = ['P', 'U', 'S', 'Č', 'P', 'S', 'N'], DANI_PUNO = ['ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota', 'nedjelja'];
const jd = (n, a, b, c) => { const m = n % 10, s = n % 100; return m === 1 && s !== 11 ? a : (m >= 2 && m <= 4 && (s < 12 || s > 14) ? b : c); };
function rimski(n) {
  let s = '';
  for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v; }
  return s || 'I';
}
const reduciraj = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const cisto = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, MAX);

/* ===== DAN NA PUTU (iz igre) ===== */
const ascii = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z]/g, '');
function postaje() { const S = window.Scena && window.Scena.ST; return Array.isArray(S) && S.length ? S : [{ n: 'Rim', g: 'Rima', km: 0 }]; }
function naPutu(dan, zapis) {   // { km, n (ime postaje), g (genitiv), slika, gotovo }
  const sv = store.get('hodocasnik2:' + dan);
  let km = sv && typeof sv.km === 'number' ? sv.km : (zapis && typeof zapis.km === 'number' ? zapis.km : null);
  if (km === null) return null;
  km = Math.max(0, Math.min(1200, Math.round(km)));
  const ST = postaje(); let s = ST[0];
  for (const x of ST) if (x.km <= km) s = x;
  return { km, n: s.n, g: s.g || s.n, slika: `pozadina/${ascii(s.n)}.webp?v=${POZ_V}`, gotovo: !!(sv ? sv.phase === 'end' : zapis && zapis.gotovo) };
}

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

/* ===== IKONE (piksel, kao u izborniku) ===== */
const PERO = '<svg width="14" height="14" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true"><rect x="10" y="1" width="2" height="1" fill="currentColor"/><rect x="9" y="2" width="2" height="1" fill="currentColor"/><rect x="8" y="3" width="2" height="1" fill="currentColor"/><rect x="7" y="4" width="2" height="1" fill="currentColor"/><rect x="6" y="5" width="2" height="1" fill="currentColor"/><rect x="5" y="6" width="2" height="1" fill="currentColor"/><rect x="4" y="7" width="2" height="1" fill="currentColor"/><rect x="3" y="8" width="2" height="1" fill="currentColor"/><rect x="2" y="9" width="2" height="2" fill="currentColor"/><rect x="1" y="11" width="2" height="2" fill="currentColor"/></svg>';
const LOKOT = '<svg width="12" height="14" viewBox="0 0 12 14" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="1" width="6" height="1" fill="currentColor"/><rect x="2" y="2" width="1" height="4" fill="currentColor"/><rect x="9" y="2" width="1" height="4" fill="currentColor"/><rect x="1" y="6" width="10" height="7" fill="currentColor"/><rect x="5" y="8" width="2" height="3" fill="#1f2740"/></svg>';
const PLAMEN = '<svg width="12" height="14" viewBox="0 0 12 14" shape-rendering="crispEdges" aria-hidden="true"><rect x="5" y="1" width="2" height="2" fill="#ffb453"/><rect x="4" y="3" width="4" height="2" fill="#ffb453"/><rect x="3" y="5" width="6" height="3" fill="#ffb453"/><rect x="2" y="8" width="8" height="4" fill="#ffb453"/><rect x="5" y="8" width="2" height="3" fill="#fff4dc"/><rect x="3" y="12" width="6" height="1" fill="#e0892e"/></svg>';
function pecat(tekst, dat, mali) {   // zeleni okrugli pečat, kao „zajedno” na kraju dana
  const v = mali ? 58 : 84;
  return `<svg class="dv-pecat${mali ? ' mali' : ''}" width="${v}" height="${v}" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="38" fill="rgba(67,112,42,.08)" stroke="#43702a" stroke-width="3.5"/><circle cx="42" cy="42" r="31" fill="none" stroke="#43702a" stroke-width="1.5" stroke-dasharray="3 3"/>
    <text x="42" y="${dat ? 42 : 47}" text-anchor="middle" textLength="50" lengthAdjust="spacingAndGlyphs" font-family="Cinzel, Georgia, serif" font-weight="700" font-size="12.5" fill="#43702a">${tekst}</text>${dat ? `<text x="42" y="56" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="11" fill="#43702a">${dat}</text>` : ''}</svg>`;
}

/* ===== EKRAN ===== */
const box = $('#dnevnik'), btn = $('#dnevnikBtn');
let kamo = null, DANAS = null, DAT = null, PIT = null, uredi = false, filt = 'sve', sviPrikazani = false;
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
    <div class="dv-vrh"><h2 id="dvT"><small>Hodočasnik</small>Dnevnik</h2><span class="dv-chip" title="Zapisi ostaju samo na ovom uređaju">${LOKOT}Samo tvoj</span><button class="dv-x" type="button" id="dvX">Zatvori</button></div>
    <p class="dv-pod" id="dvPod"></p>
    <div class="dv-poz" aria-live="polite"><p class="dv-msg">Otvaram dnevnik…</p></div></div>`;
  box.hidden = false; document.documentElement.classList.add('dv-otvoren');
  box.querySelector('#dvX').onclick = zatvori;
  box.querySelector('#dvX').focus({ preventScroll: true });
  await ucitaj();
  if (box.hidden) return;
  DAT = new Date(); DANAS = kljucDana(DAT);
  const z = knjiga().d[DANAS], dn = pitanjeDana(DAT);
  PIT = z && z.q && z.p !== dn.id ? { id: z.p, pitanje: z.q } : dn;   // zapisana stranica čuva svoje pitanje
  crtaj();
}
function zatvori() {
  if (!box || box.hidden) return;
  box.hidden = true; box.innerHTML = '';
  document.documentElement.classList.remove('dv-otvoren'); tockica();
  if (kamo && kamo.focus && document.contains(kamo)) kamo.focus({ preventScroll: true });
}

function crtaj() {
  const d = DAT, lit = window.Liturgija ? window.Liturgija.dan(d) : '', put = naPutu(DANAS);
  const natpis = !put || put.km === 0 ? '<b>Rim</b><span>Današnji put počinje ovdje</span>'
    : `<b>${put.km >= 1200 ? 'Jeruzalem' : esc(put.n)}</b><span>${put.gotovo ? 'Danas' : 'Danas zasad'}: do ${esc(put.g)} · ${put.km} km</span>`;
  box.querySelector('.dv-poz').innerHTML = `
    <figure class="dv-slika">
      <img src="${put ? put.slika : `pozadina/rim.webp?v=${POZ_V}`}" alt="" width="688" height="384" decoding="async">
      <span class="dv-datum">${d.getDate()}. ${MJESECI[d.getMonth()]}${lit ? ` · ${esc(lit)}` : ''}</span>
      <figcaption class="dv-gdje">${natpis}</figcaption>
    </figure>
    <div class="dv-tjedan" id="dvTjedan" aria-label="Tjedan u dnevniku"></div>
    <article class="dv-list" aria-labelledby="dvPit">
      <small class="dv-oz" id="dvOz"></small>
      <h3 id="dvPit">${esc(PIT.pitanje)}</h3>
      <div id="dvPis"></div>
    </article>
    <div id="dvMost"></div>
    <div id="dvPrije"></div>
    <section class="dv-sek" aria-labelledby="dvKnj"><div class="dv-sekh"><h3 id="dvKnj">Moja knjiga</h3><div class="dv-filt" id="dvFilt"></div></div><div id="dvKnjiga"></div></section>
    <p class="dv-nap">${LOKOT} Dnevnik je samo tvoj. Zapisi ostaju na ovom uređaju i ne šalju se nikamo, pa ih ne vidi ni urednički tim. Ako obrišeš podatke preglednika, brišu se i zapisi.</p>`;
  const img = box.querySelector('.dv-slika img');
  img.onerror = () => { img.onerror = null; img.src = `pozadina/rim.webp?v=${POZ_V}`; };
  zaglavlje(); pisanje(); prijeMjesec(); knjigaPopis();
}
function zaglavlje() {
  const k = knjiga(), n = Object.keys(k.d).length, niz = nizDana(k, DANAS), usl = Object.values(k.d).filter(z => z.usl).length, s = stranica(k, DANAS);
  box.querySelector('#dvPod').textContent = `${n} ${jd(n, 'stranica', 'stranice', 'stranica')} · ${niz} ${jd(niz, 'dan', 'dana', 'dana')} zaredom · ${usl} ${jd(usl, 'uslišana', 'uslišane', 'uslišanih')}`;
  box.querySelector('#dvOz').textContent = `Stranica ${rimski(s)} · pitanje dana`;
  // tjedan: od ponedjeljka do nedjelje, kao vatrice
  const dow = (DAT.getDay() + 6) % 7, pon = utc(DANAS) - dow * 864e5;
  box.querySelector('#dvTjedan').innerHTML = DANI.map((x, i) => {
    const dan = odUtc(pon + i * 864e5), z = k.d[dan], danas = dan === DANAS, buduci = dan > DANAS;
    const st = z ? 'Zapisano' : buduci ? 'Još nije' : danas ? 'Čeka te' : 'Prazno';
    return `<div class="dv-td${z ? ' pun' : ''}${danas ? ' danas' : ''}${buduci ? ' sutra' : ''}" title="${DANI_PUNO[i]}: ${st}"><span>${x}</span><i>${z ? PERO : danas ? PLAMEN : ''}</i><span class="sr">${DANI_PUNO[i]}: ${st}</span></div>`;
  }).join('') + `<div class="dv-niz"><b>${niz}</b><span>${jd(niz, 'dan', 'dana', 'dana')}<br>zaredom</span></div>`;
}

function pisanje(kako) {
  const W = box.querySelector('#dvPis'), z = knjiga().d[DANAS];
  if (z && !uredi) {
    const k = knjiga();
    W.innerHTML = `<div class="dv-zapisano"><p class="dv-zapis">${esc(z.t)}</p><span class="dv-pw${kako === 'novo' && !reduciraj() ? ' pada' : ''}">${pecat('ZAPISANO', datum(DANAS))}</span></div>
      ${kako === 'novo' ? `<p class="dv-gotovo" role="status"><b>Stranica ${rimski(stranica(k, DANAS))} je ispisana.</b> Sutra te čeka novo pitanje.</p>` : ''}
      <div class="dv-red"><button class="dv-link" type="button" id="dvPromijeni">Promijeni</button></div>`;
    W.querySelector('#dvPromijeni').onclick = () => { uredi = true; pisanje(); };
    most();
    return;
  }
  const P = PIT.ponude && PIT.ponude.length ? PIT.ponude.slice(0, 4) : [];
  W.innerHTML = `${P.length ? `<div class="dv-ponude" role="group" aria-label="Za brži početak">${P.map((p, i) => `<button class="dv-pon" type="button" data-i="${i}">${esc(p)}</button>`).join('')}</div>` : ''}
    <label class="sr" for="dvOdg">Tvoja rečenica</label>
    <textarea id="dvOdg" class="dv-odg" rows="3" maxlength="${MAX}" placeholder="${esc(PIT.pocetak ? PIT.pocetak.trim() + '…' : 'Jedna rečenica…')}">${esc(z ? z.t : '')}</textarea>
    <div class="dv-ispod"><span>Jedna rečenica. Vidiš je samo ti.</span><span id="dvBroj" aria-hidden="true"></span></div>
    <button class="btn dv-zapisi" type="button" id="dvZapisi">${PERO}<span>${z ? 'Spremi promjenu' : 'Zapiši u dnevnik'}</span></button>
    ${z ? '<div class="dv-red"><button class="dv-link" type="button" id="dvOdustani">Odustani</button><button class="dv-link dv-crveni" type="button" id="dvObrisi">Obriši zapis</button></div>' : ''}
    <p class="dv-status" id="dvStatus" role="status"></p>`;
  const t = W.querySelector('#dvOdg'), b = W.querySelector('#dvZapisi'), br = W.querySelector('#dvBroj');
  const osvjezi = () => { br.textContent = `${t.value.length}/${MAX}`; b.disabled = !cisto(t.value); };
  t.oninput = osvjezi; osvjezi();
  W.querySelectorAll('.dv-pon').forEach(x => x.onclick = () => {
    const p = P[+x.dataset.i], v = t.value.trim();
    t.value = (v ? `${v.replace(/[.,;]$/, '')}, ${p}` : `${PIT.pocetak || ''}${p}`).slice(0, MAX);
    osvjezi(); t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length);
  });
  b.onclick = () => {
    const v = cisto(t.value); if (!v) return;
    const k = knjiga(), stari = k.d[DANAS] || {}, put = naPutu(DANAS);
    k.d[DANAS] = Object.assign({}, stari, { p: PIT.id, q: PIT.pitanje, t: v, at: Date.now() }, put ? { km: put.km, gotovo: put.gotovo } : {});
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
    t.focus({ preventScroll: true });
  }
}

/* most prema Pismima: kad je stranica ispisana, a današnje pismo još nije zapečaćeno Amenom */
function most() {
  const W = box.querySelector('#dvMost'); if (!W) return;
  const pis = window.Pisma;
  if (!pis || !pis.amenDanas || pis.amenDanas() || !document.querySelector('#pismaBtn')) { W.innerHTML = ''; return; }
  W.innerHTML = `<button class="ghost dv-most" type="button" id="dvPisma"><svg width="22" height="22" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true"><rect x="1" y="2" width="12" height="10" fill="#1f1724"/><rect x="2" y="3" width="10" height="8" fill="#fff1b8"/><rect x="3" y="4" width="1" height="1" fill="#1f1724"/><rect x="10" y="4" width="1" height="1" fill="#1f1724"/><rect x="4" y="5" width="1" height="1" fill="#1f1724"/><rect x="9" y="5" width="1" height="1" fill="#1f1724"/><rect x="5" y="6" width="4" height="1" fill="#1f1724"/><rect x="6" y="6" width="2" height="3" fill="#c0392f"/></svg><span><b>Danas ti je stiglo pismo</b><small>Pročitaj ga i reci Amen</small></span></button>`;
  W.querySelector('#dvPisma').onclick = () => { zatvori(); pis.otvori(); };
}

/* prije mjesec dana: molitva koja je uslišana postaje zahvala */
function prijeMjesec(poruka) {
  const W = box.querySelector('#dvPrije'); if (!W) return;
  if (poruka) { W.innerHTML = `<div class="dv-prije dv-hvala" role="status">${pecat('USLIŠANO', '', true)}<div><b>Hvala Bogu!</b><span>${esc(poruka)}</span></div></div>`; return; }
  const kand = zaPitati(knjiga(), DANAS);
  if (!kand.length) { W.innerHTML = ''; return; }
  const [d, z] = kand[0], n = razmak(DANAS, d);
  W.innerHTML = `<div class="dv-prije"><small>Tvoja rečenica od prije ${n} ${jd(n, 'dan', 'dana', 'dana')}</small>${z.q ? `<span class="dv-pq">${esc(z.q)}</span>` : ''}<p>${esc(z.t)}</p><span class="dv-pt">Je li se nešto promijenilo? Molitva koja je uslišana postaje zahvala.</span>
    <div class="dv-dva"><button class="btn gold" type="button" data-u="1">Da, uslišano!</button><button class="btn tirk" type="button" data-u="0">Još molim</button></div></div>`;
  W.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = knjiga(); if (k.d[d]) { k.d[d].usl = b.dataset.u === '1'; store.set(KLJUC, k); }
    zaglavlje(); knjigaPopis(); tockica();
    if (b.dataset.u === '1') prijeMjesec(`Stranica ${rimski(stranica(k, d))} sada nosi pečat USLIŠANO.`); else prijeMjesec();
  });
}

function knjigaPopis() {
  const W = box.querySelector('#dvKnjiga'), F = box.querySelector('#dvFilt'); if (!W) return;
  const k = knjiga(), R = redom(k), usl = R.filter(d => k.d[d].usl).length;
  if (!usl && filt === 'usl') filt = 'sve';
  F.innerHTML = usl ? `<button type="button" class="dv-f${filt === 'sve' ? ' sad' : ''}" data-f="sve" aria-pressed="${filt === 'sve'}">Sve · ${R.length}</button><button type="button" class="dv-f${filt === 'usl' ? ' sad' : ''}" data-f="usl" aria-pressed="${filt === 'usl'}">Uslišane · ${usl}</button>`
    : (R.length ? `<span class="dv-br">${R.length} ${jd(R.length, 'stranica', 'stranice', 'stranica')}</span>` : '');
  F.querySelectorAll('button').forEach(b => b.onclick = () => { filt = b.dataset.f; sviPrikazani = false; knjigaPopis(); });
  if (!R.length) { W.innerHTML = '<p class="dv-prazno">Ovdje će stajati tvoje stranice, jedna za svaki dan na putu.</p>'; return; }
  const E = R.map((d, i) => [d, k.d[d], i + 1]).filter(([, z]) => filt !== 'usl' || z.usl).reverse();
  const V = sviPrikazani ? E : E.slice(0, PRVIH);
  W.innerHTML = `<ol class="dv-popis">${V.map(([d, z, s]) => {
    const put = naPutu(d, z);
    return `<li class="dv-zap${z.usl ? ' usl' : ''}">
      <span class="dv-mini">${put ? `<img src="${put.slika}" alt="" width="688" height="384" loading="lazy" decoding="async">` : ''}<b>${rimski(s)}</b></span>
      <div class="dv-tij"><span class="dv-zm">${datum(d)}${put && put.km > 0 ? ` · do ${esc(put.g)} · ${put.km} km` : ''}</span>${z.q ? `<span class="dv-zq">${esc(z.q)}</span>` : ''}<p>${esc(z.t)}</p></div>
      ${z.usl ? `<span class="dv-uslz" title="Uslišano">${pecat('USLIŠANO', '', true)}</span>` : ''}</li>`;
  }).join('')}</ol>` + (E.length > V.length ? `<button class="dv-link dv-jos" type="button" id="dvJos">Prikaži sve (${E.length})</button>` : '');
  W.querySelectorAll('.dv-mini img').forEach(im => { im.onerror = () => { im.remove(); }; });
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
