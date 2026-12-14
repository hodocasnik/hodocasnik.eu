/* Hodočasnik: glasovi Isusa i Gospe.
   Rečenice su u bazi (igra.glasovi; javna funkcija glasovi() daje samo odobrene i aktivne), a snimke u zvuk/glas/<id>.mp3.
   Pravila su iz tablice „Kada se čuju Isus i Gospa” (Claude, list Mjesta):
   - Isus govori najviše jednom dnevno (dolazak u Jeruzalem je iznimka), Gospa najviše jednom.
   - Glas dolazi nakon nagrade i vozila, kad stigne kutijica s rezultatom, i nikad dok teče vrijeme pitanja (osim Čekanja
     u vježbi). Dok netko govori, sve ostalo se stiša za 12 dB (Zvuk.govor).
   - Kad se okidači poklope, ide mjesto s manjim brojem prednosti (MJ). Prvi put se mjesto uvijek ozvuči, a poslije koliko
     dopušta stupac Najviše (smije).
   - Rečenica dana: za svako mjesto i pobliže (vozilo, grad, svetište, niz) svaki dan jedna, ista za sve igrače, i ne ponavlja
     se dok se ne potroše sve s tog mjesta (recenicaDana, isto kao u probi „glasovi po danima”).
   Glas se ne može preskočiti ni ugasiti (autoričina odluka): na početku nema preskakanja, gumb Dalje čeka da glas završi,
   a gumb za zvuk gasi sve osim glasova. Prekida ga samo skrivena stranica ili novi glas.
   Uređaj pamti što je čuo (hodocasnik2:glas): dnevnik zadnjih 200 rečenica i vozila iz ormara kojima se već vozio.
   igra.js zove: Glas.ucitaj() kad je dan učitan, Glas.pocetak(o) kad igrač krene na put, Glas.odgovor(o) kad stigne kutijica,
   Glas.cekanje(o) u vježbi nakon 20 s bez odgovora i Glas.stani() kad ide dalje. o.natpis(lik, tekst) javlja rečenicu za natpis. */
(function (root) {
  'use strict';
  const KLJUC = 'hodocasnik2:glas', PODACI = 'hodocasnik2:glasovi', RE_DAN = /^hodocasnik2:(\d{4}-\d{2}-\d{2})$/;
  const PROBA = root.GLAS_PROBA || null;   // proba u artefaktu: rečenice i stanje dolaze odande, a vježba vrijedi kao dnevni put
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
  const pad = n => String(n).padStart(2, '0');
  const kljucDana = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const utc = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
  const razmak = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);   // koliko je dana od b do a

  /* ===== REČENICA DANA =====
     Dan se broji od 1. 1. 2026. Za svaku skupinu (mjesto|pobliže) rečenice se promiješaju u špil, jedan špil po krugu;
     novi krug ne počinje rečenicom kojom je stari završio. Isto računa proba „glasovi po danima”. */
  const EPOHA = Date.UTC(2026, 0, 1);
  const danBroj = k => Math.floor((utc(k) - EPOHA) / 864e5);
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function slucaj(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function spil(kljuc, ids, krug) { const a = [...ids].sort(), r = slucaj(hash(kljuc + '#' + krug)); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function recenicaDana(kljuc, ids, dan) {
    const n = ids.length; if (n === 1) return ids[0];
    const krug = Math.floor(dan / n), p = dan - krug * n, a = spil(kljuc, ids, krug), prije = spil(kljuc, ids, krug - 1);
    if (a[0] === prije[n - 1]) [a[0], a[1]] = [a[1], a[0]];
    return a[p];
  }

  /* ===== MJESTA: lik, naziv mjesta u bazi i prednost (manji broj ide prvi) ===== */
  const MJ = {
    pocetak: ['gospa', 'Početak hodočašća', 1], povratak: ['gospa', 'Povratak nakon pauze', 2], utjeha: ['gospa', 'Utjeha nakon teškog dana', 3],
    svetiste: ['gospa', 'Marijansko svetište', 4], blagoslov: ['gospa', 'Blagoslov na kraju dana', 5],
    jeruzalem: ['isus', 'Dolazak u Jeruzalem (kraj puta)', 1], duje: ['isus', 'Sv. Duje kao odgovor', 2], r7: ['isus', 'Rijedak odgovor (R7)', 3],
    niz: ['isus', 'Niz točnih', 4], voznja: ['isus', 'Vožnja', 5], grad: ['isus', 'Grad ili svetište na putu', 6],
    ohrabrenje: ['isus', 'Ohrabrenje (drugi promašaj)', 7], netocno: ['isus', 'Netočan odgovor', 8], majka: ['isus', 'Isus o Majci', 9],
    tocno: ['isus', 'Točan odgovor', 10], polazak: ['isus', 'Polazak (početak dana)', 11], cekanje: ['isus', 'Čekanje (igrač dugo razmišlja)', 12]
  };
  const VOZ = { walk: 'hodanje', donkey: 'magarac', bike: 'bicikl', car: 'auto', moto: 'motor', heli: 'helikopter', jet: 'mlažnjak' };
  const ORMAR = { car: 'auto', moto: 'moto', heli: 'heli', jet: 'avion' };   // vrsta vozila u ormaru (Ormar.izgled)
  /* Dolazak: vožnja je krenula prije mjesta i stala u njegovu kraju (od, do km iz scena.js). Svetišta su postaje do sljedeće
     postaje (Trsat je postaja Rijeka), Alpe su početak Slovenije do Brezja, Betlehem je između Jafe i Jeruzalema.
     Rim je na početku dana (pocetak). Kad vozilo proleti pokraj mjesta i stane dalje, to nije dolazak. */
  const SVETISTA = [[88, 112, 'Loreto'], [112, 130, 'Brezje'], [130, 147, 'Trsat'], [838, 959, 'Efez']];
  const GRADOVI = [[108, 112, 'Alpe'], [112, 130, 'Brezje'], [130, 147, 'Trsat'], [1190, 1200, 'Betlehem']];
  const stigao = (o, [od, doKm]) => o.old < od && o.km >= od && o.km < doKm;
  const SVETKOVINE = new Set(['Božić', 'Uskrs', 'Uskrsni ponedjeljak', 'Duhovi', 'Presveto Trojstvo', 'Tijelovo', 'Sveta Bogorodica Marija',
    'Bogojavljenje', 'Sveti Josip', 'Navještenje Gospodinovo', 'Sveti Petar i Pavao', 'Velika Gospa', 'Svi sveti', 'Bezgrješno začeće BDM']);
  const CILJEVI = [3, 7, 14, 30, 40, 50, 100, 150, 200, 365, 500, 1000];   // ciljevi vatrice, isto kao u slavlje.js

  const javi = t => { if (PROBA && PROBA.dnevnik) try { PROBA.dnevnik(t); } catch (e) { } };

  /* ===== REČENICE IZ BAZE =====
     Pamte se na uređaju za taj dan; dok ne stignu nove, vrijede zadnje spremljene. */
  let R = null, SK = {}, PO = {}, ucitava = null;
  function postavi(L) {
    R = Array.isArray(L) ? L.filter(x => x && x.id && x.datoteka && x.mjesto) : []; SK = {}; PO = {};
    for (const x of R) { PO[x.id] = x; const k = x.mjesto + '|' + (x.poblize || ''); (SK[k] = SK[k] || []).push(x.id); }
  }
  function ucitaj() {
    if (PROBA) { postavi(PROBA.recenice); return Promise.resolve(true); }
    if (ucitava) return ucitava;
    const danas = kljucDana(new Date()), sp = store.get(PODACI);
    if (sp && Array.isArray(sp.L)) postavi(sp.L);
    if ((sp && sp.dan === danas) || !root.Veza) return (ucitava = Promise.resolve(!!R));
    ucitava = root.Veza.rpc('glasovi').then(L => { if (Array.isArray(L)) { postavi(L); store.set(PODACI, { dan: danas, L }); } return !!R; })
      .catch(() => { ucitava = null; return !!R; });
    return ucitava;
  }
  const spremno = () => Promise.race([ucitaj(), new Promise(r => setTimeout(r, 1500))]);

  /* ===== ŠTO JE UREĐAJ ČUO ===== */
  const prazno = () => ({ log: [], vozeno: [] });
  function stanje() {
    if (PROBA) return PROBA.stanje || (PROBA.stanje = prazno());
    const s = store.get(KLJUC);
    return s && Array.isArray(s.log) ? Object.assign(prazno(), s) : prazno();
  }
  function spremi(s) { s.log = s.log.slice(-200); s.vozeno = s.vozeno.slice(-60); if (PROBA) PROBA.stanje = s; else store.set(KLJUC, s); }
  // dani prije današnjeg kad se igralo (dnevni putovi spremljeni u pregledniku, i oni s poslužitelja)
  function prosliDani(danas) {
    if (PROBA && Array.isArray(PROBA.prosliDani)) return PROBA.prosliDani.filter(d => d < danas).sort();
    const L = [];
    try { for (let i = 0; i < localStorage.length; i++) { const m = RE_DAN.exec(localStorage.key(i) || ''); if (m && m[1] < danas) L.push(m[1]); } } catch (e) { }
    return L.sort();
  }

  /* ===== PRAVILA ===== */
  const prviPut = (s, k, p) => !s.log.some(e => e.k === k && (p == null || e.p === p));
  const koliko = (s, danas, k, p, dana) => s.log.filter(e => e.k === k && (p == null || e.p === p) && razmak(danas, e.d) < dana).length;
  const govorio = (s, danas, lik) => s.log.some(e => e.d === danas && e.lik === lik && e.k !== 'jeruzalem');
  const NAJVISE = { pocetak: 'jednom zauvijek', grad: 'jednom zauvijek po gradu', povratak: 'jednom tjedno', majka: 'jednom tjedno', polazak: 'jednom tjedno',
    svetiste: 'jednom tjedno za sva svetišta', utjeha: 'dvaput tjedno', netocno: 'dvaput tjedno', jeruzalem: 'jednom po putu' };
  // smije li se mjesto opet ozvučiti (stupac Najviše); prvi put uvijek smije, osim što se „pet zaredom” čuje samo prvi put
  function smije(s, danas, k, p) {
    if (prviPut(s, k, p)) return true;
    switch (k) {
      case 'pocetak': case 'grad': return false;
      case 'povratak': case 'majka': case 'polazak': case 'svetiste': return koliko(s, danas, k, null, 7) < 1;
      case 'utjeha': case 'netocno': return koliko(s, danas, k, null, 7) < 2;
      case 'niz':
        if (p === 'pet zaredom') return false;
        if (p === 'tri zaredom' || p === 'deset zaredom') return koliko(s, danas, k, p, 7) < 1 && koliko(s, danas, k, null, 1) < 1;
        return koliko(s, danas, k, null, 1) < 1;
      default: return koliko(s, danas, k, null, 1) < 1;   // jednom dnevno; Jeruzalem jednom po putu (put je jedan dan)
    }
  }
  function recenica(k, p, danas) {
    const kl = MJ[k][1] + '|' + (p || ''), ids = SK[kl];
    return ids && ids.length ? PO[recenicaDana(kl, ids, danBroj(danas))] : null;
  }
  const ime = c => `${MJ[c.k][1]}${c.p ? ' · ' + c.p : ''}`;
  // od okidača jednog lika: prvi po prednosti koji smije i ima rečenicu
  function izaberi(s, danas, K, lik) {
    const L = K.filter(c => MJ[c.k][0] === lik).sort((a, b) => MJ[a.k][2] - MJ[b.k][2]);
    for (const c of L) {
      const Lik = lik === 'isus' ? 'Isus' : 'Gospa';
      if (c.k !== 'jeruzalem' && govorio(s, danas, lik)) { javi(`${Lik} šuti: ${ime(c)} (${c.zasto}), ali ${Lik} je danas već govorio${lik === 'gospa' ? 'la' : ''}.`); continue; }
      if (!smije(s, danas, c.k, c.p)) { javi(`${Lik} šuti: ${ime(c)} (${c.zasto}), ali to mjesto se čuje ${NAJVISE[c.k] || (c.k === 'niz' && c.p === 'pet zaredom' ? 'samo prvi put' : 'jednom dnevno')}.`); continue; }
      const x = recenica(c.k, c.p, danas);
      if (!x) { javi(`${Lik}: za ${ime(c)} nema rečenice.`); continue; }
      L.slice(L.indexOf(c) + 1).forEach(d => javi(`${Lik} šuti: ${ime(d)} (${d.zasto}), jer ${ime(c)} ima prednost.`));
      return Object.assign({}, c, { x });
    }
    return null;
  }
  // tko govori i kojim redom: Isus pa Gospa; na početku dana Gospa pa Isus. Ako govori samo Gospa, a Isus taj dan još nije,
  // Isus je najavi (Isus o Majci) kad to mjesto smije
  function plan(s, danas, K, gospaPrva) {
    const I = izaberi(s, danas, K, 'isus'), G = izaberi(s, danas, K, 'gospa');
    if (G && !I && !govorio(s, danas, 'isus') && smije(s, danas, 'majka', null)) {
      const x = recenica('majka', null, danas);
      if (x) return [{ k: 'majka', p: null, zasto: 'najava Gospine rečenice', x }, G];
    }
    return (gospaPrva ? [G, I] : [I, G]).filter(Boolean);
  }

  /* ===== IZVEDBA: natpis, Gospa u sceni i glas =====
     Glasovi idu redom: novi čeka da stari završi (ne prekida ga). Glas.stani() prekida sve, i one koji čekaju (gen). */
  let gen = 0, tece = Promise.resolve();
  const cekaj = (ms, g) => new Promise(res => { const t0 = Date.now(), f = () => (g !== gen || Date.now() - t0 >= ms ? res() : setTimeout(f, 100)); f(); });
  async function izvedi(L, o, danas, s) {
    L.forEach(c => s.log.push({ d: danas, k: c.k, p: c.p || null, lik: MJ[c.k][0], id: c.x.id }));
    spremi(s);
    if (!L.length) { javi('Nitko ne govori.'); return; }
    const g = gen, prije = tece; let gotovo; tece = new Promise(r => { gotovo = r; });
    try {
      await prije;
      for (const c of L) {
        if (g !== gen) return;
        const lik = MJ[c.k][0];
        javi(`▶ ${lik === 'isus' ? 'Isus' : 'Gospa'}: ${ime(c)} (${c.zasto}) · ${c.x.id}`);
        if (o.natpis) try { o.natpis(lik, c.x.tekst, c.x.id); } catch (e) { }
        if (lik === 'gospa' && root.Scena && root.Scena.gospa) try { root.Scena.gospa(0); } catch (e) { }
        const cuo = root.Zvuk && root.Zvuk.govor ? await root.Zvuk.govor(c.x.datoteka + '?v=1') : false;
        if (g !== gen) return;
        if (!cuo) await cekaj(Math.min(7, +c.x.trajanje || 4) * 1000, g);   // glas se nije čuo: natpis ostaje koliko bi trajao glas
        await cekaj(300, g);
      }
    } finally { gotovo(); }
  }

  /* ===== TRENUCI U IGRI ===== */
  // na početku dnevnog puta (gumb Kreni): Gospa prvi dan ili nakon pauze, Isus u Rimu prvi put ili prvi put u tjednu
  async function pocetak(o) {
    await spremno(); if (!R || !R.length) return;
    const danas = o.dan, s = stanje(), dani = prosliDani(danas), K = [];
    if (!dani.length) K.push({ k: 'pocetak', p: 'prvi dan', zasto: 'prvi dan igre' });
    else { const n = razmak(danas, dani[dani.length - 1]); if (n >= 7) K.push({ k: 'povratak', p: '7+ dana', zasto: `${n} dana bez igre` }); }
    if (prviPut(s, 'grad', 'Rim')) K.push({ k: 'grad', p: 'Rim', zasto: 'prvi polazak iz Rima' });
    const pon = new Date(danas + 'T12:00:00'); pon.setDate(pon.getDate() - (pon.getDay() + 6) % 7);   // ponedjeljak ovog tjedna
    if (!dani.some(d => d >= kljucDana(pon))) K.push({ k: 'polazak', zasto: 'prvi dnevni put u tjednu' });
    return izvedi(plan(s, danas, K, true), o, danas, s);
  }
  // koliko je točnih zaredom do ovog odgovora; ako je danas sve točno, niz se nastavlja iz prošlih dana
  function nizTocnih(o) {
    let n = 0;
    for (let j = o.i; j >= 0; j--) { const x = o.res[j]; if (!x || !x.v) return n; n++; }
    if (PROBA) return n + (PROBA.nizPrije || 0);
    for (const d of prosliDani(o.dan).reverse()) {
      const v = store.get('hodocasnik2:' + d), res = v && Array.isArray(v.res) ? v.res : [];
      for (let j = res.length - 1; j >= 0; j--) { const x = res[j]; if (!x || !x.v) return n; n++; }
      if (n > 12) break;
    }
    return n;
  }
  function blagoslov(danas) {
    if (PROBA && PROBA.blagoslov) return { k: 'blagoslov', p: PROBA.blagoslov === 'cilj' ? 'vatrica dosegne cilj' : null, zasto: PROBA.blagoslov === 'cilj' ? 'vatrica dosegla cilj' : 'nedjelja ili svetkovina' };
    let v = null; try { v = root.Profil && root.Profil.vatre ? root.Profil.vatre() : null; } catch (e) { }
    const niz = v ? (v.danas ? v.niz : v.niz + 1) : 0;   // današnji put se broji tek na kraju, a ovo je zadnja kutijica
    if (CILJEVI.includes(niz)) return { k: 'blagoslov', p: 'vatrica dosegne cilj', zasto: `vatrica gori ${niz} dana` };
    if (new Date(utc(danas)).getUTCDay() === 0) return { k: 'blagoslov', p: null, zasto: 'nedjelja' };
    const lit = root.Liturgija ? root.Liturgija.dan(new Date(danas + 'T12:00:00')) : '';
    return SVETKOVINE.has(lit) ? { k: 'blagoslov', p: null, zasto: lit } : null;
  }
  // kad stigne kutijica s rezultatom; o: { dan, r, old, km, i, N, res, cilj, natpis }
  async function odgovor(o) {
    await spremno(); if (!R || !R.length) return;
    const { r, i, N } = o, danas = o.dan, s = stanje(), K = [], kraj = i === N - 1;
    if (r.v) {
      if (o.km >= o.cilj && o.old < o.cilj) K.push({ k: 'jeruzalem', zasto: 'stigli smo u Jeruzalem' });
      if (/duj/i.test(r.a || '')) K.push({ k: 'duje', zasto: 'odgovor sv. Duje' });
      else if (r.v === 'jet' && !o.res.slice(0, i).some(x => x && x.v === 'jet')) K.push({ k: 'r7', zasto: 'prvi najrjeđi odgovor danas' });
      const n = nizTocnih(o);
      if (kraj && o.res.slice(0, N).every(x => x && x.v)) K.push({ k: 'niz', p: 'osam od osam', zasto: '8 od 8' });
      else if ([3, 5, 10].includes(n)) K.push({ k: 'niz', p: { 3: 'tri zaredom', 5: 'pet zaredom', 10: 'deset zaredom' }[n], zasto: `${n} točnih zaredom` });
      const pv = VOZ[r.v]; let oid = null, iz = null;
      try { iz = root.Ormar ? root.Ormar.izgled() : null; } catch (e) { }
      if (iz && !s.vozeno.length) Object.values(ORMAR).forEach(v => { if (iz[v]) s.vozeno.push(v + ':' + iz[v]); });   // vozila koja igrač već ima nisu nova
      if (iz && ORMAR[r.v] && iz[ORMAR[r.v]]) oid = ORMAR[r.v] + ':' + iz[ORMAR[r.v]];
      const novo = !!oid && !s.vozeno.includes(oid); if (novo) s.vozeno.push(oid);
      const sansa = PROBA && PROBA.sansaVoznje != null ? PROBA.sansaVoznje : 1 / 20;
      if (pv && (novo || prviPut(s, 'voznja', pv) || Math.random() < sansa))
        K.push({ k: 'voznja', p: pv, zasto: novo ? 'prva vožnja novim vozilom iz ormara' : prviPut(s, 'voznja', pv) ? 'prva vožnja tim vozilom' : 'jedna od dvadeset vožnji' });
      const g = GRADOVI.find(x => stigao(o, x) && prviPut(s, 'grad', x[2]));
      if (g) K.push({ k: 'grad', p: g[2], zasto: 'prvi dolazak' });
      const sv = SVETISTA.find(x => stigao(o, x));
      if (sv) K.push({ k: 'svetiste', p: sv[2], zasto: `dolazak u ${sv[2] === 'Trsat' ? 'Rijeku (Trsat)' : sv[2]}` });
      if (kraj) K.push({ k: 'tocno', zasto: 'zadnji točan odgovor dana' });
    } else {
      const promasaja = o.res.slice(0, i + 1).filter(x => x && !x.v).length;
      if (promasaja === 1) K.push({ k: 'netocno', zasto: 'prvi promašaj danas' });
      if (promasaja === 2) K.push({ k: 'ohrabrenje', zasto: 'drugi promašaj danas' });
    }
    if (kraj) {
      const tocnih = o.res.slice(0, N).filter(x => x && x.v).length;
      if (tocnih <= 4) K.push({ k: 'utjeha', zasto: `${tocnih} od ${N} točnih` });
      else { const b = blagoslov(danas); if (b) K.push(b); }
    }
    if (!K.length) { spremi(s); javi('Nitko ne govori: ovdje nema okidača.'); return; }
    return izvedi(plan(s, danas, K, false), o, danas, s);
  }
  // u vježbi, nakon 20 s bez ijednog pokušaja
  async function cekanje(o) {
    await spremno(); if (!R || !R.length) return;
    const s = stanje();
    return izvedi(plan(s, o.dan, [{ k: 'cekanje', zasto: '20 s bez odgovora u vježbi' }], false), o, o.dan, s);
  }
  function stani() { gen++; if (root.Zvuk && root.Zvuk.staniGovor) root.Zvuk.staniGovor(); }

  /* za podijeli.js: odobrene rečenice i ona koju je lik danas rekao na ovom uređaju */
  const recenice = () => R || [];
  function danasRekao(lik) {
    const danas = kljucDana(new Date()), s = stanje();
    for (let i = s.log.length - 1; i >= 0; i--) { const e = s.log[i]; if (e.d === danas && e.lik === lik && e.id && PO[e.id]) return PO[e.id]; }
    return null;
  }
  root.Glas = { ucitaj, pocetak, odgovor, cekanje, stani, recenicaDana, danBroj, recenice, danasRekao, get spreman() { return !!(R && R.length); } };
})(window);
