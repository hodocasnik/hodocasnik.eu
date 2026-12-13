-- Ormar: kodovi koji otključavaju posebne predmete (lik, boju ili vozilo).
-- Kodovi se NE pišu u javni repozitorij: tablica čuva samo SHA-256 sažetak koda, a kodove upisuje Prinz (ili Claude uz njegovo odobrenje)
-- izravno u bazu nakon što ova migracija bude primijenjena.
--   insert into igra.ormar_kodovi (kod_hash, predmeti, poruka)
--   values (igra.ormar_kod_sazetak('<kod>'), array['skin:<id>'], '<poruka igraču>');
-- predmeti su id-jevi iz ormar.js: 'skin:<id>', 'boja:<ključ>', '<vrsta>:<id vozila>'.

create table igra.ormar_kodovi (
  kod_hash text primary key,
  predmeti text[] not null check (cardinality(predmeti) between 1 and 12),
  poruka text check (char_length(poruka) <= 160),
  vrijedi_od date,
  vrijedi_do date,
  dodano timestamptz not null default now()
);
alter table igra.ormar_kodovi enable row level security;
comment on table igra.ormar_kodovi is 'Kodovi za ormar: samo sažetak koda (SHA-256) i predmeti koje otključava. Kodovi se objavljuju u vijestima u igri.';

create table igra.ormar_kod_pokusaji (
  igrac uuid not null,
  vrijeme timestamptz not null default now()
);
create index on igra.ormar_kod_pokusaji (igrac, vrijeme);
alter table igra.ormar_kod_pokusaji enable row level security;
comment on table igra.ormar_kod_pokusaji is 'Pokušaji upisa koda u ormaru (najviše 10 na sat po igraču). Brišu se nakon jednog dana.';

create function igra.ormar_kod_sazetak(p text) returns text
language sql immutable set search_path = '' as $$
  select encode(pg_catalog.sha256(convert_to(regexp_replace(translate(lower(btrim(p)), 'čćžšđ', 'cczsd'), '\s+', ' ', 'g'), 'UTF8')), 'hex')
$$;

create function public.ormar_kod(p_kod text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid := auth.uid(); r igra.ormar_kodovi;
begin
  if v is null then raise exception 'prijava' using errcode = '28000'; end if;
  if p_kod is null or char_length(p_kod) not between 2 and 40 then return jsonb_build_object('predmeti', '[]'::jsonb); end if;
  delete from igra.ormar_kod_pokusaji where vrijeme < now() - interval '1 day';
  if (select count(*) from igra.ormar_kod_pokusaji where igrac = v and vrijeme > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('predmeti', '[]'::jsonb, 'poruka', 'Previše pokušaja. Pokušaj ponovno za sat vremena.');
  end if;
  insert into igra.ormar_kod_pokusaji (igrac) values (v);
  select * into r from igra.ormar_kodovi k where k.kod_hash = igra.ormar_kod_sazetak(p_kod)
    and (k.vrijedi_od is null or k.vrijedi_od <= (now() at time zone 'Europe/Zagreb')::date)
    and (k.vrijedi_do is null or k.vrijedi_do >= (now() at time zone 'Europe/Zagreb')::date);
  if not found then return jsonb_build_object('predmeti', '[]'::jsonb); end if;
  return jsonb_build_object('predmeti', to_jsonb(r.predmeti), 'poruka', coalesce(r.poruka, 'Kod prihvaćen. Nagrada te čeka u ormaru.'));
end $$;

revoke all on function public.ormar_kod(text), igra.ormar_kod_sazetak(text) from public, anon, authenticated;
grant execute on function public.ormar_kod(text) to authenticated;
comment on function public.ormar_kod(text) is 'Prijavljeno: provjera koda iz ormara. Vraća predmete koje kod otključava (ili prazan popis).';
