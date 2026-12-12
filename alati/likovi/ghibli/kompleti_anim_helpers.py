import numpy as np
import cv2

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



# clothing items where PixelLab left a few teal outline pixels (checked by eye); see clean_teal
OCISTI_TIRKIZ = {"cc0594af", "fc12b9ca", "3139d10f"}


def clean_teal(layer, max_share=0.03):
    """Repaint the few stray teal pixels PixelLab leaves on the outline of some clothing items.

    Only clear teal counts (hue 150-210 deg, saturated) and only when it is under `max_share` of the
    item, so an item that really is teal or denim blue is never touched.
    """
    rgb = np.ascontiguousarray(layer[:, :, :3])
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    h, sat, v = hsv[:, :, 0].astype(int), hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
    on = layer[:, :, 3] > 0
    bad = on & (h >= 75) & (h <= 105) & (sat >= 60)
    good = on & ~bad
    if not bad.any() or good.sum() < 20 or bad.sum() / on.sum() > max_share:
        return layer
    a = layer.copy()
    gv = v[good]
    light = np.median(rgb[good & (v >= np.percentile(gv, 60))], axis=0)
    dark = np.median(rgb[good & (v <= np.percentile(gv, 35))], axis=0)
    a[:, :, :3][bad & (v >= 150)] = light.astype(np.uint8)
    a[:, :, :3][bad & (v < 150)] = dark.astype(np.uint8)
    return a


def crown_cover(bare_alpha, hair, rows=3):
    """Share of the top `rows` rows of the bare head that a hair layer covers (0 for beards and tonsures)."""
    ys = np.where((bare_alpha > 0).any(axis=1))[0]
    if len(ys) == 0:
        return 0.0
    sl = slice(ys.min(), ys.min() + rows)
    head = bare_alpha[sl] > 0
    return float((head & (hair[sl, :, 3] > 0)).sum() / max(1, head.sum()))


def trim_crown(canvas, bare_alpha, hair, full=None, rows=6):
    """Hide base pixels that stick out above a full head of hair.

    Some hair items sit a pixel lower than the head in a few frames, so the base's dark head outline
    shows above them. For hair that covers the crown (`full`; by default decided from this frame),
    every base pixel above the hair's top edge in its column is cleared, within the top `rows` rows
    of the head. Beards and bald-crown styles (tonsure) are not `full` and are left alone.
    """
    ys = np.where((bare_alpha > 0).any(axis=1))[0]
    if len(ys) == 0:
        return canvas
    if full is None:
        full = crown_cover(bare_alpha, hair) >= 0.6
    if not full:
        return canvas
    top = ys.min()
    ha = hair[:, :, 3] > 0
    has = ha.any(axis=0)
    first = np.where(has, ha.argmax(axis=0), 10**6)          # hair's top row in each column
    yy = np.arange(canvas.shape[0])[:, None]
    above = (yy < first[None, :]) & (yy >= top) & (yy < top + rows) & (bare_alpha > 0) & has[None, :]
    canvas[above] = 0
    return canvas
