-- Profil drugog hodočasnika (Duolingo profil): vide ga samo oni koji ga prate ili koje on prati.
-- Vraća sažetak, brojeve praćenja i dane s mršavim zapisom odgovora (vozilo, bonus, broj krivih pokušaja, istraživač, sat završetka).
create or replace function public.profil_pogled(p jsonb)
returns jsonb
language plpgsql
stable security definer
set search_path to ''
as $function$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_dan date := igra.dan_igraca(p);
  v_cilj uuid;
begin
  begin v_cilj := (p ->> 'id')::uuid; exception when others then v_cilj := null; end;
  if v_cilj is null or not exists (select 1 from igra.profili where id = v_cilj) then
    raise exception 'Tog hodočasnika nema.' using errcode = 'P0001';
  end if;
  if v_cilj <> v_id and not exists (
    select 1 from igra.pracenja r
    where (r.pratitelj = v_id and r.prati = v_cilj) or (r.pratitelj = v_cilj and r.prati = v_id)) then
    raise exception 'Profil vide samo oni koje hodočasnik prati ili koji njega prate.' using errcode = 'P0001';
  end if;
  return igra.sazetak_profila(v_cilj, v_dan) || jsonb_build_object(
    'najdulji', igra.najdulji_niz(v_cilj),
    'pratim', (select count(*) from igra.pracenja r where r.pratitelj = v_cilj),
    'prate_me', (select count(*) from igra.pracenja r where r.prati = v_cilj),
    'uzajamnih', (select count(*) from igra.pracenja a join igra.pracenja b on b.pratitelj = a.prati and b.prati = a.pratitelj where a.pratitelj = v_cilj),
    'ja_pratim', exists (select 1 from igra.pracenja r where r.pratitelj = v_id and r.prati = v_cilj),
    'prati_mene', exists (select 1 from igra.pracenja r where r.pratitelj = v_cilj and r.prati = v_id),
    'dani', (select coalesce(jsonb_agg(jsonb_build_object(
               'dan', d.dan, 'km', d.km,
               'sat', case when jsonb_typeof(d.podaci -> 'sat') = 'number' then d.podaci -> 'sat' end,
               'res', case when jsonb_typeof(d.podaci -> 'res') = 'array' then (
                 select coalesce(jsonb_agg(case when jsonb_typeof(r) = 'object' then jsonb_build_object(
                   'v', r -> 'v', 'x', r -> 'x', 'ist', r -> 'ist',
                   'n', case when jsonb_typeof(r -> 'tries') = 'array' then jsonb_array_length(r -> 'tries') else 0 end) end), '[]'::jsonb)
                 from jsonb_array_elements(d.podaci -> 'res') r) else '[]'::jsonb end
             ) order by d.dan), '[]'::jsonb)
             from igra.profil_dani d where d.profil_id = v_cilj and d.dan <= v_dan + 1));
end $function$;

revoke all on function public.profil_pogled(jsonb) from public;
grant execute on function public.profil_pogled(jsonb) to anon, service_role;