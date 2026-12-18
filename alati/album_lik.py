"""Novi lik za Album svetaca iz PixelLaba: sličica, disanje, pozdrav i pozadina u likovi/album/, mjere za album.js.

Ulaz su PNG-ovi iz PixelLaba (upute i opisi likova: docs/album-likovi.md):
  --mirno     lik sprijeda (jedna slika, prozirna pozadina)
  --disanje   okviri disanja: mapa s PNG-ovima (redom po imenu) ili jedna traka (okviri jedan do drugoga)
  --pozdrav   okviri naklona, isto kao disanje (nije obavezno; bez njega u album.js stavi pozdrav: false)
  --pozadina  pozadina sličice, portret 3:4 (smanji se ili obreže na 192×256)

Lik sa 192×192 platna (PixelLab v3, 192 px, kao postojeći sveci) ostaje gdje je; s drugog platna se pomakne
tako da mu sredina bude na stupcu 96, a stopala na retku 184. Svi okviri disanja i pozdrava pomaknu se jednako
kao mirna slika, pa lik ne poskakuje. Mjera cx je sredina glave (tamo idu aureola i sjena), ne sredina lika. PixelLab animacije su na većem platnu
(npr. 216×256): alat sam nađe gdje u prvom okviru stoji mirna slika i odatle reže sve okvire. Disanje uzima prvih
--disanje-okvira (8) okvira, kao kod postojećih svetaca (deveti je ponovljeni početak). Lik mora stati u 192×192
(visok oko 170–182 px); --skala ga poveća ili smanji bez zaglađivanja.

Izlaz: likovi/album/sveci/<id>.png, disanje/<id>.png, pozdrav/<id>.png, pozadine/<id>.png i proba_<id>.png
(sličica kakvu će igrač vidjeti: pozadina, aureola, lik i okvir) za provjeru visine aureole (--hy).
Na kraju ispiše mjere lik: { … } za album.js.

python3 alati/album_lik.py --id andrija --mirno andrija.png --disanje andrija_disanje/ --pozdrav andrija_pozdrav/ \
    --pozadina carigrad.png
"""
import argparse, glob, os, sys
import numpy as np
from PIL import Image

KORIJEN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALBUM = os.path.join(KORIJEN, 'likovi', 'album')
W = 192            # okvir lika 192×192, pozadina 192×256
SRED, STOPALA = 96, 184
DNO_SLICICE = 226  # album.js crta lik tako da su mu stopala na retku 226 sličice (dy = 226 - dno)


def ucitaj(put):
    return Image.open(put).convert('RGBA')


def okviri(put, visina=None):
    """mapa s PNG-ovima ili jedna traka; traka se reže na kvadrate visine trake"""
    if os.path.isdir(put):
        imena = sorted(glob.glob(os.path.join(put, '*.png')))
        if not imena:
            sys.exit(f'U mapi {put} nema PNG-ova.')
        return [ucitaj(f) for f in imena]
    im = ucitaj(put)
    h = visina or im.height
    if im.width % h:
        sys.exit(f'{put}: širina trake ({im.width}) nije višekratnik visine okvira ({h}).')
    return [im.crop((x, 0, x + h, h)) for x in range(0, im.width, h)]


def skaliraj(im, k):
    if k == 1:
        return im
    return im.resize((round(im.width * k), round(im.height * k)), Image.NEAREST)


def okvir_lika(im):
    a = np.array(im)[:, :, 3]
    ys, xs = np.nonzero(a > 8)
    if not len(xs):
        sys.exit('Slika je prazna (nema neprozirnih piksela).')
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def izrez(okv, mir):
    """animacijski okviri na većem platnu: nađi pomak na kojem prvi okvir najbolje pokriva mirnu sliku i izreži sve"""
    if okv[0].size == mir.size:
        return okv
    a, m = np.array(okv[0]).astype(np.int16), np.array(mir).astype(np.int16)
    H, W_ = m.shape[:2]
    if a.shape[0] < H or a.shape[1] < W_:
        sys.exit(f'Okviri ({a.shape[1]}×{a.shape[0]}) su manji od mirne slike ({W_}×{H}).')
    best = None
    for oy in range(a.shape[0] - H + 1):
        for ox in range(a.shape[1] - W_ + 1):
            d = (np.abs(a[oy:oy + H, ox:ox + W_] - m).sum(2) > 30).sum()
            if best is None or d < best[0]:
                best = (d, ox, oy)
    d, ox, oy = best
    print(f'  okviri {a.shape[1]}×{a.shape[0]}: izrez od ({ox}, {oy}), {d} različitih piksela u prvom okviru')
    return [o.crop((ox, oy, ox + W_, oy + H)) for o in okv]


def pomakni(im, dx, dy, ime):
    c = Image.new('RGBA', (W, W))
    c.paste(im, (dx, dy), im)
    izvan = np.array(im)[:, :, 3] > 8
    ys, xs = np.nonzero(izvan)
    if len(xs) and (xs.min() + dx < 0 or ys.min() + dy < 0 or xs.max() + dx >= W or ys.max() + dy >= W):
        print(f'  pazi: {ime} ne stane cijeli u {W}×{W} (smanji ga sa --skala)')
    return c


def traka(slike):
    t = Image.new('RGBA', (W * len(slike), W))
    for i, s in enumerate(slike):
        t.alpha_composite(s, (W * i, 0))
    return t


def pozadina(put):
    im = ucitaj(put).convert('RGB')
    w, h = im.size
    if w * 4 != h * 3:   # obreži na 3:4 oko sredine
        if w * 4 > h * 3:
            nw = h * 3 // 4
            im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = w * 4 // 3
            im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
        print(f'  pozadina obrezana na 3:4 ({im.size[0]}×{im.size[1]})')
    if im.size != (W, 256):
        im = im.resize((W, 256), Image.NEAREST if im.width % W == 0 else Image.LANCZOS)
    return im.convert('RGBA')


def proba(poz, lik, mjere, izlaz):
    """sličica kao u album.js (slika): pozadina, sjena, aureola, lik i okvir"""
    top, dno, cx, hy = mjere['top'], mjere['dno'], mjere['cx'], mjere['hy']
    dy = DNO_SLICICE - dno
    c = poz.copy() if poz else Image.new('RGBA', (W, 256), (60, 70, 100, 255))
    aur = ucitaj(os.path.join(ALBUM, 'aureola.png'))
    c.alpha_composite(aur, (round(cx - aur.width / 2), round(dy + top + hy - aur.height / 2)))
    c.alpha_composite(lik, (0, dy))
    c.alpha_composite(ucitaj(os.path.join(ALBUM, 'okvir.png')), (0, 0))
    c.resize((W * 3, 256 * 3), Image.NEAREST).save(izlaz)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--id', required=True, help='id iz album.js, npr. andrija')
    p.add_argument('--mirno', required=True)
    p.add_argument('--disanje')
    p.add_argument('--pozdrav')
    p.add_argument('--pozadina')
    p.add_argument('--skala', type=float, default=1)
    p.add_argument('--disanje-okvira', type=int, default=8, help='koliko prvih okvira disanja uzeti (8)')
    p.add_argument('--hy', type=int, help='visina sredine aureole od vrha lika (inače 22 %% visine lika)')
    p.add_argument('--izlaz', default=ALBUM, help='mapa albuma (likovi/album)')
    a = p.parse_args()

    mir = skaliraj(ucitaj(a.mirno), a.skala)
    x0, y0, x1, y1 = okvir_lika(mir)
    if mir.size == (W, W) and y1 <= W - 2:
        dx = dy = 0
    else:
        dx, dy = round(SRED - (x0 + x1) / 2), STOPALA - y1
    lik = pomakni(mir, dx, dy, 'mirno')
    top, dno = y0 + dy, y1 + dy - 1
    if not 150 <= dno - top <= 186:
        print(f'  pazi: lik je visok {dno - top} px (ostali su 170–182); možda treba --skala')
    # glava: u svakom retku najdulji neprekinuti niz piksela; vrh štapa ili krila je uzak, glava široka (>= 18 px).
    # Vrh glave je prvi takav redak, sredina glave medijan sredina tih nizova u gornjoj četvrtini glave.
    al = np.array(lik)[:, :, 3] > 8
    def najdulji(y):
        r, best, poc = al[y], (0, 0), None
        for x in range(W + 1):
            if x < W and r[x]:
                poc = x if poc is None else poc
            elif poc is not None:
                best = max(best, (x - poc, poc)); poc = None
        return best
    glava = [(y,) + najdulji(y) for y in range(top, top + round((dno - top) * .45))]
    glava = [g for g in glava if g[1] >= 18]
    vrh = glava[0][0] if glava else top
    sr = [p + n / 2 for y, n, p in glava if y < vrh + round((dno - vrh) * .25)]
    visina = dno - vrh
    mjere = dict(top=vrh, dno=dno, cx=round(float(np.median(sr))) if sr else SRED, hy=a.hy if a.hy else round(visina * .22))

    for mapa in ('sveci', 'disanje', 'pozdrav', 'pozadine'):
        os.makedirs(os.path.join(a.izlaz, mapa), exist_ok=True)
    lik.save(os.path.join(a.izlaz, 'sveci', a.id + '.png'))
    print(f'sveci/{a.id}.png')
    for vrsta in ('disanje', 'pozdrav'):
        put = getattr(a, vrsta)
        if not put:
            continue
        okv = izrez(okviri(put), ucitaj(a.mirno))
        if vrsta == 'disanje':
            okv = okv[:a.disanje_okvira]
        sl = [pomakni(skaliraj(o, a.skala), dx, dy, f'{vrsta} {i + 1}') for i, o in enumerate(okv)]
        traka(sl).save(os.path.join(a.izlaz, vrsta, a.id + '.png'))
        print(f'{vrsta}/{a.id}.png ({len(sl)} okvira)')
    poz = None
    if a.pozadina:
        poz = pozadina(a.pozadina)
        poz.save(os.path.join(a.izlaz, 'pozadine', a.id + '.png'))
        print(f'pozadine/{a.id}.png')
    pr = os.path.join(a.izlaz, f'proba_{a.id}.png')
    proba(poz, lik, mjere, pr)
    print(f'{pr} (pogledaj sjedi li aureola iza glave; ako ne, ponovi s --hy)')
    print(f"\nU album.js, kod '{a.id}': makni uskoro: true i dodaj")
    print(f"    lik: {{ top: {mjere['top']}, dno: {mjere['dno']}, cx: {mjere['cx']}, hy: {mjere['hy']} }}"
          + ('' if a.pozdrav else ", pozdrav: false"))
    print('Zatim podigni album.js?v= u kasnije.js (i kasnije.js?v= u index.html). proba_*.png ne ide u repozitorij.')


if __name__ == '__main__':
    main()
