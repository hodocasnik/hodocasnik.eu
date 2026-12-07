# Ispravci podataka (prijedlog)

Popis je izradio `node alati/priprema-kategorije.js` iz `data/kategorije.json` od 7. prosinca 2026. **Baza nije dirana**, a `data/kategorije.json` se ne uređuje ručno: ispravci idu u `igra.odgovori.uzorci` i `igra.krivi_odgovori` tek uz odobrenje, a pričuvu zatim osvježi workflow.

Pomoćni sudac u igri već ispravno čita sva ova imena (vidi `alati/provjera-motora.js`), ali podatke ipak treba popraviti: `judge` se i dalje koristi za naknadno priznavanje (`naknadno()` u igri) i za razvrstavanje krivih pokušaja koji idu u bazu, a uzorak koji čita vlastito ime ne ovisi o pomoćnom sucu.

Prijedlog „dodati uzorak” je provjeren: s tim uzorkom judge čita ime kao taj odgovor, a presuda za ostala imena iz kategorije ostaje ista. „Ručno” znači da takav uzorak ne pomaže ili mijenja drugo ime, pa treba pogledati uzorke susjednog odgovora (npr. Kleofa: `kleof*` stoji i uz Učenike na putu u Emaus).


- Imena koja judge ne čita kao vlastiti odgovor: 219 (uzorak od riječi imena popravlja 213, bez promjene ostalih presuda)
- Preširoki uzorci (3 ili više od 200 tuđih imena): 644
- Kratke osnove sa zvjezdicom (3 slova): 1174

### Abraham (`abraham`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Špilja Makpela, Sarin grob | judge daje „Sara, Abrahamova žena” (više pojmova) | dodati uzorak `spilj* makpel* sarin grob` |

### Došašće i Božić (`advent`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Post i nemrs na Badnji dan | judge daje „Badnjak” (više pojmova) | dodati uzorak `post nemrs badnj* dan` |
| vlastito ime | Zvjezdari i Sveta tri kralja | judge daje „Betlehemska zvijezda” (više pojmova) | dodati uzorak `zvjezdar* tri kralj*` |
| vlastito ime | Pucanje na Badnjak | judge daje „Badnjak” (više pojmova) | dodati uzorak `pucanj* badnja*` |

### Anđeo na stranim jezicima (`andeonastranim`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Malaika (malak) | judge daje „Malak (mal'akh)” (više pojmova) | ručno (uzorak `malaik* malak` mijenja: Malak (mal'akh)) |

### Badnja večer (`badnjavecer`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Proglas Rođenja Kristova (Kalenda) | judge daje „Koledari i čestitari” (više pojmova) | dodati uzorak `progla* rodenj* kristov* kalend*` |

### Hrvatski prijevodi Biblije (`biblija-hr-prijevodi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Grgur Čevapović (izdavač Katančićeve Biblije) | judge daje „Matija Petar Katančić” (više pojmova) | dodati uzorak `grgur cevapovi* izdava* katancicev* biblij*` |

### Biblijski likovi na M (`biblija-m`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Marija Magdalena | judge daje „Marija, Isusova majka” (više pojmova) | dodati uzorak `marij* magdalen*` |

### Biblijska mjesta na A (`biblijskamjestanaa`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Aram (Sirija) | judge daje „Asirija” (više pojmova) | dodati uzorak `aram sirij*` |

### Blagdani koji ovise o Uskrsu (`blagdani-uskrs`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Presveto Srce Isusovo | judge daje ništa | dodati uzorak `presvet* srce` |

### Braća i sestre u Bibliji (`bracaisestreubibli`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Braća Gospodnja (Jakov, Josip, Šimun, Juda) | judge daje „Jakov i Ezav” (više pojmova) | dodati uzorak `braca gospodnj* jakov josip simun juda` |

### Crkve 20. i 21. stoljeća (`crkve-20st`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Bazilika Srca Isusova, Zagreb (1902.) | judge daje ništa | dodati uzorak `bazilik* srca zagre* 1902` |

### Glazba u crkvi (`crkvenaglazbala`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Pozitiv (male orgulje) | judge daje „Orgulje” (više pojmova) | dodati uzorak `poziti* male orgulj*` |
| vlastito ime | Karijon (zvonjava na više zvona) | judge daje „Zvona” (više pojmova) | dodati uzorak `karijo* zvonjav* vise zvona` |

### Naše crkvene riječi iz latinskoga (`crkveneizlatinskog`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Pala (oltarna slika) | judge daje „Oltar” (više pojmova) | dodati uzorak `pala oltarn* slika` |

### Čuda (`cuda`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Novčić u ribljim ustima | judge daje „Čudesni ribolov” (više pojmova) | dodati uzorak `novci* riblji* ustim*` |

### Isusova čuda nad prirodom (`cuda-priroda`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Drugo umnažanje kruhova (4000) | judge daje „Umnažanje kruhova i riba” (više pojmova) | dodati uzorak `drugo umnazanj* kruhov* 4000` |
| vlastito ime | Čudesni ulov nakon uskrsnuća (153 ribe) | judge daje „Čudesni ulov riba” (više pojmova) | dodati uzorak `cudesn* ulov nakon uskrsnuc* 153 ribe` |

### Djetinjstvo (`djetinjstvo`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Joakim i Ana | judge daje „Proročica Ana” (više pojmova) | dodati uzorak `joaki* ana` |

### Dokumenti Drugoga vatikanskog sabora (`dokumentidrugogava`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Optatam totius (odgoj svećenika) | judge daje „Presbyterorum ordinis (svećenici)” (više pojmova) | dodati uzorak `optata* totiu* odgoj svecenik*` |
| vlastito ime | Orientalium Ecclesiarum (istočne Crkve) | judge daje „Lumen gentium (o Crkvi)” (više pojmova) | dodati uzorak `orientaliu* ecclesiaru* istocn* crkve` |

### Hodočašće u Svetu zemlju (`hodocasceusvetuzem`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Betanija (Lazarov grob) | judge daje „Bazilika Svetoga groba (Jeruzalem)” (više pojmova) | dodati uzorak `betanij* lazaro* grob` |
| vlastito ime | Hebron (grob patrijarha) | judge daje „Bazilika Svetoga groba (Jeruzalem)” (više pojmova) | dodati uzorak `hebro* grob patrijarh*` |

### Što nosi hodočasnik (`hodocasnickipredmeti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Čutura (boca za vodu) | judge daje „Blagoslovljena voda” (više pojmova) | dodati uzorak `cutur* boca vodu` |

### Prizori kršćanske umjetnosti (`ikonografija`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Silazak nad pakao (Anastasis) | judge daje „Silazak Duha Svetoga” (više pojmova) | dodati uzorak `silaza* nad pakao anastasi*` |

### Isusove kušnje i pustinja (`isusovekusnjeipust`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | „Ne živi čovjek samo o kruhu” | judge daje „Kamenje da postane kruh” (više pojmova) | dodati uzorak `ne zivi covje* samo kruhu` |
| vlastito ime | Korizma kao spomen na 40 dana | judge daje „Četrdeset dana posta” (više pojmova) | dodati uzorak `korizm* kao spome* 40 dana` |

### Isusovi protivnici (`isusoviprotivnici`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ana (veliki svećenik) | judge daje „Veliki svećenici” (više pojmova) | dodati uzorak `ana velik* sveceni*` |

### Isus za stolom (`isuszastolom`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Učenici trgaju klasje u subotu | judge daje „U kući farizejskoga glavara u subotu” (više pojmova) | dodati uzorak `ucenic* trgaj* klasj* subot*` |

### Jeruzalemski hram (`jeruzalemskihram`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Zerubabelov (drugi) Hram | judge daje „Kerubini nad kovčegom” (više pojmova) | dodati uzorak `zerubabelo* drugi hram` |

### Jona (`jona`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Jonina molitva iz utrobe ribe | judge daje „Velika riba (kit)” (više pojmova) | dodati uzorak `jonin* molitv* utrob* ribe` |
| vlastito ime | Kralj Ninive u kostrijeti | judge daje „Obraćenje Ninivljana u kostrijeti i pepelu” (više pojmova) | dodati uzorak `kralj niniv* kostrijet*` |

### Josip egipatski (`josipegipatski`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Juda predlaže prodaju | judge daje „Braća ga prodaju” (više pojmova) | dodati uzorak `juda predlaz* prodaj*` |

### Kako oslovljavamo crkvene službenike (`kakooslovljavamocr`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Otac | judge daje „Sveti Otac (papa)” | ručno (uzorak `otac` ne pomaže) |

### Kamen u Bibliji (`kamenubibliji`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Kamen na zdencu (Jakov i Rahela) | judge daje „Jakovljevo kameno uzglavlje” (više pojmova) | dodati uzorak `kamen zdenc* jakov rahel*` |

### Knjiga Danielova (`knjigadanielova`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Habakuk nosi hranu Danielu u jamu | judge daje „Daniel u lavljoj jami” (više pojmova) | dodati uzorak `habaku* nosi hranu daniel* jamu` |
| vlastito ime | Kamen koji se odvali bez ruke i postane gora | judge daje „Ruka piše na zidu: Mene, tekel, peres” (više pojmova) | dodati uzorak `kamen odval* bez ruke postan* gora` |

### Korizmene i uskrsne pjesme (`korizmeneiuskrsnep`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Uskrsnu Isus doista | judge daje ništa | dodati uzorak `uskrsn* doist*` |

### Kratke molitve i zazivi (`kratkemolitveizazi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Deo gratias (Bogu hvala) | judge daje „Hvala Bogu” (više pojmova) | dodati uzorak `deo gratia* bogu hvala` |

### Krštenje (`krstenje`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Pomazanje uljem katekumena | judge daje „Pomazanje svetom krizmom” (više pojmova) | dodati uzorak `pomazanj* uljem katekumen*` |

### Krštenje Isusovo (`krstenjeisusovo`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Betanija s onu stranu Jordana | judge daje „Rijeka Jordan” (više pojmova) | dodati uzorak `betanij* onu stran* jordan*` |
| vlastito ime | Ivanovo svjedočanstvo o Duhu koji silazi i ostaje | judge daje „Golubica (Duh Sveti)” (više pojmova) | dodati uzorak `ivanov* svjedocanstv* duhu silaz* ostaj*` |
| vlastito ime | Nakon krštenja Duh ga vodi u pustinju | judge daje „Isus izlazi iz vode” (više pojmova) | dodati uzorak `nakon krstenj* duh vodi pustinj*` |
| vlastito ime | Ivan nije dostojan odriješiti remenje obuće | judge daje „Ivan se opire: „Ti mene treba da krstiš”” (više pojmova) | dodati uzorak `ivan nije dostoja* odrijesit* remenj* obuce` |

### Krunica (`krunica`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ustanovljenje Euharistije (svjetla) | judge daje „Uskrsnuće (slavno)” (više pojmova) | dodati uzorak `ustanovljenj* euharistij* svjetl*` |

### Lauretanske litanije (`litanije`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Škrinjo zavjetna | judge daje „Majko dobrog savjeta” (više pojmova) | dodati uzorak `skrinj* zavjetn*` |

### Liturgijske knjige (`liturgijskeknjige`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Pontifikal (Biskupski obrednik) | judge daje „Obrednik” (više pojmova) | dodati uzorak `pontifika* biskupsk* obredni*` |

### Makabejci (`makabejci`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Matatija, otac Makabejaca | judge daje „Juda Makabejac” (više pojmova) | dodati uzorak `matatij* otac makabejac*` |
| vlastito ime | Modin, rodno mjesto Matatije | judge daje „Matatija, otac Makabejaca” (više pojmova) | dodati uzorak `modin rodno mjest* matatij*` |

### Marija u evanđeljima (`marijauevandeljima`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Popis pučanstva i put u Betlehem | judge daje „Rođenje Isusovo u Betlehemu” (više pojmova) | dodati uzorak `popis pucanstv* put betlehe*` |

### Tvari u sakramentima (`materija-sakramenata`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Bolesničko ulje | judge daje „Krizma (sveto ulje s balzamom)” (više pojmova) | dodati uzorak `bolesnick* ulje` |
| vlastito ime | Katekumensko ulje | judge daje „Krizma (sveto ulje s balzamom)” (više pojmova) | dodati uzorak `katekumensk* ulje` |
| vlastito ime | Maslinovo ulje | judge daje „Krizma (sveto ulje s balzamom)” (više pojmova) | dodati uzorak `maslinov* ulje` |

### Ministrantski predmeti (`ministranti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Lavabo (vrčić i posudica za pranje ruku) | judge daje „Ampulice (vrčići za vino i vodu)” (više pojmova) | dodati uzorak `lavab* vrcic posudic* pranj* ruku` |

### Mirisi u Bibliji (`mirisiubibliji`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Kad (miris žrtve) | judge daje ništa | dodati uzorak `miris zrtve` |

### Sveta misa (`misa`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Aleluja, pjesma prije evanđelja | judge daje „Evanđelje” (više pojmova) | dodati uzorak `aleluj* pjesm* prije evandelj*` |

### Mjesta (`mjesta`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Jeruzalemski hram | judge daje „Jeruzalem” (više pojmova) | dodati uzorak `jeruzalemsk* hram` |

### Molitve (`molitve`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Krunica Božanskomu milosrđu | judge daje „Krunica” (više pojmova) | dodati uzorak `krunic* bozanskom* milosrd*` |

### Molitve na slovo S (`molitve-s`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Spomeni se (Memorare) | judge daje ništa | dodati uzorak `spomen* memorar*` |

### Muka (`muka`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ana, Kajfin tast | judge daje „Kajfa, veliki svećenik” (više pojmova) | dodati uzorak `ana kajfi* tast` |
| vlastito ime | Malko, sluga velikoga svećenika | judge daje „Kajfa, veliki svećenik” (više pojmova) | dodati uzorak `malko sluga velikog* svecenik*` |
| vlastito ime | Marija Kleofina | judge daje „Marija, Isusova majka” (više pojmova) | dodati uzorak `marij* kleofin*` |

### Pape (`pape`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ivan Pavao I. | judge daje „Ivan Pavao II.” | ručno (uzorak `ivan pavao` ne pomaže) |

### Pavlova putovanja (`pavlovaputovanja`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ilirik (spominje ga u Rim 15,19) | judge daje „Rim” (više pojmova) | dodati uzorak `iliri* spominj* rim 15 19` |

### Pepelnica (`pepelnica`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Dies cinerum (Dan pepela) | judge daje „Pepeo na čelu” (više pojmova) | dodati uzorak `dies cineru* dan pepel*` |

### Pobožnosti kroz niz dana (`poboznosti-niz`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Duhovska devetnica | judge daje „Devetnica” (više pojmova) | dodati uzorak `duhovsk* devetnic*` |
| vlastito ime | Božićna devetnica | judge daje „Devetnica” (više pojmova) | dodati uzorak `bozicn* devetnic*` |
| vlastito ime | Devetnica Božjem milosrđu | judge daje „Devetnica” (više pojmova) | dodati uzorak `devetnic* bozje* milosrd*` |

### Posljednja večera (`posljednjavecera`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Umočeni zalogaj dan Judi | judge daje „Juda izlazi u noć” (više pojmova) | dodati uzorak `umocen* zaloga* dan judi` |

### Knjiga Postanka (`postanak`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Juda, Jakovljev sin | judge daje „Jakov (Izrael)” (više pojmova) | dodati uzorak `juda jakovlje* sin` |

### Liturgijski predmeti (`predmeti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Lađica za tamjan | judge daje „Kadionica” (više pojmova) | dodati uzorak `ladic* tamja*` |

### Hrvatska predromanika (`predromanika`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Sv. Nikola u Prahuljama kraj Nina | judge daje „Crkva sv. Križa u Ninu” (više pojmova) | dodati uzorak `nikol* prahuljam* kraj nina` |

### Preobraženje (`preobrazenje`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Osam dana nakon Petrove ispovijesti | judge daje „Petar” (više pojmova) | dodati uzorak `osam dana nakon petrov* ispovijest*` |

### Prispodobe (`prispodobe`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Bezumni bogataš | judge daje „Bogataš i siromah Lazar” (više pojmova) | dodati uzorak `bezumn* bogata*` |

### Što se nosi u procesiji (`procesijanosi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Kip mrtvoga Krista (Božji grob) | judge daje „Kip sveca ili Gospe” (više pojmova) | dodati uzorak `kip mrtvog* krist* bozji grob` |

### Prva Crkva u Jeruzalemu (`prvacrkvaujeruzale`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Savao čuva haljine Stjepanovih ubojica | judge daje „Sv. Stjepan, prvi mučenik” (više pojmova) | dodati uzorak `savao cuva haljin* stjepanovi* ubojic*` |
| vlastito ime | Rodo otvara vrata Petru | judge daje „Petrova propovijed” (više pojmova) | dodati uzorak `rodo otvar* vrata petru` |

### Pučki nazivi blagdana (`pucki-nazivi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Kandelora (Svijećnica) | judge daje „Svijećnica (Prikazanje Gospodinovo)” (više pojmova) | dodati uzorak `kandelor* svijecnic*` |

### Biblijska nova imena (`q011-biblijska-nova-imena`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Jakov i Ivan (Boanerges, Sinovi groma) | judge daje „Izrael (Jakov)” (više pojmova) | dodati uzorak `jakov ivan boanerge* sinov* groma` |

### Biblijski likovi u Egiptu (`q012-biblijski-likovi-u-egiptu`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Jakovljevi sinovi (Josipova braća) | judge daje „Josip egipatski” (više pojmova) | dodati uzorak `jakovljev* sinov* josipov* braca` |

### Prva Crkva u Turskoj (`q020-prva-crkva-u-turskoj`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Atalija (Antalya) | judge daje „Antiohija (Antakya)” (više pojmova) | dodati uzorak `atalij* antaly*` |

### Liturgijska godina na V (`q031-liturgijska-godina-na-v`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Velika noć (Uskrs) | judge daje „Vazam (Uskrs)” (više pojmova) | dodati uzorak `velik* noc uskrs` |

### Biblijski ribari (`q060-biblijski-ribari`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Zebedejevi sinovi (Jakov i Ivan) | judge daje „Sv. Jakov, Zebedejev sin” (više pojmova) | dodati uzorak `zebedejev* sinov* jakov ivan` |

### Pape redovnici (`q068-pape-redovnici`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Sikst V. (franjevac) | judge daje „Franjo (isusovac)” (više pojmova) | dodati uzorak `sikst v franjeva*` |
| vlastito ime | Sikst IV. (franjevac) | judge daje „Franjo (isusovac)” (više pojmova) | dodati uzorak `sikst iv franjeva*` |
| vlastito ime | Klement XIV. (franjevac) | judge daje „Franjo (isusovac)” (više pojmova) | dodati uzorak `klemen* xiv franjeva*` |
| vlastito ime | Nikola IV. (franjevac) | judge daje „Franjo (isusovac)” (više pojmova) | dodati uzorak `nikol* iv franjeva*` |

### Svetišta u Africi i Aziji (`q085-svetista-u-africi-i-aziji`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ngome (Južna Afrika) | judge daje „Gospa Afrička u Alžiru” (više pojmova) | dodati uzorak `ngome juzna afrik*` |

### Kršćanski monogrami (`q095-krscanski-monogrami`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | NIKA (ICXC NIKA) | judge daje „ICXC (Isus Krist na ikonama)” (više pojmova) | dodati uzorak `nika icxc nika` |

### Hrvatske poklade (`q100-hrvatske-poklade`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Pokladni ples (maškarani bal) | judge daje „Maškare (mačkare)” (više pojmova) | dodati uzorak `pokladn* ples maskaran* bal` |

### Starozavjetni krajevi izvan Svete zemlje (`q131-starozavjetni-krajevi-izvan-svete-z`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Gošen (Jakovljeva obitelj u Egiptu) | judge daje „Egipat (Josip, Mojsije)” (više pojmova) | dodati uzorak `gosen jakovljev* obitel* egipt*` |

### Pape prvih stoljeća (`q133-pape-prvih-stoljeca`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Sv. Siksto I. | judge daje „Sv. Siksto II.” | ručno (uzorak `sikst*` ne pomaže) |

### Blagoslovljena voda (`q151-blagoslovljena-voda`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Sprovod (škropljenje lijesa) | judge daje „Škropljenje naroda na početku nedjeljne mise” (više pojmova) | dodati uzorak `sprovo* skropljenj* lijes*` |

### Liturgijski predmeti na S i Š (`q156-liturgijski-predmeti-na-s-i-s`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Šator (velum svetohraništa) | judge daje „Svetohranište” (više pojmova) | dodati uzorak `sator velum svetohranist*` |

### Pomični blagdani bez Uskrsa (`q157-pomicni-blagdani-bez-uskrsa`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Gaudete (3. nedjelja došašća) | judge daje „Prva nedjelja došašća” (više pojmova) | dodati uzorak `gaudet* 3 nedelj* dosasc*` |

### Starokršćanski mozaici (`q190-starokrscanski-mozaici`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Mauzolej Galle Placidije (Ravenna) | judge daje „Ravenna (San Vitale, Sant'Apollinare)” (više pojmova) | dodati uzorak `mauzole* galle placidij* ravenn*` |

### Nestale crkvene službe (`q192-nestale-crkvene-sluzbe`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Egzorcist (niži red) | judge daje „Niži redovi” (više pojmova) | dodati uzorak `egzorcis* nizi red` |

### Galilejsko jezero (`q229-galilejsko-jezero`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Poziv Mateja (Levija) | judge daje „Izgon zloduha u svinje” (više pojmova) | dodati uzorak `poziv matej* levij*` |

### Crkva u srednjem vijeku (`q239-crkva-u-srednjem-vijeku`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Gutenbergova Biblija (oko 1455.) | judge daje „Pad Carigrada (1453.)” (više pojmova) | dodati uzorak `gutenbergov* biblij* oko 1455` |

### Crkva u 19. stoljeću (`q240-crkva-u-19-stoljecu`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Dogma o Bezgrešnom začeću (1854.) | judge daje „Ukazanja u Lurdu (1858.)” (više pojmova) | dodati uzorak `dogma bezgresno* zacec* 1854` |
| vlastito ime | Pad Papinske Države (1870.) | judge daje „Prvi vatikanski sabor (1869.–1870.)” (više pojmova) | dodati uzorak `pad papinsk* drzav* 1870` |
| vlastito ime | Obnova Družbe Isusove (1814.) | judge daje „Dogma o Bezgrešnom začeću (1854.)” (više pojmova) | dodati uzorak `obnov* druzb* 1814` |
| vlastito ime | Syllabus errorum (1864.) | judge daje „Dogma o Bezgrešnom začeću (1854.)” (više pojmova) | dodati uzorak `syllabu* erroru* 1864` |
| vlastito ime | Zatočeništvo Pija VII. (1809.–1814.) | judge daje „Dogma o Bezgrešnom začeću (1854.)” (više pojmova) | dodati uzorak `zatocenistv* pija vii 1809 1814` |
| vlastito ime | Ukazanje u La Saletteu (1846.) | judge daje „Newmanovo obraćenje (1845.)” (više pojmova) | dodati uzorak `ukazanj* la salette* 1846` |
| vlastito ime | Proglašenje papinske nezabludivosti (1870.) | judge daje „Prvi vatikanski sabor (1869.–1870.)” (više pojmova) | dodati uzorak `proglasenj* papinsk* nezabludivost* 1870` |
| vlastito ime | Čudotvorna medaljica (1830.) | judge daje „Prvi vatikanski sabor (1869.–1870.)” (više pojmova) | dodati uzorak `cudotvorn* medaljic* 1830` |
| vlastito ime | Ukazanje u Knocku (1879.) | judge daje „Prvi vatikanski sabor (1869.–1870.)” (više pojmova) | dodati uzorak `ukazanj* knock* 1879` |
| vlastito ime | Osnutak salezijanaca (1859.) | judge daje „Ukazanja u Lurdu (1858.)” (više pojmova) | dodati uzorak `osnuta* salezijanac* 1859` |
| vlastito ime | Ukazanje u Pontmainu (1871.) | judge daje „Prvi vatikanski sabor (1869.–1870.)” (više pojmova) | dodati uzorak `ukazanj* pontmain* 1871` |

### Crkva u Hrvata u 20. stoljeću (`q241-crkva-u-hrvata-u-20-stoljecu`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Beatifikacija Stepinca (1998.) | judge daje „Posjet pape Ivana Pavla II. (1994.)” (više pojmova) | dodati uzorak `beatifikacij* stepinc* 1998` |
| vlastito ime | Nacionalni euharistijski kongres (1984.) | judge daje „Posjet pape Ivana Pavla II. (1994.)” (više pojmova) | dodati uzorak `nacionaln* euharistijsk* kongre* 1984` |
| vlastito ime | Velika devetnica (1976.–1984.) | judge daje „Suđenje Alojziju Stepincu (1946.)” (više pojmova) | dodati uzorak `velik* devetnic* 1976 1984` |
| vlastito ime | Pokretanje Glasa Koncila (1962.) | judge daje „Sveta Stolica priznaje Hrvatsku (1992.)” (više pojmova) | dodati uzorak `pokretanj* glasa koncil* 1962` |
| vlastito ime | Kuharić postaje kardinal (1983.) | judge daje „Nacionalni euharistijski kongres (1984.)” (više pojmova) | dodati uzorak `kuhari* postaj* kardina* 1983` |
| vlastito ime | Šeper na čelu Kongregacije za nauk vjere (1968.) | judge daje „Beatifikacija Stepinca (1998.)” (više pojmova) | dodati uzorak `seper celu kongregacij* nauk vjere 1968` |
| vlastito ime | Pokretanje Kršćanske sadašnjosti (1968.) | judge daje „Beatifikacija Stepinca (1998.)” (više pojmova) | dodati uzorak `pokretanj* krscansk* sadasnjost* 1968` |
| vlastito ime | Ugovori Svete Stolice i Hrvatske (1996.–1998.) | judge daje „Suđenje Alojziju Stepincu (1946.)” (više pojmova) | dodati uzorak `ugovor* stolic* hrvatsk* 1996 1998` |
| vlastito ime | Drugi papin posjet (1998.) | judge daje „Beatifikacija Stepinca (1998.)” (više pojmova) | dodati uzorak `drugi papin posje* 1998` |
| vlastito ime | Osnutak Hrvatske biskupske konferencije (1993.) | judge daje „Posjet pape Ivana Pavla II. (1994.)” (više pojmova) | dodati uzorak `osnuta* hrvatsk* biskupsk* konferencij* 1993` |
| vlastito ime | Kanonizacija Leopolda Mandića (1983.) | judge daje „Nacionalni euharistijski kongres (1984.)” (više pojmova) | dodati uzorak `kanonizacij* leopold* mandic* 1983` |
| vlastito ime | Kanonizacija Nikole Tavelića (1970.) | judge daje „Međunarodni marijanski kongres (1971.)” (više pojmova) | dodati uzorak `kanonizacij* nikol* tavelic* 1970` |

### Redovi na B (`q246-redovi-na-b`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Bijele sestre (Misionarke Afrike) | judge daje „Bijeli oci (Misionari Afrike)” (više pojmova) | dodati uzorak `bijel* sestr* misionark* afrik*` |

### Hodočasnički putovi (`q269-hodocasnicki-putovi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Put sv. Franje (Via di Francesco) | judge daje „Via Francigena” | dodati uzorak `put franj* via di francesc*` |

### Crkve Venecije, Firence i Milana (`q280-crkve-venecije-firence-i-milana`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Santa Croce (Firenca) | judge daje „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `santa croce firenc*` |
| vlastito ime | Santa Maria Novella (Firenca) | judge daje „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `santa maria novell* firenc*` |
| vlastito ime | San Lorenzo (Firenca) | judge daje „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `san lorenz* firenc*` |
| vlastito ime | San Miniato al Monte (Firenca) | judge daje „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `san miniat* al monte firenc*` |
| vlastito ime | Santo Spirito (Firenca) | judge daje „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `santo spirit* firenc*` |
| vlastito ime | Samostan San Marco (Firenca) | judge daje „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `samosta* san marco firenc*` |
| vlastito ime | Orsanmichele (Firenca) | judge daje „Santa Maria del Fiore (Firenca)” (više pojmova) | dodati uzorak `orsanmichel* firenc*` |

### Izvanliturgijska odjeća (`q295-izvanliturgijska-odjeca`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Solideo (kapica) | judge daje „Kapuljača (kukuljica)” (više pojmova) | dodati uzorak `solide* kapic*` |

### Hrvatska nemarijanska hodočašća (`q296-hrvatska-nemarijanska-hodocasca`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Krašić (bl. Alojzije Stepinac) | judge daje „Zagrebačka katedrala (grob bl. Alojzija Stepinca)” (više pojmova) | dodati uzorak `krasi* alojzij* stepina*` |

### Europski karnevali (`q298-europski-karnevali`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Luzern (Fasnacht) | judge daje „Basel (Fasnacht)” (više pojmova) | dodati uzorak `luzer* fasnach*` |

### Hrvatski pogrebni običaji (`q299-hrvatski-pogrebni-obicaji`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Lumin (grobna svijeća) | judge daje „Cvijeće, vijenci i svijeće” (više pojmova) | dodati uzorak `lumin grobn* svijec*` |

### Nauk o milosti i opravdanju (`q302-nauk-o-milosti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Božja pravednost darovana u opravdanju | judge daje „Dar konačne ustrajnosti” (više pojmova) | dodati uzorak `bozja pravednos* darovan* opravdanj*` |

### Objava i njezino prenošenje (`q303-objava-i-predaja`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Doslovni smisao Pisma | judge daje „Sveto pismo” (više pojmova) | dodati uzorak `doslovn* smisa* pisma` |
| vlastito ime | Duhovni smisao Pisma (alegorijski, moralni, anagoški) | judge daje „Sveto pismo” (više pojmova) | dodati uzorak `duhovn* smisa* pisma alegorijsk* moraln* anagosk*` |

### Žrtve i prinosi Staroga zavjeta (`q304-sz-zrtve-i-prinosi`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Prvenci (prinos i otkup prvenaca) | judge daje „Prvine” (više pojmova) | dodati uzorak `prvenc* prino* otkup prvenac*` |
| vlastito ime | Kađenje tamjanom (kadna žrtva) | judge daje „Žrtva okajnica (za grijeh)” (više pojmova) | dodati uzorak `kadenj* tamjano* kadna zrtva` |
| vlastito ime | Crvena junica (pepeo za vodu očišćenja) | judge daje „Prvenci (prinos i otkup prvenaca)” (više pojmova) | dodati uzorak `crven* junic* pepeo vodu ociscenj*` |
| vlastito ime | Žrtva njihanja (prinos njihanja) | judge daje „Prvine” (više pojmova) | dodati uzorak `zrtva njihanj* prino* njihanj*` |

### Imena đavla i zlih duhova (`q306-imena-zloga-duha`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Knez ovoga svijeta | judge daje „Bog ovoga svijeta” | dodati uzorak `knez ovoga svijet*` |

### Biblijski pastiri (`q308-biblijski-pastiri`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Doeg Edomac, nadglednik Šaulovih pastira | judge daje „Pastiri iz Betlehema” (više pojmova) | dodati uzorak `doeg edoma* nadgledni* saulovi* pastir*` |

### Dužnosti iz četvrte zapovijedi (`q312-duznosti-cetvrta-zapovijed`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Vjerski odgoj djece | judge daje „Odgoj djece” | dodati uzorak `vjersk* odgoj dece` |

### Istine o Euharistiji (`q313-istine-o-euharistiji`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Krist je cio i čitav pod svakom prilikom | judge daje „Misa je žrtva (ponazočuje Kristovu žrtvu)” (više pojmova) | dodati uzorak `krist cio citav svako* priliko*` |
| vlastito ime | Krist prisutan u svakom dijelu prilike | judge daje „Misa je žrtva (ponazočuje Kristovu žrtvu)” (više pojmova) | dodati uzorak `krist prisuta* svako* dijel* prilik*` |
| vlastito ime | Riječi ustanovljenja (pretvorbe) | judge daje „Pretvorba (transsupstancijacija)” (više pojmova) | dodati uzorak `rijec* ustanovljenj* pretvorb*` |

### Samo u Nicejsko-carigradskom vjerovanju (`q314-nicejsko-a-ne-apostolsko`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Pravi Bog od pravoga Boga | judge daje „Bog od Boga” (više pojmova) | dodati uzorak `pravi bog pravog* boga` |
| vlastito ime | Rođen od Oca prije svih vjekova | judge daje „Izlazi od Oca i Sina” (više pojmova) | dodati uzorak `roden oca prije svih vjekov*` |

### Događaji na rijeci Jordanu (`q324-dogadaji-na-jordanu`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Elizej udara vode Ilijinim plaštem | judge daje „Ilija razdvaja vode plaštem” (više pojmova) | dodati uzorak `elize* udara vode ilijini* plaste*` |
| vlastito ime | Jakov prelazi Jordan samo sa štapom | judge daje „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `jakov prelaz* jorda* samo stapo*` |
| vlastito ime | Isus se povlači preko Jordana | judge daje „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `povlac* preko jordan*` |
| vlastito ime | Barzilaj prati Davida do Jordana | judge daje „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `barzila* prati david* jordan*` |
| vlastito ime | Žrtvenik plemena s onu stranu Jordana | judge daje „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `zrtveni* plemen* onu stran* jordan*` |
| vlastito ime | Gideon prelazi Jordan | judge daje „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `gideo* prelaz* jorda*` |
| vlastito ime | Ilija kod potoka Kerita, istočno od Jordana | judge daje „Lot bira jordansku ravnicu” (više pojmova) | dodati uzorak `ilija potok* kerit* istocn* jordan*` |

### Biblijske osobe povezane s Betlehemom (`q325-betlehemske-osobe`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Samuel pomazuje Davida | judge daje „David” (više pojmova) | dodati uzorak `samue* pomazuj* david*` |
| vlastito ime | Asahel, pokopan u Betlehemu | judge daje „Herod (pokolj djece)” (više pojmova) | dodati uzorak `asahe* pokopa* betlehem*` |
| vlastito ime | Davidovi junaci s vodom iz betlehemskoga zdenca | judge daje „Rahela, umrla na putu za Betlehem” (više pojmova) | dodati uzorak `davidov* junac* vodom betlehemskog* zdenc*` |

### Nauk Tridentskoga sabora (`q326-nauk-tridentskoga-sabora`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ženidba je sakrament i nerazrješiva | judge daje „Sedam sakramenata” (više pojmova) | dodati uzorak `zenidb* sakramen* nerazrjesiv*` |
| vlastito ime | Kanonski oblik ženidbe (dekret Tametsi) | judge daje „Ženidba je sakrament i nerazrješiva” (više pojmova) | dodati uzorak `kanonsk* oblik zenidb* dekre* tamets*` |

### Nauk Drugoga vatikanskog sabora (`q327-nauk-drugoga-vatikanskog`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Aktivno sudjelovanje vjernika u liturgiji | judge daje „Liturgija na narodnom jeziku” (više pojmova) | dodati uzorak `aktivn* sudelovanj* vjernik* liturgij*` |
| vlastito ime | Opće svećeništvo vjernika | judge daje „Vjerska sloboda” (više pojmova) | dodati uzorak `opce svecenistv* vjernik*` |
| vlastito ime | Nadnaravni osjećaj vjere (sensus fidei) | judge daje „Vjerska sloboda” (više pojmova) | dodati uzorak `nadnaravn* osjeca* vjere sensu* fidei` |

### Dvanaest u Bibliji (`q328-dvanaest`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Lavovi uz Salomonovo prijestolje | judge daje „Prijestolja za suđenje plemenima” (više pojmova) | dodati uzorak `lavov* uz salomonov* prijestolj*` |

### Riječi iz EVANĐELISTI (`q339-rijeci-iz-evandelisti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Lista | judge daje „List” | ručno (uzorak `lista` ne pomaže) |

### Latinski nazivi biblijskih knjiga (`q340-vulgata-nazivi-knjiga`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Sapientia (Mudrost) | judge daje „Proverbia (Mudre izreke)” (više pojmova) | dodati uzorak `sapienti* mudros*` |

### Otajstva vjere (`q343-otajstva-vjere`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Otajstvo volje Božje | judge daje „Otajstvo Kraljevstva Božjega” | dodati uzorak `otajstv* volje bozje` |
| vlastito ime | Otajstva Kristova života | judge daje „Otajstvo Krista” | dodati uzorak `otajstv* kristov* zivot*` |

### Biblijski likovi poznati po izgledu (`q347-izgled-biblijskih-likova`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ilija (dlakav, s kožnim pojasom) | judge daje „Ezav (crven i dlakav)” (više pojmova) | dodati uzorak `ilija dlaka* kozni* pojaso*` |
| vlastito ime | Rebeka (lijepa) | judge daje „Sara (lijepa)” (više pojmova) | dodati uzorak `rebek* lijep*` |

### Palo ili sišlo s neba (`q350-s-neba`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Plameni jezici na Duhove | judge daje „Duh Sveti kao golubica” (više pojmova) | dodati uzorak `plamen* jezic* duhov*` |
| vlastito ime | Krupno kamenje na Amorejce | judge daje „Oganj na Karmelu” (više pojmova) | dodati uzorak `krupn* kamenj* amorejc*` |

### Rajski vrt (`rajskivrt`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Eva stvorena od Adamova rebra | judge daje „Eva” (više pojmova) | dodati uzorak `eva stvoren* adamov* rebra` |
| vlastito ime | Adam daje imena životinjama | judge daje „Adam” (više pojmova) | dodati uzorak `adam daje imena zivotinjam*` |
| vlastito ime | Obećanje Otkupitelja: potomak satire glavu zmiji | judge daje „Zmija” (više pojmova) | dodati uzorak `obecanj* otkupitelj* potoma* satir* glavu zmiji` |

### Redovi iz 19. stoljeća (`redovi-19st`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Sestre Presvetog Srca Isusova, Rijeka (1899.) | judge daje ništa | dodati uzorak `sestr* presveto* srca rijek* 1899` |

### Riječi na -telj (`rijecinatelj`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Mučitelj (progonitelj) | judge daje „Učitelj” (više pojmova) | dodati uzorak `mucitel* progonitel*` |

### Riječi s anđelom (`rijeciodandela`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Panis angelicus (Kruh anđeoski) | judge daje „Anđeoski” (više pojmova) | dodati uzorak `panis angelicu* kruh andeosk*` |

### Ruta, Estera i Judita (`rutaesteraijudita`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Paberkovanje klasja na Boozovu polju | judge daje „Booz” (više pojmova) | dodati uzorak `paberkovanj* klasj* boozov* polju` |
| vlastito ime | Vješala koja je Haman pripremio za Mordokaja | judge daje „Mordokaj” (više pojmova) | dodati uzorak `vjesal* haman pripremi* mordokaj*` |

### Samostani na hrvatskim otocima (`samostani-otoci`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Benediktinke u Pagu | judge daje ništa | dodati uzorak `benediktink* pagu` |
| vlastito ime | Dominikanci u Starom Gradu (Hvar) | judge daje „Franjevački samostan u Hvaru” (više pojmova) | dodati uzorak `dominikanc* staro* gradu hvar` |
| vlastito ime | Franjevački samostan u Krku | judge daje ništa | dodati uzorak `franjevack* samosta* krku` |

### Sveci na slovo S (`slovo-sveci-s`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Sv. Šimun Stilit | judge daje „Sv. Šimun” (više pojmova) | dodati uzorak `simun stili*` |

### Stvaranje svijeta (`stvaranjesvijeta`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Gmazovi i puzavci (6. dan) | judge daje „Dan i noć (1. dan)” (više pojmova) | dodati uzorak `gmazov* puzavc* 6 dan` |
| vlastito ime | Voćke koje rađaju plodom (3. dan) | judge daje „Dan i noć (1. dan)” (više pojmova) | dodati uzorak `vocke radaj* plodo* 3 dan` |
| vlastito ime | Znakovi za vremena, dane i godine (4. dan) | judge daje „Dan i noć (1. dan)” (više pojmova) | dodati uzorak `znakov* vremen* dane godin* 4 dan` |
| vlastito ime | Divlje zvijeri (6. dan) | judge daje „Dan i noć (1. dan)” (više pojmova) | dodati uzorak `divlj* zvijer* 6 dan` |
| vlastito ime | Razdvajanje voda pod svodom i nad njim (2. dan) | judge daje „Nebeski svod (2. dan)” (više pojmova) | dodati uzorak `razdvajanj* voda svodo* nad njim 2 dan` |
| vlastito ime | Bilje koje nosi sjeme (3. dan) | judge daje „Dan i noć (1. dan)” (više pojmova) | dodati uzorak `bilje nosi sjeme 3 dan` |

### Susreti (`susreti`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Marija Magdalena | judge daje „Marija, Isusova majka” (više pojmova) | dodati uzorak `marij* magdalen*` |

### Sveci našega vremena (`svecinasegavremena`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Bl. Albino Luciani (Ivan Pavao I.) | judge daje „Sv. Ivan Pavao II.” (više pojmova) | dodati uzorak `albin* lucian* ivan pavao` |

### Sveti kraljevi i kraljice (`svetikraljeviikral`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Sv. Elizabeta Ugarska (Turingijska) | judge daje „Sv. Stjepan Ugarski” (više pojmova) | dodati uzorak `elizabet* ugarsk* turingijsk*` |

### Svetkovine (`svetkovine`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Svi sveti | judge daje ništa | dodati uzorak `svi` |
| vlastito ime | Presveto Srce Isusovo | judge daje ništa | dodati uzorak `presvet* srce` |

### Svi sveti i Dušni dan (`svisvetiidusnidan`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Potpuni oprost uz posjet groblju (1.-8. studenoga) | judge daje „Posjet groblju” (više pojmova) | dodati uzorak `potpun* opros* uz posje* groblj* 1 8 studenog*` |
| vlastito ime | Misa na obljetnicu smrti | judge daje „Misa za pokojne (zadušnica)” (više pojmova) | dodati uzorak `misa obljetnic* smrti` |

### Svojstva Božja (`svojstvabozja`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Istinitost (vjernost) | judge daje „Vječnost” (više pojmova) | dodati uzorak `istinitos* vjernos*` |

### Talijanski sveci (`talijanskisveci`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Bl. Albino Luciani (Ivan Pavao I.) | judge daje „sv. Lucija” (više pojmova) | dodati uzorak `albin* lucian* ivan pavao` |

### Tobija (`tobija`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ptičji izmet koji ga oslijepi | judge daje „Tobitova sljepoća” (više pojmova) | dodati uzorak `pticj* izmet oslijep*` |
| vlastito ime | Molitva Tobije i Sare u svadbenoj noći | judge daje „Sara, Raguelova kći” (više pojmova) | dodati uzorak `molitv* tobij* sare svadbeno* noci` |

### Ulazak u Jeruzalem (`ulazakujeruzalem`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Dva učenika dovode magare | judge daje „Magarac (magarica i magare)” (više pojmova) | dodati uzorak `dva ucenik* dovod* magar*` |
| vlastito ime | Farizeji traže da ušutka učenike | judge daje „„Ako ovi ušute, kamenje će vikati”” (više pojmova) | dodati uzorak `farizej* traze usutk* ucenik*` |
| vlastito ime | „Evo, kralj tvoj dolazi”, kćeri sionska | judge daje „„Blagoslovljen koji dolazi u ime Gospodnje”” (više pojmova) | dodati uzorak `evo kralj tvoj dolaz* kceri sionsk*` |

### Uskrišeni od mrtvih (`uskriseniodmrtvih`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Sin udovice iz Sarfate | judge daje „Mladić iz Naina (sin udovice)” (više pojmova) | dodati uzorak `sin udovic* sarfat*` |
| vlastito ime | Tijela svetih koja su ustala pri Isusovoj smrti | judge daje ništa | dodati uzorak `tijel* su ustal* pri smrti` |

### Uskrsli (`uskrsli`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ivan, ljubljeni učenik | judge daje „Apostoli u dvorani” (više pojmova) | dodati uzorak `ivan ljubljen* uceni*` |
| vlastito ime | Kleofa | judge daje „Učenici na putu u Emaus” | ručno (uzorak `kleof*` ne pomaže) |
| vlastito ime | Sedmorica učenika na Tiberijadskom moru | judge daje „Apostoli u dvorani” (više pojmova) | dodati uzorak `sedmoric* ucenik* tiberijadsko* moru` |

### Veliki tjedan dan po dan (`velikitjedandanpod`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Šimun Cirenac nosi križ | judge daje „Raspeće” (više pojmova) | dodati uzorak `simun cirena* nosi kriz` |
| vlastito ime | Judina smrt | judge daje „Judina izdaja” | dodati uzorak `judin* smrt` |

### Vjera i more (`vjeraimore`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Apostolat mora (Stella Maris) | judge daje „Gospa, Zvijezda mora” (više pojmova) | dodati uzorak `apostola* mora stell* maris` |

### Vjerski blagdani kao neradni dani (`vjerskiblagdanikao`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Svi sveti | judge daje ništa | dodati uzorak `svi` |

### Zaštitnici zemalja i naroda (`zastitnicizemaljai`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Sv. Katarina Sijenska (Italija) | judge daje „Sv. Franjo Asiški (Italija)” (više pojmova) | dodati uzorak `katarin* sijensk* italij*` |
| vlastito ime | Sv. Ivana Orleanska (Francuska) | judge daje „Sv. Franjo Asiški (Italija)” (više pojmova) | dodati uzorak `ivana orleansk* francusk*` |
| vlastito ime | Sv. Ivan Nepomuk (Češka) | judge daje „Sv. Venceslav (Češka)” (više pojmova) | dodati uzorak `ivan nepomu* ceska` |

### Žene u Bibliji (`zene`)

| Vrsta | Odgovor | Nalaz | Prijedlog |
|---|---|---|---|
| vlastito ime | Ana proročica | judge daje „Ana, Samuelova majka” (više pojmova) | dodati uzorak `ana prorocic*` |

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
