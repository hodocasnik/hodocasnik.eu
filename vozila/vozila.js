/*
 * Hodočasnik – vozila iz PixelLaba (sivi magarac i plavi tandem)
 * Slaže jedan kadar vozila s Isusom i hodočasnikom iz slojeva: vozilo, Isus, stremeni ili ručka,
 * a jahač iz tijela i predmeta iz ormara, svaki u svom sloju (bliži dio ispred vozila, daljnja noga iza).
 * Podaci: vozila/vozila.json i atlasi u vozila/slike/. Izvoz radi alat iz PixelLab radne mape.
 *
 *   const vozila = await Vozila.ucitaj('vozila/');
 *   const odjeca = vozila.odjeca('decko', 'hudica');            // ili vlastiti { utor: predmet }
 *   vozila.crtaj(ctx, 'magarac', 'decko', odjeca, kadar, x, y, 2);
 *
 * Kadar je cijeli broj (0 … kadrova-1, petlja), x i y su gornji lijevi kut platna vozila,
 * a zadnji broj je mjerilo (cijeli broj, pikseli ostaju oštri). Tlo je na visini `tlo` platna.
 * Pozadina se miče za `brzina` piksela (pri mjerilu 1) po kadru, pa kopita i kotači ne kližu.
 * Pozadina nije dio vozila: sjena je crni sloj s prozirnošću i tamni ono što je ispod.
 */
(function (global) {
  'use strict';

  function slika(src) {
    return new Promise((ok, ne) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => ne(new Error('Ne mogu učitati ' + src));
      im.src = src;
    });
  }

  class Vozila {
    constructor(m, atlasi) { this.m = m; this.atlasi = atlasi; }

    static async ucitaj(baza = 'vozila/') {
      if (baza && !baza.endsWith('/')) baza += '/';
      const r = await fetch(baza + 'vozila.json');
      if (!r.ok) throw new Error('Ne mogu učitati vozila.json (' + r.status + ')');
      const m = await r.json();
      const atlasi = {};
      const posao = [];
      for (const [v, e] of Object.entries(m.vozila)) {
        atlasi[v] = {};
        for (const [g, src] of Object.entries(e.atlasi)) posao.push(slika(baza + src).then(im => { atlasi[v][g] = im; }));
      }
      await Promise.all(posao);
      return new Vozila(m, atlasi);
    }

    popis() { return Object.keys(this.m.vozila); }
    jahaci() { return Object.keys(this.m.odjeca); }
    velicina(v) { const e = this.m.vozila[v]; return { sirina: e.sirina, visina: e.visina, tlo: e.tlo, kadrova: e.kadrova, ms: e.ms, brzina: e.brzina }; }
    /** gotova odjeća (osnovna, hudica, franjevac, nosnja …) kao { utor: predmet } */
    odjeca(jahac, ime) { return Object.assign({}, (this.m.odjeca[jahac] || {})[ime]); }
    kompleti(jahac) { return Object.keys(this.m.odjeca[jahac] || {}); }
    /** predmeti koje jahač ima na vozilu: { predmet: utor } */
    predmeti(v, jahac) { return this.m.vozila[v].predmeti[jahac] || {}; }
    /** kadar za proteklo vrijeme u milisekundama */
    kadar(v, ms) { const e = this.m.vozila[v]; return Math.floor(ms / e.ms) % e.kadrova; }

    _niz(v, jahac, ime) {
      const e = this.m.vozila[v];
      if (e.nizovi[jahac] && e.nizovi[jahac][ime]) return [jahac, e.nizovi[jahac][ime]];
      if (e.nizovi.zajednicki[ime]) return ['zajednicki', e.nizovi.zajednicki[ime]];
      return null;
    }

    _jedan(ctx, v, jahac, ime, k, x, y, s) {
      const n = this._niz(v, jahac, ime);
      if (!n) return false;
      if (!n[1][k]) return true;
      const [g, niz] = n, [c, dx, dy] = niz[k];
      const [ax, ay, w, h] = this.m.vozila[v].stanice[g][c];
      ctx.drawImage(this.atlasi[v][g], ax, ay, w, h, x + dx * s, y + dy * s, w * s, h * s);
      return true;
    }

    /** nacrta jedan kadar vozila s jahačem; odjeca = { utor: predmet }, npr. { top: 'hoodie', shoes: 'sneakers' } */
    crtaj(ctx, v, jahac, odjeca, kadar, x = 0, y = 0, s = 1) {
      const e = this.m.vozila[v];
      if (!e) throw new Error('Nema vozila ' + v);
      const k = ((kadar % e.kadrova) + e.kadrova) % e.kadrova;
      const o = odjeca || {};
      const prije = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      for (const sl of e.slojevi) {
        if (sl === '@iza' || sl === '@ispred') {
          const strana = sl.slice(1);
          for (const utor of this.m.redoslijed_odjece) {
            const p = utor === 'tijelo' ? 'tijelo' : o[utor];
            if (p) this._jedan(ctx, v, jahac, 'jahac:' + p + ':' + strana, k, x, y, s);
          }
        } else if (sl.endsWith('@obuca')) {
          // stremen se ravna po potplatu obuće; za obuću bez vlastitog stremena uzmi bosu nogu
          const ime = sl.split('@')[0];
          if (!this._jedan(ctx, v, jahac, ime + ':' + (o.shoes || 'bos'), k, x, y, s)) this._jedan(ctx, v, jahac, ime + ':bos', k, x, y, s);
        } else {
          this._jedan(ctx, v, jahac, sl, k, x, y, s);
        }
      }
      ctx.imageSmoothingEnabled = prije;
    }
  }

  global.Vozila = Vozila;
})(typeof window !== 'undefined' ? window : globalThis);
