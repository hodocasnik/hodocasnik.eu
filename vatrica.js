/* Hodočasnik: vesela vatrica. Svaka vatrica u igri (element s klasom plamen) je hibridna pikselna vatrica sa smješkom.
   Kad gori, treperi i trepće. Ugašena (klasa ugasla) spava zatvorenih očiju i diše. Kad se upali (klasa ugasla nestane),
   probudi se i odskoči. Velika vatrica na kraju dnevnog puta upali se cijelom animacijom: iskra doleti, vatrica se stisne
   i odskoči budna, a oko nje frcnu iskre.
   Crtež je pikselna karta koja ide kroz Scale2x i doradu (obris, odsjaj, sjena), kao vozila u scena.js. Velike vatrice
   (od 32 px) imaju detaljnu kartu 30×36, male jednostavniju 16×19 s krupnijim licem, da se smješak vidi i u popisu.
   Stari SVG s klasom plamen (profil.js, prvi.js, index.html) zamjenjuje se sam (MutationObserver), pa ta mjesta ne
   trebaju znati za crtanje: <span class="plamen vz …"> drži mjesto iste veličine, a platno unutra je veće pa iskre i
   odskok smiju izaći izvan okvira. */
(() => {
'use strict';
const TAU = Math.PI * 2;
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const mirno = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const dpr = () => Math.max(1, Math.min(3, window.devicePixelRatio || 1));
const ease = u => u * u * (3 - 2 * u);
const kljuc = (k, u) => { if (u <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (u <= k[i][0]) { const [u0, a] = k[i - 1], [u1, b] = k[i]; return a + (b - a) * ease((u - u0) / (u1 - u0)); } return k[k.length - 1][1]; };
const rnd = (a, b) => a + Math.random() * (b - a);

/* ===== HIBRID (kao vozila u scena.js) ===== */
function platno(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function scale2x(src) {
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, c = platno(w * 2, h * 2);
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
/* pikselna karta -> hibridni crtež s Dd piksela uređaja po pikselu karte */
function hibrid(pix, Dd, ob, svjetlo) {
  const up = scale2x(scale2x(pix)), A = platno(pix.width * Dd, pix.height * Dd), g = A.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(up, 0, 0, A.width, A.height);
  return dorada(A, Dd, ob, svjetlo);
}
function crtaj(w, h, fn) {
  const c = platno(w + 4, h + 4), g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const b = fn(x + .5, y + .5, x, y); if (b) { g.fillStyle = b; g.fillRect(x + 2, y + 2, 1, 1); } }
  return c;
}

/* ===== PLAMEN: pikselni oblik s jezicima, slojevi 0 (rub) do 3 (jezgra); 8 sličica treperenja ===== */
function plamenFn(f, n, W, H, o) {
  const T = TAU * f / n, x0 = W / 2, Rb = W * o.r, R = Rb + .3 * Math.sin(2 * T), yc = H - R - .2;
  const yt = 2 + 1.2 * Math.sin(T + 1.3), sw = Rb * .23 * Math.sin(T), jz = o.jez;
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
    let l = -1; for (let i = 0; i < 4; i++) if (S[i].some(fn => fn(x, y))) l = i;
    if (l < 0 && isk && (ix === isk[0] || ix === isk[0] - 1) && (iy === isk[1] || iy === isk[1] + 1)) l = 1;
    return l;
  };
}
const VATRA = ['#c0392f', '#e8731f', '#f2b134', '#fff1b8'];
const PEPEO = ['#4f5675', '#6b7290', '#8d93ad', '#b3b8cc'];   // ugašena: svijetlo siva, da se vidi i na tamnoj traci
const TAMNO = '#2a1418', JEZIK = '#e0503a', RUMEN = '#ff8a7a';
/* Dvije karte: lice je zadano točkama lijeve polovice (zrcali se oko sredine). */
const KARTE = {
  velika: { W: 30, H: 36, o: { r: .38, jez: .7 },
    oci: [[10, 21], [11, 21], [10, 22], [11, 22], [10, 23], [11, 23]], sjaj: [10, 21], trep: [[9, 23], [10, 23], [11, 23], [12, 23]], spi: [[9, 22], [10, 23], [11, 23], [12, 22]],
    usta: [[12, 26], [13, 27], [14, 27]], jezik: [[14, 28]], rumen: [[7, 25], [8, 25]], spiUsta: [[14, 27]] },
  mala: { W: 16, H: 19, o: { r: .41, jez: .5 },
    oci: [[5, 10], [5, 11]], sjaj: null, trep: [[4, 11], [5, 11]], spi: [[4, 11], [5, 12], [6, 11]],
    usta: [[6, 14], [7, 15]], jezik: [], rumen: [[3, 13]], spiUsta: [[7, 14]] },
};
function karta(K, f, n, budna, oci) {
  const fn = plamenFn(f, n, K.W, K.H, Object.assign({ iskra: budna && K.W > 20 }, K.o)), pal = budna ? VATRA : PEPEO;
  const c = crtaj(K.W, K.H, (x, y, ix, iy) => { const l = fn(x, y, ix, iy); return l < 0 ? null : pal[l]; }), g = c.getContext('2d');
  const p = (pts, b) => pts.forEach(([x, y]) => { g.fillStyle = b; g.fillRect(x + 2, y + 2, 1, 1); g.fillRect(K.W - 1 - x + 2, y + 2, 1, 1); });
  if (!budna) { p(K.spi, TAMNO); p(K.spiUsta, TAMNO); return c; }
  if (oci === 'trep') p(K.trep, TAMNO);
  else { p(K.oci, TAMNO); if (K.sjaj) p([K.sjaj], '#ffffff'); }
  p(K.usta, TAMNO); p(K.jezik, JEZIK); p(K.rumen, RUMEN);
  return c;
}
/* Sličice za jednu veličinu: budne otvorenih očiju (velika 16, mala 8), 8 trepnutih, 1 spava.
   Između dviju susjednih sličica crta se pretapanje, pa vatrica teče bez skokova. Sličice se rade kad zatrebaju. */
const SLIKE = new Map();
function slike(vrsta, Dd) {
  const kl = vrsta + ':' + Dd.toFixed(2);
  if (SLIKE.has(kl)) return SLIKE.get(kl);
  const K = KARTE[vrsta], ob = '#5e1a14', N = vrsta === 'velika' ? 16 : 8, g = [], tr = [];
  let spi = null;
  const s = {
    K, Dd, N, buf: null,
    gori: f => g[f] || (g[f] = hibrid(karta(K, f, N, true, 'oci'), Dd, ob, .22)),
    trep: f => tr[f] || (tr[f] = hibrid(karta(K, f, 8, true, 'trep'), Dd, ob, .22)),
    spi: () => spi || (spi = hibrid(karta(K, 0, 8, false), Dd, '#2a2f45', .2)),
    // jedna sličica po koraku (za pripremu u stanci); true kad su sve gotove
    korak() { if (!spi) { s.spi(); return false; } for (let f = 0; f < N; f++) if (!g[f]) { s.gori(f); return false; } for (let f = 0; f < 8; f++) if (!tr[f]) { s.trep(f); return false; } return true; },
  };
  SLIKE.set(kl, s); return s;
}
/* pretapanje dviju sličica iste veličine (zbrajanje u premultipliciranom prostoru: unutrašnjost ostaje puna) */
function pretopi(s, a, b, fr) {
  if (a === b || fr < .02) return a; if (fr > .98) return b;
  let c = s.buf; if (!c || c.width !== a.width || c.height !== a.height) c = s.buf = platno(a.width, a.height);
  const g = c.getContext('2d');
  g.globalCompositeOperation = 'copy'; g.globalAlpha = 1 - fr; g.drawImage(a, 0, 0);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = fr; g.drawImage(b, 0, 0);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return c;
}
/* sličice se pripremaju u stanci preglednika, malo po malo, da prvo paljenje ne zapne */
const RED = [];
function pripremi(s) { if (s.uRedu) return; s.uRedu = true; RED.push(s); if (RED.length === 1) rad(); }
function rad() {
  const ric = window.requestIdleCallback || (fn => setTimeout(() => { const t0 = performance.now(); fn({ timeRemaining: () => Math.max(0, 8 - (performance.now() - t0)) }); }, 30));
  ric(dl => {
    while (RED.length) { if (RED[0].korak()) RED.shift(); if (dl.timeRemaining() < 4) break; }
    if (RED.length) rad();
  }, { timeout: 400 });
}
const PERIOD = 1.05;   // jedan krug treperenja (s)
function budnaSlika(v, t, trep) {
  const s = v.s, N = s.N, p = mirno() ? 0 : (((t + v.faza) / PERIOD) % 1) * N, i = Math.floor(p), fr = p - i;
  if (trep) { const q = p * 8 / N, j = Math.floor(q); return pretopi(s, s.trep(j % 8), s.trep((j + 1) % 8), q - j); }
  return pretopi(s, s.gori(i % N), s.gori((i + 1) % N), fr);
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
  const v = { el, cv, g: cv.getContext('2d'), S: 0, vid: true, faza: Math.random() * 8, budna: !el.classList.contains('ugasla'), anim: null, cest: [], zad: '' };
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

/* ===== CRTANJE ===== */
function iskre(v, x, y, n, o = {}) {
  for (let i = 0; i < n; i++) { const a = o.kut != null ? o.kut + rnd(-o.raspon, o.raspon) : rnd(0, TAU), b = rnd(o.vmin || .9, o.vmax || 2.6) * v.S;
    v.cest.push({ x, y, vx: Math.cos(a) * b, vy: Math.sin(a) * b, t: 0, z: rnd(.4, .9), boja: ['#fff1b8', '#f2b134', '#e8731f', '#c0392f'][i % 4] }); }
}
function crtajCestice(v, g, dt) {
  const G = Math.max(2, Math.min(5, Math.round(v.S / 14)));
  v.cest = v.cest.filter(p => (p.t += dt) < p.z);
  for (const p of v.cest) {
    const k = p.t / p.z, ot = Math.exp(-1.8 * dt); p.vx *= ot; p.vy = p.vy * ot + v.S * 7 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.prsten) continue;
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
function sprite(v, g, s, sx, sy, a = 1) {
  if (a <= 0) return;
  const d = dpr(), w = s.width / d, h = s.height / d, D = v.s.Dd / d, cx = v.cv.width / d / 2, by = v.dno + 2 * D;   // 2 piksela ruba karte ispod dna
  g.save(); g.globalAlpha = a; g.translate(cx, by); g.scale(sx, sy); g.drawImage(s, -w / 2, -h, w, h); g.restore();
}
/* sjaj nakon paljenja/buđenja: naraste pa se mekano spusti na mirni sjaj, bez skoka na kraju animacije */
function sjajA(S, t, k, vrh) {
  const mir = S >= 40 ? .45 + .08 * Math.sin(t * 3) : 0;
  return k < .35 ? vrh * k / .35 : vrh + (mir - vrh) * ease(Math.min(1, (k - .35) / .65));
}
function nacrtaj(v, t, dt) {
  if (!v.s) return;
  const d = dpr(), g = v.g, a = v.anim, S = v.S, cx = v.cv.width / d / 2, sred = v.dno - S * .45, mir = mirno();
  const trep = !mir && ((t + v.faza) % 3.3) < .14;
  // uz smanjeno kretanje vatrica stoji, pa se crta samo kad se promijeni
  if (mir && !a && !v.cest.length) { const kl = v.budna ? 'g' : 's'; if (kl === v.zad) return; v.zad = kl; } else v.zad = '';
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, v.cv.width, v.cv.height);
  // disanje: mekano izduživanje i sužavanje oko dna (budna), dublji dah dok spava
  const di = mir ? 0 : Math.sin(TAU * (t + v.faza) / 1.7), bx = 1 - .012 * di, bs = 1 + .022 * di;
  const sp = mir ? 0 : Math.sin(t * 2.4 + v.faza), spx = 1 + .02 * sp, spy = 1 - .03 * sp;
  if (!v.budna && !a) { sprite(v, g, v.s.spi(), spx, spy); return; }
  if (!a) {
    if (S >= 40) sjaj(g, cx, sred, S * .9, .45 + .08 * Math.sin(t * 3));
    sprite(v, g, budnaSlika(v, t, trep), bx, bs);
    crtajCestice(v, g, dt); return;
  }
  const u = t - a.t0;
  if (a.tip === 'pali') {
    // spava, iskra doleti, stisne se i odskoči budna
    const ISK = .45, STIS = 1.05, BUDI = 1.17;
    if (u < BUDI) {
      let sx = spx, sy = spy;
      if (u > STIS) { const k = ease((u - STIS) / (BUDI - STIS)); sx = spx + (1.28 - spx) * k; sy = spy + (.55 - spy) * k; }
      sprite(v, g, v.s.spi(), sx, sy);
      if (u >= ISK && u < STIS) { const k = ease((u - ISK) / (STIS - ISK)), x = 2 + (cx - 2) * k, y = 4 + (sred - 4) * k - Math.sin(k * Math.PI) * S * .35, G = Math.max(2, Math.min(5, Math.round(S / 14)));
        sjaj(g, x, y, S * .35, .9); g.fillStyle = '#f2b134'; g.fillRect(Math.round(x / G) * G - G, Math.round(y / G) * G - G, 2 * G, 2 * G); g.fillStyle = '#fff1b8'; g.fillRect(Math.round(x / G) * G - G / 2, Math.round(y / G) * G - G / 2, G, G); }
      return;
    }
    if (!a.prasak) { a.prasak = 1; iskre(v, cx, sred, 22); }
    const k = Math.min(1, (u - BUDI) / .75);
    if (k < 1) prsten(v, g, cx, sred, Math.min(1, k * 1.4));
    sjaj(g, cx, sred, S * .9, sjajA(S, t, k, .65));
    const sx = kljuc([[0, 1.28], [.4, 1.16], [.66, .94], [.84, 1.03], [1, 1]], k) * bx, sy = kljuc([[0, .55], [.4, 1.24], [.66, .92], [.84, 1.02], [1, 1]], k) * bs;
    sprite(v, g, budnaSlika(v, t, false), sx, sy); sprite(v, g, v.s.spi(), sx, sy, 1 - k / .2);   // siva se pretopi u vatru
    crtajCestice(v, g, dt);
    if (k >= 1 && !v.cest.length) v.anim = null;
    return;
  }
  // budi: odskok i nekoliko iskri
  if (!a.prasak) { a.prasak = 1; iskre(v, cx, sred, S >= 40 ? 14 : 8, { vmin: .8, vmax: 1.8 }); }
  const k = Math.min(1, u / .7);
  if (S >= 40) sjaj(g, cx, sred, S * .9, sjajA(S, t, k, .55));
  const sx = kljuc([[0, .7], [.42, 1.14], [.7, .96], [.86, 1.02], [1, 1]], k) * bx, sy = kljuc([[0, .6], [.42, 1.2], [.7, .94], [.86, 1.02], [1, 1]], k) * bs;
  sprite(v, g, budnaSlika(v, t, false), sx, sy); sprite(v, g, v.s.spi(), sx, sy, 1 - k / .25);
  crtajCestice(v, g, dt);
  if (k >= 1 && !v.cest.length) v.anim = null;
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
window.Vatrica = { pregledaj, pali, hibrid, plamenPix, VATRA };
})();
