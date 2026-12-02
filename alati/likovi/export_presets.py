"""Izvoz gotovih likova (kompleta) za pregled: list svakog lika, slika svih likova i GIF hoda.
Upotreba: python3 export_presets.py [izlaz]"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from styles import STYLES as ALL_STYLES, EXPORT
STYLES = {k: ALL_STYLES[k] for k in EXPORT}
from presets import presets_catalog
from build import render_frames

import sys
OUT = sys.argv[1] if len(sys.argv) > 1 else 'izlaz_pregled'
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FR = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
BG = (233, 226, 208, 255)
INK = (70, 45, 30)
DIRS = {'A': 'stil_A_chibi', 'D': 'stil_D'}
OPIS = {'A': 'A – Chibi (64×96): krupna glava, velike oči',
        'B': 'B – Realno (64×96): prave proporcije, detaljno lice',
        'C': 'C – Klasik (48×64): kao prije, detaljnije lice i odjeća',
        'D': 'D – Novi (64×96): glava i vrat kao B, oči kao A, veća glava'}


def img(a):
    return Image.fromarray(a, 'RGBA')


def sheet(st, idle, walk):
    W, H = st.W, st.H
    s = np.zeros((H * 3, W * 8, 4), np.uint8)
    for i, f in enumerate(idle):
        s[0:H, i * W:(i + 1) * W] = f
    for i, f in enumerate(walk):
        s[H:2 * H, i * W:(i + 1) * W] = f
        s[2 * H:3 * H, i * W:(i + 1) * W] = f[:, ::-1]
    return s


def shadow(d, x, y, w, S):
    sh = Image.new('RGBA', (w, 8 * S), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((w * 0.2, S, w * 0.8, 6 * S), fill=(120, 95, 70, 70))
    return sh


def main():
    P = presets_catalog()
    frames = {}
    for key, st in STYLES.items():
        d = f'{OUT}/{DIRS[key]}/kompleti'
        os.makedirs(d, exist_ok=True)
        frames[key] = {}
        for pid, ime, o in P:
            idle, walk = render_frames(st, o)
            frames[key][pid] = (idle, walk)
            img(sheet(st, idle, walk)).save(f'{d}/{pid}.png')
        print('stil', key, 'ok')

    fl = ImageFont.truetype(FB, 17)
    ft = ImageFont.truetype(FB, 34)
    fs = ImageFont.truetype(FR, 19)

    # ---- svi likovi po stilu
    for key, st in STYLES.items():
        S = 3 if key == 'C' else 2
        cols = 7
        cw, ch = st.W * S + 26, st.H * S + 48
        top = 80
        im = Image.new('RGBA', (cols * cw + 26, top + -(-len(P) // cols) * ch + 10), BG)
        dr = ImageDraw.Draw(im)
        dr.text((26, 20), f'Hodočasnik – {OPIS[key]}', font=ImageFont.truetype(FB, 24), fill=INK)
        for i, (pid, ime, o) in enumerate(P):
            x, y = 26 + (i % cols) * cw, top + (i // cols) * ch
            f0 = frames[key][pid][0][0]
            im.alpha_composite(shadow(dr, x, y, st.W * S, S), (x, y + st.H * S - 7 * S))
            im.alpha_composite(img(f0).resize((st.W * S, st.H * S), Image.NEAREST), (x, y))
            words = ime.split(' ')
            lines = [ime] if dr.textlength(ime, font=fl) < cw - 6 else [' '.join(words[:-1]), words[-1]]
            for j, ln in enumerate(lines):
                dr.text((x + (st.W * S - dr.textlength(ln, font=fl)) / 2, y + st.H * S + 2 + j * 19), ln, font=fl, fill=(60, 40, 28))
        im.convert('RGB').save(f'{OUT}/{DIRS[key]}/svi_likovi.png')

        # GIF hoda
        S2 = 2
        gw, gh = st.W * S2, st.H * S2
        gifs = []
        for fi in range(8):
            g = Image.new('RGBA', (cols * gw + 16, 3 * gh + 16), BG)
            for i, (pid, ime, o) in enumerate(P):
                g.alpha_composite(img(frames[key][pid][1][fi]).resize((gw, gh), Image.NEAREST), (8 + (i % cols) * gw, 8 + (i // cols) * gh))
            gifs.append(g.convert('RGB').quantize(colors=255, method=Image.MEDIANCUT, dither=Image.Dither.NONE))
        gifs[0].save(f'{OUT}/{DIRS[key]}/hod.gif', save_all=True, append_images=gifs[1:], duration=100, loop=0)



if __name__ == '__main__':
    main()
