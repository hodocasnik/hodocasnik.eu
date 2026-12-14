"""Zvuk auta za Hodočasnik: redni šesterac 3.2 (S54, crvena granica 8000 o/min), sintetiziran (nije snimka).

Dva dijela koja zvuk.js slaže u ritmu vožnje:
  auto-ubrzanje.mp3  ulazak (ler, gas), na 0,45 s kvačilo i start, pa brze brzine: 1. kratka, 2. duga, 3. kratka (u običnoj
                     vožnji do 2,05 s), dalje 4., 5., 6. za dulje vožnje
  auto-kocenje.mp3   puni gas, puštanje gasa s pucketanjem, kočenje s međugasom 3 -> 2 i ABS-om, stop na 1,45 s, pa ler
Za probu i provjeru još: proba-u-igri.mp3 (obična vožnja autom, 84 km) i krivulje.json.

    python3 alati/zvuk_auto.py izlaz/      (numpy, scipy, ffmpeg)
"""
import json, subprocess, sys, os
import numpy as np
import scipy.signal as ss
from scipy.ndimage import maximum_filter1d

OUT = sys.argv[1] if len(sys.argv) > 1 else 'izlaz'
os.makedirs(OUT, exist_ok=True)
fs, CR = 44100, 1000
IDLE, RED = 950.0, 8000.0
CIRC, FD = 2.077, 3.62
RAT = {1: 4.23, 2: 2.53, 3: 1.67, 4: 1.23, 5: 1.00, 6: .83}
vpr = {g: CIRC / (60 * r * FD) for g, r in RAT.items()}   # m/s po o/min
VMAX3 = RED * vpr[3]
# oznake u kojima zvuk.js usklađuje dijelove s vožnjom
KVACILO = .45      # u auto-ubrzanje: start (početak koraka ride)
STOP = 1.45        # u auto-kocenje: auto stoji (kraj koraka ride)
R_KOC = 6900       # okretaji na početku kočenja


class Krivulje:
    def __init__(self, T):
        self.T = T; n = int(T * CR); self.t = np.arange(n) / CR
        self.rpm = np.full(n, IDLE); self.thr = np.zeros(n); self.v = np.zeros(n); self.gear = np.zeros(n, int)
        self.squeal = np.zeros(n); self.chirp = np.zeros(n); self.pops = []; self.thump = None

    def seg(self, a, b): return (self.t >= a) & (self.t < b)
    def u(self, a, b): return np.clip((self.t - a) / (b - a), 0, 1)


def ubrzanje():
    K = Krivulje(5.5); t = K.t
    m = K.seg(0, .12); K.rpm[m] = IDLE; K.thr[m] = .03
    m = K.seg(.12, .40); K.rpm[m] = 4800 - (4800 - IDLE) * np.exp(-(t[m] - .12) / .07); K.thr[m] = .8
    r0 = 4800 - (4800 - IDLE) * np.exp(-.28 / .07)
    m = K.seg(.40, KVACILO); K.rpm[m] = r0 + (4500 - r0) * K.u(.40, KVACILO)[m]; K.thr[m] = .5
    m = K.seg(KVACILO, KVACILO + .06); K.rpm[m] = 4500 - 800 * K.u(KVACILO, KVACILO + .06)[m]; K.thr[m] = 1; K.gear[m] = 1
    m = K.seg(KVACILO, KVACILO + .30); K.chirp[m] = np.sin(np.pi * K.u(KVACILO, KVACILO + .30)[m]) ** .8

    def pull(a, b, r_a, g, r_b=RED):
        m = K.seg(a, b); x = K.u(a, b)[m]
        s = .9 * x + .1 * (1 - (1 - x) ** 2)
        K.rpm[m] = r_a + (r_b - r_a) * s; K.thr[m] = 1; K.gear[m] = g; K.v[m] = K.rpm[m] * vpr[g]

    def shift(a, g_new, d=.08, eng=.02):
        r_to = RED * RAT[g_new] / RAT[g_new - 1]
        m = K.seg(a, a + d); K.rpm[m] = r_to - 150 + (RED - r_to + 150) * np.exp(-(t[m] - a) / .03); K.thr[m] = 0
        K.v[m] = RED * vpr[g_new - 1]
        m = K.seg(a + d, a + d + eng); K.rpm[m] = r_to; K.thr[m] = K.u(a + d, a + d + eng)[m]; K.gear[m] = g_new; K.v[m] = RED * vpr[g_new - 1]
        K.pops.append((a + .02 + .03 * np.random.default_rng(int(a * 100)).random(), .7))
        return a + d + eng, r_to

    pull(KVACILO + .06, .90, 3700, 1)
    m = K.seg(KVACILO, .75); K.v[m] = (K.rpm[int(.75 * CR)] * vpr[1]) * K.u(KVACILO, .75)[m] ** 1.3
    # 2. je duga (0,65 s), a 3. kratka: u običnoj vožnji (kočenje na 2,05 s) čuje se 0,3 s i stigne do oko 6900 o/min;
    # u duljoj vožnji 3. ide do 8000 istim tempom, pa 4., 5., 6.
    a, r = shift(.90, 2); pull(a, 1.65, r, 2)
    a, r = shift(1.65, 3); pull(a, 2.25, r, 3)
    a, r = shift(2.25, 4); pull(a, 3.15, r, 4)
    a, r = shift(3.15, 5); pull(a, 4.45, r, 5)
    a, r = shift(4.45, 6); pull(a, K.T, r, 6, 7600)
    return K


def kocenje():
    K = Krivulje(6.6); t = K.t
    # počinje u 3. brzini na oko 6900 o/min, kao ubrzanje u trenutku kad u običnoj vožnji kreće kočenje
    TB0 = .08; V0 = R_KOC * vpr[3]; A = V0 / (STOP - TB0)
    m = K.seg(0, .04); K.rpm[m] = R_KOC + 40 * K.u(0, .04)[m]; K.thr[m] = 1; K.gear[m] = 3
    m = K.seg(.04, TB0); K.thr[m] = 1 - K.u(.04, TB0)[m]
    K.v[:] = np.clip(V0 - A * np.clip(t - TB0, 0, None), 0, None)
    tv = lambda x: max(0., V0 - A * max(0., x - TB0))
    td1 = TB0 + (V0 - 20) / A
    m = K.seg(.04, td1); K.rpm[m] = K.v[m] / vpr[3]; K.gear[m] = 3
    # međugas 3 -> 2
    a, b = td1, td1 + .14
    m = K.seg(a, b); x = K.u(a, b)[m]
    r_a, r_b = tv(a) / vpr[3], tv(b) / vpr[2]
    base = r_a - 500 * np.sin(np.pi * np.clip(x / .3, 0, 1)) * (x < .3)
    bl = np.clip((t[m] - a - .03) / .08, 0, 1)
    bump = np.where(t[m] < a + .03, 0, np.sin(np.pi / 2 * bl) ** 1.5)
    K.rpm[m] = base * (1 - bump) + (r_b * 1.06 + (r_b - r_b * 1.06) * np.clip((t[m] - a - .11) / .03, 0, 1)) * bump
    K.thr[m] = np.where((t[m] >= a + .03) & (t[m] < a + .11), .85, 0)
    tcl = TB0 + (V0 - 6) / A
    m = K.seg(b, tcl); K.rpm[m] = K.v[m] / vpr[2]; K.gear[m] = 2
    rc = tv(tcl) / vpr[2]
    m = K.seg(tcl, K.T); K.rpm[m] = IDLE + (rc - IDLE) * np.exp(-(t[m] - tcl) / .15) + 20 * np.sin(2 * np.pi * 1.7 * t[m]) * K.u(tcl, tcl + .4)[m]
    K.thr[m] = .03 * K.u(tcl, tcl + .3)[m]
    m = K.seg(.12, STOP); x = K.u(.12, STOP)[m]; K.squeal[m] = np.clip(x / .12, 0, 1) * (1 - .15 * x)
    m = K.seg(STOP - .02, STOP + .10); K.squeal[m] = np.maximum(K.squeal[m], (1 - K.u(STOP - .02, STOP + .10)[m]) * .6)
    rng = np.random.default_rng(7)
    for lo, hi, rate, s in ((.05, .42, 16, 1.4), (.42, td1, 6, .9), (b, tcl, 4, .7)):
        x = lo
        while True:
            x += rng.exponential(1 / rate)
            if x > hi: break
            K.pops.append((x, s * rng.uniform(.5, 1)))
    K.thump = STOP
    return K


def sintetiziraj(K, seed, ref=None):
    rng = np.random.default_rng(seed)
    sm = lambda a, ms: ss.filtfilt(*ss.butter(1, 1000 / (np.pi * ms) / (CR / 2)), a)
    rpm = sm(K.rpm, 8); thr = np.clip(sm(K.thr, 8), 0, 1); v = np.clip(sm(K.v, 30), 0, None)
    squeal = np.clip(sm(K.squeal, 15), 0, 1); chirp = np.clip(sm(K.chirp, 10), 0, 1)
    N = int(K.T * fs); ta = np.arange(N) / fs
    up = lambda a: np.interp(ta, K.t, a)
    RPM, THR, V, SQ, CH = up(rpm), up(thr), up(v), up(squeal), up(chirp)

    theta3 = np.cumsum(RPM / 60 / fs) * 3
    k_idx = np.nonzero(np.diff(np.floor(theta3)) > 0)[0]
    cyl_off = np.array([.9, -.6, .4, -1, .7, -.3])
    e = np.zeros(N + 4000); nz_sig = np.zeros(N + 4000); crack = np.zeros(N + 4000)

    def add_pulse(t0, amp, w, nzamt, r=.00012):
        n0 = int(np.floor(t0 * fs)); frac = t0 * fs - n0
        if n0 < 0 or n0 >= N: return
        L = int(8.5 * w * fs) + 4
        tau = np.maximum((np.arange(L) - frac) / fs, 0)
        p = (1 - np.exp(-tau / r)) * np.exp(-tau / w)
        d = 1.5 * w; t2 = np.maximum(tau - d, 0)
        p2 = (1 - np.exp(-t2 / r)) * np.exp(-t2 / (2 * w)) * (tau > d)
        e[n0:n0 + L] += amp * (p - .5 * p2)
        nz_sig[n0:n0 + L] += amp * nzamt * rng.standard_normal(L) * np.exp(-tau / (1.2 * w)) * (1 - np.exp(-tau / r))

    for n in k_idx:
        a_, b_ = theta3[n], theta3[n + 1]
        t0 = (n + (np.floor(b_) - a_) / (b_ - a_)) / fs
        r_, th = RPM[n], THR[n]
        t0 += rng.normal(0, .002) / (r_ / 60 * 3)
        c = int(np.floor(b_)) % 6
        imb = np.interp(r_, [900, 3000, 8000], [.14, .07, .04])
        amp = (.17 + .83 * th) * (.55 + .45 * r_ / RED) * (1 + imb * cyl_off[c]) * (1 + rng.normal(0, .035))
        if th < .15 and r_ > 1500:
            amp *= rng.uniform(.25, 1.25)
            if rng.random() < .04: amp = 0
        add_pulse(t0, amp, np.clip(3.4 / r_ * 1000, .35, 3.8) / 1000, .05 + .12 * th)
    for tp, s in K.pops:
        add_pulse(tp, 2.2 * s, .0011, 1.6)
        n0 = int(tp * fs); L = int(.006 * fs)
        crack[n0:n0 + L] += s * rng.standard_normal(L) * np.exp(-np.arange(L) / (.0012 * fs))
    e, nz_sig, crack = e[:N], nz_sig[:N], crack[:N]

    def bp(x, f, q, g=1.0):
        b, a = ss.iirpeak(f, q, fs); return g * ss.lfilter(b, a, x)
    lp = lambda x, f: ss.lfilter(*ss.butter(2, f / (fs / 2)), x)
    exc = e + nz_sig
    ex = (.2 * exc + bp(exc, 85, .9, 1.1) + bp(exc, 200, 2, .8) + bp(exc, 410, 2.5, .7)
          + bp(exc, 860, 3, .55) + bp(exc, 1650, 3, .45) + bp(exc, 3100, 2.5, .28))
    bri = np.clip(.2 + .8 * THR, 0, 1) * (.6 + .4 * RPM / RED)
    exhaust = lp(ex, 1700) * (1 - bri) + lp(ex, 7500) * bri
    intake = (bp(exc, 640, 1.4, 1.0) + bp(exc, 1300, 2, .6) + bp(exc, 2600, 2.5, .3)) * .75 * THR * (RPM / RED) ** 1.6
    hiss = ss.lfilter(*ss.butter(2, [1000 / (fs / 2), 5000 / (fs / 2)], 'band'), rng.standard_normal(N))
    intake += .6 * hiss * lp(np.abs(e), 300) * THR * (RPM / RED) ** 2
    engine = exhaust + intake + .2 * ss.lfilter(*ss.butter(2, [1500 / (fs / 2), 7000 / (fs / 2)], 'band'), crack)
    ref = ref or float(np.percentile(np.abs(engine), 99.9))   # isto mjerilo za oba dijela (iz ubrzanja)
    engine /= ref
    engine = np.tanh(1.4 * engine) / np.tanh(1.4)

    def squeal_sig(f_base, env_, vib=7.0):
        wob = ss.filtfilt(*ss.butter(2, 3 / (CR / 2)), rng.standard_normal(len(K.t))); wob /= np.std(wob)
        f0 = f_base + 22 * up(wob) + 14 * np.sin(2 * np.pi * vib * ta)
        ph = 2 * np.pi * np.cumsum(f0) / fs
        tone = np.sin(ph) + .45 * np.sin(2 * ph + .7) + .2 * np.sin(3 * ph + 1.9) + .08 * np.sin(4 * ph)
        wn = rng.standard_normal(N)
        nb = bp(wn, float(np.mean(f_base)), 9) * 4 + bp(wn, float(np.mean(f_base)) * 2, 12) * 2.5
        scrub = ss.lfilter(*ss.butter(2, [2000 / (fs / 2), 6500 / (fs / 2)], 'band'), wn)
        return (.6 * tone + .5 * nb / np.std(nb) + .25 * scrub / np.std(scrub)) * env_

    absm = .35 + .65 * (.5 + .5 * np.tanh(4 * np.sin(2 * np.pi * 13 * ta + .8 * np.sin(2 * np.pi * 1.3 * ta))))
    tires = np.zeros(N)
    if SQ.max() > 0: tires += .34 * squeal_sig(800 + 260 * np.clip(V / VMAX3, 0, 1), SQ * absm)
    if CH.max() > 0: tires += .22 * squeal_sig(np.full(N, 1120.0), CH, 9)
    vn = np.clip(V / VMAX3, 0, 1)
    road = ss.lfilter(*ss.butter(2, 700 / (fs / 2)), rng.standard_normal(N)); road /= np.std(road)
    wind = ss.lfilter(*ss.butter(2, [400 / (fs / 2), 2500 / (fs / 2)], 'band'), rng.standard_normal(N)); wind /= np.std(wind)
    mix = engine + tires + .035 * road * vn + .03 * wind * vn ** 2
    if K.thump is not None:
        n0 = int(K.thump * fs); L = min(int(.30 * fs), N - n0); tt = np.arange(L) / fs
        mix[n0:n0 + L] += .18 * np.sin(2 * np.pi * 38 * tt) * np.exp(-tt / .07)
    mix = ss.lfilter(*ss.butter(2, 28 / (fs / 2), 'high'), mix)

    Li = int(.9 * fs); ti = np.arange(Li) / fs; wet = []
    for ch in range(2):
        ir = ss.lfilter(*ss.butter(1, 5000 / (fs / 2)), rng.standard_normal(Li) * np.exp(-ti * 6.9 / .7))
        ir[:int(.012 * fs)] = 0; ir[int((.018 + .004 * ch) * fs)] += 6
        wet.append(ss.fftconvolve(mix, ir / np.sqrt(np.sum(ir ** 2)))[:N])
    return np.stack([mix + .22 * wet[0], mix + .22 * wet[1]], 1), ref


def limiter(st, gain_db):
    st = st * 10 ** (gain_db / 20)
    env = maximum_filter1d(np.max(np.abs(st), 1), int(.006 * fs))
    env = ss.filtfilt(*ss.butter(1, 40 / (fs / 2)), env)
    st = st * np.minimum(1, 10 ** (-1.2 / 20) / np.maximum(env, 1e-9))[:, None]
    return np.clip(st, -.995, .995)


def spremi(name, x, fi=.01, fo=.25):
    x = x.copy(); nfi, nfo = int(fi * fs), int(fo * fs)
    if nfi: x[:nfi] *= np.linspace(0, 1, nfi)[:, None]
    if nfo: x[-nfo:] *= np.linspace(1, 0, nfo)[:, None] ** 1.5
    pcm = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(fs), '-ac', '2', '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', '128k', f'{OUT}/{name}.mp3'], input=pcm, check=True)
    open(f'{OUT}/{name}.raw', 'wb').write(pcm)


KA, KB = ubrzanje(), kocenje()
A, ref = sintetiziraj(KA, 46)
B, _ = sintetiziraj(KB, 47, ref)
peak = max(np.max(np.abs(A)), np.max(np.abs(B)))
A, B = limiter(A / peak, 4), limiter(B / peak, 4)
assert np.all(np.isfinite(A)) and np.all(np.isfinite(B))
spremi('auto-ubrzanje', A, fi=.01, fo=.05)
spremi('auto-kocenje', B, fi=0, fo=.3)


# obična vožnja autom (84 km): ulazak .45 s, vožnja 1,3 + 84/48 s, izlazak .45 s, pa se stiša
# isto pravilo kao zvuk.js: kočenje kreće u max(0,45 * d, d - STOP) od početka vožnje
def u_igri(d_board=.45, d_ride=1.3 + 84 / 48, d_un=.45, xf=.04):
    t_br = d_board + max(.45 * d_ride, d_ride - STOP)
    off = KVACILO - d_board
    T = d_board + d_ride + d_un + .25
    N = int(T * fs); out = np.zeros((N, 2))
    na = int(t_br * fs); seg = A[int(off * fs):int(off * fs) + na + int(xf * fs)]
    g = np.ones(len(seg)); g[na:] = np.linspace(1, 0, len(seg) - na); out[:len(seg)] += seg * g[:, None]
    nb = min(N - na, len(B)); gb = np.ones(nb); nx = int(xf * fs); gb[:nx] = np.linspace(0, 1, nx)
    out[na:na + nb] += B[:nb] * gb[:, None]
    nf = int(.25 * fs); out[-nf:] *= np.linspace(1, 0, nf)[:, None]
    return out, t_br, T


S, t_br, T = u_igri()
spremi('proba-u-igri', np.clip(S, -.995, .995), fi=0, fo=.02)
# krivulje za obrtomjer na probi (50 Hz, vrijeme od ulaska u auto)
tt = np.arange(0, T, .02)
off = KVACILO - .45
src = lambda K, x: (int(np.interp(x, K.t, K.rpm)), round(float(np.interp(x, K.t, K.v)) * 3.6, 1), int(K.gear[min(len(K.t) - 1, int(x * CR))]))
rows = [src(KA, x + off) if x < t_br else src(KB, x - t_br) for x in tt]
json.dump({'t': [round(x, 2) for x in tt], 'rpm': [r[0] for r in rows], 'kmh': [r[1] for r in rows], 'gear': [r[2] for r in rows],
           'kocenje': round(t_br, 3), 'T': round(T, 2), 'kvacilo': KVACILO, 'stop': STOP},
          open(f'{OUT}/krivulje.json', 'w'))
print('ubrzanje', KA.T, 's, kočenje', KB.T, 's, u igri', round(T, 2), 's, kočenje kreće', round(t_br, 2), 's nakon ulaska')
