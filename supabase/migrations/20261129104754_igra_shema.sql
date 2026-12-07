-- Hodočasnik: baza igre. Sadržaj i anonimni podaci igrača su u shemi igra, koja nije izložena API-ju.
-- Igra s bazom razgovara samo preko funkcija u shemi public (dnevni_put, vjezba, zabiljezi, zavrsi_put, statistika_dana).

create schema if not exists igra;
revoke all on schema igra from public, anon, authenticated;

create table igra.kategorije (
  id            text primary key check (id ~ '^[a-z0-9_-]{2,40}$'),
  naziv         text not null check (char_length(naziv) between 2 and 120),
  pitanje       text check (char_length(pitanje) <= 300),
  skupina       text not null check (skupina in ('Krist i Biblija', 'Crkva i sveci', 'Liturgija i molitva', 'Zaigrano')),
  tema          text not null,
  status        text not null default 'ideja' check (status in ('ideja', 'u_izradi', 'u_banci', 'odobreno', 'povuceno')),
  razine        smallint not null default 7 check (razine in (4, 7)),
  serija        text,
  prigoda       text,
  tezina        text check (tezina in ('Lako', 'Srednje', 'Teško')),
  ciljani_broj  smallint check (ciljani_broj between 0 and 200),
  glavni_izvor  text,
  napomena      text,
  odobreno_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table igra.kategorije is 'Katalog i banka: ideje (status ideja) i kategorije s odgovorima. Igra nudi statuse iz postavke posluzi_statuse.';
comment on column igra.kategorije.razine is '4 = stara ljestvica (razine 1-4 idu u vozila 1, 3, 5, 6), 7 = puna ljestvica.';

create table igra.odgovori (
  id            bigint generated always as identity primary key,
  kategorija_id text not null references igra.kategorije(id) on update cascade on delete cascade,
  redni         smallint not null,
  naziv         text not null check (char_length(naziv) between 1 and 160),
  razina        smallint not null check (razina between 1 and 7),
  izvor         text not null default '',
  uzorci        text not null check (uzorci <> '' and position('|' in uzorci) = 0),
  napomena      text not null default '' check (position('|' in napomena) = 0),
  unique (kategorija_id, redni),
  unique (kategorija_id, naziv)
);
comment on column igra.odgovori.uzorci is 'Načini pisanja odvojeni s ; (zvjezdica = početak riječi), kao u motor.js.';

create table igra.krivi_odgovori (
  id            bigint generated always as identity primary key,
  kategorija_id text not null references igra.kategorije(id) on update cascade on delete cascade,
  redni         smallint not null,
  uzorci        text not null check (uzorci <> '' and position('|' in uzorci) = 0),
  objasnjenje   text not null default '' check (position('|' in objasnjenje) = 0),
  unique (kategorija_id, redni)
);

create table igra.raspored (
  dan           date not null,
  mjesto        smallint not null check (mjesto between 1 and 8),
  kategorija_id text not null references igra.kategorije(id) on update cascade on delete cascade,
  primary key (dan, mjesto),
  unique (dan, kategorija_id)
);

create table igra.posebni_dani (
  id            bigint generated always as identity primary key,
  datum         date not null,
  naziv         text not null,
  kategorija_id text references igra.kategorije(id) on update cascade on delete set null,
  napomena      text
);

create table igra.sale (
  id            bigint generated always as identity primary key,
  vrsta         text not null check (vrsta in ('krivo', 'isteklo', 'brzo', 'vozilo', 'usput', 'kraj')),
  kljuc         text,
  redni         smallint not null default 1,
  tekst         text not null check (char_length(tekst) between 3 and 400),
  odobreno      boolean not null default true,
  check ((vrsta in ('vozilo', 'usput')) = (kljuc is not null))
);

create table igra.postavke (
  kljuc         text primary key,
  vrijednost    jsonb not null,
  opis          text
);

create table igra.pokusaji (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  dan           date not null,
  nacin         text not null check (nacin in ('dnevni', 'vjezba')),
  igra_id       uuid not null,
  kategorija_id text not null references igra.kategorije(id) on update cascade on delete cascade,
  redni         smallint not null check (redni between 1 and 40),
  unos          text not null default '' check (char_length(unos) <= 80),
  ishod         text not null check (ishod in ('tocno', 'krivo_poznato', 'nepoznato', 'preskoceno', 'isteklo')),
  odgovor       text check (char_length(odgovor) <= 160),
  razina        smallint check (razina between 1 and 7),
  sekunde       numeric(4, 1) check (sekunde between 0 and 60),
  km            smallint check (km between 0 and 400)
);
comment on table igra.pokusaji is 'Svaki upis igrača. igra_id je slučajan za jedan dan i jedan uređaj, pa se dani istog igrača ne mogu povezati.';
create index pokusaji_kategorija_ishod on igra.pokusaji (kategorija_id, ishod);
create index pokusaji_dan on igra.pokusaji (dan);

create table igra.rezultati (
  dan           date not null,
  nacin         text not null check (nacin in ('dnevni', 'vjezba')),
  igra_id       uuid not null,
  km            smallint not null check (km between 0 and 2000),
  tocnih        smallint not null check (tocnih between 0 and 8),
  pokusaja      smallint not null check (pokusaja between 0 and 400),
  created_at    timestamptz not null default now(),
  primary key (dan, nacin, igra_id)
);

alter table igra.kategorije     enable row level security;
alter table igra.odgovori       enable row level security;
alter table igra.krivi_odgovori enable row level security;
alter table igra.raspored       enable row level security;
alter table igra.posebni_dani   enable row level security;
alter table igra.sale           enable row level security;
alter table igra.postavke       enable row level security;
alter table igra.pokusaji       enable row level security;
alter table igra.rezultati      enable row level security;

create function igra.osvjezi_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.status = 'odobreno' and (old.status is distinct from 'odobreno') then new.odobreno_at := now(); end if;
  return new;
end $$;
create trigger kategorije_updated before update on igra.kategorije for each row execute function igra.osvjezi_updated_at();

create index odgovori_kat on igra.odgovori (kategorija_id);
create index krivi_kat on igra.krivi_odgovori (kategorija_id);
create index raspored_kat on igra.raspored (kategorija_id);
create index posebni_kat on igra.posebni_dani (kategorija_id);