# Ispravci podataka (prijedlog)

Popis je izradio `node alati/priprema-kategorije.js` s motorom v2 iz `data/kategorije.json` od 7. prosinca 2026. **Baza nije dirana**, a `data/kategorije.json` se ne uređuje ručno: ispravci idu u `igra.odgovori.uzorci` i `igra.krivi_odgovori` tek uz odobrenje.

Motor v2 sada sam čita svih 16 706 imena, pa nijedan ispravak nije hitan. Popis ima četiri dijela, po važnosti:

1. **Krivi odgovor koji igra prima kao točan** (vrsta „krivi odgovor”): uzorak krivog odgovora pokriva i točan odgovor iste kategorije, pa krivi nikad ne dođe na red. Treba ukloniti jedan od njih.
2. **Glavni dio imena koji motor prima, a uzorci ne** (tablica pri kraju). Većina je u redu: „Bl. Alojzije Stepinac” uz „– 10. veljače”. Neki su samo početak molitve ili izreke: „Bože” iz „Bože, čuvaj Hrvatsku”, „Zdravo” iz „Zdravo, Kraljice”. Ako takav početak ne treba vrijediti, dodaj ga kao krivi odgovor te kategorije i motor ga više neće primiti.
3. **Uzorci bez imena**: kad igrač uz ime doda riječ viška, pravilo o imenu ne pomaže i presuđuju uzorci, a oni daju drugi odgovor. Prijedlog „dodati uzorak” je provjeren: popravlja to ime, a ostale presude u kategoriji ostaju iste. „Ručno” znači da takav uzorak ne pomaže ili mijenja drugo ime (npr. Kleofa: `kleof*` stoji i uz Učenike na putu u Emaus).
4. **Najširi uzorci** (tablica na kraju): odgovori koji primaju puno imena iz drugih kategorija.

- Imena koja judge ne čita kao vlastiti odgovor: 0
- Imena koja sami uzorci ne čitaju kao vlastiti odgovor: 217 (uzorak od riječi imena popravlja 213, bez promjene ostalih presuda)
- Glavni dio imena koji motor prima, a uzorci ne: 96
- Krivi odgovor koji igra prima kao točan: 2
- Preširoki uzorci (3 ili više od 200 tuđih imena): 644
- Kratke osnove sa zvjezdicom (3 slova): 1174

### Abraham (`abraham`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Špilja Makpela, Sarin grob | uzorci daju „Sara, Abrahamova žena” (više pojmova) | dodati uzorak `spilj* makpel* sarin grob` |

### Došašće i Božić (`advent`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Post i nemrs na Badnji dan | uzorci daju „Badnjak” (više pojmova) | dodati uzorak `post nemrs badnj* dan` |
| uzorci bez imena | Zvjezdari i Sveta tri kralja | uzorci daju „Betlehemska zvijezda” (više pojmova) | dodati uzorak `zvjezdar* tri kralj*` |
| uzorci bez imena | Pucanje na Badnjak | uzorci daju „Badnjak” (više pojmova) | dodati uzorak `pucanj* badnja*` |

### Anđeo na stranim jezicima (`andeonastranim`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Malaika (malak) | uzorci daju „Malak (mal'akh)” (više pojmova) | ručno (uzorak `malaik* malak` mijenja: Malak (mal'akh)) |

### Badnja večer (`badnjavecer`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Proglas Rođenja Kristova (Kalenda) | uzorci daju „Koledari i čestitari” (više pojmova) | dodati uzorak `progla* rodenj* kristov* kalend*` |

### Hrvatski prijevodi Biblije (`biblija-hr-prijevodi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Grgur Čevapović (izdavač Katančićeve Biblije) | uzorci daju „Matija Petar Katančić” (više pojmova) | dodati uzorak `grgur cevapovi* izdava* katancicev* biblij*` |

### Biblijski likovi na M (`biblija-m`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Marija Magdalena | uzorci daju „Marija, Isusova majka” (više pojmova) | dodati uzorak `marij* magdalen*` |

### Biblijska mjesta na A (`biblijskamjestanaa`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Aram (Sirija) | uzorci daju „Asirija” (više pojmova) | dodati uzorak `aram sirij*` |

### Blagdani koji ovise o Uskrsu (`blagdani-uskrs`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Presveto Srce Isusovo | uzorci daju ništa | dodati uzorak `presvet* srce` |

### Liturgijske boje (`boje`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| krivi odgovor | `plav*` | igra ga prima kao „Plava (Bezgrešno začeće, posebno dopuštenje)” | ukloniti krivi odgovor ili suziti uzorak točnog |

### Braća i sestre u Bibliji (`bracaisestreubibli`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Braća Gospodnja (Jakov, Josip, Šimun, Juda) | uzorci daju „Jakov i Ezav” (više pojmova) | dodati uzorak `braca gospodnj* jakov josip simun juda` |

### Crkve 20. i 21. stoljeća (`crkve-20st`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Bazilika Srca Isusova, Zagreb (1902.) | uzorci daju ništa | dodati uzorak `bazilik* srca zagre* 1902` |

### Glazba u crkvi (`crkvenaglazbala`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Pozitiv (male orgulje) | uzorci daju „Orgulje” (više pojmova) | dodati uzorak `poziti* male orgulj*` |
| uzorci bez imena | Karijon (zvonjava na više zvona) | uzorci daju „Zvona” (više pojmova) | dodati uzorak `karijo* zvonjav* vise zvona` |

### Naše crkvene riječi iz latinskoga (`crkveneizlatinskog`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Pala (oltarna slika) | uzorci daju „Oltar” (više pojmova) | dodati uzorak `pala oltarn* slika` |

### Čuda (`cuda`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Novčić u ribljim ustima | uzorci daju „Čudesni ribolov” (više pojmova) | dodati uzorak `novci* riblji* ustim*` |

### Isusova čuda nad prirodom (`cuda-priroda`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Drugo umnažanje kruhova (4000) | uzorci daju „Umnažanje kruhova i riba” (više pojmova) | dodati uzorak `drugo umnazanj* kruhov* 4000` |
| uzorci bez imena | Čudesni ulov nakon uskrsnuća (153 ribe) | uzorci daju „Čudesni ulov riba” (više pojmova) | dodati uzorak `cudesn* ulov nakon uskrsnuc* 153 ribe` |

### Djetinjstvo (`djetinjstvo`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Joakim i Ana | uzorci daju „Proročica Ana” (više pojmova) | dodati uzorak `joaki* ana` |

### Dokumenti Drugoga vatikanskog sabora (`dokumentidrugogava`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Optatam totius (odgoj svećenika) | uzorci daju „Presbyterorum ordinis (svećenici)” (više pojmova) | dodati uzorak `optata* totiu* odgoj svecenik*` |
| uzorci bez imena | Orientalium Ecclesiarum (istočne Crkve) | uzorci daju „Lumen gentium (o Crkvi)” (više pojmova) | dodati uzorak `orientaliu* ecclesiaru* istocn* crkve` |

### Hodočašće u Svetu zemlju (`hodocasceusvetuzem`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Betanija (Lazarov grob) | uzorci daju „Bazilika Svetoga groba (Jeruzalem)” (više pojmova) | dodati uzorak `betanij* lazaro* grob` |
| uzorci bez imena | Hebron (grob patrijarha) | uzorci daju „Bazilika Svetoga groba (Jeruzalem)” (više pojmova) | dodati uzorak `hebro* grob patrijarh*` |

### Što nosi hodočasnik (`hodocasnickipredmeti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Čutura (boca za vodu) | uzorci daju „Blagoslovljena voda” (više pojmova) | dodati uzorak `cutur* boca vodu` |

### Prizori kršćanske umjetnosti (`ikonografija`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Silazak nad pakao (Anastasis) | uzorci daju „Silazak Duha Svetoga” (više pojmova) | dodati uzorak `silaza* nad pakao anastasi*` |

### Isusove kušnje i pustinja (`isusovekusnjeipust`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | „Ne živi čovjek samo o kruhu” | uzorci daju „Kamenje da postane kruh” (više pojmova) | dodati uzorak `ne zivi covje* samo kruhu` |
| uzorci bez imena | Korizma kao spomen na 40 dana | uzorci daju „Četrdeset dana posta” (više pojmova) | dodati uzorak `korizm* kao spome* 40 dana` |

### Isusovi protivnici (`isusoviprotivnici`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Ana (veliki svećenik) | uzorci daju „Veliki svećenici” (više pojmova) | dodati uzorak `ana velik* sveceni*` |

### Isus za stolom (`isuszastolom`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Učenici trgaju klasje u subotu | uzorci daju „U kući farizejskoga glavara u subotu” (više pojmova) | dodati uzorak `ucenic* trgaj* klasj* subot*` |

### Jeruzalemski hram (`jeruzalemskihram`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Zerubabelov (drugi) Hram | uzorci daju „Kerubini nad kovčegom” (više pojmova) | dodati uzorak `zerubabelo* drugi hram` |

### Jona (`jona`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Jonina molitva iz utrobe ribe | uzorci daju „Velika riba (kit)” (više pojmova) | dodati uzorak `jonin* molitv* utrob* ribe` |
| uzorci bez imena | Kralj Ninive u kostrijeti | uzorci daju „Obraćenje Ninivljana u kostrijeti i pepelu” (više pojmova) | dodati uzorak `kralj niniv* kostrijet*` |

### Josip egipatski (`josipegipatski`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Juda predlaže prodaju | uzorci daju „Braća ga prodaju” (više pojmova) | dodati uzorak `juda predlaz* prodaj*` |

### Kako oslovljavamo crkvene službenike (`kakooslovljavamocr`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Otac | uzorci daju „Sveti Otac (papa)” | ručno (uzorak `otac` ne pomaže) |

### Kamen u Bibliji (`kamenubibliji`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Kamen na zdencu (Jakov i Rahela) | uzorci daju „Jakovljevo kameno uzglavlje” (više pojmova) | dodati uzorak `kamen zdenc* jakov rahel*` |

### Knjiga Danielova (`knjigadanielova`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Habakuk nosi hranu Danielu u jamu | uzorci daju „Daniel u lavljoj jami” (više pojmova) | dodati uzorak `habaku* nosi hranu daniel* jamu` |
| uzorci bez imena | Kamen koji se odvali bez ruke i postane gora | uzorci daju „Ruka piše na zidu: Mene, tekel, peres” (više pojmova) | dodati uzorak `kamen odval* bez ruke postan* gora` |

### Korizmene i uskrsne pjesme (`korizmeneiuskrsnep`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Uskrsnu Isus doista | uzorci daju ništa | dodati uzorak `uskrsn* doist*` |

### Kratke molitve i zazivi (`kratkemolitveizazi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Deo gratias (Bogu hvala) | uzorci daju „Hvala Bogu” (više pojmova) | dodati uzorak `deo gratia* bogu hvala` |

### Krštenje (`krstenje`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Pomazanje uljem katekumena | uzorci daju „Pomazanje svetom krizmom” (više pojmova) | dodati uzorak `pomazanj* uljem katekumen*` |

### Krštenje Isusovo (`krstenjeisusovo`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Betanija s onu stranu Jordana | uzorci daju „Rijeka Jordan” (više pojmova) | dodati uzorak `betanij* onu stran* jordan*` |
| uzorci bez imena | Ivanovo svjedočanstvo o Duhu koji silazi i ostaje | uzorci daju „Golubica (Duh Sveti)” (više pojmova) | dodati uzorak `ivanov* svjedocanstv* duhu silaz* ostaj*` |
| uzorci bez imena | Nakon krštenja Duh ga vodi u pustinju | uzorci daju „Isus izlazi iz vode” (više pojmova) | dodati uzorak `nakon krstenj* duh vodi pustinj*` |
| uzorci bez imena | Ivan nije dostojan odriješiti remenje obuće | uzorci daju „Ivan se opire: „Ti mene treba da krstiš”” (više pojmova) | dodati uzorak `ivan nije dostoja* odrijesit* remenj* obuce` |

### Krunica (`krunica`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Ustanovljenje Euharistije (svjetla) | uzorci daju „Uskrsnuće (slavno)” (više pojmova) | dodati uzorak `ustanovljenj* euharistij* svjetl*` |

### Lauretanske litanije (`litanije`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Škrinjo zavjetna | uzorci daju „Majko dobrog savjeta” (više pojmova) | dodati uzorak `skrinj* zavjetn*` |

### Liturgijske knjige (`liturgijskeknjige`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Pontifikal (Biskupski obrednik) | uzorci daju „Obrednik” (više pojmova) | dodati uzorak `pontifika* biskupsk* obredni*` |

### Makabejci (`makabejci`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Matatija, otac Makabejaca | uzorci daju „Juda Makabejac” (više pojmova) | dodati uzorak `matatij* otac makabejac*` |
| uzorci bez imena | Modin, rodno mjesto Matatije | uzorci daju „Matatija, otac Makabejaca” (više pojmova) | dodati uzorak `modin rodno mjest* matatij*` |

### Marija u evanđeljima (`marijauevandeljima`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Popis pučanstva i put u Betlehem | uzorci daju „Rođenje Isusovo u Betlehemu” (više pojmova) | dodati uzorak `popis pucanstv* put betlehe*` |

### Tvari u sakramentima (`materija-sakramenata`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Bolesničko ulje | uzorci daju „Krizma (sveto ulje s balzamom)” (više pojmova) | dodati uzorak `bolesnick* ulje` |
| uzorci bez imena | Katekumensko ulje | uzorci daju „Krizma (sveto ulje s balzamom)” (više pojmova) | dodati uzorak `katekumensk* ulje` |
| uzorci bez imena | Maslinovo ulje | uzorci daju „Krizma (sveto ulje s balzamom)” (više pojmova) | dodati uzorak `maslinov* ulje` |

### Ministrantski predmeti (`ministranti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Lavabo (vrčić i posudica za pranje ruku) | uzorci daju „Ampulice (vrčići za vino i vodu)” (više pojmova) | dodati uzorak `lavab* vrcic posudic* pranj* ruku` |

### Mirisi u Bibliji (`mirisiubibliji`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Kad (miris žrtve) | uzorci daju ništa | dodati uzorak `miris zrtve` |

### Sveta misa (`misa`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Aleluja, pjesma prije evanđelja | uzorci daju „Evanđelje” (više pojmova) | dodati uzorak `aleluj* pjesm* prije evandelj*` |

### Mjesta (`mjesta`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Jeruzalemski hram | uzorci daju „Jeruzalem” (više pojmova) | dodati uzorak `jeruzalemsk* hram` |

### Molitve (`molitve`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Krunica Božanskomu milosrđu | uzorci daju „Krunica” (više pojmova) | dodati uzorak `krunic* bozanskom* milosrd*` |

### Molitve na slovo S (`molitve-s`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Spomeni se (Memorare) | uzorci daju ništa | dodati uzorak `spomen* memorar*` |

### Muka (`muka`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Ana, Kajfin tast | uzorci daju „Kajfa, veliki svećenik” (više pojmova) | dodati uzorak `ana kajfi* tast` |
| uzorci bez imena | Malko, sluga velikoga svećenika | uzorci daju „Kajfa, veliki svećenik” (više pojmova) | dodati uzorak `malko sluga velikog* svecenik*` |
| uzorci bez imena | Marija Kleofina | uzorci daju „Marija, Isusova majka” (više pojmova) | dodati uzorak `marij* kleofin*` |

### Pavlova putovanja (`pavlovaputovanja`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Ilirik (spominje ga u Rim 15,19) | uzorci daju „Rim” (više pojmova) | dodati uzorak `iliri* spominj* rim 15 19` |

### Pepelnica (`pepelnica`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Dies cinerum (Dan pepela) | uzorci daju „Pepeo na čelu” (više pojmova) | dodati uzorak `dies cineru* dan pepel*` |

### Pobožnosti kroz niz dana (`poboznosti-niz`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Duhovska devetnica | uzorci daju „Devetnica” (više pojmova) | dodati uzorak `duhovsk* devetnic*` |
| uzorci bez imena | Božićna devetnica | uzorci daju „Devetnica” (više pojmova) | dodati uzorak `bozicn* devetnic*` |
| uzorci bez imena | Devetnica Božjem milosrđu | uzorci daju „Devetnica” (više pojmova) | dodati uzorak `devetnic* bozje* milosrd*` |

### Posljednja večera (`posljednjavecera`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Umočeni zalogaj dan Judi | uzorci daju „Juda izlazi u noć” (više pojmova) | dodati uzorak `umocen* zaloga* dan judi` |

### Knjiga Postanka (`postanak`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Juda, Jakovljev sin | uzorci daju „Jakov (Izrael)” (više pojmova) | dodati uzorak `juda jakovlje* sin` |

### Liturgijski predmeti (`predmeti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Lađica za tamjan | uzorci daju „Kadionica” (više pojmova) | dodati uzorak `ladic* tamja*` |

### Hrvatska predromanika (`predromanika`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Sv. Nikola u Prahuljama kraj Nina | uzorci daju „Crkva sv. Križa u Ninu” (više pojmova) | dodati uzorak `nikol* prahuljam* kraj nina` |

### Preobraženje (`preobrazenje`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Osam dana nakon Petrove ispovijesti | uzorci daju „Petar” (više pojmova) | dodati uzorak `osam dana nakon petrov* ispovijest*` |

### Prispodobe (`prispodobe`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Bezumni bogataš | uzorci daju „Bogataš i siromah Lazar” (više pojmova) | dodati uzorak `bezumn* bogata*` |

### Što se nosi u procesiji (`procesijanosi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Kip mrtvoga Krista (Božji grob) | uzorci daju „Kip sveca ili Gospe” (više pojmova) | dodati uzorak `kip mrtvog* krist* bozji grob` |

### Prva Crkva u Jeruzalemu (`prvacrkvaujeruzale`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Savao čuva haljine Stjepanovih ubojica | uzorci daju „Sv. Stjepan, prvi mučenik” (više pojmova) | dodati uzorak `savao cuva haljin* stjepanovi* ubojic*` |
| uzorci bez imena | Rodo otvara vrata Petru | uzorci daju „Petrova propovijed” (više pojmova) | dodati uzorak `rodo otvar* vrata petru` |

### Pučki nazivi blagdana (`pucki-nazivi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Kandelora (Svijećnica) | uzorci daju „Svijećnica (Prikazanje Gospodinovo)” (više pojmova) | dodati uzorak `kandelor* svijecnic*` |

### Biblijska nova imena (`q011-biblijska-nova-imena`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Jakov i Ivan (Boanerges, Sinovi groma) | uzorci daju „Izrael (Jakov)” (više pojmova) | dodati uzorak `jakov ivan boanerge* sinov* groma` |

### Biblijski likovi u Egiptu (`q012-biblijski-likovi-u-egiptu`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Jakovljevi sinovi (Josipova braća) | uzorci daju „Josip egipatski” (više pojmova) | dodati uzorak `jakovljev* sinov* josipov* braca` |

### Prva Crkva u Turskoj (`q020-prva-crkva-u-turskoj`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Atalija (Antalya) | uzorci daju „Antiohija (Antakya)” (više pojmova) | dodati uzorak `atalij* antaly*` |

### Liturgijska godina na V (`q031-liturgijska-godina-na-v`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Velika noć (Uskrs) | uzorci daju „Vazam (Uskrs)” (više pojmova) | dodati uzorak `velik* noc uskrs` |

### Biblijski ribari (`q060-biblijski-ribari`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Zebedejevi sinovi (Jakov i Ivan) | uzorci daju „Sv. Jakov, Zebedejev sin” (više pojmova) | dodati uzorak `zebedejev* sinov* jakov ivan` |

### Pape redovnici (`q068-pape-redovnici`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Sikst V. (franjevac) | uzorci daju „Franjo (isusovac)” (više pojmova) | dodati uzorak `sikst v franjeva*` |
| uzorci bez imena | Sikst IV. (franjevac) | uzorci daju „Franjo (isusovac)” (više pojmova) | dodati uzorak `sikst iv franjeva*` |
| uzorci bez imena | Klement XIV. (franjevac) | uzorci daju „Franjo (isusovac)” (više pojmova) | dodati uzorak `klemen* xiv franjeva*` |
| uzorci bez imena | Nikola IV. (franjevac) | uzorci daju „Franjo (isusovac)” (više pojmova) | dodati uzorak `nikol* iv franjeva*` |

### Svetišta u Africi i Aziji (`q085-svetista-u-africi-i-aziji`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Ngome (Južna Afrika) | uzorci daju „Gospa Afrička u Alžiru” (više pojmova) | dodati uzorak `ngome juzna afrik*` |

### Kršćanski monogrami (`q095-krscanski-monogrami`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | NIKA (ICXC NIKA) | uzorci daju „ICXC (Isus Krist na ikonama)” (više pojmova) | dodati uzorak `nika icxc nika` |

### Hrvatske poklade (`q100-hrvatske-poklade`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Pokladni ples (maškarani bal) | uzorci daju „Maškare (mačkare)” (više pojmova) | dodati uzorak `pokladn* ples maskaran* bal` |

### Starozavjetni krajevi izvan Svete zemlje (`q131-starozavjetni-krajevi-izvan-svete-z`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Gošen (Jakovljeva obitelj u Egiptu) | uzorci daju „Egipat (Josip, Mojsije)” (više pojmova) | dodati uzorak `gosen jakovljev* obitel* egipt*` |

### Blagoslovljena voda (`q151-blagoslovljena-voda`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Sprovod (škropljenje lijesa) | uzorci daju „Škropljenje naroda na početku nedjeljne mise” (više pojmova) | dodati uzorak `sprovo* skropljenj* lijes*` |

### Liturgijski predmeti na S i Š (`q156-liturgijski-predmeti-na-s-i-s`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Šator (velum svetohraništa) | uzorci daju „Svetohranište” (više pojmova) | dodati uzorak `sator velum svetohranist*` |

### Pomični blagdani bez Uskrsa (`q157-pomicni-blagdani-bez-uskrsa`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Gaudete (3. nedjelja došašća) | uzorci daju „Prva nedjelja došašća” (više pojmova) | dodati uzorak `gaudet* 3 nedelj* dosasc*` |

### Starokršćanski mozaici (`q190-starokrscanski-mozaici`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Mauzolej Galle Placidije (Ravenna) | uzorci daju „Ravenna (San Vitale, Sant'Apollinare)” (više pojmova) | dodati uzorak `mauzole* galle placidij* ravenn*` |

### Nestale crkvene službe (`q192-nestale-crkvene-sluzbe`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Egzorcist (niži red) | uzorci daju „Niži redovi” (više pojmova) | dodati uzorak `egzorcis* nizi red` |

### Galilejsko jezero (`q229-galilejsko-jezero`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Poziv Mateja (Levija) | uzorci daju „Izgon zloduha u svinje” (više pojmova) | dodati uzorak `poziv matej* levij*` |

### Crkva u srednjem vijeku (`q239-crkva-u-srednjem-vijeku`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Gutenbergova Biblija (oko 1455.) | uzorci daju „Pad Carigrada (1453.)” (više pojmova) | dodati uzorak `gutenbergov* biblij* oko 1455` |

### Crkva u 19. stoljeću (`q240-crkva-u-19-stoljecu`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Dogma o Bezgrešnom začeću (1854.) | uzorci daju „Ukazanja u Lurdu (1858.)” (više pojmova) | dodati uzorak `dogma bezgresno* zacec* 1854` |
| uzorci bez imena | Pad Papinske Države (1870.) | uzorci daju „Prvi vatikanski sabor (1869.–1870.)” (više pojmova) | dodati uzorak `pad papinsk* drzav* 1870` |
| uzorci bez imena | Obnova Družbe Isusove (1814.) | uzorci daju „Dogma o Bezgrešnom začeću (1854.)” (više pojmova) | dodati uzorak `obnov* druzb* 1814` |
| uzorci bez imena | Syllabus errorum (1864.) | uzorci daju „Dogma o Bezgrešnom začeću (1854.)” (više pojmova) | dodati uzorak `syllabu* erroru* 1864` |
| uzorci bez imena | Zatočeništvo Pija VII. (1809.–1814.) | uzorci daju „Dogma o Bezgrešnom začeću (1854.)” (više pojmova) | dodati uzorak `zatocenistv* pija vii 1809 1814` |
| uzorci bez imena | Ukazanje u La Saletteu (1846.) | uzorci daju „Newmanovo obraćenje (1845.)” (više pojmova) | dodati uzorak `ukazanj* la salette* 1846` |
| uzorci bez imena | Proglašenje papinske nezabludivosti (1870.) | uzorci daju „Prvi vatikanski sabor (1869.–1870.)” (više pojmova) | dodati uzorak `proglasenj* papinsk* nezabludivost* 1870` |
| uzorci bez imena | Čudotvorna medaljica (1830.) | uzorci daju „Prvi vatikanski sabor (1869.–1870.)” (više pojmova) | dodati uzorak `cudotvorn* medaljic* 1830` |
| uzorci bez imena | Ukazanje u Knocku (1879.) | uzorci daju „Prvi vatikanski sabor (1869.–1870.)” (više pojmova) | dodati uzorak `ukazanj* knock* 1879` |
| uzorci bez imena | Osnutak salezijanaca (1859.) | uzorci daju „Ukazanja u Lurdu (1858.)” (više pojmova) | dodati uzorak `osnuta* salezijanac* 1859` |
| uzorci bez imena | Ukazanje u Pontmainu (1871.) | uzorci daju „Prvi vatikanski sabor (1869.–1870.)” (više pojmova) | dodati uzorak `ukazanj* pontmain* 1871` |

### Crkva u Hrvata u 20. stoljeću (`q241-crkva-u-hrvata-u-20-stoljecu`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Beatifikacija Stepinca (1998.) | uzorci daju „Posjet pape Ivana Pavla II. (1994.)” (više pojmova) | dodati uzorak `beatifikacij* stepinc* 1998` |
| uzorci bez imena | Nacionalni euharistijski kongres (1984.) | uzorci daju „Posjet pape Ivana Pavla II. (1994.)” (više pojmova) | dodati uzorak `nacionaln* euharistijsk* kongre* 1984` |
| uzorci bez imena | Velika devetnica (1976.–1984.) | uzorci daju „Suđenje Alojziju Stepincu (1946.)” (više pojmova) | dodati uzorak `velik* devetnic* 1976 1984` |
| uzorci bez imena | Pokretanje Glasa Koncila (1962.) | uzorci daju „Sveta Stolica priznaje Hrvatsku (1992.)” (više pojmova) | dodati uzorak `pokretanj* glasa koncil* 1962` |
| uzorci bez imena | Kuharić postaje kardinal (1983.) | uzorci daju „Nacionalni euharistijski kongres (1984.)” (više pojmova) | dodati uzorak `kuhari* postaj* kardina* 1983` |
| uzorci bez imena | Šeper na čelu Kongregacije za nauk vjere (1968.) | uzorci daju „Beatifikacija Stepinca (1998.)” (više pojmova) | dodati uzorak `seper celu kongregacij* nauk vjere 1968` |
| uzorci bez imena | Pokretanje Kršćanske sadašnjosti (1968.) | uzorci daju „Beatifikacija Stepinca (1998.)” (više pojmova) | dodati uzorak `pokretanj* krscansk* sadasnjost* 1968` |
| uzorci bez imena | Ugovori Svete Stolice i Hrvatske (1996.–1998.) | uzorci daju „Suđenje Alojziju Stepincu (1946.)” (više pojmova) | dodati uzorak `ugovor* stolic* hrvatsk* 1996 1998` |
| uzorci bez imena | Drugi papin posjet (1998.) | uzorci daju „Beatifikacija Stepinca (1998.)” (više pojmova) | dodati uzorak `drugi papin posje* 1998` |
| uzorci bez imena | Osnutak Hrvatske biskupske konferencije (1993.) | uzorci daju „Posjet pape Ivana Pavla II. (1994.)” (više pojmova) | dodati uzorak `osnuta* hrvatsk* biskupsk* konferencij* 1993` |
| uzorci bez imena | Kanonizacija Leopolda Mandića (1983.) | uzorci daju „Nacionalni euharistijski kongres (1984.)” (više pojmova) | dodati uzorak `kanonizacij* leopold* mandic* 1983` |
| uzorci bez imena | Kanonizacija Nikole Tavelića (1970.) | uzorci daju „Međunarodni marijanski kongres (1971.)” (više pojmova) | dodati uzorak `kanonizacij* nikol* tavelic* 1970` |

### Redovi na B (`q246-redovi-na-b`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Bijele sestre (Misionarke Afrike) | uzorci daju „Bijeli oci (Misionari Afrike)” (više pojmova) | dodati uzorak `bijel* sestr* misionark* afrik*` |

### Hodočasnički putovi (`q269-hodocasnicki-putovi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Put sv. Franje (Via di Francesco) | uzorci daju „Via Francigena” | dodati uzorak `put franj* via di francesc*` |

### Crkve Venecije, Firence i Milana (`q280-crkve-venecije-firence-i-milana`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Santa Croce (Firenca) | uzorci daju „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `santa croce firenc*` |
| uzorci bez imena | Santa Maria Novella (Firenca) | uzorci daju „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `santa maria novell* firenc*` |
| uzorci bez imena | San Lorenzo (Firenca) | uzorci daju „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `san lorenz* firenc*` |
| uzorci bez imena | San Miniato al Monte (Firenca) | uzorci daju „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `san miniat* al monte firenc*` |
| uzorci bez imena | Santo Spirito (Firenca) | uzorci daju „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `santo spirit* firenc*` |
| uzorci bez imena | Samostan San Marco (Firenca) | uzorci daju „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `samosta* san marco firenc*` |
| uzorci bez imena | Orsanmichele (Firenca) | uzorci daju „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `orsanmichel* firenc*` |

### Izvanliturgijska odjeća (`q295-izvanliturgijska-odjeca`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Solideo (kapica) | uzorci daju „Kapuljača (kukuljica)” (više pojmova) | dodati uzorak `solide* kapic*` |

### Hrvatska nemarijanska hodočašća (`q296-hrvatska-nemarijanska-hodocasca`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Krašić (bl. Alojzije Stepinac) | uzorci daju „Zagrebačka katedrala (grob bl. Alojzija Stepinca)” (više pojmova) | dodati uzorak `krasi* alojzij* stepina*` |

### Europski karnevali (`q298-europski-karnevali`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Luzern (Fasnacht) | uzorci daju „Basel (Fasnacht)” (više pojmova) | dodati uzorak `luzer* fasnach*` |

### Hrvatski pogrebni običaji (`q299-hrvatski-pogrebni-obicaji`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Lumin (grobna svijeća) | uzorci daju „Cvijeće, vijenci i svijeće” (više pojmova) | dodati uzorak `lumin grobn* svijec*` |

### Nauk o milosti i opravdanju (`q302-nauk-o-milosti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Božja pravednost darovana u opravdanju | uzorci daju „Dar konačne ustrajnosti” (više pojmova) | dodati uzorak `bozja pravednos* darovan* opravdanj*` |

### Objava i njezino prenošenje (`q303-objava-i-predaja`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Doslovni smisao Pisma | uzorci daju „Sveto pismo” (više pojmova) | dodati uzorak `doslovn* smisa* pisma` |
| uzorci bez imena | Duhovni smisao Pisma (alegorijski, moralni, anagoški) | uzorci daju „Sveto pismo” (više pojmova) | dodati uzorak `duhovn* smisa* pisma alegorijsk* moraln* anagosk*` |

### Žrtve i prinosi Staroga zavjeta (`q304-sz-zrtve-i-prinosi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Prvenci (prinos i otkup prvenaca) | uzorci daju „Prvine” (više pojmova) | dodati uzorak `prvenc* prino* otkup prvenac*` |
| uzorci bez imena | Kađenje tamjanom (kadna žrtva) | uzorci daju „Žrtva okajnica (za grijeh)” (više pojmova) | dodati uzorak `kadenj* tamjano* kadna zrtva` |
| uzorci bez imena | Crvena junica (pepeo za vodu očišćenja) | uzorci daju „Prvenci (prinos i otkup prvenaca)” (više pojmova) | dodati uzorak `crven* junic* pepeo vodu ociscenj*` |
| uzorci bez imena | Žrtva njihanja (prinos njihanja) | uzorci daju „Prvine” (više pojmova) | dodati uzorak `zrtva njihanj* prino* njihanj*` |

### Imena đavla i zlih duhova (`q306-imena-zloga-duha`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Knez ovoga svijeta | uzorci daju „Bog ovoga svijeta” | dodati uzorak `knez ovoga svijet*` |

### Biblijski pastiri (`q308-biblijski-pastiri`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Doeg Edomac, nadglednik Šaulovih pastira | uzorci daju „Pastiri iz Betlehema” (više pojmova) | dodati uzorak `doeg edoma* nadgledni* saulovi* pastir*` |

### Dužnosti iz četvrte zapovijedi (`q312-duznosti-cetvrta-zapovijed`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Vjerski odgoj djece | uzorci daju „Odgoj djece” | dodati uzorak `vjersk* odgoj dece` |

### Istine o Euharistiji (`q313-istine-o-euharistiji`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Krist je cio i čitav pod svakom prilikom | uzorci daju „Misa je žrtva (ponazočuje Kristovu žrtvu)” (više pojmova) | dodati uzorak `krist cio citav svako* priliko*` |
| uzorci bez imena | Krist prisutan u svakom dijelu prilike | uzorci daju „Misa je žrtva (ponazočuje Kristovu žrtvu)” (više pojmova) | dodati uzorak `krist prisuta* svako* dijel* prilik*` |
| uzorci bez imena | Riječi ustanovljenja (pretvorbe) | uzorci daju „Pretvorba (transsupstancijacija)” (više pojmova) | dodati uzorak `rijec* ustanovljenj* pretvorb*` |

### Samo u Nicejsko-carigradskom vjerovanju (`q314-nicejsko-a-ne-apostolsko`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Pravi Bog od pravoga Boga | uzorci daju „Bog od Boga” (više pojmova) | dodati uzorak `pravi bog pravog* boga` |
| uzorci bez imena | Rođen od Oca prije svih vjekova | uzorci daju „Izlazi od Oca i Sina” (više pojmova) | dodati uzorak `roden oca prije svih vjekov*` |

### Događaji na rijeci Jordanu (`q324-dogadaji-na-jordanu`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Elizej udara vode Ilijinim plaštem | uzorci daju „Ilija razdvaja vode plaštem” (više pojmova) | dodati uzorak `elize* udara vode ilijini* plaste*` |
| uzorci bez imena | Jakov prelazi Jordan samo sa štapom | uzorci daju „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `jakov prelaz* jorda* samo stapo*` |
| uzorci bez imena | Isus se povlači preko Jordana | uzorci daju „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `povlac* preko jordan*` |
| uzorci bez imena | Barzilaj prati Davida do Jordana | uzorci daju „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `barzila* prati david* jordan*` |
| uzorci bez imena | Žrtvenik plemena s onu stranu Jordana | uzorci daju „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `zrtveni* plemen* onu stran* jordan*` |
| uzorci bez imena | Gideon prelazi Jordan | uzorci daju „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `gideo* prelaz* jorda*` |
| uzorci bez imena | Ilija kod potoka Kerita, istočno od Jordana | uzorci daju „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `ilija potok* kerit* istocn* jordan*` |

### Biblijske osobe povezane s Betlehemom (`q325-betlehemske-osobe`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Samuel pomazuje Davida | uzorci daju „David” (više pojmova) | dodati uzorak `samue* pomazuj* david*` |
| uzorci bez imena | Asahel, pokopan u Betlehemu | uzorci daju „Herod (pokolj djece)” (više pojmova) | dodati uzorak `asahe* pokopa* betlehem*` |
| uzorci bez imena | Davidovi junaci s vodom iz betlehemskoga zdenca | uzorci daju „Rahela, umrla na putu za Betlehem” (više pojmova) | dodati uzorak `davidov* junac* vodom betlehemskog* zdenc*` |

### Nauk Tridentskoga sabora (`q326-nauk-tridentskoga-sabora`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Ženidba je sakrament i nerazrješiva | uzorci daju „Sedam sakramenata” (više pojmova) | dodati uzorak `zenidb* sakramen* nerazrjesiv*` |
| uzorci bez imena | Kanonski oblik ženidbe (dekret Tametsi) | uzorci daju „Ženidba je sakrament i nerazrješiva” (više pojmova) | dodati uzorak `kanonsk* oblik zenidb* dekre* tamets*` |

### Nauk Drugoga vatikanskog sabora (`q327-nauk-drugoga-vatikanskog`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Aktivno sudjelovanje vjernika u liturgiji | uzorci daju „Liturgija na narodnom jeziku” (više pojmova) | dodati uzorak `aktivn* sudelovanj* vjernik* liturgij*` |
| uzorci bez imena | Opće svećeništvo vjernika | uzorci daju „Vjerska sloboda” (više pojmova) | dodati uzorak `opce svecenistv* vjernik*` |
| uzorci bez imena | Nadnaravni osjećaj vjere (sensus fidei) | uzorci daju „Vjerska sloboda” (više pojmova) | dodati uzorak `nadnaravn* osjeca* vjere sensu* fidei` |

### Dvanaest u Bibliji (`q328-dvanaest`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Lavovi uz Salomonovo prijestolje | uzorci daju „Prijestolja za suđenje plemenima” (više pojmova) | dodati uzorak `lavov* uz salomonov* prijestolj*` |

### Riječi iz EVANĐELISTI (`q339-rijeci-iz-evandelisti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Lista | uzorci daju „List” | ručno (uzorak `lista` ne pomaže) |

### Latinski nazivi biblijskih knjiga (`q340-vulgata-nazivi-knjiga`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Sapientia (Mudrost) | uzorci daju „Proverbia (Mudre izreke)” (više pojmova) | dodati uzorak `sapienti* mudros*` |

### Otajstva vjere (`q343-otajstva-vjere`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Otajstvo volje Božje | uzorci daju „Otajstvo Kraljevstva Božjega” | dodati uzorak `otajstv* volje bozje` |
| uzorci bez imena | Otajstva Kristova života | uzorci daju „Otajstvo Krista” | dodati uzorak `otajstv* kristov* zivot*` |

### Biblijski likovi poznati po izgledu (`q347-izgled-biblijskih-likova`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Ilija (dlakav, s kožnim pojasom) | uzorci daju „Ezav (crven i dlakav)” (više pojmova) | dodati uzorak `ilija dlaka* kozni* pojaso*` |
| uzorci bez imena | Rebeka (lijepa) | uzorci daju „Sara (lijepa)” (više pojmova) | dodati uzorak `rebek* lijep*` |

### Palo ili sišlo s neba (`q350-s-neba`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Plameni jezici na Duhove | uzorci daju „Duh Sveti kao golubica” (više pojmova) | dodati uzorak `plamen* jezic* duhov*` |
| uzorci bez imena | Krupno kamenje na Amorejce | uzorci daju „Oganj na Karmelu” (više pojmova) | dodati uzorak `krupn* kamenj* amorejc*` |

### Rajski vrt (`rajskivrt`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Eva stvorena od Adamova rebra | uzorci daju „Eva” (više pojmova) | dodati uzorak `eva stvoren* adamov* rebra` |
| uzorci bez imena | Adam daje imena životinjama | uzorci daju „Adam” (više pojmova) | dodati uzorak `adam daje imena zivotinjam*` |
| uzorci bez imena | Obećanje Otkupitelja: potomak satire glavu zmiji | uzorci daju „Zmija” (više pojmova) | dodati uzorak `obecanj* otkupitelj* potoma* satir* glavu zmiji` |

### Redovi iz 19. stoljeća (`redovi-19st`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Sestre Presvetog Srca Isusova, Rijeka (1899.) | uzorci daju ništa | dodati uzorak `sestr* presveto* srca rijek* 1899` |

### Riječi na -telj (`rijecinatelj`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Mučitelj (progonitelj) | uzorci daju „Učitelj” (više pojmova) | dodati uzorak `mucitel* progonitel*` |

### Riječi s anđelom (`rijeciodandela`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Panis angelicus (Kruh anđeoski) | uzorci daju „Anđeoski” (više pojmova) | dodati uzorak `panis angelicu* kruh andeosk*` |

### Ruta, Estera i Judita (`rutaesteraijudita`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Paberkovanje klasja na Boozovu polju | uzorci daju „Booz” (više pojmova) | dodati uzorak `paberkovanj* klasj* boozov* polju` |
| uzorci bez imena | Vješala koja je Haman pripremio za Mordokaja | uzorci daju „Mordokaj” (više pojmova) | dodati uzorak `vjesal* haman pripremi* mordokaj*` |

### Sakramentali (`sakramentali`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| krivi odgovor | `krizm*` | igra ga prima kao „Križ i raspelo” | ukloniti krivi odgovor ili suziti uzorak točnog |

### Samostani na hrvatskim otocima (`samostani-otoci`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Benediktinke u Pagu | uzorci daju ništa | dodati uzorak `benediktink* pagu` |
| uzorci bez imena | Dominikanci u Starom Gradu (Hvar) | uzorci daju „Franjevački samostan u Hvaru” (više pojmova) | dodati uzorak `dominikanc* staro* gradu hvar` |
| uzorci bez imena | Franjevački samostan u Krku | uzorci daju ništa | dodati uzorak `franjevack* samosta* krku` |

### Sveci na slovo S (`slovo-sveci-s`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Sv. Šimun Stilit | uzorci daju „Sv. Šimun” (više pojmova) | dodati uzorak `simun stili*` |

### Stvaranje svijeta (`stvaranjesvijeta`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Gmazovi i puzavci (6. dan) | uzorci daju „Dan i noć (1. dan)” (više pojmova) | dodati uzorak `gmazov* puzavc* 6 dan` |
| uzorci bez imena | Voćke koje rađaju plodom (3. dan) | uzorci daju „Dan i noć (1. dan)” (više pojmova) | dodati uzorak `vocke radaj* plodo* 3 dan` |
| uzorci bez imena | Znakovi za vremena, dane i godine (4. dan) | uzorci daju „Dan i noć (1. dan)” (više pojmova) | dodati uzorak `znakov* vremen* dane godin* 4 dan` |
| uzorci bez imena | Divlje zvijeri (6. dan) | uzorci daju „Dan i noć (1. dan)” (više pojmova) | dodati uzorak `divlj* zvijer* 6 dan` |
| uzorci bez imena | Razdvajanje voda pod svodom i nad njim (2. dan) | uzorci daju „Nebeski svod (2. dan)” (više pojmova) | dodati uzorak `razdvajanj* voda svodo* nad njim 2 dan` |
| uzorci bez imena | Bilje koje nosi sjeme (3. dan) | uzorci daju „Dan i noć (1. dan)” (više pojmova) | dodati uzorak `bilje nosi sjeme 3 dan` |

### Susreti (`susreti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Marija Magdalena | uzorci daju „Marija, Isusova majka” (više pojmova) | dodati uzorak `marij* magdalen*` |

### Sveci našega vremena (`svecinasegavremena`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Bl. Albino Luciani (Ivan Pavao I.) | uzorci daju „Sv. Ivan Pavao II.” (više pojmova) | dodati uzorak `albin* lucian* ivan pavao` |

### Sveti kraljevi i kraljice (`svetikraljeviikral`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Sv. Elizabeta Ugarska (Turingijska) | uzorci daju „Sv. Stjepan Ugarski” (više pojmova) | dodati uzorak `elizabet* ugarsk* turingijsk*` |

### Svetkovine (`svetkovine`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Svi sveti | uzorci daju ništa | dodati uzorak `svi` |
| uzorci bez imena | Presveto Srce Isusovo | uzorci daju ništa | dodati uzorak `presvet* srce` |

### Svi sveti i Dušni dan (`svisvetiidusnidan`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Potpuni oprost uz posjet groblju (1.-8. studenoga) | uzorci daju „Posjet groblju” (više pojmova) | dodati uzorak `potpun* opros* uz posje* groblj* 1 8 studenog*` |
| uzorci bez imena | Misa na obljetnicu smrti | uzorci daju „Misa za pokojne (zadušnica)” (više pojmova) | dodati uzorak `misa obljetnic* smrti` |

### Svojstva Božja (`svojstvabozja`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Istinitost (vjernost) | uzorci daju „Vječnost” (više pojmova) | dodati uzorak `istinitos* vjernos*` |

### Talijanski sveci (`talijanskisveci`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Bl. Albino Luciani (Ivan Pavao I.) | uzorci daju „sv. Lucija” (više pojmova) | dodati uzorak `albin* lucian* ivan pavao` |

### Tobija (`tobija`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Ptičji izmet koji ga oslijepi | uzorci daju „Tobitova sljepoća” (više pojmova) | dodati uzorak `pticj* izmet oslijep*` |
| uzorci bez imena | Molitva Tobije i Sare u svadbenoj noći | uzorci daju „Sara, Raguelova kći” (više pojmova) | dodati uzorak `molitv* tobij* sare svadbeno* noci` |

### Ulazak u Jeruzalem (`ulazakujeruzalem`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Dva učenika dovode magare | uzorci daju „Magarac (magarica i magare)” (više pojmova) | dodati uzorak `dva ucenik* dovod* magar*` |
| uzorci bez imena | Farizeji traže da ušutka učenike | uzorci daju „„Ako ovi ušute, kamenje će vikati”” (više pojmova) | dodati uzorak `farizej* traze usutk* ucenik*` |
| uzorci bez imena | „Evo, kralj tvoj dolazi”, kćeri sionska | uzorci daju „„Blagoslovljen koji dolazi u ime Gospodnje”” (više pojmova) | dodati uzorak `evo kralj tvoj dolaz* kceri sionsk*` |

### Uskrišeni od mrtvih (`uskriseniodmrtvih`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Sin udovice iz Sarfate | uzorci daju „Mladić iz Naina (sin udovice)” (više pojmova) | dodati uzorak `sin udovic* sarfat*` |
| uzorci bez imena | Tijela svetih koja su ustala pri Isusovoj smrti | uzorci daju ništa | dodati uzorak `tijel* su ustal* pri smrti` |

### Uskrsli (`uskrsli`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Ivan, ljubljeni učenik | uzorci daju „Apostoli u dvorani” (više pojmova) | dodati uzorak `ivan ljubljen* uceni*` |
| uzorci bez imena | Kleofa | uzorci daju „Učenici na putu u Emaus” | ručno (uzorak `kleof*` ne pomaže) |
| uzorci bez imena | Sedmorica učenika na Tiberijadskom moru | uzorci daju „Apostoli u dvorani” (više pojmova) | dodati uzorak `sedmoric* ucenik* tiberijadsko* moru` |

### Veliki tjedan dan po dan (`velikitjedandanpod`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Šimun Cirenac nosi križ | uzorci daju „Raspeće” (više pojmova) | dodati uzorak `simun cirena* nosi kriz` |
| uzorci bez imena | Judina smrt | uzorci daju „Judina izdaja” | dodati uzorak `judin* smrt` |

### Vjera i more (`vjeraimore`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Apostolat mora (Stella Maris) | uzorci daju „Gospa, Zvijezda mora” (više pojmova) | dodati uzorak `apostola* mora stell* maris` |

### Vjerski blagdani kao neradni dani (`vjerskiblagdanikao`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Svi sveti | uzorci daju ništa | dodati uzorak `svi` |

### Zaštitnici zemalja i naroda (`zastitnicizemaljai`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Sv. Katarina Sijenska (Italija) | uzorci daju „Sv. Franjo Asiški (Italija)” (više pojmova) | dodati uzorak `katarin* sijensk* italij*` |
| uzorci bez imena | Sv. Ivana Orleanska (Francuska) | uzorci daju „Sv. Franjo Asiški (Italija)” (više pojmova) | dodati uzorak `ivana orleansk* francusk*` |
| uzorci bez imena | Sv. Ivan Nepomuk (Češka) | uzorci daju „Sv. Venceslav (Češka)” (više pojmova) | dodati uzorak `ivan nepomu* ceska` |

### Žene u Bibliji (`zene`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| uzorci bez imena | Ana proročica | uzorci daju „Ana, Samuelova majka” (više pojmova) | dodati uzorak `ana prorocic*` |

## Glavni dio imena koji motor prima, a uzorci ne (96)

| Kategorija | Upisano | Prizna se | Samo uzorci bi dali |
|---|---|---|---|
| `betlehem` | Baziliku dijele katolici | Baziliku dijele katolici, pravoslavci i Armenci | „Bazilika Rođenja” |
| `biblijskaputovanja` | Marija | Marija – k Elizabeti | ništa |
| `biblijskaputovanja` | Sveta obitelj | Sveta obitelj – bijeg u Egipat | ništa |
| `biblijskaputovanja` | Učenici | Učenici – u Emaus | ništa |
| `biblijskaputovanja` | Mojsije | Mojsije – na goru Nebo | ništa |
| `biblijskigraditelj` | Mudar čovjek | Mudar čovjek – kuća na stijeni | ništa |
| `blalojzijestepinac` | Geslo In te | Geslo In te, Domine, speravi | ništa |
| `crkve-20st` | Bazilika Gospe od Mira | Bazilika Gospe od Mira, Yamoussoukro (1990.) | ništa |
| `crkve-20st` | Svetište Božjeg milosrđa | Svetište Božjeg milosrđa, Krakov (2002.) | ništa |
| `crkve-20st` | Crkva sv. Pija | Crkva sv. Pija, San Giovanni Rotondo (2004.) | ništa |
| `crkve-20st` | Katedrala Gospe od Anđela | Katedrala Gospe od Anđela, Los Angeles (2002.) | ništa |
| `crkve-20st` | Bazilika Srca Isusova | Bazilika Srca Isusova, Zagreb (1902.) | ništa |
| `cuda-priroda` | Drugo umnažanje kruhova | Drugo umnažanje kruhova (4000) | „Umnažanje kruhova i riba” |
| `cuda-priroda` | Čudesni ulov nakon uskrsnuća | Čudesni ulov nakon uskrsnuća (153 ribe) | „Čudesni ulov riba” |
| `cvjetnica` | Ako ovi umuknu | Ako ovi umuknu, kamenje će vikati | ništa |
| `darovibibliji` | Zlato | Zlato, tamjan i smirna mudraca | ništa |
| `darovibibliji` | Dar Jakovljevih sinova | Dar Jakovljevih sinova: balzam, med i bademi | ništa |
| `hrvatskecrkvenepje` | Bože | Bože, čuvaj Hrvatsku | ništa |
| `hrvatskecrkvenepje` | Zdravo budi | Zdravo budi, mladi kralju | ništa |
| `ikonografija` | Silazak nad pakao | Silazak nad pakao (Anastasis) | „Silazak Duha Svetoga” (više pojmova) |
| `ispovijed` | Otpust | Otpust: „Idi u miru” | ništa |
| `isusovapitanja` | Bože moj | Bože moj, Bože moj, zašto si me ostavio? | ništa |
| `ivani` | Bl. Ivan Pavao I. | Bl. Ivan Pavao I. (Albino Luciani) | „Ivan Pavao II.” |
| `izreke` | Tko ne radi | Tko ne radi, neka ne jede | ništa |
| `izreke` | Ako je Bog s nama | Ako je Bog s nama, tko će protiv nas | ništa |
| `knjigadanielova` | Kip od zlata | Kip od zlata, srebra, mjedi, željeza i gline u snu | „Zlatni kip” |
| `kratkemolitveizazi` | Sveta Marijo | Sveta Marijo, Majko Božja, moli za nas | ništa |
| `kratkemolitveizazi` | Dođi | Dođi, Duše Sveti | ništa |
| `kratkemolitveizazi` | Sveti Bože | Sveti Bože, sveti jaki, sveti besmrtni | ništa |
| `kratkemolitveizazi` | Gospodine Isuse Kriste | Gospodine Isuse Kriste, Sine Božji, smiluj se meni grešniku | ništa |
| `kristkralj` | Kraljevstvo istine i života | Kraljevstvo istine i života, pravde, ljubavi i mira | „Kraljevstvo moje nije od ovoga svijeta” (više pojmova) |
| `krstenjeisusovo` | Krštenje Gospodinovo | Krštenje Gospodinovo, blagdan | ništa |
| `krunica` | Ustanovljenje Euharistije | Ustanovljenje Euharistije (svjetla) | „Uskrsnuće (slavno)” (više pojmova) |
| `kuleizidineubibliji` | Tko gradi kulu | Tko gradi kulu, neka proračuna troškove | ništa |
| `marijanskemolitvei` | O Marijo | O Marijo, bez grijeha začeta | ništa |
| `misa` | Gospodine | Gospodine, smiluj se | ništa |
| `molitve-s` | Spomeni se | Spomeni se (Memorare) | ništa |
| `molitveipjesmeduhu` | Dođi | Dođi, Duše Presveti (Veni Sancte Spiritus) | ništa |
| `nadimcisvetaca` | Sv. Franjo Asiški | Sv. Franjo Asiški – Poverello | ništa |
| `nadimcisvetaca` | Sv. Bernard | Sv. Bernard – Medeni naučitelj | ništa |
| `nadimcisvetaca` | Sv. Terezija od Djeteta Isusa | Sv. Terezija od Djeteta Isusa – Mala Terezija | ništa |
| `novoubibliji` | Gle | Gle, činim nešto novo | ništa |
| `obitelj` | Jakov ili Eli | Jakov ili Eli, Josipov otac | „Jakov, „brat Gospodnji”” (više pojmova) |
| `odgovori` | Molimo te | Molimo te, usliši nas | ništa |
| `odgovori` | Kriste | Kriste, smiluj se | ništa |
| `olujeipotresi` | Oluja na moru | Oluja na moru – Jona | ništa |
| `papalavxiv` | Prve riječi | Prve riječi: Mir s vama svima! | ništa |
| `pepelnica` | Molitva | Molitva, post i milostinja | ništa |
| `pjevanidijelovimis` | Gospodine | Gospodine, smiluj se (Kyrie) | ništa |
| `posloviceoboguivje` | Bog je visoko | Bog je visoko, a car daleko | ništa |
| `posloviceoboguivje` | Tko pjeva | Tko pjeva, dvostruko moli | ništa |
| `posloviceoboguivje` | Bog dao | Bog dao, Bog uzeo | ništa |
| `posloviceoboguivje` | Bogu Božje | Bogu Božje, caru carevo | ništa |
| `postinemrs` | Kad svetkovina padne u petak | Kad svetkovina padne u petak, nema nemrsa | „Petkom nemrs” (više pojmova) |
| `presvetotrojstvo` | Izvor | Izvor, potok i rijeka | ništa |
| `q032-molitve-svetaca` | Zdravo | Zdravo, Kraljice (Salve Regina) | ništa |
| `q033-molitve-krunice` | Zdravo | Zdravo, Kraljice (Salve Regina) | ništa |
| `q033-molitve-krunice` | K tebi | K tebi, blaženi Josipe | ništa |
| `q034-molitve-za-posebna-vremena` | Dođi | Dođi, Duše Presveti (Veni, Sancte Spiritus) | ništa |
| `q161-molitve-josipu-i-andelima` | K tebi | K tebi, blaženi Josipe | ništa |
| `q161-molitve-josipu-i-andelima` | Sjeti se | Sjeti se, prečisti zaručniče Djevice Marije | ništa |
| `q162-molitve-19-i-20-stoljeca` | O Marijo | O Marijo, bez grijeha začeta | ništa |
| `q162-molitve-19-i-20-stoljeca` | K tebi | K tebi, blaženi Josipe | ništa |
| `q162-molitve-19-i-20-stoljeca` | Vodi | Vodi, blaga svjetlosti | ništa |
| `q184-strane-bozicne-pjesme` | Il est né | Il est né, le divin Enfant | ništa |
| `q210-spomendani-hrvatskih-svetaca` | Bl. Alojzije Stepinac | Bl. Alojzije Stepinac – 10. veljače | ništa |
| `q210-spomendani-hrvatskih-svetaca` | Sv. Nikola Tavelić | Sv. Nikola Tavelić – 14. studenoga | ništa |
| `q210-spomendani-hrvatskih-svetaca` | Bl. Ivan Merz | Bl. Ivan Merz – 10. svibnja | ništa |
| `q210-spomendani-hrvatskih-svetaca` | Bl. Augustin Kažotić | Bl. Augustin Kažotić – 3. kolovoza | ništa |
| `q210-spomendani-hrvatskih-svetaca` | Bl. Marija Propetog Petković | Bl. Marija Propetog Petković – 9. srpnja | ništa |
| `q210-spomendani-hrvatskih-svetaca` | Sv. Marko Križevčanin | Sv. Marko Križevčanin – 7. rujna | ništa |
| `q210-spomendani-hrvatskih-svetaca` | Bl. Miroslav Bulešić | Bl. Miroslav Bulešić – 24. kolovoza | ništa |
| `q210-spomendani-hrvatskih-svetaca` | Bl. Drinske mučenice | Bl. Drinske mučenice – 15. prosinca | ništa |
| `q210-spomendani-hrvatskih-svetaca` | Bl. Ozana Kotorska | Bl. Ozana Kotorska – 27. travnja | ništa |
| `q224-galilejci-u-bibliji` | Ivana | Ivana, žena Huzina | „Sv. Ivan apostol” |
| `q265-srednjovjekovne-molitve` | Zdravo | Zdravo, Kraljice (Salve Regina) | ništa |
| `q270-marijanske-poboznosti` | Zdravo | Zdravo, Kraljice (Salve Regina) | ništa |
| `q303-objava-i-predaja` | Duhovni smisao Pisma | Duhovni smisao Pisma (alegorijski, moralni, anagoški) | „Sveto pismo” (više pojmova) |
| `q326-nauk-tridentskoga-sabora` | Kanonski oblik ženidbe | Kanonski oblik ženidbe (dekret Tametsi) | „Ženidba je sakrament i nerazrješiva” (više pojmova) |
| `q327-nauk-drugoga-vatikanskog` | Nadnaravni osjećaj vjere | Nadnaravni osjećaj vjere (sensus fidei) | „Vjerska sloboda” (više pojmova) |
| `q349-pomazano-uljem` | Aron | Aron, veliki svećenik | „Aronova brada” |
| `redovi-19st` | Sestre Presvetog Srca Isusova | Sestre Presvetog Srca Isusova, Rijeka (1899.) | ništa |
| `rijeci` | Bože moj | Bože moj, Bože moj, zašto si me ostavio? | ništa |
| `sakramentzenidbe` | Obitelj | Obitelj – domaća Crkva | ništa |
| `samoivan` | Marija Magdalena prepoznaje uskrsloga | Marija Magdalena prepoznaje uskrsloga („Rabbuni!”) | ništa |
| `samostani-otoci` | Dominikanci u Bolu | Dominikanci u Bolu (Brač) | ništa |
| `sedamrijecisakriza` | Bože moj | Bože moj, Bože moj, zašto si me ostavio? | ništa |
| `sedamrijecisakriza` | Ženo | Ženo, evo ti sina! – Evo ti majke! | ništa |
| `stvaranjesvijeta` | Razdvajanje voda pod svodom i nad njim | Razdvajanje voda pod svodom i nad njim (2. dan) | „Nebeski svod (2. dan)” (više pojmova) |
| `svetabarbara` | „Santabarbara” | „Santabarbara” – brodsko skladište baruta | ništa |
| `svetiimenomstjepan` | sv. Stjepan I. | sv. Stjepan I., papa | „sv. Stjepan Prvomučenik” |
| `svijecnica` | Krist | Krist – svjetlo naroda | ništa |
| `svisvetiidusnidan` | Potpuni oprost uz posjet groblju | Potpuni oprost uz posjet groblju (1.-8. studenoga) | „Posjet groblju” (više pojmova) |
| `svpatrik` | Dan sv. Patrika | Dan sv. Patrika, 17. ožujka | ništa |
| `trsat` | Predaja | Predaja: sliku je naslikao sv. Luka | ništa |
| `velikipetak` | Oče | Oče, oprosti im | ništa |

## Najširi uzorci (40 od 644)

| Kategorija | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| `obitelj` | Marija | prima 11 od 200 tuđih imena, npr. „Dogma o Marijinu uznesenju”, „Marta, Marija i Lazar”, „Sv. Marija (Sveta Marija u Međimurju)” | suziti uzorak ili dodati krivi odgovor |
| `poslanice` | Ivanove poslanice | prima 11 od 200 tuđih imena, npr. „Sv. Ivan apostol”, „Ivan Lukačić (franjevac konventualac)”, „Sv. Ivan Pavao II.” | suziti uzorak ili dodati krivi odgovor |
| `susreti` | Marija, Isusova majka | prima 11 od 200 tuđih imena, npr. „Josip, Marijin muž”, „Marija”, „Opatija Maria Laach” | suziti uzorak ili dodati krivi odgovor |
| `biblijskibjegunci` | Sveta obitelj – bijeg u Egipat | prima 10 od 200 tuđih imena, npr. „Sv. Josip Kalasancij”, „Marija Kleofina”, „sv. Ivan Marija Vianney (arški župnik)” | suziti uzorak ili dodati krivi odgovor |
| `prijateljiubibliji` | Marta, Marija i Lazar | prima 10 od 200 tuđih imena, npr. „Pješačko hodočašće u Mariju Bistricu”, „Sv. Alfonz Marija de Liguori”, „Sv. Martin de Porres” | suziti uzorak ili dodati krivi odgovor |
| `q325-betlehemske-osobe` | Marija | prima 9 od 200 tuđih imena, npr. „Bl. Luigi i Maria Beltrame Quattrocchi”, „Beatifikacija Marije Propetoga Petković”, „Presveto Ime Marijino” | suziti uzorak ili dodati krivi odgovor |
| `svprosinac` | Sveta obitelj: Isus, Marija i Josip | prima 9 od 200 tuđih imena, npr. „Sveta obitelj – bijeg u Egipat”, „Litanije Svete Obitelji”, „Sv. Josip Cafasso (ispovjednik osuđenika)” | suziti uzorak ili dodati krivi odgovor |
| `uskrsli` | Petar | prima 9 od 200 tuđih imena, npr. „Petrove poslanice (1. i 2.)”, „Šimun, Isusov rođak”, „Prva Petrova poslanica” | suziti uzorak ili dodati krivi odgovor |
| `proroci` | Ivan Krstitelj | prima 8 od 200 tuđih imena, npr. „Ivan Pavao II. u Hrvatskoj”, „Sv. Ivan apostol i evanđelist”, „Sv. Ivan Zlatousti” | suziti uzorak ili dodati krivi odgovor |
| `prvacrkvaujeruzale` | Matija izabran umjesto Jude | prima 8 od 200 tuđih imena, npr. „Anđeo ili krilati čovjek (sv. Matej)”, „Marija Magdalena prepoznaje uskrsloga („Rabbuni!”)”, „Sv. Matija” | suziti uzorak ili dodati krivi odgovor |
| `puckiobicajikrozcr` | Krijesovi na Ivanje | prima 8 od 200 tuđih imena, npr. „Sv. Ivan Nepomuk bačen s mosta”, „Griješiti”, „Ivan Gualbert” | suziti uzorak ili dodati krivi odgovor |
| `q306-imena-zloga-duha` | Bog ovoga svijeta | prima 8 od 200 tuđih imena, npr. „Svjetski dan selilaca i izbjeglica”, „Jutarnja zvijezda”, „Svjetski dan siromaha” | suziti uzorak ili dodati krivi odgovor |
| `q318-predmeti-cudesa` | Blato i slina | prima 8 od 200 tuđih imena, npr. „C+M+B (blagoslov kuća)”, „Blagoslovar”, „Zlatarovo zlato” | suziti uzorak ili dodati krivi odgovor |
| `q320-kristove-predslike` | Josip egipatski | prima 8 od 200 tuđih imena, npr. „K tebi, blaženi Josipe”, „Jošija”, „Josipov san” | suziti uzorak ili dodati krivi odgovor |
| `q322-treci-dan` | Abraham ugleda mjesto žrtve na Moriji | prima 8 od 200 tuđih imena, npr. „Marija pod križem”, „Sedam žalosti Blažene Djevice Marije”, „Posveta Mariji (Totus tuus)” | suziti uzorak ili dodati krivi odgovor |
| `sveciuveljaci` | Sv. Matija | prima 8 od 200 tuđih imena, npr. „Matija”, „Sv. Marija Soledad Torres Acosta”, „Marija tka hramski zastor” | suziti uzorak ili dodati krivi odgovor |
| `svprosinac` | Blažena Djevica Marija (8., 10. i 12. 12.) | prima 8 od 200 tuđih imena, npr. „Uskrsli Isus se najprije ukazuje Mariji”, „Marija Bistrica”, „Meksiko (Gospa Guadalupska)” | suziti uzorak ili dodati krivi odgovor |
| `zapovijedanesvetk` | Sv. Petar i Pavao | prima 8 od 200 tuđih imena, npr. „Pavao – šatorar”, „Pavao”, „Sv. Pavao Pustinjak (Tebanski)” | suziti uzorak ili dodati krivi odgovor |
| `biblija-m` | Marija, Isusova majka | prima 7 od 200 tuđih imena, npr. „Bogorodica”, „Dubrovačka katedrala (Uznesenja BDM)”, „sv. Ljudevit Marija Grignion Montfortski” | suziti uzorak ili dodati krivi odgovor |
| `bibpredmeti` | Križ | prima 7 od 200 tuđih imena, npr. „Sv. Marko Križevčanin”, „Sv. Marko Križevčanin”, „Procesija „Za Križen” (Hvar)” | suziti uzorak ili dodati krivi odgovor |
| `djetinjstvo` | Mudraci s Istoka | prima 7 od 200 tuđih imena, npr. „Kraljevsko svećenstvo”, „Druga knjiga o Kraljevima”, „Narodi nam se kralj nebeski” | suziti uzorak ili dodati krivi odgovor |
| `dogadajikrozzivot` | Svećeničko ređenje | prima 7 od 200 tuđih imena, npr. „Rođen u Becchiju”, „Sadok, svećenik”, „„Don” – naslov svećenika” | suziti uzorak ili dodati krivi odgovor |
| `isusoviosjecaji` | Ljubav prema Marti, Mariji i Lazaru | prima 7 od 200 tuđih imena, npr. „Elizabeta, Marijina rođakinja”, „Sv. Margareta Marija Alacoque”, „Crkva sv. Marije na Dolcu” | suziti uzorak ili dodati krivi odgovor |
| `jaslice` | Marija | prima 7 od 200 tuđih imena, npr. „Slika Majke Milosti, dar pape Urbana V.”, „Gospa od Candelarije”, „Sv. Ljudevit Marija Grignion de Montfort” | suziti uzorak ili dodati krivi odgovor |
| `jaslice` | Dijete Isus | prima 7 od 200 tuđih imena, npr. „Sv. Ignacije Loyolski (isusovci)”, „Umočeni zalogaj dan Judi”, „Male sestre siromaha (1839.)” | suziti uzorak ili dodati krivi odgovor |
| `pustinjeispilje` | Pustinja Ivana Krstitelja | prima 7 od 200 tuđih imena, npr. „Druga Ivanova poslanica”, „sv. Ivana Franciska de Chantal”, „Sv. Ivana Beretta Molla” | suziti uzorak ili dodati krivi odgovor |
| `q012-biblijski-likovi-u-egiptu` | Sveta Obitelj (Isus, Marija i Josip) | prima 7 od 200 tuđih imena, npr. „Marijin monogram (AM, MR)”, „Marija Bogorodica”, „Mala služba Blažene Djevice Marije” | suziti uzorak ili dodati krivi odgovor |
| `q133-pape-prvih-stoljeca` | Sv. Petar | prima 7 od 200 tuđih imena, npr. „Josipov srebrni pehar”, „Sv. Petar Krizolog”, „Sv. Petar i Pavao” | suziti uzorak ili dodati krivi odgovor |
| `q176-zadarske-crkve` | Crkva sv. Marije (benediktinke) | prima 7 od 200 tuđih imena, npr. „Službenica Božja Marija Krucifiksa Kozulić”, „Bl. Marija Propetoga Petković”, „Sveta Marijo, Majko Božja, moli za nas” | suziti uzorak ili dodati krivi odgovor |
| `q224-galilejci-u-bibliji` | Blažena Djevica Marija | prima 7 od 200 tuđih imena, npr. „Crkva sv. Marije (benediktinke)”, „Gospa od Guadalupe u Extremaduri”, „„Gospodine, zar ćeš mi ti prati noge?”” | suziti uzorak ili dodati krivi odgovor |
| `q307-biblijski-plac` | Ivan u Otkrivenju | prima 7 od 200 tuđih imena, npr. „Sv. Ivan od Križa”, „Bl. Ivan Merz”, „Ivan Meštrović” | suziti uzorak ili dodati krivi odgovor |
| `q314-nicejsko-a-ne-apostolsko` | Postao čovjekom | prima 7 od 200 tuđih imena, npr. „Čovjek za sva vremena”, „Katedrala sv. Lovre u Trogiru (Radovanov portal)”, „Santa Costanza (Rim)” | suziti uzorak ili dodati krivi odgovor |
| `q337-imena-na-ija` | Marija | prima 7 od 200 tuđih imena, npr. „Darije ne spava zbog Daniela”, „Sv. Ljudevit Marija Grignion de Montfort”, „Gorka voda u Mari” | suziti uzorak ili dodati krivi odgovor |
| `q346-citirani-u-katekizmu` | Sv. Franjo Saleški | prima 7 od 200 tuđih imena, npr. „Sv. Franjo Paolski”, „Sv. Antun Padovanski (franjevac)”, „Bl. Franjo Faà di Bruno” | suziti uzorak ili dodati krivi odgovor |
| `rukeubibliji` | Pavao otresa zmiju s ruke | prima 7 od 200 tuđih imena, npr. „Đavao navodi Psalam 91”, „Pavao – šatorar”, „Ivan Pavao II. 1994.” | suziti uzorak ili dodati krivi odgovor |
| `simboliduha` | Pomazanje uljem | prima 7 od 200 tuđih imena, npr. „Crveni križ”, „Križobolja”, „Pomaže u sakristiji” | suziti uzorak ili dodati krivi odgovor |
| `sinubibliji` | Sin Marijin | prima 7 od 200 tuđih imena, npr. „Službenica Božja Marija Krucifiksa Kozulić”, „bl. Marija Terezija Tauscher”, „Crkva sv. Nikole na Marjanu” | suziti uzorak ili dodati krivi odgovor |
| `sveciustudenome` | Blažena Djevica Marija | prima 7 od 200 tuđih imena, npr. „sv. Antun Marija Claret”, „Satnikova molitva: Gospodine, nisam dostojan”, „Kćeri Marijine pijaristice” | suziti uzorak ili dodati krivi odgovor |
| `svetiparovi` | Sv. Petar i Pavao | prima 7 od 200 tuđih imena, npr. „Grob Petra Kružića u crkvi”, „Aristarh (Pavlov suzatočenik)”, „Sv. Petar Juraj Frassati” | suziti uzorak ili dodati krivi odgovor |
| `triubibliji` | Daniel moli triput na dan | prima 7 od 200 tuđih imena, npr. „Molitva Pokoj vječni”, „Molitva”, „Kanon (euharistijska molitva)” | suziti uzorak ili dodati krivi odgovor |
