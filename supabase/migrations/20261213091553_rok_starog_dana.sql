-- Revizija #7: stari dnevni put nema roka. put_dana pušta samo dane koji vrijede (igra.dan_vrijedi), ali već otvorena igra
-- starog dana mogla se igrati i danima kasnije: pocni_kategoriju i posalji_unos nisu provjeravali dan.
-- Sad nova kategorija ne može početi i unos se ne prima kad dan dnevnog puta više ne vrijedi (vježba nema dana).
-- Pregled već završenih kategorija i dalje radi.

create or replace function public.pocni_kategoriju(p_igra uuid, p_kategorija text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  g igra.igre := igra.moja_igra(p_igra);
  x igra.igra_kategorije;
begin
  perform igra.istekni(g);
  select * into x from igra.igra_kategorije where igra_id = g.id and kategorija_id = p_kategorija for update;
  if not found then raise exception 'Te kategorije nema u ovoj igri.' using errcode = 'P0001', hint = 'igra'; end if;
  if x.kraj is null and exists (select 1 from igra.igra_kategorije where igra_id = g.id and redni < x.redni and kraj is null) then
    raise exception 'Ta kategorija još nije na redu.' using errcode = 'P0001', hint = 'igra';
  end if;
  if x.kraj is null and x.pocetak is null then
    if g.nacin = 'dnevni' and not igra.dan_vrijedi(g.dan) then
      raise exception 'Dan nije dostupan.' using errcode = 'P0001', hint = 'dan';
    end if;
    update igra.igra_kategorije set pocetak = clock_timestamp() where igra_id = g.id and redni = x.redni returning * into x;
  end if;
  return igra.prikaz_kategorije(x);
end $$;

create or replace function public.posalji_unos(p_igra uuid, p_kategorija text, p_unos text, p_ne boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  g igra.igre := igra.moja_igra(p_igra);
  x igra.igra_kategorije;
  v_unos text := igra.cisti_unos(p_unos);
  v_id uuid;
begin
  perform igra.istekni(g);
  select * into x from igra.igra_kategorije where igra_id = g.id and kategorija_id = p_kategorija for update;
  if not found or x.pocetak is null then raise exception 'Kategorija nije počela.' using errcode = 'P0001', hint = 'igra'; end if;
  if x.kraj is not null then return igra.odgovor_kategorije(x) || jsonb_build_object('odbijeno', case when x.ishod = 'isteklo' then 'isteklo' else 'gotovo' end); end if;
  if g.nacin = 'dnevni' and not igra.dan_vrijedi(g.dan) then
    raise exception 'Dan nije dostupan.' using errcode = 'P0001', hint = 'dan';
  end if;
  if v_unos = '' then return jsonb_build_object('odbijeno', 'prazno'); end if;
  if x.slanja >= 40 then return jsonb_build_object('odbijeno', 'previse'); end if;
  update igra.igra_kategorije set slanja = slanja + 1 where igra_id = g.id and redni = x.redni;
  insert into igra.slanja (igra_id, redni, sekunde, unos, potvrda_ne) values (g.id, x.redni, igra.sekunde(x.pocetak, now()), v_unos, coalesce(p_ne, false)) returning id into v_id;
  return jsonb_build_object('slanje', v_id, 'kategorija', x.kategorija_id, 'unos', v_unos, 'verzija', igra.verzija_banke());
end $$;
