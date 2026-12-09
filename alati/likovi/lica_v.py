"""Lice chibija (stil A) nacrtano oblicima umjesto pojedinačnih piksela: oči sa šarenicom, zjenicom i odsjajima,
obrve kao potez, usta, rumenilo i sjena kapka. Koristi se u gušćim stilovima (CV.vektor_lice), gdje se lice crta
u više piksela platna po pikselu lika. Mjesta i veličine prate pikselne oči iz lica.py (EYES_F, EYES_S, BROW_*)."""
import math
import numpy as np
from px2 import CV, M, hx, mix, q, dark, light, sell, ell, disc, taper, bez, mirror

EYE_K = '#241a24'
WHITE = '#f6f4ee'
G = 'glava'


def _boje(oci):
    I = hx(oci)
    return dict(K=EYE_K, D=dark(I, 0.6), I=I, L=light(I, 0.35), Z=q(mix(dark(I, 0.45), hx(EYE_K), 0.55)))


def _add(r, m, col, slot='lice', **kw):
    r.add(m, col, G, slot, ol=False, sh=None, **kw)


def _oko(r, X0, X1, Y0, Y1, c, zrcali, zensko, bocno=False):
    """Jedno oko u okviru [X0, X1] x [Y0, Y1] (pikseli lika). zrcali: dodaj i desno oko (sprijeda)."""
    cx, cy = (X0 + X1) / 2, (Y0 + Y1) / 2
    a, b = (X1 - X0) / 2, (Y1 - Y0) / 2
    both = (lambda m: m | mirror(m)) if zrcali else (lambda m: m)
    # obrub i kapak: ravniji gore, obliji dolje
    out = sell(cx, cy, a, b, 3.4, 2.1)
    _add(r, both(out), c['K'])
    # šarenica: deblji kapak gore, tanji obrub sa strane i dolje
    lid, side, bot = (1.05 if zensko else 0.95), 0.55, 0.62
    if bocno:   # sa strane: oko je otvoreno prema stražnjoj strani (lijevo), obrub je sprijeda
        ix0, ix1 = X0 - 0.15, X1 - side
    else:
        ix0, ix1 = X0 + side, X1 - side
    iy0, iy1 = Y0 + lid, Y1 - bot
    icx, icy, ia, ib = (ix0 + ix1) / 2, (iy0 + iy1) / 2, (ix1 - ix0) / 2, (iy1 - iy0) / 2
    iris = sell(icx, icy, ia, ib, 2.6, 2.0) & out
    _add(r, both(iris), c['I'], grad=(iy0, iy1, [c['D'], c['D'], c['I'], c['L']]))
    # zjenica: tamnija, u gornjoj polovici šarenice
    zj = ell(icx + (0.15 if bocno else 0), icy - ib * 0.22, ia * 0.5, ib * 0.5) & iris
    _add(r, both(zj), c['Z'])
    # odsjaji: veliki gore prema van (prema svjetlu), mali dolje
    hx_ = icx + ia * (0.38 if not bocno else 0.2)
    _add(r, both(disc(hx_, icy - ib * 0.42, 0.62 if zensko else 0.56) & out), WHITE)
    _add(r, both(disc(icx - ia * 0.42, icy + ib * 0.5, 0.32 if zensko else 0.28) & iris), WHITE)
    if zensko and CV.detalji >= 2:   # gornje trepavice
        if bocno:
            gt = taper((X1 - 1.4, Y0 + 0.35), (X1 - 1.0, Y0 - 0.75), 0.5, 0.25)
        else:
            gt = taper((X0 + 1.3, Y0 + 0.35), (X0 + 0.7, Y0 - 0.8), 0.5, 0.25) | taper((X0 + 2.5, Y0 + 0.3), (X0 + 2.2, Y0 - 0.75), 0.45, 0.25)
        _add(r, both(gt), c['K'])
    if zensko and CV.detalji:   # donje trepavice na vanjskom kutu
        if bocno:
            dl = taper((X1 - 0.6, Y1 - 0.5), (X1 + 0.1, Y1 + 0.2), 0.45, 0.25)
        else:
            dl = taper((X0 + 0.45, Y1 - 0.9), (X0 - 0.45, Y1 - 0.1), 0.5, 0.25) | taper((X0 + 0.9, Y1 - 0.35), (X0 + 0.35, Y1 + 0.35), 0.4, 0.2)
        _add(r, both(dl), c['K'])
    if zensko:   # trepavica na vanjskom kutu
        if bocno:
            fl = taper((X1 - 0.45, Y0 + 0.5), (X1 + 0.75, Y0 - 0.75), 0.85, 0.3)
        else:
            fl = taper((X0 + 0.5, Y0 + 0.55), (X0 - 1.45, Y0 - 0.65), 0.95, 0.3)
            fl |= taper((X0 + 0.2, Y0 + 1.3), (X0 - 0.9, Y0 + 0.75), 0.6, 0.25)
        _add(r, both(fl), c['K'])


def _obrva(r, pts, w0, w1, col, zrcali):
    m = bez(pts[0], pts[1], pts[2], w0, w1)
    _add(r, m | mirror(m) if zrcali else m, col)


def lice(r, oci, obrve):
    st, sex = r.st, r.sex
    f = sex == 'f'
    c = _boje(oci)
    BR = dark(hx(obrve), 0.85)
    if not r.side:
        x0, y0 = 22, 31 + st.oy
        if f:
            _oko(r, x0, x0 + 5, y0, y0 + 8, c, True, True)
            _obrva(r, [(x0 - 0.6, y0 - 2.6), (x0 + 1.4, y0 - 5.0), (x0 + 4.4, y0 - 3.7)], 0.75, 0.95, BR, True)
        else:
            _oko(r, x0, x0 + 4, y0, y0 + 7, c, True, False)
            _obrva(r, [(x0 - 0.7, y0 - 2.4), (x0 + 1.4, y0 - 3.4), (x0 + 3.7, y0 - 3.1)], 0.9, 1.75, BR, True)
    else:
        fx = int(math.floor(r.HX + r.hcx + r.rxs - 0.5))
        iy = int(math.floor(r.HY + r.hcy))
        x0, y0 = fx - 5, iy - 1
        if f:
            _oko(r, x0, x0 + 3, y0, y0 + 7, c, False, True, bocno=True)
            _obrva(r, [(x0 - 0.6, y0 - 3.2), (x0 + 1.0, y0 - 4.8), (x0 + 2.7, y0 - 3.6)], 0.7, 0.8, BR, False)
        else:
            _oko(r, x0, x0 + 3, y0, y0 + 6, c, False, False, bocno=True)
            _obrva(r, [(x0 - 0.7, y0 - 2.4), (x0 + 1.0, y0 - 3.3), (x0 + 2.9, y0 - 3.0)], 0.9, 1.6, BR, False)


def koza(r, S):
    """Nos, usta, rumenilo i sjena kapka, kao u lica.koza za stil A."""
    st, f = r.st, r.f
    shade = dark(S, 0.86)
    if f:
        lip = q(mix(S, (196, 72, 96), 0.55))
        lip2 = q(mix(S, (226, 120, 132), 0.45))
    else:
        lip = q(mix(S, (128, 52, 52), 0.42))
    blush = q(mix(S, (238, 118, 130), 0.42 if f else 0.22))
    shadow_eye = q(mix(S, (150, 92, 140), 0.28))
    sym = lambda m: m | mirror(m)
    D = CV.detalji
    kapak = q(mix(S, (120, 70, 110), 0.3))
    if D and not r.side:   # kapak iznad oka i blaga sjena ispod oka
        oy = st.oy
        x0, y0, w, h = (22, 31 + oy, 5, 8) if f else (22, 31 + oy, 4, 7)
        _add(r, sym(bez((x0 + 0.3, y0 - (1.55 if f else 0.95)), (x0 + w / 2, y0 - (2.15 if f else 1.6)), (x0 + w - 0.2, y0 - (1.45 if f else 0.9)), 0.45, 0.4)), kapak, 'koza')
        _add(r, sym(bez((x0 + 0.7, y0 + h + 0.45), (x0 + w / 2, y0 + h + 0.95), (x0 + w - 0.5, y0 + h + 0.4), 0.42, 0.42)), dark(S, 0.9), 'koza')
    if not r.side:
        oy = st.oy
        _add(r, ell(32.5, 38.7 + oy, 0.62, 0.42), shade, 'koza')                                   # nos
        if D:   # odsjaj na vrhu nosa
            _add(r, disc(32.0, 38.15 + oy, 0.34), light(S, 0.55), 'koza')
        _add(r, sym(taper((16.5, 33.4 + oy), (16.5, 34.8 + oy), 0.8, 0.6)), shade, 'koza')         # uho
        if f:
            cy = 41.0 + oy
            usta = ell(32, cy, 1.75, 1.45) & (CV.PCY >= cy - 0.25 - 0.45 * ((CV.PCX - 32) / 1.75) ** 2)
            _add(r, usta, lip, 'koza')
            _add(r, ell(32, cy + 0.95, 0.85, 0.42) & usta, lip2, 'koza')
            _add(r, sym(ell(20.3, 39.6 + oy, 1.7, 0.72)), blush, 'koza')
            _add(r, sym(bez((21.9, 30.9 + oy), (24.5, 29.9 + oy), (27.1, 30.6 + oy), 0.55, 0.45)), shadow_eye, 'koza')
            if D:   # crtice rumenila i odsjaj na donjoj usni
                cr = q(mix(blush, (214, 70, 96), 0.45))
                _add(r, sym(M() | taper((19.2, 40.2 + oy), (19.8, 39.0 + oy), 0.42, 0.42) | taper((20.3, 40.2 + oy), (20.9, 39.0 + oy), 0.42, 0.42) | taper((21.4, 40.2 + oy), (22.0, 39.0 + oy), 0.42, 0.42)), cr, 'koza')
                _add(r, disc(32.55, cy + 0.95, 0.3) & usta, light(lip2, 0.5), 'koza')
        else:
            _add(r, bez((30.3, 40.3 + oy), (32.0, 42.0 + oy), (33.7, 40.3 + oy), 0.75, 0.75), lip, 'koza')
            _add(r, sym(ell(20.9, 39.6 + oy, 1.3, 0.62)), blush, 'koza')
            if D:   # crtice rumenila i sjena donje usne
                cr = q(mix(blush, (200, 80, 90), 0.4))
                _add(r, sym(taper((20.2, 40.1 + oy), (20.7, 39.1 + oy), 0.4, 0.4) | taper((21.3, 40.1 + oy), (21.8, 39.1 + oy), 0.4, 0.4)), cr, 'koza')
                _add(r, taper((31.4, 42.75 + oy), (32.6, 42.75 + oy), 0.42, 0.42), q(mix(S, lip, 0.4)), 'koza')
    else:
        fx = int(math.floor(r.HX + r.hcx + r.rxs - 0.5))
        iy = int(math.floor(r.HY + r.hcy))
        ix = int(math.floor(r.HX + r.hcx))
        # uho
        _add(r, bez((ix - 1.4, iy + 2.6), (ix - 2.4, iy + 4.0), (ix - 0.6, iy + 5.6), 0.75, 0.6), shade, 'koza')
        _add(r, taper((ix - 0.5, iy + 3.4), (ix - 0.5, iy + 4.6), 0.7, 0.6), dark(S, 0.72), 'koza')
        _add(r, ell(fx + 1.25, iy + 6.6, 0.85, 0.8), S, 'koza')                                    # nos
        if D:   # kapak, nosnica, odsjaj nosa i crtice rumenila
            x0, y0 = fx - 5, iy - 1
            _add(r, bez((x0 + 0.1, y0 - (1.5 if f else 0.95)), (x0 + 1.5, y0 - (2.0 if f else 1.5)), (x0 + 2.9, y0 - (1.3 if f else 0.85)), 0.42, 0.38), kapak, 'koza')
            _add(r, disc(fx + 0.55, iy + 7.15, 0.3), dark(S, 0.74), 'koza')
            _add(r, disc(fx + 1.3, iy + 6.2, 0.3), light(S, 0.55), 'koza')
            bx = fx - (5.6 if f else 5.4)
            cr = q(mix(blush, (214, 70, 96), 0.45))
            _add(r, taper((bx - 0.6, iy + 9.1), (bx - 0.1, iy + 8.1), 0.4, 0.4) | taper((bx + 0.4, iy + 9.1), (bx + 0.9, iy + 8.1), 0.4, 0.4), cr, 'koza')
        if f:
            _add(r, ell(fx - 1.6, iy + 9.95, 0.75, 0.62), lip, 'koza')
            _add(r, ell(fx - 1.5, iy + 10.4, 0.5, 0.3), lip2, 'koza')
            _add(r, ell(fx - 5.6, iy + 8.6, 1.4, 0.62), blush, 'koza')
            _add(r, bez((fx - 5.3, iy - 1.6), (fx - 4.3, iy - 2.2), (fx - 3.2, iy - 1.7), 0.5, 0.4), shadow_eye, 'koza')
        else:
            _add(r, bez((fx - 3.4, iy + 10.5), (fx - 2.1, iy + 10.7), (fx - 1.6, iy + 9.6), 0.75, 0.7), lip, 'koza')
            _add(r, ell(fx - 5.4, iy + 8.6, 1.0, 0.55), blush, 'koza')
