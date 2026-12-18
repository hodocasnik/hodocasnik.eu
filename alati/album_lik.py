"""Novi lik za Album svetaca iz PixelLaba: sličica, disanje, pozdrav i pozadina u likovi/album/, mjere za album.js.

Ulaz su PNG-ovi iz PixelLaba (upute i opisi likova: docs/album-likovi.md):
  --mirno     lik sprijeda (jedna slika, prozirna pozadina)
  --disanje   okviri disanja: mapa s PNG-ovima (redom po imenu) ili jedna traka (okviri jedan do drugoga)
  --pozdrav   okviri naklona, isto kao disanje (nije obavezno; bez njega u album.js stavi pozdrav: false)
  --pozadina  pozadina sličice, portret 3:4 (smanji se ili obreže na 192×256)

Lik se pomakne tako da mu sredina bude na stupcu 96, a stopala na retku 184 (kao postojeći sveci); svi okviri
disanja i pozdrava pomaknu se jednako kao mirna slika, pa lik ne poskakuje. Lik mora stati u 192×192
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
    p.add_argument('--hy', type=int, help='visina sredine aureole od vrha lika (inače 22 %% visine lika)')
    p.add_argument('--izlaz', default=ALBUM, help='mapa albuma (likovi/album)')
    a = p.parse_args()

    mir = skaliraj(ucitaj(a.mirno), a.skala)
    x0, y0, x1, y1 = okvir_lika(mir)
    dx, dy = round(SRED - (x0 + x1) / 2), STOPALA - y1
    lik = pomakni(mir, dx, dy, 'mirno')
    top = y0 + dy
    visina = STOPALA - top
    if not 150 <= visina <= 186:
        print(f'  pazi: lik je visok {visina} px (ostali su 170–182); možda treba --skala')
    mjere = dict(top=top, dno=STOPALA, cx=SRED, hy=a.hy if a.hy else round(visina * .22))

    for mapa in ('sveci', 'disanje', 'pozdrav', 'pozadine'):
        os.makedirs(os.path.join(a.izlaz, mapa), exist_ok=True)
    lik.save(os.path.join(a.izlaz, 'sveci', a.id + '.png'))
    print(f'sveci/{a.id}.png')
    for vrsta in ('disanje', 'pozdrav'):
        put = getattr(a, vrsta)
        if not put:
            continue
        sl = [pomakni(skaliraj(o, a.skala), dx, dy, f'{vrsta} {i + 1}') for i, o in enumerate(okviri(put))]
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
