"""Maska laka za bijeli kupe (vozila/auto_prazno.webp): koji se pikseli prebojavaju bojom iz ormara.

Lak su svijetli i srednji neutralni pikseli karoserije. Nisu lak:
  - staklo (tirkizno, s odsjajima unutar stakla),
  - naplatci i gume (krug r <= 18 oko središta kotača, kao PLV.car.kot u scena.js),
  - svjetla (jaka boja) te sivo staklo prednjeg svjetla i svjetla za maglu,
  - tamni obrub i sjene (svjetlina < 0,36).
Ista maska vrijedi i za auto_isus.webp i auto_oba.webp (razlikuju se samo u prozorima).

    python3 alati/auto_lak.py                 -> vozila/auto_lak.webp
    python3 alati/auto_lak.py --pregled x.png -> još i list sa svim bojama iz ormara (kao plvLak u scena.js)
"""
import colorsys, os, sys
from PIL import Image, ImageDraw

KORIJEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ULAZ = os.path.join(KORIJEN, 'vozila', 'auto_prazno.webp')
IZLAZ = os.path.join(KORIJEN, 'vozila', 'auto_lak.webp')
KOT = [(49.25, 63, 18.0), (192, 62.75, 18.0)]   # središta naplataka, vanjski rub gume
# prednje svjetlo i svjetlo za maglu: sivo staklo unutar tamnog okvira (svjetliji lak oko njih ostaje u maski)
SVJETLA = [(221, 226, 43, 48, .8), (222, 228, 60, 65, .7)]
# boje vozila iz ormara (ormar.js: VOZ_B i POSEBNE_B)
BOJE = [('izvorna', None), ('crvena', '#d93a30'), ('žuta', '#f5c33b'), ('plava', '#2f62b8'), ('zelena', '#4e9a3b'), ('bijela', '#e8eef4'),
        ('grafit', '#4a4f5a'), ('ljubičasta', '#7a4fa0'), ('ružičasta', '#e9a2b8'), ('božićna', '#f4efe0'), ('zlatna', '#d9a440')]


def hlc(c):
    r, g, b = [v / 255 for v in c[:3]]
    h, l, _ = colorsys.rgb_to_hls(r, g, b)
    return h * 360, l, max(r, g, b) - min(r, g, b)


def maska(im):
    W, H = im.size; px = im.load()
    staklo = [[False] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            if px[x, y][3]:
                h, l, C = hlc(px[x, y])
                staklo[y][x] = C >= .105 and 180 < h < 200 and l > .3
    # odsjaji u staklu: piksel kojem je staklo i iznad i ispod (ili lijevo i desno) unutar 3 px
    for _ in range(2):
        nov = [r[:] for r in staklo]
        for y in range(H):
            for x in range(W):
                if staklo[y][x] or not px[x, y][3]: continue
                gore = any(staklo[y - d][x] for d in (1, 2, 3) if y - d >= 0); dolje = any(staklo[y + d][x] for d in (1, 2, 3) if y + d < H)
                lijevo = any(staklo[y][x - d] for d in (1, 2, 3) if x - d >= 0); desno = any(staklo[y][x + d] for d in (1, 2, 3) if x + d < W)
                if (gore and dolje) or (lijevo and desno): nov[y][x] = True
        staklo = nov
    M = Image.new('RGBA', (W, H), (0, 0, 0, 0)); m = M.load()
    for y in range(H):
        for x in range(W):
            c = px[x, y]
            if c[3] < 255 or staklo[y][x]: continue
            if any((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r for cx, cy, r in KOT): continue
            h, l, C = hlc(c)
            if C > .2 or l < .36: continue
            if any(x0 <= x <= x1 and y0 <= y <= y1 and l < lmax for x0, x1, y0, y1, lmax in SVJETLA): continue
            m[x, y] = (255, 255, 255, 255)
    # osamljeni pikseli uz staklo (rub odsjaja u stražnjem i prednjem staklu): najviše jedan susjed u maski -> nisu lak
    for _ in range(2):
        makni = []
        for y in range(min(H, 40)):
            for x in range(W):
                if not m[x, y][3]: continue
                nb = [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
                uz = sum(1 for a, b in nb if 0 <= a < W and 0 <= b < H and m[a, b][3])
                st = sum(1 for a, b in nb if 0 <= a < W and 0 <= b < H and staklo[b][a])
                if st and uz <= 1: makni.append((x, y))
        for x, y in makni: m[x, y] = (0, 0, 0, 0)
    return M


def oboji(im, M, hex_):
    """Isto kao plvLak u scena.js."""
    W, H = im.size; o = im.copy(); p = o.load(); m = M.load()
    t = [int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    Y = lambda c: (.299 * c[0] + .587 * c[1] + .114 * c[2]) / 255
    ys = sorted(Y(p[x, y]) for y in range(H) for x in range(W) if m[x, y][3] and p[x, y][3])
    ref = ys[len(ys) // 2]
    for y in range(H):
        for x in range(W):
            if not (m[x, y][3] and p[x, y][3]): continue
            k = Y(p[x, y]) / ref
            n = [v * k ** 1.1 for v in t] if k <= 1 else [v + (1 - v) * min(1, (k - 1) * 1.2) for v in t]
            p[x, y] = tuple(round(255 * max(0, min(1, v))) for v in n) + (p[x, y][3],)
    return o


def pregled(im, M, put):
    W, H = im.size; red = []
    for ime, hx in BOJE:
        c = im if not hx else oboji(im, M, hx)
        bg = Image.new('RGBA', (W, H + 12), (143, 193, 224, 255)); bg.alpha_composite(c, (0, 12))
        ImageDraw.Draw(bg).text((3, 1), ime, fill=(0, 0, 0, 255))
        red.append(bg.resize((bg.width * 2, bg.height * 2), Image.NEAREST))
    list_ = Image.new('RGBA', (red[0].width * 2, red[0].height * ((len(red) + 1) // 2)), (255, 255, 255, 255))
    for i, r in enumerate(red): list_.alpha_composite(r, ((i % 2) * r.width, (i // 2) * r.height))
    list_.save(put)


if __name__ == '__main__':
    im = Image.open(ULAZ).convert('RGBA'); M = maska(im)
    M.save(IZLAZ, lossless=True, quality=100, method=6)
    print('lak:', sum(1 for v in M.getchannel('A').tobytes() if v), 'piksela ->', IZLAZ)
    if '--pregled' in sys.argv: pregled(im, M, sys.argv[sys.argv.index('--pregled') + 1])
