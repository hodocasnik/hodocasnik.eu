"""Slaganje likova iz odabira (outfit) po slojevima."""
import numpy as np
from px2 import CV, compose, over
from lik import ORDER
from slots import Lik
from styles import STYLES
from catalog import ITEMS, item

HIDES_HAIR = {'veo', 'kukuljica', 'marama', 'kaciga'}
FRAMES = 8


FIXED = ('gumbi', 'skoljka', 'duga')


def to_catalog(old):
    """Stari zapis (vrsta, kw) -> (id predmeta, boje)."""
    out = {'spol': old['spol']}
    for slot, spec in old.items():
        if slot == 'spol' or spec is None:
            continue
        vrsta, kw = spec
        if slot == 'koza':
            out[slot] = ('tijelo', {'boja': kw['boja']})
            continue
        if slot == 'lice':
            out[slot] = ('oci', {'oci': kw['oci']})
            continue
        cands = [it for it in ITEMS if it['slot'] == slot and it['vrsta'] == vrsta]
        best = None
        for it in cands:
            ok = all(it['kw'].get(f) == kw.get(f, it['kw'].get(f)) for f in FIXED)
            ok &= all(kw.get(f) == it['kw'].get(f) for f in FIXED if f in kw)
            ok &= (('boja2' in kw) == ('boja2' in it['kanali'])) or len(cands) == 1
            if ok:
                best = it
                break
        assert best, (slot, vrsta, kw)
        out[slot] = (best['id'], {k: v for k, v in kw.items() if k in best['kanali']})
    return out


def pose_of(outfit):
    if outfit.get('rekvizit'):
        return 'stap'
    u = outfit.get('u_ruci')
    if u and u[0] == 'knjiga':
        return 'knjiga'
    return 'slobodno'


def hair_hidden(outfit):
    p = outfit.get('pokrivalo')
    return bool(p) and item('pokrivalo', p[0])['vrsta'] in HIDES_HAIR


def call_slot(r, slot, spec, outfit):
    id_, colors = spec
    it = item(slot, id_)
    kw = dict(it['kw'])
    for ch, sp in it['kanali'].items():
        kw[ch] = colors.get(ch, sp['zadano'])
    if slot == 'koza':
        r.r_koza(kw['boja'])
    elif slot == 'lice':
        hair = outfit.get('kosa')
        brow = kw['obrve']
        if hair:
            hit = item('kosa', hair[0])
            brow = hair[1].get('boja', hit['kanali']['boja']['zadano'])
        r.r_lice(kw['oci'], brow)
    else:
        getattr(r, 'r_' + slot)(it['vrsta'], **kw)


def render_parts(st, outfit, view, frame, pose=None, only=None, hide=None, spec=None):
    pose = pose or pose_of(outfit)
    r = Lik(st, outfit['spol'], view, frame, pose, spec)
    hide = hair_hidden(outfit) if hide is None else hide
    for slot, spec in outfit.items():
        if slot == 'spol' or spec is None:
            continue
        if only and slot not in only:
            continue
        if slot == 'kosa' and hide:
            continue
        call_slot(r, slot, spec, outfit)
    return r.parts


def layers(parts):
    """Parts -> {(prolaz, utor): slika} u redoslijedu ORDER."""
    out = {}
    by = {}
    for p in parts:
        by.setdefault((p.pas, p.slot), []).append(p)
    for key in ORDER:
        if key in by:
            out[key] = compose(by[key])
    missing = set(by) - set(ORDER)
    assert not missing, missing
    return out


def stack(lay):
    img = np.zeros((CV.NH, CV.NW, 4), np.uint8)
    for key in ORDER:
        if key in lay:
            over(img, lay[key])
    return img


def breath(a, st):
    R = CV.R   # u gušćim stilovima pomak za jedan piksel lika (R piksela platna)
    b = a.copy()
    y = int(st.breath_y) * R
    b[R:y + R] = a[0:y]
    b[:R] = 0
    return b


def render_frames(st, outfit):
    """Vrati (idle[4], walk[8]) gotovih slika."""
    f0 = stack(layers(render_parts(st, outfit, 'front', 0)))
    sv = st.variant(outfit['spol'])
    idle = [f0, f0, breath(f0, sv), breath(f0, sv)]
    walk = [stack(layers(render_parts(st, outfit, 'side', i))) for i in range(FRAMES)]
    return idle, walk
