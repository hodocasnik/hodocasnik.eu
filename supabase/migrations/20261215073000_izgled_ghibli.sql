-- Izgled za prijatelje u novom stilu (15. 12. 2026.)
-- Baza je za druge igrače pamtila samo koji je lik (hodočasnik ili hodočasnica) i staru odjeću malog lika, pa su prijatelji
-- u profilu (lik uz Isusa) i u zajedničkim vatricama vidjeli tuđi lik kao početnog hodočasnika ili hodočasnicu.
-- Sad uz to pamti i Ghibli izgled iz ormara (gh): brojeve predmeta, njihove boje i boju kože. Provjera je stroga, pa u
-- izgled ne može ući ništa osim brojeva i boja: i do 24 broja od 0 do 999, b do 24 para broj → #rrggbb, koza #rrggbb ili null.

create or replace function igra.provjeri_gh(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  with i as (
    select coalesce(jsonb_agg(x::int order by n), '[]'::jsonb) as v
    from (select x, n from jsonb_array_elements_text(case when jsonb_typeof(p -> 'i') = 'array' then p -> 'i' else '[]'::jsonb end)
            with ordinality a(x, n) where x ~ '^[0-9]{1,3}$' order by n limit 24) s
  ), b as (
    select coalesce(jsonb_object_agg(k, lower(v)), '{}'::jsonb) as v
    from (select k, v from jsonb_each_text(case when jsonb_typeof(p -> 'b') = 'object' then p -> 'b' else '{}'::jsonb end) e(k, v)
            where k ~ '^[0-9]{1,3}$' and v ~ '^#[0-9a-fA-F]{6}$' order by k limit 24) s
  )
  select case when jsonb_typeof(p) = 'object' and jsonb_array_length(i.v) > 0 then
    jsonb_build_object('i', i.v, 'b', b.v,
      'koza', case when jsonb_typeof(p -> 'koza') = 'string' and p ->> 'koza' ~ '^#[0-9a-fA-F]{6}$' then to_jsonb(lower(p ->> 'koza')) else 'null'::jsonb end)
  end
  from i, b
$$;

create or replace function igra.provjeri_izgled(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p) = 'object' then
    (select coalesce(jsonb_object_agg(e.k, e.v), '{}'::jsonb) from jsonb_each_text(p) e(k, v)
      where e.k in ('lik', 'kapa', 'sal', 'odjeca', 'oprema') and e.v ~ '^[a-z]{1,16}$')
    || coalesce((select jsonb_build_object('gh', g) from igra.provjeri_gh(p -> 'gh') g where g is not null), '{}'::jsonb)
  else '{}'::jsonb end
$$;

revoke all on function igra.provjeri_gh(jsonb) from public;
