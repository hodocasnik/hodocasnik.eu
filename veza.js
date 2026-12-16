/* Hodočasnik: veza s poslužiteljem (Supabase, Frankfurt).
   Igrač je anonimna prijava: bez imena, e-pošte i lozinke, samo slučajna oznaka koju izda poslužitelj. Prijava se pamti u
   pregledniku i sama se produljuje. Presudu, vrijeme i kilometre računa poslužitelj; preglednik šalje samo ono što igrač upiše.
   Veza.rpc(funkcija, argumenti)   javna funkcija baze s prijavom
   Veza.sudac(poziv)               presuda odgovora (Edge funkcija s istim motor.js)
   Veza.uskladi(od)                završeni dani s poslužitelja u preglednik (vatrice, ormar, postignuća i karta ih čitaju odande)
   Nova prijava nosi dokaz Cloudflare Turnstilea da je preglednik pravi (zeton), pa roboti ne mogu masovno otvarati prijave.
   Greška ima .mreza (nema veze), .hint (što je baza odbila), .kod (šifra poslužitelja prijave) i poruku za igrača. */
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
    e.status = x.status; e.hint = d && d.hint || ''; e.kod = d && d.error_code || ''; e.mreza = x.status >= 500; throw e;
  } catch (e) {
    if (e.status) throw e;
    const n = new Error('Nema veze s poslužiteljem. Provjeri internet i pokušaj ponovno.'); n.mreza = true; throw n;
  } finally { if (t) clearTimeout(t); }
}

/* ===== PROVJERA PREGLEDNIKA (Cloudflare Turnstile) =====
   Prije nove prijave preglednik tiho dokaže da nije robot; tek sumnjivom pregledniku pokaže se kvačica pri dnu ekrana.
   Žeton vrijedi jednom i kratko, pa se traži svježi za svaku prijavu. Ako provjera ne uspije (blokada skripti, nema veze),
   prijava se ipak pokuša bez žetona, a poslužitelj odluči. */
const TS = { kljuc: '0x4AAAAAAGyQUUGHCdr1xiQa', skripta: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit' };
let tsSkripta = null, tsOkvir = null, tsId = null, tsTijek = null, tsSpremljen = null;
function tsUcitaj() {
  if (window.turnstile) return Promise.resolve();
  if (!tsSkripta) tsSkripta = new Promise((ok, ne) => {
    const s = document.createElement('script'); s.src = TS.skripta; s.async = true;
    s.onload = () => { let n = 0; (function cekaj() { if (window.turnstile) ok(); else if (++n > 100) ne(new Error('turnstile')); else setTimeout(cekaj, 50); })(); };
    s.onerror = () => { tsSkripta = null; s.remove(); ne(new Error('turnstile')); };
    document.head.appendChild(s);
  });
  return tsSkripta;
}
/* Okvir je uvijek u stranici (nevidljiv widget treba mjesto), u sredini ekrana. Tek kad treba klik, dobije rub, naslov
   i zatamnjenu pozadinu preko cijele stranice, da je jasno što se čeka i da ne prekriva gumbe igre. */
function tsOkvirDaj() {
  if (tsOkvir) return tsOkvir;
  const korijen = document.body || document.documentElement;
  const z = document.createElement('div'); z.style.cssText = 'position:fixed;inset:0;background:rgba(10,26,32,.62);z-index:9998;display:none';
  const o = document.createElement('div'); o.id = 'provjera'; o.setAttribute('aria-live', 'polite');
  Object.assign(o.style, { position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', zIndex: '9999', maxWidth: 'calc(100vw - 24px)', boxSizing: 'border-box', textAlign: 'center', borderRadius: '0' });
  const n = document.createElement('div'); n.textContent = 'Kratka provjera da nisi robot'; n.style.display = 'none';
  Object.assign(n.style, { font: '800 17px Nunito, system-ui, sans-serif', color: '#0a1a20', margin: '0 0 10px' });
  const m = document.createElement('div'); m.textContent = 'Klikni kvačicu pa put kreće.'; m.style.display = 'none';
  Object.assign(m.style, { font: '600 14px Nunito, system-ui, sans-serif', color: '#0a1a20', margin: '10px 0 0' });
  const w = document.createElement('div');
  o.appendChild(n); o.appendChild(w); o.appendChild(m); korijen.appendChild(z); korijen.appendChild(o);
  tsOkvir = { o, n, m, w, z }; return tsOkvir;
}
function tsPokazi(da) {
  const { o, n, m, z } = tsOkvirDaj(); n.style.display = m.style.display = da ? 'block' : 'none'; z.style.display = da ? 'block' : 'none';
  Object.assign(o.style, da ? { background: '#fffaf0', border: '3px solid #0a1a20', boxShadow: '3px 3px 0 #0a1a20', padding: '14px 16px' } : { background: 'none', border: 'none', boxShadow: 'none', padding: '0' });
}
function zeton() {
  if (tsSpremljen && Date.now() - tsSpremljen.t < 240000) { const z = tsSpremljen.z; tsSpremljen = null; return Promise.resolve(z); }
  tsSpremljen = null;
  if (tsTijek) return tsTijek;
  tsTijek = (async () => {
    await tsUcitaj();
    const { w } = tsOkvirDaj();
    return new Promise((ok, ne) => {
      let t = 0, greska = '';
      const rok = ms => { clearTimeout(t); t = setTimeout(() => kraj(ne, new Error('turnstile ' + greska)), ms); };
      const kraj = (f, v) => { clearTimeout(t); tsPokazi(false); f(v); };
      rok(20000);   // tiha provjera obično traje par sekundi; Turnstile sam ponavlja kad zapne
      if (tsId !== null) { try { window.turnstile.remove(tsId); } catch (e) { } tsId = null; }
      tsId = window.turnstile.render(w, {
        sitekey: TS.kljuc, action: 'prijava', appearance: 'interaction-only', theme: 'light', language: 'auto', size: 'normal',
        callback: z => { tsSpremljen = { z, t: Date.now() }; kraj(ok, z); },
        'error-callback': k => { greska = String(k || ''); return false; },
        'before-interactive-callback': () => { tsPokazi(true); rok(180000); },   // igrač mora kliknuti: strpljivo, i iznova sa svakim novim pozivom
        'after-interactive-callback': () => tsPokazi(false),
        'unsupported-callback': () => kraj(ne, new Error('turnstile unsupported')),
        'timeout-callback': () => { greska = 'timeout'; }   // Turnstile sam obnovi izazov; naš rok odlučuje
      });
    });
  })().finally(() => { tsTijek = null; });
  return tsTijek;
}
async function nova() {
  let z = null; try { z = await zeton(); } catch (e) { if (window.console) console.warn('Hodočasnik: provjera preglednika nije uspjela', e); }
  try { return await posalji(DB.url + '/auth/v1/signup', { tijelo: z ? { gotrue_meta_security: { captcha_token: z } } : {} }); }
  catch (e) {
    if (e.kod !== 'captcha_failed') throw e;
    if (z) try { return await posalji(DB.url + '/auth/v1/signup', { tijelo: { gotrue_meta_security: { captcha_token: await zeton() } } }); } catch (e2) { if (e2.mreza || (e2.kod && e2.kod !== 'captcha_failed')) throw e2; }
    const g = new Error('Provjera da nisi robot nije prošla. Ako koristiš blokadu skripti, dopusti challenges.cloudflare.com pa osvježi stranicu.'); g.status = e.status; g.kod = e.kod; g.hint = 'provjera'; throw g;
  }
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
    return spremi(await nova()).a;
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

if (!citaj()) tsUcitaj().catch(() => { });   // prvi dolazak: skripta provjere neka se učita dok se stranica slaže

window.Veza = { rpc, sudac, probudi, uskladi };
}
