"""Motori iz ormara iz PixelLaba (18. 12. 2026.): slojevi i mjere za scena.js (PLM.moto).

Ulaz: alati/izvori/vozila/moto_<ime>.png su prazni motori iz PixelLab galerije (300x224, bočno, gledaju udesno; prompt
„Strict side profile facing right of one EMPTY …”, crtež motora iz koda kao predložak). Isus i naslikani hodočasnik
dolaze s početnog sportskog motora (vozila/motor_isus.webp i motor_oba.webp, isto PixelLab): Isus je razlika
motor_isus − motor_prazno, a dječak razlika motor_oba − motor_isus.

Za svaki motor: najprije se produži (produzi: dio između stražnjeg kotača i spremnika razvuče se za d piksela), da
iza Isusa bude sjedalo za hodočasnika. Isus sjedne na sjedalo tamo gdje mu ruka (dužina kao na sportskom) dohvati ručku
(rucka) i blago se nagne naprijed ili natrag (okret oko točke sjedala, RotSprite: 4x nadkupljanje, najčešća boja).
Dječak sjedne DECKO_DX iza Isusa, na vrh sjedala ondje. Na igri je hodočasnik lik iz ormara (jah.o se pomakne isto kao
dječak); naslikani dječak je samo u sloju oba (dok lik nije složen).

Kotači: dijelovi kotača koji se vrte idu u svoj sloj (kotaci), a iz ostalih slojeva se izrežu:
- zbice: tanke žbice (otvaranje 3x3 ostavi sve deblje od 2 px: vilica, krak, ispuh, disk i glavčina stoje),
- boja: dijelovi u boji (lijevani naplatak) i sitni dijelovi između njih; veliki drugi dijelovi stoje,
- obruc: cijeli prsten između rh i r, osim tamnih dijelova koji ulaze iznutra (krak koji drži kotač bez glavčine).
Dijelovi kotača koje pokriva nešto što stoji (vilica, krak) popune se istim kotačem zakrenutim za simetriju (sim),
da u vrtnji ne bude rupa. Kad motor stoji, sloj kotača crta se nezakrenut i slika je ista kao izvorna.

python3 alati/motori_pixellab.py [--izvor alati/izvori/vozila] [--izlaz vozila] [--pregled mapa]
"""
import argparse, json, math, os
import numpy as np
from PIL import Image
from scipy import ndimage

# početni sportski motor (PLV.moto u scena.js): točka sjedala ispod Isusa, ručka, vrh suvozačkog sjedala
S_SP, G_SP, P_SP_Y = (110.0, 160.0), (206.0, 137.0), 141.0
SPORT = dict(G=273, hipP=[75, 151], hipJ=[123, 163], glavaJ=[150, 24], jah=dict(a='mag', b=0, s=1.04, o=[-64, -24], dalje=True), rs=6.8, vel=.34)
PAD = 110   # prostor iznad motora za likove (prije obrezivanja)
SIM_ZB = (90, 180, 270)
zlato = lambda r, g, b: (r > 95) & (g > 60) & (b < 110) & (r - b > 35)
jantar = lambda r, g, b: (r > 150) & (g > 70) & (b < 110) & (r - b > 60)
# kotači: (cx, cy) iz kružnice kroz donji rub gume, r i rh u pikselima izvorne slike
ZB = lambda cx, cy: dict(c=(cx, cy), r=36, rh=7, nacin='zbice')
# lak: koji se pikseli prebojavaju bojom iz ormara (h ton 0-360, l svjetlina, k kroma), izvan kotača (r < 41 od središta)
LAK = {
    'cruiser': lambda h, l, k: (k > .07) & ((h > 300) | (h < 20)) & (l > .04),
    'klasik': lambda h, l, k: (k > .08) & (h > 90) & (h < 175) & (l > .04),
    'kros': lambda h, l, k: (k > .22) & (h > 30) & (h < 68) & (l > .2),
    'enduro': lambda h, l, k: (k > .12) & (h > 160) & (h < 205) & (l > .1),
    'trkaci': lambda h, l, k: (k > .2) & (h > 28) & (h < 58) & (l > .22),   # zlatni ukrasi; bijela oplata ostaje
    'elektro': lambda h, l, k: (k < .14) & (l > .55),                       # bijela oplata; jantarna crta ostaje
}
# produzi: (x0, x1, d) stupci izvora između x0 (odmah ispred stražnjeg kotača) i x1 (prednji kraj sjedala) razvuku se za d
# piksela: sjedalo, bočni poklopac, okvir i ispuh postanu dulji, pa hodočasnik ima svoje sjedalo iza Isusa
MODELI = {
    'cruiser': dict(produzi=(100, 138, 34), rucka=(170, 55), kotaci=[ZB(55.3, 150.7), ZB(250.8, 149.5)]),
    'klasik': dict(produzi=(100, 132, 34), rucka=(178, 48), kotaci=[ZB(54.9, 150.4), ZB(249.8, 152.1)]),
    'kros': dict(produzi=(100, 145, 30), rucka=(176, 36), kotaci=[ZB(54.1, 151.4), ZB(249.5, 152.2)]),
    'enduro': dict(produzi=(100, 140, 32), rucka=(182, 46), kotaci=[ZB(53.9, 151.1), ZB(250.0, 150.6)]),
    'trkaci': dict(produzi=(100, 130, 34), rucka=(208, 70), kotaci=[
        dict(c=(54.0, 149.5), r=33, rh=21, nacin='boja', boja=zlato, sim=(30, 60, 90, 120, 150, 180)),
        dict(c=(249.0, 151.1), r=33, rh=21, nacin='boja', boja=zlato, sim=(30, 60, 90, 120, 150, 180),
             stoji=[((249, 151), (226, 104), 11)])]),   # zlatna vilica
    'elektro': dict(produzi=(100, 135, 34), rucka=(186, 58), kotaci=[
        dict(c=(53.0, 148.6), r=40, rh=22, nacin='obruc', boja=jantar), dict(c=(249.5, 149.4), r=40, rh=22, nacin='obruc', boja=jantar)]),
}
RUKA = math.dist(S_SP, G_SP)   # od sjedala do ručke na sportskom (Isusova ruka)
DECKO_DX = -50                 # dječak sjedi toliko iza Isusa (kao na sportskom)


def razvuci(m, x0, x1, d):
    """stupci iza x0 ostaju, ispred x1 se pomaknu za d udesno, a između se jednoliko razvuku (najbliži stupac)"""
    H, W = m.shape[:2]; out = np.zeros((H, W + d, 4), np.uint8)
    for X in range(W + d):
        x = X - d if X - d >= x1 else X if X < x0 else x0 + (X - x0) * (x1 - x0) / (x1 + d - x0)
        out[:, X] = m[:, int(math.floor(x))]
    return out


def tocka(p, x0, x1, d):
    x, y = p
    return (x + d if x >= x1 else x if x < x0 else x0 + (x - x0) * (x1 + d - x0) / (x1 - x0), y)


def vrh(motor, x, y0, y1):
    """najviši neprozirni piksel stupca x između redova y0 i y1 (gornji rub sjedala)"""
    ys = np.nonzero(motor[y0:y1, int(x), 3])[0]
    return y0 + ys.min() if len(ys) else y1


def ucitaj(p):
    return np.array(Image.open(p).convert('RGBA'))


def razlika(a, b, prag=6):
    return np.abs(a.astype(int) - b.astype(int)).sum(2) >= prag


def preko(a, b):
    o = a.copy(); m = b[..., 3] > 0; o[m] = b[m]; return o


def rotsprite(L, pivot, kut, cilj, H, W, k=4):
    """L okrenut za kut (stupnjeva, + je natrag: šake gore) oko pivot i postavljen tako da pivot dođe u cilj"""
    th = math.radians(kut); c, s = math.cos(th), math.sin(th)
    ys, xs = np.mgrid[0:H * k, 0:W * k]; dx = (xs + .5) / k - cilj[0]; dy = (ys + .5) / k - cilj[1]
    sx = np.floor(c * dx - s * dy + pivot[0]).astype(int); sy = np.floor(s * dx + c * dy + pivot[1]).astype(int)
    ok = (sx >= 0) & (sy >= 0) & (sx < L.shape[1]) & (sy < L.shape[0])
    u = np.zeros((H * k, W * k, 4), np.uint8); u[ok] = L[sy[ok], sx[ok]]
    u = u.reshape(H, k, W, k, 4).transpose(0, 2, 1, 3, 4).reshape(H, W, k * k, 4)
    op = u[..., 3] > 0; n = op.sum(2); out = np.zeros((H, W, 4), np.uint8)
    for y, x in zip(*np.nonzero(n * 2 > k * k)):
        cs = u[y, x][op[y, x]][:, :3].astype(int); kl = (cs[:, 0] << 16) | (cs[:, 1] << 8) | cs[:, 2]
        v, m = np.unique(kl, return_counts=True); q = v[m.argmax()]
        out[y, x] = [(q >> 16) & 255, (q >> 8) & 255, q & 255, 255]
    return out


def pomak(L, d, H, W):
    out = np.zeros((H, W, 4), np.uint8); dx, dy = int(round(d[0])), int(round(d[1])); h, w = L.shape[:2]
    y0, y1 = max(0, -dy), min(h, H - dy); x0, x1 = max(0, -dx), min(w, W - dx)
    out[y0 + dy:y1 + dy, x0 + dx:x1 + dx] = L[y0:y1, x0:x1]; return out


def zakreni(L, cx, cy, kut):
    H, W = L.shape[:2]; th = math.radians(kut); c, s = math.cos(th), math.sin(th)
    ys, xs = np.mgrid[0:H, 0:W]; dx = xs + .5 - cx; dy = ys + .5 - cy
    sx = np.floor(c * dx + s * dy + cx).astype(int); sy = np.floor(-s * dx + c * dy + cy).astype(int)
    ok = (sx >= 0) & (sy >= 0) & (sx < W) & (sy < H); o = np.zeros_like(L); o[ok] = L[sy[ok], sx[ok]]; return o


def crta(H, W, p0, p1, deb):
    ys, xs = np.mgrid[0:H, 0:W]; (x0, y0), (x1, y1) = p0, p1; vx, vy = x1 - x0, y1 - y0
    t = np.clip(((xs + .5 - x0) * vx + (ys + .5 - y0) * vy) / (vx * vx + vy * vy), 0, 1)
    return np.hypot(xs + .5 - (x0 + t * vx), ys + .5 - (y0 + t * vy)) <= deb / 2


def kotac(motor, K):
    """maska piksela koji se vrte i sloj kotača (s popunjenim rupama ispod dijelova koji stoje)"""
    H, W = motor.shape[:2]; cx, cy = K['c']; ys, xs = np.mgrid[0:H, 0:W]; d = np.hypot(xs + .5 - cx, ys + .5 - cy)
    prsten = (d < K['r']) & (d >= K['rh']); op = motor[..., 3] > 0
    rgb = motor[..., :3].astype(int); stoji = np.zeros((H, W), bool)
    for p0, p1, deb in K.get('stoji', []): stoji |= crta(H, W, p0, p1, deb)
    if K['nacin'] == 'zbice':
        debelo = ndimage.binary_dilation(ndimage.binary_opening(op, structure=np.ones((3, 3))), structure=np.ones((3, 3))) & op
        M = prsten & op & ~debelo & ~stoji; rupa = prsten & (debelo | stoji)
    elif K['nacin'] == 'boja':
        b = K['boja'](rgb[..., 0], rgb[..., 1], rgb[..., 2]) & op & prsten
        ost = prsten & op & ~b; lab, n = ndimage.label(ost, structure=np.ones((3, 3)))
        vel = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
        M = (b | np.isin(lab, 1 + np.nonzero(vel <= 18)[0])) & ~stoji; rupa = prsten & op & ~M
    else:   # obruc
        b = K['boja'](rgb[..., 0], rgb[..., 1], rgb[..., 2]) & op
        ost = prsten & op & ~b; lab, n = ndimage.label(ost, structure=np.ones((3, 3)))
        unutra = np.unique(lab[(d < K['rh'] + 1.5) & (lab > 0)])
        M = prsten & op & ~np.isin(lab, unutra[unutra > 0]) & ~stoji; rupa = np.zeros_like(M)
    sloj = np.zeros_like(motor); sloj[M] = motor[M]
    for a in K.get('sim', SIM_ZB if K['nacin'] == 'zbice' else ()):
        R = zakreni(sloj, cx, cy, a); m = (R[..., 3] > 0) & rupa & (sloj[..., 3] == 0); sloj[m] = R[m]
    return M, sloj


def gradi(izvor, izlaz, pregled=None):
    vz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vozila')
    isus, prazno, oba = (ucitaj(os.path.join(vz, f'motor_{n}.webp')) for n in ('isus', 'prazno', 'oba'))
    mJ = razlika(isus, prazno); J = np.zeros_like(isus); J[mJ] = isus[mJ]
    mD = razlika(oba, isus); D = np.zeros_like(oba); D[mD] = oba[mD]
    mjere = {}
    for ime, M in MODELI.items():
        pz = M['produzi']; motor0 = razvuci(ucitaj(os.path.join(izvor, f'moto_{ime}.png')), *pz); h0, w0 = motor0.shape[:2]
        M = dict(M, rucka=tocka(M['rucka'], *pz), kotaci=[dict(K, c=tocka(K['c'], *pz), stoji=[(tocka(a, *pz), tocka(b, *pz), w) for a, b, w in K.get('stoji', [])]) for K in M['kotaci']])
        L = 30; H, W = h0 + PAD, w0 + L + 10
        motor = np.zeros((H, W, 4), np.uint8); motor[PAD:, L:L + w0] = motor0
        G = (M['rucka'][0] + L, M['rucka'][1] + PAD)
        # Isus sjedne na sjedalo tamo gdje mu ruka (kao na sportskom) dohvati ručku; dječak sjedne DECKO_DX iza njega
        gornji = lambda x: vrh(motor, x, PAD + 20, PAD + 120)
        sx = min(range(int(G[0]) - 118, int(G[0]) - 55), key=lambda x: abs(math.dist(G, (x, gornji(x))) - RUKA))
        S = (sx, gornji(sx)); decko_y = float(np.median([gornji(x) for x in range(sx + DECKO_DX - 4, sx + DECKO_DX + 5)]))
        kut = math.degrees(math.atan2(S[1] - G[1], G[0] - S[0]) - math.atan2(S_SP[1] - G_SP[1], G_SP[0] - S_SP[0]))
        Jn = rotsprite(J, S_SP, kut, S, H, W)
        th = math.radians(kut); c, s = math.cos(th), math.sin(th)
        tJ = lambda p: [S[0] + c * (p[0] - S_SP[0]) + s * (p[1] - S_SP[1]), S[1] - s * (p[0] - S_SP[0]) + c * (p[1] - S_SP[1])]
        dD = (S[0] - S_SP[0], S[1] - S_SP[1] + (decko_y - S[1]) - (P_SP_Y - S_SP[1]))
        dD = (round(dD[0]), round(dD[1])); Dn = pomak(D, dD, H, W)
        # kotači: izrezani iz motora, svoj sloj
        kot = np.zeros_like(motor); vrte = np.zeros((H, W), bool); krugovi = []
        for K in M['kotaci']:
            K = dict(K, c=(K['c'][0] + L, K['c'][1] + PAD))
            K['stoji'] = [((a[0] + L, a[1] + PAD), (b[0] + L, b[1] + PAD), w) for a, b, w in K['stoji']]
            m, sl = kotac(motor, K); vrte |= m; kot = preko(kot, sl); krugovi.append([K['c'][0], K['c'][1], K['r']])
        bez = motor.copy(); bez[vrte] = 0
        slojevi = {'prazno': bez, 'isus': preko(bez, Jn), 'oba': preko(preko(bez, Dn), Jn), 'kotaci': kot}
        rgb = motor[..., :3].astype(float) / 255; mx3, mn3 = rgb.max(2), rgb.min(2); k3 = mx3 - mn3; l3 = (mx3 + mn3) / 2
        r_, g_, b_ = rgb[..., 0], rgb[..., 1], rgb[..., 2]; dz = np.where(k3 > 0, k3, 1)
        h3 = np.where(mx3 == r_, ((g_ - b_) / dz) % 6, np.where(mx3 == g_, (b_ - r_) / dz + 2, (r_ - g_) / dz + 4)) * 60
        ys3, xs3 = np.mgrid[0:H, 0:W]; van = np.ones((H, W), bool)
        for K in M['kotaci']: van &= np.hypot(xs3 + .5 - K['c'][0] - L, ys3 + .5 - K['c'][1] - PAD) >= 41
        lak = (motor[..., 3] > 0) & ~vrte & van & LAK[ime](h3, l3, k3)
        lak = ndimage.binary_opening(lak, structure=np.ones((2, 2))) | (lak & ndimage.binary_dilation(ndimage.binary_opening(lak, structure=np.ones((2, 2)))))
        slojevi['lak'] = np.zeros_like(motor); slojevi['lak'][lak] = [255, 255, 255, 255]
        # obrezivanje: motor, Isus i dječak, 2 px ruba (kao početna vozila)
        sve = (motor[..., 3] > 0) | (Jn[..., 3] > 0) | (Dn[..., 3] > 0)
        ys, xs = np.nonzero(sve); x0, y0 = int(xs.min()) - 2, int(ys.min()) - 2; x1, y1 = int(xs.max()) + 3, int(ys.max()) + 3
        for k, a in slojevi.items():
            Image.fromarray(a[y0:y1, x0:x1]).save(os.path.join(izlaz, f'moto_{ime}_{k}.webp'), lossless=True, quality=100, method=6)
        mx, my = np.nonzero((motor[..., 3] > 0).any(0))[0], np.nonzero((motor[..., 3] > 0).any(1))[0]
        Gr = int(my.max() - y0); sx0, sx1 = int(mx.min() - x0), int(mx.max() - x0)
        T = lambda p: [round(float(p[0]) - x0, 1), round(float(p[1]) - y0, 1)]
        jo = SPORT['jah']['o']
        mjere[ime] = dict(ime=f'moto_{ime}', id=['moto', ime], vel=SPORT['vel'], w=int(x1 - x0), h=int(y1 - y0), G=Gr,
                          ax=round((sx0 + sx1) / 2, 1), span=[sx0, sx1],
                          hipP=[round(v) for v in T((SPORT['hipP'][0] + dD[0], SPORT['hipP'][1] + dD[1]))],
                          hipJ=[round(v) for v in T(tJ(SPORT['hipJ']))], glavaJ=[round(v) for v in T(tJ(SPORT['glavaJ']))],
                          rs=SPORT['rs'], dod=['kotaci'], lak='lak', kotaci=[T(k[:2]) + [k[2]] for k in krugovi],
                          jah=dict(SPORT['jah'], o=[round(jo[0] + dD[0] - x0, 1), round(jo[1] + dD[1] - y0, 1)]))
        print(f'{ime}: dulji za {pz[2]} px, sjedalo {S[0] - L, S[1] - PAD}, nagib {kut:+.1f}°, dječak {dD}, slika {x1 - x0}x{y1 - y0}')
        if pregled:
            for k, a in [('oba', slojevi['oba']), ('vrte', np.where(vrte[..., None], [255, 0, 0, 255], motor).astype(np.uint8)),
                         ('lak', np.where(lak[..., None], [255, 0, 255, 255], motor).astype(np.uint8))]:
                im = Image.fromarray(a[y0:y1, x0:x1]); bg = Image.new('RGBA', im.size, (200, 220, 235, 255)); bg.alpha_composite(im)
                bg.save(os.path.join(pregled, f'{ime}_{k}.png'))
    with open(os.path.join(izvor, 'plm_moto.json'), 'w') as f:
        json.dump(mjere, f, ensure_ascii=False, indent=1)
    return mjere


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--izvor', default='alati/izvori/vozila'); ap.add_argument('--izlaz', default='vozila'); ap.add_argument('--pregled')
    a = ap.parse_args()
    if a.pregled: os.makedirs(a.pregled, exist_ok=True)
    m = gradi(a.izvor, a.izlaz, a.pregled)
    for ime, v in m.items():
        print(f"PLM.moto.{ime} = Object.assign({{ bezOba: false }}, {json.dumps(v, ensure_ascii=False, separators=(',', ':'))});")
