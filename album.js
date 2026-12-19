/* Hodočasnik: Album svetaca. Navrhu su Isus, sv. Josip i Gospa (otključani svakome), a ispod njih tri skupine:
   Apostoli, Stari zavjet i Sveci; svaka se otvara na svoju stranicu (gumb Natrag vraća na početak albuma).
   Svetac sa sličicom je slagalica od 9 dijelova; likovi bez sličice (uskoro: true) stoje kao „Uskoro” dok ih ne nacrtamo.
   Album kreće zaključan: svaki završeni dnevni put od ALBUM_OD donosi točno jedan dio, i to nasumičnog sveca
   (danas sv. Duje, sutra sv. Franjo…). Da prvi svetac ne čeka dva mjeseca, dijelovi dolaze od najviše OTVORENIH svetaca
   odjednom; kad se jedan složi, otvori se sljedeći nasumični. Kao i ormar, sve se računa iz završenih dnevnih putova
   (hodocasnik2:GGGG-MM-DD, presuđuje ih poslužitelj, Veza.uskladi), pa se dio ne može dobiti dvaput ni unaprijed.
   U pregledniku se pamte preuzeti dijelovi (hodocasnik2:album3, popis [svetac, mjesto]) i sjeme nasumičnog redoslijeda.
   Sveci su PixelLab likovi u Ghibli-chibi stilu (kao Isus i Gospa): svaki stoji sam na svojoj sličici s gradom svoje postaje,
   zlatnim okvirom i tankom aureolom. Sličica je 192×256 piksela (2 piksela po jedinici od 96×128). Složeni svetac se pozdravi
   (kratki naklon) i onda diše. Slike su u likovi/album/: pozadine, sveci (mirno), disanje i pozdrav (trake okvira od 192 px),
   okvir, poleđina, aureola i prazno (uzorak za prazan utor). Disanje i pozdrav učitavaju se tek kad zatrebaju.
   Karizme su opisane u albumu; u igri počinju djelovati kad ih poslužitelj nauči (KARIZME_RADE). */
{
const KARIZME_RADE = false;
const ALBUM_OD = '2026-12-08';   // dani prije ovoga ne donose dijelove
const OTVORENIH = 3;               // od koliko svetaca odjednom dolaze dijelovi (10 = posve nasumično, prvi svetac tek za ~50 dana)
const KEY = 'hodocasnik2:album3', STARI_KEY = 'hodocasnik2:album';   // album3: popis dobivenih dijelova; album: stari zapis (samo broj)
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 120) : ms));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
/* Računalo: album je stupac kao na mobitelu (440 px), pa je na velikom ekranu bio sitan. Na širokom zaslonu stupac (.al) i
   prozor sveca (.al-list) dobiju CSS zoom koliko stane (--alz, najviše 1,7×, otvori), slike se crtaju gušće za toliko (DPR),
   a mjere iz getBoundingClientRect (vidljivi pikseli) dijele se s KA kad postaju CSS pikseli unutar stupca. */
let KA = 1, DPR = Math.min(3, window.devicePixelRatio || 1);
function zumAlbum(al) {
  KA = 1; box.style.removeProperty('--alz');
  if (matchMedia('(min-width: 760px) and (min-height: 480px)').matches) {
    const mh = al.style.minHeight; al.style.minHeight = '0px';
    const h = Math.max(700, al.offsetHeight), w = al.offsetWidth; al.style.minHeight = mh;   // 700: dio u okviru sveca, poruka i gumbi
    const k = Math.min(1.7, innerHeight * .96 / h, innerWidth * .94 / w);
    if (k > 1.03) { KA = k; box.style.setProperty('--alz', k.toFixed(3)); }
  }
  DPR = Math.min(3, window.devicePixelRatio || 1) * KA;
}
const jd = (n, a, b, c) => { const m = n % 10, s = n % 100; return m === 1 && s !== 11 ? a : m >= 2 && m <= 4 && (s < 12 || s > 14) ? b : c; };

/* ===== SVECI (redom puta) ===== lik: gdje je svetac na sličici (vrh i dno lika, sredina glave, visina aureole; pikseli sličice) */
const SV = [
  { id: 'petar', ime: 'Sv. Petar', gen: 'sv. Petra', postaja: 'Rim', kar: 'Stijena', opis: 'Pitanja iz teme <b>Crkva</b> donose 25 % više kilometara.',
    zasto: 'Isus je Petra nazvao stijenom na kojoj gradi svoju Crkvu (usp. Mt 16,18).', zivot: 'Ribar iz Galileje i prvi papa. Pokopan je u Rimu, gdje danas stoji Bazilika sv. Petra.',
    lik: { top: 6, dno: 186, cx: 100, hy: 38 } },
  { id: 'franjo', ime: 'Sv. Franjo Asiški', kratko: 'Sv. Franjo', gen: 'sv. Franje', postaja: 'Asiz', kar: 'Brat magarac', opis: '<b>Hodanje</b> vrijedi kao <b>Magarac</b>: čest odgovor daje 30 km umjesto 12.',
    zasto: 'Franjo je svoje tijelo od milja zvao „brat magarac”.', zivot: 'Siromašak iz Asiza. Propovijedao je pticama, a na La Verni primio Kristove rane.',
    lik: { top: 8, dno: 183, cx: 98, hy: 38 } },
  { id: 'klara', ime: 'Sv. Klara', gen: 'sv. Klare', postaja: 'Asiz', kar: 'Monstranca', opis: 'Jednom dnevno, kad istekne vrijeme, dobiješ još <b>15 sekundi</b>.',
    zasto: 'Prema predaji Klara je s Presvetim u ruci zaustavila napad na Asiz.', zivot: 'Franjina sljedbenica iz Asiza i utemeljiteljica klarisa.',
    lik: { top: 5, dno: 186, cx: 98, hy: 34 } },
  { id: 'antun', ime: 'Sv. Antun Padovanski', kratko: 'Sv. Antun', gen: 'sv. Antuna', postaja: 'Padova', kar: 'Nađeno', opis: 'Preskočeno pitanje ili pitanje kojem je isteklo vrijeme ipak donosi <b>12 km</b> (Hodanje).',
    zasto: 'Sveti Ante pomaže naći ono što je izgubljeno, pa ni izgubljeno pitanje nije sasvim izgubljeno.', zivot: 'Franjevac i veliki propovjednik. Grob mu je u Padovi, u bazilici koju zovu Il Santo.',
    lik: { top: 9, dno: 183, cx: 96, hy: 38 } },
  { id: 'duje', ime: 'Sv. Duje', gen: 'sv. Duje', postaja: 'Split', kar: 'Zvonik', zlatna: true, opis: 'Rijetki odgovori (<b>Motor, Helikopter i Mlažnjak</b>) donose 20 % više kilometara.',
    zasto: 'Zvonik sv. Duje diže se iznad cijelog Splita, a najviše lete i najrjeđi odgovori. Zlatna sličica albuma.', zivot: 'Biskup Salone i mučenik. Dioklecijanov mauzolej danas je njegova katedrala u Splitu.',
    lik: { top: 6, dno: 183, cx: 93, hy: 48 } },
  { id: 'vlaho', ime: 'Sv. Vlaho', gen: 'sv. Vlaha', postaja: 'Dubrovnik', kar: 'Svijeće', opis: 'Svako pitanje traje <b>4 sekunde dulje</b> (37 umjesto 33).',
    zasto: 'Na blagdan sv. Vlaha grlo se blagoslivlja s dvije prekrižene svijeće.', zivot: 'Biskup i mučenik, zaštitnik Dubrovnika.',
    lik: { top: 5, dno: 184, cx: 97, hy: 48 } },
  { id: 'nikola', ime: 'Sv. Nikola', gen: 'sv. Nikole', postaja: 'Mira', kar: 'Dar', opis: 'Prvi točan odgovor dana ide <b>vozilom više</b> (npr. Bicikl → Auto).',
    zasto: 'Nikola je potajno darivao siromašne, a i danas donosi darove djeci.', zivot: 'Biskup Mire, zaštitnik djece i pomoraca.',
    lik: { top: 6, dno: 183, cx: 91, hy: 48 } },
  { id: 'pavao', ime: 'Sv. Pavao', gen: 'sv. Pavla', postaja: 'Pafos', kar: 'Poslanice', opis: 'Pitanja iz teme <b>Biblija</b> donose 25 % više kilometara.',
    zasto: 'Pavlove poslanice velik su dio Novoga zavjeta.', zivot: 'Apostol naroda. Propovijedao je i na Cipru, u Pafosu (usp. Dj 13,6-12).',
    lik: { top: 10, dno: 183, cx: 98, hy: 38 } },
  { id: 'josip', ime: 'Sv. Josip', gen: 'sv. Josipa', postaja: 'Nazaret', otkljucan: true, kar: 'Čuvar', opis: 'Jednom tjedno propušteni dan <b>ne gasi vatricu</b>.',
    zasto: 'Josip je čuvao Svetu obitelj, a zaštitnik je i hrvatskoga naroda.', zivot: 'Marijin zaručnik i Isusov hranitelj, tesar iz Nazareta.',
    lik: { top: 12, dno: 184, cx: 99, hy: 38 } },
  { id: 'marija', ime: 'Blažena Djevica Marija', kratko: 'Gospa', gen: 'Gospe', postaja: 'Nazaret', otkljucan: true, pozdrav: false, kar: 'Zagovor',
    opis: 'Jednom dnevno, kad pogriješiš, isto pitanje dobiješ <b>još jednom</b>.',
    zasto: 'Marija zagovara za nas kod svoga Sina, kao na svadbi u Kani (usp. Iv 2,1-11).', zivot: 'Isusova majka iz Nazareta. Anđeo Gabrijel joj je ondje navijestio da će roditi Sina Božjega (usp. Lk 1,26-38).',
    lik: { top: 2, dno: 184, cx: 97, hy: 40 } },
  { id: 'jelena', ime: 'Sv. Jelena Križarica', kratko: 'Sv. Jelena', gen: 'sv. Jelene', postaja: 'Jeruzalem', kar: 'Pronalazak Križa', opis: 'Jednom dnevno, kad u pitanju dvaput promašiš, pokaže ti <b>prvo slovo</b> jednog odgovora.',
    zasto: 'Prema predaji Jelena je u Jeruzalemu tražila i pronašla Kristov križ.', zivot: 'Majka cara Konstantina. U Jeruzalemu je dala graditi crkve na svetim mjestima.',
    lik: { top: 4, dno: 186, cx: 99, hy: 50 } },
  /* Apostoli i likovi Staroga zavjeta dodani u prosincu 2026. (PixelLab, alati/album_lik.py, upute u docs/album-likovi.md).
     Lik bez sličice dobije uskoro: true (stoji kao „Uskoro”, ne daje dijelove). Karizmu (kar, opis, zasto) još nemaju. */
  { id: 'andrija', ime: 'Sv. Andrija', gen: 'sv. Andrije', postaja: 'Carigrad', lik: { top: 11, dno: 183, cx: 108, hy: 38 },
    zivot: 'Petrov brat, ribar iz Betsaide. Prvi je pošao za Isusom i doveo mu brata (usp. Iv 1,40-42). Prema predaji osnovao je Crkvu u Bizantu, današnjem Carigradu.' },
  { id: 'jakov_st', ime: 'Sv. Jakov Stariji', kratko: 'Sv. Jakov', gen: 'sv. Jakova', postaja: 'Jeruzalem', lik: { top: 8, dno: 185, cx: 102, hy: 39 },
    zivot: 'Zebedejev sin i Ivanov brat, ribar s Galilejskog jezera. Prvi je od apostola dao život za Krista, u Jeruzalemu (usp. Dj 12,2). Grob mu se štuje u Santiagu de Composteli.' },
  { id: 'ivan', ime: 'Sv. Ivan Apostol', kratko: 'Sv. Ivan', gen: 'sv. Ivana', postaja: 'Efez', lik: { top: 12, dno: 184, cx: 102, hy: 38 },
    zivot: 'Učenik kojega je Isus ljubio. Pod križem mu je Isus povjerio svoju Majku (usp. Iv 19,26-27). Napisao je Evanđelje, a pokopan je u Efezu.' },
  { id: 'filip', ime: 'Sv. Filip', gen: 'sv. Filipa', postaja: 'Hijerapolis', lik: { top: 10, dno: 182, cx: 102, hy: 38 },
    zivot: 'Apostol iz Betsaide. Prije umnažanja kruhova Isus ga je pitao gdje da kupe kruha za mnoštvo (usp. Iv 6,5-7). Prema predaji umro je u Hijerapolisu, nedaleko od Efeza.' },
  { id: 'bartol', ime: 'Sv. Bartol', gen: 'sv. Bartola', postaja: 'Rim', lik: { top: 7, dno: 185, cx: 98, hy: 39 },
    zivot: 'Apostol kojega Ivanovo evanđelje zove Natanael. Isus je za njega rekao da u njemu nema prijevare (usp. Iv 1,47). Moći su mu u Rimu, na otočiću usred Tibera.' },
  { id: 'toma', ime: 'Sv. Toma', gen: 'sv. Tome', postaja: 'Ortona', lik: { top: 9, dno: 184, cx: 100, hy: 38 },
    zivot: 'Apostol koji je htio dotaknuti Isusove rane, a onda rekao: „Gospodin moj i Bog moj!” (Iv 20,28). Prema predaji propovijedao je u Indiji, a moći su mu u Ortoni na Jadranu.' },
  { id: 'matej', ime: 'Sv. Matej', gen: 'sv. Mateja', postaja: 'Kafarnaum', lik: { top: 8, dno: 185, cx: 98, hy: 39 },
    zivot: 'Carinik iz Kafarnauma. Ostavio je carinarnicu čim mu je Isus rekao: „Pođi za mnom!” (Mt 9,9). Napisao je Evanđelje.' },
  { id: 'jakov_ml', ime: 'Sv. Jakov Mlađi', kratko: 'Sv. Jakov', gen: 'sv. Jakova', postaja: 'Jeruzalem', lik: { top: 9, dno: 184, cx: 102, hy: 38 },
    zivot: 'Alfejev sin, prema predaji Isusov rođak. Vodio je Crkvu u Jeruzalemu (usp. Dj 15,13) i napisao Jakovljevu poslanicu.' },
  { id: 'tadej', ime: 'Sv. Juda Tadej', gen: 'sv. Jude Tadeja', postaja: 'Rim', lik: { top: 7, dno: 185, cx: 100, hy: 39 },
    zivot: 'Apostol kojeg zovu i Tadej, da ga se ne miješa s Judom izdajnikom. Na Posljednjoj večeri pitao je Isusa zašto se ne objavi svijetu (usp. Iv 14,22). Moći su mu u Bazilici sv. Petra.' },
  { id: 'simun', ime: 'Sv. Šimun', gen: 'sv. Šimuna', postaja: 'Rim', lik: { top: 9, dno: 185, cx: 100, hy: 39 },
    zivot: 'Apostol kojeg zovu Revnitelj (usp. Lk 6,15). Prema predaji propovijedao je zajedno s Judom Tadejem, a moći su im zajedno u Bazilici sv. Petra.' },
  { id: 'matija', ime: 'Sv. Matija', gen: 'sv. Matije', postaja: 'Jeruzalem', lik: { top: 11, dno: 183, cx: 103, hy: 38 },
    zivot: 'Pratio je Isusa od krštenja do uzašašća. Nakon Judine izdaje apostoli su ga ždrijebom izabrali da bude dvanaesti (usp. Dj 1,21-26).' },
  { id: 'noa', ime: 'Noa', gen: 'Noe', postaja: 'Ararat', lik: { top: 11, dno: 183, cx: 98, hy: 38 },
    zivot: 'Pravednik koji je po Božjoj riječi sagradio korablju i u njoj spasio svoju obitelj i životinje od potopa. Poslije potopa Bog je na nebo stavio dugu kao znak saveza (usp. Post 9,13).' },
  { id: 'abraham', ime: 'Abraham', gen: 'Abrahama', postaja: 'Hebron', lik: { top: 9, dno: 184, cx: 101, hy: 38 },
    zivot: 'Otac vjere. Na Božji poziv ostavio je svoj kraj, a Bog mu je obećao potomstvo brojno kao zvijezde na nebu (usp. Post 15,5).' },
  { id: 'josip_eg', ime: 'Josip Egipatski', gen: 'Josipa', postaja: 'Egipat', lik: { top: 14, dno: 180, cx: 98, hy: 37 },
    zivot: 'Jakovljev sin kojega je otac darivao posebnom haljinom, a braća prodala u Egipat. Ondje je tumačio faraonove sne, spasio zemlju od gladi i oprostio braći (usp. Post 45,4-5).' },
  { id: 'mojsije', ime: 'Mojsije', gen: 'Mojsija', postaja: 'Sinaj', lik: { top: 8, dno: 184, cx: 99, hy: 39 },
    zivot: 'Izveo je Izraelce iz Egipta kroz Crveno more. Na gori Sinaju primio je od Boga ploče s Deset zapovijedi (usp. Izl 20,1-17).' },
  { id: 'david', ime: 'Kralj David', gen: 'Davida', postaja: 'Betlehem', lik: { top: 7, dno: 185, cx: 98, hy: 39 },
    zivot: 'Pastir iz Betlehema koji je praćkom pobijedio diva Golijata (usp. 1 Sam 17). Postao je kralj, svirao harfu i pjevao psalme.' },
  { id: 'estera', ime: 'Kraljica Estera', gen: 'Estere', postaja: 'Suza', lik: { top: 12, dno: 185, cx: 98, hy: 38 },
    zivot: 'Židovska djevojka koja je postala perzijska kraljica. Hrabro je, ne čekajući poziv, stala pred kralja i spasila svoj narod (usp. Est 4,16).' },
  { id: 'ilija', ime: 'Prorok Ilija', gen: 'Ilije', postaja: 'Karmel', lik: { top: 11, dno: 185, cx: 98, hy: 38 },
    zivot: 'Veliki prorok. Gavrani su mu donosili kruh, na gori Karmelu molitvom je spustio oganj s neba, a na nebo je otišao u ognjenim kolima (usp. 2 Kr 2,11).' },
  { id: 'jona', ime: 'Prorok Jona', gen: 'Jone', postaja: 'Jafa', lik: { top: 10, dno: 185, cx: 102, hy: 38 },
    zivot: 'Bježao je od Božjeg poziva lađom iz Jafe. Velika ga je riba progutala i nakon tri dana izbacila na kopno (usp. Jon 2,1-11), pa je otišao propovijedati u Ninivu.' },
  { id: 'tobija', ime: 'Tobija', gen: 'Tobije', postaja: 'Niniva', lik: { top: 9, dno: 187, cx: 100, hy: 39 },
    zivot: 'Sin pobožnog Tobita. Na dalekom putu pratio ga je arkanđeo Rafael, a žučju ribe ulovljene u Tigrisu izliječio je očeve oči (usp. Tob 11,11-13).' },
  { id: 'rafael', ime: 'Sv. Rafael arkanđeo', kratko: 'Sv. Rafael', gen: 'sv. Rafaela', postaja: 'Niniva', lik: { top: 11, dno: 185, cx: 99, hy: 38 },
    zivot: 'Arkanđeo čije ime znači „Bog liječi”. Kao suputnik vodio je i čuvao Tobiju na putu (usp. Tob 12,15), pa je zaštitnik putnika i hodočasnika.' },
  { id: 'danijel', ime: 'Prorok Danijel', gen: 'Danijela', postaja: 'Babilon', lik: { top: 7, dno: 185, cx: 102, hy: 39 },
    zivot: 'Mladić u Babilonu koji se molio Bogu i kad je to bilo zabranjeno. Bacili su ga u lavlju jamu, a Bog je poslao anđela da zatvori ralje lavovima (usp. Dn 6,23).' },
  /* Dodani 19. prosinca 2026.: Isus (navrhu albuma, uz Josipa i Gospu), Isusove učenice, još likova Staroga zavjeta i
     sveci od srednjeg vijeka do danas. Novi idu na kraj popisa: redoslijed popisa ulazi u izbor sljedećeg dijela. */
  { id: 'isus', ime: 'Isus Krist', kratko: 'Isus', gen: 'Isusa', postaja: 'Galilejsko jezero', otkljucan: true, lik: { top: 9, dno: 185, cx: 98, hy: 39 },
    zivot: 'Sin Božji koji je postao čovjekom i rodio se od Djevice Marije u Betlehemu. Propovijedao je oko Galilejskog jezera, umro za nas na križu i treći dan uskrsnuo (usp. 1 Kor 15,3-4).' },
  { id: 'marta', ime: 'Sv. Marta', gen: 'sv. Marte', postaja: 'Betanija', lik: { top: 7, dno: 186, cx: 97, hy: 39 },
    zivot: 'Lazarova sestra iz Betanije. Kad je Isus došao k njima, sva se dala u posluživanje (usp. Lk 10,38-42), a kad joj je umro brat, rekla je: „Ja vjerujem da si ti Krist, Sin Božji” (Iv 11,27).' },
  { id: 'marija_bet', ime: 'Sv. Marija Betanijska', kratko: 'Sv. Marija', gen: 'sv. Marije', postaja: 'Betanija', lik: { top: 6, dno: 188, cx: 97, hy: 40 },
    zivot: 'Martina i Lazarova sestra. Sjedila je Isusu do nogu i slušala ga, a pred njegovu muku pomazala mu je noge skupocjenom pomašću (usp. Iv 12,3).' },
  { id: 'magdalena', ime: 'Sv. Marija Magdalena', kratko: 'Sv. Magdalena', gen: 'sv. Marije Magdalene', postaja: 'Jeruzalem', lik: { top: 9, dno: 183, cx: 100, hy: 38 },
    zivot: 'Isusova učenica iz Magdale. Stajala je pod križem, a na Uskrs ujutro prva je vidjela uskrsloga Isusa i navijestila to apostolima (usp. Iv 20,11-18). Prema predaji caru je pokazala crveno jaje kao znak uskrsnuća.' },
  { id: 'adam', ime: 'Adam', gen: 'Adama', postaja: 'Eden', lik: { top: 9, dno: 183, cx: 100, hy: 38 },
    zivot: 'Prvi čovjek. Bog ga je oblikovao od praha zemaljskoga, udahnuo mu dah života i stavio ga u edenski vrt da ga obrađuje i čuva (usp. Post 2,7.15).' },
  { id: 'eva', ime: 'Eva', gen: 'Eve', postaja: 'Eden', lik: { top: 7, dno: 186, cx: 98, hy: 39 },
    zivot: 'Prva žena, „majka svih živih” (Post 3,20). Zmija ju je navela da jede s drveta spoznaje, ali Bog je obećao da će njezin potomak zmiji satrti glavu (usp. Post 3,15).' },
  { id: 'sara', ime: 'Sara', gen: 'Sare', postaja: 'Mamre', lik: { top: 9, dno: 185, cx: 97, hy: 39 },
    zivot: 'Abrahamova žena. Nasmijala se kad je čula da će u starosti roditi sina, a Bog joj je dao Izaka, čije ime znači „smijeh” (usp. Post 21,1-6).' },
  { id: 'melkisedek', ime: 'Melkisedek', gen: 'Melkisedeka', postaja: 'Šalem', lik: { top: 15, dno: 185, cx: 97, hy: 37 },
    zivot: 'Kralj Šalema i svećenik Boga Svevišnjega. Abrahamu je iznio kruh i vino i blagoslovio ga (usp. Post 14,18-20), pa je slika Krista i euharistije.' },
  { id: 'jakov_iz', ime: 'Jakov (Izrael)', kratko: 'Jakov', gen: 'Jakova', postaja: 'Betel', lik: { top: 9, dno: 186, cx: 102, hy: 39 },
    zivot: 'Izakov sin i Abrahamov unuk. U Betelu je u snu vidio ljestve do neba po kojima su se uspinjali i silazili anđeli (usp. Post 28,12). Bog mu je dao ime Izrael, a od njegovih dvanaest sinova potječe dvanaest plemena.' },
  { id: 'josua', ime: 'Jošua', gen: 'Jošue', postaja: 'Jerihon', lik: { top: 6, dno: 187, cx: 101, hy: 40 },
    zivot: 'Mojsijev pomoćnik i nasljednik koji je uveo narod u Obećanu zemlju. Kad su svećenici zatrubili u rogove, a narod povikao, srušile su se jerihonske zidine (usp. Jš 6,20).' },
  { id: 'salomon', ime: 'Kralj Salomon', gen: 'Salomona', postaja: 'Jeruzalem', lik: { top: 7, dno: 187, cx: 96, hy: 40 },
    zivot: 'Davidov sin. Od Boga nije tražio bogatstvo, nego mudro srce (usp. 1 Kr 3,9), a u Jeruzalemu je sagradio prvi Hram.' },
  { id: 'ezekiel', ime: 'Prorok Ezekiel', gen: 'Ezekiela', postaja: 'Babilon', lik: { top: 7, dno: 185, cx: 98, hy: 39 },
    zivot: 'Svećenik i prorok među prognanicima u Babilonu, uz rijeku Kebar. U viđenju je vidio dolinu suhih kostiju koje su oživjele kad je nad njima prorokovao (usp. Ez 37,1-14).' },
  { id: 'katarina', ime: 'Sv. Katarina Sienska', kratko: 'Sv. Katarina', gen: 'sv. Katarine', postaja: 'Siena', lik: { top: 9, dno: 184, cx: 98, hy: 38 },
    zivot: 'Dominikanska trećoredica iz Siene, crkvena naučiteljica i zaštitnica Europe. Pisala je papama i kraljevima, a papu je nagovorila da se iz Avignona vrati u Rim.' },
  { id: 'ignacije', ime: 'Sv. Ignacije Lojolski', kratko: 'Sv. Ignacije', gen: 'sv. Ignacija', postaja: 'Loyola', lik: { top: 12, dno: 181, cx: 96, hy: 37 },
    zivot: 'Španjolski vojnik iz Loyole. Dok se oporavljao od rane, čitao je živote svetaca i obratio se. Napisao je Duhovne vježbe i osnovao Družbu Isusovu, isusovce.' },
  { id: 'terezija', ime: 'Sv. Terezija Avilska', kratko: 'Sv. Terezija', gen: 'sv. Terezije', postaja: 'Ávila', lik: { top: 9, dno: 184, cx: 98, hy: 38 },
    zivot: 'Karmelićanka iz Ávile i crkvena naučiteljica. Obnovila je karmelski red, a molitvu je opisivala kao prijateljski razgovor s Bogom za kojega znamo da nas ljubi.' },
  { id: 'filip_neri', ime: 'Sv. Filip Neri', gen: 'sv. Filipa Nerija', postaja: 'Rim', lik: { top: 8, dno: 185, cx: 97, hy: 39 },
    zivot: 'Firentinac koji je postao apostol Rima. Bio je toliko vedar da ga zovu svecem radosti. Okupljao je mlade na molitvu, pjesmu i igru i osnovao Oratorij.' },
  { id: 'franjo_sal', ime: 'Sv. Franjo Saleški', kratko: 'Sv. Franjo Saleški', gen: 'sv. Franje Saleškoga', postaja: 'Annecy', lik: { top: 7, dno: 185, cx: 97, hy: 39 },
    zivot: 'Ženevski biskup sa sjedištem u Annecyju i crkveni naučitelj. Kad ljudi nisu dolazili na propovijedi, pisao je letke i gurao ih pod vrata, pa je zaštitnik novinara i pisaca. Učio je da se svetost živi u svakodnevici, s blagošću.' },
  { id: 'don_bosco', ime: 'Sv. Ivan Bosco', kratko: 'Don Bosco', gen: 'Don Bosca', postaja: 'Torino', lik: { top: 8, dno: 185, cx: 97, hy: 39 },
    zivot: 'Svećenik iz Torina, otac i učitelj mladih. Kao dječak žonglirao je i izvodio trikove da okupi društvo, a onda ih poveo na molitvu. Osnovao je salezijance i oratorije za siromašne mladiće.' },
  { id: 'savio', ime: 'Sv. Dominik Savio', kratko: 'Sv. Dominik', gen: 'sv. Dominika', postaja: 'Pijemont', lik: { top: 9, dno: 184, cx: 97, hy: 38 },
    zivot: 'Učenik Don Bosca u Torinu. Na prvu pričest odlučio je: „Radije umrijeti nego sagriješiti.” Umro je s 14 godina, a zaštitnik je ministranata.' },
  { id: 'padre_pio', ime: 'Sv. Pio iz Pietrelcine', kratko: 'Padre Pio', gen: 'Padre Pija', postaja: 'San Giovanni Rotondo', lik: { top: 9, dno: 184, cx: 97, hy: 38 },
    zivot: 'Kapucin koji je pedeset godina nosio Kristove rane, pa je ruke skrivao u rukavicama. Danima je ispovijedao, a u San Giovanniju Rotondu dao je sagraditi veliku bolnicu. Govorio je: „Moli, nadaj se i ne brini se.”' },
  { id: 'faustina', ime: 'Sv. Faustina Kowalska', kratko: 'Sv. Faustina', gen: 'sv. Faustine', postaja: 'Krakov', lik: { top: 9, dno: 183, cx: 98, hy: 38 },
    zivot: 'Poljska redovnica, apostolica Božjeg milosrđa. Isus je od nje tražio da se naslika njegova slika s natpisom „Isuse, uzdam se u tebe!”. Pokopana je u Krakovu.' },
  { id: 'carlo', ime: 'Sv. Carlo Acutis', kratko: 'Sv. Carlo', gen: 'sv. Carla', postaja: 'Asiz', lik: { top: 8, dno: 185, cx: 98, hy: 39 },
    zivot: 'Talijanski tinejdžer koji je volio računala i nogomet. Napravio je internetsku izložbu o euharistijskim čudesima, a euharistiju je zvao svojom „autocestom za nebo”. Umro je s 15 godina, a 2025. proglašen je svetim. Grob mu je u Asizu.' },
  /* Dodani 19. prosinca 2026. (drugi krug): Isusovi prijatelji i arkanđeli, patrijarsi, Ruta, Judita i Izaija te sveci
     od prvih mučenika do našeg doba. Naklon imaju Ivan Pavao II., Majka Terezija, Mala Terezija, Nikola Tavelić i Leopold
     Mandić (8 okvira); ostali samo dišu (pozdrav: false). */
  { id: 'lazar', ime: 'Sv. Lazar', gen: 'sv. Lazara', postaja: 'Betanija', pozdrav: false, lik: { top: 10, dno: 184, cx: 98, hy: 38 },
    zivot: 'Brat Marte i Marije iz Betanije i Isusov prijatelj. Kad je umro, Isus je zaplakao, a onda ga je nakon četiri dana pozvao iz groba: „Lazare, izađi!” (Iv 11,43).' },
  { id: 'ivan_krst', ime: 'Sv. Ivan Krstitelj', kratko: 'Sv. Ivan Krstitelj', gen: 'sv. Ivana Krstitelja', postaja: 'rijeka Jordan', pozdrav: false, lik: { top: 11, dno: 186, cx: 102, hy: 38 },
    zivot: 'Isusov preteča, sin Zaharije i Elizabete. Propovijedao je u pustinji odjeven u devinu dlaku i krstio Isusa u Jordanu. Kad ga je ugledao, rekao je: „Evo Jaganjca Božjega!” (Iv 1,29).' },
  { id: 'stjepan', ime: 'Sv. Stjepan prvomučenik', kratko: 'Sv. Stjepan', gen: 'sv. Stjepana', postaja: 'Jeruzalem', pozdrav: false, lik: { top: 9, dno: 185, cx: 100, hy: 39 },
    zivot: 'Jedan od prvih sedam đakona i prvi mučenik. Kamenovali su ga pred Jeruzalemom, a on je umirući molio: „Gospodine, ne uzmi im to za grijeh!” (Dj 7,60).' },
  { id: 'gabrijel', ime: 'Sv. Gabrijel arkanđeo', kratko: 'Sv. Gabrijel', gen: 'sv. Gabrijela', postaja: 'Nazaret', pozdrav: false, lik: { top: 11, dno: 183, cx: 99, hy: 38 },
    zivot: 'Arkanđeo čije ime znači „Bog je jak”. Zahariji je navijestio rođenje Ivana Krstitelja, a Mariji u Nazaretu da će roditi Sina Božjega (usp. Lk 1,26-38).' },
  { id: 'mihael', ime: 'Sv. Mihael arkanđeo', kratko: 'Sv. Mihael', gen: 'sv. Mihaela', postaja: 'Monte Sant’Angelo', pozdrav: false, lik: { top: 16, dno: 185, cx: 99, hy: 37 },
    zivot: 'Arkanđeo čije ime znači „Tko je kao Bog?”. Vođa je nebeske vojske koja je pobijedila zmaja, staru zmiju (usp. Otk 12,7-9). Od davnine se štuje u špilji na Monte Sant’Angelu.' },
  { id: 'izak', ime: 'Izak', gen: 'Izaka', postaja: 'Morija', pozdrav: false, lik: { top: 9, dno: 185, cx: 100, hy: 39 },
    zivot: 'Sin obećanja kojega su Abraham i Sara dobili u starosti. Na gori Moriji Bog je kušao Abrahama, ali je poštedio Izaka i dao ovna umjesto njega (usp. Post 22,13). Otac je Ezava i Jakova.' },
  { id: 'rebeka', ime: 'Rebeka', gen: 'Rebeke', postaja: 'Haran', pozdrav: false, lik: { top: 11, dno: 184, cx: 97, hy: 38 },
    zivot: 'Izakova žena. Kod zdenca je napojila Abrahamova slugu i sve njegove deve, pa je sluga prepoznao da ju je Bog izabrao za Izaka (usp. Post 24,15-20). Majka je Ezava i Jakova.' },
  { id: 'rahela', ime: 'Rahela', gen: 'Rahele', postaja: 'Betlehem', pozdrav: false, lik: { top: 10, dno: 182, cx: 102, hy: 38 },
    zivot: 'Pastirica i Jakovljeva ljubljena žena, za koju je Jakov služio četrnaest godina. Majka je Josipa Egipatskog i Benjamina, a pokopana je na putu za Betlehem (usp. Post 35,19).' },
  { id: 'ruta', ime: 'Ruta', gen: 'Rute', postaja: 'Betlehem', pozdrav: false, lik: { top: 9, dno: 184, cx: 97, hy: 38 },
    zivot: 'Moapka koja nije htjela ostaviti svekrvu Noemi: „Tvoj narod moj je narod, tvoj Bog moj je Bog” (Rut 1,16). U Betlehemu je pabirčila klasje, udala se za Boaza i postala prabaka kralja Davida.' },
  { id: 'judita', ime: 'Judita', gen: 'Judite', postaja: 'Betulija', pozdrav: false, lik: { top: 10, dno: 186, cx: 99, hy: 39 },
    zivot: 'Hrabra i pobožna udovica iz Betulije. Kad je asirska vojska opkolila grad, pouzdala se u Boga, sama otišla u neprijateljski tabor i spasila svoj narod (usp. Jdt 13).' },
  { id: 'izaija', ime: 'Prorok Izaija', gen: 'Izaije', postaja: 'Jeruzalem', pozdrav: false, lik: { top: 12, dno: 181, cx: 98, hy: 37 },
    zivot: 'Veliki prorok u Jeruzalemu. Navijestio je da će djevica začeti i roditi sina i da će mu ime biti Emanuel, „S nama Bog” (usp. Iz 7,14). Serafin mu je užarenim ugljenom očistio usne (usp. Iz 6,6-7).' },
  { id: 'kristofor', ime: 'Sv. Kristofor', gen: 'sv. Kristofora', postaja: 'Likija', pozdrav: false, lik: { top: 9, dno: 185, cx: 106, hy: 39 },
    zivot: 'Prema predaji div koji je putnike prenosio preko rijeke. Jedne noći nosio je dijete koje mu je bilo sve teže, a ono mu je reklo da nosi Krista, koji nosi cijeli svijet. Zaštitnik je putnika i vozača.' },
  { id: 'juraj', ime: 'Sv. Juraj', gen: 'sv. Jurja', postaja: 'Kapadocija', pozdrav: false, lik: { top: 9, dno: 185, cx: 102, hy: 39 },
    zivot: 'Rimski vojnik iz Kapadocije koji je dao život za Krista. Predaja ga slika kako pobjeđuje zmaja, znak pobjede vjere nad zlom. Zaštitnik je vojnika i izviđača.' },
  { id: 'jeronim', ime: 'Sv. Jeronim', gen: 'sv. Jeronima', postaja: 'Betlehem', pozdrav: false, lik: { top: 10, dno: 183, cx: 98, hy: 38 },
    zivot: 'Crkveni naučitelj rodom iz Stridona, na granici Dalmacije i Panonije. U Betlehemu je Bibliju preveo na latinski (Vulgata). Učio je: „Tko ne poznaje Pisma, ne poznaje Krista.” Uz njega se slika lav.' },
  { id: 'nikola_tav', ime: 'Sv. Nikola Tavelić', kratko: 'Sv. Nikola Tavelić', gen: 'sv. Nikole Tavelića', postaja: 'Šibenik', lik: { top: 11, dno: 182, cx: 98, hy: 38 },
    zivot: 'Franjevac iz Šibenika i prvi hrvatski svetac. S trojicom subraće propovijedao je u Jeruzalemu i ondje je 1391. dao život za Krista. Svetim ga je proglasio papa Pavao VI. 1970.' },
  { id: 'marko_kriz', ime: 'Sv. Marko Križevčanin', kratko: 'Sv. Marko', gen: 'sv. Marka Križevčanina', postaja: 'Križevci', pozdrav: false, lik: { top: 7, dno: 185, cx: 100, hy: 39 },
    zivot: 'Svećenik iz Križevaca i ostrogonski kanonik. U Košicama je 1619. s dvojicom isusovaca dao život jer nije htio zanijekati katoličku vjeru. Svetim ga je proglasio papa Ivan Pavao II. 1995.' },
  { id: 'leopold', ime: 'Sv. Leopold Bogdan Mandić', kratko: 'Sv. Leopold', gen: 'sv. Leopolda', postaja: 'Padova', lik: { top: 7, dno: 187, cx: 96, hy: 40 },
    zivot: 'Kapucin iz Herceg Novog, malen rastom, a velik ispovjednik. Više od trideset godina u Padovi je danima ispovijedao i tješio ljude. Svetim je proglašen 1983.' },
  { id: 'mala_terezija', ime: 'Sv. Terezija od Djeteta Isusa', kratko: 'Mala Terezija', gen: 'Male Terezije', postaja: 'Lisieux', lik: { top: 6, dno: 186, cx: 100, hy: 40 },
    zivot: 'Karmelićanka iz Lisieuxa koja je umrla s 24 godine. Učila je „mali put”: svaku sitnicu učiniti iz ljubavi prema Bogu. Obećala je da će s neba slati kišu ruža. Crkvena je naučiteljica.' },
  { id: 'majka_terezija', ime: 'Sv. Majka Terezija', kratko: 'Majka Terezija', gen: 'Majke Terezije', postaja: 'Kalkuta', lik: { top: 7, dno: 186, cx: 98, hy: 39 },
    zivot: 'Rođena u Skopju, u Kalkuti je služila najsiromašnijima, bolesnima i umirućima i osnovala Misionarke ljubavi. Godine 1979. dobila je Nobelovu nagradu za mir, a 2016. proglašena je svetom.' },
  { id: 'ivan_pavao', ime: 'Sv. Ivan Pavao II.', kratko: 'Ivan Pavao II.', gen: 'sv. Ivana Pavla II.', postaja: 'Rim', lik: { top: 11, dno: 183, cx: 100, hy: 38 },
    zivot: 'Papa iz Poljske koji je Crkvu vodio gotovo 27 godina i obišao cijeli svijet, a Hrvatsku tri puta. Na početku službe rekao je: „Ne bojte se!” Svetim je proglašen 2014.' }
];
/* ===== SKUPINE: navrhu albuma su Isus, sv. Josip i Gospa (VRH, otključani svakome), a ispod njih tri skupine koje se
   otvaraju na svoju stranicu. Skupina samo bira gdje se svetac pokazuje; dijelovi i dalje dolaze nasumično iz cijelog albuma
   (sljedeci), pa raspored ne mijenja ničiji napredak. */
const VRH = ['josip', 'isus', 'marija'];   // Isus u sredini, uz njega Josip i Gospa
const SKUPINE = [
  { id: 'apostoli', ime: 'Apostoli', pod: 'Dvanaestorica, Isusovi prijatelji i arkanđeli',   // redom iz Mt 10,2-4, pa Matija i Pavao
    sv: ['petar', 'andrija', 'jakov_st', 'ivan', 'filip', 'bartol', 'toma', 'matej', 'jakov_ml', 'tadej', 'simun', 'matija', 'pavao', 'marta', 'marija_bet', 'lazar', 'magdalena', 'ivan_krst', 'stjepan', 'gabrijel', 'mihael'] },
  { id: 'stari', ime: 'Stari zavjet', pod: 'Od Adama do proroka',
    sv: ['adam', 'eva', 'noa', 'abraham', 'sara', 'melkisedek', 'izak', 'rebeka', 'jakov_iz', 'rahela', 'josip_eg', 'mojsije', 'josua', 'ruta', 'david', 'salomon',
      'ilija', 'izaija', 'jona', 'tobija', 'rafael', 'judita', 'ezekiel', 'danijel', 'estera'] },
  { id: 'sveci', ime: 'Sveci', pod: 'Od prvih mučenika do danas',
    sv: ['kristofor', 'juraj', 'duje', 'vlaho', 'jelena', 'nikola', 'jeronim', 'franjo', 'klara', 'antun', 'nikola_tav', 'katarina', 'ignacije', 'terezija', 'filip_neri',
      'franjo_sal', 'marko_kriz', 'don_bosco', 'savio', 'leopold', 'mala_terezija', 'padre_pio', 'faustina', 'majka_terezija', 'ivan_pavao', 'carlo'] }
];
const IDX = new Map(SV.map((s, i) => [s.id, i]));
const uSkupini = sk => sk.sv.map(id => IDX.get(id));
/* SLAGALICE: sveci sa sličicom koji nisu otključani svakome; samo oni dobivaju dijelove. STARI je prvi popis albuma (deset svetaca):
   iz njega se i dalje računa nasumični redoslijed (niz), da nikome ne nestane ono što je već dobio, i oblici jezičaca (EDGES). */
const STARI = ['petar', 'franjo', 'klara', 'antun', 'duje', 'vlaho', 'nikola', 'pavao', 'josip', 'jelena'];
const IMA_SLIKU = SV.map((s, i) => i).filter(i => !SV[i].uskoro);
const SLAG = IMA_SLIKU.filter(i => !SV[i].otkljucan);
const skupinaOd = si => SKUPINE.findIndex(sk => sk.sv.includes(SV[si].id));   // -1: svetac je navrhu (VRH)
/* sličica je 96×128 jedinica (umjetnina 192×256 px); slagalica pokriva prozor okvira od (PX0, PY0), dijelovi 28×36 */
const N = 9, COLS = 3, ROWS = 3, CW = 96, CH = 128, PX0 = 6, PY0 = 7, CELLW = 28, CELLH = 36, PAD = 11;

/* ===== STANJE: dijelovi iz završenih dnevnih putova ===== */
const ut = k => Date.parse(k + 'T12:00:00Z');
function izvori() {   // popis zarađenih dijelova redom: jedan dio za svaki završeni dnevni put od ALBUM_OD
  const days = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), m = /^hodocasnik2:(\d{4}-\d{2}-\d{2})$/.exec(k || '');
      if (!m) continue;
      const v = store.get(k);
      if (m[1] >= ALBUM_OD && v && v.phase === 'end' && Array.isArray(v.res)) days.push({ d: m[1] });
    }
  } catch (e) { return []; }
  days.sort((a, b) => a.d.localeCompare(b.d));
  return days.slice(0, SLAG.length * N);
}
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
let A = null;
const fnv = t => { let h = 2166136261; for (const ch of String(t)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
function sjeme() {   // isto sjeme na svim uređajima istog hodočasnika, ako je prijava već tu
  const p = store.get('hodocasnik2:prijava'), id = p && typeof p.id === 'string' ? p.id : '';
  return id ? fnv(id) : Math.floor(Math.random() * 1e9);
}
/* Dobiveni dijelovi pamte se kao popis [id sveca, mjesto] (A.dob), pa im ništa ne mijenja ni novi svetac ni novi raspored.
   Stari zapis (v: 2) pamtio je samo broj preuzetih dijelova: oni se jednom izračunaju iz starog redoslijeda (stariNiz) i spreme. */
function ucitaj() {
  let a = store.get(KEY), novo = false;
  if (!a || a.v !== 3 || !Array.isArray(a.dob)) {
    const st = store.get(STARI_KEY), n = st && st.v === 2 && Number.isInteger(st.vidjeno) && st.vidjeno > 0 ? st.vidjeno : 0;
    a = { v: 3, seed: st && Number.isInteger(st.seed) ? st.seed : sjeme(), dob: [] };
    if (n) a.dob = stariNiz(a.seed).slice(0, n).map(([si, k]) => [SV[si].id, k]);
    novo = true;
  }
  if (!Number.isInteger(a.seed)) { a.seed = sjeme(); novo = true; }
  const bilo = new Set(), dob = a.dob.filter(p => {   // samo valjani dijelovi svetaca koji su slagalice, svaki jednom
    const si = Array.isArray(p) ? IDX.get(p[0]) : undefined, k = si === undefined ? -1 : p[1], kl = p && p[0] + '|' + k;
    if (si === undefined || SV[si].otkljucan || !Number.isInteger(k) || k < 0 || k >= N || bilo.has(kl)) return false;
    bilo.add(kl); return true;
  });
  if (dob.length !== a.dob.length) { a.dob = dob; novo = true; }
  A = a; if (novo) spremi();   // sjeme se pamti odmah, da tajni dio ne promijeni oblik
  return a;
}
// uz novi zapis i stari broj, da i stara verzija igre (otvorena u drugoj kartici) vidi koliko je dijelova preuzeto
const spremi = () => { store.set(KEY, A); store.set(STARI_KEY, { v: 2, seed: A.seed, vidjeno: A.dob.length }); };
const mijesaj = (r, o) => { for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
/* Stari redoslijed (do prosinca 2026.): svih 90 dijelova prvih deset svetaca (STARI), svaki dan dio nasumičnog sveca među
   OTVORENIH. Treba samo za prijenos starog zapisa; Josipovi dijelovi ispadaju (otključan je), pa ono iza njih stigne ranije. */
function stariNiz(seed) {
  const r = rnd(seed), red = mijesaj(r, [...Array(STARI.length).keys()]), otv = red.slice(0, OTVORENIH), slob = STARI.map(() => mijesaj(r, [...Array(N).keys()])), L = [];
  let dalje = otv.length;
  while (otv.length) {
    const j = Math.floor(r() * otv.length), si = otv[j];
    L.push([si, slob[si].pop()]);
    if (!slob[si].length) { otv.splice(j, 1); if (dalje < red.length) otv.push(red[dalje++]); }
  }
  return L.map(([o, k]) => [IDX.get(STARI[o]), k]).filter(([si]) => !SV[si].otkljucan);
}
const SVI = [...Array(N).keys()];
/* Sljedeći dio: dolazi od najviše OTVORENIH svetaca odjednom, najprije onih koje je igrač već počeo, pa novih po nasumičnom
   prvenstvu iz sjemena. Sveca i mjesto bira sjeme s brojem već dobivenih dijelova. Sve ovisi samo o sjemenu i o onome što je
   već dobiveno, pa svetac koji dobije sličicu uđe u igru bez ikakve promjene onoga što je već stiglo. */
let SLJ = null;
function sljedeci() {
  const kl = A.seed + '|' + A.dob.length;
  if (SLJ && SLJ.kl === kl) return SLJ.p;
  const ima = new Map();
  A.dob.forEach(([id, k]) => { if (!ima.has(id)) ima.set(id, new Set()); ima.get(id).add(k); });
  const br = si => ima.has(SV[si].id) ? ima.get(SV[si].id).size : 0, zap = [], nov = [];
  SLAG.forEach(si => { if (br(si) < N) (br(si) ? zap : nov).push(si); });
  nov.sort((x, y) => fnv(A.seed + ':' + SV[x].id) - fnv(A.seed + ':' + SV[y].id));
  const otv = zap.concat(nov.slice(0, Math.max(0, OTVORENIH - zap.length)));
  let p = null;
  if (otv.length) {
    const r = rnd(fnv(kl)), si = otv[Math.floor(r() * otv.length)], s = ima.get(SV[si].id), fale = SVI.filter(k => !(s && s.has(k)));
    p = [si, fale[Math.floor(r() * fale.length)]];
  }
  SLJ = { kl, p }; return p;
}
let IZ = [];
function osvjeziStanje() { ucitaj(); IZ = izvori(); if (A.dob.length > IZ.length) { A.dob = A.dob.slice(0, IZ.length); spremi(); } }
const imaju = si => SV[si].uskoro ? [] : SV[si].otkljucan ? SVI : A.dob.filter(p => p[0] === SV[si].id).map(p => p[1]);
const ceka = () => Math.max(0, IZ.length - A.dob.length);
const gotovi = () => IMA_SLIKU.filter(i => imaju(i).length >= N).length;
const pun = () => !sljedeci();

/* ===== POMOĆNO CRTANJE: platno, odsjaj i obris dijela ===== */
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
function odsjaj(A0, D, a = .38) {   // cel-odsjaj gore desno
  const W = A0.width, Hh = A0.height, d = .7 * D, rim = cnv(W, Hh), rg = rim.getContext('2d');
  rg.drawImage(A0, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#ffffff'; rg.fillRect(0, 0, W, Hh);
  rg.globalCompositeOperation = 'destination-out'; rg.drawImage(A0, -d, d);
  const g = A0.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(rim, 0, 0); g.restore();
}
function dorada(A0, D) {   // odsjaj, blaga sjena dolje lijevo i tanki gladak obris
  const W = A0.width, Hh = A0.height, g = A0.getContext('2d'), d = .7 * D;
  odsjaj(A0, D);
  const sh = cnv(W, Hh), sg = sh.getContext('2d');
  sg.drawImage(A0, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#1a1030'; sg.fillRect(0, 0, W, Hh);
  sg.globalCompositeOperation = 'destination-out'; sg.drawImage(A0, d * 1.4, -d * 1.4);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .16; g.drawImage(sh, 0, 0); g.restore();
  const out = cnv(W, Hh), og = out.getContext('2d'), t = .6 * D;
  for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; og.drawImage(A0, Math.cos(a) * t, Math.sin(a) * t); }
  og.globalCompositeOperation = 'source-in'; og.fillStyle = '#2a2032'; og.fillRect(0, 0, W, Hh);
  og.globalCompositeOperation = 'source-over'; og.drawImage(A0, 0, 0);
  return out;
}

/* ===== SLIKE (PixelLab, likovi/album/) ===== */
const UCIT = {};
function ucitaj1(put) {   // jedna slika; neuspjeh se ne pamti, pa se može pokušati opet
  if (!UCIT[put]) {
    UCIT[put] = new Promise((res, rej) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => { }) : Promise.resolve()).then(() => res(i)); i.onerror = () => rej(new Error('Album se nije učitao.')); i.src = 'likovi/album/' + put + '?v=1'; });
    UCIT[put].catch(() => { delete UCIT[put]; });
  }
  return UCIT[put];
}
/* Slike svetaca učitavaju se samo kad zatrebaju: za svece koji imaju barem jedan dio (ili su otključani) i za sveca čiji
   dio dolazi sljedeći. Zaključani se crtaju kao poleđina, pa im slika ne treba (33 sveca bila bi oko 0,8 MB odjednom). */
let IMG = null, BAZA = null;
const LIKOVI = {};
function ucitajLika(si) {
  if (!LIKOVI[si]) {
    LIKOVI[si] = Promise.all([ucitaj1(`pozadine/${SV[si].id}.png`), ucitaj1(`sveci/${SV[si].id}.png`)]).then(([p, s]) => { IMG.poz[si] = p; IMG.sv[si] = s; });
    LIKOVI[si].catch(() => { delete LIKOVI[si]; });
  }
  return LIKOVI[si];
}
const potrebni = () => { const s = IMA_SLIKU.filter(i => imaju(i).length), nx = sljedeci(); if (nx && !s.includes(nx[0])) s.push(nx[0]); return s; };
function priprema() {
  if (!BAZA) {
    BAZA = (async () => {
      const [okv, pol, aur, pra] = await Promise.all(['okvir.png', 'poledjina.png', 'aureola.png', 'prazno.png'].map(ucitaj1));
      IMG = { okv, pol, aur, pra, poz: [], sv: [] };
      IMG.maska = maska(okv);
      try { await document.fonts.load("700 20px Cinzel"); } catch (e) { }
    })();
    BAZA.catch(() => { BAZA = null; });
  }
  return BAZA.then(() => Promise.all(potrebni().map(ucitajLika)));
}
/* oblik sličice: sve osim prozirnih piksela izvan okvira (zaobljeni kutovi), da grad ne viri iza okvira */
function maska(okv) {
  const W = okv.width, H = okv.height, c = cnv(W, H), g = c.getContext('2d'); g.drawImage(okv, 0, 0);
  const d = g.getImageData(0, 0, W, H), px = d.data, van = new Uint8Array(W * H), st = [];
  for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
  while (st.length) { const i = st.pop(); if (van[i] || px[i * 4 + 3] > 8) continue; van[i] = 1; const x = i % W, y = (i - x) / W;
    if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y > 0) st.push(i - W); if (y < H - 1) st.push(i + W); }
  for (let i = 0; i < W * H; i++) { px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 0; px[i * 4 + 3] = van[i] ? 0 : 255; }
  g.putImageData(d, 0, 0); return c;
}
/* trake animacija (192×192 po okviru): disanje 8 okvira u krug, pozdrav 13 okvira jednom; učitavaju se kad zatrebaju */
const TRAKA = { disanje: 150, pozdrav: 95 };
const traka = (si, vrsta) => ucitaj1(`${vrsta}/${SV[si].id}.png`);

/* Pikseli ostaju oštri: umjetnina (192×256) se cijelim brojem poveća bez zaglađivanja, pa glatko smanji na mjeru.
   Jedno pomoćno platno služi svima, jer se crta jedno za drugim. */
const POM = cnv(8, 8);
function ostro(g, src, dw, dh, dx = 0, dy = 0) {
  const k = Math.max(1, Math.ceil(dw / src.width - .01)), w = src.width * k, h = src.height * k;
  if (k === 1) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, dx, dy, dw, dh); return; }
  if (POM.width < w || POM.height < h) { POM.width = Math.max(POM.width, w); POM.height = Math.max(POM.height, h); }
  const pg = POM.getContext('2d'); pg.clearRect(0, 0, w, h); pg.imageSmoothingEnabled = false; pg.drawImage(src, 0, 0, w, h);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(POM, 0, 0, w, h, dx, dy, dw, dh);
}
/* sličica u pikselima umjetnine (192×256): grad postaje, sjena, aureola i svetac. lik: [slika, x okvira u traci] */
const SLIKE = new Map();
function slika(si, lik) {
  const kljuc = si + '|' + (lik ? lik[0].src + lik[1] : 'm');
  if (SLIKE.has(kljuc)) return SLIKE.get(kljuc);
  if (SLIKE.size > 120) SLIKE.clear();
  const L = SV[si].lik, dy = 226 - L.dno, c = cnv(192, 256), g = c.getContext('2d'), hw = IMG.aur.width;
  g.imageSmoothingEnabled = false;
  g.drawImage(IMG.poz[si], 0, 0);
  g.fillStyle = 'rgba(20,14,30,.34)'; g.beginPath(); g.ellipse(L.cx, dy + L.dno - 1, 34, 4.5, 0, 0, Math.PI * 2); g.fill();
  g.drawImage(IMG.aur, Math.round(L.cx - hw / 2), Math.round(dy + L.top + L.hy - hw / 2));
  if (lik) g.drawImage(lik[0], lik[1], 0, 192, 192, 0, dy, 192, 192); else g.drawImage(IMG.sv[si], 0, dy);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(IMG.maska, 0, 0);
  SLIKE.set(kljuc, c); return c;
}
function sOkvirom(si) {   // za rezanje dijelova: slika s okvirom, bez imena (ime je na gornjem sloju)
  return pamti(`ko${si}`, () => { const c = cnv(192, 256), g = c.getContext('2d'); g.drawImage(slika(si), 0, 0); g.drawImage(IMG.okv, 0, 0); return c; });
}
const CACHE = new Map();
const pamti = (k, fn) => { if (!CACHE.has(k)) { if (CACHE.size > 80) CACHE.clear(); CACHE.set(k, fn()); } return CACHE.get(k); };
function slicica(si, U) {   // cijela sličica bez okvira na mjeri (okvir s imenom je poseban sloj, vidi ram)
  return pamti(`k${si}|${U}`, () => { const c = cnv(CW * U, CH * U); ostro(c.getContext('2d'), slika(si), c.width, c.height); return c; });
}
function ram(si, U) {   // gornji sloj: zlatni okvir i ime na pločici (pločica je na 228–245 px umjetnine)
  return pamti(`r${si}|${U}`, () => {
    const c = cnv(CW * U, CH * U), g = c.getContext('2d'), s = SV[si], k = c.width / 192, ime = s.kratko || s.ime;
    ostro(g, IMG.okv, c.width, c.height);
    let fs = 12.6; g.font = `700 ${fs * k}px Cinzel, Georgia, serif`;
    const max = 116 * k, w = g.measureText(ime).width; if (w > max) { fs *= max / w; g.font = `700 ${fs * k}px Cinzel, Georgia, serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,240,200,.45)'; g.fillText(ime, 96 * k, 237.2 * k);
    g.fillStyle = '#3b2406'; g.fillText(ime, 96 * k, 236.5 * k);
    return c;
  });
}
function silueta(si, U) {   // zaključana sličica: zvjezdana poleđina s križem
  return pamti(`x${U}`, () => { const c = cnv(CW * U, CH * U); ostro(c.getContext('2d'), IMG.pol, c.width, c.height); return c; });
}

/* ===== SLAGALICA: oblici dijelova (jezičci su isti za sve igrače) =====
   Dijelovi pokrivaju prozor okvira (6–90 × 7–115 jedinica); okvir s imenom uvijek je navrhu. */
const EDGES = SV.map((s, si) => {   // broj iz prvog popisa (STARI), da oblici dijelova ostanu isti
  const i = STARI.includes(s.id) ? STARI.indexOf(s.id) : 100 + fnv(s.id) % 100000, r = rnd(7919 * (i + 3));
  return { h: [...Array(ROWS - 1)].map(() => [...Array(COLS)].map(() => r() < .5 ? 1 : -1)), v: [...Array(ROWS)].map(() => [...Array(COLS - 1)].map(() => r() < .5 ? 1 : -1)) };
});
const kut = k => [PX0 + (k % COLS) * CELLW, PY0 + Math.floor(k / COLS) * CELLH];
const TAB = [[[-8, 0], [-6.6, 2.2], [-3.2, 4.0]], [[-6.2, 7.0], [-5.5, 10.2], [0, 10.2]], [[5.5, 10.2], [6.2, 7.0], [3.2, 4.0]], [[6.6, 2.2], [8, 0], [14, 0]]];
function rubPut(p, A0, B, sOut, nx, ny) {   // rub A0 → B; normala prema van (nx, ny); sOut: 1 jezičac van, -1 utor, 0 ravno
  if (!sOut) { p.lineTo(B[0], B[1]); return; }
  const L = Math.hypot(B[0] - A0[0], B[1] - A0[1]), dx = (B[0] - A0[0]) / L, dy = (B[1] - A0[1]) / L, m = Math.min(1, L / 32);
  const T = (u, v) => [A0[0] + dx * (L / 2 + u * m) + nx * v * m * sOut, A0[1] + dy * (L / 2 + u * m) + ny * v * m * sOut];
  p.lineTo(...T(-14, 0));
  for (const [a, b, c] of TAB) p.bezierCurveTo(...T(...a), ...T(...b), ...T(...c));
  p.lineTo(B[0], B[1]);
}
function dioPut(si, k, ox = 0, oy = 0) {
  const c = k % COLS, r = Math.floor(k / COLS), E = EDGES[si], [kx, ky] = kut(k), x0 = kx + ox, y0 = ky + oy, x1 = x0 + CELLW, y1 = y0 + CELLH;
  const top = r === 0 ? 0 : -E.h[r - 1][c], bot = r === ROWS - 1 ? 0 : E.h[r][c], lef = c === 0 ? 0 : -E.v[r][c - 1], rig = c === COLS - 1 ? 0 : E.v[r][c];
  const p = new Path2D(); p.moveTo(x0, y0);
  rubPut(p, [x0, y0], [x1, y0], top, 0, -1); rubPut(p, [x1, y0], [x1, y1], rig, 1, 0);
  rubPut(p, [x1, y1], [x0, y1], bot, 0, 1); rubPut(p, [x0, y1], [x0, y0], lef, -1, 0);
  p.closePath(); return p;
}

/* ===== DIJELOVI ===== */
function dioPlatno(si, k, U) {   // izrez iz sličice s okvirom, s obrisom i odsjajem
  const [x0, y0] = kut(k);
  const out = cnv((CELLW + PAD * 2) * U, (CELLH + PAD * 2) * U), g = out.getContext('2d');
  g.save(); g.scale(U, U); g.clip(dioPut(si, k, PAD - x0, PAD - y0)); g.setTransform(1, 0, 0, 1, 0, 0);
  ostro(g, sOkvirom(si), CW * U, CH * U, (PAD - x0) * U, (PAD - y0) * U); g.restore();
  return dorada(out, U * .9);
}
function poledjina(si, k, U) {   // poleđina dijela: sredina zvjezdane poleđine s križem
  const [x0, y0] = kut(k), W = CELLW + PAD * 2, H = CELLH + PAD * 2;
  const out = cnv(W * U, H * U), g = out.getContext('2d'), p = dioPut(si, k, PAD - x0, PAD - y0), m = .44;
  g.save(); g.scale(U, U); g.clip(p); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0b1634'; g.fillRect(0, 0, out.width, out.height);
  const w = CW * m * U, h = CH * m * U; ostro(g, IMG.pol, w, h, (W * U - w) / 2, (H * U - h) / 2);
  g.restore();
  g.save(); g.scale(U, U); g.lineWidth = 1.6; g.strokeStyle = SV[si].zlatna ? '#ffd35a' : '#e8b54a'; g.stroke(p); g.restore();
  return dorada(out, U * .9);
}
function prazniDijelovi(si, U, ima) {   // prazni utori: tamnoplavi zvjezdani uzorak s tankim zlatnim rubom
  const c = cnv(CW * U, CH * U), g = c.getContext('2d'), tw = Math.max(8, Math.round(IMG.pra.width * U / 2));
  const t = cnv(tw, tw); ostro(t.getContext('2d'), IMG.pra, tw, tw);
  const uz = g.createPattern(t, 'repeat');
  g.scale(U, U);
  for (let q = 0; q < N; q++) {
    if (ima.includes(q)) continue;
    const p = dioPut(si, q);
    g.save(); g.clip(p); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = uz; g.fillRect(0, 0, c.width, c.height); g.restore();
    g.save(); g.clip(p); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,10,.5)'; g.translate(.8, .8); g.stroke(p); g.restore();
    g.lineWidth = .9; g.strokeStyle = 'rgba(232,181,74,.62)'; g.stroke(p);
  }
  return c;
}
function ikonaDijela() {
  const U = 2.2 * DPR, c = cnv(54 * U, 54 * U), g = c.getContext('2d'); g.scale(U, U);
  const p = new Path2D(); p.moveTo(11, 11); rubPut(p, [11, 11], [43, 11], 1, 0, -1); rubPut(p, [43, 11], [43, 43], 1, 1, 0); rubPut(p, [43, 43], [11, 43], -1, 0, 1); rubPut(p, [11, 43], [11, 11], 1, -1, 0); p.closePath();
  const gr = g.createLinearGradient(0, 0, 0, 54); gr.addColorStop(0, '#ffd877'); gr.addColorStop(1, '#e0892e'); g.fillStyle = gr; g.fill(p);
  return dorada(c, U * 1.6);
}
const kopija = (src, w, h) => { const c = cnv(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); if (w) { c.style.width = w + 'px'; c.style.height = h + 'px'; } return c; };
const DIO_W = CELLW + PAD * 2, DIO_H = CELLH + PAD * 2;   // dio s mjestom za jezičce, u jedinicama

/* ===== PIKSELNI EFEKTI (PixelLab VFX, likovi/album/fx/) =====
   Listovi okvira: okvir w×h, cols u retku, n okvira, ms po okviru, sidro (ax, ay) = točka na koju se efekt stavlja. */
const FX = {
  otkrivanje: { w: 147, h: 198, cols: 4, n: 12, ms: 62, ax: 72, ay: 82 },     // zlatni prasak sa zvjezdicama kad se dio otkrije
  iskrice: { w: 232, h: 245, cols: 4, n: 12, ms: 83, ax: 111, ay: 128, petlja: 1 },   // iskrice oko dijela koji lebdi
  odsjaj: { w: 93, h: 115, cols: 4, n: 16, ms: 83, ax: 0, ay: 0, petlja: 1 },   // odsjaj na poleđini koja čeka
  utor: { w: 64, h: 80, cols: 4, n: 12, ms: 66, ax: 30, ay: 42 },             // dio sjedne u utor
  zrake: { w: 408, h: 580, cols: 4, n: 12, ms: 83, ax: 201, ay: 290, petlja: 1 },  // zrake iza složenog sveca
  vatromet: { w: 393, h: 215, cols: 4, n: 16, ms: 71, ax: 196, ay: 150 },     // zlatni vatromet iznad složenog sveca
};
const FXO = {};
async function fxOkviri(ime) {   // list izrezan u zasebna platna, jednom
  if (FXO[ime]) return FXO[ime];
  const f = FX[ime], im = await ucitaj1(`fx/${ime}.png`);
  return FXO[ime] = [...Array(f.n)].map((_, i) => { const c = cnv(f.w, f.h); c.getContext('2d').drawImage(im, (i % f.cols) * f.w, Math.floor(i / f.cols) * f.h, f.w, f.h, 0, 0, f.w, f.h); return c; });
}
/* efekt kao platno u roditelju: sidro na (x, y) u CSS pikselima roditelja, k = CSS piksela po pikselu efekta.
   Jednokratni se sam makne kad završi; petlja traje dok je platno u stranici. opt.ispod: stavi ga ispred tog elementa (iza po slojevima). */
function efekt(rod, ime, x, y, k, opt = {}) {
  const f = FX[ime], c = cnv(f.w * k * DPR, f.h * k * DPR);
  c.className = 'al-fx' + (opt.cls ? ' ' + opt.cls : '');
  c.style.cssText = `left:${x - f.ax * k}px;top:${y - f.ay * k}px;width:${f.w * k}px;height:${f.h * k}px`;
  if (opt.ispod) rod.insertBefore(c, opt.ispod); else rod.appendChild(c);
  if (reduce && !f.petlja) { c.remove(); return c; }
  fxOkviri(ime).then(O => {
    const g = c.getContext('2d'), t0 = performance.now(); let zad = -1;
    const korak = now => {
      if (!c.isConnected) return;
      let i = reduce ? Math.floor(f.n / 2) : Math.max(0, Math.floor((now - t0) / f.ms));   // okvir rAF-a zna biti malo prije t0
      if (!f.petlja && i >= f.n) { c.remove(); return; }
      i %= f.n;
      if (i !== zad) { zad = i; g.clearRect(0, 0, c.width, c.height); ostro(g, O[i], c.width, c.height); }
      if (!reduce) requestAnimationFrame(korak);
    };
    requestAnimationFrame(korak);
  }).catch(() => c.remove());
  return c;
}
function odsjajNa(mc, w) {   // odsjaj na maloj poleđini koja čeka (w: CSS širina dijela); dio je 100 px umjetnine
  const k = w / 100; mc.style.position = 'relative';
  efekt(mc, 'odsjaj', 17 * k, 4 * k, k);
}

/* ===== OKVIR SVECA: slojevi u .al-unutra (slika ili prazni utori i dijelovi, a navrhu okvir s imenom) ===== */
function velicina(max = 2.45) { const vw = Math.min(innerWidth, 440); return Math.max(1.4, Math.min(max, (vw - 76) / CW)); }
function okvir(si, u, opt = {}) {   // u: CSS piksela po jedinici sličice
  const U = u * DPR, s = SV[si], ima = imaju(si), W = CW * u, H = CH * u;
  const o = el('div', 'al-okvir' + (s.zlatna ? ' zlatna' : '')), un = el('div', 'al-unutra');
  un.style.width = W + 'px'; un.style.height = H + 'px'; o.appendChild(un);
  const sloj = (c, cls) => { c.style.width = W + 'px'; c.style.height = H + 'px'; c.className = cls; un.appendChild(c); return c; };
  if ((!ima.length || !IMG.sv[si]) && opt.silueta) { sloj(kopija(silueta(si, U)), 'al-pol'); o.appendChild(el('span', 'al-zakl', 'Zaključano')); return o; }
  if (ima.length >= N) sloj(kopija(slicica(si, U)), 'al-slika');
  else { sloj(prazniDijelovi(si, U, ima), 'al-prazno'); ima.forEach(k => un.appendChild(dioEl(si, k, u))); }
  sloj(kopija(ram(si, U)), 'al-ram');
  return o;
}
const ispodRama = (un, e) => un.insertBefore(e, un.querySelector('.al-ram'));
function dioEl(si, k, u) {
  const d = dioPlatno(si, k, u * DPR), [x0, y0] = kut(k);
  d.className = 'al-dio'; d.dataset.k = k;
  d.style.cssText = `left:${(x0 - PAD) * u}px;top:${(y0 - PAD) * u}px;width:${DIO_W * u}px;height:${DIO_H * u}px`;
  return d;
}

/* ===== PROZOR ALBUMA ===== */
const box = $('#album'), btn = $('#albumBtn');
let zauzet = false, kamo = null;
const poz = () => box.querySelector('.al-poz');
function vrh() { const b = box.querySelector('#alBr'); if (b) b.textContent = `${gotovi()}/${IMA_SLIKU.length}`; }
function tockica() {
  if (!btn) return;
  const n = ceka(); btn.classList.toggle('new', n > 0);
  const t = n ? `Album svetaca: ${n} ${jd(n, 'novi dio', 'nova dijela', 'novih dijelova')}` : 'Album svetaca';
  btn.setAttribute('aria-label', t); btn.title = t;
}
async function otvori(nacin) {
  if (!box) return;
  osvjeziStanje();
  kamo = document.activeElement;
  box.innerHTML = `<div class="al" role="dialog" aria-modal="true" aria-labelledby="alT">
    <div class="al-vrh"><h2 id="alT"><small>Hodočasnik</small>Album svetaca</h2><span class="al-chip" title="Složeni sveci">✦ <span id="alBr">0/10</span></span><button class="al-x" type="button" id="alX">Zatvori</button></div>
    <div class="al-poz" aria-live="polite"><p class="al-msg">Otvaram album…</p></div></div>`;
  box.hidden = false; document.documentElement.classList.add('al-otvoren');
  zumAlbum(box.querySelector('.al'));
  box.querySelector('#alX').onclick = zatvori; vrh();
  try { await priprema(); } catch (e) { poz().innerHTML = `<p class="al-msg">${esc(e.message)} Osvježi stranicu.</p>`; return; }
  if (nacin === 'album' || !ceka()) album(); else ekranDio();
  box.querySelector('#alX').focus({ preventScroll: true });
}
function zatvori() {
  if (!box || box.hidden) return;
  box.hidden = true; box.innerHTML = ''; zauzet = false; document.documentElement.classList.remove('al-otvoren');
  tockica(); if (zadnjiKraj) kraj(...zadnjiKraj);
  if (kamo && kamo.focus && document.contains(kamo)) kamo.focus({ preventScroll: true });
}
if (btn && box) {
  btn.onclick = () => otvori();
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden && !zauzet) { const m = box.querySelector('.al-modal'), nb = box.querySelector('.al-natrag'); if (m) m.remove(); else if (nb) nb.click(); else zatvori(); } });
}

/* ekran prije preuzimanja: odakle je dio i koliko ih čeka */
const datum = d => { const [y, m, dd] = d.split('-'); return `${+dd}. ${+m}.`; };
function ekranDio() {
  const P = poz(); P.innerHTML = ''; vrh();
  if (pun()) { P.appendChild(el('div', 'al-ploca al-ulaz', `<div class="al-nad">Album svetaca</div><h3>Album je pun!</h3><p>Svi sveci iz albuma putuju s tobom.</p>`)); return; }
  if (!ceka()) { album(); return; }
  const iz = IZ[A.dob.length], ostalo = ceka(), [si, k] = sljedeci();
  const p = el('div', 'al-ploca al-ulaz', `<div class="al-nad">Završeni put · ${datum(iz.d)}</div>
    <h3>Novi dio slagalice!</h3>
    <div class="al-mini"><span class="al-mc"></span><div><b>Čiji je ovaj dio?</b><small>Preuzmi ga i otkrij kojem svecu pripada.</small></div></div>
    <p>Svaki završeni dnevni put donosi jedan dio nasumičnog sveca.${ostalo > 1 ? ` Čeka te ${ostalo} ${jd(ostalo, 'dio', 'dijela', 'dijelova')} za ${ostalo} ${jd(ostalo, 'dan', 'dana', 'dana')}.` : ''}</p>`);
  const mc = p.querySelector('.al-mc'); mc.appendChild(kopija(poledjina(si, k, 1.5 * DPR), DIO_W * 1.5, DIO_H * 1.5)); odsjajNa(mc, DIO_W * 1.5);
  const b = el('button', 'al-btn', 'Preuzmi dio'); b.type = 'button'; b.onclick = preuzmi;
  const w = el('div', 'al-dno'); w.append(p, b);
  P.appendChild(w); b.focus({ preventScroll: true });
}

/* animacija: poleđina iskoči, zavrti se i otkrije dio uz zlatni prasak, NOVO i iskrice, dio uleti u svoj utor i bljesne */
async function preuzmi() {
  if (zauzet || !ceka()) return; zauzet = true;
  try { await priprema(); await animacija(); } finally { zauzet = false; }   // slika sveca čiji dio stiže
}
async function animacija() {
  if (pun() || !ceka()) return;
  const [si, k] = sljedeci(), s = SV[si], P = poz();
  if (!reduce && window.Zvuk && Zvuk.efekt) Zvuk.efekt('album_dolazi');   // uzbuđenje: pop, crescendo dok se vrti, prasak kad se otkrije (2,2 s)
  const dno = P.querySelector('.al-dno'); if (dno) dno.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(20px)' }], { duration: 260, fill: 'forwards' });
  await wait(240);
  P.innerHTML = '';
  const u = velicina(), BIG = 1.85, ub = u * BIG, Ub = ub * DPR;
  const pr = { width: P.offsetWidth, height: P.offsetHeight }, dw = (CELLW + PAD * 2) * ub, dh = (CELLH + PAD * 2) * ub;
  const cx = pr.width / 2, cy = Math.min(Math.max(pr.height * .42, dh * .7 + 40), 250);
  const leti = el('div', 'al-leti'), fl = el('div', 'al-flip');
  fl.style.width = dw + 'px'; fl.style.height = dh + 'px';
  const back = poledjina(si, k, Ub), front = dioPlatno(si, k, Ub);
  [back, front].forEach(c => { c.style.width = dw + 'px'; c.style.height = dh + 'px'; });
  front.style.transform = 'rotateY(180deg)'; front.style.visibility = 'hidden'; fl.append(back, front); leti.appendChild(fl);
  leti.style.transform = `translate(${cx - dw / 2}px,${cy - dh / 2}px)`; leti.style.perspective = '900px';
  const sj = el('div', 'al-sjena'); sj.style.top = (cy + dh * .42) + 'px'; sj.style.opacity = 0;
  P.append(sj, leti);
  // 1) poleđina iskoči
  await fl.animate([{ transform: 'scale(.15)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }],
    { duration: 420, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' }).finished;
  await wait(260);
  // 2) vrtnja s prstenovima; lice i poleđina izmjenjuju se po kutu
  const prst = [0, 1].map(i => { const r = el('div', 'al-prsten'), w = dw * (1.35 + i * .35); r.style.cssText = `width:${w}px;height:${w * .42}px;margin:${-w * .21}px 0 0 ${-w / 2}px;left:${cx}px;top:${cy}px`; P.appendChild(r); return r; });
  prst.forEach((r, i) => r.animate([{ transform: `rotate(${i ? 25 : -20}deg) scale(.6)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `rotate(${i ? 385 : -380}deg) scale(1.05)`, opacity: 0 }],
    { duration: 1150, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' }));
  fl.getAnimations().forEach(a => a.cancel()); fl.style.opacity = 1;
  await new Promise(res => {
    const T = reduce ? 1 : 1200, t0 = performance.now(), ease = t => 1 - Math.pow(1 - t, 3);
    const korak = now => {
      const t = Math.min(1, (now - t0) / T), a = 900 * ease(t), sc = 1 - .08 * Math.sin(Math.PI * t), vid = Math.cos(a * Math.PI / 180) >= 0;
      fl.style.transform = `scale(${sc}) rotateY(${a}deg)`; back.style.visibility = vid ? 'visible' : 'hidden'; front.style.visibility = vid ? 'hidden' : 'visible';
      if (t < 1) requestAnimationFrame(korak); else res();
    };
    requestAnimationFrame(korak);
  });
  prst.forEach(r => r.remove());
  sj.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: 'forwards' });
  // 3) zlatni prasak (PixelLab), zvijezda NOVO, iskrice oko dijela; dio lebdi. Dio je 100 px umjetnine širok (dw CSS piksela).
  efekt(P, 'otkrivanje', cx, cy, dw / 106, { cls: 'al-fx-vrh' });
  const isk = efekt(P, 'iskrice', cx, cy, dw / 160, { ispod: leti, cls: 'al-fx-pod' });
  const nvT = 'translateX(-50%) rotate(-8deg)';
  const nv = el('div', 'al-novo', '<span>NOVO!</span>'); nv.style.left = (cx + dw * .42) + 'px'; nv.style.top = Math.max(4, cy - dh / 2 - 46) + 'px'; P.appendChild(nv);
  nv.animate([{ transform: nvT + ' scale(0) rotate(-30deg)' }, { transform: nvT + ' scale(1.2) rotate(6deg)', offset: .6 }, { transform: nvT + ' scale(1)' }], { duration: 460, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'forwards' });
  const bob = leti.animate([{ transform: `translate(${cx - dw / 2}px,${cy - dh / 2}px)` }, { transform: `translate(${cx - dw / 2}px,${cy - dh / 2 - 8}px)` }], { duration: 800, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  const sjb = sj.animate([{ transform: 'scale(1)' }, { transform: 'scale(.82)', opacity: .7 }], { duration: 800, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  await wait(1400);
  // 4) okvir sveca dolazi odozdo, a dio leti u svoj utor
  const zona = el('div', 'al-zona'), nasl = el('div', 'al-slava', '&nbsp;'); nasl.style.visibility = 'hidden';
  zona.append(nasl);
  const ok = okvir(si, u); zona.appendChild(ok);
  const n0 = imaju(si).length;
  const napr = el('div', 'al-napr', `<span class="al-ik"></span><div class="al-traka svj"><i style="width:${n0 / N * 100}%"></i><span>${n0}/${N}</span></div>`);
  napr.querySelector('.al-ik').appendChild(kopija(ikonaDijela()));
  const msg = el('div', 'al-poruka', '&nbsp;'), red = el('div', 'al-red'), b1 = el('button', 'al-btn tamni', 'Album'), b2 = el('button', 'al-btn', 'Dalje');
  b1.type = b2.type = 'button'; red.append(b1, b2); red.style.visibility = 'hidden';
  zona.append(napr, msg, red);
  zona.style.opacity = 0; P.appendChild(zona);
  zona.style.minHeight = (zona.offsetHeight + 64) + 'px';
  const ulaz = zona.animate([{ opacity: 0, transform: 'translateY(60px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1,.4,1)' });
  zona.style.opacity = 1;
  nv.animate([{ opacity: 1 }, { opacity: 0, transform: nvT + ' scale(.6)' }], { duration: 260, fill: 'forwards' });
  isk.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then(() => isk.remove());
  sjb.cancel(); sj.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
  await Promise.all([wait(380), ulaz.finished.catch(() => { })]);
  bob.cancel();
  const un = ok.querySelector('.al-unutra'), ur = un.getBoundingClientRect(), prr = P.getBoundingClientRect();
  const c = k % COLS, [kx, ky] = kut(k), sx0 = (kx + CELLW / 2) * u, sy0 = (ky + CELLH / 2) * u;
  const tx = (ur.left - prr.left) / KA + (kx - PAD) * u, ty = (ur.top - prr.top) / KA + (ky - PAD) * u;
  const sx = cx - dw / 2, sy = cy - dh / 2, mx = (sx + tx) / 2 + (c - 1) * 40, my = Math.min(sy, ty) - 40;
  leti.style.transformOrigin = '0 0';
  await leti.animate([
    { transform: `translate(${sx}px,${sy}px) scale(1)` },
    { transform: `translate(${mx}px,${my}px) scale(${(1 + 1 / BIG) / 2 + .08}) rotate(${c === 0 ? -8 : 8}deg)`, offset: .45 },
    { transform: `translate(${tx}px,${ty}px) scale(${1 / BIG}) rotate(0deg)` }], { duration: 620, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' }).finished;
  // 5) dio sjedne: utor se zatvori, dio poskoči, prsten svjetla
  A.dob.push([s.id, k]); spremi(); tockica();
  const ima = imaju(si), staro = un.querySelector('.al-prazno'), novo = prazniDijelovi(si, u * DPR, ima);
  novo.style.cssText = staro.style.cssText; novo.className = 'al-prazno'; staro.replaceWith(novo);
  const de = dioEl(si, k, u); ispodRama(un, de); leti.remove();
  de.animate([{ transform: 'scale(1.16)', filter: 'brightness(1.5)' }, { transform: 'scale(.97)', filter: 'brightness(1.1)', offset: .55 }, { transform: 'scale(1)', filter: 'none' }], { duration: 420, easing: 'ease-out' });
  efekt(un, 'utor', sx0, sy0, u * .7); if (window.Zvuk && Zvuk.efekt) Zvuk.efekt('album_dio');
  const n = ima.length, tr = napr.querySelector('i'), ts = napr.querySelector('span:last-child');
  requestAnimationFrame(() => { tr.style.width = n / N * 100 + '%'; ts.textContent = `${n}/${N}`; });
  vrh();
  await wait(450);
  const dalje = () => (ceka() ? ekranDio() : album(null, skupinaOd(si)));
  const natpis = () => ceka() ? `Sljedeći dio (${ceka()})` : 'U album';
  if (n >= N) { red.remove(); await slava(si, zona, ok, napr, msg, dalje, natpis); return; }
  msg.innerHTML = `Dobio si dio za <b>${esc(s.gen)}</b>!<br>${n === 1 ? 'Novi svetac u albumu. ' : ''}${s.kar ? `Složi svih devet dijelova i dobij karizmu <b>${esc(s.kar)}</b>.` : 'Složi svih devet dijelova i svetac oživi u albumu.'}`;
  msg.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, fill: 'forwards' });
  b1.onclick = () => album(null, skupinaOd(si)); b2.onclick = dalje; b2.textContent = natpis();
  if (!ceka()) { b1.textContent = 'Zatvori'; b1.onclick = zatvori; }
  red.style.visibility = 'visible'; red.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
  b2.focus({ preventScroll: true });
}
/* svetac je složen: šavovi nestanu, zlatne zrake i vatromet (PixelLab), svetac se pokloni pa diše, karizma */
async function slava(si, zona, ok, napr, msg, dalje, natpis) {
  if (window.Zvuk && Zvuk.efekt) Zvuk.efekt('album_svetac');
  const s = SV[si], un = ok.querySelector('.al-unutra'), u = parseFloat(un.style.width) / CW, U = u * DPR;
  const full = slicica(si, U), fc = kopija(full, CW * u, CH * u); fc.className = 'al-cijela';
  ispodRama(un, fc); await wait(30); fc.style.opacity = 1;
  {   // zrake iza sličice i vatromet iznad nje; umjetnina sličice je 2 px po jedinici, efekti su u tim pikselima
    const zr = zona.getBoundingClientRect(), r = un.getBoundingClientRect(), k = u / 2, x = (r.left - zr.left + r.width / 2) / KA, y = (r.top - zr.top + r.height / 2) / KA;
    const z = efekt(zona, 'zrake', x, y, k, { ispod: ok, cls: 'al-fx-zrake' }); z.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: 'forwards' });
    efekt(zona, 'vatromet', x, (r.top - zr.top) / KA + 30 * k, Math.min(k, zr.width / KA / 400), { cls: 'al-fx-vrh' });
  }
  ok.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: .35 }, { transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(.2,1.3,.4,1)' });
  await wait(700);
  zivi(fc, si, true);
  const h = zona.querySelector('.al-slava'); h.textContent = `${s.ime} je u albumu!`; h.style.visibility = 'visible';
  h.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.08)', offset: .7 }, { opacity: 1, transform: 'scale(1)' }], { duration: 450, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
  napr.remove(); msg.remove();
  const kz = s.kar ? karizma(si, 'Nova karizma') : el('div', 'al-karizma', `<div class="al-nad">${esc(s.postaja)}</div><h3>${esc(s.ime)}</h3><p class="z">${esc(s.zivot)}</p>`); zona.appendChild(kz);
  kz.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' });
  const red = el('div', 'al-red'), b1 = el('button', 'al-btn tamni', 'Album'), b2 = el('button', 'al-btn', natpis());
  b1.type = b2.type = 'button'; b1.onclick = () => album(si); b2.onclick = dalje;
  if (!ceka()) { b1.textContent = 'Zatvori'; b1.onclick = zatvori; b2.onclick = () => album(si); }
  red.append(b1, b2); zona.appendChild(red); b2.focus({ preventScroll: true });
}
function karizma(si, nad) {
  const s = SV[si];
  return el('div', 'al-karizma', `<div class="al-nad">${esc(nad)}</div><h3>${esc(s.kar)}</h3><p>${s.opis}</p><p class="z">${esc(s.zasto)}</p>${KARIZME_RADE ? '' : '<p class="al-uskoro">Karizme počinju djelovati na putu uskoro. Do tada ih skupljaš.</p>'}`);
}
/* složeni svetac oživi: jednom se pozdravi (kratki naklon), pa diše u krug. Crta se samo slika; okvir s imenom je poseban sloj. */
async function zivi(c, si, pozdrav) {
  if (reduce) return;
  let d, p = null;
  try { d = await traka(si, 'disanje'); if (pozdrav && SV[si].pozdrav !== false) p = await traka(si, 'pozdrav'); } catch (e) { return; }
  if (!c.isConnected || c.dataset.zivi) return;
  c.dataset.zivi = 1;
  const g = c.getContext('2d'), nd = Math.round(d.width / 192), red = [];
  if (p) for (let f = 0; f < Math.round(p.width / 192); f++) red.push([p, f, TRAKA.pozdrav]);
  let i = 0, j = 0;
  const korak = () => {
    if (!c.isConnected) return;
    let im, f, ms;
    if (i < red.length) [im, f, ms] = red[i++]; else { im = d; f = j; ms = TRAKA.disanje; j = (j + 1) % nd; }
    g.clearRect(0, 0, c.width, c.height); ostro(g, slika(si, [im, f * 192]), c.width, c.height);
    setTimeout(korak, ms);
  };
  korak();
}
/* ===== ALBUM: navrhu Isus, Josip i Gospa, ispod njih tri skupine; skupina se otvara na svoju stranicu =====
   album(): početak albuma; album(si): stranica sveca si (ili početak, ako je navrhu) i njegov prozor; album(null, t): skupina t. */
function album(otvori, sk) {
  if (otvori != null) sk = skupinaOd(otvori);
  if (sk != null && sk >= 0) stranica(sk); else pocetak();
  if (otvori != null) detalj(otvori);
}
const brojke = ii => {   // koliko je složeno i koliko je dijelova u skupini
  const ima = ii.filter(i => !SV[i].uskoro), slag = ima.filter(i => !SV[i].otkljucan);
  return { ima, usk: ii.length - ima.length, slag, slo: ima.filter(i => imaju(i).length >= N).length, dij: slag.reduce((z, i) => z + imaju(i).length, 0) };
};
const ukupno = () => `${gotovi()} od ${IMA_SLIKU.length} složeno · ${A.dob.length} od ${SLAG.length * N} dijelova`;
function karticaSveca(i, u) {   // sličica u mreži: zaključana (poleđina), u slaganju ili složena
  const s = SV[i], b = el('button', 'al-kar'); b.type = 'button';
  if (s.uskoro) { b.setAttribute('aria-label', `${s.ime}, uskoro`); b.appendChild(uskoro(s, u)); b.onclick = () => detalj(i); return b; }
  const n = imaju(i).length;
  b.setAttribute('aria-label', `${s.ime}, ${n >= N ? 'složen' : n ? `${n} od ${N} dijelova` : 'zaključan'}`);
  b.appendChild(okvir(i, u, { silueta: true }));
  if (n >= N && !s.otkljucan) b.appendChild(el('span', 'al-stanje gotov', '✓'));
  else if (n && n < N) b.appendChild(el('span', 'al-stanje', `${n}/${N}`));
  b.onclick = () => detalj(i);
  return b;
}
function dnoAlbuma(w) {
  if (ceka()) { const nb = el('button', 'al-btn', `Preuzmi dio${ceka() > 1 ? ` (${ceka()})` : ''}`); nb.type = 'button'; nb.onclick = ekranDio; w.appendChild(nb); }
  w.appendChild(el('p', 'al-pravilo', 'Svaki završeni dnevni put donosi jedan dio slagalice nasumičnog sveca. Složi svih devet dijelova i svetac oživi u albumu.'));
}
function pocetak(fokus) {
  const P = poz(); P.innerHTML = ''; vrh();
  const w = el('div', 'al-ulaz al-albm al-pocetak');
  w.appendChild(el('p', 'al-zbroj', ukupno()));
  // Isus, Josip i Gospa: tri sličice u redu, dišu (ako nije uključeno smanjeno kretanje)
  const red = el('div', 'al-vrhsv'), u3 = Math.max(.9, Math.min(1.4, (Math.min(innerWidth, 440) - 28 - 20) / 3 / CW));
  VRH.forEach(id => {
    const i = IDX.get(id), b = karticaSveca(i, u3);
    if (id === 'isus') b.classList.add('al-isus');
    red.appendChild(b);
    const c = b.querySelector('.al-slika'); if (c) zivi(c, i, false);
  });
  w.appendChild(red);
  // tri skupine: gumb sa snopom sličica, imenom, opisom i napretkom
  const sk = el('div', 'al-skupine');
  SKUPINE.forEach((g, t) => {
    const ii = uSkupini(g), z = brojke(ii), b = el('button', 'al-sk'); b.type = 'button'; b.id = 'alSk' + t;
    const snop = el('span', 'al-snop'), uz = ii.filter(i => !SV[i].uskoro && imaju(i).length).sort((x, y) => imaju(y).length - imaju(x).length);
    const tri = uz.concat(ii.filter(i => !SV[i].uskoro && !uz.includes(i))).slice(0, 3).reverse();
    tri.forEach((i, j) => { const o = okvir(i, .42, { silueta: true }), zk = o.querySelector('.al-zakl'); if (zk) zk.remove(); o.style.setProperty('--r', `${(j - (tri.length - 1) / 2) * 9}deg`); snop.appendChild(o); });
    const tx = el('span', 'al-skt', `<span class="al-skn">${esc(g.ime)}</span><span class="al-skp">${esc(g.pod)}</span>
      <span class="al-traka svj"><i style="width:${z.slag.length ? z.dij / (z.slag.length * N) * 100 : 0}%"></i></span>
      <span class="al-skb">${z.slo} od ${z.ima.length} složeno${z.usk ? ` · ${z.usk} uskoro` : ''}</span>`);
    b.setAttribute('aria-label', `${g.ime}: ${z.slo} od ${z.ima.length} složeno, ${z.dij} od ${z.slag.length * N} dijelova`);
    b.append(snop, tx, el('span', 'al-skg', '›'));
    b.onclick = () => stranica(t);
    sk.appendChild(b);
  });
  w.appendChild(sk);
  dnoAlbuma(w);
  P.appendChild(w);
  if (fokus != null) { const b = w.querySelector('#alSk' + fokus); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); } }
}
function stranica(t) {
  const P = poz(); P.innerHTML = ''; vrh();
  const g = SKUPINE[t], ii = uSkupini(g), z = brojke(ii), w = el('div', 'al-ulaz al-albm');
  const nav = el('div', 'al-sknav'), nb = el('button', 'al-natrag', '<span aria-hidden="true">‹</span> Natrag'); nb.type = 'button';
  nb.setAttribute('aria-label', 'Natrag na početak albuma'); nb.onclick = () => pocetak(t);
  nav.append(nb, el('h3', '', esc(g.ime)));
  w.appendChild(nav);
  w.appendChild(el('p', 'al-zbroj', z.ima.length
    ? `${z.slo} od ${z.ima.length} složeno · ${z.dij} od ${z.slag.length * N} dijelova${z.usk ? ` · ${z.usk} uskoro` : ''}`
    : `${z.usk} ${jd(z.usk, 'lik stiže', 'lika stižu', 'likova stiže')} uskoro`));
  const u = Math.max(1.1, Math.min(1.75, (Math.min(innerWidth, 440) - 28 - 14 - 26) / 2 / CW)), m = el('div', 'al-mreza');
  ii.forEach(i => m.appendChild(karticaSveca(i, u)));
  w.appendChild(m);
  dnoAlbuma(w);
  P.appendChild(w);
  box.scrollTop = 0;
  nb.focus({ preventScroll: true });
}
function uskoro(s, u) {   // lik koji još nema sličicu: zvjezdana poleđina, ime i „uskoro”
  const W = CW * u, H = CH * u, o = el('div', 'al-okvir al-usk'), un = el('div', 'al-unutra'), c = kopija(silueta(0, u * DPR));
  un.style.width = W + 'px'; un.style.height = H + 'px'; c.style.width = W + 'px'; c.style.height = H + 'px'; c.className = 'al-pol';
  un.appendChild(c); o.appendChild(un); o.appendChild(el('span', 'al-zakl', `<b>${esc(s.ime)}</b>uskoro`));
  return o;
}
function detalj(i) {
  const s = SV[i], n = imaju(i).length, m = el('div', 'al-modal'), l = el('div', 'al-list');
  l.setAttribute('role', 'dialog'); l.setAttribute('aria-label', s.ime);
  const u = velicina(2.3), ow = el('div', 'al-okvirW'); ow.appendChild(s.uskoro ? uskoro(s, u) : okvir(i, u, { silueta: true }));
  l.appendChild(ow);
  if (s.kar) {   // karizmu dobije svetac kad mu je smislimo; dotad je nema
    const kz = karizma(i, n >= N ? 'Karizma' : `Karizma · složeno ${n}/${N}`); if (n < N) kz.classList.add('blijedo');
    l.appendChild(kz);
  }
  const gl = `<b>${esc(s.ime)}</b> · ${esc(s.postaja)}. `;
  l.appendChild(el('p', 'al-ziv', s.uskoro ? `${gl}${esc(s.zivot)}<br><i>Sličica stiže uskoro, a onda i dijelovi slagalice.</i>`
    : n ? gl + esc(s.zivot) : `${gl}Još nemaš nijedan njegov dio: dijelovi dolaze nasumično, po jedan za svaki završeni dnevni put.`));
  const b = el('button', 'al-btn tamni', 'Zatvori'); b.type = 'button'; b.onclick = () => m.remove(); l.appendChild(b);
  m.appendChild(l); m.onclick = e => { if (e.target === m) m.remove(); };
  box.appendChild(m); b.focus({ preventScroll: true });
  if (n >= N) { const c = ow.querySelector('.al-slika'); if (c) zivi(c, i, true); }
}

/* ===== KRAJ DANA: ploča s novim dijelom ili koliko fali ===== */
let zadnjiKraj = null;
async function kraj(el2, dnevni, dan) {
  if (!el2 || !dnevni) return;
  zadnjiKraj = [el2, dnevni, dan];
  osvjeziStanje(); tockica();
  if (!document.contains(el2)) return;
  try { await priprema(); } catch (e) { el2.innerHTML = ''; return; }
  const n = ceka();
  if (pun()) { el2.innerHTML = '<p class="note al-krajn">Album svetaca je pun: svi sveci iz albuma putuju s tobom.</p>'; return; }
  if (n) {
    const [si, k] = sljedeci();
    el2.innerHTML = `<div class="owon al-kraj in"><span class="al-mc"></span><div class="al-kt"><b>Novi dio slagalice!</b>
      <small>Album svetaca · preuzmi ga i otkrij čiji je</small></div>
      <button class="btn gold" type="button" id="alKraj">Preuzmi dio</button></div>`;
    { const mc = el2.querySelector('.al-mc'); mc.appendChild(kopija(poledjina(si, k, 1.1 * DPR), DIO_W * 1.1, DIO_H * 1.1)); odsjajNa(mc, DIO_W * 1.1); }
  } else {
    el2.innerHTML = `<p class="note al-krajn"><span class="al-mc"></span><span>Album svetaca: ${gotovi()} od ${IMA_SLIKU.length} svetaca, ${A.dob.length} od ${SLAG.length * N} dijelova. Sljedeći dio dobivaš za sljedeći završeni put. <button class="skip" type="button" id="alKraj">Album</button></span></p>`;
    el2.querySelector('.al-mc').appendChild(kopija(ikonaDijela(), 30, 30));
  }
  el2.querySelector('#alKraj').onclick = () => otvori(n ? null : 'album');
}

window.addEventListener('storage', e => { if (e.key && e.key.startsWith('hodocasnik2:')) { osvjeziStanje(); tockica(); } });
osvjeziStanje(); tockica();
/* tiho učitavanje u pozadini dok igrač igra (igra.js): slike albuma, efekti slagalice i trake sveca čiji dio dolazi sljedeći */
async function pripremi(lagano) {
  await priprema();
  if (lagano) return;
  for (const ime in FX) await fxOkviri(ime);
  osvjeziStanje(); const nx = sljedeci();
  if (nx) { await traka(nx[0], 'disanje'); if (SV[nx[0]].pozdrav !== false) await traka(nx[0], 'pozdrav'); }
}
window.Album = { otvori, zatvori, kraj, pripremi, osvjezi: () => { osvjeziStanje(); tockica(); }, SV: IMA_SLIKU.map(i => SV[i]), stanje: () => ({ dijelova: IZ.length, preuzeto: A.dob.length, sveci: gotovi() }), KARIZME_RADE };
}
