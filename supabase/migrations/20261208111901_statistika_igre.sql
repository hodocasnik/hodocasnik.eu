-- Statistika igre za autora: koliko se igra, koliko daleko hodočasnici stižu, kako prolaze kategorije, ocjene i poruke.
-- Samo za čitanje i samo izravno u bazi (SQL editor u Supabaseu ili Claude preko execute_sql); igra i API ne mogu do toga.
--   select * from igra.statistika_dani limit 14;                      -- brojke po danima, od najnovijeg
--   select igra.izvjestaj();                                           -- današnji dan u jednom jsonb-u
--   select igra.izvjestaj('2026-12-07');                               -- bilo koji dan
--   select * from igra.poruke_pregled where procitano_at is null;      -- nepročitane poruke (migracija rezultat_dana)
-- Završeni putovi su u igra.rezultati: tamo upisuju i poslužitelj (igra.zbroji) i stari put u pregledniku (zavrsi_put).
-- Igrač (igra.igre.igrac) poznat je samo za putove na poslužitelju (od 7. 12. 2026.) i za preuzete stare dane.

-- ===== 1. SVI ZAVRŠENI PUTOVI =====
create view igra.putovi with (security_invoker = true) as
  select r.dan, r.nacin, r.igra_id as id, r.km, r.tocnih, r.created_at as kada, g.igrac, coalesce(g.izvor, 'preglednik') as izvor
  from igra.rezultati r
  left join igra.igre g on g.id = r.igra_id;
comment on view igra.putovi is 'Svi završeni putovi (dnevni i vježba), jedan red po putu. izvor: posluzitelj, preuzeto ili preglednik (stari put bez poslužitelja).';

-- ===== 2. PO DANIMA =====
--   hodocasnika   završenih dnevnih putova (jedan dnevni put po igraču)
--   nije_zavrsilo dnevni put započet (barem jedno pitanje), a nije završen; za današnji dan to su oni koji su još na putu
--   tocnih_od_8   prosječan broj točnih kategorija od 8
create view igra.statistika_dani with (security_invoker = true) as
  select r.dan,
         count(*) filter (where r.nacin = 'dnevni') as hodocasnika,
         (select count(*) from igra.igre i where i.dan = r.dan and i.nacin = 'dnevni' and i.zavrseno_at is null
            and exists (select 1 from igra.igra_kategorije x where x.igra_id = i.id and x.pocetak is not null)) as nije_zavrsilo,
         count(*) filter (where r.nacin = 'vjezba') as vjezbi,
         round(avg(r.km) filter (where r.nacin = 'dnevni'))::int as prosjek_km,
         (percentile_disc(0.5) within group (order by r.km) filter (where r.nacin = 'dnevni'))::int as medijan_km,
         max(r.km) filter (where r.nacin = 'dnevni') as najvise_km,
         coalesce(sum(r.km) filter (where r.nacin = 'dnevni'), 0) as ukupno_km,
         count(*) filter (where r.nacin = 'dnevni' and r.km >= 1200) as do_jeruzalema,
         round(avg(r.tocnih) filter (where r.nacin = 'dnevni'), 1) as tocnih_od_8,
         (select count(*) from igra.ocjene o where o.dan = r.dan) as ocjena,
         (select round(avg(o.ocjena), 2) from igra.ocjene o where o.dan = r.dan) as ocjena_prosjek,
         (select count(*) from igra.poruke m where m.dan = r.dan) as poruka
  from igra.rezultati r
  group by r.dan
  order by r.dan desc;
comment on view igra.statistika_dani is 'Za autora: po danima koliko je hodočasnika prošlo dnevni put, koliko ih nije završilo, vježbe, km (prosjek, medijan, najviše, zajedno), do Jeruzalema, točnih od 8, ocjene i poruke.';

-- ===== 3. IZVJEŠTAJ JEDNOG DANA =====
--   hodocasnika, nije_zavrsilo, otvorilo   završili dnevni put / započeli a nisu završili / samo otvorili igru
--   km                prosjek, medijan, najmanje, najviše, zajedno, do Jeruzalema, točnih od 8
--   km_po_100         13 stupaca: 0–99, 100–199 … 1100–1199, 1200
--   po_satima         24 broja: koliko je dnevnih putova završeno u kojem satu (po zagrebačkom vremenu)
--   igraci            igrali (prijave koje su odgovarale barem na jedno pitanje), novi (prvi put u igri) i vratili se
--   kategorije        redom kao na putu: igralo, točno (broj i %), isteklo, preskočeno, prosječno sekundi i km za točne,
--                     najčešći točni odgovori i najčešći unosi koje igra nije prepoznala (kandidati za nove odgovore)
--   ocjene, poruke    broj, prosjek i raspodjela ocjena; broj poruka i nepročitanih
create function igra.izvjestaj(p_dan date default igra.danas()) returns jsonb
language sql stable set search_path = '' as $$
  with d as (select * from igra.putovi where dan = p_dan and nacin = 'dnevni'),
  pocete as (
    select i.* from igra.igre i
    where i.dan = p_dan and (i.zavrseno_at is not null or exists (select 1 from igra.igra_kategorije x where x.igra_id = i.id and x.pocetak is not null))
  ),
  igraci as (select distinct igrac from pocete where igrac is not null),
  pok as (select * from igra.pokusaji where dan = p_dan and nacin = 'dnevni')
  select jsonb_build_object(
    'dan', p_dan,
    'hodocasnika', (select count(*) from d),
    'nije_zavrsilo', (select count(*) from pocete where nacin = 'dnevni' and zavrseno_at is null),
    'otvorilo', (select count(*) from igra.igre i where i.dan = p_dan and i.nacin = 'dnevni' and i.zavrseno_at is null
                   and not exists (select 1 from igra.igra_kategorije x where x.igra_id = i.id and x.pocetak is not null)),
    'vjezbi', (select count(*) from igra.putovi where dan = p_dan and nacin = 'vjezba'),
    'km', (select jsonb_build_object('prosjek', round(avg(km))::int, 'medijan', percentile_disc(0.5) within group (order by km),
                                     'najmanje', min(km), 'najvise', max(km), 'zajedno', coalesce(sum(km), 0),
                                     'do_jeruzalema', count(*) filter (where km >= 1200), 'tocnih_od_8', round(avg(tocnih), 1)) from d),
    'km_po_100', (select jsonb_agg(coalesce(h.n, 0) order by b.k)
                  from generate_series(0, 12) b(k) left join (select least(12, km / 100) as k, count(*) as n from d group by 1) h on h.k = b.k),
    'po_satima', (select jsonb_agg(coalesce(h.n, 0) order by b.k)
                  from generate_series(0, 23) b(k)
                  left join (select extract(hour from kada at time zone 'Europe/Zagreb')::int as k, count(*) as n from d group by 1) h on h.k = b.k),
    'igraci', (select jsonb_build_object(
                 'igrali', count(*),
                 'novi', count(*) filter (where not exists (select 1 from igra.igre e where e.igrac = t.igrac and e.dan < p_dan)),
                 'vratili_se', count(*) filter (where exists (select 1 from igra.igre e where e.igrac = t.igrac and e.dan < p_dan)))
               from igraci t),
    'kategorije', (select coalesce(jsonb_agg(jsonb_build_object(
                     'mjesto', r.mjesto, 'id', r.kategorija_id, 'naziv', k.naziv,
                     'igralo', s.igralo, 'tocno', s.tocno, 'tocno_pct', round(100.0 * s.tocno / nullif(s.igralo, 0))::int,
                     'isteklo', s.isteklo, 'preskoceno', s.preskoceno, 'sekundi', s.sekundi, 'km', s.km,
                     'odgovori', (select coalesce(jsonb_agg(jsonb_build_object('odgovor', o.odgovor, 'n', o.n) order by o.n desc, o.odgovor), '[]'::jsonb)
                                  from (select odgovor, count(distinct igra_id) as n from pok
                                        where kategorija_id = r.kategorija_id and ishod = 'tocno' and odgovor is not null
                                        group by odgovor order by 2 desc, 1 limit 3) o),
                     'neprepoznato', (select coalesce(jsonb_agg(jsonb_build_object('unos', u.unos, 'n', u.n) order by u.n desc, u.unos), '[]'::jsonb)
                                      from (select lower(btrim(unos)) as unos, count(distinct igra_id) as n from pok
                                            where kategorija_id = r.kategorija_id and ishod = 'nepoznato' and btrim(coalesce(unos, '')) <> ''
                                            group by 1 order by 2 desc, 1 limit 5) u))
                   order by r.mjesto), '[]'::jsonb)
                   from igra.raspored r
                   join igra.kategorije k on k.id = r.kategorija_id
                   cross join lateral (
                     select count(distinct igra_id) as igralo,
                            count(distinct igra_id) filter (where ishod = 'tocno') as tocno,
                            count(distinct igra_id) filter (where ishod = 'isteklo') as isteklo,
                            count(distinct igra_id) filter (where ishod = 'preskoceno') as preskoceno,
                            round(avg(sekunde) filter (where ishod = 'tocno'), 1) as sekundi,
                            round(avg(km) filter (where ishod = 'tocno'))::int as km
                     from pok where kategorija_id = r.kategorija_id) s
                   where r.dan = p_dan),
    'ocjene', (select jsonb_build_object('n', count(*), 'prosjek', round(avg(ocjena), 2),
                                         '1', count(*) filter (where ocjena = 1), '2', count(*) filter (where ocjena = 2),
                                         '3', count(*) filter (where ocjena = 3), '4', count(*) filter (where ocjena = 4),
                                         '5', count(*) filter (where ocjena = 5))
               from igra.ocjene where dan = p_dan),
    'poruke', (select jsonb_build_object('n', count(*), 'neprocitanih', count(*) filter (where procitano_at is null))
               from igra.poruke where dan = p_dan));
$$;
comment on function igra.izvjestaj(date) is 'Za autora: izvještaj jednog dana (zadano danas): hodočasnici, km, sati, igrači (novi i vratili se), kategorije s neprepoznatim unosima, ocjene i poruke.';

-- ===== 4. PRAVA =====
-- Samo vlasnik baze (postgres); nikome izvana, ni service_role.
revoke all on table igra.putovi, igra.statistika_dani from public, anon, authenticated, service_role;
revoke all on function igra.izvjestaj(date) from public, anon, authenticated, service_role;
