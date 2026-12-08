-- Rezultat dana po uzoru na eraly.io: statistika današnjih hodočasnika (krivulja, „bolji si od X %”, kategorije),
-- poruke autoru s kraja dana (greška, ideja, bilo što) i ocjena dana od 1 do 5.
-- Samo dodaje. Igra zove tri nove javne funkcije: statistika_puta, posalji_poruku i ocijeni_dan.
-- (Stara public.statistika_dana(date) ostaje kakva je; nova se zove drukčije da PostgREST ne mora birati između dviju istog imena.)

-- ===== 1. TABLICE =====

create table igra.poruke (
  id            uuid primary key default gen_random_uuid(),
  igrac         uuid references auth.users (id) on delete set null,
  igra_id       uuid references igra.igre (id) on delete set null,
  dan           date not null,
  nacin         text check (nacin in ('dnevni', 'vjezba')),
  tekst         text not null check (char_length(tekst) between 2 and 1000),
  okolina       jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  procitano_at  timestamptz,
  biljeska      text
);
comment on table igra.poruke is 'Poruke igrača s kraja dana: greška, ideja ili bilo što. okolina: preglednik, veličina ekrana, inačica igre i adresa, da se greška lakše pronađe. Bez imena i e-pošte. procitano_at i biljeska upisuje autor.';
create index poruke_neprocitane on igra.poruke (created_at) where procitano_at is null;
create index poruke_igrac on igra.poruke (igrac, created_at);

create table igra.ocjene (
  igra_id     uuid primary key references igra.igre (id) on delete cascade,
  dan         date not null,
  ocjena      smallint not null check (ocjena between 1 and 5),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table igra.ocjene is 'Kako ti je bilo danas? 1 = dosadno, 5 = odlično. Jedna ocjena po dnevnom putu; igrač je smije promijeniti.';
create index ocjene_dan on igra.ocjene (dan);

alter table igra.poruke enable row level security;
alter table igra.ocjene enable row level security;

-- Za autora: poruke od najnovije, s danom, kilometrima i ocjenom toga puta.
create view igra.poruke_pregled with (security_invoker = true) as
  select p.created_at, p.dan, p.nacin, p.tekst, g.km, o.ocjena, p.okolina, p.procitano_at, p.biljeska, p.id
  from igra.poruke p
  left join igra.igre g on g.id = p.igra_id
  left join igra.ocjene o on o.igra_id = p.igra_id
  order by p.created_at desc;

-- Za autora: ocjene po danima (koliko ih je, prosjek i koliko je bilo kojih).
create view igra.ocjene_dana with (security_invoker = true) as
  select dan, count(*) as ocjena, round(avg(ocjena), 2) as prosjek,
         count(*) filter (where ocjena = 1) as "1", count(*) filter (where ocjena = 2) as "2", count(*) filter (where ocjena = 3) as "3",
         count(*) filter (where ocjena = 4) as "4", count(*) filter (where ocjena = 5) as "5"
  from igra.ocjene group by dan order by dan desc;

-- ===== 2. POMOĆNE =====

-- Moja završena igra, samo za čitanje (bez zaključavanja). Za tuđu igru ista poruka kao za nepostojeću.
create function igra.moja_zavrsena(p_igra uuid) returns igra.igre
language plpgsql stable set search_path = '' as $$
declare g igra.igre;
begin
  select * into g from igra.igre where id = p_igra and igrac in (select igra.moji_identiteti());
  if not found then raise exception 'Te igre nema.' using errcode = 'P0001', hint = 'igra'; end if;
  if g.zavrseno_at is null then raise exception 'Put još nije gotov.' using errcode = 'P0001', hint = 'gotovo'; end if;
  return g;
end $$;

-- ===== 3. JAVNE FUNKCIJE =====

-- Statistika dana za kraj dnevnog puta: svi završeni dnevni putovi istog dana.
--   n          koliko je hodočasnika danas završilo put (sa mnom)
--   na_putu    koliko ih je danas krenulo (odgovaralo na barem jedno pitanje), a još nije završilo
--   bolji_od   postotak ostalih koji su stigli manje daleko (null kad sam prvi)
--   hist       broj putova po 50 km (24 stupca, zadnji ima i 1200), za krivulju
--   kategorije redom: koliko ih je igralo, postotak točnih, prosječni km i najčešći točni odgovor
--   ukupno     zbroj kilometara svih današnjih putova (zajedno)
--   postaje    uz p_postaje (km postaja, uzlazno, prva 0): koliko je hodočasnika stalo na svakoj postaji, tj. stiglo do nje,
--              a ne do sljedeće; za kartu s krugovima i suputnike
--   ocjena     moja ocjena dana, ako sam je dao
-- Vježba nema današnjih hodočasnika, pa za nju vraća null.
create function public.statistika_puta(p_igra uuid, p_postaje int[] default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g igra.igre := igra.moja_zavrsena(p_igra);
begin
  if g.nacin <> 'dnevni' then return null; end if;
  if p_postaje is not null and (cardinality(p_postaje) > 60 or array_position(p_postaje, null) is not null
     or p_postaje <> (select array_agg(x order by x) from unnest(p_postaje) x)) then
    raise exception 'Postaje moraju biti kilometri od manjeg prema većem.' using errcode = 'P0001', hint = 'postaje';
  end if;
  return (
    with svi as (
      select i.id, i.km from igra.igre i where i.dan = g.dan and i.nacin = 'dnevni' and i.zavrseno_at is not null
    ), ostali as (select km from svi where id <> g.id)
    select jsonb_build_object(
      'dan', g.dan, 'km', g.km,
      'n', (select count(*) from svi),
      'na_putu', (select count(*) from igra.igre i where i.dan = g.dan and i.nacin = 'dnevni' and i.zavrseno_at is null
                  and exists (select 1 from igra.igra_kategorije x where x.igra_id = i.id and x.pocetak is not null)),
      'bolji_od', (select case when count(*) = 0 then null else floor(100.0 * count(*) filter (where km < g.km) / count(*))::int end from ostali),
      'isto', (select count(*) filter (where km = g.km) from ostali),
      'prosjek', (select round(avg(km))::int from svi),
      'najvise', (select max(km) from svi),
      'ukupno', (select coalesce(sum(km), 0) from svi),
      'postaje', case when p_postaje is null then null else
                 (select jsonb_agg(coalesce(c.n, 0) order by b.i) from generate_subscripts(p_postaje, 1) b(i)
                  left join (select width_bucket(km, p_postaje) as i, count(*) as n from svi group by 1) c on c.i = b.i) end,
      'korak', 50,
      'hist', (select jsonb_agg(coalesce(h.n, 0) order by b.k)
               from generate_series(0, 23) b(k) left join (select least(23, km / 50) as k, count(*) as n from svi group by 1) h on h.k = b.k),
      'kategorije', (select jsonb_agg(jsonb_build_object('id', x.kategorija_id, 'n', s.n, 'tocno', s.tocno, 'km', s.km)
                                      || case when c.a is null then '{}'::jsonb else jsonb_build_object('cesto', c.a, 'cesto_pct', round(100.0 * c.n / s.n)::int) end
                                      order by x.redni)
                     from igra.igra_kategorije x
                     cross join lateral (
                       select count(*) as n, round(100.0 * count(*) filter (where y.ishod = 'tocno') / nullif(count(*), 0))::int as tocno, round(avg(y.km))::int as km
                       from igra.igra_kategorije y join svi on svi.id = y.igra_id where y.kategorija_id = x.kategorija_id) s
                     left join lateral (
                       select y.odgovor as a, count(*) as n
                       from igra.igra_kategorije y join svi on svi.id = y.igra_id
                       where y.kategorija_id = x.kategorija_id and y.ishod = 'tocno' and y.odgovor is not null
                       group by y.odgovor order by count(*) desc, y.odgovor limit 1) c on true
                     where x.igra_id = g.id),
      'ocjena', (select ocjena from igra.ocjene where igra_id = g.id)));
end $$;

-- Poruka autoru: greška, ideja ili bilo što. Igra je neobavezna (poruka smije doći i iz vježbe ili bez veze s putom).
-- Najviše 5 poruka na sat i 20 na dan po prijavi.
create function public.posalji_poruku(p_tekst text, p_igra uuid default null, p_okolina jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_igrac uuid := igra.igrac();
  v_tekst text := btrim(left(regexp_replace(coalesce(p_tekst, ''), E'[\\x01-\\x09\\x0B-\\x1F\\x7F]', '', 'g'), 1000));
  g igra.igre;
begin
  if char_length(v_tekst) < 2 then raise exception 'Napiši poruku.' using errcode = 'P0001', hint = 'poruka'; end if;
  if (select count(*) from igra.poruke where igrac = v_igrac and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from igra.poruke where igrac = v_igrac and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Poslao si već puno poruka. Hvala! Pokušaj malo kasnije.' using errcode = 'P0001', hint = 'poruke';
  end if;
  if p_igra is not null then select * into g from igra.igre where id = p_igra and igrac in (select igra.moji_identiteti()); end if;
  insert into igra.poruke (igrac, igra_id, dan, nacin, tekst, okolina)
  values (v_igrac, g.id, coalesce(g.dan, igra.danas()), g.nacin, v_tekst,
          jsonb_strip_nulls(jsonb_build_object(
            'preglednik', left(p_okolina ->> 'preglednik', 300), 'ekran', left(p_okolina ->> 'ekran', 40),
            'inacica', left(p_okolina ->> 'inacica', 40), 'adresa', left(p_okolina ->> 'adresa', 200),
            'faza', left(p_okolina ->> 'faza', 20))));
  return jsonb_build_object('ok', true);
end $$;

-- Ocjena dana od 1 do 5 za moj završeni dnevni put. Smije se promijeniti.
create function public.ocijeni_dan(p_igra uuid, p_ocjena int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g igra.igre := igra.moja_zavrsena(p_igra);
begin
  if g.nacin <> 'dnevni' then raise exception 'Ocjenjuje se samo dnevni put.' using errcode = 'P0001', hint = 'ocjena'; end if;
  if p_ocjena is null or p_ocjena not between 1 and 5 then raise exception 'Ocjena je od 1 do 5.' using errcode = 'P0001', hint = 'ocjena'; end if;
  insert into igra.ocjene as o (igra_id, dan, ocjena) values (g.id, g.dan, p_ocjena)
  on conflict (igra_id) do update set ocjena = excluded.ocjena, updated_at = now();
  return jsonb_build_object('ocjena', p_ocjena);
end $$;

-- ===== 4. PRAVA =====
-- Zadana prava Supabasea daju EXECUTE na svaku novu funkciju u shemi public svima, pa se najprije sve oduzme.

revoke all on table igra.poruke, igra.ocjene, igra.poruke_pregled, igra.ocjene_dana from public, anon, authenticated, service_role;
revoke all on function igra.moja_zavrsena(uuid) from public, anon, authenticated, service_role;
revoke all on function public.statistika_puta(uuid, int[]), public.posalji_poruku(text, uuid, jsonb), public.ocijeni_dan(uuid, int)
  from public, anon, authenticated, service_role;
grant execute on function public.statistika_puta(uuid, int[]), public.posalji_poruku(text, uuid, jsonb), public.ocijeni_dan(uuid, int) to authenticated;

comment on function public.statistika_puta(uuid, int[]) is 'Prijavljeni igrač: statistika današnjih hodočasnika za njegov završeni dnevni put (koliko ih je prošlo put i koliko je još na putu, krivulja, bolji od, kategorije, njegova ocjena).';
comment on function public.posalji_poruku(text, uuid, jsonb) is 'Prijavljeni igrač: poruka autoru (greška, ideja). Najviše 5 na sat i 20 na dan.';
comment on function public.ocijeni_dan(uuid, int) is 'Prijavljeni igrač: ocjena njegova završenog dnevnog puta od 1 do 5.';
