-- Revizija 17. 12. 2026., C3 i C5, 2. korak: profilne funkcije samo s prijavom.
-- Primijeniti tek kad je objavljena nova stranica (profil.js zove ove funkcije preko Veza.rpc, s prijavom) i kad su igrači
-- imali dan da je učitaju. Prije toga stara stranica u otvorenoj kartici još zove ove funkcije bez prijave.
-- Prijava je prošla Cloudflare Turnstile, pa skripta više ne može bez prijave praviti profile, zauzimati nadimke ni pogađati kodove.
revoke execute on function public.profil_novi(jsonb), public.profil_ja(jsonb), public.profil_spremi(jsonb), public.profil_novi_kljuc(jsonb),
  public.profil_obrisi(jsonb), public.profil_po_kodu(jsonb), public.prati(jsonb), public.ne_prati(jsonb), public.ukloni_pratitelja(jsonb),
  public.prijatelji(jsonb), public.trazi_hodocasnike(jsonb), public.profil_pogled(jsonb) from public, anon;

-- Povratak, ako zatreba (npr. stara stranica u predmemoriji nečijeg preglednika):
-- grant execute on function public.profil_novi(jsonb), public.profil_ja(jsonb), public.profil_spremi(jsonb), public.profil_novi_kljuc(jsonb),
--   public.profil_obrisi(jsonb), public.profil_po_kodu(jsonb), public.prati(jsonb), public.ne_prati(jsonb), public.ukloni_pratitelja(jsonb),
--   public.prijatelji(jsonb), public.trazi_hodocasnike(jsonb), public.profil_pogled(jsonb) to anon;
