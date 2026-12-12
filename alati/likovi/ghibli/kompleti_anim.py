"""Animate all 20 outfit sets (kompleti) from PixelLab paperdoll layers.

usage: python3 -I kompleti_anim.py <layers_root> <anim_name_prefix> <out_dir>
  layers_root holds hodocasnik/ and hodocasnica/ unpacked from the outfit ZIPs (with animations)
  anim_name_prefix: 'hod-udesno' or 'vo' (vožnja) — matched against animation folder names
Writes one GIF per komplet plus a contact sheet (4 frames per komplet).
Game rules applied: beards are their own slot; hoods/veils/scarves hide hair; hats clip hair;
item fragments floating away from the body are dropped; held props are skipped when riding.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import cv2
import kompleti_anim_helpers as _h
from PIL import Image, ImageDraw, ImageFont

R, PREFIX, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
KOMPLETI = json.load(open(os.environ.get("KOMPLETI_MAPA", os.path.join(HERE, "kompleti_mapa.json"))))
if len(sys.argv) > 4:
    KOMPLETI = [k for k in KOMPLETI if k["lik"] == sys.argv[4]]
BRADE = {"ddbc0dcd", "ab7a7e74", "4af71f13", "15e03901"}
SKRIVA_KOSU = {"155ebf11", "d5185843", "1ba786a0", "6dfa8f34", "adebc448"}
RIDING = not PREFIX.startswith("hod")
# staffs are carried in the far hand: drawn behind the body so they never cover the face
STAPOVI = {"fae78d02", "f7da4d56", "5d0f0ee3", "d76cbe10", "83570103", "d85a22fb", "401d355b", "8e9f8ad4",
           "ca036a52:held", "08c2b4dd:held", "466111f1", "6a50cec6"}
STAP_SPRIJEDA = {"5d0f0ee3", "8e9f8ad4"}  # walking canes: short, drawn in front of the body
ORDER_EXTRA = {"brada": "hair"}

def slug(s):
    return s

def index(char):
    o = json.load(open(f"{R}/{char}/outfit.json"))
    idx = {}
    for it in o["items"]:
        iid = it["item_id"]
        key = iid[:8] + (":" + iid.split(":")[1] if ":" in iid else "")
        idx[key] = it
    order = list(o["draw_order"])
    for s in ("hands", "held"):
        if s not in order:
            order.append(s)
    return order, idx

def anim_dir(char, folder):
    base = f"{R}/{char}/{folder}/animations"
    if not os.path.isdir(base):
        return None
    for d in os.listdir(base):
        if d.startswith(PREFIX):
            return f"{base}/{d}/east"
    return None

def rgba(p):
    return np.array(Image.open(p).convert("RGBA"))

def drop_strays(layer, body):
    a = layer[:, :, 3] > 0
    if not a.any():
        return layer
    n, lab = cv2.connectedComponents(a.astype(np.uint8), connectivity=8)
    near = cv2.dilate(body.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    out = layer.copy()
    for k in range(1, n):
        comp = lab == k
        if not (comp & near).any():
            out[comp, 3] = 0
    return out

def clip_hair(hair, hat):
    a = hat[:, :, 3] > 0
    if not a.any():
        return hair
    ys, _ = np.nonzero(a)
    limit = ys.min() + int((ys.max() - ys.min()) * 0.6)
    h = hair.copy()
    for x in range(h.shape[1]):
        col = np.nonzero(a[:, x])[0]
        h[: (col.min() if col.size else limit), x, 3] = 0
    return h

def bridge_gaps(layer):
    """Staffs are drawn with a break where the hand would grip; bridge short vertical gaps."""
    a = layer.copy()
    rows = np.nonzero((a[:, :, 3] > 0).any(1))[0]
    if rows.size == 0:
        return a
    for r0, r1 in [(r0, r1) for r0, r1 in zip(rows[:-1], rows[1:]) if 1 < r1 - r0 < 48]:
        s0, s1 = max(r0 - 2, rows[0]), min(r1 + 5, rows[-1])
        mx0 = np.nonzero(a[s0, :, 3])[0].mean(); mx1 = np.nonzero(a[s1, :, 3])[0].mean()
        for y in range(r0 + 1, r1):
            t = (y - s0) / (s1 - s0)
            src, sh = (s0, (mx1 - mx0) * t) if t < 0.5 else (s1, (mx1 - mx0) * (t - 1))
            a[y] = np.roll(a[src], int(round(sh)), axis=0)
    return a

def staff_track(rot_layer, frames, bobs):
    """PixelLab's dressed staff frames come out broken; keep their motion but draw the intact staff.
    Each frame's staff fragments are matched against the full staff from the side rotation."""
    ra = (rot_layer[:, :, 3] > 0).astype(np.float32)
    ys, xs = np.nonzero(ra)
    if ys.size == 0:
        return frames
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    tmpl = ra[y0:y1, x0:x1]
    out, last = [], (0, 0)
    for f, bob in zip(frames, bobs):
        fa = (f[:, :, 3] > 0).astype(np.float32)
        if fa.sum() >= 8:
            pad = 64
            big = cv2.copyMakeBorder(fa, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
            res = cv2.matchTemplate(big, tmpl, cv2.TM_CCORR)
            _, _, _, loc = cv2.minMaxLoc(res)
            last = (loc[0] - pad - x0, bob)
        else:
            last = (last[0], bob)
        M = np.float32([[1, 0, last[0]], [0, 1, last[1]]])
        out.append(cv2.warpAffine(rot_layer, M, (rot_layer.shape[1], rot_layer.shape[0]), flags=cv2.INTER_NEAREST,
                                  borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0)))
    return out

def keep_behind(layer, base_alpha):
    """Riding: a backpack belongs behind the rider; drop its fragments that end up in front."""
    a = layer[:, :, 3] > 0
    if not a.any():
        return layer
    cx = np.nonzero(base_alpha)[1].mean()
    n, lab, st, cen = cv2.connectedComponentsWithStats(a.astype(np.uint8), 8)
    out = layer.copy()
    for k in range(1, n):
        if cen[k][0] > cx:
            out[lab == k, 3] = 0
    return out

def fill_underwear(im, base):
    """Clothes never fully hug a moving body: where the base's white underwear still shows, fill it
    from the surrounding garment (an underwear pixel is low-saturation and light)."""
    c = np.array(im)
    rgb = base[:, :, :3].astype(np.int16)
    mx, mn = rgb.max(2), rgb.min(2)
    under = (base[:, :, 3] > 0) & (mn > 120) & ((mx - mn) < 40)
    visible = under & (np.abs(c[:, :, :3].astype(np.int16) - rgb).sum(2) == 0)
    if visible.sum() == 0:
        return im
    bgr = cv2.cvtColor(c[:, :, :3], cv2.COLOR_RGB2BGR)
    fixed = cv2.inpaint(bgr, visible.astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)
    c[:, :, :3][visible] = cv2.cvtColor(fixed, cv2.COLOR_BGR2RGB)[visible]
    return Image.fromarray(c)

def clean_hair(layer):
    """PixelLab sometimes leaves a few teal pixels in light hair; repaint them in the hair's own light/dark tone."""
    a = layer.copy()
    rgb = np.ascontiguousarray(a[:, :, :3])
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    h, sat, v = hsv[:, :, 0].astype(int), hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
    on = a[:, :, 3] > 0
    bad = on & (h >= 50) & (h <= 110) & (sat >= 25)
    good = on & ~bad
    if not bad.any() or good.sum() < 20:
        return layer
    gv = v[good]
    light = np.median(rgb[good & (v >= np.percentile(gv, 60))], axis=0)
    dark = np.median(rgb[good & (v <= np.percentile(gv, 35))], axis=0)
    a[:, :, :3][bad & (v >= 150)] = light.astype(np.uint8)
    a[:, :, :3][bad & (v < 150)] = dark.astype(np.uint8)
    return a

def frames_for(k):
    char = k["lik"]
    order, idx = index(char)
    bare = anim_dir(char, "bare")
    n = len([f for f in os.listdir(bare) if f.endswith(".png")])
    layers, missing = [], []
    for pos, key in enumerate(k["sloj"]):
        it = idx.get(key)
        if it is None:
            missing.append(key); continue
        slot = "brada" if key[:8] in BRADE else it["slot"]
        if RIDING and slot in ("held", "hands"):  # hands are on the handlebars while riding
            continue
        d = anim_dir(char, it["folder"])
        if d is None:
            missing.append(key); continue
        rank = order.index("hair") + 0.5 if slot == "brada" else order.index(slot)
        layers.append((rank, pos, key, slot, d, f"{R}/{char}/{it['folder']}/rotations/east.png"))
    layers.sort(key=lambda t: (t[0], t[1]))
    head = next((t for t in layers if t[3] == "head"), None)
    staffs = {}
    for _, _, key, slot, d, rotp in layers:
        if key in STAPOVI and os.path.exists(rotp):
            raw = [rgba(f"{d}/frame_{i:03d}.png") for i in range(n)]
            rot_top = np.nonzero(rgba(f"{R}/{char}/bare/rotations/east.png")[:, :, 3] > 0)[0].min()
            bobs = [int(np.nonzero(rgba(f"{bare}/frame_{i:03d}.png")[:, :, 3] > 0)[0].min() - rot_top) for i in range(n)]
            staffs[key] = staff_track(bridge_gaps(rgba(rotp)), raw, bobs)
    # a hair covers the crown if it does so in any frame; then it is trimmed in every frame
    full_hair = {}
    for _, _, key, slot, d, _r in layers:
        if slot == "hair":
            full_hair[key] = max(_h.crown_cover(rgba(f"{bare}/frame_{i:03d}.png")[:, :, 3], rgba(f"{d}/frame_{i:03d}.png")) for i in range(n)) >= 0.6
    out = []
    for i in range(n):
        base = rgba(f"{bare}/frame_{i:03d}.png")
        if k.get("oci"):
            import oci as _oci
            base = _oci.recolour_eyes(base, k["oci"])
        body = base[:, :, 3] > 0
        im = Image.new("RGBA", (base.shape[1], base.shape[0]), (0, 0, 0, 0))
        for _, _, key, slot, d, _r in layers:
            if key in staffs and key not in STAP_SPRIJEDA:
                im.alpha_composite(Image.fromarray(staffs[key][i]))
        im.alpha_composite(Image.fromarray(base))
        hat = rgba(f"{head[4]}/frame_{i:03d}.png") if head else None
        for _, _, key, slot, d, _r in layers:
            if key in STAPOVI:
                if key in STAP_SPRIJEDA and key in staffs:
                    im.alpha_composite(Image.fromarray(staffs[key][i]))
                continue
            L = rgba(f"{d}/frame_{i:03d}.png")
            if slot == "hair":
                L = clean_hair(L)
                if head is not None and head[2][:8] in SKRIVA_KOSU:
                    continue
                im = Image.fromarray(_h.trim_crown(np.array(im), base[:, :, 3], L, full=full_hair.get(key)))
            if slot == "hair" and head is not None:
                L = clip_hair(L, hat)
            if slot not in ("hands", "held"):
                L = drop_strays(L, body)
            if key[:8] in _h.OCISTI_TIRKIZ:
                L = _h.clean_teal(L)
            if RIDING and slot == "back":
                L = keep_behind(L, base[:, :, 3] > 0)
            im.alpha_composite(Image.fromarray(L))
            body = body | (L[:, :, 3] > 0)
        if any(t[3] == "top" for t in layers):
            im = fill_underwear(im, base)
        out.append(im)
    return out, missing

S = 2
F = "/usr/share/fonts/truetype/dejavu/"
f_lab = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 15)
f_title = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 28)
results = []
for k in KOMPLETI:
    fr, miss = frames_for(k)
    results.append((k, fr))
    if miss:
        print("missing", k["lik"], k["ime"], miss)
bb = None
for _, fr in results:
    for f in fr:
        b = f.getchannel("A").getbbox()
        bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
bb = (bb[0] - 4, bb[1] - 4, bb[2] + 4, bb[3] + 4)
w, h = (bb[2] - bb[0]) * S, (bb[3] - bb[1]) * S
BG = (243, 238, 228)
for n_, (k, fr) in enumerate(results):
    gif = []
    for f in fr:
        c = f.crop(bb).resize((w, h), Image.NEAREST)
        g = Image.new("RGB", (w + 16, h + 16), BG); g.paste(c, (8, 8), c); gif.append(g)
    name = f"{n_ + 1:02d}_{k['lik']}_{k['ime']}".replace(" ", "_")
    gif[0].save(f"{OUT}/{name}.gif", save_all=True, append_images=gif[1:], duration=100, loop=0)
# contact sheet: 4 frames per komplet, 2 kompleti per row
pick = [0, 2, 4, 6]
cols = 2
cell_w = len(pick) * w + 30
rows = (len(results) + cols - 1) // cols
sheet = Image.new("RGB", (cols * cell_w + 40, 80 + rows * (h + 40)), BG)
d = ImageDraw.Draw(sheet)
d.text((20, 20), f"{len(results)} kompleta u animaciji: {'vožnja' if RIDING else 'hod udesno'}", font=f_title, fill=(40, 36, 32))
for n_, (k, fr) in enumerate(results):
    x0 = 20 + (n_ % cols) * cell_w
    y0 = 80 + (n_ // cols) * (h + 40)
    for j, p in enumerate(pick):
        if p >= len(fr):
            continue
        c = fr[p].crop(bb).resize((w, h), Image.NEAREST)
        sheet.paste(c, (x0 + j * w, y0), c)
    d.text((x0 + 4, y0 + h + 4), f"{'M' if k['lik'] == 'hodocasnik' else 'Ž'} · {k['ime']}", font=f_lab, fill=(40, 36, 32))
sheet.save(f"{OUT}/kompleti_{'voznja' if RIDING else 'hod'}{('_' + sys.argv[4]) if len(sys.argv) > 4 else ''}.png")
print("ok", sheet.size, (w, h))
