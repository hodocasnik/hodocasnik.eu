# Stilovi likova (pomoćne skripte)

Pokreću se iz bilo koje mape; izlaz ide u `$IZLAZ` (zadano `./izlaz`).

- `stil.py` – popis stilova (`piksel`, `hd`, `hd2`, `hd3`, `hd4`, `fino`, `fino4`, `glatko`, `crtic`, `C`), 12 sličica po liku, `umanji()`.
- `izvoz.py STILOVI [ID,ID]` – trake od 12 sličica po liku (glatki stilovi umanjeni 2x).
- `ormar_r.py STILOVI` – svaki predmet iz ormara na lutki, sprijeda.
- `hibrid2.py ULAZ IZLAZ D [0/1]` – dorada iz `scena.js` (meki obris), po želji Scale2x; treba Playwright i Chrome (`$CHROME`).
- `hib_fn.js` – `scale2x()` i `dorada()` za `hibrid2.py`.
- `regres.py PUTANJA_DO_alati/likovi IZLAZ.npz` – pokreni na staroj i novoj verziji generatora i usporedi; pikselni stil (R=1) mora ostati isti.

Odabrani stil **C** („glatki detalji i meki obris“):
`CV.stil(R=12, T=6, OL=6, nacin='px', tocka=0.62, vektor_lice=True, detalji=3, kvant=6)`,
sličica se umanji 2x (6 px po pikselu lika, 384x576), pa ide kroz doradu s D=3.
