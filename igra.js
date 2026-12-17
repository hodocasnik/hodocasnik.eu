/* Hodočasnik: tijek igre. Pitanja dolaze s poslužitelja (veza.js), jedno po jedno, a on i presuđuje, mjeri vrijeme i računa kilometre:
   preglednik ne zna odgovore kategorije dok je igrač ne završi. Bez veze nema dnevnog puta, ali se može vježbati na kategorijama
   koje su već bile dnevni put (javna banka data/kategorije.json); tada presuđuje isti motor.js u pregledniku.
   Pikselna scena (scena.js) crta put i vozila; ovdje se pita, ocjenjuje i javlja sceni što da animira. */
{
const M = window.Motor, SCN = window.Scena;
const START = '2026-11-29';           // prvi dnevni put: 1. nedjelja došašća
const N = 8, SECS = 33, GOAL = SCN.GOAL, ST = SCN.ST;
// bonus za brzinu po uzoru na Dokle (25 s: do 5 s ×1,3, do 12 s ×1,15, preko 20 s ×0,9), razmjerno preračunat na 33 s
const BONUS = s => s <= 7 ? 1.3 : s <= 16 ? 1.15 : s > 26 ? .9 : 1;
const XL = x => String(x).replace('.', ',');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Rijetkost odgovora određuje vozilo. Banka pitanja zasad ima 4 razine (1 najčešći, 4 najrjeđi).
   Kategorija s "razine": 7 koristi svih sedam vozila. */
const MAP4 = [null, 'walk', 'bike', 'moto', 'heli'], MAP7 = [null, 'walk', 'donkey', 'bike', 'car', 'moto', 'heli', 'jet'];
const ORDER = MAP7.slice(1);
const T = Object.fromEntries(SCN.TIERS.map(t => [t.v, t]));
const NAME = { walk: 'Hodanje', donkey: 'Magarac', bike: 'Bicikl za dvoje', car: 'Auto', moto: 'Motor', heli: 'Helikopter', jet: 'Mlažnjak' };
const RAR = { walk: 'Čest odgovor', donkey: 'Prilično čest odgovor', bike: 'Dobar odgovor', car: 'Neobičan odgovor', moto: 'Rijedak odgovor!', heli: 'Vrlo rijedak odgovor!', jet: 'Najrjeđi odgovor!' };
const EMO = { walk: '🚶', donkey: '🐴', bike: '🚲', car: '🚗', moto: '🏍️', heli: '🚁', jet: '✈️' };
const vOf = (c, t) => t ? (c.razine === 7 ? MAP7 : MAP4)[t] || null : null;
const kmOf = v => v ? T[v].km : 0;

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const DAYS = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 150) : ms));

/* Datum igre: današnji, ili zadan u adresi kao #dan-2026-11-29 (za pregled). */
const hashDay = (location.hash.match(/^#dan-(\d{4}-\d{2}-\d{2})$/) || [])[1];
const today = hashDay ? new Date(hashDay + 'T12:00:00') : new Date();
const dKey = keyOf(today);
const preview = !!hashDay;
const dayNo = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - new Date(2026, 10, 29)) / 864e5) + 1;
const dLabel = `${DAYS[today.getDay()]}, ${today.getDate()}. ${today.getMonth() + 1}. ${today.getFullYear()}.`;
const beforeStart = dKey < START;
let SRC = 'datoteke';                 // 'baza' ili 'datoteke' (pregled i vježba bez veze)
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const SKEY = 'hodocasnik2:' + dKey + (preview ? ':pregled' : '');
/* Odmah, prije čekanja baze: današnji napredak spremljen u pregledniku. Scena (i gornja traka preko
   SCN.onFrame) odmah stoji na pravom kilometru, pa ne kreće iz Rima i ne skače kad stignu podaci. */
{ const sv = store.get(SKEY); if (sv && sv.km > 0) SCN.reset(Math.min(GOAL, sv.km)); }
/* Ekran za učitavanje (index.html) nestaje tek kad je igra iscrtana u konačnom stanju. */
const pokazi = () => requestAnimationFrame(() => requestAnimationFrame(() => { const u = $('#ucitavanje'); if (u) u.classList.add('gotovo'); kasnije(); }));
/* Skripte koje trebaju tek kasnije (popis window.KASNIJE u index.html: album, slavlje na kraju dana, karta puta) ne čekaju se
   na otvaranju, nego se učitaju čim je igra spremna. Tko ih treba (karta na kraju dana), pričeka ih s kasnijeGotovo().
   Na sporom mobitelu igra se tako prije otvori. Ako se koja ne učita, igra radi i bez nje, kao i prije. */
let KASNIJE_P = null;
function kasnije() {
  if (KASNIJE_P) return KASNIJE_P;
  const L = Array.isArray(window.KASNIJE) ? window.KASNIJE : [];
  const jedna = src => new Promise(res => { const sk = document.createElement('script'); sk.src = src; sk.async = false; sk.onload = sk.onerror = () => res(); document.body.appendChild(sk); });
  KASNIJE_P = Promise.all(L.map(jedna)).then(() => {
    // album na stranici s rezultatom (ako je već nacrtana bez njega) i priprema karte u pozadini
    if (window.Album && S && S.phase === 'end' && $('#albumKraj') && !$('#albumKraj').childElementCount) Album.kraj($('#albumKraj'), S.mode === 'daily' && !preview, dKey);
  });
  return KASNIJE_P;
}
const kasnijeGotovo = () => Promise.race([kasnije(), new Promise(r => setTimeout(r, 15000))]);
/* Oznaka igre iz stare inačice: dan započet njome poslužitelj nastavlja tamo gdje je igrač stao. */
const staraIgra = () => { const v = store.get('hodocasnik2:igra:' + dKey); return typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : null; };

let CATS = [], byId = {}, HUM = null, USED = new Set(['walk', 'bike', 'moto', 'heli']);
let S = { mode: 'daily', phase: 'start', cats: [], i: 0, res: [], km: 0 };
let timer = null, tStart = 0, tries = [], tryS = [], hurried = false, rideP = null, fbJoke = '', rush = false;
let kutija = false;   // rezultat pitanja: kutijica s odgovorom stiže tek nakon vožnje (kao u Dokle?)
const SALE_KEY = 'hodocasnik2:sale:' + dKey;   // šale dnevnog puta koje su se danas već pojavile, i nakon osvježavanja stranice
let seen = new Set(store.get(SALE_KEY) || []);  // šale i vozila koji su se danas već pojavili
try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('hodocasnik2:sale:') && k !== SALE_KEY) localStorage.removeItem(k); } } catch (e) { }

const stationAt = km => SCN.stationAt(km) || ST[0];
const nextSt = km => SCN.nextStation(km);
const SUP = n => String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
const attempts = r => r ? (r.tries ? r.tries.length : 0) + (r.v ? 1 : 0) : 0;
const thumb = (v, z = 1) => { const c = SCN.thumb(v, true, z); c.setAttribute('aria-hidden', 'true'); return c; };

/* ===== ŠALE: svaka se u danu pojavi najviše jednom ===== */
const bags = {};
function joke(kind, ok) {
  const L = (HUM && HUM[kind]) || [], key = kind + (ok ? '+' : '');
  if (!bags[key]) bags[key] = M.shuffle(ok ? L.filter(ok) : L, M.rng(M.seedOf(dKey + key)));
  while (bags[key].length) {
    const j = bags[key].pop(); if (seen.has(j)) continue;
    seen.add(j); if (S.mode === 'daily') store.set(SALE_KEY, [...(store.get(SALE_KEY) || []), j].slice(-60));
    return j;
  }
  return '';
}
const once = (id, text) => { if (!text || seen.has(id)) return ''; seen.add(id); return text; };
/* Šale uz put: kad vožnja prođe pokraj nečega što se vidi u sceni. */
const ROADSIDE = [[152, 'ribic'], [194, 'galeb'], [976, 'more'], [1066, 'more'], [1155, 'jafa'], [1171, 'ribic']];
function roadJoke(from, to) {
  for (const [km, id] of ROADSIDE) if (km > from && km <= to) {
    const t = id === 'more' ? HUM && HUM.vozilo && HUM.vozilo.more && HUM.vozilo.more[0] : HUM && HUM.usput && HUM.usput[id];
    const j = once('u:' + id, t); if (j) return j;
  }
  return '';
}
const rod = t => window.Ormar && Ormar.rod ? Ormar.rod(t) : t;   // muški ili ženski oblik prema liku iz ormara
const jokeHTML = j => j ? `<p class="joke">${esc(rod(j))}</p>` : '';
/* ===== GLASOVI ISUSA I GOSPE (glas.js) =====
   Čuju se u dnevnom putu (i u probi u artefaktu): na početku puta, kad stigne kutijica s rezultatom i u vježbi kad igrač dugo
   razmišlja. Natpis rečenice ide u karticu, umjesto šale. glasN pamti natpise trenutka (kad: 'cd', 'fb3', 'q3'). */
const glasOK = () => !!window.Glas && !preview && (S.mode === 'daily' || !!window.GLAS_PROBA);
let glasN = { kad: '', L: [] };
const glasHTML = kad => glasN.kad === kad ? glasN.L.map(x => `<p class="glasn ${x.lik}"><b>${x.lik === 'isus' ? 'Isus' : 'Gospa'}</b><span>${esc(x.tekst)}</span></p>`).join('') : '';
function glasNatpis(lik, tekst) {
  glasN.L.push({ lik, tekst });
  const el = $('#glasNat'); if (el) el.innerHTML = glasHTML(glasN.kad);
  const j = $('#kutija .joke'); if (j) j.remove();   // Isus ili Gospa govore: šala te kutijice se ne pokazuje
  glasGovori = true;
  const b = $('#nx'); if (b && glasCeka) { b.disabled = true; b.classList.add('glas-ceka'); }
}
/* Glas se ne preskače: dok Isus ili Gospa govore, gumb Dalje čeka. glasCeka je obećanje do kraja glasova trenutka,
   a glasGovori kaže da je glas stvarno krenuo (prije toga Dalje radi kao i inače). */
let glasCeka = null, glasGovori = false;
function glasPrati(p) {
  glasCeka = p;
  Promise.resolve(p).catch(() => { }).then(() => {
    if (glasCeka !== p) return; glasCeka = null; glasGovori = false;
    const b = $('#nx'); if (b) { b.disabled = false; b.classList.remove('glas-ceka'); if (document.activeElement === document.body || !document.activeElement) b.focus({ preventScroll: true }); }
  });
}
const glasKutija = (r, old) => {
  if (!glasOK()) return;
  glasN = { kad: 'fb' + S.i, L: [] };
  glasPrati(Glas.odgovor({ dan: dKey, r, old, km: S.km, i: S.i, N, res: S.res, cilj: GOAL, natpis: glasNatpis }));
};

/* ===== PRIKAZ ===== */
let shownKm = -1;
let shownZ = null;
SCN.onFrame = (km, z) => {
  const k = Math.round(km);
  if (z && z !== shownZ) { shownZ = z; shownKm = -1; }
  if (k === shownKm) return; shownKm = k;
  $('#kmNow').innerHTML = `${k}<span class="od"> / ${GOAL}</span> km`;
  const nx = nextSt(km), at = stationAt(km);
  const zn = (z || SCN.zoneAt(km)).n, preko = SCN.zoneAt(at.km).n !== zn;   // iza postaje, a već u drugoj zemlji: „Kotor → Albanija”
  $('#mjesto').innerHTML = `${esc(at.n)}<span class="drz">${preko ? ' → ' : ' · '}${esc(zn)}</span>`;
  $('#kmNext').innerHTML = nx ? `Sljedeća postaja: ${esc(nx.n)}, još ${Math.round(nx.km - km)} km` : 'Cilj: Jeruzalem!';
  $('#fill').style.width = `${Math.min(100, km / GOAL * 100)}%`;
};
/* izbornik u gornjoj traci: naslov, dan i gumbi (vatrice, stanje na putu, ormar, kako se igra, o igri) */
{
  const mb = $('#menuBtn'), iz = $('#izbornik');
  const zatvori = () => { iz.hidden = true; mb.setAttribute('aria-expanded', 'false'); };
  mb.onclick = e => { e.stopPropagation(); const o = iz.hidden; iz.hidden = !o; mb.setAttribute('aria-expanded', String(o)); };
  iz.addEventListener('click', e => { if (e.target.closest('button,a')) setTimeout(zatvori, 0); });
  document.addEventListener('click', e => { if (!iz.hidden && !iz.contains(e.target) && e.target !== mb) zatvori(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !iz.hidden) { zatvori(); mb.focus(); } });
}
$('#bar').insertAdjacentHTML('beforeend', ST.slice(1, -1).map(s => `<u style="left:${s.km / GOAL * 100}%"></u>`).join(''));

function renderTop() {
  $('#sub').textContent = S.mode === 'practice' ? 'Vježba · nasumične kategorije'
    : beforeStart && !preview ? 'Dnevni kviz o katoličkoj vjeri'
    : `Dnevni kviz o katoličkoj vjeri · #${dayNo} · ${dLabel}${preview ? ' · pregled' : ''}`;
}
function renderLog() {
  const L = $('#log');
  if (S.phase === 'start' || S.phase === 'wait') {
    $('#sideT').textContent = 'Postaje na putu';
    L.innerHTML = ST.map(s => `<li class="${s.km <= S.km ? 'on' : ''}"><span class="k">${s.km} km</span><span class="a">${s.n}</span><span class="v"></span><span class="k" style="grid-column:1">${esc(s.t)}</span></li>`).join('');
    return;
  }
  $('#sideT').textContent = 'Tvoje putovanje';
  L.innerHTML = S.cats.map((id, k) => {
    const c = byId[id], r = S.res[k], cur = k === S.i && (S.phase === 'q' || S.phase === 'cd');
    if (!r) return `<li class="${cur ? 'now ' : ''}todo"><span class="k">${k + 1}. ${cur && S.phase === 'cd' ? 'kategorija' : esc(c.k)}</span><span class="a">${cur ? 'sada' : '…'}</span><span class="v"></span></li>`;
    const a = attempts(r);
    return `<li class="${r.v ? '' : 'miss'}"><span class="k">${k + 1}. ${esc(c.k)}${a > 1 ? (r.v ? ` · ${a}. pokušaj` : ` · ${a} pokušaja`) : ''}${r.nk ? ' · naknadno' : ''}</span><span class="a">${r.v ? esc(r.a) : (r.inp ? esc(r.inp) : 'bez odgovora')}</span><span class="v">${r.v ? `${EMO[r.v]} +${r.km}` : '0 km'}</span></li>`;
  }).join('');
}
function vehList(el) {
  el.innerHTML = '';
  ORDER.forEach(v => {
    const li = document.createElement('li'); if (!USED.has(v)) li.style.opacity = '.5';
    li.append(thumb(v, 2)); li.insertAdjacentHTML('beforeend', `<b>${T[v].km} km</b><span>${NAME[v]}${USED.has(v) ? '' : ' · uskoro'}</span>`);
    el.append(li);
  });
}
const vehHTML = () => '<ol class="veh"></ol>';
/* karta puta: današnje dionice redom, svaka s vozilom kojim je prijeđena */
async function otvoriKartu(o = {}) {
  if (!window.Karta) await kasnijeGotovo();
  if (!window.Karta) { if (o.naZatvori) o.naZatvori(); return; }
  Karta.otvori(Object.assign({ prije: 0, sada: S.km, dionice: S.res.filter(r => r && r.v && r.km > 0).map(r => ({ v: r.v, km: r.km })) }, o));
}
function finalOverlay(on) {
  const f = $('#final');
  if (!on) { f.classList.remove('on'); return; }
  const at = stationAt(S.km);
  f.innerHTML = `<h2>${S.km >= GOAL ? 'Stigli ste u Jeruzalem!' : `Danas ste stigli do ${at.g}`}</h2><p class="q">Tko je cijelo vrijeme upravljao?</p><p>Uzdaj se u Gospodina svim srcem i on će ravnati tvoje staze (usp. Izr 3,5-6).</p>`;
  f.classList.add('on');
}
/* Kartica je sloj preko scene, po uzoru na eraly.io: tamna ploča na nebu (.ploca) s gumbom unutra, a u pitanju natpis
   na nebu i dolje, odmah ispod ceste, sekunde, polje za odgovor i gumb (.dno). Kraj dana je stranica s rezultatom (.rez). */
const PL = (cls, html) => `<div class="card ploca in ${cls || ''}">${html}</div>`;
const GUMBI = html => `<div class="gumbi">${html}</div>`;
const FOOT = '<p class="malo">Rijetkost odgovora procjena je autora igre, a ne statistika igrača. Uz svaki odgovor stoji izvor. Svi crteži nacrtani su kodom. <a href="o-igri.html">O igri</a> · <a href="put.html">Stanje na putu</a></p>';
function renderCard() {
  const C = $('#card');
  if (S.phase === 'wait' || S.phase === 'start') { renderUvod(C); return; }
  if (S.phase === 'end') { renderKraj(C); return; }
  if (S.phase === 'veza') {
    C.innerHTML = PL('', `<p class="q">${esc(S.razlog)}</p>${GUMBI('<button class="btn gold" id="vezaOpet" type="button">Pokušaj ponovno</button>')}`);
    $('#vezaOpet').onclick = e => { e.target.disabled = true; S.ponovi(); }; return;
  }
  const c = byId[S.cats[S.i]], head = `<div class="meta"><span>Kategorija ${S.i + 1} od ${N}${S.phase === 'cd' ? '' : `<span class="chip">${esc(c.k)}</span>`}</span></div>`;
  if (S.phase === 'cd') {
    C.innerHTML = PL('qban', `${head}<p class="cd" id="cd" aria-live="assertive"></p><div id="glasNat" class="glasnat" aria-live="polite">${glasHTML('cd')}</div><p class="ref">Vrijeme kreće kad se pojavi pitanje.</p>`); return;
  }
  if (S.phase === 'q') {
    C.innerHTML = PL('qban', `${head}<p class="q">${esc(c.q)}</p><p class="err" id="err" role="status" aria-live="assertive"></p><div id="jk"></div><div id="glasNat" class="glasnat" aria-live="polite">${glasHTML('q' + S.i)}</div><ul class="tried" id="tried" aria-label="Dosadašnji pokušaji"></ul>`)
    + `<div class="dno qdno">
    <form id="f" autocomplete="off"><span class="secs" id="secs" aria-label="Preostale sekunde">${SECS}</span><input type="text" id="ans" aria-label="Tvoj odgovor" placeholder="odgovor" maxlength="80" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="btn" type="submit" aria-label="Odgovori"><span class="bt">Odgovori</span><span class="bi" aria-hidden="true">➤</span></button></form>
    <p class="qpre" id="pre" role="status" aria-live="assertive"></p>
    <div class="qhint"><button class="skip" id="skip" type="button">Ne znam, idem dalje</button><span class="boost" id="boost">⚡×1,3</span><span class="qbroj" id="qbroj" aria-live="polite"></span></div></div>`;
    $('#f').onsubmit = e => { e.preventDefault(); submit($('#ans').value); };
    $('#ans').oninput = () => { if (pit || dvo) { pit = null; dvo = ''; pre(''); } brojZnakova(); };
    $('#f').parentNode.onkeydown = e => { if (e.key === 'Escape' && pit) { e.preventDefault(); e.stopPropagation(); posaljiOvako(); } };
    $('#skip').onclick = () => submit('', true);
    if (ulazKartice) { ulazKartice = false; if (!reduce) C.querySelectorAll('.ploca, .qdno').forEach(x => x.classList.add('otvara')); }
    $('#ans').focus({ preventScroll: true }); return;
  }
  if (S.phase === 'fb') {
    const r = S.res[S.i];
    if (!kutija) {   // vozilo još vozi: samo gumb za brže
      C.innerHTML = '<div class="dno brze"><button class="skip" id="brze" type="button">Preskoči vožnju ▸▸</button></div>';
      $('#brze').onclick = () => { rush = true; if (SCN.busy) SCN.hurry(5); }; return;
    }
    const zadnje = S.i + 1 >= N, z = SCN.zoneAt(S.km);
    const brz = r.x >= 1.3 ? '⚡ Munjevito ×1,3' : r.x > 1 ? '⚡ Brzo ×1,15' : r.x < 1 ? 'Sporo ×0,9' : '';
    const primjeri = !r.v ? (r.primjeri || []).map(esc).join(', ') : '';
    C.innerHTML = `<div class="card kutija in" id="kutija" role="status">
      <div class="kmeta"><span>${esc(z.n)}</span><span>${S.i + 1} / ${N}</span></div>
      <h2 class="px">${esc(c.k)}</h2>
      <div class="krez${r.v ? '' : ' miss'}">
        <span class="kikona">${r.v ? '' : '✗'}</span>
        <div class="kt"><b>${r.v ? esc(r.a) : esc(r.why)}</b><small>${r.v ? `${RAR[r.v]} · ${NAME[r.v]}${brz ? ` · ${brz}` : ''}` : r.inp ? `Tvoj odgovor: ${esc(r.inp)}` : 'Za ovu kategoriju nema kilometara.'}</small></div>
        <div class="kkm">+${r.km}</div>
      </div>
      ${r.prosao ? `<p class="prosao">Prošao si: <b>${esc(r.prosao.n)}</b> · ${esc(r.prosao.t)}</p>` : ''}
      ${!r.v && primjeri ? `<p class="prosao">Točno bi bilo npr.: <b>${primjeri}</b></p>` : ''}
      ${r.tries && r.tries.length ? `<p class="you">${r.v ? 'Prije toga' : 'Pokušaji'}: ${r.tries.map(esc).join(', ')}</p>` : ''}
      ${r.v ? `<p class="ref">Izvor: ${esc(r.r)}${r.note ? ` · ${esc(r.note)}` : ''}</p>` : ''}
      <div id="glasNat" class="glasnat" aria-live="polite">${glasHTML('fb' + S.i)}</div>${glasN.kad === 'fb' + S.i && glasN.L.length ? '' : jokeHTML(fbJoke)}
      <div class="gumbi"><button class="btn gold${glasCeka && glasGovori ? ' glas-ceka' : ''}" id="nx" type="button"${glasCeka && glasGovori ? ' disabled' : ''}>${zadnje ? 'Vidi svoj put' : 'Dalje'} ▶</button></div>
    </div>`;
    if (r.v) C.querySelector('.kikona').append(thumb(r.v, 2));
    $('#nx').onclick = onNext;
  }
}
/* sličica vozila kao mala oznaka (jedna slika po vozilu, za popis odgovora) */
const IKONE = {};
function ikona(v) { if (!IKONE[v]) { try { IKONE[v] = SCN.thumb(v, ['walk', 'donkey', 'bike'].includes(v), 1).toDataURL(); } catch (e) { IKONE[v] = ''; } } return IKONE[v]; }   // pješice, magarac i bicikl s putnicima, inače se slabo vide
/* popis svih točnih odgovora jedne kategorije: oznake vozila (Svi, Hodanje, Magarac… s brojem odgovora), tražilica,
   odgovori od najčešćih prema najrjeđima s kilometrima, tvoj odgovor označen, i tvoji nepriznati pokušaji */
const KRATKO = { walk: 'Hodanje', donkey: 'Magarac', bike: 'Bicikl', car: 'Auto', moto: 'Motor', heli: 'Helikopter', jet: 'Mlažnjak' };
async function popisOdgovora(d) {
  const box = d.querySelector('.odgv'); if (!box || box.dataset.gotovo) return; box.dataset.gotovo = '1';
  const k = +d.dataset.k, cc = byId[S.cats[k]], r = S.res[k];
  box.innerHTML = '<p class="onap">Učitavam odgovore…</p>';
  let odg; try { odg = await sud().rezultat(cc.id); } catch (e) { delete box.dataset.gotovo; box.innerHTML = `<p class="onap">${esc(e.message)}</p>`; return; }
  const L = odg.map(e => ({ e, v: vOf(cc, e.t) })).filter(x => x.v).sort((a, b) => a.e.t - b.e.t || a.e.n.localeCompare(b.e.n, 'hr'));
  const vozila = ORDER.filter(v => L.some(x => x.v === v));
  box.innerHTML = `<p class="oq">${esc(cc.q)}</p>
    <div class="ochips2" role="group" aria-label="Vozila"><button class="och on" type="button" data-v="">Svi ${L.length}</button>${vozila.map(v => `<button class="och" type="button" data-v="${v}" title="${NAME[v]} · ${T[v].km} km"><img src="${ikona(v)}" alt="">${KRATKO[v]} ${L.filter(x => x.v === v).length}</button>`).join('')}</div>
    <input type="search" class="otrazi" placeholder="Traži među ${L.length} odgovora" aria-label="Traži odgovor" autocomplete="off" autocapitalize="off" spellcheck="false">
    <p class="onap">Kilometri koje odgovor donosi, bez bonusa za brzinu.</p>
    <ul class="olista">${L.map(x => { const moj = r && r.v && x.e.n === r.a; return `<li data-v="${x.v}" data-n="${esc(M.norm(x.e.n))}" class="${moj ? 'moj' : ''}"><img src="${ikona(x.v)}" alt="${NAME[x.v]}"><span>${esc(x.e.n)}${moj ? ' <b>· tvoj</b>' : ''}</span><span class="okm">+${T[x.v].km}</span></li>`; }).join('')}</ul>
    <p class="onema" hidden>Nema takvog odgovora.</p>
    ${r && r.tries && r.tries.length ? `<p class="onap" style="margin-top:12px">Nepriznati pokušaji</p><p class="opok">${r.tries.map(t => `„${esc(t)}”`).join(' ')}</p>` : ''}`;
  let v0 = '', q = '';
  const filtriraj = () => { let n = 0; box.querySelectorAll('.olista li').forEach(li => { const da = (!v0 || li.dataset.v === v0) && (!q || li.dataset.n.includes(q)); li.hidden = !da; if (da) n++; }); box.querySelector('.onema').hidden = n > 0; };
  box.querySelectorAll('.och').forEach(b => b.onclick = () => { v0 = b.dataset.v; box.querySelectorAll('.och').forEach(x => x.classList.toggle('on', x === b)); filtriraj(); });
  box.querySelector('.otrazi').oninput = e => { q = M.norm(e.target.value.trim()); filtriraj(); };
}
/* Uvodna scena: scena Rima je naslovnica, bez tamnog sloja. Gore dan i liturgijski dan (liturgija.js) sa stihom,
   na nebu naslov, dolje osam postaja dana, jedno pravilo, gumb za polazak, profil i "Kako se igra?". */
function likSlika() {
  // Ghibli lik iz ormara, isti kao na putu i u profilu (Prinz, 14. 12.); stari chibi samo za izgled spremljen prije novog ormara
  try {
    const iz = window.Ormar && Ormar.izgled ? Ormar.izgled() : null;
    if (iz && iz.gh && Array.isArray(iz.gh.i) && iz.gh.i.length && window.Profil && Profil.avatar) { const c = Profil.avatar(iz, 28); c.dataset.ghLik = '1'; return c; }
  } catch (e) { }
  const c = document.createElement('canvas'); c.width = 64; c.height = 96; c.className = 'olik ochibi'; c.setAttribute('aria-hidden', 'true');
  try {
    const iz = window.Ormar && Ormar.izgled ? Ormar.izgled() : null;
    if (iz && iz.chibi && SCN.likovi) SCN.likovi().then(sl => sl.slozi('A', iz.chibi)).then(sh => { if (sh) { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(sh, 0, 0, 64, 96, 0, 0, 64, 96); } }).catch(() => { });
  } catch (e) { }
  return c;
}
const IK_PROFIL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>';
function renderUvod(C) {
  const ceka = S.phase === 'wait', dnevni = S.mode === 'daily';
  const lit = dnevni && window.Liturgija ? Liturgija.dan(today) : '';
  const nad = window.Profil && Profil.nadimak;
  const kamen = Array.from({ length: N }, (_, k) => `<i class="${k < S.i ? 'ok' : ''}"></i>`).join('');
  C.innerHTML = `<div class="uvod2" id="uvod">
    <div class="u2vrh">
      <p class="u2kick">${ceka ? (S.razlog ? 'Dnevni put nije dostupan' : 'Uskoro prvi dnevni put') : dnevni ? `Dan ${dayNo}${lit ? ` · ${esc(lit)}` : ''}` : 'Vježba · nasumične kategorije'}</p>
      <p class="u2stih">„Dođite i vidjet ćete.” <small>Iv 1,39</small></p>
    </div>
    <div class="u2nas"><h2>Hodočasnik</h2><p>Dnevni kviz o katoličkoj vjeri</p></div>
    <div class="u2dno">
      ${S.i ? `<p class="u2nast"><b>Nastavi put iz ${esc(stationAt(S.km).g)}.</b> ${S.i} od ${N} kategorija, ${S.km} km.</p>` : ''}
      ${ceka ? `<p class="u2pr" style="display:block">${esc(S.razlog || 'Prvi dnevni put kreće u nedjelju, 29. studenoga. Do tada možeš vježbati.')}</p>`
        : `<div class="u2red"><span>${dnevni ? `Danas ${N} postaja` : `${N} postaja`}</span><span class="u2kam" aria-hidden="true">${kamen}</span></div>
      <p class="u2pr">Upiši odgovor. Rjeđi odgovor, brže vozilo.</p>`}
      ${dnevni && !preview && window.Profil ? Profil.poticaj() : ''}
      ${ceka ? `${S.razlog ? '<button class="btn u2go" id="opet" type="button">Pokušaj ponovno</button>' : ''}<button class="btn${S.razlog ? ' line' : ''} u2go" id="prac" type="button">Vježbaj</button>` : `<button class="btn u2go" id="go" type="button">${S.i ? 'Nastavi put' : 'Kreni na put'}</button>`}
      <div class="u2veze"><button class="u2link" id="uProf" type="button">${IK_PROFIL}<span>${nad ? esc(nad) : 'Napravi profil'}</span></button><button class="u2link" id="uHow" type="button">Kako se igra?</button></div>
    </div></div>`;
  $('#uProf').onclick = () => { if (window.Profil) Profil.otvori(); };
  $('#uHow').onclick = () => { const b = $('#howBtn'); if (b) b.click(); };
  const g = $('#go'); if (g) g.onclick = begin;
  const p = $('#prac'); if (p) p.onclick = startPractice;
  const o = $('#opet'); if (o) o.onclick = () => location.reload();
}
/* Kraj dana: stranica s rezultatom (dolazi nakon karte). Veliki kilometri, Današnji hodočasnici (karta puta od Rima do
   Jeruzalema: krug oko grada je to veći što je ondje danas stalo više hodočasnika, tvoj lik hoda do svog kilometra, popis
   gradova, suputnici, „zajedno” i male brojke), Dnevnik puta (dan na putu po dionicama u boji vozila i popis s trakama),
   album, ormar, vatrica, kopiranje i dijeljenje, vježba, odbrojavanje, svi odgovori, prijatelji, poruka autoru i ocjena dana.
   Nigdje „bolji od”: igra ne mjeri tko je bolji, nego pokazuje gdje smo danas zajedno. Animacije kreću kad se zatvori karta. */
let sutraT = null, STAT = null, statT = 0, cekaKartu = false, rezGotov = false;
const BOJA = { walk: '#f28b82', donkey: '#ffb453', bike: '#ffe08a', car: '#a8d672', moto: '#5fd3bf', heli: '#78b4f0', jet: '#c3a3ff' };
/* Zemljopisni položaj postaja (dužina, širina) za kartu, i veliki gradovi s tornjem i imenom (pomak natpisa za kartu široku 354 px). */
const GEO = { Rim: [12.5, 41.9], Asiz: [12.6, 43.07], Loreto: [13.6, 43.44], Brezje: [14.2, 46.33], Rijeka: [14.44, 45.33], Zadar: [15.23, 44.12], Split: [16.44, 43.51],
  Dubrovnik: [18.09, 42.65], Kotor: [18.77, 42.42], 'Drač': [19.45, 41.32], Ohrid: [20.8, 41.12], Solun: [22.94, 40.64], Carigrad: [28.98, 41.01], Nikeja: [29.72, 40.43],
  Efez: [27.34, 37.94], Mira: [29.98, 36.26], Pafos: [32.42, 34.77], Jafa: [34.75, 32.05], Jeruzalem: [35.21, 31.77] };
const VELIKI = { Rim: [-10, 24, 'start'], Split: [-2, -12, 'middle'], Dubrovnik: [6, -12, 'start'], Solun: [0, 26, 'middle'], Carigrad: [10, 26, 'start'], Efez: [-12, 5, 'end'], Pafos: [-12, 5, 'end'], Jeruzalem: [-6, -14, 'end'] };
const fmt = n => Number(n).toLocaleString('hr-HR');
const ocjenaKey = () => 'hodocasnik2:ocjena:' + dKey;
function renderKraj(C) {
  const at = stationAt(S.km), z = SCN.zoneAt(S.km), dnevni = S.mode === 'daily' && !preview, tocnih = S.res.filter(r => r && r.v).length;
  const naPosluzitelju = dnevni && !!S.igra, moja = +(store.get(ocjenaKey()) || 0);
  // dnevnik puta: popis kategorija s ikonom vozila, trakom i kilometrima (ispod puta po dionicama)
  const dnevnik = S.cats.map((id, k) => {
    const r = S.res[k], ok = r && r.v;
    return `<li style="--d:${k}"><span class="dn-n">${k + 1}</span><span class="dn-v">${ok ? `<img src="${ikona(r.v)}" alt="${NAME[r.v]}">` : '—'}</span><span class="dn-tr" title="${esc(byId[id].k)}"><i style="width:${ok ? Math.max(1, Math.min(100, r.km / 290 * 100)) : 0}%"></i></span><span class="dn-km${ok ? '' : ' ne'}">${ok ? '+' + r.km : '0'}</span></li>`;
  }).join('');
  // odgovori dana (kao u Dokle?): kategorija s tvojim odgovorom; klikom se otvore oznake vozila, tražilica i svi točni odgovori
  const odgovori = S.cats.map((id, k) => {
    const cc = byId[id], r = S.res[k], ok = r && r.v;
    return `<li class="${ok ? '' : 'ne'}"><details data-k="${k}"><summary><span class="oik">${ok ? `<img src="${ikona(r.v)}" alt="${NAME[r.v]}">` : '✗'}</span><span class="kat"><small>${k + 1}. ${esc(cc.k)}</small>${ok ? esc(r.a) : r && r.inp ? `<i>${esc(r.inp)}</i>` : '<i>bez odgovora</i>'}</span><span class="kmc">+${ok ? r.km : 0}</span></summary><div class="odgv"></div></details></li>`;
  }).join('');
  C.innerHTML = `<div class="rez" id="rez" tabindex="-1"><div class="rezc">
    <p class="rezt">${S.mode === 'daily' ? `Hodočasnik · dan #${dayNo}` : 'Hodočasnik · vježba'}</p>
    <p class="rezkm">${S.km}<span> / ${GOAL} km</span></p>
    <p class="rezgdje">${S.km >= GOAL ? 'Stigli ste u Jeruzalem! Krist je uskrsnuo!' : `Danas ste stigli ${SCN.zoneAt(at.km).n !== z.n ? 'iza' : 'do'} ${esc(at.g)}`} · ${esc(z.n)} · ${tocnih} od ${N} točno</p>
    <p class="arrive"><b>${esc(at.n)}:</b> ${esc(at.t)}</p>
    ${S.mode === 'daily' ? '<button class="btn gold rez-dijeli" id="dijeli" type="button">Podijeli</button>' : ''}
    ${naPosluzitelju ? `<h3 class="rezh">Današnji hodočasnici</h3>
    <div class="hstat" id="hStat"><div class="hk-karta" id="hKarta"></div><p class="hn" id="hN" role="status">Brojim današnje hodočasnike…</p><div id="hOstalo"></div></div>` : ''}
    <h3 class="rezh">Dnevnik puta <small>tvoj dan na putu</small></h3>
    <div class="dn" id="hDan"><div class="dn-put" id="dnPut"></div><ol class="dn-lista">${dnevnik}</ol></div>
    <div id="albumKraj"></div>
    <div id="ormarKraj"></div>
    <div id="vatraKraj" style="margin-top:18px"></div>
    ${S.mode === 'daily' ? '' : '<div class="rezgumbi"><button class="btn gold" id="cp" type="button">Kopiraj rezultat</button><button class="btn line" id="dijeliTxt" type="button">Podijeli…</button></div>'}
    ${S.mode === 'daily' ? '' : '<button class="btn tirk" id="prac" type="button">Nova vježba ∞</button>'}
    <button class="btn line mal" id="kartaBtn" type="button">Put na karti</button>
    <div id="cpMsg"></div>
    ${dnevni ? '<p class="sutra" id="sutra"></p>' : ''}
    <h3 class="rezh">Odgovori <small>dodirni kategoriju</small></h3>
    <ol class="trenuci odgovori">${odgovori}</ol>
    <p class="note" style="margin-top:16px"><b>Tko je cijelo vrijeme upravljao?</b> Uzdaj se u Gospodina svim srcem i on će ravnati tvoje staze (usp. Izr 3,5-6).</p>
    ${jokeHTML(HUM && HUM.kraj && HUM.kraj[0])}
    ${window.Profil ? '<h3 class="rezh">Prijatelji</h3><button class="btn line" id="prijBtn" type="button">Igraj s obitelji i prijateljima ▶</button>' : ''}
    ${preview ? '' : `<h3 class="rezh">Javi nam <small>greška ili ideja</small></h3>
    <form class="hporuka" id="hPor" autocomplete="off"><label for="hTekst">${esc(rod('Imaš ideju ili si [našao|našla] grešku?'))}</label>
      <textarea id="hTekst" rows="2" maxlength="1000" placeholder="${esc(rod('Što ne radi ili što bi [volio|voljela] u igri…'))}"></textarea>
      <div class="hred"><p class="hmsg" id="hPorMsg" role="status"></p><button class="btn" type="submit">Pošalji</button></div></form>`}
    ${naPosluzitelju ? `<h3 class="rezh">Kako ti je bilo danas?</h3>
    <div class="hocjena"><div class="kv" role="group" aria-label="Ocjena dana od 1 do 5">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-o="${n}" aria-pressed="${n === moja}" class="${n === moja ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="hlegenda"><span>1 = dosadno</span><span>5 = odlično</span></p><p class="hmsg" id="hOcMsg" role="status">${moja ? 'Hvala na ocjeni!' : ''}</p></div>` : ''}
    ${FOOT}</div></div>`;
  { const p = $('#prac'); if (p) p.onclick = startPractice; }   // vježba nakon dnevnog puta je uklonjena (Prinz, 14. 12.)
  $('#kartaBtn').onclick = () => otvoriKartu();
  { const b = $('#dijeli'); if (b) b.onclick = dijeli; }   // dnevni put: izbornik Podijeli (podijeli.js)
  { const b = $('#cp'); if (b) b.onclick = copyShare; }   // vježba: samo tekst, kao prije
  { const b = $('#dijeliTxt'); if (b) b.onclick = async () => { const text = shareText(); if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } copyShare(); }; }
  const pb = $('#prijBtn'); if (pb) pb.onclick = () => Profil.otvori();
  C.querySelectorAll('.odgovori details').forEach(d => d.addEventListener('toggle', () => { if (d.open) popisOdgovora(d); }));
  if (window.Profil) Profil.kraj($('#vatraKraj'), dnevni);
  if (window.Ormar) Ormar.kraj($('#ormarKraj'), dnevni, dKey);
  if (window.Album) Album.kraj($('#albumKraj'), dnevni, dKey);
  clearInterval(sutraT);
  if (dnevni) {
    const tick = () => { const el = $('#sutra'); if (!el) { clearInterval(sutraT); return; } const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), d = Math.max(0, Math.floor((m - n) / 1000));
      el.textContent = `Novi put za ${pad(Math.floor(d / 3600))}:${pad(Math.floor(d / 60) % 60)}:${pad(d % 60)}`; };
    tick(); sutraT = setInterval(tick, 1000);
  }
  danNaPutu();
  dojmovi(naPosluzitelju);
  if (naPosluzitelju) statistika();
  if (rezGotov) $('#rez').classList.add('rz-kreni', 'rz-gotovo'); else if (!cekaKartu) pokreni();
}
/* Karta i trake kreću kad je stranica stvarno vidljiva (odmah, ili kad se zatvori karta), i samo prvi put. Dnevnik puta kreće
   tek kad se doskrola do njega. */
function pokreni() {
  const z = $('#rez'); if (!z) return;
  z.classList.add('rz-kreni'); rezGotov = true;
  { const o = $('#ormarKraj'); if (o && o.dataset.novo === dKey && window.Zvuk && Zvuk.efekt) Zvuk.efekt('ormar_novo'); }   // ormar je danas otključao nešto novo
  const dn = $('#hDan'); if (!dn) return;
  if (!('IntersectionObserver' in window)) { dn.classList.add('dn-vidi'); return; }
  const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { dn.classList.add('dn-vidi'); io.disconnect(); } }, { root: z, threshold: .25 });
  io.observe(dn);
}
/* ===== DANAŠNJI HODOČASNICI ===== */
/* Statistika s poslužitelja (statistika_puta, s kilometrima postaja). Pamti se minutu, jer se stranica zna ponovno iscrtati. */
async function statistika() {
  const igra = S.igra, km = S.km;
  if (!(STAT && STAT.igra === igra && STAT.km === km && Date.now() - statT < 60000)) {
    STAT = { igra, km, d: null }; statT = Date.now();
    try { STAT.d = await Veza.rpc('statistika_puta', { p_igra: igra, p_postaje: SCN.ST.map(s => s.km) }); } catch (e) { STAT = null; }
  }
  const box = $('#hStat'); if (!box) return;
  const d = STAT && STAT.d, ok = d && typeof d.n === 'number' && Array.isArray(d.postaje) && d.postaje.length === SCN.ST.length;
  kartaDana(ok ? d : null);
  if (!ok) { $('#hN').textContent = 'Statistika današnjih hodočasnika trenutačno nije dostupna.'; return; }
  if (d.ocjena) { store.set(ocjenaKey(), d.ocjena); oznaciOcjenu(d.ocjena, false); }
  const cnt = d.postaje, mi = mojaPostaja(), mx = Math.max(1, ...cnt), st = SCN.ST;
  $('#hN').innerHTML = '<span class="hk-leg"><i></i><i></i></span>Veći krug: ondje je danas stalo više hodočasnika.';
  // popis gradova: šest gdje je stalo najviše, a tvoj grad uvijek
  let top = cnt.map((c, i) => i).filter(i => cnt[i] > 0).sort((a, b) => cnt[b] - cnt[a]).slice(0, 6);
  if (!top.includes(mi)) top.push(mi);
  const najv = Math.max(1, ...top.map(i => cnt[i]));
  const red = top.map((i, j) => {
    const p = cnt[i] / d.n, moj = i === mi, r = 4 + 8 * Math.sqrt(cnt[i] / mx);
    return `<li class="${moj ? 'moj' : ''}" style="--d:${j}"><svg width="26" height="26" aria-hidden="true"><circle cx="13" cy="13" r="${r.toFixed(1)}"/></svg><span class="hk-g">${esc(st[i].n)}${moj ? ' · ti' : ''}</span><span class="hk-tr"><i style="width:${(cnt[i] / najv * 100).toFixed(0)}%"></i></span><span class="hk-p">${p > 0 && p < .005 ? '&lt;1' : Math.round(p * 100)} %</span></li>`;
  }).join('');
  const ost = cnt[mi] - 1, hod = n => n % 10 === 1 && n % 100 !== 11 ? 'hodočasnikom' : 'hodočasnika';
  const sup = d.n < 2 ? esc(rod(`[Prvi|Prva] si danas na putu. Krugovi rastu kako stižu drugi hodočasnici.`))
    : ost < 1 ? esc(rod(`Kod ${st[mi].g} si danas [jedini|jedina].`)) : `Kod ${esc(st[mi].g)} si danas s još <b>${fmt(ost)}</b> ${hod(ost)}.`;
  const puta = Math.floor(d.ukupno / GOAL), mil = d.ukupno >= 1e6;
  const kriz = '<svg width="22" height="26" viewBox="0 0 22 26" aria-hidden="true"><rect x="9" y="1" width="4" height="24"/><rect x="2" y="7" width="18" height="4"/></svg>';
  const pecat = `<svg class="hz-pecat" width="84" height="84" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="42" fill="none" stroke-width="3"/><circle cx="46" cy="46" r="35" fill="none" stroke-width="1.5" stroke-dasharray="3 3"/>
    <text x="46" y="32" font-size="8" letter-spacing="1.5" class="m">ZAJEDNO</text><text x="46" y="55" font-size="${mil ? 17 : fmt(d.ukupno).length > 7 ? 13 : 16}" class="v">${mil ? (d.ukupno / 1e6).toFixed(1).replace('.', ',') : fmt(d.ukupno)}</text><text x="46" y="68" font-size="8" class="m">${mil ? 'mil. km danas' : 'km danas'}</text></svg>`;
  $('#hOstalo').innerHTML = `<div class="hk-popis"><p class="hk-ph">Gdje su danas stali hodočasnici</p><ol>${red}</ol></div>
    <p class="hk-sup">${sup}</p>
    <div class="hz"><div class="hz-red">${pecat}<div><b>Zajedno smo danas prošli ${fmt(d.ukupno)} km</b><span>${puta >= 1 ? `To je ${fmt(puta)} ${puta % 10 === 1 && puta % 100 !== 11 ? 'put' : 'puta'} od Rima do Jeruzalema.` : `Do Jeruzalema nam fali još ${fmt(GOAL - d.ukupno)} km.`} Tvojih ${S.km} km je dio toga.</span></div></div>
      ${puta >= 1 ? `<div class="hz-kriz">${kriz}<b>× ${fmt(puta)}</b><span>od Rima do<br>Jeruzalema</span></div>` : ''}</div>
    <div class="hk-brojke"><div><b class="hr">${fmt(d.n)}</b><span>prošlo put</span></div><div><b>${fmt(d.na_putu || 0)}</b><span>na putu</span></div><div><b>${fmt(d.prosjek)}</b><span>km prosjek</span></div></div>`;
}
function mojaPostaja() { let i = 0; SCN.ST.forEach((s, j) => { if (s.km <= S.km) i = j; }); return i; }
/* Karta: postaje na zemljopisnim mjestima, put iscrtan do tebe, krug oko grada po broju hodočasnika koji su ondje stali, tvoj lik
   (iz ormara) hoda putem do svog kilometra. Bez statistike (d = null) karta je bez krugova. */
function kartaDana(d) {
  const box = $('#hKarta'); if (!box) return;
  const W = Math.round(Math.min(420, box.clientWidth || 354)), H = Math.round(W * .82), sk = W / 354, st = SCN.ST;
  const P = st.map(s => { const g = GEO[s.n] || [24, 40]; return { km: s.km, n: s.n, x: 10 + (g[0] - 12) / 24 * (W - 20), y: 14 + (47 - g[1]) / 16 * (H - 28) }; });
  const tocka = km => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (km >= a.km && km <= b.km) { const t = b.km > a.km ? (km - a.km) / (b.km - a.km) : 0; return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, i]; } } const e = P[P.length - 1]; return [e.x, e.y, P.length - 2]; };
  const km = Math.min(GOAL, S.km), [jx, jy, ji] = tocka(km), mi = mojaPostaja();
  const pr = P.slice(0, ji + 1).map(p => [p.x, p.y]).concat([[jx, jy]]);
  const xy = a => a.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L');
  const put = 'M' + xy(P.map(p => [p.x, p.y])), prosao = 'M' + xy(pr);
  const dug = Math.round(pr.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pr[i - 1][0], p[1] - pr[i - 1][1]) : 0, 0)) + 2;
  let s = `<path d="${put}" class="hk-osnova"/><path d="${prosao}" class="hk-put" style="--l:${dug}" stroke-dasharray="${dug}"/>`;
  if (d) { const mx = Math.max(1, ...d.postaje); d.postaje.forEach((c, i) => { if (c > 0) s += `<circle cx="${P[i].x.toFixed(1)}" cy="${P[i].y.toFixed(1)}" r="${((3 + 24 * Math.sqrt(c / mx)) * sk).toFixed(1)}" class="hk-krug${i === mi ? ' moj' : ''}" style="--d:${i}"/>`; }); }
  P.forEach((p, i) => {
    const prosao = p.km <= km;
    if (VELIKI[p.n]) s += `<g class="hk-toranj${prosao ? ' on' : ''}" transform="translate(${p.x.toFixed(1)},${(p.y + 1).toFixed(1)})"><rect x="-7" y="-7" width="14" height="9"/><rect x="-3" y="-15" width="6" height="8"/><rect x="-.8" y="-20" width="1.6" height="5" class="k"/><rect x="-2.5" y="-18.5" width="5" height="1.6" class="k"/><rect x="-1.6" y="-3" width="3.2" height="5" class="v"/></g>`;
    else s += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" class="hk-mala${prosao ? ' on' : ''}"/>`;
  });
  P.forEach(p => {
    const v = VELIKI[p.n]; if (!v) return;
    let y = p.y + v[1];
    if (Math.abs(p.x - jx) < 40 && y > jy - 48 && y < jy + 4) y = Math.min(H - 4, jy + 18);   // lik stoji na imenu postaje: ime ide ispod lika
    s += `<text x="${(p.x + v[0]).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${v[2]}" class="hk-ime">${esc(p.n)}</text>`;
  });
  const mozePut = window.CSS && CSS.supports && CSS.supports('offset-path', "path('M0 0 L1 1')");
  box.style.height = H + 'px'; box.style.width = W + 'px';
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Karta puta od Rima do Jeruzalema: danas si stigao do ${esc(st[mi].g)}${d ? '; krugovi pokazuju gdje su stali ostali hodočasnici' : ''}">${s}</svg>
    <div class="hk-lik" style="${mozePut ? `offset-path:path('${prosao}')` : `left:${jx.toFixed(1)}px;top:${jy.toFixed(1)}px;transform:translate(-50%,-100%)`}"></div>
    <span class="hk-ti" style="left:${(jx - 15).toFixed(1)}px;top:${(jy - 64).toFixed(1)}px">TI</span>`;
  const lc = likSlika(); box.querySelector('.hk-lik').append(lc);
  if (lc.dataset.ghLik) box.querySelector('.hk-ti').style.top = (jy - 86).toFixed(1) + 'px';   // Ghibli lik je viši od starog
}
/* Dnevnik puta: današnji put od Rima do tvoje postaje po dionicama, svaka u boji vozila; vozila redom voze svoju dionicu. */
function danNaPutu() {
  const box = $('#dnPut'); if (!box) return;
  if (!S.km) { box.innerHTML = '<p class="hn">Danas ste ostali u Rimu. Sutra novi put!</p>'; return; }
  const W = Math.round(box.clientWidth || 354), y = 58, x0 = 8, LW = W - 16; let seg = '', ik = '', xx = x0, d = 0;
  S.cats.forEach((id, k) => {
    const r = S.res[k]; if (!(r && r.v)) return;
    const w = r.km / S.km * LW;
    seg += `<line x1="${xx.toFixed(1)}" y1="${y}" x2="${(xx + w).toFixed(1)}" y2="${y}" stroke="${BOJA[r.v]}" class="dn-seg" style="--d:${d}"/><line x1="${(xx + w).toFixed(1)}" y1="${y - 7}" x2="${(xx + w).toFixed(1)}" y2="${y + 7}" class="dn-reza"/>`;
    seg += `<text x="${(xx + w / 2).toFixed(1)}" y="${y + 24}" text-anchor="middle" fill="${BOJA[r.v]}">${k + 1}</text>`;
    if (w > 30) { const h = w > 40 ? 22 : 16; ik += `<img class="dn-ik" src="${ikona(r.v)}" alt="${NAME[r.v]}" style="left:${xx.toFixed(1)}px;top:${y - h - 6}px;height:${h}px;--d:${d};--w:${w.toFixed(1)}px">`; }
    xx += w; d++;
  });
  seg += `<text x="${x0}" y="${y + 42}" class="dn-kraj">Rim</text><text x="${x0 + LW}" y="${y + 42}" text-anchor="end" class="dn-kraj">${esc(stationAt(S.km).n)} · ${S.km} km</text>`;
  box.innerHTML = `<svg width="${W}" height="${y + 48}" viewBox="0 0 ${W} ${y + 48}" role="img" aria-label="Današnji put po dionicama, svaka u boji svog vozila">${seg}</svg>${ik}`;
  // vozilo vozi od početka do kraja svoje dionice (širina ikone se zna tek kad se učita)
  box.querySelectorAll('.dn-ik').forEach(im => { const sv = () => im.style.setProperty('--x', Math.max(0, parseFloat(im.style.getPropertyValue('--w')) - im.offsetWidth) + 'px'); im.complete ? sv() : im.addEventListener('load', sv); });
}
/* ===== PORUKA I OCJENA ===== */
/* Poruka autoru nosi i ono što pomaže pronaći grešku: preglednik, ekran i inačicu igre. Ključ iz adrese (#kljuc-…) se ne šalje. */
function okolina() {
  const v = n => { const s = [...document.scripts].find(x => (x.src || '').includes('/' + n + '.js')); const m = s && /[?&]v=(\w+)/.exec(s.src); return m ? n + m[1] : ''; };
  return { preglednik: navigator.userAgent, ekran: `${innerWidth}x${innerHeight}@${Math.round((devicePixelRatio || 1) * 100) / 100}`,
    inacica: [v('igra'), v('scena'), v('motor')].filter(Boolean).join(' '), faza: `${S.phase}-${S.mode === 'daily' ? 'dnevni' : 'vjezba'}` };
}
function oznaciOcjenu(o, poruka) {
  document.querySelectorAll('.hocjena .kv button').forEach(b => { const da = +b.dataset.o === o; b.classList.toggle('on', da); b.setAttribute('aria-pressed', String(da)); });
  const m = $('#hOcMsg'); if (m && poruka !== false) m.textContent = poruka || '';
}
function dojmovi(ocjena) {
  const f = $('#hPor');
  if (f) {
    const ta = $('#hTekst'), msg = $('#hPorMsg'), b = f.querySelector('button');
    ta.oninput = () => { if (f.classList.contains('poslano')) { f.classList.remove('poslano'); msg.textContent = ''; } };
    f.onsubmit = async e => {
      e.preventDefault(); const t = ta.value.trim();
      if (t.length < 2) { msg.textContent = 'Napiši nekoliko riječi.'; ta.focus(); return; }
      b.disabled = true; msg.textContent = 'Šaljem…';
      try { await Veza.rpc('posalji_poruku', { p_tekst: t, p_igra: S.igra || null, p_okolina: okolina() }); ta.value = ''; f.classList.add('poslano'); msg.textContent = 'Hvala! Poruka je stigla autoru igre.'; }
      catch (er) { msg.textContent = er.message; }
      finally { b.disabled = false; }
    };
  }
  if (!ocjena) return;
  document.querySelectorAll('.hocjena .kv button').forEach(b => b.onclick = async () => {
    const o = +b.dataset.o, prije = +(store.get(ocjenaKey()) || 0); if (o === prije) return;
    oznaciOcjenu(o, 'Hvala na ocjeni!'); store.set(ocjenaKey(), o);
    try { await Veza.rpc('ocijeni_dan', { p_igra: S.igra, p_ocjena: o }); }
    catch (er) { store.set(ocjenaKey(), prije || null); oznaciOcjenu(prije, er.message); }
  });
}
if (window.MutationObserver) new MutationObserver(() => { const el = $('#uLik'); if (el && $('#ormar').hidden) el.replaceChildren(likSlika()); }).observe($('#ormar'), { attributes: true, attributeFilter: ['hidden'] });
/* točkice gore: osam kategorija dana (zlatna točno, crvena bez kilometara, bijela trenutna) */
function renderDots() {
  const D = $('#tocke'); if (!D) return;
  D.innerHTML = Array.from({ length: N }, (_, k) => {
    const r = S.res[k], cur = k === S.i && ['q', 'cd', 'fb'].includes(S.phase);
    const cls = r ? (r.v ? 'ok' : 'ne') : cur ? 'sad' : '';
    return `<li class="${cls}" title="${k + 1}. ${r ? (r.v ? 'točno' : 'bez kilometara') : cur ? 'sada' : 'još nije'}"></li>`;
  }).join('');
}
function render() { $('#igra').dataset.faza = S.phase; renderTop(); renderLog(); renderDots(); renderCard(); okvir(); }

/* ===== EKRAN I TIPKOVNICA =====
   Igra je visoka koliko i vidljivi dio ekrana (visualViewport). Kad se na mobitelu otvori tipkovnica, vidljivi dio postane
   niži: igra se smjesti iznad tipkovnice, gornja traka i pitanje se zbiju (klasa .nisko), a scena se umanji (zoom out) tako
   da hodočasnik, pitanje i polje za odgovor ostanu vidljivi. Scena dobiva koliko mjesta zauzimaju gore i dolje (okvir). */
const VV = window.visualViewport, ROOT = document.documentElement;
let najvisa = { w: 0, h: 0 };
function okvir() {
  const hud = $('#hud'), st = $('#stage'); if (!hud || !st) return;
  const hh = Math.round(hud.getBoundingClientRect().height), H = st.clientHeight, nisko = ROOT.classList.contains('nisko');
  ROOT.style.setProperty('--hud', hh + 'px');
  // gore: traka i natpis s pitanjem; dolje: polje za odgovor (oboje procjena, da scena ne skače od pitanja do pitanja)
  const kut = S.phase === 'fb' && $('#kutija');
  // offsetTop ne uključuje animaciju dolaska kutijice (transform), pa je mjera točna i dok kutijica još klizi
  const dolje = kut ? Math.round(H - kut.offsetTop + 10) : nisko ? 84 : 100;
  SCN.okvir && SCN.okvir({ gore: hh + (S.phase === 'fb' ? 20 : nisko ? 74 : H < 700 ? 120 : 150), dolje });
}
function vidljivo() {
  const h = Math.round(VV ? VV.height : innerHeight), t = Math.round(VV ? VV.offsetTop : 0), w = Math.round(VV ? VV.width : innerWidth);
  if (Math.abs(w - najvisa.w) > 40) najvisa = { w, h: 0 };   // okretanje ekrana: nova najveća visina
  najvisa.h = Math.max(najvisa.h, h);
  const a = document.activeElement, pise = !!(a && a.matches && a.matches('input[type=text],textarea') && a.closest('#igra'));
  const tipk = pise && h < najvisa.h * .8;
  ROOT.style.setProperty('--vh', h + 'px'); ROOT.style.setProperty('--vt', t + 'px');
  const nisko = tipk || h < 560;
  if (nisko !== ROOT.classList.contains('nisko')) ROOT.classList.toggle('nisko', nisko);
  ROOT.classList.toggle('tipk', tipk);
  okvir();
  // iOS ponekad pomakne stranicu kad se fokusira polje: igra je ionako vidljivi dio, pa stranica ostaje na vrhu
  if (!VV && scrollY) scrollTo(0, 0);
}
if (VV) { VV.addEventListener('resize', vidljivo); VV.addEventListener('scroll', vidljivo); }
addEventListener('resize', vidljivo);
document.addEventListener('focusin', () => setTimeout(vidljivo, 60));
document.addEventListener('focusout', () => setTimeout(vidljivo, 120));
if (window.ResizeObserver) new ResizeObserver(okvir).observe($('#hud'));
vidljivo();

/* ===== TIJEK IGRE ===== */
const toTop = () => { if (scrollY > 0) window.scrollTo(0, 0); };
async function begin() {
  finalOverlay(false); toTop();
  if (S.i === 0 && glasOK()) {   // Gospa ili Isus na početku puta, prije odbrojavanja (vrijeme pitanja još ne teče)
    const moja = S;
    glasN = { kad: 'cd', L: [] }; S.phase = 'cd'; render();
    await Glas.pocetak({ dan: dKey, natpis: glasNatpis }).catch(() => { });
    glasGovori = false;
    if (S !== moja || S.phase !== 'cd') return;
    glasN = { kad: '', L: [] };
  }
  if (S.i === 0 && !reduce) {
    S.phase = 'cd'; render();
    for (const n of ['3', '2', '1', 'Kreni!']) { const el = $('#cd'); if (!el || S.phase !== 'cd') return; el.textContent = n; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; await wait(n === 'Kreni!' ? 480 : 600); }
    if (S.phase !== 'cd') return;
  }
  return ask();
}
/* ===== TKO PRESUĐUJE =====
   Poslužitelj za dnevni put i vježbu, a motor u pregledniku za pregled i vježbu bez veze. Oba imaju iste pozive i iste odgovore. */
const naBazi = {
  pocni: id => Veza.rpc('pocni_kategoriju', { p_igra: S.igra, p_kategorija: id }),
  odgovori: (id, unos, ne) => Veza.sudac({ radnja: 'odgovori', igra: S.igra, kategorija: id, unos, ne: !!ne }),
  potvrdi: (id, unos, oznaka) => Veza.rpc('potvrdi_prijedlog', { p_igra: S.igra, p_kategorija: id, p_unos: unos, p_oznaka: oznaka }),
  zavrsi: id => Veza.rpc('zavrsi_kategoriju', { p_igra: S.igra, p_kategorija: id }),
  rezultat: id => Veza.rpc('rezultat_kategorije', { p_igra: S.igra, p_kategorija: id }).then(d => d.odgovori)
};
let IMK = null;
const uPregledniku = {
  async pocni(id) { return Object.assign({ stanje: 'traje', proslo: 0, pokusaji: [] }, { id, q: byId[id].q }); },
  gotovo(r) { const km = Math.min(GOAL, S.km + r.km); return { stanje: r.v ? 'tocno' : 'preskoceno', km, rezultat: r }; },
  tocno(id, unos, e, multi) {
    const c = byId[id], sec = Math.min(SECS, Math.round((performance.now() - tStart) / 100) / 10), x = BONUS(sec), v = vOf(c, e.t);
    return this.gotovo({ v, t: e.t, a: e.n, r: e.r, note: (multi ? 'U odgovoru je više pojmova, pa brojimo najčešći. ' : '') + e.note, inp: unos, s: sec, x, km: Math.round(kmOf(v) * x), tries: tries.slice(), ts: tryS.slice() });
  },
  async odgovori(id, unos, ne) {
    const c = byId[id]; if (!IMK) IMK = M.imenik(CATS);
    const p = ne ? null : M.pregled(c, unos, IMK), j = ne ? M.judge(c, unos) : null;
    if (p ? p.stanje === 'tocno' : j && j.kind === 'a') return this.tocno(id, unos, (p || j).e, (p || j).multi);
    if (p && p.stanje === 'pitaj') return { stanje: 'pitaj', prijedlog: p.e.n, oznaka: p.e.n };
    if (p ? p.stanje === 'krivo' : j && j.kind === 'w') return { stanje: 'krivo', poruka: (p || j).m };
    return { stanje: p && p.stanje === 'dvosmisleno' ? 'dvosmisleno' : 'nema' };
  },
  async potvrdi(id, unos, oznaka) { return this.tocno(id, unos, byId[id].A.find(e => e.n === oznaka)); },
  async zavrsi(id) {
    const A = byId[id].A, ist = performance.now() - tStart >= (SECS - 1) * 1000;
    return Object.assign(this.gotovo({ v: null, km: 0, inp: '', why: ist ? 'Vrijeme je isteklo.' : 'Preskočeno.', tries: tries.slice(), ts: tryS.slice() }),
      { stanje: ist ? 'isteklo' : 'preskoceno', primjeri: [1, 2, 3, 4, 5, 6, 7].flatMap(t => A.filter(e => e.t === t).slice(0, 1)).slice(0, 4).map(e => e.n) });
  },
  async rezultat(id) { return byId[id].A.map(e => ({ n: e.n, t: e.t, r: e.r, note: e.note })); }
};
const sud = () => S.igra ? naBazi : uPregledniku;

/* Prekid veze usred igre: ništa se ne gubi, stanje je na poslužitelju. Vrijeme kategorije teče i dalje. */
function bezVeze(e, ponovi) { stopTimer(); SCN.mood(null); S.phase = 'veza'; S.razlog = e.message; S.ponovi = ponovi; render(); }

let salje = false, istek = false;
async function ask() {
  const moja = S, id = S.cats[S.i]; let d;
  try { d = await sud().pocni(id); } catch (e) { if (S === moja) bezVeze(e, ask); return; }
  if (S !== moja) return;
  if (d.stanje === 'gotovo') {   // istekla je dok stranica nije bila otvorena, ili je završena na drugom uređaju
    S.res[S.i] = d.rezultat; S.i++; S.km = Math.min(GOAL, S.res.reduce((a, r) => a + (r && r.km || 0), 0)); SCN.reset(S.km);
    if (S.i >= N) { kraj(); return; }
    save(); return ask();
  }
  if (window.Glas) Glas.stani();
  byId[id].q = d.q; S.phase = 'q'; tries = d.pokusaji.map(x => x.u); tryS = d.pokusaji.map(x => +x.s); pit = null; dvo = ''; salje = istek = false;
  render(); popisPokusaja(); SCN.mood('think'); startTimer(d.proslo);
}
let cekao = false;
function startTimer(proslo) {
  stopTimer(); tStart = performance.now() - (proslo || 0) * 1000; hurried = false; cekao = false;
  const tick = () => {
    const el = (performance.now() - tStart) / 1000, left = Math.max(0, SECS - el);
    if (!cekao && el >= 20 && S.mode === 'practice' && !tries.length && window.Glas && !preview) {   // Isus u vježbi, kad igrač dugo razmišlja
      cekao = true; glasN = { kad: 'q' + S.i, L: [] }; glasPrati(Glas.cekanje({ dan: dKey, natpis: glasNatpis }));
    }
    const bar = $('#tbar'), sec = $('#secs'), bo = $('#boost');
    if (bar) { bar.firstElementChild.style.clipPath = `inset(0 ${(1 - Math.ceil(left) / SECS) * 100}% 0 0)`; bar.classList.toggle('low', left < 8); }
    if (sec) { sec.textContent = Math.ceil(left); sec.classList.toggle('low', left < 8); }
    if (bo) { const x = BONUS(el); bo.textContent = x > 1 ? `⚡×${XL(x)}` : `×${XL(x)}`; bo.className = 'boost' + (x === 1.15 ? ' mid' : x === 1 ? ' none' : x < 1 ? ' slow' : ''); }
    if (left < 8 && !hurried) { hurried = true; SCN.mood('hurry'); }
    if (left <= 0) { timer = null; if (salje) istek = true; else submit('', true); return; }   // odgovor poslan u zadnji čas još može proći
    timer = requestAnimationFrame(tick);
  };
  timer = requestAnimationFrame(tick);
}
function stopTimer() { if (timer) cancelAnimationFrame(timer); timer = null; }
const popisPokusaja = () => { const L = $('#tried'); if (L) L.innerHTML = tries.map(t => `<li>${esc(t)}</li>`).join(''); };
/* Krivi pokušaj ne zatvara pitanje: igrač pokušava dok ne pogodi, ne odustane ili ne istekne vrijeme. */
function wrongTry(text, msg) {
  if (text) { tries.push(text); tryS.push(Math.round((performance.now() - tStart) / 100) / 10); }
  const err = $('#err'), inp = $('#ans');
  // dio poruke u [[ ]] se skriva kad je tipkovnica otvorena (malo mjesta), ostatak se uvijek vidi
  err.innerHTML = esc(msg).replace(/\[\[(.*?)\]\]/g, '<span class="duze">$1</span>');
  popisPokusaja();
  if (text && tries.length === 1) { const j = joke('krivo'); if (j) $('#jk').innerHTML = jokeHTML(j); }
  inp.value = ''; inp.classList.remove('nope'); void inp.offsetWidth; inp.classList.add('nope'); inp.focus();
  SCN.mood('no', 900);
  // Gospa pomaže nakon svakog krivog odgovora: ruka na rame, pa spusti ruku i nasmiješi se
  if (SCN.gospa && SCN.gospa(450)) { setTimeout(() => SCN.toast('Gospa te ohrabruje.', 5000), 500); }
}
/* ===== MISLIŠ NA X? =====
   Kao u Dokle?: za unos s tipfelerom ili u padežu (Tmoa, u Bariju) sudac predloži jedan odgovor i igra pita „Misliš na X?”.
   Enter ili Da prihvaća prijedlog (šalje se jednokratna oznaka), Esc ili Ne šalje unos kako je napisan (presuđuje judge).
   Pitanje nije krivi pokušaj, a vrijeme teče. Dok igrač piše ništa se ne šalje i ništa se ne otkriva. */
let pit = null, dvo = '';
function pre(html) { const el = $('#pre'); if (el) el.innerHTML = html; }
/* Držana tipka Enter vrijedi kao jedan pritisak, a prijedlog i ponovno slanje tek kad je igrač stigao pročitati pitanje (dvostruki pritisak). */
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); }, true);
const PROCITAJ = 350;
let pitanoU = 0;
function pitaj(u, d) {
  pit = { u, oznaka: d.oznaka }; pitanoU = performance.now(); $('#err').textContent = '';
  pre(`Misliš na <b>${esc(d.prijedlog)}</b>${/\?$/.test(d.prijedlog) ? '' : '?'} <button class="skip" type="button" id="pda">Da</button><button class="skip" type="button" id="pne">Ne, pošalji kako piše</button>`);
  $('#pda').onclick = () => submit(u);
  $('#pne').onclick = posaljiOvako;
  // dodir gumba ne smije oduzeti polju fokus: na mobitelu bi se zatvorila tipkovnica i gumbi bi se pomaknuli ispod prsta
  document.querySelectorAll('#pre button').forEach(b => { b.onpointerdown = b.onmousedown = ev => ev.preventDefault(); });
  const inp = $('#ans'); if (inp) inp.focus({ preventScroll: true });
}
/* Polje prima najviše 80 znakova: od 60 nadalje vidi se koliko je ostalo, da se duga rečenica ne odreže bez znanja. */
function brojZnakova() {
  const inp = $('#ans'), el = $('#qbroj'); if (!inp || !el) return;
  const n = inp.value.length, max = +inp.maxLength || 80;
  el.textContent = n >= max - 20 ? `${n}/${max}` : '';
  el.title = n >= max ? 'Više znakova ne stane u polje.' : '';
  el.classList.toggle('puno', n >= max);
}
/* Poruka uz polje koja ne troši pokušaj (npr. unos bez ijednog slova). */
function napomena(msg) {
  const err = $('#err'), inp = $('#ans'); if (err) err.textContent = msg;
  if (inp) { inp.classList.remove('nope'); void inp.offsetWidth; inp.classList.add('nope'); inp.focus(); }
}
function posaljiOvako() { const inp = $('#ans'); if (inp) submit(inp.value, false, true); }
/* Scena je uvijek preko cijelog ekrana, pa se Gospa vidi i dok igrač piše odgovor (tipkovnica samo umanji scenu). */
async function submit(text, skip, ovako) {
  if (S.phase !== 'q' || salje) return;
  const moja = S, id = S.cats[S.i], clean = skip ? '' : text.trim().replace(/\s+/g, ' ').slice(0, 80);
  if (!skip) {
    if (!clean) return;
    if (!/[\p{L}\p{N}]/u.test(clean)) { napomena('Odgovor treba imati barem jedno slovo.'); return; }
    if (tries.some(t => M.norm(t) === M.norm(clean))) { pit = null; pre(''); wrongTry('', 'Taj je odgovor već bio. Probaj nešto drugo.'); return; }
    if (!ovako && (pit && pit.u === clean || dvo === clean) && performance.now() - pitanoU < PROCITAJ) return;
  }
  const da = !skip && !ovako && pit && pit.u === clean ? pit : null, ne = ovako || dvo === clean && !!clean;
  /* Dok se čeka presuda polje je samo za čitanje (tipkovnica ostaje otvorena), da se novi tekst ne pomiješa s odgovorom na stari. */
  salje = true; const polje = $('#ans'), slobodno = () => { salje = false; if (gumb) gumb.disabled = false; if (polje) polje.readOnly = false; }; if (polje) polje.readOnly = true;
  const gumb = document.querySelector('#f button'), ceka = setTimeout(() => { if (salje) pre('Provjeravam…'); }, 600); if (gumb) gumb.disabled = true;
  let d;
  try { d = skip ? await sud().zavrsi(id) : da ? await sud().potvrdi(id, clean, da.oznaka) : await sud().odgovori(id, clean, ne); }
  catch (e) {
    if (S !== moja) return;
    slobodno();
    if (skip || istek) { bezVeze(e, () => ask()); return; }
    pre(esc(e.mreza ? (e.status >= 500 ? 'Poslužitelj igre trenutačno ne odgovara (nije do tvoje veze). Pritisni Enter da pošalješ ponovno.' : 'Nema veze. Pritisni Enter da pošalješ ponovno.') : e.message)); return;
  } finally { clearTimeout(ceka); }
  if (S !== moja) return;
  slobodno();
  if (!d.rezultat) {
    if (istek) { istek = false; return submit('', true); }
    if (d.stanje === 'pitaj') { dvo = ''; pitaj(clean, d); return; }
    if (d.stanje === 'dvosmisleno') { pit = null; dvo = clean; pitanoU = performance.now(); pre('Tome odgovara više odgovora s popisa. Dopiši još koju riječ ili pošalji ponovno.'); return; }
    pit = null; dvo = ''; pre('');
    if (d.odbijeno === 'oznaka') { pre('Pitanje je isteklo. Pošalji odgovor ponovno.'); return; }
    if (d.odbijeno === 'previse') { wrongTry('', 'Za jednu kategoriju možeš poslati najviše 40 odgovora. Idi dalje gumbom „Ne znam, idem dalje”.'); return; }
    if (d.stanje === 'krivo') wrongTry(clean, d.poruka + ' Pokušaj ponovno!');
    else wrongTry(clean, 'Toga nema na našem popisu. Pokušaj ponovno![[ Ako je ipak točno, priznat ćemo naknadno.]]');
    return;
  }
  const r = Object.assign(d.rezultat, d.primjeri ? { primjeri: d.primjeri } : {}), timeout = d.stanje === 'isteklo';
  pit = null; dvo = ''; pre(''); tries = []; tryS = [];
  stopTimer(); SCN.mood(null);
  const old = S.km; S.res[S.i] = r; S.km = d.km;
  // šala za ovaj odgovor: najviše jedna
  fbJoke = !r.v ? joke('isteklo', timeout ? null : j => !/isteklo|sekund/i.test(j))
    : roadJoke(old, S.km) || once('v:' + r.v, HUM && HUM.vozilo && HUM.vozilo[r.v] && HUM.vozilo[r.v][0]) || (r.x > 1.2 ? joke('brzo') : '');
  S.phase = 'fb'; kutija = !r.v; save();
  const a = document.activeElement; if (a && a.blur) a.blur();
  if (r.v && !reduce) {   // točno: kartica s pitanjem i traka za odgovor se zatvore, a vožnja kreće iza njih; nova kartica se vrati s idućim pitanjem
    zatvoriKarticu().then(() => { if (S.phase === 'fb' && S.res[S.i] === r && !kutija) render(); });
    rideP = celebrate(r, old); return;
  }
  render();
  if (!r.v) { SCN.mood(timeout ? 'sleep' : null); if (!timeout) SCN.mood('no', 700); rideP = null; glasKutija(r, old);
    // kad vrijeme istekne usred pisanja, Enter koji je igrač već pritiskao ne smije preskočiti odgovor
    const b = $('#nx'); if (timeout) setTimeout(() => { if (b.isConnected && document.activeElement === document.body) b.focus({ preventScroll: true }); }, 800); else b.focus({ preventScroll: true });
    return;
  }
  rideP = celebrate(r, old);
}
/* Kartica se zatvori prema gore, traka za odgovor prema dolje; kad stigne iduće pitanje, kartica se opet otvori (ulazKartice). */
let ulazKartice = false;
function zatvoriKarticu() {
  const el = [...document.querySelectorAll('#card .ploca, #card .qdno')];
  el.forEach(x => x.classList.add('zatvara'));
  ulazKartice = true;
  return wait(el.length ? 340 : 0);
}
async function celebrate(r, old) {
  const hot = ['moto', 'heli', 'jet'].includes(r.v);
  SCN.stamp(`<b>${RAR[r.v]}</b><span>${NAME[r.v]} +${r.km} km${r.x > 1 ? ` ⚡×${XL(r.x)}` : ''}</span>`, 1700);
  $('#stamp').classList.toggle('hot', hot);
  SCN.mood('yay', 1250); SCN.confetti(hot ? 70 : 40);
  if (window.Zvuk) Zvuk.nagrada(r.v);   // nagrada za točan odgovor, po razini vozila, s pečatom i konfetima
  // zvuk vozila (zvuk.js) ide u ritmu vožnje; helikopter se čuje već s nagradom, kako dolijeće (1,3 s konfeta,
  // i još 0,7 s ako Isus prvo izađe s puta); iduće pitanje ga stiša
  const zv = !rush && window.Zvuk ? Zvuk.voznja(r.v) : null;
  if (zv) zv('nagrada', 1.3 + (SCN.jIn && r.v !== 'walk' ? .7 : 0), false);
  for (let t = 0; t < 1300 && !rush; t += 100) await wait(100);
  const ride = SCN.ride(r.v, r.km, T[r.v].say, !rush ? zv : null); if (rush) SCN.hurry(5);
  const res = await ride;
  // tek nakon vožnje stiže kutijica s odgovorom, vozilom i kilometrima; scena se pomakne gore da se hodočasnik vidi iznad nje
  if (res && res.passed) r.prosao = { n: res.passed.n, t: res.passed.t };
  if (S.phase === 'fb' && S.res[S.i] === r) { kutija = true; render(); glasKutija(r, old); }
  const nx = $('#nx'); if (nx && (document.activeElement === document.body || !document.activeElement)) nx.focus({ preventScroll: true });
}
async function onNext() {
  if (glasCeka && glasGovori) return;   // glas Isusa ili Gospe se ne preskače
  if (window.Zvuk) Zvuk.stani();
  if (window.Glas) Glas.stani();
  const b = $('#nx'); if (b) b.disabled = true;
  if (rideP) { rush = true; if (SCN.busy) SCN.hurry(5); await rideP; }
  rideP = null; rush = false;
  S.i++;
  if (S.i >= N) kraj();
  else { save(); ask(); }
}
/* Kraj dana: odmah ide karta puta, a kad se zatvori, ispod čeka stranica s rezultatom. Sat završetka (0–23) treba za postignuća
   Rani hodočasnik i Bdjenje; za dnevni put ga računa poslužitelj (po Zagrebu), a ovdje je samo za prikaz do sljedećeg usklađivanja. */
function kraj() {
  S.phase = 'end'; S.sat = new Date().getHours(); SCN.mood(null); save(); cekaKartu = true; rezGotov = false; render();
  if (window.Zvuk && Zvuk.efekt) Zvuk.efekt('kraj_karta');   // karta se rasklopi
  otvoriKartu({ zatvori: 'Nastavi ▶', naZatvori: () => {
    const z = $('#rez'); if (z) { z.scrollTop = 0; z.focus({ preventScroll: true }); }
    // slavlje kao na Duolingu: vatrica, zajedničke vatrice s prijateljima, pa dio slagalice za album (jednom dnevno);
    // karta današnjih hodočasnika i dnevnik puta krenu tek kad slavlje završi, da se ne odvrte iza njega
    const sl = S.mode === 'daily' && !preview && window.Slavlje ? Slavlje.pokreni({ dan: dKey }) : null;
    Promise.resolve(sl).catch(() => { }).then(() => { cekaKartu = false; pokreni(); });
  } });
}
/* Vježba bez ponavljanja: uređaj pamti viđene kategorije (od najstarije prema najnovijoj).
   Poslužitelj najprije daje neviđene, i to one s najmanje podataka; kad su sve viđene, kreće od najdavnije viđenih. */
const SEENKEY = 'hodocasnik2:vidjeno';
const seenGet = () => { const v = store.get(SEENKEY); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; };
function seenAdd(ids) {
  if (preview || !ids || !ids.length) return;
  const set = new Set(ids), L = seenGet().filter(x => !set.has(x)).concat(ids);
  store.set(SEENKEY, L.slice(-500));
}
function freshPick(ids, n) {
  const seen = seenGet(), pos = new Map(seen.map((x, i) => [x, i]));
  const unseen = M.shuffle(ids.filter(x => !pos.has(x)), Math.random), old = ids.filter(x => pos.has(x)).sort((a, b) => pos.get(a) - pos.get(b));
  return unseen.concat(old).slice(0, n);
}
/* Nova igra s poslužitelja: samo ono što treba za prikaz (id, naziv, razine, broj odgovora i dosadašnji rezultati). */
function primi(d) {
  CATS = d.kategorije; byId = Object.fromEntries(CATS.map(c => [c.id, c])); HUM = d.humor || HUM; SRC = 'baza';
  USED = new Set((d.razine_banke || []).map(p => vOf({ razine: p[0] }, p[1])).filter(Boolean));
  const gotove = CATS.filter(c => c.stanje === 'gotovo').length;
  return { igra: d.igra, cats: CATS.map(c => c.id), res: CATS.slice(0, gotove).map(c => c.rezultat), i: gotove, km: d.km };
}
let practiceBusy = false;
async function startPractice() {
  if (practiceBusy) return; practiceBusy = true;
  stopTimer(); finalOverlay(false); if (window.Glas) Glas.stani();
  const javi = t => { practiceBusy = false; const el = $('#cpMsg') || $('.u2pr'); if (el) el.innerHTML = `<p class="ref">${esc(t)}</p>`; };   // ostani gdje jesi
  let nova = null;
  if (!preview) try { nova = primi(await Veza.rpc('put_vjezbe', { p_izbjegni: seenGet() })); } catch (e) { if (e.hint === 'vjezba') { javi(e.message); return; } }
  if (!nova) {
    if (!(await loadFiles())) { javi('Nema veze s poslužiteljem. Provjeri internet i pokušaj ponovno.'); return; }
    nova = { igra: null, cats: freshPick(CATS.map(c => c.id), N), res: [], i: 0, km: 0 };
  } else Veza.probudi();
  practiceBusy = false; seenAdd(nova.cats);
  S = Object.assign({ mode: 'practice', phase: 'start' }, nova);
  seen = new Set(); for (const k in bags) delete bags[k];
  SCN.reset(0); SCN.mood(null);
  begin();
}
function save() {
  if (S.mode !== 'daily') return;
  store.set(SKEY, Object.assign({ cats: S.cats, i: S.phase === 'fb' ? S.i + 1 : S.i, res: S.res, km: S.km, phase: S.phase === 'end' ? 'end' : 'mid' }, S.igra ? { srv: 1, igra: S.igra } : {}, typeof S.sat === 'number' ? { sat: S.sat } : {}));
}
function shareText() {
  const head = S.mode === 'daily' ? `Hodočasnik #${dayNo} · ${today.getDate()}. ${today.getMonth() + 1}. ${today.getFullYear()}.` : 'Hodočasnik · vježba';
  const row = S.cats.map((_, k) => { const r = S.res[k], a = attempts(r); return (r && r.v ? EMO[r.v] : '❌') + (a > 1 || (r && !r.v && a) ? SUP(a) : ''); }).join(' ');
  const total = S.res.reduce((s, r) => s + attempts(r), 0);
  return `${head}\n${row}\n${S.km} / ${GOAL} km · ${stationAt(S.km).n} · pokušaja: ${total}\n${location.origin}${location.pathname}`;
}
/* Podijeli (podijeli.js, u window.KASNIJE): razglednica, story ili tekst s Isusovom rečenicom dana. Bez skripte ostaje stari tekst. */
function podaciDana() {
  const v = window.Profil && Profil.vatre ? Profil.vatre() : { niz: 0 };
  return {
    dan: dayNo, datum: today, lik: window.Ormar && Ormar.lik ? Ormar.lik() : 'm', ime: (window.Profil && Profil.nadimak) || '',
    res: S.cats.map((_, k) => { const r = S.res[k]; return { v: (r && r.v) || null, km: r && r.v ? r.km || 0 : 0, a: attempts(r) }; }),
    km: S.km, niz: v.niz || 0, pratiLink: window.Profil && Profil.pratiLink ? Profil.pratiLink() : null
  };
}
async function dijeli() {
  if (!window.Podijeli) await kasnijeGotovo();
  if (!window.Podijeli) { copyShare(); return; }
  if (window.Glas && Glas.ucitaj) Glas.ucitaj();
  Podijeli.otvori(podaciDana());
}
async function copyShare() {
  const txt = shareText(), msg = $('#cpMsg');
  try { await navigator.clipboard.writeText(txt); msg.innerHTML = '<p class="ref">Kopirano. Zalijepi gdje želiš.</p>'; }
  catch (e) { msg.innerHTML = '<p class="ref">Kopiranje ovdje nije dopušteno. Označi tekst i kopiraj ga ručno:</p><textarea rows="5" id="cpTa"></textarea>'; const ta = $('#cpTa'); ta.value = txt; ta.select(); }
}

/* ===== POKRETANJE ===== */
const how = $('#how');
$('#howBtn').onclick = () => { vehList($('#howVeh')); $('#howNote').textContent = USED.size < 7 ? 'Vozila označena s "uskoro" pojavit će se kad pitanja razvrstamo u sedam razina rijetkosti.' : ''; how.hidden = false; $('#howClose').focus(); };
$('#howClose').onclick = () => { how.hidden = true; };
$('#howOk').onclick = () => { how.hidden = true; };
$('#howUvod').onclick = () => { how.hidden = true; if (window.Prvi) Prvi.pokreni(); };
how.onclick = e => { if (e.target === how) how.hidden = true; };
document.addEventListener('keydown', e => { if (e.key === 'Escape') how.hidden = true; });
window.addEventListener('hashchange', () => location.reload());

/* Javna banka za vježbu bez veze: samo kategorije koje su već bile dnevni put. Dnevne i nove kategorije postoje samo na poslužitelju. */
async function loadFiles() {
  if (SRC === 'datoteke' && CATS.length) return true;
  try {
    const [k, h] = await Promise.all([
      fetch('data/kategorije.json', { cache: 'no-cache' }).then(x => { if (!x.ok) throw new Error(x.status); return x.json(); }),
      fetch('data/humor.json', { cache: 'no-cache' }).then(x => x.ok ? x.json() : null).catch(() => null)]);
    CATS = k.map(M.parse); byId = Object.fromEntries(CATS.map(c => [c.id, c])); HUM = HUM || h; SRC = 'datoteke'; IMK = null;
    USED = new Set(CATS.flatMap(c => c.A.map(e => vOf(c, e.t))).filter(Boolean));
    return CATS.length >= N;
  } catch (e) { return false; }
}
/* ===== NAKNADNO PRIZNATI ODGOVORI =====
   Kad autor ili agent doda odgovor, poslužitelj ponovno presudi nepoznate pokušaje iz zadnjih 7 dana: vozilo prema razini i bonus
   za trenutak kad je pokušaj upisan. Igra ga samo potakne i dohvati priznate kilometre. Rezultat dana smije samo narasti.
   Istraživač: odgovor koji igra nije znala, a agent (Claude) ga je provjerio i dodao u banku. Tko ga je upisao prije nego što je
   dodan, dobiva +100 km i otključava zlatni helikopter u ormaru. */
const ISTR_KM = 100;
const dayBack = i => new Date(Date.parse(dKey + 'T12:00:00Z') - i * 864e5).toISOString().slice(0, 10);
async function naknadno(ceka) {
  if (ceka) await Veza.sudac({ radnja: 'naknadno' }).catch(() => { });
  return Veza.rpc('moja_priznanja', {}).catch(() => []);
}
function lateToast(won) {
  const when = d => d === dKey ? '' : d === dayBack(1) ? 'jučer · ' : `${+d.slice(8)}. ${+d.slice(5, 7)}. · `;
  const el = document.createElement('div');
  const ist = won.some(w => w.ist);
  el.className = 'late' + (ist ? ' ist' : ''); el.setAttribute('role', 'status');
  el.innerHTML = `${ist ? '<i class="golub" aria-hidden="true"></i>' : ''}<b>${ist ? 'Istraživač!' : 'Naknadno priznato'}</b><ul>${won.map(w => `<li>${when(w.d)}${esc(w.k)}: „${esc(w.inp)}”${M.norm(w.inp) !== M.norm(w.a) ? ` (${esc(w.a)})` : ''} <strong>+${w.plus} km</strong>${w.ist ? ' <span class="ref">s nagradom Istraživač</span>' : ''}</li>`).join('')}</ul>
    <p>${ist ? `Pronašao si točan odgovor koji igra još nije znala. Provjerili smo ga i dodali u igru, a ti dobivaš +${ISTR_KM} km i zlatni helikopter u Ormaru.` : 'Dodali smo odgovor koji igra prije nije prepoznala.'} Kilometri su dodani tvom putu toga dana, s bonusom za brzinu kad si ga upisao.</p>
    <button class="btn gold" type="button">Hvala!</button>`;
  el.querySelector('button').onclick = () => el.remove();
  document.body.append(el);
  if (ist && window.Zvuk && Zvuk.efekt) Zvuk.efekt('istrazivac', { nakonDodira: true });
  if (ist && window.Ormar && Ormar.osvjezi) Ormar.osvjezi();
}
/* Novi dan u ponoć: ako je stranica ostala otvorena preko ponoći, učitaj novi put čim igrač nije usred pitanja. */
if (!preview) setInterval(() => {
  if (keyOf(new Date()) !== dKey && document.visibilityState === 'visible' && ['start', 'end', 'wait'].includes(S.phase)) location.reload();
}, 30000);
document.addEventListener('visibilitychange', () => {
  if (!preview && document.visibilityState === 'visible' && keyOf(new Date()) !== dKey && ['start', 'end', 'wait'].includes(S.phase)) location.reload();
});
async function boot() {
  let d = null, gr = null;
  if (!preview && !beforeStart) try { d = await Veza.rpc('put_dana', { p_dan: dKey, p_stara: staraIgra() }); } catch (e) { gr = e; }
  /* Profil hodočasnika usklađuje se tek kad je dan učitan. Ako s drugog uređaja stigne današnji završeni put, stranica se smije
     ponovno učitati samo dok igrač nije usred pitanja. */
  const profil = () => { if (window.Profil) Profil.pokreni({ igra: () => S.mode === 'daily' ? S.igra : null, od: d && d.posluzitelj_od, mozeOsvjeziti: () => ['start', 'end', 'wait'].includes(S.phase) && S.mode === 'daily' }); };
  if (!d) {
    if (!(await loadFiles())) { $('#card').innerHTML = '<h2>Igra se nije učitala</h2><p>Provjeri internetsku vezu i osvježi stranicu.</p>'; pokazi(); return; }
    S.cats = M.dayCats(dKey, CATS, {}, N);
    if (!preview) {   // bez veze nema dnevnog puta: samo vježba na već odigranim kategorijama
      const sv = store.get(SKEY);
      S.phase = 'wait'; S.km = sv && sv.srv ? sv.km || 0 : 0;
      if (gr) S.razlog = `${sv && sv.srv && sv.km ? `Danas imaš ${sv.km} km i sve je spremljeno. ` : ''}${gr.hint === 'dan' ? 'Dnevni put nije dostupan za datum na ovom uređaju. Provjeri datum i vrijeme.' : gr.hint === 'provjera' ? 'Provjera da nisi robot nije prošla. Ako koristiš blokadu skripti, dopusti challenges.cloudflare.com, pa pokušaj ponovno.' : 'Dnevni put trenutačno nije dostupan.'} Možeš vježbati na kategorijama prošlih dana, a rezultat vježbe se ne broji.`;
      render(); pokazi(); if (!gr) profil(); return;
    }
    render(); pokazi(); return;
  }
  Object.assign(S, primi(d)); seenAdd(S.cats);
  if (typeof d.sat === 'number') S.sat = d.sat;
  S.phase = d.gotovo ? 'end' : 'start';
  S.res.forEach(x => x && x.v && seen.add('v:' + x.v));
  SCN.reset(S.km); save();
  const traje = CATS.some(c => c.stanje === 'traje');
  if (traje) ask().then(pokazi); else { render(); pokazi(); }
  if (!d.gotovo) { Veza.probudi(); if (window.Glas) Glas.ucitaj(); }
  /* Završeni dani i naknadno priznati kilometri stižu nakon prikaza, da igra ne čeka. */
  const won = await naknadno(d.naknadno_ceka), novi = await Veza.uskladi(d.posluzitelj_od).catch(() => []);
  if (novi.length && window.Ormar && Ormar.osvjezi) Ormar.osvjezi();
  if (novi.length && window.Album) Album.osvjezi();
  if (won.some(w => w.d === dKey) && ['start', 'end'].includes(S.phase) && S.mode === 'daily') {
    const x = await Veza.rpc('put_dana', { p_dan: dKey }).catch(() => null);
    if (x && ['start', 'end'].includes(S.phase) && S.mode === 'daily') { Object.assign(S, primi(x)); SCN.reset(S.km); save(); render(); }
  }
  if (won.length) lateToast(won);
  profil();
}
/* Na sporim mobitelima kraj dana (karta, slavlje sa zajedničkim vatricama, album) zna zapeti dok se slike učitaju.
   Zato ih igra tiho učita i dekodira u pozadini dok igrač odgovara: posao po posao, samo kad je preglednik besposlen,
   s predahom između. Uz uštedu podataka (Save-Data) unaprijed ide samo karta, ostalo kad zatreba. */
(function pozadina() {
  if (preview) return;
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 4000 }) : f => setTimeout(f, 400);
  const stedi = !!(navigator.connection && navigator.connection.saveData);
  const poslovi = [() => window.Karta && Karta.pripremi && Karta.pripremi(), () => window.Album && Album.pripremi && Album.pripremi(stedi)];
  if (!stedi) poslovi.push(() => window.Slavlje && Slavlje.pripremi && Slavlje.pripremi());
  let i = 0;
  const dalje = () => { if (i >= poslovi.length) return; const p = poslovi[i++]; idle(() => { Promise.resolve().then(p).catch(() => { }).then(() => setTimeout(dalje, 800)); }); };
  // karta, album i slavlje učitavaju se tek kad je igra spremna (KASNIJE), pa priprema čeka njih, a onda još 4 s
  const kreni = () => kasnije().then(() => setTimeout(dalje, 4000));
  if (document.readyState === 'complete') kreni(); else addEventListener('load', kreni, { once: true });
})();
/* Samo za pregled izgleda (#dan-…), bez pitanja i odgovora. U igri je nema. */
if (preview) window.HOD = { get faza() { return S.phase; }, get i() { return S.i; }, get km() { return S.km; }, get izvor() { return SRC; } };
boot().catch(pokazi);
if ('serviceWorker' in navigator && !preview && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1'))
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
}
