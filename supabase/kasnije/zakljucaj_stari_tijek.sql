-- DRUGI KORAK, zasebno odobrenje. Primijeniti tek nakon prijelaznog razdoblja (prijedlog: 3 dana nakon objave nove igre).
-- Do tada stare funkcije i dalje vraćaju odgovore i vjeruju pregledniku, pa zaštita vrijedi tek od ovog koraka.
--
-- Stara inačica igre iz predmemorije se ne ruši: dnevni_put odbije poziv, pa igra prijeđe na datoteke iz data/
-- (javna banka za vježbu). Njezini upisi se odbace, a nakon osvježavanja stranice igrač dobije novu inačicu.
begin;

revoke execute on function
  public.dnevni_put(date), public.vjezba(int), public.nova_vjezba(int, text[]), public.kategorije_po_id(text[]),
  public.zabiljezi(jsonb), public.zavrsi_put(jsonb), public.naknadni_km(jsonb), public.profil_dani_spremi(jsonb)
from public, anon, authenticated;

-- Profilne funkcije zove i prijavljeni i neprijavljeni preglednik jednako: samo uloga anon, kao i dosad.
revoke execute on function public.profil_pogled(jsonb) from authenticated;

insert into igra.postavke (kljuc, vrijednost, opis)
values ('stari_tijek_zakljucan', to_jsonb(now()), 'Kad su zaključane stare javne funkcije (dnevni_put, nova_vjezba, zabiljezi i druge).')
on conflict (kljuc) do update set vrijednost = excluded.vrijednost;

commit;

-- Povratak, ako zatreba: grant execute on function … to anon; za iste funkcije.
