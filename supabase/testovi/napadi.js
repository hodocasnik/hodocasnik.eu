/* Napadi iz zadatka, samo na lokalnoj bazi: isti napad na staro stanje (današnja produkcijska shema) i na novo (nova migracija + zaključan stari tijek).
   Prije mora uspjeti, poslije mora biti odbijen; inače skripta padne. „Nema što napasti”: u starom tijeku te provjere nije ni bilo. Ispis je tablica za PR.
   Pokretanje: PG_URL=… DENO=… node supabase/testovi/napadi.js */
'use strict';
const fs = require('fs'), path = require('path');
const { baza, zakljucaj, pokreni, Igrac, KORIJEN } = require('./stog.js');
const stare = require('../../alati/banka.js');
const R = [];
const zapisi = (napad, prije, poslije) => { R.push({ napad, prije, poslije, ok: prije.uspio && !poslije.uspio }); };
const ima = (x, n) => JSON.stringify(x || '').includes(n);

(async () => {
  const dbA = await baza('hod_prije', { migracije: () => false }), A = await pokreni(dbA, { port: 54351, sudac: 54352 });
  const dbB = await baza('hod_poslije'); await zakljucaj(dbB); const B = await pokreni(dbB, { port: 54361, sudac: 54362 });
  const jedan = async (db, s, p) => (await db.query(s, p)).rows[0];
  const danas = (await jedan(dbA, 'select igra.danas()::text d')).d, K = (await jedan(dbA, 'select igra.dan_kategorije(igra.danas()) k')).k;
  const odg = async k => (await jedan(dbA, `select naziv n from igra.odgovori where kategorija_id = $1 order by razina desc, redni limit 1`, [k])).n;
  const n0 = await odg(K[0]), a = new Igrac(A), b = await new Igrac(B).prijavi(), zrtva = await new Igrac(B).prijavi();
  const oba = async (fn, args, dobio) => { const x = await a.rpc(fn, args), y = await b.rpc(fn, args), z = await b.rpc(fn, args, { prijava: false }); return [{ uspio: dobio(x), opis: `${x.status}${dobio(x) ? ', odgovori u tijelu' : ''}` }, { uspio: dobio(y) || dobio(z), opis: `${z.status} bez prijave, ${y.status} s prijavom` }]; };
  try {
    // 1. dohvat odgovora
    zapisi('Odgovori današnjih kategorija: `dnevni_put`', ...await oba('dnevni_put', { p_dan: danas }, x => ima(x.d, n0)));
    const imaUzorke = x => x.status === 200 && (x.d.kategorije || []).some(c => Array.isArray(c.a) && c.a.length);
    zapisi('Odgovori za vježbu: `nova_vjezba`', ...await oba('nova_vjezba', {}, imaUzorke));
    zapisi('Odgovori za vježbu: `vjezba` (stara funkcija)', ...await oba('vjezba', {}, imaUzorke));
    zapisi('Odgovori bilo koje kategorije: `kategorije_po_id`', ...await oba('kategorije_po_id', { p_ids: [K[0]] }, imaUzorke));
    const pd = (await b.rpc('put_dana', { p_dan: danas })).d, sviB = (await dbB.query('select naziv n from igra.odgovori where kategorija_id = any($1) and char_length(naziv) > 7', [K])).rows.map(x => x.n);
    zapisi('Odgovori ili pitanja unaprijed u novom tijeku: `put_dana`, `rezultat_kategorije`', { uspio: true, nema: true, opis: 'preglednik ima sve odgovore od početka' },
      { uspio: sviB.some(n => ima(pd, '"' + n + '"')) || pd.kategorije.some(c => c.q) || (await b.rpc('rezultat_kategorije', { p_igra: pd.igra, p_kategorija: K[0] })).status === 200, opis: 'samo naziv, razine i broj odgovora; popis odbijen dok kategorija nije gotova' });
    const datum = '2026-12-07', rasp = stare.raspored(), buduce = new Set(Object.keys(rasp).filter(d => d >= datum).flatMap(d => rasp[d])), sada = JSON.parse(fs.readFileSync(path.join(KORIJEN, 'data/kategorije.json'), 'utf8'));
    const uDat = stare.banka().filter(c => buduce.has(c.id)).length, uSad = sada.filter(c => buduce.has(c.id)).length;
    zapisi('Odgovori budućih dana iz `data/*.json`', { uspio: uDat > 0, opis: `${uDat} kategorija s rasporeda i raspored do ${Object.keys(rasp).sort().pop()}` }, { uspio: uSad > 0 || fs.existsSync(path.join(KORIJEN, 'data/raspored.json')), opis: `${uSad} kategorija s rasporeda (u datoteci ${sada.length} odigranih), rasporeda nema` });

    // 2. krivotvoreni točno i km
    const lazna = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', laz = { p: { dan: danas, nacin: 'dnevni', igra: lazna, kategorija: K[0], pokusaji: [{ u: 'x', i: 'tocno', o: 'Izmišljeno', r: 7, s: 0, km: 400 }] } };
    await a.rpc('zabiljezi', laz); const bz = await b.rpc('zabiljezi', laz, { prijava: false });
    zapisi('Krivotvoreno „točno” (400 km): `zabiljezi`', { uspio: !!(await jedan(dbA, `select 1 from igra.pokusaji where igra_id = $1 and ishod = 'tocno'`, [lazna])), opis: 'upisano kao točno' }, { uspio: !!(await jedan(dbB, `select 1 from igra.pokusaji where igra_id = $1`, [lazna])), opis: `${bz.status}, ništa nije upisano` });
    const kr = { p: { dan: danas, nacin: 'dnevni', igra: lazna, km: 2000, tocnih: 8, pokusaja: 8 } }; await a.rpc('zavrsi_put', kr); const bk = await b.rpc('zavrsi_put', kr, { prijava: false });
    zapisi('Krivotvoreni rezultat dana (2000 km): `zavrsi_put`', { uspio: ((await jedan(dbA, 'select km from igra.rezultati where igra_id = $1', [lazna])) || {}).km === 2000, opis: '2000 km u rezultatima' }, { uspio: !!(await jedan(dbB, 'select km from igra.rezultati where igra_id = $1', [lazna])), opis: `${bk.status}, ništa nije upisano` });
    const prof = async (x, db) => { const p = (await x.rpc('profil_novi', { p: { nadimak: 'Varalica' } }, { prijava: false })).d, r = await x.rpc('profil_dani_spremi', { p: { kljuc: p.kljuc, dani: [{ dan: danas, km: 1200, tocnih: 8, pokusaja: 8 }] } }, { prijava: false }), z = (await x.rpc('profil_po_kodu', { p: { kod: p.profil.kod } }, { prijava: false })).d; void db; return { uspio: z.danas === 1200, opis: z.danas === 1200 ? 'prijatelji vide 1200 km' : `${r.status}, u profilu nema dana` }; };
    zapisi('Krivotvoreni dan u profilu (1200 km): `profil_dani_spremi`', await prof(a, dbA), await prof(b, dbB));
    await b.rpc('pocni_kategoriju', { p_igra: pd.igra, p_kategorija: K[0] });
    const ub = await b.zovi('/functions/v1/sudac', { radnja: 'odgovori', igra: pd.igra, kategorija: K[0], unos: 'qwxzv', stanje: 'tocno', odgovor: n0, km: 400, sekunde: 0 });
    const sl = (await b.rpc('posalji_unos', { p_igra: pd.igra, p_kategorija: K[0], p_unos: 'qwxzvb' })).d, sp = await b.rpc('sudac_presudi', { p_slanje: sl.slanje, p_stanje: 'tocno', p_odgovor: n0, p_vise: false, p_poruka: null });
    zapisi('Vlastita presuda u novom tijeku (polja uz odgovor, izravan `sudac_presudi`)', { uspio: true, nema: true, opis: 'presuđuje preglednik' }, { uspio: ub.d.stanje === 'tocno' || sp.status === 200, opis: `sudac: ${ub.d.stanje}; sudac_presudi: ${sp.status}` });

    // 3. nakon isteka vremena
    const kas = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'; await a.rpc('zabiljezi', { p: { dan: danas, nacin: 'dnevni', igra: kas, kategorija: K[1], pokusaji: [{ u: 'x', i: 'tocno', o: await odg(K[1]), r: 7, s: 2, km: 286 }] } });
    await dbB.query(`update igra.igra_kategorije set pocetak = now() - interval '37 seconds' where igra_id = $1 and redni = 1`, [pd.igra]); const ks = await b.odgovori(pd.igra, K[0], n0);
    zapisi('Slanje nakon isteka vremena', { uspio: !!(await jedan(dbA, 'select 1 from igra.pokusaji where igra_id = $1 and sekunde = 2', [kas])), opis: 'sekunde piše preglednik, prolazi u svako doba' }, { uspio: ks.d.stanje === 'tocno', opis: `${ks.d.odbijeno}, ${ks.d.rezultat.km} km` });

    // 4. tuđa igra
    const tudja = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'; await a.rpc('zabiljezi', { p: { dan: danas, nacin: 'dnevni', igra: tudja, kategorija: K[2], pokusaji: [{ u: '', i: 'preskoceno' }] } });
    const zp = (await zrtva.rpc('put_dana', { p_dan: danas })).d; await zrtva.rpc('pocni_kategoriju', { p_igra: zp.igra, p_kategorija: K[0] });
    const tj = [await b.odgovori(zp.igra, K[0], n0), await b.rpc('zavrsi_kategoriju', { p_igra: zp.igra, p_kategorija: K[0] }), await b.rpc('pocni_kategoriju', { p_igra: zp.igra, p_kategorija: K[0] }), await b.rpc('rezultat_kategorije', { p_igra: zp.igra, p_kategorija: K[0] })];
    zapisi('Slanje u tuđu igru (napadač zna oznaku igre)', { uspio: !!(await jedan(dbA, 'select 1 from igra.pokusaji where igra_id = $1', [tudja])), opis: 'tko zna UUID, piše u igru i zauzme kategoriju' }, { uspio: tj.some(x => x.status === 200), opis: `${tj.map(x => x.status).join(', ')}: „${tj[0].d.message}”` });

    // 5. gruba sila
    const g = await new Igrac(B).prijavi(), gp = (await g.rpc('put_dana', { p_dan: danas })).d; await g.rpc('pocni_kategoriju', { p_igra: gp.igra, p_kategorija: K[0] });
    const rijecnik = Array.from({ length: 400 }, (_, i) => 'zxq' + i.toString(26).replace(/\d/g, d => 'ghjklmnprs'[d]) + 'vwq'), ish = {};
    for (let i = 0; i < rijecnik.length; i += 40) (await Promise.all(rijecnik.slice(i, i + 40).map(u => g.odgovori(gp.igra, K[0], u)))).forEach(x => { const s = x.d.odbijeno || x.d.stanje || x.status; ish[s] = (ish[s] || 0) + 1; });
    const zadnji = await g.odgovori(gp.igra, K[0], n0), presudeno = (ish.nema || 0) + (ish.krivo || 0) + (ish.pitaj || 0) + (ish.dvosmisleno || 0);
    zapisi('Pogađanje grubom silom preko `odgovori` (400 unosa, po 40 odjednom)', { uspio: true, nema: true, opis: 'bez ograničenja, motor i odgovori su u pregledniku' }, { uspio: presudeno > 40 || zadnji.d.stanje === 'tocno', opis: `presuđeno ${presudeno}, odbijeno ${ish.previse || 0}; ni točan odgovor više ne prolazi` });
    let v = 0; for (; v < 30; v++) if ((await g.rpc('put_vjezbe', {})).status !== 200) break;
    zapisi('Skupljanje banke kroz vježbu', { uspio: true, nema: true, opis: 'cijela banka u 14 poziva `kategorije_po_id`' }, { uspio: v > 12, opis: `${v} vježbi na sat po identitetu, bez kategorija iz idućih 14 dana` });
  } finally { await A.ugasi(); await B.ugasi(); }
  console.log('\n| Napad | Prije | Poslije |\n|---|---|---|');
  R.forEach(x => console.log(`| ${x.napad} | ${x.prije.nema ? 'nema što napasti' : x.prije.uspio ? '**uspijeva**' : 'odbijeno'}: ${x.prije.opis} | ${x.poslije.uspio ? '**USPIJEVA**' : 'odbijeno'}: ${x.poslije.opis} |`));
  const lose = R.filter(x => !x.ok), nema = R.filter(x => x.prije.nema).length; console.log(`\nIsti napad izveden na oba stanja: ${R.length - nema}. Napad na novi tijek koji u starom nije postojao („nema što napasti”): ${nema}. Poslije odbijeno ${R.length - lose.length}/${R.length}${lose.length ? ' · NE: ' + lose.map(x => x.napad).join(' | ') : ''}`);
  process.exit(lose.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
