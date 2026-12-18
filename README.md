# Hodočasnik

Besplatni dnevni kviz o katoličkoj vjeri na hrvatskom jeziku. Svaki dan donosi osam kategorija, iste za sve igrače, a svaki točan odgovor vodi hodočasnika dalje na putu od Rima do Jeruzalema.

**Igraj na [hodocasnik.eu](https://hodocasnik.eu)**

![Hodočasnik: Isus i hodočasnik na biciklu za dvoje](og.jpg)

## Kako se igra

- Svaki dan osam kategorija: Biblija, sveci, sakramenti, liturgija, Blažena Djevica Marija i drugo.
- Odgovor upisuješ sam i imaš 33 sekunde. Brži točan odgovor donosi bonus kilometre.
- Što je točan odgovor rjeđi, to brže vozilo s Isusom dolazi po tebe: od hodanja i magarca do helikoptera i mlažnjaka.
- Cijeli put od Rima do Jeruzalema ima 1200 km, preko Asiza, Loreta, Brezja, Trsata, Splita, Dubrovnika, Ohrida, Carigrada i Efeza.
- Svaki završeni dan pali vatricu. Danima na putu otključavaš likove i vozila u ormaru, skupljaš album svetaca i primaš pisma svetaca.

## Za roditelje, župe i škole

- Igra ne traži ime, e-poštu ni lozinku. Nema oglasa ni kupnje u igri.
- Profil hodočasnika nije obavezan. Za njega je dovoljan nadimak.
- Igra nema poruka među igračima ni slika igrača.
- Kategorije su iste za sve, pa se dan može igrati zajedno, u razredu ili na vjeronauku.

Pravila, bodovanje i privatnost su na stranici [O igri](https://hodocasnik.eu/o-igri).

## Tko priprema pitanja

Pitanja, crteže i animacije priprema umjetna inteligencija (Claude). Katolički svećenik i vjeroučitelj ih naknadno pregledava i ispravlja. Grešku ili ideju možeš poslati iz same igre, na dnu rezultata dana.

## Za razvoj

- [Tehnički opis igre](docs/tehnika.md): datoteke, scena, zvuk, ormar, karta i prepoznavanje odgovora
- [Poslužitelj](docs/posluzitelj.md): Supabase, presuđivanje, ograničenja i uvođenje promjena
- [Agenti](docs/agenti.md): provjera odgovora i pisma
- [Ispravci podataka](docs/ispravci-podataka.md)

Igra se objavljuje na Cloudflareu iz grane `main` (`wrangler.jsonc`). Promjene idu kroz pull request.

## Slova i karte

Slova Cinzel, Nunito, Baloo 2 i EB Garamond su pod licencom SIL Open Font License (`fonts/`). Podloga karte je iz Natural Earth (javno dobro).
