/* Hodočasnik: zvukovi igre (Web Audio).
   Zasad auto, motor i avion, u ritmu vožnje: od ulaska do izlaska. Svi su sintetizirani, nisu snimke:
   auto alati/zvuk_auto.py (redni šesterac), motor alati/zvuk_motor.py (trkaći četverocilindraš kao u MotoGP-u, 18 000 o/min),
   avion alati/zvuk_avion.py (mlažnjak s naknadnim izgaranjem, gromoglasan).
   Motor ide istim redom kao auto, uz quickshifter (1., 2., duga 3.) i međugas 3 -> 2 -> 1 pri kočenju.
     ulazak (board)   kreće zvuk/auto-ubrzanje.mp3: gas, a na oznaci `kvacilo` start s kvačilom točno kad auto krene
     vožnja (ride)    brzine 1., 2., 3. (dulje vožnje i 4., 5., 6.) dok auto ubrzava, pa zvuk/auto-kocenje.mp3 tako da
                      auto stane na oznaci `stop` u trenutku kad vožnja završi (kočenje ne kreće prije 45 % vožnje)
     izlazak          ler dok izlaze, pa se stiša kad auto nestaje (vfade)
   Avion (mlažnjak, svi avioni iz ormara) kreće već s nagradom i prati svaki dio animacije leta:
     nagrada          igra.js javlja korak 'nagrada' s pečatom i konfetima: kreće zvuk/avion-prilaz.mp3 (pokretač, paljenje,
                      turbina se zavrti do lera). Avion još nije na ekranu, pa se čuje iz daljine, mutnije i s lijeva
     dolazak (varr)   dok avion dolazi s lijeva, zvuk se približi: filtar, glasnoća i panorama do sredine
     ulazak (board)   pretopi se u zvuk/avion-polijetanje.mp3 tako da puni gas (oznaka `kvacilo`) krene točno s letom
     let (ride)       turbina zaurla, pali se naknadno izgaranje (udar), grmljavina i pucketanje mlaza, u krug (`petlja`)
                      koliko god let traje; kad se avion počne spuštati (74 % leta, `spust`), zvuk/avion-slijetanje.mp3:
                      gas dolje, a kotači dotaknu pistu (oznaka `stop`) točno kad let završi
     izlazak          obrnuti potisak pa ler dok izlaze, a stiša se kad avion nestaje (vfade)
   Zvuk.voznja(v) vraća funkciju koju igra.js daje Sceni.ride (zove se na početku svakog koraka vožnje), ili null.
   Zvuk.stani() stiša sve (iduće pitanje). Preglednik pušta zvuk tek nakon prvog dodira ili tipke, pa se tada i učitava.
   Gumb u izborniku (#zvukBtn) gasi i pali zvuk, a izbor se pamti na uređaju (hodocasnik2:zvuk).
   Na iPhoneu zvuk poštuje prekidač za tihi način. */
(function (root) {
  'use strict';
  const KLJUC = 'hodocasnik2:zvuk';
  const DAT = {
    car: { ubrzanje: 'zvuk/auto-ubrzanje.mp3?v=2', kocenje: 'zvuk/auto-kocenje.mp3?v=2', kvacilo: .45, stop: 1.45, glas: .8 },
    moto: { ubrzanje: 'zvuk/motor-ubrzanje.mp3?v=1', kocenje: 'zvuk/motor-kocenje.mp3?v=1', kvacilo: .45, stop: 1.45, glas: .8 },
    // mlažnjak: `kvacilo` je puni gas za polijetanje, `stop` dodir piste; petlje (s) su odsječci koji se vrte u krug
    jet: { prilaz: 'zvuk/avion-prilaz.mp3?v=1', ubrzanje: 'zvuk/avion-polijetanje.mp3?v=1', kocenje: 'zvuk/avion-slijetanje.mp3?v=1',
      kvacilo: 1, stop: 1.3, glas: 1, spust: .74, pretapanje: .15, petljaP: [3, 5], petlja: [4.2, 7.2] }
  };
  // avion prije dolaska na ekran (daleko) i kad stigne (blizu): granica filtra (Hz), glasnoća, panorama (−1 lijevo)
  const DALEKO = { f: 2200, g: .7, pan: -.6 }, BLIZU = { f: 20000, g: 1, pan: 0 };
  const PRETAPANJE = .04, NAJKRACA = 1.2;   // s; kraća vožnja (npr. smanjeno kretanje) ide bez zvuka
  let ctx = null, izlaz = null, sad = null, red = 0;
  const buf = {}, uc = {};
  let ukljucen = true;
  try { ukljucen = localStorage.getItem(KLJUC) !== '0'; } catch (e) { }
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { }

  function kontekst() {
    if (ctx) return ctx;
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
    try { ctx = new AC(); izlaz = ctx.createGain(); izlaz.connect(ctx.destination); } catch (e) { ctx = null; }
    return ctx;
  }
  function ucitaj(url) {
    if (buf[url]) return Promise.resolve(buf[url]);
    if (uc[url]) return uc[url];
    const c = kontekst(); if (!c) return Promise.resolve(null);
    uc[url] = fetch(url).then(r => { if (!r.ok) throw new Error('zvuk ' + r.status); return r.arrayBuffer(); })
      .then(a => new Promise((ok, ne) => { const p = c.decodeAudioData(a, ok, ne); if (p && p.then) p.then(ok, ne); }))
      .then(b => (buf[url] = b), () => { uc[url] = null; return null; });
    return uc[url];
  }
  const sve = () => Object.values(DAT).forEach(d => { if (d.prilaz) ucitaj(d.prilaz); ucitaj(d.ubrzanje); ucitaj(d.kocenje); });
  function otkljucaj() {
    if (!ukljucen) return;
    const c = kontekst(); if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => { });
    sve();
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(t => root.addEventListener(t, otkljucaj, { capture: true, passive: true }));

  // kašnjenje izlaza (zvučnici, Bluetooth): zvuk se pušta toliko ranije da se čuje u trenutku slike
  const kasnjenje = () => Math.min(.3, (ctx.outputLatency || 0) + (ctx.baseLatency || 0));
  function izvor(b, kad, od, glas, uvod, petlja, kamo) {
    const n = ctx.createBufferSource(), g = ctx.createGain();
    n.buffer = b; n.connect(g); g.connect(kamo || izlaz);
    if (petlja) { n.loop = true; n.loopStart = petlja[0]; n.loopEnd = petlja[1]; }
    if (uvod) { g.gain.setValueAtTime(0, kad); g.gain.linearRampToValueAtTime(glas, kad + uvod); } else g.gain.setValueAtTime(glas, kad);
    n.start(kad, Math.max(0, Math.min(b.duration - .05, od)));
    return { n, g };
  }
  function utisaj(s, kad, fade) {
    try { s.g.gain.cancelScheduledValues(kad); s.g.gain.setValueAtTime(s.g.gain.value, kad); s.g.gain.linearRampToValueAtTime(0, kad + fade); s.n.stop(kad + fade + .03); } catch (e) { }
  }
  // put zvuka aviona dok je daleko: filtar, panorama i glasnoća koje se otvore kad avion dođe (priblizi)
  function daljina() {
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    f.type = 'lowpass'; f.frequency.value = DALEKO.f; f.Q.value = .5; g.gain.value = DALEKO.g;
    if (p) { p.pan.value = DALEKO.pan; f.connect(p); p.connect(g); } else f.connect(g);
    g.connect(izlaz);
    return { f, p, g, n: null };
  }
  function priblizi(s, kad, d) {
    // kao dolazak u sceni (brzo pa sve sporije): ~95 % puta do kraja koraka
    [[s.f.frequency, BLIZU.f], [s.g.gain, BLIZU.g], [s.p && s.p.pan, BLIZU.pan]].forEach(([a, v]) => {
      if (!a) return;
      try { a.cancelScheduledValues(kad); a.setValueAtTime(a.value, kad); a.setTargetAtTime(v, kad, d / 3.2); } catch (e) { }
    });
  }
  function stani(fade = .35) {
    red++;
    const s = sad; sad = null; if (!s || !ctx) return;
    const t = ctx.currentTime; s.izvori.forEach(x => utisaj(x, t, fade));
  }

  function voznja(v) {
    const d = DAT[v]; if (!ukljucen || !d || !kontekst()) return null;
    if (d.prilaz) ucitaj(d.prilaz);
    ucitaj(d.ubrzanje); ucitaj(d.kocenje);
    const pt = d.pretapanje || PRETAPANJE;
    let moj = -1, ubrz = null, put = null;
    const moje = () => !!sad && moj === red;
    function novo() {
      stani(.1); moj = red; sad = { izvori: [] };
      if (ctx.state === 'suspended') ctx.resume().catch(() => { });
      return sad;
    }
    return (k, trajanje, cilj) => {
      if (k === 'nagrada') {
        // samo vozila koja se pale već s nagradom (avion): iz daljine dok vozilo nije na ekranu
        if (!d.prilaz || !ukljucen) return;
        const s = novo(), t0 = ctx.currentTime, ch = put = daljina(); s.izvori.push(ch);
        ucitaj(d.prilaz).then(b => {
          if (!b || moj !== red || put !== ch) return;
          const sada = ctx.currentTime;
          ch.n = izvor(b, sada, sada - t0, d.glas, .05, d.petljaP, ch.f).n;
        });
      } else if (k === 'varr') {
        if (put && moje()) priblizi(put, ctx.currentTime, trajanje);
      } else if (k === 'board') {
        const s = put && moje() ? sad : novo();
        if (!ukljucen) return;
        const t0 = ctx.currentTime, p0 = put;
        ucitaj(d.ubrzanje).then(b => {
          if (!b || moj !== red) return;
          const sada = ctx.currentTime, od = d.kvacilo - trajanje + (sada - t0) + kasnjenje();
          if (od > d.kvacilo + 1) return;   // stiglo prekasno
          ubrz = izvor(b, sada, od, d.glas, p0 ? pt : .03, d.petlja); s.izvori.push(ubrz);
          if (p0) { utisaj(p0, sada, pt); if (put === p0) put = null; }   // prilaz se pretopi u polijetanje
        });
      } else if (k === 'ride') {
        if (!moje()) return;
        if (trajanje < NAJKRACA) { stani(.15); return; }
        // auto i motor: kočenje ne kreće prije 45 % vožnje (prema cilju na 30 %). Avion: slijetanje kreće kad se avion
        // počne spuštati (spust), a najranije `stop` prije kraja; početak datoteke se preskoči da dodir bude na kraju leta
        const s = sad, poc = d.spust ? Math.max(d.spust * trajanje, trajanje - d.stop) : cilj ? .3 * trajanje : Math.max(.45 * trajanje, trajanje - d.stop);
        const od0 = d.spust ? d.stop - (trajanje - poc) : 0, T = ctx.currentTime + poc - kasnjenje();
        ucitaj(d.kocenje).then(b => {
          if (!b || moj !== red) return;
          const sada = ctx.currentTime, kad = Math.max(sada, T);
          if (ubrz) utisaj(ubrz, kad, pt);
          s.izvori.push(izvor(b, kad, od0 + kad - T, d.glas, pt));
        });
      } else if (k === 'vfade' || k === null) {
        if (moj === red) stani(k ? .3 : .15);
      }
    };
  }

  function gumb() {
    const b = document.getElementById('zvukBtn'); if (!b) return;
    b.setAttribute('aria-pressed', ukljucen ? 'true' : 'false');
    b.classList.toggle('ugaseno', !ukljucen);
    const t = b.querySelector('.t'); if (t) t.textContent = ukljucen ? 'Zvuk uključen' : 'Zvuk isključen';
  }
  function postavi(da) {
    ukljucen = !!da;
    try { localStorage.setItem(KLJUC, ukljucen ? '1' : '0'); } catch (e) { }
    if (ukljucen) otkljucaj(); else stani(.15);
    gumb();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stani(.1); });
  function spoji() { const b = document.getElementById('zvukBtn'); if (b) b.addEventListener('click', () => postavi(!ukljucen)); gumb(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', spoji); else spoji();

  root.Zvuk = { voznja, stani, postavi, get ukljucen() { return ukljucen; } };
})(window);
