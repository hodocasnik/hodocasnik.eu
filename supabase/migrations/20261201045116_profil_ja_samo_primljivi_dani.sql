-- profil_ja traži od preglednika samo dane koje će profil_dani_spremi i primiti.
create or replace function public.profil_ja(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_dan date := igra.dan_igraca(p);
  v_lok jsonb := case when jsonb_typeof(p -> 'lokalno') = 'array' and jsonb_array_length(p -> 'lokalno') <= 2000 then p -> 'lokalno' else '[]'::jsonb end;
  v_novi boolean;
begin
  select created_at > now() - interval '1 day' into v_novi from igra.profili where id = v_id;
  return jsonb_build_object(
    'profil', igra.moj_profil(v_id, v_dan),
    'dani', (select coalesce(jsonb_agg(jsonb_build_object('dan', d.dan, 'km', d.km, 'tocnih', d.tocnih, 'pokusaja', d.pokusaja, 'podaci', d.podaci) order by d.dan), '[]'::jsonb)
             from igra.profil_dani d
             left join (select (e ->> 'd')::date as dan, max((e ->> 'km')::int) as km from jsonb_array_elements(v_lok) e group by 1) l on l.dan = d.dan
             where d.profil_id = v_id and d.podaci is not null and (l.dan is null or l.km < d.km)),
    'posalji', (select coalesce(jsonb_agg(l.dan order by l.dan), '[]'::jsonb)
                from (select (e ->> 'd')::date as dan, max((e ->> 'km')::int) as km from jsonb_array_elements(v_lok) e group by 1) l
                left join igra.profil_dani d on d.profil_id = v_id and d.dan = l.dan
                where (d.dan is null or d.km < l.km)
                  and l.dan >= igra.pocetak() and l.dan <= igra.danas() + 1 and (v_novi or l.dan >= igra.danas() - 8)));
end $$;
revoke all on function public.profil_ja(jsonb) from public, authenticated;
grant execute on function public.profil_ja(jsonb) to anon, service_role;
comment on function public.profil_ja(jsonb) is 'Javno uz ključ: moj profil, dani koje preglednik nema i dani koje treba poslati.';