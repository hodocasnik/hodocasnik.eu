"""Presentation of one outfit: big front/side view plus every animation it is dressed on.

usage: python3 -I komplet_prikaz.py <layers_root> <gif_dir_root> <out.png> <out.gif>
gif_dir_root holds one sub-folder per animation (made by kompleti_anim.py), each with one GIF.
"""
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont, ImageSequence

R, G, OUT_PNG, OUT_GIF = sys.argv[1:5]
sys.argv = [sys.argv[0], R, os.path.join("/tmp", "_komplet_sheet.png")]
os.environ.setdefault("KOMPLETI_MAPA", os.path.join(os.path.dirname(__file__), "tajni_komplet_1.json"))
import importlib.util
spec = importlib.util.spec_from_file_location("ks", os.path.join(os.path.dirname(__file__), "kompleti_sheet.py"))

BG, INK, MUTED, ACCENT = (243, 238, 228), (40, 36, 32), (120, 110, 100), (196, 76, 120)
F = "/usr/share/fonts/truetype/dejavu/"
f_title = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 40)
f_sub = ImageFont.truetype(F + "DejaVuSans.ttf", 18)
f_lab = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 18)

ks = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ks)  # also writes a small sheet to /tmp, ignored
k = ks.KOMPLETI[0]
views = [ks.compose(k["lik"], k["sloj"], v, k.get("oci")) for v in ("south", "east")]
bb = None
for im in views:
    b = im.getchannel("A").getbbox()
    bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
bb = (bb[0] - 4, bb[1] - 4, bb[2] + 4, bb[3] + 4)
S = 3
views = [v.crop(bb).resize(((bb[2] - bb[0]) * S, (bb[3] - bb[1]) * S), Image.NEAREST) for v in views]

NAMES = {"hod": "hod", "vo": "vožnja (sjedi)", "pedal": "pedaliranje (tandem)", "jahanje-12": "jahanje (magarac)", "jahanje-4": "jahanje (motor)"}
anims = []
for sub in sorted(os.listdir(G)):
    gifs = glob.glob(os.path.join(G, sub, "*.gif"))
    if not gifs:
        continue
    fr = [f.convert("RGB") for f in ImageSequence.Iterator(Image.open(gifs[0]))]
    anims.append((NAMES.get(sub.split("_", 1)[-1], sub), fr))

aw = max(fr[0].width for _, fr in anims); ah = max(fr[0].height for _, fr in anims)
W = max(40 + 2 * views[0].width + 40, 40 + len(anims) * (aw + 40))
H = 150 + views[0].height + 60 + ah + 50
sheet = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(sheet)
d.text((40, 30), f"Komplet „{k['ime']}”", font=f_title, fill=INK)
d.text((40, 84), "otključava se tajnim kodom  ·  platinasta kosa do ramena · plave oči · roza majica sa sivim srčekima · plave traperice · roze tenisice", font=f_sub, fill=MUTED)
x = 40
for v in views:
    sheet.paste(v, (x, 130), v); x += v.width + 20
y = 130 + views[0].height + 30
for i, (name, fr) in enumerate(anims):
    sheet.paste(fr[min(4, len(fr) - 1)], (40 + i * (aw + 40), y))
    d.text((40 + i * (aw + 40) + 6, y + ah + 8), name, font=f_lab, fill=ACCENT)
sheet.save(OUT_PNG)

n = max(len(fr) for _, fr in anims)
frames = []
for t in range(n):
    c = Image.new("RGB", (len(anims) * (aw + 40) + 20, ah + 50), BG)
    dd = ImageDraw.Draw(c)
    for i, (name, fr) in enumerate(anims):
        c.paste(fr[t % len(fr)], (10 + i * (aw + 40), 10))
        dd.text((16 + i * (aw + 40), ah + 18), name, font=f_lab, fill=ACCENT)
    frames.append(c)
frames[0].save(OUT_GIF, save_all=True, append_images=frames[1:], duration=110, loop=0)
print(OUT_PNG, sheet.size, OUT_GIF, len(frames))
