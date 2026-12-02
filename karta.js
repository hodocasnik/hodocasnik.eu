/* Hodočasnik: karta puta.
   Na kraju dana traka napretka savije se u pikselnu kartu Sredozemlja: postaje se pojave na svojim mjestima,
   hodočasnik prijeđe današnje kilometre, a uz postaju na kojoj je stao stoji njezina šala.
   Imena, padeži, kilometri i opisi postaja dolaze iz scena.js (Scena.ST). Koordinate, smjer natpisa, podnaslov
   i šala svake postaje su u data/karta.json, zajedno s obalama iz Natural Earth (javno dobro).
   Karta se crta u maloj razlučivosti i povećava bez zaglađivanja, a natpisi su pravi tekst, kao u sceni. */
{
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], by = (x, y) => BY[(y & 3) * 4 + (x & 3)];
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const K = { ink: '#1f1724', gold: '#f2b134', gold2: '#d99520', bar: '#21434f', cream: '#fff8e6', road: '#6b4a2a', foam: '#f4f6f8', mint: '#a8cbc6' };
const RGB = {};
for (const [k, v] of Object.entries({ deep: '#14323d', sea: '#4f9ccc', sea2: '#6db2dc', wave: '#a3d3ee', coast: '#7f7148', north: '#a9b27a', mid: '#cdbd86', south: '#ddc692', speck: '#b5a571', tree: '#5f8452', tree2: '#3f5f36', rock: '#8e9aa6', rock2: '#6f7b88', snow: '#f4f6fa', rockk: '#4a5560' })) RGB[k] = hx(v);
// hodočasnik (dvije sličice hoda), glava prijatelja, planina i stablo
const LIK = [
  ['...kkk...', '..khhhk..', '..khssk.k', '..khssk.w', '.kkrrrkkw', 'krrrgrrkw', 'krrrrrdkw', 'krrrrrdkw', '.krrrrdkw', '.kr..rk.w', '.kk..kk.w'],
  ['...kkk...', '..khhhk..', '..khssk.k', '..khssk.w', '.kkrrrkkw', 'krrrgrrkw', 'krrrrrdkw', 'krrrrrdkw', '.krrrrdkw', '..krrk..w', '..kkkk..w']];
const LIKB = { k: K.ink, h: '#8a5a32', s: '#f1c9a0', r: '#a8702e', d: '#8a5a26', w: '#6b4a2a', g: K.gold };
const GLAVA = ['.kkk.', 'kmmmk', 'kmmmk', 'kmmmk', '.kkk.'], GLAVAB = { k: K.ink, m: K.mint };
const PLAN = ['...k...', '..kwk..', '.kgwgk.', 'kgggddk'], PLANB = { k: RGB.rockk, w: RGB.snow, g: RGB.rock, d: RGB.rock2 };
const DRVO = ['.tt.', 'tttt', '.uu.'], DRVOB = { t: RGB.tree, u: RGB.tree2 };
const rad = d => d * Math.PI / 180, merc = p => Math.log(Math.tan(Math.PI / 4 + rad(p) / 2));
const hav = (a, b) => { const dA = rad(b.lat - a.lat), dO = rad(b.lon - a.lon), h = Math.sin(dA / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dO / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); };
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, io = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const fmt = n => Math.round(n).toLocaleString('hr-HR');
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
function sprite(g, rows, x, y, pal) { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = rows[j][i]; if (c !== '.') { g.fillStyle = pal[c]; g.fillRect(x + i, y + j, 1, 1); } } }
function put(d, w, h, rows, x, y, pal) { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = rows[j][i], X = x + i, Y = y + j; if (c === '.' || X < 0 || Y < 0 || X >= w || Y >= h) continue; const o = (Y * w + X) * 4, v = pal[c]; d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; } }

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
@keyframes kpop{from{transform:scale(.5)}to{transform:none}}
.kt{position:absolute;left:0;top:0;transform:translate(-50%,-100%);background:#fff8e6;color:#1f1724;border:2px solid #1f1724;font:800 10px/1 Nunito,system-ui,sans-serif;padding:2px 4px;pointer-events:none;white-space:nowrap}
.kt.ja{background:#f2b134}
.khud{position:absolute;right:8px;top:8px;background:#1f1724;color:#ffe9b0;padding:6px 12px 8px;box-shadow:4px 4px 0 rgba(0,0,0,.35);pointer-events:none;min-width:190px}
.khud .kkm{font:800 30px/1 'Baloo 2',Nunito,system-ui,sans-serif;color:#f2b134;font-variant-numeric:tabular-nums;white-space:nowrap}
.khud .kkm i{font:800 15px Nunito,system-ui,sans-serif;font-style:normal;margin-left:3px}
.khud small{display:block;font:700 13px/1.3 Nunito,system-ui,sans-serif;color:#bfe0da;white-space:nowrap}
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
.kfin{position:static;max-width:none;margin-top:14px;box-shadow:4px 4px 0 #0a1a20}.kl{font-size:12px;padding:1px 5px 2px}}
@media(prefers-reduced-motion:reduce){.kl.on{animation:none}.kfin.on{transition:none}}`;
function css() { if (document.getElementById('karta-css')) return; const s = el('style'); s.id = 'karta-css'; s.textContent = CSS; document.head.appendChild(s); }

/* Karta u zadanom elementu. cfg: { podaci, postaje: [{n, g, km, t}], cilj, zona: km => { n, d } } */
function mount(root, cfg) {
  css();
  const D = cfg.podaci, GOAL = cfg.cilj || 1200, zona = cfg.zona || (() => null);
  const G = cfg.postaje.map(s => Object.assign({}, s, D.postaje[s.n] || {})).filter(s => s.lat != null);
  root.classList.add('kar'); root.textContent = '';
  const st = el('div', 'kst'), cv = el('canvas'), lab = el('div', 'klab'), hud = el('div', 'khud'), bub = el('div', 'kbub'), fin = el('div', 'kfin');
  cv.setAttribute('aria-hidden', 'true'); bub.hidden = true; fin.setAttribute('aria-live', 'polite');
  hud.innerHTML = '<div class="kkm"><span></span><i>km</i></div><small></small><div class="kzn"><b></b><span></span></div>';
  fin.innerHTML = '<h3></h3><p class="kop"></p><p class="kjoke"></p><p class="knx"></p>';
  st.append(cv, lab, hud, bub); root.append(st, fin);
  const g = cv.getContext('2d'), LANDP = new Path2D(D.kopno);
  const proj = (lat, lon) => [D.S * rad(lon) + D.TX, -D.S * merc(lat) + D.TY];

  /* put: točke po zemljopisu (s usputnim mjestima iz podataka), kilometri iz igre */
  const pts = [{ b: proj(G[0].lat, G[0].lon), km: G[0].km, sea: 0 }]; G[0].idx = 0;
  for (let i = 1; i < G.length; i++) {
    const a = G[i - 1], c = G[i], via = ((D.putevi || {})[a.n + '>' + c.n] || []).map(([lat, lon]) => ({ lat, lon })), ch = [a, ...via, c];
    const seg = []; let tot = 0; for (let j = 1; j < ch.length; j++) { const d = hav(ch[j - 1], ch[j]); seg.push(d); tot += d; }
    const sea = (D.more || []).includes(c.n) ? 1 : 0; let acc = 0;
    for (let j = 1; j < ch.length; j++) {
      const p0 = proj(ch[j - 1].lat, ch[j - 1].lon), p1 = proj(ch[j].lat, ch[j].lon), n = Math.max(4, Math.round(seg[j - 1] / 10));
      for (let q = 1; q <= n; q++) { const u = q / n; pts.push({ b: [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u], km: a.km + (c.km - a.km) * (acc + seg[j - 1] * u) / (tot || 1), sea }); }
      acc += seg[j - 1];
    }
    c.idx = pts.length - 1;
  }

  /* natpisi postaja: pravi tekst, kao natpisi ispod građevina u sceni */
  const labs = G.map((c, i) => {
    const b = el('button', 'kl' + (i === G.length - 1 ? ' cilj' : '')); b.type = 'button'; b.textContent = c.n;
    if (c.pod) b.append(el('small', null, c.pod));
    b.onclick = e => { e.stopPropagation(); pokazi(i); }; lab.append(b); return b;
  });
  st.addEventListener('click', e => {
    bub.hidden = true; if (!L || e.target !== cv) return;
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / L.PX, y = (e.clientY - r.top) / L.PX;
    let best = -1, bd = 7; G.forEach((c, i) => { const p = pts[c.idx].m, d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { e.stopPropagation(); pokazi(best, pts[G[best].idx].m); }
  });

  let L = null, A = { prije: 0, sada: 0, ekipa: [] }, raf = 0, t0 = 0, last = 0, chips = [], ja = null;
  const T = { hold: 600, morph: 1800, lab: 1200, team: 700 };
  const travelDur = () => Math.max(1400, Math.min(5200, 1200 + Math.abs(A.sada - A.prije) * 3.2));
  const trStart = () => T.hold + T.morph + T.lab * .6, endT = () => trStart() + travelDur() + T.team + 300;
  const stationAt = km => { let s = 0; G.forEach((c, i) => { if (c.km <= km + 1e-6) s = i; }); return s; };

  function layout() {
    const W = st.clientWidth, H = st.clientHeight; if (!W || !H) return;
    const PX = W < 560 ? 2 : 3, w = Math.ceil(W / PX), h = Math.ceil(H / PX), narrow = W < 640;
    cv.width = w; cv.height = h; cv.style.width = w * PX + 'px'; cv.style.height = h * PX + 'px';
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p.b[0]); x1 = Math.max(x1, p.b[0]); y0 = Math.min(y0, p.b[1]); y1 = Math.max(y1, p.b[1]); }
    const pl = narrow ? 10 : 22, pr = narrow ? 12 : 26, pt = narrow ? Math.ceil(hud.offsetHeight / PX) + 14 : 12, pb = narrow ? 10 : 12;
    const k = Math.min((w - pl - pr) / (x1 - x0), (h - pt - pb) / (y1 - y0));
    const ox = pl + ((w - pl - pr) - (x1 - x0) * k) / 2 - x0 * k, oy = pt + ((h - pt - pb) - (y1 - y0) * k) / 2 - y0 * k;
    const sx0 = 8, sx1 = w - 9, sy = Math.round(narrow ? pt + (h - pt) * .45 : h * .56);
    for (const p of pts) { p.m = [ox + p.b[0] * k, oy + p.b[1] * k]; p.s = [sx0 + p.km / GOAL * (sx1 - sx0), sy]; }
    L = { W, H, PX, w, h, k, ox, oy, narrow };
    buildMap(); placeTeam(); placeLabels();
  }

  /* podloga: kopno s obalom, plićak, valovi, planine i stabla; tamna podloga trake za prijelaz */
  function buildMap() {
    const { w, h, k, ox, oy } = L, mc = document.createElement('canvas'); mc.width = w; mc.height = h;
    const mg = mc.getContext('2d'); mg.setTransform(k, 0, 0, k, ox, oy); mg.fill(LANDP);
    const a = mg.getImageData(0, 0, w, h).data, land = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) land[i] = a[i * 4 + 3] > 127 ? 1 : 0;
    const isL = (x, y) => x >= 0 && y >= 0 && x < w && y < h ? land[y * w + x] : 0;
    const near = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (isL(x + dx, y + dy) !== isL(x, y)) return true; return false; };
    const out = new Uint8ClampedArray(w * h * 4), bg = new Uint8ClampedArray(w * h * 4), trees = [];
    for (let y = 0; y < h; y++) {
      const lat = Math.atan(Math.sinh((D.TY - (y + .5 - oy) / k) / D.S)) * 180 / Math.PI, t1 = cl((44 - lat) / 6) * 16, t2 = cl((38 - lat) / 5) * 16;
      for (let x = 0; x < w; x++) {
        const i = y * w + x, o = i * 4, b = by(x, y); let c;
        if (land[i]) {
          if (!isL(x + 1, y) || !isL(x - 1, y) || !isL(x, y + 1) || !isL(x, y - 1)) c = RGB.coast;
          else { c = t2 > b ? RGB.south : t1 > b ? RGB.mid : RGB.north; if (hash(x, y) < .035) c = RGB.speck; else if (lat > 40 && hash(x * 7 + 3, y * 13 + 1) < .005 && !near(x, y, 3)) trees.push([x - 1, y - 1]); }
        } else c = near(x, y, 2) ? RGB.sea2 : (y % 6 === 0 && (x + (y / 6 | 0) * 7) % 13 < 3) ? RGB.wave : RGB.sea;
        out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255;
        bg[o] = RGB.deep[0]; bg[o + 1] = RGB.deep[1]; bg[o + 2] = RGB.deep[2]; bg[o + 3] = 255;
      }
    }
    for (const [x, y] of trees) put(out, w, h, DRVO, x, y, DRVOB);
    for (const [lat, lon] of D.planine || []) { const p = proj(lat, lon), x = Math.round(ox + p[0] * k), y = Math.round(oy + p[1] * k); if (isL(x, y) && isL(x - 3, y + 1) && isL(x + 3, y + 1)) put(out, w, h, PLAN, x - 3, y - 2, PLANB); }
    L.map = out; L.bg = bg; L.fb = new ImageData(w, h);
  }

  /* natpisi: redom važnosti, svaki na prvo slobodno mjesto oko svoje točke */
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
    pos.forEach(([x, y]) => obst.push([x - 3 * PX, y - 3 * PX, x + 3 * PX, y + 3 * PX]));
    chips.forEach(c => { const x = (c.at[0] + .5) * PX, y = (c.at[1] - 3) * PX; obst.push([x - 16, y - 20, x + 16, c.at[1] * PX + 3 * PX]); });
    if (chips.length) { const e = upTo(pts.map(p => p.m), A.sada).pop(), x = (Math.round(e[0]) + .5) * PX, y = (Math.round(e[1]) - 13) * PX; obst.push([x - 14, y - 20, x + 14, y + 14 * PX]); }
    const road = []; for (let i = 0; i < pts.length; i += 2) { const [x, y] = scr(pts[i].m); road.push([x - PX, y - PX, x + PX, y + PX]); }
    const now = stationAt(A.sada), must = i => i === 0 || i === G.length - 1 || G[i].stalno || i === now || i === now + 1;
    labs.forEach((b, i) => b.classList.toggle('mal', !must(i)));
    const order = G.map((c, i) => i).sort((a, b) => (must(b) - must(a)) || a - b);
    for (const i of order) {
      const b = labs[i], lw = b.offsetWidth, lh = b.offsetHeight, [x, y] = pos[i], gp = 3 * PX + 4, pref = G[i].o || 'e';
      let best = null;
      const dirs = [pref, 'e', 'w', 'n', 's', 'ne', 'nw', 'se', 'sw'], inb = r => r[0] >= 4 && r[1] >= 4 && r[2] <= W - 4 && r[3] <= H - 4;
      // 1. ne prekriva ništa, 2. smije preko puta, 3. važni smiju preko točaka i ekipe, ali nikad preko drugog natpisa; 4. važni se uguraju u okvir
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
  }
  function pokazi(i, tocka) {
    const c = G[i], b = labs[i];
    bub.textContent = ''; bub.append(el('b', null, c.n), el('span', 'ref', `${fmt(c.km)} km${c.pod ? ' · ' + c.pod : ''}`), el('p', null, c.t || ''));
    if (c.sala) bub.append(el('p', 'kjoke', c.sala));
    bub.hidden = false;
    const r = tocka || !b.dataset.ok ? (([x, y]) => [x - 6, y - 6, x + 6, y + 6])(scr(pts[c.idx].m)) : rel(b.getBoundingClientRect()), bw = bub.offsetWidth, bh = bub.offsetHeight;
    const x = Math.min(Math.max(8, r[0]), L.W - bw - 8), y = r[3] + 8 + bh < L.H - 4 ? r[3] + 8 : Math.max(8, r[1] - 8 - bh);
    bub.style.left = x + 'px'; bub.style.top = y + 'px';
  }

  /* ekipa: glave prijatelja uz put i pločice s inicijalima */
  function placeTeam() {
    chips.forEach(c => c.e.remove()); chips = [];
    if (!L) return;
    const M = pts.map(p => p.m);
    A.ekipa.forEach((f, i) => {
      const P = upTo(M, f.km), p = P[P.length - 1], q = P[Math.max(0, P.length - 4)] || p;
      let nx = -(p[1] - q[1]), ny = p[0] - q[0]; const l = Math.hypot(nx, ny) || 1, s = i % 2 ? 6 : -6;
      const at = [Math.round(p[0] + nx / l * s), Math.round(p[1] + ny / l * s)], e = el('span', 'kt', String(f.ime || '?').slice(0, 2));
      e.title = `${f.ime}: ${fmt(f.km)} km`; e.style.visibility = 'hidden'; lab.append(e); chips.push({ at, e });
    });
    ja = el('span', 'kt ja', 'Ti'); ja.style.visibility = 'hidden'; lab.append(ja);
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
    const th = m < .5 ? 3 : 1, hf = th === 3 ? 1 : 0, mt = m * 16;
    g.fillStyle = K.ink;
    for (const s of smp) if (s[2] <= cur || by(s[0], s[1]) >= mt) g.fillRect(s[0] - hf - 1, s[1] - hf - 1, th + 2, th + 2);
    for (const s of smp) {
      if (s[2] <= cur) { g.fillStyle = Math.floor(s[4] / 2) % 4 === 3 ? K.gold2 : K.gold; g.fillRect(s[0] - hf, s[1] - hf, th, th); }
      else if (by(s[0], s[1]) >= mt) { g.fillStyle = K.bar; g.fillRect(s[0] - hf, s[1] - hf, th, th); }
      else if (Math.floor(s[4] / 2.5) % 2 === 0) { g.fillStyle = s[3] ? K.foam : K.road; g.fillRect(s[0], s[1], 1, 1); }
    }
  }
  function marker(p, on, big, end) {
    const x = Math.round(p[0]), y = Math.round(p[1]), r = big ? 3 : 2;
    g.fillStyle = K.ink; g.fillRect(x - r, y - r, 2 * r + 1, 2 * r + 1);
    g.fillStyle = on ? K.gold : K.cream; g.fillRect(x - r + 1, y - r + 1, 2 * r - 1, 2 * r - 1);
    if (on) { g.fillStyle = K.gold2; g.fillRect(x - r + 1, y + r - 1, 2 * r - 1, 1); g.fillRect(x + r - 1, y - r + 1, 1, 2 * r - 1); }
    if (end) { g.fillStyle = K.ink; g.fillRect(x - 1, y - r - 6, 3, 6); g.fillRect(x - 2, y - r - 5, 5, 3); g.fillStyle = K.gold; g.fillRect(x, y - r - 5, 1, 4); g.fillRect(x - 1, y - r - 4, 3, 1); }
  }

  function frame(t) {
    if (!L) return;
    const { w, h, PX } = L, m = io(cl((t - T.hold) / T.morph)), rv = cl((t - T.hold - 150) / (T.morph - 150)), fb = L.fb.data;
    if (rv <= 0) fb.set(L.bg); else if (rv >= 1) fb.set(L.map);
    else { const th = rv * 16; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, s = by(x, y) < th ? L.map : L.bg; fb[o] = s[o]; fb[o + 1] = s[o + 1]; fb[o + 2] = s[o + 2]; fb[o + 3] = 255; } }
    g.putImageData(L.fb, 0, 0);
    const P = pts.map(p => [p.s[0] + (p.m[0] - p.s[0]) * m, p.s[1] + (p.m[1] - p.s[1]) * m]);
    const TD = travelDur(), tr = io(cl((t - trStart()) / TD)), cur = A.prije + (A.sada - A.prije) * tr;
    drawRoute(P, cur, m);
    G.forEach((c, i) => marker(P[c.idx], c.km <= cur + 1e-6, i === 0 || i === G.length - 1, i === G.length - 1));
    const tm = cl((t - (trStart() + TD)) / T.team);
    chips.forEach((c, i) => { const v = tm * 1.6 - i * .25 > 0; if (v) sprite(g, GLAVA, c.at[0] - 2, c.at[1] - 2, GLAVAB); c.e.style.visibility = v ? 'visible' : 'hidden'; c.e.style.left = (c.at[0] + .5) * PX + 'px'; c.e.style.top = (c.at[1] - 3) * PX + 'px'; });
    const e = upTo(P, cur).pop(), walk = tr > 0 && tr < 1 ? Math.floor(t / 140) % 2 : 0, ex = Math.round(e[0]), ey = Math.round(e[1]);
    sprite(g, LIK[walk], ex - 4, ey - 12, LIKB);
    if (ja) { const v = chips.length && tm > 0; ja.style.visibility = v ? 'visible' : 'hidden'; ja.style.left = (ex + .5) * PX + 'px'; ja.style.top = (ey - 13) * PX + 'px'; }
    labs.forEach((b, i) => b.classList.toggle('on', !!b.dataset.ok && t >= T.hold + T.morph + i * 55));
    const now = stationAt(A.sada); labs.forEach((b, i) => b.classList.toggle('dan', i === now && tr >= 1));
    hud.querySelector('.kkm span').textContent = fmt(cur);
    const z = zona(cur); hud.querySelector('.kzn b').textContent = z ? z.n : ''; hud.querySelector('.kzn span').textContent = z ? z.d : '';
    fin.classList.toggle('on', t >= trStart() + TD + T.team * .5);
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
  function play(o) {
    if (o) A = { prije: Math.max(0, Math.min(GOAL, +o.prije || 0)), sada: Math.max(0, Math.min(GOAL, +o.sada || 0)), ekipa: (o.ekipa || A.ekipa || []).map(f => ({ ime: f.ime, km: Math.max(0, Math.min(GOAL, +f.km || 0)) })) };
    if (A.sada < A.prije) A.prije = A.sada;
    cancelAnimationFrame(raf); bub.hidden = true; setFin(); layout();
    if (reduce && reduce.matches) { skip(); return; }
    t0 = performance.now(); const end = endT();
    const step = now => { last = now - t0; frame(last); if (last < end) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  function skip() { cancelAnimationFrame(raf); last = endT(); frame(last); }
  const ro = new ResizeObserver(() => { layout(); frame(last); }); ro.observe(st);
  return {
    play, skip,
    ekipa(list) { A.ekipa = (list || []).map(f => ({ ime: f.ime, km: Math.max(0, Math.min(GOAL, +f.km || 0)) })); placeTeam(); placeLabels(); frame(last); },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); root.textContent = ''; }
  };
}

/* U igri: modal s kartom današnjeg puta */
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
    KTL = mount(M.querySelector('.kmount'), { podaci: D, postaje: Scena.ST, cilj: Scena.GOAL, zona: km => Scena.zoneAt(km) });
    KTL.play({ prije: o.prije || 0, sada: o.sada || 0, ekipa: o.ekipa || [] });
    if (!o.ekipa && window.Profil && Profil.prijateljiDanas) Profil.prijateljiDanas().then(e => { if (KTL && e && e.length) KTL.ekipa(e); }).catch(() => { });
  } catch (e) { const k = M.querySelector('.kmount'); if (k) k.innerHTML = '<p class="ref">Karta se nije učitala. Pokušaj ponovno malo kasnije.</p>'; }
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const M = document.getElementById('karta'); if (M && !M.hidden) zatvori(); } });
window.Karta = { otvori, zatvori, mount, podaci };
}
