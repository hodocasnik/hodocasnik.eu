/* Hodočasnik: zvukovi igre (Web Audio).
   Zasad samo auto: cijela vožnja (redni šesterac kroz 1., 2. i 3. brzinu, pa kratko kočenje), zvuk/e46m3-voznja.mp3.
   Sintetiziran je alatom alati/zvuk_e46m3.py (nije snimka pravog auta).
   Zvuk.vozilo(v) pušta zvuk vozila v (igra.js ga zove kad Isus sjedne za volan), Zvuk.stani() ga stiša (iduće pitanje).
   Preglednik pušta zvuk tek nakon prvog dodira ili tipke, pa se tada i učitava. Gumb u izborniku (#zvukBtn) gasi i pali
   zvuk, a izbor se pamti na uređaju (hodocasnik2:zvuk). Na iPhoneu zvuk poštuje prekidač za tihi način. */
(function (root) {
  'use strict';
  const KLJUC = 'hodocasnik2:zvuk';
  // od: odakle u datoteci kreće (ler je kratak, start s kvačilom pada kad auto krene), glas: glasnoća
  const DAT = { car: { src: 'zvuk/e46m3-voznja.mp3?v=1', od: .3, glas: .8 } };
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
  function ucitaj(id) {
    if (uc[id]) return uc[id];
    const c = kontekst(), d = DAT[id]; if (!c || !d) return Promise.resolve(null);
    uc[id] = fetch(d.src).then(r => { if (!r.ok) throw new Error('zvuk ' + r.status); return r.arrayBuffer(); })
      .then(a => new Promise((ok, ne) => { const p = c.decodeAudioData(a, ok, ne); if (p && p.then) p.then(ok, ne); }))
      .then(b => (buf[id] = b), () => { uc[id] = null; return null; });
    return uc[id];
  }
  function otkljucaj() {
    if (!ukljucen) return;
    const c = kontekst(); if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => { });
    Object.keys(DAT).forEach(ucitaj);
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(t => root.addEventListener(t, otkljucaj, { capture: true, passive: true }));

  function stani(fade = .35) {
    red++;
    const s = sad; sad = null; if (!s || !ctx) return;
    const t = ctx.currentTime;
    try { s.g.gain.cancelScheduledValues(t); s.g.gain.setValueAtTime(s.g.gain.value, t); s.g.gain.linearRampToValueAtTime(0, t + fade); s.n.stop(t + fade + .05); } catch (e) { }
  }
  function vozilo(v) {
    const d = DAT[v]; if (!ukljucen || !d) return;
    const c = kontekst(); if (!c) return;
    stani(.1);
    const moj = ++red, t0 = performance.now();
    const sviraj = b => {
      if (!b || !ukljucen || moj !== red) return;
      const kasni = (performance.now() - t0) / 1000; if (kasni > 1.5) return;   // stiglo prekasno: bez zvuka nego krivo
      if (c.state === 'suspended') c.resume().catch(() => { });
      const n = c.createBufferSource(), g = c.createGain();
      n.buffer = b; g.gain.value = d.glas; n.connect(g); g.connect(izlaz);
      n.start(0, Math.min(b.duration - .1, d.od + kasni));
      const s = { n, g }; sad = s; n.onended = () => { if (sad === s) sad = null; };
    };
    if (buf[v]) sviraj(buf[v]); else ucitaj(v).then(sviraj);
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

  root.Zvuk = { vozilo, stani, postavi, get ukljucen() { return ukljucen; } };
})(window);
