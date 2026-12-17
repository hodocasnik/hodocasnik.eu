/* Hodočasnik: Dnevnik. Svaki dan jedno pitanje i jedna tvoja rečenica. Izgled prema prozoru 35 na platnu „Profil hodočasnika”
   (Moj odgovor na pitanje dana: pergament, stranica s dvostrukim crvenim obrubom, rečenica pisana rukom), a dijeljenje prema
   prozoru 36 (Promišljanje za podijeliti: okomita kartica za priču, WhatsApp, Priča, Kopiraj).
   - pitanje dana, isto za sve igrače: za blagdan (Liturgija.dan) ili datum svoje pitanje, inače pitanja liturgijskog vremena
     (Liturgija.vrijeme: došašće, Božić, korizma, Uskrs, kroz godinu) redom po danu (dan se broji od 1. 1. 2026.); data/dnevnik.json;
   - jedna rečenica (najviše 160 znakova), ponude za brži početak, „Zapisano”, „Promijeni” i „Obriši zapis”;
   - podijeli molitvu: samo kad igrač to sam odabere; kartica 1080×1920 crta se u pregledniku (canvas), s likom iz ormara,
     pitanjem, rečenicom i postajom do koje je igrač danas stigao (dnevni put igre, hodocasnik2:YYYY-MM-DD); nadimak po želji;
   - nakon 27 do 40 dana pitanje je li molitva uslišana (molitva koja je uslišana postaje zahvala);
   - moja knjiga: sve stranice, uslišane posebno.
   Zapisi ostaju samo na ovom uređaju (hodocasnik2:dnevnik) i ne šalju se nikamo; podijeljena kartica ide samo kamo je igrač pošalje. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const KLJUC = 'hodocasnik2:dnevnik', MAX = 160, PRVIH = 30;
const pad = n => String(n).padStart(2, '0');
const kljucDana = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
const odUtc = t => { const d = new Date(t); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const razmak = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
const EPOHA = Date.UTC(2026, 0, 1), danBroj = k => Math.floor((utc(k) - EPOHA) / 864e5);
const datum = k => `${+k.slice(8, 10)}. ${+k.slice(5, 7)}.`;
const jd = (n, a, b, c) => { const m = n % 10, s = n % 100; return m === 1 && s !== 11 ? a : (m >= 2 && m <= 4 && (s < 12 || s > 14) ? b : c); };
function rimski(n) {
  let s = '';
  for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v; }
  return s || 'I';
}
const cisto = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, MAX);
const LOKOT = '<svg width="10" height="12" viewBox="0 0 20 22" aria-hidden="true"><rect x="3" y="10" width="14" height="11" rx="2" fill="currentColor"/><path d="M6 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
const IKS = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="3"/></svg>';

/* ===== DAN NA PUTU (iz igre, za karticu) ===== */
function postaje() { const S = window.Scena && window.Scena.ST; return Array.isArray(S) && S.length ? S : [{ n: 'Rim', g: 'Rima', km: 0 }]; }
function naPutu(dan) {
  const sv = store.get('hodocasnik2:' + dan);
  if (!sv || typeof sv.km !== 'number') return null;
  const km = Math.max(0, Math.min(1200, Math.round(sv.km))), ST = postaje(); let s = ST[0];
  for (const x of ST) if (x.km <= km) s = x;
  return { km, n: s.n, g: s.g || s.n };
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
const redom = k => Object.keys(k.d).sort();
const stranica = (k, dan) => { const R = redom(k), i = R.indexOf(dan); return i < 0 ? R.filter(x => x < dan).length + 1 : i + 1; };
const zaPitati = (k, danas) => Object.entries(k.d)
  .filter(([d, z]) => z.t && z.usl === undefined && razmak(danas, d) >= 27 && razmak(danas, d) <= 40)
  .sort((a, b) => a[0].localeCompare(b[0]));

/* ===== EKRAN ===== */
const box = $('#dnevnik'), btn = $('#dnevnikBtn');
let kamo = null, DANAS = null, DAT = null, PIT = null, uredi = false, filt = 'sve', sviPrikazani = false;
let KARTA = null;   // { file, tekst } kartica za dijeljenje, pripremljena unaprijed: Safari dopušta navigator.share samo odmah na dodir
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
    <div class="dv-vrh"><button class="dv-x" type="button" id="dvX" aria-label="Zatvori dnevnik">${IKS}</button><h2 id="dvT">Dnevnik</h2><span class="dv-chip" title="Zapisi ostaju samo na ovom uređaju">${LOKOT}privatno</span></div>
    <div class="dv-poz" aria-live="polite"><p class="dv-msg">Otvaram dnevnik…</p></div></div>
    <div class="dv-sheet" id="dvSheet" hidden></div>`;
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
  box.hidden = true; box.innerHTML = ''; KARTA = null;
  document.documentElement.classList.remove('dv-otvoren'); tockica();
  if (kamo && kamo.focus && document.contains(kamo)) kamo.focus({ preventScroll: true });
}

function crtaj() {
  box.querySelector('.dv-poz').innerHTML = `
    <article class="dv-list" aria-labelledby="dvPit">
      <p class="dv-oz" id="dvOz"></p>
      <h3 id="dvPit">${esc(PIT.pitanje)}</h3>
      <div id="dvPis"></div>
    </article>
    <div id="dvMost"></div>
    <div id="dvPrije"></div>
    <section class="dv-sek" aria-labelledby="dvKnj"><div class="dv-sekh"><h3 id="dvKnj">Moja knjiga</h3><span id="dvKnjBr"></span></div><div class="dv-filt" id="dvFilt"></div><div id="dvKnjiga"></div></section>
    <p class="dv-nap">Dnevnik je samo tvoj. Zapisi ostaju na ovom uređaju i ne šalju se nikamo. Molitvu dijeliš samo ako to sam odabereš.</p>`;
  zaglavlje(); pisanje(); prijeMjesec(); knjigaPopis();
}
function zaglavlje() { box.querySelector('#dvOz').textContent = `Pitanje dana · stranica ${rimski(stranica(knjiga(), DANAS))}`; }

function pisanje(kako) {
  const W = box.querySelector('#dvPis'), z = knjiga().d[DANAS];
  if (z && !uredi) {
    W.innerHTML = `<div class="dv-zapisano${kako === 'novo' ? ' dv-poj' : ''}">
        <p class="dv-oz">Zapisano · ${datum(DANAS)}</p>
        <p class="dv-zapis">${esc(z.t)}</p>
        <div class="dv-red"><button class="dv-mali" type="button" id="dvPromijeni">Promijeni</button><button class="dv-mali dv-tamni" type="button" id="dvDijeli">Podijeli molitvu</button></div>
      </div>
      ${kako === 'novo' ? `<p class="dv-gotovo dv-poj" role="status">Stranica ${rimski(stranica(knjiga(), DANAS))} je ispisana. Sutra te čeka novo pitanje.</p>` : ''}`;
    W.querySelector('#dvPromijeni').onclick = () => { uredi = true; pisanje(); };
    W.querySelector('#dvDijeli').onclick = () => dijeli();
    most();
    return;
  }
  const P = PIT.ponude && PIT.ponude.length ? PIT.ponude.slice(0, 4) : [];
  W.innerHTML = `${P.length ? `<div class="dv-ponude" role="group" aria-label="Za brži početak">${P.map((p, i) => `<button class="dv-pon" type="button" data-i="${i}" aria-pressed="false">${esc(p)}</button>`).join('')}</div>` : ''}
    <label class="sr" for="dvOdg">Tvoja rečenica</label>
    <textarea id="dvOdg" class="dv-odg" rows="2" maxlength="${MAX}" placeholder="${esc(PIT.pocetak ? PIT.pocetak.trim() + '…' : 'Jedna rečenica…')}">${esc(z ? z.t : '')}</textarea>
    <p class="dv-ispod"><span>Jedna rečenica. Vidiš je samo ti.</span><span id="dvBroj" aria-hidden="true"></span></p>
    <button class="dv-btn" type="button" id="dvZapisi">${z ? 'Spremi promjenu' : 'Zapiši u svoju knjigu'}</button>
    ${z ? '<div class="dv-red"><button class="dv-link" type="button" id="dvOdustani">Odustani</button><button class="dv-link dv-crveni" type="button" id="dvObrisi">Obriši zapis</button></div>' : ''}
    <p class="dv-status" id="dvStatus" role="status"></p>`;
  const t = W.querySelector('#dvOdg'), b = W.querySelector('#dvZapisi'), br = W.querySelector('#dvBroj');
  const osvjezi = () => {
    br.textContent = `${t.value.length}/${MAX}`; b.disabled = !cisto(t.value);
    W.querySelectorAll('.dv-pon').forEach(x => { const on = t.value.includes(P[+x.dataset.i]); x.classList.toggle('sad', on); x.setAttribute('aria-pressed', on); });
  };
  t.oninput = osvjezi; osvjezi();
  W.querySelectorAll('.dv-pon').forEach(x => x.onclick = () => {
    const p = P[+x.dataset.i], v = t.value.trim();
    if (v.includes(p)) return t.focus({ preventScroll: true });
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
    t.focus({ preventScroll: true });
  }
}

/* most prema Pismima: kad je stranica ispisana, a današnje pismo još nije zapečaćeno Amenom */
function most() {
  const W = box.querySelector('#dvMost'); if (!W) return;
  const pis = window.Pisma;
  if (!pis || !pis.amenDanas || pis.amenDanas() || !document.querySelector('#pismaBtn')) { W.innerHTML = ''; return; }
  W.innerHTML = `<button class="dv-most" type="button" id="dvPisma"><svg width="22" height="22" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true"><rect x="1" y="2" width="12" height="10" fill="#1f1724"/><rect x="2" y="3" width="10" height="8" fill="#fff1b8"/><rect x="3" y="4" width="1" height="1" fill="#1f1724"/><rect x="10" y="4" width="1" height="1" fill="#1f1724"/><rect x="4" y="5" width="1" height="1" fill="#1f1724"/><rect x="9" y="5" width="1" height="1" fill="#1f1724"/><rect x="5" y="6" width="4" height="1" fill="#1f1724"/><rect x="6" y="6" width="2" height="3" fill="#c0392f"/></svg><span><b>Danas ti je stiglo pismo</b><small>Pročitaj ga i reci Amen</small></span></button>`;
  W.querySelector('#dvPisma').onclick = () => { zatvori(); pis.otvori(); };
}

/* prije mjesec dana: molitva koja je uslišana postaje zahvala */
function prijeMjesec(poruka) {
  const W = box.querySelector('#dvPrije'); if (!W) return;
  if (poruka) { W.innerHTML = `<div class="dv-prije dv-poj" role="status"><p class="dv-oz">Hvala Bogu!</p><p class="dv-pp">${esc(poruka)}</p></div>`; return; }
  const kand = zaPitati(knjiga(), DANAS);
  if (!kand.length) { W.innerHTML = ''; return; }
  const [d, z] = kand[0], n = razmak(DANAS, d);
  W.innerHTML = `<div class="dv-prije"><p class="dv-oz">Tvoja rečenica od prije ${n} ${jd(n, 'dan', 'dana', 'dana')}</p><p class="dv-pq">„${esc(z.t)}”</p><p class="dv-pp">Je li se nešto promijenilo? Molitva koja je uslišana postaje zahvala.</p>
    <div class="dv-dva"><button class="dv-da" type="button" data-u="1">Da, uslišano!</button><button class="dv-jos" type="button" data-u="0">Još molim</button></div></div>`;
  W.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = knjiga(); if (k.d[d]) { k.d[d].usl = b.dataset.u === '1'; store.set(KLJUC, k); }
    knjigaPopis(); tockica();
    if (b.dataset.u === '1') prijeMjesec(`Stranica ${rimski(stranica(k, d))} sada nosi oznaku USLIŠANO.`); else prijeMjesec();
  });
}

function knjigaPopis() {
  const W = box.querySelector('#dvKnjiga'), F = box.querySelector('#dvFilt'); if (!W) return;
  const k = knjiga(), R = redom(k), usl = R.filter(d => k.d[d].usl).length;
  const br = box.querySelector('#dvKnjBr'); if (br) br.textContent = R.length ? `${R.length} ${jd(R.length, 'zapis', 'zapisa', 'zapisa')}${usl ? ` · ${usl} ${jd(usl, 'uslišana', 'uslišane', 'uslišanih')}` : ''}` : '';
  if (!usl && filt === 'usl') filt = 'sve';
  F.innerHTML = usl ? `<button type="button" class="dv-f${filt === 'sve' ? ' sad' : ''}" data-f="sve" aria-pressed="${filt === 'sve'}">Sve</button><button type="button" class="dv-f${filt === 'usl' ? ' sad' : ''}" data-f="usl" aria-pressed="${filt === 'usl'}">Uslišane</button>` : '';
  F.querySelectorAll('button').forEach(b => b.onclick = () => { filt = b.dataset.f; sviPrikazani = false; knjigaPopis(); });
  if (!R.length) { W.innerHTML = '<p class="dv-prazno">Ovdje će stajati tvoje rečenice, jedna za svaki dan.</p>'; return; }
  const E = R.map(d => [d, k.d[d]]).filter(([, z]) => filt !== 'usl' || z.usl).reverse();
  const V = sviPrikazani ? E : E.slice(0, PRVIH);
  W.innerHTML = V.map(([d, z]) => `<div class="dv-zap"><span class="dv-dat">${datum(d)}</span><div class="dv-tij"><div class="dv-zr"><span class="dv-zq">${esc(z.q || '')}</span>${z.usl ? '<em class="dv-usl">Uslišano</em>' : ''}</div><p>„${esc(z.t)}”</p></div></div>`).join('')
    + (E.length > V.length ? `<button class="dv-link dv-sve" type="button" id="dvSve">Prikaži sve (${E.length})</button>` : '');
  const j = W.querySelector('#dvSve'); if (j) j.onclick = () => { sviPrikazani = true; knjigaPopis(); };
}

/* ===== PODIJELI MOLITVU (prozor 36) ===== */
const W_K = 1080, H_K = 1920, S_K = H_K / 420;   // kartica se crta u jedinicama 236×420 (kao na platnu) pa uveća
const slika = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function redovi(g, tekst, sirina) {
  const R = [], rijeci = String(tekst).split(/\s+/); let red = '';
  for (const r of rijeci) { const t = red ? red + ' ' + r : r; if (g.measureText(t).width > sirina && red) { R.push(red); red = r; } else red = t; }
  if (red) R.push(red);
  return R;
}
const zaobljeno = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
function tekstDijeljenja(z) { return `„${z.t}”\n${z.q || ''}\nMoja molitva iz Dnevnika hodočasnika · hodocasnik.eu`.replace(/\n\n+/g, '\n'); }
async function nacrtaj(z, potpis) {
  try { await Promise.all(['700 17px Cinzel', 'italic 500 16px "EB Garamond"', '800 10px Nunito', '600 11px Nunito'].map(f => document.fonts.load(f))); } catch (e) { }
  const c = document.createElement('canvas'); c.width = W_K; c.height = H_K;
  const g = c.getContext('2d'); g.scale(S_K, S_K);
  const W = W_K / S_K, H = 420;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1f2740'); bg.addColorStop(.55, '#2c2350'); bg.addColorStop(1, '#5b3480');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff';
  for (const [x, y, r] of [[150, 26, 1.6], [196, 50, 1.1], [80, 44, 1], [118, 70, 1], [40, 84, 1.2], [184, 100, 0.9], [24, 128, 1], [214, 134, 1], [60, 52, 0.8]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  const str = rimski(stranica(knjiga(), DANAS));
  g.font = '800 10px Nunito, sans-serif'; g.fillStyle = '#ffb453'; g.textBaseline = 'top';
  if ('letterSpacing' in g) g.letterSpacing = '1.4px';
  g.textAlign = 'left'; g.fillText('HODOČASNIK', 16, 18); g.textAlign = 'right'; g.fillText(str, W - 16, 18);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  // lik iz ormara (miruje), sa svjetlom iza
  const lik = window.Ormar && Ormar.lik && Ormar.lik() === 'z' ? 'z' : 'm', sp = await slika(`likovi/hodocasnici/${lik}_disanje.png`);
  const sv = g.createRadialGradient(W / 2, 96, 4, W / 2, 96, 64); sv.addColorStop(0, 'rgba(255,180,83,.38)'); sv.addColorStop(1, 'rgba(255,180,83,0)');
  g.fillStyle = sv; g.fillRect(0, 30, W, 140);
  if (sp) { g.imageSmoothingEnabled = false; g.drawImage(sp, 0, 0, 192, 192, W / 2 - 50, 42, 100, 100); g.imageSmoothingEnabled = true; }
  // pitanje, rečenica i datum: od ispod lika do trake na dnu; dugi tekst se smanji da stane
  const dno = 354, sir = W - 32, d = new Date(utc(DANAS));
  let vel = 16, Tq = [], Tt = [], vis = 0;
  for (; vel >= 11; vel -= 1) {
    g.font = `700 ${vel + 1}px Cinzel, Georgia, serif`; Tq = redovi(g, z.q || '', sir);
    g.font = `italic 500 ${vel}px "EB Garamond", Georgia, serif`; Tt = redovi(g, `„${z.t}”`, sir);
    vis = Tq.length * (vel + 1) * 1.2 + 8 + Tt.length * vel * 1.35 + 6 + 13;
    if (152 + vis <= dno || vel === 11) break;
  }
  let y = Math.max(152, 152 + (dno - 152 - vis) / 2);
  g.textAlign = 'center'; g.fillStyle = '#fff';
  g.font = `700 ${vel + 1}px Cinzel, Georgia, serif`;
  for (const r of Tq) { g.fillText(r, W / 2, y); y += (vel + 1) * 1.2; }
  y += 8; g.fillStyle = '#fff4dc'; g.font = `italic 500 ${vel}px "EB Garamond", Georgia, serif`;
  for (const r of Tt) { g.fillText(r, W / 2, y); y += vel * 1.35; }
  y += 6; g.fillStyle = '#d9c2ff'; g.font = '600 11px Nunito, sans-serif';
  g.fillText(`Moja molitva · ${d.getUTCDate()}. ${d.getUTCMonth() + 1}. ${d.getUTCFullYear()}.`, W / 2, y);
  // traka na dnu: tko i gdje na putu
  const put = naPutu(DANAS), ime = potpis || 'Hodočasnik';
  g.fillStyle = 'rgba(255,244,220,.12)'; zaobljeno(g, 12, 362, W - 24, 46, 10);
  g.fillStyle = '#ffb453'; zaobljeno(g, 22, 370, 30, 30, 8);
  g.fillStyle = '#161a2b'; g.font = '800 14px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ime.trim().charAt(0).toUpperCase() || 'H', 37, 386);
  g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = '#fff4dc';
  g.font = '800 12px Nunito, sans-serif'; g.fillText(put && put.km > 0 ? `${ime} · do ${put.g}, ${put.km} km` : `${ime} · na putu od Rima`, 60, 372, W - 76);
  g.font = '600 11px Nunito, sans-serif'; g.fillText(`Stranica ${str} · hodocasnik.eu`, 60, 389, W - 76);
  return c;
}
async function dijeli() {
  const S = box.querySelector('#dvSheet'), z = knjiga().d[DANAS]; if (!S || !z) return;
  const nad = window.Profil && Profil.nadimak ? String(Profil.nadimak) : '';
  let potpis = !!nad;
  S.innerHTML = `<div class="dv" role="dialog" aria-modal="true" aria-labelledby="dvDT">
    <div class="dv-vrh"><button class="dv-x" type="button" id="dvDX" aria-label="Natrag u dnevnik">${IKS}</button><h2 id="dvDT">Podijeli</h2><span class="dv-chip">${rimski(stranica(knjiga(), DANAS))}</span></div>
    <div class="dv-kw"><canvas class="dv-karta" id="dvKarta" width="${W_K}" height="${H_K}" role="img" aria-label="Kartica s tvojom molitvom: ${esc(z.q || '')} „${esc(z.t)}”"></canvas></div>
    ${nad ? `<label class="dv-potpis"><input type="checkbox" id="dvPotpis" checked> Potpiši nadimkom <b>${esc(nad)}</b></label>` : ''}
    <div class="dv-tri"><button class="dv-wa" type="button" id="dvWa">WhatsApp</button><button class="dv-prica" type="button" id="dvPrica">Priča</button><button class="dv-kop" type="button" id="dvKop">Kopiraj</button></div>
    <p class="dv-status" id="dvDStatus" role="status"></p>
    <p class="dv-nap">Dijeliš samo ovu rečenicu. Ostale stranice dnevnika ostaju samo tvoje.</p></div>`;
  S.hidden = false; box.querySelector('.dv').setAttribute('aria-hidden', 'true');
  const zat = () => {
    S.hidden = true; S.innerHTML = ''; S.zatvori = null; KARTA = null;
    const m = box.querySelector('.dv'); if (m) m.removeAttribute('aria-hidden');
    const b = box.querySelector('#dvDijeli'); if (b) b.focus({ preventScroll: true });
  };
  S.zatvori = zat;
  S.querySelector('#dvDX').onclick = zat; S.querySelector('#dvDX').focus({ preventScroll: true });
  const st = t => { const e = S.querySelector('#dvDStatus'); if (e) e.textContent = t; };
  const pripremi = async () => {
    KARTA = null;
    const c = await nacrtaj(z, potpis ? nad : ''), v = S.querySelector('#dvKarta'); if (!v) return;
    v.getContext('2d').drawImage(c, 0, 0);
    const b = await new Promise(ok => c.toBlob(ok, 'image/png'));
    if (S.hidden) return;
    KARTA = { file: b ? new File([b], `hodocasnik-molitva-${DANAS}.png`, { type: 'image/png' }) : null, tekst: tekstDijeljenja(z) };
  };
  const kopiraj = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } };
  S.querySelector('#dvWa').onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent(tekstDijeljenja(z)), '_blank', 'noopener');
  S.querySelector('#dvKop').onclick = async () => st(await kopiraj(tekstDijeljenja(z)) ? 'Kopirano. Zalijepi gdje želiš.' : 'Kopiranje ovdje nije dopušteno.');
  S.querySelector('#dvPrica').onclick = () => {
    if (!KARTA || !KARTA.file) { st('Kartica se još crta, pokušaj za tren.'); return; }
    const f = KARTA.file, t = KARTA.tekst;
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      kopiraj(t);
      navigator.share({ files: [f], text: t }).then(() => st(''), e => { if (!e || e.name !== 'AbortError') st('Dijeljenje nije uspjelo. Pokušaj ponovno ili kopiraj tekst.'); });
      return;
    }
    const u = URL.createObjectURL(f), a = document.createElement('a');
    a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    st('Slika je spremljena. Objavi je u priči.');
  };
  const cb = S.querySelector('#dvPotpis'); if (cb) cb.onchange = () => { potpis = cb.checked; pripremi(); };
  await pripremi();
}

if (btn && box) {
  btn.onclick = () => otvori();
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || box.hidden) return;
    const S = box.querySelector('#dvSheet');
    if (S && !S.hidden && S.zatvori) S.zatvori(); else zatvori();
  });
  window.addEventListener('storage', e => { if (e.key === KLJUC) tockica(); });
  tockica();
}
window.Dnevnik = {
  otvori, zatvori, ucitaj,
  zapisanoDanas: () => !!knjiga().d[kljucDana(new Date())],
  pitanjeDana: d => pitanjeDana(d || new Date())
};
})();
