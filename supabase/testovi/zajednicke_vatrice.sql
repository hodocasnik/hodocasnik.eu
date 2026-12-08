-- Test zajedničke vatrice (igra.zajednicki_niz, polje zajedno u public.prijatelji).
-- Sve se radi u jednoj transakciji koja na kraju pukne s porukom REZULTAT ok=t/f, pa u bazi ništa ne ostane.
-- Pokretanje: zalijepi u SQL editor (ili execute_sql) i pročitaj poruku greške.
begin;
do $t$
declare
  d date := igra.danas(); a jsonb; b jsonb; c jsonb; dd jsonb; e jsonb; res jsonb; x jsonb; ok boolean := true; msg text := '';
  ia uuid; ib uuid; ic uuid; id_ uuid; ie uuid;
begin
  a := public.profil_novi(jsonb_build_object('nadimak','TestZajA9','dan',d));
  b := public.profil_novi(jsonb_build_object('nadimak','TestZajB9','dan',d));
  c := public.profil_novi(jsonb_build_object('nadimak','TestZajC9','dan',d));
  dd := public.profil_novi(jsonb_build_object('nadimak','TestZajD9','dan',d));
  e := public.profil_novi(jsonb_build_object('nadimak','TestZajE9','dan',d));
  ia := (a->'profil'->>'id')::uuid; ib := (b->'profil'->>'id')::uuid; ic := (c->'profil'->>'id')::uuid; id_ := (dd->'profil'->>'id')::uuid; ie := (e->'profil'->>'id')::uuid;
  -- A: d-5..d · B: d-6, d-4..d-1 · C: d-2, d · D: d (ne prati A) · E: d-5..d-3
  insert into igra.profil_dani (profil_id, dan, km, tocnih, pokusaja) select ia, d - g, 80, 8, 8 from generate_series(0,5) g;
  insert into igra.profil_dani (profil_id, dan, km, tocnih, pokusaja) select ib, d - g, 80, 8, 8 from unnest(array[6,4,3,2,1]) g;
  insert into igra.profil_dani (profil_id, dan, km, tocnih, pokusaja) select ic, d - g, 80, 8, 8 from unnest(array[2,0]) g;
  insert into igra.profil_dani (profil_id, dan, km, tocnih, pokusaja) values (id_, d, 80, 8, 8);
  insert into igra.profil_dani (profil_id, dan, km, tocnih, pokusaja) select ie, d - g, 80, 8, 8 from unnest(array[5,4,3]) g;
  insert into igra.pracenja (pratitelj, prati) values (ia,ib),(ib,ia),(ia,ic),(ic,ia),(ia,id_),(ia,ie),(ie,ia);
  set local role anon;
  res := public.prijatelji(jsonb_build_object('kljuc', a->>'kljuc', 'dan', d));
  for x in select * from jsonb_array_elements(res->'pratim') loop
    msg := msg || format('%s: uzajamno=%s zajedno=%s | ', x->>'nadimak', x->>'prati_mene', coalesce(x->'zajedno','null'));
    if x->>'nadimak' = 'TestZajB9' and x->'zajedno' <> '{"niz":4,"danas":false}'::jsonb then ok := false; end if;   -- živi od jučer, čeka danas
    if x->>'nadimak' = 'TestZajC9' and x->'zajedno' <> '{"niz":1,"danas":true}'::jsonb then ok := false; end if;    -- prekinut, danas novi
    if x->>'nadimak' = 'TestZajD9' and x ? 'zajedno' then ok := false; end if;                                       -- samo uzajamni
    if x->>'nadimak' = 'TestZajE9' and x->'zajedno' <> '{"niz":0,"danas":false}'::jsonb then ok := false; end if;   -- ugašen
  end loop;
  res := public.prijatelji(jsonb_build_object('kljuc', b->>'kljuc', 'dan', d));
  msg := msg || ' || B vidi: ' || (res->'pratim'->0->'zajedno')::text;
  if res->'pratim'->0->'zajedno' <> '{"niz":4,"danas":false}'::jsonb then ok := false; end if;                   -- isto s obje strane
  reset role;
  insert into igra.profil_dani (profil_id, dan, km, tocnih, pokusaja) values (ib, d, 80, 8, 8);
  set local role anon;
  res := public.prijatelji(jsonb_build_object('kljuc', a->>'kljuc', 'dan', d));
  for x in select * from jsonb_array_elements(res->'pratim') loop
    if x->>'nadimak' = 'TestZajB9' then msg := msg || ' || B danas: ' || (x->'zajedno')::text; if x->'zajedno' <> '{"niz":5,"danas":true}'::jsonb then ok := false; end if; end if;
  end loop;
  begin perform igra.zajednicki_niz(ia, ib, d); ok := false; msg := msg || ' || ANON SMIJE!';
  exception when insufficient_privilege then msg := msg || ' || anon ne smije: ok'; end;
  raise exception 'REZULTAT ok=% :: %', ok, msg;
end $t$;
rollback;
