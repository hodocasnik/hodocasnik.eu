# Alati za održavanje banke

Ne objavljuju se kao dio igre; služe dnevnom pregledu odgovora.

- `provjeri_promjenu.js`: prije upisa u bazu provjerava novi odgovor, nove uzorke ili krivi odgovor. Pada ako promjena mijenja značenje ijednog postojećeg odgovora ili ranijeg točnog upisa igrača.
- `zamijeni_kategorije.py`: u pričuvnu datoteku `data/kategorije.json` upisuje kategorije promijenjene u bazi, u istom obliku kao ostatak datoteke.
