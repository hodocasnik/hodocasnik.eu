/* Hodočasnik: liturgijski dan za natpis na uvodnoj sceni ("Dan 8 · Druga nedjelja došašća").
   Računa se u pregledniku, bez baze: Uskrs po gregorijanskom računu, iz njega Pepelnica, Veliki tjedan, Duhovi,
   Presveto Trojstvo i Tijelovo; došašće iz Božića; nedjelje kroz godinu od Krštenja Gospodinova i unatrag od došašća.
   Stalne svetkovine i blagdani su u tablici FIKS. Svetkovina koja padne na nedjelju došašća, korizme ili vazmenog
   vremena seli se na ponedjeljak. Radnim danom piše samo liturgijsko vrijeme. Nazive treba pregledati svećenik. */
(() => {
const DAN = 864e5;
const utc = (y, m, d) => Date.UTC(y, m - 1, d);
const danUTC = dt => utc(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
const dow = t => new Date(t).getUTCDay();

function uskrs(y) {   // Meeus, Jones, Butcher
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return utc(y, Math.floor(n / 31), (n % 31) + 1);
}
function prvaDosasca(y) {   // četvrta nedjelja došašća je zadnja nedjelja prije Božića
  const b = utc(y, 12, 25), w = dow(b);
  return b - (w === 0 ? 7 : w) * DAN - 21 * DAN;
}
function krstenje(y) {      // prva nedjelja poslije Bogojavljenja (6. 1.)
  const bog = utc(y, 1, 6), w = dow(bog);
  return bog + (7 - w) * DAN;
}
function svetaObitelj(y) {  // nedjelja u božićnoj osmini, a ako je nema, 30. prosinca
  for (let d = 26; d <= 31; d++) if (dow(utc(y, 12, d)) === 0) return utc(y, 12, d);
  return utc(y, 12, 30);
}
const REDNI = ['', 'Prva', 'Druga', 'Treća', 'Četvrta', 'Peta', 'Šesta', 'Sedma'];
const FIKS = {
  '1-1': 'Sveta Bogorodica Marija', '1-6': 'Bogojavljenje', '2-2': 'Prikazanje Gospodinovo', '3-19': 'Sveti Josip',
  '3-25': 'Navještenje Gospodinovo', '6-29': 'Sveti Petar i Pavao', '8-15': 'Velika Gospa', '11-1': 'Svi sveti',
  '11-2': 'Dušni dan', '12-8': 'Bezgrješno začeće BDM', '12-25': 'Božić', '12-26': 'Sveti Stjepan'
};

function dan(datum) {
  const t = danUTC(datum || new Date()), dt = new Date(t), y = dt.getUTCFullYear(), w = dt.getUTCDay();
  const U = uskrs(y), A = prvaDosasca(y), K = krstenje(y), od = x => Math.round((t - x) / DAN);
  const kljuc = d => `${new Date(d).getUTCMonth() + 1}-${new Date(d).getUTCDate()}`;
  const nedjelja = w === 0;

  // Vazmeno trodnevlje, Veliki tjedan i vazmena osmina
  const u = od(U);
  if (u === -7) return 'Cvjetnica';
  if (u === -3) return 'Veliki četvrtak';
  if (u === -2) return 'Veliki petak';
  if (u === -1) return 'Velika subota';
  if (u === 0) return 'Uskrs';
  if (u === 1) return 'Uskrsni ponedjeljak';
  if (u === -46) return 'Pepelnica';
  if (u === 49) return 'Duhovi';
  if (u === 56) return 'Presveto Trojstvo';
  if (u === 60) return 'Tijelovo';

  const dosasce = t >= A && t < utc(y, 12, 25);
  const korizma = u > -46 && u < -3;
  const vazmeno = u > 0 && u < 49;

  // stalne svetkovine: u Velikom tjednu i vazmenoj osmini ih ne pišemo, a s nedjelje došašća,
  // korizme ili vazmenog vremena sele se na ponedjeljak
  const povlastena = x => (x >= A && x < utc(y, 12, 25)) || (od(x) > -46 && od(x) < -7) || (od(x) > 7 && od(x) < 49);
  if (t === svetaObitelj(y)) return 'Sveta Obitelj';
  const fiks = FIKS[kljuc(t)];
  if (fiks && !(u >= -7 && u <= 7) && !(nedjelja && povlastena(t))) return fiks;
  if (w === 1) {
    const jucer = t - DAN, fj = FIKS[kljuc(jucer)];
    if (fj && povlastena(jucer) && !(u - 1 >= -7 && u - 1 <= 7)) return fj;
  }
  if (t === K) return 'Krštenje Gospodinovo';

  if (nedjelja) {
    if (dosasce) return `${REDNI[Math.round((t - A) / DAN / 7) + 1]} nedjelja došašća`;
    if (korizma) return `${REDNI[Math.round((u + 42) / 7) + 1]} korizmena nedjelja`;
    if (vazmeno && u <= 35) return `${REDNI[u / 7 + 1]} vazmena nedjelja`;
    if (t === A - 7 * DAN) return 'Krist Kralj svega stvorenja';
    if (t > K && u < -46) return `${Math.round((t - K) / DAN / 7) + 1}. nedjelja kroz godinu`;
    if (u > 49 && t < A) return `${35 - Math.round((A - t) / DAN / 7)}. nedjelja kroz godinu`;
  }
  if (dosasce) return 'Došašće';
  if (t >= utc(y, 12, 25) || t < K) return 'Božićno vrijeme';
  if (u > -7 && u < -3) return 'Veliki tjedan';
  if (korizma) return 'Korizma';
  if (vazmeno) return 'Vazmeno vrijeme';
  return 'Vrijeme kroz godinu';
}

/* liturgijsko vrijeme kao ključ (Dnevnik bira pitanje po njemu): dosasce, bozic (do Krštenja Gospodinova),
   korizma (od Pepelnice do Velike subote), uskrs (od Uskrsa do Duhova), kroz-godinu */
function vrijeme(datum) {
  const t = danUTC(datum || new Date()), y = new Date(t).getUTCFullYear(), u = Math.round((t - uskrs(y)) / DAN);
  if (t >= prvaDosasca(y) && t < utc(y, 12, 25)) return 'dosasce';
  if (t >= utc(y, 12, 25) || t <= krstenje(y)) return 'bozic';
  if (u >= -46 && u < 0) return 'korizma';
  if (u >= 0 && u <= 49) return 'uskrs';
  return 'kroz-godinu';
}

window.Liturgija = { dan, vrijeme, uskrs: y => new Date(uskrs(y)) };
})();
