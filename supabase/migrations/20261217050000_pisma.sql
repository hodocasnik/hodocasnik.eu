-- Pisma: svaki dan jedan svetac ili apostol piše hodočasniku u prvom licu (ekran Pisma, pisma.js).
-- Pisma pišu agenti (docs/agenti.md, odjeljak 5), a u igru ide samo ono što je autor ili svećenik odobrio:
--   insert into igra.pisma (id, dan, posiljatelj, ime, mjesto, naslov, tekst, stih, navod, pitanje, molitva, izvor, povod, dodao) values (...);
--   update igra.pisma set odobreno = true, pregledao = '…' where id = '…';   -- tek nakon pregleda
-- Pismo se miče iz igre s aktivno = false (redak ostaje).
-- Izbor u igri (isti za sve igrače): pismo s današnjim datumom; bez njega pisma bez datuma redom po danu.
create table igra.pisma (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  dan date,
  posiljatelj text not null check (posiljatelj ~ '^[a-z0-9-]{2,30}$'),
  ime text not null check (char_length(ime) between 2 and 60),
  mjesto text check (char_length(mjesto) <= 80),
  naslov text not null check (char_length(naslov) between 2 and 80),
  tekst text not null check (char_length(tekst) between 200 and 2400),
  stih text check (char_length(stih) <= 220),
  navod text check (char_length(navod) <= 60),
  pitanje text check (char_length(pitanje) <= 200),
  molitva text check (char_length(molitva) <= 160),
  izvor text check (char_length(izvor) <= 160),
  povod text not null default 'dan' check (povod in ('dan', 'evandjelje', 'blagdan', 'grad', 'odgovor')),
  kljuc text,
  odobreno boolean not null default false,
  aktivno boolean not null default true,
  pregledao text,
  napomena text,
  dodao text not null default 'agent',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table igra.pisma is 'Pisma svetaca i apostola u prvom licu. U igru ide samo odobreno i aktivno. tekst = odlomci odvojeni praznim redom. dan = datum kad se pismo čita (null: može bilo koji dan). povod i kljuc su za kasnije (npr. grad postaje ili rijedak odgovor), igra ih zasad ne koristi.';
alter table igra.pisma enable row level security;
create unique index pisma_jedno_na_dan on igra.pisma (dan) where odobreno and aktivno and dan is not null;
create function igra.pisma_osvjezi() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger pisma_updated_at before update on igra.pisma for each row execute function igra.pisma_osvjezi();

-- javna funkcija za igru: samo odobrena i aktivna pisma, bez datuma ili od 40 dana unatrag do sutra
create or replace function public.pisma()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'dan', to_char(p.dan, 'YYYY-MM-DD'), 'posiljatelj', p.posiljatelj,
    'ime', p.ime, 'mjesto', p.mjesto, 'naslov', p.naslov, 'tekst', p.tekst, 'stih', p.stih, 'navod', p.navod,
    'pitanje', p.pitanje, 'molitva', p.molitva, 'izvor', p.izvor) order by p.dan nulls first, p.id), '[]'::jsonb)
  from igra.pisma p
  where p.odobreno and p.aktivno and (p.dan is null or p.dan between igra.danas() - 40 and igra.danas() + 1);
$$;
revoke all on function public.pisma() from public, anon, authenticated;
grant execute on function public.pisma() to anon, authenticated;
comment on function public.pisma() is 'Javno: odobrena i aktivna pisma (bez datuma i od 40 dana unatrag do sutra). Igra iz njih bira pismo dana, isto za sve igrače.';
