/* Ghibli likovi na putu (PixelLab). Hodočasnik i hodočasnica slažu se sloj po sloj iz likovi/put/{m,z}/ (isti predmeti i
   boje kao u ormaru: Ormar.izgled().gh), a Isus, Gospa i golubica dolaze gotovi iz likovi/put/isus.png, gospa.png i
   golubica.png. Popis sličica je likovi/put/put.json (alati/likovi/ghibli/put_pakiraj.py).
   Sve sličice su u zajedničkom prostoru 256×256: stopala na retku 220, sredina lika na stupcu 128. Složeni lik ide u
   list ćelija 160×224 (stupci 48–207 i reci 0–223 tog prostora), pa je sidro nogu u ćeliji (80, 220).
   scena.js od ovoga traži okvir (GhibliPut.okvir) u istom obliku kao od starog slagača; dok lik nije složen, vraća
   null i scena crta starog chibija. */
(() => {
  const BAZA = 'likovi/put/', V = '4';
  const CW = 160, CH = 224, X0 = 48, FEET = 220, SRED = 128;
  const RED = ['stap_iza', 'ruksak_iza', 'baza', 'donji', 'obuca', 'gornji', 'pojas', 'ruksak', 'u_ruci', 'ogrtac', 'kosa', 'brada', 'pokrivalo', 'aureola'];
  let META = null, METAP = null;
  const SLIKE = new Map();
  const slika = p => { if (!SLIKE.has(p)) SLIKE.set(p, new Promise((ok, ne) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ne(new Error(p)); i.src = BAZA + p + '?v=' + V; })); return SLIKE.get(p); };
  const meta = () => METAP || (METAP = fetch(BAZA + 'put.json?v=' + V).then(r => r.json()).then(m => (META = m)));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

  /* ---- prebojavanje, isto kao u ormar.js (da lik na putu bude kao u ormaru) ---- */
  function oboji(d, hex) {   // boja preko sjena: tamni obrub ostaje, svjetlina sloja vodi novu boju
    const t = rgb(hex); let s = 0, n = 0;
    for (let p = 0; p < d.length; p += 4) { if (!d[p + 3]) continue; const Y = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255; if (Y > 0.13) { s += Y; n++; } }
    if (!n) return; const m = s / n;
    for (let p = 0; p < d.length; p += 4) {
      if (!d[p + 3]) continue; const Y = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255; if (Y <= 0.13) continue;
      const k = Y / m;
      for (let c = 0; c < 3; c++) d[p + c] = Math.max(0, Math.min(255, k <= 1 ? t[c] * k : t[c] + (255 - t[c]) * Math.min(1, (k - 1) * 0.9)));
    }
  }
  function obojiKozu(d, hex, ref) {   // samo topli tonovi kože, ne rublje, oči ni obrub
    const t = rgb(hex);
    for (let p = 0; p < d.length; p += 4) {
      if (!d[p + 3]) continue; const r = d[p], g = d[p + 1], b = d[p + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510, s = mx ? (mx - mn) / mx : 0;
      const hue = (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180 / Math.PI + 360) % 360;
      if (s > 0.12 && l > 0.38 && (hue < 45 || hue > 350)) for (let c = 0; c < 3; c++) d[p + c] = Math.max(0, Math.min(255, d[p + c] * t[c] / ref[c]));
    }
  }

  /* ---- jedan sloj: sličica k animacije a (ili zamjena) kao ImageData u prostoru 256×256 ---- */
  const RAD = document.createElement('canvas'); RAD.width = RAD.height = 256;
  const rg = RAD.getContext('2d', { willReadFrequently: true });
  function okvirSloja(e, img, a, k) {
    const A = e.a, idx = A[a] && A[a][k] !== undefined ? A[a][k] : (a === 'hod' || a === 'voz') && A.st ? A.st[0] : null;   // bez animacije: stoji bočno (nikad na magarcu ni biciklu)
    if (idx === null || idx === undefined) return null;
    const [sx, sw, sh, dx, dy] = e.f[idx]; if (!sw) return null;
    rg.clearRect(0, 0, 256, 256); rg.drawImage(img, sx, 0, sw, sh, dx, dy, sw, sh);
    return { d: rg.getImageData(0, 0, 256, 256), dx, dy, sw, sh };
  }
  /* kosa pod kapom: u svakom stupcu obriši piksele kose iznad gornjeg ruba pokrivala */
  function rezi(kosa, kapa) {
    const K = kapa.d.data, H = kosa.d.data, top = new Int16Array(256).fill(-1);
    for (let x = 0; x < 256; x++) for (let y = 0; y < 256; y++) if (K[(y * 256 + x) * 4 + 3]) { top[x] = y; break; }
    for (let x = 0; x < 256; x++) if (top[x] >= 0) for (let y = 0; y < top[x]; y++) H[(y * 256 + x) * 4 + 3] = 0;
  }

  /* ---- složeni list jednog lika: ćelije u jednom redu, popis animacija → stupci ---- */
  const JAH = ['mag', 'magi', 'ped', 'pedi'];   // jahanje (magarac, motor) i pedaliranje (tandem): bliži dio i daljnja noga
  async function slozi(sp, gh, jah = false) {
    const M = await meta(), S = M.spol[sp]; if (!S) return null;
    const ids = (gh.i || []).map(String).filter(id => S.predmeti[id]);
    const slojevi = [{ e: S.baza, utor: 'baza', koza: gh.koza || null }, ...ids.map(id => ({ e: S.predmeti[id], utor: S.predmeti[id].u, boja: (gh.b || {})[id] || null, id }))];
    // ruksak je u dva sloja: remeni preko odjeće i torba iza tijela (da se ruka vidi)
    ids.forEach(id => { const e = S.predmeti[id]; if (e.iza) slojevi.push({ e: e.iza, utor: 'ruksak_iza', boja: (gh.b || {})[id] || null, id }); });
    const skriva = slojevi.some(s => s.e.skriva), reze = slojevi.find(s => s.e.reze);
    const L = slojevi.filter(s => !(skriva && s.utor === 'kosa')).sort((a, b) => RED.indexOf(a.utor) - RED.indexOf(b.utor));
    const imgs = await Promise.all(L.map(s => slika(s.e.d)));
    const anim = jah ? { mag: [], magi: [], ped: [], pedi: [] } : { hod: [], voz: [], st: [], sp: [] };
    const n = { hod: M.anim.hod, voz: M.anim.voz, st: 1, sp: 1, mag: M.anim.mag || 0, magi: M.anim.mag || 0, ped: M.anim.ped || 0, pedi: M.anim.ped || 0 };
    const stupci = []; let col = 0;
    for (const a of Object.keys(anim)) for (let k = 0; k < n[a]; k++) { anim[a].push(col++); stupci.push([a, k]); }
    const c = document.createElement('canvas'); c.width = CW * stupci.length; c.height = CH;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const od = document.createElement('canvas'); od.width = od.height = 256; const og = od.getContext('2d');
    stupci.forEach(([a, k], ci) => {
      let kapa = null;
      if (reze) { const i = L.indexOf(reze); kapa = okvirSloja(reze.e, imgs[i], a, k); }
      L.forEach((s, i) => {
        if ((a === 'voz' || JAH.includes(a)) && (s.utor === 'u_ruci' || s.utor === 'stap_iza')) return;   // u vožnji ništa u rukama
        const o = okvirSloja(s.e, imgs[i], a, k); if (!o) return;
        if (s.koza) obojiKozu(o.d.data, s.koza, S.baza.koza); else if (s.boja) oboji(o.d.data, s.boja);
        if (s.utor === 'kosa' && kapa) rezi(o, kapa);
        og.putImageData(o.d, 0, 0, o.dx, o.dy, o.sw, o.sh);
        g.drawImage(od, X0, 0, CW, CH, ci * CW, 0, CW, CH); og.clearRect(0, 0, 256, 256);
      });
    });
    return { c, anim, sp };
  }
  /* gotovi likovi (Isus, Gospa, golubica): sličice iz jednog PNG-a u ćelije */
  async function gotov(ime) {
    const M = await meta(), e = M[ime]; if (!e) return null;
    const img = await slika(e.d), anim = {}, stupci = []; let col = 0;
    for (const a of Object.keys(e.a)) { anim[a] = e.a[a].map(() => col++); e.a[a].forEach(idx => stupci.push(idx)); }
    const c = document.createElement('canvas'); c.width = CW * stupci.length; c.height = CH;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    stupci.forEach((idx, ci) => { const [sx, sw, sh, dx, dy] = e.f[idx]; if (sw) g.drawImage(img, sx, 0, sw, sh, ci * CW + dx - X0, dy, sw, sh); });
    return { c, anim };
  }

  const LIST = {};        // p, j, g, d: složeni listovi
  const CEKA = {};        // tko se slaže (zadnji zahtjev pobjeđuje)
  let naPromjenu = null;
  const sidro = { p: [7, 26], j: [8, 28], g: [8, 28] };   // sidra starih malih likova (scena.js LIK_SID), da lik stane na isto mjesto
  const kP = 0.5;   // mjerilo prema chibiju: lik je visok kao stari chibi (173 px Ghibli ≈ 85 px chibija), pa pola chibijeva mjerila
  function okv(who, L, col) {
    const o = sidro[who] || [0, 0];
    return { hi: true, gh: true, sh: L.c, sx: col * CW, sy: 0, W: CW, H: CH, ax: SRED - X0, ay: FEET, mx: o[0], my: o[1], w: 16, kP };
  }
  const tik = (n, ms) => Math.floor(performance.now() / ms) % n;
  const API = {
    kP,
    /* hodočasnik iz ormara: sp 'm' | 'z', gh { i: [id], b: { id: '#boja' }, koza } */
    odjeni(sp, gh) {
      if (!gh || !Array.isArray(gh.i) || !gh.i.length) return Promise.resolve(null);
      const key = sp + JSON.stringify(gh); if (LIST.p && LIST.p.key === key) return Promise.resolve(LIST.p);
      const t = CEKA.p = (CEKA.p || 0) + 1;
      return slozi(sp, gh).then(L => {
        if (CEKA.p !== t || !L) return null; L.key = key; L.gh = gh; LIST.p = L; LIST.pj = null; if (naPromjenu) naPromjenu('p');
        // sličice za magarca, tandem i motor slažu se odmah iza, da ne usporavaju prvi prikaz
        setTimeout(() => { if (CEKA.p !== t) return; slozi(sp, gh, true).then(J => { if (CEKA.p !== t || !J) return; J.key = key; LIST.pj = J; if (naPromjenu) naPromjenu('pj'); }).catch(() => {}); }, 60);
        return L;
      }).catch(() => null);
    },
    /* jahač na vozilu: sličica b animacije a ('mag', 'magi', 'ped', 'pedi' ili 'voz') u listu 160×224, sidro nogu (80, 220);
       null dok lik nije složen */
    jahac(a, b) {
      const L = a === 'voz' ? LIST.p : LIST.pj; if (!L || !L.anim[a]) return null;
      const col = L.anim[a][((b % L.anim[a].length) + L.anim[a].length) % L.anim[a].length];
      return col === undefined ? null : { c: L.c, sx: col * CW, sy: 0, W: CW, H: CH, x0: X0 };
    },
    /* kadrovi vozila iz #62: za magarac i tandem, za svaki od 24 kadra [sličica, pomak x, pomak y] 256-prostora u platnu vozila */
    vozila62: () => META && META.vozila || null,
    spol: () => LIST.p ? LIST.p.sp : null,
    /* obuća za stremen magarca (imena iz #62): gojzerice/gležnjače base_shoes, tenisice sneakers, sandale sandals, bosi bos */
    obuca62() {
      const L = LIST.p; if (!L || !META) return 'bos';
      const S = META.spol[L.sp], id = (L.gh.i || []).map(String).find(i => S.predmeti[i] && S.predmeti[i].u === 'obuca');
      if (!id) return 'bos';
      const ime = (S.predmeti[id].n || '').toLowerCase();
      return /^tenisice$/.test(ime) ? 'sneakers' : /sandale/.test(ime) && L.sp === 'm' ? 'sandals' : 'base_shoes';
    },
    ucitajGotove() {
      ['isus', 'gospa', 'golubica'].forEach((ime, i) => { const who = 'jgd'[i]; if (LIST[who] || CEKA[who]) return; CEKA[who] = 1; gotov(ime).then(L => { if (L) { LIST[who] = L; if (naPromjenu) naPromjenu(who); } }).catch(() => {}); });
    },
    promjena(fn) { naPromjenu = fn; },
    spreman: who => !!LIST[who],
    /* okvir za scenu: who 'p' | 'j' | 'g', k kao u scena.js (hod, s, sd, sf, sfh, sup, sup2, fu, fu2, su, su2, you), faza hoda ph */
    okvir(who, k, ph = 0) {
      const L = LIST[who]; if (!L) return null;
      const A = L.anim;
      if (k === 'kabina') {
        // u zatvorenoj kabini (auti iz ormara, helikopteri, avioni): kroz prozor se vidi glava, pa je sidro kuk kao kod starog
        // malog lika (scena.js HIP_P, HIP_J); hodočasnik sjedi (vožnja, sličica 4), Isus je bočno (stoji, vidi se samo gore)
        const kuk = who === 'p' ? (L.sp === 'z' ? [112, 148] : [112, 166]) : [122, 149], col = who === 'p' ? A.voz && A.voz[4] : who === 'j' ? A.st && A.st[0] : null;
        if (col === null || col === undefined) return null;
        return Object.assign(okv(who, L, col), { ax: kuk[0] - X0, ay: kuk[1], mx: who === 'p' ? 7 : 8, my: 21 });
      }
      const hod = n => Math.floor(ph * 2.25 + (who === 'j' ? n / 2 : 0)) % n;
      let col = null;
      if (who === 'p') {
        if (k === 'hod') col = A.hod[hod(A.hod.length)];
        else if (k === 's') col = A.st[0];
        else if (k === 'fu' || k === 'fu2') col = A.sp[0];
        // sjedeće poze (sd, sf, sfh, sup, sup2) još idu starim likom: vozila s jahačima su sljedeća faza
      } else if (who === 'j') {
        if (k === 'hod') col = A.hod[hod(A.hod.length)];
        else if (k === 's') col = A.st[0];
        else if (k === 'you') col = A.sp[tik(A.sp.length, 360)];   // okrenut igraču, polako diše
      } else if (who === 'g') {
        if (k === 's') col = A.st[0];
        else if ((k === 'rame' || k === 'pok') && A[k]) col = A[k][Math.max(0, Math.min(A[k].length - 1, Math.floor(ph)))];   // poze iz PixelLaba: ph je sličica
        else if (k === 'dis' && A.dis) col = A.dis[Math.floor(ph) % A.dis.length];   // okrenuta igraču, ruke sklopljene, smiješi se i diše
        else if (k === 'su' || k === 'su2') col = A.dis[0];   // bez poza: mirna, okrenuta igraču
      }
      return col === null || col === undefined ? null : okv(who, L, col);
    },
    /* Gospine poze uz hodočasnika: koliko sličica ima „ruka na rame” i „pokazuje” (null dok Gospa nije učitana) */
    gospaPoze() { const L = LIST.g; return L && L.anim.rame && L.anim.pok ? { rame: L.anim.rame.length, pok: L.anim.pok.length } : null; },
    golubica(ph) { const L = LIST.d; if (!L) return null; const col = L.anim.let[Math.floor(ph) % L.anim.let.length]; return { c: L.c, sx: col * CW, sy: 0, W: CW, H: CH }; },
    list: who => LIST[who] || null
  };
  window.GhibliPut = API;
})();
