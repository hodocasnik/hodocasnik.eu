/* PRIJENOS NAPRETKA sa stare adrese (hodocasnik.github.io/hodocasnik.eu) na novu (hodocasnik.eu).
   Napredak je u pregledniku i vrijedi samo za adresu na kojoj je nastao. Zato stara adresa pošalje sve ključeve
   'hodocasnik2:' u dijelu adrese iza znaka # (taj dio ne ide nijednom poslužitelju), a nova ih spoji sa svojima.
   Na staroj adresi se ništa ne briše. Skripta se mora učitati prije ostalih skripti igre. */
(() => {
'use strict';
const STARI = 'hodocasnik.github.io', STARI_PUT = '/hodocasnik.eu/', NOVA = 'https://hodocasnik.eu/';
const PRE = 'hodocasnik2:', OZN = '#prijenos=', MARK = PRE + 'preneseno', CEKAJ = 4000;
const RE_DAN = /^hodocasnik2:(\d{4}-\d{2}-\d{2})$/, RE_KLJUC = /^hodocasnik2:(\d{4}-\d{2}-\d{2}|igra:\d{4}-\d{2}-\d{2}|ormar|profil|vidjeno|put-vidjeno)$/;

const uTekst = o => { const b = new TextEncoder().encode(JSON.stringify(o)); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const izTeksta = t => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
const citaj = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };

/* ===== STARA ADRESA: pošalji igrača i napredak ===== */
if (location.hostname === STARI) {
  /* Ista skripta učita se i s nove adrese (provjera ispod), pa radi samo prvi put. */
  if (window.PRIJENOS || window.top !== window || !location.pathname.startsWith(STARI_PUT)) return;
  window.PRIJENOS = true;
  const idi = () => {
    const d = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (RE_KLJUC.test(k)) d[k.slice(PRE.length)] = localStorage.getItem(k); } } catch (e) { }
    const cilj = NOVA + location.pathname.slice(STARI_PUT.length) + location.search;
    const rep = Object.keys(d).length ? OZN + uTekst({ d, h: location.hash }) : location.hash;
    if (rep.length < 1e6) location.replace(cilj + rep);   // preglednici ne otvaraju adrese dulje od 1 do 2 MB (to su stotine odigranih dana)
  };
  /* Kreni tek kad nova adresa stvarno odgovori i ima ovu skriptu; inače igra normalno radi na staroj. */
  let gotovo = false; const jednom = f => () => { if (!gotovo) { gotovo = true; f(); } };
  const s = document.createElement('script');
  s.src = NOVA + 'prijenos.js?provjera=1'; s.onload = jednom(idi); s.onerror = jednom(() => { });
  setTimeout(jednom(() => { }), CEKAJ);
  document.head.append(s);
  return;
}

/* ===== NOVA ADRESA: primi napredak ===== */
if (!location.hash.startsWith(OZN)) return;
let p = null;
try { p = izTeksta(location.hash.slice(OZN.length)); } catch (e) { }
/* Ključ profila ne smije ostati u adresi ni u povijesti. */
const h = p && typeof p.h === 'string' && /^#[\w-]*$/.test(p.h) ? p.h : '';
history.replaceState(null, '', location.pathname + location.search + h);
if (!p || !p.d || typeof p.d !== 'object') return;
/* Primamo samo od stare adrese. Ako preglednik skriva odakle igrač dolazi, pitaj ga. */
let od = ''; try { od = document.referrer ? new URL(document.referrer).origin : ''; } catch (e) { }
if (od && od !== 'https://' + STARI) return;
if (!od && !confirm('Prenijeti napredak (vatrice, ormar i profil) sa stare adrese igre na ovu?')) return;

const st = {};
for (const [k, v] of Object.entries(p.d)) {
  if (!RE_KLJUC.test(PRE + k) || typeof v !== 'string') continue;
  /* U napretku nema HTML-a, pa znakove < i > za svaki slučaj makni. */
  let o; try { o = JSON.parse(v, (kk, x) => typeof x === 'string' ? x.replace(/[<>]/g, '') : x); } catch (e) { continue; }
  if (o == null) continue;
  st[PRE + k] = o;
}
const pisi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const jeDan = v => !!v && Array.isArray(v.res) && Array.isArray(v.cats);
const bolji = (a, b) => { const r = v => [v.phase === 'end' ? 1 : 0, +v.km || 0, +v.i || 0], x = r(a), y = r(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const prvi = !citaj(MARK);
let sve = true, dana = 0, ovdje = 0;
try { for (let i = 0; i < localStorage.length; i++) if (RE_DAN.test(localStorage.key(i))) ovdje++; } catch (e) { }
for (const k of Object.keys(st)) {
  const m = RE_DAN.exec(k); if (!m || !jeDan(st[k])) continue;
  dana++;
  const moj = citaj(k);
  if (jeDan(moj) && !bolji(st[k], moj)) continue;          // isti dan na obje adrese: ostaje bolji rezultat
  sve = pisi(k, st[k]) && sve;
  const ig = PRE + 'igra:' + m[1]; if (typeof st[ig] === 'string') pisi(ig, st[ig]);
}
/* Profil i ormar samo prvi put: poslije vrijedi ono što igrač ima na novoj adresi. */
if (prvi) {
  if (st[PRE + 'profil'] && !citaj(PRE + 'profil')) sve = pisi(PRE + 'profil', st[PRE + 'profil']) && sve;
  if (st[PRE + 'ormar'] && (!citaj(PRE + 'ormar') || dana >= ovdje)) sve = pisi(PRE + 'ormar', st[PRE + 'ormar']) && sve;
  if (st[PRE + 'put-vidjeno'] != null && citaj(PRE + 'put-vidjeno') == null) pisi(PRE + 'put-vidjeno', st[PRE + 'put-vidjeno']);
}
const V = PRE + 'vidjeno', a = st[V], b = citaj(V);
if (Array.isArray(a)) pisi(V, [...new Set([...a, ...(Array.isArray(b) ? b : [])])].filter(x => typeof x === 'string').slice(-500));
if (sve) pisi(MARK, 1);

if (prvi && sve && (dana || st[PRE + 'profil'])) document.addEventListener('DOMContentLoaded', () => {
  const el = document.createElement('div');
  el.setAttribute('role', 'status'); el.id = 'preneseno';
  el.style.cssText = 'position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);z-index:9999;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;padding:10px 16px;border-radius:10px;background:#fff3d9;color:#2a2238;font:600 15px/1.4 Nunito,sans-serif;text-align:center;box-shadow:0 4px 16px rgba(0,0,0,.4)';
  el.textContent = 'Igra je sada na hodocasnik.eu. Tvoj napredak je prenesen.';
  el.onclick = () => el.remove(); setTimeout(() => el.remove(), 8000);
  document.body.append(el);
});
})();
