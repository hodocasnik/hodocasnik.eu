"""Sličice za scenu na putu: stoji, hoda, sjedi (ruke dolje / naprijed / gore), kaciga."""
import json
import os
import sys
import numpy as np
from PIL import Image
from styles import STYLES
from presets import presets_catalog
from build import render_parts, layers, stack, pose_of
from slots import Lik

FR = [
    ('s', dict(kind='stand'), 0, False),
    ('su', dict(kind='stand', arm='up'), 0, False),
    ('sd', dict(kind='seat'), 0, False),
    ('sf', dict(kind='seat', arm='fwd'), 0, False),
    ('sup', dict(kind='seat', arm='up'), 0, False),
    ('sfh', dict(kind='seat', arm='fwd'), 0, True),
    ('w0', None, 0, False),
    ('w1', None, 1, False),
    ('w2', None, 2, False),
    ('w3', None, 3, False),
    ('w4', None, 4, False),
    ('w5', None, 5, False),
    ('w6', None, 6, False),
    ('w7', None, 7, False),
    ('su2', dict(kind='stand', arm='up', w=1), 0, False),
    ('sup2', dict(kind='seat', arm='up', w=1), 0, False),
    ('fu', dict(kind='stand', arm='up'), 0, False),        # sprijeda, maše
    ('fu2', dict(kind='stand', arm='up', w=1), 0, False),
]
FRONT = ('fu', 'fu2')


def frames(st, outfit):
    out = []
    meta = {}
    sv = st.variant(outfit['spol'])
    for i, (key, spec, fr, helmet) in enumerate(FR):
        o = dict(outfit)
        seat = bool(spec) and spec['kind'] == 'seat'
        up = bool(spec) and spec.get('arm') == 'up'
        if seat or up:
            o.pop('rekvizit', None)
            o.pop('u_ruci', None)
        if helmet:
            o['pokrivalo'] = ('kaciga', {})
        pose = pose_of(o)
        view = 'front' if key in FRONT else 'side'
        img = stack(layers(render_parts(st, o, view, fr, pose=pose, spec=spec)))
        g = Lik(st, o['spol'], view, fr, pose, spec)
        if view == 'front':
            meta[key] = dict(i=i, ax=int(round(st.cx)), ay=sv.ankle_y + sv.foot_h, t='feet')
        elif seat:
            meta[key] = dict(i=i, ax=g.HX, ay=g.HY, t='hip')
        else:
            meta[key] = dict(i=i, ax=g.HX, ay=sv.ankle_y + sv.foot_h, t='feet')
        out.append(img)
    sheet = np.concatenate(out, axis=1)
    return sheet, meta


if __name__ == '__main__':
    OUT = sys.argv[1]
    keys = sys.argv[2].split(',')
    ids = sys.argv[3].split(',')
    os.makedirs(OUT, exist_ok=True)
    P = {pid: (ime, o) for pid, ime, o in presets_catalog()}
    allmeta = {}
    for key in keys:
        st = STYLES[key]
        allmeta[key] = dict(W=st.W, H=st.H, likovi={})
        for pid in ids:
            ime, o = P[pid]
            sheet, meta = frames(st, o)
            fn = f'scena_{key}_{pid}.png'
            Image.fromarray(sheet, 'RGBA').save(f'{OUT}/{fn}')
            allmeta[key]['likovi'][pid] = dict(ime=ime, file=fn, okviri=meta)
    with open(f'{OUT}/scena.json', 'w', encoding='utf-8') as fh:
        json.dump(allmeta, fh, ensure_ascii=False)
    print('ok')
