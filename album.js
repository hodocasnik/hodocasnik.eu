/* Hodočasnik: Album svetaca. Deset svetaca s postaja puta od Rima do Jeruzalema; svaki je slagalica od 9 dijelova.
   Album kreće zaključan: svaki završeni dnevni put od ALBUM_OD donosi točno jedan dio, i to nasumičnog sveca
   (danas sv. Duje, sutra sv. Franjo…). Da prvi svetac ne čeka dva mjeseca, dijelovi dolaze od najviše OTVORENIH svetaca
   odjednom; kad se jedan složi, otvori se sljedeći nasumični. Kao i ormar, sve se računa iz završenih dnevnih putova
   (hodocasnik2:GGGG-MM-DD, presuđuje ih poslužitelj, Veza.uskladi), pa se dio ne može dobiti dvaput ni unaprijed.
   U pregledniku se pamti samo koliko je dijelova preuzeto (animacija) i sjeme nasumičnog redoslijeda.
   Sveci su chibi likovi iz istog generatora kao hodočasnik, Isus i Gospa (alati/likovi/sveci.py → likovi/sveci.png).
   Sličice, dijelovi, iskre i poleđina crtaju se hibridno kao vozila i karta: piksel-crtež se dvaput poveća algoritmom
   Scale2x, glatko razvuče i dobije tanki obris i odsjaje. Iza sveca je znamenitost njegove postaje iz same igre
   (Scena.znamenitost); Padove nema u igri, pa je bazilika Il Santo nacrtana ovdje.
   Karizme su opisane u albumu; u igri počinju djelovati kad ih poslužitelj nauči (KARIZME_RADE). */
{
const SCN = window.Scena;
const KARIZME_RADE = false;
const ALBUM_OD = '2026-12-08';   // dani prije ovoga ne donose dijelove
const OTVORENIH = 3;               // od koliko svetaca odjednom dolaze dijelovi (10 = posve nasumično, prvi svetac tek za ~50 dana)
const KEY = 'hodocasnik2:album';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 120) : ms));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const DPR = Math.min(3, window.devicePixelRatio || 1);
const jd = (n, a, b, c) => { const m = n % 10, s = n % 100; return m === 1 && s !== 11 ? a : m >= 2 && m <= 4 && (s < 12 || s > 14) ? b : c; };

/* ===== SVECI (redom puta) ===== zn: grad iz scene i izrez znamenitosti (x, y, w, h u pikselima scene) */
const SV = [
  { id: 'petar', ime: 'Sv. Petar', gen: 'sv. Petra', postaja: 'Rim', zn: ['Rim', [30, -6, 130, 174]], kar: 'Stijena', opis: 'Pitanja iz teme <b>Crkva</b> donose 25 % više kilometara.',
    zasto: 'Isus je Petra nazvao stijenom na kojoj gradi svoju Crkvu (usp. Mt 16,18).', zivot: 'Ribar iz Galileje i prvi papa. Pokopan je u Rimu, gdje danas stoji Bazilika sv. Petra.',
    nebo: ['#8fb4d8', '#f3d9b0'], tlo: '#d8ccae' },
  { id: 'franjo', ime: 'Sv. Franjo Asiški', gen: 'sv. Franje', postaja: 'Asiz', zn: ['Asiz', [100, 40, 100, 148]], kar: 'Brat magarac', opis: '<b>Hodanje</b> vrijedi kao <b>Magarac</b>: čest odgovor daje 30 km umjesto 12.',
    zasto: 'Franjo je svoje tijelo od milja zvao „brat magarac”.', zivot: 'Siromašak iz Asiza. Propovijedao je pticama, a na La Verni primio Kristove rane.',
    nebo: ['#9cc3dc', '#f1e2bd'], tlo: '#b9c98a' },
  { id: 'klara', ime: 'Sv. Klara', gen: 'sv. Klare', postaja: 'Asiz', zn: ['Asiz', [292, 52, 92, 136]], kar: 'Monstranca', opis: 'Jednom dnevno, kad istekne vrijeme, dobiješ još <b>15 sekundi</b>.',
    zasto: 'Prema predaji Klara je s Presvetim u ruci zaustavila napad na Asiz.', zivot: 'Franjina sljedbenica iz Asiza i utemeljiteljica klarisa.',
    nebo: ['#b4c4e6', '#f6dccf'], tlo: '#b9c98a' },
  { id: 'antun', ime: 'Sv. Antun Padovanski', gen: 'sv. Antuna', postaja: 'Padova', zn: null, kar: 'Nađeno', opis: 'Preskočeno pitanje ili pitanje kojem je isteklo vrijeme ipak donosi <b>12 km</b> (Hodanje).',
    zasto: 'Sveti Ante pomaže naći ono što je izgubljeno, pa ni izgubljeno pitanje nije sasvim izgubljeno.', zivot: 'Franjevac i veliki propovjednik. Grob mu je u Padovi, u bazilici koju zovu Il Santo.',
    nebo: ['#a7c8e0', '#efe6c8'], tlo: '#d8ccae' },
  { id: 'duje', ime: 'Sv. Duje', gen: 'sv. Duje', postaja: 'Split', zn: ['Split', [150, 8, 114, 178]], kar: 'Zvonik', zlatna: true, opis: 'Rijetki odgovori (<b>Motor, Helikopter i Mlažnjak</b>) donose 20 % više kilometara.',
    zasto: 'Zvonik sv. Duje diže se iznad cijelog Splita, a najviše lete i najrjeđi odgovori. Zlatna sličica albuma.', zivot: 'Biskup Salone i mučenik. Dioklecijanov mauzolej danas je njegova katedrala u Splitu.',
    nebo: ['#f2b85a', '#fde9b8'], tlo: '#e3d4ae' },
  { id: 'vlaho', ime: 'Sv. Vlaho', gen: 'sv. Vlaha', postaja: 'Dubrovnik', zn: ['Dubrovnik', [236, 52, 96, 128]], kar: 'Svijeće', opis: 'Svako pitanje traje <b>4 sekunde dulje</b> (37 umjesto 33).',
    zasto: 'Na blagdan sv. Vlaha grlo se blagoslivlja s dvije prekrižene svijeće.', zivot: 'Biskup i mučenik, zaštitnik Dubrovnika.',
    nebo: ['#7fb0d6', '#d9ecf2'], tlo: '#ddd2b6' },
  { id: 'nikola', ime: 'Sv. Nikola', gen: 'sv. Nikole', postaja: 'Mira', zn: ['Mira', [120, 64, 120, 112]], kar: 'Dar', opis: 'Prvi točan odgovor dana ide <b>vozilom više</b> (npr. Bicikl → Auto).',
    zasto: 'Nikola je potajno darivao siromašne, a i danas donosi darove djeci.', zivot: 'Biskup Mire, zaštitnik djece i pomoraca.',
    nebo: ['#8ec2d8', '#f4e4c0'], tlo: '#d8ccae' },
  { id: 'pavao', ime: 'Sv. Pavao', gen: 'sv. Pavla', postaja: 'Pafos', zn: ['Pafos', [0, 60, 120, 100]], kar: 'Poslanice', opis: 'Pitanja iz teme <b>Biblija</b> donose 25 % više kilometara.',
    zasto: 'Pavlove poslanice velik su dio Novoga zavjeta.', zivot: 'Apostol naroda. Propovijedao je i na Cipru, u Pafosu (usp. Dj 13,6-12).',
    nebo: ['#86bfd9', '#f6e7c4'], tlo: '#e0d3b0' },
  { id: 'josip', ime: 'Sv. Josip', gen: 'sv. Josipa', postaja: 'Sveta Zemlja', zn: ['Jafa', [146, 112, 106, 68]], kar: 'Čuvar', opis: 'Jednom tjedno propušteni dan <b>ne gasi vatricu</b>.',
    zasto: 'Josip je čuvao Svetu obitelj, a zaštitnik je i hrvatskoga naroda.', zivot: 'Marijin zaručnik i Isusov hranitelj, tesar iz Nazareta.',
    nebo: ['#6f86b8', '#f2c48e'], tlo: '#e0cfa4' },
  { id: 'jelena', ime: 'Sv. Jelena Križarica', gen: 'sv. Jelene', postaja: 'Jeruzalem', zn: ['Jeruzalem', [236, 70, 130, 140]], kar: 'Pronalazak Križa', opis: 'Jednom dnevno, kad u pitanju dvaput promašiš, pokaže ti <b>prvo slovo</b> jednog odgovora.',
    zasto: 'Prema predaji Jelena je u Jeruzalemu tražila i pronašla Kristov križ.', zivot: 'Majka cara Konstantina. U Jeruzalemu je dala graditi crkve na svetim mjestima.',
    nebo: ['#e59a6a', '#fbd7a0'], tlo: '#e3d1a6' }
];
const N = 9, COLS = 3, ROWS = 3, CW = 96, CH = 128, CELLW = CW / COLS, CELLH = CH / ROWS, PAD = 11;

/* ===== STANJE: dijelovi iz završenih dnevnih putova ===== */
const ut = k => Date.parse(k + 'T12:00:00Z');
function izvori() {   // popis zarađenih dijelova redom: jedan dio za svaki završeni dnevni put od ALBUM_OD
  const days = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), m = /^hodocasnik2:(\d{4}-\d{2}-\d{2})$/.exec(k || '');
      if (!m) continue;
      const v = store.get(k);
      if (m[1] >= ALBUM_OD && v && v.phase === 'end' && Array.isArray(v.res)) days.push({ d: m[1] });
    }
  } catch (e) { return []; }
  days.sort((a, b) => a.d.localeCompare(b.d));
  return days.slice(0, SV.length * N);
}
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
let A = null;
function sjeme() {   // isto sjeme na svim uređajima istog hodočasnika, ako je prijava već tu
  const p = store.get('hodocasnik2:prijava'), id = p && typeof p.id === 'string' ? p.id : '';
  if (!id) return Math.floor(Math.random() * 1e9);
  let h = 2166136261; for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
function ucitaj() {
  let a = store.get(KEY), novo = false;
  if (!a || a.v !== 2) { a = { v: 2 }; novo = true; }
  if (!Number.isInteger(a.seed)) { a.seed = sjeme(); novo = true; }
  if (!Number.isInteger(a.vidjeno) || a.vidjeno < 0) { a.vidjeno = 0; novo = true; }
  A = a; if (novo) spremi();   // sjeme se pamti odmah, da tajni dio ne promijeni oblik
  return a;
}
const spremi = () => store.set(KEY, A);
const mijesaj = (r, o) => { for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
/* Nasumični redoslijed svih 90 dijelova za ovog igrača: svaki dan dio nasumičnog sveca među OTVORENIH, nasumično mjesto. */
let NIZ = null;
function niz() {
  if (NIZ && NIZ.seed === A.seed) return NIZ.L;
  const r = rnd(A.seed), red = mijesaj(r, [...Array(SV.length).keys()]), otv = red.slice(0, OTVORENIH), slob = SV.map(() => mijesaj(r, [...Array(N).keys()])), L = [];
  let dalje = otv.length;
  while (otv.length) {
    const j = Math.floor(r() * otv.length), si = otv[j];
    L.push([si, slob[si].pop()]);
    if (!slob[si].length) { otv.splice(j, 1); if (dalje < red.length) otv.push(red[dalje++]); }
  }
  NIZ = { seed: A.seed, L }; return L;
}
let IZ = [];
function osvjeziStanje() { ucitaj(); IZ = izvori(); if (A.vidjeno > IZ.length) { A.vidjeno = IZ.length; spremi(); } }
const imaju = si => niz().slice(0, A.vidjeno).filter(p => p[0] === si).map(p => p[1]);
const ceka = () => Math.max(0, IZ.length - A.vidjeno);
const gotovi = () => SV.filter((_, i) => imaju(i).length >= N).length;
const pun = () => A.vidjeno >= SV.length * N;

/* ===== HIBRIDNI PIKSEL (kao HIB u scena.js) ===== */
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
function scale2x(src) {
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, c = cnv(w * 2, h * 2);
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
function odsjaj(A0, D, a = .38) {   // cel-odsjaj gore desno
  const W = A0.width, Hh = A0.height, d = .7 * D, rim = cnv(W, Hh), rg = rim.getContext('2d');
  rg.drawImage(A0, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#ffffff'; rg.fillRect(0, 0, W, Hh);
  rg.globalCompositeOperation = 'destination-out'; rg.drawImage(A0, -d, d);
  const g = A0.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(rim, 0, 0); g.restore();
}
function dorada(A0, D) {   // odsjaj, blaga sjena dolje lijevo i tanki gladak obris
  const W = A0.width, Hh = A0.height, g = A0.getContext('2d'), d = .7 * D;
  odsjaj(A0, D);
  const sh = cnv(W, Hh), sg = sh.getContext('2d');
  sg.drawImage(A0, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#1a1030'; sg.fillRect(0, 0, W, Hh);
  sg.globalCompositeOperation = 'destination-out'; sg.drawImage(A0, d * 1.4, -d * 1.4);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .16; g.drawImage(sh, 0, 0); g.restore();
  const out = cnv(W, Hh), og = out.getContext('2d'), t = .6 * D;
  for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; og.drawImage(A0, Math.cos(a) * t, Math.sin(a) * t); }
  og.globalCompositeOperation = 'source-in'; og.fillStyle = '#2a2032'; og.fillRect(0, 0, W, Hh);
  og.globalCompositeOperation = 'source-over'; og.drawImage(A0, 0, 0);
  return out;
}
const uHibrid = (c, D, plain) => { const up = scale2x(scale2x(c)), A0 = cnv(c.width * D, c.height * D), g = A0.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(up, 0, 0, A0.width, A0.height); return plain ? A0 : dorada(A0, D); };
/* mali piksel-crtač na cijelim pikselima, s rubom od 2 piksela za obris */
function pix(w, h, fn) {
  const c = cnv(w + 4, h + 4), g = c.getContext('2d'); g.translate(2, 2);
  fn({
    R(x, y, ww, hh, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); },
    O(cx, cy, rx, ry, col, top) { ry = ry ?? rx; g.fillStyle = col; for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) { if (top && y > 0) break; const t = 1 - (y * y) / (ry * ry); if (t < 0) continue; const ww = rx * Math.sqrt(t); g.fillRect(Math.round(cx - ww), Math.round(cy + y), Math.max(1, Math.round(ww * 2)), 1); } },
    T(pts, col) {
      const ys = pts.map(p => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)); g.fillStyle = col;
      for (let y = y0; y <= y1; y++) { const yc = y + .5, xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay > yc) !== (by > yc)) xs.push(ax + (yc - ay) * (bx - ax) / (by - ay)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]), 1); }
    }
  });
  return c;
}

/* ===== SLIKE ===== */
let ATLAS = null, PRIPREMA = null;
const ZN = {};
function priprema() {
  if (PRIPREMA) return PRIPREMA;
  PRIPREMA = (async () => {
    ATLAS = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Sveci se nisu učitali.')); i.src = 'likovi/sveci.png?v=1'; });
    try { await document.fonts.load("800 30px 'Baloo 2'"); } catch (e) { }
  })();
  PRIPREMA.catch(() => { PRIPREMA = null; });
  return PRIPREMA;
}
function sprite(i, f = 0) { const c = cnv(68, 100); c.getContext('2d').drawImage(ATLAS, i * 64, f * 96, 64, 96, 2, 2, 64, 96); return c; }
/* Il Santo u Padovi u pikselima scene (Padova nije postaja u igri) */
function padova() {
  return pix(112, 122, P => {
    const BR = '#b9673f', BRl = '#d07e52', BRd = '#94502f', ST = '#ece0c4', STd = '#cdbd99', LD = '#8c97a7', LDl = '#aab4c2', LDd = '#6f7a8a';
    for (const tx of [14, 98]) {
      P.R(tx - 3, 20, 7, 96, '#cdb48c'); P.R(tx + 2, 20, 2, 96, '#a8916c'); P.R(tx - 4, 44, 9, 2, ST); P.R(tx - 4, 70, 9, 2, ST);
      P.R(tx - 1, 26, 2, 7, '#4a3a30'); P.R(tx - 1, 52, 2, 7, '#4a3a30'); P.O(tx, 18, 4.5, 5, LD, true); P.R(tx, 6, 1, 8, LDd); P.O(tx + .5, 6, 1.4, 1.4, '#e8c547');
    }
    P.O(30, 56, 12, 12, LD, true); P.O(82, 56, 12, 12, LD, true); P.O(30, 54, 8, 8, LDl, true); P.O(82, 54, 8, 8, LDl, true);
    P.O(56, 46, 15, 14, LD, true); P.T([[44, 38], [56, 14], [68, 38]], LDd); P.T([[50, 30], [56, 14], [58, 30]], LDl); P.O(56, 13, 1.6, 1.6, '#e8c547');
    for (const x of [30, 82]) { P.R(x - 1, 40, 3, 5, ST); P.O(x + .5, 39, 2, 2, LD, true); }
    P.T([[24, 64], [56, 40], [88, 64]], BR); P.T([[28, 64], [56, 44], [84, 64]], BRl); P.R(24, 64, 64, 54, BR); P.R(24, 64, 4, 54, BRd); P.R(84, 64, 4, 54, BRd);
    for (let i = 0; i < 6; i++) { P.R(31 + i * 9, 68, 6, 9, '#5a3a30'); P.O(34 + i * 9, 68, 3, 2.5, '#5a3a30', true); P.R(30 + i * 9, 78, 8, 1, ST); }
    P.R(24, 64, 64, 2, ST); P.R(24, 80, 64, 2, STd);
    P.O(56, 54, 5, 5, ST); P.O(56, 54, 3, 3, '#6a3a34'); P.R(55, 51, 2, 7, ST); P.R(53, 53, 7, 2, ST);
    for (const [x, w, h] of [[34, 10, 22], [51, 12, 28], [70, 10, 22]]) { P.R(x - 1, 118 - h - 1, w + 2, h + 1, ST); P.R(x, 118 - h + 3, w, h - 3, '#4a2e24'); P.O(x + w / 2, 118 - h + 4, w / 2, w / 2.2, '#4a2e24', true); }
    for (const x of [44, 64]) P.R(x, 84, 2, 34, BRd);
    P.R(0, 118, 112, 4, '#d8ccae'); P.R(0, 118, 112, 1, '#efe6d0');
  });
}
function znamenitost(si) {
  const s = SV[si];
  if (ZN[s.id] !== undefined) return ZN[s.id];
  let z = null;
  try {
    if (!s.zn) z = { c: uHibrid(padova(), 4), D: 4, M: 2, w: 112, h: 122 };
    else if (SCN && SCN.znamenitost) z = SCN.znamenitost(s.zn[0], s.zn[1], 4);
  } catch (e) { z = null; }
  return (ZN[s.id] = z);
}

/* ===== SLAGALICA: oblici dijelova (jezičci su isti za sve igrače) ===== */
const EDGES = SV.map((_, i) => {
  const r = rnd(7919 * (i + 3));
  return { h: [...Array(ROWS - 1)].map(() => [...Array(COLS)].map(() => r() < .5 ? 1 : -1)), v: [...Array(ROWS)].map(() => [...Array(COLS - 1)].map(() => r() < .5 ? 1 : -1)) };
});
const TAB = [[[-8, 0], [-6.6, 2.2], [-3.2, 4.0]], [[-6.2, 7.0], [-5.5, 10.2], [0, 10.2]], [[5.5, 10.2], [6.2, 7.0], [3.2, 4.0]], [[6.6, 2.2], [8, 0], [14, 0]]];
function rubPut(p, A0, B, sOut, nx, ny) {   // rub A0 → B; normala prema van (nx, ny); sOut: 1 jezičac van, -1 utor, 0 ravno
  if (!sOut) { p.lineTo(B[0], B[1]); return; }
  const L = Math.hypot(B[0] - A0[0], B[1] - A0[1]), dx = (B[0] - A0[0]) / L, dy = (B[1] - A0[1]) / L;
  const T = (u, v) => [A0[0] + dx * (L / 2 + u) + nx * v * sOut, A0[1] + dy * (L / 2 + u) + ny * v * sOut];
  p.lineTo(...T(-14, 0));
  for (const [a, b, c] of TAB) p.bezierCurveTo(...T(...a), ...T(...b), ...T(...c));
  p.lineTo(B[0], B[1]);
}
function dioPut(si, k, ox = 0, oy = 0) {
  const c = k % COLS, r = Math.floor(k / COLS), E = EDGES[si], x0 = c * CELLW + ox, y0 = r * CELLH + oy, x1 = x0 + CELLW, y1 = y0 + CELLH;
  const top = r === 0 ? 0 : -E.h[r - 1][c], bot = r === ROWS - 1 ? 0 : E.h[r][c], lef = c === 0 ? 0 : -E.v[r][c - 1], rig = c === COLS - 1 ? 0 : E.v[r][c];
  const p = new Path2D(); p.moveTo(x0, y0);
  rubPut(p, [x0, y0], [x1, y0], top, 0, -1); rubPut(p, [x1, y0], [x1, y1], rig, 1, 0);
  rubPut(p, [x1, y1], [x0, y1], bot, 0, 1); rubPut(p, [x0, y1], [x0, y0], lef, -1, 0);
  p.closePath(); return p;
}

/* ===== SLIČICA SVECA (96×128 jedinica) ===== */
const CACHE = new Map();
const pamti = (k, fn) => { if (!CACHE.has(k)) { if (CACHE.size > 80) CACHE.clear(); CACHE.set(k, fn()); } return CACHE.get(k); };
function svetacH(si, f, U) {   // lik iz generatora već ima pikselni obris: Scale2x, glatko povećanje i odsjaj, bez drugog obrisa
  return pamti(`s${si}|${f}|${U}`, () => { const A0 = uHibrid(sprite(si, f), U, true); odsjaj(A0, U, .3); return A0; });
}
function slicica(si, U, f = 0) {
  return pamti(`k${si}|${U}|${f}`, () => {
    const s = SV[si], c = cnv(CW * U, CH * U), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 108 * U); gr.addColorStop(0, s.nebo[0]); gr.addColorStop(1, s.nebo[1]);
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    g.globalAlpha = .07; g.fillStyle = '#fff'; for (let y = 0; y < 108; y += 6) g.fillRect(0, y * U, c.width, 3 * U); g.globalAlpha = 1;
    const ob = pamti(`o${U}${s.zlatna ? 'z' : ''}`, () => uHibrid(pix(30, 11, P => { const b = s.zlatna ? '#fff3cf' : '#ffffff'; P.O(9, 7, 7, 4, b); P.O(17, 5, 7, 5, b); P.O(24, 7.5, 5.5, 3.5, b); P.R(3, 8, 26, 3, b); P.R(4, 10, 24, 1, '#dfe3ea'); }), U * .9));
    const rr = rnd(31 * si + 5); g.globalAlpha = .9;
    g.drawImage(ob, (2 + rr() * 14) * U, (6 + rr() * 10) * U); g.drawImage(ob, (56 + rr() * 12) * U, (2 + rr() * 6) * U, ob.width * .8, ob.height * .8); g.globalAlpha = 1;
    const z = znamenitost(si);   // znamenitost postaje u daljini, s izmaglicom
    if (z) {
      const sc = Math.min(106 / z.w, 86 / z.h), k = sc * U / z.D, w = z.w * sc, x0 = 48 - w / 2, y0 = 108 - z.h * sc;
      const t = cnv(c.width, c.height), tg = t.getContext('2d'); tg.imageSmoothingQuality = 'high';
      tg.drawImage(z.c, (x0 - z.M * sc) * U, (y0 - z.M * sc) * U, z.c.width * k, z.c.height * k);
      tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = .2; tg.fillStyle = s.nebo[1]; tg.fillRect(0, 0, t.width, t.height);
      g.drawImage(t, 0, 0);
    }
    g.fillStyle = s.tlo; g.fillRect(0, 106 * U, c.width, 22 * U);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 106 * U, c.width, U);
    g.fillStyle = 'rgba(60,40,30,.12)'; g.fillRect(0, 112 * U, c.width, 16 * U);
    const rg = g.createRadialGradient(48 * U, 58 * U, 4 * U, 48 * U, 58 * U, 46 * U);   // svjetlo i zrake iza sveca
    rg.addColorStop(0, 'rgba(255,240,190,.85)'); rg.addColorStop(.45, 'rgba(255,226,150,.35)'); rg.addColorStop(1, 'rgba(255,220,140,0)');
    g.fillStyle = rg; g.fillRect(0, 0, c.width, c.height);
    g.save(); g.translate(48 * U, 58 * U); g.fillStyle = 'rgba(255,236,170,.16)';
    for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(-4 * U, -70 * U); g.lineTo(4 * U, -70 * U); g.closePath(); g.fill(); }
    g.restore();
    g.fillStyle = 'rgba(40,30,40,.28)'; g.beginPath(); g.ellipse(48 * U, 123.5 * U, 17 * U, 3 * U, 0, 0, Math.PI * 2); g.fill();
    g.drawImage(svetacH(si, f, U), 14 * U, 28 * U);
    return c;
  });
}
function silueta(si, U) {   // zaključana sličica: tamna silueta s upitnikom
  return pamti(`x${si}|${U}`, () => {
    const c = cnv(CW * U, CH * U), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#2e3a62'); gr.addColorStop(1, '#1d2440'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    const s = uHibrid(sprite(si), U, true), t = cnv(s.width, s.height), tg = t.getContext('2d');
    tg.drawImage(s, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = '#121833'; tg.fillRect(0, 0, t.width, t.height);
    g.drawImage(t, 14 * U, 28 * U);
    g.fillStyle = 'rgba(255,236,170,.75)'; g.font = `800 ${30 * U}px 'Baloo 2', Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 48 * U, 62 * U);
    return c;
  });
}

/* ===== DIJELOVI ===== */
function dioPlatno(si, k, U) {   // izrez iz sličice s obrisom i odsjajima
  const c = k % COLS, r = Math.floor(k / COLS), x0 = c * CELLW, y0 = r * CELLH;
  const out = cnv((CELLW + PAD * 2) * U, (CELLH + PAD * 2) * U), g = out.getContext('2d');
  g.save(); g.scale(U, U); g.clip(dioPut(si, k, PAD - x0, PAD - y0)); g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(slicica(si, U), (PAD - x0) * U, (PAD - y0) * U); g.restore();
  return dorada(out, U * .9);
}
function poledjina(si, k, U) {   // tamnoplava poleđina s aureolom i križem
  const c = k % COLS, r = Math.floor(k / COLS), x0 = c * CELLW, y0 = r * CELLH;
  const out = cnv((CELLW + PAD * 2) * U, (CELLH + PAD * 2) * U), g = out.getContext('2d'), p = dioPut(si, k, PAD - x0, PAD - y0);
  g.save(); g.scale(U, U);
  const gr = g.createLinearGradient(0, PAD, 0, PAD + CELLH); gr.addColorStop(0, '#34477e'); gr.addColorStop(1, '#1f2a52');
  g.fillStyle = gr; g.fill(p); g.clip(p);
  g.lineWidth = 2.2; g.strokeStyle = SV[si].zlatna ? '#ffd35a' : '#e8c547'; g.stroke(p);
  g.globalAlpha = .1; g.fillStyle = '#fff'; for (let y = 0; y < CELLH + PAD * 2; y += 4) g.fillRect(0, y, CELLW + PAD * 2, 1.5);
  g.restore();
  const em = uHibrid(pix(20, 22, P => { P.O(10, 9, 9, 9, '#f5d76e'); P.O(10, 9, 6.8, 6.8, '#2a3770'); P.R(9, 2, 3, 19, '#ffe9a8'); P.R(5, 7, 11, 3, '#ffe9a8'); P.R(11, 2, 1, 19, '#e0b84a'); P.R(5, 9, 11, 1, '#e0b84a'); }), U * .95);
  g.drawImage(em, out.width / 2 - em.width / 2, out.height / 2 - em.height / 2);
  return dorada(out, U * .9);
}
function prazniDijelovi(si, U, ima) {   // prazni utori
  const c = cnv(CW * U, CH * U), g = c.getContext('2d'); g.scale(U, U);
  for (let k = 0; k < N; k++) {
    if (ima.includes(k)) continue;
    const p = dioPut(si, k);
    g.fillStyle = '#2a3560'; g.fill(p);
    g.save(); g.clip(p); g.lineWidth = 3; g.strokeStyle = 'rgba(8,10,30,.45)'; g.translate(.8, .8); g.stroke(p); g.restore();
    g.lineWidth = .9; g.strokeStyle = 'rgba(160,180,240,.35)'; g.stroke(p);
    const cx = (k % COLS + .5) * CELLW, cy = (Math.floor(k / COLS) + .5) * CELLH;
    g.fillStyle = 'rgba(232,197,71,.42)'; g.fillRect(cx - 1, cy - 6, 2, 12); g.fillRect(cx - 4, cy - 3, 8, 2);
  }
  return c;
}
function ikonaDijela() {
  const U = 2.2 * DPR, c = cnv(54 * U, 54 * U), g = c.getContext('2d'); g.scale(U, U);
  const p = new Path2D(); p.moveTo(11, 11); rubPut(p, [11, 11], [43, 11], 1, 0, -1); rubPut(p, [43, 11], [43, 43], 1, 1, 0); rubPut(p, [43, 43], [11, 43], -1, 0, 1); rubPut(p, [11, 43], [11, 11], 1, -1, 0); p.closePath();
  const gr = g.createLinearGradient(0, 0, 0, 54); gr.addColorStop(0, '#ffd877'); gr.addColorStop(1, '#e0892e'); g.fillStyle = gr; g.fill(p);
  return dorada(c, U * 1.6);
}
const ISKRA = {};
function iskra(U, boja = '#fff1b0') {   // zvjezdica s četiri kraka
  const k = U + boja;
  return ISKRA[k] || (ISKRA[k] = uHibrid(pix(9, 9, P => { P.T([[4.5, 0], [5.6, 3.4], [9, 4.5], [5.6, 5.6], [4.5, 9], [3.4, 5.6], [0, 4.5], [3.4, 3.4]], boja); P.R(4, 4, 1, 1, '#ffffff'); }), U, true));
}
const kopija = (src, w, h) => { const c = cnv(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); if (w) { c.style.width = w + 'px'; c.style.height = h + 'px'; } return c; };

/* ===== OKVIR SVECA ===== */
function velicina(max = 2.45) { const vw = Math.min(innerWidth, 440); return Math.max(1.4, Math.min(max, (vw - 76) / CW)); }
function okvir(si, u, opt = {}) {   // u: CSS piksela po jedinici sličice
  const U = u * DPR, s = SV[si], ima = imaju(si);
  const o = el('div', 'al-okvir' + (s.zlatna ? ' zlatna' : '')), un = el('div', 'al-unutra');
  un.style.width = CW * u + 'px'; un.style.height = CH * u + 'px'; o.appendChild(un);
  if (ima.length >= N) un.appendChild(kopija(slicica(si, U), CW * u, CH * u));
  else if (!ima.length && opt.silueta) un.appendChild(kopija(silueta(si, U), CW * u, CH * u));
  else {
    const pr = prazniDijelovi(si, U, ima); pr.style.cssText = `width:${CW * u}px;height:${CH * u}px`; pr.className = 'al-prazno'; un.appendChild(pr);
    ima.forEach(k => un.appendChild(dioEl(si, k, u)));
  }
  o.appendChild(el('div', 'al-plocica', `<small>${esc(s.postaja)}</small>${esc(s.ime)}`));
  return o;
}
function dioEl(si, k, u) {
  const d = dioPlatno(si, k, u * DPR), c = k % COLS, r = Math.floor(k / COLS);
  d.className = 'al-dio'; d.dataset.k = k;
  d.style.cssText = `left:${(c * CELLW - PAD) * u}px;top:${(r * CELLH - PAD) * u}px;width:${(CELLW + PAD * 2) * u}px;height:${(CELLH + PAD * 2) * u}px`;
  return d;
}

/* ===== PROZOR ALBUMA ===== */
const box = $('#album'), btn = $('#albumBtn');
let zauzet = false, kamo = null;
const poz = () => box.querySelector('.al-poz');
function vrh() { const b = box.querySelector('#alBr'); if (b) b.textContent = `${gotovi()}/${SV.length}`; }
function tockica() {
  if (!btn) return;
  const n = ceka(); btn.classList.toggle('new', n > 0);
  const t = n ? `Album svetaca: ${n} ${jd(n, 'novi dio', 'nova dijela', 'novih dijelova')}` : 'Album svetaca';
  btn.setAttribute('aria-label', t); btn.title = t;
}
async function otvori(nacin) {
  if (!box) return;
  osvjeziStanje();
  kamo = document.activeElement;
  box.innerHTML = `<div class="al" role="dialog" aria-modal="true" aria-labelledby="alT">
    <div class="al-vrh"><h2 id="alT"><small>Hodočasnik</small>Album svetaca</h2><span class="al-chip" title="Složeni sveci">✦ <span id="alBr">0/10</span></span><button class="al-x" type="button" id="alX">Zatvori</button></div>
    <div class="al-poz" aria-live="polite"><p class="al-msg">Otvaram album…</p></div></div>`;
  box.hidden = false; document.documentElement.classList.add('al-otvoren');
  box.querySelector('#alX').onclick = zatvori; vrh();
  try { await priprema(); } catch (e) { poz().innerHTML = `<p class="al-msg">${esc(e.message)} Osvježi stranicu.</p>`; return; }
  if (nacin === 'album' || !ceka()) album(); else ekranDio();
  box.querySelector('#alX').focus({ preventScroll: true });
}
function zatvori() {
  if (!box || box.hidden) return;
  box.hidden = true; box.innerHTML = ''; zauzet = false; document.documentElement.classList.remove('al-otvoren');
  tockica(); if (zadnjiKraj) kraj(...zadnjiKraj);
  if (kamo && kamo.focus && document.contains(kamo)) kamo.focus({ preventScroll: true });
}
if (btn && box) {
  btn.onclick = () => otvori();
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden && !zauzet) { const m = box.querySelector('.al-modal'); if (m) m.remove(); else zatvori(); } });
}

/* ekran prije preuzimanja: odakle je dio i koliko ih čeka */
const datum = d => { const [y, m, dd] = d.split('-'); return `${+dd}. ${+m}.`; };
function ekranDio() {
  const P = poz(); P.innerHTML = ''; vrh();
  if (pun()) { P.appendChild(el('div', 'al-ploca al-ulaz', `<div class="al-nad">Album svetaca</div><h3>Album je pun!</h3><p>Svih deset svetaca putuje s tobom.</p>`)); return; }
  if (!ceka()) { album(); return; }
  const iz = IZ[A.vidjeno], ostalo = ceka(), [si, k] = niz()[A.vidjeno];
  const p = el('div', 'al-ploca al-ulaz', `<div class="al-nad">Završeni put · ${datum(iz.d)}</div>
    <h3>Novi dio slagalice!</h3>
    <div class="al-mini"><span class="al-mc"></span><div><b>Čiji je ovaj dio?</b><small>Preuzmi ga i otkrij kojem svecu pripada.</small></div></div>
    <p>Svaki završeni dnevni put donosi jedan dio nasumičnog sveca.${ostalo > 1 ? ` Čeka te ${ostalo} ${jd(ostalo, 'dio', 'dijela', 'dijelova')} za ${ostalo} ${jd(ostalo, 'dan', 'dana', 'dana')}.` : ''}</p>`);
  p.querySelector('.al-mc').appendChild(kopija(poledjina(si, k, 1.5 * DPR), 54 * 1.5, 64.67 * 1.5));
  const b = el('button', 'al-btn', 'Preuzmi dio'); b.type = 'button'; b.onclick = preuzmi;
  const w = el('div', 'al-dno'); w.append(p, b);
  P.appendChild(w); b.focus({ preventScroll: true });
}

/* animacija: poleđina iskoči, zavrti se i otkrije dio, NOVO, dio uleti u svoj utor */
async function preuzmi() {
  if (zauzet || !ceka()) return; zauzet = true;
  try { await animacija(); } finally { zauzet = false; }
}
async function animacija() {
  if (pun() || !ceka()) return;
  const [si, k] = niz()[A.vidjeno], s = SV[si], P = poz();
  const dno = P.querySelector('.al-dno'); if (dno) dno.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(20px)' }], { duration: 260, fill: 'forwards' });
  await wait(240);
  P.innerHTML = '';
  const u = velicina(), BIG = 1.85, ub = u * BIG, Ub = ub * DPR;
  const pr = P.getBoundingClientRect(), dw = (CELLW + PAD * 2) * ub, dh = (CELLH + PAD * 2) * ub;
  const cx = pr.width / 2, cy = Math.min(Math.max(pr.height * .42, dh * .7 + 40), 250);
  const leti = el('div', 'al-leti'), fl = el('div', 'al-flip');
  fl.style.width = dw + 'px'; fl.style.height = dh + 'px';
  const back = poledjina(si, k, Ub), front = dioPlatno(si, k, Ub);
  [back, front].forEach(c => { c.style.width = dw + 'px'; c.style.height = dh + 'px'; });
  front.style.transform = 'rotateY(180deg)'; front.style.visibility = 'hidden'; fl.append(back, front); leti.appendChild(fl);
  leti.style.transform = `translate(${cx - dw / 2}px,${cy - dh / 2}px)`; leti.style.perspective = '900px';
  const sj = el('div', 'al-sjena'); sj.style.top = (cy + dh * .42) + 'px'; sj.style.opacity = 0;
  P.append(sj, leti);
  // 1) poleđina iskoči
  await fl.animate([{ transform: 'scale(.15)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }],
    { duration: 420, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' }).finished;
  await wait(260);
  // 2) vrtnja s prstenovima; lice i poleđina izmjenjuju se po kutu
  const prst = [0, 1].map(i => { const r = el('div', 'al-prsten'), w = dw * (1.35 + i * .35); r.style.cssText = `width:${w}px;height:${w * .42}px;margin:${-w * .21}px 0 0 ${-w / 2}px;left:${cx}px;top:${cy}px`; P.appendChild(r); return r; });
  prst.forEach((r, i) => r.animate([{ transform: `rotate(${i ? 25 : -20}deg) scale(.6)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `rotate(${i ? 385 : -380}deg) scale(1.05)`, opacity: 0 }],
    { duration: 1150, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' }));
  fl.getAnimations().forEach(a => a.cancel()); fl.style.opacity = 1;
  await new Promise(res => {
    const T = reduce ? 1 : 1200, t0 = performance.now(), ease = t => 1 - Math.pow(1 - t, 3);
    const korak = now => {
      const t = Math.min(1, (now - t0) / T), a = 900 * ease(t), sc = 1 - .08 * Math.sin(Math.PI * t), vid = Math.cos(a * Math.PI / 180) >= 0;
      fl.style.transform = `scale(${sc}) rotateY(${a}deg)`; back.style.visibility = vid ? 'visible' : 'hidden'; front.style.visibility = vid ? 'hidden' : 'visible';
      if (t < 1) requestAnimationFrame(korak); else res();
    };
    requestAnimationFrame(korak);
  });
  prst.forEach(r => r.remove());
  sj.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: 'forwards' });
  // 3) bljesak, NOVO i iskre; dio lebdi
  const bl = el('div', 'al-bljesak'), bw = dw * 2.2; bl.style.cssText = `left:${cx - bw / 2}px;top:${cy - bw / 2}px;width:${bw}px;height:${bw}px`; P.appendChild(bl);
  bl.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.2)', opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'forwards' }).finished.then(() => bl.remove());
  const nvT = 'translateX(-50%) rotate(-7deg) skewX(-8deg)';
  const nv = el('div', 'al-novo', 'NOVO!'); nv.style.left = cx + 'px'; nv.style.top = Math.max(4, cy - dh / 2 - 58) + 'px'; P.appendChild(nv);
  nv.animate([{ transform: nvT + ' scale(0)' }, { transform: nvT + ' scale(1.25)', offset: .6 }, { transform: nvT + ' scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'forwards' });
  const isk = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + .3, rr = dw * (.62 + (i % 3) * .12), im = iskra(DPR * (1.4 + (i % 2) * .8), i % 3 ? '#fff1b0' : '#ffd36a');
    const e = el('div', 'al-iskra'), c = kopija(im), sz = im.width / DPR; c.style.width = sz + 'px'; e.appendChild(c);
    e.style.left = (cx + Math.cos(a) * rr - sz / 2) + 'px'; e.style.top = (cy + Math.sin(a) * rr * 1.1 - sz / 2) + 'px'; P.appendChild(e); isk.push(e);
    e.animate([{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.2) rotate(45deg)', opacity: 1, offset: .4 }, { transform: 'scale(.4) rotate(90deg)', opacity: .2 }],
      { duration: 900 + (i % 4) * 200, delay: i * 70, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }
  const bob = leti.animate([{ transform: `translate(${cx - dw / 2}px,${cy - dh / 2}px)` }, { transform: `translate(${cx - dw / 2}px,${cy - dh / 2 - 8}px)` }], { duration: 800, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  const sjb = sj.animate([{ transform: 'scale(1)' }, { transform: 'scale(.82)', opacity: .7 }], { duration: 800, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  await wait(1400);
  // 4) okvir sveca dolazi odozdo, a dio leti u svoj utor
  const zona = el('div', 'al-zona'), zr = el('div', 'al-zrake'), nasl = el('div', 'al-slava', '&nbsp;'); nasl.style.visibility = 'hidden';
  zona.append(zr, nasl);
  const ok = okvir(si, u); zona.appendChild(ok);
  const n0 = imaju(si).length;
  const napr = el('div', 'al-napr', `<span class="al-ik"></span><div class="al-traka svj"><i style="width:${n0 / N * 100}%"></i><span>${n0}/${N}</span></div>`);
  napr.querySelector('.al-ik').appendChild(kopija(ikonaDijela()));
  const msg = el('div', 'al-poruka', '&nbsp;'), red = el('div', 'al-red'), b1 = el('button', 'al-btn tamni', 'Album'), b2 = el('button', 'al-btn', 'Dalje');
  b1.type = b2.type = 'button'; red.append(b1, b2); red.style.visibility = 'hidden';
  zona.append(napr, msg, red);
  zona.style.opacity = 0; P.appendChild(zona);
  zona.style.minHeight = (zona.offsetHeight + 64) + 'px';
  const ulaz = zona.animate([{ opacity: 0, transform: 'translateY(60px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1,.4,1)' });
  zona.style.opacity = 1;
  nv.animate([{ opacity: 1 }, { opacity: 0, transform: nvT + ' scale(.6)' }], { duration: 260, fill: 'forwards' });
  isk.forEach(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }));
  sjb.cancel(); sj.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
  await Promise.all([wait(380), ulaz.finished.catch(() => { })]);
  bob.cancel();
  const un = ok.querySelector('.al-unutra'), ur = un.getBoundingClientRect(), prr = P.getBoundingClientRect();
  const c = k % COLS, r = Math.floor(k / COLS);
  const tx = ur.left - prr.left + (c * CELLW - PAD) * u, ty = ur.top - prr.top + (r * CELLH - PAD) * u;
  const sx = cx - dw / 2, sy = cy - dh / 2, mx = (sx + tx) / 2 + (c - 1) * 40, my = Math.min(sy, ty) - 40;
  leti.style.transformOrigin = '0 0';
  await leti.animate([
    { transform: `translate(${sx}px,${sy}px) scale(1)` },
    { transform: `translate(${mx}px,${my}px) scale(${(1 + 1 / BIG) / 2 + .08}) rotate(${c === 0 ? -8 : 8}deg)`, offset: .45 },
    { transform: `translate(${tx}px,${ty}px) scale(${1 / BIG}) rotate(0deg)` }], { duration: 620, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' }).finished;
  // 5) dio sjedne: utor se zatvori, dio poskoči, prsten svjetla
  A.vidjeno++; spremi(); tockica();
  const ima = imaju(si), staro = un.querySelector('.al-prazno'), novo = prazniDijelovi(si, u * DPR, ima);
  novo.style.cssText = staro.style.cssText; novo.className = 'al-prazno'; staro.replaceWith(novo);
  const de = dioEl(si, k, u); un.appendChild(de); leti.remove();
  de.animate([{ transform: 'scale(1.16)', filter: 'brightness(1.5)' }, { transform: 'scale(.97)', filter: 'brightness(1.1)', offset: .55 }, { transform: 'scale(1)', filter: 'none' }], { duration: 420, easing: 'ease-out' });
  const pf = el('div', 'al-bljesak'), pw = CELLW * u * 2.4; pf.style.cssText = `left:${(c + .5) * CELLW * u - pw / 2}px;top:${(r + .5) * CELLH * u - pw / 2}px;width:${pw}px;height:${pw}px`; un.appendChild(pf);
  pf.animate([{ transform: 'scale(.2)', opacity: .95 }, { transform: 'scale(1)', opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }).finished.then(() => pf.remove());
  for (let i = 0; i < 6; i++) {
    const im = iskra(DPR * 1.3), e = el('div', 'al-iskra'), cc = kopija(im), sz = im.width / DPR; cc.style.width = sz + 'px'; e.appendChild(cc);
    const a = i / 6 * Math.PI * 2, x = (c + .5) * CELLW * u, y = (r + .5) * CELLH * u; e.style.left = (x - sz / 2) + 'px'; e.style.top = (y - sz / 2) + 'px'; un.appendChild(e);
    e.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 46}px,${Math.sin(a) * 46}px) scale(1)`, opacity: 0 }], { duration: 640, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'forwards' }).finished.then(() => e.remove());
  }
  const n = ima.length, tr = napr.querySelector('i'), ts = napr.querySelector('span:last-child');
  requestAnimationFrame(() => { tr.style.width = n / N * 100 + '%'; ts.textContent = `${n}/${N}`; });
  vrh();
  await wait(450);
  const dalje = () => (ceka() ? ekranDio() : album());
  const natpis = () => ceka() ? `Sljedeći dio (${ceka()})` : 'U album';
  if (n >= N) { red.remove(); await slava(si, zona, ok, napr, msg, dalje, natpis); return; }
  msg.innerHTML = `Dobio si dio za <b>${esc(s.gen)}</b>!<br>${n === 1 ? 'Novi svetac u albumu. ' : ''}Složi svih devet dijelova i dobij karizmu <b>${esc(s.kar)}</b>.`;
  msg.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, fill: 'forwards' });
  b1.onclick = () => album(); b2.onclick = dalje; b2.textContent = natpis();
  if (!ceka()) { b1.textContent = 'Zatvori'; b1.onclick = zatvori; }
  red.style.visibility = 'visible'; red.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
  b2.focus({ preventScroll: true });
}
/* svetac je složen: šavovi nestanu, zrake, konfeti, svetac diše, karizma */
async function slava(si, zona, ok, napr, msg, dalje, natpis) {
  const s = SV[si], un = ok.querySelector('.al-unutra'), u = parseFloat(un.style.width) / CW, U = u * DPR;
  const full = slicica(si, U), fc = kopija(full, CW * u, CH * u); fc.className = 'al-cijela';
  un.appendChild(fc); await wait(30); fc.style.opacity = 1; zona.querySelector('.al-zrake').classList.add('on');
  ok.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: .35 }, { transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(.2,1.3,.4,1)' });
  konfeti();
  await wait(700);
  disi(fc, si, U);
  const h = zona.querySelector('.al-slava'); h.textContent = `${s.ime} je u albumu!`; h.style.visibility = 'visible';
  h.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.08)', offset: .7 }, { opacity: 1, transform: 'scale(1)' }], { duration: 450, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
  napr.remove(); msg.remove();
  const kz = karizma(si, 'Nova karizma'); zona.appendChild(kz);
  kz.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' });
  const red = el('div', 'al-red'), b1 = el('button', 'al-btn tamni', 'Album'), b2 = el('button', 'al-btn', natpis());
  b1.type = b2.type = 'button'; b1.onclick = () => album(si); b2.onclick = dalje;
  if (!ceka()) { b1.textContent = 'Zatvori'; b1.onclick = zatvori; b2.onclick = () => album(si); }
  red.append(b1, b2); zona.appendChild(red); b2.focus({ preventScroll: true });
}
function karizma(si, nad) {
  const s = SV[si];
  return el('div', 'al-karizma', `<div class="al-nad">${esc(nad)}</div><h3>${esc(s.kar)}</h3><p>${s.opis}</p><p class="z">${esc(s.zasto)}</p>${KARIZME_RADE ? '' : '<p class="al-uskoro">Karizme počinju djelovati na putu uskoro. Do tada ih skupljaš.</p>'}`);
}
function disi(c, si, U) {   // složeni svetac diše: dvije sličice iz generatora
  if (reduce) return;
  const a = slicica(si, U), b = slicica(si, U, 1); let f = 0;
  const t = setInterval(() => { if (!c.isConnected) return clearInterval(t); f ^= 1; c.getContext('2d').drawImage(f ? b : a, 0, 0); }, 650);
}
function konfeti() {
  if (reduce) return;
  const c = cnv(innerWidth * DPR, innerHeight * DPR); c.className = 'al-konfeti'; box.appendChild(c);
  const g = c.getContext('2d'), cols = ['#f2b134', '#e2573c', '#24a0a0', '#ffffff', '#b39ce0', '#5f8a3e', '#ffe08a'];
  const P = [...Array(90)].map(() => ({ x: innerWidth * (.2 + Math.random() * .6), y: innerHeight * .35, vx: (Math.random() - .5) * 420, vy: -280 - Math.random() * 380, c: cols[Math.random() * cols.length | 0], s: 3 + Math.random() * 4, r: Math.random() * 6 }));
  let t0 = performance.now();
  const tick = now => {
    const dt = Math.min(.04, (now - t0) / 1000); t0 = now; g.clearRect(0, 0, c.width, c.height); let ziv = 0;
    for (const p of P) {
      p.vy += 620 * dt; p.vx *= .99; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 8; if (p.y < innerHeight + 20) ziv++;
      g.save(); g.translate(p.x * DPR, p.y * DPR); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s * DPR / 2, -p.s * DPR / 3, p.s * DPR, p.s * DPR * .66); g.restore();
    }
    if (ziv && c.isConnected) requestAnimationFrame(tick); else c.remove();
  };
  requestAnimationFrame(tick);
}

/* ===== ALBUM: deset sličica ===== */
function album(otvori) {
  const P = poz(); P.innerHTML = ''; vrh();
  const w = el('div', 'al-ulaz'); w.style.width = '100%';
  w.appendChild(el('p', 'al-zbroj', `${gotovi()} od ${SV.length} svetaca · ${A.vidjeno} od ${SV.length * N} dijelova`));
  const g = el('div', 'al-mreza'), u = Math.max(1.1, Math.min(1.75, (Math.min(innerWidth, 440) - 28 - 14 - 26) / 2 / CW));
  SV.forEach((s, i) => {
    const b = el('button', 'al-kar'); b.type = 'button';
    const n = imaju(i).length;
    b.setAttribute('aria-label', `${s.ime}, ${n >= N ? 'složen' : n ? `${n} od ${N} dijelova` : 'zaključan'}`);
    b.appendChild(okvir(i, u, { silueta: true }));
    if (n >= N) b.appendChild(el('span', 'al-stanje gotov', '✓'));
    else if (n) b.appendChild(el('span', 'al-stanje', `${n}/${N}`));
    b.onclick = () => detalj(i);
    g.appendChild(b);
  });
  w.appendChild(g);
  if (ceka()) { const nb = el('button', 'al-btn', `Preuzmi dio${ceka() > 1 ? ` (${ceka()})` : ''}`); nb.type = 'button'; nb.onclick = ekranDio; w.appendChild(nb); }
  w.appendChild(el('p', 'al-pravilo', 'Svaki završeni dnevni put donosi jedan dio slagalice nasumičnog sveca. Složi svih devet dijelova i svetac ti daje svoju karizmu.'));
  P.appendChild(w);
  if (otvori != null) detalj(otvori);
}
function detalj(i) {
  const s = SV[i], n = imaju(i).length, m = el('div', 'al-modal'), l = el('div', 'al-list');
  l.setAttribute('role', 'dialog'); l.setAttribute('aria-label', s.ime);
  const u = velicina(2.3), ow = el('div', 'al-okvirW'); ow.appendChild(okvir(i, u, { silueta: true }));
  l.appendChild(ow);
  const kz = karizma(i, n >= N ? 'Karizma' : `Karizma · složeno ${n}/${N}`); if (n < N) kz.classList.add('blijedo');
  l.appendChild(kz);
  l.appendChild(el('p', 'al-ziv', n ? `<b>${esc(s.ime)}</b> · ${esc(s.postaja)}. ${esc(s.zivot)}` : `<b>${esc(s.ime)}</b> · ${esc(s.postaja)}. Još nemaš nijedan njegov dio: dijelovi dolaze nasumično, po jedan za svaki završeni dnevni put.`));
  const b = el('button', 'al-btn tamni', 'Zatvori'); b.type = 'button'; b.onclick = () => m.remove(); l.appendChild(b);
  m.appendChild(l); m.onclick = e => { if (e.target === m) m.remove(); };
  box.appendChild(m); b.focus({ preventScroll: true });
  if (n >= N) { const c = ow.querySelector('.al-unutra canvas'); if (c) disi(c, i, u * DPR); }
}

/* ===== KRAJ DANA: ploča s novim dijelom ili koliko fali ===== */
let zadnjiKraj = null;
async function kraj(el2, dnevni, dan) {
  if (!el2 || !dnevni) return;
  zadnjiKraj = [el2, dnevni, dan];
  osvjeziStanje(); tockica();
  if (!document.contains(el2)) return;
  try { await priprema(); } catch (e) { el2.innerHTML = ''; return; }
  const n = ceka();
  if (pun()) { el2.innerHTML = '<p class="note al-krajn">Album svetaca je pun: svih deset svetaca putuje s tobom.</p>'; return; }
  if (n) {
    const [si, k] = niz()[A.vidjeno];
    el2.innerHTML = `<div class="owon al-kraj in"><span class="al-mc"></span><div class="al-kt"><b>Novi dio slagalice!</b>
      <small>Album svetaca · preuzmi ga i otkrij čiji je</small></div>
      <button class="btn gold" type="button" id="alKraj">Preuzmi dio</button></div>`;
    el2.querySelector('.al-mc').appendChild(kopija(poledjina(si, k, 1.1 * DPR), 54 * 1.1, 64.67 * 1.1));
  } else {
    el2.innerHTML = `<p class="note al-krajn"><span class="al-mc"></span><span>Album svetaca: ${gotovi()} od ${SV.length} svetaca, ${A.vidjeno} od ${SV.length * N} dijelova. Sljedeći dio dobivaš za sljedeći završeni put. <button class="skip" type="button" id="alKraj">Album</button></span></p>`;
    el2.querySelector('.al-mc').appendChild(kopija(ikonaDijela(), 30, 30));
  }
  el2.querySelector('#alKraj').onclick = () => otvori(n ? null : 'album');
}

window.addEventListener('storage', e => { if (e.key && e.key.startsWith('hodocasnik2:')) { osvjeziStanje(); tockica(); } });
osvjeziStanje(); tockica();
window.Album = { otvori, zatvori, kraj, osvjezi: () => { osvjeziStanje(); tockica(); }, SV, stanje: () => ({ dijelova: IZ.length, preuzeto: A.vidjeno, sveci: gotovi() }), KARIZME_RADE };
}
