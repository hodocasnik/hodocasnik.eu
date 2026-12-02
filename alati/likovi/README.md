# Generator likova

Ovdje se izrađuju chibi likovi za igru (stil A, 64×96 piksela). Sve je crtano kodom: Python, numpy i Pillow.

- `catalog.py`: utori (koža, kosa, gornji dio…), dijelovi i palete boja. Koža je samo u svijetlim i svijetlo smeđim tonovima.
- `presets.py`: 20 gotovih likova (skinova), Isus i Gospa.
- `styles.py`, `lik.py`, `lica.py`, `detalji.py`, `slots.py`, `px2.py`, `build.py`: kostur, lice, odjeća i slaganje slojeva.
- `export_ormar.py izlaz/`: atlasi `atlas_A_*.png` i `ormar.json` za `likovi/` u igri. Svaki dio ima 15 sličica: sprijeda, disanje, 8 sličica hoda i 5 bočnih poza za scenu (stoji, maše, sjedi, sjedi s rukama naprijed, sjedi i maše), sa sidrima nogu i kuka.
- `export_presets.py izlaz/`: slike za pregled (`svi_likovi.png`, `hod.gif`).
- `scene_frames.py izlaz/ A id1,id2`: bočne poze gotovih likova kao zasebne slike, za provjeru.

Nakon promjene ovdje: `python3 export_ormar.py izlaz/`, pa `izlaz/ormar.json` i `izlaz/atlas_A_*.png` kopirati u `likovi/`. Slagač u pregledniku (`likovi/slagac.js`) složi isti lik piksel za piksel kao Python.
