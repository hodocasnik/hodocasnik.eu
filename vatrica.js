/* Hodočasnik: vesela vatrica. Svaka vatrica u igri (element s klasom plamen) je pikselna vatrica iz PixelLaba (likovi/vatrica/,
   trake okvira od 128×128): budna stalno treperi, siva spava (iznad velike lete z), a kad se vatrica skupi, upali se iz iskre:
   iskra zasvijetli i naraste u vatricu (ako je spavala siva, siva se pretopi u vatru), frcnu iskre i prsten svjetla.
   Za slavlje ima skok na dodir, ples veselja, čuđenje i sreću (izraz), a kad niz pukne, vatrica se ugasi pa zaspi.
   Velika budna pušta žeravice i ima meki sjaj. Dok se trake ne učitaju (ili ako se ne učitaju), crta se stara glatka
   vektorska vatrica; ona ostaje i za crtajPlamen (prsten oko prijatelja i značke u slavlju).
   Stari SVG s klasom plamen zamjenjuje se sam (MutationObserver): <span class="plamen vz …"> drži mjesto iste veličine,
   a platno unutra je veće pa iskre i odskok smiju van. Platno se crta barem u dvostrukoj gustoći. */
(() => {
'use strict';
const TAU = Math.PI * 2;
const mirno = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const dpr = () => Math.max(2, Math.min(3, window.devicePixelRatio || 1));
const ease = u => u * u * (3 - 2 * u);
const kljuc = (k, u) => { if (u <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (u <= k[i][0]) { const [u0, a] = k[i - 1], [u1, b] = k[i]; return a + (b - a) * ease((u - u0) / (u1 - u0)); } return k[k.length - 1][1]; };
const rnd = (a, b) => a + Math.random() * (b - a);

/* ===== OBLIK: karta 30×36 jedinica, dno vatrice na y = 36, sredina na x = 15 ===== */
const MW = 30, MH = 36, X0 = 15, N = 22;
/* jedan trenutak plamena: T je faza treperenja (neprekidna), o.r polumjer, o.jez veličina jezika */
function geom(T, o) {
  const Rb = MW * o.r, R = Rb + .3 * Math.sin(2 * T), yc = MH - R - .2;
  return { R, yc, yt: 2 + 1.1 * Math.sin(T + 1.3) + .4 * Math.sin(2.3 * T + .5), T, jez: o.jez };
}
/* tijelo sloja k (1 = rub, 0.27 = jezgra): vrh, desna strana, polukrug dna, lijeva strana; w(y) je pomak vala */
function putTijelo(g, G, k, w) {
  const Rk = G.R * k, yk = G.yc + (G.R - Rk) * .62, tk = yk - (G.yc - G.yt) * (.22 + .78 * k), hw = t => Rk * Math.pow(1 - t, 1.15) * (1 + .2 * Math.sin(t * Math.PI));
  g.moveTo(X0 + w(tk), tk);
  for (let i = 1; i <= N; i++) { const t = 1 - i / N, y = yk - t * (yk - tk); g.lineTo(X0 + hw(t) + w(y), y); }
  for (let i = 1; i < N; i++) { const a = Math.PI * i / N, y = yk + Rk * Math.sin(a); g.lineTo(X0 + Rk * Math.cos(a) + w(y), y); }
  for (let i = 0; i <= N; i++) { const t = i / N, y = yk - t * (yk - tk); g.lineTo(X0 - hw(t) + w(y), y); }
  g.closePath();
}
/* bočni jezik: krug u podnožju i šiljak koji se savija prema van */
function putJezik(g, G, str, faza, k, w) {
  const R = G.R, r = R * .38 * k, bx = X0 + str * R * .6, by = G.yc - R * .05, h = R * k * (1.05 + .32 * Math.sin(G.T + faza) + .1 * Math.sin(2.6 * G.T + faza * 1.7)), lean = str * R * .3;
  const hw = t => r * Math.pow(1 - t, 1.25);
  g.moveTo(bx + lean + w(by - h), by - h);
  for (let i = 1; i <= N; i++) { const t = 1 - i / N, y = by - t * h; g.lineTo(bx + lean * t * t + hw(t) + w(y), y); }
  for (let i = 1; i < N; i++) { const a = Math.PI * i / N, y = by + r * Math.sin(a); g.lineTo(bx + r * Math.cos(a) + w(y), y); }
  for (let i = 0; i <= N; i++) { const t = i / N, y = by - t * h; g.lineTo(bx + lean * t * t - hw(t) + w(y), y); }
  g.closePath();
}
/* boje: svaki sloj ima prijelaz od vrha prema dnu */
const PAL = {
  vatra: { ob: '#a3301a', L: [['#ff4d2e', '#ff8a1c'], ['#ff8f1f', '#ffb12e'], ['#ffc53a', '#ffdc66'], ['#fff2bd', '#fffbea']], odsjaj: .3, sjena: 'rgba(140,20,0,.14)' },
  pepeo: { ob: '#2a2f45', L: [['#596181', '#6d7595'], ['#7b83a0', '#8a92ad'], ['#9da4bb', '#adb3c7'], ['#c6cbda', '#d6dae5']], odsjaj: .2, sjena: 'rgba(20,24,45,.16)' },
};
const GRAD = new WeakMap();   // prijelazi se pamte po platnu (u koordinatama karte su uvijek isti)
function grad(g, pal, i) {
  let M = GRAD.get(g); if (!M) GRAD.set(g, M = new Map());
  const kl = pal.L[i][0]; if (M.has(kl)) return M.get(kl);
  const gr = g.createLinearGradient(0, 2, 0, MH); gr.addColorStop(0, pal.L[i][0]); gr.addColorStop(1, pal.L[i][1]); M.set(kl, gr); return gr;
}
/* cijeli plamen (bez lica) u koordinatama karte; ow je debljina obrisa u jedinicama karte */
function crtajTijelo(g, G, w, pal, ow) {
  const jz = G.jez;
  g.beginPath(); putTijelo(g, G, 1, w); putJezik(g, G, -1, 0, jz, w); putJezik(g, G, 1, 2.1, jz, w);
  g.lineJoin = 'round'; g.lineWidth = ow * 2; g.strokeStyle = pal.ob; g.stroke();
  g.fillStyle = grad(g, pal, 0); g.fill();
  // meki odsjaj gore lijevo i sjena dolje desno, samo unutar vatrice
  g.save(); g.clip();
  const R = G.R, yo = G.yc - R * .78;
  g.fillStyle = `rgba(255,255,255,${pal.odsjaj})`; g.beginPath(); g.ellipse(X0 - R * .4 + w(yo), yo, R * .13, R * .42, -.32, 0, TAU); g.fill();
  g.fillStyle = pal.sjena; g.beginPath(); g.ellipse(X0 + R * .62 + w(G.yc), G.yc + R * .42, R * .55, R * .42, -.5, 0, TAU); g.fill();
  g.restore();
  g.beginPath(); putTijelo(g, G, .76, w); putJezik(g, G, -1, .7, .6 * jz, w); putJezik(g, G, 1, 2.8, .6 * jz, w); g.fillStyle = grad(g, pal, 1); g.fill();
  g.beginPath(); putTijelo(g, G, .52, w); g.fillStyle = grad(g, pal, 2); g.fill();
  g.beginPath(); putTijelo(g, G, .27, w); g.fillStyle = grad(g, pal, 3); g.fill();
}
/* lice u koordinatama karte; lijeva polovica se zrcali (x -> 30 - x) */
const TAMNO = '#3b1a10';
function oko(g, tip, x) {
  g.fillStyle = TAMNO; g.strokeStyle = TAMNO; g.lineCap = 'round';
  if (tip === 'oci' || tip === 'cudi') {
    const big = tip === 'cudi', rx = big ? 1.35 : 1.08, ry = big ? 1.9 : 1.55;
    g.beginPath(); g.ellipse(x, 22.4, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - rx * .32, 22.4 - ry * .4, big ? .55 : .45, 0, TAU); g.fill();
    if (big) { g.beginPath(); g.arc(x + rx * .35, 22.4 + ry * .38, .22, 0, TAU); g.fill(); }
    return;
  }
  g.lineWidth = tip === 'sreca' ? .66 : .58; g.beginPath();
  if (tip === 'trep') { g.moveTo(x - 1.15, 22.8); g.quadraticCurveTo(x, 23.7, x + 1.15, 22.8); }
  else if (tip === 'sreca') { g.moveTo(x - 1.25, 23.3); g.quadraticCurveTo(x, 21.1, x + 1.25, 23.3); }
  else { g.moveTo(x - 1.2, 22.3); g.quadraticCurveTo(x, 24, x + 1.2, 22.3); }   // spi
  g.stroke();
}
function crtajLice(g, tip, wf, mala, sivo) {
  g.save(); g.translate(wf, 0);
  if (mala) { g.translate(X0, 25); g.scale(1.25, 1.25); g.translate(-X0, -25); }
  // rumeni obrazi
  if (!sivo && tip !== 'spi') for (const x of [8.3, MW - 8.3]) { const gr = g.createRadialGradient(x, 25.5, 0, x, 25.5, 1.6); gr.addColorStop(0, 'rgba(255,105,125,.6)'); gr.addColorStop(1, 'rgba(255,105,125,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, 25.5, 1.6, 1.05, 0, 0, TAU); g.fill(); }
  oko(g, tip, 11); oko(g, tip, MW - 11);
  g.fillStyle = TAMNO;
  if (tip === 'cudi') { g.beginPath(); g.ellipse(X0, 27.5, .85, 1.1, 0, 0, TAU); g.fill(); }
  else if (tip === 'spi') { g.beginPath(); g.ellipse(X0, 27.1, .5, .34, 0, 0, TAU); g.fill(); }
  else {   // usta s jezikom; kad je sretna, šira
    const s = tip === 'sreca' ? 2.8 : 2.3, d = tip === 'sreca' ? 30.8 : 30.1;
    g.beginPath(); g.moveTo(X0 - s, 26.25); g.quadraticCurveTo(X0, 26.95, X0 + s, 26.25); g.quadraticCurveTo(X0, d, X0 - s, 26.25); g.closePath(); g.fill();
    g.save(); g.clip(); g.fillStyle = '#ff6f6a'; g.beginPath(); g.ellipse(X0, 28.75 + (tip === 'sreca' ? .25 : 0), 1.45, 1.05, 0, 0, TAU); g.fill(); g.restore();
  }
  g.restore();
}
/* vrste: velika od 32 px (detaljnija), mala za popise (krupnije lice, malo okruglija) */
const VRSTE = {
  velika: { o: { r: .38, jez: .7 }, A: 1.9, m: S => S * .97 / MH, mala: false },
  mala: { o: { r: .40, jez: .55 }, A: 1.5, m: S => S * 1.12 / MH, mala: true },
};
const PERIOD = 1.15;   // jedan krug treperenja (s)
/* val: pomak (jedinice karte) za visinu u od dna (0) do vrha (1); dno stoji, vrh se njiše najviše */
function val(faza, u, t, A, brz) {
  const ph = faza * 2.3;
  return A * Math.pow(u, 1.6) * (Math.sin(TAU * t / (1.25 * brz) + ph - 2.6 * u) + .35 * Math.sin(TAU * t / (.53 * brz) + ph * 1.7 - 4.2 * u));
}
/* javni crtač za slavlje (prsten oko prijatelja, značka): vatrica bez lica, dno na (x, y), visina h (CSS px) */
function crtajPlamen(g, x, y, h, t, o = {}) {
  const m = h / MH, faza = o.faza || 0, A = o.A == null ? 1.4 : o.A, T = mirno() ? 0 : TAU * (t + faza) / PERIOD, G = geom(T, o.oblik || { r: .38, jez: .8 });
  const w = mirno() ? () => 0 : yy => val(faza, (MH - yy) / MH, t, A, 1);
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(m, m); g.translate(-X0, -MH);
  crtajTijelo(g, G, w, o.sivo ? PAL.pepeo : PAL.vatra, Math.max(.5, (o.obris || .8) / m));
  if (o.lice) crtajLice(g, o.lice, w(24), h < 30, o.sivo);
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
/* veličina mjesta (CSS) -> platno */
function postavi(v) {
  // offsetWidth/offsetHeight ne uključuju transform roditelja (npr. scale u slavlju), pa je platno uvijek točno centrirano
  const r = v.el.getBoundingClientRect(), w = v.el.offsetWidth || r.width, h = v.el.offsetHeight || r.height, S = Math.round(Math.min(w, h) * 2) / 2;
  if (!S || S === v.S) return;
  v.S = S; v.K = S >= 40 ? 2.6 : 1.8;
  const d = v.d = Math.min(4.5, dpr() * (parseFloat(v.el.dataset.ostro) || 1)), cw = S * v.K, ch = S * v.K, c = v.cv;   // data-ostro: vatrica koja se uveća crta se gušće
  c.width = Math.round(cw * d); c.height = Math.round(ch * d); c.style.width = cw + 'px'; c.style.height = ch + 'px';
  c.style.left = -(cw - w) / 2 + 'px'; c.style.top = -(ch - S) * .72 + 'px';
  v.dno = S + (ch - S) * .72;          // dno mjesta u koordinatama platna (CSS px)
  v.V = VRSTE[S >= 32 ? 'velika' : 'mala']; v.m = v.V.m(S); v.buf = null;
  v.zad = '';
}
function vezi(el) {
  if (el.__vz) return el.__vz;
  stil();
  el.classList.add('vz'); el.setAttribute('aria-hidden', 'true');
  el.replaceChildren();
  const cv = document.createElement('canvas'); el.appendChild(cv);
  const v = { el, cv, g: cv.getContext('2d'), S: 0, vid: true, faza: Math.random() * 8, budna: !el.classList.contains('ugasla'), anim: null, cest: [], zad: '', zar: 0, zz: .6 };
  el.__vz = v; SVE.add(v); ucitajSprite();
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
  if (budna && !mirno()) v.anim = { tip: 'budi', t0: performance.now() / 1000, siva: true };
  else if (!budna && !mirno() && SPR_OK && v.S >= 32) v.anim = { tip: 'gasi', t0: performance.now() / 1000 };
  else v.anim = null;
  pokreni();
}

/* ===== ČESTICE: iskre (frcnu i padaju), žeravice (lete gore), z (dok spava) — okrugle i meke ===== */
const BOJE = ['#fff1b8', '#ffc53a', '#ff9a1f', '#ff5a2e'];
let ZRAK = null;   // meki sjaj oko čestice
function zrak() {
  if (ZRAK) return ZRAK; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,190,90,.9)'); gr.addColorStop(.4, 'rgba(255,140,40,.35)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return ZRAK = c;
}
function iskre(v, x, y, n, o = {}) {
  for (let i = 0; i < n; i++) { const a = o.kut != null ? o.kut + rnd(-o.raspon, o.raspon) : rnd(0, TAU), b = rnd(o.vmin || .9, o.vmax || 2.6) * v.S;
    v.cest.push({ x, y, vx: Math.cos(a) * b, vy: Math.sin(a) * b, t: 0, z: rnd(.4, .9), boja: BOJE[i % 4], r: rnd(.7, 1.3) }); }
}
function tockica(g, x, y, r, boja, a, sjajR) {
  if (sjajR) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .8; g.drawImage(zrak(), x - sjajR, y - sjajR, sjajR * 2, sjajR * 2); g.restore(); }
  g.globalAlpha = a; g.fillStyle = boja; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
}
function crtajCestice(v, g, dt) {
  const S = v.S, r0 = Math.max(1, S * .022), sj = S >= 40;
  v.cest = v.cest.filter(p => (p.t += dt) < p.z);
  for (const p of v.cest) {
    const k = p.t / p.z;
    if (p.tip === 'zar') {   // žeravica: diže se, vijuga i hladi (žuta -> crvena), smanjuje se i nestaje
      p.y += p.vy * dt; p.x += Math.sin(p.t * 7 + p.f) * S * .25 * dt;
      tockica(g, p.x, p.y, r0 * .9 * (1 - k * .6), BOJE[Math.min(3, Math.floor(k * 4))], Math.min(1, (1 - k) * 1.6), sj ? r0 * 4 : 0);
      continue;
    }
    if (p.tip === 'z') {     // z iznad usnule vatrice
      p.x += p.vx * dt; p.y += p.vy * dt;
      const a = k < .2 ? k / .2 : 1 - ease((k - .2) / .8), vel = S * (.11 + .07 * k);
      g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(-.18 + .1 * Math.sin(p.t * 3));
      g.font = `800 ${vel}px Nunito, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = vel * .18; g.strokeStyle = 'rgba(22,26,43,.55)'; g.strokeText('z', 0, 0); g.fillStyle = '#dfe2ee'; g.fillText('z', 0, 0); g.restore();
      continue;
    }
    const ot = Math.exp(-1.8 * dt); p.vx *= ot; p.vy = p.vy * ot + S * 7 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    tockica(g, p.x, p.y, r0 * p.r * (1 - k * .5), p.boja, 1 - k * k, sj ? r0 * 3.2 : 0);
  }
}
function prsten(v, g, x, y, k) {
  const r = v.S * (.3 + .9 * (1 - (1 - k) ** 2.2)), deb = Math.min(v.S * .14, 9) * (1 - k * .6), a = 1 - k;
  g.save(); g.lineWidth = deb * 2.2; g.strokeStyle = `rgba(255,150,50,${.18 * a})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  g.lineWidth = deb * .7; g.strokeStyle = `rgba(255,210,120,${.9 * a})`; g.stroke(); g.restore();
}
function sjaj(g, x, y, r, a) {
  if (a <= 0) return; const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(255,150,60,${.55 * a})`); gr.addColorStop(.5, `rgba(255,120,40,${.18 * a})`); gr.addColorStop(1, 'rgba(255,120,40,0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
/* mirni sjaj s treperenjem; nakon paljenja/buđenja naraste pa se mekano spusti na njega */
const mirniSjaj = (S, t) => S >= 40 ? .44 + .06 * Math.sin(t * 3) + .04 * Math.sin(t * 7.3 + 1) : 0;
function sjajA(S, t, k, vrh) { const m = mirniSjaj(S, t); return k < .35 ? vrh * k / .35 : vrh + (m - vrh) * ease(Math.min(1, (k - .35) / .65)); }

/* ===== PIKSELNA VATRICA (PixelLab) =====
   Okvir je 128×128: vatrica stoji na y = 123, sredina je x = 64, visoka je oko 119 px. KLIP: [broj okvira, ms po okviru]. */
const KLIP = { treperenje: [8, 110], spava: [8, 160], pali: [17, 90], gasi: [13, 110], skok: [13, 80], ples: [17, 90], sreca: [13, 90], cudi: [13, 90] };
const SPR = {};
let SPR_OK = false, SPR_KRENI = false;
function ucitajSprite() {   // trake se učitaju jednom, kad se pojavi prva vatrica
  if (SPR_KRENI) return; SPR_KRENI = true;
  const imena = Object.keys(KLIP); let ost = imena.length;
  for (const n of imena) {
    const im = new Image();
    im.onload = () => (im.decode ? im.decode().catch(() => { }) : Promise.resolve()).then(() => { SPR[n] = im; if (--ost === 0) { SPR_OK = true; for (const v of SVE) v.zad = ''; pokreni(); } });
    im.onerror = () => { ost = -1; };   // bez traka ostaje vektorska vatrica
    im.src = 'likovi/vatrica/' + n + '.png?v=1';
  }
}
const okv = (ime, u) => Math.max(0, Math.floor(u * 1000 / KLIP[ime][1]));   // okvir klipa nakon u sekundi
const traje = ime => KLIP[ime][0] * KLIP[ime][1] / 1000;
const POM = document.createElement('canvas');
/* jedan okvir klipa; dno vatrice na dnu mjesta. Pikseli ostaju oštri: cijelim brojem bez zaglađivanja, pa glatko na mjeru. */
function sprite(v, g, ime, f, a = 1) {
  const im = SPR[ime], n = KLIP[ime][0], fi = ((f % n) + n) % n;
  const k = v.S * (v.S >= 32 ? .97 : 1.16) / 119, cx = v.cv.width / v.d / 2, w = 128 * k, x = cx - 64 * k, y = v.dno - 123 * k, dev = w * v.d / 128;
  g.save(); g.globalAlpha = a; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  if (dev >= 1.5) {
    const s = 128 * Math.ceil(dev - .01); if (POM.width < s) POM.width = POM.height = s;
    const pg = POM.getContext('2d'); pg.clearRect(0, 0, s, s); pg.imageSmoothingEnabled = false; pg.drawImage(im, fi * 128, 0, 128, 128, 0, 0, s, s);
    g.drawImage(POM, 0, 0, s, s, x, y, w, w);
  } else g.drawImage(im, fi * 128, 0, 128, 128, x, y, w, w);
  g.restore();
}
function zZ(v, cx, dt) {   // z iznad usnule velike vatrice
  if (!mirno() && v.S >= 32 && (v.zz -= dt) <= 0) { v.zz = 1.7; v.cest.push({ tip: 'z', x: cx + v.S * .24, y: v.dno - v.S * .92, vx: v.S * .14, vy: -v.S * .3, t: 0, z: 1.8 }); }
}
function nacrtajPiksel(v, t, dt) {
  const d = v.d, g = v.g, a = v.anim, S = v.S, cx = v.cv.width / d / 2, sred = v.dno - S * .45, mir = mirno(), tt = t + v.faza;   // faza: svaka vatrica treperi u svom ritmu
  if (mir && !a && !v.cest.length) { const kl = v.budna ? 'g' : 's'; if (kl === v.zad) return; v.zad = kl; } else v.zad = '';
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, v.cv.width, v.cv.height);
  const zivo = () => sprite(v, g, 'treperenje', mir ? 0 : okv('treperenje', tt));
  if (a && a.tip === 'gasi') {   // niz je pukao: vatrica se ugasi, pa spava
    const u = t - a.t0;
    if (u < traje('gasi')) sprite(v, g, 'gasi', okv('gasi', u)); else { v.anim = null; sprite(v, g, 'spava', okv('spava', tt)); }
    crtajCestice(v, g, dt); return;
  }
  if (!v.budna && !a) {
    sprite(v, g, 'spava', mir ? 0 : okv('spava', tt)); zZ(v, cx, dt);
    crtajCestice(v, g, dt); return;
  }
  // žeravice iz vrha velike budne vatrice
  if (!mir && v.budna && S >= 40 && (v.zar -= dt) <= 0) { v.zar = rnd(.22, .5); v.cest.push({ tip: 'zar', x: cx + rnd(-.16, .16) * S, y: v.dno - S * rnd(.5, .8), vy: -S * rnd(.45, .75), t: 0, z: rnd(.7, 1.2), f: rnd(0, TAU) }); }
  if (!a) {   // budna: stalno treperi; izraz (čuđenje, sreća) odigra se jednom
    if (S >= 40) sjaj(g, cx, sred, S * .9, mirniSjaj(S, t));
    const iz = v.izraz && KLIP[v.izraz.tip] && t - v.izraz.od < Math.min(v.izraz.s, traje(v.izraz.tip)) ? v.izraz : null;
    if (iz) sprite(v, g, iz.tip, okv(iz.tip, t - iz.od)); else zivo();
    crtajCestice(v, g, dt); return;
  }
  const u = t - a.t0;
  if (a.tip === 'pali' || a.tip === 'budi') {
    // iskra zasvijetli i naraste u vatricu; siva (ako je spavala) se pretopi u vatru dok plamen raste
    const f = okv('pali', u), n = KLIP.pali[0];
    if (a.siva) { const al = 1 - Math.min(1, Math.max(0, (u * 1000 / KLIP.pali[1] - 9) / 4)); if (al > 0) sprite(v, g, 'spava', okv('spava', tt), al); }
    if (f >= 12 && !a.tp) { a.tp = t; v.cest = v.cest.filter(p => p.tip !== 'z'); iskre(v, cx, sred, S >= 40 ? 22 : 10); }
    if (a.tp) { const k = Math.min(1, (t - a.tp) / .75); if (k < 1) prsten(v, g, cx, sred, Math.min(1, k * 1.4)); if (S >= 40 || k < 1) sjaj(g, cx, sred, S * .9, sjajA(S, t, k, .65)); }
    else sjaj(g, cx, v.dno - S * .18, S * .4, .55 + .25 * Math.sin(u * 14));
    if (f < n) sprite(v, g, 'pali', f); else zivo();
    crtajCestice(v, g, dt);
    if (f >= n && t - a.tp > .75 && !v.cest.some(p => !p.tip)) v.anim = null;
    return;
  }
  // skok na dodir i ples veselja: klip jednom, uz iskre
  const ime = KLIP[a.tip] ? a.tip : 'skok', f = okv(ime, u), n = KLIP[ime][0];
  if (!a.prasak) { a.prasak = 1; iskre(v, cx, sred - S * .15, S >= 40 ? 10 : 5, { kut: -Math.PI / 2, raspon: 1.1, vmin: .7, vmax: 1.5 }); }
  if (ime === 'ples' && f >= 8 && a.prasak === 1) { a.prasak = 2; iskre(v, cx, v.dno - S * .2, S >= 40 ? 6 : 3, { kut: -Math.PI / 2, raspon: .9, vmin: .5, vmax: 1.1 }); }
  if (S >= 40) sjaj(g, cx, sred, S * .9, mirniSjaj(S, t) + .22 * Math.max(0, 1 - u / traje(ime)));
  if (f < n) sprite(v, g, ime, f); else zivo();
  crtajCestice(v, g, dt);
  if (f >= n && !v.cest.some(p => !p.tip)) v.anim = null;
}

/* ===== CRTANJE JEDNE VATRICE ===== */
/* lik: vatrica (budna ili siva) s licem; dno na dnu mjesta, sx/sy odskok i disanje oko dna, dy podizanje, rot nagib */
function lik(v, g, t, o) {
  const d = v.d, cx = v.cv.width / d / 2, V = v.V, m = v.m, mir = mirno();
  const T = mir ? 0 : TAU * (t + v.faza) / (o.sivo ? PERIOD * 2.2 : PERIOD), A = mir ? 0 : V.A * (o.sivo ? .3 : 1), brz = o.sivo ? 2.2 : 1;
  const w = A ? y => val(v.faza, (MH - y) / MH, t, A, brz) : () => 0, G = geom(T, V.o);
  g.save(); g.globalAlpha = o.a == null ? 1 : o.a; g.translate(cx, v.dno + (o.dy || 0)); if (o.rot) g.rotate(o.rot); g.scale((o.sx || 1) * m, (o.sy || 1) * m); g.translate(-X0, -MH);
  crtajTijelo(g, G, w, o.sivo ? PAL.pepeo : PAL.vatra, Math.max(.45, .85 / m));
  crtajLice(g, o.lice, w(24), V.mala, o.sivo);
  g.restore();
}
/* prijelaz iz sive u vatru: vatra se crta u pomoćno platno pa preko sive s prozirnošću (da se slojevi ne prosijavaju) */
function likPrijelaz(v, g, t, o, a) {
  const sivo = Object.assign({}, o, { sivo: true, lice: o.liceSivo || 'spi' });
  if (a <= .001) return lik(v, g, t, sivo);
  if (a >= .999) return lik(v, g, t, o);
  lik(v, g, t, sivo);
  let b = v.buf; if (!b || b.width !== v.cv.width || b.height !== v.cv.height) { b = v.buf = document.createElement('canvas'); b.width = v.cv.width; b.height = v.cv.height; }
  const bg = b.getContext('2d'), d = v.d; bg.setTransform(1, 0, 0, 1, 0, 0); bg.clearRect(0, 0, b.width, b.height); bg.setTransform(d, 0, 0, d, 0, 0);
  lik(v, bg, t, o);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(b, 0, 0); g.restore();
}
function nacrtaj(v, t, dt) {
  if (!v.V) return;
  if (SPR_OK) return nacrtajPiksel(v, t, dt);
  const d = v.d, g = v.g, a = v.anim, S = v.S, cx = v.cv.width / d / 2, sred = v.dno - S * .45, mir = mirno();
  // uz smanjeno kretanje vatrica stoji, pa se crta samo kad se promijeni
  if (mir && !a && !v.cest.length) { const kl = v.budna ? 'g' : 's'; if (kl === v.zad) return; v.zad = kl; } else v.zad = '';
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, v.cv.width, v.cv.height);
  // disanje oko dna: budna se blago izdužuje, usnula dublje i sporije diše
  const di = mir ? 0 : Math.sin(TAU * (t + v.faza) / 1.7), bx = 1 - .012 * di, bs = 1 + .024 * di;
  const sp = mir ? 0 : Math.sin(t * 2.4 + v.faza), spx = 1 + .02 * sp, spy = 1 - .03 * sp;
  const trep = !mir && ((t + v.faza) % 3.3) < .13;

  if (!v.budna && !a) {
    lik(v, g, t, { sivo: true, lice: 'spi', sx: spx, sy: spy });
    if (!mir && S >= 32 && (v.zz -= dt) <= 0) { v.zz = 1.7; v.cest.push({ tip: 'z', x: cx + S * .24, y: v.dno - S * .92, vx: S * .14, vy: -S * .3, t: 0, z: 1.8 }); }
    crtajCestice(v, g, dt); return;
  }
  // žeravice iz vrha velike budne vatrice
  if (!mir && v.budna && S >= 40 && (v.zar -= dt) <= 0) { v.zar = rnd(.22, .5); v.cest.push({ tip: 'zar', x: cx + rnd(-.16, .16) * S, y: v.dno - S * rnd(.5, .8), vy: -S * rnd(.45, .75), t: 0, z: rnd(.7, 1.2), f: rnd(0, TAU) }); }
  if (!a) {
    if (S >= 40) sjaj(g, cx, sred, S * .9, mirniSjaj(S, t));
    const iz = v.izraz && t < v.izraz.do ? v.izraz.tip : null;
    lik(v, g, t, { lice: iz || (trep ? 'trep' : 'oci'), sx: bx, sy: bs });
    crtajCestice(v, g, dt); return;
  }
  const u = t - a.t0;
  if (a.tip === 'pali') {
    // spava, ugleda iskru (otvori oči), stisne se i odskoči budna i nasmijana
    const ISK = .45, STIS = 1.05, BUDI = 1.17;
    if (u < BUDI) {
      let sx = spx, sy = spy;
      if (u > STIS) { const k = ease((u - STIS) / (BUDI - STIS)); sx = spx + (1.28 - spx) * k; sy = spy + (.55 - spy) * k; }
      lik(v, g, t, { sivo: true, lice: u < ISK + .3 ? 'spi' : 'cudi', sx, sy });
      if (u >= ISK && u < STIS) { const k = ease((u - ISK) / (STIS - ISK)), x = 2 + (cx - 2) * k, y = 4 + (sred - 4) * k - Math.sin(k * Math.PI) * S * .35, r = Math.max(2, S * .045);
        sjaj(g, x, y, S * .35, .9); tockica(g, x, y, r, '#ff9a1f', 1, 0); tockica(g, x, y, r * .55, '#fff4c8', 1, 0); }
      crtajCestice(v, g, dt);
      return;
    }
    if (!a.prasak) { a.prasak = 1; v.cest = v.cest.filter(p => p.tip !== 'z'); iskre(v, cx, sred, 22); }
    const k = Math.min(1, (u - BUDI) / .75);
    if (k < 1) prsten(v, g, cx, sred, Math.min(1, k * 1.4));
    sjaj(g, cx, sred, S * .9, sjajA(S, t, k, .65));
    const sx = kljuc([[0, 1.28], [.4, 1.16], [.66, .94], [.84, 1.03], [1, 1]], k) * bx, sy = kljuc([[0, .55], [.4, 1.24], [.66, .92], [.84, 1.02], [1, 1]], k) * bs;
    likPrijelaz(v, g, t, { lice: k < .8 ? 'sreca' : trep ? 'trep' : 'oci', liceSivo: 'cudi', sx, sy }, Math.min(1, k / .2));   // siva se pretopi u vatru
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
    lik(v, g, t, { lice: k < .85 ? a.lice : 'oci', sx, sy, dy });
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
    lik(v, g, t, { lice: k < .92 ? 'sreca' : 'oci', sx: bx * (2 - sq), sy: bs * sq, dy, rot });
    crtajCestice(v, g, dt);
    if (k >= 1 && !v.cest.some(p => !p.tip)) v.anim = null;
    return;
  }
  // budi: odskok, osmijeh i nekoliko iskri
  if (!a.prasak) { a.prasak = 1; v.cest = v.cest.filter(p => p.tip !== 'z'); iskre(v, cx, sred, S >= 40 ? 14 : 8, { vmin: .8, vmax: 1.8 }); }
  const k = Math.min(1, u / .7);
  if (S >= 40) sjaj(g, cx, sred, S * .9, sjajA(S, t, k, .55));
  const sx = kljuc([[0, .7], [.42, 1.14], [.7, .96], [.86, 1.02], [1, 1]], k) * bx, sy = kljuc([[0, .6], [.42, 1.2], [.7, .94], [.86, 1.02], [1, 1]], k) * bs;
  likPrijelaz(v, g, t, { lice: k < .75 ? 'sreca' : 'oci', sx, sy }, Math.min(1, k / .25));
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
/* Slavlje na kraju dana pali veliku vatricu cijelom animacijom. */
function pali(el) {
  if (!el) return;
  nadogradi(el); const v = el.__vz; if (!v) return;
  const siva = !v.budna || el.classList.contains('ugasla');
  v.budna = true; v.zad = ''; v.cest = [];
  v.anim = mirno() ? null : { tip: 'pali', t0: performance.now() / 1000, siva };
  el.classList.remove('ugasla'); pokreni();
}
/* zabava za slavlje: skok na dodir, ples veselja, izraz lica na zadano vrijeme (budna vatrica) */
function zabava(el, tip, o = {}) {
  if (!el || mirno()) return; nadogradi(el); const v = el.__vz;
  if (!v || !v.budna || (v.anim && v.anim.tip === 'pali')) return;
  v.anim = Object.assign({ tip, t0: performance.now() / 1000 }, o); pokreni();
}
const skok = (el, lice) => zabava(el, 'skok', { lice: lice || (Math.random() < .25 ? 'cudi' : 'sreca') });
const ples = el => zabava(el, 'ples');
function izraz(el, tip, s) { if (!el) return; nadogradi(el); const v = el.__vz; if (v) { const sad = performance.now() / 1000; v.izraz = { tip, od: sad, s, do: sad + s }; pokreni(); } }
window.Vatrica = { pregledaj, pali, skok, ples, izraz, crtajPlamen };
})();
