/* Testovi poslužitelja: cijeli tijek preko istih poziva kakve šalje preglednik (prijava, RPC, Edge funkcija), samo lokalno.
   Pokretanje: PG_URL=… DENO=… node supabase/testovi/baza.js */
'use strict';
const { baza, zakljucaj, ZAKLJUCAJ, pokreni, rpc, Igrac, KORIJEN } = require('./stog.js');
const { randomUUID } = require('crypto');
const M = require(KORIJEN + '/motor.js');
let proslo = 0; const palo = [];
const t = (ime, ok, d) => { if (ok) { proslo++; console.log('  DA ', ime); } else { palo.push(ime); console.log('  NE ', ime, d === undefined ? '' : JSON.stringify(d).slice(0, 400)); } };
const spavaj = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const db = await baza('hod_testovi', { migracije: f => f !== ZAKLJUCAJ }), st = await pokreni(db);   // stari tijek se zaključa pri kraju
  const q = async (s, p) => (await db.query(s, p)).rows, jedan = async (s, p) => (await q(s, p))[0];
  const danas = (await jedan('select igra.danas()::text d')).d;
  const odgovori = async k => (await q('select naziv, razina, uzorci from igra.odgovori where kategorija_id = $1 order by razina desc, redni', [k]));
  const uvrsti = (igra, redni, s) => db.query(`update igra.igra_kategorije set pocetak = now() - make_interval(secs => $3) where igra_id = $1 and redni = $2`, [igra, redni, s]);
  const kat = async id => M.parse((await jedan('select igra.kategorija_json($1) j', [id])).j);
  /* Unos za koji motor u toj kategoriji pita „Misliš na X?”, a judge ne zna ništa. */
  const zaPitanje = async id => { const c = await kat(id); for (const e of c.A) { const n = e.n.split(/[,(–]/)[0].trim(); for (let i = 1; i < n.length - 2; i++) { const u = n.slice(0, i) + n[i + 1] + n[i] + n.slice(i + 2), p = M.pregled(c, u, null); if (p && p.stanje === 'pitaj' && M.judge(c, u).kind === 'none') return { u, n: p.e.n }; } } return null; };
  try {
    console.log('\nPrikaz bez odgovora');
    const a = await new Igrac(st).prijavi();
    let r = await a.rpc('put_dana', { p_dan: danas }); const put = r.d, K = put.kategorije.map(x => x.id);
    t('put_dana vraća 8 kategorija', r.status === 200 && K.length === 8, r);
    t('kategorija koja nije počela ima samo id, naziv, razine, broj i stanje', put.kategorije.every(x => Object.keys(x).sort().join() === 'broj,id,k,razine,stanje'), put.kategorije[0]);
    const sviOdg = (await q('select naziv from igra.odgovori where kategorija_id = any($1) and char_length(naziv) > 6', [K])).map(x => x.naziv), tekst = JSON.stringify(put);
    t('u odgovoru nema imena, uzoraka ni krivih odgovora', !sviOdg.some(n => tekst.includes(JSON.stringify(n).slice(1, -1) + '"')) && !/"(a|w|uzorci|odgovori|P|A|W)":/.test(tekst));
    r = await a.rpc('rezultat_kategorije', { p_igra: put.igra, p_kategorija: K[0] }); t('popis odgovora prije kraja kategorije je odbijen', r.status === 400, r);
    r = await a.rpc('pocni_kategoriju', { p_igra: put.igra, p_kategorija: K[1] }); t('druga kategorija ne može prije prve', r.status === 400, r);
    r = await a.odgovori(put.igra, K[0], 'bilo što'); t('odgovor prije početka je odbijen', r.status === 400, r);

    console.log('\nStari dnevni put nema produžetak (revizija #7)');
    {
      const b = await new Igrac(st).prijavi(), bp = (await b.rpc('put_dana', { p_dan: danas })).d, B = bp.kategorije.map(x => x.id);
      await b.rpc('pocni_kategoriju', { p_igra: bp.igra, p_kategorija: B[0] });
      await db.query(`update igra.igre set dan = dan - 3 where id = $1`, [bp.igra]);
      let x = await b.odgovori(bp.igra, B[0], 'bilo što'); t('unos u igri starog dana je odbijen', x.status === 400 && /Dan nije dostupan/.test(JSON.stringify(x)), x);
      const c = await new Igrac(st).prijavi(), cp = (await c.rpc('put_dana', { p_dan: danas })).d;
      await db.query(`update igra.igre set dan = dan - 3 where id = $1`, [cp.igra]);
      x = await c.rpc('pocni_kategoriju', { p_igra: cp.igra, p_kategorija: cp.kategorije[0].id }); t('nova kategorija u igri starog dana ne može početi', x.status === 400 && /Dan nije dostupan/.test(JSON.stringify(x)), x);
    }

    console.log('\nCijeli dan');
    let km = 0; const bon = s => s <= 7 ? 1.3 : s <= 16 ? 1.15 : s > 26 ? .9 : 1, KM = { walk: 12, donkey: 30, bike: 54, car: 84, moto: 120, heli: 150, jet: 220 }, VREME = [0, 10, 20, 30, 3];
    for (let i = 0; i < 8; i++) {
      r = await a.rpc('pocni_kategoriju', { p_igra: put.igra, p_kategorija: K[i] });
      if (i === 0) t('pocni_kategoriju vraća pitanje i proteklo vrijeme', r.d.q && r.d.stanje === 'traje' && r.d.proslo < 1 && Array.isArray(r.d.pokusaji), r);
      const o = await odgovori(K[i]), c = await kat(K[i]);
      if (i < 5) {
        if (i === 1) { const x = await a.odgovori(put.igra, K[i], 'xyzxyz qqq'); t('nepoznat unos: nema', x.d.stanje === 'nema' && Object.keys(x.d).join() === 'stanje', x); }
        await uvrsti(put.igra, i + 1, VREME[i] + .5);
        const cilj = o[i % o.length]; r = await a.odgovori(put.igra, K[i], cilj.naziv); const z = r.d.rezultat;
        const v = (c.razine === 7 ? [0, 'walk', 'donkey', 'bike', 'car', 'moto', 'heli', 'jet'] : [0, 'walk', 'bike', 'moto', 'heli'])[cilj.razina], ocek = Math.round(KM[v] * bon(VREME[i]));
        km += ocek; t(`${i + 1}. točno: vozilo ${v}, ${VREME[i]} s, ×${bon(VREME[i])}, ${ocek} km`, r.d.stanje === 'tocno' && z.a === cilj.naziv && z.v === v && Math.abs(z.s - VREME[i]) < .6 && z.km === ocek && r.d.km === km, r);
      } else if (i === 5) { r = await a.rpc('zavrsi_kategoriju', { p_igra: put.igra, p_kategorija: K[i] }); t('6. preskočeno: 0 km i primjeri', r.d.stanje === 'preskoceno' && r.d.rezultat.km === 0 && r.d.primjeri.length > 0, r); }
      else if (i === 6) { await uvrsti(put.igra, 7, 33.2); r = await a.rpc('zavrsi_kategoriju', { p_igra: put.igra, p_kategorija: K[i] }); t('7. isteklo', r.d.stanje === 'isteklo', r); }
      else { await uvrsti(put.igra, 8, 36.5); r = await a.odgovori(put.igra, K[i], o[0].naziv); t('8. točan odgovor nakon 36 s je isteklo', r.d.odbijeno === 'isteklo' && r.d.rezultat.km === 0, r); }
    }
    r = await a.rpc('put_dana', { p_dan: danas }); t('dan je gotov, zbroj je na poslužitelju', r.d.gotovo && r.d.km === km && r.d.igra === put.igra, { km, d: r.d.km });
    r = await a.rpc('rezultat_kategorije', { p_igra: put.igra, p_kategorija: K[0] }); t('popis odgovora nakon kraja, bez uzoraka', r.d.odgovori.length === (await odgovori(K[0])).length && Object.keys(r.d.odgovori[0]).sort().join() === 'n,note,r,t', r.d.odgovori && r.d.odgovori[0]);
    t('rezultat dana u igra.rezultati', (await jedan('select km, tocnih, pokusaja from igra.rezultati where igra_id = $1', [put.igra])).km === km);
    const pk = await q('select ishod, count(*)::int n from igra.pokusaji where igra_id = $1 group by 1', [put.igra]);
    t('pokušaje je upisao poslužitelj', JSON.stringify(Object.fromEntries(pk.map(x => [x.ishod, x.n]).sort())) === JSON.stringify({ isteklo: 2, nepoznato: 1, preskoceno: 1, tocno: 5 }), pk);
    r = await a.rpc('moji_dani', {}); t('moji_dani: zapis dana za vatrice i postignuća', r.d.svi.length === 1 && r.d.dani[0].podaci.km === km && r.d.dani[0].podaci.phase === 'end' && r.d.dani[0].podaci.res.length === 8 && r.d.dani[0].podaci.res[1].tries.length === 1, r.d);
    r = await a.rpc('moji_dani', { p_imam: { [danas]: km } }); t('moji_dani: već poznat dan se ne šalje ponovno', r.d.svi.length === 1 && r.d.dani.length === 0);

    console.log('\nDvostruki dnevni put i krivi dan');
    const [p1, p2] = await Promise.all([1, 2].map(() => a.rpc('put_dana', { p_dan: danas })));
    t('isti identitet, isti dan: ista igra', p1.d.igra === put.igra && p2.d.igra === put.igra);
    const b = await new Igrac(st).prijavi(), usp = await Promise.all(Array.from({ length: 6 }, () => b.rpc('put_dana', { p_dan: danas })));
    t('6 istodobnih prvih poziva: jedna igra', new Set(usp.map(x => x.d.igra)).size === 1 && (await jedan(`select count(*)::int n from igra.igre where igrac = $1`, [b.id])).n === 1, usp.map(x => x.status));
    for (const [n, d] of [['prekosutra', 2], ['prije 3 dana', -3]]) { r = await b.rpc('put_dana', { p_dan: new Date(Date.parse(danas) + d * 864e5).toISOString().slice(0, 10) }); t('dan koji nigdje nije današnji je odbijen: ' + n, r.status === 400); }

    console.log('\n„Misliš na X?”');
    const igraS = async () => { const x = await new Igrac(st).prijavi(), p = (await x.rpc('put_dana', { p_dan: danas })).d; for (const z of p.kategorije) { const u = await zaPitanje(z.id); await x.rpc('pocni_kategoriju', { p_igra: p.igra, p_kategorija: z.id }); if (u) return { x, g: p.igra, k: z.id, ...u }; await x.rpc('zavrsi_kategoriju', { p_igra: p.igra, p_kategorija: z.id }); } };
    let c = await igraS(); r = await c.x.odgovori(c.g, c.k, c.u);
    t('pitaj vraća samo ime jednog odgovora i oznaku', r.d.stanje === 'pitaj' && r.d.prijedlog === c.n && Object.keys(r.d).sort().join() === 'oznaka,prijedlog,stanje', r);
    const ozn = r.d.oznaka;
    r = await c.x.rpc('potvrdi_prijedlog', { p_igra: c.g, p_kategorija: c.k, p_unos: c.u + ' x', p_oznaka: ozn }); t('oznaka za drugi unos je odbijena', r.d.odbijeno === 'oznaka', r);
    const tudji = await new Igrac(st).prijavi(); const tp = (await tudji.rpc('put_dana', { p_dan: danas })).d; await tudji.rpc('pocni_kategoriju', { p_igra: tp.igra, p_kategorija: tp.kategorije[0].id });
    r = await tudji.rpc('potvrdi_prijedlog', { p_igra: tp.igra, p_kategorija: tp.kategorije[0].id, p_unos: c.u, p_oznaka: ozn }); t('oznaka iz druge igre je odbijena', r.d.odbijeno === 'oznaka', r);
    r = await c.x.rpc('potvrdi_prijedlog', { p_igra: c.g, p_kategorija: c.k, p_unos: c.u, p_oznaka: ozn }); t('Da s oznakom: točno', r.d.stanje === 'tocno' && r.d.rezultat.a === c.n, r);
    r = await c.x.rpc('potvrdi_prijedlog', { p_igra: c.g, p_kategorija: c.k, p_unos: c.u, p_oznaka: ozn }); t('ponovljena oznaka ne donosi ništa', r.d.odbijeno === 'gotovo', r);
    let pp = await jedan(`select unos, prijedlog, prihvacen, ishod from igra.pokusaji where igra_id = $1 and prijedlog is not null`, [c.g]); t('u bazi: prijedlog prihvaćen', pp && pp.prihvacen === true && pp.unos === c.u && pp.prijedlog === c.n, pp);
    c = await igraS(); r = await c.x.odgovori(c.g, c.k, c.u); const o2 = r.d.oznaka;
    r = await c.x.odgovori(c.g, c.k, c.u, true); t('Ne: presuđuje judge (nema)', r.d.stanje === 'nema', r);
    pp = await jedan(`select prihvacen, prijedlog from igra.pokusaji where igra_id = $1 and prijedlog is not null`, [c.g]); t('u bazi: prijedlog odbijen', pp && pp.prihvacen === false && pp.prijedlog === c.n, pp);
    r = await c.x.rpc('potvrdi_prijedlog', { p_igra: c.g, p_kategorija: c.k, p_unos: c.u, p_oznaka: o2 }); t('oznaka nakon Ne više ne vrijedi', r.d.odbijeno === 'oznaka', r);
    r = await c.x.odgovori(c.g, c.k, c.u); await db.query(`update igra.slanja set oznaka_at = now() - interval '41 seconds' where oznaka = $1`, [r.d.oznaka]);
    r = await c.x.rpc('potvrdi_prijedlog', { p_igra: c.g, p_kategorija: c.k, p_unos: c.u, p_oznaka: r.d.oznaka }); t('oznaka starija od 40 s ne vrijedi', r.d.odbijeno === 'oznaka', r);
    const aza = await new Igrac(st).prijavi(), av = (await aza.rpc('put_vjezbe', {})).d;
    await db.query(`delete from igra.igra_kategorije where igra_id = $1 and redni > 1`, [av.igra]); await db.query(`update igra.igra_kategorije set kategorija_id = 'oceviubibliji' where igra_id = $1`, [av.igra]); await aza.rpc('pocni_kategoriju', { p_igra: av.igra, p_kategorija: 'oceviubibliji' });
    r = await aza.odgovori(av.igra, 'oceviubibliji', 'Azarija'); t('ime nečeg drugog iz banke ne dobiva prijedlog (Azarija)', r.d.stanje === 'nema', r);

    console.log('\nOgraničenja');
    const d = await new Igrac(st).prijavi(), dp = (await d.rpc('put_dana', { p_dan: danas })).d, d0 = dp.kategorije[0].id; await d.rpc('pocni_kategoriju', { p_igra: dp.igra, p_kategorija: d0 });
    const L = []; for (let i = 0; i < 40; i++) L.push((await d.odgovori(dp.igra, d0, 'qwxqw' + String.fromCharCode(97 + i % 26, 97 + (i / 26 | 0)) + 'zvx')).d);
    t('40 slanja je primljeno', L.every(x => x.stanje === 'nema' || x.stanje === 'krivo'), L.find(x => !x.stanje));
    const tocan = (await odgovori(d0))[0].naziv; r = await d.odgovori(dp.igra, d0, tocan); t('41. slanje je odbijeno, i kad je točno', r.d.odbijeno === 'previse', r);
    r = await d.rpc('zavrsi_kategoriju', { p_igra: dp.igra, p_kategorija: d0 }); t('nakon 40 slanja kategorija se može završiti', r.d.stanje === 'preskoceno', r);
    const s = await new Igrac(st).prijavi(), sp = (await s.rpc('put_dana', { p_dan: danas })).d, s0 = sp.kategorije[0].id, so = (await odgovori(s0)); await s.rpc('pocni_kategoriju', { p_igra: sp.igra, p_kategorija: s0 });
    const ist = await Promise.all(so.slice(0, 8).map(x => s.odgovori(sp.igra, s0, x.naziv))), dob = ist.filter(x => x.d.stanje === 'tocno' && !x.d.odbijeno);
    t('8 točnih odgovora odjednom: broji se jedan, ostali ne otkrivaju presudu', dob.length === 1 && ist.filter(x => x.d.odbijeno === 'gotovo').every(x => x.d.rezultat.a === dob[0].d.rezultat.a), ist.map(x => x.d.odbijeno || x.d.stanje));
    const v = await new Igrac(st).prijavi(); let n = 0; for (; n < 20; n++) { r = await v.rpc('put_vjezbe', {}); if (r.status !== 200) break; }
    t('vježba: 12 na sat, 13. je odbijena', n === 12 && /12 puta/.test(r.d.message), { n, r });
    const uskoro = new Set((await q(`select kategorija_id k from igra.raspored where dan between igra.danas() - 1 and igra.danas() + 14`)).map(x => x.k)), uv = await q(`select kategorija_id k from igra.igra_kategorije x join igra.igre g on g.id = x.igra_id where g.igrac = $1`, [v.id]);
    t('vježba ne daje današnje ni skore kategorije', uv.length === 96 && !uv.some(x => uskoro.has(x.k)));

    console.log('\nOsvježavanje stranice usred pitanja');
    const e = await new Igrac(st).prijavi(), ep = (await e.rpc('put_dana', { p_dan: danas })).d, e0 = ep.kategorije[0].id; await e.rpc('pocni_kategoriju', { p_igra: ep.igra, p_kategorija: e0 }); await e.odgovori(ep.igra, e0, 'prvi pokušaj'); await uvrsti(ep.igra, 1, 12);
    r = await e.rpc('put_dana', { p_dan: danas }); t('vrijeme teče dalje, a pokušaji su tu', r.d.kategorije[0].stanje === 'traje' && r.d.kategorije[0].proslo >= 12 && r.d.kategorije[0].pokusaji[0].u === 'prvi pokušaj', r.d.kategorije[0]);
    r = await e.rpc('pocni_kategoriju', { p_igra: ep.igra, p_kategorija: e0 }); t('ponovni početak ne vraća vrijeme', r.d.proslo >= 12);

    console.log('\nNaknadno priznavanje');
    const f = await new Igrac(st).prijavi(), fp = (await f.rpc('put_dana', { p_dan: danas })).d, f0 = fp.kategorije[0].id; await f.rpc('pocni_kategoriju', { p_igra: fp.igra, p_kategorija: f0 });
    await f.odgovori(fp.igra, f0, 'Zubatac Probni'); await f.rpc('zavrsi_kategoriju', { p_igra: fp.igra, p_kategorija: f0 });
    t('prije promjene banke nitko ne čeka', (await f.rpc('naknadno_ceka', {})).d === false);
    await db.query(`insert into igra.odgovori (kategorija_id, redni, naziv, razina, uzorci, dodao, pronadjeno) values ($1, 900, 'Zubatac Probni', 2, 'zubat*', 'agent', igra.danas())`, [f0]);
    t('agent je dodao odgovor: red nije prazan', (await f.rpc('naknadno_ceka', {})).d === true);
    r = await b.zovi('/functions/v1/sudac', { radnja: 'naknadno' }); t('ponovna presuda (potaknuo ju je drugi igrač)', r.d.priznato === 1, r);
    r = await f.rpc('moja_priznanja', {}); const raz = (await jedan('select razine from igra.kategorije where id=$1', [f0])).razine, ok = Math.round((raz === 7 ? 30 : 54) * 1.3) + 100;
    t('igra dohvati priznate kilometre (+100 Istraživač)', r.d.length === 1 && r.d[0].plus === ok && r.d[0].ist === true, { r: r.d, ok });
    t('priznanje se javlja jednom', (await f.rpc('moja_priznanja', {})).d.length === 0 && (await f.rpc('naknadno_ceka', {})).d === false);
    r = await f.rpc('put_dana', { p_dan: danas }); t('kilometri dana su narasli na poslužitelju', r.d.km === ok && r.d.kategorije[0].rezultat.nk.prije === 0, r.d.km);

    console.log('\nProfil');
    const napravi = async (ig, nad) => { const x = (await ig.rpc('profil_novi', { p: { nadimak: nad } })).d; await ig.rpc('profil_povezi', { p: { kljuc: x.kljuc } }); return x; };
    const pr = await napravi(a, 'Probni igrač'); r = await a.rpc('profil_ja', { p: { kljuc: pr.kljuc } });
    t('dan je u profilu, izračunat iz igre', r.d.profil.danas === km && r.d.profil.vatrice === 1 && r.d.dani[0].podaci.srv === 1, r.d);
    r = await a.rpc('profil_dani_spremi', { p: { kljuc: pr.kljuc, dani: [{ dan: danas, km: 1200, tocnih: 8, pokusaja: 8 }] } }, { prijava: false });
    t('stara funkcija ne može prepisati dan s poslužitelja', (await jedan('select km from igra.profil_dani where profil_id = $1 and dan = $2', [pr.profil.id, danas])).km === km, r);
    const a2 = await new Igrac(st).prijavi(); await a2.rpc('profil_povezi', { p: { kljuc: pr.kljuc } }); r = await a2.rpc('put_dana', { p_dan: danas });
    t('drugi uređaj s istim profilom dobije isti dnevni put', r.d.igra === put.igra && r.d.gotovo, r.d.igra);
    await a2.rpc('profil_odvezi', {}); r = await a2.rpc('put_dana', { p_dan: danas }); t('nakon odjave profila to više nije njegova igra', r.d.igra !== put.igra);
    r = await b.rpc('profil_povezi', { p: { kljuc: 'AAAAA-BBBBB-CCCCC-DDDDD' } }); t('krivi ključ profila je odbijen', r.status === 400);

    console.log('\nPrijelaz sa stare inačice');
    const stari = '11111111-1111-4111-8111-111111111111', h = await new Igrac(st).prijavi(), jucer = (await jedan('select (igra.danas() - 1)::text d')).d, JK = (await jedan('select igra.dan_kategorije($1) k', [jucer])).k;
    for (const [i, id] of JK.entries()) { const o = (await odgovori(id))[0]; r = await h.rpc('zabiljezi', { p: { dan: jucer, nacin: 'dnevni', igra: stari, kategorija: id, pokusaji: i < 2 ? [{ u: 'krivo', i: 'nepoznato', s: 3 }, { u: o.naziv, i: 'tocno', o: o.naziv, r: 1, s: 10, km: 400 }] : [{ u: '', i: 'preskoceno' }] } }, { prijava: false }); }
    await h.rpc('zavrsi_put', { p: { dan: jucer, nacin: 'dnevni', igra: stari, km: 2000, tocnih: 8, pokusaja: 8 } }, { prijava: false });
    r = await h.rpc('preuzmi_stare_dane', { p_igre: [{ d: jucer, igra: stari }, { d: 'nije datum', igra: 'x' }] }); t('stari dan je preuzet, neispravan je preskočen', r.d.preuzeto === 1, r);
    r = await h.rpc('moji_dani', {}); const najv = Math.round(220 * 1.15) * 2; t('kilometri starog dana izračunati su ponovno, a ne preuzeti (2000)', r.d.dani[0].podaci.km > 0 && r.d.dani[0].podaci.km <= najv && r.d.dani[0].podaci.res[0].tries.length === 1, r.d.dani && r.d.dani[0].podaci.km);
    r = await b.rpc('preuzmi_stare_dane', { p_igre: [{ d: jucer, igra: stari }] }); t('isti stari dan ne može preuzeti drugi igrač', r.d.preuzeto === 0);
    const pol = '22222222-2222-4222-8222-222222222222', i1 = (await odgovori(K[0]))[0].naziv; await h.rpc('zabiljezi', { p: { dan: danas, nacin: 'dnevni', igra: pol, kategorija: K[0], pokusaji: [{ u: i1, i: 'tocno', o: i1, r: 1, s: 5, km: 1 }] } }, { prijava: false });
    r = await h.rpc('put_dana', { p_dan: danas, p_stara: pol }); t('dan započet starom inačicom nastavlja se na 2. kategoriji', r.d.kategorije[0].stanje === 'gotovo' && r.d.kategorije[1].stanje === 'ceka' && r.d.km > 0, r.d.kategorije && r.d.kategorije.map(x => x.stanje));
    // Ove dane stara inačica igra prije zaključavanja, a igrač ih preuzima tek poslije (vidi Preuzimanje nakon zaključavanja).
    const kasni = await new Igrac(st).prijavi(), kasni2 = await new Igrac(st).prijavi(), stari2 = randomUUID(), pol2 = randomUUID();
    for (const id of JK) { const o = (await odgovori(id))[0]; await kasni.rpc('zabiljezi', { p: { dan: jucer, nacin: 'dnevni', igra: stari2, kategorija: id, pokusaji: [{ u: o.naziv, i: 'tocno', o: o.naziv, r: 1, s: 10, km: 400 }] } }, { prijava: false }); }
    await kasni2.rpc('zabiljezi', { p: { dan: danas, nacin: 'dnevni', igra: pol2, kategorija: K[0], pokusaji: [{ u: i1, i: 'tocno', o: i1, r: 1, s: 5, km: 1 }] } }, { prijava: false });

    console.log('\nRed za agenta (za_provjeru)');
    const uRedu = async (k, u) => jedan('select igraca, igraca_svi, upisa from igra.za_provjeru where kategorija_id = $1 and unos_norm = igra.norm_unos($2)', [k, u]);
    /* Završeni dnevni putovi u prošlosti, izravno u bazu (za pravilo „barem 3 završena dnevna puta”). */
    const zavrseni = async (x, dani) => { for (const n of dani) await db.query(`insert into igra.igre (igrac, nacin, dan, km, zavrseno_at) values ($1, 'dnevni', igra.danas() - $2::int, 400, now())`, [x.id, n]); };
    const nepoznat = 'Zxqv Probnik', drugi = 'Zxqv Drugi Probnik', igraj = async (x, k, unosi) => { const p = (await x.rpc('put_dana', { p_dan: danas })).d; await x.rpc('pocni_kategoriju', { p_igra: p.igra, p_kategorija: k }); const s = []; for (const u of unosi) s.push((await x.odgovori(p.igra, k, u)).d.stanje); return s; };
    /* Vježba s kategorijom k (isti postupak kao gore za Azariju). */
    const vjezbaj = async (x, k, u) => { const v = (await x.rpc('put_vjezbe', {})).d; await db.query(`delete from igra.igra_kategorije where igra_id = $1 and redni > 1`, [v.igra]);
      await db.query(`update igra.igra_kategorije set kategorija_id = $2 where igra_id = $1`, [v.igra, k]); await x.rpc('pocni_kategoriju', { p_igra: v.igra, p_kategorija: k }); return (await x.odgovori(v.igra, k, u)).d.stanje; };
    const x1 = await new Igrac(st).prijavi(), x2 = await new Igrac(st).prijavi(), s1 = await igraj(x1, K[0], [nepoznat]), s2 = await igraj(x2, K[0], [nepoznat]), s3 = await vjezbaj(x1, K[0], 'zxqv  PROBNIK');
    let z = await uRedu(K[0], nepoznat); t('dvije svježe anonimne prijave se ne broje (#20): 0 igrača od 2, 3 upisa', z && z.igraca === 0 && z.igraca_svi === 2 && z.upisa === 3, { z, s1, s2, s3 });
    const pr1 = await napravi(x1, 'Probni Prvi'); await napravi(x2, 'Probni Drugi');
    z = await uRedu(K[0], nepoznat); t('dvije svježe prijave s profilom se ne broje: profil sam ne vrijedi ništa', z && z.igraca === 0 && z.igraca_svi === 2, z);
    const x1b = await new Igrac(st).prijavi(); await x1b.rpc('profil_povezi', { p: { kljuc: pr1.kljuc } });
    await zavrseni(x2, [10, 11, 12]); await zavrseni(x1, [10, 11]); await zavrseni(x1b, [12]);
    z = await uRedu(K[0], nepoznat); t('broje se: 3 dana na jednoj prijavi i profil s 3 dana na dva uređaja (2 + 1)', z && z.igraca === 2 && z.igraca_svi === 2, z);
    const treci = 'Zxqv Treci Probnik', x5 = await new Igrac(st).prijavi(); await zavrseni(x5, [20, 21]); await igraj(x5, K[0], [treci]);
    z = await uRedu(K[0], treci); t('2 završena dnevna puta nisu dovoljna', z && z.igraca === 0 && z.igraca_svi === 1, z);
    await zavrseni(x5, [22]); z = await uRedu(K[0], treci); t('a 3 jesu', z && z.igraca === 1, z);
    const x3 = await new Igrac(st).prijavi(), pr3 = await napravi(x3, 'Dva uređaja'), x4 = await new Igrac(st).prijavi(); await x4.rpc('profil_povezi', { p: { kljuc: pr3.kljuc } });
    await igraj(x3, K[0], [drugi]); await vjezbaj(x4, K[0], drugi); await zavrseni(x3, [30, 31]); await zavrseni(x4, [31]);
    z = await uRedu(K[0], drugi); t('isti dan na dva uređaja istog profila broji se jednom (2 dana: ne broji se)', z && z.igraca === 0 && z.igraca_svi === 1 && z.upisa === 2, z);
    await zavrseni(x4, [32]); z = await uRedu(K[0], drugi); t('isti profil na dva uređaja (dnevni put i vježba) s 3 dana je jedan igrač', z && z.igraca === 1 && z.igraca_svi === 1 && z.upisa === 2, z);
    await a.rpc('zabiljezi', { p: { dan: danas, nacin: 'dnevni', igra: randomUUID(), kategorija: K[2], pokusaji: [{ u: 'Stari Neprovjereni', i: 'nepoznato', s: 4 }] } }, { prijava: false });
    t('upisi starog tijeka i preuzetih starih dana nisu u redu', !(await uRedu(K[2], 'Stari Neprovjereni')) && !(await uRedu(JK[0], 'krivo')) && !(await uRedu(JK[1], 'krivo'))
      && !!(await jedan(`select 1 from igra.pokusaji where igra_id = $1 and unos = 'krivo' and ishod = 'nepoznato'`, [stari])));
    await db.query(`insert into igra.provjere (kategorija_id, unos, unos_norm, igraca, presuda, obrazlozenje, ceka) values ($1, $2, igra.norm_unos($2), 2, 'tocno', 'Probno.', true)`, [K[0], nepoznat]);
    const ck = await jedan('select igraca_tada, igraca_sada, igraca_sada_svi from igra.provjere_ceka where kategorija_id = $1 and unos = $2', [K[0], nepoznat]);
    t('odluka koja čeka autora: u provjere_ceka s brojem igrača, a iz reda je izašla', ck && ck.igraca_sada === 2 && ck.igraca_sada_svi === 2 && !(await uRedu(K[0], nepoznat)), ck);
    await db.query(`insert into igra.provjere (kategorija_id, unos, unos_norm, igraca, presuda, obrazlozenje, ceka) values ($1, $2, igra.norm_unos($2), 1, 'tocno', 'Probno.', true)`, [K[0], treci]);
    await db.query(`insert into igra.provjere (kategorija_id, unos, unos_norm, igraca, presuda, obrazlozenje) values ($1, 'Stari Neprovjereni', igra.norm_unos('Stari Neprovjereni'), 1, 'varijanta', 'Probno.')`, [K[2]]);
    const sum = await q(`select unos, stari_bez_igre, stari_preuzeto from igra.sumnjive_odluke where kategorija_id = any ($1)`, [[K[0], K[2]]]);
    t('sumnjive odluke: samo unos iz starog tijeka, ne unos s poslužitelja', sum.length === 1 && sum[0].unos === 'Stari Neprovjereni' && sum[0].stari_bez_igre === '1', sum);

    console.log('\nRevizija 17. 12. 2026. (priprema za pogon)');
    {
      const u = await new Igrac(st).prijavi(), up = (await u.rpc('put_dana', { p_dan: danas })).d, U = up.kategorije.map(x => x.id);
      for (let i = 0; i < 8; i++) {
        await u.rpc('pocni_kategoriju', { p_igra: up.igra, p_kategorija: U[i] });
        if (i === 0) await u.odgovori(up.igra, U[0], (await odgovori(U[0]))[0].naziv);
        else await u.rpc('zavrsi_kategoriju', { p_igra: up.igra, p_kategorija: U[i] });
      }
      let x = await u.rpc('rezultat_kategorije', { p_igra: up.igra, p_kategorija: U[0] }); t('B1: današnji gotov put ima popis odgovora', x.status === 200 && x.d.odgovori.length > 0, x);
      x = await u.rpc('zavrsi_kategoriju', { p_igra: up.igra, p_kategorija: U[1] }); t('B1: današnja preskočena kategorija ima primjere', x.status === 200 && x.d.primjeri.length > 0, x);
      x = await u.rpc('statistika_puta', { p_igra: up.igra }); t('B1: današnja statistika ima najčešći odgovor', x.status === 200 && !!x.d.kategorije[0].cesto, x.d && x.d.kategorije && x.d.kategorije[0]);
      await db.query(`update igra.igre set dan = dan + 1 where id = $1`, [up.igra]);   // isti put, ali za dan koji u Hrvatskoj još nije počeo
      x = await u.rpc('rezultat_kategorije', { p_igra: up.igra, p_kategorija: U[0] }); t('B1: dan ispred hrvatskog nema popisa odgovora', x.status === 400 && x.d.hint === 'unaprijed', x);
      x = await u.rpc('zavrsi_kategoriju', { p_igra: up.igra, p_kategorija: U[1] }); t('B1: ni primjera', x.status === 200 && x.d.stanje === 'preskoceno' && !('primjeri' in x.d), x);
      x = await u.rpc('statistika_puta', { p_igra: up.igra }); t('B1: ni najčešćeg odgovora', x.status === 200 && x.d.kategorije.every(k => !('cesto' in k) && !('cesto_pct' in k)), x.d && x.d.kategorije && x.d.kategorije[0]);

      x = await new Igrac(st).zovi('/rest/v1/rpc/statistika_dana', { p_dan: danas }, { prijava: false }); t('C2: statistika_dana bez prijave je zatvorena', x.status === 401, x);
      x = await u.rpc('statistika_dana', { p_dan: danas }); t('C2: i s prijavom', x.status === 403, x);

      const v = await new Igrac(st).prijavi(), nov = async n => (await v.rpc('profil_novi', { p: { nadimak: n } }));
      const p1 = await nov('Limit Jedan'), s3 = [p1.status, (await nov('Limit Dva')).status, (await nov('Limit Tri')).status], p4 = await nov('Limit Četiri');
      t('C3: s prijavom najviše 3 profila na dan', s3.join() === '200,200,200' && p4.status === 400 && p4.d.hint === 'ogranicenje', { s3, p4 });
      x = await new Igrac(st).zovi('/rest/v1/rpc/profil_novi', { p: { nadimak: 'Bez Prijave' } }, { prijava: false }); t('C3: bez prijave profil se ne može napraviti', x.status === 401, x);
      x = await new Igrac(st).zovi('/rest/v1/rpc/profil_po_kodu', { p: { kod: p1.d.profil.kod } }, { prijava: false }); t('C5: bez prijave nema traženja po kodu', x.status === 401, x);
      const w = await new Igrac(st).prijavi(), wp = (await w.rpc('profil_novi', { p: { nadimak: 'Kodovi Probni' } })).d;
      x = await w.rpc('profil_po_kodu', { p: { kod: p1.d.profil.kod } }); t('C5: s prijavom se profil nađe po kodu', x.status === 200 && x.d.nadimak === 'Limit Jedan', x);
      x = await w.rpc('prati', { p: { kljuc: wp.kljuc, kod: 'ZZZZZZ' } }); t('C5: krivi kod pri praćenju vraća nema (bez greške, da se broji)', x.status === 200 && x.d.nema === true, x);
      const s30 = []; for (let i = 0; i < 28; i++) s30.push((await w.rpc('profil_po_kodu', { p: { kod: 'Q' + String(i).padStart(5, '0') } })).status);
      x = await w.rpc('profil_po_kodu', { p: { kod: 'QQQQQQ' } });
      t('C5: 30 traženja po kodu na sat, i promašaji (31. je odbijen)', s30.every(s => s === 200) && x.status === 400 && x.d.hint === 'ogranicenje', { s30, x });
      x = await w.rpc('prati', { p: { kljuc: wp.kljuc, kod: p1.d.profil.kod } }); t('C5: i praćenje kodom je u istom ograničenju', x.status === 400 && x.d.hint === 'ogranicenje', x);

      const nad = async n => { try { await db.query('select igra.provjeri_nadimak($1)', [n]); return true; } catch (e) { return false; } };
      const zabranjeni = ['Sotona666', 'Antikrist', 'IsusLazac', 'Bog je mrtav', 'Papa je glup', 'Za dom spremni', 'kuraac', 'Admin1', 'Isus123', 'Lucifer', 'KristinaSotona', 'Moderator_7'];
      const dopusteni = ['Nazif', 'Nazim', 'Kristina', 'Kristijan', 'Bogdan', 'Marija', 'Ivan Pavao', 'Mali hodočasnik', 'Vjera', 'Svetlana', 'Petar Krešimir', 'Anna'];
      const pz = []; for (const n of zabranjeni) if (await nad(n)) pz.push(n);
      const pd = []; for (const n of dopusteni) if (!(await nad(n))) pd.push(n);
      t('C4: ruganje vjeri, mržnja i službena imena su odbijeni', pz.length === 0, pz);
      t('C4: prava imena prolaze (Nazif, Kristina, Bogdan…)', pd.length === 0, pd);

      const z0 = (await jedan(`select vrijednost #>> '{}' z from igra.postavke where kljuc = 'naknadno_zauzeto_do'`)).z;
      x = (await jedan('select public.sudac_naknadno_red(200) r')).r;
      t('E3: prazan red naknadnog priznavanja ne zauzima oznaku', Array.isArray(x) && x.length === 0 && (await jedan(`select vrijednost #>> '{}' z from igra.postavke where kljuc = 'naknadno_zauzeto_do'`)).z === z0, x);
    }

    console.log('\nPrava');
    const prava = await q(`select p.proname, has_function_privilege('anon', p.oid, 'execute') an, has_function_privilege('authenticated', p.oid, 'execute') au, p.prosecdef, p.proconfig from pg_proc p where p.pronamespace = 'public'::regnamespace order by 1`);
    const N = ['put_dana', 'put_vjezbe', 'pocni_kategoriju', 'posalji_unos', 'potvrdi_prijedlog', 'zavrsi_kategoriju', 'rezultat_kategorije', 'moji_dani', 'preuzmi_stare_dane', 'moja_priznanja', 'naknadno_ceka', 'profil_povezi', 'profil_odvezi'];
    t('nove funkcije igre: samo authenticated', N.every(f => { const x = prava.find(y => y.proname === f); return x && x.au && !x.an; }));
    t('funkcije suca: ni anon ni authenticated', prava.filter(x => x.proname.startsWith('sudac_')).length === 6 && prava.filter(x => x.proname.startsWith('sudac_')).every(x => !x.an && !x.au));
    t('sve javne funkcije: security definer i prazan search_path', prava.every(x => x.prosecdef && (x.proconfig || []).some(y => /^search_path=("")?$/.test(y))), prava.filter(x => !x.prosecdef || !(x.proconfig || []).some(y => /^search_path=("")?$/.test(y))).map(x => [x.proname, x.proconfig]));
    const tab = await q(`select c.relname, c.relrowsecurity r, (select count(*)::int from pg_policy p where p.polrelid = c.oid) p, has_table_privilege('anon', c.oid, 'select,insert,update,delete') or has_table_privilege('authenticated', c.oid, 'select,insert,update,delete') x from pg_class c where c.relnamespace = 'igra'::regnamespace and c.relkind = 'r'`);
    t('sve tablice: RLS uključen, bez politika, bez prava za anon i authenticated', tab.every(x => x.r && x.p === 0 && !x.x), tab.filter(x => !x.r || x.p || x.x));
    t('igra.odgovori_arhiv (B1) je među tim tablicama', tab.some(x => x.relname === 'odgovori_arhiv'));
    r = await a.rpc('sudac_kategorija', { p_id: K[3] }); t('igrač ne može zvati sudac_kategorija', r.status === 403, r);
    const pog = await q(`select c.relname, has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select') or has_table_privilege('service_role', c.oid, 'select') x from pg_class c where c.relnamespace = 'igra'::regnamespace and c.relname in ('za_provjeru', 'provjere_ceka', 'sumnjive_odluke')`);
    t('red za agenta, odluke koje čekaju i sumnjive odluke: nedostupni izvana', pog.length === 3 && pog.every(x => !x.x), pog);
    const brj = await jedan(`select has_function_privilege('anon', 'igra.igrac_se_broji(uuid)', 'execute') or has_function_privilege('authenticated', 'igra.igrac_se_broji(uuid)', 'execute') x`);
    t('igra.igrac_se_broji: nedostupna izvana', !brj.x);

    console.log('\nZaključavanje starog tijeka');
    await zakljucaj(db);
    for (const [f, ar] of [['dnevni_put', { p_dan: danas }], ['nova_vjezba', {}], ['vjezba', {}], ['kategorije_po_id', { p_ids: [K[0]] }], ['zabiljezi', { p: {} }], ['zavrsi_put', { p: {} }], ['naknadni_km', { p: {} }], ['profil_dani_spremi', { p: {} }]]) { r = await a.rpc(f, ar, { prijava: false }); const r2 = await a.rpc(f, ar); t('odbijeno: ' + f, r.status === 401 && r2.status === 403, [r.status, r2.status]); }
    r = await a.rpc('put_dana', { p_dan: danas }); t('novi tijek radi dalje', r.status === 200);
    r = await a.rpc('profil_ja', { p: { kljuc: pr.kljuc } }); t('profil radi dalje', r.status === 200);
    r = await a.rpc('javna_banka', {}, { prijava: false }); const bud = new Set((await q('select kategorija_id k from igra.raspored where dan >= igra.danas() - 1')).map(x => x.k)); t(`javna banka: ${r.d.length} odigranih kategorija, nijedna s rasporeda`, r.d.length > 0 && r.d.every(x => !bud.has(x.id)));

    console.log('\nPreuzimanje nakon zaključavanja');
    const zak = await jedan(`select (select vrijednost #>> '{}' from igra.postavke where kljuc = 'preuzimanje_do') d, (select vrijednost #>> '{}' from igra.postavke where kljuc = 'stari_tijek_zakljucan') z`);
    t('preuzimanje_do je trenutak zaključavanja', zak.d && zak.d === zak.z, zak);
    r = await kasni.rpc('preuzmi_stare_dane', { p_igre: [{ d: jucer, igra: stari2 }] });
    t('dan koji je stara inačica odigrala prije zaključavanja i dalje se preuzima', r.d.preuzeto === 1 && ((await jedan('select izvor from igra.igre where id = $1', [stari2])) || {}).izvor === 'preuzeto', r);
    r = await kasni2.rpc('put_dana', { p_dan: danas, p_stara: pol2 }); t('dan započet starom inačicom prije zaključavanja nastavlja se', r.d.igra === pol2 && r.d.kategorije[0].stanje === 'gotovo' && r.d.km > 0, r.d.igra);
    /* Izmišljeni „točni” pokušaji upisani izravno u bazu, sa zadanim vremenom upisa (kad je prazno: sada, nakon zaključavanja). */
    const izmisli = async (dan, kad) => { const id = randomUUID(); for (const k of (await jedan('select igra.dan_kategorije($1) k', [dan])).k) { const o = (await odgovori(k))[0];
      await db.query(`insert into igra.pokusaji (dan, nacin, igra_id, kategorija_id, redni, unos, ishod, odgovor, razina, sekunde, km, created_at) values ($1, 'dnevni', $2, $3, 1, $4, 'tocno', $4, $5, 1, 400, coalesce($6::timestamptz, now()))`, [dan, id, k, o.naziv, o.razina, kad]); } return id; };
    const n1 = await new Igrac(st).prijavi(), lz = await izmisli(danas, null);
    r = await n1.rpc('preuzmi_stare_dane', { p_igre: [{ d: danas, igra: lz }] }); t('pokušaji upisani nakon zaključavanja se ne preuzimaju', r.d.preuzeto === 0 && !(await jedan('select 1 from igra.igre where id = $1', [lz])), r);
    r = await n1.rpc('put_dana', { p_dan: danas, p_stara: lz }); t('ni kroz put_dana(p_stara)', r.d.igra !== lz && r.d.km === 0, r.d.igra);
    const prije = (await jedan(`select ((vrijednost #>> '{}')::timestamptz - interval '1 minute')::text k from igra.postavke where kljuc = 'preuzimanje_do'`)).k;
    const sutra = (await jedan('select (igra.danas() + 1)::text d')).d, lz2 = await izmisli(sutra, prije), n2 = await new Igrac(st).prijavi();
    r = await n2.rpc('preuzmi_stare_dane', { p_igre: [{ d: sutra, igra: lz2 }] }); t('dan nakon dana zaključavanja se ne preuzima, ni s ranijim upisima', r.d.preuzeto === 0, r);
    const lz3 = await izmisli(jucer, prije), n3 = await new Igrac(st).prijavi(), post = await jedan(`delete from igra.postavke where kljuc = 'preuzimanje_do' returning kljuc, vrijednost, opis`);
    r = await n3.rpc('preuzmi_stare_dane', { p_igre: [{ d: jucer, igra: lz3 }] }); t('bez postavke preuzimanje_do nema preuzimanja', r.d.preuzeto === 0, r);
    await db.query('insert into igra.postavke (kljuc, vrijednost, opis) values ($1, $2::jsonb, $3)', [post.kljuc, JSON.stringify(post.vrijednost), post.opis]);
    r = await n3.rpc('preuzmi_stare_dane', { p_igre: [{ d: jucer, igra: lz3 }] }); t('s postavkom se isti upisi od prije zaključavanja preuzimaju (granica je trenutak zaključavanja)', r.d.preuzeto === 1, r);
    void spavaj; void rpc;
  } catch (e) { palo.push('iznimka: ' + e.message); console.error(e); }
  await st.ugasi();
  console.log(`\nProšlo ${proslo}, palo ${palo.length}${palo.length ? ': ' + palo.join(' | ') : ''}`);
  process.exit(palo.length ? 1 : 0);
})();
