-- PRIJEDLOG, NIJE PRIMIJENJENO NA BAZU. Primjenjuje se tek uz odobrenje vlasnika igre.
-- Bilježenje pitanja „Misliš na X?” uz pokušaje, da agent za potvrde vidi koje prijedloge igrači prihvaćaju,
-- a koje odbijaju. Igra (igra.js, logTries) ta polja već šalje kao p (prijedlog) i pp (prihvaćen); dok ovo nije
-- primijenjeno, public.zabiljezi ih preskače.
-- Sve je dodano, ništa se ne briše: stari upisi i stare inačice igre rade kao i dosad.

begin;

alter table igra.pokusaji
  add column if not exists prijedlog text,
  add column if not exists prihvacen boolean;

alter table igra.pokusaji drop constraint if exists pokusaji_prijedlog_check;
alter table igra.pokusaji add constraint pokusaji_prijedlog_check
  check ((prijedlog is null and prihvacen is null) or (prijedlog is not null and prihvacen is not null and length(prijedlog) <= 160));

-- Ista funkcija kao sada, uz dva nova polja. Prijedlog se zapisuje samo ako je to ime odgovora te kategorije,
-- pa se kroz njega ne može upisati proizvoljan tekst.
create or replace function public.zabiljezi(p jsonb)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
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
  insert into igra.pokusaji (dan, nacin, igra_id, kategorija_id, redni, unos, ishod, odgovor, razina, sekunde, km, prijedlog, prihvacen)
  select v_dan, v_nacin, v_igra, v_kat, x.ord::smallint,
         left(coalesce(x.e ->> 'u', ''), 80), x.e ->> 'i', left(x.e ->> 'o', 160),
         (x.e ->> 'r')::smallint, (x.e ->> 's')::numeric, (x.e ->> 'km')::smallint,
         o.naziv,
         case when o.naziv is null then null else coalesce((x.e ->> 'pp')::boolean, false) end
  from jsonb_array_elements(p -> 'pokusaji') with ordinality as x(e, ord)
  left join lateral (
    select d.naziv from igra.odgovori d
    where d.kategorija_id = v_kat and d.naziv = left(x.e ->> 'p', 160)
    limit 1
  ) o on true
  on conflict on constraint pokusaji_jednom do nothing;
end $function$;

-- Pregled za agenta za potvrde: koliko je različitih igara prihvatilo ili odbilo isti prijedlog za isti unos.
create or replace view igra.potvrde_prijedloga with (security_invoker = true) as
select kategorija_id,
       igra.norm_unos(unos) as unos_norm,
       min(btrim(unos)) as unos,
       prijedlog,
       (count(distinct igra_id) filter (where prihvacen))::integer as prihvatilo,
       (count(distinct igra_id) filter (where not prihvacen))::integer as odbilo,
       min(created_at) as prvi_put,
       max(created_at) as zadnji_put
from igra.pokusaji
where prijedlog is not null and btrim(unos) <> ''
group by kategorija_id, igra.norm_unos(unos), prijedlog;

revoke all on igra.potvrde_prijedloga from public, anon, authenticated;

commit;
