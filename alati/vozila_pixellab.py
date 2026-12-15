"""Helikopteri i avioni iz ormara iz PixelLaba (15. 12. 2026.): slojevi i mjere za scena.js (PLM).

Ulaz (mapa --izvor): <ime>.png je cijela slika vozila iz PixelLab galerije (458×256 helikopteri, 528×224 avioni),
a <ime>_isus.png izrez iste slike u kojem je PixelLab (inpaint) naslikao Isusa za upravljačem (Modify current layer),
s pomakom izreza u MODELI (isus: [x, y] gornjeg lijevog kuta izreza). Jurišni helikopter u galeriji gleda ulijevo:
zrcali se (zrcalo: True) nakon što se Isus zalijepi.

Izlaz (mapa --izlaz, obično vozila/): <ime>_prazno.webp, <ime>_isus.webp i pokretni slojevi (rotor, rotor2, trap,
elisa, ispred), sve obrezano na isti okvir s 2 px ruba kao početna vozila; i plm.json s mjerama za scena.js:
w, h, G (red tla), ax/mid (stupac na kojem vozilo stoji), span, hipP/hipJ (kukovi za skok u vozilo), glavaJ (vrh
Isusove glave, za oblačić), rotori ([[sloj, stupac jarbola], …]), elisa (red glavčine), jah (prozor i mjesto za
igračev lik iz ormara: s, o, okno).

Dorade slike prije slojeva: noviProzor (veći prozor), novaVrata (veća vrata s prozorom), kokpit (veći prozori kokpita
putničkog aviona; izrez s Isusom je naslikan na novim prozorima), sjedalo i drzac (sjedalo i šipka s ručkom za hodočasnika).
isusJ: Isus iz igre (likovi/put) crta se u igri preko praznog vozila, u bočnom prozoru kabine (jahJ u plm.json). Dvokrilcu je Isus iz stražnjeg kokpita premješten u
prednji već u izrezu avion_dvokrilac_isus.png (Isus uvijek sjedi naprijed).

python3 alati/vozila_pixellab.py --izvor <mapa> --izlaz vozila/
"""
import argparse, json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import ConvexHull


def staklo(a):   # svijetlo plavo staklo
    r, g, b, al = [a[..., i].astype(int) for i in range(4)]
    return (al > 200) & (b > r + 12) & (g >= r) & ((r + g + b) / 3 > 120)


def zlato(a):   # zlatno zatamnjeno staklo (stealth, leteće krilo)
    r, g, b, al = [a[..., i].astype(int) for i in range(4)]
    return (al > 200) & (r > 170) & (g > 140) & (b < 190) & (r - b > 35) & ((r + g + b) / 3 > 150)


H = dict(vel=.58, s=.26, rs=1.6)
A = dict(vel=.55, s=.24, rs=1.95)
# prozor: pravokutnik u kojem je okno za hodočasnika iz ormara; vrsta: plavo | zlato | rupa (prozirna rupa, popuni se
# tamnom kabinom) | vrata (otvorena vrata: tamna kabina i staklo) | otvoreno (otvoreni kokpit: prozirno iznad ruba)
MODELI = {
    'heli_zeleni': dict(H, s=.4, isus=[250, 84], isusP=[312, 100, 400, 165], prozor=[256, 100, 310, 160], rotor=[(58, 62, 100, 458)]),
    # noćni i zlatni: hodočasnik sjedi na novom sjedalu u otvorenim vratima i drži se za ručku na šipki (kao na biciklu); Isus je lik iz igre
    # (likovi/put, isusJ: mjerilo, sredina glave i vrh kose, okno bočnog prozora kabine), naslikani ostaje samo kao zamjena
    'heli_nocni': dict(H, s=.36, isus=[255, 80], isusP=[330, 95, 410, 155], prozor=[276, 114, 324, 152], vrsta='rupa', rotor=[(55, 58, 80, 458)],
                       okno=[[264, 114], [326, 114], [326, 176], [264, 176]], glavaP=[286, 115],
                       sjedalo=dict(naslon=[268, 134, 275, 164], jastuk=[268, 164, 297, 168], noga=[279, 168, 287, 176],
                                    boje=[(22, 24, 33), (52, 56, 70), (78, 84, 100), (112, 120, 140)]),
                       drzac=dict(x=302, y0=141, y1=176, rucka=[297, 308]),
                       isusJ=dict(s=.36, glavaP=[349, 117], okno=[[337, 115], [357, 115], [367, 150], [337, 150]])),
    'heli_tamni': dict(H, s=.3, isus=[240, 90], isusP=[333, 108, 395, 158], noviProzor=[311, 121, 335, 156], prozorRef=[314, 122, 333, 152],
                       prozor=[311, 121, 335, 156], rotor=[(69, 72, 85, 458)]),
    'heli_sivi': dict(H, isus=[60, 90], isusP=[95, 110, 141, 155], zrcalo=True, prozor=[266, 108, 322, 145], rotor=[(64, 68, 30, 458)]),
    'heli_dvorotorni': dict(H, vel=.85, s=.3, isus=[240, 110], isusP=[326, 124, 380, 186],
                            novaVrata=dict(r=[293, 127, 329, 181], prozor=[297, 131, 325, 159], ref=[300, 140, 318, 176], prozorRef=[303, 146, 315, 157]),
                            prozor=[297, 131, 325, 159],
                            rotor=[(60, 63, 0, 250), (87, 91, 200, 458)]),
    'heli_zlatni': dict(H, s=.36, glavaP=[274, 117], okno=[[255, 116], [300, 116], [300, 177], [255, 177]],
                        sjedalo=dict(naslon=[256, 136, 263, 166], jastuk=[256, 166, 286, 170], noga=[266, 170, 274, 177],
                                     boje=[(45, 28, 15), (90, 58, 32), (125, 84, 48), (170, 120, 70)]),
                        drzac=dict(x=290, y0=143, y1=177, rucka=[285, 296]),
                        isusJ=dict(s=.36, glavaP=[324, 120], okno=[[310, 117], [330, 117], [348, 152], [310, 152]]),
                        isus=[250, 84], isusP=[305, 100, 395, 158], prozor=[250, 108, 302, 162], vrsta='vrata', rotor=[(52, 56, 60, 458)]),
    # dvokrilac: Isus (naslikan u stražnjem kokpitu) premješten je u prednji kokpit, ispod krila i iza ruba, vjetrobran
    # preko lica napola prozirno; hodočasnik sjedi u stražnjem otvorenom kokpitu
    'avion_dvokrilac': dict(A, s=.44, glavaP=[273, 60], isus=[230, 20], isusP=[308, 50, 362, 99], prozor=[246, 44, 306, 99], vrsta='otvoreno',
                            elisa=dict(r=[462, 25, 481, 157], bez=[466, 86, 487, 104], red=95)),
    'avion_akrobat': dict(A, s=.33, glavaP=[274, 61], isus=[225, 10], isusP=[296, 48, 382, 94], prozor=[240, 50, 296, 92],
                          elisa=dict(r=[465, 38, 480, 165], bez=[468, 86, 501, 110], red=98)),
    'avion_hidroavion': dict(A, s=.29, glavaP=[317, 74], isus=[235, 10], isusP=[300, 52, 400, 104], prozor=[302, 70, 333, 103],   # srednji prozor, odmah iza Isusa
                             elisa=dict(r=[453, 55, 470, 162], bez=[455, 88, 483, 115], red=101)),
    # putnički: stari mali prozori kokpita zamijenjeni većima (A hodočasnik, B Isus, C vjetrobran uz nos)
    'avion_putnicki': dict(A, vel=1.1, s=.22, rs=1.95, glavaP=[439, 108], isus=[340, 60], isusP=[451, 104, 470, 129], prozor=[430, 105, 448, 128],
                           okno=[[431, 106], [447, 106], [447, 127], [431, 127]],
                           kokpit=dict(brisi=[436, 109, 496, 132], okna={
                               'A': [[432, 105], [446, 105], [448, 107], [448, 126], [446, 128], [432, 128], [430, 126], [430, 107]],
                               'B': [[453, 105], [457, 105], [469, 113.75], [469, 128], [453, 128], [451, 126], [451, 107]],
                               'C': [[472, 116], [488, 128], [472, 128]]}),
                           trap=[[215, 178, 258, 211], [422, 176, 450, 211]]),
    'avion_retro': dict(A, s=.28, glavaP=[311, 70], isus=[250, 10], isusP=[332, 60, 404, 98], prozor=[283, 64, 333, 93], trap=[[222, 159, 300, 191], [415, 148, 447, 192]]),
    'avion_mlazni': dict(A, s=.27, glavaP=[311, 81], isus=[255, 30], isusP=[330, 76, 416, 116], prozor=[278, 76, 332, 104], trap=[[170, 162, 250, 198], [360, 152, 395, 198]]),
    'avion_stealth': dict(A, s=.26, glavaP=[338, 72], isus=[285, 20], isusP=[358, 58, 450, 102], prozor=[300, 58, 358, 100], vrsta='zlato',
                          trap=[[180, 148, 248, 184], [350, 146, 385, 184]]),
    'avion_krilo': dict(A, s=.27, glavaP=[306, 70], okno=[[284, 69], [300, 65], [330, 65], [334, 90], [284, 90]],
                        isus=[255, 20], isusP=[322, 58, 428, 102], prozor=[284, 58, 324, 100], vrsta='zlato', trap=[[180, 152, 225, 188], [388, 146, 415, 188]]),
}


def novi_prozor(a, r, ref, izvor=None):
    """veći prozor u stilu postojećeg: boje stakla i okvira uzimaju se iz prozora ref (pravokutnik), zaobljeni kutovi,
    tamni okvir, staklo od svijetlog prema tamnijem i dvije kose pruge odsjaja"""
    rx0, ry0, rx1, ry1 = ref; R = (a if izvor is None else izvor)[ry0:ry1, rx0:rx1]; m = staklo(R)
    lum = lambda c: c[..., :3].astype(int).sum(-1)
    G = R[m]; G = G[np.argsort(lum(G))]
    svj, sred, tam = G[int(len(G) * .6)], G[int(len(G) * .35)], G[int(len(G) * .1)]
    sjaj = (G[-1].astype(float) * .5 + np.array([255, 255, 255, 255]) * .5).astype(np.uint8)
    O = R[(R[..., 3] > 0) & ~m]; O = O[np.argsort(lum(O))]; okv = O[int(len(O) * .03)]
    x0, y0, x1, y1 = r; w, h = x1 - x0, y1 - y0; k = 3
    def unutra(x, y, u):   # zaobljeni pravokutnik uvučen za u
        xa, ya, xb, yb = u, u, w - 1 - u, h - 1 - u
        cx = min(max(x, xa + k), xb - k); cy = min(max(y, ya + k), yb - k)
        return xa <= x <= xb and ya <= y <= yb and (x - cx) ** 2 + (y - cy) ** 2 <= k * k + .5
    for y in range(h):
        for x in range(w):
            if not unutra(x, y, 0): continue
            if not unutra(x, y, 2): c = okv
            else:
                t = (y - 2) / max(1, h - 5); c = (svj * (1 - t) + sred * t).astype(np.uint8)
                if (x - y) in range(w // 3, w // 3 + 2) or (x - y) in range(w // 3 + 4, w // 3 + 5): c = sjaj
                if y >= h - 4: c = tam
            a[y0 + y, x0 + x] = c


def nova_vrata(a, r, prozor, ref, prozorRef):
    """veća vrata s velikim prozorom u stilu postojećih vrata ref: obrub, ploča, svjetliji gornji i tamniji donji rub,
    šav ispod prozora i ručka"""
    orig = a.copy(); rx0, ry0, rx1, ry1 = ref; R = a[ry0:ry1, rx0:rx1]; R = R[(R[..., 3] > 0) & ~staklo(R)]
    R = R[np.argsort(R[:, :3].astype(int).sum(-1))]
    obrub, tamna, ploca, svijetla = R[int(len(R) * .02)], R[int(len(R) * .2)], R[int(len(R) * .55)], R[int(len(R) * .9)]
    x0, y0, x1, y1 = r
    for y in range(y0, y1):
        for x in range(x0, x1):
            rub = x in (x0, x1 - 1) or y in (y0, y1 - 1)
            kut = (x in (x0, x1 - 1)) and (y in (y0, y1 - 1))
            if kut: continue
            c = obrub if rub else svijetla if (x == x0 + 1 or y == y0 + 1) else tamna if (x == x1 - 2 or y == y1 - 2) else ploca
            a[y, x] = c
    py1 = prozor[3]
    for x in range(x0 + 2, x1 - 2): a[py1 + 3, x] = obrub; a[py1 + 4, x] = svijetla   # šav ispod prozora
    hx, hy = x1 - 7, (py1 + 5 + y1) // 2
    for y in range(hy - 1, hy + 2):
        for x in range(hx - 3, hx + 3): a[y, x] = obrub if y != hy - 1 else tamna   # ručka
    novi_prozor(a, prozor, prozorRef, orig)


def novi_kokpit(a, okna, brisi):
    """veći prozori kokpita (putnički): stari mali prozori se prekriju bojom trupa ispod obrisa nosa (pravokutnik
    brisi), a okna (mnogokuti u kutovima piksela) se nacrtaju u stilu starih: svijetli okvir, tamni rub, staklo"""
    krem = np.array([253, 247, 225, 255], np.uint8); bx0, by0, bx1, by1 = brisi
    for x in range(bx0, bx1):
        col = a[:, x]; op = np.where(col[:, 3] > 0)[0]; y = op.min()
        while col[y, :3].astype(int).sum() >= 200 and y < op.min() + 1: y += 1   # rubni svijetli piksel iznad obrisa
        while col[y, :3].astype(int).sum() < 200: y += 1   # preskoči obris
        for yy in range(max(y, by0), by1):
            if np.abs(a[yy, x, :3].astype(int) - krem[:3]).sum() > 24: a[yy, x] = krem
    SVJ, OKV, SJENA, TAM, TAM2 = (217, 221, 223, 255), (204, 207, 204, 255), (170, 170, 173, 255), (53, 58, 78, 255), (35, 33, 46, 255)
    G1, G2, G3, L1, L2, BIJ = (99, 131, 159, 255), (90, 118, 146, 255), (69, 91, 119, 255), (123, 168, 188, 255), (156, 216, 231, 255), (254, 254, 253, 255)
    H, W = a.shape[:2]
    def maska(pts):
        im = Image.new('L', (W * 4, H * 4), 0); ImageDraw.Draw(im).polygon([(x * 4, y * 4) for x, y in pts], fill=255)
        return np.array(im.resize((W, H), Image.BOX)) >= 128
    M = {k: maska(v) for k, v in okna.items()}; sve = np.any(list(M.values()), axis=0)
    okvir = ndimage.binary_dilation(sve, iterations=2) & ~sve
    vanjski = okvir & ~ndimage.binary_dilation(sve, iterations=1)
    ys, xs = np.where(okvir); cy = (ys.min() + ys.max()) / 2
    for y, x in zip(ys, xs): a[y, x] = SVJ if y < cy - 4 else SJENA if (vanjski[y, x] and y > cy) else OKV
    for k, m in M.items():
        rub = m & ~ndimage.binary_erosion(m); ys, xs = np.where(m); y0, y1 = ys.min(), ys.max()
        for y, x in zip(ys, xs):
            t = (y - y0) / max(1, y1 - y0)
            if len(okna[k]) == 3:   # vjetrobran (trokut uz nos)
                c = L2 if t < .55 else L1 if t < .8 else G1
                if (x - y) % 9 == 0 and t < .5: c = BIJ
            else:
                c = G1 if t < .35 else G2 if t < .75 else G3
                d = (x + (y - y0) * .6) - xs.min()
                if 3 <= d % 14 < 5 and t < .6: c = L1
                if 5 <= d % 14 < 6 and t < .5: c = L2
            a[y, x] = c
        for y, x in zip(*np.where(rub)): a[y, x] = TAM if y < y1 - 1 else TAM2


def sjedalo(a, naslon, jastuk, noga, boje):
    """sjedalo za hodočasnika (bočno): naslon, jastuk i noga; boje: obrub, sjena, tijelo, odsjaj"""
    obrub, sjena, tijelo, odsjaj = [np.array(c + (255,), np.uint8) for c in boje]
    def blok(r, svjetlo_gore=True):
        x0, y0, x1, y1 = r
        for y in range(y0, y1):
            for x in range(x0, x1):
                rub = x in (x0, x1 - 1) or y in (y0, y1 - 1)
                if rub and (x in (x0, x1 - 1)) and (y in (y0, y1 - 1)): continue   # zaobljeni kutovi
                a[y, x] = obrub if rub else odsjaj if (y == y0 + 1 or x == x0 + 1) and svjetlo_gore else sjena if (y == y1 - 2 or x == x1 - 2) else tijelo
    blok(noga); blok(naslon); blok(jastuk)
    x0, y0, x1, y1 = naslon
    for y in range(y0 + 4, y1 - 2, 6): a[y, x0 + 2:x1 - 2] = sjena   # šavovi presvlake


def drzac(a, x, y0, y1, rucka):
    """tamnoplava šipka od poda do ruku, kao na biciklu: gore kratka vodoravna ručka (rucka: od x do x, pod šakama),
    dolje nosač na podu"""
    tam, met, sjaj, tam2 = [np.array(c, np.uint8) for c in [(10, 12, 20, 255), (28, 34, 58, 255), (62, 74, 112, 255), (6, 8, 14, 255)]]
    for y in range(y0 + 1, y1):
        a[y, x - 1] = tam; a[y, x] = sjaj; a[y, x + 1] = met; a[y, x + 2] = tam2
    r0, r1 = rucka
    a[y0 - 1, r0:r1] = tam; a[y0, r0:r1] = sjaj; a[y0 + 1, r0:r1] = met; a[y0 + 2, r0:r1] = tam2   # ručka
    a[y0 - 1:y0 + 3, r0 - 1] = tam; a[y0 - 1:y0 + 3, r1] = tam2
    for yy in (y1 - 2, y1 - 1):
        a[yy, x - 3:x + 5] = tam if yy == y1 - 1 else met

def ucitaj(p):
    return np.array(Image.open(p).convert('RGBA'))


def ljuska(m, sk=1):
    """konveksna ljuska maske (u pikselima), malo uvučena: popis točaka [x, y] u kutovima piksela"""
    if sk:
        e = ndimage.binary_erosion(m, iterations=sk)
        if e.sum() >= 3: m = e
    ys, xs = np.where(m)
    if len(xs) < 3: return None
    P = np.concatenate([np.c_[xs, ys], np.c_[xs + 1, ys], np.c_[xs, ys + 1], np.c_[xs + 1, ys + 1]])
    h = ConvexHull(P)
    return [[int(P[i, 0]), int(P[i, 1])] for i in h.vertices]


def gradi(ime, M, izvor, izlaz):
    src = ucitaj(os.path.join(izvor, ime + '.png'))
    if M.get('kokpit'): novi_kokpit(src, M['kokpit']['okna'], M['kokpit']['brisi'])   # izrez s Isusom je naslikan na novim prozorima
    isus = src.copy()
    rez = ucitaj(os.path.join(izvor, ime + '_isus.png')); x0, y0 = M['isus']
    isus[y0:y0 + rez.shape[0], x0:x0 + rez.shape[1]] = rez
    if M.get('novaVrata'):   # veća vrata s velikim prozorom (u koordinatama izvorne slike)
        v = M['novaVrata']
        for b in (src, isus): nova_vrata(b, v['r'], v['prozor'], v['ref'], v['prozorRef'])
    if M.get('noviProzor'):   # veći prozor za hodočasnika (u koordinatama izvorne slike)
        for b in (src, isus): novi_prozor(b, M['noviProzor'], M['prozorRef'])
    if M.get('sjedalo'):   # novo sjedalo i šipka za hodočasnika (preko izreza s Isusom, u obje slike)
        for b in (src, isus):
            sjedalo(b, **M['sjedalo'])
            if M.get('drzac'): drzac(b, **M['drzac'])
    if M.get('zrcalo'):
        src = src[:, ::-1].copy(); isus = isus[:, ::-1].copy()
        bx0, by0, bx1, by1 = M['isusP']; W = src.shape[1]; M = dict(M, isusP=[W - bx1, by0, W - bx0, by1])
    Hh, W = src.shape[:2]
    # ravna crta tla ispod nekih aviona (sjena piste) ne leti s avionom
    ydno = np.where((src[..., 3] > 0).any(1))[0].max()
    for y in range(ydno, ydno - 6, -1):
        row = src[y, :, 3] > 0
        if row.sum() > 120 and not (src[y - 2, :, 3] > 0)[row].mean() > .6:
            src[y, row] = 0; isus[y, row] = 0
    slojevi = {}
    # rotori: lopatice u svom sloju (bez glavčine), stupac jarbola = sredina glavčine
    rotori = []
    for k, (ya, yb, xa, xb) in enumerate(M.get('rotor', [])):
        band = np.zeros((Hh, W), bool); band[ya:yb + 1, xa:xb] = True; band &= src[..., 3] > 0
        # glavčina: neprozirni stupci u redovima tik iznad lopatica, unutar pojasa
        iznad = src[max(0, ya - 4):ya, xa:xb, 3] > 0
        cols = np.where(iznad.any(0))[0] + xa
        if len(cols):
            # najveća skupina susjednih stupaca
            g = np.split(cols, np.where(np.diff(cols) > 2)[0] + 1); g = max(g, key=len); h0, h1 = g.min() - 2, g.max() + 2
        else:
            h0 = h1 = (xa + xb) // 2
        band[:, h0:h1 + 1] = False
        L = np.zeros_like(src); L[band] = src[band]; src[band] = 0; isus[band] = 0
        n = 'rotor' if k == 0 else 'rotor%d' % (k + 1); slojevi[n] = L; rotori.append([n, (h0 + h1 + 1) / 2])
    # stajni trap: kotači i noge ispod trupa, u letu se ne crtaju
    if M.get('trap'):
        T = np.zeros_like(src)
        for xa, ya, xb, yb in M['trap']:
            T[ya:yb, xa:xb] = src[ya:yb, xa:xb]; src[ya:yb, xa:xb] = 0; isus[ya:yb, xa:xb] = 0
        slojevi['trap'] = T
    # elisa: lopatice propelera bez glavčine; u letu se skupljaju i šire oko reda glavčine
    if M.get('elisa'):
        e = M['elisa']; xa, ya, xb, yb = e['r']; ba, bb, bc, bd = e['bez']
        m = np.zeros((Hh, W), bool); m[ya:yb, xa:xb] = True; m[bb:bd, ba:bc] = False; m &= src[..., 3] > 0
        E = np.zeros_like(src); E[m] = src[m]; src[m] = 0; isus[m] = 0; slojevi['elisa'] = E
    # okno za hodočasnika iz ormara
    px0, py0, px1, py1 = M['prozor']; vr = M.get('vrsta', 'plavo')
    rect = np.zeros((Hh, W), bool); rect[py0:py1, px0:px1] = True
    if vr == 'rupa':   # prozirna rupa u trupu (prozor na drugoj strani kabine): popuni staklom kao kod pilota
        rupa = ndimage.binary_fill_holes(src[..., 3] > 0) & (src[..., 3] == 0) & rect
        G = src[staklo(src)]; G = G[np.argsort(G[:, :3].astype(int).sum(-1))]
        svj, sred, sjaj = G[int(len(G) * .6)].astype(float), G[int(len(G) * .3)].astype(float), G[-1]
        ys, xs = np.where(rupa)
        for y, x in zip(ys, xs):
            t = (y - ys.min()) / max(1, ys.max() - ys.min()); c = (svj * (1 - t) + sred * t).astype(np.uint8)
            if (x - y) % 23 in (0, 1, 5): c = sjaj
            src[y, x] = c; isus[y, x] = c
        okno = rupa
    elif vr == 'vrata':   # otvorena vrata: tamna kabina (i staklo s druge strane)
        a = src.astype(int); l = a[..., :3].mean(-1); okno = rect & (((l < 70) & (a[..., 3] > 0)) | staklo(src))
        lab, n = ndimage.label(okno); okno = lab == (1 + np.argmax(ndimage.sum(okno, lab, range(1, n + 1))))
        okno = ndimage.binary_closing(ndimage.binary_fill_holes(okno), iterations=2)
    elif vr == 'otvoreno':   # otvoreni kokpit: prozirno iznad ruba trupa
        okno = rect & (src[..., 3] == 0)
        lab, n = ndimage.label(okno); okno = lab == (1 + np.argmax(ndimage.sum(okno, lab, range(1, n + 1))))
    else:
        okno = rect & (zlato(src) if vr == 'zlato' else staklo(src))
        okno = ndimage.binary_fill_holes(ndimage.binary_closing(okno, iterations=2))
    if M.get('okno'):   # izričito okno (npr. cijela otvorena vrata kabine, da lik sjedi na sjedalu)
        pl = Image.new('L', (W, Hh), 0); ImageDraw.Draw(pl).polygon([tuple(p) for p in M['okno']], fill=255); okno = np.array(pl) > 0
    # pred hodočasnikom: sve što je neprozirno unutar okna otvorenog kokpita (upornjaci, žice, vjetrobran)
    if vr == 'otvoreno':
        hull = ljuska(okno, 0); pl = Image.new('L', (W, Hh), 0); ImageDraw.Draw(pl).polygon([tuple(p) for p in hull], fill=255); u = np.array(pl) > 0
        isp = u & (src[..., 3] > 0); I = np.zeros_like(src); I[isp] = src[isp]; slojevi['ispred'] = I
    # okvir: sve što ijedan sloj ima, + 2 px
    sve = (src[..., 3] > 0) | (isus[..., 3] > 0)
    for L in slojevi.values(): sve |= L[..., 3] > 0
    ys, xs = np.where(sve); X0, Y0, X1, Y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
    rez_ = lambda a: np.pad(a, ((2, 2), (2, 2), (0, 0)))[Y0 + 2:Y1 + 2, X0 + 2:X1 + 2]
    w, h = X1 - X0, Y1 - Y0
    def spremi(n, a): Image.fromarray(rez_(a)).save(os.path.join(izlaz, f'{ime}_{n}.webp'), 'WEBP', lossless=True, method=6)
    spremi('prazno', src); spremi('isus', isus)
    for n, L in slojevi.items(): spremi(n, L)
    # mjere u pikselima obrezane slike
    tlo = (src[..., 3] > 0) | (slojevi['trap'][..., 3] > 0 if 'trap' in slojevi else False)
    ys, xs = np.where(tlo); G = ys.max(); dno = xs[ys >= G - 3]; ax = (dno.min() + dno.max()) / 2
    razl = (np.abs(isus.astype(int) - src.astype(int)).sum(-1) > 40)
    bx0, by0, bx1, by1 = M['isusP']; razl[:by0] = False; razl[by1:] = False; razl[:, :bx0] = False; razl[:, bx1:] = False
    ry, rx = np.where(razl)
    if not len(ry): ry, rx = np.array([by0, by1]), np.array([bx0, bx1])
    glava = [int(np.median(rx[ry <= ry.min() + 3])), int(ry.min())]
    oy, ox = np.where(okno); ok = ljuska(okno, 1 if vr not in ('otvoreno',) else 0) or ljuska(okno, 0)
    s = M['s']; wcx = (ox.min() + ox.max() + 1) / 2; wtop = oy.min() + (-20 if vr == 'otvoreno' else 0) * 0
    if vr == 'otvoreno': wtop = oy.max() - 26   # glava i ramena iznad ruba
    o = [round(wcx - 118 * s + 1 - X0, 1), round(wtop - 42.3 * s - Y0, 1)]
    if M.get('glavaP'):   # sredina glave i vrh kose hodočasnika (sjedeća sličica: glava na x 120, kosa na y 53 u 256-prostoru)
        gx, gy = M['glavaP']; o = [round(gx - 120 * s - X0, 1), round(gy - 53 * s - Y0, 1)]
    D = dict(ime=ime, w=int(w), h=int(h), G=int(G - Y0), ax=round(ax - X0, 1), mid=round(ax - X0, 1), span=[2, int(w - 3)],
             vel=M['vel'], rs=M['rs'], hipP=[int(wcx - X0), int(oy.max() - Y0 - 4)], hipJ=[int((bx0 + bx1) / 2 - X0), int(by1 - Y0 - 6)],
             glavaJ=[glava[0] - int(X0), glava[1] - int(Y0)],
             jah=dict(a='voz', b=4, s=s, o=o, okno=[[int(x - X0), int(y - Y0)] for x, y in ok]))
    if M.get('isusJ'):   # Isus iz igre (likovi/put, bočno): sličica 'st', glava na x 128, kosa na y 40 u 256-prostoru
        I = M['isusJ']; si = I['s']; gx, gy = I['glavaP']
        D['jahJ'] = dict(s=si, o=[round(gx - 128 * si - X0, 1), round(gy - 40 * si - Y0, 1)], okno=[[int(x - X0), int(y - Y0)] for x, y in I['okno']])
        D['glavaJ'] = [int(gx - X0), int(gy - Y0)]
    if rotori: D['rotori'] = [[n, round(c - X0, 1)] for n, c in rotori]
    if 'elisa' in slojevi: D['elisa'] = M['elisa']['red'] - int(Y0)
    D['dod'] = list(slojevi.keys())
    return D


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--izvor', required=True); ap.add_argument('--izlaz', required=True); ap.add_argument('--samo', nargs='*')
    a = ap.parse_args(); os.makedirs(a.izlaz, exist_ok=True)
    out = {}
    for ime, M in MODELI.items():
        if a.samo and ime not in a.samo: continue
        if not os.path.exists(os.path.join(a.izvor, ime + '_isus.png')): print('nema Isusa:', ime); continue
        out[ime] = gradi(ime, M, a.izvor, a.izlaz); print(ime, {k: v for k, v in out[ime].items() if k not in ('jah',)})
    json.dump(out, open(os.path.join(a.izlaz, 'plm.json'), 'w'), ensure_ascii=False, indent=1)
