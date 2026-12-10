"""Lica za stilove D i A: muško i žensko, sprijeda i sa strane."""
import math
from px2 import CV, hx, mix, q, dark, light
import lica_v

EYE_K = '#241a24'
WHITE = '#f6f4ee'

# Oči kao ASCII: K obrub/trepavica, D tamna šarenica, I šarenica, L svijetla šarenica, W odsjaj.
# (ox, oy) = položaj ishodišta (x0, y0) unutar crteža.
EYES_F = {
    ('D', 'm'): ((0, 0), ["KKKK",
                          "KDWK",
                          "KIDK",
                          "KILK",
                          ".KK."]),
    ('D', 'f'): ((2, 1), ["K.....",
                          ".KKKKK",
                          "..KDWK",
                          "..KDDK",
                          "..KIIK",
                          "..KILK",
                          "...KK."]),
    ('A', 'm'): ((0, 0), ["KKKK",
                          "KDWK",
                          "KDDK",
                          "KIDK",
                          "KIIK",
                          "KILK",
                          ".KK."]),
    ('A', 'f'): ((2, 1), ["K......",
                          ".KKKKKK",
                          "..KDDWK",
                          "..KDDDK",
                          "..KIDDK",
                          "..KIIIK",
                          "..KILIK",
                          "..KWIIK",
                          "...KKK."]),
}
EYES_S = {
    ('D', 'm'): ((0, 0), ["KKK",
                          "DWK",
                          "IDK",
                          "ILK",
                          "KK."]),
    ('D', 'f'): ((0, 1), ["...K",
                          "KKK.",
                          "DWK.",
                          "DDK.",
                          "IIK.",
                          "ILK.",
                          "KK.."]),
    ('A', 'm'): ((0, 0), ["KKK",
                          "DWK",
                          "DDK",
                          "IIK",
                          "ILK",
                          "KK."]),
    ('A', 'f'): ((0, 1), ["...K",
                          "KKK.",
                          "DWK.",
                          "DDK.",
                          "IDK.",
                          "IIK.",
                          "LIK.",
                          "KK.."]),
}
# obrve (relativno na x0, y0 oka)
BROW_F = {
    ('D', 'm'): [(-1, -2), (0, -2), (1, -2), (2, -2), (3, -2), (0, -3), (1, -3), (2, -3)],
    ('D', 'f'): [(-1, -2), (0, -3), (1, -3), (2, -3), (3, -2)],
    ('A', 'm'): [(-1, -3), (0, -3), (1, -3), (2, -3), (3, -3), (0, -4), (1, -4), (2, -4), (3, -4)],
    ('A', 'f'): [(-1, -3), (0, -4), (1, -5), (2, -5), (3, -5), (4, -4)],
}
BROW_S = {
    ('D', 'm'): [(-1, -2), (0, -2), (1, -2), (2, -2), (0, -3), (1, -3), (2, -3)],
    ('D', 'f'): [(-1, -3), (0, -4), (1, -4), (2, -3)],
    ('A', 'm'): [(-1, -3), (0, -3), (1, -3), (2, -3), (0, -4), (1, -4), (2, -4)],
    ('A', 'f'): [(-1, -4), (0, -5), (1, -5), (2, -4)],
}
EYE_POS_F = {'D': (25, 18), 'A': (22, 31)}


def _draw_art(r, art, x0, y0, colors, mirror_w=None):
    (ox, oy), rows = art
    by = {}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '.':
                continue
            x, y = x0 + i - ox, y0 + j - oy
            by.setdefault(ch, []).append((x, y))
            if mirror_w:
                by[ch].append((mirror_w - 1 - x, y))
    for ch, lst in by.items():
        r.px(lst, colors[ch], 'glava', 'lice')


def lice(r, oci, obrve):
    st, k, sex = r.st, r.st.key, r.sex
    if k == 'S':
        return lice_S(r, oci, obrve)
    if k == 'A' and CV.vektor_lice:
        return lica_v.lice(r, oci, obrve)
    I = hx(oci)
    cols = {'K': EYE_K, 'D': dark(I, 0.6), 'I': I, 'L': light(I, 0.35), 'W': WHITE}
    BR = dark(hx(obrve), 0.85)
    if not r.side:
        x0, y0 = EYE_POS_F[k]
        y0 += st.oy
        _draw_art(r, EYES_F[(k, sex)], x0, y0, cols, mirror_w=st.W)
        br = [(x0 + a, y0 + b) for a, b in BROW_F[(k, sex)]]
        r.px(br + [(st.W - 1 - x, y) for x, y in br], BR, 'glava', 'lice')
    else:
        fx, iy = side_anchor(r)
        x0 = fx - (4 if k == 'D' else 5)
        y0 = iy - 1
        _draw_art(r, EYES_S[(k, sex)], x0, y0, cols)
        r.px([(x0 + a, y0 + b) for a, b in BROW_S[(k, sex)]], BR, 'glava', 'lice')


def side_anchor(r):
    fx = int(math.floor(r.HX + r.hcx + r.rxs - 0.5))
    iy = int(math.floor(r.HY + r.hcy))
    return fx, iy


def lice_S(r, oci, obrve):
    st, sex = r.st, r.sex
    I = hx(oci)
    if not r.side:
        cx = int(st.cx)
        y = int(math.floor(r.hy)) + 1
        lst = [(cx - 3, y), (cx - 3, y + 1), (cx + 2, y), (cx + 2, y + 1)]
        r.px(lst, EYE_K, 'glava', 'lice')
        r.px([(cx - 3, y + 1), (cx + 2, y + 1)], I, 'glava', 'lice')
        if sex == 'f':
            r.px([(cx - 4, y), (cx + 3, y)], EYE_K, 'glava', 'lice')
    else:
        fx, iy = side_anchor(r)
        r.px([(fx - 2, iy), (fx - 2, iy + 1)], EYE_K, 'glava', 'lice')
        r.px([(fx - 2, iy + 1)], I, 'glava', 'lice')
        if sex == 'f':
            r.px([(fx - 1, iy - 1)], EYE_K, 'glava', 'lice')


def koza_S(r, S):
    st, f = r.st, r.f
    lip = q(mix(S, (196, 72, 96), 0.55)) if f else q(mix(S, (128, 52, 52), 0.42))
    blush = q(mix(S, (238, 118, 130), 0.45))
    if not r.side:
        cx = int(st.cx)
        y = int(math.floor(r.hy))
        r.px([(cx - 1, y + 4), (cx, y + 4)], lip, 'glava', 'koza')
        if f:
            r.px([(cx - 4, y + 3), (cx + 3, y + 3)], blush, 'glava', 'koza')
    else:
        fx, iy = side_anchor(r)
        r.px([(fx - 1, iy + 4)], lip, 'glava', 'koza')
        if f:
            r.px([(fx - 3, iy + 3)], blush, 'glava', 'koza')


def koza(r, S):
    """Dijelovi lica koji ovise o boji kože."""
    st, k, f = r.st, r.st.key, r.f
    if k == 'S':
        return koza_S(r, S)
    if k == 'A' and CV.vektor_lice:
        return lica_v.koza(r, S)
    W = st.W
    G = 'glava'
    shade = dark(S, 0.86)
    nost = dark(S, 0.76)
    if f:
        lip = q(mix(S, (196, 72, 96), 0.55))
        lip2 = q(mix(S, (226, 120, 132), 0.45))
    else:
        lip = q(mix(S, (128, 52, 52), 0.42))
        lip2 = q(mix(S, lip, 0.4))
    corner = q(mix(S, lip, 0.45))
    blush = q(mix(S, (238, 118, 130), 0.42 if f else 0.22))
    shadow_eye = q(mix(S, (150, 92, 140), 0.28))

    def px(lst, c):
        r.px(lst, c, G, 'koza')

    def mir(lst):
        return lst + [(W - 1 - x, y) for x, y in lst]

    if not r.side:
        oy = st.oy

        def o(lst):
            return [(x, y + oy) for x, y in lst]
        if k == 'D':
            if f:
                px(o([(32, 24)]), shade)
                px(o([(31, 26), (32, 26)]), lip)
                px(o([(30, 26), (33, 26)]), corner)
                px(o([(31, 27), (32, 27)]), lip2)
                px(o(mir([(24, 24), (25, 24), (26, 24)])), blush)
                px(o(mir([(25, 17), (26, 17), (27, 17)])), shadow_eye)
            else:
                px(o([(32, 25)]), shade)
                px(o([(31, 27), (32, 27)]), lip)
        else:  # A
            px(o([(32, 38)]), shade)
            px(o(mir([(16, 33), (16, 34)])), shade)
            if f:
                px(o([(31, 41), (32, 41)]), lip)
                px(o([(30, 40), (33, 40)]), corner)
                px(o([(31, 42), (32, 42)]), lip2)
                px(o(mir([(19, 39), (20, 39), (21, 39)])), blush)
                px(o(mir([(22, 30), (23, 30), (24, 30), (25, 30), (26, 30)])), shadow_eye)
            else:
                px(o([(30, 40), (31, 41), (32, 41), (33, 40)]), lip)
                px(o(mir([(20, 39), (21, 39)])), blush)
    else:
        fx, iy = side_anchor(r)
        ix = int(math.floor(r.HX + r.hcx))
        if k == 'D':
            px([(ix - 2, iy + 1), (ix - 1, iy + 1), (ix - 2, iy + 2), (ix - 2, iy + 3), (ix - 1, iy + 3)], shade)
            px([(ix - 1, iy + 2)], dark(S, 0.72))
            if f:
                px([(fx + 1, iy + 5)], S)
                px([(fx - 1, iy + 7)], lip)
                px([(fx - 1, iy + 8)], lip2)
                px([(fx - 2, iy + 7)], corner)
                px([(fx - 5, iy + 5), (fx - 4, iy + 5)], blush)
                px([(fx - 4, iy - 2), (fx - 3, iy - 2)], shadow_eye)
            else:
                px([(fx + 1, iy + 4), (fx + 1, iy + 5), (fx + 1, iy + 6)], S)
                px([(fx, iy + 7)], nost)
                px([(fx - 1, iy + 8)], lip)
                px([(fx - 2, iy + 8)], corner)
        else:
            px([(ix - 2, iy + 2), (ix - 1, iy + 2), (ix - 2, iy + 3), (ix - 2, iy + 4), (ix - 1, iy + 5)], shade)
            px([(ix - 1, iy + 3), (ix - 1, iy + 4)], dark(S, 0.72))
            px([(fx + 1, iy + 6)], S)
            if f:
                px([(fx - 2, iy + 9)], lip)
                px([(fx - 2, iy + 10)], lip2)
                px([(fx - 3, iy + 10)], corner)
                px([(fx - 7, iy + 8), (fx - 6, iy + 8), (fx - 5, iy + 8)], blush)
                px([(fx - 5, iy - 2), (fx - 4, iy - 2)], shadow_eye)
            else:
                px([(fx - 3, iy + 10), (fx - 2, iy + 10), (fx - 2, iy + 9)], lip)
                px([(fx - 6, iy + 8), (fx - 5, iy + 8)], blush)
