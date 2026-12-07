-- Profili hodočasnika, vatrice (završeni dnevni putovi, dani zaredom) i praćenje.
-- Prijava bez e-pošte: igrač dobije tajni ključ, a baza čuva samo njegov SHA-256 sažetak.
-- Igra i dalje smije samo pozvati javne funkcije; tablice se izvana ne mogu čitati.

create table igra.profili (
  id uuid primary key default gen_random_uuid(),
  nadimak text not null,
  kljuc_hash bytea not null unique,
  kod text not null unique,
  trazljiv boolean not null default false,
  izgled jsonb not null default '{}'::jsonb,
  ormar jsonb,
  created_at timestamptz not null default now(),
  constraint profili_nadimak_duljina check (char_length(nadimak) between 3 and 20),
  constraint profili_kod_oblik check (kod ~ '^[A-Z2-9]{6}$')
);
create unique index profili_nadimak_jedinstven on igra.profili (lower(nadimak));
comment on table igra.profili is 'Profil hodočasnika: nadimak, izgled lika i ormar. Bez imena i e-pošte. Ključ za prijavu čuva se samo kao SHA-256 sažetak. kod služi za praćenje (poveznica #prati-KOD). trazljiv: smije li se profil pronaći po nadimku.';

create table igra.profil_dani (
  profil_id uuid not null references igra.profili (id) on delete cascade,
  dan date not null,
  km smallint not null check (km between 0 and 1200),
  tocnih smallint not null check (tocnih between 0 and 8),
  pokusaja smallint not null check (pokusaja between 0 and 1000),
  podaci jsonb,
  updated_at timestamptz not null default now(),
  primary key (profil_id, dan)
);
comment on table igra.profil_dani is 'Završeni dnevni putovi igrača s profilom. Svaki dan je jedna vatrica, a dani zaredom su niz. podaci = zapis dana iz preglednika (za ormar i drugi uređaj).';

create table igra.pracenja (
  pratitelj uuid not null references igra.profili (id) on delete cascade,
  prati uuid not null references igra.profili (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (pratitelj, prati),
  constraint pracenja_ne_sebe check (pratitelj <> prati)
);
create index pracenja_prati_idx on igra.pracenja (prati);
comment on table igra.pracenja is 'Tko koga prati. Praćenje je jednostrano, kao na Duolingu.';

alter table igra.profili enable row level security;
alter table igra.profil_dani enable row level security;
alter table igra.pracenja enable row level security;

-- ===== POMOĆNE FUNKCIJE (samo unutar baze) =====

-- Slova bez I, O, 0 i 1 (da se ne zamijene): 32 znaka, 5 bitova po znaku. Ključ ima 20 znakova (100 bitova).
create function igra.nasumicno(p_duljina int) returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', (get_byte(x.b, i) % 32) + 1, 1), '' order by i)
  from (select extensions.gen_random_bytes(p_duljina) as b) x, generate_series(0, p_duljina - 1) i
$$;

create function igra.cisti_kljuc(p_kljuc text) returns text
language sql immutable set search_path = '' as $$
  select upper(regexp_replace(coalesce(p_kljuc, ''), '[^A-Za-z0-9]', '', 'g'))
$$;

create function igra.sazetak_kljuca(p_kljuc text) returns bytea
language sql immutable set search_path = '' as $$
  select sha256(convert_to(igra.cisti_kljuc(p_kljuc), 'UTF8'))
$$;

create function igra.oblik_kljuca(p_kljuc text) returns text
language sql immutable set search_path = '' as $$
  select substr(p_kljuc, 1, 5) || '-' || substr(p_kljuc, 6, 5) || '-' || substr(p_kljuc, 11, 5) || '-' || substr(p_kljuc, 16, 5)
$$;

create function igra.profil_kljucem(p_kljuc text) returns uuid
language plpgsql stable set search_path = '' as $$
declare v uuid;
begin
  if char_length(igra.cisti_kljuc(p_kljuc)) = 20 then
    select id into v from igra.profili where kljuc_hash = igra.sazetak_kljuca(p_kljuc);
  end if;
  if v is null then raise exception 'Ključ nije prepoznat.' using errcode = 'P0001', hint = 'kljuc'; end if;
  return v;
end $$;

create function igra.provjeri_nadimak(p text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v text := regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g');
  g text;
begin
  if char_length(v) < 3 or char_length(v) > 20 then
    raise exception 'Nadimak treba imati od 3 do 20 znakova.' using errcode = 'P0001';
  end if;
  if v !~ '^[A-Za-zČĆŽŠĐčćžšđ0-9][A-Za-zČĆŽŠĐčćžšđ0-9 ._-]*$' then
    raise exception 'U nadimku smiju biti slova, brojke, razmak, točka, crtica i podvlaka.' using errcode = 'P0001';
  end if;
  g := translate(regexp_replace(translate(lower(v), 'čćžšđ', 'cczsd'), '[^a-z0-9]', '', 'g'), '013457', 'oieast');
  if g in ('isus', 'krist', 'isuskrist', 'kristisus', 'bog', 'gospa', 'duhsveti', 'svetiduh', 'sotona', 'admin', 'administrator',
           'moderator', 'hodocasnik', 'hodocasnica')
     or g ~ '(kurac|kurc|picka|pick[eiou]|jeb|sranj|kurv|peder|drolj|govn|fuck|shit|cunt|nigg|hitler|nazi|ustas|cetnik|satan|seks|porn|bitch|penis|vagin|dildo|kokain|heroin)' then
    raise exception 'Odaberi drugi nadimak.' using errcode = 'P0001';
  end if;
  return v;
end $$;

create function igra.provjeri_izgled(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p) = 'object' then
    (select coalesce(jsonb_object_agg(e.k, e.v), '{}'::jsonb) from jsonb_each_text(p) e(k, v)
      where e.k in ('lik', 'kapa', 'sal', 'odjeca', 'oprema') and e.v ~ '^[a-z]{1,16}$')
  else '{}'::jsonb end
$$;

create function igra.provjeri_ormar(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p) = 'object' and length(p::text) <= 8000 then p end
$$;

create function igra.pocetak() returns date
language sql stable set search_path = '' as $$
  select coalesce((select (vrijednost #>> '{}')::date from igra.postavke where kljuc = 'pocetak'), date '2026-11-29')
$$;

-- Dan igrača (njegov lokalni datum), najviše jedan dan od današnjeg u Zagrebu.
create function igra.dan_igraca(p jsonb) returns date
language plpgsql stable set search_path = '' as $$
declare v date;
begin
  begin v := (p ->> 'dan')::date; exception when others then v := null; end;
  if v is null or v < igra.danas() - 1 or v > igra.danas() + 1 then v := igra.danas(); end if;
  return v;
end $$;

-- Niz: dani zaredom do zadanog dana. Ako danas još nije odigran, niz od jučer i dalje vrijedi.
create function igra.niz(p_profil uuid, p_dan date) returns int
language sql stable set search_path = '' as $$
  with d as (
    select dan, dan - (row_number() over (order by dan))::int as grp
    from igra.profil_dani where profil_id = p_profil and dan <= p_dan
  ), z as (select dan, grp from d order by dan desc limit 1)
  select coalesce((select count(*)::int from d, z where d.grp = z.grp and z.dan >= p_dan - 1), 0)
$$;

create function igra.najdulji_niz(p_profil uuid) returns int
language sql stable set search_path = '' as $$
  select coalesce(max(n), 0) from (
    select count(*)::int as n
    from (select dan - (row_number() over (order by dan))::int as grp from igra.profil_dani where profil_id = p_profil) x
    group by grp) y
$$;

-- Ono što vide drugi: nadimak, lik, niz, vatrice, kilometri danas i u zadnjih 7 dana. Nikad odgovori.
create function igra.sazetak_profila(p_id uuid, p_dan date) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'nadimak', p.nadimak, 'izgled', p.izgled,
    'niz', igra.niz(p.id, p_dan),
    'vatrice', (select count(*) from igra.profil_dani d where d.profil_id = p.id and d.dan <= p_dan),
    'danas', (select d.km from igra.profil_dani d where d.profil_id = p.id and d.dan = p_dan),
    'tjedan', (select coalesce(sum(d.km), 0) from igra.profil_dani d where d.profil_id = p.id and d.dan between p_dan - 6 and p_dan))
  from igra.profili p where p.id = p_id
$$;

create function igra.moj_profil(p_id uuid, p_dan date) returns jsonb
language sql stable set search_path = '' as $$
  select igra.sazetak_profila(p.id, p_dan) || jsonb_build_object(
    'kod', p.kod, 'trazljiv', p.trazljiv, 'ormar', p.ormar, 'najdulji', igra.najdulji_niz(p.id),
    'pratim', (select count(*) from igra.pracenja r where r.pratitelj = p.id),
    'prate_me', (select count(*) from igra.pracenja r where r.prati = p.id))
  from igra.profili p where p.id = p_id
$$;

revoke all on function igra.nasumicno(int), igra.cisti_kljuc(text), igra.sazetak_kljuca(text), igra.oblik_kljuca(text),
  igra.profil_kljucem(text), igra.provjeri_nadimak(text), igra.provjeri_izgled(jsonb), igra.provjeri_ormar(jsonb),
  igra.pocetak(), igra.dan_igraca(jsonb), igra.niz(uuid, date), igra.najdulji_niz(uuid), igra.sazetak_profila(uuid, date),
  igra.moj_profil(uuid, date) from public;

-- ===== JAVNE FUNKCIJE =====

create function public.profil_novi(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_nadimak text := igra.provjeri_nadimak(p ->> 'nadimak');
  v_dan date := igra.dan_igraca(p);
  v_kljuc text := igra.nasumicno(20);
  v_kod text;
  v_id uuid;
begin
  if (select count(*) from igra.profili where created_at > now() - interval '1 minute') >= 60 then
    raise exception 'Upravo nastaje puno novih profila. Pokušaj ponovno za minutu.' using errcode = 'P0001';
  end if;
  if exists (select 1 from igra.profili where lower(nadimak) = lower(v_nadimak)) then
    raise exception 'Taj je nadimak zauzet. Odaberi drugi.' using errcode = 'P0001';
  end if;
  for i in 1..5 loop
    v_kod := igra.nasumicno(6);
    begin
      insert into igra.profili (nadimak, kljuc_hash, kod, trazljiv, izgled, ormar)
      values (v_nadimak, igra.sazetak_kljuca(v_kljuc), v_kod, coalesce((p ->> 'trazljiv')::boolean, false),
              igra.provjeri_izgled(p -> 'izgled'), igra.provjeri_ormar(p -> 'ormar'))
      returning id into v_id;
      exit;
    exception when unique_violation then
      if exists (select 1 from igra.profili where lower(nadimak) = lower(v_nadimak)) then
        raise exception 'Taj je nadimak zauzet. Odaberi drugi.' using errcode = 'P0001';
      end if;
    end;
  end loop;
  if v_id is null then raise exception 'Profil nije spremljen. Pokušaj ponovno.' using errcode = 'P0001'; end if;
  return jsonb_build_object('kljuc', igra.oblik_kljuca(v_kljuc), 'profil', igra.moj_profil(v_id, v_dan));
end $$;

-- Prijava i usklađivanje: igrač javlja koje završene dane ima u pregledniku (dan i km),
-- a baza vraća dane koje on nema (ili ima s manje km) i popis dana koje treba poslati.
create function public.profil_ja(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_dan date := igra.dan_igraca(p);
  v_lok jsonb := case when jsonb_typeof(p -> 'lokalno') = 'array' and jsonb_array_length(p -> 'lokalno') <= 2000 then p -> 'lokalno' else '[]'::jsonb end;
begin
  return jsonb_build_object(
    'profil', igra.moj_profil(v_id, v_dan),
    'dani', (select coalesce(jsonb_agg(jsonb_build_object('dan', d.dan, 'km', d.km, 'tocnih', d.tocnih, 'pokusaja', d.pokusaja, 'podaci', d.podaci) order by d.dan), '[]'::jsonb)
             from igra.profil_dani d
             left join (select (e ->> 'd')::date as dan, max((e ->> 'km')::int) as km from jsonb_array_elements(v_lok) e group by 1) l on l.dan = d.dan
             where d.profil_id = v_id and d.podaci is not null and (l.dan is null or l.km < d.km)),
    'posalji', (select coalesce(jsonb_agg(l.dan order by l.dan), '[]'::jsonb)
                from (select (e ->> 'd')::date as dan, max((e ->> 'km')::int) as km from jsonb_array_elements(v_lok) e group by 1) l
                left join igra.profil_dani d on d.profil_id = v_id and d.dan = l.dan
                where d.dan is null or d.km < l.km));
end $$;

-- Spremanje završenih dnevnih putova. Kilometri dana smiju samo narasti (kao kod naknadno priznatih odgovora).
-- Stariji dani (više od 8 dana) primaju se samo prvi dan profila, kad igrač prenosi svoj dosadašnji put.
create function public.profil_dani_spremi(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
    updated_at = now();
  get diagnostics v_n = row_count;
  return jsonb_build_object('spremljeno', v_n, 'profil', igra.moj_profil(v_id, v_dan));
end $$;

create function public.profil_spremi(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_nadimak text;
begin
  if p ? 'nadimak' then
    v_nadimak := igra.provjeri_nadimak(p ->> 'nadimak');
    if exists (select 1 from igra.profili where lower(nadimak) = lower(v_nadimak) and id <> v_id) then
      raise exception 'Taj je nadimak zauzet. Odaberi drugi.' using errcode = 'P0001';
    end if;
  end if;
  update igra.profili set
    nadimak = coalesce(v_nadimak, nadimak),
    trazljiv = case when p ? 'trazljiv' then coalesce((p ->> 'trazljiv')::boolean, trazljiv) else trazljiv end,
    izgled = case when p ? 'izgled' then igra.provjeri_izgled(p -> 'izgled') else izgled end,
    ormar = case when p ? 'ormar' then coalesce(igra.provjeri_ormar(p -> 'ormar'), ormar) else ormar end
  where id = v_id;
  return jsonb_build_object('profil', igra.moj_profil(v_id, igra.dan_igraca(p)));
exception when unique_violation then
  raise exception 'Taj je nadimak zauzet. Odaberi drugi.' using errcode = 'P0001';
end $$;

-- Novi ključ: stari odmah prestaje vrijediti (na svim uređajima).
create function public.profil_novi_kljuc(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_kljuc text := igra.nasumicno(20);
begin
  update igra.profili set kljuc_hash = igra.sazetak_kljuca(v_kljuc) where id = v_id;
  return jsonb_build_object('kljuc', igra.oblik_kljuca(v_kljuc));
end $$;

create function public.profil_obrisi(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
begin
  delete from igra.profili where id = v_id;   -- dani i praćenja brišu se s profilom
  return jsonb_build_object('obrisano', true);
end $$;

-- Pozivnica: tko ima kod, vidi nadimak, lik i vatrice (bez ključa).
create function public.profil_po_kodu(p jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select igra.sazetak_profila(id, igra.dan_igraca(p)) from igra.profili
  where kod = igra.cisti_kljuc(p ->> 'kod')
$$;

create function public.prati(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_cilj uuid;
begin
  if p ? 'kod' then
    select id into v_cilj from igra.profili where kod = igra.cisti_kljuc(p ->> 'kod');
    if v_cilj is null then raise exception 'Nema hodočasnika s tim kodom.' using errcode = 'P0001'; end if;
  else
    begin v_cilj := (p ->> 'id')::uuid; exception when others then v_cilj := null; end;
    -- bez koda samo profil koji se smije pronaći ili onaj koji već prati tebe (uzvrati praćenje)
    if v_cilj is null or not exists (
      select 1 from igra.profili x where x.id = v_cilj
        and (x.trazljiv or exists (select 1 from igra.pracenja r where r.pratitelj = v_cilj and r.prati = v_id))) then
      raise exception 'Tog hodočasnika možeš zapratiti samo pomoću njegova koda.' using errcode = 'P0001';
    end if;
  end if;
  if v_cilj = v_id then raise exception 'To je tvoj kod.' using errcode = 'P0001'; end if;
  if (select count(*) from igra.pracenja where pratitelj = v_id) >= 300 then
    raise exception 'Već pratiš 300 hodočasnika.' using errcode = 'P0001';
  end if;
  insert into igra.pracenja (pratitelj, prati) values (v_id, v_cilj) on conflict do nothing;
  return igra.sazetak_profila(v_cilj, igra.dan_igraca(p)) || jsonb_build_object('pratim', true);
end $$;

create function public.ne_prati(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
begin
  delete from igra.pracenja where pratitelj = v_id and prati::text = (p ->> 'id');
end $$;

create function public.ukloni_pratitelja(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
begin
  delete from igra.pracenja where prati = v_id and pratitelj::text = (p ->> 'id');
end $$;

create function public.prijatelji(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_dan date := igra.dan_igraca(p);
begin
  return jsonb_build_object(
    'ja', igra.moj_profil(v_id, v_dan),
    'pratim', (select coalesce(jsonb_agg(igra.sazetak_profila(r.prati, v_dan)
                 || jsonb_build_object('prati_mene', exists (select 1 from igra.pracenja x where x.pratitelj = r.prati and x.prati = v_id))
                 order by r.created_at), '[]'::jsonb)
               from igra.pracenja r where r.pratitelj = v_id),
    'prate_me', (select coalesce(jsonb_agg(igra.sazetak_profila(r.pratitelj, v_dan)
                   || jsonb_build_object('pratim', exists (select 1 from igra.pracenja x where x.pratitelj = v_id and x.prati = r.pratitelj))
                   order by r.created_at desc), '[]'::jsonb)
                 from igra.pracenja r where r.prati = v_id));
end $$;

-- Pretraga po početku nadimka, samo među profilima koji su to dopustili.
create function public.trazi_hodocasnike(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_dan date := igra.dan_igraca(p);
  v_q text := regexp_replace(btrim(coalesce(p ->> 'q', '')), '\s+', ' ', 'g');
begin
  if char_length(v_q) < 3 then return '[]'::jsonb; end if;
  v_q := replace(replace(replace(lower(v_q), '\', '\\'), '%', '\%'), '_', '\_');
  return (select coalesce(jsonb_agg(igra.sazetak_profila(x.id, v_dan)
            || jsonb_build_object('pratim', exists (select 1 from igra.pracenja r where r.pratitelj = v_id and r.prati = x.id))
            order by char_length(x.nadimak), x.nadimak), '[]'::jsonb)
          from (select id, nadimak from igra.profili
                where trazljiv and id <> v_id and lower(nadimak) like v_q || '%'
                order by char_length(nadimak), nadimak limit 10) x);
end $$;

revoke all on function public.profil_novi(jsonb), public.profil_ja(jsonb), public.profil_dani_spremi(jsonb), public.profil_spremi(jsonb),
  public.profil_novi_kljuc(jsonb), public.profil_obrisi(jsonb), public.profil_po_kodu(jsonb), public.prati(jsonb),
  public.ne_prati(jsonb), public.ukloni_pratitelja(jsonb), public.prijatelji(jsonb), public.trazi_hodocasnike(jsonb)
  from public, anon, authenticated;
grant execute on function public.profil_novi(jsonb), public.profil_ja(jsonb), public.profil_dani_spremi(jsonb), public.profil_spremi(jsonb),
  public.profil_novi_kljuc(jsonb), public.profil_obrisi(jsonb), public.profil_po_kodu(jsonb), public.prati(jsonb),
  public.ne_prati(jsonb), public.ukloni_pratitelja(jsonb), public.prijatelji(jsonb), public.trazi_hodocasnike(jsonb)
  to anon, service_role;

comment on function public.profil_novi(jsonb) is 'Javno: novi profil hodočasnika (nadimak, izgled, ormar). Vraća ključ samo ovaj put.';
comment on function public.profil_ja(jsonb) is 'Javno uz ključ: moj profil, dani koje preglednik nema i dani koje treba poslati.';
comment on function public.profil_dani_spremi(jsonb) is 'Javno uz ključ: spremi završene dnevne putove (km smiju samo narasti).';
comment on function public.profil_spremi(jsonb) is 'Javno uz ključ: nadimak, pretraga po nadimku, izgled i ormar.';
comment on function public.profil_novi_kljuc(jsonb) is 'Javno uz ključ: novi ključ, stari prestaje vrijediti.';
comment on function public.profil_obrisi(jsonb) is 'Javno uz ključ: briše profil, dane i praćenja.';
comment on function public.profil_po_kodu(jsonb) is 'Javno: sažetak profila za pozivnicu (nadimak, lik, vatrice).';
comment on function public.prati(jsonb) is 'Javno uz ključ: zaprati po kodu, ili po id-u ako je profil tražljiv ili već prati tebe.';
comment on function public.ne_prati(jsonb) is 'Javno uz ključ: prestani pratiti.';
comment on function public.ukloni_pratitelja(jsonb) is 'Javno uz ključ: makni nekoga tko te prati.';
comment on function public.prijatelji(jsonb) is 'Javno uz ključ: koga pratim i tko prati mene, s vatricama i km.';
comment on function public.trazi_hodocasnike(jsonb) is 'Javno uz ključ: pretraga po početku nadimka, samo tražljivi profili.';
