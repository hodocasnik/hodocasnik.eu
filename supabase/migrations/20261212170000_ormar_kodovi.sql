-- Kodovi iz ormara (12. 12. 2026.): igrač u ormaru upiše kod i otključa skriveni predmet (zasad skriveni auti).
-- Kodovi su samo u ovoj tablici, ne u javnom repou: tablicu ne čita nitko osim poslužitelja, a igra pita samo ormar_kod.
-- Sami kodovi upisuju se posebno (insert u igra.ormar_kodovi), ne ovom migracijom, jer su migracije javne.
create table if not exists igra.ormar_kodovi (
  kod text primary key check (kod = lower(kod) and length(kod) between 2 and 40),
  predmet text not null check (predmet ~ '^[a-z]+:[a-z0-9_]+$'),
  dodano_at timestamptz not null default now()
);
alter table igra.ormar_kodovi enable row level security;
revoke all on table igra.ormar_kodovi from public, anon, authenticated;

-- Provjera koda: velika i mala slova i razmaci se ne broje. Vraća {"predmet": "auto:..."} ili javlja da kod ne postoji.
create or replace function public.ormar_kod(p jsonb)
returns jsonb
language plpgsql
stable security definer
set search_path to ''
as $function$
declare
  v_kod text := lower(regexp_replace(coalesce(p ->> 'kod', ''), '\s+', '', 'g'));
  v_predmet text;
begin
  if length(v_kod) between 2 and 40 then
    select k.predmet into v_predmet from igra.ormar_kodovi k where k.kod = v_kod;
  end if;
  if v_predmet is null then
    raise exception 'Taj kod ne postoji.' using errcode = 'P0001';
  end if;
  return jsonb_build_object('predmet', v_predmet);
end $function$;

revoke all on function public.ormar_kod(jsonb) from public;
grant execute on function public.ormar_kod(jsonb) to anon, authenticated, service_role;
