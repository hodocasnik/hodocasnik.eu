-- Priprema za navalu igrača (10 000 i više na dan).
--
-- 1. Razine banke jednom po verziji banke, ne pri svakom učitavanju puta.
--    put_dana je 90 % vremena trošio na razine_banke: spoj svih odgovora i svih kategorija (20 000+ redaka) pri svakom
--    pozivu, uz igra.posluzeni_statusi() izračunat za svaki redak. Rezultat ovisi samo o banci, a verzija banke se
--    sama mijenja okidačima na kategorije, odgovore, krive odgovore i posluživane statuse. Zato: tablica igra.razine_banke
--    s retkom po verziji; put_dana ga napuni kad retka nema, prikaz_igre ga čita, a bez retka računa kao prije.
-- 2. sudac_imenik: statusi se računaju jednom, ne po retku.
-- 3. profil_novi: globalna granica novih profila u minuti iz postavke novih_profila_u_minuti (zadano 600, bilo 60 u kodu).
-- 4. Indeksi na strane ključeve bez indeksa (savjetnik baze): poruke.igra_id, provjere.odgovor_id, provjere.krivi_id.

-- ===== 1. RAZINE BANKE =====
create table igra.razine_banke (
  verzija    text primary key,
  razine     jsonb not null,
  created_at timestamptz not null default now()
);
alter table igra.razine_banke enable row level security;
comment on table igra.razine_banke is 'Keš po verziji banke: parovi (razine kategorije, razina odgovora) koji postoje u posluženoj banci.';

create function igra.razine_banke_izracun() returns jsonb
language sql stable set search_path = '' as $$
  with s as materialized (select igra.posluzeni_statusi() as st)
  select coalesce(jsonb_agg(distinct jsonb_build_array(k.razine, o.razina)), '[]'::jsonb)
  from s, igra.kategorije k join igra.odgovori o on o.kategorija_id = k.id
  where k.status = any (s.st)
$$;
revoke execute on function igra.razine_banke_izracun() from public, anon, authenticated;

-- Napuni keš za trenutačnu verziju banke ako ga nema; starije verzije ukloni. Bez verzije ne radi ništa (prikaz računa uživo).
create function igra.razine_banke_osvjezi() returns void
language plpgsql set search_path = '' as $$
declare
  v_verzija text := igra.verzija_banke();
begin
  if v_verzija is null or exists (select 1 from igra.razine_banke where verzija = v_verzija) then return; end if;
  insert into igra.razine_banke (verzija, razine) values (v_verzija, igra.razine_banke_izracun())
  on conflict (verzija) do nothing;
  delete from igra.razine_banke where verzija <> v_verzija;
end $$;
revoke execute on function igra.razine_banke_osvjezi() from public, anon, authenticated;

create or replace function igra.prikaz_igre(p_igra uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('igra', g.id, 'dan', g.dan, 'nacin', g.nacin, 'km', g.km, 'gotovo', g.zavrseno_at is not null,
    'sat', extract(hour from g.zavrseno_at at time zone 'Europe/Zagreb')::int,
    'kategorije', (select jsonb_agg(igra.prikaz_kategorije(x) order by x.redni) from igra.igra_kategorije x where x.igra_id = g.id),
    'humor', igra.humor_json(),
    'razine_banke', coalesce((select r.razine from igra.razine_banke r where r.verzija = igra.verzija_banke()), igra.razine_banke_izracun()))
  from igra.igre g where g.id = p_igra
$$;

create or replace function public.put_dana(p_dan date, p_stara uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ja uuid := igra.igrac();
  v_id uuid;
  g igra.igre;
begin
  if p_dan is null or p_dan < igra.pocetak() or not igra.dan_vrijedi(p_dan) then
    raise exception 'Dan nije dostupan.' using errcode = 'P0001', hint = 'dan';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(coalesce((select profil_id from igra.identiteti where igrac = v_ja), v_ja)::text || p_dan::text, 0));
  select id into v_id from igra.igre where nacin = 'dnevni' and dan = p_dan and igrac in (select igra.moji_identiteti()) order by created_at, id limit 1;
  if v_id is null and p_stara is not null then v_id := igra.preuzmi(p_stara, p_dan); end if;
  if v_id is null then
    insert into igra.igre (igrac, nacin, dan) values (v_ja, 'dnevni', p_dan) returning id into v_id;
    insert into igra.igra_kategorije (igra_id, redni, kategorija_id) select v_id, t.ord, t.id from unnest(igra.dan_kategorije(p_dan)) with ordinality t(id, ord);
  end if;
  g := igra.moja_igra(v_id);
  perform igra.istekni(g);
  perform igra.razine_banke_osvjezi();
  return igra.prikaz_igre(v_id) || jsonb_build_object(
    'posluzitelj_od', (select vrijednost #>> '{}' from igra.postavke where kljuc = 'posluzitelj_od'),
    'naknadno_ceka', public.naknadno_ceka());
end $$;

-- ===== 2. SUDAC: IMENIK =====
create or replace function public.sudac_imenik() returns jsonb
language sql stable security definer set search_path = '' as $$
  with s as materialized (select igra.posluzeni_statusi() as st)
  select jsonb_build_object('verzija', igra.verzija_banke(), 'imena', coalesce(jsonb_agg(z.imena), '[]'::jsonb)) from (
    select jsonb_agg(o.naziv order by o.redni) as imena from s, igra.odgovori o join igra.kategorije k on k.id = o.kategorija_id
    where k.status = any (s.st) group by o.kategorija_id) z
$$;

-- ===== 3. NOVI PROFILI U MINUTI =====
create or replace function public.profil_novi(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_nadimak text := igra.provjeri_nadimak(p ->> 'nadimak');
  v_dan date := igra.dan_igraca(p);
  v_kljuc text := igra.nasumicno(20);
  v_kod text;
  v_id uuid;
begin
  if (select count(*) from igra.profili where created_at > now() - interval '1 minute') >= igra.postavka_broj('novih_profila_u_minuti', 600) then
    raise exception 'Upravo nastaje puno novih profila. Pokušaj ponovno za minutu.' using errcode = 'P0001';
  end if;
  if exists (select 1 from igra.profili where lower(nadimak) = lower(v_nadimak)) then
    raise exception 'Taj je nadimak zauzet. Odaberi drugi.' using errcode = 'P0001';
  end if;
  for i in 1..5 loop
    v_kod := igra.nasumicno(6);
    begin
      insert into igra.profili (nadimak, kljuc_hash, kod, trazljiv, izgled, ormar)
      values (v_nadimak, igra.sazetak_kljuca(v_kljuc), v_kod, coalesce((p ->> 'trazljiv')::boolean, false),
              igra.provjeri_izgled(p -> 'izgled'), igra.provjeri_ormar(p -> 'ormar'))
      returning id into v_id;
      exit;
    exception when unique_violation then
      if exists (select 1 from igra.profili where lower(nadimak) = lower(v_nadimak)) then
        raise exception 'Taj je nadimak zauzet. Odaberi drugi.' using errcode = 'P0001';
      end if;
    end;
  end loop;
  if v_id is null then raise exception 'Profil nije spremljen. Pokušaj ponovno.' using errcode = 'P0001'; end if;
  return jsonb_build_object('kljuc', igra.oblik_kljuca(v_kljuc), 'profil', igra.moj_profil(v_id, v_dan));
end $$;

-- ===== 4. INDEKSI STRANIH KLJUČEVA =====
create index if not exists poruke_igra on igra.poruke (igra_id);
create index if not exists provjere_odgovor on igra.provjere (odgovor_id);
create index if not exists provjere_krivi on igra.provjere (krivi_id);
