/* Hodočasnik: dijeljenje dnevnog puta (gumb Podijeli na kraju dana).
   Izbornik nudi tri oblika: Razglednicu (slika 1080×1350 s gradom do kojeg je igrač stigao i vozilom dana), Story (1080×1920,
   karta puta od Rima do Jeruzalema) i Samo tekst (redak vozila kao u Wordleu). Uz to je poziv prijatelju (Suputnik).
   Sve se crta u pregledniku na <canvas> iz slika koje igra već ima, bez poslužitelja. Slika se šalje sustavnim izbornikom
   (navigator.share s datotekom), a tekst se istodobno kopira jer ga neke aplikacije uz sliku izgube. Bez toga se slika spremi.
   Načela: nikad odgovori (bez spojlera), adresa igre na svakoj slici, „zajedno”, nikad „bolji od”.
   Tekst: Isusova rečenica dana (ona koju je igrač danas čuo, inače odobrena iz igra.glasovi preko glas.js), poziv iz Evanđelja
   i varijacije po danima (liturgija.js). Prijedlog i proba: artefakt „Hodočasnik · Podijeli put”.
   igra.js zove: Podijeli.otvori(D), D = { dan, datum, lik, ime, res: [{ v, km, a }], km, niz, poveznica }. */
(() => {
'use strict';
const GOAL = 1200;
const ST = [
  ['Rim', 'Rima', 0, 'rim'], ['Asiz', 'Asiza', 52, 'asiz'], ['Loreto', 'Loreta', 88, 'loreto'], ['Brezje', 'Brezja', 112, 'brezje'],
  ['Rijeka', 'Rijeke', 130, 'rijeka'], ['Zadar', 'Zadra', 147, 'zadar'], ['Split', 'Splita', 194, 'split'], ['Dubrovnik', 'Dubrovnika', 260, 'dubrovnik'],
  ['Kotor', 'Kotora', 285, 'kotor'], ['Drač', 'Drača', 339, 'drac'], ['Ohrid', 'Ohrida', 385, 'ohrid'], ['Solun', 'Soluna', 460, 'solun'],
  ['Carigrad', 'Carigrada', 664, 'carigrad'], ['Nikeja', 'Nikeje', 700, 'nikeja'], ['Efez', 'Efeza', 838, 'efez'], ['Mira', 'Mire', 959, 'mira'],
  ['Pafos', 'Pafosa', 1052, 'pafos'], ['Jafa', 'Jafe', 1178, 'jafa'], ['Jeruzalem', 'Jeruzalema', 1200, 'jeruzalem']
].map(([n, g, km, id]) => ({ n, g, km, id }));
const ZEMLJA = [[108, 'Italija'], [127, 'Slovenija'], [275, 'Hrvatska'], [316, 'Crna Gora'], [366, 'Albanija'], [420, 'Sj. Makedonija'], [600, 'Grčka'], [995, 'Turska'], [1018, 'more'], [1095, 'Cipar'], [1126, 'more'], [9999, 'Sveta Zemlja']];
const RANG = ['walk', 'donkey', 'bike', 'car', 'moto', 'heli', 'jet'];
const NAME = { walk: 'Hodanje', donkey: 'Magarac', bike: 'Bicikl za dvoje', car: 'Auto', moto: 'Motor', heli: 'Helikopter', jet: 'Mlažnjak' };
const EMO = { walk: '🚶', donkey: '🐴', bike: '🚲', car: '🚗', moto: '🏍️', heli: '🚁', jet: '✈️' };
const BOJA = { walk: '#f28b82', donkey: '#ffb453', bike: '#ffe08a', car: '#a8d672', moto: '#5fd3bf', heli: '#78b4f0', jet: '#c3a3ff' };
/* Što Isus kaže u tekstu za dijeljenje.
   Prvo ona rečenica koju je igrač danas čuo (Glas.danasRekao), pa odobrena rečenica iz igra.glasovi za taj dan (Glas.recenice),
   a tek bez njih ova pričuva GLAS (preslika odobrenih rečenica iz igra.glasovi, 14. 12. 2026.).
   POZIV: Isusove riječi iz Evanđelja za zadnji redak (navodi provjereni: Iv 21,19; Mt 9,9; Iv 1,39).
   SLIJEDI: šale na „Slijedi me” za osobni poziv (autor odobrio 14. 12. 2026.; svećenik ih još pregledava). */
const GLAS = {
  walk: [['isus_fora_16', 'Pješice. Navikao sam, tri godine po Galileji bez prijevoza.'], ['isus_fora_17', 'Hodamo. Dobro da je put suh, po vodi ti ne ide.'], ['isus_fora_63', 'Pješice. Kao do Emausa. Usput ću ti objasniti Pisma.'], ['isus_voz_hod', 'Hodanje je najljepše. Tako smo išli i u Emaus.']],
  donkey: [['isus_fora_18', 'Magarac! Napokon nešto poznato. Samo ovaj put bez palmi, molim.'], ['isus_fora_64', 'Magarac je skroman, strpljiv i ne postavlja pitanja. Uzor.'], ['isus_fora_65', 'Ovaj magarac je daleki rođak onog mog. Obiteljska tradicija.'], ['isus_voz_magarac', 'Znam ja magarce. Jedan me nosio u Jeruzalem.']],
  bike: [['isus_voz_bicikl', 'Ti pedaliraj, ja upravljam. Pošteno, ne?']],
  car: [['isus_fora_21', 'Auto! Za dvanaestoricu bi bilo tijesno. Za nas taman.'], ['isus_fora_22', 'Veži pojas. Caru carevo, a prometnoj policiji njezino.'], ['isus_fora_68', 'Navigacija kaže skreni lijevo. Ja kažem: uskim vratima.'], ['isus_fora_69', 'Radio može, ali samo nešto s anđeoskim zborom.'], ['isus_voz_auto', 'Sjedni, ja vozim. Bez brige, znam put. Ja sam Put.']],
  moto: [['isus_fora_23', 'Motor? Kaciga je obavezna. Aureola se ne računa.'], ['isus_fora_24', 'Polako u zavojima. Ne žurim se, imam vječnost.'], ['isus_fora_71', 'Motor! Ivan Krstitelj bi rekao: poravnajte staze, dolazimo.']],
  heli: [['isus_fora_25', 'Helikopter! Uzašašće sam odradio elegantnije, ali i ovo je lijepo.'], ['isus_fora_26', 'Odozgo se lijepo vidi. Ja ovaj pogled imam svaki dan.'], ['isus_fora_72', 'Helikopter! Ispod nas su oblaci. Gotovo kao doma.'], ['isus_fora_73', 'Malo trese? Smirio sam oluju na jezeru, ovo je ništa.']],
  jet: [['isus_fora_27', 'Mlažnjak! Rijedak odgovor, rijetka brzina. Čak sam i ja impresioniran.'], ['isus_fora_28', 'Molim putnike da isključe mobitele. I da se pomole, za svaki slučaj.'], ['isus_fora_74', 'Mlažnjak! Pavao bi ovim obišao sve svoje zajednice za vikend.'], ['isus_fora_75', 'Mudraci su pratili zvijezdu. Mi ćemo je prestići.'], ['isus_voz_avion', 'Polijećemo! Najbrži put do Jeruzalema… odmah iza molitve.']],
  jeruzalem: [['isus_fora_40', 'Stigli smo! Hvala na društvu. Rijetko tko sa mnom ide do kraja.'], ['isus_fora_39', 'Mojsiju je trebalo četrdeset godina. Nama puno manje. Bravo.'], ['isus_jer_1', 'Mir tebi! Stigli smo u Jeruzalem. Grob je prazan, a srce puno.'], ['isus_fora_90', 'Idemo opet? Ja sam za. Hodočasnika mi nikad nije dosta.']],
  osam: [['isus_niz_8', 'Osam od osam! Ni ribari na Galileji nisu imali ovakav ulov.']],
  tesko: [['isus_ohr_2', 'Ništa ne brini. Idemo dalje, zajedno.'], ['isus_ohr_1', 'Ma nema veze. I Petar je jednom potonuo, pa sam ga izvukao.'], ['isus_fora_62', 'Ne odustaj. Lazar je bio u gorem stanju, pa se izvukao.']],
  postaja: {
    Rim: [['isus_fora_29', 'Rim. Sve ceste vode ovamo, a mi, naravno, idemo suprotno.'], ['isus_fora_76', 'Rim. Ovdje sve miriše na tamjan i espresso.']],
    Brezje: [['isus_fora_30', 'Brezje! Majka je ovdje jako omiljena. Kao, uostalom, i posvuda.'], ['isus_fora_78', 'Brezje. Majku ovdje zovu Pomagaj. I stvarno pomaže.']],
    Rijeka: [['isus_fora_31', 'Trsat. Naša je kuća ovdje jednom odmorila. Dobar izbor.'], ['isus_fora_79', 'Trsat! Pogled na Kvarner. Otac se ovdje baš potrudio.']]
  }
};
const POZIV = [['Slijedi me!', 'Iv 21,19'], ['Pođi za mnom!', 'Mt 9,9'], ['Dođite i vidjet ćete.', 'Iv 1,39']];
const SLIJEDI = {
  walk: 'Išli smo pješice, kao u Emaus.', donkey: 'Na magarcu. Kaže da s magarcima ima iskustva.', bike: 'Na biciklu za dvoje: ja pedaliram, on upravlja.',
  car: 'Autom. On vozi, ja odgovaram.', moto: 'Motorom. On upravlja, ja se držim.', heli: 'Helikopterom. Odozgo se lijepo vidi.', jet: 'Mlažnjakom. To nije spomenuo.'
};
const SLIJEDI_JER = 'Kaže da rijetko tko s njim ide do kraja.';
/* ---------- RAZLIČITI DANI ----------
   Tekst za dijeljenje mijenja se po danu: posebni dani (Badnjak, Božić, Stara i Nova godina, Bogojavljenje, Pepelnica, Cvjetnica,
   Veliki petak, Uskrs i blagdani svetaca s puta), nedjelja, liturgijsko vrijeme i dan u tjednu. Liturgijski dan daje liturgija.js
   iz igre (window.Liturgija). Navodi provjereni: Iv 21,19; Mt 9,9; Iv 1,39; Mk 1,17; Lk 24,15; Iv 14,6; Lk 2,16; Mt 2,9; Iv 12,14; Dj 9,3.
   Autor odobrio 14. 12. 2026.; svećenik ih još pregledava. */
const BLAGDAN = {   // blagdani svetaca s puta koje liturgija.js ne zna
  '12-6': ['nikola', 'Sveti Nikola', '🎁', 'Potajno je darivao siromašne, a i danas donosi darove djeci.', 'svetoga Nikole'],
  '2-3': ['vlaho', 'Sveti Vlaho', '🕯️', 'Dubrovnik slavi svoga zaštitnika.', 'svetoga Vlaha'],
  '5-7': ['duje', 'Sveti Duje', '🔔', 'Split slavi svoga zaštitnika.', 'svetoga Duje'],
  '6-13': ['antun', 'Sveti Ante', '🔎', 'Sveti Ante pomaže naći izgubljeno. Danas i novog suputnika.', 'svetoga Ante'],
  '8-11': ['klara', 'Sveta Klara', '✨', 'Ostavila je sve i pošla za Kristom, kao Franjo.', 'svete Klare'],
  '8-18': ['jelena', 'Sveta Jelena Križarica', '✝️', 'Prema predaji, tražila je i pronašla Kristov križ.', 'svete Jelene Križarice'],
  '10-4': ['franjo', 'Sveti Franjo', '🐴', 'Svoje je tijelo od milja zvao „brat magarac”.', 'svetoga Franje'],
  '1-25': ['pavao', 'Obraćenje svetoga Pavla', '⚡', 'Obratio se na putu u Damask (usp. Dj 9,3). Na putu se događaju velike stvari.', 'Obraćenja svetoga Pavla'],
  '3-19': ['josip', 'Sveti Josip', '🪚', 'Čuvar Svete obitelji i zaštitnik hrvatskoga naroda.', 'svetoga Josipa'],
  '6-29': ['petar', 'Sveti Petar i Pavao', '🗝️', 'Ribar je postao stijena, a progonitelj apostol naroda.', 'svetih Petra i Pavla']
};
function danInfo(d) {
  const lit = window.Liturgija ? window.Liturgija.dan(d) : '', k = `${d.getMonth() + 1}-${d.getDate()}`, dow = d.getDay();
  const P = { Božić: 'bozic', 'Sveta Bogorodica Marija': 'nova', Bogojavljenje: 'bogojavljenje', Pepelnica: 'pepelnica', Cvjetnica: 'cvjetnica', 'Veliki petak': 'velikipetak', 'Velika subota': 'velikipetak', Uskrs: 'uskrs', 'Uskrsni ponedjeljak': 'uskrs' };
  let posebno = k === '12-24' ? 'badnjak' : k === '12-31' ? 'stara' : P[lit] || null, svetac = null;
  if (!posebno && BLAGDAN[k] && (!/Veliki|Uskrs/.test(lit))) { posebno = 'svetac'; svetac = BLAGDAN[k]; }
  const vrijeme = /došašć|Došašće/.test(lit) ? 'dosasce' : /korizm|Korizma|Veliki tjedan/.test(lit) ? 'korizma' : '';
  const naziv = posebno === 'badnjak' ? 'Badnjak' : posebno === 'stara' ? 'Stara godina' : posebno === 'nova' ? 'Nova godina' : svetac ? svetac[1] : lit;
  return { lit, k, dow, nedjelja: dow === 0, posebno, svetac, vrijeme, naziv };
}
const DAN_EMO = { badnjak: '🕯️', bozic: '🎄', stara: '🎆', nova: '🎆', bogojavljenje: '⭐', pepelnica: '✝️', cvjetnica: '🌿', velikipetak: '✝️', uskrs: '🌅' };
/* prvi redak razglednice (tekst): po posebnom danu, nedjelji ili danu u tjednu; dva oblika za svaki dan u tjednu, izmjenjuju se po tjednima */
const UVOD_TJEDAN = {
  1: [g => `Novi tjedan, novi put! Pozdrav iz ${g} 📮`, g => `Ponedjeljak, a već smo na putu. Pozdrav iz ${g} 📮`],
  2: [g => `Pozdrav iz ${g}! 📮`, g => `Utorak na putu. Pozdrav iz ${g} 📮`],
  3: [g => `Pola tjedna iza nas. Pozdrav iz ${g} 📮`, g => `Srijeda, sredina puta? Pozdrav iz ${g} 📮`],
  4: [g => `Četvrtak na putu. Pozdrav iz ${g} 📮`, g => `Pozdrav iz ${g}! 📮`],
  5: [g => `Petak: meso ne, kilometri da. Pozdrav iz ${g} 📮`, g => `Petak na putu. Pozdrav iz ${g} 📮`],
  6: [g => `Subota: sporo jutro, brzi odgovori. Pozdrav iz ${g} 📮`, g => `Pozdrav iz ${g}! 📮`],
  0: [g => `Nedjeljni pozdrav iz ${g}! ⛪`, g => `Nedjelja: misa, ručak i pozdrav iz ${g} ⛪`]
};
function uvodDana(D, g) {
  const I = danInfo(D.datum), t = Math.floor((D.dan || 1) / 7);
  switch (I.posebno) {
    case 'badnjak': return `Badnja večer 🕯️ Pozdrav iz ${g}!`;
    case 'bozic': return `Sretan Božić iz ${g}! 🎄`;
    case 'stara': return `Zadnji pozdrav ove godine, iz ${g}! 🎆`;
    case 'nova': return `Sretna Nova godina iz ${g}! 🎆`;
    case 'bogojavljenje': return `Zvijezda nas je dovela do ${g} ⭐`;
    case 'pepelnica': return `Korizma počinje. Pozdrav iz ${g} ✝️`;
    case 'cvjetnica': return `Cvjetnica 🌿 Pozdrav iz ${g}!`;
    case 'velikipetak': return `${I.lit}. Tihi pozdrav iz ${g}.`;
    case 'uskrs': return `Krist je uskrsnuo! Pozdrav iz ${g} 🌅`;
    case 'svetac': return `${I.svetac[1]} ${I.svetac[2]} Pozdrav iz ${g}!`;
  }
  if (I.nedjelja && I.vrijeme === 'dosasce') { const n = tjedanDosasca(D.datum); return `${I.lit} ${'🕯️'.repeat(n)} Pozdrav iz ${g}!`; }
  if (I.nedjelja && I.lit && !/kroz godinu/.test(I.lit)) return `${I.lit} ⛪ Pozdrav iz ${g}!`;
  const L = UVOD_TJEDAN[I.dow]; return L[t % L.length](g);
}
/* oznaka uz prvi redak kratkog teksta: samo posebni dani i nedjelje */
function oznakaDana(D) {
  const I = danInfo(D.datum);
  if (I.posebno === 'svetac') return ` · ${I.svetac[2]} ${I.svetac[1]}`;
  if (I.posebno) return ` · ${DAN_EMO[I.posebno]} ${I.naziv}`;
  if (I.nedjelja) return ` · ${I.vrijeme === 'dosasce' ? '🕯️' : '⛪'} ${I.lit || 'Nedjelja'}`;
  return '';
}
/* osobni poziv (Suputnik): šest predložaka na Isusove riječi koji se izmjenjuju po danu, posebni dani i nedjelje imaju svoje */
const SUPUTNIK = [
  (x, r) => `Isus je rekao: „Slijedi me!” (Iv 21,19)\nDanas sam ga ${r('slijedio', 'slijedila')} ${x.doG}, ${x.km} ${x.emo}\n${x.riff}\nIdeš i ti? 👉 ${x.link}`,
  (x, r) => `„Pođi za mnom!” (Mt 9,9)\nMatej je zbog toga ostavio carinarnicu. Ja samo Instagram, na pet minuta.\n${r('Stigao', 'Stigla')} sam ${x.doG}, ${x.km} ${x.emo}\nTvoj red 👉 ${x.link}`,
  (x, r) => `„Dođite i vidjet ćete.” (Iv 1,39)\n${r('Došao', 'Došla')} sam i ${r('vidio', 'vidjela')}: ${x.G}, ${x.km} ${x.emo}\nSad ti dođi pa vidi 👉 ${x.link}`,
  (x, r) => `„Hajdete za mnom i učinit ću vas ribarima ljudi!” (Mk 1,17)\nRibari su ostavili mreže. Ja sam ${r('ostavio', 'ostavila')} kavu da se hladi i ${r('stigao', 'stigla')} ${x.doG}, ${x.km} ${x.emo}\nZabaci i ti mrežu 👉 ${x.link}`,
  (x, r) => `Na putu u Emaus Isus se približio učenicima i pošao s njima (Lk 24,15).\nDanas je pošao sa mnom ${x.doG}, ${x.km} ${x.emo}\nIma mjesta i za tebe 👉 ${x.link}`,
  (x, r) => `„Ja sam put, istina i život.” (Iv 14,6)\nDanas je taj put išao ${x.doG}, ${x.km} ${x.emo}\n${x.riff}\nPođi i ti 👉 ${x.link}`
];
const SUPUTNIK_VRIJEME = {
  dosasce: (x, r) => `Došašće: čekamo Božić, a putujemo prema Jeruzalemu 🕯️\nDanas s Isusom ${x.doG}, ${x.km} ${x.emo}\nKreni i ti 👉 ${x.link}`,
  korizma: (x, r) => `Korizma: četrdeset dana, 1.200 km 🌿\nDanas s Isusom ${x.doG}, ${x.km} ${x.emo}\nKreni i ti 👉 ${x.link}`
};
const SUPUTNIK_POSEBNO = {
  badnjak: (x, r) => `Badnja večer 🕯️\nPrije ponoćke s Isusom sam ${r('stigao', 'stigla')} ${x.doG}, ${x.km} ${x.emo}\nKreni i ti, stigneš prije bakalara 👉 ${x.link}`,
  bozic: (x, r) => `Pastiri su pohitjeli u Betlehem (Lk 2,16).\nJa sam na Božić s Isusom ${r('pohitio', 'pohitjela')} ${x.doG}, ${x.km} ${x.emo}\nSretan Božić! 🎄 Kreni i ti 👉 ${x.link}`,
  stara: (x, r) => `Zadnji put ove godine: s Isusom ${x.doG}, ${x.km} ${x.emo}\nDobra odluka za novu godinu? Kreni i ti 👉 ${x.link}`,
  nova: (x, r) => `Nova godina, novi put! 🎆\nPrvi dan godine s Isusom ${x.doG}, ${x.km} ${x.emo}\n„Slijedi me!” (Iv 21,19) 👉 ${x.link}`,
  bogojavljenje: (x, r) => `Mudraci su pratili zvijezdu do Betlehema (usp. Mt 2,9).\nJa sam ${r('pratio', 'pratila')} Isusa ${x.doG}, ${x.km} ${x.emo} ⭐\nZvijezda vodi i tebe 👉 ${x.link}`,
  pepelnica: (x, r) => `Korizma počinje ✝️\nČetrdeset dana s Isusom na putu. Prvi dan: ${x.doG}, ${x.km} ${x.emo}\nKreni i ti, korizma je tek počela 👉 ${x.link}`,
  cvjetnica: (x, r) => `Na Cvjetnicu je Isus ušao u Jeruzalem na magarcu (usp. Iv 12,14) 🌿\nJa sam danas s njim ${r('stigao', 'stigla')} ${x.doG}, ${x.km} ${x.emo}\nKreni i ti 👉 ${x.link}`,
  velikipetak: (x, r) => `${x.I.lit} ✝️\nDanas tiho: s Isusom ${x.doG}, ${x.km}.\n„Slijedi me!” (Iv 21,19) 👉 ${x.link}`,
  uskrs: (x, r) => `Krist je uskrsnuo! 🌅\nNa Uskrs s Isusom ${x.doG}, ${x.km} ${x.emo}\nSretan Uskrs! Kreni i ti 👉 ${x.link}`,
  svetac: (x, r) => `Danas je blagdan ${x.I.svetac[4]}! ${x.I.svetac[2]}\n${x.I.svetac[3]}\nS Isusom sam ${r('stigao', 'stigla')} ${x.doG}, ${x.km} ${x.emo}\nKreni i ti 👉 ${x.link}`
};
const SUPUTNIK_NEDJELJA = [
  (x, r) => `Nedjelja: misa, ručak i put ⛪\nS Isusom ${x.doG}, ${x.km} ${x.emo}\nKreni i ti nakon ručka 👉 ${x.link}`,
  (x, r) => `${x.I.lit || 'Nedjelja'} ⛪\nDan Gospodnji, a mi na putu: ${x.doG}, ${x.km} ${x.emo}\n„Dođite i vidjet ćete.” (Iv 1,39) 👉 ${x.link}`
];
function suputnikDana(D, x, pomak = 0) {
  const I = danInfo(D.datum), r = (m, z) => rod(D, m, z), n = (D.dan || 1) + pomak; x.I = I;
  if (I.posebno && !pomak) return { t: SUPUTNIK_POSEBNO[I.posebno](x, r), zasto: `poseban dan: ${I.naziv}` };
  if (I.nedjelja && !pomak) return { t: SUPUTNIK_NEDJELJA[Math.floor(n / 7) % 2](x, r), zasto: `nedjelja${I.lit ? ': ' + I.lit : ''}` };
  const L = SUPUTNIK_VRIJEME[I.vrijeme] ? [...SUPUTNIK, SUPUTNIK_VRIJEME[I.vrijeme]] : SUPUTNIK, i = ((n % L.length) + L.length) % L.length;
  return { t: L[i](x, r), zasto: `${I.vrijeme ? (I.vrijeme === 'dosasce' ? 'došašće, ' : 'korizma, ') : ''}predložak ${i + 1} od ${L.length} (mijenja se svaki dan)` };
}

/* Isusova rečenica dana. Najprije ona koju je igrač danas čuo u igri (glas.js), pa po pravilu: Jeruzalem, osam od osam,
   težak dan (3 ili više promašaja), postaja (Rim, Brezje, Trsat), pa najbrže vozilo. Rečenice su odobrene iz igra.glasovi
   (Glas.recenice), a bez njih vrijedi pričuva GLAS. Ista za isti dan. Na Veliki petak i Veliku subotu nema šale. */
const MJESTO = { jeruzalem: 'Dolazak u Jeruzalem (kraj puta)', osam: 'Niz točnih', tesko: 'Ohrabrenje (drugi promašaj)', postaja: 'Grad ili svetište na putu', vozilo: 'Vožnja' };
const POBLIZE = { walk: 'hodanje', donkey: 'magarac', bike: 'bicikl', car: 'auto', moto: 'motor', heli: 'helikopter', jet: 'mlažnjak' };
const SVETISTE = { Rim: 'Rim', Brezje: 'Brezje', Rijeka: 'Trsat' };
const MJ_EMO = { 'Dolazak u Jeruzalem (kraj puta)': '🏁', 'Niz točnih': '✨', 'Grad ili svetište na putu': '📍', 'Ohrabrenje (drugi promašaj)': '🤝',
  'Netočan odgovor': '🤝', 'Točan odgovor': '✅', 'Rijedak odgovor (R7)': '💎', 'Polazak (početak dana)': '🎒', 'Isus o Majci': '💙',
  'Sv. Duje kao odgovor': '🔔', 'Čekanje (igrač dugo razmišlja)': '⏳' };
const V_POBLIZE = Object.fromEntries(Object.entries(POBLIZE).map(([k, v]) => [v, k]));
const emoZa = x => x.mjesto === 'Vožnja' ? (EMO[V_POBLIZE[x.poblize]] || '🚗') : (MJ_EMO[x.mjesto] || '💬');
function izBaze(mjesto, poblize) {
  const L = window.Glas && window.Glas.recenice ? window.Glas.recenice() : [];
  return L.filter(x => x.lik === 'isus' && x.mjesto === mjesto && (poblize == null || x.poblize === poblize)).sort((a, b) => a.id < b.id ? -1 : 1).map(x => [x.id, x.tekst]);
}
function isusDana(D, pomak = 0) {
  if (D.datum && danInfo(D.datum).posebno === 'velikipetak') return null;
  if (!pomak && window.Glas && window.Glas.danasRekao) {
    const x = window.Glas.danasRekao('isus');
    if (x && x.tekst) return { id: x.id, t: x.tekst, emo: emoZa(x), zasto: 'Isus je to igraču danas rekao' };
  }
  const s = postajaZa(D.km), krivo = D.res.filter(r => !r || !r.v).length, n = (D.dan || 1) + pomak;
  let k, mj, pb, emo, zasto;
  if (D.km >= GOAL) { k = 'jeruzalem'; mj = MJESTO.jeruzalem; pb = null; emo = '🏁'; zasto = 'stigao u Jeruzalem'; }
  else if (krivo === 0) { k = 'osam'; mj = MJESTO.osam; pb = 'osam od osam'; emo = '🎣'; zasto = 'osam od osam'; }
  else if (krivo >= 3) { k = 'tesko'; mj = MJESTO.tesko; pb = null; emo = '🤝'; zasto = 'težak dan'; }
  else if (SVETISTE[s.n] && n % 2 === 0) { k = 'postaja'; mj = MJESTO.postaja; pb = SVETISTE[s.n]; emo = '📍'; zasto = 'postaja ' + s.n; }
  else { const v = najbrze(D.res); k = v; mj = MJESTO.vozilo; pb = POBLIZE[v]; emo = EMO[v]; zasto = 'najbrže vozilo: ' + NAME[v]; }
  let skup = izBaze(mj, pb);
  if (!skup.length) skup = k === 'postaja' ? GLAS.postaja[s.n] : GLAS[k];
  if (!skup || !skup.length) return null;
  const [id, t] = skup[((n % skup.length) + skup.length) % skup.length];
  return { id, t, emo, zasto };
}
const pozivDana = (D, pomak = 0) => POZIV[((((D.dan || 1) + pomak) % POZIV.length) + POZIV.length) % POZIV.length];
const MJ = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];
const RIM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const DANI = ['PON', 'UTO', 'SRI', 'ČET', 'PET', 'SUB', 'NED'];
const C = { deep: '#1f2740', deeper: '#161a2b', panel: '#fff4dc', ink: '#1f2740', gold: '#ffb453', gold2: '#e0892e', pom: '#a1461a', muted: '#4a5170', mist: '#f3ecdc', soft: '#c9cde0', cream: '#fff4dc', nebo: '#546484', tlo: '#2c272e' };   // nova tema igre (prosinac 2026.)
const ADRESA = 'hodocasnik.eu';

/* ---------- pomoćnici ---------- */
const fmt = n => Number(n).toLocaleString('hr-HR');
const datum = d => `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}.`;
const datumRim = d => `${d.getDate()} ${RIM[d.getMonth()]} ${d.getFullYear()}`;
const rod = (D, m, z) => D.lik === 'z' ? z : m;
const postajaZa = km => { let s = ST[0]; for (const x of ST) if (x.km <= km) s = x; return s; };
const zemljaZa = km => (ZEMLJA.find(([b]) => km < b) || ZEMLJA[ZEMLJA.length - 1])[1];
const najbrze = res => { let b = null; for (const r of res) if (r && r.v && (!b || RANG.indexOf(r.v) > RANG.indexOf(b))) b = r.v; return b || 'walk'; };
const sup = n => String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
const jd = (n, a, b, c) => { const m = n % 10, s = n % 100; return m === 1 && s !== 11 ? a : m >= 2 && m <= 4 && (s < 12 || s > 14) ? b : c; };
const dana = n => `${n} ${jd(n, 'dan', 'dana', 'dana')}`;
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const SL = new Map();
const slika = src => { const u = src; if (!SL.has(u)) SL.set(u, new Promise((ok, ne) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => ne(new Error('Nema slike: ' + u)); i.src = u; })); return SL.get(u); };
let KARTA = null;
const karta = async () => KARTA || (KARTA = await (await fetch('karta/dijeli.json?v=1')).json());
const IMG = {
  grad: id => `pozadina/${id}.webp?v=2`, zeton: id => `karta/zetoni/${id}.webp?v=1`, karta: 'karta/dijeli.webp?v=1',
  vatrica: 'likovi/vatrica/sreca.png?v=1', mahanje: lik => `likovi/hodocasnici/${lik === 'z' ? 'z' : 'm'}_mahanje.png`
};
let FONTOVI = null;
const fontovi = () => FONTOVI || (FONTOVI = Promise.all([
  '900 40px Cinzel', '700 40px Cinzel', '800 40px "Baloo 2"', '800 40px Nunito', '600 40px Nunito', '400 40px Nunito'
].map(f => document.fonts.load(f, 'ČĆŠĐŽčćšđž Hodočasnik 0123456789'))));

const F = {
  cin: (s, w = 900) => `${w} ${s}px Cinzel, Georgia, serif`,
  bal: s => `800 ${s}px "Baloo 2", Nunito, system-ui, sans-serif`,
  nun: (s, w = 800) => `${w} ${s}px Nunito, system-ui, sans-serif`
};
function pisi(g, t, x, y, { font, boja = C.ink, rub = 0, rubBoja = C.ink, sjena = 0, sjenaBoja = C.ink, align = 'left', base = 'alphabetic', razmak = 0 } = {}) {
  g.save(); g.font = font; g.textAlign = align; g.textBaseline = base; g.lineJoin = 'round'; g.miterLimit = 2;
  if ('letterSpacing' in g) g.letterSpacing = razmak + 'px';
  if (sjena) { g.fillStyle = sjenaBoja; if (rub) { g.strokeStyle = sjenaBoja; g.lineWidth = rub; g.strokeText(t, x + sjena, y + sjena); } g.fillText(t, x + sjena, y + sjena); }
  if (rub) { g.strokeStyle = rubBoja; g.lineWidth = rub; g.strokeText(t, x, y); }
  g.fillStyle = boja; g.fillText(t, x, y); g.restore();
}
function sirina(g, t, font, razmak = 0) { g.save(); g.font = font; if ('letterSpacing' in g) g.letterSpacing = razmak + 'px'; const w = g.measureText(t).width; g.restore(); return w; }
function stani(g, t, maxW, fontFn, od, doMin, razmak = 0) { let s = od; while (s > doMin && sirina(g, t, fontFn(s), razmak) > maxW) s -= 2; return s; }
function redovi(g, t, maxW, font) {
  g.save(); g.font = font; const rijeci = t.split(' '), out = []; let red = '';
  for (const r of rijeci) { const p = red ? red + ' ' + r : r; if (g.measureText(p).width > maxW && red) { out.push(red); red = r; } else red = p; }
  if (red) out.push(red); g.restore(); return out;
}
function kutija(g, x, y, w, h, { fill = C.panel, rub = 6, rubBoja = C.ink, sjena = 10, sjenaBoja = '#0a1a20', r = 0 } = {}) {
  g.save();
  const put = (dx, dy) => { g.beginPath(); if (r) g.roundRect(x + dx, y + dy, w, h, r); else g.rect(x + dx, y + dy, w, h); };
  if (sjena) { put(sjena, sjena); g.fillStyle = sjenaBoja; g.fill(); }
  put(0, 0); g.fillStyle = fill; g.fill();
  if (rub) { g.lineWidth = rub; g.strokeStyle = rubBoja; put(0, 0); g.stroke(); }
  g.restore();
}
/* papir: osnovna boja i sitna zrnca (isti uzorak za isti seed) */
function papir(g, x, y, w, h, boja, seed = 7, gust = 1) {
  g.save(); g.fillStyle = boja; g.fillRect(x, y, w, h); const r = rng(seed); const n = Math.round(w * h / 160 * gust);
  for (let i = 0; i < n; i++) { const t = r(); g.fillStyle = t < .5 ? 'rgba(120,80,30,.07)' : 'rgba(255,255,255,.08)'; g.fillRect(x + Math.floor(r() * w), y + Math.floor(r() * h), 2 + (r() < .2 ? 2 : 0), 2); }
  g.restore();
}
function zvijezde(g, w, h, seed, n = 140, doY = h) {
  const r = rng(seed); g.save();
  for (let i = 0; i < n; i++) { const a = .25 + r() * .6, s = r() < .15 ? 4 : 2; g.fillStyle = `rgba(255,233,176,${a})`; g.fillRect(Math.floor(r() * w / 2) * 2, Math.floor(r() * doY / 2) * 2, s, s); }
  g.restore();
}
/* pikselna slika: cijeli broj puta, oštro */
function pix(g, img, sx, sy, sw, sh, dx, dy, dw, dh) { g.save(); g.imageSmoothingEnabled = false; g.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh); g.restore(); }
function glatko(g, img, dx, dy, dw, dh) { g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(img, dx, dy, dw, dh); g.restore(); }
/* pozadina postaje (688×384) uvećana 2× i izrezana u okvir */
function crtajGrad(g, img, x, y, w, h, k = 2, pomY = .5) {
  const sw = w / k, sh = h / k, sx = (img.width - sw) / 2, sy = Math.max(0, (img.height - sh) * pomY);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); pix(g, img, sx, sy, sw, sh, x, y, w, h); g.restore();
}
/* tekst po luku (pečati): slova uspravno prema van, centrirano oko kuta sred */
function luk(g, t, cx, cy, r, sred, font, boja, razmak = 2, unutra = false) {
  g.save(); g.font = font; g.fillStyle = boja; g.textAlign = 'center'; g.textBaseline = 'middle';
  const zn = [...t], sir = zn.map(c => g.measureText(c).width + razmak), uk = sir.reduce((a, b) => a + b, 0) / r;
  let a = unutra ? sred + uk / 2 : sred - uk / 2;
  zn.forEach((c, i) => { const da = sir[i] / r, m = unutra ? a - da / 2 : a + da / 2; g.save(); g.translate(cx + Math.cos(m) * r, cy + Math.sin(m) * r); g.rotate(unutra ? m - Math.PI / 2 : m + Math.PI / 2); g.fillText(c, 0, 0); g.restore(); a = unutra ? a - da : a + da; });
  g.restore();
}
/* tinta: crtež na zasebnom platnu dobije neravnu, „otisnutu” prozirnost */
function otisak(c, seed, jacina = .3) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), p = d.data, r = rng(seed);
  for (let i = 3; i < p.length; i += 4) { if (!p[i]) continue; const n = r(); p[i] = n < .06 ? p[i] * .15 : p[i] * (1 - jacina + jacina * n); }
  g.putImageData(d, 0, 0); return c;
}
/* sličica u tinti: tamniji pikseli = više tinte */
function utinti(img, boja, w, h) {
  const c = cnv(w, h), g = c.getContext('2d'); glatko(g, img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), p = d.data, [R, G, B] = [1, 3, 5].map(i => parseInt(boja.slice(i, i + 2), 16));
  for (let i = 0; i < p.length; i += 4) { const L = (.3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2]) / 255; p[i + 3] = Math.min(255, p[i + 3] * Math.max(0, (1 - L) * 1.5 - .08)); p[i] = R; p[i + 1] = G; p[i + 2] = B; }
  g.putImageData(d, 0, 0); return c;
}
/* vozilo s Isusom i likom iz ormara (Scena.thumb, isto kao na sceni), uvećano 3× */
const VOZ = {};
async function vozilo(D, v, z = 3) { const k = (D.lik || 'm') + v + z; if (!VOZ[k]) VOZ[k] = window.Scena.thumb(v, true, z); return VOZ[k]; }
/* vozilo na sceni: kopnena vozila stoje na tlu, helikopter i mlažnjak lete. Uvećanje je cijeli broj (oštri pikseli), a vozilo
   najviše maxW široko: vozila iz ormara imaju različite veličine. */
async function crtajVozilo(g, D, v, desno, tlo, nebo, maxW = 520, maxH = 300) {
  const b = await vozilo(D, v, 1), z = Math.max(1, Math.min(6, Math.floor(Math.min(maxW / b.width, maxH / b.height))));
  const im = await vozilo(D, v, z), w = im.width, h = im.height, leti = v === 'heli' || v === 'jet';
  const x = Math.round(desno - w), y = Math.round(leti ? nebo : tlo - h);
  if (!leti) { g.save(); g.fillStyle = 'rgba(20,10,20,.28)'; g.beginPath(); g.ellipse(x + w / 2, tlo - 4, w * .42, 12, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  pix(g, im, 0, 0, w, h, x, y, w, h); return { x, y, w, h };
}
/* red od osam pločica u bojama vozila (kao Wordle, bez odgovora), s malim vozilom u pločici */
async function plocice(g, D, x, y, vel, razmak) {
  for (let i = 0; i < 8; i++) {
    const r = D.res[i], px = x + i * (vel + razmak);
    if (r && r.v) {
      kutija(g, px, y, vel, vel, { fill: BOJA[r.v], rub: 4, sjena: 4, r: 8 });
      const im = await vozilo(D, r.v), m = (vel - 12) / Math.max(im.width, im.height * 1.1), w = im.width * m, h = im.height * m;
      glatko(g, im, px + (vel - w) / 2, y + vel - 6 - h, w, h);
    } else {
      kutija(g, px, y, vel, vel, { fill: '#d9cfbd', rub: 4, sjena: 4, r: 8 });
      pisi(g, '✕', px + vel / 2, y + vel / 2 + 2, { font: F.nun(vel * .5), boja: '#9a8f86', align: 'center', base: 'middle' });
    }
  }
}
/* traka puta Rim → Jeruzalem s postajama */
function traka(g, D, x, y, w, { boja = C.ink, svijetla = false } = {}) {
  const f = Math.min(1, D.km / GOAL);
  g.save(); g.lineCap = 'round';
  g.strokeStyle = svijetla ? 'rgba(255,255,255,.25)' : 'rgba(31,23,36,.18)'; g.lineWidth = 12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke();
  g.strokeStyle = C.ink; g.lineWidth = 16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * f, y); g.stroke();
  g.strokeStyle = C.gold; g.lineWidth = 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * f, y); g.stroke();
  for (const s of ST) { const sx = x + w * s.km / GOAL, ok = s.km <= D.km; g.fillStyle = ok ? C.ink : (svijetla ? 'rgba(255,255,255,.45)' : 'rgba(31,23,36,.35)'); g.beginPath(); g.arc(sx, y, ok ? 4 : 3, 0, Math.PI * 2); g.fill(); }
  const px = x + w * f; g.fillStyle = C.pom; g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.arc(px, y, 13, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(px - 3, y - 3, 3.5, 0, Math.PI * 2); g.fill();
  g.restore();
  pisi(g, 'Rim', x, y + 40, { font: F.nun(22, 700), boja: svijetla ? C.soft : C.muted });
  pisi(g, 'Jeruzalem', x + w, y + 40, { font: F.nun(22, 700), boja: svijetla ? C.soft : C.muted, align: 'right' });
}
/* adventski vijenac: četiri svijeće, upaljene po tjednima došašća */
function tjedanDosasca(d) {
  const y = d.getFullYear(), b = new Date(y, 11, 25), w = b.getDay(), prva = new Date(y, 11, 25 - (w === 0 ? 7 : w) - 21);
  const t = Math.floor((new Date(y, d.getMonth(), d.getDate()) - prva) / 864e5);
  return t >= 0 && d < b ? Math.min(4, Math.floor(t / 7) + 1) : 0;
}
function vijenac(g, x, y, n) {
  g.save();
  g.fillStyle = 'rgba(15,40,48,.8)'; g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.roundRect(x, y, 210, 172, 14); g.fill(); g.stroke();
  const cx = x + 105, cy = y + 112;
  g.fillStyle = '#2f6b4a'; g.beginPath(); g.ellipse(cx, cy, 80, 20, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3f8a5c'; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * 70, cy + Math.sin(a) * 15, 16, 8, a, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#c0392f'; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; g.beginPath(); g.arc(cx + Math.cos(a) * 66, cy + Math.sin(a) * 14, 4.5, 0, Math.PI * 2); g.fill(); }
  const boje = ['#6b3fa0', '#6b3fa0', '#e58fb4', '#6b3fa0'];
  [-54, -18, 18, 54].forEach((dx, i) => {
    const sx = cx + dx - 9, top = cy - 58 - (i === 1 || i === 2 ? 4 : 0);
    g.fillStyle = boje[i]; g.fillRect(sx, top, 18, cy - top - 4); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(sx + 3, top, 4, cy - top - 4);
    if (i < n) {
      g.fillStyle = 'rgba(255,214,107,.35)'; g.beginPath(); g.arc(sx + 9, top - 14, 18, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd66b'; g.beginPath(); g.ellipse(sx + 9, top - 12, 6, 11, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff6d0'; g.beginPath(); g.ellipse(sx + 9, top - 9, 3, 6, 0, 0, Math.PI * 2); g.fill();
    } else { g.fillStyle = C.ink; g.fillRect(sx + 8, top - 6, 2, 6); }
  });
  g.restore();
  pisi(g, `${n}. tjedan došašća`, x + 105, y + 160, { font: F.nun(21, 800), boja: C.cream, align: 'center' });
}
/* poštanska marka s nazubljenim rubom */
async function marka(g, D, x, y, w, h) {
  const s = postajaZa(D.km), c = cnv(w + 20, h + 20), m = c.getContext('2d');
  m.fillStyle = '#fffaf0'; m.fillRect(10, 10, w, h);
  m.fillStyle = '#7fb6c9'; m.fillRect(24, 24, w - 28, h - 28);
  const zemlja = zemljaZa(D.km).toUpperCase(), tok = await slika(IMG.zeton(s.id));
  const g2 = m.createLinearGradient(0, 24, 0, h); g2.addColorStop(0, '#9fd0e0'); g2.addColorStop(1, '#f3e2b8'); m.fillStyle = g2; m.fillRect(24, 24, w - 28, h - 28);
  const tw = w - 56; glatko(m, tok, 10 + (w - tw) / 2, 50, tw, tw);
  m.font = F.nun(19, 800); m.fillStyle = C.ink; m.textAlign = 'center'; m.fillText(zemlja, 10 + w / 2, 46);
  m.font = F.nun(34, 800); m.fillText(`${fmt(D.km)} km`, 10 + w / 2, h - 2);
  m.globalCompositeOperation = 'destination-out';
  for (let t = 10; t <= w + 10; t += 18) { m.beginPath(); m.arc(t, 10, 7, 0, Math.PI * 2); m.fill(); m.beginPath(); m.arc(t, h + 10, 7, 0, Math.PI * 2); m.fill(); }
  for (let t = 10; t <= h + 10; t += 18) { m.beginPath(); m.arc(10, t, 7, 0, Math.PI * 2); m.fill(); m.beginPath(); m.arc(w + 10, t, 7, 0, Math.PI * 2); m.fill(); }
  g.save(); g.shadowColor = 'rgba(31,23,36,.35)'; g.shadowOffsetX = 5; g.shadowOffsetY = 5; g.drawImage(c, x - 10, y - 10); g.restore();
}
/* žig pošte: krug s natpisom, datum i valovite crte */
function zig(g, D, cx, cy, r, seed) {
  const c = cnv(r * 2 + 260, r * 2 + 20), m = c.getContext('2d', { willReadFrequently: true }), ox = r + 10, oy = r + 10, ink = '#2b2440';
  m.strokeStyle = ink; m.lineWidth = 5; m.beginPath(); m.arc(ox, oy, r, 0, Math.PI * 2); m.stroke();
  m.lineWidth = 3; m.beginPath(); m.arc(ox, oy, r - 30, 0, Math.PI * 2); m.stroke();
  luk(m, `HODOČASNIK · DAN ${D.dan}`, ox, oy, r - 16, -Math.PI / 2, F.nun(18, 800), ink, 2);
  luk(m, 'RIM · JERUZALEM', ox, oy, r - 16, Math.PI / 2, F.nun(16, 800), ink, 2, true);
  m.font = F.nun(22, 800); m.fillStyle = ink; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillText(datumRim(D.datum), ox, oy);
  m.lineWidth = 4;
  for (let k = 0; k < 4; k++) { m.beginPath(); for (let t = 0; t <= 150; t += 4) { const xx = ox + r + 12 + t, yy = oy - 36 + k * 24 + Math.sin(t / 18) * 6; t ? m.lineTo(xx, yy) : m.moveTo(xx, yy); } m.stroke(); }
  otisak(c, seed, .45);
  g.save(); g.translate(cx, cy); g.rotate(-.14); g.globalAlpha = .82; g.drawImage(c, -ox, -oy); g.restore();
}

/* ================= KARTICE ================= */

/* 1) RAZGLEDNICA 1080×1350: „Pozdrav iz Splita!”, grad postaje, vozilo dana s Isusom, poleđina s porukom, markom i žigom */
async function razglednica(D) {
  await fontovi();
  const W = 1080, H = 1350, c = cnv(W, H), g = c.getContext('2d'), s = postajaZa(D.km), best = najbrze(D.res);
  g.fillStyle = C.deep; g.fillRect(0, 0, W, H); zvijezde(g, W, H, 3, 90);
  kutija(g, 36, 36, W - 72, H - 72, { fill: '#f6ecd6', rub: 6, sjena: 12 }); papir(g, 39, 39, W - 78, H - 78, '#f6ecd6', 11);
  // slika grada
  const ax = 66, ay = 66, aw = W - 132, ah = 640;
  crtajGrad(g, await slika(IMG.grad(s.id)), ax, ay, aw, ah, 2, .35);
  const sj = g.createLinearGradient(0, ay, 0, ay + 260); sj.addColorStop(0, 'rgba(15,40,48,.55)'); sj.addColorStop(1, 'rgba(15,40,48,0)'); g.fillStyle = sj; g.fillRect(ax, ay, aw, 260);
  g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip();
  await crtajVozilo(g, D, best, ax + aw - 46, ay + ah - 26, ay + 250, best === 'jet' || best === 'heli' ? 600 : 540, best === 'jet' || best === 'heli' ? 260 : 330);
  g.restore();
  const adv = tjedanDosasca(D.datum); if (adv) vijenac(g, ax + aw - 232, ay + 22, adv);
  g.save(); g.strokeStyle = C.ink; g.lineWidth = 6; g.strokeRect(ax, ay, aw, ah); g.restore();
  // natpis u stilu starih razglednica
  pisi(g, 'Pozdrav iz', ax + 36, ay + 82, { font: F.bal(58), boja: '#fff6dc', rub: 10, sjena: 5 });
  const ime = (s.km >= GOAL ? 'Jeruzalema' : s.g).toUpperCase(), maxW = adv ? aw - 330 : aw - 80;
  const vel = stani(g, ime, maxW, x => F.cin(x), 132, 54, 2);
  const gr = g.createLinearGradient(0, ay + 100, 0, ay + 100 + vel); gr.addColorStop(0, '#fff1c4'); gr.addColorStop(.55, C.gold); gr.addColorStop(1, '#d9801c');
  pisi(g, ime + '!', ax + 30, ay + 96 + vel * .92, { font: F.cin(vel), boja: gr, rub: 14, sjena: 8, razmak: 2 });
  // poleđina: lijevo poruka, desno marka i adresa
  const by = ay + ah + 34;
  g.save(); g.strokeStyle = 'rgba(31,23,36,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(612, by + 6); g.lineTo(612, H - 80); g.stroke(); g.restore();
  pisi(g, `HODOČASNIK · DAN ${D.dan} · ${datum(D.datum)}`, 72, by + 34, { font: F.nun(26, 800), boja: C.muted, razmak: 1 });
  pisi(g, fmt(D.km), 70, by + 160, { font: F.nun(136, 800), boja: C.ink });
  const kw = sirina(g, fmt(D.km), F.nun(136, 800));
  pisi(g, 'km', 82 + kw, by + 160, { font: F.nun(56, 800), boja: C.gold2 });
  pisi(g, `od ${fmt(GOAL)}`, 82 + kw, by + 104, { font: F.nun(26, 700), boja: C.muted });
  traka(g, D, 88, by + 214, 470);
  await plocice(g, D, 72, by + 290, 58, 9);
  const vat = await slika(IMG.vatrica);
  pix(g, vat, 0, 0, 128, 128, 66, by + 372, 72, 72);
  pisi(g, D.niz > 1 ? `${dana(D.niz)} zaredom` : 'Prvi dan na putu', 144, by + 420, { font: F.bal(36), boja: C.ink });
  pisi(g, '„Tko je cijelo vrijeme upravljao?”', 72, H - 74, { font: F.nun(25, 600), boja: C.muted });
  await marka(g, D, 830, by + 8, 168, 206);
  zig(g, D, 730, by + 214, 92, D.dan * 13 + 5);
  const lin = (y, t, f, b) => { g.save(); g.strokeStyle = 'rgba(31,23,36,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(648, y + 10); g.lineTo(W - 72, y + 10); g.stroke(); g.restore(); if (t) pisi(g, t, 652, y, { font: f, boja: b }); };
  lin(by + 352, 'Za tebe,', F.nun(32, 700), C.ink);
  lin(by + 410, 'kreni i ti na put:', F.nun(32, 700), C.ink);
  lin(by + 478, ADRESA, F.bal(48), C.pom);
  return c;
}

/* 2) STORY 1080×1920: karta puta od Rima do Jeruzalema, zlatni trag do današnje postaje */
async function putNaKarti(K, km) {
  // točka na karti za zadani kilometar (dionice s međutočkama iz karta.json)
  let i = 0; while (i < ST.length - 2 && ST[i + 1].km < km) i++;
  const a = ST[i], b = ST[i + 1], t = b.km > a.km ? Math.max(0, Math.min(1, (km - a.km) / (b.km - a.km))) : 1;
  const pts = [K.postaje[a.n], ...(K.putevi[`${a.n}>${b.n}`] || []), K.postaje[b.n]];
  const dl = []; let uk = 0; for (let j = 1; j < pts.length; j++) { const d = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); dl.push(d); uk += d; }
  let ost = t * uk; for (let j = 1; j < pts.length; j++) { if (ost <= dl[j - 1]) { const f = dl[j - 1] ? ost / dl[j - 1] : 0; return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f]; } ost -= dl[j - 1]; }
  return pts[pts.length - 1];
}
async function story(D) {
  await fontovi();
  const W = 1080, H = 1920, c = cnv(W, H), g = c.getContext('2d'), s = postajaZa(D.km), K = await karta();
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0d2129'); bg.addColorStop(.5, C.deep); bg.addColorStop(1, '#0f2830'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  zvijezde(g, W, H, 21, 180, 420);
  pisi(g, 'HODOČASNIK', W / 2, 300, { font: F.cin(96), boja: C.cream, rub: 12, sjena: 7, align: 'center', razmak: 3 });
  pisi(g, `Dan ${D.dan} · ${D.datum.getDate()}. ${MJ[D.datum.getMonth()]} ${D.datum.getFullYear()}.`, W / 2, 360, { font: F.nun(36, 700), boja: C.soft, align: 'center' });
  // karta
  const mx = 40, my = 410, mw = 1000, mh = 860, im = await slika(IMG.karta), k = mw / im.width;
  kutija(g, mx, my, mw, mh, { fill: C.deeper, rub: 0, sjena: 12 });
  g.save(); g.beginPath(); g.rect(mx, my, mw, mh); g.clip(); glatko(g, im, mx, my, im.width * k, im.height * k);
  const P = ([x, y]) => [mx + x * k, my + y * k];
  // cijeli put isprekidano, prijeđeni dio zlatom
  const cijeli = [], prijeden = [];
  for (let i = 0; i < ST.length; i++) {
    const p = P(K.postaje[ST[i].n]); if (i) { (K.putevi[`${ST[i - 1].n}>${ST[i].n}`] || []).forEach(q => cijeli.push({ p: P(q), more: false })); }
    cijeli.push({ p, more: K.more.includes(ST[i].n), st: ST[i] });
  }
  const kraj = P(await putNaKarti(K, Math.min(D.km, GOAL)));
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.setLineDash([2, 18]); g.strokeStyle = 'rgba(31,23,36,.75)'; g.lineWidth = 10; g.beginPath(); cijeli.forEach((q, i) => i ? g.lineTo(...q.p) : g.moveTo(...q.p)); g.stroke();
  g.strokeStyle = '#fff6dc'; g.lineWidth = 5; g.stroke(); g.setLineDash([]);
  // prijeđeni put: točke do trenutnog položaja
  { let i = 0; prijeden.push(P(K.postaje[ST[0].n])); while (i < ST.length - 1 && ST[i + 1].km <= D.km) { (K.putevi[`${ST[i].n}>${ST[i + 1].n}`] || []).forEach(q => prijeden.push(P(q))); prijeden.push(P(K.postaje[ST[i + 1].n])); i++; }
    if (i < ST.length - 1) { const a = ST[i], b = ST[i + 1], vs = [K.postaje[a.n], ...(K.putevi[`${a.n}>${b.n}`] || []), K.postaje[b.n]].map(P); for (let j = 1; j < vs.length - 1; j++) { if (Math.hypot(vs[j][0] - vs[0][0], vs[j][1] - vs[0][1]) < Math.hypot(kraj[0] - vs[0][0], kraj[1] - vs[0][1])) prijeden.push(vs[j]); } prijeden.push(kraj); } }
  g.strokeStyle = C.ink; g.lineWidth = 20; g.beginPath(); prijeden.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
  g.strokeStyle = C.gold; g.lineWidth = 11; g.stroke();
  for (const st of ST) { const [x, y] = P(K.postaje[st.n]), ok = st.km <= D.km; g.fillStyle = ok ? C.gold : '#fff6dc'; g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.arc(x, y, ok ? 9 : 7, 0, Math.PI * 2); g.fill(); g.stroke(); }
  // početak i cilj
  const [rx, ry] = P(K.postaje.Rim), [jx, jy] = P(K.postaje.Jeruzalem);
  const natpis = (t, x, y, al) => { g.save(); g.font = F.nun(28, 800); const w = g.measureText(t).width + 26; const bx = al === 'right' ? x - w : al === 'center' ? x - w / 2 : x; kutija(g, bx, y - 34, w, 46, { fill: C.panel, rub: 4, sjena: 4, r: 6 }); g.restore(); pisi(g, t, bx + 13, y, { font: F.nun(28, 800) }); };
  natpis('Rim', rx - 30, ry + 56, 'left'); natpis('Jeruzalem', jx - 24, jy + 66, 'right');
  // žeton postaje i hodočasnik
  const tok = await slika(IMG.zeton(s.id)), sp = P(K.postaje[s.n]);
  glatko(g, tok, sp[0] - 74, sp[1] - 150, 148, 148);
  const mah = await slika(IMG.mahanje(D.lik)); pix(g, mah, 0, 0, 192, 192, kraj[0] - 60, kraj[1] - 112, 120, 120);
  g.restore();
  g.save(); g.strokeStyle = C.ink; g.lineWidth = 6; g.strokeRect(mx, my, mw, mh); g.restore();
  // natpis gdje je stigao, iznad karte desno
  const tt = `${s.km >= GOAL ? 'U Jeruzalemu!' : 'Do ' + s.g}`; g.save(); g.font = F.bal(44); const tw = g.measureText(tt).width; g.restore();
  kutija(g, mx + mw - tw - 70, my + 26, tw + 44, 70, { fill: C.gold, rub: 5, sjena: 6, r: 10 }); pisi(g, tt, mx + mw - tw - 48, my + 76, { font: F.bal(44) });
  // donja ploča
  const py = 1320; kutija(g, 40, py, 1000, 330, { fill: C.panel, rub: 6, sjena: 12 }); papir(g, 43, py + 3, 994, 324, C.panel, 5);
  pisi(g, fmt(D.km), 80, py + 140, { font: F.nun(130, 800) }); const kw = sirina(g, fmt(D.km), F.nun(130, 800));
  pisi(g, 'km', 92 + kw, py + 140, { font: F.nun(54, 800), boja: C.gold2 });
  pisi(g, `${rod(D, 'prešao', 'prešla')} sam danas s Isusom`, 82, py + 192, { font: F.nun(30, 700), boja: C.muted });
  await plocice(g, D, 80, py + 230, 62, 10);
  const vat = await slika(IMG.vatrica); pix(g, vat, 0, 0, 128, 128, 820, py + 34, 128, 128);
  const niz = Math.max(1, D.niz || 0);
  pisi(g, String(niz), 884, py + 206, { font: F.nun(54, 800), align: 'center' });
  pisi(g, niz > 1 ? jd(niz, 'dan', 'dana', 'dana') + ' zaredom' : 'prvi dan', 884, py + 240, { font: F.nun(24, 700), boja: C.muted, align: 'center' });
  // poziv
  kutija(g, 190, 1712, 700, 96, { fill: C.gold, rub: 6, sjena: 8, r: 48 });
  pisi(g, `Kreni i ti · ${ADRESA}`, W / 2, 1776, { font: F.bal(46), align: 'center' });
  return c;
}

/* ================= TEKST ================= */
function tekst(D, vrsta = 'kratki', poveznica = 'https://' + ADRESA, pomak = 0) {
  const s = postajaZa(D.km), red = D.res.map(r => r && r.v ? EMO[r.v] + (r.a > 1 ? sup(r.a) : '') : '❌').join('');
  const n = Math.round(Math.min(1, D.km / GOAL) * 10), traka = '🟨'.repeat(n) + '⬜'.repeat(10 - n), cilj = s.km >= GOAL;
  const gdje = cilj ? 'Jeruzalem' : s.n, v = najbrze(D.res), isus = isusDana(D, pomak), [pz, pzN] = pozivDana(D, pomak);
  const vat = D.niz > 1 ? ' 🔥' + D.niz : '', isusRed = isus ? `${isus.emo} Isus: „${isus.t}”\n` : '';
  if (vrsta === 'sadasnji') {
    const uk = D.res.reduce((a, r) => a + (r ? r.a || 1 : 0), 0);
    return `Hodočasnik #${D.dan} · ${datum(D.datum)}\n${D.res.map(r => r && r.v ? EMO[r.v] + (r.a > 1 ? sup(r.a) : '') : '❌' + (r && r.a ? sup(r.a) : '')).join(' ')}\n${D.km} / ${GOAL} km · ${s.n} · pokušaja: ${uk}\n${poveznica}/`;
  }
  if (vrsta === 'kratki') return `Hodočasnik #${D.dan}${vat}${oznakaDana(D)}\n${red}\n${traka} ${gdje} · ${fmt(D.km)} km\n${isusRed}„${pz}” (${pzN}) 👉 ${poveznica}`;
  if (vrsta === 'razglednica') return `${uvodDana(D, cilj ? 'Jeruzalema' : s.g)}\nHodočasnik #${D.dan}: ${fmt(D.km)} od ${fmt(GOAL)} km${vat}\n${red}\n${isus ? `Isus mi je danas rekao: „${isus.t}”\n` : ''}„${pz}” (${pzN}) 👉 ${poveznica}`;
  if (vrsta === 'suputnik') {
    const x = { doG: cilj ? 'u Jeruzalem' : 'do ' + s.g, G: gdje, km: `${fmt(D.km)} km`, emo: EMO[v], riff: cilj ? SLIJEDI_JER : SLIJEDI[v], link: D.pratiLink || poveznica };
    return suputnikDana(D, x, pomak).t;
  }
  return '';
}

/* ================= IZBORNIK PODIJELI =================
   Tri oblika (zadnji izbor se pamti), glavni gumb Pošalji, Spremi sliku, Kopiraj tekst i poziv prijatelju.
   Slike se crtaju čim se izbornik otvori, a datoteka se pripremi unaprijed: Safari dopušta navigator.share samo odmah
   na dodir, pa se između dodira i dijeljenja ne smije ništa čekati. Tekst se kopira u istom dodiru. */
const KLJUC = 'hodocasnik2:dijeli';
const OBLICI = { razglednica: { ime: 'Razglednica', tekst: 'razglednica', crtaj: razglednica }, story: { ime: 'Story', tekst: 'kratki', crtaj: story }, tekst: { ime: 'Samo tekst', tekst: 'kratki' } };
let box = null, st = null, odakle = null;
const $b = s => box.querySelector(s);
const zapamti = o => { try { localStorage.setItem(KLJUC, o); } catch (e) { } };
const zadnji = () => { try { const o = localStorage.getItem(KLJUC); return OBLICI[o] ? o : 'razglednica'; } catch (e) { return 'razglednica'; } };
const poruka = t => { $b('.pdj-msg').textContent = t || ''; };
function kopirajTiho(t) { try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(() => true, () => false); } catch (e) { } return Promise.resolve(false); }
function kopirajStaro(t) { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } ta.remove(); return ok; }
async function kopiraj(t) { return (await kopirajTiho(t)) || kopirajStaro(t); }
function spremi(b, ime) { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = ime; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
const blob = (c, tip = 'image/png', q) => new Promise(ok => c.toBlob(ok, tip, q));
const imeDatoteke = o => `hodocasnik-${st.D.dan}-${o}.png`;

function napravi() {
  box = document.createElement('div');
  box.className = 'pdj'; box.hidden = true;
  box.innerHTML = `<div class="pdj-list" role="dialog" aria-modal="true" aria-labelledby="pdjH">
    <button class="pdj-x" type="button" aria-label="Zatvori">×</button>
    <h2 id="pdjH">Podijeli današnji put</h2>
    <div class="pdj-izb" role="radiogroup" aria-label="Oblik">${Object.entries(OBLICI).map(([k, o]) => `<button type="button" role="radio" data-o="${k}" aria-checked="false"><span class="pdj-th${k === 'tekst' ? ' pdj-txt' : ''}"></span><b>${o.ime}</b></button>`).join('')}</div>
    <button class="btn gold pdj-send" type="button">Pošalji</button>
    <div class="pdj-sp"><button type="button" data-a="spremi">Spremi sliku</button><button type="button" data-a="kopiraj">Kopiraj tekst</button></div>
    <button class="pdj-poziv" type="button" data-a="poziv">Pozovi prijatelja na put ▶</button>
    <p class="pdj-msg" role="status" aria-live="polite"></p>
  </div>`;
  document.body.appendChild(box);
  box.addEventListener('click', e => { if (e.target === box) zatvori(); });
  $b('.pdj-x').onclick = zatvori;
  box.querySelectorAll('.pdj-izb button').forEach(b => { b.onclick = () => odaberi(b.dataset.o); });
  $b('.pdj-izb').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const K = Object.keys(OBLICI), i = K.indexOf(st.oblik), n = K[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? K.length - 1 : 1)) % K.length];
    e.preventDefault(); odaberi(n); $b(`.pdj-izb [data-o="${n}"]`).focus();
  });
  $b('.pdj-send').onclick = posalji;
  $b('[data-a="spremi"]').onclick = spremiSliku;
  $b('[data-a="kopiraj"]').onclick = async () => { poruka(await kopiraj(tekstZa(st.oblik)) ? 'Tekst je kopiran. Zalijepi ga gdje želiš.' : 'Kopiranje ovdje nije dopušteno.'); };
  $b('[data-a="poziv"]').onclick = pozovi;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && box && !box.hidden) zatvori(); });
}
const tekstZa = o => tekst(st.D, OBLICI[o].tekst);
function odaberi(o) {
  st.oblik = o; zapamti(o); poruka('');
  box.querySelectorAll('.pdj-izb button').forEach(b => { const on = b.dataset.o === o; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  $b('[data-a="spremi"]').textContent = o === 'tekst' ? 'Spremi razglednicu' : 'Spremi sliku';
}
function mini(el, c) {
  const m = document.createElement('canvas'), w = 240, h = 300; m.width = w; m.height = h;
  const g = m.getContext('2d'), k = Math.max(w / c.width, h / c.height); g.imageSmoothingQuality = 'high';
  g.drawImage(c, (w - c.width * k) / 2, (h - c.height * k) / 2, c.width * k, c.height * k);
  el.replaceChildren(m);
}
/* nacrtaj sliku i pripremi datoteku (jednom po otvaranju) */
function pripremi(o) {
  if (!OBLICI[o].crtaj) return Promise.resolve(null);
  if (!st.posao[o]) st.posao[o] = (async () => {
    const c = await OBLICI[o].crtaj(st.D), b = await blob(c);
    st.platno[o] = c; st.dat[o] = new File([b], imeDatoteke(o), { type: 'image/png' }); st.blob[o] = b;
    if (box && !box.hidden) mini($b(`.pdj-izb [data-o="${o}"] .pdj-th`), c);
    return c;
  })().catch(e => { console.warn('Podijeli: slika se nije nacrtala', e); st.posao[o] = null; return null; });
  return st.posao[o];
}
function posalji() {
  const o = st.oblik, txt = tekstZa(o);
  if (o === 'tekst') {
    if (navigator.share) { navigator.share({ text: txt }).then(() => poruka(''), e => { if (!e || e.name !== 'AbortError') kopiraj(txt).then(ok => poruka(ok ? 'Tekst je kopiran. Zalijepi ga gdje želiš.' : 'Dijeljenje i kopiranje ovdje nisu dopušteni.')); }); return; }
    kopiraj(txt).then(ok => poruka(ok ? 'Tekst je kopiran. Zalijepi ga gdje želiš.' : 'Kopiranje ovdje nije dopušteno.')); return;
  }
  const f = st.dat[o];
  if (!f) { poruka('Još crtam sliku, samo trenutak…'); pripremi(o).then(c => poruka(c ? 'Slika je spremna. Dodirni Pošalji.' : 'Slika se nije nacrtala. Pokušaj ponovno.')); return; }
  kopirajTiho(txt);   // bez čekanja: dijeljenje mora krenuti u istom dodiru
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    navigator.share({ files: [f], text: txt }).then(() => poruka('Tekst je i kopiran, ako ga aplikacija ne prenese.'), e => {
      if (e && e.name === 'AbortError') return;
      if (e && e.name === 'NotAllowedError') { poruka('Dodirni Pošalji još jednom.'); return; }
      spremi(st.blob[o], f.name); poruka('Slika je spremljena, a tekst kopiran. Pošalji sliku i zalijepi tekst.');
    });
    return;
  }
  spremi(st.blob[o], f.name); poruka('Slika je spremljena, a tekst kopiran. Pošalji sliku i zalijepi tekst.');
}
async function spremiSliku() {
  const o = st.oblik === 'tekst' ? 'razglednica' : st.oblik;
  if (!st.blob[o]) { poruka('Još crtam sliku, samo trenutak…'); await pripremi(o); }
  if (!st.blob[o]) { poruka('Slika se nije nacrtala. Pokušaj ponovno.'); return; }
  spremi(st.blob[o], st.dat[o].name); poruka('Slika je spremljena.');
}
function pozovi() {
  const txt = tekst(st.D, 'suputnik');
  if (navigator.share) { navigator.share({ text: txt }).then(() => poruka(''), e => { if (!e || e.name !== 'AbortError') kopiraj(txt).then(ok => poruka(ok ? 'Poziv je kopiran. Zalijepi ga prijatelju.' : 'Kopiranje ovdje nije dopušteno.')); }); return; }
  kopiraj(txt).then(ok => poruka(ok ? 'Poziv je kopiran. Zalijepi ga prijatelju.' : 'Kopiranje ovdje nije dopušteno.'));
}
function otvori(D) {
  if (!box) napravi();
  odakle = document.activeElement;
  st = { D, oblik: zadnji(), posao: {}, platno: {}, dat: {}, blob: {} };
  box.querySelectorAll('.pdj-th:not(.pdj-txt)').forEach(el => { el.innerHTML = '<i>Crtam…</i>'; });
  $b('.pdj-txt').textContent = tekst(D, 'kratki');
  odaberi(st.oblik);
  box.hidden = false; document.documentElement.classList.add('pdj-otvoren');
  requestAnimationFrame(() => { box.classList.add('on'); $b(`.pdj-izb [data-o="${st.oblik}"]`).focus(); });
  fontovi().then(() => pripremi('razglednica')).then(() => pripremi('story'));
}
function zatvori() {
  if (!box || box.hidden) return;
  box.classList.remove('on'); box.hidden = true; document.documentElement.classList.remove('pdj-otvoren');
  if (odakle && odakle.focus) try { odakle.focus(); } catch (e) { }
}

window.Podijeli = { otvori, zatvori, tekst, razglednica, story, isusDana, danInfo, postajaZa };
})();
