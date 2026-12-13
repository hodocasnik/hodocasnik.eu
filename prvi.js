/* Hodočasnik: uvod pri prvom dolasku, u 3, 5 ili 7 koraka (varijante za odabir; ?uvod=3|5|7 ili localStorage hodocasnik2:uvodN).
   7: 1 dobrodošlica, 2 izbor lika, 3 upiši odgovor (33 s), 4 rjeđi odgovor = brže vozilo, 5 krivi odgovor i Gospa, 6 Ormar, 7 vatrice i profil.
   5: dobrodošlica, izbor lika, odgovor i Gospa, vozila, vatrice s Ormarom.  3: dobrodošlica s izborom lika, pravila i vozila, vatrice s Ormarom.
   Zadnji gumb „Kreni na put” zatvori uvod i odmah otvori prvo pitanje dana. Primjer je prava kategorija iz igre (Apostoli): Petar je čest odgovor (hodanje),
   Filip neobičan (auto), Šimun Revnitelj najrjeđi (mlažnjak). Likovi su iz slagača, vozila crta scena.
   "Preskoči" je uvijek gore desno; lik se sprema čim se uvod zatvori. Uvod se može ponovno pogledati iz pravila. */
(() => {
const $ = (s, el = document) => el.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const W = 64, H = 96;
const VARIJANTE = {
  3: ['dobroLik', 'igra', 'kraj'],
  5: ['dobro', 'lik', 'odgovor', 'vozila', 'kraj'],
  7: ['dobro', 'lik', 'odgovor', 'vozila', 'krivo', 'ormar', 'kraj']
};
const varijanta = () => { let v = new URLSearchParams(location.search).get('uvod'); try { v = v || localStorage.getItem('hodocasnik2:uvodN'); } catch (e) { } return VARIJANTE[v] ? +v : 7; };
let KO = VARIJANTE[7], N = KO.length;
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
/* <canvas data-lik="isus" data-p="desno" data-z="1"> se nacrta kad slagač složi lik; data-z="1" je zrcalno (gleda lijevo) */
function nacrtaj(root) {
  if (!SL) return;
  root.querySelectorAll('canvas[data-lik]').forEach(c => {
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
const L = (k, p, cls = '', zrcalo = false) => `<canvas class="pv-lik ${cls}" data-lik="${k}" data-p="${p}"${zrcalo ? ' data-z="1"' : ''} aria-hidden="true"></canvas>`;
const plamen = () => { const p = document.querySelector('#vatraBtn .plamen'); return p ? p.outerHTML.replace(' ugasla', '').replace('class="plamen', 'class="plamen pv-plamen') : '<span class="pv-plamen"></span>'; };
const rod = (m, z) => lik === 'z' ? z : m;

function sadrzaj(k) {
  const ja = lik === 'z' ? 'z' : 'm', jaJ = lik === 'z' ? 'zj' : 'mj', ima = n => KO.includes(n);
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
      scena: L('isus', 'desno', 'pv-desno pv-ulaz-d', true),
      h: 'Tko kreće na put?', p: 'Svaki dan osam pitanja iz katoličke vjere vodi te od Rima prema Jeruzalemu, a Isus putuje s tobom. Odaberi lik.', gumb: 'Dalje' };
    case 'igra': return {
      karta: `<div class="pv-meta"><span class="pv-chip">Apostoli · 1 od 8</span><span>33 s</span></div>
        <p class="pv-q">Navedi jednog od dvanaestorice apostola.</p>${vozila}`,
      scena: '<span class="pv-vozi"><span data-vozilo="car"></span></span>',
      h: 'Osam pitanja, 33 sekunde', p: 'Upiši jedan točan odgovor, a ako pogriješiš, pokušaj ponovno dok vrijeme teče. Što je odgovor rjeđi, to je vozilo brže. Za upravljačem je uvijek Isus.' };
    case 'dobro': return {
      karta: `<p class="pv-kick">Dnevni kviz o katoličkoj vjeri</p><h2 class="pv-naslov" id="pvT">Hodočasnik</h2><p class="pv-pod">Rim → Jeruzalem · 1200 km</p>`,
      scena: L('isus', 'sprijeda', 'pv-sred pv-pojava'),
      h: 'Svaki dan jedan put', p: 'Osam pitanja iz katoličke vjere vode te od Rima prema Jeruzalemu. Isus putuje s tobom.', gumb: 'Kreni' };
    case 'lik': return {
      karta: izbor,
      scena: L('isus', 'desno', 'pv-desno pv-ulaz-d', true),
      h: 'Tko kreće na put?', p: 'Odaberi lik. Izgled poslije mijenjaš u Ormaru.', gumb: rod('Ovo sam ja', 'Ovo sam ja') };
    case 'odgovor': return {
      karta: `<div class="pv-meta"><span class="pv-chip">Apostoli · 1 od 8</span><span>33 s</span></div>
        <p class="pv-q">Navedi jednog od dvanaestorice apostola.</p>
        <div class="pv-vrijeme"><i></i></div>
        <div class="pv-polje"><span class="pv-tip">Filip</span><span class="pv-kur"></span></div>
        <p class="pv-tocno">Točno! Neobičan odgovor · Auto +84 km</p>`,
      scena: L(ja, 'hod', 'pv-lijevo pv-hod') + L('isus', 'desno', 'pv-desno', true),
      h: 'Osam pitanja, 33 sekunde', p: ima('krivo') ? 'Upiši jedan točan odgovor. Ako pogriješiš, pokušaj ponovno dok vrijeme ne istekne. Male tipfelere i padeže opraštamo.' : 'Upiši jedan točan odgovor. Ako pogriješiš, Gospa te ohrabri, a ti pokušaj ponovno dok vrijeme teče. Male tipfelere i padeže opraštamo.' };
    case 'vozila': return {
      karta: `<p class="pv-mali">Isto pitanje, tri odgovora</p>${vozila}
        <p class="pv-mali">Brz odgovor vrijedi više: do 7 s ×1,3, do 16 s ×1,15.</p>`,
      scena: '<span class="pv-vozi"><span data-vozilo="car"></span></span>',
      h: 'Rjeđi odgovor, brže vozilo', p: 'Za čest odgovor ideš pješice, a za najrjeđi po tebe dolazi mlažnjak. Za upravljačem je uvijek Isus.' };
    case 'krivo': return {
      karta: `<div class="pv-meta"><span class="pv-chip">Apostoli · 1 od 8</span></div>
        <div class="pv-polje krivo"><span>Mojsije</span></div>
        <p class="pv-krivo">Toga nema na našem popisu. Pokušaj ponovno!</p>
        <p class="pv-poruka">Gospa te ohrabruje i pokazuje prema Isusu (usp. Iv 2,5).</p>`,
      scena: L(ja, 'desno', 'pv-lijevo') + L('gospa', 'desno', 'pv-gospa pv-ulaz-l') + L('isus', 'desno', 'pv-desno', true),
      h: 'Pogriješiti je u redu', p: 'Nakon krivog odgovora Gospa te ohrabri i pokaže prema Isusu. Dok vrijeme teče, pokušaj ponovno.' };
    case 'ormar': return {
      karta: `<div class="pv-meta"><span class="pv-h2">Ormar</span><span>otključava se igrom</span></div>
        <div class="pv-ormar"><div>${L(jaJ, 'sprijeda')}<b>Likovi</b></div><div>${L(ja === 'z' ? 'mj' : 'zj', 'sprijeda')}<b>Odjeća</b></div><div><span data-vozilo="heli"></span><b>Vozila</b></div></div>`,
      scena: `<span class="pv-sred pv-presvlaci">${L(ja, 'sprijeda', 'pv-z1')}${L(jaJ, 'sprijeda', 'pv-z2')}</span>` + L('isus', 'desno', 'pv-desno', true),
      h: 'Tvoj Ormar', p: 'Igrom otključavaš likove, odjeću i vozila. Ništa se ne kupuje. Ormar je u izborniku ☰ gore lijevo.' };
    default: return {
      karta: `<p class="pv-h2">Vatrice</p><div class="pv-vatre">${Array.from({ length: 7 }, (_, i) => `<span style="--d:${(0.3 + i * 0.35).toFixed(2)}s">${plamen()}</span>`).join('')}</div>
        <p class="pv-mali">Svaki završeni dan pali vatricu. Dani zaredom čine niz.</p>
        <div class="pv-prof"><span>Profil je dobrovoljan: samo nadimak, bez e-pošte.</span><button type="button" class="pv-link" data-a="profil">Napravi</button></div>`,
      // bez posebnog koraka Ormar (varijante 3 i 5) rečenica o Ormaru ide ovamo
      scena: L(ja, 'hod', 'pv-lijevo pv-hod') + L('isus', 'desno', 'pv-desno pv-hod', true),
      h: rod('Spreman si za put', 'Spremna si za put'), p: ima('ormar') ? 'S profilom niz ostaje spremljen i igraš na više uređaja. Pravila uvijek nađeš pod »Kako se igra?«.' : 'Igrom otključavaš likove, odjeću i vozila u Ormaru (☰ gore lijevo), ništa se ne kupuje. S profilom niz ostaje spremljen. Pravila su pod »Kako se igra?«.', gumb: 'Kreni na put' };
  }
}

function crtaj() {
  const s = sadrzaj(KO[korak]), zadnji = korak === N - 1;
  box.innerHTML = `<div class="pv" role="dialog" aria-modal="true" aria-labelledby="pvT">
    <div class="pv-vrh"><ol class="pv-tocke" aria-label="Korak ${korak + 1} od ${N}">${Array.from({ length: N }, (_, i) => `<li class="${i === korak ? 'sad' : i < korak ? 'ok' : ''}"></li>`).join('')}</ol>
      <button type="button" class="pv-presk" data-a="preskoci">Preskoči</button></div>
    <div class="pv-karta">${s.karta}</div>
    <div class="pv-scena" aria-hidden="true">${s.scena}</div>
    <div class="pv-tekst"><h2${korak ? ' id="pvT"' : ''}>${s.h}</h2><p>${s.p}</p></div>
    <div class="pv-gumbi">${korak ? '<button type="button" class="pv-natrag" data-a="natrag">Natrag</button>' : ''}
      <button type="button" class="btn pv-dalje" data-a="${zadnji ? 'kraj' : 'dalje'}">${s.gumb || 'Dalje'}</button></div></div>`;
  if (korak) { const t = box.querySelector('.pv-karta [id="pvT"]'); if (t) t.removeAttribute('id'); }
  nacrtaj(box);
  const d = box.querySelector('.pv-dalje'); if (d) d.focus({ preventScroll: true });
}

function zatvori(dalje) {
  if (!box) return;
  if (prviPut && window.Ormar && Ormar.odaberi) Ormar.odaberi(lik);
  box.remove(); box = null;
  const go = document.getElementById('go'); if (go) go.focus({ preventScroll: true });
  if (dalje) dalje();
}

function pokreni(o = {}) {
  if (box) return;
  prviPut = !!o.prvi; korak = 0; KO = VARIJANTE[varijanta()]; N = KO.length;
  lik = window.Ormar && Ormar.lik ? (Ormar.lik() || 'm') : 'm';
  box = document.createElement('div');
  box.className = 'prvi'; box.id = 'likBox';
  box._stop = () => {};
  document.body.appendChild(box);
  const start = () => crtaj();
  if (SL) start(); else (window.Scena && Scena.likovi ? Scena.likovi() : Promise.reject()).then(sl => { SL = sl; if (box) start(); }).catch(() => { if (box) start(); });
  box.onclick = e => {
    const b = e.target.closest('[data-a],[data-izbor]'); if (!b) return;
    if (b.dataset.izbor) { lik = b.dataset.izbor; crtaj(); return; }
    const a = b.dataset.a;
    if (a === 'dalje') { korak = Math.min(N - 1, korak + 1); crtaj(); }
    else if (a === 'natrag') { korak = Math.max(0, korak - 1); crtaj(); }
    else if (a === 'preskoci') zatvori();
    else if (a === 'kraj') zatvori(() => { const go = document.getElementById('go'); if (go && !go.disabled) go.click(); });   // ravno u prvo pitanje dana
    else if (a === 'profil') zatvori(() => { if (window.Profil) Profil.otvori(); });
  };
  box.addEventListener('keydown', e => { if (e.key === 'Escape') zatvori(); });
}

window.Prvi = { pokreni, reduce };
})();
