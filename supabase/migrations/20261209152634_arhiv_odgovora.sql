-- Arhiv odgovora prije autorove promjene uzoraka ili uklanjanja (B1, revizija 7.–9. 12. 2026.).
-- Strani ključ igra.provjere.odgovor_id je ON DELETE SET NULL, pa se uz redak pamte i id-ovi provjera koje su na njega upućivale.
-- Samo tablica, bez podataka: popis promjena iz B1 je u bazi, a ne u repozitoriju (repozitorij je javan).
create table if not exists igra.odgovori_arhiv (
  id            bigint generated always as identity primary key,
  arhivirano_at timestamptz not null default now(),
  radnja        text not null check (radnja in ('uklonjen', 'uzorci')),
  odgovor_id    bigint not null,
  kategorija_id text not null,
  redak         jsonb not null,
  novi_uzorci   text,
  provjere      bigint[] not null default '{}',
  razlog        text not null
);
comment on table igra.odgovori_arhiv is 'Odgovori prije autorove promjene uzoraka ili uklanjanja: cijeli redak igra.odgovori i id-ovi iz igra.provjere koji su na njega upućivali.';
alter table igra.odgovori_arhiv enable row level security;
revoke all on igra.odgovori_arhiv from public, anon, authenticated, service_role;
