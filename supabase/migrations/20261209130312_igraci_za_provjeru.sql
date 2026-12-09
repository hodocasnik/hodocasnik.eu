-- Tko se broji kao igrač za pravilo „dva igrača” (revizija 7.–9. 12. 2026., nalaz #20) i popis sumnjivih odluka agenta (B1).
--
-- #20: anonimna prijava je besplatna, pa dva privatna prozora s istim izmišljenim unosom ispune pravilo „dva igrača”, a agent
-- odluku tocno ili varijanta odmah upiše u banku. Od sada se broje samo igrači s barem 3 završena dnevna puta; igrač s profilom
-- zbraja dane svih svojih uređaja (identiteta). Profil sam po sebi ne vrijedi ništa, jer je i on besplatan (profil_novi bez prijave).
-- U igra.za_provjeru i igra.provjere_ceka stupac igraca (igraca_sada) broji samo njih; novi stupac igraca_svi (igraca_sada_svi)
-- broji sve, kao dosad. Unos samo novih prijava i dalje dolazi agentu (zbog presuda krivo i besmisleno), ali s igraca = 0.
-- Isto pravilo agent primjenjuje i na krive odgovore (docs/agenti.md): krivi uzorak jednog igrača čeka.

-- ===== 1. TKO SE BROJI =====

-- Prijava (identitet) se broji ako je ona, ili profil s kojim je povezana zajedno sa svim svojim uređajima, završila
-- dnevne putove u barem 3 različita dana.
create function igra.igrac_se_broji(p_igrac uuid) returns boolean
language sql stable set search_path = '' as $$
  select (select count(distinct g.dan) from igra.igre g
           where g.nacin = 'dnevni' and g.zavrseno_at is not null
             and g.igrac in (select p_igrac
                             union
                             select j.igrac from igra.identiteti i join igra.identiteti j on j.profil_id = i.profil_id where i.igrac = p_igrac)) >= 3
$$;
comment on function igra.igrac_se_broji(uuid) is 'Za pravilo „dva igrača”: barem 3 dana sa završenim dnevnim putom; profil zbraja dane svih svojih uređaja (nalaz #20).';
revoke all on function igra.igrac_se_broji(uuid) from public, anon, authenticated, service_role;

-- ===== 2. RED ZA AGENTA =====

create or replace view igra.za_provjeru with (security_invoker = true) as
select p.kategorija_id, igra.norm_unos(p.unos) as unos_norm, min(btrim(p.unos)) as unos,
       count(distinct coalesce(i.profil_id, g.igrac)) filter (where igra.igrac_se_broji(g.igrac))::int as igraca,
       min(p.created_at) as prvi_put, max(p.created_at) as zadnji_put,
       count(*)::int as upisa,
       count(distinct coalesce(i.profil_id, g.igrac))::int as igraca_svi
from igra.pokusaji p
join igra.igre g on g.id = p.igra_id and g.izvor = 'posluzitelj'
left join igra.identiteti i on i.igrac = g.igrac
where p.ishod = 'nepoznato' and btrim(p.unos) <> ''
  and not exists (select 1 from igra.provjere v where v.kategorija_id = p.kategorija_id and v.unos_norm = igra.norm_unos(p.unos))
group by p.kategorija_id, igra.norm_unos(p.unos);
comment on view igra.za_provjeru is 'Red za agenta: neprepoznati unosi iz igara koje je presudio poslužitelj, još neprovjereni. igraca: različiti igrači koji se broje (barem 3 dana sa završenim dnevnim putom, profil zbraja svoje uređaje), igraca_svi: svi igrači, upisa: svi upisi.';

create or replace view igra.provjere_ceka with (security_invoker = true) as
select v.id, v.created_at, v.kategorija_id, k.naziv as kategorija, k.pitanje, v.unos, v.presuda, v.obrazlozenje,
       v.igraca as igraca_tada,
       (select count(distinct coalesce(i.profil_id, g.igrac)) filter (where igra.igrac_se_broji(g.igrac))::int
          from igra.pokusaji p
          join igra.igre g on g.id = p.igra_id and g.izvor = 'posluzitelj'
          left join igra.identiteti i on i.igrac = g.igrac
         where p.kategorija_id = v.kategorija_id and p.ishod = 'nepoznato' and igra.norm_unos(p.unos) = v.unos_norm) as igraca_sada,
       (select count(distinct coalesce(i.profil_id, g.igrac))::int
          from igra.pokusaji p
          join igra.igre g on g.id = p.igra_id and g.izvor = 'posluzitelj'
          left join igra.identiteti i on i.igrac = g.igrac
         where p.kategorija_id = v.kategorija_id and p.ishod = 'nepoznato' and igra.norm_unos(p.unos) = v.unos_norm) as igraca_sada_svi
from igra.provjere v join igra.kategorije k on k.id = v.kategorija_id
where v.ceka and v.pregledano_at is null;
comment on view igra.provjere_ceka is 'Odluke tocno, varijanta i krivo (s prijedlogom krivog uzorka) koje čekaju. igraca_sada: igrači koji se broje (barem 3 dana sa završenim dnevnim putom) i dali su isti unos; od 2 naviše agent ih upisuje. igraca_sada_svi: svi igrači.';
comment on column igra.provjere.ceka is 'Odluka tocno, varijanta ili krivo (s prijedlogom krivog uzorka) koja još nije upisana u banku, jer je unos dalo manje od dvoje igrača koji se broje. Čeka drugog igrača ili autora (igra.provjere_ceka).';

-- ===== 3. SUMNJIVE ODLUKE IZ STAROG TIJEKA (B1) =====

-- Odluke agenta od 7. 12. s presudom tocno ili varijanta čiji unos postoji SAMO u upisima starog tijeka (zabiljezi bez prijave,
-- bez igre ili u preuzetom danu), a ni u jednoj igri poslužitelja. Samo za čitanje; autor odlučuje što ostaje.
-- Pregledane odluke ostaju na popisu, s pregledano_at i pregled.
create view igra.sumnjive_odluke with (security_invoker = true) as
with v as (
  select v.* from igra.provjere v
  where v.created_at >= timestamptz '2026-12-07 00:00 Europe/Zagreb' and v.presuda in ('tocno', 'varijanta')
), s as (
  select v.id,
         count(p.*) filter (where p.igra_id is not null and g.id is null) as stari_bez_igre,
         count(p.*) filter (where g.izvor = 'preuzeto') as stari_preuzeto,
         count(p.*) filter (where g.izvor = 'posluzitelj') as posluzitelj
  from v
  left join igra.pokusaji p on p.kategorija_id = v.kategorija_id and igra.norm_unos(p.unos) = v.unos_norm
  left join igra.igre g on g.id = p.igra_id
  group by v.id
)
select v.id, v.created_at, v.presuda, v.kategorija_id, k.naziv as kategorija, k.pitanje, v.unos, v.igraca,
       s.stari_bez_igre, s.stari_preuzeto, o.id as odgovor_id, o.naziv as odgovor, o.razina, o.dodao, o.pronadjeno, o.uzorci,
       (select count(*) from igra.igra_kategorije x join igra.igre g on g.id = x.igra_id and g.izvor = 'posluzitelj'
         where x.kategorija_id = o.kategorija_id and x.odgovor = o.naziv)::int as pogodaka_na_posluzitelju,
       v.obrazlozenje, v.pregledano_at, v.pregled
from v join s on s.id = v.id
join igra.kategorije k on k.id = v.kategorija_id
left join igra.odgovori o on o.id = v.odgovor_id
where s.posluzitelj = 0 and s.stari_bez_igre + s.stari_preuzeto > 0;
comment on view igra.sumnjive_odluke is 'Odluke agenta tocno/varijanta od 7. 12. čiji unos postoji samo u upisima starog tijeka. Samo za autora; filtriraj pregledano_at is null.';

revoke all on igra.za_provjeru, igra.provjere_ceka, igra.sumnjive_odluke from public, anon, authenticated, service_role;
