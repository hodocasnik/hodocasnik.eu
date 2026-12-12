# Vozila iz PixelLaba

Nova vozila za igru, nacrtana i animirana u PixelLabu: **sivi magarac** (Isus vodi magarca za uže, hodočasnik jaše) i **plavi tandem** (Isus vozi naprijed, hodočasnik pedalira straga). Pregled je u `vozila/pregled.html`.

**U igri (faza 3):** `scena.js` crta magarca i tandem iz ovih atlasa (slojevi vozila, Isus, stremeni, uzde), a jahač je
igračev lik iz ormara iz `likovi/put/` (`GhibliPut.jahac`), sa svim predmetima ormara, a ne samo s kompletima iz ove mape.
Koju sličicu jahanja ili pedaliranja uzeti za svaki od 24 kadra i gdje stoji, te koji je dio daljnja noga, `put_pakiraj.py`
izračuna iz ovih atlasa (`put.json` → `vozila`). Dok se slike ili lik ne učitaju, crta se staro vozilo iz koda.

## Što je u mapi

- `vozila.json` je popis vozila, slojeva, kadrova i odjeće.
- `slike/*.png` su atlasi: `<vozilo>.png` ima slojeve zajedničke za oba jahača, a `<vozilo>_decko.png` i `<vozilo>_cura.png` slojeve za tog jahača.
- `vozila.js` slaže jedan kadar (`Vozila.ucitaj`, `crtaj`).
- `pregled.html` prikazuje sva vozila, jahače i komplete u pokretu, na cesti koja se miče brzinom vozila.

## Kako se slaže kadar

Svako vozilo ima svoje platno (`sirina` × `visina`, tlo na visini `tlo`) i petlju od `kadrova` kadrova po `ms` milisekundi. Pozadina se po kadru pomakne za `brzina` piksela (pri mjerilu 1), pa kopita i kotači ne kližu. Slojevi idu redom iz `slojevi`:

- **Magarac:** sjena, daljnji stremen, daljnja noga jahača (potamnjena), željezo daljnjeg stremena, magarac, bliži stremen, uzde, jahač, željezo bližeg stremena preko cipele, a na kraju Isus s užetom i prašina ispod kopita.
- **Tandem:** sjena, daljnji pogon i pedale, daljnja noga jahača, bicikl s Isusom, jahač, prašina.

`@iza` i `@ispred` su jahač: tijelo i predmeti iz ormara, redom kao u `redoslijed_odjece`, svaki u svom sloju. `@obuca` znači da se sloj ravna po potplatu obuće (stremen), pa postoji za svaku obuću i za bosu nogu.

Jahač sjedi u bočnom profilu, a na magarcu mu se vidi samo jedna noga. Na tandemu stvarno pedalira: obje noge prate pedale (24 kadra su jedan okret). Ručka stražnjeg sjedala stoji pod šakom golog tijela, pa je ista za svu odjeću.

## Odjeća

`odjeca` ima gotove komplete (`osnovna`, `hudica`, `franjevac`, `nosnja` za dečka; `osnovna`, `hudica`, `nosnja` za curu), a svaki je `{ utor: predmet }`. Predmeti koje jahač ima na vozilu su u `predmeti`. Ovi predmeti su iz PixelLab ormara (lutke dječaka i djevojčice) i još nisu povezani s predmetima iz `likovi/ormar.json`.

```js
const vozila = await Vozila.ucitaj('vozila/');
const odjeca = vozila.odjeca('cura', 'hudica');
vozila.crtaj(ctx, 'tandem', 'cura', odjeca, kadar, x, y, 2);
```
