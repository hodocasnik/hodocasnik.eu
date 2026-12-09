"""Izvoz stila C ("glatki detalji i meki obris") za igru.

Lik se crta u R=12 piksela platna po pikselu lika i umanji 2x, pa list ima S=6 piksela po pikselu lika.
Svaki blok (predmet, prolaz, spol i poza) je zasebna WebP slika (bez gubitaka) u likovi/C/, sa 19 sličica
u mreži od KOL stupaca, tako da preglednik preuzme samo ono što lik nosi. Mape boja za C su u
likovi/C/boje/<utor>-<predmet>.json (slagač ih dohvati tek kad je boja promijenjena), a blokovi i sidra u ormar.json
pod stilovi.C; stil A ostaje kakav jest. Meki obris (dorada, D=3) radi slagač u pregledniku.

Upotreba:  python3 export_stil.py ../../likovi [--samo slot/id,slot/id] [--procesa 2] [--prvo slot/id,...]
           python3 export_stil.py ../../likovi --json 1    (samo ponovno zapiše json i mape, bez crtanja)
"""
import json
import os
import sys
import time
from multiprocessing import Pool

import numpy as np
from PIL import Image

STIL_C = dict(R=12, T=6, OL=6, nacin='px', tocka=0.62, vektor_lice=True, detalji=3, kvant=6)
UMANJI = 2
S = STIL_C['R'] // UMANJI   # piksela lista po pikselu lika
DORADA = 3                  # meki obris u slagaču (D iz scena.js)
KOL = 5                     # sličica u retku bloka
MAPA = 'C/'
BOJE = 'C/boje/'   # mape boja po predmetu
KLJUC = 'C'


def umanji(a, f=UMANJI):
    """RGBA f puta manje, s prozirnošću (premultiplied), za glatke rubove."""
    if f == 1:
        return a
    H, W = a.shape[0] // f, a.shape[1] // f
    x = a.astype(np.float32)
    al = x[..., 3:4] / 255
    pm = np.concatenate([x[..., :3] * al, al], -1).reshape(H, f, W, f, 4).mean((1, 3))
    A = pm[..., 3:4]
    rgb = np.where(A > 1e-4, pm[..., :3] / np.maximum(A, 1e-4), 0)
    return np.clip(np.concatenate([rgb, A * 255], -1) + 0.5, 0, 255).astype(np.uint8)


def _init():
    from px2 import CV
    CV.stil(**STIL_C)


def okviri_hi(st, it, sex, pose, colors=None, frames=None):
    import export_ormar as E
    return E.item_frames(st, it, sex, pose, colors, frames)


def okviri(st, it, sex, pose, colors=None, frames=None):
    return {k: [umanji(a) for a in seq] for k, seq in okviri_hi(st, it, sex, pose, colors, frames).items()}


def mreza(seq, x0, y0, w, h):
    """Sličice bloka u mrežu od KOL stupaca."""
    n = len(seq)
    rows = (n + KOL - 1) // KOL
    out = np.zeros((h * rows, w * min(n, KOL), 4), np.uint8)
    for i, a in enumerate(seq):
        c, r = i % KOL, i // KOL
        out[r * h:(r + 1) * h, c * w:(c + 1) * w] = a[y0:y0 + h, x0:x0 + w]
    return out


def okvir_bloka(seq):
    alpha = np.zeros(seq[0].shape[:2], bool)
    for a in seq:
        alpha |= a[..., 3] > 0
    if not alpha.any():
        return None
    ys, xs = np.nonzero(alpha)
    return int(xs.min()), int(ys.min()), int(xs.max() + 1 - xs.min()), int(ys.max() + 1 - ys.min())


def kljuc(a):
    """RGBA (alfa 0 ili 255) -> cijeli broj boje, -1 za prozirno."""
    k = (a[..., 0].astype(np.int64) << 16) | (a[..., 1].astype(np.int64) << 8) | a[..., 2]
    return np.where(a[..., 3] > 0, k, -1)


def celije(hi, lo):
    """Jedinstvene kombinacije podpiksela (UMANJI x UMANJI) uz boju koju su dale na listu: [k0..k3, boja, alfa]."""
    f = UMANJI
    k = kljuc(hi)
    H, W = k.shape[0] // f, k.shape[1] // f
    sub = k.reshape(H, f, W, f).transpose(0, 2, 1, 3).reshape(H * W, f * f)
    on = lo.reshape(H * W, 4)
    m = on[:, 3] > 0
    if not m.any():
        return None
    col = (on[m, 0].astype(np.int64) << 16) | (on[m, 1].astype(np.int64) << 8) | on[m, 2]
    return np.unique(np.concatenate([sub[m], col[:, None], on[m, 3:4].astype(np.int64)], 1), axis=0)


def prosjek(sub):
    """Isti račun kao umanji() za skup kombinacija podpiksela (float32), bez zaokruživanja."""
    o = sub >= 0
    rgb = np.stack([(sub >> 16) & 255, (sub >> 8) & 255, sub & 255], -1).astype(np.float32)
    al = o.astype(np.float32)[..., None]
    pm = (rgb * al).mean(1)
    A = al.mean(1)
    return np.where(A > 1e-4, pm / np.maximum(A, 1e-4), 0)


MAPA_OKVIRI = ['front', ('side', 0), ('side', 4), ('spec', 'sd'), ('spec', 'fu')]


def tonovi(st, it, poze, ch, col, baza):
    """Točni tonovi (prije umanjenja): koji ton postaje koji kad kanal ch dobije boju col."""
    pairs, sukob = {}, 0
    for s in ('m', 'f'):
        for p in poze:
            if (s, p) not in baza:
                baza[(s, p)] = okviri_hi(st, it, s, p, frames=MAPA_OKVIRI)
            b0 = baza[(s, p)]
            b1 = okviri_hi(st, it, s, p, colors={ch: col}, frames=MAPA_OKVIRI)
            for k in b0:
                for a, b in zip(b0[k], b1.get(k, [])):
                    ka, kb = kljuc(a), kljuc(b)
                    d = (ka >= 0) & (kb >= 0) & (ka != kb)
                    if d.any():
                        for x, y in np.unique(np.stack([ka[d], kb[d]], 1), axis=0):
                            if pairs.get(int(x), int(y)) != int(y):
                                sukob += 1
                            pairs[int(x)] = int(y)
    return pairs, sukob


def mape_predmeta(st, it, cel):
    """Mapa boja za C. Točni tonovi iz pet sličica, a glatki rubovi (miješane boje) računaju se iz kombinacija
    podpiksela svih sličica i svih varijanti, pa nijedna boja na listu ne ostane bez para."""
    from catalog import PALETE
    if not it['kanali'] or cel is None:
        return None, []
    warns = []
    ik = f"{it['slot']}/{it['id']}"
    pose = 'stap' if it['slot'] == 'rekvizit' else ('knjiga' if it['id'] == 'knjiga' else 'slobodno')
    poze = [pose] if pose == 'slobodno' else [pose, 'slobodno']
    sub, atl, alf = cel[:, :4], cel[:, 4], cel[:, 5]
    f0 = prosjek(sub)
    out, baza = {}, {}
    for ch, spec in it['kanali'].items():
        src_list, dst = [], {}
        for cname, col in PALETE[spec['paleta']].items():
            lut, sukob = tonovi(st, it, poze, ch, col, baza)
            if sukob:
                warns.append(f'{ik}.{ch}.{cname}: {sukob} tonova s dva para')
            if not lut:
                dst[col] = {}
                continue
            ks = np.array(sorted(lut), np.int64)
            vs = np.array([lut[k] for k in ks], np.int64)
            i = np.clip(np.searchsorted(ks, sub), 0, len(ks) - 1)
            hit = (ks[i] == sub) & (sub >= 0)
            nsub = np.where(hit, vs[i], sub)
            ch_ = hit.any(1)
            # nova boja = boja na listu + (prosjek novih podpiksela - prosjek starih), isto zaokruživanje kao umanji()
            old = np.stack([(atl >> 16) & 255, (atl >> 8) & 255, atl & 255], -1)
            new = np.clip(np.floor(old + (prosjek(nsub) - f0) + 0.5), 0, 255).astype(np.int64)
            nk = (new[:, 0] << 16) | (new[:, 1] << 8) | new[:, 2]
            pairs = {}
            for x, y in zip(atl[ch_], nk[ch_]):
                x, y = int(x), int(y)
                if x == y:
                    continue
                if x in pairs and pairs[x] != y:
                    p, q_ = pairs[x], y
                    if max(abs(((p >> s_) & 255) - ((q_ >> s_) & 255)) for s_ in (0, 8, 16)) > 3:
                        warns.append(f'{ik}.{ch}.{cname}: #{x:06x} -> #{p:06x} / #{q_:06x}')
                    continue
                pairs[x] = y
            for x in pairs:
                if x not in src_list:
                    src_list.append(x)
            dst[col] = pairs
        out[ch] = {'src': ['#%06x' % x for x in src_list],
                   'dst': {c: ['#%06x' % p.get(x, x) for x in src_list] for c, p in dst.items()}}
    return out, warns


def posao(arg):
    """Jedan predmet: blokovi (WebP) i mapa boja."""
    ik, out_dir, s_mapom = arg
    _init()
    import export_ormar as E
    from catalog import ITEMS
    st = E.STYLES['A']
    it = next(x for x in ITEMS if f"{x['slot']}/{x['id']}" == ik)
    t = time.time()
    var, cel = {}, []
    for s in E.SEXES:
        for p in E.POSES:
            hi = okviri_hi(st, it, s, p)
            lo = {}
            for k, seq in hi.items():
                lo[k] = [umanji(a) for a in seq]
                if s_mapom and it['kanali']:
                    for a, b in zip(seq, lo[k]):
                        c = celije(a, b)
                        if c is not None:
                            cel.append(c)
            var[(s, p)] = lo
            del hi
    cel = np.unique(np.concatenate(cel), axis=0) if cel else None
    passes = set()
    for v in var.values():
        passes |= set(v)
    NH, NW = st.H * S, st.W * S
    entry, bajta = {}, 0
    for pas_slot in sorted(passes):
        pas = pas_slot[0]
        empty = [np.zeros((NH, NW, 4), np.uint8)] * E.NFR
        seqs = {k: v.get(pas_slot, empty) for k, v in var.items()}
        if all(E.same(seqs[k], seqs[('m', 'slobodno')]) for k in seqs):
            groups = [(('*', '*'), seqs[('m', 'slobodno')])]
        elif all(E.same(seqs[(s, p)], seqs[(s, 'slobodno')]) for s in E.SEXES for p in E.POSES):
            groups = [((s, '*'), seqs[(s, 'slobodno')]) for s in E.SEXES]
        elif all(E.same(seqs[(s, p)], seqs[('m', p)]) for s in E.SEXES for p in E.POSES):
            groups = [(('*', p), seqs[('m', p)]) for p in E.POSES]
        else:
            groups = [((s, p), seqs[(s, p)]) for s in E.SEXES for p in E.POSES]
        lst = []
        for (s, p), seq in groups:
            ok = okvir_bloka(seq)
            if ok is None:
                continue
            x0, y0, w, h = ok
            fn = f"{it['slot']}-{it['id']}-{pas}-{s.replace('*', 'x')}{p.replace('*', 'x')}.webp"
            Image.fromarray(mreza(seq, x0, y0, w, h), 'RGBA').save(os.path.join(out_dir, MAPA, fn), 'WEBP',
                                                                 lossless=True, quality=100, method=6)
            bajta += os.path.getsize(os.path.join(out_dir, MAPA, fn))
            lst.append(dict(s=s, p=p, f=fn, w=w, h=h, ox=x0, oy=y0))
        if lst:
            entry[pas] = lst
    t1 = time.time() - t
    maps, warns = mape_predmeta(st, it, cel) if s_mapom else (None, [])
    return ik, entry, maps, warns, bajta, round(t1, 1), round(time.time() - t - t1, 1)


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else '../../likovi'
    arg = dict(zip(sys.argv[2::2], sys.argv[3::2])) if len(sys.argv) > 2 else {}
    procesa = int(arg.get('--procesa', os.cpu_count() or 1))
    s_mapom = arg.get('--mape', '1') == '1'
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from catalog import ITEMS
    from presets import presets_catalog
    presets_catalog()   # dovrši palete
    samo = arg.get('--samo')
    ids = [f"{x['slot']}/{x['id']}" for x in ITEMS]
    if samo:
        ids = [i for i in ids if i in samo.split(',')]
    if arg.get('--json') == '1':
        ids, samo = [], 'json'
    prvo = [i for i in arg.get('--prvo', '').split(',') if i in ids]
    ids = prvo + [i for i in ids if i not in prvo]
    os.makedirs(os.path.join(out_dir, MAPA), exist_ok=True)
    man_path = os.path.join(out_dir, 'ormar.json')
    man = json.load(open(man_path, encoding='utf-8'))
    A = man['stilovi']['A']
    C = man['stilovi'].get(KLJUC) if samo else None
    if not C:
        C = dict(ime='Glatko', W=A['W'], H=A['H'], S=S, dorada=DORADA, kol=KOL, mapa=MAPA, boje=BOJE, blokovi={})
    C['boje'] = BOJE
    # mape boja: postojeće iz datoteka (ili iz starog jsona), nove se dodaju
    mape = C.pop('mape_boja', None) or {}
    os.makedirs(os.path.join(out_dir, BOJE), exist_ok=True)
    if samo:
        for fn in os.listdir(os.path.join(out_dir, BOJE)):
            ik = fn[:-5].replace('-', '/', 1)
            if ik not in mape:
                mape[ik] = json.load(open(os.path.join(out_dir, BOJE, fn), encoding='utf-8'))
    C['sidra'] = A['sidra']   # sidra su u pikselima lika, ista kao u stilu A
    t = time.time()
    warns, uk = [], 0
    svi = [f"{x['slot']}/{x['id']}" for x in ITEMS]

    def zapisi():
        # redoslijed predmeta kao u katalogu (isti izvor daje isti json)
        C['blokovi'] = {i: C['blokovi'][i] for i in svi if i in C['blokovi']}
        for ik, mp in mape.items():
            fn = os.path.join(out_dir, BOJE, ik.replace('/', '-') + '.json')
            with open(fn, 'w', encoding='utf-8') as fh:
                json.dump(mp, fh, ensure_ascii=False, separators=(',', ':'))
        man['stilovi'][KLJUC] = C
        with open(man_path + '.tmp', 'w', encoding='utf-8') as fh:
            json.dump(man, fh, ensure_ascii=False, separators=(',', ':'))
        os.replace(man_path + '.tmp', man_path)

    with Pool(procesa) as pool:
        for n, (ik, entry, maps, w, b, t1, t2) in enumerate(pool.imap_unordered(posao, [(i, out_dir, s_mapom) for i in ids])):
            C['blokovi'][ik] = entry
            if maps:
                mape[ik] = maps
            warns += w
            uk += b
            zapisi()   # json nakon svakog predmeta, da se igra može probati prije kraja izvoza
            print(f'[{n + 1}/{len(ids)}] {ik}: {b // 1024} KB, blokovi {t1} s, mape {t2} s', flush=True)
    zapisi()
    for w in warns[:40]:
        print('UPOZORENJE', w)
    print(f'gotovo za {round(time.time() - t)} s; slike {uk // 1024} KB; upozorenja {len(warns)}; '
          f'json {os.path.getsize(man_path) // 1024} KB')


if __name__ == '__main__':
    main()
