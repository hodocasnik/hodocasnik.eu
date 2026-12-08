/* Hodočasnik: vesela vatrica. Svaka vatrica u igri (element s klasom plamen) je hibridna pikselna vatrica sa smješkom.
   Crtež je pikselna karta (s ditheringom između slojeva) koja ide kroz Scale2x, glatko povećanje i doradu (obris, odsjaj,
   sjena), kao vozila u scena.js. Kretanje je glatko: tijelo se njiše valom koji ide od dna prema vrhu (crta se u tankim
   trakama, svaka malo pomaknuta), diše, a jezici trepere kroz pikselne sličice s kratkim pretapanjem. Lice je zaseban sloj
   koji ide s tijelom: trepće, smije se kad se upali (^ ^), a ugašena vatrica spava, siva, i iznad nje lete pikselni z.
   Velika vatrica pušta žeravice prema gore. Na kraju dnevnog puta velika se vatrica upali cijelom animacijom: iskra doleti,
   vatrica se stisne, odskoči i frcnu iskre.
   Velike vatrice (od 32 px) imaju kartu 30×36, male 16×19 s krupnijim licem. Platno se uvijek crta barem u dvostrukoj
   gustoći, pa je i na običnom ekranu (Chrome na računalu) glatka. Stari SVG s klasom plamen zamjenjuje se sam
   (MutationObserver): <span class="plamen vz …"> drži mjesto iste veličine, a platno unutra je veće pa iskre smiju van. */
(() => {
'use strict';
const TAU = Math.PI * 2;
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const mirno = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
// barem 2: na ekranu gustoće 1 crta se dvostruko pa preglednik smanji, rubovi ostaju glatki
const dpr = () => Math.max(2, Math.min(3, window.devicePixelRatio || 1));
const ease = u => u * u * (3 - 2 * u);
const kljuc = (k, u) => { if (u <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (u <= k[i][0]) { const [u0, a] = k[i - 1], [u1, b] = k[i]; return a + (b - a) * ease((u - u0) / (u1 - u0)); } return k[k.length - 1][1]; };
const rnd = (a, b) => a + Math.random() * (b - a);

/* ===== HIBRID (kao vozila u scena.js) ===== */
// platna iz kojih se čita (getImageData) traže willReadFrequently, inače ih Chrome drži na grafičkoj i svako čitanje koči
function platno(w, h, cita) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); if (cita) c.getContext('2d', { willReadFrequently: true }); return c; }
function scale2x(src) {
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, c = platno(w * 2, h * 2, true);
  const g = c.getContext('2d'), out = g.createImageData(w * 2, h * 2), o = out.data;
  const px = (x, y) => { x = x < 0 ? 0 : x >= w ? w - 1 : x; y = y < 0 ? 0 : y >= h ? h - 1 : y; return (y * w + x) * 4; };
  const eq = (i, j) => d[i] === d[j] && d[i + 1] === d[j + 1] && d[i + 2] === d[j + 2] && d[i + 3] === d[j + 3];
  const put = (x, y, i) => { const k = (y * w * 2 + x) * 4; o[k] = d[i]; o[k + 1] = d[i + 1]; o[k + 2] = d[i + 2]; o[k + 3] = d[i + 3]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const E = px(x, y), B = px(x, y - 1), Dd = px(x - 1, y), F = px(x + 1, y), H = px(x, y + 1), ok = !eq(B, H) && !eq(Dd, F);
    put(x * 2, y * 2, ok && eq(Dd, B) ? Dd : E); put(x * 2 + 1, y * 2, ok && eq(B, F) ? F : E);
    put(x * 2, y * 2 + 1, ok && eq(Dd, H) ? Dd : E); put(x * 2 + 1, y * 2 + 1, ok && eq(H, F) ? F : E);
  }
  g.putImageData(out, 0, 0); return c;
}
function dorada(A, D, ob, svjetlo) {
  const W = A.width, H = A.height, g = A.getContext('2d'), d = .7 * D;
  const rim = platno(W, H), rg = rim.getContext('2d');
  rg.drawImage(A, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#fff'; rg.fillRect(0, 0, W, H); rg.globalCompositeOperation = 'destination-out'; rg.drawImage(A, -d, d);
  const sh = platno(W, H), sg = sh.getContext('2d');
  sg.drawImage(A, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#1a1030'; sg.fillRect(0, 0, W, H); sg.globalCompositeOperation = 'destination-out'; sg.drawImage(A, d * 1.4, -d * 1.4);
  g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = svjetlo; g.drawImage(rim, 0, 0); g.globalAlpha = .16; g.drawImage(sh, 0, 0); g.restore();
  const out = platno(W, H), og = out.getContext('2d'), t = Math.max(1, .6 * D);
  for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; og.drawImage(A, Math.cos(a) * t, Math.sin(a) * t); }
  og.globalCompositeOperation = 'source-in'; og.fillStyle = ob; og.fillRect(0, 0, W, H); og.globalCompositeOperation = 'source-over'; og.drawImage(A, 0, 0);
  return out;
}
/* pikselna karta -> hibridni crtež s Dd piksela uređaja po pikselu karte (bez obrisa kad ob nije zadan: za lice) */
function hibrid(pix, Dd, ob, svjetlo) {
  const up = scale2x(scale2x(pix)), A = platno(pix.width * Dd, pix.height * Dd), g = A.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(up, 0, 0, A.width, A.height);
  return ob ? dorada(A, Dd, ob, svjetlo) : A;
}
function crtaj(w, h, fn) {
  const c = platno(w + 4, h + 4, true), g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const b = fn(x + .5, y + .5, x, y); if (b) { g.fillStyle = b; g.fillRect(x + 2, y + 2, 1, 1); } }
  return c;
}

/* ===== PLAMEN: pikselni oblik s jezicima, slojevi 0 (rub) do 3 (jezgra) =====
   o.r polumjer, o.jez veličina jezika, o.iskra odvojena iskrica, o.sw njihanje u samoj karti (1 = staro; nova vatrica
   njiše se glatko pri crtanju pa ima 0), o.dit dithering na granicama unutarnjih slojeva (pikselna tekstura vatre), o.ditDo do kojeg sloja (1 = samo crveno-narančasta granica, jezgra oko lica ostaje čista). */
function plamenFn(f, n, W, H, o) {
  const T = TAU * f / n, x0 = W / 2, Rb = W * o.r, R = Rb + .3 * Math.sin(2 * T), yc = H - R - .2;
  const yt = 2 + 1.2 * Math.sin(T + 1.3), sw = Rb * .23 * Math.sin(T) * (o.sw == null ? 1 : o.sw), jz = o.jez, dit = o.dit || 0;
  const tijelo = k => {
    const Rk = R * k, yk = yc + (R - Rk) * .62, tk = yk - (yc - yt) * (.22 + .78 * k);
    return (x, y) => {
      if (y >= yk) return (x - x0) ** 2 + (y - yk) ** 2 <= Rk * Rk;
      const t = (yk - y) / (yk - tk); if (t > 1) return false;
      return Math.abs(x - x0 - sw * k * t * t) <= Rk * Math.pow(1 - t, 1.15) * (1 + .2 * Math.sin(t * Math.PI));
    };
  };
  const jezik = (str, faza, k) => {
    const w = R * .38 * k, bx = x0 + str * R * .6, by = yc - R * .05, h = R * k * (1.05 + .4 * Math.sin(T + faza)), lean = str * R * .3;
    return (x, y) => {
      if (y >= by) return (x - bx) ** 2 + (y - by) ** 2 <= w * w;
      const t = (by - y) / h; if (t > 1) return false;
      return Math.abs(x - bx - lean * t * t - sw * .5 * t) <= w * Math.pow(1 - t, 1.25);
    };
  };
  const S = [[tijelo(1), jezik(-1, 0, jz), jezik(1, 2.1, jz)], [tijelo(.76), jezik(-1, .7, .6 * jz), jezik(1, 2.8, .6 * jz)], [tijelo(.52)], [tijelo(.27)]];
  const isk = o.iskra && Math.sin(T * 2 + .5) > .45 ? [Math.round(x0 + sw * 1.6), Math.round(yt - 3.5)] : null;
  return (x, y, ix, iy) => {
    if (!S[0].some(fn => fn(x, y))) return isk && (ix === isk[0] || ix === isk[0] - 1) && (iy === isk[1] || iy === isk[1] + 1) ? 1 : -1;
    // unutarnji slojevi: točka se malo primakne ili odmakne od središta po Bayerovoj matrici, pa je granica pikselno izmiješana
    let px = x, py = y;
    if (dit) { const k = 1 + dit * (BY[(ix & 3) + (iy & 3) * 4] / 16 - .47); px = x0 + (x - x0) * k; py = yc + (y - yc) * k; }
    let l = 0; for (let i = 1; i < 4; i++) if (i <= (o.ditDo || 3) ? S[i].some(fn => fn(px, py)) : S[i].some(fn => fn(x, y))) l = i;
    return l;
  };
}
const VATRA = ['#c0392f', '#e8731f', '#f2b134', '#fff1b8'];
const PEPEO = ['#4f5675', '#6b7290', '#8d93ad', '#b3b8cc'];   // ugašena: svijetlo siva, da se vidi i na tamnoj traci
const TAMNO = '#2a1418', JEZIK = '#e0503a', RUMEN = '#ff8a7a';
/* Dvije karte; lice je zadano točkama lijeve polovice (zrcali se oko sredine). u = visina lica od dna (0–1), za njihanje. */
const KARTE = {
  velika: { W: 30, H: 36, N: 12, fps: 11, o: { r: .38, jez: .7, sw: 0, dit: .12, ditDo: 1 }, u: .32,
    oci: [[10, 21], [11, 21], [10, 22], [11, 22], [10, 23], [11, 23]], sjaj: [10, 21], trep: [[9, 23], [10, 23], [11, 23], [12, 23]],
    sreca: [[9, 23], [10, 22], [11, 22], [12, 23]], spi: [[9, 22], [10, 23], [11, 23], [12, 22]],
    cudi: [[10, 20], [11, 20], [9, 21], [10, 21], [11, 21], [9, 22], [10, 22], [11, 22], [10, 23], [11, 23]], cudiUsta: [[14, 26], [13, 27], [14, 27], [14, 28]],
    usta: [[12, 26], [13, 27], [14, 27]], jezik: [[14, 28]], rumen: [[7, 25], [8, 25]], spiUsta: [[14, 27]] },
  mala: { W: 16, H: 19, N: 8, fps: 10, o: { r: .41, jez: .5, sw: 0, dit: 0 }, u: .34,
    oci: [[5, 10], [5, 11]], sjaj: null, trep: [[4, 11], [5, 11]], sreca: [[4, 11], [5, 10], [6, 11]], spi: [[4, 11], [5, 12], [6, 11]],
    cudi: [[5, 9], [4, 10], [5, 10], [5, 11]], cudiUsta: [[7, 14], [7, 15]],
    usta: [[6, 14], [7, 15]], jezik: [], rumen: [[3, 13]], spiUsta: [[7, 14]] },
};
function tijeloKarta(K, f, budna) {
  const fn = plamenFn(f, K.N, K.W, K.H, Object.assign({ iskra: budna && K.W > 20 }, K.o, budna ? {} : { dit: 0 })), pal = budna ? VATRA : PEPEO;
  return crtaj(K.W, K.H, (x, y, ix, iy) => { const l = fn(x, y, ix, iy); return l < 0 ? null : pal[l]; });
}
function liceKarta(K, tip) {
  const c = platno(K.W + 4, K.H + 4, true), g = c.getContext('2d');
  const p = (pts, b) => pts.forEach(([x, y]) => { g.fillStyle = b; g.fillRect(x + 2, y + 2, 1, 1); g.fillRect(K.W - 1 - x + 2, y + 2, 1, 1); });
  if (tip === 'spi') { p(K.spi, TAMNO); p(K.spiUsta, TAMNO); return c; }
  if (tip === 'cudi') { p(K.cudi, TAMNO); if (K.sjaj) p([K.sjaj], '#ffffff'); p(K.cudiUsta, TAMNO); p(K.rumen, RUMEN); return c; }
  if (tip === 'oci') { p(K.oci, TAMNO); if (K.sjaj) p([K.sjaj], '#ffffff'); }
  else p(K[tip], TAMNO);
  p(K.usta, TAMNO); p(K.jezik, JEZIK); p(K.rumen, RUMEN);
  return c;
}
/* Sličice za jednu veličinu: tijela vatre (N), sivo tijelo i četiri lica. Rade se kad zatrebaju ili u stanci preglednika. */
const SLIKE = new Map();
function slike(vrsta, Dd) {
  const kl = vrsta + ':' + Dd.toFixed(2);
  if (SLIKE.has(kl)) return SLIKE.get(kl);
  const K = KARTE[vrsta], N = K.N, g = [], L = {};
  let siva = null;
  const s = {
    K, Dd, N, mix: null, mix2: null, wb: null, pad: Math.ceil(K.H * Dd * .12) + 2,
    gori: f => g[f] || (g[f] = hibrid(tijeloKarta(K, f, true), Dd, '#5e1a14', .22)),
    siva: () => siva || (siva = hibrid(tijeloKarta(K, 0, false), Dd, '#2a2f45', .2)),
    lice: tip => L[tip] || (L[tip] = hibrid(liceKarta(K, tip), Dd)),
    // jedna sličica po koraku; true kad su sve gotove
    korak() {
      if (!siva) { s.siva(); return false; }
      for (const tip of ['spi', 'oci', 'sreca', 'cudi', 'trep']) if (!L[tip]) { s.lice(tip); return false; }
      for (let f = 0; f < N; f++) if (!g[f]) { s.gori(f); return false; }
      return true;
    },
  };
  SLIKE.set(kl, s); return s;
}
const RED = [];
function pripremi(s) { if (s.uRedu) return; s.uRedu = true; RED.push(s); if (RED.length === 1) rad(); }
function rad() {
  const ric = window.requestIdleCallback || (fn => setTimeout(() => { const t0 = performance.now(); fn({ timeRemaining: () => Math.max(0, 8 - (performance.now() - t0)) }); }, 30));
  ric(dl => {
    while (RED.length) { if (RED[0].korak()) RED.shift(); if (dl.timeRemaining() < 4) break; }
    if (RED.length) rad();
  }, { timeout: 400 });
}

/* ===== GLATKO KRETANJE ===== */
/* pretapanje dviju sličica: obriše se pa zbroji (bez 'copy', koji Chrome na grafičkoj ne crta svugdje jednako) */
function pretopi(s, a, b, fr, kam = 'mix') {
  if (a === b || fr <= .001) return a; if (fr >= .999) return b;
  let c = s[kam]; if (!c || c.width !== a.width || c.height !== a.height) c = s[kam] = platno(a.width, a.height);
  const g = c.getContext('2d');
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height);
  g.globalAlpha = 1 - fr; g.drawImage(a, 0, 0);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = fr; g.drawImage(b, 0, 0);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return c;
}
/* tijelo vatre u trenutku t: sličice idu pikselno (fps iz karte), a samo zadnjih 40 % svake se pretopi u iduću */
function tijeloSad(v, t) {
  const s = v.s, N = s.N, p = (t + v.faza) * s.K.fps, i = Math.floor(p), fr = p - i;
  return pretopi(s, s.gori(i % N), s.gori((i + 1) % N), ease(Math.max(0, (fr - .6) / .4)));
}
/* val: pomak (CSS px) za visinu u od dna (0) do vrha (1); dno stoji, vrh se njiše najviše */
function val(v, u, t, A, brz) {
  const ph = v.faza * 2.3;
  return A * Math.pow(u, 1.6) * (Math.sin(TAU * t / (1.25 * brz) + ph - 2.6 * u) + .35 * Math.sin(TAU * t / (.53 * brz) + ph * 1.7 - 4.2 * u));
}
/* tijelo se precrta u tankim vodoravnim trakama, svaka pomaknuta po valu; trake su cijeli redovi pa nema šavova */
function savij(v, src, t, A, brz) {
  const s = v.s, d = dpr(), w = src.width, h = src.height, pad = s.pad;
  let c = s.wb; if (!c || c.width !== w + 2 * pad || c.height !== h) c = s.wb = platno(w + 2 * pad, h);
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  if (!A) { g.drawImage(src, pad, 0); return c; }
  const dno = h - 2 * s.Dd, vis = h - 4 * s.Dd, hs = Math.max(2, Math.ceil(h / 150));
  for (let y = 0; y < h; y += hs) {
    const hh = Math.min(hs, h - y), u = Math.max(0, Math.min(1, (dno - y - hh / 2) / vis));
    g.drawImage(src, 0, y, w, hh, pad + val(v, u, t, A, brz) * d, y, w, hh);
  }
  return c;
}
/* tijelo (već savijeno) i lice na platno, s dnom na dnu mjesta; sx/sy su odskok i disanje oko dna */
function lik(v, g, tijelo, lice, sx, sy, xl, a = 1, dy = 0, rot = 0) {
  if (a <= 0) return;
  const d = dpr(), D = v.s.Dd / d, cx = v.cv.width / d / 2, by = v.dno + 2 * D;
  g.save(); g.globalAlpha = a; g.translate(cx, by + dy); if (rot) g.rotate(rot); g.scale(sx, sy);
  const w = tijelo.width / d, h = tijelo.height / d; g.drawImage(tijelo, -w / 2, -h, w, h);
  if (lice) { const lw = lice.width / d, lh = lice.height / d; g.drawImage(lice, -lw / 2 + xl, -lh, lw, lh); }
  g.restore();
}

/* ===== VATRICE NA STRANICI ===== */
const SVE = new Set();
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.target.__vz) { e.target.__vz.vid = e.isIntersecting; e.target.__vz.zad = ''; } pokreni(); }) : null;
const ro = 'ResizeObserver' in window ? new ResizeObserver(es => { for (const e of es) if (e.target.__vz) postavi(e.target.__vz); pokreni(); }) : null;
let STIL = false;
function stil() {
  if (STIL) return; STIL = true;
  const s = document.createElement('style');
  s.textContent = '.plamen.vz{position:relative;display:inline-block}.plamen.vz>canvas{position:absolute;pointer-events:none;max-width:none!important;max-height:none!important;margin:0!important;image-rendering:auto}.plamen.vz.ugasla{filter:none}';
  document.head.appendChild(s);
}
/* veličina mjesta (CSS) -> platno i sličice */
function postavi(v) {
  // offsetWidth/offsetHeight ne uključuju transform roditelja (npr. scale u slavlju), pa je platno uvijek točno centrirano
  const r = v.el.getBoundingClientRect(), w = v.el.offsetWidth || r.width, h = v.el.offsetHeight || r.height, S = Math.round(Math.min(w, h) * 2) / 2;
  if (!S || S === v.S) return;
  v.S = S; v.K = S >= 40 ? 2.6 : 1.8;
  const d = dpr(), cw = S * v.K, ch = S * v.K, c = v.cv;
  c.width = Math.round(cw * d); c.height = Math.round(ch * d); c.style.width = cw + 'px'; c.style.height = ch + 'px';
  c.style.left = -(cw - w) / 2 + 'px'; c.style.top = -(ch - S) * .72 + 'px';
  v.dno = S + (ch - S) * .72;          // dno mjesta u koordinatama platna (CSS px)
  const vrsta = S >= 32 ? 'velika' : 'mala', K = KARTE[vrsta];
  v.s = slike(vrsta, Math.round(S * (vrsta === 'mala' ? 1.14 : .97) / K.H * d * 4) / 4);   // mala malo izađe iz okvira, kao stara 14×14 koja ga je cijelog punila
  v.zad = ''; pripremi(v.s);
}
function vezi(el) {
  if (el.__vz) return el.__vz;
  stil();
  el.classList.add('vz'); el.setAttribute('aria-hidden', 'true');
  el.replaceChildren();
  const cv = document.createElement('canvas'); el.appendChild(cv);
  const v = { el, cv, g: cv.getContext('2d'), S: 0, vid: true, faza: Math.random() * 8, budna: !el.classList.contains('ugasla'), anim: null, cest: [], zad: '', zar: 0, zz: .6 };
  el.__vz = v; SVE.add(v);
  if (io) io.observe(el); if (ro) ro.observe(el);
  postavi(v);
  // velika upaljena vatrica (kraj dnevnog puta) pali se cijelom animacijom
  if (v.budna && el.classList.contains('velik') && !mirno()) v.anim = { tip: 'pali', t0: performance.now() / 1000 };
  pokreni();
  return v;
}
/* SVG iz profil.js / index.html postaje <span> iste klase (iste veličine iz CSS-a) */
function nadogradi(el) {
  if (el.__vz) return;
  if (el.tagName && el.tagName.toLowerCase() === 'svg') {
    const s = document.createElement('span');
    for (const at of Array.from(el.attributes)) if (!/^(viewbox|shape-rendering|focusable|xmlns.*|width|height|fill)$/i.test(at.name)) s.setAttribute(at.name, at.value);
    if (el.parentNode) el.parentNode.replaceChild(s, el);
    vezi(s);
  } else vezi(el);
}
function pregledaj(root) {
  if (!root || root.nodeType !== 1) return;
  if (root.classList && root.classList.contains('plamen')) nadogradi(root);
  root.querySelectorAll && root.querySelectorAll('.plamen').forEach(nadogradi);
}
function promjenaKlase(el) {
  const v = el.__vz; if (!v) return;
  const budna = !el.classList.contains('ugasla');
  if (budna === v.budna) return;
  v.budna = budna; v.zad = '';
  if (budna && !mirno()) v.anim = { tip: 'budi', t0: performance.now() / 1000 };
  else v.anim = null;
  pokreni();
}

/* ===== ČESTICE: iskre (frcnu i padaju), žeravice (lete gore), z (dok spava) ===== */
const ZARBOJE = ['#fff1b8', '#f2b134', '#e8731f', '#c0392f'];
const ZSLOVO = ['####', '..#.', '.#..', '####'];
function iskre(v, x, y, n, o = {}) {
  for (let i = 0; i < n; i++) { const a = o.kut != null ? o.kut + rnd(-o.raspon, o.raspon) : rnd(0, TAU), b = rnd(o.vmin || .9, o.vmax || 2.6) * v.S;
    v.cest.push({ x, y, vx: Math.cos(a) * b, vy: Math.sin(a) * b, t: 0, z: rnd(.4, .9), boja: ZARBOJE[i % 4] }); }
}
function crtajCestice(v, g, dt) {
  const G = Math.max(2, Math.min(5, Math.round(v.S / 14)));
  v.cest = v.cest.filter(p => (p.t += dt) < p.z);
  for (const p of v.cest) {
    const k = p.t / p.z;
    if (p.tip === 'zar') {   // žeravica: diže se, vijuga i hladi (žuta -> crvena), nestaje ditheringom
      p.y += p.vy * dt; p.x += Math.sin(p.t * 7 + p.f) * v.S * .25 * dt;
      if (BY[(Math.floor(p.x / G) & 3) + (Math.floor(p.y / G) & 3) * 4] / 16 > (1 - k) * 1.3) continue;
      g.fillStyle = ZARBOJE[Math.min(3, Math.floor(k * 4))]; g.fillRect(Math.round(p.x / G) * G - G / 2, Math.round(p.y / G) * G - G / 2, G, G);
      continue;
    }
    if (p.tip === 'z') {     // pikselni z iznad usnule vatrice
      p.x += p.vx * dt; p.y += p.vy * dt;
      const Z = Math.max(1, Math.round(G * (.55 + .5 * k))), x0 = Math.round(p.x / Z) * Z, y0 = Math.round(p.y / Z) * Z, a = k < .2 ? k / .2 : 1 - ease((k - .2) / .8);
      g.fillStyle = '#c3c8db';
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (ZSLOVO[r][c] === '#' && BY[(c & 3) + (r & 3) * 4] / 16 < a * 1.05) g.fillRect(x0 + c * Z, y0 + r * Z, Z, Z);
      continue;
    }
    const ot = Math.exp(-1.8 * dt); p.vx *= ot; p.vy = p.vy * ot + v.S * 7 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (BY[(Math.floor(p.x / G) & 3) + (Math.floor(p.y / G) & 3) * 4] / 16 > (1 - k) * 1.25) continue;
    g.fillStyle = p.boja; g.fillRect(Math.round(p.x / G) * G - G / 2, Math.round(p.y / G) * G - G / 2, G, G);
  }
}
function prsten(v, g, x, y, k) {
  const G = Math.max(2, Math.min(5, Math.round(v.S / 14))), r = v.S * (.3 + .9 * (1 - (1 - k) ** 2.2)), deb = Math.min(v.S * .16, 8) * (1 - k * .6), a = 1 - k;
  g.fillStyle = '#ffb453';
  for (let yy = Math.floor((y - r - deb) / G) * G; yy <= y + r + deb; yy += G) for (let xx = Math.floor((x - r - deb) / G) * G; xx <= x + r + deb; xx += G) {
    if (Math.abs(Math.hypot(xx + G / 2 - x, yy + G / 2 - y) - r) > deb / 2) continue;
    if (BY[((xx / G) & 3) + ((yy / G) & 3) * 4] / 16 >= a * 1.1) continue; g.fillRect(xx, yy, G, G);
  }
}
function sjaj(g, x, y, r, a) {
  if (a <= 0) return; const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(255,150,60,${.55 * a})`); gr.addColorStop(.5, `rgba(255,120,40,${.18 * a})`); gr.addColorStop(1, 'rgba(255,120,40,0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
/* mirni sjaj s treperenjem; nakon paljenja/buđenja naraste pa se mekano spusti na njega */
const mirniSjaj = (S, t) => S >= 40 ? .44 + .06 * Math.sin(t * 3) + .04 * Math.sin(t * 7.3 + 1) : 0;
function sjajA(S, t, k, vrh) { const m = mirniSjaj(S, t); return k < .35 ? vrh * k / .35 : vrh + (m - vrh) * ease(Math.min(1, (k - .35) / .65)); }

/* ===== CRTANJE JEDNE VATRICE ===== */
function nacrtaj(v, t, dt) {
  if (!v.s) return;
  const d = dpr(), g = v.g, a = v.anim, S = v.S, s = v.s, cx = v.cv.width / d / 2, sred = v.dno - S * .45, mir = mirno();
  // uz smanjeno kretanje vatrica stoji, pa se crta samo kad se promijeni
  if (mir && !a && !v.cest.length) { const kl = v.budna ? 'g' : 's'; if (kl === v.zad) return; v.zad = kl; } else v.zad = '';
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, v.cv.width, v.cv.height);
  const A = mir ? 0 : S * (S >= 32 ? .05 : .06), uL = s.K.u;
  // disanje oko dna: budna se blago izdužuje, usnula dublje i sporije diše
  const di = mir ? 0 : Math.sin(TAU * (t + v.faza) / 1.7), bx = 1 - .012 * di, bs = 1 + .024 * di;
  const sp = mir ? 0 : Math.sin(t * 2.4 + v.faza), spx = 1 + .02 * sp, spy = 1 - .03 * sp;
  const trep = !mir && ((t + v.faza) % 3.3) < .13;
  const spava = () => { const c = savij(v, s.siva(), t, A * .3, 2.2); return [c, val(v, uL, t, A * .3, 2.2)]; };
  const gori = (sivo = 0) => { const src = sivo > 0 ? pretopi(s, tijeloSad(v, t), s.siva(), Math.min(1, sivo), 'mix2') : tijeloSad(v, t); return [savij(v, src, t, A, 1), val(v, uL, t, A, 1)]; };

  if (!v.budna && !a) {
    const [c, xl] = spava(); lik(v, g, c, s.lice('spi'), spx, spy, xl);
    if (!mir && S >= 32 && (v.zz -= dt) <= 0) { v.zz = 1.7; v.cest.push({ tip: 'z', x: cx + S * .22, y: v.dno - S * .95, vx: S * .14, vy: -S * .32, t: 0, z: 1.8 }); }
    crtajCestice(v, g, dt); return;
  }
  // žeravice iz vrha velike budne vatrice
  if (!mir && v.budna && S >= 40 && (v.zar -= dt) <= 0) { v.zar = rnd(.22, .5); v.cest.push({ tip: 'zar', x: cx + rnd(-.16, .16) * S, y: v.dno - S * rnd(.5, .8), vy: -S * rnd(.45, .75), t: 0, z: rnd(.7, 1.2), f: rnd(0, TAU) }); }
  if (!a) {
    if (S >= 40) sjaj(g, cx, sred, S * .9, mirniSjaj(S, t));
    const iz = v.izraz && t < v.izraz.do ? v.izraz.tip : null;
    const [c, xl] = gori(); lik(v, g, c, s.lice(iz || (trep ? 'trep' : 'oci')), bx, bs, xl);
    crtajCestice(v, g, dt); return;
  }
  const u = t - a.t0;
  if (a.tip === 'pali') {
    // spava, iskra doleti, stisne se i odskoči budna i nasmijana
    const ISK = .45, STIS = 1.05, BUDI = 1.17;
    if (u < BUDI) {
      let sx = spx, sy = spy;
      if (u > STIS) { const k = ease((u - STIS) / (BUDI - STIS)); sx = spx + (1.28 - spx) * k; sy = spy + (.55 - spy) * k; }
      const [c, xl] = spava(); lik(v, g, c, s.lice(u < ISK + .3 ? 'spi' : 'cudi'), sx, sy, xl);   // otvori oči kad vidi iskru
      if (u >= ISK && u < STIS) { const k = ease((u - ISK) / (STIS - ISK)), x = 2 + (cx - 2) * k, y = 4 + (sred - 4) * k - Math.sin(k * Math.PI) * S * .35, G = Math.max(2, Math.min(5, Math.round(S / 14)));
        sjaj(g, x, y, S * .35, .9); g.fillStyle = '#f2b134'; g.fillRect(Math.round(x / G) * G - G, Math.round(y / G) * G - G, 2 * G, 2 * G); g.fillStyle = '#fff1b8'; g.fillRect(Math.round(x / G) * G - G / 2, Math.round(y / G) * G - G / 2, G, G); }
      crtajCestice(v, g, dt);
      return;
    }
    if (!a.prasak) { a.prasak = 1; v.cest = v.cest.filter(p => p.tip !== 'z'); iskre(v, cx, sred, 22); }
    const k = Math.min(1, (u - BUDI) / .75);
    if (k < 1) prsten(v, g, cx, sred, Math.min(1, k * 1.4));
    sjaj(g, cx, sred, S * .9, sjajA(S, t, k, .65));
    const sx = kljuc([[0, 1.28], [.4, 1.16], [.66, .94], [.84, 1.03], [1, 1]], k) * bx, sy = kljuc([[0, .55], [.4, 1.24], [.66, .92], [.84, 1.02], [1, 1]], k) * bs;
    const [c, xl] = gori(1 - k / .2); lik(v, g, c, s.lice(k < .8 ? 'sreca' : trep ? 'trep' : 'oci'), sx, sy, xl);   // siva se pretopi u vatru
    crtajCestice(v, g, dt);
    if (k >= 1 && !v.cest.some(p => !p.tip)) v.anim = null;
    return;
  }
  if (a.tip === 'skok') {
    // dodir: čučne, skoči i nasmije se (ili se začudi)
    if (!a.prasak) { a.prasak = 1; iskre(v, cx, sred - S * .15, S >= 40 ? 10 : 5, { kut: -Math.PI / 2, raspon: 1.1, vmin: .7, vmax: 1.5 }); }
    const k = Math.min(1, u / .62);
    if (S >= 40) sjaj(g, cx, sred, S * .9, mirniSjaj(S, t) + .25 * Math.sin(Math.PI * k));
    const sx = kljuc([[0, 1], [.14, 1.18], [.42, .9], [.7, 1.05], [.86, .98], [1, 1]], k) * bx, sy = kljuc([[0, 1], [.14, .76], [.42, 1.16], [.7, .95], [.86, 1.02], [1, 1]], k) * bs;
    const dy = -S * .28 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (k - .12) / .5))));
    const [c, xl] = gori(); lik(v, g, c, s.lice(k < .85 ? a.lice : 'oci'), sx, sy, xl, 1, dy);
    crtajCestice(v, g, dt);
    if (k >= 1 && !v.cest.some(p => !p.tip)) v.anim = null;
    return;
  }
  if (a.tip === 'ples') {
    // ples veselja: njiše se lijevo-desno i poskakuje u ritmu, nasmijana
    const T = 1.7, k = Math.min(1, u / T), ritam = Math.sin(TAU * 2.5 * k), jen = Math.pow(1 - k, .6);
    if (S >= 40) sjaj(g, cx, sred, S * .9, mirniSjaj(S, t) + .18 * jen);
    if (!a.zad || Math.sign(ritam) !== a.zad) { a.zad = Math.sign(ritam) || 1; iskre(v, cx + a.zad * S * .3, v.dno - S * .2, S >= 40 ? 4 : 2, { kut: -Math.PI / 2, raspon: .7, vmin: .5, vmax: 1 }); }
    const rot = .16 * ritam * jen, dy = -S * .09 * Math.abs(ritam) * jen, sq = 1 - .06 * (1 - Math.abs(ritam)) * jen;
    const [c, xl] = gori(); lik(v, g, c, s.lice(k < .92 ? 'sreca' : 'oci'), bx * (2 - sq), bs * sq, xl, 1, dy, rot);
    crtajCestice(v, g, dt);
    if (k >= 1 && !v.cest.some(p => !p.tip)) v.anim = null;
    return;
  }
  // budi: odskok, osmijeh i nekoliko iskri
  if (!a.prasak) { a.prasak = 1; v.cest = v.cest.filter(p => p.tip !== 'z'); iskre(v, cx, sred, S >= 40 ? 14 : 8, { vmin: .8, vmax: 1.8 }); }
  const k = Math.min(1, u / .7);
  if (S >= 40) sjaj(g, cx, sred, S * .9, sjajA(S, t, k, .55));
  const sx = kljuc([[0, .7], [.42, 1.14], [.7, .96], [.86, 1.02], [1, 1]], k) * bx, sy = kljuc([[0, .6], [.42, 1.2], [.7, .94], [.86, 1.02], [1, 1]], k) * bs;
  const [c, xl] = gori(1 - k / .25); lik(v, g, c, s.lice(k < .75 ? 'sreca' : 'oci'), sx, sy, xl);
  crtajCestice(v, g, dt);
  if (k >= 1 && !v.cest.some(p => !p.tip)) v.anim = null;
}
let tece = false, zad = 0;
function korak(ms) {
  const t = ms / 1000, dt = Math.min(.05, zad ? t - zad : 0); zad = t;
  let ima = false;
  for (const v of SVE) {
    if (!v.el.isConnected) { SVE.delete(v); if (io) io.unobserve(v.el); if (ro) ro.unobserve(v.el); continue; }
    if (!v.S || !(v.vid || v.anim)) continue;   // skrivena (npr. u zatvorenom izborniku) čeka; ResizeObserver i IntersectionObserver je bude
    ima = true; nacrtaj(v, t, dt);
  }
  // petlja stane kad se nijedna vatrica ne vidi, a kreće ponovno kad se koja pojavi, upali ili promijeni veličinu
  if (ima) requestAnimationFrame(korak); else { tece = false; zad = 0; }
}
function pokreni() { if (tece) return; tece = true; requestAnimationFrame(korak); }

/* ===== POČETAK: postojeće vatrice odmah, nove kad se pojave ===== */
function start() {
  pregledaj(document.body);
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'attributes') { if (m.target.__vz) promjenaKlase(m.target); continue; }
      m.addedNodes.forEach(pregledaj);
      if (m.removedNodes.length && SVE.size) pokreni();
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
}
if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
/* Slavlje na kraju dana pali veliku vatricu cijelom animacijom i koristi isti hibridni crtač za vatreni prsten. */
function pali(el) {
  if (!el) return;
  nadogradi(el); const v = el.__vz; if (!v) return;
  v.budna = true; v.zad = ''; v.cest = [];
  v.anim = mirno() ? null : { tip: 'pali', t0: performance.now() / 1000 };
  el.classList.remove('ugasla'); pokreni();
}
const plamenPix = (f, n, pal, W, H, o) => { const fn = plamenFn(f, n, W, H, Object.assign({ r: .35, jez: 1, iskra: false }, o)); return crtaj(W, H, (x, y, ix, iy) => { const l = fn(x, y, ix, iy); return l < 0 ? null : pal[l]; }); };
/* zabava za slavlje: skok na dodir, ples veselja, izraz lica na zadano vrijeme (budna vatrica) */
function zabava(el, tip, o = {}) {
  if (!el || mirno()) return; nadogradi(el); const v = el.__vz;
  if (!v || !v.budna || (v.anim && v.anim.tip === 'pali')) return;
  v.anim = Object.assign({ tip, t0: performance.now() / 1000 }, o); pokreni();
}
const skok = (el, lice) => zabava(el, 'skok', { lice: lice || (Math.random() < .25 ? 'cudi' : 'sreca') });
const ples = el => zabava(el, 'ples');
function izraz(el, tip, s) { if (!el) return; nadogradi(el); const v = el.__vz; if (v) v.izraz = { tip, do: performance.now() / 1000 + s }; }
window.Vatrica = { pregledaj, pali, skok, ples, izraz, hibrid, plamenPix, VATRA };
})();
