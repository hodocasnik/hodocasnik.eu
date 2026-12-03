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
  var api = { norm: norm, toks: toks, lev: lev, parse: parse, judge: judge, rng: rng, seedOf: seedOf, shuffle: shuffle, dayCats: dayCats };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Motor = api;
})(this);
