-- Prijenos starih dana i dnevni raspored nikad više od 8 kategorija (11. 12. 2026.)
-- Uzrok: kategorija "rijeci" (1. mjesto 2. 12.) povučena je, pa je dan_kategorije za 2. 12. dopunio skupine i vratio 10
-- kategorija. igra_kategorije dopušta redne brojeve 1 do 8, pa je igra.preuzmi pala, a s njom cijeli preuzmi_stare_dane
-- i vraćanje profila na novom uređaju.

-- 1) Dan nikad nema više od 8 kategorija, i kad se povučena kategorija nadomješta iz skupina.
create or replace function igra.dan_kategorije(p_dan date) returns text[]
language plpgsql stable set search_path = '' as $$
declare
  v_stat text[] := igra.posluzeni_statusi();
  v_ids text[];
  v_extra text[];
  v_sk text;
  v_need int;
begin
  select coalesce(array_agg(r.kategorija_id order by r.mjesto), '{}') into v_ids
  from igra.raspored r join igra.kategorije k on k.id = r.kategorija_id
  where r.dan = p_dan and k.status = any (v_stat);
  if cardinality(v_ids) >= 8 then return v_ids[1:8]; end if;
  foreach v_sk in array array['Krist i Biblija', 'Crkva i sveci', 'Liturgija i molitva', 'Zaigrano'] loop
    exit when cardinality(v_ids) >= 8;
    select 2 - count(*) into v_need from igra.kategorije where id = any (v_ids) and skupina = v_sk;
    v_need := least(v_need, 8 - cardinality(v_ids));
    if v_need > 0 then
      select array_agg(id) into v_extra from (
        select id from igra.kategorije
        where skupina = v_sk and status = any (v_stat) and not izvan_rasporeda and not (id = any (v_ids))
        order by md5(p_dan::text || id) limit v_need) x;
      v_ids := v_ids || coalesce(v_extra, '{}');
    end if;
  end loop;
  if cardinality(v_ids) < 8 then
    select array_agg(id) into v_extra from (
      select id from igra.kategorije
      where status = any (v_stat) and not izvan_rasporeda and not (id = any (v_ids))
      order by md5(p_dan::text || id) limit 8 - cardinality(v_ids)) x;
    v_ids := v_ids || coalesce(v_extra, '{}');
  end if;
  return v_ids[1:8];
end $$;

-- 2) Stari dan se preuzima s kategorijama koje su igrači tada stvarno igrali: raspored tog dana, i one kasnije povučene.
create or replace function igra.preuzmi(p_stara uuid, p_dan date) returns uuid
language plpgsql set search_path = '' as $function$
declare
  v_do timestamptz := (select (vrijednost #>> '{}')::timestamptz from igra.postavke where kljuc = 'preuzimanje_do');
  v_ids text[];
  v_prvi timestamptz; v_kraj timestamptz;
begin
  if v_do is null or p_dan is null or p_dan > (v_do at time zone 'Europe/Zagreb')::date then return null; end if;
  select array_agg(r.kategorija_id order by r.mjesto) into v_ids from igra.raspored r where r.dan = p_dan;
  if coalesce(cardinality(v_ids), 0) <> 8 then v_ids := igra.dan_kategorije(p_dan); end if;
  select min(created_at), max(created_at) into v_prvi, v_kraj from igra.pokusaji
  where igra_id = p_stara and dan = p_dan and nacin = 'dnevni' and kategorija_id = any (v_ids) and created_at < v_do;
  if v_prvi is null or exists (select 1 from igra.igre where id = p_stara) then return null; end if;
  insert into igra.igre (id, igrac, nacin, dan, izvor, created_at) values (p_stara, igra.igrac(), 'dnevni', p_dan, 'preuzeto', v_prvi);
  insert into igra.igra_kategorije (igra_id, redni, kategorija_id) select p_stara, t.ord, t.id from unnest(v_ids) with ordinality t(id, ord);
  update igra.igra_kategorije x
     set pocetak = z.created_at, kraj = z.created_at, ishod = z.ishod, presudeno_at = z.created_at, unos = nullif(z.unos, ''),
         odgovor = z.odgovor, razina = z.razina, vozilo = z.vozilo, sekunde = z.sekunde, bonus = z.bonus, km = z.km, krivih = z.krivih,
         slanja = least(40, z.krivih + 1)
    from (select p.kategorija_id, p.created_at, p.unos, p.redni, case when o.naziv is null and p.ishod = 'tocno' then 'preskoceno' else p.ishod end as ishod,
                 o.naziv as odgovor, o.razina, igra.vozilo(k.razine, o.razina) as vozilo, case when o.naziv is not null then p.sekunde end as sekunde,
                 case when o.naziv is not null then igra.bonus(p.sekunde) end as bonus,
                 case when o.naziv is not null then round(igra.km_vozila(igra.vozilo(k.razine, o.razina)) * igra.bonus(p.sekunde)) else 0 end as km,
                 (select count(*) from igra.pokusaji q where q.dan = p.dan and q.nacin = p.nacin and q.igra_id = p.igra_id and q.kategorija_id = p.kategorija_id
                                                         and q.ishod in ('krivo_poznato', 'nepoznato') and q.created_at < v_do) as krivih
          from igra.pokusaji p join igra.kategorije k on k.id = p.kategorija_id
          left join igra.odgovori o on p.ishod = 'tocno' and o.kategorija_id = p.kategorija_id and o.naziv = p.odgovor
          where p.igra_id = p_stara and p.dan = p_dan and p.nacin = 'dnevni' and p.ishod in ('tocno', 'preskoceno', 'isteklo') and p.created_at < v_do) z
   where x.igra_id = p_stara and x.kategorija_id = z.kategorija_id;
  perform igra.zbroji(p_stara, v_kraj);
  return p_stara;
end $function$;

-- 3) Jedan loš dan više ne ruši prijenos ostalih (ni vraćanje profila). Greška ide u zapis baze kao upozorenje.
create or replace function public.preuzmi_stare_dane(p_igre jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $function$
declare
  v_ja uuid := igra.igrac();
  e jsonb; v_dan date; v_n int := 0;
begin
  if jsonb_typeof(p_igre) <> 'array' or jsonb_array_length(p_igre) > 60 then raise exception 'Neispravni dani.' using errcode = 'P0001'; end if;
  for e in select * from jsonb_array_elements(p_igre) loop
    begin
      v_dan := (e ->> 'd')::date;
      if v_dan < igra.pocetak() or v_dan > igra.danas() + 1 or exists (select 1 from igra.igre where nacin = 'dnevni' and dan = v_dan and igrac = v_ja) then continue; end if;
      if igra.preuzmi((e ->> 'igra')::uuid, v_dan) is not null then v_n := v_n + 1; end if;
    exception
      when invalid_text_representation or invalid_datetime_format or datetime_field_overflow then continue;
      when others then
        raise warning 'preuzmi_stare_dane: dan % igra % igrac %: % %', e ->> 'd', e ->> 'igra', v_ja, sqlstate, sqlerrm;
        continue;
    end;
  end loop;
  return jsonb_build_object('preuzeto', v_n);
end $function$;
