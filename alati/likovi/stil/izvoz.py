"""Izvoz: svaki lik u stilovima piksel, hd, glatko i crtic, 12 sličica u redu (izvorna razlučivost; glatki 6x)."""
import os, sys, time, numpy as np
from multiprocessing import Pool
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('IZLAZ', 'izlaz')


def posao(arg):
    s, pid = arg
    import stil
    stil.postavi(s)
    t = time.time()
    fr = stil.okviri(pid)
    f = 2 if s in ('glatko', 'crtic') or s.startswith('fino') or s == 'C' else 1
    fr = [stil.umanji(a, f) for a in fr]
    os.makedirs(f'{OUT}/{s}', exist_ok=True)
    Image.fromarray(np.concatenate(fr, 1)).save(f'{OUT}/{s}/{pid}.png')
    return s, pid, round(time.time() - t, 1)


if __name__ == '__main__':
    import stil
    stilovi = sys.argv[1].split(',')
    ids = sys.argv[2].split(',') if len(sys.argv) > 2 else list(stil.P)
    jobs = [(s, p) for s in stilovi for p in ids]
    with Pool(2) as pool:
        for r in pool.imap_unordered(posao, jobs):
            print(*r, flush=True)
