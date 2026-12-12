-- Svaki dan rasporeda ima točno 8 kategorija (igra_kategorije dopušta redne brojeve 1 do 8).
-- Pokreni nakon povlačenja kategorija ili promjene rasporeda: vraća dane koji nemaju 8, a prazan rezultat znači da je sve u redu.
select d::date as dan, cardinality(igra.dan_kategorije(d::date)) as kategorija
from generate_series(igra.pocetak(), igra.danas() + 120, interval '1 day') d
where cardinality(igra.dan_kategorije(d::date)) <> 8;
