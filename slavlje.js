/* Hodočasnik: slavlje na kraju dnevnog puta, kao na Duolingu. Kad se zatvori karta puta, preko cijelog ekrana redom:
   1. Vatrica: vesela vatrica (vatrica.js) spava pored jučerašnjeg broja, iskra je zapali, broj skoči, a današnji dan
      u tjednu dobije kvačicu (plamena traka se produlji).
   2. Zajedničke vatrice (s profilom i uzajamnim prijateljima): niz dana kad ste oboje prošli put (baza: igra.zajednicki_niz).
      U svakom redu stoje vaši hodočasnici (PixelLab, prema liku) sa zajedničkom vatricom između vas. Gdje ste danas
      oboje prošli, mahnete, vatrica se upali iz iskre, skočite od veselja i broj naraste; tko još nije krenuo zijeva,
      a vatrica spava siva. Onima koji još nisu možeš poslati poziv.
   3. Album svetaca: ako čeka dio slagalice, otvara se njegovo preuzimanje (album.js).
   Pokazuje se jednom dnevno (hodocasnik2:slavlje). Osim hodočasnika i vatrice u parovima, crta se glatko (vektorski, u gustoći ekrana): nebo sa zvjezdicama,
   brojke s prijelazom boje i obrisom, tjedan, značka, vatreni prsten (Vatrica.crtajPlamen), okrugle iskre, meke zrake i
   konfeti. CSS je u index.html (.sl…). */
{
const KEY = 'hodocasnik2:slavlje';
const DPR = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cekaj = ms => new Promise(r => setTimeout(r, REDUCE ? Math.min(ms, 60) : ms));
const jd = (n, a, b, c) => { const m = n % 10, s = n % 100; return m === 1 && s !== 11 ? a : m >= 2 && m <= 4 && (s < 12 || s > 14) ? b : c; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const RUB = '#161a2b';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const platno = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const hx = c => { const v = parseInt(c.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
const centar = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const animiraj = (e, kf, o) => REDUCE ? (Object.assign(e.style, kf[kf.length - 1]), Promise.resolve()) : e.animate(kf, Object.assign({ fill: 'forwards' }, o)).finished.catch(() => { });

/* ===== RAČUNALO: stupac uvećan koliko stane =====
   Na računalu je sadržaj bio velik kao na mobitelu, sitan usred velikog ekrana. Na širokom zaslonu stupac (.sl-sad) dobije
   CSS zoom koliko stane po visini i širini (najviše 1,8×), a vatrica se razmjesti u dva stupca (CSS, .sl-lj i .sl-dj).
   Platna se zato crtaju gušće (GUST), a mjere iz getBoundingClientRect (vidljivi pikseli zaslona) dijele se s KZ kad
   postaju CSS pikseli unutar stupca. Mobitel: KZ = GUST = 1. */
const SIROKO = () => matchMedia('(min-width: 760px) and (min-height: 480px)').matches;
let KZ = 1, GUST = 1;
const gustoca = () => SIROKO() ? Math.max(1, Math.min(1.8, innerWidth / 480, innerHeight / 400)) : 1;
function zum(sad) {
  KZ = 1; sad.style.zoom = ''; if (!SIROKO()) return;
  const mh = sad.style.minHeight; sad.style.minHeight = '0px';
  const h = sad.offsetHeight, w = sad.offsetWidth; sad.style.minHeight = mh;
  const k = Math.min(1.8, innerHeight * .96 / h, innerWidth * .94 / w);
  if (k > 1.03) { KZ = k; sad.style.zoom = k; }
}

/* ===== GLATKO CRTANJE (platno barem u dvostrukoj gustoći) ===== */
const D2 = Math.max(2, DPR);
function glatko(w, h, fn, q = 1) { const d = D2 * q * GUST, c = platno(w * d, h * d), g = c.getContext('2d'); g.scale(d, d); fn(g); c.cssW = w; c.cssH = h; return c; }
function postavi(cv, src) { cv.width = src.width; cv.height = src.height; cv.style.width = src.cssW + 'px'; cv.style.height = src.cssH + 'px'; pokazi(cv, src); }
function pokazi(cv, src) { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0); }

/* brojke: Baloo 2, prijelaz boje odozgo prema dolje, tamni obris i blagi odsjaj gore */
const BROJ_V = ['#fff3bd', '#ffd056', '#ffa22e', '#f2671f'];
const BROJ_S = ['#b9bfd2', '#959bb4', '#767d9b', '#5e6584'];
const FS = 94, OB = 5, FONT = `800 ${FS}px "Baloo 2", Nunito, system-ui, sans-serif`;
let MJ = null;
function cifra(d, boje) {
  const mg = platno(4, 4).getContext('2d'); mg.font = FONT;
  if (!MJ) { const m = mg.measureText('0123456789'); MJ = { a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }; }
  const m = mg.measureText(String(d)), P = OB + 3, w = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + 2 * P, h = Math.ceil(MJ.a + MJ.d) + 2 * P;
  return glatko(w, h, g => {
    const x = P + m.actualBoundingBoxLeft, y = P + MJ.a; g.font = FONT; g.textBaseline = 'alphabetic';
    g.lineJoin = 'round'; g.lineWidth = OB * 2; g.strokeStyle = RUB; g.strokeText(String(d), x, y);
    const gr = g.createLinearGradient(0, P, 0, P + MJ.a + MJ.d); boje.forEach((b, i) => gr.addColorStop(i / (boje.length - 1), b));
    g.fillStyle = gr; g.fillText(String(d), x, y);
    g.globalCompositeOperation = 'source-atop'; const sv = g.createLinearGradient(0, P, 0, P + MJ.a * .45); sv.addColorStop(0, 'rgba(255,255,255,.32)'); sv.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sv; g.fillRect(0, 0, w, P + MJ.a * .45);
  }, 1.25);
}
/* značka cilja: vrpca u obliku V i zlatna medalja s vatricom; siva dok cilj nije dosegnut */
function znacka(zlatna) {
  const Z = zlatna ? { v1: '#e2452e', v2: '#b8321f', r1: '#ffd56b', r2: '#c27a17', u1: '#fff4c8', u2: '#ffc54a' } : { v1: '#5d6585', v2: '#4a5170', r1: '#a7adc3', r2: '#5d6585', u1: '#9aa1b9', u2: '#737a98' };
  return glatko(44, 54, g => {
    const traka = (pts, b) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = b; g.fill(); g.lineWidth = 2; g.strokeStyle = RUB; g.lineJoin = 'round'; g.stroke(); };
    traka([[38, 2], [28, 2], [17, 26], [27, 26]], Z.v2); traka([[6, 2], [16, 2], [27, 26], [17, 26]], Z.v1);
    const cx = 22, cy = 36, R = 15;
    let gr = g.createLinearGradient(0, cy - R, 0, cy + R); gr.addColorStop(0, Z.r1); gr.addColorStop(1, Z.r2);
    g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fillStyle = gr; g.fill(); g.lineWidth = 2.2; g.strokeStyle = RUB; g.stroke();
    gr = g.createRadialGradient(cx - 4, cy - 5, 1, cx, cy, 11.5); gr.addColorStop(0, Z.u1); gr.addColorStop(1, Z.u2);
    g.beginPath(); g.arc(cx, cy, 11.2, 0, TAU); g.fillStyle = gr; g.fill();
    Vatrica.crtajPlamen(g, cx, cy + 8.5, 16, .3, { A: 0, sivo: !zlatna, obris: .7 });
    if (zlatna) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(cx - 8, cy - 8, 2.2, 1.1, -.7, 0, TAU); g.fill(); }
  });
}

/* tjedan: kružići, vatrena traka i kvačice; napredak 0..1 koliko se traka produljila do danas (mjere kao prije: 44,2 px po danu) */
const CELL = 13, KR = 5.5, TD = 3.4;
function tjedan(done, danas, napredak, upaljen) {
  const W = (7 * CELL + 4) * TD, Hh = (13 + 4) * TD, cy = (6.5 + 2) * TD, cx = i => (i * CELL + 6.5 + 2) * TD, r = KR * TD, lit = done.map((v, i) => v || (upaljen && i === danas));
  return glatko(W, Hh, g => {
    for (let i = 0; i < 7; i++) {   // prazni kružići
      g.beginPath(); g.arc(cx(i), cy, r - 1.2, 0, TAU); g.fillStyle = i === danas ? '#3a2d33' : '#2b3150'; g.fill();
      g.lineWidth = 2.6; g.strokeStyle = i === danas ? '#c2561f' : '#454c6c'; g.stroke();
    }
    const runs = []; for (let i = 0; i < 7;) { if (lit[i]) { let j = i; while (j + 1 < 7 && lit[j + 1]) j++; runs.push([i, j]); i = j + 1; } else i++; }
    const gr = g.createLinearGradient(0, cy - r, 0, cy + r); gr.addColorStop(0, '#ffd86b'); gr.addColorStop(.55, '#ffa12e'); gr.addColorStop(1, '#ec6a20');
    for (const [a, b] of runs) {
      let x0 = cx(a), x1 = cx(b), rr = r;
      if (b === danas && upaljen) { if (a === danas) rr = r * Math.max(.15, napredak); else x1 = cx(b - 1) + (cx(b) - cx(b - 1)) * napredak; }
      g.beginPath(); g.moveTo(x0, cy - rr); g.lineTo(x1, cy - rr); g.arc(x1, cy, rr, -Math.PI / 2, Math.PI / 2); g.lineTo(x0, cy + rr); g.arc(x0, cy, rr, Math.PI / 2, Math.PI * 1.5); g.closePath();
      g.fillStyle = gr; g.fill(); g.lineWidth = 2.4; g.strokeStyle = RUB; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse((x0 + x1) / 2, cy - rr * .55, Math.max(3, (x1 - x0) / 2 + rr * .45), rr * .18, 0, 0, TAU); g.fill();
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 7; i++) if (lit[i] && (i !== danas || napredak >= 1)) {   // kvačice
      const x = cx(i), kv = () => { g.beginPath(); g.moveTo(x - 7.5, cy + .3); g.lineTo(x - 2.4, cy + 5.4); g.lineTo(x + 8, cy - 5.6); };
      g.save(); g.translate(0, 1.6); kv(); g.lineWidth = 5; g.strokeStyle = 'rgba(120,40,10,.45)'; g.stroke(); g.restore();
      kv(); g.lineWidth = 4.6; g.strokeStyle = '#ffffff'; g.stroke();
    }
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
    this.c = el('canvas', 'sl-fx'); host.appendChild(this.c); this.g = this.c.getContext('2d'); this.p = []; this.crtaci = []; this.zivo = true;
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
    const B = [['#ffc94d', '#e29a1f'], ['#fff3c4', '#e8d49a'], ['#ff8a2a', '#d65a17'], ['#7fc0f0', '#4b8fd0'], ['#ff8fb0', '#d9608a'], ['#8fe0a0', '#4fb46a']];
    for (let i = 0; i < n; i++) { const b = B[i % B.length]; this.dodaj({ tip: 'konf', x: rnd(0, this.w), y: rnd(-60, -6), vx: rnd(-16, 16), vy: rnd(70, 135), zivot: rnd(2.6, 3.8), kasni: rnd(0, .7), boja: b[0], boja2: b[1], f: rnd(0, TAU), fs: rnd(5, 11), vr: rnd(-3, 3), w: rnd(8, 12) }); }
  }
  prsten(x, y, o = {}) { this.dodaj(Object.assign({ x, y, tip: 'prsten', zivot: .6, r0: 10, r1: 150, deb: 10, boja: '#ffb453' }, o)); }
  korak(t) {
    const dt = Math.min(.05, ((t - (this.zad || t)) / 1000) || 0); this.zad = t;
    const g = this.g; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, this.w, this.h);
    for (const fn of this.crtaci) fn(g, dt, t);
    const zivi = [];
    for (const p of this.p) {
      if (p.kasni > 0) { p.kasni -= dt; zivi.push(p); continue; }
      p.t += dt; if (p.t >= p.zivot) continue; zivi.push(p);
      const k = p.t / p.zivot, a = 1 - k;
      if (p.tip === 'prsten') {   // glatki prsten: širi se i blijedi
        const r = p.r0 + (p.r1 - p.r0) * (1 - (1 - k) ** 2.2), deb = p.deb * (1 - k * .6);
        g.save(); g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.globalAlpha = .22 * a; g.lineWidth = deb * 2.2; g.strokeStyle = p.boja; g.stroke();
        g.globalAlpha = .95 * a; g.lineWidth = deb * .6; g.strokeStyle = '#fff4d0'; g.stroke(); g.restore();
        continue;
      }
      if (p.tip === 'konf') {   // konfet: pada, vijuga, vrti se i prevrće (dvije strane različite boje)
        p.x += (p.vx + Math.sin(p.t * 4.5 + p.f) * 46) * dt; p.y += p.vy * dt;
        const ok = Math.cos(p.t * p.fs + p.f); g.save(); g.globalAlpha = k > .82 ? (1 - k) / .18 : 1; g.translate(p.x, p.y); g.rotate(p.f + p.t * p.vr); g.scale(1, Math.max(.08, Math.abs(ok)));
        g.fillStyle = ok > 0 ? p.boja : p.boja2; g.beginPath(); g.ellipse(0, 0, p.w / 2, p.w * .3, 0, 0, TAU); g.fill(); g.restore();
        continue;
      }
      const ot = Math.exp(-p.otpor * dt); p.vx *= ot; p.vy = p.vy * ot + p.ay * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.sjaj) svjetlo(g, p.boja, p.x, p.y, 12 + p.vel * 5, p.sjaj * a);
      g.globalAlpha = Math.min(1, a * 1.3); g.fillStyle = p.boja; g.beginPath(); g.arc(p.x, p.y, (1.6 + p.vel) * (1 - k * .45), 0, TAU); g.fill(); g.globalAlpha = 1;
    }
    this.p = zivi;
  }
}

/* noćno nebo: glatki prijelaz i meke zvjezdice */
function nebo(host) {
  const c = el('canvas', 'sl-nebo'), W = innerWidth, Hh = innerHeight; c.width = W * DPR; c.height = Hh * DPR; host.appendChild(c);
  const g = c.getContext('2d'); g.scale(DPR, DPR);
  const gr = g.createLinearGradient(0, 0, 0, Hh); ['#121627', '#1a2036', '#222844', '#2a2838', '#2c272e'].forEach((b, i, A) => gr.addColorStop(i / (A.length - 1), b));
  g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < W * Hh / 2600; i++) { const x = r() * W, y = r() * Hh * .72, v = r(), rad = v < .15 ? 1.5 : v < .5 ? 1.05 : .75;
    g.globalAlpha = v < .15 ? .95 : v < .5 ? .7 : .45; g.fillStyle = v < .2 ? '#fff4dc' : '#c9cde0'; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    if (v < .08) { g.globalAlpha = .35; g.fillRect(x - 4, y - .4, 8, .8); g.fillRect(x - .4, y - 4, .8, 8); } }
  g.globalAlpha = 1;
}

/* ===== EKRAN ===== */
let kamo = null;
function ekran(cls) {
  GUST = gustoca(); KZ = 1;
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
/* aureola iznad vatrice od 7 dana: zlatni obruč koji lebdi, s odsjajem */
function aureola(g, x, y, k, t) {
  if (k <= 0) return; const rx = 27 * k, ry = 7.5 * k, yy = y + (REDUCE ? 0 : Math.sin(t / 420) * 2.5);
  svjetlo(g, '#ffc65a', x, yy, 54 * k, .38 * k);
  g.save(); g.lineCap = 'round';
  g.lineWidth = 7.5 * k; g.strokeStyle = 'rgba(120,70,10,.45)'; g.beginPath(); g.ellipse(x, yy + 1.2, rx, ry, 0, 0, TAU); g.stroke();
  const gr = g.createLinearGradient(0, yy - ry - 3, 0, yy + ry + 3); gr.addColorStop(0, '#fff7d6'); gr.addColorStop(.45, '#ffd45e'); gr.addColorStop(1, '#d58a1a');
  g.lineWidth = 5.2 * k; g.strokeStyle = gr; g.beginPath(); g.ellipse(x, yy, rx, ry, 0, 0, TAU); g.stroke();
  g.lineWidth = 1.7 * k; g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(x, yy - .6, rx, ry, 0, Math.PI * 1.12, Math.PI * 1.42); g.stroke();
  g.restore();
}
/* misao dana ispod vatrice: svaki dan druga (svi igrači isti dan vide istu), redom kroz cijeli popis prije ponavljanja */
const MISLI = [
  ['Tvoj osmijeh je tvoj plamen. Ne zaboravi ga dijeliti.'],
  ['Ti si kao plamen: učini dobro djelo i zapali druge.'],
  ['Mala vatra grije cijelu sobu. I tvoja mala dobrota je dovoljna.'],
  ['Plamen ništa ne gubi kad zapali drugu svijeću. Dijeli radost.'],
  ['Vi ste svjetlo svijeta.', 'Mt 5,14'],
  ['Danas nekome reci lijepu riječ. Riječ može ugrijati srce.'],
  ['Vatra raste kad je hraniš. Vjera raste kad je živiš.'],
  ['Jedna svijeća razbija tamu cijele sobe. Budi nečija svijeća.'],
  ['Molitva je drvo za tvoju vatricu. Ne zaboravi je danas.'],
  ['Nasmiješi se nekome tko je tužan. I to je hodočašće.'],
  ['Budi ono što trebaš biti i zapalit ćeš cijeli svijet.', 'sv. Katarina Sijenska'],
  ['Hodočasnik ne žuri. Svaki korak je dar.'],
  ['Zahvali danas za tri stvari. Zahvalnost razgori srce.'],
  ['Gospodin je svjetlost moja i spasenje moje.', 'Ps 27,1'],
  ['Tvoja vatrica grije i one koji je ne vide.'],
  ['Oprosti nekome danas. Oproštenje je najtoplija vatra.'],
  ['I najmanja iskra može zapaliti veliku vatru.'],
  ['Učini dobro u tišini. Bog vidi i ono skriveno.'],
  ['Svjetiljka se ne stavlja pod posudu. Neka se tvoje dobro vidi.'],
  ['Kad ti je teško, sjeti se: i noću zvijezde svijetle.'],
  ['Javi se danas nekome tko ti nedostaje.'],
  ['Vjera je plamen koji se predaje iz ruke u ruku.'],
  ['Ne gasi tuđi plamen da bi tvoj jače gorio.'],
  ['Vatra se ne čuva, vatra se dijeli.'],
  ['Svaki dan na putu korak je bliže Bogu.'],
  ['Ljubav je jedina vatra koja nikad ne izgori.'],
  ['Pogledaj nekoga u oči i nasmiješi se. Tako malo, a toliko znači.'],
  ['Budi kao vatra u ognjištu: tiha, ali topla.'],
  ['Tvoja je riječ svjetiljka nozi mojoj.', 'Ps 119,105'],
  ['Ondje gdje je mrak, ti donesi svjetlo.'],
  ['Sveci su obični ljudi koji su dopustili da ih Bog zapali.'],
  ['Danas podijeli nešto svoje: vrijeme, osmijeh ili kruh.'],
  ['Plamen uvijek gleda prema gore. Podigni i ti pogled.'],
  ['Ugrij nečiji dan lijepom porukom.'],
  ['Možda baš danas netko moli za tebe. Zato tvoja vatrica gori.'],
  ['Jutro počni molitvom, a dan završi zahvalom.'],
  ['Iz male iskre dobrote rađa se velika radost.'],
  ['Budi svjetlo i kad te nitko ne gleda.'],
  ['Ne broji koliko daješ. Ni vatra ne broji koliko grije.'],
  ['Kad ne znaš što reći, nasmiješi se. I to je molitva.'],
  ['Svaki dobar dan počinje malim „da” Bogu.'],
  ['Neka sunce ne zađe nad tvojom srdžbom. Pomiri se još danas.', 'prema Ef 4,26'],
  ['Dobra riječ je kao drvo na vatri: sve oko sebe ugrije.'],
  ['Bog ne traži savršene, nego srca koja gore.'],
  ['Sutra je nova dionica puta. Vrati se da vatra ne utrne.'],
  ['Hodaj polako, ali ne stani. Tvoja vatrica ide s tobom.'],
  ['Budi danas nečiji anđeo čuvar.'],
  ['Svjetlo u tebi veće je od svake tame oko tebe.'],
  ['Pogledaj nebo i zahvali. Isti Bog pali zvijezde i tvoje srce.'],
  ['Daj malo više nego što misliš da možeš. Bog će dodati ostalo.'],
  ['Tvoja dobrota putuje dalje nego što misliš.'],
  ['Zapali danas svijeću za nekoga tko je treba.'],
  ['Ne treba ti velik plamen. Treba ti plamen koji ne prestaje.'],
  ['Ustrajnost je tajna vatre. Vidimo se sutra!'],
  ['Gdje su dvojica ili trojica sabrana u moje ime, ondje sam ja među njima.', 'Mt 18,20'],
  ['Ljubi svoga bližnjega kao sebe samoga.', 'Mk 12,31'],
  ['Dobro djelo je iskra. Ne znaš koliku će vatru zapaliti.'],
  ['Tvoja vatrica danas je nečiji razlog za osmijeh.'],
];
const nzd = (a, b) => b ? nzd(b, a % b) : a;
function misaoDana(dan) {
  const N = MISLI.length, d = Math.floor(Date.UTC(+dan.slice(0, 4), +dan.slice(5, 7) - 1, +dan.slice(8, 10)) / 864e5);
  let k = Math.round(N * .618); while (nzd(k, N) !== 1) k++;   // korak bez zajedničkog djelitelja: prođe sve poruke prije ponavljanja
  return MISLI[((d * k) % N + N) % N];
}
async function podijeli(n, gumbEl, misao) {
  const tekst = `${misao ? misao + ' ' : ''}Moja vatrica na Hodočasniku gori već ${dana(n)} zaredom. Pridruži se na put!`, url = 'https://hodocasnik.eu';
  try { if (navigator.share) { await navigator.share({ title: 'Hodočasnik', text: tekst, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${tekst} ${url}`); const st = gumbEl.textContent; gumbEl.textContent = 'Kopirano!'; setTimeout(() => { gumbEl.textContent = st; }, 1600); } catch (e) { }
}
async function vatricaEkran(o) {
  const niz = Math.max(1, o.niz), prije = niz - 1, danas = o.danas, C = cilj(niz), rekord = niz >= 2 && niz >= (o.najdulji || 0);
  const M = o.misao != null ? MISLI[((o.misao % MISLI.length) + MISLI.length) % MISLI.length] : misaoDana(o.dan || kljucDana(new Date()));
  const E = ekran('sl-vatra'), { sad, fx, host } = E;
  sad.innerHTML = `<div class="sl-lj"><div class="sl-plamen"><span class="sl-zrake" aria-hidden="true"></span><span class="plamen ugasla sl-vel" data-ostro="${(1.7 * GUST).toFixed(2)}"></span><span class="sl-dodir" aria-hidden="true">Dodirni me!</span></div>
    <div class="sl-broj" aria-hidden="true"><div class="sl-odo"></div></div>
    <p class="sl-oznaka">${jd(niz, 'dan', 'dana', 'dana')} zaredom</p>
    ${rekord ? '<p class="sl-rekord zlatan sakrij">Tvoj najdulji niz dosad!</p>' : o.najdulji > niz ? `<p class="sl-rekord sakrij">Rekord ${dana(o.najdulji)} · još ${o.najdulji - niz + 1} do novog</p>` : ''}</div>
    <div class="sl-dj"><div class="sl-tjedan sakrij"><div class="sl-dani">${DANI.map((d, i) => `<span${i === danas ? ' class="danas"' : ''}>${d}</span>`).join('')}</div><canvas class="sl-traka"></canvas></div>
    <div class="sl-cilj sakrij"><div class="sl-cilj-vrh"><span class="sl-cilj-nas">Sljedeći cilj</span><b class="sl-cilj-n"></b></div>
      <div class="sl-cilj-red"><div class="sl-bar"><i></i><span class="plamen sl-bpl" data-ostro="${GUST.toFixed(2)}"></span></div><canvas class="sl-znacka"></canvas></div>
      <p class="sl-cilj-tx"></p></div>
    <p class="sl-poruka sakrij">${POSEBNI[niz] ? `<b>${POSEBNI[niz]}</b>` : niz === 1 ? '<b>Prva vatrica gori!</b>' : ''}<span class="sl-misao">${M[0].split(' ').map(r => `<span class="sl-r">${esc(r)}</span>`).join(' ')}</span>${M[1] ? `<small class="sl-izvor">${esc(M[1])}</small>` : ''}</p>
    <div class="sl-dno sakrij"></div></div>`;
  host.setAttribute('aria-label', `${dana(niz)} zaredom`);
  const kut = sad.querySelector('.sl-plamen'), pl = sad.querySelector('.sl-vel'), brojEl = sad.querySelector('.sl-broj'), oznaka = sad.querySelector('.sl-oznaka'), dodir = sad.querySelector('.sl-dodir');

  // brojčanik: stupac po znamenci, stara (siva) znamenka odlazi gore, nova (vatrena) dolazi odozdo
  const odo = sad.querySelector('.sl-odo'), sS = String(prije), sN = String(niz), L = Math.max(sS.length, sN.length), CIFC = {};
  const cif = (dg, boje) => CIFC[dg + boje[0]] || (CIFC[dg + boje[0]] = cifra(dg, boje));
  const stup = [];
  for (let i = 0; i < L; i++) {
    const a = sS[sS.length - L + i], b = sN[sN.length - L + i], kol = el('span', 'sl-kol');
    const ca = a != null && prije > 0 ? cif(a, BROJ_S) : null, cb = cif(b, BROJ_V), ka = el('canvas'), kb = el('canvas');
    const vis = cb.cssH; kol.style.height = vis + 'px'; kol.style.width = (ca ? ca.cssW : 0) + 'px';
    if (ca) { postavi(ka, ca); ka.style.marginLeft = -ca.cssW / 2 + 'px'; kol.appendChild(ka); }
    postavi(kb, cb); kb.style.marginLeft = -cb.cssW / 2 + 'px'; kb.style.opacity = 0; kol.appendChild(kb);
    odo.appendChild(kol); stup.push({ kol, ka: ca ? ka : null, kb, wa: ca ? ca.cssW : 0, wb: cb.cssW, ista: a === b && !!ca });
  }
  const tc = sad.querySelector('.sl-traka'), STEP = 9, trake = Array.from({ length: STEP + 1 }, (_, k) => tjedan(o.tjedan, danas, k / STEP, k > 0));
  postavi(tc, trake[0]);
  const zn = sad.querySelector('.sl-znacka'), dno = sad.querySelector('.sl-dno'), b = gumb(o.ime ? `Bravo, ${esc(o.ime)}!` : 'Nastavi'), dij = el('button', 'sl-link', 'Podijeli vatricu');
  dij.type = 'button'; dij.onclick = () => podijeli(niz, dij, M[0]); dno.append(b, dij);
  zum(sad);

  // zrake, meki sjaj, žeravice i aureola (od 7 dana)
  const zrEl = sad.querySelector('.sl-zrake');
  let gori = false, jako = 0, zj = 0, au = 0, auCilj = 0;
  fx.crtaci.push((g, dt, t) => {
    if (!gori) return; if (!zj) { zj = 1; zrEl.classList.add('on'); } const [x, y] = centar(pl), r = pl.getBoundingClientRect(), sc = r.width / (pl.offsetWidth || r.width);
    svjetlo(g, '#e8731f', x, y, (150 + 12 * Math.sin(t / 210) + jako * 130) * sc, .4 + jako * .45); jako *= Math.exp(-dt * 3);
    if (Math.random() < dt * 7) fx.dodaj({ x: x + rnd(-34, 34) * sc, y: y + rnd(-10, 30) * sc, vx: rnd(-20, 20), vy: rnd(-120, -60), ay: -20, zivot: rnd(.7, 1.4), boja: Math.random() < .5 ? '#f2b134' : '#e8731f', sjaj: .35, otpor: .4 });
    if (auCilj && au < 1) au = Math.min(1, au + dt * 2.4);   // aureola iskoči (malo preraste pa se smiri)
    if (au > 0) aureola(g, x, r.top - 10 * sc, sc * (au < .6 ? au / .6 * 1.18 : 1.18 - .18 * ease3((au - .6) / .4)), t);
  });
  // dodir vatrice: skok i iskre, tri brza dodira = ples
  let dodiri = [];
  kut.addEventListener('click', () => {
    if (!gori) return; const sada = performance.now(); dodiri = dodiri.filter(x => sada - x < 1400); dodiri.push(sada);
    if (dodiri.length >= 3) { dodiri = []; Vatrica.ples(pl); } else Vatrica.skok(pl);
    const [x, y] = centar(pl); fx.iskre(x, y - 24, 10, { vmin: 90, vmax: 240, ay: 340, kut: -Math.PI / 2, raspon: 1.2 }); jako = Math.max(jako, .45);
    dodir.classList.remove('vidi'); if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) { }
  });

  // početak: vatrica uvećana u sredini ekrana (raste od dna), broj i natpis odmah ispod; kad krene tjedan, sve se vrati gore
  const ZOOM = REDUCE ? 1 : 1.7, r1 = kut.getBoundingClientRect(), r2 = oznaka.getBoundingClientRect(), rast = kut.offsetHeight * (ZOOM - 1) * KZ;
  const dy = Math.round((innerHeight * .47 - (r1.top - rast + r2.bottom) / 2) / KZ), dx = Math.round((innerWidth / 2 - (r1.left + r1.width / 2)) / KZ);
  kut.style.transformOrigin = '50% 100%';
  kut.style.transform = `translate(${dx}px,${dy}px) scale(${ZOOM})`; brojEl.style.transform = oznaka.style.transform = `translate(${dx}px,${dy}px)`;
  await cekaj(650);
  // vatrica spava, ugleda iskru (otvori oči), stisne se i odskoči budna; u isti tren se zavrti brojčanik
  Vatrica.pali(pl); if (window.Zvuk && Zvuk.efekt) Zvuk.efekt('vatrica_pali');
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
  animiraj(brojEl, [{ transform: `translate(${dx}px,${dy}px) scale(1)` }, { transform: `translate(${dx}px,${dy - 4}px) scale(1.16)`, offset: .35 }, { transform: `translate(${dx}px,${dy}px) scale(1)` }], { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'none' });
  { const r = brojEl.getBoundingClientRect(); fx.iskre(r.left + r.width / 2, r.top + 20, 16, { vmin: 120, vmax: 300, ay: 420, kut: -Math.PI / 2, raspon: 1.3, boje: ['#fff1b8', '#ffc65a', '#ffb453'] }); }
  oznaka.classList.add('upaljena');
  Vatrica.ples(pl);
  await cekaj(520);
  auCilj = niz >= 7 ? 1 : 0;
  await cekaj(380);
  for (const [e, d] of [[kut, 0], [brojEl, 40], [oznaka, 70]]) animiraj(e, [{ transform: e.style.transform }, { transform: 'translate(0,0) scale(1)' }], { duration: 720, delay: d, easing: 'cubic-bezier(.45,0,.2,1)' });
  await cekaj(300);
  { const rk = sad.querySelector('.sl-rekord'); if (rk) rk.classList.remove('sakrij'); }
  await cekaj(160);
  sad.querySelector('.sl-tjedan').classList.remove('sakrij');
  await cekaj(560);
  // kuglica vatre skoči u današnji kružić, traka se produlji
  { const [x0, y0] = centar(pl), r = tc.getBoundingClientRect(), x1 = r.left + (danas * CELL + 6.5 + 2) * TD * KZ, y1 = r.top + (6.5 + 2) * TD * KZ;
    if (!REDUCE) await new Promise(done => { let k = 0; fx.crtaci.push((g, dt) => { if (k > 1) return; k += dt / .5; const kk = Math.min(1, k), e = kk * kk * (3 - 2 * kk), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - Math.sin(kk * Math.PI) * 90;
      svjetlo(g, '#f2b134', x, y, 26, .85); g.fillStyle = '#ff8a1c'; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(x - 1, y - 1, 3.6, 0, TAU); g.fill();
      if (Math.random() < .7) fx.dodaj({ x, y, vx: rnd(-30, 30), vy: rnd(-30, 30), zivot: .35, boja: '#f2b134', otpor: 2 });
      if (kk >= 1) { k = 2; done(); } }); });
    fx.iskre(x1, y1, 14, { vmin: 80, vmax: 240, ay: 300 }); fx.prsten(x1, y1, { r0: 6, r1: 40, deb: 6, zivot: .4, boja: '#fff1b8' });
    for (let k = 1; k <= STEP; k++) { pokazi(tc, trake[k]); await cekaj(30); }
    sad.querySelector('.sl-dani .danas').classList.add('upaljen');
  }
  // cilj: traka napretka do sljedeće značke, mala vatrica jaše na kraju trake
  const ce = sad.querySelector('.sl-cilj'), bar = ce.querySelector('.sl-bar'), cn = ce.querySelector('.sl-cilj-n'), ctx = ce.querySelector('.sl-cilj-tx'), cnas = ce.querySelector('.sl-cilj-nas');
  const ZG = znacka(true), ZS = znacka(false);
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
    pokazi(zn, ZG); if (window.Zvuk && Zvuk.efekt) Zvuk.efekt('znacka');
    const r = zn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .62;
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
  // misao dana: riječ po riječ
  sad.querySelector('.sl-poruka').classList.remove('sakrij');
  const rijeci = sad.querySelectorAll('.sl-r');
  rijeci.forEach((w, i) => animiraj(w, [{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 120 + i * 60, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'both' }));
  { const iz = sad.querySelector('.sl-izvor'); if (iz) animiraj(iz, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 160 + rijeci.length * 60, fill: 'both' }); }
  await cekaj(Math.min(1100, 260 + rijeci.length * 60)); dno.classList.remove('sakrij');
  if (!REDUCE) setTimeout(() => { if (host.isConnected) dodir.classList.add('vidi'); setTimeout(() => dodir.classList.remove('vidi'), 3600); }, 700);
  await naDodir(b, host);
  E.zatvori();
}

/* ===== 2. ZAJEDNIČKE VATRICE =====
   U svakom redu stoji mali par: ti lijevo i prijatelj desno, a između vas zajednička vatrica. Ti si svoj lik iz ormara,
   a prijatelj svoj lik iz izgleda koji baza pamti uz profil (gh); dok ga baza ne zna, prijatelj je početni hodočasnik ili
   hodočasnica. Likovi su Ghibli slojevi iz ormara (Ormar.ghSlika) i miču se cijeli: dišu, pozdrave poskokom, skaču od
   veselja ili se protegnu i zijevnu. Ako ormar nije učitan, stoje PixelLab trake (likovi/hodocasnici/) kao prije.
   Vatrica je PixelLab traka (likovi/vatrica/). Kad ste oboje danas prošli put, oba se jave, vatrica se upali iz iskre,
   a vi skočite od veselja; inače prijatelj zijeva, a vatrica spava siva. */
const HOD = { disanje: [8, 150, 1], mahanje: [13, 95], slavlje: [17, 85], cekanje: [13, 110] };   // [okvira, ms, petlja]
const VKL = { spava: [8, 160, 1], pali: [17, 90], treperenje: [8, 110, 1] };
const SLH = {};
const slikaH = put => SLH[put] || (SLH[put] = new Promise(r => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => { }) : Promise.resolve()).then(() => r(i)); i.onerror = () => r(null); i.src = put + '?v=1'; }));
/* tiho učitavanje u pozadini (igra.js): trake hodočasnika za Zajedničke vatrice, samo s profilom (bez njega toga ekrana nema) */
const pripremi = async () => { if (!window.Profil || !Profil.prijavljen) return; for (const l of ['m', 'z']) for (const k in HOD) await slikaH(`likovi/hodocasnici/${l}_${k}.png`); };
const likOd = iz => iz && iz.lik === 'z' ? 'z' : 'm';
/* pravi lik igrača sprijeda (100×184, stopala na dnu): gh iz izgleda, inače početni komplet; null bez ormara */
function likSlika(iz) {
  const O = window.Ormar; if (!O || !O.ghSlika) return null;
  const sp = likOd(iz), gh = iz && iz.gh && Array.isArray(iz.gh.i) && iz.gh.i.length ? iz.gh : (O.ghPocetni && O.ghPocetni(sp));
  try { return gh ? O.ghSlika(sp, gh) : null; } catch (e) { return null; }
}
const PAROVI = new Set();
let parRaf = 0;
function noviPar(jaIz, tiIz, danas) {
  const W = 420, H = 218, c = el('canvas'); c.width = W; c.height = H;
  const sad = () => performance.now(), ja = likOd(jaIz), ti = likOd(tiIz);
  const P = { c, g: c.getContext('2d'), ja: { lik: ja, img: likSlika(jaIz), k: 'disanje', t0: sad(), faza: 0 }, ti: { lik: ti, img: likSlika(tiIz), k: 'disanje', t0: sad() - 600, faza: 900 }, vat: { k: danas ? 'treperenje' : 'spava', t0: sad() }, danas, zijev: sad() + 2500 };
  if (danas) P.vat.k = 'spava';   // upali se kasnije, kad vatrica tog reda dođe na red
  for (const a of [P.ja, P.ti]) if (!a.img) for (const k in HOD) slikaH(`likovi/hodocasnici/${a.lik}_${k}.png`);
  for (const k in VKL) slikaH(`likovi/vatrica/${k}.png`);
  P.igraj = (a, k) => { a.k = k; a.t0 = sad(); if (!parRaf) parRaf = requestAnimationFrame(crtajParove); };
  P.mahni = () => { if (REDUCE) return; P.igraj(P.ja, 'mahanje'); P.igraj(P.ti, P.danas ? 'mahanje' : 'cekanje'); };
  P.upali = () => {   // bez kretanja: vatrica odmah gori, bez skoka
    if (REDUCE) { P.igraj(P.vat, 'treperenje'); return; }
    P.igraj(P.vat, 'pali'); setTimeout(() => { P.igraj(P.ja, 'slavlje'); P.igraj(P.ti, 'slavlje'); }, 950);
  };
  PAROVI.add(P); if (!parRaf) parRaf = requestAnimationFrame(crtajParove);
  return P;
}
/* pravi lik u pokretu: cijeli se lik njiše, skače i rasteže oko stopala (x, Y); trajanje je kao u PixelLab traci */
function crtajLik(g, a, x, Y, now, traje) {
  const im = a.img, w = im.width * .92, h = im.height * .92, p = REDUCE ? 0 : Math.min(1, Math.max(0, (now - a.t0) / traje));
  let dy = 0, rot = 0, sx = 1, sy = 1;
  if (REDUCE || a.k === 'disanje') { const b = REDUCE ? 0 : Math.sin((now + a.faza) / 2600 * TAU); sy = 1 + .013 * b; sx = 1 - .006 * b; }
  else if (a.k === 'mahanje') {   // pozdrav: dva mala poskoka s naginjanjem lijevo-desno
    const q = (p * 2) % 1, sm = 1 - p * .35; dy = -Math.sin(q * Math.PI) * 7 * sm; rot = Math.sin(p * TAU * 2) * .085 * sm;
    if (q < .1 || q > .92) { sy = .95; sx = 1.03; }
  } else if (a.k === 'slavlje') {   // dva velika skoka od veselja, s čučnjem prije i poslije
    const q = (p * 2) % 1, z = q < .14 ? q / .14 : q > .86 ? (1 - q) / .14 : 1, let_ = q >= .14 && q <= .86 ? (q - .14) / .72 : 0;
    dy = -Math.sin(let_ * Math.PI) * 18; sy = z < 1 ? 1 - .1 * (1 - z) : 1 + .05 * Math.sin(let_ * Math.PI); sx = z < 1 ? 1 + .06 * (1 - z) : 1 - .03 * Math.sin(let_ * Math.PI);
  } else if (a.k === 'cekanje') {   // protegne se i zijevne, pa se malo objesi
    const e = Math.sin(Math.min(1, p / .6) * Math.PI); sy = 1 + .05 * e - (p > .6 ? .02 * Math.sin((p - .6) / .4 * Math.PI) : 0); sx = 1 - .02 * e; rot = -.05 * e;
  }
  g.save(); g.translate(x, Y + 2 + dy); g.rotate(rot); g.scale(sx, sy);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, -w / 2, -h, w, h);
  g.restore();
}
function okvirTrake(g, im, f, n, fw, x, y, k, a = 1) { if (!im) return; g.save(); g.globalAlpha = a; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, Math.min(f, n - 1) * fw, 0, fw, fw, x, y, fw * k, fw * k); g.restore(); }
async function crtajParove(now) {
  parRaf = 0;
  for (const P of PAROVI) {
    if (!P.c.isConnected) { if (P.bio) PAROVI.delete(P); continue; }
    P.bio = 1;
    const { g, c } = P, Y = c.height - 26;
    g.clearRect(0, 0, c.width, c.height);
    const gr = g.createLinearGradient(0, Y - 20, 0, c.height); gr.addColorStop(0, '#3d5a3a'); gr.addColorStop(1, '#2a3d2a');
    g.fillStyle = gr; g.fillRect(0, Y - 6, c.width, c.height); g.fillStyle = '#4f7346'; g.fillRect(0, Y - 8, c.width, 4);
    g.fillStyle = 'rgba(10,8,20,.35)'; for (const [x, w] of [[105, 46], [315, 46], [210, 26]]) { g.beginPath(); g.ellipse(x, Y, w, 7, 0, 0, TAU); g.fill(); }
    // prijatelj koji još nije krenuo s vremena na vrijeme zijevne
    if (!P.danas && !REDUCE && now > P.zijev && P.ti.k === 'disanje') { P.igraj(P.ti, 'cekanje'); P.zijev = now + 5200; }
    for (const [a, x] of [[P.ja, 105], [P.ti, 315]]) {
      let [n, ms] = HOD[a.k], f = REDUCE ? 0 : Math.max(0, Math.floor((now - a.t0) / ms));
      if (!HOD[a.k][2] && f >= n) { a.k = 'disanje'; a.t0 = now; [n, ms] = HOD.disanje; f = 0; }
      if (HOD[a.k][2]) f %= n;
      if (a.img) crtajLik(g, a, x, Y, now, n * ms);
      else okvirTrake(g, await slikaH(`likovi/hodocasnici/${a.lik}_${a.k}.png`), f, n, 192, x - 96, Y - 186, 1);
    }
    { const v = P.vat; let [n, ms] = VKL[v.k], f = REDUCE ? 0 : Math.max(0, Math.floor((now - v.t0) / ms));
      if (!VKL[v.k][2] && f >= n) { v.k = 'treperenje'; v.t0 = now; [n, ms] = VKL.treperenje; f = 0; }
      if (VKL[v.k][2]) f %= n;
      okvirTrake(g, await slikaH(`likovi/vatrica/${v.k}.png`), f, n, 128, 210 - 64 * .62, Y - 123 * .62, .62); }
  }
  if (PAROVI.size && !REDUCE) parRaf = requestAnimationFrame(crtajParove);
}
async function prijateljiEkran(Z) {
  // pravi likovi trebaju Ghibli slojeve iz ormara; na kraju dana su obično već učitani
  if (window.Ormar && Ormar.ghibli) await Promise.race([Ormar.ghibli().catch(() => { }), cekaj(2500)]);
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
    li.innerHTML = `<span class="sl-pil"></span><span class="sl-av sl-par"></span>
      <span class="sl-ime"><b></b><small></small></span><span class="sl-niz"><span class="sl-n">${n0}</span></span>`;
    li.querySelector('b').textContent = x.nadimak; li.querySelector('small').textContent = pod;
    const par = noviPar(Z.ja.izgled, x.izgled || (x.zena ? { lik: 'z' } : null), !!z.danas);
    li.querySelector('.sl-par').appendChild(par.c);
    ol.appendChild(li); return { li, x, z, par };
  });
  zum(sad);
  const prviAv = redovi[0] && redovi[0].li.classList.contains('sl-prvi') && redovi[0].li.querySelector('.sl-av');
  // 1. naslov, 2. parovi iskoče jedan ispod drugog u sredini i mahnu, 3. redovi se razviju
  const sredina = r => { const a = r.li.getBoundingClientRect(), b = r.li.querySelector('.sl-av').getBoundingClientRect(); return a.left + a.width / 2 - (b.left + b.width / 2); };
  redovi.forEach(r => { r.dx = sredina(r) / KZ; r.li.querySelector('.sl-av').style.transform = `translateX(${r.dx}px) scale(${REDUCE ? 1 : 0})`; });
  sad.querySelector('.sl-nas').classList.remove('sakrij'); await cekaj(220); sad.querySelector('.sl-pod').classList.remove('sakrij');
  for (const r of redovi) { animiraj(r.li.querySelector('.sl-av'), [{ transform: `translateX(${r.dx}px) scale(0)` }, { transform: `translateX(${r.dx}px) scale(1.18)`, offset: .65 }, { transform: `translateX(${r.dx}px) scale(1)` }], { duration: 360, easing: 'cubic-bezier(.3,.8,.4,1.3)' }); r.par.mahni(); await cekaj(100); }
  await cekaj(240);
  if (prviAv) { const [x, y] = centar(prviAv); fx.prsten(x, y, { r0: 20, r1: 90, deb: 8, zivot: .5 }); fx.iskre(x, y, 20, { vmin: 140, vmax: 340, ay: 300 }); }
  await cekaj(420);
  for (const r of redovi) { animiraj(r.li.querySelector('.sl-av'), [{ transform: `translateX(${r.dx}px) scale(1)` }, { transform: 'translateX(0) scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)' }); r.li.classList.add('otvoren'); await cekaj(70); }
  await cekaj(500);
  // 4. gdje ste danas oboje prošli put: vatrica se upali iz iskre, oba hodočasnika skoče od veselja i broj naraste
  for (const r of redovi) {
    if (!r.z.danas) continue;
    r.par.upali(); await cekaj(1000);
    { const [x, y] = centar(r.li.querySelector('.sl-par')); fx.iskre(x, y + 4, 8, { vmin: 60, vmax: 160, ay: 260 }); }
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
    await vatricaEkran({ niz: v.niz, danas, tjedan, ime: Profil.nadimak, najdulji: v.najdulji, dan, misao: o.misao });
    const Z = await zaj;
    if (Z && Z.lista.length) await prijateljiEkran(Z);
    if (window.Album && Album.stanje) { const s = Album.stanje(); if (s.dijelova > s.preuzeto) { Album.otvori(); return; } }
    if (kamo && kamo.focus && document.contains(kamo)) kamo.focus({ preventScroll: true });
  } finally { tece = false; }
}
window.Slavlje = { pokreni, pripremi, get otvoreno() { return tece; }, misli: () => MISLI.map(m => m.slice()), misaoDana };
}
