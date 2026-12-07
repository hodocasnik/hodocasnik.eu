alter table igra.pokusaji add constraint pokusaji_jednom unique (dan, nacin, igra_id, kategorija_id, redni);

insert into igra.postavke (kljuc, vrijednost, opis) values
  ('posluzi_statuse', '["u_banci", "odobreno"]', 'Statusi kategorija koje igra nudi. Za javnu objavu ostaviti samo "odobreno".'),
  ('pocetak', '"2026-11-29"', 'Prvi dnevni put (dan #1).');

create function igra.danas() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Zagreb')::date
$$;

create function igra.posluzeni_statusi() returns text[] language sql stable set search_path = '' as $$
  select coalesce(
    (select array(select jsonb_array_elements_text(p.vrijednost)) from igra.postavke p where p.kljuc = 'posluzi_statuse'),
    array['u_banci', 'odobreno'])
$$;

create function igra.kategorija_json(p_id text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
      'id', k.id, 'k', k.naziv, 'tema', k.tema, 'skupina', k.skupina, 'q', k.pitanje,
      'a', coalesce((select jsonb_agg(o.naziv || '|' || o.razina || '|' || o.izvor || '|' || o.uzorci
                                      || case when o.napomena <> '' then '|' || o.napomena else '' end order by o.redni)
                     from igra.odgovori o where o.kategorija_id = k.id), '[]'::jsonb),
      'w', coalesce((select jsonb_agg(w.uzorci || '|' || w.objasnjenje order by w.redni)
                     from igra.krivi_odgovori w where w.kategorija_id = k.id), '[]'::jsonb))
    || case when k.razine = 7 then jsonb_build_object('razine', 7) else '{}'::jsonb end
    || case when k.serija is not null then jsonb_build_object('serija', k.serija) else '{}'::jsonb end
  from igra.kategorije k where k.id = p_id
$$;

create function igra.humor_json() returns jsonb language sql stable set search_path = '' as $$
  with s as (select * from igra.sale where odobreno)
  select jsonb_build_object(
    'krivo',   coalesce((select jsonb_agg(tekst order by redni, id) from s where vrsta = 'krivo'), '[]'::jsonb),
    'isteklo', coalesce((select jsonb_agg(tekst order by redni, id) from s where vrsta = 'isteklo'), '[]'::jsonb),
    'brzo',    coalesce((select jsonb_agg(tekst order by redni, id) from s where vrsta = 'brzo'), '[]'::jsonb),
    'kraj',    coalesce((select jsonb_agg(tekst order by redni, id) from s where vrsta = 'kraj'), '[]'::jsonb),
    'vozilo',  coalesce((select jsonb_object_agg(kljuc, t) from
                 (select kljuc, jsonb_agg(tekst order by redni, id) t from s where vrsta = 'vozilo' group by kljuc) x), '{}'::jsonb),
    'usput',   coalesce((select jsonb_object_agg(kljuc, tekst) from
                 (select distinct on (kljuc) kljuc, tekst from s where vrsta = 'usput' order by kljuc, redni, id) x), '{}'::jsonb))
$$;

create function igra.dan_kategorije(p_dan date) returns text[] language plpgsql stable set search_path = '' as $$
declare
  v_stat text[] := igra.posluzeni_statusi();
  v_ids text[];
  v_extra text[];
  v_sk text;
  v_need int;
begin
  select coalesce(array_agg(r.kategorija_id order by r.mjesto), '{}') into v_ids
  from igra.raspored r join igra.kategorije k on k.id = r.kategorija_id
  where r.dan = p_dan and k.status = any (v_stat);
  if cardinality(v_ids) >= 8 then return v_ids[1:8]; end if;
  foreach v_sk in array array['Krist i Biblija', 'Crkva i sveci', 'Liturgija i molitva', 'Zaigrano'] loop
    select 2 - count(*) into v_need from igra.kategorije where id = any (v_ids) and skupina = v_sk;
    if v_need > 0 then
      select array_agg(id) into v_extra from (
        select id from igra.kategorije
        where skupina = v_sk and status = any (v_stat) and not (id = any (v_ids))
        order by md5(p_dan::text || id) limit v_need) x;
      v_ids := v_ids || coalesce(v_extra, '{}');
    end if;
  end loop;
  if cardinality(v_ids) < 8 then
    select array_agg(id) into v_extra from (
      select id from igra.kategorije
      where status = any (v_stat) and not (id = any (v_ids))
      order by md5(p_dan::text || id) limit 8 - cardinality(v_ids)) x;
    v_ids := v_ids || coalesce(v_extra, '{}');
  end if;
  return v_ids;
end $$;

create function public.dnevni_put(p_dan date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_ids text[];
  v_stat text[] := igra.posluzeni_statusi();
begin
  if p_dan is null or p_dan > igra.danas() + 1 or p_dan < date '2026-11-01' then
    raise exception 'Dan % nije dostupan.', p_dan using errcode = 'P0001';
  end if;
  v_ids := igra.dan_kategorije(p_dan);
  return jsonb_build_object(
    'dan', p_dan,
    'kategorije', (select coalesce(jsonb_agg(igra.kategorija_json(t.id) order by t.ord), '[]'::jsonb)
                   from unnest(v_ids) with ordinality as t(id, ord)),
    'humor', igra.humor_json(),
    'razine_banke', (select coalesce(jsonb_agg(distinct jsonb_build_array(k.razine, o.razina)), '[]'::jsonb)
                     from igra.kategorije k join igra.odgovori o on o.kategorija_id = k.id
                     where k.status = any (v_stat)));
end $$;

create function public.vjezba(p_broj int default 8) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_n int := least(greatest(coalesce(p_broj, 8), 1), 16);
  v_stat text[] := igra.posluzeni_statusi();
begin
  return jsonb_build_object('kategorije', (
    select coalesce(jsonb_agg(igra.kategorija_json(x.id)), '[]'::jsonb) from (
      select k.id from igra.kategorije k
      where k.status = any (v_stat) and exists (select 1 from igra.odgovori o where o.kategorija_id = k.id)
      order by exists (select 1 from igra.raspored r where r.kategorija_id = k.id
                       and r.dan between igra.danas() and igra.danas() + 7), random()
      limit v_n) x));
end $$;

create function public.zabiljezi(p jsonb) returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_dan date := (p ->> 'dan')::date;
  v_nacin text := p ->> 'nacin';
  v_igra uuid := (p ->> 'igra')::uuid;
  v_kat text := p ->> 'kategorija';
begin
  if v_dan is null or v_dan < igra.danas() - 1 or v_dan > igra.danas() + 1 then raise exception 'Neispravan dan.' using errcode = 'P0001'; end if;
  if v_nacin not in ('dnevni', 'vjezba') or v_igra is null then raise exception 'Neispravan upis.' using errcode = 'P0001'; end if;
  if jsonb_typeof(p -> 'pokusaji') <> 'array' or jsonb_array_length(p -> 'pokusaji') not between 1 and 40 then
    raise exception 'Neispravni pokušaji.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from igra.kategorije where id = v_kat and status = any (igra.posluzeni_statusi())) then
    raise exception 'Nepoznata kategorija.' using errcode = 'P0001';
  end if;
  insert into igra.pokusaji (dan, nacin, igra_id, kategorija_id, redni, unos, ishod, odgovor, razina, sekunde, km)
  select v_dan, v_nacin, v_igra, v_kat, x.ord::smallint,
         left(coalesce(x.e ->> 'u', ''), 80), x.e ->> 'i', left(x.e ->> 'o', 160),
         (x.e ->> 'r')::smallint, (x.e ->> 's')::numeric, (x.e ->> 'km')::smallint
  from jsonb_array_elements(p -> 'pokusaji') with ordinality as x(e, ord)
  on conflict on constraint pokusaji_jednom do nothing;
end $$;

create function public.zavrsi_put(p jsonb) returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_dan date := (p ->> 'dan')::date;
begin
  if v_dan is null or v_dan < igra.danas() - 1 or v_dan > igra.danas() + 1 then raise exception 'Neispravan dan.' using errcode = 'P0001'; end if;
  insert into igra.rezultati (dan, nacin, igra_id, km, tocnih, pokusaja)
  values (v_dan, p ->> 'nacin', (p ->> 'igra')::uuid, (p ->> 'km')::smallint, (p ->> 'tocnih')::smallint, (p ->> 'pokusaja')::smallint)
  on conflict do nothing;
end $$;

create function public.statistika_dana(p_dan date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if p_dan is null or p_dan > igra.danas() then raise exception 'Dan % nije dostupan.', p_dan using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'dan', p_dan,
    'zavrsilo', (select count(*) from igra.rezultati where dan = p_dan and nacin = 'dnevni'),
    'prosjek_km', (select round(avg(km)) from igra.rezultati where dan = p_dan and nacin = 'dnevni'),
    'kategorije', (select coalesce(jsonb_agg(jsonb_build_object('id', s.kategorija_id, 'igraca', s.igraca, 'tocno', s.tocno,
                     'po_razinama', s.po_razinama) order by s.kategorija_id), '[]'::jsonb)
                   from (select p.kategorija_id,
                                count(distinct p.igra_id) as igraca,
                                count(distinct p.igra_id) filter (where p.ishod = 'tocno') as tocno,
                                (select coalesce(jsonb_object_agg(z.razina, z.n), '{}'::jsonb) from
                                   (select p2.razina, count(*) n from igra.pokusaji p2
                                    where p2.dan = p_dan and p2.nacin = 'dnevni' and p2.kategorija_id = p.kategorija_id and p2.ishod = 'tocno'
                                    group by p2.razina) z) as po_razinama
                         from igra.pokusaji p where p.dan = p_dan and p.nacin = 'dnevni'
                         group by p.kategorija_id) s));
end $$;

revoke execute on all functions in schema igra from public, anon, authenticated;
revoke execute on function public.dnevni_put(date), public.vjezba(int), public.zabiljezi(jsonb),
  public.zavrsi_put(jsonb), public.statistika_dana(date) from public;
grant execute on function public.dnevni_put(date), public.vjezba(int), public.zabiljezi(jsonb),
  public.zavrsi_put(jsonb), public.statistika_dana(date) to anon, authenticated;