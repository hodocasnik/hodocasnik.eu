"""Izvoz ormara: atlasi slojeva po stilu, mape boja, manifest (ormar.json)."""
import json
import os
import sys
import numpy as np
from PIL import Image
from px2 import CV, hx
from styles import STYLES as ALL_STYLES, EXPORT
STYLES = {k: ALL_STYLES[k] for k in EXPORT}
from catalog import ITEMS, UTORI, PALETE
from lik import ORDER
from build import render_parts, layers, breath, FRAMES, HIDES_HAIR
from slots import Lik
from presets import presets_catalog

OUT = sys.argv[1] if len(sys.argv) > 1 else 'izlaz'
SEXES = ('m', 'f')
POSES = ('slobodno', 'stap', 'knjiga')
ATLAS_W = 2048
ATLAS_HMAX = 2048
# Poze za scenu: bočno stoji, maše, sjedi, sjedi s rukama naprijed, sjedi i maše, pa druga sličica mahanja
# (stoji i sjedi) i mahanje sprijeda (dvije sličice). Kod mahanja i sjedenja štap i predmet u ruci se ne crtaju.
SPEC = [('s', dict(kind='stand')), ('su', dict(kind='stand', arm='up')), ('sd', dict(kind='seat')),
        ('sf', dict(kind='seat', arm='fwd')), ('sup', dict(kind='seat', arm='up')),
        ('su2', dict(kind='stand', arm='up', w=1)), ('sup2', dict(kind='seat', arm='up', w=1)),
        ('fu', dict(kind='stand', arm='up')), ('fu2', dict(kind='stand', arm='up', w=1))]
FRONT = ('fu', 'fu2')
SPECD = dict(SPEC)
NOHAND = ('rekvizit', 'u_ruci')
NFR = 2 + FRAMES + len(SPEC)


def hexc(c):
    return '#%02x%02x%02x' % tuple(int(v) for v in c[:3])


def item_frames(st, it, sex, pose, colors=None, frames=None):
    """{(pas, slot): [10 slika]} za jedan predmet."""
    outfit = {'spol': sex, it['slot']: (it['id'], colors or {})}
    res = {}
    fr_list = frames if frames is not None else ['front'] + [('side', i) for i in range(FRAMES)] + [('spec', k) for k, _ in SPEC]
    out = []
    for f in fr_list:
        if f == 'front':
            lay = layers(render_parts(st, outfit, 'front', 0, pose=pose, hide=False))
            out.append(('front', lay))
        elif f[0] == 'spec':
            if f[1] != 's' and it['slot'] in NOHAND:
                out.append((f, {}))
                continue
            p = pose if f[1] == 's' else 'slobodno'
            lay = layers(render_parts(st, outfit, 'front' if f[1] in FRONT else 'side', 0, pose=p, hide=False, spec=SPECD[f[1]]))
            out.append((f, lay))
        else:
            lay = layers(render_parts(st, outfit, 'side', f[1], pose=pose, hide=False))
            out.append((f, lay))
    keys = set()
    for _, lay in out:
        keys |= set(lay)
    empty = np.zeros((CV.NH, CV.NW, 4), np.uint8)   # platno u pikselima platna (R > 1 u gušćim stilovima)
    for k in sorted(keys):   # stalni redoslijed, da isti izvor daje iste atlase
        seq = []
        for f, lay in out:
            a = lay.get(k, empty)
            if f == 'front' and frames is None:
                seq.append(a)
                seq.append(breath(a, st.variant(sex)))
            else:
                seq.append(a)
        res[k] = seq
    return res


def same(a, b):
    return all(np.array_equal(x, y) for x, y in zip(a, b))


class Packer:
    def __init__(self, key):
        self.key = key
        self.pages = []
        self.new_page()

    def new_page(self):
        self.pages.append(np.zeros((ATLAS_HMAX, ATLAS_W, 4), np.uint8))
        self.x = self.y = self.rowh = 0
        self.used_h = 0

    def put(self, block):
        h, w = block.shape[:2]
        if self.x + w > ATLAS_W:
            self.x, self.y, self.rowh = 0, self.y + self.rowh, 0
        if self.y + h > ATLAS_HMAX:
            self.pages[-1] = self.pages[-1][:self.used_h]   # cijeli zadnji red ostaje na stranici
            self.new_page()
        pg = len(self.pages) - 1
        self.pages[pg][self.y:self.y + h, self.x:self.x + w] = block
        pos = (pg, self.x, self.y)
        self.x += w
        self.rowh = max(self.rowh, h)
        self.used_h = max(self.used_h, self.y + self.rowh)
        return pos

    def finish(self):
        self.pages[-1] = self.pages[-1][:self.used_h]
        return self.pages


def crop_block(seq):
    alpha = np.zeros(seq[0].shape[:2], bool)
    for a in seq:
        alpha |= a[..., 3] > 0
    if not alpha.any():
        return None
    ys, xs = np.nonzero(alpha)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    w, h = x1 - x0, y1 - y0
    blk = np.zeros((h, w * len(seq), 4), np.uint8)
    for i, a in enumerate(seq):
        blk[:, i * w:(i + 1) * w] = a[y0:y1, x0:x1]
    return blk, int(x0), int(y0), int(w), int(h)


def build_style(key):
    st = STYLES[key]
    pk = Packer(key)
    blocks = {}
    for it in ITEMS:
        ik = f"{it['slot']}/{it['id']}"
        var = {}
        for s in SEXES:
            for p in POSES:
                var[(s, p)] = item_frames(st, it, s, p)
        passes = set()
        for v in var.values():
            passes |= set(v)
        entry = {}
        for pas_slot in sorted(passes):
            pas = pas_slot[0]
            empty = [np.zeros((st.H, st.W, 4), np.uint8)] * NFR
            seqs = {k: v.get(pas_slot, empty) for k, v in var.items()}
            # grupiranje istih varijanti
            groups = []
            if all(same(seqs[k], seqs[('m', 'slobodno')]) for k in seqs):
                groups = [(('*', '*'), seqs[('m', 'slobodno')])]
            elif all(same(seqs[(s, p)], seqs[(s, 'slobodno')]) for s in SEXES for p in POSES):
                groups = [((s, '*'), seqs[(s, 'slobodno')]) for s in SEXES]
            elif all(same(seqs[(s, p)], seqs[('m', p)]) for s in SEXES for p in POSES):
                groups = [(('*', p), seqs[('m', p)]) for p in POSES]
            else:
                groups = [((s, p), seqs[(s, p)]) for s in SEXES for p in POSES]
            lst = []
            for (s, p), seq in groups:
                cb = crop_block(seq)
                if cb is None:
                    continue
                blk, ox, oy, w, h = cb
                pg, x, y = pk.put(blk)
                lst.append(dict(s=s, p=p, a=pg, x=x, y=y, w=w, h=h, ox=ox, oy=oy))
            if lst:
                entry[pas] = lst
        blocks[ik] = entry
        sys.stdout.write('.')
        sys.stdout.flush()
    pages = pk.finish()
    files = []
    for i, pg in enumerate(pages):
        fn = f'atlas_{key}_{i}.png'
        Image.fromarray(pg, 'RGBA').save(f'{OUT}/{fn}', optimize=True)
        files.append(fn)
    print(f'\nstil {key}: {len(pages)} stranica', [p.shape for p in pages])
    return blocks, files


def recolor_maps():
    """Za svaki predmet i kanal: izvorni tonovi -> tonovi za svaku boju palete."""
    maps = {}
    warns = []
    frames = ['front', ('side', 0), ('side', 5), ('spec', 'su'), ('spec', 'sd'), ('spec', 'sf'), ('spec', 'fu')]
    for it in ITEMS:
        ik = f"{it['slot']}/{it['id']}"
        if not it['kanali']:
            continue
        maps[ik] = {}
        pose = 'stap' if it['slot'] == 'rekvizit' else ('knjiga' if it['id'] == 'knjiga' else 'slobodno')
        base = {}
        for key, st in STYLES.items():
            for s in SEXES:
                base[(key, s)] = item_frames(st, it, s, pose, frames=frames)
        for ch, spec in it['kanali'].items():
            src_list, dst = None, {}
            pal = PALETE[spec['paleta']]
            for cname, col in pal.items():
                pairs = {}
                unchanged = set()
                for key, st in STYLES.items():
                    for s in SEXES:
                        CV.set(st.W, st.H)
                        alt = item_frames(st, it, s, pose, colors={ch: col}, frames=frames)
                        b0 = base[(key, s)]
                        for k in b0:
                            for a, b in zip(b0[k], alt.get(k, [])):
                                m = a[..., 3] > 0
                                diff = m & np.any(a[..., :3] != b[..., :3], axis=-1)
                                for pa, pb in zip(a[diff][:, :3], b[diff][:, :3]):
                                    sa, sb = hexc(pa), hexc(pb)
                                    if sa in pairs and pairs[sa] != sb:
                                        warns.append(f'{ik}.{ch}.{cname}: {sa} -> {pairs[sa]} / {sb}')
                                    pairs[sa] = sb
                                for pa in a[m & ~diff][:, :3]:
                                    unchanged.add(hexc(pa))
                clash = set(pairs) & unchanged
                if clash and col.lower() != spec['zadano'].lower():
                    warns.append(f'{ik}.{ch}.{cname}: tonovi i nepromijenjeni {sorted(clash)}')
                if src_list is None:
                    src_list = []
                for sa in pairs:
                    if sa not in src_list:
                        src_list.append(sa)
                dst[col] = pairs
            # poravnaj u liste
            dst_l = {}
            for col, pairs in dst.items():
                dst_l[col] = [pairs.get(sa, sa) for sa in src_list]
            maps[ik][ch] = {'src': src_list, 'dst': dst_l}
        sys.stdout.write('+')
        sys.stdout.flush()
    print()
    return maps, warns


def anchors(key):
    """Sidra bočnih poza po spolu: noge (dno stopala) za stajanje i hod, kuk za sjedenje."""
    st = STYLES[key]
    out = {}
    for sx in SEXES:
        sv = st.variant(sx)
        feet = round(float(sv.ankle_y + sv.foot_h))
        d = {}
        g = Lik(st, sx, 'side', 0, 'slobodno', None)
        d['hod'] = [int(g.HX), feet, 'noge']
        for k, spec in SPEC:
            if k in FRONT:
                d[k] = [int(round(st.cx)), feet, 'noge']
                continue
            g = Lik(st, sx, 'side', 0, 'slobodno', spec)
            d[k] = [int(g.HX), int(round(float(g.HY))), 'kuk'] if spec['kind'] == 'seat' else [int(g.HX), feet, 'noge']
        out[sx] = d
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    presets_catalog()  # dovrši palete prije izvoza
    styles = {}
    for key, st in STYLES.items():
        blocks, files = build_style(key)
        styles[key] = dict(ime=st.ime, W=st.W, H=st.H, atlasi=files, blokovi=blocks, sidra=anchors(key))
    maps, warns = recolor_maps()
    for w in warns[:40]:
        print('UPOZORENJE', w)
    print('upozorenja:', len(warns))
    man = dict(
        verzija=4,
        okvira=NFR,
        format=dict(okvir='red 0: stoji sprijeda [f0, f0, f1, f1] (f1 = disanje); red 1: hod udesno (8); red 2: hod ulijevo (zrcaljeno); '
                          'red 0, stupci 4-5: maše sprijeda (dvije sličice); '
                          'red 3 (bočno, za scenu): stoji, maše, sjedi, sjedi ruke naprijed, sjedi i maše, sjedi s kacigom, maše 2, sjedi i maše 2',
                    blok=f'{NFR} okvira u bloku: 0 = sprijeda, 1 = sprijeda (disanje), 2-9 = hod udesno, '
                         '10 = stoji bočno, 11 = maše, 12 = sjedi, 13 = sjedi ruke naprijed, 14 = sjedi i maše, '
                         '15 = maše 2, 16 = sjedi i maše 2, 17 = maše sprijeda, 18 = maše sprijeda 2',
                    sidra='[x, y, vrsta]: noge = dno stopala, kuk = kuk kod sjedenja'),
        redoslijed=[list(k) for k in ORDER],
        utori=[dict(id=a, ime=b, obavezan=c) for a, b, c in UTORI],
        palete=PALETE,
        predmeti=[dict(slot=it['slot'], id=it['id'], ime=it['ime'], vrsta=it['vrsta'],
                       kanali=it['kanali']) for it in ITEMS],
        skriva_kosu=[it['id'] for it in ITEMS if it['slot'] == 'pokrivalo' and it['vrsta'] in HIDES_HAIR],
        mape_boja=maps,
        stilovi=styles,
        kompleti=[dict(id=pid, ime=ime, spol=o['spol'],
                       odabir={k: {'id': v[0], 'boje': v[1]} for k, v in o.items() if k != 'spol'})
                  for pid, ime, o in presets_catalog()],
    )
    with open(f'{OUT}/ormar.json', 'w', encoding='utf-8') as fh:
        json.dump(man, fh, ensure_ascii=False, separators=(',', ':'))
    print('json KB', os.path.getsize(f'{OUT}/ormar.json') // 1024)


if __name__ == '__main__':
    main()
