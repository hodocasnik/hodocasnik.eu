# Generator likova

Ovdje se izrađuju chibi likovi za igru: stil A (64×96 piksela) za hod, vožnju na vozilima, ormar i profil. Mali stil S (24×36) još postoji u kodu alata, ali se više ne izvozi. Sve je crtano kodom: Python, numpy i Pillow.

- `catalog.py`: utori (koža, kosa, gornji dio…), dijelovi i palete boja. Koža je samo u svijetlim i svijetlo smeđim tonovima.
- `presets.py`: 20 gotovih likova (skinova), Isus i Gospa.
- `styles.py`, `lik.py`, `lica.py`, `detalji.py`, `slots.py`, `px2.py`, `build.py`: kostur, lice, odjeća i slaganje slojeva.
- `export_ormar.py izlaz/`: atlasi `atlas_A_*.png` i `ormar.json` za `likovi/` u igri. Svaki dio ima 19 sličica: sprijeda, disanje, 8 sličica hoda, bočne poze za scenu (stoji, maše u dvije sličice, sjedi, sjedi s rukama naprijed, sjedi i maše u dvije sličice) i mahanje sprijeda u dvije sličice, sa sidrima nogu i kuka. Kad lik sjedi, halja i suknja leže preko bedara.
- `export_presets.py izlaz/`: slike za pregled (`svi_likovi.png`, `hod.gif`).
- `sveci.py izlaz/`: deset svetaca za album (`album.js`) iz istih dijelova, s atributima svakog sveca (ključevi, mitra i pastoral, monstranca, ljiljan, mač, svijeće, križ…). Izlaz je `sveci.png` (red 0 mirno, red 1 disanje) i `sveci.json`; `sveci.png` ide u `likovi/`.
- `scene_frames.py izlaz/ A id1,id2`: bočne poze gotovih likova kao zasebne slike, za provjeru.

Nakon promjene ovdje: `python3 export_ormar.py izlaz/`, pa `izlaz/ormar.json` i `izlaz/atlas_*.png` kopirati u `likovi/`. Slagač u pregledniku (`likovi/slagac.js`) složi isti lik piksel za piksel kao Python.
