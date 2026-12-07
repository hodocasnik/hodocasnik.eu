/* Hodočasnik: motor za prepoznavanje odgovora i izbor dnevnih kategorija.
   Radi u pregledniku (window.Motor) i u Nodeu (require). Ne dira stranicu. */
(function (root) {
  'use strict';
  var STOP = new Set(('u i na od se je za s sa iz o po k a te sv sveti sveta sveto svetog svetoga svetom svetu svete svetih ' +
    'bl blazena blazeni koji koja koje kad kada da ga mu bio bila bilo jer pod pred kod do prema to taj ta ono ja sam').split(' '));
  /* „nas” nije na popisu: bez njega „Oče naš” ili „Kruh naš” gube riječ „naš” i ne prepoznaju se. */

  function norm(s) {
    return String(s).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/dj/g, 'd').replace(/[^a-z0-9*\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function toks(s, pat) {
    var t = norm(pat ? s : String(s).replace(/\*/g, ' ')).split(' ').filter(Boolean);
    var f = t.filter(function (x) { return x.endsWith('*') || (!STOP.has(x) && !/^isus(a|u|om|e|ov|ova|ovo|ove|ovu|ovih|ovim|ovoj|ovog|ovoga|ovom)?$/.test(x)); });
    return f.length ? f : t;
  }
  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length;
    if (!m || !n) return m || n;
    var p = [], i, j;
    for (j = 0; j <= n; j++) p[j] = j;
    for (i = 1; i <= m; i++) {
      var c = [i];
      for (j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[n];
  }
  /* 2 = točno ili početak riječi, 1 = mali tipfeler, 0 = ne odgovara */
  function tm(p, t) {
    if (p.endsWith('*')) {
      var s = p.slice(0, -1);
      if (t.startsWith(s)) return 2;
      if (s.length >= 5) {
        var Ls = [s.length - 1, s.length, s.length + 1];
        for (var k = 0; k < 3; k++) if (Ls[k] > 0 && lev(t.slice(0, Ls[k]), s) <= 1) return 1;
      }
      return 0;
    }
    if (t === p) return 2;
    var th = p.length <= 3 ? 0 : p.length <= 7 ? 1 : 2;
    return lev(t, p) <= th ? 1 : 0;
  }
  function pm(pt, it) {
    var sum = 0, used = new Set();
    for (var q = 0; q < pt.length; q++) {
      var b = 0, bi = -1;
      for (var i = 0; i < it.length; i++) { var v = tm(pt[q], it[i]); if (v > b) { b = v; bi = i; } }
      if (!b) return null;
      sum += b; used.add(bi);
    }
    return { sum: sum, used: used };
  }
  function pats(str) { return str.split(';').map(function (x) { return [toks(x, 1), x.length]; }); }
  function parse(c) {
    c.A = c.a.map(function (s) {
      var f = s.split('|');
      /* f[5] === 'i': odgovor koji je prvi pronašao igrač, a agent ga je dodao u banku (nagrada Istraživač) */
      return { n: f[0], t: +f[1], r: f[2] || '', note: f[4] || '', i: f[5] === 'i', P: pats(f[3] || '') };
    });
    c.W = (c.w || []).map(function (s) { var f = s.split('|'); return { m: f[1] || '', P: pats(f[0]) }; });
    return c;
  }
  /* Vraća {kind:'a', e, multi?} za točan odgovor, {kind:'w', m} za poznati krivi, {kind:'none'} ili null za prazno. */
  function judge(c, input) {
    var it = toks(input);
    if (!it.length || !String(input).trim()) return null;
    var hits = [];
    function test(e, kind) {
      var best = null;
      e.P.forEach(function (pp) {
        var r = pm(pp[0], it); if (!r) return;
        var sc = pp[0].length * 1000 + r.sum * 50 + pp[1] + (kind === 'a' ? 30 : 0);
        if (!best || sc > best.sc) best = { sc: sc, used: r.used, e: e, kind: kind };
      });
      if (best) hits.push(best);
    }
    c.A.forEach(function (e) { test(e, 'a'); });
    c.W.forEach(function (e) { test(e, 'w'); });
    if (!hits.length) return { kind: 'none' };
    hits.sort(function (x, y) { return y.sc - x.sc; });
    var top = hits[0];
    if (top.kind === 'a') {
      /* Više različitih točnih odgovora u jednom unosu: brojimo najčešći, da se popisom ne vara. */
      var more = hits.filter(function (h) {
        return h.kind === 'a' && h.e !== top.e && Array.from(h.used).every(function (i) { return !top.used.has(i); });
      });
      if (more.length) {
        var low = [top].concat(more).sort(function (x, y) { return x.e.t - y.e.t; })[0];
        return { kind: 'a', e: low.e, multi: true };
      }
      return { kind: 'a', e: top.e };
    }
    return { kind: 'w', m: top.e.m };
  }
  /* ===== Pomoćni sudac: pregled(c, unos) =====
     Ne mijenja judge. Igra ga pita dok igrač piše i kad pošalje odgovor, a vraća jedno od stanja:
     tocno       {e, multi?, nesigurno?}  šalje se odmah; nesigurno = prepoznat uz tipfeler
     pitaj       {e}                      „Misliš na X?”: prijedlog koji judge sam ne bi dao (tipfeler, padež, ime)
     dvosmisleno {n}                      više odgovora jednako odgovara; imena se ne otkrivaju
     krivo       {m}                      poznati krivi odgovor (poruka kao u judge)
     nema        {}                       ništa s popisa
     Za prazan unos vraća null. */
  var KRAJ = ['a', 'e', 'i', 'u', 'o', 'om', 'em', 'ju', 'ja', 'je', 'ji', 'ima', 'ama', 'ovi', 'ove', 'ova', 'evi', 'eve', 'eva'];
  var RIM = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15,
    xvi: 16, xvii: 17, xviii: 18, xix: 19, xx: 20, xxi: 21, xxii: 22, xxiii: 23 };
  /* Udaljenost s premetanjem susjednih slova (Tmoa → Toma je jedna greška, a ne dvije). Prekida čim prijeđe max. */
  function osa(a, b, max) {
    if (a === b) return 0;
    var m = a.length, n = b.length, i, j;
    if (Math.abs(m - n) > max) return max + 1;
    if (!m || !n) return m || n;
    var pp = null, p = [];
    for (j = 0; j <= n; j++) p[j] = j;
    for (i = 1; i <= m; i++) {
      var c = [i], lo = i;
      for (j = 1; j <= n; j++) {
        var v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && pp[j - 2] + 1 < v) v = pp[j - 2] + 1;
        c[j] = v; if (v < lo) lo = v;
      }
      if (lo > max) return max + 1;
      pp = p; p = c;
    }
    return p[n];
  }
  function prag(L) { return L <= 3 ? 0 : L <= 7 ? 1 : 2; }
  /* „u Bariju” za uzorak „bari”, „Mariji” za „marija”: osnova (ili osnova bez zadnjeg samoglasnika) + padežni nastavak. */
  function padez(p, t) {
    if (p.length < 3 || t === p) return false;
    var osn = /[aeiou]$/.test(p) && p.length >= 4 ? [p, p.slice(0, -1)] : [p];
    for (var k = 0; k < osn.length; k++) if (t.length > osn[k].length && t.startsWith(osn[k]) && KRAJ.indexOf(t.slice(osn[k].length)) >= 0) return true;
    return false;
  }
  /* Kao tm, ali još prašta premetanje slova i padež. Koristi se samo za prijedloge, nikad za tihu presudu. */
  function tmX(p, t) {
    var v = tm(p, t); if (v) return v;
    if (p.endsWith('*')) {
      var s = p.slice(0, -1);
      if (s.length >= 5) for (var L = s.length - 1; L <= s.length + 1; L++) if (osa(t.slice(0, L), s, 1) <= 1) return 1;
      return 0;
    }
    if (osa(t, p, 2) <= prag(p.length)) return 1;
    return padez(p, t) ? 1 : 0;
  }
  /* Rimski broj na kraju imena (Ivan Pavao I, Siksto IV.) dodaje se kao arapski broj; jedno malo „i” ostaje veznik. */
  function rimski(raw) {
    var w = String(raw).trim().split(/\s+/), out = [];
    for (var i = 1; i < w.length; i++) {
      var m = /^([IVXivx]+)\.?$/.exec(w[i]); if (!m) continue;
      var r = m[1], n = RIM[r.toLowerCase()]; if (!n) continue;
      var zadnji = i === w.length - 1 || /\.$/.test(w[i]);
      if (r.length === 1 && !(r === r.toUpperCase() && zadnji)) continue;
      out.push(String(n));
    }
    return out;
  }
  /* Isto bodovanje kao u judge, uz zadanu usporedbu riječi. jake: indeksi riječi od kojih bar jedna mora sudjelovati. */
  function pogoci(c, it, f, jake) {
    var hits = [];
    function test(e, kind) {
      var best = null;
      e.P.forEach(function (pp) {
        var pt = pp[0], sum = 0, used = new Set();
        for (var q = 0; q < pt.length; q++) {
          var b = 0, bi = -1;
          for (var i = 0; i < it.length; i++) { var v = f(pt[q], it[i]); if (v > b) { b = v; bi = i; } }
          if (!b) return;
          sum += b; used.add(bi);
        }
        if (jake && !Array.from(used).some(function (i) { return jake.has(i); })) return;
        var sc = pt.length * 1000 + sum * 50 + pp[1] + (kind === 'a' ? 30 : 0);
        if (!best || sc > best.sc) best = { sc: sc, used: used, e: e, kind: kind, n: pt.length, sum: sum };
      });
      if (best) hits.push(best);
    }
    c.A.forEach(function (e) { test(e, 'a'); });
    c.W.forEach(function (e) { test(e, 'w'); });
    hits.sort(function (x, y) { return y.sc - x.sc; });
    return hits;
  }
  /* Odluka iz pogodaka, ista kao u judge (najbolji, pa pravilo više pojmova). */
  function odluci(hits) {
    if (!hits.length) return { kind: 'none' };
    var top = hits[0];
    if (top.kind !== 'a') return { kind: 'w', m: top.e.m, top: top };
    var more = hits.filter(function (h) {
      return h.kind === 'a' && h.e !== top.e && Array.from(h.used).every(function (i) { return !top.used.has(i); });
    });
    if (more.length) return { kind: 'a', e: [top].concat(more).sort(function (x, y) { return x.e.t - y.e.t; })[0].e, multi: true, top: top };
    return { kind: 'a', e: top.e, top: top };
  }
  var IMENA = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function zbij(s) { return norm(String(s).replace(/\*/g, ' ')).replace(/ /g, ''); }
  /* Brojevi u imenu (arapski i rimski): Benedikt XIV. i Benedikt XVI. nisu tipfeler jedan drugoga. */
  function brojevi(s) { return (String(s).match(/\d+/g) || []).concat(rimski(s)).sort().join(','); }
  function jaka(t) { return !STOP.has(t) && !/^isus(a|u|om|e|ov|ova|ovo|ove|ovu|ovih|ovim|ovoj|ovog|ovoga|ovom)?$/.test(t); }
  /* Imena odgovora kako ih igrač piše: cijelo ime i glavni dio (prije „ – ”, zareza, zagrade ili dvotočke), bez razmaka. */
  function imena(c) {
    var x = IMENA && IMENA.get(c); if (x) return x;
    x = c.A.map(function (e) {
      var g = e.n.split(/\s+[–—-]\s+|,\s|\s*\(|:\s/)[0], full = zbij(e.n), main = zbij(g);
      return main && main !== full ? { e: e, f: [full, main], b: [brojevi(e.n), brojevi(g)] } : { e: e, f: [full], b: [brojevi(e.n)] };
    });
    /* najviše riječi u jednom uzorku: dulji unos ne može biti cijeli objašnjen, pa se prijedlog uzorcima ni ne traži */
    x.maxN = 0;
    c.A.forEach(function (e) { e.P.forEach(function (pp) { if (pp[0].length > x.maxN) x.maxN = pp[0].length; }); });
    if (IMENA) IMENA.set(c, x);
    return x;
  }
  /* Imenik: imena svih odgovora iz cijele banke. Unos koji je točno ime nečeg drugog ne „ispravlja” se u odgovor
     ove kategorije (kao u Dokle?: prijedlog je ono što je igrač upisao, a ne ono što bi bilo točno). */
  function imenik(cats) {
    var s = new Set();
    (cats || []).forEach(function (c) { if (c && c.A) imena(c).forEach(function (x) { x.f.forEach(function (f) { s.add(f); }); }); });
    return s;
  }
  /* Odgovori čije je ime najbliže unosu (bez razmaka, s premetanjem); prag ovisi o duljini imena. */
  function blizu(N, cu, bu) {
    var best = 3, E = [];
    for (var k = 0; k < N.length; k++) {
      var d = 3;
      for (var q = 0; q < N[k].f.length; q++) {
        var f = N[k].f[q], g = prag(f.length);
        if (f.length < 3 || !g || N[k].b[q] !== bu) continue;
        var x = osa(cu, f, g); if (x <= g && x < d) d = x;
      }
      if (d < best) { best = d; E = [N[k].e]; } else if (d === best && d < 3) E.push(N[k].e);
    }
    return E.length ? { d: best, E: E } : null;
  }
  function pregled(c, unos, poznato) {
    var raw = String(unos == null ? '' : unos);
    if (!raw.trim()) return null;
    var it = toks(raw); if (!it.length) return null;
    var rim = rimski(raw), H = pogoci(c, rim.length ? it.concat(rim) : it, tm), j = odluci(H);
    var N = imena(c), cu = zbij(raw), isto = [], glavno = [];
    /* 1. Upisano je točno ime jednog odgovora: to je taj odgovor, bez obzira na uzorke. Glavni dio imena („Rim” iz
       „Rim, Bazilika Svete Marije Velike”) vrijedi samo ako ga autor nije izričito odbio krivim odgovorom. */
    N.forEach(function (x) { if (x.f[0] === cu) isto.push(x.e); else if (x.f[1] === cu) glavno.push(x.e); });
    if (isto.length === 1) return { stanje: 'tocno', e: isto[0], kako: 'ime' };
    if (!isto.length && glavno.length === 1 && j.kind !== 'w') return { stanje: 'tocno', e: glavno[0], kako: 'ime' };
    isto = isto.concat(glavno);
    /* Točno ime nečeg drugog iz banke (Azarija, a ne Zaharija): bez prijedloga, presuđuje judge. */
    var tudje = !isto.length && !!poznato && poznato.has(cu);
    var B = cu.length >= 3 ? blizu(N, cu, brojevi(raw)) : null, jedan = B && B.E.length === 1 ? B.E[0] : null;
    /* 2. Judge je prepoznao odgovor. Ime ima prednost samo kad uzorci nisu jasni: više pojmova, tipfeler ili izjednačenje. */
    if (j.kind === 'a') {
      var top = j.top, fuz = top.sum < 2 * top.n;
      var izjed = H.some(function (h) { return h.kind === 'a' && h.e !== top.e && h.n === top.n && h.sum === top.sum; });
      if (jedan && jedan !== j.e && (j.multi || fuz || izjed)) {
        if (H.some(function (h) { return h.kind === 'a' && h.e === jedan; })) return { stanje: 'tocno', e: jedan, kako: 'ime', nesigurno: B.d > 0 || undefined };
        if (!tudje) return { stanje: 'pitaj', e: jedan, kako: 'ime' };
      }
      var r = { stanje: 'tocno', e: j.e, kako: 'uzorak' };
      if (j.multi) r.multi = true;
      if (fuz) r.nesigurno = true;
      return r;
    }
    if (j.kind === 'w') {
      if (jedan && !tudje && j.top.sum < 2 * j.top.n && B.d <= 1) return { stanje: 'pitaj', e: jedan, kako: 'ime' };
      return { stanje: 'krivo', m: j.m };
    }
    if (cu.length < 3 || tudje) return { stanje: 'nema' };
    /* 3. Judge ne zna: tražimo prijedlog. Prvo ime (blizu), pa uzorci s premetanjem i padežima, sa svim riječima unosa. */
    if (B) return B.E.length === 1 ? { stanje: 'pitaj', e: B.E[0], kako: 'ime' } : { stanje: 'dvosmisleno', n: B.E.length };
    var sve = norm(raw.replace(/\*/g, ' ')).split(' ').filter(Boolean), jake = new Set();
    sve.forEach(function (t, i) { if (jaka(t)) jake.add(i); });
    if (!jake.size || jake.size > N.maxN + 1) return { stanje: 'nema' };
    var H2 = pogoci(c, rim.length ? sve.concat(rim) : sve, tmX, jake);
    if (!H2.length || H2[0].kind !== 'a') return { stanje: 'nema' };
    var t0 = H2[0], drugi = {}, visak = 0;
    /* Prijedlog mora objasniti sve prave riječi unosa (jednu smije preskočiti tek uzorak od dvije riječi ili više). */
    jake.forEach(function (i) { if (!t0.used.has(i)) visak++; });
    if (visak > (t0.n >= 2 ? 1 : 0)) return { stanje: 'nema' };
    H2.forEach(function (h) { if (h.kind === 'a' && h.e !== t0.e && h.n === t0.n && h.sum === t0.sum) drugi[h.e.n] = 1; });
    var nd = Object.keys(drugi).length;
    return nd ? { stanje: 'dvosmisleno', n: nd + 1 } : { stanje: 'pitaj', e: t0.e, kako: 'uzorak' };
  }
  function rng(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function seedOf(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(arr, r) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  /* Dnevni set: iz rasporeda ako postoji, inače pričuvni izbor iz odobrene banke (isti za sve igrače tog dana). */
  function dayCats(dateKey, cats, raspored, n) {
    var ids = new Set(cats.map(function (c) { return c.id; }));
    var plan = (raspored && raspored[dateKey]) || [];
    var day = plan.filter(function (id) { return ids.has(id); });
    if (day.length >= n) return day.slice(0, n);
    var rest = shuffle(cats.map(function (c) { return c.id; }), rng(seedOf('pricuva:' + dateKey))).filter(function (id) { return day.indexOf(id) < 0; });
    return day.concat(rest).slice(0, n);
  }
  var api = { norm: norm, toks: toks, lev: lev, parse: parse, judge: judge, pregled: pregled, imenik: imenik, rng: rng, seedOf: seedOf, shuffle: shuffle, dayCats: dayCats };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Motor = api;
})(this);
