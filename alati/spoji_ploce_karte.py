"""Karta puta: podloga se reže na ploče 384x384 (korak 320, zadnja ploča poravnata s rubom) i svaka se
prenaslikava u PixelLabu (create_image_pixflux za dan, edit_image za noć, isti seed). Ovaj alat
spaja ploče (mapa/p_<red>_<stupac>.png) u jednu sliku po šavu najmanje razlike: prvo okomiti
šavovi unutar reda, zatim vodoravni između redova.
Upotreba: python3 spoji_ploce_karte.py <mapa_ploca> <izlaz.png> <sirina> <visina>
(1x karta: 1216 1080, oštra 2x karta: 2432 2160)"""
import numpy as np, sys
from PIL import Image
T, KORAK = 384, 320
D = sys.argv[1]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 1216
H = int(sys.argv[4]) if len(sys.argv) > 4 else 1080
pomaci = lambda n: sorted(set(list(range(0, n - T, KORAK)) + [n - T]))
XS, YS = pomaci(W), pomaci(H)
L = lambda j, i: np.array(Image.open(f'{D}/p_{j}_{i}.png').convert('RGB')).astype(np.int32)

def sav(a, b):
    """a, b: isti preklop (H x w x 3); za svaki redak stupac od kojeg ide b (šav najmanje razlike, glatko po recima)"""
    Hh, w = a.shape[:2]; c = np.abs(a - b).sum(2).astype(np.float64)
    c[:, :3] += 1e6; c[:, -3:] += 1e6
    acc = c.copy(); bt = np.zeros((Hh, w), np.int32)
    for y in range(1, Hh):
        p = acc[y - 1]; l = np.r_[np.inf, p[:-1]]; r = np.r_[p[1:], np.inf]
        st = np.stack([l, p, r]); k = st.argmin(0); acc[y] += st.min(0); bt[y] = np.arange(w) + k - 1
    s = np.zeros(Hh, np.int32); s[-1] = int(acc[-1].argmin())
    for y in range(Hh - 1, 0, -1): s[y - 1] = bt[y, s[y]]
    return s

def spoji_vodoravno(ploce, xs, sirina):
    h = ploce[0].shape[0]; out = np.zeros((h, sirina, 3), np.int32); out[:, xs[0]:xs[0] + T] = ploce[0]
    for k in range(1, len(ploce)):
        x0 = xs[k]; x1 = xs[k - 1] + T   # preklop [x0, x1)
        s = sav(out[:, x0:x1], ploce[k][:, :x1 - x0])
        for y in range(h): out[y, x0 + s[y]:x0 + T] = ploce[k][y, s[y]:]
    return out

redovi = [spoji_vodoravno([L(j, i) for i in range(len(XS))], XS, W) for j in range(len(YS))]
# vodoravni šavovi: transponiraj pa isto
out = np.zeros((H, W, 3), np.int32); out[0:T] = redovi[0]
for j in range(1, len(YS)):
    y0 = YS[j]; y1 = YS[j - 1] + T
    s = sav(out[y0:y1].transpose(1, 0, 2), redovi[j][:y1 - y0].transpose(1, 0, 2))
    for x in range(W): out[y0 + s[x]:y0 + T, x] = redovi[j][s[x]:, x]
Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(sys.argv[2] if len(sys.argv) > 2 else 'podloga.png')
print('ok')
