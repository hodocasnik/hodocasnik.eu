-- Revizija 17. 12. 2026. (priprema za pogon): nalazi C2, B1, C3 i C5 (1. korak), C4 i E3.
-- Mijenja samo funkcije i dodaje jednu praznu tablicu; podaci igre se ne diraju.
-- Sigurno je primijeniti PRIJE objave nove stranice: stara stranica radi dalje, jer profilne funkcije i dalje primaju i anon.
-- Anon im se oduzima tek migracijom 20261217140100_profili_samo_uz_prijavu, kad je nova stranica objavljena (vidi docs/posluzitelj.md).

-- ===== C2: stara statistika_dana bez prijave je otkrivala oznake današnjih kategorija =====
revoke execute on function public.statistika_dana(date) from public, anon, authenticated;
comment on function public.statistika_dana(date) is
  'Stara funkcija; igra je više ne zove. Zatvorena 17. 12. 2026. (revizija C2): bez prijave je otkrivala oznake današnjih kategorija.';

-- ===== B1: dan ispred hrvatskog (vremenska zona uređaja) ne smije otkriti odgovore prije ponoći po hrvatskom vremenu =====
-- Igrači istočno od Hrvatske i dalje smiju igrati svoj dan (igra.dan_vrijedi), ali dok u Hrvatskoj nije taj dan nema
-- popisa odgovora, primjera ni najčešćeg odgovora. Tako promjena vremenske zone više ne daje sutrašnje odgovore.
create function igra.dan_unaprijed(p_igra uuid) returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select g.dan > igra.danas() from igra.igre g where g.id = p_igra and g.nacin = 'dnevni'), false)
$$;
revoke all on function igra.dan_unaprijed(uuid) from public, anon, authenticated;
comment on function igra.dan_unaprijed(uuid) is 'Je li dnevni put za dan koji u Hrvatskoj još nije počeo (revizija B1).';

create or replace function igra.odgovor_kategorije(x igra.igra_kategorije) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('stanje', x.ishod, 'rezultat', igra.zapis_kategorije(x), 'km', (select km from igra.igre where id = x.igra_id))
    || case when x.ishod <> 'tocno' and not igra.dan_unaprijed(x.igra_id) then jsonb_build_object('primjeri', igra.primjeri(x.kategorija_id)) else '{}'::jsonb end
$$;

create or replace function public.rezultat_kategorije(p_igra uuid, p_kategorija text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g igra.igre := igra.moja_igra(p_igra);
  x igra.igra_kategorije;
begin
  perform igra.istekni(g);
  select * into x from igra.igra_kategorije where igra_id = g.id and kategorija_id = p_kategorija;
  if not found or x.kraj is null then raise exception 'Odgovori se vide tek kad je kategorija gotova.' using errcode = 'P0001', hint = 'igra'; end if;
  if igra.dan_unaprijed(g.id) then
    raise exception 'Popis odgovora za taj dan otvara se u ponoć po hrvatskom vremenu.' using errcode = 'P0001', hint = 'unaprijed';
  end if;
  return igra.prikaz_kategorije(x) || jsonb_build_object('odgovori',
    (select coalesce(jsonb_agg(jsonb_build_object('n', o.naziv, 't', o.razina, 'r', o.izvor, 'note', o.napomena) order by o.razina, o.naziv), '[]'::jsonb)
     from igra.odgovori o where o.kategorija_id = x.kategorija_id));
end $$;

-- Isto kao u 20261208111552_rezultat_dana, a za dan unaprijed bez najčešćeg odgovora (cesto, cesto_pct).
create or replace function public.statistika_puta(p_igra uuid, p_postaje int[] default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  g igra.igre := igra.moja_zavrsena(p_igra);
  v_unaprijed boolean := igra.dan_unaprijed(g.id);
begin
  if g.nacin <> 'dnevni' then return null; end if;
  if p_postaje is not null and (cardinality(p_postaje) > 60 or array_position(p_postaje, null) is not null
     or p_postaje <> (select array_agg(x order by x) from unnest(p_postaje) x)) then
    raise exception 'Postaje moraju biti kilometri od manjeg prema većem.' using errcode = 'P0001', hint = 'postaje';
  end if;
  return (
    with svi as (
      select i.id, i.km from igra.igre i where i.dan = g.dan and i.nacin = 'dnevni' and i.zavrseno_at is not null
    )
    select jsonb_build_object(
      'dan', g.dan, 'km', g.km,
      'n', (select count(*) from svi),
      'na_putu', (select count(*) from igra.igre i where i.dan = g.dan and i.nacin = 'dnevni' and i.zavrseno_at is null
                  and exists (select 1 from igra.igra_kategorije x where x.igra_id = i.id and x.pocetak is not null)),
      'prosjek', (select round(avg(km))::int from svi),
      'najvise', (select max(km) from svi),
      'ukupno', (select coalesce(sum(km), 0) from svi),
      'postaje', case when p_postaje is null then null else
                 (select jsonb_agg(coalesce(c.n, 0) order by b.i) from generate_subscripts(p_postaje, 1) b(i)
                  left join (select width_bucket(km, p_postaje) as i, count(*) as n from svi group by 1) c on c.i = b.i) end,
      'korak', 50,
      'hist', (select jsonb_agg(coalesce(h.n, 0) order by b.k)
               from generate_series(0, 23) b(k) left join (select least(23, km / 50) as k, count(*) as n from svi group by 1) h on h.k = b.k),
      'kategorije', (select jsonb_agg(jsonb_build_object('id', x.kategorija_id, 'n', s.n, 'tocno', s.tocno, 'km', s.km)
                                      || case when c.a is null or v_unaprijed then '{}'::jsonb else jsonb_build_object('cesto', c.a, 'cesto_pct', round(100.0 * c.n / s.n)::int) end
                                      order by x.redni)
                     from igra.igra_kategorije x
                     cross join lateral (
                       select count(*) as n, round(100.0 * count(*) filter (where y.ishod = 'tocno') / nullif(count(*), 0))::int as tocno, round(avg(y.km))::int as km
                       from igra.igra_kategorije y join svi on svi.id = y.igra_id where y.kategorija_id = x.kategorija_id) s
                     left join lateral (
                       select y.odgovor as a, count(*) as n
                       from igra.igra_kategorije y join svi on svi.id = y.igra_id
                       where y.kategorija_id = x.kategorija_id and y.ishod = 'tocno' and y.odgovor is not null
                       group by y.odgovor order by count(*) desc, y.odgovor limit 1) c on true
                     where x.igra_id = g.id),
      'ocjena', (select ocjena from igra.ocjene where igra_id = g.id)));
end $$;

-- ===== C3 i C5, 1. korak: ograničenje po prijavi (a ne jedno zajedničko za sve) =====
-- Svaki poziv s prijavom (auth.uid()) upiše se ovdje. Prijava je prošla Cloudflare Turnstile, pa skripta ne može
-- otvoriti tisuće identiteta. Zapisi stariji od dana brišu se usput.
create table igra.ogranicenja (
  id          bigint generated always as identity primary key,
  igrac       uuid not null,
  radnja      text not null,
  created_at  timestamptz not null default now()
);
create index ogranicenja_igrac on igra.ogranicenja (igrac, radnja, created_at);
alter table igra.ogranicenja enable row level security;
revoke all on igra.ogranicenja from public, anon, authenticated, service_role;
comment on table igra.ogranicenja is 'Pozivi po prijavi za ograničenja brzine (izrada profila, traženje po kodu). Zapisi žive jedan dan.';

create function igra.ogranici(p_radnja text, p_na_sat int, p_na_dan int) returns void
language plpgsql volatile set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null then return; end if;   -- stara stranica bez prijave ima samo zajedničko ograničenje (do 2. koraka)
  delete from igra.ogranicenja where igrac = v and created_at < now() - interval '1 day';
  if (select count(*) from igra.ogranicenja where igrac = v and radnja = p_radnja and created_at > now() - interval '1 hour') >= p_na_sat
     or (select count(*) from igra.ogranicenja where igrac = v and radnja = p_radnja) >= p_na_dan then
    raise exception 'Previše pokušaja u kratko vrijeme. Pokušaj ponovno malo poslije.' using errcode = 'P0001', hint = 'ogranicenje';
  end if;
  insert into igra.ogranicenja (igrac, radnja) values (v, p_radnja);
end $$;
revoke all on function igra.ogranici(text, int, int) from public, anon, authenticated;

-- Izrada profila: s prijavom najviše 3 profila na dan po prijavi (neuspjela izrada se ne broji), bez zajedničke granice
-- koju je jedna skripta mogla zauzeti svima. Bez prijave (stara stranica) ostaje staro zajedničko ograničenje.
create or replace function public.profil_novi(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_nadimak text := igra.provjeri_nadimak(p ->> 'nadimak');
  v_dan date := igra.dan_igraca(p);
  v_kljuc text := igra.nasumicno(20);
  v_kod text;
  v_id uuid;
begin
  if auth.uid() is null then
    if (select count(*) from igra.profili where created_at > now() - interval '1 minute') >= 60 then
      raise exception 'Upravo nastaje puno novih profila. Pokušaj ponovno za minutu.' using errcode = 'P0001';
    end if;
  else
    perform igra.ogranici('profil_novi', 3, 3);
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

-- Traženje po kodu od 6 znakova (pozivnica i praćenje): 30 na sat i 200 na dan po prijavi, i promašaji (C5).
create or replace function public.profil_po_kodu(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform igra.ogranici('kod', 30, 200);
  return (select igra.sazetak_profila(id, igra.dan_igraca(p)) from igra.profili where kod = igra.cisti_kljuc(p ->> 'kod'));
end $$;

-- Praćenje kodom broji se zajedno s traženjem po kodu. S prijavom krivi kod ne baca grešku nego vraća {nema: true},
-- jer bi greška poništila i upis u ograničenje, pa bi se kodovi mogli pogađati bez granice.
create or replace function public.prati(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := igra.profil_kljucem(p ->> 'kljuc');
  v_cilj uuid;
begin
  if p ? 'kod' then
    perform igra.ogranici('kod', 30, 200);
    select id into v_cilj from igra.profili where kod = igra.cisti_kljuc(p ->> 'kod');
    if v_cilj is null then
      if auth.uid() is null then raise exception 'Nema hodočasnika s tim kodom.' using errcode = 'P0001'; end if;
      return jsonb_build_object('nema', true);
    end if;
  else
    begin v_cilj := (p ->> 'id')::uuid; exception when others then v_cilj := null; end;
    -- bez koda samo profil koji se smije pronaći ili onaj koji već prati tebe (uzvrati praćenje)
    if v_cilj is null or not exists (
      select 1 from igra.profili x where x.id = v_cilj
        and (x.trazljiv or exists (select 1 from igra.pracenja r where r.pratitelj = v_cilj and r.prati = v_id))) then
      raise exception 'Tog hodočasnika možeš zapratiti samo pomoću njegova koda.' using errcode = 'P0001';
    end if;
  end if;
  if v_cilj = v_id then raise exception 'To je tvoj kod.' using errcode = 'P0001'; end if;
  if (select count(*) from igra.pracenja where pratitelj = v_id) >= 300 then
    raise exception 'Već pratiš 300 hodočasnika.' using errcode = 'P0001';
  end if;
  insert into igra.pracenja (pratitelj, prati) values (v_id, v_cilj) on conflict do nothing;
  return igra.sazetak_profila(v_cilj, igra.dan_igraca(p)) || jsonb_build_object('pratim', true);
end $$;

-- Nova stranica sve profilne funkcije zove s prijavom (Veza.rpc). Do 2. koraka smiju ih zvati i anon i authenticated.
grant execute on function public.profil_novi(jsonb), public.profil_ja(jsonb), public.profil_spremi(jsonb), public.profil_novi_kljuc(jsonb),
  public.profil_obrisi(jsonb), public.profil_po_kodu(jsonb), public.prati(jsonb), public.ne_prati(jsonb), public.ukloni_pratitelja(jsonb),
  public.prijatelji(jsonb), public.trazi_hodocasnike(jsonb), public.profil_pogled(jsonb) to authenticated;

-- ===== C4: nadimci =====
-- Uz staru provjeru: ponovljena slova se sažmu (kuraac), sveta imena i ruganje vjeri provjeravaju se kao dio nadimka
-- (Sotona666, Antikrist, IsusLazac, Bog je mrtav, Papa je glup), kao i Za dom spremni i Admin1. Prava imena koja slučajno
-- sadrže takav niz (Nazif, Nazim, Kristina, Kristijan, Bogdan) se prije provjere izbace, pa prolaze.
create or replace function igra.provjeri_nadimak(p text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v text := regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g');
  g text;
  s text;
begin
  if char_length(v) < 3 or char_length(v) > 20 then
    raise exception 'Nadimak treba imati od 3 do 20 znakova.' using errcode = 'P0001';
  end if;
  if v !~ '^[A-Za-zČĆŽŠĐčćžšđ0-9][A-Za-zČĆŽŠĐčćžšđ0-9 ._-]*$' then
    raise exception 'U nadimku smiju biti slova, brojke, razmak, točka, crtica i podvlaka.' using errcode = 'P0001';
  end if;
  -- bez kvačica, razmaka i znakova; brojke kao slova (0 o, 1 i, 3 e, 4 a, 5 s, 7 t)
  g := translate(regexp_replace(translate(lower(v), 'čćžšđ', 'cczsd'), '[^a-z0-9]', '', 'g'), '013457', 'oieast');
  -- ponovljena slova sažeta, a prava imena izbačena
  s := regexp_replace(g, '(.)\1+', '\1', 'g');
  s := regexp_replace(s, '(nazif|nazim|nazir|kristin|kristijan|kristian|kristof|kristic|bogdan|bogomir|bogomil|bogoljub|bogoslav|bogumil)', '', 'g');
  if g ~ '666'
     or s in ('isus', 'krist', 'isuskrist', 'kristisus', 'bog', 'gospa', 'duhsveti', 'svetiduh', 'sotona', 'admin', 'administrator',
              'moderator', 'hodocasnik', 'hodocasnica', 'papa', 'svetiotac', 'biskup', 'kardinal')
     -- psovke, mržnja i vulgarnosti
     or s ~ '(kurac|kurc|picka|pick[eiou]|jeb|sranj|kurv|peder|drolj|govn|fuck|shit|cunt|niger|niga|hitler|nazi|ustas|cetnik|seks|porn|bitch|penis|vagin|dildo|kokain|heroin|pedofil|domspremn|siegheil|heilhitler)'
     -- sotonsko, i sveta imena kao dio nadimka
     or s ~ '(sotona|satan|lucifer|belzebub|antikrist|antihrist|isus|krist|gospa|bogorodic|duhsvet|svetiduh)'
     -- službeno ime ili uloga
     or s ~ '(admin|moderator|hodocasnikeu|sluzben)'
     -- ruganje vjeri: sveto uz uvredu
     or (s ~ '(bog|marij|papa|crkv|biskup|svec|vjer|katol|fratar|redovn|casn)'
         and s ~ '(glup|lazac|lazov|lazlj|mrtav|smec|idiot|debil|kreten|retard|majmun|svinj|stoka|budal|ludak|krep|smrd|mrzim|ubij|lopov|prevar)') then
    raise exception 'Odaberi drugi nadimak.' using errcode = 'P0001';
  end if;
  return v;
end $$;

-- ===== E3: naknadno priznavanje radi samo jedan poziv suca u isto vrijeme =====
-- Red uzme onaj tko prvi zauzme oznaku (najviše 90 s); ostali u tom vremenu dobiju prazan red. Sudac oznaku pusti kad završi
-- (sudac_naknadno_pusti), a ako padne usred posla, oznaka sama istekne. Prazan red ne zauzima oznaku.
insert into igra.postavke (kljuc, vrijednost, opis)
values ('naknadno_zauzeto_do', to_jsonb('2000-01-01T00:00:00Z'::text), 'Do kada jedan poziv suca obrađuje red naknadnog priznavanja (revizija E3).')
on conflict (kljuc) do nothing;

create or replace function public.sudac_naknadno_red(p_broj int default 200) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not exists (select 1 from igra.naknadno_red) then return '[]'::jsonb; end if;
  update igra.postavke set vrijednost = to_jsonb((now() + interval '90 seconds')::text)
  where kljuc = 'naknadno_zauzeto_do' and (vrijednost #>> '{}')::timestamptz <= now();
  if not found then return '[]'::jsonb; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object('igra', r.igra_id, 'redni', r.redni, 'kategorija', r.kategorija_id, 'promijenjeno', r.promijenjeno_at,
      'pokusaji', (select jsonb_agg(jsonb_build_object('n', p.n, 'u', p.unos) order by p.n) from (
          select unos, ishod, row_number() over (order by redni) as n from igra.pokusaji
          where igra_id = r.igra_id and kategorija_id = r.kategorija_id and ishod in ('krivo_poznato', 'nepoznato')) p where p.ishod = 'nepoznato'))), '[]'::jsonb)
    from (select * from igra.naknadno_red order by kategorija_id, igra_id limit least(greatest(coalesce(p_broj, 200), 1), 500)) r);
end $$;

create function public.sudac_naknadno_pusti() returns void
language sql volatile security definer set search_path = '' as $$
  update igra.postavke set vrijednost = to_jsonb('2000-01-01T00:00:00Z'::text) where kljuc = 'naknadno_zauzeto_do'
$$;
revoke all on function public.sudac_naknadno_pusti() from public, anon, authenticated;
grant execute on function public.sudac_naknadno_pusti() to service_role;
comment on function public.sudac_naknadno_pusti() is 'Samo Edge funkcija sudac (tajni ključ): red naknadnog priznavanja je obrađen.';

-- Povratak, ako zatreba: prethodne definicije funkcija su u 20261207210131_posluzitelj_sudi (rezultat_kategorije,
-- igra.odgovor_kategorije, sudac_naknadno_red), 20261208111552_rezultat_dana (statistika_puta) i
-- 20261201044836_profili_vatrice_pracenje (profil_novi, profil_po_kodu, prati, igra.provjeri_nadimak);
-- grant execute on function public.statistika_dana(date) to anon;
-- drop function public.sudac_naknadno_pusti(); drop function igra.ogranici(text, int, int); drop table igra.ogranicenja;
