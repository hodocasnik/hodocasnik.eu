/* Hodočasnik: pikselna scena (put Rim–Jeruzalem, likovi, vozila). Krajolik i vozila su crtani kodom ili pikselnim kartama u kodu,
   a hodočasnik, Isus i Gospa su chibi likovi iz likovi/ (slagac.js). Igra je upravlja preko window.Scena. */
{

/* ===== OSNOVE ===== */
const H = 180, K = 20, GOAL = 1200, HOR = 122, CY = 116, GY = 132, RT = 134, RB = 148, FEET = 145, VG = 147, FG = 149;
/* Razvučeni svijet: gdje su naslikani veliki gradovi, put je na ekranu širi od pravih km (da se grad vidi cijeli), pa
   hodočasnik tuda nakon točnog odgovora prođe brže. WK: parovi [km, km svijeta], između njih ravno, prije prvog i iza
   zadnjeg 1 : 1. Sve što stoji na km (postaje, znakovi, stabla, krajevi, naslikane trake) crta se na xKm(km). */
// Asiz → La Verna → Loreto → Brezje: postaje stoje cijele jedna do druge u traci (La Verna na km svijeta 101,9,
// Loreto na 130,7, Brezje na 193,2, Rijeka na 259,1, Zadar na 330)
const WK = [[0, 0], [52, 52], [79, (2385 - 551) / 18], [88, (2903 - 551) / 18], [112, (4029 - 551) / 18], [130, (5215 - 551) / 18], [147, (6491 - 551) / 18], [194, (7617 - 551) / 18], [260, (8733 - 551) / 18], [285, (9869 - 551) / 18], [339, (10935 - 551) / 18], [385, (12111 - 551) / 18], [460, (13207 - 551) / 18], [510, (14357 - 551) / 18], [562, (15493 - 551) / 18], [620, (16629 - 551) / 18], [664, (17741 - 551) / 18],
  // druga traka (Carigrad → Mira, stupac 888 = Carigrad na km svijeta 955) i treća (Jafa → Jeruzalem)
  [700, 955 + (2104 - 888) / 18], [745, 955 + (3184 - 888) / 18], [792, 955 + (4320 - 888) / 18], [838, 955 + (5432 - 888) / 18], [880, 955 + (6592 - 888) / 18], [922, 955 + (7728 - 888) / 18], [959, 955 + (8820 - 888) / 18],
  // Jafa (stupac 420 treće trake) → judejska brda → Betlehem → Križni put (Lavlja vrata, tržnica, Golgota) → Jeruzalem (stupac 4521)
  [1052, 955 + (9976 - 888) / 18], [1178, 955 + (11212 - 888) / 18], [1186, 955 + (11212 - 888) / 18 + (1480 - 420) / 18], [1191, 955 + (11212 - 888) / 18 + (2616 - 420) / 18], [1193.5, 955 + (11212 - 888) / 18 + (3184 - 420) / 18],
  [1196, 955 + (11212 - 888) / 18 + (3752 - 420) / 18], [1200, 955 + (11212 - 888) / 18 + (4521 - 420) / 18]];
function wkm(km) {
  if (km <= WK[0][0]) return WK[0][1] + km - WK[0][0];
  for (let i = 1; i < WK.length; i++) if (km <= WK[i][0]) { const [a, b] = WK[i - 1], [c, d] = WK[i]; return b + (km - a) * (d - b) / (c - a); }
  const [a, b] = WK[WK.length - 1]; return b + km - a;
}
function kmw(w) {
  if (w <= WK[0][1]) return WK[0][0] + w - WK[0][1];
  for (let i = 1; i < WK.length; i++) if (w <= WK[i][1]) { const [a, b] = WK[i - 1], [c, d] = WK[i]; return a + (w - b) * (c - a) / (d - b); }
  const [a, b] = WK[WK.length - 1]; return a + w - b;
}
const xKm = km => wkm(km) * K, kmX = x => kmw(x / K);
const OUT = '#231a26';
const $ = s => document.querySelector(s);
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const hsh = (x, y = 0) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const shade = (c, t) => mix(c, t < 0 ? '#14102a' : '#fff6e0', Math.abs(t));
// autor je odlučio: igra je bez snijega (28. 11.); kod za zimu ostaje isključen
const WINTER = false;

/* Pikselni font za natpise */
const GL = { A: '.#.|#.#|###|#.#|#.#', B: '##.|#.#|##.|#.#|##.', C: '.##|#..|#..|#..|.##', D: '##.|#.#|#.#|#.#|##.', E: '###|#..|##.|#..|###', F: '###|#..|##.|#..|#..', G: '.##|#..|#.#|#.#|.##', H: '#.#|#.#|###|#.#|#.#', I: '###|.#.|.#.|.#.|###', J: '..#|..#|..#|#.#|.#.', K: '#.#|#.#|##.|#.#|#.#', L: '#..|#..|#..|#..|###', M: '#...#|##.##|#.#.#|#...#|#...#', N: '#..#|##.#|#.##|#..#|#..#', O: '.#.|#.#|#.#|#.#|.#.', P: '##.|#.#|##.|#..|#..', R: '##.|#.#|##.|#.#|#.#', S: '.##|#..|.#.|..#|##.', T: '###|.#.|.#.|.#.|.#.', U: '#.#|#.#|#.#|#.#|###', V: '#.#|#.#|#.#|#.#|.#.', Z: '###|..#|.#.|#..|###', '0': '###|#.#|#.#|#.#|###', '1': '.#.|##.|.#.|.#.|###', '4': '#.#|#.#|###|..#|..#', '6': '.##|#..|###|#.#|###', '7': '###|..#|.#.|.#.|.#.', '8': '###|#.#|###|#.#|###', '9': '###|#.#|###|..#|##.', '2': '##.|..#|.#.|#..|###', '3': '##.|..#|.#.|..#|##.', '5': '###|#..|##.|..#|##.', '.': '.|.|.|.|#', ' ': '..|..|..|..|..', '?': '##.|..#|.#.|...|.#.', '!': '#|#|#|.|#', 'z': '###|..#|.#.|#..|###' };
const textW = s => [...s].reduce((w, ch) => w + (GL[ch.normalize('NFD')[0]] || GL[' ']).split('|')[0].length + 1, 0) - 1;

/* Graditelj sprajtova.
   Nakon crtanja: sjenčanje (svjetlo odozgo i zdesna), tekstura (cigla ili lišće), snijeg na gornjim plohama, obrub u tamnijoj boji onoga što obrubljuje. */
function mk(w, h, fn, o = {}) {
  const [pl, pt, pr, pb] = o.pad || [0, 0, 0, 0], cr = o.crop;   // crop: samo dio crteža (x, y, w, h), npr. znamenitost za kartu
  const c = document.createElement('canvas'); c.width = cr ? cr[2] + 4 : w + 4 + pl + pr; c.height = cr ? cr[3] + 4 : h + 4 + pt + pb;
  const g = c.getContext('2d'), X0 = cr ? 2 - cr[0] : 2 + pl, Y0 = cr ? 2 - cr[1] : 2 + pt, lights = [], smokes = [];
  const P = {
    R(x, y, w, h, col) { if (w <= 0 || h <= 0) return; g.fillStyle = col; g.fillRect(Math.round(x) + X0, Math.round(y) + Y0, Math.round(w), Math.round(h)); },
    X(x, y, col) { P.R(x, y, 1, 1, col); },
    E(cx, cy, rx, ry, col, top) { for (let dy = -ry; dy <= (top ? 0 : ry); dy++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + .5) * (ry + .5))))); P.R(cx - hw, cy + dy, hw * 2 + 1, 1, col); } },
    Oarc(cx, cy, rx, ry, col, a0, a1) { for (let dy = -ry - 1; dy <= ry + 1; dy++) for (let dx = -rx - 1; dx <= rx + 1; dx++) { const d = Math.sqrt((dx / (rx + .5)) ** 2 + (dy / (ry + .5)) ** 2), d2 = Math.sqrt((dx / (rx - .5)) ** 2 + (dy / (ry - .5)) ** 2), a = Math.atan2(dy, dx); if (d <= 1 && d2 > 1 && a >= a0 && a <= a1) P.X(cx + dx, cy + dy, col); } },
    O(cx, cy, rx, ry, col, top) { ry = ry ?? rx; for (let dy = -ry - 1; dy <= (top ? 0 : ry + 1); dy++) for (let dx = -rx - 1; dx <= rx + 1; dx++) { const d = Math.sqrt((dx / (rx + .5)) ** 2 + (dy / (ry + .5)) ** 2), d2 = Math.sqrt((dx / (rx - .5)) ** 2 + (dy / (ry - .5)) ** 2); if (d <= 1 && d2 > 1) P.X(cx + dx, cy + dy, col); } },
    L(x0, y0, x1, y1, col, t = 1) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, k = Math.floor((t - 1) / 2);
      for (;;) { P.R(x0 - k, y0 - k, t, t, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } },
    T(pts, col) { const ys = pts.map(p => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
      for (let y = y0; y < y1; y++) { const yc = y + .5, xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + (yc - ay) / (by - ay) * (bx - ax)); }
        xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); P.R(a, y, b - a, 1, col); } } },
    lit(x, y, w, h, col = '#3a2c24') { P.R(x, y, w, h, col); lights.push([x, y, w, h]); },
    smoke(x, y) { smokes.push([x, y]); },
    txt(x, y, s, col) { for (const ch of s) { const base = ch.normalize('NFD')[0], gl = (GL[base] || GL[' ']).split('|'), w = gl[0].length; gl.forEach((r, yy) => [...r].forEach((v, xx) => v === '#' && P.X(x + xx, y + yy, col))); if (ch === 'Č' || ch === 'Š' || ch === 'Ž') { P.X(x, y - 2, col); P.X(x + 2, y - 2, col); P.X(x + 1, y - 1, col); } if (ch === 'Ć') P.X(x + 2, y - 2, col); x += w + 1; } }
  };
  fn(P);
  const W = c.width, Hh = c.height, d = g.getImageData(0, 0, W, Hh), a = d.data, N = W * Hh;
  const al = new Uint8Array(N); for (let i = 0; i < N; i++) al[i] = a[i * 4 + 3] > 0 ? 1 : 0;
  const get = i => [a[i * 4], a[i * 4 + 1], a[i * 4 + 2]], set = (i, rgb, A = 255) => { a[i * 4] = rgb[0]; a[i * 4 + 1] = rgb[1]; a[i * 4 + 2] = rgb[2]; a[i * 4 + 3] = A; };
  const scale = (rgb, f) => rgb.map(v => f > 0 ? v + (255 - v) * f : v * (1 + f));
  const same = (i, j) => a[i * 4] === a[j * 4] && a[i * 4 + 1] === a[j * 4 + 1] && a[i * 4 + 2] === a[j * 4 + 2];
  if (o.shade !== false || o.tex) {
    const src = new Uint8ClampedArray(a);
    for (let y = 1; y < Hh - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (!al[i] || src[i * 4 + 3] < 250) continue;
      let f = 0;
      if (o.shade !== false) { if (!al[i - W]) f += .2; else if (!al[i + W]) f -= .18; if (!al[i + 1]) f += .08; else if (!al[i - 1]) f -= .1; }
      if (o.tex === 'brick' && al[i - W] && al[i + W] && al[i - 1] && al[i + 1] && same(i, i - 1) && same(i, i + 1) && same(i, i - W) && same(i, i + W)) { const yy = y - Y0, xx = x - X0; if (yy % 4 === 0 || (xx + ((yy / 4) | 0) * 3) % 7 === 0) f -= .07; else if (hsh(xx, yy) < .08) f += .06; }
      if (o.tex === 'cloth' && al[i - W] && al[i + W] && al[i - 1] && al[i + 1] && same(i, i - 1) && same(i, i + 1) && same(i, i - W) && same(i, i + W)) { const r = hsh(x * 5 + 3, y * 11 + 7); if (r < .13) f += .08; else if (r > .87) f -= .09; }
      if (o.tex === 'leaf') { const r = hsh(x * 3 + 1, y * 7 + 2); if (r < .16) f += .16; else if (r > .86) f -= .14; if (al[i - W] && !al[i - 2 * W]) f += .06; }
      if (f) set(i, scale([src[i * 4], src[i * 4 + 1], src[i * 4 + 2]], f), src[i * 4 + 3]);
    }
  }
  if (o.snow) {
    const tops = []; for (let y = 1; y < Hh; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (al[i] && !al[i - W]) tops.push(i); }
    for (const i of tops) { const r = hsh(i, 9); set(i, r < .5 ? [223, 233, 246] : [235, 242, 252]); if (r < .85) { set(i - W, [248, 251, 255]); al[i - W] = 1; } }
  }
  if (o.ol !== false) {
    const fixed = o.ol && o.ol !== true ? hx(o.ol) : null, base = hx(OUT), add = [];
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (al[i]) continue; const n = [x > 0 && i - 1, x < W - 1 && i + 1, y > 0 && i - W, y < Hh - 1 && i + W].find(j => j !== false && al[j]); if (n !== undefined) add.push([i, n]); }
    for (const [i, n] of add) set(i, fixed || (o.sel ? get(n).map((v, k) => v * .38 + base[k] * .62) : base));
  }
  g.putImageData(d, 0, 0);
  return { c, ox: X0, oy: Y0, w, h, lights, smokes };
}
const CACHE = {};
const spr = (key, fn) => CACHE[key] || (CACHE[key] = fn());

/* ===== LIKOVI ===== */
const SK = '#f2c09a', SKs = '#d6946c', HAIR = '#4a2c1c', CAP = '#e0533a', CAPd = '#a83a2a', TEAL = '#24a0a0', TEALd = '#17706f', YEL = '#f2b134', YELd = '#c48618', JEAN = '#34406a', JEANd = '#232c4c', SHOE = '#f4f4f2';
const ROBE = '#f4efe4', ROBEs = '#cfc6b4', RED = '#c0392f', REDd = '#8f2620', GOLD = '#f6c945', BRN = '#7a4a22';
const HIP_P = [7, 21], HIP_J = [8, 21];
/* svjetlija (f > 0) ili tamnija (f < 0) inačica boje, za teksturu odjeće */
const ton = (c, f) => '#' + hx(c).map(v => Math.round(v + ((f > 0 ? 255 : 0) - v) * Math.abs(f)).toString(16).padStart(2, '0')).join('');
const HAIRd = '#33200f', HAIRl = '#6b4430', ROBEf = '#e2dacb', CORD = '#c9a24a';
/* Odjeća hodočasnika iz ormara (ormar.js). Mijenja se samo hodočasnik, Isus nikad.
   Kaciga na motoru prekrije kapu, a štap i svjetiljka idu u ruksak kad hodočasnik sjedne. */
let ODJ = {};
const SAL = { zeleni: ['#3f9a5a', '#2c7344'], plavi: ['#3a78c8', '#2a5a9a'], crveni: ['#d2443a', '#9e2f28'], mornarski: ['#f4f4f2', '#2f4a78'], zlatni: ['#f2c84a', '#c9962a'] };
const ODJECA = { majica: [TEAL, TEALd], kabanica: ['#c8443a', '#932f28'], jakna: ['#6f7f3a', '#4f5c26'], plast: ['#8a6a44', '#6a4e30'], ribarska: ['#f4f1ea', '#d6d0c2'] };
const odjSig = o => [o.lik, o.kapa, o.sal, o.odjeca, o.oprema].join('.');
/* Hodočasnica (lik 'z'): kestenjasta kosa do ramena, rep ispod kape i šiške. Sve ostalo dijeli s hodočasnikom. */
const KOSA = ['#8a4526', '#5e2c17', '#b0633a'];
/* ===== CHIBI LIKOVI =====
   Hodočasnik, Isus i Gospa slažu se iz likovi/ (slagac.js, ormar.json, stil A 64×96) i crtaju se bočno.
   Krajolik ostaje u svojim krupnim pikselima, a lik se crta sitnije: jedan piksel lika je pola piksela scene,
   pa mu se vide lice i odjeća. Zato platno scene radi u pikselima ekrana (KD piksela po pikselu scene).
   Dok se likovi ne slože, ili ako se ne učitaju, crtaju se stari mali likovi (pilgrim, jesus, gospa ispod). */
const LIK_R = .84;   // piksel lika u pikselima scene: hodočasnik i Isus su oko 1,5 puta veći nego prije
// WS: širina staroga malog lika (24 px); veličine likova u vozilima (rs) zadane su u odnosu na nju
const LIK = { sl: null, list: {}, W: 64, H: 96, WS: 24, sidra: null, ceka: null, bez: false, r: .5, up: 0, dx: 0, gdx: 0, k: 1 };
/* KD0: mjerilo scene bez zuma vožnje. Dok je kamera udaljena (vožnja), lik i vozilo se smanje u istom omjeru kao krajolik,
   pa piksel lika tada smije biti i necijeli broj (inače bi zaokruživanje ostavilo likove i vozila iste veličine). */
let KD0 = 0;
const likP = Z => KD0 && Z === KD && KD0 !== KD ? Math.max(.5, Math.round(KD0 * LIK_R) * KD / KD0) : Math.max(1, Math.round(Z * LIK_R));
/* pomaci zbog većeg lika kad hoda: oblačići (up), razmak do Isusa (dx), sjene i svjetlo (k) */
function likMjere(Z) {
  const r = likP(Z) / Z;
  LIK.r = r;
  if (window.GhibliPut) {
    // Ghibli lik (likovi/put): oko 173 px visok i 60–110 px širok, crta se s pola piksela po pikselu lika
    const g = likP(Z) * GhibliPut.kP / Z;
    LIK.up = Math.max(0, Math.round(160 * g) - 27); LIK.dx = Math.max(0, Math.round(104 * g) - 16); LIK.gdx = Math.round(60 * g);
    LIK.k = Math.max(1, 4.2 * g);
    return;
  }
  LIK.up = Math.max(0, Math.round(80 * r) - 27); LIK.dx = Math.max(0, Math.round(34 * r) - 16); LIK.gdx = LIK.dx;
  LIK.k = Math.max(1, 2 * r);
}
const likOn = () => !!(LIK.list.p && LIK.list.p.c);
/* Na vozilima (magarac, bicikl, auto, motor, helikopter, avion) su isti veliki likovi kao na putu, glatko smanjeni
   na veličinu koju vozilo zadaje (rs, vidi HIB). Pri ukrcaju se lik smanji, a pri iskrcaju naraste natrag (skok ispod). */
const mahanje = () => Math.floor(performance.now() / 220) % 2;   // dvije sličice mahanja
// red 0: sprijeda (mahanje u stupcima 4 i 5); red 3: bočne poze iz slagača
const LIK_OKV = { s: [0, 3], su: [1, 3], sd: [2, 3], sf: [3, 3], sup: [4, 3], sfh: [5, 3], su2: [6, 3], sup2: [7, 3], fu: [4, 0], fu2: [5, 0] };
const LIK_SID = { p: [7, 26, 7, 21], j: [8, 28, 8, 21], g: [8, 28, 8, 21] };                 // stari likovi: noge x, y i kuk x, y
function likOkvir(who, k, col = 0, i) {
  if (LIK.bez) return null;
  // novi likovi iz PixelLaba (likovi/put/put.js): hodočasnik iz ormara, Isus i Gospa; dok nisu složeni, stari chibi
  if (window.GhibliPut) { const G = GhibliPut.okvir(who, k, i ?? (S ? S.ph : 0)); if (G) return G; }
  if (k === 'you') k = 's';
  const L = LIK.list[who], sh = L && L.c, sid = LIK.sidra;
  if (!sh || !sid) return null;
  const W = LIK.W, H = LIK.H;
  const [cx, row] = k === 'hod' ? [col, 1] : LIK_OKV[k], sd = sid[L.spol][k === 'sfh' ? 'sf' : k];
  const kuk = sd[2] === 'kuk', o = LIK_SID[who];
  return { hi: true, sh, sx: cx * W, sy: row * H, W, H, ax: sd[0], ay: sd[1], mx: kuk ? o[2] : o[0], my: kuk ? o[3] : o[1], w: 16 };
}
const hodOkvir = (pomak = 0) => (Math.floor((S ? S.ph : 0) * 2) + pomak) % 8;   // 8 sličica hoda prate fazu koraka
/* lik u pikselima ekrana: P piksela ekrana po pikselu lika; sidro (noge ili kuk starog lika) prolazi kroz trenutnu
   transformaciju platna. Veliki lik ima P = likP(KD), a mali na vozilu P = piksel vozila (kao stari likovi). */
function drawHi(g, s, x, y, P, flip) {
  if (s.kP) P *= s.kP;   // Ghibli lik: pola chibijeva mjerila (visok kao stari lik), smije biti razlomljeno
  const m = g.getTransform(), lx = Math.round(x) + s.mx + .5, ly = Math.round(y) + s.my + 1;
  const ax = m.a * lx + m.c * ly + m.e, ay = m.b * lx + m.d * ly + m.f, dy = Math.round(ay - (s.ay + 1) * P);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = s.kP ? P < 1 : P < 1 || (P < 2 && P % 1 !== 0); if (g.imageSmoothingEnabled) g.imageSmoothingQuality = 'high';
  if (flip) { g.translate(Math.round(ax + (s.ax + .5) * P), 0); g.scale(-1, 1); g.drawImage(s.sh, s.sx, s.sy, s.W, s.H, 0, dy, s.W * P, s.H * P); }
  else g.drawImage(s.sh, s.sx, s.sy, s.W, s.H, Math.round(ax - (s.ax + .5) * P), dy, s.W * P, s.H * P);
  g.restore();
}
/* sličice vozila s likovima (popis vožnji, rezultat, ormar): crtaju se ponovo kad se lik složi ili presvuče */
let THUMBS = [];
let LIK_KARTA = null;   // list Ghibli lika za kartu (API.likKarta)
let OSV = 0;
const osvjeziSlicice = () => { clearTimeout(OSV); OSV = setTimeout(() => { THUMBS = THUMBS.filter(x => x.c.isConnected || Date.now() - x.born < 4000); THUMBS.forEach(plocica); }, 50); };
/* Sličice vozila u ormaru (oauto) širinu dobiju iz CSS-a, pa su na računalu i na zaslonima sa 125 % ili 150 % bile puno
   veće od platna (172 piksela razvučena na 400 i više) i mutne. Kad se sličica prikaže, ResizeObserver javi koliko je
   piksela zaslona široka i pločica se nacrta točno u toj veličini (naslikana vozila iz punih slika), bez razvlačenja. */
const PLOC_RO = window.ResizeObserver ? new ResizeObserver(es => es.forEach(e => {
  const t = e.target._ploc; if (!t || !e.target.isConnected) { if (!e.target.isConnected) PLOC_RO.unobserve(e.target); return; }
  if (!t.c.classList.contains('oauto')) return;
  const dp = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0], w = Math.max(dp ? dp.inlineSize : 0, Math.round(e.contentRect.width * (window.devicePixelRatio || 1)));
  if (w < 2) return;
  const z = Math.min(12, w / t.w); if (t.ekr && Math.abs(z - t.ekr) < .01) return;
  t.ekr = z; plocica(t);
})) : null;
function plocica(t) {
  const dpr = window.devicePixelRatio || 1, c = t.c, Z = t.ekr || Math.max(1, Math.round(t.z * dpr));
  c.width = Math.round(t.w * Z); c.height = Math.round(t.h * Z);
  // sličicama iz ormara (oauto) širinu određuje CSS; inače bi ponovno crtanje vratilo punu širinu i sličica bi izašla iz kartice
  if (!c.classList.contains('oauto')) c.style.width = (t.w * Z / dpr) + 'px';
  const g = c.getContext('2d'); g.setTransform(Z, 0, 0, Z, 0, 0); g.imageSmoothingEnabled = false;
  t.paint(g);
}
function plocicaNova(w, h, z, riders, paint, zatvoreno = false) {   // zatvoreno: likovi su u kabini, glave ne izlaze iz sličice
  const t = { c: document.createElement('canvas'), w, h, z, riders, paint, zatvoreno, born: Date.now() };
  plocica(t);
  if (PLOC_RO) { t.c._ploc = t; try { PLOC_RO.observe(t.c, { box: 'device-pixel-content-box' }); } catch (e) { PLOC_RO.observe(t.c); } }
  THUMBS.push(t); if (THUMBS.length > 160) THUMBS = THUMBS.filter(x => x.c.isConnected).slice(-80);   // ponovo se crta kad se lik složi ili se učitaju slike vozila
  return t.c;
}
function likSlozi(who, lik) {
  if (!lik || !lik.odabir) return;
  if (!LIK.sl) { if (who === 'p') LIK.ceka = lik; return; }
  const L = LIK.list[who] = LIK.list[who] || {}, t = L.t = (L.t || 0) + 1;
  LIK.sl.slozi('A', lik).then(c => {
    if (L.t !== t) return;
    L.c = c; L.spol = lik.spol === 'f' ? 'f' : 'm';
    THUMBS = THUMBS.filter(x => x.c.isConnected || Date.now() - x.born < 4000); THUMBS.forEach(plocica);
  }).catch(() => {});
}
const LIKOVI = window.Slagac ? window.Slagac.ucitaj('likovi/', '5') : Promise.reject(new Error('nema slagac.js'));
if (window.GhibliPut) { GhibliPut.promjena(() => { THUMBS = THUMBS.filter(x => x.c.isConnected || Date.now() - x.born < 4000); THUMBS.forEach(plocica); }); GhibliPut.ucitajGotove(); }
LIKOVI.then(sl => {
  const st = sl.m.stilovi.A;
  LIK.sl = sl; LIK.W = st.W; LIK.H = st.H; LIK.sidra = st.sidra;
  likSlozi('j', sl.komplet('isus')); likSlozi('g', sl.komplet('gospa'));
  likSlozi('p', LIK.ceka || sl.komplet('m01_mladi_hodocasnik')); LIK.ceka = null;
}).catch(() => {});

function pilgrim(f = 0, seat = false, arm = 'down', helmet = false, O = ODJ, hod = false) {
  // chibi samo za igračev lik u sceni; Scena.lik(o) s tuđom odjećom crta stari mali lik
  // mahanje: sjedeći bočno, a stojeći okrenut prema igraču (ruka u stranu, pokraj glave)
  const ch = O === ODJ && likOkvir('p', seat ? (helmet ? 'sfh' : arm === 'up' ? (mahanje() ? 'sup2' : 'sup') : arm === 'fwd' ? 'sf' : 'sd') : arm === 'up' ? (mahanje() ? 'fu2' : 'fu') : hod ? 'hod' : 's', hodOkvir());
  if (ch) return ch;
  const wi = WINTER && !helmet;
  return spr(`p${f}${seat}${arm}${helmet}${wi}${odjSig(O)}`, () => mk(16, 27, P => {
    const coat = wi ? [TEAL, TEALd] : (ODJECA[O.odjeca] || ODJECA.majica), ruka = O.odjeca === 'ribarska' ? '#d6d0c2' : coat[1];
    P.R(1, 13, 4, 7, YEL); P.R(1, 18, 4, 2, YELd); P.X(2, 14, '#ffd36b');
    P.R(1, 13, 4, 1, '#d99a26'); P.R(1, 16, 3, 2, '#e3a52c'); P.R(1, 16, 3, 1, YELd); P.X(2, 17, '#7a5220'); P.X(1, 19, '#a8721a');
    if (O.oprema === 'skoljka') { const y = O.lik === 'z' ? 16 : 14; P.R(1, y, 3, 3, '#f6e7c8'); P.X(1, y + 2, '#d9c39a'); P.X(3, y + 2, '#d9c39a'); P.X(2, y + 1, '#d9c39a'); P.X(2, y + 3, '#e0533a'); }
    if (seat) { P.R(5, 19, 7, 2, JEAN); P.R(10, 21, 2, 4, JEAN); P.R(10, 25, 3, 1, wi ? '#6b4a2a' : SHOE); P.R(6, 19, 4, 1, '#4d5f95'); P.X(11, 22, '#4d5f95'); P.X(12, 25, '#cfcfcb'); }
    else {
      const L = [[[5, 21, 5, 25], [8, 21, 8, 25], [4, 26], [8, 26]], [[6, 21, 4, 25], [8, 21, 10, 25], [2, 26], [10, 26]], [[5, 21, 5, 25], [8, 21, 8, 25], [4, 26], [8, 26]], [[6, 21, 9, 25], [8, 21, 6, 25], [9, 26], [4, 26]]][f % 4];
      const swap = f % 4 === 2, sh = wi ? '#6b4a2a' : SHOE;
      P.L(...L[0], swap ? JEAN : JEANd, 2); P.R(L[2][0], L[2][1], 3, 1, sh);
      P.L(...L[1], swap ? JEANd : JEAN, 2); P.R(L[3][0], L[3][1], 3, 1, sh);
      P.X(Math.round((L[1][0] + L[1][2]) / 2), 23, swap ? '#2c3760' : '#4d5f95'); P.X(Math.round((L[0][0] + L[0][2]) / 2), 22, swap ? '#4d5f95' : '#2c3760');
      if (!wi) { P.X(L[2][0] + 2, 26, '#cfcfcb'); P.X(L[3][0] + 2, 26, '#cfcfcb'); }
    }
    P.R(4, 13, 7, 8, coat[0]); P.R(4, 13, 2, 8, coat[1]);
    if (!wi) { P.R(10, 14, 1, 4, ton(coat[0], .22)); P.X(7, 16, ton(coat[0], -.2)); P.X(7, 17, ton(coat[0], -.2)); P.X(8, 19, ton(coat[0], -.2)); P.R(6, 20, 5, 1, ton(coat[0], -.18)); }
    if (wi) { P.R(4, 16, 7, 1, TEALd); P.R(4, 19, 7, 1, TEALd); }
    else if (O.odjeca === 'plast') { P.T([[2, 12], [11, 12], [12, 20], [1, 20]], coat[0]); P.R(1, 19, 11, 1, coat[1]); P.R(3, 12, 8, 1, coat[1]); P.X(9, 14, '#f6e7c8'); P.L(4, 14, 3, 18, coat[1]); P.L(7, 14, 7, 18, ton(coat[0], -.12)); P.R(10, 14, 1, 4, ton(coat[0], .18)); }
    else if (O.odjeca === 'kabanica') { P.R(4, 20, 7, 1, coat[0]); P.R(3, 12, 3, 2, coat[1]); P.X(9, 15, '#2a1a1a'); P.X(9, 18, '#2a1a1a'); }
    else if (O.odjeca === 'jakna') { P.R(8, 13, 3, 1, '#efe3c8'); P.X(10, 15, '#efe3c8'); P.X(10, 18, '#efe3c8'); P.R(4, 20, 7, 1, coat[1]); }
    else if (O.odjeca === 'ribarska') { [14, 16, 18, 20].forEach(y => P.R(4, y, 7, 1, '#2f4a78')); }
    else { P.X(6, 14, YELd); P.X(6, 15, YELd); }
    if (arm === 'down') { P.R(8, 14, 2, 5, ruka); P.R(9, 14, 1, 3, ton(ruka, .18)); P.R(8, 18, 2, 1, ton(ruka, -.25)); P.R(8, 19, 2, 1, wi ? '#c0392b' : SK); }
    if (arm === 'fwd') { P.L(9, 15, 13, 16, ruka, 2); P.R(13, 15, 2, 2, wi ? '#c0392b' : SK); }
    if (arm === 'up') { P.L(10, 14, 13, 9, ruka, 2); P.R(12, 7, 2, 2, wi ? '#c0392b' : SK); }
    const zen = O.lik === 'z';
    P.E(7, 8, 5, 5, SK); P.R(2, 7, 3, 5, zen ? KOSA[0] : HAIR); P.X(6, 10, SKs); P.X(6, 9, SKs);
    if (!zen) { P.X(3, 8, HAIRl); P.X(2, 10, HAIRd); P.X(4, 11, HAIRd); P.X(5, 9, HAIR); }
    if (zen) {
      P.R(2, 7, 4, 6, KOSA[0]); P.R(5, 8, 1, 4, KOSA[0]); P.X(5, 11, KOSA[1]);
      P.R(0, 9, 3, 6, KOSA[0]); P.R(1, 15, 2, 1, KOSA[0]); P.R(0, 12, 1, 3, KOSA[1]); P.X(2, 14, KOSA[1]); P.X(1, 10, KOSA[2]); P.X(3, 9, KOSA[2]);
      P.R(1, 8, 2, 1, '#e0533a');
      P.R(8, 8, 2, 1, KOSA[0]); P.X(2, 11, KOSA[1]); P.X(1, 13, KOSA[2]); P.X(4, 8, KOSA[2]);
    }
    const sal = !wi && SAL[O.sal];
    if (sal) {
      const [m, md] = sal; P.R(4, 12, 8, 2, m); P.R(4, 13, 8, 1, md); P.R(9, 14, 2, 4, m); P.X(9, 14, md); P.X(10, 17, md);
      if (O.sal === 'mornarski') { [5, 7, 9, 11].forEach(x => P.X(x, 12, md)); P.X(9, 16, md); P.X(10, 15, '#f4f4f2'); }
    }
    const kapa = O.kapa && O.kapa !== 'kacket' ? O.kapa : null;
    if (helmet) { P.E(7, 7, 6, 5, '#d23b3b', true); P.R(1, 6, 3, 4, '#d23b3b'); P.R(9, 7, 4, 2, '#5a1a1a'); }
    else if (wi) { P.E(7, 6, 5, 4, '#c0392b', true); P.R(2, 6, 11, 2, '#f4f4f2'); P.E(7, 1, 2, 2, '#f4f4f2'); P.X(5, 4, '#e0533a'); P.X(9, 3, '#e0533a'); P.R(4, 13, 7, 2, '#e0533a'); P.X(6, 13, '#f4f4f2'); P.X(9, 14, '#f4f4f2'); P.L(5, 15, 4, 18, '#e0533a', 2); }
    else if (kapa === 'slamnati') { P.R(4, 2, 7, 4, '#ecc96a'); P.R(4, 4, 7, 1, '#c0392f'); P.R(2, 5, 12, 1, '#ecc96a'); P.R(1, 6, 14, 1, '#d9b04e'); }
    else if (kapa === 'vunena') { P.E(7, 6, 5, 4, '#3f8f5a', true); P.R(2, 6, 11, 2, '#2f6b44'); P.X(5, 4, '#6bbf86'); P.X(9, 3, '#6bbf86'); P.E(7, 1, 2, 2, '#f4f4f2'); }
    else if (kapa === 'ribarska') { P.E(7, 6, 5, 4, '#2f4a78', true); P.R(2, 6, 11, 2, '#22365a'); P.X(4, 4, '#4a6aa0'); P.X(8, 3, '#4a6aa0'); }
    else if (kapa === 'hodocasnicki') { P.E(7, 5, 4, 3, '#7a5432', true); P.R(1, 6, 14, 2, '#5e3f22'); P.R(3, 5, 9, 1, '#5e3f22'); P.R(8, 2, 3, 3, '#f6e7c8'); P.X(9, 3, '#d9c39a'); P.X(9, 4, '#d9c39a'); }
    else if (kapa === 'pastirska') { P.E(7, 6, 6, 4, '#efe3c8', true); P.R(1, 6, 5, 7, '#efe3c8'); P.R(1, 10, 4, 3, '#d9c9a6'); P.R(2, 6, 11, 1, '#8a5a2c'); P.X(4, 4, '#fff8ec'); }
    else if (kapa === 'pilotska') { P.E(7, 7, 6, 5, '#7a4a22', true); P.R(3, 7, 3, 4, '#7a4a22'); P.R(3, 10, 3, 1, '#5e3b1a'); P.R(5, 4, 8, 1, '#3a2c24'); P.R(7, 3, 2, 2, '#8cc0da'); P.R(10, 3, 2, 2, '#8cc0da'); P.X(7, 3, '#d8eef8'); P.X(10, 3, '#d8eef8'); }
    else { P.E(7, 7, 5, 4, CAP, true); P.R(9, 7, 5, 1, CAPd); P.X(5, 4, '#ff8a6a'); P.X(6, 4, '#f37a5c'); P.L(8, 4, 9, 6, '#c8462f'); P.X(7, 2, CAPd); P.R(13, 7, 1, 1, '#8f2f22'); P.X(10, 8, ton(SK, -.12)); P.X(12, 8, ton(SK, -.12)); if (!zen) P.X(11, 8, ton(SK, -.12)); }
    P.X(10, 9, OUT); if (zen) P.X(11, 8, OUT); P.X(11, 11, zen ? '#c4505a' : '#9a5a40'); P.X(12, 10, wi ? '#f07a6a' : zen ? '#f0857a' : '#f29b86');
    if (!seat && !wi && O.oprema === 'stap') {
      P.R(11, 7, 1, 20, '#8a5a2c'); P.X(11, 7, '#5e3b1a'); P.R(10, 6, 3, 1, '#5e3b1a');
      P.R(12, 9, 2, 3, '#d98a3a'); P.X(12, 8, '#5e3b1a'); P.X(13, 11, '#a85f22');
      if (arm === 'down') P.R(10, 18, 2, 2, SK);
    }
    if (!seat && !wi && O.oprema === 'svjetiljka' && arm === 'down') { P.X(9, 20, '#4a3a2a'); P.R(8, 21, 3, 4, '#4a3a2a'); P.R(9, 21, 1, 2, '#ffe27a'); P.X(9, 23, '#f6c945'); P.R(8, 20, 3, 1, '#4a3a2a'); }
  }, { tex: 'cloth' }));
}
function jesus(f = 0, seat = false, arm = 'down') {
  const ch = likOkvir('j', seat ? 'sf' : (S && S.walking) || arm === 'back' ? 'hod' : arm === 'you' ? 'you' : 's', hodOkvir(4));
  if (ch) return ch;
  return spr(`j${f}${seat}${arm}`, () => mk(18, 29, P => {
    P.O(8, 8, 7, 7, GOLD); P.Oarc(8, 8, 7, 7, '#fff0a6', -2.7, -1.2); P.Oarc(8, 8, 7, 7, '#d9a32e', .2, 1.5);
    P.E(8, 9, 5, 6, HAIR); P.R(3, 9, 4, 7, HAIR); P.X(4, 10, HAIRd); P.X(5, 13, HAIRd); P.X(3, 14, HAIRd); P.X(4, 12, HAIRl); P.X(6, 15, HAIRd);
    if (seat) { P.T([[5, 15], [11, 15], [12, 22], [4, 22]], ROBE); P.R(6, 19, 7, 3, ROBE); P.R(11, 21, 2, 4, ROBE); P.R(11, 25, 3, 1, BRN); P.X(13, 25, SK); P.R(5, 18, 6, 1, CORD); P.L(8, 20, 12, 21, ROBEf); P.T([[3, 15], [6, 15], [5, 22], [2, 22]], RED); P.L(3, 17, 3, 21, REDd); P.L(6, 15, 10, 19, RED, 2); P.L(7, 15, 10, 18, '#d9564b'); }
    else {
      const F = [[[4, 28], [9, 28]], [[2, 28], [11, 28]], [[4, 28], [9, 28]], [[7, 28], [5, 28]]][f % 4];
      P.R(F[0][0], F[0][1], 3, 1, BRN); P.R(F[1][0], F[1][1], 3, 1, BRN);
      P.T([[5, 15], [11, 15], [13, 28], [3, 28]], ROBE); P.T([[10, 18], [12, 18], [13, 28], [11, 28]], ROBEs);
      P.L(7, 19, 6, 27, ROBEf); P.L(10, 20, 10, 27, ROBEf); P.R(4, 27, 9, 1, '#ddd4c2'); P.R(5, 18, 7, 1, CORD); P.X(9, 19, CORD); P.X(9, 20, '#b08a3a');
      P.T([[3, 15], [6, 15], [5, 28], [1, 28]], RED); P.R(1, 26, 4, 2, REDd); P.L(3, 17, 2, 25, REDd); P.L(4, 16, 4, 21, '#d9564b'); P.L(6, 15, 10, 20, RED, 2); P.L(7, 15, 10, 18, '#d9564b'); P.X(11, 21, REDd);
      P.X(F[0][0] + 2, 28, SK); P.X(F[1][0] + 2, 28, SK);
    }
    if (arm === 'down') { P.R(10, 16, 2, 6, ROBEs); P.X(11, 16, ROBE); P.R(10, 21, 2, 1, '#bdb3a0'); P.R(10, 22, 2, 1, SK); }
    if (arm === 'fwd') { P.L(10, 16, 14, 17, ROBE, 2); P.R(15, 16, 2, 2, SK); }
    if (arm === 'back') { P.L(7, 16, 3, 20, ROBE, 2); P.R(1, 20, 2, 2, SK); }
    if (arm === 'you') { P.L(7, 16, 0, 15, ROBE, 2); P.R(-2, 14, 2, 2, SK); }
    P.E(9, 9, 4, 4, SK); P.R(5, 4, 7, 2, HAIR); P.X(5, 6, HAIR); P.X(4, 7, HAIR);
    P.X(7, 4, HAIRl); P.X(9, 4, HAIRl); P.X(6, 5, HAIRd);
    P.E(10, 12, 3, 2, HAIR); P.X(9, 13, HAIRd); P.X(12, 13, HAIRd); P.X(10, 14, HAIRl); P.X(8, 12, HAIRd); P.R(11, 10, 2, 1, HAIR); P.X(11, 11, '#e9c2a0'); P.X(11, 8, OUT); P.X(11, 7, HAIRd); P.X(8, 9, SKs); P.X(13, 9, SKs);
  }, { pad: [3, 0, 0, 0], tex: 'cloth' }));
}
/* Gospa: plavi plašt preko glave i leđa, bijeli veo i haljina, aureola sa zvjezdicama.
   Javlja se nakon svakog krivog odgovora: stavi ruku na rame, spusti je i nasmiješi se. Ne govori ništa. */
const MAN = '#2f63b8', MANd = '#1f437f', MANl = '#5c8fd8', VEO = '#f6f3ec';
/* Gospine poze iz PixelLaba: t sekundi od dolaska. Ruka se polako digne prema hodočasnikovu ramenu i ostane; zatim je spusti,
   okrene se igraču sa sklopljenim rukama i smiješi se (mirno diše) dok ne ode. Vraća [poza, sličica] za GhibliPut.okvir. */
function gospaSlicica(t) {
  const P = window.GhibliPut && GhibliPut.gospaPoze(), G = GOSPA; if (!P) return null;
  if (t < G.rame) return ['s', 0];
  if (t < G.spusti) return ['rame', (t - G.rame) / .11];
  if (t < G.smijeh) return ['rame', (P.rame - 1) * (1 - (t - G.spusti) / (G.smijeh - G.spusti))];   // spušta ruku
  return ['dis', (t - G.smijeh) / .2];   // sprijeda, sklopljene ruke, smiješak
}
function gospa(poza = 'mir', t = null) {
  // ruka na rame (ruka naprijed), spušta je, pa sprijeda sa smiješkom
  const gs = t !== null && gospaSlicica(t);
  const ch = gs ? likOkvir('g', gs[0], 0, gs[1]) : likOkvir('g', poza === 'pokazuje' ? 'su2' : poza === 'rame' ? 'su' : 's');
  if (ch) return ch;
  return spr(`g${poza}`, () => mk(18, 29, P => {
    P.O(8, 8, 7, 7, GOLD); P.Oarc(8, 8, 7, 7, '#fff0a6', -2.7, -1.2); P.Oarc(8, 8, 7, 7, '#d9a32e', .2, 1.5);
    [-1.57, -2.45, -.69, -3.05, -.09].forEach(k => P.Oarc(8, 8, 7, 7, '#fffbe6', k - .1, k + .1));
    P.T([[5, 16], [12, 16], [14, 28], [4, 28]], ROBE); P.L(9, 20, 9, 27, ROBEf); P.L(11, 21, 12, 27, ROBEf); P.R(5, 27, 9, 1, '#ddd4c2'); P.X(12, 28, SK);
    P.R(7, 20, 7, 1, MANl); P.X(12, 21, MANl);
    P.T([[2, 13], [8, 15], [7, 28], [0, 28]], MAN); P.L(7, 16, 7, 27, MANl); P.L(2, 17, 1, 27, MANd); P.L(4, 18, 4, 26, MANd); P.R(0, 27, 7, 1, MANd);
    P.E(9, 10, 5, 6, VEO);
    P.E(10, 11, 3, 4, SK);
    P.E(8, 8, 6, 5, MAN, true); P.R(2, 8, 4, 8, MAN); P.R(2, 12, 1, 4, MANd); P.X(4, 5, MANl); P.X(6, 4, MANl);
    P.R(7, 9, 6, 1, VEO);
    if (poza === 'mir') { P.R(9, 17, 3, 4, MAN); P.R(12, 16, 2, 3, SK); P.X(12, 15, SK); }
    if (poza === 'rame') { P.L(8, 17, 17, 15, MAN, 2); P.X(12, 16, MANl); P.R(17, 14, 2, 2, SK); }
    if (poza === 'pokazuje') { P.L(8, 17, 15, 9, MAN, 2); P.X(11, 13, MANl); P.R(15, 7, 2, 2, SK); P.X(17, 6, SK); }
    P.X(11, 11, OUT); P.X(12, 10, OUT); P.X(12, 13, '#d98880'); P.X(13, 12, '#f2a898'); P.X(8, 12, ton(SK, -.12));
  }, { pad: [0, 0, 4, 0], tex: 'cloth' }));
}

/* ===== VOZILA: ručno sjenčana, s detaljima ===== */
function wheel(P, cx, cy, r, f, thin) {
  if (thin) { P.O(cx, cy, r, r, '#262626'); P.O(cx, cy, r - 1, r - 1, '#262626'); const a = f * Math.PI / 4; P.L(cx - Math.round(Math.cos(a) * (r - 2)), cy - Math.round(Math.sin(a) * (r - 2)), cx + Math.round(Math.cos(a) * (r - 2)), cy + Math.round(Math.sin(a) * (r - 2)), '#a0a0a0'); P.X(cx, cy, '#555'); }
  else { P.E(cx, cy, r, r, '#262626'); P.E(cx, cy, Math.max(1, r - 2), Math.max(1, r - 2), '#c9ccd2'); P.X(cx, cy, '#8a8f99'); }
}
function carWheel(P, cx, cy, f) {
  P.E(cx, cy, 6, 6, '#1e1e22'); P.O(cx, cy, 5, 5, '#2e2e36'); P.R(cx - 3, cy - 6, 3, 1, '#4a4a54');
  P.E(cx, cy, 4, 4, '#6f747e');
  for (let k = 0; k < 5; k++) { const a = f * Math.PI / 10 + k * 2 * Math.PI / 5; P.L(cx, cy, cx + Math.round(Math.cos(a) * 4), cy + Math.round(Math.sin(a) * 4), '#d9dce2'); }
  P.O(cx, cy, 4, 4, '#c9ccd2'); P.X(cx, cy, '#5a5f6a'); P.X(cx - 2, cy - 3, '#ffffff');
}
function sportWheel(P, cx, cy, f, disc) {
  P.E(cx, cy, 7, 7, '#1c1c22'); P.O(cx, cy, 6, 6, '#2c2c34'); P.R(cx - 3, cy - 7, 3, 1, '#4a4a54');
  P.O(cx, cy, 5, 5, '#8a909a'); if (disc) P.O(cx, cy, 3, 3, '#d0d4dc');
  for (let k = 0; k < 3; k++) { const a = f * Math.PI / 6 + k * 2 * Math.PI / 3; P.L(cx, cy, cx + Math.round(Math.cos(a) * 5), cy + Math.round(Math.sin(a) * 5), '#9aa0aa'); }
  P.E(cx, cy, 1, 1, '#5a5f6a'); if (disc) P.R(cx + 3, cy - 5, 2, 3, '#d23a30');
}
const cutBlack = s => { const g = s.c.getContext('2d'), d = g.getImageData(0, 0, s.c.width, s.c.height); for (let i = 0; i < d.data.length; i += 4) if (d.data[i] === 0 && d.data[i + 1] === 0 && d.data[i + 2] === 0 && d.data[i + 3] === 255) d.data[i + 3] = 0; g.putImageData(d, 0, 0); return s; };
// početni auto: bijeli kupe s dvoja vrata, prema autoričinu predlošku (prosinac 2026.), vlastitog oblika, bez znaka i oblika ijedne marke
// niski klinasti profil: dugi poklopac motora, krov koji se spušta na kratki visoki prtljažnik, veliki srebrni kotači
const CP_DLO = [[19, 10], [21, 6], [25, 3], [30, 2], [48, 2], [52, 5], [56, 10]];
function cpWheel(P, cx, cy, f) {
  P.E(cx, cy, 7, 7, '#1d1f24'); P.O(cx, cy, 6, 6, '#2e3037'); P.R(cx - 3, cy - 7, 4, 1, '#4a4c55'); P.X(cx - 6, cy - 3, '#43454e');
  P.E(cx, cy, 5, 5, '#9aa2ad');
  // pet dvostrukih srebrnih krakova; četiri sličice čine točno jedan okret za petinu kruga
  for (let k = 0; k < 5; k++) { const a = f * Math.PI / 10 + k * 2 * Math.PI / 5;
    for (const d of [-.17, .17]) { const c = Math.cos(a + d), s = Math.sin(a + d); P.L(cx + Math.round(c * 1.5), cy + Math.round(s * 1.5), cx + Math.round(c * 4.4), cy + Math.round(s * 4.4), '#eef1f4'); } }
  P.O(cx, cy, 5, 5, '#d8dde3'); P.X(cx - 2, cy - 5, '#ffffff'); P.X(cx - 3, cy - 4, '#ffffff'); P.X(cx + 3, cy + 4, '#7d8692');
  P.E(cx, cy, 1, 1, '#c9ced6'); P.X(cx, cy, '#6f7884');
}
function carSprite(f) {
  return cutBlack(mk(93, 29, P => {
    const W0 = '#ffffff', W1 = '#f2f5f8', W2 = '#e3e8ee', W3 = '#cdd5de', W4 = '#b3bec9', W5 = '#97a3b0', LN = '#b7c1cc', K = '#1d2026', K2 = '#30343c';
    // obris: visoki kratki prtljažnik, krov u luku, dugo koso vjetrobransko staklo i dugi poklopac motora
    const OBRIS = [[1, 25], [0, 23], [0, 10], [1, 8], [12, 7], [15, 6], [19, 3], [23, 1], [30, 0], [45, 0], [51, 1], [57, 4], [63, 7], [68, 9], [79, 10], [84, 11], [88, 12], [91, 14], [92, 16], [92, 22], [90, 25]];
    P.T(OBRIS, W1);
    P.T([[0, 13], [92, 13], [92, 22], [90, 25], [1, 25], [0, 23]], W2);
    // sjenčanje boka: oštri rub ramena, odraz obzora, tamniji donji dio i prag
    P.R(1, 11, 90, 1, W0); P.R(1, 12, 91, 1, '#d6dde5'); P.R(0, 17, 93, 1, '#c3ccd6'); P.R(0, 18, 93, 3, W3); P.R(0, 21, 93, 2, W4); P.R(1, 23, 91, 1, W5); P.R(2, 24, 88, 1, '#8a96a3');
    P.R(30, 0, 15, 1, W0); P.L(23, 1, 29, 1, W0); P.L(46, 1, 50, 1, W0); P.L(68, 9, 79, 10, W0); P.L(80, 10, 88, 12, W0); P.L(1, 8, 12, 7, W0);
    // mala usna na rubu prtljažnika
    P.R(1, 7, 7, 1, W0); P.X(8, 7, LN);
    // stakla: crni obrub, crno postaje prozirno; B-stup
    P.T([[17, 11], [19, 6], [24, 2], [30, 1], [49, 1], [54, 5], [58, 11]], K); P.T(CP_DLO, '#000'); P.R(36, 2, 2, 8, K);
    // retrovizor
    P.R(55, 8, 4, 2, W2); P.R(55, 8, 4, 1, W0); P.X(55, 10, K2);
    // vrata, kvaka, prag
    P.L(36, 11, 36, 22, LN); P.L(63, 11, 62, 22, LN); P.R(40, 14, 4, 1, '#8b95a1'); P.R(40, 13, 4, 1, W0);
    P.R(28, 22, 38, 1, W5); P.R(28, 23, 38, 1, '#7f8b98');
    // naprijed: dugo svjetlo s narančastim žmigavcem, otvor za zrak, prednja usna
    P.T([[82, 13], [89, 13], [91, 15], [91, 16], [84, 16]], '#d3e1ec'); P.L(83, 16, 90, 16, '#8fa1b3'); P.L(83, 13, 89, 13, '#ffffff'); P.R(87, 14, 3, 1, '#ffffff'); P.R(83, 14, 2, 2, '#f2a33a');
    P.L(82, 18, 92, 18, LN); P.R(86, 20, 5, 1, K2); P.R(82, 24, 9, 1, K2);
    // straga: svjetlo koje se nastavlja na bok, svjetlo za vožnju unatrag, donji dio branika
    P.R(0, 11, 3, 4, '#c8302a'); P.X(0, 11, '#ff6a52'); P.R(3, 11, 4, 2, '#a4231f'); P.X(3, 11, '#d84a3a'); P.R(0, 15, 2, 1, '#eef2f5');
    P.L(0, 17, 11, 17, LN); P.R(1, 19, 2, 1, '#c8302a'); P.R(2, 24, 9, 1, K2);
    // blatobrani s lukom i veliki kotači
    for (const cx of [20, 76]) {
      P.E(cx, 21, 8, 8, '#0e0f12', true); P.R(cx - 8, 21, 17, 4, '#0e0f12');
      for (let k = 0; k <= 40; k++) { const a = Math.PI * (1.08 + .84 * k / 40), x = cx + Math.round(Math.cos(a) * 9.4), y = 21 + Math.round(Math.sin(a) * 9); P.X(x, y, k < 22 ? W0 : '#d0d8e1'); }
      cpWheel(P, cx, 21, f);
    }
  }, { shade: false, sel: true }));
}
// unutrašnjost iza stakla: sjedala i ploča; ista slika je i obris po kojem se režu putnici
const carInside = () => mk(93, 29, P => {
  P.T(CP_DLO, '#262a31'); P.R(23, 4, 3, 6, '#3c414b'); P.R(23, 4, 3, 1, '#4a505a'); P.R(39, 3, 3, 7, '#3c414b'); P.R(39, 3, 3, 1, '#4a505a'); P.R(50, 7, 6, 3, '#1b1e23'); P.R(52, 5, 1, 3, '#15161a');
}, { ol: false, shade: false });
const carGlass = () => mk(93, 29, P => {
  P.T(CP_DLO, '#4b525c'); P.R(29, 2, 19, 1, '#9aa6b4'); P.R(27, 3, 22, 1, '#6c7785');
  P.L(41, 9, 45, 4, '#ffffff'); P.L(43, 9, 46, 5, '#dfe9f2'); P.L(25, 9, 28, 5, '#dfe9f2');
}, { ol: false, shade: false });
/* ===== AUTI IZ PIXELLABA (prosinac 2026.) =====
   Gotova pikselna slika u tri sloja (vozila/auto-<id>-*.png): karoserija s izrezanim prozorima, posvijetljena unutrašnjost
   i staklo (blaga plava i odsjaji). Karoserija ima 4 sličice jedna ispod druge: naplatci zakrenuti za 0, 9, 18 i 27°,
   nacrtani u pikselima (vrtnja kotača; kod novih auta korak je četvrtina razmaka među žbicama). Likovi se crtaju između unutrašnjosti i karoserije, samo unutar prozora (maska je
   unutrašnjost), pa ništa ne viri kroz lim. Piksel auta je sc piksela scene, a duljina auta je u omjeru stvarne duljine
   (početni kupe: 4,5 m = 139 px scene). Likovi su u svakom autu jednako veliki (LIK_AUTO piksela scene po pikselu malog
   lika), osim kad prozor nije dovoljno visok; tad su manji, da glava ne viri. Slojevi se slažu u pikselima ekrana: oštro
   povećanje na cijeli broj, pa glatko na točnu mjeru. Slike se učitaju kad auto zatreba; dok se ne učitaju (ili ako se ne
   učitaju), vozi stari crtani bijeli kupe. kupe je početni auto; ostali se osvajaju u ormaru, a šest ih je skriveno
   (otključavaju se kodom, vidi ormar.js). Stari auti crtani kodom (žuti, sivoplavi, oldtimer, GT, limuzina, policija) su izbačeni. w, h: veličina slike; hipP, hipJ: kukovi hodočasnika (iza) i Isusa (naprijed), u pikselima auta. */
const LIK_AUTO = .9;
const PIX = {
  kupe: { w: 231, h: 80, sc: .6, hipP: [68, 36], hipJ: [108, 36], v: { van: 2, staklo: 2 } },
  crni_hatch: { w: 231, h: 84, sc: 0.585, hipP: [77, 37], hipJ: [119, 37] },
  rozi_mali: { w: 221, h: 96, sc: 0.51, hipP: [62, 40], hipJ: [111, 40] },
  crni_karavan: { w: 232, h: 80, sc: 0.619, hipP: [82, 38], hipJ: [118, 38] },
  crni_mali: { w: 234, h: 109, sc: 0.523, hipP: [77, 56], hipJ: [121, 56] },
  bijeli_gradski: { w: 236, h: 104, sc: 0.479, hipP: [77, 46], hipJ: [121, 46] },
  crveni_hatch: { w: 229, h: 84, sc: 0.577, hipP: [81, 37], hipJ: [119, 37] },
  // auti koji se osvajaju igrom (dvosjedi: hodočasnik i Isus oboje u prozoru vrata)
  mali_krov: { w: 225, h: 90, sc: 0.531, hipP: [56, 41], hipJ: [101, 41] },
  retro: { w: 223, h: 96, sc: 0.551, hipP: [68, 50], hipJ: [110, 50] },
  kombi: { w: 226, h: 101, sc: 0.613, hipP: [82, 50], hipJ: [124, 50] },
  srebrni_kupe: { w: 238, h: 77, sc: 0.615, hipP: [74, 36], hipJ: [112, 36] },
  suv_kupe: { w: 222, h: 84, sc: 0.624, hipP: [79, 35], hipJ: [118, 35] },
  suv: { w: 225, h: 92, sc: 0.673, hipP: [85, 37], hipJ: [123, 37] },
  pickup: { w: 242, h: 97, sc: 0.751, hipP: [103, 38], hipJ: [143, 38] },
  policija: { w: 240, h: 89, sc: 0.602, hipP: [91, 46], hipJ: [130, 46] },
  terenac: { w: 241, h: 108, sc: 0.622, hipP: [93, 48], hipJ: [132, 48] },
  zeleni_trkaci: { w: 230, h: 75, sc: 0.612, hipP: [102, 39], hipJ: [122, 39] },
  hitna: { w: 234, h: 113, sc: 0.781, hipP: [119, 69], hipJ: [164, 69] },
  bijeli_sportski: { w: 228, h: 71, sc: 0.615, hipP: [90, 31], hipJ: [105, 31] },
  narancasti_super: { w: 232, h: 68, sc: 0.571, hipP: [102, 29], hipJ: [122, 29] },
  plavi_super: { w: 224, h: 63, sc: 0.653, hipP: [100, 31], hipJ: [120, 31] }
};
function pixUcitaj(id) {
  const P = PIX[id]; if (!P) return Promise.resolve(false);
  if (!P.p) P.p = Promise.all(['van', 'unutra', 'staklo'].map(k => new Promise(res => {
    const im = new Image(); im.onload = () => res(true); im.onerror = () => { console.warn('auto: nema slike', im.src); res(false); };
    (P.img || (P.img = {}))[k] = im; im.src = `vozila/auto-${id}-${k}.png?v=${(P.v && P.v[k]) || 1}`;
  }))).then(r => { P.gotovo = true; P.ok = r.every(Boolean); osvjeziSlicice(); return P.ok; });   // sličice u ormaru i na popisu crtaju se ponovno
  return P.p;
}
pixUcitaj('kupe');
// jedan sloj auta na pv piksela ekrana po pikselu auta (2 piksela ruba oko slike); k: sličica (red u slici)
function pixSloj(P, im, pv, k = 0) {
  const W = P.w + 4, Hh = P.h + 4, n = Math.max(1, Math.ceil(pv - 1e-6));
  const a = document.createElement('canvas'); a.width = W * n; a.height = Hh * n;
  const ag = a.getContext('2d'); ag.imageSmoothingEnabled = false; ag.drawImage(im, 0, k * P.h, P.w, P.h, 2 * n, 2 * n, P.w * n, P.h * n);
  const c = document.createElement('canvas'); c.width = Math.round(W * pv); c.height = Math.round(Hh * pv);
  const g = c.getContext('2d'); g.imageSmoothingEnabled = n !== pv; g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, c.width, c.height);
  return { c, ox: 2, oy: 2, z: c.width / W };
}
// Isus vozi naprijed, hodočasnik sjedi iza; glave se same smjeste u prozore (uKabinu), s malo mjesta iznad glave
function pixVeh(id) {
  const P = PIX[id], pv = () => KD * P.sc;
  const maska = () => spr('pM' + id, () => { const c = document.createElement('canvas'); c.width = P.w + 4; c.height = P.h + 4; c.getContext('2d').drawImage(P.img.unutra, 2, 2); return { c, ox: 2, oy: 2 }; });
  return spr('pV' + id + KD, () => HIB.uKabinu({ ax: Math.round(P.w / 2), G: P.h - 1, hipP: P.hipP, hipJ: P.hipJ, ride: 'between', arm: 'fwd', span: [0, P.w], sc: P.sc, glassA: 1,
    tile: [Math.ceil(P.w * P.sc + 16), Math.ceil(P.h * P.sc + 8)], clip: maska,
    build: f => ({ back: spr('pB' + id + KD, () => pixSloj(P, P.img.unutra, pv())), front: spr('pF' + id + KD + (f % 4), () => pixSloj(P, P.img.van, pv(), f % 4)),
      glass: spr('pG' + id + KD, () => pixSloj(P, P.img.staklo, pv())) }) }, { crop: 1, max: LIK_AUTO / P.sc, staklo: 1, pomak: 8 }));
}
// opis vozila za odabrani auto; nepoznat ili prazan izbor (i stari auti koji su izbačeni) daje bijeli kupe
function autoVeh(id) {
  const k = PIX[id] ? id : 'kupe';
  if (PIX[k].ok) return pixVeh(k);
  pixUcitaj(k); return HIB.auto();
}
// vlastiti sportski motor
function motoSprite(f) {
  return mk(56, 31, P => {
    const B = '#2a64c8', Bh = '#a8ccff', Bd = '#1a4290', D = '#1c1c22', G2 = '#3a3c44', SV = '#c8ccd4', GD = '#d9a23a';
    P.L(11, 23, 25, 19, SV, 2); for (let t = 0; t <= 1; t += .1) P.X(Math.round(11 + 14 * t), Math.round(21 - 3 * t), '#55555e');
    sportWheel(P, 11, 23, f); sportWheel(P, 46, 23, f, true);
    P.L(46, 23, 41, 9, GD, 2); P.L(41, 10, 39, 4, SV, 2);
    P.T([[21, 14], [33, 14], [35, 21], [23, 23]], G2); for (const y of [16, 18, 20]) P.L(24, y, 33, y, '#5a5e68');
    P.L(30, 23, 16, 22, SV, 2); P.R(4, 16, 10, 3, SV); P.R(4, 16, 10, 1, '#eef0f4'); P.R(3, 16, 1, 3, D);
    P.T([[1, 4], [10, 6], [16, 9], [15, 12], [8, 11], [3, 9]], B); P.L(2, 5, 10, 7, Bh); P.R(1, 4, 2, 2, '#ff4a3a'); P.T([[3, 9], [8, 11], [15, 12], [15, 13], [5, 11]], Bd);
    P.T([[8, 7], [15, 8], [15, 10], [8, 9]], D); P.T([[15, 9], [26, 10], [26, 12], [16, 12]], D);
    P.T([[24, 9], [31, 6], [37, 8], [36, 13], [25, 14]], B); P.L(27, 8, 34, 7, Bh); P.L(26, 13, 35, 12, Bd);
    P.T([[34, 9], [41, 4], [49, 8], [52, 13], [49, 20], [40, 22], [35, 17]], B); P.T([[35, 17], [49, 17], [49, 20], [40, 22]], Bd); P.L(41, 5, 49, 9, Bh); P.L(37, 14, 50, 15, '#f2f4f8');
    P.T([[49, 9], [52, 12], [51, 13], [48, 11]], '#fffbe0'); P.X(50, 11, '#ffffff');
    P.T([[38, 4], [42, 0], [46, 1], [44, 5]], '#8fc8ee'); P.X(42, 1, '#ffffff');
    P.R(18, 19, 3, 1, SV); P.R(12, 16, 3, 1, SV); P.L(40, 4, 38, 1, D);
  }, { shade: false, sel: true });
}
/* ===== MOTORI IZ ORMARA =====
   Mjesto 'moto' u ormaru (ormar.js) mijenja motor na dionici Motor. Šest vlastitih motora (cruiser, krosaš, klasik, enduro,
   trkaći i električni) sada su slike iz PixelLaba (PLM.moto, dalje dolje); ovi crteži iz koda bili su im predložak i crtaju
   se samo dok se slike ne učitaju. Nacrtani su u stilu scene, bez znaka i oblika ijedne marke. Sjedala su kao na sportskom motoru:
   Isus vozi naprijed, a lik s kacigom sjedi iza njega. 'sportski' je izvorni plavi motor (VEH.motoSp).
   Crna boja #000 postaje prozirna (cutBlack), pa se kroz kotače bez glavčine vidi krajolik. */
const MD = '#1c1c22', MG = '#3a3c44', MS = '#c8ccd4', MSl = '#eef0f4', MSd = '#8a909a', MZ = '#d9a23a', PRZ = '#000000';
/* kotač motora: tw debljina gume, kocke (broj kocaka za teren), zbice (tanke žbice), krake (lijevani naplatak),
   pun (puni naplatak u toj boji), disk (kočioni disk), bez (kotač bez glavčine sa svjetlećim rubom u toj boji) */
function mKotac(P, cx, cy, r, f, o = {}) {
  const tw = o.tw || 2, ri = r - tw, rub = o.rub || MS, A = 2 * Math.PI;
  if (o.kocke) {
    P.E(cx, cy, r - 1, r - 1, MD);
    for (let k = 0; k < o.kocke; k++) { const a = (k + (f % 2) * .5) * A / o.kocke; P.X(cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), MD); }
  } else P.E(cx, cy, r, r, MD);
  P.O(cx, cy, r - 1, r - 1, '#2c2c34'); P.R(cx - 2, cy - r, 3, 1, '#4a4a54');
  P.E(cx, cy, ri, ri, o.pun || (o.bez ? PRZ : '#2a2a32'));
  if (o.bez) {
    P.O(cx, cy, ri, ri, o.bez);
    for (const d of [0, Math.PI]) for (const e of [0, .22]) { const a = f * Math.PI / 4 + d + e; P.X(cx + Math.round(Math.cos(a) * ri), cy + Math.round(Math.sin(a) * ri), o.bez2 || '#fff4d6'); }
    return;
  }
  P.O(cx, cy, ri, ri, rub);
  const n = o.zbice || o.krake || 0, sp = o.zbice ? (o.boja || '#9ea3ad') : rub;
  for (let k = 0; k < n; k++) { const a = (k + f / 4) * A / n; P.L(cx, cy, cx + Math.round(Math.cos(a) * (ri - 1)), cy + Math.round(Math.sin(a) * (ri - 1)), sp); }
  if (o.pun) { P.O(cx, cy, ri - 2, ri - 2, MSd); const a = f * Math.PI / 2; P.X(cx + Math.round(Math.cos(a) * (ri - 1)), cy + Math.round(Math.sin(a) * (ri - 1)), MSl); }
  if (o.disk) { P.O(cx, cy, ri - 2, ri - 2, '#d0d4dc'); P.R(cx + 1, cy - ri + 1, 2, 2, o.disk); }
  P.E(cx, cy, 1, 1, o.glavcina || MSd); P.X(cx, cy, MSl);
}
// blatobran kao luk oko kotača: debljina d piksela, od kuta a0 do a1 (0 je desno, -π/2 gore)
function mBlato(P, cx, cy, r, d, a0, a1, cols) { for (let i = 0; i < d; i++) P.Oarc(cx, cy, r + i, r + i, cols[Math.min(i, cols.length - 1)], a0, a1); }
const MOTORI = {
  // bordo cruiser: dugo nisko sjedalo, kapljičasti spremnik, kromirani V-motor, dvije duge ispušne cijevi, debela stražnja guma
  cruiser: { w: 66, h: 31, G: 30, hipP: [16, 8], hipJ: [29, 10],
    draw(P, f) {
      const B = '#7a1e2c', Bl = '#a63446', Bh = '#e0808c', Bd = '#4e1219';
      mKotac(P, 12, 23, 7, f, { tw: 3, pun: MG });
      mKotac(P, 55, 23, 7, f, { zbice: 8 });
      P.L(12, 23, 29, 22, MD, 2);
      mBlato(P, 12, 23, 8, 3, -Math.PI * .98, -Math.PI * .12, [Bd, B, Bl]); mBlato(P, 12, 23, 11, 1, -Math.PI * .8, -Math.PI * .45, [Bh]);
      P.R(1, 20, 2, 2, '#ff4a3a'); P.X(1, 20, '#ffb0a0'); P.L(14, 15, 13, 21, MS);
      P.L(47, 6, 32, 11, MD, 2); P.L(47, 7, 43, 24, MD, 2); P.L(43, 24, 28, 24, MD);
      // V-motor: kućište, dva cilindra s rebrima, filtar zraka
      P.E(36, 22, 6, 3, MG); P.E(31, 22, 2, 2, MS); P.X(30, 21, MSl);
      P.T([[29, 13], [33, 13], [35, 20], [31, 21]], MS); P.L(30, 15, 33, 15, MSd); P.L(30, 17, 34, 17, MSd); P.L(31, 19, 34, 19, MSd); P.R(29, 12, 4, 1, MSl);
      P.T([[38, 13], [42, 13], [40, 20], [36, 20]], MS); P.L(38, 15, 41, 15, MSd); P.L(37, 17, 41, 17, MSd); P.L(37, 19, 40, 19, MSd); P.R(38, 12, 4, 1, MSl);
      P.E(36, 16, 1, 2, '#e3e6eb'); P.X(36, 16, MSd);
      // dvije ispušne cijevi uz stražnji kotač
      P.L(41, 19, 43, 23, MS, 2); P.L(43, 24, 4, 26, MS, 2); P.L(43, 24, 5, 26, MSl); P.X(3, 27, MSd);
      P.L(34, 20, 35, 22, MS, 2); P.L(34, 22, 6, 23, MS, 2); P.L(34, 22, 7, 23, MSl); P.X(5, 24, MSd);
      // sjedalo s naslonom za suvozača
      P.T([[10, 9], [18, 8], [21, 9], [24, 11], [31, 11], [33, 13], [13, 13], [10, 12]], '#26212b'); P.L(11, 9, 18, 8, '#4a4450'); P.L(24, 11, 31, 11, '#4a4450');
      // spremnik
      P.T([[32, 9], [34, 6], [40, 5], [45, 6], [47, 9], [45, 12], [36, 13], [32, 11]], B);
      P.L(35, 6, 44, 6, Bh); P.L(34, 7, 45, 7, Bl); P.L(35, 12, 45, 11, Bd); P.L(34, 10, 45, 9, MZ); P.R(40, 4, 2, 1, MS);
      // prednji kotač: kratki blatobran, nagnuta vilica, okrugli far, visoki volan
      mBlato(P, 55, 23, 8, 2, -Math.PI * .85, -Math.PI * .2, [Bd, B]);
      P.L(55, 23, 52, 15, MSd, 2); P.L(52, 15, 48, 5, MS, 2); P.L(52, 15, 48, 5, MSl);
      P.E(51, 8, 2, 2, MS); P.X(50, 7, MSl); P.R(53, 7, 1, 3, '#fffbe0'); P.X(53, 8, '#ffffff');
      P.L(48, 5, 47, 2, MD); P.L(47, 2, 43, 1, MS); P.R(41, 1, 2, 1, MD);
      P.R(44, 21, 3, 1, MD);
    } },
  // žuti krosaš: visoki tanki motor, kotači s kockama, visoki prednji blatobran, dugo ravno sjedalo, rep koji se diže
  kros: { w: 62, h: 33, G: 32, pad: [0, 1, 0, 0], hipP: [15, 7], hipJ: [29, 7],
    draw(P, f) {
      const Y = '#f2c230', Yl = '#ffe07a', Yh = '#fff2b8', Yd = '#c4901a', W = '#f4f4f2';
      mKotac(P, 10, 24, 8, f, { kocke: 18, zbice: 8, rub: '#9aa0aa' });
      mKotac(P, 51, 24, 8, f, { kocke: 18, zbice: 8, rub: '#9aa0aa', disk: '#d23a30' });
      P.L(10, 24, 28, 20, '#b8bcc6', 2); P.L(10, 23, 28, 19, MSl);
      P.L(24, 11, 26, 19, Y, 2); for (let y = 12; y < 19; y += 2) P.X(25, y, Yd);
      P.L(28, 20, 31, 10, '#9aa0aa'); P.L(45, 6, 37, 22, '#9aa0aa', 2);
      // jednocilindrični motor i ispuh do prigušivača pod repom
      P.T([[29, 15], [37, 14], [38, 21], [31, 22]], MG); P.R(31, 11, 6, 4, MSd); P.L(31, 12, 36, 12, MG); P.L(31, 14, 36, 14, MG);
      P.L(36, 12, 40, 17, MS, 2); P.L(39, 18, 32, 21, MS, 2); P.L(22, 13, 31, 16, MS, 2);
      P.T([[5, 8], [21, 11], [21, 14], [6, 11]], MS); P.L(6, 8, 21, 11, MSl); P.R(4, 8, 2, 3, MG);
      // sjedalo, rep i bočna tablica
      P.T([[9, 6], [37, 7], [37, 9], [10, 9]], MD); P.L(10, 6, 36, 7, '#3a3a44');
      P.T([[0, 2], [10, 5], [22, 7], [23, 12], [16, 12], [11, 10], [2, 5]], Y); P.L(1, 2, 10, 4, Yh); P.L(3, 5, 11, 9, Yd); P.R(0, 2, 2, 1, '#ff4a3a');
      P.T([[13, 10], [24, 9], [25, 15], [17, 15]], W);
      // spremnik s bočnim štitnicima hladnjaka
      P.T([[31, 8], [38, 6], [45, 7], [46, 11], [42, 16], [35, 15], [31, 12]], Y); P.L(33, 7, 44, 6, Yh); P.L(32, 8, 45, 8, Yl);
      P.L(32, 12, 44, 10, MD); P.L(33, 13, 43, 11, W); P.L(39, 13, 39, 15, Yd); P.L(41, 12, 41, 15, Yd);
      // dugačka vilica, visoki blatobran, volan
      P.L(51, 24, 48, 14, MS, 2); P.T([[48, 16], [50, 15], [52, 23], [50, 23]], MD); P.L(48, 14, 45, 4, MZ, 2); P.R(44, 4, 4, 1, MSd);
      P.T([[45, 11], [52, 10], [60, 12], [61, 14], [59, 14], [52, 12], [46, 13]], Y); P.L(47, 10, 58, 11, Yh);
      P.L(45, 3, 44, 0, MD); P.R(40, 0, 5, 1, MD); P.R(40, 0, 2, 1, '#d23a30');
    } },
  // zeleni klasik: okrugli far, blatobrani u boji spremnika, ravno sjedalo, spremnik sa zlatnom crtom, dvocilindrični motor
  klasik: { w: 62, h: 31, G: 30, hipP: [15, 8], hipJ: [28, 8],
    draw(P, f) {
      const Gr = '#2e6a48', Grl = '#4f9468', Grh = '#9ad4ae', Grd = '#1c4a30', BR = '#4a3126', BRl = '#6b4a3a';
      mKotac(P, 11, 23, 7, f, { zbice: 10 });
      mKotac(P, 50, 23, 7, f, { zbice: 10 });
      P.L(11, 23, 27, 21, MD, 2);
      mBlato(P, 11, 23, 8, 2, -Math.PI * .98, -Math.PI * .18, [Grd, Gr]); mBlato(P, 11, 23, 10, 1, -Math.PI * .8, -Math.PI * .45, [Grh]);
      P.R(1, 14, 3, 2, '#e0403a'); P.R(1, 14, 3, 1, '#ff8a7a'); P.L(4, 15, 6, 16, MSd);
      P.L(12, 11, 14, 20, MS, 2); for (let y = 12; y < 20; y += 2) P.X(13 + (y > 15 ? 1 : 0), y, MSd);
      P.L(45, 6, 41, 24, MD, 2); P.L(41, 24, 26, 24, MD); P.L(45, 6, 31, 9, MD, 2);
      // dvocilindrični motor: rebrasti cilindri, okruglo kućište, rasplinjač
      P.T([[27, 18], [41, 18], [41, 23], [38, 25], [29, 25], [27, 22]], '#a9aeb7'); P.E(31, 21, 3, 2, '#8c929c'); P.X(30, 20, MSl);
      P.R(32, 12, 8, 6, MS); for (const y of [13, 15, 17]) P.L(32, y, 39, y, MSd); P.R(31, 11, 10, 1, MSl); P.R(28, 14, 3, 3, MG);
      // ispuh: koljeno ispred motora i dugi prigušivač prema straga
      P.L(40, 15, 42, 19, MS, 2); P.L(42, 20, 40, 24, MS, 2); P.L(40, 25, 18, 25, MS, 2);
      P.T([[3, 23], [19, 24], [19, 26], [3, 25]], MS); P.L(4, 23, 19, 24, MSl); P.R(2, 23, 1, 3, '#55555e');
      // ravno sjedalo s rebrima i kromiranim rubom, bočni poklopac
      P.E(22, 14, 3, 2, Gr); P.X(21, 13, Grh);
      P.T([[9, 8], [31, 8], [32, 11], [10, 11]], BR); P.L(9, 8, 31, 8, BRl); for (let x = 12; x < 31; x += 3) P.L(x, 9, x, 10, '#3a241b'); P.L(10, 11, 32, 11, MS);
      // spremnik
      P.T([[31, 7], [35, 5], [44, 5], [47, 7], [46, 11], [34, 12], [31, 10]], Gr);
      P.L(35, 5, 44, 5, Grh); P.L(34, 6, 45, 6, Grl); P.L(34, 11, 45, 10, Grd); P.L(34, 8, 45, 8, MZ); P.R(33, 8, 2, 3, MD);
      // kromirani prednji blatobran, vilica s gumenim mijehom, okrugli far, instrumenti, ravni volan
      mBlato(P, 50, 23, 8, 2, -Math.PI * .88, -Math.PI * .12, [Grd, Gr]); mBlato(P, 50, 23, 10, 1, -Math.PI * .7, -Math.PI * .4, [Grh]);
      P.L(50, 23, 47, 12, MS, 2); P.L(47, 12, 46, 6, '#2c2c34', 2); for (let y = 7; y < 12; y += 2) P.X(47, y, '#4a4a54');
      P.E(50, 8, 3, 3, MS); P.O(50, 8, 3, 3, MSd); P.X(49, 6, MSl);
      P.T([[53, 6], [54, 7], [54, 10], [53, 11]], '#fff3c0'); P.X(54, 8, '#ffffff');
      P.R(45, 3, 2, 2, MD); P.X(45, 3, '#e8e8e8');
      P.L(47, 5, 46, 2, MD); P.L(46, 2, 42, 2, MS); P.R(40, 2, 2, 1, MD);
    } },
  // tirkizni enduro: visoki reli far s vjetrobranom, niski prednji blatobran, aluminijski štitnik motora, visoki ispuh, torba na nosaču
  enduro: { w: 66, h: 33, G: 32, pad: [0, 4, 0, 0], hipP: [15, 6], hipJ: [29, 6],
    draw(P, f) {
      const T = '#24a0a0', Tl = '#4fc2bf', Th = '#9ee4df', Td = '#17706f', W = '#f4f4f2', O = '#f08a2a';
      mKotac(P, 11, 24, 8, f, { kocke: 18, zbice: 8, rub: MZ, boja: '#c8b48a' });
      mKotac(P, 55, 24, 8, f, { kocke: 18, zbice: 8, rub: MZ, boja: '#c8b48a', disk: '#d23a30' });
      P.L(11, 24, 30, 20, '#b8bcc6', 2); P.L(11, 23, 30, 19, MSl);
      P.L(25, 10, 27, 19, O, 2); for (let y = 11; y < 19; y += 2) P.X(26, y, '#b85a14');
      P.L(46, 6, 40, 20, '#2c2c34', 2);
      // motor i aluminijski štitnik ispod njega
      P.T([[30, 14], [40, 13], [42, 20], [31, 21]], MG); P.L(33, 15, 39, 14, '#5a5e68'); P.L(33, 17, 40, 16, '#5a5e68');
      P.L(40, 14, 43, 19, MS, 2);
      P.T([[30, 21], [43, 19], [46, 22], [41, 26], [31, 25]], '#b8bec8'); P.L(31, 21, 43, 19, '#e4e8ee'); P.X(34, 23, MSd); P.X(40, 22, MSd);
      // visoki prigušivač, rep s nosačem i putnom torbom
      P.T([[3, 6], [20, 10], [20, 14], [4, 10]], '#d0d4dc'); P.L(4, 7, 19, 10, MSl); P.R(2, 6, 2, 4, MD);
      P.T([[0, 3], [12, 5], [24, 6], [24, 11], [15, 11], [3, 6]], T); P.L(1, 3, 12, 4, Th); P.R(0, 5, 2, 1, '#ff4a3a');
      P.L(0, 2, 9, 3, MSd);
      P.T([[0, -3], [7, -2], [7, 2], [0, 2]], '#8a5a32'); P.L(0, -3, 7, -2, '#b07a48'); P.L(3, -3, 3, 2, '#5a3a1e'); P.X(3, 0, MZ);
      P.T([[9, 5], [35, 6], [35, 8], [10, 8]], MD); P.L(10, 5, 34, 6, '#3a3a44');
      // velik spremnik s bijelom bočnom pločom i zlatnom crtom
      P.T([[30, 6], [38, 4], [45, 5], [47, 9], [45, 15], [34, 15], [30, 10]], T); P.L(34, 5, 44, 5, Th); P.L(32, 6, 45, 6, Tl);
      P.T([[33, 11], [45, 10], [44, 15], [34, 15]], W); P.L(33, 10, 45, 9, MZ);
      // vilica, niski blatobran, reli toranj s dva svjetla, vjetrobran, štitnik za ruke
      P.L(55, 24, 51, 14, MS, 2); P.T([[51, 16], [53, 15], [56, 23], [54, 23]], MD); P.L(51, 14, 47, 4, MZ, 2);
      mBlato(P, 55, 24, 9, 2, -Math.PI * .85, -Math.PI * .18, [Td, T]);
      P.T([[45, 3], [51, 1], [56, 4], [58, 9], [56, 12], [49, 12], [46, 8]], T); P.T([[47, 9], [56, 9], [56, 12], [49, 12]], W); P.L(46, 3, 51, 1, Th);
      P.T([[54, 3], [57, 4], [58, 10], [55, 11]], MG); P.R(56, 4, 2, 2, '#fff3c0'); P.R(56, 7, 2, 2, '#fff3c0'); P.X(57, 4, '#ffffff');
      P.T([[47, 1], [50, -4], [53, -3], [51, 1]], '#7fa8c0'); P.X(50, -3, '#d8eef8');
      P.L(47, 3, 46, 0, MD); P.R(42, 0, 5, 1, MD); P.T([[41, -1], [44, -2], [45, 1], [42, 1]], O);
    } },
  // bijelo-zlatni trkaći: puna aerodinamična oplata, oštar nos, zatamnjeni vjetrobran, rep koji se diže, zlatni naplatci
  trkaci: { w: 64, h: 31, G: 30, pad: [0, 2, 0, 0], hipP: [16, 6], hipJ: [29, 8],
    draw(P, f) {
      const W = '#f4f6fa', Wd = '#cdd4de', Wdd = '#a4aebc', Gd = '#e3b445', Gdl = '#f6d77a', N = '#26324a';
      mKotac(P, 12, 23, 7, f, { krake: 5, rub: Gd });
      mKotac(P, 51, 23, 7, f, { krake: 5, rub: Gd, disk: Gd });
      P.L(12, 23, 30, 19, '#9aa0aa', 2); P.L(12, 22, 30, 18, MS);
      // titanski ispuh ispod repa
      P.T([[15, 14], [25, 17], [24, 20], [14, 17]], '#9fb0c8'); P.L(16, 15, 24, 17, '#dfe6f0'); P.R(13, 14, 2, 3, MD);
      // rep i sjedalo
      P.T([[4, 2], [11, 3], [23, 7], [25, 11], [19, 13], [11, 10], [5, 6]], W); P.L(6, 4, 22, 9, Gd); P.L(8, 7, 20, 11, Wd); P.R(3, 2, 2, 2, '#ff4a3a');
      P.T([[19, 7], [31, 8], [31, 10], [20, 9]], MD);
      // vilica ispod oplate i kratki prednji blatobran
      P.L(51, 23, 49, 16, MS, 2); P.L(49, 16, 47, 10, Gd, 2);
      mBlato(P, 51, 23, 8, 1, -Math.PI * .78, -Math.PI * .3, [W]);
      // oplata: bijela, tamnoplavi trbuh, zlatna crta, broj 7 u krugu, oštra svjetla
      P.T([[32, 8], [42, 6], [49, 5], [54, 7], [59, 12], [60, 14], [56, 16], [50, 19], [44, 22], [35, 22], [31, 16]], W);
      P.L(42, 6, 52, 6, '#ffffff'); P.L(34, 18, 52, 17, Wd);
      P.T([[33, 19], [47, 18], [43, 24], [36, 25], [33, 22]], N); P.L(36, 21, 42, 20, '#3e4c68'); P.L(37, 23, 41, 22, '#3e4c68');
      P.L(33, 15, 58, 13, Gd, 2); P.L(33, 15, 58, 13, Gdl);
      P.E(46, 10, 3, 3, Gd); P.txt(45, 8, '7', N);
      P.L(54, 10, 58, 13, MG); P.L(55, 9, 58, 12, '#fffbe0'); P.X(57, 11, '#ffffff');
      P.T([[43, 6], [47, 1], [51, 1], [50, 5]], '#4a5a70'); P.L(47, 2, 49, 2, '#9fb4cc');
      P.L(42, 6, 39, 6, MD);
    } },
  // srebrni električni: jedna glatka školjka, baterija ispod, jantarna svjetlosna crta, kotači bez glavčine sa svjetlećim rubom
  elektro: { w: 66, h: 31, G: 30, hipP: [17, 7], hipJ: [30, 8],
    draw(P, f) {
      const Pw = '#eef1f5', Pwl = '#ffffff', Pwd = '#c4ccd6', Gf = '#3a3f4a', Gfl = '#555b68', A = '#ffb43a', Al = '#ffe2a0';
      mKotac(P, 12, 22, 8, f, { bez: A, bez2: Al });
      mKotac(P, 54, 22, 8, f, { bez: A, bez2: Al });
      // krakovi koji drže kotače za unutarnji rub
      P.T([[30, 15], [31, 20], [17, 22], [15, 19]], Gf); P.L(16, 19, 30, 15, Gfl);
      P.T([[40, 14], [43, 13], [51, 18], [50, 21]], Gf); P.L(43, 13, 51, 18, Gfl);
      // školjka, baterija s otvorima, jantarna crta, svjetla
      P.T([[4, 7], [16, 8], [30, 9], [36, 6], [46, 4], [54, 6], [60, 10], [62, 13], [58, 15], [48, 16], [38, 17], [30, 15], [20, 12], [8, 10]], Pw);
      P.L(36, 6, 46, 4, Pwl); P.L(47, 4, 54, 6, Pwl); P.L(21, 12, 30, 15, Pwd); P.L(38, 16, 56, 14, Pwd);
      P.T([[24, 13], [46, 14], [48, 17], [42, 20], [28, 20], [22, 16]], Gf); for (let x = 28; x <= 42; x += 3) P.X(x, 17, Gfl);
      P.L(11, 10, 57, 13, A); P.X(58, 13, Al);
      P.L(59, 11, 62, 13, '#fff3d6'); P.X(61, 12, '#ffffff'); P.L(3, 7, 6, 8, A);
      P.T([[12, 7], [33, 8], [33, 10], [13, 9]], '#2a2d35'); P.L(13, 7, 32, 8, '#444955');
      // niski volan i mali zatamnjeni štit
      P.L(46, 4, 44, 1, Gf); P.R(40, 0, 5, 1, '#262a32'); P.X(45, 3, A);
      P.T([[47, 4], [50, 0], [52, 1], [50, 5]], '#5f7f9a');
    } }
};
const motoSprite2 = (id, f) => { const M = MOTORI[id]; return cutBlack(mk(M.w, M.h, P => M.draw(P, f), { pad: M.pad, shade: false, sel: true })); };
// opis vozila za odabrani motor; nepoznat ili prazan izbor daje plavi sportski motor
function motoVeh(id) {
  if (!MOTORI[id]) return HIB.moto();
  return spr('mv' + id, () => {
    const M = MOTORI[id], pad = M.pad || [0, 0, 0, 0], s0 = -pad[0], s1 = M.w + pad[2], top = Math.min(M.hipP[1], M.hipJ[1]) - 19;
    return { ax: Math.round(M.w / 2), G: M.G, hipP: M.hipP, hipJ: M.hipJ, ride: 'after', helmet: true, span: [s0, s1], tile: [s1 - s0 + 6, M.G + 3 - Math.min(top, -pad[1])],
      build: f => ({ back: spr('mbH' + id + (f % 4) + 'h' + KD, () => HIB.kaoHibrid(() => motoSprite2(id, f % 4))), front: null }) };
  });
}
// civilni helikopter: stražnji sloj (rep, staklo iznutra), prednji sloj (trup, okviri, elisa)
const HR = '#d23a30', HRl = '#ee6a58', HRh = '#ffa08c', HRd = '#9a2620', HW = '#f2f4f8', HWd = '#c9ced8', HD = '#22222a', HG = '#6a707c';
function heliBack(f) {
  return mk(92, 40, P => {
    P.T([[8, 14], [48, 12], [48, 21], [8, 18]], HR); P.L(8, 14, 48, 12, HRh); P.T([[8, 17], [48, 19], [48, 21], [8, 18]], HRd); P.L(10, 16, 48, 16, HW);
    P.T([[2, 2], [8, 2], [12, 14], [10, 19], [4, 19]], HR); P.L(3, 2, 7, 2, HRh); P.L(9, 4, 11, 14, HRl);
    P.T([[6, 18], [17, 18], [17, 20], [5, 21]], HWd);
    const a = f * Math.PI / 4; P.L(6 - Math.round(Math.cos(a) * 6), 9 - Math.round(Math.sin(a) * 6), 6 + Math.round(Math.cos(a) * 6), 9 + Math.round(Math.sin(a) * 6), '#3a3a44', 2); P.E(6, 9, 1, 1, HG);
    P.R(53, 37, 36, 1, '#4a4a52'); P.L(58, 30, 58, 37, '#4a4a52'); P.L(80, 30, 80, 37, '#4a4a52');
    P.T([[60, 4], [76, 3], [86, 8], [90, 17], [60, 18]], '#bfe3f5'); P.T([[60, 4], [76, 3], [83, 6], [60, 7]], '#dff3fb'); P.T([[60, 14], [89, 14], [90, 17], [60, 18]], '#9fd0ea'); P.R(61, 12, 26, 1, '#8ab8d0');
  }, { pad: [0, 0, 18, 0], shade: false, sel: true });
}
function heliFront(f) {
  return mk(92, 40, P => {
    P.T([[46, 8], [60, 4], [60, 18], [89, 18], [88, 26], [80, 30], [52, 30], [46, 24]], HR);
    P.T([[46, 24], [88, 24], [80, 30], [52, 30]], HRd); P.L(47, 21, 88, 21, HW); P.L(47, 22, 88, 22, HWd); P.L(47, 19, 60, 19, HRl);
    P.T([[48, 8], [52, 3], [74, 2], [76, 4], [60, 5], [56, 9]], HW); P.L(53, 3, 73, 2, '#ffffff'); P.L(50, 8, 56, 9, HWd);
    for (let x = 58; x < 70; x += 3) P.R(x, 3, 1, 2, HG); P.R(44, 6, 4, 3, HD); P.X(43, 6, '#555');
    P.L(60, 4, 76, 3, HD); P.L(76, 3, 86, 8, HD); P.L(86, 8, 90, 17, HD); P.L(74, 3, 72, 18, HD); P.R(60, 18, 31, 1, HD); P.L(60, 4, 60, 18, HD);
    P.L(86, 10, 88, 15, 'rgba(255,255,255,.8)'); P.X(84, 8, '#ffffff'); P.X(64, 6, '#ffffff'); P.X(65, 6, '#ffffff');
    P.L(62, 19, 62, 28, HRd); P.R(70, 24, 3, 1, HD); P.R(62, 31, 10, 1, HG);
    P.X(30, 12, f % 2 ? '#ff3a2a' : '#7a1a14'); P.X(89, 22, '#7aff8a');
    P.R(50, 39, 40, 1, HD); P.X(90, 38, HD); P.X(91, 37, HD); P.L(56, 30, 55, 39, HG); P.L(82, 30, 83, 39, HG);
    P.R(66, -1, 3, 4, HG); P.R(64, -2, 7, 2, HD);
    const w = [42, 28, 10, 28][f % 4]; P.R(67 - w, -3, w * 2, 1, '#2a2a32'); P.R(67 - w, -3, 2, 1, '#f2c14e'); P.R(67 + w - 2, -3, 2, 1, '#f2c14e');
  }, { pad: [0, 4, 20, 0], shade: false, sel: true });
}
/* ===== HELIKOPTERI IZ ORMARA =====
   Prema autoričinim predlošcima (prosinac 2026.): isti tipovi, boje i raspored dijelova, ali svaki je nacrtan ovdje kodom,
   bez oznaka, brojeva i likova s predložaka. Crveni civilni helikopter (heliBack/heliFront) ostaje početni.
   draw(P, f) crta trup i izreže prozore crnom (#000 postaje prozirno); win su otvori kroz koje se vide putnici, gl ostakljeni otvori.
   hipP i hipJ: gdje sjede hodočasnik i Isus, koji uvijek pilotira; mid je sredina trupa (ispod nje je sjena). */
// glavni rotor gledan malo odozgo: svaka sličica okrene ga za četvrtinu razmaka među lopaticama, pa se vrti bez trzaja
function hRotor(P, cx, cy, R, n, f, col, tip, dir = 1) {
  const bl = [];
  for (let k = 0; k < n; k++) { const a = (dir * f / 4 + k) * 2 * Math.PI / n + .35; bl.push([Math.cos(a), Math.sin(a)]); }
  bl.sort((a, b) => a[1] - b[1]);
  for (const [c, s] of bl) {
    const x = cx + Math.round(c * R), y = cy + Math.round(s * R * .12);
    P.L(cx, cy, x, y, s < 0 ? shade(col, .25) : col);
    if (tip && Math.abs(c) > .55) { const d = Math.sign(c); P.X(x, y, tip); P.X(x - d, y, tip); }
  }
  P.R(cx - 3, cy - 1, 7, 2, shade(col, .12)); P.X(cx - 1, cy - 1, shade(col, .4));
}
// repni rotor okrenut prema nama
function hTail(P, cx, cy, r, n, f, col) {
  for (let k = 0; k < n; k++) { const a = (f / 4 + k) * 2 * Math.PI / n + .5; P.L(cx, cy, cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), col); }
  P.E(cx, cy, 1, 1, shade(col, .35)); P.X(cx, cy, shade(col, -.3));
}
// prozor: izrez i okvir po rubu
function hWin(P, pts, frame) { P.T(pts, '#000'); for (let i = 0; i < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % pts.length]; P.L(a, b, c, d, frame); } }
function hWheel(P, cx, cy, r) { P.E(cx, cy, r, r, '#1d1e23'); P.E(cx, cy, r - 1, r - 1, '#3a3c44'); if (r > 2) P.E(cx, cy, r - 2, r - 2, '#8d929b'); P.X(cx - 1, cy - 1, '#d2d6dd'); }
function hSkids(P, x0, x1, y, legs, col) {
  P.R(x0, y, x1 - x0, 1, col); P.X(x1, y - 1, col); P.X(x1 + 1, y - 2, col); P.X(x0 - 1, y - 1, col);
  for (const [lx, ly, bx] of legs) P.L(lx, ly, bx, y - 1, col, 2);
}
// noga repnog kotača s potpornjem
function hLeg(P, x0, y0, x1, y1, bx) { P.L(bx, y0, x1, y1 - 2, '#45484e'); P.L(x0, y0, x1, y1, '#55585e', 2); P.L(x0 + 1, y0, x1 + 1, y1, '#80848c'); }
const blink = (f, on = '#ff3a2a', off = '#7a1a14') => f % 2 ? on : off;
const HELI = {
  // maslinasti laki helikopter: zaobljeni nos sa staklom, prozor kabine, poklopac motora, peraja s trokrakim rotorom
  maslinasti: { w: 96, h: 40, pad: [0, 9, 4, 0], ax: 71, mid: 60, G: 39, hipP: [67, 27], hipJ: [84, 27], glassA: .42,
    win: [[[60, 9], [74, 9], [74, 21], [60, 21]], [[78, 9], [84, 9], [89, 13], [92, 18], [92, 22], [78, 22]]],
    gl: ['#9cc0cf', '#e4f4fa'],
    draw(P, f) {
      const O = '#6e6b3c', Ol = '#87844c', Oh = '#a6a265', Od = '#55532d', Odd = '#3d3b20', K = '#2b2a1a';
      P.T([[10, 13], [46, 11], [46, 21], [10, 17]], O); P.L(10, 13, 46, 11, Oh); P.T([[10, 16], [46, 18], [46, 21], [10, 17]], Od);
      P.T([[18, 17], [29, 17], [30, 19], [16, 19]], Od); P.L(18, 17, 29, 17, Ol);
      P.T([[2, -2], [8, -2], [14, 13], [12, 19], [5, 19], [3, 9]], O); P.L(3, -2, 7, -2, Oh); P.L(9, -1, 13, 12, Ol); P.T([[4, 15], [13, 15], [12, 19], [5, 19]], Od);
      P.X(4, -3, blink(f));
      hTail(P, 7, 7, 7, 3, f, '#34331f');
      P.T([[44, 12], [50, 7], [60, 5], [76, 5], [83, 7], [89, 11], [93, 16], [95, 22], [94, 27], [90, 30], [82, 32], [54, 32], [47, 29], [44, 23]], O);
      P.T([[44, 25], [95, 25], [94, 27], [90, 30], [82, 32], [54, 32], [47, 29]], Od); P.R(45, 24, 50, 1, Ol);
      P.L(50, 7, 60, 5, Oh); P.L(76, 5, 83, 7, Oh); P.L(83, 7, 89, 11, Ol); P.L(45, 13, 49, 8, Ol);
      P.T([[53, 6], [57, 1], [77, 1], [81, 6]], Ol); P.L(57, 1, 77, 1, Oh); for (let x = 60; x < 75; x += 3) P.R(x, 3, 1, 2, Odd);
      P.R(48, 2, 6, 3, '#3b3a30'); P.R(48, 2, 6, 1, '#55544a'); P.R(47, 2, 1, 3, '#1e1d17');
      P.L(57, 7, 57, 31, Odd); P.L(76, 7, 76, 31, Odd); P.R(70, 23, 3, 1, Odd); P.R(54, 31, 30, 1, Odd);
      hWin(P, this.win[0], K); hWin(P, this.win[1], K);
      P.R(91, 26, 3, 2, '#eee6b0'); P.X(93, 26, '#ffffff'); P.R(96, 20, 3, 1, '#3b3a30');
      hSkids(P, 50, 92, 39, [[60, 32, 58], [84, 32, 86]], '#34332a');
      P.R(66, -2, 3, 3, '#3b3a30');
      hRotor(P, 67, -3, 44, 5, f, '#2c2b22', '#d9d29c');
    } },
  // zeleni izviđač: jajoliki trup pod dugim tamnim staklom, debela greda koja se diže u peraju, dvokraki rotor
  zeleni: { w: 98, h: 40, pad: [0, 8, 6, 0], ax: 72, mid: 62, G: 39, hipP: [68, 26], hipJ: [84, 27], glassA: .5,
    win: [[[62, 7], [76, 4], [86, 6], [92, 11], [95, 17], [95, 22], [62, 22]]],
    gl: ['#323a48', '#9aa6b8'],
    draw(P, f) {
      const G = '#5e9a2c', Gl = '#79b53b', Gh = '#a0d356', Gd = '#44741f', Gdd = '#2d4e14', K = '#1d2a10';
      P.T([[48, 11], [16, 12], [16, 18], [48, 21]], G); P.L(16, 12, 48, 11, Gh); P.T([[16, 17], [48, 19], [48, 21], [16, 18]], Gd);
      P.T([[17, 13], [10, 0], [5, 0], [4, 3], [8, 18], [17, 18]], G); P.L(6, 0, 9, 0, Gh); P.L(11, 1, 16, 12, Gl); P.T([[7, 14], [17, 14], [17, 18], [8, 18]], Gd);
      P.T([[24, 16], [34, 16], [35, 18], [23, 18]], Gd); P.L(24, 16, 34, 16, Gl); P.L(36, 12, 36, 19, Gdd); P.X(5, -1, blink(f));
      hTail(P, 9, 7, 6, 2, f, '#2a3320');
      P.T([[46, 12], [52, 7], [62, 4], [76, 3], [86, 5], [93, 11], [96, 18], [96, 24], [92, 29], [82, 31], [56, 31], [49, 27], [45, 20]], G);
      P.T([[45, 23], [96, 23], [96, 24], [92, 29], [82, 31], [56, 31], [49, 27]], Gd); P.L(46, 13, 52, 8, Gl); P.L(52, 7, 62, 4, Gh);
      P.T([[55, 5], [58, 0], [73, 0], [76, 4]], Gl); P.L(58, 0, 73, 0, Gh); P.R(61, 2, 3, 1, Gdd); P.R(66, 2, 3, 1, Gdd);
      P.R(48, 22, 48, 1, Gdd); P.L(59, 23, 59, 30, Gdd); P.L(79, 23, 79, 30, Gdd); P.R(66, 26, 3, 1, Gdd); P.R(86, 26, 3, 1, Gdd);
      hWin(P, this.win[0], K); P.L(76, 5, 76, 22, K);
      P.R(95, 25, 2, 2, '#f4f0c0');
      hSkids(P, 46, 96, 39, [[56, 31, 54], [86, 31, 88]], '#28301f');
      P.R(65, -2, 3, 3, '#2a3320');
      hRotor(P, 66, -3, 46, 2, f, '#20251a', '#e6ead2');
    } },
  // tamni transportni: dugi trup, vrata s prozorom, motor na krovu, kosa peraja s rotorom u obliku slova X, kotači
  tamni: { w: 112, h: 41, pad: [0, 9, 6, 0], ax: 82, mid: 64, G: 40, hipP: [78, 27], hipJ: [101, 27], glassA: .48,
    win: [[[72, 10], [85, 10], [85, 21], [72, 21]], [[96, 9], [102, 10], [107, 15], [109, 21], [96, 21]]],
    gl: ['#2f3440', '#a4aebc'],
    draw(P, f) {
      const D = '#4b4842', Dl = '#5f5c54', Dh = '#7a766b', Dd = '#37352f', Ddd = '#272621', K = '#1a1916';
      P.T([[52, 11], [18, 13], [18, 18], [52, 22]], D); P.L(18, 13, 52, 11, Dh); P.T([[18, 17], [52, 20], [52, 22], [18, 18]], Dd);
      P.T([[19, 18], [8, 2], [11, 0], [15, 0], [26, 14], [24, 18]], D); P.L(11, 0, 14, 0, Dh); P.L(15, 1, 25, 14, Dl); P.L(9, 3, 19, 17, Dd);
      P.T([[12, 20], [30, 20], [30, 22], [10, 22]], Dd); P.L(12, 20, 30, 20, Dl);
      hLeg(P, 27, 21, 24, 36, 33); hWheel(P, 24, 38, 2);
      hTail(P, 12, 4, 7, 4, f, '#24231f');
      P.T([[50, 11], [56, 7], [64, 5], [92, 5], [99, 7], [104, 11], [109, 16], [111, 22], [110, 26], [106, 29], [96, 31], [58, 31], [52, 28], [50, 20]], D);
      P.T([[50, 25], [111, 25], [110, 26], [106, 29], [96, 31], [58, 31], [52, 28]], Dd); P.R(51, 24, 59, 1, Dl);
      P.L(56, 7, 64, 5, Dh); P.L(64, 5, 92, 5, Dl); P.L(99, 7, 104, 11, Dl);
      P.T([[59, 5], [63, 0], [90, 0], [95, 5]], Dl); P.L(63, 0, 90, 0, Dh); for (let x = 70; x < 86; x += 3) P.R(x, 2, 2, 2, Ddd);
      P.R(54, 1, 7, 3, '#2e2d29'); P.R(54, 1, 7, 1, '#4a4842'); P.R(53, 1, 1, 3, '#151512');
      P.L(69, 7, 69, 30, Ddd); P.L(88, 7, 88, 30, Ddd); P.R(69, 28, 20, 1, Ddd); P.R(83, 24, 3, 1, Ddd);
      hWin(P, this.win[0], K); hWin(P, this.win[1], K);
      P.T([[90, 10], [94, 10], [94, 19], [90, 19]], '#2f3440'); P.L(90, 10, 93, 10, '#8a95a4');
      P.R(74, 27, 3, 1, '#d8c21c'); P.R(79, 27, 3, 1, '#d8c21c'); P.X(26, 11, blink(f)); P.X(110, 23, '#7aff8a');
      P.T([[106, 26], [110, 26], [106, 29]], Ddd);
      P.L(95, 30, 97, 35, '#55585e'); hWheel(P, 97, 37, 3);
      P.R(76, -2, 3, 3, '#2e2d29');
      hRotor(P, 77, -3, 48, 4, f, '#1f1e1b', '#c4bea9');
    } },
  // sivi jurišni: vitki trup, dvije kabine jedna iza druge, prsten oko repnog rotora, krilca s raketnim spremnikom, top ispod nosa
  sivi: { w: 108, h: 38, pad: [0, 9, 6, 0], ax: 86, mid: 62, G: 37, hipP: [82, 22], hipJ: [96, 26], glassA: .4,
    win: [[[75, 9], [78, 4], [85, 3], [90, 7], [90, 15], [75, 15]], [[91, 9], [97, 9], [102, 13], [105, 18], [91, 18]]],
    gl: ['#3f8fd0', '#c4ecff'],
    draw(P, f) {
      const S = '#878c93', Sl = '#a1a6ad', Sh = '#c4c9cf', Sd = '#686d74', Sdd = '#4d5158', K = '#2a2d32';
      P.T([[50, 13], [18, 15], [18, 20], [50, 23]], S); P.L(18, 15, 50, 13, Sh); P.T([[18, 19], [50, 21], [50, 23], [18, 20]], Sd);
      P.T([[9, 11], [4, 0], [9, 0], [18, 13]], S); P.L(5, 0, 8, 0, Sh); P.L(9, 1, 17, 12, Sl);
      P.E(12, 17, 7, 7, S); P.Oarc(12, 17, 7, 7, Sh, -2.8, -.6); P.Oarc(12, 17, 7, 7, Sd, .3, 2.8);
      P.E(12, 17, 4, 4, '#2b2e34'); hTail(P, 12, 17, 3, 6, f, '#9aa0a8');
      P.T([[20, 21], [31, 21], [31, 23], [22, 23]], Sd); P.R(30, 19, 2, 6, Sdd);
      hLeg(P, 29, 22, 26, 33, 35); hWheel(P, 26, 35, 2);
      P.T([[48, 13], [56, 9], [66, 7], [76, 7], [84, 9], [92, 11], [100, 15], [106, 21], [104, 24], [96, 27], [80, 29], [58, 29], [50, 26], [47, 20]], S);
      P.T([[47, 22], [105, 22], [104, 24], [96, 27], [80, 29], [58, 29], [50, 26]], Sd); P.L(48, 13, 56, 9, Sl); P.L(56, 9, 66, 7, Sh);
      P.T([[55, 9], [59, 3], [74, 3], [78, 8]], Sl); P.L(59, 3, 74, 3, Sh); P.R(72, 5, 3, 3, K); P.R(55, 5, 3, 3, Sdd); P.L(62, 5, 62, 8, Sd); P.L(68, 5, 68, 8, Sd);
      hWin(P, this.win[0], K); hWin(P, this.win[1], K);
      P.L(70, 12, 70, 27, Sdd); P.R(86, 20, 4, 1, Sdd);
      P.T([[59, 19], [76, 19], [74, 22], [61, 22]], Sd); P.L(59, 19, 76, 19, Sl);
      P.R(61, 22, 13, 4, '#5a5f66'); P.R(61, 22, 13, 1, '#7c8189'); P.R(74, 22, 1, 4, '#33363b'); P.X(75, 23, '#1f2125'); P.X(75, 24, '#1f2125');
      P.R(62, 27, 11, 1, Sh); P.X(73, 27, '#d23a30');
      P.E(100, 26, 2, 2, Sdd); P.R(102, 26, 6, 1, '#3a3d42'); P.X(107, 26, '#24262a');
      P.L(90, 28, 92, 32, '#55585e'); hWheel(P, 92, 34, 3); P.X(106, 21, '#7aff8a'); P.X(30, 13, blink(f));
      P.R(66, -2, 3, 5, '#3c3f45');
      hRotor(P, 67, -3, 46, 4, f, '#33363b', '#e8eaee');
    } },
  // pješčani jurišni: zdepast trup, veliki valjkasti motor na boku, uglato tirkizno staklo, krilca sa spremnicima, kotači
  pjescani: { w: 108, h: 39, pad: [0, 9, 6, 0], ax: 87, mid: 60, G: 38, hipP: [83, 25], hipJ: [96, 27], glassA: .42,
    win: [[[77, 6], [84, 3], [89, 4], [89, 17], [77, 17]], [[90, 5], [93, 6], [100, 12], [104, 18], [90, 18]]],
    gl: ['#1f7a90', '#a8eaf4'],
    draw(P, f) {
      const T = '#ada594', Tl = '#c4bdae', Th = '#ddd7cb', Td = '#8b8475', Tdd = '#6a645a', K = '#2c2a26';
      P.T([[46, 12], [16, 13], [16, 18], [46, 21]], T); P.L(16, 13, 46, 12, Th); P.T([[16, 17], [46, 19], [46, 21], [16, 18]], Td);
      P.T([[17, 17], [7, 1], [12, 0], [15, 0], [22, 12], [21, 17]], T); P.L(12, 0, 14, 0, Th); P.L(15, 1, 21, 12, Tl);
      P.T([[6, 15], [22, 15], [22, 17], [5, 17]], Td); P.R(5, 13, 2, 5, Tdd); P.L(6, 15, 22, 15, Tl);
      hTail(P, 11, 4, 5, 4, f, '#3a3833');
      hLeg(P, 25, 20, 22, 34, 31); hWheel(P, 22, 36, 2);
      P.T([[44, 12], [54, 9], [70, 8], [84, 9], [94, 12], [102, 17], [106, 22], [103, 25], [94, 27], [78, 28], [56, 28], [48, 25], [44, 19]], T);
      P.T([[44, 21], [106, 21], [106, 22], [103, 25], [94, 27], [78, 28], [56, 28], [48, 25]], Td); P.L(45, 12, 54, 9, Th); P.L(54, 9, 70, 8, Tl);
      hWin(P, this.win[0], K); hWin(P, this.win[1], K);
      P.T([[57, 9], [60, 4], [68, 4], [71, 9]], Tl); P.L(60, 4, 68, 4, Th);
      const cap = (y, ry, c) => { P.E(54, y, ry, ry, c); P.E(73, y, ry, ry, c); P.R(54, y - ry, 20, ry * 2 + 1, c); };
      cap(12, 4, Tdd); cap(12, 3, Td); cap(11, 3, Tl); P.R(55, 8, 18, 1, Th); P.R(53, 9, 21, 1, Th);
      for (const x of [60, 67]) P.L(x, 9, x, 15, Td); P.E(76, 12, 1, 3, '#2e2c28'); P.X(76, 10, '#6a665c'); P.R(48, 11, 2, 3, '#3a3833');
      P.T([[56, 19], [74, 19], [72, 21], [58, 21]], Tdd); P.R(57, 21, 13, 4, '#7d7768'); P.R(57, 21, 13, 1, '#9a9484');
      for (const x of [59, 63, 67]) P.X(x, 23, '#4a463e'); P.R(70, 21, 1, 4, '#4a463e');
      P.E(99, 25, 2, 2, Tdd); P.R(101, 26, 7, 1, '#3a3833'); P.X(107, 26, '#24221f');
      P.L(86, 27, 88, 32, '#55585e'); hWheel(P, 88, 35, 3); P.X(105, 21, '#7aff8a'); P.X(28, 12, blink(f));
      P.R(63, -2, 3, 6, '#45423c');
      hRotor(P, 64, -3, 44, 4, f, '#3a3833', '#efe8d6');
    } },
  // noćni plavi: dugi tamnoplavi trup s otvorenim kliznim vratima (hodočasnik sjedi na pragu), visoka peraja, dvokraki rotor
  nocni: { w: 112, h: 40, pad: [0, 9, 6, 0], ax: 78, mid: 64, G: 39, hipP: [75, 25], hipJ: [100, 26], glassA: .4,
    win: [[[66, 8], [85, 8], [85, 28], [66, 28]], [[95, 7], [101, 7], [106, 12], [109, 19], [95, 19]]],
    gl: ['#7d8ea0', '#dbe6f2'], glOnly: [1],
    draw(P, f) {
      const N = '#2c3243', Nl = '#3c4358', Nh = '#565f79', Nd = '#202533', Ndd = '#161a25', K = '#10131b';
      P.T([[52, 11], [18, 12], [18, 18], [52, 21]], N); P.L(18, 12, 52, 11, Nh); P.T([[18, 17], [52, 19], [52, 21], [18, 18]], Nd);
      P.T([[22, 12], [12, -1], [7, -1], [9, 8], [13, 18], [22, 18]], N); P.L(8, -1, 11, -1, Nh); P.L(13, 0, 21, 11, Nl);
      P.T([[13, 18], [21, 18], [19, 24], [15, 24]], Nd); P.X(8, -2, blink(f));
      P.T([[30, 17], [40, 17], [41, 19], [28, 19]], Nd); P.L(30, 17, 40, 17, Nl);
      P.txt(24, 13, 'HD07', '#c9ccd6');
      hTail(P, 12, 5, 6, 2, f, '#1b1f2a');
      P.T([[50, 10], [56, 6], [64, 4], [96, 4], [102, 6], [106, 10], [109, 16], [110, 22], [108, 27], [102, 30], [58, 30], [52, 27], [50, 18]], N);
      P.T([[50, 24], [110, 24], [108, 27], [102, 30], [58, 30], [52, 27]], Nd); P.L(56, 6, 64, 4, Nh); P.L(64, 4, 96, 4, Nl); P.L(102, 6, 106, 10, Nl);
      P.T([[62, 4], [66, 0], [90, 0], [93, 4]], Nl); P.L(66, 0, 90, 0, Nh); for (let x = 70; x < 88; x += 4) P.R(x, 2, 2, 1, Ndd);
      P.R(57, 1, 6, 3, '#20232d'); P.R(57, 1, 6, 1, '#3e4352'); P.R(56, 1, 1, 3, '#0d0f14');
      P.R(55, 7, 10, 22, Nl); P.R(55, 7, 10, 1, Nh); P.L(55, 7, 55, 28, Nd); P.T([[57, 10], [63, 10], [63, 17], [57, 17]], '#3e4a5c'); P.L(57, 10, 62, 10, '#8a97a8');
      P.R(64, 7, 23, 1, Ndd); P.R(64, 29, 23, 1, Ndd);
      hWin(P, this.win[0], Ndd); hWin(P, this.win[1], K);
      P.T([[100, 21], [106, 21], [105, 25], [100, 25]], '#3e4a5c'); P.L(100, 21, 105, 21, '#8a97a8');
      P.X(88, 27, blink(f, '#ff8a3a', '#7a3a14')); P.X(109, 20, '#7aff8a'); P.R(107, 24, 3, 2, '#eef2f6');
      hSkids(P, 54, 106, 39, [[62, 30, 60], [96, 30, 98]], '#1a1d26');
      P.R(79, -2, 3, 3, '#20232d');
      hRotor(P, 80, -3, 50, 2, f, '#191c24', '#f2f4f8');
    } },
  // zlatni helikopter (nagrada Istraživač): trup noćnog plavog u zlatu, bijeli pojas i iskrice koje trepere uz rotor
  zlatni: { w: 112, h: 40, pad: [0, 9, 6, 0], ax: 78, mid: 64, G: 39, hipP: [75, 25], hipJ: [100, 26], glassA: .4,
    win: [[[66, 8], [85, 8], [85, 28], [66, 28]], [[95, 7], [101, 7], [106, 12], [109, 19], [95, 19]]],
    gl: ['#a9c4d6', '#f2f8fc'], glOnly: [1],
    draw(P, f) {
      const N = '#d4a52c', Nl = '#e8c04a', Nh = '#fbe48a', Nd = '#a87c16', Ndd = '#7a5a0e', K = '#4a360a', W = '#fff6dc';
      P.T([[52, 11], [18, 12], [18, 18], [52, 21]], N); P.L(18, 12, 52, 11, Nh); P.T([[18, 17], [52, 19], [52, 21], [18, 18]], Nd);
      P.T([[22, 12], [12, -1], [7, -1], [9, 8], [13, 18], [22, 18]], N); P.L(8, -1, 11, -1, Nh); P.L(13, 0, 21, 11, Nl);
      P.T([[13, 18], [21, 18], [19, 24], [15, 24]], Nd); P.X(8, -2, blink(f, '#fff2b0', '#c08a1a'));
      P.T([[30, 17], [40, 17], [41, 19], [28, 19]], Nd); P.L(30, 17, 40, 17, Nl);
      P.L(20, 15, 52, 15, W);
      hTail(P, 12, 5, 6, 2, f, '#6a4c0a');
      P.T([[50, 10], [56, 6], [64, 4], [96, 4], [102, 6], [106, 10], [109, 16], [110, 22], [108, 27], [102, 30], [58, 30], [52, 27], [50, 18]], N);
      P.T([[50, 24], [110, 24], [108, 27], [102, 30], [58, 30], [52, 27]], Nd); P.L(56, 6, 64, 4, Nh); P.L(64, 4, 96, 4, Nl); P.L(102, 6, 106, 10, Nl);
      P.L(50, 22, 110, 22, W);
      P.T([[62, 4], [66, 0], [90, 0], [93, 4]], Nl); P.L(66, 0, 90, 0, Nh); for (let x = 70; x < 88; x += 4) P.R(x, 2, 2, 1, Ndd);
      P.R(57, 1, 6, 3, Nd); P.R(57, 1, 6, 1, Nh); P.R(56, 1, 1, 3, K);
      P.R(55, 7, 10, 22, Nl); P.R(55, 7, 10, 1, Nh); P.L(55, 7, 55, 28, Nd); P.T([[57, 10], [63, 10], [63, 17], [57, 17]], '#c9a24a'); P.L(57, 10, 62, 10, W);
      P.R(64, 7, 23, 1, Ndd); P.R(64, 29, 23, 1, Ndd);
      hWin(P, this.win[0], Ndd); hWin(P, this.win[1], K);
      P.T([[100, 21], [106, 21], [105, 25], [100, 25]], '#c9a24a'); P.L(100, 21, 105, 21, W);
      P.X(88, 27, blink(f, '#fff2b0', '#c08a1a')); P.X(109, 20, '#7aff8a'); P.R(107, 24, 3, 2, W);
      hSkids(P, 54, 106, 39, [[62, 30, 60], [96, 30, 98]], '#8a6410');
      P.R(79, -2, 3, 3, Nd);
      hRotor(P, 80, -3, 50, 2, f, '#6a4c0a', '#fff2b0');
      // iskrice: četiri skupine koje se izmjenjuju po sličicama vrtnje rotora
      const ISK = [[[30, 6], [96, 14], [60, 34]], [[44, 2], [104, 30], [24, 22]], [[70, 33], [12, 10], [100, 2]], [[36, 26], [88, 34], [50, 4]]];
      for (const [x, y] of ISK[f % 4]) { P.X(x, y, '#fffbe6'); P.X(x - 1, y, '#ffe27a'); P.X(x + 1, y, '#ffe27a'); P.X(x, y - 1, '#ffe27a'); P.X(x, y + 1, '#ffe27a'); }
    } },
  // dvorotorni teretni: dugi četvrtasti trup, dva rotora (stražnji na visokom stupu), okrugli prozorčići, bočni spremnici, četiri kotača
  dvorotorni: { w: 112, h: 42, pad: [16, 14, 8, 0], ax: 96, mid: 58, G: 41, hipP: [91, 29], hipJ: [104, 28], glassA: .42,
    win: [[[86, 12], [96, 12], [96, 23], [86, 23]], [[99, 11], [104, 11], [108, 15], [110, 21], [99, 21]]],
    gl: ['#a9cfe0', '#eef8fc'],
    draw(P, f) {
      const V = '#6c7a44', Vl = '#85944f', Vh = '#a3b266', Vd = '#535f33', Vdd = '#3c4524', K = '#262c17';
      P.T([[4, 10], [6, -4], [24, -4], [30, 9]], V); P.L(6, -4, 24, -4, Vh); P.L(24, -3, 29, 8, Vl); P.L(8, -1, 22, -1, Vd); for (let y = 1; y < 8; y += 3) P.L(10, y, 22, y, Vd);
      P.T([[4, 12], [10, 8], [98, 8], [104, 10], [109, 14], [112, 20], [112, 26], [109, 30], [102, 33], [12, 33], [5, 29], [3, 20]], V);
      P.T([[3, 26], [112, 26], [109, 30], [102, 33], [12, 33], [5, 29]], Vd); P.L(10, 8, 98, 8, Vh); P.L(98, 8, 104, 10, Vl); P.L(4, 12, 10, 8, Vl);
      P.L(4, 13, 10, 30, Vdd); P.L(11, 9, 11, 32, Vdd);
      P.T([[80, 8], [84, 2], [98, 2], [100, 8]], Vl); P.L(84, 2, 98, 2, Vh);
      for (const x of [26, 40, 54, 68]) { P.E(x, 16, 2, 2, '#bcdcea'); P.X(x - 1, 15, '#ffffff'); P.O(x, 16, 2, 2, Vdd); }
      P.T([[18, 24], [80, 24], [82, 27], [80, 31], [18, 31], [16, 27]], Vd); P.L(18, 24, 80, 24, Vl); for (const x of [32, 48, 64]) P.L(x, 25, x, 30, Vdd);
      P.L(84, 10, 84, 31, Vdd); P.R(92, 25, 3, 1, Vdd);
      hWin(P, this.win[0], K); hWin(P, this.win[1], K);
      P.T([[103, 23], [108, 23], [107, 27], [103, 27]], '#a9cfe0'); P.L(103, 23, 107, 23, '#eef8fc');
      P.X(111, 22, '#7aff8a'); P.X(14, -5, blink(f));
      for (const x of [22, 30, 98]) { P.L(x, 31, x, 36, '#55585e'); hWheel(P, x, 38, 3); }
      P.R(13, -8, 3, 4, '#3b4223'); P.R(90, -1, 3, 3, '#3b4223');
      hRotor(P, 14, -9, 34, 3, f, '#2a3018', '#e6ecd0', -1);
      hRotor(P, 91, -2, 34, 3, f, '#2a3018', '#e6ecd0');
    } }
};
// iza stakla: tamna unutrašnjost s naslonima sjedala; ista slika je i obris po kojem se režu putnici
function heliInside(id) {
  const H = HELI[id];
  return mk(H.w, H.h, P => {
    H.win.forEach(w => P.T(w, '#232730'));
    for (const [hx, hy] of [H.hipP, H.hipJ]) { P.R(hx - 7, hy - 17, 3, 17, '#3a3f4a'); P.R(hx - 7, hy - 17, 3, 1, '#4a505c'); }
    if (H.glOnly) { const [x0, y0] = H.win[0][0]; P.R(x0 + 1, y0 + 1, 3, 19, '#2c313b'); P.R(x0 + 4, H.hipP[1] + 1, 14, 2, '#454b57'); }
  }, { pad: H.pad, ol: false, shade: false });
}
function heliGlass(id) {
  const H = HELI[id], [g, g2] = H.gl;
  return mk(H.w, H.h, P => {
    H.win.forEach((w, i) => { if (H.glOnly && !H.glOnly.includes(i)) return; P.T(w, g);
      const xs = w.map(p => p[0]), ys = w.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      P.L(x0 + 2, y1 - 2, x0 + 2 + Math.round((y1 - y0) * .5), y0 + 3, g2); P.L(x1 - 4, y1 - 2, x1 - 2, y1 - 5, g2); });
  }, { pad: H.pad, ol: false, shade: false });
}
const heliSprite = (id, f) => cutBlack(mk(HELI[id].w, HELI[id].h, P => HELI[id].draw(P, f), { pad: HELI[id].pad, shade: false, sel: true }));
// opis vozila za odabrani helikopter; nepoznat ili prazan izbor daje crveni civilni
function heliVeh(id) {
  if (!HELI[id]) return HIB.heli();
  return spr('hv' + id, () => {
    const H = HELI[id], s0 = -H.pad[0], s1 = H.w + H.pad[2];
    return { ax: H.ax, mid: H.mid, G: H.G, hipP: H.hipP, hipJ: H.hipJ, ride: 'between', fly: true, span: [s0, s1], glassA: H.glassA, tile: [s1 - s0 + 6, H.G + H.pad[1] + 5],
      clip: () => spr('hi' + id, () => heliInside(id)),
      build: f => ({ back: spr('hiH' + id + KD, () => HIB.kaoHibrid(() => heliInside(id))), front: spr('hfH' + id + (f % 4) + 'h' + KD, () => HIB.kaoHibrid(() => heliSprite(id, f % 4))), glass: spr('hgH' + id + KD, () => HIB.kaoHibrid(() => heliGlass(id))) }) };
  });
}
// mlažnjak za dvoje: stražnji sloj (daleko krilo, plamen, kotači, staklo), prednji sloj (trup, krila, okvir kabine)
const JW = '#f4f6fa', JWl = '#ffffff', JWd = '#cdd4de', JWdd = '#a4aebc', JB = '#2f62c8', JBl = '#5a8ae8', JGd = '#e3b341', JD = '#22232c';
function jetBack(f, gear, moving) {
  return mk(118, 34, P => {
    P.T([[52, 12], [36, 4], [29, 4], [42, 13]], JWdd); P.L(36, 4, 29, 4, JWd);
    if (moving) { const fl = [16, 22, 12][f % 3]; P.T([[6, 15], [6 - fl, 17], [4 - fl, 18], [6 - fl, 19], [6, 21]], '#ff8a3a'); P.T([[6, 16], [6 - fl * .65, 18], [6, 20]], '#ffd36b'); P.T([[6, 17], [6 - fl * .3, 18], [6, 19]], '#fff6d0'); if (f % 2) { P.X(-fl - 4, 16, '#ffd36b'); P.X(-fl - 7, 20, '#ff8a3a'); } }
    if (gear) { P.L(100, 22, 100, 29, '#8a8f99'); P.E(100, 30, 2, 2, JD); P.X(100, 30, '#8a8f99'); P.L(56, 23, 56, 28, '#8a8f99'); P.L(57, 23, 57, 28, '#6a6f79'); P.E(56, 30, 3, 3, JD); P.X(56, 30, '#8a8f99'); P.R(58, 23, 4, 5, JWd); }
    P.E(82, 9, 21, 11, '#9fd0ee', true); P.E(82, 9, 19, 9, '#bfe3f5', true); P.E(78, 3, 10, 4, '#dff3fb', true);
  }, { pad: [30, 8, 8, 0], shade: false, sel: true });
}
function jetFront(f) {
  return mk(118, 34, P => {
    P.T([[10, 14], [30, 10], [62, 9], [86, 10], [104, 14], [116, 18], [104, 21], [86, 23], [30, 22], [12, 20]], JW);
    P.T([[12, 20], [30, 22], [86, 23], [104, 21], [104, 20], [30, 20]], JWd); P.L(30, 10, 86, 10, JWl); P.L(86, 10, 104, 14, JWl);
    P.L(14, 16, 110, 18, JB); P.L(14, 17, 110, 19, JB); P.L(16, 18, 106, 20, JGd);
    P.T([[104, 14], [116, 18], [104, 21]], '#e2e7ee'); P.L(116, 18, 121, 18, JD);
    P.E(64, 16, 5, 3, '#2a2c36'); P.L(59, 13, 69, 13, JWl);
    for (const x of [38, 52, 94]) P.L(x, 11, x, 21, JWd);
    P.T([[10, 14], [2, -4], [10, -4], [26, 11]], JB); P.L(3, -4, 9, -4, JBl); P.L(4, -1, 12, -1, JGd); P.L(6, 2, 15, 2, JGd); P.L(9, -3, 22, 10, '#26509f');
    P.T([[8, 18], [0, 24], [10, 24], [22, 19]], JWd); P.L(0, 24, 10, 24, JWdd);
    P.R(4, 15, 6, 5, '#5a5f6a'); P.R(4, 16, 2, 3, '#2a2c36');
    P.T([[50, 19], [70, 19], [44, 30], [34, 30]], JW); P.L(50, 19, 34, 30, JWl); P.L(70, 19, 44, 30, JWd); P.R(34, 30, 10, 1, JWdd); P.X(35, 29, f % 2 ? '#ff3a2a' : '#7a1a14');
    P.O(82, 9, 21, 11, '#5f7f9a', true); P.R(81, -1, 1, 10, '#5f7f9a'); P.R(61, 10, 42, 1, JD); P.L(97, 3, 100, 7, 'rgba(255,255,255,.85)'); P.X(66, 3, '#ffffff'); P.X(67, 2, '#ffffff');
  }, { pad: [30, 8, 8, 0], shade: false, sel: true });
}
// span: dio sprajta koji treba stati u sličicu; sh: širina sjene
/* ===== HIBRIDNA VOZILA (prosinac 2026.) =====
   Početna vozila točno kakva su odobrena (glatki vektori u gustoći ekrana, tanki obris, cel-odsjaji). Vozila se ne mijenjaju:
   za svako se mijenja samo veličina likova (rs). U autu su stakla svijetla, u helikopteru i mlažnjaku plava kao na crtežu,
   ali prozirna, da se likovi vide. Na biciklu likovi imaju vlastite noge koje okreću pedale. */
const HIB = (() => {
const INK = '#231a26';
const blk = c => c === '#000' || c === '#000000';
function mkHi(w, h, fn, o = {}) {
  const D = o.D || 4, [pl, pt, pr, pb] = o.pad || [0, 0, 0, 0], M = 2;
  const W = Math.ceil((w + pl + pr + M * 2) * D), Hh = Math.ceil((h + pt + pb + M * 2) * D);
  const A = document.createElement('canvas'); A.width = W; A.height = Hh; const g = A.getContext('2d');
  g.setTransform(D, 0, 0, D, (M + pl) * D, (M + pt) * D); g.lineJoin = 'round'; g.lineCap = 'round';
  const cut = f => { g.save(); g.globalCompositeOperation = 'destination-out'; f(); g.restore(); };
  const boja = (col, f) => blk(col) ? cut(() => { g.fillStyle = g.strokeStyle = '#000'; f('#000'); }) : f(col);
  const xs = o.xFull ? 0 : .1, xw = o.xFull ? 1 : .8;
  const P = {
    R(x, y, w, h, col) { if (w <= 0 || h <= 0) return; boja(col, c => { g.fillStyle = c; g.fillRect(x, y, w, h); }); },
    X(x, y, col) { boja(col, c => { g.fillStyle = c; g.fillRect(x + xs, y + xs, xw, xw); }); },
    E(cx, cy, rx, ry, col, top) { boja(col, c => { g.save(); if (top) { g.beginPath(); g.rect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, ry + 3); g.clip(); }
      g.beginPath(); g.ellipse(cx + .5, cy + .5, rx + .5, ry + .5, 0, 0, Math.PI * 2); g.fillStyle = c; g.fill(); g.restore(); }); },
    O(cx, cy, rx, ry, col, top) { ry = ry ?? rx; boja(col, c => { g.save(); if (top) { g.beginPath(); g.rect(cx - rx - 3, cy - ry - 3, rx * 2 + 6, ry + 4); g.clip(); }
      g.beginPath(); g.ellipse(cx + .5, cy + .5, rx, ry, 0, 0, Math.PI * 2); g.strokeStyle = c; g.lineWidth = 1; g.stroke(); g.restore(); }); },
    Oarc(cx, cy, rx, ry, col, a0, a1) { boja(col, c => { g.beginPath(); g.ellipse(cx + .5, cy + .5, rx, ry, 0, a0, a1); g.strokeStyle = c; g.lineWidth = 1; g.stroke(); }); },
    L(x0, y0, x1, y1, col, t = 1) { boja(col, c => { g.beginPath(); g.moveTo(x0 + .5, y0 + .5); g.lineTo(x1 + .5, y1 + .5); g.strokeStyle = c; g.lineWidth = t * (t === 1 ? .9 : .95); g.stroke(); }); },
    T(pts, col) { if (!pts.length) return; boja(col, c => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = c; g.fill(); }); },
    cutT(pts) { cut(() => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }); },
    cutE(cx, cy, rx, ry) { cut(() => { g.beginPath(); g.ellipse(cx + .5, cy + .5, rx + .5, ry + .5, 0, 0, Math.PI * 2); g.fill(); }); },
    lit(x, y, w, h, col = '#3a2c24') { P.R(x, y, w, h, col); }, smoke() {},
    txt(x, y, s, col) { for (const ch of s) { const base = ch.normalize('NFD')[0], gl = (GL[base] || GL[' ']).split('|'), w = gl[0].length; gl.forEach((r, yy) => [...r].forEach((v, xx) => v === '#' && P.X(x + xx, y + yy, col))); if (ch === 'Č' || ch === 'Š' || ch === 'Ž') { P.X(x, y - 2, col); P.X(x + 2, y - 2, col); P.X(x + 1, y - 1, col); } if (ch === 'Ć') P.X(x + 2, y - 2, col); x += w + 1; } }
  };
  fn(P);
  return o.plain ? A : dorada(A, D);
}
// tanak gladak obris oko oblika i cel-odsjaj gore desno, blaga sjena dolje lijevo
function dorada(A, D) {
  const W = A.width, Hh = A.height, g = A.getContext('2d');
  const mkc = () => { const c = document.createElement('canvas'); c.width = W; c.height = Hh; return c; };
  const d = .7 * D, rim = mkc(), rg = rim.getContext('2d');
  rg.drawImage(A, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#ffffff'; rg.fillRect(0, 0, W, Hh);
  rg.globalCompositeOperation = 'destination-out'; rg.drawImage(A, -d, d);
  const sh = mkc(), sg = sh.getContext('2d');
  sg.drawImage(A, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#1a1030'; sg.fillRect(0, 0, W, Hh);
  sg.globalCompositeOperation = 'destination-out'; sg.drawImage(A, d * 1.4, -d * 1.4);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .38; g.drawImage(rim, 0, 0); g.globalAlpha = .16; g.drawImage(sh, 0, 0); g.restore();
  const out = mkc(), og = out.getContext('2d'), t = .6 * D;
  for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; og.drawImage(A, Math.cos(a) * t, Math.sin(a) * t); }
  og.globalCompositeOperation = 'source-in'; og.fillStyle = '#2a2032'; og.fillRect(0, 0, W, Hh);
  og.globalCompositeOperation = 'source-over'; og.drawImage(A, 0, 0);
  return out;
}
const hi = (w, h, fn, o = {}) => { const [pl, pt] = o.pad || [0, 0]; return { c: mkHi(w, h, fn, Object.assign({}, o, { D: KD })), ox: 2 + pl, oy: 2 + pt, w, h, z: KD }; };
const maska = (w, h, fn) => mk(w, h, fn, { ol: false, shade: false });
const id = c => c;
/* ---------- MAGARAC ---------- */
function magarac(P, C, f = 0) {
  const G = C('#9d968f'), Gl = C('#bdb6ae'), Gd = C('#7d766f'), Gdd = C('#5e5853'), BEL = C('#cdc6bc'), MUZ = C('#ece6dd'), MUZd = C('#cfc7bb');
  const MANE = C('#4a423e'), HOOF = C('#3b312b'), PINK = C('#e9b3a8');
  const RED = C('#c8402e'), REDl = C('#e4643f'), REDd = C('#952b21'), YEL = C('#f3b93c'), YELd = C('#c98a1c');
  const LEA = C('#7c4a25'), LEAl = C('#a9693a'), LEAd = C('#54311a'), MET = C('#d9dde3');
  const off = [0, -2, 0, 2][f % 4];
  const leg = (x, o, c, cd) => {
    P.T([[x - 3, 30], [x + 3, 30], [x + 2, 41], [x - 1, 41]], c);
    P.E(x + o * .3, 41, 2, 1, c);
    P.L(x + o * .5, 42, x + o, 49, c, 2); P.X(x + o + 1, 45, cd);
    P.R(x + o - 1, 48, 3, 1, BEL); P.R(x + o - 1, 49, 4, 2, HOOF); P.X(x + o + 2, 49, C('#5a4c42'));
  };
  // daleke noge
  leg(17, off, Gd, Gdd); leg(43, -off, Gd, Gdd);
  // rep
  P.L(7, 21, 4, 28, Gd, 2); P.L(4, 28, 4, 35, Gd, 2); P.E(4, 38, 2, 3, MANE); P.X(3, 41, MANE); P.X(5, 41, MANE);
  // tijelo
  P.E(26, 27, 17, 9, G); P.E(11, 25, 7, 8, G); P.E(40, 27, 7, 8, G);
  P.E(26, 21, 14, 3, Gl, true); P.E(11, 20, 5, 3, Gl, true);
  P.E(27, 33, 12, 3, BEL); P.L(16, 35, 38, 35, Gd);
  for (const [x, y] of [[7, 28], [10, 31], [43, 31], [33, 34], [21, 34]]) P.X(x, y, Gd);
  // vrat
  P.T([[36, 22], [43, 10], [49, 5], [55, 9], [51, 21], [46, 32], [38, 31]], G);
  P.L(44, 10, 49, 6, Gl); P.L(53, 12, 47, 29, Gd);
  // glava: čelo, duga njuška prema dolje i naprijed
  P.T([[47, 6], [52, 1], [57, 2], [62, 8], [65, 13], [64, 17], [59, 18], [54, 14], [49, 10]], G);
  P.E(53, 9, 4, 4, G); P.L(50, 12, 55, 15, Gd); P.L(56, 3, 62, 9, Gl);
  P.E(61, 15, 3, 3, MUZ); P.L(58, 17, 63, 17, MUZd); P.X(63, 13, Gdd); P.X(64, 14, Gdd); P.L(59, 18, 62, 18, Gdd);
  P.R(55, 6, 2, 2, INK); P.X(56, 6, '#ffffff'); P.L(54, 5, 57, 5, Gdd);
  // uši, malo unatrag
  P.T([[50, 3], [44, -6], [47, -7], [53, 2]], Gd); P.R(44, -7, 3, 2, Gdd);
  P.T([[53, 2], [55, -8], [58, -7], [57, 3]], G); P.L(55, -5, 56, 1, PINK); P.R(55, -8, 3, 2, Gdd);
  // griva: kratke tvrde čuperke
  P.L(41, 20, 49, 4, MANE, 2); for (const [x, y] of [[40, 17], [41, 14], [43, 11], [45, 8], [47, 5]]) P.X(x, y, MANE); P.R(48, 1, 3, 2, MANE);
  // bliže noge
  leg(12, -off, G, Gd); leg(38, off, G, Gd);
  // pokrivač: crven, žuti rub, rombovi
  P.T([[17, 18], [35, 18], [36, 28], [34, 30], [19, 30], [17, 28]], RED);
  P.R(18, 18, 17, 2, REDl); P.R(17, 27, 19, 3, REDd);
  P.R(18, 29, 17, 1, YEL); P.L(17, 19, 17, 28, YEL); P.L(36, 19, 36, 28, YEL);
  for (const x of [21, 26, 31]) { P.X(x, 23, YEL); P.X(x - 1, 24, YEL); P.X(x + 1, 24, YEL); P.X(x, 25, YEL); }
  for (const x of [19, 23, 27, 31, 35]) P.X(x, 30, YELd);
  // sedlo: jastuk s prednjim i stražnjim lukom, kolan i stremen
  P.T([[19, 15], [22, 17], [31, 17], [33, 13], [35, 13], [35, 18], [20, 19], [18, 16]], LEA);
  P.L(22, 16, 31, 16, LEAl); P.R(33, 12, 2, 2, LEAl); P.R(18, 14, 2, 2, LEAl); P.L(20, 19, 35, 18, LEAd);
  P.R(27, 19, 2, 15, LEAd); P.X(27, 19, LEA);
  P.L(24, 19, 24, 31, LEAd); P.R(22, 31, 5, 1, MET); P.R(22, 32, 1, 2, MET); P.R(26, 32, 1, 2, MET); P.R(22, 34, 5, 1, MET);
  // oglavina i uzde do sedla
  P.L(57, 5, 59, 16, LEA); P.L(57, 12, 64, 12, LEA); P.X(58, 12, MET); P.L(52, 3, 57, 5, LEA);
  P.L(59, 16, 52, 22, LEAd); P.L(52, 22, 44, 21, LEAd); P.L(44, 21, 35, 14, LEAd);
}

/* ---------- BICIKL ZA DVOJE ---------- */
function biciklWheel(P, C, cx, cy, f) {
  const r = 13;
  P.O(cx, cy, r, r, C('#232328')); P.O(cx, cy, r - 1, r - 1, C('#34343b'));
  P.O(cx, cy, r - 2, r - 2, C('#c9a26a'));
  P.O(cx, cy, r - 3, r - 3, C('#c3c9d2')); P.O(cx, cy, r - 4, r - 4, C('#8e959f'));
  for (let k = 0; k < 12; k++) { const a = f * Math.PI / 24 + k * Math.PI / 6; P.L(cx + Math.round(Math.cos(a) * 2), cy + Math.round(Math.sin(a) * 2), cx + Math.round(Math.cos(a) * (r - 4)), cy + Math.round(Math.sin(a) * (r - 4)), C('#b4bac3')); }
  P.E(cx, cy, 2, 2, C('#6c727c')); P.X(cx, cy, C('#d9dde3'));
  P.X(cx - 6, cy - 11, '#ffffff'); P.X(cx - 7, cy - 10, '#ffffff');
}
function bicikl(P, C, f = 0) {
  const B = C('#2f6fd0'), Bl = C('#6ea4f2'), Bd = C('#1f4f9a'), K = C('#2a2a30'), Kl = C('#4a4a54'), SAD = C('#8a5530'), SADl = C('#b47a46'), MET = C('#c8ced6');
  const R = [14, 32], F = [72, 32], B1 = [30, 34], B2 = [52, 34], S1 = [27, 13], S2 = [49, 13], H = [65, 13], HB = [67, 20];
  biciklWheel(P, C, R[0], R[1], f); biciklWheel(P, C, F[0], F[1], f);
  // lanci (iza okvira)
  for (let x = 16; x < 52; x += 2) { P.X(x, 29 + Math.round((x - 16) / 36 * 1), C('#5c6068')); P.X(x, 36, C('#5c6068')); }
  // okvir: stražnje vilice, dvije sjedeće cijevi, gornja cijev, kosa cijev, donja cijev i cijev među pedalama
  const tube = (a, b, t = 2) => { P.L(a[0], a[1], b[0], b[1], B, t); };
  tube(R, [S1[0] + 1, S1[1] + 3]); tube(R, B1);
  tube(B1, S1); tube(B2, S2); tube(B1, B2);
  tube([S1[0] + 1, S1[1] + 2], [H[0], H[1] + 2]);
  tube(B1, [S2[0] - 1, S2[1] + 3]);
  tube(B2, HB);
  P.L(S1[0] + 2, S1[1] + 2, H[0] - 1, H[1] + 2, Bl); P.L(B1[0] + 1, B1[1] - 2, S2[0] - 1, S2[1] + 2, Bl);
  P.L(B1[0], B1[1] + 1, B2[0], B2[1] + 1, Bd); P.L(B2[0] + 1, B2[1] + 1, HB[0] + 1, HB[1] + 1, Bd);
  // upravljačka cijev i vilica
  P.L(H[0], H[1], HB[0], HB[1] + 1, Bd, 3); P.L(H[0] + 1, H[1], HB[0] + 1, HB[1], Bl);
  P.L(HB[0], HB[1], F[0] - 1, F[1] - 6, B, 2); P.L(F[0] - 1, F[1] - 6, F[0], F[1], B, 2);
  // pogon: prednji lančanik, stražnji, kurble i pedale
  P.O(B2[0], B2[1], 4, 4, MET); P.O(B2[0], B2[1], 3, 3, C('#7b828c')); P.E(B2[0], B2[1], 1, 1, MET);
  P.O(B1[0], B1[1], 3, 3, MET); P.E(B1[0], B1[1], 1, 1, C('#7b828c'));
  P.O(R[0], R[1], 3, 3, C('#7b828c'));
  const crank = (c, ang) => { const x = c[0] + Math.round(Math.cos(ang) * 5), y = c[1] + Math.round(Math.sin(ang) * 5); P.L(c[0], c[1], x, y, C('#9aa1ab'), 2); P.R(x - 2, y, 5, 2, K); P.R(x - 2, y, 5, 1, Kl); };
  const a = f * Math.PI / 2;
  crank(B1, a + 2); crank(B2, a + 2);
  // stražnji mjenjač
  P.R(R[0] - 1, R[1] + 3, 2, 3, C('#5c6068'));
  // sjedala i sjedeće šipke
  P.L(S1[0], S1[1], S1[0] - 1, S1[1] - 3, MET); P.L(S2[0], S2[1], S2[0] - 1, S2[1] - 3, MET);
  for (const s of [S1, S2]) { const x = s[0] - 5, y = s[1] - 5; P.T([[x, y], [x + 4, y - 1], [x + 9, y], [x + 11, y + 1], [x + 9, y + 2], [x + 1, y + 2]], SAD); P.L(x + 1, y, x + 8, y, SADl); }
  // stražnji upravljač na prednjoj sjedećoj šipki
  P.L(S2[0] - 1, S2[1] - 2, S2[0] - 5, S2[1] - 4, C('#6c727c')); P.L(S2[0] - 5, S2[1] - 4, S2[0] - 9, S2[1] - 4, C('#6c727c')); P.R(S2[0] - 11, S2[1] - 5, 3, 2, K);
  // prednji upravljač: lula naprijed i zakrivljeni volan s trakom
  P.L(H[0], H[1], H[0] + 1, H[1] - 3, C('#6c727c'), 2); P.L(H[0] + 1, H[1] - 3, H[0] + 5, H[1] - 3, C('#6c727c'));
  P.R(H[0] + 5, H[1] - 4, 2, 2, K); P.L(H[0] + 7, H[1] - 3, H[0] + 8, H[1], K); P.L(H[0] + 8, H[1], H[0] + 6, H[1] + 2, K); P.X(H[0] + 5, H[1] + 2, Kl);
  // kočnica i odbljesak na cijevi
  P.R(F[0] - 3, F[1] - 14, 3, 2, C('#7b828c')); P.X(40, 13, '#ffffff'); P.X(41, 13, '#ffffff');
}

/* ---------- AUTO: bijeli kupe ---------- */
function autoWheel(P, C, cx, cy, f) {
  P.E(cx, cy, 10, 10, C('#1b1d22')); P.O(cx, cy, 9, 9, C('#2c2e35')); P.R(cx - 4, cy - 10, 5, 1, C('#4a4c55'));
  P.E(cx, cy, 7, 7, C('#2a2d34'));
  P.R(cx + 2, cy - 6, 3, 4, C('#c8302a'));
  for (let k = 0; k < 5; k++) { const a = f * Math.PI / 10 + k * 2 * Math.PI / 5;
    for (const d of [-.16, .16]) { const c = Math.cos(a + d), s = Math.sin(a + d); P.L(cx + Math.round(c * 2), cy + Math.round(s * 2), cx + Math.round(c * 6.6), cy + Math.round(s * 6.6), C('#e4e8ed')); } }
  P.O(cx, cy, 7, 7, C('#cfd5dc')); P.X(cx - 3, cy - 7, '#ffffff'); P.X(cx - 4, cy - 6, '#ffffff'); P.X(cx + 4, cy + 6, C('#7d8692'));
  P.E(cx, cy, 2, 2, C('#c9ced6')); P.X(cx, cy, C('#6f7884'));
}
const A_P1 = [[22, 14], [33, 9], [41, 8], [41, 14]], A_P2 = [[44, 7], [60, 7], [69, 10], [82, 15], [44, 15]];
function auto(P, C, f = 0, dio = 'sve') {   // dio: 'sve', 'karoserija' (bez kotača, lukovi izrezani) ili 'kotaci'
  const W0 = '#ffffff', W1 = C('#f3f6f9'), W2 = C('#e4e9ef'), W3 = C('#cdd5de'), W4 = C('#b2bdc8'), W5 = C('#94a0ad'), LN = C('#b9c3ce'), K = C('#1c1f25'), K2 = C('#2e323a');
  const GL1 = C('#2e3846'), GL2 = C('#46546a'), GL3 = C('#8ea4bc');
  if (dio !== 'kotaci') {
  const OB = [[2, 33], [1, 29], [1, 21], [3, 17], [9, 15], [15, 14], [31, 7], [46, 4], [60, 4], [72, 7], [89, 15], [111, 17], [122, 19], [128, 22], [130, 26], [130, 31], [126, 34], [4, 35]];
  P.T(OB, W1);
  P.T([[1, 24], [130, 24], [130, 31], [126, 34], [4, 35], [2, 33], [1, 29]], W2);
  P.R(1, 28, 130, 3, W3); P.R(2, 31, 128, 2, W4); P.R(3, 33, 124, 1, W5);
  // rame i odsjaji odozgo
  P.L(9, 16, 16, 15, W0); P.L(88, 16, 111, 18, W0); P.L(111, 18, 122, 20, W0);
  P.R(3, 19, 125, 1, W0); P.L(3, 17, 9, 15, W0); P.R(4, 16, 6, 1, C('#e8edf2')); P.R(3, 20, 126, 1, C('#d9e0e8')); P.L(2, 24, 128, 24, LN);
  P.L(46, 5, 60, 5, W0); P.L(32, 8, 45, 5, W0);
  // stakla: malo stražnje i veliko bočno, koso vjetrobransko
  P.T([[18, 15], [32, 9], [46, 6], [60, 6], [70, 9], [85, 16]], K);
  if (dio === 'van') { P.cutT(A_P1); P.cutT(A_P2); } else {
  P.T(A_P1, GL1); P.T(A_P2, GL1);
  P.R(34, 9, 7, 1, GL2); P.R(45, 8, 15, 1, GL2); P.L(52, 14, 57, 8, GL3); P.L(54, 14, 59, 8, C('#6b819a')); P.L(66, 14, 68, 11, GL3); P.L(28, 13, 31, 11, C('#6b819a')); }
  P.L(42, 8, 43, 15, K2, 2); P.R(18, 15, 68, 1, K);
  // retrovizor
  P.T([[84, 13], [89, 12], [90, 15], [85, 16]], W2); P.L(84, 13, 89, 12, W0); P.X(85, 16, K2);
  // oblikovani bok: udubljenje koje se diže prema straga
  P.L(94, 28, 40, 25, W3); P.L(94, 27, 40, 24, W0); P.L(40, 25, 20, 23, LN);
  // vrata, kvaka, prag
  P.L(44, 16, 46, 31, LN); P.L(84, 17, 85, 31, LN); P.R(54, 19, 5, 1, C('#8b95a1')); P.R(54, 18, 5, 1, W0);
  P.R(36, 31, 58, 2, K2); P.R(36, 33, 58, 1, K);
  // naprijed: tanko svjetlo, otvor za zrak, usna
  P.T([[112, 20], [124, 21], [128, 23], [119, 24]], C('#d6e4ef')); P.L(113, 20, 124, 21, '#ffffff'); P.L(117, 23, 127, 23, C('#8fa1b3')); P.R(122, 22, 4, 1, '#ffffff'); P.R(113, 21, 2, 1, C('#f2a33a'));
  P.T([[115, 28], [129, 27], [129, 31], [118, 31]], K); P.L(117, 29, 128, 28, K2); P.L(118, 30, 128, 30, K2);
  P.R(112, 33, 16, 1, K2); P.L(110, 26, 129, 25, LN);
  // straga: tanko svjetlo, difuzor, ispuh
  P.R(1, 20, 9, 2, C('#c8302a')); P.R(1, 20, 4, 1, C('#ff6a52')); P.R(10, 21, 4, 1, C('#a4231f'));
  P.R(2, 30, 14, 3, K2); P.R(3, 33, 12, 1, K); P.R(6, 31, 4, 2, C('#9aa2ad')); P.X(6, 31, '#ffffff');
  }
  // lukovi i kotači
  for (const cx of [26, 106]) {
    if (dio === 'sve' || dio === 'van') { P.E(cx, 31, 11, 11, C('#0e0f12'), true); P.R(cx - 11, 31, 23, 4, C('#0e0f12')); }
    if (dio === 'kotaci') { P.E(cx, 30, 12, 12, C('#0e0f12'), true); P.R(cx - 12, 30, 25, 4, C('#0e0f12')); }
    if (dio === 'karoserija' && P.cut) { P.cut(cx, 31, 11, 11, true); P.cutR(cx - 11, 31, 23, 6); }
    if (dio !== 'kotaci') { P.Oarc(cx, 31, 12, 12, W0, Math.PI * 1.06, Math.PI * 1.5); P.Oarc(cx, 31, 12, 12, C('#d0d8e1'), Math.PI * 1.5, Math.PI * 1.94); }
    if (dio !== 'karoserija') autoWheel(P, C, cx, 31, f);
  }
}

/* ---------- MOTOR: plavi sportski ---------- */
function motorWheel(P, C, cx, cy, f, front) {
  P.E(cx, cy, 12, 12, C('#1b1b21')); P.O(cx, cy, 11, 11, C('#2c2c34')); P.R(cx - 5, cy - 12, 6, 1, C('#4a4a54'));
  P.E(cx, cy, 9, 9, C('#18181e')); P.O(cx, cy, 9, 9, C('#2f62d6')); P.O(cx, cy, 8, 8, C('#22242c'));
  for (let k = 0; k < 5; k++) { const a = f * Math.PI / 10 + k * 2 * Math.PI / 5; P.L(cx + Math.round(Math.cos(a) * 2), cy + Math.round(Math.sin(a) * 2), cx + Math.round(Math.cos(a) * 8), cy + Math.round(Math.sin(a) * 8), C('#3c3e48'), 2); }
  P.O(cx, cy, 5, 5, C('#c8cdd5')); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; P.X(cx + Math.round(Math.cos(a) * 5), cy + Math.round(Math.sin(a) * 5), C('#8a909a')); }
  P.E(cx, cy, 2, 2, C('#9aa0aa')); P.X(cx, cy, C('#5a5f6a'));
  if (front) { P.R(cx + 3, cy - 7, 3, 4, C('#d4a432')); P.X(cx + 3, cy - 7, C('#f6d06a')); }
  P.X(cx - 5, cy - 10, '#ffffff');
}
function motor(P, C, f = 0) {
  const B = C('#2f62d6'), Bl = C('#5c8cf0'), Bll = C('#a4c2ff'), Bd = C('#1e3f9c'), Bdd = C('#15296a'), K = C('#1e1f26'), Kl = C('#3a3b45'), MET = C('#c3c9d1'), METd = C('#7f8690'), GOLD = C('#d4a432'), GOLDl = C('#f6d06a');
  const RW = [16, 40], FW = [76, 40];
  // stražnji kotač, blatobran iznad njega i viljuška
  motorWheel(P, C, RW[0], RW[1], f, false);
  P.Oarc(RW[0], RW[1], 13, 13, K, -2.6, -1.2);
  P.T([[16, 38], [40, 34], [41, 38], [17, 42]], C('#5d636d')); P.L(17, 39, 39, 35, C('#9aa0aa'));
  // motor
  P.T([[36, 30], [56, 28], [59, 41], [53, 46], [39, 46], [35, 39]], K);
  for (const y of [32, 35, 38]) P.R(40, y, 13, 1, Kl);
  P.E(46, 42, 3, 3, C('#9aa0aa')); P.E(46, 42, 1, 1, C('#5a5f6a')); P.L(53, 45, 59, 42, METd, 2);
  // kratki ispuh koso prema straga
  P.L(44, 45, 34, 41, METd, 2); P.T([[34, 38], [22, 33], [20, 36], [32, 42]], MET); P.L(23, 33, 33, 38, '#ffffff'); P.T([[22, 33], [19, 32], [18, 35], [20, 36]], C('#3c4048'));
  // rep koji se diže, stražnje svjetlo
  P.T([[6, 18], [11, 16], [24, 20], [36, 23], [37, 27], [24, 26], [11, 22]], B);
  P.L(7, 18, 11, 17, Bll); P.L(12, 17, 24, 20, Bl); P.L(11, 22, 24, 26, Bd); P.L(24, 26, 36, 27, Bd);
  P.R(4, 18, 3, 3, C('#c8302a')); P.X(4, 18, C('#ff6a52')); P.L(12, 23, 18, 30, K); P.R(16, 29, 4, 2, C('#4a4f58'));
  // sjedala: povišeno stražnje i niže vozačevo
  P.T([[13, 16], [24, 18], [27, 20], [15, 18]], K); P.L(14, 16, 23, 18, Kl);
  P.T([[30, 22], [44, 24], [46, 27], [34, 26]], K); P.L(31, 22, 43, 24, Kl);
  // spremnik
  P.T([[44, 22], [51, 16], [60, 16], [64, 21], [61, 27], [47, 27]], B); P.L(46, 21, 51, 17, Bll); P.L(52, 16, 59, 16, Bll); P.L(52, 17, 60, 17, Bl); P.L(48, 26, 60, 26, Bd);
  // oplata: gornji dio svjetliji, oštar nos, crni otvori
  P.T([[60, 18], [68, 12], [76, 12], [84, 18], [85, 24], [80, 29], [73, 36], [62, 41], [52, 42], [50, 36], [57, 29], [62, 24]], B);
  P.T([[68, 12], [76, 12], [84, 18], [85, 21], [74, 19], [64, 21]], Bl); P.L(69, 12, 76, 12, Bll); P.L(76, 13, 83, 18, Bll);
  P.T([[57, 29], [80, 29], [73, 36], [62, 41], [52, 42], [50, 36]], Bd); P.L(52, 41, 62, 40, Bdd); P.L(62, 40, 73, 35, Bdd);
  P.T([[62, 25], [74, 22], [72, 25], [61, 28]], K); P.T([[64, 31], [76, 29], [73, 32], [62, 34]], K); P.L(66, 26, 78, 24, Bll); P.L(54, 37, 72, 33, '#ffffff'); P.L(55, 38, 71, 34, C('#d6e2ff'));
  // vjetrobran, svjetlo, retrovizor, upravljač
  P.T([[66, 13], [68, 4], [73, 3], [77, 12]], C('#8fb1d6')); P.L(70, 5, 72, 11, C('#d6e6f8')); P.L(68, 4, 73, 3, C('#5e7fa6'));
  P.T([[78, 18], [84, 20], [85, 22], [79, 21]], C('#eaf3ff')); P.X(84, 21, '#ffffff');
  P.R(66, 9, 3, 2, K); P.L(67, 11, 68, 13, K); P.L(61, 16, 66, 17, K, 2);
  // zlatna viljuška, prednji kotač i blatobran
  P.L(73, 16, 76, 40, GOLD, 3); P.L(74, 16, 77, 40, GOLDl); P.R(72, 15, 4, 3, METd);
  motorWheel(P, C, FW[0], FW[1], f, true);
  P.T([[67, 30], [76, 26], [85, 30], [83, 31], [76, 28], [69, 31]], B); P.L(70, 29, 76, 27, Bl);
  // papučice
  P.R(38, 40, 4, 2, K); P.R(22, 30, 3, 2, K);
}

/* ---------- HELIKOPTER: crveni civilni ---------- */
const H_B = [[110, 19], [121, 17], [133, 24], [134, 33], [127, 39], [112, 39]], H_S = [[93, 22], [105, 21], [105, 29], [94, 29]];
function helikopter(P, C, f = 0, dio = 'sve') {
  const R = C('#d8342c'), Rl = C('#f05a48'), Rll = C('#ff8a70'), Rd = C('#a52520'), Rdd = C('#7a1a17'), W = '#ffffff', Wd = C('#e2e6ec');
  const GL1 = C('#5f90bb'), GL2 = C('#9fd0ee'), GL3 = C('#d6eefb'), FR = C('#3c4654'), K = C('#24262e'), Kl = C('#454852'), MET = C('#cfd4db'), METd = C('#8d949e');
  // dalja skija
  P.L(80, 50, 126, 50, METd, 2); P.L(94, 44, 92, 50, METd, 2); P.L(114, 44, 116, 50, METd, 2);
  // repna greda
  P.T([[82, 21], [16, 25], [16, 30], [82, 37]], R); P.L(82, 22, 16, 25, Rl); P.L(16, 29, 82, 36, Rd);
  P.L(80, 30, 18, 28, W, 2);
  // repni stabilizator i peraja
  P.T([[24, 29], [36, 29], [34, 31], [22, 31]], Rd); P.L(23, 29, 35, 29, Rl);
  P.T([[11, 31], [6, 9], [13, 8], [20, 27]], R); P.L(7, 9, 12, 8, Rll); P.L(6, 10, 11, 30, Rl); P.T([[6, 9], [13, 8], [14, 12], [7, 13]], W);
  // repni rotor
  const tr = f * Math.PI / 3;
  for (const d of [0, Math.PI / 2]) { const c = Math.cos(tr + d), s = Math.sin(tr + d); P.L(12 - Math.round(c * 7), 20 - Math.round(s * 7), 12 + Math.round(c * 7), 20 + Math.round(s * 7), C('#5a5f6a'), 2);
    P.X(12 + Math.round(c * 7), 20 + Math.round(s * 7), W); P.X(12 - Math.round(c * 7), 20 - Math.round(s * 7), W); }
  P.E(12, 20, 2, 2, Kl); P.X(12, 20, MET);
  // kabina
  P.E(104, 31, 28, 14, R); P.T([[82, 21], [100, 17], [100, 44], [84, 40]], R);
  P.E(106, 22, 22, 4, Rl, true); P.L(90, 18, 116, 18, Rll);
  P.E(104, 41, 24, 4, Rd); P.R(84, 40, 40, 2, Rdd);
  // bijela traka
  P.T([[82, 32], [104, 34], [124, 37], [128, 40], [104, 38], [82, 35]], W); P.L(84, 35, 124, 39, Wd);
  // poklopac motora, ispuh, usis
  P.T([[86, 18], [92, 12], [112, 12], [116, 18]], R); P.L(92, 12, 112, 12, Rll); P.L(93, 13, 112, 13, Rl);
  P.R(96, 14, 8, 3, K); for (let x = 97; x < 104; x += 2) P.X(x, 15, Kl);
  P.T([[84, 15], [88, 14], [89, 18], [84, 18]], METd); P.R(82, 15, 2, 3, K);
  // nosni balon
  P.E(122, 29, 14, 13, FR); P.T([[108, 18], [122, 16], [135, 24], [136, 34], [128, 41], [110, 41]], FR);
  if (dio === 'van') { P.cutE(123, 29, 12, 11); P.cutT(H_B); } else {
  P.E(123, 29, 12, 11, GL1); P.T(H_B, GL1);
  P.T([[113, 20], [121, 18], [131, 24], [132, 28], [114, 28]], GL2); P.L(118, 19, 126, 21, GL3); P.L(124, 22, 129, 26, GL3); P.X(117, 20, W); P.X(118, 20, W); }
  P.L(111, 18, 112, 40, FR, 2); P.L(122, 17, 122, 40, FR);
  // bočni prozor i vrata
  P.T([[92, 21], [106, 20], [106, 30], [93, 30]], FR); if (dio === 'van') P.cutT(H_S); else { P.T(H_S, GL1); P.T([[94, 22], [104, 22], [104, 25], [95, 25]], GL2); P.L(96, 28, 100, 23, GL3); }
  P.L(90, 20, 91, 39, Rdd); P.L(108, 19, 108, 39, Rdd); P.R(102, 32, 3, 1, Rdd);
  // svjetla
  P.R(100, 9, 2, 1, C('#ff3a2a')); P.X(130, 41, C('#7affa0'));
  // osovina i glavni rotor
  P.R(100, 7, 3, 5, METd); P.R(97, 6, 9, 2, K); P.R(98, 5, 7, 1, Kl);
  const bl = f % 2 ? 4 : 0;
  P.L(100, 6, 24 + bl, 7, K, 2); P.L(102, 6, 162 - bl, 5, K, 2); P.L(30 + bl, 6, 98, 5, Kl); P.L(104, 5, 156 - bl, 4, Kl);
  P.R(24 + bl, 6, 5, 2, C('#e04a3a')); P.R(157 - bl, 4, 5, 2, C('#e04a3a'));
  // bliža skija
  P.L(96, 42, 93, 53, MET, 2); P.L(116, 42, 119, 53, MET, 2);
  P.L(78, 53, 128, 53, MET, 2); P.L(128, 53, 132, 51, MET, 2); P.L(78, 54, 128, 54, METd); P.X(133, 50, MET);
}

/* ---------- MLAŽNJAK ZA DVOJE ---------- */
const J_C = [[102, 18], [109, 12], [118, 9], [131, 10], [139, 15], [141, 18]];
function mlaznjak(P, C, f = 0, gear = true, dio = 'sve') {
  const W0 = '#ffffff', W1 = C('#f4f6fa'), W2 = C('#dfe4eb'), W3 = C('#c3cbd6'), W4 = C('#a4aebc'), B = C('#2f62c8'), Bl = C('#5a8ae8'), Bd = C('#1f468f'), GD = C('#e3b341'), K = C('#22232c'), Kl = C('#3c3e48');
  const GL1 = C('#5f8fb8'), GL2 = C('#9fd0ee'), GL3 = C('#dff3fb'), FR = C('#5f7f9a');
  // dalje krilo i stajni trap
  P.T([[64, 28], [80, 28], [64, 21], [56, 21]], W3);
  if (gear) { P.L(70, 32, 70, 43, C('#7a7f89'), 2); P.E(70, 46, 4, 4, K); P.E(70, 46, 2, 2, C('#6c717b')); }
  // vodoravni stabilizator (daleki), peraja
  P.T([[8, 24], [18, 24], [10, 19], [5, 19]], W3);
  P.T([[12, 21], [5, 1], [15, 1], [34, 19]], B); P.L(6, 1, 14, 1, Bl); P.L(6, 2, 13, 19, Bl);
  P.L(9, 8, 21, 8, GD); P.L(10, 11, 24, 11, GD); P.L(14, 1, 33, 19, Bd);
  // trup: dublji ispod kabine, dugi šiljasti nos
  P.T([[8, 21], [22, 19], [60, 18], [92, 16], [142, 16], [152, 20], [162, 24], [169, 27], [162, 29], [150, 32], [130, 35], [100, 36], [70, 34], [40, 32], [22, 31], [8, 30]], W1);
  P.T([[8, 27], [169, 27], [162, 29], [150, 32], [130, 35], [100, 36], [70, 34], [40, 32], [22, 31], [8, 30]], W2);
  P.L(22, 19, 60, 18, W0); P.L(60, 18, 98, 16, W0); P.L(143, 17, 152, 20, W0); P.L(152, 20, 162, 24, W0);
  P.L(22, 31, 70, 34, W3); P.L(70, 34, 100, 36, W3); P.L(100, 36, 130, 35, W4); P.L(130, 35, 150, 32, W4);
  // traka plava i zlatna
  P.L(10, 25, 162, 27, B, 2); P.L(12, 27, 158, 28, GD);
  // nos
  P.T([[160, 25], [170, 27], [161, 29]], K); P.L(161, 26, 168, 27, Kl); P.L(170, 27, 174, 27, K);
  // usis zraka ispod kabine
  P.T([[92, 21], [104, 20], [107, 26], [105, 32], [94, 32]], W3); P.T([[94, 22], [103, 22], [105, 26], [103, 30], [95, 30]], K); P.L(95, 23, 102, 23, C('#55585f')); P.L(91, 21, 92, 32, W4);
  // ispuh
  P.R(2, 21, 7, 10, C('#5a5f6a')); P.R(2, 23, 3, 6, K); P.R(5, 21, 4, 1, C('#8a8f99'));
  // linije ploča
  for (const x of [36, 58, 84, 146]) P.L(x, 19, x, x < 90 ? 32 : 31, W3);
  // krilo (bliže)
  P.T([[62, 29], [88, 29], [56, 42], [44, 42]], W1); P.L(62, 29, 44, 42, W0); P.L(88, 29, 56, 42, W3); P.R(44, 42, 13, 1, W4);
  P.T([[46, 40], [58, 40], [56, 42], [44, 42]], W2); P.X(45, 41, f % 2 ? C('#ff3a2a') : C('#7a1a14'));
  // stabilizator (bliži)
  P.T([[10, 28], [2, 35], [13, 35], [26, 29]], W1); P.L(2, 35, 13, 35, W4); P.L(10, 28, 2, 35, W0);
  // kabina: dva sjedala u nizu
  P.T([[100, 18], [108, 11], [118, 8], [132, 9], [140, 14], [143, 19]], FR);
  if (dio === 'van') P.cutT(J_C); else {
  P.T(J_C, GL1);
  P.T([[106, 16], [111, 12], [118, 10], [130, 11], [136, 14], [124, 15]], GL2); P.L(112, 12, 124, 10, GL3); P.X(132, 12, W0); P.X(133, 13, W0); }
  P.L(118, 9, 117, 18, FR, 2); P.L(132, 9, 134, 18, FR); P.R(100, 18, 44, 1, K);
  // stajni trap (bliži)
  if (gear) {
    P.L(146, 31, 146, 43, C('#8a8f99'), 2); P.E(146, 46, 3, 3, K); P.E(146, 46, 1, 1, C('#8a8f99'));
    P.L(74, 33, 74, 43, C('#8a8f99'), 2); P.L(75, 33, 75, 43, C('#6a6f79')); P.E(74, 46, 4, 4, K); P.E(74, 46, 2, 2, C('#8a8f99')); P.R(76, 33, 5, 6, W3);
  }
}


/* unutrašnjost iza likova i staklo preko njih */
const IN1 = '#e3edf4', IN2 = '#cddbe6', SEAT = '#a9b9c6';
function autoUnutra(P) { P.T(A_P1, IN1); P.T(A_P2, IN1); P.R(22, 12, 61, 3, IN2); P.R(30, 9, 2, 6, SEAT); P.R(50, 8, 2, 7, SEAT); P.T([[70, 12], [78, 12], [81, 15], [70, 15]], '#8fa0ad'); }
function autoStaklo(P) { P.T(A_P1, '#f6fcff'); P.T(A_P2, '#f6fcff'); P.L(26, 13, 30, 10, '#ffffff'); P.L(64, 14, 68, 9, '#ffffff'); P.L(66, 14, 70, 9, '#ffffff'); }
const PLAVO = '#6f9cc4', PLAVOs = '#bfe2f6';
function heliUnutra(P) { P.E(123, 29, 12, 11, PLAVO); P.T(H_B, PLAVO); P.T(H_S, PLAVO); P.R(94, 23, 2, 7, '#4f7aa3'); P.R(113, 22, 2, 16, '#4f7aa3'); P.T([[126, 34], [133, 31], [132, 37], [126, 38]], '#45627e'); }
function heliStaklo(P) { P.E(123, 29, 12, 11, PLAVOs); P.T(H_B, PLAVOs); P.T(H_S, PLAVOs); P.L(118, 19, 126, 21, '#ffffff'); P.L(124, 22, 129, 26, '#ffffff'); P.L(96, 28, 100, 23, '#ffffff'); }
function jetUnutra(P) { P.T(J_C, PLAVO); P.R(105, 12, 2, 6, '#4f7aa3'); P.R(120, 11, 2, 7, '#4f7aa3'); P.T([[134, 13], [139, 16], [140, 18], [134, 18]], '#45627e'); }
function jetStaklo(P) { P.T(J_C, PLAVOs); P.L(112, 12, 124, 10, '#ffffff'); P.X(132, 12, '#ffffff'); P.X(133, 13, '#ffffff'); }

/* ---------- vozila za scenu: oblik i mjere kao na crtežu, rs = veličina likova u tom vozilu ---------- */
const kl = () => 'h' + KD;
/* vozilo u mjerilu sc (crta se manje, sve mjere ostaju u njegovim pikselima), a likovi ostaju iste veličine: rs se dijeli s sc.
   Sličica dobije mjeru po smanjenom vozilu i likovima iznad njega. */
function skalaV(V, sc, rsAbs) {
  const vis = h => (V.G - h[1]) * sc + 24.5 * rsAbs, hs = [V.hipP, V.hipJ].filter(Boolean);
  return Object.assign(V, { sc, rs: rsAbs / sc, tile: [Math.ceil((V.span[1] - V.span[0]) * sc + 16), Math.ceil(Math.max(V.G * sc, ...hs.map(vis)) + 6)] });
}
const auto_ = () => spr('hibA' + kl(), () => ({ ax: 66, G: 41, hipP: [37, 16], hipJ: [56, 16], rs: .4, ride: 'between', arm: 'fwd', span: [0, 132], glassA: .34, tile: [140, 46],
  clip: () => spr('hibAc', () => maska(132, 42, P => { P.T([[21, 15], [33, 8], [42, 7], [42, 15]], '#fff'); P.T([[43, 6], [60, 6], [70, 10], [83, 16], [43, 16]], '#fff'); })),
  build: f => ({ back: spr('hibAi' + kl(), () => hi(132, 42, autoUnutra, { plain: true })), front: spr('hibAf' + kl() + (f % 4), () => hi(132, 42, P => auto(P, id, f % 4, 'van'))), glass: spr('hibAg' + kl(), () => hi(132, 42, autoStaklo, { plain: true })) }) }));
const heli_ = () => spr('hibH' + kl(), () => ({ ax: 104, mid: 104, G: 55, hipP: [98, 32], hipJ: [127, 33], rs: .45, ride: 'between', fly: true, span: [0, 164], glassA: .45, tile: [172, 62],
  clip: () => spr('hibHc', () => maska(164, 56, P => { P.E(123, 29, 13, 12, '#fff'); P.T([[109, 18], [121, 16], [134, 23], [135, 34], [128, 40], [111, 40]], '#fff'); P.T([[92, 21], [106, 20], [106, 30], [93, 30]], '#fff'); })),
  build: f => ({ back: spr('hibHi' + kl(), () => hi(164, 56, heliUnutra, { plain: true })), front: spr('hibHf' + kl() + (f % 4), () => hi(164, 56, P => helikopter(P, id, f % 4, 'van'))), glass: spr('hibHg' + kl(), () => hi(164, 56, heliStaklo, { plain: true })) }) }));
const jet_ = () => spr('hibJ' + kl(), () => ({ ax: 90, G: 50, hipP: [111, 20], hipJ: [126, 20], rs: .42, ride: 'between', fly: true, helmet: true, span: [0, 176], glassA: .45, tile: [184, 58],
  clip: () => spr('hibJc', () => maska(176, 51, P => P.T([[101, 19], [109, 11], [118, 8], [131, 9], [140, 15], [142, 19]], '#fff'))),
  build: (f, gear) => ({ back: spr('hibJi' + kl(), () => hi(176, 51, jetUnutra, { plain: true })), front: spr(`hibJf${kl()}${f % 2}${gear ? 1 : 0}`, () => hi(176, 51, P => mlaznjak(P, id, f % 2, gear, 'van'))), glass: spr('hibJg' + kl(), () => hi(176, 51, jetStaklo, { plain: true })) }) }));
const moto_ = () => spr('hibM' + kl(), () => skalaV({ ax: 45, G: 52, hipP: [17, 17], hipJ: [45, 23], lean: { p: 0, j: .3 }, grip: { j: [61, 16] }, noge: 1.4, pIznad: true, ride: 'after', helmet: true, span: [0, 90],
  build: f => ({ back: spr('hibMf' + kl() + (f % 4), () => hi(90, 53, P => motor(P, id, f % 4))), front: null }) }, .72, 1.85));
const bike_ = () => spr('hibB' + kl(), () => skalaV({ ax: 43, G: 45, hipP: [23, 8], hipJ: [54, 8], pedal: [[30, 34], [52, 34]], lean: { p: .1, j: .3 }, grip: { p: [39, 8], j: [70, 9] }, ride: 'after', span: [0, 86],
  build: f => ({ back: spr('hibBf' + kl() + (f % 4), () => hi(86, 46, P => bicikl(P, id, f % 4))), front: null }) }, .62, 1.5));
const donkey_ = () => spr('hibD' + kl(), () => ({ ax: 30, G: 51, hipP: [27, 16], rs: 1.7, jx: 82, rope: [62, 13], span: [0, 66], tile: [80, 80],
  build: f => ({ back: spr('hibDf' + kl() + (f % 4), () => hi(64, 52, P => magarac(P, id, f % 4), { pad: [0, 9, 0, 0] })), front: null }) }));

/* lik nagnut naprijed (ang u radijanima, oko kuka); isto kao drawHi kad je ang 0 */
function drawHiNagib(g, s, x, y, P, ang, clipFn, noge, who) {
  if (!ang && !clipFn && !noge) return drawHi(g, s, x, y, P);
  const m = g.getTransform(), lx = Math.round(x) + s.mx + .5, ly = Math.round(y) + s.my + 1;
  const ax = m.a * lx + m.c * ly + m.e, ay = m.b * lx + m.d * ly + m.f;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.translate(ax, ay); g.rotate(ang || 0);
  if (clipFn) { g.beginPath(); clipFn(g, P); g.clip(); }   // oblik u pikselima velikog lika puta P, ishodište u kuku
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  if (!noge) g.drawImage(s.sh, s.sx, s.sy, s.W, s.H, -(s.ax + .5) * P, -(s.ay + 1) * P, s.W * P, s.H * P);
  else {
    // tri trake: sve do koljena kako jest, potkoljenica izdužena 'noge' puta, cipela ispod nje u pravoj veličini
    const y0 = 3, y1 = who === 'j' ? 11 : 9, r0 = s.ay + 1 + y0, r1 = s.ay + 1 + y1, X = -(s.ax + .5) * P, dl = (y1 - y0) * (noge - 1);
    g.drawImage(s.sh, s.sx, s.sy, s.W, r0, X, -(s.ay + 1) * P, s.W * P, r0 * P);
    g.drawImage(s.sh, s.sx, s.sy + r0, s.W, r1 - r0, X, y0 * P - .3, s.W * P, (r1 - r0) * noge * P + .6);
    g.drawImage(s.sh, s.sx, s.sy + r1, s.W, s.H - r1, X, (y1 + dl) * P, s.W * P, (s.H - r1) * P);
  }
  g.restore();
}
/* boje i dijelovi lika uzeti sa same sličice (veliki lik, sjedeći): hlače/halja, svjetlija i tamnija nijansa, koža, obris i cipela */
const DIO = new Map();
function dijeloviLika(s, who) {
  const k = (s.sh.__nb || (s.sh.__nb = Math.random().toString(36).slice(2))) + s.sx + ',' + s.sy;
  if (DIO.has(k)) return DIO.get(k);
  const c = document.createElement('canvas'); c.width = s.W; c.height = s.H; const g = c.getContext('2d');
  g.drawImage(s.sh, s.sx, s.sy, s.W, s.H, 0, 0, s.W, s.H);
  const d = g.getImageData(0, 0, s.W, s.H).data, hex = (x, y) => { const i = ((s.ay + y) * s.W + s.ax + x) * 4; return d[i + 3] > 128 ? '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('') : null; };
  // najčešća boja u bedru (ispred kuka) je boja hlača ili halje
  const cnt = {}; for (let y = -3; y <= 3; y++) for (let x = 5; x <= 13; x++) { const h = hex(x, y); if (h) cnt[h] = (cnt[h] || 0) + 1; }
  const base = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || (who === 'j' ? '#efe9de' : '#3b5b8c');
  const lum = h => { const n = parseInt(h.slice(1), 16); return (n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11; };
  const dist = (a, b) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); return Math.abs((A >> 16) - (B >> 16)) + Math.abs(((A >> 8) & 255) - ((B >> 8) & 255)) + Math.abs((A & 255) - (B & 255)); };
  const sl = Object.keys(cnt).filter(h => h !== base && dist(h, base) < 120);
  const hi = sl.filter(h => lum(h) > lum(base)).sort((a, b) => cnt[b] - cnt[a])[0] || shade(base, .25);
  const lo = sl.filter(h => lum(h) < lum(base)).sort((a, b) => cnt[b] - cnt[a])[0] || shade(base, -.25);
  // koža: šaka ispred prsa
  let koza = null; for (let y = -15; y <= -9 && !koza; y++) for (let x = 20; x >= 13 && !koza; x--) { const h = hex(x, y); if (h && lum(h) > 120 && parseInt(h.slice(1, 3), 16) > parseInt(h.slice(5, 7), 16) + 25) koza = h; }
  // rukav: boja podlaktice malo iza šake
  let rukav = null; for (let x = 12; x >= 8 && !rukav; x--) { const h = hex(x, -12); if (h && dist(h, '#231a26') > 80) rukav = h; }
  // cipela: izrezak dna sličice ispred kuka (od gležnja do potplata)
  const y0 = who === 'j' ? 11 : 9, sx0 = 4, sw = 18, sh0 = 18 - y0;
  const cip = document.createElement('canvas'); cip.width = sw; cip.height = sh0; cip.getContext('2d').drawImage(c, s.ax + sx0, s.ay + y0, sw, sh0, 0, 0, sw, sh0);
  const r = { base, hi, lo, koza: koza || '#f2c6a0', rukav: rukav || koza || '#f2c6a0', obris: '#231a26', cip, cipO: [sx0, y0], gleznja: [11, 10], tlo: [13, 16.5] };
  DIO.set(k, r); return r;
}
/* šaka sa sličice (sjedeći, ruke naprijed), u pikselima velikog lika od kuka */
const SAKA = { p: [18.5, -11.5], j: [17, -13] };
/* oba lika na vozilu; na motoru se suvozač (hodočasnik) crta preko vozača da mu se vidi lice */
function oba(g, pS, jS, V, Z, f, faza) {
  const d = (s, w) => { if (!s) return; const h = w === 'p' ? V.hipP : V.hipJ, o = w === 'p' ? HIP_P : HIP_J; jahac(g, s, h[0] - o[0], h[1] - o[1], riderP(Z, V.rs, s), V, w, f, faza); };
  if (V.pIznad) { d(jS, 'j'); d(pS, 'p'); } else { d(pS, 'p'); d(jS, 'j'); }
}
/* produžena podlaktica od šake na sličici do ručke upravljača (k = piksela vozila po pikselu velikog lika) */
function rukaDo(g, D, od, ruc, k) {
  const L = Math.hypot(ruc[0] - od[0], ruc[1] - od[1]); if (L < .6) return;
  const w = 4.2 * k, o = 1 * k;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = D.obris; g.lineWidth = w + 2 * o; g.beginPath(); g.moveTo(od[0], od[1]); g.lineTo(ruc[0], ruc[1]); g.stroke();
  g.strokeStyle = D.rukav; g.lineWidth = w; g.beginPath(); g.moveTo(od[0], od[1]); g.lineTo(ruc[0], ruc[1]); g.stroke();
  g.fillStyle = D.obris; g.beginPath(); g.arc(ruc[0], ruc[1], 2.6 * k + o, 0, Math.PI * 2); g.fill();
  g.fillStyle = D.koza; g.beginPath(); g.arc(ruc[0], ruc[1], 2.6 * k, 0, Math.PI * 2); g.fill();
  g.restore();
}
/* noga na biciklu: bedro i potkoljenica s obrisom, svjetlijim rubom i sjenom, a stopalo je prava cipela s lika */
function nogaCrtaj(g, D, H, K, A, ped, k, far) {
  const wT = 9.6 * k, wS = 7.6 * k, o = 1 * k;
  g.save();
  if (far) g.filter = 'brightness(0.72)';
  // cipela: točka potplata pod prednjim dijelom stopala ide na pedalu
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(D.cip, ped[0] - (D.tlo[0] - D.cipO[0]) * k, ped[1] - (D.tlo[1] - D.cipO[1]) * k, D.cip.width * k, D.cip.height * k);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const seg = (a, b, w) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineWidth = w; g.stroke(); };
  g.strokeStyle = D.obris; seg(K, A, wS + 2 * o); seg(H, K, wT + 2 * o);
  g.strokeStyle = D.base; seg(K, A, wS); seg(H, K, wT);
  // svjetliji rub s gornje i prednje strane, sjena sa stražnje i donje
  const pom = (a, b, d) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; return [[a[0] + nx * d, a[1] + ny * d], [b[0] + nx * d, b[1] + ny * d]]; };
  g.strokeStyle = D.hi; { const [a, b] = pom(H, K, wT * .28); seg(a, b, wT * .26); } { const [a, b] = pom(K, A, -wS * .26); seg(a, b, wS * .24); }
  g.strokeStyle = D.lo; { const [a, b] = pom(H, K, -wT * .3); seg(a, b, wT * .22); } { const [a, b] = pom(K, A, wS * .3); seg(a, b, wS * .2); }
  g.restore();
}
function jahac(g, s, x, y, P, V, who, f, faza) {
  if (!s) return;
  if (!s.hi) { if (faza !== 'iza') g.drawImage(s.c, x - s.ox, y - s.oy); return; }
  const ang = (V.lean && V.lean[who]) || 0, ruc = V.grip && V.grip[who], hip = who === 'p' ? V.hipP : V.hipJ;
  const H = [hip[0] + .5, hip[1] + 1], k = (V.rs || 1) * LIK.WS / LIK.W, D = (V.pedal || ruc || V.peg) && dijeloviLika(s, who);
  const rot = ([a, b]) => [H[0] + (a * Math.cos(ang) - b * Math.sin(ang)) * k, H[1] + (a * Math.sin(ang) + b * Math.cos(ang)) * k];
  let noga = null;
  const peg = V.peg && V.peg[who];
  if (V.pedal || peg) {
    // dvozglobna noga do pedale (ili papučice motora); bedro i potkoljenica u omjeru lika, dovoljno duge da dohvate najdalji položaj
    const bb = V.pedal ? V.pedal[who === 'p' ? 0 : 1] : peg, off = [(D.gleznja[0] - D.tlo[0]) * k, (D.gleznja[1] - D.tlo[1]) * k];
    const a0 = f * Math.PI / 2 + 2, pedala = V.pedal ? (a => [bb[0] + .5 + Math.cos(a) * 5, bb[1] + 1 + Math.sin(a) * 5 - 1.2 * k]) : (() => [bb[0] + 1, bb[1] + .4]);
    const dMax = V.pedal ? Math.hypot(bb[0] + .5 + off[0] - H[0], bb[1] + 1 + off[1] - H[1]) + 5 : Math.hypot(bb[0] + 1 + off[0] - H[0], bb[1] + .4 + off[1] - H[1]) / .88;
    const L = V.pedal ? dMax / .97 : dMax, L1 = L * .52, L2 = L * .48;
    noga = a => { const p = pedala(a), A = [p[0] + off[0], p[1] + off[1]], dx = A[0] - H[0], dy = A[1] - H[1], d = Math.min(Math.hypot(dx, dy), L1 + L2 - .01);
      const b0 = Math.atan2(dy, dx), al = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
      const K1 = [H[0] + Math.cos(b0 - al) * L1, H[1] + Math.sin(b0 - al) * L1], K2 = [H[0] + Math.cos(b0 + al) * L1, H[1] + Math.sin(b0 + al) * L1];
      return { A, p, K: K1[0] > K2[0] ? K1 : K2 }; };
    if (faza === 'iza') { const n = noga(a0 + Math.PI); nogaCrtaj(g, D, H, n.K, n.A, n.p, k, true); return; }
    // tijelo bez nogu sa sličice: ostaje sve iznad kuka i stražnjica, bedro naprijed se reže
    drawHiNagib(g, s, x, y, P, ang, (c, Q) => { c.moveTo(-40 * Q, -90 * Q); c.lineTo(40 * Q, -90 * Q); c.lineTo(40 * Q, -5 * Q); c.lineTo(7 * Q, -5 * Q); c.lineTo(7 * Q, 3 * Q); c.lineTo(-40 * Q, 3 * Q); c.closePath(); });
    const n = noga(a0); nogaCrtaj(g, D, H, n.K, n.A, n.p, k, false);
  } else {
    if (faza === 'iza') return;
    drawHiNagib(g, s, x, y, P, ang, null, V.noge, who);
  }
  if (ruc) rukaDo(g, D, rot(SAKA[who]), [ruc[0] + .5, ruc[1] + .5], k);
}
/* ---------- sva ostala vozila iz igre (ormar) kao hibrid ----------
   Crteži motora, helikoptera, aviona i policijskog auta su naredbe P.*: dok se crtaju, mk se zamijeni hibridnim crtačem.
   Auti iz ormara su pikselne karte: crtaju se pikselno bez obrisa, dvaput povećaju algoritmom Scale2x (zaglađeni rubovi)
   i dobiju isti tanki obris i odsjaje. Maske za rezanje likova po prozorima ostaju pikselne. */
const mkV = (w, h, fn, o = {}) => { const pad = o.pad || [0, 0, 0, 0]; return { c: mkHi(w, h, fn, { D: KD, pad, plain: o.ol === false, xFull: true }), ox: 2 + pad[0], oy: 2 + pad[1], w, h, z: KD, lights: [], smokes: [] }; };
const kaoHibrid = fn => { const m0 = mk; mk = mkV; try { return fn(); } finally { mk = m0; } };
const bezObrisa = fn => { const m0 = mk; mk = (w, h, f, o = {}) => m0(w, h, f, Object.assign({}, o, { ol: false })); try { return fn(); } finally { mk = m0; } };
function scale2x(src) {
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
  const g = c.getContext('2d'), out = g.createImageData(w * 2, h * 2), o = out.data, px = (x, y) => { x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y)); return (y * w + x) * 4; };
  const eq = (i, j) => d[i] === d[j] && d[i + 1] === d[j + 1] && d[i + 2] === d[j + 2] && d[i + 3] === d[j + 3];
  const put = (x, y, i) => { const k = (y * w * 2 + x) * 4; o[k] = d[i]; o[k + 1] = d[i + 1]; o[k + 2] = d[i + 2]; o[k + 3] = d[i + 3]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const E = px(x, y), B = px(x, y - 1), Dd = px(x - 1, y), F = px(x + 1, y), H = px(x, y + 1);
    const ok = !eq(B, H) && !eq(Dd, F);
    put(x * 2, y * 2, ok && eq(Dd, B) ? Dd : E); put(x * 2 + 1, y * 2, ok && eq(B, F) ? F : E);
    put(x * 2, y * 2 + 1, ok && eq(Dd, H) ? Dd : E); put(x * 2 + 1, y * 2 + 1, ok && eq(H, F) ? F : E);
  }
  g.putImageData(out, 0, 0); return c;
}
function izPiksela(s, plain) {
  const D = KD, up = scale2x(scale2x(s.c)), A = document.createElement('canvas'); A.width = Math.round(s.c.width * D); A.height = Math.round(s.c.height * D);
  const g = A.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(up, 0, 0, A.width, A.height);
  return { c: plain ? A : dorada(A, D), ox: s.ox, oy: s.oy, w: s.w, h: s.h, z: D, lights: [], smokes: [] };
}


/* glave u zatvorenim vozilima iz ormara: izmjeri se prozor iznad svakog sjedala (maska za rezanje ili staklo)
   i lik se smanji i podigne tako da cijela glava stane u prozor (glava ~16 px malog lika, od tjemena do vrata) */
const UKL = new WeakMap();
function uklopiV(V) {
  if (!V || V.rs || V.ride !== 'between' || !V.hipP) return V;
  if (UKL.has(V)) return UKL.get(V);
  let r = V;
  try {
    let s = V.clip ? V.clip() : null;
    if (!s) { const L = V.build(0, true, false); s = L && L.glass; }
    if (s && s.c) {
      const z = s.z || 1, c = s.c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const on = (x, y) => { const px = Math.round((x + s.ox) * z + z / 2), py = Math.round((y + s.oy) * z + z / 2); if (px < 0 || py < 0 || px >= c.width || py >= c.height) return false; return d[(py * c.width + px) * 4 + 3] > 20; };
      const okno = hip => { if (!hip) return null; const x = hip[0] + 1; let y = hip[1] - 10;
        if (!on(x, y)) { let k = 0; while (k < 8 && !on(x, y - k)) k++; if (k === 8) return null; y -= k; }
        let top = y, bot = y; while (on(x, top - 1)) top--; while (on(x, bot + 1) && bot < hip[1] + 2) bot++; return [top, bot]; };
      const wp = okno(V.hipP), wj = okno(V.hipJ);
      const vis = [wp, wj].filter(Boolean).map(([t, b]) => b - t + 1);
      if (vis.length) {
        const rs = Math.max(.35, Math.min(1, (Math.min(...vis) - 1) / 16));
        const nov = (hip, w) => hip && w ? [hip[0], Math.round(w[0] + 1 + 23 * rs)] : hip;
        r = Object.assign({}, V, { rs, hipP: nov(V.hipP, wp), hipJ: nov(V.hipJ, wj) });
      }
    }
  } catch (e) {}
  UKL.set(V, r); return r;
}

/* ---------- likovi u zatvorenoj kabini: glava ispuni prozor ----------
   Mjere glave lika preračunate u piksele staroga malog lika (24 px širine), od kuka prema gore: hodočasnik tjeme 21 (kaciga 21,4),
   brada 9,75; Isus tjeme 20,6, brada 7,9; oči oboma 13–15. Širina glave: hodočasnik −6..+6,5, Isus −5,3..+6,4.
   Za svako sjedalo izmjeri se prozor (maska) iznad kuka. Veličina likova (ista za oba) bira se tako da glava ispuni
   manji prozor; 'crop' piksela tjemena smije otići pod krov. Ako glava stane, tjeme je piksel ispod vrha prozora;
   ako ne stane, brada je na donjem rubu prozora, pa se lice uvijek vidi. Glava se pomakne vodoravno da ne ide u stup. */
const GLAVA = { p: { t: 21, th: 21.4, b: 9.75, l: -6, r: 6.5 }, j: { t: 20.6, th: 20.6, b: 7.9, l: -5.3, r: 6.4 } };
const UK2 = new WeakMap();
function citacMaske(s) {
  const z = s.z || 1, c = s.c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  return (x, y) => { const px = Math.floor((x + .5 + s.ox) * z), py = Math.floor((y + .5 + s.oy) * z); if (px < 0 || py < 0 || px >= c.width || py >= c.height) return false; return d[(py * c.width + px) * 4 + 3] > 60; };
}
function uKabinu(V, o = {}) {
  if (!V || !V.hipP) return V;
  if (UK2.has(V)) return UK2.get(V);
  let r = V;
  try {
    const m = o.maska ? o.maska() : V.clip ? V.clip() : null;
    if (m && m.c) {
      const on = citacMaske(m);
      const okno = hip => { const x = Math.round(hip[0]); let y = null; for (let k = 3; k < 26 && y === null; k++) if (on(x, hip[1] - k)) y = hip[1] - k;
        if (y === null) return null; let t = y, b = y; while (on(x, t - 1) && t > y - 40) t--; while (on(x, b + 1) && b < hip[1] + 8) b++; return { t, b, h: b - t + 1 }; };
      const sj = [['p', V.hipP], ['j', V.hipJ]].filter(([, h]) => h).map(([w, h]) => ({ w, hip: h, ok: okno(h) })).filter(s => s.ok);
      if (sj.length) {
        const crop = o.crop ?? 1, vis = w => (w === 'p' && V.helmet ? GLAVA.p.th : GLAVA[w].t) - GLAVA.p.b;
        const rs = Math.max(o.min ?? .35, Math.min(o.max ?? 1, ...sj.map(s => (s.ok.h + crop) / vis('p'))));
        const nov = {}, LICE = { p: [0, 6.5], j: [.5, 6.4] };
        for (const s of sj) {
          const G = GLAVA[s.w], tOff = (s.w === 'p' && V.helmet ? G.th : G.t) * rs, Hh = tOff - G.b * rs, w = s.ok;
          const top = w.h >= Hh + 1 ? w.t + 1 : w.b + .6 - Hh;
          nov[s.w] = [s.hip[0], Math.round(top + tOff)];
        }
        // dvije glave u istom prozoru: hodočasnik se odmakne unatrag da mu lice ne bude iza Isusove kose
        if (nov.p && nov.j) { const pre = nov.p[0] + GLAVA.p.r * rs + .5 - (nov.j[0] + GLAVA.j.l * rs); if (pre > 0) nov.p[0] = Math.round(nov.p[0] - Math.min(4, pre)); }
        // lice mora biti u prozoru (u visini očiju); zatiljak smije otići iza stupa
        for (const w of Object.keys(nov)) {
          let [hx, hy] = nov[w]; const ey = Math.round(hy - 14 * rs);
          if (on(Math.round(hx), ey) || on(Math.round(hx + 3 * rs), ey)) {
            let l = on(Math.round(hx), ey) ? Math.round(hx) : Math.round(hx + 3 * rs), rr = l;
            while (on(l - 1, ey) && l > hx - 60) l--; while (on(rr + 1, ey) && rr < hx + 60) rr++;
            const a = hx + LICE[w][0] * rs, b = hx + LICE[w][1] * rs; let dx = 0;
            if (b - a > rr - l + 1) dx = (l + rr + 1) / 2 - (a + b) / 2; else if (b > rr + .5) dx = rr + .5 - b; else if (a < l) dx = l - a;
            const lim = o.pomak ?? 7; nov[w][0] = Math.round(hx + Math.max(-lim, Math.min(lim, dx)));
          }
        }
        // svaki lik samo u svom prozoru (Isusova aureola ne ulazi u hodočasnikov prozor i obratno)
        const raspon = w => { const s = sj.find(q => q.w === w); if (!s || !nov[w]) return null; const x = Math.round(nov[w][0]), y = Math.round((s.ok.t + s.ok.b) / 2);
          if (!on(x, y)) return null; let l = x, rr = x; while (on(l - 1, y) && l > x - 80) l--; while (on(rr + 1, y) && rr < x + 80) rr++; return [l, rr]; };
        const kp = raspon('p'), kj = raspon('j'), kx = kp && kj && (kp[1] < kj[0] || kj[1] < kp[0]) ? { p: kp, j: kj } : null;
        r = Object.assign({}, V, { rs, hipP: nov.p || V.hipP, hipJ: nov.j || V.hipJ, clip: o.maska || V.clip, kx, fit: true, glassA: Math.min(V.glassA || .28, o.staklo ?? .24) });
      }
    }
  } catch (e) { console.warn('uKabinu', e); }
  UK2.set(V, r); return r;
}
/* maske prozora za vozila koja ih nemaju: kupola aviona (unutar okvira) i prozori putničkog i hidroaviona */
const AV_PAD = [30, 22, 8, 2];
const maskaAv = (k, fn) => spr('mAv' + k, () => mk(124, 34, fn, { pad: AV_PAD, ol: false, shade: false }));
const KUPOLA = ['akrobat', 'mlazni', 'stealth', 'krilo', 'retro'];
function avionFit(id, V) {
  if (!V || V.fit) return V;
  if (KUPOLA.includes(id)) return uKabinu(V, { maska: () => maskaAv('kup', P => P.E(82, 9, 20, 10, '#fff', true)), crop: 1 });
  if (id === 'putnicki') return uKabinu(V, { maska: () => maskaAv('put', P => P.T(PUT_PROZOR, '#fff')), crop: 1 });
  if (id === 'hidroavion') return uKabinu(V, { maska: () => maskaAv('hid', P => P.T(HID_PROZOR, '#fff')), crop: 1 });
  return V;   // dvokrilac: otvoreni kokpit, glave su već između upornica i ispod gornjeg krila
}
/* motori iz ormara: likovi 30 % veći, vozač (Isus) sjedi bliže spremniku, nagnut prema upravljaču i drži ručku */
const MOTO_X = { cruiser: { j: .08, grip: [41, 2], peg: { p: [20, 18], j: [36, 19] } }, klasik: { j: .12, grip: [41, 2], peg: { p: [21, 18], j: [35, 19] } },
  kros: { j: .22, grip: [40, 0], peg: { p: [21, 14], j: [33, 17] } }, enduro: { j: .2, grip: [41, 0], peg: { p: [20, 14], j: [34, 18] } },
  trkaci: { j: .3, grip: [38, 5], peg: { p: [21, 13], j: [31, 15] } }, elektro: { j: .24, grip: [40, 0], peg: { p: [22, 13], j: [34, 15] } } };
function motoFit(id, V) {
  if (!V || V.fit || !MOTO_X[id]) return V;
  const X = MOTO_X[id], hipJ = [V.hipJ[0] + 2, V.hipJ[1]];
  return spr('mFit' + id, () => skalaV(Object.assign({}, V, { hipJ, lean: { p: 0, j: X.j }, grip: { j: X.grip }, noge: 1.7, pIznad: true, fit: true }), .85, 1.5));
}
/* visina leta helikoptera i aviona: puno više nego prije, ali letjelica ne ide pod pitanje na vrhu ekrana */
function visina(v, k = 1) {
  // za vrijeme vožnje kartica s pitanjem je zatvorena, pa letjelica smije gotovo do gornje trake (oko 64 px ekrana)
  const V = vozD(v), sm = V && V.pl && v === S.veh && S.vmj < 1 ? S.vmj : 1, gore = Math.min(64, Hs * .12) / SC, vrh = (V ? V.G * (V.sc || 1) * sm : 56) + 10, mx = VG + TOPR - gore - vrh;
  const want = mx * .9 * k;
  return Math.max((v === 'jet' ? 72 : 58) * k, Math.min(want, mx));
}
const HELI_POPRAVI = ['dvorotorni', 'pjescani', 'sivi'];
const heliProzori = id => spr('mHp' + id, () => { const H = HELI[id]; return mk(H.w, H.h, P => H.win.forEach(w => P.T(w, '#fff')), { pad: H.pad, ol: false, shade: false }); });
const heliFit = (id, V) => !V || V.fit ? V : HELI_POPRAVI.includes(id) ? uKabinu(V, { crop: 1, maska: () => heliProzori(id) }) : uklopiV(V);
const autoFit = V => !V || V.fit ? V : uKabinu(V, { crop: 2 });

/* u vozilima su isti veliki likovi kao na putu (64×96), glatko smanjeni; rs je veličina u odnosu na stari mali lik (24 px) */
const riderP = (Z, rs = 1) => Z * (rs || 1) * LIK.WS / LIK.W;
/* gotova pikselna slika bez obrisa u hibridni stil (kao auti iz ormara): Scale2x dvaput, glatko na D piksela zaslona po pikselu, tanki obris i odsjaji */
const uHibrid = (c, D) => { const up = scale2x(scale2x(c)), A = document.createElement('canvas'); A.width = Math.round(c.width * D); A.height = Math.round(c.height * D); const g = A.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(up, 0, 0, A.width, A.height); return dorada(A, D); };
return { auto: () => uKabinu(auto_(), { crop: 2 }), heli: () => uKabinu(heli_(), { crop: 1 }), jet: () => uKabinu(jet_(), { crop: 1 }), moto: moto_, bike: bike_, donkey: donkey_,
  jahac, oba, riderP, kaoHibrid, bezObrisa, izPiksela, uHibrid, uklopiV, uKabinu, avionFit, heliFit, autoFit, motoFit, visina };
})();

{ const a0 = autoVeh, h0 = heliVeh, v0 = avionVeh, m0 = motoVeh; autoVeh = id => HIB.autoFit(a0(id)); heliVeh = id => HIB.heliFit(id, h0(id)); avionVeh = (id, b) => HIB.avionFit(id, v0(id, b)); motoVeh = id => HIB.motoFit(id, m0(id)); }
const VEH = {
  donkey: { ax: 20, G: 27, hipP: [15, 4], jx: 46, span: [0, 52],
    build: f => ({ back: spr('dk' + f, () => mk(42, 28, P => {
      const off = [0, -2, 0, 2][f % 4], leg = (x, o, c) => { P.L(x, 16, x + o, 25, c, 2); P.R(x + o - 1, 25, 3, 2, '#3a302a'); };
      P.L(5, 10, 2, 18, '#7a6e66'); P.R(1, 18, 3, 3, '#4a3f38');
      leg(9, off, '#7d726a'); leg(23, -off, '#7d726a');
      P.E(16, 12, 11, 6, '#9b8f86'); P.E(17, 15, 8, 2, '#c4b9ae');
      P.T([[22, 10], [28, 1], [33, 3], [27, 14]], '#9b8f86'); P.L(23, 8, 28, 1, '#5a4e46', 2);
      P.E(33, 4, 5, 3, '#9b8f86'); P.E(37, 6, 3, 2, '#d9d0c6'); P.X(39, 6, '#5a4e46'); P.X(33, 3, OUT);
      P.R(28, -6, 2, 6, '#8a7e75'); P.R(31, -6, 2, 6, '#9b8f86'); P.X(31, -4, '#e6b9b0'); P.X(31, -3, '#e6b9b0');
      P.R(9, 5, 12, 5, '#c8452f'); P.R(9, 9, 12, 1, YEL); P.X(11, 6, '#e8703a'); P.X(15, 7, '#e8703a');
      leg(12, -off, '#9b8f86'); leg(26, off, '#9b8f86');
    }, { pad: [0, 7, 0, 0] })), front: null }) },
  bike: { ax: 23, G: 24, hipP: [13, 6], hipJ: [29, 6], ride: 'after', span: [0, 47],
    build: f => ({ back: spr('bk' + f, () => mk(47, 24, P => {
      wheel(P, 7, 17, 6, f, true); wheel(P, 39, 17, 6, f, true);
      const B = '#2f7fbf'; P.L(7, 17, 15, 9, B); P.L(15, 9, 31, 9, B); P.L(31, 9, 39, 17, B); P.L(15, 9, 23, 17, B); P.L(23, 17, 31, 9, B); P.L(7, 17, 23, 17, B);
      P.R(11, 7, 5, 1, '#333'); P.R(27, 7, 5, 1, '#333'); P.L(13, 8, 15, 9, '#333'); P.L(29, 8, 31, 9, '#333');
      P.L(39, 15, 36, 4, '#333'); P.R(35, 3, 4, 1, '#333'); P.L(26, 8, 22, 4, '#333'); P.R(19, 4, 4, 1, '#333');
      const a = f * Math.PI / 2; P.R(23 + Math.round(Math.cos(a) * 3) - 1, 17 + Math.round(Math.sin(a) * 3), 3, 1, '#555'); P.R(23 - Math.round(Math.cos(a) * 3) - 1, 17 - Math.round(Math.sin(a) * 3), 3, 1, '#555');
    }, { shade: false })), front: null }) },
  kupe: { ax: 46, G: 28, hipP: [28, 20], hipJ: [44, 20], ride: 'between', arm: 'fwd', span: [0, 93], glassA: .42, clip: () => spr('cari', carInside),
    build: f => ({ back: spr('cari', carInside), front: spr('car' + f, () => carSprite(f)), glass: spr('carg', carGlass) }) },
  motoSp: { ax: 28, G: 30, hipP: [14, 8], hipJ: [29, 10], ride: 'after', helmet: true, span: [0, 56], tile: [62, 44],
    build: f => ({ back: spr('mt' + f, () => motoSprite(f)), front: null }) },
  heliCiv: { ax: 70, G: 39, hipP: [66, 23], hipJ: [80, 23], ride: 'between', fly: true, span: [0, 110], tile: [116, 56],
    build: f => ({ back: spr('hb' + f, () => heliBack(f)), front: spr('hf' + f, () => heliFront(f)) }) },
  jetMl: { ax: 82, G: 33, hipP: [74, 16], hipJ: [88, 16], ride: 'between', fly: true, helmet: true, span: [-24, 121],
    build: (f, gear, moving) => ({ back: spr(`jb${f % 3}${gear}${moving}`, () => jetBack(f, gear, moving)), front: spr('jf' + (f % 2), () => jetFront(f)) }) }
};
// auto, motor i helikopter su oni koje je igrač odabrao u ormaru (ODJ.auto, ODJ.moto, ODJ.heli)
Object.defineProperty(VEH, 'car', { get: () => HIB.uklopiV(autoVeh(ODJ.auto)), enumerable: true });
Object.defineProperty(VEH, 'moto', { get: () => motoVeh(ODJ.moto), enumerable: true });
Object.defineProperty(VEH, 'heli', { get: () => HIB.uklopiV(heliVeh(ODJ.heli)), enumerable: true });
Object.defineProperty(VEH, 'donkey', { get: () => HIB.donkey(), enumerable: true, configurable: true });
Object.defineProperty(VEH, 'bike', { get: () => HIB.bike(), enumerable: true, configurable: true });

/* ===== AVIONI IZ ORMARA =====
   Mjesto 'avion' u ormaru (ormar.js) mijenja izgled mlažnjaka: osam vlastitih modela u šest boja, bez oznaka ijedne vojske ili marke.
   Sjedala su ista kao u mlažnjaku (Isus naprijed pilotira, lik sjedi iza njega), pa ukrcaj, let i sjena rade jednako.
   'mlaznjak' je izvorni mlažnjak za dvoje i nema izbor boje. */
const AV_BOJE = {
  crvena: ['#d93a30', '#f1ead8', '#f5c33b', '#2f3442'], zuta: ['#f5c33b', '#d93a30', '#2f62b8', '#2f3442'],
  plava: ['#2f62b8', '#a8cdee', '#f5c33b', '#1f2a44'], zelena: ['#4e9a3b', '#b5d66f', '#efe6c6', '#2d3a26'],
  polarna: ['#e8eef4', '#8fa8c0', '#d93a30', '#3a4656'], grafit: ['#4a4f5a', '#6b7280', '#e3b445', '#23262d']
};
const avPal = k => { const [b, w, a, t] = AV_BOJE[k] || AV_BOJE.crvena; return { b, bl: ton(b, .35), bd: ton(b, -.22), w, wl: ton(w, .45), wd: ton(w, -.2), a, al: ton(a, .4), ad: ton(a, -.25), t }; };
// zajednički dijelovi: kabina za dvoje (staklo iza likova, okvir ispred), plamen, kotač, elisa
function kabina(P, zlato) { const [a, b, c] = zlato ? ['#d9a440', '#ecc566', '#f8e2a2'] : ['#9fd0ee', '#bfe3f5', '#dff3fb']; P.E(82, 9, 21, 11, a, true); P.E(82, 9, 19, 9, b, true); P.E(78, 3, 10, 4, c, true); }
function okvir(P, col) { P.O(82, 9, 21, 11, col, true); P.R(81, -1, 1, 10, col); P.L(97, 3, 100, 7, 'rgba(255,255,255,.85)'); P.X(66, 3, '#ffffff'); P.X(67, 2, '#ffffff'); }
function plamen(P, x, y, f) { const fl = [16, 22, 12][f % 3]; P.T([[x, y], [x - fl, y + 2], [x - 2 - fl, y + 3], [x - fl, y + 4], [x, y + 6]], '#ff8a3a'); P.T([[x, y + 1], [x - fl * .65, y + 3], [x, y + 5]], '#ffd36b'); P.T([[x, y + 2], [x - fl * .3, y + 3], [x, y + 4]], '#fff6d0'); }
function kotac(P, x, y, r = 3) { P.L(x, y - r - 4, x, y - 1, '#8a8f99'); P.E(x, y, r, r, JD); P.X(x, y, '#8a8f99'); }
function elisa(P, x, y, f, kapa = '#c9ced6') { P.T([[x - 1, y - 4], [x + 4, y], [x - 1, y + 4]], kapa); P.X(x, y - 2, '#ffffff'); const L = [13, 8, 2, 8][f % 4]; P.R(x + 3, y - L, 2, 2 * L + 1, '#4a4a54'); if (L > 2) { P.R(x + 3, y - L, 2, 2, '#f2c14e'); P.R(x + 3, y + L - 1, 2, 2, '#f2c14e'); } }
const PUT_PROZOR = [[64, -3], [100, -3], [107, 1], [110, 9], [64, 9]], HID_PROZOR = [[65, -3], [99, -3], [100, -2], [100, 8], [99, 9], [65, 9], [64, 8], [64, -2]];
const AVM = {
  dvokrilac: { span: [-6, 127],
    back: (P, c) => { P.R(58, 20, 46, 3, c.wd); },
    front: (P, c, f, gear) => {
      P.T([[6, 12], [0, -6], [3, -9], [10, -9], [24, 11]], c.w); P.L(2, -8, 9, -8, c.wl); P.R(1, -3, 8, 2, c.b);
      P.T([[2, 11], [30, 10], [62, 9], [104, 8], [104, 25], [62, 26], [30, 22], [6, 19], [2, 16]], c.b);
      P.T([[6, 19], [30, 22], [62, 26], [104, 25], [104, 21], [62, 22], [30, 19], [8, 17]], c.bd); P.L(4, 11, 62, 9, c.bl); P.L(62, 9, 103, 8, c.bl);
      P.R(30, 10, 3, 12, c.a);
      P.R(64, 8, 36, 2, '#5a3a24'); P.R(64, 8, 36, 1, '#8a5c38');
      P.T([[99, 8], [102, 1], [104, 1], [105, 8]], '#bfe3f5'); P.L(102, 2, 103, 7, '#ffffff');
      P.T([[-6, 13], [22, 13], [22, 16], [-4, 17]], c.w); P.L(-5, 13, 21, 13, c.wl);
      P.T([[104, 7], [114, 7], [119, 11], [119, 23], [114, 27], [104, 27]], c.a); P.T([[104, 22], [119, 22], [114, 27], [104, 27]], c.ad); P.L(105, 8, 113, 8, c.al); P.R(110, 9, 1, 17, c.ad);
      elisa(P, 120, 17, f);
      P.R(54, 22, 56, 5, c.w); P.R(54, 22, 56, 1, c.wl); P.R(54, 26, 56, 1, c.wd);
      P.L(60, 22, 62, -9, c.t, 2); P.L(105, 22, 107, -9, c.t, 2); P.L(99, 7, 97, -9, c.t);
      P.R(50, -14, 62, 5, c.w); P.R(50, -14, 62, 1, c.wl); P.R(50, -10, 62, 1, c.wd); P.R(79, -14, 4, 5, c.b);
      if (gear) { P.L(86, 27, 82, 28, c.t); P.L(78, 27, 82, 28, c.t); kotac(P, 82, 30); P.L(10, 19, 8, 21, c.t); P.E(8, 22, 1, 1, JD); }
    } },
  akrobat: { span: [-6, 127],
    back: (P, c) => { kabina(P); P.T([[56, 20], [96, 20], [92, 23], [60, 23]], c.wd); },
    front: (P, c, f, gear) => {
      P.T([[6, 12], [0, -4], [2, -7], [9, -7], [26, 11]], c.w); P.L(2, -6, 8, -6, c.wl); P.R(1, -2, 9, 2, c.b);
      P.T([[2, 12], [30, 11], [60, 10], [104, 9], [104, 25], [60, 26], [30, 22], [6, 20], [2, 17]], c.b);
      P.T([[6, 20], [30, 22], [60, 26], [104, 25], [104, 22], [60, 22], [30, 19], [8, 18]], c.bd); P.L(4, 12, 60, 10, c.bl); P.L(60, 10, 103, 9, c.bl);
      for (const x of [30, 36, 42]) P.L(x + 3, 12, x - 2, 21, c.a, 2);
      P.T([[-6, 14], [22, 14], [22, 17], [-4, 18]], c.w); P.L(-5, 14, 21, 14, c.wl);
      P.T([[104, 8], [112, 9], [119, 13], [119, 21], [112, 25], [104, 26]], c.a); P.T([[104, 21], [119, 21], [112, 25], [104, 26]], c.ad); P.L(105, 9, 112, 10, c.al);
      elisa(P, 120, 17, f, c.w);
      okvir(P, '#5f7f9a');
      P.T([[50, 21], [100, 20], [96, 25], [76, 31], [70, 31], [48, 25]], c.w); P.L(51, 21, 99, 20, c.wl); P.L(90, 21, 75, 30, c.b, 2); P.L(48, 25, 70, 31, c.wd);
      if (gear) { kotac(P, 88, 30); P.L(10, 20, 8, 21, c.t); P.E(8, 22, 1, 1, JD); }
    } },
  mlazni: { span: [-24, 127],
    back: (P, c, f, gear, moving) => {
      P.T([[40, 13], [24, 4], [18, 4], [30, 14]], ton(c.w, -.3));
      if (moving) plamen(P, 2, 14, f);
      if (gear) { kotac(P, 104, 31, 2); kotac(P, 58, 30); }
      kabina(P);
    },
    front: (P, c, f) => {
      P.T([[8, 11], [-2, -10], [6, -10], [30, 10]], c.b); P.L(-1, -9, 5, -9, c.bl); P.L(1, -4, 12, -4, c.a); P.L(2, -3, 13, -3, c.a);
      P.R(0, 13, 6, 7, '#5b616c'); P.R(0, 14, 2, 5, '#2a2c36');
      P.T([[4, 12], [14, 10], [60, 9], [100, 10], [112, 13], [126, 18], [112, 22], [100, 24], [60, 25], [14, 23], [4, 21]], c.b);
      P.T([[4, 19], [112, 19], [124, 18], [112, 22], [100, 24], [60, 25], [14, 23], [4, 21]], c.bd); P.L(14, 10, 60, 9, c.bl); P.L(60, 9, 100, 10, c.bl); P.L(100, 10, 112, 13, c.bl);
      P.T([[114, 15], [126, 18], [114, 21]], c.t); P.L(126, 18, 128, 18, c.t);
      P.T([[50, 14], [62, 14], [62, 19], [52, 20]], '#2a2c36'); P.L(50, 14, 62, 14, '#5b616c');
      for (const x of [38, 102]) P.L(x, 11, x, 22, c.bd);
      P.T([[2, 19], [24, 18], [16, 26], [4, 25]], c.w);
      P.T([[42, 19], [78, 19], [58, 30], [46, 30], [38, 26]], c.w); P.L(43, 19, 77, 19, c.wl); P.L(46, 30, 58, 30, c.a); P.L(48, 29, 60, 29, c.a); P.X(47, 29, f % 2 ? '#ff3a2a' : '#7a1a14');
      okvir(P, '#5f7f9a');
    } },
  stealth: { span: [-24, 128],
    back: (P, c, f, gear, moving) => {
      const d = ton(c.b, -.32); P.T([[16, 9], [8, -8], [18, -8], [38, 9]], d); P.T([[42, 14], [26, 5], [20, 5], [32, 15]], d);
      if (moving) plamen(P, 2, 14, f);
      if (gear) { kotac(P, 104, 31, 2); kotac(P, 58, 30); }
      kabina(P, true);
    },
    front: (P, c, f) => {
      const s = ton(c.b, -.1);
      P.R(0, 13, 5, 7, '#4b5058'); P.R(0, 14, 2, 5, '#2a2c36');
      P.T([[3, 13], [10, 9], [50, 8], [66, 7], [100, 10], [128, 18], [104, 21], [66, 24], [50, 25], [10, 23], [3, 20]], c.b);
      P.T([[3, 17], [120, 17], [128, 18], [104, 21], [66, 24], [50, 25], [10, 23], [3, 20]], c.bd); P.L(10, 9, 66, 7, c.bl); P.L(66, 7, 100, 10, c.bl); P.L(8, 17, 118, 17, ton(c.b, -.35));
      P.T([[52, 10], [62, 10], [62, 16], [55, 16]], '#2a2c36');
      P.T([[22, 9], [14, -7], [24, -7], [44, 9]], c.b); P.L(15, -6, 23, -6, c.bl); P.L(17, -3, 27, -3, c.a);
      P.T([[0, 19], [28, 19], [22, 26], [4, 25]], s);
      P.T([[40, 20], [84, 20], [64, 29], [38, 28]], s); P.L(41, 20, 83, 20, c.bl); P.L(39, 28, 63, 28, c.a); P.X(39, 27, f % 2 ? '#ff3a2a' : '#7a1a14');
      okvir(P, '#8a7440');
    } },
  krilo: { span: [-8, 128],
    back: (P, c, f, gear, moving) => {
      P.T([[70, 11], [30, -4], [22, -3], [36, 4], [28, 7], [42, 11]], ton(c.b, -.3)); P.L(70, 11, 30, -4, ton(c.b, -.15));
      if (moving) plamen(P, 38, 11, f);
      if (gear) { kotac(P, 70, 30); kotac(P, 108, 31, 2); }
      kabina(P, true);
    },
    front: (P, c, f) => {
      P.T([[36, 12], [62, 10], [100, 10], [114, 13], [128, 17], [112, 21], [62, 22], [36, 18]], c.b); P.L(62, 10, 100, 10, c.bl); P.L(100, 10, 114, 13, c.bl);
      P.R(36, 12, 6, 5, '#4b5058'); P.R(36, 13, 2, 3, '#2a2c36'); P.T([[46, 10], [58, 9], [58, 12], [46, 12]], '#2a2c36');
      P.T([[38, 18], [104, 19], [32, 31], [20, 30], [36, 25], [28, 21]], ton(c.b, -.12)); P.L(103, 19, 32, 31, c.bl); P.L(36, 25, 28, 21, ton(c.b, -.3));
      P.T([[20, 30], [32, 31], [30, 32], [20, 31]], c.a);
      okvir(P, '#8a7440');
    } },
  putnicki: { span: [-6, 124], helmet: false, glassA: .3,
    back: (P, c) => { P.T(PUT_PROZOR, '#262a31'); P.R(70, 4, 3, 5, '#3c414b'); P.R(84, 4, 3, 5, '#3c414b'); },
    front: (P, c, f, gear) => {
      const h = c.w, hd = ton(h, -.16);
      P.T([[4, 6], [-6, -20], [4, -20], [26, -6]], c.b); P.L(-5, -19, 3, -19, c.bl); P.E(3, -11, 2, 2, c.a);
      P.T([[4, 4], [24, -6], [100, -6], [112, -2], [120, 6], [122, 12], [118, 20], [108, 25], [34, 26], [16, 22]], h); P.L(24, -6, 100, -6, ton(h, .5)); P.L(100, -6, 112, -2, ton(h, .5));
      P.T([[10, 14], [121, 14], [118, 20], [108, 25], [34, 26], [16, 22]], c.b); P.T([[16, 22], [34, 26], [108, 25], [114, 22], [24, 22]], c.bd); P.R(9, 12, 112, 2, c.a);
      for (let x = 30; x < 60; x += 5) P.R(x, 2, 2, 3, '#2f3d4c');
      P.R(22, 0, 1, 11, hd); P.R(26, 0, 1, 11, hd);
      P.T([[63, -4], [101, -4], [108, 0], [111, 10], [63, 10]], c.t); P.T(PUT_PROZOR, '#000');
      P.T([[-2, 8], [20, 8], [16, 13], [0, 12]], hd);
      P.T([[44, 18], [78, 18], [58, 32], [50, 32]], ton(h, -.12)); P.L(45, 18, 77, 18, ton(h, .4));
      P.R(56, 24, 22, 7, c.b); P.R(56, 24, 22, 1, c.bl); P.R(56, 30, 22, 1, c.bd); P.R(77, 25, 2, 5, '#2a2c36');
      if (gear) { kotac(P, 62, 30); kotac(P, 106, 31, 2); }
    },
    glass: P => { P.T(PUT_PROZOR, '#2f3d4c'); P.L(98, -2, 104, 6, '#ffffff'); P.L(101, -2, 106, 3, '#dfe9f2'); P.L(68, 7, 72, -1, '#dfe9f2'); } },
  hidroavion: { span: [-6, 127], helmet: false, glassA: .3,
    back: P => { P.T(HID_PROZOR, '#262a31'); P.R(70, 4, 3, 5, '#3c414b'); P.R(84, 4, 3, 5, '#3c414b'); },
    front: (P, c, f) => {
      P.T([[6, 10], [0, -6], [3, -9], [10, -9], [28, 8]], c.b); P.L(2, -8, 9, -8, c.bl); P.R(1, -4, 9, 2, c.a);
      P.T([[2, 10], [40, 6], [58, -6], [104, -6], [110, -2], [110, 24], [60, 24], [12, 18], [2, 15]], c.b);
      P.T([[12, 18], [60, 24], [110, 24], [110, 19], [60, 19], [20, 15]], c.bd); P.L(4, 10, 40, 6, c.bl); P.L(58, -6, 104, -6, c.bl); P.R(4, 13, 106, 2, c.a);
      P.T([[63, -4], [101, -4], [101, 10], [63, 10]], c.t); P.T(HID_PROZOR, '#000');
      P.T([[108, -2], [114, 1], [119, 7], [119, 16], [114, 22], [108, 24]], c.a); P.T([[108, 17], [119, 17], [114, 22], [108, 24]], c.ad); P.L(109, -1, 114, 2, c.al);
      elisa(P, 120, 11, f, c.w);
      P.T([[-6, 12], [22, 12], [22, 15], [-4, 16]], c.w); P.L(-5, 12, 21, 12, c.wl);
      P.R(36, -11, 76, 5, c.w); P.R(36, -11, 76, 1, c.wl); P.R(36, -7, 76, 1, c.wd);
      P.L(58, 22, 44, -6, c.t, 2);
      P.L(54, 24, 52, 28, c.t, 2); P.L(98, 24, 100, 28, c.t, 2);
      P.T([[30, 28], [110, 28], [120, 30], [112, 33], [34, 33], [28, 31]], c.a); P.R(31, 28, 80, 1, c.al); P.R(34, 32, 78, 1, c.ad); P.L(74, 29, 74, 32, c.ad);
    },
    glass: P => { P.T(HID_PROZOR, '#2f3d4c'); P.L(93, -2, 98, 4, '#ffffff'); P.L(68, 7, 72, -1, '#dfe9f2'); } },
  retro: { span: [-24, 126],
    back: (P, c, f, gear, moving) => {
      P.T([[40, 13], [26, 5], [20, 5], [30, 14]], ton(c.w, -.3));
      if (moving) plamen(P, 2, 14, f);
      if (gear) { kotac(P, 104, 31, 2); kotac(P, 60, 30); }
      kabina(P);
    },
    front: (P, c, f) => {
      P.T([[8, 11], [-2, -8], [5, -8], [30, 10]], c.b); P.L(-1, -7, 4, -7, c.bl); P.L(1, -3, 12, -3, c.a); P.L(2, -2, 13, -2, c.a);
      P.R(0, 13, 5, 7, '#5b616c'); P.R(0, 14, 2, 5, '#2a2c36');
      P.T([[3, 13], [10, 10], [60, 9], [104, 10], [116, 12], [124, 15], [124, 20], [116, 23], [104, 24], [60, 25], [10, 23], [3, 20]], c.b);
      P.T([[3, 19], [124, 19], [124, 20], [116, 23], [104, 24], [60, 25], [10, 23], [3, 20]], c.bd); P.L(10, 10, 60, 9, c.bl); P.L(60, 9, 104, 10, c.bl); P.L(104, 10, 116, 12, c.bl);
      P.T([[113, 11], [116, 12], [124, 15], [124, 20], [116, 23], [113, 24]], c.a); P.L(114, 12, 117, 13, c.al); P.R(122, 15, 2, 5, '#2a2c36');
      P.L(6, 16, 112, 16, c.a);
      P.T([[2, 19], [22, 18], [14, 25], [4, 24]], c.w);
      P.T([[44, 19], [70, 19], [50, 29], [40, 29], [34, 26]], c.w); P.L(45, 19, 69, 19, c.wl);
      P.R(31, 29, 18, 3, c.a); P.X(30, 30, c.a); P.X(49, 30, c.a); P.R(31, 29, 18, 1, c.al);
      okvir(P, '#5f7f9a');
    } }
};
// opis vozila za odabrani avion i boju; nepoznat ili prazan izbor daje izvorni mlažnjak za dvoje
function avionVeh(id, boja) {
  if (!AVM[id]) return HIB.jet();
  const k = AV_BOJE[boja] ? boja : 'crvena';
  return spr('pv' + id + k, () => {
    const M = AVM[id], c = avPal(k), sid = 'pl' + id + k, pad = [30, 22, 8, 2];
    return { ax: 82, G: 33, hipP: [74, 16], hipJ: [88, 16], ride: 'between', fly: true, helmet: M.helmet !== false, span: M.span, glassA: M.glassA,
      build: (f, gear, moving) => ({
        back: spr(`${sid}bH${KD}${moving ? f % 3 : 0}${gear}${moving}`, () => HIB.kaoHibrid(() => mk(124, 34, P => M.back(P, c, f % 3, gear, moving), { pad, shade: false, sel: true }))),
        front: spr(`${sid}fH${KD}${f % 4}${gear}`, () => HIB.kaoHibrid(() => mk(124, 34, P => M.front(P, c, f % 4, gear), { pad, shade: false, sel: true }))),
        glass: M.glass ? spr(sid + 'gH' + KD, () => HIB.kaoHibrid(() => mk(124, 34, P => M.glass(P, c), { pad, ol: false, shade: false }))) : null
      }) };
  });
}
// mlažnjak je avion koji je igrač odabrao u ormaru (ODJ.avion, ODJ.avionBoja)
Object.defineProperty(VEH, 'jet', { get: () => HIB.uklopiV(avionVeh(ODJ.avion, ODJ.avionBoja)), enumerable: true });

/* ===== VOZILA IZ PIXELLABA (prosinac 2026.) =====
   Četiri početna vozila (auto, motor, helikopter, avion) naslikana su u PixelLabu, s Isusom i hodočasnikom već u njima:
   vozila/<ime>_<tko>.webp, tko = prazno, isus (Isus sam čeka) ili oba. Likovi sjede u 2D profilu i vidi im se jedna noga;
   u autu glave stoje u prozorima, na motoru jašu kao na magarcu, a u helikopteru Isus drži palicu.
   Slika se jednom smanji na mjeru vozila u igri (vel: koliko piksela lika ima jedan piksel slike, pa se mjeri kao likovi i
   naslikana pozadina) i crta se umjesto starog vozila i starih malih likova. Dok se sve slike vozila ne učitaju (ili ako
   se ne učitaju), crta se staro vozilo iz koda, pa igra radi i bez njih. ?stara-vozila crta stara vozila za usporedbu.
   Vrijedi samo za početno vozilo iz ormara (id); ostala vozila iz ormara crtaju se kao i prije.
   Što se miče, nije naslikano u vozilu nego je svoj sloj (dod) ili se crta ovdje:
   - auto: naplatci (kot: središte i polumjer) u vožnji se vrte,
   - motor: žbice su svoj sloj (zbice); dok motor stoji, crta se taj sloj, a u vožnji se ispod slike vrte nacrtane žbice
     (zbice: središte, od kojeg do kojeg polumjera i početni kut),
   - helikopter: lopatice su svoj sloj (rotor) koji se u letu skuplja i širi oko jarbola (rotor: stupac jarbola),
   - avion: stajni trap je svoj sloj (trap) i crta se samo pri tlu.
   Mjere su u pikselima slike: G red tla (dno kotača ili skija), ax stupac koji stoji na x vozila, span lijevi i desni rub,
   mid sredina trupa (sjena helikoptera), hipP i hipJ kukovi hodočasnika i Isusa (skok u vozilo i iz njega), glavaJ vrh
   Isusove glave (oblačić). rs je veličina u koju se lik smanji kad skoči u vozilo (prema starom malom liku, kao u HIB);
   na motoru su likovi veliki kao na putu.
   Hodočasnik u vozilu je igračev lik iz ormara (GhibliPut.jahac, faza 3), a ne naslikani dječak: jah kaže koja sličica
   (a: 'voz' sjedi, 'mag' jaše; b), mjerilo s (piksela slike po pikselu lika), o (gdje je ishodište 256-prostora lika
   u slici) i okno (prozor kroz koji se lik vidi, u pikselima slike). Na motoru (dalje) daljnja noga ide iza motora, a
   Isus se crta preko lika (isus bez praznog motora), pa ga hodočasnik drži straga. Dok lik nije složen, ostaje oba. */
const STARA_VOZ = /[?&]stara-vozila/.test(location.search);
const VOZ_V = 1, PLV_TKO = ['prazno', 'isus', 'oba'];
const PLV = {
  car: { ime: 'auto', id: ['auto', 'kupe'], vel: .9, w: 235, h: 84, G: 81, ax: 117, span: [2, 232], hipP: [75, 37], hipJ: [107, 40], glavaJ: [108, 8], rs: 1.2,
    lak: 'lak',   // vozila/auto_lak.webp: maska laka za boju iz ormara (alati/auto_lak.py)
    kot: [[49.25, 63, 13.6], [192, 62.75, 13.6]],   // središta izmjerena po simetriji naplatka; guma (r 14–18) se ne vrti
    jah: { a: 'voz', b: 4, s: .215, o: [47.3, -.7], okno: [[57, 14], [62, 11], [67, 9], [83, 9], [84, 25], [55, 25], [54, 21]] } },
  moto: { ime: 'motor', id: ['moto', 'sportski'], vel: .34, w: 290, h: 276, G: 273, ax: 145, span: [2, 288], hipP: [75, 151], hipJ: [123, 163], glavaJ: [150, 24], rs: 6.8,
    dod: ['zbice'], zbice: [[48.7, 231.5, 10, 31.5, .09], [244.3, 231.5, 16, 30, .17]],
    jah: { a: 'mag', b: 0, s: 1.04, o: [-64, -24], dalje: true } },
  heli: { ime: 'helikopter', id: ['heli', 'civilni'], vel: .58, w: 445, h: 163, G: 160, ax: 267, mid: 267, span: [2, 442], hipP: [275, 101], hipJ: [313, 106], glavaJ: [316, 69], rs: 1.6, fly: true,
    dod: ['rotor'], rotor: 267.5,
    jah: { a: 'voz', b: 4, s: .26, o: [241.8, 52], okno: [[259, 63], [286, 63], [288, 65], [288, 84], [286, 86], [259, 86], [257, 84], [257, 65]] } },
  jet: { ime: 'avion', id: ['avion', 'mlaznjak'], vel: .55, w: 500, h: 181, G: 178, ax: 306, span: [2, 497], hipP: [291, 104], hipJ: [347, 111], glavaJ: [350, 68], rs: 1.95, fly: true,
    dod: ['trap'],
    jah: { a: 'voz', b: 4, s: .24, o: [265.7, 50], okno: [[268, 60], [314, 60], [314, 75], [305, 78], [290, 79], [275, 77], [268, 72]] } }
};
/* Helikopteri i avioni iz ormara iz PixelLaba (15. 12. 2026.): svaki model ima iste slojeve kao početni (prazno i isus,
   Isusa je za upravljač naslikao PixelLab), a hodočasnik iz ormara sjedi u svom prozoru (jah.okno). Nema sloja oba
   (bezOba): dok lik nije složen, crta se Isus sam. rotori: [[sloj, stupac jarbola], …] (dvorotorni ima dva), elisa: red
   glavčine propelera (lopatice su svoj sloj i u letu se skupljaju i šire okomito), ispred: upornjaci i žice dvokrilca
   koji idu preko hodočasnika. Slojeve i mjere izrađuje alati/vozila_pixellab.py (vozila/plm.json). */
const PLM = { heli: {}, jet: {}, moto: {} };
PLM.heli.zeleni = Object.assign({ fly: true, bezOba: true }, {"ime":"heli_zeleni","id":["heli","zeleni"],"vel":0.58,"w":440,"h":182,"G":179,"ax":276.5,"mid":276.5,"span":[2,437],"hipP":[262,102],"hipJ":[336,112],"glavaJ":[330,53],"rs":1.6,"dod":["rotor"],"rotori":[["rotor",255]],"jah":{"a":"voz","b":4,"s":0.4,"o":[216.3,41.1],"okno":[[283,106],[241,106],[240,96],[240,94],[247,74],[249,70],[254,65],[260,63],[275,59],[284,59],[285,60],[285,64],[284,104]]}});
PLM.heli.nocni = Object.assign({ fly: true, bezOba: true }, {"ime":"heli_nocni","id":["heli","nocni"],"vel":0.58,"w":447,"h":176,"G":173,"ax":287.5,"mid":287.5,"span":[2,444],"hipP":[287,127],"hipJ":[362,104],"glavaJ":[341,72],"rs":1.6,"dod":["rotor"],"rotori":[["rotor",262]],"jah":{"a":"voz","b":4,"s":0.36,"o":[234.8,50.9],"okno":[[257,70],[318,70],[318,131],[257,131]]},"jahJ":{"s":0.36,"o":[294.9,57.6],"okno":[[329,70],[349,70],[359,105],[329,105]]}});
PLM.heli.tamni = Object.assign({ fly: true, bezOba: true }, {"ime":"heli_tamni","id":["heli","tamni"],"vel":0.58,"w":442,"h":159,"G":156,"ax":207,"mid":207,"span":[2,439],"hipP":[312,94],"hipJ":[353,97],"glavaJ":[343,57],"rs":1.6,"dod":["rotor"],"rotori":[["rotor",261]],"jah":{"a":"voz","b":4,"s":0.3,"o":[277.6,55.3],"okno":[[321,71],[321,96],[319,98],[305,98],[303,96],[303,71],[305,69],[319,69]]}});
PLM.heli.sivi = Object.assign({ fly: true, bezOba: true }, {"ime":"heli_sivi","id":["heli","sivi"],"vel":0.58,"w":414,"h":147,"G":144,"ax":256.5,"mid":256.5,"span":[2,411],"hipP":[273,80],"hipJ":[317,94],"glavaJ":[305,67],"rs":1.6,"dod":["rotor"],"rotori":[["rotor",214.5]],"jah":{"a":"voz","b":4,"s":0.26,"o":[243.8,50],"okno":[[297,80],[297,81],[278,84],[274,84],[270,83],[263,81],[261,80],[249,69],[249,66],[250,64],[252,62],[258,62],[268,63],[286,65],[293,66],[295,67]]}});
PLM.heli.dvorotorni = Object.assign({ fly: true, bezOba: true }, {"ime":"heli_dvorotorni","id":["heli","dvorotorni"],"vel":0.85,"w":459,"h":159,"G":156,"ax":206,"mid":206,"span":[2,456],"hipP":[312,98],"hipJ":[354,126],"glavaJ":[342,75],"rs":1.6,"dod":["rotor","rotor2"],"rotori":[["rotor",120],["rotor2",333]],"jah":{"a":"voz","b":4,"s":0.3,"o":[277.6,66.3],"okno":[[323,82],[323,100],[321,102],[303,102],[301,100],[301,82],[303,80],[321,80]]}});
PLM.heli.zlatni = Object.assign({ fly: true, bezOba: true }, {"ime":"heli_zlatni","id":["heli","zlatni"],"vel":0.58,"w":449,"h":185,"G":182,"ax":279.5,"mid":279.5,"span":[2,446],"hipP":[273,132],"hipJ":[345,111],"glavaJ":[319,79],"rs":1.6,"dod":["rotor"],"rotori":[["rotor",257]],"jah":{"a":"voz","b":4,"s":0.36,"o":[225.8,56.9],"okno":[[251,76],[295,76],[295,136],[251,136]]},"jahJ":{"s":0.36,"o":[272.9,64.6],"okno":[[305,76],[325,76],[343,111],[305,111]]}});
PLM.jet.dvokrilac = Object.assign({ fly: true, bezOba: true }, {"ime":"avion_dvokrilac","id":["avion","dvokrilac"],"vel":0.55,"w":449,"h":188,"G":185,"ax":351,"mid":351,"span":[2,446],"hipP":[239,73],"hipJ":[298,72],"glavaJ":[299,36],"rs":1.95,"dod":["elisa","ispred"],"elisa":74,"jah":{"a":"voz","b":4,"s":0.44,"o":[183.2,15.7],"okno":[[269,27],[269,58],[253,72],[247,76],[244,77],[240,78],[229,78],[209,67],[209,23],[264,23],[268,26]]}});
PLM.jet.akrobat = Object.assign({ fly: true, bezOba: true }, {"ime":"avion_akrobat","id":["avion","akrobat"],"vel":0.55,"w":465,"h":170,"G":167,"ax":329.5,"mid":329.5,"span":[2,462],"hipP":[234,58],"hipJ":[305,62],"glavaJ":[286,26],"rs":1.95,"dod":["elisa"],"elisa":72,"jah":{"a":"voz","b":4,"s":0.33,"o":[200.4,17.5],"okno":[[249,62],[231,62],[214,47],[208,40],[208,39],[217,36],[224,34],[236,31],[246,29],[252,28],[256,28],[259,31],[261,34],[261,39],[258,51]]}});
PLM.jet.hidroavion = Object.assign({ fly: true, bezOba: true }, {"ime":"avion_hidroavion","id":["avion","hidroavion"],"vel":0.55,"w":457,"h":184,"G":181,"ax":337.5,"mid":337.5,"span":[2,454],"hipP":[285,63],"hipJ":[316,66],"glavaJ":[331,27],"rs":1.95,"dod":["elisa"],"elisa":69,"jah":{"a":"voz","b":4,"s":0.29,"o":[248.2,26.6],"okno":[[273,55],[273,44],[275,42],[290,42],[294,49],[298,57],[298,64],[297,64]]}});
PLM.jet.putnicki = Object.assign({ fly: true, bezOba: true }, {"ime":"avion_putnicki","id":["avion","putnicki"],"vel":1.1,"w":498,"h":196,"G":193,"ax":317,"mid":317,"span":[2,495],"hipP":[424,109],"hipJ":[445,109],"glavaJ":[441,92],"rs":1.95,"dod":["trap"],"jah":{"a":"voz","b":4,"s":0.22,"o":[397.6,82.3],"okno":[[417,93],[432,93],[432,113],[417,113]]}});
PLM.jet.retro = Object.assign({ fly: true, bezOba: true }, {"ime":"avion_retro","id":["avion","retro"],"vel":0.55,"w":464,"h":167,"G":164,"ax":305.5,"mid":305.5,"span":[2,461],"hipP":[276,59],"hipJ":[336,64],"glavaJ":[322,39],"rs":1.95,"dod":["trap"],"jah":{"a":"voz","b":4,"s":0.28,"o":[245.4,27.2],"okno":[[272,62],[255,61],[253,57],[252,54],[252,49],[255,46],[263,44],[268,43],[274,42],[282,41],[293,40],[300,40],[300,41],[295,61],[290,62]]}});
PLM.jet.mlazni = Object.assign({ fly: true, bezOba: true }, {"ime":"avion_mlazni","id":["avion","mlazni"],"vel":0.55,"w":496,"h":169,"G":166,"ax":267.5,"mid":267.5,"span":[2,493],"hipP":[289,68],"hipJ":[357,83],"glavaJ":[335,52],"rs":1.95,"dod":["trap"],"jah":{"a":"voz","b":4,"s":0.27,"o":[262.6,39.7],"okno":[[310,53],[310,66],[303,72],[298,72],[288,70],[286,69],[269,58],[268,57],[268,56],[269,55],[276,54],[287,53]]}});
PLM.jet.stealth = Object.assign({ fly: true, bezOba: true }, {"ime":"avion_stealth","id":["avion","stealth"],"vel":0.55,"w":469,"h":140,"G":137,"ax":248.5,"mid":248.5,"span":[2,466],"hipP":[300,44],"hipJ":[375,54],"glavaJ":[344,28],"rs":1.95,"dod":["trap"],"jah":{"a":"voz","b":4,"s":0.26,"o":[277.8,16.2],"okno":[[322,47],[316,47],[311,46],[308,45],[291,37],[289,35],[289,34],[292,33],[306,31],[316,30],[327,30],[328,34],[328,40]]}});
PLM.jet.krilo = Object.assign({ fly: true, bezOba: true }, {"ime":"avion_krilo","id":["avion","krilo"],"vel":0.55,"w":445,"h":124,"G":121,"ax":259,"mid":259,"span":[2,442],"hipP":[269,24],"hipJ":[335,34],"glavaJ":[303,3],"rs":1.95,"dod":["trap"],"jah":{"a":"voz","b":4,"s":0.27,"o":[233.6,-6.3],"okno":[[245,28],[245,8],[248,7],[260,4],[290,4],[291,7],[294,25],[294,28]]}});
/* Motori iz ormara iz PixelLaba (18. 12. 2026.): šest praznih motora iz PixelLab galerije (crtež iz koda bio je predložak), a
   Isus i naslikani hodočasnik dolaze sa sportskog motora (PLV.moto), nagnuti tako da Isusu šaka dođe na ručku. Motori su
   produženi (sjedalo, okvir i ispuh između stražnjeg kotača i spremnika), da hodočasnik ima svoje sjedalo. Hodočasnik
   iz ormara sjedi straga kao na sportskom (jah), a Isus se crta preko njega. Kotači su svoj sloj (kotaci): kad motor stoji,
   crta se nezakrenut, a u vožnji se svaki kotač (kotaci: središte i polumjer) vrti ispod slike; vilica, krak i ispuh stoje.
   Boja iz ormara preboja samo lak (maska lak: karoserija; kod trkaćeg zlatni ukrasi, kod električnog bijela oplata).
   Slojeve i mjere izrađuje alati/motori_pixellab.py (alati/izvori/vozila/plm_moto.json). */
PLM.moto.cruiser = {"ime":"moto_cruiser","id":["moto","cruiser"],"vel":0.34,"w":331,"h":248,"G":245,"ax":165.0,"span":[2,328],"hipP":[84,151],"hipJ":[132,155],"glavaJ":[118,14],"rs":6.8,"dod":["kotaci"],"lak":"lak","kotaci":[[55.3,201.7,36],[284.8,200.5,36]],"jah":{"a":"mag","b":0,"s":1.04,"o":[-55,-24],"dalje":true}};
PLM.moto.klasik = {"ime":"moto_klasik","id":["moto","klasik"],"vel":0.34,"w":322,"h":260,"G":257,"ax":160.5,"span":[2,319],"hipP":[77,151],"hipJ":[125,146],"glavaJ":[134,5],"rs":6.8,"dod":["kotaci"],"lak":"lak","kotaci":[[46.9,212.4,36],[275.8,214.1,36]],"jah":{"a":"mag","b":0,"s":1.04,"o":[-62,-24],"dalje":true}};
PLM.moto.kros = {"ime":"moto_kros","id":["moto","kros"],"vel":0.34,"w":319,"h":270,"G":267,"ax":159.0,"span":[2,316],"hipP":[72,151],"hipJ":[120,145],"glavaJ":[125,3],"rs":6.8,"dod":["kotaci"],"lak":"lak","kotaci":[[46.1,221.4,36],[271.5,222.2,36]],"jah":{"a":"mag","b":0,"s":1.04,"o":[-67,-24],"dalje":true}};
PLM.moto.enduro = {"ime":"moto_enduro","id":["moto","enduro"],"vel":0.34,"w":323,"h":269,"G":266,"ax":161.0,"span":[2,320],"hipP":[79,151],"hipJ":[127,150],"glavaJ":[141,9],"rs":6.8,"dod":["kotaci"],"lak":"lak","kotaci":[[46.9,221.1,36],[275.0,220.6,36]],"jah":{"a":"mag","b":0,"s":1.04,"o":[-60,-24],"dalje":true}};
PLM.moto.trkaci = {"ime":"moto_trkaci","id":["moto","trkaci"],"vel":0.34,"w":323,"h":268,"G":265,"ax":161.0,"span":[2,320],"hipP":[102,151],"hipJ":[150,156],"glavaJ":[193,21],"rs":6.8,"dod":["kotaci"],"lak":"lak","kotaci":[[47.0,219.5,33],[276.0,221.1,33]],"jah":{"a":"mag","b":0,"s":1.04,"o":[-37,-24],"dalje":true}};
PLM.moto.elektro = {"ime":"moto_elektro","id":["moto","elektro"],"vel":0.34,"w":325,"h":266,"G":263,"ax":162.0,"span":[2,322],"hipP":[83,151],"hipJ":[131,154],"glavaJ":[157,15],"rs":6.8,"dod":["kotaci"],"lak":"lak","kotaci":[[47.0,217.6,40],[277.5,218.4,40]],"jah":{"a":"mag","b":0,"s":1.04,"o":[-56,-24],"dalje":true}};
const PLVS = {};
function plvSlika(ime, tko) {
  const n = ime + '_' + tko; let o = PLVS[n]; if (o) return o;
  o = PLVS[n] = { ok: false, c: null, k: '' };
  const im = new Image(); im.decoding = 'async';
  im.onload = () => { o.im = im; o.ok = true; osvjeziSlicice(); };
  im.onerror = () => { o.err = true; };
  im.src = 'vozila/' + n + '.webp?v=' + VOZ_V;
  return o;
}
const plvSlojevi = P => (P.bezOba ? PLV_TKO.filter(t => t !== 'oba') : PLV_TKO).concat(P.dod || []);
// model vozila v (car, moto, heli, jet) za id iz ormara: početno vozilo iz PLV ili model iz PLM; null kad naslikanog nema
function plvModel(v, id) {
  const P = PLV[v]; if (!P) return null;
  if (!id || id === P.id[1]) return P;
  return (PLM[v] && PLM[v][id]) || null;
}
// učitaj slojeve modela koji igrač nosi (ormar), da budu spremni kad dođe dionica
function plvUcitajModel(v, id) { const P = !STARA_VOZ && plvModel(v, id); if (P) plvSlojevi(P).forEach(t => plvSlika(P.ime, t)); }
// naslikano vozilo za v (car, moto, heli, jet) s mjerilom sc (piksela scene po pikselu slike), ili null: tada staro vozilo
const PLV_GEO = {};
function plvVozilo(v) {
  if (STARA_VOZ || !PLV[v]) return null;
  const P = plvModel(v, ODJ[PLV[v].id[0]]); if (!P) return null;
  if (S && S.veh === v && S.plNe) return null;   // vožnja je počela sa starim vozilom (slike još nisu bile učitane): ne mijenja se usred vožnje
  if (!plvSlojevi(P).every(t => plvSlika(P.ime, t).ok)) return null;
  const sc = P.vel * likP(KD) / KD * VZK, k = P.ime + sc;
  return PLV_GEO[k] || (PLV_GEO[k] = Object.assign({}, P, { pl: true, sc }));
}
// mjere vozila koje se crta: naslikano ako je spremno, inače staro iz VEH
function vozD(v) { return plvVozilo(v) || vzVozilo(v) || VEH[v]; }
// slika smanjena (ili povećana) na pv piksela zaslona po pikselu slike; povećanje najprije ide u cijelim pikselima, pa ostaje oštro
/* Boja iz ormara vrijedi i u vožnji (Prinz, 13. 12.): karoserija prazne slike preboja se istim postupkom kao sličica u ormaru
   (Ormar.prebojajVozilo), a u slojevima s Isusom i hodočasnikom mijenjaju se samo pikseli karoserije, pa likovi ostaju svojih boja. */
const plvHex = V => { const k = (ODJ.boje || {})[V.id[0]]; return k && k !== 'izvorna' && window.Ormar && Ormar.hexBoje ? Ormar.hexBoje(k) : null; };
/* Lak auta u boji iz ormara (14. 12.): prebojavaju se samo pikseli iz maske laka (V.lak; staklo, naplatci, gume, svjetla i
   tamni obrub nisu u njoj). Svjetlina piksela prema srednjoj svjetlini laka vodi novu boju: tamnije je sjena te boje,
   svjetlije ide prema bijeloj (odsjaj). Zato je cijeli auto jednake boje, a sjene i odsjaji ostaju gdje su naslikani.
   Isto računa alati/auto_lak.py za pregled. */
function plvLak(c, mk, hex) {
  const W = c.width, H = c.height, o = document.createElement('canvas'); o.width = W; o.height = H;
  const g = o.getContext('2d', { willReadFrequently: true });
  g.drawImage(mk, 0, 0); const M = g.getImageData(0, 0, W, H).data;
  g.clearRect(0, 0, W, H); g.drawImage(c, 0, 0); const id = g.getImageData(0, 0, W, H), d = id.data;
  const t = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), Y = i => (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255;
  const ys = []; for (let i = 0; i < d.length; i += 4) if (M[i + 3] && d[i + 3]) ys.push(Y(i));
  if (!ys.length) return o;
  ys.sort((a, b) => a - b); const ref = ys[ys.length >> 1];
  for (let i = 0; i < d.length; i += 4) {
    if (!M[i + 3] || !d[i + 3]) continue;
    const k = Y(i) / ref, a = Math.min(1, (k - 1) * 1.2);
    for (let j = 0; j < 3; j++) d[i + j] = Math.round(255 * Math.max(0, Math.min(1, k <= 1 ? t[j] * k ** 1.1 : t[j] + (1 - t[j]) * a)));
  }
  g.putImageData(id, 0, 0); return o;
}
function plvObojena(V, tko, hex) {
  const o = plvSlika(V.ime, tko);
  if (tko === 'kotaci') return hex && o.ok && !V.lak ? plvKotaciBoja(V, o, hex) : o;   // s maskom laka kotači ostaju svoje boje
  if (!hex || !o.ok || !['prazno', 'isus', 'oba'].includes(tko)) return o;
  const n = V.ime + '_' + tko + hex; let r = PLVS[n]; if (r) return r;
  const p = plvSlika(V.ime, 'prazno'); if (!p.ok || !Ormar.prebojajVozilo) return o;
  const mk = V.lak && plvSlika(V.ime, V.lak);
  if (mk && !mk.ok && !mk.err) return o;   // maska laka se još učitava: dotad izvorna boja (ne sprema se)
  const W = V.w, H = V.h, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(o.im, 0, 0); const obojena = mk && mk.ok ? plvLak(c, mk.im, hex) : Ormar.prebojajVozilo(c, hex);
  if (tko !== 'prazno') {
    // likovi (Isus, naslikani hodočasnik) = pikseli bitno drukčiji od praznog vozila (zbroj razlika ≥ 45), bez tankih crta
    // (prozor i okvir vrata koji su u toj slici malo drukčije naslikani): maska se suzi i proširi za 1 px, pa joj se doda
    // rub od 1 px gdje se slike barem malo razlikuju. Unutar maske ostaje izvorni piksel, izvan nje prebojani.
    const A = g.getImageData(0, 0, W, H).data; g.clearRect(0, 0, W, H); g.drawImage(p.im, 0, 0); const B = g.getImageData(0, 0, W, H).data;
    const N = W * H, d = new Uint16Array(N);
    for (let i = 0, j = 0; j < N; i += 4, j++) d[j] = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]);
    const sve = (M, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H || !M[yy * W + xx]) return 0; } return 1; };
    const neko = (M, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && M[yy * W + xx]) return 1; } return 0; };
    const M = new Uint8Array(N), E = new Uint8Array(N), O = new Uint8Array(N), F = new Uint8Array(N);
    for (let j = 0; j < N; j++) M[j] = d[j] >= 45;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (M[y * W + x]) E[y * W + x] = sve(M, x, y);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) O[y * W + x] = neko(E, x, y);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = y * W + x; F[j] = O[j] || (d[j] >= 12 && neko(O, x, y)); }
    const gc = obojena.getContext('2d'), R = gc.getImageData(0, 0, W, H);
    for (let i = 0, j = 0; j < N; i += 4, j++) if (F[j]) { R.data[i] = A[i]; R.data[i + 1] = A[i + 1]; R.data[i + 2] = A[i + 2]; R.data[i + 3] = A[i + 3]; }
    gc.putImageData(R, 0, 0);
  }
  r = PLVS[n] = { ok: true, im: obojena, c: null, k: '' }; return r;
}
/* kotači motora u boji iz ormara: preboja se cijeli motor s kotačima preko njega (da glavna boja bude ista kao na praznom
   motoru), pa se zadrže samo pikseli kotača */
function plvKotaciBoja(V, o, hex) {
  const n = V.ime + '_kotaci' + hex; let r = PLVS[n]; if (r) return r;
  const p = plvSlika(V.ime, 'prazno'); if (!p.ok || !window.Ormar || !Ormar.prebojajVozilo) return o;
  const c = document.createElement('canvas'); c.width = V.w; c.height = V.h; const g = c.getContext('2d');
  g.drawImage(p.im, 0, 0); g.drawImage(o.im, 0, 0);
  const b = Ormar.prebojajVozilo(c, hex), gb = b.getContext('2d'); gb.globalCompositeOperation = 'destination-in'; gb.drawImage(o.im, 0, 0);
  r = PLVS[n] = { ok: true, im: b, c: null, k: '' }; return r;
}
function plvPlatno(V, tko, pv, hex = null) {
  const o = plvObojena(V, tko, hex); if (!o.ok) return null;
  const k = pv.toFixed(4); if (o.k === k && o.c) return o.c;
  const W = Math.max(1, Math.round(V.w * pv)), H = Math.max(1, Math.round(V.h * pv)), platno = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let src = o.im, sw = V.w, sh = V.h;
  if (pv > 1) { const n = Math.ceil(pv), t = platno(sw * n, sh * n), g = t.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, t.width, t.height); src = t; sw = t.width; sh = t.height; }
  while (sw / 2 >= W) { const t = platno(Math.round(sw / 2), Math.round(sh / 2)), g = t.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, t.width, t.height); src = t; sw = t.width; sh = t.height; }
  const c = platno(W, H), g = c.getContext('2d'); g.imageSmoothingEnabled = sw !== W; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, W, H);
  o.c = c; o.k = k; return c;
}
// crta naslikano vozilo; vraća isto što i drawVehicle (hj je ovdje mjesto za oblačić iznad Isusove glave), ili null dok slika nije spremna
// Isus bez motora (isus minus prazno): crta se preko hodočasnika koji ga drži straga
function plvIsusSam(V) {
  const n = V.ime + '_isussam'; let o = PLVS[n]; if (o) return o.ok ? o : null;
  const a = plvSlika(V.ime, 'isus'), b = plvSlika(V.ime, 'prazno'); if (!a.ok || !b.ok) return null;
  const c = document.createElement('canvas'); c.width = V.w; c.height = V.h; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(b.im, 0, 0); const B = g.getImageData(0, 0, V.w, V.h).data; g.clearRect(0, 0, V.w, V.h); g.drawImage(a.im, 0, 0);
  const D = g.getImageData(0, 0, V.w, V.h), A = D.data;
  for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]) < 6) A[i + 3] = 0;
  g.putImageData(D, 0, 0);
  o = PLVS[n] = { ok: true, im: c, c: null, k: '' }; return o;
}
// igračev lik u naslikanom vozilu: sličica b animacije a iz likovi/put (GhibliPut.jahac), u mjerilu jah.s, po želji odrezan prozorom
function plvJahac(V, a, b, ex, ey, pv, g = ctx) {
  const F = window.GhibliPut && GhibliPut.jahac(a, b), J = V.jah; if (!F) return false;
  const k = pv * J.s, x = Math.round(ex + (J.o[0] + F.x0 * J.s) * pv), y = Math.round(ey + J.o[1] * pv);
  g.save();
  if (J.okno && a === 'voz') { g.beginPath(); J.okno.forEach(([px, py], i) => (i ? g.lineTo : g.moveTo).call(g, ex + px * pv, ey + py * pv)); g.closePath(); g.clip(); }
  g.imageSmoothingEnabled = k < 1; g.imageSmoothingQuality = 'high';
  g.drawImage(F.c, F.sx, F.sy, F.W, F.H, x, y, Math.round(F.W * k), Math.round(F.H * k));
  g.restore(); return true;
}
// Isus iz igre (likovi/put, bočno, stoji: kroz bočni prozor kabine vidi se gornji dio) umjesto naslikanog: F je
// GhibliPut.okvir('j', 'kabina'), jahJ mjerilo, ishodište 256-prostora i okno prozora; ćelija počinje na stupcu 48
function plvIsus(V, F, ex, ey, pv, g) {
  const J = V.jahJ, k = pv * J.s, x = Math.round(ex + (J.o[0] + 48 * J.s) * pv), y = Math.round(ey + J.o[1] * pv);
  g.save(); g.beginPath(); J.okno.forEach(([px, py], i) => (i ? g.lineTo : g.moveTo).call(g, ex + px * pv, ey + py * pv)); g.closePath(); g.clip();
  g.imageSmoothingEnabled = k < 1; g.imageSmoothingQuality = 'high';
  g.drawImage(F.sh, F.sx, F.sy, F.W, F.H, x, y, Math.round(F.W * k), Math.round(F.H * k));
  g.restore();
}
// naslikano vozilo (s Isusom i hodočasnikom) u kontekst g: ex, ey gornji lijevi kut slike, pv piksela po pikselu slike.
// vrti: kotači i rotor se vrte (kut, f). Vraća false dok slike nisu spremne.
function plvCrtaj(g, V, ex, ey, pv, o, f, vrti, kut) {
  // hodočasnik iz ormara (kad je složen) umjesto naslikanog dječaka; na motoru ispod je prazan motor, a Isus ide preko
  const J = o.p && V.jah && window.GhibliPut && GhibliPut.jahac(V.jah.a, V.jah.b) && (!V.jah.dalje || (GhibliPut.jahac(V.jah.a + 'i', V.jah.b) && plvIsusSam(V)));
  const tko0 = o.p ? (J ? (V.jah.dalje ? 'prazno' : 'isus') : V.bezOba ? 'isus' : 'oba') : o.j ? 'isus' : 'prazno';
  // Isus iz igre (kad je učitan) crta se preko praznog vozila; dotad naslikani
  const JI = tko0 === 'isus' && V.jahJ && window.GhibliPut && GhibliPut.okvir('j', 'kabina'), tko = JI ? 'prazno' : tko0;
  const hex = o.slicica ? o.hex || null : plvHex(V);   // sličice: boja koju pošalje ormar (inače izvorna)
  const c = plvPlatno(V, tko, pv, hex);
  if (!c) return false;
  const a = o.alpha ?? 1, sloj = n => plvPlatno(V, n, pv);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = a;
  if (V.kotaci) {   // motori iz ormara: kotači ispod slike; u vožnji se svaki vrti oko svog središta
    const d = plvPlatno(V, 'kotaci', pv, hex);
    if (d && !vrti) g.drawImage(d, ex, ey);
    else if (d) for (const [cx, cy, r] of V.kotaci) {
      const X = ex + cx * pv, Y = ey + cy * pv;
      g.save(); g.beginPath(); g.arc(X, Y, r * pv, 0, Math.PI * 2); g.clip(); g.translate(X, Y); g.rotate(kut);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(d, -cx * pv, -cy * pv); g.restore();
    }
  }
  if (V.zbice) {
    const d = !vrti && sloj('zbice');
    if (d) g.drawImage(d, ex, ey);
    else for (const [cx, cy, r0, r1, k0] of V.zbice) {   // osam žbica, vrte se ispod slike (disk kočnice i obruč ih pokriju)
      g.save(); g.translate(ex + cx * pv, ey + cy * pv); g.scale(pv, pv); g.rotate(k0 + kut);
      for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = '#0c0d13'; g.fillRect(r0, -2.8, r1 - r0, 5.6); g.fillStyle = '#2a2c34'; g.fillRect(r0, -1.3, r1 - r0, 2.6); }
      g.restore();
    }
  }
  for (const [n, st] of V.rotori || (V.rotor ? [['rotor', V.rotor]] : [])) {
    const d = sloj(n);
    if (d) {
      const mx = ex + st * pv, k = vrti ? [1, .7, .16, .7][f % 4] : 1;   // lopatice gledane s boka: u letu se skupljaju i šire
      if (vrti) { g.globalAlpha = a * .22; g.drawImage(d, ex, ey); g.globalAlpha = a; }
      g.drawImage(d, 0, 0, d.width, d.height, Math.round(mx - (mx - ex) * k), ey, Math.round(d.width * k), d.height);
    }
  }
  if (J && V.jah.dalje) plvJahac(V, V.jah.a + 'i', V.jah.b, ex, ey, pv, g);   // daljnja noga iza motora
  g.drawImage(c, ex, ey);
  if (JI) plvIsus(V, JI, ex, ey, pv, g);
  if (J) { plvJahac(V, V.jah.a, V.jah.b, ex, ey, pv, g); if (V.jah.dalje) { const d = plvPlatno(V, 'isussam', pv); if (d) g.drawImage(d, ex, ey); } }
  if (J && V.dod && V.dod.includes('ispred')) { const d = sloj('ispred'); if (d) g.drawImage(d, ex, ey); }   // upornjaci dvokrilca preko hodočasnika
  if (V.elisa !== undefined) {   // propeler: lopatice gledane s boka; u vožnji i letu se skupljaju i šire oko glavčine, uz blijedi krug
    const d = sloj('elisa');
    if (d) {
      const my = ey + V.elisa * pv, k = vrti ? [1, .7, .16, .7][f % 4] : 1;
      if (vrti) { g.globalAlpha = a * .22; g.drawImage(d, ex, ey); g.globalAlpha = a; }
      g.drawImage(d, 0, 0, d.width, d.height, ex, Math.round(my - (my - ey) * k), d.width, Math.round(d.height * k));
    }
  }
  if (V.dod && V.dod.includes('trap') && (o.alt || 0) < 6) { const d = sloj('trap'); if (d) g.drawImage(d, ex, ey); }
  if (V.kot && vrti) for (const [cx, cy, r] of V.kot) {   // naplatak: krug iz iste slike, zakrenut
    const X = ex + cx * pv, Y = ey + cy * pv;
    g.save(); g.beginPath(); g.arc(X, Y, r * pv, 0, Math.PI * 2); g.clip(); g.translate(X, Y); g.rotate(kut); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(c, -cx * pv, -cy * pv); g.restore();
  }
  g.restore(); g.globalAlpha = 1;
  return true;
}
function drawVehiclePL(V, x, f, o) {
  const T = vozT(V, x, o.alt || 0), vrti = !!(o.moving || (S.step && S.step.k === 'varr')), m = S.vm || 1;
  if (m > .999) {
    if (!plvCrtaj(ctx, V, T.ex, T.ey, T.pv, o, f, vrti, S.ph * .48)) return null;
    return { hp: [T.sx(V.hipP[0]), T.sy(V.hipP[1])], hj: [T.sx(V.glavaJ[0]), T.sy(V.glavaJ[1]) + 18], jStand: null };
  }
  // smanjeno vozilo (široki ekran): nacrta se u punoj veličini na pomoćno platno, pa umanji oko točke na kojoj stoji
  // (stupac ax, red tla), glatko, bez skokova po cijelim pikselima
  const mx = Math.ceil(V.w * T.pv * .25), my = Math.ceil(V.h * T.pv * .35), W = Math.ceil(V.w * T.pv) + 2 * mx, H = Math.ceil(V.h * T.pv) + 2 * my;
  const c = VMC || (VMC = document.createElement('canvas')); if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  if (!plvCrtaj(g, V, mx, my, T.pv, Object.assign({}, o, { alpha: 1 }), f, vrti, S.ph * .48)) return null;
  const ax = T.ex + (V.ax + .5) * T.pv, ay = T.ey + (V.G + 1) * T.pv;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = o.alpha ?? 1; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c, 0, 0, W, H, ax + (T.ex - mx - ax) * m, ay + (T.ey - my - ay) * m, W * m, H * m);
  ctx.restore();
  const tocka = (lx, ly) => [(ax + (T.ex + lx * T.pv - ax) * m) / KD, (ay + (T.ey + ly * T.pv - ay) * m) / KD - TOPR];
  const hj = tocka(V.glavaJ[0], V.glavaJ[1]); hj[1] += 18 * m;
  return { hp: tocka(V.hipP[0], V.hipP[1]), hj, jStand: null };
}
if (!STARA_VOZ) setTimeout(() => Object.values(PLV).forEach(P => plvSlojevi(P).forEach(t => plvSlika(P.ime, t))), 1500);   // učitaj unaprijed, nakon prvog prikaza

/* ===== MAGARAC I TANDEM IZ PIXELLABA (PR #62) S JAHAČEM IZ ORMARA (faza 3) =====
   Slojevi vozila dolaze iz vozila/ (vozila.js): sivi magarac, Isus koji ga vodi za uže, stremeni (po obući) i uzde;
   plavi tandem s Isusom koji vozi naprijed. Jahač je igračev lik iz ormara (likovi/put/put.js, GhibliPut.jahac): bliži
   dio ispred magarca ili bicikla, daljnja noga iza. Za svaki od 24 kadra vozila put.json kaže koju sličicu jahanja ili
   pedaliranja uzeti i gdje stoji (iz #62). Platno vozila je u pikselima lika, pa su jahač i Isus veliki kao na putu.
   Mjere su u pikselima platna: ax stupac koji stoji na x vozila, G red tla, span rubovi, hipP gdje hodočasnik sjeda
   (skok), jx stupac Isusovih nogu uz magarca, glava mjesto oblačića iznad Isusove glave. Dok se slike vozila ili lik ne
   učitaju, crta se staro vozilo iz koda. */
let VZ = null, VZ_L = null;
const VZG = {
  donkey: { ime: 'magarac', ax: 108, span: [18, 282], hipP: [112, 150], jx: 240, glava: [234, 90] },
  bike: { ime: 'tandem', ax: 100, span: [7, 255], hipP: [86, 148], glava: [175, 24], isusNaVozilu: true }
};
const VZ_GEO = {};
function vzUcitaj() { if (VZ_L || STARA_VOZ || !window.Vozila) return; VZ_L = Vozila.ucitaj('vozila/').then(v => { VZ = v; osvjeziSlicice(); }).catch(() => {}); }
if (!STARA_VOZ) setTimeout(vzUcitaj, 1500);
function vzVozilo(v) {
  const G = VZG[v]; if (!G || STARA_VOZ || !VZ || !window.GhibliPut) return null;
  if (S && S.veh === v && S.plNe) return null;   // vožnja je počela sa starim vozilom: ne mijenja se usred vožnje
  const K = GhibliPut.vozila62(), sp = GhibliPut.spol();
  if (!K || !K[G.ime] || !sp || !GhibliPut.jahac(v === 'donkey' ? 'mag' : 'ped', 0)) return null;   // jahač još nije složen
  const e = VZ.velicina(G.ime), vel = GhibliPut.kP, sc = vel * likP(KD) / KD, k = v + sc;
  return VZ_GEO[k] || (VZ_GEO[k] = Object.assign({ vz: true, pl: true, sc, w: e.sirina, h: e.visina, G: e.tlo, ms: e.ms, kadrova: e.kadrova, jx: G.jx || 0,
    rs: (LIK.W / LIK.WS) / vel }, G));
}
// magarac ili tandem u kontekst g: ex, ey gornji lijevi kut platna vozila, pv piksela po pikselu platna, kad kadar (0–23)
function vzCrtaj(g, V, v, ex, ey, pv, o, kad) {
  const sp = GhibliPut.spol() === 'z' ? 'z' : 'm', jah = sp === 'z' ? 'cura' : 'decko';
  const e = VZ.m.vozila[V.ime]; kad = ((kad % e.kadrova) + e.kadrova) % e.kadrova;
  const [b, ox, oy] = GhibliPut.vozila62()[V.ime][sp][kad], ani = v === 'donkey' ? 'mag' : 'ped', obuca = GhibliPut.obuca62();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = o.alpha ?? 1; g.imageSmoothingEnabled = pv < 1; g.imageSmoothingQuality = 'high';
  const jahac = dio => {   // dio: '' bliži dio, 'i' daljnja noga
    const F = GhibliPut.jahac(ani + dio, b); if (!F) return;
    g.drawImage(F.c, F.sx, F.sy, F.W, F.H, Math.round(ex + (ox + F.x0) * pv), Math.round(ey + oy * pv), Math.round(F.W * pv), Math.round(F.H * pv));
  };
  const sloj = ime => VZ._jedan(g, V.ime, jah, ime, kad, ex, ey, pv);
  const stremen = ime => { if (!sloj(ime + ':' + obuca)) sloj(ime + ':bos'); };
  for (const sl of e.slojevi) {
    if (sl === 'sjena') continue;   // sjenu crta scena (kao kod ostalih vozila)
    if (sl === '@iza') { if (o.p) jahac('i'); continue; }
    if (sl === '@ispred') { if (o.p) jahac(''); continue; }
    if (sl.endsWith('@obuca')) { if (o.p) stremen(sl.split('@')[0]); continue; }
    if (sl === 'uzde' && !o.p) continue;
    if (sl === 'isus' && !o.j) continue;
    if (sl === 'prasina' && !o.moving) continue;
    sloj(sl);
  }
  g.restore(); g.globalAlpha = 1;
}
function drawVehicleVZ(V, v, x, o) {
  const T = vozT(V, x, o.alt || 0);
  vzCrtaj(ctx, V, v, T.ex, T.ey, T.pv, o, o.moving ? Math.floor(performance.now() / V.ms) : 0);
  const glava = [T.sx(V.glava[0]), T.sy(V.glava[1])];
  return { hp: [T.sx(V.hipP[0]), T.sy(V.hipP[1])], hj: [glava[0] - 1, glava[1] + 22], glava, jStand: v === 'donkey' ? [Math.round(T.sx(V.jx)), FEET] : null };
}

/* ===== REKVIZITI I POSTAJE ===== */
const C2 = { s: '#e9dcc0', terra: '#c8643c', roof: '#c4513a', dome: '#93a7b8', door: '#5a4630', win: '#3a2c24', blue: '#2f6fb3', brick: '#c98e5f', brick2: '#e8d2b0', tile: '#a8502e', grey: '#8f9aa6' };
const cross = (P, x, y, c = '#6b5a3a') => { P.R(x, y - 6, 1, 6, c); P.R(x - 2, y - 4, 5, 1, c); };
const cren = (P, x, y, w, c) => { for (let i = 0; i < w; i += 4) P.R(x + i, y - 2, 2, 2, c); };
const arch = (P, x, y, w, h, c) => { P.R(x, y + 1, w, h - 1, c); P.R(x + 1, y, w - 2, 1, c); };
const litArch = (P, x, y, w, h) => { P.lit(x, y + 1, w, h - 1); P.R(x + 1, y, w - 2, 1, C2.win); };
function house(P, x, w, h, wall, roof, pitch, o = {}) {
  const y = o.base - h; P.R(x, y, w, h, wall); P.R(x + Math.round(w * .7), y, Math.round(w * .3), h, shade(wall, -.08));
  if (pitch) { const cx = x + Math.round(w * .72), cy = y - Math.round(w * pitch * .45); P.R(cx, cy - 4, 2, 5, shade(wall, -.3)); P.R(cx - 1, cy - 5, 4, 1, shade(wall, -.4)); P.smoke(cx, cy - 7); P.T([[x - 2, y + 1], [x + w / 2, y - Math.round(w * pitch)], [x + w + 2, y + 1]], roof); } else P.R(x - 1, y - 2, w + 2, 2, roof);
  P.lit(x + 2, y + 3, 3, 3); if (w > 18) P.lit(x + w - 6, y + 3, 3, 3); if (o.shut) { P.R(x + 1, y + 3, 1, 3, o.shut); P.R(x + 5, y + 3, 1, 3, o.shut); }
  P.R(x + Math.round(w / 2) - 1, y + h - 6, 3, 6, o.door || C2.door);
}
// [širina, visina, crtež, tekstura]
const PROPS = {
  pine: [26, 30, P => { P.L(12, 29, 13, 9, '#6b4a2a', 2); P.E(13, 6, 12, 4, '#3f6b3a'); P.E(9, 4, 7, 2, '#4f7d45'); }, 'leaf'],
  cypress: [8, 32, P => { P.R(3, 29, 2, 3, '#6b4a2a'); P.E(4, 15, 3, 14, '#2f5a34'); P.E(3, 13, 1, 9, '#3e7044'); }, 'leaf'],
  olive: [24, 24, P => { P.L(11, 23, 10, 13, '#6b4a2a', 2); P.E(12, 9, 10, 6, '#7d9a5a'); P.E(8, 6, 5, 3, '#93ad72'); P.E(16, 11, 4, 3, '#6f8c4e'); }, 'leaf'],
  palm: [26, 32, P => { P.L(12, 31, 14, 8, '#8a6a3e', 2); for (const [dx, dy] of [[-11, 4], [-8, -3], [0, -6], [8, -3], [11, 5]]) P.L(14, 7, 14 + dx, 7 + dy, '#4f7d3a', 2); }, 'leaf'],
  houseIt: [26, 22, P => house(P, 2, 22, 16, '#e3b77a', C2.terra, .25, { base: 22, shut: '#5d8a5a' }), 'brick'],
  aqueduct: [62, 26, P => { P.R(0, 0, 62, 5, '#d3b182'); for (let i = 0; i < 4; i++) { P.R(i * 16, 5, 16, 21, '#d9b98a'); P.E(i * 16 + 8, 14, 5, 4, '#7d6648', true); P.R(i * 16 + 3, 14, 11, 12, '#7d6648'); } }, 'brick'],
  houseHr: [26, 24, P => house(P, 2, 22, 16, '#e9dfc8', C2.roof, .35, { base: 24, shut: '#4f6f8a' }), 'brick'],
  chapelHr: [22, 30, P => { house(P, 2, 18, 16, '#e6dbc2', C2.roof, .45, { base: 30 }); P.R(8, 2, 6, 6, '#e6dbc2'); P.R(10, 4, 2, 3, '#8a6a2a'); cross(P, 11, 2); }, 'brick'],
  suhozid: [40, 8, P => { P.R(0, 1, 40, 7, '#d6ccb6'); for (let i = 0; i < 10; i++) { P.R(i * 4 + (i % 2), 3, 3, 1, '#b5aa92'); P.R(i * 4 + 2, 6, 3, 1, '#b5aa92'); } }],
  lavender: [32, 7, P => { for (let i = 0; i < 6; i++) { P.E(3 + i * 5, 4, 2, 3, '#8f79b8'); P.X(3 + i * 5, 1, '#b39ce0'); } }, 'leaf'],
  rocks: [18, 7, P => { P.T([[0, 7], [3, 2], [8, 1], [11, 7]], '#a3a39b'); P.T([[9, 7], [12, 3], [17, 3], [18, 7]], '#8f8f88'); }],
  milestone: [6, 14, P => { P.R(0, 2, 6, 12, '#d4cdbb'); P.E(3, 2, 3, 2, '#d4cdbb', true); P.R(1, 6, 4, 1, '#9a917c'); P.R(1, 9, 4, 1, '#9a917c'); }],
  slateHouse: [26, 24, P => house(P, 2, 22, 17, '#d2c8b4', '#5e6066', .3, { base: 24 }), 'brick'],
  poplar: [8, 36, P => { P.R(3, 33, 2, 3, '#6b4a2a'); P.E(4, 17, 3, 16, '#6f9a4e'); P.E(5, 15, 1, 10, '#86b062'); }, 'leaf'],
  brickChapel: [22, 28, P => { P.R(2, 14, 18, 14, C2.brick); for (let y = 16; y < 28; y += 3) P.R(2, y, 18, 1, C2.brick2); P.T([[0, 15], [11, 9], [22, 15]], C2.tile); P.R(8, 4, 6, 6, C2.brick); P.T([[7, 5], [11, 0], [15, 5]], C2.tile); P.R(10, 22, 3, 6, '#5a3a24'); P.lit(5, 18, 2, 3); P.lit(15, 18, 2, 3); }],
  houseGr: [22, 18, P => { P.R(2, 4, 18, 14, '#f6f4ee'); P.R(14, 4, 6, 14, '#e4e0d6'); P.R(1, 2, 20, 2, '#e9e5dc'); P.lit(4, 7, 3, 3); P.R(10, 12, 3, 6, C2.blue); P.R(3, 7, 1, 3, C2.blue); P.R(7, 7, 1, 3, C2.blue); }],
  chapelGr: [18, 24, P => { P.R(1, 10, 16, 14, '#f6f4ee'); P.E(9, 10, 6, 5, C2.blue, true); cross(P, 9, 5, C2.blue); P.R(7, 17, 4, 7, C2.blue); }],
  orange: [20, 24, P => { P.R(9, 15, 2, 9, '#6b4a2a'); P.E(10, 9, 9, 8, '#4f7d3a'); for (const [x, y] of [[6, 6], [13, 9], [9, 13], [15, 5], [5, 11]]) P.X(x, y, '#f29a2e'); }, 'leaf'],
  houseTr: [28, 26, P => { P.R(3, 14, 22, 12, '#e0cfae'); P.R(1, 5, 26, 9, '#c98b52'); P.R(1, 13, 26, 1, '#8a5a32'); for (const x of [4, 11, 18]) P.lit(x, 7, 4, 4); P.T([[-1, 6], [14, 0], [29, 6]], C2.tile); P.R(12, 20, 4, 6, '#6b4a2a'); }],
  ruins: [20, 22, P => { P.R(0, 20, 20, 2, '#d9cfbc'); P.R(2, 2, 4, 18, '#ece3d1'); P.R(1, 0, 6, 2, '#ddd2bd'); P.R(9, 10, 4, 10, '#ece3d1'); P.R(15, 15, 4, 5, '#ece3d1'); P.R(3, 4, 1, 14, '#d6ccb8'); }],
  planeTree: [32, 34, P => { P.L(15, 33, 16, 18, '#7a5a3a', 3); P.E(16, 12, 15, 10, '#5f8f4a'); P.E(10, 8, 7, 5, '#73a35a'); }, 'leaf'],
  carob: [28, 24, P => { P.L(13, 23, 14, 12, '#6b4a2a', 2); P.E(14, 8, 13, 7, '#3f5f34'); P.E(18, 5, 6, 3, '#4f7340'); }, 'leaf'],
  houseHl: [24, 20, P => { P.R(2, 4, 20, 16, '#e6cf9f'); P.R(15, 4, 7, 16, '#d6bd8a'); P.R(1, 2, 22, 2, '#d9bf8c'); P.lit(4, 8, 5, 3); P.R(12, 14, 3, 6, '#6b4a2a'); }, 'brick'],
  sheep: [28, 10, P => { for (const x of [0, 15]) { P.E(x + 5, 4, 5, 3, '#f4f1ea'); P.E(x + 10, 2, 2, 2, '#3a3330'); P.R(x + 2, 7, 1, 3, '#3a3330'); P.R(x + 7, 7, 1, 3, '#3a3330'); } }],
  teaTable: [20, 10, P => { P.R(0, 4, 12, 1, '#8a5a32'); P.R(1, 5, 1, 5, '#6b4a2a'); P.R(10, 5, 1, 5, '#6b4a2a'); P.R(2, 1, 2, 3, '#c0392b'); P.R(7, 1, 2, 3, '#c0392b'); P.R(14, 6, 5, 4, '#8a5a32'); }]
};
/* Talijanski rekviziti uz cestu u finim pikselima: pinija, čempres, maslina, toskanska seoska kuća s golubinjakom,
   vanjskim stubama i lođom, rimski akvedukt s ciglenim pojasima i bršljanom, kapelica uz put s Gospom, cvjetna livada
   (mak, ivančice, različak, ljutić) i okrugle bale sijena. */
const PROPSF = {
  pineF: [44, 72, P => pinijaF(P, 20, 71, 66, 18)],
  cypressF: [14, 64, P => cempresF(P, 7, 63, 62)],
  oliveF: [30, 26, P => maslinaF(P, 15, 25, 1.25)],
  houseItF: [80, 64, P => {
    const G = 63, wall = '#e8c896', st = '#d9b98a';
    // golubinjak (toranj) iza krova
    kamenZid(P, 30, G - 56, 16, 30, wall, 2); P.R(30, G - 56, 1, 30, shade(wall, -.12)); for (let y = G - 52; y < G - 44; y += 3) for (let x = 33; x < 44; x += 3) P.X(x, y, '#4a3626');
    crijep(P, 28, G - 60, 20, 2); P.R(40, G - 63, 2, 3, '#8a6a52'); P.X(36, G - 62, '#f4f1ea'); P.X(37, G - 62, '#c9c9d4');   // golub na krovu
    // glavna kuća na dva kata
    kucaF(P, 12, G, 40, 34, wall, { rows: 3, sh: '#5d8a5a' });
    // niže krilo s lođom od dva luka
    kamenZid(P, 52, G - 22, 24, 22, '#e2bd88', 4); crijep(P, 50, G - 28, 28, 3);
    for (const x of [55, 65]) { P.R(x, G - 18, 8, 18, '#4a3626'); P.E(x + 4, G - 18, 4, 3, '#4a3626', true); P.R(x + 5, G - 16, 3, 16, '#3a2a20'); }
    P.R(54, G - 4, 20, 4, '#b98a5a'); for (let x = 55; x < 73; x += 4) P.R(x, G - 4, 3, 3, '#8a5a32');   // bačve u lođi
    // vanjske stube s ogradom do vrata na katu
    for (let k = 0; k < 9; k++) P.R(2 + k, G - k * 2 - 2, 12 - k, 2, k % 2 ? st : shade(st, .06));
    P.R(10, G - 20, 4, 2, st); P.L(2, G - 4, 11, G - 21, shade(st, -.15)); P.R(13, G - 26, 4, 6, '#5a3a26');
    for (const [x, y, c] of [[4, G - 5, '#e2402c'], [7, G - 10, '#f08aa0'], [10, G - 16, '#e2402c']]) { P.R(x, y, 3, 2, '#b8613a'); P.X(x, y - 1, '#5f7f3a'); P.X(x + 1, y - 2, c); P.X(x + 2, y - 1, c); }
    // klupa i loza na pergoli
    P.R(56, G - 30, 22, 1, '#7a5236'); for (let x = 57; x < 78; x += 2) P.X(x, G - 31, hsh(x, 5) < .5 ? '#5f8a3e' : '#7fa04e'); P.X(62, G - 30, '#6a3a6a'); P.X(70, G - 30, '#6a3a6a');
  }],
  aqueductF: [126, 60, P => {
    const G = 59, tuf = '#d8bb8c', brick = '#b8704a';
    for (let i = 0; i < 6; i++) { const x = i * 20; if (i === 5) { kamenZid(P, x, G - 30, 8, 30, tuf, i); continue; }
      kamenZid(P, x, G - 50, 20, 50, tuf, i * 3); for (const y of [G - 40, G - 24]) P.R(x, y, 20, 2, brick);
      P.R(x + 5, G - 34, 10, 34, '#7d6648'); P.E(x + 10, G - 34, 5, 5, '#7d6648', true); P.R(x + 10, G - 37, 5, 37, '#6a543a'); P.R(x + 4, G - 39, 12, 1, shade(tuf, .1)); }
    P.R(0, G - 58, 100, 8, tuf); P.R(0, G - 58, 100, 1, shade(tuf, .14)); P.R(0, G - 51, 100, 1, shade(tuf, -.2)); for (let x = 0; x < 100; x += 4) P.R(x, G - 55, 2, 1, brick);
    for (let x = 100; x < 112; x++) P.R(x, G - 50 + Math.floor((x - 100) * 1.5) + (x % 3), 1, 6, tuf);   // urušeni kraj
    for (let x = 2; x < 104; x++) if (hsh(x, 7) < .45) { P.X(x, G - 59, hsh(x, 8) < .5 ? '#5f8a3e' : '#7fa04e'); if (hsh(x, 9) < .2) P.X(x, G - 60, '#6f9a4e'); }
    for (const [x, y, h] of [[18, G - 48, 14], [58, G - 46, 18], [79, G - 50, 10]]) for (let k = 0; k < h; k++) P.R(x + Math.round(Math.sin(k * .7) * 1.5), y + k, 2, 1, k % 3 ? '#4f7d45' : '#6a9a58');   // bršljan
    for (const x of [8, 46, 90]) jastuk(P, x, G - 2, 3, ['#4f7d3a', '#6f9a4e', '#8fba62']);
  }],
  edicolaF: [18, 34, P => {
    const G = 33, st = '#e6dccb';
    kamenZid(P, 4, G - 26, 10, 26, st, 1); crijep(P, 2, G - 30, 14, 2);
    P.R(6, G - 23, 6, 9, '#4a5f8a'); P.E(9, G - 23, 3, 2, '#4a5f8a', true); P.R(8, G - 21, 2, 6, '#f4f1ea'); P.R(7, G - 18, 4, 4, '#3d6fb3'); P.X(9, G - 22, '#e8c39a'); P.O(9, G - 22, 1, 1, '#e2b84a');
    P.R(5, G - 13, 8, 1, '#f3e6d0'); P.X(6, G - 14, '#ffe08a'); P.X(12, G - 14, '#e2402c'); P.X(11, G - 14, '#f4f1ea');
    for (const [x, c] of [[1, '#e2402c'], [15, '#f4f1ea'], [3, '#f2b134']]) { P.R(x, G - 2, 1, 3, '#5f8a3e'); P.X(x, G - 3, c); }
  }],
  livadaF: [44, 14, P => {
    const G = 13;
    for (let x = 0; x < 44; x++) { const h = 3 + Math.floor(hsh(x, 1) * 6), c = ['#4f7d3a', '#5f8a3e', '#6f9a4e', '#83ad58'][Math.floor(hsh(x, 2) * 4)]; if (hsh(x, 3) < .7) P.R(x, G - h + 1, 1, h, c); }
    for (let x = 1; x < 43; x += 3) { const r = hsh(x, 4), y = G - 5 - Math.floor(hsh(x, 5) * 6); if (r < .3) { P.R(x, y, 2, 2, '#e2402c'); P.X(x, y + 1, '#3a2020'); } else if (r < .5) { P.X(x, y, '#f4f1ea'); P.X(x - 1, y + 1, '#f4f1ea'); P.X(x + 1, y + 1, '#f4f1ea'); P.X(x, y + 1, '#f2b134'); } else if (r < .62) { P.X(x, y, '#4a7ad8'); P.X(x, y + 1, '#6a8ae8'); } else if (r < .74) P.X(x, y, '#f2c14e'); }
  }],
  balaF: [34, 18, P => {
    const G = 17;
    for (const [cx, r] of [[9, 8], [24, 8]]) { P.E(cx, G - r, r, r, '#d9b764'); P.E(cx + 1, G - r - 1, r - 2, r - 2, '#e8cc80'); for (let k = 1; k < r; k += 2) P.O(cx, G - r, k, k, '#c49c4c'); P.X(cx + 3, G - r - 4, '#f4e2a8'); }
    for (let x = 0; x < 34; x++) if (hsh(x, 6) < .5) P.X(x, G, '#c9a85a');
  }]
};
/* Slovenski rekviziti u finim pikselima: kozolec (sušilo za sijeno) s krovom, alpska kuća s drvenim balkonom punim
   pelargonija, smreka, lipa, kapelica (znamenje) i krava sa zvonom. */
function smrekaF(P, x, by, h) {
  const T = ['#1f3d2e', '#2c5440', '#3f6e52', '#5a8c66'];
  P.R(x, by - 3, 1, 4, '#5a3a24');
  for (let k = 0; k < h - 3; k++) { const y = by - 3 - k, t = k / (h - 3), tier = k % 6, hw = Math.max(0, Math.round((1 - t) * (h * .17 + 1) - tier * .35));
    for (let dx = -hw; dx <= hw; dx++) P.X(x + dx, y, tier === 0 && Math.abs(dx) === hw ? T[0] : dx === hw && hw > 0 ? T[3] : dx > 0 ? T[2] : T[1]); }
  P.X(x, by - h, T[3]);
}
Object.assign(PROPSF, {
  smrekaF: [24, 62, P => smrekaF(P, 12, 61, 60)],
  lipaF: [44, 50, P => { P.R(21, 34, 3, 16, '#6a4a30'); P.R(23, 34, 1, 16, '#8a6a48'); P.L(22, 36, 14, 28, '#6a4a30', 2); P.L(23, 36, 31, 27, '#6a4a30', 2);
    for (const [dx, dy, r] of [[-12, -26, 8], [12, -26, 8], [0, -34, 10], [-6, -20, 7], [8, -19, 7], [0, -24, 9]]) jastuk(P, 22 + dx, 49 + dy, r, ['#4f7a3c', '#6f9a4e', '#9cc46a']);
    for (const [dx, dy] of [[-4, -38], [6, -36], [-12, -30], [14, -30]]) P.X(22 + dx, 49 + dy, '#d8e88a'); }],
  kozolecF: [64, 44, P => {
    const G = 43, w0 = '#7a5a3a', w1 = '#9a7650', hay = ['#c9a85a', '#dcbf72', '#b08a44'];
    for (const x of [4, 22, 40, 58]) { P.R(x, G - 30, 3, 31, w0); P.R(x + 2, G - 30, 1, 31, w1); }
    for (let y = G - 28; y < G - 4; y += 3) { P.R(3, y, 59, 1, w0); for (let x = 7; x < 58; x++) if ((x - 4) % 18 > 2 && hsh(x, y) < .8) P.X(x, y + 1, hay[Math.floor(hsh(y, x) * 3)]); }
    for (let x = 7; x < 58; x++) if ((x - 4) % 18 > 2 && hsh(x, 3) < .5) P.X(x, G - 3, hay[1]);
    for (let r = 0; r < 6; r++) P.R(1 - r, G - 32 - (5 - r) * 2, 63 + r * 2 - 2 * (5 - r) * 0, 2, r % 2 ? '#6a5244' : '#5a4438'); P.T([[-4, G - 30], [32, G - 44], [68, G - 30]], '#5a4438');
    for (let x = 0; x < 64; x += 2) P.X(x, G - 31, '#7a6252'); P.L(-4, G - 30, 32, G - 44, '#7a6252'); P.L(32, G - 44, 68, G - 30, '#3e2e26'); }],
  hisaSlF: [56, 56, P => {
    const G = 55, wall = '#f4f0e6';
    kamenZid(P, 6, G - 18, 44, 18, wall, 3); P.R(6, G - 34, 44, 16, '#9a7650'); for (let x = 6; x < 50; x += 3) P.R(x, G - 34, 1, 16, '#7a5a3a');
    for (const x of [10, 22, 34]) { P.lit(x, G - 30, 4, 5, '#3e2c22'); P.R(x - 1, G - 31, 6, 1, '#5a3a24'); }
    P.R(4, G - 20, 48, 2, '#7a5a3a'); for (let x = 5; x < 51; x += 3) P.R(x, G - 24, 1, 4, '#8a6a48'); P.R(4, G - 25, 48, 1, '#6a4a30');   // balkon
    for (let x = 5; x < 51; x += 2) { P.X(x, G - 26, hsh(x, 1) < .6 ? '#e2402c' : '#f08aa0'); P.X(x + 1, G - 26, '#5f8a3e'); }
    P.T([[0, G - 34], [28, G - 55], [56, G - 34]], '#5a4a42'); P.T([[28, G - 55], [56, G - 34], [28, G - 34]], '#3e322c'); for (let k = 0; k < 9; k++) P.L(28 - k * 3, G - 55 + k * 2.3, 28 + k * 3, G - 55 + k * 2.3, k % 2 ? '#6a5a50' : '#4a3e38');
    P.R(26, G - 46, 4, 5, '#9a7650'); P.R(27, G - 45, 2, 3, '#3e2c22');
    for (const x of [12, 38]) { P.lit(x, G - 12, 4, 5, '#3e2c22'); P.R(x - 1, G - 7, 6, 1, '#e8e0cc'); } vrataF(P, 25, G - 1, 5, 9, '#6a4a30'); P.R(48, G - 40, 3, 6, '#e8e0cc'); P.smoke(49, G - 42); }],
  znamenjeF: [16, 32, P => { const G = 31; kamenZid(P, 4, G - 22, 8, 22, '#f4f0e6', 1); P.R(5, G - 18, 6, 8, '#3d6fb3'); P.R(7, G - 16, 2, 5, '#f4f1ea'); P.X(8, G - 17, '#e8c39a'); P.O(8, G - 17, 1, 1, '#e2b84a');
    P.T([[1, G - 22], [8, G - 30], [15, G - 22]], '#5a4a42'); P.R(8, G - 31, 1, 2, '#6a4a2a'); P.X(4, G - 1, '#e2402c'); P.X(12, G - 1, '#f4f1ea'); }],
  kravaF: [28, 18, P => { const G = 17, b = '#8a5a3a', w = '#f4f0e6';
    P.R(4, G - 11, 18, 8, b); P.R(8, G - 11, 6, 5, w); P.R(16, G - 8, 4, 4, w); P.R(20, G - 13, 6, 6, b); P.R(24, G - 10, 3, 3, '#e8b0a0'); P.X(22, G - 14, '#e8e0cc'); P.X(25, G - 14, '#e8e0cc'); P.X(23, G - 11, '#2a1a1a');
    for (const x of [5, 9, 17, 20]) P.R(x, G - 3, 2, 3, shade(b, -.2)); P.R(3, G - 11, 1, 6, b); P.X(21, G - 7, '#e2b84a'); P.R(10, G - 3, 3, 1, '#f0b0b8'); }]
});
/* Hrvatski (dalmatinski) rekviziti u finim pikselima: kamena kuća s grilijama, balaturom i smokvom, suhozid s gromačom,
   lavanda u redovima, kapelica s preslicom i zvonom, smokva. */
function topolaF(P, x, by, h) {
  P.R(x, by - 4, 1, 5, '#6a4a30'); const T = ['#3f6a34', '#5a8a44', '#86b05a'];
  for (let k = 3; k < h; k++) { const t = k / h, hw = Math.max(0, Math.round(Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), .7) * (2.2 + h * .03))), y = by - k;
    for (let dx = -hw; dx <= hw; dx++) P.X(x + dx, y, dx === -hw ? T[0] : dx === hw ? T[2] : (k + dx * 3) % 5 === 0 ? T[0] : dx > 0 && (k + dx) % 3 === 0 ? T[2] : T[1]); }
}
function smokvaF(P, x, by, s = 1) { P.L(x, by, x - 1, by - Math.round(7 * s), '#8a7a66', 2); P.L(x, by - Math.round(6 * s), x + Math.round(6 * s), by - Math.round(10 * s), '#8a7a66');
  for (const [dx, dy, r] of [[-7, -12, 5], [6, -13, 5], [0, -16, 6], [-3, -10, 4], [8, -9, 4]]) jastuk(P, x + Math.round(dx * s), by + Math.round(dy * s), Math.max(2, Math.round(r * s)), ['#3f6a34', '#5f8a42', '#86b05a']); }
Object.assign(PROPSF, {
  kucaDalmF: [66, 50, P => {
    const G = 49, st = '#e6dfcc';
    kucaF(P, 18, G, 34, 30, st, { rows: 3, sh: '#4f7a4a' });
    for (let k = 0; k < 8; k++) P.R(6 + k, G - k * 2 - 2, 14 - k, 2, k % 2 ? '#d8d0bc' : '#e2dac8');   // vanjske kamene stube
    P.R(12, G - 18, 8, 2, '#d8d0bc'); P.R(12, G - 22, 1, 4, '#c8bfa8'); for (let x = 13; x < 20; x += 2) P.R(x, G - 21, 1, 3, '#c8bfa8'); P.R(12, G - 22, 8, 1, '#efe8d8');   // balatura
    for (const [x, y] of [[7, G - 4], [10, G - 9]]) { P.R(x, y, 3, 2, '#b8613a'); P.X(x + 1, y - 1, '#e2402c'); P.X(x, y - 1, '#5f8a3e'); }
    smokvaF(P, 58, G, .9); P.R(52, G - 4, 14, 4, '#d0c8b2'); for (let x = 52; x < 66; x += 3) P.X(x, G - 4, '#b8b09a'); }],
  suhozidF: [64, 16, P => { const G = 15;
    for (let y = G - 9; y <= G; y += 3) for (let x = (y % 2) * 2; x < 64; ) { const w = 3 + Math.floor(hsh(x, y) * 4), c = ['#d6ccb6', '#c8bea6', '#e2d9c4', '#b8ae96'][Math.floor(hsh(y, x) * 4)]; P.R(x, y, w - 1, 2, c); P.X(x, y, shade(c, .1)); x += w; }
    for (let x = 0; x < 64; x++) if (hsh(x, 9) < .3) P.X(x, G - 10, hsh(x, 8) < .5 ? '#6f8a4e' : '#8a9a5a');
    jastuk(P, 50, G - 11, 4, ['#4f7040', '#6f8a52', '#94ac6e']); P.X(14, G - 11, '#9a86c4'); P.X(15, G - 12, '#9a86c4'); }],
  lavandaF: [48, 16, P => { const G = 15;
    for (let r = 0; r < 3; r++) for (let x = 2 + r * 2; x < 47; x += 5) { const y = G - 2 - r * 4; jastuk(P, x, y, 2, ['#6a5a9a', '#8a74c0', '#b8a4e0']); P.X(x, y + 3, '#6f8a5a'); }
    P.X(30, G - 13, '#f2c14e'); P.X(31, G - 13, '#3a2a10'); }],
  kapelicaHrF: [30, 40, P => { const G = 39, st = '#e8e1ce';
    kamenZid(P, 4, G - 20, 22, 20, st, 5); crijep(P, 2, G - 26, 26, 3); P.T([[3, G - 20], [15, G - 27], [27, G - 20]], st);
    P.R(12, G - 34, 6, 8, st); P.R(14, G - 32, 2, 4, '#3e2e22'); P.E(15, G - 30, 1, 1, '#c9a04a'); P.T([[11, G - 34], [15, G - 38], [19, G - 34]], st); P.R(15, G - 40, 1, 3, '#6a4a2a');   // preslica sa zvonom
    vrataF(P, 13, G - 1, 4, 9); P.E(15, G - 15, 1, 1, '#4a3a48'); P.R(1, G, 28, 1, '#d0c8b2'); }],
  smokvaF: [34, 30, P => smokvaF(P, 17, 29, 1.25)],
  // Boka kotorska: kamena kuća s terasom na luku i lozom, oleandar, palma, agava
  kucaBokaF: [60, 50, P => { const G = 49, st = '#e4dcc8';
    kucaF(P, 6, G, 30, 32, st, { rows: 3, sh: '#4f7a4a' });
    kamenZid(P, 36, G - 14, 20, 14, st, 3); P.R(39, G - 11, 7, 11, '#3e3428'); P.E(42, G - 11, 3, 2, '#3e3428', true); P.R(36, G - 15, 20, 1, '#f2ecdc');
    for (let x = 37; x < 56; x += 6) P.R(x, G - 21, 1, 6, '#8a6a48'); P.R(36, G - 22, 20, 1, '#8a6a48');
    for (let x = 35; x < 57; x++) if (hsh(x, 2) < .75) P.X(x, G - 23 - (hsh(x, 3) < .4 ? 1 : 0), x % 2 ? '#4f7a3c' : '#6f9a4e'); P.X(40, G - 21, '#6a3a6a'); P.X(41, G - 20, '#6a3a6a'); P.X(49, G - 21, '#6a3a6a');
    jastuk(P, 3, G - 4, 3, ['#3f6a3c', '#5a8a4a', '#7ea862']); P.X(2, G - 6, '#f07aa0'); P.X(4, G - 7, '#f07aa0'); }],
  oleandarF: [30, 22, P => { const G = 21; for (const [dx, dy, r] of [[-7, -6, 5], [6, -7, 5], [0, -11, 6], [0, -5, 6]]) jastuk(P, 15 + dx, G + dy, r, ['#3f6a3c', '#5a8a4a', '#7ea862']);
    for (let k = 0; k < 16; k++) P.X(5 + Math.floor(hsh(k, 1) * 20), G - 3 - Math.floor(hsh(k, 2) * 14), hsh(k, 3) < .7 ? '#f07aa0' : '#fbe0ea'); }],
  palmaBF: [36, 56, P => palmaF(P, 15, 55, 40)],
  agavaF: [22, 16, P => { const G = 15; for (const [a, l] of [[-2.6, 9], [-2.1, 11], [-1.57, 12], [-1.0, 11], [-.5, 9], [-2.9, 7], [-.2, 7]]) P.L(11, G, 11 + Math.round(Math.cos(a) * l), G + Math.round(Math.sin(a) * l), '#7a9a8a', 2); P.R(10, G - 1, 3, 2, '#5a7a6a'); }],
  // Albanija: bunker, kamena kula, topola, rimski miljokaz; Makedonija: ohridska kuća, crkvica, orah, sušenje duhana
  bunkerF: [26, 14, P => { const G = 13; P.R(1, G - 2, 24, 3, '#86867f'); P.R(1, G - 2, 24, 1, '#a0a09a'); P.E(13, G - 2, 10, 8, '#9a9a94', true); P.E(15, G - 4, 6, 5, '#b4b4ae', true); P.R(7, G - 5, 12, 1, '#2a2a2a'); P.R(12, G - 11, 3, 1, '#a8a8a2');
    for (const x of [6, 10, 17, 20]) P.X(x, G - 8 - (x % 3), '#6f8a4e'); }],
  kullaF: [40, 52, P => { const G = 51, st = '#d8ccb4'; kamenZid(P, 8, G - 38, 24, 38, st, 2); P.R(8, G - 38, 1, 38, shade(st, -.12)); P.R(31, G - 38, 1, 38, shade(st, .1));
    P.T([[5, G - 38], [20, G - 48], [35, G - 38]], '#5a5a62'); for (let y = G - 46; y < G - 38; y += 2) { const hw = Math.round((y - (G - 48)) * 15 / 10); P.R(20 - hw, y, hw * 2, 1, '#6e6e78'); } P.L(20, G - 48, 35, G - 38, '#8a8a94');
    P.R(10, G - 34, 20, 4, '#6a4a2a'); P.R(10, G - 34, 20, 1, '#8a6a48'); for (let x = 11; x < 30; x += 3) P.X(x, G - 32, '#3e2c22'); P.lit(13, G - 26, 2, 4, '#3e2c22'); P.lit(25, G - 26, 2, 4, '#3e2c22'); P.lit(19, G - 17, 2, 3, '#3e2c22');
    vrataF(P, 18, G - 1, 4, 8, '#5a3a26'); P.R(32, G - 7, 8, 7, '#ccc0a6'); P.R(32, G - 7, 8, 1, '#ddd2ba'); }],
  topolaF: [14, 64, P => topolaF(P, 7, 63, 60)],
  miljokazF: [12, 18, P => { const G = 17; P.R(3, G - 14, 6, 14, '#d8d0bc'); P.E(6, G - 14, 3, 2, '#d8d0bc', true); P.R(3, G - 14, 1, 14, '#b8b09a'); P.R(4, G - 10, 4, 1, '#9a927c'); P.R(4, G - 7, 4, 1, '#9a927c'); P.R(5, G - 13, 2, 1, '#9a927c'); P.R(1, G - 1, 10, 2, '#c8c0aa'); }],
  ohridKucaF: [44, 46, P => { ohrKuca(P, 6, 45, 32, 34); jastuk(P, 3, 41, 3, ['#3f6a34', '#5f8a42', '#86b05a']); P.X(40, 42, '#e2402c'); P.X(41, 41, '#5f8a3e'); }],
  crkvicaMkF: [40, 48, P => { const G = 47, st = '#ddd2ba'; kamenZid(P, 6, G - 22, 24, 22, st, 4); for (let y = G - 18; y < G; y += 5) { P.R(6, y, 24, 1, '#b8603a'); P.R(6, y + 1, 24, 1, '#d07a52'); }
    for (let x = 30; x <= 36; x++) for (let y = G - 14; y < G; y++) P.X(x, y, (G - y) % 5 === 0 ? '#b8603a' : x > 33 ? '#ece4d0' : st); P.T([[29, G - 14], [30, G - 18], [37, G - 14]], '#b85a3a');
    crijep(P, 4, G - 27, 28, 2, '#b85a3a'); kamenZid(P, 13, G - 36, 10, 9, st, 6); P.R(13, G - 32, 10, 1, '#b8603a'); P.R(17, G - 34, 2, 5, '#3e2c22'); P.E(18, G - 36, 6, 5, '#b85a3a', true); P.E(19, G - 38, 2, 2, '#d07a52', true); P.R(18, G - 46, 1, 6, '#e2b84a'); P.R(16, G - 44, 5, 1, '#e2b84a');
    P.R(15, G - 11, 5, 11, '#5a3a26'); P.E(17, G - 11, 2, 2, '#5a3a26', true); P.R(8, G - 16, 2, 5, '#3e2c22'); P.R(25, G - 16, 2, 5, '#3e2c22'); }],
  orahF: [40, 40, P => { const G = 39; P.R(19, G - 14, 3, 14, '#6a4a30'); P.R(21, G - 14, 1, 14, '#8a6a48'); P.L(20, G - 12, 12, G - 20, '#6a4a30'); P.L(21, G - 12, 29, G - 21, '#6a4a30');
    for (const [dx, dy, r] of [[-10, -20, 8], [10, -20, 8], [0, -28, 9], [0, -19, 9], [-6, -27, 7], [7, -27, 7]]) jastuk(P, 20 + dx, G + dy, r, ['#3f6a34', '#5f8a42', '#86b05a']); }],
  duvanF: [50, 30, P => { const G = 29; for (const x of [3, 45]) { P.R(x, G - 24, 2, 24, '#6a4a2a'); P.X(x + 1, G - 24, '#8a6a48'); }
    for (const y of [G - 22, G - 13]) { P.R(4, y, 42, 1, '#8a7a5a'); for (let x = 6; x < 45; x += 3) { const c = ['#c8a050', '#b88a3a', '#a8783a', '#d8b860', '#9a8a3a'][Math.floor(hsh(x, y) * 5)]; P.R(x, y + 1, 2, 6 + Math.floor(hsh(y, x) * 2), c); P.X(x, y + 1, shade(c, .15)); } } }],
  // Grčka: bijela kuća s plavim vratima i bugenvilijom, kapelica s plavom kupolom, antička ruševina, koza
  kucaGrF: [40, 34, P => { const G = 33, w = '#f6f4ee', bl = '#2f6fc0';
    P.R(6, G - 22, 26, 22, w); P.R(6, G - 22, 1, 22, '#dcd8ce'); P.R(31, G - 22, 1, 22, '#ffffff'); P.R(5, G - 23, 28, 2, '#e8e4da'); P.R(24, G - 30, 8, 8, w); P.R(23, G - 31, 10, 1, '#e8e4da'); P.R(24, G - 30, 1, 8, '#dcd8ce');
    P.R(16, G - 12, 5, 12, bl); P.R(18, G - 12, 1, 12, shade(bl, -.2)); P.lit(9, G - 17, 3, 4, '#3e2c22'); P.R(8, G - 17, 1, 4, bl); P.R(12, G - 17, 1, 4, bl); P.lit(25, G - 17, 3, 4, '#3e2c22'); P.R(24, G - 17, 1, 4, bl); P.R(28, G - 17, 1, 4, bl); P.lit(27, G - 28, 2, 3, '#3e2c22');
    jastuk(P, 34, G - 16, 4, ['#3f6a34', '#5f8a42', '#86b05a']); for (let k = 0; k < 9; k++) P.X(31 + Math.floor(hsh(k, 1) * 8), G - 21 + Math.floor(hsh(k, 2) * 10), hsh(k, 3) < .6 ? '#d8508a' : '#a8306a'); P.R(13, G - 3, 2, 3, '#b8603a'); P.X(13, G - 4, '#6f9a4e'); P.X(14, G - 5, '#e2402c'); }],
  kapelicaGrF: [28, 40, P => { const G = 39, w = '#f6f4ee', bl = '#2f6fc0';
    P.R(4, G - 18, 20, 18, w); P.R(4, G - 18, 1, 18, '#dcd8ce'); P.R(23, G - 18, 1, 18, '#ffffff'); P.R(12, G - 10, 4, 10, bl); P.E(13.5, G - 10, 2, 2, bl, true);
    P.R(9, G - 22, 10, 4, w); P.E(14, G - 22, 6, 6, bl, true); P.E(15, G - 24, 2, 3, '#6a9ad8', true); P.R(14, G - 33, 1, 5, '#e2b84a'); P.R(12, G - 31, 5, 1, '#e2b84a');
    P.R(3, G - 27, 6, 9, w); P.R(5, G - 25, 2, 4, '#3e2c22'); P.X(5, G - 23, '#c9a04a'); P.T([[2, G - 27], [6, G - 30], [10, G - 27]], w); P.R(1, G, 26, 1, '#e8e4da'); }],
  ruinaGrF: [44, 36, P => { const G = 35, m = '#ece6d6'; P.R(0, G - 3, 44, 3, '#d8d0bc'); P.R(0, G - 3, 44, 1, '#f4efe2');
    stupF(P, 4, G - 3, 26, m); stupF(P, 16, G - 3, 26, m); P.R(1, G - 32, 23, 3, m); P.R(1, G - 32, 23, 1, '#fbf8f0'); P.R(1, G - 29, 23, 1, '#c8c0aa'); for (let x = 3; x < 23; x += 3) P.X(x, G - 31, '#d8d0bc');
    stupF(P, 30, G - 3, 12, m, false); P.X(30, G - 15, m); P.R(33, G - 7, 10, 4, m); P.E(43, G - 5, 1, 2, '#d8d0bc'); P.R(33, G - 7, 10, 1, '#fbf8f0'); P.X(26, G - 4, '#6f9a4e'); P.X(27, G - 5, '#83ad58'); }],
  kozaF: [16, 14, P => { const G = 13, w = '#f0ece4'; P.R(3, G - 8, 9, 5, w); P.R(3, G - 4, 9, 1, '#d8d2c6'); for (const x of [4, 6, 9, 11]) P.R(x, G - 3, 1, 3, '#5a4a3a');
    P.R(11, G - 11, 3, 4, w); P.X(14, G - 9, w); P.L(12, G - 12, 10, G - 14, '#8a7a5a'); P.X(13, G - 7, '#d8d0c0'); P.X(13, G - 10, '#2a2a20'); P.X(2, G - 9, w); P.R(5, G - 7, 2, 2, '#8a6a48'); P.X(9, G - 6, '#8a6a48'); }],
  // Turska: osmanska drvena kuća s erkerom, platana, nar, stolić s čajem, česma
  kucaTrF: [44, 44, P => { const G = 43; kamenZid(P, 6, G - 14, 32, 14, '#d8ccb4', 3); P.R(3, G - 30, 38, 16, '#e8b870'); for (let x = 4; x < 41; x += 2) P.R(x, G - 29, 1, 14, '#d8a860'); P.R(3, G - 15, 38, 1, '#8a5a32'); P.R(3, G - 30, 38, 1, '#8a5a32');
    P.R(16, G - 32, 12, 19, '#e0a860'); P.R(16, G - 32, 1, 19, '#b8803a'); for (const x of [18, 22, 25]) P.lit(x, G - 28, 2, 5, '#3e2c22'); for (const x of [6, 33]) P.lit(x, G - 26, 3, 5, '#3e2c22'); P.L(16, G - 13, 13, G - 16, '#8a5a32'); P.L(27, G - 13, 30, G - 16, '#8a5a32');
    crijep(P, 0, G - 37, 44, 3, '#a85a3a'); vrataF(P, 9, G - 1, 4, 9, '#5a3a26'); P.X(36, G - 5, '#e2402c'); P.X(37, G - 6, '#5f8a3e'); }],
  cinarF: [48, 50, P => { const G = 49; P.R(21, G - 22, 5, 22, '#a8a090'); for (let y = G - 22; y < G; y += 3) { P.X(22 + (y % 2), y, '#c8c0a8'); P.X(24, y + 1, '#8a8270'); }
    P.L(23, G - 18, 12, G - 28, '#9a9282', 2); P.L(24, G - 18, 35, G - 30, '#9a9282', 2);
    for (const [dx, dy, r] of [[-13, -28, 9], [13, -29, 9], [0, -36, 10], [-4, -26, 9], [6, -25, 9], [-8, -36, 7], [9, -37, 7]]) jastuk(P, 24 + dx, G + dy, r, ['#4a6a34', '#6a8a44', '#94b05e']); }],
  narF: [30, 30, P => { const G = 29; P.R(14, G - 10, 2, 10, '#6a4a30'); P.L(15, G - 9, 9, G - 15, '#6a4a30'); P.L(15, G - 9, 21, G - 16, '#6a4a30');
    for (const [dx, dy, r] of [[-6, -15, 6], [6, -16, 6], [0, -20, 7], [0, -13, 6]]) jastuk(P, 15 + dx, G + dy, r, ['#355e30', '#4f7a3c', '#78a052']);
    for (const [x, y] of [[9, G - 13], [19, G - 18], [13, G - 22], [21, G - 11], [7, G - 18]]) { P.R(x, y, 2, 2, '#c8302a'); P.X(x + 1, y, '#f06050'); P.X(x, y - 1, '#e8a040'); } }],
  cayF: [26, 20, P => { const G = 19; P.R(4, G - 10, 18, 2, '#8a5a32'); P.R(4, G - 10, 18, 1, '#aa7a4a'); P.R(6, G - 8, 1, 8, '#6a4a2a'); P.R(19, G - 8, 1, 8, '#6a4a2a');
    for (const x of [7, 11]) { P.R(x, G - 11, 4, 1, '#f0f0f0'); P.R(x + 1, G - 15, 2, 4, '#c8603a'); P.X(x + 1, G - 15, '#f0d0a0'); P.X(x + 2, G - 13, '#e08050'); }
    P.R(15, G - 16, 5, 6, '#c8c8d0'); P.R(15, G - 16, 1, 6, '#a8a8b0'); P.R(16, G - 19, 3, 3, '#d8d8e0'); P.X(17, G - 20, '#a8a8b0'); P.X(20, G - 14, '#a8a8b0'); P.R(0, G - 6, 4, 6, '#6a4a2a'); P.R(0, G - 6, 4, 1, '#c8302a'); P.R(22, G - 6, 4, 6, '#6a4a2a'); P.R(22, G - 6, 4, 1, '#c8302a'); }],
  cesmaF: [30, 34, P => { const G = 33, m = '#ece8e0'; P.R(4, G - 28, 22, 28, m); P.R(4, G - 28, 1, 28, '#c8c2b6'); P.R(25, G - 28, 1, 28, '#ffffff'); P.R(9, G - 22, 12, 14, '#c8c2b6'); P.E(15, G - 22, 6, 4, '#c8c2b6', true);
    P.R(8, G - 27, 14, 3, '#d8d2c6'); for (let x = 9; x < 21; x += 2) P.X(x, G - 26, '#9a9488'); P.R(14, G - 14, 2, 2, '#b8a060'); P.R(15, G - 12, 1, 6, '#7ab4d8'); P.X(15, G - 12, '#d8f0fc'); P.R(7, G - 6, 16, 3, '#d8d2c6'); P.R(8, G - 6, 14, 1, '#7ab4d8');
    P.R(2, G - 31, 26, 3, '#a85a3a'); P.R(2, G - 31, 26, 1, '#c87a5a'); P.E(15, G - 31, 4, 3, '#8e9aa6', true); P.R(15, G - 36, 1, 2, '#e2b84a'); }],
  // Cipar: rogač, kamena seoska kuća s lučnim vratima i geranijama, vinograd
  rogacF: [40, 40, P => { const G = 39; P.R(18, G - 12, 4, 12, '#5a4030'); P.R(20, G - 12, 1, 12, '#7a5a40'); P.L(19, G - 10, 11, G - 18, '#5a4030'); P.L(20, G - 10, 28, G - 19, '#5a4030');
    for (const [dx, dy, r] of [[-10, -20, 8], [10, -20, 8], [0, -27, 9], [0, -18, 9], [-5, -26, 7], [6, -26, 7]]) jastuk(P, 20 + dx, G + dy, r, ['#2f4a2a', '#46663a', '#6a8a4e']); for (const [x, y] of [[12, G - 14], [27, G - 15], [20, G - 12], [15, G - 22], [25, G - 23]]) P.R(x, y, 1, 3, '#5a3a20'); }],
  kucaCyF: [44, 34, P => { const G = 33, st = '#d8c8a8'; kamenZid(P, 6, G - 22, 32, 22, st, 3); P.R(6, G - 22, 1, 22, '#bcac8a'); P.R(5, G - 24, 34, 2, '#e8dcc0'); P.R(5, G - 24, 34, 1, '#f4ecd6');
    P.R(17, G - 14, 8, 14, '#6a4a2a'); P.E(21, G - 14, 4, 3, '#6a4a2a', true); P.O(21, G - 14, 4, 3, '#e8dcc0', true); P.R(21, G - 12, 1, 12, '#4a3020');
    for (const x of [9, 30]) { P.lit(x, G - 17, 3, 4, '#3e2c22'); P.R(x - 1, G - 17, 1, 4, '#3d6fb3'); P.R(x + 3, G - 17, 1, 4, '#3d6fb3'); }
    for (const x of [12, 28]) { P.R(x, G - 3, 3, 3, '#b8603a'); P.X(x, G - 4, '#5f8a3e'); P.X(x + 1, G - 5, '#e2402c'); P.X(x + 2, G - 4, '#e2402c'); }
    for (let k = 0; k < 10; k++) P.X(36 + Math.floor(hsh(k, 1) * 6), G - 22 + Math.floor(hsh(k, 2) * 18), hsh(k, 3) < .7 ? '#4f7a3c' : '#f8f6f0'); }],
  vinogradF: [52, 18, P => { const G = 17; for (let r = 0; r < 2; r++) { const y = G - 4 - r * 6; P.R(2 + r * 2, y - 6, 1, 7, '#6a4a2a'); P.R(48 - r * 2, y - 6, 1, 7, '#6a4a2a'); P.R(2 + r * 2, y - 6, 47 - r * 4, 1, '#8a7a5a');
      for (let x = 4 + r * 2; x < 48 - r * 2; x += 4) { jastuk(P, x, y - 4, 2, ['#4f7a3c', '#6f9a4e', '#94bc6a']); if (hsh(x, r) < .5) { P.X(x, y - 1, '#6a3a6a'); P.X(x + 1, y - 1, '#8a4a8a'); } } } }],
  // Sveta Zemlja: kamena kuća s ravnim krovom i kupolom, opuncija, ovce, magarac, zdenac
  kucaSzF: [44, 36, P => { const G = 35, st = '#e6cf9f'; kamenZid(P, 6, G - 22, 28, 22, st, 3); P.R(6, G - 22, 1, 22, '#ccb27e'); P.R(5, G - 24, 30, 2, '#f2e0b8'); P.E(25, G - 24, 5, 4, '#f2e0b8', true); P.X(27, G - 27, '#ffffff');
    P.R(16, G - 12, 6, 12, '#5a3a26'); P.E(19, G - 12, 3, 2, '#5a3a26', true); for (const x of [9, 28]) { P.lit(x, G - 17, 3, 5, '#3e2c22'); P.E(x + 1, G - 17, 1, 1, '#3e2c22', true); }
    for (let k = 0; k < 6; k++) P.R(34 + Math.floor(k * .5), G - 4 - k * 4, 8 - k, 4, k % 2 ? '#ccb27e' : st); P.R(10, G - 3, 3, 3, '#b8603a'); P.X(11, G - 4, '#5f8a3e'); P.X(10, G - 5, '#e2402c'); }],
  opuntiaF: [24, 26, P => { const G = 25; for (const [x, y, rx, ry] of [[12, G - 6, 5, 6], [7, G - 15, 4, 5], [17, G - 16, 4, 5], [12, G - 21, 3, 4], [20, G - 8, 3, 4]]) { P.E(x, y, rx, ry, '#5f8a4a'); P.E(x + 1, y - 1, rx - 2, ry - 2, '#7aa45e'); for (let k = 0; k < 3; k++) P.X(x - 2 + k * 2, y - 1 + (k % 2), '#e8e0b0'); }
    for (const [x, y] of [[7, G - 21], [12, G - 26], [17, G - 22]]) { P.R(x, y, 2, 2, '#d8503a'); P.X(x + 1, y, '#f0806a'); } }],
  ovceF: [40, 16, P => { const G = 15; for (const [x, f] of [[3, 0], [15, 1], [28, 0]]) { jastuk(P, x + 4, G - 7, 4, ['#d8d2c4', '#ece8de', '#ffffff']); P.R(x + (f ? -1 : 8), G - 9, 3, 3, '#3a3430'); P.X(x + (f ? -1 : 10), G - 10, '#3a3430'); for (const dx of [1, 6]) P.R(x + dx, G - 3, 1, 3, '#3a3430'); } }],
  magaracF: [26, 22, P => { const G = 21, c = '#8a8278'; P.R(5, G - 12, 13, 7, c); P.R(5, G - 7, 13, 1, '#6a645a'); for (const x of [6, 9, 14, 17]) P.R(x, G - 5, 1, 5, '#5a544a'); P.R(17, G - 17, 4, 6, c); P.R(19, G - 19, 5, 4, c); P.X(23, G - 16, '#3a3430'); P.R(18, G - 23, 1, 4, c); P.R(20, G - 23, 1, 4, c);
    P.R(7, G - 14, 8, 3, '#b8603a'); P.R(7, G - 11, 3, 4, '#a8783a'); P.R(13, G - 11, 3, 4, '#a8783a'); P.L(4, G - 11, 2, G - 6, '#5a544a'); P.X(22, G - 15, '#e8e0d0'); }],
  studnjaF: [22, 24, P => { const G = 23; kamenZid(P, 3, G - 9, 16, 9, '#d8c8a0', 2); P.R(2, G - 10, 18, 2, '#ece0bc'); P.R(4, G - 22, 2, 12, '#6a4a2a'); P.R(16, G - 22, 2, 12, '#6a4a2a'); P.R(4, G - 22, 14, 2, '#8a6a42'); P.R(10, G - 20, 1, 6, '#8a7a5a'); P.R(8, G - 14, 5, 3, '#8a6a42'); P.R(8, G - 14, 5, 1, '#aa8a5a'); }]
});

for (const [k, v] of Object.entries(PROPSF)) PROPS[k] = [v[0], v[1], v[2], null, 'fine'];
const PSET = { sl: ['smrekaF', 'livadaF', 'hisaSlF', 'smrekaF', 'kozolecF', 'lipaF', 'kravaF', 'znamenjeF', 'livadaF', 'smrekaF', 'hisaSlF'], it: ['pineF', 'livadaF', 'cypressF', 'houseItF', 'oliveF', 'livadaF', 'aqueductF', 'edicolaF', 'cypressF', 'balaF', 'pineF', 'oliveF', 'livadaF', 'cypressF'], hr: ['oliveF', 'suhozidF', 'kucaDalmF', 'cypressF', 'lavandaF', 'oliveF', 'kapelicaHrF', 'smokvaF', 'suhozidF', 'pineF', 'kucaDalmF', 'livadaF'], cg: ['cypressF', 'kucaBokaF', 'oleandarF', 'oliveF', 'palmaBF', 'agavaF', 'kapelicaHrF', 'cypressF', 'smokvaF', 'oleandarF', 'kucaBokaF', 'oliveF'],
  al: ['oliveF', 'kullaF', 'topolaF', 'bunkerF', 'oliveF', 'miljokazF', 'cypressF', 'topolaF', 'kullaF', 'bunkerF', 'oliveF'], mk: ['topolaF', 'ohridKucaF', 'orahF', 'crkvicaMkF', 'topolaF', 'duvanF', 'orahF', 'ohridKucaF', 'topolaF', 'duvanF'], gr: ['oliveF', 'kucaGrF', 'cypressF', 'kapelicaGrF', 'oliveF', 'ruinaGrF', 'kozaF', 'oliveF', 'kucaGrF', 'cypressF'],
  tr: ['narF', 'kucaTrF', 'cypressF', 'cinarF', 'cayF', 'cesmaF', 'narF', 'ruinaGrF', 'kucaTrF', 'cinarF'], cy: ['rogacF', 'kucaCyF', 'oliveF', 'kapelicaGrF', 'vinogradF', 'rogacF', 'cypressF', 'oliveF', 'kucaCyF'], sz: ['oliveF', 'kucaSzF', 'palmaBF', 'opuntiaF', 'ovceF', 'oliveF', 'studnjaF', 'magaracF', 'cypressF', 'kucaSzF', 'oliveF', 'palmaBF'] };

/* ===== RIM U FINIM PIKSELIMA =====
   Rim se crta u istim sitnim pikselima kao likovi (fine: likP(KD)/KD piksela scene po pikselu), pa stane puno više detalja:
   Bazilika sv. Petra (tambur, kupola s rebrima, lanterna, pročelje sa stupovima i kipovima), Berninijeva kolonada, obelisk,
   pinije i Koloseum, iza njih rimske kuće s crijepom i zvonik. Svjetlo je odozgo i zdesna. */
const RIM_W = 300, RIM_H = 168;
function rimScena(P) {
  const G = RIM_H - 1, C = {
    tr: '#e8d9b8', trL: '#f8efda', trD: '#cbb690', trDD: '#a89470', dome: '#8da2b8', domeL: '#b9c9d9', domeD: '#6c8098', rib: '#e2eaf1', ribD: '#9fb2c5',
    terra: '#c8643c', terraL: '#e2805a', terraD: '#9c4a2c', win: '#4a3626', shut: '#5f7f4e', gold: '#e2b84a',
    col: '#dcc39a', colL: '#efdcb6', colD: '#b9996f', colDD: '#9a7c58', arch: '#5c4430', archD: '#3e2e22',
    gra: '#d3c5a8', graL: '#ece2cc', graD: '#a99c82', trunk: '#7a5236', pin: ['#2f5230', '#3f6b3a', '#4f7d45', '#6a9a58']
  };
  // rimska kuća: zid, crijep u redovima, prozori s grilijama i kapcima
  const kuca = (x, w, h, wall) => {
    const t = G - h, wD = shade(wall, -.1), wL = shade(wall, .08);
    P.R(x, t, w, h, wall); P.R(x, t, 2, h, wD); P.R(x + w - 1, t, 1, h, wL);
    P.R(x - 1, t - 3, w + 2, 3, C.terra); for (let k = x - 1; k < x + w + 1; k += 2) P.X(k, t - 3, C.terraL); P.R(x - 1, t, w + 2, 1, C.terraD);
    for (let y = t + 5; y < G - 8; y += 9) for (let k = x + 3; k + 3 < x + w - 1; k += 7) { P.lit(k + 1, y, 2, 4, C.win); P.X(k, y, C.shut); P.R(k, y, 1, 4, C.shut); P.R(k + 3, y, 1, 4, C.shut); P.R(k, y + 4, 4, 1, wL); }
    P.R(x + Math.floor(w / 2) - 2, G - 7, 4, 7, C.win);
  };
  // 1) kuće iza svega i zvonik
  for (const [x, w, h, c] of [[0, 20, 50, '#e6b36c'], [19, 22, 58, '#ecc890'], [150, 18, 46, '#d9955a'], [167, 16, 62, '#e8c27e'], [196, 22, 54, '#e3a866'], [217, 20, 60, '#ecc890']]) kuca(x, w, h, c);
  { const x = 183, t = G - 86; P.R(x, t, 12, 86, '#e6c58e'); P.R(x, t, 2, 86, '#cfab72'); for (const y of [t + 10, t + 26, t + 42, t + 58]) P.R(x - 1, y, 14, 1, '#f3dcae');
    for (const y of [t + 3, t + 13]) { P.R(x + 3, y, 2, 6, C.archD); P.R(x + 7, y, 2, 6, C.archD); P.X(x + 3, y - 1, C.archD); P.X(x + 8, y - 1, C.archD); }
    P.T([[x - 1, t], [x + 6, t - 9], [x + 13, t]], C.terra); P.T([[x + 6, t - 9], [x + 13, t], [x + 6, t]], C.terraD); P.X(x + 6, t - 10, C.gold); }
  // 2) kupola sv. Petra: tambur sa stupovima i prozorima, kupola s rebrima, lanterna, kugla i križ
  const fx0 = 38, fx1 = 152, cx = 95, dT = 66, dB = 104;
  P.R(cx - 25, dT, 50, dB - dT, C.tr); P.R(cx - 25, dT, 3, dB - dT, C.trD); P.R(cx + 22, dT, 3, dB - dT, C.trL);
  for (let x = cx - 22; x <= cx + 18; x += 8) { P.R(x, dT + 4, 1, dB - dT - 6, C.trL); P.R(x + 2, dT + 4, 1, dB - dT - 6, C.trL); P.lit(x + 4, dT + 10, 3, 8, C.win); P.R(x + 3, dT + 8, 5, 1, C.trD); P.X(x + 5, dT + 7, C.trD); }
  P.R(cx - 27, dT, 54, 2, C.trL); P.R(cx - 27, dT + 2, 54, 1, C.trDD); P.R(cx - 26, dB - 4, 52, 1, C.trL);
  for (let dy = -40; dy <= 0; dy++) { const hw = Math.round(27 * Math.sqrt(Math.max(0, 1 - (dy * dy) / (40.5 * 40.5)))), y = dT + dy;
    P.R(cx - hw, y, hw * 2 + 1, 1, C.dome); P.R(cx - hw, y, Math.max(1, Math.round(hw * .45)), 1, C.domeD); P.R(cx + Math.round(hw * .25), y, Math.max(1, Math.round(hw * .5)), 1, C.domeL); }
  for (let k = -3; k <= 3; k++) { for (let dy = -38; dy <= 0; dy++) { const f = Math.sqrt(Math.max(0, 1 - (dy * dy) / (40.5 * 40.5))), x = Math.round(cx + k * 7.6 * f); P.X(x, dT + dy, k < 0 ? C.ribD : C.rib); } }
  for (let k = -2; k <= 2; k++) P.X(cx + k * 9, dT - 12 + Math.abs(k) * 2, C.trD);   // okrugli prozorčići na kupoli
  P.R(cx - 6, dT - 52, 12, 12, C.tr); for (let x = cx - 5; x <= cx + 4; x += 3) P.R(x, dT - 50, 1, 9, C.trL); P.R(cx - 7, dT - 41, 14, 1, C.trD); P.R(cx - 7, dT - 52, 14, 1, C.trL);
  P.E(cx, dT - 52, 6, 5, C.dome, true); P.R(cx + 1, dT - 56, 3, 1, C.domeL); P.E(cx, dT - 58, 1, 1, C.gold); P.R(cx, dT - 65, 1, 6, C.gold); P.R(cx - 2, dT - 63, 5, 1, C.gold);
  // male kupole sa strane
  for (const x of [52, 138]) { P.R(x - 6, 96, 12, 8, C.tr); P.E(x, 96, 6, 8, C.dome, true); P.R(x + 1, 90, 3, 2, C.domeL); P.R(x - 1, 85, 2, 4, C.tr); P.X(x - 1, 83, C.gold); }
  // 3) pročelje: atika s kipovima, vijenac s natpisom, osam golemih stupova, lođa, vrata i stube
  const fT = 104, w = fx1 - fx0;
  P.R(fx0, fT, w, G - fT, C.tr); P.R(fx0, fT, 2, G - fT, C.trD); P.R(fx1 - 2, fT, 2, G - fT, C.trL);
  for (let x = fx0 + 4; x < fx1 - 4; x += 8) P.R(x, fT + 3, 3, 3, C.trD);
  P.R(fx0 - 2, fT + 8, w + 4, 2, C.trL); P.R(fx0 - 2, fT + 10, w + 4, 1, C.trDD); P.R(fx0, fT + 11, w, 5, C.trL); for (let x = fx0 + 6; x < fx1 - 6; x += 3) P.X(x, fT + 13, C.trD); P.R(fx0 - 1, fT + 16, w + 2, 1, C.trD);
  for (let i = 0; i < 13; i++) { const x = Math.round(fx0 + 5 + i * (w - 10) / 12), big = i === 6; P.R(x, fT - (big ? 8 : 6), 2, big ? 8 : 6, C.trL); P.X(x, fT - (big ? 9 : 7), C.trL); P.X(x + 1, fT - 3, C.trD); }
  for (const x of [fx0 + 1, fx1 - 7]) { P.R(x, fT - 6, 6, 6, C.tr); P.E(x + 3, fT - 6, 3, 3, C.dome, true); P.O(x + 3, fT - 2, 1, 1, C.gold); }   // satovi
  const colY = fT + 18, colH = G - 8 - colY;
  for (const o of [5, 19, 33, 47, 64, 78, 92, 106]) { const x = fx0 + o; P.R(x, colY, 4, colH, C.trL); P.R(x, colY, 1, colH, C.trD); P.R(x + 3, colY, 1, colH, shade(C.trL, .1)); P.R(x - 1, colY, 6, 2, C.trL); P.R(x - 1, colY + 2, 6, 1, C.trD); P.R(x - 1, G - 9, 6, 2, C.trD); }
  for (const [a, b] of [[9, 19], [23, 33], [37, 47], [68, 78], [82, 92], [96, 106]]) { const x = fx0 + a + 2, ww = b - a - 4;
    P.T([[x - 1, colY + 6], [x + ww / 2, colY + 3], [x + ww + 1, colY + 6]], C.trL); P.lit(x, colY + 6, ww, 7, C.win); P.R(x - 1, colY + 13, ww + 2, 1, C.trL);
    P.lit(x + 1, colY + 20, ww - 2, 6, C.win); P.R(x, colY + 19, ww, 1, C.trL); }
  P.lit(cx - 5, colY + 3, 10, 11, C.win); P.E(cx, colY + 3, 5, 3, C.win, true); P.R(cx - 7, colY + 14, 14, 1, C.trL); P.R(cx - 7, colY + 15, 14, 1, C.trDD);   // lođa blagoslova
  for (const x of [fx0 + 12, fx0 + 26, cx - 3, fx1 - 30, fx1 - 16]) { P.R(x, G - 22, 6, 14, C.archD); P.E(x + 3, G - 22, 3, 2, C.archD, true); P.R(x + 1, G - 20, 1, 12, C.arch); }
  P.R(fx0 - 4, G - 7, w + 8, 2, C.trL); P.R(fx0 - 8, G - 5, w + 16, 2, C.tr); P.R(fx0 - 12, G - 3, w + 24, 3, C.trD); P.R(fx0 - 12, G - 3, w + 24, 1, C.trL);
  // 4) Berninijeva kolonada: stupovi u četiri reda, gređe, ograda i kipovi
  const kolonada = (x0, x1) => { const t = G - 30;
    P.R(x0, t + 6, x1 - x0, 24, C.archD); for (let x = x0 + 2; x < x1; x += 4) P.R(x, t + 8, 1, 20, C.trDD);
    for (let x = x0; x < x1 - 1; x += 4) { P.R(x, t + 7, 3, 21, C.tr); P.X(x + 2, t + 7, C.trL); P.R(x + 2, t + 8, 1, 20, shade(C.tr, .08)); P.R(x, t + 8, 1, 20, C.trD); }
    P.R(x0 - 1, t + 2, x1 - x0 + 2, 5, C.tr); P.R(x0 - 1, t + 2, x1 - x0 + 2, 1, C.trL); P.R(x0 - 1, t + 6, x1 - x0 + 2, 1, C.trDD);
    P.R(x0, t, x1 - x0, 2, C.trL); for (let x = x0 + 1; x < x1; x += 2) P.X(x, t + 1, C.trD);
    for (let x = x0 + 2; x < x1 - 1; x += 6) { P.R(x, t - 5, 2, 5, C.trL); P.X(x, t - 6, C.trL); P.X(x + 1, t - 2, C.trD); }
    P.R(x0 - 1, G - 2, x1 - x0 + 2, 3, C.trD); };
  kolonada(0, 34); kolonada(156, 214);
  // 5) obelisk iz Egipta s križem na vrhu
  { const ox = 170; P.R(ox - 6, G - 9, 13, 9, C.graD); P.R(ox - 5, G - 9, 11, 2, C.gra); P.R(ox - 4, G - 12, 9, 3, C.gra);
    P.T([[ox - 3, G - 12], [ox - 1.5, G - 64], [ox + 1.5, G - 64], [ox + 3, G - 12]], C.gra); P.L(ox + 2, G - 13, ox + 1, G - 63, C.graL); P.L(ox - 2, G - 13, ox - 1, G - 63, C.graD);
    P.T([[ox - 2, G - 64], [ox, G - 68], [ox + 2, G - 64]], C.graL); P.R(ox, G - 75, 1, 7, C.gold); P.R(ox - 2, G - 73, 5, 1, C.gold); }
  // 6) Koloseum: tri reda lukova i atika, desna strana urušena, kroz lukove se vidi unutarnji prsten
  { const x0 = 216, x1 = 299, rows = [[G - 22, 22], [G - 42, 20], [G - 62, 20]], aT = G - 78;
    const topAt = x => x < 262 ? aT : x < 266 ? G - 66 : Math.min(G - 26, G - 62 + Math.floor((x - 266) * .95) + Math.floor(hsh(x >> 1, 5) * 3) * 2);   // urušeni, nepravilni rub
    // unutarnji prsten, viši od urušenog vanjskog, tamniji
    for (let x = 262; x <= x1 - 2; x++) { const t = G - 52 + (x % 9 < 2 ? 1 : 0); P.R(x, t, 1, G - t, C.colD); if (x % 7 === 3) P.R(x, t + 6, 3, 9, C.archD); }
    P.R(262, G - 52, x1 - 263, 1, shade(C.colL, -.05));
    for (let x = x0; x <= x1; x++) { const t = topAt(x), e = (x - x0) / (x1 - x0), s = e < .12 ? -.12 : e > .9 ? .06 : 0; P.R(x, t, 1, G - t, shade(C.col, s)); }
    for (const [ry, rh] of rows) {
      for (let x = x0; x <= x1; x++) if (ry >= topAt(x) + 1) { P.X(x, ry, C.colL); P.X(x, ry + 1, C.colL); P.X(x, ry + 2, C.colDD); }   // vijenac samo gdje zid još stoji
      for (let x = x0 + 3; x < x1 - 4; x += 8) { if (ry < topAt(x + 3) + 3) continue; const ah = rh - 8, ay = ry + 5;
        P.R(x, ay, 5, ah, C.arch); P.E(x + 2, ay, 2, 2, C.arch, true); P.R(x + 3, ay + 1, 2, ah - 1, C.archD); if (ry === G - 62 || x > 262) P.R(x + 1, ay + 3, 2, ah - 4, shade(C.colD, -.1));
        P.R(x + 6, ry + 3, 1, rh - 3, C.colL); P.R(x - 2, ry + 3, 1, rh - 3, C.colD); P.lit(x + 1, ay + ah - 3, 1, 2, C.archD); }
    }
    for (let x = x0; x < 262; x++) { if (x % 8 === 4) { P.R(x, aT + 5, 2, 3, C.arch); } if (x % 8 === 0) P.R(x, aT + 2, 1, 14, C.colL); }
    P.R(x0, aT, 262 - x0, 2, C.colL); P.R(x0, aT + 2, 262 - x0, 1, C.colDD); P.R(x0, aT + 16, 262 - x0, 1, C.colD);
    for (const [hx, hy] of [[230, G - 70], [247, G - 33], [276, G - 50], [288, G - 17], [239, G - 52]]) { P.R(hx, hy, 2, 1, C.colD); P.X(hx + 1, hy + 1, C.colDD); }
    P.R(x0 - 2, G - 1, x1 - x0 + 4, 2, C.colD); }
  // 7) pinije ispred Koloseuma
  // pinija: deblo sa svjetlom zdesna, grane i široka krošnja od jastučića (sjena dolje, svjetlo gore desno)
  const pinija3 = (x, h, rw) => { const by = G, top = G - h, tc = shade(C.trunk, .18);
    P.L(x, by, x + 2, top + 5, C.trunk, 2); P.L(x + 1, by, x + 3, top + 5, tc); P.L(x + 2, top + 7, x - 6, top + 2, C.trunk); P.L(x + 2, top + 7, x + 9, top + 1, C.trunk); P.L(x + 2, top + 8, x + 1, top + 1, C.trunk);
    const puffs = [[-rw + 5, 1, 6, 4], [-rw / 2, -1, 7, 5], [0, -3, 8, 5], [rw / 2, -2, 7, 5], [rw - 5, 0, 6, 4], [-3, 1, 9, 4], [5, 1, 9, 4]];
    for (const [dx, dy, rx, ry] of puffs) P.E(Math.round(x + 2 + dx), top + dy + 1, rx, ry, C.pin[0]);
    for (const [dx, dy, rx, ry] of puffs) P.E(Math.round(x + 3 + dx), top + dy, rx - 1, ry - 1, C.pin[1]);
    for (const [dx, dy, rx, ry] of puffs) P.E(Math.round(x + 4 + dx), top + dy - 1, Math.max(1, rx - 4), Math.max(1, ry - 3), C.pin[2]);
    for (const [dx, dy, rx] of puffs.slice(1, 5)) P.R(Math.round(x + 4 + dx), top + dy - 3, Math.max(1, rx - 5), 1, C.pin[3]); };
  pinija3(206, 74, 17); pinija3(232, 62, 14);
}

/* ===== FINI PIKSELI: zajednički alati =====
   Za zgrade, drveće i livade u istim sitnim pikselima kao likovi: kamen u redovima s ugaonim kamenovima, crijep u redovima,
   prozori s okvirom, kapcima i cvijećem, lučna vrata, kuća sa svime time, čempres, maslina, pinija. Svjetlo zdesna. */
function kamenZid(P, x, y, w, h, base, seed = 0) {
  const D = shade(base, -.07), L = shade(base, .06), Q = shade(base, .11);
  P.R(x, y, w, h, base);
  for (let r = 0; r * 3 < h; r++) { const y0 = y + r * 3; if (y0 + 2 < y + h) P.R(x, y0 + 2, w, 1, D);
    for (let k = x + ((r * 4 + seed) % 7); k < x + w; k += 7) { P.R(k, y0, 1, Math.min(2, y + h - y0), D); if (hsh(k + seed, r) < .22) P.R(k + 1, y0, Math.min(5, x + w - k - 1), Math.min(2, y + h - y0), L); } }
  for (let r = 0; r * 3 < h; r++) { const qw = r % 2 ? 2 : 3, hh = Math.min(2, y + h - y - r * 3); P.R(x, y + r * 3, qw, hh, Q); P.R(x + w - qw, y + r * 3, qw, hh, Q); }
}
function crijep(P, x, y, w, rows, col = '#c8643c') {
  const L = shade(col, .17), D = shade(col, -.18);
  for (let r = 0; r < rows; r++) { const yy = y + r * 2; P.R(x, yy, w, 2, col); for (let k = x + (r % 2); k < x + w; k += 2) P.X(k, yy, L); P.R(x, yy + 1, w, 1, r === rows - 1 ? D : col); }
  P.R(x + 1, y + rows * 2, w - 2, 1, shade(col, -.4));
}
const CVJ = ['#e2402c', '#f08aa0', '#f4f1ea', '#f2b134'];
function prozor(P, x, y, sh, cv) {
  P.R(x - 1, y - 1, 4, 1, '#8a6a52'); P.lit(x, y, 2, 3, '#3e2c22'); P.X(x + 1, y, '#5e5468'); P.R(x - 1, y + 3, 4, 1, '#f3e6d0');
  if (sh) { P.R(x - 2, y, 1, 3, sh); P.R(x + 2, y, 1, 3, shade(sh, .12)); }
  if (cv) { P.R(x - 1, y + 4, 4, 1, '#5f7f3a'); P.X(x - 1, y + 3, cv); P.X(x + 1, y + 3, cv); P.X(x + 2, y + 4, '#7fa04e'); }
}
function vrataF(P, x, by, w = 3, h = 5, col = '#5a3a26') {
  P.R(x - 1, by - h, w + 2, h + 1, '#e9d8bd'); P.R(x, by - h + 2, w, h - 1, col); P.R(x + 1, by - h + 1, w - 2, 1, col); P.R(x + w - 1, by - h + 3, 1, h - 3, shade(col, .14)); P.R(x - 2, by, w + 4, 1, '#cbb690');
}
function kucaF(P, x, by, w, h, wall, o = {}) {
  const t = by - h, rows = o.rows || 3, roof = o.roof || '#c8643c', sh = o.sh === undefined ? '#5f7f4e' : o.sh;
  kamenZid(P, x, t, w, h, wall, x);
  if (o.dim !== false && w > 9) { P.R(x + w - 5, t - rows * 2 - 4, 3, 5, shade(wall, -.12)); P.R(x + w - 6, t - rows * 2 - 5, 5, 1, '#8a6a52'); P.smoke(x + w - 4, t - rows * 2 - 7); }
  crijep(P, x - 2, t - rows * 2, w + 4, rows, roof);
  for (let fy = t + 3; fy < by - 8; fy += 7) for (let k = x + 3; k + 3 < x + w - 1; k += 6) prozor(P, k, fy, sh, hsh(k, fy) < .3 ? CVJ[Math.floor(hsh(fy, k) * 4)] : null);
  if (o.loggia) { const lx = x + w - 9; P.R(lx, t + 2, 7, 5, '#3e2c22'); P.R(lx + 3, t + 2, 1, 5, wall); P.X(lx, t + 2, wall); P.X(lx + 6, t + 2, wall); P.R(lx, t + 7, 7, 1, '#f3e6d0'); }
  if (o.vrata !== false && h > 9) vrataF(P, x + Math.floor(w / 2) - 1, by - 1);
}
function cempresF(P, x, by, h) {
  const C0 = '#21432a', C1 = '#2d5833', C2 = '#3c6d42', C3 = '#5a8c56';
  P.R(x, by - 2, 1, 3, '#6b4a2a');
  for (let k = 0; k < h - 2; k++) { const y = by - 2 - k, t = k / (h - 2), hw = Math.max(0, Math.round((t < .25 ? .65 + t * 1.4 : 1 - (t - .25) / .75) * (h * .075 + 1.4)));
    for (let dx = -hw; dx <= hw; dx++) P.X(x + dx, y, dx === -hw && hw > 0 ? C0 : dx === hw && hw > 0 ? C3 : (k + (dx + 9) * 2) % 5 === 0 ? C0 : dx > 0 ? C2 : C1); }
}
function maslinaF(P, x, by, s = 1) {
  const tr = '#6e5a46', trL = '#9a8268', h = Math.round(6 * s);
  P.L(x, by, x - 1, by - h, tr, 2); P.L(x + 1, by, x, by - h, trL); P.L(x - 1, by - h, x - Math.round(5 * s), by - h - Math.round(3 * s), tr); P.L(x, by - h, x + Math.round(5 * s), by - h - Math.round(4 * s), tr);
  for (const [dx, dy, r] of [[-6, -9, 4], [6, -10, 4], [0, -13, 5], [-2, -8, 4], [4, -7, 3]]) jastuk(P, x + Math.round(dx * s), by + Math.round(dy * s), Math.max(2, Math.round(r * s)), ['#5c7450', '#869c6c', '#b4c496']);
  for (const [dx, dy] of [[-5, -11], [2, -15], [7, -12]]) P.X(x + Math.round(dx * s), by + Math.round(dy * s), '#d2dcba');
}
function pinijaF(P, x, by, h, rw) {
  const top = by - h, T = '#7a5236', tc = shade(T, .18), pin = ['#2f5230', '#3f6b3a', '#4f7d45', '#6a9a58'];
  P.L(x, by, x + 2, top + 5, T, 2); P.L(x + 1, by, x + 3, top + 5, tc); P.L(x + 2, top + 7, x - 6, top + 2, T); P.L(x + 2, top + 7, x + 9, top + 1, T); P.L(x + 2, top + 8, x + 1, top + 1, T);
  const pf = [[-rw + 5, 1, 6, 4], [-rw / 2, -1, 7, 5], [0, -3, 8, 5], [rw / 2, -2, 7, 5], [rw - 5, 0, 6, 4], [-3, 1, 9, 4], [5, 1, 9, 4]];
  for (const [dx, dy, rx, ry] of pf) P.E(Math.round(x + 2 + dx), top + dy + 1, rx, ry, pin[0]);
  for (const [dx, dy, rx, ry] of pf) P.E(Math.round(x + 3 + dx), top + dy, rx - 1, ry - 1, pin[1]);
  for (const [dx, dy, rx, ry] of pf) P.E(Math.round(x + 4 + dx), top + dy - 1, Math.max(1, rx - 4), Math.max(1, ry - 3), pin[2]);
  for (const [dx, dy, rx] of pf.slice(1, 5)) P.R(Math.round(x + 4 + dx), top + dy - 3, Math.max(1, rx - 5), 1, pin[3]);
}
// debeli luk (potpornjak): četvrtina elipse od zida (cx, cy-ry) do stupa (cx-rx, cy)
function lukF(P, cx, cy, rx, ry, col, t = 3) { for (let a = 0; a <= 1.0001; a += .02) P.R(Math.round(cx - rx * Math.cos(a * Math.PI / 2)), Math.round(cy - ry * Math.sin(a * Math.PI / 2)), t, t, col); }

/* ===== ASIZ U FINIM PIKSELIMA =====
   Bazilika sv. Franje: donji trijem s lukovima, ulaz u donju baziliku s renesansnim trijemom i ružom, golemi lukovi Svetog
   samostana s pilastrima i galerijom, samostan s prozorima, lađa s okruglim potpornjacima, romanički zvonik, pročelje gornje
   bazilike s ružom i Lođom blagoslova, travnjak PAX s tau-križem od šimšira. Grad od ružičasto-bijelog kamena u terasama,
   Minervin hram i Gradski toranj, katedrala sv. Rufina s tri ruže, Bazilika sv. Klare s lukovima potpornjaka, gradske
   zidine s vratima, tvrđava Rocca Maggiore na vrhu, a niz padinu terase sa suhozidima, maslinama i čempresima. */
const ASIZ_W = 380, ASIZ_H = 188;
function asizScena(P) {
  const G = ASIZ_H - 1, C = {
    ro: '#efd6c8', roL: '#fbeae1', roD: '#d2b1a2', roDD: '#aa8a7c', wh: '#f6efe4', whD: '#ddd2c2',
    terra: '#c8643c', win: '#4a3626', archD: '#3e2e22', arch: '#5c4430', glass: '#4a3a48', gold: '#e2b84a',
    hill: '#a9b682', hillL: '#c0ca96', hillD: '#8c9c68', wallS: '#d8d0bc', lawn: '#7fa457', lawnL: '#9cbc6c', box: '#3f6a32',
    rc: '#dcc3b0', rcD: '#b9a08c', rcL: '#efdfd0'
  };
  const crest = x => x <= 300 ? Math.round(G - 52 - x * .31 - 8 * Math.sin(x * .021 + .4)) : Math.round(G - (52 + 300 * .31 + 8 * Math.sin(300 * .021 + .4)) * Math.cos((x - 300) / 80 * Math.PI / 2) ** 1.3);
  const zidovi = ['#efd6c8', '#f3e0cc', '#e9cab7', '#f7e9d8', '#ecd0bc', '#f4e4d6'];
  // 1) brdo s terasama od suhozida i maslinama
  for (let x = 0; x < ASIZ_W; x++) { const t = crest(x); P.R(x, t, 1, G - t + 1, C.hill); P.X(x, t, C.hillL); P.X(x, t + 1, C.hillL);
    for (let k = 0; k < 12; k++) { const y = t + 9 + k * 10; if (y < G - 1) { P.X(x, y, (x + k) % 5 ? C.wallS : shade(C.wallS, -.12)); P.X(x, y + 1, C.hillD); } }
    if (hsh(x, 3) < .08) P.X(x, t + 4 + Math.floor(hsh(x, 4) * 30), C.hillD); }
  for (let x = 300; x < ASIZ_W - 6; x += 11) for (let k = 0; k < 9; k++) { const y = crest(x) + 8 + k * 10; if (y > G - 3 || hsh(x, k) > .7) continue; maslinaF(P, x + (k % 2) * 4, y, .55); }
  // 2) Rocca Maggiore: utvrda s kulom, kruništem, puškarnicama i zidom niz brdo do male okrugle kule
  { const rx = 280, b = crest(300) + 8;
    for (let x = 236; x < 282; x++) { const y = crest(x) - 4; P.R(x, y, 1, 5, C.rc); if (x % 3 === 0) P.X(x, y - 1, C.rc); }
    P.R(232, crest(234) - 16, 9, 16, C.rc); P.R(232, crest(234) - 16, 2, 16, C.rcD); for (let x = 232; x < 241; x += 3) P.R(x, crest(234) - 18, 2, 2, C.rc);
    kamenZid(P, rx, b - 22, 46, 22, C.rc, 3); for (let x = rx; x < rx + 46; x += 4) P.R(x, b - 24, 2, 2, C.rc);
    kamenZid(P, rx + 16, b - 50, 14, 28, C.rc, 5); P.R(rx + 16, b - 50, 2, 28, C.rcD); P.R(rx + 28, b - 50, 2, 28, C.rcL);
    P.R(rx + 15, b - 52, 16, 2, C.rcL); for (let x = rx + 15; x < rx + 31; x += 3) { P.R(x, b - 55, 2, 3, C.rc); P.X(x, b - 50, C.rcD); }
    kamenZid(P, rx - 8, b - 34, 10, 34, C.rc, 7); P.R(rx - 8, b - 34, 2, 34, C.rcD); for (let x = rx - 8; x < rx + 2; x += 3) P.R(x, b - 36, 2, 2, C.rc);
    kamenZid(P, rx + 38, b - 30, 10, 8, C.rc, 9);
    for (const [x, y] of [[rx + 21, b - 44], [rx + 21, b - 34], [rx + 25, b - 40], [rx - 5, b - 28], [rx - 5, b - 18], [rx + 8, b - 16], [rx + 36, b - 16]]) P.R(x, y, 1, 3, C.archD); }
  // 3) grad: kuće u terasama (stražnji redovi i iza bazilike)
  const kuce = (x0, x1, row) => { for (let x = x0; x < x1;) { const w = 12 + Math.floor(hsh(x, row) * 8), h = 12 + Math.floor(hsh(x, row + 9) * 6), by = crest(x + (w >> 1)) + 12 + row * 16;
    if (by > G - 34 || x + w > ASIZ_W - 2) break; kucaF(P, x, by, w, h, zidovi[Math.floor(hsh(x, row + 3) * zidovi.length)], { rows: 2, loggia: hsh(x, row + 7) < .15, dim: hsh(x, row + 8) < .5 });
    x += w + (hsh(x, row + 30) < .35 ? 3 : 1); } };
  kuce(150, 236, 0); kuce(156, 236, 1); kuce(240, 330, 0); kuce(244, 338, 1); kuce(248, 350, 2);
  // 4) katedrala sv. Rufina: pročelje s tri ruže, zvonik
  { const x0 = 262, w = 24, by = crest(274) + 34, t = by - 30, rc = x0 + w / 2;
    kamenZid(P, x0, t, w, 30, C.ro, 11); P.T([[x0 - 1, t], [rc, t - 8], [x0 + w + 1, t]], C.ro); P.L(x0 - 1, t, rc, t - 8, C.roL); P.L(rc, t - 8, x0 + w + 1, t, C.roL);
    P.R(x0, t + 11, w, 1, C.roL); P.R(x0, t + 12, w, 1, C.roDD);
    for (const [cx, r] of [[rc, 4], [x0 + 5, 2], [x0 + w - 5, 2]]) { P.E(cx, t + 6, r, r, C.glass); P.O(cx, t + 6, r, r, C.roL); if (r > 2) for (let a = 0; a < 8; a++) P.L(cx, t + 6, cx + Math.round(3 * Math.cos(a * Math.PI / 4)), t + 6 + Math.round(3 * Math.sin(a * Math.PI / 4)), C.roL); }
    for (const dx of [-8, -2, 4]) { P.R(rc + dx, by - 9, 4, 9, C.archD); P.E(rc + dx + 1.5, by - 9, 2, 2, C.archD, true); }
    kamenZid(P, x0 + w + 2, t - 22, 10, 52, C.ro, 13); P.R(x0 + w + 2, t - 22, 1, 52, C.roD); for (const y of [t - 18, t - 6]) { P.R(x0 + w + 4, y, 2, 6, C.archD); P.R(x0 + w + 8, y, 2, 6, C.archD); }
    P.R(x0 + w + 1, t - 23, 12, 2, C.roL); P.T([[x0 + w + 2, t - 23], [x0 + w + 7, t - 28], [x0 + w + 12, t - 23]], C.ro); }
  // 5) Minervin hram (šest stupova i zabat) i Gradski toranj s kruništem
  { const x0 = 238, by = crest(246) + 40, t = by - 20;
    P.R(x0 - 1, t - 1, 20, 2, C.wh); P.T([[x0 - 1, t - 1], [x0 + 9, t - 7], [x0 + 19, t - 1]], C.wh); P.T([[x0 + 2, t - 2], [x0 + 9, t - 5], [x0 + 16, t - 2]], C.whD);
    P.R(x0, t + 1, 18, 17, C.archD); for (let k = 0; k < 6; k++) { const cx = x0 + k * 3 + 1; P.R(cx, t + 1, 2, 16, C.wh); P.X(cx + 1, t + 1, '#ffffff'); P.R(cx - 1, t + 1, 4, 1, C.wh); }
    P.R(x0 - 2, by - 3, 22, 1, C.whD); P.R(x0 - 3, by - 2, 24, 1, C.wh); P.R(x0 - 4, by - 1, 26, 1, C.whD);
    const tx = x0 + 22; kamenZid(P, tx, t - 30, 8, 50, '#e6d2bc', 15); P.R(tx, t - 30, 1, 50, '#c9b29a'); P.R(tx - 1, t - 31, 10, 2, '#f2e2ce'); for (let x = tx - 1; x < tx + 9; x += 3) P.R(x, t - 34, 2, 3, '#e6d2bc');
    P.E(tx + 4, t - 22, 2, 2, '#f8f2e6'); P.X(tx + 4, t - 22, '#3a2c24'); P.X(tx + 4, t - 23, '#3a2c24'); P.R(tx + 3, t - 14, 2, 5, C.archD); }
  // 6) Bazilika sv. Klare: lukovi potpornjaka, pročelje na prugama, ruža, zvonik s čunjem
  { const x0 = 334, x1 = 358, by = crest(346) + 46, t = by - 32, rc = (x0 + x1) / 2;
    for (let k = 0; k < 3; k++) { const px = x0 - 26 + k * 9; P.R(px, t + 12, 4, by - t - 12, C.ro); P.R(px, t + 12, 1, by - t - 12, C.roD); lukF(P, x0, t + 15, x0 - px - 2, 12, C.roDD, 4); lukF(P, x0, t + 14, x0 - px - 2, 12, C.ro, 3); lukF(P, x0, t + 13, x0 - px - 2, 12, C.roL, 1); }
    for (let y = t; y < by; y++) P.R(x0, y, x1 - x0, 1, Math.floor((y - t) / 3) % 2 ? C.wh : C.ro);
    P.T([[x0 - 1, t], [rc, t - 10], [x1 + 1, t]], C.ro); for (let y = t - 9; y < t; y += 3) P.R(x0 + 2, y, x1 - x0 - 4, 1, C.wh);
    P.E(rc, t + 9, 6, 6, C.glass); P.O(rc, t + 9, 6, 6, C.roL); P.O(rc, t + 9, 2, 2, C.roL); for (let a = 0; a < 12; a++) P.L(rc + Math.round(2 * Math.cos(a * Math.PI / 6)), t + 9 + Math.round(2 * Math.sin(a * Math.PI / 6)), rc + Math.round(5 * Math.cos(a * Math.PI / 6)), t + 9 + Math.round(5 * Math.sin(a * Math.PI / 6)), C.roL);
    P.R(rc - 4, by - 12, 8, 12, C.roD); P.R(rc - 3, by - 10, 6, 10, C.archD); P.E(rc, by - 10, 3, 3, C.archD, true);
    kamenZid(P, x1 + 4, t - 30, 8, 30 + by - t, C.ro, 17); P.R(x1 + 4, t - 30, 1, 30 + by - t, C.roD); for (const y of [t - 25, t - 12]) { P.R(x1 + 6, y, 1, 5, C.archD); P.R(x1 + 9, y, 1, 5, C.archD); }
    P.T([[x1 + 3, t - 30], [x1 + 8, t - 42], [x1 + 13, t - 30]], C.ro); P.T([[x1 + 8, t - 42], [x1 + 13, t - 30], [x1 + 8, t - 30]], C.roD); P.X(x1 + 8, t - 43, C.gold); }
  // 7) gradske zidine s kulama i vratima
  { const y = G - 34;
    for (let x = 238; x < 366; x++) { if (x > crest(x) + 400) continue; P.R(x, y, 1, 12, x % 9 ? C.rc : C.rcD); if (x % 4 < 2) P.R(x, y - 2, 1, 2, C.rc); }
    P.R(238, y + 2, 128, 1, C.rcD); kamenZid(P, 238, y + 3, 128, 9, C.rc, 19);
    for (const tx of [252, 300, 352]) { kamenZid(P, tx, y - 8, 10, 20, C.rc, tx); P.R(tx, y - 8, 1, 20, C.rcD); for (let x = tx; x < tx + 10; x += 3) P.R(x, y - 10, 2, 2, C.rc); P.R(tx + 4, y - 4, 1, 3, C.archD); }
    P.R(320, y + 2, 9, 10, C.archD); P.E(324, y + 2, 4, 3, C.archD, true); P.R(319, y - 2, 11, 1, C.rcL); }
  // 8) Sveti samostan: donji trijem s lukovima, golemi lukovi s pilastrima, galerija, samostan s prozorima
  const lv = G - 46;
  kamenZid(P, 0, G - 30, 40, 30, C.ro, 21); crijep(P, -1, G - 34, 42, 2); for (let x = 3; x < 38; x += 7) { P.R(x, G - 18, 5, 18, C.arch); P.E(x + 2, G - 18, 2, 3, C.arch, true); P.R(x + 3, G - 17, 2, 17, C.archD); P.R(x + 6, G - 20, 1, 20, C.roL); }
  for (let x = 4; x < 38; x += 7) prozor(P, x + 1, G - 27, null, null);
  kamenZid(P, 36, lv, 196, 46, C.ro, 23); P.R(36, lv, 196, 2, C.roL); P.R(36, lv + 2, 196, 1, C.roDD); P.R(36, G - 31, 196, 1, C.roL); P.R(36, G - 30, 196, 1, C.roDD);
  for (let x = 40; x < 226; x += 16) { P.R(x, G - 23, 10, 23, C.arch); P.E(x + 5, G - 23, 5, 5, C.arch, true); P.R(x + 5, G - 26, 5, 26, C.archD); P.R(x + 1, G - 14, 1, 14, shade(C.arch, .1));
    P.R(x + 11, G - 29, 4, 29, C.roL); P.R(x + 11, G - 29, 1, 29, C.ro); P.R(x - 1, G - 29, 1, 29, C.roD); P.R(x + 10, G - 31, 6, 2, C.roL); P.lit(x + 4, G - 8, 2, 3, C.archD); }
  for (let x = 38; x < 230; x += 6) { P.R(x, lv + 5, 3, 8, C.arch); P.X(x + 1, lv + 4, C.arch); P.R(x + 2, lv + 5, 1, 8, C.archD); P.R(x - 1, lv + 13, 5, 1, C.roL); }
  kamenZid(P, 36, lv - 20, 78, 20, C.ro, 25); crijep(P, 35, lv - 24, 80, 2); for (let x = 40; x < 112; x += 6) { prozor(P, x, lv - 16, null, null); prozor(P, x, lv - 8, null, null); }
  for (let x = 48; x < 112; x += 22) { P.R(x, lv - 20, 3, 20, C.roL); P.R(x, lv - 20, 1, 20, C.roD); }
  // 9) ulaz u donju baziliku: renesansni trijem sa stupovima i zabatom, gotička vrata, ruža iznad
  { const x0 = 6, by = G; kamenZid(P, x0 - 2, by - 44, 32, 14, C.ro, 27); P.E(x0 + 14, by - 38, 4, 4, C.glass); P.O(x0 + 14, by - 38, 4, 4, C.roL); for (let a = 0; a < 8; a++) P.L(x0 + 14, by - 38, x0 + 14 + Math.round(3 * Math.cos(a * Math.PI / 4)), by - 38 + Math.round(3 * Math.sin(a * Math.PI / 4)), C.roL);
    P.T([[x0 - 3, by - 44], [x0 + 14, by - 52], [x0 + 31, by - 44]], C.ro); P.L(x0 - 3, by - 44, x0 + 14, by - 52, C.roL); P.L(x0 + 14, by - 52, x0 + 31, by - 44, C.roL);
    P.R(x0 + 2, by - 30, 24, 30, C.archD); for (const dx of [5, 13]) { P.R(x0 + dx, by - 22, 6, 22, '#5a3a26'); P.E(x0 + dx + 3, by - 22, 3, 4, '#5a3a26', true); P.R(x0 + dx + 4, by - 20, 1, 20, '#7a5236'); }
    P.R(x0, by - 31, 28, 3, C.wh); P.T([[x0, by - 31], [x0 + 14, by - 37], [x0 + 28, by - 31]], C.wh); P.T([[x0 + 4, by - 32], [x0 + 14, by - 35], [x0 + 24, by - 32]], C.whD);
    for (const dx of [0, 25]) { P.R(x0 + dx, by - 28, 3, 28, C.wh); P.X(x0 + dx + 2, by - 28, '#ffffff'); P.R(x0 + dx - 1, by - 28, 5, 1, C.wh); P.R(x0 + dx - 1, by - 2, 5, 2, C.whD); } }
  // 10) lađa gornje bazilike s okruglim potpornjacima, romanički zvonik
  kamenZid(P, 112, lv - 40, 42, 40, C.ro, 29); crijep(P, 110, lv - 46, 46, 3);
  for (let x = 116; x < 152; x += 7) { P.R(x + 2, lv - 34, 2, 14, C.glass); P.E(x + 3, lv - 34, 1, 1, C.glass, true); P.X(x + 3, lv - 30, C.gold); }
  for (const x of [112, 132, 148]) { P.R(x, lv - 32, 6, 32, C.roL); P.R(x, lv - 32, 2, 32, C.ro); P.R(x + 5, lv - 32, 1, 32, shade(C.roL, .06)); for (let y = lv - 30; y < lv; y += 3) P.R(x, y, 6, 1, shade(C.roL, -.05)); P.T([[x - 1, lv - 32], [x + 3, lv - 40], [x + 7, lv - 32]], C.ro); P.T([[x + 3, lv - 40], [x + 7, lv - 32], [x + 3, lv - 32]], C.roL); }
  { const x = 118, t = lv - 82; kamenZid(P, x, t, 14, 82, C.ro, 31); P.R(x, t, 2, 82, C.roD); P.R(x + 12, t, 2, 82, C.roL);
    for (const y of [t + 18, t + 38, t + 58]) { P.R(x - 1, y, 16, 1, C.roL); P.R(x - 1, y + 1, 16, 1, C.roDD); }
    for (const y of [t + 4, t + 22, t + 42]) { P.R(x + 3, y, 3, 9, C.archD); P.R(x + 8, y, 3, 9, C.archD); P.X(x + 4, y - 1, C.archD); P.X(x + 9, y - 1, C.archD); P.R(x + 6, y + 2, 2, 7, C.ro); }
    P.T([[x - 1, t], [x + 7, t - 10], [x + 15, t]], C.ro); P.T([[x + 7, t - 10], [x + 15, t], [x + 7, t]], C.roD); P.R(x + 7, t - 16, 1, 6, C.gold); P.R(x + 5, t - 14, 5, 1, C.gold); }
  // 11) pročelje gornje bazilike: zabat s okulom, ruža s dvanaest krakova, gotička dvostruka vrata, Lođa blagoslova
  { const x0 = 154, x1 = 192, t = lv - 50, rc = (x0 + x1) / 2;
    kamenZid(P, x0, t, x1 - x0, 50, C.ro, 33); P.R(x0, t, 2, 50, C.roD); P.R(x1 - 2, t, 2, 50, C.roL);
    P.T([[x0 - 1, t], [rc, t - 15], [x1 + 1, t]], C.ro); P.T([[rc, t - 15], [x1 + 1, t], [rc, t]], C.roL); P.L(x0 - 1, t, rc, t - 15, C.roL); P.L(rc, t - 15, x1 + 1, t, C.roL); P.E(rc, t - 6, 2, 2, C.glass); P.O(rc, t - 6, 2, 2, C.roL);
    for (const y of [t + 1, t + 27]) { P.R(x0, y, x1 - x0, 1, C.roL); P.R(x0, y + 1, x1 - x0, 1, C.roDD); }
    P.E(rc, t + 14, 10, 10, C.glass); P.O(rc, t + 14, 10, 10, C.roL); P.O(rc, t + 14, 4, 4, C.roL); P.O(rc, t + 14, 7, 7, shade(C.glass, .15));
    for (let a = 0; a < 12; a++) P.L(rc + Math.round(4 * Math.cos(a * Math.PI / 6)), t + 14 + Math.round(4 * Math.sin(a * Math.PI / 6)), rc + Math.round(9 * Math.cos(a * Math.PI / 6)), t + 14 + Math.round(9 * Math.sin(a * Math.PI / 6)), C.roL);
    P.E(rc, t + 14, 1, 1, C.gold); for (const cx of [x0 + 5, x1 - 5]) { P.E(cx, t + 9, 2, 2, C.glass); P.O(cx, t + 9, 2, 2, C.roL); }
    for (const [cx, cy] of [[x0 + 4, t + 22], [x1 - 4, t + 22], [x0 + 4, t + 4], [x1 - 4, t + 4]]) P.X(cx, cy, C.gold);   // simboli evanđelista
    P.R(rc - 10, t + 33, 20, 17, C.roD); P.E(rc, t + 33, 10, 7, C.roD, true); P.E(rc, t + 33, 8, 5, C.roL, true);
    for (const dx of [-8, 1]) { P.R(rc + dx, t + 34, 7, 16, C.archD); P.E(rc + dx + 3, t + 34, 3, 4, C.archD, true); P.R(rc + dx + 1, t + 36, 1, 14, C.arch); P.R(rc + dx + 5, t + 36, 1, 14, shade(C.archD, .1)); }
    P.R(rc - 1, t + 30, 2, 20, C.roL);
    P.R(x0 - 9, t + 22, 9, 8, C.ro); P.R(x0 - 8, t + 23, 3, 5, C.archD); P.R(x0 - 4, t + 23, 3, 5, C.archD); P.R(x0 - 10, t + 30, 11, 1, C.roL); P.R(x0 - 10, t + 31, 11, 1, C.roDD); P.R(x0 - 10, t + 21, 11, 1, C.roL); }
  // 12) travnjak s natpisom PAX i tau-križem, obrub od šimšira, čempresi
  P.R(192, lv - 7, 42, 7, C.lawn); P.R(192, lv - 7, 42, 1, C.lawnL); P.R(192, lv - 1, 42, 1, C.box);
  P.txt(197, lv - 6, 'PA', C.box); for (let k = 0; k < 5; k++) { P.X(205 + Math.round(k * .5), lv - 6 + k, C.box); P.X(207 - Math.round(k * .5), lv - 6 + k, C.box); }
  P.R(214, lv - 6, 7, 1, C.box); P.R(217, lv - 6, 1, 5, C.box);
  for (const [x, h] of [[226, 22], [231, 26]]) cempresF(P, x, lv - 1, h);
  // 13) podnožje: masline, čempresi i cvijeće uz put
  for (const [x, h] of [[236, 30], [242, 36], [368, 34]]) cempresF(P, x, G, h);
  for (const [x, s] of [[252, .9], [276, 1], [296, .85], [318, 1], [344, .9]]) maslinaF(P, x, G - 1, s);
  for (let x = 236; x < ASIZ_W - 2; x += 3) if (hsh(x, 91) < .4) { P.X(x, G - 1, '#6f9a4e'); if (hsh(x, 92) < .35) P.X(x, G - 2, CVJ[Math.floor(hsh(x, 93) * 4)]); }
}

/* ===== LA VERNA =====
   Planina između Asiza i Loreta gdje je sv. Franjo 1224. primio stigme: golema okomita stijena od vapnenca s pukotinama
   i izbočinama, svetište na rubu litice (samostan, Hodnik stigmi s lukovima, crkva sa zvonikom, kapelica Stigmi), šuma jela
   i bukava na vrhu i niz padine, veliki drveni križ na stijeni. Stoji uz cestu između Asiza i Loreta (ZNAM, fk 1),
   a iznad kapelice tiho trepere zlatne iskre. */
const VERNA_W = 200, VERNA_H = 172;
function vernaScena(P) {
  const G = VERNA_H - 1, K0 = '#d3d0c4', KL = '#ebe8dd', KD = '#aeab9d', KDD = '#8a8778', F = ['#2f5233', '#3e6a40', '#527f4c'], B = ['#4a6e3c', '#62874c', '#82a660'];
  // tijelo planine pod šumom: zaobljeni vrh i blaža desna padina
  const OBR = [[0, G - 3], [8, G - 20], [16, G - 42], [26, G - 66], [34, G - 132], [60, G - 146], [96, G - 151], [126, G - 152], [146, G - 148], [160, G - 138], [170, G - 122], [178, G - 102], [184, G - 80], [190, G - 54], [195, G - 30], [200, G - 3]];
  const rub = x => { for (let i = 1; i < OBR.length; i++) if (x <= OBR[i][0]) { const [a, ya] = OBR[i - 1], [b2, yb] = OBR[i]; return Math.round(ya + (yb - ya) * (x - a) / (b2 - a)); } return G - 3; };
  for (let x = 0; x < VERNA_W; x++) { const t = rub(x); P.R(x, t, 1, G - t + 1, F[1]); }
  // stijena: okomita litica pod svetištem
  const rockTop = x => G - 130 + Math.round(Math.sin(x * .2) * 1.5), rockBot = x => G - 50 - Math.round(10 * Math.sin((x - 26) / 90 * Math.PI)) - (x % 7 < 2 ? 2 : 0);
  for (let x = 28; x < 116; x++) { const t = rockTop(x), b = rockBot(x), e = (x - 28) / 88;
    for (let y = t; y < b; y++) { let c = e < .22 ? KD : e > .72 ? KL : K0; if ((y - t) % 9 === 0) c = shade(c, -.08); if (y < t + 3) c = KDD; P.X(x, y, c); }
    if (hsh(x >> 1, 3) < .16) P.R(x, t + 4, 1, b - t - 8, KDD);   // okomite pukotine
    if (hsh(x, 5) < .07) jastuk(P, x, t + 14 + Math.floor(hsh(x, 6) * (b - t - 20)), 2, F);   // grmići na izbočinama
  }
  for (let x = 30; x < 114; x += 3) P.X(x, rockBot(x), KDD);
  // šuma: jele i bukve na vrhu i niz padine
  // unutra: redovi jela i bukava, svaki red malo pomaknut, pa šuma nema pruga
  for (let y = G - 4; y > G - 150; y -= 7) for (let x = 2 + ((y >> 1) % 6); x < VERNA_W - 2; x += 6) { const t = rub(x); if (y < t + 8 || (x > 27 && x < 116 && y < rockBot(x) + 4)) continue; const r = hsh(x, y);
    if (r < .45) jela(P, x, y, 7 + Math.floor(hsh(y, x) * 6), F); else if (r < .9) jastuk(P, x, y - 3, 3, B); }
  // na rubu: krošnje koje strše iznad obrisa
  for (let x = 2; x < VERNA_W - 1; x += 4) { if (x > 36 && x < 112) continue; const t = rub(x); if (hsh(x, 9) < .5) jela(P, x, t + 5, 8 + Math.floor(hsh(x, 10) * 7), F); else jastuk(P, x, t + 2, 4, B); }
  // svetište na rubu litice
  const b = G - 130;
  for (let x = 34; x < 72; x += 5) { P.R(x, b, 5, 7, '#e2ddd0'); P.R(x + 1, b + 2, 3, 4, '#3e3428'); P.X(x + 2, b + 1, '#3e3428'); } P.R(33, b, 40, 1, '#f2eee4'); P.R(33, b + 7, 40, 1, '#b8b3a4');   // Hodnik stigmi
  kamenZid(P, 40, b - 16, 56, 16, '#e2ddd0', 3); crijep(P, 38, b - 20, 60, 2, '#a8583a'); for (let x = 43; x < 94; x += 6) prozor(P, x, b - 12, null, null);
  kamenZid(P, 60, b - 30, 18, 14, '#e8e3d6', 5); P.T([[59, b - 30], [69, b - 37], [79, b - 30]], '#e8e3d6'); P.L(59, b - 30, 69, b - 37, '#f6f2e8'); P.L(69, b - 37, 79, b - 30, '#f6f2e8'); vrataF(P, 67, b - 17, 4, 6); P.E(69, b - 25, 2, 2, '#4a3a48');
  kamenZid(P, 80, b - 46, 9, 30, '#e2ddd0', 7); P.R(80, b - 46, 1, 30, '#b8b3a4'); P.R(82, b - 42, 2, 5, '#3e2e22'); P.R(86, b - 42, 1, 5, '#3e2e22'); P.R(79, b - 47, 11, 1, '#f2eee4'); P.T([[79, b - 47], [84.5, b - 54], [90, b - 47]], '#a8583a'); P.R(84, b - 59, 1, 5, '#6a4a2a'); P.R(82, b - 57, 5, 1, '#6a4a2a');
  kamenZid(P, 96, b - 12, 14, 12, '#e8e3d6', 9); crijep(P, 94, b - 16, 18, 2, '#a8583a'); P.R(101, b - 21, 4, 5, '#e8e3d6'); P.R(102, b - 20, 2, 3, '#3e2e22'); P.X(103, b - 23, '#6a4a2a'); vrataF(P, 102, b - 1, 3, 5);
  // veliki drveni križ na stijeni
  P.E(132, G - 148, 6, 3, KL, true); P.R(126, G - 148, 12, 2, K0); P.R(131, G - 170, 3, 22, '#5a3a22'); P.R(133, G - 170, 1, 22, '#7a5236'); P.R(126, G - 164, 13, 3, '#5a3a22'); P.R(126, G - 164, 13, 1, '#7a5236');
}
// znamenitosti koje nisu postaje: fk je brzina klizanja (1 = uz cestu, manje = u daljini), dx pomak u pikselima scene
const ZNAM = [{ km: 80, fk: 1, dx: 0, w: VERNA_W, s: () => spr('verna', () => mk(VERNA_W, VERNA_H, vernaScena, { sel: true })), iskre: [103, 171 - 158], lbl: 'La Verna, stigme sv. Franje', lx: 100 }];

/* ===== LORETO U FINIM PIKSELIMA =====
   Apostolska palača s Bramanteovim lođama u dva reda, kipovima na balustradi i vratima; Velika fontana sa zmajevima i
   orlovima; Vanvitellijev zvonik u katovima sa satom, zvonima i osmerokutnim vrhom; pročelje Bazilike Svete kuće od bijelog
   kamena (pilastri, troja brončana vrata s poljima, niša s Gospom Loretskom, sat, volute, stube); kip pape Siksta V.;
   Sangallova osmerokutna kupola s rebrima i lanternom; utvrđena apsida od opeke s okruglim kapelama, stražarskim hodnikom,
   konzolama i kruništem; okrugla kula; renesansni bedem s bijelim rubom i stražarskom kućicom. */
const LOR_W = 300, LOR_H = 186;
function loretoScena(P) {
  const G = LOR_H - 1, C = { st: '#f0e8d8', stL: '#fbf6ec', stD: '#d2c6ae', stDD: '#ad9f84', br: '#c98a6a', brL: '#dba184', brD: '#a76a50', brDD: '#86523c', dome: '#8ea4b6', domeL: '#bacadb', domeD: '#6d8299', rib: '#e3ebf2', win: '#3e3428', bronze: '#5a4a32', bronzeL: '#8a7448', gold: '#e2b84a', water: '#9fd0ea', waterL: '#d4eefa' };
  const kip = (x, y, c = C.stL) => { P.R(x, y - 5, 2, 5, c); P.X(x, y - 6, c); P.X(x + 1, y - 2, shade(c, -.15)); };
  // 1) Apostolska palača: dva reda lukova s pilastrima, balustrada s kipovima, krov, glavna vrata
  kamenZid(P, 0, G - 50, 92, 50, C.st, 1); crijep(P, -1, G - 56, 94, 2, '#b8613a');
  for (let x = 2; x < 90; x += 10) {
    P.R(x + 1, G - 20, 7, 20, C.win); P.E(x + 4, G - 20, 3, 3, C.win, true); P.R(x + 5, G - 19, 3, 19, '#2e261e'); P.R(x + 8, G - 23, 2, 23, C.stL); P.R(x + 8, G - 23, 1, 23, C.stD);
    P.R(x + 1, G - 44, 7, 15, C.win); P.E(x + 4, G - 44, 3, 3, C.win, true); P.R(x + 5, G - 43, 3, 14, '#2e261e'); P.R(x + 8, G - 47, 2, 18, C.stL); P.R(x + 8, G - 47, 1, 18, C.stD);
    for (let k = x + 1; k < x + 9; k += 2) P.R(k, G - 31, 1, 2, C.stL); P.R(x, G - 32, 10, 1, C.stL);
    P.lit(x + 3, G - 39, 2, 3, C.win); }
  P.R(0, G - 26, 92, 2, C.stL); P.R(0, G - 24, 92, 1, C.stDD); P.R(0, G - 50, 92, 2, C.stL);
  for (let x = 0; x < 92; x += 2) P.X(x, G - 52, C.stL); for (let x = 4; x < 90; x += 10) kip(x, G - 53);
  P.R(42, G - 22, 8, 22, C.bronze); P.E(46, G - 22, 4, 3, C.bronze, true); P.R(41, G - 25, 10, 1, C.stL);
  // 2) Velika fontana: tri zdjele, brončani zmajevi i orlovi, mlazovi vode
  { const fx = 22; P.R(fx - 14, G - 5, 28, 5, C.stD); P.R(fx - 14, G - 5, 28, 1, C.stL); P.R(fx - 12, G - 6, 24, 1, C.water); P.R(fx - 11, G - 6, 3, 1, C.waterL);
    P.R(fx - 3, G - 13, 6, 8, C.stD); P.R(fx - 7, G - 14, 14, 2, C.stL); P.R(fx - 6, G - 15, 12, 1, C.water); P.R(fx - 2, G - 20, 4, 6, C.stD); P.R(fx - 4, G - 21, 8, 1, C.stL);
    P.R(fx - 1, G - 27, 2, 6, C.bronze); P.E(fx, G - 28, 2, 1, C.bronze); for (const [dx, dy] of [[-9, -8], [8, -8]]) { P.R(fx + dx, G + dy, 3, 2, C.bronze); P.X(fx + dx + (dx < 0 ? -1 : 3), G + dy - 1, C.bronzeL); }
    for (const [dx, dy] of [[-5, -18], [5, -18], [-10, -11], [10, -11], [0, -31], [-2, -30], [2, -30]]) P.X(fx + dx, G + dy, C.waterL); P.X(fx - 7, G - 10, C.water); P.X(fx + 7, G - 10, C.water); }
  // 3) Vanvitellijev zvonik
  { const x = 94, t = G - 160; kamenZid(P, x, t + 66, 18, 94, C.st, 3); P.R(x, t + 66, 2, 94, C.stD); P.R(x + 16, t + 66, 2, 94, C.stL);
    for (const y of [t + 66, t + 98, t + 130]) { P.R(x - 1, y, 20, 2, C.stL); P.R(x - 1, y + 2, 20, 1, C.stDD); }
    P.R(x + 6, t + 104, 6, 10, C.win); P.E(x + 9, t + 104, 3, 2, C.win, true); P.R(x + 7, t + 74, 4, 6, C.win);
    kamenZid(P, x + 1, t + 34, 16, 32, C.st, 5); P.R(x + 1, t + 34, 1, 32, C.stL); P.R(x + 16, t + 34, 1, 32, C.stL); P.R(x, t + 33, 18, 2, C.stL);
    for (const ox of [3, 10]) { P.R(x + ox, t + 40, 4, 16, C.win); P.E(x + ox + 2, t + 40, 2, 2, C.win, true); P.E(x + ox + 2, t + 46, 1, 2, C.gold); P.R(x + ox + 1, t + 54, 3, 1, C.stL); }   // zvona
    P.E(x + 9, t + 60, 3, 3, C.stL); P.O(x + 9, t + 60, 3, 3, C.stDD); P.R(x + 9, t + 58, 1, 3, C.win); P.R(x + 9, t + 60, 2, 1, C.win);   // sat
    kamenZid(P, x + 3, t + 16, 12, 18, C.st, 7); P.R(x + 5, t + 20, 2, 9, C.win); P.R(x + 10, t + 20, 2, 9, C.win); P.R(x + 2, t + 15, 14, 1, C.stL); P.R(x + 2, t + 33, 14, 1, C.stDD);
    P.E(x + 9, t + 15, 6, 8, C.dome, true); P.E(x + 10, t + 12, 2, 3, C.domeL, true); P.R(x + 8, t + 3, 3, 4, C.st); P.E(x + 9, t + 2, 2, 2, C.dome, true); P.R(x + 9, t - 6, 1, 7, C.gold); P.R(x + 7, t - 4, 5, 1, C.gold); }
  // 4) kupola: osmerokutni tambur s prozorima i pilastrima, kupola s rebrima, lanterna, kugla i križ
  { const cx = 196, dT = G - 106, dB = G - 70;
    kamenZid(P, cx - 24, dT, 48, dB - dT, C.br, 9); P.R(cx - 24, dT, 3, dB - dT, C.brD); P.R(cx + 21, dT, 3, dB - dT, C.brL);
    for (let x = cx - 20; x <= cx + 16; x += 9) { P.R(x, dT + 7, 4, 14, C.win); P.E(x + 2, dT + 7, 2, 2, C.win, true); P.R(x - 1, dT + 21, 6, 1, C.stL); P.R(x - 1, dT + 5, 6, 1, C.stL); P.R(x + 6, dT + 3, 1, dB - dT - 5, C.stL); }
    P.R(cx - 26, dT, 52, 2, C.stL); P.R(cx - 26, dT + 2, 52, 1, C.brDD); P.R(cx - 24, dB - 2, 48, 2, C.stL);
    for (let dy = -42; dy <= 0; dy++) { const hw = Math.round(26 * Math.sqrt(Math.max(0, 1 - (dy * dy) / (42.5 * 42.5)))), y = dT + dy; P.R(cx - hw, y, hw * 2 + 1, 1, C.dome); P.R(cx - hw, y, Math.max(1, Math.round(hw * .45)), 1, C.domeD); P.R(cx + Math.round(hw * .25), y, Math.max(1, Math.round(hw * .5)), 1, C.domeL); }
    for (const k of [-2, -1, 0, 1, 2]) for (let dy = -39; dy <= 0; dy++) { const f = Math.sqrt(Math.max(0, 1 - (dy * dy) / (42.5 * 42.5))); P.X(Math.round(cx + k * 10 * f), dT + dy, k < 0 ? C.domeD : C.rib); }
    for (const k of [-1, 1]) { P.E(cx + k * 12, dT - 14, 2, 2, C.stL); P.X(cx + k * 12, dT - 14, C.win); }   // okulusi
    P.R(cx - 6, dT - 54, 12, 12, C.st); for (let x = cx - 5; x <= cx + 4; x += 3) P.R(x, dT - 52, 1, 9, C.stL); P.R(cx - 7, dT - 43, 14, 1, C.stDD); P.R(cx - 7, dT - 54, 14, 1, C.stL);
    P.E(cx, dT - 54, 6, 4, C.dome, true); P.E(cx, dT - 59, 1, 1, C.gold); P.R(cx, dT - 66, 1, 6, C.gold); P.R(cx - 2, dT - 64, 5, 1, C.gold); }
  // 5) utvrđena apsida od opeke: okrugle kapele s puškarnicama, stražarski hodnik na konzolama, krunište
  { const x0 = 176, x1 = 266, t = G - 66;
    kamenZid(P, x0, t, x1 - x0, 66, C.br, 11); P.R(x0, t, 2, 66, C.brD);
    for (const cx of [190, 216, 242]) { P.E(cx, t + 26, 11, 10, C.br, true); P.R(cx - 11, t + 26, 23, 40, C.br); P.R(cx - 11, t + 26, 3, 40, C.brD); P.R(cx + 9, t + 26, 3, 40, C.brL);
      for (let y = t + 30; y < G; y += 3) P.R(cx - 11, y, 23, 1, shade(C.br, -.05)); P.R(cx - 1, t + 34, 2, 10, C.win); P.X(cx, t + 33, C.win); P.R(cx - 6, t + 50, 1, 4, C.win); P.R(cx + 6, t + 50, 1, 4, C.win);
      P.R(cx - 11, t + 26, 23, 1, C.stL); }
    for (let x = x0; x < x1; x++) { P.X(x, t - 1, C.stL); if (x % 4 === 0) P.R(x, t, 1, 4, C.brDD); if (x % 6 < 3) P.R(x, t - 7, 1, 5, C.br); else P.R(x, t - 3, 1, 2, C.br); }
    P.R(x0, t - 3, x1 - x0, 1, C.br); P.R(x0, G - 16, x1 - x0, 2, C.stL); P.R(x0, G - 14, x1 - x0, 1, C.brDD);
    for (let x = x0 + 4; x < x1; x += 8) P.lit(x, t - 6, 1, 2, C.win); }
  // 6) okrugla kula i renesansni bedem s bijelim rubom i stražarskom kućicom
  { const tx = 266; kamenZid(P, tx, G - 74, 16, 74, C.br, 13); P.R(tx, G - 74, 3, 74, C.brD); P.R(tx + 13, G - 74, 3, 74, C.brL);
    for (let x = tx - 1; x < tx + 17; x++) { if (x % 3 === 0) P.R(x, G - 74, 1, 3, C.brDD); if (x % 4 < 2) P.R(x, G - 80, 1, 5, C.br); } P.R(tx - 1, G - 76, 18, 1, C.stL);
    for (const y of [G - 60, G - 40]) P.R(tx + 7, y, 1, 4, C.win);
    P.T([[282, G + 1], [282, G - 34], [300, G - 28], [300, G + 1]], C.br); for (let y = G - 30; y < G; y += 3) P.R(283, y, 16, 1, shade(C.br, -.06)); P.R(282, G - 36, 18, 2, C.stL); P.T([[282, G - 36], [300, G - 30], [300, G - 28], [282, G - 34]], C.stL);
    P.R(292, G - 44, 6, 9, C.st); P.T([[291, G - 44], [295, G - 49], [299, G - 44]], C.stD); P.R(294, G - 41, 2, 3, C.win); }
  // 7) pročelje Bazilike Svete kuće
  { const x0 = 112, x1 = 178, w = x1 - x0, t = G - 70, rc = (x0 + x1) / 2;
    kamenZid(P, x0, t + 32, w, 38, C.st, 15); kamenZid(P, x0 + 9, t, w - 18, 32, C.st, 17);
    P.T([[x0, t + 32], [x0 + 9, t + 18], [x0 + 9, t + 32]], C.st); P.T([[x1, t + 32], [x1 - 9, t + 18], [x1 - 9, t + 32]], C.st); P.E(x0 + 3, t + 29, 2, 2, C.stD); P.E(x1 - 3, t + 29, 2, 2, C.stD);
    for (const o of [0, 11, 23, 41, 53, 64]) { P.R(x0 + o, t + 34, 2, 36, C.stL); P.R(x0 + o, t + 34, 1, 36, C.stD); P.R(x0 + o - 1, t + 34, 4, 1, C.stL); }
    for (const o of [9, 21, 43, 55]) { P.R(x0 + o, t + 2, 2, 30, C.stL); P.R(x0 + o - 1, t + 2, 4, 1, C.stL); }
    P.R(x0 - 1, t + 32, w + 2, 2, C.stL); P.R(x0 - 1, t + 34, w + 2, 1, C.stDD); P.R(x0 + 8, t, w - 16, 2, C.stL);
    for (let x = x0 + 9; x < x1 - 9; x += 2) P.X(x, t - 2, C.stL); P.R(x0 + 9, t - 1, w - 18, 1, C.stD); for (const x of [x0 + 10, rc - 1, x1 - 12]) kip(x, t - 2);
    for (const [cx, ww, hh] of [[rc, 12, 22], [x0 + 17, 8, 16], [x1 - 17, 8, 16]]) { P.R(cx - ww / 2 - 1, G - 4 - hh - 1, ww + 2, hh + 1, C.stD); P.R(cx - ww / 2, G - 4 - hh, ww, hh, C.bronze); P.R(cx - .5, G - 4 - hh, 1, hh, shade(C.bronze, -.25));
      for (let y = G - 4 - hh + 2; y < G - 6; y += 4) for (const dx of [-ww / 2 + 1, 1]) P.R(cx + dx, y, ww / 2 - 2, 3, C.bronzeL); P.R(cx - ww / 2, G - 4 - hh, ww, 1, C.gold); }
    P.R(rc - 4, t + 37, 8, 9, C.stD); P.E(rc, t + 37, 4, 3, C.stD, true); P.R(rc - 1, t + 38, 3, 7, '#2a2420'); P.X(rc, t + 37, '#2a2420'); P.R(rc - 1, t + 41, 3, 3, '#e8d8b0'); P.O(rc, t + 37, 2, 2, C.gold);   // Gospa Loretska u niši
    P.E(rc, t + 15, 6, 6, C.stL); P.O(rc, t + 15, 6, 6, C.stDD); for (let a = 0; a < 12; a++) P.X(rc + Math.round(5 * Math.cos(a * Math.PI / 6)), t + 15 + Math.round(5 * Math.sin(a * Math.PI / 6)), C.win); P.R(rc, t + 11, 1, 5, C.win); P.R(rc, t + 15, 3, 1, C.win);
    for (const cx of [x0 + 15, x1 - 16]) { P.R(cx, t + 8, 3, 12, C.win); P.T([[cx - 1, t + 8], [cx + 1.5, t + 5], [cx + 4, t + 8]], C.stL); P.R(cx - 1, t + 20, 5, 1, C.stL); }
    P.R(rc - 1, t - 10, 2, 7, C.st); P.X(rc, t - 11, C.gold);
    for (let k = 0; k < 4; k++) P.R(x0 - 4 - k * 2, G - 4 + k, w + 8 + k * 4, 1, k % 2 ? C.stD : C.stL); }
  // 8) kip pape Siksta V. na postolju
  { const x = 108; P.R(x - 5, G - 12, 11, 12, C.stD); P.R(x - 6, G - 13, 13, 2, C.stL); P.R(x - 4, G - 8, 9, 1, C.stL); P.R(x - 3, G - 22, 7, 9, C.bronze); P.R(x - 2, G - 26, 5, 4, C.bronze); P.E(x, G - 27, 2, 1, C.bronzeL);
    P.R(x + 3, G - 20, 3, 1, C.bronze); P.X(x + 5, G - 21, C.bronzeL); P.X(x + 2, G - 25, C.bronzeL); P.R(x - 3, G - 14, 7, 1, C.bronzeL); }
  cempresF(P, 172, G, 32);
}

/* ===== BREZJE U FINIM PIKSELIMA =====
   Bazilika Marije Pomagaj: žuto pročelje s bijelim pilastrima, trijem s tri luka, veliki polukružni prozor, ruža u zabatu,
   kip Marije s krunom na vrhu; zvonik sa satom i bakrenom zelenom lukovicom; lađa s visokim prozorima; franjevački samostan
   s klaustrom; lipe (slovensko stablo), cvjetne gredice i brončani kip sv. Ivana Pavla II. */
const BRE_W = 250, BRE_H = 178;
function brezjeScena(P) {
  const G = BRE_H - 1, C = { y: '#ecd27a', yL: '#f7e6a6', yD: '#cfb05c', yDD: '#a88c44', w: '#f6f2e8', wD: '#d8d2c2', roof: '#8a4a3a', cu: '#6fa08a', cuL: '#9cc8b0', cuD: '#4f7a68', win: '#3e3428', glass: '#4a5a6a', gold: '#e2b84a', bronze: '#5a4a32' };
  const lipa = (x, by, s) => { P.R(x - 1, by - Math.round(12 * s), 3, Math.round(12 * s), '#6a4a30'); P.R(x + 1, by - Math.round(12 * s), 1, Math.round(12 * s), '#8a6a48');
    for (const [dx, dy, r] of [[-9, -20, 7], [9, -20, 7], [0, -27, 8], [-4, -15, 6], [6, -14, 6], [0, -19, 8]]) jastuk(P, x + Math.round(dx * s), by + Math.round(dy * s), Math.round(r * s), ['#4f7a3c', '#6f9a4e', '#9cc46a']); };
  // 1) franjevački samostan s klaustrom
  kamenZid(P, 0, G - 40, 76, 40, C.w, 1); crijep(P, -1, G - 48, 78, 4, C.roof);
  for (let x = 3; x < 74; x += 9) { P.R(x, G - 14, 6, 14, C.win); P.E(x + 3, G - 14, 3, 3, C.win, true); P.R(x + 3, G - 13, 3, 13, '#2e261e'); P.R(x + 7, G - 16, 2, 16, C.wD); }
  for (let x = 5; x < 72; x += 9) { prozor(P, x, G - 34, '#5f7f4e', hsh(x, 1) < .45 ? CVJ[Math.floor(hsh(x, 2) * 4)] : null); prozor(P, x, G - 26, '#5f7f4e', null); } P.R(36, G - 56, 4, 8, C.wD); P.R(35, G - 57, 6, 1, C.roof); P.R(12, G - 54, 1, 6, C.bronze); P.R(10, G - 52, 5, 1, C.bronze); P.R(0, G - 18, 76, 1, C.wD);
  // 2) lađa iza pročelja i zvonika
  kamenZid(P, 120, G - 60, 100, 60, C.y, 3); crijep(P, 118, G - 68, 104, 4, C.roof); for (let x = 166; x < 216; x += 12) { P.R(x, G - 50, 5, 18, C.glass); P.E(x + 2, G - 50, 2, 2, C.glass, true); P.R(x - 1, G - 51, 7, 1, C.w); P.R(x - 1, G - 32, 7, 1, C.w); }
  for (let x = 160; x < 220; x += 12) { P.R(x, G - 60, 2, 60, C.w); }
  kamenZid(P, 216, G - 40, 16, 40, C.y, 4); P.R(230, G - 40, 2, 40, C.yL); P.R(216, G - 40, 1, 40, C.yD); P.E(224, G - 40, 9, 6, C.roof, true); P.R(215, G - 41, 18, 1, C.w); P.R(222, G - 32, 3, 12, C.glass); P.E(223, G - 32, 1, 1, C.glass, true);   // apsida
  // 3) zvonik: žuti s bijelim rubovima, sat, zvonik s dvostrukim lukovima, bakrena lukovica i šiljak s križem
  { const x = 142, t = G - 120; kamenZid(P, x, t, 18, 120, C.y, 5); P.R(x, t, 2, 120, C.w); P.R(x + 16, t, 2, 120, C.w); for (const y of [t + 28, t + 60, t + 90]) { P.R(x - 1, y, 20, 2, C.w); P.R(x - 1, y + 2, 20, 1, C.yD); }
    P.R(x + 5, t + 66, 8, 12, C.glass); P.E(x + 9, t + 66, 4, 3, C.glass, true); P.R(x + 7, t + 96, 4, 8, C.glass);
    P.E(x + 9, t + 40, 5, 5, C.w); P.O(x + 9, t + 40, 5, 5, C.yDD); P.R(x + 9, t + 37, 1, 4, C.win); P.R(x + 9, t + 40, 3, 1, C.win); for (let a = 0; a < 12; a++) P.X(x + 9 + Math.round(4 * Math.cos(a * Math.PI / 6)), t + 40 + Math.round(4 * Math.sin(a * Math.PI / 6)), C.yDD);
    P.R(x + 4, t + 7, 10, 15, C.win); P.E(x + 9, t + 7, 5, 3, C.win, true); P.R(x + 8, t + 6, 2, 16, C.w); P.R(x + 3, t + 22, 12, 1, C.w); P.E(x + 6, t + 13, 1, 2, C.gold); P.E(x + 12, t + 13, 1, 2, C.gold); P.X(x + 6, t + 11, C.yDD); P.X(x + 12, t + 11, C.yDD);
    P.R(x - 2, t - 1, 22, 2, C.w); P.E(x + 9, t - 1, 9, 9, C.cu, true); P.E(x + 11, t - 4, 3, 4, C.cuL, true); P.R(x + 6, t - 14, 6, 4, C.cu); P.R(x + 7, t - 30, 4, 16, C.cu); P.T([[x + 7, t - 30], [x + 9, t - 46], [x + 11, t - 30]], C.cu); P.L(x + 10, t - 30, x + 9, t - 45, C.cuL); P.R(x + 9, t - 54, 1, 8, C.gold); P.R(x + 7, t - 51, 5, 1, C.gold); }
  // 4) pročelje bazilike: pilastri, polukružni prozor, ruža u zabatu, kip Marije s krunom
  { const x0 = 82, x1 = 142, w = x1 - x0, t = G - 70, rc = (x0 + x1) / 2;
    kamenZid(P, x0, t, w, 70, C.y, 7); for (const o of [0, 14, w - 16, w - 2]) { P.R(x0 + o, t, 2, 70, C.w); P.R(x0 + o, t, 1, 70, C.wD); }
    P.T([[x0 - 2, t], [rc, t - 22], [x1 + 2, t]], C.y); P.L(x0 - 2, t, rc, t - 22, C.w); P.L(rc, t - 22, x1 + 2, t, C.w); P.L(x0 - 1, t, rc, t - 21, C.w); P.L(rc, t - 21, x1 + 1, t, C.w); P.R(x0 - 2, t, w + 4, 2, C.w); P.R(x0 - 2, t + 2, w + 4, 1, C.yDD);
    for (let k = 1; k < 12; k++) P.X(x0 - 2 + Math.round(k * (w + 4) / 12), t + 3, C.w);   // lombardski frizovi
    P.E(rc, t - 9, 5, 5, C.glass); P.O(rc, t - 9, 5, 5, C.w); for (let a = 0; a < 8; a++) P.L(rc, t - 9, rc + Math.round(4 * Math.cos(a * Math.PI / 4)), t - 9 + Math.round(4 * Math.sin(a * Math.PI / 4)), C.w);
    P.R(rc - 1, t - 30, 3, 8, C.w); P.X(rc, t - 31, C.w); P.R(rc - 2, t - 27, 5, 4, '#7aa0d8'); P.R(rc - 1, t - 33, 3, 1, C.gold); P.X(rc - 1, t - 34, C.gold); P.X(rc + 1, t - 34, C.gold);   // Marija s krunom
    P.R(rc - 10, t + 12, 20, 22, C.glass); P.E(rc, t + 12, 10, 8, C.glass, true); P.O(rc, t + 12, 10, 8, C.w); P.R(rc - 10, t + 34, 20, 2, C.w); for (const dx of [-4, 0, 4]) P.R(rc + dx, t + 8, 1, 26, C.w); P.R(rc - 9, t + 22, 18, 1, C.w);
    for (const cx of [x0 + 7, x1 - 8]) { P.R(cx - 2, t + 14, 4, 14, C.glass); P.E(cx, t + 14, 2, 2, C.glass, true); P.R(cx - 3, t + 28, 6, 1, C.w); }
    // trijem s tri luka
    kamenZid(P, x0 - 4, G - 30, w + 8, 30, C.w, 9); crijep(P, x0 - 6, G - 34, w + 12, 2, C.roof);
    for (const cx of [x0 + 10, rc, x1 - 10]) { P.R(cx - 7, G - 22, 14, 22, C.win); P.E(cx, G - 22, 7, 5, C.win, true); P.R(cx - 1, G - 20, 7, 20, '#2e261e'); P.R(cx - 8, G - 22, 1, 22, C.wD); }
    P.R(rc - 4, G - 16, 8, 16, '#6a4a30'); P.R(rc - 4, G - 16, 8, 1, C.gold);
    for (let k = 0; k < 3; k++) P.R(x0 - 6 - k * 2, G - 2 + k, w + 12 + k * 4, 1, k % 2 ? C.wD : C.w); }
  // 5) lipe, cvjetne gredice, kip sv. Ivana Pavla II.
  lipa(236, G, 1.15); lipa(166, G - 2, .8);
  { const x = 74; P.R(x - 3, G - 8, 7, 8, C.wD); P.R(x - 4, G - 9, 9, 1, C.w); P.R(x - 2, G - 20, 5, 12, C.bronze); P.R(x - 1, G - 23, 3, 3, C.bronze); P.R(x + 2, G - 26, 1, 14, C.bronze); P.R(x + 1, G - 25, 3, 1, C.bronze); P.X(x, G - 21, shade(C.bronze, .3)); }
  for (let x = 176; x < 228; x += 2) { P.X(x, G - 1, '#5f8a3e'); P.X(x, G - 2, ['#e2402c', '#f4f1ea', '#f2b134', '#e2402c'][Math.floor(hsh(x, 3) * 4)]); }
}

/* ===== RIJEKA U FINIM PIKSELIMA =====
   Brdo Trsat: lijevo strma vapnenačka litica nad Rječinom, desno šumovita padina. Na vrhu Trsatska gradina (bastion s
   okruglom kulom na litici, zidine s kruništem, ulazna kula, mali dorski hram Nugentovih) i svetište Gospe Trsatske
   (samostan, pročelje, zvonik). Stube Petra Kružića u cik-cak po padini, s kapelicama i čempresima, barokna vrata na dnu.
   Dolje grad: Gradski toranj sa satom i baroknim vrhom, palače u pastelnim bojama, lučka dizalica nad krovovima. */
const RIJ_W = 290, RIJ_H = 200;
function rijekaScena(P) {
  const G = RIJ_H - 1, TP = G - 112, R0 = 26, R1 = 160, R2 = 210,
    C = { st: '#e9e2d0', stL: '#f6f1e6', stD: '#cfc6b0', stDD: '#a9a08a', ch: '#f3e9cf', chD: '#d6c9a8', roof: '#c45a3a', win: '#3e3428', glass: '#4a5a6a', gold: '#e2b84a',
      hill: '#86a062', hillL: '#a9bc80', hillD: '#6c8a50', rock: '#b4ad98', rockL: '#d4cebc', rockD: '#8c8572' };
  const crest = x => x < R0 ? Math.min(G, Math.round(G - Math.pow(x / R0, .7) * 112 + hsh(x, 7) * 3)) : x <= R1 ? TP : Math.min(G, Math.round(TP + (x - R1) * 112 / (R2 - R1) + (hsh(x, 9) < .3 ? 1 : 0)));
  const rockAt = (x, y) => y < G - 8 && (x < R0 + 3 + (y - TP) * .09 + hsh(y >> 2, 5) * 4 || (x < 44 && y < TP + 14 + hsh(x, 3) * 6));
  // 1) brdo: litica sa slojevima vapnenca lijevo, travnata padina desno
  for (let x = 0; x < R2; x++) { const t = crest(x); for (let y = t; y <= G; y++) {
    let c; if (rockAt(x, y)) { const s = (y + (x >> 2)) % 6; c = y === t ? C.rockL : s === 0 ? C.rockD : hsh(x, y) < .14 ? C.rockL : C.rock; if (hsh(x * 5, y) < .03) c = '#7a9a52'; }
    else c = y === t ? C.hillL : (hsh(x * 3, y) < .22 || (y > G - 26 && hsh(x, y * 2) < .3)) ? C.hillD : C.hill;
    P.X(x, y, c); } }
  for (const [x, y, rx, ry] of [[72, G - 44, 6, 3], [124, G - 70, 5, 3], [96, G - 22, 4, 2], [186, G - 30, 3, 2]]) { P.E(x, y, rx, ry, C.rock); P.R(x - rx + 2, y - ry + 1, rx, 1, C.rockL); P.R(x - 1, y + ry - 1, rx, 1, C.rockD); }
  // 2) šuma: krošnje od gornjih prema donjima da se prednje preklapaju, uz rub platoa gušći red
  const TR = [['#3f6a34', '#5f8a42', '#86b05a'], ['#355e30', '#4f7a3c', '#78a052'], ['#4a6e3a', '#6a8e4a', '#9ab866']];
  for (let y = TP + 4; y < G - 1; y += 5) for (let x = 2; x < R2; x += 5) {
    const cx = x + Math.floor(hsh(x, y) * 5) - 2, cy = y + Math.floor(hsh(y, x) * 4) - 2; if (cy < crest(cx) + 2) continue;
    if (rockAt(cx, cy)) { if (hsh(cx, cy) < .12) jastuk(P, cx, cy, 1, TR[0]); continue; }
    if (hsh(cx, cy * 3) > (cy < TP + 12 ? .85 : .58)) continue; jastuk(P, cx, cy, 2 + Math.floor(hsh(cx * 7, cy) * 3), TR[Math.floor(hsh(cy, cx * 5) * 3)]); }
  // kuće u podnožju (Sušak) s vrtovima
  kucaF(P, 38, G, 14, 13, '#efe3c8', { rows: 2, roof: C.roof }); kucaF(P, 56, G, 12, 11, '#e8d4b0', { rows: 2, roof: '#b84e34', dim: false }); kucaF(P, 112, G, 15, 12, '#f0e8d8', { rows: 2, loggia: true });
  cempresF(P, 72, G, 15); cempresF(P, 76, G, 11); cempresF(P, 106, G, 13); jastuk(P, 52, G - 3, 3, TR[1]); jastuk(P, 132, G - 4, 4, TR[0]); jastuk(P, 138, G - 2, 3, TR[2]);
  // 3) Trsatska gradina
  { const b = TP;
    const fb = crest(18) + 2; kamenZid(P, 18, b - 42, 16, fb - b + 42, C.st, 3); P.R(18, b - 42, 2, fb - b + 42, C.stD); P.R(32, b - 42, 2, fb - b + 42, C.stL);
    for (let x = 17; x < 35; x += 3) P.R(x, b - 45, 2, 3, C.st); P.R(17, b - 42, 18, 1, C.stDD); for (const y of [b - 32, b - 20, b - 2, b + 12]) P.R(25, y, 1, 4, C.win);
    for (let x = 18; x < 34; x++) P.X(x, fb, C.stDD); for (let k = 0; k < 6; k++) P.R(16 + k, fb - 4 + k, 1, 6 - k, C.rockD);   // podnožje bastiona u stijeni
    P.R(25, b - 60, 1, 15, '#6a4a2a'); for (let k = 0; k < 3; k++) P.R(26, b - 60 + k * 2, 9, 2, ['#d23a30', '#f4f1ea', '#2f5fa8'][k]); P.R(29, b - 59, 3, 3, '#d23a30'); P.X(30, b - 58, '#f4f1ea');
    kamenZid(P, 34, b - 22, 52, 24, C.st, 1); for (let x = 34; x < 86; x += 4) P.R(x, b - 25, 2, 3, C.st); P.R(34, b - 22, 52, 1, C.stDD); for (const x of [40, 46, 76]) P.R(x, b - 14, 1, 4, C.win);
    const hx = 50; P.R(hx - 1, b - 36, 22, 2, C.stL); P.T([[hx - 1, b - 36], [hx + 10, b - 42], [hx + 21, b - 36]], C.stL); P.T([[hx + 3, b - 37], [hx + 10, b - 40], [hx + 17, b - 37]], C.stD); P.R(hx, b - 34, 20, 12, C.win);
    for (let k = 0; k < 5; k++) { P.R(hx + k * 4 + 1, b - 34, 2, 12, C.stL); P.X(hx + k * 4 + 2, b - 34, '#ffffff'); } P.R(hx - 2, b - 22, 24, 2, C.stD); P.X(hx + 10, b - 39, '#7a9ad0');
    kamenZid(P, 84, b - 32, 14, 34, C.st, 5); for (let x = 84; x < 98; x += 3) P.R(x, b - 35, 2, 3, C.st); P.R(86, b - 12, 8, 12, C.win); P.E(90, b - 12, 4, 3, C.win, true); P.R(89, b - 26, 2, 5, C.win); P.R(84, b - 32, 1, 34, C.stD); }
  // 4) svetište Gospe Trsatske
  { const b = TP;
    kamenZid(P, 98, b - 22, 24, 24, C.st, 5); crijep(P, 97, b - 26, 26, 2, C.roof); for (let x = 101; x < 120; x += 6) prozor(P, x, b - 17, null, null);
    const x0 = 122, x1 = 148, rc = (x0 + x1) / 2; kamenZid(P, x0, b - 36, x1 - x0, 38, C.ch, 7); P.T([[x0 - 1, b - 36], [rc, b - 46], [x1 + 1, b - 36]], C.ch); P.L(x0 - 1, b - 36, rc, b - 46, C.stL); P.L(rc, b - 46, x1 + 1, b - 36, C.stL);
    for (const o of [0, x1 - x0 - 2]) P.R(x0 + o, b - 36, 2, 38, C.stL); P.R(x0 - 1, b - 22, x1 - x0 + 2, 1, C.stL); P.R(x0 - 1, b - 21, x1 - x0 + 2, 1, C.chD);
    P.E(rc, b - 29, 3, 3, C.glass); P.O(rc, b - 29, 3, 3, C.stL); P.R(rc - 4, b - 15, 8, 15, '#6a4a30'); P.E(rc, b - 15, 4, 3, '#6a4a30', true); P.R(rc - 5, b - 19, 10, 1, C.stL); P.R(rc, b - 52, 1, 6, C.gold); P.R(rc - 2, b - 50, 5, 1, C.gold);
    for (const cx of [x0 + 5, x1 - 5]) { P.R(cx - 1, b - 32, 2, 6, C.glass); P.X(cx, b - 33, C.glass); }
    const tx = 150; kamenZid(P, tx, b - 62, 12, 66, C.ch, 9); P.R(tx, b - 62, 1, 66, C.chD); for (const y of [b - 42, b - 22]) P.R(tx - 1, y, 14, 1, C.stL);
    P.R(tx + 2, b - 57, 8, 9, C.win); P.E(tx + 6, b - 57, 4, 2, C.win, true); P.R(tx + 5, b - 56, 2, 8, C.ch); P.E(tx + 3, b - 52, 1, 2, C.gold); P.E(tx + 8, b - 52, 1, 2, C.gold);
    P.E(tx + 6, b - 33, 3, 3, C.stL); P.R(tx + 6, b - 35, 1, 3, C.win); P.R(tx + 6, b - 33, 2, 1, C.win);
    P.R(tx - 1, b - 63, 14, 1, C.stL); P.E(tx + 6, b - 63, 6, 6, '#6a8a7a', true); P.E(tx + 7, b - 65, 2, 3, '#9ab8a8', true); P.R(tx + 5, b - 72, 3, 3, '#6a8a7a'); P.R(tx + 6, b - 78, 1, 6, C.gold); P.R(tx + 4, b - 76, 5, 1, C.gold); }
  // 5) Stube Petra Kružića: čempresi uz odmorišta, krakovi stuba s ogradom, kapelice, barokna vrata na dnu
  const PT_ = [[200, G - 2], [171, G - 24], [183, G - 46], [152, G - 68], [164, G - 90], [155, TP + 3]];
  for (const [x, y, h] of [[178, G - 22, 13], [146, G - 66, 12], [190, G - 44, 11], [168, G - 88, 10]]) cempresF(P, x, y, h);
  for (let i = 0; i + 1 < PT_.length; i++) { const [ax, ay] = PT_[i], [bx, by] = PT_[i + 1], n = Math.round((ay - by) / 2);
    for (let k = 0; k <= n; k++) { const x = Math.round(ax + (bx - ax) * k / n), y = ay - 2 * k; P.R(x - 2, y, 5, 1, C.stL); P.R(x - 2, y + 1, 5, 1, C.stD); P.X(x - 3, y, C.stDD); P.X(x + 3, y, C.stDD); P.X(x - 3, y - 1, C.stD); P.X(x + 3, y - 1, C.stD); }
    if (i + 1 < PT_.length - 1) { P.R(bx - 4, by - 1, 9, 3, C.st); P.R(bx - 4, by - 1, 9, 1, C.stL); P.R(bx - 5, by - 2, 1, 4, C.stDD); P.R(bx + 5, by - 2, 1, 4, C.stDD); } }
  for (const [x, y] of [[171, G - 26], [152, G - 70]]) { P.R(x - 3, y - 9, 7, 8, C.st); P.T([[x - 4, y - 9], [x, y - 13], [x + 4, y - 9]], C.roof); P.R(x - 1, y - 7, 3, 4, C.win); P.X(x, y - 6, '#7aa0d8'); P.X(x, y - 5, '#3d6fb3'); P.R(x - 3, y - 9, 1, 8, C.stD); }
  { const gx = 191; kamenZid(P, gx, G - 20, 18, 20, C.st, 11); P.R(gx + 4, G - 14, 10, 14, C.win); P.E(gx + 9, G - 14, 5, 4, C.win, true); P.R(gx + 5, G - 3, 8, 3, C.stD);
    P.R(gx - 1, G - 21, 20, 2, C.stL); P.T([[gx - 1, G - 21], [gx + 9, G - 28], [gx + 19, G - 21]], C.st); P.L(gx - 1, G - 21, gx + 9, G - 28, C.stL); P.L(gx + 9, G - 28, gx + 19, G - 21, C.stL);
    P.R(gx + 8, G - 26, 3, 4, C.stDD); P.X(gx + 9, G - 25, '#3d6fb3'); P.R(gx, G - 20, 2, 20, C.stL); P.R(gx + 16, G - 20, 2, 20, C.stL); P.E(gx + 1, G - 22, 1, 1, C.stL); P.E(gx + 17, G - 22, 1, 1, C.stL); }
  // 6) grad: Gradski toranj, palače, lučka dizalica
  { const x = R2, t = G - 92; kamenZid(P, x, t, 16, 92, '#e8dcc0', 13); P.R(x, t, 2, 92, '#cbbd9c'); P.R(x + 14, t, 2, 92, '#f4ead4');
    P.R(x + 4, G - 18, 8, 18, C.win); P.E(x + 8, G - 18, 4, 3, C.win, true); for (const y of [t + 30, t + 60]) { P.R(x - 1, y, 18, 2, '#f4ead4'); P.R(x - 1, y + 2, 18, 1, '#a9a08a'); }
    P.R(x + 3, t + 40, 10, 8, '#d0c2a2'); P.E(x + 8, t + 44, 2, 2, '#4a3a2a'); P.R(x + 3, t + 66, 10, 6, '#d0c2a2'); P.X(x + 5, t + 68, '#b0a080'); P.X(x + 10, t + 68, '#b0a080');
    P.E(x + 8, t + 16, 5, 5, '#f8f2e6'); P.O(x + 8, t + 16, 5, 5, '#a9a08a'); P.R(x + 8, t + 13, 1, 4, C.win); P.R(x + 8, t + 16, 3, 1, C.win);
    P.R(x - 2, t - 1, 20, 2, '#f4ead4'); P.E(x + 8, t - 1, 8, 9, '#6a8a7a', true); P.E(x + 10, t - 4, 3, 4, '#9ab8a8', true); P.R(x + 5, t - 13, 6, 4, '#e8dcc0'); P.E(x + 8, t - 13, 3, 4, '#6a8a7a', true); P.R(x + 8, t - 22, 1, 6, C.gold); P.X(x + 8, t - 23, C.gold); }
  { const cx = 281, Y = G - 60, K1 = '#2f5f98', K2 = '#d23a30';
    P.L(cx + 22 - 30, Y - 8, cx - 34, Y - 38, '#5a6a7a'); P.L(cx + 2 - 4, Y - 10, cx - 34, Y - 38, '#5a6a7a');
    for (let k = 0; k < 8; k++) { const ax = cx - 4 - k * 4, ay = Y - 10 - Math.round(k * 3.5); P.L(ax, ay, ax - 4, ay - 2, K2); P.L(ax, ay - 3, ax - 4, ay - 2, K2); }
    P.L(cx - 4, Y - 10, cx - 36, Y - 38, K2); P.L(cx - 4, Y - 13, cx - 36, Y - 40, K2); P.R(cx - 37, Y - 40, 3, 2, K2); P.R(cx - 36, Y - 38, 1, 26, '#3e3428'); P.R(cx - 37, Y - 12, 3, 2, '#3e3428'); P.X(cx - 37, Y - 10, '#3e3428');
    P.L(cx + 4, Y - 12, cx + 9, Y - 16, K2, 2); P.R(cx + 7, Y - 16, 4, 6, '#6a6a6a');
    P.L(cx - 8, G, cx - 4, Y, K1, 2); P.L(cx + 8, G, cx + 4, Y, K1, 2); for (let y = Y + 8; y < G; y += 10) { P.L(cx - 7 + Math.round((G - y) * .066), y, cx + 6 - Math.round((G - y + 10) * .066), y + 9, K1); }
    P.R(cx - 9, Y - 2, 18, 3, K1); P.R(cx - 9, Y - 2, 18, 1, '#5a8ac8'); P.R(cx - 6, Y - 12, 12, 10, K2); P.R(cx - 6, Y - 12, 12, 1, '#f07060'); P.R(cx - 4, Y - 9, 4, 3, '#a8d0e8'); P.R(cx + 1, Y - 9, 3, 3, '#a8d0e8'); }
  const palaca = (x, w, h, wall) => { const t = G - h; kamenZid(P, x, t, w, h, wall, x); P.R(x - 1, t - 3, w + 2, 3, shade(wall, .12)); P.R(x - 1, t, w + 2, 1, shade(wall, -.25));
    for (let y = t + 5; y < G - 10; y += 10) { P.R(x, y + 7, w, 1, shade(wall, .1)); for (let k = x + 3; k + 3 < x + w; k += 6) { P.lit(k, y, 3, 5, C.win); P.T([[k - 1, y], [k + 1.5, y - 2], [k + 4, y]], shade(wall, .14)); } }
    P.R(x + 2, t + 25, w - 4, 1, '#3e3428'); for (let k = x + 2; k < x + w - 2; k += 2) P.X(k, t + 24, '#3e3428');
    for (let k = x + 2; k < x + w - 3; k += 6) { P.R(k, G - 9, 4, 9, '#5a4a3a'); P.E(k + 2, G - 9, 2, 1, '#5a4a3a', true); } P.R(x, G - 11, w, 1, shade(wall, -.15)); };
  palaca(228, 22, 64, '#ecd9a8'); palaca(250, 20, 56, '#e8c4b8');
}

/* ===== ZADAR U FINIM PIKSELIMA =====
   Rimski forum (Stup srama s lancima, slomljeni stup, oboreni bubanj stupa), crkva sv. Donata (okrugla rotonda od
   neobrađenog kamena s rimskim ulomcima u temelju, gornji bubanj, niski krovovi od kupe, apsida, kameni portal),
   katedrala sv. Stošije (romaničko pročelje sa slijepim arkadama, velikom i malom ružom i tri portala), zvonik s
   biforama, triforama i osmerokutnim vrhom; riva s Pozdravom Suncu, Morskim orguljama (stube u more) i jedrilicom. */
const ZAD_W = 300, ZAD_H = 176;
function stupF(P, x, by, h, c = '#e8e0cc', kap = true) {
  const d = shade(c, -.18), l = shade(c, .25);
  P.R(x - 1, by - 2, 7, 2, d); P.R(x - 1, by - 2, 7, 1, c);
  P.R(x, by - h + 3, 5, h - 5, c); P.R(x, by - h + 3, 1, h - 5, d); P.R(x + 3, by - h + 3, 1, h - 5, l); P.R(x + 2, by - h + 4, 1, h - 7, shade(c, -.06));
  if (kap) { P.R(x - 1, by - h + 1, 7, 2, c); P.X(x - 1, by - h + 2, d); P.X(x + 5, by - h + 2, d); P.X(x + 1, by - h + 2, d); P.X(x + 3, by - h + 2, d); P.R(x - 2, by - h, 9, 1, l); }
}
function zadarScena(P) {
  const G = ZAD_H - 1, RQ = G - 12, C = { st: '#e6dcc4', stL: '#f6efdf', stD: '#cbbd9f', stDD: '#a6987a', don: '#d6c6a2', donL: '#e9dcbc', donD: '#b2a07c', roof: '#c45a3a', win: '#3e3428', glass: '#4a5a6a', gold: '#e2b84a',
    pav: '#ddd2b8', sea: '#3d7fb0', seaL: '#7fb6d8', seaD: '#2d6290' };
  // 0) pločnik foruma
  P.R(0, G - 2, 214, 3, C.pav); P.R(0, G - 2, 214, 1, shade(C.pav, .2)); for (let x = 3; x < 214; x += 7) P.X(x, G - 1, C.stD);
  // 1) rimski forum
  for (const [x, w] of [[0, 18], [28, 14]]) { P.R(x, G - 5, w, 3, C.stD); for (let k = x; k < x + w; k += 4) P.X(k, G - 5, C.stDD); }
  stupF(P, 8, G - 2, 50, '#ece4d0'); P.E(13, G - 31, 1, 1, '#5a5a5a'); for (let k = 0; k < 6; k++) P.X(14 + (k % 2), G - 29 + k * 2, '#5a5a5a');
  stupF(P, 22, G - 2, 24, C.st, false); P.R(22, G - 27, 2, 3, C.st); P.X(24, G - 25, C.st); P.X(22, G - 27, C.stD);
  stupF(P, 33, G - 2, 40, C.st);
  P.R(0, G - 8, 9, 5, C.stL); P.E(9, G - 6, 1, 2, C.st); P.R(0, G - 8, 9, 1, '#fbf6ea'); P.R(0, G - 4, 9, 1, C.stD);
  // 2) sv. Donat: kameni valjci sa sjenom slijeva i svjetlom zdesna, redovi kamena i svjetliji rimski ulomci
  const cyl = (x0, w, y0, y1, seed, ry = 0) => { for (let x = x0; x < x0 + w; x++) { const u = (x - x0 + .5) / w * 2 - 1, sq = Math.sqrt(Math.max(0, 1 - u * u)), lum = sq * .7 + u * .3, yb = y1 - ry + Math.round(ry * sq);
    for (let y = y0; y < yb; y++) { const hh = y1 - y + Math.round(2 * sq), row = Math.floor(hh / 4), joint = hh % 4 === 0 || (x + row * 5 + seed) % 9 === 0;
      let c = lum > .66 ? C.donL : lum > .34 ? C.don : lum > .08 ? C.donD : shade(C.donD, -.14); if (joint) c = shade(c, -.1); else if (hsh(x * 3 + seed, row) < .05) c = '#efe6d0'; P.X(x, y, c); } } };
  const kupa = (cx, rx, ye, hc, ry) => { for (let x = cx - rx; x <= cx + rx; x++) { const u = (x - cx) / rx, sq = Math.sqrt(Math.max(0, 1 - u * u)), yt = Math.round(ye - hc + Math.abs(u) * hc), yb = ye + Math.round(ry * sq);
      for (let y = yt; y <= yb; y++) { let c = u > .3 ? shade(C.roof, .16) : u < -.45 ? shade(C.roof, -.14) : C.roof; if ((yb - y) % 3 === 2) c = shade(c, -.12); P.X(x, y, c); } P.X(x, yb + 1, C.donL); } };
  cyl(38, 18, G - 46, G - 2, 1); kupa(47, 10, G - 47, 7, 2);
  cyl(50, 64, G - 64, G - 2, 3); kupa(82, 34, G - 65, 12, 3);
  cyl(66, 32, G - 96, G - 66, 5, 2); kupa(82, 18, G - 97, 11, 2);
  for (const cx of [72, 82, 92]) { P.R(cx - 1, G - 90, 3, 7, C.win); P.X(cx, G - 91, C.win); }
  for (const cx of [60, 82, 104]) { P.R(cx - 1, G - 52, 3, 10, C.win); P.X(cx, G - 53, C.win); } P.R(46, G - 34, 2, 6, C.win);
  P.R(73, G - 27, 18, 25, C.don); P.R(73, G - 27, 1, 25, C.donD); P.R(89, G - 27, 2, 25, C.donL); P.R(72, G - 28, 20, 2, C.donL); P.R(76, G - 25, 12, 3, '#efe6d0'); for (let k = 77; k < 87; k += 2) P.X(k, G - 24, C.donD);
  P.R(77, G - 20, 10, 18, C.win); P.R(78, G - 19, 8, 17, '#6a4a30'); P.R(82, G - 19, 1, 17, '#4a3020'); P.R(71, G - 3, 22, 1, C.stL);
  for (const [x, y, w] of [[56, G - 12, 10], [99, G - 10, 8], [62, G - 6, 6]]) { P.R(x, y, w, 4, '#efe6d0'); for (let k = x + 1; k < x + w - 1; k += 2) P.X(k, y + 1, C.donD); } P.E(108, G - 6, 2, 2, '#f0e8d4'); P.O(108, G - 6, 2, 2, C.donD);
  // 3) katedrala sv. Stošije
  { const x0 = 124, x1 = 186, rc = 155;
    kamenZid(P, x1, G - 50, 8, 48, C.st, 2); P.R(x1, G - 52, 8, 2, C.roof);
    kamenZid(P, x0, G - 54, x1 - x0, 52, C.st, 7); P.T([[x0 - 1, G - 54], [138, G - 63], [138, G - 54]], C.st); P.T([[172, G - 54], [172, G - 63], [x1 + 1, G - 54]], C.st);
    kamenZid(P, 138, G - 76, 34, 22, C.st, 8); P.T([[137, G - 76], [rc, G - 95], [173, G - 76]], C.st);
    for (const [ax, ay, bx, by] of [[x0 - 1, G - 54, 138, G - 63], [137, G - 76, rc, G - 95], [rc, G - 95, 173, G - 76], [172, G - 63, x1 + 1, G - 54]]) { P.L(ax, ay - 1, bx, by - 1, C.roof); P.L(ax, ay, bx, by, C.stL); }
    P.R(137, G - 76, 2, 74, C.stL); P.R(171, G - 76, 2, 74, C.stL); P.R(x0, G - 54, 1, 52, C.stD); P.R(x1 - 1, G - 54, 1, 52, C.stL);
    const luk = (x, top, by) => { P.R(x + 1, top + 1, 3, by - top - 1, C.stD); P.X(x + 2, top, C.stD); P.R(x, top + 1, 1, by - top, C.stL); };
    for (let x = 140; x + 4 <= 170; x += 5) { const gy = Math.round(G - 95 + Math.abs(x + 2 - rc) * 19 / 17) + 3; if (G - 76 - gy > 3) luk(x, gy, G - 77); }
    for (let x = 126; x + 4 <= 136; x += 5) luk(x, Math.round(G - 54 - (x + 2 - x0) * 9 / 14) + 3, G - 51);
    for (let x = 174; x + 4 <= 184; x += 5) luk(x, Math.round(G - 63 + (x + 2 - 172) * 9 / 14) + 3, G - 51);
    for (const [xa, xb] of [[126, 136], [140, 170], [174, 184]]) { for (let x = xa; x + 4 <= xb; x += 5) luk(x, G - 48, G - 41); P.R(xa - 1, G - 40, xb - xa + 2, 1, C.stL); P.R(xa - 1, G - 39, xb - xa + 2, 1, C.stDD); }
    P.R(139, G - 55, 32, 1, C.stL);
    P.E(rc, G - 65, 8, 8, C.stD); P.E(rc, G - 65, 7, 7, C.glass); for (let a = 0; a < 12; a++) P.L(rc, G - 65, rc + Math.round(6 * Math.cos(a * Math.PI / 6)), G - 65 + Math.round(6 * Math.sin(a * Math.PI / 6)), C.stL); P.O(rc, G - 65, 8, 8, C.stL); P.E(rc, G - 65, 1, 1, C.stL);
    P.E(rc, G - 84, 3, 3, C.glass); P.O(rc, G - 84, 3, 3, C.stL); P.X(rc, G - 84, C.stL);
    P.R(rc - 8, G - 24, 17, 22, C.stD); P.E(rc, G - 24, 8, 6, C.stD, true); P.O(rc, G - 24, 8, 6, C.stL, true); P.O(rc, G - 24, 6, 4, C.stL, true);
    P.R(rc - 5, G - 20, 11, 18, '#6a4a30'); P.E(rc, G - 21, 5, 3, '#4a3a2a', true); P.X(rc, G - 23, C.gold); P.X(rc, G - 22, '#7aa0d8'); P.R(rc, G - 18, 1, 16, '#4a3020'); P.R(rc - 8, G - 24, 1, 22, C.stL); P.R(rc + 8, G - 24, 1, 22, C.stL);
    for (const cx of [131, 179]) { P.R(cx - 3, G - 15, 7, 13, C.stD); P.E(cx, G - 15, 3, 2, C.stD, true); P.R(cx - 2, G - 13, 5, 11, '#6a4a30'); P.O(cx, G - 15, 3, 2, C.stL, true); }
    P.R(rc, G - 101, 1, 6, C.gold); P.R(rc - 2, G - 99, 5, 1, C.gold); P.R(x0 - 1, G - 56, 1, 2, C.stL); P.R(x1, G - 56, 1, 2, C.stL); }
  // 4) zvonik katedrale
  { const tx = 194, tw = 20, otv = (x, y, w, h) => { P.R(x, y, w, h, C.win); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, C.win, true); };
    kamenZid(P, tx, G - 128, tw, 126, C.st, 11); P.R(tx, G - 128, 2, 126, C.stD); P.R(tx + tw - 2, G - 128, 2, 126, C.stL);
    for (const y of [G - 40, G - 66, G - 90, G - 112]) { P.R(tx - 1, y, tw + 2, 2, C.stL); P.R(tx - 1, y + 2, tw + 2, 1, C.stDD); for (let x = tx + 1; x < tx + tw - 1; x += 3) P.X(x, y + 3, C.stD); }
    otv(tx + 8, G - 30, 4, 8); P.R(tx + 7, G - 12, 6, 10, '#6a4a30'); P.E(tx + 9, G - 12, 2, 2, '#6a4a30', true);
    otv(tx + 5, G - 60, 4, 12); otv(tx + 11, G - 60, 4, 12); P.R(tx + 9, G - 59, 2, 11, C.stL);
    otv(tx + 4, G - 85, 5, 14); otv(tx + 11, G - 85, 5, 14); P.R(tx + 9, G - 84, 2, 13, C.stL);
    otv(tx + 3, G - 107, 4, 14); otv(tx + 8, G - 107, 4, 14); otv(tx + 13, G - 107, 4, 14);
    otv(tx + 3, G - 125, 6, 12); otv(tx + 11, G - 125, 6, 12); P.E(tx + 6, G - 119, 2, 2, C.gold); P.E(tx + 14, G - 119, 2, 2, C.gold); P.X(tx + 6, G - 122, '#8a6a2a'); P.X(tx + 14, G - 122, '#8a6a2a');
    P.R(tx - 2, G - 130, tw + 4, 2, C.stL); kamenZid(P, tx + 4, G - 141, 12, 11, C.st, 13); P.R(tx + 6, G - 138, 2, 6, C.win); P.R(tx + 12, G - 138, 2, 6, C.win); P.R(tx + 3, G - 142, 14, 1, C.stL);
    P.T([[tx + 2, G - 142], [tx + 10, G - 157], [tx + 18, G - 142]], C.st); P.T([[tx + 10, G - 157], [tx + 18, G - 142], [tx + 10, G - 142]], C.stL); P.R(tx + 10, G - 164, 1, 7, C.gold); P.R(tx + 8, G - 162, 5, 1, C.gold); }
  // 5) riva: stube na rivu, lampa, Pozdrav Suncu, klupa, bor, Morske orgulje (stube u more s otvorima), more, jedrilica
  kamenZid(P, 214, RQ, 50, 13, C.stL, 15); P.R(214, RQ - 4, 50, 4, '#efe8d8'); P.R(214, RQ - 4, 50, 1, '#fbf7ee'); P.R(214, RQ - 1, 50, 1, C.stD);
  for (let k = 0; k < 6; k++) P.R(214 - k * 2, RQ - 2 + k * 2, 3, G - RQ - k * 2 + 1, k % 2 ? C.st : C.stL);
  pinijaF(P, 247, RQ - 3, 46, 14);
  P.R(219, RQ - 31, 1, 28, '#3e3e44'); P.R(217, RQ - 34, 5, 3, '#3e3e44'); P.lit(218, RQ - 32, 3, 1, '#f8e8a0'); P.R(216, RQ - 4, 7, 1, '#3e3e44');
  P.E(236, RQ - 2, 13, 2, '#24304a'); for (let x = 225; x <= 247; x += 2) P.lit(x, RQ - 3 + (hsh(x, 1) < .5 ? 0 : 1), 1, 1, ['#5ad0f0', '#f05ab0', '#f0d050', '#70f090'][(x >> 1) % 4]); P.O(236, RQ - 2, 13, 2, '#8a96a8');
  P.R(253, RQ - 7, 8, 1, '#7a5a3a'); P.R(253, RQ - 9, 8, 1, '#8a6a48'); P.X(254, RQ - 6, '#4a3a2a'); P.X(259, RQ - 6, '#4a3a2a');
  for (let k = 0; k < 8; k++) { const sx = 262 + k * 4, sy = RQ - 4 + k * 2; P.R(sx, sy, 4, G - sy + 1, k % 2 ? C.stL : '#f2ecdc'); P.R(sx, sy, 4, 1, '#fbf7ee'); P.R(sx, sy + 1, 1, G - sy, C.stD); if (k > 0) P.R(sx + 1, sy - 1, 2, 1, C.win); }
  P.R(262, G - 5, 38, 6, C.sea); for (let x = 262; x < 300; x++) { if (hsh(x, 5) < .3) P.X(x, G - 5, C.seaL); if (hsh(x, 6) < .2) P.X(x, G - 2, C.seaD); }
  for (let k = 4; k < 8; k++) P.R(262 + k * 4 - 1, G - 6, 2, 1, '#ffffff');
  P.T([[284, G - 8], [299, G - 8], [296, G - 4], [287, G - 4]], '#f4f1ea'); P.R(286, G - 7, 12, 1, '#3d6fb3'); P.R(291, G - 32, 1, 24, '#6a4a2a'); P.T([[292, G - 31], [292, G - 9], [299, G - 9]], '#fbf8f0'); P.T([[290, G - 28], [290, G - 9], [285, G - 9]], '#e6dfcf');
}

/* ===== SPLIT U FINIM PIKSELIMA =====
   Riva s palmama, južno pročelje Dioklecijanove palače (galerija lukova s polustupovima, kuće izrasle na zidu, Brončana
   vrata, dućani), Peristil s granitnim stupovima i lukovima te crnom egipatskom sfingom, Protiron sa sirijskim lukom
   pred Vestibulom, Dioklecijanov mauzolej (katedrala sv. Duje) s vijencem stupova i osmerokutnim krovom, romanički
   zvonik u pet katova, i kip Grgura Ninskog sa zlatnim palcem pred Zlatnim vratima. */
const SPL_W = 310, SPL_H = 186;
function palmaF(P, x, by, h) {
  const T = '#8a6a48', TD = '#6a4e34', F = ['#2f5a2e', '#4f7a3c', '#7aa452'];
  for (let k = 0; k < h; k++) { const xx = x + Math.round(Math.sin(k / h * 1.6) * 2); P.R(xx, by - k, 3, 1, k % 3 === 0 ? TD : T); P.X(xx + 2, by - k, shade(T, .18)); }
  const cx = x + 3, cy = by - h;
  for (let i = -1; i < 10; i++) { const a = -Math.PI + (i + .5) * Math.PI / 9, L = 12 + (i & 1) * 3, dr = i < 0 || i > 8 ? 9 : 5;
    for (let s = 1; s <= L; s++) { const t = s / L, px = Math.round(cx + Math.cos(a) * L * t), py = Math.round(cy + Math.sin(a) * L * t + dr * t * t);
      P.X(px, py, F[1]); if (s % 2 === 0) { P.X(px, py + 1, F[0]); P.X(px + (Math.cos(a) > 0 ? 1 : -1), py + 1, F[0]); } if (s % 3 === 0) P.X(px, py - 1, F[2]); } }
  P.E(cx, cy, 2, 2, F[0]); P.X(cx + 1, cy - 1, F[2]); P.X(cx - 1, cy + 3, '#e0902a'); P.X(cx + 1, cy + 3, '#e0902a'); P.X(cx, cy + 4, '#c8702a');
}
function splitScena(P) {
  const G = SPL_H - 1, C = { st: '#ece4d0', stL: '#f8f2e4', stD: '#d2c6ac', stDD: '#aea286', gran: '#c4b2ae', roof: '#c45a3a', win: '#3e3428', dark: '#5a4a3e', glass: '#4a5a6a', gold: '#e2b84a',
    br: '#4a6a5a', brL: '#6f9282', brD: '#33503f' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  P.R(0, G - 3, SPL_W, 4, '#e8e0cc'); P.R(0, G - 3, SPL_W, 1, '#f6f0e2'); for (let x = 2; x < SPL_W; x += 6) P.X(x, G - 1, C.stD);
  // 1) južno pročelje palače s kućama na zidu
  kamenZid(P, 14, G - 60, 82, 57, C.st, 1); P.R(14, G - 60, 1, 57, C.stD); P.R(95, G - 60, 1, 57, C.stL);
  kucaF(P, 16, G - 60, 18, 14, '#efe6d2', { rows: 2, roof: C.roof, sh: '#4f7a4a', vrata: false }); kucaF(P, 36, G - 60, 14, 20, '#e8dcc4', { rows: 2, roof: '#b84e34', sh: '#4f6f8a', vrata: false, dim: false });
  kucaF(P, 52, G - 60, 20, 12, '#f2ead8', { rows: 2, roof: C.roof, loggia: true, vrata: false }); kucaF(P, 74, G - 60, 20, 17, '#e6d6b8', { rows: 2, roof: '#b84e34', sh: '#4f7a4a', vrata: false });
  P.R(13, G - 61, 84, 2, C.stL); P.R(13, G - 59, 84, 1, C.stDD);
  for (let x = 17; x < 92; x += 8) { const v = hsh(x, 4); if (v < .25) P.R(x, G - 50, 5, 13, C.stD); else { otv(x, G - 50, 5, 13); if (v < .5) { P.R(x + 1, G - 47, 3, 6, '#f2ead8'); P.lit(x + 2, G - 46, 1, 4, C.win); P.R(x, G - 47, 1, 6, '#4f7a4a'); P.R(x + 4, G - 47, 1, 6, '#4f7a4a'); } } P.R(x + 6, G - 54, 2, 17, C.stL); P.X(x + 6, G - 54, '#ffffff'); }
  P.R(13, G - 36, 84, 1, C.stL); P.R(13, G - 35, 84, 1, C.stDD);
  for (const x of [20, 40, 78, 87]) { P.lit(x, G - 14, 5, 11, C.win); P.E(x + 2, G - 14, 2, 2, C.win, true); }
  for (const [x, c] of [[29, '#d23a30'], [76, '#3d6fb3']]) for (let k = 0; k < 10; k++) P.R(x + k, G - 19, 1, 3, k % 2 ? '#f4f1ea' : c);
  P.R(53, G - 21, 12, 18, C.win); P.E(59, G - 21, 6, 4, C.win, true); P.O(59, G - 21, 6, 4, C.stL, true); P.R(52, G - 21, 1, 18, C.stL); P.R(65, G - 21, 1, 18, C.stL); P.R(55, G - 15, 8, 12, '#7a5a2a'); P.R(59, G - 15, 1, 12, '#5a3a1a');
  // 2) Peristil: tamna unutrašnjost, zid s lukovima, granitni stupovi na stubama; sfinga
  for (let k = 0; k < 3; k++) P.R(96 - k, G - 9 + k * 2, 100 + k * 2, 2, [C.stL, C.st, C.stD][k]);
  kamenZid(P, 98, G - 60, 52, 15, C.st, 4); P.R(98, G - 45, 52, 36, C.dark); P.R(98, G - 12, 52, 3, '#6a5a4c');
  for (let x = 100; x < 148; x += 12) otv(x + 3, G - 38, 6, 20, '#4a3c32');
  const SP = [100, 112, 124, 136, 147]; for (let i = 0; i + 1 < SP.length; i++) { const cx = Math.round((SP[i] + SP[i + 1]) / 2) + 2; P.E(cx, G - 46, 5, 5, C.dark, true); P.O(cx, G - 46, 6, 6, C.stL, true); }
  P.R(97, G - 62, 54, 2, C.stL); P.R(97, G - 60, 54, 1, C.stDD);
  for (const x of SP.slice(0, 4)) stupF(P, x, G - 9, 37, C.gran);
  // 3) Protiron i Vestibul
  for (let x = 156; x < 188; x++) { const u = (x - 171.5) / 16, sq = Math.sqrt(Math.max(0, 1 - u * u)), c = u > .35 ? C.stL : u < -.5 ? C.stD : C.st, top = Math.round(G - 84 - 12 * sq); for (let y = top; y < G - 50; y++) P.X(x, y, (y - top) % 5 === 4 && y > G - 84 ? shade(c, -.07) : c); } P.E(172, G - 94, 6, 2, C.dark); P.O(172, G - 94, 6, 2, C.stL); P.R(156, G - 84, 32, 1, C.stD); otv(169, G - 80, 6, 10, C.dark);
  P.R(150, G - 50, 44, 41, C.dark); otv(165, G - 44, 14, 35, '#2e261e');
  P.T([[148, G - 56], [171, G - 74], [195, G - 56]], C.st); P.L(148, G - 57, 171, G - 75, C.stL); P.L(171, G - 75, 195, G - 57, C.stL); P.T([[154, G - 57], [171, G - 70], [189, G - 57]], C.stD);
  P.R(148, G - 56, 15, 4, C.stL); P.R(180, G - 56, 15, 4, C.stL); P.R(148, G - 52, 15, 1, C.stDD); P.R(180, G - 52, 15, 1, C.stDD);
  P.E(171, G - 52, 10, 9, C.st, true); P.E(171, G - 52, 7, 6, C.dark, true); P.O(171, G - 52, 10, 9, C.stL, true); P.R(164, G - 52, 15, 3, C.dark);
  for (const x of [149, 159, 179, 189]) stupF(P, x, G - 9, 44, C.gran);
  { const sx = 100; P.R(sx, G - 9, 16, 4, C.stD); P.R(sx, G - 9, 16, 1, C.stL); P.R(sx + 1, G - 14, 11, 5, '#2a2a30'); P.R(sx + 1, G - 14, 11, 1, '#4a4a54'); P.R(sx + 11, G - 20, 4, 7, '#2a2a30'); P.R(sx + 10, G - 19, 1, 6, '#3a3a44'); P.X(sx + 15, G - 17, '#2a2a30');
    P.R(sx + 12, G - 11, 5, 2, '#2a2a30'); P.X(sx + 13, G - 18, '#6a6a74'); P.R(sx + 11, G - 20, 4, 1, '#4a4a54'); }
  // 4) mauzolej, danas katedrala sv. Duje
  { const FX = [[197, 6, -.16], [203, 7, -.06], [210, 8, .04], [218, 7, .14], [225, 6, .24]];
    for (const [x, w, t] of FX) { kamenZid(P, x, G - 72, w, 63, shade(C.st, t), x); P.R(x, G - 72, 1, 63, shade(C.st, t - .1)); if (w > 6) { P.lit(x + 2, G - 64, 3, 7, C.win); P.X(x + 3, G - 65, C.win); } else P.R(x + 2, G - 62, 2, 4, C.win); }
    P.R(196, G - 74, 36, 2, C.stL); P.R(196, G - 72, 36, 1, C.stDD); for (let x = 197; x < 231; x += 3) P.X(x, G - 71, C.stD);
    for (let y = G - 96; y < G - 74; y++) { const hw = Math.round((y - (G - 96)) * 18 / 22); for (let x = 214 - hw; x <= 214 + hw; x++) { const u = (x - 214) / 18; let c = u > .2 ? shade(C.roof, .16) : u < -.4 ? shade(C.roof, -.14) : C.roof; if ((G - 74 - y) % 3 === 0) c = shade(c, -.12); P.X(x, y, c); } }
    P.E(214, G - 98, 1, 1, C.gold); P.R(214, G - 104, 1, 5, C.gold); P.R(212, G - 102, 5, 1, C.gold);
    P.R(195, G - 42, 38, 3, C.stL); P.R(195, G - 39, 38, 1, C.stDD); for (const x of [196, 202, 208, 214, 220, 226]) { P.R(x, G - 38, 3, 29, C.gran); P.R(x, G - 38, 1, 29, shade(C.gran, -.18)); P.R(x - 1, G - 39, 5, 1, C.stL); }
    P.R(205, G - 22, 10, 13, '#6a4a30'); P.E(210, G - 22, 5, 3, '#6a4a30', true); P.O(210, G - 22, 5, 3, C.stL, true); }
  // 5) zvonik sv. Duje u pet katova
  { const kat = (xa, w, y, h, n, s) => { kamenZid(P, xa, y, w, h, C.st, s); P.R(xa, y, 1, h, C.stD); P.R(xa + w - 1, y, 1, h, C.stL); const ow = Math.floor((w - 4) / n) - 2;
      for (let k = 0; k < n; k++) otv(xa + 3 + k * (ow + 2), y + 6, ow, h - 10); P.R(xa - 1, y - 1, w + 2, 2, C.stL); for (let x = xa; x < xa + w; x += 3) P.X(x, y + 1, C.stD); };
    kamenZid(P, 232, G - 40, 26, 37, C.st, 13); P.R(232, G - 40, 1, 37, C.stD); P.R(257, G - 40, 1, 37, C.stL); otv(238, G - 30, 14, 27); P.O(245, G - 30, 7, 6, C.stL, true); P.R(238, G - 30, 1, 27, C.stL); P.R(251, G - 30, 1, 27, C.stL);
    for (const x of [233, 253]) { P.R(x, G - 9, 4, 3, C.stD); P.R(x, G - 12, 3, 3, '#e6dcc4'); }
    kat(233, 24, G - 70, 30, 4, 21); kat(234, 22, G - 98, 28, 4, 22); kat(235, 20, G - 124, 26, 3, 23); kat(236, 18, G - 146, 22, 3, 24);
    P.E(241, G - 132, 1, 2, C.gold); P.E(245, G - 132, 1, 2, C.gold); P.E(249, G - 132, 1, 2, C.gold);
    P.R(235, G - 147, 20, 2, C.stL); P.T([[235, G - 147], [245, G - 170], [255, G - 147]], C.st); P.T([[245, G - 170], [255, G - 147], [245, G - 147]], C.stL); P.E(245, G - 171, 1, 1, C.gold); P.R(245, G - 178, 1, 6, C.gold); P.R(243, G - 176, 5, 1, C.gold); }
  // 6) Zlatna vrata, bor i Grgur Ninski
  kamenZid(P, 262, G - 46, 48, 43, C.stD, 31); P.R(262, G - 47, 48, 2, C.st); for (let x = 264; x < 308; x += 9) { otv(x, G - 40, 4, 9, '#9a8e76'); P.X(x - 1, G - 41, C.stL); P.X(x + 4, G - 41, C.stL); }
  P.R(292, G - 28, 14, 25, C.win); P.E(299, G - 28, 7, 5, C.win, true); P.O(299, G - 28, 7, 5, C.st, true); pinijaF(P, 300, G - 47, 30, 12);
  P.R(268, G - 23, 22, 18, C.stD); P.R(268, G - 23, 2, 18, C.stDD); P.R(266, G - 25, 26, 2, C.stL); P.R(266, G - 5, 26, 2, C.st);
  P.T([[270, G - 25], [289, G - 25], [285, G - 53], [274, G - 53]], C.br); P.T([[280, G - 25], [289, G - 25], [285, G - 53], [280, G - 53]], C.brL); P.L(276, G - 27, 277, G - 49, C.brD); P.L(283, G - 27, 282, G - 47, C.brD);
  P.E(279, G - 58, 3, 4, C.br); P.X(281, G - 59, C.brL); P.T([[276, G - 56], [282, G - 56], [279, G - 49]], C.brD); P.E(279, G - 61, 4, 3, C.brD, true);
  P.L(275, G - 51, 269, G - 66, C.br, 2); P.R(267, G - 69, 3, 3, C.br); P.R(268, G - 74, 1, 5, C.br); P.X(268, G - 74, C.brL);
  P.R(281, G - 46, 6, 7, C.brD); P.R(282, G - 45, 4, 5, C.br); P.R(285, G - 27, 5, 2, C.br); P.X(289, G - 27, '#f2d070'); P.X(289, G - 26, '#d8a840'); P.X(288, G - 27, '#e8c060');
  // palme na rivi ispred palače
  palmaF(P, 6, G - 3, 50); palmaF(P, 86, G - 3, 44);
}

/* ===== DUBROVNIK U FINIM PIKSELIMA =====
   Lijevo izvana: tvrđava Minčeta na stijeni (kosi temelj, vijenac konzola s kruništem, gornja kula sa zastavom Libertas),
   zidine i Vrata od Pila s kipom sv. Vlaha u niši, kamenim mostom i lancima. Desno unutra Stradun: kamene kuće sa zelenim
   škurama i vratima "na koljeno", Velika Onofrijeva fontana s maskama, franjevački zvonik, palača Sponza s trijemom,
   Gradski zvonik sa Zelencima, Orlandov stup sa zastavom i barokna crkva sv. Vlaha na stubama s kupolom. */
const DUB_W = 330, DUB_H = 180;
function dubrovnikScena(P) {
  const G = DUB_H - 1, C = { st: '#e8dcc2', stL: '#f6eedc', stD: '#cdbf9f', stDD: '#a8997a', wall: '#dccca8', wallL: '#ecdfc0', wallD: '#bba982', roof: '#c8603a', win: '#3e3428', sh: '#4f7a4a', gold: '#e2b84a',
    rock: '#b8b09a', rockL: '#d2cab4', rockD: '#948c76', water: '#6ab0d8', br: '#4a7a5a', brL: '#7aa88a', dark: '#5a4a3e' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const zupci = (x0, x1, y, c, step = 4) => { for (let x = x0; x < x1; x += step) { P.R(x, y - 3, 2, 3, c); P.X(x + 1, y - 3, shade(c, .15)); } };
  const valjak = (cx, hw0, hw1, y0, y1, seed) => { for (let y = y0; y < y1; y++) { const hw = Math.round(hw0 + (hw1 - hw0) * (y - y0) / Math.max(1, y1 - y0 - 1)), r = Math.floor((y1 - y) / 3);
    for (let x = cx - hw; x <= cx + hw; x++) { const u = (x - cx) / Math.max(1, hw); let c = u < -.55 ? shade(C.wall, -.16) : u < -.15 ? C.wallD : u < .45 ? C.wall : C.wallL; if ((y1 - y) % 3 === 0 || (x + r * 4 + seed) % 7 === 0) c = shade(c, -.08); P.X(x, y, c); } } };
  // 0) Stradun: uglačani kamen
  P.R(96, G - 3, DUB_W - 96, 4, '#efe8d6'); P.R(96, G - 3, DUB_W - 96, 1, '#fbf6ea'); for (let x = 98; x < DUB_W; x += 5) P.X(x, G - 1, '#ddd4be');
  // 1) stijena i Minčeta
  for (let x = 0; x < 64; x++) { const t = Math.min(G, G - 30 + Math.round(Math.pow(Math.abs(x - 26) / 36, 1.6) * 24) + Math.round(hsh(x, 3) * 2)); for (let y = t; y <= G; y++) { const s = (y + (x >> 2)) % 5; P.X(x, y, y === t ? C.rockL : s === 0 ? C.rockD : hsh(x, y) < .12 ? C.rockL : C.rock); } if (hsh(x, 5) < .18) P.X(x, t - 1, '#6f8a4e'); }
  valjak(26, 20, 24, G - 54, G - 24, 1); valjak(26, 20, 20, G - 96, G - 54, 2);
  P.R(3, G - 101, 47, 5, C.wallL); P.R(3, G - 97, 47, 1, C.wallD); for (let x = 4; x < 49; x += 3) { P.R(x, G - 96, 2, 3, C.wallD); P.X(x + 2, G - 95, C.win); } zupci(3, 50, G - 101, C.wall);
  valjak(26, 9, 9, G - 122, G - 101, 3); P.R(15, G - 126, 23, 4, C.wallL); for (let x = 16; x < 37; x += 3) P.R(x, G - 122, 2, 2, C.wallD); zupci(15, 38, G - 126, C.wall);
  for (const [x, y] of [[14, G - 82], [26, G - 74], [38, G - 86], [26, G - 115], [20, G - 44], [34, G - 40]]) P.R(x, y, 1, 5, C.win);
  P.R(26, G - 142, 1, 16, '#6a4a2a'); P.R(27, G - 142, 10, 7, '#f8f6f0'); P.R(27, G - 142, 10, 1, '#c83a30'); P.R(27, G - 136, 10, 1, '#c83a30'); P.R(30, G - 140, 3, 3, '#c83a30');
  // 2) zidine i Vrata od Pila s mostom
  kamenZid(P, 44, G - 64, 18, 62, C.wall, 3); zupci(44, 62, G - 64, C.wall); P.R(44, G - 64, 18, 1, C.wallL);
  kamenZid(P, 60, G - 56, 40, 54, C.wall, 5); zupci(60, 100, G - 56, C.wall); P.R(60, G - 56, 40, 1, C.wallL); P.R(99, G - 56, 1, 54, C.wallL);
  P.R(70, G - 33, 20, 31, C.wallL); otv(73, G - 30, 14, 28); P.O(80, G - 30, 8, 5, C.wallL, true); P.R(71, G - 33, 18, 1, C.wallD);
  P.R(76, G - 48, 9, 13, C.wallD); P.E(80, G - 48, 4, 3, C.wallD, true); P.R(79, G - 44, 3, 8, '#cfc3a6'); P.X(80, G - 45, '#cfc3a6'); P.R(79, G - 47, 3, 2, '#efe8d8'); P.R(82, G - 47, 1, 11, '#a89a7a'); P.R(77, G - 41, 2, 2, '#b8a888'); P.R(75, G - 35, 11, 1, C.wallL);
  P.L(74, G - 28, 66, G - 12, '#4a4a4a'); P.L(86, G - 28, 94, G - 12, '#4a4a4a');
  P.R(56, G - 12, 48, 2, C.stL); P.R(56, G - 10, 48, 4, C.st); P.R(56, G - 6, 48, 4, C.stD); for (const cx of [66, 94]) P.E(cx, G - 2, 5, 3, C.dark, true); for (let x = 57; x < 104; x += 4) P.X(x, G - 12, C.stDD);
  // 3) franjevački zvonik iza kuća
  kamenZid(P, 140, G - 100, 12, 62, C.st, 7); P.R(140, G - 100, 1, 62, C.stD); P.R(151, G - 100, 1, 62, C.stL); otv(142, G - 94, 3, 9); otv(147, G - 94, 3, 9); P.R(139, G - 101, 14, 1, C.stL);
  P.R(142, G - 108, 8, 8, C.st); P.R(149, G - 108, 1, 8, C.stL); P.E(146, G - 108, 5, 5, C.stD, true); P.E(147, G - 110, 2, 3, C.stL, true); P.R(145, G - 117, 3, 4, C.st); P.R(146, G - 122, 1, 5, C.gold); P.R(144, G - 120, 5, 1, C.gold);
  // 4) kuće na Stradunu
  { let x = 100, i = 0; while (x < 200) { const w = i % 3 === 1 ? 18 : 16, t = G - 46 - (i % 2) * 2, wall = i % 2 ? C.st : '#efe4cc';
      kamenZid(P, x, t, w, G - 2 - t, wall, x); P.R(x, t, 1, G - 2 - t, C.stD); crijep(P, x - 1, t - 6, w + 2, 3, C.roof); P.R(x - 1, t - 1, w + 2, 1, C.stL);
      for (const y of [t + 5, t + 16]) for (let k = x + 3; k + 4 <= x + w - 1; k += 6) { P.lit(k + 1, y, 2, 6, C.win); P.R(k, y, 1, 6, C.sh); P.R(k + 3, y, 1, 6, shade(C.sh, .12)); P.R(k, y + 6, 4, 1, C.stL); }
      P.R(x, G - 17, w, 1, C.stL); for (let k = x + 2; k + 6 <= x + w; k += 8) { otv(k, G - 14, 6, 12); P.R(k, G - 8, 6, 1, C.stL); P.R(k + 1, G - 7, 4, 5, '#6a4a30'); }
      x += w; i++; } }
  // 5) Velika Onofrijeva fontana
  P.R(99, G - 6, 36, 4, C.stD); P.R(99, G - 6, 36, 1, C.st); P.R(101, G - 9, 32, 3, C.st); P.R(101, G - 9, 32, 1, C.stL);
  for (let x = 103; x <= 131; x++) { const u = (x - 117) / 14, c = (x - 103) % 4 === 0 ? C.stD : u > .4 ? C.stL : u < -.5 ? C.stD : C.st; P.R(x, G - 26, 1, 17, c); }
  for (let x = 104; x <= 128; x += 5) { P.R(x, G - 20, 3, 3, '#d8ccae'); P.X(x, G - 19, C.stDD); P.X(x + 2, G - 19, C.stDD); P.R(x + 1, G - 17, 1, 7, C.water); P.X(x + 1, G - 17, '#d8f0fc'); }
  P.R(102, G - 27, 31, 2, C.stL); for (let y = G - 38; y < G - 26; y++) { const hw = Math.round(15 * Math.sqrt(Math.max(0, 1 - ((G - 26 - y) / 12) ** 2))); for (let x = 117 - hw; x <= 117 + hw; x++) P.X(x, y, (x - 117) % 4 === 0 ? C.stD : x > 121 ? C.stL : C.st); }
  P.R(116, G - 41, 3, 3, C.st); P.X(117, G - 42, C.stL);
  // 6) palača Sponza
  kamenZid(P, 200, G - 50, 34, 48, C.st, 21); P.R(200, G - 50, 1, 48, C.stD); P.R(233, G - 50, 1, 48, C.stL);
  for (let k = 0; k < 5; k++) { otv(203 + k * 6, G - 16, 4, 14, C.dark); P.R(202 + k * 6, G - 17, 1, 15, C.stL); } P.R(201, G - 18, 32, 1, C.stL);
  for (const x of [205, 215, 225]) { P.R(x, G - 30, 4, 8, C.win); P.T([[x, G - 30], [x + 2, G - 34], [x + 4, G - 30]], C.win); P.X(x + 2, G - 29, C.stL); P.R(x - 1, G - 22, 6, 1, C.stL); P.lit(x + 1, G - 44, 2, 3, C.win); }
  P.R(199, G - 52, 36, 2, C.stL); for (let x = 200; x < 234; x += 2) P.X(x, G - 53, C.stD); P.R(214, G - 61, 6, 9, C.stD); P.E(217, G - 61, 3, 2, C.stD, true); P.R(216, G - 59, 2, 7, '#cfc3a6'); P.X(216, G - 60, '#efe8d8');
  // 7) Gradski zvonik sa Zelencima
  { const x = 236; kamenZid(P, x, G - 104, 14, 102, C.st, 23); P.R(x, G - 104, 1, 102, C.stD); P.R(x + 13, G - 104, 1, 102, C.stL); for (const y of [G - 40, G - 70, G - 104]) P.R(x - 1, y, 16, 2, C.stL);
    P.E(x + 7, G - 57, 5, 5, '#f8f4ea'); P.O(x + 7, G - 57, 5, 5, C.win); P.R(x + 7, G - 61, 1, 5, C.win); P.R(x + 7, G - 57, 3, 1, C.win); P.E(x + 7, G - 77, 2, 2, '#2a2a30'); P.R(x + 8, G - 79, 1, 4, C.gold);
    P.R(x + 3, G - 49, 8, 4, '#2a2a30'); P.X(x + 4, G - 48, C.gold); P.X(x + 5, G - 47, C.gold); P.X(x + 8, G - 48, C.gold); P.X(x + 9, G - 47, C.gold); otv(x + 5, G - 30, 4, 7); P.R(x + 4, G - 12, 6, 10, '#6a4a30');
    P.R(x + 1, G - 118, 12, 14, C.st); otv(x + 3, G - 116, 8, 11, C.dark); P.E(x + 7, G - 109, 2, 3, C.gold); P.X(x + 7, G - 105, '#8a6a2a'); P.E(x + 7, G - 119, 6, 5, '#7f9a8a', true); P.E(x + 8, G - 121, 2, 3, '#a8c4b4', true); P.R(x + 7, G - 128, 1, 4, C.gold);
    for (const [fx, d] of [[x - 1, 1], [x + 13, -1]]) { P.R(fx, G - 124, 2, 6, C.br); P.X(fx + (d > 0 ? 1 : 0), G - 125, C.brL); P.L(fx + (d > 0 ? 2 : -1), G - 123, fx + (d > 0 ? 4 : -3), G - 120, '#2a3a30'); } }
  // 8) Orlandov stup
  P.R(251, G - 6, 10, 3, C.stD); P.R(252, G - 8, 8, 2, C.st); P.R(254, G - 32, 4, 24, C.st); P.R(254, G - 32, 1, 24, C.stD); P.R(253, G - 33, 6, 1, C.stL);
  P.R(255, G - 28, 2, 10, '#cfc3a6'); P.X(255, G - 29, '#cfc3a6'); P.R(254, G - 25, 1, 6, '#efe8d8'); P.R(256, G - 58, 1, 25, '#6a4a2a'); P.R(257, G - 58, 11, 7, '#f8f6f0'); P.R(258, G - 56, 9, 1, '#c83a30'); P.R(258, G - 54, 7, 1, '#c83a30');
  // 9) crkva sv. Vlaha: kupola, dva reda stupova, portal, kipovi, stube
  for (let k = 0; k < 3; k++) P.R(262 - k * 2, G - 9 + k * 2, 66 + k * 4, 2, [C.stL, C.st, C.stD][k]);
  kamenZid(P, 282, G - 80, 24, 16, C.st, 25); for (const x of [286, 293, 300]) P.lit(x, G - 77, 2, 5, C.win);
  for (let y = G - 92; y < G - 80; y++) { const hw = Math.round(13 * Math.sqrt(Math.max(0, 1 - ((G - 80 - y) / 12) ** 2))); for (let x = 294 - hw; x <= 294 + hw; x++) P.X(x, y, (x - 294) % 5 === 0 ? '#8a9494' : x > 298 ? '#c4cccc' : '#a8b0b0'); }
  P.R(292, G - 98, 5, 6, C.st); P.T([[291, G - 98], [294, G - 101], [297, G - 98]], '#a8b0b0'); P.R(294, G - 106, 1, 5, C.gold); P.R(292, G - 104, 5, 1, C.gold);
  kamenZid(P, 266, G - 40, 56, 31, C.st, 27); P.R(264, G - 43, 60, 3, C.stL); P.R(264, G - 40, 60, 1, C.stDD);
  for (const x of [268, 278, 307, 317]) { P.R(x, G - 38, 3, 29, C.stL); P.R(x, G - 38, 1, 29, C.stD); P.R(x - 1, G - 39, 5, 1, '#ffffff'); P.R(x - 1, G - 10, 5, 1, C.stD); }
  P.R(288, G - 30, 12, 21, '#6a4a30'); P.E(294, G - 30, 6, 4, '#6a4a30', true); P.O(294, G - 30, 6, 4, C.stL, true); P.R(294, G - 28, 1, 19, '#4a3020'); P.T([[285, G - 35], [294, G - 41], [303, G - 35]], C.stL); P.R(286, G - 35, 17, 1, C.stD);
  otv(272, G - 30, 4, 11); otv(312, G - 30, 4, 11);
  kamenZid(P, 276, G - 64, 36, 21, C.st, 28); P.T([[266, G - 43], [276, G - 43], [276, G - 56]], C.st); P.T([[312, G - 43], [322, G - 43], [312, G - 56]], C.st); P.O(270, G - 46, 2, 2, C.stL); P.O(318, G - 46, 2, 2, C.stL);
  for (const x of [278, 308]) { P.R(x, G - 62, 3, 19, C.stL); P.R(x, G - 62, 1, 19, C.stD); } P.E(294, G - 54, 4, 5, C.win); P.O(294, G - 54, 4, 5, C.stL);
  P.R(274, G - 66, 40, 2, C.stL); P.R(276, G - 69, 36, 3, C.stD); for (let x = 277; x < 312; x += 2) P.X(x, G - 68, C.stL);
  P.R(293, G - 79, 3, 10, '#efe8d8'); P.T([[292, G - 79], [294, G - 83], [296, G - 79]], '#efe8d8'); P.R(296, G - 82, 1, 12, '#c8bca0'); for (const x of [276, 310]) { P.R(x, G - 75, 2, 6, '#efe8d8'); P.X(x, G - 76, '#efe8d8'); }
  // golubovi na Stradunu
  for (const [x, f] of [[166, 0], [172, 1], [256, 0]]) { P.R(x, G - 5, 3, 2, '#8a8a96'); P.X(x + (f ? -1 : 3), G - 6, '#9a9aa6'); P.X(x + 1, G - 5, '#c8ccd8'); }
}

/* ===== KOTOR U FINIM PIKSELIMA =====
   Brdo sv. Ivana od vapnenca s makijom, zidine u cik-cak do tvrđave sv. Ivana i crkvica Gospe od Zdravlja na pola puta;
   gradske zidine s Vratima od mora i palmom, Sat kula sa stupom srama, katedrala sv. Tripuna s dva zvonika, velikim lukom,
   galerijom i rozetom, pravoslavna crkva sv. Nikole s bakrenim kupolama, riva s mačkama, more i gajeta. */
const KOT_W = 330, KOT_H = 200;
function kotorScena(P) {
  const G = KOT_H - 1, C = { st: '#e6dcc4', stL: '#f4ecda', stD: '#cbbd9f', stDD: '#a6987a', wall: '#d8ccb0', wallD: '#b8aa8a', wallL: '#e8dec6', roof: '#c45a3a', win: '#3e3428', gold: '#e2b84a', dark: '#5a4a3e', glass: '#4a5a6a',
    rock: '#8a8e88', rockM: '#a4a8a0', rockL: '#c0c4bc', rockD: '#72766f', sea: '#3d7fb0', seaL: '#7fb6d8', seaD: '#2d6290', cu: '#6fa08a', cuL: '#9cc8b0' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const zupci = (x0, x1, y, c, step = 4) => { for (let x = x0; x < x1; x += step) { P.R(x, y - 3, 2, 3, c); P.X(x + 1, y - 3, shade(c, .15)); } };
  const krizPr = (x, y) => { P.R(x, y, 1, 8, C.gold); P.R(x - 1, y + 1, 3, 1, C.gold); P.R(x - 2, y + 3, 5, 1, C.gold); P.L(x - 1, y + 6, x + 1, y + 5, C.gold); };
  const macka = (x, y, c) => { P.E(x, y - 2, 3, 2, c); P.E(x + 3, y - 5, 2, 2, c); P.X(x + 2, y - 8, c); P.X(x + 4, y - 8, c); P.X(x + 4, y - 5, '#2a2a20'); P.L(x - 3, y - 1, x - 4, y - 5, c); P.X(x + 1, y - 3, shade(c, .2)); };
  // 1) brdo sv. Ivana: vapnenac u slojevima, osvijetljene padine koje gledaju udesno, makija
  const PTS = [[0, G - 34], [16, G - 50], [30, G - 72], [42, G - 80], [58, G - 102], [70, G - 112], [84, G - 140], [96, G - 162], [104, G - 168], [114, G - 180], [124, G - 172], [134, G - 158], [142, G - 152], [154, G - 130], [170, G - 118], [182, G - 96], [196, G - 78], [208, G - 50], [220, G - 24], [232, G - 4]];
  const crest = x => { for (let i = 0; i + 1 < PTS.length; i++) { const [ax, ay] = PTS[i], [bx, by] = PTS[i + 1]; if (x <= bx) return Math.round(ay + (by - ay) * (x - ax) / (bx - ax) + hsh(x, 4) * 3 - 1.5); } return G + 1; };
  for (let x = 0; x < 233; x++) { const t = crest(x); if (t > G) continue; const lit = crest(x + 3) - crest(x - 3) > 0;
    for (let y = t; y <= G; y++) { const s = (y + (x >> 1)) % 7; P.X(x, y, y === t ? C.rockL : s === 0 ? C.rockD : lit ? (hsh(x, y) < .2 ? C.rockL : C.rockM) : (hsh(x, y) < .15 ? C.rockM : C.rock)); } }
  const MK = [['#3f5f34', '#5a7a44', '#7e9a5a'], ['#46663a', '#64844a', '#8aa466']];
  for (let y = G - 170; y < G - 6; y += 6) for (let x = 2; x < 230; x += 6) { const cx = x + Math.floor(hsh(x, y) * 5) - 2, cy = y + Math.floor(hsh(y, x) * 4) - 2; if (cy < crest(cx) + 3 || hsh(cx * 3, cy) > .42) continue; jastuk(P, cx, cy, 1 + Math.floor(hsh(cx, cy * 7) * 2.4), MK[Math.floor(hsh(cy, cx) * 2)]); }
  // 2) zidine u cik-cak i uz greben, crkvica Gospe od Zdravlja, tvrđava sv. Ivana
  const zid = (ax, ay, bx, by) => { const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let k = 0; k <= n; k++) { const x = Math.round(ax + (bx - ax) * k / n), y = Math.round(ay + (by - ay) * k / n); P.R(x, y - 1, 2, 3, C.wall); P.X(x, y + 2, C.wallD); if (k % 4 === 0) P.R(x, y - 3, 2, 2, C.wallL); } };
  const ZZ = [[60, G - 40], [44, G - 72], [88, G - 104], [74, G - 114], [100, G - 146], [108, G - 170]]; for (let i = 0; i + 1 < ZZ.length; i++) zid(...ZZ[i], ...ZZ[i + 1]);
  for (let x = 124; x < 206; x += 2) zid(x, crest(x) + 4, x + 2, crest(x + 2) + 4);
  { const x = 72, b = G - 115; kamenZid(P, x, b - 9, 13, 9, C.st, 2); P.T([[x - 1, b - 9], [x + 6, b - 13], [x + 14, b - 9]], C.roof); P.R(x + 3, b - 18, 4, 6, C.st); P.X(x + 4, b - 16, C.win); P.R(x + 5, b - 21, 1, 3, C.gold); P.R(x + 4, b - 20, 3, 1, C.gold); P.R(x + 9, b - 6, 2, 4, C.win); }
  kamenZid(P, 104, G - 184, 22, 15, C.wall, 7); zupci(104, 126, G - 184, C.wall); P.R(104, G - 184, 22, 1, C.wallL); P.R(104, G - 184, 1, 15, C.wallD); kamenZid(P, 110, G - 192, 8, 8, C.wall, 8); zupci(110, 118, G - 192, C.wall); P.R(113, G - 188, 1, 3, C.win); P.R(121, G - 178, 1, 3, C.win); P.R(108, G - 178, 1, 3, C.win);
  P.R(114, G - 198, 1, 6, '#6a4a2a'); P.R(115, G - 198, 7, 4, '#c8202a'); P.R(115, G - 198, 7, 1, C.gold); P.R(115, G - 195, 7, 1, C.gold); P.X(118, G - 197, C.gold);
  // 3) kuće grada iza trga
  { let x = 62, i = 0; while (x < 206) { const w = 14 + (i % 3) * 3, h = 28 + ((i * 7) % 3) * 5; kucaF(P, x, G - 2, w, h, ['#e9e0ca', '#e2d6bc', '#efe6d2', '#ddd0b2'][i % 4], { rows: 2, roof: i % 2 ? '#b84e34' : C.roof, sh: i % 3 ? '#4f7a4a' : '#4f6f8a', vrata: false }); x += w + 1; i++; } }
  // 4) Sat kula i stup srama
  kamenZid(P, 64, G - 76, 14, 74, C.st, 3); P.R(64, G - 76, 1, 74, C.stD); P.R(77, G - 76, 1, 74, C.stL); for (const y of [G - 50, G - 76]) P.R(63, y, 16, 2, C.stL);
  P.E(71, G - 64, 4, 4, '#f8f4ea'); P.O(71, G - 64, 4, 4, C.win); P.R(71, G - 67, 1, 4, C.win); P.R(71, G - 64, 3, 1, C.win); otv(68, G - 44, 6, 9); P.R(68, G - 16, 6, 14, '#6a4a30');
  P.T([[63, G - 77], [71, G - 89], [79, G - 77]], C.stD); P.T([[71, G - 89], [79, G - 77], [71, G - 77]], C.stL); P.R(71, G - 94, 1, 5, C.gold);
  P.T([[80, G - 2], [83, G - 14], [86, G - 2]], C.stD); P.T([[83, G - 14], [86, G - 2], [83, G - 2]], C.stL);
  // 5) katedrala sv. Tripuna
  { const tor = (x, s) => { kamenZid(P, x, G - 112, 16, 110, C.st, s); P.R(x, G - 112, 1, 110, C.stD); P.R(x + 15, G - 112, 1, 110, C.stL); for (const y of [G - 60, G - 86, G - 112]) { P.R(x - 1, y, 18, 2, C.stL); for (let k = x; k < x + 16; k += 3) P.X(k, y + 2, C.stD); }
      otv(x + 6, G - 54, 4, 8); otv(x + 3, G - 80, 4, 12); otv(x + 9, G - 80, 4, 12); otv(x + 2, G - 106, 3, 12); otv(x + 7, G - 106, 3, 12); otv(x + 12, G - 106, 3, 12); P.E(x + 8, G - 98, 1, 2, C.gold);
      P.T([[x - 1, G - 113], [x + 8, G - 130], [x + 17, G - 113]], C.stD); P.T([[x + 8, G - 130], [x + 17, G - 113], [x + 8, G - 113]], C.stL); P.R(x + 8, G - 137, 1, 7, C.gold); P.R(x + 6, G - 135, 5, 1, C.gold); };
    kamenZid(P, 108, G - 80, 28, 78, C.st, 9); P.T([[107, G - 80], [122, G - 91], [137, G - 80]], C.st); P.L(107, G - 81, 122, G - 92, C.stL); P.L(122, G - 92, 137, G - 81, C.stL); P.R(122, G - 98, 1, 6, C.gold); P.R(120, G - 96, 5, 1, C.gold);
    P.E(122, G - 71, 6, 6, C.stD); P.E(122, G - 71, 5, 5, C.glass); for (let a = 0; a < 8; a++) P.L(122, G - 71, 122 + Math.round(4 * Math.cos(a * Math.PI / 4)), G - 71 + Math.round(4 * Math.sin(a * Math.PI / 4)), C.stL); P.O(122, G - 71, 6, 6, C.stL);
    P.R(109, G - 61, 26, 1, C.stL); for (let k = 0; k < 4; k++) { otv(112 + k * 6, G - 59, 4, 7, C.dark); P.R(111 + k * 6, G - 59, 1, 8, C.stL); } P.R(109, G - 51, 26, 1, C.stL);
    otv(111, G - 46, 22, 44, C.dark); P.O(122, G - 46, 11, 8, C.stL, true); P.O(122, G - 46, 9, 6, C.stD, true); P.R(116, G - 22, 12, 20, '#6a4a30'); P.E(122, G - 22, 6, 3, '#6a4a30', true); P.R(122, G - 20, 1, 18, '#4a3020'); P.X(122, G - 24, C.gold);
    tor(92, 11); tor(136, 13); }
  // 6) pravoslavna crkva sv. Nikole
  { const kup = (cx, y, r) => { P.E(cx, y, r, r + 1, C.cu, true); P.E(cx + 1, y - 1, Math.max(1, r - 2), r - 1, C.cuL, true); P.R(cx - r - 1, y, r * 2 + 3, 1, C.stL); };
    kamenZid(P, 172, G - 62, 24, 60, C.st, 15); P.R(176, G - 80, 16, 18, C.st); P.R(191, G - 80, 1, 18, C.stL); for (const x of [179, 184, 189]) otv(x, G - 76, 2, 6); kup(184, G - 80, 8); krizPr(184, G - 98);
    P.T([[171, G - 62], [184, G - 70], [197, G - 62]], C.st); P.L(171, G - 63, 184, G - 71, C.stL); P.L(184, G - 71, 197, G - 63, C.stL);
    P.E(184, G - 52, 4, 4, C.glass); P.O(184, G - 52, 4, 4, C.stL); otv(178, G - 40, 12, 38, C.dark); P.R(179, G - 24, 10, 22, '#6a4a30'); P.R(184, G - 24, 1, 22, '#4a3020'); P.O(184, G - 40, 6, 4, C.stL, true);
    for (let y = G - 60; y < G - 2; y += 8) P.R(172, y, 24, 1, '#e8b8a0');
    for (const x of [162, 196]) { kamenZid(P, x, G - 90, 10, 88, C.st, x); P.R(x, G - 90, 1, 88, C.stD); P.R(x + 9, G - 90, 1, 88, C.stL); otv(x + 3, G - 82, 4, 10); otv(x + 3, G - 60, 4, 8); P.R(x - 1, G - 91, 12, 1, C.stL); kup(x + 5, G - 91, 5); krizPr(x + 5, G - 105); } }
  // 7) gradske zidine s Vratima od mora, ugaona kula, palma, oleandri, mačka na zidu
  kamenZid(P, 0, G - 42, 62, 40, C.wall, 1); zupci(0, 62, G - 42, C.wall); P.R(0, G - 42, 62, 1, C.wallL); P.R(61, G - 42, 1, 40, C.wallL);
  kamenZid(P, 0, G - 54, 13, 52, C.wall, 2); zupci(0, 13, G - 54, C.wall); P.R(12, G - 54, 1, 52, C.wallL); P.R(5, G - 40, 1, 5, C.win);
  P.R(22, G - 38, 24, 36, C.wallL); otv(27, G - 26, 14, 24, C.dark); P.O(34, G - 26, 7, 5, C.st, true); P.R(26, G - 36, 16, 7, C.stD); P.R(27, G - 35, 14, 5, '#d8ccb0'); for (const x of [29, 34, 39]) { P.R(x, G - 34, 1, 3, '#a89878'); P.X(x, G - 35, '#a89878'); } P.X(34, G - 36, C.gold);
  P.R(21, G - 39, 26, 1, C.wallD); macka(52, G - 42, '#e8903a');
  for (const x of [4, 15]) { jastuk(P, x + 2, G - 5, 4, ['#3f6a3c', '#5a8a4a', '#7ea862']); for (let k = 0; k < 6; k++) P.X(x - 1 + Math.floor(hsh(k, x) * 7), G - 8 + Math.floor(hsh(x, k) * 6), '#f07aa0'); }
  palmaF(P, 48, G - 2, 46);
  // 8) riva, more i gajeta, mačka na rivi
  kamenZid(P, 206, G - 7, 42, 7, C.stL, 33); P.R(206, G - 7, 42, 1, '#fbf6ea'); for (const x of [214, 232, 244]) { P.R(x, G - 10, 2, 3, '#4a4a4a'); P.X(x, G - 11, '#6a6a6a'); }
  P.R(248, G - 8, KOT_W - 248, 9, C.sea); for (let x = 248; x < KOT_W; x++) { if (hsh(x, 5) < .3) P.X(x, G - 8, C.seaL); if (hsh(x, 6) < .25) P.X(x, G - 4, C.seaD); if (hsh(x, 7) < .12) P.X(x, G - 2, C.seaL); }
  P.L(246, G - 9, 262, G - 10, '#c8b890');
  P.T([[262, G - 12], [292, G - 12], [288, G - 7], [266, G - 7]], '#f4f1ea'); P.R(264, G - 11, 26, 1, '#3d6fb3'); P.R(265, G - 9, 24, 1, '#c8583a'); P.R(262, G - 13, 2, 2, '#f4f1ea'); P.R(291, G - 13, 2, 2, '#f4f1ea');
  P.R(277, G - 34, 1, 22, '#6a4a2a'); P.L(272, G - 30, 284, G - 34, '#6a4a2a'); P.R(274, G - 31, 8, 2, '#e8dcc4'); P.R(270, G - 15, 4, 3, '#8a5a32');
  palmaF(P, 212, G - 7, 40); macka(238, G - 7, '#8a8a90'); macka(224, G - 7, '#3a3440');
}

/* ===== DRAČ U FINIM PIKSELIMA =====
   Venecijanska kula s albanskom zastavom, bizantski zidovi s pojasevima opeke, rimski amfiteatar usječen u brijeg
   (sjedala, lukovi hodnika, kapelica sa zlatnim mozaikom, arena, kuće na vrhu), početak Via Egnatie (rimski kamen,
   miljokaz, stupovi bizantskog foruma), Velika džamija s kupolom i minaretom, plaža s palmom, suncobranom i morem. */
const DRA_W = 310, DRA_H = 170;
function dracScena(P) {
  const G = DRA_H - 1, C = { st: '#e2d6bc', stL: '#f0e6d0', stD: '#c4b698', stDD: '#a09274', br: '#b8704a', brL: '#d08a62', brD: '#8a5034', win: '#3e3428', dark: '#4e3e32', sand: '#e8d6a8', sandD: '#d4c08c',
    earth: '#b89a72', grass: '#8aa05a', grassL: '#a8bc78', grassD: '#6a8248', gold: '#e2b84a', white: '#f4f0e6', whiteD: '#d8d2c4', sea: '#3d7fb0', seaL: '#7fb6d8', seaD: '#2d6290' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const zupci = (x0, x1, y, c, step = 4) => { for (let x = x0; x < x1; x += step) { P.R(x, y - 3, 2, 3, c); P.X(x + 1, y - 3, shade(c, .15)); } };
  const pojas = (x, y, w, h, seed) => { kamenZid(P, x, y, w, h, C.st, seed); for (let yy = y + 6; yy < y + h; yy += 9) { P.R(x, yy, w, 2, C.br); P.R(x, yy, w, 1, C.brL); } };
  // 1) brijeg s amfiteatrom
  const crest = x => x < 56 || x > 198 ? G + 1 : Math.min(G, Math.round(G - 60 + (x < 72 ? (72 - x) * 1.8 : 0) + (x > 180 ? (x - 180) * 2.2 : 0) + hsh(x, 3) * 2));
  for (let x = 56; x <= 198; x++) { const t = crest(x); for (let y = t; y <= G; y++) P.X(x, y, y === t ? C.grassL : y < t + 4 ? (hsh(x, y) < .5 ? C.grass : C.grassD) : hsh(x * 3, y) < .15 ? shade(C.earth, -.1) : C.earth); }
  { const L = 70, R = 178, sq = x => { const u = (x - 124) / 54; return Math.sqrt(Math.max(0, 1 - u * u)); };
    for (let x = L; x < R; x++) { const k = sq(x), top = G - 56 - Math.round(4 * k), pod = G - 34 - Math.round(5 * k);
      for (let y = top; y < pod; y++) { const r = (y - top) % 3; P.X(x, y, r === 0 ? C.stD : r === 1 ? C.stL : C.st); }
      if (hsh(x, 7) < .25) P.X(x, top, C.grass); if (hsh(x, 8) < .12) P.X(x, top + 1, C.grassD);
      for (let y = pod; y < G - 8; y++) P.X(x, y, (y - pod) % 3 === 2 ? shade(C.stD, -.06) : C.stD); }
    for (let x = 80; x < 168; x += 10) { const pod = G - 34 - Math.round(5 * sq(x + 3)); otv(x + 2, pod + 7, 6, G - 8 - pod - 7, C.dark); P.O(x + 5, pod + 7, 4, 3, C.br, true); P.R(x, pod + 5, 1, G - 13 - pod, C.br); }
    P.lit(120, G - 24, 4, 14, '#b8903a'); P.E(122, G - 24, 2, 2, '#b8903a', true); P.R(121, G - 21, 2, 6, '#3a4a7a'); P.X(121, G - 22, '#e8c8a0'); P.X(120, G - 23, C.gold); P.X(123, G - 23, C.gold); P.X(122, G - 15, C.gold);
    P.R(L, G - 8, R - L, 6, C.sand); for (let x = L; x < R; x += 3) P.X(x + (hsh(x, 1) < .5 ? 1 : 0), G - 6 + Math.floor(hsh(x, 2) * 3), C.sandD); P.R(L, G - 8, R - L, 1, shade(C.sand, -.12));
    P.T([[L, G - 56], [L, G - 8], [L + 26, G - 8]], C.st); P.T([[R, G - 56], [R, G - 8], [R - 26, G - 8]], C.st);
    for (let y = G - 54; y < G - 8; y += 3) { const a = Math.round(L + (y - (G - 56)) * 26 / 48), b = Math.round(R - (y - (G - 56)) * 26 / 48); P.R(L, y, a - L, 1, C.stD); P.R(b, y, R - b, 1, C.stD); P.X(a, y - 1, C.stL); P.X(b - 1, y - 1, C.stL); }
    for (const x of [72, 172]) { otv(x, G - 24, 5, 16, C.dark); P.O(x + 2, G - 24, 3, 2, C.br, true); }
    P.R(L - 1, G - 58, 2, 50, C.stDD); P.R(R - 1, G - 58, 2, 50, C.stDD); }
  kucaF(P, 150, G - 59, 16, 13, '#ece6d8', { rows: 2, roof: '#9a5a3a', sh: '#5a4a3a', vrata: false }); kucaF(P, 168, G - 59, 13, 10, '#e2dac8', { rows: 2, roof: '#8a4e34', sh: '#5a4a3a', vrata: false, dim: false });
  cempresF(P, 64, G - 44, 16); cempresF(P, 186, G - 30, 14); jastuk(P, 92, G - 62, 3, ['#4f7040', '#6f8a52', '#94ac6e']);
  // 2) Venecijanska kula i bizantski zidovi
  pojas(38, G - 46, 28, 44, 3); zupci(38, 66, G - 46, C.st); P.R(38, G - 46, 28, 1, C.stL); P.R(65, G - 46, 1, 44, C.stL);
  for (let x = 4; x <= 40; x++) { const u = (x - 22) / 18, c0 = u < -.5 ? C.stD : u > .4 ? C.stL : C.st, b0 = u < -.5 ? C.brD : u > .4 ? C.brL : C.br; for (let y = G - 60; y < G - 2; y++) { const z = (G - y) % 12; P.X(x, y, z < 2 ? b0 : (y % 3 === 0 || (x + Math.floor(y / 3) * 4) % 7 === 0) ? shade(c0, -.07) : c0); } }
  P.R(2, G - 63, 41, 3, C.stL); zupci(2, 43, G - 63, C.st); P.R(15, G - 42, 2, 6, C.win); P.R(28, G - 30, 2, 6, C.win); otv(19, G - 14, 6, 12, C.dark);
  P.R(22, G - 84, 1, 21, '#6a4a2a'); P.R(23, G - 84, 12, 8, '#d01c1f'); P.R(26, G - 81, 7, 1, '#1a1a1a'); P.R(28, G - 82, 3, 4, '#1a1a1a'); P.X(27, G - 83, '#1a1a1a'); P.X(31, G - 83, '#1a1a1a'); P.X(28, G - 78, '#1a1a1a'); P.X(30, G - 78, '#1a1a1a');
  // 3) Via Egnatia: rimski kamen, miljokaz, stupovi foruma
  for (let x = 190; x < 234;) { const w = 4 + Math.floor(hsh(x, 1) * 4), c = ['#c8c0aa', '#b8b09a', '#d4ccb6'][Math.floor(hsh(x, 2) * 3)]; P.R(x, G - 5, w - 1, 3, c); P.X(x, G - 5, shade(c, .15)); P.R(x + w - 1, G - 5, 1, 3, '#8a826e'); x += w; }
  stupF(P, 196, G - 5, 36, '#e8e0cc'); stupF(P, 211, G - 5, 24, '#e2dac4', false); P.R(211, G - 30, 2, 2, '#e2dac4'); P.X(214, G - 29, '#e2dac4'); stupF(P, 224, G - 5, 40, '#ece4d0');
  P.R(203, G - 18, 6, 13, '#ddd5c0'); P.E(206, G - 18, 3, 2, '#ddd5c0', true); P.R(203, G - 18, 1, 13, '#b8b09a'); P.R(205, G - 15, 2, 1, '#8a826e'); P.R(204, G - 12, 4, 1, '#8a826e'); P.R(204, G - 9, 4, 1, '#8a826e'); P.R(201, G - 5, 10, 1, '#b8b09a');
  // 4) Velika džamija i minaret
  P.R(236, G - 40, 28, 38, C.white); P.R(236, G - 40, 1, 38, C.whiteD); P.R(263, G - 40, 1, 38, '#ffffff'); P.R(234, G - 42, 32, 2, C.whiteD); P.R(234, G - 43, 32, 1, '#ffffff');
  for (let k = 0; k < 4; k++) { otv(238 + k * 7, G - 16, 5, 14, C.dark); P.R(237 + k * 7, G - 17, 1, 15, C.whiteD); otv(239 + k * 7, G - 33, 3, 8); } P.R(236, G - 19, 28, 1, C.whiteD);
  P.E(250, G - 43, 10, 8, '#9aa4ac', true); P.E(252, G - 46, 4, 4, '#bcc4cc', true); P.R(250, G - 56, 1, 5, C.gold); P.X(249, G - 57, C.gold); P.X(251, G - 57, C.gold);
  P.R(267, G - 104, 5, 102, C.white); P.R(267, G - 104, 1, 102, C.whiteD); P.R(265, G - 86, 9, 2, C.whiteD); P.R(265, G - 89, 9, 1, C.white); for (let x = 265; x < 274; x += 2) P.X(x, G - 88, C.whiteD);
  P.T([[266, G - 104], [269.5, G - 118], [273, G - 104]], '#8a949c'); P.L(269, G - 117, 272, G - 105, '#a8b2ba'); P.R(269, G - 123, 1, 5, C.gold); P.X(268, G - 123, C.gold); P.R(269, G - 64, 1, 4, C.win); P.R(269, G - 40, 1, 4, C.win); P.R(266, G - 4, 7, 2, C.whiteD);
  // 5) plaža i more
  P.R(272, G - 4, DRA_W - 272, 5, C.sand); P.R(290, G - 7, DRA_W - 290, 8, C.sea); for (let x = 290; x < DRA_W; x++) { if (hsh(x, 5) < .3) P.X(x, G - 7, C.seaL); if (hsh(x, 6) < .2) P.X(x, G - 3, C.seaD); } for (let x = 288; x < 296; x++) P.X(x, G - 4 - Math.floor(hsh(x, 9) * 2), '#ffffff');
  palmaF(P, 276, G - 3, 36); P.R(300, G - 22, 1, 18, '#6a4a2a'); P.T([[291, G - 22], [300.5, G - 28], [310, G - 22]], '#d23a30'); P.T([[296, G - 22], [300.5, G - 28], [305, G - 22]], '#f4f1ea');
}

/* ===== OHRID U FINIM PIKSELIMA =====
   Brdo nad jezerom sa Samuilovom tvrđavom na grebenu, Plaošnik (sv. Klement i Pantelejmon s kupolama), stare ohridske
   kuće s bijelim istaknutim katovima i tamnim gredama, sv. Sofija s galerijom lukova i dvije kule, sv. Ivan Kaneo na
   litici, Ohridsko jezero s drvenim mostićem, čamcem, ribarom i labudovima. */
const OHR_W = 320, OHR_H = 190;
function ohrKuca(P, x, by, w, h, roof = '#b85a3a', plast = '#f6f2ea') {
  const g = Math.round(h * .42), t = by - h; kamenZid(P, x + 2, by - g, w - 4, g, '#d8ccb4', x);
  P.R(x, t, w, h - g, plast); P.R(x, t, w, 1, '#5a3a26'); P.R(x, by - g - 2, w, 2, '#5a3a26'); P.R(x, t, 1, h - g, '#5a3a26'); P.R(x + w - 1, t, 1, h - g, '#5a3a26'); P.R(x + 1, t + 1, 1, h - g - 3, shade(plast, -.07));
  P.L(x + 2, by - g, x, by - g - 2, '#5a3a26'); P.L(x + w - 3, by - g, x + w - 1, by - g - 2, '#5a3a26');
  const nw = Math.max(1, Math.floor((w - 4) / 5)), sp = (w - 2) / nw; for (let i = 0; i < nw; i++) { const k = Math.round(x + 1 + sp * i + sp / 2 - 1); P.lit(k, t + 3, 2, 3, '#3e2c22'); P.R(k - 1, t + 2, 4, 1, '#8a6a48'); P.R(k - 1, t + 6, 4, 1, '#8a6a48'); P.R(k + 2, t + 3, 1, 3, '#6a8a5a'); if (hsh(k, by) < .35) P.X(k, t + 7, '#e2402c'); }
  crijep(P, x - 2, t - 6, w + 4, 3, roof); if (g > 7) vrataF(P, x + Math.floor(w / 2) - 1, by - 1, 3, 6);
}
function ohridScena(P) {
  const G = OHR_H - 1, C = { st: '#ddd2ba', stL: '#ece4d0', stD: '#c2b496', stDD: '#9e9074', br: '#b8603a', brL: '#d07a52', roof: '#b85a3a', win: '#3e3428', dark: '#4e3e32', gold: '#e2b84a',
    hill: '#7f9a5a', hillL: '#9ab474', hillD: '#62804a', rock: '#b4ac98', rockL: '#cec6b2', rockD: '#8e8672', lake: '#3a8ab0', lakeL: '#8ac4e0', lakeD: '#2a6a90' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const zupci = (x0, x1, y, c, step = 4) => { for (let x = x0; x < x1; x += step) { P.R(x, y - 3, 2, 3, c); P.X(x + 1, y - 3, shade(c, .15)); } };
  const pojasi = (x, y, w, h) => { for (let yy = y + 4; yy < y + h; yy += 5) { P.R(x, yy, w, 1, C.br); if (hsh(x, yy) < .5) P.R(x, yy + 1, w, 1, C.brL); } };
  // 1) brdo i litica Kaneo
  const PTS = [[0, G - 26], [14, G - 40], [30, G - 62], [46, G - 88], [60, G - 110], [74, G - 126], [90, G - 132], [108, G - 130], [124, G - 120], [140, G - 104], [160, G - 92], [178, G - 84], [196, G - 78], [210, G - 74], [222, G - 72], [228, G - 64], [232, G - 44], [236, G - 24], [240, G - 8], [242, G]];
  const crest = x => { for (let i = 0; i + 1 < PTS.length; i++) { const [ax, ay] = PTS[i], [bx, by] = PTS[i + 1]; if (x <= bx) return Math.round(ay + (by - ay) * (x - ax) / (bx - ax) + hsh(x, 4) * 2 - 1); } return G + 1; };
  for (let x = 0; x <= 242; x++) { const t = crest(x); for (let y = t; y <= G; y++) { const rk = x > 220 || (hsh(x >> 2, y >> 2) < .06);
    P.X(x, y, rk ? (y === t ? C.rockL : (y + (x >> 1)) % 6 === 0 ? C.rockD : hsh(x, y) < .15 ? C.rockL : C.rock) : y === t ? C.hillL : hsh(x * 3, y) < .22 ? C.hillD : C.hill); } }
  const TR = [['#3f6a34', '#5f8a42', '#86b05a'], ['#355e30', '#4f7a3c', '#78a052']];
  for (let y = G - 128; y < G - 4; y += 6) for (let x = 2; x < 222; x += 6) { const cx = x + Math.floor(hsh(x, y) * 5) - 2, cy = y + Math.floor(hsh(y, x) * 4) - 2; if (cy < crest(cx) + 3 || hsh(cx * 3, cy) > .4) continue; jastuk(P, cx, cy, 2 + Math.floor(hsh(cx, cy) * 2), TR[Math.floor(hsh(cy, cx) * 2)]); }
  // 2) Samuilova tvrđava na grebenu
  for (let x = 50; x < 132; x++) { const t = crest(x) - 10; for (let y = t; y < crest(x) + 3; y++) P.X(x, y, (y - t) % 3 === 2 || (x + Math.floor((y - t) / 3) * 4) % 7 === 0 ? C.stD : C.st); if ((x - 50) % 4 < 2) P.R(x, t - 3, 1, 3, C.st); P.X(x, t, C.stL); }
  for (const [x, w] of [[60, 12], [90, 14], [120, 10]]) { const b = Math.max(crest(x), crest(x + w)) + 3, t = Math.min(crest(x), crest(x + w)) - 24; kamenZid(P, x, t, w, b - t, C.st, x); P.R(x, t, 1, b - t, C.stD); P.R(x + w - 1, t, 1, b - t, C.stL); zupci(x, x + w, t, C.st, 3); P.R(x + Math.floor(w / 2), t + 6, 1, 4, C.win); P.R(x + Math.floor(w / 2), t + 14, 1, 3, C.win); }
  { const t = Math.min(crest(90), crest(104)) - 24; P.R(97, t - 18, 1, 15, '#6a4a2a'); P.R(98, t - 18, 11, 7, '#d20000'); P.R(102, t - 16, 3, 3, '#f8d800'); for (const [dx, dy] of [[-3, -2], [5, -2], [-3, 4], [5, 4], [1, -2], [1, 4], [-3, 1], [5, 1]]) P.X(103 + dx, t - 15 + dy, '#f8d800'); }
  // 3) gornji red kuća, Plaošnik, srednji i donji red kuća
  for (const [x, w, h] of [[152, 16, 16], [170, 14, 14], [186, 16, 15]]) ohrKuca(P, x, G - 58, w, h);
  { const b = G - 62; kamenZid(P, 112, b, 44, 6, C.stD, 3); kamenZid(P, 116, b - 20, 36, 20, C.st, 5); pojasi(116, b - 20, 36, 20); P.R(116, b - 20, 1, 20, C.stD);
    for (const x of [121, 129, 141, 147]) otv(x, b - 15, 3, 8); P.R(132, b - 13, 5, 13, '#6a4a30'); P.E(134, b - 13, 2, 2, '#6a4a30', true); crijep(P, 114, b - 25, 40, 2, C.roof);
    kamenZid(P, 128, b - 34, 12, 9, C.st, 6); pojasi(128, b - 34, 12, 9); otv(131, b - 32, 2, 5); otv(136, b - 32, 2, 5); P.E(134, b - 34, 7, 6, C.roof, true); P.E(136, b - 36, 2, 3, shade(C.roof, .18), true); P.R(134, b - 46, 1, 6, C.gold); P.R(132, b - 44, 5, 1, C.gold);
    for (const cx of [120, 148]) { P.R(cx - 3, b - 29, 7, 4, C.st); P.E(cx, b - 29, 4, 3, C.roof, true); P.R(cx, b - 35, 1, 3, C.gold); } }
  for (const [x, w, h] of [[72, 16, 18], [90, 14, 16], [106, 18, 19], [126, 15, 16], [143, 17, 18], [162, 15, 16], [179, 16, 17], [197, 14, 15]]) ohrKuca(P, x, G - 30, w, h, hsh(x, 1) < .5 ? '#b85a3a' : '#a84e30');
  for (let x = 70; x < 216; x += 9) if (hsh(x, 3) < .4) jastuk(P, x, G - 31, 3, TR[0]);
  for (const [x, w, h] of [[74, 18, 22], [94, 16, 20], [112, 20, 24], [134, 16, 20], [152, 18, 22], [172, 16, 21], [190, 18, 22]]) ohrKuca(P, x, G - 2, w, h, hsh(x, 2) < .5 ? '#b85a3a' : '#a84e30');
  // 4) sv. Sofija
  { kamenZid(P, 20, G - 50, 32, 48, C.st, 7); pojasi(20, G - 50, 32, 48); P.T([[19, G - 50], [36, G - 61], [53, G - 50]], C.roof); P.L(36, G - 61, 53, G - 50, shade(C.roof, .18)); P.R(19, G - 51, 34, 1, C.stL);
    for (let k = 0; k < 3; k++) { otv(23 + k * 10, G - 18, 6, 16, C.dark); P.R(22 + k * 10, G - 20, 1, 18, C.stL); } P.R(20, G - 22, 32, 2, C.stL);
    for (let k = 0; k < 5; k++) { otv(22 + k * 6, G - 38, 3, 10, C.dark); P.R(26 + k * 6, G - 39, 1, 11, C.stL); } P.R(20, G - 41, 32, 1, C.stL); P.R(36, G - 68, 1, 7, C.gold); P.R(34, G - 66, 5, 1, C.gold);
    for (const x of [6, 52]) { kamenZid(P, x, G - 64, 14, 62, C.st, x); pojasi(x, G - 64, 14, 62); P.R(x, G - 64, 1, 62, C.stD); P.R(x + 13, G - 64, 1, 62, C.stL); otv(x + 5, G - 56, 4, 9); otv(x + 5, G - 36, 4, 9); P.T([[x - 1, G - 64], [x + 7, G - 73], [x + 15, G - 64]], C.roof); P.T([[x + 7, G - 73], [x + 15, G - 64], [x + 7, G - 64]], shade(C.roof, .16)); } }
  // 5) sv. Ivan Kaneo na litici
  { const b = G - 72; for (let x = 192; x < 230; x++) if (crest(x) > b) P.R(x, b, 1, crest(x) - b + 1, hsh(x, 1) < .5 ? C.rock : C.rockD);
    kamenZid(P, 196, b - 24, 26, 24, C.st, 9); pojasi(196, b - 24, 26, 24); P.R(196, b - 24, 1, 24, C.stD); otv(201, b - 18, 3, 9); otv(214, b - 18, 3, 9); P.R(207, b - 12, 5, 12, '#6a4a30'); P.E(209, b - 12, 2, 2, '#6a4a30', true);
    for (let x = 202; x < 218; x += 3) { P.X(x, b - 21, C.br); P.X(x + 1, b - 22, C.brL); }
    crijep(P, 194, b - 30, 30, 3, C.roof); P.T([[194, b - 30], [209, b - 36], [224, b - 30]], C.roof);
    for (let x = 222; x <= 230; x++) { const u = (x - 222) / 8, c = u > .5 ? C.stL : C.st; for (let y = b - 18; y < b; y++) P.X(x, y, (b - y) % 5 === 0 ? C.br : c); } P.T([[221, b - 18], [222, b - 23], [231, b - 18]], C.roof); P.R(225, b - 14, 2, 6, C.win);
    kamenZid(P, 203, b - 46, 12, 12, C.st, 10); pojasi(203, b - 46, 12, 12); P.R(203, b - 46, 1, 12, C.stD); P.R(214, b - 46, 1, 12, C.stL); otv(206, b - 43, 2, 6); otv(210, b - 43, 2, 6);
    P.T([[201, b - 46], [209, b - 56], [217, b - 46]], C.roof); P.T([[209, b - 56], [217, b - 46], [209, b - 46]], shade(C.roof, .16)); P.R(201, b - 46, 16, 1, shade(C.roof, -.2)); P.R(209, b - 63, 1, 7, C.gold); P.R(207, b - 61, 5, 1, C.gold); }
  // 6) jezero, drveni mostić, čamac s ribarom, labudovi
  P.R(232, G - 13, OHR_W - 232, 14, C.lake); for (let x = 232; x < OHR_W; x++) { if (hsh(x, 5) < .25) P.X(x, G - 13, C.lakeL); if (hsh(x, 6) < .2) P.X(x, G - 8, C.lakeL); if (hsh(x, 7) < .25) P.X(x, G - 3, C.lakeD); }
  for (let x = 240; x < 298; x += 8) P.R(x, G - 15, 1, 15, '#6a4a30'); P.R(238, G - 17, 60, 2, '#8a6a48'); for (let x = 239; x < 298; x += 3) P.X(x, G - 17, '#a8865e'); P.R(238, G - 22, 60, 1, '#8a6a48'); for (let x = 240; x < 298; x += 8) P.R(x, G - 22, 1, 5, '#8a6a48');
  P.T([[276, G - 9], [312, G - 9], [308, G - 5], [280, G - 5]], '#7a5a3a'); P.R(280, G - 8, 28, 1, '#a8784a'); P.L(286, G - 9, 280, G - 3, '#5a3a26'); P.R(294, G - 15, 3, 6, '#3d6fa8'); P.R(294, G - 17, 3, 2, '#e8b890'); P.R(293, G - 18, 5, 1, '#e3b341'); P.L(297, G - 14, 306, G - 24, '#6a4a2a'); P.L(306, G - 24, 307, G - 9, '#d8e8f0');
  for (const x of [252, 264]) { P.E(x, G - 6, 3, 2, '#fbfbf8'); P.R(x + 2, G - 11, 1, 5, '#fbfbf8'); P.R(x + 2, G - 12, 2, 1, '#fbfbf8'); P.X(x + 4, G - 12, '#e8903a'); P.X(x - 2, G - 7, '#e8e8e4'); }
}

/* ===== SOLUN U FINIM PIKSELIMA =====
   More s jedrilicom, riva s Kišobranima (Zongolopulosova skulptura), Bijeli toranj s grčkom zastavom, Galerijev slavoluk
   (mramorni reljefi na stupovima, luk od opeke, trava na ruševnom vrhu), Rotonda sv. Jurja od opeke s minaretom,
   bazilika sv. Dimitrija s pojasevima opeke i zvonikom, Gornji grad sa šarenim kućama i bizantskim zidinama. */
const SOL_W = 320, SOL_H = 176;
function solunScena(P) {
  const G = SOL_H - 1, C = { wt: '#f3efe4', wtL: '#ffffff', wtD: '#d8d2c2', st: '#e4dac4', stL: '#f2eadc', stD: '#c8bca0', br: '#b8603a', brL: '#d07a52', brD: '#8a4428', mar: '#ece8e0', marD: '#bfb8aa', roof: '#b85a3a', win: '#3e3428', dark: '#4e3e32', gold: '#e2b84a',
    sea: '#3d7fb0', seaL: '#7fb6d8', seaD: '#2d6290', blue: '#2f6fc0', pav: '#e8e0cc' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const zupci = (x0, x1, y, c, step = 4) => { for (let x = x0; x < x1; x += step) { P.R(x, y - 3, 2, 3, c); P.X(x + 1, y - 3, shade(c, .15)); } };
  const valjak = (cx, hw, y0, y1, base, L, D, rows = 3) => { for (let x = cx - hw; x <= cx + hw; x++) { const u = (x - cx) / hw; for (let y = y0; y < y1; y++) { let c = u > .4 ? L : u < -.5 ? D : base; if ((y1 - y) % rows === 0) c = shade(c, -.07); P.X(x, y, c); } } };
  // 0) riva i more
  P.R(26, G - 3, SOL_W - 26, 4, C.pav); P.R(26, G - 3, SOL_W - 26, 1, '#f6f0e2'); for (let x = 28; x < SOL_W; x += 6) P.X(x, G - 1, '#d8d0bc');
  P.R(0, G - 9, 27, 10, C.sea); for (let x = 0; x < 26; x++) { if (hsh(x, 5) < .3) P.X(x, G - 9, C.seaL); if (hsh(x, 6) < .25) P.X(x, G - 4, C.seaD); } P.R(26, G - 10, 2, 11, C.stD); P.R(26, G - 10, 2, 1, C.stL);
  P.T([[3, G - 12], [19, G - 12], [17, G - 8], [5, G - 8]], '#f4f1ea'); P.R(5, G - 10, 12, 1, C.blue); P.R(11, G - 30, 1, 18, '#6a4a2a'); P.T([[12, G - 29], [12, G - 13], [19, G - 13]], '#fbf8f0'); P.T([[10, G - 26], [10, G - 13], [5, G - 13]], '#e6dfcf');
  // 1) Kišobrani na rivi
  P.R(29, G - 5, 30, 2, C.marD); P.R(29, G - 5, 30, 1, C.mar);
  for (const [px, top] of [[33, G - 56], [41, G - 70], [48, G - 48], [55, G - 62]]) { P.R(px, top, 1, G - 5 - top, '#8a9098'); P.X(px + 1, top + 2, '#a8b0b8');
    P.E(px, top, 8, 4, '#e8ecf0', true); P.E(px + 2, top - 1, 4, 2, '#ffffff', true); for (let k = -8; k <= 8; k += 4) { P.L(px, top - 4, px + k, top, '#c4ccd4'); P.X(px + k, top + 1, '#d8dee4'); } P.R(px - 8, top, 17, 1, '#b8c0c8'); }
  // 2) Bijeli toranj
  valjak(80, 18, G - 72, G - 3, C.wt, C.wtL, C.wtD); for (const [x, y] of [[70, G - 62], [86, G - 54], [76, G - 42], [90, G - 32], [72, G - 24]]) otv(x, y, 2, 5);
  P.R(77, G - 14, 6, 11, C.dark); P.E(79.5, G - 14, 3, 2, C.dark, true); P.R(76, G - 15, 8, 1, C.wtD);
  P.R(60, G - 75, 41, 3, C.wtL); P.R(60, G - 72, 41, 1, C.wtD); zupci(60, 101, G - 75, C.wt);
  valjak(80, 8, G - 93, G - 75, C.wt, C.wtL, C.wtD); P.R(71, G - 96, 19, 3, C.wtL); zupci(71, 90, G - 96, C.wt, 3); P.R(80, G - 86, 1, 4, C.win);
  P.R(80, G - 113, 1, 17, '#6a4a2a'); for (let k = 0; k < 9; k++) P.R(81, G - 113 + k, 12, 1, k % 2 ? '#ffffff' : C.blue); P.R(81, G - 113, 5, 5, C.blue); P.R(83, G - 113, 1, 5, '#ffffff'); P.R(81, G - 111, 5, 1, '#ffffff');
  // 3) Galerijev slavoluk
  for (let x = 104; x <= 150; x++) { const inArch = x >= 118 && x <= 136, yb = inArch ? G - 44 - Math.round(8 * Math.sqrt(Math.max(0, 1 - ((x - 127) / 9.5) ** 2))) : G - 50, top = G - 62 - Math.round(hsh(x, 4) * 4);
    for (let y = top; y < yb; y++) P.X(x, y, (y - top) % 3 === 2 ? C.brD : x > 144 ? C.brL : C.br); if (inArch) { P.X(x, yb - 1, C.brL); P.X(x, yb - 2, C.brD); } if (hsh(x, 6) < .22) P.X(x, top - 1, '#6f8a4e'); }
  for (const px of [106, 136]) { for (let y = G - 50; y < G - 42; y++) P.R(px, y, 12, 1, (y % 3) ? C.br : C.brD);
    for (let k = 0; k < 6; k++) { const y = G - 42 + k * 6; P.R(px, y, 12, 6, C.mar); P.R(px - 1, y, 14, 1, C.marD); for (let i = 0; i < 4; i++) { P.R(px + 1 + i * 3, y + 2, 1, 3, C.marD); P.X(px + 1 + i * 3, y + 1, C.marD); if (hsh(i, y) < .5) P.X(px + 2 + i * 3, y + 3, C.marD); } }
    P.R(px - 1, G - 6, 14, 3, C.mar); P.R(px, G - 50, 1, 47, shade(C.mar, -.12)); P.R(px + 11, G - 50, 1, 47, '#ffffff'); }
  // 4) Rotonda i minaret
  valjak(176, 23, G - 60, G - 3, C.br, C.brL, C.brD); for (const x of [161, 171, 181, 191]) otv(x, G - 50, 3, 8); for (const x of [160, 192]) otv(x, G - 32, 4, 12); P.R(172, G - 18, 8, 15, C.dark); P.E(175.5, G - 18, 4, 3, C.dark, true); P.R(152, G - 61, 49, 1, C.brL); P.R(152, G - 38, 49, 1, C.brL);
  for (let y = G - 72; y < G - 60; y++) { const hw = Math.round(25 * Math.sqrt(Math.max(0, 1 - ((G - 60 - y) / 12) ** 2))); for (let x = 176 - hw; x <= 176 + hw; x++) P.X(x, y, (G - 60 - y) % 3 === 0 ? shade(C.roof, -.12) : x > 182 ? shade(C.roof, .16) : C.roof); } P.R(176, G - 75, 1, 3, C.gold);
  P.R(202, G - 104, 5, 101, C.wt); P.R(202, G - 104, 1, 101, C.wtD); P.R(200, G - 84, 9, 2, C.wtD); P.R(200, G - 85, 9, 1, C.wtL); P.T([[201, G - 104], [204.5, G - 116], [208, G - 104]], '#8a949c'); P.R(204, G - 120, 1, 4, C.gold); P.R(204, G - 60, 1, 4, C.win);
  // 5) sv. Dimitrije
  { const pj = (x, y, w, h) => { for (let yy = y + 4; yy < y + h; yy += 5) { P.R(x, yy, w, 1, C.br); P.R(x, yy + 1, w, 1, C.brL); } };
    kamenZid(P, 210, G - 70, 12, 67, C.st, 3); pj(210, G - 70, 12, 67); P.R(210, G - 70, 1, 67, C.stD); otv(213, G - 62, 2, 8); otv(217, G - 62, 2, 8); otv(214, G - 40, 3, 8); P.T([[209, G - 70], [216, G - 80], [223, G - 70]], C.roof); P.R(216, G - 86, 1, 6, C.gold); P.R(214, G - 84, 5, 1, C.gold);
    kamenZid(P, 222, G - 36, 50, 33, C.st, 5); pj(222, G - 36, 50, 33); P.T([[221, G - 32], [234, G - 40], [234, G - 32]], C.roof); P.T([[260, G - 40], [260, G - 32], [273, G - 32]], C.roof);
    kamenZid(P, 234, G - 52, 26, 49, C.st, 7); pj(234, G - 52, 26, 22); P.T([[233, G - 52], [247, G - 62], [261, G - 52]], C.roof); P.L(247, G - 62, 261, G - 52, shade(C.roof, .18)); P.R(247, G - 68, 1, 6, C.gold); P.R(245, G - 66, 5, 1, C.gold);
    for (const x of [241, 246, 251]) otv(x, G - 48, 2, 8); for (const x of [225, 229, 264, 268]) otv(x, G - 30, 2, 7);
    for (let k = 0; k < 6; k++) { otv(225 + k * 8, G - 16, 5, 13, C.dark); P.R(224 + k * 8, G - 17, 1, 14, C.stL); } P.R(222, G - 19, 50, 1, C.stL); P.R(245, G - 14, 5, 11, '#6a4a30'); }
  // 6) Gornji grad: brijeg, bizantske zidine s kulom Trigonion, šarene kuće
  const crest = x => Math.round(G - 8 - (x - 272) * 1.6 + hsh(x, 3) * 2);
  for (let x = 272; x < SOL_W; x++) { const t = crest(x); for (let y = t; y <= G - 3; y++) P.X(x, y, y === t ? '#c8bc8c' : hsh(x * 3, y) < .2 ? '#9a9668' : '#b4a878'); }
  for (let x = 286; x < SOL_W; x += 2) { const y = crest(x) - 1; P.R(x, y - 2, 2, 4, C.st); if (x % 4 === 0) P.R(x, y - 4, 2, 2, C.stL); }
  valjak(312, 7, crest(318) - 20, crest(306) + 2, C.st, C.stL, C.stD); zupci(305, 320, crest(318) - 20, C.st, 3);
  ohrKuca(P, 276, G - 3, 16, 20, C.roof, '#ecc870'); ohrKuca(P, 293, G - 14, 14, 18, '#a84e30', '#e8b8a8'); ohrKuca(P, 306, G - 30, 13, 16, C.roof, '#a8c8e0'); cempresF(P, 291, G - 3, 14);
}

/* ===== CARIGRAD U FINIM PIKSELIMA =====
   Aja Sofija (velika kupola s prstenom prozora, polukupole, potporni stupovi, dva minareta), Hipodrom (egipatski obelisk
   s hijeroglifima, zmijski stup, Njemačka fontana sa zelenom kupolom), kolica sa simitima, lale, Plava džamija (slap
   kupola i šest minareta, vide se četiri), Bospor s trajektom, galebovima i Djevojačkom kulom na otočiću. */
const CAR_W = 380, CAR_H = 156;
function carigradScena(P) {
  const G = CAR_H - 1, C = { hs: '#d79c6a', hsL: '#e8b88a', hsD: '#b87a4a', lead: '#8e9aa6', leadL: '#b8c4ce', leadD: '#6e7a86', bm: '#e6e2da', bmL: '#f6f4ee', bmD: '#c8c4bc', wt: '#f0ece4',
    win: '#3e3428', dark: '#4e3e32', gold: '#e2b84a', red: '#c8302a', sea: '#3a7aa8', seaL: '#7ab4d8', seaD: '#2a5a88', gran: '#b8a0a0', granL: '#d4c0bc', pav: '#e2dccc' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const kupola = (cx, cy, rx, ry, B = C.lead, L = C.leadL, D = C.leadD) => { for (let dy = -ry; dy <= 0; dy++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + .5) * (ry + .5))))); for (let x = cx - hw; x <= cx + hw; x++) { const u = (x - cx) / Math.max(1, rx); P.X(x, cy + dy, u > .35 ? L : u < -.5 ? D : B); } } P.R(cx - rx, cy, rx * 2 + 1, 1, D); };
  const vrh = (cx, y) => { P.R(cx, y - 5, 1, 5, C.gold); P.X(cx - 1, y - 6, C.gold); P.X(cx + 1, y - 6, C.gold); };
  const minaret = (x, top, n, col = C.wt) => { P.R(x, top, 4, G - 3 - top, col); P.R(x, top, 1, G - 3 - top, shade(col, -.12)); P.R(x + 3, top, 1, G - 3 - top, '#ffffff');
    for (let k = 0; k < n; k++) { const y = top + 10 + k * 15; P.R(x - 1, y, 6, 2, shade(col, -.1)); P.R(x - 1, y - 1, 6, 1, col); for (let xx = x - 1; xx < x + 5; xx += 2) P.X(xx, y - 2, shade(col, -.1)); }
    P.T([[x - .5, top], [x + 2, top - 13], [x + 4.5, top]], C.lead); P.L(x + 2, top - 12, x + 4, top - 1, C.leadL); P.R(x + 2, top - 17, 1, 4, C.gold); P.X(x + 1, top - 18, C.gold); P.X(x + 3, top - 18, C.gold); };
  P.R(0, G - 3, 330, 4, C.pav); P.R(0, G - 3, 330, 1, '#f0ead8'); for (let x = 2; x < 330; x += 6) P.X(x, G - 1, '#cfc8b6');
  // 1) Aja Sofija
  for (const [x0, d] of [[12, 1], [106, -1]]) for (let x = x0; x < x0 + 14; x++) { const t = G - 46 - Math.round((d > 0 ? x - x0 : x0 + 13 - x) * .9); P.R(x, t, 1, G - 3 - t, x - x0 < 2 || x0 + 13 - x < 2 ? C.hsD : C.hs); if ((G - t) % 3 === 0) P.X(x, t, C.hsL); }
  kamenZid(P, 20, G - 50, 92, 47, C.hs, 3); P.R(20, G - 50, 92, 1, C.hsL); for (let x = 24; x < 108; x += 8) { otv(x, G - 40, 3, 8); otv(x, G - 22, 3, 8); } P.R(60, G - 16, 12, 13, C.dark); P.E(66, G - 16, 6, 4, C.dark, true);
  kamenZid(P, 34, G - 66, 64, 16, C.hs, 5); for (let x = 50; x < 84; x += 4) P.lit(x, G - 63, 2, 9, C.win); P.R(48, G - 54, 38, 1, C.hsL);
  kupola(40, G - 66, 14, 9); kupola(92, G - 66, 14, 9); vrh(40, G - 75); vrh(92, G - 75);
  P.R(42, G - 74, 49, 8, C.hs); P.R(42, G - 74, 49, 1, C.hsL); for (let x = 44; x < 90; x += 3) P.lit(x, G - 72, 1, 4, C.win);
  kupola(66, G - 74, 26, 17); for (let k = -4; k <= 4; k++) P.L(66, G - 90, 66 + k * 6, G - 75, shade(C.lead, -.08)); vrh(66, G - 91);
  minaret(4, G - 104, 2); minaret(122, G - 108, 2);
  // 2) kolica sa simitima, Hipodrom
  P.R(129, G - 16, 13, 7, C.red); P.R(129, G - 16, 13, 1, '#e85a4a'); P.R(130, G - 23, 11, 7, '#d8e8f0'); P.R(130, G - 23, 11, 1, '#f4f8fc'); for (const [x, y] of [[132, G - 20], [136, G - 21], [139, G - 19], [134, G - 18]]) { P.O(x, y, 1, 1, '#b8783a'); }
  P.E(131, G - 7, 2, 2, '#2a2a2a'); P.E(140, G - 7, 2, 2, '#2a2a2a'); P.L(142, G - 14, 146, G - 18, '#6a4a2a');
  P.R(146, G - 20, 16, 17, '#ece8e0'); P.R(146, G - 20, 1, 17, '#c8c2b6'); P.R(145, G - 21, 18, 1, '#ffffff'); for (let k = 0; k < 4; k++) { P.R(148 + k * 3, G - 15, 1, 3, '#a8a296'); P.X(148 + k * 3, G - 16, '#a8a296'); }
  P.T([[150, G - 21], [152, G - 82], [156, G - 82], [158, G - 21]], C.gran); P.T([[154, G - 82], [156, G - 82], [158, G - 21], [154, G - 21]], C.granL); P.T([[152, G - 82], [154, G - 88], [156, G - 82]], C.granL);
  for (let y = G - 78; y < G - 24; y += 3) { P.X(153 + ((y >> 1) & 1), y, '#8a7070'); P.X(156, y + 1, '#9a8080'); }
  for (let y = G - 26; y < G - 3; y++) P.X(165 + ((y >> 1) % 3), y, ((y >> 1) % 3) === 1 ? '#8a7a4a' : '#5a4a2a'); P.R(164, G - 4, 5, 1, '#5a4a2a');
  P.R(172, G - 6, 26, 3, '#d8d2c6'); for (const x of [174, 180, 186, 192]) { P.R(x, G - 30, 2, 24, '#7a5a6a'); P.X(x, G - 30, '#9a7a8a'); } P.R(172, G - 32, 26, 2, '#ece8e0'); P.lit(177, G - 26, 2, 4, C.gold); P.lit(189, G - 26, 2, 4, C.gold);
  kupola(185, G - 33, 12, 9, '#5a8a6a', '#8ab89a', '#3a6a4a'); vrh(185, G - 42);
  for (let x = 199; x < 210; x += 2) { P.R(x, G - 6, 1, 3, '#5f8a3e'); P.R(x, G - 8, 1, 2, hsh(x, 1) < .5 ? '#e2402c' : '#f2c14e'); }
  // 3) Plava džamija
  kamenZid(P, 214, G - 42, 102, 39, C.bm, 7); P.R(214, G - 42, 102, 1, C.bmL); for (let x = 218; x < 314; x += 7) { otv(x, G - 34, 3, 7); otv(x, G - 20, 3, 8); } P.R(258, G - 22, 14, 19, C.dark); P.E(265, G - 22, 7, 5, C.dark, true); P.O(265, G - 22, 8, 6, C.bmD, true);
  kupola(220, G - 42, 6, 5, C.lead, C.leadL, C.leadD); kupola(310, G - 42, 6, 5); vrh(220, G - 47); vrh(310, G - 47);
  P.R(226, G - 50, 78, 8, C.bm); kupola(238, G - 50, 13, 9); kupola(292, G - 50, 13, 9); kupola(265, G - 52, 10, 7); vrh(238, G - 59); vrh(292, G - 59);
  for (const x of [244, 286]) { P.R(x - 2, G - 66, 5, 10, C.bm); P.R(x - 2, G - 66, 1, 10, C.bmD); kupola(x, G - 66, 3, 3); vrh(x, G - 69); }
  P.R(243, G - 66, 45, 8, C.bm); P.R(243, G - 66, 45, 1, C.bmL); for (let x = 245; x < 287; x += 3) P.lit(x, G - 64, 1, 4, C.win);
  kupola(265, G - 66, 24, 16); for (let k = -3; k <= 3; k++) P.L(265, G - 81, 265 + k * 7, G - 67, shade(C.lead, -.08)); vrh(265, G - 82);
  minaret(204, G - 130, 3); minaret(222, G - 112, 2); minaret(306, G - 112, 2); minaret(323, G - 130, 3);
  // 4) Bospor: trajekt, galebovi, Djevojačka kula
  P.R(328, G - 10, 4, 11, C.bmD); P.R(328, G - 10, 4, 1, C.bmL); P.R(332, G - 9, CAR_W - 332, 10, C.sea); for (let x = 332; x < CAR_W; x++) { if (hsh(x, 5) < .3) P.X(x, G - 9, C.seaL); if (hsh(x, 6) < .22) P.X(x, G - 4, C.seaD); }
  P.E(368, G - 9, 9, 3, '#8a8a84', true); P.R(359, G - 10, 19, 2, '#a8a8a0'); P.R(362, G - 26, 12, 16, C.wt); P.R(362, G - 26, 1, 16, '#d0ccc4'); P.R(361, G - 27, 14, 1, '#ffffff'); P.lit(364, G - 22, 2, 3, C.win); P.lit(370, G - 22, 2, 3, C.win);
  P.R(366, G - 42, 4, 16, C.wt); P.R(366, G - 42, 1, 16, '#d0ccc4'); P.R(365, G - 34, 6, 1, '#d0ccc4'); P.T([[365.5, G - 42], [368, G - 50], [370.5, G - 42]], C.lead); P.R(368, G - 54, 1, 4, C.gold); P.R(367, G - 38, 1, 2, C.win);
  P.T([[333, G - 11], [358, G - 11], [355, G - 6], [336, G - 6]], '#f4f4f0'); P.R(336, G - 8, 20, 2, '#2a2a30'); P.R(338, G - 16, 16, 5, '#f4f4f0'); P.R(338, G - 17, 16, 1, '#c8c8c4'); for (let x = 339; x < 353; x += 3) P.lit(x, G - 15, 2, 2, C.win);
  P.R(345, G - 22, 3, 6, '#2a2a30'); P.R(345, G - 20, 3, 1, '#f4f4f0'); P.smoke(346, G - 24);
  for (const [x, y] of [[340, G - 40], [352, G - 52], [376, G - 62], [330, G - 66]]) { P.X(x - 2, y - 1, '#f8f8f8'); P.X(x - 1, y, '#f8f8f8'); P.X(x, y, '#d8d8d8'); P.X(x + 1, y, '#f8f8f8'); P.X(x + 2, y - 1, '#f8f8f8'); P.X(x - 3, y - 1, '#4a4a4a'); P.X(x + 3, y - 1, '#4a4a4a'); }
}

/* ===== NIKEJA U FINIM PIKSELIMA =====
   Rimske zidine s pojasevima opeke, dvije kule i Carigradska vrata (mramorni luk s natpisom i maskama), ploča "325.",
   Aja Sofija u Nikeji (bizantska crkva od kamena i opeke s apsidom i osmanskim minaretom), Zelena džamija s minaretom od
   zelenih pločica, radionica iznikske keramike (peć s vatrom, police s tanjurima), jezero s trskom, čamcem i obrisima
   potonule bazilike pod vodom. */
const NIK_W = 320, NIK_H = 160;
function nikejaScena(P) {
  const G = NIK_H - 1, C = { st: '#d8ccb0', stL: '#e8dec6', stD: '#bcae8e', stDD: '#9a8c6e', br: '#b8603a', brL: '#d07a52', brD: '#8a4428', mar: '#ece8e0', marD: '#c4beb2', roof: '#b85a3a', win: '#3e3428', dark: '#4e3e32', gold: '#e2b84a',
    wt: '#f0ece4', tile: '#2f8a7a', tileL: '#5ab8a4', tileD: '#1f6a5a', blue: '#2f5fb0', lake: '#4a8ab0', lakeL: '#8ac0dc', lakeD: '#3a6a90', pav: '#e2d8c0' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const zupci = (x0, x1, y, c, step = 4) => { for (let x = x0; x < x1; x += step) { P.R(x, y - 3, 2, 3, c); P.X(x + 1, y - 3, shade(c, .15)); } };
  const pojas = (x, y, w, h, seed) => { kamenZid(P, x, y, w, h, C.st, seed); for (let yy = y + 5; yy < y + h; yy += 8) { P.R(x, yy, w, 2, C.br); P.R(x, yy, w, 1, C.brL); } };
  const kupola = (cx, cy, rx, ry, B, L, D) => { for (let dy = -ry; dy <= 0; dy++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + .5) * (ry + .5))))); for (let x = cx - hw; x <= cx + hw; x++) { const u = (x - cx) / Math.max(1, rx); P.X(x, cy + dy, u > .35 ? L : u < -.5 ? D : B); } } };
  P.R(0, G - 3, NIK_W, 4, C.pav); P.R(0, G - 3, NIK_W, 1, '#f0e8d4'); for (let x = 2; x < NIK_W; x += 6) P.X(x, G - 1, '#cfc4aa');
  // 0) brežuljak u daljini: maslinici, zidine koje opasuju grad i Kasijev obelisk (Beštaš) na vrhu
  { const D = c => mix(c, '#d6dcd8', .38), hc = x => { const b = G - 22 - 36 * Math.exp(-(((x - 250) / 70) ** 2)) - Math.sin(x * .08) * 1.5; return Math.round(x > 296 ? b + (G - 4 - b) * ((x - 296) / 24) ** 1.5 : b); };
    for (let x = 100; x < NIK_W; x++) { const t = hc(x); for (let y = t; y < G - 3; y++) P.X(x, y, D(y === t ? '#c4c08a' : hsh(x * 3, y) < .2 ? '#9a9a68' : '#b0ac78')); }
    for (let y = G - 56; y < G - 8; y += 5) for (let x = 104; x < NIK_W; x += 6) { const cx = x + Math.floor(hsh(x, y) * 4), cy = y + Math.floor(hsh(y, x) * 3); if (cy < hc(cx) + 2 || hsh(cx, cy * 3) > .5) continue; P.E(cx, cy, 2, 1, D('#6a7a4a')); P.X(cx + 1, cy - 1, D('#8a9a5a')); }
    for (let x = 120; x < 300; x += 2) { const y = Math.max(hc(x) + 6, G - 26); P.R(x, y, 2, 3, D('#d8ccb0')); if (x % 4 === 0) P.R(x, y - 2, 2, 2, D('#e8dec6')); }
    for (const x of [150, 206, 270]) { const y = Math.max(hc(x) + 6, G - 26); P.R(x, y - 8, 6, 11, D('#d8ccb0')); for (let k = x; k < x + 6; k += 2) P.X(k, y - 9, D('#e8dec6')); }
    const ob = 252, ot = hc(ob); P.R(ob - 3, ot - 6, 8, 6, D('#d8d0c0')); P.T([[ob - 1, ot - 6], [ob, ot - 30], [ob + 2, ot - 30], [ob + 3, ot - 6]], D('#e2dac8')); P.T([[ob, ot - 30], [ob + 1, ot - 34], [ob + 2, ot - 30]], D('#e2dac8')); P.R(ob + 2, ot - 28, 1, 22, D('#c8c0ac')); }
  // 1) zidine, kule i Carigradska vrata
  pojas(0, G - 44, 112, 41, 1); zupci(0, 112, G - 44, C.st); P.R(0, G - 44, 112, 1, C.stL);
  for (const cx of [24, 80]) { for (let x = cx - 10; x <= cx + 10; x++) { const u = (x - cx) / 10, c = u > .4 ? C.stL : u < -.5 ? C.stD : C.st, b = u > .4 ? C.brL : u < -.5 ? C.brD : C.br; for (let y = G - 62; y < G - 3; y++) P.X(x, y, (G - y) % 8 < 2 ? b : (G - y) % 3 === 0 ? shade(c, -.07) : c); }
    P.R(cx - 11, G - 64, 23, 2, C.stL); zupci(cx - 11, cx + 12, G - 64, C.st, 3); P.R(cx, G - 50, 1, 5, C.win); P.R(cx - 4, G - 30, 1, 4, C.win); P.R(cx + 4, G - 30, 1, 4, C.win); }
  P.E(24, G - 68, 5, 2, '#8a6a42'); for (let x = 19; x < 30; x += 2) P.X(x, G - 69, '#6a4a2a'); P.E(23, G - 73, 3, 2, '#ffffff'); P.R(20, G - 73, 4, 1, '#2a2a2a'); P.R(25, G - 79, 1, 5, '#ffffff'); P.R(25, G - 80, 2, 1, '#ffffff'); P.L(27, G - 80, 29, G - 79, '#e04a2a'); P.X(26, G - 80, '#2a2a2a'); P.R(23, G - 71, 1, 2, '#e04a2a');
  P.R(38, G - 40, 28, 37, C.mar); P.R(38, G - 40, 1, 37, C.marD); P.R(65, G - 40, 1, 37, '#ffffff'); otv(44, G - 28, 16, 25, C.dark); P.O(52, G - 28, 8, 5, '#ffffff', true); P.R(37, G - 42, 30, 2, '#ffffff'); P.R(37, G - 40, 30, 1, C.marD);
  P.R(40, G - 38, 24, 4, '#e2ddd2'); for (let x = 42; x < 62; x += 2) P.X(x, G - 36, C.marD); for (const x of [41, 61]) { P.E(x, G - 30, 2, 2, '#d8d2c6'); P.X(x - 1, G - 31, C.marD); P.X(x + 1, G - 31, C.marD); P.X(x, G - 29, C.marD); }
  P.R(88, G - 30, 18, 9, '#f2ead6'); P.R(88, G - 30, 18, 1, '#ffffff'); P.R(88, G - 22, 18, 1, C.stDD); P.txt(90, G - 28, '325.', '#5a3a26');
  // 2) Aja Sofija u Nikeji s minaretom
  pojas(118, G - 38, 58, 35, 3); P.T([[116, G - 38], [147, G - 54], [178, G - 38]], C.roof); P.L(147, G - 54, 178, G - 38, shade(C.roof, .18)); for (let y = G - 51; y < G - 38; y += 3) { const hw = Math.round((y - (G - 54)) * 31 / 16); P.R(147 - hw, y, hw * 2, 1, shade(C.roof, -.1)); }
  for (const x of [124, 134, 156, 166]) otv(x, G - 30, 4, 10); otv(143, G - 32, 8, 14); P.R(144, G - 16, 6, 13, '#6a4a30'); P.E(147, G - 16, 3, 2, '#6a4a30', true); P.R(118, G - 38, 58, 1, C.stL);
  for (let x = 176; x <= 186; x++) { const u = (x - 176) / 10; for (let y = G - 30; y < G - 3; y++) P.X(x, y, (G - y) % 8 < 2 ? C.br : u > .5 ? C.stL : C.st); } P.T([[175, G - 30], [176, G - 36], [187, G - 30]], C.roof); P.R(180, G - 24, 2, 6, C.win);
  P.R(147, G - 61, 1, 7, C.gold); P.R(145, G - 59, 5, 1, C.gold);
  // 3) ruševine crkve Uznesenja (Koimesis) s napola urušenom apsidom, stup, mozaik u podu, ploča s početkom Vjerovanja, maslina
  maslinaF(P, 186, G - 3, 1.1);
  { const pj = (x, y, w, h) => { kamenZid(P, x, y, w, h, C.st, x); for (let yy = y + 4; yy < y + h; yy += 6) { P.R(x, yy, w, 1, C.br); P.R(x, yy + 1, w, 1, C.brL); } };
    pj(194, G - 30, 8, 27); for (let x = 194; x < 202; x++) if (hsh(x, 2) < .5) P.X(x, G - 31, C.st); P.R(196, G - 22, 2, 6, C.win);
    for (let x = 208; x <= 240; x++) { const u = (x - 224) / 16, c = u > .4 ? C.stL : u < -.5 ? C.stD : C.st, top = G - 34 - Math.round(hsh(x, 5) * 3) + (x > 230 ? Math.round((x - 230) * 1.2) : 0); for (let y = top; y < G - 3; y++) P.X(x, y, (G - y) % 6 < 2 ? (u > .4 ? C.brL : C.br) : c); }
    for (let x = 210; x <= 230; x++) { const u = (x - 224) / 14, h = Math.round(12 * Math.sqrt(Math.max(0, 1 - u * u))); for (let y = G - 34 - h; y < G - 34; y++) P.X(x, y, x > 226 ? C.stL : C.st); P.X(x, G - 34 - h, C.br); if (hsh(x, 9) < .2) P.X(x, G - 35 - h, '#7a9a52'); }
    otv(217, G - 26, 3, 10, C.dark); otv(226, G - 26, 3, 10, C.dark); P.lit(218, G - 31, 1, 2, C.gold); P.X(221, G - 31, '#2f5fb0');
    stupF(P, 203, G - 3, 26, C.mar); P.R(201, G - 30, 9, 3, C.mar); P.R(201, G - 30, 9, 1, '#ffffff');
    for (let x = 206; x < 242; x += 2) P.X(x, G - 4, ['#c8302a', '#2f5fb0', '#e2b84a', '#f0ece4'][(x >> 1) % 4]);
    P.R(190, G - 15, 38, 12, '#ece4cc'); P.R(190, G - 15, 38, 1, '#fbf6e8'); P.R(190, G - 4, 38, 1, C.stDD); P.R(190, G - 15, 1, 12, C.stD); P.R(227, G - 15, 1, 12, '#ffffff'); P.txt(193, G - 12, 'VJERUJEM', '#6a4a2a'); }
  // 4) radionica iznikske keramike
  for (let y = G - 26; y < G - 3; y++) { const hw = Math.round(12 * Math.sqrt(Math.max(0, 1 - ((y - (G - 3)) / 23) ** 2))); for (let x = 252 - hw; x <= 252 + hw; x++) P.X(x, y, (y % 3 === 0 || (x + (y / 3 | 0) * 3) % 6 === 0) ? C.brD : x > 256 ? C.brL : C.br); }
  P.R(248, G - 10, 8, 7, '#3a1a10'); P.lit(249, G - 8, 6, 4, '#f0a030'); P.X(251, G - 9, '#f8e080'); P.X(253, G - 7, '#e04020'); P.R(251, G - 30, 3, 4, C.brD); P.smoke(252, G - 32);
  P.R(266, G - 34, 1, 31, '#6a4a2a'); P.R(288, G - 34, 1, 31, '#6a4a2a'); for (const y of [G - 32, G - 21, G - 10]) P.R(266, y + 8, 23, 1, '#8a6a48');
  for (const [y, n] of [[G - 28, 0], [G - 17, 1], [G - 6, 2]]) for (let k = 0; k < 3; k++) { const cx = 271 + k * 7; P.E(cx, y, 3, 3, '#f6f4f0'); P.O(cx, y, 3, 3, C.blue); P.X(cx, y, (k + n) % 2 ? '#c8302a' : C.blue); P.X(cx - 1, y - 1, C.tile); P.X(cx + 1, y + 1, C.tile); }
  // 5) jezero s trskom, čamcem i potonulom bazilikom
  P.R(292, G - 10, NIK_W - 292, 11, C.lake); for (let x = 292; x < NIK_W; x++) { if (hsh(x, 5) < .3) P.X(x, G - 10, C.lakeL); if (hsh(x, 6) < .2) P.X(x, G - 6, C.lakeL); }
  P.R(298, G - 4, 18, 1, C.lakeD); P.R(298, G - 7, 1, 4, C.lakeD); P.R(315, G - 7, 1, 4, C.lakeD); P.R(304, G - 6, 1, 3, C.lakeD); P.R(309, G - 6, 1, 3, C.lakeD); P.E(316, G - 5, 2, 2, C.lakeD);
  for (let x = 290; x < 298; x += 2) { P.L(x, G - 9, x + (x % 4 ? 1 : -1), G - 18 - (x % 3), '#7a8a4a'); P.R(x, G - 18 - (x % 3), 1, 3, '#8a5a32'); }
  P.T([[300, G - 13], [318, G - 13], [316, G - 10], [302, G - 10]], '#7a5a3a'); P.R(302, G - 12, 14, 1, '#a8784a');
}

/* ===== EFEZ U FINIM PIKSELIMA =====
   Veliko kazalište usječeno u brijeg (redovi sjedala, stube, dijazoma, pozornica), Mramorna cesta sa stupovima,
   Celzijeva knjižnica (dva kata parova stupova, kipovi četiri vrline, zabati, stube), Hadrijanov hram s lukom,
   jedini Artemidin stup sa rodom u gnijezdu iznad močvare, i Kuća Majke Božje na brdu među maslinama i borovima,
   sa zidom želja i izvorom. */
const EFE_W = 340, EFE_H = 170;
function efezScena(P) {
  const G = EFE_H - 1, C = { st: '#e2d6bc', stL: '#f0e6d0', stD: '#c4b698', stDD: '#a09274', mar: '#efe9de', marL: '#ffffff', marD: '#cbc3b2', roof: '#b85a3a', win: '#3e3428', dark: '#4e3e32', gold: '#e2b84a',
    hill: '#a8a06a', hillL: '#c4bc84', hillD: '#88824e', pav: '#e6dcc6' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const TR = [['#4f6a3c', '#6f8a4e', '#94ac6e'], ['#3f5f34', '#5a7a44', '#7e9a5a']];
  P.R(0, G - 3, EFE_W, 4, C.pav); P.R(0, G - 3, EFE_W, 1, '#f6eedc'); for (let x = 2; x < EFE_W; x += 6) P.X(x, G - 1, '#d4c8ae');
  // 0) brdo Ajasuluk u daljini: maslinici, ruševine bazilike sv. Ivana i tvrđava na vrhu
  { const D = c => mix(c, '#d6dcd8', .4), hc = x => { const b = G - 36 - 26 * Math.exp(-(((x - 238) / 40) ** 2)) - Math.sin(x * .09) * 2; return Math.round(x > 300 ? b + (G - 4 - b) * Math.min(1, ((x - 300) / 20) ** 1.5) : b); };
    for (let x = 110; x < 320; x++) { const t = hc(x); for (let y = t; y < G - 3; y++) P.X(x, y, D(y === t ? '#c4bc84' : hsh(x * 3, y) < .2 ? '#98905c' : '#b0a870')); }
    for (let y = G - 60; y < G - 8; y += 5) for (let x = 112; x < 300; x += 6) { const cx = x + Math.floor(hsh(x, y) * 4), cy = y + Math.floor(hsh(y, x) * 3); if (cy < hc(cx) + 2 || hsh(cx, cy * 3) > .5) continue; P.E(cx, cy, 2, 1, D('#6a7a4a')); P.X(cx + 1, cy - 1, D('#8a9a5a')); }
    for (let x = 222; x < 256; x += 2) { const y = hc(x) - 6; P.R(x, y, 2, 7, D('#d8ccb0')); if (x % 4 === 0) P.R(x, y - 2, 2, 2, D('#e8dec6')); }
    for (const x of [222, 236, 252]) { const y = hc(x) - 14; P.R(x, y, 6, 15, D('#d8ccb0')); for (let k = x; k < x + 6; k += 2) P.X(k, y - 1, D('#e8dec6')); P.X(x + 3, y + 5, D('#6a5a4a')); }
    for (let k = 0; k < 4; k++) { const x = 200 + k * 6, y = hc(x) - 10; P.R(x, y, 2, 10, D('#e8e0d0')); if (k < 3) { P.E(x + 3, y, 3, 2, D('#e8e0d0'), true); P.E(x + 3, y, 1, 1, D('#b0a870'), true); } } }
  // 1) brijeg i Veliko kazalište
  const crest = x => x > 112 ? G + 1 : Math.min(G, Math.round(x < 24 ? G - Math.pow(x / 24, .8) * 78 : x > 100 ? G - 78 + (x - 100) * 4 : G - 80 + Math.round(Math.sin(x * .07) * 2)) + Math.round(hsh(x, 3) * 2));
  for (let x = 0; x <= 112; x++) { const t = crest(x); for (let y = t; y <= G; y++) P.X(x, y, y === t ? C.hillL : hsh(x * 3, y) < .22 ? C.hillD : C.hill); }
  for (const [x, y] of [[8, G - 24], [16, G - 50], [106, G - 64], [102, G - 72]]) jastuk(P, x, y, 3, TR[0]);
  { const cx = 58, R = 40; for (let x = cx - R; x <= cx + R; x++) { const u = (x - cx) / R, sq = Math.sqrt(Math.max(0, 1 - u * u)), top = G - 58 - Math.round(12 * sq), bot = G - 14 - Math.round(4 * sq);
      for (let y = top; y < bot; y++) { const k = y - top, r = k % 3; let c = r === 0 ? C.stD : r === 1 ? C.stL : C.st; if (Math.abs(k - Math.round((bot - top) * .45)) <= 1) c = C.stL; P.X(x, y, c); }
      if (hsh(x, 7) < .3) P.X(x, top, '#8a9a5a'); }
    for (const uu of [-.75, -.4, 0, .4, .75]) { const x0 = cx + Math.round(uu * R); for (let y = G - 66; y < G - 14; y++) { const sq = Math.sqrt(Math.max(0, 1 - uu * uu)); if (y >= G - 58 - Math.round(12 * sq) && y < G - 14 - Math.round(4 * sq)) { P.X(x0, y, C.stDD); if (y % 2) P.X(x0 + 1, y, C.stD); } } }
    P.E(cx, G - 12, 30, 4, '#e8dcc0'); P.R(cx - 30, G - 12, 61, 9, '#e8dcc0');
    kamenZid(P, 16, G - 22, 80, 19, C.st, 3); P.R(16, G - 22, 80, 1, C.stL); for (let x = 22; x < 92; x += 12) otv(x, G - 16, 5, 13, C.dark); for (const x of [20, 32, 44, 66, 78, 90]) { P.R(x, G - 34, 2, 12, C.mar); P.R(x - 1, G - 35, 4, 1, C.marL); } P.R(30, G - 36, 18, 2, C.mar); P.R(64, G - 36, 28, 2, C.mar); }
  // 2) Mramorna cesta sa stupovima
  for (let x = 114; x < 136;) { const w = 4 + Math.floor(hsh(x, 1) * 3); P.R(x, G - 5, w - 1, 3, ['#ece6da', '#e2dccc', '#f2ece0'][Math.floor(hsh(x, 2) * 3)]); P.R(x + w - 1, G - 5, 1, 3, C.marD); x += w; }
  stupF(P, 116, G - 5, 30, C.mar); P.R(113, G - 36, 13, 3, C.mar); P.R(113, G - 36, 13, 1, C.marL);
  P.R(125, G - 18, 13, 13, C.mar); P.R(125, G - 18, 13, 1, C.marL); P.R(125, G - 18, 1, 13, C.marD); P.L(127, G - 8, 130, G - 15, C.marD); P.L(127, G - 9, 129, G - 14, C.marD); P.L(136, G - 8, 133, G - 15, C.marD); P.R(131, G - 14, 2, 8, C.marD); P.X(131, G - 15, C.marD); P.O(131, G - 16, 1, 1, '#b8a888');
  // 3) Celzijeva knjižnica
  { const x0 = 138, x1 = 206, rc = 172;
    for (let k = 0; k < 3; k++) P.R(x0 - 2 + k * 2, G - 4 - k * 2, x1 - x0 + 4 - k * 4, 2, [C.marD, C.mar, C.marL][k]);
    P.R(x0 + 4, G - 72, x1 - x0 - 8, 64, '#d8ccb4'); for (let y = G - 70; y < G - 8; y += 4) P.R(x0 + 4, y, x1 - x0 - 8, 1, '#c8bca2');
    for (const [x, w, h] of [[rc - 5, 10, 18], [rc - 22, 7, 14], [rc + 15, 7, 14]]) { P.R(x, G - 8 - h, w, h, C.dark); P.R(x - 1, G - 9 - h, w + 2, 1, C.marL); P.R(x - 1, G - 8 - h, 1, h, C.mar); P.R(x + w, G - 8 - h, 1, h, C.mar); }
    for (const x of [x0 + 10, rc - 14, rc + 10, x1 - 16]) { P.R(x - 1, G - 31, 7, 3, C.mar); P.R(x, G - 26, 5, 13, '#c8bca2'); P.R(x + 1, G - 25, 3, 11, '#a89a7e'); P.R(x + 2, G - 24, 1, 1, '#efe6d6'); P.R(x + 1, G - 23, 3, 8, '#e8e0d0'); P.X(x + 2, G - 24, '#f6f0e4'); }
    const par = (x, y, h) => { for (const dx of [0, 4]) { P.R(x + dx, y, 3, h, C.mar); P.R(x + dx, y, 1, h, C.marD); P.R(x + dx - 1, y - 1, 5, 1, C.marL); } P.R(x - 1, y + h, 9, 2, C.marD); P.R(x - 1, y + h, 9, 1, C.mar); };
    for (const x of [x0 + 2, rc - 22, rc + 14, x1 - 10]) par(x, G - 38, 28); P.R(x0, G - 41, x1 - x0, 3, C.mar); P.R(x0, G - 41, x1 - x0, 1, C.marL); P.R(x0, G - 38, x1 - x0, 1, C.marD);
    for (const x of [x0 + 10, rc - 4, x1 - 18]) { par(x, G - 64, 20); otv(x + 2, G - 60, 4, 10, C.dark); }
    P.R(x0 + 4, G - 67, x1 - x0 - 8, 3, C.mar); P.R(x0 + 4, G - 67, x1 - x0 - 8, 1, C.marL);
    for (const [x, tri] of [[x0 + 9, true], [rc - 5, false], [x1 - 19, true]]) { if (tri) P.T([[x - 1, G - 67], [x + 5, G - 73], [x + 11, G - 67]], C.mar); else { P.E(x + 5, G - 67, 6, 5, C.mar, true); P.O(x + 5, G - 67, 6, 5, C.marD, true); } }
    P.T([[x0 + 1, G - 41], [x0 + 7, G - 46], [x0 + 13, G - 41]], C.mar); P.T([[x1 - 13, G - 41], [x1 - 7, G - 46], [x1 - 1, G - 41]], C.mar); P.E(rc, G - 41, 7, 5, C.mar, true); P.O(rc, G - 41, 7, 5, C.marD, true); }
  // 4) Marijina crkva, gdje je sabor 431. Mariju nazvao Bogorodicom: zidovi, stojeći luk od opeke, stup, ploča 431., mačka na stubama knjižnice
  P.R(208, G - 6, 34, 3, C.stD); P.R(208, G - 6, 34, 1, C.st); kamenZid(P, 208, G - 28, 6, 22, C.st, 1); kamenZid(P, 236, G - 22, 6, 16, C.st, 2); P.X(209, G - 29, C.st); P.X(238, G - 23, C.st);
  for (const x of [214, 230]) { for (let y = G - 36; y < G - 6; y++) P.R(x, y, 4, 1, (G - y) % 3 === 0 ? '#8a4428' : x > 220 ? '#d07a52' : '#b8603a'); }
  for (let a = 0; a <= 32; a++) { const t = a / 32 * Math.PI, x = Math.round(224 - 8 * Math.cos(t)), y = Math.round(G - 36 - 7 * Math.sin(t)); P.R(x, y - 1, 2, 3, a % 3 === 0 ? '#8a4428' : '#b8603a'); }
  P.R(215, G - 30, 1, 3, C.gold); P.R(214, G - 29, 3, 1, C.gold); stupF(P, 221, G - 6, 12, C.mar, false); P.R(219, G - 16, 13, 8, '#f2ead6'); P.R(219, G - 16, 13, 1, '#ffffff'); P.txt(220, G - 14, '431.', '#5a3a26');
  P.E(198, G - 7, 3, 2, '#e8903a'); P.E(201, G - 10, 2, 2, '#e8903a'); P.X(200, G - 13, '#e8903a'); P.X(202, G - 13, '#e8903a'); P.X(202, G - 10, '#2a2a20'); P.L(195, G - 6, 194, G - 10, '#e8903a');
  // 5) Artemidin stup s rodom, močvara s trskom
  P.R(244, G - 8, 30, 6, '#6a9ab8'); for (let x = 244; x < 274; x++) if (hsh(x, 5) < .3) P.X(x, G - 8, '#9ac4dc'); for (let x = 242; x < 276; x += 3) { P.L(x, G - 6, x + (x % 2 ? 1 : -1), G - 16 - (x % 4), '#7a8a4a'); }
  for (let k = 0; k < 11; k++) { const y = G - 12 - k * 6, dx = Math.round((hsh(k, 3) - .5) * 2); P.R(256 + dx, y - 5, 6, 6, k % 2 ? C.mar : '#e2dccc'); P.R(256 + dx, y - 5, 1, 6, C.marD); P.R(256 + dx, y, 6, 1, C.marD); }
  P.R(254, G - 12, 10, 4, C.marD); P.R(255, G - 79, 8, 2, C.marD); P.E(259, G - 81, 6, 2, '#8a6a42'); for (let x = 253; x < 266; x += 2) P.X(x, G - 82 + (x % 3 ? 0 : 1), '#6a4a2a');
  P.E(258, G - 86, 3, 2, '#ffffff'); P.R(256, G - 86, 4, 1, '#2a2a2a'); P.R(261, G - 92, 1, 5, '#ffffff'); P.R(261, G - 93, 2, 2, '#ffffff'); P.L(263, G - 92, 266, G - 91, '#e04a2a'); P.X(262, G - 93, '#2a2a2a');
  // 6) brdo s Kućom Majke Božje, zidom želja i izvorom
  const crest2 = x => Math.min(G - 3, Math.round(x < 322 ? G - 10 - (x - 276) * 1.05 - Math.sin(x * .1) * 2 : G - 58 + (x - 322) * 3.1));
  for (let x = 276; x < EFE_W; x++) { const t = crest2(x); for (let y = t; y <= G - 3; y++) P.X(x, y, y === t ? C.hillL : hsh(x * 3, y) < .22 ? C.hillD : C.hill); }
  for (const [x, y, r] of [[284, G - 22, 4], [326, G - 50, 5], [334, G - 26, 4]]) jastuk(P, x, y, r, TR[1]); pinijaF(P, 318, G - 46, 34, 12);
  { const x = 296, b = G - 30; kamenZid(P, x, b - 18, 24, 18, '#d8ccb0', 9); P.R(x, b - 18, 1, 18, '#bcae8e'); crijep(P, x - 2, b - 23, 28, 2, C.roof); P.T([[x - 2, b - 19], [x + 12, b - 26], [x + 26, b - 19]], C.roof); P.R(x + 12, b - 31, 1, 5, C.gold); P.R(x + 10, b - 29, 5, 1, C.gold);
    P.R(x + 9, b - 12, 6, 12, '#6a4a30'); P.E(x + 12, b - 12, 3, 2, '#6a4a30', true); otv(x + 3, b - 13, 3, 6); otv(x + 19, b - 13, 3, 6); P.lit(x + 4, b - 10, 1, 2, '#f8d878'); }
  kamenZid(P, 278, G - 18, 14, 15, '#d8ccb0', 2); for (let k = 0; k < 14; k++) P.R(279 + Math.floor(hsh(k, 1) * 12), G - 17 + Math.floor(hsh(k, 2) * 12), 1, 2, k % 3 ? '#ffffff' : '#f0e8d0'); P.R(287, G - 8, 2, 2, '#b8a060'); P.R(288, G - 6, 1, 3, '#7ab4d8');
}

/* ===== MIRA U FINIM PIKSELIMA =====
   Litica s likijskim grobnicama uklesanim kao drvene kuće (grede, vrata, zabati), rimsko kazalište u podnožju s
   frizom maski, crkva sv. Nikole (kamen i opeka, trijem s lukovima i freskama, kupola, apsida), brončani kip sv. Nikole
   s vrećom darova i djetetom, kuća s tri vrećice zlata na prozoru (legenda o tri djevojke), naranča; u daljini
   akropola s ruševinama zidina i maslinici. */
const MIR_W = 296, MIR_H = 176;
function miraScena(P) {
  const G = MIR_H - 1, C = { rock: '#c8a878', rockL: '#dcc094', rockD: '#a8885a', rockDD: '#86683e', st: '#ddd0b4', stL: '#ece2ca', stD: '#c0b294', br: '#b8603a', brL: '#d07a52', roof: '#b85a3a', win: '#3e3428', dark: '#4e3e32', gold: '#e2b84a',
    bz: '#5a6e5e', bzL: '#7e968a', bzD: '#3e4e42', pav: '#e4dac4' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const D = c => mix(c, '#d6dcd8', .38);
  P.R(0, G - 3, MIR_W, 4, C.pav); P.R(0, G - 3, MIR_W, 1, '#f2ead6'); for (let x = 2; x < MIR_W; x += 6) P.X(x, G - 1, '#d0c4aa');
  // 0) akropola u daljini
  { const hc = x => { const b = G - 30 - 40 * Math.exp(-(((x - 214) / 48) ** 2)) - Math.sin(x * .08) * 2; return Math.round(x > 272 ? b + (G - 4 - b) * Math.min(1, ((x - 272) / 24) ** 1.5) : b); };
    for (let x = 126; x < MIR_W; x++) { const t = hc(x); for (let y = t; y < G - 3; y++) P.X(x, y, D(y === t ? '#d4b88a' : hsh(x * 3, y) < .2 ? '#a88c62' : '#c0a478')); }
    for (let y = G - 66; y < G - 8; y += 5) for (let x = 128; x < MIR_W; x += 6) { const cx = x + Math.floor(hsh(x, y) * 4), cy = y + Math.floor(hsh(y, x) * 3); if (cy < hc(cx) + 2 || hsh(cx, cy * 3) > .5) continue; P.E(cx, cy, 2, 1, D('#6a7a4a')); P.X(cx + 1, cy - 1, D('#8a9a5a')); }
    for (let x = 196; x < 236; x += 2) { const y = hc(x) - 5; if (hsh(x, 3) < .8) { P.R(x, y, 2, 6, D('#d8ccb0')); if (x % 4 === 0) P.R(x, y - 2, 2, 2, D('#e8dec6')); } } for (const x of [198, 226]) { const y = hc(x) - 12; P.R(x, y, 6, 12, D('#d8ccb0')); P.X(x + 2, y + 4, D('#6a5a4a')); } }
  // 1) litica s likijskim grobnicama
  const PTS = [[0, G - 14], [6, G - 50], [12, G - 88], [18, G - 110], [28, G - 120], [44, G - 124], [58, G - 128], [76, G - 124], [92, G - 126], [104, G - 116], [112, G - 102], [118, G - 78], [124, G - 50], [130, G - 20], [134, G - 3]];
  const crest = x => { for (let i = 0; i + 1 < PTS.length; i++) { const [ax, ay] = PTS[i], [bx, by] = PTS[i + 1]; if (x <= bx) return Math.round(ay + (by - ay) * (x - ax) / (bx - ax) + hsh(x, 4) * 3 - 1.5); } return G + 1; };
  for (let x = 0; x <= 134; x++) { const t = crest(x), lit = crest(x + 3) > crest(x - 3); for (let y = t; y <= G - 3; y++) { const s = (y + (x >> 2)) % 7; P.X(x, y, y === t ? C.rockL : s === 0 ? C.rockD : lit ? (hsh(x, y) < .2 ? C.rockL : C.rock) : (hsh(x, y) < .15 ? C.rock : shade(C.rock, -.06))); } }
  for (let y = G - 118; y < G - 50; y += 7) for (let x = 4; x < 130; x += 7) { const cx = x + Math.floor(hsh(x, y) * 5), cy = y + Math.floor(hsh(y, x) * 4); if (cy < crest(cx) + 3 || hsh(cx * 3, cy) > .3) continue; jastuk(P, cx, cy, 1 + Math.floor(hsh(cx, cy) * 2), ['#4f6a34', '#6f8a44', '#94ac5e']); }
  const grob = (x, y, w, h, ped) => { P.R(x - 1, y - 1, w + 2, h + 2, C.rockDD); P.R(x, y, w, h, C.rockL); P.R(x, y + 3, w, 1, C.rockD); P.R(x, y + h - 3, w, 1, C.rockD); P.R(x + 2, y + 3, 1, h - 6, C.rockD); P.R(x + w - 3, y + 3, 1, h - 6, C.rockD);
    for (let k = x + 1; k < x + w - 1; k += 3) P.X(k, y + 1, C.rockD); const dx = x + Math.floor(w / 2) - 2; P.R(dx, y + 5, 4, h - 9, '#5a4030'); P.R(dx + 1, y + 6, 2, 2, '#7a5a40');
    if (ped) { P.T([[x - 1, y], [x + w / 2, y - 6], [x + w + 1, y]], C.rockL); P.L(x - 1, y, x + w / 2, y - 6, C.rockDD); P.L(x + w / 2, y - 6, x + w + 1, y, C.rockD); } };
  for (const [ax, ay, bx, by] of [[8, G - 40, 24, G - 62], [24, G - 62, 12, G - 84], [12, G - 84, 32, G - 100], [32, G - 100, 50, G - 112]]) { const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let k = 0; k <= n; k += 2) P.R(Math.round(ax + (bx - ax) * k / n), Math.round(ay + (by - ay) * k / n), 2, 1, C.rockL); }
  for (const x of [48, 86]) { const t = crest(x); P.R(x, t - 8, 1, 8, '#6a4a30'); jastuk(P, x, t - 10, 4, ['#2f4a2a', '#46663a', '#6a8a4e']); jastuk(P, x + 3, t - 9, 3, ['#2f4a2a', '#46663a', '#6a8a4e']); }
  for (const [x, y] of [[28, G - 88], [100, G - 64]]) { P.R(x, y - 4, 6, 3, '#e8e0d0'); P.R(x + 5, y - 7, 2, 3, '#e8e0d0'); P.L(x + 6, y - 8, x + 4, y - 10, '#5a4a3a'); for (const dx of [0, 2, 4, 5]) P.R(x + dx, y - 1, 1, 2, '#5a4a3a'); P.X(x + 2, y - 3, '#8a6a48'); }
  for (const [x, y, w, h, p] of [[18, G - 80, 10, 12, 1], [34, G - 104, 12, 14, 1], [52, G - 98, 12, 14, 0], [70, G - 108, 12, 13, 1], [88, G - 94, 11, 12, 0], [104, G - 80, 10, 12, 1], [60, G - 76, 9, 10, 0], [82, G - 72, 9, 10, 1]]) grob(x, y, w, h, p);
  // 2) rimsko kazalište s maskama
  { const cx = 70, R = 42; for (let x = cx - R; x <= cx + R; x++) { const u = (x - cx) / R, sq = Math.sqrt(Math.max(0, 1 - u * u)), top = G - 46 - Math.round(8 * sq), bot = G - 16 - Math.round(3 * sq); for (let y = top; y < bot; y++) { const r = (y - top) % 3; P.X(x, y, r === 0 ? C.stD : r === 1 ? C.stL : C.st); } }
    for (const uu of [-.6, 0, .6]) { const x0 = cx + Math.round(uu * R); for (let y = G - 54; y < G - 16; y++) if (y >= G - 46 - Math.round(8 * Math.sqrt(1 - uu * uu))) P.X(x0, y, C.stD); }
    kamenZid(P, 30, G - 20, 80, 17, C.st, 3); P.R(30, G - 20, 80, 1, C.stL); for (let x = 36; x < 106; x += 14) otv(x, G - 14, 6, 11, C.dark);
    for (let x = 33; x < 108; x += 8) { P.R(x, G - 26, 5, 5, '#e8dcc0'); P.X(x + 1, G - 25, C.dark); P.X(x + 3, G - 25, C.dark); P.R(x + 1, G - 23, 3, 1, C.dark); P.X(x + 2, G - 24, C.stD); } P.R(30, G - 27, 80, 1, C.stL); }
  for (const [x, f] of [[2, 0], [9, 1]]) { P.R(x, G - 9, 6, 6, '#e2d6bc'); P.R(x, G - 9, 6, 1, '#f2ead6'); P.X(x + 1, G - 7, C.dark); P.X(x + 4, G - 7, C.dark); P.R(x + 2, G - 5, 2, 1 + f, C.dark); }
  // likijski sarkofag sa šiljatim poklopcem i lavljim glavama
  { const x = 114, s1 = '#e2d6bc', s2 = '#c4b698'; P.R(x, G - 8, 18, 5, s2); P.R(x, G - 8, 18, 1, s1); kamenZid(P, x + 1, G - 20, 16, 12, s1, 4); P.R(x + 1, G - 20, 1, 12, s2); P.R(x + 4, G - 18, 4, 8, s2); P.R(x + 10, G - 18, 4, 8, s2);
    for (let y = G - 34; y < G - 20; y++) { const t = (y - (G - 34)) / 14, hw = Math.round(9 * Math.sqrt(t)); P.R(x + 9 - hw, y, hw * 2, 1, y % 3 === 0 ? s2 : s1); } P.R(x + 8, G - 35, 2, 2, s1); P.R(x, G - 21, 18, 1, s2);
    for (const dx of [3, 13]) { P.E(x + dx, G - 24, 1, 1, '#b8a888'); P.X(x + dx, G - 24, '#8a7a5a'); } }
  // 3) crkva sv. Nikole
  { kamenZid(P, 134, G - 70, 10, 50, C.st, 3); P.R(134, G - 70, 1, 50, C.stD); otv(136, G - 66, 6, 9, C.dark); P.E(139, G - 59, 1, 2, C.gold); P.R(133, G - 71, 12, 1, C.stL); P.T([[133, G - 71], [139, G - 79], [145, G - 71]], C.roof); P.R(139, G - 84, 1, 5, C.gold); P.R(137, G - 82, 5, 1, C.gold); }
  { const pj = (x, y, w, h, s) => { kamenZid(P, x, y, w, h, C.st, s); for (let yy = y + 4; yy < y + h; yy += 6) { P.R(x, yy, w, 1, C.br); P.R(x, yy + 1, w, 1, C.brL); } };
    pj(146, G - 46, 68, 20, 5); for (const x of [152, 168, 192, 206]) { otv(x, G - 42, 2, 8); otv(x + 3, G - 42, 2, 8); } crijep(P, 144, G - 51, 72, 2, C.roof);
    for (let x = 168; x <= 192; x++) { const u = (x - 180) / 12; for (let y = G - 58; y < G - 46; y++) P.X(x, y, (G - y) % 5 === 0 ? C.br : u > .4 ? C.stL : C.st); } for (const x of [172, 179, 186]) otv(x, G - 55, 2, 6);
    for (let dy = -10; dy <= 0; dy++) { const hw = Math.round(13 * Math.sqrt(Math.max(0, 1 - (dy * dy) / 110))); for (let x = 180 - hw; x <= 180 + hw; x++) P.X(x, G - 58 + dy, (dy % 3 === 0) ? shade(C.roof, -.12) : x > 184 ? shade(C.roof, .16) : C.roof); } P.R(180, G - 75, 1, 6, C.gold); P.R(178, G - 73, 5, 1, C.gold);
    pj(136, G - 26, 88, 23, 7); for (let k = 0; k < 5; k++) { const x = 140 + k * 17; otv(x, G - 20, 10, 17, C.dark); P.O(x + 5, G - 20, 5, 3, C.brL, true); if (k === 2) { P.lit(x + 3, G - 16, 4, 6, '#b8903a'); P.R(x + 4, G - 14, 2, 4, '#8a2a2a'); P.X(x + 4, G - 15, '#e8c8a0'); P.X(x + 5, G - 17, C.gold); } else if (k === 1) { P.R(x + 1, G - 8, 8, 5, '#ece6da'); P.R(x + 1, G - 8, 8, 1, '#ffffff'); P.R(x + 2, G - 6, 6, 1, '#c8c0b0'); P.X(x + 4, G - 5, '#c8c0b0'); } else if (k === 3) { for (const dx of [2, 4, 6]) { P.R(x + dx, G - 7, 1, 3, '#f4ecd8'); P.lit(x + dx, G - 8, 1, 1, '#f8d060'); } } else { P.X(x + 3, G - 12, '#8a3a3a'); P.X(x + 6, G - 14, '#3a4a7a'); } }
    P.E(150, G - 6, 3, 2, '#f0ece4'); P.E(153, G - 9, 2, 2, '#f0ece4'); P.X(152, G - 12, '#e8903a'); P.X(154, G - 12, '#f0ece4'); P.X(154, G - 9, '#2a2a20'); P.R(148, G - 7, 2, 2, '#e8903a'); P.L(147, G - 5, 146, G - 9, '#e8903a');
    for (let x = 222; x <= 230; x++) { const u = (x - 222) / 8; for (let y = G - 22; y < G - 3; y++) P.X(x, y, (G - y) % 6 < 2 ? C.br : u > .5 ? C.stL : C.st); } P.T([[221, G - 22], [222, G - 27], [231, G - 22]], C.roof); }
  // 4) brončani kip sv. Nikole s vrećom darova i djetetom (iza njega palma)
  palmaF(P, 252, G - 3, 44);
  { P.R(234, G - 16, 22, 13, C.stD); P.R(234, G - 16, 22, 1, C.stL); P.R(232, G - 4, 26, 1, C.st); P.txt(234, G - 12, 'NIKOLA', '#5a4a3a');
    P.T([[238, G - 16], [252, G - 16], [249, G - 42], [241, G - 42]], C.bz); P.T([[246, G - 16], [252, G - 16], [249, G - 42], [246, G - 42]], C.bzL); P.R(244, G - 40, 2, 22, C.bzD); P.R(241, G - 32, 8, 2, C.bzD);
    P.E(245, G - 46, 3, 4, C.bz); P.X(246, G - 47, C.bzL); P.T([[242, G - 45], [248, G - 45], [245, G - 38], [242, G - 41]], C.bzD); P.T([[241, G - 49], [245, G - 56], [249, G - 49]], C.bz); P.X(245, G - 53, C.gold);
    P.R(238, G - 58, 1, 42, C.bzD); P.O(239, G - 58, 2, 2, C.gold, true); P.X(241, G - 57, C.gold); P.L(241, G - 37, 239, G - 34, C.bz, 2); P.E(253, G - 38, 4, 5, C.bzD); P.X(252, G - 41, C.bzL); P.L(249, G - 40, 252, G - 43, C.bz);
    P.R(228, G - 16, 4, 8, '#c8303a'); P.E(230, G - 18, 2, 2, '#e8b890'); P.R(229, G - 20, 3, 1, '#6a4a2a'); P.L(232, G - 14, 236, G - 18, '#e8b890'); P.R(228, G - 8, 1, 5, '#3a3a5a'); P.R(231, G - 8, 1, 5, '#3a3a5a'); }
  // 5) naranča i kuća s tri vrećice zlata na prozoru
  P.R(264, G - 12, 2, 9, '#6a4a30'); for (const [dx, dy, r] of [[-5, -14, 5], [5, -15, 5], [0, -19, 6], [0, -12, 5]]) jastuk(P, 265 + dx, G + dy, r, ['#355e30', '#4f7a3c', '#78a052']); for (const [x, y] of [[260, G - 15], [269, G - 19], [265, G - 22], [270, G - 12], [262, G - 20]]) { P.R(x, y, 2, 2, '#f0902a'); P.X(x + 1, y, '#f8c060'); }
  kamenZid(P, 270, G - 26, 22, 23, '#f2ece0', 11); P.R(270, G - 26, 1, 23, '#d8d2c4'); crijep(P, 268, G - 32, 26, 3, C.roof); P.R(276, G - 12, 5, 9, '#5a3a26');
  P.lit(283, G - 22, 5, 5, C.win); P.R(282, G - 23, 7, 1, '#8a6a48'); P.R(282, G - 17, 7, 1, '#e8e0d0'); for (let k = 0; k < 3; k++) { P.R(282 + k * 2, G - 20, 2, 3, C.gold); P.X(282 + k * 2, G - 21, '#8a6a2a'); P.X(283 + k * 2, G - 19, '#f8e080'); }
  for (const [y, c] of [[G - 6, '#f0902a'], [G - 11, '#c8302a']]) { P.R(287, y, 9, 4, '#8a6a42'); P.R(287, y, 9, 1, '#aa8a5a'); for (let x = 288; x < 295; x += 2) { P.R(x, y - 2, 2, 2, c); P.X(x, y - 2, shade(c, .3)); } }
}

/* ===== PAFOS U FINIM PIKSELIMA =====
   Ruševine ranokršćanske bazilike s mozaicima i stupovima, Pavlov stup (gdje je, po predaji, Pavao bičevan), crkva
   Chrysopolitissa sa zvonikom i kupolom, Grobnice kraljeva uklesane u stijenu s dorskim stupovima i rogačem, lučka
   utvrda s ciparskom zastavom, pelikan na rivi, ribarski čamac i Afroditina stijena u moru; u daljini brežuljci s
   maslinicima i bijelim selom. */
const PAF_W = 260, PAF_H = 160;
function pafosScena(P) {
  const G = PAF_H - 1, C = { st: '#d8c8a8', stL: '#e8dcc0', stD: '#bcac8a', stDD: '#9a8a6a', mar: '#ece6da', gran: '#c8b0a8', rock: '#dccca4', rockL: '#ece0bc', rockD: '#b8a67e', roof: '#b85a3a', win: '#3e3428', dark: '#5a4a3a', gold: '#e2b84a',
    fort: '#d8c39a', fortL: '#e8d6b0', fortD: '#b8a27a', sea: '#3a8ab8', seaL: '#8ac4e0', seaD: '#2a6a98', pav: '#e6dcc4' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const zupci = (x0, x1, y, c, step = 4) => { for (let x = x0; x < x1; x += step) { P.R(x, y - 3, 2, 3, c); P.X(x + 1, y - 3, shade(c, .15)); } };
  const D = c => mix(c, '#d6dcd8', .38);
  P.R(0, G - 3, 214, 4, C.pav); P.R(0, G - 3, 214, 1, '#f2ead6'); for (let x = 2; x < 214; x += 6) P.X(x, G - 1, '#d0c4aa');
  // 0) brežuljci u daljini s maslinicima i bijelim selom
  { const hc = x => { const b = G - 28 - 22 * Math.exp(-(((x - 96) / 60) ** 2)) - Math.sin(x * .07) * 2; return Math.round(x > 200 ? b + (G - 4 - b) * Math.min(1, ((x - 200) / 20) ** 1.5) : b); };
    for (let x = 0; x < 222; x++) { const t = hc(x); for (let y = t; y < G - 3; y++) P.X(x, y, D(y === t ? '#d0c48e' : hsh(x * 3, y) < .2 ? '#a89c68' : '#bcb07c')); }
    for (let y = G - 48; y < G - 8; y += 5) for (let x = 2; x < 220; x += 6) { const cx = x + Math.floor(hsh(x, y) * 4), cy = y + Math.floor(hsh(y, x) * 3); if (cy < hc(cx) + 2 || hsh(cx, cy * 3) > .5) continue; P.E(cx, cy, 2, 1, D('#5a6a40')); P.X(cx + 1, cy - 1, D('#7a8a52')); }
    for (const [x, w, h] of [[110, 7, 5], [118, 6, 6], [125, 8, 4], [134, 6, 5]]) { const y = hc(x + 3) + 2; P.R(x, y - h, w, h, D('#f6f4ee')); P.X(x + 2, y - h + 2, D('#4a5a7a')); } { const y = hc(131) + 2; P.R(130, y - 12, 3, 7, D('#f6f4ee')); P.E(131, y - 12, 2, 2, D('#3d6fb3'), true); } }
  // 1) ruševine bazilike s mozaicima i Pavlov stup
  P.R(0, G - 6, 52, 3, C.stD); for (let x = 1; x < 51; x++) P.X(x, G - 5, ['#c8643c', '#e3b341', '#2f6fb3', '#f1e9d6', '#5d8a5a', '#f1e9d6'][(x * 7 + (x >> 2)) % 6]); P.R(0, G - 6, 52, 1, C.stL);
  [[3, 14, 1], [11, 8, 0], [35, 18, 1], [43, 10, 0]].forEach(([x, h, k], i) => stupF(P, x, G - 6, h, i % 2 ? C.gran : C.mar, !!k));
  stupF(P, 22, G - 6, 30, '#f2eee6', false);
  P.R(0, G - 12, 48, 2, '#8a6a48'); P.R(0, G - 12, 48, 1, '#aa8a5a'); for (let x = 2; x < 48; x += 8) P.R(x, G - 10, 1, 4, '#6a4a2a'); P.R(0, G - 17, 48, 1, '#8a6a48'); for (let x = 2; x < 48; x += 8) P.R(x, G - 17, 1, 5, '#8a6a48'); P.R(22, G - 36, 5, 1, '#e2ddd2'); P.R(19, G - 14, 11, 6, '#f2ead6'); P.R(19, G - 14, 11, 1, '#ffffff'); P.R(20, G - 12, 9, 1, '#9a9488'); P.R(20, G - 10, 7, 1, '#9a9488');
  // 2) crkva Chrysopolitissa
  kamenZid(P, 56, G - 30, 36, 27, C.st, 3); P.R(56, G - 30, 1, 27, C.stD); P.R(91, G - 30, 1, 27, C.stL); P.T([[54, G - 30], [74, G - 40], [94, G - 30]], C.roof); P.L(74, G - 40, 94, G - 30, shade(C.roof, .18));
  P.R(70, G - 46, 9, 7, C.st); P.E(74, G - 46, 5, 4, C.roof, true); P.E(75, G - 48, 2, 2, shade(C.roof, .18), true); P.R(74, G - 54, 1, 5, C.gold); P.R(72, G - 52, 5, 1, C.gold);
  P.R(70, G - 15, 8, 12, '#6a4a30'); P.E(74, G - 15, 4, 3, '#6a4a30', true); P.O(74, G - 15, 4, 3, C.stL, true); otv(61, G - 24, 3, 7); otv(85, G - 24, 3, 7);
  for (let k = 0; k < 14; k++) P.X(86 + Math.floor(hsh(k, 1) * 8), G - 28 + Math.floor(hsh(k, 2) * 22), hsh(k, 3) < .6 ? '#d8508a' : '#4f7a3c');
  kamenZid(P, 50, G - 48, 8, 45, C.st, 5); P.R(50, G - 48, 1, 45, C.stD); otv(52, G - 44, 4, 8, C.dark); P.E(54, G - 38, 1, 2, C.gold); P.T([[49, G - 48], [54, G - 53], [59, G - 48]], C.st); P.R(54, G - 57, 1, 4, C.gold);
  // 3) Grobnice kraljeva u stijeni, rogač
  { for (let x = 96; x < 152; x++) { const t = G - 40 + Math.round(hsh(x, 2) * 2) + (x < 100 ? (100 - x) * 6 : 0) + (x > 148 ? (x - 148) * 6 : 0); for (let y = Math.min(t, G - 4); y < G - 3; y++) P.X(x, y, y === t ? C.rockL : (y + (x >> 2)) % 6 === 0 ? C.rockD : C.rock); }
    P.R(104, G - 34, 42, 30, '#8a7a5a'); P.R(104, G - 34, 42, 3, C.rockL); for (let x = 105; x < 145; x += 4) { P.R(x, G - 33, 2, 2, C.rockD); } P.R(104, G - 31, 42, 1, C.rockD);
    for (let x = 106; x < 145; x += 6) { P.R(x, G - 30, 3, 24, C.rockL); P.R(x, G - 30, 1, 24, C.rockD); P.R(x - 1, G - 30, 5, 1, C.rockL); } P.R(104, G - 6, 42, 3, C.rockD); P.R(110, G - 22, 4, 8, '#3a2e22'); P.R(134, G - 22, 4, 8, '#3a2e22');
    for (let k = 0; k < 5; k++) P.R(97 + k, G - 8 + k, 6, 1, C.rockD);
    P.R(140, G - 52, 3, 13, '#5a4030'); for (const [dx, dy, r] of [[-6, -54, 6], [6, -55, 6], [0, -60, 6], [0, -52, 6]]) jastuk(P, 141 + dx, G + dy, r, ['#2f4a2a', '#46663a', '#6a8a4e']); for (const [x, y] of [[136, G - 50], [146, G - 52], [141, G - 56]]) P.R(x, y, 1, 3, '#5a3a20'); }
  // banana, palma, oboreni granitni stupovi Saranta Kolones
  P.R(97, G - 22, 2, 19, '#7a8a4a'); for (const [a, l] of [[-2.5, 12], [-1.9, 14], [-1.2, 13], [-.6, 11]]) { const ex = 98 + Math.round(Math.cos(a) * l), ey = G - 22 + Math.round(Math.sin(a) * l) + 4; P.L(98, G - 22, ex, ey, '#5f9a3e', 2); P.L(98, G - 23, ex, ey - 1, '#8ac25a'); } P.R(99, G - 16, 3, 4, '#c8b040'); P.X(100, G - 12, '#8a3a6a');
  for (const [x, y, w] of [[146, G - 6, 14], [150, G - 9, 10]]) { P.R(x, y, w, 3, '#9a9a96'); P.R(x, y, w, 1, '#b8b8b4'); P.E(x + w, y + 1, 1, 1, '#7a7a76'); }
  palmaF(P, 152, G - 3, 40);
  // 4) lučka utvrda s ciparskom zastavom
  kamenZid(P, 158, G - 46, 44, 43, C.fort, 7); P.R(158, G - 46, 1, 43, C.fortD); P.R(201, G - 46, 1, 43, C.fortL); zupci(158, 202, G - 46, C.fort); P.R(158, G - 46, 44, 1, C.fortL);
  kamenZid(P, 194, G - 56, 10, 12, C.fort, 8); zupci(194, 204, G - 56, C.fort, 3); P.R(198, G - 52, 1, 4, C.win);
  otv(174, G - 22, 12, 19, C.dark); P.O(180, G - 22, 6, 4, C.fortL, true); P.R(174, G - 8, 12, 2, '#8a6a42'); P.L(175, G - 22, 172, G - 8, '#4a4a4a'); P.L(185, G - 22, 188, G - 8, '#4a4a4a');
  for (const x of [164, 194]) P.R(x, G - 34, 1, 5, C.win); P.R(168, G - 40, 2, 4, C.win); P.R(190, G - 40, 2, 4, C.win);
  P.R(180, G - 64, 1, 18, '#6a4a2a'); P.R(181, G - 64, 11, 7, '#ffffff'); P.R(184, G - 63, 4, 2, '#d07a2a'); P.X(185, G - 61, '#d07a2a'); P.L(183, G - 59, 185, G - 58, '#4a7a3a'); P.L(189, G - 59, 187, G - 58, '#4a7a3a');
  // 5) more, riva s pelikanom, čamac i Afroditina stijena
  P.R(202, G - 9, PAF_W - 202, 10, C.sea); for (let x = 202; x < PAF_W; x++) { if (hsh(x, 5) < .3) P.X(x, G - 9, C.seaL); if (hsh(x, 6) < .22) P.X(x, G - 4, C.seaD); }
  for (let x = 236; x < 258; x++) { const t = G - 9 - Math.round(26 * Math.exp(-(((x - 247) / 6) ** 2)) + hsh(x, 3) * 2) - (x > 240 && x < 252 ? 4 : 0); for (let y = t; y < G - 8; y++) P.X(x, y, y === t ? '#f6f2e6' : x > 249 ? '#f0eadc' : (y + x) % 5 === 0 ? '#c8c0a8' : '#e2dac6'); }
  for (let x = 234; x < 260; x += 2) P.X(x, G - 9 - (x % 4 === 0 ? 1 : 0), '#ffffff');
  kamenZid(P, 202, G - 7, 18, 7, C.stL, 9); P.R(202, G - 7, 18, 1, '#fbf6ea'); for (let x = 213; x < 220; x++) for (let y = G - 10; y < G - 7; y++) if (hsh(x, y) < .7) P.X(x, y, (x + y) % 2 ? '#e8a030' : '#c87a28'); P.R(212, G - 9, 1, 2, '#6a4a2a');
  P.E(232, G - 6, 3, 2, '#6a7a4a'); P.X(231, G - 7, '#8a9a5a'); P.X(233, G - 7, '#4a5a3a'); P.X(235, G - 6, '#8a9a6a'); P.X(229, G - 5, '#8a9a6a'); P.X(235, G - 4, '#8a9a6a');
  for (const [x, y] of [[226, G - 36], [244, G - 46], [214, G - 52]]) { P.X(x - 2, y - 1, '#f8f8f8'); P.X(x - 1, y, '#f8f8f8'); P.X(x, y, '#d8d8d8'); P.X(x + 1, y, '#f8f8f8'); P.X(x + 2, y - 1, '#f8f8f8'); }
  P.E(208, G - 13, 4, 3, '#fbfbf8'); P.R(205, G - 13, 3, 2, '#e8e8e4'); P.R(211, G - 21, 1, 7, '#fbfbf8'); P.R(211, G - 22, 2, 2, '#fbfbf8'); P.R(213, G - 21, 5, 1, '#f0b040'); P.R(213, G - 20, 4, 2, '#f0c868'); P.X(212, G - 22, '#2a2a2a'); P.R(207, G - 10, 1, 3, '#f0b040'); P.R(209, G - 10, 1, 3, '#f0b040');
  P.T([[220, G - 12], [234, G - 12], [232, G - 8], [222, G - 8]], '#f4f4f0'); P.R(222, G - 11, 11, 1, '#2f6fb3'); P.R(222, G - 10, 11, 1, '#c8583a'); P.R(227, G - 22, 1, 10, '#6a4a2a'); P.L(224, G - 13, 231, G - 21, '#8a7a5a');
}

/* ===== JAFA U FINIM PIKSELIMA =====
   More s Joninim brodom i repom kita, Andromedine stijene, luka sa svjetionikom i mrežama, kuća Šimuna kožara s
   Petrom koji moli na krovu i viđenjem plahte s neba (Dj 10), kože koje se suše, stari grad na brijegu s kućama,
   lukovima i kupolama, crkva sv. Petra s visokim zvonikom, toranj sa satom, palma, viseća naranča i sanduci jafskih
   naranči; u daljini nasadi naranči. */
const JAF_W = 330, JAF_H = 180;
function jafaScena(P) {
  const G = JAF_H - 1, C = { st: '#e6cf9f', stL: '#f2e0b8', stD: '#ccb27e', stDD: '#a88e5e', roof: '#c8603a', win: '#3e3428', dark: '#4e3e32', gold: '#e2b84a', sea: '#3a8ab8', seaL: '#8ac4e0', seaD: '#2a6a98',
    och: '#d8905a', ochL: '#e8aa78', ochD: '#b87040', wt: '#f2ece0', pav: '#e6dcc4' };
  const otv = (x, y, w, h, c = C.win) => { P.R(x, y, w, h, c); P.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const D = c => mix(c, '#d6dcd8', .38);
  const kuca = (x, by, w, h, wall, dome) => { const t = by - h; kamenZid(P, x, t, w, h, wall, x); P.R(x, t, 1, h, shade(wall, -.1)); P.R(x - 1, t - 2, w + 2, 2, shade(wall, .1)); for (let k = x + 3; k + 3 < x + w; k += 6) { P.lit(k, t + 4, 3, 4, C.win); P.E(k + 1, t + 4, 1, 1, C.win, true); } if (dome) { P.E(x + Math.floor(w / 2), t - 2, 4, 4, shade(wall, .12), true); P.X(x + Math.floor(w / 2) + 1, t - 5, '#ffffff'); } };
  P.R(68, G - 3, JAF_W - 68, 4, C.pav); P.R(68, G - 3, JAF_W - 68, 1, '#f4ecd8'); for (let x = 70; x < JAF_W; x += 6) P.X(x, G - 1, '#d4c8ae');
  // 0) nasadi naranči u daljini
  { const hc = x => { const b = G - 24 - 12 * Math.exp(-(((x - 290) / 46) ** 2)) - Math.sin(x * .09) * 1.5; return Math.round(x > 316 ? b + (G - 4 - b) * Math.min(1, ((x - 316) / 14) ** 1.5) : x < 256 ? b + (G - 4 - b) * Math.min(1, ((256 - x) / 18) ** 1.5) : b); };
    for (let x = 238; x < JAF_W; x++) { const t = hc(x); for (let y = t; y < G - 3; y++) P.X(x, y, D(y === t ? '#c8c08a' : hsh(x * 3, y) < .2 ? '#a49c68' : '#b4ac78')); }
    for (let y = G - 34; y < G - 6; y += 6) for (let x = 240; x < JAF_W; x += 7) { const cx = x + Math.floor(hsh(x, y) * 5), cy = y + Math.floor(hsh(y, x) * 4); if (cy < hc(cx) + 3 || hsh(cx, cy * 3) > .45) continue; jastuk(P, cx, cy, 2, [D('#4f6a3a'), D('#6a8a4a'), D('#8aa862')]); if (hsh(cx, cy) < .5) P.X(cx + 1, cy - 1, D('#f0902a')); } }
  // 1) more, kit, Andromedine stijene i Jonin brod
  P.R(0, G - 12, 70, 13, C.sea); for (let x = 0; x < 70; x++) { if (hsh(x, 5) < .3) P.X(x, G - 12, C.seaL); if (hsh(x, 6) < .22) P.X(x, G - 7, C.seaL); if (hsh(x, 7) < .25) P.X(x, G - 3, C.seaD); }
  P.T([[8, G - 12], [5, G - 22], [10, G - 18], [11, G - 12]], '#4a5a6a'); P.T([[11, G - 12], [12, G - 18], [17, G - 22], [14, G - 12]], '#5a6a7a'); for (const [x, y] of [[3, G - 25], [6, G - 27], [16, G - 26], [19, G - 24], [11, G - 28]]) P.X(x, y, '#d8f0fc');
  for (const [x, w, h] of [[22, 7, 10], [28, 6, 6], [33, 5, 8]]) { P.E(x + w / 2, G - 12, w / 2, h, '#6a6258', true); P.E(x + w / 2 + 1, G - 13, 1, h - 2, '#8a8278', true); P.X(x, G - 12, '#ffffff'); }
  P.T([[38, G - 18], [64, G - 18], [60, G - 12], [42, G - 12]], '#8a5a32'); P.R(42, G - 17, 20, 1, '#aa7a4a'); P.L(38, G - 18, 35, G - 24, '#6a4022', 2); P.L(64, G - 18, 67, G - 23, '#6a4022', 2); P.X(34, G - 25, '#6a4022');
  for (let x = 44; x < 60; x += 4) P.L(x, G - 15, x - 2, G - 9, '#5a3a20'); P.R(51, G - 44, 1, 26, '#5a3a20'); P.R(43, G - 42, 17, 1, '#5a3a20'); for (let k = 0; k < 6; k++) P.R(44, G - 41 + k * 3, 15, 3, k % 2 ? '#e8dcc0' : '#c85a3a'); P.R(45, G - 23, 13, 1, '#5a3a20');
  // 2) luka: svjetionik, mreže
  kamenZid(P, 68, G - 7, 44, 7, C.stL, 3); P.R(68, G - 7, 44, 1, '#fbf4e2');
  kamenZid(P, 74, G - 44, 12, 37, C.st, 5); P.R(74, G - 44, 1, 37, C.stD); P.R(85, G - 44, 1, 37, C.stL); P.R(72, G - 45, 16, 2, C.stL); P.R(76, G - 53, 8, 8, C.wt); P.lit(77, G - 51, 6, 4, '#f8e080'); P.T([[75, G - 53], [80, G - 58], [85, G - 53]], '#4a7a5a'); P.R(80, G - 61, 1, 3, '#2a2a2a');
  for (const y of [G - 30, G - 18]) P.R(79, y, 2, 4, C.win); for (let x = 94; x < 104; x++) for (let y = G - 10; y < G - 7; y++) if (hsh(x, y) < .7) P.X(x, y, (x + y) % 2 ? '#3a6a8a' : '#2a5a7a'); P.R(90, G - 10, 2, 3, '#4a4a4a');
  // 3) kuća Šimuna kožara: Petar moli na krovu, plahta s neba, kože na užetu
  kamenZid(P, 104, G - 30, 26, 23, C.st, 7); P.R(104, G - 30, 1, 23, C.stD); P.R(103, G - 32, 28, 2, C.stL); otv(114, G - 17, 6, 10, '#5a3a26'); P.lit(108, G - 24, 3, 4, C.win); P.lit(124, G - 24, 3, 4, C.win);
  for (let k = 0; k < 6; k++) P.R(130 - k, G - 9 - k * 4, 4, 4, k % 2 ? C.stD : C.st);
  P.R(118, G - 37, 4, 5, '#3d6fa8'); P.R(118, G - 37, 4, 1, '#5a8ac8'); P.E(120, G - 40, 2, 2, '#e8b890'); P.R(119, G - 42, 3, 1, '#d8d8d8'); P.L(122, G - 38, 124, G - 42, '#e8b890'); P.O(120, G - 40, 3, 3, C.gold);
  P.T([[106, G - 58], [126, G - 58], [123, G - 50], [109, G - 50]], '#fbf8f0'); jastuk(P, 110, G - 74, 4, ['#dfe6ee', '#eef3f8', '#ffffff']); jastuk(P, 122, G - 74, 4, ['#dfe6ee', '#eef3f8', '#ffffff']); jastuk(P, 116, G - 77, 5, ['#dfe6ee', '#eef3f8', '#ffffff']); P.X(116, G - 80, '#fff6c0'); P.L(106, G - 58, 113, G - 73, '#e8e0d0'); P.L(126, G - 58, 119, G - 73, '#e8e0d0'); P.L(109, G - 50, 114, G - 73, '#f0ead8'); P.L(123, G - 50, 118, G - 73, '#f0ead8');
  for (const [x, c] of [[110, '#8a6a48'], [114, '#e8e0d0'], [118, '#5a4a3a'], [121, '#c8a060']]) { P.R(x, G - 55, 2, 1, c); P.X(x, G - 56, c); }
  P.L(132, G - 26, 140, G - 28, '#6a4a2a'); for (const x of [134, 137]) { P.R(x, G - 27, 2, 4, '#9a6a3a'); P.X(x, G - 23, '#8a5a2a'); }
  // 4) stari grad na brijegu i crkva sv. Petra
  const crest = x => Math.round(x < 180 ? G - 10 - (x - 136) * 1.36 : x < 236 ? G - 70 - Math.sin(x * .2) : Math.min(G - 3, G - 70 + (x - 236) * 3.4));
  for (let x = 136; x < 252; x++) { const t = crest(x); for (let y = t; y < G - 3; y++) P.X(x, y, y === t ? '#c8bc8c' : (y + (x >> 2)) % 6 === 0 ? C.stD : hsh(x, y) < .2 ? '#b4a878' : C.st); }
  for (const [x, w, h, d] of [[150, 14, 16, 0], [166, 16, 14, 1], [184, 14, 15, 0], [200, 16, 13, 1], [218, 14, 16, 0]]) kuca(x, G - 38, w, h, ['#efdcb2', '#e6cf9f', '#f2e0b8'][x % 3], d);
  for (const [x, w, h, d] of [[140, 16, 22, 0], [158, 14, 18, 1], [174, 18, 24, 0], [194, 14, 20, 0], [210, 18, 22, 1], [230, 14, 18, 0]]) kuca(x, G - 3, w, h, ['#e6cf9f', '#efdcb2', '#dcc08c'][x % 3], d);
  for (const x of [154, 190, 226]) { otv(x, G - 14, 5, 11, C.dark); P.O(x + 2, G - 14, 3, 2, C.stL, true); }
  for (let k = 0; k < 10; k++) P.X(170 + Math.floor(hsh(k, 1) * 6), G - 30 + Math.floor(hsh(k, 2) * 12), hsh(k, 3) < .6 ? '#d8508a' : '#4f7a3c');
  { const b = G - 70; kamenZid(P, 176, b - 34, 46, 34, C.och, 9); P.R(176, b - 34, 1, 34, C.ochD); for (const x of [178, 196, 212, 220]) P.R(x, b - 34, 2, 34, C.ochL);
    P.T([[174, b - 34], [199, b - 46], [224, b - 34]], C.och); P.L(174, b - 35, 199, b - 47, C.ochL); P.L(199, b - 47, 224, b - 35, C.ochL); P.R(174, b - 34, 50, 2, C.ochL); P.R(174, b - 18, 50, 1, C.ochL);
    otv(194, b - 14, 10, 14, '#5a3a26'); P.O(199, b - 14, 5, 3, C.ochL, true); P.E(199, b - 26, 4, 4, '#4a5a7a'); P.O(199, b - 26, 4, 4, C.ochL); otv(184, b - 28, 3, 8); otv(212, b - 28, 3, 8); P.R(199, b - 54, 1, 7, C.gold); P.R(197, b - 52, 5, 1, C.gold);
    kamenZid(P, 224, b - 54, 12, 54, C.och, 10); P.R(224, b - 54, 1, 54, C.ochD); P.R(235, b - 54, 1, 54, C.ochL); for (const y of [b - 34, b - 54]) P.R(223, y, 14, 2, C.ochL); otv(227, b - 50, 6, 12, C.dark); P.E(230, b - 43, 1, 2, C.gold);
    P.E(230, b - 56, 5, 5, '#8e9aa6', true); P.E(231, b - 58, 2, 2, '#b8c4ce', true); P.R(230, b - 66, 1, 6, C.gold); P.R(228, b - 64, 5, 1, C.gold); }
  // 5) toranj sa satom i palma
  kamenZid(P, 254, G - 64, 14, 61, C.wt, 13); P.R(254, G - 64, 1, 61, '#d8d0c0'); P.R(267, G - 64, 1, 61, '#ffffff'); for (const y of [G - 24, G - 42, G - 64]) P.R(253, y, 16, 2, '#ffffff');
  otv(258, G - 18, 6, 15, C.dark); otv(259, G - 36, 4, 8); P.E(261, G - 53, 4, 4, '#f8f4ea'); P.O(261, G - 53, 4, 4, C.win); P.R(261, G - 56, 1, 3, C.win); P.R(261, G - 53, 2, 1, C.win); for (let x = 253; x < 269; x += 2) P.R(x, G - 68, 1, 4, '#f2ece0'); P.R(253, G - 69, 16, 1, '#ffffff');
  palmaF(P, 274, G - 3, 40);
  // 6) viseća naranča i sanduci jafskih naranči
  for (const x of [282, 312]) { kamenZid(P, x, G - 54, 5, 51, C.st, x); P.R(x, G - 54, 5, 1, C.stL); }
  P.L(287, G - 50, 297, G - 36, '#8a7a5a'); P.L(311, G - 50, 301, G - 36, '#8a7a5a'); P.L(299, G - 54, 299, G - 36, '#8a7a5a');
  P.E(299, G - 30, 6, 7, '#c8a070'); P.E(300, G - 32, 3, 4, '#d8b888'); P.R(298, G - 39, 3, 4, '#6a4a30'); jastuk(P, 299, G - 44, 5, ['#355e30', '#4f7a3c', '#78a052']); for (const [x, y] of [[296, G - 43], [302, G - 46], [299, G - 41]]) { P.R(x, y, 2, 2, '#f0902a'); P.X(x + 1, y, '#f8c060'); }
  for (const [y, k] of [[G - 8, 0], [G - 14, 1]]) { P.R(317, y, 13, 6, '#a8784a'); P.R(317, y, 13, 1, '#c8986a'); P.R(318, y + 2, 11, 1, '#d8b888'); for (let x = 318; x < 329; x += 2) { P.R(x, y - 2, 2, 2, '#f0902a'); P.X(x, y - 2, '#f8c060'); } }
}

/* ===== JERUZALEM U FINIM PIKSELIMA (CILJ PUTA) =====
   Scena počinje odmah iza Jafe i proteže se preko cilja. Slijeva: Davidova kula i Jafanska vrata, Sion s opatijom
   Usnuća, Dvoranom Posljednje večere i crkvom Petrova pokajanja (zlatni pijetao), tržnica sa začinima, sagovima i
   svjetiljkama. Odmah desno od cilja: Golgota (stijena u obliku lubanje, tri križa, bijelo platno na Isusovu križu,
   sa sjajem koji izlazi iz praznog groba) i prazan grob (svjetlo, platna, odvaljeni kamen, anđeo, natpis USKRSNU, ljiljani). Zatim
   bazilika Svetoga groba s kapelicom Franaka, Via Dolorosa, Zid plača s čempresima Hramskog brda
  , ribnjak Betesda s crkvom sv. Ane, Damaščanska vrata i Getsemanski vrt sa starim maslinama; u daljini
   Maslinska gora s ruskim zvonikom Uzašašća, crkvom sv. Marije Magdalene, Dominus Flevit i crkvom Svih naroda. */
const JER_W = 692, JER_H = 210;
function jeruzalemScena(P) {
  const P0 = P, G = JER_H - 1, C = { st: '#e9d3a4', stL: '#f6e6c0', stD: '#d0b682', stDD: '#ac9260', roof: '#c8603a', win: '#3e3428', dark: '#4e3e32', gold: '#e2b84a', lead: '#8e9aa6', leadL: '#b8c4ce', leadD: '#6e7a86',
    rock: '#d8c8a0', rockL: '#e8dcb8', rockD: '#b8a67c', rockDD: '#94845c', light: '#fff2b0', pav: '#ece2c8', wood: '#7a5230', woodL: '#9a7048', woodD: '#5a3a20', slate: '#5a6070', slateL: '#7a8090', white: '#f4f0e6' };
  // Q je platno na koje crtaju pomoćnici; pomak(dx, fn) crta dio scene pomaknut udesno za dx
  let Q = P;
  const otv = (x, y, w, h, c = C.win) => { Q.R(x, y, w, h, c); Q.E(x + (w - 1) / 2, y, Math.floor((w - 1) / 2), 2, c, true); };
  const zupci = (x0, x1, y, c, step = 4) => { for (let x = x0; x < x1; x += step) { Q.R(x, y - 3, 2, 3, c); Q.X(x + 1, y - 3, shade(c, .15)); } };
  const siljci = (x0, x1, y, c, step = 4) => { for (let x = x0; x < x1; x += step) Q.T([[x, y], [x + 1.5, y - 5], [x + 3, y]], c); };
  const kupola = (cx, cy, rx, ry, B = C.lead, L = C.leadL, Dk = C.leadD) => { for (let dy = -ry; dy <= 0; dy++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + .5) * (ry + .5))))); for (let x = cx - hw; x <= cx + hw; x++) { const u = (x - cx) / Math.max(1, rx); Q.X(x, cy + dy, u > .35 ? L : u < -.5 ? Dk : B); } } Q.R(cx - rx, cy, rx * 2 + 1, 1, Dk); };
  const kriz = (x, y) => { Q.R(x, y, 1, 7, C.gold); Q.R(x - 2, y + 2, 5, 1, C.gold); };
  const D = c => mix(c, '#d6dcd8', .36);
  const golub = (x, y, c = '#f0f0ec') => { Q.E(x, y, 2, 1, c); Q.X(x + 2, y - 1, c); Q.X(x + 3, y - 1, '#e8903a'); Q.X(x - 2, y, shade(c, -.15)); };
  const pomak = (dx, fn) => { Q = { ...P0, R: (x, ...a) => P0.R(x + dx, ...a), X: (x, ...a) => P0.X(x + dx, ...a), E: (x, ...a) => P0.E(x + dx, ...a), O: (x, ...a) => P0.O(x + dx, ...a), Oarc: (x, ...a) => P0.Oarc(x + dx, ...a),
    L: (x0, y0, x1, ...a) => P0.L(x0 + dx, y0, x1 + dx, ...a), T: (pts, c) => P0.T(pts.map(([x, y]) => [x + dx, y]), c), lit: (x, ...a) => P0.lit(x + dx, ...a), smoke: (x, y) => P0.smoke(x + dx, y), txt: (x, ...a) => P0.txt(x + dx, ...a) }; fn(Q); Q = P0; };
  P.R(0, G - 3, JER_W, 4, C.pav); P.R(0, G - 3, JER_W, 1, '#f8f0dc'); for (let x = 2; x < JER_W; x += 6) P.X(x, G - 1, '#d8ccb0');
  pomak(71, P => {
    // 0) Maslinska gora u daljini
    { const hc = x => { const b = G - 34 - 66 * Math.exp(-(((x - 520) / 88) ** 2)) - Math.sin(x * .07) * 2; return Math.round(x > 596 ? b + (G - 4 - b) * Math.min(1, ((x - 596) / 24) ** 1.5) : b); };
      for (let x = 360; x < 621; x++) { const t = hc(x); for (let y = t; y < G - 3; y++) P.X(x, y, D(y === t ? '#c8c08a' : hsh(x * 3, y) < .2 ? '#9a9466' : '#b0aa78')); }
      for (let y = G - 100; y < G - 8; y += 5) for (let x = 362; x < 621; x += 6) { const cx = x + Math.floor(hsh(x, y) * 4), cy = y + Math.floor(hsh(y, x) * 3); if (cy < hc(cx) + 2 || hsh(cx, cy * 3) > .5) continue; P.E(cx, cy, 2, 1, D('#5a6a40')); P.X(cx + 1, cy - 1, D('#7a8a52')); }
      for (let y = G - 56; y < G - 32; y += 3) for (let x = 476; x < 560; x += 3) if (y > hc(x) + 4 && hsh(x, y) < .5) P.R(x, y, 2, 1, D('#f6f2ea'));
      { const t = hc(522); P.R(519, t - 46, 7, 46, D(C.white)); P.R(519, t - 46, 1, 46, D('#d8d0c0')); for (const y of [t - 30, t - 16]) P.R(518, y, 9, 1, D('#d8d0c0')); P.R(521, t - 42, 3, 6, D('#6a6a6a')); P.E(522, t - 46, 3, 4, '#7aa08a', true); P.R(522, t - 54, 1, 4, C.gold); }
      { const b = hc(479) + 6; P.R(470, b - 14, 18, 14, D(C.white)); P.lit(474, b - 9, 2, 4, C.win); P.lit(482, b - 9, 2, 4, C.win); for (const [cx, h] of [[471, 5], [475, 7], [479, 10], [483, 7], [487, 5]]) { P.R(cx - 1, b - 14 - h + 4, 3, h - 4, D(C.white)); P.E(cx, b - 14 - h + 3, 2, 3, '#e2b84a'); P.X(cx + 1, b - 14 - h + 2, '#f8e080'); P.R(cx, b - 14 - h - 2, 1, 3, '#e2b84a'); } }
      { const b = hc(548) + 6; P.R(544, b - 8, 9, 8, D(C.white)); P.E(548, b - 9, 4, 4, D('#d8d4cc')); P.T([[545, b - 11], [548, b - 17], [551, b - 11]], D('#d8d4cc')); P.R(548, b - 20, 1, 3, C.gold); }
      { const x = 560, b = G - 22; for (const cx of [565, 574, 583, 592]) kupola(cx, b - 16, 4, 3, D(C.lead), D(C.leadL), D(C.leadD)); P.R(x, b - 16, 36, 16, D('#e2d6bc')); for (let k = 0; k < 5; k++) P.R(x + 3 + k * 7, b - 13, 2, 13, D('#f2ead6')); P.T([[x, b - 16], [x + 18, b - 25], [x + 36, b - 16]], '#d8b850'); P.T([[x + 7, b - 17], [x + 18, b - 23], [x + 29, b - 17]], '#e8c860'); P.X(x + 18, b - 20, '#b88a30'); } }
  });
  // 2) Sion (iza Jafanskih vrata): Dvorana Posljednje večere, opatija Usnuća, a na terasi istočne padine crkva sv. Petra in Gallicantu
  { const zc = x => Math.round(x < 84 ? G - 22 - (x - 62) * 1.1 : x < 122 ? G - 46 - Math.sin(x * .21) : x < 128 ? G - 46 + (x - 122) * 3 : x < 167 ? G - 28 : Math.min(G - 3, G - 28 + (x - 167) * 2.2));
    for (let x = 62; x < 180; x++) { const t = zc(x); for (let y = t; y < G - 3; y++) { const r = hsh(x * 3, y); P.X(x, y, y === t ? '#bcc088' : y === t + 1 ? '#aeb27a' : r < .2 ? '#8a9a5a' : r > .94 ? '#b8ae80' : '#a2a670'); } }
    for (let y = G - 11; y > G - 46; y -= 10) for (let x = 63; x < 178; x++) if (y > zc(x) + 3 && hsh(x >> 2, y) > .4) { P.X(x, y, '#cfc092'); P.X(x, y + 1, '#868e56'); }
    { let px = 112; for (let y = G - 4; y > G - 44; y--) { px += Math.round(Math.sin(y * .22) * .9); P.R(px, y, 2, 1, '#cdbf94'); } }
    for (const [x, y] of [[90, G - 22], [100, G - 36], [119, G - 14], [104, G - 8], [87, G - 34], [124, G - 33]]) { P.R(x, y, 1, 3, '#6a5a40'); jastuk(P, x, y - 2, 3, ['#5a6a40', '#7a8a52', '#a0ae78']); }
    for (const [x, y] of [[96, G - 14], [110, G - 26], [82, G - 8]]) { P.E(x, y, 2, 1, '#c8bc94'); P.X(x + 1, y - 1, '#e0d6b4'); }
    for (const [x, y] of [[170, G - 10], [176, G - 6]]) { P.R(x, y, 1, 3, '#6a5a40'); jastuk(P, x, y - 2, 2, ['#5a6a40', '#7a8a52', '#a0ae78']); }
    // Dvorana Posljednje večere (Cenakul): gotički prozori, mala kupola
    kamenZid(P, 66, G - 58, 16, 36, C.stL, 5); P.R(66, G - 58, 16, 1, '#ffffff'); P.R(66, G - 58, 1, 36, C.st);
    for (const x of [69, 75]) { P.R(x, G - 51, 3, 7, C.win); P.T([[x, G - 51], [x + 1.5, G - 54], [x + 3, G - 51]], C.win); }
    P.R(70, G - 36, 6, 12, C.dark); P.E(73, G - 36, 3, 2, C.dark, true); P.E(79, G - 59, 3, 3, C.leadL, true); P.X(79, G - 63, C.gold);
    // opatija Usnuća: okrugla, stožasti krov, kule na uglovima, visoki zvonik
    const dc = 101, col = u => u > .4 ? C.stL : u < -.5 ? C.stD : C.st;
    for (let x = dc - 15; x <= dc + 15; x++) { const u = (x - dc) / 15; for (let y = G - 78; y < G - 46; y++) P.X(x, y, (G - y) % 3 === 0 ? shade(col(u), -.06) : col(u)); }
    P.R(dc - 15, G - 64, 31, 1, C.stL); P.R(dc - 15, G - 63, 31, 1, C.stDD);
    for (const x of [90, 96, 104, 110]) otv(x, G - 73, 2, 7); for (const x of [91, 109]) otv(x, G - 59, 2, 6);
    P.R(dc - 3, G - 59, 7, 13, C.dark); P.E(dc, G - 59, 3, 2, C.dark, true); P.O(dc, G - 59, 4, 3, C.stL, true);
    P.T([[dc - 17, G - 78], [dc, G - 98], [dc + 17, G - 78]], C.slate); P.T([[dc, G - 98], [dc + 17, G - 78], [dc, G - 78]], C.slateL); kriz(dc, G - 105);
    for (const cx of [86, 116]) { P.R(cx - 3, G - 84, 6, 38, C.st); P.R(cx - 3, G - 84, 1, 38, C.stD); P.R(cx + 2, G - 84, 1, 38, C.stL); P.T([[cx - 4, G - 84], [cx, G - 93], [cx + 4, G - 84]], C.slate); P.R(cx, G - 78, 1, 3, C.win); }
    kamenZid(P, 119, G - 120, 9, 74, C.st, 4); P.R(119, G - 120, 1, 74, C.stD); P.R(127, G - 120, 1, 74, C.stL); otv(121, G - 114, 5, 10, C.dark); otv(122, G - 94, 3, 7); P.R(118, G - 101, 11, 1, C.stL);
    P.T([[118, G - 120], [123.5, G - 137], [129, G - 120]], C.slate); P.L(124, G - 136, 128, G - 121, C.slateL); kriz(123, G - 144);
    // sv. Petar in Gallicantu: ispod terase špilje i tamnica, gore crkva s vitrajem, tamna kupola, križ i zlatni pijetao
    kamenZid(P, 127, G - 28, 40, 25, C.st, 26); P.R(127, G - 28, 40, 1, C.stL); P.R(127, G - 28, 1, 25, C.stD); P.R(166, G - 28, 1, 25, C.stL);
    for (const x of [131, 143, 155]) otv(x, G - 16, 7, 13, '#3a3028'); P.lit(146, G - 10, 2, 3, '#f0b850'); for (let x = 144; x < 150; x += 2) P.R(x, G - 16, 1, 13, '#5a5a5a');
    kamenZid(P, 130, G - 62, 34, 34, C.stL, 27); P.R(130, G - 62, 1, 34, C.st); P.R(163, G - 62, 1, 34, '#fff6e0'); P.R(129, G - 64, 36, 2, C.stL); P.R(129, G - 62, 36, 1, C.stD); P.R(129, G - 40, 36, 1, C.stD);
    otv(142, G - 57, 9, 15, '#2f4a7a'); for (let y = G - 55; y < G - 43; y += 2) for (let x = 143; x < 150; x += 2) P.X(x + ((y >> 1) & 1), y, ['#e2b84a', '#c84a3a', '#6ab0e0'][(x + y) % 3]); P.R(146, G - 57, 1, 15, C.stL); P.R(142, G - 50, 9, 1, C.stL);
    for (const x of [133, 158]) otv(x, G - 55, 3, 11, C.win); for (const x of [134, 159]) P.lit(x, G - 37, 2, 5, C.win);
    P.R(138, G - 70, 17, 6, C.st); P.R(138, G - 70, 1, 6, C.stD); for (let x = 140; x < 154; x += 3) P.R(x, G - 68, 1, 3, C.win);
    kupola(146, G - 70, 9, 8, '#4a5262', '#707a8a', '#343a46');
    P.R(146, G - 87, 1, 9, C.gold); P.R(143, G - 84, 7, 1, C.gold);
    P.R(145, G - 91, 4, 3, C.gold); P.X(149, G - 92, C.gold); P.X(150, G - 92, '#e08a20'); P.X(149, G - 93, '#d8402a'); P.X(144, G - 92, C.gold); P.X(143, G - 93, C.gold); P.X(146, G - 88, '#b8862a');
    // stare kamene stube niz padinu prema Cedronu
    for (let k = 0; k < 6; k++) { const x = 167 + k * 2, y = G - 28 + k * 4; P.R(x, y, 3, 1, C.stL); P.R(x, y + 1, 3, 3, C.stD); }
    cempresF(P, 84, G - 48, 12); cempresF(P, 64, G - 20, 14); }
  // 1) Davidova kula (Fazaelova kula citadele) s kosim temeljem, kula i ulaz citadele, Jafanska vrata
  { for (let y = G - 26; y < G - 3; y++) { const k = (y - (G - 26)) / 22, x0 = Math.round(3 - k * 3), x1 = Math.round(33 + k * 4); P.R(x0, y, x1 - x0, 1, y % 3 === 0 ? shade(C.stD, -.07) : C.stD); P.X(x1 - 1, y, C.st); P.X(x0, y, C.stDD); }
    for (let r = 0; r < 6; r++) { const y = G - 26 - (r + 1) * 7; for (let x = 3 - (r % 2) * 5; x < 33;) { const w = 9 + Math.floor(hsh(x + 7, r + 40) * 6), x0 = Math.max(3, x), x1 = Math.min(33, x + w); if (x1 > x0) { P.R(x0, y, x1 - x0, 7, C.stD); P.R(x0 + 1, y + 1, x1 - x0 - 2, 5, '#dcc492'); P.R(x0 + 1, y + 1, x1 - x0 - 2, 1, C.stL); } x += w; } }
    P.R(2, G - 70, 32, 2, C.stL); P.R(2, G - 68, 32, 1, C.stDD);
    kamenZid(P, 4, G - 138, 28, 68, C.st, 21); P.R(4, G - 138, 2, 68, C.stD); P.R(31, G - 138, 1, 68, C.stL); P.R(3, G - 106, 30, 2, C.stL); P.R(3, G - 104, 30, 1, C.stD);
    for (const x of [10, 25]) { P.R(x, G - 98, 1, 7, C.win); P.R(x, G - 84, 1, 7, C.win); } otv(16, G - 88, 4, 8, C.dark);
    for (const x of [8, 22]) { otv(x, G - 128, 5, 10, C.dark); P.R(x, G - 119, 5, 1, C.stL); } P.R(13, G - 114, 9, 4, C.st); P.R(13, G - 114, 9, 1, C.stL); for (let x = 14; x < 22; x += 3) P.R(x, G - 110, 1, 2, C.stD); otv(15, G - 122, 4, 8, C.dark); for (const [x, y] of [[6, G - 60], [29, G - 92], [35, G - 40]]) jastuk(P, x, y, 1, ['#4f6a34', '#6f8a44', '#94ac5e']);
    P.R(2, G - 143, 32, 5, C.st); P.R(2, G - 143, 32, 1, C.stL); P.R(2, G - 139, 32, 1, C.stD); for (let x = 3; x < 33; x += 3) P.R(x, G - 138, 2, 2, C.stD);
    zupci(2, 34, G - 143, C.st); kamenZid(P, 25, G - 154, 8, 11, C.st, 28); zupci(25, 33, G - 154, C.st, 3); P.R(28, G - 151, 1, 4, C.win);
    // zid i kula citadele, ulaz s drvenim mostom preko jarka
    kamenZid(P, 33, G - 58, 6, 55, C.st, 22); zupci(33, 39, G - 58, C.st, 3);
    kamenZid(P, 38, G - 80, 11, 77, C.st, 23); P.R(38, G - 80, 1, 77, C.stD); P.R(48, G - 80, 1, 77, C.stL); zupci(38, 49, G - 80, C.st, 3); P.R(43, G - 74, 1, 6, C.win); P.R(43, G - 52, 1, 6, C.win);
    otv(40, G - 22, 7, 19, C.dark); P.O(43, G - 22, 4, 3, C.stL, true); P.R(35, G - 8, 15, 2, C.wood); P.R(35, G - 8, 15, 1, C.woodL); for (const x of [35, 49]) P.R(x, G - 13, 1, 5, C.woodD); P.L(35, G - 13, 40, G - 19, '#4a4a4a'); P.L(49, G - 13, 46, G - 19, '#4a4a4a');
    // Jafanska vrata: šiljati osmanski luk, ploča s natpisom, šiljasti zupci
    kamenZid(P, 49, G - 62, 20, 59, C.st, 24); P.R(49, G - 62, 1, 59, C.stD); P.R(68, G - 62, 1, 59, C.stL); P.R(48, G - 63, 22, 2, C.stL); siljci(49, 69, G - 63, C.st);
    P.R(54, G - 30, 10, 27, C.dark); P.T([[54, G - 30], [59, G - 38], [64, G - 30]], C.dark); P.L(53, G - 30, 59, G - 39, C.stL); P.L(59, G - 39, 65, G - 30, C.stL); P.R(53, G - 30, 1, 27, C.stL); P.R(64, G - 30, 1, 27, C.stL);
    P.R(53, G - 49, 12, 7, C.stL); P.R(53, G - 49, 12, 1, '#ffffff'); for (let x = 54; x < 64; x += 2) { P.X(x, G - 46, C.stDD); P.X(x + 1, G - 45, C.stDD); }
    for (const x of [52, 65]) P.R(x, G - 57, 1, 5, C.win); P.R(51, G - 34, 2, 3, '#4a4a4a'); P.lit(51, G - 31, 2, 2, '#f8d878'); }
  pomak(52, P => {
    // 3) tržnica: svodovi, tende, začini, sagovi, svjetiljke, ka'ak
    { kamenZid(P, 126, G - 40, 50, 37, C.st, 5); P.R(126, G - 40, 50, 1, C.stL); P.E(138, G - 40, 4, 3, C.stL, true); P.E(162, G - 40, 4, 3, C.stL, true);
      const TC = [['#c8302a', '#f4f0e6'], ['#3a8a4a', '#f4f0e6'], ['#2f5fb0', '#f4f0e6'], ['#e2a830', '#f4f0e6']];
      for (let k = 0; k < 4; k++) { const x = 128 + k * 12; otv(x, G - 28, 9, 25, '#5a4636'); P.O(x + 4, G - 28, 4, 2, C.stL, true); for (let i = 0; i < 11; i++) P.L(x - 1 + i, G - 33, x - 1 + i, G - 30 + (i % 2), TC[k][i % 2]); }
      for (const [x, c] of [[129, '#c8402a'], [133, '#e8b030'], [137, '#8a5a2a']]) { P.R(x - 1, G - 6, 4, 3, '#a8784a'); P.T([[x - 1, G - 6], [x + 1, G - 10], [x + 3, G - 6]], c); }
      for (let y = G - 24; y < G - 8; y += 5) { P.R(142, y, 7, 4, '#a83a3a'); P.R(143, y + 1, 5, 2, '#2f5fb0'); P.X(145, y + 1, '#e2b84a'); }
      for (const [x, c] of [[154, '#e04a3a'], [157, '#3ab0c8'], [160, '#e8c040']]) { P.R(x, G - 26, 1, 4, '#4a4a4a'); P.lit(x - 1, G - 22, 3, 3, c); }
      P.R(171, G - 22, 1, 18, '#6a4a2a'); for (let y = G - 21; y < G - 6; y += 4) { P.O(171, y, 2, 1, '#c8904a'); } }
  });
  // 4) Golgota: na izbočini Abrahamova žrtva, na vrhu tri križa, u špilji ispod križa Adamova lubanja, a uz stijenu prazan grob
  pomak(71, P => {
    const cr = x => Math.round(x < 160 ? G - 4 - (x - 154) * 4.3 : x < 184 ? G - 30 - Math.sin(x * .45) : x < 192 ? G - 30 - (x - 184) * 4.25 : x < 232 ? G - 64 - Math.sin(x * .25) * 1.5 : x < 246 ? G - 64 + (x - 232) * .7 : x < 298 ? G - 54 - Math.sin(x * .15) * 1.5 : Math.min(G - 3, G - 54 + (x - 298) * 6.5));
    for (let x = 154; x < 307; x++) { const t = cr(x); for (let y = t; y < G - 3; y++) { const s = (y + (x >> 2)) % 6; P.X(x, y, y === t ? C.rockL : s === 0 ? C.rockD : hsh(x, y) < .14 ? C.rockL : C.rock); } if (hsh(x, 3) < .35) P.X(x, t - 1, '#7a9a52'); if (hsh(x, 4) < .12) P.X(x, t - 2, '#c8302a'); }
    for (const [ex, ey] of [[200, G - 47], [218, G - 47]]) { P.E(ex, ey, 4, 3, C.rockDD); P.E(ex, ey + 1, 2, 1, '#6a5a3c'); }
    // pukotina od podnožja križa do Adamove špilje, niz nju kapi krvi
    { const pk = [[209, G - 61], [208, G - 55], [210, G - 49], [208, G - 42], [210, G - 35], [209, G - 29], [209, G - 24]]; for (let i = 1; i < pk.length; i++) P.L(pk[i - 1][0], pk[i - 1][1], pk[i][0], pk[i][1], C.rockDD); for (const [x, y] of [[209, G - 58], [209, G - 46], [209, G - 38], [210, G - 30], [209, G - 16]]) P.X(x, y, '#b8281e'); }
    // Adamova špilja: lubanja i prekrižene kosti
    P.R(200, G - 21, 19, 18, C.rockDD); P.E(209, G - 21, 9, 5, C.rockDD, true); P.R(201, G - 20, 17, 17, '#4a3e2c'); P.E(209, G - 20, 8, 4, '#4a3e2c', true); P.R(201, G - 6, 17, 3, '#5a4c36');
    P.E(209, G - 12, 3, 3, '#ece4cc'); P.R(207, G - 10, 5, 2, '#ece4cc'); P.X(210, G - 14, '#fff8e8'); P.X(208, G - 12, '#3a3024'); P.X(210, G - 12, '#3a3024'); P.X(209, G - 10, '#8a7e6a'); P.R(208, G - 8, 3, 1, '#d8d0b8'); P.X(209, G - 8, '#6a604e');
    P.L(204, G - 7, 214, G - 4, '#e0d8c0'); P.L(204, G - 4, 214, G - 7, '#e0d8c0'); for (const [x, y] of [[203, G - 7], [203, G - 4], [215, G - 7], [215, G - 4]]) P.X(x, y, '#f6f0e0');
    // Abrahamova žrtva (Post 22): ovan rogovima zapleten u grmu, žrtvenik s drvima, Izak, Abraham s nožem i anđeo koji mu zaustavlja ruku
    jastuk(P, 160, G - 35, 4, ['#4f6a34', '#6f8a44', '#94ac5e']); P.E(165, G - 33, 3, 2, '#ece6d6'); P.X(166, G - 34, '#ffffff'); for (const x of [163, 167]) P.R(x, G - 31, 1, 2, '#5a4a3a');
    P.R(161, G - 36, 2, 2, '#4a3e32'); P.X(160, G - 35, '#4a3e32'); for (const [x, y] of [[161, G - 38], [162, G - 38], [163, G - 37], [160, G - 37]]) P.X(x, y, '#c8b080'); P.X(163, G - 36, '#a8946a'); P.L(158, G - 41, 163, G - 37, '#5a4a30'); P.L(160, G - 40, 160, G - 37, '#5a4a30');
    P.R(169, G - 36, 10, 6, C.rockD); P.R(169, G - 36, 10, 1, C.rockL); P.R(169, G - 33, 10, 1, C.rockDD); for (const x of [172, 176]) P.X(x, G - 35, C.rockDD); P.X(174, G - 32, C.rockDD);
    P.R(169, G - 38, 10, 2, C.wood); P.R(169, G - 38, 10, 1, C.woodL); for (const x of [171, 174, 177]) P.X(x, G - 37, C.woodD);
    P.R(171, G - 43, 4, 5, '#d8c8a8'); P.R(171, G - 43, 1, 5, '#c0ae8a'); P.E(173, G - 45, 1, 1, '#f0c8a0'); P.R(172, G - 47, 3, 1, '#4a3a2a'); P.X(174, G - 41, '#8a6a42');
    P.T([[180, G - 44], [184, G - 44], [186, G - 30], [178, G - 30]], '#8a4a32'); P.T([[179, G - 43], [182, G - 44], [181, G - 30], [178, G - 30]], '#c8963a'); P.R(179, G - 37, 7, 1, '#5a3a20'); P.L(185, G - 43, 186, G - 31, '#6a3624');
    P.E(182, G - 47, 2, 2, '#f0c8a0'); P.R(181, G - 50, 4, 1, '#f4f0e6'); P.R(184, G - 49, 1, 3, '#f4f0e6'); P.R(180, G - 46, 2, 4, '#f4f0e6'); P.X(182, G - 45, '#f4f0e6'); P.X(181, G - 48, '#3a3024');
    P.L(181, G - 43, 178, G - 50, '#8a4a32'); P.X(178, G - 51, '#f0c8a0'); P.R(178, G - 56, 1, 4, '#dce2ea'); P.X(178, G - 52, '#5a4a3a');
    P.T([[169, G - 61], [161, G - 66], [160, G - 62], [164, G - 58], [169, G - 58]], '#f4f0e6'); P.L(161, G - 66, 169, G - 61, '#ffffff'); P.L(162, G - 62, 168, G - 60, '#dcd8ce'); P.T([[172, G - 61], [176, G - 66], [177, G - 63], [174, G - 59]], '#e6e2da');
    P.T([[169, G - 60], [173, G - 60], [173, G - 53], [167, G - 52]], '#ffffff'); P.R(169, G - 58, 4, 1, '#dfe8f4'); P.E(172, G - 62, 1, 1, '#f0c8a0'); P.X(171, G - 63, '#e8c050'); P.O(172, G - 63, 2, 2, C.gold);
    P.L(173, G - 58, 177, G - 52, '#ffffff'); P.X(177, G - 51, '#f0c8a0');
    const krst = (x, h, bw) => { const b = cr(x) + 2, t = b - h; P.R(x - 1, t, 3, h, C.wood); P.R(x - 1, t, 1, h, C.woodD); P.R(x + 1, t, 1, h, C.woodL); P.R(x - Math.floor(bw / 2), t + 8, bw, 3, C.wood); P.R(x - Math.floor(bw / 2), t + 8, bw, 1, C.woodL); P.R(x - Math.floor(bw / 2), t + 10, bw, 1, C.woodD); return t; };
    krst(192, 32, 16); krst(226, 32, 16); const tc = krst(209, 46, 22);
    P.R(206, tc - 3, 7, 3, C.white); P.R(207, tc - 2, 5, 1, '#8a6a4a'); P.R(201, tc + 11, 17, 2, '#ffffff'); P.T([[201, tc + 11], [205, tc + 11], [202, tc + 26]], '#f4f0e6'); P.T([[213, tc + 11], [217, tc + 11], [216, tc + 24]], '#ece8de'); P.L(203, tc + 13, 202, tc + 22, '#dcd8ce');
    for (let k = 0; k < 7; k++) { const a = -Math.PI * (.08 + k * .14), n = 24; for (let i = 13; i < n; i += 3) P.X(Math.round(264 + Math.cos(a) * i), Math.round(G - 18 + Math.sin(a) * i), '#fff6d0'); }
    P.R(256, G - 32, 16, 29, C.rockDD); P.lit(258, G - 30, 12, 26, C.light); P.R(259, G - 28, 10, 22, '#fff8d8'); P.R(259, G - 9, 10, 3, C.rockL); P.R(260, G - 11, 7, 2, '#ffffff'); P.R(265, G - 13, 3, 2, '#f4f0e6');
    P.R(252, G - 6, 48, 3, C.rockD); P.R(252, G - 6, 48, 1, C.rockL);
    for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) { if (dx * dx + dy * dy > 150) continue; const u = dx / 12; P.X(286 + dx, G - 18 + dy, (dx * dx + dy * dy > 120) ? C.rockDD : u > .35 ? C.rockL : u < -.4 ? C.rockD : C.rock); } P.O(286, G - 18, 6, 6, C.rockD); P.L(280, G - 24, 284, G - 20, C.rockDD);
    P.T([[280, G - 30], [275, G - 44], [284, G - 38]], '#f4f0e6'); P.T([[291, G - 30], [297, G - 44], [288, G - 38]], '#e8e4dc'); P.T([[281, G - 30], [291, G - 30], [289, G - 40], [283, G - 40]], '#ffffff'); P.R(282, G - 31, 10, 2, '#dfe8f4');
    P.E(286, G - 43, 2, 3, '#f0c8a0'); P.R(284, G - 46, 5, 2, '#e8c050'); P.O(286, G - 44, 4, 4, C.gold); P.L(283, G - 38, 278, G - 36, '#ffffff'); P.X(277, G - 36, '#f0c8a0');
    P.R(250, G - 50, 30, 7, '#8a6a42'); P.R(250, G - 50, 30, 1, '#aa8a5a'); P.R(250, G - 44, 30, 1, '#6a4a2a'); P.txt(252, G - 49, 'USKRSNU', C.gold);
    P.R(294, G - 64, 2, 10, '#6a5a40'); jastuk(P, 294, G - 68, 5, ['#5a6a40', '#7a8a52', '#a0ae78']); jastuk(P, 299, G - 66, 4, ['#5a6a40', '#7a8a52', '#a0ae78']);
    for (const [x0, x1] of [[238, 252], [300, 306]]) for (let x = x0; x < x1; x += 4) { const h = 6 + Math.floor(hsh(x, 1) * 5); P.L(x, G - 3, x, G - 3 - h, '#5f8a3e'); P.L(x, G - 6, x - 2, G - 8, '#6f9a4e'); P.R(x - 1, G - 4 - h, 3, 2, '#ffffff'); P.X(x, G - 5 - h, '#f8f8f4'); P.X(x, G - 3 - h, '#f2c14e'); }
  });
  pomak(71, P => {
    // 5) bazilika Svetoga groba s kapelicom Franaka
    // rotonda Uskrsnuća: tambur s prozorčićima na pročelju, na njemu kupola s rebrima i lanternom
    kamenZid(P, 324, G - 82, 27, 20, C.st, 14); P.R(323, G - 83, 29, 2, C.stL); P.R(324, G - 81, 1, 19, C.stD); for (let x = 327; x < 350; x += 5) otv(x, G - 77, 2, 6, C.win);
    kupola(337, G - 84, 14, 12); for (const dx of [-9, -5, -1, 3, 7, 11]) { const hh = Math.round(12 * Math.sqrt(Math.max(0, 1 - (dx / 14.5) ** 2))); P.R(337 + dx, G - 84 - hh + 2, 1, hh - 2, dx > 4 ? '#d2dce4' : '#7a8692'); }
    P.R(335, G - 100, 5, 4, C.leadL); P.R(335, G - 100, 1, 4, C.lead); P.R(334, G - 101, 7, 1, C.leadD); kriz(337, G - 108);
    P.R(363, G - 74, 18, 12, C.st); P.R(363, G - 74, 18, 1, C.stL); P.R(363, G - 74, 1, 12, C.stD); for (let x = 365; x < 380; x += 4) P.R(x, G - 71, 1, 5, C.win); kupola(372, G - 75, 9, 8); P.R(371, G - 86, 3, 3, C.leadL); kriz(372, G - 93);
    kamenZid(P, 306, G - 76, 16, 73, C.st, 3); P.R(306, G - 76, 1, 73, C.stD); P.R(321, G - 76, 1, 73, C.stL); for (const y of [G - 34, G - 56]) P.R(305, y, 18, 2, C.stL); otv(310, G - 72, 8, 12, C.dark); otv(311, G - 50, 6, 12); P.R(305, G - 77, 18, 2, C.stL);
    kamenZid(P, 322, G - 62, 60, 59, C.st, 5); P.R(322, G - 62, 60, 1, C.stL); P.R(381, G - 62, 1, 59, C.stL); P.R(321, G - 36, 62, 2, C.stL); P.R(321, G - 34, 62, 1, C.stDD); P.R(321, G - 64, 62, 2, C.stL);
    otv(330, G - 28, 14, 25, C.dark); P.lit(333, G - 22, 8, 16, '#e8b850'); P.X(337, G - 20, '#fff2b0'); for (const r of [7, 8]) P.O(337, G - 28, r, Math.floor(r * .6), C.stL, true);
    P.R(356, G - 28, 14, 25, C.stD); P.E(363, G - 28, 7, 4, C.stD, true); for (let y = G - 26; y < G - 3; y += 3) P.R(356, y, 14, 1, shade(C.stD, -.08)); for (const r of [7, 8]) P.O(363, G - 28, r, Math.floor(r * .6), C.stL, true);
    for (const x of [328, 344, 354, 370]) { P.R(x, G - 30, 2, 27, C.stL); P.X(x, G - 31, '#ffffff'); }
    otv(332, G - 56, 10, 16, C.dark); otv(358, G - 56, 10, 16, C.dark); P.O(337, G - 56, 6, 4, C.stL, true); P.O(363, G - 56, 6, 4, C.stL, true);
    P.R(370, G - 46, 1, 10, '#8a5a32'); P.R(373, G - 46, 1, 10, '#8a5a32'); for (let y = G - 44; y < G - 36; y += 2) P.R(370, y, 4, 1, '#a87a4a');
    kamenZid(P, 382, G - 28, 10, 25, C.st, 6); kupola(387, G - 28, 5, 4); P.R(387, G - 36, 1, 4, C.gold); for (let k = 0; k < 6; k++) P.R(382 + k, G - 4 - k * 4, 3, 4, k % 2 ? C.stD : C.stL);
    // 6) Via Dolorosa
    kamenZid(P, 392, G - 46, 14, 43, C.st, 7); kamenZid(P, 422, G - 46, 14, 43, C.st, 8); P.R(391, G - 48, 16, 2, C.stL); P.R(421, G - 48, 16, 2, C.stL); P.lit(396, G - 38, 3, 5, C.win); P.lit(426, G - 38, 3, 5, C.win);
    P.R(406, G - 50, 16, 14, C.st); P.R(406, G - 50, 16, 1, C.stL); P.lit(409, G - 46, 2, 4, C.win); P.lit(417, G - 46, 2, 4, C.win); for (let x = 406; x < 422; x++) { const yb = G - 36 + Math.round(5 * (1 - Math.sqrt(Math.max(0, 1 - ((x - 414) / 8) ** 2)))); P.R(x, G - 36, 1, yb - (G - 36), C.st); P.X(x, yb, C.stDD); }
    P.E(399, G - 26, 3, 3, '#5a6a8a'); P.O(399, G - 26, 3, 3, C.stL); P.R(398, G - 27, 1, 3, '#ffffff'); P.R(400, G - 27, 1, 3, '#ffffff'); P.X(399, G - 25, '#ffffff');
    P.L(410, G - 3, 417, G - 34, '#8a5a32', 2); P.L(405, G - 24, 420, G - 21, '#8a5a32', 2); P.R(430, G - 30, 2, 3, '#4a4a4a'); P.lit(430, G - 27, 2, 2, '#f8d878');
    // 7) Zid plača, čempresi Hramskog brda iza, golubice na vrhu
    for (const [x, h] of [[446, 28], [462, 34], [478, 26]]) cempresF(P, x, G - 66, h);
    for (let r = 0; r < 11; r++) { const h = r < 7 ? 7 : 5, y = G - 3 - (r < 7 ? (r + 1) * 7 : 49 + (r - 6) * 5); for (let x = 438 - (r % 2) * 6; x < 490;) { const w = (r < 7 ? 12 : 8) + Math.floor(hsh(x, r) * 6), x0 = Math.max(438, x), x1 = Math.min(490, x + w);
        if (x1 > x0) { P.R(x0, y, x1 - x0, h, r < 7 ? C.stD : C.st); P.R(x0 + 1, y + 1, x1 - x0 - 2, h - 2, r < 7 ? '#dcc492' : C.stL); P.R(x0, y + h - 1, x1 - x0, 1, C.stDD); } x += w; } }
    for (let k = 0; k < 9; k++) { const x = 440 + Math.floor(hsh(k, 5) * 48), y = G - 72 + Math.floor(hsh(k, 6) * 24); jastuk(P, x, y, 1 + Math.floor(hsh(k, 7) * 2), ['#4f6a34', '#6f8a44', '#94ac5e']); }
    for (let k = 0; k < 24; k++) P.X(440 + Math.floor(hsh(k, 8) * 48), G - 8 - Math.floor(hsh(k, 9) * 26), '#ffffff');
    golub(446, G - 75); golub(462, G - 75, '#b8b8c0'); golub(478, G - 75);
    // 8) ribnjak Betesda s crkvom sv. Ane
    kamenZid(P, 496, G - 52, 34, 49, C.st, 7); P.R(496, G - 52, 1, 49, C.stD); P.R(529, G - 52, 1, 49, C.stL); P.T([[495, G - 52], [513, G - 58], [531, G - 52]], C.st); P.L(495, G - 53, 513, G - 59, C.stL); P.L(513, G - 59, 531, G - 53, C.stL);
    P.R(507, G - 64, 12, 6, C.st); kupola(513, G - 64, 6, 5); kriz(513, G - 76);
    P.R(508, G - 22, 10, 19, C.dark); P.T([[508, G - 22], [513, G - 29], [518, G - 22]], C.dark); P.L(507, G - 22, 513, G - 30, C.stL); P.L(513, G - 30, 519, G - 22, C.stL); P.R(511, G - 42, 4, 8, C.win); P.T([[511, G - 42], [513, G - 45], [515, G - 42]], C.win); P.lit(500, G - 34, 2, 6, C.win); P.lit(525, G - 34, 2, 6, C.win);
    P.R(490, G - 14, 46, 11, C.stD); P.R(490, G - 14, 46, 1, C.stL); for (let k = 0; k < 4; k++) { const x = 493 + k * 11; otv(x, G - 11, 7, 8, '#4a5a6a'); P.R(x, G - 5, 7, 2, '#5a9ac0'); P.X(x + 2, G - 5, '#9ac8e0'); } stupF(P, 491, G - 14, 12, C.stL, false); stupF(P, 529, G - 14, 16, C.stL, true);
    // 9) Damaščanska vrata i zidine
    kamenZid(P, 538, G - 50, 54, 47, C.st, 9); P.R(538, G - 50, 54, 1, C.stL); siljci(538, 592, G - 50, C.st);
    kamenZid(P, 546, G - 64, 32, 61, C.st, 11); P.R(546, G - 64, 1, 61, C.stD); P.R(577, G - 64, 1, 61, C.stL); siljci(546, 578, G - 64, C.st); for (let x = 548; x < 576; x += 3) P.R(x, G - 62, 2, 3, C.stD);
    otv(555, G - 32, 14, 29, C.dark); for (const r of [8, 9]) P.O(562, G - 32, r, Math.floor(r * .6), C.stL, true); P.R(557, G - 40, 10, 3, C.stL); for (let x = 558; x < 567; x += 2) P.X(x, G - 39, C.stD); P.R(550, G - 50, 2, 6, C.win); P.R(572, G - 50, 2, 6, C.win);
    kamenZid(P, 580, G - 58, 12, 55, C.st, 12); P.R(580, G - 58, 1, 55, C.stD); P.R(591, G - 58, 1, 55, C.stL); siljci(580, 592, G - 58, C.st);
    // 10) Getsemanski vrt sa starim maslinama
    kamenZid(P, 592, G - 10, 28, 7, C.stD, 13); P.R(592, G - 10, 28, 1, C.stL); for (let x = 594; x < 620; x += 4) { P.R(x, G - 16, 1, 6, '#3a3a3a'); P.X(x, G - 17, '#5a5a5a'); } P.R(592, G - 15, 28, 1, '#3a3a3a');
    for (const [tx, s] of [[601, 1], [613, .85]]) { for (let y = G - 3; y > G - 22 * s; y--) { const k = G - y, ox = Math.round(Math.sin(k * .35 + tx) * 1.5), w = Math.max(2, Math.round(5 - k * .12)); P.R(tx + ox - 2, y, w, 1, k % 3 ? '#6a5a4a' : '#8a7a6a'); P.X(tx + ox - 2, y, '#4a3e32'); }
      for (const [dx, dy, r] of [[-6, -24, 6], [6, -25, 6], [0, -30, 6], [-2, -22, 5], [4, -21, 5]]) jastuk(P, tx + Math.round(dx * s), G + Math.round(dy * s), Math.round(r * s), ['#5a6a4a', '#7a8a66', '#a8b494']); }
  });
}

const SCN = {
  Rim: [RIM_W, RIM_H, rimScena, 'fine'],
  Asiz: [ASIZ_W, ASIZ_H, asizScena, 'fine'],
  Loreto: [LOR_W, LOR_H, loretoScena, 'fine'],
  Brezje: [BRE_W, BRE_H, brezjeScena, 'fine'],
  Rijeka: [RIJ_W, RIJ_H, rijekaScena, 'fine'],
  Zadar: [ZAD_W, ZAD_H, zadarScena, 'fine'],
  Split: [SPL_W, SPL_H, splitScena, 'fine'],
  Dubrovnik: [DUB_W, DUB_H, dubrovnikScena, 'fine'],
  Kotor: [KOT_W, KOT_H, kotorScena, 'fine'],
  'Drač': [DRA_W, DRA_H, dracScena, 'fine'],
  Ohrid: [OHR_W, OHR_H, ohridScena, 'fine'],
  Solun: [SOL_W, SOL_H, solunScena, 'fine'],
  Carigrad: [CAR_W, CAR_H, carigradScena, 'fine'],
  Nikeja: [NIK_W, NIK_H, nikejaScena, 'fine'],
  Efez: [EFE_W, EFE_H, efezScena, 'fine'],
  Mira: [MIR_W, MIR_H, miraScena, 'fine'],
  Pafos: [PAF_W, PAF_H, pafosScena, 'fine'],
  Jafa: [JAF_W, JAF_H, jafaScena, 'fine'],
  Jeruzalem: [JER_W, JER_H, jeruzalemScena, 'fine']
};
const SEAP = {
  ferry: [62, 20, P => { P.T([[0, 12], [62, 12], [56, 19], [5, 19]], '#f4f6f8'); P.R(0, 12, 62, 1, '#2f5f9f'); P.R(12, 6, 40, 6, '#f4f6f8'); P.R(22, 2, 22, 4, '#f4f6f8'); P.R(30, -2, 5, 4, '#e2573c'); for (let x = 14; x < 50; x += 4) P.lit(x, 8, 2, 2, '#3a5a7a'); }],
  sail: [22, 24, P => { P.T([[0, 18], [22, 18], [19, 23], [3, 23]], '#8a5a32'); P.R(10, 1, 1, 17, '#5a3a1e'); P.T([[11, 2], [21, 17], [11, 17]], '#fbf7ee'); P.T([[9, 5], [2, 17], [9, 17]], '#f0e6d0'); }],
  galley: [60, 30, P => { P.T([[0, 22], [60, 22], [54, 28], [6, 28]], '#7a4a22'); P.R(28, 4, 1, 18, '#5a3a1e'); P.T([[10, 12], [50, 0], [30, 20]], '#f4ead2'); for (let x = 10; x < 52; x += 6) P.L(x, 26, x - 2, 30, '#5a3a1e'); }],
  whale: [16, 12, P => { P.T([[8, 12], [7, 6], [0, 1], [6, 2], [8, 4], [10, 2], [16, 1], [9, 6]], '#3e5a72'); P.R(3, 11, 10, 1, '#e8f6fd'); }],
  dolphin: [18, 9, P => { P.T([[0, 8], [5, 2], [12, 1], [18, 6], [12, 4], [6, 5]], '#5f7f95'); P.T([[8, 1], [10, -2], [11, 1]], '#5f7f95'); }]
};
// oblaci s volumenom u tri rasvjete
const CLP = { day: ['#ffffff', '#dfe8f3', '#b6c6da'], dusk: ['#ffe2c9', '#f4ad94', '#c98282'], night: ['#5f6a96', '#49527e', '#363d63'], winter: ['#f4f6fa', '#d3dbe6', '#a8b4c4'] };
const cloud = (i, pal) => spr(`cl${i}${pal}`, () => { const big = i >= 6, r = rnd(31 + i * 7), w = big ? 86 + (i % 2) * 20 : 46 + (i % 3) * 16, h = big ? 32 + (i % 2) * 4 : 18 + (i % 2) * 6, [c1, c2, c3] = CLP[pal], cm = mix(c1, c2, .65); return mk(w, h, P => {
  const L = [], n = big ? 6 : 4 + (i % 3);
  for (let k = 0; k < n; k++) { const cx = 7 + k * (w - 14) / (n - 1), ry = 5 + Math.round(r() * ((big ? h * .3 : h / 2) - 5)); L.push([Math.round(cx), h - 5 - ry + 4, 6 + Math.round(r() * 5), ry]); }
  if (big) for (let k = 0; k < 2; k++) { const ry = Math.round(h * .36) + k * 2; L.push([Math.round(w * (.34 + k * .26)), h - 4 - ry, 11 + k * 3, ry]); }   // kupola kumulusa
  for (const [cx, cy, rx, ry] of L) P.E(cx, cy, rx, ry, cm);
  for (const [cx, cy, rx, ry] of L) P.E(cx + 1, cy - 1, rx - 1, ry - 1, c1);   // svjetlo odozgo zdesna, polusjena dolje lijevo
  P.R(3, h - 5, w - 6, 4, c2); P.R(5, h - 2, w - 10, 1, c2); P.R(8, h - 1, w - 16, 1, mix(c2, c3, .5));
}, { ol: c3 }); });
// mali plosnati oblačići nisko nad obzorom, iza planina
const oblacic = (i, pal) => spr(`ob${i}${pal}`, () => { const r = rnd(57 + i * 11), w = 22 + (i % 3) * 9, [c1, c2, c3] = CLP[pal]; return mk(w, 7, P => {
  for (let k = 0; k < 3; k++) P.E(Math.round(5 + k * (w - 10) / 2), 3, 4 + Math.round(r() * 3), 2 + Math.round(r()), mix(c1, c2, .25)); P.R(2, 5, w - 4, 2, c2);
}, { ol: mix(c2, c3, .5), shade: false }); });

/* ===== BILJE U PRVOM PLANU ===== */
const FS = 162;
const FGP = {
  grass: [9, 8, (P, f) => { const o = f ? 1 : 0; P.L(1, 7, o, 1, '#5f8a3e'); P.L(3, 7, 2 + o, 0, '#7aa64e'); P.L(5, 7, 5 + o, 1, '#6f9a4e'); P.L(7, 7, 8 + o, 2, '#5f8a3e'); }],
  bush: [13, 9, P => { P.E(6, 5, 6, 4, '#4f7d3a'); P.E(4, 3, 3, 2, '#6f9a4e'); P.X(8, 4, '#e2573c'); P.X(3, 6, '#e2573c'); P.X(10, 6, '#f4f1ea'); }, 'leaf'],
  flowers: [10, 7, P => { for (const [x, c] of [[1, '#f2b134'], [4, '#f4f1ea'], [7, '#b39ce0']]) { P.L(x + 1, 6, x + 1, 3, '#5f8a3e'); P.R(x, 2, 3, 1, c); P.X(x + 1, 1, c); P.X(x + 1, 2, '#e8a030'); } }],
  poppies: [10, 7, P => { for (const x of [1, 5, 8]) { P.L(x, 6, x, 3, '#5f8a3e'); P.R(x - 1, 1, 3, 2, '#e2402c'); P.X(x, 2, OUT); } }],
  lavc: [10, 8, P => { for (const x of [1, 4, 7]) { P.L(x, 7, x, 4, '#6f8a5a'); P.R(x - 1, 0, 2, 4, '#8f79b8'); P.X(x, 0, '#b39ce0'); } }],
  cactus: [14, 13, P => { P.E(7, 9, 4, 4, '#5f8f4a'); P.E(4, 4, 3, 3, '#6f9f55'); P.E(10, 4, 3, 3, '#6f9f55'); P.X(4, 1, '#f2c14e'); P.X(10, 1, '#e2573c'); for (const [x, y] of [[6, 8], [8, 11], [3, 5], [11, 5]]) P.X(x, y, '#e8f0c0'); }],
  stone: [8, 4, P => { P.E(4, 2, 4, 2, '#9a9286'); P.R(2, 1, 3, 1, '#c3bcae'); }],
  // fini (u pikselima likova): čuperak trave koji se njiše, makovi, ivančice i različak, kamen s mahovinom
  travaF: [16, 13, (P, f) => { for (const [x, h, c] of [[2, 7, '#4f7d3a'], [4, 10, '#6f9a4e'], [6, 12, '#5f8a3e'], [8, 9, '#83ad58'], [10, 11, '#6f9a4e'], [12, 7, '#4f7d3a'], [14, 5, '#5f8a3e']]) P.L(x, 12, x + (f ? 1 : 0) + (x > 8 ? 1 : x < 6 ? -1 : 0), 12 - h, c); }, null, 'fine'],
  makF: [16, 15, P => { for (const [x, h] of [[3, 10], [8, 13], [12, 8]]) { P.L(x, 14, x, 14 - h, '#5f8a3e'); P.R(x - 1, 13 - h, 3, 3, '#e2402c'); P.X(x + 1, 13 - h, '#f26a50'); P.X(x, 14 - h, '#2a1a1a'); } P.R(5, 9, 2, 1, '#5f8a3e'); P.X(6, 8, '#c03020'); P.L(1, 14, 0, 9, '#6f9a4e'); P.L(14, 14, 15, 10, '#6f9a4e'); }, null, 'fine'],
  cvijetF: [18, 12, P => { for (const [x, h, k] of [[2, 7, 0], [6, 9, 1], [10, 6, 0], [14, 8, 2]]) { P.L(x, 11, x, 11 - h, '#5f8a3e'); const y = 10 - h; if (k === 0) { P.X(x, y - 1, '#f4f1ea'); P.X(x - 1, y, '#f4f1ea'); P.X(x + 1, y, '#f4f1ea'); P.X(x, y + 1, '#f4f1ea'); P.X(x, y, '#f2b134'); } else if (k === 1) { P.R(x - 1, y - 1, 3, 2, '#4a7ad8'); P.X(x, y - 2, '#6a8ae8'); } else { P.R(x - 1, y, 3, 1, '#f2c14e'); P.X(x, y - 1, '#f2c14e'); } } }, null, 'fine'],
  lalaF: [14, 13, P => { for (const [x, h, c] of [[2, 8, '#e2402c'], [6, 10, '#f2c14e'], [10, 7, '#e2402c'], [12, 9, '#f08aa0']]) { P.L(x, 12, x, 12 - h, '#5f8a3e'); P.R(x - 1, 10 - h, 3, 3, c); P.X(x, 10 - h, shade(c, .25)); P.X(x - 1, 9 - h, c); P.X(x + 1, 9 - h, c); } P.L(4, 12, 5, 8, '#6f9a4e'); P.L(9, 12, 8, 9, '#6f9a4e'); }, null, 'fine'],
  kamenF: [14, 7, P => { P.E(7, 4, 6, 3, '#9a9286'); P.E(8, 3, 4, 2, '#b6aea0'); P.R(6, 2, 4, 1, '#d2cabc'); P.R(2, 6, 10, 1, '#7a7268'); P.R(3, 3, 3, 1, '#6f9a4e'); P.X(4, 2, '#83ad58'); }, null, 'fine']
};
const FGSET = { sl: ['travaF', 'cvijetF', 'travaF', 'kamenF', 'cvijetF'], it: ['travaF', 'makF', 'travaF', 'cvijetF', 'kamenF', 'travaF', 'makF'], hr: ['travaF', 'kamenF', 'cvijetF', 'travaF', 'kamenF', 'lavc'], cg: ['travaF', 'kamenF', 'cvijetF', 'travaF', 'kamenF'], al: ['travaF', 'kamenF', 'cvijetF', 'travaF', 'makF'], mk: ['travaF', 'makF', 'cvijetF', 'travaF', 'kamenF'], gr: ['travaF', 'kamenF', 'cvijetF', 'travaF', 'makF'], tr: ['travaF', 'lalaF', 'kamenF', 'cvijetF', 'travaF', 'lalaF'], cy: ['travaF', 'kamenF', 'cvijetF', 'travaF', 'makF'], sz: ['travaF', 'kamenF', 'makF', 'travaF', 'cvijetF'] };
const fgSpr = (n, f) => spr('fg' + n + f, () => mk(FGP[n][0], FGP[n][1], P => FGP[n][2](P, f), { tex: FGP[n][3], sel: true }));

/* ===== PUT ===== */
const ST = [
  { n: 'Rim', g: 'Rima', km: 0, off: 12, t: 'Grobovi apostola Petra i Pavla. Put počinje.' },
  { n: 'Asiz', g: 'Asiza', km: 52, off: 6, t: 'Ovdje je živio sv. Franjo.' },
  { n: 'Loreto', g: 'Loreta', km: 88, off: 10, t: 'Sveta kuća. Prema predaji je prije stajala na Trsatu.' },
  { n: 'Brezje', g: 'Brezja', km: 112, off: 14, t: 'Marija Pomagaj, slovensko narodno Marijino svetište.' },
  { n: 'Rijeka', g: 'Rijeke', km: 130, off: 8, t: 'Gospa Trsatska. Prema predaji je ovdje stajala Sveta kuća prije Loreta.' },
  { n: 'Zadar', g: 'Zadra', km: 147, off: 16, t: 'Grad sv. Šimuna i sv. Stošije.' },
  { n: 'Split', g: 'Splita', km: 194, off: 16, t: 'Carev mauzolej postao je katedrala sv. Duje.' },
  { n: 'Dubrovnik', g: 'Dubrovnika', km: 260, off: 10, t: 'Sv. Vlaho čuva grad na dlanu.' },
  { n: 'Kotor', g: 'Kotora', km: 285, off: 40, t: 'Katedrala sv. Tripuna, posvećena 1166.' },
  { n: 'Drač', g: 'Drača', km: 339, off: 16, t: 'Ovdje počinje rimska cesta Via Egnatia.' },
  { n: 'Ohrid', g: 'Ohrida', km: 385, off: 16, t: 'Sv. Klement, učenik sv. Ćirila i Metoda.' },
  { n: 'Solun', g: 'Soluna', km: 460, off: 16, t: 'Rodni grad Ćirila i Metoda. Pavao piše Solunjanima.' },
  { n: 'Carigrad', g: 'Carigrada', km: 664, off: 10, t: 'Aja Sofija nad Bosporom.' },
  { n: 'Nikeja', g: 'Nikeje', km: 700, off: 16, t: 'Prvi opći sabor 325. i Nicejsko vjerovanje.' },
  { n: 'Efez', g: 'Efeza', km: 838, off: 16, t: 'Sabor 431. Mariju naziva Bogorodicom.' },
  { n: 'Mira', g: 'Mire', km: 959, off: 10, t: 'Ovdje je sv. Nikola bio biskup.' },
  { n: 'Pafos', g: 'Pafosa', km: 1052, off: -10, t: 'Pavao i Barnaba propovijedaju na Cipru.' },
  { n: 'Jafa', g: 'Jafe', km: 1178, off: -20, t: 'Petar podiže Tabitu. Jona odavde bježi brodom.' },
  { n: 'Jeruzalem', g: 'Jeruzalema', km: 1200, off: -180, t: 'Grob je prazan. Uskrsnuo je!' }];
// sn: koliko snijega zimi; hill: boja šume i brežuljaka; city: stil gradova u daljini
const ZONES = [
  { a: -99, b: 108, n: 'Italija', d: 'rimski lukovi i pinije', gr: '#a7a86c', far: '#86a274', hill: '#5f8452', amp: 58, jag: .15, p: 'it', sn: .5, city: 'it', forest: 1 },
  { a: 108, b: 127, n: 'Slovenija', d: 'Alpe i Marija Pomagaj', gr: '#9db27a', far: '#7c8fa3', hill: '#58785a', amp: 165, jag: .8, p: 'sl', sn: 1, city: 'sl', forest: 1 },
  { a: 127, b: 275, n: 'Hrvatska', d: 'kamen, more i zvonici', gr: '#b4b296', far: '#8b9a88', hill: '#6a8460', amp: 74, jag: .5, p: 'hr', sn: .35, city: 'hr', forest: 1 },
  { a: 275, b: 316, n: 'Crna Gora', d: 'planine nad zaljevom', gr: '#8e9768', far: '#5f6c76', hill: '#4f6a52', amp: 150, jag: .9, p: 'cg', sn: .9, city: 'hr', forest: 1 },
  { a: 316, b: 366, n: 'Albanija', d: 'rimska cesta Via Egnatia', gr: '#9da266', far: '#6d806b', hill: '#57744f', amp: 105, jag: .6, p: 'al', sn: .7, city: 'al', forest: 1 },
  { a: 366, b: 420, n: 'Sjeverna Makedonija', d: 'jezero i stare crkve', gr: '#90a46c', far: '#5f7c70', hill: '#4e7058', amp: 115, jag: .5, p: 'mk', sn: .9, city: 'mk', forest: 1 },
  { a: 420, b: 600, n: 'Grčka', d: 'masline i bizantske kupole', gr: '#bfb780', far: '#94a27c', hill: '#7f9160', amp: 70, jag: .3, p: 'gr', sn: .4, city: 'gr' },
  { a: 600, b: 995, n: 'Turska', d: 'Bospor i Mala Azija', gr: '#c8ab77', far: '#ad9c7c', hill: '#968660', amp: 72, jag: .25, p: 'tr', sn: .6, city: 'tr' },
  { a: 995, b: 1018, n: 'Sredozemno more', d: 'Pavlovim morskim putem', sea: 1, far: '#93aebb', hill: '#7f9fb0', amp: 10, jag: 0, sn: .1 },
  { a: 1018, b: 1095, n: 'Cipar', d: 'otok apostola Barnabe', gr: '#ccb27f', far: '#a99a7c', hill: '#8f8460', amp: 50, jag: .2, p: 'cy', sn: .1, city: 'gr' },
  { a: 1095, b: 1126, n: 'Sredozemno more', d: 'prema Svetoj Zemlji', sea: 1, far: '#93aebb', hill: '#7f9fb0', amp: 8, jag: 0, sn: .1 },
  { a: 1126, b: 9999, n: 'Sveta Zemlja', d: 'masline i kamen boje meda', gr: '#d1b98a', far: '#c0a882', hill: '#a8946c', amp: 58, jag: .2, p: 'sz', sn: .3, city: 'sz' }];
const BARC = ['#b9c08a', '#a3b98e', '#d7c9a6', '#a9b0a0', '#b8bf90', '#a8bc94', '#d3cf9e', '#ddc597', '#8cc0da', '#e0c99c', '#8cc0da', '#ead2a2'];
const COAST = [[60, 102], [124, 300], [325, 345], [372, 398, 1], [445, 475], [645, 680], [690, 712, 1], [935, 995], [1018, 1095], [1126, 1186]];
const ROMAN = [339, 664];
const zoneAt = km => ZONES.find(z => km >= z.a && km < z.b) || ZONES[ZONES.length - 1];
const TIERS = [
  { v: 'walk', n: 'Hodanje', km: 12, d: [1.2, 10], say: 'Hajdemo zajedno.', cap: 'Isus im se približi i pođe s njima (Lk 24,15).' },
  { v: 'donkey', n: 'Magarac', km: 30, d: [1.3, 20], say: 'Ti jaši, ja vodim.', cap: 'On drži uzde. I sam je na magarcu ušao u Jeruzalem (Mt 21,7).' },
  { v: 'bike', n: 'Bicikl', km: 54, d: [1.3, 36], say: 'Ti pedaliraj, ja upravljam.', cap: 'Bicikl za dvoje: on sjedi naprijed i upravlja, a ti pedaliraš iza njega.' },
  { v: 'car', n: 'Auto', km: 84, d: [1.3, 48], say: 'Sjedni, ja vozim.', cap: 'Ne boj se, ja sam s tobom (Iz 41,10).' },
  { v: 'moto', n: 'Motor', km: 120, d: [1.3, 56], say: 'Drži se čvrsto!', cap: 'Ja sam s vama u sve dane (Mt 28,20).' },
  { v: 'heli', n: 'Helikopter', km: 150, d: [1.8, 60], say: 'Ja te držim.', cap: 'I na kraju mora vodila bi me tvoja ruka (Ps 139,9-10).' },
  { v: 'jet', n: 'Mlažnjak', km: 220, d: [1.8, 70], say: 'Poletimo!', cap: 'Koji se uzdaju u Gospodina, uzlijeću kao orlovi (Iz 40,31).' }];

/* talijanski gradić u daljini u finim pikselima: kuće od kamena s crijepom, kapcima i cvijećem, zvonici, crkvica s kupolom, čempresi */
const SKYF = {
  it: { zid: ['#e8c896', '#f0d6a8', '#e2b880', '#ecd0a4', '#f3e2c2', '#d9a872'], roof: '#c8643c', rows: 2, sh: '#5f7f4e', kup: true, drvo: 'c' },
  sl: { zid: ['#f4f0e6', '#efe8d8', '#f6efe0', '#ece4d2'], roof: '#5a4a42', rows: 4, sh: '#4f7a4a', kup: false, drvo: 's' },
  hr: { zid: ['#e9e2d0', '#e2dac6', '#efe8d8', '#ddd4c0', '#e6dcc8'], roof: '#c45a3a', rows: 2, sh: '#4f7a4a', kup: false, drvo: 'c' },
  al: { zid: ['#ece6d8', '#e2dac8', '#d8ccb4', '#efe8da'], roof: '#9a5a3a', rows: 2, sh: '#5a4a3a', kup: true, min: true, kupC: '#9aa4ac', kupL: '#bcc4cc', drvo: 'c' },
  mk: { zid: ['#f4f0e6', '#ece4d2', '#f2ead8', '#e6dcc4'], roof: '#b85a3a', rows: 2, sh: '#5a3a26', kup: true, kupC: '#b85a3a', kupL: '#d07a52', drvo: 'p' },
  gr: { zid: ['#f6f4ee', '#efece4', '#f2efe8', '#e8e4da'], roof: '#c45a3a', rows: 2, sh: '#2f6fc0', kup: true, kupC: '#2f6fc0', kupL: '#6a9ad8', drvo: 'c' },
  tr: { zid: ['#e8c890', '#e8b8a0', '#d8c8a8', '#f0e0c0', '#c8d0c8'], roof: '#a85a3a', rows: 2, sh: '#5a3a26', kup: true, kupC: '#8e9aa6', kupL: '#b8c4ce', drvo: 'c' },
  sz: { zid: ['#e9d3a4', '#e2c894', '#efdcb2', '#dcc08c'], roof: '#c8603a', rows: 2, sh: '#5a3a26', kup: true, kupC: '#8e9aa6', kupL: '#b8c4ce', drvo: 'c', ravno: true }
};
function skylineF(style, seed) {
  // gradić kao grozd: zvonik i (u Italiji) kupola u sredini, kuće sve niže prema rubovima, na krajevima stabla i praznine,
  // da između gradova ostane krajolik
  const S0 = SKYF[style];
  return spr(`skyF${style}${seed}`, () => mk(150, 66, P => {
    const G = 65, r = rnd(seed), zid = S0.zid, MID = 75; let x = 4, n = 0, toranj = false, kupola = !S0.kup;
    const stablo = xx => { if (S0.drvo === 'p') topolaF(P, xx + 4, G, 26 + Math.round(r() * 14)); else if (S0.drvo === 's') smrekaF(P, xx + 6, G, 22 + Math.round(r() * 14)); else cempresF(P, xx + 5, G, 18 + Math.round(r() * 14)); };
    while (x < 140) {
      const d = Math.abs(x + 8 - MID) / MID;
      if (!toranj && x >= MID - 16 && S0.min) { P.R(x + 2, G - 56, 4, 56, '#f4f0e6'); P.R(x + 2, G - 56, 1, 56, '#d8d2c4'); P.R(x, G - 44, 8, 2, '#d8d2c4'); P.T([[x + 1, G - 56], [x + 4, G - 66], [x + 7, G - 56]], '#8a949c'); P.R(x + 4, G - 70, 1, 4, '#e2b84a'); x += 9; toranj = true; continue; }
      if (!toranj && x >= MID - 16) { const tz = style === 'it' ? '#e6c58e' : zid[0], sp = style === 'sl' ? 14 : 8; kamenZid(P, x, G - 52, 10, 52, tz, x); P.R(x, G - 52, 1, 52, shade(tz, -.12)); for (const y of [G - 48, G - 38]) { P.R(x + 2, y, 2, 6, '#3e2e22'); P.R(x + 6, y, 2, 6, '#3e2e22'); }
        P.R(x - 1, G - 53, 12, 1, shade(tz, .08)); const rc = style === 'sl' ? '#8a4a3a' : S0.roof; P.T([[x - 1, G - 53], [x + 5, G - 53 - sp], [x + 11, G - 53]], rc); P.T([[x + 5, G - 53 - sp], [x + 11, G - 53], [x + 5, G - 53]], shade(rc, -.2)); P.X(x + 5, G - 54 - sp, '#e2b84a'); x += 12; toranj = true; continue; }
      if (!kupola && x >= MID + 2) { kamenZid(P, x, G - 28, 26, 28, '#efe2c6', x); P.R(x, G - 28, 26, 1, '#f8efdc'); P.E(x + 13, G - 28, 9, 11, S0.kupC || '#8fa6b8', true); P.E(x + 15, G - 31, 4, 5, S0.kupL || '#b9c9d9', true);
        P.R(x + 11, G - 44, 4, 5, '#efe2c6'); P.X(x + 13, G - 46, '#e2b84a'); P.R(x + 13, G - 51, 1, 5, '#e2b84a'); if (S0.min) { P.X(x + 12, G - 52, '#e2b84a'); P.X(x + 14, G - 52, '#e2b84a'); } else P.R(x + 11, G - 49, 5, 1, '#e2b84a'); P.E(x + 13, G - 18, 3, 3, '#4a3a48'); vrataF(P, x + 11, G - 1, 5, 7); x += 28; kupola = true; continue; }
      if (d > .72) { if (r() < .55) { stablo(x); x += 10; } else x += 6 + Math.round(r() * 6); continue; }
      if (r() < .14) { stablo(x); x += S0.drvo === 's' ? 12 : 9; continue; }
      const w = 13 + Math.round(r() * 8), h = Math.round(12 + (1 - d) * 18 + r() * 8);
      if (S0.ravno) { const t = G - h, zw = zid[n++ % zid.length]; kamenZid(P, x, t, w, h, zw, x); P.R(x, t, 1, h, shade(zw, -.1)); P.R(x - 1, t - 2, w + 2, 2, shade(zw, .1)); for (let k = x + 3; k + 2 < x + w; k += 5) P.lit(k, t + 4, 2, 3, '#3e2c22'); if (r() < .3) P.E(x + Math.floor(w / 2), t - 2, 3, 3, shade(zw, .12), true); x += w + (r() < .3 ? 2 : 0); continue; }
      kucaF(P, x, G, w, h, zid[n++ % zid.length], { rows: S0.rows, roof: S0.roof, sh: S0.sh, loggia: style !== 'sl' && r() < .2, dim: r() < .6 }); x += w + (r() < .3 ? 2 : 0);
    }
  }, { sel: true }));
}
/* gradovi u daljini oko postaja, u stilu zemlje */
const CITYC = { it: [['#e3b77a', '#e9c99a', '#d9b48c'], C2.terra], hr: [['#e9dfc8', '#ddd2b8', '#efe6d0'], C2.roof], al: [['#d2c8b4', '#c9bca2', '#ddd2bd'], '#8a5a42'], gr: [['#f6f4ee', '#ece8de', '#f2efe6'], '#e9e5dc'], tr: [['#e0cfae', '#d6c2a0', '#e8d9bc'], C2.tile], sz: [['#e6cf9f', '#dcc392', '#ecd8ad'], '#d9bf8c'] };
function skyline(style, seed) {
  return spr(`sky${style}${seed}${WINTER}`, () => mk(150, 34, P => {
    const r = rnd(seed), [walls, roof] = CITYC[style]; let x = 0, n = 0;
    while (x < 146) {
      const w = 7 + Math.round(r() * 10), h = 7 + Math.round(r() * 14), wall = walls[n++ % 3], y = 34 - h, kind = r();
      P.R(x, y, w, h, wall);
      if (style === 'gr' || style === 'sz') { if (kind < .18) { P.E(x + w / 2, y, Math.max(2, w / 2 - 1), 3, style === 'gr' ? C2.blue : C2.grey, true); } else P.R(x, y - 1, w, 1, roof); }
      else if (style === 'tr' && kind < .2) { P.E(x + w / 2, y, w / 2, 4, C2.grey, true); if (r() < .5) { P.R(x + w + 1, y - 14, 2, 14 + h, '#efe7da'); P.X(x + w + 1, y - 15, C2.grey); } }
      else if (kind < .14) { P.R(x + 1, y - 12, 5, 12, wall); P.T([[x, y - 11], [x + 3.5, y - 17], [x + 7, y - 11]], roof); }
      else P.T([[x - 1, y + 1], [x + w / 2, y - 4], [x + w + 1, y + 1]], roof);
      for (let wy = y + 3; wy < 32; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) if (r() < .55) P.lit(wx, wy, 1, 2);
      x += w + (r() < .3 ? 2 : 0);
    }
  }, { tex: 'brick', sel: true, snow: WINTER }));
}

/* ===== GRADNJA SVIJETA ===== */
let items = [];
function buildItems() {
  items = [];
  const snow = WINTER;
  const sceneX = ST.map(s => [xKm(s.km) + s.off - 6, xKm(s.km) + s.off + SCN[s.n][0] * (SCN[s.n][3] === 'fine' ? 1 : ZG) + 6]).concat(ST.map(s => [xKm(s.km) - 50, xKm(s.km) - 8]))
    .concat(ZNAM.filter(z => z.fk === 1).map(z => [xKm(z.km) + z.dx - z.w / 2 - 8, xKm(z.km) + z.dx + z.w / 2 + 8]));
  ST.forEach(s => {
    const [w, h, fn, fine] = SCN[s.n];
    if (fine) items.push({ t: 'scn', x: xKm(s.km) + s.off, s: spr('scn' + s.n + snow, () => mk(w, h, fn, { pad: [2, 12, 2, 0], sel: true, snow })), h, fine: true });
    else items.push({ t: 'scn', x: xKm(s.km) + s.off, s: spr('scn' + s.n + snow, () => mk(w, h, fn, { pad: [2, 8, 2, 0], tex: 'brick', sel: true, snow })), h, big: true });
    if (s.n !== 'Jeruzalem') { const name = s.n.toUpperCase(), tw = textW(name) + 6; items.push({ t: 'znak', x: xKm(s.km) - 30 - tw / 2, h: 18, s: spr('sign' + s.n + snow, () => mk(tw, 18, P => { P.R(tw / 2 - 1, 8, 2, 10, '#6b4a2a'); P.R(0, 0, tw, 9, '#f4e4c0'); P.txt(3, 2, name, '#3b2a18'); }, { pad: [0, 3, 0, 0], snow })) }); }
  });
  // putokazi: koliko još do Jeruzalema
  for (let km = 100; km < GOAL; km += 100) {
    let k2 = km, tries = 0;
    while (tries < 8 && (zoneAt(k2).sea || sceneX.some(([a, b]) => xKm(k2) + 46 > a && xKm(k2) < b))) { k2 += 4; tries++; }
    if (tries >= 8) continue;
    const left = String(GOAL - km), x = xKm(k2);
    items.push({ t: 'znak', x, h: 24, s: spr('rs' + left, () => mk(43, 24, P => { P.R(20, 13, 2, 11, '#7a7f88'); P.R(0, 0, 43, 14, '#ffffff'); P.R(1, 1, 41, 12, '#2f5fa8'); P.txt(3, 2, 'JERUZALEM', '#ffffff'); P.txt(Math.round((43 - textW(left + ' KM')) / 2), 8, left + ' KM', '#ffffff'); }, { sel: true })) });
    sceneX.push([x - 4, x + 47]);
  }
  // mačke, ribiči, pastiri i svjetionici
  const npc = (x, key, w, h, fn, extra = {}) => { const fr = [0, 1].map(f => spr(key + f, () => mk(w, h, P => fn(P, f), { sel: true, pad: [0, 8, 0, 0] }))); items.push({ t: 'npc', x, h, s: fr[0], fr, ...extra }); sceneX.push([x - 3, x + w + 3]); };
  const cat = col => (P, f) => { P.E(4, 5, 3, 3, col); P.E(6, 2, 2, 2, col); P.X(5, 0, col); P.X(7, 0, col); P.X(7, 2, OUT); P.R(2, 7, 5, 1, col); P.L(1, 6, 0, f ? 2 : 4, col); };
  const fisher = (P, f) => { P.R(7, 11, 7, 5, '#8a5a32'); P.R(7, 13, 7, 1, '#6b4228'); P.R(8, 4, 5, 7, '#3d6fa8'); P.E(10, 2, 2, 2, SK); P.R(8, 0, 5, 1, '#e3b341'); P.R(9, -1, 3, 1, '#e3b341'); P.R(11, 9, 4, 2, '#2e3a59'); P.L(13, 6, 20, -6 + f, '#6b4a2a'); P.L(20, -5 + f, 21, 3, '#e8e8e8'); };
  const shep = (P, f) => { P.R(3, 6, 5, 9, '#8a6a42'); P.R(3, 6, 5, 2, '#c8b48a'); P.E(5, 3, 2, 2, SK); P.R(3, 0, 5, 2, '#e8e0cc'); P.R(2, 2, 2, 4, '#e8e0cc'); P.R(4, 15, 1, 3, '#5a3a24'); P.R(6, 15, 1, 3, '#5a3a24'); P.L(9, 17, 10, 0, '#6b4a2a'); P.X(9, -1, '#6b4a2a'); P.X(8, -1, '#6b4a2a');
    for (const [x, o] of [[14, 0], [23, 1]]) { P.E(x + 4, 13, 4, 3, '#f4f1ea'); P.E(x + 8, 11 + (f ^ o), 1, 1, '#3a3330'); P.R(x + 1, 16, 1, 2, '#3a3330'); P.R(x + 6, 16, 1, 2, '#3a3330'); } };
  const light = P => { P.T([[2, 36], [3, 10], [7, 10], [8, 36]], '#f4f2ec'); for (const y of [14, 22, 30]) P.T([[2.6, y], [7.4, y], [7.7, y + 4], [2.3, y + 4]], '#d23a30'); P.R(1, 8, 8, 2, '#3a3a44'); P.R(2, 3, 6, 5, '#ffe9a0'); P.R(4, 3, 2, 5, '#fff8d8'); P.R(1, 2, 8, 1, '#3a3a44'); P.T([[2, 2], [5, -2], [8, 2]], '#d23a30'); };
  const stX = n => { const s = ST.find(q => q.n === n); return xKm(s.km) + s.off; };
  npc(stX('Kotor') + 30, 'catO', 9, 8, cat('#e8903a')); npc(stX('Dubrovnik') + 52, 'catG', 9, 8, cat('#8a8a90')); npc(stX('Split') + 62, 'catB', 9, 8, cat('#3a3440')); npc(stX('Carigrad') + 104, 'catW', 9, 8, cat('#f0ece4')); npc(stX('Carigrad') + 6, 'catO2', 9, 8, cat('#e8903a'));
  npc(stX('Zadar') + ZAD_W + 10, 'fish', 22, 16, fisher); npc(stX('Split') + SPL_W + 12, 'fish', 22, 16, fisher); npc(xKm(1171), 'fish', 22, 16, fisher);
  npc(stX('Drač') + DRA_W + 14, 'shep', 32, 18, shep); npc(xKm(520), 'shep', 32, 18, shep); npc(stX('Jafa') - 96, 'shep', 32, 18, shep);
  for (const km of [975, 1065.2, 1168.6]) { const x = Math.round(xKm(km)) - 5; items.push({ t: 'svj', x, h: 36, s: spr('lighthouse', () => mk(10, 36, light, { sel: true, pad: [0, 3, 0, 0] })), beam: [5, 5], big: true }); sceneX.push([x - 3, x + 10 * ZG + 3]); }
  ZONES.forEach((z, zi) => {
    if (z.sea) return;
    const r = rnd(101 + zi * 17), set = PSET[z.p];
    let x = Math.max(xKm(z.a) + 6, -260), end = Math.min(xKm(z.b) - 6, xKm(GOAL) + 500), k = Math.floor(r() * set.length);
    while (x < end) {
      const name = set[k++ % set.length], [w, h, fn, tex, fine] = PROPS[name];
      const wz = w * (fine ? 1 : ZG);   // stari rekviziti su oko 1,5 puta veći; fini se crtaju u pikselima likova
      if (x + wz < end && !sceneX.some(([a, b]) => x + wz > a && x < b)) items.push({ t: 'pr', x, h, s: spr('pr' + name + snow, () => mk(w, h, fn, { tex, sel: true, snow: snow && name !== 'teaTable' })), big: !fine && name !== 'teaTable', fine: !!fine });
      x += wz + (fine ? 2 + r() * 18 : 6 + r() * 34);
    }
  });
  items.sort((a, b) => a.x - b.x);
}
const seaItems = [];
ZONES.filter(z => z.sea).forEach((z, i) => {
  const a = xKm(z.a), b = xKm(z.b), S2 = n => spr('sea' + n, () => mk(SEAP[n][0], SEAP[n][1], SEAP[n][2], { pad: [0, 4, 0, 0], sel: true }));
  const add = (n, x, y) => seaItems.push({ x, y, s: S2(n), n });
  if (i === 0) { add('ferry', a + 140, 114); add('sail', a + 330, 116); add('dolphin', a + 440, 128); }
  if (i === 1) { add('galley', a + 120, 108); add('dolphin', a + 380, 130); add('sail', a + 560, 116); }
  if (i === 2) { add('sail', a + 200, 116); add('galley', a + 520, 108); add('dolphin', a + 820, 128); add('whale', b - 150, 122); }
});
const fgPlants = [];
{ const r = rnd(77); for (let x = -300; x < xKm(GOAL) + 600; x += 12 + Math.round(r() * 30)) { const z = zoneAt(kmX(x)); if (z.sea || !z.p) continue; const set = FGSET[z.p], n = set[Math.floor(r() * set.length)]; fgPlants.push({ x, y: FG + 5 + Math.round(r() * (FS - FG - 7)), n, h: FGP[n][1], w: FGP[n][0] }); } }
const STARS = (() => { const r = rnd(4); return Array.from({ length: 80 }, () => [r(), Math.round(r() * 104), r()]); })();

/* ===== NEBO PO KILOMETRIMA ===== */
const KEYS = [
  { km: 0, top: '#7fb6e6', bot: '#ffe2bc', star: 0, sx: .8, sy: 98, sr: 13, sc: '#ffd889', gl: .75, dk: 0, wm: .06 },
  { km: 150, top: '#5aa8e2', bot: '#d3edf7', star: 0, sx: .7, sy: 58, sr: 11, sc: '#fff2b0', gl: .45, dk: 0, wm: 0 },
  { km: 450, top: '#5ea2da', bot: '#dff0ea', star: 0, sx: .48, sy: 56, sr: 11, sc: '#fff2b0', gl: .45, dk: 0, wm: 0 },
  { km: 760, top: '#6a9ad0', bot: '#f6d8a8', star: 0, sx: .31, sy: 76, sr: 12, sc: '#ffd06b', gl: .55, dk: 0, wm: .07 },
  { km: 935, top: '#3d4277', bot: '#ef8a62', star: .2, sx: .26, sy: 124, sr: 15, sc: '#ff8f55', gl: .9, dk: .14, wm: .2 },
  { km: 1010, top: '#0f1d4a', bot: '#2c3c78', star: 1, sx: .32, sy: 66, sr: 9, sc: '#f4f1dc', gl: .3, dk: .42, wm: 0 },
  { km: 1135, top: '#1a2a62', bot: '#5a4f86', star: .7, sx: .26, sy: 152, sr: 9, sc: '#f4f1dc', gl: .1, dk: .3, wm: .04 },
  { km: 1165, top: '#3a4c8a', bot: '#f0a080', star: .3, sx: .8, sy: 156, sr: 18, sc: '#ffc48a', gl: .25, dk: .14, wm: .12 },
  { km: 1200, top: '#8fd0ea', bot: '#ffe0a0', star: 0, sx: .74, sy: 58, sr: 18, sc: '#ffc94d', gl: 1, dk: 0, wm: .05 }];
function palette(km) {
  let i = 0; while (i < KEYS.length - 2 && km > KEYS[i + 1].km) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = Math.max(0, Math.min(1, (km - a.km) / (b.km - a.km))), o = {};
  for (const k of Object.keys(a)) o[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : mix(a[k], b[k], t);
  if (WINTER) { o.top = mix(o.top, '#9fb2c8', .2); o.bot = mix(o.bot, '#e3eaf2', .3); }
  return o;
}

/* ===== PLATNO ===== */
const cv = $('#cv'), vctx = cv.getContext('2d'), stage = $('#stage');
const lo = document.createElement('canvas'), ctx = lo.getContext('2d');
// SC: koliko CSS piksela ima jedan piksel igre; KD: koliko piksela uređaja (uvijek cijeli broj, zato je oštro)
let Wi = 360, SC = 3, KD = 3, PX = 108, JX = 124, lastLay = '';
/* Scena preko cijelog ekrana: traka scene (H redaka) stoji između prostora za pitanje gore i polja za odgovor dolje
   (OKV, javlja ga igra.js), a iznad nje se nastavlja nebo, ispod zemlja. OY: gdje počinje traka (CSS pikseli), OYd u pikselima
   uređaja. Hodočasnik s glavom (AKT0) i cesta s natpisima (AKT1) uvijek su u slobodnom prostoru, pa kad se na mobitelu
   otvori tipkovnica i ekran postane niži, scena se umanji (zoom out) i sve ostane vidljivo. */
const ZG = 1.5, AKT0 = 60, AKT1 = 160, OKV = { gore: 200, dolje: 100 };   // AKT0: vrh glave, oblačića i letjelica na mobitelu; AKT1: ispod prvog reda natpisa
/* Zoom out tijekom vožnje (Prinz, 13. 12.): kamera se udalji dok vozi auto ili motor, a još više za helikopter i avion, pa oni
   lete puno više. Mjerilo ostaje u cijelim pikselima uređaja (oštro), zato je stvarni zoom najbliži cijeli korak. */
const ZOOMV = { car: .8, moto: .8, heli: .5, jet: .45 };
let ZVOZ = 1;
/* Na računalu s mjerilom 3 (npr. 1280 ili 1366 px širine, bez retine) kamera može dalje samo do mjerila 2, pa bi helikopter i
   avion ostali veći nego na mobitelu. Tada se samo letjelica (s Isusom i hodočasnikom u njoj) dodatno smanji do željenog
   omjera. Dolazi izvan ekrana i nestaje prije nego što se vrati, pa se promjena ne vidi. */
let VZK = 1;
/* Široki ekran (računalo, tablet ili mobitel položeno): kamera se ne udaljava, jer bi se slika pri promjeni mjerila
   trznula (hodočasnik na računalu ne stoji na istom mjestu pri oba mjerila). Umjesto toga slika ostaje ista, likovi uđu u
   vozilo u punoj veličini, a onda se samo vozilo glatko smanji (helikopter i avion dok se dižu) i pred izlazak opet naraste
   (Prinz, 13. 12.). VMJ: koliko se vozilo smanji. */
const VMJ = { car: .72, moto: .72, heli: .5, jet: .45 };
const siroko = () => stage.clientWidth > Hs;
const glatko = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
let VMC = null;   // pomoćno platno za smanjeno vozilo
let OY = 0, OYd = 0, Hs = 360, TOPR = 0, HB = H, PZ = 1.5;   // PZ: koliko su veće zgrade, crkve i drveća (oko 1,5, u cijelim pikselima uređaja)   // TOPR: redaka neba iznad trake; HB: redak do kojeg seže zemlja ispod trake
function layout() {
  const W = stage.clientWidth, dpr = window.devicePixelRatio || 1; Hs = Math.max(160, stage.clientHeight || innerHeight);
  const gore = Math.min(OKV.gore, Hs * .45), dolje = Math.min(OKV.dolje, Hs * .6), slob = Math.max(60, Hs - gore - dolje);
  const stane = slob / (AKT1 - AKT0);   // najveće mjerilo uz koje hodočasnik i cesta stanu u slobodni prostor
  // uski ekran: 5/3, a visok mobitel ili tablet (uspravno, bez tipkovnice) korak veće, da hodočasnik nije sitan
  let want = W >= 1700 ? 4 : W >= 1000 ? 3 : W >= 600 ? (Hs >= W * 1.2 ? 3 : 2) : Hs >= W * 1.6 ? 2 : 5 / 3; want = Math.min(want, stane);
  KD = Math.max(2, Math.round(want * dpr)); if (KD / dpr > stane) KD = Math.max(2, Math.floor(stane * dpr));
  KD0 = KD;
  if (ZVOZ < 1 && KD > 2) KD = Math.max(2, Math.min(KD - 1, Math.round(KD * ZVOZ)));   // vožnja: barem jedan cijeli korak dalje
  const SC0 = SC, OY0 = OY, PX0 = PX;
  SC = KD / dpr; likMjere(KD); Wi = Math.ceil(W / SC); PZ = Math.round(KD * ZG) / KD;
  // cesta stoji odmah iznad polja za odgovor (malo zemlje ispod ceste, kao u igrici po uzoru), a sve nebo iznad ostaje za
  // pitanje i ploče; traka je poravnata na cijele piksele igre
  OY = Math.round((Hs - dolje - AKT1 * SC) / SC) * SC; OYd = Math.round(OY * dpr);
  const key = `${W}|${Hs}|${KD}|${dpr}|${OY}`; if (key === lastLay) return;
  const prvi = !lastLay; lastLay = key;
  // platno scene pokriva cijeli ekran: traka je pomaknuta za TOPR redaka, iznad nje se crta nebo (oblaci, zvijezde, visoke
  // zgrade i letjelice), ispod zemlja do dna ekrana
  TOPR = Math.round(OY / SC); const ROWS = Math.ceil(Hs / SC) + 1; HB = Math.max(H, ROWS - TOPR);
  lo.width = Wi * KD; lo.height = ROWS * KD; ctx.setTransform(KD, 0, 0, KD, 0, TOPR * KD); ctx.imageSmoothingEnabled = false;   // scena u pikselima ekrana, zbog sitnijih piksela lika
  cv.width = Wi * KD; cv.height = Math.ceil(Hs * dpr); cv.style.width = (Wi * KD / dpr) + 'px'; cv.style.height = Hs + 'px';
  vctx.imageSmoothingEnabled = false; PX = Math.max(54, Math.min(124, Math.round(Wi * .3))); JX = PX + 16 + LIK.dx;
  // igra.js po ovome slaže pitanje, ploče i polje za odgovor: nebo = vrh glave, tlo = ispod natpisa, noge = cesta
  const root = document.documentElement.style;
  root.setProperty('--nebo', Math.round(OY + AKT0 * SC) + 'px'); root.setProperty('--noge', Math.round(OY + FEET * SC) + 'px');
  root.setProperty('--tlo', Math.round(OY + AKT1 * SC) + 'px');
  if (!prvi && SC0 && (SC0 !== SC || OY0 !== OY)) zumiraj(SC0 / SC, PX0 * SC0, OY0 + FEET * SC0);   // promjena mjerila ili pomak kamere
}
/* Kad se mjerilo promijeni (npr. otvori se tipkovnica) ili se scena pomakne (stigne ploča s rezultatom), slika se glatko
   umanji, poveća ili pomakne oko hodočasnikovih nogu. */
function zumiraj(k, x0, y0) {
  if (reduce || !cv.animate) return;
  const x = PX * SC, y = OY + FEET * SC, from = `translate(${(x0 - x).toFixed(1)}px,${(y0 - y).toFixed(1)}px) scale(${k.toFixed(4)})`;
  for (const el of [cv, lblWrap]) if (el) { el.style.transformOrigin = `${x}px ${y}px`; el.animate([{ transform: from }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }); }
}
let lblWrap = null;
new ResizeObserver(() => layout()).observe(stage); addEventListener('resize', () => layout()); layout();
const pat = {};
function dith(c) { if (pat[c]) return pat[c]; const p = document.createElement('canvas'); p.width = p.height = 2; const g = p.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1); g.fillRect(1, 1, 1, 1); return (pat[c] = ctx.createPattern(p, 'repeat')); }
const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const draw = (s, x, y) => s.hi ? drawHi(ctx, s, x, y, likP(KD)) : s.z ? ctx.drawImage(s.c, Math.round(x) - s.ox, Math.round(y) - s.oy, s.c.width / s.z, s.c.height / s.z) : ctx.drawImage(s.c, Math.round(x) - s.ox, Math.round(y) - s.oy);
const drawFlip = (s, x, y) => { if (s.hi) { drawHi(ctx, s, x, y, likP(KD), true); return; } ctx.save(); ctx.translate(Math.round(x) + s.w, 0); ctx.scale(-1, 1); ctx.drawImage(s.c, -s.ox, Math.round(y) - s.oy); ctx.restore(); };
// sprajt uvećan z puta, a donji rub sadržaja ostaje gdje bi bio i bez uvećanja: (x, y) je gornji lijevi kut sadržaja pri z = 1
function drawZ(s, x, y, z) { const yb = Math.round(y) + s.h; ctx.drawImage(s.c, Math.round(x) - s.ox * z, yb - (s.h + s.oy) * z, s.c.width * z, s.c.height * z); }
const disc = (r, c) => spr(`d${r}${c}`, () => mk(r * 2 + 1, r * 2 + 1, P => P.E(r, r, r, r, c), { ol: false, shade: false }));
function zoneCol(km, key, span = 5) {
  const z = zoneAt(km), i = ZONES.indexOf(z), own = z[key] || (ZONES[i - 1] || z)[key]; let c = own;
  const blend = (o, d) => { const oc = o && (o[key] || own); if (!oc || oc === own) return; const t = Math.round((.5 - d / span / 2) * 4) / 4; if (t > 0) c = mix(c, oc, t); };
  if (km - z.a < span) blend(ZONES[i - 1], km - z.a); else if (z.b - km < span) blend(ZONES[i + 1], z.b - km);
  return c;
}
function zoneNum(km, key, span = 7) {
  const z = zoneAt(km), i = ZONES.indexOf(z); let v = z[key] || 0;
  if (i > 0 && km - z.a < span) { const p = ZONES[i - 1]; v = (p[key] || 0) + (v - (p[key] || 0)) * (.5 + (km - z.a) / span / 2); }
  if (i < ZONES.length - 1 && z.b - km < span) { const n = ZONES[i + 1]; v += ((n[key] || 0) - v) * (.5 - (z.b - km) / span / 2); }
  return v;
}
/* ===== POZADINA U PLOČICAMA =====
   Daleki greben, planine, brežuljci s poljima i selima te zemlja ispod ceste crtaju se piksel po piksel u pločice od PT stupaca
   i pamte se, pa se u svakoj sličici samo preslikaju. Pločica ovisi samo o položaju u svom sloju (u), pa se slaže bez šavova,
   a doba dana (zalazak, noć) dodaju izmaglica u boji neba i zajednički slojevi boje na kraju. Svjetlo je odozgo i zdesna, kao na
   svim sprajtovima. */
const PT = 128, PLOC = new Map(), PLOC_MAX = 96;
const RGB = {}, rgb = c => RGB[c] || (RGB[c] = hx(c));
const mixA = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
const shA = (A, t) => mixA(A, t < 0 ? [20, 16, 42] : [255, 246, 224], Math.abs(t));
const mod = (a, n) => ((a % n) + n) % n;
function pikseli(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), id = g.createImageData(w, h), a = id.data;
  const X = (x, y, C) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) << 2; a[i] = C[0]; a[i + 1] = C[1]; a[i + 2] = C[2]; a[i + 3] = 255; };
  return { c, X, R(x, y, ww, hh, C) { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) X(i, j, C); }, done() { g.putImageData(id, 0, 0); return c; } };
}
function ploca(id, i, paint) {
  const k = id + i; let p = PLOC.get(k);
  if (p) { PLOC.delete(k); PLOC.set(k, p); return p; }
  p = paint(i); p.i = i; PLOC.set(k, p); if (PLOC.size > PLOC_MAX) PLOC.delete(PLOC.keys().next().value);
  return p;
}
// iscrta vidljive pločice sloja; vraća [pločica, x na ekranu] da se mogu dodati dim i svjetla
function crtajSloj(id, fk, paint, y) {
  const off = Math.round(S.cam * fk) - PX, i0 = Math.floor(off / PT), i1 = Math.floor((off + Wi) / PT), vid = [];
  for (let i = i0; i <= i1; i++) { const p = ploca(id, i, paint), x = i * PT - off; ctx.drawImage(p.c, x, y); vid.push([p, x]); }
  return vid;
}
/* --- Pozadina po uzoru (pikselna slikovnica): čiste siluete s dva do četiri tona, svjetlo odozgo zdesna, sjena dolje lijevo.
   Što je sloj dalje, to je bljeđi i više preuzima boju neba (izmaglica po koracima, crtajSlojT). Krošnje i oblaci su od
   zaobljenih jastučića sjenčanih istim svjetlom, a sprijeda je tamni okvir od grmlja koji vodi pogled prema cesti. --- */
const A_FK = .05, A_TH = 130, B_FK = .13, B_TH = 112, C_FK = .3, C_TH = 78;
const vrh = t => 1 - Math.abs(Math.sin(t));   // oštar vrh planine
// ton točke u krugu polumjera r: 2 = svjetlo (krug pomaknut gore desno), 0 = sjena (polumjesec dolje lijevo), inače 1
const tonK = (dx, dy, r) => { const a = dx - r * .3, b = dy + r * .36, c = dx - r * .14, d = dy + r * .2; return a * a + b * b < r * r * .38 ? 2 : c * c + d * d < r * r * .86 ? 1 : 0; };
// jastučić: krug sa svjetlom gore desno i sjenom dolje lijevo; T = [sjena, osnova, svjetlo]; lim: najniži redak
function jastuk(P, cx, cy, r, T, lim = 1e9) {
  for (let dy = -r; dy <= r; dy++) { const y = cy + dy; if (y > lim) break;
    for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r + r * .8) continue; P.X(cx + dx, y, T[tonK(dx, dy, r)]); } }
}
// crnogorica u katovima: lijeva strana u sjeni, desna na svjetlu, vrh osvijetljen
function jela(P, cx, by, h, T) {
  for (let k = 0; k < h; k++) { const y = by - h + 1 + k, hw = Math.max(0, Math.floor(k * .45) - (k > 3 && k % 3 === 0 ? 1 : 0));
    for (let dx = -hw; dx <= hw; dx++) P.X(cx + dx, y, k === 0 ? T[2] : dx < 0 ? T[0] : dx === hw && hw > 0 ? T[2] : T[1]); }
}
// sloj se iscrta u svoje platno, prekrije bojom neba (samo siluete, ne nebo iza) i tek onda prenese na scenu
const SLOJC = {};
function crtajSlojT(id, fk, paint, y, th, tint, a) {
  let L = SLOJC[id]; if (!L || L.width !== Wi || L.height !== th) { L = SLOJC[id] = document.createElement('canvas'); L.width = Wi; L.height = th; L.g = L.getContext('2d'); }
  const g = L.g; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, Wi, th);
  const off = Math.round(S.cam * fk) - PX, i0 = Math.floor(off / PT), i1 = Math.floor((off + Wi) / PT), vid = [];
  for (let i = i0; i <= i1; i++) { const p = ploca(id, i, paint), x = i * PT - off; g.drawImage(p.c, x, 0); vid.push([p, x]); }
  if (a > 0) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = tint; g.fillRect(0, 0, Wi, th); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  ctx.drawImage(L, 0, y);
  return vid;
}

/* sloj A: najdalje planine, plavkaste, dva tona i svijetli rub grebena */
function hA(u) {
  const kf = kmX(u / A_FK), A = zoneNum(kf, 'amp'), J = zoneNum(kf, 'jag'), sea = zoneNum(kf, 'sea', 10);
  const n = .42 + .2 * Math.sin(u * .0071 + .5) + .12 * Math.sin(u * .019 + 1.7) + J * .3 * vrh(u * .021 + .4) + .07 * vrh(u * .061);
  return Math.max(0, Math.min(A_TH - 2, Math.round((30 + A * .42) * n - sea * 24)));
}
function slojA(i) {
  const P = pikseli(PT, A_TH), u0 = i * PT;
  for (let x = 0; x < PT; x++) {
    const u = u0 + x, h = hA(u); if (h < 1) continue;
    const kf = kmX(u / A_FK), b = mixA(rgb(zoneCol(kf, 'far')), [110, 126, 170], .5), lit = hA(u + 1) <= hA(u - 1), top = A_TH - h, J = zoneNum(kf, 'jag');
    const Lc = shA(b, .14), Bc = shA(b, -.04);
    for (let y = top; y < A_TH; y++) { const d = y - top; let C = lit ? Lc : Bc;
      if (d === 0) C = lit ? shA(b, .32) : shA(b, .07);
      else if (J > .4 && lit && d > 2 && d < h * .4 && mod(u + (d >> 1), 9) === 0) C = Bc;   // žljebovi na osvijetljenoj strani
      P.X(x, y, C); }
  }
  return { c: P.done() };
}

/* sloj B: srednje planine, četiri tona i pukotine niz padinu, šumarci na donjim padinama */
function hB(u) {
  const kf = kmX(u / B_FK), A = zoneNum(kf, 'amp'), J = zoneNum(kf, 'jag'), sea = zoneNum(kf, 'sea', 10);
  const n = .4 + .2 * Math.sin(u * .013 + 2) + .12 * Math.sin(u * .037 + .3) + J * .32 * vrh(u * .034 + 1.1) + J * .1 * vrh(u * .09);
  return Math.max(0, Math.min(B_TH - 2, Math.round((16 + A * .36) * n - sea * 14)));
}
function slojB(i) {
  const P = pikseli(PT, B_TH), u0 = i * PT;
  for (let x = 0; x < PT; x++) {
    const u = u0 + x, h = hB(u); if (h < 1) continue;
    const kf = kmX(u / B_FK), base = mixA(rgb(zoneCol(kf, 'far')), rgb(zoneCol(kf, 'hill')), .35), lit = hB(u + 2) - hB(u - 2) <= 0, top = B_TH - h;
    const T = [shA(base, -.16), base, shA(base, .12), shA(base, .3)];
    for (let y = top; y < B_TH; y++) { const d = y - top; let C = lit ? T[2] : T[0];
      if (d === 0) C = lit ? T[3] : T[1];
      else if (lit && d > 1 && d < h * .75 && mod(u * 2 + d * 3, 17) < 2 && hsh(u >> 3, 7) < .7) C = T[1];   // pukotine na svjetlu
      else if (!lit && d > 1 && d < h * .55 && mod(u * 2 - d * 3, 19) === 0) C = T[1];
      P.X(x, y, C); }
  }
  // šumarci: crnogorica u šumovitim zemljama, okrugle krošnje drugdje
  for (let c = Math.floor(u0 / 4) - 4; c <= Math.floor((u0 + PT) / 4) + 4; c++) {
    const u = c * 4 + Math.floor(hsh(c, 11) * 3), kf = kmX(u / B_FK), z = zoneAt(kf), h = hB(u); if (z.sea || h < 10 || hsh(c >> 3, 15) > .7) continue;
    const forest = zoneNum(kf, 'forest', 4), hill = rgb(zoneCol(kf, 'hill')), tb = mixA(hill, mixA(rgb(zoneCol(kf, 'far')), hill, .35), .5), T = [shA(tb, -.2), shA(tb, -.06), shA(tb, .1)];
    const by = B_TH - 1 - Math.floor(hsh(c, 14) * Math.min(26, h * .45));
    if (forest > .3) jela(P, u - u0, by, 6 + Math.floor(hsh(c, 13) * 7), T); else if (hsh(c, 12) < .45) jastuk(P, u - u0, by, 2 + Math.floor(hsh(c, 13) * 2), T, B_TH - 1);
  }
  return { c: P.done() };
}

/* sloj C: brežuljci s krošnjama, čempresima, maslinama i kućicama */
const hC = u => Math.max(6, Math.round(24 + 8 * Math.sin(u * .016) + 6 * Math.sin(u * .041 + 1.2) + 3 * Math.sin(u * .097 + .4)));
// kućice na brežuljku, u stilu zemlje: [zidovi, krov (null = ravni krov), vrata]
const KUCE = { it: [['#ebc58e', '#e9d3a8', '#dcb486'], '#c8643c'], hr: [['#eee6d2', '#e4dac2'], '#c4513a'], al: [['#e4dac4', '#d8ccb2'], '#9a5a3e'],
  gr: [['#f7f5ef', '#eeede6'], null, '#2f6fb3'], tr: [['#e8d8b6', '#dccaa4'], '#b0583a'], sz: [['#e9d3a4', '#dcc392'], null] };
function kucica(P, x, by, w, stil, r, out) {
  const [walls, roof, door] = KUCE[stil] || KUCE.hr, wall = rgb(walls[Math.floor(r * walls.length)]), wD = shA(wall, -.12), dark = rgb('#3a2c24');
  if (r < .16) { const tx = x + 1; P.R(tx, by - 8, 2, 5, wall); P.X(tx + 1, by - 8, shA(wall, .08)); P.X(tx, by - 6, dark); P.X(tx + 1, by - 10, dark); P.R(tx, by - 9, 3, 1, dark); P.X(tx + 1, by - 11, dark); }   // zvonik s križem
  P.R(x, by - 3, w, 4, wall); P.R(x, by - 3, 1, 4, wD);
  if (roof) { const R0 = rgb(roof), RL = shA(R0, .16), RD = shA(R0, -.16); P.R(x - 1, by - 4, w + 2, 1, RD); P.R(x, by - 5, w, 1, R0); P.R(x + Math.ceil(w / 2), by - 5, Math.floor(w / 2), 1, RL); if (w >= 6) P.R(x + 1, by - 6, w - 2, 1, RL);
    if (r > .35) { P.X(x + w - 2, by - 7, rgb('#6a5a4a')); out.smokes.push([x + w - 2, by - 8]); } }
  else P.R(x - 1, by - 4, w + 2, 1, shA(wall, .12));
  P.X(x + Math.floor(w / 2), by, door ? rgb(door) : dark); P.X(x + Math.floor(w / 2), by - 1, door ? rgb(door) : dark);
  P.X(x + 1, by - 2, dark); out.lights.push([x + 1, by - 2]); if (w >= 7) { P.X(x + w - 2, by - 2, dark); out.lights.push([x + w - 2, by - 2]); }
}
const CEMP = ['#2a4f30', '#36623b', '#4a7d4c', '#5c8f58'].map(rgb);
function cempres(P, x, by, h) { for (let k = 0; k < h; k++) { const y = by - k; if (k < h - 2) { P.X(x - 1, y, CEMP[0]); P.X(x, y, CEMP[1]); P.X(x + 1, y, CEMP[2]); } else if (k === h - 2) { P.X(x, y, CEMP[1]); P.X(x + 1, y, CEMP[2]); } else P.X(x, y, CEMP[3]); } }
function pinija(P, x, by) { P.R(x, by - 4, 1, 5, rgb('#6b4a2a')); jastuk(P, x - 2, by - 6, 3, ['#3f6b3a', '#4f7d45', '#66955a'].map(rgb)); jastuk(P, x + 2, by - 6, 3, ['#3f6b3a', '#4f7d45', '#66955a'].map(rgb)); }
function slojC(i) {
  const P = pikseli(PT, C_TH), u0 = i * PT, out = { lights: [], smokes: [] }, topY = u => C_TH - hC(u), zU = u => zoneAt(kmX(u / C_FK));
  for (let x = 0; x < PT; x++) {
    const u = u0 + x, z = zU(u); if (z.sea || !z.p) continue;
    const kf = kmX(u / C_FK), h = hC(u), t0 = C_TH - h, lit = hC(u + 2) - hC(u - 2) <= 0, base = mixA(rgb(zoneCol(kf, 'hill')), rgb(zoneCol(kf, 'gr')), .35);
    const polja = ['it', 'tr', 'al', 'mk'].includes(z.p), Lc = shA(base, .07), Dc = shA(base, -.08);
    for (let y = t0; y < C_TH; y++) { const d = y - t0; let C = lit ? Lc : Dc;
      if (d === 0) C = shA(base, .24); else if (d === 1) C = shA(C, .08);
      else if (polja && d > 3) { const dw = d + Math.round(2 * Math.sin(u * .035)), band = Math.floor(dw / 6); if (band % 2 && hsh(Math.floor((u + band * 31) / 34), band) < .6) C = shA(C, band % 4 === 1 ? .07 : -.06); }   // široke trake polja
      P.X(x, y, C); }
  }
  // krošnje: sidra u stanicama od 10 stupaca, pa ih susjedne pločice crtaju jednako
  for (let c = Math.floor(u0 / 10) - 2; c <= Math.floor((u0 + PT) / 10) + 2; c++) {
    const u = c * 10 + Math.floor(hsh(c, 21) * 7), z = zU(u); if (z.sea || !z.p) continue;
    const kf = kmX(u / C_FK), p = z.p, hill = rgb(zoneCol(kf, 'hill')), h = hC(u), r = hsh(c, 22), r2 = hsh(c, 23), x = u - u0;
    const green = mixA(hill, [62, 104, 58], .35), TG = [shA(green, -.2), shA(green, -.04), shA(green, .14)];
    const olive = mixA(hill, [140, 152, 108], .45), TO = [shA(olive, -.18), olive, shA(olive, .14)];
    const deep = shA(mixA(hill, [40, 76, 56], .4), -.05), TJ = [shA(deep, -.2), deep, shA(deep, .14)];
    if (['cg', 'al', 'mk', 'sl'].includes(p)) { if (r < .85) jela(P, x, topY(u) + 3, 9 + Math.floor(r2 * 7), TJ); if (hsh(c, 24) < .7) jela(P, x + 5, topY(u + 5) + 8 + Math.floor(hsh(c, 25) * 10), 8 + Math.floor(hsh(c, 26) * 5), TJ); }
    else if (p === 'it') { if (r < .2) cempres(P, x, topY(u) + 2, 8 + Math.floor(r2 * 5)); else if (r < .32) pinija(P, x, topY(u) + 2); else if (r < .8) jastuk(P, x, topY(u) + 2 + Math.floor(r2 * h * .55), 3 + Math.floor(hsh(c, 27) * 2), TG); }
    else if (p === 'hr') { if (r < .16) cempres(P, x, topY(u) + 2, 8 + Math.floor(r2 * 4)); else if (r < .85) jastuk(P, x, topY(u) + 2 + Math.floor(r2 * h * .6), 2 + Math.floor(hsh(c, 27) * 2), TG); }
    else if (p === 'tr') { if (r < .55) jastuk(P, x, topY(u) + 2 + Math.floor(r2 * h * .5), 3, TG); else if (r < .7) cempres(P, x, topY(u) + 2, 9); }
    else { for (let k = 0; k < 2; k++) if (hsh(c, 30 + k) < .7) jastuk(P, x + k * 5, topY(u + k * 5) + 4 + Math.floor(hsh(c, 32 + k) * (h - 8)), 2, TO); if (p === 'gr' && r < .15) cempres(P, x + 2, topY(u + 2) + 2, 9); }
  }
  // kućice
  for (let c = Math.floor(u0 / 64) - 1; c <= Math.floor((u0 + PT) / 64) + 1; c++) {
    const ua = c * 64, z = zU(ua + 32); if (z.sea || !z.p) continue;
    const rk = hsh(c, 400), nk = rk < .45 ? 1 : rk < .6 ? 2 : 0, stil = z.city || 'hr';
    for (let k = 0; k < nk; k++) { const uu = ua + 6 + Math.floor(hsh(c, 410 + k) * 48), w = 6 + Math.floor(hsh(c, 420 + k) * 3), by = topY(uu + (w >> 1)) + 6 + Math.floor(hsh(c, 430 + k) * 10); kucica(P, uu - u0, Math.min(C_TH - 2, by), w, stil, hsh(c, 440 + k), out); }
  }
  out.c = P.done(); return out;
}

/* prednji plan: travnato polje s čupercima, a ispod tamni okvir od grmlja (kao tamne siluete sprijeda na uzorima) */
const Z_TH = 104, Z_Y = FG - 4;
const tamno = g => { const b = mixA(shA(g, -.55), [30, 62, 56], .5); return [shA(b, -.38), shA(b, -.16), b, mixA(b, [128, 156, 92], .32)]; };
function slojZ(i) {
  const P = pikseli(PT, Z_TH), u0 = i * PT, Y = y => y - Z_Y;
  for (let x = 0; x < PT; x++) {
    const wx = u0 + x, km2 = kmX(wx), z = zoneAt(km2); if (z.sea) continue;
    const g = rgb(zoneCol(km2, 'gr', 4)), field = shA(g, -.03), D = tamno(g), edge = FS + Math.floor(hsh(wx >> 1, 51) * 3);
    for (let y = FG - 1; y < edge; y++) P.X(x, Y(y), y === FG - 1 ? shA(g, .16) : y === FG ? shA(g, .05) : field);
    const r2 = hsh(wx, 42); if (r2 > .965) { P.X(x, Y(FG - 2), rgb('#5f8a3e')); P.X(x, Y(FG - 3), rgb(['#f4f1ea', '#f2b134', '#e2573c', '#b39ce0'][Math.floor(r2 * 1000) % 4])); }
    for (let y = edge; y < Z_Y + Z_TH; y++) P.X(x, Y(y), D[0]);
    const bl = hsh(wx, 64) < .55 ? Math.floor(hsh(wx, 65) * 4) + (hsh(wx >> 2, 66) < .4 ? 2 : 0) : 0;   // vlati iznad ruba
    for (let k = 1; k <= bl; k++) P.X(x, Y(edge - k), k === bl ? D[2] : D[1]);
  }
  // čuperci trave u polju: tri vlati, srednja najviša
  for (let c = Math.floor(u0 / 7) - 1; c <= Math.floor((u0 + PT) / 7) + 1; c++) {
    const wx = c * 7 + Math.floor(hsh(c, 3) * 4), z = zoneAt(kmX(wx)); if (z.sea || hsh(c, 4) > .7) continue;
    const g = rgb(zoneCol(kmX(wx), 'gr', 4)), y = FG + 3 + Math.floor(hsh(c, 5) * (FS - FG - 5)), x = wx - u0, Lc = shA(g, .14), Dc = shA(g, -.12);
    P.X(x - 1, Y(y), Lc); P.X(x, Y(y), Lc); P.X(x, Y(y - 1), Lc); P.X(x + 1, Y(y), Lc); P.X(x, Y(y + 1), Dc); P.X(x - 1, Y(y + 1), Dc);
  }
  // grmlje uz rub polja i veći tamni grmovi niže
  for (let c = Math.floor(u0 / 9) - 2; c <= Math.floor((u0 + PT) / 9) + 2; c++) {
    const wx = c * 9 + Math.floor(hsh(c, 61) * 5), z = zoneAt(kmX(wx)); if (z.sea) continue;
    if (hsh(c, 60) > .45) continue; const D = tamno(rgb(zoneCol(kmX(wx), 'gr', 4))), r = 3 + Math.floor(hsh(c, 62) * 6);
    jastuk(P, wx - u0, Y(FS + 3 + Math.floor(hsh(c, 63) * 4)), r, [D[0], D[1], D[2]]);
  }
  // dublje tamnije, u dvije stepenice (bez krugova, da ne izgleda kao kaldrma)
  for (let x = 0; x < PT; x++) { const wx = u0 + x; if (zoneAt(kmX(wx)).sea) continue; const D = tamno(rgb(zoneCol(kmX(wx), 'gr', 4))), y1 = FS + 22 + Math.round(2 * Math.sin(wx * .05)), y2 = FS + 40 + Math.round(2 * Math.sin(wx * .037 + 1));
    for (let y = y1; y < Z_Y + Z_TH; y++) P.X(x, Y(y), y < y2 && (y > y1 || (wx & 1)) ? shA(D[0], -.12) : shA(D[0], -.24)); }
  return { c: P.done() };
}

/* veliki oblaci od jastučića: svaki jastučić sjenčan istim svjetlom, prednji preklapaju stražnje, ravno dno u sjeni */
const CLV = { day: ['#ffffff', '#eaf1f9', '#c6d4e8', '#a6b8d2'], dusk: ['#ffeedd', '#ffc9a6', '#df9a98', '#a87390'], night: ['#7e89b3', '#636e9c', '#4c5583', '#3a4169'], winter: ['#ffffff', '#e8edf4', '#c6d0de', '#a9b5c6'] };
function oblakV(v, pal) {
  return spr(`ov${v}${pal}`, () => {
    const r = rnd(101 + v * 13), big = v < 3, w = big ? 170 + v * 45 : 70 + (v % 3) * 20, h = big ? 70 + (v % 2) * 18 : 32 + (v % 2) * 6, base = h - 3, C = [];
    const n = big ? 9 + v : 5; for (let k = 0; k < n; k++) { const t = (k + .5) / n, rr = Math.round((big ? 9 : 6) + r() * (big ? 6 : 3) + Math.sin(t * Math.PI) * (big ? 9 : 5)); C.push([Math.round(6 + t * (w - 12) + (r() - .5) * 6), base - Math.round(rr * .5), rr]); }
    const m = big ? 6 + v : 2; for (let k = 0; k < m; k++) { const t = .16 + .68 * r(), s = Math.sin(t * Math.PI), rr = Math.round((big ? 11 : 7) + r() * (big ? 8 : 3) + s * (big ? 10 : 4)); C.push([Math.round(t * w), Math.round(base - rr * .45 - s * h * (big ? .38 : .28) - r() * 5), rr]); }
    C.sort((a, b) => a[1] - b[1]);   // gornji su straga, donji sprijeda
    const T = CLV[pal].map(rgb), P = pikseli(w, h);
    for (let y = 0; y <= base; y++) for (let x = 0; x < w; x++) {
      let hit = -1; for (let k = C.length - 1; k >= 0; k--) { const [cx, cy, rr] = C[k]; if ((x - cx) ** 2 + (y - cy) ** 2 <= rr * rr + rr * .8) { hit = k; break; } }
      if (hit < 0) continue; const [cx, cy, rr] = C[hit];
      let t = 2 - tonK(x - cx, y - cy, rr); if (y >= base - 1) t = 3; else if (y >= base - 4 && t < 2) t = 2;
      P.X(x, y, T[t]);
    }
    return { c: P.done(), w, h, ox: 0, oy: 0 };
  });
}
/* ===== NASLIKANA POZADINA (PixelLab, prosinac 2026.) =====
   Svaka postaja i svaki kraj između postaja ima svoju naslikanu sliku (pozadina/*.webp, 688×384). Slika stoji daleko i polako
   klizi (FK_POZ), a između dvije susjedne slike scena se pretapa. Jedan piksel slike je jedan piksel lika (likP), pa su slika i
   likovi iste oštrine; na vrlo širokom ekranu slika se poveća da pokrije ekran, a gdje slika završi, nastavi se zrcalno.
   Red y0 slike (gornji rub puta na slici) stoji na gornjem rubu ceste, a ax je stupac slike (glavna građevina) koji stoji na
   62 % širine ekrana kad je kamera točno na km. Gornji rub slike blago se stapa s nebom iz igre (POZ_FADE); noć i zalazak dodaje render() kao i prije.
   Uz cestu stoje rekviziti iz PixelLaba (REK), u istim pikselima. Dok se slika ne učita (ili ako se ne učita), crta se stara
   pozadina iz koda, pa igra radi i bez slika. */
const STARA_POZ = /[?&]stara-pozadina/.test(location.search);   // za usporedbu: ?stara-pozadina crta staru pozadinu iz koda
const POZ_W = 688, POZ_H = 384, FK_POZ = .1, POZ_FADE = 48, POZ_V = 2, POZ_Y0 = 338;
const POZ = [
  { km: 0, n: 'rim', ax: 207, y0: 334, lbl: [[207, 'Bazilika sv. Petra']] },
  { km: 22, n: 'kampanja', y0: 331 },
  { km: 52, n: 'asiz', ax: 210, y0: 330, lbl: [[188, 'Bazilika sv. Franje'], [370, 'Rocca Maggiore'], [563, 'Bazilika sv. Klare']] },
  { km: 79, n: 'laverna', ax: 420, y0: 314, lbl: [[440, 'La Verna, stigme sv. Franje']] },
  { km: 88, n: 'loreto', ax: 250, y0: 331, lbl: [[238, 'Bazilika Svete kuće']] },
  { km: 100, n: 'italija', y0: 332 },
  { km: 112, n: 'brezje', ax: 240, y0: 335, lbl: [[230, 'Bazilika Marije Pomagaj']] },
  { km: 130, n: 'rijeka', ax: 290, y0: 348, lbl: [[165, 'Trsatska gradina'], [250, 'Gospa Trsatska'], [322, 'Katedrala sv. Vida'], [405, 'Gradski toranj']] },
  { km: 147, n: 'zadar', ax: 430, y0: 332, lbl: [[260, 'Morske orgulje'], [405, 'Sv. Donat'], [555, 'Katedrala sv. Stošije']] },
  { km: 171, n: 'hrvatska', y0: 326 },
  { km: 194, n: 'split', ax: 420, y0: 340, lbl: [[330, 'Dioklecijanova palača'], [490, 'Katedrala sv. Duje']] },
  { km: 227, n: 'hrvatska', y0: 326 },
  { km: 260, n: 'dubrovnik', ax: 400, y0: 335, lbl: [[165, 'Tvrđava Lovrijenac'], [300, 'Vrata od Pila'], [555, 'Minčeta']] },
  { km: 285, n: 'kotor', ax: 400, y0: 345, lbl: [[365, 'Katedrala sv. Tripuna'], [580, 'Tvrđava sv. Ivana']] },
  { km: 310, n: 'crnagora', y0: 332 },
  { km: 339, n: 'drac', ax: 330, y0: 331, lbl: [[185, 'Rimski amfiteatar'], [250, 'Venecijanska kula'], [590, 'Velika džamija']] },
  { km: 362, n: 'albanija', y0: 334 },
  { km: 385, n: 'ohrid', ax: 370, lbl: [[165, 'Samuilova tvrđava'], [260, 'Sv. Sofija'], [470, 'Sv. Ivan Kaneo']] },
  { km: 410, n: 'makedonija', y0: 339 },
  { km: 436, n: 'grcka', y0: 347 },
  { km: 460, n: 'solun', ax: 330, lbl: [[135, 'Bijeli toranj'], [340, 'Sv. Dimitrije'], [435, 'Rotonda sv. Jurja']] },
  { km: 510, n: 'grcka2', y0: 331 },
  { km: 562, n: 'grcka', y0: 347 },
  { km: 620, n: 'anatolija', y0: 334 },
  { km: 664, n: 'carigrad', ax: 320, y0: 337, lbl: [[220, 'Aja Sofija'], [325, 'Obelisk na Hipodromu'], [385, 'Plava džamija'], [625, 'Djevojačka kula']] },
  { km: 700, n: 'nikeja', ax: 400, y0: 335, lbl: [[290, 'Ruševine bazilike'], [397, 'Aja Sofija u Nikeji'], [490, 'Carigradska vrata']] },
  { km: 745, n: 'anatolija', y0: 334 },
  { km: 792, n: 'anatolija2' },
  { km: 838, n: 'efez', ax: 320, y0: 334, lbl: [[48, 'Artemidin stup'], [195, 'Celzijeva knjižnica'], [430, 'Veliko kazalište'], [612, 'Kuća Majke Božje']] },
  { km: 880, n: 'anatolija', y0: 334 },
  { km: 922, n: 'anatolija2' },
  { km: 959, n: 'mira', ax: 300, y0: 340, lbl: [[145, 'Crkva sv. Nikole'], [340, 'Likijske grobnice'], [545, 'Rimsko kazalište']] },
  { km: 1005, n: 'more', y0: 238 },
  { km: 1052, n: 'pafos', ax: 320, y0: 331, lbl: [[185, 'Lučka utvrda'], [310, 'Afroditina stijena'], [435, 'Grobnice kraljeva'], [500, 'Crkva Chrysopolitissa']] },
  { km: 1100, n: 'more', y0: 238 },
  { km: 1178, n: 'jafa', ax: 420, y0: 341, lbl: [[207, 'Svjetionik'], [412, 'Crkva sv. Petra'], [595, 'Toranj sa satom']] },
  { km: 1186, n: 'svetazemlja', y0: 331, lbl: [[855, 'Pastiri i anđeo'], [1030, 'Betlehem'], [1072, 'Špilja s jaslama']] },   // stupci iza 688 su u spoju prema Jeruzalemu (samo u živoj traci)
  // Jeruzalem iznutra (slike iz PixelLaba): Lavlja vrata i početak Križnog puta, tržnica s postajama VI–IX, Golgota
  { km: 1191, n: 'jeruzalem_a', y0: 331, lbl: [[205, 'Ribnjak Betezda'], [248, 'Lavlja vrata'], [357, 'Crkva sv. Ane'], [590, 'Ecce Homo']] },
  { km: 1193.5, n: 'jeruzalem_b', y0: 331, lbl: [[150, 'Križni put'], [408, 'Sv. Veronika']] },
  { km: 1196, n: 'jeruzalem_c', y0: 331, lbl: [[235, 'Bazilika Svetoga groba'], [480, 'Golgota']] },
  { km: 1200, n: 'jeruzalem', ax: 545, y0: 339, lbl: [[103, 'Opatija Usnuća'], [228, 'Jafanska vrata'], [415, 'Davidova kula'], [590, 'Prazan grob']] }];
const POZS = {};
function pozSlika(n) {
  let o = POZS[n]; if (o) return o;
  o = POZS[n] = { ok: false, c: null };
  const im = new Image(); im.decoding = 'async';
  im.onload = () => {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    try { const d = g.getImageData(0, 2, c.width, 6).data, t = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { t[0] += d[i]; t[1] += d[i + 1]; t[2] += d[i + 2]; } o.top = toHex(t.map(v => v / (d.length / 4))); } catch (e) { o.top = null; }   // boja vrha slike, za nebo iznad nje
    const gr = g.createLinearGradient(0, 0, 0, POZ_FADE); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fillRect(0, 0, c.width, POZ_FADE);
    o.c = c; o.ok = true; o.t = performance.now();
  };
  im.onerror = () => { o.err = true; };
  im.src = 'pozadina/' + n + '.webp?v=' + POZ_V;
  return o;
}
// koje se slike vide na ovom km: [[ključ, prozirnost]], prva slika uvijek puna, druga se preko nje pretapa
function pozSegment(km) {
  let i = 0; while (i < POZ.length - 1 && km >= POZ[i + 1].km) i++;
  const A = POZ[i], B = POZ[i + 1];
  if (!B || km <= A.km) return [[A, 1]];
  const g = B.km - A.km, h = Math.min(12, g * .3), t = Math.max(0, Math.min(1, (km - A.km - h) / Math.max(1e-6, g - 2 * h))), s = t * t * (3 - 2 * t);
  return s <= 0 ? [[A, 1]] : s >= 1 ? [[B, 1]] : [[A, 1], [B, s]];
}
// boja neba na vrhu slika koje se vide (da nebo iznad slike bude iste boje), null dok se ne učitaju
function pozNebo(km) {
  const V = svStanje(km); if (V) return V.r.top;
  const seg = pozSegment(km), A = pozSlika(seg[0][0].n), B = seg[1] && pozSlika(seg[1][0].n);
  if (A.ok && A.top && B && B.ok && B.top) return mix(A.top, B.top, seg[1][1]);
  return (A.ok && A.top) ? A.top : (B && B.ok && B.top) ? B.top : null;
}
// mjerilo slike: koliko piksela uređaja ima jedan piksel slike
// slika mora pokriti širinu ekrana; inače je piksel slike velik kao piksel lika, ali na širokim niskim ekranima (računalo)
// toliko manji da iznad ceste stane bar 300 redaka slike (zgrade i postaje cijele, a ne odrezane pri vrhu)
const POZ_VIS = 300;
const pozDp = () => Math.max(Math.ceil(Wi * KD * 1.06 / POZ_W), Math.min(likP(KD), Math.max(1, Math.floor((TOPR + RT + 2) * KD / POZ_VIS))));
let POZ_NA = false;   // crta li se u ovoj sličici naslikana pozadina (umjesto stare)
// koliko je naslikana pozadina spremna: 0 dok se slika ne učita, zatim se 0,4 s pretapa preko stare pozadine do 1
function pozSpremna(km) {
  const seg = pozSegment(km), i = POZ.indexOf(seg[0][0]);
  const treba = new Set();
  for (let k = Math.max(0, i - 1); k <= Math.min(POZ.length - 1, i + 2); k++) { pozSlika(POZ[k].n); treba.add(POZ[k].n); }   // ova, prethodna i dvije sljedeće
  const ucitane = Object.keys(POZS).filter(n => POZS[n].ok);
  if (ucitane.length > 8) for (const n of ucitane) if (!treba.has(n)) delete POZS[n];   // daleke slike se puste iz memorije
  let t = 0; for (const [P] of seg) { const o = pozSlika(P.n); if (o.ok) t = t ? Math.min(t, o.t) : o.t; }   // pretapa se samo prva učitana slika
  return t ? Math.min(1, (performance.now() - t) / 400) : 0;
}
function crtajPozadinu(km, cam, alfa = 1) {
  const seg = pozSegment(km);
  for (const P of POZ) { P._w = 0; P._l = null; }
  if (!seg.some(([P]) => pozSlika(P.n).ok)) return false;
  seg.forEach(([P, a], k) => {
    if (!pozSlika(P.n).ok) return;
    P._w = seg.length === 1 ? 1 : k ? a : 1 - seg[1][1];
    pozCrtaj(P, cam, alfa * (k && pozSlika(seg[0][0].n).ok ? a : 1));
  });
  ctx.globalAlpha = 1;
  return true;
}
// jedna slika na svom mjestu (sidro P), zrcalno nastavljena preko cijele širine
function pozCrtaj(P, cam, alfa = 1) {
  const o = pozSlika(P.n); if (!o.ok) return false;
  const dp = pozDp(), z = dp / KD, Wd = POZ_W * dp, Hd = POZ_H * dp, Wdev = Wi * KD;
  const ax = P.ax == null ? POZ_W / 2 : P.ax, y0 = P.y0 == null ? POZ_Y0 : P.y0;
  const xd = Math.round((Wi * .62 - ax * z - (cam - xKm(P.km)) * FK_POZ) * KD), yl = Math.round((RT + 2 - y0 * z) * KD) / KD;
  P._x = xd / KD; P._z = z;
  ctx.globalAlpha = alfa;
  for (let j = Math.floor(-xd / Wd), j1 = Math.floor((Wdev - xd) / Wd); j <= j1; j++) {
    const x = (xd + j * Wd) / KD;
    if (j % 2 === 0) ctx.drawImage(o.c, x, yl, Wd / KD, Hd / KD);
    else { ctx.save(); ctx.translate(x + Wd / KD, 0); ctx.scale(-1, 1); ctx.drawImage(o.c, 0, yl, Wd / KD, Hd / KD); ctx.restore(); }
  }
  ctx.globalAlpha = 1;
  return true;
}
// more ispod obzora uvijek je s naslikane slike mora (najbliži ključ 'more'), i kad se iznad još pretapa obala
function pozMore(km) {
  let M = null; for (const P of POZ) if (P.n === 'more' && (!M || Math.abs(P.km - km) < Math.abs(M.km - km))) M = P;
  return M && pozSlika(M.n).ok ? M : null;
}
/* ===== ŽIVA POZADINA: naslikana slika rastavljena na slojeve =====
   Duga naslikana traka (vidi SVIJET niže) izrezana je na slojeve (alati/pozadina_slojevi.py → pozadina/sl/<ime>.webp i .json):
   nebo s oblacima, daleko (planine), sredina (brda, polja, ruševine) i blizu (grmlje i trava uz put, grad uz put). Svaki sloj
   ima svoju brzinu, pa kad hodočasnik ide, bliže stvari prolaze brže od daljih; krošnje i trava se njišu (sličice vjetra iz
   alata), oblaci polako plove. Gdje traka ne postoji, crta se naslikana slika postaje kao prije. */
const RAVNA_POZ = /[?&]ravna-pozadina/.test(location.search);   // za usporedbu: ?ravna-pozadina crta naslikanu sliku bez slojeva
const SL_OBL = .0035;   // oblaci plove (piksela slike u milisekundi)
const SLS = {};
let G = ctx;   // platno na koje crtaju slojevi
function slSlika(n) {
  let o = SLS[n]; if (o) { o.u = performance.now(); return o; }
  // u memoriji su najviše tri slike slojeva (trenutna traka, sljedeća koja se učitava unaprijed i ravna postaja): najdavnije
  // korištena se otpušta
  const im0 = Object.keys(SLS); if (im0.length >= 3) { const st = im0.sort((x, y) => (SLS[x].u || 0) - (SLS[y].u || 0))[0]; delete SLS[st]; }
  o = SLS[n] = { ok: false, c: {}, f: {}, u: performance.now() };
  const im = new Image(); im.decoding = 'async';
  Promise.all([fetch('pozadina/sl/' + n + '.json?v=' + POZ_V).then(r => r.json()),
    new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = 'pozadina/sl/' + n + '.webp?v=' + POZ_V; })])
    .then(([m]) => {
      o.m = m; o.im = im; o.top = m.top || null;
      for (const k of ['s', 'b']) { const r = m.sl[k]; if (!r) continue; const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; o.c[k] = c; o.f[k] = -1; }
      o.ok = true; o.t = performance.now();
    }).catch(() => { o.err = true; });
  return o;
}
// sloj sa sličicama vjetra: osnova iz atlasa, preko nje komadi koji se u ovoj sličici razlikuju
// (dug sloj je u atlasu u komadima, sl.<sloj>p, pa se uvijek slaže na svoje platno)
function slSloj(o, k, now) {
  const m = o.m, r = m.sl[k], A = m['an_' + k], kom = m.sl[k + 'p'], ima = A && A.ch.length;
  if (!ima && !kom) return null;
  const f = reduce || !ima ? 0 : Math.floor(now / A.ms) % m.F;
  const c = o.c[k]; if (!c) return null; if (o.f[k] === f) return c;
  o.f[k] = f; const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  if (kom) for (const [ax, ay, sx, w] of kom) g.drawImage(o.im, ax, ay, w, r[3], sx, 0, w, r[3]);
  else g.drawImage(o.im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  if (f) for (const [x, y, w, h, ax, ay] of A.ch) { g.clearRect(x, y - r[4], w, h); g.drawImage(o.im, ax + (f - 1) * w, ay, w, h, x, y - r[4], w, h); }
  return c;
}
// lijevi rub slike P u sloju k (pikseli igre)
function slX(P, k, cam, z, f) { const ax = P.ax == null ? POZ_W / 2 : P.ax; return Wi * .62 - ax * z - (cam - xKm(P.km)) * f; }
// jedan sloj trake na svom mjestu (izvan trake se zrcalno nastavlja, da nikad ne ostane prazno)
function slCrtaj(P, o, k, cam, now, f) {
  const m = o.m, r = m.sl[k], dp = pozDp(), z = dp / KD, Wd = r[2] * dp, Wdev = Wi * KD;
  const yl = Math.round((RT + 2 - m.y0 * z) * KD) / KD, y = yl + r[4] * z, h = r[3] * z;
  const src = slSloj(o, k, now), sx = src ? 0 : r[0], sy = src ? 0 : r[1], S = src || o.im;
  const xd = Math.round(slX(P, k, cam, z, f) * KD);
  for (let j = Math.floor(-xd / Wd), j1 = Math.floor((Wdev - xd) / Wd); j <= j1; j++) {
    const x = (xd + j * Wd) / KD;
    if (j % 2 === 0) G.drawImage(S, sx, sy, r[2], r[3], x, y, Wd / KD, h);
    else { G.save(); G.translate(x + Wd / KD, 0); G.scale(-1, 1); G.drawImage(S, sx, sy, r[2], r[3], 0, y, Wd / KD, h); G.restore(); }
  }
}
/* ===== SVIJET: neprekidni krajolik kroz koji hodočasnik stvarno prolazi =====
   Za dio puta (Rim → Kampanja → Asiz → La Verna → Loreto → Brezje → Rijeka → Zadar → Split → Dubrovnik → Kotor → Drač → Ohrid → Solun → Carigrad, pa druga traka Carigrad → Nikeja → Efez → Mira i treća Jafa → Jeruzalem; more između Mire i Jafe ide ravnim slikama) naslikana je jedna duga traka (alati/slozi_traku.py, pa alati/pozadina_slojevi.py):
   nebo s oblacima (petlja koja polako plovi), daleke planine, srednji plan (brda, polja, ruševine, pinije) i bliži plan
   (grmlje i trava uz put, a u njemu i grad koji stoji uz put). Svaki plan ima svoju brzinu, pa grad, stabla i ruševine dolaze
   zdesna i odlaze ulijevo, a planine se jedva miču. Nema pretapanja ni rezova: iza svega što se pomakne naslikano je ono što
   je stvarno iza (krajolik bez grada), pa se slika ne mijenja nego se kroz nju prolazi. */
// koliko piksela slike prijeđe svaki plan po km puta (nebo, daleko, sredina, blizu); isto na svakom ekranu, pa su gradovi
// i krajevi uvijek na svom km. Cesta prijeđe oko 24 piksela slike po km.
const SV_V = { n: .72, d: 1.44, s: 6, b: 18 };
// trake: na km traka stoji tako da je stupac ax pod hodočasnikom; oznake: koliko je stupaca slika postaje pomaknuta u traci
// susjedne trake imaju isti komad krajolika (iza Carigrada spoj prema Nikeji, na Jafi Jafa i spoj prema naranačama), pa se
// na km 673 i 1178 iz jedne u drugu prelazi bez pretapanja: ekran ostaje isti piksel po piksel
const SV_KRAJ = [{ n: 'put_rim', km: 0, ax: 551, od: -40, do: 673, daljina: [[96, 1], [124, 0]], sredina: [[200, 1], [230, 0]],
  oznake: { rim: 344, asiz: 1277, laverna: 1965, loreto: 2653, brezje: 3789, rijeka: 4925, zadar: 6061, split: 7197, dubrovnik: 8333, kotor: 9469, drac: 10605, ohrid: 11741, solun: 12877, carigrad: 17421 } },
  // Carigrad → Mira: na Carigradu se prva traka pretopi u ravnu sliku, a ova iz nje (prihvat); traka počinje spojem prema Carigradu
  { n: 'put_carigrad', km: 664, ax: 888, od: 673, do: 1178, oznake: { carigrad: 568, nikeja: 1704, efez: 5112, mira: 8520, pafos: 9656, jafa: 10792 } },
  // Jafa → Jeruzalem: judejska brda, Betlehem, Križni put kroz stari grad i Golgota (more od Mire preko Pafosa do Jafe ide ravnim slikama)
  { n: 'put_jafa', km: 1178, ax: 420, od: 1178, do: 1200, predaja: .3, oznake: { jafa: 0, svetazemlja: 1136, jeruzalem_a: 2272, jeruzalem_b: 2840, jeruzalem_c: 3408, jeruzalem: 3976 }, zvijezde: [[2156, 58]] }];
function svStanje(km) {
  if (STARA_POZ || RAVNA_POZ || /[?&]bez-svijeta/.test(location.search)) return null;
  const R = SV_KRAJ.find(x => km >= x.od && km <= x.do + (x.predaja || 0)); if (!R) return null;
  const r = slSlika(R.n); if (!r.ok) return null;
  // iza zadnje postaje trake (do) živa slika se kroz kratak dio puta pretapa u ravnu sliku iste postaje, koja je na
  // samoj postaji na istom mjestu, pa nema skoka
  // na početku trake koja ne kreće od Rima (prihvat) ravna slika prve postaje se isto tako pretapa u živu traku
  const u = Math.max(km > R.do ? (km - R.do) / R.predaja : 0, R.prihvat && km < R.od + R.prihvat ? 1 - (km - R.od) / R.prihvat : 0);
  if (km > R.do - 20) { const nx = SV_KRAJ[SV_KRAJ.indexOf(R) + 1]; if (nx && nx.od - R.do < 1) slSlika(nx.n); }   // sljedeća traka unaprijed
  return { R, r, predaja: u * u * (3 - 2 * u) };
}
// nebo s oblacima: petlja (bez zrcaljenja) koja se pomiče s kamerom i polako plovi
function svNebo(D, cam, now) {
  const o = D.r, m = o.m, r = m.sl.n, dp = pozDp(), z = dp / KD, Wd = r[2] * dp, Wdev = Wi * KD;
  const y = Math.round((RT + 2 - (m.y0 - r[4]) * z) * KD) / KD, h = r[3] * z;
  const off = Math.round(-(cam * SV_V.n * z / K + (reduce ? 0 : now * SL_OBL * z)) * KD), x0 = ((off % Wd) + Wd) % Wd - Wd;
  for (let x = x0; x < Wdev; x += Wd) G.drawImage(o.im, r[0], r[1], r[2], r[3], x / KD, y, Wd / KD, h);
}
// daleko, sredina i blizu; dok kamera stoji i vjetar ne promijeni sličicu, preslika se gotova slika iz međuspremnika
const SVC = { c: document.createElement('canvas'), k: '' };
// prozirnost dalekog ili srednjeg plana po km svijeta: [[km svijeta, prozirnost], ...], između točaka glatko
function svProz(t, w) {
  if (!t) return 1;
  if (w <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (w <= t[i][0]) { const [a, p] = t[i - 1], [b, q] = t[i], u = (w - a) / (b - a); return p + (q - p) * u * u * (3 - 2 * u); }
  return t[t.length - 1][1];
}
function svSprijeda(D, cam, now) {
  const o = D.r, m = o.m, z = pozDp() / KD;
  const fr = [m.an_s, m.an_b].map(A => A && A.ch.length ? Math.floor(now / A.ms) % m.F : 0).join(',');
  const ytop = Math.max(-TOPR, Math.floor(RT + 2 - (m.y0 - Math.min(...['d', 's', 'b'].filter(k => m.sl[k]).map(k => m.sl[k][4]))) * z) - 2), ybot = RT + 6;
  const key = [D.R.n, Math.round(cam * KD), reduce ? 0 : fr, Wi, KD, TOPR, ytop].join('|');
  const Cv = SVC.c, w = Wi * KD, h = (ybot - ytop) * KD;
  if (key !== SVC.k) {
    if (Cv.width !== w || Cv.height !== h) { Cv.width = w; Cv.height = h; }
    const g = Cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(KD, 0, 0, KD, 0, -ytop * KD); g.imageSmoothingEnabled = false;
    G = g;
    for (const k of ['d', 's', 'b']) {
      if (!m.sl[k]) continue;
      const a = svProz(k === 'd' ? D.R.daljina : k === 's' ? D.R.sredina : null, cam / K);   // planina i gorja iza Asiza nestaju u izmaglici
      if (a <= 0) continue;
      g.globalAlpha = a; slCrtaj(D.R, o, k, cam, now, SV_V[k] * z / K); g.globalAlpha = 1;
    }
    G = ctx; SVC.k = key;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(Cv, 0, (ytop + TOPR) * KD); ctx.restore();
  // betlehemska zvijezda nad crkvom Rođenja (na nebu, pa je u kodu): blista i polako treperi
  if (D.R.zvijezde) for (const [sx, sy] of D.R.zvijezde) {
    const x0 = slX(D.R, 'b', cam, z, SV_V.b * z / K) + sx * z, y0 = RT + 2 - (m.y0 - sy) * z;
    if (x0 < -40 || x0 > Wi + 40) continue;
    const t = reduce ? 0 : now / 700, d = Math.round(7 + 2 * Math.sin(t)), e = Math.round(4 + 1.5 * Math.sin(t + 1.3)), P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x0 + x * z, y0 + y * z, w * z, h * z); };
    ctx.globalAlpha = .28 + .1 * Math.sin(t * 1.7); P(-3, -3, 7, 7, '#fff6c8'); ctx.globalAlpha = .5; P(-2, -2, 5, 5, '#fff6c8'); ctx.globalAlpha = 1;
    P(0, -d - 4, 1, 2 * d + 9, '#fffbe6'); P(-d, 0, 2 * d + 1, 1, '#fffbe6');
    for (let k = 1; k <= e; k++) { P(-k, -k, 1, 1, '#fff0b0'); P(k, -k, 1, 1, '#fff0b0'); P(-k, k, 1, 1, '#fff0b0'); P(k, k, 1, 1, '#fff0b0'); }
    P(-1, -1, 3, 3, '#ffffff');
  }
  svZivo(D, cam, now);
  // natpisi znamenitosti (grad je u bližem planu) prate bliži plan
  for (const P of POZ) { P._w = 0; P._l = null; }
  for (const [n, dx] of Object.entries(D.R.oznake || {})) {
    const P = POZ.find(p => p.n === n); if (P) { P._x = slX(D.R, 'b', cam, z, SV_V.b * z / K) + dx * z; P._z = z; P._w = 1; }
  }
}
/* ===== ŽIVI KRAJOLIK uz živu traku =====
   More svjetluca (danju sunce, noću mjesec), galebovi kruže nad morem, iz dimnjaka se diže dim, pastirska vatra plamsa,
   oko anđela i nad jaslama blago sja, noću se u gradovima pale prozori, a svjetionici bacaju snop svjetla. Gdje je more i
   gdje su prozori slaže alat pozadina_slojevi.py u json trake (zivo), a dimnjaci, vatre i svjetionici su zadani ručno.
   Sve se crta u pikselima slike (poravnato s njima), pa ostaje oštro kao i slika. */
const ZV = { D: null, P2: null };
function zvPripremi(m) {
  if (m._zv) return m._zv;
  const z = m.zivo || { more: { c: [8, 4], r: [] }, prozori: [], efekti: [] }, [cw, chh] = z.more.c;
  const redovi = z.more.r.map(r => ({ r: r[0], s: r.slice(1) })), jata = [];
  // jato galebova nad svakim većim komadom mora blizu obzora, najviše jedno na ~400 stupaca
  for (const { r, s } of redovi) {
    if (r * chh < 130 || r * chh > 250) continue;
    for (let i = 0; i < s.length; i += 2) { const a = s[i] * cw, w = s[i + 1] * cw; if (w < 96) continue; for (let x = a + 48; x < a + w - 40; x += 420) if (!jata.some(j => Math.abs(j.x - x) < 320)) jata.push({ x, y: r * chh - 30, f: hsh(x, r) * 6.28, n: 2 + Math.floor(hsh(r, x) * 3) }); }
  }
  return (m._zv = { cw, chh, redovi, jata, proz: z.prozori || [], ef: z.efekti || [] });
}
// položaj trake na ekranu i crtanje piksela slike (stupac, redak, širina, visina u pikselima slike) točno na piksele uređaja
function zvOkvir(D, cam) {
  const m = D.r.m, z = pozDp() / KD, xb = Math.round(slX(D.R, 'b', cam, z, SV_V.b * z / K) * KD) / KD, y0 = Math.round((RT + 2 - m.y0 * z) * KD) / KD;
  const P = (c, r, w, h, col) => { const x = Math.round((xb + c * z) * KD), y = Math.round((y0 + r * z + TOPR) * KD); ctx.fillStyle = col; ctx.fillRect(x, y, Math.max(1, Math.round((xb + (c + w) * z) * KD) - x), Math.max(1, Math.round((y0 + (r + h) * z + TOPR) * KD) - y)); };
  const X = c => (xb + c * z + 0) * KD, Y = r => (y0 + r * z + TOPR) * KD;
  return { m, z, xb, y0, P, X, Y, Z: zvPripremi(m) };
}
// ispod zatamnjenja noći: odsjaji na moru, galebovi, dim i plamen
function svZivo(D, cam, now) {
  ZV.D = D; if (reduce) return;
  const P2 = ZV.P2 || palette(kmX(cam)), noc = P2.star > .5, t = now / 1000, O = zvOkvir(D, cam), { z, xb, P, Z } = O, { cw, chh } = Z;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  // more svjetluca: u nasumičnim ćelijama mora na trenutak zablista kratka svijetla crtica
  const c0 = Math.floor(-xb / z / cw) - 1, c1 = Math.ceil((Wi - xb) / z / cw) + 1, boja = noc ? '#e6eeff' : '#ffffff', jak = noc ? .55 : P2.wm > .1 ? .8 : 1;
  for (const { r, s } of Z.redovi) for (let i = 0; i < s.length; i += 2) {
    const a = Math.max(s[i], c0), b = Math.min(s[i] + s[i + 1], c1);
    for (let c = a; c < b; c++) {
      const h = hsh(c * 7 + 3, r); if (h > .55) continue;
      const ph = (t / (2.4 + h * 6) + hsh(c, r * 3 + 1)) % 1; if (ph > .24) continue;
      const k = Math.sin(ph / .24 * Math.PI), w = 1 + Math.round(k * 2.4), dx = Math.floor(hsh(c, r + 7) * (cw - 3));
      ctx.globalAlpha = (.3 + .6 * k) * jak; P(c * cw + dx + ((3 - w) >> 1), r * chh + Math.floor(hsh(r, c + 5) * chh), w, 1, boja);
    }
  }
  ctx.globalAlpha = 1;
  // galebovi: danju lagano kruže nad morem, svako malo zamahnu krilima
  if (P2.star < .35) for (const j of Z.jata) {
    const sx = xb + j.x * z; if (sx < -200 || sx > Wi + 200) continue;
    for (let g = 0; g < j.n; g++) {
      const f = j.f + g * 2.3, cx = Math.round(j.x + Math.sin(t * .12 + f) * 52 + g * 15), cy = Math.round(j.y + Math.sin(t * .29 + f * 1.7) * 8 - g * 6), up = Math.floor(t * 3.2 + f * 2) % 3 === 0;
      P(cx, cy, 1, 1, '#eef1f4');
      if (up) { P(cx - 2, cy - 1, 2, 1, '#ffffff'); P(cx + 1, cy - 1, 2, 1, '#ffffff'); P(cx - 3, cy - 2, 1, 1, '#8d96a3'); P(cx + 3, cy - 2, 1, 1, '#8d96a3'); }
      else { P(cx - 2, cy, 2, 1, '#ffffff'); P(cx + 1, cy, 2, 1, '#ffffff'); P(cx - 3, cy + 1, 1, 1, '#8d96a3'); P(cx + 3, cy + 1, 1, 1, '#8d96a3'); }
    }
  }
  // dim iz dimnjaka i iznad vatre: oblačići se dižu, rastu, vjetar ih nosi udesno i nestaju
  for (const e of Z.ef) {
    if (e[0] !== 'dim' && e[0] !== 'vatra') continue;
    const sx = xb + e[1] * z; if (sx < -120 || sx > Wi + 120) continue;
    const vis = e[0] === 'vatra' ? 4 : 2;
    for (let k = 0; k < 9; k++) {
      const ph = (t * .17 + k / 9 + hsh(e[1], k) * .5) % 1, sz = 1 + Math.round(ph * 3.2), x = e[1] + Math.round(ph * 12 + Math.sin(ph * 5 + k) * 1.4) - (sz >> 1), y = e[2] - vis - Math.round(ph * 30);
      ctx.globalAlpha = (1 - ph) ** .8 * .78 * Math.min(1, ph / .08); P(x, y, sz, sz, noc ? '#a3a9bd' : '#f4f1ea');
      if (sz > 2) { ctx.globalAlpha *= .6; P(x + 1, y - 1, sz - 2, 1, '#ffffff'); }
    }
    ctx.globalAlpha = 1;
    if (e[0] === 'vatra') {   // plamen: tri stupca koji titraju (crvena, narančasta, žuta, bijeli vrh)
      const fr = Math.floor(t * 10 + hsh(e[1], 2) * 10);
      [-1, 0, 1].forEach((dx, i) => {
        const h = (i === 1 ? 3 : 1) + Math.floor(hsh(fr, i + 11) * (i === 1 ? 3 : 2));
        for (let y = 0; y < h; y++) P(e[1] + dx, e[2] - y, 1, 1, y === 0 ? '#e2401e' : y >= h - 1 ? (i === 1 ? '#fff3b0' : '#ffd24a') : y > h / 2 ? '#ffd24a' : '#ff8a2a');
      });
    }
  }
  ctx.restore();
}
// iznad zatamnjenja noći (svjetlo): prozori, sjaj vatre, anđela i jaslica, svjetionici sa snopom
function svZivoSvjetla(now, P2) {
  const D = ZV.D; ZV.D = null; if (!D) return;
  const t = reduce ? 0 : now / 1000, O = zvOkvir(D, S.cam), { z, xb, P, X, Y, Z } = O, tama = P2.dk, kraj = (Wi + 40 - xb) / z, poc = (-40 - xb) / z;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sjaj = (cx, cy, r, col, a) => {   // mekani krug svjetla
    const x = X(cx + .5), y = Y(cy + .5), R = r * z * KD, g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - R, y - R, 2 * R, 2 * R); ctx.globalAlpha = 1;
  };
  // prozori u gradovima: noću ih se upali većina, poneki se ugasi pa opet upali
  if (tama > .1 && Z.proz.length) {
    const a = Math.min(1, (tama - .1) * 4);
    for (const [x, y, w, h] of Z.proz) {
      if (x + w < poc || x > kraj || hsh(x, y) > .72) continue;
      if (hsh(Math.floor(t / 7 + hsh(y, x) * 9), x * 31 + y) < .06) continue;
      ctx.globalAlpha = a * .95; P(x, y, w, h, '#ffcf6a');
      if (w * h > 1) { ctx.globalAlpha = a * .8; P(x + (w > 1 ? 1 : 0), y + (h > 2 ? 1 : 0), 1, 1, '#fff1c0'); }
    }
    ctx.globalAlpha = 1;
  }
  for (const e of Z.ef) {
    if (e[1] < poc - 120 || e[1] > kraj + 120) continue;
    if (e[0] === 'vatra') sjaj(e[1], e[2] - 1, 9, 'rgba(255,170,70,1)', .22 + .06 * Math.sin(t * 7) + .04 * Math.sin(t * 13) + tama * .3);
    else if (e[0] === 'sjaj') sjaj(e[1], e[2], e[3], e[4], .2 + .1 * Math.sin(t * 1.3 + e[1]));
    else if (e[0] === 'svjetionik') {
      const noc = Math.min(1, Math.max(0, (tama - .04) * 3));
      sjaj(e[1], e[2], 4 + noc * 3, 'rgba(255,240,180,1)', .25 + noc * .45 + .1 * Math.sin(t * 2));
      if (noc > 0) {   // snop se okreće: kad je okrenut prema nama je kratak i jak, sa strane dug i blijed
        const k = Math.sin(t * .9), smj = k >= 0 ? 1 : -1, dul = (30 + 110 * Math.abs(k)) * z * KD, x = X(e[1] + .5), y = Y(e[2] + .5), sir = (2 + 5 * (1 - Math.abs(k))) * z * KD;
        const g = ctx.createLinearGradient(x, y, x + smj * dul, y); g.addColorStop(0, 'rgba(255,244,200,.5)'); g.addColorStop(1, 'rgba(255,244,200,0)');
        ctx.globalAlpha = noc * (.35 + .4 * Math.abs(k)); ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x, y - z * KD); ctx.lineTo(x + smj * dul, y - sir); ctx.lineTo(x + smj * dul, y + sir); ctx.lineTo(x, y + z * KD); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
  }
  ctx.restore();
}
/* šaljiva zastava na vrhu zvonika sv. Duje u Splitu: platno s natpisom vijori se s motke na lijevom kutu vijenca zvonika
   (stupci platna titraju gore-dolje, sve jače prema slobodnom kraju, uz blagu sjenu nabora); crta se i uz živu traku i uz
   ravnu sliku Splita. x: stupac motke u slici postaje, y i y1: vrh i dno motke (redci slike) */
const ZASTAVE = [{ n: 'split', x: 479, y: 37, y1: 69, redci: ['SVETI DUJE', 'NEĆE NI DA ČUJE', 'A ČA ĆU MU JA'] }];
function zastavaPlatno(Z) {
  if (Z.c) return Z.c;
  const W = Math.max(...Z.redci.map(textW)) + 8, H = 12 + 7 * (Z.redci.length - 1), c = document.createElement('canvas');
  c.width = W; c.height = H; const g = c.getContext('2d'), X = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const obr = '#74362c', crv = '#9b4f40', bij = '#faf0dc';
  X(0, 0, obr, W, H); X(1, 1, crv, W - 2, 1); X(1, H - 2, crv, W - 2, 1); X(1, 2, bij, W - 2, H - 4);
  Z.redci.forEach((t, r) => {
    let x = (W - textW(t)) >> 1; const y = 4 + 7 * r;
    for (const ch of t) {
      const gl = (GL[ch.normalize('NFD')[0]] || GL[' ']).split('|');
      gl.forEach((red, yy) => [...red].forEach((v, xx) => v === '#' && X(x + xx, y + yy, obr)));
      if (ch === 'Č' || ch === 'Š' || ch === 'Ž') { X(x, y - 2, obr); X(x + 2, y - 2, obr); X(x + 1, y - 1, obr); }
      if (ch === 'Ć') { X(x + 2, y - 2, obr); X(x + 1, y - 1, obr); }
      x += gl[0].length + 1;
    }
  });
  return (Z.c = c);
}
function zastave(now) {
  if (!POZ_NA) return;
  for (const Z of ZASTAVE) {
    const P = POZ.find(p => p.n === Z.n); if (!P || !(P._w > 0) || P._x == null || !P._z) continue;
    const c = zastavaPlatno(Z), W = c.width, H = c.height, z = P._z, sn = v => Math.round(v * KD) / KD;
    const X = P._x, Y = RT + 2 - (P.y0 == null ? POZ_Y0 : P.y0) * z, px = X + Z.x * z;
    if (px + 2 * z < 0 || px - (W + 2) * z > Wi) continue;
    ctx.fillStyle = '#3a2a22'; ctx.fillRect(sn(px), sn(Y + Z.y * z), z, sn((Z.y1 - Z.y) * z));   // motka
    ctx.fillStyle = '#e0b84e'; ctx.fillRect(sn(px), sn(Y + (Z.y - 1) * z), z, z);                    // zlatna kugla
    const t = reduce ? 0 : now / 300;
    for (let i = 0; i < W; i++) {
      const d = W - i, k = Math.min(1, d / 10), dy = reduce ? 0 : Math.round(1.6 * Math.sin(t - d * .14) * k), cx = sn(px - d * z), cy = sn(Y + (Z.y + 1 + dy) * z);
      ctx.drawImage(c, i, 0, 1, H, cx, cy, z, H * z);
      if (!reduce) { const s = Math.cos(t - d * .14) * k; if (Math.abs(s) > .55) { ctx.fillStyle = s > 0 ? 'rgba(70,30,30,.13)' : 'rgba(255,255,255,.12)'; ctx.fillRect(cx, cy, z, H * z); } }
    }
  }
}
/* ===== CESTA U SITNIM PIKSELIMA =====
   Cesta se slaže u komadima od CW sitnih piksela (sitni piksel = piksel naslikane slike, pozDp() piksela uređaja), a svaki
   piksel ovisi samo o svom mjestu na putu (hash), pa se komadi bez šava nastavljaju. Zemljana cesta ima dvije kolotečine,
   kamenčiće, sitnu zrnatost i istrošenu bijelu isprekidanu crtu; rimska kaldrma (ROMAN) ima kamene ploče u tri reda, svaka
   sa svojim tonom, svjetlim gornjim i tamnim donjim rubom, fuge s ponekom travkom i mahovinom te pokoju pukotinu; na oba
   kraja kaldrme kamenje postupno nestaje u zemlji. Uz gornji i donji rub cesta je obrubljena vlatima trave. */
const CW = 192, CESTA = new Map();
const CP = { zemlja: ['#c2ab86', '#c8b28d', '#bca47f', '#cdb894', '#b7a07b'], kol: ['#ad966f', '#a48d68', '#b29b75'], kam: ['#e3d3b2', '#9a8463', '#d8c6a2'],
  rub: '#8f7b5c', rubS: '#a99270', crta: ['#f5ead2', '#ece0c6', '#d9caa8'],
  ploca: ['#b5ae9e', '#aaa393', '#a29a89', '#b0a690', '#a7a296', '#bab3a2'], fuga: '#6f685c', fugaS: '#5f594f', mah: ['#6f8a4a', '#83a05a', '#5d7a40'] };
function cestaKomad(c, f) {
  const hR = Math.max(6, Math.floor((RB - RT) * KD / f)), key = c + '|' + f + '|' + KD + '|' + hR;
  let o = CESTA.get(key); if (o) return o;
  const cv2 = document.createElement('canvas'); cv2.width = CW; cv2.height = hR;
  const g = cv2.getContext('2d'), I = g.createImageData(CW, hR), D = I.data, put = (x, y, col) => { const k = (y * CW + x) * 4, a = hx(col); D[k] = a[0]; D[k + 1] = a[1]; D[k + 2] = a[2]; D[k + 3] = 255; };
  const s = f / KD, R0 = xKm(ROMAN[0]), R1 = xKm(ROMAN[1]), TL = 90;   // sitni piksel u pikselima igre; prijelaz kaldrme u zemlju
  const kald = wx => { const a = (wx - (R0 - TL / 2)) / TL, b = ((R1 + TL / 2) - wx) / TL, t = Math.max(0, Math.min(1, a, b)); return t * t * (3 - 2 * t); };
  const yc0 = Math.round((140 - RT) * KD / f), yc1 = Math.max(yc0 + 1, Math.round((142 - RT) * KD / f));   // crta: redovi 140-142 igre
  const kolY = [Math.round(hR * .3), Math.round(hR * .74)], rh = Math.max(4, Math.round((hR - 2) / 3));
  // ploče: tri reda od retka 1; u svakom redu fuge otprilike svakih 9-15 sitnih piksela, pomaknute od reda do reda
  const J = (m, r) => m * (11 + r) + Math.floor(hsh(m, 70 + r) * 5) - 2 + r * 5;
  const PW = 11, PH = 6, PL = new Map();
  const ploca = (U, y) => {   // [id ploče, je li piksel u fugi]
    const k = U * 64 + y; let v = PL.get(k); if (v) return v;
    const i0 = Math.floor(U / PW), j0 = Math.floor((y - 1) / PH); let d1 = 1e9, d2 = 1e9, id = 0;
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
      const px = i * PW + 1 + hsh(i, j * 3 + 1) * (PW - 2), py = 1 + j * PH + .5 + hsh(i, j * 3 + 2) * (PH - 1), d = (U - px) ** 2 + ((y - py) * 1.7) ** 2;
      if (d < d1) { d2 = d1; d1 = d; id = i * 4096 + j; } else if (d < d2) d2 = d;
    }
    v = [id, Math.sqrt(d2) - Math.sqrt(d1) < 1.15]; PL.set(k, v); return v;
  };
  for (let x = 0; x < CW; x++) {
    const U = c * CW + x, wx = U * s, kp = kald(wx), gr = zoneCol(kmX(wx), 'gr', 4), grL = shade(gr, .12), grD = shade(gr, -.14);
    for (let y = 0; y < hR; y++) {
      // zemlja
      const n = hsh(U, y * 7 + 1); let col = CP.zemlja[n < .5 ? 0 : n < .7 ? 1 : n < .85 ? 2 : n < .93 ? 3 : 4];
      for (const ky of kolY) { const kk = ky + Math.round(Math.sin(U * .045 + ky) * .8); if (y === kk || (y === kk + 1 && hsh(U, ky) < .5)) col = CP.kol[Math.floor(hsh(U, y + 40) * 3)]; }
      const kc = Math.floor(U / 5), kh = hsh(kc, 81 + y);   // kamenčići: svijetli gore, tamni dolje
      if (kh < .022) col = CP.kam[0]; else if (kh > .985 && y > 1) col = CP.kam[1]; else if (kh > .975) col = CP.kam[2];
      const ul = wx - Math.floor(wx / 16) * 16;
      if (kp < .05 && y >= yc0 && y < yc1 && ul < 8) { const w = hsh(U, y + 90); col = w < .04 ? CP.zemlja[0] : CP.crta[ul < s || ul > 8 - 2 * s ? 2 : w < .15 ? 1 : 0]; }
      // kaldrma: nepravilne kamene ploče (svaki piksel pripada najbližem središtu ploče), između njih fuge
      if (kp > 0 && y >= 1 && y < hR - 1) {
        const [id, rubP] = ploca(U, y);
        if (hsh(id, 99) < kp) {
          const base = shade(CP.ploca[Math.floor(hsh(id, 50) * CP.ploca.length)], (hsh(id, 51) - .5) * .14);
          let p = base;
          if (rubP) p = hsh(U, y + 60) < .13 ? CP.mah[Math.floor(hsh(U, y) * 3)] : CP.fuga;
          else if (ploca(U, y - 1)[0] !== id || ploca(U - 1, y)[0] !== id) p = shade(base, .17);
          else if (ploca(U, y + 1)[0] !== id || ploca(U + 1, y)[0] !== id) p = shade(base, -.15);
          else if (hsh(U, y + 5) < .07) p = shade(base, hsh(U, y) < .5 ? .07 : -.09);
          if (hsh(id, 200) < .12 && Math.abs((U - y) % 9) === 0 && hsh(U, y + 300) < .7) p = shade(base, -.28);   // pukotina
          col = p;
        } else if (kp > .02 && !rubP && (ploca(U, y - 1)[0] !== id || ploca(U - 1, y)[0] !== id)) col = shade(col, -.12);   // rupa iza ploče
      }
      // rubovi: tamni brid gore, svjetliji dolje, i vlati koje vise preko ruba
      if (y === 0) col = CP.rub; else if (y === 1 && kp < .5) col = CP.rubS; else if (y === hR - 1) col = shade(CP.rubS, -.05);
      const bg = hsh(U, 13); if (bg < .34 && y < 1 + Math.floor(hsh(U, 14) * 4)) col = y === 0 || hsh(U, 15) < .5 ? gr : grL;
      const bd = hsh(U, 17); if (bd < .3 && y >= hR - 1 - Math.floor(hsh(U, 18) * 3)) col = hsh(U, 19) < .5 ? grD : gr;
      put(x, y, col);
    }
  }
  g.putImageData(I, 0, 0); o = { c: cv2, hR };
  if (CESTA.size > 80) CESTA.delete(CESTA.keys().next().value);
  CESTA.set(key, o); return o;
}
// travnati rub ispod ceste u sitnim pikselima: zrnata trava, kratke vlati, djetelina, pokoji cvjetić i kamenčić
const TRAVA = new Map();
function travaKomad(c, f) {
  const hT = Math.max(4, Math.floor((FS - FG) * KD / f)), key = c + '|' + f + '|' + KD + '|' + hT;
  let o = TRAVA.get(key); if (o) return o;
  const cv2 = document.createElement('canvas'); cv2.width = CW; cv2.height = hT;
  const g = cv2.getContext('2d'), I = g.createImageData(CW, hT), D = I.data, s = f / KD;
  const put = (x, y, A) => { if (y < 0 || y >= hT) return; const k = (y * CW + x) * 4; D[k] = A[0]; D[k + 1] = A[1]; D[k + 2] = A[2]; D[k + 3] = 255; };
  const svj = Math.max(1, Math.round(KD / f));   // svijetli prvi red polja (kao FG - 1 u pikselima igre)
  for (let x = 0; x < CW; x++) {
    const U = c * CW + x, wx = U * s, z = zoneAt(kmX(wx)); if (z.sea) continue;
    const gA = rgb(zoneCol(kmX(wx), 'gr', 4)), field = shA(gA, -.03), T = [field, shA(gA, .03), shA(gA, -.08), shA(gA, .1), shA(gA, -.15)];
    for (let y = 0; y < hT; y++) { const n = hsh(U, y * 5 + 3); put(x, y, y < svj ? shA(gA, .16) : y < 2 * svj ? shA(gA, .05) : n < .62 ? T[0] : n < .8 ? T[1] : n < .93 ? T[2] : T[3]); }
    const v = hsh(U, 401);   // kratke vlati: tamnija osnova, svjetliji vrh
    if (v < .3) { const y0 = 2 * svj + Math.floor(hsh(U, 402) * (hT - 2 * svj)), h = 2 + Math.floor(hsh(U, 403) * 3); for (let k = 0; k < h; k++) put(x, y0 - k, k === h - 1 ? T[3] : k ? T[2] : T[4]); }
    const q = hsh(Math.floor(U / 3), 404 + Math.floor(hsh(U >> 2, 9) * 3));
    if (q < .02) { const y0 = 2 * svj + Math.floor(hsh(U, 405) * (hT - 3 * svj)); put(x, y0, hx(['#f4f1ea', '#f2c14e', '#e2573c', '#b39ce0'][Math.floor(hsh(U, 406) * 4)])); put(x, y0 + 1, T[4]); }
    else if (q > .985) { const y0 = 2 * svj + Math.floor(hsh(U, 407) * (hT - 3 * svj)); put(x, y0, hx('#cfc6b6')); put(x, y0 + 1, hx('#8a8276')); }
  }
  g.putImageData(I, 0, 0); o = { c: cv2, hT };
  if (TRAVA.size > 80) TRAVA.delete(TRAVA.keys().next().value);
  TRAVA.set(key, o); return o;
}
function crtajTravu(w0) {
  const f = pozDp(), Kp = KD / f, c0 = Math.floor(Math.floor(w0 * Kp) / CW), c1 = Math.floor((w0 + Wi) * Kp / CW);
  for (let c = c0; c <= c1; c++) { const o = travaKomad(c, f); ctx.drawImage(o.c, (c * CW * f - w0 * KD) / KD, FG - 1, CW * f / KD, o.hT * f / KD); }
}
function crtajCestu(w0) {
  const f = pozDp(), Kp = KD / f;   // sitnih piksela po pikselu igre
  R(0, RT, Wi, RB - RT, CP.zemlja[0]);
  const U0 = Math.floor(w0 * Kp), c0 = Math.floor(U0 / CW), c1 = Math.floor((w0 + Wi) * Kp / CW);
  for (let c = c0; c <= c1; c++) { const o = cestaKomad(c, f); ctx.drawImage(o.c, (c * CW * f - w0 * KD) / KD, RT, CW * f / KD, o.hR * f / KD); }
}
/* rekviziti uz cestu iz PixelLaba: list (pozadina/rek_*.webp) i pravokutnici [x, y, w, h] u listu; dno pravokutnika je tlo */
const REK = {
  alpe: [[0, 40, 69, 176], [75, 115, 114, 101], [195, 127, 61, 89], [266, 170, 81, 46], [357, 177, 80, 39], [445, 171, 67, 45]],
  asiz: [[3, 25, 40, 168], [54, 85, 107, 108], [169, 117, 124, 76], [302, 161, 89, 32], [405, 115, 33, 78], [451, 161, 61, 32]],
  balkan: [[0, 30, 47, 166], [54, 112, 78, 84], [140, 111, 108, 85], [255, 109, 67, 87], [336, 127, 54, 69], [401, 143, 36, 53], [450, 161, 62, 35]],
  dalmacija: [[51, 175, 94, 110], [143, 205, 98, 80], [245, 255, 77, 30], [328, 197, 44, 88], [378, 249, 68, 36], [443, 205, 69, 80]],
  grcka: [[0, 47, 119, 144], [126, 31, 39, 160], [177, 111, 30, 80], [315, 135, 36, 56], [360, 147, 63, 45], [416, 76, 96, 115]],   // bez bijelog komada zida (uz cestu je izgledao kao mrlja)
  rim: [[261, 196, 36, 74], [311, 103, 27, 167], [350, 176, 96, 94], [456, 174, 56, 96]],
  svetazemlja: [[0, 89, 105, 119], [92, 35, 108, 173], [176, 141, 62, 68], [247, 130, 94, 79], [348, 172, 78, 38], [430, 152, 52, 55], [490, 166, 22, 41]],
  turska: [[54, 141, 102, 143], [154, 203, 49, 81], [208, 251, 67, 33], [278, 220, 83, 64], [366, 224, 59, 60], [417, 233, 95, 51]] };
const REK_ZONA = { it: ['rim', 'asiz'], sl: ['alpe'], hr: ['dalmacija'], cg: ['dalmacija'], al: ['balkan'], mk: ['balkan'], gr: ['grcka'], tr: ['turska'], cy: ['grcka'], sz: ['svetazemlja'] };
const REKS = {};
function rekList(n) {
  let o = REKS[n]; if (o) return o;
  o = REKS[n] = { ok: false, im: new Image() };
  o.im.onload = () => { o.ok = true; }; o.im.src = 'pozadina/rek_' + n + '.webp?v=' + POZ_V;
  return o;
}
const rekItems = [];
function buildRek() {
  rekItems.length = 0;
  ZONES.forEach((z, zi) => {
    const listovi = !z.sea && (REK_ZONA[z.p] || []).filter(n => REK[n] && REK[n].length); if (!listovi || !listovi.length) return;
    const r = rnd(303 + zi * 29); let x = Math.max(xKm(z.a) + 20, -200) + r() * 80; const end = Math.min(xKm(z.b) - 20, xKm(GOAL) + 400);
    while (x < end) {
      const n = listovi[Math.floor(r() * listovi.length)], q = REK[n][Math.floor(r() * REK[n].length)];
      const grad = x > xKm(1188.5) && x < xKm(GOAL) + 600;   // u Betlehemu i starom Jeruzalemu nema bunara i palmi nasred ulice
      if (x + q[2] < end && !grad) rekItems.push({ x: Math.round(x), n, q });
      x += q[2] + 70 + r() * 230;
    }
  });
}
function crtajRek(w0) {
  const z = pozDp() / KD;
  for (const it of rekItems) {
    const x = it.x - w0; if (x > Wi + 4) break; if (x + it.q[2] * z < -4) continue;
    const L = rekList(it.n); if (!L.ok) continue;
    const [qx, qy, qw, qh] = it.q;
    ctx.drawImage(L.im, qx, qy, qw, qh, Math.round(x * KD) / KD, GY + 1 - qh * z, qw * z, qh * z);
  }
}
let VIDH = [];
let flakes = [];
function scene(now, dt) {
  const km = kmX(S.cam), cam = Math.round(S.cam), P2 = palette(km), w0 = cam - PX, sx = x => x - w0;
  const night = P2.star > .5, dusk = P2.wm > .1 && !night;
  // uz naslikanu pozadinu danju je nebo iznad slike boje vrha slike i manje tamni prema gore
  let NT = P2.top, NB = P2.bot, ND = .5; const nb = STARA_POZ ? null : pozNebo(km);
  if (nb) { const t = Math.max(0, Math.min(1, 1 - P2.star * 1.6 - P2.wm * 4)) * (svStanje(km) ? 1 : .9); NT = mix(P2.top, nb, t); NB = mix(P2.bot, nb, t); ND = .5 - t * .3; }
  // nebo u 14 traka s ditheringom
  for (let i = 0; i < 14; i++) { const c = mix(NT, NB, i / 13); R(0, i * 9, Wi, 9, c); if (i) { ctx.fillStyle = dith(c); ctx.fillRect(0, i * 9 - 2, Wi, 2); } }
  // nebo iznad trake (scena je preko cijelog ekrana): iste trake prema gore, sve tamnije, a noću i ondje zvijezde
  if (TOPR > 0) { let ispod = NT; for (let i = 1; i <= Math.ceil(TOPR / 9); i++) { const c = mix(NT, '#14102a', Math.min(ND, i * .06)); R(0, -i * 9, Wi, 9, c); ctx.fillStyle = dith(ispod); ctx.fillRect(0, -i * 9 + 7, Wi, 2); ispod = c; } }
  // živa pozadina: naslikano nebo i oblaci koji plove (zvijezde, ptice i daljine idu preko njih)
  const SVD = svStanje(km), slVrh = SVD ? RT + 2 - SVD.r.m.y0 * pozDp() / KD + 24 : -1e9;
  if (SVD) {
    svNebo(SVD, S.cam, now);
    // gornji rub naslikanog neba (na visokom ekranu mobitela) se u nekoliko koraka stopi s nebom iz igre, bez ravne crte
    const m = SVD.r.m, z = pozDp() / KD, yN = Math.round((RT + 2 - (m.y0 - m.sl.n[4]) * z) * KD) / KD;
    if (yN > -TOPR) { for (let k = 0; k < 14; k++) {
      const y = Math.floor(yN) + k * 3, i = y < 0 ? Math.ceil(-y / 9) : 0, c = y < 0 ? mix(NT, '#14102a', Math.min(ND, i * .06)) : mix(NT, NB, Math.min(13, Math.floor(y / 9)) / 13);
      ctx.globalAlpha = (1 - (k + 1) / 15) ** 1.3; ctx.fillStyle = c; ctx.fillRect(0, y, Wi, 3);
    } ctx.globalAlpha = 1; }
  }
  if (TOPR > 0) {
    if (P2.star > .05) for (const [x, y, tw] of STARS2) { const a = P2.star * (.55 + .45 * Math.sin(now / 400 + tw * 20)); if (a > .3) R(Math.round(x * Wi), -1 - Math.floor(y * TOPR), 1, 1, `rgba(255,255,255,${a.toFixed(2)})`); }
  }
  if (P2.star > .05) for (const [x, y, tw] of STARS) { const a = P2.star * (.55 + .45 * Math.sin(now / 400 + tw * 20)); if (a > .3) { R(Math.round(x * Wi), y, 1, 1, `rgba(255,255,255,${a.toFixed(2)})`); if (tw > .93 && a > .8) { R(Math.round(x * Wi) - 1, y, 3, 1, 'rgba(255,255,255,.5)'); R(Math.round(x * Wi), y - 1, 1, 3, 'rgba(255,255,255,.5)'); } } }
  const sxp = Math.round(P2.sx * Wi), syp = Math.round(P2.sy), sr = Math.round(P2.sr);
  if (SVD && !night) { ctx.save(); ctx.beginPath(); ctx.rect(0, -TOPR - 2, Wi, slVrh + TOPR + 2); ctx.clip(); }   // danju samo iznad slike
  for (const [k, al] of [[14, .12], [9, .2], [5, .32]]) { ctx.globalAlpha = P2.gl * al; draw(disc(sr + k, night ? '#dfe6ff' : '#fff3c0'), sxp - sr - k, syp - sr - k); }
  ctx.globalAlpha = 1; draw(disc(sr, P2.sc), sxp - sr, syp - sr);
  if (night) { R(sxp - 3, syp - 2, 2, 2, shade(P2.sc, -.1)); R(sxp + 2, syp + 2, 3, 2, shade(P2.sc, -.12)); }
  else { R(sxp - sr + 3, syp - sr + 4, 3, 2, shade(P2.sc, .3)); }
  // zrake sunca kad je nisko
  if (!night && syp > 80 && syp < HOR + 6) { ctx.fillStyle = 'rgba(255,236,170,.18)'; for (let k = -3; k <= 3; k++) { const ang = -Math.PI / 2 + k * .34; for (let s = sr + 4; s < sr + 40; s += 2) ctx.fillRect(Math.round(sxp + Math.cos(ang) * s), Math.round(syp + Math.sin(ang) * s), 1, 1); } }
  // pruge oblaka na zalasku
  // tanki izduženi oblaci osvijetljeni zalaskom: zaobljeni krajevi, svijetli vrh, topli donji rub
  if (P2.wm > .08) { ctx.globalAlpha = Math.min(.85, .4 + (P2.wm - .08) * 4);
    for (let i = 0; i < 6; i++) { const y = 58 + i * 9 + (i % 2) * 3, L = 40 + ((i * 37) % 50), x = Math.round(((i * 131 - cam * .04) % (Wi + 160) + Wi + 160) % (Wi + 160) - 80), cx = x + L / 2, sk = (i % 3 - 1) * 4;
      for (let r = -2; r <= 2; r++) { const hw = Math.round(L / 2 * Math.sqrt(1 - (r / 2.6) ** 2)); R(Math.round(cx - hw + sk * (r + 2) / 4), y + r, hw * 2, 1, ['#fdeedd', '#fad8b6', '#f6c29e', '#f0a888', '#dc8e80'][r + 2]); } }
    ctx.globalAlpha = 1; }
  // oblaci: daleki i bliži
  const pal = night ? 'night' : dusk ? 'dusk' : WINTER ? 'winter' : 'day';
  // zvijezda padalica, noću svakih nekoliko sekundi
  if (P2.star > .5 && !reduce) { const T = 7000, ph = now % T, k = Math.floor(now / T); if (ph < 700) { const p = ph / 700, x0 = hsh(k, 1) * Wi * .8, y0 = -TOPR * .7 + hsh(k, 2) * (TOPR * .7 + 50), hx0 = x0 + p * 54, hy0 = y0 + p * 20;
    for (let j = 0; j < 16; j++) { ctx.fillStyle = `rgba(255,252,236,${((1 - j / 16) * (1 - p * .7)).toFixed(2)})`; ctx.fillRect(Math.round(hx0 - j * 2.7), Math.round(hy0 - j), 1, 1); } } }
  // uz živu traku oblak koji bi zašao u naslikano nebo podigne se da cijeli stane iznad njega (inače bi mu dno bilo ravno
  // odrezano); oblak koji bi bio sav u naslikanom nebu se ne crta
  const nadY = (y, s) => !(SVD && !night) ? y : y >= slVrh - 8 ? null : Math.min(y, slVrh - s.h - 2);
  // uz živu traku nebo ima svoje naslikane oblake koji plove; oblaci iz igre (jastučići ravnog dna) bi preko njih bili
  // teški i druge boje (noću tamnoljubičasti, na zalasku ružičasti), pa se tada ne crtaju
  if (!SVD) {
  ctx.globalAlpha = .8; for (let i = 0; i < 5; i++) { const ob = oblacic(i, pal), x = mod(i * 211 + 40 - cam * .018 - now * .0012, Wi + 120) - 60, y = nadY(64 + (i * 13) % 30, ob); if (y !== null) draw(ob, x, y); } ctx.globalAlpha = 1;
  for (let v = 0; v < 3; v++) { const cl = oblakV(v, pal), span = Wi + cl.w + 120, x = mod(v * 397 + 60 - cam * .012 - now * .0016, span) - cl.w - 60, y = nadY(Math.round(-Math.max(40, TOPR) * [.55, .8, .38][v]), cl); if (y !== null) draw(cl, x, y); }
  for (let v = 3; v < 6; v++) { const cl = oblakV(v, pal), span = Wi + cl.w + 80, x = mod(v * 233 - cam * .03 - now * .003, span) - cl.w - 40, y = nadY(16 + ((v * 23) % 40), cl); if (y !== null) draw(cl, x, y); }
  }
  if (SVD && !night) ctx.restore();
  // jato ptica na nebu iznad trake
  if (TOPR > 12) {
    if (P2.star < .4) { const T = 23, t = ((now / 1000) % T) / T, bx = Wi + 40 - t * (Wi + 120), by = -Math.round(TOPR * .45) + Math.round(Math.sin(now / 1100) * 4);
      for (let b = 0; b < 5; b++) { const x = Math.round(bx + b * 8 + (b % 2) * 3), y = by + (Math.abs(b - 2) * 3 | 0), up = Math.floor(now / 180 + b) % 2, c = '#3a3a4a'; R(x, y, 1, 1, c); R(x - 1, y - up, 1, 1, c); R(x + 1, y - up, 1, 1, c); if (!up) { R(x - 2, y + 1, 1, 1, c); R(x + 2, y + 1, 1, 1, c); } } }
  }
  // jata ptica
  if (P2.star < .4) for (let i = 0; i < 3; i++) { const T = 16, t = ((now / 1000 + i * 6.3) % T) / T, bx = Wi + 30 - t * (Wi + 90), by = 26 + i * 17 + Math.round(Math.sin(now / 900 + i) * 3);
    for (let b = 0; b < 4; b++) { const x = Math.round(bx + b * 7 + (b % 2) * 2), y = by + (Math.abs(b - 1.5) * 3 | 0), up = Math.floor(now / 160 + b + i) % 2, c = '#3a3a4a'; R(x, y, 1, 1, c); R(x - 1, y - up, 1, 1, c); R(x + 1, y - up, 1, 1, c); if (!up) { R(x - 2, y + 1, 1, 1, c); R(x + 2, y + 1, 1, 1, c); } } }
  // naslikana pozadina iz PixelLaba; dok se ne učita, stara pozadina iz koda (planine, gradići, tlo, obala)
  ctx.globalAlpha = 1;
  const pozA = STARA_POZ || SVD ? 0 : pozSpremna(km);
  ZV.P2 = P2;
  if (SVD) { svSprijeda(SVD, S.cam, now); POZ_NA = true; if (km > SVD.R.do - 15) pozSpremna(km); if (SVD.predaja > 0) crtajPozadinu(km, S.cam, SVD.predaja); }   // ravna slika iza trake učita se unaprijed
  else POZ_NA = pozA >= 1 && crtajPozadinu(km, S.cam);
  zastave(now);
  if (POZ_NA) { VIDH = []; for (const s of ST) s._sk = null; for (const zn of ZNAM) zn._x = undefined; }
  else {
  // daleki greben, planine i brežuljci (pločice), između njih izmaglica u boji neba
  const tint = mix(P2.bot, P2.top, .2);
  crtajSlojT('a', A_FK, slojA, HOR - A_TH, A_TH, tint, .55);
  // orao kruži nad planinama
  if (P2.star < .4 && zoneNum(km, 'jag', 10) > .45) { const t = now / 5200, ex = Math.round(Wi * .62 + Math.cos(t) * Math.min(90, Wi * .2)), ey = Math.round(HOR - 78 + Math.sin(t) * 9), up = Math.floor(now / 2600) % 5 === 0 && Math.floor(now / 200) % 2, c = '#3a3040';
    R(ex - 4, ey - 1 + (up ? -1 : 0), 1, 1, c); R(ex + 4, ey - 1 + (up ? -1 : 0), 1, 1, c); R(ex - 3, ey, 2, 1, c); R(ex + 2, ey, 2, 1, c); R(ex - 1, ey + 1, 3, 1, c); R(ex, ey + 2, 1, 1, c); }
  crtajSlojT('b', B_FK, slojB, HOR - B_TH, B_TH, tint, .32);
  VIDH = crtajSlojT('c', C_FK, slojC, HOR - C_TH, C_TH, tint, .14);
  // dim iz dimnjaka u selima na brežuljcima
  for (const [p, x0] of VIDH) for (const [lx, ly] of p.smokes) { const x = x0 + lx, gu = p.i * PT + lx; if (x < -6 || x > Wi + 6 || hsh(gu, 72) > .6) continue;
    for (let k = 0; k < 3; k++) { const ph = ((now / 1000) * .3 + k / 3 + hsh(gu, k)) % 1; ctx.fillStyle = `rgba(232,232,238,${(.6 * (1 - ph)).toFixed(2)})`; ctx.fillRect(Math.round(x + ph * 4 + Math.sin(ph * 6 + k)), Math.round(HOR - C_TH + ly - ph * 9), 1, 1); } }
  // gradovi u daljini oko postaja
  for (const s of ST) { s._sk = null; const z = zoneAt(s.km); if (!z.city) continue; const fi = !!SKYF[z.city], zz = fi ? likP(KD) / KD : PZ, sk = fi ? skylineF(z.city, 900 + s.km) : skyline(z.city, 900 + s.km);
    const x = Math.round(PX + (xKm(s.km) - cam) * .45) - Math.round(sk.w * zz / 2); if (x > Wi || x < -sk.w * zz) continue; ctx.globalAlpha = .9; drawZ(sk, x, HOR + 2 - sk.h, zz); ctx.globalAlpha = 1; s._sk = [x, sk, zz]; }
  // znamenitosti u daljini (La Verna) s treperavim zlatnim iskrama iznad kapelice
  for (const zn of ZNAM) { const zz = likP(KD) / KD, sp = zn.s(), x = Math.round(PX + (xKm(zn.km) - cam) * zn.fk + zn.dx) - Math.round(sp.w * zz / 2); zn._x = x; zn._z = zz; if (x > Wi || x + sp.w * zz < 0) continue;
    drawZ(sp, x, HOR + 2 - sp.h, zz);
    if (zn.iskre) for (let k = 0; k < 5; k++) { const a = Math.max(0, Math.sin(now / 600 + k * 1.9)); if (a < .2) continue; ctx.fillStyle = `rgba(255,224,120,${(a * .9).toFixed(2)})`; ctx.fillRect(Math.round(x + (zn.iskre[0] + Math.sin(k * 2.3) * 7) * zz), Math.round(HOR + 2 - (sp.h - zn.iskre[1] + 6 + k * 4) * zz), 1, 1); } }
  // tlo do ceste: boja se stapa između zemalja, s mrljama i travkama
  for (let x = 0; x < Wi; x++) {
    const wx = x + w0, km2 = kmX(wx); let g = zoneCol(km2, 'gr', 4); if (WINTER) g = mix(g, '#eef3f8', .55 + zoneNum(km2, 'sn', 4) * .35);
    R(x, HOR, 1, RT - HOR, g); R(x, HOR, 1, 1, shade(g, .18));
    const r = hsh(wx, 1); if (r < .3) R(x, HOR + 2 + Math.floor(hsh(wx, 2) * (RT - HOR - 3)), r < .1 ? 2 : 1, 1, WINTER ? '#c9d6e4' : shade(g, r < .15 ? -.12 : .1));
    if (!WINTER && r > .95) { R(x, HOR - 1, 1, 1, shade(g, -.06)); R(x, HOR - 2, 1, 1, shade(g, .06)); }
    const zp = zoneAt(km2).p;
    if ((zp === 'it' || zp === 'hr') && hsh(wx >> 5, 61) < .45) { const p = mod(wx, 6); for (const yy of [HOR + 4, HOR + 8]) { if (p === 0) R(x, yy - 2, 1, 3, '#7a5a3a'); else { R(x, yy, 1, 1, '#55703f'); if (p !== 3) R(x, yy - 1, 1, 1, p % 2 ? '#6f8f52' : '#82a35e'); } } }   // vinograd: kolci i redovi loze
    else if (['gr', 'tr', 'cy', 'sz'].includes(zp) && hsh(wx >> 4, 62) < .55 && hsh(wx, 63) < .12) { const yy = HOR + 3 + Math.floor(hsh(wx, 64) * 7); R(x, yy, 2, 1, '#6f8458'); R(x, yy - 1, 2, 1, '#8fa46c'); R(x, yy + 1, 1, 1, '#6b4a2a'); }
    else if ((zp === 'al' || zp === 'mk' || zp === 'cg' || zp === 'sl') && hsh(wx >> 6, 65) < .45) { for (let yy = HOR + 3; yy < RT - 2; yy += 2) R(x, yy, 1, 1, shade(g, -.08)); }
  }
  for (const [a0, b0, lake] of COAST) { const a = sx(xKm(a0)), b = sx(xKm(b0)); if (b < 0 || a > Wi) continue; const wc = WINTER ? '#5f97bd' : lake ? '#5aa6c9' : '#4f9ccc'; R(a, CY, b - a, 6, wc); R(a, CY, b - a, 1, '#b9e0f2'); ctx.fillStyle = dith('#8cc8e6'); ctx.fillRect(a, CY + 2, b - a, 1); for (let wx = Math.ceil((a0 * K) / 9) * 9; wx < b0 * K; wx += 9) { const x = sx(wx) + Math.floor(now / 300 + wx) % 3; if (x > a && x < b - 3) R(x, CY + 3 + (wx % 2), 2, 1, '#d6f0fa'); } }
  if (pozA > 0) crtajPozadinu(km, S.cam, pozA);   // slika se upravo učitala: pretapa se preko stare pozadine
  }
  // rekviziti i postaje (uz naslikanu pozadinu samo rekviziti iz PixelLaba i putokazi)
  if (POZ_NA) crtajRek(w0);
  for (const it of items) { const x = sx(it.x); if (x > Wi + 4) break; if (POZ_NA && it.t !== 'znak') continue; const z = it.fine ? likP(KD) / KD : it.big ? PZ : 1; if (x + it.s.w * z < -4) continue; const sp = it.fr ? it.fr[Math.floor(now / 650 + it.x) % 2] : it.s; if (z === 1) draw(sp, x, GY - it.h + 1); else drawZ(sp, x, GY - it.h + 1, z); }
  // cesta u sitnim pikselima (kao naslikana pozadina): zemljana cesta s kolotečinama i isprekidanom crtom, a na Via Egnatii
  // rimska kaldrma koja se na krajevima postupno raspada u zemlju
  crtajCestu(w0);
  // prednji plan: travnato polje, a ispod zemlja sa slojevima, korijenjem i kamenčićima (pločice)
  crtajSloj('z', 1, slojZ, Z_Y);
  crtajTravu(w0);   // polje uz cestu u sitnim pikselima
  if (HB > Z_Y + Z_TH) { const D = tamno(rgb(zoneCol(km, 'gr', 4))); R(0, Z_Y + Z_TH, Wi, HB - Z_Y - Z_TH, `rgb(${D[0].map(Math.round)})`); }
  for (const pl of fgPlants) { const x = sx(pl.x); if (x > Wi + 2) break; if (x + pl.w < -2) continue; const sp = fgSpr(pl.n, pl.n === 'grass' || pl.n === 'travaF' ? Math.floor(now / 700 + pl.x) % 2 : 0); if (FGP[pl.n][4]) drawZ(sp, x, pl.y - sp.h + 1, likP(KD) / KD); else draw(sp, x, pl.y - pl.h + 1); }
  // more s odrazima i mostom od svjetla
  for (const z of ZONES) {
    if (!z.sea) continue; const a = sx(xKm(z.a)), b = sx(xKm(z.b)); if (b < 0 || a > Wi) continue;
    const A = Math.max(a, -4), Bx = Math.min(b, Wi + 4), wq = c => WINTER ? mix(c, '#7c90a8', .25) : night ? mix(c, '#20306a', .4) : c;
    const MORE = POZ_NA && !SVD ? pozMore(km) : null;   // uz živu traku more je naslikano u traci, pa se ispod ceste crta obično more
    // uz živu traku more je već naslikano iznad ceste, pa se obično more crta tek od ceste naniže (bez ravnog ruba preko slike)
    const MY = SVD ? RT : CY; ctx.save(); ctx.beginPath(); ctx.rect(A - 4, MY, Bx - A + 8, HB - MY); ctx.clip();
    if (MORE) { const _w = MORE._w; ctx.save(); ctx.beginPath(); ctx.rect(A, CY, Bx - A, HB - CY); ctx.clip(); pozCrtaj(MORE, S.cam); ctx.restore(); MORE._w = _w; }
    else {
    const bands = [[CY, 2, '#b9e2f4'], [CY + 2, 8, '#6cbde3'], [CY + 10, 10, '#4a9fd0'], [CY + 20, 16, '#3584bb'], [CY + 36, HB - CY - 36, '#2a6aa0']];
    for (const [y, h, c] of bands) R(A, y, Bx - A, h, wq(c));
    for (const [y, c] of [[CY + 9, '#6cbde3'], [CY + 19, '#4a9fd0'], [CY + 35, '#3584bb']]) { ctx.fillStyle = dith(wq(c)); ctx.fillRect(A, y, Bx - A, 2); }
    // odsjaj sunca ili mjeseca
    if (sxp > A && sxp < Bx && syp < HOR + 4) for (let y = CY + 2; y < H; y += 3) { const w = 2 + Math.floor(hsh(y, Math.floor(now / 180)) * 6); if (hsh(y, Math.floor(now / 240) + 7) < .7) R(sxp - (w >> 1) + Math.floor((y - CY) / 12), y, w, 1, night ? 'rgba(230,236,255,.55)' : 'rgba(255,240,190,.75)'); }
    const ph = Math.floor(now / 260) % 2;
    for (const [y, step, c] of [[CY + 7, 19, '#d6f0fa'], [CY + 15, 27, '#bfe0f2'], [CY + 26, 23, '#9fd0ec'], [156, 31, '#8fc3e3'], [166, 37, '#8fc3e3'], [174, 29, '#7fb5dc']]) for (let wx = Math.floor(w0 / step) * step; wx < w0 + Wi; wx += step) { const x = sx(wx + (y * 7) % step) + ph; if (x < A + 2 || x > Bx - 5) continue; R(x, y, 3, 1, wq(c)); R(x + 1, y - 1, 1, 1, wq(c)); }
    }
    R(a - 3, MY, 4, HB - MY, '#e2cf9a'); R(b - 1, MY, 4, HB - MY, '#e2cf9a'); R(a - 3, MY, 4, 1, '#f2e3b8'); R(b - 1, MY, 4, 1, '#f2e3b8'); ctx.restore();
    if (!MORE && !SVD) for (const it of seaItems) { const x = sx(it.x); if (x > Wi || x + it.s.w < 0) continue; const bob = Math.floor(now / 500 + it.x) % 2; draw(it.s, x, it.y + bob); if (it.n !== 'whale' && it.n !== 'dolphin') { ctx.globalAlpha = .25; ctx.save(); ctx.translate(0, 2 * (it.y + bob + it.s.h) + 2); ctx.scale(1, -1); draw(it.s, x, it.y + bob); ctx.restore(); ctx.globalAlpha = 1; } }
    ctx.fillStyle = 'rgba(255,241,191,.55)'; ctx.fillRect(A, RT + 1, Bx - A, RB - RT - 2); R(A, RT, Bx - A, 1, '#ffe08a'); R(A, RB - 1, Bx - A, 1, '#ffe08a');
    ctx.fillStyle = 'rgba(255,224,138,.25)'; for (let y = RB + 2; y < H; y += 3) ctx.fillRect(A, y, Bx - A, 1);
    for (let wx = Math.ceil((xKm(z.a) + 40) / 80) * 80; wx < xKm(z.b) - 20; wx += 80) { const x = sx(wx); if (x < -4 || x > Wi + 4) continue; R(x, RT - 10, 1, 10, '#c9a24a'); R(x - 1, RT - 13, 3, 3, Math.floor(now / 400 + wx) % 3 ? '#fff3b0' : '#ffe08a'); ctx.fillStyle = 'rgba(255,243,176,.22)'; ctx.fillRect(x - 3, RT - 15, 7, 7); }
  }
  LASTP = P2; return P2;
}
let LASTP = null;
/* zvijezde za nebo iznad trake (noću) */
const STARS2 = (() => { const r = rnd(9); return Array.from({ length: 160 }, () => [r(), r(), r()]); })();

/* ===== STANJE I TIJEK ===== */
const banner = $('#banner'), zoneEl = $('#zone'), bub = $('#bub');
let S;
const ZVONA = new Set(['Asiz', 'Split', 'Dubrovnik', 'Kotor']);   // zvono kad vožnja prođe postaju s velikom crkvom (zvuk.js, svetiste)
function showBanner(s) { banner.innerHTML = `${s.n}<small>${s.t}</small>`; banner.classList.add('on'); clearTimeout(S.bt); S.bt = setTimeout(() => banner.classList.remove('on'), 3600); }
function resetState(km = 0) {
  if (S) { clearTimeout(S.bt); if (S.resolve) S.resolve({}); }
  S = { cam: xKm(km), km, prevKm: km, jIn: km > 0, veh: null, vx: 0, ph: 0, alt: 0, rid: false, steps: [], step: null, t0: 0, tier: null, jxs: JX, alpha: 1, spark: null, walking: false, zone: null, snowAmt: 0, lastCam: km * K, mood: null, moodUntil: 0, moodBase: null, say: '' };
  const at = ST.filter(s => s.km <= km + .01).pop(); if (km === 0 || at) showBanner(at || ST[0]);
}
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, eout = t => 1 - (1 - t) ** 3;
const speed = reduce ? .25 : 1;
// vožnja: vozilo po ključu (walk, donkey, bike, car, moto, heli, jet) i stvarni kilometri (s bonusom);
// korak(k, trajanje u s, cilj) se zove na početku svakog koraka vožnje (jout, varr, board, ride, unboard, vfade) i s null na kraju (zvuk)
function go(v, km, say, korak) {
  return new Promise(res => {
    if (S.step || S.km >= GOAL || km <= 0) { if (typeof korak === 'function') try { korak(null, 0, false); } catch (e) { } res({}); return; }   // zvuk koji je krenuo s nagradom se stiša
    S.gospa = null;
    // zadnji korak do Jeruzalema traje dulje i blago usporava do zaustavljanja (svečani dolazak, cilj)
    const t = TIERS.find(x => x.v === v) || TIERS[0], dkm = Math.min(km, GOAL - S.km), cilj = S.km + dkm >= GOAL - 1e-6, dur = (t.d[0] + dkm / t.d[1]) * (cilj ? 1.7 : 1) + (cilj ? 2.5 : 0);
    S.tier = t; S.say = say || t.say; S.resolve = res; S.korak = typeof korak === 'function' ? korak : null;
    const st = [];
    if (t.v === 'walk') { if (!S.jIn) st.push({ k: 'jin', d: 1.1 }); st.push({ k: 'say', d: .5 }, { k: 'walk', d: dur, dkm, cilj }, { k: 'rest', d: .2 }); }
    else { if (S.jIn) st.push({ k: 'jout', d: .7 }); st.push({ k: 'varr', d: t.v === 'donkey' ? 1.6 : t.v === 'heli' ? 1.4 : 1.1 }, { k: 'board', d: .45 }, { k: 'ride', d: dur, dkm, cilj }, { k: 'unboard', d: .45 }, { k: 'vfade', d: .55 }); }
    st.forEach(s => s.d *= speed); S.steps = st; next();
  });
}
function next() {
  S.step = S.steps.shift() || null; S.t0 = performance.now();
  if (S.korak) { try { S.korak(S.step ? S.step.k : null, S.step ? S.step.d : 0, !!(S.step && S.step.cilj)); } catch (e) { } if (!S.step) S.korak = null; }
  if (!S.step) { finish(); return; }
  const k = S.step.k, t = S.tier; S.step.c0 = S.cam; S.step.km0 = S.km;
  if ((k === 'jout' || k === 'varr') && ZVOZ === 1 && ZOOMV[t.v] && !siroko()) zumVozila(t.v);   // kamera se udalji prije dolaska vozila (uski ekran)
  if (k === 'varr') { S.vmj = siroko() && VMJ[t.v] ? VMJ[t.v] : 1; S.vm = 1; }   // široki ekran: smanjuje se samo vozilo
  if (k === 'vfade' && ZVOZ !== 1) { ZVOZ = 1; layout(); }   // i vrati kad vozilo nestaje
  if (k === 'varr') { S.plNe = false; S.plNe = !(plvVozilo(t.v) || vzVozilo(t.v)); const V = vozD(t.v); S.veh = t.v; S.v0 = -Math.max(90, (V.span[1] - V.ax) * (V.pl ? V.sc : 1) + 6); S.vx = S.v0; S.stop = t.v === 'donkey' ? JX - (V.jx - V.ax) * (V.pl ? V.sc : 1) : PX + 12; S.alpha = 1; S.rid = false;
    if (t.v !== 'donkey') {   // cijelo vozilo stane na ekran (na mobitelu je auto prije bio odrezan lijevo)
      const k1 = V.pl ? V.sc : 1, lo = (V.ax - V.span[0]) * k1 + 3, hi = Wi - (V.span[1] - V.ax) * k1 - 3;
      S.stop = lo <= hi ? Math.max(lo, Math.min(hi, S.stop)) : (lo + hi) / 2;
    } }
  if (k === 'unboard') { S.rid = false; S.hop = 1; }
  if (k === 'vfade') S.jIn = true;
}
/* udalji kameru za vozilo v; ako cijelo vozilo i dalje ne stane na ekran (uski mobitel), udalji još za korak */
function zumVozila(v) {
  VZK = 1; ZVOZ = ZOOMV[v]; layout();
  for (let i = 0; i < 3; i++) {
    const V = vozD(v), k1 = V && V.pl ? V.sc : 1;
    if (!V || !V.span || (V.span[1] - V.span[0]) * k1 + 8 <= Wi || KD <= 2) break;
    ZVOZ *= .8; layout();
  }
  const dobiveno = KD / KD0; if (dobiveno > ZOOMV[v] + .02) VZK = ZOOMV[v] / dobiveno;
}
function finish() {
  VZK = 1; S.vmj = 1; S.vm = 1;
  if (ZVOZ !== 1) { ZVOZ = 1; layout(); }
  const before = S.prevKm, passed = ST.filter(s => s.km > before && s.km <= S.km + .01).pop();
  S.prevKm = S.km; if (passed) { showBanner(passed); if (ZVONA.has(passed.n) && window.Zvuk && Zvuk.efekt) Zvuk.efekt('svetiste'); }
  const r = S.resolve; S.resolve = null; if (r) r({ passed, km: S.km });
}
let lastT = performance.now();
function tick(now) {
  const dt = Math.max(0, Math.min(.05, (now - lastT) / 1000)); lastT = now;
  const s = S.step;
  if (s) {
    const p = Math.min(1, (now - S.t0) / 1000 / s.d);
    if (s.k === 'jin') { S.jxs = -20 + (JX + 20) * eout(p); S.walking = true; S.ph += .12; S.jIn = true; }
    if (s.k === 'jout') { S.jxs = JX - (JX + 40) * p * p; S.walking = true; S.ph += .12; S.jFlip = true; }
    if (s.k === 'varr') { S.vx = S.v0 + (S.stop - S.v0) * eout(p); S.jFlip = false; S.ph += S.veh === 'donkey' ? .1 : .3; if (S.veh === 'heli') S.alt = HIB.visina('heli', .9) * (1 - eout(p)); }
    if (s.k === 'board') S.hop = p;
    if (s.k === 'ride' || s.k === 'walk') {
      // prema cilju: brzo krene, pa dugo i polako usporava (i korak se usporava s brzinom)
      const e = s.cilj ? 1 - (1 - p) ** 4 * (1 + 4 * p) : ease(p); S.km = s.km0 + s.dkm * e; S.cam = xKm(S.km); S.ph += (s.k === 'walk' ? .12 : S.veh === 'donkey' ? .1 : .4) * (s.cilj ? Math.max(.15, Math.min(1.2, 20 * p * (1 - p) ** 3)) : 1);
      if (S.veh === 'heli' && s.k === 'ride') S.alt = HIB.visina('heli') * Math.min(1, p / .18, (1 - p) / .18) ** .7;
      if (S.veh === 'jet' && s.k === 'ride') S.alt = HIB.visina('jet') * Math.max(0, Math.min(1, (p - .06) / .3, (1 - p) / .26)) ** .9;
      if (s.k === 'ride' && S.vmj < 1) {   // vozilo se smanji odmah nakon ulaska i naraste prije izlaska (letjelice zajedno s visinom)
        const r = Math.min(.3, .7 / Math.max(.7, s.d)), u = S.veh === 'heli' ? Math.min(1, p / .18, (1 - p) / .18) : S.veh === 'jet' ? Math.max(0, Math.min(1, (p - .06) / .3, (1 - p) / .26)) : Math.min(1, p / r, (1 - p) / r);
        S.vm = 1 - (1 - S.vmj) * glatko(u);
      }
      S.walking = s.k === 'walk'; if (s.k === 'ride') S.rid = true;
    }
    if (s.k === 'unboard') { S.hop = 1 - p; S.alt = 0; S.vm = 1; }
    if (s.k === 'vfade') { S.alpha = 1 - p; S.spark = p; S.jxs = JX; }
    if (p >= 1) {
      if (s.k === 'board') { S.rid = true; S.hop = null; }
      if (s.k === 'unboard') { S.hop = null; S.jxs = JX; }
      if (s.k === 'vfade') { S.veh = null; S.spark = null; }
      if (s.k === 'walk' || s.k === 'jin' || s.k === 'jout') S.walking = false;
      next();
    }
  } else S.walking = false;
  render(now, dt);
  vctx.imageSmoothingEnabled = false; vctx.drawImage(lo, 0, 0);
  placeLabels();
  requestAnimationFrame(tick);
}
/* putnici odrezani po obrisu (mask): crtaju se na zajedničko platno, a ostaje samo ono što pada na masku */
const CLIP = document.createElement('canvas');
function clipRiders(mask, list, Z = KD, rs = 1) {
  const c = CLIP, g = c.getContext('2d');
  if (!list.some(([s]) => s && s.hi)) {
    c.width = mask.c.width; c.height = mask.c.height;
    for (const [s, x, y] of list) if (s) g.drawImage(s.c, mask.ox + x - s.ox, mask.oy + y - s.oy);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(mask.c, 0, 0); g.globalCompositeOperation = 'source-over';
    return { c, ox: mask.ox, oy: mask.oy };
  }
  // chibi u kabini: isto rezanje po unutrašnjosti vozila, u pikselima ekrana (Z po pikselu vozila)
  c.width = mask.c.width * Z; c.height = mask.c.height * Z; g.imageSmoothingEnabled = false; g.setTransform(Z, 0, 0, Z, 0, 0);
  for (const [s, x, y, kx] of list) if (s) { g.save(); if (kx) { g.beginPath(); g.rect(mask.ox + kx[0], 0, kx[1] - kx[0] + 1, mask.c.height); g.clip(); } if (s.hi) drawHi(g, s, mask.ox + x, mask.oy + y, HIB.riderP(Z, rs, s)); else g.drawImage(s.c, mask.ox + x - s.ox, mask.oy + y - s.oy); g.restore(); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask.c, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over';
  return { c, ox: mask.ox, oy: mask.oy, z: Z };   // ox, oy u pikselima scene; platno je z puta veće
}
/* Položaj vozila: piksel vozila je piksel scene (pv = KD piksela ekrana), sidro (ax, G) stoji na x i na tlu (VG) iznad
   visine alt. sx, sy pretvaraju piksel vozila u koordinate scene (za skok na sjedalo, oblačiće i Isusa uz magarca). */
function vozT(V, x, alt = 0) {
  const pv = KD * (V.sc || 1), ex = Math.round((x + .5) * KD - (V.ax + .5) * pv), ey = Math.round((VG + 1 - alt) * KD - (V.G + 1) * pv);
  return { pv, ex, ey: ey + TOPR * KD, sx: lx => (ex + lx * pv) / KD, sy: ly => (ey + ly * pv) / KD };   // ey za platno uključuje pomak trake
}
function drawVehicle(v, x, f, o) {
  { const PLx = plvVozilo(v), r = PLx && drawVehiclePL(PLx, x, f, o); if (r) return r; }
  { const VZx = vzVozilo(v); if (VZx) return drawVehicleVZ(VZx, v, x, o); }
  const V = VEH[v], moving = o.moving, gear = (o.alt || 0) < 6, L = V.build(f, gear, moving), T = vozT(V, x, o.alt || 0);
  const hp = V.hipP && [T.sx(V.hipP[0]), T.sy(V.hipP[1])], hj = V.hipJ && [T.sx(V.hipJ[0]), T.sy(V.hipJ[1])];
  const riders = faza => {
    const pS = o.p && hp && pilgrim(0, true, V.arm || (o.wave && !['bike', 'moto'].includes(v) ? 'up' : 'fwd'), !!V.helmet), jS = o.j && hj && jesus(0, true, 'fwd');
    if (V.clip) {   // u kabini Ghibli likovi (glava u prozoru), dok nisu složeni stari mali
      const G = window.GhibliPut, pK = o.p && hp && G && G.okvir('p', 'kabina'), jK = o.j && hj && G && G.okvir('j', 'kabina');
      draw(clipRiders(V.clip(), [[pK || pS, V.hipP[0] - HIP_P[0], V.hipP[1] - HIP_P[1], V.kx && V.kx.p], [jK || jS, V.hipJ[0] - HIP_J[0], V.hipJ[1] - HIP_J[1], V.kx && V.kx.j]], T.pv, V.rs), 0, 0); return;
    }
    HIB.oba(ctx, pS, jS, V, T.pv, f, faza);
  };
  ctx.save(); ctx.setTransform(T.pv, 0, 0, T.pv, T.ex, T.ey); ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = o.alpha ?? 1;
  if (V.ride === 'before') riders();
  if (V.pedal || V.peg) riders('iza');
  if (L.back) draw(L.back, 0, 0);
  if (V.ride === 'after' || V.ride === 'between' || v === 'donkey') riders();
  if (L.front) draw(L.front, 0, 0);
  if (L.glass) { ctx.globalAlpha = (o.alpha ?? 1) * (V.glassA || .28); draw(L.glass, 0, 0); ctx.globalAlpha = o.alpha ?? 1; }
  ctx.restore();
  ctx.globalAlpha = o.alpha ?? 1;
  if (v === 'donkey' && o.j) {
    // Isus vodi magarca: uže od magarčeve glave do Isusove ruke
    const jx = Math.round(T.sx(V.jx)), velik = likOn() && V.rope, hand = velik ? [jx - 7, FEET - 27] : likOn() ? [jx - 2, FEET - 10] : [jx - 8 + 1, FEET - 28 + 20];
    ctx.fillStyle = '#7a4a22'; line(Math.round(T.sx(V.rope ? V.rope[0] : 39)), Math.round(T.sy(V.rope ? V.rope[1] : 7)), hand[0], hand[1]);
    draw(jesus(o.walkF, false, 'back'), jx - 8, FEET - 28);
  }
  ctx.globalAlpha = 1;
  return { hp, hj, jStand: v === 'donkey' ? [Math.round(T.sx(V.jx)), FEET] : null };
}
function line(x0, y0, x1, y1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n + Math.sin(i / n * Math.PI) * 2), 1, 1); }
/* Skok u vozilo i iz njega: (x, y) su noge, h = 0 lik na putu, h = 1 lik na vozilu; lik se usput smanji do veličine
   koju vozilo zadaje (rs i mjerilo vozila sc). */
function skok(who, x, y, h) {
  const big = likOkvir(who, 's'), o = LIK_SID[who];
  if (!big) { draw(who === 'p' ? pilgrim(1) : jesus(0), x - o[0], y - o[1]); return; }
  const VV = S.veh && vozD(S.veh), rs = ((VV && VV.rs) || 1) * ((VV && VV.sc) || 1);
  const Pb = likP(KD), Pk = KD * rs * LIK.WS / LIK.W;
  drawHi(ctx, big, x - o[0], y - o[1], Pb + (Pk - Pb) * Math.min(1, h / .8));
}
function drawPos(v) { const V = vozD(v), T = vozT(V, S.vx, 0); return { hp: [T.sx(V.hipP[0]), T.sy(V.hipP[1])], hj: V.hipJ ? [T.sx(V.hipJ[0]), T.sy(V.hipJ[1])] : null, jStand: v === 'donkey' ? [Math.round(T.sx(V.jx)), FEET] : null }; }
/* Gospa nakon krivog odgovora: dolazi u svjetlu, stavi ruku na rame, pokaže prema Isusu i ode. Traje oko 7,6 s,
   da je igrač stigne vidjeti i kad se scena tek pomiče u vidik (igra.js). Vremena su u sekundama od dolaska. */
const GOSPA = { ulaz: .8, rame: 1.0, spusti: 2.9, smijeh: 3.45, izlaz: 5.9, kraj: 6.7 };
function gospaFaza(now) {
  if (!S.gospa || S.veh || S.step) return null;
  const t = (now - S.gospa) / 1000, G = GOSPA;
  if (t < 0) return null;
  if (t > G.kraj) { S.gospa = null; return null; }
  const a = t < G.ulaz ? t / G.ulaz : t > G.izlaz ? Math.max(0, 1 - (t - G.izlaz) / (G.kraj - G.izlaz)) : 1;
  return { t, a: Math.round(a * 5) / 5, p: t < G.rame ? 'mir' : t < G.smijeh ? 'rame' : 'mir' };
}
function sparkles(x, y, t) { for (let i = 0; i < 8; i++) { const a = i * .8 + t * 2, rr = 8 + t * 26, X = Math.round(x + Math.cos(a) * rr), Y = Math.round(y + Math.sin(a) * rr * .6), k = t < .5 ? 2 : 1; ctx.fillStyle = t < .7 ? '#f7d36a' : '#fff3c0'; ctx.fillRect(X - k, Y, k * 2 + 1, 1); ctx.fillRect(X, Y - k, 1, k * 2 + 1); } }
const SLAV = { t0: 0, p: [], g: [] }, LATICE = ['#ffffff', '#fff3c4', '#f7c8d6', '#e2402c', '#f2c14e', '#f4f1ea', '#ffd9e4'];
function slavljeCilj(now, dt) {
  if (!SLAV.t0) SLAV.t0 = now;
  const t = (now - SLAV.t0) / 1000, want = Math.min(110, 25 + t * 35);
  while (SLAV.p.length < want) SLAV.p.push({ x: Math.random() * Wi, y: -TOPR - Math.random() * (TOPR + H) * (SLAV.p.length < 25 ? 1 : .15), v: 9 + Math.random() * 15, f: Math.random() * 6, c: LATICE[Math.floor(Math.random() * LATICE.length)], s: Math.random() < .3 ? 2 : 1 });
  for (const q of SLAV.p) {
    q.y += q.v * dt; q.x += Math.sin(now / 650 + q.f) * dt * 12;
    if (q.y > FS + 4) { q.y = -TOPR - 4; q.x = Math.random() * Wi; }
    const w = Math.sin(now / 180 + q.f) > 0 ? q.s + 1 : q.s;   // latica se okreće dok pada
    R(Math.round(q.x), Math.round(q.y), w, q.s, q.c);
  }
  if (dt && SLAV.g.length < 8 && Math.random() < dt * 1.4) SLAV.g.push({ x: PX + 40 + Math.random() * Math.max(20, Wi - PX - 40), y: RT - 12 - Math.random() * 24, vx: (Math.random() - .35) * 22, vy: -(16 + Math.random() * 14), ph: Math.random() * 6 });
  for (const d of SLAV.g) {
    d.x += d.vx * dt; d.y += d.vy * dt; const x = Math.round(d.x), y = Math.round(d.y), gore = Math.floor(now / 110 + d.ph) % 2;
    R(x, y, 4, 2, '#ffffff'); R(x + 4, y, 1, 1, '#f4b860'); R(x - 1, y + 1, 1, 1, '#dcdce4');
    if (gore) { R(x, y - 2, 2, 2, '#f4f4f8'); R(x + 2, y - 3, 2, 3, '#ffffff'); } else { R(x, y + 2, 2, 1, '#e4e4ec'); R(x + 2, y + 2, 2, 2, '#f4f4f8'); }
  }
  SLAV.g = SLAV.g.filter(d => d.y > -TOPR - 12 && d.x > -12 && d.x < Wi + 12);
}
function shadowAt(x, w, alt = 0) { ctx.fillStyle = `rgba(30,20,40,${(.22 - Math.min(.16, alt / 300)).toFixed(3)})`; const ww = Math.max(6, w - alt / 2); ctx.fillRect(Math.round(x - ww / 2), VG, Math.round(ww), 2); }
function render(now, dt) {
  const P2 = scene(now, dt);
  const st = S.step ? S.step.k : '', wf = Math.floor(S.ph) % 4;
  let anchor = null;
  const gp = gospaFaza(now);
  const fast = S.veh && st === 'ride' && ['moto', 'heli', 'jet'].includes(S.veh);
  if (fast) { for (let i = 0; i < (S.veh === 'jet' ? 12 : 6); i++) { const r = rnd(11 + i)(), y = 10 + Math.round(r * 100), x = Wi - ((now * (S.veh === 'jet' ? .3 : .18) + r * 900) % (Wi + 60)); R(Math.round(x), y, 10 + Math.round(r * 18), 1, 'rgba(255,255,255,.6)'); } }
  if (S.veh) {
    const v = S.veh, inside = st === 'ride' || (S.rid && st !== 'unboard' && st !== 'vfade'), jOn = !(st === 'unboard' || st === 'vfade');
    const moving = st === 'ride' || (st === 'varr' && (v === 'donkey' || v === 'heli'));
    const fr = v === 'donkey' ? (moving ? Math.floor(S.ph * 1.6) % 4 : 0) : (moving || st === 'varr' ? Math.floor(S.ph) % 4 : 0);
    { const V = vozD(v), q = (V.sc || 1) * (V.pl ? S.vm || 1 : 1), c = S.vx + ((V.span[0] + V.span[1]) / 2 - V.ax) * q; shadowAt(v === 'heli' ? S.vx + ((V.mid ?? V.ax) - V.ax) * q : c, (V.span[1] - V.span[0]) * q * (v === 'heli' ? .45 : .7), S.alt); }
    const seat = drawVehicle(v, S.vx, fr, { alt: S.alt, alpha: S.alpha, moving, j: jOn, p: inside, wave: st === 'ride', walkF: moving ? Math.floor(S.ph * 1.6) % 4 : 0 });
    const hp0 = drawPos(v);
    if (st === 'varr') draw(pilgrim(0), PX - 7, FEET - 26);
    if (st === 'board') { const h = S.hop || 0, [hx2, hy2] = hp0.hp, x = PX + (hx2 - PX) * eout(h), fy = FEET + (hy2 + 5 - FEET) * h - Math.sin(Math.PI * h) * 10; skok('p', x, fy, h); }
    if (st === 'unboard' || st === 'vfade') {
      const h = S.hop ?? 0, [hx2, hy2] = hp0.hp; skok('p', PX + (hx2 - PX) * h, FEET + (hy2 + 5 - FEET) * h - Math.sin(Math.PI * h) * 8, h);
      const VVz = vozD(v);
      if (VVz && VVz.isusNaVozilu) { /* tandem: Isus ostaje na biciklu dok vozilo ne nestane */ }
      else if (hp0.jStand) skok('j', JX + (hp0.jStand[0] - JX) * h, FEET, h); else { const [jx, jy] = hp0.hj; skok('j', JX + (jx - JX) * h, FEET + (jy + 7 - FEET) * h - Math.sin(Math.PI * h) * 6, h); }
      if (S.spark != null) sparkles(S.vx, FEET - 14, S.spark);
    }
    if (seat.glava) anchor = seat.glava; else if (seat.jStand) anchor = [seat.jStand[0], FEET - 30]; else if (seat.hj) anchor = [seat.hj[0] + 1, seat.hj[1] - 22];   // na vozilu su likovi mali
  } else {
    const walkJ = S.walking && st === 'walk';
    const mm = (S.mood && now < S.moodUntil) ? S.mood : S.moodBase, shk = mm === 'no' ? Math.round(Math.sin(now / 35) * 1.4) : 0, jump = mm === 'yay' ? -Math.round(Math.abs(Math.sin(now / 130)) * 5) : 0;
    shadowAt(PX, 12 * LIK.k); draw(pilgrim(walkJ ? wf : 0, false, mm === 'yay' ? 'up' : 'down', false, ODJ, walkJ), PX - 7 + shk, FEET - 26 + jump);
    if (gp) {
      const gx = PX - 12 - LIK.gdx;   // Gospa stoji iza hodočasnika
      ctx.save(); ctx.fillStyle = '#fff4c8';
      ctx.globalAlpha = gp.a * .22; { const g = LIK.k; ctx.fillRect(gx - 14 * g, FEET - 40 * g, 28 * g, 40 * g + 2); }
      ctx.globalAlpha = gp.a * .3; { const g = LIK.k; ctx.fillRect(gx - 10 * g, FEET - 48 * g, 20 * g, 48 * g + 2); }
      ctx.globalAlpha = gp.a; shadowAt(gx, 12 * LIK.k); draw(gospa(gp.p, gp.t), gx - 8, FEET - 28); ctx.restore();
      if (gp.t < GOSPA.ulaz) sparkles(gx, FEET - 16, gp.t / GOSPA.ulaz); else if (gp.t > GOSPA.izlaz) sparkles(gx, FEET - 16, Math.min(1, (gp.t - GOSPA.izlaz) / (GOSPA.kraj - GOSPA.izlaz)));
    }
    if (S.jIn || st === 'jin') { shadowAt(S.jxs, 14 * LIK.k); const js = jesus(S.walking ? (wf + 2) % 4 : 0, false, walkJ || (gp && gp.p === 'pokazuje') ? 'you' : 'down'); if (S.jFlip && st === 'jout') drawFlip(js, S.jxs - 8, FEET - 28); else draw(js, S.jxs - 8, FEET - 28); anchor = [S.jxs + 1, FEET - 30 - (likOn() ? LIK.up : 0)]; }
  }
  // raspoloženje hodočasnika dok odgovara
  if (!S.veh && !S.step) {
    const m = (S.mood && now < S.moodUntil) ? S.mood : S.moodBase, hx = PX - 1, hy = FEET - 27 - (likOn() ? LIK.up : 0);
    const pt = (x, y, s, c, k = 1) => { for (const ch of s) { const gl = (GL[ch] || GL[' ']).split('|'); gl.forEach((r, yy) => [...r].forEach((v, xx) => v === '#' && R(x + xx * k, y + yy * k, k, k, c))); x += (gl[0].length + 1) * k; } };
    const bubble = (x, y, w, h) => { R(x, y, w, h, OUT); R(x + 1, y + 1, w - 2, h - 2, '#ffffff'); R(x + w - 4, y + h, 3, 2, OUT); R(x + w - 3, y + h - 1, 1, 2, '#ffffff'); };
    const drop = (x, y) => { R(x - 1, y - 1, 4, 5, OUT); R(x, y, 2, 3, '#7fc4f0'); R(x, y, 1, 1, '#e6f6ff'); };
    if (gp && gp.t > GOSPA.rame - .1 && gp.t < GOSPA.izlaz) { bubble(hx - 22, hy - 22, 14, 14); ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'].forEach((r, yy) => [...r].forEach((v, xx) => v === '#' && R(hx - 19 + xx, hy - 18 + yy, 1, 1, '#e0533a'))); }
    else if (m === 'think') { const b = Math.floor(now / 500) % 2; R(hx - 5, hy - 2, 4, 4, OUT); R(hx - 4, hy - 1, 2, 2, '#ffffff'); bubble(hx - 27, hy - 22 - b, 20, 14); pt(hx - 24, hy - 20 - b, '?', '#c0392f', 2); pt(hx - 16, hy - 20 - b, '?', OUT, 2); }
    if (m === 'hurry') { const d = Math.floor(now / 110) % 7, bl = Math.floor(now / 250) % 2; bubble(hx - 20, hy - 22, 10, 14); if (bl) pt(hx - 16, hy - 20, '!', '#c0392f', 2); drop(hx - 4, hy + 2 + d); drop(hx + 13, hy + 5 + ((d + 3) % 7)); }
    if (m === 'no') { bubble(hx - 22, hy - 22, 14, 14); for (let k = 0; k < 5; k++) { R(hx - 20 + 2 * k, hy - 20 + 2 * k, 2, 2, '#c0392f'); R(hx - 12 - 2 * k, hy - 20 + 2 * k, 2, 2, '#c0392f'); } }
    if (m === 'sleep') for (let k = 0; k < 3; k++) { const ph = ((now / 1600) + k / 3) % 1, z = ph < .4 ? 1 : 2, x = Math.round(hx - 6 - ph * 16), y = Math.round(hy - 4 - ph * 22); ctx.globalAlpha = Math.min(1, (1 - ph) * 1.6); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pt(x + dx, y + dy, 'z', OUT, z); pt(x, y, 'z', '#ffffff', z); ctx.globalAlpha = 1; }
  }
  // na cilju: zajednica slavi dolazak, s neba padaju latice i cvjetići, golubice uzlijeću iz vrta
  if (S.km >= GOAL - .05) slavljeCilj(now, reduce ? 0 : dt); else if (SLAV.t0) { SLAV.t0 = 0; SLAV.p.length = 0; SLAV.g.length = 0; }
  if (CONF.length) { for (const c of CONF) { c.vy += dt * 90; c.x += c.vx * dt; c.y += c.vy * dt; c.l -= dt; if (c.l > 0) R(Math.round(c.x), Math.round(c.y), c.s, c.s, c.c); } CONF = CONF.filter(c => c.l > 0 && c.y < H); }
  // snijeg koji pada
  const want = WINTER ? zoneNum(kmX(S.cam), 'sn', 6) : 0; S.snowAmt += (want - S.snowAmt) * Math.min(1, dt * 2);
  const target = Math.max(0, Math.round(S.snowAmt * 140)) || 0;
  while (flakes.length < target) flakes.push({ x: Math.random() * Wi, y: Math.random() * H, z: Math.random() < .35 ? 2 : 1, ph: Math.random() * 6 });
  if (flakes.length > target) flakes.length = target;
  const dcam = S.cam - S.lastCam; S.lastCam = S.cam;
  for (const fl of flakes) {
    fl.y += dt * (fl.z === 2 ? 26 : 14); fl.x += Math.sin(now / 700 + fl.ph) * dt * 6 - dcam * (fl.z === 2 ? 1 : .5);
    if (fl.y > H) { fl.y = -2; fl.x = Math.random() * Wi; } if (fl.x < -4) fl.x += Wi + 8; if (fl.x > Wi + 4) fl.x -= Wi + 8;
    R(Math.round(fl.x), Math.round(fl.y), fl.z, fl.z, fl.z === 2 ? '#ffffff' : 'rgba(255,255,255,.75)');
  }
  const w0r = Math.round(S.cam) - PX;
  for (const it of items) { const x = it.x - w0r; if (x > Wi + 4) break; if (POZ_NA && it.t !== 'znak') continue; const z = it.big ? PZ : 1; if (!it.s.smokes || !it.s.smokes.length || x + it.s.w * z < -4 || hsh(it.x, 71) > .55) continue; const y0 = GY + 1 - it.h * z;
    for (const [sx2, sy2] of it.s.smokes) for (let k = 0; k < 5; k++) { const ph = ((now / 1000) * .45 + k / 5 + hsh(it.x, k)) % 1, px = Math.round(x + sx2 * z + ph * 5 + Math.sin(ph * 6 + k) * 1.5), py = Math.round(y0 + sy2 * z - ph * 16), sz = 1 + Math.round(ph * 2); ctx.fillStyle = `rgba(228,228,234,${(.7 * (1 - ph)).toFixed(2)})`; ctx.fillRect(px, py, sz, sz); } }
  if (P2.star < .2 && !zoneAt(kmX(S.cam)).sea) for (let i = 0; i < 3; i++) { const bx = Math.round(((PX + 40 + i * 70 + Math.sin(now / 1700 + i * 2) * 30) % Wi + Wi) % Wi), by = Math.round(FG + 4 + Math.sin(now / 500 + i * 3) * 4 - i * 2), up = Math.floor(now / 120 + i) % 2, c = ['#ffffff', '#f2c14e', '#f28ab0'][i];
    R(bx, by, 1, 2, '#3a3a4a'); if (up) { R(bx - 2, by - 2, 2, 2, c); R(bx + 1, by - 2, 2, 2, c); } else { R(bx - 2, by, 2, 1, c); R(bx + 1, by, 2, 1, c); } }
  if (P2.dk > .01) { ctx.fillStyle = `rgba(10,18,54,${P2.dk.toFixed(3)})`; ctx.fillRect(0, -TOPR, Wi, TOPR + HB); }
  svZivoSvjetla(now, P2);
  if (P2.dk > .08 || P2.wm > .12) for (const it of items) { if (!it.beam || POZ_NA) continue; const z = it.big ? PZ : 1, x = it.x - w0r + it.beam[0] * z, y = GY + 1 - it.h * z + it.beam[1] * z; if (x < -90 || x > Wi + 90) continue; const c = Math.cos(now / 700), len = 80 * Math.abs(c), dir = Math.sign(c) || 1; ctx.fillStyle = 'rgba(255,240,170,.22)'; for (let i = 2; i < len; i++) { const hg = 1 + Math.floor(i * .22); ctx.fillRect(Math.round(x + dir * i), Math.round(y - hg / 2), 1, hg); } ctx.fillStyle = 'rgba(255,250,210,.95)'; ctx.fillRect(x - 1, y - 1, 3, 3); }
  if (P2.wm > .01) { ctx.fillStyle = `rgba(255,122,60,${P2.wm.toFixed(3)})`; ctx.fillRect(0, -TOPR, Wi, TOPR + HB); }
  // zemlja ispod trake postupno tamni prema dnu ekrana
  for (let j = 0, y = H; y < HB; j++, y += 12) { ctx.fillStyle = `rgba(22,12,26,${Math.min(.5, .08 + j * .07).toFixed(2)})`; ctx.fillRect(0, y, Wi, 12); }
  // upaljeni prozori noću
  if (P2.dk > .12) {
    const a = Math.min(1, (P2.dk - .12) * 4), w0 = Math.round(S.cam) - PX;
    ctx.fillStyle = `rgba(255,214,110,${a.toFixed(2)})`;
    for (const it of items) { const x = it.x - w0; if (x > Wi + 4) break; if (POZ_NA && it.t !== 'znak') continue; const z = it.big ? PZ : 1; if (x + it.s.w * z < -4) continue; const y = GY + 1 - it.h * z; for (const [lx, ly, lw, lh] of it.s.lights) ctx.fillRect(Math.round(x) + lx * z, y + ly * z, lw * z, lh * z); }
    for (const s of ST) if (s._sk) { const [x, sk, zz] = s._sk; if (x > Wi || x < -sk.w * zz) continue; for (const [lx, ly, lw, lh] of sk.lights) if (hsh(lx, ly) < .6) ctx.fillRect(x + lx * zz, HOR + 2 - (sk.h - ly) * zz, lw * zz, lh * zz); }
    if (!POZ_NA) for (const it of seaItems) { const x = it.x - w0; if (x > Wi || x + it.s.w < 0) continue; for (const [lx, ly, lw, lh] of it.s.lights) ctx.fillRect(Math.round(x) + lx, it.y + ly, lw, lh); }
    for (const [p, x0] of VIDH) for (const [lx, ly] of p.lights) if (hsh(p.i * PT + lx, ly) < .7) ctx.fillRect(x0 + lx, HOR - C_TH + ly, 1, 1);
  }
  // krijesnice u travi, noću na kopnu
  if (P2.star > .15) for (let i = 0; i < 12; i++) {
    const ph = now / 1000 + i * 1.7, a = Math.max(0, Math.sin(ph * 2.1 + i)) * Math.min(1, P2.star * 1.4); if (a < .12) continue;
    const x = Math.round(mod(hsh(i, 5) * Wi + Math.sin(ph * .7 + i) * 14 - S.cam * .3, Wi)), y = Math.round((i % 2 ? HOR + 3 + hsh(i, 6) * (RT - HOR - 5) : FG + 2 + hsh(i, 6) * (FS - FG - 4)) + Math.sin(ph * 1.3) * 2);
    if (zoneAt(kmX(x + Math.round(S.cam) - PX)).sea) continue;   // nad morem nema krijesnica
    ctx.fillStyle = `rgba(255,232,130,${(a * .35).toFixed(2)})`; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); ctx.fillStyle = `rgba(255,250,205,${a.toFixed(2)})`; ctx.fillRect(x, y, 1, 1);
  }
  // oblačić, zona, ploča
  const showB = S.tier && ['say', 'walk', 'board', 'ride', 'rest'].includes(st) && anchor;
  if (showB) { if (bub.textContent !== S.say) bub.textContent = S.say; bub.style.display = 'block'; const bw = bub.offsetWidth; let x = anchor[0] * SC; x = Math.min(Math.max(x, 22), stage.clientWidth - bw + 6); bub.style.left = x + 'px'; bub.style.top = Math.max(bub.offsetHeight + 16, OY + anchor[1] * SC) + 'px'; }
  else bub.style.display = 'none';
  const z = zoneAt(kmX(S.cam));
  if (z !== S.zone) { S.zone = z; zoneEl.innerHTML = `${z.n}<span>${z.d}</span>`; zoneEl.classList.remove('pulse'); void zoneEl.offsetWidth; zoneEl.classList.add('pulse'); }
  if (API.onFrame) API.onFrame(S.km, z);
}

/* ===== NATPISI ISPOD GRAĐEVINA (pravi tekst, uvijek oštar) ===== */
// [postaja, položaj u crtežu, natpis, red]
const LABELS = [['Rim', 256, 'Koloseum', 1], ['Rim', 95, 'Bazilika sv. Petra', 0], ['Asiz', 173, 'Bazilika sv. Franje', 0], ['Asiz', 346, 'Bazilika sv. Klare', 1], ['Loreto', 145, 'Bazilika Svete kuće', 0], ['Brezje', 112, 'Bazilika Marije Pomagaj', 0],
  ['Rijeka', 58, 'Trsatska gradina', 1], ['Rijeka', 135, 'Gospa Trsatska', 0], ['Rijeka', 218, 'Gradski toranj', 1],
  ['Zadar', 22, 'Rimski forum', 0], ['Zadar', 82, 'Sv. Donat', 1], ['Zadar', 155, 'Katedrala sv. Stošije', 0], ['Zadar', 262, 'Morske orgulje i Pozdrav Suncu', 1], ['Split', 56, 'Dioklecijanova palača', 0], ['Split', 160, 'Peristil', 1], ['Split', 226, 'Katedrala sv. Duje', 0], ['Split', 279, 'Grgur Ninski', 1], ['Dubrovnik', 26, 'Minčeta', 1], ['Dubrovnik', 80, 'Vrata od Pila', 0], ['Dubrovnik', 117, 'Onofrijeva fontana', 1], ['Dubrovnik', 170, 'Stradun', 0], ['Dubrovnik', 243, 'Gradski zvonik', 1], ['Dubrovnik', 294, 'Crkva sv. Vlaha', 0],
  ['Kotor', 34, 'Vrata od mora', 0], ['Kotor', 104, 'Tvrđava sv. Ivana', 1], ['Kotor', 122, 'Katedrala sv. Tripuna', 0], ['Kotor', 184, 'Crkva sv. Nikole', 1], ['Drač', 22, 'Venecijanska kula', 0], ['Drač', 124, 'Rimski amfiteatar', 1], ['Drač', 210, 'Via Egnatia', 0], ['Drač', 260, 'Velika džamija', 1], ['Ohrid', 36, 'Sv. Sofija', 0], ['Ohrid', 96, 'Samuilova tvrđava', 1], ['Ohrid', 134, 'Plaošnik', 0], ['Ohrid', 212, 'Sv. Ivan Kaneo', 1], ['Ohrid', 286, 'Ohridsko jezero', 0], ['Solun', 80, 'Bijeli toranj', 1], ['Solun', 127, 'Galerijev slavoluk', 0], ['Solun', 176, 'Rotonda sv. Jurja', 1], ['Solun', 245, 'Sv. Dimitrije', 0],
  ['Carigrad', 66, 'Aja Sofija', 0], ['Carigrad', 154, 'Obelisk na Hipodromu', 1], ['Carigrad', 265, 'Plava džamija', 0], ['Carigrad', 362, 'Bospor i Djevojačka kula', 1], ['Nikeja', 52, 'Carigradska vrata', 0], ['Nikeja', 147, 'Aja Sofija u Nikeji', 1], ['Nikeja', 214, 'Ruševine crkve Uznesenja', 0], ['Nikeja', 302, 'Jezero i potonula bazilika', 1], ['Efez', 56, 'Veliko kazalište', 0], ['Efez', 172, 'Celzijeva knjižnica', 1], ['Efez', 225, 'Marijina crkva', 0], ['Efez', 259, 'Artemidin stup', 1], ['Efez', 308, 'Kuća Majke Božje', 0], ['Mira', 40, 'Likijske grobnice', 1], ['Mira', 76, 'Rimsko kazalište', 0], ['Mira', 180, 'Crkva sv. Nikole', 0], ['Mira', 244, 'Kip sv. Nikole', 1], ['Mira', 280, 'Tri vrećice zlata', 0],
  ['Pafos', 24, 'Pavlov stup', 1], ['Pafos', 72, 'Crkva Chrysopolitissa', 0], ['Pafos', 124, 'Grobnice kraljeva', 1], ['Pafos', 180, 'Lučka utvrda', 0], ['Pafos', 246, 'Afroditina stijena', 1], ['Jafa', 40, 'Jonin brod', 1], ['Jafa', 116, 'Kuća Šimuna kožara', 0], ['Jafa', 205, 'Crkva sv. Petra', 1], ['Jafa', 261, 'Toranj sa satom', 0], ['Jafa', 300, 'Viseća naranča', 1], ['Jeruzalem', 16, 'Davidova kula', 0], ['Jeruzalem', 58, 'Jafanska vrata', 1], ['Jeruzalem', 74, 'Posljednja večera', 0], ['Jeruzalem', 101, 'Opatija Usnuća', 1], ['Jeruzalem', 146, 'Sv. Petar in Gallicantu', 0], ['Jeruzalem', 200, 'Tržnica', 1], ['Jeruzalem', 243, 'Abrahamova žrtva', 0], ['Jeruzalem', 280, 'Golgota', 1], ['Jeruzalem', 290, 'Adamova lubanja', 0], ['Jeruzalem', 341, 'Prazan grob', 0], ['Jeruzalem', 421, 'Bazilika Svetoga groba', 1], ['Jeruzalem', 485, 'Via Dolorosa', 0], ['Jeruzalem', 535, 'Zid plača', 1], ['Jeruzalem', 584, 'Ribnjak Betesda', 0], ['Jeruzalem', 635, 'Damaščanska vrata', 1], ['Jeruzalem', 677, 'Getsemani', 0]
];
lblWrap = document.createElement('div'); lblWrap.className = 'labels'; stage.insertBefore(lblWrap, $('#zone'));
const LBL = LABELS.map(([n, dx, t, row]) => { const s = ST.find(q => q.n === n), el = document.createElement('span'); el.className = 'lbl'; el.textContent = t; el.style.display = 'none'; lblWrap.append(el); return { x0: xKm(s.km) + s.off, dx, el, row, on: false, fine: SCN[n][3] === 'fine' }; });
const LBLZ = ZNAM.filter(z => z.lbl).map(zn => { const el = document.createElement('span'); el.className = 'lbl'; el.textContent = zn.lbl; el.style.display = 'none'; lblWrap.append(el); return { zn, el, on: false }; });
// natpisi uz naslikanu pozadinu: [stupac u slici, natpis], vide se dok je slika više od pola vidljiva
const LBLP = POZ.flatMap(P => (P.lbl || []).map(([lx, t], k) => { const el = document.createElement('span'); el.className = 'lbl'; el.textContent = t; el.style.display = 'none'; lblWrap.append(el); return { P, lx, el, row: k % 2, on: false }; }));
// natpis nikad ne izlazi s ekrana: uz rub se zaustavi, a strelica i dalje pokazuje na zgradu; kad zgrada ode s ekrana,
// natpis uz rub izblijedi
const lblIznova = () => { for (const L of [...LBLP, ...LBLZ, ...LBL]) L.lw = 0; };   // širina natpisa ponovno nakon fonta i promjene veličine
addEventListener('resize', lblIznova); if (document.fonts) document.fonts.ready.then(lblIznova);
function lblX(L, x, W) {
  const w = L.lw || (L.lw = L.el.offsetWidth) || 0, lo = w / 2 + 4, hi = W - w / 2 - 4;
  let xc = x, op = 1;
  if (w && hi > lo) { if (x < lo) { xc = lo; op = x < 0 ? Math.max(0, 1 + x / 48) : 1; } else if (x > hi) { xc = hi; op = x > W ? Math.max(0, 1 - (x - W) / 48) : 1; } }
  const k = Math.round(Math.max(9, Math.min(w - 9, w / 2 + x - xc))), o = op.toFixed(2);
  if (L.k !== k) { L.el.style.setProperty('--k', k + 'px'); L.k = k; }
  if (L.op !== o) { L.el.style.opacity = o; L.op = o; }
  return xc;
}
function placeLabels() {
  const w0 = Math.round(S.cam) - PX, W = stage.clientWidth;
  for (const L of LBLP) { const P = L.P, gx = P._x + L.lx * P._z, ok = POZ_NA && (P._l != null ? P._w > 0 && gx > P._l + 8 && gx < P._r - 8 : P._w > .5), x = ok ? gx * SC : -999, vis = x > -160 && x < W + 160; if (vis !== L.on) { L.el.style.display = vis ? 'block' : 'none'; L.on = vis; } if (vis) L.el.style.transform = `translate(${Math.round(lblX(L, x, W))}px,${Math.round(OY + (FG + 2) * SC + L.row * (SC < 2.5 ? 22 : 26))}px) translateX(-50%)`; }
  for (const L of LBLZ) { const zn = L.zn, x = zn._x === undefined ? -999 : (zn._x + zn.lx * zn._z) * SC, vis = x > -160 && x < W + 160; if (vis !== L.on) { L.el.style.display = vis ? 'block' : 'none'; L.on = vis; } if (vis) L.el.style.transform = `translate(${Math.round(lblX(L, x, W))}px,${Math.round(OY + (FG + 2) * SC + (SC < 2.5 ? 22 : 26))}px) translateX(-50%)`; }
  for (const L of LBL) { const x = POZ_NA ? -999 : (L.x0 + L.dx * (L.fine ? likP(KD) / KD : PZ) - w0) * SC, vis = x > -160 && x < W + 160; if (vis !== L.on) { L.el.style.display = vis ? 'block' : 'none'; L.on = vis; } if (vis) L.el.style.transform = `translate(${Math.round(lblX(L, x, W))}px,${Math.round(OY + (FG + 2) * SC + L.row * (SC < 2.5 ? 22 : 26))}px) translateX(-50%)`; }
}

/* ===== JAVNO SUČELJE ZA IGRU ===== */
let CONF = [];
function tileCanvas(w, h, z = 3) { const dpr = window.devicePixelRatio || 1, Z = Math.max(1, Math.round(z * dpr)), c = document.createElement('canvas'); c.width = w * Z; c.height = h * Z; c.style.width = (w * Z / dpr) + 'px'; const g = c.getContext('2d'); g.setTransform(Z, 0, 0, Z, 0, 0); g.imageSmoothingEnabled = false; return [c, g]; }
/* Sličice novih vozila (faza 4): naslikano vozilo iz PixelLaba (auto, motor, helikopter, avion) ili magarac i tandem iz #62,
   s igračevim likom iz ormara, smanjeno da stane u istu pločicu kao staro vozilo (w × h, tlo na dnu). id: model iz ormara
   (sličice u ormaru); bez njega vozilo koje igrač vozi. f > 0: kadar vožnje (karta). Vraća false dok slike, vozilo ili
   lik nisu spremni: tada se crta staro vozilo, a pločica se ponovo nacrta kad se učitaju (osvjeziSlicice). */
function plvSpreman(v, id) {
  if (STARA_VOZ || !PLV[v]) return null;
  const P = plvModel(v, id !== undefined ? id : ODJ[PLV[v].id[0]]); if (!P) return null;
  return plvSlojevi(P).every(t => plvSlika(P.ime, t).ok) ? P : null;
}
function slicicaNova(g, v, f, w, h, riders, id, hex) {
  let P = plvSpreman(v, id), vz = false;
  if (!P && id === undefined && VZG[v] && VZ && !STARA_VOZ && window.GhibliPut && GhibliPut.vozila62() && GhibliPut.spol() && (!riders || GhibliPut.jahac(v === 'donkey' ? 'mag' : 'ped', 0))) {
    const e = VZ.velicina(VZG[v].ime); P = Object.assign({ w: e.sirina, h: e.visina, G: e.tlo }, VZG[v]); vz = true;
  }
  if (!P) return false;
  const T = g.getTransform(), Z = T.a, k = Math.min((w - 2) / P.w, (h - 2) / P.h), pv = Z * k;
  const ex = Math.round(T.e + (w - P.w * k) / 2 * Z), ey = Math.round(T.f + (h - 1 - (P.G + 1) * k) * Z), o = { p: riders, j: riders, slicica: true, hex };
  if (vz) { vzCrtaj(g, P, v, ex, ey, pv, Object.assign(o, { moving: f > 0 }), f * 6); return true; }
  return plvCrtaj(g, P, ex, ey, pv, o, f, f > 0, f * .8);
}
function paintVehicle(g, v, f, w, h, riders, V = VEH[v], id, hex) {   // vraća true kad je nacrtano naslikano vozilo (hex je tad već primijenjen)
  g.clearRect(0, 0, w, h);
  if (v !== 'walk' && slicicaNova(g, v, f, w, h, riders, id, hex)) return true;
  if (V && V.sc && V.sc !== 1) { g.translate(w / 2, h - 2); g.scale(V.sc, V.sc); g.translate(-w / 2, -(h - 2)); }
  const Z = g.getTransform().a, put = (s, x, y) => s.hi ? drawHi(g, s, x, y, s.kP ? Z / 3 : Math.max(1, Math.round(Z / 3))) : s.z ? g.drawImage(s.c, x - s.ox, y - s.oy, s.c.width / s.z, s.c.height / s.z) : g.drawImage(s.c, x - s.ox, y - s.oy);
  if (v === 'walk') { put(pilgrim(riders ? f : 0), 4, h - 28); put(jesus(riders ? (f + 2) % 4 : 0, false, riders ? 'you' : 'down'), 20, h - 30); return; }
  const L = V.build(f, true, riders && v === 'jet'), ox = Math.round(w / 2 - (V.span[0] + V.span[1]) / 2), oy = h - V.G - 2;
  const rid = faza => {
    if (!riders) return;
    const pS = V.hipP && pilgrim(0, true, V.arm || (['bike', 'moto'].includes(v) ? 'fwd' : 'up'), !!V.helmet), jS = V.hipJ && jesus(0, true, 'fwd');
    if (V.clip) {
      const G = window.GhibliPut, pK = V.hipP && G && G.okvir('p', 'kabina'), jK = V.hipJ && G && G.okvir('j', 'kabina');
      put(clipRiders(V.clip(), [[pK || pS, V.hipP[0] - HIP_P[0], V.hipP[1] - HIP_P[1], V.kx && V.kx.p], [jK || jS, V.hipJ[0] - HIP_J[0], V.hipJ[1] - HIP_J[1], V.kx && V.kx.j]], Z, V.rs), ox, oy); return;
    }
    g.save(); g.translate(ox, oy);
    HIB.oba(g, pS, jS, V, Z, f, faza);
    g.restore();
  };
  if (V.ride === 'before') rid(); if (V.pedal || V.peg) rid('iza'); if (L.back) put(L.back, ox, oy); if (V.ride !== 'before') rid(); if (L.front) put(L.front, ox, oy);
  if (L.glass) { g.globalAlpha = V.glassA || .28; put(L.glass, ox, oy); g.globalAlpha = 1; }
  if (v === 'donkey' && riders) put(jesus(f, false, 'back'), ox + V.jx - 8, h - 2 - 28 - 2);
}
const TILE = { walk: [44, 36], donkey: [80, 80], bike: [96, 80], car: [140, 46], moto: [100, 84], heli: [172, 62], jet: [184, 58] };
const overlay = (id, html, ms, cls) => { const el = $(id); if (!el) return; el.innerHTML = html; el.className = cls; void el.offsetWidth; el.classList.add('on'); clearTimeout(el._t); if (ms) el._t = setTimeout(() => el.classList.remove('on'), ms); };
const API = {
  ST, TIERS, GOAL, ZONES, onFrame: null,
  get km() { return S.km; }, get busy() { return !!S.step; }, get jIn() { return !!S.jIn; },   // jIn: Isus hoda uz hodočasnika (prije vozila prvo izađe s puta)
  ride: (v, km, say, korak) => go(v, km, say, korak),
  reset: km => resetState(km || 0),
  // prostor koji igra zauzima gore (naslov i pitanje) i dolje (polje za odgovor), u CSS pikselima; scena se smjesti između
  okvir(o) { if (o.gore === OKV.gore && o.dolje === OKV.dolje) return; Object.assign(OKV, o); layout(); },
  mood(m, ms) { if (ms) { S.mood = m; S.moodUntil = performance.now() + ms; } else { S.moodBase = m; S.mood = null; } },
  confetti(n = 46) { const cols = ['#f2b134', '#e2573c', '#24a0a0', '#ffffff', '#b39ce0', '#5f8a3e']; for (let i = 0; i < n; i++) CONF.push({ x: PX + 8 + (Math.random() - .5) * 20, y: FEET - 30, vx: (Math.random() - .5) * 110, vy: -50 - Math.random() * 70, c: cols[i % cols.length], s: Math.random() < .3 ? 2 : 1, l: 1.2 + Math.random() * .8 }); },
  toast(text, ms = 4200) { overlay('#toast', text, ms, 'toast'); },
  // ako je Gospa već tu, odmah opet stavi ruku na rame; inače dolazi u svjetlu nakon kratke stanke
  gospa(delay = 0) { if (S.veh || S.step) return false; const now = performance.now(), t = S.gospa ? (now - S.gospa) / 1000 : -1; S.gospa = t >= GOSPA.ulaz * .75 && t < GOSPA.kraj ? now - GOSPA.rame * 1000 : now + delay; return true; },
  // koliko još ms Gospa ostaje u sceni (0 ako je nema); igra po tome vraća pitanje u vidik
  gospaJos() { return S.gospa ? Math.max(0, S.gospa + GOSPA.kraj * 1000 - performance.now()) : 0; },
  stamp(html, ms = 1700) { overlay('#stamp', html, ms, 'stamp'); },
  hurry(f = 4) { const s = S.step; if (!s) return; const now = performance.now(), p = Math.min(1, (now - S.t0) / 1000 / s.d); s.d /= f; S.t0 = now - p * s.d * 1000; S.steps.forEach(x => x.d /= f); },
  // ormar: vozila (auto, moto, heli, avion, avionBoja) i chibi lik { spol, odabir } u o.chibi
  odjeca(o) { ODJ = Object.assign({}, o || {}); if (o && o.chibi) likSlozi('p', o.chibi); if (o && o.gh && window.GhibliPut) GhibliPut.odjeni(o.lik === 'z' ? 'z' : 'm', o.gh); if (o && o.auto) pixUcitaj(o.auto); if (o && (o.heli || o.avion || o.moto)) setTimeout(() => { plvUcitajModel('heli', o.heli); plvUcitajModel('jet', o.avion); plvUcitajModel('moto', o.moto); }, 1500); },
  likovi: () => LIKOVI,
  // složeni list chibi lika (8×4 sličice, red 0 sprijeda) za sličice u profilu i ormaru
  likList(lik) { return LIKOVI.then(sl => sl.slozi('A', lik)); },
  crtez(k, a, b) { const f = { jesus: () => jesus(a || 0, false, b || 'down'), gospa: () => typeof gospa === 'function' ? gospa(a || 'mir') : null }[k]; LIK.bez = true; const r = f && f(); LIK.bez = false; return r ? r.c : null; },
  lik(o, f = 0, seat = false, arm = 'down', helmet = false) { return pilgrim(f, seat, arm, helmet, Object.assign({}, o || {})).c; },
  // karta puta: igračev složeni lik i sidra stopala (k: mjerilo prema starom malom liku); null dok se lik ne složi
  // r: piksel lika u pikselima scene (isti omjer lika i vozila kao u igri)
  likKarta() {
    // Ghibli lik iz ormara (faza 4): list u obliku starog (red 0 sprijeda, stupci 4 i 5; red 1 hod udesno, red 2 ulijevo),
    // sličice 160 × 224, noge u (80, 220); k: piksel lika u pikselima scene, kao na putu
    const G = window.GhibliPut && GhibliPut.list('p');
    if (G && G.anim.hod && G.anim.sp) {
      if (!LIK_KARTA || LIK_KARTA.izvor !== G) {
        const W = 160, H = 224, c = document.createElement('canvas'); c.width = W * 8; c.height = H * 3; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
        const sp = G.anim.sp[0]; [4, 5].forEach(col => g.drawImage(G.c, sp * W, 0, W, H, col * W, 0, W, H));
        for (let i = 0; i < 8; i++) {
          const k = G.anim.hod[Math.floor(i * G.anim.hod.length / 8)];
          g.drawImage(G.c, k * W, 0, W, H, i * W, H, W, H);
          g.save(); g.translate((i + 1) * W, 0); g.scale(-1, 1); g.drawImage(G.c, k * W, 0, W, H, 0, 2 * H, W, H); g.restore();
        }
        LIK_KARTA = { izvor: G, v: { sh: c, W, H, sid: { hod: [80, 220], fu: [80, 220] }, k: LIK_R * GhibliPut.kP } };
      }
      return LIK_KARTA.v;
    }
    const L = LIK.list.p; return L && L.c && LIK.sidra ? { sh: L.c, W: LIK.W, H: LIK.H, sid: LIK.sidra[L.spol] || LIK.sidra.m, k: LIK.WS / LIK.W, r: LIK_R } : null;
  },
  // f: sličica (kotači, pedale, rotor, elisa, noge magarca)
  thumb(v, riders = false, z = 1, f = 0) { const [w, h] = ((v === 'car' || v === 'moto' || v === 'heli') && VEH[v].tile) || TILE[v]; return plocicaNova(w, h, z, riders, g => paintVehicle(g, v, f, w, h, riders), !!(VEH[v] && VEH[v].clip)); },
  // karta puta: znamenitost postaje iz njezine scene (isti crtež kao u igri), izrezana (r: x, y, w, h u pikselima scene,
  // 0 je lijevi rub grada, a dno r je tlo) i hibridno zaglađena na D piksela po pikselu; svjetla: prozori (x, y, w, h) u pikselima izreza
  znamenitost(n, r, D = 3) {
    const t = SCN[n]; if (!t) return null;
    const s = spr('znp' + n + r.join() + WINTER, () => mk(t[0], t[1], t[2], { crop: r, ol: false, snow: WINTER })), M = 2, c = s.c;
    const svjetla = s.lights.filter(([x, y, w, h]) => x + w > r[0] && x < r[0] + r[2] && y + h > r[1] && y < r[1] + r[3]).map(([x, y, w, h]) => [x - r[0] + M, y - r[1] + M, w, h]);
    return { c: HIB.uHibrid(c, D), D, M, w: r[2], h: r[3], svjetla };
  },
  // cijeli grad iz igre u pikselima (za odabir izreza znamenitosti)
  gradPiksel(n) { const t = SCN[n]; if (!t) return null; const s = mk(t[0], t[1], t[2], { pad: [2, 12, 2, 0], ol: false }); return { c: s.c, ox: s.ox, oy: s.oy, w: t[0], h: t[1] }; },
  // sličica auta iz ormara (id iz PIX ili 'kupe'), f = sličica vrtnje kotača
  // hex: boja iz ormara. Naslikani auto preboja se na svojoj veličini (maska laka), a stari crtani auto, dok se slike ne učitaju, kao prije
  auto(id, riders = false, z = 1, f = 0, hex = null) { const V = autoVeh(id), [w, h] = V.tile || TILE.car; return plocicaNova(w, h, z, riders, g => { if (!paintVehicle(g, 'car', f, w, h, riders, V, id, hex) && hex && window.Ormar && Ormar.prebojajVozilo) { const c = g.canvas, o = Ormar.prebojajVozilo(c, hex); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(o, 0, 0); g.restore(); } }, !!V.clip); },
  // slike auta iz PixelLaba (vozila/): obećanje koje se ispuni kad su učitane (za ormar, da sličica ne pokaže zamjenski auto)
  autoUcitaj: id => pixUcitaj(id),
  autoGotov: id => !PIX[id] || !!PIX[id].gotovo,
  // sličica motora iz ormara (id iz PLM.moto ili 'sportski'; dok se slika ne učita, MOTORI), f = sličica vrtnje kotača
  // hex: boja iz ormara (naslikani motor preboja se na svojoj slici, i kad se slika učita kasnije; stari crtani cijela sličica);
  // naslikani motori iz ormara crtaju se u pločici sportskog, pa su svi jednako veliki; dok se slike ne učitaju, pločica je prazna
  // (osvjeziSlicice je nacrta čim stignu), jer stari crtež ne stane lijepo u tu pločicu
  moto(id, riders = false, z = 1, f = 0, hex = null) { const N = PLM.moto[id] && !STARA_VOZ, V = motoVeh(id), [w, h] = ((N ? HIB.moto() : V).tile) || TILE.moto; return plocicaNova(w, h, z, riders, g => { if (N && !plvSpreman('moto', id)) return; if (!paintVehicle(g, 'moto', f, w, h, riders, V, id, hex) && hex && window.Ormar && Ormar.prebojajVozilo) { const c = g.canvas, o = Ormar.prebojajVozilo(c, hex); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(o, 0, 0); g.restore(); } }, false); },
  // sličica helikoptera iz ormara (id iz HELI ili 'civilni'), f = sličica vrtnje rotora
  // hex: boja iz ormara (naslikani helikopter se preboja po svojoj slici, stari crtani cijela sličica)
  heli(id, riders = false, z = 1, f = 0, hex = null) { const V = heliVeh(id), [w, h] = V.tile || TILE.heli; return plocicaNova(w, h, z, riders, g => { if (!paintVehicle(g, 'heli', f, w, h, riders, V, id, hex) && hex && window.Ormar && Ormar.prebojajVozilo) { const c = g.canvas, o = Ormar.prebojajVozilo(c, hex); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(o, 0, 0); g.restore(); } }, !!V.clip); },
  // sličica aviona iz ormara (id iz AVM ili 'mlaznjak', boja iz AV_BOJE), f = sličica elise i plamena
  // hex: boja iz ormara za naslikani avion; stari crtani avion boju dobiva iz boja (AV_BOJE)
  avion(id, boja, riders = false, z = 1, f = 0, hex = null) { const V = avionVeh(id, boja), [w, h] = TILE.jet; return plocicaNova(w, h, z, riders, g => paintVehicle(g, 'jet', f, w, h, riders, V, id, hex), !!V.clip); },
  avionBoje: AV_BOJE,
  zoneAt, stationAt: km => ST.filter(s => s.km <= km + .01).pop(), nextStation: km => ST.find(s => s.km > km + .01),
  // naslikana slika mjesta na kojem je igrač (za profil): ista slika koju igra pokazuje na tom km
  pozadina(km) { const p = POZ.filter(x => x.km <= (km || 0) + .01).pop() || POZ[0]; return { src: 'pozadina/' + p.n + '.webp?v=' + POZ_V, y0: p.y0 || POZ_Y0, h: POZ_H }; }
};
buildItems();
buildRek();
resetState();
requestAnimationFrame(tick);
window.Scena = API;
window.SUP = { go, get S() { return S; }, jump(km) { if (S.step) return; S.km = S.prevKm = km; S.cam = xKm(km); S.lastCam = S.cam; S.jIn = true; } };
}
