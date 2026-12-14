-- Glasovi Isusa i Gospe: popis rečenica (tekst, mjesto u igri, snimka, odobrenje).
-- Snimke su u repozitoriju (zvuk/glas/<id>.mp3), a rečenice se upisuju izravno u bazu:
--   insert into igra.glasovi (id, lik, mjesto, poblize, tekst, ton, datoteka, trajanje_s, odobreno, izvor) values (...);
-- Rečenica se miče iz igre s aktivno = false (redak ostaje).
create table igra.glasovi (
  id text primary key,
  lik text not null check (lik in ('isus', 'gospa')),
  mjesto text not null,
  poblize text,
  tekst text not null,
  ton text,
  datoteka text not null,
  trajanje_s numeric(5,2),
  odobreno boolean not null default false,
  aktivno boolean not null default true,
  izvor text,
  napomena text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table igra.glasovi is 'Rečenice Isusa i Gospe. U igru ide samo odobreno i aktivno. mjesto = trenutak u igri (vidi tablicu Hodočasnik · glasovi Isusa i Gospe), poblize = vozilo, grad, svetište ili niz. Igra svaki dan bira rečenicu po datumu, ista za sve igrače.';
alter table igra.glasovi enable row level security;
create function igra.glasovi_osvjezi() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger glasovi_updated_at before update on igra.glasovi for each row execute function igra.glasovi_osvjezi();

-- javna funkcija za igru: samo odobrene i aktivne rečenice
create or replace function public.glasovi()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'lik', g.lik, 'mjesto', g.mjesto, 'poblize', g.poblize,
    'tekst', g.tekst, 'datoteka', g.datoteka, 'trajanje', g.trajanje_s) order by g.id), '[]'::jsonb)
  from igra.glasovi g where g.odobreno and g.aktivno;
$$;
revoke all on function public.glasovi() from public, anon, authenticated;
grant execute on function public.glasovi() to anon, authenticated;
comment on function public.glasovi() is 'Javno: odobrene i aktivne rečenice Isusa i Gospe. Igra iz njih svaki dan bira po datumu, ista rečenica za sve igrače.';
