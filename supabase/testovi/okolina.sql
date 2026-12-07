-- Ono što na Supabaseu već postoji, a migracije igre trebaju: uloge, shema auth i extensions. Samo za lokalni Postgres.
do $$ declare r text; begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    if not exists (select 1 from pg_roles where rolname = r) then execute format('create role %I nologin', r); end if;
  end loop;
end $$;
alter role service_role bypassrls;
create schema extensions;
create extension pgcrypto schema extensions;
grant usage on schema extensions, public to anon, authenticated, service_role;
-- ista zadana prava kao na Supabaseu: nova funkcija u public odmah je izvršiva svima
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key default gen_random_uuid(), is_anonymous boolean not null default true, created_at timestamptz not null default now());
create function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid
$$;
