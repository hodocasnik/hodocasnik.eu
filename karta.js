/* Hodočasnik: karta puta.
   Na kraju dana traka napretka savije se u pikselnu kartu Sredozemlja: postaje se pojave na svojim mjestima,
   igračev lik (onaj koji je složio u ormaru) hoda današnje kilometre, a uz postaju na kojoj je stao stoji njezina šala.
   Imena, padeži, kilometri i opisi postaja dolaze iz scena.js (Scena.ST). Koordinate, smjer natpisa, podnaslov
   i šala svake postaje su u data/karta.json, zajedno s obalama i granicama iz Natural Earth (javno dobro).
   Hibridna pikselna karta: podloga se slaže u finim pikselima (na cijeloj karti jedan fini piksel je jedan CSS piksel):
   reljef sa sjenama (svjetlo gore desno, kao u sceni), raslinje, dubine mora, rijeke, jezera, šume, planine, polja,
   gradići, svjetionici i vjetrenjače. Podaci o visini, raslinju i dubini su u data/reljef.png (alati/karta_podloga.py).
   Kamera je povećava bez zaglađivanja, a preko piksela idu meka svjetla (noću prozori, svjetionici, vatre, zvijezda).
   Karta živi: pjena uz obalu, odsjaji, brodovi, oblaci sa sjenama, ptice, dupini, kit kod Jafe, dim Etne i Vezuva.
   Dan i noć: po satu (sunce nad Hrvatskom), a gumb sunce/mjesec prebacuje ih pikselnim pretapanjem.
   Natpisi su pravi tekst, kao u sceni.
   Novi stil iz PixelLaba (karta.json: podloga, zeton, dodatni_zetoni, sprajtovi): podloga iz koda prenaslikana je u PixelLabu
   u dvostrukoj razlučivosti, posebno za dan i za noć (karta/podloga.webp, karta/podloga_noc.webp, alati/spoji_ploce_karte.py)
   i crta se ravno na zaslon, oštro; gradovi su žetoni po slikama gradova iz igre (karta/zetoni/), a morem plove
   brodovi i kod dolaska uzlijeću golubice (listovi sličica u karta/). ?stara-karta pokaže kartu bez njih, za usporedbu. */
{
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], by = (x, y) => BY[(y & 3) * 4 + (x & 3)];
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const K = { ink: '#1f1724', gold: '#f2b134', gold2: '#d99520', bar: '#21434f', cream: '#fff8e6', road: '#7a5634', foam: '#f4f6f8', roof: '#c0392f', dome: '#a9bccb', deep: '#14323d' };
const rad = d => d * Math.PI / 180, merc = p => Math.log(Math.tan(Math.PI / 4 + rad(p) / 2));
const hav = (a, b) => { const dA = rad(b.lat - a.lat), dO = rad(b.lon - a.lon), h = Math.sin(dA / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dO / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); };
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, io = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const fmt = n => Math.round(n).toLocaleString('hr-HR');
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
const noise = (x, y, s) => { const X = Math.floor(x / s), Y = Math.floor(y / s), fx = sm(x / s - X), fy = sm(y / s - Y), a = hash(X, Y), b = hash(X + 1, Y), c = hash(X, Y + 1), d = hash(X + 1, Y + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
/* isti šum kao noise(x + dx, y + dy, s), ali čvorovi se izračunaju jednom (za petlje preko cijele karte) */
function mreza(W, H, s, dx = 0, dy = 0) {
  const X0 = Math.floor(dx / s), Y0 = Math.floor(dy / s), nx = Math.floor((W - 1 + dx) / s) - X0 + 2, ny = Math.floor((H - 1 + dy) / s) - Y0 + 2, t = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) t[j * nx + i] = hash(X0 + i, Y0 + j);
  const ci = new Int32Array(W), cx = new Float32Array(W), ri = new Int32Array(H), ry = new Float32Array(H);
  for (let x = 0; x < W; x++) { const f = (x + dx) / s, X = Math.floor(f); ci[x] = X - X0; cx[x] = sm(f - X); }
  for (let y = 0; y < H; y++) { const f = (y + dy) / s, Y = Math.floor(f); ri[y] = (Y - Y0) * nx; ry[y] = sm(f - Y); }
  return (x, y) => { const o = ri[y] + ci[x], a = t[o], b = t[o + 1], c = t[o + nx], e = t[o + nx + 1], fx = cx[x], fy = ry[y]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy; };
}
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const platno = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
/* udaljenost do najbližeg piksela druge vrste (8 susjeda), u dva prolaza */
function udaljenost(src, want, w, h, max) {
  const d = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = src[i] === want ? 0 : max;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - w] + 1); if (x) v = Math.min(v, d[i - w - 1] + 1); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 1); } d[i] = v; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x < w - 1) v = Math.min(v, d[i + 1] + 1); if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 1); if (x) v = Math.min(v, d[i + w - 1] + 1); } d[i] = v; }
  return d;
}

/* ===== boje: dan, a noć se iz dana izračuna (nocC). Svjetla (prozori, staklo svjetionika, fenjeri, vatra, lava)
   noću se upale, a zlato puta i postaja ostaje zlato. ===== */
const mixC = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
const pk = c => (c[0] << 16) | (c[1] << 8) | c[2];
const SVJ = new Map(Object.entries({ '#46506e': '#ffd66b', '#3b4562': '#f2b84e', '#f3e3a0': '#fff7cf', '#e9873a': '#ffb24a', '#f7d25a': '#ffe58c', '#8a3b2a': '#ff6a3a',
  '#5c4834': '#ffcf5a', '#f2b134': '#f2b134', '#d99520': '#d99520', '#ffd36a': '#ffd36a', '#1f1724': '#1f1724', '#fff8e6': '#c9cce6' }).map(([a, b]) => [pk(hx(a)), hx(b)]));
const NOCK = new Map();
function nocC(c) {
  const k = pk(c); let r = NOCK.get(k); if (r) return r;
  r = SVJ.get(k);
  if (!r) {   // mjesečina: tamno plavo, a svijetle stvari (snijeg, pijesak, zidovi) ostaju blijedo sivoplave
    const L = .3 * c[0] + .59 * c[1] + .11 * c[2], hi = cl((L - 160) / 90) * .78, b0 = [.18 * c[0] + .1 * L + 8, .22 * c[1] + .12 * L + 14, .34 * c[2] + .2 * L + 40];
    r = [b0[0] + (L * .7 - b0[0]) * hi, b0[1] + (L * .74 - b0[1]) * hi, b0[2] + (L * .86 - b0[2]) * hi].map(v => Math.min(255, Math.round(v)));
  }
  NOCK.set(k, r); return r;
}
const paleta = o => { const r = {}; for (const k in o) r[k] = hx(o[k]); return r; };
const C = paleta({
  deep: '#14323d', m0: '#c6edf3', m1: '#a1dcec', m2: '#7ec8e6', m3: '#62b1dc', m4: '#4f9bd0', m5: '#4286c2', m6: '#3874b2',
  mSj: '#4a8fc0', vodL: '#2f6690', val: '#c2ebf7', jez: '#86cde9', jezR: '#b4e3f3', sol: '#ece6df', solR: '#dccdc8', mrt: '#86d5cd', rij: '#5aaade',
  pij: '#eedba2', pijL: '#f8ebc4', lit0: '#d6ab76', lit1: '#b3865c', lit2: '#8e6545', litK: '#5d4231'
});
/* raslinje: [obris, duboka sjena, sjena, osnova, svjetlo, mrlja] po vrsti tla */
const BIOM = [
  ['#9b7c4e', '#c9a66e', '#dcbd84', '#ecd39b', '#f7e4b6', '#e4c78c'],   // 0 pustinja
  ['#8a7546', '#b39a5c', '#c8b06c', '#dac283', '#e9d498', '#cfb676'],   // 1 stepa
  ['#646a3c', '#8f9455', '#a5a862', '#bbbb73', '#cfcd88', '#adb069'],   // 2 suho, makija
  ['#4a6838', '#6f8f4a', '#84a555', '#99b964', '#b0cd77', '#8eb15c'],   // 3 sredozemno zelenilo
  ['#355f31', '#4f8540', '#619a4a', '#74ae55', '#8cc365', '#68a44f'],   // 4 zeleno
  ['#2c5430', '#3f7638', '#4d8841', '#5e9a4a', '#73b057', '#538f40'],   // 5 šuma
  ['#5e574f', '#857b6f', '#9a9184', '#b0a797', '#c9c1b0', '#a59c8d'],   // 6 kamen
  ['#8fa3bd', '#b9c8da', '#d0dcea', '#e7eff7', '#ffffff', '#dce6f0']    // 7 snijeg
].map(r => r.map(hx));
const OBRIS = hx('#3a4632');
const OBR = BIOM.map(r => mixC(r[0], OBRIS, .45)), GRAN = BIOM.map(r => r.map(c => mixC(c, [52, 38, 46], .26)));   // obala i granice po vrsti tla
/* sličice u finim pikselima; svjetlo gore desno, obris samo dolje lijevo (u sjeni) */
const SP = {
  hrast: ['.bbl.', 'bbbll', 'dbbbl', 'odbbb', '.odd.', '..t..'],
  hrastV: ['..bbl..', '.bbbll.', 'bbbbbll', 'dbbbbbl', 'ddbbbbb', 'oddbbb.', '.oddd..', '...t...'],
  bor: ['..l..', '..bl.', '.dbl.', '.dbll', 'ddbbl', 'odbbb', '.odd.', '..t..'],
  maslina: ['.bl.', 'dbbl', 'odb.', '.t..'],
  cempres: ['.l.', '.bl', 'dbl', 'dbl', 'dbb', 'odb', '.o.', '.t.'],
  palma: ['.b...l.', 'b.bbl.l', '..dtl..', '.b.t..l', '...t...', '...t...', '..t....'],
  kucaC: ['..R..', '.rRR.', 'rrRRR', 'owwnW', 'owdwW'],
  kucaC2: ['..rRR..', '.rrRRR.', 'rrrRRRR', 'owwwnwW', 'ownwdwW'],
  kucaR: ['pppPP', 'owwwW', 'ownwW', 'owdwW'],
  kucaB: ['.bBB.', 'owwwW', 'ownwW', 'owdwW'],
  toranj: ['.k.', '.R.', 'rRR', 'owW', 'onW', 'owW', 'owW', 'owW'],
  minaret: ['.g.', '.w.', '.w.', 'wwW', '.w.', '.w.', '.w.', '.w.', 'owW'],
  kupola: ['..bBB..', '.bbbBB.', 'bbbbBBB', 'owwwwwW', 'ownwnwW', 'owwdwwW'],
  svjetionik: ['..o..', '.ooo.', '.oyo.', 'ooooo', '.wwW.', '.rrR.', '.wwW.', '.rrR.', '.wwW.', 'owwwW'],
  mlin: ['.ttT.', 'ttttT', 'owwwW', 'ownwW', 'owwwW', 'owdwW'],
  brod: ['......f......', '......m......', '....sSmS.....', '...ssSmSS....', '..sssSmSSS...', '...ssSmSS....', '.....lm......', 'hhhhhhhhhhhH.', '.hphphphphH..', '..ooooooooo..'],
  camac: ['..m..', '..sm.', 'hhhhH', '.ooo.'],
  rep: ['k.....k', 'kk...kk', '.kkkkk.', '...k...'],
  dupin: [['....kk', '..kkk.', 'kkk...'], ['.kkkk.', 'kk..kk', '......'], ['kk....', '.kkk..', '...kkk']],
  ptica: [['k...k', '.k.k.'], ['.....', 'kk.kk']],
  deva: [['.....hh', '....hh.', '.hh.h..', 'hhhhh..', 'h.h.h..', 'h.h.h..'], ['.....hh', '....hh.', '.hh.h..', 'hhhhh..', '.h.h...', 'h...h..']],
  ovca: ['www.', 'wwwk', '.w.w'],
  pastir: ['.h.', 'hsh', '.c.', 'ccc', '.c.', 'c.c'],
  vatra: [['.f.', 'fFf', 'kkk'], ['f..', '.Ff', 'kkk'], ['..f', 'fF.', 'kkk']],
  zvijezda: [['...w...', '...w...', '..wyw..', 'wwyYyww', '..wyw..', '...w...', '...w...'], ['.......', '...w...', '..wyw..', '.wyYyw.', '..wyw..', '...w...', '.......']],
  crkva: ['......c......', '.....ccc.....', '......c......', '.....kxk.....', '....kxXXk....', '....kwnWk....', '...kkxXXkk...', '..kxxxxXXXk..', '.kxxxxxXXXXk.', 'kxxxxxxXXXXXk', '.kwwwwwwWWWk.', '.kwnwwdwWnWk.', '.kwnwwdwWnWk.', '.kkkkkkkkkkk.'],
  bazilika: ['........c........', '.......ccc.......', '........c........', '.......kxk.......', '......kxXXk......', '....kkxxXXXkk....', '...kxxxxXXXXXk...', '..kxxxxxXXXXXXk..', '..kkkkkkkkkkkkk..', '..kwnwkwnWkWnWk..', 'kkkkkkkkkkkkkkkkk', 'kwwwwwwwwWWWWWWWk', 'kwnwnwwwdwWWnWnWk', 'kwnwnwwwdwWWnWnWk', 'kkkkkkkkkkkkkkkkk'],
  lik: ['...kkk...', '..khhhk..', '..khssk.k', '..khssk.w', '.kkrrrkkw', 'krrrgrrkw', 'krrrrrdkw', 'krrrrrdkw', '.krrrrdkw', '.kr..rk.w', '.kk..kk.w']
};
const PAL = {
  hrast: { o: '#2f5a2f', d: '#3f7a3a', b: '#58974a', l: '#79b85a', t: '#6b4a2a' },
  bor: { o: '#21452e', d: '#2d5c3a', b: '#3c7349', l: '#58925a', t: '#5a3d24' },
  maslina: { o: '#4f5f3e', d: '#6c8052', b: '#8a9e68', l: '#a9bb84', t: '#6b4a2a' },
  cempres: { o: '#22402a', d: '#2d5134', b: '#3f6c43', l: '#5b8a55', t: '#5a3d24' },
  palma: { d: '#4f7a35', b: '#6a9a45', l: '#8cbd5a', t: '#8a6a42' },
  crvena: { r: '#c55a3f', R: '#e07c54', w: '#f2e4c4', W: '#fff4da', o: '#c2a986', n: '#46506e', d: '#6b4a2a', k: '#3a2c2a' },
  smeda: { r: '#9c4a34', R: '#bd6447', w: '#efe2c8', W: '#fdf3df', o: '#bda88a', n: '#46506e', d: '#6b4a2a', k: '#3a2c2a' },
  bijela: { b: '#3f7fc8', B: '#64a3e0', w: '#f4f4ef', W: '#ffffff', o: '#cbd0d4', n: '#46506e', d: '#3f7fc8' },
  ravna: { p: '#e4d2a7', P: '#f2e4c0', w: '#dcc596', W: '#ecd9ae', o: '#b39a70', n: '#46506e', d: '#6b4a2a' },
  minaret: { w: '#f3efe6', W: '#ffffff', o: '#c9c2b2', g: '#d9a63a' },
  kupola: { b: '#78a3b3', B: '#a1c6d3', w: '#f1e8d6', W: '#fffaf0', o: '#c8b998', n: '#46506e', d: '#6b4a2a' },
  svjetionik: { o: '#3a3238', y: '#f3e3a0', w: '#f4f1ea', W: '#ffffff', r: '#c8433a', R: '#e2614f' },
  mlin: { t: '#a8794e', T: '#c4955f', w: '#f4f1ea', W: '#ffffff', o: '#cfc8bb', n: '#3b4562', d: '#6b4a2a' },
  brod: { f: '#d64535', m: '#5a3d24', s: '#e6ddc8', S: '#fffaf0', l: '#5c4834', h: '#8a5a32', H: '#a8723e', p: '#3b2a1c', o: '#5a3a22' },
  camac: { m: '#5a3d24', s: '#fffaf0', h: '#c2643c', H: '#dc845a', o: '#7a3d26' },
  rep: { k: '#3e5a78' }, dupin: { k: '#6f8aa3' }, ptica: { k: '#f6f6f2' },
  deva: { h: '#b88a55' }, ovca: { w: '#f6f2e6', k: '#3a2c2a' }, pastir: { h: '#7a4f2e', s: '#e9bf94', c: '#8a6a42' },
  vatra: { f: '#e9873a', F: '#f7d25a', k: '#5a3d24' }, zvijezda: { w: '#fff8e6', y: '#ffe9a6', Y: '#ffffff' },
  lik: { k: K.ink, h: '#8a5a32', s: '#f1c9a0', r: '#a8702e', d: '#8a5a26', w: '#6b4a2a', g: K.gold }
};
const PLANINE = {
  kam: ['#5d564e', '#857b6f', '#a49a8b', '#c6bdab'], zel: ['#2f4f2f', '#4b7a41', '#5f9150', '#7eae63'], pje: ['#6e4630', '#a8694a', '#c98b5f', '#e0ad7c'],
  suh: ['#5c5238', '#958857', '#b0a26a', '#cbbd84'], vul: ['#2e2a2a', '#4a4240', '#615652', '#7d716a'], snijeg: ['#b9c8da', '#ffffff']
};
for (const k in PLANINE) PLANINE[k] = PLANINE[k].map(hx);
const POLJA = { zito: ['#e9c869', '#d8b453'], zel: ['#a5cf68', '#8dbb56'], ora: ['#c0915f', '#a97c50'], vin: ['#8fb24f', '#6d8f3d'], liv: ['#b7d77a', '#a3c968'] };
for (const k in POLJA) POLJA[k] = POLJA[k].map(hx);

/* sličica u sliku (Uint8ClampedArray); paleta je RGB ili hex */
const PALC = new WeakMap();
function stavi(d, W, H, rows, x, y, pal, flip) {
  let P = PALC.get(pal); if (!P) { P = {}; for (const k in pal) P[k] = typeof pal[k] === 'string' ? hx(pal[k]) : pal[k]; PALC.set(pal, P); } pal = P;
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j], n = r.length, Y = y + j; if (Y < 0 || Y >= H) continue;
    for (let i = 0; i < n; i++) {
      const ch = r[flip ? n - 1 - i : i], X = x + i; if (ch === '.' || X < 0 || X >= W) continue;
      let v = pal[ch]; if (!v) continue; if (typeof v === 'string') v = hx(v);
      const o = (Y * W + X) * 4; d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = 255;
    }
  }
}
/* sličica kao platno, za noć pretopljena (ns: 0 dan .. 8 noć), po želji okrenuta */
const SPR = new Map();
function spr(key, rows, pal, ns = 0, flip = false) {
  const k = key + '|' + ns + (flip ? 'f' : ''); let c = SPR.get(k); if (c) return c;
  c = platno(rows[0].length, rows.length); const g2 = c.getContext('2d'), id = g2.createImageData(c.width, c.height), P = {};
  for (const ch in pal) { const v = typeof pal[ch] === 'string' ? hx(pal[ch]) : pal[ch]; P[ch] = ns ? mixC(v, nocC(v), ns / 8) : v; }
  stavi(id.data, c.width, c.height, rows, 0, 0, P, flip); g2.putImageData(id, 0, 0); SPR.set(k, c); return c;
}
/* gotovo platno pretopljeno prema noći */
const PREB = new WeakMap();
function prebojaj(c, ns) {
  if (!ns) return c; let m = PREB.get(c); if (!m) PREB.set(c, m = []); if (m[ns]) return m[ns];
  const o = platno(c.width, c.height), g2 = o.getContext('2d'); g2.drawImage(c, 0, 0);
  const id = g2.getImageData(0, 0, c.width, c.height), a = id.data;
  for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const v = [a[i], a[i + 1], a[i + 2]], n = mixC(v, nocC(v), ns / 8); a[i] = n[0]; a[i + 1] = n[1]; a[i + 2] = n[2]; }
  g2.putImageData(id, 0, 0); return m[ns] = o;
}
/* Bayerove maske 4x4 za pikselno pretapanje: dio piksela gdje je prag < razina (ili >= razina) */
const MASKE = new WeakMap();   // uzorak pripada svom platnu
function maska(g2, lv, boja, inv) {
  let m = MASKE.get(g2); if (!m) MASKE.set(g2, m = {});
  const k = (inv ? 'i' : 'm') + lv + boja; if (m[k]) return m[k];
  const c = platno(4, 4), x = c.getContext('2d'); x.fillStyle = boja;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((BY[j * 4 + i] < lv) !== !!inv) x.fillRect(i, j, 1, 1);
  return m[k] = g2.createPattern(c, 'repeat');
}
/* meki sjaj (hibrid): kružni prijelaz u boji svjetla, crta se zbrajanjem preko piksela */
const SJAJ = {};
function sjaj(boja) {
  if (SJAJ[boja]) return SJAJ[boja];
  const c = platno(64, 64), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32), [r, g, b] = hx(boja);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(.25, `rgba(${r},${g},${b},.55)`); gr.addColorStop(.6, `rgba(${r},${g},${b},.16)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return SJAJ[boja] = c;
}
/* doba po satu: visina sunca nad Hrvatskom (45° s. š.); dan iznad +2°, noć ispod −5°, između sumrak (0,5) */
function nocPoSatu(d = new Date()) {
  const jan = new Date(d.getFullYear(), 0, 1), jul = new Date(d.getFullYear(), 6, 1), std = Math.max(jan.getTimezoneOffset(), jul.getTimezoneOffset());
  const dst = d.getTimezoneOffset() < std ? 1 : 0, dan = (d - new Date(d.getFullYear(), 0, 0)) / 864e5;
  const sat = d.getHours() + d.getMinutes() / 60 - dst, H = rad(15 * (sat - 12));   // sunčevo vrijeme na srednjem meridijanu zone
  const dek = rad(-23.44 * Math.cos(2 * Math.PI * (dan + 10) / 365)), fi = rad(45);
  const vis = Math.asin(Math.sin(fi) * Math.sin(dek) + Math.cos(fi) * Math.cos(dek) * Math.cos(H)) * 180 / Math.PI;
  return vis > 2 ? 0 : vis < -5 ? 1 : .5;   // dan, sumrak ili noć (sumrak ima svoju podlogu)
}
/* snijeg ovisi o dobu godine (prosinac do veljače nisko, ljeti samo Alpe) */
const snijegM = (d = new Date()) => [118, 118, 135, 160, 185, 190, 190, 190, 185, 165, 140, 120][d.getMonth()];

/* planina u finim pikselima: lijevo sjena s obrisom, desno svjetlo, greben vijuga, vrh pod snijegom (sf: koliki dio) */
function planina(d, W, H, cx, by, hw, hh, P4, sf, seed) {
  const S2 = PLANINE.snijeg; let rx = cx;
  for (let j = 0; j < hh; j++) {
    const y = by - hh + 1 + j, span = Math.round((j + 1) / hh * hw);
    if (j > 1 && hash(seed + j, 7) < .3) rx += hash(seed, j) < .5 ? -1 : 1;
    rx = Math.max(cx - span + 1, Math.min(cx + span - 1, rx));
    const snj = sf && j < hh * sf + (hash(seed, j + 40) < .5 ? 1 : 0);
    if (y < 0 || y >= H) continue;
    for (let x = cx - span; x <= cx + span; x++) {
      if (x < 0 || x >= W) continue;
      let c;
      if (x === cx - span || (j === hh - 1 && x < rx)) c = P4[0];
      else if (snj) c = x > rx || (x === rx && j < 2) ? S2[1] : S2[0];
      else if (x < rx) c = hash(x, y * 3 + seed) < .1 ? P4[0] : P4[1];
      else if (x === rx) c = P4[3];
      else c = hash(x * 3, y + seed) < .12 ? P4[3] : P4[2];
      const o = (y * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  }
}
/* brežuljak: polukrug, svjetlo gore desno (T: redak iz BIOM) */
function brijeg(d, W, H, cx, by, hw, hh, T5) {
  for (let j = 0; j < hh; j++) {
    const y = by - hh + 1 + j, q = (hh - j - .5) / hh, span = Math.round(hw * Math.sqrt(Math.max(0, 1 - q * q)));
    if (y < 0 || y >= H) continue;
    for (let x = cx - span; x <= cx + span; x++) {
      if (x < 0 || x >= W) continue;
      const c = x === cx - span ? T5[0] : j === 0 || (x > cx + span * .3 && j < hh * .6) ? T5[4] : x < cx - span * .3 ? T5[2] : T5[3];
      const o = (y * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  }
}
/* oblak od jastučića (krugovi poravnati dnom), sjenčan svjetlom gore desno; uz njega i sjena za tlo */
function oblak(r0, seed) {
  const n = 4 + Math.floor(hash(seed, 1) * 3), kr = []; let w = 2;
  for (let i = 0; i < n; i++) { const r = Math.max(3, Math.round(r0 * (.6 + hash(seed, i + 3) * .45) * (i === 0 || i === n - 1 ? .72 : 1))); kr.push([w + r, 0, r]); w += Math.round(r * 1.3); }
  const W2 = w + kr[n - 1][2] + 2, H2 = Math.round(r0 * 2.1) + 3, base = H2 - 2;
  for (const k2 of kr) k2[1] = base - k2[2] + 1 + Math.round(hash(seed, k2[0]) * 2);
  const c = platno(W2, H2), s = platno(W2, H2), g1 = c.getContext('2d'), g2 = s.getContext('2d'), a = g1.createImageData(W2, H2), b = g2.createImageData(W2, H2);
  const B = ['#ffffff', '#f0f5fb', '#d6e1ee', '#b8c9dd'].map(hx);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    if (y > base) continue;
    let best = null, bv = 0; for (const k2 of kr) { const dx = x - k2[0], dy = y - k2[1], v = k2[2] * k2[2] - dx * dx - dy * dy; if (v > 0 && (!best || v > bv)) { best = k2; bv = v; } }
    if (!best) continue;
    const nx = (x - best[0]) / best[2], ny = (y - best[1]) / best[2], Lm = nx * .55 - ny * .85;
    const t = y >= base - 1 ? 3 : y >= base - 2 ? 2 : Lm > .3 ? 0 : Lm > -.2 ? 1 : Lm > -.6 ? 2 : 3, col = B[t], o = (y * W2 + x) * 4;
    a.data[o] = col[0]; a.data[o + 1] = col[1]; a.data[o + 2] = col[2]; a.data[o + 3] = 255;
    b.data[o] = 8; b.data[o + 1] = 30; b.data[o + 2] = 44; b.data[o + 3] = 255;
  }
  g1.putImageData(a, 0, 0); g2.putImageData(b, 0, 0); return { c, s, w: W2, h: H2 };
}
/* ruža vjetrova: četiri velika i četiri mala kraka, svaki napola svijetao, sjever zlatan, tanki tamni obris */
function ruzaF(d, W, H, cx, cy, R) {
  const o = {}, mk = (x, y, c) => { o[x + ',' + y] = c; };
  const zl = hx(K.gold), zl2 = hx(K.gold2), kr = hx('#f7efdc'), kr2 = hx('#cdbd98'), ink = hx(K.ink), ma = hx('#e6dcc4'), ma2 = hx('#b9a984');
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const ax = Math.abs(dx), ay = Math.abs(dy), u = (dx + dy) / Math.SQRT2, v = (dx - dy) / Math.SQRT2, r2 = R * .62;
    if (ax <= (R - ay) * .3 && ay <= R) mk(dx, dy, dy < 0 ? (dx < 0 ? zl2 : zl) : (dx < 0 ? kr2 : kr));
    else if (ay <= (R - ax) * .3 && ax <= R) mk(dx, dy, dy < 0 ? kr : kr2);
    else if ((Math.abs(v) <= (r2 - Math.abs(u)) * .32 && Math.abs(u) <= r2) || (Math.abs(u) <= (r2 - Math.abs(v)) * .32 && Math.abs(v) <= r2)) mk(dx, dy, (dx + dy < 0) !== (dx - dy < 0) ? ma : ma2);
  }
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) mk(dx, dy, dx || dy ? zl : ink);
  const set = (x, y, c) => { const X = cx + x, Y = cy + y; if (X < 0 || Y < 0 || X >= W || Y >= H) return; const p = (Y * W + X) * 4; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255; };
  for (let dy = -R - 1; dy <= R + 1; dy++) for (let dx = -R - 1; dx <= R + 1; dx++) {
    const c = o[dx + ',' + dy];
    if (c) set(dx, dy, c);
    else if (o[(dx + 1) + ',' + dy] || o[(dx - 1) + ',' + dy] || o[dx + ',' + (dy + 1)] || o[dx + ',' + (dy - 1)]) set(dx, dy, ink);
  }
}
/* dan ili noć koje je igrač izabrao gumbom (vrijedi dok je stranica otvorena); null: po satu */
let DOBA_R = null;
/* ikone za gumb dan/noć (pikseli kao SVG) */
const svgPix = (rows, boja) => { let p = ''; rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') p += `M${x} ${y}h1v1h-1z`; }); return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" width="20" height="20" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path fill="${boja}" d="${p}"/></svg>`; };
const IKONA = {
  mjesec: svgPix(['...xxx...', '..xx.....', '.xx......', '.xx......', '.xx......', '.xx.....x', '..xx..xx.', '...xxxx..', '.........'], '#1f1724'),
  sunce: svgPix(['....x....', '.x.....x.', '...xxx...', '..xxxxx..', 'x.xxxxx.x', '..xxxxx..', '...xxx...', '.x.....x.', '....x....'], '#d99520')
};

const CSS = `.kar{position:relative}
.kst{position:relative;width:100%;aspect-ratio:16/10.4;max-height:72vh;min-height:280px;overflow:hidden;background:#14323d;border:4px solid #1f1724;box-shadow:6px 6px 0 #0a1a20}
.kst canvas{position:absolute;left:0;top:0;image-rendering:pixelated;image-rendering:crisp-edges}
.klab{position:absolute;inset:0;pointer-events:none}
.kl{position:absolute;left:0;top:0;margin:0;background:#fff8e6;color:#1f1724;border:2px solid #1f1724;font:800 13px/1.15 Nunito,system-ui,sans-serif;padding:2px 7px 3px;white-space:nowrap;box-shadow:2px 2px 0 rgba(0,0,0,.3);pointer-events:auto;cursor:pointer;opacity:0;visibility:hidden;text-align:left}
.kl.on{opacity:1;visibility:visible;animation:kpop .24s steps(3) both}
.kl.bezpop{animation:none}
.kl small{display:block;font:700 11px/1.25 Nunito,system-ui,sans-serif;color:#5d5560}
.kl.mal{font-size:12px;padding:1px 5px 2px}
.kl.kl-danas{background:#f2b134}.kl.kl-danas small{color:#1f1724}
.kl.cilj{font:800 15px/1.1 'Baloo 2',Nunito,system-ui,sans-serif}
.kl:focus-visible{outline:3px solid #f2b134;outline-offset:2px}
.kl[data-d=n]::after,.kl[data-d=s]::after{content:"";position:absolute;left:50%;margin-left:-5px;border:5px solid transparent}
.kl[data-d=n]::after{top:100%;border-top-color:#1f1724;border-bottom:0}.kl[data-d=s]::after{bottom:100%;border-bottom-color:#1f1724;border-top:0}
.kmo{position:absolute;left:0;top:0;transform:translate(-50%,-50%);font:italic 700 12px/1 Nunito,system-ui,sans-serif;color:#f4fbff;text-shadow:1px 1px 0 #2f6f9c;white-space:nowrap;opacity:0;visibility:hidden}
.kmo.on{opacity:.92;visibility:visible;transition:opacity .4s steps(4)}
.klik{position:absolute;left:0;top:0;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;z-index:1}
.kcv{touch-action:pan-y;cursor:grab}.kcv.vuce{cursor:grabbing}
.kl.on.stig{background:#f2b134;animation:kstig .7s steps(5) both}
@keyframes kstig{0%{transform:translateY(0)}25%{transform:translateY(-7px)}50%{transform:translateY(0)}70%{transform:translateY(-3px)}100%{transform:none}}
.kzoom{position:absolute;left:8px;top:8px;display:flex;flex-direction:column;gap:6px;z-index:2}
.kzoom button{min-width:38px;height:38px;padding:0 9px;background:#fff8e6;color:#1f1724;border:3px solid #1f1724;box-shadow:3px 3px 0 rgba(0,0,0,.35);font:800 22px/1 'Baloo 2',Nunito,system-ui,sans-serif;cursor:pointer}
.kzoom button.kcij{font:800 13px/1 Nunito,system-ui,sans-serif;height:30px}
.kzoom button.kdoba{display:grid;place-items:center;padding:0}.kzoom button.kdoba svg{display:block}
.kzoom button:hover{background:#f2b134}.kzoom button:active{transform:translate(2px,2px);box-shadow:1px 1px 0 rgba(0,0,0,.35)}
.kzoom button:focus-visible{outline:3px solid #f2b134;outline-offset:2px}
@keyframes kpop{from{transform:scale(.5)}to{transform:none}}
.khud{position:absolute;right:8px;top:8px;background:#1f1724;color:#ffe9b0;padding:6px 12px 8px;box-shadow:4px 4px 0 rgba(0,0,0,.35);pointer-events:none;min-width:190px}
.khud .kkm{font:800 30px/1 'Baloo 2',Nunito,system-ui,sans-serif;color:#f2b134;font-variant-numeric:tabular-nums;white-space:nowrap}
.khud .kkm i{font:800 15px Nunito,system-ui,sans-serif;font-style:normal;margin-left:3px}
.khud small{display:block;font:700 13px/1.3 Nunito,system-ui,sans-serif;color:#bfe0da;white-space:nowrap}
.khud .kbrz{position:absolute;right:6px;top:6px;background:#f2b134;color:#1f1724;font:800 12px/1 Nunito,system-ui,sans-serif;padding:3px 5px}.khud .kbrz[hidden]{display:none}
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
@media(max-width:640px){.kst{aspect-ratio:4/5.2}.kzoom{top:auto;left:auto;right:6px;bottom:6px;flex-direction:row-reverse;align-items:flex-end}.khud{left:6px;right:6px;top:6px;min-width:0;display:grid;grid-template-columns:auto 1fr;gap:0 12px;align-items:end}.khud .kzn{grid-column:1/-1;margin-top:4px;padding-top:3px;font-size:15px}.khud .kzn span{display:none}.khud .kkm{font-size:26px}
.kfin{position:static;max-width:none;margin-top:14px;box-shadow:4px 4px 0 #0a1a20}.kl{font-size:12px;padding:1px 5px 2px}.kmo{font-size:11px}}
@media(max-width:640px){.kfin:not(.on){display:none}}
@media(prefers-reduced-motion:reduce){.kl.on,.kl.on.stig{animation:none}.kfin.on,.kmo.on{transition:none}}`;
function css() { if (document.getElementById('karta-css')) return; const s = el('style'); s.id = 'karta-css'; s.textContent = CSS; document.head.appendChild(s); }

/* Karta u zadanom elementu. cfg: { podaci, postaje: [{n, g, km, t}], cilj, zona: km => { n, d }, lik: () => { sh, W, H, sid } | null, vozilo: v => canvas | null }
   Karta se slaže u "svijetu" niske razlučivosti (pikselna slika) i kroz kameru crta na zaslon bez zaglađivanja.
   Kamera: najprije cijela karta, pa se približi mjestu odakle danas krećeš, prati hodočasnika, kod leta se odmakne
   da se vidi preko čega leti, a na kraju pokaže današnji put. Poslije se karta može sama zumirati i povlačiti. */
function mount(root, cfg) {
  css();
  const D = cfg.podaci, GOAL = cfg.cilj || 1200, zona = cfg.zona || (() => null), likIzvor = cfg.lik || (() => null);
  const G = cfg.postaje.map(s => Object.assign({}, s, D.postaje[s.n] || {})).filter(s => s.lat != null);
  root.classList.add('kar'); root.textContent = '';
  const st = el('div', 'kst'), cv = el('canvas', 'kcv'), lab = el('div', 'klab'), hud = el('div', 'khud'), bub = el('div', 'kbub'), fin = el('div', 'kfin'), lk = el('canvas', 'klik'), zum = el('div', 'kzoom');
  cv.setAttribute('aria-hidden', 'true'); lk.setAttribute('aria-hidden', 'true'); bub.hidden = true; fin.setAttribute('aria-live', 'polite');
  hud.innerHTML = '<div class="kkm"><span></span><i>km</i></div><small></small><p class="kvo" hidden></p><div class="kzn"><b></b><span></span></div><b class="kbrz" hidden>2×</b>';
  fin.innerHTML = '<h3></h3><p class="kop"></p><p class="kjoke"></p><p class="knx"></p>';
  zum.innerHTML = '<button type="button" data-z="+" aria-label="Približi kartu" title="Približi">+</button><button type="button" data-z="-" aria-label="Udalji kartu" title="Udalji">−</button><button type="button" data-z="0" class="kcij" title="Pokaži cijeli put od Rima do Jeruzalema">Cijeli put</button><button type="button" data-z="d" class="kdoba"></button>';
  st.append(cv, lab, hud, bub, zum); lab.append(lk); root.append(st, fin);
  const brz = hud.querySelector('.kbrz');
  /* doba dana: n0 -> n1 između t0 i t1 (pretapanje); 0 dan, 1 noć */
  let DOBA = (() => { const n = DOBA_R != null ? DOBA_R : nocPoSatu(); return { n0: n, n1: n, t0: 0, t1: 0 }; })();
  const doba = now => now >= DOBA.t1 ? DOBA.n1 : DOBA.n0 + (DOBA.n1 - DOBA.n0) * sm(cl((now - DOBA.t0) / (DOBA.t1 - DOBA.t0)));
  const gumbDoba = () => { const b = zum.querySelector('.kdoba'), noc = DOBA.n1 >= .5; b.innerHTML = noc ? IKONA.sunce : IKONA.mjesec; b.setAttribute('aria-label', noc ? 'Dan na karti' : 'Noć na karti'); b.title = noc ? 'Prebaci na dan' : 'Prebaci na noć'; };
  function prebaci() {
    const now = performance.now(), n = doba(now), cilj = n < .5 ? 1 : 0, tiho = reduce && reduce.matches;
    DOBA_R = cilj; DOBA = { n0: n, n1: cilj, t0: now, t1: now + (tiho ? 0 : 1800) }; gumbDoba();
    if (tiho) frame(last);
  }
  gumbDoba();
  const g = cv.getContext('2d'), gl = lk.getContext('2d'), wc = document.createElement('canvas'), wg = wc.getContext('2d'), tc = document.createElement('canvas'), tg = tc.getContext('2d');
  const LANDP = new Path2D(D.kopno), BORDP = D.granice ? new Path2D(D.granice) : null, JEZP = D.jezera ? new Path2D(D.jezera) : null, RIJP = (D.rijeke || []).map(p => p ? new Path2D(p) : null);
  const REL = cfg.reljef || null;
  let MAPA = null;
  const proj = (lat, lon) => [D.S * rad(lon) + D.TX, -D.S * merc(lat) + D.TY];

  /* put: točke po zemljopisu (s usputnim mjestima iz podataka), kilometri iz igre */
  const pts = [{ b: proj(G[0].lat, G[0].lon), km: G[0].km, sea: 0 }]; G[0].idx = 0;
  for (let i = 1; i < G.length; i++) {
    const a = G[i - 1], c = G[i], via = ((D.putevi || {})[a.n + '>' + c.n] || []).map(([lat, lon]) => ({ lat, lon })), ch = [a, ...via, c];
    const seg = []; let tot = 0; for (let j = 1; j < ch.length; j++) { const d = hav(ch[j - 1], ch[j]); seg.push(d); tot += d; }
    const sea = (D.more || []).includes(c.n) ? 1 : 0; let acc = 0;
    for (let j = 1; j < ch.length; j++) {
      const p0 = proj(ch[j - 1].lat, ch[j - 1].lon), p1 = proj(ch[j].lat, ch[j].lon), n = Math.max(4, Math.round(seg[j - 1] / 6));
      for (let q = 1; q <= n; q++) { const u = q / n; pts.push({ b: [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u], km: a.km + (c.km - a.km) * (acc + seg[j - 1] * u) / (tot || 1), sea }); }
      acc += seg[j - 1];
    }
    c.idx = pts.length - 1;
  }
  /* put teče glatko (Prinz, 13. 12.): usputni lomovi se zaobliše, a točke postaja ostaju gdje jesu */
  { const fix = new Set(G.map(c => c.idx)); fix.add(0); fix.add(pts.length - 1);
    for (let r = 0; r < 8; r++) { const nb = pts.map((p, i) => fix.has(i) ? p.b : [(pts[i - 1].b[0] + 2 * p.b[0] + pts[i + 1].b[0]) / 4, (pts[i - 1].b[1] + 2 * p.b[1] + pts[i + 1].b[1]) / 4]); nb.forEach((b, i) => { pts[i].b = b; }); } }

  /* natpisi postaja (pravi tekst, kao natpisi ispod građevina u sceni) i imena mora */
  const labs = G.map((c, i) => {
    const b = el('button', 'kl' + (i === G.length - 1 ? ' cilj' : '')); b.type = 'button'; b.textContent = c.n;
    if (c.pod) b.append(el('small', null, c.pod));
    b.onclick = e => { e.stopPropagation(); if (tece) dodir(); else pokazi(i); }; lab.append(b); return b;
  });
  const mora = (D.mora || []).map(([n, lat, lon]) => { const e = el('span', 'kmo', n); lab.insertBefore(e, lab.firstChild); return { e, p: proj(lat, lon) }; });

  /* tece: animacija traje; brzina: 1 ili 2 (prvi dodir karte ubrza, drugi skoči na kraj);
     curSt: postaja kod koje je hodočasnik sada (−1 na kraju); KRAJ: vožnja je gotova */
  let L = null, A = { prije: 0, sada: 0, dionice: [] }, raf = 0, last = 0, mah = 0, RUCNO = null, tece = false, brzina = 1, curSt = -1, KRAJ = false;
  const T = { hold: 600, morph: 1600, zoom: 1300, van: 1700 };   // sporije nego prije (Prinz, 13. 12.)
  const stationAt = km => { let s = 0; G.forEach((c, i) => { if (c.km <= km + 1e-6) s = i; }); return s; };

  /* tempo: svaki točan odgovor je dionica s vozilom kojim se prešla (kao u igri). Kopnena vozila idu po putu:
     milisekunde po km iz data/karta.json (tempo), puta faktor vozila; Hrvatska (tempo.sporije) ide sporije, uz postaje
     se malo uspori, a svaka dionica se zaleti i zakoči. Helikopter i mlažnjak lete ravno preko karte, brzo.
     Između dionica je kratka stanka dok se mijenja vozilo. */
  const VOZ = { walk: ['Hodanje', 2.4], donkey: ['Magarac', 2], bike: ['Bicikl za dvoje', 1.4], car: ['Auto', .9], moto: ['Motor', .7], heli: ['Helikopter', 0, 6], jet: ['Mlažnjak', 0, 3.6] };
  const leti = v => !!(VOZ[v] && VOZ[v][2]);
  let TEMPO = null;
  function tempo() {
    const TP = D.tempo || {}, base = TP.ms_po_km || 10, up = TP.uz_postaje == null ? 8 : TP.uz_postaje, VF = TP.vozila || {};
    let legs = [], k = A.prije;
    for (const d of A.dionice) { if (k >= GOAL - 1e-6) break; const b = Math.min(GOAL, k + d.km); if (b > k) legs.push({ v: VOZ[d.v] ? d.v : 'walk', a: k, b }); k = b; }
    if (Math.abs(k - A.sada) > 1) legs = A.sada > A.prije ? [{ v: 'walk', a: A.prije, b: A.sada }] : [];
    for (const L1 of legs) {
      const f = VF[L1.v] != null ? VF[L1.v] : VOZ[L1.v][1];
      if (leti(L1.v)) { L1.d = 1300 + (L1.b - L1.a) * (VF[L1.v] != null ? VF[L1.v] : VOZ[L1.v][2]) * 1.4; continue; }
      const w = km => {
        let v = base * f;
        for (const [p, q, x0] of TP.sporije || []) { const r = 18, x = sm(cl((km - (p - r)) / r)) * sm(cl((q + r - km) / r)); v *= 1 + (x0 - 1) * x; }
        for (const c of G) { const d = Math.abs(km - c.km); if (d < 10) v += up * Math.min(1, f) * (1 - d / 10) ** 2; }
        const s1 = km - L1.a, e1 = L1.b - km, r = Math.min(14, (L1.b - L1.a) / 3); if (s1 < r) v += 10 * (1 - s1 / r) ** 2; if (e1 < r) v += 14 * (1 - e1 / r) ** 2;
        return v;
      };
      const n = Math.max(1, Math.ceil(L1.b - L1.a)), dk = (L1.b - L1.a) / n, C = new Float64Array(n + 1);
      for (let i = 1; i <= n; i++) C[i] = C[i - 1] + w(L1.a + (i - .5) * dk) * dk;
      L1.C = C; L1.n = n; L1.d = Math.max(600, C[n]);
    }
    // dan s novom postajom smije trajati najviše tempo.najdulje_ms, dan bez nove postaje najviše 6 s
    const nova = G.some(c => c.km > A.prije && c.km <= A.sada), najdulje = (nova ? (TP.najdulje_ms || 9000) : 6000) * 1.4;
    const STANKA = 420, sum = legs.reduce((s1, L1) => s1 + L1.d, 0), max = najdulje - STANKA * Math.max(0, legs.length - 1), sc = sum > max ? max / sum : 1;
    let t = 0;
    legs.forEach((L1, i) => { if (i) t += STANKA; L1.d *= sc; L1.t0 = t; t += L1.d; L1.t1 = t; });
    TEMPO = { legs, tot: legs.length ? t : 1200 };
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
  const travelDur = () => TEMPO ? TEMPO.tot : 1200;
  const trStart = () => T.hold + T.morph + T.zoom, endT = () => trStart() + travelDur() + T.van + 300;

  /* svijet: karta u pikselima (PX CSS piksela po pikselu kad se vidi cijela, kao i prije);
     ZF je zum (CSS piksela po pikselu karte) kojim kamera prati hodočasnika */
  function layout() {
    const W = st.clientWidth, H = st.clientHeight; if (!W || !H) return;
    const PX = W > 1300 ? 3 : 2, w = Math.ceil(W / PX), h = Math.ceil(H / PX), narrow = W < 640, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const F = PX, FW = w * F, FH = h * F;
    if (wc.width !== FW || wc.height !== FH) { wc.width = FW; wc.height = FH; tc.width = FW; tc.height = FH; }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p.b[0]); x1 = Math.max(x1, p.b[0]); y0 = Math.min(y0, p.b[1]); y1 = Math.max(y1, p.b[1]); }
    const pl = narrow ? 14 : 34, pr = narrow ? 16 : 40, pt = narrow ? Math.ceil(hud.offsetHeight / PX) + 22 : 22, pb = narrow ? 12 : 16;
    const k = Math.min((w - pl - pr) / (x1 - x0), (h - pt - pb) / (y1 - y0));
    const ox = pl + ((w - pl - pr) - (x1 - x0) * k) / 2 - x0 * k, oy = pt + ((h - pt - pb) - (y1 - y0) * k) / 2 - y0 * k;
    const sx0 = 12, sx1 = w - 13, sy = Math.round(narrow ? pt + (h - pt) * .45 : h * .56);
    for (const p of pts) { p.m = [ox + p.b[0] * k, oy + p.b[1] * k]; p.s = [sx0 + p.km / GOAL * (sx1 - sx0), sy]; }
    L = { W, H, PX, F, w, h, k, ox, oy, narrow, dpr, ZF: narrow ? PX * 1.5 : PX * 3, ZMAX: PX * 5, cs: W > 1300 ? 2 : narrow ? .67 : 1 };
    // podloga se gradi samo kad se promijeni veličina karte (Ponovi i dodiri je ne grade iznova)
    const kljuc = [w, h, PX, k.toFixed(6), ox.toFixed(3), oy.toFixed(3)].join();
    if (!MAPA || MAPA.kljuc !== kljuc) { MAPA = buildMap(); MAPA.kljuc = kljuc; }
    L.M = MAPA; L.ruza = MAPA.ruza;
    RUCNO = null; mjeri();
  }

  /* podloga: sve što miruje, u finim pikselima (F po pikselu karte). Iz dnevne slike računa se noćna; uz njih su slojevi
     pjene i odsjaja (šest sličica) i popis živih stvari (brodovi, oblaci, ptice...) i svjetala. */
  function buildMap() {
    const { w, h, k, ox, oy, F, PX } = L, W = w * F, H = h * F, N = W * H, kf = k * F, oxf = ox * F, oyf = oy * F;
    const mc = platno(W, H), mg = mc.getContext('2d', { willReadFrequently: true });
    const iz = (fn, prag = 127) => { mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, W, H); mg.setTransform(kf, 0, 0, kf, oxf, oyf); fn(mg); const a = mg.getImageData(0, 0, W, H).data, m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = a[i * 4 + 3] > prag ? 1 : 0; return m; };
    // kopno (crveno), jezera (zeleno) i rijeke (plavo) u jednom crtanju, zbrajanjem kanala
    const land = new Uint8Array(N), lake = new Uint8Array(N), rij = new Uint8Array(N);
    {
      mg.globalCompositeOperation = 'lighter'; mg.setTransform(kf, 0, 0, kf, oxf, oyf);
      mg.fillStyle = '#ff0000'; mg.fill(LANDP); if (JEZP) { mg.fillStyle = '#00ff00'; mg.fill(JEZP); }
      mg.lineJoin = 'round'; mg.strokeStyle = '#0000ff';
      if (RIJP[1] && kf > .6) { mg.lineWidth = 1.1 / kf; mg.stroke(RIJP[1]); }
      if (RIJP[0]) { mg.lineWidth = 2 / kf; mg.stroke(RIJP[0]); }
      mg.globalCompositeOperation = 'source-over';
      const a = mg.getImageData(0, 0, W, H).data;   // vrijednosti bez predmnožene prozirnosti: pokrivenost je boja * alfa
      for (let i = 0, o = 0; i < N; i++, o += 4) { const al = a[o + 3]; land[i] = a[o] * al > 127 * 255 ? 1 : 0; lake[i] = a[o + 1] * al > 127 * 255 ? 1 : 0; rij[i] = a[o + 2] * al > 70 * 255 ? 1 : 0; }
    }
    const bord = BORDP ? iz(g2 => { g2.lineWidth = .8 / kf; g2.stroke(BORDP); }, 80) : null;
    for (let i = 0; i < N; i++) { if (lake[i] && land[i]) land[i] = 0; else lake[i] = 0; }
    const dS = udaljenost(land, 1, W, H, 60), dL = udaljenost(land, 0, W, H, 60);
    const latY = new Float32Array(H), lonX = new Float32Array(W);
    for (let y = 0; y < H; y++) latY[y] = Math.atan(Math.sinh((D.TY - (y + .5 - oyf) / kf) / D.S)) * 180 / Math.PI;
    for (let x = 0; x < W; x++) lonX[x] = ((x + .5 - oxf) / kf - D.TX) / D.S * 180 / Math.PI;
    const naF = (lat, lon) => { const p = proj(lat, lon); return [Math.round(oxf + p[0] * kf), Math.round(oyf + p[1] * kf)]; };

    // visina, raslinje i dubina iz reljef.png (bilinearno); bez njega: po geografskoj širini
    const R0 = D.reljef, vis = new Float32Array(N), veg = new Uint8Array(N), dub = new Uint8Array(N), cellPx = R0 && REL ? R0.korak * kf : 2;
    if (R0 && REL) {
      const RW = REL.w, RH = REL.h, a = REL.d, GX = new Float32Array(W);
      for (let x = 0; x < W; x++) GX[x] = Math.max(0, Math.min(RW - 1.001, ((x + .5 - oxf) / kf - R0.x0) / R0.korak - .5));
      for (let y = 0; y < H; y++) {
        const gy = Math.max(0, Math.min(RH - 1.001, ((y + .5 - oyf) / kf - R0.y0) / R0.korak - .5)), y0 = gy | 0, ty = gy - y0;
        for (let x = 0; x < W; x++) {
          const gx = GX[x], x0 = gx | 0, tx = gx - x0, o = (y0 * RW + x0) * 4, o2 = o + RW * 4, i = y * W + x;
          const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
          vis[i] = a[o] * w00 + a[o + 4] * w10 + a[o2] * w01 + a[o2 + 4] * w11;
          veg[i] = a[o + 1] * w00 + a[o + 5] * w10 + a[o2 + 1] * w01 + a[o2 + 5] * w11;
          dub[i] = a[o + 2] * w00 + a[o + 6] * w10 + a[o2 + 2] * w01 + a[o2 + 6] * w11;
        }
      }
    } else for (let y = 0; y < H; y++) { const lat = latY[y], v = lat > 45 ? 215 : lat > 41.5 ? 175 : lat > 37.5 ? 130 : lat > 33 ? 80 : 20; for (let x = 0; x < W; x++) { const i = y * W + x; vis[i] = 34; veg[i] = v; dub[i] = Math.min(255, dS[i] * 9); } }
    // sitni reljef: u planinama grebeni od šuma, svugdje blago valovito
    const e2 = new Float32Array(N), n6 = mreza(W, H, 6), n14 = mreza(W, H, 14, 91, 37), n9 = mreza(W, H, 9), n5 = mreza(W, H, 5, 50, 11), n5b = mreza(W, H, 5, 7, 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, e = vis[i]; if (!land[i]) { e2[i] = e; continue; } const mo = cl((e - 55) / 90); e2[i] = e + (mo ? mo * (1 - Math.abs(2 * n6(x, y) - 1)) * 16 : 0) + (n14(x, y) - .5) * 5; }

    const img = new ImageData(W, H), d = img.data, kind = new Uint8Array(N), cls = new Uint8Array(N), zauz = new Uint8Array(N);
    // snijeg kao tlo samo najviše (Alpe), kamen ispod njega; zimi niže planine dobiju snijeg na vrhovima (sličice)
    const SNL = snijegM(), SNT = Math.max(SNL + 24, 150), ROCK = Math.min(148, SNL + 6), SEA = [C.m0, C.m1, C.m2, C.m3, C.m4, C.m5, C.m6];
    const uzMore = i => { const x = i % W, y = (i / W) | 0; for (let j = -2; j <= 2; j++) for (let q = -2; q <= 2; q++) { const X = x + q, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H) { const u = Y * W + X; if (!land[u] && !lake[u]) return true; } } return false; };
    const visinaObale = e => e < 27 ? 0 : e < 55 ? 2 : 3;
    for (let y = 0; y < H; y++) {
      const lat = latY[y];
      for (let x = 0; x < W; x++) {
        const i = y * W + x, o = i * 4, b = BY[(y & 3) * 4 + (x & 3)] / 16 - .47;
        let c;
        if (land[i]) {
          kind[i] = 1;
          const e = vis[i], v = veg[i] + b * 22 + (n9(x, y) - .5) * 26, ee = e + b * 8 + (n5(x, y) - .5) * 9;
          let z = v < 34 ? 0 : v < 92 ? 1 : v < 140 ? 2 : v < 200 ? 3 : v < 238 ? 4 : 5;
          if (z && ee > SNT && lat > 33) z = 7; else if (z && ee > ROCK) z = 6;
          cls[i] = z;
          const T1 = BIOM[z], dl = dL[i];
          const s = ((x > 0 && x < W - 1 ? e2[i - 1] - e2[i + 1] : 0) + (y > 0 && y < H - 1 ? e2[i + W] - e2[i - W] : 0)) * .5 * cellPx + b * 2.2;
          let tone = s < -7.5 ? 1 : s < -2.4 ? 2 : s > 2.8 ? 4 : 3;
          if (tone === 3 && n5b(x, y) > .69) tone = 5;
          c = T1[tone];
          if (dl <= 2) {
            const more = uzMore(i), nisko = e < 30 && z < 6;
            if (dl === 1) c = more && nisko ? C.pij : OBR[z];
            else if (more && nisko) c = C.pijL;
          } else if (rij[i]) c = C.rij;
          else if (bord && bord[i] && ((x + y) & 1) === 0) c = GRAN[z][tone];
        } else if (lake[i]) {
          kind[i] = 3;
          const lon = lonX[x], sol = Math.abs(lat - 38.75) < .5 && Math.abs(lon - 33.4) < .45, mrt = lat > 31 && lat < 31.85 && lon > 35.3 && lon < 35.7;
          c = dS[i] <= 1 ? (sol ? C.solR : C.jezR) : sol ? C.sol : mrt ? C.mrt : C.jez;
        } else {
          // more: ispod obale litica (2 do 3 piksela, ovisno o visini), pa crta vode i sjena; zapadne obale bacaju sjenu ulijevo
          let j0 = 0; for (let j = 1; j <= 5 && y - j >= 0; j++) { const u = i - j * W; if (land[u]) { j0 = j; break; } if (lake[u]) break; }
          const hc = j0 ? visinaObale(vis[i - j0 * W]) : 0;
          if (j0 && hc && j0 <= hc) { kind[i] = 2; c = j0 === 1 ? C.lit0 : j0 === hc ? C.lit2 : C.lit1; if (hash(x, y) < .14) c = C.litK; }
          else if (j0 && hc && j0 === hc + 1) c = C.vodL;
          else if ((j0 && hc && j0 === hc + 2) || (x < W - 1 && land[i + 1] && visinaObale(vis[i + 1]))) c = C.mSj;
          else {
            const ds = dS[i], dd = dub[i] + b * 30, band = dd < 34 ? 1 : dd < 92 ? 2 : dd < 148 ? 3 : dd < 198 ? 4 : dd < 236 ? 5 : 6;
            c = ds <= 1 ? C.m0 : ds <= 3 ? (band <= 2 ? (ds === 2 && b > 0 ? C.m0 : C.m1) : C.m2) : SEA[band];
          }
        }
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      }
    }
    const px = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; };
    const boja = (x, y) => { const o = (y * W + x) * 4; return [d[o], d[o + 1], d[o + 2]]; };
    // valići na otvorenom moru
    for (let y = 5; y < H - 3; y += 13) for (let x = 3 + (y * 7) % 11; x < W - 6; x += 23) {
      const jx = x + Math.floor(hash(x, y) * 9), jy = y + Math.floor(hash(y, x) * 6), i = jy * W + jx;
      if (jx < W - 5 && jy < H - 2 && kind[i] === 0 && !lake[i] && dS[i] > 7 && hash(jx, jy) < .6) { const c = mixC(boja(jx, jy), [255, 255, 255], .26); px(jx + 1, jy, c); px(jx + 2, jy, c); px(jx, jy + 1, c); px(jx + 3, jy + 1, c); px(jx + 4, jy + 1, c); }
    }
    // postaje i put ostaju čisti
    const POS = G.map(c => [pts[c.idx].m[0] * F, pts[c.idx].m[1] * F]);
    const blizu = (x, y, r) => POS.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < r * r);
    const naKopnu = (x, y, r = 1) => { for (let j = -r; j <= r; j++) for (let q = -r; q <= r; q++) { const X = x + q, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H || !land[Y * W + X]) return false; } return true; };
    // polja (krpe od žita, oranica, vinograda i livada) u nizinama
    for (let cy = 2; cy < H - 7; cy += 6) for (let cx = 2 + ((cy / 6) & 1) * 4; cx < W - 9; cx += 8) {
      const i = (cy + 3) * W + cx + 4; if (!land[i]) continue;
      const z = cls[i], e = vis[i]; if (z < 1 || z > 4 || dL[i] < 4 || e > (z === 1 ? 118 : 70) || (z === 1 && latY[cy] < 36.5)) continue;
      if (noise(cx, cy, 44) < (z >= 3 && e < 45 ? .42 : .52) || hash(cx, cy) < .22 || blizu(cx + 4, cy + 3, 14)) continue;
      let ok = true; for (let yy = cy; yy < cy + 5 && ok; yy++) for (let xx = cx; xx < cx + 7; xx++) { const j = yy * W + xx; if (!land[j] || dL[j] < 3 || rij[j]) { ok = false; break; } }
      if (!ok) continue;
      const r = hash(cx + 3, cy + 7), tip = z === 1 ? (r < .7 ? 'zito' : 'ora') : z === 2 ? (r < .45 ? 'zito' : r < .75 ? 'vin' : 'ora') : (r < .35 ? 'zel' : r < .6 ? 'zito' : r < .8 ? 'liv' : 'ora');
      const P2 = POLJA[tip], fw = hash(cx, cy + 1) < .3 ? 6 : 7;
      for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < fw; xx++) {
        const c2 = tip === 'vin' ? ((xx & 1) ? P2[1] : P2[0]) : tip === 'zel' || tip === 'liv' ? (((xx + yy * 2) % 4 === 0) ? P2[1] : P2[0]) : (yy & 1) ? P2[1] : P2[0];
        px(cx + xx, cy + yy, yy === 4 || xx === 0 ? mixC(c2, [60, 50, 30], .2) : yy === 0 || xx === fw - 1 ? mixC(c2, [255, 250, 220], .15) : c2); zauz[(cy + yy) * W + cx + xx] = 1;
      }
    }
    // dine u pustinji
    const DINA = ['..lll..', '.SbbllL', 'SSbbbbl'], DP = { l: BIOM[0][4], L: BIOM[0][4], b: BIOM[0][3], S: BIOM[0][1] };
    for (let cy = 3; cy < H - 4; cy += 7) for (let cx = 2 + ((cy / 7) & 1) * 5; cx < W - 8; cx += 10) {
      const x = cx + Math.floor(hash(cx, cy) * 4), y = cy + Math.floor(hash(cy, cx) * 3), i = y * W + x;
      if (land[i] && cls[i] === 0 && dL[i] > 4 && hash(x + 1, y) > .4 && !blizu(x, y, 10)) stavi(d, W, H, DINA, x - 3, y - 2, DP);
    }
    // sve što stoji (planine, brežuljci, drveće, kuće, svjetionici, mlinovi) crta se odozgo prema dolje
    const stoje = [], svj = [];
    const vrhovi = [];
    for (let cy = 4; cy < H - 2; cy += 11) for (let cx = 4 + ((cy / 11) & 1) * 5; cx < W - 4; cx += 11) {
      const x = cx + Math.floor((hash(cx, cy) - .5) * 6), y = cy + Math.floor((hash(cy, cx) - .5) * 6); if (x < 6 || y < 6 || x >= W - 6 || y >= H - 1) continue;
      const i = y * W + x; if (!land[i] || dL[i] < 4) continue;
      const e = vis[i]; if (e < 78) continue;
      let mx = true; for (const [dx, dy] of [[5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, 4], [4, -4], [-4, -4]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && vis[yy * W + xx] > e + .5) { mx = false; break; } }
      if (mx || hash(x, y + 9) < .3) vrhovi.push([x, y, e]);
    }
    for (const [lat, lon] of D.planine || []) { const [x, y] = naF(lat, lon); if (x > 6 && y > 6 && x < W - 6 && y < H && land[y * W + x] && !vrhovi.some(v => Math.abs(v[0] - x) < 9 && Math.abs(v[1] - y) < 7)) vrhovi.push([x, y, Math.max(vis[y * W + x], 132)]); }
    for (const [x, y, e] of vrhovi) {
      const t = cl((e - 78) / 130), hw = Math.round(3 + t * 7), hh = Math.round(hw * 1.2 + 1);
      if (!naKopnu(x - hw, y, 0) || !naKopnu(x + hw, y, 0) || blizu(x, y - hh / 2, hw + 9)) continue;
      const z = cls[y * W + x], tip = z === 0 ? 'pje' : e > 150 || z >= 6 ? 'kam' : z <= 2 ? 'suh' : 'zel', sf = z && e > SNL - 30 ? .22 + cl((e - SNL + 30) / 70) * .4 : 0;
      stoje.push([y, () => planina(d, W, H, x, y, hw, hh, PLANINE[tip], sf, x * 31 + y)]);
      for (let j = 0; j < hh; j++) for (let q = -hw; q <= hw; q++) { const X = x + q, Y = y - j; if (X >= 0 && Y >= 0 && X < W) zauz[Y * W + X] = 2; }
    }
    for (let cy = 5; cy < H - 2; cy += 7) for (let cx = 3 + ((cy / 7) & 1) * 4; cx < W - 6; cx += 9) {
      const x = cx + Math.floor(hash(cx, cy + 5) * 4), y = cy + Math.floor(hash(cy, cx + 5) * 3), i = y * W + x;
      if (!land[i] || zauz[i] || dL[i] < 5) continue;
      const e = vis[i], z = cls[i]; if (e < 36 || e > 85 || z < 2 || z > 5 || hash(x, y) > .3 || noise(x, y, 30) < .45 || blizu(x, y, 10)) continue;
      const hw = hash(x + 2, y) < .5 ? 4 : 5; if (!naKopnu(x - hw, y, 0) || !naKopnu(x + hw, y, 0)) continue;
      stoje.push([y, () => brijeg(d, W, H, x, y, hw, 3, BIOM[z])]);
    }
    // drveće: šume u zelenom i u planinama, masline i čempresi uz Sredozemlje, palme na jugu
    for (let y = 3; y < H - 1; y += 3) for (let x0 = 2 + ((y / 3) & 1) * 2; x0 < W - 3; x0 += 4) {
      const x = x0 + (hash(x0, y) < .5 ? 0 : 1), i = y * W + x; if (!land[i] || zauz[i] || dL[i] < 3 || rij[i]) continue;
      const z = cls[i], e = vis[i], lat = latY[y], lon = lonX[x], f = noise(x, y, 22), r = hash(x * 3, y * 7);
      let p = z === 5 ? .72 : z === 4 ? .06 + .6 * sm(cl((f - .45) / .25)) : z === 3 ? .08 + .3 * sm(cl((f - .5) / .3)) : z === 2 ? .07 : z === 1 ? .025 : z === 6 ? .06 : 0;
      if (hash(x, y * 5) >= p || blizu(x, y, 8)) continue;
      const jug = lat < 33.8 || (lat < 35.3 && lon > 32);
      let tip = z === 6 || e > 85 || lat > 45.6 ? (r < .8 ? 'bor' : 'hrast') : z >= 4 ? (r < .82 ? 'hrast' : 'bor') : z === 3 ? (r < .4 ? 'maslina' : r < .7 ? 'hrast' : r < .85 && lat < 44.5 ? 'cempres' : 'hrast') : (r < .8 ? 'maslina' : 'hrast');
      if (jug && z >= 1 && z <= 4 && (dL[i] < 16 || r < .45)) tip = 'palma';
      const rows = tip === 'hrast' && z >= 4 && hash(x, y + 3) < .3 ? SP.hrastV : SP[tip], pal = PAL[tip], dx = rows[0].length >> 1;
      stoje.push([y, () => stavi(d, W, H, rows, x - dx, y - rows.length + 1, pal)]);
    }
    // gradići (Natural Earth): kuće po kraju svijeta, veći dobiju toranj, minaret ili kupolu; noću im svijetle prozori
    const gradovi = [];
    for (const [lat, lon, v, cc = ''] of D.mjesta || []) {
      if (v < 2 && kf < .6) continue;
      const [x, y] = naF(lat, lon); if (x < 4 || y < 6 || x >= W - 4 || y >= H - 2 || !land[y * W + x] || dL[y * W + x] < 2) continue;
      if (blizu(x, y, 10 + v * 2) || gradovi.some(g2 => (g2[0] - x) ** 2 + (g2[1] - y) ** 2 < (5 + 3 * v + 3 * g2[2]) ** 2)) continue;
      gradovi.push([x, y, v]);
      const ist = /^(TUR|ALB|SYR|EGY|LBY|TUN|JOR|PSE|LBN|BIH|KOS)$/.test(cc), rav = /^(SYR|EGY|LBY|TUN|JOR|PSE|ISR|LBN|SAU|IRQ)$/.test(cc) || lat < 33.4;
      const grc = cc === 'GRC' || cc === 'CYP', sm2 = /^(ALB|MKD|BGR|ROU|SRB|MNE|BIH|MDA|UKR|KOS)$/.test(cc);
      const vrsta = rav ? 'ravna' : grc && (lat < 38.6 || hash(x, y) < .35) ? 'bijela' : sm2 ? 'smeda' : 'crvena';
      const n = Math.max(1, [0, 2, 3, 5, 8][v] - (W < 500 && v > 2 ? 2 : 0));
      const mjesta = [[0, 0], [5, 1], [-5, 1], [2, 4], [-3, 5], [7, 5], [-7, -3], [3, -4], [-1, 9], [8, -2], [-8, 6]], kuce = [];
      for (const [dx, dy] of mjesta) {
        if (kuce.length >= n) break;
        const hx0 = x + dx, hy = y + dy; if (!naKopnu(hx0, hy - 2, 2) || blizu(hx0, hy, 9)) continue;
        const rows = vrsta === 'ravna' ? SP.kucaR : vrsta === 'bijela' ? SP.kucaB : hash(hx0, hy) < .3 && v > 1 ? SP.kucaC2 : SP.kucaC;
        kuce.push([hx0, hy, rows]);
      }
      for (const [hx0, hy, rows] of kuce) {
        const dx = rows[0].length >> 1;
        for (let j = 0; j < rows.length; j++) for (let q = 0; q < rows[0].length; q++) { const X = hx0 - dx + q, Y = hy - rows.length + 1 + j; if (X >= 0 && Y >= 0 && X < W && Y < H) zauz[Y * W + X] = 3; }
        stoje.push([hy, () => stavi(d, W, H, rows, hx0 - dx, hy - rows.length + 1, PAL[vrsta])]);
      }
      if (v >= 3 || (v === 2 && hash(x, y + 1) < .5)) {
        const [tx, ty] = kuce.length > 1 ? [kuce[1][0] + 3, kuce[1][1] - 2] : [x + 3, y - 2];
        if (naKopnu(tx, ty, 1)) {
          if (ist) stoje.push([ty, () => stavi(d, W, H, SP.minaret, tx - 1, ty - 8, PAL.minaret)]);
          else if (vrsta === 'bijela' || vrsta === 'ravna') stoje.push([ty, () => stavi(d, W, H, SP.kupola, tx - 3, ty - 5, PAL.kupola)]);
          else stoje.push([ty, () => stavi(d, W, H, SP.toranj, tx - 1, ty - 7, PAL[vrsta])]);
        }
        if (v === 4 && ist && kuce.length > 2) { const [qx, qy] = kuce[2]; if (naKopnu(qx + 4, qy - 1, 1)) stoje.push([qy + 1, () => stavi(d, W, H, SP.kupola, qx + 1, qy - 5, PAL.kupola)]); }
      }
      if (kuce.length) svj.push({ x, y: y - 2, r: 7 + v * 4, a: .32 + v * .1 });
    }
    // svjetionici, vjetrenjače i vulkani (ukrasi iz karta.json), primaknuti obali
    const U = D.ukrasi || {}, M = { svjetionici: [], vjetr: [], vulk: [] };
    const najblize = (x, y, r, uvjet) => { let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let q = -r; q <= r; q++) { const X = x + q, Y = y + j; if (X < 2 || Y < 12 || X >= W - 2 || Y >= H - 1) continue; const dd = q * q + j * j; if (dd < bd && uvjet(Y * W + X)) { bd = dd; best = [X, Y]; } } return best; };
    for (const [lat, lon] of U.svjetionici || []) {
      const p = najblize(...naF(lat, lon), 10, i => land[i] && dL[i] <= 2); if (!p || blizu(p[0], p[1], 8)) continue;
      stoje.push([p[1], () => stavi(d, W, H, SP.svjetionik, p[0] - 2, p[1] - 9, PAL.svjetionik)]); M.svjetionici.push({ x: p[0], y: p[1] - 7, f: hash(p[0], p[1]) * 6 });
    }
    for (const [lat, lon] of U.vjetrenjace || []) {
      const p = najblize(...naF(lat, lon), 8, i => land[i] && !zauz[i]); if (!p || blizu(p[0], p[1], 8)) continue;
      stoje.push([p[1], () => stavi(d, W, H, SP.mlin, p[0] - 2, p[1] - 5, PAL.mlin)]); M.vjetr.push({ x: p[0], y: p[1] - 5, f: hash(p[1], p[0]) * 3 });
    }
    for (const [lat, lon] of U.vulkani || []) {
      const [x0, y0] = naF(lat, lon), p = najblize(x0, y0, 6, i => land[i] && dL[i] > 1) || [x0, y0 + 2];
      if (p[0] < 8 || p[0] > W - 8 || p[1] < 10 || p[1] > H - 1 || blizu(p[0], p[1], 10)) continue;
      const [x, y] = p, otok = !land[y * W + x];
      stoje.push([y + 1, () => { planina(d, W, H, x, y + (otok ? 0 : 1), otok ? 4 : 7, otok ? 5 : 8, PLANINE.vul, 0, x); const kr = hx('#8a3b2a'); px(x - 1, y - (otok ? 4 : 6), kr); px(x, y - (otok ? 4 : 6), kr); px(x + 1, y - (otok ? 4 : 6), kr); }]);
      M.vulk.push({ x, y: y - (otok ? 5 : 7), f: hash(x, y) * 4 });
      svj.push({ x, y: y - (otok ? 5 : 7), r: 8, a: .55, b: 'c' });
    }
    stoje.sort((a, b) => a[0] - b[0]).forEach(s2 => s2[1]());
    // ruža vjetrova: prvo slobodno mjesto na otvorenom moru, izvan okvira s brojem, gumba za zum i kartice kraja dana
    const zab = [rel(hud.getBoundingClientRect()), rel(zum.getBoundingClientRect())]; if (!L.narrow) { const r = fin.getBoundingClientRect(); if (r.width) zab.push(rel(r)); }
    // naslikana podloga iz PixelLaba (karta.json: podloga, dan i noć): ista karta prenaslikana u stilu novih gradova, u dvostrukoj
    // razlučivosti. Ne upisuje se ovdje u fine piksele, nego se u frame() crta ravno na zaslon (oštro, u pikselima uređaja), a podloga
    // iz koda pod njom postaje prozirna. Sve ostalo (pjena, brodovi, oblaci, svjetla) crta se preko kao i prije, u istoj projekciji
    // (kf: piksela slike po jedinici, ox/oy: pomak). Gdje naslikane slike nema (vrlo uski i visoki zasloni), ostaje podloga iz koda.
    const PO = cfg.podloga && cfg.podloga.dan, POM = cfg.podloga;
    let pl = null, d0 = null;
    if (PO && POM && PO.width) {
      const s = kf / POM.kf, X0 = oxf - POM.ox * s, Y0 = oyf - POM.oy * s;
      pl = { s, X0, Y0, x0: Math.max(0, Math.ceil(X0)), y0: Math.max(0, Math.ceil(Y0)), x1: Math.min(W, Math.floor(X0 + PO.width * s)), y1: Math.min(H, Math.floor(Y0 + PO.height * s)) };
      if (pl.x1 <= pl.x0 || pl.y1 <= pl.y0) pl = null; else d0 = d.slice();
    }
    let ruza = null; const RR = 10;
    for (const [lat, lon] of D.ruza || []) {
      const [x, y] = naF(lat, lon); if (x < RR + 4 || y < RR + 4 || x > W - RR - 4 || y > H - RR - 4) continue;
      let sea = true; for (let j = -RR - 3; j <= RR + 3 && sea; j++) for (let q = -RR - 3; q <= RR + 3; q++) if (kind[(y + j) * W + x + q] !== 0 || lake[(y + j) * W + x + q]) { sea = false; break; }
      const r = [(x - RR - 3) * PX / F - 6, (y - RR - 3) * PX / F - 6, (x + RR + 3) * PX / F + 6, (y + RR + 3) * PX / F + 6];
      if (sea && !zab.some(o => hit(o, r, 0))) { ruzaF(d, W, H, x, y, RR); ruza = [(x - RR - 2) / F, (y - RR - 2) / F, (x + RR + 2) / F, (y + RR + 2) / F]; break; }
    }
    if (pl) for (let y = pl.y0; y < pl.y1; y++) for (let x = pl.x0, o = (y * W + x) * 4; x < pl.x1; x++, o += 4) if (d[o] === d0[o] && d[o + 1] === d0[o + 1] && d[o + 2] === d0[o + 2]) d[o + 3] = 0;
    d0 = null;
    const dan = platno(W, H); dan.getContext('2d').putImageData(img, 0, 0);
    // noć: ista slika, svaka boja kroz nocC (prozori i svjetla se upale); sumrak je pola puta (glatko, bez maske).
    // Računaju se tek kad zatrebaju (danju nikad).
    let noc = null, sum = null;
    const noci = () => {
      const nI = new ImageData(new Uint8ClampedArray(d), W, H), a = nI.data, sI = new ImageData(new Uint8ClampedArray(d), W, H), sa = sI.data;
      let zk = -1, zv = null;
      for (let o = 0; o < a.length; o += 4) {
        const key = (a[o] << 16) | (a[o + 1] << 8) | a[o + 2]; if (key !== zk) { zk = key; zv = NOCK.get(key) || nocC([a[o], a[o + 1], a[o + 2]]); }
        a[o] = zv[0]; a[o + 1] = zv[1]; a[o + 2] = zv[2]; sa[o] = (sa[o] + zv[0]) >> 1; sa[o + 1] = (sa[o + 1] + zv[1]) >> 1; sa[o + 2] = (sa[o + 2] + zv[2]) >> 1;
      }
      noc = platno(W, H); noc.getContext('2d').putImageData(nI, 0, 0); sum = platno(W, H); sum.getContext('2d').putImageData(sI, 0, 0);
    };
    // pjena uz obalu (dva pojasa) i odsjaji na moru: šest sličica koje se vrte
    const NV = 6, voda = [], p1 = [], p2 = [], o1 = new Uint8Array(N), odsjaji = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (kind[i] || lake[i]) continue; if (kind[i - 1] === 1 || kind[i + 1] === 1 || kind[i - W] === 1 || kind[i + W] === 1 || kind[i - 1] === 2 || kind[i + 1] === 2 || kind[i + W] === 2) { p1.push(i); o1[i] = 1; } }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (kind[i] || lake[i] || o1[i]) continue; if (o1[i - 1] || o1[i + 1] || o1[i - W] || o1[i + W]) p2.push(i); }
    for (let y = 4; y < H - 4; y += 11) for (let x = 4 + (y * 5) % 9; x < W - 4; x += 17) { const jx = x + Math.floor(hash(x, y + 3) * 8), jy = y + Math.floor(hash(y + 3, x) * 6), i = jy * W + jx; if (!kind[i] && !lake[i] && dS[i] > 5 && hash(jx, jy + 1) < .55) odsjaji.push([jx, jy, Math.floor(hash(jx + 2, jy) * NV)]); }
    let vb = null;
    const vodaK = f => {
      if (voda[f]) return voda[f];
      if (!vb) vb = new ImageData(W, H); const q = vb.data; q.fill(0);
      const set = (i, al = 255) => { const o = i * 4; q[o] = 255; q[o + 1] = 255; q[o + 2] = 255; q[o + 3] = al; };
      for (const i of p1) { const x = i % W, y = (i / W) | 0; if ((((x >> 1) + (y >> 1) * 3 + f) % 6) < 4) set(i, 235); }
      for (const i of p2) { const r = hash(i, 5); if ((f % 3 === 0 && r < .5) || (f % 3 === 1 && r < .16)) set(i, 170); }
      for (const [x, y, ph] of odsjaji) { const s2 = (f - ph + NV) % NV; if (s2 === 0 || s2 === 2) set(y * W + x); else if (s2 === 1) { set(y * W + x); set(y * W + x - 1, 200); set(y * W + x + 1, 200); set((y - 1) * W + x, 200); set((y + 1) * W + x, 200); } }
      const c = platno(W, H); c.getContext('2d').putImageData(vb, 0, 0); return voda[f] = c;
    };
    // žive stvari
    const pomorski = (pp) => { for (let i = 1; i < pp.length; i++) { const [ax, ay] = pp[i - 1], [bx, by2] = pp[i], n2 = Math.ceil(Math.hypot(bx - ax, by2 - ay) / 2); for (let q = 0; q <= n2; q++) { const X = Math.round(ax + (bx - ax) * q / n2), Y = Math.round(ay + (by2 - ay) * q / n2); if (X < 0 || Y < 0 || X >= W || Y >= H || kind[Y * W + X] === 1 || kind[Y * W + X] === 2) return false; } } return true; };
    const putanja = pp => { const cum = [0]; for (let i = 1; i < pp.length; i++) cum.push(cum[i - 1] + Math.hypot(pp[i][0] - pp[i - 1][0], pp[i][1] - pp[i - 1][1])); return { pp, cum, len: cum[cum.length - 1] }; };
    M.brodovi = (U.brodovi || []).map(r => r.map(([la, lo]) => naF(la, lo))).filter(pp => pomorski(pp)).map((pp, i) => Object.assign(putanja(pp), { v: 2.4 + hash(i, 3) * 1.4, f: hash(i, 9) * 200 }));
    M.camci = [];
    for (let cy = 20; cy < H - 10; cy += 46) for (let cx = 20 + ((cy / 46) & 1) * 30; cx < W - 10; cx += 64) for (let t = 0; t < 6; t++) {
      const x = cx + Math.floor((hash(cx + t, cy) - .5) * 40), y = cy + Math.floor((hash(cy, cx + t) - .5) * 30); if (x < 4 || y < 4 || x >= W - 4 || y >= H - 4) continue;
      const i = y * W + x; if (!kind[i] && !lake[i] && dS[i] >= 3 && dS[i] <= 8 && !blizu(x, y, 12)) { M.camci.push({ x, y, f: hash(x, y) * 5, l: hash(y, x) < .5 }); break; }
    }
    const naMoru = p => p && p[0] > 4 && p[1] > 4 && p[0] < W - 4 && p[1] < H - 4 && !kind[p[1] * W + p[0]] && !lake[p[1] * W + p[0]];
    M.kit = U.kit && naMoru(naF(...U.kit)) ? naF(...U.kit) : null;
    M.dupini = (U.dupini || []).map(p => naF(...p)).filter(naMoru).map((p, i) => ({ x: p[0], y: p[1], f: i * 1.7, l: i % 2 === 1 }));
    const kopnom = (U.karavana || []).map(p => naF(...p));
    M.karav = kopnom.length > 1 && kopnom.every(p => p[0] > 0 && p[1] > 0 && p[0] < W && p[1] < H && land[p[1] * W + p[0]]) ? putanja(kopnom) : null;
    const ps = U.pastiri && naF(...U.pastiri); M.pastiri = ps && ps[0] > 0 && ps[1] > 0 && ps[0] < W && ps[1] < H ? { x: ps[0] + 3, y: ps[1] + 4 } : null;
    const bt = U.betlehem && naF(...U.betlehem); M.betl = bt && bt[0] > 0 && bt[1] > 0 && bt[0] < W && bt[1] < H ? { x: bt[0], y: bt[1] } : null;
    const nO = Math.max(3, Math.min(7, Math.round(N / 100000)));
    M.oblaci = Array.from({ length: nO }, (_, i) => Object.assign(oblak(5 + hash(i, 2) * 4, i * 17 + 3), { x0: hash(i, 4) * (W + 120), y: Math.round((.08 + .84 * ((i + hash(i, 6) * .7) / nO)) * H), v: 1.5 + hash(i, 8) * 1.5 }));
    M.ptice = Array.from({ length: W > 500 ? 3 : 2 }, (_, i) => ({ x0: hash(i, 21) * W, y0: (.15 + .7 * hash(i, 22)) * H, dx: hash(i, 23) < .5 ? -1 : 1, n: 3 + Math.floor(hash(i, 25) * 3), v: 6 + hash(i, 26) * 3 }));
    Object.defineProperty(M, 'noc', { get() { if (!noc) noci(); return noc; } });
    Object.defineProperty(M, 'sum', { get() { if (!sum) noci(); return sum; } });
    return Object.assign(M, { W, H, dan, NV, vodaK, kind, dS, svj, ruza, pl });
  }

  /* kamera: (x, y) je središte u pikselima karte, z koliko CSS piksela ima jedan piksel karte */
  const M = () => pts.map(p => p.m);
  const okvirG = () => L.narrow ? hud.offsetHeight + 6 : 0;           // na mobitelu je okvir s brojem preko vrha karte
  const okvirD = () => L.narrow ? 0 : fin.offsetHeight + 20;         // na računalu je kartica kraja dana dolje
  function kutija(a, b) {
    const P = M(), q = [upTo(P, a).pop(), upTo(P, b).pop()];
    pts.forEach((p, i) => { if (p.km > a && p.km < b) q.push(P[i]); });
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    return [x0, y0, x1, y1];
  }
  /* kraj: današnji put i sljedeća postaja, što bliže može */
  function cilj() {
    const i = stationAt(A.sada), nx = G[i + 1], a = Math.min(A.prije, G[i].km), b = nx ? Math.max(A.sada, nx.km) : GOAL, [x0, y0, x1, y1] = kutija(a, b);
    if (L.narrow) {
      const vH = L.H - okvirG() - okvirD(), zx = (L.W - 90) / Math.max(1, x1 - x0), zy = (vH - 70) / Math.max(1, y1 - y0);
      const z = Math.max(L.PX, Math.min(L.ZF, Math.floor(Math.min(zx, zy) * 2) / 2));
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - (okvirG() - okvirD()) / 2 / z, z };
    }
    /* računalo: kartica kraja dana zauzima samo donji lijevi kut. Slobodna su dva područja: (a) iznad kartice, cijelom širinom,
       i (b) desno od kartice, cijelom visinom. Kutija puta centrira se u ono koje daje veći zum (cijeli broj); put, postaje
       i hodočasnik ne smiju ići ispod kartice, okvira s brojem ni gumba za zum. */
    const { W, H } = L, fw = fin.offsetWidth, fh = fin.offsetHeight, ok = e => [e.offsetLeft, e.offsetTop, e.offsetLeft + e.offsetWidth, e.offsetTop + e.offsetHeight];
    const fl = fin.offsetLeft - st.offsetLeft - st.clientLeft, ft = fin.offsetTop - st.offsetTop - st.clientTop;
    const zab = [ok(hud), ok(zum), [fl, ft, fl + fw, ft + fh]], hit0 = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
    const P = M(), put = [upTo(P, a).pop(), upTo(P, b).pop()], ep = upTo(P, A.sada).pop(), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    pts.forEach((p, j) => { if (p.km > a && p.km < b) put.push(P[j]); });
    const podr = [[0, 0, W, H - fh - 20], [fw + 28, 0, W, H]];
    let naj = null;
    for (const [ax0, ay0, ax1, ay1] of podr) {
      const acx = (ax0 + ax1) / 2, acy = (ay0 + ay1) / 2;
      for (let z = L.ZF - 1; z > L.PX; z--) {
        const r = Math.max(14, 5 * z), V = pogled({ x: cx - (acx - W / 2) / z, y: cy - (acy - H / 2) / z, z }), s = p => [(p[0] - V.sx) * z, (p[1] - V.sy) * z];
        const [bx0, by0] = s([x0, y0]), [bx1, by1] = s([x1, y1]), [ex, ey] = s(ep), lik = [ex - 16, ey - 46, ex + 16, ey + 6];
        if (bx0 - r < ax0 || by0 - r < ay0 || bx1 + r > ax1 || by1 + r > ay1 || lik[1] < 0) continue;
        if (zab.some(q => hit0(lik, q) || put.some(p => { const [x, y] = s(p); return hit0([x - r, y - r, x + r, y + r], q); }))) continue;
        if (!naj || z > naj.z) naj = { x: V.sx + V.sw / 2, y: V.sy + V.sh / 2, z };
        break;
      }
    }
    return naj || cijela();
  }
  const cijela = () => ({ x: L.w / 2, y: L.h / 2, z: L.PX });
  function polozaj(tau) {
    const S2 = stanje(tau);
    if (S2.leg && leti(S2.leg.v) && !S2.stoji) { const [x, y] = naLuku(luk(M(), S2.leg), S2.u); return [x, y]; }
    return upTo(M(), S2.km).pop();
  }
  const zLeta = L1 => { const q = luk(M(), L1), dx = Math.abs(q.B0[0] - q.A0[0]), dy = Math.abs(q.B0[1] - q.A0[1]) + q.h; return Math.max(L.PX, Math.min(L.ZF, (L.W - 160) / Math.max(1, dx), (L.H - okvirG() - 120) / Math.max(1, dy))); };
  function kamera(t) {
    if (RUCNO) return RUCNO;
    const C0 = cijela(), tz = T.hold + T.morph, Z = L.ZF, g0 = okvirG() / 2;
    if (t <= tz) return C0;
    const p0 = polozaj(0);
    if (t < tz + T.zoom) { const u = io((t - tz) / T.zoom), z = C0.z * Math.pow(Z / C0.z, u); return { x: C0.x + (p0[0] - C0.x) * u, y: C0.y + (p0[1] - g0 / Z - C0.y) * u, z }; }
    const tau = t - trStart(), TD = travelDur();
    if (tau <= TD) {
      // kamera malo kasni za hodočasnikom pa se kreće mekše
      let x = 0, y = 0; for (const d of [0, 110, 220, 330]) { const p = polozaj(Math.max(0, tau - d)); x += p[0]; y += p[1]; }
      let z = Z; const S2 = stanje(tau);
      if (S2.leg && leti(S2.leg.v) && !S2.stoji) z = Z * Math.pow(zLeta(S2.leg) / Z, Math.sin(Math.PI * S2.u) ** .5);
      return { x: x / 4, y: y / 4 - g0 / z, z };
    }
    const E = cilj(), pk = polozaj(TD), u = io(cl((tau - TD) / T.van));
    return { x: pk[0] + (E.x - pk[0]) * u, y: pk[1] - g0 / Z + (E.y - pk[1] + g0 / Z) * u, z: Z * Math.pow(E.z / Z, u) };
  }
  function pogled(c) {
    const z = Math.max(L.PX, Math.min(L.ZMAX, c.z)), sw = L.W / z, sh = L.H / z;
    const sx = sw >= L.w ? (L.w - sw) / 2 : Math.max(0, Math.min(L.w - sw, c.x - sw / 2)), sy = sh >= L.h ? (L.h - sh) / 2 : Math.max(0, Math.min(L.h - sh, c.y - sh / 2));
    return { sx, sy, z, sw, sh };
  }
  const norm = c => { const V = pogled(c); return { x: V.sx + V.sw / 2, y: V.sy + V.sh / 2, z: V.z }; };
  const naZaslon = (V, x, y) => [(x - V.sx) * V.z, (y - V.sy) * V.z];
  const sredina = (V, p) => naZaslon(V, Math.round(p[0]) + .5, Math.round(p[1]) + .5);

  /* natpisi: svaki okvir, redom važnosti, svaki na prvo slobodno mjesto oko svoje točke na zaslonu (ako je smjer slobodan, ostaje isti) */
  const rel = r => { const s = st.getBoundingClientRect(); return [r.left - s.left, r.top - s.top, r.right - s.left, r.bottom - s.top]; };
  const hit = (a, b, m) => a[0] < b[2] + m && b[0] < a[2] + m && a[1] < b[3] + m && b[1] < a[3] + m;
  function rectFor(d, x, y, w, h, gp) {
    let l, t;
    if (d === 'n') { l = x - w / 2; t = y - gp - h; } else if (d === 's') { l = x - w / 2; t = y + gp; } else if (d === 'e') { l = x + gp; t = y - h / 2; } else if (d === 'w') { l = x - gp - w; t = y - h / 2; }
    else { const e = d[1] === 'e', n = d[0] === 'n'; l = e ? x + gp * .7 : x - gp * .7 - w; t = n ? y - gp * .7 - h : y + gp * .7; }
    return [Math.round(l), Math.round(t), Math.round(l + w), Math.round(t + h)];
  }
  const VEL = [];
  /* puni natpis: Rim, Jeruzalem, stalne postaje, kraj dana i sljedeća, postaja do koje hodočasnik upravo stiže,
     a na kraju vožnje i sve postaje prijeđene danas. Mjesto se dijeli redom važnosti: 3 = stalne postaje, kraj dana
     i postaja kod koje je hodočasnik; 2 = Rim, Jeruzalem i sljedeće postaje; 1 = ostale postaje prijeđene danas */
  const vaz = i => {
    const now = stationAt(A.sada), c = G[i];
    if (c.stalno || i === now || i === curSt) return 3;
    if (i === 0 || i === G.length - 1 || i === now + 1 || i === curSt + 1) return 2;
    return KRAJ && c.km > A.prije && c.km <= A.sada ? 1 : 0;
  };
  const must = i => vaz(i) > 0;
  function mjeri() {
    labs.forEach((b, i) => { b.classList.toggle('mal', !must(i)); VEL[i] = [b.offsetWidth, b.offsetHeight]; });
    mora.forEach(m => { m.w = m.e.offsetWidth; m.h = m.e.offsetHeight; });
  }
  function natpisi(V, vidljivo, vozRect, finOn, Vz) {
    const { W, H } = L, hard = [rel(hud.getBoundingClientRect()), rel(zum.getBoundingClientRect())], obst = [], tn = performance.now();
    if (finOn && !L.narrow) hard.push(rel(fin.getBoundingClientRect()));
    if (vozRect) hard.push(vozRect);   // natpis nikad ne prekriva hodočasnika ni vozilo
    if (L.ruza) { const [a, b] = naZaslon(V, L.ruza[0], L.ruza[1]), [c, d] = naZaslon(V, L.ruza[2], L.ruza[3]); obst.push([a, b, c, d]); }
    const pos = G.map(c => sredina(V, pts[c.idx].m)), rad1 = i => (i === 0 || i === G.length - 1 ? 5.5 : 4.5) * V.z;
    pos.forEach(([x, y], i) => { if (ZB[i]) obst.push(ZB[i]); else { const r = rad1(i); obst.push([x - r, y - r - (i === G.length - 1 ? 4 * V.z : 0), x + r, y + r]); } });
    // natpis uz znamenitost: oko njezina okvira (sa strane uz donji dio, gore iznad vrha, dolje ispod točke)
    const uz = (i, d, x, y, w, h, gp) => { const B = ZB[i]; if (!B) return rectFor(d, x, y, w, h, gp); const g2 = 4, cx = (B[0] + B[2]) / 2, cy = B[3] - (B[3] - B[1]) * .3; let l, t;
      if (d === 'n') { l = cx - w / 2; t = B[1] - g2 - h; } else if (d === 's') { l = cx - w / 2; t = B[3] + g2; } else if (d === 'e') { l = B[2] + g2; t = cy - h / 2; } else if (d === 'w') { l = B[0] - g2 - w; t = cy - h / 2; }
      else { const e = d[1] === 'e', nn = d[0] === 'n'; l = e ? B[2] + g2 : B[0] - g2 - w; t = nn ? B[1] + (B[3] - B[1]) * .2 - h : B[3] - h * .35; }
      return [Math.round(l), Math.round(t), Math.round(l + w), Math.round(t + h)]; };
    const road = []; for (let i = 0; i < pts.length; i++) { const [x, y] = sredina(V, pts[i].m); if (x > -30 && y > -30 && x < W + 30 && y < H + 30) road.push([x - V.z, y - V.z, x + V.z, y + V.z]); }
    const inb = r => r[0] >= 4 && r[1] >= 4 && r[2] <= W - 4 && r[3] <= H - 4;
    // skriveni natpis pojavi se tek kad je točka 20 px unutar kadra (osim uz rub same karte), da ne trepće dok kamera klizi uz njega
    const ru = 20, uL = V.sx > 0 ? ru : 0, uR = V.sx + V.sw < L.w ? ru : 0, uT = V.sy > 0 ? ru : 0, uB = V.sy + V.sh < L.h ? ru : 0;
    // dok kamera zumira na mjesto polaska (Vz je kadar na kraju zuma), novi natpisi pale se samo za postaje koje ostaju u kadru
    // (stalne postaje uvijek imaju natpis)
    const ostaje = (p, c) => { if (!Vz || c.stalno) return true; const x = (p[0] - Vz.sx) * Vz.z, y = (p[1] - Vz.sy) * Vz.z; return x > ru && y > ru && x < W - ru && y < H - ru; };
    // redom važnosti; unutar iste važnosti prvo postaje s podnaslovom (Split, Rijeka): najveći su i uvijek moraju stati
    const VZ = G.map((c, i) => vaz(i)), rang = i => VZ[i] * 2 + (G[i].pod ? 1 : 0), order = G.map((c, i) => i).sort((a, b) => (rang(b) - rang(a)) || a - b);
    for (const i of order) {
      const b = labs[i], [lw, lh] = VEL[i] || [b.offsetWidth, b.offsetHeight], [x, y] = pos[i], gp = rad1(i) + 4, mi = VZ[i] > 0, pref = G[i].o || 'e';
      let best = null;
      if (vidljivo && x > 0 && y > 0 && x < W && y < H && (b.classList.contains('on') || (x > uL && y > uT && x < W - uR && y < H - uB && ostaje(pts[G[i].idx].m, G[i])))) {
        const dirs = [b.dataset.d, pref, 'e', 'w', 'n', 's', 'ne', 'nw', 'se', 'sw'];
        // 1. ne prekriva ništa, 2. smije preko puta, 3. važni smiju preko točaka, ali nikad preko drugog natpisa; 4. važni se uguraju u okvir
        for (const lvl of [0, 1, 2]) {
          if (lvl === 2 && !mi) break;
          for (const d of dirs) { if (!d) continue; const r = uz(i, d, x, y, lw, lh, gp); if (inb(r) && !hard.some(o => hit(o, r, 1)) && (lvl === 2 || !obst.some(o => hit(o, r, 1))) && !(lvl === 0 && road.some(o => hit(o, r, 0)))) { best = [d, r]; break; } }
          if (best) break;
        }
        // ugurani natpis smije se samo malo odmaknuti, inače bi izgledao kao natpis susjedne postaje
        if (!best && mi) { const r = uz(i, pref, x, y, lw, lh, gp), dx = Math.max(4 - r[0], 0) - Math.max(r[2] - (W - 4), 0), dy = Math.max(4 - r[1], 0) - Math.max(r[3] - (H - 4), 0), r2 = [r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy]; if (Math.abs(dx) <= gp + 10 && Math.abs(dy) <= 18 && !hard.some(o => hit(o, r2, 1))) best = ['', r2]; }
      }
      // histereza: vidljiv natpis bez mjesta ostaje još 300 ms u zadnjem smjeru (prati kameru), pa tek onda nestane;
      // stalna postaja ostaje dok joj je točka u kadru
      let drzi = false;
      if (best) b._bez = null;
      else if (b.classList.contains('on') && vidljivo && x > 0 && y > 0 && x < W && y < H) {
        if (b._bez == null) b._bez = tn;
        if (tn - b._bez < 300 || G[i].stalno) {
          const d = b.dataset.d, o = b._off;
          best = [d, d ? uz(i, d, x, y, lw, lh, gp) : o ? [x + o[0], y + o[1], x + o[0] + lw, y + o[1] + lh] : uz(i, pref, x, y, lw, lh, gp)]; drzi = true;
        } else b._bez = null;
      } else b._bez = null;
      b.dataset.ok = best ? '1' : '';
      if (best) { if (!drzi) { b.dataset.d = best[0]; b._off = [best[1][0] - x, best[1][1] - y]; } b.style.left = best[1][0] + 'px'; b.style.top = best[1][1] + 'px'; hard.push(best[1]); }
      if (b.classList.contains('on') !== !!best) {
        b.classList.toggle('on', !!best);
        if (best) b.classList.toggle('bezpop', tn - b._skriven < 400);   // tek nakratko skriven: bez skoka iz pola veličine
        else b._skriven = tn;
      }
    }
    // ime mora stoji samo na otvorenoj vodi, dalje od obale, malo pomaknuto ako treba
    const duboko = r => { const MP = L.M, F = L.F; for (let yy = r[1]; yy <= r[3]; yy += 4) for (let xx = r[0]; xx <= r[2]; xx += 4) { const lx = Math.floor((V.sx + xx / V.z) * F), ly = Math.floor((V.sy + yy / V.z) * F); if (lx < 0 || ly < 0 || lx >= MP.W || ly >= MP.H) return false; const i = ly * MP.W + lx; if (MP.kind[i] !== 0 || MP.dS[i] < 4 * F) return false; } return true; };
    for (const m of mora) {
      let ok = false;
      if (vidljivo) {
        const [x0, y0] = naZaslon(V, L.ox + m.p[0] * L.k, L.oy + m.p[1] * L.k);
        for (const [dx, dy] of [[0, 0], [0, -14], [0, 14], [-26, 0], [26, 0], [-26, -14], [26, 14], [-26, 14], [26, -14]]) {
          const x = Math.round(x0 + dx), y = Math.round(y0 + dy), r = [x - m.w / 2, y - m.h / 2, x + m.w / 2, y + m.h / 2];
          if (r[0] >= 6 && r[1] >= 6 && r[2] <= W - 6 && r[3] <= H - 6 && !hard.some(o => hit(o, r, 4)) && !obst.some(o => hit(o, r, 4)) && !road.some(o => hit(o, r, 2)) && duboko(r)) { ok = true; m.e.style.left = x + 'px'; m.e.style.top = y + 'px'; hard.push(r); break; }
        }
      }
      if (m.e.classList.contains('on') !== ok) m.e.classList.toggle('on', ok);
    }
  }
  function pokazi(i, tocka) {
    const c = G[i], b = labs[i];
    bub.textContent = ''; bub.append(el('b', null, c.n), el('span', 'ref', `${fmt(c.km)} km${c.pod ? ' · ' + c.pod : ''}`), el('p', null, c.t || ''));
    if (c.sala) bub.append(el('p', 'kjoke', c.sala));
    bub.hidden = false;
    const V = L.V || pogled(kamera(last)), r = tocka || !b.dataset.ok ? (ZB[i] || (([x, y]) => [x - 8, y - 8, x + 8, y + 8])(sredina(V, pts[c.idx].m))) : rel(b.getBoundingClientRect()), bw = bub.offsetWidth, bh = bub.offsetHeight;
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
  /* let: luk od mjesta polijetanja do mjesta slijetanja, visina raste s duljinom leta */
  const luk = (P, L1) => { const A0 = upTo(P, L1.a).pop(), B0 = upTo(P, L1.b).pop(), d = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]); return { A0, B0, h: Math.min(30, 6 + d * .3) }; };
  const naLuku = (q, u) => { const k2 = sm(u); return [q.A0[0] + (q.B0[0] - q.A0[0]) * k2, q.A0[1] + (q.B0[1] - q.A0[1]) * k2, Math.sin(Math.PI * u) * q.h]; };

  /* put na zaslonu, glatke crte bez piksela (Prinz, 13. 12.): prijeđeno je zlatna pruga s tamnim obrubom, preletjeno zlatne točke,
     a ostatak isprekidana staza (more: bijela pjena), koja se pojavi dok se traka savija u kartu. Letovi su tanki svijetli luk. */
  function routeV(V, P, cur, m, letovi, ns, tau) {
    const dpr = L.dpr, z = V.z * dpr, S = p => [(p[0] - V.sx) * z, (p[1] - V.sy) * z];
    const zrak = km => letovi.some(([a, b]) => km > a + 1e-6 && km <= b + 1e-6);
    const put = { gold: new Path2D(), zrak: new Path2D(), kopno: new Path2D(), more: new Path2D() };
    const zadnje = {};
    const dodaj = (k, a, b) => { const p = put[k]; if (zadnje[k] !== a.join()) p.moveTo(a[0], a[1]); p.lineTo(b[0], b[1]); zadnje[k] = b.join(); };
    for (let i = 1; i < pts.length; i++) {
      const ka = pts[i - 1].km, kb = pts[i].km, A0 = S(P[i - 1]), B0 = S(P[i]), sea = pts[i].sea;
      const vrsta = km => km <= cur + 1e-6 ? (zrak(km) ? 'zrak' : 'gold') : sea ? 'more' : 'kopno';
      if (cur > ka && cur < kb) {   // dionica presječena na mjestu hodočasnika
        const u = (cur - ka) / ((kb - ka) || 1), C = [A0[0] + (B0[0] - A0[0]) * u, A0[1] + (B0[1] - A0[1]) * u];
        dodaj(vrsta(cur), A0, C); dodaj(sea ? 'more' : 'kopno', C, B0);
      } else dodaj(vrsta(kb), A0, B0);
    }
    const cz = Math.max(2.2, Math.min(4.6, V.z * .85)) * (m < .5 ? 1.6 : 1), w = cz * dpr;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.imageSmoothingEnabled = true;
    // ostatak puta: isprekidano, pojavljuje se sa savijanjem trake
    g.globalAlpha = Math.min(1, m * 1.2);
    g.setLineDash([4.5 * dpr, 5 * dpr]); g.lineWidth = 2.1 * dpr;
    g.strokeStyle = 'rgba(31,23,36,.45)'; g.lineWidth = 3.6 * dpr; g.stroke(put.kopno); g.stroke(put.more);
    g.lineWidth = 2.1 * dpr; g.strokeStyle = ns > 4 ? '#d8cba6' : '#ead7ad'; g.stroke(put.kopno); g.strokeStyle = K.foam; g.stroke(put.more);
    g.globalAlpha = 1; g.setLineDash([]);
    // prijeđeno: tamni obrub, zlato, tanki svjetliji sjaj po sredini
    g.strokeStyle = K.ink; g.lineWidth = w + 2.6 * dpr; g.stroke(put.gold);
    g.strokeStyle = K.gold; g.lineWidth = w; g.stroke(put.gold);
    g.strokeStyle = 'rgba(255,233,160,.75)'; g.lineWidth = Math.max(1, w * .32); g.stroke(put.gold);
    // preletjeno: zlatne točke
    g.setLineDash([.1, 5.5 * dpr]); g.strokeStyle = K.ink; g.lineWidth = 4.4 * dpr; g.stroke(put.zrak); g.strokeStyle = K.gold; g.lineWidth = 3 * dpr; g.stroke(put.zrak);
    // letovi: svijetli isprekidani luk sa sjenom (završeni prigušeni)
    for (const L1 of TEMPO ? TEMPO.legs : []) {
      if (!leti(L1.v) || L1.t0 > tau) continue;
      const q = luk(P, L1), do_ = Math.min(1, (tau - L1.t0) / (L1.d || 1)), lp = new Path2D(), sj = new Path2D();
      for (let u = 0, j = 0; u <= do_ + 1e-9; u += .01, j++) { const [x, y, a] = naLuku(q, Math.min(u, do_)); const [X, Y] = S([x, y - a]); const [, Y2] = S([x, y]); (j ? lp.lineTo : lp.moveTo).call(lp, X, Y); (j ? sj.lineTo : sj.moveTo).call(sj, X, Y + (Y2 - Y) * .15 + 3 * dpr); }
      g.globalAlpha = L1.t1 <= tau ? .55 : .95; g.setLineDash([3 * dpr, 4 * dpr]);
      g.strokeStyle = 'rgba(31,23,36,.28)'; g.lineWidth = 2 * dpr; g.stroke(sj);
      g.strokeStyle = K.cream; g.lineWidth = 1.8 * dpr; g.stroke(lp);
    }
    g.restore();
  }
  /* postaja: kapelica sa zvonikom ili bazilika s kupolom (Rim, Jeruzalem); prijeđene su zlatne, a kad hodočasnik stigne, zasvjetluca */
  function marker(p, on, i, iskra, ns) {
    const F = L.F, x = Math.round(p[0] * F), y = Math.round(p[1] * F), big = i === 0 || i === G.length - 1;
    const pal = { k: K.ink, c: K.ink, x: on ? K.gold : big ? K.dome : K.roof, X: on ? '#ffd36a' : big ? '#d3e1ec' : '#e0574a', w: K.cream, W: '#ffffff', n: '#46506e', d: '#6b4a2a' };
    if (big) wg.drawImage(spr('baz' + (on ? 1 : 0), SP.bazilika, pal, ns), x - 8, y - 12);
    else wg.drawImage(spr('crk' + (on ? 1 : 0), SP.crkva, pal, ns), x - 6, y - 10);
    if (iskra != null) {
      const f = iskra % 2, dd = big ? 1.3 : 1;
      wg.fillStyle = f ? K.cream : K.gold;
      for (const [dx, dy] of f ? [[-10, -12], [10, -12], [-12, 2], [12, 2]] : [[0, -18], [-14, -6], [14, -6], [0, 6]]) { const X = Math.round(x + dx * dd), Y = Math.round(y + dy * dd); wg.fillRect(X, Y, 2, 2); if (!f) { wg.fillRect(X - 1, Y, 1, 2); wg.fillRect(X + 2, Y, 1, 2); } }
    }
  }

  /* znamenitosti postaja: isti crtež kao grad u igri (cfg.znamenitost, Scena.znamenitost), izrezan oko glavne građevine
     (zn u karta.json: x, y, širina, visina u pikselima scene, po želji i mjerilo) i glatko obrubljen kao vozila (Scale2x, tanki obris).
     Crtaju se preko karte u pikselima zaslona, dnom na točki postaje, i rastu s kamerom. Iscrtavaju se postupno (oko 8 ms po kadru)
     u nekoliko veličina; dok nisu gotove, stoji pikselna kapelica. Na početku iskoče iz tla, kod dolaska poskoče, noću im svijetle prozori. */
  /* Žetoni: ako postaja u karta.json ima zeton (slika iz PixelLaba: građevina na okruglom podnožju), crta se on umjesto izreza.
     Dno žetona stoji na točki postaje. Noću je žeton svjetlo na karti: samo malo zatamnjen mjesečinom, s upaljenim prozorima
     i toplim sjajem oko sebe (svjetla()), da se gradovi vide i u mraku. */
  const x0h = (i, W0) => (i % W0) >> 1;
  const zeton = img => {
    const W0 = img.width, H0 = img.height, c = platno(W0, H0), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const id = x.getImageData(0, 0, W0, H0), a = id.data; let dno = 0;
    for (let o = 3, i = 0; o < a.length; o += 4, i++) if (a[o] > 40) dno = Math.max(dno, (i / W0) | 0);
    // prozori: tamni pikseli usred svijetlog zida (lijevo i desno ili gore i dolje), noću upola upaljeni
    const Lm = o => .3 * a[o] + .59 * a[o + 1] + .11 * a[o + 2], zid = o => a[o + 3] > 200 && Lm(o) > 135 && !(a[o + 1] > a[o] + 12 && a[o + 1] > a[o + 2]);
    const pro = new Uint8Array(W0 * H0);
    for (let y = 2; y < H0 - 2; y++) for (let x = 2; x < W0 - 2; x++) {
      const i = y * W0 + x, o = i * 4; if (a[o + 3] < 200 || Lm(o) > 85) continue;
      const lr = (zid(o - 4) || zid(o - 8)) && (zid(o + 4) || zid(o + 8)), ud = (zid(o - W0 * 4) || zid(o - W0 * 8)) && (zid(o + W0 * 4) || zid(o + W0 * 8));
      if ((lr || ud) && hash(x >> 1, y >> 1) < .8) pro[i] = 1;
    }
    for (let o = 0, i = 0; o < a.length; o += 4, i++) {
      if (!a[o + 3]) continue;
      if (pro[i]) { const t = hash(x0h(i, W0), i) < .5; a[o] = 255; a[o + 1] = t ? 211 : 190; a[o + 2] = t ? 106 : 92; continue; }
      const d0 = [a[o], a[o + 1], a[o + 2]], v = mixC(d0, nocC(d0), .4); a[o] = v[0]; a[o + 1] = v[1]; a[o + 2] = v[2];
    }
    const n = platno(W0, H0); n.getContext('2d').putImageData(id, 0, 0);
    return { dan: c, noc: n, D: 1, M: 0, w: W0, h: dno + 1, sv: 0, tok: true };
  };
  const ZN = G.map(c => {
    const t = c.zeton && cfg.zetoni && cfg.zetoni[c.n];
    if (t && t.width) { let lv = null; try { lv = zeton(t); } catch (e) { lv = null; } if (lv) return { tok: lv, s: Math.sqrt(15400 / (t.width * t.height)) * 1.3 * (c.zeton_m || 1), lv: {}, dol: -1e9, igra: -1 }; }
    const r = c.zn; if (!r || !cfg.znamenitost) return null; return { r: r.slice(0, 4), s: Math.min(1.15, Math.sqrt(15400 / (r[2] * r[3]))) * (r[4] || 1), lv: {}, dol: -1e9, igra: -1 };
  });
  // dodatni žetoni bez postaje (karta.json: dodatni_zetoni), npr. La Verna uz Asiz: iskoče s postajom uz koju stoje
  const ZX = (D.dodatni_zetoni || []).map(z => {
    const t = cfg.zetoni && cfg.zetoni[z.n]; if (!t || !t.width) return null;
    let tok = null; try { tok = zeton(t); } catch (e) { return null; }
    const uz = Math.max(0, G.findIndex(c => c.n === z.uz));
    return { b: proj(z.lat, z.lon), tok, s: Math.sqrt(15400 / (t.width * t.height)) * 1.3 * (z.m || 1), uz };
  }).filter(Boolean);
  /* pokretne slike iz PixelLaba: list sličica u jednom redu (kvadratne sličice), dnevne i noćne (mjesečina kao na karti) */
  const LIST = {};
  const list = k => {
    if (k in LIST) return LIST[k];
    const im = cfg.sprajtovi && cfg.sprajtovi[k]; if (!im || !im.width) return LIST[k] = null;
    const S = im.height, n = Math.max(1, Math.round(im.width / S)), dan = [], noc = [];
    for (let f = 0; f < n; f++) {
      const c = platno(S, S), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, f * S, 0, S, S, 0, 0, S, S); dan.push(c);
      const id = x.getImageData(0, 0, S, S), a = id.data;
      for (let o = 0; o < a.length; o += 4) { if (!a[o + 3]) continue; const v = nocC([a[o], a[o + 1], a[o + 2]]); a[o] = v[0]; a[o + 1] = v[1]; a[o + 2] = v[2]; }
      const m = platno(S, S); m.getContext('2d').putImageData(id, 0, 0); noc.push(m);
    }
    return LIST[k] = { S, n, dan, noc };
  };
  // jedna sličica u pikselima zaslona: (x, y) je sredina dna u CSS pikselima, vel je visina u CSS pikselima
  const sprajt = (k, f, x, y, vel, n, lijevo, alfa = 1) => {
    const Lp = list(k); if (!Lp) return false;
    const dpr = L.dpr, fr = ((f % Lp.n) + Lp.n) % Lp.n, w = vel * dpr, X = x * dpr, Y = y * dpr;
    if (X + w < 0 || X - w > cv.width || Y < 0 || Y - w > cv.height) return true;
    g.save(); g.globalAlpha = alfa; g.imageSmoothingEnabled = w < Lp.S * .98; g.imageSmoothingQuality = 'high';
    g.translate(X, Y - w); if (lijevo) { g.scale(-1, 1); g.translate(-w / 2, 0); } else g.translate(-w / 2, 0);
    g.drawImage(Lp.dan[fr], 0, 0, w, w);
    if (n > 0) { g.globalAlpha = alfa * n; g.drawImage(Lp.noc[fr], 0, 0, w, w); }
    g.restore(); return true;
  };
  const ZR = [.45, .7, 1.05, 1.6, 2.4, 3.4], ZQ = [];
  let IGRA = 0, ZB = [];
  const zRazina = q => ZR.find(v => v >= q * .92) || ZR[ZR.length - 1];
  function zIscrtaj(i, D0) {
    const Z = ZN[i]; let o = null;
    try { o = cfg.znamenitost(G[i].n, Z.r, D0); } catch (e) { o = null; }
    if (!o || !o.c) { Z.lv[D0] = false; return; }
    // noć: ista slika u sjeni mjesečine, a prozori iz igre se upale
    const n = platno(o.c.width, o.c.height), x = n.getContext('2d');
    x.drawImage(o.c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(14,22,62,.55)'; x.fillRect(0, 0, n.width, n.height);
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#ffd36a';
    for (const [wx, wy, ww, wh] of o.svjetla || []) x.fillRect(wx * o.D, wy * o.D, Math.max(1, ww * o.D), Math.max(1, wh * o.D));
    Z.lv[D0] = { dan: o.c, noc: n, D: o.D, M: o.M, w: o.w, h: o.h, sv: (o.svjetla || []).length };
  }
  function zSlika(i, q) {
    const Z = ZN[i]; if (!Z) return null;
    if (Z.tok) return Z.tok;
    const D0 = zRazina(q);
    if (Z.lv[D0] == null && !ZQ.some(t => t[0] === i && t[1] === D0)) ZQ.push([i, D0]);
    if (Z.lv[D0]) return Z.lv[D0];
    let best = null; for (const k of ZR) { const v = Z.lv[k]; if (v && (!best || Math.abs(k - D0) < Math.abs(best.D - D0))) best = v; }
    return best;
  }
  // prije prve vožnje: znamenitosti za cijelu kartu (dok traka napretka još stoji), da kasnije iskaču bez zastoja
  // veličina: na cijeloj karti male (CSS piksela po pikselu scene), a s kamerom rastu kao i karta, do gornje granice
  const zVel = z => Math.min(L.narrow ? .9 : 1.15, (L.narrow ? .17 : .26) * z / L.PX);
  function zPripremi() { G.forEach((c, i) => { const Z = ZN[i]; if (!Z || Z.tok) return; const D0 = zRazina(zVel(L.PX) * Z.s * L.dpr); if (Z.lv[D0] == null) zIscrtaj(i, D0); }); }
  const odskok = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
  /* sve znamenitosti u kadru, odozgo prema dolje (južnije ispred); vraća okvire u CSS pikselima za natpise i dodir */
  function zgrade(V, P, t, now, n, cur, kraj, tau) {
    const dpr = L.dpr, kc = zVel(V.z), red = [], ZB2 = [];
    G.forEach((c, i) => {
      const Z = ZN[i]; if (!Z) return;
      const p = P[c.idx], X = (p[0] - V.sx) * V.z, Y = (p[1] - V.sy) * V.z, q = kc * Z.s * dpr;
      const img = zSlika(i, q); if (!img) return;
      // iskakanje nakon što se karta složi (redom od Rima), poskok kod dolaska
      const pop = t >= endT() ? 1 : odskok(cl((t - T.hold - T.morph * .55 - i * 45) / 380));
      if (!kraj && tau > 0 && cur >= c.km - 1e-6 && c.km > A.prije + 1e-6 && Z.igra !== IGRA) { Z.igra = IGRA; Z.dol = now; }
      const u = (now - Z.dol) / 700, skok = u >= 0 && u < 1 ? Math.sin(Math.PI * u) * (1 - u * .5) * 9 : 0;
      const sc = q * pop, w = img.dan.width * sc / img.D, h = img.dan.height * sc / img.D, ax = (img.M + img.w / 2) * sc, ay = (img.M + img.h) * sc;
      const bx = X * dpr - ax, byy = Y * dpr - ay - skok * dpr;
      ZB2[i] = [(bx + img.M * sc) / dpr, (byy + img.M * sc) / dpr, (bx + w - img.M * sc) / dpr, Y + 2];
      if (pop <= .01 || bx > cv.width || byy > cv.height || bx + w < 0 || byy + h < 0) return;
      red.push([Y, img, bx, byy, w, h, c.km <= cur + 1e-6, i]);
    });
    for (const z of ZX) {
      const X = (L.ox + z.b[0] * L.k - V.sx) * V.z, Y = (L.oy + z.b[1] * L.k - V.sy) * V.z, img = z.tok;
      const pop = t >= endT() ? 1 : odskok(cl((t - T.hold - T.morph - z.uz * 45) / 380)), sc = kc * z.s * dpr * pop;
      const w = img.dan.width * sc, h = img.dan.height * sc, bx = X * dpr - img.w / 2 * sc, byy = Y * dpr - img.h * sc;
      if (pop <= .01 || bx > cv.width || byy > cv.height || bx + w < 0 || byy + h < 0) continue;
      red.push([Y, img, bx, byy, w, h, false, -1]);
    }
    red.sort((a, b) => a[0] - b[0]);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    for (const [, img, x, y, w, h, on, i] of red) {
      // točka postaje na dnu: zlatna kad je prijeđena
      const [px, py] = [(x + (img.M + img.w / 2) * w / (img.dan.width / img.D)) , y + (img.M + img.h) * h / (img.dan.height / img.D)];
      g.globalAlpha = 1; g.fillStyle = 'rgba(31,23,36,.28)'; g.beginPath();
      if (img.tok) g.ellipse(px, py - h * .03, w * .42, Math.max(2, h * .06), 0, 0, Math.PI * 2); else g.ellipse(px, py, w * .36, Math.max(2, h * .035), 0, 0, Math.PI * 2);
      g.fill();
      // žeton je pikselna slika: kad je velik (bar jedan piksel zaslona po pikselu slike), crta se oštro
      g.imageSmoothingEnabled = !(img.tok && w >= img.dan.width * .98);
      g.drawImage(img.dan, x, y, w, h);
      if (n > 0) { g.globalAlpha = n; g.drawImage(img.noc, x, y, w, h); g.globalAlpha = 1; }
      const r0 = Math.max(3, 3.2 * dpr); if (i < 0) continue;
      g.beginPath(); g.arc(px, py, r0, 0, Math.PI * 2); g.fillStyle = on ? K.gold : K.cream; g.fill(); g.lineWidth = Math.max(1, dpr * 1.2); g.strokeStyle = K.ink; g.stroke();
    }
    // iskre oko znamenitosti do koje je hodočasnik upravo stigao
    for (const [, img, x, y, w, h, on, i] of red) {
      if (i < 0) continue;
      const Z = ZN[i], ug = (now - Z.dol) / 2600;
      if (img.tok && list('golub') && ug >= 0 && ug < 1) {
        // tri golubice uzlete s krova žetona, svaka na svoju stranu, i nestanu u visini
        for (let j = 0; j < 3; j++) {
          const v = cl((ug - j * .12) / .76); if (v <= 0 || v >= 1) continue;
          const sm2 = (j - 1) * .9 + .15, gx = (x + w * (.5 + sm2 * .22 * v)) / dpr + sm2 * 26 * v * v, gy = (y + h * .35) / dpr - 70 * v - 18 * Math.sin(Math.PI * v);
          sprajt('golub', Math.floor(now / 70) + j * 3, gx, gy, Math.max(12, w / dpr * .42), n, sm2 < 0, v < .8 ? 1 : (1 - v) / .2);
        }
        continue;
      }
      const c = G[i]; if (kraj || tau <= 0 || !(c.km > A.prije + 1e-6 && cur >= c.km && cur - c.km < 12)) continue;
      const f = Math.floor(t / 140) % 2, zv = (cx, cy, r) => { g.beginPath(); g.moveTo(cx, cy - r); g.quadraticCurveTo(cx, cy, cx + r, cy); g.quadraticCurveTo(cx, cy, cx, cy + r); g.quadraticCurveTo(cx, cy, cx - r, cy); g.quadraticCurveTo(cx, cy, cx, cy - r); g.fill(); };
      g.fillStyle = f ? K.cream : K.gold; const r = Math.max(4, w * .07);
      for (const [a, b2] of f ? [[.08, .2], [.92, .25], [.02, .75], [.98, .7]] : [[.5, -.02], [.15, .45], [.85, .45], [.5, .95]]) zv(x + w * a, y + h * b2, r);
    }
    g.globalAlpha = 1; ZB = ZB2;
    // iscrtaj sljedeće znamenitosti (do oko 8 ms po kadru)
    const t0 = performance.now(); while (ZQ.length && (performance.now() - t0 < 8)) { const [i, D0] = ZQ.shift(); if (ZN[i].lv[D0] == null) zIscrtaj(i, D0); }
  }

  /* vozilo iz igre (Scena.thumb, s hodočasnikom i Isusom za volanom), okrenuto prema smjeru vožnje */
  const VCACHE = {};
  // f: sličica vozila (kotači, pedale, noge magarca, rotor, elisa), kao u igri
  const vozilo = (v, f = 0) => { const k = v + f; if (!(k in VCACHE)) { try { VCACHE[k] = cfg.vozilo ? cfg.vozilo(v, L.cs, f) : null; } catch (e) { VCACHE[k] = null; } } const c = VCACHE[k]; return c && c.width ? c : (f ? vozilo(v, 0) : null); };
  // lik i vozilo idu po pikselima zaslona (ne po CSS pikselima), da se miču glatko i na mobitelu
  const crtajLk = (W, H, s, x, y) => { const dpr = L.dpr; x = Math.round(x * dpr) / dpr; y = Math.round(y * dpr) / dpr; if (lk.width !== W * s || lk.height !== H * s) { lk.width = W * s; lk.height = H * s; lk.style.width = W * s / dpr + 'px'; lk.style.height = H * s / dpr + 'px'; } lk.style.visibility = 'visible'; lk.style.transform = `translate(${x}px,${y}px)`; return [x, y, x + W * s / dpr, y + H * s / dpr]; };
  function crtajVozilo(c, sx, sy, lijevo, poskok) {
    const dpr = L.dpr, s = c.__predZ ? 1 : Math.max(1, Math.round(dpr * L.cs)), W = c.width, H = c.height;
    const r = crtajLk(W, H, s, sx - W * s / dpr / 2, sy - H * s / dpr - (poskok || 0));
    gl.imageSmoothingEnabled = false; gl.clearRect(0, 0, lk.width, lk.height); gl.save();
    if (lijevo) { gl.translate(lk.width, 0); gl.scale(-1, 1); }
    gl.drawImage(c, 0, 0, W, H, 0, 0, W * s, H * s); gl.restore();
    return r;
  }
  /* igračev lik: hoda udesno ili ulijevo, a na kraju maše sprijeda. Isti omjer prema vozilima kao u igri (Lk.r: piksel lika
     u pikselima scene), na cijelim pikselima zaslona, pa je oštar kao u igri */
  function crtajLik(Lk, sx, sy, kadar, lijevo) {
    const dpr = L.dpr, s = Lk.r ? Math.max(1, Math.round(dpr * L.cs * Lk.r)) : Lk.k ? dpr * L.cs * Lk.k : Math.max(1, Math.round(dpr * L.cs)), W = Lk.W, H = Lk.H;
    const [col, row, sid] = kadar === 'mah' ? [4 + mah, 0, Lk.sid.fu] : [kadar, lijevo ? 2 : 1, Lk.sid.hod];
    const ax = kadar !== 'mah' && lijevo ? W - 1 - sid[0] : sid[0];
    const r = crtajLk(W, H, s, sx - (ax + .5) * s / dpr, sy - (sid[1] + 1) * s / dpr);
    gl.imageSmoothingEnabled = s % 1 !== 0; gl.imageSmoothingQuality = 'high'; gl.clearRect(0, 0, lk.width, lk.height);
    gl.drawImage(Lk.sh, col * W, row * H, W, H, 0, 0, W * s, H * s);
    return r;
  }

  /* dan i noć: noćna podloga se preko dnevne pretapa Bayerovom maskom (16 koraka), samo u kadru */
  function podloga(MP, n, x0, y0, rw, rh) {
    const druga = n > .5, A0 = druga ? MP.sum : MP.dan, B0 = druga ? MP.noc : MP.sum, lv = Math.round((druga ? n - .5 : n) * 32);
    if (MP.pl) wg.clearRect(x0, y0, rw, rh);
    if (lv <= 0 || lv >= 16) { wg.drawImage(lv <= 0 ? A0 : B0, x0, y0, rw, rh, x0, y0, rw, rh); return; }
    wg.drawImage(A0, x0, y0, rw, rh, x0, y0, rw, rh);
    tg.globalCompositeOperation = 'source-over'; tg.clearRect(x0, y0, rw, rh); tg.drawImage(B0, x0, y0, rw, rh, x0, y0, rw, rh);
    tg.globalCompositeOperation = 'destination-in'; tg.fillStyle = maska(tg, lv, '#000'); tg.fillRect(x0, y0, rw, rh); tg.globalCompositeOperation = 'source-over';
    wg.drawImage(tc, x0, y0, rw, rh, x0, y0, rw, rh);
  }
  /* boja za trenutni korak noći (ns 0..8) */
  const BN = new Map();
  const bn = (hex, ns) => { const k = hex + ns; let s = BN.get(k); if (!s) { const c = hx(hex), m2 = mixC(c, nocC(c), ns / 8); s = `rgb(${m2[0]},${m2[1]},${m2[2]})`; BN.set(k, s); } return s; };
  /* brod ili karavana na putanji: tamo pa natrag, sa stankom na krajevima */
  function naPutanji(p, sek, v, f, stanka = 2.5) {
    const T1 = p.len / v, per = 2 * (T1 + stanka), t = ((sek + f) % per + per) % per;
    let s, natrag = false;
    if (t < T1) s = t * v; else if (t < T1 + stanka) s = p.len; else if (t < 2 * T1 + stanka) { s = p.len - (t - T1 - stanka) * v; natrag = true; } else { s = 0; natrag = true; }
    let i = 1; while (i < p.cum.length - 1 && p.cum[i] < s) i++;
    const a = p.pp[i - 1], b = p.pp[i], u = (s - p.cum[i - 1]) / ((p.cum[i] - p.cum[i - 1]) || 1), smjer = (b[0] - a[0]) * (natrag ? -1 : 1);
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, smjer < 0];
  }
  /* žive stvari u kadru; DIN: svjetla koja se miču (fenjeri, vatra, zvijezda), za meki sjaj */
  const DIN = [];
  function zivo(MP, now, n, ns, x0, y0, x1, y1) {
    const vid = (x, y, m = 26) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m, sek = now / 1000, rw = x1 - x0, rh = y1 - y0;
    DIN.length = 0;
    wg.globalAlpha = (.92 - .52 * n) * (MP.pl ? .5 : 1); wg.drawImage(MP.vodaK(Math.floor(now / 330) % MP.NV), x0, y0, rw, rh, x0, y0, rw, rh); wg.globalAlpha = 1;
    // ribarski čamci se ljuljaju; noću im svijetli fenjer
    for (const b of MP.camci) if (vid(b.x, b.y)) { wg.drawImage(spr('camac', SP.camac, PAL.camac, ns, b.l), b.x - 2, b.y - 3 + Math.floor(sek * 1.4 + b.f) % 2); DIN.push([b.x, b.y - 2, 5, .55]); }
    // brodovi s brazdom iza krme
    MP.brodovi.forEach((b, i) => {
      const [x, y, lijevo] = naPutanji(b, sek, b.v, b.f, 3), X = Math.round(x), Y = Math.round(y); if (!vid(X, Y)) return;
      const bob = Math.floor(sek * 1.2 + i) % 2, s0 = lijevo ? 1 : -1;
      wg.fillStyle = bn('#ffffff', ns);
      for (let j = 1; j <= 5; j++) if (hash(Math.floor(now / 180) + j * 3, i) > .25) wg.fillRect(X + s0 * (6 + j * 2), Y + 1 - (j & 1) + bob, j < 3 ? 2 : 1, 1);
      if (!list('brod')) wg.drawImage(spr('brod', SP.brod, PAL.brod, ns, lijevo), X - 6, Y - 8 + bob);   // brod iz PixelLaba crta se preko, u pikselima zaslona
      DIN.push([X + (lijevo ? 1 : -1), Y - 2, 7, .7]);
    });
    // kit kod Jafe (Jona): najprije mlaz, onda rep koji zaroni
    if (MP.kit && vid(MP.kit[0], MP.kit[1])) {
      const [x, y] = MP.kit, u = (sek + 3) % 9;
      if (u < 1.6) {
        wg.fillStyle = bn('#3e5a78', ns); wg.fillRect(x - 3, y, 7, 1); wg.fillRect(x - 2, y - 1, 5, 1);
        const hh = [1, 3, 5, 6, 6, 5, 3, 2][Math.min(7, Math.floor(u / .2))]; wg.fillStyle = bn('#ffffff', ns);
        for (let j = 1; j <= hh; j++) wg.fillRect(x, y - 1 - j, 1, 1);
        if (hh > 3) { wg.fillRect(x - 1, y - 1 - hh, 1, 1); wg.fillRect(x + 1, y - 1 - hh, 1, 1); wg.fillRect(x - 2, y - hh, 1, 1); wg.fillRect(x + 2, y - hh, 1, 1); }
      } else if (u > 2.2 && u < 4) {
        const v = (u - 2.2) / 1.8, dy = Math.round(Math.abs(v - .5) * 6) - 1;
        wg.drawImage(spr('rep', SP.rep, PAL.rep, ns), x - 3, y - 3 + dy);
        wg.fillStyle = bn('#ffffff', ns); if (v > .6) { wg.fillRect(x - 4, y + 1, 2, 1); wg.fillRect(x + 3, y + 1, 2, 1); wg.fillRect(x - 1, y, 3, 1); }
      }
    }
    // dupini skaču u luku
    for (const p of MP.dupini) {
      if (!vid(p.x, p.y)) continue; const u = ((sek + p.f) % 6) / 1.3; if (u > 1) continue;
      const X = Math.round(p.x + (u - .5) * 14 * (p.l ? -1 : 1)), Y = Math.round(p.y - Math.sin(Math.PI * u) * 6), fr = u < .35 ? 0 : u < .65 ? 1 : 2;
      wg.drawImage(spr('dup' + fr, SP.dupin[fr], PAL.dupin, ns, p.l), X - 3, Y - 2);
      if (u < .12 || u > .88) { wg.fillStyle = bn('#ffffff', ns); wg.fillRect(X - 2, Y + 1, 1, 1); wg.fillRect(X + 2, Y + 1, 1, 1); wg.fillRect(X, Y, 1, 1); }
    }
    // vjetrenjače: četiri krila se vrte
    for (const m of MP.vjetr) {
      if (!vid(m.x, m.y)) continue; const a0 = sek * 2.1 + m.f;
      for (let k = 0; k < 4; k++) { const a = a0 + k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
        for (let r = 1; r <= 4; r++) { wg.fillStyle = bn('#6b4a2a', ns); wg.fillRect(Math.round(m.x + ca * r), Math.round(m.y + sa * r), 1, 1); if (r > 1) { wg.fillStyle = bn('#fffaf0', ns); wg.fillRect(Math.round(m.x + ca * r - sa), Math.round(m.y + sa * r + ca), 1, 1); } } }
      wg.fillStyle = bn('#3a2c2a', ns); wg.fillRect(m.x, m.y, 1, 1);
    }
    // dim iz vulkana, noću i žar
    for (const v of MP.vulk) {
      if (!vid(v.x, v.y, 30)) continue;
      for (let i = 0; i < 5; i++) {
        const a = ((sek + i * .8 + v.f) % 4) / 4, cx = v.x + a * 8 + Math.sin(a * 6 + i) * 1.3, cy = v.y - 2 - a * 17, r = 1 + a * 2.7;
        wg.fillStyle = bn(a < .3 ? '#f2efea' : '#d7d2cb', ns);
        for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) { if (xx * xx + yy * yy > r * r + .5) continue; const X = Math.round(cx + xx), Y = Math.round(cy + yy); if (hash(X * 3 + Math.floor(sek * 4), Y) < 1.15 - a) wg.fillRect(X, Y, 1, 1); }
      }
      DIN.push([v.x, v.y, 6, .5 + .3 * Math.sin(sek * 3 + v.f), 'c']);
    }
    // karavana deva u pustinji
    if (MP.karav) for (let j = 0; j < 3; j++) {
      const [x, y, lijevo] = naPutanji(MP.karav, sek - j * 6, 1.4, 0, 4); if (!vid(x, y)) continue;
      wg.drawImage(spr('deva' + (Math.floor(sek * 4 + j) % 2), SP.deva[Math.floor(sek * 4 + j) % 2], PAL.deva, ns, lijevo), Math.round(x) - 3, Math.round(y) - 5);
    }
    // pastiri kod Betlehema: ovce danju pasu, noću gori vatra
    if (MP.pastiri && vid(MP.pastiri.x, MP.pastiri.y)) {
      const { x, y } = MP.pastiri;
      [[4, 0], [8, 2], [5, 4], [10, -1]].forEach(([dx, dy], i) => wg.drawImage(spr('ovca', SP.ovca, PAL.ovca, ns, i % 2 === 1), x + dx + (Math.floor(sek / 2 + i) % 3 === 0 ? 1 : 0), y + dy - 2));
      wg.drawImage(spr('pastir', SP.pastir, PAL.pastir, ns), x - 2, y - 5);
      if (n > .25) { const f = Math.floor(sek * 7) % 3; wg.globalAlpha = cl((n - .25) / .3); wg.drawImage(spr('vatra' + f, SP.vatra[f], PAL.vatra, ns), x + 1, y + 1); wg.globalAlpha = 1; DIN.push([x + 2, y + 2, 9, (.7 + .3 * hash(Math.floor(sek * 8), 3)) * cl((n - .25) / .3), 'v']); }
    }
    // sjene oblaka, ptice, oblaci (oblaci plove od zapada prema istoku)
    const WW = MP.W + 160, ob = MP.oblaci.map(o => [((o.x0 + o.v * sek) % (WW + o.w)) - o.w - 80, o.y, o]);
    wg.globalAlpha = .15 - .07 * n;
    for (const [x, y, o] of ob) if (vid(x + o.w / 2 - 10, y + 14, o.w)) wg.drawImage(o.s, Math.round(x - 10), Math.round(y + 14));
    wg.globalAlpha = 1;
    if (n < .7) {
      wg.globalAlpha = 1 - n / .7;
      for (const p of MP.ptice) {
        const x = ((p.x0 + p.dx * p.v * sek) % (MP.W + 60) + MP.W + 60) % (MP.W + 60) - 30, y = p.y0 + Math.sin(sek * .12 + p.x0) * 14;
        for (let j = 0; j < p.n; j++) { const bx = Math.round(x - p.dx * (j ? 3 + ((j - 1) >> 1) * 3 : 0)), byy = Math.round(y + (j ? (j % 2 ? -1 : 1) * (2 + ((j - 1) >> 1) * 2) : 0)), f = Math.floor(sek * 5 + j * .7) % 2;
          if (vid(bx, byy)) wg.drawImage(spr('ptica' + f, SP.ptica[f], PAL.ptica, ns), bx - 2, byy - 1); }
      }
      wg.globalAlpha = 1;
    }
    for (const [x, y, o] of ob) if (vid(x + o.w / 2, y, o.w)) wg.drawImage(prebojaj(o.c, ns), Math.round(x), Math.round(y));
    // Betlehemska zvijezda noću
    if (MP.betl && n > .35) {
      const { x, y } = MP.betl, sx = x + 13, sy = y - 27, a = cl((n - .35) / .4);
      if (vid(sx, sy)) {
        wg.globalAlpha = a * .55; wg.fillStyle = '#fff3c8';
        for (let j = 2; j < 25; j += 2) wg.fillRect(Math.round(sx - j * .52), sy + 3 + j, 1, 1);
        wg.globalAlpha = a; const f = Math.floor(sek * 2.2) % 2; wg.drawImage(spr('zv' + f, SP.zvijezda[f], PAL.zvijezda, 0), sx - 3, sy - 3); wg.globalAlpha = 1;
        DIN.push([sx, sy, 16, a * (.8 + .2 * f), 'z']);
      }
    }
  }
  /* brodovi iz PixelLaba (stari brod, kao Pavlov): plove istim putanjama, ljuljaju se (sličice animacije) */
  function brodoviPL(MP, V, now, n) {
    if (!list('brod')) return;
    const sek = now / 1000, F = L.F, vel = Math.max(11, 96 * zVel(V.z) * .48);
    MP.brodovi.forEach((b, i) => {
      const [x, y, lijevo] = naPutanji(b, sek, b.v, b.f, 3);
      sprajt('brod', Math.floor(now / 120) + i * 3, (x / F - V.sx) * V.z, (y / F - V.sy) * V.z + vel * .08, vel, n, lijevo);
    });
  }
  /* meka svjetla preko piksela (u pikselima zaslona): noću gradići, svjetionici sa snopom, vatre, fenjeri, postaje,
     hodočasnikova svjetiljka; u sumraku toplo, a noću rubovi tamniji */
  function svjetla(MP, V, now, n, e, P, cur) {
    const cw = cv.width, ch = cv.height, dpr = L.dpr, s = V.z * dpr / L.F, ox = V.sx * L.F, oy = V.sy * L.F;
    const sc = (x, y) => [(x - ox) * s, (y - oy) * s];
    if (n > 0 && n < 1) { g.globalAlpha = .14 * Math.sin(Math.PI * n); g.fillStyle = '#ff8a4c'; g.fillRect(0, 0, cw, ch); g.globalAlpha = 1; }
    if (n < .03) return;
    const vg = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * .32, cw / 2, ch / 2, Math.hypot(cw, ch) / 2);
    vg.addColorStop(0, 'rgba(6,10,40,0)'); vg.addColorStop(1, `rgba(6,10,40,${.42 * n})`); g.fillStyle = vg; g.fillRect(0, 0, cw, ch);
    g.globalCompositeOperation = 'lighter';
    const tp = sjaj('#ffc861'), cr = sjaj('#ff5a2e'), bj = sjaj('#fff1c6');
    const glow = (img, x, y, r, a) => { const [X, Y] = sc(x, y), R = Math.max(2, r * s); if (a <= .01 || X < -R || Y < -R || X > cw + R || Y > ch + R) return; g.globalAlpha = Math.min(1, a); g.drawImage(img, X - R, Y - R, 2 * R, 2 * R); };
    for (const l of MP.svj) glow(l.b === 'c' ? cr : tp, l.x, l.y, l.r, l.a * n * (l.b === 'c' ? .75 + .25 * Math.sin(now / 280 + l.x) : 1));
    for (const [x, y, r, a, b] of DIN) glow(b === 'c' ? cr : b === 'z' ? bj : tp, x, y, r, a * (b === 'z' ? 1 : n));
    G.forEach((c, i) => {
      const q = P[c.idx], on = c.km <= cur + 1e-6, B = ZB[i];
      if (B) { const R = Math.max(B[2] - B[0], B[3] - B[1]) * .78 * dpr, X = (B[0] + B[2]) / 2 * dpr, Y = (B[1] * .45 + B[3] * .55) * dpr; if (X > -R && Y > -R && X < cw + R && Y < ch + R) { g.globalAlpha = (on ? .75 : .45) * n; g.drawImage(on ? tp : bj, X - R, Y - R, 2 * R, 2 * R); } }
      else glow(on ? tp : bj, q[0] * L.F, q[1] * L.F - 4, on ? 13 : 9, (on ? .62 : .32) * n);
    });
    glow(tp, e[0] * L.F, e[1] * L.F - 6, 16, .5 * n);
    // svjetionici: snop koji se vrti i jezgra koja trepće
    for (const sv of MP.svjetionici) {
      const [X, Y] = sc(sv.x, sv.y), R = 34 * s; if (X < -R || Y < -R || X > cw + R || Y > ch + R) continue;
      const a = now / 1000 * 1.25 + sv.f, gr = g.createRadialGradient(X, Y, 0, X, Y, R);
      gr.addColorStop(0, `rgba(255,244,200,${.42 * n})`); gr.addColorStop(1, 'rgba(255,244,200,0)');
      g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, R, a - .17, a + .17); g.closePath(); g.fill();
      glow(bj, sv.x, sv.y, 5, n * (.6 + .4 * Math.max(0, Math.cos(a * 2))));
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /* naslikana podloga (dan, noć preko nje pretopljena) u pikselima uređaja: oštro kad je piksel slike barem piksel zaslona,
     inače glatko smanjena. Crta se samo dio u kadru. Dok noćna slika ne stigne, dan se zatamni. */
  function naslikana(MP, V, n) {
    const P0 = cfg.podloga, pl = MP.pl, dpr = L.dpr, z = pl.s / L.F * V.z * dpr, X = (pl.X0 / L.F - V.sx) * V.z * dpr, Y = (pl.Y0 / L.F - V.sy) * V.z * dpr;
    const iw = P0.dan.width, ih = P0.dan.height;
    const a0 = Math.max(0, Math.floor(-X / z) - 1), b0 = Math.max(0, Math.floor(-Y / z) - 1), a1 = Math.min(iw, Math.ceil((cv.width - X) / z) + 1), b1 = Math.min(ih, Math.ceil((cv.height - Y) / z) + 1);
    if (a1 <= a0 || b1 <= b0) return;
    const crt = im => g.drawImage(im, a0, b0, a1 - a0, b1 - b0, X + a0 * z, Y + b0 * z, (a1 - a0) * z, (b1 - b0) * z);
    g.imageSmoothingEnabled = z < .999; g.imageSmoothingQuality = 'high';
    if (n < 1 || !P0.noc) crt(P0.dan);
    if (n > 0 && P0.noc) { g.globalAlpha = n; crt(P0.noc); g.globalAlpha = 1; }
    else if (n > 0) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = n; g.fillStyle = '#3d4f86'; g.fillRect(X + a0 * z, Y + b0 * z, (a1 - a0) * z, (b1 - b0) * z); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    g.imageSmoothingEnabled = false;
  }

  function frame(t) {
    if (!L || !L.M) return;
    const now = performance.now(), MP = L.M, F = L.F, m = io(cl((t - T.hold) / T.morph)), rv = cl((t - T.hold - 150) / (T.morph - 150));
    const V = pogled(kamera(t)); L.V = V;
    cv.classList.toggle('blizu', V.z > L.PX + .01);
    const n = doba(now), ns = Math.round(n * 8);
    const x0 = Math.max(0, Math.floor(V.sx * F) - 2), y0 = Math.max(0, Math.floor(V.sy * F) - 2), x1 = Math.min(MP.W, Math.ceil((V.sx + V.sw) * F) + 2), y1 = Math.min(MP.H, Math.ceil((V.sy + V.sh) * F) + 2), rw = x1 - x0, rh = y1 - y0;
    wg.setTransform(1, 0, 0, 1, 0, 0); wg.globalAlpha = 1; wg.globalCompositeOperation = 'source-over'; wg.imageSmoothingEnabled = false;
    if (rv <= 0) { wg.fillStyle = K.deep; wg.fillRect(x0, y0, rw, rh); }
    else {
      podloga(MP, n, x0, y0, rw, rh);
      zivo(MP, now, n, ns, x0, y0, x1, y1);
      if (rv < 1) { wg.fillStyle = maska(wg, Math.floor(rv * 16), K.deep, true); wg.fillRect(x0, y0, rw, rh); }
    }
    const P = pts.map(p => [p.s[0] + (p.m[0] - p.s[0]) * m, p.s[1] + (p.m[1] - p.s[1]) * m]);
    const TD = travelDur(), tau = t - trStart(), ST = stanje(tau), cur = ST.km, kraj = tau >= TD;
    const letovi = (TEMPO ? TEMPO.legs : []).filter(L1 => leti(L1.v) && L1.a <= cur).map(L1 => [L1.a, L1.b]);
    // put se crta glatko, preko karte na zaslonu (routeV, nakon karte)
    const tik = Math.floor(t / 140);
    G.forEach((c, i) => { if (!ZN[i] || (!ZN[i].tok && !Object.values(ZN[i].lv).some(Boolean))) marker(P[c.idx], c.km <= cur + 1e-6, i, !kraj && tau > 0 && c.km > A.prije + 1e-6 && cur >= c.km && cur - c.km < 12 ? tik : null, ns); });
    // tko putuje i kamo gleda
    let e, alt = 0, v = 'walk', lijevo = false, hodano = 0;
    const vozi = !!(ST.leg && !ST.stoji && !kraj && tau > 0);
    if (vozi && leti(ST.leg.v)) {
      const q = luk(P, ST.leg), [x, y, a] = naLuku(q, ST.u); e = [x, y]; alt = a; v = ST.leg.v; lijevo = q.B0[0] < q.A0[0];
    } else {
      const tp = upTo(P, cur), f = upTo(P, Math.min(GOAL, cur + 4)).pop(); e = tp[tp.length - 1]; lijevo = f[0] < e[0] - .2;
      if (vozi) v = ST.leg.v;
      for (let i = 1; i < tp.length; i++) hodano += Math.hypot(tp[i][0] - tp[i - 1][0], tp[i][1] - tp[i - 1][1]);   // koraci prate prijeđeni put na karti
      // prašina iza kopnenog vozila
      if (vozi && v !== 'walk') for (let j = 1; j <= 3; j++) {
        const p = upTo(P, Math.max(ST.leg.a, cur - j * 2.5)).pop(), r = hash(Math.floor(t / 100) + j * 7, j);
        if (r < .25) continue;
        wg.fillStyle = j === 1 ? K.cream : '#e6d9b8'; wg.fillRect(Math.round(p[0] * F + (r - .5) * 4), Math.round(p[1] * F) - (r > .6 ? 2 : 0), 2, 2);
      }
    }
    const ex = Math.round(e[0] * F), ey = Math.round(e[1] * F);
    wg.fillStyle = 'rgba(31,23,36,.35)'; wg.fillRect(ex - (alt ? 4 : 6), ey + 2, alt ? 9 : 13, 2); wg.fillRect(ex - (alt ? 3 : 5), ey + 1, alt ? 7 : 11, 1);
    const vc = vozi && v !== 'walk' ? vozilo(v) : null, Lk = vc ? null : likIzvor(), mali = !vc && !(Lk && Lk.sh);
    if (mali) wg.drawImage(spr('lik', SP.lik, PAL.lik, ns, lijevo), ex - 4 * F, ey - 10 * F, 9 * F, 11 * F);
    // kamera: dio karte, uvećan cijelim pikselima zaslona (bez zaglađivanja), pa meka svjetla preko
    const dpr = L.dpr, zd = V.z * dpr / F;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = K.deep; g.fillRect(0, 0, cv.width, cv.height);
    if (MP.pl && rv > 0) naslikana(MP, V, n);
    g.drawImage(wc, x0, y0, rw, rh, Math.round((x0 / F - V.sx) * V.z * dpr), Math.round((y0 / F - V.sy) * V.z * dpr), Math.round(rw * zd), Math.round(rh * zd));
    routeV(V, P, cur, m, letovi, ns, tau);
    if (rv > 0) { brodoviPL(MP, V, now, n); zgrade(V, P, t, now, n, cur, kraj, tau); svjetla(MP, V, now, n * rv, e, P, cur); } else ZB = [];
    // lik ili vozilo preko karte, u mjerilu igre
    const [qx, qy] = naZaslon(V, e[0] + .5 / F, e[1] + .5 / F);
    let vr = null;
    if (vc) { const vf = vozilo(v, Math.floor(t / (leti(v) ? 60 : 110)) % 4) || vc; vr = crtajVozilo(vf, qx, qy + 4 - alt * V.z, lijevo, leti(v) ? 0 : Math.floor(t / 110) % 2); }
    else if (!mali) vr = crtajLik(Lk, qx, qy + 2, kraj ? 'mah' : vozi ? Math.floor(hodano / 2.2) % 8 : 0, lijevo);
    else { lk.style.visibility = 'hidden'; vr = [qx - 5 * V.z, qy - 11 * V.z, qx + 5 * V.z, qy + V.z]; }
    const sjenaLika = n * rv > .02 ? `brightness(${(1 - .32 * n * rv).toFixed(2)}) saturate(${(1 - .25 * n * rv).toFixed(2)})` : ''; if (lk.style.filter !== sjenaLika) lk.style.filter = sjenaLika;
    const finOn = kraj && tau >= TD + T.van - 250;
    // koje postaje imaju pun natpis ovisi o tome je li vožnja gotova (odmah, i kod preskoka na kraj)
    // i gdje je hodočasnik (od sljedećeg kadra, da se natpis u istom kadru ne smanji i sakrije)
    const cs = kraj ? -1 : stationAt(cur);
    if (kraj !== KRAJ) { curSt = cs; KRAJ = kraj; mjeri(); }
    const tz = T.hold + T.morph;
    natpisi(V, t >= tz, vr, finOn, !RUCNO && t >= tz && t < trStart() ? pogled(kamera(trStart())) : null);
    if (cs !== curSt) { curSt = cs; mjeri(); }
    const now2 = stationAt(A.sada);
    labs.forEach((b, i) => {
      const stig = !kraj && tau > 0 && G[i].km > A.prije + 1e-6 && cur >= G[i].km && cur - G[i].km < 12;
      if (b.classList.contains('stig') !== stig) b.classList.toggle('stig', stig);
      if (b.classList.contains('kl-danas') !== (i === now2 && kraj)) b.classList.toggle('kl-danas', i === now2 && kraj);
    });
    const kmS = fmt(cur), kmE = hud.querySelector('.kkm span'); if (kmE.textContent !== kmS) kmE.textContent = kmS;
    const vo = hud.querySelector('.kvo'), vt = vozi ? `${VOZ[ST.leg.v][0]} · +${fmt(ST.leg.b - ST.leg.a)} km` : '';
    if (vo.textContent !== vt) { vo.textContent = vt; vo.hidden = !vt; }
    const z = zona(cur), zb = hud.querySelector('.kzn b'), zs = hud.querySelector('.kzn span'); if (zb.textContent !== (z ? z.n : '')) { zb.textContent = z ? z.n : ''; zs.textContent = z ? z.d : ''; }
    if (fin.classList.contains('on') !== finOn) fin.classList.toggle('on', finOn);
  }

  /* ručna kamera: gumbi, kotačić, povlačenje i dva prsta; zum se smiri na cijeli broj da pikseli ostanu oštri */
  let anim = 0, ANIM = false, PRIP = 0;
  function idi(c2, ms = 280) {
    if (!L) return;
    const od = norm(RUCNO || kamera(last)), cilj2 = norm(c2), t1 = performance.now(); cancelAnimationFrame(anim);
    const korak = now => { const u = io(cl((now - t1) / ms)); RUCNO = { x: od.x + (cilj2.x - od.x) * u, y: od.y + (cilj2.y - od.y) * u, z: od.z * Math.pow(cilj2.z / od.z, u) }; frame(last); ANIM = u < 1; if (u < 1) anim = requestAnimationFrame(korak); };
    anim = requestAnimationFrame(korak);
  }
  const oko = (c, px, py, z) => { const V = pogled(c), wx = V.sx + px / V.z, wy = V.sy + py / V.z; return norm({ x: wx - (px - L.W / 2) / z, y: wy - (py - L.H / 2) / z, z }); };
  const zCijeli = z => Math.max(L.PX, Math.min(L.ZMAX, Math.round(z)));
  zum.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !L) return; e.stopPropagation(); bub.hidden = true;
    if (b.dataset.z === 'd') { prebaci(); return; }
    const c = norm(RUCNO || kamera(last));
    if (b.dataset.z === '0') idi(cijela(), 450); else idi({ x: c.x, y: c.y, z: zCijeli(Math.round(c.z) + (b.dataset.z === '+' ? 1 : -1)) });
  });
  let smiri = 0;
  st.addEventListener('wheel', e => {
    if (!L || zum.contains(e.target)) return; e.preventDefault(); cancelAnimationFrame(anim); bub.hidden = true;
    const r = st.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, c = norm(RUCNO || kamera(last));
    RUCNO = oko(c, px, py, Math.max(L.PX, Math.min(L.ZMAX, c.z * Math.pow(1.0017, -e.deltaY * (e.deltaMode ? 30 : 1))))); frame(last);
    clearTimeout(smiri); smiri = setTimeout(() => { if (RUCNO) idi(oko(RUCNO, px, py, zCijeli(RUCNO.z)), 160); }, 200);
  }, { passive: false });
  const prsti = new Map(); let pocetak = null, pomak = 0;
  cv.addEventListener('pointerdown', e => { if (!L) return; try { cv.setPointerCapture(e.pointerId); } catch (x) {} cancelAnimationFrame(anim); prsti.set(e.pointerId, [e.clientX, e.clientY]); pocetak = { c: norm(RUCNO || kamera(last)), p: new Map(prsti) }; pomak = 0; });
  cv.addEventListener('pointermove', e => {
    if (!prsti.has(e.pointerId) || !pocetak) return;
    prsti.set(e.pointerId, [e.clientX, e.clientY]);
    const r = st.getBoundingClientRect(), a = [...prsti.values()], b0 = [...pocetak.p.values()];
    if (a.length === 1 && b0.length === 1) { const dx = a[0][0] - b0[0][0], dy = a[0][1] - b0[0][1]; pomak = Math.max(pomak, Math.hypot(dx, dy)); if (pomak < 5) return; RUCNO = norm({ x: pocetak.c.x - dx / pocetak.c.z, y: pocetak.c.y - dy / pocetak.c.z, z: pocetak.c.z }); cv.classList.add('vuce'); }
    else if (a.length >= 2 && b0.length >= 2) { pomak = 99; const d0 = Math.hypot(b0[0][0] - b0[1][0], b0[0][1] - b0[1][1]) || 1, d1 = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), mx = (a[0][0] + a[1][0]) / 2 - r.left, my = (a[0][1] + a[1][1]) / 2 - r.top; RUCNO = oko(pocetak.c, mx, my, Math.max(L.PX, Math.min(L.ZMAX, pocetak.c.z * d1 / d0))); }
    else return;
    bub.hidden = true; frame(last);
  });
  const pusti = e => {
    if (!prsti.has(e.pointerId)) return; prsti.delete(e.pointerId); cv.classList.remove('vuce');
    if (pomak < 5 && e.type === 'pointerup' && !prsti.size && tece) dodir();   // dok animacija traje: ubrzaj ili skoči na kraj
    else if (pomak < 5 && e.type === 'pointerup' && !prsti.size) {   // dodir bez povlačenja: postaja ispod prsta
      const r = st.getBoundingClientRect(), V = L.V || pogled(kamera(last)), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = -1, bd = 16; G.forEach((c, i) => { const [sx, sy] = sredina(V, pts[c.idx].m), d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = i; } });
      if (best < 0) { let by2 = -1e9; ZB.forEach((B, i) => { if (B && x >= B[0] && x <= B[2] && y >= B[1] && y <= B[3] && B[3] > by2) { by2 = B[3]; best = i; } }); }
      if (best >= 0) pokazi(best, true); else bub.hidden = true;
    } else if (!prsti.size && RUCNO && Math.abs(RUCNO.z - Math.round(RUCNO.z)) > .01) idi({ x: RUCNO.x, y: RUCNO.y, z: zCijeli(RUCNO.z) }, 160);
    pocetak = prsti.size ? { c: norm(RUCNO || kamera(last)), p: new Map(prsti) } : null;
  };
  cv.addEventListener('pointerup', pusti); cv.addEventListener('pointercancel', pusti);
  st.addEventListener('click', e => { if (e.target === st || e.target === lab) bub.hidden = true; });

  /* kartica kraja dana: nova postaja ili put prema sljedećoj (obraćanje na „ti”, kao u šalama) */
  function setFin() {
    const i = stationAt(A.sada), c = G[i], nx = G[i + 1], d = A.sada - A.prije, nova = c.km > A.prije;
    hud.querySelector('small').textContent = `od ${fmt(GOAL)} km · ${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))} km danas`;
    fin.querySelector('h3').textContent = !nx ? 'Jeruzalem! Cilj je postignut.' : nova ? `Nova postaja: ${c.n}` : `Na putu do ${nx.g || nx.n}`;
    fin.querySelector('.kop').textContent = nova ? (c.t || '') : `Posljednja postaja: ${c.n}`;
    const j = fin.querySelector('.kjoke'); j.textContent = c.sala || ''; j.hidden = !c.sala;
    fin.querySelector('.knx').textContent = nx ? `Sljedeća postaja: ${nx.n}, još ${fmt(nx.km - A.sada)} km` : 'Krist je uskrsnuo!';
  }
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  let mahT = 0;
  const mahanje = on => { clearInterval(mahT); if (on && !(reduce && reduce.matches)) mahT = setInterval(() => { mah = 1 - mah; }, 260); };
  function play(o) {
    if (o) A = { prije: Math.max(0, Math.min(GOAL, +o.prije || 0)), sada: Math.max(0, Math.min(GOAL, +o.sada || 0)),
      dionice: (o.dionice || []).filter(d => d && d.v && +d.km > 0).map(d => ({ v: String(d.v), km: +d.km })) };
    if (A.sada < A.prije) A.prije = A.sada;
    clearTimeout(PRIP); cancelAnimationFrame(raf); cancelAnimationFrame(anim); mahanje(false); mah = 0; bub.hidden = true;
    labs.forEach(b => { b.dataset.d = ''; b._bez = null; b._skriven = undefined; b._off = null; b.classList.remove('on', 'stig', 'kl-danas', 'bezpop'); });
    curSt = -1; KRAJ = false; brzina = 1; brz.hidden = true; IGRA++; if (cfg.tece) cfg.tece(true);
    tempo(); setFin(); layout(); RUCNO = null;
    if (reduce && reduce.matches) { skip(); return; }
    // vrijeme se zbraja, da dodir može ubrzati animaciju
    const end = endT(); let prev = performance.now(); last = 0; tece = true;
    const step = now => { last += Math.max(0, now - prev) * brzina; prev = now; frame(last); if (last < end) raf = requestAnimationFrame(step); else { gotovo(); mahanje(true); } };
    // prvo se nacrta traka, pa se (ako treba) iscrtaju znamenitosti, pa tek onda kreće animacija
    frame(0);
    if (ZN.some(Z => Z && !Object.keys(Z.lv).length)) { clearTimeout(PRIP); PRIP = setTimeout(() => { if (!tece) return; zPripremi(); prev = performance.now(); raf = requestAnimationFrame(step); }, 40); }
    else raf = requestAnimationFrame(step);
  }
  const gotovo = () => { tece = false; brzina = 1; brz.hidden = true; if (cfg.tece) cfg.tece(false); };
  function dodir() { if (brzina === 1) { brzina = 2; brz.hidden = false; } else skip(); }
  function skip() { clearTimeout(PRIP); cancelAnimationFrame(raf); cancelAnimationFrame(anim); gotovo(); RUCNO = null; last = endT(); frame(last); mahanje(true); }
  const ro = new ResizeObserver(() => { layout(); frame(last); }); ro.observe(st);
  /* karta živi i kad stoji: oko 12 sličica u sekundi (pikselna animacija), a za pretapanja dana i noći punom brzinom.
     Dok traje vožnja ili kamera klizi, crtaju one. Po satu se doba dana osvježi svake minute. */
  let ziv = 0, zadnji = 0, minuta = performance.now();
  const petlja = now => {
    ziv = requestAnimationFrame(petlja);
    if (!L || tece || ANIM || document.hidden) return;
    if (now < DOBA.t1 + 40 || now - zadnji >= 83) { zadnji = now; frame(last); }
    if (DOBA_R == null && now - minuta > 6e4) { minuta = now; const n = nocPoSatu(); if (Math.abs(n - DOBA.n1) > .01) { DOBA = { n0: doba(now), n1: n, t0: now, t1: now + 4000 }; gumbDoba(); } }
  };
  if (!(reduce && reduce.matches)) ziv = requestAnimationFrame(petlja);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (L) { mjeri(); frame(last); } });
  return { play, skip, osvjezi() { frame(last); }, destroy() { clearTimeout(PRIP); cancelAnimationFrame(raf); cancelAnimationFrame(anim); cancelAnimationFrame(ziv); mahanje(false); ro.disconnect(); root.textContent = ''; } };
}

/* U igri: modal s kartom današnjeg puta i igračevim likom iz ormara */
let PODACI = null, RELJEF = null, KTL = null, NAZ = null;   // NAZ: što igra radi kad se karta zatvori (na kraju dana: stranica s rezultatom)
const podaci = () => PODACI || (PODACI = window.KARTA_PODACI ? Promise.resolve(window.KARTA_PODACI) : fetch('data/karta.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { PODACI = null; throw e; }));
/* reljef.png: visina, raslinje i dubina mora (vidi karta_podloga.py); bez njega karta radi i dalje, samo jednostavnije */
const reljef = () => RELJEF || (RELJEF = new Promise(res => {
  const im = new Image();
  im.onload = () => { try { const c = platno(im.width, im.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); res({ w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }); } catch (e) { res(null); } };
  im.onerror = () => { RELJEF = null; res(null); };
  im.src = 'data/reljef.png?v=1';
}));
/* slike iz PixelLaba: naslikana podloga i žetoni postaja (karta.json); ?stara-karta ih ne učita, za usporedbu */
const STARA_KARTA = /[?&]stara-karta/.test(location.search);
const slika = src => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.fetchPriority = 'low'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
let SLIKE = null;
/* naslikana podloga: dnevna i noćna se učitavaju zajedno, a čeka se samo ona koja treba odmah (noću i u sumrak obje);
   druga stiže usput (dok noćne nema, karta se noću samo zatamni). Na sporoj vezi, uz uštedu podataka ili na mobitelu s malo
   memorije učita se lakša karta (podloga.lako: upola manja razlučivost, oko trećine veličine); ?lagana-karta je uvijek učita. */
const LAGANA = (() => {
  if (/[?&]lagana-karta/.test(location.search)) return true;
  const c = navigator.connection || {};
  return !!(c.saveData || /(^|-)2g|3g/.test(c.effectiveType || '') || (navigator.deviceMemory && navigator.deviceMemory <= 2));
})();
const podloge = D => {
  const P0 = D.podloga, P = LAGANA && P0 && P0.lako ? P0.lako : P0; if (!P || !P.src) return null;
  const H = { dan: null, noc: null, kf: P.kf, ox: P.ox, oy: P.oy }, d = slika(P.src).then(im => { H.dan = im; }), n = P.noc ? slika(P.noc).then(im => { H.noc = im; }) : null;
  return ((DOBA_R != null ? DOBA_R : nocPoSatu()) > 0 && n ? Promise.all([d, n]) : d).then(() => H.dan ? H : null);
};
const slike = D => SLIKE || (SLIKE = STARA_KARTA ? Promise.resolve({ zetoni: {}, sprajtovi: {} }) : Promise.all([
  podloge(D),
  Promise.all([...Object.entries(D.postaje || {}).filter(([, p]) => p.zeton).map(([n, p]) => [n, p.zeton]), ...(D.dodatni_zetoni || []).map(z => [z.n, z.zeton])].map(([n, src]) => slika(src).then(im => [n, im]))),
  Promise.all(Object.entries(D.sprajtovi || {}).map(([k, src]) => slika(src).then(im => [k, im])))
]).then(([po, z, sp]) => ({ podloga: po, zetoni: Object.fromEntries(z.filter(x => x[1])), sprajtovi: Object.fromEntries(sp.filter(x => x[1])) })));
function zatvori() { const M = document.getElementById('karta'); if (KTL) { KTL.destroy(); KTL = null; } if (M) { M.hidden = true; M.textContent = ''; } const f = NAZ; NAZ = null; if (f) f(); }
async function otvori(o = {}) {
  const M = document.getElementById('karta'); if (!M || !window.Scena) { if (o.naZatvori) o.naZatvori(); return; }
  NAZ = o.naZatvori || null;
  M.innerHTML = `<div class="card kcard" role="dialog" aria-modal="true" aria-labelledby="kartaT"><div class="ktop"><h2 class="px" id="kartaT">Današnji put na karti</h2><button class="btn line mali" type="button" data-a="ponovi">↻ Ponovi</button></div>
    <div class="kmount"><p class="ref">Učitavam kartu…</p></div><div class="row kdno"><button class="btn line mali" type="button" data-a="kraj">Preskoči na kraj</button><button class="btn gold mali" type="button" data-a="x">${o.zatvori || 'Zatvori'}</button></div></div>`;
  M.hidden = false;
  M.onclick = e => { const a = e.target.closest('[data-a]'); if (e.target === M || (a && a.dataset.a === 'x')) zatvori(); else if (a && KTL) a.dataset.a === 'ponovi' ? KTL.play() : KTL.skip(); };
  try {
    const [D, R] = await Promise.all([podaci(), reljef()]); const S = await slike(D); if (M.hidden) return;
    KTL = mount(M.querySelector('.kmount'), { podaci: D, reljef: R, postaje: Scena.ST, cilj: Scena.GOAL, zona: km => Scena.zoneAt(km), lik: () => Scena.likKarta ? Scena.likKarta() : null, vozilo: (v, z, f) => { const c = Scena.thumb(v, true, z || 1, f || 0); if (z) c.__predZ = true; return c; },
      znamenitost: Scena.znamenitost ? (n, r, D0) => Scena.znamenitost(n, r, D0) : null, podloga: S.podloga, zetoni: S.zetoni, sprajtovi: S.sprajtovi,
      tece: da => { const b = M.querySelector('[data-a=kraj]'); if (b) b.hidden = !da; } });
    KTL.play({ prije: o.prije || 0, sada: o.sada || 0, dionice: o.dionice || [] });
  } catch (e) { const k = M.querySelector('.kmount'); if (k) k.innerHTML = '<p class="ref">Karta se nije učitala. Pokušaj ponovno malo kasnije.</p>'; }
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const M = document.getElementById('karta'); if (M && !M.hidden) zatvori(); } });
/* priprema u pozadini (igra.js je pozove kad je igra spremna): sve što karta treba skine se dok igrač igra, tiho i s niskim
   prioritetom, pa se karta na kraju dana otvori odmah, i na sporom mobitelu */
let PRIPR = null;
const pripremi = () => PRIPR || (PRIPR = Promise.all([podaci(), reljef()]).then(([D]) => slike(D)).catch(() => { PRIPR = null; }));
window.Karta = { otvori, zatvori, mount, podaci, reljef, slike, pripremi };
}
