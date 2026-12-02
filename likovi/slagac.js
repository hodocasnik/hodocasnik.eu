/*
 * Hodočasnik – slagač likova (chibi, stil A)
 * Slaže sprite sheet lika iz slojeva (atlasa) i mijenja boje prema paletama.
 * Podaci: likovi/ormar.json i likovi/atlas_<stil>_0.png. Generator je u alati/likovi/.
 *
 *   const slagac = await Slagac.ucitaj('likovi/');
 *   const platno = await slagac.slozi('A', { spol: 'f', odabir: { koza: { id: 'tijelo', boje: { boja: '#e2aa7c' } }, ... } });
 *
 * Rezultat je <canvas> veličine 8·W × 4·H:
 *   red 0: stoji sprijeda (4 okvira), pa maše sprijeda (stupci 4 i 5),
 *   red 1: hoda udesno (8), red 2: hoda ulijevo (8),
 *   red 3: bočne poze za scenu: stoji, maše, sjedi, sjedi ruke naprijed, sjedi i maše, sjedi s kacigom,
 *          maše (druga sličica), sjedi i maše (druga sličica).
 * Sidra bočnih poza su u manifestu: stilovi[stil].sidra[spol][poza] = [x, y, 'noge' | 'kuk'].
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

  class Slagac {
    constructor(manifest, base) {
      this.m = manifest;
      this.base = base;
      this.atlasi = {};
      this.cache = new Map();
      this.predmeti = {};
      for (const it of manifest.predmeti) this.predmeti[it.slot + '/' + it.id] = it;
      this.n = manifest.okvira || 10;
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

    async _blok(stil, key, b, boje) {
      const ck = [stil, key, b.a, b.x, b.y, JSON.stringify(boje)].join('|');
      if (this.cache.has(ck)) return this.cache.get(ck);
      const p = (async () => {
        const atlas = await this._atlas(stil, b.a);
        const w = b.w * this.n, h = b.h;
        const c = newCanvas(w, h);
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(atlas, b.x, b.y, w, h, 0, 0, w, h);
        const it = this.predmeti[key];
        const mape = this.m.mape_boja[key] || {};
        const lut = new Map();
        for (const [ch, cilj] of Object.entries(boje)) {
          const spec = it.kanali[ch];
          if (!spec || cilj === lc(spec.zadano) || !mape[ch]) continue;
          const pal = this.m.palete[spec.paleta];
          let dst = mape[ch].dst[cilj];
          if (!dst) dst = mape[ch].dst[lc(nearest(cilj, pal))] || mape[ch].dst[nearest(cilj, pal)];
          if (!dst) continue;
          mape[ch].src.forEach((s, i) => { if (s !== dst[i]) lut.set(hexInt(s), hexInt(dst[i])); });
        }
        if (lut.size) {
          const img = ctx.getImageData(0, 0, w, h), d = img.data;
          for (let i = 0; i < d.length; i += 4) {
            if (!d[i + 3]) continue;
            const v = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
            const n = lut.get(v);
            if (n !== undefined) { d[i] = n >> 16; d[i + 1] = (n >> 8) & 255; d[i + 2] = n & 255; }
          }
          ctx.putImageData(img, 0, 0);
        }
        return c;
      })();
      this.cache.set(ck, p);
      return p;
    }

    _nadji(lista, spol, poza) {
      const ok = (b) => (b.s === spol || b.s === '*') && (b.p === poza || b.p === '*');
      return lista.find(b => b.s === spol && b.p === poza) || lista.find(ok);
    }

    /** Popis blokova za lik, redom kojim se crtaju. */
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
        plan.push([b, this._blok(stil, key, b, this.boje(slot, sel, odabir))]);
      }
      return plan;
    }

    /** Složi lik. lik = { spol: 'm'|'f', odabir: { utor: { id, boje } } } */
    async slozi(stil, lik, platno) {
      const st = this.m.stilovi[stil];
      const W = st.W, H = st.H, n = this.n, scena = n >= 15;
      const odabir = lik.odabir || {};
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
      const plan = this._plan(stil, lik.spol, odabir);
      for (const [b, pr] of plan) {
        const src = await pr;
        for (let i = 0; i < n; i++) {
          for (const [col, row] of mjesta(i)) ctx.drawImage(src, i * b.w, 0, b.w, b.h, col * W + b.ox, row * H + b.oy, b.w, b.h);
        }
      }
      // red 3, stupac 5: sjedi s kacigom (motor); kaciga skriva kosu i zamjenjuje pokrivalo
      if (scena && this.predmeti['pokrivalo/kaciga']) {
        const s2 = Object.assign({}, odabir, { pokrivalo: { id: 'kaciga', boje: {} } });
        for (const [b, pr] of this._plan(stil, lik.spol, s2)) {
          const src = await pr;
          ctx.drawImage(src, 13 * b.w, 0, b.w, b.h, 5 * W + b.ox, 3 * H + b.oy, b.w, b.h);
        }
      }
      // red 2: zrcaljeni hod
      for (let col = 0; col < 8; col++) {
        ctx.save();
        ctx.translate((col + 1) * W, 2 * H);
        ctx.scale(-1, 1);
        ctx.drawImage(out, col * W, H, W, H, 0, 0, W, H);
        ctx.restore();
      }
      return out;
    }

    /** Sidro bočne poze: [x, y, 'noge' | 'kuk'] */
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
