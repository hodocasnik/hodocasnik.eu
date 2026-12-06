#!/usr/bin/env python3
"""Podloga karte puta: reljef, raslinje, dubine mora, rijeke, jezera i mjesta.

Iz javnih izvora složi:
  data/reljef.png   mreža u istoj Mercatorovoj projekciji kao karta (osnovne jedinice S, TX, TY iz data/karta.json):
                    R = visina (0 = Mrtvo more, ~20 = razina mora), G = raslinje (0 pustinja .. 255 bujno zelenilo),
                    B = dubina mora (0 = plićak do 200 m, 255 = dublje od 3000 m), sve zaglađeno
  data/karta.json   ključevi "reljef" (gdje je mreža), "rijeke" ([velike, ostale] kao putanje), "jezera" (putanja),
                    "mjesta" ([[lat, lon, veličina 1..4], ...]); "ukrasi" (svjetionici, brodovi, kit...) se ne diraju.

Izvori (javno dobro):
  Natural Earth (naturalearthdata.com), vektori 1:10m: rijeke, jezera, naselja, dubine (preko github.com/nvkelso/natural-earth-vector)
  Natural Earth III, Tom Patterson (shadedrelief.com): karta visina elev_bump i boje tla 2_no_clouds
  (4096 x 2048, preko github.com/turban/webgl-earth)

Pokretanje: python3 alati/karta_podloga.py   (treba numpy i Pillow; preuzeto se čuva u alati/.cache/)
"""
import json, math, os, urllib.request
import numpy as np
from PIL import Image, ImageDraw

KORIJEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
KARTA = os.path.join(KORIJEN, 'data', 'karta.json')
RELJEF = os.path.join(KORIJEN, 'data', 'reljef.png')
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.cache')
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
NE3 = 'https://raw.githubusercontent.com/turban/webgl-earth/master/images/'

LON0, LON1, LAT0, LAT1 = 6.5, 42.0, 27.0, 52.5   # sve što karta može pokazati, i na uskom mobitelu
KORAK = 3.0                                        # osnovnih jedinica po ćeliji mreže (oko 9 km)
TOL = .7                                           # pojednostavljenje jezera, u osnovnim jedinicama (rijeke 1.2)

# rijeke iz ne_10m_rivers_europe (sitnije), uz sve iz ne_10m_rivers_lake_centerlines do scalerank 9
EU_RIJEKE = {'Neretva', 'Arno', 'Aoos', 'Strimonas', 'Mesta', 'Gediz', 'Seyhan', 'S. Göksu', 'Küçük Menderes', 'Acheloos',
             'Kupa', 'Una', 'Piave', 'Volturno', 'Treska', 'Tundzha', 'Vrbas', 'Bosna', 'Ergene', 'Morača', 'Devoll', 'Lim'}
VELIKE = {'Nile', 'Rosetta Branch', 'Damietta Branch', 'Danube', 'Donau', 'Po', 'Euphrates', 'Firat', 'Al Furat', 'Dniester', 'Dnipro'}
# jezera kojih nema u Natural Earth 1:10m: [ime, lat, lon, poluos istok-zapad (km), poluos sjever-jug (km), zakret (°)]
DODATNA_JEZERA = [['Iznik', 40.435, 29.515, 16.5, 5.5, -6], ['Trasimeno', 43.135, 12.105, 6.5, 5.5, 0],
                  ['Sapanca', 40.72, 30.27, 8, 2.4, 0], ['Uluabat', 40.17, 28.58, 10, 4.5, 8], ['Dojran', 41.2, 22.73, 4.2, 4.5, 0],
                  ['Vransko', 43.885, 15.58, 6.5, 1.4, -38], ['Bled', 46.363, 14.093, 1.2, .8, 0]]


def preuzmi(url):
    os.makedirs(CACHE, exist_ok=True)
    put = os.path.join(CACHE, url.rsplit('/', 1)[1])
    if not os.path.exists(put):
        print('preuzimam', url)
        with urllib.request.urlopen(url, timeout=300) as r, open(put + '.dio', 'wb') as f:
            f.write(r.read())
        os.rename(put + '.dio', put)
    return put


def main():
    D = json.load(open(KARTA, encoding='utf-8'))
    S, TX, TY = D['S'], D['TX'], D['TY']
    merc = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
    proj = lambda lat, lon: (S * math.radians(lon) + TX, -S * merc(lat) + TY)
    X0, Y0 = proj(LAT1, LON0)
    X1, Y1 = proj(LAT0, LON1)
    W, H = int((X1 - X0) / KORAK) + 1, int((Y1 - Y0) / KORAK) + 1
    print('mreža', W, 'x', H)
    gx = X0 + (np.arange(W) + .5) * KORAK
    gy = Y0 + (np.arange(H) + .5) * KORAK
    lon = np.degrees((gx - TX) / S)
    lat = np.degrees(np.arctan(np.sinh((TY - gy) / S)))

    # kopno iste putanje kao na karti (zbog popunjavanja uz obalu)
    def maska(putanje, crtaj):
        im = Image.new('L', (W, H), 0)
        dr = ImageDraw.Draw(im)
        for p in putanje:
            crtaj(dr, [((x - X0) / KORAK, (y - Y0) / KORAK) for x, y in p])
        return np.asarray(im) > 0

    def iz_putanje(s):
        out, cur = [], None
        for tok in s.replace('M', ' M').replace('L', ' L').replace('Z', ' Z').split():
            if tok[0] == 'M':
                cur = [tuple(map(float, tok[1:].split(',')))]
                out.append(cur)
            elif tok[0] == 'L':
                cur.append(tuple(map(float, tok[1:].split(','))))
        return out
    kopno = maska(iz_putanje(D['kopno']), lambda dr, p: len(p) > 2 and dr.polygon(p, fill=1))

    # rasteri Natural Earth III (ekvidistantna valjkasta projekcija), bilinearno
    def uzorak(img, la, lo):
        a = np.asarray(img).astype(np.float32)
        h, w = a.shape[:2]
        fx = (lo + 180) / 360 * w - .5
        fy = (90 - la) / 180 * h - .5
        FX, FY = np.meshgrid(fx, fy)
        x0 = np.floor(FX).astype(int); y0 = np.floor(FY).astype(int); tx = FX - x0; ty = FY - y0
        x0 = np.clip(x0, 0, w - 2); y0 = np.clip(y0, 0, h - 2)
        if a.ndim == 3: tx = tx[..., None]; ty = ty[..., None]
        return (a[y0, x0] * (1 - tx) * (1 - ty) + a[y0, x0 + 1] * tx * (1 - ty) + a[y0 + 1, x0] * (1 - tx) * ty + a[y0 + 1, x0 + 1] * tx * ty)
    elev = uzorak(Image.open(preuzmi(NE3 + 'elev_bump_4k.jpg')).convert('L'), lat, lon)
    boja = uzorak(Image.open(preuzmi(NE3 + '2_no_clouds_4k.jpg')).convert('RGB'), lat, lon)

    # visina: razina mora je oko 23 u elev_bump, Mrtvo more oko 13; dva puta razvučeno
    R = np.clip((elev - 13) * 2.2, 0, 255)
    # raslinje iz boje: zelenije od crvenoga je bujnije, svijetlo i blijedo je pustinja (sjene reljefa se poništavaju dijeljenjem svjetlinom)
    r, g, b = boja[..., 0], boja[..., 1], boja[..., 2]
    L = (r + g + b) / 3 + 1
    m = np.clip(.5 + 2.6 * (g - r) / L - np.clip((L - 150) / 90, 0, 1), 0, 1)
    pust = np.clip((L - 168) / 28, 0, 1)
    G = (1 - pust) * (40 + m * 215) + pust * 14
    # snijeg i led (Alpe): bijelo i visoko
    G = np.where((L > 175) & (R > 150), 250, G)

    # dubine mora iz Natural Earth: 0 do 200 m, 200 do 1000, 1000 do 2000, 2000 do 3000, dublje
    def poligoni(f):
        d = json.load(open(preuzmi(NE + f + '.geojson'), encoding='utf-8'))
        for ft in d['features']:
            gm = ft['geometry']
            if not gm: continue
            for poly in ([gm['coordinates']] if gm['type'] == 'Polygon' else gm['coordinates']):
                yield poly
    dub = np.zeros((H, W), np.float32)
    for f in ['ne_10m_bathymetry_K_200', 'ne_10m_bathymetry_J_1000', 'ne_10m_bathymetry_I_2000', 'ne_10m_bathymetry_H_3000']:
        im = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(im)
        for poly in poligoni(f):
            ext = [proj(max(-85, min(85, la)), lo) for lo, la in poly[0]]
            if max(x for x, _ in ext) < X0 or min(x for x, _ in ext) > X1 or max(y for _, y in ext) < Y0 or min(y for _, y in ext) > Y1: continue
            dr.polygon([((x - X0) / KORAK, (y - Y0) / KORAK) for x, y in ext], fill=1)
            for hole in poly[1:]:
                dr.polygon([((x - X0) / KORAK, (y - Y0) / KORAK) for x, y in (proj(la, lo) for lo, la in hole)], fill=0)
        dub += np.asarray(im)
    B = dub * 63.75

    # uz obalu: kopno preuzme vrijednosti mora i obrnuto (najbliža ćelija), da karta u finim pikselima ne pokupi krivo
    def popuni(a, valja):
        # gura i vuče (piramida): prazne ćelije dobiju prosjek najbližih valjanih, glatko i bez pruga
        A, M = [np.where(valja, a, 0).astype(np.float64)], [valja.astype(np.float64)]
        while min(A[-1].shape) > 1:
            x, m = A[-1], M[-1]
            if x.shape[0] % 2: x = np.vstack([x, x[-1:] * 0]); m = np.vstack([m, m[-1:] * 0])
            if x.shape[1] % 2: x = np.hstack([x, x[:, -1:] * 0]); m = np.hstack([m, m[:, -1:] * 0])
            A.append(x[0::2, 0::2] + x[1::2, 0::2] + x[0::2, 1::2] + x[1::2, 1::2])
            M.append(m[0::2, 0::2] + m[1::2, 0::2] + m[0::2, 1::2] + m[1::2, 1::2])
        v = np.where(M[-1] > 0, A[-1] / np.maximum(M[-1], 1e-9), 0)
        for l in range(len(A) - 2, -1, -1):
            h, w = A[l].shape
            up = np.repeat(np.repeat(v, 2, 0), 2, 1)[:h, :w]
            v = np.where(M[l] > 0, A[l] / np.maximum(M[l], 1e-9), up)
        return np.where(valja, a, v)
    R = popuni(R, kopno); G = popuni(G, kopno); B = popuni(B, ~kopno)

    def zagladi(a, s):
        k = np.exp(-.5 * (np.arange(-3, 4) / s) ** 2); k /= k.sum()
        a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3, mode='edge'), k, 'valid'), 1, a)
        return np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3, mode='edge'), k, 'valid'), 0, a)
    R = zagladi(R, .7); G = zagladi(G, 1.1); B = zagladi(B, 1.4)
    # daleko od obale druga strana ne treba (PNG je onda manji)
    def siri(m, n):
        for _ in range(n):
            m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
        return m
    blizuK, blizuM = siri(kopno, 5), siri(~kopno, 5)
    R = np.where(blizuK, R, 0); G = np.where(blizuK, G, 0); B = np.where(blizuM, B, 0)
    # zaokruženo na korake (dovoljno za karte, a PNG je dvaput manji)
    q = lambda a, k: (np.round(a / k) * k).clip(0, 255)
    rgb = np.dstack([q(R, 2), q(G, 6), q(B, 8)]).astype(np.uint8)
    Image.fromarray(rgb, 'RGB').save(RELJEF, optimize=True)
    print('reljef.png', os.path.getsize(RELJEF), 'B')

    # rijeke i jezera kao putanje (osnovne jedinice), pojednostavljene
    def dp(p, tol):
        if len(p) < 3: return p
        a, b = np.array(p[0]), np.array(p[-1]); d = b - a; n = np.hypot(*d) or 1
        dist = [abs(d[0] * (q[1] - a[1]) - d[1] * (q[0] - a[0])) / n for q in p[1:-1]]
        i = int(np.argmax(dist)) + 1
        if dist[i - 1] > tol: return dp(p[:i + 1], tol)[:-1] + dp(p[i:], tol)
        return [p[0], p[-1]]
    unutra = lambda x, y: X0 - 20 <= x <= X1 + 20 and Y0 - 20 <= y <= Y1 + 20
    def putanja(linije, zatvori=False):
        out = []
        for l in linije:
            if zatvori:   # zatvoreni prsten: bez ponovljene zadnje točke, pojednostavljen u dvije polovice
                if len(l) > 1 and tuple(l[0]) == tuple(l[-1]): l = l[:-1]
                h = len(l) // 2
                l = dp(l[:h + 1], TOL)[:-1] + dp(l[h:] + l[:1], TOL)[:-1] if len(l) > 3 else l
            else: l = dp(l, 1.2)
            if len(l) < 2 or not any(unutra(x, y) for x, y in l): continue
            if zatvori and (len(l) < 4 or abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(l, l[1:] + l[:1]))) < 2): continue   # premala jezera
            out.append('M' + 'L'.join(f'{round(x, 1):g},{round(y, 1):g}' for x, y in l) + ('Z' if zatvori else ''))
        return ''.join(out)
    def linije(gm):
        if gm['type'] == 'LineString': return [gm['coordinates']]
        if gm['type'] == 'MultiLineString': return gm['coordinates']
        return []
    velike, ostale = [], []
    for ft in json.load(open(preuzmi(NE + 'ne_10m_rivers_lake_centerlines.geojson'), encoding='utf-8'))['features']:
        p = ft['properties']
        if not ft['geometry'] or (p.get('scalerank') or 99) > 9: continue
        for l in linije(ft['geometry']):
            (velike if p.get('name') in VELIKE else ostale).append([proj(la, lo) for lo, la in l])
    for ft in json.load(open(preuzmi(NE + 'ne_10m_rivers_europe.geojson'), encoding='utf-8'))['features']:
        p = ft['properties']
        if not ft['geometry'] or p.get('name') not in EU_RIJEKE or p.get('featurecla') != 'River': continue
        for l in linije(ft['geometry']): ostale.append([proj(la, lo) for lo, la in l])
    jez = []
    for ft in json.load(open(preuzmi(NE + 'ne_10m_lakes.geojson'), encoding='utf-8'))['features']:
        gm = ft['geometry']
        if not gm: continue
        for poly in ([gm['coordinates']] if gm['type'] == 'Polygon' else gm['coordinates']):
            jez.append([proj(la, lo) for lo, la in poly[0]])
    for ime, la, lo, rx, ry, kut in DODATNA_JEZERA:
        k = math.radians(kut); pts = []
        for i in range(24):
            t = 2 * math.pi * i / 24; ex, ey = rx * math.cos(t), ry * math.sin(t)
            dx, dy = ex * math.cos(k) - ey * math.sin(k), ex * math.sin(k) + ey * math.cos(k)
            pts.append(proj(la + dy / 111.0, lo + dx / (111.0 * math.cos(math.radians(la)))))
        jez.append(pts)

    # naselja: Natural Earth do scalerank 7, veličina po broju stanovnika
    mjesta = []
    for ft in json.load(open(preuzmi(NE + 'ne_10m_populated_places_simple.geojson'), encoding='utf-8'))['features']:
        p = ft['properties']; lo, la = ft['geometry']['coordinates'][:2]
        if not (LON0 <= lo <= LON1 and LAT0 <= la <= LAT1) or p['scalerank'] > 7: continue
        pop = p['pop_max'] or 0
        v = 4 if pop >= 2e6 else 3 if pop >= 5e5 else 2 if pop >= 1e5 else 1
        mjesta.append([round(la, 2), round(lo, 2), v])
    mjesta.sort(key=lambda m: -m[2])

    D['reljef'] = {'x0': round(X0, 2), 'y0': round(Y0, 2), 'korak': KORAK, 'w': W, 'h': H,
                   'izvor': 'Natural Earth III (Tom Patterson, shadedrelief.com) i Natural Earth 1:10m, javno dobro; alati/karta_podloga.py'}
    D['rijeke'] = [putanja(velike), putanja(ostale)]
    D['jezera'] = putanja(jez, True)
    D['mjesta'] = mjesta
    s = json.dumps(D, ensure_ascii=False, separators=(',', ':'))
    # isti oblik kao prije: ključevi u svom retku
    for k in D:
        if k not in ('S', 'TX', 'TY'): s = s.replace(f',"{k}":', f',\n"{k}":', 1)
    open(KARTA, 'w', encoding='utf-8').write(s)
    print('karta.json', os.path.getsize(KARTA), 'B;', 'rijeke', len(D['rijeke'][0]) + len(D['rijeke'][1]), 'jezera', len(D['jezera']), 'mjesta', len(mjesta))


if __name__ == '__main__':
    main()
