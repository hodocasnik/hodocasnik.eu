-- Agent za provjeru neprepoznatih odgovora: dnevnik odluka i oznaka odgovora koje su pronašli igrači.

alter table igra.odgovori
  add column if not exists dodao text not null default 'autor' check (dodao in ('autor', 'agent')),
  add column if not exists pronadjeno date;
comment on column igra.odgovori.dodao is 'Tko je dodao odgovor: autor ili agent (Claude, naknadni pregled).';
comment on column igra.odgovori.pronadjeno is 'Dan kad je agent dodao odgovor koji je prvi pronašao igrač. Igra za takav naknadno priznat odgovor daje nagradu Istraživač (+100 km, zlatni helikopter).';

alter table igra.krivi_odgovori
  add column if not exists dodao text not null default 'autor' check (dodao in ('autor', 'agent'));

create or replace function igra.norm_unos(p text) returns text
language sql immutable set search_path to '' as $$
  select btrim(regexp_replace(translate(lower(coalesce(p, '')), 'čćžšđáàäéèëíìïóòöúùü', 'cczsdaaaeeeiiiooouuu'), '\s+', ' ', 'g'))
$$;

create table if not exists igra.provjere (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kategorija_id text not null references igra.kategorije(id) on update cascade on delete cascade,
  unos text not null,
  unos_norm text not null,
  igraca int not null default 1,
  presuda text not null check (presuda in ('tocno', 'varijanta', 'krivo', 'nesigurno', 'besmisleno')),
  obrazlozenje text not null default '',
  odgovor_id bigint references igra.odgovori(id) on delete set null,
  krivi_id bigint references igra.krivi_odgovori(id) on delete set null,
  pregledano_at timestamptz,
  pregled text check (pregled in ('potvrdeno', 'ispravljeno')),
  pregled_napomena text,
  unique (kategorija_id, unos_norm)
);
comment on table igra.provjere is 'Odluke agenta (Claude) o neprepoznatim odgovorima igrača. tocno = novi odgovor dodan u banku (nagrada Istraživač), varijanta = novi način pisanja postojećeg odgovora, krivo = krivo (po potrebi dodano u krive odgovore), nesigurno = čeka čovjeka, besmisleno = nije pokušaj odgovora. Sve se naknadno pregledava (pregled).';
alter table igra.provjere enable row level security;
create index if not exists provjere_presuda_idx on igra.provjere (presuda, pregledano_at);

-- Red čekanja za agenta: neprepoznati unosi koji još nisu provjereni.
create or replace view igra.za_provjeru as
select p.kategorija_id, igra.norm_unos(p.unos) as unos_norm, min(btrim(p.unos)) as unos,
       count(*)::int as igraca, min(p.created_at) as prvi_put, max(p.created_at) as zadnji_put
from igra.pokusaji p
where p.ishod = 'nepoznato' and btrim(p.unos) <> ''
  and not exists (select 1 from igra.provjere v where v.kategorija_id = p.kategorija_id and v.unos_norm = igra.norm_unos(p.unos))
group by p.kategorija_id, igra.norm_unos(p.unos);
revoke all on igra.za_provjeru from anon, authenticated;

-- Igra dobiva oznaku |i na kraju odgovora koji je pronašao igrač (stari klijenti je ne čitaju).
create or replace function igra.kategorija_json(p_id text)
 returns jsonb language sql stable set search_path to '' as $function$
  select jsonb_build_object(
      'id', k.id, 'k', k.naziv, 'tema', k.tema, 'skupina', k.skupina, 'q', k.pitanje,
      'a', coalesce((select jsonb_agg(o.naziv || '|' || o.razina || '|' || o.izvor || '|' || o.uzorci
                                      || case when o.napomena <> '' or o.pronadjeno is not null then '|' || o.napomena else '' end
                                      || case when o.pronadjeno is not null then '|i' else '' end
                                      order by o.redni)
                     from igra.odgovori o where o.kategorija_id = k.id), '[]'::jsonb),
      'w', coalesce((select jsonb_agg(w.uzorci || '|' || w.objasnjenje order by w.redni)
                     from igra.krivi_odgovori w where w.kategorija_id = k.id), '[]'::jsonb))
    || case when k.razine = 7 then jsonb_build_object('razine', 7) else '{}'::jsonb end
    || case when k.serija is not null then jsonb_build_object('serija', k.serija) else '{}'::jsonb end
  from igra.kategorije k where k.id = p_id
$function$;