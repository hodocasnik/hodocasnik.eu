/* Hodočasnik: motor za prepoznavanje odgovora i izbor dnevnih kategorija.
   Ista datoteka radi u pregledniku (window.Motor), u Nodeu (require) i u Denu na poslužitelju (import, pa
   globalThis.Motor). Bez ovisnosti, ne dira stranicu. */
(function (root) {
  'use strict';
  var STOP = new Set(('u i na od se je za s sa iz o po k a te sv sveti sveta sveto svetog svetoga svetom svetu svete svetih ' +
    'bl blazena blazeni koji koja koje kad kada da ga mu bio bila bilo jer pod pred kod do prema to taj ta ono ja sam').split(' '));
  /* „nas” nije na popisu: bez njega „Oče naš” ili „Kruh naš” gube riječ „naš” i ne prepoznaju se. */

  function norm(s) {
    return String(s).toLowerCase().replace(/đ/g, 'd').normalize('NFKD').replace(/[̀-ͯ]/g, '')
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
  var RIM = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15,
    xvi: 16, xvii: 17, xviii: 18, xix: 19, xx: 20, xxi: 21, xxii: 22, xxiii: 23 };
  /* Broj nije riječ s tipfelerom: 1855 nije 1854, XIII. nije VIII., a „pavao” nije „pavao6”. */
  function drugiBroj(p, t) { return p !== t && (RIM[p] > 0 && RIM[t] > 0 || (/\d+$/.exec(p) || [''])[0] !== (/\d+$/.exec(t) || [''])[0]); }
  /* 2 = točno ili početak riječi, 1 = mali tipfeler, 0 = ne odgovara */
  function tm(p, t) {
    if (p.endsWith('*')) {
      var s = p.slice(0, -1);
      if (t.startsWith(s)) return 2;
      if (s.length >= 5 && t.length >= s.length - 1 && !/\d$/.test(s)) {
        var Ls = [s.length - 1, s.length, s.length + 1];
        for (var k = 0; k < 3; k++) if (Ls[k] > 0 && lev(t.slice(0, Ls[k]), s) <= 1) return 1;
      }
      return 0;
    }
    if (t === p) return 2;
    var th = p.length <= 3 ? 0 : p.length <= 7 ? 1 : 2;
    return th && Math.abs(t.length - p.length) <= th && !drugiBroj(p, t) && lev(t, p) <= th ? 1 : 0;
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
  function jaka(t) { return !STOP.has(t) && !ISUS.test(t); }
  function slovima(t) { return jaka(t) && !/^\d+$/.test(t); }
  function rijeci(raw) { return norm(String(raw).replace(/\*/g, ' ')).split(' ').filter(Boolean); }
  /* Brojevi u tekstu: arapski (6, 14., 1854) i rimski iza neke riječi (Ivan Pavao I, Siksto IV., siksto i). Jedno slovo je broj
     samo na kraju ili s točkom, a malo „i” usred unosa ostaje veznik. Vraća riječi s vrijednošću broja (n) ili bez nje. */
  function rastavi(raw) {
    var w = String(raw).trim().split(/[\s\u2013\u2014-]+/);
    return w.map(function (x, i) {
      var r = x.replace(/^[^0-9A-Za-z\u00c0-\u024f]+|[^0-9A-Za-z\u00c0-\u024f]+$/g, '');   // bez zagrada, navodnika i točaka oko riječi
      if (/^\d{1,4}$/.test(r)) return { w: x, n: +r };
      var n = i && /^[ivx]+$/i.test(r) && RIM[r.toLowerCase()];
      if (!n || r.length === 1 && i !== w.length - 1 && !(r === r.toUpperCase() && /\./.test(x))) return { w: x };
      return { w: x, n: n, rim: true };
    });
  }
  /* Isti zapis za ime i unos: Pavao VI., pavao 6 i Pavao vi su isto ime. */
  function kanon(s) { return rijeci(rastavi(s).map(function (x) { return x.n ? x.n : x.w; }).join(' ')); }
  function brojevi(s) {
    return rastavi(s).map(function (x) { var z = x.n ? null : /[^\d\s]{3}(\d{1,2})[^\d\s]?$/.exec(x.w); return x.n || z && /\d[.,!?]?$/.test(x.w) && +z[1]; })   // i „pavao6”, bez razmaka
      .filter(Boolean).sort(function (a, b) { return a - b; }).join(',');
  }
  /* Isti broj napisan drukčije, kao dodatne riječi unosa: VI. i kao 6, 6 i kao vi, a 3 i kao tri (sv. 3 kralja). */
  var RIJEC = { 2: 'dva dvije', 3: 'tri', 4: 'cetiri', 5: 'pet', 6: 'sest', 7: 'sedam', 8: 'osam', 9: 'devet', 10: 'deset', 12: 'dvanaest', 40: 'cetrdeset' };
  var RIMB = {}; Object.keys(RIM).forEach(function (k) { RIMB[RIM[k]] = k; });
  function drukcije(raw) {
    var out = [];
    rastavi(raw).forEach(function (x) {
      if (!x.n) return;
      if (x.rim) out.push(String(x.n));
      else { if (RIMB[x.n]) out.push(RIMB[x.n]); if (RIJEC[x.n]) out = out.concat(RIJEC[x.n].split(' ')); }
    });
    return out;
  }
  /* Broj uz ime (Pavao VI., Benedikta XVI.): [početak riječi, broj]. Ako unos uz istu riječ ima drugi broj, to nije taj odgovor. */
  function uzIme(s, samoRim) {
    var R = rastavi(s), out = [];
    R.forEach(function (x, i) { var p = x.n && x.n < 30 && i && (!samoRim || x.rim) ? rijeci(R[i - 1].w).pop() : null; if (p && p.length >= 3) out.push([p.slice(0, 3), x.n]); });
    return out;
  }
  function drugiPoRedu(ime, unos) {
    return unos.length > 0 && uzIme(ime, true).some(function (a) {
      var isti = unos.filter(function (b) { return b[0] === a[0]; });
      return isti.length > 0 && !isti.some(function (b) { return b[1] === a[1]; });
    });
  }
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
    if (drugiBroj(p, t)) return 0;
    if (p.endsWith('*')) {
      var s = p.slice(0, -1);
      // osnova od 4 slova (lurd*, mjed*) prašta samo ako je prvo slovo isto, a riječ najviše jedno slovo dulja od osnove
      var kratka = s.length === 4 && t[0] === s[0] && (t.length === 4 || t.length === 5);
      if (s.length >= 5 || kratka) for (var L = kratka ? 4 : s.length - 1; L <= s.length + 1; L++) if (osa(t.slice(0, L), s, 1) <= 1) return 1;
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
  /* Glavni dio imena: prije „ – ”, zareza, zagrade ili dvotočke. Zagrada usred imena samo se preskače
     („Sv. Josip (Giuseppe) Moscati” je „Sv. Josip Moscati”, a ne „Sv. Josip”), a rečenica u navodnicima se ne reže. */
  function glavni(n) {
    var g = n.replace(/\s*\([^)]*\)(?=\s+[^\s–—(-])/g, '').split(/\s+[–—-]\s+|,\s|\s*\(|:\s/)[0];
    return /„[^”“"]*$/.test(g) ? n : g;
  }
  /* Počinje li ime tek tim dijelom: iza zareza i dvotočke nastavlja se rečenica (Bože, čuvaj Hrvatsku), a jedna riječ ispred
     crtice samo najavljuje odgovor (Krist – svjetlo naroda). Ispred zagrade i datuma je cijelo ime. */
  function samoPocetak(n, g) {
    var iza = n.indexOf(g) === 0 ? n.slice(g.length) : '';
    return /^[,:]\s/.test(iza) || /^\s+[–—-]\s/.test(iza) && rijeci(g).length === 1;
  }
  /* Naslov ispred imena: u banci piše „Sv. Stjepan Ugarski”, a igrači pišu „stjepan ugarski” ili „sveti Stjepan ugarski”. */
  function bezNaslova(w, unos) { return w.length > 1 && (unos ? /^(sv|svet(i|a|o|e|og|oga|om|oj|u)|bl|blazen(i|a|og|oga|om|oj|u))$/ : /^(sv|bl)$/).test(w[0]) ? w.slice(1) : w; }
  /* Imena odgovora kako ih igrač piše. Svaki oblik: r = riječi s razmacima, f = bez razmaka (za prijedloge), b = brojevi,
     cijelo = cijelo ime s naslovom, bn = oblik bez naslova, po = samo početak imena. Osim cijelog imena broje se i glavni dio i ime bez „sv.” i „bl.”.
     Ako takvim oblikom počinje i ime drugog odgovora (Zdravo, Kraljice i Zdravo, Marijo), on nije ime jednog odgovora:
     svi = svi koji tako počinju. */
  function imena(c) {
    var x = IMENA && IMENA.get(c); if (x) return x;
    var pitanje = kanon((c.q || '') + ' ' + (c.k || '')).filter(slovima);
    x = c.A.map(function (e) {
      var t = kanon(e.n.replace(/\([^)]*\)/g, ' '));   // za nepotpun odgovor: riječi imena bez zagrade i prva prava riječ koje nema u pitanju
      return { e: e, w: kanon(e.n), o: [], t: t, prva: t.filter(slovima).filter(function (y) { return !pitanje.some(function (q) { return srodno(y, q); }); })[0] };
    });
    x.pitanje = pitanje;
    x.forEach(function (y) {
      var g = glavni(y.e.n), m = kanon(g);
      function dodaj(w, n, cijelo, bn) {
        var r = w.join(' '); if (!r || !cijelo && !w.some(jaka) || y.o.some(function (o) { return o.r === r; })) return;
        var svi = cijelo ? [] : x.filter(function (o) { return ((bn ? bezNaslova(o.w) : o.w).join(' ') + ' ').indexOf(r + ' ') === 0; });
        y.o.push({ r: r, f: w.join(''), b: brojevi(n), cijelo: cijelo, bn: bn, po: !cijelo && n === g && samoPocetak(y.e.n, g), svi: svi.length > 1 ? svi.map(function (o) { return o.e; }) : null });
      }
      dodaj(y.w, y.e.n, true, false);
      dodaj(m, g, false, false);
      if (bezNaslova(y.w) !== y.w) { dodaj(bezNaslova(y.w), y.e.n, false, true); dodaj(bezNaslova(m), g, false, true); }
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
    (cats || []).forEach(function (c) { if (c && c.A) imena(c).forEach(function (x) { x.o.forEach(function (o) { s.add(o.f); }); }); });
    return s;
  }
  /* Je li unos vjerojatan tipfeler imena: greške moraju biti male u svakoj riječi posebno („blagoslov auta” nije „Blagoslov kuća”),
     a dvije greške u jednoj riječi ne smiju biti i na prvom slovu („terezija” nije „Jeremija”). */
  function vjerojatno(a, b) {
    if (a.length !== b.length) { a = [a.join('')]; b = [b.join('')]; }
    return a.every(function (x, i) {
      var y = b[i], d = osa(x, y, 2);
      return !d || d <= (a.length === 1 || !jaka(x) && !jaka(y) ? 2 : prag(Math.max(x.length, y.length))) && (d < 2 || x[0] === y[0]);
    });
  }
  /* Odgovori čije je ime najbliže unosu (bez razmaka, s premetanjem); prag ovisi o duljini imena. */
  function blizu(N, w, wb, bu) {
    var best = 3, E = [], F = null;
    function dodaj(e) { if (E.indexOf(e) < 0) E.push(e); }
    N.forEach(function (y) {
      y.o.forEach(function (o) {
        var u = o.bn ? wb : w, cu = u.join(''), g = prag(o.f.length);
        if (o.f.length < 3 || o.b !== bu || (!g && o.f !== cu)) return;
        var d = osa(cu, o.f, g); if (d > g || d > best || !vjerojatno(u, o.r.split(' '))) return;
        if (d < best) { best = d; E = []; F = o; }
        if (o.svi) o.svi.forEach(dodaj); else dodaj(y.e);
      });
    });
    return E.length ? { d: best, E: E, F: F } : null;
  }
  /* Čvrst pogodak: uzorak točno opisuje cijeli unos. Nije čvrst ako je ostala neobjašnjena prava riječ (Sv. Stjepan Uagrski
     za „stjepan”) ili je od osnove sa zvjezdicom prošla puno dulja riječ (Betelhem za „betel*”). */
  function cvrsto(h, it, dodano, treba) {
    return h.used.size >= treba && h.pt.every(function (p) {
      var s = p.endsWith('*') ? p.slice(0, -1) : p, v = s === p ? 0 : 2;
      return it.concat(dodano).some(function (t) { return t.startsWith(s) && t.length - s.length <= v; });
    });
  }
  function blize(N, w, wb, F, e) {
    var dalj = function (o) { return lev((o.bn ? wb : w).join(''), o.f); }, d = dalj(F), x = N.filter(function (y) { return y.e === e; })[0];
    return d <= prag(F.f.length) && x.o.every(function (o) { return d < dalj(o); });
  }
  /* „barok” i „Barokni oltari”, „Abraham” i „Abrahamova žrtva”: pridjev od iste riječi. */
  function pridjev(a, b) {
    var o = /[aeiou]$/.test(a) ? a.slice(0, -1) : a;
    return o.length >= 4 && b.startsWith(o) && /^(n|sk|ov|ev|in)([aeiou]|i[hm]|og|oga|om|oj)?$/.test(b.slice(o.length));
  }
  /* Srodnost riječi unosa i imena: 2 = ista riječ, drugi padež ili pridjev od nje, 1 = isti početak od bar 5 slova (barok, barokni) ili
     jedna greška u duljoj riječi (Benedkit), 0 = druga riječ. Brojevi moraju biti isti. */
  function srodno(a, b) {
    if (a === b) return 2;
    if (/\d/.test(a + b)) return 0;
    if (padez(a, b) || padez(b, a) || pridjev(a, b)) return 2;
    var i = 0, m = Math.min(a.length, b.length);
    while (i < m && a[i] === b[i]) i++;
    if (i >= 5 && a.length - i <= 5 && b.length - i <= 5) return 1;
    return m >= 7 && a[0] === b[0] && osa(a, b, 1) <= 1 ? 1 : 0;
  }
  /* Nepotpun odgovor: igrač je upisao samo dio imena (Bože, aleksandar, barok). Sve prave riječi unosa moraju biti u imenu. Jedna
     riječ vrijedi samo ako njome ime počinje (inače bi „staro” otkrilo „Staro ime Efrata” svakome tko nabraja pridjeve), a dvije
     mogu biti bilo gdje. Riječi iz samog pitanja ne otkrivaju ništa. Ako odgovara više odgovora, ne bira se nijedan.
     prag 2 traži iste riječi, a 1 dopušta i srodne. */
  function nepotpun(p, prag) {
    var w = p.kan.filter(jaka); if (!w.length || w.length > 6) return null;
    var nove = w.filter(slovima).filter(function (t) { return !p.N.pitanje.some(function (q) { return srodno(t, q); }); }), E = [], pocinje = false;
    if (!nove.length) return null;
    p.N.forEach(function (x) {
      var ok = w.every(function (t) { return x.t.some(function (y) { return srodno(t, y) >= prag; }); });
      if (!ok || !p.moze({ kind: 'a', e: x.e })) return;
      E.push(x.e);
      if (nove.length > 1 || x.prva && srodno(nove[0], x.prva) >= prag) pocinje = true;
    });
    if (prag === 2) p.uImenu = E;
    return !pocinje ? null : E.length > 1 ? { stanje: 'dvosmisleno', n: E.length } : { stanje: 'pitaj', e: E[0], kako: 'ime' };
  }
  function prvih(n) { var s = new Set(); for (var i = 0; i < n; i++) s.add(i); return s; }
  /* Zajednička presuda za judge i pregled. Uz presudu vraća i ono što pregledu treba za prijedlog. */
  function presudi(c, raw) {
    var it = toks(raw);
    if (!it.length || !raw.trim()) return null;
    var N = imena(c), sve = rijeci(raw), kan = kanon(raw), kanB = bezNaslova(kan, true), u = kan.join(' '), uB = kanB.join(' '), cu = kan.join(''), isto = [], glavno = [], cijeloIme = false, red = uzIme(raw);
    /* rimsko I je kao riječ veznik „i”, pa ga među riječima unosa nema, a treba ga objasniti (Stjepan I. nije samo Stjepan) */
    var prvi = rastavi(raw).filter(function (x) { return x.rim && x.n === 1; }).length;
    var moze = function (h) { return h.kind !== 'a' || !drugiPoRedu(h.e.n, red); };
    N.forEach(function (x) {
      if (x.o[0].r === u) isto.push(x.e);
      else {
        var f = x.o.filter(function (o) { return !o.cijelo && !o.svi && o.r === (o.bn ? uB : u); });
        if (f.length) { glavno.push(x.e); if (f.some(function (o) { return !o.po; })) cijeloIme = true; }
      }
    });
    /* 1. Upisano je točno ime jednog odgovora: to je taj odgovor, bez obzira na uzorke. */
    if (isto.length === 1) return { kind: 'a', e: isto[0], kako: 'ime' };
    /* 2. Uzorci iz banke, uz isti broj napisan drukčije (VI. i 6). Dodani broj je dio imena, pa sam nije pogodak (Benedikt XVI.
       nije Psalam 16), a ime s drugim brojem nije taj odgovor (Ivan Pavao III. nije Ivan Pavao II.). Ako bez stop-riječi nema pogotka, drugi prolaz ide sa svim riječima unosa, ali samo za točno
       napisane riječi i kad je objašnjena svaka prava riječ unosa; sve ostalo je pogađanje i ide u pregled. */
    var rim = drukcije(raw), kako = 'uzorak', H = pogoci(c, rim.length ? it.concat(rim) : it, tm, rim.length ? prvih(it.length) : null).filter(moze);
    if (!H.length && sve.length > it.length) {
      var jake = new Set(); sve.forEach(function (t, i) { if (jaka(t)) jake.add(i); });
      if (jake.size) H = pogoci(c, rim.length ? sve.concat(rim) : sve, tmT, jake).filter(function (h) { return moze(h) && Array.from(jake).every(function (i) { return h.used.has(i); }); });
      kako = 'stop';
    }
    var top = H[0], o = { H: H, N: N, cu: cu, kan: kan, rim: rim, sve: sve, moze: moze, ime: isto.length + glavno.length > 0 };
    /* 3. Glavni dio imena („Bl. Alojzije Stepinac” uz „– 10. veljače”) i ime bez naslova vrijede samo ako cijeli unos ne odbija
       krivi odgovor (Rim, Mihej) i ako ga uzorci nekog drugog odgovora ne opisuju točno (Ana je proročica, a ne „Ana (Hanan),
       veliki svećenik”). Krivi odgovor koji pokriva samo dio unosa („ivan” uz Ivan Pavao I.) ne odbija ime.
       Sam početak molitve ili rečenice (Bože) koji ne prepoznaje nijedan uzorak nije odgovor: pregled pita za njega. */
    if (!isto.length && glavno.length === 1 && !top && !cijeloIme) { o.kind = 'none'; o.pocetak = glavno[0]; return o; }
    if (!isto.length && glavno.length === 1 && !(top && top.e !== glavno[0] && top.sum === 2 * top.n && top.used.size >= new Set(it).size + prvi)) {
      o.kind = 'a'; o.e = glavno[0]; o.kako = 'ime'; return o;
    }
    o.B = cu.length >= 3 ? blizu(N, kan, kanB, brojevi(raw)) : null;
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
    var bl = o.nejasno && o.jedan && o.jedan !== h.e && blize(N, kan, kanB, o.B.F, h.e) ? H.filter(function (x) { return x.kind === 'a' && x.e === o.jedan; })[0] : null;
    if (bl) { o.e = bl.e; o.kako = 'blize'; o.nesigurno = o.B.d > 0; return o; }
    o.e = h.e; o.multi = more.length > 0; o.nesigurno = h.sum < 2 * h.n;
    o.labavo = o.nejasno || !!o.jedan && o.jedan !== h.e && !cvrsto(h, kako === 'stop' ? sve : it, rim, (kako === 'stop' ? sve : it).length + prvi);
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
     Isti sudac kao judge, a uz to pita za ono što je pogađanje: premetnuta slova, padež, ime bez razmaka i nepotpun odgovor.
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
    /* Judge ne zna. Prvo točno napisan dio imena; ime nečeg drugog iz banke smije biti samo jedna riječ (aleksandar je i Aleksandar VI.,
       a „Sv. Josip” nije Josip Moscati). Zatim ime uz grešku (blizu), pa uzorci s premetanjem i padežima, sa svim riječima unosa,
       i na kraju dio imena sa srodnim riječima. */
    if (p.cu.length < 3) return { stanje: 'nema' };
    var dio = (!tudje || p.sve.length === 1) && !(p.B && p.B.d === 0) ? nepotpun(p, 2) : null;
    if (dio) return dio;
    var izPitanja = p.kan.filter(jaka).every(function (t) { return p.N.pitanje.some(function (q) { return srodno(t, q) === 2; }); });
    /* Riječ je točno u imenu jednog odgovora, a tipfeler vodi na drugi (maria: Santa Maria Maggiore ili Sv. Marko): ne bira se nijedan. */
    var predlozi = function (e, kako) {
      var I = p.sve.length === 1 && p.uImenu || [];
      return I.length > 1 || I.length && I[0] !== e ? { stanje: 'dvosmisleno', n: I.length + (I.indexOf(e) < 0 ? 1 : 0) } : { stanje: 'pitaj', e: e, kako: kako };
    };
    if (tudje || p.pocetak || izPitanja && !(p.B && p.B.d === 0)) return { stanje: 'nema' };
    if (p.B) return p.jedan ? predlozi(p.jedan, 'ime') : { stanje: 'dvosmisleno', n: p.B.E.length };
    var jake = new Set();
    p.sve.forEach(function (t, i) { if (jaka(t)) jake.add(i); });
    var H = !jake.size || jake.size > p.N.maxN + 1 ? [] : pogoci(c, p.rim.length ? p.sve.concat(p.rim) : p.sve, tmX, jake).filter(p.moze);
    if (!H.length) return nepotpun(p, 1) || { stanje: 'nema' };
    if (H[0].kind !== 'a') return { stanje: 'nema' };
    var t0 = H[0], drugi = new Set(), visak = 0;
    /* Prijedlog mora objasniti sve prave riječi unosa (jednu smije preskočiti tek uzorak od dvije riječi ili više). */
    jake.forEach(function (i) { if (!t0.used.has(i)) visak++; });
    if (visak > (t0.n >= 2 ? 1 : 0)) return nepotpun(p, 1) || { stanje: 'nema' };
    H.forEach(function (h) { if (h.kind === 'a' && h.e !== t0.e && h.n === t0.n && h.sum === t0.sum) drugi.add(h.e); });
    return drugi.size ? { stanje: 'dvosmisleno', n: drugi.size + 1 } : predlozi(t0.e, 'uzorak');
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
