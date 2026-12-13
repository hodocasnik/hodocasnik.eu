"""Skin tones for the Ghibli paperdoll bases, matching the original game's palette (ormar.json palete.koza).

Skin pixels are found by colour (warm hue, enough saturation, not dark outline) and every shade of the
skin ramp is scaled per channel by target/reference, so the shading stays the same.
usage: python3 -I koza.py <layers_root> <out.png> <out.json>
"""
import sys, json, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

TONOVI = {"vrlo svijetla": "#f8dcc0", "svijetla": "#f3cfa8", "svijetlo smeđa": "#e2aa7c", "preplanula": "#cf9466"}
REF = {"hodocasnik": "#fdc191", "hodocasnica": "#fac79f"}  # most common skin shade on each base

def hexrgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

def skin_mask(a):
    rgb = a[:, :, :3].astype(float) / 255
    mx, mn = rgb.max(2), rgb.min(2)
    v = mx; s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    warm = (r >= g) & (g >= b)  # hue 0..60 degrees
    hue_ok = warm & ((g - b) <= (r - b) * 0.55 + 1e-6)  # keeps orange-red, drops yellow/olive
    return (a[:, :, 3] > 0) & hue_ok & (s >= 0.25) & (v >= 0.5)

def retone(im, char, tone):
    a = np.array(im.convert("RGBA")).astype(float)
    m = skin_mask(a.astype(np.uint8))
    f = hexrgb(TONOVI[tone]) / hexrgb(REF[char])
    a[:, :, :3][m] = np.clip(a[:, :, :3][m] * f, 0, 255)
    return Image.fromarray(a.astype(np.uint8))

if __name__ == "__main__":
    R, OUT, OUTJ = sys.argv[1], sys.argv[2], sys.argv[3]
    S = 2
    F = "/usr/share/fonts/truetype/dejavu/"
    f_head = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 22)
    f_lab = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 14)
    cells = []
    for char in ("hodocasnik", "hodocasnica"):
        for v in ("south", "east"):
            base = Image.open(f"{R}/{char}/bare/rotations/{v}.png").convert("RGBA")
            cells.append((char, v, base))
    bb = None
    for _, _, im in cells:
        b = im.getchannel("A").getbbox()
        bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
    bb = (bb[0] - 3, bb[1] - 3, bb[2] + 3, bb[3] + 3)
    cw, ch = (bb[2] - bb[0]) * S, (bb[3] - bb[1]) * S
    W = 40 + len(TONOVI) * (cw * 2 + 20)
    H = 70 + 2 * (ch + 40) + 20
    img = Image.new("RGB", (W, H), (243, 238, 228)); d = ImageDraw.Draw(img)
    d.text((20, 18), "Boje kože iz originalne igre na Ghibli bazama", font=f_head, fill=(40, 36, 32))
    for row, char in enumerate(("hodocasnik", "hodocasnica")):
        for col, tone in enumerate(TONOVI):
            x, y = 20 + col * (cw * 2 + 20), 70 + row * (ch + 40)
            for k, v in enumerate(("south", "east")):
                im = Image.open(f"{R}/{char}/bare/rotations/{v}.png").convert("RGBA")
                im = retone(im, char, tone).crop(bb).resize((cw, ch), Image.NEAREST)
                img.paste(im, (x + k * cw, y), im)
            d.text((x + 4, y + ch + 6), f"{tone}  {TONOVI[tone]}", font=f_lab, fill=(40, 36, 32))
    img.save(OUT)
    json.dump({"tonovi": TONOVI, "referenca": REF,
               "pravilo": "pikseli kože: topla nijansa (R>=G>=B, crveno-narančasto), zasićenost >= 0.25, svjetlina >= 0.5; svaki kanal se množi s ton/referenca"},
              open(OUTJ, "w"), ensure_ascii=False, indent=2)
    print(OUT, img.size)
