"""Deset svetaca za album: chibi likovi (stil A, 64×96) iz istih dijelova kao hodočasnik, Isus i Gospa,
s atributima svakog sveca (ključevi, mitra, pastoral, monstranca, ljiljan, mač, svijeće, križ…).
Upotreba: python3 sveci.py izlaz/   → izlaz/sveci.png (atlas: red 0 mirno, red 1 disanje) i izlaz/sveci.json"""
import json
import os
import sys

import numpy as np
from PIL import Image

from build import call_slot, hair_hidden, layers, stack, breath
from catalog import item
from lik import GOLD
from px2 import M as M0, CV, disc, ell, hx, light, dark, mirror, poly, rect, taper, tline, dilate
from slots import Lik
from styles import STYLES

ST = STYLES['A']
I = 'ispred'
ZLATO, ZLATO_T, SREBRO = '#e8c547', '#b98a2a', '#d8dde6'
BIJELA = '#f2efe6'


def K(boja):
    return ('tijelo', {'boja': boja})


def O(oci='#6a4226'):
    return ('oci', {'oci': oci})


# ---------------------------------------------------------------- atributi
def hand(r, sd):
    """Središte šake: 'L' je s gledateljeve lijeve (rekvizit), 'R' s desne (u ruci)."""
    x, y = r.arm['hd']
    return (x, y) if sd == 'L' else (ST.W - x, y)


def saka(r, sd, koza):
    """Šaka ponovno preko predmeta, da ga drži."""
    x, y = hand(r, sd)
    r.add(ell(x, y, r.st.hand_r * 0.95, r.st.hand_r * 1.05), koza, I, 'u_ruci', sh=None)


def kljucevi(r, koza, sd='L'):
    x, y = hand(r, sd)
    f = -1 if sd == 'L' else 1
    # dva velika ključa podignuta iz šake: zlatni i srebrni, prekriženi
    for (x0, y0), (x1, y1), col, sm in (((x - 3.5 * f, y + 3), (x + 6.5 * f, y - 20), ZLATO, f), ((x + 4.5 * f, y + 3), (x - 3.0 * f, y - 20), SREBRO, -f)):
        bow = disc(x0, y0 + 1.5, 3.4) & ~disc(x0, y0 + 1.5, 1.6)
        shaft = tline((x0, y0), (x1, y1), 1.8)
        dx_, dy_ = (x1 - x0), (y1 - y0)
        L = (dx_ ** 2 + dy_ ** 2) ** .5
        nx, ny = -dy_ / L * sm, dx_ / L * sm
        bit = M0()
        for t in (0.82, 0.93):
            px_, py_ = x0 + dx_ * t, y0 + dy_ * t
            bit |= tline((px_, py_), (px_ + nx * 3.6, py_ + ny * 3.6), 1.7)
        r.add(bow | shaft | bit, col, I, 'u_ruci', k=1)
    saka(r, sd, koza)


def mitra(r, boja=BIJELA, trak=ZLATO):
    cx, top = r.hx, r.hy - r.ry - 13
    base = r.hy - r.ry + 5
    m = poly([(cx - 9.5, base), (cx - 9.5, base - 7), (cx - 3, top + 2.5), (cx, top), (cx + 3, top + 2.5), (cx + 9.5, base - 7), (cx + 9.5, base)])
    traka = (rect(cx - 1.4, top + 1, cx + 0.4, base) | rect(cx - 9.5, base - 2.2, cx + 9.5, base)) & m
    kriz = rect(cx - 0.5, top + 4.5, cx - 0.5, top + 8.5) | rect(cx - 2, top + 6, cx + 1, top + 6)
    r.add(m, boja, 'glava', 'pokrivalo', k=2, extra=[(traka, trak), (kriz & ~traka, trak)])


def pastoral(r, koza, boja=ZLATO):
    x, y = hand(r, 'L')
    top = r.hy - 6
    st = tline((x - 0.3, ST.ankle_y + ST.foot_h - 1), (x - 0.3, top), 2.0)
    c1 = taper((x - 0.3, top), (x - 0.8, top - 5), 2.0, 2.0) | taper((x - 0.8, top - 5), (x - 4.5, top - 7.5), 2.0, 2.0)
    c2 = taper((x - 4.5, top - 7.5), (x - 7.5, top - 5), 2.0, 2.0) | taper((x - 7.5, top - 5), (x - 6.5, top - 2), 2.0, 1.6) | disc(x - 5.0, top - 2.6, 1.3)
    cvor = ell(x - 0.3, top + 2, 1.9, 1.3)
    r.add(st | c1 | c2 | cvor, boja, I, 'rekvizit', k=1, extra=[(cvor, ZLATO_T)])
    saka(r, 'L', koza)


def pluvijal(r, boja, rub=ZLATO):
    """Biskupski plašt: otvoren sprijeda, zlatni obrub i kopča."""
    st, cx = r.st, r.cx
    C = hx(boja)
    w0, w1 = r.shw + st.upper_w + 1.0, r.shw + st.upper_w + 3.0
    back = poly([(cx - st.nhw - 2, st.sh_y - 1.5), (cx + st.nhw + 2, st.sh_y - 1.5), (cx + w0, st.sh_y + 2), (cx + w1, st.ankle_y - 1),
                 (cx - w1, st.ankle_y - 1), (cx - w0, st.sh_y + 2)])
    r.add(back, dark(C, 0.9), 'iza', 'ogrtac', k=2)
    for s in (-1, 1):
        x_in = 2.5
        pan = poly([(cx + s * (st.nhw + 0.5), st.sh_y - 1.6), (cx + s * (r.shw + 1.5), st.sh_y - 0.4), (cx + s * (r.shw + st.upper_w - 0.5), st.sh_y + 6),
                    (cx + s * (r.hhw + 3.5), st.ankle_y - 1.5), (cx + s * (x_in + 2.6), st.ankle_y - 1.5), (cx + s * x_in, st.sh_y + 4)])
        orf = pan & ~dilate(dilate(pan & ~(dilate(pan) ^ pan)))
        edge_in = pan & (np.abs(CV.PCX - (cx + s * (x_in + 0.9 + (CV.PCY - st.sh_y) * 0.06))) < 1.3)
        r.add(pan, C, 'ruka', 'ogrtac', k=2, sh='r' if s > 0 else 'l', extra=[(edge_in, rub)])
    kop = ell(cx, st.sh_y + 2.5, 2.2, 1.6)
    r.add(kop, rub, 'ruka', 'ogrtac', k=1, extra=[(disc(cx - 0.5, st.sh_y + 2.2, 0.8), '#c0392b')])


def palma(r, koza):
    x, y = hand(r, 'R')
    top = (x + 6, y - 24)
    stem = tline((x, y + 2), top, 1.2)
    lis = stem.copy()
    for i in range(1, 9):
        t = i / 9
        px_, py_ = x + (top[0] - x) * t, y + 2 + (top[1] - y - 2) * t
        L = 4.2 * (1 - abs(t - 0.55)) + 0.6
        lis |= tline((px_, py_), (px_ - L, py_ + L * 0.35), 1.0) | tline((px_, py_), (px_ + L * 0.9, py_ + L * 0.55), 1.0)
    r.add(lis, '#4f9a4a', I, 'u_ruci', k=1, extra=[(stem, '#3a6f35')])
    saka(r, 'R', koza)


def svijece(r, koza):
    x, y = hand(r, 'R')
    cx, cy = x + 1, y - 7
    out = []
    for s in (-1, 1):
        a, b = (cx - s * 5.5, cy + 8), (cx + s * 5.5, cy - 9)
        out.append((a, b))
        r.add(tline(a, b, 2.2), '#f6efd8', I, 'u_ruci', k=1)
    for a, b in out:
        fx, fy = b[0] + (b[0] - a[0]) * 0.12, b[1] - 2.2
        r.add(ell(fx, fy, 1.4, 2.4), '#ffb453', I, 'u_ruci', ol=False, sh=None, extra=[(ell(fx, fy + 0.6, 0.7, 1.2), '#fff1b0')])
    r.add(ell(cx, cy - 0.5, 2.0, 1.4), '#c0392b', I, 'u_ruci', k=1)
    saka(r, 'R', koza)


def knjiga_kugle(r, koza):
    x, y = hand(r, 'R')
    bk = rect(x - 3, y - 5, x + 3, y + 1)
    r.add(bk, '#8a2f3a', I, 'u_ruci', k=1, extra=[(bk & (CV.PCY < y - 4), '#efe3c2')])
    for gx, gy in ((x - 1.6, y - 7.0), (x + 1.8, y - 7.0), (x + 0.1, y - 10.0)):
        r.add(disc(gx, gy, 1.9), '#f2c43c', I, 'u_ruci', k=1, extra=[(disc(gx - 0.6, gy - 0.6, 0.7), '#fff1b0')])
    saka(r, 'R', koza)


def monstranca(r, koza):
    x, y = hand(r, 'R')
    sx, sy = x + 1.5, y - 17
    zr = M_ = np.zeros((CV.H, CV.W), bool)
    for k in range(12):
        a = k * np.pi / 6
        L = 8.2 if k % 2 == 0 else 6.6
        zr = zr | tline((sx, sy), (sx + np.cos(a) * L, sy + np.sin(a) * L), 1.4)
    r.add(zr | disc(sx, sy, 4.6), ZLATO, I, 'u_ruci', k=1, extra=[(disc(sx, sy, 2.6), BIJELA), (disc(sx, sy, 3.6) & ~disc(sx, sy, 2.6), ZLATO_T)])
    noga = tline((sx, sy + 5), (sx - 0.3, y + 4), 1.6) | ell(sx - 0.2, y - 4, 1.8, 1.2) | poly([(sx - 4, y + 7), (sx + 3.6, y + 7), (sx + 1, y + 4), (sx - 1.4, y + 4)])
    r.add(noga, ZLATO, I, 'u_ruci', k=1)
    saka(r, 'R', koza)


def ljiljan(r, koza, sd='L', vis=20):
    x, y = hand(r, sd)
    s = -1 if sd == 'L' else 1
    top = (x + s * 1.5, y - vis)
    r.add(tline((x, y + 2), top, 1.2) | tline((x + s * 0.5, y - vis * 0.45), (x + s * 3.5, y - vis * 0.55), 1.0) | tline((x, y - vis * 0.3), (x - s * 3, y - vis * 0.38), 1.0),
          '#4f8a3e', I, 'u_ruci', k=1)
    for fx, fy in ((top[0], top[1] - 1.5), (top[0] - 3, top[1] + 2.5), (top[0] + 3, top[1] + 2.8)):
        cv = poly([(fx - 2.2, fy - 1.5), (fx, fy + 2.2), (fx + 2.2, fy - 1.5), (fx + 0.8, fy - 0.5), (fx, fy - 2.4), (fx - 0.8, fy - 0.5)])
        r.add(cv, '#fbf6e8', I, 'u_ruci', k=1, extra=[(disc(fx, fy + 0.6, 0.6), '#f0b840')])
    saka(r, sd, koza)


def djetesce(r, koza):
    """Antun: knjiga s malim Isusom."""
    x, y = hand(r, 'R')
    bk = rect(x - 3.5, y - 3, x + 3.5, y + 1.5)
    r.add(bk, '#7a1f2b', I, 'u_ruci', k=1, extra=[(bk & (CV.PCY < y - 2), '#efe3c2')])
    bx, by = x + 0.5, y - 9
    r.add(disc(bx, by - 4.5, 4.6) & ~disc(bx, by - 4.5, 3.6), '#f5d76e', I, 'u_ruci', ol=False, sh=None)
    tijelo = poly([(bx - 3.2, y - 3), (bx + 3.2, y - 3), (bx + 2.4, by + 0.5), (bx - 2.4, by + 0.5)])
    r.add(tijelo, BIJELA, I, 'u_ruci', k=1)
    r.add(disc(bx - 3.2, by + 2.8, 1.2) | disc(bx + 3.4, by + 1.6, 1.2), koza, I, 'u_ruci', sh=None)
    glava = disc(bx, by - 4.2, 3.0)
    r.add(glava, koza, I, 'u_ruci', k=1, extra=[(glava & (CV.PCY < by - 5.2), '#8a5a2a'), (rect(bx - 1.5, by - 4.2, bx - 1.5, by - 4.2) | rect(bx + 1, by - 4.2, bx + 1, by - 4.2), '#3a2418')])
    saka(r, 'R', koza)


def mac(r, koza):
    x, y = hand(r, 'L')
    ostrica = poly([(x - 1.4, y + 2), (x + 1.2, y + 2), (x + 1.0, ST.ankle_y + 1), (x - 0.2, ST.ankle_y + 4), (x - 1.2, ST.ankle_y + 1)])
    r.add(ostrica, '#dfe4ea', I, 'rekvizit', k=1, extra=[(ostrica & (CV.PCX < x - 0.2), '#ffffff')])
    r.add(rect(x - 4.5, y + 0.6, x + 4.0, y + 2.2), ZLATO, I, 'rekvizit', k=1)
    r.add(rect(x - 0.9, y - 4.5, x + 0.5, y) | disc(x - 0.2, y - 5.5, 1.6), '#7a4a2a', I, 'rekvizit', k=1, extra=[(disc(x - 0.2, y - 5.5, 1.6), ZLATO)])
    saka(r, 'L', koza)


def knjiga_d(r, koza, boja='#7a1f2b'):
    x, y = hand(r, 'R')
    bk = rect(x - 3, y - 6, x + 2.5, y + 1)
    r.add(bk, boja, I, 'u_ruci', k=1, extra=[(bk & (CV.PCX > x + 1.5), '#efe3c2'), (bk & (np.abs(CV.PCX - x) < 0.6) & (CV.PCY > y - 4.5) & (CV.PCY < y - 1), GOLD)])
    saka(r, 'R', koza)


def stap_cvjetni(r, koza):
    x, y = hand(r, 'L')
    top = r.hy - 4
    r.add(tline((x - 0.3, ST.ankle_y + ST.foot_h - 1), (x - 0.3, top), 2.0), '#8a6238', I, 'rekvizit', k=1)
    for fx, fy in ((x - 0.3, top - 3), (x - 3.6, top), (x + 3.0, top + 0.4), (x - 2.0, top + 4), (x + 1.6, top + 4.4)):
        cv = poly([(fx - 2.0, fy - 1.4), (fx, fy + 2.0), (fx + 2.0, fy - 1.4), (fx + 0.7, fy - 0.5), (fx, fy - 2.2), (fx - 0.7, fy - 0.5)])
        r.add(cv, '#fbf6e8', I, 'rekvizit', k=1, extra=[(disc(fx, fy + 0.5, 0.6), '#f0b840')])
    r.add(tline((x - 0.3, top + 6), (x + 3.5, top + 8), 1.0) | tline((x - 0.3, top + 8), (x - 3.8, top + 10), 1.0), '#4f8a3e', I, 'rekvizit', ol=False, sh=None)
    saka(r, 'L', koza)


def kriz_veliki(r, koza):
    x, y = hand(r, 'R')
    bx = x + 1.5
    m = rect(bx - 1.5, r.hy - 2, bx + 1.5, ST.ankle_y + ST.foot_h - 1) | rect(bx - 7.5, r.hy + 7, bx + 7.5, r.hy + 9.8)
    r.add(m, '#9a6a3c', I, 'u_ruci', k=1, extra=[(m & ((CV.YY % 5) == 0) & (np.abs(CV.PCX - bx) < 1.6), '#7e5430')])
    saka(r, 'R', koza)


def kruna(r):
    cx, y0 = r.hx, r.hy - r.ry - 2
    k = poly([(cx - 9, y0 + 4), (cx - 9.5, y0 - 3), (cx - 6, y0), (cx - 3, y0 - 4.5), (cx, y0 - 1), (cx + 3, y0 - 4.5), (cx + 6, y0), (cx + 9.5, y0 - 3), (cx + 9, y0 + 4)])
    r.add(k, ZLATO, 'glava', 'pokrivalo', k=1, extra=[(disc(cx - 4.5, y0 + 1.8, 0.9), '#c0392b'), (disc(cx + 0.2, y0 + 2.0, 0.9), '#3a78c9'), (disc(cx + 4.8, y0 + 1.8, 0.9), '#3f8f5f')])


def ptica(r):
    """Franjo: bijela ptica na ramenu."""
    x, y = r.cx + r.shw - 1, r.st.sh_y - 3.5
    tijelo = ell(x, y, 3.2, 2.2) | disc(x + 2.6, y - 1.6, 1.7) | poly([(x - 2.5, y - 0.6), (x - 6, y - 2.2), (x - 5, y + 0.8)])
    r.add(tijelo, '#f4f2ea', I, 'pokrivalo', k=1, extra=[(rect(x + 3.0, y - 2.0, x + 3.0, y - 2.0), '#2a2032'), (ell(x - 0.6, y + 0.2, 1.8, 1.0), '#d9d4c8')])
    r.add(rect(x + 4.0, y - 1.4, x + 4.8, y - 0.8), '#f0a030', I, 'pokrivalo', ol=False, sh=None)


def stigme(r):
    for sd in ('L', 'R'):
        x, y = hand(r, sd)
        r.add(rect(x - 0.5, y - 0.5, x, y), '#b0202a', I, 'u_ruci', ol=False, sh=None)


def tau(r):
    cx, y = r.cx, r.st.sh_y + 3
    r.add(rect(cx - 2.5, y, cx + 1.5, y + 0.9) | rect(cx - 0.9, y, cx + 0.0, y + 4.5), '#c8b08a', 'tijelo', 'vrat', k=1)


# ---------------------------------------------------------------- sveci
SVECI = [
    dict(id='petar', ime='Sv. Petar', postaja='Rim', karizma='Stijena',
         o=dict(spol='m', koza=K('#e2aa7c'), lice=O('#6a4226'), kosa=('kratka', {'boja': '#c4c0b8'}), brada=('kratka', {'boja': '#dcdcdc'}),
                gornji=('halja', {'boja': '#3a5f9a'}), ogrtac=('isusov', {'boja': '#e0a82e'}), obuca=('sandale', {'boja': '#6e4b2f'}),
                aureola=('aureola', {})),
         dod=lambda r, k: kljucevi(r, k)),
    dict(id='franjo', ime='Sv. Franjo Asiški', postaja='Asiz', karizma='Brat magarac',
         o=dict(spol='m', koza=K('#e2aa7c'), lice=O('#6a4226'), kosa=('tonzura', {'boja': '#45291a'}), brada=('kratka', {'boja': '#45291a'}),
                gornji=('halja', {'boja': '#6e4b2f'}), pojas=('uze', {}), obuca=('sandale', {'boja': '#4a3020'}), aureola=('aureola', {})),
         dod=lambda r, k: (ptica(r), stigme(r), tau(r))),
    dict(id='klara', ime='Sv. Klara', postaja='Asiz', karizma='Monstranca',
         o=dict(spol='f', koza=K('#f3cfa8'), lice=O('#6a4226'), kosa=('duga', {'boja': '#d8b25a'}), gornji=('halja', {'boja': '#6e4b2f'}),
                pokrivalo=('veo', {'boja': '#22222c'}), pojas=('uze', {}), obuca=('sandale', {'boja': '#4a3020'}), aureola=('aureola', {})),
         dod=lambda r, k: monstranca(r, k)),
    dict(id='antun', ime='Sv. Antun Padovanski', postaja='Padova', karizma='Nađeno',
         o=dict(spol='m', koza=K('#f3cfa8'), lice=O('#6a4226'), kosa=('tonzura', {'boja': '#6b4226'}),
                gornji=('halja', {'boja': '#6e4b2f'}), pojas=('uze', {}), obuca=('sandale', {'boja': '#4a3020'}), aureola=('aureola', {})),
         dod=lambda r, k: (djetesce(r, k), ljiljan(r, k, 'L'))),
    dict(id='duje', ime='Sv. Duje', postaja='Split', karizma='Zvonik', zlatna=True,
         o=dict(spol='m', koza=K('#e2aa7c'), lice=O('#6a4226'), kosa=('kratka', {'boja': '#45291a'}), brada=('puna', {'boja': '#45291a'}),
                gornji=('halja', {'boja': BIJELA}), obuca=('sandale', {'boja': '#6e4b2f'}), aureola=('aureola', {})),
         dod=lambda r, k: (pluvijal(r, '#b02a35'), mitra(r), pastoral(r, k), palma(r, k))),
    dict(id='vlaho', ime='Sv. Vlaho', postaja='Dubrovnik', karizma='Svijeće',
         o=dict(spol='m', koza=K('#f3cfa8'), lice=O('#4a6a8a'), kosa=('kratka', {'boja': '#a9a9ad'}), brada=('puna', {'boja': '#c9c9cd'}),
                gornji=('halja', {'boja': BIJELA}), obuca=('sandale', {'boja': '#6e4b2f'}), aureola=('aureola', {})),
         dod=lambda r, k: (pluvijal(r, '#3a4a8a'), mitra(r, '#f6efd8'), pastoral(r, k), svijece(r, k))),
    dict(id='nikola', ime='Sv. Nikola', postaja='Mira', karizma='Dar',
         o=dict(spol='m', koza=K('#f3cfa8'), lice=O('#6a4226'), kosa=('kratka', {'boja': '#e4e4e4'}), brada=('puna', {'boja': '#f2f2f2'}),
                gornji=('halja', {'boja': BIJELA}), obuca=('sandale', {'boja': '#6e4b2f'}), aureola=('aureola', {})),
         dod=lambda r, k: (pluvijal(r, '#2f7a4a'), mitra(r), pastoral(r, k), knjiga_kugle(r, k))),
    dict(id='pavao', ime='Sv. Pavao', postaja='Pafos', karizma='Poslanice',
         o=dict(spol='m', koza=K('#cf9466'), lice=O('#3a2418'), kosa=('cela', {'boja': '#2b2127'}), brada=('puna', {'boja': '#2b2127'}),
                gornji=('halja', {'boja': '#3f6d4a'}), ogrtac=('isusov', {'boja': '#b02a35'}), obuca=('sandale', {'boja': '#6e4b2f'}),
                aureola=('aureola', {})),
         dod=lambda r, k: (mac(r, k), knjiga_d(r, k))),
    dict(id='josip', ime='Sv. Josip', postaja='Nazaret', karizma='Čuvar',
         o=dict(spol='m', koza=K('#e2aa7c'), lice=O('#6a4226'), kosa=('kratka', {'boja': '#6b4226'}), brada=('puna', {'boja': '#6b4226'}),
                gornji=('halja', {'boja': '#6f7a46'}), ogrtac=('isusov', {'boja': '#8a6a44'}), obuca=('sandale', {'boja': '#5a3a22'}),
                aureola=('aureola', {})),
         dod=lambda r, k: stap_cvjetni(r, k)),
    dict(id='jelena', ime='Sv. Jelena Križarica', postaja='Jeruzalem', karizma='Pronalazak Križa',
         o=dict(spol='f', koza=K('#f3cfa8'), lice=O('#4f8f4a'), kosa=('duga', {'boja': '#5a3620'}), gornji=('halja', {'boja': '#7a4fa0'}),
                ogrtac=('isusov', {'boja': '#b02a35'}), obuca=('sandale', {'boja': '#6e4b2f'}), aureola=('aureola', {})),
         dod=lambda r, k: (kruna(r), kriz_veliki(r, k))),
]


def render(s):
    o = s['o']
    CV.set(ST.W, ST.H)
    r = Lik(ST, o['spol'], 'front', 0, 'slobodno')
    hide = hair_hidden(o)
    for slot, spec in o.items():
        if slot == 'spol' or (slot == 'kosa' and hide):
            continue
        call_slot(r, slot, spec, o)
    koza = o['koza'][1]['boja']
    s['dod'](r, koza)
    return stack(layers(r.parts))


def main(out):
    os.makedirs(out, exist_ok=True)
    W, H = ST.W, ST.H
    atlas = np.zeros((H * 2, W * len(SVECI), 4), np.uint8)
    sv = ST.variant('m')
    for i, s in enumerate(SVECI):
        f0 = render(s)
        atlas[0:H, i * W:(i + 1) * W] = f0
        atlas[H:2 * H, i * W:(i + 1) * W] = breath(f0, ST.variant(s['o']['spol']))
    Image.fromarray(atlas, 'RGBA').save(f'{out}/sveci.png')
    meta = [{k: v for k, v in s.items() if k not in ('o', 'dod')} for s in SVECI]
    json.dump({'W': W, 'H': H, 'sveci': meta}, open(f'{out}/sveci.json', 'w'), ensure_ascii=False, indent=1)
    print('sveci', len(SVECI))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'izlaz_sveci')
