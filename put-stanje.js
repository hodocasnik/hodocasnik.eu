// Izdvojeno iz put.html zbog CSP-a: nema inline skripti. Sadržaj je nepromijenjen.
/* Stanje na putu: popis promjena iz data/promjene.json, najnovije gore.
   Unos: { id, d: 'GGGG-MM-DD', tip: dionica | kamen | staza | putokaz | kruh, naslov, opis }.
   Novi unos ide na vrh datoteke, s novim id-om; igra po id-ovima zna što igrač još nije vidio. */
(() => {
const START = '2026-11-29';                 // dan #1, isto kao START u igra.js
const SEEN = 'hodocasnik2:put-vidjeno';     // isti ključ čita vijesti.js u igri
const TIP = {
  dionica: { n: 'Nova dionica', m: 'Nove dionice' },
  kamen: { n: 'Uklonjen kamen', m: 'Uklonjeno kamenje' },
  staza: { n: 'Poravnana staza', m: 'Poravnane staze' },
  putokaz: { n: 'Novi putokaz', m: 'Novi putokazi' },
  kruh: { n: 'Kruh za put', m: 'Kruh za put' }
};
/* Pikselne ikone 14 × 14: svaki znak je jedna boja iz PAL, točka je prozirna. */
const IK = {"dionica":"..............|OOOOOOOOOOOOOO|eeeeaAAAAaeeee|EEEaAAWWAAaEEE|EEEaAAWWAAaEEE|EEaAAAAAAAAaEE|EEaAAAAAAAAaEE|EEAAAAWWAAAAEE|EaAAAAWWAAAAaE|EaAAAAAAAAAAaE|aAAAAAAAAAAAAa|aAAAAAWWAAAAAa|AAAAAAWWAAAAAA|AAAAAAAAAAAAAA","kamen":"..............|..............|..............|..............|......OOOOO...|mmm..OLLLSSOO.|....OLLSSSSSSO|...OSSSSSSSSSO|mm.OSSSSSSSSsO|...OSSSSSSSsSO|.mm.OSSSssssSO|.....OSSSSSOO.|......OOOOO...|..............","staza":"..............|.........OOOO.|........OGGGGO|........OGWWGO|........OGWWGO|...OOO..OGGGGO|..OsssOOGGGGGG|.OssSssOGGGGGG|OsSSSggggGGGGG|OsSSaSSsGGGGGG|OsSSaSSsGGGGGG|OsSSSSSsgggggg|.OssSssOOOaaOO|..OsssO..OaaO.","putokaz":"..............|.OOOOOOOOO....|OWWWWWWWWWO...|OWWWWWWWWWWO..|OWWggggggWWWO.|OWWWWWWWWWWO..|OWWWWWWWWWO...|.OOOBbOOOO....|...OBbO.......|...OBbO.......|...OBbO.......|...OBbO.......|..EOBbOE......|..eeOOeee.....","kruh":"..............|..............|..............|..............|....OOOOOO....|..OOKKKKKKOO..|.OKKKKKKCKKKO.|.OKKKCKCKKKCO.|OkKKCKCKKKCKKO|OkKCKKKKKCKKkO|.OKkKKKKKKKkO.|.OkkkkkkkkkkO.|..OOOOOOOOOO..|..............","svitak":"OOOOOOOOOOOOO.|gGGGGGGGGGGGGO|OOwWWWWWWWWwO.|.OwWWWWWWWWwO.|.OwWggggggWwO.|.OwWWWWWWWWwO.|.OwWggggggWwO.|.OwWWWWWWWWwO.|.OwWggggWWWwO.|.OwWWWWWWWWwO.|.OwWWWWWWWWwO.|.OwWWWWWWWWwOO|OGGGGGGGGGGGGg|.OOOOOOOOOOOOO"};
const PAL = {"O":"#1f1724","W":"#fff8e6","G":"#f2b134","g":"#c48618","A":"#5d636b","a":"#43484f","S":"#a9b2ba","s":"#77808a","L":"#d6dce1","B":"#8a5a2c","b":"#5e3b1a","K":"#d68f3e","k":"#9a5a22","C":"#f5d38f","E":"#5aa564","e":"#357a42","R":"#c0392f","m":"#bfe0da","w":"#e9dcc0"};
const ikona = (k, s) => {
  const rows = (IK[k] || '').split('|'); let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${PAL[ch]}"/>`; }));
  return `<svg class="px" width="${s}" height="${s}" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${r}</svg>`;
};
document.querySelectorAll('[data-ik]').forEach(e => { e.outerHTML = ikona(e.dataset.ik, +e.dataset.s || 18); });

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const MJ = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];
const DANI = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
const ut = d => Date.parse(d + 'T12:00:00Z');
const danas = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zagreb' }).format(new Date());
const dayNo = d => Math.round((ut(d) - ut(START)) / 864e5) + 1;
function oznaka(d) {
  const n = Math.round((ut(danas) - ut(d)) / 864e5);
  return n === 0 ? 'Danas' : n === 1 ? 'Jučer' : DANI[new Date(ut(d)).getUTCDay()];
}
const datum = d => { const x = new Date(ut(d)); return `${x.getUTCDate()}. ${MJ[x.getUTCMonth()]} ${x.getUTCFullYear()}.`; };
const kratko = d => { const x = new Date(ut(d)); return `${x.getUTCDate()}. ${x.getUTCMonth() + 1}.`; };

let ALL = [], NEW = new Set(), filt = 'sve';

function filters() {
  const cnt = { sve: ALL.length };
  ALL.forEach(e => { cnt[e.tip] = (cnt[e.tip] || 0) + 1; });
  const b = (k, label, ic) => `<button type="button" class="f" data-f="${k}" aria-pressed="${filt === k}">${ic ? ikona(ic, 18) : ''}${label}<small>${cnt[k]}</small></button>`;
  $('#filters').innerHTML = b('sve', 'Sve') + Object.keys(TIP).filter(k => cnt[k]).map(k => b(k, TIP[k].m, k)).join('');
}

function render() {
  const L = ALL.filter(e => filt === 'sve' || e.tip === filt);
  if (!L.length) { $('#road').innerHTML = '<li class="msg">Ovdje još nema ničega.</li>'; return; }
  const days = [];
  L.forEach(e => { const last = days[days.length - 1]; if (last && last.d === e.d) last.L.push(e); else days.push({ d: e.d, L: [e] }); });
  let k = 0;
  $('#road').innerHTML = days.map(({ d, L }) => {
    const live = d >= START;
    const ms = live
      ? `<div class="ms" aria-hidden="true"><b>#${dayNo(d)}</b><span>${kratko(d)}</span></div>`
      : `<div class="ms prep" aria-hidden="true"><b>Priprema</b><span>${kratko(d)}</span></div>`;
    const items = L.map(e => {
      const t = TIP[e.tip] || TIP.dionica, delay = Math.min(k++, 8) * 60;
      return `<li class="it t-${esc(e.tip)} in" style="animation-delay:${delay}ms" id="${esc(e.id)}">
        <div class="ic">${ikona(e.tip, 36)}</div>
        <div class="tag"><span>${t.n}</span>${NEW.has(e.id) ? '<span class="new">Novo</span>' : ''}</div>
        <h2>${esc(e.naslov)}</h2>
        <p>${esc(e.opis)}</p></li>`;
    }).join('');
    const sr = live ? `Dan #${dayNo(d)}, ` : 'Priprema puta, ';
    return `<li class="day">${ms}<div><p class="dlbl"><span class="sr">${sr}</span>${oznaka(d)} · ${datum(d)}</p><ul class="items">${items}</ul></div></li>`;
  }).join('');
}

function brojke() {
  if (!ALL.length) return;
  const dani = new Set(ALL.map(e => e.d)).size, zadnje = ALL[0].d;
  const n = NEW.size;
  $('#brojke').innerHTML = `<li><b>${ALL.length}</b>promjena</li><li><b>${dani}</b>${dani % 10 === 1 && dani % 100 !== 11 ? 'dan' : 'dana'} s promjenama</li><li>Zadnja: ${zadnje === danas ? 'danas' : kratko(zadnje)}</li>${n ? `<li><b>${n}</b>novo za tebe</li>` : ''}`;
}

$('#filters').addEventListener('click', ev => {
  const b = ev.target.closest('[data-f]'); if (!b) return;
  filt = b.dataset.f; filters(); render();
  try { history.replaceState(null, '', filt === 'sve' ? location.pathname + location.search : '#' + filt); } catch (e) {}
});

fetch('data/promjene.json', { cache: 'no-cache' })
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(L => {
    ALL = (Array.isArray(L) ? L : []).filter(e => e && e.id && /^\d{4}-\d{2}-\d{2}$/.test(e.d) && e.naslov)
      .map((e, i) => ({ ...e, i })).sort((a, b) => b.d.localeCompare(a.d) || a.i - b.i);
    const seen = store.get(SEEN);
    if (Array.isArray(seen)) ALL.forEach(e => { if (!seen.includes(e.id)) NEW.add(e.id); });
    store.set(SEEN, ALL.map(e => e.id));
    const h = location.hash.slice(1);
    if (TIP[h]) filt = h;
    filters(); render(); brojke();
    const el = h && !TIP[h] && document.getElementById(h);
    if (el && el.classList.contains('it')) el.scrollIntoView({ block: 'center' });
  })
  .catch(() => { $('#road').innerHTML = '<li class="msg">Vijesti s puta trenutno ne stižu. Osvježi stranicu za koji trenutak.</li>'; });
})();
