# Album svetaca: likovi iz PixelLaba

U prosincu 2026. 63 nova lika dobila su sličicu, disanje i pozadinu u PixelLabu: najprije 22 (apostoli i Stari zavjet), a 19. prosinca još 21 (Isusove učenice, još likova Staroga zavjeta i sveci od srednjeg vijeka do danas) i Isus, pa u drugom krugu još 20. Prva 43 imaju i naklon, a od zadnjih 20 samo petero (vidi tablicu); ostali imaju `pozdrav: false`. Svi osim Isusa, Josipa i Gospe (navrhu albuma, otključani svakome) su slagalice. Lik bez sličice može se i dalje dodati s `uskoro: true`: stoji u albumu kao „Uskoro” (ime i kratki životopis, bez dijelova). Kad dobije sličicu, odmah ulazi u slagalice: nitko ne gubi ništa što je već dobio, a novi svetac počne stizati čim se oslobodi jedno od tri otvorena mjesta (`sljedeci()` u `album.js`).

## Kako su napravljeni (prosinac 2026.)

- **Lik:** `create_character`, mode v3, 192 px, view side, single color black outline, high detail (6 generacija). Opis počinje istim stilom kao postojeći sveci („Cute chibi … in a warm, gentle hand-painted style inspired by classic Japanese animated films (Ghibli-like) …”), a završava s „Standing upright, facing the viewer straight on … No halo, no text, plain transparent background.” U PixelLabu se zovu kao u tablicama dolje (npr. „Svetac Andrija B”, „Noa”).
- **Disanje:** `animate_character`, mode pixminimax, 8 okvira, samo jug (1 generacija): „very subtle calm idle breathing: chest and shoulders rise and fall gently, head stays almost still, feet planted, holding everything steady, loops seamlessly”. Album uzima prvih 8 od 9 okvira.
- **Naklon (pozdrav):** pixminimax, 12 okvira, jug (2 generacije): „greets warmly: gives a small kind nod and a gentle bow of the head and shoulders, then straightens up and returns to standing exactly as at the start, smiling”.
- **Pozadina:** `create_image_pixflux` 192×256 (1 generacija) iz izreza slike postaje s puta (`pozadina/<postaja>.webp`, 288×384 smanjeno na 192×256) kao `init_image`; jačina 250–300 za postaje s puta, 80–150 kad se mijenja mjesto (Egipat, Babilon…). Opis: „Portrait album card background, crisp pixel-art landscape in a warm Ghibli-like hand-painted style: <mjesto>, soft blue sky with white clouds, open ground in the lower part, no people”.
- Sve je skupljeno alatom `alati/album_lik.py` (dolje). Ukupno oko 250 generacija za prva 22 lika i 23 pozadine, oko 215 za drugih 21 i Isusa i 167 za zadnjih 20 (s nekoliko ponovljenih).
- **Naklon od 8 okvira** stoji 1 generaciju umjesto 2 (pixminimax naplaćuje 4 i 8 okvira jednako); tako su napravljeni nakloni u drugom krugu.
- **Aureola koju PixelLab sam nacrta** (Mihael) makne se iz mirne slike skriptom, a disanje se onda napravi od te slike (`animate_character` s `custom_start_frame_url`), da ni ono nema aureolu. Alat `album_lik.py` tada dobije popravljenu mirnu sliku.
- **Skidanje:** cijeli lik sa svim animacijama skine se kao ZIP bez prijave: `https://api.pixellab.ai/mcp/characters/<id lika>/download` (mape `Idle/rotations/south.png` i `Idle/animations/<ime animacije>/south/frame_000.png` …), a gotova slika s `https://api.pixellab.ai/mcp/images/<job id>/download`.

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
| `andrija` | Sv. Andrija | Carigrad: Bospor, kupole i minareti | St. Andrew the Apostle, white hair and beard, sky-blue tunic, rust-red mantle, a wooden cross and a fishing net (PixelLab iz teksta crta običan križ, ne križ u obliku slova X) |
| `jakov_st` | Sv. Jakov Stariji | Jeruzalem: zidine, Davidova kula | St. James the Greater as a pilgrim, dark beard, brown cloak with a scallop shell, wide-brimmed pilgrim hat, wooden pilgrim staff with a gourd |
| `ivan` | Sv. Ivan Apostol | Efez: Celzijeva knjižnica, kazalište | St. John the Apostle, young beardless man with brown hair, red mantle over green tunic, holding a golden chalice and a book, small eagle at his feet |
| `filip` | Sv. Filip | Hijerapolis: bijele vapnenačke terase (Pamukkale) i ruševine | St. Philip the Apostle, middle-aged man with a short dark beard, orange-red tunic, holding a tall staff topped with a small cross and two bread loaves |
| `bartol` | Sv. Bartol | Rim: otočić na Tiberu s crkvom | St. Bartholomew the Apostle, man with black curly hair and beard, violet mantle, holding a book and a small knife |
| `toma` | Sv. Toma | Ortona: grad na litici nad Jadranom | St. Thomas the Apostle, man with brown hair and short beard, blue tunic, holding a carpenter's set square and a spear |
| `matej` | Sv. Matej | Kafarnaum: obala Galilejskog jezera | St. Matthew the Apostle, man with dark beard, teal tunic, holding a quill and an open book, small money bag on his belt |
| `jakov_ml` | Sv. Jakov Mlađi | Jeruzalem: Hram i stare kuće | St. James the Less, gentle man with brown beard, white tunic and green mantle, holding a long wooden fuller's club |
| `tadej` | Sv. Juda Tadej | Rim: Bazilika sv. Petra | St. Jude Thaddeus, man with brown beard, green tunic and white mantle, round golden medallion with the face of Jesus on his chest, holding a wooden club |
| `simun` | Sv. Šimun | Rim: Bazilika sv. Petra iz drugog kuta | St. Simon the Apostle, older man with grey beard, red tunic and brown mantle, a simple carpenter's handsaw pointing down, no weapons (prvi pokušaj s „bow saw” dao je samostrel) |
| `matija` | Sv. Matija | Jeruzalem: dvorana Posljednje večere na Sionu | St. Matthias the Apostle, man with dark beard, blue tunic and red mantle, holding a halberd and a book |

### Stari zavjet

Arkanđeo Rafael stoji uz Tobiju. Likovi dodani 19. prosinca su u tablici niže.


| id | Ime | Pozadina | Opis za PixelLab |
|---|---|---|---|
| `noa` | Noa | Ararat: planina, korablja na vrhu, duga | Noah, kind old man with long white beard, brown robe, holding a small wooden ark, white dove with an olive branch on his hand |
| `abraham` | Abraham | Hebron: šatori i masline pod zvjezdanim nebom u sumrak | Abraham, old patriarch with long grey beard, striped robe and head cloth, shepherd's staff |
| `josip_eg` | Josip Egipatski | Egipat: piramide, Nil, palme | young Joseph of Egypt, beardless, long coat of many colours with rainbow stripes, golden Egyptian collar |
| `mojsije` | Mojsije | Sinaj: stjenovita gora | Moses, old man with long white beard, red robe and brown mantle, holding the two stone tablets of the Ten Commandments and a wooden staff |
| `david` | Kralj David | Betlehem: brežuljci, ovce | young King David, shepherd boy with curly red-brown hair, small golden crown, holding a harp and a sling |
| `estera` | Kraljica Estera | Suza: perzijska palača sa stupovima | Queen Esther, young woman with long dark hair, royal purple and gold dress, golden crown, holding a scroll |
| `ilija` | Prorok Ilija | Karmel: gora nad morem | Prophet Elijah, man with long dark beard and wild hair, rough camel-hair mantle with leather belt, small raven carrying bread on his shoulder |
| `jona` | Prorok Jona | Jafa: luka, more, lađa | Prophet Jonah, man with brown beard, blue-grey robe, walking staff, a friendly big whale peeking from the sea behind him |
| `tobija` | Tobija | Niniva: rijeka Tigris i grad | young Tobias as a traveller, short tunic, travel bag, holding a fish, small dog at his feet |
| `rafael` | Sv. Rafael arkanđeo | Niniva: put uz Tigris | Archangel Raphael, young angel with large white wings and golden hair, green and white robes, pilgrim staff and a fish in his hand |
| `danijel` | Prorok Danijel | Babilon: plava Ištarina vrata | Prophet Daniel, young beardless man in a Babylonian robe, hands folded in prayer, a calm lion lying beside him |

### Dodano 19. prosinca 2026.

Isus je PixelLab lik s puta („Isus Ghibli A”): sličica je njegov pogled sprijeda, disanje je njegova postojeća animacija „disanje (pixminimax)”, a naklon je napravljen kao kod ostalih. Pozadina je Galilejsko jezero. U albumu stoji navrhu, između Josipa i Gospe, otključan svakome. Gospa se na pločici zove „Gospa” (`kratko`), a puno ime ostaje „Blažena Djevica Marija”.

| id | Ime | Skupina | Pozadina | Opis za PixelLab |
|---|---|---|---|---|
| `marta` | Sv. Marta | Apostoli | Betanija: selo na brežuljku | young woman, brown hair under a cream veil, ochre-orange dress, white apron, keys on the belt, clay water jug and a wooden ladle |
| `marija_bet` | Sv. Marija Betanijska | Apostoli | Betanija: dvorište kuće | young woman, long dark hair, sky-blue veil, rose-pink dress, holding a small white alabaster jar of perfume |
| `magdalena` | Sv. Marija Magdalena | Apostoli | vrt s praznim grobom, Jeruzalem u daljini | long wavy auburn hair, green dress, deep red mantle, holding a red Easter egg, other hand on her heart |
| `adam` | Adam | Stari zavjet | edenski vrt s rijekom | curly brown hair and beard, fur tunic with leaves and a vine belt, barefoot, wooden digging stick, white rabbit at his feet |
| `eva` | Eva | Stari zavjet | edenski vrt s jabukom | long golden-brown hair with a crown of white flowers, fur dress covered with leaves, barefoot, holding a red apple |
| `sara` | Sara | Stari zavjet | Mamre: šatori pod hrastovima | joyful elderly woman, grey hair under a cream veil, striped robe, holding a smiling baby (Izak) |
| `melkisedek` | Melkisedek | Stari zavjet | Šalem: grad na brdu | old priest-king, white hair and beard, golden crown, white robe, purple mantle, round loaf of bread and a golden cup |
| `jakov_iz` | Jakov (Izrael) | Stari zavjet | Betel: stube svjetla do neba | shepherd in his fifties, dark hair with grey, striped robe, sheepskin mantle, shepherd's staff, white lamb |
| `josua` | Jošua | Stari zavjet | Jerihon: zidine i palme | short black hair and beard, sand tunic, dark blue cloak, holding a ram's horn trumpet (shofar), no weapons |
| `salomon` | Kralj Salomon | Stari zavjet | Salomonov hram | young king, dark curly hair and short beard, golden crown, red royal robe, scroll, teaching gesture |
| `ezekiel` | Prorok Ezekiel | Stari zavjet | rijeka Kebar u Babiloniji | dark beard, white priestly headband and robe, deep blue mantle, open scroll |
| `katarina` | Sv. Katarina Sienska | Sveci | Siena | Dominican habit (white tunic, white and black veil, black mantle), white lily and a book |
| `ignacije` | Sv. Ignacije Lojolski | Sveci | Loyola: kuća-kula u baskijskim brdima | bald with dark hair at the sides, short beard, black Jesuit cassock, book with a golden sun emblem |
| `terezija` | Sv. Terezija Avilska | Sveci | Ávila: zidine | Carmelite habit (brown tunic and scapular, cream mantle, black veil), quill pen and an open book |
| `filip_neri` | Sv. Filip Neri | Sveci | Rim | joyful elderly priest, white hair and beard, black cassock with white surplice, white lily, waving |
| `franjo_sal` | Sv. Franjo Saleški | Sveci | Annecy: jezero i Alpe | bishop with a full brown beard, bare head, black cassock, short purple cape, golden cross, quill pen and letters (prvi pokušaj s „purple skullcap” dao je lubanju na glavi) |
| `don_bosco` | Sv. Ivan Bosco | Sveci | Torino s Alpama | grown-up priest in his forties, wavy dark hair, black cassock, three juggling balls (prvi pokušaj izgledao je kao dječak) |
| `savio` | Sv. Dominik Savio | Sveci | selo u Pijemontu | schoolboy of about thirteen, 19th-century navy jacket, prayer book and rosary |
| `padre_pio` | Sv. Pio iz Pietrelcine | Sveci | San Giovanni Rotondo | elderly Capuchin, grey-white beard, brown habit with hood, white rope belt, brown fingerless gloves, rosary |
| `faustina` | Sv. Faustina Kowalska | Sveci | Krakov | young nun in a black habit with white coif, small picture of the Divine Mercy (red and pale rays) |
| `carlo` | Sv. Carlo Acutis | Sveci | Asiz | teenage boy, wavy dark hair, red polo shirt, jeans, white sneakers, backpack, small laptop |

### Dodano 19. prosinca 2026., drugi krug

Dorin izbor: sveci našeg doba, hrvatski sveci, zaštitnici putnika, arkanđeli, Isusovi prijatelji, hrabre žene s Izaijom i patrijarsi. Naklon (8 okvira) imaju Ivan Pavao II., Majka Terezija, Mala Terezija, Nikola Tavelić i Leopold Mandić.

| id | Ime | Skupina | Pozadina | Opis za PixelLab |
|---|---|---|---|---|
| `lazar` | Sv. Lazar | Apostoli | Betanija: otvoreni grob u brdu | joyful young man, short brown beard, cream tunic, white linen burial strips loosely draped over his shoulders |
| `ivan_krst` | Sv. Ivan Krstitelj | Apostoli | rijeka Jordan | wild dark hair and beard, camel-hair tunic, leather belt, red mantle, reed staff with a small cross and scroll banner, lamb |
| `stjepan` | Sv. Stjepan prvomučenik | Apostoli | gradska vrata Jeruzalema | young deacon, red dalmatic over white alb, palm branch and a book |
| `gabrijel` | Sv. Gabrijel arkanđeo | Apostoli | Nazaret u jutarnjem svjetlu | young angel, golden curls, white wings, white robe, sky-blue mantle, white lily |
| `mihael` | Sv. Mihael arkanđeo | Apostoli | Monte Sant’Angelo | young angel, auburn hair, white wings, golden armour, red cape, sword pointing down, shield with a cross (PixelLab je nacrtao aureolu i iskrice: maknute skriptom) |
| `izak` | Izak | Stari zavjet | gora Morija sa žrtvenikom | young man, curly black hair, striped robe, bundle of firewood on his back, small ram |
| `rebeka` | Rebeka | Stari zavjet | zdenac kod Harana s devama | young woman, black braid, striped headscarf, turquoise dress, big clay water jar |
| `rahela` | Rahela | Stari zavjet | brežuljci kod Betlehema s ovcama | young shepherdess, light green veil, violet dress, shepherd's crook, sheep |
| `ruta` | Ruta | Stari zavjet | žetva ječma kod Betlehema | young woman, ochre headscarf, rust apron, bundle of golden wheat sheaves |
| `judita` | Judita | Stari zavjet | Betulija na brdu | brave widow, black hair, purple veil and dress with gold, basket of bread, no weapons |
| `izaija` | Prorok Izaija | Stari zavjet | Jeruzalem na Sionu | grey-brown beard, white robe, violet mantle, open scroll |
| `kristofor` | Sv. Kristofor | Sveci | gaz preko rijeke | gentle giant, curly hair and beard, green tunic, red cloak, staff, Child Jesus with a globe on his shoulders |
| `juraj` | Sv. Juraj | Sveci | Kapadocija | young Roman soldier in silver armour, red cross, red cloak, lance with a banner, tiny tamed green dragon |
| `jeronim` | Sv. Jeronim | Sveci | Betlehem, Bazilika Rođenja | old scholar, long white beard, red robe, open book and quill, small lion |
| `nikola_tav` | Sv. Nikola Tavelić | Sveci | Šibenik, katedrala sv. Jakova | Franciscan friar, tonsure, brown habit, palm branch and a small cross |
| `marko_kriz` | Sv. Marko Križevčanin | Sveci | Križevci | young priest, black cassock, white surplice, red stole, palm branch and a book |
| `leopold` | Sv. Leopold Bogdan Mandić | Sveci | Padova | tiny elderly Capuchin, round glasses, grey beard, purple confessor's stole, prayer book |
| `mala_terezija` | Sv. Terezija od Djeteta Isusa | Sveci | Lisieux | young Carmelite nun, crucifix and pink roses |
| `majka_terezija` | Sv. Majka Terezija | Sveci | stara ulica u Kalkuti | elderly nun in a white sari with blue stripes, hands joined with a rosary |
| `ivan_pavao` | Sv. Ivan Pavao II. | Sveci | Rim, Trg sv. Petra | smiling pope, white cassock and zucchetto, pastoral staff with a crucifix, waving |

### Ostalo

- **Marija** ima sličicu složenu od Gospe s puta (disanje bez naklona) i pozadinu Nazareta iz PixelLaba (pixflux, kao ostale).
- Karizma za Mariju („Zagovor”) je prijedlog; karizme ionako još ne djeluju (`KARIZME_RADE`).
