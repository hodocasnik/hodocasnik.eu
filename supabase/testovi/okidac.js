/* Okidač igra.sadrzaj_promijenjen() (nalaz 9. 12. 2026.): jedna naredba mijenja, dodaje ili briše dva odgovora iste kategorije.
   Prije ispravka naredba pada („ON CONFLICT DO UPDATE command cannot affect row a second time”), poslije prolazi, a igra.sadrzaj
   ima jedan redak za kategoriju. Isti pokušaji idu na bazu prije i poslije migracije. Pokretanje: PG_URL=… node supabase/testovi/okidac.js */
'use strict';
const fs = require('fs'), path = require('path');
const { baza, KORIJEN } = require('./stog.js');
const ISPRAVAK = fs.readdirSync(path.join(KORIJEN, 'supabase/migrations')).find(f => f.endsWith('_sadrzaj_jednom_po_kategoriji.sql'));
let proslo = 0; const palo = [];
const t = (ime, ok, d) => { if (ok) { proslo++; console.log('  DA ', ime); } else { palo.push(ime); console.log('  NE ', ime, d === undefined ? '' : JSON.stringify(d).slice(0, 300)); } };
const SUKOB = /cannot affect row a second time/;

async function pokusaji(db) {
  const q = async (s, p) => (await db.query(s, p)).rows;
  const greska = async (s, p) => { try { await db.query(s, p); return null; } catch (e) { return e.message; } };
  const [k1, k2] = (await q(`select kategorija_id k from igra.odgovori group by 1 having count(*) >= 4 order by 1 limit 2`)).map(x => x.k);
  const red = async k => (await q('select count(*)::int n, max(promijenjeno_at) t from igra.sadrzaj where kategorija_id = $1', [k]))[0];
  await db.query('delete from igra.sadrzaj where kategorija_id = any($1)', [[k1, k2]]);
  const dva = (await q('select id from igra.odgovori where kategorija_id = $1 order by redni limit 2', [k1])).map(x => x.id);
  const r = {};
  r.izmjena = await greska('update igra.odgovori set razina = razina where id = any($1)', [dva]);
  r.izmjena_red = await red(k1);
  r.dodavanje = await greska(`insert into igra.odgovori (kategorija_id, redni, naziv, razina, izvor, uzorci, napomena)
    select $1, (select max(redni) from igra.odgovori where kategorija_id = $1) + n, 'Probni odgovor ' || n, 4, 'test', 'probniodgovor' || n, '' from generate_series(1, 2) n`, [k1]);
  r.dodavanje_red = await red(k1);
  r.brisanje = await greska(`delete from igra.odgovori where kategorija_id = $1 and naziv like 'Probni odgovor %'`, [k1]);
  r.brisanje_red = await red(k1);
  const cetiri = (await q('select id from igra.odgovori where kategorija_id = any($1) and redni <= 2', [[k1, k2]])).map(x => x.id);
  r.dvije = await greska('update igra.odgovori set razina = razina where id = any($1)', [cetiri]);
  r.dvije_red = [await red(k1), await red(k2)];
  return r;
}

(async () => {
  const db = await baza('hod_okidac', { migracije: f => f < ISPRAVAK });
  try {
    console.log('\nPrije ispravka');
    let r = await pokusaji(db);
    t('izmjena dvaju odgovora iste kategorije u jednoj naredbi pada', SUKOB.test(r.izmjena || ''), r.izmjena);
    t('dodavanje dvaju odgovora iste kategorije u jednoj naredbi pada', SUKOB.test(r.dodavanje || ''), r.dodavanje);
    t('izmjena po dva odgovora u dvije kategorije pada', SUKOB.test(r.dvije || ''), r.dvije);

    console.log('\nPoslije ispravka');
    await db.query(fs.readFileSync(path.join(KORIJEN, 'supabase/migrations', ISPRAVAK), 'utf8'));
    r = await pokusaji(db);
    t('izmjena dvaju odgovora iste kategorije prolazi, igra.sadrzaj ima jedan redak', r.izmjena === null && r.izmjena_red.n === 1, [r.izmjena, r.izmjena_red]);
    t('dodavanje dvaju odgovora iste kategorije prolazi, i dalje jedan redak', r.dodavanje === null && r.dodavanje_red.n === 1, [r.dodavanje, r.dodavanje_red]);
    t('brisanje tih dvaju odgovora prolazi, jedan redak s novijim vremenom', r.brisanje === null && r.brisanje_red.n === 1 && r.brisanje_red.t >= r.dodavanje_red.t, [r.brisanje, r.brisanje_red]);
    t('izmjena po dva odgovora u dvije kategorije: po jedan redak za svaku', r.dvije === null && r.dvije_red.every(x => x.n === 1), [r.dvije, r.dvije_red]);
    const f = (await db.query(`select p.prosecdef d, p.proconfig c from pg_proc p where p.oid = 'igra.sadrzaj_promijenjen()'::regprocedure`)).rows[0];
    t('okidač je i dalje security definer s praznim search_path', f.d && (f.c || []).some(x => /^search_path=("")?$/.test(x)), f);
  } catch (e) { palo.push('iznimka: ' + e.message); console.error(e); }
  await db.end();
  console.log(`\nProšlo ${proslo}, palo ${palo.length}${palo.length ? ': ' + palo.join(' | ') : ''}`);
  process.exit(palo.length ? 1 : 0);
})();
