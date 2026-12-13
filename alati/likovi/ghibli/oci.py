"""Eye colour as a palette swap on the bare base (the base's only greenish pixels are the irises)."""
import numpy as np
import cv2

BOJE = {"plave": 108, "zelene": None, "smeđe": 15, "sive": 108}  # OpenCV hue (0-179); None = keep

def recolour_eyes(base, boja):
    if not boja or BOJE.get(boja) is None:
        return base
    a = base.copy()
    rgb = np.ascontiguousarray(a[:, :, :3])
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    h, s, v = hsv[:, :, 0].astype(int), hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
    eye = (a[:, :, 3] > 0) & (h >= 18) & (h <= 99) & (s >= 30)
    if not eye.any():
        return base
    hsv2 = hsv.copy()
    hsv2[:, :, 0][eye] = BOJE[boja]
    sat = 40 if boja == "sive" else 150
    hsv2[:, :, 1][eye] = np.clip(np.maximum(s[eye], sat), 0, 255)
    hsv2[:, :, 2][eye] = np.clip(v[eye] * 1.12 + 10, 0, 255)
    new = cv2.cvtColor(hsv2, cv2.COLOR_HSV2RGB)
    a[:, :, :3][eye] = new[eye]  # only the iris pixels; the HSV round trip would shift every other colour
    return a
