# Hodočasnik

Dnevni kviz o katoličkoj vjeri. Svaki dan osam kategorija, a svaki točan odgovor vodi hodočasnika dalje na putu od Rima do Jeruzalema.

Igra je na [hodocasnik.eu](https://hodocasnik.eu).

## Kako radi

- Stranica je obična statična stranica: `index.html`, `igra.js` (tijek igre), `scena.js` (pikselna scena), `motor.js` (prepoznavanje odgovora) i `o-igri.html`.
- Pitanja, raspored i šale dolaze iz baze igre (Supabase, Frankfurt). Kad baza ne odgovori, igra radi iz datoteka u `data/`.
- U kodu je samo javni ključ baze. Igra smije samo pozvati javne funkcije baze; tablice se izvana ne mogu čitati.
- Napredak igrača sprema se u pregledniku. U bazu idu samo anonimni upisi, uz slučajnu oznaku koja vrijedi jedan dan. Pojedinosti su na stranici „O igri”.

## Sadržaj

Pitanja priprema umjetna inteligencija (Claude), a prije objave ih pregledava i odobrava katolički svećenik i vjeroučitelj.

## Slova

Cinzel, Nunito i Pixelify Sans, pod licencom SIL Open Font License (datoteke `fonts/OFL-*.txt`).
