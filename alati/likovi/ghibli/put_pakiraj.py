#!/usr/bin/env python3
"""Pakira Ghibli likove za scenu (lik na putu): hodočasnik i hodočasnica sloj po sloj iz likovi/ormar-ghibli/
(bočno: hod, vožnja, stajanje; sprijeda: stajanje), te Isusa, Gospu i golubicu iz izvoza PixelLaba.

Izlaz: likovi/put/put.json i likovi/put/{m,z}/*.png (jedan PNG po sloju, sve sličice u jednom redu, svaka izrezana
na svoj okvir), likovi/put/isus.png, gospa.png, golubica.png.

Sve sličice žive u zajedničkom prostoru 256×256 u kojem su stopala na retku 220, a sredina lika na stupcu 128
(kao u paperdoll izvozu). Slike 192×192 pomiču se za (+32, +32), slike 252×252 za (+2, +4).

Predmeti se vode po id-u iz likovi/ghibli/ormar_ghibli.json (ormar u igri); veza prema mapama iz
likovi/ormar-ghibli/ormar.json nalazi se uspoređivanjem slika sprijeda (iste su, piksel po piksel).

Upotreba: python3 alati/likovi/ghibli/put_pakiraj.py [--isus MAPA] [--dodatno MAPA]
  --isus    mapa s izvozom animacija Isusa, Gospe i golubice (isus_hod_v3_N.png, isus_disanje_N.png,
            gospa_disanjePM_N.png, gospa_veo_v3_N.png, golubica_N.png, isus_GA_east/south.png, gospa_GA_east/south.png)
  --gospa-poze mapa animations/ iz izvoza lika Gospa Ghibli A (ruka_na_rame_v3_A, pokazuje_v3_A): dodaje Gospi poze
            'rame' i 'pok' (bez --isus ostale Gospine sličice uzimaju se iz postojećeg gospa.png)
  --dodatno mapa s novijim izvozom paperdolla (PixelLab outfit ZIP raspakiran: <lik>/items/<utor>-<ime>-<id>/animations/...)
            za predmete kojima u likovi/ormar-ghibli fale sličice hoda ili vožnje
"""
import json, os, re, sys, glob
import numpy as np
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
IZ61 = os.path.join(REPO, 'likovi', 'ormar-ghibli')
IZ63 = os.path.join(REPO, 'likovi', 'ghibli', 'ormar_ghibli.json')
OUT = os.path.join(REPO, 'likovi', 'put')
args = sys.argv[1:]
def arg(k):
    return args[args.index(k) + 1] if k in args and args.index(k) + 1 < len(args) else None
ISUS_DIR = arg('--isus'); DODATNO = arg('--dodatno'); GOSPA_POZE = arg('--gospa-poze')
# Gospine poze uz hodočasnika (PixelLab, v3, istok): ruka na rame (bez sličica 1 i 6, gdje trepne) i pokazuje prema Isusu
GOSPA_ANIM = {'rame': ('ruka_na_rame_v3_A', [0, 2, 3, 4, 5, 7, 8]), 'pok': ('pokazuje_v3_A', list(range(9)))}

ANIM = {'hod': ('hod-udesno', 9), 'voz': ('voznja-sjedi-ruke-naprijed', 9)}   # bočne animacije (east)
# jahanje na magarcu i pedaliranje na tandemu (faza 3): svaka se dijeli na bliži dio (mag, ped) i daljnju nogu (magi, pedi)
JAHANJE = {'m': {'mag': ('jahanje-12-magarac', 6), 'ped': ('pedaliranje-12-b-bez-predmeta', 12)},
           'z': {'mag': ('jahanje-12-magarac', 6), 'ped': ('pedaliranje-12-c-sake', 12)}}
VOZ62 = os.path.join(REPO, 'vozila')   # magarac i tandem iz PR #62: odatle se uzimaju položaj jahača i daljnja noga
TAMNA = .83                            # daljnja noga je potamnjena kao u #62
UTOR_RED = ['stap_iza', 'ruksak_iza', 'baza', 'donji', 'obuca', 'gornji', 'pojas', 'ruksak', 'u_ruci', 'ogrtac', 'kosa', 'brada', 'pokrivalo', 'aureola']
FEET = 220

def ucitaj(p):
    return p if isinstance(p, Image.Image) else Image.open(p).convert('RGBA')

def ocisti_tirkiz(im):
    """zalutali tirkizni pikseli (zelena i plava jače od crvene) → najtamniji česti ton predmeta (pravilo iz #61:
    predmeti s ocisti_tirkiz=true i sva kosa)"""
    a = np.array(im).astype(int); vid = a[..., 3] > 128
    t = vid & (a[..., 1] > a[..., 0] + 25) & (a[..., 2] > a[..., 0] + 25)
    if not t.any(): return im
    ost = a[vid & ~t][:, :3]
    if not len(ost): return im
    sv = ost.sum(1); a[t, :3] = np.median(ost[sv <= np.percentile(sv, 15)], axis=0).astype(int)
    return Image.fromarray(a.astype('uint8'), 'RGBA')

def u_256(im):
    """slika bilo kojeg platna → 256×256 s istim poravnanjem (stopala 220, sredina 128)"""
    if im.size == (256, 256): return im
    c = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    if im.size == (192, 192): c.alpha_composite(im, (32, 32))
    elif im.size == (252, 252): c.alpha_composite(im, (2, 4))
    elif im.size == (96, 96): c.alpha_composite(im, (80, 124))   # golubica: samo centrirano
    else: raise SystemExit(f'nepoznato platno {im.size}')
    return c

class Pakir:
    """Jedan PNG po sloju: sličice u jednom redu, svaka izrezana; popis [sx, sw, sh, dx, dy] po sličici."""
    def __init__(self):
        self.frames = []   # (Image izrezana, dx, dy)
    def dodaj(self, im):
        im = u_256(im); bb = im.getbbox()
        if not bb:
            self.frames.append((None, 0, 0)); return len(self.frames) - 1
        self.frames.append((im.crop(bb), bb[0], bb[1])); return len(self.frames) - 1
    def spremi(self, path):
        W = sum((f.width if f else 1) + 1 for f, _, _ in self.frames); H = max((f.height if f else 1) for f, _, _ in self.frames)
        S = Image.new('RGBA', (max(1, W), max(1, H)), (0, 0, 0, 0)); x = 0; meta = []
        for f, dx, dy in self.frames:
            if f is None: meta.append([x, 0, 0, 0, 0]); x += 2; continue
            S.alpha_composite(f, (x, 0)); meta.append([x, f.width, f.height, dx, dy]); x += f.width + 1
        os.makedirs(os.path.dirname(path), exist_ok=True); S.save(path, optimize=False)
        return meta

def veza_63_61(a, b):
    """id predmeta iz ormara u igri (#63) → predmet iz likovi/ormar-ghibli (#61), po slici sprijeda"""
    out = {}
    for s, lik in [('m', 'hodocasnik'), ('z', 'hodocasnica')]:
        atlas = np.array(ucitaj(os.path.join(REPO, a['spol'][s]['atlas']))).astype(int)
        cache = {}
        for p in b['likovi'][lik]['predmeti']:
            im = ucitaj(os.path.join(IZ61, p['mapa'], 'south.png')); bb = im.getbbox()
            if bb: cache[p['id']] = (bb, np.array(im.crop(bb)).astype(int), p)
        out[s] = {}
        for q in a['spol'][s]['predmeti']:
            x, y, w, h, ox, oy = q['r']; crop = atlas[y:y + h, x:x + w]; best = None
            for pid, (bb, arr, p) in cache.items():
                if arr.shape != crop.shape: continue
                am, cm = arr[..., 3] > 0, crop[..., 3] > 0
                iou = (am & cm).sum() / max(1, (am | cm).sum())
                if best is None or iou > best[0]: best = (iou, p, bb)
            if not best or best[0] < .97 or (best[2][0], best[2][1]) != (ox, oy):
                print(f'  !! {s} {q["id"]} {q["n"]}: nema para u ormar-ghibli'); continue
            out[s][str(q['id'])] = best[1]
    return out

def izvoz_ime(ime):
    """ime animacije u PixelLab izvozu (dijakritici su ispali iz imena mapa)"""
    return ime.replace('voznja', 'vo-nja').replace('franjevacki', 'franjeva-ki').replace('-sake', '-ake')

def okviri_predmeta(mapa61, dodatno_mapa, anim=ANIM):
    """putanje sličica predmeta: hod/voz (9 okvira, east), st (east), sp (south); novije iz --dodatno ako postoje"""
    r = {}
    for k, (ime, n) in anim.items():
        d = os.path.join(IZ61, mapa61, ime)
        fs = [os.path.join(d, f'{i:02d}.png') for i in range(n)]
        if dodatno_mapa:
            d2 = glob.glob(os.path.join(dodatno_mapa, 'animations', izvoz_ime(ime) + '-*', 'east'))
            if d2 and all(os.path.exists(os.path.join(d2[0], f'frame_{i:03d}.png')) for i in range(n)):
                fs = [os.path.join(d2[0], f'frame_{i:03d}.png') for i in range(n)]
        if all(os.path.exists(f) for f in fs): r[k] = fs
    r['st'] = [os.path.join(IZ61, mapa61, 'east.png')]; r['sp'] = [os.path.join(IZ61, mapa61, 'south.png')]
    return r

def maska_koze(d):
    """piksel kože na bazi: topla nijansa, zasićenost, svjetlina (kao obojiKozu u put.js)"""
    r, g, b, a = d[..., 0], d[..., 1], d[..., 2], d[..., 3]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    l = (mx + mn) / 510; sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    hue = (np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) + 360) % 360
    return (a > 0) & (sat > .12) & (l > .38) & ((hue < 45) | (hue > 350))

def podijeli_ruksak(im, baza):
    """Ruksak u dva sloja: remeni preko tijela (ostaju iznad odjeće) i ostatak iza baze, da ruka ostane vidljiva.
    Ruka = koža od ramena naniže (rame = gornji rub potkošulje). Komadići koji ne dodiruju tijelo (lebdeći ostaci
    generiranja) se brišu."""
    from scipy import ndimage
    im = u_256(im); baza = u_256(baza)
    d = np.array(im); b = np.array(baza).astype(float)
    a = b[..., 3] > 0; koza = maska_koze(b)
    bijelo = a & ~koza & (b[..., 0] > 190) & (b[..., 1] > 190) & (b[..., 2] > 190)
    ys = np.where(bijelo.any(axis=1))[0]; y_rame = int(ys.min()) if len(ys) else 0
    ruka = koza.copy(); ruka[:y_rame] = False
    tijelo = a & ~ruka
    iza = (d[..., 3] > 0) & ~tijelo; gore = (d[..., 3] > 0) & tijelo
    # lebdeći komadići: dio koji ne dodiruje tijelo (prošireno za 3 px)
    blizu = ndimage.binary_dilation(a, iterations=3)
    lab, n = ndimage.label(iza | gore)
    for i in range(1, n + 1):
        k = lab == i
        if not (k & blizu).any(): iza[k] = False; gore[k] = False
    di = d.copy(); di[..., 3] = np.where(iza, d[..., 3], 0)
    dg = d.copy(); dg[..., 3] = np.where(gore, d[..., 3], 0)
    return Image.fromarray(dg, 'RGBA'), Image.fromarray(di, 'RGBA')

def koza_ref(im):
    """medijan boje kože na bazi (ista maska kao u ormar.js: topla nijansa, zasićenost, svjetlina)"""
    d = np.array(im).astype(float); r, g, b, a = d[..., 0], d[..., 1], d[..., 2], d[..., 3]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    l = (mx + mn) / 510; s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    hue = (np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) + 360) % 360
    m = (a > 0) & (s > .12) & (l > .38) & ((hue < 45) | (hue > 350))
    return [int(np.median(d[..., c][m])) for c in range(3)] if m.any() else [253, 193, 145]

def jahac_62(sp, lik):
    """Iz magarca i tandema iz #62: za svaki od 24 kadra vozila koja je sličica jahanja i gdje stoji (pomak 256-prostora
    u platnu vozila), te maska daljnje noge po sličici (unija svih slojeva 'iza', u 256-prostoru, malo proširena; bliže
    tijelo iz #62 ostaje ispred). Daljnja noga ide iza vozila i potamni se."""
    import cv2
    from scipy import ndimage
    m = json.load(open(os.path.join(VOZ62, 'vozila.json'), encoding='utf-8'))
    jah = 'decko' if sp == 'm' else 'cura'
    out = {}; maske = {}
    for v, kljuc in [('magarac', 'mag'), ('tandem', 'ped')]:
        e = m['vozila'][v]; ime, n = JAHANJE[sp][kljuc]
        at = np.array(ucitaj(os.path.join(VOZ62, e['atlasi'][jah]))); st = e['stanice'][jah]; nz = e['nizovi'][jah]
        B = [np.array(u_256(ucitaj(os.path.join(IZ61, lik, 'baza', ime, f'{i:02d}.png')))) for i in range(n)]
        def sloj(ime_s, k):
            C = np.zeros((e['visina'], e['sirina'], 4), np.uint8); q = nz.get(ime_s)
            if not q or not q[k]: return C
            c, dx, dy = q[k]; ax, ay, w, h = st[c]; cr = at[ay:ay + h, ax:ax + w]
            C[dy:dy + h, dx:dx + w] = np.where(cr[..., 3:4] > 0, cr, C[dy:dy + h, dx:dx + w]); return C
        iza_imena = [k2 for k2 in nz if k2.startswith('jahac:') and k2.endswith(':iza')]
        kadrovi = []; zona = [np.zeros((256, 256), bool) for _ in range(n)]; blize = [np.zeros((256, 256), bool) for _ in range(n)]
        for k in range(e['kadrova']):
            tij = np.maximum(sloj('jahac:tijelo:ispred', k), sloj('jahac:tijelo:iza', k))
            A = (tij[..., 3] > 0).astype(np.float32); best = None
            # tandem: 24 kadra su jedan okret pedala, 12 sličica pedaliranja također (po samom obrisu bi se ponekad uhvatila kriva)
            for b, bf in enumerate(B):
                if v == 'tandem' and b != ((k + 1) // 2) % n: continue
                bb = Image.fromarray(bf).getbbox(); T = (bf[bb[1]:bb[3], bb[0]:bb[2], 3] > 0).astype(np.float32)
                r = cv2.matchTemplate(A, T, cv2.TM_SQDIFF); mn, _, loc, _ = cv2.minMaxLoc(r)
                if best is None or mn < best[0]: best = (mn, b, loc[0] - bb[0], loc[1] - bb[1])
            _, b, ox, oy = best; kadrovi.append([b, int(ox), int(oy)])
            def u256(C):
                M = np.zeros((256, 256), bool); a = C[..., 3] > 0; ys, xs = np.where(a)
                xs2, ys2 = xs - ox, ys - oy; ok = (xs2 >= 0) & (xs2 < 256) & (ys2 >= 0) & (ys2 < 256); M[ys2[ok], xs2[ok]] = True; return M
            for ime_s in iza_imena: zona[b] |= u256(sloj(ime_s, k))
            blize[b] |= u256(sloj('jahac:tijelo:ispred', k))
        maske[kljuc] = [ndimage.binary_dilation(zona[b], iterations=2) & ~ndimage.binary_erosion(blize[b], iterations=1) for b in range(n)]
        out[v] = kadrovi
        print(f'  #62 {v} {jah}: sličice {[q[0] for q in kadrovi]}, pomak {kadrovi[0][1:]}')
    return out, maske

def prati_glavu(st_baza, st_predmet, baza_okviri):
    """Predmet na glavi (brada) bez vlastite animacije: bočna slika predmeta pomakne se za glavom u svakoj sličici
    (glava baze nađe se u sličici po izgledu, kao što radi i PixelLab kad kopira sloj)."""
    import cv2
    B = np.array(u_256(st_baza)); bb = Image.fromarray(B).getbbox()
    gl = B[bb[1]:bb[1] + 70, bb[0]:bb[2]]   # glava: gornjih 70 redaka lika
    m = (gl[..., 3] > 0).astype(np.float32); P = u_256(st_predmet); out = []
    for im in baza_okviri:
        F = np.array(u_256(im))
        r = cv2.matchTemplate(F[..., :3].astype(np.float32), gl[..., :3].astype(np.float32), cv2.TM_SQDIFF, mask=np.dstack([m] * 3))
        _, _, loc, _ = cv2.minMaxLoc(r); dx, dy = loc[0] - bb[0], loc[1] - bb[1]
        c = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); c.alpha_composite(P, (0, 0)); c = c.transform((256, 256), Image.AFFINE, (1, 0, -dx, 0, 1, -dy))
        out.append(c)
    return out

def podijeli_dalje(im, maska):
    """sličica jahanja → (bliži dio, daljnja noga potamnjena)"""
    d = np.array(u_256(im)); a = d[..., 3] > 0
    di = d.copy(); di[..., 3] = np.where(a & maska, d[..., 3], 0); di[..., :3] = (di[..., :3] * TAMNA).astype(np.uint8)
    dg = d.copy(); dg[..., 3] = np.where(a & ~maska, d[..., 3], 0)
    return Image.fromarray(dg, 'RGBA'), Image.fromarray(di, 'RGBA')

def main():
    a = json.load(open(IZ63, encoding='utf-8')); b = json.load(open(os.path.join(IZ61, 'ormar.json'), encoding='utf-8'))
    print('veza predmeta (#63 → ormar-ghibli)…'); veza = veza_63_61(a, b)
    put = {'v': 2, 'platno': 256, 'stopala': FEET, 'sredina': 128, 'anim': {'hod': 9, 'voz': 9, 'voz_od': 2, 'mag': 6, 'ped': 12},
           'red': UTOR_RED, 'spol': {}, 'vozila': {'magarac': {}, 'tandem': {}}}
    # dodatni izvoz: mapa po id-u predmeta (zadnjih 8 znakova) → mapa
    dod = {}
    if DODATNO:
        for s, lik in [('m', 'hodocasnik'), ('z', 'hodocasnica')]:
            for d in glob.glob(os.path.join(DODATNO, lik, 'items', '*')):
                m = re.search(r'-([0-9a-f]{8})$', d)
                if m: dod.setdefault(s, {})[m.group(1)] = d
            oj = os.path.join(DODATNO, lik, 'outfit.json')
            if os.path.exists(oj):
                for it in json.load(open(oj, encoding='utf-8'))['items']:
                    iid = it['item_id']; kratki = iid.split('-')[0] if ':' not in iid else iid.split(':')[0][:8] + ':' + iid.split(':')[1]
                    dod.setdefault(s, {})[kratki] = os.path.join(DODATNO, lik, it['folder'])
    for s, lik in [('m', 'hodocasnik'), ('z', 'hodocasnica')]:
        print(f'== {s}')
        L = b['likovi'][lik]; S = {'baza': {}, 'predmeti': {}}
        kad62, maske = jahac_62(s, lik)
        for v in kad62: put['vozila'][v][s] = kad62[v]
        AN = dict(ANIM, **JAHANJE[s])
        # baza
        pk = Pakir(); okv = {}; baza_im = {}
        for k, (ime, n) in AN.items():
            baza_im[k] = [ucitaj(os.path.join(IZ61, L['baza']['mapa'], ime, f'{i:02d}.png')) for i in range(n)]
        baza_im['st'] = [ucitaj(os.path.join(IZ61, L['baza']['mapa'], 'east.png'))]
        baza_im['sp'] = [ucitaj(os.path.join(IZ61, L['baza']['mapa'], 'south.png'))]
        for k, lst in baza_im.items():
            if k in maske:
                okv[k] = []; okv[k + 'i'] = []
                for i, im in enumerate(lst):
                    g, d = podijeli_dalje(im, maske[k][i]); okv[k].append(pk.dodaj(g)); okv[k + 'i'].append(pk.dodaj(d))
            else: okv[k] = [pk.dodaj(im) for im in lst]
        meta = pk.spremi(os.path.join(OUT, s, 'baza.png'))
        S['baza'] = {'d': f'{s}/baza.png', 'f': meta, 'a': okv, 'koza': koza_ref(ucitaj(os.path.join(IZ61, L['baza']['mapa'], 'east.png')))}
        # predmeti po id-u iz ormara u igri
        for q in a['spol'][s]['predmeti']:
            p = veza[s].get(str(q['id']))
            if not p: continue
            utor = p['utor']
            if utor == 'u_ruci' and p.get('stap') == 'iza': utor = 'stap_iza'
            kratki = p['id'][:8] + (':' + p['id'].split(':')[1] if ':' in p['id'] else '')
            dmapa = (dod.get(s) or {}).get(kratki) or (dod.get(s) or {}).get(p['id'][:8])
            fs = okviri_predmeta(p['mapa'], dmapa, AN)
            if utor in ('u_ruci', 'stap_iza'): fs = {k: v for k, v in fs.items() if k not in JAHANJE[s]}   # u vožnji ništa u rukama
            if utor == 'ruksak' and 'mag' in fs and 'ped' in fs:
                # PixelLab je na pedaliranju svaki ruksak nacrtao u rukama, ispred tijela; uzima se ruksak s magarca (isto sjedi,
                # ruke naprijed) i pomiče se za glavom i ramenima u svakoj sličici pedaliranja
                fs['ped'] = prati_glavu(baza_im['mag'][0], ucitaj(fs['mag'][0]), baza_im['ped'])
            if utor == 'brada':   # brada bez animacije jahanja ili pedaliranja ide za glavom
                for k in JAHANJE[s]:
                    if k not in fs: fs[k] = prati_glavu(baza_im['st'][0], ucitaj(fs['st'][0]), baza_im[k])
            if p.get('ocisti_tirkiz') or p['utor'] == 'kosa':
                fs = {k: [ocisti_tirkiz(ucitaj(f)) for f in v] for k, v in fs.items()}
            pk = Pakir(); okv = {}; pk2 = Pakir(); okv2 = {}
            for k, lst in fs.items():
                dalje = k in maske
                if dalje: okv[k + 'i'] = []
                if utor == 'ruksak':
                    okv[k] = []; okv2[k] = []
                    for i, f in enumerate(lst):
                        gore, iza = podijeli_ruksak(ucitaj(f), baza_im[k][i])
                        if dalje:   # na vozilu je cijeli ruksak u bližem sloju (iza tijela), a ono što pada na daljnju nogu ide iza vozila
                            g1, d1 = podijeli_dalje(gore, maske[k][i]); g2, d2 = podijeli_dalje(iza, maske[k][i])
                            okv[k].append(pk.dodaj(g1)); okv2[k].append(pk2.dodaj(g2)); d1.alpha_composite(d2); okv[k + 'i'].append(pk.dodaj(d1))
                        else: okv[k].append(pk.dodaj(gore)); okv2[k].append(pk2.dodaj(iza))
                elif dalje:
                    okv[k] = []
                    for i, f in enumerate(lst):
                        g, d = podijeli_dalje(ucitaj(f), maske[k][i]); okv[k].append(pk.dodaj(g)); okv[k + 'i'].append(pk.dodaj(d))
                else: okv[k] = [pk.dodaj(ucitaj(f)) for f in lst]
            meta = pk.spremi(os.path.join(OUT, s, f'p{q["id"]}.png'))
            e = {'d': f'{s}/p{q["id"]}.png', 'u': utor, 'f': meta, 'a': okv, 'n': q['n']}
            if utor == 'ruksak':
                meta2 = pk2.spremi(os.path.join(OUT, s, f'p{q["id"]}i.png'))
                e['iza'] = {'d': f'{s}/p{q["id"]}i.png', 'f': meta2, 'a': okv2}
            if p.get('skriva_kosu'): e['skriva'] = True
            if p.get('reze_kosu'): e['reze'] = True
            S['predmeti'][str(q['id'])] = e
            fali = [k for k in AN if k not in okv and not (utor in ('u_ruci', 'stap_iza') and k in JAHANJE[s])]
            print(f'  {q["id"]:>3} {utor:<9} {q["n"]:<30} {"(fali " + ", ".join(fali) + ")" if fali else ""}')
        put['spol'][s] = S
    # Isus, Gospa, golubica
    if ISUS_DIR:
        def serija(pref, n): return [ucitaj(os.path.join(ISUS_DIR, 'animacije', f'{pref}_{i}.png')) for i in range(n)]
        for ime, dijelovi in [
            ('isus', {'hod': serija('isus_hod_v3', 9), 'sp': serija('isus_disanje', 9), 'st': [ucitaj(os.path.join(ISUS_DIR, 'isus_GA_east.png'))], 'spr': [ucitaj(os.path.join(ISUS_DIR, 'isus_GA_south.png'))]}),
            ('gospa', {'dis': serija('gospa_disanjePM', 9), 'veo': serija('gospa_veo_v3', 9), 'st': [ucitaj(os.path.join(ISUS_DIR, 'gospa_GA_east.png'))], 'spr': [ucitaj(os.path.join(ISUS_DIR, 'gospa_GA_south.png'))]}),
            ('golubica', {'let': serija('golubica', 9)})]:
            pk = Pakir(); okv = {k: [pk.dodaj(im) for im in v] for k, v in dijelovi.items()}
            meta = pk.spremi(os.path.join(OUT, f'{ime}.png'))
            put[ime] = {'d': f'{ime}.png', 'f': meta, 'a': okv}
            print(f'== {ime}: {sum(len(v) for v in okv.values())} sličica')
    elif os.path.exists(os.path.join(OUT, 'put.json')):   # bez --isus: Isus, Gospa i golubica ostaju kakvi jesu
        staro = json.load(open(os.path.join(OUT, 'put.json'), encoding='utf-8'))
        for ime in ('isus', 'gospa', 'golubica'):
            if ime in staro: put[ime] = staro[ime]
    if GOSPA_POZE and 'gospa' in put:
        # postojeće Gospine sličice natrag u 256-prostor, pa zajedno s novim pozama u novi gospa.png
        e = put['gospa']; img = ucitaj(os.path.join(OUT, e['d'])); pk = Pakir(); okv = {}
        def stara(i):
            sx, sw, sh, dx, dy = e['f'][i]; c = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
            if sw: c.alpha_composite(img.crop((sx, 0, sx + sw, sh)), (dx, dy))
            return c
        for k, lst in e['a'].items():
            if k not in GOSPA_ANIM: okv[k] = [pk.dodaj(stara(i)) for i in lst]
        for k, (mapa, sl) in GOSPA_ANIM.items():
            okv[k] = [pk.dodaj(ucitaj(os.path.join(GOSPA_POZE, mapa, 'east', f'frame_{i:03d}.png'))) for i in sl]
        meta = pk.spremi(os.path.join(OUT, 'gospa.png'))
        put['gospa'] = {'d': 'gospa.png', 'f': meta, 'a': okv}
        print('== gospa: poze', {k: len(v) for k, v in okv.items()})
    json.dump(put, open(os.path.join(OUT, 'put.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('put.json', os.path.getsize(os.path.join(OUT, 'put.json')), 'B;', sum(os.path.getsize(f) for f in glob.glob(os.path.join(OUT, '**', '*.png'), recursive=True)) // 1024, 'KB slika')

if __name__ == '__main__':
    main()
