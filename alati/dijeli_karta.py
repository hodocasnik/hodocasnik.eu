"""Karta za story karticu u podijeli.js: izrez naslikane podloge (karta/podloga.webp) oko cijelog puta od Rima do Jeruzalema
i koordinate postaja i međutočaka puta u tom izrezu.

Pokretanje iz korijena repozitorija:  python3 alati/dijeli_karta.py
Izlaz:  karta/dijeli.webp  (izrez, WebP 82)  i  karta/dijeli.json  ({postaje: {ime: [x, y]}, putevi: {"A>B": [[x, y], ...]}, more: [...]})
Projekcija je ista kao u karta.js: točka (lat, lon) u osnovnim jedinicama je (S*lon + TX, -S*merc(lat) + TY),
a u slici podloge na (ox + x*kf, oy + y*kf). Kad se promijeni podloga ili karta.json, pokreni ponovno i podigni ?v= u podijeli.js.
"""
import json
import math
from PIL import Image

d = json.load(open('data/karta.json', encoding='utf-8'))
P = d['podloga']
S, TX, TY = d['S'], d['TX'], d['TY']
rad = lambda a: a * math.pi / 180
merc = lambda la: math.log(math.tan(math.pi / 4 + rad(la) / 2))


def px(lat, lon):
    x = S * rad(lon) + TX
    y = -S * merc(lat) + TY
    return P['ox'] + x * P['kf'], P['oy'] + y * P['kf']


src = P['src'].split('?')[0]
im = Image.open(src)
tocke = {n: px(v['lat'], v['lon']) for n, v in d['postaje'].items()}
xs = [p[0] for p in tocke.values()]
ys = [p[1] for p in tocke.values()]
x0, y0 = int(max(0, min(xs) - 150)), int(max(0, min(ys) - 140))
x1, y1 = int(min(im.width, max(xs) + 150)), int(min(im.height, max(ys) + 160))
izrez = im.crop((x0, y0, x1, y1))
izrez.save('karta/dijeli.webp', quality=82, method=6)

r = lambda p: [round(p[0] - x0, 1), round(p[1] - y0, 1)]
out = {
    '_napomena': 'Izrađuje alati/dijeli_karta.py iz karta/podloga.webp i data/karta.json. Koordinate su pikseli u karta/dijeli.webp.',
    'sirina': izrez.width, 'visina': izrez.height,
    'postaje': {n: r(p) for n, p in tocke.items()},
    'putevi': {k: [r(px(a, b)) for a, b in v] for k, v in d['putevi'].items()},
    'more': d.get('more', []),
}
json.dump(out, open('karta/dijeli.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('karta/dijeli.webp', izrez.size, 'izrez', (x0, y0, x1, y1))
