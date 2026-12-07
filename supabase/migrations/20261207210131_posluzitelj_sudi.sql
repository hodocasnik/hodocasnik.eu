-- Poslužitelj presuđuje, klijent ne zna odgovore.
-- Primijenjeno na produkciju 7. prosinca 2026. po odobrenju vlasnika.
--
-- Sve je dodano: stare javne funkcije i stara inačica igre rade dalje. Stari se tijek zaključava zasebno
-- (supabase/kasnije/zakljucaj_stari_tijek.sql), nakon prijelaznog razdoblja.
--
-- Tko što radi:
--   preglednik      anonimna prijava (auth.uid()); zove javne funkcije ispod i Edge funkciju sudac
--   Edge funkcija   pokreće motor.js (pregled i judge); piše samo kroz sudac_* funkcije koje smije zvati samo service_role
--   baza            identitet, redoslijed, vrijeme, ograničenja, vozilo, bonus, kilometri, rezultat dana i profil

-- ===== 1. TABLICE =====

create table igra.igre (
  id           uuid primary key default gen_random_uuid(),
  igrac        uuid not null references auth.users (id) on delete cascade,
  nacin        text not null check (nacin in ('dnevni', 'vjezba')),
  dan          date not null,
  izvor        text not null default 'posluzitelj' check (izvor in ('posluzitelj', 'preuzeto')),
  km           smallint not null default 0 check (km between 0 and 1200),
  created_at   timestamptz not null default now(),
  zavrseno_at  timestamptz
);
comment on table igra.igre is 'Jedna igra (dnevni put ili vježba) jednog identiteta. izvor preuzeto: dan odigran starom inačicom igre, složen iz igra.pokusaji.';
create unique index igre_dan_jednom on igra.igre (igrac, dan) where nacin = 'dnevni';
create index igre_igrac on igra.igre (igrac, nacin, created_at);
create index igre_dan on igra.igre (dan) where nacin = 'dnevni';

create table igra.igra_kategorije (
  igra_id        uuid not null references igra.igre (id) on delete cascade,
  redni          smallint not null check (redni between 1 and 8),
  kategorija_id  text not null references igra.kategorije (id) on update cascade on delete cascade,
  pocetak        timestamptz,
  kraj           timestamptz,
  ishod          text check (ishod in ('tocno', 'preskoceno', 'isteklo')),
  slanja         smallint not null default 0 check (slanja between 0 and 40),
  krivih         smallint not null default 0 check (krivih between 0 and 41),
  unos           text check (char_length(unos) <= 80),
  odgovor        text check (char_length(odgovor) <= 160),
  razina         smallint check (razina between 1 and 7),
  vozilo         text check (vozilo in ('walk', 'donkey', 'bike', 'car', 'moto', 'heli', 'jet')),
  sekunde        numeric(4, 1) check (sekunde between 0 and 60),
  bonus          numeric(3, 2),
  vise           boolean not null default false,
  istrazivac     boolean not null default false,
  km             smallint not null default 0 check (km between 0 and 400),
  naknadno       jsonb,
  naknadno_novo  boolean not null default false,
  presudeno_at   timestamptz,
  primary key (igra_id, redni),
  unique (igra_id, kategorija_id),
  check ((kraj is null) = (ishod is null))
);
comment on table igra.igra_kategorije is 'Stanje svake kategorije u igri. pocetak: trenutak kad je poslužitelj poslao pitanje. krivih: koliko je krivih pokušaja prije priznatog odgovora. naknadno: {prije, bio, kad} ako je odgovor priznat poslije.';
create index igra_kategorije_kat on igra.igra_kategorije (kategorija_id);

-- Svako slanje odgovora. id i oznaka su nasumični; oznaka je jednokratna potvrda za „Misliš na X?”.
create table igra.slanja (
  id                     uuid primary key default gen_random_uuid(),
  igra_id                uuid not null,
  redni                  smallint not null,
  created_at             timestamptz not null default now(),
  sekunde                numeric(4, 1) not null,
  unos                   text not null check (char_length(unos) between 1 and 80),
  potvrda_ne             boolean not null default false,
  stanje                 text check (stanje in ('tocno', 'pitaj', 'dvosmisleno', 'krivo', 'nema', 'kasno')),
  prijedlog              text,
  oznaka                 uuid unique,
  oznaka_at              timestamptz,
  oznaka_iskoristena_at  timestamptz,
  foreign key (igra_id, redni) references igra.igra_kategorije (igra_id, redni) on delete cascade
);
create index slanja_igra on igra.slanja (igra_id, redni, created_at);

-- Više uređaja (identiteta) može imati isti profil.
create table igra.identiteti (
  igrac       uuid primary key references auth.users (id) on delete cascade,
  profil_id   uuid not null references igra.profili (id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index identiteti_profil on igra.identiteti (profil_id);

-- Kad su se odgovori kategorije zadnji put promijenili (za naknadno priznavanje).
create table igra.sadrzaj (
  kategorija_id   text primary key references igra.kategorije (id) on update cascade on delete cascade,
  promijenjeno_at timestamptz not null default now()
);

alter table igra.igre            enable row level security;
alter table igra.igra_kategorije enable row level security;
alter table igra.slanja          enable row level security;
alter table igra.identiteti      enable row level security;
alter table igra.sadrzaj         enable row level security;

-- Dani koje je izračunao poslužitelj imaju igra_id; stari su stigli iz preglednika.
alter table igra.profil_dani add column igra_id uuid;
comment on column igra.profil_dani.igra_id is 'Igra na poslužitelju iz koje je dan izračunat. Prazno: dan je poslala stara inačica igre.';

-- Prijedlog „Misliš na X?” uz pokušaj (prijedlog iz PR-a #35). Uz 40 slanja ide još redak za kraj kategorije.
alter table igra.pokusaji
  add column prijedlog text,
  add column prihvacen boolean,
  add constraint pokusaji_prijedlog_check
    check ((prijedlog is null and prihvacen is null) or (prijedlog is not null and prihvacen is not null and char_length(prijedlog) <= 160)),
  drop constraint pokusaji_redni_check,
  add constraint pokusaji_redni_check check (redni between 1 and 41);
create index pokusaji_igra on igra.pokusaji (igra_id, kategorija_id);

create view igra.potvrde_prijedloga with (security_invoker = true) as
select kategorija_id,
       igra.norm_unos(unos) as unos_norm,
       min(btrim(unos)) as unos,
       prijedlog,
       (count(distinct igra_id) filter (where prihvacen))::integer as prihvatilo,
       (count(distinct igra_id) filter (where not prihvacen))::integer as odbilo,
       min(created_at) as prvi_put,
       max(created_at) as zadnji_put
from igra.pokusaji
where prijedlog is not null and btrim(unos) <> ''
group by kategorija_id, igra.norm_unos(unos), prijedlog;
comment on view igra.potvrde_prijedloga is 'Za agenta za potvrde: koliko je različitih igara prihvatilo ili odbilo isti prijedlog za isti unos.';

insert into igra.postavke (kljuc, vrijednost, opis) values
  ('posluzitelj_od', to_jsonb((now() at time zone 'Europe/Zagreb')::date::text), 'Prvi dan kad poslužitelj presuđuje. Od tog dana vrijede samo putovi s poslužitelja.'),
  ('vjezbi_na_sat', '12', 'Najviše novih vježbi na sat po identitetu.'),
  ('vjezba_razmak_dana', '14', 'Vježba ne nudi kategorije koje su na rasporedu u toliko idućih dana.')
on conflict (kljuc) do nothing;

-- ===== 2. PRAVILA IGRE (jedino mjesto gdje se računaju vozilo, bonus i kilometri) =====

create function igra.vozilo(p_razine int, p_razina int) returns text
language sql immutable set search_path = '' as $$
  select case when p_razine = 7
    then (array['walk', 'donkey', 'bike', 'car', 'moto', 'heli', 'jet'])[p_razina]
    else (array['walk', 'bike', 'moto', 'heli'])[p_razina] end
$$;
create function igra.km_vozila(p_vozilo text) returns int
language sql immutable set search_path = '' as $$
  select case p_vozilo when 'walk' then 12 when 'donkey' then 30 when 'bike' then 54 when 'car' then 84
                       when 'moto' then 120 when 'heli' then 150 when 'jet' then 220 else 0 end
$$;
-- 33 sekunde: do 7 s ×1,3, do 16 s ×1,15, preko 26 s ×0,9
create function igra.bonus(p_sekunde numeric) returns numeric
language sql immutable set search_path = '' as $$
  select case when p_sekunde is null then 1 when p_sekunde <= 7 then 1.3 when p_sekunde <= 16 then 1.15 when p_sekunde > 26 then 0.9 else 1 end
$$;
-- Sekunde od prikaza pitanja do dolaska odgovora. Pola sekunde ide na mrežu, da igrač ne gubi bonus zbog veze.
create function igra.sekunde(p_od timestamptz, p_do timestamptz) returns numeric
language sql immutable set search_path = '' as $$
  select least(33, greatest(0, round((extract(epoch from p_do - p_od) - 0.5)::numeric, 1)))
$$;
-- 33 s + 3 s tolerancije
create function igra.rok() returns interval language sql immutable set search_path = '' as $$ select interval '36 seconds' $$;

create function igra.postavka_broj(p_kljuc text, p_inace int) returns int
language sql stable set search_path = '' as $$
  select coalesce((select (vrijednost #>> '{}')::int from igra.postavke where kljuc = p_kljuc), p_inace)
$$;

-- ===== 3. IDENTITET =====

create function igra.igrac() returns uuid
language plpgsql stable set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'Prijava je istekla. Osvježi stranicu.' using errcode = 'P0001', hint = 'prijava'; end if;
  return v;
end $$;

-- Ja i moji drugi uređaji s istim profilom.
create function igra.moji_identiteti() returns setof uuid
language sql stable set search_path = '' as $$
  select igra.igrac()
  union
  select b.igrac from igra.identiteti a join igra.identiteti b on b.profil_id = a.profil_id where a.igrac = igra.igrac()
$$;

-- Moja igra, zaključana do kraja transakcije. Za tuđu igru ista poruka kao za nepostojeću.
create function igra.moja_igra(p_igra uuid) returns igra.igre
language plpgsql set search_path = '' as $$
declare g igra.igre;
begin
  select * into g from igra.igre where id = p_igra and igrac in (select igra.moji_identiteti()) for update;
  if not found then raise exception 'Te igre nema.' using errcode = 'P0001', hint = 'igra'; end if;
  return g;
end $$;

-- ===== 4. UNUTARNJI TIJEK =====

create function igra.upisi_pokusaj(g igra.igre, p_kat text, p_unos text, p_ishod text, p_odgovor text, p_razina int,
                                   p_sekunde numeric, p_km int, p_prijedlog text, p_prihvacen boolean) returns void
language sql set search_path = '' as $$
  insert into igra.pokusaji (dan, nacin, igra_id, kategorija_id, redni, unos, ishod, odgovor, razina, sekunde, km, prijedlog, prihvacen)
  select g.dan, g.nacin, g.id, p_kat,
         (select coalesce(max(redni), 0) + 1 from igra.pokusaji where dan = g.dan and nacin = g.nacin and igra_id = g.id and kategorija_id = p_kat),
         p_unos, p_ishod, p_odgovor, p_razina, p_sekunde, p_km, p_prijedlog, p_prihvacen
$$;

-- Zapis jedne kategorije u obliku koji igra, ormar, postignuća i profil već čitaju.
create function igra.zapis_kategorije(x igra.igra_kategorije) returns jsonb
language sql stable set search_path = '' as $$
  with p as (
    select unos, sekunde, row_number() over (order by redni) as n from igra.pokusaji
    where igra_id = x.igra_id and kategorija_id = x.kategorija_id and ishod in ('krivo_poznato', 'nepoznato')
  ), o as (select izvor, napomena from igra.odgovori where kategorija_id = x.kategorija_id and naziv = x.odgovor)
  select case when x.kraj is null then null else jsonb_strip_nulls(jsonb_build_object(
      'a', x.odgovor, 't', x.razina, 'r', (select izvor from o),
      'note', case when x.ishod = 'tocno' then (case when x.vise then 'U odgovoru je više pojmova, pa brojimo najčešći. ' else '' end) || coalesce((select napomena from o), '') end,
      's', x.sekunde, 'x', x.bonus, 'ist', case when x.istrazivac then true end, 'bon', case when x.istrazivac then 100 end,
      'nk', x.naknadno, 'why', case x.ishod when 'isteklo' then 'Vrijeme je isteklo.' when 'preskoceno' then 'Preskočeno.' end))
    || jsonb_build_object('v', x.vozilo, 'km', x.km, 'inp', coalesce(x.unos, ''),
      'tries', (select coalesce(jsonb_agg(unos order by n), '[]'::jsonb) from p where n <= x.krivih),
      'ts', (select coalesce(jsonb_agg(sekunde order by n), '[]'::jsonb) from p where n <= x.krivih)) end
$$;

create function igra.zapis_dana(g igra.igre) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('srv', 1, 'igra', g.id, 'km', g.km, 'phase', 'end',
    'sat', extract(hour from g.zavrseno_at at time zone 'Europe/Zagreb')::int,
    'i', count(*), 'cats', jsonb_agg(x.kategorija_id order by x.redni), 'res', jsonb_agg(igra.zapis_kategorije(x) order by x.redni))
  from igra.igra_kategorije x where x.igra_id = g.id
$$;

-- Dan u profilu računa se iz igre na poslužitelju. Dan koji je poslala stara inačica igre ustupa mjesto.
create function igra.dan_u_profil(g igra.igre) returns void
language sql set search_path = '' as $$
  insert into igra.profil_dani as t (profil_id, dan, km, tocnih, pokusaja, podaci, igra_id)
  select i.profil_id, g.dan, g.km,
         (select count(*) from igra.igra_kategorije x where x.igra_id = g.id and x.ishod = 'tocno'),
         (select coalesce(sum(x.krivih + (x.ishod = 'tocno')::int), 0) from igra.igra_kategorije x where x.igra_id = g.id),
         igra.zapis_dana(g), g.id
  from igra.identiteti i
  where i.igrac = g.igrac and g.nacin = 'dnevni' and g.zavrseno_at is not null and g.dan >= igra.pocetak()
  on conflict (profil_id, dan) do update
    set km = excluded.km, tocnih = excluded.tocnih, pokusaja = excluded.pokusaja, podaci = excluded.podaci, igra_id = excluded.igra_id, updated_at = now()
    where t.igra_id is null or t.igra_id = excluded.igra_id
$$;

-- Zbroj kilometara, a kad su gotove sve kategorije i kraj igre.
create function igra.zbroji(p_igra uuid, p_kad timestamptz default now()) returns igra.igre
language plpgsql set search_path = '' as $$
declare g igra.igre;
begin
  update igra.igre i
     set km = least(1200, x.km), zavrseno_at = case when i.zavrseno_at is null and x.ostalo = 0 then p_kad else i.zavrseno_at end
    from (select coalesce(sum(km), 0) as km, count(*) filter (where kraj is null) as ostalo from igra.igra_kategorije where igra_id = p_igra) x
   where i.id = p_igra returning i.* into g;
  if g.zavrseno_at is not null then
    insert into igra.rezultati as r (dan, nacin, igra_id, km, tocnih, pokusaja)
    select g.dan, g.nacin, g.id, g.km, count(*) filter (where ishod = 'tocno'), sum(krivih + (ishod = 'tocno')::int)
    from igra.igra_kategorije where igra_id = g.id
    on conflict (dan, nacin, igra_id) do update set km = excluded.km, tocnih = excluded.tocnih, pokusaja = excluded.pokusaja;
    perform igra.dan_u_profil(g);
  end if;
  return g;
end $$;

-- Kraj kategorije. Za točan odgovor baza iz svoje banke uzima razinu i računa vozilo, bonus i kilometre.
create function igra.zatvori(g igra.igre, p_redni int, p_ishod text, p_unos text, p_sekunde numeric, p_odgovor text, p_vise boolean,
                             p_prijedlog text, p_prihvacen boolean) returns igra.igra_kategorije
language plpgsql set search_path = '' as $$
declare
  x igra.igra_kategorije;
  v_razina int; v_vozilo text; v_bonus numeric; v_km int := 0;
begin
  select * into x from igra.igra_kategorije where igra_id = g.id and redni = p_redni for update;
  if p_ishod = 'tocno' then
    select o.razina, igra.vozilo(k.razine, o.razina) into v_razina, v_vozilo
    from igra.odgovori o join igra.kategorije k on k.id = o.kategorija_id
    where o.kategorija_id = x.kategorija_id and o.naziv = p_odgovor;
    if v_vozilo is null then raise exception 'Nepoznat odgovor.' using errcode = 'P0001'; end if;
    v_bonus := igra.bonus(p_sekunde);
    v_km := round(igra.km_vozila(v_vozilo) * v_bonus);
  end if;
  update igra.igra_kategorije t
     set kraj = now(), ishod = p_ishod, unos = p_unos, odgovor = case when p_ishod = 'tocno' then p_odgovor end, razina = v_razina,
         vozilo = v_vozilo, sekunde = case when p_ishod = 'tocno' then p_sekunde end, bonus = v_bonus, vise = coalesce(p_vise, false), km = v_km,
         krivih = (select count(*) from igra.pokusaji p where p.igra_id = g.id and p.kategorija_id = x.kategorija_id and p.ishod in ('krivo_poznato', 'nepoznato')),
         presudeno_at = now()
   where t.igra_id = g.id and t.redni = p_redni returning t.* into x;
  perform igra.upisi_pokusaj(g, x.kategorija_id, coalesce(p_unos, ''), p_ishod, x.odgovor, v_razina, x.sekunde, case when p_ishod = 'tocno' then v_km end, p_prijedlog, p_prihvacen);
  perform igra.zbroji(g.id);
  return x;
end $$;

-- Kategorija kojoj je prošao rok zatvara se sama, pri prvom sljedećem pozivu za tu igru.
create function igra.istekni(g igra.igre) returns void
language plpgsql set search_path = '' as $$
declare r record;
begin
  for r in select redni from igra.igra_kategorije where igra_id = g.id and kraj is null and pocetak is not null and now() > pocetak + igra.rok() order by redni loop
    perform igra.zatvori(g, r.redni, 'isteklo', null, null, null, false, null, null);
  end loop;
end $$;

-- Nekoliko primjera (po jedan za svaku razinu) kad igrač nije pogodio.
create function igra.primjeri(p_kat text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(naziv order by razina), '[]'::jsonb) from (
    select distinct on (razina) razina, naziv from igra.odgovori where kategorija_id = p_kat order by razina, redni limit 4) z
$$;

-- Jedna kategorija za prikaz. Pitanje tek kad je počela, rezultat tek kad je gotova. Odgovora, uzoraka i krivih odgovora nema nikad.
create function igra.prikaz_kategorije(x igra.igra_kategorije) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', k.id, 'k', k.naziv, 'razine', k.razine,
      'broj', (select count(*) from igra.odgovori o where o.kategorija_id = k.id),
      'stanje', case when x.kraj is not null then 'gotovo' when x.pocetak is not null then 'traje' else 'ceka' end)
    || case when x.pocetak is null and x.kraj is null then '{}'::jsonb else jsonb_build_object('q', k.pitanje) end
    || case when x.kraj is not null then jsonb_build_object('rezultat', igra.zapis_kategorije(x))
            when x.pocetak is not null then jsonb_build_object(
              'proslo', round(extract(epoch from clock_timestamp() - x.pocetak)::numeric, 1),
              'pokusaji', (select coalesce(jsonb_agg(jsonb_build_object('u', p.unos, 's', p.sekunde) order by p.redni), '[]'::jsonb)
                           from igra.pokusaji p where p.igra_id = x.igra_id and p.kategorija_id = x.kategorija_id))
            else '{}'::jsonb end
  from igra.kategorije k where k.id = x.kategorija_id
$$;

create function igra.prikaz_igre(p_igra uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('igra', g.id, 'dan', g.dan, 'nacin', g.nacin, 'km', g.km, 'gotovo', g.zavrseno_at is not null,
    'sat', extract(hour from g.zavrseno_at at time zone 'Europe/Zagreb')::int,
    'kategorije', (select jsonb_agg(igra.prikaz_kategorije(x) order by x.redni) from igra.igra_kategorije x where x.igra_id = g.id),
    'humor', igra.humor_json(),
    'razine_banke', (select coalesce(jsonb_agg(distinct jsonb_build_array(k.razine, o.razina)), '[]'::jsonb)
                     from igra.kategorije k join igra.odgovori o on o.kategorija_id = k.id where k.status = any (igra.posluzeni_statusi())))
  from igra.igre g where g.id = p_igra
$$;

create function igra.odgovor_kategorije(x igra.igra_kategorije) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('stanje', x.ishod, 'rezultat', igra.zapis_kategorije(x), 'km', (select km from igra.igre where id = x.igra_id))
    || case when x.ishod <> 'tocno' then jsonb_build_object('primjeri', igra.primjeri(x.kategorija_id)) else '{}'::jsonb end
$$;

create function igra.cisti_unos(p text) returns text
language sql immutable set search_path = '' as $$
  select btrim(left(btrim(regexp_replace(coalesce(p, ''), '[[:space:][:cntrl:]]+', ' ', 'g')), 80))
$$;

-- Dan koji je sada negdje na svijetu današnji (igračev lokalni datum).
create function igra.dan_vrijedi(p_dan date) returns boolean
language sql stable set search_path = '' as $$
  select p_dan between (now() at time zone 'UTC' - interval '12 hours')::date and (now() at time zone 'UTC' + interval '14 hours')::date
$$;

-- Dan odigran starom inačicom igre: slaže se iz upisa koje je baza tada primila, a kilometri se računaju ponovno.
-- p_stara je slučajna oznaka koju zna samo preglednik koji je igrao, a svaka se može preuzeti jednom.
create function igra.preuzmi(p_stara uuid, p_dan date) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_ids text[] := igra.dan_kategorije(p_dan);
  v_prvi timestamptz; v_kraj timestamptz;
begin
  select min(created_at), max(created_at) into v_prvi, v_kraj from igra.pokusaji
  where igra_id = p_stara and dan = p_dan and nacin = 'dnevni' and kategorija_id = any (v_ids);
  if v_prvi is null or exists (select 1 from igra.igre where id = p_stara) then return null; end if;
  insert into igra.igre (id, igrac, nacin, dan, izvor, created_at) values (p_stara, igra.igrac(), 'dnevni', p_dan, 'preuzeto', v_prvi);
  insert into igra.igra_kategorije (igra_id, redni, kategorija_id) select p_stara, t.ord, t.id from unnest(v_ids) with ordinality t(id, ord);
  update igra.igra_kategorije x
     set pocetak = z.created_at, kraj = z.created_at, ishod = z.ishod, presudeno_at = z.created_at, unos = nullif(z.unos, ''),
         odgovor = z.odgovor, razina = z.razina, vozilo = z.vozilo, sekunde = z.sekunde, bonus = z.bonus, km = z.km, krivih = z.krivih,
         slanja = least(40, z.krivih + 1)
    from (select p.kategorija_id, p.created_at, p.unos, p.redni, case when o.naziv is null and p.ishod = 'tocno' then 'preskoceno' else p.ishod end as ishod,
                 o.naziv as odgovor, o.razina, igra.vozilo(k.razine, o.razina) as vozilo, case when o.naziv is not null then p.sekunde end as sekunde,
                 case when o.naziv is not null then igra.bonus(p.sekunde) end as bonus,
                 case when o.naziv is not null then round(igra.km_vozila(igra.vozilo(k.razine, o.razina)) * igra.bonus(p.sekunde)) else 0 end as km,
                 (select count(*) from igra.pokusaji q where q.dan = p.dan and q.nacin = p.nacin and q.igra_id = p.igra_id and q.kategorija_id = p.kategorija_id
                                                         and q.ishod in ('krivo_poznato', 'nepoznato')) as krivih
          from igra.pokusaji p join igra.kategorije k on k.id = p.kategorija_id
          left join igra.odgovori o on p.ishod = 'tocno' and o.kategorija_id = p.kategorija_id and o.naziv = p.odgovor
          where p.igra_id = p_stara and p.dan = p_dan and p.nacin = 'dnevni' and p.ishod in ('tocno', 'preskoceno', 'isteklo')) z
   where x.igra_id = p_stara and x.kategorija_id = z.kategorija_id;
  perform igra.zbroji(p_stara, v_kraj);
  return p_stara;
end $$;

-- Red za naknadno priznavanje: gotove kategorije dnevnih putova iz zadnjih 7 dana s nepoznatim pokušajima,
-- a odgovori su se promijenili nakon zadnje presude.
create view igra.naknadno_red with (security_invoker = true) as
select x.igra_id, x.redni, x.kategorija_id, c.promijenjeno_at
from igra.sadrzaj c
join igra.igra_kategorije x on x.kategorija_id = c.kategorija_id and x.kraj is not null and x.presudeno_at < c.promijenjeno_at
join igra.igre g on g.id = x.igra_id and g.nacin = 'dnevni' and g.dan >= igra.danas() - 7
where exists (select 1 from igra.pokusaji p where p.igra_id = x.igra_id and p.kategorija_id = x.kategorija_id and p.ishod = 'nepoznato');

-- ===== 5. JAVNE FUNKCIJE (uloga authenticated, i za anonimnu prijavu) =====

-- Moj dnevni put za dan: jedan po identitetu (i po profilu), napravi se pri prvom pozivu. p_stara: oznaka iz stare inačice igre.
create function public.put_dana(p_dan date, p_stara uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ja uuid := igra.igrac();
  v_id uuid;
  g igra.igre;
begin
  if p_dan is null or p_dan < igra.pocetak() or not igra.dan_vrijedi(p_dan) then
    raise exception 'Dan nije dostupan.' using errcode = 'P0001', hint = 'dan';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(coalesce((select profil_id from igra.identiteti where igrac = v_ja), v_ja)::text || p_dan::text, 0));
  select id into v_id from igra.igre where nacin = 'dnevni' and dan = p_dan and igrac in (select igra.moji_identiteti()) order by created_at, id limit 1;
  if v_id is null and p_stara is not null then v_id := igra.preuzmi(p_stara, p_dan); end if;
  if v_id is null then
    insert into igra.igre (igrac, nacin, dan) values (v_ja, 'dnevni', p_dan) returning id into v_id;
    insert into igra.igra_kategorije (igra_id, redni, kategorija_id) select v_id, t.ord, t.id from unnest(igra.dan_kategorije(p_dan)) with ordinality t(id, ord);
  end if;
  g := igra.moja_igra(v_id);
  perform igra.istekni(g);
  return igra.prikaz_igre(v_id) || jsonb_build_object(
    'posluzitelj_od', (select vrijednost #>> '{}' from igra.postavke where kljuc = 'posluzitelj_od'),
    'naknadno_ceka', public.naknadno_ceka());
end $$;

-- Nova vježba: najprije neviđene kategorije s najmanje podataka. Nema današnjih ni onih koje uskoro dolaze na red.
create function public.put_vjezbe(p_izbjegni text[] default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ja uuid := igra.igrac();
  v_max int := igra.postavka_broj('vjezbi_na_sat', 12);
  v_razmak int := igra.postavka_broj('vjezba_razmak_dana', 14);
  v_izb text[] := coalesce(p_izbjegni, '{}');
  v_n int; v_prva timestamptz; v_id uuid;
begin
  if cardinality(v_izb) > 500 then raise exception 'Previše kategorija za izbjegavanje.' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtextextended('vjezba' || v_ja::text, 0));
  select count(*), min(created_at) into v_n, v_prva from igra.igre
  where nacin = 'vjezba' and igrac in (select igra.moji_identiteti()) and created_at > now() - interval '1 hour';
  if v_n >= v_max then
    raise exception 'Vježbao si % puta u zadnjih sat vremena. Nova vježba je moguća za % min.', v_n,
      greatest(1, ceil(extract(epoch from v_prva + interval '1 hour' - now()) / 60))::int using errcode = 'P0001', hint = 'vjezba';
  end if;
  insert into igra.igre (igrac, nacin, dan) values (v_ja, 'vjezba', igra.danas()) returning id into v_id;
  insert into igra.igra_kategorije (igra_id, redni, kategorija_id)
  select v_id, x.ord, x.id from (
    select k.id, row_number() over (order by uskoro.kategorija_id is not null, k.id = any (v_izb), coalesce(array_position(v_izb, k.id), 0), coalesce(p.igara, 0), random()) as ord
    from igra.kategorije k
    left join (select distinct kategorija_id from igra.raspored where dan between igra.danas() - 1 and igra.danas() + v_razmak) uskoro on uskoro.kategorija_id = k.id
    left join (select kategorija_id, count(distinct igra_id) as igara from igra.pokusaji group by 1) p on p.kategorija_id = k.id
    where k.status = any (igra.posluzeni_statusi()) and exists (select 1 from igra.odgovori o where o.kategorija_id = k.id)
    order by ord limit 8) x;
  return igra.prikaz_igre(v_id);
end $$;

-- Prikaz pitanja: od ovog trenutka teku 33 sekunde. Kategorije idu redom.
create function public.pocni_kategoriju(p_igra uuid, p_kategorija text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g igra.igre := igra.moja_igra(p_igra);
  x igra.igra_kategorije;
begin
  perform igra.istekni(g);
  select * into x from igra.igra_kategorije where igra_id = g.id and kategorija_id = p_kategorija for update;
  if not found then raise exception 'Te kategorije nema u ovoj igri.' using errcode = 'P0001', hint = 'igra'; end if;
  if x.kraj is null and exists (select 1 from igra.igra_kategorije where igra_id = g.id and redni < x.redni and kraj is null) then
    raise exception 'Ta kategorija još nije na redu.' using errcode = 'P0001', hint = 'igra';
  end if;
  if x.kraj is null and x.pocetak is null then
    update igra.igra_kategorije set pocetak = clock_timestamp() where igra_id = g.id and redni = x.redni returning * into x;
  end if;
  return igra.prikaz_kategorije(x);
end $$;

-- Prijem odgovora: provjeri vlasnika, red, vrijeme i broj slanja te zapiše trenutak dolaska. Ne otkriva ništa o točnosti.
-- Zove je Edge funkcija sudac s igračevom prijavom; izravan poziv samo potroši vlastito slanje.
create function public.posalji_unos(p_igra uuid, p_kategorija text, p_unos text, p_ne boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g igra.igre := igra.moja_igra(p_igra);
  x igra.igra_kategorije;
  v_unos text := igra.cisti_unos(p_unos);
  v_id uuid;
begin
  perform igra.istekni(g);
  select * into x from igra.igra_kategorije where igra_id = g.id and kategorija_id = p_kategorija for update;
  if not found or x.pocetak is null then raise exception 'Kategorija nije počela.' using errcode = 'P0001', hint = 'igra'; end if;
  if x.kraj is not null then return igra.odgovor_kategorije(x) || jsonb_build_object('odbijeno', case when x.ishod = 'isteklo' then 'isteklo' else 'gotovo' end); end if;
  if v_unos = '' then return jsonb_build_object('odbijeno', 'prazno'); end if;
  if x.slanja >= 40 then return jsonb_build_object('odbijeno', 'previse'); end if;
  update igra.igra_kategorije set slanja = slanja + 1 where igra_id = g.id and redni = x.redni;
  insert into igra.slanja (igra_id, redni, sekunde, unos, potvrda_ne) values (g.id, x.redni, igra.sekunde(x.pocetak, now()), v_unos, coalesce(p_ne, false)) returning id into v_id;
  return jsonb_build_object('slanje', v_id, 'kategorija', x.kategorija_id, 'unos', v_unos, 'verzija', igra.verzija_banke());
end $$;

-- „Da” na „Misliš na X?”. Oznaka vrijedi za istu igru, kategoriju i unos, jednom i najviše 40 sekundi.
create function public.potvrdi_prijedlog(p_igra uuid, p_kategorija text, p_unos text, p_oznaka uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g igra.igre := igra.moja_igra(p_igra);
  x igra.igra_kategorije;
  s igra.slanja;
begin
  perform igra.istekni(g);
  select * into x from igra.igra_kategorije where igra_id = g.id and kategorija_id = p_kategorija for update;
  if not found or x.pocetak is null then raise exception 'Kategorija nije počela.' using errcode = 'P0001', hint = 'igra'; end if;
  if x.kraj is not null then return igra.odgovor_kategorije(x) || jsonb_build_object('odbijeno', case when x.ishod = 'isteklo' then 'isteklo' else 'gotovo' end); end if;
  update igra.slanja set oznaka_iskoristena_at = now()
   where oznaka = p_oznaka and igra_id = g.id and redni = x.redni and unos = igra.cisti_unos(p_unos) and stanje = 'pitaj'
     and oznaka_iskoristena_at is null and now() <= oznaka_at + interval '40 seconds'
  returning * into s;
  if not found then return jsonb_build_object('odbijeno', 'oznaka'); end if;
  x := igra.zatvori(g, x.redni, 'tocno', s.unos, igra.sekunde(x.pocetak, now()), s.prijedlog, false, s.prijedlog, true);
  return igra.odgovor_kategorije(x);   -- zasebna naredba, da vidi upravo upisani zbroj
end $$;

-- Igrač odustaje ili mu je isteklo vrijeme.
create function public.zavrsi_kategoriju(p_igra uuid, p_kategorija text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g igra.igre := igra.moja_igra(p_igra);
  x igra.igra_kategorije;
begin
  perform igra.istekni(g);
  select * into x from igra.igra_kategorije where igra_id = g.id and kategorija_id = p_kategorija for update;
  if not found or x.pocetak is null then raise exception 'Kategorija nije počela.' using errcode = 'P0001', hint = 'igra'; end if;
  if x.kraj is null then
    x := igra.zatvori(g, x.redni, case when now() >= x.pocetak + interval '32 seconds' then 'isteklo' else 'preskoceno' end, null, null, null, false, null, null);
  end if;
  return igra.odgovor_kategorije(x);
end $$;

-- Popis svih odgovora, tek kad je kategorija u toj igri gotova. Uzorci i krivi odgovori ne izlaze ni tada.
create function public.rezultat_kategorije(p_igra uuid, p_kategorija text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g igra.igre := igra.moja_igra(p_igra);
  x igra.igra_kategorije;
begin
  perform igra.istekni(g);
  select * into x from igra.igra_kategorije where igra_id = g.id and kategorija_id = p_kategorija;
  if not found or x.kraj is null then raise exception 'Odgovori se vide tek kad je kategorija gotova.' using errcode = 'P0001', hint = 'igra'; end if;
  return igra.prikaz_kategorije(x) || jsonb_build_object('odgovori',
    (select coalesce(jsonb_agg(jsonb_build_object('n', o.naziv, 't', o.razina, 'r', o.izvor, 'note', o.napomena) order by o.razina, o.naziv), '[]'::jsonb)
     from igra.odgovori o where o.kategorija_id = x.kategorija_id));
end $$;

-- Završeni dnevni putovi (vatrice, ormar, postignuća, karta). p_imam: {dan: km} koje preglednik već ima; vraća se samo razlika.
create function public.moji_dani(p_imam jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ja uuid := igra.igrac();
  v_profil uuid := (select profil_id from igra.identiteti where igrac = v_ja);
  v_imam jsonb := case when jsonb_typeof(p_imam) = 'object' and length(p_imam::text) < 60000 then p_imam else '{}'::jsonb end;
begin
  return (
    with d as (
      select dan, km, podaci from igra.profil_dani where profil_id = v_profil and podaci is not null
      union all
      select g.dan, g.km, igra.zapis_dana(g) from igra.igre g
      where g.igrac = v_ja and g.nacin = 'dnevni' and g.zavrseno_at is not null
        and not exists (select 1 from igra.profil_dani p where p.profil_id = v_profil and p.dan = g.dan)
    )
    select jsonb_build_object('svi', coalesce(jsonb_agg(dan order by dan), '[]'::jsonb),
      'dani', coalesce(jsonb_agg(jsonb_build_object('dan', dan, 'podaci', podaci) order by dan) filter (where v_imam ->> dan::text is distinct from km::text), '[]'::jsonb))
    from d);
end $$;

-- Dani odigrani starom inačicom igre: [{d, igra}]. Baza ih slaže iz svojih upisa, ništa drugo iz preglednika ne prima.
create function public.preuzmi_stare_dane(p_igre jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ja uuid := igra.igrac();
  e jsonb; v_dan date; v_n int := 0;
begin
  if jsonb_typeof(p_igre) <> 'array' or jsonb_array_length(p_igre) > 60 then raise exception 'Neispravni dani.' using errcode = 'P0001'; end if;
  for e in select * from jsonb_array_elements(p_igre) loop
    begin
      v_dan := (e ->> 'd')::date;
      if v_dan < igra.pocetak() or v_dan > igra.danas() + 1 or exists (select 1 from igra.igre where nacin = 'dnevni' and dan = v_dan and igrac = v_ja) then continue; end if;
      if igra.preuzmi((e ->> 'igra')::uuid, v_dan) is not null then v_n := v_n + 1; end if;
    exception when invalid_text_representation or invalid_datetime_format or datetime_field_overflow then continue;
    end;
  end loop;
  return jsonb_build_object('preuzeto', v_n);
end $$;

-- Naknadno priznati odgovori koje igrač još nije vidio (svaki se vrati jednom).
create function public.moja_priznanja() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  with v as (
    update igra.igra_kategorije x set naknadno_novo = false
    from igra.igre g where g.id = x.igra_id and x.naknadno_novo and g.igrac in (select igra.moji_identiteti())
    returning g.dan, x.kategorija_id, x.odgovor, x.unos, x.km, x.istrazivac, x.naknadno
  )
  select coalesce(jsonb_agg(jsonb_build_object('d', v.dan, 'k', k.naziv, 'a', v.odgovor, 'inp', v.unos,
           'plus', v.km - (v.naknadno ->> 'prije')::int, 'ist', v.istrazivac) order by v.dan), '[]'::jsonb)
    into r from v join igra.kategorije k on k.id = v.kategorija_id;
  return r;
end $$;

-- Čeka li itko ponovnu presudu (baza se promijenila nakon nečijeg nepoznatog pokušaja).
create function public.naknadno_ceka() returns boolean
language sql stable security definer set search_path = '' as $$
  select igra.igrac() is not null and exists (select 1 from igra.naknadno_red)
$$;

-- Profil na ovom identitetu. Ključ profila i dalje zna samo igrač.
create function public.profil_povezi(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ja uuid := igra.igrac();
  v_profil uuid := igra.profil_kljucem(p ->> 'kljuc');
  g igra.igre;
begin
  if (select count(*) from igra.identiteti where profil_id = v_profil and igrac <> v_ja) >= 30 then
    raise exception 'Profil je već na 30 uređaja.' using errcode = 'P0001';
  end if;
  insert into igra.identiteti (igrac, profil_id) values (v_ja, v_profil) on conflict (igrac) do update set profil_id = excluded.profil_id;
  for g in select * from igra.igre where igrac = v_ja and nacin = 'dnevni' and zavrseno_at is not null order by dan loop
    perform igra.dan_u_profil(g);
  end loop;
  return jsonb_build_object('profil', igra.moj_profil(v_profil, igra.dan_igraca(p)));
end $$;

create function public.profil_odvezi() returns void
language sql security definer set search_path = '' as $$
  delete from igra.identiteti where igrac = igra.igrac()
$$;

-- Javna banka za vježbu bez veze: kategorije koje su već bile dnevni put i nisu više na rasporedu. Samo ona izlazi s odgovorima.
create function public.javna_banka() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(igra.kategorija_json(k.id) order by k.id), '[]'::jsonb) from igra.kategorije k
  where k.status = any (igra.posluzeni_statusi())
    and exists (select 1 from igra.raspored r where r.kategorija_id = k.id and r.dan < igra.danas() - 1)
    and not exists (select 1 from igra.raspored r where r.kategorija_id = k.id and r.dan >= igra.danas() - 1)
$$;

-- ===== 6. FUNKCIJE ZA SUCA (samo service_role, zove ih Edge funkcija) =====

create function public.sudac_kategorija(p_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('verzija', igra.verzija_banke(), 'kategorija', igra.kategorija_json(p_id))
$$;

-- Imena svih odgovora po kategorijama: unos koji je točno ime nečeg drugog ne dobiva prijedlog.
create function public.sudac_imenik() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('verzija', igra.verzija_banke(), 'imena', coalesce(jsonb_agg(z.imena), '[]'::jsonb)) from (
    select jsonb_agg(o.naziv order by o.redni) as imena from igra.odgovori o join igra.kategorije k on k.id = o.kategorija_id
    where k.status = any (igra.posluzeni_statusi()) group by o.kategorija_id) z
$$;

-- Upis presude. Odgovor igraču slaže baza; ako je kategoriju u međuvremenu zatvorilo drugo slanje, presuda se ne otkriva.
create function public.sudac_presudi(p_slanje uuid, p_stanje text, p_odgovor text, p_vise boolean, p_poruka text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s igra.slanja; x igra.igra_kategorije; g igra.igre;
  v_prijedlog text; v_prihvacen boolean;
begin
  select i.* into g from igra.igre i join igra.slanja z on z.igra_id = i.id where z.id = p_slanje for update of i;
  select * into s from igra.slanja where id = p_slanje for update;
  if s.id is null or s.stanje is not null or s.created_at < now() - interval '60 seconds' then
    raise exception 'Slanje nije otvoreno.' using errcode = 'P0001';
  end if;
  select * into x from igra.igra_kategorije where igra_id = s.igra_id and redni = s.redni for update;
  if x.kraj is not null then
    update igra.slanja set stanje = 'kasno' where id = s.id;
    return igra.odgovor_kategorije(x) || jsonb_build_object('odbijeno', case when x.ishod = 'isteklo' then 'isteklo' else 'gotovo' end);
  end if;
  if p_stanje not in ('tocno', 'pitaj', 'dvosmisleno', 'krivo', 'nema') or (s.potvrda_ne and p_stanje in ('pitaj', 'dvosmisleno')) then
    raise exception 'Neispravna presuda.' using errcode = 'P0001';
  end if;
  if p_stanje = 'pitaj' then
    if not exists (select 1 from igra.odgovori where kategorija_id = x.kategorija_id and naziv = p_odgovor) then raise exception 'Nepoznat odgovor.' using errcode = 'P0001'; end if;
    update igra.slanja set stanje = 'pitaj', prijedlog = p_odgovor, oznaka = gen_random_uuid(), oznaka_at = now() where id = s.id returning * into s;
    return jsonb_build_object('stanje', 'pitaj', 'prijedlog', s.prijedlog, 'oznaka', s.oznaka);
  end if;
  update igra.slanja set stanje = p_stanje where id = s.id;
  if p_stanje = 'dvosmisleno' then return jsonb_build_object('stanje', 'dvosmisleno'); end if;
  -- „Ne, pošalji kako piše”: uz pokušaj se pamti odbijeni prijedlog, a njegova oznaka više ne vrijedi
  if s.potvrda_ne then
    update igra.slanja set oznaka_iskoristena_at = now()
     where id = (select id from igra.slanja where igra_id = s.igra_id and redni = s.redni and stanje = 'pitaj' and unos = s.unos and oznaka_iskoristena_at is null
                 order by created_at desc limit 1)
    returning prijedlog, false into v_prijedlog, v_prihvacen;
  end if;
  if p_stanje = 'tocno' then
    x := igra.zatvori(g, x.redni, 'tocno', s.unos, s.sekunde, p_odgovor, p_vise, v_prijedlog, v_prihvacen);
    return igra.odgovor_kategorije(x);   -- zasebna naredba, da vidi upravo upisani zbroj
  end if;
  -- isti krivi odgovor broji se jednom: kad se presuda izgubi na putu, igra ga pošalje ponovno
  if not exists (select 1 from igra.pokusaji p where p.dan = g.dan and p.nacin = g.nacin and p.igra_id = g.id and p.kategorija_id = x.kategorija_id
                  and p.ishod in ('krivo_poznato', 'nepoznato') and lower(p.unos) = lower(s.unos)) then
    perform igra.upisi_pokusaj(g, x.kategorija_id, s.unos, case p_stanje when 'krivo' then 'krivo_poznato' else 'nepoznato' end, null, null, s.sekunde, null, v_prijedlog, v_prihvacen);
  end if;
  return jsonb_build_object('stanje', p_stanje) || case when p_stanje = 'krivo' then jsonb_build_object('poruka', coalesce(p_poruka, '')) else '{}'::jsonb end;
end $$;

create function public.sudac_naknadno_red(p_broj int default 200) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('igra', r.igra_id, 'redni', r.redni, 'kategorija', r.kategorija_id, 'promijenjeno', r.promijenjeno_at,
    'pokusaji', (select jsonb_agg(jsonb_build_object('n', p.n, 'u', p.unos) order by p.n) from (
        select unos, ishod, row_number() over (order by redni) as n from igra.pokusaji
        where igra_id = r.igra_id and kategorija_id = r.kategorija_id and ishod in ('krivo_poznato', 'nepoznato')) p where p.ishod = 'nepoznato'))), '[]'::jsonb)
  from (select * from igra.naknadno_red order by kategorija_id, igra_id limit least(greatest(coalesce(p_broj, 200), 1), 500)) r
$$;

-- p_priznato: [{n, odgovor, vise}] iz judgea. Vrijedi najbolji pokušaj, s bonusom za trenutak upisa; rezultat smije samo narasti.
-- Odgovor koji je prvi pronašao igrač (pronadjeno) nosi nagradu Istraživač, +100 km.
create function public.sudac_naknadno(p_igra uuid, p_redni int, p_promijenjeno timestamptz, p_priznato jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  g igra.igre; x igra.igra_kategorije; b record;
begin
  select * into g from igra.igre where id = p_igra for update;
  select * into x from igra.igra_kategorije where igra_id = p_igra and redni = p_redni for update;
  if x.kraj is null then return false; end if;
  update igra.igra_kategorije set presudeno_at = greatest(presudeno_at, p_promijenjeno) where igra_id = p_igra and redni = p_redni;
  select z.n, z.unos, z.sekunde, o.naziv, o.razina, igra.vozilo(k.razine, o.razina) as vozilo, igra.bonus(z.sekunde) as bonus, o.pronadjeno is not null as ist, coalesce(r.vise, false) as vise,
         (round(igra.km_vozila(igra.vozilo(k.razine, o.razina)) * igra.bonus(z.sekunde)) + case when o.pronadjeno is not null then 100 else 0 end)::int as km
    into b
    from jsonb_to_recordset(p_priznato) as r(n int, odgovor text, vise boolean)
    join (select unos, sekunde, ishod, row_number() over (order by redni) as n from igra.pokusaji
          where igra_id = p_igra and kategorija_id = x.kategorija_id and ishod in ('krivo_poznato', 'nepoznato')) z on z.n = r.n and z.ishod = 'nepoznato'
    join igra.odgovori o on o.kategorija_id = x.kategorija_id and o.naziv = r.odgovor
    join igra.kategorije k on k.id = o.kategorija_id
   order by km desc, z.n limit 1;
  if b.n is null or b.km <= x.km then return false; end if;
  update igra.igra_kategorije
     set ishod = 'tocno', unos = b.unos, odgovor = b.naziv, razina = b.razina, vozilo = b.vozilo, sekunde = b.sekunde, bonus = b.bonus, vise = b.vise,
         istrazivac = b.ist, km = least(400, b.km), krivih = b.n - 1, naknadno_novo = true,
         naknadno = jsonb_build_object('prije', x.km, 'bio', x.odgovor, 'kad', igra.danas())
   where igra_id = p_igra and redni = p_redni;
  perform igra.zbroji(p_igra);
  return true;
end $$;

-- ===== 7. OKIDAČI I STARI TIJEK =====

create function igra.sadrzaj_promijenjen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    insert into igra.sadrzaj (kategorija_id, promijenjeno_at) select distinct n.kategorija_id, clock_timestamp() from stare n join igra.kategorije k on k.id = n.kategorija_id
    on conflict (kategorija_id) do update set promijenjeno_at = excluded.promijenjeno_at;
  else
    insert into igra.sadrzaj (kategorija_id, promijenjeno_at) select distinct kategorija_id, clock_timestamp() from nove
    on conflict (kategorija_id) do update set promijenjeno_at = excluded.promijenjeno_at;
  end if;
  return null;
end $$;
create trigger sadrzaj_novi    after insert on igra.odgovori referencing new table as nove for each statement execute function igra.sadrzaj_promijenjen();
create trigger sadrzaj_izmjena after update on igra.odgovori referencing new table as nove for each statement execute function igra.sadrzaj_promijenjen();
create trigger sadrzaj_brisan  after delete on igra.odgovori referencing old table as stare for each statement execute function igra.sadrzaj_promijenjen();

-- Dok stara inačica igre još radi, ne smije prepisati dan koji je izračunao poslužitelj.
create or replace function public.profil_dani_spremi(p jsonb)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_dan date := igra.dan_igraca(p);
  v_novi boolean;
  v_n int;
begin
  if jsonb_typeof(p -> 'dani') <> 'array' or jsonb_array_length(p -> 'dani') > 400 then
    raise exception 'Neispravni dani.' using errcode = 'P0001';
  end if;
  select created_at > now() - interval '1 day' into v_novi from igra.profili where id = v_id;
  insert into igra.profil_dani as t (profil_id, dan, km, tocnih, pokusaja, podaci)
  select distinct on (x.dan) v_id, x.dan, x.km, x.tocnih, x.pokusaja, x.podaci
  from (
    select (e ->> 'dan')::date as dan,
           least(greatest(coalesce((e ->> 'km')::int, 0), 0), 1200)::smallint as km,
           least(greatest(coalesce((e ->> 'tocnih')::int, 0), 0), 8)::smallint as tocnih,
           least(greatest(coalesce((e ->> 'pokusaja')::int, 0), 0), 1000)::smallint as pokusaja,
           case when jsonb_typeof(e -> 'podaci') = 'object' and length((e -> 'podaci')::text) <= 30000 then e -> 'podaci' end as podaci
    from jsonb_array_elements(p -> 'dani') e
  ) x
  where x.dan >= igra.pocetak() and x.dan <= igra.danas() + 1 and (v_novi or x.dan >= igra.danas() - 8)
  order by x.dan, x.km desc
  on conflict (profil_id, dan) do update set
    tocnih = case when excluded.km >= t.km then excluded.tocnih else t.tocnih end,
    pokusaja = case when excluded.km >= t.km then excluded.pokusaja else t.pokusaja end,
    podaci = case when excluded.km >= t.km then coalesce(excluded.podaci, t.podaci) else t.podaci end,
    km = greatest(t.km, excluded.km),
    updated_at = now()
  where t.igra_id is null;
  get diagnostics v_n = row_count;
  return jsonb_build_object('spremljeno', v_n, 'profil', igra.moj_profil(v_id, v_dan));
end $function$;

-- Čišćenje radnih zapisa. Ne pokreće se samo; prijedlog je jednom tjedno (agent ili pg_cron). Pokušaji i rezultati ostaju.
-- Prijave bez ijedne igre u zadnjih 30 dana i bez profila nemaju što izgubiti. Opći Supabaseov savjet (brisati sve anonimne
-- prijave starije od 30 dana) ovdje ne vrijedi: s njima bi nestale vatrice igrača bez profila.
create function igra.pocisti() returns jsonb
language plpgsql set search_path = '' as $$
declare v_s int; v_v int; v_p int;
begin
  delete from igra.slanja where created_at < now() - interval '7 days'; get diagnostics v_s = row_count;
  delete from igra.igre where nacin = 'vjezba' and created_at < now() - interval '30 days'; get diagnostics v_v = row_count;
  delete from auth.users u where u.is_anonymous and u.created_at < now() - interval '30 days'
    and not exists (select 1 from igra.identiteti i where i.igrac = u.id)
    and not exists (select 1 from igra.igre g where g.igrac = u.id and (g.zavrseno_at is not null or g.created_at > now() - interval '30 days'));
  get diagnostics v_p = row_count;
  return jsonb_build_object('slanja', v_s, 'vjezbe', v_v, 'prijave', v_p);
end $$;

-- ===== 8. PRAVA =====
-- Zadana prava Supabasea daju EXECUTE na svaku novu funkciju u shemi public i ulogama anon i authenticated, pa se najprije sve oduzme.

revoke all on all tables in schema igra from public, anon, authenticated, service_role;
revoke all on all functions in schema igra from public, anon, authenticated, service_role;

revoke all on function
  public.put_dana(date, uuid), public.put_vjezbe(text[]), public.pocni_kategoriju(uuid, text), public.posalji_unos(uuid, text, text, boolean),
  public.potvrdi_prijedlog(uuid, text, text, uuid), public.zavrsi_kategoriju(uuid, text), public.rezultat_kategorije(uuid, text),
  public.moji_dani(jsonb), public.preuzmi_stare_dane(jsonb), public.moja_priznanja(), public.naknadno_ceka(), public.profil_povezi(jsonb), public.profil_odvezi(), public.javna_banka(),
  public.sudac_kategorija(text), public.sudac_imenik(), public.sudac_presudi(uuid, text, text, boolean, text),
  public.sudac_naknadno_red(int), public.sudac_naknadno(uuid, int, timestamptz, jsonb)
from public, anon, authenticated, service_role;

grant execute on function
  public.put_dana(date, uuid), public.put_vjezbe(text[]), public.pocni_kategoriju(uuid, text), public.posalji_unos(uuid, text, text, boolean),
  public.potvrdi_prijedlog(uuid, text, text, uuid), public.zavrsi_kategoriju(uuid, text), public.rezultat_kategorije(uuid, text),
  public.moji_dani(jsonb), public.preuzmi_stare_dane(jsonb), public.moja_priznanja(), public.naknadno_ceka(), public.profil_povezi(jsonb), public.profil_odvezi()
to authenticated;

grant execute on function public.javna_banka() to anon;

grant execute on function
  public.sudac_kategorija(text), public.sudac_imenik(), public.sudac_presudi(uuid, text, text, boolean, text),
  public.sudac_naknadno_red(int), public.sudac_naknadno(uuid, int, timestamptz, jsonb)
to service_role;

comment on function public.put_dana(date, uuid) is 'Prijavljeni igrač: njegov dnevni put za dan, bez odgovora.';
comment on function public.put_vjezbe(text[]) is 'Prijavljeni igrač: nova vježba, bez odgovora; broj na sat je ograničen.';
comment on function public.pocni_kategoriju(uuid, text) is 'Prijavljeni igrač: pitanje sljedeće kategorije; od poziva teče vrijeme.';
comment on function public.posalji_unos(uuid, text, text, boolean) is 'Prijavljeni igrač (kroz Edge funkciju sudac): prijem odgovora, ne otkriva točnost.';
comment on function public.potvrdi_prijedlog(uuid, text, text, uuid) is 'Prijavljeni igrač: Da na „Misliš na X?” jednokratnom oznakom.';
comment on function public.zavrsi_kategoriju(uuid, text) is 'Prijavljeni igrač: preskočeno ili isteklo.';
comment on function public.rezultat_kategorije(uuid, text) is 'Prijavljeni igrač: popis odgovora kategorije koju je završio.';
comment on function public.javna_banka() is 'Javno: kategorije koje su već bile dnevni put, za vježbu bez veze.';
