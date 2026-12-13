/* Lokalni stog za testove: Postgres + mali API koji se ponaša kao Supabase (anonimna prijava, /rest/v1/rpc, Edge funkcija u Denu).
   Sve radi na 127.0.0.1. Produkcija se ne dira i njezina adresa se nigdje ne poziva.
   Treba: Postgres 17 (PG_URL, npr. postgres://postgres@127.0.0.1:5432/postgres), Deno (DENO, inače „deno” iz PATH-a) i npm i u ovoj mapi.
   Banka za testove je zadnja cijela javna banka iz povijesti gita (alati/banka.js), a ne trenutačna banka iz baze. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), kripto = require('crypto');
const { spawn } = require('child_process');
const { Pool, Client } = require('pg');
const KORIJEN = path.join(__dirname, '..', '..'), { banka, raspored } = require('../../alati/banka.js');
const PG_URL = process.env.PG_URL || 'postgres://postgres@127.0.0.1:5432/postgres', DENO = process.env.DENO || 'deno';
const JAVNI = 'sb_publishable_lokalno', TAJNI = 'sb_secret_' + kripto.randomBytes(12).toString('hex'), JWT = kripto.randomBytes(32);

const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
const potpisi = p => { const t = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64(p); return t + '.' + kripto.createHmac('sha256', JWT).update(t).digest('base64url'); };
function procitaj(t) {
  const [h, p, s] = String(t).split('.'); if (!s) return null;
  const o = kripto.createHmac('sha256', JWT).update(h + '.' + p).digest('base64url');
  if (o.length !== s.length || !kripto.timingSafeEqual(Buffer.from(o), Buffer.from(s))) return null;
  const d = JSON.parse(Buffer.from(p, 'base64url')); return d.exp > Date.now() / 1000 ? d : null;
}

/* Nova baza: okolina, migracije do zadane, banka i raspored (pomaknut tako da je prvi dan „danas” - 7). */
async function baza(ime, { migracije = () => true, kategorija = 849 } = {}) {
  const a = new Client({ connectionString: PG_URL }); await a.connect();
  await a.query(`drop database if exists ${ime} with (force)`); await a.query(`create database ${ime}`); await a.end();
  const url = new URL(PG_URL); url.pathname = '/' + ime;
  const db = new Pool({ connectionString: url.href, max: 12 });
  db.on('error', () => {});
  await db.query(fs.readFileSync(path.join(__dirname, 'okolina.sql'), 'utf8'));
  const M = path.join(KORIJEN, 'supabase/migrations');
  const L = fs.readdirSync(M).filter(f => f.endsWith('.sql')).sort();
  const primijeni = async f => { try { await db.query(fs.readFileSync(path.join(M, f), 'utf8')); } catch (e) { e.message = f + ': ' + e.message; throw e; } };
  for (const f of L.filter(f => f < '20261207210131')) await primijeni(f);
  const K = banka().slice(0, kategorija), R = raspored();
  await db.query(`insert into igra.kategorije (id, naziv, pitanje, skupina, tema, status, razine, serija)
    select x->>'id', x->>'k', x->>'q', x->>'skupina', x->>'tema', 'u_banci', coalesce((x->>'razine')::int, 4), x->>'serija' from jsonb_array_elements($1::jsonb) x`, [JSON.stringify(K)]);
  await db.query(`insert into igra.odgovori (kategorija_id, redni, naziv, razina, izvor, uzorci, napomena)
    select k, n, split_part(a,'|',1), split_part(a,'|',2)::int, split_part(a,'|',3), split_part(a,'|',4), split_part(a,'|',5)
    from (select x->>'id' k, y.a, y.n from jsonb_array_elements($1::jsonb) x, jsonb_array_elements_text(x->'a') with ordinality y(a, n)) z`, [JSON.stringify(K)]);
  await db.query(`insert into igra.krivi_odgovori (kategorija_id, redni, uzorci, objasnjenje)
    select x->>'id', y.n, split_part(y.w,'|',1), split_part(y.w,'|',2) from jsonb_array_elements($1::jsonb) x, jsonb_array_elements_text(x->'w') with ordinality y(w, n)`, [JSON.stringify(K)]);
  await db.query(`insert into igra.raspored (dan, mjesto, kategorija_id)
    select igra.danas() - 7 + (d.n - 1)::int, c.n, c.id from (select key, value, row_number() over (order by key) n from jsonb_each($1::jsonb)) d, jsonb_array_elements_text(d.value) with ordinality c(id, n)
    where exists (select 1 from igra.kategorije k where k.id = c.id)`, [JSON.stringify(R)]);
  await db.query(`insert into igra.sale (vrsta, tekst) values ('krivo', 'Probna šala za krivi odgovor.'), ('isteklo', 'Probna šala za isteklo.'), ('kraj', 'Probna šala za kraj.')`);
  await db.query(`update igra.postavke set vrijednost = to_jsonb((igra.danas() - 7)::text) where kljuc = 'pocetak'`);
  const bezZakljucavanja = ZAKLJUCAJ && !migracije(ZAKLJUCAJ);   // migracije koje grade na zaključavanju dolaze tek sa zakljucaj(db)
  for (const f of L.filter(f => f >= '20261207210131' && migracije(f) && !(bezZakljucavanja && NAKON_ZAKLJUCAVANJA.includes(f)))) await primijeni(f);
  return db;
}
/* Migracija koja zaključava stari tijek. baza(…, { migracije: f => f !== ZAKLJUCAJ }) je stanje prije nje, a zakljucaj(db) je primijeni.
   Sve migracije prije nje (f < ZAKLJUCAJ) su produkcija prije revizije 8. 12. 2026. */
const ZAKLJUCAJ = fs.readdirSync(path.join(KORIJEN, 'supabase/migrations')).find(f => f.endsWith('_zakljucaj_stari_tijek.sql'));
/* Migracije koje grade na zaključavanju (trebaju postavku preuzimanje_do i mijenjaju funkcije koje ono postavlja). U produkciji su
   primijenjene poslije njega, pa ih baza(…) bez ZAKLJUCAJ preskače, a zakljucaj(db) ih primijeni odmah iza njega, istim redom.
   Bez toga bi test prije zaključavanja vrtio funkciju koja u tom stanju nikad nije postojala, a zaključavanje bi je prepisalo starom. */
const NAKON_ZAKLJUCAVANJA = fs.readdirSync(path.join(KORIJEN, 'supabase/migrations')).filter(f => f.endsWith('_preuzimanje_otporno.sql')).sort();
const zakljucaj = async db => {
  for (const f of [ZAKLJUCAJ, ...NAKON_ZAKLJUCAVANJA]) await db.query(fs.readFileSync(path.join(KORIJEN, 'supabase/migrations', f), 'utf8'));
};

/* Poziv javne funkcije kao PostgREST: uloga iz prijave ili ključa, imenovani argumenti, jedna transakcija. */
const OBLIK = new WeakMap();
async function rpc(db, fn, args, uloga, sub) {
  if (!OBLIK.has(db)) OBLIK.set(db, new Map());
  const m = OBLIK.get(db);
  if (!m.has(fn)) m.set(fn, (await db.query(`select p.proargnames n, array(select format_type(t, null) from unnest(p.proargtypes) t)::text[] t, p.prorettype = 'void'::regtype v, p.proretset s
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = $1`, [fn])).rows[0]);
  const f = m.get(fn); if (!f) return [404, { code: 'PGRST202', message: 'Nema funkcije ' + fn }];
  const ks = Object.keys(args || {}), v = [], izr = ks.map(k => {
    const i = (f.n || []).indexOf(k); if (i < 0) throw Object.assign(new Error('Nepoznat argument ' + k), { code: 'PGRST202' });
    v.push(/^jsonb?$/.test(f.t[i]) ? JSON.stringify(args[k]) : args[k]); return `${k} => $${v.length}::${f.t[i]}`;
  });
  const c = await db.connect();
  try {
    await c.query('begin'); await c.query(`select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)`, [JSON.stringify(sub ? { sub, role: uloga, is_anonymous: true } : { role: uloga }), uloga]);
    const r = await c.query(`select public.${fn}(${izr.join(', ')}) as r`, v); await c.query('commit');
    return f.v ? [204, null] : [200, r.rows[0].r];
  } catch (e) {
    await c.query('rollback').catch(() => {});
    return [e.code === '42501' ? (uloga === 'anon' ? 401 : 403) : e.code === 'P0001' || /^22|^23|^PGRST/.test(e.code || '') ? 400 : 500, { code: e.code, message: e.message, hint: e.hint || null }];
  } finally { c.release(); }
}

async function pokreni(db, { port = 54321, sudac = 54322, stranica = null } = {}) {
  const adresa = `http://127.0.0.1:${port}`;
  const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, authorization, apikey, content-type', 'Access-Control-Allow-Methods': '*' };
  const osvjezi = new Map(), sesija = async id => { const rt = kripto.randomBytes(12).toString('base64url'); osvjezi.set(rt, id); const exp = Math.floor(Date.now() / 1000) + 3600; return { access_token: potpisi({ sub: id, role: 'authenticated', is_anonymous: true, exp }), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: rt, user: { id, is_anonymous: true } }; };
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
  const srv = http.createServer(async (q, r) => {
    const u = new URL(q.url, adresa), posalji = (s, d, h) => { r.writeHead(s, { ...CORS, 'Content-Type': 'application/json', ...h }); r.end(d === null || d === undefined ? '' : JSON.stringify(d)); };
    if (q.method === 'OPTIONS') return posalji(204, null);
    let t = ''; for await (const x of q) t += x;
    try {
      if (u.pathname.startsWith('/functions/v1/')) {
        const z = await fetch(`http://127.0.0.1:${sudac}/`, { method: q.method, headers: { 'Content-Type': 'application/json', ...(q.headers.authorization ? { Authorization: q.headers.authorization } : {}) }, body: q.method === 'POST' ? t : undefined });
        r.writeHead(z.status, { ...CORS, 'Content-Type': 'application/json' }); return r.end(await z.text());
      }
      if (u.pathname.startsWith('/auth/v1/') || u.pathname.startsWith('/rest/v1/')) {
        const k = q.headers.apikey; if (k !== JAVNI && k !== TAJNI) return posalji(401, { message: 'Invalid API key' });
        const b = t ? JSON.parse(t) : {};
        if (u.pathname === '/auth/v1/signup') return posalji(200, await sesija((await db.query('insert into auth.users default values returning id')).rows[0].id));
        if (u.pathname === '/auth/v1/token') { const id = osvjezi.get(b.refresh_token); if (!id) return posalji(400, { error_code: 'refresh_token_not_found' }); osvjezi.delete(b.refresh_token); return posalji(200, await sesija(id)); }
        const m = /^\/rest\/v1\/rpc\/(\w+)$/.exec(u.pathname); if (!m) return posalji(404, {});
        let uloga = k === TAJNI ? 'service_role' : 'anon', sub = null;
        const a = /^Bearer (.+)$/.exec(q.headers.authorization || '');
        if (a) { const p = procitaj(a[1]); if (!p) return posalji(401, { code: 'PGRST301', message: 'JWT nije valjan' }); uloga = p.role; sub = p.sub; }
        return posalji(...await rpc(db, m[1], b, uloga, sub));
      }
      if (stranica) {   // statična stranica kao GitHub Pages, s adresom lokalnog stoga umjesto produkcije
        const f = path.join(stranica, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
        if (!f.startsWith(stranica) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
        r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        if (!/\.(js|html)$/.test(f)) return fs.createReadStream(f).pipe(r);
        return r.end(fs.readFileSync(f, 'utf8').replaceAll('https://tmpfbnpftxolfasczxed.supabase.co', adresa).replace(/sb_publishable_\w+/g, JAVNI));
      }
      posalji(404, {});
    } catch (e) { posalji(e.code ? 400 : 500, { code: e.code, message: e.message }); }
  });
  await new Promise(r => srv.listen(port, '127.0.0.1', r));
  const d = spawn(DENO, ['run', '--no-prompt', '--allow-net=127.0.0.1,0.0.0.0', '--allow-env', path.join(KORIJEN, 'supabase/functions/sudac/index.ts')], {
    env: { ...process.env, DENO_SERVE_ADDRESS: `tcp:127.0.0.1:${sudac}`, SUPABASE_URL: adresa, SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: JAVNI }), SUPABASE_SECRET_KEYS: JSON.stringify({ default: TAJNI }) }, stdio: ['ignore', 'ignore', 'inherit'] });
  for (let i = 0; ; i++) { try { await fetch(`http://127.0.0.1:${sudac}/`); break; } catch (e) { if (i > 100) throw new Error('Deno se nije pokrenuo'); await new Promise(r => setTimeout(r, 100)); } }
  return { adresa, JAVNI, ugasi: async () => { d.kill(); srv.close(); srv.closeAllConnections(); await db.end(); } };
}

/* Igrač: isti pozivi kakve šalje preglednik. */
class Igrac {
  constructor(st) { this.st = st; }
  async zovi(put, b, { prijava = true, metoda = 'POST' } = {}) {
    const r = await fetch(this.st.adresa + put, { method: metoda, headers: { apikey: this.st.JAVNI, 'Content-Type': 'application/json', ...(prijava && this.t ? { Authorization: 'Bearer ' + this.t } : {}) }, body: JSON.stringify(b || {}) });
    const t = await r.text(); return { status: r.status, d: t ? JSON.parse(t) : null };
  }
  async prijavi() { const r = await this.zovi('/auth/v1/signup', {}); this.t = r.d.access_token; this.id = r.d.user.id; return this; }
  rpc(fn, a, o) { return this.zovi('/rest/v1/rpc/' + fn, a, o); }
  odgovori(igra, kategorija, unos, ne) { return this.zovi('/functions/v1/sudac', { radnja: 'odgovori', igra, kategorija, unos, ...(ne ? { ne: true } : {}) }); }
}
module.exports = { baza, zakljucaj, ZAKLJUCAJ, pokreni, rpc, Igrac, KORIJEN };
