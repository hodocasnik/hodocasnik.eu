#!/usr/bin/env python3
"""Dodaje u ormar u igri (likovi/ghibli/ormar_ghibli.json i atlas sprijeda {m,z}.png) predmete iz likovi/ormar-ghibli
(#61) koji u igri još ne postoje, i tajne komplete (otključavaju se kodom iz igra.ormar_kodovi).

Prvi put (13. 12. 2026.): 7 predmeta Hodočasnice iz commita 0e182e4 i kompleti z12_kod2 i z13_kod3.
Atlas dobije novi red ispod postojećeg; svaki predmet je izrezan slikom sprijeda (south.png) na svoj okvir, kao i
postojeći, pa ga alati/likovi/ghibli/put_pakiraj.py prepozna po slici. Zalutali tirkizni pikseli (ocisti_tirkiz i sva
kosa) boje se u tamni ton predmeta.

Upotreba: python3 alati/likovi/ghibli/ormar_dodaj.py   (ponovno pokretanje ne dodaje isto dvaput)
"""
import json, os
import numpy as np
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
IZ61 = os.path.join(REPO, 'likovi', 'ormar-ghibli')
IZ63 = os.path.join(REPO, 'likovi', 'ghibli', 'ormar_ghibli.json')
UTOR = {'kosa': 'kosa', 'gornji': 'gornje', 'donji': 'donje', 'obuca': 'obuca'}

# #61 id → ime u ormaru i komplet kojem pripada
NOVI = {
    'z': [
        ('74da4163', 'Smeđa kovrčava kosa', 'z12_kod2'),
        ('cc0594af', 'Majica na crtice', 'z12_kod2'),
        ('fc12b9ca', 'Crne široke hlače', 'z12_kod2'),
        ('ffaf637b', 'Smeđe tenisice', 'z12_kod2'),
        ('18aa1575', 'Plavo-smeđe kovrče', 'z13_kod3'),
        ('3139d10f', 'Žuto-narančasta majica', 'z13_kod3'),
        ('7d4c940b', 'Žute tenisice', 'z13_kod3'),
    ]
}
# kompleti: predmeti po #61 id-u (postojeći se nađu u ormaru po slici sprijeda, novi po gornjem popisu)
KOMPLETI = [
    {'id': 'z12_kod2', 's': 'z', 'n': 'Posebna hodočasnica II', 'kratko': 'Posebna II', 'i61': ['74da4163', 'cc0594af', 'fc12b9ca', 'ffaf637b']},
    {'id': 'z13_kod3', 's': 'z', 'n': 'Posebna hodočasnica III', 'kratko': 'Posebna III', 'i61': ['18aa1575', '3139d10f', '7616a236', '7d4c940b']},
]
LIK = {'m': 'hodocasnik', 'z': 'hodocasnica'}


def ocisti_tirkiz(im):
    """zalutali tirkizni pikseli (zelena i plava jače od crvene) → najtamniji česti ton predmeta"""
    a = np.array(im).astype(int)
    vid = a[..., 3] > 128
    tirkiz = vid & (a[..., 1] > a[..., 0] + 25) & (a[..., 2] > a[..., 0] + 25)
    if not tirkiz.any():
        return im, 0
    ost = a[vid & ~tirkiz][:, :3]
    if not len(ost):
        return im, 0
    sv = ost.sum(1); tamni = ost[sv <= np.percentile(sv, 15)]
    ton = np.median(tamni, axis=0).astype(int)
    a[tirkiz, :3] = ton
    return Image.fromarray(a.astype('uint8'), 'RGBA'), int(tirkiz.sum())


def south(p61):
    im = Image.open(os.path.join(IZ61, p61['mapa'], 'south.png')).convert('RGBA')
    if p61.get('ocisti_tirkiz') or p61['utor'] == 'kosa':
        im, _ = ocisti_tirkiz(im)
    return im


def main():
    a = json.load(open(IZ63, encoding='utf-8'))
    b = json.load(open(os.path.join(IZ61, 'ormar.json'), encoding='utf-8'))
    for s, novi in NOVI.items():
        S = a['spol'][s]
        P61 = {p['id']: p for p in b['likovi'][LIK[s]]['predmeti']}
        atlas_put = os.path.join(REPO, S['atlas'])
        atlas = Image.open(atlas_put).convert('RGBA')
        postoje = {p.get('i61') for p in S['predmeti'] if p.get('i61')}
        dodaj = [(i, n, k) for i, n, k in novi if i not in postoje]
        if not dodaj:
            print(s, 'ništa novo'); continue
        crops = []
        for i61, ime, k in dodaj:
            im = south(P61[i61]); bb = im.getbbox(); crops.append((i61, ime, k, im.crop(bb), bb))
        # novi red ispod atlasa, slijeva nadesno, prelama se na širini atlasa
        W = atlas.width; x = 0; y = atlas.height; rh = 0; mjesta = []
        for c in crops:
            w, h = c[3].size
            if x + w > W: x = 0; y += rh + 1; rh = 0
            mjesta.append((x, y)); x += w + 1; rh = max(rh, h)
        novi_atlas = Image.new('RGBA', (W, y + rh), (0, 0, 0, 0)); novi_atlas.alpha_composite(atlas, (0, 0))
        nid = max(p['id'] for p in S['predmeti']) + 1
        for (i61, ime, k, cr, bb), (px, py) in zip(crops, mjesta):
            novi_atlas.alpha_composite(cr, (px, py))
            S['predmeti'].append({'id': nid, 'm': UTOR[P61[i61]['utor']], 'n': ime, 'k': k, 'i61': i61,
                                  'r': [px, py, cr.width, cr.height, bb[0], bb[1]]})
            print(f'  + {s} {nid} {ime} ({i61})'); nid += 1
        novi_atlas.save(atlas_put, optimize=False)
    # kompleti: #61 id → id u ormaru (novi po i61, postojeći po slici sprijeda)
    for K in KOMPLETI:
        if any(k['id'] == K['id'] for k in a['kompleti']):
            continue
        S = a['spol'][K['s']]; P61 = {p['id']: p for p in b['likovi'][LIK[K['s']]]['predmeti']}
        atlas = np.array(Image.open(os.path.join(REPO, S['atlas'])).convert('RGBA')).astype(int)
        ids = []
        for i61 in K['i61']:
            q = next((p for p in S['predmeti'] if p.get('i61') == i61), None)
            if not q:
                im = south(P61[i61]); bb = im.getbbox(); arr = np.array(im.crop(bb)).astype(int)
                for p in S['predmeti']:
                    x, y, w, h, ox, oy = p['r']
                    if (w, h, ox, oy) == (arr.shape[1], arr.shape[0], bb[0], bb[1]) and ((atlas[y:y + h, x:x + w, 3] > 0) == (arr[..., 3] > 0)).mean() > .97:
                        q = p; break
            if not q:
                raise SystemExit(f'nema predmeta {i61} u ormaru')
            ids.append(q['id'])
        a['kompleti'].append({'id': K['id'], 's': K['s'], 'n': K['n'], 'kratko': K['kratko'], 'i': ids})
        print(f'  + komplet {K["id"]}: {ids}')
    # zalutali tirkizni pikseli i na postojećim predmetima u atlasu (kosa i ocisti_tirkiz), da ormar izgleda kao lik na putu
    for s, lik in LIK.items():
        S = a['spol'][s]; put = os.path.join(REPO, S['atlas']); at = Image.open(put).convert('RGBA'); A = np.array(at).astype(int); n = 0
        P61 = [p for p in b['likovi'][lik]['predmeti'] if p.get('ocisti_tirkiz') or p['utor'] == 'kosa']
        kand = []
        for p in P61:
            im = Image.open(os.path.join(IZ61, p['mapa'], 'south.png')).convert('RGBA'); bb = im.getbbox()
            if bb: kand.append((bb, np.array(im.crop(bb))[..., 3] > 0))
        for q in S['predmeti']:
            x, y, w, h, ox, oy = q['r']; al = A[y:y + h, x:x + w, 3] > 0
            if not any((bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]) == (ox, oy, w, h) and (m == al).mean() > .97 for bb, m in kand):
                continue
            cist, k = ocisti_tirkiz(at.crop((x, y, x + w, y + h)))
            if k: at.paste(cist, (x, y)); n += k
        if n: at.save(put, optimize=False); print(f'  {s}: očišćeno {n} tirkiznih piksela u atlasu')
    json.dump(a, open(IZ63, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main()
