-- Naknadno priznati odgovori.
-- Igra pamti neprepoznate pokušaje na uređaju i ponovno ih provjeri s novom bankom.
-- Verzija banke govori igri je li se banka promijenila od zadnje provjere.

insert into igra.postavke (kljuc, vrijednost, opis)
values ('verzija_banke', to_jsonb(to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
        'Mijenja se sama pri svakoj promjeni kategorija, odgovora ili krivih odgovora. Igra po njoj zna kada ponovno provjeriti stare pokušaje.')
on conflict (kljuc) do nothing;

create or replace function igra.osvjezi_verziju_banke()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update igra.postavke
     set vrijednost = to_jsonb(to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
   where kljuc = 'verzija_banke';
  return null;
end $$;
revoke execute on function igra.osvjezi_verziju_banke() from public, anon, authenticated;

create trigger verzija_banke after insert or update or delete or truncate on igra.odgovori
  for each statement execute function igra.osvjezi_verziju_banke();
create trigger verzija_banke after insert or update or delete or truncate on igra.krivi_odgovori
  for each statement execute function igra.osvjezi_verziju_banke();
create trigger verzija_banke after insert or update or delete or truncate on igra.kategorije
  for each statement execute function igra.osvjezi_verziju_banke();

-- Statusi koje igra poslužuje također mijenjaju banku.
create or replace function igra.osvjezi_verziju_postavke()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.kljuc = 'posluzi_statuse' then
    update igra.postavke
       set vrijednost = to_jsonb(to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
     where kljuc = 'verzija_banke';
  end if;
  return null;
end $$;
revoke execute on function igra.osvjezi_verziju_postavke() from public, anon, authenticated;
create trigger verzija_posluzivanja after insert or update on igra.postavke
  for each row when (new.kljuc = 'posluzi_statuse') execute function igra.osvjezi_verziju_postavke();

create or replace function igra.verzija_banke()
returns text language sql stable security definer set search_path = '' as $$
  select vrijednost #>> '{}' from igra.postavke where kljuc = 'verzija_banke'
$$;
revoke execute on function igra.verzija_banke() from public, anon, authenticated;

-- Današnji put sada javlja i verziju banke.
create or replace function public.dnevni_put(p_dan date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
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
    'verzija', igra.verzija_banke(),
    'kategorije', (select coalesce(jsonb_agg(igra.kategorija_json(t.id) order by t.ord), '[]'::jsonb)
                   from unnest(v_ids) with ordinality as t(id, ord)),
    'humor', igra.humor_json(),
    'razine_banke', (select coalesce(jsonb_agg(distinct jsonb_build_array(k.razine, o.razina)), '[]'::jsonb)
                     from igra.kategorije k join igra.odgovori o on o.kategorija_id = k.id
                     where k.status = any (v_stat)));
end $$;

-- Trenutne verzije kategorija u kojima igrač ima neprepoznate pokušaje (najviše 64).
create or replace function public.kategorije_po_id(p_ids text[])
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_stat text[] := igra.posluzeni_statusi();
begin
  if p_ids is null or cardinality(p_ids) > 64 then
    raise exception 'Najviše 64 kategorije.' using errcode = 'P0001';
  end if;
  return jsonb_build_object(
    'verzija', igra.verzija_banke(),
    'kategorije', (select coalesce(jsonb_agg(igra.kategorija_json(k.id) order by k.id), '[]'::jsonb)
                   from igra.kategorije k
                   where k.id = any (p_ids) and k.status = any (v_stat)));
end $$;

-- Naknadni kilometri: dnevni rezultat smije samo narasti, i to za zadnjih 8 dana.
create or replace function public.naknadni_km(p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_dan date := (p ->> 'dan')::date;
  v_km int := (p ->> 'km')::int;
begin
  if v_dan is null or v_dan < igra.danas() - 8 or v_dan > igra.danas() + 1 then
    raise exception 'Neispravan dan.' using errcode = 'P0001';
  end if;
  if v_km is null or v_km < 0 or v_km > 2000 then
    raise exception 'Neispravni kilometri.' using errcode = 'P0001';
  end if;
  update igra.rezultati
     set km = greatest(km, v_km::smallint)
   where dan = v_dan and nacin = 'dnevni' and igra_id = (p ->> 'igra')::uuid;
end $$;

revoke execute on function public.kategorije_po_id(text[]), public.naknadni_km(jsonb) from public, anon, authenticated;
grant execute on function public.kategorije_po_id(text[]), public.naknadni_km(jsonb) to anon;
comment on function public.kategorije_po_id(text[]) is 'Javno: trenutne verzije zadanih kategorija, za naknadnu provjeru pokušaja.';
comment on function public.naknadni_km(jsonb) is 'Javno: povećanje dnevnog rezultata za naknadno priznate odgovore.';