/* Hodočasnik: karta puta.
   Na kraju dana traka napretka savije se u pikselnu kartu Sredozemlja: postaje se pojave na svojim mjestima,
   igračev lik (onaj koji je složio u ormaru) hoda današnje kilometre, a uz postaju na kojoj je stao stoji njezina šala.
   Imena, padeži, kilometri i opisi postaja dolaze iz scena.js (Scena.ST). Koordinate, smjer natpisa, podnaslov
   i šala svake postaje su u data/karta.json, zajedno s obalama i granicama iz Natural Earth (javno dobro).
   Karta se crta u maloj razlučivosti i povećava bez zaglađivanja; natpisi su pravi tekst, kao u sceni.
   Karta je živa: postaje su pikselne znamenitosti koje iskoče iz tla, more se valja, brodovi plove, oblaci plove i bacaju sjenu. */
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
  rz: '#f7efdc', rzk: '#1f1724', rzg: '#f2b134', rzr: '#c0392f', foam: '#e8f6fc'
})) RGB[k] = hx(v);
/* sličice: crkvica (postaja), bazilika s kupolom (Rim, Jeruzalem), planine, stablo, val, ruža vjetrova i rezervni hodočasnik */
const CRKVA = ['...k...', '..kxk..', '.kxxxk.', 'kxxxxxk', '.kwwwk.', '.kwkwk.', '.kkkkk.'];
const KUPOLA = ['....k....', '...kxk...', '..kxxxk..', '.kxxxxxk.', 'kkkkkkkkk', 'kwkwkwkwk', 'kwwwkwwwk', 'kkkkkkkkk'];
const PLAN = ['....k....', '...kwk...', '..kwwlk..', '.klwgldk.', 'klggggddk', 'kgggggddk'], PLANM = ['..k..', '.kwk.', 'klgdk', 'kggdk'];
const PLANB = { k: RGB.rockk, w: RGB.snow, l: RGB.rockL, g: RGB.rock, d: RGB.rock2 };
const DRVO = ['.l.', 'ltt', 'ttu', '.u.'], DRVOB = { t: RGB.tree, u: RGB.tree2, l: RGB.treeL };
const BOR = ['.t.', '.tu', 'ltu', 'ttu', '.u.'], MASB = { t: hx('#8f9c62'), u: hx('#717e4c'), l: hx('#aab67e') };   // bor; maslina je drvo u sivozelenom
const KUCA = ['.rq.', 'rrqq', 'wwbv'], KUCA2 = ['.r.', 'rrq', 'wbv'], KUCAB = { r: hx('#c0392f'), q: hx('#962c24'), w: hx('#f7efdc'), v: hx('#d9c9a6'), b: hx('#5a4636') };
const POLJA = [['#e2c25e', '#cfa94a'], ['#9db363', '#86a052'], ['#b9935e', '#a27f4f'], ['#d6c278', '#bda862'], ['#a796cf', '#8c7bb8']].map(p => p.map(hx));   // žito, zeleno, oranica, strnište, lavanda
const VALB = { w: RGB.wave };
const NV = 4, VALK = [['.ww...', 'w..ww.'], ['..ww..', '.w..ww'], ['...w..', '..w...']];   // val u tri kadra (četvrti: nema ga)
const RUZA = ['......k......', '.....kgk.....', '.....kgk.....', '....kgwgk....', '.k..kgwgk..k.', 'kwkkkgwgkkkwk', '.kwwwwrwwwwk.', 'kwkkkrwrkkkwk', '.k..krwrk..k.', '....krwrk....', '.....krk.....', '.....krk.....', '......k......'];
const RUZAB = { k: RGB.rzk, w: RGB.rz, g: RGB.rzg, r: RGB.rzr };
const LIKR = ['...kkk...', '..khhhk..', '..khssk.k', '..khssk.w', '.kkrrrkkw', 'krrrgrrkw', 'krrrrrdkw', 'krrrrrdkw', '.krrrrdkw', '.kr..rk.w', '.kk..kk.w'];
const LIKRB = { k: K.ink, h: '#8a5a32', s: '#f1c9a0', r: '#a8702e', d: '#8a5a26', w: '#6b4a2a', g: K.gold };
/* živa karta: znamenitost svake postaje (pikselna sličica, dno je tlo, točka postaje je na dnu) i sličice koje se miču.
   ZALT: drugi kadar znamenitosti (zastave se vijore, svjetionik trepće): redak -> zamjenski redak */
const ZPAL = {k: '#1f1724', w: '#fff8e6', v: '#e6d5b0', a: '#f4efe4', A: '#d8cdb8', s: '#d9c49a', t: '#b59a6e', x: '#8a7656', r: '#c0392f', q: '#8e2a22', o: '#e07a4a', d: '#a9bccb', e: '#7d93a6', f: '#d3e0ea', g: '#f2b134', h: '#d99520', b: '#3a2f45', n: '#5f8452', m: '#46683c', y: '#ecd27a', z: '#cfb05c', u: '#6fa08a', U: '#4f7a68', p: '#ecc3b0', P: '#c98f7c', i: '#ffffff', j: '#d1343a', J: '#2f6fb2', l: '#8fcbea', B: '#8a5a32', C: '#b07a40', D: '#5b7a96', E: '#9fb7c9', W: '#e8f6fc', G: '#7a8a96', H: '#4a5a68'};
const ZNAM = {
  'Rim': ['......kgk......', '.....kgggk.....', '......kgk......', '......kwk......', '.....kkkkk.....', '....kffddek....', '...kfddddeek...', '..kfdddddeeek..', '..kfdddddeeek..', '.kkkkkkkkkkkkk.', '.kwbwbwbwbwbvk.', 'kkkkkkkkkkkkkkk', 'kwvwvwvwvwvwvvk', 'kwvwvwkbkwvwvvk', 'kkkkkkkkkkkkkkk'],
  'Asiz': ['.kk..........', 'kqqk.........', 'kaAk....k....', 'kbAk...kak...', 'kbAk..kaaak..', 'kaAk.kaabaAk.', 'kaAkkaabgbaAk', 'kaAkaaaabaaAk', 'kaAkaaaabaaAk', 'kkkkkkkkkkkkk', 'kpbpbpbpbpbPk', 'kkkkkkkkkkkkk'],
  'Loreto': ['...g.......k.', '..kwk.....kuk', '..kkk....kuUk', '.kfdek...kkkk', 'kfddeek..kwvk', 'kfddeek..kbvk', 'kkkkkkk..kwvk', 'kwbwbvk..kbvk', 'kkkkkkkkkkkkk', 'kwvwkbbkwvwvk', 'kwvwkbbkwvwvk', 'kkkkkkkkkkkkk'],
  'Brezje': ['..k.........', '.kuk........', 'kuuUk.......', '.kUk........', 'kyyzk.......', 'kyizk...k...', 'kyyzk..kyk..', 'kybzk.kyyzk.', 'kyyzkkyyiyzk', 'kyyzkyyyyyzk', 'kkkkkkkkkkkk', 'kyyzkzkbbkzk', 'kyyzkykbbkyk', 'kkkkkkkkkkkk'],
  'Rijeka': ['........k....', '.......kqk...', '.......kak...', 'k.k.k..kbk...', 'kkkkk..kak...', 'kssstkkkkkkk.', 'ksbstkrrrrrrk', 'kssstkawbwaAk', 'kkkkkkkkkkkkk', '.nnmnnnmnnmn.', '..mnnmnnnmm..'],
  'Zadar': ['.........k.', '........krk', '........kak', '........kbk', '...kk...kak', '..kqqk..kbk', '.kqrrqk.kak', 'kkkkkkkkkak', 'ksbssbsktak', 'ksbssbsktbk', 'kssssssktak', 'kkkkkkkkkkk'],
  'Split': ['......k......', '.....kak.....', '.....kAk.....', '....kaaAk....', '....kbbbk....', '....kaaAk....', '....kbbbk....', '....kaaAk....', '....kbkbk....', '....kaaAk....', 'kkkkkbkbkkkkk', 'kaAaAaaaAaAak', 'kbabababababk', 'kaaaaabaaaaAk', 'kkkkkkkkkkkkk'],
  'Dubrovnik': ['..kik........', '..kiik.......', '..k..........', '.kkkk........', 'ksstsk.......', 'ksstsk.k.k.k.', 'ksbtsk.kkkkkk', 'ksstskksssstk', 'ksstsksbssstk', 'ksstskssssstk', 'kkkkkkkkkkkkk'],
  'Kotor': ['.....kjk...', '.....k.....', '....kkkk...', '....kwwk...', '...kmwnmk..', '..kmnwmntk.', '..knwnmmtk.', '.kmnnwnnmtk', 'kmnnnnwnmtk', 'krrkrrkrrrk', 'kwbkwbkwbwk', 'kkkkkkkkkkk'],
  'Drač': ['..kjjk...', '..kjk....', '..k......', 'kkkkkkk..', 'ksksksk..', 'kssstxk..', 'ksbstxk..', 'kssstxk..', 'ksssbtk..', 'kkkkkkk..'],
  'Ohrid': ['......k......', '.....kqk.....', '.....kok.....', '...kkqrqkk...', '..kqrrrrrqk..', '.kqrrrrrrrqk.', '.kwobwwwbowk.', '.kwowwbwwowk.', '.kkkkkkkkkkk.', '..ksstttsxk..', 'lllksttsxk...', 'llllkttxk....'],
  'Solun': ['..k.....', '..kJiJk.', '..kiJik.', '..k.....', '.kkkk...', '.kaAk...', 'kkkkkk..', 'kaaaAk..', 'kabaAk..', 'kaaaAk..', 'kaabAk..', 'kaaaAk..', 'kabaAk..', 'kkkkkk..'],
  'Carigrad': ['.k......g......k.', '.k.....kgk.....k.', 'kak...kffdk...kak', 'kak..kfddddk..kak', 'kkk.kfdddddek.kkk', 'kak.kkkkkkkkk.kak', 'kakkfdkpbpkfdkkak', 'kakfddkpbpkddekak', 'kakkkkkkkkkkkkkak', 'kakpbppbppbppPkak', 'kakppppbbbpppPkak', 'kkkkkkkkkkkkkkkkk'],
  'Nikeja': ['k.k.k...k.k.k', 'kkkkk...kkkkk', 'ksstk...ksstk', 'ksstkk.kksstk', 'kootkkkkkootk', 'ksstksssksstk', 'kbstksbskbstk', 'ksstkbbbksstk', 'kkkkkkkkkkkkk'],
  'Efez': ['....kkkkk....', '...kaaaaAk...', '..kkkkkkkkk..', 'kkkkkkkkkkkkk', 'kaAbaAbaAbaAk', 'kaAbaAbaAbaAk', 'kkkkkkkkkkkkk', 'kaAaAbbbaAaAk', 'kaAaAbbbaAaAk', 'kAAAAAAAAAAAk', 'kkkkkkkkkkkkk'],
  'Mira': ['.k..........', 'kqk.........', 'kwk....k....', 'kbk...kek...', 'kwk..kfdek..', 'kwkkkkkkkkk.', 'kwkswswswsk.', 'kwksbsbsbsk.', 'kwkssssbssk.', 'kkkkkkkkkkk.'],
  'Pafos': ['.....kik.', '.....kk..', '.....k...', 'k.k.kkk.k', 'kkkkkkkkk', 'ksssssstk', 'ksbsssbtk', 'ksssbsstk', 'kkkkkkkkk'],
  'Jafa': ['..kgk......', '.kkkkk.....', '..kak......', '..ksk......', '..ktk......', '..ksk......', '..ksk......', '..ktk.kkkkk', '..kskkwwwvk', '..kskkwbwvk', '.kkkkkkkkkk'],
  'Jeruzalem': ['.....kgk.........', '....kgggk........', '.....kgk.........', '.....kwk......k..', '....kkkkk....kqk.', '...kfdddek...kwk.', '..kfddddeek..kbk.', '..kfddddeek.kkkk.', '.kkkkkkkkkkkfdek.', '.kswswswswkkkkkk.', 'kkkkkkkkkkkkkkkkk', 'kssksssksssksssk.', 'ksssssssbssssstk.', 'kssssssbbbsssstk.', 'kkkkkkkkkkkkkkkk.'],
};
const ZIV = {
  brod: [['....k....', '...kjk...', '...k.....', '..kiik...', '.kiiiik..', '.kiiiiik.', '....k....', 'kkkkkkkkk', '.kBBCBBk.', '..kkkkk..'], ['....k....', '....kjk..', '...k.....', '..kiik...', '.kiiiik..', '.kiiiiik.', '....k....', 'kkkkkkkkk', '.kBBCBBk.', '..kkkkk..']],
  barka: [['...k..', '..kik.', '.kiiik', '...k..', 'kkkkkk', '.kBBk.', '..kk..'], ['...k..', '..kik.', '.kiiik', '...k..', 'kkkkkk', '.kBBk.', '..kk..']],
  dupin: [['.....', '.....', '.....', 'W...W', '.WWW.'], ['.....', '...kk', '..kDk', '.kDk.', 'W.W..'], ['.....', '.kkk.', 'kDDDk', 'k...k', '.....'], ['.....', 'kk...', 'kDk..', '.kDk.', '..W.W'], ['.....', '.....', '.....', 'W...W', '.WWW.']],
  kit: [['.........', '.........', '.........', '...kkkk..', '..kDDDDk.', '.kDEDDDDk'], ['....W....', '....W....', '...W.W...', '...kkkk..', '..kDDDDk.', '.kDEDDDDk'], ['...W.W...', '..W...W..', '....W....', '...kWkk..', '..kDDDDk.', '.kDEDDDDk'], ['..W...W..', '.........', '.........', '...kkkk..', '..kDDDDk.', '.kDEDDDDk']],
  galeb: [['k.k', '.k.'], ['.k.', 'k.k']],
  mlin: [['....k....', '....k....', '....k....', 'kkkkqkkkk', '...kqk...', '..kBBBk..', '..kwwvk..', '..kwbvk..', '..kwwvk..', '..kkkkk..'], ['.k.....k.', '..k...k..', '...k.k...', '....q....', '...kqk...', '..kBBBk..', '.kkwwvkk.', 'k.kwbvk.k', '..kwwvk..', '..kkkkk..']],
  zastavica: [['kkk.', 'kggk', 'kgk.', 'k...', 'k...', 'k...'], ['kk..', 'kgkk', 'kggk', 'k...', 'k...', 'k...']],
};
const ZALT = {
  Dubrovnik: { 0: '..kiik.......', 1: '..kik........' }, Kotor: { 0: '.....kjjk..' }, 'Drač': { 0: '..kjk....', 1: '..kjjk...' },
  Solun: { 1: '..kiJik.', 2: '..kJiJk.' }, Pafos: { 0: '.....kiik' }, Jafa: { 0: '..kik......' }
};
const ZRGB = {}; for (const [k, v] of Object.entries(ZPAL)) ZRGB[k] = hx(v);
/* sličica u malo platno (jednom), da se crta jednim drawImage */
const SPR = new Map();
function spr(rows, flip) {
  const key = rows.join('|') + (flip ? '<' : ''); let c = SPR.get(key); if (c) return c;
  const w = Math.max(...rows.map(r => r.length)), h = rows.length; c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), d = g.createImageData(w, h);
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch === '.') continue; const v = ZRGB[ch], o = (y * w + (flip ? w - 1 - x : x)) * 4; d.data[o] = v[0]; d.data[o + 1] = v[1]; d.data[o + 2] = v[2]; d.data[o + 3] = 255; } });
  g.putImageData(d, 0, 0); SPR.set(key, c); return c;
}
const zKadar = (n, f) => { const s = ZNAM[n], a = ZALT[n]; return f && a ? s.map((r, i) => a[i] || r) : s; };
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
  const T0 = performance.now();
  const D = cfg.podaci, GOAL = cfg.cilj || 1200, zona = cfg.zona || (() => null), likIzvor = cfg.lik || (() => null);
  const G = cfg.postaje.map(s => Object.assign({}, s, D.postaje[s.n] || {})).filter(s => s.lat != null);
  root.classList.add('kar'); root.textContent = '';
  const st = el('div', 'kst'), cv = el('canvas', 'kcv'), lab = el('div', 'klab'), hud = el('div', 'khud'), bub = el('div', 'kbub'), fin = el('div', 'kfin'), lk = el('canvas', 'klik'), zum = el('div', 'kzoom');
  cv.setAttribute('aria-hidden', 'true'); lk.setAttribute('aria-hidden', 'true'); bub.hidden = true; fin.setAttribute('aria-live', 'polite');
  hud.innerHTML = '<div class="kkm"><span></span><i>km</i></div><small></small><p class="kvo" hidden></p><div class="kzn"><b></b><span></span></div><b class="kbrz" hidden>2×</b>';
  fin.innerHTML = '<h3></h3><p class="kop"></p><p class="kjoke"></p><p class="knx"></p>';
  zum.innerHTML = '<button type="button" data-z="+" aria-label="Približi kartu" title="Približi">+</button><button type="button" data-z="-" aria-label="Udalji kartu" title="Udalji">−</button><button type="button" data-z="0" class="kcij" title="Pokaži cijeli put od Rima do Jeruzalema">Cijeli put</button>';
  st.append(cv, lab, hud, bub, zum); lab.append(lk); root.append(st, fin);
  const brz = hud.querySelector('.kbrz');
  const g = cv.getContext('2d'), gl = lk.getContext('2d'), wc = document.createElement('canvas'), wg = wc.getContext('2d');
  const LANDP = new Path2D(D.kopno), BORDP = D.granice ? new Path2D(D.granice) : null;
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
  const T = { hold: 400, morph: 1200, zoom: 900, van: 1200 };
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
      if (leti(L1.v)) { L1.d = 900 + (L1.b - L1.a) * (VF[L1.v] != null ? VF[L1.v] : VOZ[L1.v][2]); continue; }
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
    const nova = G.some(c => c.km > A.prije && c.km <= A.sada), najdulje = nova ? (TP.najdulje_ms || 9000) : 6000;
    const STANKA = 300, sum = legs.reduce((s1, L1) => s1 + L1.d, 0), max = najdulje - STANKA * Math.max(0, legs.length - 1), sc = sum > max ? max / sum : 1;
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
    // na mobitelu je piksel karte jedan CSS piksel (zaslon ima 2-3 prava piksela po CSS pikselu), da znamenitosti stanu jedna uz drugu
    const narrow = W < 640, PX = W > 1300 ? 3 : narrow ? 1 : 2, w = Math.ceil(W / PX), h = Math.ceil(H / PX), dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    wc.width = w; wc.height = h;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p.b[0]); x1 = Math.max(x1, p.b[0]); y0 = Math.min(y0, p.b[1]); y1 = Math.max(y1, p.b[1]); }
    const q = narrow ? 2 / PX : 1, pl = narrow ? 14 * q : 34, pr = narrow ? 16 * q : 40, pt = narrow ? Math.ceil(hud.offsetHeight / PX) + 22 * q : 22, pb = narrow ? 12 * q : 16;
    const k = Math.min((w - pl - pr) / (x1 - x0), (h - pt - pb) / (y1 - y0));
    const ox = pl + ((w - pl - pr) - (x1 - x0) * k) / 2 - x0 * k, oy = pt + ((h - pt - pb) - (y1 - y0) * k) / 2 - y0 * k;
    const sx0 = 12, sx1 = w - 13, sy = Math.round(narrow ? pt + (h - pt) * .45 : h * .56);
    for (const p of pts) { p.m = [ox + p.b[0] * k, oy + p.b[1] * k]; p.s = [sx0 + p.km / GOAL * (sx1 - sx0), sy]; }
    L = { W, H, PX, w, h, k, ox, oy, narrow, dpr, ZF: narrow ? 4 : PX * 3, ZMAX: narrow ? 10 : PX * 5, cs: W > 1300 ? 2 : narrow ? .67 : 1 };
    RUCNO = null; buildMap(); mjeri();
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
    const out = new Uint8ClampedArray(w * h * 4), bg = new Uint8ClampedArray(w * h * 4), shum = [], sjena = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const lat = Math.atan(Math.sinh((D.TY - (y + .5 - oy) / k) / D.S)) * 180 / Math.PI, t1 = cl((44 - lat) / 6) * 16, t2 = cl((38 - lat) / 5) * 16;
      for (let x = 0; x < w; x++) {
        const i = y * w + x, o = i * 4, b = by(x, y); let c;
        if (land[i]) {
          const z = t2 > b ? 's' : t1 > b ? 'm' : 'n', dl = dL[i];
          if (dl <= 1) c = RGB.coast;
          else if (dl === 2) c = RGB[z + '2'];
          else if (bord && bord[i] && (x + y) % 2 === 0) c = RGB.border;
          else { const nz = noise(x, y, 16), v = nz > .64 ? 1 : nz < .3 ? 2 : 0; c = RGB[z + v]; }
        } else {
          const ds = dS[i];
          if (isL(x - 1, y - 1) || (PX < 3 && isL(x - 2, y - 2))) { c = RGB.shadow; sjena[i] = 1; }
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
    /* šume u skupinama (stabla se preklapaju, crtaju se odozada prema naprijed; na sjeveru i uz planine borovi), na jugu rijetke
       masline; sela s crvenim krovovima i prugasta polja oko njih, dalje od obale i izvan šume */
    const latY = y => Math.atan(Math.sinh((D.TY - (y + .5 - oy) / k) / D.S)) * 180 / Math.PI, gor = (D.planine || []).map(([la, lo]) => { const p = proj(la, lo); return [ox + p[0] * k, oy + p[1] * k]; });
    const uzPlaninu = (x, y) => gor.some(([X, Y]) => Math.abs(X - x) < 16 && Math.abs(Y - y) < 10), suma = (x, y) => noise(x + 400, y + 400, 24);
    for (let y = 3; y < h - 1; y += 3) for (let x = 1 + (y / 3 % 2) * 2; x < w - 2; x += 4) {
      const jx = x + Math.floor(hash(x, y * 3) * 3) - 1, jy = y + Math.floor(hash(y, x * 3) * 2), i = jy * w + jx;
      if (jx < 1 || jx >= w - 2 || jy >= h || !land[i] || dL[i] < 4) continue;
      const lat = latY(jy), nz = suma(jx, jy), r = hash(jx * 7, jy * 3);
      if (lat > 38.5 ? nz > .6 && r < .85 : nz > .68 && r < .3) shum.push([jx, jy, lat > 38.5 ? (lat > 44 || uzPlaninu(jx, jy)) && r < .6 ? 'b' : 'd' : 'm']);
    }
    shum.sort((a, b) => a[1] - b[1]);
    for (const [x, y, t] of shum) put(out, w, h, t === 'b' ? BOR : DRVO, x - 1, y - (t === 'b' ? 4 : 3), t === 'm' ? MASB : DRVOB);
    L.dim = [];
    for (let y = 10; y < h - 6; y += 19) for (let x = 8 + (y * 5) % 17; x < w - 10; x += 27) {
      const jx = x + Math.floor(hash(x * 5, y) * 10) - 5, jy = y + Math.floor(hash(y * 5, x) * 8) - 4, i = jy * w + jx;
      if (jx < 6 || jy < 6 || jx > w - 10 || jy > h - 6 || !land[i] || dL[i] < 6 || suma(jx, jy) > .5 || uzPlaninu(jx, jy) || hash(jx, jy * 9) > .42) continue;
      const lat = latY(jy), lon = ((jx - ox) / k - D.TX) / D.S * 180 / Math.PI, r = hash(jx + 11, jy + 5);
      // polja: dva ili tri, lijevo i desno od sela (žito, zeleno, oranica, strnište, a u Dalmaciji i lavanda)
      const lav = lat > 42.9 && lat < 44.6 && lon > 15 && lon < 17.6 && r < .6;
      for (const [fx, fy, n] of [[-9, -1, 0], [5, 1, 1], [-3, 4, 2]]) {
        if (n === 2 && r < .4) continue;
        const X = jx + fx, Y = jy + fy, tip = lav && n === 0 ? 4 : Math.floor(hash(X, Y * 7) * 4), [c1, c2] = POLJA[tip], fw = 5 + (n === 2 ? 1 : 0), fh = 3 + (r > .7 ? 1 : 0);
        for (let q = 0; q < fh; q++) for (let p = 0; p < fw; p++) { const xx = X + p + (q >> 1) * (n === 1 ? 1 : 0), yy = Y + q, ii = yy * w + xx; if (xx < 0 || yy < 0 || xx >= w || yy >= h || !land[ii] || dL[ii] < 3) continue; const cc = q % 2 ? c2 : c1, o = ii * 4; out[o] = cc[0]; out[o + 1] = cc[1]; out[o + 2] = cc[2]; }
      }
      // kućice (dvije do četiri), jedna ponekad s dimnjakom
      const nk = 2 + Math.floor(r * 3);
      for (let q = 0; q < nk; q++) { const hx2 = jx - 3 + q * 3 + (q % 2), hy2 = jy - 2 + (q % 2) * 2 - (q === 3 ? 4 : 0); put(out, w, h, q % 2 ? KUCA2 : KUCA, hx2, hy2, KUCAB); if (q === 0 && hash(jx, jy) < .5) L.dim.push([hx2 + 2, hy2 - 1, hash(jy, jx)]); }
    }
    for (const [lat, lon] of D.planine || []) {
      const p = proj(lat, lon), x = Math.round(ox + p[0] * k), y = Math.round(oy + p[1] * k), ok = (X, Y) => isL(X, Y) && dL[Y * w + X] > 2;
      if (ok(x - 8, y + 4) && ok(x + 8, y + 3)) { put(out, w, h, PLANM, x - 9, y - 1, PLANB); put(out, w, h, PLANM, x + 5, y, PLANB); }
      if (ok(x, y) && ok(x - 4, y + 3) && ok(x + 4, y + 3)) put(out, w, h, PLAN, x - 4, y - 3, PLANB);
    }
    L.map = out; L.bg = bg; L.fb = new ImageData(w, h); L.dS = dS; L.dL = dL; L.land = land; L.ruza = null;
    // ruža vjetrova: prvo slobodno mjesto na otvorenom moru, izvan okvira s brojem, gumba za zum i kartice kraja dana
    const zab = [rel(hud.getBoundingClientRect()), rel(zum.getBoundingClientRect())]; if (!L.narrow) { const r = fin.getBoundingClientRect(); if (r.width) zab.push(rel(r)); }
    for (const [lat, lon] of D.ruza || []) {
      const p = proj(lat, lon), x = Math.round(ox + p[0] * k) - 6, y = Math.round(oy + p[1] * k) - 6;
      if (x < 2 || y < 2 || x + 15 > w || y + 15 > h) continue;
      let sea = true; for (let j = -2; j < 15 && sea; j++) for (let q = -2; q < 15; q++) if (isL(x + q, y + j)) { sea = false; break; }
      const r = [x * PX - 6, y * PX - 6, (x + 13) * PX + 6, (y + 13) * PX + 6];
      if (sea && !zab.some(o => hit(o, r, 0))) { put(out, w, h, RUZA, x, y, RUZAB); L.ruza = [x - 3, y - 3, x + 16, y + 16]; break; }
    }
    /* more u NV kadrova: valovi se kotrljaju i nestaju (svaki u svojoj fazi), a svijetli pojas uz obalu diše i ponegdje zapjeni */
    const ruz = L.ruza, uRuzi = (x, y) => ruz && x > ruz[0] - 7 && x < ruz[2] + 1 && y > ruz[1] - 3 && y < ruz[3] + 1, sites = [], obala = [];
    for (let y = 6; y < h - 4; y += 13) for (let x = 4 + (y * 7) % 11; x < w - 6; x += 23) { const jx = x + Math.floor(hash(x, y) * 8), jy = y + Math.floor(hash(y, x) * 5), i = jy * w + jx; if (i >= 0 && i < w * h && !land[i] && dS[i] > 6 && hash(jx, jy) < .55 && !uRuzi(jx, jy)) sites.push([jx, jy, Math.floor(hash(jx + 7, jy + 3) * NV)]); }
    for (let i = 0; i < w * h; i++) if (!land[i] && dS[i] === 2 && !sjena[i]) obala.push(i);
    L.maps = [];
    for (let f = 0; f < NV; f++) {
      const fr = out.slice();
      for (const i of obala) {
        const x = i % w, y = (i - x) / w, r = hash(x * 3 + 1, y * 5 + 2), o = i * 4;
        const c = f === 2 && r < .14 ? RGB.foam : (f === 1 && r < .45) || (f === 2 && r < .8) || (f === 3 && r < .3) ? RGB.sea0 : null;
        if (c) { fr[o] = c[0]; fr[o + 1] = c[1]; fr[o + 2] = c[2]; }
      }
      for (const [x, y, ph] of sites) { const s = (f + ph) % NV; if (s < 3) put(fr, w, h, VALK[s], x, y, VALB); }
      L.maps.push(fr);
    }
    L.map = L.maps[0];
    postavi(); zivotPostavi(isL, dL);
  }

  /* znamenitosti: svaka postaja dobije svoju sličicu ako stane. Točka postaje je na dnu sličice (može i malo lijevo ili desno
     od sredine); sličica ne smije prekriti drugu znamenitost ni točku druge postaje. Kad nema mjesta (mali zaslon, gusto
     postaje), ostaje crkvica. Redom važnosti: Jeruzalem, Rim, stalne postaje, pa ostale. Desno od sličice je mjesto za zastavicu. */
  function postavi() {
    const { w, h } = L, n = G.length, pri = i => i === n - 1 ? 5 : i === 0 ? 4 : G[i].stalno ? 3 : 1;
    const red = G.map((c, i) => i).sort((a, b) => pri(b) - pri(a) || a - b), tocke = G.map(c => pts[c.idx].m.map(Math.round)), zauz = [];
    const sudar = (b, i) => zauz.some(q => b[0] < q[2] && q[0] < b[2] && b[1] < q[3] && q[1] < b[3]) || tocke.some(([x, y], j) => j !== i && x >= b[0] - 1 && x <= b[2] && y >= b[1] - 1 && y <= b[3]);
    L.zn = new Array(n);
    for (const i of red) {
      const [px, py] = tocke[i], s = ZNAM[G[i].n], izbor = [];
      if (s) izbor.push({ s, big: true });
      izbor.push({ s: i === 0 || i === n - 1 ? KUPOLA : CRKVA, big: false });
      // od mjesta koja ništa ne prekrivaju bira se ono koje najmanje zaklanja mjesto još nepostavljenim susjedima (npr. Jeruzalem
      // ode malo udesno da Jafa stane uz more)
      let naj = null;
      for (const o of izbor) {
        const W = o.s[0].length, H = o.s.length, zW = o.big ? 4 : 0;
        const dxs = o.big ? [0, -1, 1, -2, 2, -3, 3, -4, 4].map(f => Math.round(f * W / 8)) : [0], dys = o.big ? [0, 1, 2, 3] : [0];
        let ns = 1e9;
        for (const dy of dys) for (const dx of dxs) {
          const x0 = o.big ? px - (W >> 1) + dx : px - (W >> 1), y0 = o.big ? py - H + 1 + dy : py - (H >> 1) - (W > 7 ? 1 : 0), bb = [x0, y0, x0 + W + zW, y0 + H];
          if (bb[0] < 0 || bb[1] < 0 || bb[2] > w || bb[3] > h || sudar(bb, i)) continue;
          let sc = Math.abs(dx) * .01 + dy * .02;
          for (const j of red) { if (L.zn[j] || j === i || !ZNAM[G[j].n]) continue; const s2 = ZNAM[G[j].n], [qx, qy] = tocke[j], f = [qx - (s2[0].length >> 1), qy - s2.length + 1, qx + (s2[0].length >> 1) + 5, qy + 1]; sc += Math.max(0, Math.min(bb[2], f[2]) - Math.max(bb[0], f[0])) * Math.max(0, Math.min(bb[3], f[3]) - Math.max(bb[1], f[1])); }
          if (sc < ns) { ns = sc; naj = { ...o, W, H, x0, y0, bb }; }
        }
        if (naj) break;
      }
      if (!naj) { const o = izbor[izbor.length - 1], W = o.s[0].length, H = o.s.length, x0 = px - (W >> 1), y0 = py - (H >> 1) - (W > 7 ? 1 : 0); naj = { ...o, W, H, x0, y0, bb: [x0, y0, x0 + W, y0 + H] }; }
      zauz.push(naj.bb); L.zn[i] = naj;
    }
  }

  /* živa karta: brodovi, dupini, kit, galebovi, vjetrenjače i oblaci. Mjesta su u data/karta.json (zemljopisne koordinate),
     a ovdje se pretvore u piksele karte i provjere (brod i dupin samo na otvorenom moru, vjetrenjača samo na kopnu). */
  function zivotPostavi(isL, dL) {
    const { w, h, k, ox, oy } = L, land = L.land, dS = L.dS, sv = (lat, lon) => { const p = proj(lat, lon); return [Math.round(ox + p[0] * k), Math.round(oy + p[1] * k)]; };
    const un = (x, y) => x >= 0 && y >= 0 && x < w && y < h, more = (x, y, d) => un(x, y) && !land[y * w + x] && dS[y * w + x] >= d;
    L.sc = k * D.S * Math.PI / 180 / 16;   // brzine su zadane za 16 piksela po stupnju (karta na računalu)
    L.brodovi = (D.brodovi || []).map((b, n) => {
      const P2 = b.put.map(([lat, lon]) => sv(lat, lon)), s = [];
      for (let j = 1; j < P2.length; j++) { const [x0, y0] = P2[j - 1], [x1, y1] = P2[j], m = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0))); for (let q = 0; q < m; q++) { const x = Math.round(x0 + (x1 - x0) * q / m), y = Math.round(y0 + (y1 - y0) * q / m); s.push([x, y, more(x, y, 3)]); } }
      return { s, v: ZIV[b.v] ? b.v : 'brod', br: b.br || 3, f: hash(n + 3, 17) };
    }).filter(b => b.s.length > 6);
    L.dupini = (D.dupini || []).map(([lat, lon], n) => { const [x, y] = sv(lat, lon); return more(x, y, 4) ? { x, y, T: 5200 + hash(n, 5) * 4200, f: hash(n, 9) } : null; }).filter(Boolean);
    L.kit = D.kit && (([x, y]) => more(x, y, 4) ? { x, y } : null)(sv(D.kit[0], D.kit[1]));
    L.galebovi = (D.galebovi || []).map(([lat, lon, n], j) => { const [x, y] = sv(lat, lon); return un(x, y) ? { x, y, n: n || 2, f: hash(j, 23) * 6.28, sm: j % 2 ? 1 : -1 } : null; }).filter(Boolean);
    L.mlinovi = (D.mlinovi || []).map(([lat, lon], n) => { const [x, y] = sv(lat, lon); return un(x, y) && isL(x, y) && dL[y * w + x] > 2 ? { x, y, f: n } : null; }).filter(Boolean);
    // oblaci: nekoliko jastučića od krugova, svijetao vrh i plavkast donji rub, sjena koso ispod
    const no = Math.max(2, Math.min(5, Math.round(w * h / 60000)));
    L.oblaci = [];
    for (let n = 0; n < no; n++) {
      // jastučići jedan do drugoga, srednji su najveći; dno oblaka je ravno
      const np = 3 + Math.floor(hash(n, 3) * 3), kr = []; let px = 0;
      for (let j = 0; j < np; j++) { const r = (2.4 + hash(n, j * 5 + 1) * 2.4) * (j === 0 || j === np - 1 ? .75 : 1); kr.push([px + r, -r * .55, r]); px += r * 1.3; }
      let x0 = 1e9, x1 = -1e9, y0 = 1e9; for (const [x, y, r] of kr) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); }
      const dno = 2, W = Math.ceil(x1 - x0) + 1, H = Math.ceil(dno - y0), mask = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x + x0 + .5, Y = y + y0 + .5; if (Y <= dno && kr.some(([cx, cy, r]) => (X - cx) ** 2 + (Y - cy) ** 2 <= r * r)) mask.push([x, y]); }
      const ima = new Set(mask.map(([x, y]) => x + ',' + y)), c = document.createElement('canvas'); c.width = W; c.height = H; const cg = c.getContext('2d');
      for (const [x, y] of mask) { const dno = !ima.has(x + ',' + (y + 1)), vrh = !ima.has(x + ',' + (y - 1)); cg.fillStyle = dno ? '#b9cfe0' : y > H * .55 ? '#dde9f2' : vrh && hash(x, y + n) < .5 ? '#f4f8fb' : '#ffffff'; cg.fillRect(x, y, 1, 1); }
      const rub = mask.map(([x, y]) => [x, y, !(ima.has((x - 1) + ',' + y) && ima.has((x + 1) + ',' + y) && ima.has(x + ',' + (y - 1)) && ima.has(x + ',' + (y + 1)))]);
      L.oblaci.push({ c, W, H, m: rub, x0: hash(n, 31) * (w + 80), y: 8 + Math.floor(hash(n, 37) * Math.max(1, h - 40)), br: 1.1 + hash(n, 41) * 1.1 });
    }
  }
  const oblakX = (o, at) => Math.round(((o.x0 + at / 1000 * o.br * L.sc) % (L.w + 80)) - 40);
  /* sjene oblaka: potamne kartu ispod (rub sjene je točkast) */
  function sjeneOblaka(fb, at) {
    const { w, h } = L;
    for (const o of L.oblaci) {
      const ox2 = oblakX(o, at) + 4, oy2 = o.y + 8;
      for (const [x, y, rub] of o.m) { const X = ox2 + x, Y = oy2 + y; if (X < 0 || Y < 0 || X >= w || Y >= h || (rub && by(X, Y) >= 8)) continue; const q = (Y * w + X) * 4; fb[q] = fb[q] * .8; fb[q + 1] = fb[q + 1] * .82; fb[q + 2] = fb[q + 2] * .86; }
    }
  }
  /* sve što živi ispod puta: vjetrenjače, brodovi s brazdom, dupini, kit i oblaci */
  function zivot(at) {
    for (const o of L.mlinovi) wg.drawImage(spr(ZIV.mlin[Math.floor(at / 240 + o.f) % 2]), o.x - 4, o.y - 9);
    // dim iz dimnjaka: tri dimića se dižu i vjetar ih nosi udesno
    for (const [x, y, f] of L.dim) for (let j = 0; j < 3; j++) { const s = (at / 230 + f * 9 + j * 3) % 9, yy = y - Math.floor(s), xx = x + Math.floor(s / 3); if (s < 7) { wg.fillStyle = s < 3 ? '#f3f1ec' : s < 5 ? '#e2ded5' : '#cfcac0'; wg.fillRect(xx, yy, 1, 1); } }
    for (const b of L.brodovi) {
      const n = b.s.length, d = (at / 1000 * b.br * L.sc + b.f * 2 * n) % (2 * n), nap = d < n, j = Math.min(n - 1, Math.floor(nap ? d : 2 * n - d)), [x, y, ok] = b.s[j];
      if (!ok) continue;
      const j2 = Math.max(0, Math.min(n - 1, j + (nap ? 3 : -3))), lijevo = b.s[j2][0] < x, sl = ZIV[b.v], c = spr(sl[Math.floor(at / 330 + b.f * 5) % 2], lijevo), lj = Math.floor(at / 520 + b.f * 7) % 2;
      wg.drawImage(c, x - (c.width >> 1), y - c.height + 1 + lj);
      // brazda iza krme
      const st = lijevo ? x + (c.width >> 1) + 1 : x - (c.width >> 1) - 2, tk = Math.floor(at / 260) % 2;
      wg.fillStyle = '#e8f6fc'; wg.fillRect(st, y + lj - 1, 1, 1); wg.fillRect(st + (lijevo ? 2 : -2), y + lj - tk, 1, 1);
    }
    for (const o of mirno() ? [] : L.dupini) {
      const c = (at + o.f * o.T) % o.T, cik = Math.floor((at + o.f * o.T) / o.T);
      if (c >= 1000) continue;
      const kd = Math.floor(c / 200), lijevo = cik % 2 === 1, sl = spr(ZIV.dupin[kd], lijevo);
      wg.drawImage(sl, o.x - 2 + (kd - 2) * (lijevo ? -1 : 1), o.y - 4);
    }
    if (L.kit) { const SEQ = [0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 0, 0], kd = SEQ[Math.floor(at / 300) % SEQ.length]; wg.drawImage(spr(ZIV.kit[kd]), L.kit.x - 4, L.kit.y - 5); }
    for (const o of L.oblaci) wg.drawImage(o.c, oblakX(o, at), o.y);
  }
  /* galebovi kruže iznad luka (iznad puta i znamenitosti, ispod natpisa) */
  function galebovi(at) {
    for (const g0 of L.galebovi) for (let j = 0; j < g0.n; j++) {
      const a = g0.sm * at / 1000 * .9 + g0.f + j * 6.28 / g0.n, rx = 7 * Math.max(.7, L.sc), ry = 3 * Math.max(.7, L.sc);
      wg.drawImage(spr(ZIV.galeb[Math.floor(at / 170 + j * 1.7 + g0.f) % 2]), Math.round(g0.x + Math.cos(a) * rx) - 1, Math.round(g0.y - 7 + Math.sin(a) * ry));
    }
  }
  /* postaja: znamenitost iskoči iz tla kad se karta složi (prvo oko mjesta polaska), kod dolaska poskoči i zabije zlatnu zastavicu */
  const dosao = [];
  function postaja(i, P, m, t, cur, at, iskra) {
    const c = G[i], z = L.zn && L.zn[i], prosao = c.km <= cur + 1e-6;
    if (!z || m < 1) { marker(P[c.idx], prosao, i, iskra); return; }
    const big = i === 0 || i === G.length - 1;
    if (!z.big) sprite(wg, z.s, z.x0, z.y0, { k: K.ink, x: prosao ? K.gold : big ? K.dome : K.roof, w: K.cream });
    else {
      const pop = T.hold + T.morph + Math.abs(i - stationAt(A.prije)) * 45, u = cl((t - pop) / 240);
      if (u <= 0) { const [x, y] = pts[c.idx].m.map(Math.round); sprite(wg, big ? KUPOLA : CRKVA, x - (big ? 4 : 3), y - (big ? 5 : 4), { k: K.ink, x: big ? K.dome : K.roof, w: K.cream }); return; }
      const e = u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2, ds = dosao[i];
      let yo = Math.round((1 - e) * z.H);
      if (ds != null && t - ds < 360) yo -= Math.round(Math.sin(Math.PI * (t - ds) / 360) * 2);
      const src = spr(zKadar(c.n, Math.floor(at / (c.n === 'Jafa' ? 640 : 340)) % 2)), vis = z.H - Math.max(0, yo);
      if (vis > 0) wg.drawImage(src, 0, 0, z.W, vis, z.x0, z.y0 + yo, z.W, vis);
      if (u < 1) { wg.fillStyle = K.cream; const yb = z.y0 + z.H - 1 - (u > .5 ? 1 : 0); wg.fillRect(z.x0 - 1 - (u > .5 ? 1 : 0), yb, 1, 1); wg.fillRect(z.x0 + z.W + (u > .5 ? 1 : 0), yb, 1, 1); }
      if (prosao && u >= 1) {
        const vz = ds != null ? Math.round(cl((t - ds) / 300) * 6) : 6;
        if (vz > 0) wg.drawImage(spr(ZIV.zastavica[Math.floor(at / 260) % 2]), 0, 0, 4, vz, z.x0 + z.W, z.y0 + z.H - vz, 4, vz);
      }
    }
    // cilj postignut: oko Jeruzalema stalno svjetlucaju zlatne iskre
    if (iskra == null && i === G.length - 1 && prosao && cur >= GOAL - 1e-6 && z.big) iskra = Math.floor(at / 300);
    if (iskra != null) {
      const f = iskra % 2, [x0, y0, x1, y1] = z.bb, xm = (x0 + x1) >> 1, ym = (y0 + y1) >> 1;
      wg.fillStyle = f ? K.cream : K.gold;
      for (const [x, y] of f ? [[x0 - 2, y0], [x1 + 1, y0], [x0 - 3, y1 - 2], [x1 + 2, y1 - 2]] : [[xm, y0 - 3], [x0 - 3, ym], [x1 + 2, ym], [xm - 4, y0 - 1]]) wg.fillRect(x, y, 1, 1);
    }
  }

  /* kamera: (x, y) je središte u pikselima karte, z koliko CSS piksela ima jedan piksel karte */
  const M = () => pts.map(p => p.m);
  const okvirG = () => L.narrow ? hud.offsetHeight + 6 : 0;           // na mobitelu je okvir s brojem preko vrha karte
  const okvirD = () => L.narrow ? 0 : fin.offsetHeight + 20;         // na računalu je kartica kraja dana dolje
  function kutija(a, b) {
    const P = M(), q = [upTo(P, a).pop(), upTo(P, b).pop()];
    pts.forEach((p, i) => { if (p.km > a && p.km < b) q.push(P[i]); });
    q.push(...uglovi(a, b));
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    return [x0, y0, x1, y1];
  }
  /* uglovi znamenitosti postaja od a do b km (da kadar na kraju ne odreže građevinu) */
  const uglovi = (a, b) => { const o = []; G.forEach((c, i) => { const z = L.zn && L.zn[i]; if (z && c.km >= a - 1e-6 && c.km <= b + 1e-6) o.push([z.bb[0], z.bb[1]], [z.bb[2], z.bb[3]]); }); return o; };
  /* kraj: današnji put i sljedeća postaja, što bliže može */
  function cilj() {
    const i = stationAt(A.sada), nx = G[i + 1], a = Math.min(A.prije, G[i].km), b = nx ? Math.max(A.sada, nx.km) : GOAL, [x0, y0, x1, y1] = kutija(a, b);
    if (L.narrow) {
      const vH = L.H - okvirG() - okvirD(), zx = (L.W - 90) / Math.max(1, x1 - x0), zy = (vH - 70) / Math.max(1, y1 - y0);
      const z = Math.max(L.PX, Math.min(L.ZF - 1, Math.floor(Math.min(zx, zy))));
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - (okvirG() - okvirD()) / 2 / z, z };
    }
    /* računalo: kartica kraja dana zauzima samo donji lijevi kut. Slobodna su dva područja: (a) iznad kartice, cijelom širinom,
       i (b) desno od kartice, cijelom visinom. Kutija puta centrira se u ono koje daje veći zum (cijeli broj); put, postaje
       i hodočasnik ne smiju ići ispod kartice, okvira s brojem ni gumba za zum. */
    const { W, H } = L, fw = fin.offsetWidth, fh = fin.offsetHeight, ok = e => [e.offsetLeft, e.offsetTop, e.offsetLeft + e.offsetWidth, e.offsetTop + e.offsetHeight];
    const fl = fin.offsetLeft - st.offsetLeft - st.clientLeft, ft = fin.offsetTop - st.offsetTop - st.clientTop;
    const zab = [ok(hud), ok(zum), [fl, ft, fl + fw, ft + fh]], hit0 = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
    const P = M(), put = [upTo(P, a).pop(), upTo(P, b).pop(), ...uglovi(a, b)], ep = upTo(P, A.sada).pop(), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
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
  /* natpis uz znamenitost: q je njezin pravokutnik na zaslonu; gore i dolje natpis ima strelicu pa je malo dalje */
  function rectFor(d, q, w, h) {
    const cx = (q[0] + q[2]) / 2, cy = (q[1] + q[3]) / 2, g = d === 'n' || d === 's' ? 7 : 4; let l, t;
    if (d === 'n') { l = cx - w / 2; t = q[1] - g - h; } else if (d === 's') { l = cx - w / 2; t = q[3] + g; } else if (d === 'e') { l = q[2] + g; t = cy - h / 2; } else if (d === 'w') { l = q[0] - g - w; t = cy - h / 2; }
    else { const e = d[1] === 'e', n = d[0] === 'n'; l = e ? q[2] + 1 : q[0] - 1 - w; t = n ? q[1] + 2 - h : q[3] - 2; }
    return [Math.round(l), Math.round(t), Math.round(l + w), Math.round(t + h)];
  }
  /* pravokutnik znamenitosti na zaslonu (sa zastavicom ili bez nje); prije nego se karta složi: krug oko točke */
  function zRect(V, i, sve) {
    const z = L.zn && L.zn[i];
    if (!z) { const [x, y] = sredina(V, pts[G[i].idx].m), r = 4.5 * V.z; return [x - r, y - r, x + r, y + r]; }
    const [a, b] = naZaslon(V, z.x0, z.y0), [c, d] = naZaslon(V, sve ? z.bb[2] : z.x0 + z.W, z.y0 + z.H);
    return [a, b, c, d];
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
    const pos = G.map(c => sredina(V, pts[c.idx].m)), zr = G.map((c, i) => zRect(V, i, false));
    zr.forEach((r, i) => obst.push(zRect(V, i, true)));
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
      const b = labs[i], [lw, lh] = VEL[i] || [b.offsetWidth, b.offsetHeight], [x, y] = pos[i], q = zr[i], gp = 10, mi = VZ[i] > 0, pref = G[i].o || 'e';
      let best = null;
      if (vidljivo && x > 0 && y > 0 && x < W && y < H && (b.classList.contains('on') || (x > uL && y > uT && x < W - uR && y < H - uB && ostaje(pts[G[i].idx].m, G[i])))) {
        const dirs = [b.dataset.d, pref, 'e', 'w', 'n', 's', 'ne', 'nw', 'se', 'sw'];
        // 1. ne prekriva ništa, 2. smije preko puta, 3. važni smiju preko točaka, ali nikad preko drugog natpisa; 4. važni se uguraju u okvir
        for (const lvl of [0, 1, 2]) {
          if (lvl === 2 && !mi) break;
          for (const d of dirs) { if (!d) continue; const r = rectFor(d, q, lw, lh); if (inb(r) && !hard.some(o => hit(o, r, 1)) && (lvl === 2 || !obst.some(o => hit(o, r, 1))) && !(lvl === 0 && road.some(o => hit(o, r, 0)))) { best = [d, r]; break; } }
          if (best) break;
        }
        // ugurani natpis smije se samo malo odmaknuti, inače bi izgledao kao natpis susjedne postaje
        if (!best && mi) { const r = rectFor(pref, q, lw, lh), dx = Math.max(4 - r[0], 0) - Math.max(r[2] - (W - 4), 0), dy = Math.max(4 - r[1], 0) - Math.max(r[3] - (H - 4), 0), r2 = [r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy]; if (Math.abs(dx) <= gp + 10 && Math.abs(dy) <= 18 && !hard.some(o => hit(o, r2, 1))) best = ['', r2]; }
      }
      // histereza: vidljiv natpis bez mjesta ostaje još 300 ms u zadnjem smjeru (prati kameru), pa tek onda nestane;
      // stalna postaja ostaje dok joj je točka u kadru
      let drzi = false;
      if (best) b._bez = null;
      else if (b.classList.contains('on') && vidljivo && x > 0 && y > 0 && x < W && y < H) {
        if (b._bez == null) b._bez = tn;
        if (tn - b._bez < 300 || G[i].stalno) {
          const d = b.dataset.d, o = b._off;
          best = [d, d ? rectFor(d, q, lw, lh) : o ? [x + o[0], y + o[1], x + o[0] + lw, y + o[1] + lh] : rectFor(pref, q, lw, lh)]; drzi = true;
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
    const duboko = r => { for (let yy = r[1]; yy <= r[3]; yy += 4) for (let xx = r[0]; xx <= r[2]; xx += 4) { const lx = Math.floor(V.sx + xx / V.z), ly = Math.floor(V.sy + yy / V.z); if (lx < 0 || ly < 0 || lx >= L.w || ly >= L.h || L.dS[ly * L.w + lx] < 4) return false; } return true; };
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
    const V = L.V || pogled(kamera(last)), r = tocka || !b.dataset.ok ? (([x, y]) => [x - 8, y - 8, x + 8, y + 8])(sredina(V, pts[c.idx].m)) : rel(b.getBoundingClientRect()), bw = bub.offsetWidth, bh = bub.offsetHeight;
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

  /* put: prijeđeno zlatnom prugom trake napretka, ostatak se iz trake raspada u isprekidanu stazu (more: bijela).
     Kad je kamera blizu, pruga je tanja da ne prekrije kartu. Dionice preletjene danas (letovi: [[a, b], ...]) nisu puna
     pruga nego zlatne točke bez ruba, da se vidi gdje se letjelo, a gdje putovalo kopnom. */
  function drawRoute(P, cur, m, tanko, letovi) {
    let smp = m === 1 ? L.smp : null;   // kad je karta gotova, uzorci se računaju jednom po layout()
    if (!smp) {
      smp = []; let dist = 0;
      for (let i = 1; i < pts.length; i++) {
        const a = P[i - 1], b = P[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / .5));
        for (let q = 0; q < n; q++) { const u = q / n; smp.push([Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * u), pts[i - 1].km + (pts[i].km - pts[i - 1].km) * u, pts[i].sea, dist + len * u]); }
        dist += len;
      }
      if (m === 1) L.smp = smp;
    }
    const th = m < .5 ? 3 : tanko ? 1 : 2, hf = th === 3 ? 1 : 0, mt = m * 16;
    const zrak = s => s[2] <= cur && letovi.some(([a, b]) => s[2] > a && s[2] <= b);
    wg.fillStyle = K.ink;
    for (const s of smp) if ((s[2] <= cur || by(s[0], s[1]) >= mt) && !zrak(s)) wg.fillRect(s[0] - hf - 1, s[1] - hf - 1, th + 2, th + 2);
    for (const s of smp) {
      if (zrak(s)) { if (Math.floor(s[4] / 2) % 2 === 0) { wg.fillStyle = K.gold; wg.fillRect(s[0] - hf, s[1] - hf, th, th); } }
      else if (s[2] <= cur) { wg.fillStyle = Math.floor(s[4] / 2) % 4 === 3 ? K.gold2 : K.gold; wg.fillRect(s[0] - hf, s[1] - hf, th, th); }
      else if (by(s[0], s[1]) >= mt) { wg.fillStyle = K.bar; wg.fillRect(s[0] - hf, s[1] - hf, th, th); }
      else if (Math.floor(s[4] / 3) % 2 === 0) { wg.fillStyle = s[3] ? K.foam : K.road; wg.fillRect(s[0], s[1], 1, 1); }
    }
  }
  /* postaja: crkvica ili bazilika; kad hodočasnik stigne, zasvjetluca */
  function marker(p, on, i, iskra) {
    const x = Math.round(p[0]), y = Math.round(p[1]), big = i === 0 || i === G.length - 1;
    if (big) { sprite(wg, KUPOLA, x - 4, y - 5, { k: K.ink, x: on ? K.gold : K.dome, w: K.cream }); if (i === G.length - 1) { wg.fillStyle = K.ink; wg.fillRect(x - 1, y - 11, 3, 6); wg.fillRect(x - 2, y - 10, 5, 3); wg.fillStyle = K.gold; wg.fillRect(x, y - 10, 1, 4); wg.fillRect(x - 1, y - 9, 3, 1); } }
    else sprite(wg, CRKVA, x - 3, y - 4, { k: K.ink, x: on ? K.gold : K.roof, w: K.cream });
    if (iskra != null) {
      const f = iskra % 2, d = big ? 2 : 1;
      wg.fillStyle = f ? K.cream : K.gold;
      for (const [dx, dy] of f ? [[-5, -6], [5, -6], [-6, 1], [6, 1]] : [[0, -8], [-7, -3], [7, -3], [0, 3]]) wg.fillRect(x + dx * d / 1, y + dy - (big && dy < 0 ? 2 : 0), 1, 1);
    }
  }

  /* vozilo iz igre (Scena.thumb, s hodočasnikom i Isusom za volanom), okrenuto prema smjeru vožnje */
  const VCACHE = {};
  const vozilo = v => { if (!(v in VCACHE)) { try { VCACHE[v] = cfg.vozilo ? cfg.vozilo(v, L.cs) : null; } catch (e) { VCACHE[v] = null; } } const c = VCACHE[v]; return c && c.width ? c : null; };
  const crtajLk = (W, H, s, x, y) => { const dpr = L.dpr; if (lk.width !== W * s || lk.height !== H * s) { lk.width = W * s; lk.height = H * s; lk.style.width = W * s / dpr + 'px'; lk.style.height = H * s / dpr + 'px'; } lk.style.visibility = 'visible'; lk.style.transform = `translate(${x}px,${y}px)`; return [x, y, x + W * s / dpr, y + H * s / dpr]; };
  function crtajVozilo(c, sx, sy, lijevo, poskok) {
    const dpr = L.dpr, s = c.__predZ ? 1 : Math.max(1, Math.round(dpr * L.cs)), W = c.width, H = c.height;
    const r = crtajLk(W, H, s, Math.round(sx - W * s / dpr / 2), Math.round(sy - H * s / dpr - (poskok || 0)));
    gl.imageSmoothingEnabled = false; gl.clearRect(0, 0, lk.width, lk.height); gl.save();
    if (lijevo) { gl.translate(lk.width, 0); gl.scale(-1, 1); }
    gl.drawImage(c, 0, 0, W, H, 0, 0, W * s, H * s); gl.restore();
    return r;
  }
  /* igračev lik: hoda udesno ili ulijevo, a na kraju maše sprijeda (isto mjerilo kao vozila) */
  function crtajLik(Lk, sx, sy, kadar, lijevo) {
    const dpr = L.dpr, s = Lk.k ? dpr * L.cs * Lk.k : Math.max(1, Math.round(dpr * L.cs)), W = Lk.W, H = Lk.H;
    const [col, row, sid] = kadar === 'mah' ? [4 + mah, 0, Lk.sid.fu] : [kadar, lijevo ? 2 : 1, Lk.sid.hod];
    const ax = kadar !== 'mah' && lijevo ? W - 1 - sid[0] : sid[0];
    const r = crtajLk(W, H, s, Math.round(sx - (ax + .5) * s / dpr), Math.round(sy - (sid[1] + 1) * s / dpr));
    gl.imageSmoothingEnabled = !!Lk.k; gl.imageSmoothingQuality = 'high'; gl.clearRect(0, 0, lk.width, lk.height);
    gl.drawImage(Lk.sh, col * W, row * H, W, H, 0, 0, W * s, H * s);
    return r;
  }

  function frame(t) {
    if (!L) return;
    const { w, h } = L, m = io(cl((t - T.hold) / T.morph)), rv = cl((t - T.hold - 150) / (T.morph - 150)), fb = L.fb.data;
    const V = pogled(kamera(t)); L.V = V;
    cv.classList.toggle('blizu', V.z > L.PX + .01);
    // at: pravo vrijeme za život karte (valovi, brodovi, oblaci), neovisno o ubrzanju vožnje; uz smanjeno kretanje sve miruje
    const at = mirno() ? 0 : performance.now() - T0, MP = L.maps[Math.floor(at / 420) % L.maps.length];
    if (rv <= 0) fb.set(L.bg); else if (rv >= 1) { fb.set(MP); sjeneOblaka(fb, at); }
    else { const th = rv * 16; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, s = by(x, y) < th ? MP : L.bg; fb[o] = s[o]; fb[o + 1] = s[o + 1]; fb[o + 2] = s[o + 2]; fb[o + 3] = 255; } }
    wg.putImageData(L.fb, 0, 0);
    if (rv >= 1) zivot(at);
    const P = pts.map(p => [p.s[0] + (p.m[0] - p.s[0]) * m, p.s[1] + (p.m[1] - p.s[1]) * m]);
    const TD = travelDur(), tau = t - trStart(), ST = stanje(tau), cur = ST.km, kraj = tau >= TD;
    const letovi = (TEMPO ? TEMPO.legs : []).filter(L1 => leti(L1.v) && L1.a <= cur).map(L1 => [L1.a, L1.b]);
    drawRoute(P, cur, m, V.z >= L.PX * 2, letovi);
    const tik = Math.floor(t / 140);
    G.forEach((c, i) => { if (!kraj && tau > 0 && c.km > A.prije + 1e-6 && cur >= c.km && dosao[i] == null) dosao[i] = t; });
    G.forEach((c, i) => postaja(i, P, m, t, cur, at, !kraj && tau > 0 && c.km > A.prije + 1e-6 && cur >= c.km && cur - c.km < 12 ? tik : null));
    // letovi: tanki svijetli isprekidani luk preko karte, s malom sjenom (završeni ostaju, prigušeni)
    for (const L1 of TEMPO ? TEMPO.legs : []) {
      if (!leti(L1.v) || L1.t0 > tau) continue;
      const q = luk(P, L1), do_ = Math.min(1, (tau - L1.t0) / (L1.d || 1)), tc = [];
      for (let u = 0, n = 0; u <= do_; u += .008, n++) { if (n % 4 > 1) continue; const [x, y, a] = naLuku(q, u); tc.push([Math.round(x), Math.round(y - a)]); }
      wg.globalAlpha = L1.t1 <= tau ? .6 : 1;
      wg.fillStyle = 'rgba(31,23,36,.3)'; for (const [X, Y] of tc) wg.fillRect(X, Y + 1, 1, 1);
      wg.fillStyle = K.cream; for (const [X, Y] of tc) wg.fillRect(X, Y, 1, 1);
      wg.globalAlpha = 1;
    }
    if (rv >= 1) galebovi(at);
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
        wg.fillStyle = j === 1 ? K.cream : '#e6d9b8'; wg.fillRect(Math.round(p[0] + (r - .5) * 2), Math.round(p[1]) - (r > .6 ? 1 : 0), 1, 1);
      }
    }
    const ex = Math.round(e[0]), ey = Math.round(e[1]);
    wg.fillStyle = 'rgba(31,23,36,.35)'; wg.fillRect(ex - (alt ? 2 : 3), ey + 1, alt ? 5 : 7, 1);
    const vc = vozi && v !== 'walk' ? vozilo(v) : null, Lk = vc ? null : likIzvor(), mali = !vc && !(Lk && Lk.sh);
    if (mali) sprite(wg, LIKR, ex - 4, ey - 10, LIKRB);
    // kamera: dio karte, uvećan cijelim pikselima zaslona (bez zaglađivanja)
    const dpr = L.dpr, zd = V.z * dpr;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#14323d'; g.fillRect(0, 0, cv.width, cv.height);
    const ix = Math.max(0, Math.floor(V.sx)), iy = Math.max(0, Math.floor(V.sy)), cw = Math.min(w - ix, Math.ceil(V.sw) + 2), chh = Math.min(h - iy, Math.ceil(V.sh) + 2);
    g.drawImage(wc, ix, iy, cw, chh, Math.round((ix - V.sx) * zd), Math.round((iy - V.sy) * zd), Math.round(cw * zd), Math.round(chh * zd));
    // lik ili vozilo preko karte, u mjerilu igre
    const [qx, qy] = naZaslon(V, ex + .5, ey + .5);
    let vr = null;
    if (vc) vr = crtajVozilo(vc, qx, qy + 4 - alt * V.z, lijevo, leti(v) ? 0 : Math.floor(t / 110) % 2);
    else if (!mali) vr = crtajLik(Lk, qx, qy + 2, kraj ? 'mah' : vozi ? Math.floor(hodano / 2.2) % 8 : 0, lijevo);
    else { lk.style.visibility = 'hidden'; vr = [qx - 5 * V.z, qy - 11 * V.z, qx + 5 * V.z, qy + V.z]; }
    const finOn = kraj && tau >= TD + T.van - 250;
    // koje postaje imaju pun natpis ovisi o tome je li vožnja gotova (odmah, i kod preskoka na kraj)
    // i gdje je hodočasnik (od sljedećeg kadra, da se natpis u istom kadru ne smanji i sakrije)
    const cs = kraj ? -1 : stationAt(cur);
    if (kraj !== KRAJ) { curSt = cs; KRAJ = kraj; mjeri(); }
    const tz = T.hold + T.morph;
    natpisi(V, t >= tz, vr, finOn, !RUCNO && t >= tz && t < trStart() ? pogled(kamera(trStart())) : null);
    if (cs !== curSt) { curSt = cs; mjeri(); }
    const now = stationAt(A.sada);
    labs.forEach((b, i) => {
      const stig = !kraj && tau > 0 && G[i].km > A.prije + 1e-6 && cur >= G[i].km && cur - G[i].km < 12;
      if (b.classList.contains('stig') !== stig) b.classList.toggle('stig', stig);
      if (b.classList.contains('kl-danas') !== (i === now && kraj)) b.classList.toggle('kl-danas', i === now && kraj);
    });
    hud.querySelector('.kkm span').textContent = fmt(cur);
    const vo = hud.querySelector('.kvo'), vt = vozi ? `${VOZ[ST.leg.v][0]} · +${fmt(ST.leg.b - ST.leg.a)} km` : '';
    if (vo.textContent !== vt) { vo.textContent = vt; vo.hidden = !vt; }
    const z = zona(cur); hud.querySelector('.kzn b').textContent = z ? z.n : ''; hud.querySelector('.kzn span').textContent = z ? z.d : '';
    fin.classList.toggle('on', finOn);
  }

  /* ručna kamera: gumbi, kotačić, povlačenje i dva prsta; zum se smiri na cijeli broj da pikseli ostanu oštri */
  let anim = 0;
  function idi(c2, ms = 280) {
    if (!L) return;
    const od = norm(RUCNO || kamera(last)), cilj2 = norm(c2), t1 = performance.now(); cancelAnimationFrame(anim);
    const korak = now => { const u = io(cl((now - t1) / ms)); RUCNO = { x: od.x + (cilj2.x - od.x) * u, y: od.y + (cilj2.y - od.y) * u, z: od.z * Math.pow(cilj2.z / od.z, u) }; frame(last); if (u < 1) anim = requestAnimationFrame(korak); };
    anim = requestAnimationFrame(korak);
  }
  const oko = (c, px, py, z) => { const V = pogled(c), wx = V.sx + px / V.z, wy = V.sy + py / V.z; return norm({ x: wx - (px - L.W / 2) / z, y: wy - (py - L.H / 2) / z, z }); };
  const zCijeli = z => Math.max(L.PX, Math.min(L.ZMAX, Math.round(z)));
  zum.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !L) return; e.stopPropagation(); bub.hidden = true;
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
      let best = -1, bd = 16; G.forEach((c, i) => { const [sx, sy] = sredina(V, pts[c.idx].m), q = zRect(V, i, false), d = x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3] ? 0 : Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = i; } });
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
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)'), mirno = () => !!(reduce && reduce.matches);
  /* karta živi i kad vožnja stane: pikselni koraci, oko 11 sličica u sekundi (dok vožnja traje, crta je glavna petlja) */
  let zraf = 0, zprev = 0;
  const zivi = now => { zraf = requestAnimationFrame(zivi); if (tece || !L || now - zprev < 88) return; zprev = now; frame(last); };
  if (!mirno()) zraf = requestAnimationFrame(zivi);
  let mahT = 0;
  const mahanje = on => { clearInterval(mahT); if (on && !(reduce && reduce.matches)) mahT = setInterval(() => { mah = 1 - mah; frame(last); }, 260); };
  function play(o) {
    if (o) A = { prije: Math.max(0, Math.min(GOAL, +o.prije || 0)), sada: Math.max(0, Math.min(GOAL, +o.sada || 0)),
      dionice: (o.dionice || []).filter(d => d && d.v && +d.km > 0).map(d => ({ v: String(d.v), km: +d.km })) };
    if (A.sada < A.prije) A.prije = A.sada;
    cancelAnimationFrame(raf); cancelAnimationFrame(anim); mahanje(false); mah = 0; bub.hidden = true;
    labs.forEach(b => { b.dataset.d = ''; b._bez = null; b._skriven = undefined; b._off = null; b.classList.remove('on', 'stig', 'kl-danas', 'bezpop'); });
    curSt = -1; KRAJ = false; brzina = 1; brz.hidden = true; dosao.length = 0;
    tempo(); setFin(); layout(); RUCNO = null;
    if (reduce && reduce.matches) { skip(); return; }
    // vrijeme se zbraja, da dodir može ubrzati animaciju
    const end = endT(); let prev = performance.now(); last = 0; tece = true;
    const step = now => { last += Math.max(0, now - prev) * brzina; prev = now; frame(last); if (last < end) raf = requestAnimationFrame(step); else { gotovo(); mahanje(true); } };
    raf = requestAnimationFrame(step);
  }
  const gotovo = () => { tece = false; brzina = 1; brz.hidden = true; };
  function dodir() { if (brzina === 1) { brzina = 2; brz.hidden = false; } else skip(); }
  function skip() { cancelAnimationFrame(raf); cancelAnimationFrame(anim); gotovo(); RUCNO = null; last = endT(); frame(last); mahanje(true); }
  const ro = new ResizeObserver(() => { layout(); frame(last); }); ro.observe(st);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (L) { mjeri(); frame(last); } });
  return { play, skip, osvjezi() { frame(last); }, destroy() { cancelAnimationFrame(raf); cancelAnimationFrame(anim); cancelAnimationFrame(zraf); mahanje(false); ro.disconnect(); root.textContent = ''; } };
}

/* U igri: modal s kartom današnjeg puta i igračevim likom iz ormara */
let PODACI = null, KTL = null, NAZ = null;   // NAZ: što igra radi kad se karta zatvori (na kraju dana: stranica s rezultatom)
const podaci = () => PODACI || (PODACI = window.KARTA_PODACI ? Promise.resolve(window.KARTA_PODACI) : fetch('data/karta.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { PODACI = null; throw e; }));
function zatvori() { const M = document.getElementById('karta'); if (KTL) { KTL.destroy(); KTL = null; } if (M) { M.hidden = true; M.textContent = ''; } const f = NAZ; NAZ = null; if (f) f(); }
async function otvori(o = {}) {
  const M = document.getElementById('karta'); if (!M || !window.Scena) { if (o.naZatvori) o.naZatvori(); return; }
  NAZ = o.naZatvori || null;
  M.innerHTML = `<div class="card kcard" role="dialog" aria-modal="true" aria-labelledby="kartaT"><div class="ktop"><h2 class="px" id="kartaT">Današnji put na karti</h2><button class="btn ${o.zatvori ? 'gold' : 'line'} mali" type="button" data-a="x">${o.zatvori || 'Zatvori'}</button></div>
    <div class="kmount"><p class="ref">Učitavam kartu…</p></div><div class="row kdno"><button class="btn gold mali" type="button" data-a="ponovi">Ponovi</button><button class="btn line mali" type="button" data-a="kraj">Preskoči na kraj</button></div></div>`;
  M.hidden = false;
  M.onclick = e => { const a = e.target.closest('[data-a]'); if (e.target === M || (a && a.dataset.a === 'x')) zatvori(); else if (a && KTL) a.dataset.a === 'ponovi' ? KTL.play() : KTL.skip(); };
  try {
    const D = await podaci(); if (M.hidden) return;
    KTL = mount(M.querySelector('.kmount'), { podaci: D, postaje: Scena.ST, cilj: Scena.GOAL, zona: km => Scena.zoneAt(km), lik: () => Scena.likKarta ? Scena.likKarta() : null, vozilo: (v, z) => { const c = Scena.thumb(v, true, z || 1); if (z) c.__predZ = true; return c; } });
    KTL.play({ prije: o.prije || 0, sada: o.sada || 0, dionice: o.dionice || [] });
  } catch (e) { const k = M.querySelector('.kmount'); if (k) k.innerHTML = '<p class="ref">Karta se nije učitala. Pokušaj ponovno malo kasnije.</p>'; }
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const M = document.getElementById('karta'); if (M && !M.hidden) zatvori(); } });
window.Karta = { otvori, zatvori, mount, podaci };
}
