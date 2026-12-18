# Album svetaca: novi likovi iz PixelLaba

Likovi koji u `album.js` imaju `uskoro: true` stoje u albumu kao „Uskoro” (ime i kratki životopis, bez dijelova). Kad dobiju sličicu, odmah ulaze u slagalice: nitko ne gubi ništa što je već dobio, a novi svetac počne stizati čim se oslobodi jedno od tri otvorena mjesta (`sljedeci()` u `album.js`).

## Koraci

1. U PixelLabu napravi lika (opis dolje) u istom stilu kao postojeći sveci: Ghibli-chibi, glatki detalji i meki obris. Za stil daj PixelLabu jednu postojeću sličicu, npr. `likovi/album/sveci/petar.png`.
   - Lik stoji sprijeda (smjer jug), prozirna pozadina, platno 192×192, lik visok oko 175 px. Aureolu ne crtaj: igra je dodaje sama.
   - Animacije sprijeda: disanje (oko 8 okvira, u krug) i naklon ili pozdrav (oko 13 okvira, jednom). Naklon nije obavezan.
2. Pozadina sličice: portret 192×256 (ili veći u omjeru 3:4), grad ili krajolik iz stupca Pozadina, bez ljudi, dnevno svjetlo. Za postaje s puta dobra su polazna slika `pozadina/<postaja>.webp`.
3. Spremi PNG-ove (mirno, mapa s okvirima disanja, mapa s okvirima naklona, pozadina) i pokreni:

   ```
   python3 alati/album_lik.py --id andrija --mirno andrija.png --disanje andrija_disanje/ --pozdrav andrija_pozdrav/ --pozadina carigrad.png
   ```

   Alat složi sve u `likovi/album/` i napravi `proba_andrija.png` (pogledaj sjedi li aureola iza glave; ako ne, ponovi s `--hy`).
4. U `album.js` kod tog lika makni `uskoro: true` i dodaj redak `lik: { … }` koji je alat ispisao. Karizmu (`kar`, `opis`, `zasto`) možeš dodati i kasnije: bez nje se u prozoru sveca samo ne pokazuje.
5. Podigni `album.js?v=` u `kasnije.js` i `kasnije.js?v=` u `index.html`. Ako lik piše pisma, dodaj mu id u `SLIKE` u `pisma.js` (i podigni `pisma.js?v=`).

## Likovi

Opisi za PixelLab su na engleskom, jer ga PixelLab najbolje razumije.

### Apostoli

| id | Ime | Pozadina | Opis za PixelLab |
|---|---|---|---|
| `andrija` | Sv. Andrija | Carigrad: Bospor, kupole i minareti | St. Andrew the Apostle, older fisherman with grey-white hair and beard, green tunic and brown mantle, holding a large X-shaped wooden cross and a fishing net |
| `jakov_st` | Sv. Jakov Stariji | Jeruzalem: zidine, Davidova kula | St. James the Greater as a pilgrim, dark beard, brown cloak with a scallop shell, wide-brimmed pilgrim hat, wooden pilgrim staff with a gourd |
| `ivan` | Sv. Ivan Apostol | Efez: Celzijeva knjižnica, kazalište | St. John the Apostle, young beardless man with brown hair, red mantle over green tunic, holding a golden chalice and a book, small eagle at his feet |
| `filip` | Sv. Filip | Hijerapolis: bijele vapnenačke terase (Pamukkale) i ruševine | St. Philip the Apostle, middle-aged man with a short dark beard, orange-red tunic, holding a tall staff topped with a small cross and two bread loaves |
| `bartol` | Sv. Bartol | Rim: otočić na Tiberu s crkvom | St. Bartholomew the Apostle, man with black curly hair and beard, violet mantle, holding a book and a small knife |
| `toma` | Sv. Toma | Ortona: grad na litici nad Jadranom | St. Thomas the Apostle, man with brown hair and short beard, blue tunic, holding a carpenter's set square and a spear |
| `matej` | Sv. Matej | Kafarnaum: obala Galilejskog jezera | St. Matthew the Apostle, man with dark beard, teal tunic, holding a quill and an open book, small money bag on his belt |
| `jakov_ml` | Sv. Jakov Mlađi | Jeruzalem: Hram i stare kuće | St. James the Less, gentle man with brown beard, white tunic and green mantle, holding a long wooden fuller's club |
| `tadej` | Sv. Juda Tadej | Rim: Bazilika sv. Petra | St. Jude Thaddeus, man with brown beard, green tunic and white mantle, round golden medallion with the face of Jesus on his chest, holding a wooden club |
| `simun` | Sv. Šimun | Rim: Bazilika sv. Petra iz drugog kuta | St. Simon the Zealot, older man with grey beard, red tunic and brown mantle, holding a large two-handled saw |
| `matija` | Sv. Matija | Jeruzalem: dvorana Posljednje večere na Sionu | St. Matthias the Apostle, man with dark beard, blue tunic and red mantle, holding a halberd and a book |

### Stari zavjet

| id | Ime | Pozadina | Opis za PixelLab |
|---|---|---|---|
| `noa` | Noa | Ararat: planina, korablja na vrhu, duga | Noah, kind old man with long white beard, brown robe, holding a small wooden ark, white dove with an olive branch on his hand |
| `abraham` | Abraham | Hebron: šatori i masline pod zvjezdanim nebom u sumrak | Abraham, old patriarch with long grey beard, striped robe and head cloth, shepherd's staff, small ram beside him |
| `josip_eg` | Josip Egipatski | Egipat: piramide, Nil, palme | young Joseph of Egypt, beardless, long coat of many colours with rainbow stripes, golden Egyptian collar |
| `mojsije` | Mojsije | Sinaj: stjenovita gora | Moses, old man with long white beard, red robe and brown mantle, holding the two stone tablets of the Ten Commandments and a wooden staff |
| `david` | Kralj David | Betlehem: brežuljci, ovce | young King David, shepherd boy with curly red-brown hair, small golden crown, holding a harp and a sling |
| `estera` | Kraljica Estera | Suza: perzijska palača sa stupovima | Queen Esther, young woman with long dark hair, royal purple and gold dress, golden crown, holding a scroll |
| `ilija` | Prorok Ilija | Karmel: gora nad morem | Prophet Elijah, man with long dark beard and wild hair, rough camel-hair mantle with leather belt, small raven carrying bread on his shoulder |
| `jona` | Prorok Jona | Jafa: luka, more, lađa | Prophet Jonah, man with brown beard, blue-grey robe, walking staff, a friendly big whale peeking from the sea behind him |
| `tobija` | Tobija | Niniva: rijeka Tigris i grad | young Tobias as a traveller, short tunic, travel bag, holding a fish, small dog at his feet |
| `rafael` | Sv. Rafael arkanđeo | Niniva: put uz Tigris | Archangel Raphael, young angel with large white wings and golden hair, green and white robes, pilgrim staff and a fish in his hand |
| `danijel` | Prorok Danijel | Babilon: plava Ištarina vrata | Prophet Daniel, young beardless man in a Babylonian robe, hands folded in prayer, a calm lion lying beside him |

### Ostalo

- **Marija** ima sličicu složenu od Gospe s puta, a pozadina joj je zasad zrcaljeni Nazaret od sv. Josipa. Prava pozadina: Nazaret s Bazilikom Navještenja, brežuljci, ljiljani (`--pozadina` uz `--mirno likovi/album/sveci/marija.png`, ili samo zamijeni `likovi/album/pozadine/marija.png`).
- Karizma za Mariju („Zagovor”) je prijedlog; karizme ionako još ne djeluju (`KARIZME_RADE`).
