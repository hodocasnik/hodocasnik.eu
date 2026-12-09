"""Provjera pikselnog stila: python3 regres.py PUTANJA_DO_alati/likovi IZLAZ.npz (pokreni na staroj i novoj verziji pa usporedi)."""
import sys, numpy as np, time
sys.path.insert(0, sys.argv[1])
from presets import presets_catalog
from build import render_frames, render_parts, layers, stack
from styles import STYLES
P = {pid: o for pid, ime, o in presets_catalog()}
st = STYLES['A']
out = {}
t = time.time()
for pid in ['m01_mladi_hodocasnik', 'm03_jakovski_hodocasnik', 'z09_narodna_nosnja', 'isus', 'gospa', 'm05_svecenik' if 'm05_svecenik' in P else 'z06_casna_sestra']:
    if pid not in P: continue
    idle, walk = render_frames(st, P[pid])
    out[pid] = np.stack(idle + walk)
print(time.time() - t, 's')
np.savez_compressed(sys.argv[2], **out)
