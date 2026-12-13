#!/usr/bin/env python3
"""Sličice predmeta za ormar: cijeli predmet nacrtan sam za sebe (PixelLab, 64x64), a ne sloj kako stoji na liku.

Ulaz:  alati/likovi/ghibli/ikone/<spol>_<id>.png   (do 64x64, prozirna pozadina; spol m ili z, id iz ormar_ghibli.json)
Izlaz: likovi/ghibli/ikone_m.png, likovi/ghibli/ikone_z.png   (atlasi, svaka sličica obrezana na svoj sadržaj)
       likovi/ghibli/ikone.json   {"v": N, "spol": {"m": {"atlas": ..., "i": {"<id>": [x, y, w, h]}}, ...}}

ormar.js crta sličicu iz atlasa kad postoji, inače uzima stari sloj s lika. Boju koju igrač odabere stavlja istom
funkcijom (oboji) kao i na lik. Na liku se predmet i dalje crta iz likovi/ghibli/{m,z}.png, ovo su samo sličice u ormaru.

  python3 alati/likovi/ghibli/ikone_pakiraj.py
"""
import json, os, re, sys
from PIL import Image

KORIJEN = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
IZVOR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ikone')
CILJ = os.path.join(KORIJEN, 'likovi', 'ghibli')
SIRINA = 512   # širina atlasa
RAZMAK = 1


def main():
    gh = json.load(open(os.path.join(CILJ, 'ormar_ghibli.json')))
    poznati = {sp: {p['id'] for p in gh['spol'][sp]['predmeti']} for sp in gh['spol']}
    po_spolu = {}
    for f in sorted(os.listdir(IZVOR)):
        m = re.fullmatch(r'([mz])_(\d+)\.png', f)
        if not m:
            continue
        sp, pid = m.group(1), int(m.group(2))
        if pid not in poznati.get(sp, set()):
            sys.exit(f'{f}: nema predmeta {sp}:{pid} u ormar_ghibli.json')
        im = Image.open(os.path.join(IZVOR, f)).convert('RGBA')
        bb = im.getbbox()
        if not bb:
            sys.exit(f'{f}: prazna slika')
        po_spolu.setdefault(sp, []).append((pid, im.crop(bb)))
    staro = {}
    try:
        staro = json.load(open(os.path.join(CILJ, 'ikone.json')))
    except FileNotFoundError:
        pass
    out = {'v': int(staro.get('v', 0)) + 1, 'spol': {}}
    for sp, L in sorted(po_spolu.items()):
        L.sort(key=lambda t: (-t[1].height, t[0]))   # redovi po visini, da atlas bude zbijen
        x = y = vis = 0; mjesta = {}
        for pid, im in L:
            if x + im.width > SIRINA:
                x = 0; y += vis + RAZMAK; vis = 0
            mjesta[pid] = (x, y, im.width, im.height)
            x += im.width + RAZMAK; vis = max(vis, im.height)
        atlas = Image.new('RGBA', (SIRINA, y + vis), (0, 0, 0, 0))
        for pid, im in L:
            atlas.paste(im, mjesta[pid][:2])
        ime = f'ikone_{sp}.png'
        atlas.save(os.path.join(CILJ, ime), optimize=True)
        out['spol'][sp] = {'atlas': f'likovi/ghibli/{ime}', 'i': {str(k): list(v) for k, v in sorted(mjesta.items())}}
        nema = sorted(p['id'] for p in gh['spol'][sp]['predmeti'] if p['m'] not in ('kosa', 'brada') and p['id'] not in mjesta)
        print(f'{sp}: {len(L)} sličica, atlas {atlas.size[0]}x{atlas.size[1]}' + (f', bez sličice: {nema}' if nema else ''))
    json.dump(out, open(os.path.join(CILJ, 'ikone.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print('ikone.json v', out['v'])


if __name__ == '__main__':
    main()
