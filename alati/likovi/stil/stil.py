"""Likovi u stilovima: isti generator, različita gustoća piksela i sjenčanje."""
import os, sys, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from px2 import CV
from presets import presets_catalog
from build import render_parts, layers, stack
from styles import STYLES

STIL = {
    'piksel': dict(R=1, T=1, OL=1, nacin='px'),
    'hd': dict(R=2, T=1, OL=1, nacin='px', vektor_lice=True),
    'hd2': dict(R=2, T=1, OL=1, nacin='px', vektor_lice=True, detalji=True),
    'hd3': dict(R=2, T=1, OL=1, nacin='px', vektor_lice=True, detalji=2),
    'fino': dict(R=12, T=6, OL=6, nacin='px', tocka=0.62, vektor_lice=True, detalji=2, kvant=6),
    'hd4': dict(R=2, T=1, OL=1, nacin='px', vektor_lice=True, detalji=3),
    'fino4': dict(R=12, T=6, OL=6, nacin='px', tocka=0.62, vektor_lice=True, detalji=3, kvant=6),
    'C': dict(R=12, T=6, OL=6, nacin='px', tocka=0.62, vektor_lice=True, detalji=3, kvant=6),  # odabrani stil = fino4
    'glatko': dict(R=12, T=6, OL=7, nacin='meko', tocka=0.62, vektor_lice=True),
    'crtic': dict(R=12, T=6, OL=13, nacin='cel', tocka=0.62, vektor_lice=True),
}
P = {pid: (ime, o) for pid, ime, o in presets_catalog()}
st = STYLES['A']
NOHAND = ('rekvizit', 'u_ruci')


def postavi(s):
    CV.stil(**STIL[s])


def disanje(a, sv):
    R = CV.R
    b = a.copy()
    y = int(sv.breath_y) * R
    b[R:y + R] = a[0:y]
    b[:R] = 0
    return b


def okviri(pid):
    """12 sličica: sprijeda, disanje, maše sprijeda (2), hod udesno (8)."""
    o = P[pid][1]
    f0 = stack(layers(render_parts(st, o, 'front', 0)))
    sv = st.variant(o['spol'])
    bez = {k: v for k, v in o.items() if k not in NOHAND}
    w0 = stack(layers(render_parts(st, bez, 'front', 0, pose='slobodno', spec=dict(kind='stand', arm='up'))))
    w1 = stack(layers(render_parts(st, bez, 'front', 0, pose='slobodno', spec=dict(kind='stand', arm='up', w=1))))
    walk = [stack(layers(render_parts(st, o, 'side', i))) for i in range(8)]
    return [f0, disanje(f0, sv), w0, w1] + walk


def umanji(a, f):
    """Hi-res RGBA -> f puta manje, s prozirnošću (premultiplied), za glatke rubove."""
    if f == 1:
        return a
    H, W = a.shape[0] // f, a.shape[1] // f
    x = a.astype(np.float32)
    al = x[..., 3:4] / 255
    pm = np.concatenate([x[..., :3] * al, al], -1).reshape(H, f, W, f, 4).mean((1, 3))
    A = pm[..., 3:4]
    rgb = np.where(A > 1e-4, pm[..., :3] / np.maximum(A, 1e-4), 0)
    return np.clip(np.concatenate([rgb, A * 255], -1) + 0.5, 0, 255).astype(np.uint8)
