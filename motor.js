/* Hodočasnik: motor za prepoznavanje odgovora i izbor dnevnih kategorija.
   Ista datoteka radi u pregledniku (window.Motor), u Nodeu (require) i u Denu na poslužitelju (import, pa
   globalThis.Motor). Bez ovisnosti, ne dira stranicu. */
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
    var f = t.filter(function (x) { return x.endsWith('*') || jaka(x); });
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
      if (s.length >= 5 && t.length >= s.length - 1) {
        var Ls = [s.length - 1, s.length, s.length + 1];
        for (var k = 0; k < 3; k++) if (Ls[k] > 0 && lev(t.slice(0, Ls[k]), s) <= 1) return 1;
      }
      return 0;
    }
    if (t === p) return 2;
    var th = p.length <= 3 ? 0 : p.length <= 7 ? 1 : 2;
    return th && Math.abs(t.length - p.length) <= th && lev(t, p) <= th ? 1 : 0;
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
  /* ===== PREPOZNAVANJE (motor v2) =====
     judge(c, unos) presuđuje sam i samo ono što je sigurno:
       {kind:'a', e, multi?, nesigurno?, kako}  točan odgovor; nesigurno = prepoznat uz tipfeler
       {kind:'w', m}                            poznati krivi odgovor
       {kind:'none'}                            ničega nema na popisu
       null                                     prazan unos
     kako: 'ime' (upisano je ime odgovora), 'uzorak' (uzorci iz banke), 'stop' (uzorak koji treba i stop-riječi, Svi sveti)
     ili 'blize' (više odgovora odgovara, a jedno je ime unosu najbliže).
     pregled(c, unos, imenik) je isti sudac koji još zna pitati „Misliš na X?” za ono što je pogađanje. */
  var ISUS = /^isus(a|u|om|e|ov|ova|ovo|ove|ovu|ovih|ovim|ovoj|ovog|ovoga|ovom)?$/;
  var KRAJ = ['a', 'e', 'i', 'u', 'o', 'om', 'em', 'ju', 'ja', 'je', 'ji', 'ima', 'ama', 'ovi', 'ove', 'ova', 'evi', 'eve', 'eva'];
  var RIM = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15,
    xvi: 16, xvii: 17, xviii: 18, xix: 19, xx: 20, xxi: 21, xxii: 22, xxiii: 23 };
  function jaka(t) { return !STOP.has(t) && !ISUS.test(t); }
  function rijeci(raw) { return norm(String(raw).replace(/\*/g, ' ')).split(' ').filter(Boolean); }
  /* Rimski broj na kraju imena (Ivan Pavao I, Siksto IV., siksto i) dodaje se kao arapski broj.
     Jedno slovo je broj samo na kraju unosa ili s točkom; malo „i” usred unosa ostaje veznik. */
  function rimski(raw) {
    var w = String(raw).trim().split(/\s+/), out = [];
    for (var i = 1; i < w.length; i++) {
      var m = /^([IVXivx]+)\.?$/.exec(w[i]); if (!m) continue;
      var r = m[1], n = RIM[r.toLowerCase()]; if (!n) continue;
      if (r.length === 1 && i !== w.length - 1 && !(r === r.toUpperCase() && /\.$/.test(w[i]))) continue;
      out.push(String(n));
    }
    return out;
  }
  /* Brojevi u imenu (arapski i rimski): Benedikt XIV. i Benedikt XVI. nisu tipfeler jedan drugoga. */
  function brojevi(s) { return (String(s).match(/\d+/g) || []).concat(rimski(s)).sort().join(','); }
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
  /* Usporedbe jedne riječi uzorka i unosa: tmT samo točno, tm uz mali tipfeler, tmX još uz premetanje i padež.
     tmX služi samo prijedlozima, nikad tihoj presudi. */
  function tmT(p, t) { return (p.endsWith('*') ? t.startsWith(p.slice(0, -1)) : t === p) ? 2 : 0; }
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
  /* Svi odgovori i krivi odgovori čiji se neki uzorak nalazi u unosu, od najboljeg. f uspoređuje riječi;
     jake: indeksi riječi od kojih bar jedna mora sudjelovati (da sama stop-riječ ne bude pogodak). */
  function pogoci(c, it, f, jake) {
    var hits = [];
    function test(e, kind) {
      var best = null;
      e.P.forEach(function (pp) {
        var pt = pp[0], sum = 0, used = new Set();
        for (var q = 0; q < pt.length; q++) {
          var b = 0, bi = -1;
          for (var i = 0; i < it.length; i++) { var v = f(pt[q], it[i]); if (v > b) { b = v; bi = i; if (b === 2) break; } }
          if (!b) return;
          sum += b; used.add(bi);
        }
        if (jake && !Array.from(used).some(function (i) { return jake.has(i); })) return;
        var sc = pt.length * 1000 + sum * 50 + pp[1] + (kind === 'a' ? 30 : 0);
        if (!best || sc > best.sc) best = { sc: sc, used: used, e: e, kind: kind, n: pt.length, sum: sum, pt: pt };
      });
      if (best) hits.push(best);
    }
    c.A.forEach(function (e) { test(e, 'a'); });
    c.W.forEach(function (e) { test(e, 'w'); });
    hits.sort(function (x, y) { return y.sc - x.sc; });
    return hits;
  }
  var IMENA = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function zbij(s) { return rijeci(s).join(''); }
  /* Glavni dio imena: prije „ – ”, zareza, zagrade ili dvotočke. Zagrada usred imena samo se preskače
     („Sv. Josip (Giuseppe) Moscati” je „Sv. Josip Moscati”, a ne „Sv. Josip”), a rečenica u navodnicima se ne reže. */
  function glavni(n) {
    var g = n.replace(/\s*\([^)]*\)(?=\s+[^\s–—(-])/g, '').split(/\s+[–—-]\s+|,\s|\s*\(|:\s/)[0];
    return /„[^”“"]*$/.test(g) ? n : g;
  }
  /* Imena odgovora kako ih igrač piše: cijelo ime i glavni dio (ako ima bar jednu pravu riječ).
     r = riječi s razmacima (točno ime), f = bez razmaka (za prijedloge), b = brojevi u imenu. Ako glavnim dijelom počinje
     i ime drugog odgovora (Zdravo, Kraljice i Zdravo, Marijo), on nije ime jednog odgovora: s = svi koji tako počinju. */
  function imena(c) {
    var x = IMENA && IMENA.get(c); if (x) return x;
    x = c.A.map(function (e) { return { e: e, r: [rijeci(e.n).join(' ')], b: [brojevi(e.n)] }; });
    x.forEach(function (y) {
      var g = glavni(y.e.n), w = rijeci(g), m = w.join(' ');
      if (m && m !== y.r[0] && w.some(jaka)) {
        var svi = x.filter(function (o) { return (o.r[0] + ' ').indexOf(m + ' ') === 0; });
        y.r.push(m); y.b.push(brojevi(g)); if (svi.length > 1) y.s = svi.map(function (o) { return o.e; });
      }
      y.f = y.r.map(function (s) { return s.replace(/ /g, ''); });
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
    var best = 3, E = [], F = '';
    function dodaj(e) { if (E.indexOf(e) < 0) E.push(e); }
    for (var k = 0; k < N.length; k++) {
      for (var q = 0; q < N[k].f.length; q++) {
        var f = N[k].f[q], g = prag(f.length);
        if (f.length < 3 || N[k].b[q] !== bu || (!g && f !== cu)) continue;
        var x = osa(cu, f, g); if (x > g || x > best) continue;
        if (x < best) { best = x; E = []; F = f; }
        if (q && N[k].s) N[k].s.forEach(dodaj); else dodaj(N[k].e);
      }
    }
    return E.length ? { d: best, E: E, F: F } : null;
  }
  /* Čvrst pogodak: uzorak točno opisuje cijeli unos. Nije čvrst ako je ostala neobjašnjena prava riječ (Sv. Stjepan Uagrski
     za „stjepan”) ili je od osnove sa zvjezdicom prošla puno dulja riječ (Betelhem za „betel*”). */
  function cvrsto(h, it) {
    return h.used.size === it.length && h.pt.every(function (p) {
      var s = p.endsWith('*') ? p.slice(0, -1) : p, v = s === p ? 0 : 2;
      return it.some(function (t) { return t.startsWith(s) && t.length - s.length <= v; });
    });
  }
  function blize(N, cu, F, e) {
    var d = lev(cu, F), x = N.filter(function (y) { return y.e === e; })[0];
    return d <= prag(F.length) && x.f.every(function (f) { return d < lev(cu, f); });
  }
  function prvih(n) { var s = new Set(); for (var i = 0; i < n; i++) s.add(i); return s; }
  /* Zajednička presuda za judge i pregled. Uz presudu vraća i ono što pregledu treba za prijedlog. */
  function presudi(c, raw) {
    var it = toks(raw);
    if (!it.length || !raw.trim()) return null;
    var N = imena(c), sve = rijeci(raw), u = sve.join(' '), cu = sve.join(''), isto = [], glavno = [];
    N.forEach(function (x) { if (x.r[0] === u) isto.push(x.e); else if (x.r[1] === u && !x.s) glavno.push(x.e); });
    /* 1. Upisano je točno ime jednog odgovora: to je taj odgovor, bez obzira na uzorke. */
    if (isto.length === 1) return { kind: 'a', e: isto[0], kako: 'ime' };
    /* 2. Uzorci iz banke, uz rimski broj i kao arapski. Rimski broj je dio imena, pa sam nije pogodak (Benedikt XVI.
       nije Psalam 16). Ako bez stop-riječi nema pogotka, drugi prolaz ide sa svim riječima unosa, ali samo za točno
       napisane riječi i kad je objašnjena svaka prava riječ unosa; sve ostalo je pogađanje i ide u pregled. */
    var rim = rimski(raw), kako = 'uzorak', H = pogoci(c, rim.length ? it.concat(rim) : it, tm, rim.length ? prvih(it.length) : null);
    if (!H.length && sve.length > it.length) {
      var jake = new Set(); sve.forEach(function (t, i) { if (jaka(t)) jake.add(i); });
      if (jake.size) H = pogoci(c, rim.length ? sve.concat(rim) : sve, tmT, jake).filter(function (h) { return Array.from(jake).every(function (i) { return h.used.has(i); }); });
      kako = 'stop';
    }
    var top = H[0], o = { H: H, N: N, cu: cu, rim: rim, sve: sve, ime: isto.length + glavno.length > 0 };
    /* 3. Glavni dio imena („Bl. Alojzije Stepinac” uz „– 10. veljače”) vrijedi samo ako ga krivi odgovor ne odbija (Rim, Mihej)
       i ako uzorci nekog drugog odgovora ne opisuju točno cijeli unos (Ana je proročica, a ne „Ana (Hanan), veliki svećenik”). */
    if (!isto.length && glavno.length === 1 && !(top && (top.kind === 'w' || top.e !== glavno[0] && top.sum === 2 * top.n && top.used.size === new Set(it).size + rim.length))) {
      o.kind = 'a'; o.e = glavno[0]; o.kako = 'ime'; return o;
    }
    o.B = cu.length >= 3 ? blizu(N, cu, brojevi(raw)) : null;
    o.jedan = o.B && o.B.E.length === 1 ? o.B.E[0] : null;
    if (!top) { o.kind = 'none'; return o; }
    if (top.kind === 'w') { o.kind = 'w'; o.m = top.e.m; return o; }
    /* 4. Više različitih točnih odgovora u jednom unosu: brojimo najčešći, da se popisom ne vara (Sara Izak Lot). */
    var h = top, more = H.filter(function (x) {
      return x.kind === 'a' && x.e !== top.e && Array.from(x.used).every(function (i) { return !top.used.has(i); });
    });
    if (more.length) h = [top].concat(more).sort(function (x, y) { return x.e.t - y.e.t; })[0];
    /* 5. Kad uzorci nisu jasni (više pojmova, izjednačenje ili tipfeler), prednost ima odgovor čije je ime najbliže
       unosu, ali samo ako ga i uzorci prepoznaju (Mariji Magdaleni, Marija Magdalana) i ako je bliže i bez premetanja
       slova. Kratko ime do kojeg se dolazi tek premetanjem (Baraab, Rezno) ostaje za pitanje u pregledu. */
    o.nejasno = more.length > 0 || top.sum < 2 * top.n || H.some(function (x) { return x.kind === 'a' && x.e !== top.e && x.n === top.n && x.sum === top.sum; });
    o.kind = 'a'; o.kako = kako;
    var bl = o.nejasno && o.jedan && o.jedan !== h.e && blize(N, cu, o.B.F, h.e) ? H.filter(function (x) { return x.kind === 'a' && x.e === o.jedan; })[0] : null;
    if (bl) { o.e = bl.e; o.kako = 'blize'; o.nesigurno = o.B.d > 0; return o; }
    o.e = h.e; o.multi = more.length > 0; o.nesigurno = h.sum < 2 * h.n;
    o.labavo = o.nejasno || !!o.jedan && o.jedan !== h.e && !cvrsto(h, (kako === 'stop' ? sve : it).concat(rim));
    return o;
  }
  function judge(c, input) {
    var p = presudi(c, String(input == null ? '' : input));
    if (!p) return null;
    if (p.kind === 'w') return { kind: 'w', m: p.m };
    if (p.kind !== 'a') return { kind: 'none' };
    var r = { kind: 'a', e: p.e, kako: p.kako };
    if (p.multi) r.multi = true;
    if (p.nesigurno) r.nesigurno = true;
    return r;
  }
  /* ===== pregled(c, unos, imenik) =====
     Isti sudac kao judge, a uz to pita za ono što je pogađanje: premetnuta slova, padež i ime bez razmaka.
     Vraća jedno od stanja, a za prazan unos null:
     tocno       {e, kako, multi?, nesigurno?}  isto što bi dao judge; šalje se odmah
     pitaj       {e, kako}                      „Misliš na X?”: odgovor koji judge sam ne bi dao, treba potvrdu igrača
     dvosmisleno {n}                            više odgovora jednako odgovara; imena se ne otkrivaju
     krivo       {m}                            poznati krivi odgovor
     nema        {}                             ništa s popisa */
  function pregled(c, unos, poznato) {
    var p = presudi(c, String(unos == null ? '' : unos));
    if (!p) return null;
    /* Točno ime nečeg drugog iz banke (Azarija, a ne Zaharija): bez prijedloga, vrijedi judge. */
    var tudje = p.kako !== 'ime' && !p.ime && !!poznato && poznato.has(p.cu) && !(p.B && p.B.d === 0);
    if (p.kind === 'a') {
      if (p.labavo && p.jedan && p.jedan !== p.e && !tudje) return { stanje: 'pitaj', e: p.jedan, kako: 'ime' };
      var r = { stanje: 'tocno', e: p.e, kako: p.kako };
      if (p.multi) r.multi = true;
      if (p.nesigurno) r.nesigurno = true;
      return r;
    }
    if (p.kind === 'w') {
      var w = p.H[0];
      if (p.jedan && !tudje && w.sum < 2 * w.n && p.B.d <= 1) return { stanje: 'pitaj', e: p.jedan, kako: 'ime' };
      return { stanje: 'krivo', m: p.m };
    }
    if (p.cu.length < 3 || tudje) return { stanje: 'nema' };
    /* Judge ne zna: prvo ime (blizu), pa uzorci s premetanjem i padežima, sa svim riječima unosa. */
    if (p.B) return p.jedan ? { stanje: 'pitaj', e: p.jedan, kako: 'ime' } : { stanje: 'dvosmisleno', n: p.B.E.length };
    var jake = new Set();
    p.sve.forEach(function (t, i) { if (jaka(t)) jake.add(i); });
    if (!jake.size || jake.size > p.N.maxN + 1) return { stanje: 'nema' };
    var H = pogoci(c, p.rim.length ? p.sve.concat(p.rim) : p.sve, tmX, jake);
    if (!H.length || H[0].kind !== 'a') return { stanje: 'nema' };
    var t0 = H[0], drugi = new Set(), visak = 0;
    /* Prijedlog mora objasniti sve prave riječi unosa (jednu smije preskočiti tek uzorak od dvije riječi ili više). */
    jake.forEach(function (i) { if (!t0.used.has(i)) visak++; });
    if (visak > (t0.n >= 2 ? 1 : 0)) return { stanje: 'nema' };
    H.forEach(function (h) { if (h.kind === 'a' && h.e !== t0.e && h.n === t0.n && h.sum === t0.sum) drugi.add(h.e); });
    return drugi.size ? { stanje: 'dvosmisleno', n: drugi.size + 1 } : { stanje: 'pitaj', e: t0.e, kako: 'uzorak' };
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
})(typeof globalThis !== 'undefined' ? globalThis : this);
