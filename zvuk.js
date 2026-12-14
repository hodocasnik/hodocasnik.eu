/* Hodočasnik: zvukovi igre (Web Audio).
   Zasad auto, motor, helikopter i avion, i to u ritmu vožnje. Svi su sintetizirani, nisu snimke:
   auto alati/zvuk_auto.py (redni šesterac), motor alati/zvuk_motor.py (trkaći četverocilindraš kao u MotoGP-u, 18 000 o/min;
   Sportski motor iz ormara ima svoj zvuk u stilu H2: redni četverocilindraš s kompresorom, 14 000 o/min;
   Trkaći u stilu R1: redni četverocilindraš s križnom radilicom, 14 000 o/min),
   helikopter alati/zvuk_heli.py (težak dvokraki rotor, turbina), avion alati/zvuk_avion.py (mlažnjak s naknadnim izgaranjem).
   Motor ide istim redom kao auto, uz quickshifter (1., 2., duga 3.) i međugas 3 -> 2 -> 1 pri kočenju.
   Zvuk po vozilu iz ormara: DAT['moto:sportski'] ima prednost pred DAT.moto (vozilo iz Ormar.izgled()).
   Učitava se samo zvuk vozila koje se trenutno nosi.
     ulazak (board)   kreće zvuk/auto-ubrzanje.mp3: gas, a na oznaci `kvacilo` start s kvačilom točno kad auto krene
     vožnja (ride)    brzine 1., 2., 3. (dulje vožnje i 4., 5., 6.) dok auto ubrzava, pa zvuk/auto-kocenje.mp3 tako da
                      auto stane na oznaci `stop` u trenutku kad vožnja završi (kočenje ne kreće prije 45 % vožnje)
     izlazak          ler dok izlaze, pa se stiša kad auto nestaje (vfade)
   Helikopter kreće već s nagradom (konfeti) i prati svaki korak animacije (vidi letjelica niže):
     nagrada          heli-dolazak.mp3 izdaleka, s lijeva: helikopter dolijeće
     dolazak          auto i motor: čim Isus izađe s puta (jout), čuje se izdaleka kako dovozi vozilo u 3. brzini (kraj 3. brzine
                      iz ubrzanja, oznaka `treca`), pa koči i stane (`stop` u kočenju) točno kad vozilo stane na kraju koraka varr
     dolazak (varr)   spušta se pred hodočasnika (udarci lopatica najjači) i sleti na oznaci `dodir1` kad korak završi
     ulazak (board)   rotor se vrti na tlu; na oznaci `polet` (početak vožnje) puna snaga i polijetanje, pa let
     vožnja (ride)    heli-slijetanje.mp3 se pretopi u istom taktu rotora prije spuštanja, dodir s tlom (`dodir2`) na kraju vožnje
     izlazak          rotor na tlu, a kad helikopter nestaje (vfade), turbina se gasi i zvuk se stiša
   Avion (mlažnjak, svi avioni iz ormara) kreće već s nagradom i prati svaki dio animacije leta:
     nagrada          igra.js javlja korak 'nagrada' s pečatom i konfetima: kreće zvuk/avion-prilaz.mp3 (pokretač, paljenje,
                      turbina se zavrti do lera). Avion još nije na ekranu, pa se čuje iz daljine, mutnije i s lijeva
     dolazak (varr)   dok avion dolazi s lijeva, zvuk se približi: filtar, glasnoća i panorama do sredine
     ulazak (board)   pretopi se u zvuk/avion-polijetanje.mp3 tako da puni gas (oznaka `kvacilo`) krene točno s letom
     let (ride)       turbina zaurla, pali se naknadno izgaranje (udar), grmljavina i pucketanje mlaza, u krug (`petlja`)
                      koliko god let traje; kad se avion počne spuštati (74 % leta, `spust`), zvuk/avion-slijetanje.mp3:
                      gas dolje, a kotači dotaknu pistu (oznaka `stop`) točno kad let završi
     izlazak          obrnuti potisak pa ler dok izlaze, a stiša se kad avion nestaje (vfade)
   Hodanje, magarac i bicikl su snimke (ElevenLabs, Dorin izbor; popis i prompti u zvuk/sfx/zvukovi.json), petlje u ritmu koraka:
     hodanje          koraci dvojice (zvuk/vozila/hod.mp3) od početka do kraja koraka walk
     magarac, bicikl  od izlaska Isusa (jout) izdaleka, približi se dok dolazi (varr); magarac uspori i stane (magarac_stane),
                      bicikl koči (bicikl_kocnica) tako da stane kad i na ekranu; kad sjedaju magarac se javi (magarac_njak),
                      a bicikl zazvoni (bicikl_zvonce); puna glasnoća u vožnji, tiše dok silaze, a kad nestaje, zvuk se izgubi
   Zvuk.nagrada(v) pušta nagradu za točan odgovor razine vozila v (zvuk/sfx/nagrada_r1_a … r7_a) s pečatom i konfetima.
   Zvuk.voznja(v) vraća funkciju koju igra.js daje Sceni.ride (zove se na početku svakog koraka vožnje), ili null.
   igra.js je zove i s ('nagrada', sekunde do dolaska vozila) čim krenu konfeti; auto i motor to ne trebaju.
   Zvuk.stani() stiša sve, i glas (iduće pitanje). Preglednik pušta zvuk tek nakon prvog dodira ili tipke, pa se tada i učitava.
   Zvuk.govor(url) pušta glas Isusa ili Gospe (glas.js) mimo ostalog zvuka, a sve ostalo se dok govori stiša za 12 dB; vraća
   obećanje koje se ispuni kad glas završi (true) ili ako se nije čuo (false). Glas se čuje i kad je zvuk u izborniku isključen
   (autoričina odluka): gumb gasi nagrade, vozila i efekte, a glasove ne. Zvuk.staniGovor() stiša samo glas.
   Zvuk.efekt(id) pušta kratki zvuk trenutka iz zvuk/sfx (EFEKTI; popis i izvor u zvuk/sfx/zvukovi.json); zakašnjeli se preskoči.
   S { nakonDodira: true } zvuk koji stigne prije prvog dodira (preglednik još ne pušta zvuk) čeka dodir, najviše minutu.
   Gumb u izborniku (#zvukBtn) gasi i pali zvuk, a izbor se pamti na uređaju (hodocasnik2:zvuk).
   Na iPhoneu zvuk poštuje prekidač za tihi način. */
(function (root) {
  'use strict';
  const KLJUC = 'hodocasnik2:zvuk';
  const DAT = {
    // auto i motor: `treca` je mjesto u ubrzanju gdje obična vožnja prelazi u kočenje (3. brzina; auto 84 km, motor 120 km),
    // odatle kreće dolazak; `varr` je trajanje koraka varr u sceni (s), da kočenje stane kad vozilo stane
    car: { ubrzanje: 'zvuk/auto-ubrzanje.mp3?v=2', kocenje: 'zvuk/auto-kocenje.mp3?v=2', kvacilo: .45, stop: 1.45, glas: .8, treca: 2.05, varr: 1.1 },
    moto: { ubrzanje: 'zvuk/motor-ubrzanje.mp3?v=1', kocenje: 'zvuk/motor-kocenje.mp3?v=1', kvacilo: .45, stop: 1.45, glas: .8, treca: 2.44, varr: 1.1 },
    'moto:sportski': { ubrzanje: 'zvuk/motor-h2-ubrzanje.mp3?v=1', kocenje: 'zvuk/motor-h2-kocenje.mp3?v=1', kvacilo: .45, stop: 1.45, glas: .8, treca: 2.44, varr: 1.1 },
    'moto:trkaci': { ubrzanje: 'zvuk/motor-r1-ubrzanje.mp3?v=1', kocenje: 'zvuk/motor-r1-kocenje.mp3?v=1', kvacilo: .45, stop: 1.45, glas: .8, treca: 2.44, varr: 1.1 },
    // hodanje, magarac i bicikl: petlja `voz` i razine glasnoće po koraku (udio od `glas`); `stane` je zvuk zaustavljanja
    // (staneOd: kreće toliko s prije kraja dolaska; staneDo: završava toliko s nakon kraja dolaska), `sjedne` kad sjedaju
    walk: { voz: 'zvuk/vozila/hod.mp3?v=1', glas: 1.028, hod: true },
    donkey: { voz: 'zvuk/vozila/magarac.mp3?v=1', glas: 1.02, dolazi: .8, staje: [.4, 0], stoji: .12, sjeda: .15, silazi: .25,
      stane: 'zvuk/vozila/magarac_stane.mp3?v=1', glasStane: 1.119, staneOd: .8, sjedne: 'zvuk/vozila/magarac_njak.mp3?v=1', glasSjedne: .658 },
    bike: { voz: 'zvuk/vozila/bicikl.mp3?v=1', glas: 1.108, dolazi: .7, staje: [.5, .1], stoji: .1, sjeda: .15, silazi: .15,
      stane: 'zvuk/vozila/bicikl_kocnica.mp3?v=1', glasStane: .997, staneDo: .25, sjedne: 'zvuk/vozila/bicikl_zvonce.mp3?v=1', glasSjedne: .84 },
    // helikopter: oznake iz alati/zvuk_heli.py; fb je takt udaraca lopatica, faza1 i faza2 udarac u letu u svakom dijelu
    heli: { dolazak: 'zvuk/heli-dolazak.mp3?v=2', slijetanje: 'zvuk/heli-slijetanje.mp3?v=2', let: true, varr: 1.4,
      dodir1: 3.8, polet: 4.25, dodir2: 2.4, fb: 10.7666015625, faza1: 6.04087, faza2: 0.27897, glas: 1 },
    // mlažnjak: `kvacilo` je puni gas za polijetanje, `stop` dodir piste; petlje (s) su odsječci koji se vrte u krug
    jet: { prilaz: 'zvuk/avion-prilaz.mp3?v=1', ubrzanje: 'zvuk/avion-polijetanje.mp3?v=1', kocenje: 'zvuk/avion-slijetanje.mp3?v=1',
      kvacilo: 1, stop: 1.3, glas: 1, spust: .74, pretapanje: .15, petljaP: [3, 5], petlja: [4.2, 7.2] }
  };
  // avion prije dolaska na ekran (daleko) i kad stigne (blizu): granica filtra (Hz), glasnoća, panorama (−1 lijevo)
  const DALEKO = { f: 2200, g: .7, pan: -.6 }, BLIZU = { f: 20000, g: 1, pan: 0 };
  const PRETAPANJE = .04, NAJKRACA = 1.2;   // s; kraća vožnja (npr. smanjeno kretanje) ide bez zvuka
  const TOCNO = .05, PRETOP_LET = .12;      // helikopter: koliko smije kasniti za slikom; pretapanje dolaska u slijetanje
  let ctx = null, izlaz = null, sad = null, red = 0;
  const buf = {}, uc = {};
  let ukljucen = true;
  try { ukljucen = localStorage.getItem(KLJUC) !== '0'; } catch (e) { }
  // Na iPhoneu Web Audio sam poštuje tihi način (na tiho se ne čuje ništa), pa se vrsta zvuka (navigator.audioSession) ne dira:
  // izričito 'ambient' je jedina razlika prema pregledniku u kojem zvuk radi, a na iPhoneu (Safari i Chrome) igra je bila nijema.

  /* iPhone (Safari): zvuk se smije pokrenuti samo u dodiru, a stanje nije samo 'suspended' nego i 'interrupted'
     (poziv, druga aplikacija, zaključan zaslon). budi() ga budi u svakom stanju osim 'running'. */
  const budi = c => { if (c && c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => { }); };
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
  // zvuk za vozilo v prema onome što se nosi iz ormara (npr. 'moto:sportski'); bez svog zvuka vrijedi zvuk vrste
  const ORM = { car: 'auto', moto: 'moto' };
  function izbor(v) {
    let k = null;
    try { k = root.Ormar && ORM[v] ? root.Ormar.izgled()[ORM[v]] : null; } catch (e) { }
    return (k && DAT[v + ':' + k]) || DAT[v] || null;
  }
  const datoteke = d => [d.prilaz, d.ubrzanje, d.kocenje, d.dolazak, d.slijetanje, d.voz, d.stane, d.sjedne].filter(Boolean);
  // nagrada za točan odgovor po razini vozila (R1 hodanje … R7 mlažnjak); unaprijed se učitavaju (mali su)
  const RAZINA = { walk: 1, donkey: 2, bike: 3, car: 4, moto: 5, heli: 6, jet: 7 };
  const nagradaUrl = v => RAZINA[v] ? `zvuk/sfx/nagrada_r${RAZINA[v]}_a.mp3?v=1` : null;
  // efekti trenutaka u igri (plan „Hodočasnik — zvuk, povratak i glasovi”), svi mali, pa se učitaju unaprijed
  const EFEKTI = ['svetiste', 'kraj_karta', 'vatrica_pali', 'znacka', 'album_dolazi', 'album_dio', 'album_svetac', 'ormar_novo', 'istrazivac'];
  const efektUrl = id => EFEKTI.includes(id) ? `zvuk/sfx/${id}_a.mp3?v=1` : null;
  let cekaDodir = null;
  const sve = () => {
    EFEKTI.forEach(id => ucitaj(efektUrl(id)));
    Object.keys(RAZINA).forEach(v => ucitaj(nagradaUrl(v)));
    Object.keys(DAT).filter(v => !v.includes(':')).forEach(v => { const d = izbor(v); if (d) datoteke(d).forEach(ucitaj); });
  };
  function otkljucaj() {
    const c = kontekst(); if (!c) return;   // i kad je zvuk isključen: glasovi Isusa i Gospe se čuju uvijek
    if (c.state !== 'running') {
      budi(c);
      // u samom dodiru kratka tišina: iPhone tek tada pusti zvuk iz konteksta
      try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(0); } catch (e) { }
    }
    if (!ukljucen) return;
    sve();
    if (cekaDodir) { const e = cekaDodir; cekaDodir = null; if (Date.now() - e.t < 60000) setTimeout(() => efekt(e.id), 60); }
  }
  // samo dodiri koje iPhone priznaje za pokretanje zvuka (touchstart i pointerdown ne priznaje); na računalu ih ima dovoljno
  ['touchend', 'pointerup', 'mousedown', 'click', 'keydown'].forEach(t => root.addEventListener(t, otkljucaj, { capture: true, passive: true }));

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

  /* Glas Isusa ili Gospe: ide ravno u zvučnike, mimo izlaza, a izlaz (nagrade, vozila, efekti) se dok govori stiša za 12 dB
     i polako vrati kad završi. Novi glas prekida stari. */
  const STISANO = Math.pow(10, -12 / 20);
  let govori = null;
  function izlazNa(v, t, trajanje) {
    try { izlaz.gain.cancelScheduledValues(t); izlaz.gain.setValueAtTime(izlaz.gain.value, t); izlaz.gain.linearRampToValueAtTime(v, t + trajanje); } catch (e) { }
  }
  function govor(url) {
    utisajGovor(.08);
    if (!url || !kontekst()) return Promise.resolve(false);
    budi(ctx);
    const moj = govori = { n: null, g: null, gotovo: null };
    return new Promise(res => {
      moj.gotovo = res;
      ucitaj(url).then(b => {
        if (!b || govori !== moj) { if (govori === moj) govori = null; res(false); return; }
        const t = ctx.currentTime + .03, n = ctx.createBufferSource(), g = ctx.createGain();
        n.buffer = b; n.connect(g); g.connect(ctx.destination); n.start(t);
        moj.n = n; moj.g = g;
        izlazNa(STISANO, t, .25);
        n.onended = () => { if (govori === moj) { govori = null; izlazNa(1, ctx.currentTime, .5); } res(true); };
      });
    });
  }
  function utisajGovor(fade = .25) {
    const s = govori; govori = null; if (!s) return;
    if (s.n && ctx) { const t = ctx.currentTime; utisaj(s, t, fade); izlazNa(1, t, .5); }
    if (s.gotovo) s.gotovo(false);
  }
  function staniSve(fade = .35) { stani(fade); utisajGovor(Math.min(fade, .25)); }

  /* Helikopter: dio 1 (dolazak) svira od nagrade, a na početku svakog koraka (jout, varr, board, ride) se provjeri je li
     na mjestu na kojem treba biti; ako kasni ili žuri više od TOCNO, pretopi se na pravo mjesto. Dio 2 (slijetanje) se pretopi malo prije nego što se helikopter počne spuštati (zadnjih 18 % vožnje),
     tako da dodir s tlom u zvuku padne na kraj vožnje; pomak do pola udarca lopatice drži isti takt rotora. */
  function letjelica(d) {
    const P = 1 / d.fb;
    let moj = -1, a = null, sidro = null;
    const pocni = () => { stani(.1); moj = red; sad = { izvori: [] }; a = null; sidro = null; budi(ctx); };
    // sidro: u trenutku sidro.t dio 1 treba biti na sidro.o (zvuk ide toliko ranije koliko kasne zvučnici)
    function uskladi(t, o, fade) {
      sidro = { t, o };
      const s = sad, sid = sidro;
      ucitaj(d.dolazak).then(b => {
        if (!b || moj !== red || sad !== s || sidro !== sid) return;
        const sada = ctx.currentTime; let o = sid.o + (sada - sid.t) + kasnjenje();
        if (a) {
          const x = a.o0 + (sada - a.t0);
          if (Math.abs(x - o) < TOCNO) return;
          utisaj(a, sada, fade);
        }
        const kad = sada + Math.max(0, -o), od = Math.max(0, o);
        if (od > b.duration - .3) { a = null; return; }
        a = izvor(b, kad, od, d.glas, a ? fade : .3); a.t0 = kad; a.o0 = od; s.izvori.push(a);
      });
    }
    return (k, trajanje, cilj) => {
      if (!ctx || (!ukljucen && k)) return;
      const sada = ctx.currentTime;
      if (k === 'nagrada') { pocni(); uskladi(sada, d.dodir1 - d.varr - trajanje, .2); return; }
      if (moj !== red || !sad) {   // bez nagrade (ili nakon stišavanja): kreće tek s dolaskom
        if (k !== 'jout' && k !== 'varr') return;
        pocni();
      }
      if (k === 'jout') uskladi(sada, d.dodir1 - d.varr - trajanje, .2);
      else if (k === 'varr') uskladi(sada, d.dodir1 - trajanje, .15);
      else if (k === 'board') uskladi(sada, d.dodir1, .08);
      else if (k === 'ride') {
        if (trajanje < NAJKRACA) { stani(.15); return; }
        uskladi(sada, d.polet, .08);
        const vod = Math.min(d.dodir2 - .1, .18 * trajanje + .35), s = sad, T = sada + trajanje - vod - kasnjenje();
        ucitaj(d.slijetanje).then(b => {
          if (!b || moj !== red || sad !== s) return;
          const kad = Math.max(ctx.currentTime, T); let o = d.dodir2 - vod + (kad - T);
          if (a) { const f = ((a.o0 + kad - a.t0 - d.faza1) - (o - d.faza2)) / P; o += (f - Math.round(f)) * P; utisaj(a, kad, PRETOP_LET); }
          a = null; sidro = null;   // dio 1 je gotov
          s.izvori.push(izvor(b, kad, o, d.glas, PRETOP_LET));
        });
      } else if (k === 'vfade') { if (moj === red) stani(Math.max(.3, trajanje)); }
      else if (k === null) { if (moj === red) stani(.15); }
    };
  }

  // nagrada za točan odgovor: kratki zvuk razine vozila, s pečatom i konfetima (vozilo je ne stišava, a ni ona vozilo)
  function nagrada(v) {
    const url = nagradaUrl(v); if (!url || !ukljucen || !kontekst()) return;
    budi(ctx);
    const t0 = ctx.currentTime;
    ucitaj(url).then(b => { if (b && ukljucen && ctx.currentTime - t0 < .4) izvor(b, ctx.currentTime, 0, 1); });   // zakašnjela nagrada se preskoči
  }

  function efekt(id, o = {}) {
    const url = efektUrl(id); if (!url || !ukljucen || !kontekst()) return;
    if (ctx.state !== 'running') { budi(ctx); if (o.nakonDodira) cekaDodir = { id, t: Date.now() }; }
    const t0 = performance.now();
    ucitaj(url).then(b => {
      if (!b || !ukljucen || ctx.state !== 'running' || performance.now() - t0 > 600) return;   // zakašnjeli efekt se preskoči
      if (cekaDodir && cekaDodir.id === id) cekaDodir = null;
      izvor(b, ctx.currentTime, 0, 1);
    });
  }

  // tišina koju mp3 doda na rubove; petlja se vrti između rubova, bez šava
  function rubovi(b) {
    if (b._rub) return b._rub;
    const x = b.getChannelData(0); let s = 0, e = x.length - 1;
    while (s < e && Math.abs(x[s]) < 1e-4) s++;
    while (e > s && Math.abs(x[e]) < 1e-4) e--;
    return (b._rub = [s / b.sampleRate, (e + 1) / b.sampleRate]);
  }
  /* Hodanje, magarac i bicikl: jedna petlja kojoj se glasnoća mijenja po koracima vožnje (udio od d.glas), uz zvuk
     zaustavljanja na kraju dolaska i zvuk kad sjedaju. Vremena su apsolutna, pa vrijede i ako se zvuk učita kasnije. */
  function koraci(d) {
    let moj = -1, pp = null, put = null;
    const moje = () => !!sad && moj === red;
    function pocni() {
      stani(.1); moj = red; sad = { izvori: [] }; const s = sad;
      budi(ctx);
      const ch = put = d.hod ? null : daljina(); if (ch) s.izvori.push(ch);   // magarac i bicikl dolaze izdaleka
      pp = ucitaj(d.voz).then(b => {
        if (!b || moj !== red || sad !== s) return null;
        const [a, z] = rubovi(b), p = izvor(b, ctx.currentTime, a, 0, 0, [a, z], ch ? ch.f : null);
        s.izvori.push(p); return p;
      });
    }
    const tocke = T => { if (pp) pp.then(p => { if (p) T.forEach(([t, v]) => { try { p.g.gain.linearRampToValueAtTime(v * d.glas, t); } catch (e) { } }); }); };
    function jednom(url, glas, kad) {
      const s = sad, ch = put;
      ucitaj(url).then(b => {
        if (!b || sad !== s || !moje()) return;
        const t = typeof kad === 'function' ? kad(b) : kad;
        s.izvori.push(izvor(b, Math.max(ctx.currentTime, t - kasnjenje()), 0, glas, 0, null, ch ? ch.f : null));
      });
    }
    return (k, trajanje, cilj) => {
      if (!ctx || (!ukljucen && k)) return;
      const t = ctx.currentTime, E = t + trajanje;   // E: kraj ovog koraka
      if (d.hod) {   // hodanje: koraci od početka do kraja hoda
        if (k === 'walk' && trajanje >= NAJKRACA) { pocni(); tocke([[t, 0], [t + .15, 1], [E, 1], [E + .3, 0]]); }
        else if (k === null && moje()) stani(.15);
        return;
      }
      if (k === 'nagrada') return;
      if (k === 'jout' || (k === 'varr' && !moje())) { pocni(); tocke([[t, 0], [t + .2, d.dolazi]]); }
      if (!moje()) return;
      if (k === 'varr') {   // približi se, uspori i stane kad i na ekranu
        priblizi(put, t, trajanje);
        tocke([[E - d.staje[0], d.dolazi], [E - d.staje[1], d.stoji]]);
        if (d.stane) jednom(d.stane, d.glasStane, d.staneOd != null ? E - d.staneOd : b => E + d.staneDo - b.duration);
      } else if (k === 'board') {
        if (d.sjedne) jednom(d.sjedne, d.glasSjedne, t);
        tocke([[E, d.sjeda]]);
      } else if (k === 'ride') {
        if (trajanje < NAJKRACA) { stani(.15); return; }
        tocke([[t + .15, 1], [E, 1], [E + .1, d.silazi]]);
      } else if (k === 'unboard') tocke([[E, .6]]);
      else if (k === 'vfade') tocke([[E, 0]]);
      else if (k === null) stani(.15);
    };
  }

  function voznja(v) {
    const d = izbor(v); if (!ukljucen || !d || !kontekst()) return null;
    datoteke(d).forEach(ucitaj);
    if (d.let) return letjelica(d);
    if (d.voz) return koraci(d);
    const pt = d.pretapanje || PRETAPANJE;
    let moj = -1, ubrz = null, put = null;
    const moje = () => !!sad && moj === red;
    function novo() {
      stani(.1); moj = red; sad = { izvori: [] };
      budi(ctx);
      return sad;
    }
    /* Auto i motor: dolazak. Kočenje (od početka datoteke) završi na oznaci `stop` točno kad vozilo stane (kraj koraka varr);
       prije toga, koliko stane, kraj 3. brzine iz ubrzanja (do oznake `treca`). Sve izdaleka, a u koraku varr se približi. */
    function dolazak(doStopa) {
      const s = novo(), t0 = ctx.currentTime, ch = put = daljina(); ch.stop = t0 + doStopa; s.izvori.push(ch);
      Promise.all([ucitaj(d.ubrzanje), ucitaj(d.kocenje)]).then(([bu, bk]) => {
        if (!bu || !bk || moj !== red || put !== ch) return;
        const sada = ctx.currentTime, K = ch.stop - d.stop - kasnjenje(), lead = K - sada;
        if (lead > .2) {
          const u = izvor(bu, sada, d.treca - lead, d.glas, .1, null, ch.f); s.izvori.push(u);
          try { u.g.gain.setValueAtTime(d.glas, K); u.g.gain.linearRampToValueAtTime(0, K + .04); u.n.stop(K + .07); } catch (e) { }
        }
        const kk = izvor(bk, Math.max(sada, K), Math.max(0, sada - K), d.glas, lead > .2 ? .04 : .1, null, ch.f);
        ch.n = kk.n; s.izvori.push(kk);
      });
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
      } else if (k === 'jout' || k === 'varr') {
        // auto i motor: dolazak s kočenjem već od izlaska Isusa (varr traje kao u sceni, skalirano kao jout, npr. smanjeno kretanje);
        // u koraku varr se provjeri da stop pada na kraj dolaska, inače se dolazak složi ponovno
        if (d.treca && ukljucen) {
          const sada = ctx.currentTime;
          if (k === 'jout') dolazak(trajanje + d.varr * trajanje / .7);
          else if (!(put && moje()) || Math.abs(put.stop - (sada + trajanje)) > .1) dolazak(trajanje);
        }
        if (k === 'varr' && put && moje()) priblizi(put, ctx.currentTime, trajanje);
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
    const t = b.querySelector('.t'); if (t) t.textContent = ukljucen ? 'Zvuk uključen' : 'Zvuk isključen, osim glasova';
  }
  function postavi(da) {
    ukljucen = !!da;
    try { localStorage.setItem(KLJUC, ukljucen ? '1' : '0'); } catch (e) { }
    if (ukljucen) otkljucaj(); else stani(.15);   // glas koji teče se ne prekida
    gumb();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) staniSve(.1); else budi(ctx); });
  function spoji() { const b = document.getElementById('zvukBtn'); if (b) b.addEventListener('click', () => postavi(!ukljucen)); gumb(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', spoji); else spoji();

  root.Zvuk = { voznja, nagrada, efekt, stani: staniSve, govor, staniGovor: utisajGovor, postavi, get ukljucen() { return ukljucen; } };
})(window);
