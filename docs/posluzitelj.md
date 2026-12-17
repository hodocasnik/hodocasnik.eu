# Poslužitelj presuđuje

Preglednik dobije popis odgovora kategorije tek kad je igrač završi. Presudu, vrijeme i kilometre računa poslužitelj.

## Tijek

| Korak | Poziv | Tko radi | Što vraća |
|---|---|---|---|
| otvaranje igre | `/auth/v1/signup` | Supabase Auth | anonimna prijava, pamti se u pregledniku i sama produljuje |
| dnevni put | `put_dana(p_dan, p_stara?)` | baza | 8 kategorija: id, naziv, razine, broj odgovora, dosadašnji rezultati |
| vježba | `put_vjezbe(p_izbjegni)` | baza | isto, najviše 12 na sat po identitetu |
| pitanje | `pocni_kategoriju(p_igra, p_kategorija)` | baza | tekst pitanja; od tog trenutka teku 33 s |
| odgovor | Edge funkcija `sudac`, `{radnja:'odgovori', igra, kategorija, unos, ne?}` | Deno + `motor.js` | `tocno`, `pitaj` (ime jednog odgovora i oznaka), `dvosmisleno`, `krivo` (poruka) ili `nema` |
| „Da” | `potvrdi_prijedlog(p_igra, p_kategorija, p_unos, p_oznaka)` | baza | `tocno`; oznaka vrijedi jednom, 40 s, za istu igru, kategoriju i unos |
| „Ne” | `sudac` s `ne: true` | Deno + `motor.js` | presuda `judge`, bez pitanja |
| odustajanje ili istek | `zavrsi_kategoriju` | baza | rezultat i nekoliko primjera |
| popis odgovora | `rezultat_kategorije` | baza | imena, razine, izvori; samo za gotovu kategoriju, bez uzoraka |
| završeni dani | `moji_dani(p_imam)` | baza | zapisi dana za vatrice, ormar, postignuća i kartu |
| kraj dana | `statistika_puta(p_igra, p_postaje?)` | baza | današnji hodočasnici: koliko ih je prošlo put i koliko je još na putu, prosjek, zbroj km (zajedno), uz kilometre postaja koliko je hodočasnika stalo na svakoj postaji (karta s krugovima, suputnici), stupci po 50 km, po kategoriji postotak točnih i najčešći odgovor, moja ocjena; samo za moj završeni dnevni put |
| ocjena dana | `ocijeni_dan(p_igra, p_ocjena)` | baza | ocjena 1–5 za moj završeni dnevni put; smije se promijeniti |
| poruka autoru | `posalji_poruku(p_tekst, p_igra?, p_okolina?)` | baza | greška ili ideja s kraja dana; najviše 5 na sat i 20 na dan; autor ih čita u `igra.poruke_pregled`, ocjene u `igra.ocjene_dana` |

Razlike prema prijedlogu iz zadatka: `dnevni_put` i `nova_vjezba` zovu se `put_dana` i `put_vjezbe`, jer stare funkcije istog imena
moraju raditi tijekom prijelaza. Pitanje ne dolazi uz popis kategorija, nego tek s `pocni_kategoriju`. Inače bi ga igrač mogao
pročitati prije nego krene vrijeme.

## Statistika za autora

Samo izravno u bazi (SQL editor u Supabaseu ili Claude preko `execute_sql`); igra i API ne mogu do toga (migracija `statistika_igre`).

| upit | što daje |
|---|---|
| `select * from igra.statistika_dani limit 14;` | po danima: koliko je hodočasnika prošlo dnevni put, koliko ih nije završilo, vježbe, km (prosjek, medijan, najviše, zajedno), do Jeruzalema, točnih od 8, ocjene i poruke |
| `select igra.izvjestaj();` ili `select igra.izvjestaj('2026-12-07');` | jedan dan: hodočasnici, samo otvorili igru, km po 100, po satima, igrači (novi i vratili se), po kategoriji igralo, točno, isteklo, preskočeno, sekunde, najčešći odgovori i neprepoznati unosi; ocjene i poruke |
| `select * from igra.poruke_pregled where procitano_at is null;` | nepročitane poruke s kraja dana (s km i ocjenom toga puta) |
| `select * from igra.ocjene_dana;` | ocjene dana po danima |
| `select * from igra.putovi where dan = igra.danas();` | svi završeni putovi jednog dana (izvor: poslužitelj, preuzeto ili stari put u pregledniku) |

Završeni putovi su u `igra.rezultati` (upisuju ih i poslužitelj i stari put u pregledniku). Igrač je poznat samo za putove na poslužitelju (od 7. 12. 2026.) i preuzete stare dane, pa novi i vratili se vrijede od tada.

## Zašto Edge funkcija, a ne PL/pgSQL

- **Održavanje**: preglednik, testovi i poslužitelj koriste istu datoteku `motor.js`. U PL/pgSQL-u bi trebao drugi motor (NFD normalizacija, dvije udaljenosti, izjednačenja) i stalni test podudarnosti.
- **Brzina**: motor treba ispod 1 ms. Ostalo su dva kratka poziva baze, pa funkcija radi u istoj regiji (`eu-central-1`).
- **Hladni start**: funkcija nema ovisnosti, samo `motor.js`. Igra je probudi dok igrač čita uvod (`Veza.probudi`). Vrijeme se računa s pola sekunde popusta za mrežu i tolerancijom od 3 s na kraju.
- **Sigurnost**: funkcija sama ne odlučuje tko smije slati. Igračevu prijavu prosljeđuje funkciji `posalji_unos`, a ona u bazi provjeri vlasnika, red, rok i broj slanja. Tajni ključ koristi samo za `sudac_*` funkcije.

## Ograničenja

- 40 slanja po kategoriji i igri; broje se i pitanja „Misliš na X?”. „Da” se ne broji, jer oznaku daje već izbrojano slanje.
- Rok je 33 s + 3 s. Kategorija kojoj je rok prošao zatvara se pri sljedećem pozivu.
- Kategorije idu redom, pa se iduće pitanje ne može otvoriti unaprijed.
- Istodobna slanja idu redom; čim jedno zatvori kategoriju, presude ostalih se ne otkrivaju.
- Vježba: 12 na sat (`igra.postavke.vjezbi_na_sat`), bez kategorija iz idućih 14 dana (`vjezba_razmak_dana`). Dosad je najviše bilo 18 završenih vježbi u danu, svih igrača zajedno.

## Naknadno priznavanje

Okidač na `igra.odgovori` zapiše kad se kategorija promijenila. Pogled `igra.naknadno_red` daje gotove kategorije iz zadnjih 7 dana s
nepoznatim pokušajima presuđenim prije promjene. Prvi igrač koji otvori igru potakne `sudac` s `{radnja:'naknadno'}`: on ponovno presudi
cijeli red (do 200 kategorija) za sve igrače, a svaka igra samo dohvati svoje kilometre (`moja_priznanja`). Nije potreban ni cron ni tajni ključ kod agenta.

## Bez veze i povijest gita

- `data/kategorije.json` je javna banka za vježbu: samo kategorije koje su već bile dnevni put i nisu više na rasporedu (`javna_banka`). Sada ih je 33, a puni se sama iz rasporeda. `data/raspored.json` više nema.
- Bez veze nema dnevnog puta. Vježba bez veze presuđuje se u pregledniku i ne broji se.
- 849 kategorija i raspored do travnja ostaju u povijesti gita. **Zaštita zato stvarno vrijedi za oko 50 posluženih kategorija kojih u gitu nema (baza ih poslužuje 900) i za sve nove.** I njih su stare funkcije davale svakome do zaključavanja 9. 12. 2026. (korak 6). Nove kategorije ne spremaj u repozitorij. Ako želiš da stari raspored iz gita ne pomaže, promiješaj raspored budućih dana u bazi.

## Uvođenje (svaki korak traži odobrenje)

1. Supabase, Authentication → Providers: uključi **anonimne prijave**. Ograničenje je 30 novih prijava na sat po IP-adresi; za škole i župe ga povećaj u Rate Limits.
2. Migracija `20261207210131_posluzitelj_sudi.sql`. Samo dodaje; stara igra radi dalje. **Primijenjeno 7. prosinca 2026.**, otisak svih funkcija i tablica isti je kao u testovima.
3. Edge funkcija: `supabase functions deploy sudac --no-verify-jwt`. **Inačica 1 objavljena 7. prosinca 2026.** preko Supabaseova MCP-a, s motorom uvezenim s točno određenog commita (`raw.githubusercontent.com/hodocasnik/hodocasnik.eu/7ee5b05…/motor.js`). Uvozi `motor.js` iz korijena repozitorija, pa se **nakon svake promjene motora mora ponovno objaviti**.
4. Provjera s jednim identitetom i `supabase/testovi/mjeri.js` na pravoj adresi; zatim Supabase advisors.
5. **Na dan objave postavi `posluzitelj_od` na taj dan** (`update igra.postavke set vrijednost = '"GGGG-MM-DD"' where kljuc = 'posluzitelj_od'`). Migracija ga je postavila na dan primjene, a dani od njega nadalje koje poslužitelj ne zna brišu se iz preglednika. Zatim merge PR-a: Cloudflare (Workers Builds) objavi novu igru na hodocasnik.eu za minutu do dvije. Najbolje malo iza ponoći.
6. Migracija `zakljucaj_stari_tijek` (revizija 8. 12. 2026., nalazi #1–#4 i #17; prije skripta `supabase/kasnije/zakljucaj_stari_tijek.sql`).
   U jednoj transakciji postavi `preuzimanje_do` (trenutak zaključavanja), ograniči preuzimanje starih dana na taj trenutak i
   oduzme pravo izvršavanja funkcijama `dnevni_put`, `vjezba`, `nova_vjezba`, `kategorije_po_id`, `zabiljezi`, `zavrsi_put`,
   `naknadni_km` i `profil_dani_spremi`. **Dok se to ne primijeni, stare funkcije i dalje daju odgovore i primaju lažne kilometre.**
   Provjera nakon primjene, kao `anon`: `dnevni_put` za sutra vraća grešku prava (42501), a `put_dana` i `sudac` rade dalje.
   **Primijenjeno 9. prosinca 2026. u 6:57:38** (verzija `20261209055738`); `preuzimanje_do` = `stari_tijek_zakljucan` = `2026-12-09T05:57:38Z`.
   Provjereno: 42501 za `dnevni_put` kao `anon`, svih 8 funkcija bez prava za `anon` i `authenticated`, `profil_pogled` samo `anon`,
   funkcije nove igre i dalje za `authenticated`; advisors: SECURITY DEFINER dostupnih ulozi `anon` 22 → 14, ulozi `authenticated` 17 → 16.
7. Migracija `za_provjeru_posluzitelj` (nalaz #3): red za agenta samo iz igara poslužitelja, `igra.provjere.ceka` i `igra.provjere_ceka`.
   **Primijenjeno 9. prosinca 2026. u 6:57:57** (verzija `20261209055757`); `za_provjeru` 163 → 138 unosa, svi iz igara poslužitelja.
   Otisak `igra.preuzmi`, `igra.za_provjeru` i `igra.provjere_ceka` u produkciji isti je kao u testovima.
   Zapisi 30 minuta nakon primjene (6:57–7:29): igra nije poslala nijedan zahtjev, pa ni 4xx ni 5xx (zadnji igrač bio je u 5:09).
   Zato je nova igra provjerena i izravno, kao `authenticated` u transakciji s `rollback`: `put_dana` vraća put s 8 kategorija, a `preuzmi_stare_dane` radi.
   Tekst zakazanog zadatka agenta zamijenjen tekstom iz `docs/agenti.md` u 6:59.
8. Migracija `igraci_za_provjeru` (nalaz #20 i popis B1): `igra.igrac_se_broji` (igrač se broji tek s 3 završena dnevna puta, a profil
   zbraja dane svih svojih uređaja), stupci `igraca`/`igraca_svi` u `za_provjeru` i `igraca_sada`/`igraca_sada_svi` u `provjere_ceka`
   te pogled `igra.sumnjive_odluke`. **Primijenjeno 9. prosinca 2026. u 14:03:12** (verzija `20261209130312`); tekst zakazanog
   zadatka agenta zamijenjen tekstom iz `docs/agenti.md` u 14:03:56.
   Provjereno: 42501 za `dnevni_put` kao `anon`; prava starih i novih funkcija ista kao poslije koraka 6; `igrac_se_broji` i sva tri
   pogleda bez prava za `anon`, `authenticated` i `service_role`; otisak funkcije i pogleda isti je kao u testovima (`sumnjive_odluke`
   kad testovi rade u UTC-u, jer se datum u pogledu ispisuje u vremenskoj zoni sesije). U tom trenutku: `za_provjeru` 9 unosa, nijedan
   s `igraca` ≥ 2; `provjere_ceka` 61 (33 tocno, 28 varijanta), nijedna s `igraca_sada` ≥ 2; `sumnjive_odluke` 69 (19 tocno, 50 varijanta);
   od 34 igrača u zadnja 3 dana broji se njih 7. Advisors nepromijenjeni (14 za `anon`, 16 za `authenticated`). Uzorci svih 18 068
   odgovora isti su kao u 10:45. Zapisi do 14:07: osim primjene i provjere 42501 nema grešaka; igra u tom vremenu nije slala zahtjeve.
9. **Revizija 17. 12. 2026. (priprema za pogon), redom; svaki korak traži odobrenje:**
   1. Migracija `20261217140000_revizija_prije_pogona.sql`. Polazi od funkcija kakve su u produkciji (otisak svih 8 zamijenjenih
      funkcija isti je kao u repozitoriju prije nje). Zatvara `statistika_dana` (C2); za dan iza `igra.danas()` ne vraća popis odgovora,
      primjere ni najčešće odgovore (B1); ograničenje po identitetu za izradu profila i traženje po kodu (C3, C5) i strožu provjeru
      nadimaka (C4); naknadno presuđivanje uz zakup od 90 s, pa ga radi samo jedna kopija suca (E3). Profilne funkcije rade i dalje za
      `anon`, pa stara stranica ne puca. Provjera nakon primjene: `statistika_dana` kao `anon` vraća 42501, a `put_dana` i `sudac` rade.
   2. Edge funkcija `sudac` s motorom **u paketu**, ne s `raw.githubusercontent.com`: objavljuju se dvije datoteke, `index.ts` (u njoj
      `import './motor.js';` umjesto `../../../motor.js`) i `motor.js` iz istog commita. Tek nakon koraka 1, jer zove `sudac_naknadno_pusti`.
      Bez ovoga repozitorij ne smije postati privatan: stari sudac bi izgubio motor.
   3. Merge PR-a: Cloudflare objavi stranicu (profil ide kroz prijavu uređaja, nova poruka kad poslužitelj ne odgovara, sitnice sučelja).
   4. Dan kasnije migracija `20261217140100_profili_samo_uz_prijavu.sql`: profilne funkcije samo uz prijavu (`authenticated`).
      Povratak je naredba na dnu migracije.
   5. Migracija `20261217050000_pisma.sql` (pisma iz baze). Do tada igra čita ugrađena pisma iz `data/pisma.json`.
   6. C1: promiješati raspored budućih dana u bazi (stari raspored i banka ostaju u povijesti gita) i zatim repozitorij učiniti privatnim
      (GitHub → Settings → Danger zone). Prije toga provjeriti da Cloudflare Workers Builds ima pristup privatnom repozitoriju.
   7. Supabase → Authentication: provjeriti da je CAPTCHA (Turnstile) uključena i koliko je ograničenje anonimnih prijava po IP-adresi.

Prijelaz: dan započet starom igrom nastavlja se na istom mjestu, a završeni dani preuzimaju se iz upisa koje baza već ima, uz ponovno
izračunate kilometre. Dani odigrani bez veze s bazom nemaju upisa, pa ih poslužitelj ne može potvrditi; oni prije uvođenja ostaju samo u pregledniku.
Te upise je `zabiljezi` primao bez prijave, pa `igra.preuzmi` (i kroz `preuzmi_stare_dane` i kroz `put_dana` s `p_stara`) preuzima samo
dane do dana zaključavanja i samo pokušaje upisane prije trenutka `preuzimanje_do` (`igra.postavke`). Bez te postavke nema preuzimanja.
Izmišljeni upisi napravljeni prije zaključavanja za taj i prethodni dan (`zabiljezi` je primao samo jučer, danas i sutra) i dalje bi
se mogli preuzeti; u bazi 8. 12. 2026. takvih nema (nijedan nepreuzeti stari dan nema „točan” odgovor brži od 2 s).

Povratak: prije koraka 6 dovoljno je vratiti prethodnu inačicu stranice. Nakon njega treba vratiti i prava starim funkcijama (naredba je na dnu migracije).

## Što zaštita ne rješava

- Anonimna prijava je besplatna. Tko u jednom pregledniku završi dan, vidi odgovore i može u drugom (nova prijava) odigrati isti dan. Usporava ga samo ograničenje prijava po IP-adresi. Jače od toga je CAPTCHA ili obavezan profil.
- Igrač i dalje može tražiti odgovor na internetu; za to ima 33 sekunde.

## Testovi (samo lokalno)

```
cd supabase/testovi && npm ci && cd ../..
export PG_URL=postgres://postgres@127.0.0.1:5432/postgres   # Postgres 17
node supabase/testovi/baza.js          # tijek, ograničenja, oznake, profil, prava, zaključavanje
node supabase/testovi/napadi.js        # isti napadi na produkciju prije revizije 8. 12. i na novo stanje
node supabase/testovi/rezultat.js      # statistika dana, poruke i ocjena
node supabase/testovi/mjeri.js         # p50 i p95
PLAYWRIGHT=playwright node supabase/testovi/preglednik.js --slike /tmp
PLAYWRIGHT=playwright node supabase/testovi/opcije.js --slike /tmp   # sve mogućnosti pitanja, spora i prekinuta veza
```

`stog.js` je mala zamjena za Supabase API (prijava, RPC s ulogama, Edge funkcija u Denu). Migracije i prava provjeravaju se na pravom
Postgresu, ali PostgREST, Supabase Auth i ulazni poslužitelj nisu pravi; zato postoji korak 4.
