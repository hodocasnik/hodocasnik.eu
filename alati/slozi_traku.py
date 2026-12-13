"""Slaganje dugih slika za živu pozadinu iz PixelLab slika (alati/izvori/*.png):
  put_rim.png   traka krajolika od Rima do Kampanje: lijevi nastavak brda | Rim bez grada → Kampanja | Kampanja u petlji
  grad_rim.png  Rim s gradom (lijevi nastavak grada | rim2), poravnat s trakom (isti stupci)
  grad_rim_bez.png  isto bez grada (za masku grada)
  put_d.png     daleko: brda kod Rima → velika planina Umbrije (iza Asiza)
  put_s.png     srednji plan: Rim → Kampanja → Umbrija (brda i planina iza Asiza)
  put_b.png     bliži plan: Rim → Kampanja → brda pod Asizom i Asiz
Susjedni dijelovi se preklapaju (PixelLab pri doradi zadrži rubove slike) i spajaju se po šavu najmanje razlike, red po red."""
import numpy as np, os
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'izvori')
L = lambda f: np.array(Image.open(os.path.join(D, f)).convert('RGB'))

def sav(a, b, w=4):
    """a, b: isti komad slike iz dvije slike; vraća za svaki redak stupac od kojeg se uzima b (šav najmanje razlike, glatko po recima)"""
    H, W = a.shape[:2]; c = np.abs(a.astype(int) - b.astype(int)).sum(2).astype(float)
    c[:, :2] += 1e6; c[:, -2:] += 1e6   # šav ne smije na sam rub preklopa
    acc = c.copy(); bt = np.zeros((H, W), int)
    for y in range(1, H):
        for x in range(W):
            lo, hi = max(0, x - 1), min(W, x + 2); j = lo + int(np.argmin(acc[y - 1, lo:hi])); acc[y, x] += acc[y - 1, j]; bt[y, x] = j
    s = np.zeros(H, int); s[-1] = int(np.argmin(acc[-1]))
    for y in range(H - 1, 0, -1): s[y - 1] = bt[y, s[y]]
    return s

# obris kopna (prvi redak ispod neba i oblaka) po stupcima, za slike dorađene u PixelLabu
def nebo_boja(a, samo_oblaci=False):
    a = a.astype(int); z = a.sum(2); R, G, B = a[..., 0], a[..., 1], a[..., 2]
    if samo_oblaci: return (z >= 600) | ((z >= 540) & (np.abs(B - R) < 30))
    return (z >= 600) | ((z >= 550) & (B - R >= 60)) | ((B - G >= 30) & (B - R >= 80))
def obris(a, y0=100, y1=260, samo_oblaci=False):
    sk = nebo_boja(a, samo_oblaci); t = np.full(a.shape[1], y1)
    for c in range(a.shape[1]):
        col = ~sk[y0:y1, c]
        for r in range(len(col) - 3):
            if col[r] and col[r + 1] and col[r + 2]: t[c] = y0 + r; break
    return t

def spoji(lijevo, desno, pomak, x0, x1):
    """lijevo: slika; desno: slika čiji stupac 0 pada na stupac 'pomak' lijeve; preklop se reže između stupaca x0..x1 lijeve"""
    s = sav(lijevo[:, x0:x1], desno[:, x0 - pomak:x1 - pomak]) + x0
    W = pomak + desno.shape[1]; H = lijevo.shape[0]; out = np.zeros((H, W, 3), np.uint8)
    for y in range(H): out[y, :s[y]] = lijevo[y, :s[y]]; out[y, s[y]:] = desno[y, s[y] - pomak:]
    return out

def zakrpa(im, z, y0, x0, rub=40):
    """Ulijepi dorađeni komad z (isti izrez slike im s gornjim lijevim kutom y0, x0) u im; s lijeve i desne strane
    prijelaz ide po šavu najmanje razlike unutar 'rub' stupaca, gore i dolje unutar 'rub' redaka (gore samo ako komad ne
    počinje na vrhu slike)."""
    h, w = z.shape[:2]; o = im[y0:y0 + h, x0:x0 + w]
    m = np.ones((h, w), bool)                                     # True = uzmi dorađeni komad
    s = sav(o[:, :rub], z[:, :rub]);            m[np.arange(w)[None, :] < s[:, None]] = False
    s = sav(z[:, w - rub:], o[:, w - rub:]) + w - rub; m[np.arange(w)[None, :] >= s[:, None]] = False
    if y0 > 0: s = sav(o[:rub].transpose(1, 0, 2), z[:rub].transpose(1, 0, 2)); m[np.arange(h)[:, None] < s[None, :]] = False
    s = sav(z[h - rub:].transpose(1, 0, 2), o[h - rub:].transpose(1, 0, 2)) + h - rub; m[np.arange(h)[:, None] >= s[None, :]] = False
    im = im.copy(); im[y0:y0 + h, x0:x0 + w][m] = z[m]; return im

def zadar_dorada():
    """Zadar: vjerniji sv. Donat (okrugla rotonda od sivog vapnenca s višim središnjim valjkom, ulomci rimskog foruma oko
    nje; izrez redci 60-316, stupci 300-556, dorađen u PixelLabu)"""
    return zakrpa(L('zadar_31.png'), L('zakrpa_zadar_rotonda.png'), 60, 300, rub=40)

def split_dorada():
    """Split: dorađena katedrala sv. Duje (izrez redci 24-280, stupci 390-646: zvono, stupovi oko osmerokutne katedrale,
    Peristil, arkade na zidu palače, zastavice za blagdan; izrez redci 20-196, stupci 456-576: prolaz u podnožju zvonika),
    zatim cijela slika izoštrena u PixelLabu (prozori sa škurama, crijep, kamen, oštrije gorje): izvori/split_31o.png.
    Šaljivu zastavu na zvoniku crta igra (scena.js, ZASTAVE), jer se vijori."""
    return L('split_31o.png')

if __name__ == '__main__' and not (os.environ.get('TRAKA2') or os.environ.get('TRAKA3')):   # TRAKA2=1 ili TRAKA3=1: složi samo tu traku
    EB, JB, KP, EC, R2, RP = (L(f) for f in ('ext_brda.png', 'spoj_rim_kamp.png', 'kamp_petlja.png', 'ext_grad.png', 'rim2.png', 'rim_pozadina.png'))
    S = spoji(EB, JB, 344, 404, 470)               # lijevi nastavak (desna polovina mu = početak slike bez grada)
    S = spoji(S, KP, 688, 944, 1030)   # spoj Rim-Kampanja završava lijevom polovinom petlje Kampanje (preklop), dalje cijela petlja
    S = np.hstack([S, KP])                          # petlja se sama nastavlja
    A = spoji(EC, R2, 344, 380, 440)
    B = spoji(EB, RP, 344, 404, 470)
    # sredina dalje od Kampanje: spoj Kampanja → Umbrija (stupac 0 spoja = stupac 540 trake), pa Umbrija iz slike Asiza bez grada
    # (njezin stupac 0 = stupac 653 trake: Asiz je na km 52, os slike 210, sredina ide 6 piksela po km)
    JS, AB = L('spoj_s_kamp_umb.png'), L('asiz_bez.png')
    M = spoji(S[:, :1100], JS, 540, 560, 620)
    M = spoji(M, AB, 653, 1140, 1226)
    # srednji plan: makni brdski gradić koji je stajao tik uz Asiz (izgledao je kao druga kopija Asiza);
    # zakrpa je izrez trake (redci 60-316, stupci 700-956) dorađen u PixelLabu
    M = zakrpa(M, L('zakrpa_s_gradic.png')[84:172, 50:240], 60 + 84, 700 + 50, rub=12)
    # dalje od Asiza srednji plan nisu zelena brda (lebdjela bi iznad plavih gorja doline pod La Vernom), nego ista plava
    # gorja: spoj umbrijskih brda s gorjem (stupac 0 spoja = stupac 421 trake), pa gorje zrcalno nastavljeno do Loreta
    JS2 = L('spoj_s_umb_doline.png')
    M = spoji(M, JS2, 421, 450, 640)
    G = JS2[:, 380:570]; M = np.hstack([M[:, :421 + 570], G[:, ::-1], G, G[:, ::-1], G, G[:, ::-1], G])
    # bliži plan dalje od Kampanje: spoj Kampanja → brda pod Asizom (stupac 0 spoja = stupac 1013 trake), pa slika Asiza
    # (njezin stupac 0 = stupac 1277 trake: km 52, os slike 210, bliži plan ide 18 piksela po km)
    JB2, AS = L('spoj_b_kamp_asiz.png'), L('asiz.png')
    N = spoji(S[:, :1100], JB2, 1013, 1020, 1080)
    N = spoji(N, AS, 1277, 1613, 1699)
    # bliži plan: jasnije ovce i rub ceste (izrez trake, redci 128-384, stupci 1100-1356, dorađen u PixelLabu)
    N = zakrpa(N, L('zakrpa_b_ovce.png'), 128, 1100, rub=40)
    # dalje od Asiza: spoj Asiz → La Verna (stupac 0 spoja = stupac 344 slike Asiza), slika La Verne (cesta spuštena na
    # redak trake), spoj La Verna → Loreto i slika Loreta. Postaje stoje cijele jedna do druge, pa se na putu vidi svaka slika
    N = spoji(N, L('spoj_b_asiz_laverna.png'), 1277 + 344, 1660, 1820)
    N = spoji(N, L('laverna_31.png'), 1965, 2100, 2250)
    N = spoji(N, L('spoj_b_laverna_loreto.png'), 1965 + 344, 2350, 2500)
    N = spoji(N, L('loreto.png'), 2653, 2810, 2960)
    # Loreto → Brezje: jadranska ravnica, vinogradi i selo sa zvonikom, brežuljci, smrekova šuma (stupac 0 spoja = stupac
    # 568 slike Loreta), pa Brezje (cesta spuštena na redak trake)
    N = spoji(N, L('spoj_b_loreto_brezje.png'), 2653 + 568, 3231, 3311)
    N = spoji(N, L('brezje_31.png'), 2653 + 568 + 568, 3816, 3901)
    # Brezje → Rijeka: alpske livade, kraška visoravan sa suhozidima i kamenim selom, spust prema Kvarneru (stupac 0
    # spoja = stupac 568 slike Brezja), pa Rijeka s Trsatom (cesta podignuta na redak trake)
    N = spoji(N, L('spoj_b_brezje_rijeka.png'), 3789 + 568, 4367, 4447)
    N = spoji(N, L('rijeka_31b.png'), 3789 + 568 + 568, 4957, 5037)   # Rijeka s Trsatskom gradinom, Gospom Trsatskom, katedralom sv. Vida i širim morem
    # Rijeka → Zadar uz obalu: otvoreno more s otocima, primorski gradić s tvrđavom, Velebit, krš s borovima i maslinama
    # (stupac 0 spoja = stupac 568 slike Rijeke), pa Zadar (cesta na retku trake)
    N = spoji(N, L('spoj_b_rijeka_zadar.png'), 4925 + 568, 5503, 5583)
    N = spoji(N, zadar_dorada(), 4925 + 568 + 568, 6093, 6173)
    # Zadar → Split uz dalmatinsku obalu: maslinici i vinogradi na terasama sa suhozidima, kameni ribarski gradić sa
    # zvonikom i lučicom, čempresi i borovi, zelena brda prema Splitu (stupac 0 spoja = stupac 568 slike Zadra), pa Split
    N = spoji(N, L('spoj_b_zadar_split.png'), 6061 + 568, 6639, 6719)
    N = spoji(N, split_dorada(), 6061 + 568 + 568, 7229, 7309)
    # Split → Dubrovnik: Biokovo nad Makarskim primorjem, ribarsko selo sa zvonikom i plažom, otoci, Stonske zidine na
    # brdu, maslinici (stupac 0 spoja = stupac 568 slike Splita), pa Dubrovnik (cesta podignuta na redak trake)
    N = spoji(N, L('spoj_b_split_dubrovnik.png'), 7197 + 568, 7775, 7855)
    N = spoji(N, L('dubrovnik_31.png'), 7197 + 568 + 568, 8365, 8445)
    # Dubrovnik → Kotor: Konavle s vinogradima i selom, Cavtat na poluotoku, ulaz u Boku kotorsku pod strmim planinama,
    # Perast sa zvonikom i otočići Gospa od Škrpjela i sv. Juraj (stupac 0 spoja = stupac 568 slike Dubrovnika), pa Kotor
    N = spoji(N, L('spoj_b_dubrovnik_kotor.png'), 8333 + 568, 8911, 8991)
    N = spoji(N, L('kotor_31o.png'), 8333 + 568 + 568, 9501, 9581)   # Kotor izoštren u PixelLabu (zvona u tornjevima, kamen, škure, crijep)
    # Kotor → Drač: crnogorska obala pod planinama, Budva na poluotoku, Sveti Stefan, masline, Ulcinj na stijeni s minaretom,
    # pa albanska ravnica s rijekom i kamenim mostom (stupac 0 spoja = stupac 568 slike Kotora), pa Drač (cesta na retku trake)
    N = spoji(N, L('spoj_b_kotor_drac.png'), 9469 + 568, 10047, 10127)
    N = spoji(N, L('drac_31o.png'), 9469 + 568 + 568, 10637, 10717)   # Drač izoštren i dorađen u PixelLabu
    # Drač → Ohrid: albanski brežuljci s maslinama i selima, rimska Via Egnatia s kamenim lučnim mostom preko rijeke, gorje s
    # borovima i stijenama, pastirska koliba i ovce (stupac 0 spoja = stupac 568 slike Drača), pa Ohrid (cesta podignuta na redak trake)
    N = spoji(N, L('spoj_b_drac_ohrid.png'), 10605 + 568, 11183, 11263)
    N = spoji(N, L('ohrid_31o.png'), 10605 + 568 + 568, 11773, 11853)   # Ohrid izoštren i dorađen u PixelLabu
    # Ohrid → Solun: prijevoj s bukovom šumom, manastir s crkvicom od opeke, makedonska ravnica s vinogradima, suncokretom i
    # makom, Vardar s topolama, ruševine Pele, Solunski zaljev s Olimpom (stupac 0 spoja = stupac 568 slike Ohrida), pa Solun
    N = spoji(N, L('spoj_b_ohrid_solun.png'), 11741 + 568, 12319, 12399)
    N = spoji(N, L('solun_31o.png'), 11741 + 568 + 568, 12909, 12989)   # Solun izoštren i dorađen u PixelLabu
    # Solun → Carigrad (204 km): između postaja stoje tri krajolika koje igra već ima kao ravne slike (grčka obala km 510,
    # Trakija km 562, istočna Trakija km 620), svaki sa svojim spojem, da pozadina na dugom putu ne putuje sporije nego drugdje.
    # Solun → obala: brda s maslinama, Strimon s kamenim lavom iz Amfipolisa, ruševine Filipa s kazalištem, bazilikom i
    # krstionicom uz potok, borova brda do tirkiznog mora
    N = spoji(N, L('spoj_b_solun_grcka2.png'), 12877 + 568, 13455, 13535)
    N = spoji(N, L('grcka2_31o.png'), 12877 + 568 + 568, 14045, 14125)   # izoštreno u PixelLabu
    # obala → Trakija: dolina Nestosa s kamenim mostom i platanama, duhan na sušilima, kola s magarcem, selo sa zvonikom i rodom
    N = spoji(N, L('spoj_b_grcka2_grcka.png'), 14013 + 568, 14591, 14671)
    N = spoji(N, L('grcka_31o.png'), 14013 + 568 + 568, 15181, 15261)   # ravna slika podignuta 16 redaka (cesta na retku trake), izoštrena
    # Trakija → istočna Trakija: Evros s vrbama i dugim kamenim mostom, pastir i ovce, bizantska utvrda, zlatna polja
    N = spoji(N, L('spoj_b_grcka_anatolija.png'), 15149 + 568, 15727, 15807)
    N = spoji(N, L('anatolija_31o.png'), 15149 + 568 + 568, 16317, 16397)   # izoštreno
    # istočna Trakija → Carigrad: polja i vinogradi, Mramorno more s ribarskim selom, Teodozijeve zidine sa Zlatnim vratima
    N = spoji(N, L('spoj_b_anatolija_carigrad.png'), 16285 + 568, 16863, 16943)
    N = spoji(N, L('carigrad_31o.png'), 16285 + 568 + 568, 17453, 17533)   # izoštreno
    # krošnja velike platane kod Carigrada dirala je gornji rub slike (na visokim ekranima ravno odrezana); zakrpa iz PixelLaba
    # (redci 0-128, stupci 17260-17788) zaobljuje joj vrh s nebom iznad
    N = zakrpa(N, L('zakrpa_b_carigrad_krosnja.png'), 0, 17260, rub=40)
    N = N.copy(); N[0:13, 17780:17800] = N[0:13, 17805:17806]   # komadić lišća desno od zakrpe (na samom vrhu) postaje nebo
    # iza Carigrada još i spoj prema Nikeji, isto kao u drugoj traci, pa se iza Carigrada iz jedne trake u drugu prelazi bez pretapanja
    N = spoji(N, L('spoj_b_carigrad_nikeja_o.png'), 17989, 17999, 18079)
    # na spoju Kotora i obale tamni vrh je bio odsječen okomito; zakrpa (redci 0-256, stupci 9940-10196, dorađena u PixelLabu)
    # spušta mu desnu padinu u nebo
    N = zakrpa(N, L('zakrpa_b_kotor_vrh.png'), 0, 9940, rub=40)
    # daleko: do brda kod Rima kao Rim, spoj prema velikoj planini Umbrije (stupac 0 spoja = 300), pa planina iz slike Asiza
    # bez grada (njezin stupac 0 = stupac 416 trake: km 52, os 210, daleko ide 1,44 piksela po km)
    JD = L('spoj_d_brda_umb.png')
    DA = spoji(S[:, :400], JD, 300, 310, 380)
    DA = spoji(DA, AB, 416, 900, 986)
    # desno od vrha velike planine padina se strmo spušta u niske brežuljke, da iza Loreta (more) i Brezja (Alpe) ne
    # stoji umbrijska planina; zakrpa je izrez (redci 0-256, stupci 848-1104) dorađen u PixelLabu, šav samo slijeva
    Z = L('zakrpa_d_planina.png'); o = DA[:256, 848:1104]; sl = sav(o[:, :40], Z[:, :40])
    m = np.arange(256)[None, :] >= sl[:, None]; DA = DA.copy(); DA[:256, 848:1104][m] = Z[m]
    # živi ljudi i životinje uz put (zakrpe 256x256 dorađene u PixelLabu, redci 100-356; iznad obzora ostaje izvorno nebo):
    # žetva pod Asizom, berba grožđa, pastir na Krasu, ribar i rode kod ruševina u
    # Grčkoj, ratari i kola u Trakiji, seljaci sa sijenom i magarac kod turskog sela
    for f, x in [('zakrpa_zivo_a1500.png', 1500), ('zakrpa_zivo_a3000.png', 3000), ('zakrpa_zivo_a4500.png', 4500),
                 ('zakrpa_zivo_a13700.png', 13700), ('zakrpa_zivo_a15600.png', 15600), ('zakrpa_zivo_a16200.png', 16200)]:
        N = zakrpa(N, L(f), 100, x, rub=40)
    # Asiz veći i bliži, da se istakne (izrez trake, stupci 1290-1978, dorađen u PixelLabu): bazilika sv. Franje sa Sacro
    # Conventom i zvonikom, grad na padini Subasija, bazilika sv. Klare i tvrđava Rocca Maggiore na vrhu; žetva pod gradom ostaje
    N = zakrpa(N, L('asiz_veci.png'), 0, 1290, rub=60)
    # daleko od Kampanje do Asiza: umjesto ravne tirkizne plohe s okomitim rubom široki zaobljeni Subasio s izmaglicom
    # (izrez stupci 416-1104 dorađen u PixelLabu), šav samo slijeva
    Z = L('asiz_d_nova.png').copy(); o = DA[:, 416:1104]
    # lijevo podnožje planine se blago spušta do obzora starih brda (redak 182), umjesto da planina počne okomitim rubom;
    # iznad obrisa je samo nebo (boja vrha slike), pa ga alat za slojeve cijelog makne
    t = obris(Z); top = Z[0].copy()
    for c in range(688):
        a_ = max(int(t[c]), int(round(182 - c * .3))) if c < 140 else int(t[c]); Z[:a_, c] = top[c]
    sl = sav(o[:, :70], Z[:, :70]); sl[:200] = 0   # iznad obzora odmah nova slika, ispod šav
    m = np.arange(688)[None, :] >= sl[:, None]; DA = DA.copy(); DA[:, 416:1104][m] = Z[m]
    # sredina od Rima do Loreta: četiri slike dorađene u PixelLabu (stupci 0, 481, 962, 1443) umjesto spojenih brda s okomitim
    # šavovima i zrcaljenih gorja; susjedne se spajaju po šavu najmanje razlike u preklopu
    M = L('asiz_s0_nova.png')
    for xs, f in [(481, 'asiz_s1_nova.png'), (962, 'asiz_s2_nova.png'), (1443, 'asiz_s3_nova.png')]:
        M = spoji(M, L(f), xs, xs + 20, xs + 187)
    out = [('put_rim', S), ('put_d', DA), ('put_s', M), ('put_b', N), ('grad_rim', A), ('grad_rim_bez', B)]
    for n, im in out:
        Image.fromarray(im).save(os.path.join(D, n + '.png')); print(n, im.shape)

# ===== druga traka: Carigrad → Mira (put2_b.png) =====
# Počinje komadom prve trake (spoj prema Carigradu i Carigrad, stupci 16853-18108 trake put_b), pa se na Carigradu prva
# traka pretapa u ravnu sliku, a ova se iz nje pretapa u živu traku. Između postaja stoje krajolici koje igra ima kao ravne
# slike (anatolija km 745 i 880, anatolija2 km 792 i 922), svaki sa svojim spojem iz PixelLaba.
TRAKA2 = [('spoj_b_carigrad_nikeja_o.png', 'nikeja_31o.png'), ('spoj_b_nikeja_anatolija.png', 'anatolija_31o.png'),
          ('spoj_b_anatolija_anatolija2.png', 'anatolija2_31o.png'), ('spoj_b_anatolija2_efez_o.png', 'efez_31o.png'),
          ('spoj_b_efez_anatolija.png', 'anatolija_31o.png'), ('spoj_b_anatolija_anatolija2_lik.png', 'anatolija2_31o.png'),
          ('spoj_b_anatolija2_mira_o.png', 'mira_31o.png'),
          # morem do Jafe: luka Andriake i Pavlov brod, Pafos na Cipru, ribarska luka Pafosa i brod prema Svetoj Zemlji
          # (pafos_31q = pafos_31o sa zakrpama: crkva i mozaici (96, 420), lučka utvrda s ribarima (110, 92))
          ('spoj_b_mira_pafos.png', 'pafos_31q.png'), ('spoj_b_pafos_jafa.png', 'jafa_31o.png')]   # postaje i krajolici izoštreni u PixelLabu
def traka2():
    if not all(os.path.exists(os.path.join(D, a)) for a, _ in TRAKA2): print('put2_b: spojevi još nisu naslikani'); return
    N = L('put_b.png')[:, 16853:]; x = 568   # stupac 0 Carigrada
    for sp, sl in TRAKA2:
        N = spoji(N, L(sp), x + 568, x + 568 + 10, x + 568 + 90); x += 1136
        N = spoji(N, L(sl), x, x + 32, x + 112)
    # živi ljudi i životinje uz put: žetva i karavana deva pod akvaduktom, drvosječa i jelen na rijeci, oranje s volovima i pčelar
    for f, xz in [('zakrpa_zivo_b3300.png', 3300), ('zakrpa_zivo_b5700.png', 5700), ('zakrpa_zivo_b6600.png', 6600)]:
        N = zakrpa(N, L(f), 100, xz, rub=40)
    # iza Jafe još i spoj prema naranačama, isto kao na početku treće trake, pa se na Jafi iz jedne u drugu prelazi bez pretapanja
    N = spoji(N, L('spoj_b_jafa_svetazemlja_o.png'), x + 568, x + 568 + 10, x + 568 + 90)
    Image.fromarray(N).save(os.path.join(D, 'put2_b.png')); print('put2_b', N.shape)

if __name__ == '__main__' and os.environ.get('TRAKA2'): traka2()

# ===== treća traka: Jafa → Jeruzalem (put3_b.png) =====
# Nakon mora (Mira → Pafos → Jafa ide ravnim slikama) traka počinje Jafom; igra se na Jafi iz ravne slike pretapa u traku.
# Svaka slika stoji 568 stupaca desno od prethodne (preklop od 120 stupaca, spoj po šavu najmanje razlike):
#   Jafa | nasadi naranči, Ramla, Emaus | judejska brda | Betlehem (pastiri, anđeo, zvijezda, špilja s jaslama) |
#   Lavlja vrata, Betezda, sv. Ana, početak Križnog puta (postaje I–V, Ecce Homo) | tržnica, postaje VI–IX, Veronika |
#   Sveti grob, postaje X–XIV, Golgota s tri križa | Jeruzalem s praznim grobom (cilj) | Getsemani i Dominus Flevit
TRAKA3 = ['jafa_31o.png', 'spoj_b_jafa_svetazemlja_o.png', 'svetazemlja_31o.png', 'spoj_b_judeja_a.png', 'jeruzalem_a_31.png',
          'jeruzalem_b_31.png', 'jeruzalem_c_31.png', 'jeruzalem_31oo.png', 'spoj_b_jeruzalem_maslinska.png']
def traka3():
    if not all(os.path.exists(os.path.join(D, a)) for a in TRAKA3): print('put3_b: neke slike još nisu naslikane'); return
    N = L(TRAKA3[0])
    for k, f in enumerate(TRAKA3[1:], 1):
        x = 568 * k; N = spoji(N, L(f), x, x + 10, x + 90)
    # kraj hodočašća: zajednica koja slavi dolazak (zakrpe 256×256 dorađene u PixelLabu, redci 90-346):
    # mnoštvo s palmama i djeca u kolu pred zidinama, doček na vratima sa zastavama, gozba pod maslinama, ophod s križem
    N = zakrpa(N, L('zakrpa_zivo_c1300.png'), 100, 1300, rub=40)   # pastiri vode ovce u tor, hodočasnička obitelj s magarcem
    for f, y, x in [('zakrpa_jer_zajednica_a.png', 90, 4280), ('zakrpa_jer_zajednica_vrata.png', 90, 4024),
                    ('zakrpa_jer_zajednica_gozba.png', 90, 4652), ('zakrpa_jer_zajednica_ophod.png', 90, 4908)]:
        N = zakrpa(N, L(f), y, x, rub=40)
    Image.fromarray(N).save(os.path.join(D, 'put3_b.png')); print('put3_b', N.shape)

if __name__ == '__main__' and os.environ.get('TRAKA3'): traka3()
