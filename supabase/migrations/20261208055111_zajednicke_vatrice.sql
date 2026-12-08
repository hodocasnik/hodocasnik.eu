-- Zajednička vatrica (kao Friend Streak na Duolingu): broj dana zaredom kad su oba prijatelja prošla dnevni put.
-- Vidi se samo uzajamnim prijateljima (oboje prate jedno drugo), u public.prijatelji kao polje zajedno.
-- Niz se broji kao igra.niz: zadnja skupina uzastopnih zajedničkih dana, ako završava danas ili jučer
-- (jučer: niz još živi, čeka da oboje prođu današnji put).

create or replace function igra.zajednicki_niz(p_a uuid, p_b uuid, p_dan date) returns jsonb
language sql stable set search_path = '' as $$
  with d as (
    select a.dan, a.dan - (row_number() over (order by a.dan))::int as grp
    from igra.profil_dani a
    join igra.profil_dani b on b.profil_id = p_b and b.dan = a.dan
    where a.profil_id = p_a and a.dan <= p_dan
  ), z as (select dan, grp from d order by dan desc limit 1)
  select jsonb_build_object(
    'niz', coalesce((select count(*)::int from d, z where d.grp = z.grp and z.dan >= p_dan - 1), 0),
    'danas', exists (select 1 from d where d.dan = p_dan))
$$;
revoke all on function igra.zajednicki_niz(uuid, uuid, date) from public;
comment on function igra.zajednicki_niz(uuid, uuid, date) is 'Zajednička vatrica dvaju profila: niz dana zaredom kad su oboje prošli put (danas ili do jučer) i jesu li oboje danas.';

create or replace function public.prijatelji(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_dan date := igra.dan_igraca(p);
begin
  return jsonb_build_object(
    'ja', igra.moj_profil(v_id, v_dan),
    'pratim', (select coalesce(jsonb_agg(igra.sazetak_profila(r.prati, v_dan)
                 || jsonb_build_object('prati_mene', m.uzajamno)
                 || case when m.uzajamno then jsonb_build_object('zajedno', igra.zajednicki_niz(v_id, r.prati, v_dan)) else '{}'::jsonb end
                 order by r.created_at), '[]'::jsonb)
               from igra.pracenja r
               cross join lateral (select exists (select 1 from igra.pracenja x where x.pratitelj = r.prati and x.prati = v_id) as uzajamno) m
               where r.pratitelj = v_id),
    'prate_me', (select coalesce(jsonb_agg(igra.sazetak_profila(r.pratitelj, v_dan)
                   || jsonb_build_object('pratim', exists (select 1 from igra.pracenja x where x.pratitelj = v_id and x.prati = r.pratitelj))
                   order by r.created_at desc), '[]'::jsonb)
                 from igra.pracenja r where r.prati = v_id));
end $$;
comment on function public.prijatelji(jsonb) is 'Javno uz ključ: koga pratim i tko prati mene, s vatricama i km; uzajamni prijatelji i sa zajedničkom vatricom (zajedno).';
