/* Testovi rezultata dana: statistika današnjih hodočasnika, poruke i ocjena. Ne treba Deno: putovi se završe izravno u bazi.
   Pokretanje: PG_URL=… node supabase/testovi/rezultat.js */
'use strict';
const { baza, rpc } = require('./stog.js');
let proslo = 0; const palo = [];
const t = (ime, ok, d) => { if (ok) { proslo++; console.log('  DA ', ime); } else { palo.push(ime); console.log('  NE ', ime, d === undefined ? '' : JSON.stringify(d).slice(0, 500)); } };

(async () => {
  const db = await baza('hod_rezultat');
  const q = async (s, p) => (await db.query(s, p)).rows, jedan = async (s, p) => (await q(s, p))[0];
  const danas = (await jedan('select igra.danas()::text d')).d;
  const novi = async () => (await jedan('insert into auth.users default values returning id')).id;
  const zovi = (id, fn, a) => rpc(db, fn, a, 'authenticated', id);
  /* Dnevni put kojemu su sve kategorije gotove: km po kategoriji (0 = preskočeno), odgovor je prvi odgovor razine 1. */
  async function put(id, kmovi, nacin = 'dnevni') {
    const [s, d] = nacin === 'dnevni' ? await zovi(id, 'put_dana', { p_dan: danas }) : await zovi(id, 'put_vjezbe', { p_izbjegni: [] });
    if (s !== 200) throw new Error(JSON.stringify(d));
    for (let r = 1; r <= 8; r++) {
      const km = kmovi[r - 1] || 0;
      await db.query(`update igra.igra_kategorije x set pocetak = now() - interval '10 seconds', kraj = now(), ishod = $3, km = $4::int,
          odgovor = case when $4::int > 0 then (select naziv from igra.odgovori o where o.kategorija_id = x.kategorija_id order by razina, redni limit 1) end,
          razina = case when $4::int > 0 then 1 end, vozilo = case when $4::int > 0 then 'walk' end
        where igra_id = $1 and redni = $2`, [d.igra, r, km > 0 ? 'tocno' : 'preskoceno', km]);
    }
    await db.query('select igra.zbroji($1)', [d.igra]);
    return d.igra;
  }
  try {
    console.log('\nStatistika dana');
    const ja = await novi(), drugi = await Promise.all([1, 2, 3, 4].map(novi));
    const [s0, d0] = await zovi(ja, 'put_dana', { p_dan: danas });
    let [s, d] = await zovi(ja, 'statistika_puta', { p_igra: d0.igra });
    t('nezavršen put nema statistiku', s === 400 && d.hint === 'gotovo', d);
    for (let r = 1; r <= 8; r++) await db.query(`update igra.igra_kategorije set pocetak = now(), kraj = now(), ishod = 'preskoceno' where igra_id = $1 and redni = $2`, [d0.igra, r]);
    await db.query(`update igra.igra_kategorije x set ishod = 'tocno', km = 300, razina = 1, vozilo = 'walk',
      odgovor = (select naziv from igra.odgovori o where o.kategorija_id = x.kategorija_id order by razina, redni limit 1) where igra_id = $1 and redni = 1`, [d0.igra]);
    await db.query(`update igra.igra_kategorije x set ishod = 'tocno', km = 300, razina = 1, vozilo = 'walk',
      odgovor = (select naziv from igra.odgovori o where o.kategorija_id = x.kategorija_id order by razina, redni limit 1) where igra_id = $1 and redni = 2`, [d0.igra]);
    await db.query('select igra.zbroji($1)', [d0.igra]);
    [s, d] = await zovi(ja, 'statistika_puta', { p_igra: d0.igra });
    t('sam na putu: n = 1, nema usporedbe tko je bolji', s === 200 && d.n === 1 && !('bolji_od' in d) && d.km === 600 && d.hist.length === 24 && d.hist[12] === 1, d);
    await put(drugi[0], [100, 100]); await put(drugi[1], [300, 300, 300, 300]); await put(drugi[2], [50]);
    await put(drugi[3], [300, 300]);   // isto kao ja
    const [, otvorio] = await zovi(await novi(), 'put_dana', { p_dan: danas });   // samo otvorio igru: ne broji se
    const tek = await novi(), [, krenuo] = await zovi(tek, 'put_dana', { p_dan: danas });
    await zovi(tek, 'pocni_kategoriju', { p_igra: krenuo.igra, p_kategorija: krenuo.kategorije[0].id });   // krenuo, nije završio
    [s, d] = await zovi(ja, 'statistika_puta', { p_igra: d0.igra });
    t('pet hodočasnika, bez „bolji od”', d.n === 5 && !('bolji_od' in d) && !('isto' in d), d);
    t('na putu: samo onaj koji je krenuo, a nije završio', d.na_putu === 1 && otvorio.igra, d.na_putu);
    t('ukupno km svih putova', d.ukupno === 600 + 200 + 1200 + 50 + 600, d.ukupno);
    t('bez postaja nema postaja', d.postaje === null, d.postaje);
    { const [, p1] = await zovi(ja, 'statistika_puta', { p_igra: d0.igra, p_postaje: [0, 100, 600, 1000] });
      t('po postajama: 50 | 200 | 600, 600 | 1200', JSON.stringify(p1.postaje) === '[1,1,2,1]', p1.postaje);
      const [s2, p2] = await zovi(ja, 'statistika_puta', { p_igra: d0.igra, p_postaje: [0, 600, 100] });
      t('postaje moraju biti uzlazno', s2 === 400 && p2.hint === 'postaje', p2); }
    t('histogram po 50 km, 1200 u zadnjem stupcu', d.hist.reduce((a, b) => a + b, 0) === 5 && d.hist[23] === 1 && d.hist[1] === 1 && d.hist[4] === 1 && d.hist[12] === 2, d.hist);
    t('prosjek i najviše', d.prosjek === Math.round((600 + 200 + 1200 + 50 + 600) / 5) && d.najvise === 1200, d);
    const k1 = d.kategorije[0], k3 = d.kategorije[2];
    t('kategorije redom: 8, s brojem igrača i postotkom točnih', d.kategorije.length === 8 && k1.n === 5 && k1.tocno === 100 && k3.tocno === 20 && k1.km === Math.round((300 + 100 + 300 + 50 + 300) / 5), d.kategorije.slice(0, 3));
    t('najčešći točni odgovor s postotkom', typeof k1.cesto === 'string' && k1.cesto_pct === 100 && d.kategorije[7].cesto === undefined, k1);
    t('nema ocjene', d.ocjena === null, d);
    [s, d] = await zovi(drugi[0], 'statistika_puta', { p_igra: d0.igra });
    t('tuđa igra: ista poruka kao nepostojeća', s === 400 && d.hint === 'igra', d);
    [s, d] = await rpc(db, 'statistika_puta', { p_igra: d0.igra }, 'anon');
    t('anon ne smije', s === 401, [s, d]);
    const vj = await put(drugi[1], [12], 'vjezba');
    [s, d] = await zovi(drugi[1], 'statistika_puta', { p_igra: vj });
    t('vježba: null', s === 200 && d === null, [s, d]);

    console.log('\nOcjena dana');
    [s, d] = await zovi(ja, 'ocijeni_dan', { p_igra: d0.igra, p_ocjena: 4 });
    t('ocjena 4', s === 200 && d.ocjena === 4, d);
    [s, d] = await zovi(ja, 'ocijeni_dan', { p_igra: d0.igra, p_ocjena: 5 });
    t('promjena na 5, jedan zapis', s === 200 && (await jedan('select count(*)::int n, max(ocjena) o from igra.ocjene where igra_id = $1', [d0.igra])).o === 5);
    [s, d] = await zovi(ja, 'statistika_puta', { p_igra: d0.igra }); t('statistika vraća moju ocjenu', d.ocjena === 5, d.ocjena);
    for (const o of [0, 6, null]) { [s, d] = await zovi(ja, 'ocijeni_dan', { p_igra: d0.igra, p_ocjena: o }); t('neispravna ocjena ' + o, s === 400, [s, d]); }
    [s, d] = await zovi(drugi[0], 'ocijeni_dan', { p_igra: d0.igra, p_ocjena: 1 }); t('tuđi put se ne ocjenjuje', s === 400 && d.hint === 'igra', d);
    [s, d] = await zovi(drugi[1], 'ocijeni_dan', { p_igra: vj, p_ocjena: 3 }); t('vježba se ne ocjenjuje', s === 400 && d.hint === 'ocjena', d);
    t('pregled ocjena po danu', (await jedan('select ocjena::int n, prosjek::float p from igra.ocjene_dana where dan = $1', [danas])).p === 5);

    console.log('\nPoruke');
    [s, d] = await zovi(ja, 'posalji_poruku', { p_tekst: '  Karta se ne zatvara na iPhoneu\u0007  ', p_igra: d0.igra, p_okolina: { preglednik: 'x'.repeat(500), ekran: '390x844', tajna: 'ne', faza: 'end' } });
    t('poruka uz put', s === 200 && d.ok, d);
    let p = await jedan('select * from igra.poruke where igrac = $1', [ja]);
    t('tekst očišćen, dan i način iz igre', p.tekst === 'Karta se ne zatvara na iPhoneu' && p.dan.toISOString && p.nacin === 'dnevni' && p.igra_id === d0.igra, p);
    t('okolina: samo dopuštena polja, skraćena', p.okolina.preglednik.length === 300 && p.okolina.ekran === '390x844' && !('tajna' in p.okolina) && p.okolina.faza === 'end', p.okolina);
    [s, d] = await zovi(drugi[2], 'posalji_poruku', { p_tekst: 'Ideja: pitanje o hrvatskim svecima\nu dva retka', p_igra: d0.igra });
    p = await jedan('select * from igra.poruke where igrac = $1', [drugi[2]]);
    t('tuđa igra se ne veže, novi red ostaje', s === 200 && p.igra_id === null && p.tekst.includes('\n') && p.nacin === null, p);
    [s, d] = await zovi(drugi[3], 'posalji_poruku', { p_tekst: 'Bez puta' });
    t('poruka bez igre', s === 200, d);
    [s, d] = await zovi(ja, 'posalji_poruku', { p_tekst: ' x ' }); t('prekratka poruka je odbijena', s === 400 && d.hint === 'poruka', d);
    [s, d] = await zovi(ja, 'posalji_poruku', { p_tekst: 'y'.repeat(3000) });
    t('preduga se skrati na 1000', s === 200 && (await jedan(`select max(char_length(tekst))::int n from igra.poruke`)).n === 1000);
    for (let i = 0; i < 3; i++) await zovi(ja, 'posalji_poruku', { p_tekst: 'još jedna ' + i });
    [s, d] = await zovi(ja, 'posalji_poruku', { p_tekst: 'šesta u satu' }); t('najviše 5 na sat', s === 400 && d.hint === 'poruke', d);
    [s, d] = await rpc(db, 'posalji_poruku', { p_tekst: 'anon' }, 'anon'); t('anon ne smije', s === 401, [s, d]);
    t('pregled poruka za autora', (await q('select * from igra.poruke_pregled')).length === 7 && (await jedan(`select km, ocjena from igra.poruke_pregled where tekst like 'Karta%'`)).ocjena === 5);

    console.log('\nStatistika za autora');
    {
      const igraOd = async id => (await jedan(`select id from igra.igre where igrac = $1 and nacin = 'dnevni'`, [id])).id;
      const kat1 = (await jedan('select kategorija_id k from igra.raspored where dan = $1 and mjesto = 1', [danas])).k;
      const drugaIgra = await igraOd(drugi[0]);
      // pokušaji prve kategorije: ja točno odmah, drugi najprije neprepoznat unos pa točno
      await db.query(`insert into igra.pokusaji (dan, nacin, igra_id, kategorija_id, redni, unos, ishod, odgovor, razina, sekunde, km) values
        ($1, 'dnevni', $2, $4, 1, 'odgovor', 'tocno', 'Odgovor A', 1, 10, 300),
        ($1, 'dnevni', $3, $4, 1, '  Neki Unos ', 'nepoznato', null, null, 5, null),
        ($1, 'dnevni', $3, $4, 2, 'odgovor', 'tocno', 'Odgovor A', 1, 20, 100)`, [danas, d0.igra, drugaIgra, kat1]);
      // drugi[2] je igrao i jučer: vratio se
      await db.query(`insert into igra.igre (igrac, nacin, dan, zavrseno_at) values ($1, 'dnevni', $2::date - 1, now())`, [drugi[2], danas]);
      const iz = (await jedan('select igra.izvjestaj() i')).i;
      t('izvještaj: 5 hodočasnika, 1 nije završio, 1 samo otvorio, 1 vježba', iz.hodocasnika === 5 && iz.nije_zavrsilo === 1 && iz.otvorilo === 1 && iz.vjezbi === 1, iz);
      t('izvještaj: km zajedno, medijan, najviše, najmanje, do Jeruzalema',
        iz.km.zajedno === 2650 && iz.km.medijan === 600 && iz.km.najvise === 1200 && iz.km.najmanje === 50 && iz.km.do_jeruzalema === 1, iz.km);
      t('izvještaj: km po 100 i po satima', iz.km_po_100.length === 13 && iz.km_po_100[6] === 2 && iz.km_po_100[12] === 1 && iz.km_po_100[0] === 1
        && iz.po_satima.length === 24 && iz.po_satima.reduce((a, b) => a + b, 0) === 5, [iz.km_po_100, iz.po_satima]);
      t('izvještaj: 6 igrača, 5 novih, 1 se vratio', iz.igraci.igrali === 6 && iz.igraci.novi === 5 && iz.igraci.vratili_se === 1, iz.igraci);
      const k = iz.kategorije[0];
      t('izvještaj: kategorije redom s nazivom, igralo i točno', iz.kategorije.length === 8 && k.mjesto === 1 && k.id === kat1 && k.naziv
        && k.igralo === 2 && k.tocno === 2 && k.tocno_pct === 100 && k.sekundi === 15 && k.km === 200, k);
      t('izvještaj: najčešći odgovor i neprepoznati unos', k.odgovori[0].odgovor === 'Odgovor A' && k.odgovori[0].n === 2
        && k.neprepoznato.length === 1 && k.neprepoznato[0].unos === 'neki unos', k);
      t('izvještaj: ocjene i poruke', iz.ocjene.n === 1 && Number(iz.ocjene.prosjek) === 5 && iz.ocjene['5'] === 1 && iz.poruke.n === 7 && iz.poruke.neprocitanih === 7, [iz.ocjene, iz.poruke]);
      const sd = await jedan('select * from igra.statistika_dani where dan = $1', [danas]);
      t('po danima: današnji red', Number(sd.hodocasnika) === 5 && Number(sd.vjezbi) === 1 && Number(sd.nije_zavrsilo) === 1 && Number(sd.ukupno_km) === 2650
        && sd.medijan_km === 600 && Number(sd.ocjena) === 1 && Number(sd.poruka) === 7, sd);
      const prazno = (await jedan(`select igra.izvjestaj('2000-01-01') i`)).i;
      t('prazan dan ne puca', prazno.hodocasnika === 0 && prazno.km.zajedno === 0 && prazno.kategorije.length === 0 && prazno.igraci.igrali === 0, prazno);
    }

    console.log('\nPrava');
    for (const [ime, sql] of [['tablica poruka', 'select * from igra.poruke'], ['tablica ocjena', 'select * from igra.ocjene'], ['pomoćna funkcija', `select igra.moja_zavrsena('${d0.igra}')`],
      ['izvještaj za autora', 'select igra.izvjestaj()'], ['statistika po danima', 'select * from igra.statistika_dani'], ['svi putovi', 'select * from igra.putovi']]) {
      const c = await db.connect();
      try { await c.query('begin'); await c.query(`set local role authenticated`); await c.query(sql); t(ime + ' nije dostupna izvana', false); }
      catch (e) { t(ime + ' nije dostupna izvana', e.code === '42501', e.message); } finally { await c.query('rollback'); c.release(); }
    }
  } catch (e) { console.error(e); palo.push('iznimka'); }
  finally { await db.end(); }
  console.log(`\n${proslo} prošlo, ${palo.length} palo${palo.length ? ': ' + palo.join('; ') : ''}`);
  process.exit(palo.length ? 1 : 0);
})();
