/* Hodočasnik: karta puta.
   Na kraju dana traka napretka savije se u pikselnu kartu Sredozemlja: postaje se pojave na svojim mjestima,
   igračev lik (onaj koji je složio u ormaru) hoda današnje kilometre, a uz postaju na kojoj je stao stoji njezina šala.
   Imena, padeži, kilometri i opisi postaja dolaze iz scena.js (Scena.ST). Koordinate, smjer natpisa, podnaslov
   i šala svake postaje su u data/karta.json, zajedno s obalama i granicama iz Natural Earth (javno dobro).
   Karta se crta u maloj razlučivosti i povećava bez zaglađivanja; natpisi su pravi tekst, kao u sceni. */
{
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], by = (x, y) => BY[(y & 3) * 4 + (x & 3)];
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const K = { ink: '#1f1724', gold: '#f2b134', gold2: '#d99520', bar: '#21434f', cream: '#fff8e6', road: '#6b4a2a', foam: '#f4f6f8', roof: '#c0392f', dome: '#a9bccb' };
const RGB = {};
for (const [k, v] of Object.entries({
  deep: '#14323d', coast: '#5e5b3f', border: '#8a805c', shadow: '#3c80b2',
  sea0: '#a6d8f0', sea1: '#80c3e6', sea2: '#66b2dc', sea3: '#4f9ccc', sea4: '#4793c4', wave: '#b4e0f4',
  n0: '#a9b27a', n1: '#97a46a', n2: '#bcc48d', m0: '#cdbd86', m1: '#bcad78', m2: '#dccd98', s0: '#ddc692', s1: '#cfb682', s2: '#e8d6a6',
  tree: '#5f8452', tree2: '#46683c', treeL: '#7fa065', rock: '#9aa5b0', rock2: '#717d8a', rockL: '#c3ccd4', snow: '#f7f9fc', rockk: '#4a5560',
  rz: '#f7efdc', rzk: '#1f1724', rzg: '#f2b134', rzr: '#c0392f'
})) RGB[k] = hx(v);
/* sličice: crkvica (postaja), bazilika s kupolom (Rim, Jeruzalem), planine, stablo, val, ruža vjetrova i rezervni hodočasnik */
const CRKVA = ['...k...', '..kxk..', '.kxxxk.', 'kxxxxxk', '.kwwwk.', '.kwkwk.', '.kkkkk.'];
const KUPOLA = ['....k....', '...kxk...', '..kxxxk..', '.kxxxxxk.', 'kkkkkkkkk', 'kwkwkwkwk', 'kwwwkwwwk', 'kkkkkkkkk'];
const PLAN = ['....k....', '...kwk...', '..kwwlk..', '.klwgldk.', 'klggggddk', 'kgggggddk'], PLANM = ['..k..', '.kwk.', 'klgdk', 'kggdk'];
const PLANB = { k: RGB.rockk, w: RGB.snow, l: RGB.rockL, g: RGB.rock, d: RGB.rock2 };
const DRVO = ['.l.', 'ltt', 'ttu', '.u.'], DRVOB = { t: RGB.tree, u: RGB.tree2, l: RGB.treeL };
const VAL = ['.ww..', 'w..ww'], VALB = { w: RGB.wave };
const RUZA = ['......k......', '.....kgk.....', '.....kgk.....', '....kgwgk....', '.k..kgwgk..k.', 'kwkkkgwgkkkwk', '.kwwwwrwwwwk.', 'kwkkkrwrkkkwk', '.k..krwrk..k.', '....krwrk....', '.....krk.....', '.....krk.....', '......k......'];
const RUZAB = { k: RGB.rzk, w: RGB.rz, g: RGB.rzg, r: RGB.rzr };
const LIKR = ['...kkk...', '..khhhk..', '..khssk.k', '..khssk.w', '.kkrrrkkw', 'krrrgrrkw', 'krrrrrdkw', 'krrrrrdkw', '.krrrrdkw', '.kr..rk.w', '.kk..kk.w'];
const LIKRB = { k: K.ink, h: '#8a5a32', s: '#f1c9a0', r: '#a8702e', d: '#8a5a26', w: '#6b4a2a', g: K.gold };
const rad = d => d * Math.PI / 180, merc = p => Math.log(Math.tan(Math.PI / 4 + rad(p) / 2));
const hav = (a, b) => { const dA = rad(b.lat - a.lat), dO = rad(b.lon - a.lon), h = Math.sin(dA / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dO / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); };
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, io = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const fmt = n => Math.round(n).toLocaleString('hr-HR');
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
const noise = (x, y, s) => { const X = Math.floor(x / s), Y = Math.floor(y / s), fx = sm(x / s - X), fy = sm(y / s - Y), a = hash(X, Y), b = hash(X + 1, Y), c = hash(X, Y + 1), d = hash(X + 1, Y + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
function sprite(g, rows, x, y, pal) { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = rows[j][i]; if (c !== '.') { g.fillStyle = pal[c]; g.fillRect(x + i, y + j, 1, 1); } } }
function put(d, w, h, rows, x, y, pal) { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = rows[j][i], X = x + i, Y = y + j; if (c === '.' || X < 0 || Y < 0 || X >= w || Y >= h) continue; const o = (Y * w + X) * 4, v = pal[c]; d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; } }
/* udaljenost do najbližeg piksela druge vrste (8 susjeda), u dva prolaza */
function udaljenost(src, want, w, h, max) {
  const d = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = src[i] === want ? 0 : max;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - w] + 1); if (x) v = Math.min(v, d[i - w - 1] + 1); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 1); } d[i] = v; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x < w - 1) v = Math.min(v, d[i + 1] + 1); if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 1); if (x) v = Math.min(v, d[i + w - 1] + 1); } d[i] = v; }
  return d;
}

const CSS = `.kar{position:relative}
.kst{position:relative;width:100%;aspect-ratio:16/10.4;max-height:72vh;min-height:280px;overflow:hidden;background:#14323d;border:4px solid #1f1724;box-shadow:6px 6px 0 #0a1a20}
.kst canvas{position:absolute;left:0;top:0;image-rendering:pixelated;image-rendering:crisp-edges}
.klab{position:absolute;inset:0;pointer-events:none}
.kl{position:absolute;left:0;top:0;margin:0;background:#fff8e6;color:#1f1724;border:2px solid #1f1724;font:800 13px/1.15 Nunito,system-ui,sans-serif;padding:2px 7px 3px;white-space:nowrap;box-shadow:2px 2px 0 rgba(0,0,0,.3);pointer-events:auto;cursor:pointer;opacity:0;visibility:hidden;text-align:left}
.kl.on{opacity:1;visibility:visible;animation:kpop .24s steps(3) both}
.kl small{display:block;font:700 11px/1.25 Nunito,system-ui,sans-serif;color:#5d5560}
.kl.mal{font-size:12px;padding:1px 5px 2px}
.kl.dan{background:#f2b134}.kl.dan small{color:#1f1724}
.kl.cilj{font:800 15px/1.1 'Baloo 2',Nunito,system-ui,sans-serif}
.kl:focus-visible{outline:3px solid #f2b134;outline-offset:2px}
.kl[data-d=n]::after,.kl[data-d=s]::after{content:"";position:absolute;left:50%;margin-left:-5px;border:5px solid transparent}
.kl[data-d=n]::after{top:100%;border-top-color:#1f1724;border-bottom:0}.kl[data-d=s]::after{bottom:100%;border-bottom-color:#1f1724;border-top:0}
.kmo{position:absolute;left:0;top:0;transform:translate(-50%,-50%);font:italic 700 12px/1 Nunito,system-ui,sans-serif;color:#f4fbff;text-shadow:1px 1px 0 #2f6f9c;white-space:nowrap;opacity:0;visibility:hidden}
.kmo.on{opacity:.92;visibility:visible;transition:opacity .4s steps(4)}
.klik{position:absolute;left:0;top:0;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;z-index:1}
@keyframes kpop{from{transform:scale(.5)}to{transform:none}}
.khud{position:absolute;right:8px;top:8px;background:#1f1724;color:#ffe9b0;padding:6px 12px 8px;box-shadow:4px 4px 0 rgba(0,0,0,.35);pointer-events:none;min-width:190px}
.khud .kkm{font:800 30px/1 'Baloo 2',Nunito,system-ui,sans-serif;color:#f2b134;font-variant-numeric:tabular-nums;white-space:nowrap}
.khud .kkm i{font:800 15px Nunito,system-ui,sans-serif;font-style:normal;margin-left:3px}
.khud small{display:block;font:700 13px/1.3 Nunito,system-ui,sans-serif;color:#bfe0da;white-space:nowrap}
.khud .kvo{grid-column:1/-1;margin:4px 0 0;font:800 14px/1.2 Nunito,system-ui,sans-serif;color:#f2b134;white-space:nowrap}
.khud .kzn{border-top:2px solid #3a3040;margin-top:6px;padding-top:5px;font:800 18px/1.15 'Baloo 2',Nunito,system-ui,sans-serif}
.khud .kzn span{display:block;font:700 13px/1.25 Nunito,system-ui,sans-serif;color:#bfe0da}
.kfin{position:absolute;left:14px;bottom:14px;max-width:min(440px,calc(100% - 28px));background:#f7efdc;color:#1f1724;border:3px solid #1f1724;box-shadow:4px 4px 0 rgba(0,0,0,.35);padding:10px 14px 12px;opacity:0;visibility:hidden;transform:translateY(8px)}
.kfin.on{opacity:1;visibility:visible;transform:none;transition:opacity .3s steps(4),transform .3s steps(4)}
.kfin h3{font:800 22px/1.15 'Baloo 2',Nunito,system-ui,sans-serif;margin:0}
.kfin p{margin:4px 0 0;font-size:15px}.kfin .kop{color:#5d5560}
.kfin .knx{margin-top:8px;padding-top:6px;border-top:2px solid #e3d6b8;font-weight:800}
.kjoke{display:flex;gap:10px;align-items:flex-start;background:#fff8e6;border:2px dashed #b8a57c;padding:6px 10px;margin:8px 0 0;font-size:15px}
.kjoke::before{content:"";flex:0 0 12px;height:12px;margin-top:4px;background:#f2b134;box-shadow:inset -3px -3px 0 #d99520}
.kbub{position:absolute;z-index:2;max-width:min(300px,calc(100% - 16px));background:#fff;color:#1f1724;border:3px solid #1f1724;box-shadow:4px 4px 0 rgba(0,0,0,.35);padding:8px 12px 10px;font-size:14px}
.kbub[hidden]{display:none}.kbub b{font:800 18px/1.1 'Baloo 2',Nunito,system-ui,sans-serif;display:block}.kbub .ref{color:#5d5560;font-size:13px}
@media(max-width:640px){.kst{aspect-ratio:4/5.2}.khud{left:6px;right:6px;top:6px;min-width:0;display:grid;grid-template-columns:auto 1fr;gap:0 12px;align-items:end}.khud .kzn{grid-column:1/-1}.khud .kkm{font-size:26px}
.kfin{position:static;max-width:none;margin-top:14px;box-shadow:4px 4px 0 #0a1a20}.kl{font-size:12px;padding:1px 5px 2px}.kmo{font-size:11px}}
@media(prefers-reduced-motion:reduce){.kl.on{animation:none}.kfin.on,.kmo.on{transition:none}}`;
function css() { if (document.getElementById('karta-css')) return; const s = el('style'); s.id = 'karta-css'; s.textContent = CSS; document.head.appendChild(s); }

/* Karta u zadanom elementu. cfg: { podaci, postaje: [{n, g, km, t}], cilj, zona: km => { n, d }, lik: () => { sh, W, H, sid } | null } */
function mount(root, cfg) {
  css();
  const D = cfg.podaci, GOAL = cfg.cilj || 1200, zona = cfg.zona || (() => null), likIzvor = cfg.lik || (() => null);
  const G = cfg.postaje.map(s => Object.assign({}, s, D.postaje[s.n] || {})).filter(s => s.lat != null);
  root.classList.add('kar'); root.textContent = '';
  const st = el('div', 'kst'), cv = el('canvas'), lab = el('div', 'klab'), hud = el('div', 'khud'), bub = el('div', 'kbub'), fin = el('div', 'kfin'), lk = el('canvas', 'klik');
  cv.setAttribute('aria-hidden', 'true'); lk.setAttribute('aria-hidden', 'true'); bub.hidden = true; fin.setAttribute('aria-live', 'polite');
  hud.innerHTML = '<div class="kkm"><span></span><i>km</i></div><small></small><p class="kvo" hidden></p><div class="kzn"><b></b><span></span></div>';
  fin.innerHTML = '<h3></h3><p class="kop"></p><p class="kjoke"></p><p class="knx"></p>';
  st.append(cv, lab, hud, bub); lab.append(lk); root.append(st, fin);
  const g = cv.getContext('2d'), gl = lk.getContext('2d'), LANDP = new Path2D(D.kopno), BORDP = D.granice ? new Path2D(D.granice) : null;
  const proj = (lat, lon) => [D.S * rad(lon) + D.TX, -D.S * merc(lat) + D.TY];

  /* put: točke po zemljopisu (s usputnim mjestima iz podataka), kilometri iz igre */
  const pts = [{ b: proj(G[0].lat, G[0].lon), km: G[0].km, sea: 0 }]; G[0].idx = 0;
  for (let i = 1; i < G.length; i++) {
    const a = G[i - 1], c = G[i], via = ((D.putevi || {})[a.n + '>' + c.n] || []).map(([lat, lon]) => ({ lat, lon })), ch = [a, ...via, c];
    const seg = []; let tot = 0; for (let j = 1; j < ch.length; j++) { const d = hav(ch[j - 1], ch[j]); seg.push(d); tot += d; }
    const sea = (D.more || []).includes(c.n) ? 1 : 0; let acc = 0;
    for (let j = 1; j < ch.length; j++) {
      const p0 = proj(ch[j - 1].lat, ch[j - 1].lon), p1 = proj(ch[j].lat, ch[j].lon), n = Math.max(4, Math.round(seg[j - 1] / 8));
      for (let q = 1; q <= n; q++) { const u = q / n; pts.push({ b: [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u], km: a.km + (c.km - a.km) * (acc + seg[j - 1] * u) / (tot || 1), sea }); }
      acc += seg[j - 1];
    }
    c.idx = pts.length - 1;
  }

  /* natpisi postaja (pravi tekst, kao natpisi ispod građevina u sceni) i imena mora */
  const labs = G.map((c, i) => {
    const b = el('button', 'kl' + (i === G.length - 1 ? ' cilj' : '')); b.type = 'button'; b.textContent = c.n;
    if (c.pod) b.append(el('small', null, c.pod));
    b.onclick = e => { e.stopPropagation(); pokazi(i); }; lab.append(b); return b;
  });
  const mora = (D.mora || []).map(([n, lat, lon]) => { const e = el('span', 'kmo', n); lab.insertBefore(e, lab.firstChild); return { e, p: proj(lat, lon) }; });
  st.addEventListener('click', e => {
    bub.hidden = true; if (!L || e.target !== cv) return;
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / L.PX, y = (e.clientY - r.top) / L.PX;
    let best = -1, bd = 8; G.forEach((c, i) => { const p = pts[c.idx].m, d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { e.stopPropagation(); pokazi(best, true); }
  });

  let L = null, A = { prije: 0, sada: 0, dionice: [] }, raf = 0, t0 = 0, last = 0, mah = 0;
  const T = { hold: 600, morph: 1800, lab: 1200 };
  /* tempo: svaki točan odgovor je dionica s vozilom kojim se prešla (kao u igri). Kopnena vozila idu po putu:
     milisekunde po km iz data/karta.json (tempo), puta faktor vozila; Hrvatska (tempo.sporije) ide sporije, uz postaje
     se malo uspori, a svaka dionica se zaleti i zakoči. Helikopter i mlažnjak lete ravno preko karte, brzo.
     Između dionica je kratka stanka dok se mijenja vozilo. */
  const VOZ = { walk: ['Hodanje', 2.4], donkey: ['Magarac', 2], bike: ['Bicikl za dvoje', 1.4], car: ['Auto', .9], moto: ['Motor', .7], heli: ['Helikopter', 0, 5], jet: ['Mlažnjak', 0, 3] };
  const leti = v => !!(VOZ[v] && VOZ[v][2]);
  let TEMPO = null;
  function tempo() {
    const TP = D.tempo || {}, base = TP.ms_po_km || 10, up = TP.uz_postaje == null ? 8 : TP.uz_postaje, VF = TP.vozila || {};
    let legs = [], k = A.prije;
    for (const d of A.dionice) { if (k >= GOAL - 1e-6) break; const b = Math.min(GOAL, k + d.km); if (b > k) legs.push({ v: VOZ[d.v] ? d.v : 'walk', a: k, b }); k = b; }
    if (Math.abs(k - A.sada) > 1) legs = A.sada > A.prije ? [{ v: 'walk', a: A.prije, b: A.sada }] : [];
    for (const L1 of legs) {
      const f = VF[L1.v] != null ? VF[L1.v] : VOZ[L1.v][1];
      if (leti(L1.v)) { L1.d = 700 + (L1.b - L1.a) * (VF[L1.v] != null ? VF[L1.v] : VOZ[L1.v][2]); continue; }
      const w = km => {
        let v = base * f;
        for (const [p, q, x0] of TP.sporije || []) { const r = 18, x = sm(cl((km - (p - r)) / r)) * sm(cl((q + r - km) / r)); v *= 1 + (x0 - 1) * x; }
        for (const c of G) { const d = Math.abs(km - c.km); if (d < 10) v += up * Math.min(1, f) * (1 - d / 10) ** 2; }
        const s1 = km - L1.a, e1 = L1.b - km, r = Math.min(14, (L1.b - L1.a) / 3); if (s1 < r) v += 10 * (1 - s1 / r) ** 2; if (e1 < r) v += 14 * (1 - e1 / r) ** 2;
        return v;
      };
      const n = Math.max(1, Math.ceil(L1.b - L1.a)), dk = (L1.b - L1.a) / n, C = new Float64Array(n + 1);
      for (let i = 1; i <= n; i++) C[i] = C[i - 1] + w(L1.a + (i - .5) * dk) * dk;
      L1.C = C; L1.n = n; L1.d = Math.max(500, C[n]);
    }
    const STANKA = 380, sum = legs.reduce((s1, L1) => s1 + L1.d, 0), max = (TP.najdulje_ms || 18000) - STANKA * Math.max(0, legs.length - 1), sc = sum > max ? max / sum : 1;
    let t = 0;
    legs.forEach((L1, i) => { if (i) t += STANKA; L1.d *= sc; L1.t0 = t; t += L1.d; L1.t1 = t; });
    TEMPO = { legs, tot: legs.length ? t : 1500 };
  }
  /* stanje u trenutku tau: km do kojeg je put prijeđen, trenutna dionica i koliko je odmakla */
  const stanje = tau => {
    const legs = TEMPO ? TEMPO.legs : [];
    if (!legs.length) return { km: A.sada, leg: null, u: 1 };
    if (tau <= 0) return { km: legs[0].a, leg: legs[0], u: 0, stoji: true };
    for (const L1 of legs) {
      if (tau < L1.t0) return { km: L1.a, leg: L1, u: 0, stoji: true };
      if (tau <= L1.t1) {
        const u = (tau - L1.t0) / (L1.d || 1);
        if (!L1.C) return { km: L1.a, leg: L1, u };
        const T1 = u * L1.C[L1.n]; let lo = 0, hi = L1.n; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (L1.C[mid] <= T1) lo = mid; else hi = mid; }
        return { km: L1.a + (lo + (T1 - L1.C[lo]) / ((L1.C[hi] - L1.C[lo]) || 1)) * (L1.b - L1.a) / L1.n, leg: L1, u };
      }
    }
    return { km: legs[legs.length - 1].b, leg: null, u: 1 };
  };
  const travelDur = () => TEMPO ? TEMPO.tot : 1500;
  const trStart = () => T.hold + T.morph + T.lab * .6, endT = () => trStart() + travelDur() + 500;
  const stationAt = km => { let s = 0; G.forEach((c, i) => { if (c.km <= km + 1e-6) s = i; }); return s; };

  function layout() {
    const W = st.clientWidth, H = st.clientHeight; if (!W || !H) return;
    const PX = W > 1300 ? 3 : 2, w = Math.ceil(W / PX), h = Math.ceil(H / PX), narrow = W < 640;
    cv.width = w; cv.height = h; cv.style.width = w * PX + 'px'; cv.style.height = h * PX + 'px';
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p.b[0]); x1 = Math.max(x1, p.b[0]); y0 = Math.min(y0, p.b[1]); y1 = Math.max(y1, p.b[1]); }
    const pl = narrow ? 14 : 34, pr = narrow ? 16 : 40, pt = narrow ? Math.ceil(hud.offsetHeight / PX) + 22 : 22, pb = narrow ? 12 : 16;
    const k = Math.min((w - pl - pr) / (x1 - x0), (h - pt - pb) / (y1 - y0));
    const ox = pl + ((w - pl - pr) - (x1 - x0) * k) / 2 - x0 * k, oy = pt + ((h - pt - pb) - (y1 - y0) * k) / 2 - y0 * k;
    const sx0 = 12, sx1 = w - 13, sy = Math.round(narrow ? pt + (h - pt) * .45 : h * .56);
    for (const p of pts) { p.m = [ox + p.b[0] * k, oy + p.b[1] * k]; p.s = [sx0 + p.km / GOAL * (sx1 - sx0), sy]; }
    L = { W, H, PX, w, h, k, ox, oy, narrow };
    buildMap(); placeLabels();
  }

  /* podloga: kopno s obalom i rubom, sjena kopna na moru, dubine mora, granice, šume, planine, valovi i ruža vjetrova */
  function buildMap() {
    const { w, h, k, ox, oy, PX } = L, mc = document.createElement('canvas'); mc.width = w; mc.height = h;
    const mg = mc.getContext('2d'); mg.setTransform(k, 0, 0, k, ox, oy); mg.fill(LANDP);
    const a = mg.getImageData(0, 0, w, h).data, land = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) land[i] = a[i * 4 + 3] > 127 ? 1 : 0;
    let bord = null;
    if (BORDP) { mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, w, h); mg.setTransform(k, 0, 0, k, ox, oy); mg.lineWidth = .9 / k; mg.stroke(BORDP); const b = mg.getImageData(0, 0, w, h).data; bord = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) bord[i] = b[i * 4 + 3] > 90 ? 1 : 0; }
    const dS = udaljenost(land, 1, w, h, 30), dL = udaljenost(land, 0, w, h, 30);
    const isL = (x, y) => x >= 0 && y >= 0 && x < w && y < h ? land[y * w + x] : 0;
    const out = new Uint8ClampedArray(w * h * 4), bg = new Uint8ClampedArray(w * h * 4), shum = [];
    for (let y = 0; y < h; y++) {
      const lat = Math.atan(Math.sinh((D.TY - (y + .5 - oy) / k) / D.S)) * 180 / Math.PI, t1 = cl((44 - lat) / 6) * 16, t2 = cl((38 - lat) / 5) * 16;
      for (let x = 0; x < w; x++) {
        const i = y * w + x, o = i * 4, b = by(x, y); let c;
        if (land[i]) {
          const z = t2 > b ? 's' : t1 > b ? 'm' : 'n', dl = dL[i];
          if (dl <= 1) c = RGB.coast;
          else if (dl === 2) c = RGB[z + '2'];
          else if (bord && bord[i] && (x + y) % 2 === 0) c = RGB.border;
          else { const nz = noise(x, y, 16), v = nz > .64 ? 1 : nz < .3 ? 2 : 0; c = RGB[z + v]; if (lat > 38.5 && dl > 4 && noise(x + 400, y + 400, 24) > .6 && (x % 5 === 2) && (y % 4 === (x / 5 | 0) % 2 * 2) && hash(x, y) < .72) shum.push([x - 1 + (hash(y, x) < .5 ? 0 : 1), y - 2]); }
        } else {
          const ds = dS[i];
          if (isL(x - 1, y - 1) || (PX < 3 && isL(x - 2, y - 2))) c = RGB.shadow;
          else if (ds <= 1) c = RGB.sea0;
          else if (ds <= 3) c = RGB.sea1;
          else if (ds <= 7) c = (ds - 3) * 4 > b ? RGB.sea3 : RGB.sea2;
          else if (ds <= 18) c = RGB.sea3;
          else c = (ds - 18) * 2 > b ? RGB.sea4 : RGB.sea3;
        }
        out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255;
        bg[o] = RGB.deep[0]; bg[o + 1] = RGB.deep[1]; bg[o + 2] = RGB.deep[2]; bg[o + 3] = 255;
      }
    }
    for (const [x, y] of shum) put(out, w, h, DRVO, x, y, DRVOB);
    for (let y = 6; y < h - 4; y += 13) for (let x = 4 + (y * 7) % 11; x < w - 6; x += 23) { const jx = x + Math.floor(hash(x, y) * 8), jy = y + Math.floor(hash(y, x) * 5), i = jy * w + jx; if (i >= 0 && i < w * h && !land[i] && dS[i] > 6 && hash(jx, jy) < .55) put(out, w, h, VAL, jx, jy, VALB); }
    for (const [lat, lon] of D.planine || []) {
      const p = proj(lat, lon), x = Math.round(ox + p[0] * k), y = Math.round(oy + p[1] * k), ok = (X, Y) => isL(X, Y) && dL[Y * w + X] > 2;
      if (ok(x - 8, y + 4) && ok(x + 8, y + 3)) { put(out, w, h, PLANM, x - 9, y - 1, PLANB); put(out, w, h, PLANM, x + 5, y, PLANB); }
      if (ok(x, y) && ok(x - 4, y + 3) && ok(x + 4, y + 3)) put(out, w, h, PLAN, x - 4, y - 3, PLANB);
    }
    L.map = out; L.bg = bg; L.fb = new ImageData(w, h); L.dS = dS; L.land = land;
    // ruža vjetrova: prvo slobodno mjesto na otvorenom moru, izvan okvira s brojem i kartice kraja dana
    const zab = [rel(hud.getBoundingClientRect())]; if (!L.narrow) { const r = fin.getBoundingClientRect(); if (r.width) zab.push(rel(r)); }
    for (const [lat, lon] of D.ruza || []) {
      const p = proj(lat, lon), x = Math.round(ox + p[0] * k) - 6, y = Math.round(oy + p[1] * k) - 6;
      if (x < 2 || y < 2 || x + 15 > w || y + 15 > h) continue;
      let sea = true; for (let j = -2; j < 15 && sea; j++) for (let q = -2; q < 15; q++) if (isL(x + q, y + j)) { sea = false; break; }
      const r = [x * PX - 6, y * PX - 6, (x + 13) * PX + 6, (y + 13) * PX + 6];
      if (sea && !zab.some(o => hit(o, r, 0))) { put(out, w, h, RUZA, x, y, RUZAB); L.ruza = r; break; }
    }
  }

  /* natpisi: redom važnosti, svaki na prvo slobodno mjesto oko svoje točke; imena mora samo gdje ima mjesta */
  const rel = r => { const s = st.getBoundingClientRect(); return [r.left - s.left, r.top - s.top, r.right - s.left, r.bottom - s.top]; };
  const hit = (a, b, m) => a[0] < b[2] + m && b[0] < a[2] + m && a[1] < b[3] + m && b[1] < a[3] + m;
  function rectFor(d, x, y, w, h, gp) {
    let l, t;
    if (d === 'n') { l = x - w / 2; t = y - gp - h; } else if (d === 's') { l = x - w / 2; t = y + gp; } else if (d === 'e') { l = x + gp; t = y - h / 2; } else if (d === 'w') { l = x - gp - w; t = y - h / 2; }
    else { const e = d[1] === 'e', n = d[0] === 'n'; l = e ? x + gp * .7 : x - gp * .7 - w; t = n ? y - gp * .7 - h : y + gp * .7; }
    return [Math.round(l), Math.round(t), Math.round(l + w), Math.round(t + h)];
  }
  const scr = p => [(Math.round(p[0]) + .5) * L.PX, (Math.round(p[1]) + .5) * L.PX];
  function placeLabels() {
    if (!L) return;
    const { W, H, PX } = L, hard = [rel(hud.getBoundingClientRect())], obst = [], pos = G.map(c => scr(pts[c.idx].m));
    if (!L.narrow) { const r = fin.getBoundingClientRect(); if (r.width) hard.push(rel(r)); }
    if (L.ruza) obst.push(L.ruza);
    pos.forEach(([x, y], i) => { const r = (i === 0 || i === G.length - 1 ? 6 : 5) * PX; obst.push([x - r, y - r - (i === G.length - 1 ? 4 * PX : 0), x + r, y + r]); });
    const road = []; for (let i = 0; i < pts.length; i += 2) { const [x, y] = scr(pts[i].m); road.push([x - PX, y - PX, x + PX, y + PX]); }
    const now = stationAt(A.sada), must = i => i === 0 || i === G.length - 1 || G[i].stalno || i === now || i === now + 1;
    labs.forEach((b, i) => b.classList.toggle('mal', !must(i)));
    const order = G.map((c, i) => i).sort((a, b) => (must(b) - must(a)) || a - b);
    for (const i of order) {
      const b = labs[i], lw = b.offsetWidth, lh = b.offsetHeight, [x, y] = pos[i], gp = 5 * PX + 4, pref = G[i].o || 'e';
      let best = null;
      const dirs = [pref, 'e', 'w', 'n', 's', 'ne', 'nw', 'se', 'sw'], inb = r => r[0] >= 4 && r[1] >= 4 && r[2] <= W - 4 && r[3] <= H - 4;
      // 1. ne prekriva ništa, 2. smije preko puta, 3. važni smiju preko točaka, ali nikad preko drugog natpisa; 4. važni se uguraju u okvir
      for (const lvl of [0, 1, 2]) {
        if (lvl === 2 && !must(i)) break;
        for (const d of dirs) { const r = rectFor(d, x, y, lw, lh, gp); if (inb(r) && !hard.some(o => hit(o, r, 1)) && (lvl === 2 || !obst.some(o => hit(o, r, 1))) && !(lvl === 0 && road.some(o => hit(o, r, 0)))) { best = [d, r]; break; } }
        if (best) break;
      }
      if (!best && must(i)) { const r = rectFor(pref, x, y, lw, lh, gp), dx = Math.max(4 - r[0], 0) - Math.max(r[2] - (W - 4), 0), dy = Math.max(4 - r[1], 0) - Math.max(r[3] - (H - 4), 0); best = ['', [r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy]]; }
      b.dataset.ok = best ? '1' : '';
      if (!best) continue;
      b.dataset.d = best[0]; b.style.left = best[1][0] + 'px'; b.style.top = best[1][1] + 'px'; hard.push(best[1]);
    }
    // ime mora stoji samo na otvorenoj vodi, dalje od obale, malo pomaknuto ako treba
    const duboko = r => { for (let yy = r[1]; yy <= r[3]; yy += 4) for (let xx = r[0]; xx <= r[2]; xx += 4) { const lx = Math.floor(xx / PX), ly = Math.floor(yy / PX); if (lx < 0 || ly < 0 || lx >= L.w || ly >= L.h || L.dS[ly * L.w + lx] < 4) return false; } return true; };
    for (const m of mora) {
      const x0 = (L.ox + m.p[0] * L.k) * PX, y0 = (L.oy + m.p[1] * L.k) * PX, w = m.e.offsetWidth, h = m.e.offsetHeight; m.ok = false;
      for (const [dx, dy] of [[0, 0], [0, -14], [0, 14], [-26, 0], [26, 0], [-26, -14], [26, 14], [-26, 14], [26, -14]]) {
        const x = x0 + dx, y = y0 + dy, r = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
        if (inb0(r, W, H) && !hard.some(o => hit(o, r, 4)) && !obst.some(o => hit(o, r, 4)) && !road.some(o => hit(o, r, 2)) && duboko(r)) { m.ok = true; m.e.style.left = x + 'px'; m.e.style.top = y + 'px'; hard.push(r); break; }
      }
    }
  }
  const inb0 = (r, W, H) => r[0] >= 6 && r[1] >= 6 && r[2] <= W - 6 && r[3] <= H - 6;
  function pokazi(i, tocka) {
    const c = G[i], b = labs[i];
    bub.textContent = ''; bub.append(el('b', null, c.n), el('span', 'ref', `${fmt(c.km)} km${c.pod ? ' · ' + c.pod : ''}`), el('p', null, c.t || ''));
    if (c.sala) bub.append(el('p', 'kjoke', c.sala));
    bub.hidden = false;
    const r = tocka || !b.dataset.ok ? (([x, y]) => [x - 8, y - 8, x + 8, y + 8])(scr(pts[c.idx].m)) : rel(b.getBoundingClientRect()), bw = bub.offsetWidth, bh = bub.offsetHeight;
    const x = Math.min(Math.max(8, r[0]), L.W - bw - 8), y = r[3] + 8 + bh < L.H - 4 ? r[3] + 8 : Math.max(8, r[1] - 8 - bh);
    bub.style.left = x + 'px'; bub.style.top = y + 'px';
  }

  function upTo(P, km) {
    const o = [P[0]];
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].km <= km + 1e-6) { o.push(P[i]); continue; }
      const a = pts[i - 1], u = (km - a.km) / ((pts[i].km - a.km) || 1); o.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u]); break;
    }
    return o;
  }
  /* put: prijeđeno zlatnom prugom trake napretka, ostatak se iz trake raspada u isprekidanu stazu (more: bijela) */
  function drawRoute(P, cur, m) {
    const smp = []; let dist = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = P[i - 1], b = P[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / .5));
      for (let q = 0; q < n; q++) { const u = q / n; smp.push([Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * u), pts[i - 1].km + (pts[i].km - pts[i - 1].km) * u, pts[i].sea, dist + len * u]); }
      dist += len;
    }
    const th = m < .5 ? 3 : 2, hf = th === 3 ? 1 : 0, mt = m * 16;
    g.fillStyle = K.ink;
    for (const s of smp) if (s[2] <= cur || by(s[0], s[1]) >= mt) g.fillRect(s[0] - hf - 1, s[1] - hf - 1, th + 2, th + 2);
    for (const s of smp) {
      if (s[2] <= cur) { g.fillStyle = Math.floor(s[4] / 2) % 4 === 3 ? K.gold2 : K.gold; g.fillRect(s[0] - hf, s[1] - hf, th, th); }
      else if (by(s[0], s[1]) >= mt) { g.fillStyle = K.bar; g.fillRect(s[0] - hf, s[1] - hf, th, th); }
      else if (Math.floor(s[4] / 3) % 2 === 0) { g.fillStyle = s[3] ? K.foam : K.road; g.fillRect(s[0], s[1], 1, 1); }
    }
  }
  function marker(p, on, i) {
    const x = Math.round(p[0]), y = Math.round(p[1]), big = i === 0 || i === G.length - 1;
    if (big) { sprite(g, KUPOLA, x - 4, y - 5, { k: K.ink, x: on ? K.gold : K.dome, w: K.cream }); if (i === G.length - 1) { g.fillStyle = K.ink; g.fillRect(x - 1, y - 11, 3, 6); g.fillRect(x - 2, y - 10, 5, 3); g.fillStyle = K.gold; g.fillRect(x, y - 10, 1, 4); g.fillRect(x - 1, y - 9, 3, 1); } }
    else sprite(g, CRKVA, x - 3, y - 4, { k: K.ink, x: on ? K.gold : K.roof, w: K.cream });
  }
  /* vozilo iz igre (Scena.thumb, s hodočasnikom i Isusom za volanom) na karti; okrenuto prema smjeru vožnje */
  const VCACHE = {};
  function crtajVozilo(sx, sy, v, lijevo, poskok) {
    if (!(v in VCACHE)) { try { VCACHE[v] = cfg.vozilo ? cfg.vozilo(v) : null; } catch (e) { VCACHE[v] = null; } }
    const c = VCACHE[v]; if (!c || !c.width) return false;
    const dpr = window.devicePixelRatio || 1, s = Math.max(1, Math.round(dpr)), W = c.width, H = c.height;
    if (lk.width !== W * s || lk.height !== H * s) { lk.width = W * s; lk.height = H * s; lk.style.width = W * s / dpr + 'px'; lk.style.height = H * s / dpr + 'px'; }
    gl.imageSmoothingEnabled = false; gl.clearRect(0, 0, lk.width, lk.height); gl.save();
    if (lijevo) { gl.translate(lk.width, 0); gl.scale(-1, 1); }
    gl.drawImage(c, 0, 0, W, H, 0, 0, W * s, H * s); gl.restore();
    lk.style.visibility = 'visible';
    lk.style.transform = `translate(${Math.round(sx - W * s / dpr / 2)}px,${Math.round(sy - H * s / dpr - (poskok || 0))}px)`;
    return true;
  }
  /* igračev lik: hoda udesno ili ulijevo, a na kraju maše sprijeda; bez složenog lika crta se mali pikselni hodočasnik */
  function crtajLik(sx, sy, kadar, lijevo, PX) {
    const Lk = likIzvor();
    if (!Lk || !Lk.sh) { lk.style.visibility = 'hidden'; sprite(g, LIKR, Math.round(sx / PX) - 4, Math.round(sy / PX) - 11, LIKRB); return; }
    const dpr = window.devicePixelRatio || 1, s = Math.max(1, Math.round(dpr * (L.W >= 700 ? 1.25 : 1))), W = Lk.W, H = Lk.H;
    const [col, row, sid] = kadar === 'mah' ? [4 + mah, 0, Lk.sid.fu] : [kadar, lijevo ? 2 : 1, Lk.sid.hod];
    if (lk.width !== W * s || lk.height !== H * s) { lk.width = W * s; lk.height = H * s; lk.style.width = W * s / dpr + 'px'; lk.style.height = H * s / dpr + 'px'; }
    gl.imageSmoothingEnabled = false; gl.clearRect(0, 0, lk.width, lk.height);
    const ax = kadar !== 'mah' && lijevo ? W - 1 - sid[0] : sid[0];
    gl.drawImage(Lk.sh, col * W, row * H, W, H, 0, 0, W * s, H * s);
    lk.style.visibility = 'visible';
    lk.style.transform = `translate(${Math.round(sx - (ax + .5) * s / dpr)}px,${Math.round(sy - (sid[1] + 1) * s / dpr)}px)`;
  }

  function frame(t) {
    if (!L) return;
    const { w, h, PX } = L, m = io(cl((t - T.hold) / T.morph)), rv = cl((t - T.hold - 150) / (T.morph - 150)), fb = L.fb.data;
    if (rv <= 0) fb.set(L.bg); else if (rv >= 1) fb.set(L.map);
    else { const th = rv * 16; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, s = by(x, y) < th ? L.map : L.bg; fb[o] = s[o]; fb[o + 1] = s[o + 1]; fb[o + 2] = s[o + 2]; fb[o + 3] = 255; } }
    g.putImageData(L.fb, 0, 0);
    const P = pts.map(p => [p.s[0] + (p.m[0] - p.s[0]) * m, p.s[1] + (p.m[1] - p.s[1]) * m]);
    const TD = travelDur(), tau = t - trStart(), tr = cl(tau / TD), ST = stanje(tau), cur = ST.km, kraj = t >= trStart() + TD;
    drawRoute(P, cur, m);
    G.forEach((c, i) => marker(P[c.idx], c.km <= cur + 1e-6, i));
    // letovi: točkasti luk preko karte (završeni ostaju), vozilo u zraku i sjena na tlu
    const luk = L1 => { const A0 = upTo(P, L1.a).pop(), B0 = upTo(P, L1.b).pop(), d = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]); return { A0, B0, h: Math.min(30, 6 + d * .3) }; };
    const naLuku = (q, u) => { const k2 = sm(u); return [q.A0[0] + (q.B0[0] - q.A0[0]) * k2, q.A0[1] + (q.B0[1] - q.A0[1]) * k2, Math.sin(Math.PI * u) * q.h]; };
    let e, alt = 0, v = 'walk', lijevo = false, hodano = 0;
    for (const L1 of TEMPO ? TEMPO.legs : []) {
      if (!leti(L1.v) || L1.t0 > tau) continue;
      const q = luk(L1), do_ = Math.min(1, (tau - L1.t0) / (L1.d || 1));
      for (let u = 0, n = 0; u <= do_; u += .008, n++) { if (n % 4 > 1) continue; const [x, y, a] = naLuku(q, u), X = Math.round(x), Y = Math.round(y - a); g.fillStyle = K.ink; g.fillRect(X - 1, Y - 1, 3, 3); g.fillStyle = L1.t1 <= tau ? K.gold2 : K.gold; g.fillRect(X, Y, 1, 1); }
    }
    if (ST.leg && leti(ST.leg.v) && !ST.stoji) {
      const q = luk(ST.leg), [x, y, a] = naLuku(q, ST.u);
      e = [x, y]; alt = a; v = ST.leg.v; lijevo = q.B0[0] < q.A0[0];
    } else {
      const tp = upTo(P, cur), f = upTo(P, Math.min(GOAL, cur + 4)).pop(); e = tp[tp.length - 1]; lijevo = f[0] < e[0] - .2;
      if (ST.leg && !ST.stoji && !kraj) v = ST.leg.v;
      for (let i = 1; i < tp.length; i++) hodano += Math.hypot(tp[i][0] - tp[i - 1][0], tp[i][1] - tp[i - 1][1]);   // koraci prate prijeđeni put na karti
    }
    const ex = Math.round(e[0]), ey = Math.round(e[1]);
    g.fillStyle = 'rgba(31,23,36,.35)'; g.fillRect(ex - (alt ? 2 : 3), ey + 1, alt ? 5 : 7, 1);
    const vozi = !kraj && v !== 'walk' && crtajVozilo((ex + .5) * PX, (ey + 2) * PX - Math.round(alt * PX), v, lijevo, leti(v) ? 0 : Math.floor(t / 110) % 2);
    if (!vozi) crtajLik((ex + .5) * PX, (ey + 1) * PX, kraj ? 'mah' : ST.leg && !ST.stoji && v === 'walk' ? Math.floor(hodano / 2.2) % 8 : 0, lijevo, PX);
    const vo = hud.querySelector('.kvo'); vo.textContent = ST.leg && !kraj ? `${VOZ[ST.leg.v][0]} · +${fmt(ST.leg.b - ST.leg.a)} km` : ''; vo.hidden = !vo.textContent;
    labs.forEach((b, i) => b.classList.toggle('on', !!b.dataset.ok && t >= T.hold + T.morph + i * 55));
    mora.forEach((m2, i) => m2.e.classList.toggle('on', !!m2.ok && t >= T.hold + T.morph + 300 + i * 80));
    const now = stationAt(A.sada); labs.forEach((b, i) => b.classList.toggle('dan', i === now && tr >= 1));
    hud.querySelector('.kkm span').textContent = fmt(cur);
    const z = zona(cur); hud.querySelector('.kzn b').textContent = z ? z.n : ''; hud.querySelector('.kzn span').textContent = z ? z.d : '';
    fin.classList.toggle('on', t >= trStart() + TD + 250);
  }

  function setFin() {
    const i = stationAt(A.sada), c = G[i], nx = G[i + 1], d = A.sada - A.prije;
    hud.querySelector('small').textContent = `od ${fmt(GOAL)} km · ${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))} km danas`;
    fin.querySelector('h3').textContent = nx ? `Danas ste stigli do ${c.g || c.n}` : `Stigli ste u ${c.n}!`;
    fin.querySelector('.kop').textContent = c.t || '';
    const j = fin.querySelector('.kjoke'); j.textContent = c.sala || ''; j.hidden = !c.sala;
    fin.querySelector('.knx').textContent = nx ? `Sljedeća postaja: ${nx.n}, još ${fmt(nx.km - A.sada)} km` : 'Cilj je Jeruzalem. Krist je uskrsnuo!';
  }
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  let mahT = 0;
  const mahanje = on => { clearInterval(mahT); if (on && !(reduce && reduce.matches)) mahT = setInterval(() => { mah = 1 - mah; frame(last); }, 260); };
  function play(o) {
    if (o) A = { prije: Math.max(0, Math.min(GOAL, +o.prije || 0)), sada: Math.max(0, Math.min(GOAL, +o.sada || 0)),
      dionice: (o.dionice || []).filter(d => d && d.v && +d.km > 0).map(d => ({ v: String(d.v), km: +d.km })) };
    if (A.sada < A.prije) A.prije = A.sada;
    cancelAnimationFrame(raf); mahanje(false); mah = 0; bub.hidden = true; tempo(); setFin(); layout();
    if (reduce && reduce.matches) { skip(); return; }
    t0 = performance.now(); const end = endT();
    const step = now => { last = now - t0; frame(last); if (last < end) raf = requestAnimationFrame(step); else mahanje(true); };
    raf = requestAnimationFrame(step);
  }
  function skip() { cancelAnimationFrame(raf); last = endT(); frame(last); mahanje(true); }
  const ro = new ResizeObserver(() => { layout(); frame(last); }); ro.observe(st);
  return { play, skip, osvjezi() { frame(last); }, destroy() { cancelAnimationFrame(raf); mahanje(false); ro.disconnect(); root.textContent = ''; } };
}

/* U igri: modal s kartom današnjeg puta i igračevim likom iz ormara */
let PODACI = null, KTL = null;
const podaci = () => PODACI || (PODACI = window.KARTA_PODACI ? Promise.resolve(window.KARTA_PODACI) : fetch('data/karta.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { PODACI = null; throw e; }));
function zatvori() { const M = document.getElementById('karta'); if (KTL) { KTL.destroy(); KTL = null; } if (M) { M.hidden = true; M.textContent = ''; } }
async function otvori(o = {}) {
  const M = document.getElementById('karta'); if (!M || !window.Scena) return;
  M.innerHTML = `<div class="card kcard" role="dialog" aria-modal="true" aria-labelledby="kartaT"><div class="ktop"><h2 class="px" id="kartaT">Današnji put na karti</h2><button class="btn line mali" type="button" data-a="x">Zatvori</button></div>
    <div class="kmount"><p class="ref">Učitavam kartu…</p></div><div class="row kdno"><button class="btn gold mali" type="button" data-a="ponovi">Ponovi</button><button class="btn line mali" type="button" data-a="kraj">Preskoči na kraj</button></div></div>`;
  M.hidden = false;
  M.onclick = e => { const a = e.target.closest('[data-a]'); if (e.target === M || (a && a.dataset.a === 'x')) zatvori(); else if (a && KTL) a.dataset.a === 'ponovi' ? KTL.play() : KTL.skip(); };
  try {
    const D = await podaci(); if (M.hidden) return;
    KTL = mount(M.querySelector('.kmount'), { podaci: D, postaje: Scena.ST, cilj: Scena.GOAL, zona: km => Scena.zoneAt(km), lik: () => Scena.likKarta ? Scena.likKarta() : null, vozilo: v => Scena.thumb(v, true, 1) });
    KTL.play({ prije: o.prije || 0, sada: o.sada || 0, dionice: o.dionice || [] });
  } catch (e) { const k = M.querySelector('.kmount'); if (k) k.innerHTML = '<p class="ref">Karta se nije učitala. Pokušaj ponovno malo kasnije.</p>'; }
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const M = document.getElementById('karta'); if (M && !M.hidden) zatvori(); } });
window.Karta = { otvori, zatvori, mount, podaci };
}
