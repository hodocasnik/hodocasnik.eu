"""Sinteza zvuka BMW E46 M3 (S54, redni šesterac 3.2, crvena granica 8000 o/min).
Vožnja: ler, start, 1. -> 2. -> 3. brzina do crvene granice, pa kočenje iz punog gasa
s međugasom kod spuštanja brzina i škripom guma uz ABS. Izlaz: zasebni isječci i cijela vožnja."""
import json, subprocess, sys, os
import numpy as np
import scipy.signal as ss

OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
os.makedirs(OUT, exist_ok=True)
fs = 44100
rng = np.random.default_rng(46)

# ---------------- upravljački signali (1 kHz) ----------------
CR = 1000
T = 10.45
nC = int(T * CR)
tc = np.arange(nC) / CR
rpm = np.full(nC, 950.0); thr = np.zeros(nC); v = np.zeros(nC); gear = np.zeros(nC, int)
squeal = np.zeros(nC); chirp = np.zeros(nC)
IDLE, RED = 950.0, 8000.0
CIRC, FD = 2.077, 3.62
RAT = {1: 4.23, 2: 2.53, 3: 1.67}
vpr = {g: CIRC / (60 * r * FD) for g, r in RAT.items()}          # m/s po o/min
VMAX3 = RED * vpr[3]


def seg(a, b):
    return (tc >= a) & (tc < b)


def u(a, b):
    return np.clip((tc - a) / (b - a), 0, 1)

# ler
m = seg(0, .40)
rpm[m] = IDLE + 25 * np.sin(2 * np.pi * 1.7 * tc[m]); thr[m] = .03
# dizanje okretaja za start
m = seg(.40, .62)
rpm[m] = 4800 - (4800 - IDLE) * np.exp(-(tc[m] - .40) / .10); thr[m] = .75
m = seg(.62, 1.0)
r0 = 4800 - (4800 - IDLE) * np.exp(-.22 / .10)
rpm[m] = r0 + (4450 - r0) * u(.62, .75)[m] + 230 * np.sin(2 * np.pi * 4.5 * (tc[m] - .62)); thr[m] = .42 + .12 * np.sin(2 * np.pi * 4.5 * (tc[m] - .62) + 1.2)
# kvačilo: pad okretaja, proklizavanje
m = seg(1.0, 1.10)
r1 = rpm[int(.999 * CR)]
rpm[m] = r1 + (3600 - r1) * u(1.0, 1.10)[m]; thr[m] = 1; gear[m] = 1


def pull(a, b, r_a, g):
    m = seg(a, b); x = u(a, b)[m]
    s = .9 * x + .1 * (1 - (1 - x) ** 2)
    rpm[m] = r_a + (RED - r_a) * s; thr[m] = 1; gear[m] = g
    v[m] = rpm[m] * vpr[g]


pull(1.10, 3.00, 3600, 1)
# proklizavanje: brzina raste sporije od okretaja, kratka škripa
m = seg(1.0, 1.42)
v[m] = (rpm[int(1.42 * CR)] * vpr[1]) * u(1.0, 1.42)[m] ** 1.3
chirp[m] = np.sin(np.pi * u(1.0, 1.42)[m]) ** .8


def shift(a, b, r_to, g_new, eng=.07):
    m = seg(a, b)
    rpm[m] = r_to + (RED - r_to) * np.exp(-(tc[m] - a) / .085); thr[m] = 0
    v[m] = RED * vpr[g_new - 1]
    m2 = seg(b, b + eng)
    r_e = RED * vpr[g_new - 1] / vpr[g_new]
    rpm[m2] = r_e; thr[m2] = u(b, b + eng)[m2]; gear[m2] = g_new; v[m2] = RED * vpr[g_new - 1]
    return b + eng, r_e


t2, r2 = shift(3.00, 3.26, 4600, 2)
pull(t2, 5.65, r2, 2)
t3, r3 = shift(5.65, 5.92, 5150, 3)
pull(t3, 8.75, r3, 3)

# kočenje iz punog gasa (skraćeno: 165 -> 0 u 1,3 s, jedan međugas 3 -> 2)
TB0, TB1 = 8.80, 10.10
A = VMAX3 / (TB1 - TB0)
m = seg(8.75, T)
v[m] = np.clip(VMAX3 - A * np.clip(tc[m] - TB0, 0, None), 0, None)
m = seg(8.75, 8.80); thr[m] = 1 - u(8.75, 8.80)[m]


def tv(t):
    return max(0., VMAX3 - A * max(0., t - TB0))


td1 = TB0 + (VMAX3 - 24) / A
m = seg(8.75, td1); rpm[m] = v[m] / vpr[3]; gear[m] = 3


def downshift(a, b, g_new, blip=(.04, .12)):
    m = seg(a, b)
    r_a = tv(a) / vpr[g_new + 1]; r_b = tv(b) / vpr[g_new]
    x = u(a, b)[m]
    base = r_a - 500 * np.sin(np.pi * np.clip(x / .3, 0, 1)) * (x < .3)
    bl = np.clip((tc[m] - a - blip[0]) / (blip[1] - blip[0]), 0, 1)
    peak = r_b * 1.06
    bump = np.where(tc[m] < a + blip[0], 0, np.sin(np.pi / 2 * bl) ** 1.5)
    rpm[m] = base * (1 - bump) + (peak + (r_b - peak) * np.clip((tc[m] - a - blip[1]) / (b - a - blip[1]), 0, 1)) * bump
    thr[m] = np.where((tc[m] >= a + blip[0]) & (tc[m] < a + blip[0] + .09), .85, 0)
    gear[m] = 0


td1e = td1 + .16
downshift(td1, td1e, 2)
tcl = TB0 + (VMAX3 - 6) / A
m = seg(td1e, tcl); rpm[m] = v[m] / vpr[2]; gear[m] = 2
td2 = tcl
m = seg(tcl, T)
rc = tv(tcl) / vpr[2]
rpm[m] = IDLE + (rc - IDLE) * np.exp(-(tc[m] - tcl) / .15) + 20 * np.sin(2 * np.pi * 1.7 * tc[m]) * u(tcl, tcl + .4)[m]
thr[m] = .03 * u(tcl, tcl + .3)[m]

# škripa guma uz ABS
m = seg(8.88, TB1)
x = u(8.95, TB1)[m]
squeal[m] = np.clip(x / .12, 0, 1) * (1 - .15 * x)
m = seg(TB1 - .02, TB1 + .10)
squeal[m] = np.maximum(squeal[m], (1 - u(TB1 - .02, TB1 + .10)[m]) * .6)

# zaglađivanje
sm = lambda a, ms: ss.filtfilt(*ss.butter(1, 1000 / (np.pi * ms) / (CR / 2)), a) if ms else a
rpm = sm(rpm, 12); thr = np.clip(sm(thr, 10), 0, 1); v = np.clip(sm(v, 30), 0, None)
squeal = np.clip(sm(squeal, 15), 0, 1); chirp = np.clip(sm(chirp, 10), 0, 1)

# ---------------- na audio frekvenciju ----------------
N = int(T * fs)
ta = np.arange(N) / fs
up = lambda a: np.interp(ta, tc, a)
RPM, THR, V, SQ, CH = up(rpm), up(thr), up(v), up(squeal), up(chirp)

# paljenja: 6 po ciklusu = 3 po okretaju
theta3 = np.cumsum(RPM / 60 / fs) * 3
k_idx = np.nonzero(np.diff(np.floor(theta3)) > 0)[0]
cyl_off = np.array([.9, -.6, .4, -1, .7, -.3])      # neujednačenost cilindara (redoslijed 1-5-3-6-2-4)
e = np.zeros(N + 4000)
nz_sig = np.zeros(N + 4000)


def add_pulse(t0, amp, w, nzamt, r=.00012):
    n0 = int(np.floor(t0 * fs)); frac = t0 * fs - n0
    L = int((7 * w + 1.5 * w) * fs) + 4
    tau = (np.arange(L) - frac) / fs
    tau = np.maximum(tau, 0)
    p = (1 - np.exp(-tau / r)) * np.exp(-tau / w)
    d = 1.5 * w
    t2_ = np.maximum(tau - d, 0)
    p2 = (1 - np.exp(-t2_ / r)) * np.exp(-t2_ / (2 * w)) * (tau > d)
    e[n0:n0 + L] += amp * (p - .5 * p2)
    nz = rng.standard_normal(L) * np.exp(-tau / (1.2 * w)) * (1 - np.exp(-tau / r))
    nz_sig[n0:n0 + L] += amp * nzamt * nz


for j, n in enumerate(k_idx):
    a_, b_ = theta3[n], theta3[n + 1]
    frac = (np.floor(b_) - a_) / (b_ - a_)
    t0 = (n + frac) / fs
    r_, th = RPM[n], THR[n]
    period = 1 / (r_ / 60 * 3)
    t0 += rng.normal(0, .002) * period
    c = int(np.floor(b_)) % 6
    imb = np.interp(r_, [900, 3000, 8000], [.14, .07, .04])
    amp = (.17 + .83 * th) * (.55 + .45 * r_ / RED) * (1 + imb * cyl_off[c]) * (1 + rng.normal(0, .035))
    if th < .15 and r_ > 1500:                      # šum pri otpuštenom gasu
        amp *= rng.uniform(.25, 1.25)
        if rng.random() < .04:
            amp = 0
    w = np.clip(3.4 / r_ * 1000, .35, 3.8) / 1000
    add_pulse(t0, amp, w, .05 + .12 * th)

# pucketanje ispuha pri otpuštanju gasa
pops = []


def popburst(a, b, rate, strength):
    t = a
    while True:
        t += rng.exponential(1 / rate)
        if t > b:
            break
        pops.append((t, strength * rng.uniform(.5, 1.0)))


popburst(3.02, 3.20, 9, 1.0)
popburst(5.67, 5.85, 9, 1.0)
popburst(8.78, 9.15, 16, 1.4)
popburst(9.15, td1, 6, .9)
popburst(td1e, td2, 4, .7)
crack = np.zeros(N + 4000)
for tp, s in pops:
    add_pulse(tp, 2.2 * s, .0011, 1.6)
    n0 = int(tp * fs); L = int(.006 * fs)
    crack[n0:n0 + L] += s * rng.standard_normal(L) * np.exp(-np.arange(L) / (.0012 * fs))

e = e[:N]; nz_sig = nz_sig[:N]; crack = crack[:N]

# ---------------- ispuh ----------------
def bp(x, f, q, g=1.0):
    b, a = ss.iirpeak(f, q, fs)
    return g * ss.lfilter(b, a, x)


exc = e + nz_sig
ex = (.2 * exc + bp(exc, 85, .9, 1.1) + bp(exc, 200, 2, .8) + bp(exc, 410, 2.5, .7)
      + bp(exc, 860, 3, .55) + bp(exc, 1650, 3, .45) + bp(exc, 3100, 2.5, .28))
lp = lambda x, f: ss.lfilter(*ss.butter(2, f / (fs / 2)), x)
dark, bright = lp(ex, 1700), lp(ex, 7500)
bri = np.clip(.2 + .8 * THR, 0, 1) * (.6 + .4 * RPM / RED)
exhaust = dark * (1 - bri) + bright * bri

# usis (pojedinačne zaklopke: urlik na visokim okretajima)
intake = bp(exc, 640, 1.4, 1.0) + bp(exc, 1300, 2, .6) + bp(exc, 2600, 2.5, .3)
intake *= .75 * THR * (RPM / RED) ** 1.6
env = lp(np.abs(e), 300)
hiss = ss.lfilter(*ss.butter(2, [1000 / (fs / 2), 5000 / (fs / 2)], 'band'), rng.standard_normal(N))
intake += .6 * hiss * env * THR * (RPM / RED) ** 2

engine = exhaust + intake
hpc = ss.butter(2, [1500 / (fs / 2), 7000 / (fs / 2)], 'band')
engine += .2 * ss.lfilter(*hpc, crack)
engine /= np.percentile(np.abs(engine), 99.9)
engine = np.tanh(1.4 * engine) / np.tanh(1.4)

# ---------------- gume, cesta, vjetar ----------------
def lpnoise(fc, n=N):
    return ss.lfilter(*ss.butter(2, fc / (fs / 2)), rng.standard_normal(n))


def squeal_sig(f_base, env_, vib=7.0):
    wob = ss.filtfilt(*ss.butter(2, 3 / (CR / 2)), rng.standard_normal(nC)); wob /= np.std(wob)
    f0 = f_base + 22 * up(wob) + 14 * np.sin(2 * np.pi * vib * ta)
    ph = 2 * np.pi * np.cumsum(f0) / fs
    tone = np.sin(ph) + .45 * np.sin(2 * ph + .7) + .2 * np.sin(3 * ph + 1.9) + .08 * np.sin(4 * ph)
    wn = rng.standard_normal(N)
    nb = bp(wn, float(np.mean(f_base)), 9) * 4 + bp(wn, float(np.mean(f_base)) * 2, 12) * 2.5
    scrub = ss.lfilter(*ss.butter(2, [2000 / (fs / 2), 6500 / (fs / 2)], 'band'), wn)
    s = .6 * tone + .5 * nb / np.std(nb[env_ > .1] if np.any(env_ > .1) else nb) + .25 * scrub / np.std(scrub)
    return s * env_


absm = .35 + .65 * (.5 + .5 * np.tanh(4 * np.sin(2 * np.pi * 13 * ta + .8 * np.sin(2 * np.pi * 1.3 * ta))))
sq_f = 800 + 260 * np.clip(V / VMAX3, 0, 1)
tires = .34 * squeal_sig(sq_f, SQ * absm) + .22 * squeal_sig(np.full(N, 1120.0), CH, 9)
vn = np.clip(V / VMAX3, 0, 1)
road = lpnoise(700); road /= np.std(road)
wind = ss.lfilter(*ss.butter(2, [400 / (fs / 2), 2500 / (fs / 2)], 'band'), rng.standard_normal(N)); wind /= np.std(wind)
amb = .035 * road * vn + .03 * wind * vn ** 2
# slijeganje auta na zaustavljanju
n0 = int(TB1 * fs); L = int(.30 * fs); tt = np.arange(L) / fs
thump = np.zeros(N); thump[n0:n0 + L] = .18 * np.sin(2 * np.pi * 38 * tt) * np.exp(-tt / .07)

mix = engine + tires + amb + thump
mix = ss.lfilter(*ss.butter(2, 28 / (fs / 2), 'high'), mix)

# ---------------- prostor (kratka jeka), stereo ----------------
Li = int(.9 * fs); ti = np.arange(Li) / fs
irs = []
for ch in range(2):
    ir = rng.standard_normal(Li) * np.exp(-ti * 6.9 / .7)
    ir = ss.lfilter(*ss.butter(1, 5000 / (fs / 2)), ir)
    ir[:int(.012 * fs)] = 0
    k = int((.018 + .004 * ch) * fs); ir[k] += 6
    irs.append(ir / np.sqrt(np.sum(ir ** 2)))
wet = [ss.fftconvolve(mix, ir)[:N] for ir in irs]
st = np.stack([mix + .22 * wet[0], mix + .22 * wet[1]], 1)

# limiter i glasnoća
st *= 10 ** (4 / 20) / np.max(np.abs(st))
pk = np.max(np.abs(st), 1)
envl = ss.maximum_filter1d(pk, int(.004 * fs)) if hasattr(ss, 'maximum_filter1d') else None
from scipy.ndimage import maximum_filter1d
envl = maximum_filter1d(pk, int(.006 * fs))
envl = ss.filtfilt(*ss.butter(1, 40 / (fs / 2)), envl)
ceil = 10 ** (-1.2 / 20)
gain = np.minimum(1, ceil / np.maximum(envl, 1e-9))
st *= gain[:, None]
st = np.clip(st, -.995, .995)
assert np.all(np.isfinite(st))


def save(name, a, b, fi=.03, fo=.08):
    i0, i1 = int(a * fs), min(int(b * fs), N)
    x = st[i0:i1].copy()
    nfi, nfo = int(fi * fs), int(fo * fs)
    x[:nfi] *= np.linspace(0, 1, nfi)[:, None]
    x[-nfo:] *= np.linspace(1, 0, nfo)[:, None] ** 1.5
    pcm = (x * 32767).astype('<i2').tobytes()
    for ext, args in (('mp3', ['-c:a', 'libmp3lame', '-b:a', '160k']),):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(fs), '-ac', '2', '-i', '-',
                        *args, f'{OUT}/{name}.{ext}'], input=pcm, check=True)
    open(f'{OUT}/{name}.raw', 'wb').write(pcm)
    return round((i1 - i0) / fs, 2)


CUTS = {'e46m3-1-prva': (0, 3.20), 'e46m3-2-druga': (3.08, 5.86), 'e46m3-3-treca': (5.73, 8.92),
        'e46m3-4-kocenje': (8.66, T), 'e46m3-voznja': (0, T)}
dur = {k: save(k, a, b, fi=.02 if a == 0 else .05) for k, (a, b) in CUTS.items()}

# podaci za graf na probi (50 Hz)
step = CR // 50
json.dump({'t': [round(x, 2) for x in tc[::step]], 'rpm': [int(x) for x in rpm[::step]],
           'kmh': [round(x * 3.6, 1) for x in v[::step]], 'gear': [int(x) for x in gear[::step]],
           'cuts': CUTS, 'dur': dur}, open(f'{OUT}/krivulja.json', 'w'))
print(dur, 'paljenja:', len(k_idx), 'pucnjeva:', len(pops),
      'brzine (km/h) na 8000:', [round(RED * vpr[g] * 3.6) for g in (1, 2, 3)])
