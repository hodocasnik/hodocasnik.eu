-- Zaključavanje starog tijeka (revizija 8. 12. 2026., nalazi #1–#4 i #17). Prije je to bila skripta supabase/kasnije/zakljucaj_stari_tijek.sql.
-- Jedna transakcija, ovim redom:
--   1. postavka preuzimanje_do: trenutak zaključavanja;
--   2. igra.preuzmi preuzima stare dane samo do tog dana i samo iz pokušaja upisanih prije tog trenutka (#17);
--   3. stare javne funkcije više se ne mogu pozvati (#1–#4).
--
-- Stara inačica igre iz predmemorije se ne ruši: dnevni_put odbije poziv, pa igra prijeđe na datoteke iz data/
-- (javna banka za vježbu). Njezini upisi se odbace, a nakon osvježavanja stranice igrač dobije novu inačicu.
-- Dani koje je stara inačica odigrala prije zaključavanja i dalje se preuzimaju (preuzmi_stare_dane, put_dana s p_stara).

-- ===== 1. TRENUTAK ZAKLJUČAVANJA =====

insert into igra.postavke (kljuc, vrijednost, opis)
values ('preuzimanje_do', to_jsonb(now()), 'Trenutak zaključavanja starog tijeka. Stari dani (izvor preuzeto) preuzimaju se samo do tog dana i samo iz pokušaja upisanih prije tog trenutka.')
on conflict (kljuc) do nothing;

-- ===== 2. PREUZIMANJE STARIH DANA =====

-- Dan odigran starom inačicom igre: slaže se iz upisa koje je baza tada primila, a kilometri se računaju ponovno.
-- p_stara je slučajna oznaka koju zna samo preglednik koji je igrao, a svaka se može preuzeti jednom.
-- Te upise je stara funkcija zabiljezi primala bez prijave (odgovor, ishod i sekunde slao je preglednik), pa im se vjeruje samo
-- do zaključavanja: dan najkasnije na dan zaključavanja i samo pokušaji upisani prije tog trenutka. Bez postavke nema preuzimanja.
create or replace function igra.preuzmi(p_stara uuid, p_dan date) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_do timestamptz := (select (vrijednost #>> '{}')::timestamptz from igra.postavke where kljuc = 'preuzimanje_do');
  v_ids text[];
  v_prvi timestamptz; v_kraj timestamptz;
begin
  if v_do is null or p_dan is null or p_dan > (v_do at time zone 'Europe/Zagreb')::date then return null; end if;
  v_ids := igra.dan_kategorije(p_dan);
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
end $$;

comment on function igra.preuzmi(uuid, date) is 'Dan odigran starom inačicom igre (izvor preuzeto), samo do zaključavanja starog tijeka (postavka preuzimanje_do).';

-- ===== 3. STARE JAVNE FUNKCIJE =====

revoke execute on function
  public.dnevni_put(date), public.vjezba(int), public.nova_vjezba(int, text[]), public.kategorije_po_id(text[]),
  public.zabiljezi(jsonb), public.zavrsi_put(jsonb), public.naknadni_km(jsonb), public.profil_dani_spremi(jsonb)
from public, anon, authenticated;

-- Profilne funkcije zove i prijavljeni i neprijavljeni preglednik jednako: samo uloga anon, kao i dosad.
revoke execute on function public.profil_pogled(jsonb) from authenticated;

insert into igra.postavke (kljuc, vrijednost, opis)
values ('stari_tijek_zakljucan', to_jsonb(now()), 'Kad su zaključane stare javne funkcije (dnevni_put, nova_vjezba, zabiljezi i druge).')
on conflict (kljuc) do nothing;

-- Povratak, ako zatreba: grant execute on function … to anon; za iste funkcije (preuzimanje ostaje ograničeno na preuzimanje_do).
