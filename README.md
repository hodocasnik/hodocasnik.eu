# Hodočasnik

Dnevni kviz o katoličkoj vjeri. Svaki dan osam kategorija, a svaki točan odgovor vodi hodočasnika dalje na putu od Rima do Jeruzalema.

Igra je na [hodocasnik.eu](https://hodocasnik.eu).

## Kako radi

- Stranica je obična statična stranica: `index.html`, `igra.js` (tijek igre), `scena.js` (pikselna scena i vozila iz ormara), `motor.js` (prepoznavanje odgovora), `ormar.js` (ormar, skinovi i izbor lika), `profil.js` (vatrice, profil hodočasnika i praćenje) i `o-igri.html`.
- Igra je preko cijelog ekrana, po uzoru na eraly.io i Dokle?: počinje uvodnom scenom (pravila, ormar, vatrice i gumb KRENI), gore su tri male pločice (izbornik s naslovom i gumbima, mjesto i zemlja, osam točkica dana, kilometri), pitanje visi na nebu, a odmah ispod ceste su sekunde, polje za odgovor i gumb. Platno scene pokriva cijeli ekran (`TOPR` redaka neba iznad trake, zemlja do dna); zgrade, crkve i drveće crtaju se oko 1,5 puta veći (`PZ`, `drawZ`). Pozadina je složena po uzoru na pikselne slikovnice: tri sloja planina i brežuljaka (`slojA`, `slojB`, `slojC`) crtaju se u pločice od 128 stupaca i pamte (`crtajSlojT`, `ploca`), svaki dalji sloj bljeđi je i prekriven bojom neba (zalazak, noć), krošnje i oblaci su od zaobljenih jastučića sjenčanih svjetlom zdesna (`jastuk`, `oblakV`), a ispod ceste je tamni okvir od trave i grmlja (`slojZ`). Rim (`rimScena`) se crta u istim sitnim pikselima kao likovi (`fine`): Bazilika sv. Petra s kupolom, Berninijeva kolonada, obelisk, pinije i Koloseum. Asiz (`asizScena`) isto: Bazilika sv. Franje (donji ulaz s renesansnim trijemom, lukovi Svetog samostana, samostan, zvonik, pročelje s ružom i Lođom blagoslova), travnjak PAX, grad u terasama, Minervin hram i Gradski toranj, sv. Rufin, sv. Klara, zidine i Rocca Maggiore. Zajednički fini alati (`kamenZid`, `crijep`, `prozor`, `kucaF`, `cempresF`, `maslinaF`, `pinijaF`) crtaju i talijanske rekvizite uz cestu (`PROPSF`: pinija, čempres, maslina, seoska kuća s golubinjakom, akvedukt, kapelica, cvjetna livada, bale sijena), gradić u daljini (`skylineIt`) i cvijeće ispod ceste (`travaF`, `makF`, `cvijetF`, `kamenF`). Loreto (`loretoScena`): Apostolska palača s lođama, fontana, Vanvitellijev zvonik, pročelje s brončanim vratima i satom, kip Siksta V., kupola i utvrđena apsida od opeke. La Verna (`vernaScena`) stoji uz cestu između Asiza i Loreta (`ZNAM`): litica, svetište, šuma i križ, sa zlatnim iskrama iznad kapelice stigmi. Hodočasnik i Isus su oko 1,5 puta veći (`LIK_R`). Kilometar puta je 20 piksela scene (`K`), pa veliki gradovi imaju mjesta jedan do drugoga. Nakon točnog odgovora najprije ide vožnja (helikopter i avion lete visoko), a tek onda odozdo stiže kutijica s odgovorom, vozilom i kilometrima; scena se pomakne gore da se hodočasnik vidi iznad nje. Nakon zadnjeg pitanja sama se otvara karta puta (`Karta.otvori` s `naZatvori`), a kad se zatvori, ispod čeka stranica s rezultatom dana: kilometri, ormar, dnevnik puta, vatrica, kopiranje i dijeljenje, vježba, odbrojavanje i odgovori: klikom na kategoriju otvore se oznake vozila (Hodanje, Magarac… s brojem odgovora), tražilica i svi točni odgovori s kilometrima. Visina igre je vidljivi dio ekrana (`visualViewport` u `igra.js`): kad se na mobitelu otvori tipkovnica, pitanje se podigne pod gornju traku, a `scena.js` umanji scenu (zoom out) tako da pitanje, hodočasnik i polje za odgovor ostanu vidljivi (`Scena.okvir`, CSS varijable `--hud`, `--nebo`).
- Likovi su chibi (64×96) i slažu se iz dijelova u pregledniku: `likovi/slagac.js` čita `likovi/ormar.json` i atlase `likovi/atlas_A_*.png` (veliki lik) i `likovi/atlas_S_*.png` (mali lik za vozila). Dok hoda, lik je veliki chibi (stil A): jedan piksel lika je pola piksela krajolika. Na vozilima vozilo ostaje u izvornoj veličini, a hodočasnik i Isus su mali chibi (stil S, 24×36) u istoj odjeći; pri ukrcaju se lik smanji, a pri iskrcaju naraste. Krajolik i vozila ostaju crtani kodom. `likovi/index.html` je alat za isprobavanje dijelova, a `likovi/pregled/` ima sve gotove likove.
- Atlase i `ormar.json` izrađuje generator u `alati/likovi/` (Python, numpy i Pillow): `python3 export_ormar.py izlaz/`. Popis dijelova i boja je u `catalog.py`, gotovi likovi u `presets.py`. Koža je samo u svijetlim i svijetlo smeđim tonovima.
- Ormar: 20 gotovih likova (skinova) otključava se igrom, a otključani skin otključa i svoje dijelove. Uz likove ormar ima i vozila: auto, motor, helikopter i avion (s bojom). Svi su crtani kodom u `scena.js` (`AUTI`, `MOTORI`, `HELI`, `AVM`), bez znaka i oblika ijedne marke. Uvjeti su u `ormar.js` (`PREDMETI`). Za testnu fazu `TEST = true` otvara skinove, dijelove i vozila.
- Karta puta: `karta.js` na kraju dana savije traku napretka u pikselnu kartu Sredozemlja (gumb Put na karti), a po njoj hoda igračev lik iz ormara (`Scena.likKarta`). Imena, padeži, kilometri i opisi postaja dolaze iz `scena.js` (`ST`), a `data/karta.json` ima obale i granice iz Natural Earth (javno dobro), koordinate, usputna mjesta, smjer natpisa, šalu svake postaje, imena mora i planine. Nova postaja na karti treba samo svoj unos u `data/karta.json`.
- `put.html` je Stanje na putu, dnevnik promjena za igrače. Vijesti su u `data/promjene.json`: nova ide na vrh, s novim `id`-om, a `vijesti.js` u igri pali zlatnu točkicu kad stigne nešto novo.
- Pitanja, raspored i šale dolaze iz baze igre (Supabase, Frankfurt). Kad baza ne odgovori, igra radi iz datoteka u `data/`.
- U kodu je samo javni ključ baze. Igra smije samo pozvati javne funkcije baze; tablice se izvana ne mogu čitati.
- Napredak igrača, odabrani lik i ormar spremaju se u pregledniku. Bez profila u bazu idu samo anonimni upisi, uz slučajnu oznaku koja vrijedi jedan dan. Pojedinosti su na stranici „O igri”.
- Vatrice: svaki završeni dnevni put je jedna vatrica, a dani zaredom su niz. Računaju se iz putova u pregledniku, pa rade i bez profila.
- Profil hodočasnika je dobrovoljan: nadimak i ključ od 20 znakova, bez e-pošte i lozinke. Baza čuva samo SHA-256 sažetak ključa. S profilom se završeni putovi i ormar spremaju u bazu (tablice `igra.profili`, `igra.profil_dani`, `igra.pracenja`) i vraćaju se ključem ili poveznicom `#kljuc-…` na drugom uređaju. Praćenje ide kodom od 6 znakova ili poveznicom `#prati-KOD`, a po nadimku samo ako je igrač to dopustio. Igra i ovdje zove samo javne funkcije baze (`profil_novi`, `profil_ja`, `profil_dani_spremi`, `profil_spremi`, `prati`, `prijatelji`, `trazi_hodocasnike` i druge).

## Sadržaj

Pitanja priprema umjetna inteligencija (Claude) i dodaje ih u igru odmah, a katolički svećenik i vjeroučitelj ih naknadno pregledava.

## Agent za provjeru odgovora

Zakazani zadatak (Claude) tri puta dnevno, u 6, 14 i 22 sata, uzima neprepoznate odgovore iz pogleda `igra.za_provjeru` i svaki zapisuje u `igra.provjere`:

- `tocno`: novi točan odgovor ide u `igra.odgovori` s `dodao = agent` i `pronadjeno = dan`. Igra takav odgovor dobiva s oznakom `|i`, pa igrač koji ga je upisao dobiva naknadne kilometre i nagradu Istraživač (+100 km, zlatni helikopter u ormaru, put `istrazivac`).
- `varijanta`: novi način pisanja postojećeg odgovora ide u njegove `uzorci`. Naknadno se priznaje, bez nagrade.
- `krivo`: česta zabuna ide u `igra.krivi_odgovori` s objašnjenjem.
- `nesigurno`: ništa se ne dodaje, a autor dobiva obavijest.
- `besmisleno`: samo se zapiše.

Sve odluke se naknadno pregledavaju (`pregledano_at`, `pregled`).

## Slova

Cinzel, Nunito i Baloo 2, pod licencom SIL Open Font License (datoteke `fonts/OFL-*.txt`).
