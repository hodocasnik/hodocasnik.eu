# Ormar u Ghibli chibi stilu (PixelLab)

Novi ormar za Hodočasnika i Hodočasnicu. **Još nije u igri:** ova mapa je samo materijal koji čeka odobrenje.
`ormar.js` i postojeći `likovi/ormar.json` se ne mijenjaju.

- 2 baze (Hodočasnik i Hodočasnica): prozirni likovi u donjem rublju, platno 256×256
- 126 predmeta kao zasebni prozirni slojevi (56 muških, 70 ženskih)
- 20 kompleta iz originalne igre i tri tajna kompleta koji se otključavaju kodom
- 4 boje kože i boja očiju, rade se u kodu bez novih slika

Pregled je u mapi `pregled/`:

- `kompleti_sprijeda_bocno.png` prikazuje sve komplete sprijeda i bočno
- `hod_*.png` i `voznja_*.png` prikazuju četiri okvira hoda i vožnje za svaki komplet
- `svi_kompleti_hod.gif` i `svi_kompleti_voznja.gif` prikazuju 20 originalnih kompleta u pokretu
- `tajni_komplet_N.png` i `.gif` prikazuju svaki tajni komplet na svih pet animacija
- `predmeti_*.png` je katalog predmeta

## Mape

```
<lik>/baza/south.png, east.png           lik bez odjeće (sprijeda / bočno udesno)
<lik>/baza/<animacija>/NN.png            okviri animacije, bočno udesno
<lik>/predmeti/<utor>-<ime>-<id>/...     isto za svaki predmet: south.png, east.png, <animacija>/NN.png
```

Pogled ulijevo (west) je bočna slika zrcaljena vodoravno.

Animacije s brojem obučenih predmeta (okviri / Hodočasnik / Hodočasnica):

| Mapa | Okviri | Hodočasnik | Hodočasnica |
|---|---|---|---|
| `hod-udesno` | 9 | 50 | 62 |
| `voznja-sjedi-ruke-naprijed` (auto, motor, helikopter, jet) | 9 | 44 | 55 |
| `pedaliranje-12-b-bez-predmeta` (tandem) | 12 | 16 | — |
| `pedaliranje-12-c-sake` (tandem) | 12 | samo baza | 23 |
| `jahanje-12-magarac` | 6 | 16 | 23 |
| `jahanje-4-b-sake` | 4 | 16 | 23 |
| `pedaliranje-12-vozila` | 12 | samo baza | samo baza |
| `jahanje-12-b-noge-vise` | 12 | samo baza | — |
| `jahanje-4-noge-vise` | 4 | samo baza | — |

Polje `animacije` u `ormar.json` kaže na kojoj je animaciji koji predmet obučen.
Predmeti izvan kompleta (npr. flanel košulja, traper jakna) zasad imaju samo slike sprijeda i bočno.

## Slaganje sloja po sloja

Redoslijed crtanja (`redoslijed_crtanja` u `ormar.json`):

`stap_iza → baza → donji → obuca → gornji → pojas → ruksak → u_ruci → ogrtac → kosa → brada → pokrivalo → aureola`

Pravila koja igra mora primijeniti (zapisana su i u `ormar.json` pod `pravila`):

1. **Kosa pod pokrivalom:** pokrivalo s `skriva_kosu: true` (veo, marame, kukuljice) skriva kosu potpuno.
   Uz ostala pokrivala (`reze_kosu: true`) u svakom stupcu se brišu pikseli kose iznad gornjeg ruba pokrivala.
2. **Brade** su vlastiti utor i crtaju se odmah iza kose.
3. **Štapovi:**
   - Dugi štapovi (`stap: "iza"`) crtaju se iza tijela, a štapovi za hodanje (`stap: "sprijeda"`) ispred.
   - PixelLab ih u pokretu crta u komadima, pa se u pokretu crta cijeli štap s bočne slike i pomiče se zajedno s rukom.
4. **Vožnja:**
   - Predmeti iz ruku se ne crtaju.
   - Dijelovi ruksaka ispred tijela se brišu.
   - Petlja počinje od okvira 2, jer su okviri 0–1 sjedanje.
5. **Rublje:** gdje se kroz odjeću u pokretu vidi bijelo rublje baze, popunjava se bojom okolne odjeće.
6. **Boja kože:** pikseli kože baze množe se omjerom odabranog tona i referentnog tona (`koza` u `ormar.json`).
7. **Boja očiju:** mijenja se samo nijansa piksela šarenice, a svjetlina ostaje.
8. **Tjeme:** kad kosa pokriva tjeme, brišu se pikseli baze koji vire iznad gornjeg ruba kose.
   Brade i tonzura ne pokrivaju tjeme, pa se kod njih baza ne dira.
9. **Tirkizni pikseli:** PixelLab na rubu nekih predmeta ostavi nekoliko tirkiznih piksela.
   Na kosi i na predmetima s `ocisti_tirkiz: true` oni se boje u tamni ton predmeta.

Sva pravila su već napisana u Pythonu u `alati/likovi/ghibli/`.
Ondje se nalazi i referenca od koje treba krenuti kad se ormar bude ugrađivao u `ormar.js`.

## Tajni kompleti

Repo je javan, pa imena i kodovi tajnih kompleta nisu ovdje zapisani.
U datotekama se zovu „Tajni komplet 1”, „Tajni komplet 2” i „Tajni komplet 3”.
U `ormar.json` stoji samo `kod_sha256`, tj. SHA-256 upisanog koda (malim slovima, bez razmaka).
Igra izračuna hash onoga što igrač upiše i usporedi ga s tim poljem.
Komplet ima `ime_iz_koda: true`, što znači da ga igra prikazuje pod imenom koje je igrač upisao.
Hash kratke riječi lako se pogodi isprobavanjem, pa ovo nije prava zaštita koda.

## Ponovna izrada

Izvor su dvije PixelLab lutke:

- Hodočasnik `c11b55fe-a604-47b4-8f1a-637641bff688`
- Hodočasnica `1118dd99-8db9-4801-aebe-bdcc01a80d0a`

Izvoz (`/mcp/characters/<id>/outfit`) se raspakira u `<izvor>/hodocasnik` i `<izvor>/hodocasnica`, a zatim:

```
python3 alati/likovi/ghibli/izvoz_ormara.py <izvor> likovi/ormar-ghibli
python3 alati/likovi/ghibli/kompleti_sheet.py <izvor> likovi/ormar-ghibli/pregled/kompleti_sprijeda_bocno.png
python3 alati/likovi/ghibli/kompleti_anim.py <izvor> hod <mapa-za-rezultat> hodocasnica
```

Pregled jednog tajnog kompleta radi se u dva koraka.
Prvo se `kompleti_anim.py` pokrene po jednom za svaku animaciju, s `KOMPLETI_MAPA=alati/likovi/ghibli/tajni_komplet_N.json`.
Zatim `komplet_prikaz.py` iz tih GIF-ova složi sliku i zajednički GIF.
