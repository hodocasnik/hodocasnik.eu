"""Pixel-art toolkit s promjenjivom veličinom platna i dijelovima označenim slojem."""
import math
import numpy as np


class _CV:
    def set(self, W, H):
        self.W, self.H = W, H
        self.YY, self.XX = np.mgrid[0:H, 0:W]
        self.PCX = self.XX + 0.5
        self.PCY = self.YY + 0.5


CV = _CV()
CV.set(48, 64)


def hx(h):
    if isinstance(h, str):
        h = h.lstrip('#')
        return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
    return np.array(h, float)


def mix(a, b, t):
    return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t


def q(c):
    return np.clip(np.round(np.asarray(c, float)), 0, 255)


def dark(c, f=0.74):
    return q(mix(np.asarray(c, float) * f, (50, 35, 85), 0.14))


def deep(c):
    return dark(dark(c, 0.8), 0.8)


def light(c, t=0.3):
    return q(mix(c, (255, 248, 225), t))


def olc(c):
    return q(mix(np.asarray(c, float) * 0.32, (22, 16, 32), 0.55))


def far(c):
    return q(mix(hx(c) * 0.8, (40, 30, 70), 0.12))


def M():
    return np.zeros((CV.H, CV.W), bool)


def rect(x0, y0, x1, y1):
    m = M()
    x0, x1 = sorted((int(math.floor(x0)), int(math.floor(x1))))
    y0, y1 = sorted((int(math.floor(y0)), int(math.floor(y1))))
    m[max(0, y0):min(CV.H, y1 + 1), max(0, x0):min(CV.W, x1 + 1)] = True
    return m


def mirror(m):
    return m[:, ::-1].copy()


def sym(m):
    return m | mirror(m)


def pts(lst):
    m = M()
    for x, y in lst:
        x, y = int(math.floor(x)), int(math.floor(y))
        if 0 <= x < CV.W and 0 <= y < CV.H:
            m[y, x] = True
    return m


def ell(cx, cy, rx, ry):
    return ((CV.PCX - cx) / rx) ** 2 + ((CV.PCY - cy) / ry) ** 2 <= 1.0


def disc(cx, cy, r):
    return (CV.PCX - cx) ** 2 + (CV.PCY - cy) ** 2 <= r * r


def poly(p):
    inside = M()
    n = len(p)
    PCX, PCY = CV.PCX, CV.PCY
    for i in range(n):
        x1, y1 = p[i]
        x2, y2 = p[(i + 1) % n]
        if y1 == y2:
            continue
        cond = (y1 > PCY) != (y2 > PCY)
        xint = (x2 - x1) * (PCY - y1) / (y2 - y1) + x1
        inside ^= cond & (PCX < xint)
    return inside


def taper(p0, p1, w0, w1):
    (x0, y0), (x1, y1) = p0, p1
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1e-6
    nx, ny = -dy / L, dx / L
    m = poly([(x0 + nx * w0 / 2, y0 + ny * w0 / 2), (x1 + nx * w1 / 2, y1 + ny * w1 / 2),
              (x1 - nx * w1 / 2, y1 - ny * w1 / 2), (x0 - nx * w0 / 2, y0 - ny * w0 / 2)])
    return m | disc(x0, y0, w0 / 2) | disc(x1, y1, w1 / 2)


def tline(p0, p1, w):
    return taper(p0, p1, w, w)


def shift(m, dx, dy):
    H, W = m.shape
    r = np.zeros_like(m)
    ys = slice(max(0, dy), H + min(0, dy))
    yd = slice(max(0, -dy), H + min(0, -dy))
    xs = slice(max(0, dx), W + min(0, dx))
    xd = slice(max(0, -dx), W + min(0, -dx))
    r[ys, xs] = m[yd, xd]
    return r


def dilate(m):
    return m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)


def erode(m):
    return m & shift(m, 1, 0) & shift(m, -1, 0) & shift(m, 0, 1) & shift(m, 0, -1)


def edge(m, side):
    """Rubni pikseli maske: 'l','r','t','b'."""
    d = {'l': (1, 0), 'r': (-1, 0), 't': (0, 1), 'b': (0, -1)}[side]
    return m & ~shift(m, *d)


class Part:
    """Maska + boja. sh: strana sjene ('r','l','b' ili None), k: širina sjene,
    hl: strana svjetla (1px), extra: [(maska, boja)] detalji unutar maske."""

    def __init__(self, mask, color, ol=True, sh='r', k=1, hl=None, extra=None, olclip=None,
                 sh2=None, pas='tijelo', slot='koza', olcol=None, k2=1, deep=False):
        self.mask = mask
        self.color = hx(color)
        self.ol = ol
        self.sh = sh
        self.k = k
        self.sh2 = sh2
        self.k2 = k2
        self.hl = hl
        self.extra = extra or []
        self.olclip = olclip
        self.pas = pas
        self.slot = slot
        self.olcol = olcol
        self.deep = deep


def compose(parts, img=None):
    H, W = CV.H, CV.W
    if img is None:
        img = np.zeros((H, W, 4), np.uint8)
    for p in parts:
        m = p.mask
        if m is None or not m.any():
            continue
        c = q(p.color)
        if p.ol:
            ring = dilate(m) & ~m
            if p.olclip is not None:
                ring &= ~p.olclip
            oc = q(hx(p.olcol)) if p.olcol is not None else olc(c)
            img[ring, :3] = oc
            img[ring, 3] = 255
        img[m, :3] = c
        img[m, 3] = 255
        for sh, k in ((p.sh, p.k), (p.sh2, p.k2)):
            if not sh:
                continue
            if sh == 'r':
                s = m & ~shift(m, -k, 0)
            elif sh == 'l':
                s = m & ~shift(m, k, 0)
            elif sh == 'b':
                s = m & ~shift(m, 0, -k)
            elif sh == 't':
                s = m & ~shift(m, 0, k)
            else:
                s = M()
            img[s, :3] = dark(c)
        if p.deep and p.sh in ('r', 'l') and p.k >= 2:
            dpx = m & ~shift(m, -1 if p.sh == 'r' else 1, 0)
            img[dpx, :3] = dark(c, 0.6)
        if p.hl:
            e = edge(m, p.hl) & ~edge(m, 'b')
            if p.sh:
                e &= ~(m & ~shift(m, {'r': -1, 'l': 1}.get(p.sh, 0), 0))
            img[e, :3] = light(c, 0.22)
        for em, ec in p.extra:
            em = em & m
            img[em, :3] = q(hx(ec))
    return img


def over(dst, src):
    """Alpha-over za neprozirne/prozirne piksele (bez poluprozirnosti)."""
    a = src[..., 3] > 0
    dst[a] = src[a]
    return dst
