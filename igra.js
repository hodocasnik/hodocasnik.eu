/* Hodočasnik: tijek igre. Pitanja, raspored i šale dolaze iz baze (Supabase), a pričuva su data/kategorije.json, data/raspored.json i data/humor.json.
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
/* Baza igre (Supabase, Frankfurt): današnji put, vježba i anonimni upisi.
   Ako baza ne odgovori (ili je stranica u okruženju koje je ne dopušta), igra radi iz datoteka u data/. */
const DB = { url: 'https://tmpfbnpftxolfasczxed.supabase.co', key: 'sb_publishable_ufx6n1lR9Zxmdm0ZQWVnLg_s8kXQPXM' };
let SRC = 'datoteke', DBOK = false, DBVER = null; // DBOK: baza je odgovorila pri pokretanju, pa ima smisla slati upise
function rpc(fn, args, ms) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), ms || 5000) : 0;
  const send = fn === 'zabiljezi' || fn === 'zavrsi_put';
  return fetch(DB.url + '/rest/v1/rpc/' + fn, { method: 'POST', keepalive: send, signal: ctl ? ctl.signal : undefined,
    headers: { apikey: DB.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) })
    .then(x => { if (!x.ok) throw new Error('baza ' + x.status); return x.status === 204 ? null : x.json(); })
    .finally(() => { if (t) clearTimeout(t); });
}
const newId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const SKEY = 'hodocasnik2:' + dKey + (preview ? ':pregled' : '');
/* Odmah, prije čekanja baze: današnji napredak spremljen u pregledniku. Scena (i gornja traka preko
   SCN.onFrame) odmah stoji na pravom kilometru, pa ne kreće iz Rima i ne skače kad stignu podaci. */
let rano = 0;
{ const sv = store.get(SKEY); if (sv && sv.km > 0) SCN.reset(rano = Math.min(GOAL, sv.km)); }
/* Ekran za učitavanje (index.html) nestaje tek kad je igra iscrtana u konačnom stanju. */
const pokazi = () => requestAnimationFrame(() => requestAnimationFrame(() => { const u = $('#ucitavanje'); if (u) u.classList.add('gotovo'); }));
/* Slučajna oznaka igre vrijedi jedan dan na jednom uređaju: upisi se ne mogu povezati s drugim danima. */
function dayId() { const k = 'hodocasnik2:igra:' + dKey; let v = store.get(k); if (!v) { v = newId(); store.set(k, v); } return v; }
/* p i pp: prijedlog „Misliš na X?” uz pokušaj i je li prihvaćen. Baza ih zasad preskače (zabiljezi čita samo svoja
   polja); bilježit će se kad se primijeni prijedlog u docs/prijedlog-potvrde.sql. */
function logTries(c, r, timeout, pr = [], kraj = null) {
  if (preview || !DBOK || !c) return;
  const L = (r.tries || []).map((t, k) => { const m = M.judge(c, t), s = r.ts && r.ts[k] != null ? Math.min(60, r.ts[k]) : undefined; const o = { u: t.slice(0, 80), i: m && m.kind === 'w' ? 'krivo_poznato' : 'nepoznato', s }; if (pr[k]) { o.p = pr[k].slice(0, 160); o.pp = false; } return o; });
  L.push(r.v ? Object.assign({ u: (r.inp || '').slice(0, 80), i: 'tocno', o: r.a, r: r.t, s: Math.min(60, r.s), km: r.km }, kraj || {}) : { u: '', i: timeout ? 'isteklo' : 'preskoceno' });
  rpc('zabiljezi', { p: { dan: dKey, nacin: S.mode === 'daily' ? 'dnevni' : 'vjezba', igra: S.mode === 'daily' ? dayId() : S.igra, kategorija: c.id, pokusaji: L.slice(-40) } }).catch(() => {});
}
function logEnd() {
  if (preview || !DBOK) return;
  rpc('zavrsi_put', { p: { dan: dKey, nacin: S.mode === 'daily' ? 'dnevni' : 'vjezba', igra: S.mode === 'daily' ? dayId() : S.igra,
    km: S.km, tocnih: S.res.filter(r => r && r.v).length, pokusaja: S.res.reduce((s, r) => s + attempts(r), 0) } }).catch(() => {});
}

let CATS = [], byId = {}, RASP = {}, HUM = null, USED = new Set(['walk', 'bike', 'moto', 'heli']);
let S = { mode: 'daily', phase: 'start', cats: [], i: 0, res: [], km: 0 };
let timer = null, tStart = 0, tries = [], tryS = [], tryP = [], hurried = false, rideP = null, fbJoke = '', rush = false;
let kutija = false;   // rezultat pitanja: kutijica s odgovorom stiže tek nakon vožnje (kao u Dokle?)
let seen = new Set();                 // šale i vozila koji su se danas već pojavili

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
  while (bags[key].length) { const j = bags[key].pop(); if (!seen.has(j)) { seen.add(j); return j; } }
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

/* ===== PRIKAZ ===== */
let shownKm = -1;
let shownZ = null;
SCN.onFrame = (km, z) => {
  const k = Math.round(km);
  if (z && z !== shownZ) { shownZ = z; shownKm = -1; }
  if (k === shownKm) return; shownKm = k;
  $('#kmNow').innerHTML = `${k}<span class="od"> / ${GOAL}</span> km`;
  const nx = nextSt(km), at = stationAt(km);
  $('#mjesto').textContent = `${at.n} · ${(z || SCN.zoneAt(km)).n}`;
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
function otvoriKartu(o = {}) {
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
  const c = byId[S.cats[S.i]], head = `<div class="meta"><span>Kategorija ${S.i + 1} od ${N}${S.phase === 'cd' ? '' : `<span class="chip">${esc(c.k)}</span>`}</span></div>`;
  if (S.phase === 'cd') {
    C.innerHTML = PL('qban', `${head}<p class="cd" id="cd" aria-live="assertive"></p><p class="ref">Vrijeme kreće kad se pojavi pitanje.</p>`); return;
  }
  if (S.phase === 'q') {
    C.innerHTML = PL('qban', `${head}<p class="q">${esc(c.q)}</p><p class="err" id="err" role="status" aria-live="assertive"></p><div id="jk"></div><ul class="tried" id="tried" aria-label="Dosadašnji pokušaji"></ul>`)
    + `<div class="dno qdno">
    <form id="f" autocomplete="off"><span class="secs" id="secs" aria-label="Preostale sekunde">${SECS}</span><input type="text" id="ans" aria-label="Tvoj odgovor" placeholder="odgovor" maxlength="80" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="btn" type="submit">Odgovori</button></form>
    <p class="qpre" id="pre" role="status" aria-live="assertive"></p>
    <div class="qhint"><button class="skip" id="skip" type="button">Ne znam, idem dalje</button><span class="boost" id="boost">⚡×1,3</span></div></div>`;
    $('#f').onsubmit = e => { e.preventDefault(); submit($('#ans').value); };
    $('#ans').oninput = () => { if (pit || dvo) { pit = null; dvo = ''; pre(''); } };
    $('#f').parentNode.onkeydown = e => { if (e.key === 'Escape' && pit) { e.preventDefault(); e.stopPropagation(); posaljiOvako(); } };
    $('#skip').onclick = () => submit('', true);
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
    const primjeri = !r.v ? [1, 2, 3, 4, 5, 6, 7].flatMap(t => c.A.filter(e => e.t === t).slice(0, 1)).slice(0, 4).map(e => esc(e.n)).join(', ') : '';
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
      ${jokeHTML(fbJoke)}
      <div class="gumbi"><button class="btn gold" id="nx" type="button">${zadnje ? 'Vidi svoj put' : 'Dalje'} ▶</button></div>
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
function popisOdgovora(d) {
  const box = d.querySelector('.odgv'); if (!box || box.dataset.gotovo) return; box.dataset.gotovo = '1';
  const k = +d.dataset.k, cc = byId[S.cats[k]], r = S.res[k];
  const L = cc.A.map(e => ({ e, v: vOf(cc, e.t) })).filter(x => x.v).sort((a, b) => a.e.t - b.e.t || a.e.n.localeCompare(b.e.n, 'hr'));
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
      <p class="u2kick">${ceka ? 'Uskoro prvi dnevni put' : dnevni ? `Dan ${dayNo}${lit ? ` · ${esc(lit)}` : ''}` : 'Vježba · nasumične kategorije'}</p>
      <p class="u2stih">„Dođite i vidjet ćete.” <small>Iv 1,39</small></p>
    </div>
    <div class="u2nas"><h2>Hodočasnik</h2><p>Dnevni kviz o katoličkoj vjeri</p></div>
    <div class="u2dno">
      ${S.i ? `<p class="u2nast"><b>Nastavi put iz ${esc(stationAt(S.km).g)}.</b> ${S.i} od ${N} kategorija, ${S.km} km.</p>` : ''}
      ${ceka ? '<p class="u2pr">Prvi dnevni put kreće u nedjelju, 29. studenoga. Do tada možeš vježbati.</p>'
        : `<div class="u2red"><span>${dnevni ? `Danas ${N} postaja` : `${N} postaja`}</span><span class="u2kam" aria-hidden="true">${kamen}</span></div>
      <p class="u2pr">Upiši odgovor. Rjeđi odgovor, brže vozilo.</p>`}
      ${dnevni && !preview && window.Profil ? Profil.poticaj() : ''}
      ${ceka ? '<button class="btn u2go" id="prac" type="button">Vježbaj</button>' : `<button class="btn u2go" id="go" type="button">${S.i ? 'Nastavi put' : 'Kreni na put'}</button>`}
      <div class="u2veze"><button class="u2link" id="uProf" type="button">${IK_PROFIL}<span>${nad ? esc(nad) : 'Napravi profil'}</span></button><button class="u2link" id="uHow" type="button">Kako se igra?</button></div>
    </div></div>`;
  $('#uProf').onclick = () => { if (window.Profil) Profil.otvori(); };
  $('#uHow').onclick = () => { const b = $('#howBtn'); if (b) b.click(); };
  const g = $('#go'); if (g) g.onclick = begin;
  const p = $('#prac'); if (p) p.onclick = startPractice;
}
/* Kraj dana: stranica s rezultatom (dolazi nakon karte). Veliki kilometri, ormar, dnevnik puta po kategorijama, vatrica,
   kopiranje i dijeljenje, vježba, odbrojavanje do novog puta, svi odgovori i prijatelji. */
let sutraT = null;
function renderKraj(C) {
  const at = stationAt(S.km), z = SCN.zoneAt(S.km), dnevni = S.mode === 'daily' && !preview, tocnih = S.res.filter(r => r && r.v).length;
  const maxKm = Math.max(1, ...S.res.map(r => (r && r.km) || 0));
  const graf = S.cats.map((id, k) => {
    const r = S.res[k], ok = r && r.v;
    return `<li class="${ok ? '' : 'ne'}"><span class="n">${k + 1}</span><span class="st"><i class="${ok ? '' : 'ne'}" style="width:${ok ? Math.max(3, r.km / maxKm * 100) : 0}%"></i></span><span class="km2">${ok ? `${EMO[r.v]} +${r.km}` : '0'}</span></li>`;
  }).join('');
  // odgovori dana (kao u Dokle?): kategorija s tvojim odgovorom; klikom se otvore oznake vozila, tražilica i svi točni odgovori
  const odgovori = S.cats.map((id, k) => {
    const cc = byId[id], r = S.res[k], ok = r && r.v;
    return `<li class="${ok ? '' : 'ne'}"><details data-k="${k}"><summary><span class="oik">${ok ? `<img src="${ikona(r.v)}" alt="${NAME[r.v]}">` : '✗'}</span><span class="kat"><small>${k + 1}. ${esc(cc.k)}</small>${ok ? esc(r.a) : r && r.inp ? `<i>${esc(r.inp)}</i>` : '<i>bez odgovora</i>'}</span><span class="kmc">+${ok ? r.km : 0}</span></summary><div class="odgv"></div></details></li>`;
  }).join('');
  C.innerHTML = `<div class="rez" id="rez" tabindex="-1"><div class="rezc">
    <p class="rezt">${S.mode === 'daily' ? `Hodočasnik · dan #${dayNo}` : 'Hodočasnik · vježba'}</p>
    <p class="rezkm">${S.km}<span> / ${GOAL} km</span></p>
    <p class="rezgdje">${S.km >= GOAL ? 'Stigli ste u Jeruzalem! Krist je uskrsnuo!' : `Danas ste stigli do ${esc(at.g)}`} · ${esc(z.n)} · ${tocnih} od ${N} točno</p>
    <p class="arrive"><b>${esc(at.n)}:</b> ${esc(at.t)}</p>
    <div id="ormarKraj"></div>
    <h3 class="rezh">Dnevnik puta <small>km po kategoriji</small></h3>
    <ol class="graf">${graf}</ol>
    <div id="vatraKraj" style="margin-top:18px"></div>
    <div class="rezgumbi"><button class="btn gold" id="cp" type="button">Kopiraj rezultat</button><button class="btn line" id="dijeli" type="button">Podijeli…</button></div>
    <button class="btn tirk" id="prac" type="button">${S.mode === 'daily' ? 'Vježbaj dalje ∞' : 'Nova vježba ∞'}</button>
    <button class="btn line mal" id="kartaBtn" type="button">Put na karti</button>
    <div id="cpMsg"></div>
    ${dnevni ? '<p class="sutra" id="sutra"></p>' : ''}
    <h3 class="rezh">Odgovori <small>dodirni kategoriju</small></h3>
    <ol class="trenuci odgovori">${odgovori}</ol>
    <p class="note" style="margin-top:16px"><b>Tko je cijelo vrijeme upravljao?</b> Uzdaj se u Gospodina svim srcem i on će ravnati tvoje staze (usp. Izr 3,5-6).</p>
    ${jokeHTML(HUM && HUM.kraj && HUM.kraj[0])}
    ${window.Profil ? '<h3 class="rezh">Prijatelji</h3><button class="btn line" id="prijBtn" type="button">Igraj s obitelji i prijateljima ▶</button>' : ''}
    ${FOOT}</div></div>`;
  $('#cp').onclick = copyShare; $('#prac').onclick = startPractice; $('#kartaBtn').onclick = () => otvoriKartu();
  $('#dijeli').onclick = async () => { const text = shareText(); if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } copyShare(); };
  const pb = $('#prijBtn'); if (pb) pb.onclick = () => Profil.otvori();
  C.querySelectorAll('.odgovori details').forEach(d => d.addEventListener('toggle', () => { if (d.open) popisOdgovora(d); }));
  if (window.Profil) Profil.kraj($('#vatraKraj'), dnevni);
  if (window.Ormar) Ormar.kraj($('#ormarKraj'), dnevni, dKey);
  clearInterval(sutraT);
  if (dnevni) {
    const tick = () => { const el = $('#sutra'); if (!el) { clearInterval(sutraT); return; } const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), d = Math.max(0, Math.floor((m - n) / 1000));
      el.textContent = `Novi put za ${pad(Math.floor(d / 3600))}:${pad(Math.floor(d / 60) % 60)}:${pad(d % 60)}`; };
    tick(); sutraT = setInterval(tick, 1000);
  }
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
  if (S.i === 0 && !reduce) {
    S.phase = 'cd'; render();
    for (const n of ['3', '2', '1', 'Kreni!']) { const el = $('#cd'); if (!el || S.phase !== 'cd') return; el.textContent = n; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; await wait(n === 'Kreni!' ? 480 : 600); }
    if (S.phase !== 'cd') return;
  }
  ask();
}
function ask() { S.phase = 'q'; tries = []; tryS = []; tryP = []; pit = null; dvo = ''; odbijen = null; kraj = null; render(); SCN.mood('think'); startTimer(); }
function startTimer() {
  stopTimer(); tStart = performance.now(); hurried = false;
  const tick = () => {
    const el = (performance.now() - tStart) / 1000, left = Math.max(0, SECS - el);
    const bar = $('#tbar'), sec = $('#secs'), bo = $('#boost');
    if (bar) { bar.firstElementChild.style.clipPath = `inset(0 ${(1 - Math.ceil(left) / SECS) * 100}% 0 0)`; bar.classList.toggle('low', left < 8); }
    if (sec) { sec.textContent = Math.ceil(left); sec.classList.toggle('low', left < 8); }
    if (bo) { const x = BONUS(el); bo.textContent = x > 1 ? `⚡×${XL(x)}` : `×${XL(x)}`; bo.className = 'boost' + (x === 1.15 ? ' mid' : x === 1 ? ' none' : x < 1 ? ' slow' : ''); }
    if (left < 8 && !hurried) { hurried = true; SCN.mood('hurry'); }
    if (left <= 0) { timer = null; submit('', true, true); return; }
    timer = requestAnimationFrame(tick);
  };
  timer = requestAnimationFrame(tick);
}
function stopTimer() { if (timer) cancelAnimationFrame(timer); timer = null; }
/* Krivi pokušaj ne zatvara pitanje: igrač pokušava dok ne pogodi, ne odustane ili ne istekne vrijeme. */
function wrongTry(text, msg) {
  if (text) { tries.push(text); tryS.push(Math.round((performance.now() - tStart) / 100) / 10); tryP.push(odbijen); odbijen = null; }   // bez teksta: samo poruka, ne broji se
  const err = $('#err'), inp = $('#ans'), list = $('#tried');
  // dio poruke u [[ ]] se skriva kad je tipkovnica otvorena (malo mjesta), ostatak se uvijek vidi
  err.innerHTML = esc(msg).replace(/\[\[(.*?)\]\]/g, '<span class="duze">$1</span>');
  list.innerHTML = tries.map(t => `<li>${esc(t)}</li>`).join('');
  if (text && tries.length === 1) { const j = joke('krivo'); if (j) $('#jk').innerHTML = jokeHTML(j); }
  inp.value = ''; inp.classList.remove('nope'); void inp.offsetWidth; inp.classList.add('nope'); inp.focus();
  SCN.mood('no', 900);
  // Gospa pomaže nakon svakog krivog odgovora: ruka na rame, pa pokaže prema Isusu (usp. Iv 2,5)
  if (SCN.gospa && SCN.gospa(450)) { setTimeout(() => SCN.toast('Gospa te ohrabruje i pokazuje prema Isusu (usp. Iv 2,5).', 6000), 500); }
}
/* ===== MISLIŠ NA X? =====
   Kao u Dokle?: kad se pošalje unos s tipfelerom ili u padežu (Tmoa, u Bariju), motor (Motor.pregled) predloži odgovor
   i pita „Misliš na X?”. Enter ili Da prihvaća prijedlog, Esc ili Ne šalje unos kako je napisan (presuđuje judge).
   Pitanje nije krivi pokušaj, a vrijeme teče. Dok igrač piše nema pregleda: ovdje bi otkrivao je li odgovor točan
   prije slanja (Iz prve, broj pokušaja). Imenik su imena iz kategorija koje igra ima, da se tuđe ime ne „ispravi”. */
let pit = null, dvo = '', IMK = null, odbijen = null, kraj = null;
const imenik = () => !M.imenik ? null : IMK && IMK.n === CATS.length ? IMK.s : (IMK = { n: CATS.length, s: M.imenik(CATS) }).s;
function pre(html) { const el = $('#pre'); if (el) el.innerHTML = html; }
/* Držana tipka Enter vrijedi kao jedan pritisak, a prijedlog i ponovno slanje tek kad je igrač stigao pročitati pitanje (dvostruki pritisak). */
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); }, true);
const PROCITAJ = 350;
let pitanoU = 0;
function pitaj(u, e) {
  pit = { u, e }; pitanoU = performance.now(); $('#err').textContent = '';
  pre(`Misliš na <b>${esc(e.n)}</b>${/\?$/.test(e.n) ? '' : '?'} <button class="skip" type="button" id="pda">Da</button><button class="skip" type="button" id="pne">Ne, pošalji kako piše</button>`);
  $('#pda').onclick = () => submit(u);
  $('#pne').onclick = posaljiOvako;
  // dodir gumba ne smije oduzeti polju fokus: na mobitelu bi se zatvorila tipkovnica i gumbi bi se pomaknuli ispod prsta
  document.querySelectorAll('#pre button').forEach(b => { b.onpointerdown = b.onmousedown = ev => ev.preventDefault(); });
  const inp = $('#ans'); if (inp) inp.focus({ preventScroll: true });
}
function posaljiOvako() { const inp = $('#ans'); if (inp) submit(inp.value, false, false, true); }
/* Scena je uvijek preko cijelog ekrana, pa se Gospa vidi i dok igrač piše odgovor (tipkovnica samo umanji scenu). */
function submit(text, skip, timeout, ovako) {
  if (S.phase !== 'q') return;
  const c = byId[S.cats[S.i]]; let r;
  if (skip) r = { v: null, km: 0, inp: '', why: timeout ? 'Vrijeme je isteklo.' : 'Preskočeno.' };
  else {
    const clean = text.trim();
    if (!clean) return;
    if (tries.some(t => M.norm(t) === M.norm(clean))) { pit = null; pre(''); wrongTry('', 'Taj je odgovor već bio. Probaj nešto drugo.'); return; }
    if (!ovako && (pit && pit.u === clean || dvo === clean) && performance.now() - pitanoU < PROCITAJ) return;
    let m; kraj = null; odbijen = ovako && pit ? pit.e.n : null;
    if (pit && pit.u === clean && !ovako) { m = { kind: 'a', e: pit.e }; kraj = { p: pit.e.n.slice(0, 160), pp: true }; }   // „Misliš na X?” → da
    else {
      const p = ovako || !M.pregled ? null : M.pregled(c, clean, imenik());
      if (p && p.stanje === 'pitaj') { pitaj(clean, p.e); return; }
      if (p && p.stanje === 'dvosmisleno' && dvo !== clean) { dvo = clean; pitanoU = performance.now(); pre('Tome odgovara više odgovora s popisa. Dopiši još koju riječ ili pošalji ponovno.'); return; }
      m = p && p.stanje === 'tocno' ? { kind: 'a', e: p.e, multi: p.multi } : M.judge(c, clean);
    }
    pit = null; dvo = ''; pre('');
    if (!m || m.kind === 'none') { wrongTry(clean, 'Toga nema na našem popisu. Pokušaj ponovno![[ Ako je ipak točno, priznat ćemo naknadno.]]'); return; }
    if (m.kind === 'w') { wrongTry(clean, m.m + ' Pokušaj ponovno!'); return; }
    const sec = Math.round((performance.now() - tStart) / 100) / 10, x = BONUS(sec), v = vOf(c, m.e.t);
    r = { v, t: m.e.t, a: m.e.n, r: m.e.r, note: (m.multi ? 'U odgovoru je više pojmova, pa brojimo najčešći. ' : '') + m.e.note, inp: clean, s: sec, x, km: Math.round(kmOf(v) * x) };
  }
  if (odbijen && r.v) kraj = { p: odbijen.slice(0, 160), pp: false };   // Ne, a judge je ipak prepoznao unos
  r.tries = tries.slice(); r.ts = tryS.slice(); const pr = tryP.slice(); tries = []; tryS = []; tryP = []; odbijen = null;
  logTries(c, r, timeout, pr, kraj);
  stopTimer(); SCN.mood(null);
  const old = S.km; S.res[S.i] = r; S.km = Math.min(GOAL, S.km + r.km);
  // šala za ovaj odgovor: najviše jedna
  fbJoke = !r.v ? joke('isteklo', timeout ? null : j => !/isteklo|sekund/i.test(j))
    : roadJoke(old, S.km) || once('v:' + r.v, HUM && HUM.vozilo && HUM.vozilo[r.v] && HUM.vozilo[r.v][0]) || (r.x > 1.2 ? joke('brzo') : '');
  S.phase = 'fb'; kutija = !r.v; save();
  const a = document.activeElement; if (a && a.blur) a.blur();
  render();
  if (!r.v) { SCN.mood(timeout ? 'sleep' : null); if (!timeout) SCN.mood('no', 700); rideP = null;
    // kad vrijeme istekne usred pisanja, Enter koji je igrač već pritiskao ne smije preskočiti odgovor
    const b = $('#nx'); if (timeout) setTimeout(() => { if (b.isConnected && document.activeElement === document.body) b.focus({ preventScroll: true }); }, 800); else b.focus({ preventScroll: true });
    return;
  }
  rideP = celebrate(r, old);
}
async function celebrate(r, old) {
  const hot = ['moto', 'heli', 'jet'].includes(r.v);
  SCN.stamp(`<b>${RAR[r.v]}</b><span>${NAME[r.v]} +${r.km} km${r.x > 1 ? ` ⚡×${XL(r.x)}` : ''}</span>`, 1700);
  $('#stamp').classList.toggle('hot', hot);
  SCN.mood('yay', 1250); SCN.confetti(hot ? 70 : 40);
  for (let t = 0; t < 1300 && !rush; t += 100) await wait(100);
  const ride = SCN.ride(r.v, r.km, T[r.v].say); if (rush) SCN.hurry(5);
  const res = await ride;
  // tek nakon vožnje stiže kutijica s odgovorom, vozilom i kilometrima; scena se pomakne gore da se hodočasnik vidi iznad nje
  if (res && res.passed) r.prosao = { n: res.passed.n, t: res.passed.t };
  if (S.phase === 'fb' && S.res[S.i] === r) { kutija = true; render(); }
  const nx = $('#nx'); if (nx && (document.activeElement === document.body || !document.activeElement)) nx.focus({ preventScroll: true });
}
async function onNext() {
  const b = $('#nx'); if (b) b.disabled = true;
  if (rideP) { rush = true; if (SCN.busy) SCN.hurry(5); await rideP; }
  rideP = null; rush = false;
  S.i++;
  if (S.i >= N) {
    // kraj dana: odmah ide karta puta, a kad se zatvori, ispod čeka stranica s rezultatom
    // sat završetka (0–23) treba za postignuća Rani hodočasnik i Bdjenje na profilu; točno vrijeme se ne sprema
    S.phase = 'end'; S.sat = new Date().getHours(); SCN.mood(null); save(); render(); logEnd();
    otvoriKartu({ zatvori: 'Rezultat ▶', naZatvori: () => { const z = $('#rez'); if (z) { z.scrollTop = 0; z.focus({ preventScroll: true }); } } });
  }
  else { save(); ask(); }
}
/* Vježba bez ponavljanja: uređaj pamti viđene kategorije (od najstarije prema najnovijoj).
   Baza najprije daje neviđene, i to one s najmanje podataka; kad su sve viđene, kreće od najdavnije viđenih. */
const SEENKEY = 'hodocasnik2:vidjeno';
const seenGet = () => { const v = store.get(SEENKEY); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; };
function seenAdd(ids) {
  if (preview || !ids || !ids.length) return;
  const set = new Set(ids), L = seenGet().filter(x => !set.has(x)).concat(ids);
  store.set(SEENKEY, L.slice(-500));
}
function freshPick(ids, n) {
  const seen = seenGet(), pos = new Map(seen.map((x, i) => [x, i])), today = new Set(RASP && RASP[dKey] || []);
  const unseen = M.shuffle(ids.filter(x => !pos.has(x)), Math.random), old = ids.filter(x => pos.has(x)).sort((a, b) => pos.get(a) - pos.get(b));
  return unseen.filter(x => !today.has(x)).concat(unseen.filter(x => today.has(x)), old).slice(0, n);
}
async function practiceCats() {
  if (SRC === 'baza') {
    try {
      const d = await rpc('nova_vjezba', { p_broj: N, p_izbjegni: seenGet() });
      const L = ((d && d.kategorije) || []).map(M.parse);
      if (L.length >= N) { L.forEach(c => { if (!byId[c.id]) CATS.push(c); byId[c.id] = c; }); return L.slice(0, N).map(c => c.id); }
    } catch (e) { }
    if (await loadFiles()) SRC = 'datoteke';
  }
  return freshPick(CATS.map(c => c.id), N);
}
let practiceBusy = false;
async function startPractice() {
  if (practiceBusy) return; practiceBusy = true;
  stopTimer(); finalOverlay(false);
  const cats = await practiceCats(); practiceBusy = false; seenAdd(cats);
  S = { mode: 'practice', phase: 'start', cats, i: 0, res: [], km: 0, igra: newId() };
  seen = new Set(); for (const k in bags) delete bags[k];
  SCN.reset(0); SCN.mood(null);
  begin();
}
function save() {
  if (S.mode !== 'daily') return;
  store.set(SKEY, Object.assign({ cats: S.cats, i: S.phase === 'fb' ? S.i + 1 : S.i, res: S.res, km: S.km, phase: S.phase === 'end' ? 'end' : 'mid' }, typeof S.sat === 'number' ? { sat: S.sat } : {}));
}
function shareText() {
  const head = S.mode === 'daily' ? `Hodočasnik #${dayNo} · ${today.getDate()}. ${today.getMonth() + 1}. ${today.getFullYear()}.` : 'Hodočasnik · vježba';
  const row = S.cats.map((_, k) => { const r = S.res[k], a = attempts(r); return (r && r.v ? EMO[r.v] : '❌') + (a > 1 || (r && !r.v && a) ? SUP(a) : ''); }).join(' ');
  const total = S.res.reduce((s, r) => s + attempts(r), 0);
  return `${head}\n${row}\n${S.km} / ${GOAL} km · ${stationAt(S.km).n} · pokušaja: ${total}\n${location.origin}${location.pathname}`;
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

/* Cijela banka iz datoteka u data/ (pričuva kad baza ne odgovori). Zadrži kategorije koje su već učitane. */
async function loadFiles() {
  try {
    const [k, r, h] = await Promise.all([
      fetch('data/kategorije.json', { cache: 'no-cache' }).then(x => { if (!x.ok) throw new Error(x.status); return x.json(); }),
      fetch('data/raspored.json', { cache: 'no-cache' }).then(x => x.ok ? x.json() : {}).catch(() => ({})),
      fetch('data/humor.json', { cache: 'no-cache' }).then(x => x.ok ? x.json() : null).catch(() => null)]);
    const loaded = k.map(M.parse), had = byId;
    CATS = loaded.map(c => had[c.id] || c); byId = Object.fromEntries(CATS.map(c => [c.id, c]));
    if (SRC !== 'baza') { RASP = r; HUM = h; }
    USED = new Set(CATS.flatMap(c => c.A.map(e => vOf(c, e.t))).filter(Boolean));
    return true;
  } catch (e) { return false; }
}
async function loadDb() {
  if (preview) return false;
  try {
    const d = await rpc('dnevni_put', { p_dan: dKey }, 4000);
    if (!d || !Array.isArray(d.kategorije) || d.kategorije.length < N) return false;
    CATS = d.kategorije.map(M.parse); byId = Object.fromEntries(CATS.map(c => [c.id, c]));
    RASP = { [dKey]: CATS.map(c => c.id) }; HUM = d.humor || null;
    USED = new Set((d.razine_banke || []).map(p => vOf({ razine: p[0] }, p[1])).filter(Boolean));
    SRC = 'baza'; DBOK = true; DBVER = d.verzija || null; return true;
  } catch (e) { return false; }
}
/* ===== NAKNADNO PRIZNATI ODGOVORI =====
   Igra na uređaju pamti i neprepoznate pokušaje s vremenom upisa. Kad autor naknadno doda odgovor,
   igra pri sljedećem otvaranju ponovno provjeri zadnjih 7 dana i doda kilometre: vozilo prema razini
   i bonus za brzinu prema trenutku kad je pokušaj upisan. Rezultat dana smije samo narasti. */
const NK_DAYS = 7, NKKEY = 'hodocasnik2:naknadno', NK_MOTOR = 2;   // NK_MOTOR: novi motor jednom ponovno pregleda zadnjih 7 dana
/* Istraživač: odgovor koji igra nije znala, a agent (Claude) ga je provjerio i dodao u banku.
   Tko ga je upisao prije nego što je dodan, dobiva +100 km i otključava zlatni helikopter u ormaru. */
const ISTR_KM = 100;
const dayBack = i => new Date(Date.parse(dKey + 'T12:00:00Z') - i * 864e5).toISOString().slice(0, 10);
async function naknadno() {
  if (preview) return [];
  const ver = SRC === 'baza' ? DBVER : 'datoteke', mark = store.get(NKKEY) || {};
  if (SRC === 'baza' && ver && mark.v === ver && mark.m === NK_MOTOR) return [];
  const days = [];
  for (let i = 0; i < NK_DAYS; i++) {
    const d = dayBack(i), sv = store.get('hodocasnik2:' + d);
    if (sv && Array.isArray(sv.res) && Array.isArray(sv.cats)) days.push({ d, sv });
  }
  const need = new Set();
  days.forEach(({ sv }) => sv.res.forEach((r, k) => { if (r && r.tries && r.tries.length) need.add(sv.cats[k]); }));
  const cat = {};
  need.forEach(id => { if (byId[id]) cat[id] = byId[id]; });
  const miss = [...need].filter(id => !cat[id]);
  if (miss.length && SRC === 'baza') {
    try {
      const d = await rpc('kategorije_po_id', { p_ids: miss.slice(0, 64) }, 3000);
      ((d && d.kategorije) || []).forEach(o => { const c = M.parse(o); cat[c.id] = c; });
    } catch (e) { return []; }
  }
  const won = [];
  for (const { d, sv } of days) {
    let changed = false;
    sv.res.forEach((r, k) => {
      const c = r && r.tries && r.tries.length ? cat[sv.cats[k]] : null; if (!c) return;
      let best = null;
      r.tries.forEach((t, i) => {
        const m = M.judge(c, t); if (!m || m.kind !== 'a') return;
        const v = vOf(c, m.e.t); if (!v) return;
        const s = r.ts && r.ts[i] != null ? r.ts[i] : null, x = s == null ? 1 : BONUS(s), ist = !!m.e.i,
          km = Math.round(kmOf(v) * x) + (ist ? ISTR_KM : 0);
        if (!best || km > best.km) best = { i, v, t: m.e.t, a: m.e.n, r: m.e.r, note: (m.multi ? 'U odgovoru je više pojmova, pa brojimo najčešći. ' : '') + m.e.note, inp: t, s, x, km, ist };
      });
      if (!best || best.km <= (r.km || 0)) return;
      const before = r.km || 0;
      won.push({ d, k: c.k, a: best.a, inp: best.inp, plus: best.km - before, ist: best.ist });
      const nk = { prije: before, bio: r.v ? r.a : null, kad: dKey };
      const ts = r.ts || [];
      Object.assign(r, { v: best.v, t: best.t, a: best.a, r: best.r, note: best.note, inp: best.inp, s: best.s, x: best.x, km: best.km,
        tries: r.tries.slice(0, best.i), ts: ts.slice(0, best.i), nk, why: undefined, ist: best.ist || undefined, bon: best.ist ? ISTR_KM : undefined });
      changed = true;
    });
    if (!changed) continue;
    sv.km = Math.min(GOAL, sv.res.reduce((s, r) => s + (r && r.km ? r.km : 0), 0));
    store.set('hodocasnik2:' + d, sv);
    const id = store.get('hodocasnik2:igra:' + d);
    if (DBOK && id) rpc('naknadni_km', { p: { dan: d, igra: id, km: sv.km } }).catch(() => {});
  }
  store.set(NKKEY, { v: ver, m: NK_MOTOR });
  return won;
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
  if (!(await loadDb()) && !(await loadFiles())) {
    $('#card').innerHTML = '<h2>Pitanja se nisu učitala</h2><p>Provjeri internetsku vezu i osvježi stranicu.</p>'; pokazi(); return;
  }
  S.cats = M.dayCats(dKey, CATS, RASP, N);
  seenAdd(S.cats);
  /* Profil hodočasnika usklađuje putove s bazom tek kad je dan učitan. Ako s drugog uređaja stigne
     današnji završeni put, stranica se smije ponovno učitati samo dok igrač nije usred pitanja. */
  const profil = () => { if (window.Profil) Profil.pokreni({ mozeOsvjeziti: () => ['start', 'end', 'wait'].includes(S.phase) && S.mode === 'daily' }); };
  if (beforeStart && !preview) { S.phase = 'wait'; render(); pokazi(); profil(); return; }
  const won = await naknadno();
  const sv = store.get(SKEY);
  if (sv && Array.isArray(sv.res) && JSON.stringify(sv.cats) === JSON.stringify(S.cats)) {
    S.res = sv.res; S.km = sv.km || 0; S.i = Math.min(N, sv.i ?? sv.res.length);
    if (typeof sv.sat === 'number') S.sat = sv.sat;
    S.phase = sv.phase === 'end' || S.i >= N ? 'end' : 'start';
    S.res.forEach(x => x && x.v && seen.add('v:' + x.v));
    SCN.reset(S.km);
  } else if (rano) SCN.reset(0);   // spremljeni put nije današnji raspored: natrag na početak
  render();
  pokazi();
  if (won.length) lateToast(won);
  profil();
}
window.HOD = { judge: (id, s) => M.judge(byId[id], s), get CATS() { return CATS; }, get S() { return S; }, get SRC() { return SRC; }, get DBVER() { return DBVER; } };
boot().catch(pokazi);
}
