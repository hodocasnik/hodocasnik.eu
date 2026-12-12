/* Hodočasnik: veza s poslužiteljem (Supabase, Frankfurt).
   Igrač je anonimna prijava: bez imena, e-pošte i lozinke, samo slučajna oznaka koju izda poslužitelj. Prijava se pamti u
   pregledniku i sama se produljuje. Presudu, vrijeme i kilometre računa poslužitelj; preglednik šalje samo ono što igrač upiše.
   Veza.rpc(funkcija, argumenti)   javna funkcija baze s prijavom
   Veza.sudac(poziv)               presuda odgovora (Edge funkcija s istim motor.js)
   Veza.uskladi(od)                završeni dani s poslužitelja u preglednik (vatrice, ormar, postignuća i karta ih čitaju odande)
   Greška ima .mreza (nema veze), .hint (što je baza odbila) i poruku za igrača. */
{
const DB = { url: 'https://tmpfbnpftxolfasczxed.supabase.co', key: 'sb_publishable_ufx6n1lR9Zxmdm0ZQWVnLg_s8kXQPXM' };
// regija uz bazu: presuda dvaput razgovara s bazom, pa je to brže od regije najbliže igraču
const SUDAC = DB.url + '/functions/v1/sudac?forceFunctionRegion=eu-central-1';
const PK = 'hodocasnik2:prijava', PRE = 'hodocasnik2:', RE_DAN = /^hodocasnik2:(\d{4}-\d{2}-\d{2})$/;
let uMemoriji = null;   // kad preglednik ne da pamćenje (privatni prozor), prijava vrijedi do zatvaranja stranice
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const citaj = () => { const p = store.get(PK) || uMemoriji; return p && p.a && p.r ? p : null; };
const vrijedi = p => p && p.e - Date.now() > 60000;

async function posalji(url, { tijelo, prijava, ms = 8000, metoda = 'POST' }) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null, t = ctl ? setTimeout(() => ctl.abort(), ms) : 0;
  const h = { apikey: DB.key, 'Content-Type': 'application/json' }; if (prijava) h.Authorization = 'Bearer ' + prijava;
  try {
    const x = await fetch(url, { method: metoda, headers: h, signal: ctl ? ctl.signal : undefined, body: metoda === 'GET' ? undefined : JSON.stringify(tijelo || {}) });
    const txt = await x.text(); let d = null; try { d = txt ? JSON.parse(txt) : null; } catch (e) { }
    if (x.ok) return d;
    const e = new Error(d && d.code === 'P0001' && d.message || 'Poslužitelj trenutačno ne odgovara. Pokušaj ponovno.');
    e.status = x.status; e.hint = d && d.hint || ''; e.mreza = x.status >= 500; throw e;
  } catch (e) {
    if (e.status) throw e;
    const n = new Error('Nema veze s poslužiteljem. Provjeri internet i pokušaj ponovno.'); n.mreza = true; throw n;
  } finally { if (t) clearTimeout(t); }
}

/* ===== PRIJAVA ===== */
function spremi(d) {
  const p = { a: d.access_token, r: d.refresh_token, e: Date.now() + (d.expires_in || 3600) * 1000, id: d.user && d.user.id };
  uMemoriji = p; store.set(PK, p); return p;
}
let tijek = null;
/* Produljenje smije raditi samo jedna kartica: stari ključ za produljenje vrijedi jednom. */
const sam = f => navigator.locks && navigator.locks.request ? navigator.locks.request('hodocasnik-prijava', f) : f();
function prijava(istekla) {
  const p = citaj(); if (vrijedi(p) && p.a !== istekla) return Promise.resolve(p.a);
  if (!tijek) tijek = sam(async () => {
    const q = citaj(); if (vrijedi(q) && q.a !== istekla) return q.a;   // druga kartica je već produljila
    if (q) {
      try { return spremi(await posalji(DB.url + '/auth/v1/token?grant_type=refresh_token', { tijelo: { refresh_token: q.r } })).a; }
      catch (e) { if (e.mreza || e.status === 429) throw e; }           // prijava više ne postoji: nova
    }
    return spremi(await posalji(DB.url + '/auth/v1/signup', { tijelo: {} })).a;
  }).finally(() => { tijek = null; });
  return tijek;
}
async function sPrijavom(f) {
  const a = await prijava();
  try { return await f(a); } catch (e) { if (e.status !== 401) throw e; return f(await prijava(a)); }
}
const rpc = (fn, args, ms) => sPrijavom(a => posalji(DB.url + '/rest/v1/rpc/' + fn, { tijelo: args, prijava: a, ms }));
const sudac = (b, ms = 10000) => sPrijavom(a => posalji(SUDAC, { tijelo: b, prijava: a, ms }));
/* Budi funkciju dok igrač čita uvod ili gleda vožnju, da prvi odgovor ne čeka hladni start. */
let budna = 0;
function probudi() { if (Date.now() - budna < 60000) return; budna = Date.now(); posalji(SUDAC, { metoda: 'GET' }).catch(() => { budna = 0; }); }

/* ===== ZAVRŠENI DANI ===== */
function lokalni() {
  const L = [];
  try { for (let i = 0; i < localStorage.length; i++) { const m = RE_DAN.exec(localStorage.key(i) || ''), v = m && store.get(m[0]); if (v && Array.isArray(v.res)) L.push({ d: m[1], v }); } } catch (e) { }
  return L;
}
/* Preglednik je samo kopija: dan s poslužitelja uvijek zamijeni lokalni, a završeni dan kojeg na poslužitelju nema briše se
   od dana kad presuđuje poslužitelj (od). Dani odigrani starom inačicom jednom se preuzmu iz upisa koje baza već ima. */
async function uskladi(od) {
  const L = lokalni(), pitani = [].concat(store.get(PRE + 'preuzeto') || []), stari = L.filter(x => !x.v.srv && !pitani.includes(x.d)).map(x => ({ d: x.d, igra: store.get(PRE + 'igra:' + x.d) })).filter(x => typeof x.igra === 'string');
  /* Prijenos starih dana je sporedan: ako padne, dani pričekaju sljedeće usklađivanje, a vraćanje dana s poslužitelja ide dalje. */
  if (stari.length) {
    try { for (let i = 0; i < stari.length; i += 60) await rpc('preuzmi_stare_dane', { p_igre: stari.slice(i, i + 60) }); store.set(PRE + 'preuzeto', pitani.concat(stari.map(x => x.d))); }
    catch (e) { if (window.console) console.warn('Hodočasnik: prijenos starih dana nije uspio', e); }
  }
  const r = await rpc('moji_dani', { p_imam: Object.fromEntries(L.filter(x => x.v.srv && x.v.phase === 'end').map(x => [x.d, x.v.km || 0])) });
  const svi = new Set(r.svi), novi = [];
  r.dani.forEach(x => { if (x.podaci && Array.isArray(x.podaci.res)) { store.set(PRE + x.dan, x.podaci); novi.push(x.dan); } });
  if (od) L.forEach(x => { if (x.v.phase === 'end' && x.d >= od && !svi.has(x.d)) { store.del(PRE + x.d); novi.push(x.d); } });
  return novi;
}

window.Veza = { rpc, sudac, probudi, uskladi };
}
