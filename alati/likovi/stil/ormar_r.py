"""Svaki predmet iz ormara na lutki (sprijeda), u zadanom stilu: izlaz/ormar/{stil}/{slot}__{id}.png"""
import os, sys, numpy as np
from multiprocessing import Pool
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.environ.get('IZLAZ', 'izlaz'), 'ormar')
ZENSKO = {'haljina', 'haljina_k', 'bluza', 'suknja', 'suknja_obrub', 'suknja_k', 'pregaca', 'pregaca_k', 'veo', 'marama', 'marama_obrub', 'kukuljica'}
PRESKOCI = {'koza', 'lice', 'kosa', 'brada', 'aureola'}


def lutka(it):
    sp = 'f' if it['id'] in ZENSKO and it['slot'] != 'vrat' else 'm'
    o = {'spol': sp, 'koza': ('tijelo', {'boja': '#f3cfa8'}), 'lice': ('oci', {'oci': '#6a4226', 'obrve': '#6b4226'}),
         'kosa': ('kratka', {'boja': '#6b4226'}), it['slot']: (it['id'], {})}
    return o


def posao(arg):
    s, slot, iid = arg
    import stil
    from catalog import item
    from build import render_parts, layers, stack
    stil.postavi(s)
    o = lutka(item(slot, iid))
    a = stack(layers(render_parts(stil.st, o, 'front', 0)))
    f = 2 if s.startswith('fino') or s == 'C' else 1
    a = stil.umanji(a, f)
    os.makedirs(f'{OUT}/{s}', exist_ok=True)
    Image.fromarray(a).save(f'{OUT}/{s}/{slot}__{iid}.png')
    return s, slot, iid


if __name__ == '__main__':
    import stil
    from catalog import ITEMS
    stilovi = sys.argv[1].split(',')
    jobs = [(s, it['slot'], it['id']) for s in stilovi for it in ITEMS if it['slot'] not in PRESKOCI]
    with Pool(2) as pool:
        n = sum(1 for _ in pool.imap_unordered(posao, jobs))
    print(n, 'slika')
