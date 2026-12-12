"""Usklađuje ton noćnih ploča: svaka ploča je noćna verzija iste dnevne ploče (edit_image), ali svaki
poziv malo drukčije oboji pijesak, more i šumu. Za svaku ploču se fita boja dan->noć (polinom 2. reda po
RGB), pa se njen vlastiti ton zamijeni zajedničkim (fit preko svih ploča), a zadrže se detalji ploče
(prozori, odsjaji, valovi) kao ostatak: noc' = F_zajednicki(dan) + (noc - F_ploca(dan)).
Upotreba: python3 uskladi_noc_karte.py <dan_ploce n_j_i.png> <noc_ploce p_j_i.png> <izlaz p_j_i.png>"""
import sys, os, glob, numpy as np
from PIL import Image

D, N, O = sys.argv[1:4]
os.makedirs(O, exist_ok=True)

def znac(x):  # x: (n,3) u 0..1 -> polinomske značajke 2. reda
    r, g, b = x[:, 0], x[:, 1], x[:, 2]
    return np.stack([np.ones_like(r), r, g, b, r * r, g * g, b * b, r * g, r * b, g * b], 1)

ploce = sorted(os.path.basename(p)[2:-4] for p in glob.glob(f'{N}/p_*.png'))
dan = {t: np.array(Image.open(f'{D}/n_{t}.png').convert('RGB')).reshape(-1, 3) / 255. for t in ploce}
noc = {t: np.array(Image.open(f'{N}/p_{t}.png').convert('RGB')).reshape(-1, 3) / 255. for t in ploce}

def fit(X, Y, lam=1e-3):
    A = X.T @ X + lam * np.eye(X.shape[1]); return np.linalg.solve(A, X.T @ Y)

# zajednički fit (svaki 4. piksel svake ploče)
Xs = np.concatenate([znac(dan[t][::4]) for t in ploce]); Ys = np.concatenate([noc[t][::4] for t in ploce])
W = fit(Xs, Ys)
for t in ploce:
    X = znac(dan[t]); Wt = fit(X, noc[t], 1e-2)
    out = X @ W + (noc[t] - X @ Wt)
    Image.fromarray((out.clip(0, 1) * 255 + .5).astype(np.uint8).reshape(384, 384, 3)).save(f'{O}/p_{t}.png')
print(len(ploce), 'ok')
