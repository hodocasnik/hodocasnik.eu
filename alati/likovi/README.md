# Generator likova

Ovdje se izrađuju chibi likovi za igru. Lik ima 64×96 piksela lika. Igra koristi stil C („glatki detalji i meki obris“): isti generator crta lik u 12 piksela platna po pikselu lika (`CV.stil(R=12, T=6, OL=6, nacin='px', tocka=0.62, vektor_lice=True, detalji=3, kvant=6)`), slika se umanji 2x, pa list ima 6 piksela po pikselu lika (sličica 384×576), a slagač u pregledniku doda meki obris (dorada iz `scena.js`, D=3). Pikselni stil A (R=1) ostaje u `ormar.json` kao rezerva i za usporedbu. Mali stil S (24×36) još postoji u kodu alata, ali se više ne izvozi. Sve je crtano kodom: Python, numpy, scipy i Pillow.

- `catalog.py`: utori (koža, kosa, gornji dio…), dijelovi i palete boja. Koža je samo u svijetlim i svijetlo smeđim tonovima.
- `presets.py`: 20 gotovih likova (skinova), Isus i Gospa.
- `styles.py`, `lik.py`, `lica.py`, `detalji.py`, `slots.py`, `px2.py`, `build.py`: kostur, lice, odjeća i slaganje slojeva.
- `export_ormar.py izlaz/`: atlasi `atlas_A_*.png` i `ormar.json` za `likovi/` u igri. Svaki dio ima 19 sličica: sprijeda, disanje, 8 sličica hoda, bočne poze za scenu (stoji, maše u dvije sličice, sjedi, sjedi s rukama naprijed, sjedi i maše u dvije sličice) i mahanje sprijeda u dvije sličice, sa sidrima nogu i kuka. Kad lik sjedi, halja i suknja leže preko bedara.
- `export_stil.py ../../likovi [--procesa 2] [--samo slot/id,...]`: stil C za igru. Svaki blok (predmet, prolaz, spol i poza) je zasebna WebP slika bez gubitaka u `likovi/C/` (19 sličica u mreži od 5 stupaca), pa preglednik preuzme samo ono što lik nosi. U `likovi/ormar.json` doda `stilovi.C` s blokovima, sidrima i vlastitim mapama boja (s glatkim rubovima: miješane boje računaju se iz podpiksela). Traje oko sat vremena na dvije jezgre.
- `export_presets.py izlaz/`: slike za pregled (`svi_likovi.png`, `hod.gif`).
- `sveci.py izlaz/`: deset svetaca za album (`album.js`) iz istih dijelova, s atributima svakog sveca (ključevi, mitra i pastoral, monstranca, ljiljan, mač, svijeće, križ…). Izlaz je `sveci.png` (red 0 mirno, red 1 disanje) i `sveci.json`; `sveci.png` ide u `likovi/`.
- `scene_frames.py izlaz/ A id1,id2`: bočne poze gotovih likova kao zasebne slike, za provjeru.

Nakon promjene ovdje: `python3 export_ormar.py izlaz/`, pa `izlaz/ormar.json` i `izlaz/atlas_*.png` kopirati u `likovi/`, pa `python3 export_stil.py ../../likovi` (doda stil C u taj `ormar.json`). Zatim u `scena.js` i `ormar.js` povećati broj verzije uz `Slagac.ucitaj('likovi/', '…')`, da preglednici ne uzmu stari `ormar.json`. Slagač u pregledniku (`likovi/slagac.js`) složi isti lik piksel za piksel kao Python; u stilu C (bez mekog obrisa) razlikuje se oko 1 % piksela, na rubovima između slojeva, jer se slojevi umanjuju prije slaganja.

Pomoćne skripte za stilove (izvoz traka, ormar na lutki, dorada u Chromeu, provjera da pikselni stil ostaje isti) su u `stil/`.
