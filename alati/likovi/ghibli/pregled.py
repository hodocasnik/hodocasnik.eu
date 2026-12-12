"""Review grid: every item of a paperdoll worn alone on the bare base (south + east)."""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont

R, char, out = sys.argv[1], sys.argv[2], sys.argv[3]
only = sys.argv[4].split(",") if len(sys.argv) > 4 and sys.argv[4] else None
S = 2
F = "/usr/share/fonts/truetype/dejavu/"
f_lab = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 13)

o = json.load(open(f"{R}/{char}/outfit.json"))
items = [it for it in o["items"]]
if only:
    items = [it for it in items if any(it["folder"].split("/")[-1].startswith(p) for p in only)]
skip = sys.argv[5].split(",") if len(sys.argv) > 5 else []
items = [it for it in items if not any(it["folder"].split("/")[-1].startswith(p) for p in skip)]
items.sort(key=lambda it: (["hair","head","top","shoulders","waist","bottoms","shoes","back","hands","held"].index(it["slot"]), it["folder"]))

def rot(path, v):
    p = f"{R}/{char}/{path}/rotations/{v}.png"
    return Image.open(p).convert("RGBA") if os.path.exists(p) else None

bare = {v: rot("bare", v) for v in ("south", "east")}
bb = None
for it in items:
    for v in ("south", "east"):
        im = rot(it["folder"], v)
        if im is None:
            continue
        c = bare[v].copy(); c.alpha_composite(im)
        b = c.getchannel("A").getbbox()
        bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
bb = (bb[0] - 3, bb[1] - 3, bb[2] + 3, bb[3] + 3)
cw, ch = (bb[2] - bb[0]) * S, (bb[3] - bb[1]) * S
cols = 8
rows = (len(items) + cols - 1) // cols
W, H = cols * (cw * 2 + 10) + 20, rows * (ch + 30) + 20
img = Image.new("RGB", (W, H), (243, 238, 228))
d = ImageDraw.Draw(img)
for i, it in enumerate(items):
    x = 10 + (i % cols) * (cw * 2 + 10)
    y = 10 + (i // cols) * (ch + 30)
    for k, v in enumerate(("south", "east")):
        c = bare[v].copy()
        im = rot(it["folder"], v)
        if im is not None:
            c.alpha_composite(im)
        c = c.crop(bb).resize((cw, ch), Image.NEAREST)
        img.paste(c, (x + k * cw, y), c)
    d.text((x, y + ch + 4), (it.get("name") or it["slot"])[:34], font=f_lab, fill=(40, 36, 32))
img.save(out)
print(out, img.size, len(items))
