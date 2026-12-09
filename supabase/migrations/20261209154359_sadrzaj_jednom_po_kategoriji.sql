-- Okidač igra.sadrzaj_promijenjen() (nalaz 9. 12. 2026.): naredba koja mijenja, dodaje ili briše više odgovora iste kategorije
-- padala je s „ON CONFLICT DO UPDATE command cannot affect row a second time”. Uzrok: clock_timestamp() daje drugo vrijeme za
-- svaki redak, pa `select distinct kategorija_id, clock_timestamp()` ne spaja kategorije i ista kategorija dođe više puta.
-- Vrijeme se sada uzima jednom, na početku okidača. Treba prije kalibracije, koja razine mijenja skupno.
create or replace function igra.sadrzaj_promijenjen() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_sad timestamptz := clock_timestamp();
begin
  if tg_op = 'DELETE' then
    insert into igra.sadrzaj (kategorija_id, promijenjeno_at)
    select distinct n.kategorija_id, v_sad from stare n join igra.kategorije k on k.id = n.kategorija_id
    on conflict (kategorija_id) do update set promijenjeno_at = excluded.promijenjeno_at;
  else
    insert into igra.sadrzaj (kategorija_id, promijenjeno_at)
    select distinct kategorija_id, v_sad from nove
    on conflict (kategorija_id) do update set promijenjeno_at = excluded.promijenjeno_at;
  end if;
  return null;
end $$;
