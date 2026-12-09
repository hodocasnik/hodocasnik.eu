"""Pixel-art toolkit s promjenjivom veličinom platna i dijelovima označenim slojem."""
import math
import numpy as np
from scipy import ndimage as ndi


class _CV:
    """Platno lika. W i H su u pikselima lika; R je broj piksela platna po pikselu lika (1 = pikselni stil).
    T: debljina tankog detalja (šav, rub, crta) u pikselima platna; OL: debljina obrisa; nacin: kako se sjenča dio
    ('px' pojasevi kao u pikselnom stilu, 'meko' meki prijelazi, 'cel' tri čista tona); tocka: polumjer točke
    za pojedinačne piksele detalja (0 = kvadrat piksela); vektor_lice: oči, obrve i usta crtaju se oblicima."""
    R, T, OL, nacin, tocka, vektor_lice, detalji, kvant = 1, 1, 1, 'px', 0.0, False, False, 1

    def stil(self, R=1, T=1, OL=1, nacin='px', tocka=0.0, vektor_lice=False, detalji=False, kvant=1):
        """detalji: dodatni sitni detalji za gušće stilove; 1 = prvih deset (kapci, rumenilo, prsti, šavovi, pramenovi,
        sjaj obuće...), 2 = i drugih deset (trepavice, brada, aureola, štap, ruksak, remen, đon, traperice, veo, križ)."""
        self.R, self.T, self.OL, self.nacin, self.tocka, self.vektor_lice, self.detalji = R, T, OL, nacin, tocka, vektor_lice, detalji
        # kvant: glavni dijelovi (s obrisom) poravnaju se na mrežu od kvant piksela platna (pikseli HD),
        # a sitni detalji bez obrisa ostaju glatki
        self.kvant = kvant

    def set(self, W, H):
        R = self.R
        self.W, self.H = W, H
        self.NW, self.NH = W * R, H * R
        YY, XX = np.mgrid[0:H * R, 0:W * R]
        self.PCX = (XX + 0.5) / R
        self.PCY = (YY + 0.5) / R
        # cjelobrojne koordinate piksela lika (za uzorke tkanine) i piksela platna
        self.XX = XX // R
        self.YY = YY // R
        self.IX, self.IY = XX, YY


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
    return np.zeros((CV.NH, CV.NW), bool)


def _span(a, b):
    """Raspon indeksa platna za piksele lika a..b; crta široka jedan piksel postaje tanka (T)."""
    R = CV.R
    if a == b and R > 1:
        c = a * R + R // 2
        return c - CV.T // 2, c - CV.T // 2 + CV.T
    return a * R, (b + 1) * R


def rect(x0, y0, x1, y1):
    m = M()
    x0, x1 = sorted((int(math.floor(x0)), int(math.floor(x1))))
    y0, y1 = sorted((int(math.floor(y0)), int(math.floor(y1))))
    (i0, i1), (j0, j1) = _span(x0, x1), _span(y0, y1)
    m[max(0, j0):min(CV.NH, j1), max(0, i0):min(CV.NW, i1)] = True
    return m


def mirror(m):
    return m[:, ::-1].copy()


def sym(m):
    return m | mirror(m)


def pts(lst):
    m = M()
    R, r = CV.R, CV.tocka
    for x, y in lst:
        x, y = int(math.floor(x)), int(math.floor(y))
        if not (0 <= x < CV.W and 0 <= y < CV.H):
            continue
        if R == 1 or r <= 0:
            m[y * R:(y + 1) * R, x * R:(x + 1) * R] = True
            continue
        # okrugla točka: susjedne točke se stapaju u glatku crtu
        a, b = int(math.floor((x + 0.5 - r) * R)), int(math.ceil((x + 0.5 + r) * R))
        c, d = int(math.floor((y + 0.5 - r) * R)), int(math.ceil((y + 0.5 + r) * R))
        a, c = max(0, a), max(0, c)
        sub = (CV.PCX[c:d, a:b] - x - 0.5) ** 2 + (CV.PCY[c:d, a:b] - y - 0.5) ** 2 <= r * r
        m[c:d, a:b] |= sub
    return m


def sell(cx, cy, a, b, n_gore=2.0, n_dolje=None):
    """Superelipsa: n > 2 daje ravnije stranice i zaobljene kutove; donja polovica može imati drugi n."""
    u, v = np.abs((CV.PCX - cx) / a), np.abs((CV.PCY - cy) / b)
    nd = n_dolje or n_gore
    return np.where(CV.PCY < cy, u ** n_gore + v ** n_gore, u ** nd + v ** nd) <= 1.0


def bez(p0, p1, p2, w0, w1, n=10):
    """Potez duž kvadratne Bezierove krivulje, širina od w0 do w1."""
    m = M()
    pt = lambda t: ((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])
    for i in range(n):
        a, b = i / n, (i + 1) / n
        m |= taper(pt(a), pt(b), w0 + (w1 - w0) * a, w0 + (w1 - w0) * b)
    return m


def zrno(m):
    """Uzorak po pikselima lika: u gušćim stilovima svaki piksel uzorka postaje okrugla točkica."""
    if CV.R == 1 or CV.tocka <= 0:
        return m
    fx, fy = CV.PCX % 1.0 - 0.5, CV.PCY % 1.0 - 0.5
    return m & (fx * fx + fy * fy <= 0.42 * 0.42)


def ell(cx, cy, rx, ry):
    return ((CV.PCX - cx) / rx) ** 2 + ((CV.PCY - cy) / ry) ** 2 <= 1.0


def disc(cx, cy, r):
    return (CV.PCX - cx) ** 2 + (CV.PCY - cy) ** 2 <= r * r


def poly(p):
    inside = M()
    n = len(p)
    # računa se samo u okviru mnogokuta (isti rezultat, brže na gustom platnu)
    R = CV.R
    xs, ys = [v[0] for v in p], [v[1] for v in p]
    i0, i1 = max(0, int(math.floor(min(xs) * R)) - 1), min(CV.NW, int(math.ceil(max(xs) * R)) + 1)
    j0, j1 = max(0, int(math.floor(min(ys) * R)) - 1), min(CV.NH, int(math.ceil(max(ys) * R)) + 1)
    if i0 >= i1 or j0 >= j1:
        return inside
    PCX, PCY = CV.PCX[j0:j1, i0:i1], CV.PCY[j0:j1, i0:i1]
    sub = inside[j0:j1, i0:i1]
    for i in range(n):
        x1, y1 = p[i]
        x2, y2 = p[(i + 1) % n]
        if y1 == y2:
            continue
        cond = (y1 > PCY) != (y2 > PCY)
        xint = (x2 - x1) * (PCY - y1) / (y2 - y1) + x1
        sub ^= cond & (PCX < xint)
    return inside


def taper(p0, p1, w0, w1):
    if CV.R > 1:   # u gušćim stilovima tanka crta ne smije biti uža od piksela platna, inače se raspadne
        w0, w1 = max(w0, 1.15 / CV.R), max(w1, 1.15 / CV.R)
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
    """Pomak za dx, dy tankih koraka (u pikselnom stilu jedan piksel, u gušćim stilovima T piksela platna)."""
    return ishift(m, dx * CV.T, dy * CV.T)


def ishift(m, dx, dy):
    dx, dy = int(round(dx)), int(round(dy))
    H, W = m.shape
    r = np.zeros_like(m)
    ys = slice(max(0, dy), H + min(0, dy))
    yd = slice(max(0, -dy), H + min(0, -dy))
    xs = slice(max(0, dx), W + min(0, dx))
    xd = slice(max(0, -dx), W + min(0, -dx))
    r[ys, xs] = m[yd, xd]
    return r


def _krug(r):
    k = int(math.ceil(r))
    yy, xx = np.mgrid[-k:k + 1, -k:k + 1]
    return xx * xx + yy * yy <= r * r + 0.3


def idilate(m, r):
    """Proširenje maske za r piksela platna (okruglo); r = 1 je križ kao u pikselnom stilu."""
    if r <= 0:
        return m.copy()
    if r == 1:
        return m | ishift(m, 1, 0) | ishift(m, -1, 0) | ishift(m, 0, 1) | ishift(m, 0, -1)
    out = np.zeros_like(m)
    if not m.any():
        return out
    y0, y1, x0, x1 = _okvir(m, int(math.ceil(r)) + 1)
    d = ndi.distance_transform_edt(~m[y0:y1, x0:x1])
    out[y0:y1, x0:x1] = d * d <= r * r + 0.3
    return out


def dilate(m):
    return idilate(m, CV.T)


def erode(m):
    if CV.T == 1:
        return m & ishift(m, 1, 0) & ishift(m, -1, 0) & ishift(m, 0, 1) & ishift(m, 0, -1)
    out = np.zeros_like(m)
    if not m.any():
        return out
    y0, y1, x0, x1 = _okvir(m, 1)
    d = ndi.distance_transform_edt(m[y0:y1, x0:x1])
    out[y0:y1, x0:x1] = d * d > CV.T * CV.T + 0.3
    return out


def edge(m, side):
    """Rubni pikseli maske: 'l','r','t','b'."""
    d = {'l': (1, 0), 'r': (-1, 0), 't': (0, 1), 'b': (0, -1)}[side]
    return m & ~shift(m, *d)


class Part:
    """Maska + boja. sh: strana sjene ('r','l','b' ili None), k: širina sjene,
    hl: strana svjetla (1px), extra: [(maska, boja)] detalji unutar maske."""

    def __init__(self, mask, color, ol=True, sh='r', k=1, hl=None, extra=None, olclip=None,
                 sh2=None, pas='tijelo', slot='koza', olcol=None, k2=1, deep=False, grad=None):
        self.mask = mask
        self.grad = grad   # (y0, y1, [boje]): okomiti prijelaz boja (šarenica)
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


def kvantiziraj(m, k=None):
    """Maska poravnata na mrežu k×k piksela platna: ćelija je unutra ako je više od pola nje unutra."""
    k = k or CV.kvant
    if k <= 1:
        return m
    H, W = m.shape
    b = m.reshape(H // k, k, W // k, k).mean((1, 3)) > 0.5
    return np.repeat(np.repeat(b, k, 0), k, 1)


def _okvir(m, pad):
    ys, xs = np.nonzero(m.any(1))[0], np.nonzero(m.any(0))[0]
    return (max(0, ys[0] - pad), min(m.shape[0], ys[-1] + 1 + pad), max(0, xs[0] - pad), min(m.shape[1], xs[-1] + 1 + pad))


def _meko(F, m, s):
    """Zamuti boje unutar maske (normalizirano), tako da pojasevi sjene prelaze meko, a rub maske ostane oštar."""
    mm = m.astype(np.float32)
    w = np.maximum(ndi.gaussian_filter(mm, s), 1e-4)
    for k in range(3):
        F[..., k] = ndi.gaussian_filter(F[..., k] * mm, s) / w
    return F


SAVOVI = ('gornji', 'donji', 'ogrtac', 'prsluk', 'pregaca')


def savovi(m, c):
    """Šav uz donji rub odjeće (porub, rukav, nogavica): isprekidana crta jedan piksel lika iznad ruba."""
    R = CV.R
    th = max(1, int(round(R * 0.3)))
    red = (m & ~ishift(m, 0, -(R + th))) & ishift(m, 0, -R)
    red &= ishift(m, R, 0) & ishift(m, -R, 0)
    crt = ((np.arange(m.shape[1])[None, :] // max(1, R // 2)) % 3) != 2
    lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
    return red & crt, (dark(c, 0.72) if lum > 150 else light(c, 0.34))


def compose(parts, img=None):
    H, W = CV.NH, CV.NW
    R, nac = CV.R, CV.nacin
    if img is None:
        img = np.zeros((H, W, 4), np.uint8)
    dw = max(1, int(round(R * (0.5 if R > 1 else 1))))   # najdublja sjena uz rub
    for p in parts:
        m = p.mask
        if m is None or not m.any():
            continue
        if CV.kvant > 1 and p.ol:
            m = kvantiziraj(m)
            if not m.any():
                continue
        c = q(p.color)
        if p.ol:
            ring = idilate(m, CV.OL) & ~m
            if CV.kvant > 1:
                ring = kvantiziraj(ring | m) & ~m
            if p.olclip is not None:
                ring &= ~p.olclip
            oc = q(hx(p.olcol)) if p.olcol is not None else olc(c)
            img[ring, :3] = oc
            img[ring, 3] = 255
        boje = [(m, c)]   # redom: osnova, sjene, odsjaj
        if p.grad:   # okomiti prijelaz: u pikselima pojasevi, u mekom stilu postupno
            gy0, gy1, gc = p.grad
            gc = [q(hx(x)) for x in gc]
            t = np.clip((CV.PCY - gy0) / (gy1 - gy0), 0, 1)
            kq = np.round(t * (len(gc) - 1)).astype(int)
            boje = [(m & (kq == i), gc[i]) for i in range(len(gc))]
        for sh, k in ((p.sh, p.k), (p.sh2, p.k2)):
            if not sh:
                continue
            kk = k * R
            d = {'r': (-kk, 0), 'l': (kk, 0), 'b': (0, -kk), 't': (0, kk)}.get(sh)
            if d:
                boje.append((m & ~ishift(m, *d), dark(c)))
        if p.deep and p.sh in ('r', 'l') and p.k >= 2 and nac != 'cel':
            boje.append((m & ~ishift(m, -dw if p.sh == 'r' else dw, 0), dark(c, 0.6)))
        if p.hl:
            if nac == 'px':
                e = edge(m, p.hl) & ~edge(m, 'b')
                if p.sh:
                    e &= ~(m & ~shift(m, {'r': -1, 'l': 1}.get(p.sh, 0), 0))
            else:   # širi odsjaj na osvijetljenoj strani (meko ga razlije, crtić ga ostavi kao crticu)
                hw = int(round(R * (0.9 if nac == 'meko' else 0.7)))
                d = {'l': (hw, 0), 'r': (-hw, 0), 't': (0, hw), 'b': (0, -hw)}[p.hl]
                e = m & ~ishift(m, *d) & ishift(m, 0, -R) & ishift(m, 0, R)
                if p.sh:
                    e &= ~(m & ~ishift(m, {'r': -2 * R, 'l': 2 * R}.get(p.sh, 0), 0))
            boje.append((e, light(c, 0.22 if nac == 'px' else 0.3)))
        if nac == 'meko':
            y0, y1, x0, x1 = _okvir(m, int(2.6 * R) + 2)
            F = np.zeros((y1 - y0, x1 - x0, 3), np.float32)
            for bm, bc in boje:
                F[bm[y0:y1, x0:x1]] = bc
            mc = m[y0:y1, x0:x1]
            F = _meko(F, mc, 0.85 * R)
            if p.grad:
                tt = t[y0:y1, x0:x1][mc] * (len(gc) - 1)
                i0 = np.minimum(np.floor(tt).astype(int), len(gc) - 2)
                fr = (tt - i0)[:, None]
                G = np.array(gc, np.float32)
                F[mc] = G[i0] * (1 - fr) + G[i0 + 1] * fr
            reg = img[y0:y1, x0:x1]
            reg[mc, :3] = q(F[mc])
        else:
            for bm, bc in boje:
                img[bm, :3] = bc
        img[m, 3] = 255
        if CV.detalji and p.ol and p.slot in SAVOVI and p.pas != 'daleko' and m.sum() >= 60 * R * R:
            s_, c_ = savovi(m, c)
            img[s_, :3] = c_
        for em, ec in p.extra:
            em = em & m
            img[em, :3] = q(hx(ec))
    return img


def over(dst, src):
    """Alpha-over za neprozirne/prozirne piksele (bez poluprozirnosti)."""
    a = src[..., 3] > 0
    dst[a] = src[a]
    return dst
