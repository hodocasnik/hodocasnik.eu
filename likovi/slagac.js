/*
 * Hodočasnik – slagač likova (chibi)
 * Slaže sprite sheet lika iz slojeva i mijenja boje prema paletama.
 * Podaci: likovi/ormar.json, a slike slojeva su ili stranice atlasa (stil A, likovi/atlas_A_*.png)
 * ili zasebne slike blokova (stil C, likovi/C/*.webp). Generator je u alati/likovi/.
 *
 *   const slagac = await Slagac.ucitaj('likovi/');
 *   const platno = await slagac.slozi(slagac.zadani, { spol: 'f', odabir: { koza: { id: 'tijelo', boje: { boja: '#e2aa7c' } }, ... } });
 *
 * Stil ima W×H piksela lika i S piksela lista po pikselu lika (A: S = 1, C: S = 6, glatki detalji i meki obris).
 * Rezultat je <canvas> veličine 8·W·S × 4·H·S (sličica je W·S × H·S):
 *   red 0: stoji sprijeda (4 okvira), pa maše sprijeda (stupci 4 i 5),
 *   red 1: hoda udesno (8), red 2: hoda ulijevo (8),
 *   red 3: bočne poze za scenu: stoji, maše, sjedi, sjedi ruke naprijed, sjedi i maše, sjedi s kacigom,
 *          maše (druga sličica), sjedi i maše (druga sličica).
 * slozi(stil, lik, null, { samo: 'sprijeda' }) složi samo prvu sličicu (W·S × H·S), za sličice u ormaru i profilu.
 * Sidra bočnih poza su u pikselima lika: stilovi[stil].sidra[spol][poza] = [x, y, 'noge' | 'kuk'].
 */
(function (global) {
  'use strict';

  function hexInt(h) { return parseInt(h.slice(1), 16); }
  function lc(h) { return (h || '').toLowerCase(); }

  function nearest(hex, palette) {
    const v = hexInt(hex), r = v >> 16, g = (v >> 8) & 255, b = v & 255;
    let best = null, bd = 1e9;
    for (const c of Object.values(palette)) {
      const w = hexInt(c), d = ((w >> 16) - r) ** 2 + (((w >> 8) & 255) - g) ** 2 + ((w & 255) - b) ** 2;
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  function newCanvas(w, h) {
    if (typeof OffscreenCanvas !== 'undefined' && !global.document) return new OffscreenCanvas(w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  function pusti(c) { if (c) { c.width = 0; c.height = 0; } }

  /* Meki obris (isti kao dorada u scena.js): tanak gladak obris oko oblika, svijetli rub gore desno i blaga sjena
     dolje lijevo. A je platno sličice; rezultat ide u out (iste veličine), rim i sh su pomoćna platna te veličine. */
  function dorada(A, D, out, rim, sh) {
    const W = A.width, Hh = A.height, d = .7 * D;
    const rg = rim.getContext('2d');
    rg.globalCompositeOperation = 'copy'; rg.drawImage(A, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#ffffff'; rg.fillRect(0, 0, W, Hh);
    rg.globalCompositeOperation = 'destination-out'; rg.drawImage(A, -d, d);
    const sg = sh.getContext('2d');
    sg.globalCompositeOperation = 'copy'; sg.drawImage(A, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#1a1030'; sg.fillRect(0, 0, W, Hh);
    sg.globalCompositeOperation = 'destination-out'; sg.drawImage(A, d * 1.4, -d * 1.4);
    const g = A.getContext('2d');
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .38; g.drawImage(rim, 0, 0); g.globalAlpha = .16; g.drawImage(sh, 0, 0); g.restore();
    const og = out.getContext('2d'), t = .6 * D;
    og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, W, Hh);
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; og.drawImage(A, Math.cos(a) * t, Math.sin(a) * t); }
    og.globalCompositeOperation = 'source-in'; og.fillStyle = '#2a2032'; og.fillRect(0, 0, W, Hh);
    og.globalCompositeOperation = 'source-over'; og.drawImage(A, 0, 0);
    return out;
  }

  /* Mala predmemorija s ograničenjem (po broju piksela), da list u velikoj razlučivosti ne pojede memoriju mobitela. */
  class Spremnik {
    constructor(max, oslobodi) { this.max = max; this.m = new Map(); this.zbroj = 0; this.oslobodi = oslobodi; }
    get(k) { const e = this.m.get(k); if (!e) return undefined; this.m.delete(k); this.m.set(k, e); return e.v; }
    set(k, v, px) {
      if (this.m.has(k)) { this.zbroj -= this.m.get(k).px; this.m.delete(k); }
      this.m.set(k, { v, px }); this.zbroj += px;
      for (const [kk, e] of this.m) {
        if (this.zbroj <= this.max || this.m.size <= 1) break;
        this.m.delete(kk); this.zbroj -= e.px; if (this.oslobodi) this.oslobodi(e.v);
      }
    }
  }

  class Slagac {
    constructor(manifest, base) {
      this.m = manifest;
      this.base = base;
      this.atlasi = {};
      this.cache = new Map();
      this.predmeti = {};
      for (const it of manifest.predmeti) this.predmeti[it.slot + '/' + it.id] = it;
      this.n = manifest.okvira || 10;
      /** stil za igru: C (glatki detalji i meki obris) kad ga ima, inače A */
      this.zadani = manifest.stilovi.C ? 'C' : 'A';
      // stil C: dekodirane slike blokova i prebojani blokovi drže se ograničeno (pikseli), sličice sprijeda zasebno
      // (izbačene slike se ne zatvaraju ručno, jer ih možda baš crta neko drugo slaganje; oslobodi ih skupljač smeća)
      this.slikeC = new Spremnik(6e6);
      this.blokC = new Spremnik(8e6);
      this.prviC = new Spremnik(6e6);
    }

    /** verzija (npr. '4') se dodaje uz ormar.json i atlase, da preglednik ne uzme stare iz predmemorije */
    static async ucitaj(base = '', verzija = '') {
      const q = verzija ? '?v=' + encodeURIComponent(verzija) : '';
      const res = await fetch(base + 'ormar.json' + q);
      const sl = new Slagac(await res.json(), base);
      sl.q = q;
      return sl;
    }

    stilovi() { return Object.keys(this.m.stilovi); }

    /** piksela lista po pikselu lika */
    mjera(stil) { return (this.m.stilovi[stil] && this.m.stilovi[stil].S) || 1; }

    async _atlas(stil, i) {
      const key = stil + i;
      if (!this.atlasi[key]) {
        this.atlasi[key] = (async () => {
          const blob = await (await fetch(this.base + this.m.stilovi[stil].atlasi[i] + (this.q || ''))).blob();
          return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        })();
      }
      return this.atlasi[key];
    }

    /* slika bloka iz zasebne datoteke (stil C) */
    _slika(stil, b) {
      const st = this.m.stilovi[stil], url = this.base + (st.mapa || '') + b.f + (this.q || '');
      let p = this.slikeC.get(url);
      if (!p) {
        p = (async () => {
          const res = await fetch(url);
          if (!res.ok) throw new Error('nema ' + b.f);
          return createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        })();
        p.catch(() => this.slikeC.m.delete(url));
        this.slikeC.set(url, p, b.w * b.h * this.n);
      }
      return p;
    }

    /* položaj sličice i u bloku: A je traka (sve u jednom retku), C je mreža od kol stupaca */
    _poz(stil, b, i) {
      const kol = this.m.stilovi[stil].kol;
      return kol ? [(i % kol) * b.w, Math.floor(i / kol) * b.h] : [i * b.w, 0];
    }

    poza(odabir) {
      if (odabir.rekvizit) return 'stap';
      if (odabir.u_ruci && odabir.u_ruci.id === 'knjiga') return 'knjiga';
      return 'slobodno';
    }

    /** Boje svih kanala predmeta (s obrvama vezanima uz kosu). */
    boje(slot, sel, odabir) {
      const it = this.predmeti[slot + '/' + sel.id];
      const out = {};
      for (const [ch, spec] of Object.entries(it.kanali || {})) {
        let c = (sel.boje && sel.boje[ch]) || spec.zadano;
        if (slot === 'lice' && ch === 'obrve') {
          const k = odabir.kosa;
          if (k) {
            const kit = this.predmeti['kosa/' + k.id];
            c = (k.boje && k.boje.boja) || kit.kanali.boja.zadano;
          }
        }
        out[ch] = lc(c);
      }
      return out;
    }

    /* mape boja predmeta: stil A ih ima u ormar.json, a stil C u zasebnoj datoteci po predmetu (st.boje), koja se
       dohvati tek kad lik nosi taj predmet u boji koja nije zadana */
    _mape(stil, key) {
      const st = this.m.stilovi[stil];
      if (!st.boje) return Promise.resolve(((st.mape_boja || this.m.mape_boja)[key]) || {});
      const url = this.base + st.boje + key.replace('/', '-') + '.json' + (this.q || '');
      this.mapeC = this.mapeC || new Map();
      if (!this.mapeC.has(url)) this.mapeC.set(url, fetch(url).then(r => r.ok ? r.json() : {}).catch(() => ({})));
      return this.mapeC.get(url);
    }

    /* tablica zamjene boja za predmet: izvorni ton -> novi ton */
    async _lut(stil, key, boje) {
      const it = this.predmeti[key];
      const lut = new Map();
      const treba = Object.entries(boje).some(([ch, cilj]) => it.kanali[ch] && cilj !== lc(it.kanali[ch].zadano));
      if (!treba) return lut;
      const mape = await this._mape(stil, key);
      for (const [ch, cilj] of Object.entries(boje)) {
        const spec = it.kanali[ch];
        if (!spec || cilj === lc(spec.zadano) || !mape[ch]) continue;
        const pal = this.m.palete[spec.paleta];
        let dst = mape[ch].dst[cilj];
        if (!dst) dst = mape[ch].dst[lc(nearest(cilj, pal))] || mape[ch].dst[nearest(cilj, pal)];
        if (!dst) continue;
        mape[ch].src.forEach((s, i) => { if (s !== dst[i]) lut.set(hexInt(s), hexInt(dst[i])); });
      }
      return lut;
    }

    /* prebojaj dio platna; poluprozirni rubovi (stil C) mijenjaju se prema najbližem tonu iz tablice */
    _prebojaj(ctx, x, y, w, h, lut, meko) {
      if (!lut.size) return;
      const img = ctx.getImageData(x, y, w, h), d = img.data;
      let src = null;
      const blizu = new Map();
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (!a) continue;
        const v = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        const n = lut.get(v);
        if (n !== undefined) { d[i] = n >> 16; d[i + 1] = (n >> 8) & 255; d[i + 2] = n & 255; continue; }
        if (!meko || a === 255) continue;
        // platno čuva poluprozirne piksele premnožene, pa se boja malo pomakne: traži ton unutar te greške
        let m = blizu.get(v * 256 + a);
        if (m === undefined) {
          if (!src) src = [...lut.keys()];
          const tol = Math.ceil(255 / a) + 1, r = v >> 16, g = (v >> 8) & 255, b = v & 255;
          let best = -1, bd = 1e9;
          for (const s of src) {
            const dd = Math.max(Math.abs((s >> 16) - r), Math.abs(((s >> 8) & 255) - g), Math.abs((s & 255) - b));
            if (dd <= tol && dd < bd) { bd = dd; best = s; }
          }
          m = best < 0 ? null : [lut.get(best), r - (best >> 16), g - ((best >> 8) & 255), b - (best & 255)];
          blizu.set(v * 256 + a, m);
        }
        if (m) {
          const t = m[0];
          d[i] = Math.max(0, Math.min(255, (t >> 16) + m[1])); d[i + 1] = Math.max(0, Math.min(255, ((t >> 8) & 255) + m[2])); d[i + 2] = Math.max(0, Math.min(255, (t & 255) + m[3]));
        }
      }
      ctx.putImageData(img, x, y);
    }

    async _blok(stil, key, b, boje) {
      const ck = [stil, key, b.a, b.x, b.y, b.f, JSON.stringify(boje)].join('|');
      if (b.f) {
        // stil C: prebojani blok (cijela mreža sličica), u ograničenoj predmemoriji
        let p = this.blokC.get(ck);
        if (!p) {
          p = (async () => {
            const slika = await this._slika(stil, b);
            const c = newCanvas(slika.width, slika.height), ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(slika, 0, 0);
            this._prebojaj(ctx, 0, 0, c.width, c.height, await this._lut(stil, key, boje), true);
            return c;
          })();
          p.catch(() => this.blokC.m.delete(ck));
          this.blokC.set(ck, p, b.w * b.h * this.n);
        }
        return p;
      }
      if (this.cache.has(ck)) return this.cache.get(ck);
      const p = (async () => {
        const atlas = await this._atlas(stil, b.a);
        const w = b.w * this.n, h = b.h;
        const c = newCanvas(w, h);
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(atlas, b.x, b.y, w, h, 0, 0, w, h);
        this._prebojaj(ctx, 0, 0, w, h, await this._lut(stil, key, boje), false);
        return c;
      })();
      this.cache.set(ck, p);
      return p;
    }

    /* stil C, jedna sličica bloka (i = 0 sprijeda, 13 sjedi s kacigom): mala prebojana slika */
    async _prvi(stil, key, b, boje, i = 0) {
      const ck = [stil, key, b.f, i, JSON.stringify(boje)].join('|');
      let p = this.prviC.get(ck);
      if (!p) {
        p = (async () => {
          const slika = await this._slika(stil, b), [sx, sy] = this._poz(stil, b, i);
          const c = newCanvas(b.w, b.h), ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(slika, sx, sy, b.w, b.h, 0, 0, b.w, b.h);
          this._prebojaj(ctx, 0, 0, b.w, b.h, await this._lut(stil, key, boje), true);
          return c;
        })();
        p.catch(() => this.prviC.m.delete(ck));
        this.prviC.set(ck, p, b.w * b.h);
      }
      return p;
    }

    _nadji(lista, spol, poza) {
      const ok = (b) => (b.s === spol || b.s === '*') && (b.p === poza || b.p === '*');
      return lista.find(b => b.s === spol && b.p === poza) || lista.find(ok);
    }

    /** Popis blokova za lik, redom kojim se crtaju: [blok, ključ predmeta, boje]. */
    _plan(stil, spol, odabir) {
      const st = this.m.stilovi[stil];
      const poza = this.poza(odabir);
      const skriva = odabir.pokrivalo && this.m.skriva_kosu.includes(odabir.pokrivalo.id);
      const plan = [];
      for (const [pas, slot] of this.m.redoslijed) {
        const sel = odabir[slot];
        if (!sel) continue;
        if (slot === 'kosa' && skriva) continue;
        const key = slot + '/' + sel.id;
        const e = st.blokovi[key] && st.blokovi[key][pas];
        if (!e) continue;
        const b = this._nadji(e, spol, poza);
        if (!b) continue;
        plan.push([b, key, this.boje(slot, sel, odabir)]);
      }
      return plan;
    }

    /* meki obris po sličicama (da se obris ne prelije u susjednu sličicu); kopije: [[izvor], [cilj]] iste sličice */
    _dorada(ctx, cw, ch, celije, D, kopije) {
      const P = Math.ceil(D) + 2, w = cw + 2 * P, h = ch + 2 * P;
      const tmp = newCanvas(w, h), tg = tmp.getContext('2d'), out = newCanvas(w, h), rim = newCanvas(w, h), sh = newCanvas(w, h);
      for (const [col, row] of celije) {
        tg.clearRect(0, 0, w, h);
        tg.drawImage(ctx.canvas, col * cw, row * ch, cw, ch, P, P, cw, ch);
        dorada(tmp, D, out, rim, sh);
        ctx.clearRect(col * cw, row * ch, cw, ch);
        ctx.drawImage(out, P, P, cw, ch, col * cw, row * ch, cw, ch);
      }
      for (const [[c0, r0], [c1, r1]] of kopije || []) {
        ctx.clearRect(c1 * cw, r1 * ch, cw, ch);
        ctx.drawImage(ctx.canvas, c0 * cw, r0 * ch, cw, ch, c1 * cw, r1 * ch, cw, ch);
      }
      pusti(tmp); pusti(out); pusti(rim); pusti(sh);
    }

    /** Složi lik. lik = { spol: 'm'|'f', odabir: { utor: { id, boje } } }; opcije.samo = 'sprijeda' složi samo prvu sličicu */
    async slozi(stil, lik, platno, opcije) {
      stil = stil || this.zadani;
      const st = this.m.stilovi[stil];
      const S = st.S || 1, W = st.W * S, H = st.H * S, n = this.n, scena = n >= 15;
      const odabir = lik.odabir || {};
      const C = !!st.kol;
      if (opcije && opcije.samo === 'sprijeda') {
        const out = platno || newCanvas(W, H);
        out.width = W; out.height = H;
        const ctx = out.getContext('2d');
        ctx.clearRect(0, 0, W, H);
        const plan = this._plan(stil, lik.spol, odabir);
        const slike = await Promise.all(plan.map(([b, key, boje]) => C ? this._prvi(stil, key, b, boje) : this._blok(stil, key, b, boje)));
        plan.forEach(([b], i) => ctx.drawImage(slike[i], 0, 0, b.w, b.h, b.ox, b.oy, b.w, b.h));
        if (st.dorada) this._dorada(ctx, W, H, [[0, 0]], st.dorada);   // samo prva sličica
        return out;
      }
      const rows = scena ? 4 : 3;
      const out = platno || newCanvas(W * 8, H * rows);
      out.width = W * 8; out.height = H * rows;
      const ctx = out.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, out.width, out.height);
      // okvir bloka -> mjesta na listu: 0 = sprijeda, 1 = disanje, 2-9 = hod, 10-14 = bočne poze,
      // 15-16 = druga sličica mahanja (stoji, sjedi), 17-18 = mahanje sprijeda
      const MJ = { 15: [[6, 3]], 16: [[7, 3]], 17: [[4, 0]], 18: [[5, 0]] };
      const mjesta = i => i === 0 ? [[0, 0], [1, 0]] : i === 1 ? [[2, 0], [3, 0]] : i < 10 ? [[i - 2, 1]] : i < 15 ? [[i - 10, 3]] : MJ[i] || [];
      const crtaj = async (plan, samo) => {
        // C: blokovi se učitaju i prebojaju redom, pa se u memoriji drži malo velikih slika odjednom
        const pr = C ? null : plan.map(([b, key, boje]) => this._blok(stil, key, b, boje));
        for (let j = 0; j < plan.length; j++) {
          // C: slike sljedećih blokova učitavaju se unaprijed (najviše četiri), dok se ovaj prebojava i crta
          if (C) for (let q = j; q < Math.min(plan.length, j + 4); q++) this._slika(stil, plan[q][0]).catch(() => {});
          const [b, key, boje] = plan[j];
          if (C && samo !== undefined) {   // samo jedna sličica (kaciga): ne treba cijeli prebojani blok
            const src = await this._prvi(stil, key, b, boje, samo);
            ctx.drawImage(src, 0, 0, b.w, b.h, 5 * W + b.ox, 3 * H + b.oy, b.w, b.h);
            continue;
          }
          const src = C ? await this._blok(stil, key, b, boje) : await pr[j];
          for (let i = 0; i < n; i++) {
            if (samo !== undefined && i !== samo) continue;
            const [sx, sy] = this._poz(stil, b, i);
            const kam = samo !== undefined ? [[5, 3]] : mjesta(i);
            for (const [col, row] of kam) ctx.drawImage(src, sx, sy, b.w, b.h, col * W + b.ox, row * H + b.oy, b.w, b.h);
          }
        }
      };
      await crtaj(this._plan(stil, lik.spol, odabir));
      // red 3, stupac 5: sjedi s kacigom (motor); kaciga skriva kosu i zamjenjuje pokrivalo
      if (scena && this.predmeti['pokrivalo/kaciga']) {
        const s2 = Object.assign({}, odabir, { pokrivalo: { id: 'kaciga', boje: {} } });
        await crtaj(this._plan(stil, lik.spol, s2), 13);
      }
      // meki obris (stil C) na svakoj sličici redova 0, 1 i 3, prije zrcaljenja hoda
      // (red 0: stupci 1 i 3 isti su kao 0 i 2, a 6 i 7 su prazni)
      if (st.dorada) {
        const cel = [[0, 0], [2, 0], [4, 0], [5, 0]];
        for (const row of scena ? [1, 3] : [1]) for (let col = 0; col < 8; col++) cel.push([col, row]);
        this._dorada(ctx, W, H, cel, st.dorada, [[[0, 0], [1, 0]], [[2, 0], [3, 0]]]);
      }
      // red 2: zrcaljeni hod
      for (let col = 0; col < 8; col++) {
        ctx.save();
        ctx.translate((col + 1) * W, 2 * H);
        ctx.scale(-1, 1);
        ctx.drawImage(out, col * W, H, W, H, 0, 0, W, H);
        ctx.restore();
      }
      // opcije.k: manji list (k piksela po pikselu lika), npr. za sličice; mjerilo lista je sh.width / (8 * W)
      const k = opcije && opcije.k;
      if (k && k < S) {
        const mali = newCanvas(st.W * k * 8, st.H * k * rows), mg = mali.getContext('2d');
        mg.imageSmoothingEnabled = true; mg.imageSmoothingQuality = 'high';
        mg.drawImage(out, 0, 0, mali.width, mali.height);
        pusti(out);
        return mali;
      }
      return out;
    }

    /** Sličica lika sprijeda u platno: k piksela platna po pikselu lika (najviše S). Platno se promijeni tek kad je
     *  sličica gotova, a u glatkom stilu dobije razred 'glatko' (CSS ga ne crta pikselno). */
    async sprijeda(lik, platno, k, stil) {
      stil = stil || this.zadani;
      const st = this.m.stilovi[stil], S = st.S || 1, kk = Math.max(1, Math.min(S, k || S));
      const fr = await this.slozi(stil, lik, null, { samo: 'sprijeda' });
      const out = platno || newCanvas(1, 1);
      out.width = st.W * kk; out.height = st.H * kk;
      const g = out.getContext('2d');
      g.imageSmoothingEnabled = kk !== S; g.imageSmoothingQuality = 'high';
      g.clearRect(0, 0, out.width, out.height);
      g.drawImage(fr, 0, 0, out.width, out.height);
      if (out.classList) out.classList.toggle('glatko', S > 1);
      return out;
    }

    /** Sidro bočne poze: [x, y, 'noge' | 'kuk'] u pikselima lika */
    sidro(stil, spol, poza) {
      const s = this.m.stilovi[stil].sidra;
      return s && s[spol] && s[spol][poza];
    }

    komplet(id) {
      const k = this.m.kompleti.find(k => k.id === id);
      return k && { spol: k.spol, odabir: JSON.parse(JSON.stringify(k.odabir)) };
    }
  }

  global.Slagac = Slagac;
})(typeof window !== 'undefined' ? window : globalThis);
