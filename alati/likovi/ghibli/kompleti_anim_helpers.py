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

