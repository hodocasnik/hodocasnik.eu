/* Hodočasnik: slavlje na kraju dnevnog puta, kao na Duolingu. Kad se zatvori karta puta, preko cijelog ekrana redom:
   1. Vatrica: vesela vatrica (vatrica.js) spava pored jučerašnjeg broja, iskra je zapali, broj skoči, a današnji dan
      u tjednu dobije kvačicu (plamena traka se produlji).
   2. Zajedničke vatrice (s profilom i uzajamnim prijateljima): niz dana kad ste oboje prošli put (baza: igra.zajednicki_niz).
      Gdje ste danas oboje prošli, vatrica se probudi i broj naraste; onima koji još nisu možeš poslati poziv.
   3. Album svetaca: ako čeka dio slagalice, otvara se njegovo preuzimanje (album.js).
   Pokazuje se jednom dnevno (hodocasnik2:slavlje). Brojke, tjedan, vatreni prsten i nebo su hibridni pikselni
   (piksel-karta kroz Scale2x, glatko, tanki obris: Vatrica.hibrid), a iskre i sjaj idu preko. CSS je u index.html (.sl…). */
{
const KEY = 'hodocasnik2:slavlje';
const DPR = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cekaj = ms => new Promise(r => setTimeout(r, REDUCE ? Math.min(ms, 60) : ms));
const jd = (n, a, b, c) => { const m = n % 10, s = n % 100; return m === 1 && s !== 11 ? a : m >= 2 && m <= 4 && (s < 12 || s > 14) ? b : c; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const RUB = '#161a2b';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const platno = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const hx = c => { const v = parseInt(c.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
const centar = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const animiraj = (e, kf, o) => REDUCE ? (Object.assign(e.style, kf[kf.length - 1]), Promise.resolve()) : e.animate(kf, Object.assign({ fill: 'forwards' }, o)).finished.catch(() => { });

/* ===== HIBRIDNI PIKSEL (crtač iz vatrica.js) ===== */
function H(pix, cssD, ob = '#1d1a2c', sv = .3) { const c = Vatrica.hibrid(pix, cssD * DPR, ob, sv); c.cssW = pix.width * cssD; c.cssH = pix.height * cssD; return c; }
function crtaj(w, h, fn) {
  const c = platno(w + 4, h + 4), g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const b = fn(x + .5, y + .5, x, y); if (b) { g.fillStyle = b; g.fillRect(x + 2, y + 2, 1, 1); } }
  return c;
}
function postavi(cv, src) { cv.width = src.width; cv.height = src.height; cv.style.width = src.cssW + 'px'; cv.style.height = src.cssH + 'px'; pokazi(cv, src); }
function pokazi(cv, src) { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0); }

/* brojke: Baloo 2 u pikselima, pruge boje odozgo prema dolje */
const BROJ_V = ['#ffe08a', '#ffc65a', '#ffb453', '#f39a3d', '#e0702f'];
const BROJ_S = ['#8d93ad', '#7a819e', '#6b7290', '#5d6482', '#525873'];
function brojPix(n, boje, vis = 20) {
  const s = String(n), fs = Math.round(vis * 1.42), c = platno(fs * s.length + 20, fs * 1.6), g = c.getContext('2d');
  g.font = `800 ${fs}px "Baloo 2", Nunito, system-ui, sans-serif`; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(s, 10, c.height / 2);
  const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] >= 120) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return platno(4, 4);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  return crtaj(w, h, (x, y, ix, iy) => d[((iy + y0) * c.width + ix + x0) * 4 + 3] >= 120 ? boje[Math.min(boje.length - 1, Math.floor(iy / h * boje.length))] : null);
}

/* jedna znamenka za brojčanik: sve iste visine (okvir od 0 do 9), obrezane samo sa strane */
let CIF = null;
function cifraPix(d, boje, vis = 20) {
  const fs = Math.round(vis * 1.42), W = fs * 7, Hc = Math.round(fs * 1.6), c = platno(W, Hc), g = c.getContext('2d', { willReadFrequently: true });
  g.font = `800 ${fs}px "Baloo 2", Nunito, system-ui, sans-serif`; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  const okvir = txt => { g.clearRect(0, 0, W, Hc); g.fillText(txt, 10, Hc / 2); const p = g.getImageData(0, 0, W, Hc).data; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = 0; y < Hc; y++) for (let x = 0; x < W; x++) if (p[(y * W + x) * 4 + 3] >= 120) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, x1, y0, y1, p }; };
  if (!CIF) { const o = okvir('0123456789'); CIF = [o.y0, o.y1]; }
  const o = okvir(String(d)), h = CIF[1] - CIF[0] + 1, w = o.x1 - o.x0 + 1;
  return crtaj(w, h, (x, y, ix, iy) => o.p[((iy + CIF[0]) * W + ix + o.x0) * 4 + 3] >= 120 ? boje[Math.min(boje.length - 1, Math.floor(iy / h * boje.length))] : null);
}
/* značka cilja 13×16: vrpca i medalja s plamičkom; siva dok cilj nije dosegnut */
function znackaPix(zlatna) {
  const Z = zlatna ? { v1: '#c0392f', v2: '#e0503a', r: '#b8741a', f: '#ffc65a', s: '#fff1b8', p: '#e8731f', j: '#fff1b8' } : { v1: '#3e4566', v2: '#4f5675', r: '#4f5675', f: '#6b7290', s: '#8d93ad', p: '#525873', j: '#8d93ad' };
  return crtaj(13, 16, (x, y, ix, iy) => {
    const dx = x - 6.5, dy = y - 10.3, r2 = dx * dx + dy * dy;
    if (r2 <= 5.6 * 5.6) {
      if (r2 >= 4.4 * 4.4) return Z.r;
      const fx = Math.abs(dx) / (1.9 * (1 - Math.max(0, -(dy + .4)) / 3.4)), fy = dy;   // plamičak u sredini
      if (fy > -3.6 && fy < 2.4 && fx <= 1 && (fy < 0 || dx * dx + fy * fy <= 3.6)) return Math.abs(dx) < .9 && fy > -1.2 ? Z.j : Z.p;
      return dx + dy < -4.2 ? Z.s : Z.f;
    }
    if (iy <= 5) {   // vrpca: dvije trake koje se spuštaju prema medalji (V)
      const l0 = 1.5 + iy * .55, d1 = 11.5 - iy * .55;
      if (x >= l0 && x <= l0 + 3) return x - l0 < 1.4 ? Z.v1 : Z.v2;
      if (x <= d1 && x >= d1 - 3) return d1 - x < 1.4 ? Z.v1 : Z.v2;
    }
    return null;
  });
}

/* tjedan: kružići, plamena traka i kvačice; napredak 0..1 koliko se traka produljila do danas */
const KVAC = ['.....##', '....##.', '##.##..', '.###...', '..#....'];
const CELL = 13, KR = 5.5, TD = 3.4;
function tjedanPix(done, danas, napredak, upaljen) {
  const cy = 6.5, cx = i => i * CELL + 6.5, lit = done.map((v, i) => v || (upaljen && i === danas));
  const runs = []; for (let i = 0; i < 7;) { if (lit[i]) { let j = i; while (j + 1 < 7 && lit[j + 1]) j++; runs.push([i, j]); i = j + 1; } else i++; }
  const traka = (x, y) => {
    for (const [a, b] of runs) {
      const xa = cx(a);
      if (b === danas && upaljen && a === danas) { const r = KR * Math.max(.15, napredak); if ((x - xa) ** 2 + (y - cy) ** 2 <= r * r) return true; continue; }
      let x1 = cx(b) + KR; if (b === danas && upaljen) x1 = cx(b - 1) + KR + (cx(b) - cx(b - 1)) * napredak;
      const xb = Math.max(xa, x1 - KR);
      if (x >= xa && x <= xb && Math.abs(y - cy) <= KR) return true;
      if ((x - xa) ** 2 + (y - cy) ** 2 <= KR * KR || (x - xb) ** 2 + (y - cy) ** 2 <= KR * KR) return true;
    }
    return false;
  };
  const kvac = (ix, iy) => { for (let i = 0; i < 7; i++) if (lit[i] && (i !== danas || napredak >= 1)) { const r = KVAC[iy - Math.round(cy - 2.5)]; if (r && r[ix - Math.round(cx(i) - 3.5)] === '#') return true; } return false; };
  return crtaj(7 * CELL, 13, (x, y, ix, iy) => {
    if (traka(x, y)) return kvac(ix, iy) ? '#ffffff' : iy <= 3 ? '#ffc65a' : iy <= 8 ? '#ffb453' : '#e0702f';
    for (let i = 0; i < 7; i++) { const r2 = (x - cx(i)) ** 2 + (y - cy) ** 2; if (r2 <= KR * KR) return i === danas ? (r2 >= (KR - 1.3) ** 2 ? '#a1461a' : '#3a2d33') : (r2 >= (KR - 1.3) ** 2 ? '#4a5170' : '#323850'); }
    return null;
  });
}

/* ===== ISKRE I SJAJ (platno preko cijelog zaslona) ===== */
const SJAJ = {};
function sjaj(boja) {
  if (SJAJ[boja]) return SJAJ[boja];
  const c = platno(64, 64), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32), [r, g, b] = hx(boja);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(.25, `rgba(${r},${g},${b},.55)`); gr.addColorStop(.6, `rgba(${r},${g},${b},.15)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return SJAJ[boja] = c;
}
const svjetlo = (g, boja, x, y, r, a) => { if (a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.drawImage(sjaj(boja), x - r, y - r, r * 2, r * 2); g.restore(); };
class Fx {
  constructor(host) {
    this.c = el('canvas', 'sl-fx'); host.appendChild(this.c); this.g = this.c.getContext('2d'); this.p = []; this.crtaci = []; this.G = 3; this.zivo = true;
    this.vel(); this.ro = () => this.vel(); addEventListener('resize', this.ro);
    const k = t => { if (!this.zivo || !this.c.isConnected) return this.stop(); this.korak(t); requestAnimationFrame(k); }; requestAnimationFrame(k);
  }
  vel() { this.w = innerWidth; this.h = innerHeight; this.c.width = this.w * DPR; this.c.height = this.h * DPR; }
  stop() { this.zivo = false; removeEventListener('resize', this.ro); }
  dodaj(o) { this.p.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, ay: 0, t: 0, zivot: 1, vel: 1, boja: '#f2b134', sjaj: 0, otpor: 1.6 }, o)); }
  iskre(x, y, n, o = {}) {
    const boje = o.boje || ['#fff1b8', '#f2b134', '#e8731f', '#c0392f'];
    for (let i = 0; i < n; i++) { const a = o.kut != null ? o.kut + rnd(-(o.raspon || .5), o.raspon || .5) : rnd(0, TAU), v = rnd(o.vmin || 120, o.vmax || 420);
      this.dodaj({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: o.ay != null ? o.ay : 480, zivot: rnd(.45, o.zivot || 1.1), vel: Math.random() < .3 ? 2 : 1, boja: boje[i % boje.length], sjaj: o.sjaj != null ? o.sjaj : .45 }); }
  }
  konfeti(n) {
    const B = [['#ffc65a', '#d98a1c'], ['#fff1b8', '#e0c98a'], ['#e8731f', '#a1461a'], ['#7fb2e0', '#4f7ab8'], ['#e98aa0', '#b45a72']];
    for (let i = 0; i < n; i++) { const b = B[i % B.length]; this.dodaj({ tip: 'konf', x: rnd(0, this.w), y: rnd(-60, -6), vx: rnd(-16, 16), vy: rnd(70, 135), zivot: rnd(2.6, 3.8), kasni: rnd(0, .7), boja: b[0], boja2: b[1], f: rnd(0, TAU) }); }
  }
  prsten(x, y, o = {}) { this.dodaj(Object.assign({ x, y, tip: 'prsten', zivot: .6, r0: 10, r1: 150, deb: 10, boja: '#ffb453' }, o)); }
  korak(t) {
    const dt = Math.min(.05, ((t - (this.zad || t)) / 1000) || 0); this.zad = t;
    const g = this.g, G = this.G; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, this.w, this.h);
    for (const fn of this.crtaci) fn(g, dt, t);
    const zivi = [];
    for (const p of this.p) {
      if (p.kasni > 0) { p.kasni -= dt; zivi.push(p); continue; }
      p.t += dt; if (p.t >= p.zivot) continue; zivi.push(p);
      const k = p.t / p.zivot, a = 1 - k;
      if (p.tip === 'prsten') {
        const r = p.r0 + (p.r1 - p.r0) * (1 - (1 - k) ** 2.2), deb = p.deb * (1 - k * .6); g.fillStyle = p.boja;
        for (let yy = Math.floor((p.y - r - deb) / G) * G; yy <= p.y + r + deb; yy += G) for (let xx = Math.floor((p.x - r - deb) / G) * G; xx <= p.x + r + deb; xx += G) {
          if (Math.abs(Math.hypot(xx + G / 2 - p.x, yy + G / 2 - p.y) - r) > deb / 2) continue;
          if (BY[((xx / G) & 3) + ((yy / G) & 3) * 4] / 16 >= a * 1.1) continue; g.fillRect(xx, yy, G, G);
        }
        continue;
      }
      if (p.tip === 'konf') {   // konfet: pada, vijuga i okreće se (vodoravna/uspravna pločica), nestaje ditheringom
        p.x += (p.vx + Math.sin(p.t * 4.5 + p.f) * 46) * dt; p.y += p.vy * dt;
        if (k > .8 && BY[(Math.floor(p.x / G) & 3) + (Math.floor(p.y / G) & 3) * 4] / 16 > (1 - k) * 5) continue;
        const ok = Math.sin(p.t * 9 + p.f); g.fillStyle = ok > .3 ? p.boja : p.boja2; const w = Math.abs(ok) > .3 ? 2 * G : G, h = Math.abs(ok) > .3 ? G : 2 * G;
        g.fillRect(Math.round(p.x / G) * G - w / 2, Math.round(p.y / G) * G - h / 2, w, h); continue;
      }
      const ot = Math.exp(-p.otpor * dt); p.vx *= ot; p.vy = p.vy * ot + p.ay * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.sjaj) svjetlo(g, p.boja, p.x, p.y, 12 + p.vel * 5, p.sjaj * a);
      if (BY[(Math.floor(p.x / G) & 3) + (Math.floor(p.y / G) & 3) * 4] / 16 > a * 1.25) continue;
      g.fillStyle = p.boja; const s = G * p.vel; g.fillRect(Math.round(p.x / G) * G - s / 2, Math.round(p.y / G) * G - s / 2, s, s);
    }
    this.p = zivi;
  }
}

/* noćno nebo u pikselima (Bayerov prijelaz) sa zvjezdicama */
function nebo(host) {
  const c = el('canvas', 'sl-nebo'), P = 4, W = Math.ceil(innerWidth / P) + 1, Hh = Math.ceil(innerHeight / P) + 1; c.width = W; c.height = Hh; host.appendChild(c);
  const g = c.getContext('2d'), boje = ['#121627', '#1a2036', '#222844', '#2a2838', '#2c272e'].map(hx), n = boje.length - 1, img = g.createImageData(W, Hh);
  for (let y = 0; y < Hh; y++) { const f = y / (Hh - 1) * n, i = Math.min(n - 1, Math.floor(f)), r = f - i;
    for (let x = 0; x < W; x++) { const b = BY[(x & 3) + (y & 3) * 4] / 16 < r ? boje[i + 1] : boje[i]; img.data.set([b[0], b[1], b[2], 255], (y * W + x) * 4); } }
  g.putImageData(img, 0, 0);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < W * Hh / 260; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * Hh * .7); g.fillStyle = r() < .2 ? '#fff4dc' : r() < .5 ? '#c9cde0' : '#6f7799'; g.fillRect(x, y, 1, 1); }
}

/* ===== EKRAN ===== */
let kamo = null;
function ekran(cls) {
  const host = el('div', 'sl ' + cls); host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true');
  nebo(host); const sad = el('div', 'sl-sad'); host.appendChild(sad);
  document.body.appendChild(host); document.documentElement.classList.add('sl-otvoren');
  const fx = new Fx(host);
  requestAnimationFrame(() => host.classList.add('in'));
  return { host, sad, fx, zatvori() { fx.stop(); host.classList.add('van'); setTimeout(() => { host.remove(); if (!document.querySelector('.sl')) document.documentElement.classList.remove('sl-otvoren'); }, REDUCE ? 0 : 260); } };
}
const gumb = (html, cls = 'btn gold sl-btn') => { const b = el('button', cls, html); b.type = 'button'; return b; };
/* dodir na gumb ili Escape */
const naDodir = (b, host) => new Promise(r => {
  const esc = e => { if (e.key === 'Escape') { e.preventDefault(); kraj(); } };
  const kraj = () => { document.removeEventListener('keydown', esc); r(); };
  b.onclick = kraj; document.addEventListener('keydown', esc);
  b.focus({ preventScroll: true });
});

/* ===== 1. VATRICA ===== */
const DANI = ['Po', 'Ut', 'Sr', 'Če', 'Pe', 'Su', 'Ne'];
const POSEBNI = { 3: 'Tri dana zaredom!', 7: 'Cijeli tjedan na putu!', 14: 'Dva tjedna vjernosti!', 30: 'Mjesec dana na putu!', 40: 'Četrdeset dana, kao Isus u pustinji!', 50: 'Pedeset dana zaredom!', 100: 'Sto dana na putu!', 365: 'Cijela godina hodočašća!' };
const CILJEVI = [3, 7, 14, 30, 40, 50, 100, 150, 200, 365, 500, 1000];
const kljucDana = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dana = n => `${n} ${jd(n, 'dan', 'dana', 'dana')}`;
const ease3 = u => u * u * (3 - 2 * u);
/* cilj: zadnji dosegnuti i sljedeći; dosegnut je ako je današnji broj baš cilj */
function cilj(n) {
  const sljedeci = CILJEVI.find(c => c > n) || (Math.floor(n / 500) + 1) * 500, od = [...CILJEVI].reverse().find(c => c <= n) || 0;
  return { dosegnut: CILJEVI.includes(n), od, sljedeci, prije: [...CILJEVI].reverse().find(c => c < n) || 0 };
}
/* pikselne zrake iza vatrice: Bayerove, polako se okreću (crta ih Fx u svakom okviru) */
function zrake(cv) {
  const N = 84, g = cv.getContext('2d'), img = g.createImageData(N, N), d = img.data, K = 12;
  cv.width = cv.height = N;
  return (t, jakost) => {
    d.fill(0); if (jakost <= 0) { g.putImageData(img, 0, 0); return; }
    const rot = REDUCE ? .1 : t / 1000 * .22;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x + .5 - N / 2, dy = y + .5 - N / 2, r = Math.hypot(dx, dy) / (N / 2); if (r > 1 || r < .18) continue;
      const a = Math.atan2(dy, dx) + rot, w = (a / TAU * K % 1 + 1) % 1, klin = Math.max(0, 1 - Math.abs(w - .5) * 4.2);
      const v = klin * (1 - r) ** 1.1 * 1.25 * jakost; if (BY[(x & 3) + (y & 3) * 4] / 16 >= v) continue;
      const i = (y * N + x) * 4, jez = r < .5; d[i] = 255; d[i + 1] = jez ? 214 : 170; d[i + 2] = jez ? 120 : 70; d[i + 3] = jez ? 70 : 46;
    }
    g.putImageData(img, 0, 0);
  };
}
/* aureola iznad vatrice od 7 dana: pikselni zlatni prsten koji lebdi */
function aureola(g, x, y, k, t) {
  if (k <= 0) return; const G = 3, rx = 30 * k, ry = 9 * k, ix = rx - 6.5 * k, iy = ry - 4.6 * k, yy0 = y + (REDUCE ? 0 : Math.sin(t / 420) * 2.5);
  svjetlo(g, '#ffc65a', x, yy0, 52 * k, .35 * k);
  // prsten = unutar vanjske, izvan unutarnje elipse; gornji rub svijetao, donji taman (kao zlatni obruč)
  for (let yy = Math.floor((yy0 - ry - G) / G) * G; yy <= yy0 + ry + G; yy += G) for (let xx = Math.floor((x - rx - G) / G) * G; xx <= x + rx + G; xx += G) {
    const dx = xx + G / 2 - x, dy = yy + G / 2 - yy0;
    if ((dx / rx) ** 2 + (dy / ry) ** 2 > 1 || (dx / ix) ** 2 + (dy / iy) ** 2 < 1) continue;
    const sv = (Math.sin(t / 300 + dx / 9) > .82 && dy < 0) ? '#ffffff' : dy < -iy * .2 ? '#fff1b8' : dy < iy * .5 ? '#ffc65a' : '#d98a1c';
    g.fillStyle = sv; g.fillRect(xx, yy, G, G);
  }
}
async function podijeli(n, gumbEl) {
  const tekst = `Moja vatrica na Hodočasniku gori već ${dana(n)} zaredom. Pridruži se na put!`, url = 'https://hodocasnik.eu';
  try { if (navigator.share) { await navigator.share({ title: 'Hodočasnik', text: tekst, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${tekst} ${url}`); const st = gumbEl.textContent; gumbEl.textContent = 'Kopirano!'; setTimeout(() => { gumbEl.textContent = st; }, 1600); } catch (e) { }
}
async function vatricaEkran(o) {
  const niz = Math.max(1, o.niz), prije = niz - 1, danas = o.danas, C = cilj(niz), rekord = niz >= 2 && niz >= (o.najdulji || 0);
  const E = ekran('sl-vatra'), { sad, fx, host } = E;
  sad.innerHTML = `<div class="sl-plamen"><canvas class="sl-zrake"></canvas><span class="plamen ugasla sl-vel"></span><span class="sl-dodir" aria-hidden="true">Dodirni me!</span></div>
    <div class="sl-broj" aria-hidden="true"><div class="sl-odo"></div></div>
    <p class="sl-oznaka">${jd(niz, 'dan', 'dana', 'dana')} zaredom</p>
    ${rekord ? '<p class="sl-rekord zlatan sakrij">Tvoj najdulji niz dosad!</p>' : o.najdulji > niz ? `<p class="sl-rekord sakrij">Rekord ${dana(o.najdulji)} · još ${o.najdulji - niz + 1} do novog</p>` : ''}
    <div class="sl-tjedan sakrij"><div class="sl-dani">${DANI.map((d, i) => `<span${i === danas ? ' class="danas"' : ''}>${d}</span>`).join('')}</div><canvas class="sl-traka"></canvas></div>
    <div class="sl-cilj sakrij"><div class="sl-cilj-vrh"><span class="sl-cilj-nas">Sljedeći cilj</span><b class="sl-cilj-n"></b></div>
      <div class="sl-cilj-red"><div class="sl-bar"><i></i><span class="plamen sl-bpl"></span></div><canvas class="sl-znacka"></canvas></div>
      <p class="sl-cilj-tx"></p></div>
    <p class="sl-poruka sakrij">${POSEBNI[niz] ? `<b>${POSEBNI[niz]}</b>` : niz === 1 ? '<b>Prva vatrica gori!</b>' : ''}Vrati se sutra da vatra ne utrne.</p>
    <div class="sl-dno sakrij"></div>`;
  host.setAttribute('aria-label', `${dana(niz)} zaredom`);
  const kut = sad.querySelector('.sl-plamen'), pl = sad.querySelector('.sl-vel'), brojEl = sad.querySelector('.sl-broj'), oznaka = sad.querySelector('.sl-oznaka'), dodir = sad.querySelector('.sl-dodir');

  // brojčanik: stupac po znamenci, stara (siva) znamenka odlazi gore, nova (vatrena) dolazi odozdo
  const odo = sad.querySelector('.sl-odo'), sS = String(prije), sN = String(niz), L = Math.max(sS.length, sN.length), CIFC = {};
  const cif = (dg, boje) => CIFC[dg + boje[0]] || (CIFC[dg + boje[0]] = H(cifraPix(dg, boje), 4, RUB));
  const stup = [];
  for (let i = 0; i < L; i++) {
    const a = sS[sS.length - L + i], b = sN[sN.length - L + i], kol = el('span', 'sl-kol');
    const ca = a != null && prije > 0 ? cif(a, BROJ_S) : null, cb = cif(b, BROJ_V), ka = el('canvas'), kb = el('canvas');
    const vis = cb.cssH; kol.style.height = vis + 'px'; kol.style.width = (ca ? ca.cssW : 0) + 'px';
    if (ca) { postavi(ka, ca); ka.style.marginLeft = -ca.cssW / 2 + 'px'; kol.appendChild(ka); }
    postavi(kb, cb); kb.style.marginLeft = -cb.cssW / 2 + 'px'; kb.style.opacity = 0; kol.appendChild(kb);
    odo.appendChild(kol); stup.push({ kol, ka: ca ? ka : null, kb, wa: ca ? ca.cssW : 0, wb: cb.cssW, ista: a === b && !!ca });
  }
  const tc = sad.querySelector('.sl-traka'), STEP = 9, trake = Array.from({ length: STEP + 1 }, (_, k) => H(tjedanPix(o.tjedan, danas, k / STEP, k > 0), TD, RUB, .25));
  postavi(tc, trake[0]);
  const zn = sad.querySelector('.sl-znacka'), dno = sad.querySelector('.sl-dno'), b = gumb(o.ime ? `Bravo, ${esc(o.ime)}!` : 'Nastavi'), dij = el('button', 'sl-link', 'Podijeli vatricu');
  dij.type = 'button'; dij.onclick = () => podijeli(niz, dij); dno.append(b, dij);

  // zrake, meki sjaj, žeravice i aureola (od 7 dana)
  const zr = zrake(sad.querySelector('.sl-zrake'));
  let gori = false, jako = 0, zj = 0, au = 0, auCilj = 0;
  fx.crtaci.push((g, dt, t) => {
    zr(t, zj); if (gori) zj = Math.min(1, zj + dt * 1.6);
    if (!gori) return; const [x, y] = centar(pl), r = pl.getBoundingClientRect();
    svjetlo(g, '#e8731f', x, y, 150 + 12 * Math.sin(t / 210) + jako * 130, .4 + jako * .45); jako *= Math.exp(-dt * 3);
    if (Math.random() < dt * 7) fx.dodaj({ x: x + rnd(-34, 34), y: y + rnd(-10, 30), vx: rnd(-20, 20), vy: rnd(-120, -60), ay: -20, zivot: rnd(.7, 1.4), boja: Math.random() < .5 ? '#f2b134' : '#e8731f', sjaj: .35, otpor: .4 });
    if (auCilj && au < 1) au = Math.min(1, au + dt * 2.4);   // aureola iskoči (malo preraste pa se smiri)
    if (au > 0) aureola(g, x, r.top - 10, au < .6 ? au / .6 * 1.18 : 1.18 - .18 * ease3((au - .6) / .4), t);
  });
  // dodir vatrice: skok i iskre, tri brza dodira = ples
  let dodiri = [];
  kut.addEventListener('click', () => {
    if (!gori) return; const sada = performance.now(); dodiri = dodiri.filter(x => sada - x < 1400); dodiri.push(sada);
    if (dodiri.length >= 3) { dodiri = []; Vatrica.ples(pl); } else Vatrica.skok(pl);
    const [x, y] = centar(pl); fx.iskre(x, y - 24, 10, { vmin: 90, vmax: 240, ay: 340, kut: -Math.PI / 2, raspon: 1.2 }); jako = Math.max(jako, .45);
    dodir.classList.remove('vidi'); if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) { }
  });

  kut.style.transform = brojEl.style.transform = oznaka.style.transform = 'translateY(64px)';
  kut.style.transform += ' scale(1.2)';
  await cekaj(650);
  // vatrica spava, ugleda iskru (otvori oči), stisne se i odskoči budna; u isti tren se zavrti brojčanik
  Vatrica.pali(pl);
  await cekaj(1180);
  gori = true; jako = 1;
  { const [x, y] = centar(pl); fx.iskre(x, y, 26, { vmin: 160, vmax: 480, ay: 380 }); }
  if (!REDUCE) host.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-4px,3px)' }, { transform: 'translate(4px,-2px)' }, { transform: 'translate(-2px,1px)' }, { transform: 'translate(0,0)' }], { duration: 260 });
  stup.slice().reverse().forEach((s, j) => {   // jedinice prve, pa desetice (kao prijenos na brojčaniku)
    const d = j * 95, ease = 'cubic-bezier(.25,1.45,.45,1)';
    if (s.wa !== s.wb) animiraj(s.kol, [{ width: s.wa + 'px' }, { width: s.wb + 'px' }], { duration: 380, delay: d, easing: 'cubic-bezier(.3,.7,.2,1)' });
    if (s.ista) { if (s.ka) animiraj(s.ka, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: d }); animiraj(s.kb, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 340, delay: d }); return; }
    if (s.ka) animiraj(s.ka, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-100%)', opacity: .2 }], { duration: 300, delay: d, easing: 'cubic-bezier(.5,0,.8,.4)' });
    animiraj(s.kb, [{ transform: 'translateY(100%)', opacity: 1 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 520, delay: d + 60, easing: ease });
  });
  await cekaj(95 * (L - 1) + 420);
  // broj zasja i odskoči, vatrica zapleše od veselja
  animiraj(brojEl, [{ transform: 'translateY(64px) scale(1)' }, { transform: 'translateY(60px) scale(1.16)', offset: .35 }, { transform: 'translateY(64px) scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'none' });
  { const r = brojEl.getBoundingClientRect(); fx.iskre(r.left + r.width / 2, r.top + 20, 16, { vmin: 120, vmax: 300, ay: 420, kut: -Math.PI / 2, raspon: 1.3, boje: ['#fff1b8', '#ffc65a', '#ffb453'] }); }
  oznaka.classList.add('upaljena');
  Vatrica.ples(pl);
  await cekaj(520);
  auCilj = niz >= 7 ? 1 : 0;
  await cekaj(380);
  for (const [e, d] of [[kut, 0], [brojEl, 30], [oznaka, 50]]) animiraj(e, [{ transform: e.style.transform }, { transform: 'translateY(0) scale(1)' }], { duration: 560, delay: d, easing: 'cubic-bezier(.3,.7,.2,1)' });
  await cekaj(300);
  { const rk = sad.querySelector('.sl-rekord'); if (rk) rk.classList.remove('sakrij'); }
  await cekaj(160);
  sad.querySelector('.sl-tjedan').classList.remove('sakrij');
  await cekaj(560);
  // kuglica vatre skoči u današnji kružić, traka se produlji
  { const [x0, y0] = centar(pl), r = tc.getBoundingClientRect(), x1 = r.left + (danas * CELL + 6.5 + 2) * TD, y1 = r.top + (6.5 + 2) * TD;
    if (!REDUCE) await new Promise(done => { let k = 0; fx.crtaci.push((g, dt) => { if (k > 1) return; k += dt / .5; const kk = Math.min(1, k), e = kk * kk * (3 - 2 * kk), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - Math.sin(kk * Math.PI) * 90;
      svjetlo(g, '#f2b134', x, y, 22, .8); g.fillStyle = '#e8731f'; g.fillRect(Math.round(x / 3) * 3 - 6, Math.round(y / 3) * 3 - 6, 12, 12); g.fillStyle = '#fff1b8'; g.fillRect(Math.round(x / 3) * 3 - 3, Math.round(y / 3) * 3 - 3, 6, 6);
      if (Math.random() < .7) fx.dodaj({ x, y, vx: rnd(-30, 30), vy: rnd(-30, 30), zivot: .35, boja: '#f2b134', otpor: 2 });
      if (kk >= 1) { k = 2; done(); } }); });
    fx.iskre(x1, y1, 14, { vmin: 80, vmax: 240, ay: 300 }); fx.prsten(x1, y1, { r0: 6, r1: 40, deb: 6, zivot: .4, boja: '#fff1b8' });
    for (let k = 1; k <= STEP; k++) { pokazi(tc, trake[k]); await cekaj(30); }
    sad.querySelector('.sl-dani .danas').classList.add('upaljen');
  }
  // cilj: traka napretka do sljedeće značke, mala vatrica jaše na kraju trake
  const ce = sad.querySelector('.sl-cilj'), bar = ce.querySelector('.sl-bar'), cn = ce.querySelector('.sl-cilj-n'), ctx = ce.querySelector('.sl-cilj-tx'), cnas = ce.querySelector('.sl-cilj-nas');
  const ZG = H(znackaPix(true), 2.6, RUB, .3), ZS = H(znackaPix(false), 2.6, RUB, .2);
  const ciljTekst = (sl, n) => { cn.textContent = dana(sl); const jos = sl - n; ctx.innerHTML = `Još <b>${dana(jos)}</b> do značke${POSEBNI[sl] ? ` „${POSEBNI[sl].replace(/!$/, '')}”` : ''}.`; };
  const traka = (p, bez) => { if (bez) { bar.classList.add('bez'); bar.style.setProperty('--p', p); void bar.offsetWidth; bar.classList.remove('bez'); } else bar.style.setProperty('--p', p); };
  const raspon = C.dosegnut ? [C.prije, niz] : [C.od, C.sljedeci];
  traka(Math.max(0, (prije - raspon[0]) / (raspon[1] - raspon[0])), true);
  postavi(zn, ZS);
  if (C.dosegnut) { cnas.textContent = 'Cilj'; cn.textContent = dana(niz); ctx.innerHTML = 'Još danas i značka je tvoja!'; } else ciljTekst(C.sljedeci, niz);
  await cekaj(240);
  ce.classList.remove('sakrij');
  await cekaj(380);
  traka((niz - raspon[0]) / (raspon[1] - raspon[0]));
  await cekaj(REDUCE ? 0 : 900);
  if (C.dosegnut) {
    // značka postane zlatna: prsten, iskre i konfeti; vatrica se začudi pa nasmije
    pokazi(zn, ZG); const r = zn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .62;
    animiraj(zn, [{ transform: 'scale(.4) rotate(-20deg)' }, { transform: 'scale(1.45) rotate(8deg)', offset: .55 }, { transform: 'scale(1) rotate(0)' }], { duration: 620, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'none' });
    fx.prsten(x, y, { r0: 8, r1: 70, deb: 8, zivot: .55, boja: '#ffc65a' }); fx.iskre(x, y, 22, { vmin: 120, vmax: 360, ay: 360, boje: ['#fff1b8', '#ffc65a', '#d98a1c'] });
    if (!REDUCE) fx.konfeti(Math.round(Math.min(140, innerWidth / 3)));
    cnas.textContent = 'Cilj ostvaren'; ctx.innerHTML = `<b>${POSEBNI[niz] || `${dana(niz)} zaredom!`}</b> Značka je tvoja.`;
    Vatrica.izraz(pl, 'cudi', .5); setTimeout(() => Vatrica.skok(pl, 'sreca'), 420);
    await cekaj(1900);
    // odmah se vidi sljedeći cilj
    cnas.textContent = 'Sljedeći cilj'; ce.classList.add('mijenja'); await cekaj(220);
    postavi(zn, ZS); traka(0, true); ciljTekst(C.sljedeci, niz); ce.classList.remove('mijenja');
  }
  await cekaj(200);
  sad.querySelector('.sl-poruka').classList.remove('sakrij');
  await cekaj(180); dno.classList.remove('sakrij');
  if (!REDUCE) setTimeout(() => { if (host.isConnected) dodir.classList.add('vidi'); setTimeout(() => dodir.classList.remove('vidi'), 3600); }, 700);
  await naDodir(b, host);
  E.zatvori();
}

/* ===== 2. ZAJEDNIČKE VATRICE ===== */
const BOJE_AV = ['#546484', '#6a5a84', '#4f7a74', '#84605a', '#5a7a4f', '#7a6a4a', '#4f6a8a'];
function glava(iz, mala) { const c = Profil.avatar(iz || {}, mala ? 44 : 52); const s = el('span', 'sl-g'); s.appendChild(c); return s; }
async function prijateljiEkran(Z) {
  const lista = Z.lista.slice().sort((a, b) => (b.zajedno.danas - a.zajedno.danas) || (b.zajedno.niz - a.zajedno.niz)).slice(0, 7);
  const E = ekran('sl-prij'), { sad, fx, host } = E;
  host.setAttribute('aria-label', 'Zajedničke vatrice');
  sad.innerHTML = `<h2 class="sl-nas sakrij">Zajedničke vatrice</h2><p class="sl-pod sakrij">Vatrica raste kad oboje prođete dnevni put.</p><ol class="sl-lista"></ol><div class="sl-dno sakrij"></div>`;
  const ol = sad.querySelector('.sl-lista');
  const redovi = lista.map((x, i) => {
    const z = x.zajedno, prvi = i === 0 && z.danas, n0 = z.danas ? z.niz - 1 : z.niz;
    const pod = z.danas ? (z.niz === 1 ? 'Prva zajednička vatrica!' : `${z.niz} ${jd(z.niz, 'dan', 'dana', 'dana')} zajedno`)
      : z.niz ? `${x.zena ? 'Danas još nije krenula' : 'Danas još nije krenuo'} · niz čeka` : 'Zapalite prvu zajedničku vatricu';
    const li = el('li', 'sl-red' + (prvi ? ' sl-prvi' : '') + (z.danas ? ' sl-danas' : ''));
    li.innerHTML = `<span class="sl-pil"></span><span class="sl-av"><span class="sl-krug${prvi ? ' par' : ''}"></span></span>
      <span class="sl-ime"><b></b><small></small></span><span class="sl-niz"><span class="plamen ugasla sl-mpl"></span><span class="sl-n">${n0}</span></span>`;
    li.querySelector('b').textContent = x.nadimak; li.querySelector('small').textContent = pod;
    const k = li.querySelector('.sl-krug'); k.style.background = BOJE_AV[i % BOJE_AV.length];
    if (prvi) k.append(glava(Z.ja.izgled, true), glava(x.izgled, true)); else k.appendChild(glava(x.izgled));
    ol.appendChild(li); return { li, x, z };
  });
  // vatreni prsten oko prvog para: pikselni prsten i plamenovi u gornjem luku (bez lica)
  const prviAv = redovi[0] && redovi[0].li.classList.contains('sl-prvi') && redovi[0].li.querySelector('.sl-av');
  let prsten = 0;
  if (prviAv) {
    const rf = Array.from({ length: 6 }, (_, f) => H(Vatrica.plamenPix(f, 6, Vatrica.VATRA, 10, 14, { r: .35, jez: 1 }), 1.5, '#5e1a14', .2));
    fx.crtaci.push((g, dt, t) => {
      if (prsten <= 0) return; prsten = Math.min(1, prsten + dt * 2.5);
      const [x, y] = centar(prviAv), R = 33, G = 2;
      svjetlo(g, '#e8731f', x, y - 5, 75, .4 * prsten);
      for (let i = 0; i < 11; i++) { const u = i / 10, a = Math.PI * (1.02 + u * .96), vel = (.75 + .55 * Math.sin(u * Math.PI)) * prsten, s = rf[(Math.floor(t / 90) + i * 3) % 6], w = s.width / DPR * vel, h = s.height / DPR * vel;
        g.save(); g.translate(x + Math.cos(a) * (R - 2), y + Math.sin(a) * (R - 2)); g.rotate(a + Math.PI / 2); g.drawImage(s, -w / 2, -h * .92, w, h); g.restore(); }
      for (let k = 0; k < 64; k++) { const a = k / 64 * TAU, r = R + 1 + Math.sin(a * 5 + t / 120) * .8;
        g.fillStyle = '#e8731f'; g.fillRect(Math.round((x + Math.cos(a) * r) / G) * G - 2, Math.round((y + Math.sin(a) * r) / G) * G - 2, 4 * prsten, 4 * prsten);
        g.fillStyle = '#f2b134'; g.fillRect(Math.round((x + Math.cos(a) * (r - 2)) / G) * G - 1, Math.round((y + Math.sin(a) * (r - 2)) / G) * G - 1, 2, 2); }
    });
  }
  // 1. naslov, 2. glave iskoče jedna ispod druge u sredini, 3. redovi se razviju
  const sredina = r => { const a = r.li.getBoundingClientRect(), b = r.li.querySelector('.sl-av').getBoundingClientRect(); return a.left + a.width / 2 - (b.left + b.width / 2); };
  redovi.forEach(r => { r.dx = sredina(r); r.li.querySelector('.sl-av').style.transform = `translateX(${r.dx}px) scale(${REDUCE ? 1 : 0})`; });
  sad.querySelector('.sl-nas').classList.remove('sakrij'); await cekaj(220); sad.querySelector('.sl-pod').classList.remove('sakrij');
  for (const r of redovi) { animiraj(r.li.querySelector('.sl-av'), [{ transform: `translateX(${r.dx}px) scale(0)` }, { transform: `translateX(${r.dx}px) scale(1.18)`, offset: .65 }, { transform: `translateX(${r.dx}px) scale(1)` }], { duration: 360, easing: 'cubic-bezier(.3,.8,.4,1.3)' }); await cekaj(100); }
  await cekaj(240);
  if (prviAv) { prsten = .01; const [x, y] = centar(prviAv); fx.prsten(x, y, { r0: 20, r1: 90, deb: 8, zivot: .5 }); fx.iskre(x, y, 20, { vmin: 140, vmax: 340, ay: 300 }); }
  await cekaj(420);
  for (const r of redovi) { animiraj(r.li.querySelector('.sl-av'), [{ transform: `translateX(${r.dx}px) scale(1)` }, { transform: 'translateX(0) scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)' }); r.li.classList.add('otvoren'); await cekaj(70); }
  await cekaj(500);
  // 4. gdje ste danas oboje prošli put: vatrica se probudi (vatrica.js) i broj naraste
  for (const r of redovi) {
    if (!r.z.danas) continue;
    r.li.querySelector('.sl-mpl').classList.remove('ugasla');
    const n = r.li.querySelector('.sl-n');
    await animiraj(n, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-14px)', opacity: 0 }], { duration: 160 });
    n.textContent = r.z.niz; n.classList.add('gori');
    animiraj(n, [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.3,.9,.3,1.3)' });
    await cekaj(200);
  }
  await cekaj(220);
  const dno = sad.querySelector('.sl-dno'), cekaju = redovi.filter(r => !r.z.danas);
  const bD = gumb('Nastavi');
  if (cekaju.length) {
    const bP = gumb('Pozovi na put', 'btn line sl-btn sl-poz'); dno.append(bP, bD); bD.className = 'sl-link';
    bP.onclick = async () => {
      const url = location.origin + location.pathname, tekst = 'Naša zajednička vatrica čeka! Prođi današnji put u Hodočasniku.';
      try { if (navigator.share) { await navigator.share({ title: 'Hodočasnik', text: tekst, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(`${tekst} ${url}`); bP.textContent = 'Poveznica je kopirana'; } catch (e) { bP.textContent = url; }
    };
  } else dno.appendChild(bD);
  dno.classList.remove('sakrij');
  await naDodir(bD, host);
  E.zatvori();
}

/* ===== POKRETANJE ===== */
let tece = false;
async function pokreni(o = {}) {
  const dan = o.dan || kljucDana(new Date());
  if (tece || !window.Vatrica || !window.Profil || store.get(KEY) === dan) return;
  const v = Profil.vatre(); if (!v.danas) return;
  tece = true; store.set(KEY, dan);
  kamo = document.activeElement;
  try {
    try { await document.fonts.load('800 40px "Baloo 2"'); } catch (e) { }
    const d = new Date(dan + 'T12:00:00'), danas = (d.getDay() + 6) % 7;
    const tjedan = DANI.map((_, i) => { const x = new Date(d); x.setDate(d.getDate() - danas + i); return i < danas && v.set.has(kljucDana(x)); });
    const zaj = Profil.prijavljen ? Promise.race([Profil.zajedno(), new Promise(r => setTimeout(() => r(null), 6000))]).catch(() => null) : Promise.resolve(null);
    await vatricaEkran({ niz: v.niz, danas, tjedan, ime: Profil.nadimak, najdulji: v.najdulji });
    const Z = await zaj;
    if (Z && Z.lista.length) await prijateljiEkran(Z);
    if (window.Album && Album.stanje) { const s = Album.stanje(); if (s.dijelova > s.preuzeto) { Album.otvori(); return; } }
    if (kamo && kamo.focus && document.contains(kamo)) kamo.focus({ preventScroll: true });
  } finally { tece = false; }
}
window.Slavlje = { pokreni, get otvoreno() { return tece; } };
}
