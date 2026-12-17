/* Hodočasnik: kartica hodočasnika. Profil je kartica sa šest vrijednosti od 40 do 99 i ocjenom, kao sportska sličica.
   Sve se računa iz dnevnih zapisa (vlastitih iz preglednika ili prijateljevih iz baze, isti oblik kao u postignuca.js),
   i to iz zadnjih 28 dana, pa vrijednosti rastu kad igrač igra, a kad stane, padaju polako:
     upornost 25 %   pola: dani odigrani u zadnjih 28; pola: niz zaredom, puno je 50 dana
     znanje 25 %     točni odgovori iz prve od svih pitanja
     daljina 15 %    korijen iz (prosjek km po danu / 1200), da prvi kilometri brže dižu broj
     brzina 15 %     točni odgovori s munjom (bonus za brzinu veći od 1,2)
     rijetkost 10 %  prosječno vozilo točnih odgovora: hodanje 1 … mlažnjak 7; istraživač vrijedi kao mlažnjak
     zajedništvo 10 % pola: uzajamni prijatelji, puno je 5; pola: najdulja zajednička vatrica, puno je 30 dana
   Vrijednost je 40 + 59 × udio, a ocjena zbroj vrijednosti s težinama, zaokružen. Okviri: brončana 40–64, srebrna 65–79,
   zlatna 80–89, svjetlosna 90 i više uz niz od barem 30 dana. Kartica tjedna računa se za svaku nedjelju (prozor do te
   nedjelje) i dolazi kad je nedjeljni put gotov ili nedjelja prođe. Okvir se gubi tek drugi tjedan zaredom ispod praga
   (zaštita okvira). Kartica se rađa nakon 3 dnevna puta. Vježba i liga ne ulaze, samo dnevni put.
   Zajedništvo za prošle tjedne uzima današnje prijatelje (baza ne pamti stara praćenja).
   Ovdje su i crteži kartice (lice, poleđina, objašnjenje, napredak, statistika, nova kartica tjedna); profil.js ih slaže. */
(() => {
'use strict';
const PROZOR = 28, RODI = 3;
const VOZ = { walk: 1, donkey: 2, bike: 3, car: 4, moto: 5, heli: 6, jet: 7 };
const VOZ_IME = { walk: 'Hodanje', donkey: 'Magarac', bike: 'Bicikl', car: 'Auto', moto: 'Motor', heli: 'Helikopter', jet: 'Mlažnjak' };
const VOZ_BOJA = { walk: '#f28b82', donkey: '#ffb453', bike: '#ffe08a', car: '#a8d672', moto: '#5fd3bf', heli: '#78b4f0', jet: '#c3a3ff' };
const VRIJ = [
  { k: 'up', ime: 'Upornost', t: 0.25, boja: '#a1461a' }, { k: 'zn', ime: 'Znanje', t: 0.25, boja: '#1f2740' },
  { k: 'da', ime: 'Daljina', t: 0.15, boja: '#3f6b4a' }, { k: 'br', ime: 'Brzina', t: 0.15, boja: '#c98a1a' },
  { k: 'ri', ime: 'Rijetkost', t: 0.10, boja: '#7a4fa6' }, { k: 'za', ime: 'Zajedništvo', t: 0.10, boja: '#24508a' }];
const OKVIRI = [{ k: 'bronca', n: 'Brončana', od: 40, do: 64 }, { k: 'srebro', n: 'Srebrna', od: 65, do: 79 },
  { k: 'zlato', n: 'Zlatna', od: 80, do: 89 }, { k: 'svjetlo', n: 'Svjetlosna', od: 90, do: 99, niz: 30 }];
const ut = k => Date.parse(k + 'T12:00:00Z');
const pomak = (k, i) => new Date(ut(k) + i * 864e5).toISOString().slice(0, 10);
const kl = x => Math.max(0, Math.min(1, x || 0));
const vr = p => 40 + 59 * kl(p);
const krivih = r => Array.isArray(r.tries) ? r.tries.length : (r.n || 0);
const zarez = (x, d = 1) => x.toFixed(d).replace('.', ',');
const pct = x => Math.round(kl(x) * 100);
const okvirZa = (ovr, niz) => ovr >= 90 && niz >= 30 ? 3 : ovr >= 80 ? 2 : ovr >= 65 ? 1 : 0;
function tjedanBroj(k) {
  const d = new Date(ut(k)), wd = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - wd + 3);
  const prvi = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d - prvi) / 864e5 - 3 + ((prvi.getUTCDay() + 6) % 7)) / 7);
}

/* ===== RAČUN ===== */
/* Ulazi za prozor od 28 dana koji završava danom kraj. Uživo (ziv) se niz broji i od jučer, jer današnji put još može doći. */
function ulazi(L, kraj, drustvo, ziv) {
  const od = pomak(kraj, -(PROZOR - 1)), W = L.filter(x => x.d >= od && x.d <= kraj), set = new Set(L.map(x => x.d));
  let niz = 0;
  for (let k = set.has(kraj) || !ziv ? kraj : pomak(kraj, -1); set.has(k); k = pomak(k, -1)) niz++;
  let pitanja = 0, izPrve = 0, tocni = 0, munje = 0, voz = 0, km = 0;
  W.forEach(x => {
    km += Math.min(1200, x.km || 0);
    (x.res || []).forEach(r => {
      pitanja++;
      if (!r || !r.v) return;
      tocni++;
      if (!krivih(r)) izPrve++;
      if ((r.x || 0) > 1.2) munje++;
      voz += r.ist ? 7 : (VOZ[r.v] || 1);
    });
  });
  const d = drustvo || {};
  return { kraj, d28: W.length, niz, pitanja, izPrve, tocni, munje, vozilo: tocni ? voz / tocni : 0,
    kmProsjek: W.length ? km / W.length : 0, uzajamnih: d.uzajamnih || 0, zajedno: d.zajedno || 0 };
}
function izUlaza(u) {
  const p = {
    up: 0.5 * u.d28 / PROZOR + 0.5 * Math.min(u.niz, 50) / 50,
    zn: u.pitanja ? u.izPrve / u.pitanja : 0,
    da: Math.sqrt(kl(u.kmProsjek / 1200)),
    br: u.tocni ? u.munje / u.tocni : 0,
    ri: u.tocni ? (u.vozilo - 1) / 6 : 0,
    za: 0.5 * Math.min(u.uzajamnih, 5) / 5 + 0.5 * Math.min(u.zajedno, 30) / 30
  };
  const v = {}, okr = {}; let sirovo = 0;
  VRIJ.forEach(x => { v[x.k] = vr(p[x.k]); okr[x.k] = Math.round(v[x.k]); sirovo += x.t * v[x.k]; });
  const ovr = Math.round(sirovo);
  return { u, p, v, okr, sirovo, ovr, okvir: okvirZa(ovr, u.niz) };
}
const ocjena = (L, kraj, drustvo, ziv) => izUlaza(ulazi(L, kraj, drustvo, ziv));

/* Kartice tjedna: svaka nedjelja od rođenja kartice, najviše dvije godine unatrag. */
function tjedni(L, danas, drustvo, gotovDanas) {
  if (L.length < RODI) return [];
  const rod = L[RODI - 1].d, wd = new Date(ut(rod)).getUTCDay();
  let S = pomak(rod, (7 - wd) % 7);
  const najranije = pomak(danas, -7 * 104);
  while (S < najranije) S = pomak(S, 7);
  const out = [];
  for (; S < danas || (S === danas && gotovDanas); S = pomak(S, 7)) {
    const o = ocjena(L.filter(x => x.d <= S), S, drustvo, false), prije = out[out.length - 1];
    let okvir = o.okvir, zastita = false;
    if (prije && okvir < prije.okvir && !prije.zastita) { okvir = prije.okvir; zastita = true; }
    out.push({ d: S, tj: tjedanBroj(S), ovr: o.ovr, sirovo: o.sirovo, okr: o.okr, niz: o.u.niz, okvir, zastita });
  }
  return out;
}

/* Datum zadnje izdane kartice tjedna (bez računanja), za točkicu na gumbu: nedjelja ≤ danas, a današnja tek kad je put gotov. */
function zadnjaNedjelja(L, danas, gotovDanas) {
  L = (L || []).filter(x => x && x.d).map(x => x.d).sort();
  if (L.length < RODI) return null;
  const wd = new Date(ut(danas)).getUTCDay();
  let S = pomak(danas, -wd);
  if (wd === 0 && !gotovDanas) S = pomak(S, -7);
  const rod = L[RODI - 1], prva = pomak(rod, (7 - new Date(ut(rod)).getUTCDay()) % 7);
  return S >= prva ? S : null;
}

/* Što najbrže diže ocjenu: mali pomaci od današnjih ulaza, poredani po učinku. */
function savjeti(u, sirovo, danas, gotovDanas) {
  const doNedjelje = ((7 - new Date(ut(danas)).getUTCDay()) % 7) + (gotovDanas ? 0 : 1) || 7;
  const L = [];
  const isprobaj = (tekst, opis, f) => { const n = Object.assign({}, u); f(n); const d = izUlaza(n).sirovo - sirovo; if (d > 0.05) L.push({ tekst, opis, d }); };
  isprobaj(doNedjelje === 1 ? (gotovDanas ? 'Igraj i sutra' : 'Igraj danas') : `Igraj ${doNedjelje < 5 ? 'sva' : 'svih'} ${doNedjelje} dana do nedjelje`, `niz ${u.niz} → ${u.niz + doNedjelje}, upornost raste`, n => { n.niz += doNedjelje; n.d28 = Math.min(PROZOR, n.d28 + doNedjelje); });
  isprobaj('Jedan dan 8 od 8 iz prve', 'znanje raste', n => { n.izPrve += 8; n.pitanja += 8; });
  isprobaj('Pet odgovora s munjom', 'brzina raste', n => { n.munje = Math.min(n.tocni, n.munje + 5); });
  if (u.uzajamnih < 5) isprobaj(u.uzajamnih ? `${u.uzajamnih + 1}. uzajamni prijatelj` : 'Prvi uzajamni prijatelj', 'zajedništvo raste', n => { n.uzajamnih++; });
  if (u.zajedno < 30) isprobaj('Zajednička vatrica dulja za 3 dana', 'zajedništvo raste', n => { n.zajedno += 3; });
  return L.sort((a, b) => b.d - a.d).slice(0, 3);
}

/* Cijelo stanje kartice za profil. */
function stanje(L, danas, drustvo, gotovDanas) {
  L = (L || []).filter(x => x && x.d).slice().sort((a, b) => a.d.localeCompare(b.d));
  const uzivo = ocjena(L, danas, drustvo, true), T = tjedni(L, danas, drustvo, gotovDanas);
  const zadnja = T[T.length - 1] || null, prosla = T[T.length - 2] || null;
  const promjene = {};
  VRIJ.forEach(x => { promjene[x.k] = zadnja && prosla ? zadnja.okr[x.k] - prosla.okr[x.k] : 0; });
  const sad = zadnja ? zadnja.okvir : uzivo.okvir, sljedeci = OKVIRI[sad + 1] || null;
  return { rodjena: L.length >= RODI, doRodjenja: Math.max(0, RODI - L.length), uzivo, tjedni: T, zadnja, prosla, promjene,
    okvir: sad, sljedeci, savjeti: savjeti(uzivo.u, uzivo.sirovo, danas, gotovDanas), danas };
}

/* Brojke za statistiku (od početka). */
function brojke(L) {
  const b = { dani: L.length, km: 0, jeruzalem: 0, pitanja: 0, tocno: 0, izPrve: 0, drugi: 0, munje: 0, ist: 0, s: 0, sn: 0, najbrzi: null,
    voz: { walk: 0, donkey: 0, bike: 0, car: 0, moto: 0, heli: 0, jet: 0 }, dani7: [0, 0, 0, 0, 0, 0, 0], sati: [0, 0, 0, 0, 0, 0, 0, 0], satN: 0 };
  const GR = [7, 9, 12, 15, 18, 20, 22, 24];
  L.forEach(x => {
    b.km += x.km || 0; if ((x.km || 0) >= 1200) b.jeruzalem++;
    b.dani7[(new Date(ut(x.d)).getUTCDay() + 6) % 7]++;
    if (typeof x.sat === 'number') { b.sati[GR.findIndex(g => x.sat < g)]++; b.satN++; }
    (x.res || []).forEach(r => {
      b.pitanja++;
      if (!r || !r.v) return;
      b.tocno++; if (krivih(r)) b.drugi++; else b.izPrve++;
      if ((r.x || 0) > 1.2) b.munje++;
      if (r.ist) b.ist++;
      if (b.voz[r.v] != null) b.voz[r.v]++;
      if (typeof r.s === 'number' && r.s > 0) { b.s += r.s; b.sn++; if (b.najbrzi === null || r.s < b.najbrzi) b.najbrzi = r.s; }
    });
  });
  return b;
}

/* ===== CRTEŽI ===== (h: pomoćnici iz profil.js: esc, plamen, broj, datum, kratkiDatum, jd) */
const STR = '<svg width="20" height="18" viewBox="0 0 20 18" aria-hidden="true"><path d="M9 2L2 9l7 7M2 9h16" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
const KVACICA = '<svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true"><path d="M1.5 7l4.5 4.5L14.5 2" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
const LOKOT = '<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><rect x="2" y="7" width="10" height="8" rx="2" fill="currentColor"/><path d="M4.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const VELIKA = s => s.toUpperCase();
const delta = d => d > 0 ? `<i class="kt-gore">▲${d}</i>` : d < 0 ? `<i class="kt-dolje">▼${-d}</i>` : '<i class="kt-isto">=</i>';
const vrh = (naslov, pod, natrag, h) => `<div class="pf-pad pf-vrh"><button class="pf-ik" type="button" data-a="${natrag || 'natrag'}" aria-label="Natrag na karticu">${STR}</button>
  <div><h2 class="pf-ime" id="pT">${h.esc(naslov)}</h2>${pod ? `<p class="pf-pod">${h.esc(pod)}</p>` : ''}</div></div>`;
const naslov = (t, h) => `<h3 class="pf-h">${h.esc(t)}</h3>`;

/* Lice kartice. o: { ime, iz (izgled lika), poz (adresa slike mjesta), niz, gumb (okretanje) } */
function liceHTML(st, o, h) {
  if (!st.rodjena) {
    return `<div class="kt-kartica kt-nova-k"><span class="kt-unutra kt-rada"><b>?</b><span>Kartica se rađa nakon 3 dnevna puta.</span>
      <span>Još ${st.doRodjenja} ${h.jd(st.doRodjenja, 'put', 'puta', 'putova')}.</span></span></div>`;
  }
  const t = st.zadnja, ovr = t ? t.ovr : st.uzivo.ovr, okr = t ? t.okr : st.uzivo.okr, ok = OKVIRI[st.okvir];
  const vrijednosti = VRIJ.map(x => `<span class="kt-v"><b${okr[x.k] >= 80 ? ' class="hi"' : ''}>${okr[x.k]}${t && st.prosla ? delta(st.promjene[x.k]) : ''}</b><small>${VELIKA(x.ime)}</small></span>`).join('');
  const dno = t ? `Kartica tjedna ${t.tj} · ${h.datum(t.d)}` : 'Prva kartica tjedna stiže u nedjelju';
  const tag = o.gumb ? 'button' : 'div', atr = o.gumb ? ` type="button" data-a="okreni" aria-label="Okreni karticu: vrijednosti uživo"` : '';
  return `<${tag} class="kt-kartica kt-${ok.k}${o.animacija ? ' kt-dolazi' : ''}"${atr}><span class="kt-unutra">
    <span class="kt-slika${o.poz ? ' poz' : ''}"${o.poz ? ` style="--poz:url('${o.poz}')"` : ''}><span class="pav golem" data-iz="${h.esc(JSON.stringify(o.iz || {}))}"></span>
      <span class="kt-ocjena"><b>${ovr}</b><small>${VELIKA(ok.n)}</small></span>
      <span class="kt-niz">${h.plamen(o.niz > 0, 'kt-pl')}<b>${o.niz}</b></span></span>
    <span class="kt-ime">${h.esc(o.ime)}</span>
    <span class="kt-vrijednosti">${vrijednosti}</span>
    <span class="kt-dno">${h.esc(dno)}</span><span class="kt-sjaj" aria-hidden="true"></span></span></${tag}>`;
}
/* Poleđina: vrijednosti uživo i što je danas dodano. */
function nalicjeHTML(st, h, danasDan) {
  const z = st.uzivo, u = z.u, ok = OKVIRI[st.okvir];
  const red = (x, opis) => `<span class="kt-red"><span class="kt-red-t"><span>${h.esc(x.ime)} · ${h.esc(opis)}</span><b>${z.okr[x.k]}</b></span><span class="kt-traka"><i style="width:${pct(z.p[x.k])}%;background:${x.boja}"></i></span></span>`;
  const opisi = { up: `${u.d28} od 28 dana, niz ${u.niz}`, zn: `${pct(z.p.zn)} % iz prve`, da: `prosjek ${h.broj(Math.round(u.kmProsjek))} km`,
    br: `${pct(z.p.br)} % s munjom`, ri: `vozilo ${zarez(u.vozilo || 1)} od 7`, za: `${u.uzajamnih} ${h.jd(u.uzajamnih, 'prijatelj', 'prijatelja', 'prijatelja')}, ${u.zajedno} ${h.jd(u.zajedno, 'dan', 'dana', 'dana')}` };
  let dodao = '';
  if (danasDan && Array.isArray(danasDan.res)) {
    const R = danasDan.res, prve = R.filter(r => r && r.v && !krivih(r)).length, mu = R.filter(r => r && r.v && (r.x || 0) > 1.2).length;
    dodao = `<span class="kt-mali-n">Današnji put je dodao</span><span class="kt-tri"><span><b>${prve}/${R.length}</b><small>iz prve</small></span><span><b>${mu}</b><small>${h.jd(mu, 'munja', 'munje', 'munja')}</small></span><span><b>${h.broj(danasDan.km || 0)}</b><small>km</small></span></span>`;
  }
  return `<button class="kt-kartica kt-${ok.k} kt-okrenuta" type="button" data-a="okreni" aria-label="Okreni karticu na lice"><span class="kt-unutra kt-nalicje">
    <span class="kt-red-t kt-nasl"><b>Vrijednosti uživo</b><small>zadnjih 28 dana</small></span>
    ${VRIJ.map(x => red(x, opisi[x.k])).join('')}${dodao}
    <span class="kt-uzivo">Danas uživo <b>${zarez(z.sirovo)}</b>. ${st.zadnja ? 'Nova kartica tjedna stiže u nedjelju.' : 'Prva kartica tjedna stiže u nedjelju.'}</span></span></button>`;
}
/* Što fali do sljedećeg okvira. */
function sljedeciHTML(st, h) {
  if (!st.rodjena) return '';
  const s = st.sljedeci, z = st.uzivo;
  if (!s) return `<div class="kt-blok kt-svjetlo-b"><div class="kt-bl-vrh"><span class="kt-mini kt-svjetlo" aria-hidden="true"></span><div><b class="kt-bn">Svjetlosna kartica</b><span>Najviši okvir. Drži niz i ocjenu 90, pa ostaje.</span></div><button class="pf-link" type="button" data-a="kt-napredak">Napredak ›</button></div></div>`;
  const tr = (t, d, a, b, boja) => `<div class="kt-uvjet"><div><span>${t}</span><b style="color:${boja}">${d}</b></div><span class="kt-traka"><i style="width:${Math.round(Math.min(1, a / b) * 100)}%;background:${boja}"></i></span></div>`;
  const fali = Math.max(0, s.od - z.ovr);
  return `<div class="kt-blok kt-${s.k}-b"><div class="kt-bl-vrh"><span class="kt-mini kt-${s.k}" aria-hidden="true"></span><div><b class="kt-bn">Do ${h.esc(s.n.replace(/a$/, 'e'))} kartice</b><span>${s.niz ? 'trebaju oba uvjeta' : 'ocjena u nedjelju odlučuje'}</span></div><button class="pf-link" type="button" data-a="kt-napredak">Napredak ›</button></div>
    ${tr(`Ocjena ${s.od}`, fali ? `${z.ovr} · još ${fali}` : `${z.ovr} · ima`, z.ovr - 40, s.od - 40, '#9fd0ee')}
    ${s.niz ? tr(`Niz od ${s.niz} dana`, z.u.niz >= s.niz ? `${z.u.niz} · ima` : `${z.u.niz} · još ${s.niz - z.u.niz}`, z.u.niz, s.niz, '#ffb453') : ''}</div>`;
}
/* Kako se računa: ukupna ocjena, ljestvica i šest vrijednosti s tvojim brojkama. */
function racunHTML(st, h) {
  const z = st.uzivo, u = z.u;
  const doprinos = VRIJ.map(x => `<div class="kt-dop"><span><i style="background:${x.boja}"></i>${x.ime} ${z.okr[x.k]}</span><b>${zarez(x.t * z.v[x.k])}</b></div>`).join('');
  const K = [
    { k: 'up', pod: 'vjernost putu', f: 'Pola: dani odigrani u zadnjih 28.<br>Pola: niz zaredom, puno je 50 dana.', t: `${u.d28} od 28 dana · niz ${u.niz} od 50`, kr: 'igraj svaki dan. Svaki dan niza dodaje oko pola boda, sve do 50 dana.' },
    { k: 'zn', pod: 'točno iz prve', f: 'Točni odgovori iz prve od svih pitanja.', t: `${u.izPrve} od ${u.pitanja} pitanja`, kr: 'razmisli prije prvog odgovora. Drugi pokušaj ne kvari znanje, samo ga ne diže.' },
    { k: 'da', pod: 'koliko daleko stigneš', f: 'Prosjek km po danu prema 1.200 km do Jeruzalema. Uzima se korijen, pa prvi kilometri brže dižu broj.', t: `prosjek ${h.broj(Math.round(u.kmProsjek))} km`, kr: 'točni i rjeđi odgovori daju brža vozila, a brža vozila više kilometara.' },
    { k: 'br', pod: 'odgovori s munjom', f: 'Koliko točnih odgovora ima bonus za brzinu (munja).', t: `${u.munje} od ${u.tocni} točnih`, kr: 'odgovori u prvih nekoliko sekundi. Pogrešan brzi odgovor ne oduzima ništa.' },
    { k: 'ri', pod: 'vozila tvojih odgovora', f: 'Prosječno vozilo točnih odgovora: hodanje 1, magarac 2, bicikl 3, auto 4, motor 5, helikopter 6, mlažnjak 7.', t: `prosjek vozila ${zarez(u.vozilo || 1)}`, kr: 'odgovori kojih se drugi ne sjete. Istraživač vrijedi kao mlažnjak.' },
    { k: 'za', pod: 'put s drugima', f: 'Pola: uzajamni prijatelji, puno je 5.<br>Pola: najdulja zajednička vatrica, puno je 30 dana.', t: `${u.uzajamnih} ${h.jd(u.uzajamnih, 'prijatelj', 'prijatelja', 'prijatelja')} · zajednička vatrica ${u.zajedno} ${h.jd(u.zajedno, 'dan', 'dana', 'dana')}`, kr: 'igraš sam? Zajedništvo nosi samo 10 % ocjene, pa zlatna kartica ostaje na dohvat.' }];
  const kart = K.map(c => { const x = VRIJ.find(y => y.k === c.k); return `<div class="kt-ak"><div class="kt-ak-vrh"><span class="kt-av" style="color:${x.boja}">${z.okr[x.k]}</span><div><b class="kt-bn">${x.ime}</b><span>${c.pod}</span></div><span class="kt-tez">${Math.round(x.t * 100)} % ocjene</span></div>
    <p class="kt-fx">${c.f}</p><p class="kt-tv"><b>Tvoje:</b> ${h.esc(c.t)} → udio ${pct(z.p[c.k])} %</p><span class="kt-traka"><i style="width:${pct(z.p[c.k])}%;background:${x.boja}"></i></span>
    <p class="kt-ti">Kako raste: ${c.kr}</p></div>`; }).join('');
  const tr = VRIJ.map(x => `<span style="width:${x.t * 100}%;background:${x.boja}">${Math.round(x.t * 100)}${x.t >= 0.2 ? ' %' : ''}</span>`).join('');
  const ok = OKVIRI[z.okvir];
  return vrh('Kako se računa kartica', '', 'natrag', h) + `<div class="pf-pad kt-uvod"><p>Kartica ima šest vrijednosti od 40 do 99. Sve se računaju iz <b>zadnjih 28 dana</b>: rastu kad igraš, a kad staneš, padaju polako.</p></div>
  <section class="pf-sek"><div class="kt-ak"><div class="kt-ak-vrh"><span class="kt-mini kt-${ok.k} kt-mini-br" aria-hidden="true"><b>${z.ovr}</b></span><div><b class="kt-bn">Ukupna ocjena</b><span>Zbroj šest vrijednosti, svaka sa svojom težinom. Najviše vrijede upornost i znanje.</span></div></div>
    <div class="kt-tezine" role="img" aria-label="Težine: upornost 25, znanje 25, daljina 15, brzina 15, rijetkost 10, zajedništvo 10 posto">${tr}</div>
    <div class="kt-dopr">${doprinos}</div><div class="kt-zbroj"><span>Zbroj</span><span>${zarez(z.sirovo)} → <b>${z.ovr}</b></span></div></div></section>
  <section class="pf-sek">${naslov('Od udjela do broja', h)}<p class="kt-p">Svaka vrijednost je <b>40 + 59 × tvoj udio</b>. Udio je od 0 do 100 %, pa nitko ne pada ispod 40, a 99 je savršen mjesec.</p>
    <div class="kt-ljestvica" aria-hidden="true"><span class="kt-bronca"></span><span class="kt-srebro"></span><span class="kt-zlato"></span><span class="kt-svjetlo"></span></div>
    <div class="kt-lj-br" aria-hidden="true"><span>40</span><span style="left:42.4%">65</span><span style="left:67.8%">80</span><span style="left:84.7%">90</span><span style="right:0;left:auto">99</span></div>
    <div class="kt-lj-ok"><span>Brončana</span><span>Srebrna</span><span>Zlatna</span><span>Svjetlosna</span></div></section>
  <section class="pf-sek">${naslov('Šest vrijednosti', h)}<div class="kt-stupac">${kart}</div></section>
  <section class="pf-sek"><div class="kt-pravila"><b class="kt-bn">Pravila</b><ul>
    <li>Vrijednosti se osvježe svaki dan, nakon dnevnog puta.</li>
    <li>Nova kartica tjedna i okvir dolaze u nedjelju, kad je put gotov.</li>
    <li>Kartica se rađa nakon 3 dnevna puta.</li>
    <li>Vježba i liga ne mijenjaju karticu, samo dnevni put.</li>
    <li>Sveci u albumu nisu u ocjeni: dio slagalice dolazi svaki dan, pa bi samo ponovio upornost.</li></ul>
    <p>Kartica ne govori tko je bolji vjernik. Pokazuje samo kako ide tvoj put.</p></div></section>`;
}
/* Napredak: okviri, ocjena kroz tjedne, promjene, savjeti, pravila i zbirka kartica tjedna. */
function napredakHTML(st, h) {
  const T = st.tjedni, z = st.uzivo;
  const ljestve = OKVIRI.map((o, i) => {
    const ja = i === st.okvir, prosao = i < st.okvir;
    return `<div class="kt-lj${ja ? ' ja' : ''}"><span class="kt-mini kt-${o.k}${i > st.okvir ? ' kt-zaklj' : ''}">${ja ? `<em>ti · ${st.zadnja ? st.zadnja.ovr : z.ovr}</em>` : ''}<b>${o.od}</b><small>${o.niz ? `+ niz ${o.niz}` : `do ${o.do}`}</small>${prosao ? KVACICA : i > st.okvir ? LOKOT : ''}</span><b>${o.n}</b></div>`;
  }).join('');
  let graf = '<p class="kt-p">Graf se pojavi nakon prve kartice tjedna.</p>';
  const G = T.slice(-12);
  if (G.length) {
    const lo = Math.min(50, ...G.map(t => t.ovr)) - 2, hi = 99, Y = v => 180 * (hi - v) / (hi - lo), X = i => G.length > 1 ? 12 + i * (276 / (G.length - 1)) : 150;
    const pas = (a, b, c) => `<rect x="0" y="${Y(b).toFixed(1)}" width="300" height="${(Y(a) - Y(b)).toFixed(1)}" fill="${c}"/>`;
    const tocke = G.map((t, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(t.ovr).toFixed(1)}" r="${i === G.length - 1 ? 6 : 3.5}" class="${i === G.length - 1 ? 'kt-g-zad' : 'kt-g-t'}${t.zastita ? ' kt-g-zas' : ''}"><title>Tjedan ${t.tj}: ${t.ovr}${t.zastita ? ', zaštita okvira' : ''}</title></circle>`).join('');
    const opis = 'Ocjena po tjednima: ' + G.map(t => `tjedan ${t.tj} ${t.ovr}`).join(', ');
    graf = `<div class="pf-kut kt-graf"><svg viewBox="0 0 300 180" preserveAspectRatio="none" role="img" aria-label="${h.esc(opis)}">
      ${pas(lo, 65, '#f3dcc7')}${pas(65, 80, '#e6e8ef')}${pas(80, 90, '#fbe6b5')}${pas(90, hi, '#dceefa')}
      <polyline points="${G.map((t, i) => `${X(i).toFixed(1)},${Y(t.ovr).toFixed(1)}`).join(' ')}" fill="none" stroke="#1f2740" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${tocke}</svg>
      <div class="kt-okv-traka">${G.map(t => `<span class="kt-${OKVIRI[t.okvir].k}${t.zastita ? ' kt-zastita' : ''}" title="Tjedan ${t.tj}: ${OKVIRI[t.okvir].n}${t.zastita ? ' (zaštita)' : ''}"></span>`).join('')}</div>
      <div class="kt-g-dat"><span>${h.kratkiDatum(G[0].d)}</span><span>${h.kratkiDatum(G[G.length - 1].d)}</span></div>
      <p class="kt-p kt-tamno">Traka ispod je okvir svakog tjedna. Isprekidano: zaštita okvira, ocjena je pala ispod praga, ali okvir je ostao još tjedan dana.</p></div>`;
  }
  let tjedan = '';
  if (st.zadnja && st.prosla) {
    const redovi = VRIJ.map(x => { const d = st.promjene[x.k], w = Math.min(50, Math.abs(d) * 5); return `<div class="kt-dr"><span>${x.ime}</span><span class="kt-os">${d ? `<i style="${d > 0 ? 'left' : 'right'}:50%;width:${w}%;background:${d > 0 ? '#3f6b4a' : '#a1461a'}"></i>` : ''}</span><b class="${d > 0 ? 'kt-gore' : d < 0 ? 'kt-dolje' : ''}">${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}</b></div>`; }).join('');
    const naj = VRIJ.slice().sort((a, b) => b.t * st.promjene[b.k] - a.t * st.promjene[a.k])[0];
    tjedan = `<section class="pf-sek">${naslov(`Tjedan ${st.zadnja.tj}: ${st.prosla.ovr} → ${st.zadnja.ovr}`, h)}<div class="pf-kut kt-svijetlo">${redovi}
      ${st.promjene[naj.k] > 0 ? `<p class="kt-p kt-tamno">Najviše je dala <b>${naj.ime.toLowerCase()}</b> (+${zarez(naj.t * st.promjene[naj.k])} ocjene).</p>` : ''}</div></section>`;
  }
  const cilj = z.ovr + 1;
  const sav = st.savjeti.length ? `<section class="pf-sek">${naslov('Što najviše diže ocjenu', h)}<div class="kt-stupac">${st.savjeti.map((s, i) => `<div class="kt-sav"><span class="kt-sav-n">${i + 1}</span><span><b>${h.esc(s.tekst)}</b><small>${h.esc(s.opis)}</small></span><b class="kt-gore">+${zarez(s.d)}</b></div>`).join('')}</div>
    <p class="kt-p">Danas uživo ${zarez(z.sirovo)}, to je ocjena ${z.ovr}. Ocjena se zaokružuje, pa ${cilj} počinje od ${zarez(cilj - 0.5)}.</p></section>` : '';
  const zb = T.slice(-5).map(t => `<div class="kt-mk kt-${OKVIRI[t.okvir].k}${t.zastita ? ' kt-zastita' : ''}"><b>${t.ovr}</b><small>tj. ${t.tj}</small></div>`).join('');
  return vrh('Napredak kartice', '', 'natrag', h) + `<section class="pf-sek"><div class="kt-ljestve">${ljestve}</div></section>
  <section class="pf-sek">${naslov('Ocjena kroz tjedne', h)}${graf}</section>${tjedan}${sav}
  <section class="pf-sek">${naslov('Kako kartica raste', h)}<ol class="kt-koraci">
    <li><b>Svaki dan</b> nakon puta vrijednosti se osvježe. Na poleđini kartice vidiš ih uživo.</li>
    <li><b>U nedjelju</b>, kad je put gotov, stiže nova kartica tjedna s ocjenom i okvirom. Stara ide u zbirku.</li>
    <li><b>Zaštita okvira</b>: jedan slabiji tjedan ne skida okvir. Skida ga tek drugi tjedan zaredom ispod praga.</li>
    <li><b>Pauza</b> ne briše ništa. Računa se zadnjih 28 dana, a ocjena nikad ne pada ispod 40. Prekid niza ipak odmah spusti upornost.</li>
    <li><b>Svjetlosna</b> traži i ocjenu 90 i niz od 30 dana.</li></ol></section>
  ${T.length ? `<section class="pf-sek">${naslov(`Zbirka kartica tjedna · ${T.length}`, h)}<div class="kt-zbirka">${zb}<div class="kt-mk kt-ceka"><b>?</b><small>nedjelja</small></div></div></section>` : ''}`;
}
/* Statistika od početka. G: grafHTML i rekordiHTML iz profil.js. */
function statistikaHTML(L, s, h, G) {
  const b = brojke(L), sv = Object.keys(b.voz).map(k => ({ k, n: b.voz[k] })), maxV = Math.max(1, ...sv.map(x => x.n));
  const naj = sv.slice().sort((a, b2) => b2.n - a.n)[0];
  const pr = n => b.pitanja ? Math.round(n / b.pitanja * 100) : 0;
  const t9 = (n, t) => `<div class="kt-br"><b>${n}</b><span>${t}</span></div>`;
  const st = s.najdalje.km && window.Postignuca ? Postignuca.postajaZa(s.najdalje.km) : null, zem = window.Postignuca ? Postignuca.zemlje(s.najdalje.km) : null;
  const D7 = ['Po', 'Ut', 'Sr', 'Če', 'Pe', 'Su', 'Ne'], maxD = Math.max(1, ...b.dani7);
  const SATI = ['do 7', '7–9', '9–12', '12–15', '15–18', '18–20', '20–22', '22+'], maxS = Math.max(1, ...b.sati);
  const najD = b.dani7.indexOf(Math.min(...b.dani7));
  return vrh('Statistika', s.prvi ? `na putu od ${h.datum(s.prvi)}` : '', 'natrag', h) + `
  ${G.pregled || ''}
  <section class="pf-sek">${naslov('Put', h)}<div class="pf-kut kt-svijetlo kt-mreza3">
    ${t9(b.dani, h.jd(b.dani, 'vatrica', 'vatrice', 'vatrica'))}${t9(s.najdulji.n, 'najdulji niz')}${t9(h.broj(b.dani ? Math.round(s.ukupno / b.dani) : 0), 'km prosjek')}
    ${t9(h.broj(s.najdalje.km), `najdalje${st ? ' · ' + h.esc(st.n) : ''}`)}${zem ? t9(`${zem.vidjene.length} / ${zem.ukupno}`, 'zemalja') : ''}${t9(b.jeruzalem, 'Jeruzalem u danu')}</div></section>
  <section class="pf-sek">${naslov('Odgovori', h)}<div class="pf-kut kt-svijetlo">
    <div class="kt-red-t"><b>${b.pitanja} ${h.jd(b.pitanja, 'pitanje', 'pitanja', 'pitanja')}</b><small>točno ${b.tocno} · ${pr(b.tocno)} %</small></div>
    <div class="kt-slozena" role="img" aria-label="Iz prve ${pr(b.izPrve)} posto, drugi pokušaj ${pr(b.drugi)} posto, promašeno ${pr(b.pitanja - b.tocno)} posto"><i style="width:${pr(b.izPrve)}%;background:#1f2740"></i><i style="width:${pr(b.drugi)}%;background:#9fd0ee"></i><i style="flex:1;background:#e3d6b3"></i></div>
    <div class="kt-leg"><span><i style="background:#1f2740"></i>iz prve ${pr(b.izPrve)} %</span><span><i style="background:#9fd0ee"></i>2. pokušaj ${pr(b.drugi)} %</span><span><i style="background:#e3d6b3"></i>promašeno ${pr(b.pitanja - b.tocno)} %</span></div>
    <div class="kt-tri kt-tri-sv">${`<span><b>${b.munje}</b><small>${h.jd(b.munje, 'munja', 'munje', 'munja')}</small></span>`}${b.sn ? `<span><b>${zarez(b.s / b.sn)} s</b><small>prosječni odgovor</small></span><span><b>${zarez(b.najbrzi)} s</b><small>najbrži</small></span>` : `<span><b>${b.ist}</b><small>${h.jd(b.ist, 'istraživanje', 'istraživanja', 'istraživanja')}</small></span>`}</div></div></section>
  <section class="pf-sek">${naslov('Vozila', h)}<div class="pf-kut kt-svijetlo">
    <div class="kt-stupci" role="img" aria-label="${h.esc(sv.map(x => `${VOZ_IME[x.k]} ${x.n}`).join(', '))}">${sv.map(x => `<div><span>${x.n}</span><i style="height:${Math.round(x.n / maxV * 76)}px;background:${VOZ_BOJA[x.k]}"></i></div>`).join('')}</div>
    <div class="kt-stupci-n">${sv.map(x => `<span>${x.k === 'heli' ? 'Heli' : VOZ_IME[x.k]}</span>`).join('')}</div>
    ${b.tocno ? `<p class="kt-p kt-tamno">Najviše voziš: <b>${VOZ_IME[naj.k].toLowerCase()}</b>. Mlažnjak ${b.voz.jet} ${h.jd(b.voz.jet, 'put', 'puta', 'puta')}${b.ist ? `, istraživač ${b.ist} ${h.jd(b.ist, 'put', 'puta', 'puta')}` : ''}.</p>` : ''}</div></section>
  ${G.graf}${G.rekordi}
  <section class="pf-sek">${naslov('Kada putuješ', h)}<div class="pf-kut kt-svijetlo">
    <div class="kt-stupci kt-dani7">${b.dani7.map((n, i) => `<div><span>${n}</span><i style="height:${Math.round(n / maxD * 44)}px"></i></div>`).join('')}</div>
    <div class="kt-stupci-n">${D7.map(d => `<span>${d}</span>`).join('')}</div>
    ${b.dani && b.dani7[najD] < maxD ? `<p class="kt-p kt-tamno">Najrjeđe putuješ ${['ponedjeljkom', 'utorkom', 'srijedom', 'četvrtkom', 'petkom', 'subotom', 'nedjeljom'][najD]}.</p>` : ''}
    ${b.satN ? `<div class="kt-stupci kt-sati">${b.sati.map(n => `<div><i style="height:${Math.round(n / maxS * 44)}px"></i></div>`).join('')}</div><div class="kt-stupci-n kt-sati-n">${SATI.map(x => `<span>${x}</span>`).join('')}</div>
    <p class="kt-p kt-tamno"><b>Rani hodočasnik</b> ${s.rani} ${h.jd(s.rani, 'put', 'puta', 'puta')} · <b>Bdjenje</b> ${s.bdjenje} ${h.jd(s.bdjenje, 'put', 'puta', 'puta')}</p>` : ''}</div></section>`;
}
/* Nova kartica tjedna (nedjeljno slavlje). */
function novaHTML(st, o, h) {
  const t = st.zadnja, p = st.prosla, ok = OKVIRI[t.okvir], st2 = p ? OKVIRI[p.okvir] : null, d = p ? t.ovr - p.ovr : 0;
  const prvi = st2 && t.okvir > p.okvir && !st.tjedni.slice(0, -1).some(x => x.okvir >= t.okvir);
  const poruka = !p ? 'Tvoja prva kartica tjedna!' : t.okvir > p.okvir ? (prvi ? `Tvoja prva ${ok.n.toLowerCase()} kartica!` : `Opet ${ok.n.toLowerCase()} kartica!`)
    : d > 0 ? 'Kartica je narasla ovaj tjedan.' : d < 0 ? (t.zastita ? 'Ocjena je pala, ali zaštita čuva okvir još tjedan dana.' : 'Ovaj tjedan malo slabije. Sljedeći je novi početak.') : 'Kartica je ostala ista.';
  const ned = new Date(ut(t.d)).getUTCDay() === 0 ? 'Nedjelja' : '';
  return `<div class="pf-pad kt-nova-vrh"><p class="kt-nadn">${ned ? ned + ', ' : ''}${h.esc(h.datum(t.d))}</p><h2 class="pf-ime kt-nova-n" id="pT">Nova kartica tjedna</h2></div>
  <div class="kt-scena kt-scena-nova"><span class="kt-zrake" aria-hidden="true"></span>
    ${p ? `<div class="kt-stara kt-${st2.k}" role="img" aria-label="Prošla kartica: ${st2.n.toLowerCase()}, ${p.ovr}"><b>${p.ovr}</b><small>${VELIKA(st2.n)}</small></div>` : ''}
    ${liceHTML(st, Object.assign({}, o, { animacija: true }), h)}</div>
  <div class="pf-pad"><div class="kt-cipe">${st2 && st2.k !== ok.k ? `<span class="kt-cipa">${st2.n} → ${ok.n}</span>` : `<span class="kt-cipa">${ok.n}</span>`}${p ? `<span class="kt-cipa kt-cipa-d">${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}</span>` : ''}</div>
    <p class="kt-nova-p">${h.esc(poruka)}</p>
    ${p ? `<div class="kt-delte">${VRIJ.map(x => { const dd = st.promjene[x.k]; return `<span><b class="${dd > 0 ? 'kt-gore' : dd < 0 ? 'kt-dolje' : ''}">${dd > 0 ? '+' : dd < 0 ? '−' : ''}${Math.abs(dd)}</b><small>${x.ime.toLowerCase()}</small></span>`; }).join('')}</div>` : ''}
    ${p ? `<p class="kt-p kt-sredina">Kartica tjedna ${p.tj} spremljena je u zbirku.</p>` : ''}
    <div class="kt-dijeli"><div class="kt-red-t"><b class="kt-bn">Podijeli karticu</b></div>
      <div class="kt-tri-g"><button class="btn" type="button" data-a="kartica-wa">WhatsApp</button><button class="btn gold" type="button" data-a="kartica-dijeli">Podijeli</button><button class="btn" type="button" data-a="kartica-kopiraj">Kopiraj</button></div>
      <div class="kt-izazov"><span class="kt-mini kt-${ok.k} kt-mini-br" aria-hidden="true"><b>${t.ovr}</b></span><p><b>Pošalji kao izazov.</b> Prijatelj vidi tvoju ${h.esc(ok.n.toLowerCase())} ${t.ovr} i kreće na put da je stigne.</p><button class="btn line mali" type="button" data-a="kartica-izazov">Izazovi</button></div></div>
    <button class="btn kt-dalje" type="button" data-a="natrag">Dalje</button></div>`;
}
/* Tekst za dijeljenje. */
function tekst(st, izazov) {
  const t = st.zadnja, z = st.uzivo, ovr = t ? t.ovr : z.ovr, okr = t ? t.okr : z.okr, ok = OKVIRI[st.okvir];
  const v = VRIJ.map(x => `${x.ime} ${okr[x.k]}`).join(' · ');
  return izazov ? `Izazivam te: stigni moju ${ok.n.toLowerCase()} karticu ${ovr} na Hodočasniku, dnevnom kvizu o katoličkoj vjeri!`
    : `Moja kartica hodočasnika: ${ovr} · ${ok.n.toLowerCase()}${t ? ` (tjedan ${t.tj})` : ''}.\n${v}\nHodočasnik, dnevni kviz o katoličkoj vjeri`;
}

window.Kartica = { stanje, ocjena, tjedni, zadnjaNedjelja, brojke, okvirZa, OKVIRI, VRIJ, liceHTML, nalicjeHTML, sljedeciHTML, racunHTML, napredakHTML, statistikaHTML, novaHTML, tekst };
})();
