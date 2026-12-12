"""Recreate the original game's 20 outfit sets (kompleti) from PixelLab paperdoll layers.

usage: python3 -I kompleti_sheet.py <layers_root> <out.png>
Items are referenced by the first 8 chars of their PixelLab item id (or '<id8>:<slot>'
for items that came from the original outfit take-apart).
"""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFont

R, OUT = sys.argv[1], sys.argv[2]
S = 2
BG, CARD, INK, MUTED, ACCENT = (243, 238, 228), (252, 250, 245), (40, 36, 32), (120, 110, 100), (150, 60, 40)
F = "/usr/share/fonts/truetype/dejavu/"
f_title = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 34)
f_head = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 24)
f_lab = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 15)
f_small = ImageFont.truetype(F + "DejaVuSans.ttf", 13)

# extra ordering inside one slot (beard/moustache over hair, vest over tunic)
MISSING = set()

def index(char):
    o = json.load(open(f"{R}/{char}/outfit.json"))
    idx = {}
    for it in o["items"]:
        iid = it["item_id"]
        key = iid[:8] + (":" + iid.split(":")[1] if ":" in iid else "")
        idx[key] = it
    return o["draw_order"], idx

import numpy as np
import kompleti_anim_helpers as _h

# beards/moustaches were drawn in PixelLab's hair slot; in the game they are their own slot (brada)
BRADE = {"ddbc0dcd", "ab7a7e74", "4af71f13", "15e03901"}
# head items that hide the hair completely (original ormar.json: skriva_kosu)
SKRIVA_KOSU = {"155ebf11", "d5185843", "1ba786a0", "6dfa8f34", "adebc448"}

def load(char, it, view):
    p = f"{R}/{char}/{it['folder']}/rotations/{view}.png"
    return Image.open(p).convert("RGBA") if os.path.exists(p) else None

def clip_hair(hair, hat):
    """Remove hair pixels that poke out above the hat's silhouette."""
    h = np.array(hair); a = np.array(hat)[:, :, 3] > 0
    ys, xs = np.nonzero(a)
    top, bot = ys.min(), ys.max()
    limit = top + int((bot - top) * 0.6)
    for x in range(h.shape[1]):
        col = np.nonzero(a[:, x])[0]
        cut = col.min() if col.size else limit
        h[:cut, x, 3] = 0
    return Image.fromarray(h)

def fill_staff_gap(im):
    """The held staff is drawn in two pieces where the hand would be; bridge the gap."""
    a = np.array(im)
    rows = np.nonzero((a[:, :, 3] > 0).any(1))[0]
    if rows.size == 0:
        return im
    gaps = [(r0, r1) for r0, r1 in zip(rows[:-1], rows[1:]) if 1 < r1 - r0 < 48]
    for r0, r1 in gaps:
        # piece ends taper to a pixel or two, so sample full-width rows a little inside each piece
        s0, s1 = r0 - 2, min(r1 + 5, rows[-1])
        mx0 = np.nonzero(a[s0, :, 3])[0].mean(); mx1 = np.nonzero(a[s1, :, 3])[0].mean()
        for y in range(r0 - 1, r1 + 5):
            t = (y - s0) / (s1 - s0)
            src, shift = (s0, (mx1 - mx0) * t) if t < 0.5 else (s1, (mx1 - mx0) * (t - 1))
            row = np.roll(a[src], int(round(shift)), axis=0)
            keep = a[y, :, 3] > 0
            row[keep] = a[y][keep]
            a[y] = row
    return Image.fromarray(a)

def compose(char, keys, view, oci=None):
    order, idx = index(char)
    base = Image.open(f"{R}/{char}/bare/rotations/{view}.png").convert("RGBA")
    bare_a = np.array(base)[:, :, 3].copy()
    if oci:
        import oci as _oci
        base = Image.fromarray(_oci.recolour_eyes(np.array(base), oci))
    layers = []
    for n, k in enumerate(keys):
        if k not in idx:
            MISSING.add((char, k))
            continue
        it = idx[k]
        slot = "brada" if k in BRADE else it["slot"]
        rank = order.index("hair") + 0.5 if slot == "brada" else order.index(slot)
        layers.append((rank, n, k, slot, it))
    head = [(k, it) for _, _, k, s, it in layers if s == "head"]
    hat = load(char, head[0][1], view) if head else None
    for _, _, k, slot, it in sorted(layers, key=lambda t: (t[0], t[1])):
        im = load(char, it, view)
        if im is None:
            continue
        if slot == "hair":
            im = Image.fromarray(_h.clean_hair(np.array(im)))
            if head and head[0][0] in SKRIVA_KOSU:
                continue
            base = Image.fromarray(_h.trim_crown(np.array(base), bare_a, np.array(im)))
        if slot == "hair" and head:
            if hat is not None:
                im = clip_hair(im, hat)
        if k[:8] in _h.OCISTI_TIRKIZ:
            im = Image.fromarray(_h.clean_teal(np.array(im)))
        if slot == "held":
            im = fill_staff_gap(im)
        base.alpha_composite(im)
    return base

M, Z = "hodocasnik", "hodocasnica"
KOMPLETI = json.load(open(os.environ.get("KOMPLETI_MAPA", os.path.join(os.path.dirname(__file__), "kompleti_mapa.json"))))

def union_bbox(char, combos):
    bb = None
    for c in combos:
        for v in ("south", "east"):
            b = compose(char, c["sloj"], v, c.get("oci")).getchannel("A").getbbox()
            bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
    return (bb[0] - 4, bb[1] - 4, bb[2] + 4, bb[3] + 4)

PAD = 24
blocks = []
for char, title in ((M, "Hodočasnik"), (Z, "Hodočasnica")):
    combos = [k for k in KOMPLETI if k["lik"] == char]
    if not combos:
        continue
    bb = union_bbox(char, combos)
    cw, ch = (bb[2] - bb[0]) * S, (bb[3] - bb[1]) * S
    blocks.append((char, title, combos, bb, cw, ch))
per_row = 5
W = max(PAD * 4 + per_row * (c[4] * 2 + 16) for c in blocks)
rows_h = [((len(c[2]) + per_row - 1) // per_row) * (c[5] + 46) for c in blocks]
H = 120 + sum(50 + h + PAD * 2 for h in rows_h) + PAD
img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)
d.text((PAD * 2, 30), os.environ.get("NASLOV", "Ormar u Ghibli chibi stilu: 20 kompleta iz originalne igre + tajni kompleti"), font=f_title, fill=INK)
d.text((PAD * 2, 78), "svaki komplet je složen od zasebnih prozirnih slojeva na istoj bazi · sprijeda i bočno · uvećano 2×", font=f_small, fill=MUTED)
y = 120
for (char, title, combos, bb, cw, ch), rh in zip(blocks, rows_h):
    d.text((PAD * 2, y + 6), title, font=f_head, fill=ACCENT)
    y0 = y + 46
    d.rounded_rectangle((PAD * 2, y0 - 8, W - PAD * 2, y0 + rh + 8), radius=14, fill=CARD, outline=(225, 216, 200))
    for i, c in enumerate(combos):
        x = PAD * 2 + 16 + (i % per_row) * (cw * 2 + 16)
        yy = y0 + (i // per_row) * (ch + 46)
        for k, v in enumerate(("south", "east")):
            im = compose(char, c["sloj"], v, c.get("oci")).crop(bb)
            im = im.resize((im.width * S, im.height * S), Image.NEAREST)
            img.paste(im, (x + k * cw, yy), im)
        d.text((x + 6, yy + ch + 6), c["ime"], font=f_lab, fill=INK)
    y = y0 + rh + PAD * 2
img.save(OUT)
print(OUT, img.size)
if MISSING:
    print("missing:", sorted(MISSING))
