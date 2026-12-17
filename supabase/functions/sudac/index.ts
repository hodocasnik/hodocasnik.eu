/* Hodočasnik: sudac na poslužitelju (Supabase Edge Function).
   Pokreće isti motor.js kao preglednik i testovi. Sam ne odlučuje ni o čemu osim o prepoznavanju odgovora:
   tko smije slati, je li na vrijeme, koliko je slanja i koliko kilometara nosi odgovor računa baza.

   POST { radnja: 'odgovori', igra, kategorija, unos, ne? }   ne: „Ne, pošalji kako piše”, presuđuje judge bez pitanja
     → { stanje: 'tocno' | 'pitaj' | 'dvosmisleno' | 'krivo' | 'nema', … } ili { odbijeno: 'isteklo' | 'gotovo' | 'previse' | 'prazno', … }
   POST { radnja: 'naknadno' }   ponovno presudi nepoznate pokušaje kategorija kojima su se promijenili odgovori
     → { pregledano, priznato }
   GET   budi funkciju prije prvog odgovora, da hladni start ne pojede igračeve sekunde */
import '../../../motor.js';

// deno-lint-ignore no-explicit-any
type Zapis = Record<string, any>;
// deno-lint-ignore no-explicit-any
const M = (globalThis as any).Motor;
const ADRESA = Deno.env.get('SUPABASE_URL')!;

/* Novi ključevi su JSON { ime: ključ }, stari (do kraja 2026.) obični tekst. Tajni ključ postoji samo ovdje, u okolini funkcije. */
function kljuc(novi: string, stari: string): string {
  try {
    const k = JSON.parse(Deno.env.get(novi) ?? '') as Record<string, string>;
    const v = k.default ?? Object.values(k)[0]; if (v) return v;
  } catch { /* nema novih ključeva */ }
  return Deno.env.get(stari) ?? '';
}
const JAVNI = kljuc('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'), TAJNI = kljuc('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');

class Greska extends Error { constructor(public status: number, public tijelo: Zapis) { super(String(tijelo.message ?? status)); } }

async function rpc(fn: string, args: Zapis, prijava?: string): Promise<Zapis> {
  const h: Record<string, string> = { 'Content-Type': 'application/json', apikey: prijava ? JAVNI : TAJNI };
  if (prijava) h.Authorization = prijava;
  else if (!TAJNI.startsWith('sb_')) h.Authorization = 'Bearer ' + TAJNI;
  const r = await fetch(`${ADRESA}/rest/v1/rpc/${fn}`, { method: 'POST', headers: h, body: JSON.stringify(args) });
  const t = await r.text(), d = t ? JSON.parse(t) : null;
  if (!r.ok) throw new Greska(r.status, d ?? {});
  return d;
}

/* Kategorije i imenik pamte se dok se banka ne promijeni (verzija dolazi uz svako slanje). */
const KAT = new Map<string, { verzija: string; c: Zapis }>();
async function kategorija(id: string, verzija: string): Promise<Zapis> {
  const x = KAT.get(id); if (x && x.verzija === verzija) return x.c;
  const d = await rpc('sudac_kategorija', { p_id: id }), c = M.parse(d.kategorija);
  if (KAT.size > 300) KAT.clear();
  KAT.set(id, { verzija: d.verzija, c });
  return c;
}
let IMENIK: Promise<{ verzija: string; s: Set<string> }> | null = null;
function ucitajImenik(): Promise<{ verzija: string; s: Set<string> }> {
  const x = rpc('sudac_imenik', {}).then(d => ({ verzija: d.verzija as string, s: M.imenik(d.imena.map((L: string[]) => ({ A: L.map(n => ({ n, P: [] })) }))) as Set<string> }));
  x.catch(() => { if (IMENIK === x) IMENIK = null; });
  return IMENIK = x;
}
async function imenik(verzija: string): Promise<Set<string>> {
  const moj = IMENIK, x = moj ? await moj.catch(() => null) : null;
  if (x && x.verzija === verzija) return x.s;
  return (await (IMENIK && IMENIK !== moj ? IMENIK : ucitajImenik())).s;   // ako ga je drugi zahtjev u međuvremenu osvježio, čeka se taj
}

async function presudi(c: Zapis, unos: string, ne: boolean, verzija: string): Promise<Zapis> {
  if (ne) {
    const j = M.judge(c, unos);
    return j?.kind === 'a' ? { stanje: 'tocno', odgovor: j.e.n, vise: !!j.multi } : j?.kind === 'w' ? { stanje: 'krivo', poruka: j.m } : { stanje: 'nema' };
  }
  let p = M.pregled(c, unos, null);
  // imenik treba samo prijedlogu: ime nečeg drugog iz banke ne „ispravlja” se u odgovor ove kategorije
  if (p?.stanje === 'pitaj' || p?.stanje === 'dvosmisleno') p = M.pregled(c, unos, await imenik(verzija).catch(() => null));
  if (!p) return { stanje: 'nema' };
  return { stanje: p.stanje, odgovor: p.e?.n, vise: !!p.multi, poruka: p.m };
}

async function odgovori(b: Zapis, prijava: string): Promise<Zapis> {
  const s = await rpc('posalji_unos', { p_igra: b.igra, p_kategorija: b.kategorija, p_unos: String(b.unos ?? '').slice(0, 200), p_ne: b.ne === true }, prijava);
  if (s.odbijeno) return s;
  const c = await kategorija(s.kategorija, s.verzija), p = await presudi(c, s.unos, b.ne === true, s.verzija);
  return await rpc('sudac_presudi', { p_slanje: s.slanje, p_stanje: p.stanje, p_odgovor: p.odgovor ?? null, p_vise: p.vise ?? false, p_poruka: p.poruka ?? null });
}

/* Red je zajednički za sve igrače i svako pokretanje radi isto, pa ga smije potaknuti bilo koji prijavljeni igrač. */
async function naknadno(prijava: string): Promise<Zapis> {
  if (!(await rpc('naknadno_ceka', {}, prijava) as unknown as boolean)) return { pregledano: 0, priznato: 0 };
  // red dobije samo jedan poziv u isto vrijeme (oznaka u bazi, najviše 90 s); prazan red znači da ga netko već obrađuje ili ga nema
  const red = await rpc('sudac_naknadno_red', { p_broj: 200 }) as unknown as Zapis[], svjeze = new Map<string, Zapis>();
  let priznato = 0;
  try {
    for (const r of red) {
      let c = svjeze.get(r.kategorija);   // uvijek iz baze, nakon promjene, a ne iz predmemorije
      if (!c) { c = M.parse((await rpc('sudac_kategorija', { p_id: r.kategorija })).kategorija) as Zapis; svjeze.set(r.kategorija, c); }
      const L = (r.pokusaji as Zapis[]).map(x => ({ n: x.n, j: M.judge(c, x.u) })).filter(x => x.j?.kind === 'a').map(x => ({ n: x.n, odgovor: x.j.e.n, vise: !!x.j.multi }));
      if (await rpc('sudac_naknadno', { p_igra: r.igra, p_redni: r.redni, p_promijenjeno: r.promijenjeno, p_priznato: L }) as unknown as boolean) priznato++;
    }
  } finally {
    if (red.length) await rpc('sudac_naknadno_pusti', {}).catch(() => {});   // oznaka bi i sama istekla za 90 s
  }
  return { pregledano: red.length, priznato };
}

/* Odgovori su vezani uz prijavu u zaglavlju, a ne uz kolačić, pa je * siguran (kao i na ostatku API-ja baze). */
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Max-Age': '86400' };
const json = (d: Zapis, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method === 'GET') {   // buđenje na početku igre: imenik se pripremi sada (najviše jednom po pokretanju funkcije), a ne kad igrač čeka „Misliš na X?”
    if (!IMENIK) { const x = ucitajImenik().then(() => {}, () => {}); (globalThis as Zapis).EdgeRuntime?.waitUntil?.(x); }
    return new Response(null, { status: 204, headers: CORS });
  }
  if (req.method !== 'POST') return json({ message: 'Nepoznat poziv.' }, 405);
  const prijava = req.headers.get('Authorization') ?? '';
  if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(prijava)) return json({ message: 'Treba prijava.', hint: 'prijava' }, 401);
  try {
    const t = await req.text(); if (t.length > 2000) return json({ message: 'Preveliko.' }, 413);
    const b = JSON.parse(t) as Zapis;
    if (b.radnja === 'odgovori') return json(await odgovori(b, prijava));
    if (b.radnja === 'naknadno') return json(await naknadno(prijava));
    return json({ message: 'Nepoznata radnja.' }, 400);
  } catch (e) {
    if (e instanceof Greska) {
      // igraču idu samo poruke koje je baza namijenila igraču (P0001) i greške prijave
      if (e.tijelo.code === 'P0001' || e.status === 401 || e.status === 403) return json({ code: e.tijelo.code, message: e.tijelo.message ?? 'Prijava nije valjana.', hint: e.tijelo.hint ?? 'prijava' }, e.status === 403 ? 401 : e.status);
    } else if (e instanceof SyntaxError) return json({ message: 'Neispravan poziv.' }, 400);
    console.error('sudac', e);
    return json({ message: 'Poslužitelj trenutačno ne odgovara.' }, 500);
  }
});
