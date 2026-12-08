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
    t('sam na putu: n = 1, bolji_od je null', s === 200 && d.n === 1 && d.bolji_od === null && d.km === 600 && d.hist.length === 24 && d.hist[12] === 1, d);
    await put(drugi[0], [100, 100]); await put(drugi[1], [300, 300, 300, 300]); await put(drugi[2], [50]);
    await put(drugi[3], [300, 300]);   // isto kao ja
    const [, otvorio] = await zovi(await novi(), 'put_dana', { p_dan: danas });   // samo otvorio igru: ne broji se
    const tek = await novi(), [, krenuo] = await zovi(tek, 'put_dana', { p_dan: danas });
    await zovi(tek, 'pocni_kategoriju', { p_igra: krenuo.igra, p_kategorija: krenuo.kategorije[0].id });   // krenuo, nije završio
    [s, d] = await zovi(ja, 'statistika_puta', { p_igra: d0.igra });
    t('bolji od 50 % (2 od 4 manje), jedan isto', d.n === 5 && d.bolji_od === 50 && d.isto === 1, d);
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

    console.log('\nPrava');
    for (const [ime, sql] of [['tablica poruka', 'select * from igra.poruke'], ['tablica ocjena', 'select * from igra.ocjene'], ['pomoćna funkcija', `select igra.moja_zavrsena('${d0.igra}')`]]) {
      const c = await db.connect();
      try { await c.query('begin'); await c.query(`set local role authenticated`); await c.query(sql); t(ime + ' nije dostupna izvana', false); }
      catch (e) { t(ime + ' nije dostupna izvana', e.code === '42501', e.message); } finally { await c.query('rollback'); c.release(); }
    }
  } catch (e) { console.error(e); palo.push('iznimka'); }
  finally { await db.end(); }
  console.log(`\n${proslo} prošlo, ${palo.length} palo${palo.length ? ': ' + palo.join('; ') : ''}`);
  process.exit(palo.length ? 1 : 0);
})();
