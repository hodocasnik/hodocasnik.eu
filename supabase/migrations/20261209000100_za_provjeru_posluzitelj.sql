-- Red za agenta za provjeru odgovora (revizija 8. 12. 2026., nalaz #3).
-- Stara funkcija zabiljezi primala je pokušaje bez prijave, s izmišljenim ishodom i tekstom do 80 znakova, a preuzeti stari dani
-- složeni su iz istih tih upisa. Agent zato čita samo pokušaje iz igara koje je presudio poslužitelj (igra.igre, izvor posluzitelj).
-- igraca sada broji različite igrače (profil, a bez profila prijavu uređaja), a ne upise; upisa je stari broj.
-- Stari upisi ostaju u igra.pokusaji (statistika ih i dalje vidi), samo više ne dolaze agentu.

create or replace view igra.za_provjeru with (security_invoker = true) as
select p.kategorija_id, igra.norm_unos(p.unos) as unos_norm, min(btrim(p.unos)) as unos,
       count(distinct coalesce(i.profil_id, g.igrac))::int as igraca, min(p.created_at) as prvi_put, max(p.created_at) as zadnji_put,
       count(*)::int as upisa
from igra.pokusaji p
join igra.igre g on g.id = p.igra_id and g.izvor = 'posluzitelj'
left join igra.identiteti i on i.igrac = g.igrac
where p.ishod = 'nepoznato' and btrim(p.unos) <> ''
  and not exists (select 1 from igra.provjere v where v.kategorija_id = p.kategorija_id and v.unos_norm = igra.norm_unos(p.unos))
group by p.kategorija_id, igra.norm_unos(p.unos);
comment on view igra.za_provjeru is 'Red za agenta: neprepoznati unosi iz igara koje je presudio poslužitelj, još neprovjereni. igraca: različiti igrači (profil ili prijava), upisa: svi upisi.';

-- Odluka tocno ili varijanta za unos koji je dao samo jedan igrač ne ide u banku odmah. Čeka drugog igrača (tada je agent
-- upiše sam i javi autoru za naknadni pregled) ili autora.
alter table igra.provjere add column ceka boolean not null default false;
comment on column igra.provjere.ceka is 'Odluka tocno ili varijanta koja još nije upisana u banku, jer je unos dao samo jedan igrač. Čeka drugog igrača ili autora (igra.provjere_ceka).';

create view igra.provjere_ceka with (security_invoker = true) as
select v.id, v.created_at, v.kategorija_id, k.naziv as kategorija, k.pitanje, v.unos, v.presuda, v.obrazlozenje,
       v.igraca as igraca_tada,
       (select count(distinct coalesce(i.profil_id, g.igrac))::int
          from igra.pokusaji p
          join igra.igre g on g.id = p.igra_id and g.izvor = 'posluzitelj'
          left join igra.identiteti i on i.igrac = g.igrac
         where p.kategorija_id = v.kategorija_id and p.ishod = 'nepoznato' and igra.norm_unos(p.unos) = v.unos_norm) as igraca_sada
from igra.provjere v join igra.kategorije k on k.id = v.kategorija_id
where v.ceka and v.pregledano_at is null;
comment on view igra.provjere_ceka is 'Odluke tocno i varijanta koje čekaju (dao ih je samo jedan igrač). igraca_sada: koliko je igrača isti unos dalo do sada; od 2 naviše agent ih upisuje.';

revoke all on igra.za_provjeru, igra.provjere_ceka from public, anon, authenticated, service_role;
