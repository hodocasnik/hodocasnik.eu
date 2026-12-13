/* Hodočasnik: zvukovi igre (Web Audio).
   Zasad auto i motor, i to u ritmu vožnje: od ulaska do izlaska. Oba su sintetizirana, nisu snimke:
   auto alati/zvuk_auto.py (redni šesterac), motor alati/zvuk_motor.py (trkaći četverocilindraš kao u MotoGP-u, 18 000 o/min;
   Sportski motor iz ormara ima svoj zvuk u stilu H2: redni četverocilindraš s kompresorom, 14 000 o/min;
   Trkaći u stilu R1: redni četverocilindraš s križnom radilicom, 14 000 o/min).
   Motor ide istim redom kao auto, uz quickshifter (1., 2., duga 3.) i međugas 3 -> 2 -> 1 pri kočenju.
   Zvuk po vozilu iz ormara: DAT['moto:sportski'] ima prednost pred DAT.moto (vozilo iz Ormar.izgled()).
   Učitava se samo zvuk vozila koje se trenutno nosi.
     ulazak (board)   kreće zvuk/auto-ubrzanje.mp3: gas, a na oznaci `kvacilo` start s kvačilom točno kad auto krene
     vožnja (ride)    brzine 1., 2., 3. (dulje vožnje i 4., 5., 6.) dok auto ubrzava, pa zvuk/auto-kocenje.mp3 tako da
                      auto stane na oznaci `stop` u trenutku kad vožnja završi (kočenje ne kreće prije 45 % vožnje)
     izlazak          ler dok izlaze, pa se stiša kad auto nestaje (vfade)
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
    'moto:sportski': { ubrzanje: 'zvuk/motor-h2-ubrzanje.mp3?v=1', kocenje: 'zvuk/motor-h2-kocenje.mp3?v=1', kvacilo: .45, stop: 1.45, glas: .8 },
    'moto:trkaci': { ubrzanje: 'zvuk/motor-r1-ubrzanje.mp3?v=1', kocenje: 'zvuk/motor-r1-kocenje.mp3?v=1', kvacilo: .45, stop: 1.45, glas: .8 }
  };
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
  // zvuk za vozilo v (car, moto) prema onome što se nosi iz ormara; bez svog zvuka vrijedi zvuk vrste
  const ORM = { car: 'auto', moto: 'moto' };
  function izbor(v) {
    let k = null;
    try { k = root.Ormar && ORM[v] ? root.Ormar.izgled()[ORM[v]] : null; } catch (e) { }
    return (k && DAT[v + ':' + k]) || DAT[v] || null;
  }
  const sve = () => Object.keys(ORM).forEach(v => { const d = izbor(v); if (d) { ucitaj(d.ubrzanje); ucitaj(d.kocenje); } });
  function otkljucaj() {
    if (!ukljucen) return;
    const c = kontekst(); if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => { });
    sve();
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(t => root.addEventListener(t, otkljucaj, { capture: true, passive: true }));

  // kašnjenje izlaza (zvučnici, Bluetooth): zvuk se pušta toliko ranije da se čuje u trenutku slike
  const kasnjenje = () => Math.min(.3, (ctx.outputLatency || 0) + (ctx.baseLatency || 0));
  function izvor(b, kad, od, glas, uvod) {
    const n = ctx.createBufferSource(), g = ctx.createGain();
    n.buffer = b; n.connect(g); g.connect(izlaz);
    if (uvod) { g.gain.setValueAtTime(0, kad); g.gain.linearRampToValueAtTime(glas, kad + uvod); } else g.gain.setValueAtTime(glas, kad);
    n.start(kad, Math.max(0, Math.min(b.duration - .05, od)));
    return { n, g };
  }
  function utisaj(s, kad, fade) {
    try { s.g.gain.cancelScheduledValues(kad); s.g.gain.setValueAtTime(s.g.gain.value, kad); s.g.gain.linearRampToValueAtTime(0, kad + fade); s.n.stop(kad + fade + .03); } catch (e) { }
  }
  function stani(fade = .35) {
    red++;
    const s = sad; sad = null; if (!s || !ctx) return;
    const t = ctx.currentTime; s.izvori.forEach(x => utisaj(x, t, fade));
  }

  function voznja(v) {
    const d = izbor(v); if (!ukljucen || !d || !kontekst()) return null;
    ucitaj(d.ubrzanje); ucitaj(d.kocenje);
    let moj = 0, ubrz = null;
    return (k, trajanje, cilj) => {
      if (k === 'board') {
        stani(.1); moj = red; sad = { izvori: [] }; const s = sad;
        if (!ukljucen) return;
        if (ctx.state === 'suspended') ctx.resume().catch(() => { });
        const t0 = ctx.currentTime;
        ucitaj(d.ubrzanje).then(b => {
          if (!b || moj !== red) return;
          const sada = ctx.currentTime, od = d.kvacilo - trajanje + (sada - t0) + kasnjenje();
          if (od > d.kvacilo + 1) return;   // stiglo prekasno
          ubrz = izvor(b, sada, od, d.glas, .03); s.izvori.push(ubrz);
        });
      } else if (k === 'ride') {
        if (!sad || moj !== red) return;
        if (trajanje < NAJKRACA) { stani(.15); return; }
        const s = sad, poc = cilj ? .3 * trajanje : Math.max(.45 * trajanje, trajanje - d.stop);
        const T = ctx.currentTime + poc - kasnjenje();
        ucitaj(d.kocenje).then(b => {
          if (!b || moj !== red) return;
          const sada = ctx.currentTime, kad = Math.max(sada, T);
          if (ubrz) utisaj(ubrz, kad, PRETAPANJE);
          s.izvori.push(izvor(b, kad, kad - T, d.glas, PRETAPANJE));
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
