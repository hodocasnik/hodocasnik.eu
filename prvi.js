/* Hodočasnik: uvod pri prvom dolasku, u 3 koraka (Prinz, 13. 12.; prije 7): 1 dobrodošlica s izborom lika,
   2 pravila (33 s, ponovni pokušaj) i vozila (rjeđi odgovor = brže vozilo), 3 vatrice, Ormar i profil.
   Zadnji gumb „Kreni na put” zatvori uvod i odmah otvori prvo pitanje dana. Primjer je prava kategorija iz igre (Apostoli):
   Petar je čest odgovor (hodanje), Filip neobičan (auto), Šimun Revnitelj najrjeđi (mlažnjak). Likovi su iz slagača, vozila crta scena.
   "Preskoči" je uvijek gore desno; lik se sprema čim se uvod zatvori. Uvod se može ponovno pogledati iz pravila.
   Scene imaju naslikane pozadine iz igre (Rim, Kampanja, Italija). Kad igrač u prvom koraku odabere lik, taj lik doskakuće
   do Isusa i mahne (trake iz PixelLaba, likovi/hodocasnici/), pa mirno diše. Vatrice se u zadnjem koraku pale jedna za drugom
   animacijom iz vatrica.js (iskra pa plamen), a na kraju zaplešu. */
(() => {
const $ = (s, el = document) => el.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const W = 64, H = 96;
const KO = ['dobroLik', 'igra', 'kraj'], N = KO.length;
const ID = { m: 'm01_mladi_hodocasnik', z: 'z01_mlada_hodocasnica', mj: 'm03_jakovski_hodocasnik', zj: 'z03_jakovska_hodocasnica', isus: 'isus', gospa: 'gospa' };
const POGLED = { sprijeda: [0, 0], desno: [0, 3], hod: [1, 1] };
let SL = null, korak = 0, lik = 'm', box = null, prviPut = false, nakon = null;
const listovi = {};

function list(id) {
  if (!listovi[id]) {
    const k = SL && SL.m.kompleti.find(x => x.id === id);
    listovi[id] = k ? SL.slozi('A', k) : Promise.reject(new Error('nema lika ' + id));
  }
  return listovi[id];
}
/* Ghibli likovi (kao u igri): hodočasnik i hodočasnica sprijeda iz ormara (Ormar.ghSlika), Isus iz likovi/put (GhibliPut).
   Ako Ghibli likovi nisu dostupni, crta se stari lik iz slagača. */
const GH_KOMPLET = { m: 'm01_mladi_hodocasnik', z: 'z01_mlada_hodocasnica' };
function ghCrtaj(c, src, sx, sy, w, h) {
  c.width = w; c.height = h; c.classList.add('pv-gh');
  const g = c.getContext('2d'); g.clearRect(0, 0, w, h);
  if (c.dataset.z) { g.save(); g.translate(w, 0); g.scale(-1, 1); }
  g.drawImage(src, sx, sy, w, h, 0, 0, w, h);
  if (c.dataset.z) g.restore();
}
function ghLik(c, sp) {
  const P = window.GhibliPut;
  if (c.dataset.ja && P && P.spol && P.spol() === sp) {   // svoj lik u sceni: bočno, kao na putu (lik je već složen)
    const o = P.okvir('p', 's'); if (o) { ghCrtaj(c, o.sh, o.sx + o.ax - 50, o.sy + o.ay - 184, 100, 184); return true; }
  }
  if (!window.Ormar || !Ormar.ghibli || !Ormar.ghSlika) return false;
  Ormar.ghibli().then(d => {
    const iz = Ormar.izgled ? Ormar.izgled() : null, svoj = c.dataset.ja && iz && iz.lik === sp && iz.gh && iz.gh.i && iz.gh.i.length;
    const k = (d.kompleti || []).find(x => x.id === GH_KOMPLET[sp]), gh = svoj ? iz.gh : k ? { i: k.i } : null;
    const im = gh && Ormar.ghSlika(sp, gh); if (im) ghCrtaj(c, im, 0, 0, im.width, im.height);
  }).catch(() => { });
  return true;
}
function ghIsus(c) {
  const P = window.GhibliPut; if (!P || !P.okvir) return false;
  if (P.ucitajGotove) P.ucitajGotove();
  let n = 0;
  const t = () => {
    if (!c.isConnected) return;
    const o = P.okvir('j', c.dataset.p === 'sprijeda' ? 'you' : 's');
    if (!o) { if (++n < 40) setTimeout(t, 150); return; }
    ghCrtaj(c, o.sh, o.sx + o.ax - 50, o.sy + o.ay - 184, 100, 184);   // isti okvir kao lik iz ormara: 100 × 184, stopala na dnu
  };
  t(); return true;
}
/* <canvas data-lik="isus" data-p="desno" data-z="1"> se nacrta kad slagač složi lik; data-z="1" je zrcalno (gleda lijevo) */
function nacrtaj(root) {
  root.querySelectorAll('canvas[data-lik]').forEach(c => {
    const k = c.dataset.lik;
    if ((k === 'm' || k === 'z') && ghLik(c, k)) c.dataset.gh = '1';
    else if (k === 'isus' && ghIsus(c)) c.dataset.gh = '1';
  });
  if (!SL) return;
  root.querySelectorAll('canvas[data-lik]:not([data-gh])').forEach(c => {
    const id = ID[c.dataset.lik] || c.dataset.lik, [x, y] = POGLED[c.dataset.p] || POGLED.sprijeda;
    c.width = W; c.height = H;
    list(id).then(sh => {
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H);
      if (c.dataset.z) { g.save(); g.translate(W, 0); g.scale(-1, 1); }
      g.drawImage(sh, x * W, y * H, W, H, 0, 0, W, H);
      if (c.dataset.z) g.restore();
    }).catch(() => {});
  });
  root.querySelectorAll('[data-vozilo]').forEach(s => {
    try { const c = window.Scena.thumb(s.dataset.vozilo, true, 2); c.className = 'pv-voz oauto'; c.style.width = ''; s.replaceWith(c); } catch (e) { }
  });
}
const L = (k, p, cls = '', zrcalo = false, ja = false) => `<canvas class="pv-lik ${cls}" data-lik="${k}" data-p="${p}"${zrcalo ? ' data-z="1"' : ''}${ja ? ' data-ja="1"' : ''} aria-hidden="true"></canvas>`;
const plamen = () => '<span class="plamen pv-plamen vz ugasla" aria-hidden="true"></span>';   // siva; pali() je upali u koraku
const rod = (m, z) => lik === 'z' ? z : m;

function sadrzaj(k) {
  const ja = lik === 'z' ? 'z' : 'm';
  const izbor = `<div class="pv-izbor" role="group" aria-label="Lik">
        <button type="button" class="pv-lb" data-izbor="m" aria-pressed="${lik === 'm'}">${L('m', 'sprijeda', 'pv-hod')}<b>Hodočasnik</b></button>
        <button type="button" class="pv-lb" data-izbor="z" aria-pressed="${lik === 'z'}">${L('z', 'sprijeda', 'pv-hod')}<b>Hodočasnica</b></button></div>`;
  const vozila = `<ol class="pv-red">
        <li style="--d:.2s"><span data-vozilo="walk"></span><span><b>Petar</b><small>Čest odgovor</small></span><span><b>Hodanje</b><em>12 km</em></span></li>
        <li style="--d:.9s"><span data-vozilo="car"></span><span><b>Filip</b><small>Neobičan odgovor</small></span><span><b>Auto</b><em>84 km</em></span></li>
        <li style="--d:1.6s"><span data-vozilo="jet"></span><span><b>Šimun Revnitelj</b><small>Najrjeđi odgovor</small></span><span><b>Mlažnjak</b><em>220 km</em></span></li></ol>`;
  switch (k) {
    case 'dobroLik': return {
      karta: `<p class="pv-kick">Dnevni kviz o katoličkoj vjeri</p><h2 class="pv-naslov" id="pvT">Hodočasnik</h2>${izbor}`,
      scena: L('isus', 'desno', 'pv-desno pv-ulaz-d', true), poz: 'rim',
      h: 'Tko kreće na put?', p: 'Svaki dan osam pitanja iz katoličke vjere vodi te od Rima prema Jeruzalemu, a Isus putuje s tobom. Odaberi lik.', gumb: 'Dalje' };
    case 'igra': return {
      karta: `<div class="pv-meta"><span class="pv-chip">Apostoli · 1 od 8</span><span>33 s</span></div>
        <p class="pv-q">Navedi jednog od dvanaestorice apostola.</p>${vozila}`,
      scena: '<span class="pv-vozi stoji"><span data-vozilo="car"></span></span>', poz: 'kampanja',   // auto čeka; na „Dalje” krene
      h: 'Osam pitanja, 33 sekunde', p: 'Upiši jedan točan odgovor, a ako pogriješiš, pokušaj ponovno dok vrijeme teče. Što je odgovor rjeđi, to je vozilo brže. Za upravljačem je uvijek Isus.' };
    default: return {
      karta: `<p class="pv-h2">Vatrice</p><div class="pv-vatre ziva">${Array.from({ length: 7 }, (_, i) => `<span style="--d:${(0.3 + i * 0.35).toFixed(2)}s">${plamen()}</span>`).join('')}</div>
        <p class="pv-mali">Svaki završeni dan pali vatricu. Dani zaredom čine niz.</p>
        <div class="pv-prof"><span>Profil je dobrovoljan: samo nadimak, bez e-pošte.</span><button type="button" class="pv-link" data-a="profil">Napravi</button></div>`,
      scena: L(ja, 'hod', 'pv-lijevo', false, true) + L('isus', 'desno', 'pv-desno', true), poz: 'italija',
      h: rod('Spreman si za put', 'Spremna si za put'), p: 'Igrom otključavaš likove, odjeću i vozila u Ormaru (☰ gore lijevo), ništa se ne kupuje. S profilom niz ostaje spremljen. Pravila su pod »Kako se igra?«.', gumb: 'Kreni na put' };
  }
}

function crtaj() {
  const s = sadrzaj(KO[korak]), zadnji = korak === N - 1;
  box.innerHTML = `<div class="pv" role="dialog" aria-modal="true" aria-labelledby="pvT">
    <div class="pv-vrh"><ol class="pv-tocke" aria-label="Korak ${korak + 1} od ${N}">${Array.from({ length: N }, (_, i) => `<li class="${i === korak ? 'sad' : i < korak ? 'ok' : ''}"></li>`).join('')}</ol>
      <button type="button" class="pv-presk" data-a="preskoci">Preskoči</button></div>
    <div class="pv-karta">${s.karta}</div>
    <div class="pv-scena" aria-hidden="true"${s.poz ? ` data-poz="${s.poz}" style="--poz:url('pozadina/${s.poz}.webp?v=2')"` : ''}>${s.scena}</div>
    <div class="pv-tekst"><h2${korak ? ' id="pvT"' : ''}>${s.h}</h2><p>${s.p}</p></div>
    <div class="pv-gumbi">${korak ? '<button type="button" class="pv-natrag" data-a="natrag">Natrag</button>' : ''}
      <button type="button" class="btn pv-dalje" data-a="${zadnji ? 'kraj' : 'dalje'}">${s.gumb || 'Dalje'}</button></div></div>`;
  if (korak) { const t = box.querySelector('.pv-karta [id="pvT"]'); if (t) t.removeAttribute('id'); }
  nacrtaj(box);
  if (KO[korak] === 'kraj') paliVatre();
  const d = box.querySelector('.pv-dalje'); if (d) d.focus({ preventScroll: true });
}

/* ===== ODABRANI LIK DOLAZI DO ISUSA =====
   Trake 192×192 iz PixelLaba (likovi/hodocasnici/): mahanje 13 sličica, disanje 8; stopala na retku 186. Lik doskakuće
   slijeva (dva skoka), mahne Isusu i ostane disati. Ponovni dodir istog lika ponovi mahanje, drugi lik zamijeni prvoga. */
const TRAKA = {}, HOD_V = 1;
const traka = (sp, k) => TRAKA[sp + k] || (TRAKA[sp + k] = new Promise((ok, ne) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ne; i.src = `likovi/hodocasnici/${sp}_${k}.png?v=${HOD_V}`; }));
function predUcitaj() { ['m', 'z'].forEach(sp => ['mahanje', 'disanje'].forEach(k => traka(sp, k).catch(() => {}))); }
function dolazak(sp) {
  const sc = box && box.querySelector('.pv-scena'); if (!sc) return;
  sc.querySelectorAll('.pv-dolazi').forEach(c => { c.classList.add('odlazi'); setTimeout(() => c.remove(), 260); });
  const c = document.createElement('canvas'); c.className = 'pv-dolazi'; c.width = c.height = 192; sc.appendChild(c);
  const g = c.getContext('2d');
  Promise.all([traka(sp, 'mahanje'), traka(sp, 'disanje')]).then(([mah, dis]) => {
    const t0 = performance.now(), U = reduce ? 0 : .6, nm = mah.width / 192, nd = dis.width / 192;
    const okvir = (im, f) => { g.clearRect(0, 0, 192, 192); g.drawImage(im, f * 192, 0, 192, 192, 0, 0, 192, 192); };
    const tik = () => {
      if (!c.isConnected) return;
      const t = (performance.now() - t0) / 1000;
      if (reduce) { okvir(dis, 0); return; }
      if (t < U) {   // doskakuće slijeva: dva skoka, sve sporije
        const p = t / U, e = 1 - (1 - p) ** 2;
        c.style.transform = `translate(${(-110 * (1 - e)).toFixed(1)}px,${(-12 * Math.abs(Math.sin(p * Math.PI * 2))).toFixed(1)}px)`;
        c.style.opacity = Math.min(1, p * 3).toFixed(2); okvir(mah, 0);
      } else if (t < U + nm / 12) { c.style.transform = ''; c.style.opacity = 1; okvir(mah, Math.min(nm - 1, Math.floor((t - U) * 12))); }
      else okvir(dis, Math.floor((t - U - nm / 12) * 7) % nd);
      requestAnimationFrame(tik);
    };
    tik();
  }).catch(() => c.remove());
}
/* Vatrice u zadnjem koraku: sive, pa se pale jedna za drugom (Vatrica.pali), a kad sve gore, zaplešu. */
function paliVatre() {
  const V = window.Vatrica, sve = Array.from(box.querySelectorAll('.pv-vatre .plamen'));
  if (!V || !sve.length) return;
  sve.forEach((el, i) => setTimeout(() => { if (el.isConnected) V.pali(el); }, (reduce ? 0 : 450) + (reduce ? 0 : i * 380)));
  if (!reduce) setTimeout(() => sve.forEach((el, i) => setTimeout(() => { if (el.isConnected) V.ples(el); }, i * 90)), 450 + sve.length * 380 + 900);
}

function zatvori(dalje) {
  if (!box) return;
  if (prviPut && window.Ormar && Ormar.odaberi) Ormar.odaberi(lik);
  box.remove(); box = null;
  const go = document.getElementById('go'); if (go) go.focus({ preventScroll: true });
  if (dalje) dalje();
}

/* Uvod tek kad se zaslon učitavanja skloni (klasa gotovo i 0,35 s blijeđenja), da natpis „Hodočasnik” ne stoji preko kartica.
   Ako igra zapne prije toga, zaslon učitavanja ionako nestane nakon 10 s (animacija ucitVan), pa i uvod kreće najkasnije tada. */
let cekaUcitavanje = false;
function poslijeUcitavanja(u, f) {
  let bilo = false;
  const jednom = () => { if (bilo) return; bilo = true; mo.disconnect(); clearTimeout(t); setTimeout(f, reduce ? 0 : 350); };
  const mo = new MutationObserver(() => { if (u.classList.contains('gotovo')) jednom(); });
  mo.observe(u, { attributes: true, attributeFilter: ['class'] });
  const t = setTimeout(jednom, 10000);
}

function pokreni(o = {}) {
  if (box || cekaUcitavanje) return;
  const u = document.getElementById('ucitavanje');
  if (u && !u.classList.contains('gotovo')) { cekaUcitavanje = true; poslijeUcitavanja(u, () => { cekaUcitavanje = false; pokreni(o); }); return; }
  prviPut = !!o.prvi; korak = 0;
  lik = window.Ormar && Ormar.lik ? (Ormar.lik() || 'm') : 'm';
  box = document.createElement('div');
  box.className = 'prvi'; box.id = 'likBox';
  box._stop = () => {};
  document.body.appendChild(box);
  predUcitaj();
  const start = () => crtaj();
  if (SL) start(); else (window.Scena && Scena.likovi ? Scena.likovi() : Promise.reject()).then(sl => { SL = sl; if (box) start(); }).catch(() => { if (box) start(); });
  box.onclick = e => {
    const b = e.target.closest('[data-a],[data-izbor]'); if (!b) return;
    if (b.dataset.izbor) {   // bez ponovnog crtanja: Isus ostaje, a odabrani lik dolazi do njega
      lik = b.dataset.izbor; box.querySelectorAll('[data-izbor]').forEach(x => x.setAttribute('aria-pressed', x.dataset.izbor === lik)); dolazak(lik); return;
    }
    const a = b.dataset.a;
    if (a === 'dalje') {
      const auto = box.querySelector('.pv-vozi.stoji');
      if (auto && !reduce) {   // auto iz drugog koraka krene i ode iz slike, pa tek onda treći korak
        if (auto.classList.contains('odvozi')) return;
        auto.classList.add('odvozi'); box.querySelectorAll('.pv-dalje,.pv-natrag').forEach(x => { x.disabled = true; });
        const sc = auto.parentNode, put = sc.clientWidth * .5 + auto.offsetWidth, t0 = performance.now();
        const tik = () => {   // zalet: polako krene pa ubrza iz slike (lijevo pomicanje, bez sloja za transform)
          if (!box || !auto.isConnected) return;
          const p = Math.min(1, (performance.now() - t0) / 1100); auto.style.left = `calc(50% + ${(put * p * p * p).toFixed(1)}px)`;
          if (p < 1) requestAnimationFrame(tik); else { korak = Math.min(N - 1, korak + 1); crtaj(); }
        };
        requestAnimationFrame(tik); return;
      }
      korak = Math.min(N - 1, korak + 1); crtaj();
    }
    else if (a === 'natrag') { korak = Math.max(0, korak - 1); crtaj(); }
    else if (a === 'preskoci') zatvori();
    else if (a === 'kraj') zatvori(() => { const go = document.getElementById('go'); if (go && !go.disabled) go.click(); });   // ravno u prvo pitanje dana
    else if (a === 'profil') zatvori(() => { if (window.Profil) Profil.otvori(); });
  };
  box.addEventListener('keydown', e => { if (e.key === 'Escape') zatvori(); });
}

window.Prvi = { pokreni, reduce };
})();
