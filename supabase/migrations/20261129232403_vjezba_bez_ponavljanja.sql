-- Vježba bez ponavljanja: igra šalje kategorije koje je igrač već vidio (od najstarije prema najnovijoj),
-- a baza najprije daje one koje nije vidio, i to one s najmanje podataka (najmanje različitih igara).
-- Kad su sve viđene, kreće od onih viđenih najdavnije. Današnjih osam kategorija dolazi na kraju.
-- Stara public.vjezba(integer) ostaje za igrače sa starom verzijom stranice.

create or replace function public.nova_vjezba(p_broj integer default 8, p_izbjegni text[] default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_n int := least(greatest(coalesce(p_broj, 8), 1), 16);
  v_stat text[] := igra.posluzeni_statusi();
  v_izb text[] := coalesce(p_izbjegni, '{}');
  v_danas text[] := igra.dan_kategorije(igra.danas());
begin
  if cardinality(v_izb) > 500 then
    raise exception 'Previše kategorija za izbjegavanje.' using errcode = 'P0001';
  end if;
  return jsonb_build_object('kategorije', (
    select coalesce(jsonb_agg(igra.kategorija_json(x.id) order by x.ord), '[]'::jsonb) from (
      select k.id, row_number() over (order by
               (k.id = any (v_izb)),
               coalesce(array_position(v_izb, k.id), 0),
               (k.id = any (v_danas)),
               coalesce(p.igara, 0),
               random()) as ord
      from igra.kategorije k
      left join (select kategorija_id, count(distinct igra_id) igara from igra.pokusaji group by 1) p on p.kategorija_id = k.id
      where k.status = any (v_stat) and exists (select 1 from igra.odgovori o where o.kategorija_id = k.id)
      order by ord
      limit v_n) x));
end $$;

revoke execute on function public.nova_vjezba(integer, text[]) from public, anon, authenticated;
grant execute on function public.nova_vjezba(integer, text[]) to anon;
comment on function public.nova_vjezba(integer, text[]) is 'Javno: kategorije za vježbu, bez onih koje je igrač već vidio; prednost imaju kategorije s najmanje podataka.';

create index if not exists pokusaji_kategorija on igra.pokusaji (kategorija_id);