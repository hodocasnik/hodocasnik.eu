"""Zvuk helikoptera za Hodočasnik: težak dvokraki rotor (oko 320 o/min, udarci lopatica 10,8 puta u sekundi),
turbina, reduktor, repni rotor, ispuh i vjetar ispod rotora. Glasan i gromoglasan. Sintetiziran, nije snimka.

Dva dijela koja zvuk.js slaže u ritmu vožnje helikopterom:
  heli-dolazak.mp3     kreće s nagradom (konfeti): helikopter se čuje izdaleka, s lijeva, kako dolijeće; dok se spušta
                       pred hodočasnika lopatice udaraju najjače (vrtlozi ispod rotora), pa se poravna i sleti na oznaci
                       DODIR1 (kraj koraka varr). Dok Isus i hodočasnik ulaze, rotor se vrti na mjestu; na oznaci POLET
                       (početak koraka ride) puna snaga i polijetanje, pa let koji traje do kraja datoteke.
  heli-slijetanje.mp3  let, spuštanje s udarcima lopatica, poravnanje i dodir s tlom na oznaci DODIR2 (kraj koraka ride),
                       rotor na mjestu dok izlaze, pa se turbina i rotor gase.
Rotor u letu ima isti takt u oba dijela (FB), a FAZA1 i FAZA2 su udarci lopatica u letu, pa zvuk.js prijelaz
pretopi u istom taktu. Za probu i provjeru još: proba-u-igri.mp3 (obična vožnja helikopterom, 150 km) i krivulje.json.

    python3 alati/zvuk_heli.py izlaz/      (numpy, scipy, ffmpeg)
"""
import json, subprocess, sys, os
import numpy as np
import scipy.signal as ss
from scipy.ndimage import maximum_filter1d, uniform_filter1d

OUT = sys.argv[1] if len(sys.argv) > 1 else 'izlaz'
os.makedirs(OUT, exist_ok=True)
fs, CR = 44100, 1000
FB = fs / 4096          # udarci lopatica u sekundi (dvokraki rotor, oko 323 o/min); cijeli broj uzoraka po udarcu
FT = FB / 2 * 5.2 * 2   # repni rotor (dvokraki, 5,2 puta brži od glavnog)
R0 = 12.0               # m: helikopter blizu (kamera ga prati)
# oznake u kojima zvuk.js usklađuje dijelove s animacijom (scena.js: varr 1,4 s, board 0,45 s, ride, unboard 0,45 s, vfade 0,55 s)
VARR, BOARD, UNBOARD, VFADE = 1.4, .45, .45, .55
DODIR1 = 3.8            # u heli-dolazak: dodir s tlom (kraj koraka varr)
POLET = DODIR1 + BOARD  # u heli-dolazak: polijetanje (početak koraka ride)
MIRNO = 2.8             # u heli-dolazak: do tud Doppler dok dolijeće, dalje rotor ide u stalnom taktu
T1 = POLET + 10.05      # let pokriva i najdulju vožnju (do Jeruzalema s bonusom)
DODIR2 = 2.4            # u heli-slijetanje: dodir s tlom (kraj koraka ride)
T2 = DODIR2 + UNBOARD + 2.15
NAGRADA = 1.3           # igra.js: konfeti prije vožnje
D_RIDE = 1.8 + 150 / 60  # obična vožnja helikopterom (scena.js TIERS: heli, d [1.8, 60], 150 km)
PRETOP = .12
DRIVE = float(os.environ.get('HELI_DRIVE', '2.4'))   # koliko jako ide u zasićenje
GAIN_DB = float(os.environ.get('HELI_GAIN', '12'))  # dB u limiter: gromoglasno i gusto, a udarci se još čuju


def vod(d):
    """koliko prije dodira s tlom kreće dio 2 (isto pravilo kao zvuk.js)"""
    return min(DODIR2 - .1, .18 * d + .35)


class Krivulje:
    def __init__(self, T):
        self.T = T; self.t = np.arange(int(T * CR)) / CR; self.thump = []

    def k(self, pts, log=False, glad=.04):
        x, y = zip(*pts); y = np.array(y, float)
        v = np.exp(np.interp(self.t, x, np.log(y))) if log else np.interp(self.t, x, y)
        return uniform_filter1d(v, max(1, int(glad * CR)), mode='nearest') if glad else v


def dolazak():
    K = Krivulje(T1); t = K.t; E = T1
    K.r = K.k([(0, 400), (1.1, 150), (1.8, 60), (2.4, 30), (3.0, 18), (3.5, 14), (DODIR1, R0), (E, R0)], log=True, glad=.1)
    K.pan = K.k([(0, -.75), (2.4, -.55), (3.6, 0), (E, 0)], glad=.1)
    K.dop = K.k([(0, 1.04), (2.0, 1.035), (MIRNO, 1.0), (E, 1.0)], glad=0)
    K.rpm = np.ones_like(t)
    let_ = (E > t) * (.04 * np.sin(2 * np.pi * .37 * t) + .03 * np.sin(2 * np.pi * .83 * t + 1)) * (t > 5.4)
    K.load = K.k([(0, .8), (2.0, .75), (2.4, .7), (3.25, .72), (3.5, 1.15), (3.72, 1.2), (DODIR1, .4), (3.9, .25), (POLET, .25),
                  (POLET + .08, 1.35), (4.85, 1.3), (5.4, 1.02), (E, 1.0)], glad=.03) + let_
    K.bvi = K.k([(0, .15), (1.4, .35), (2.4, .95), (3.2, 1.0), (3.45, .4), (3.7, .15), (DODIR1, 0), (POLET, 0), (4.5, .12), (5.0, .3), (E, .3)])
    K.ground = K.k([(0, 0), (3.3, 0), (3.6, .6), (DODIR1, .9), (3.9, .6), (POLET, .5), (POLET + .05, 1.25), (4.6, .9), (5.1, .15), (5.4, 0), (E, 0)])
    K.speed = K.k([(0, .9), (2.4, .7), (3.4, .2), (DODIR1, 0), (POLET, 0), (4.6, .2), (5.5, 1.0), (E, 1.0)], glad=.1)
    K.power = K.k([(0, .7), (2.4, .65), (3.4, .9), (3.75, 1.0), (3.85, .5), (POLET, .5), (POLET + .07, 1.15), (4.9, 1.05), (5.5, .95), (E, .95)])
    K.tf = K.k([(0, .95), (3.4, .97), (3.85, .88), (POLET, .88), (POLET + .3, 1.0), (5.4, .97), (E, .97)], glad=.12)
    K.thump = [(DODIR1, 1.0)]
    K.dyn = K.k([(0, 1), (DODIR1, 1), (DODIR1 + .08, .78), (POLET, .78), (POLET + .1, 1), (E, 1)], glad=.03)
    K.alt = K.k([(0, 1), (2.4, 1), (DODIR1, 0), (POLET, 0), (5.1, 1), (E, 1)], glad=.15)
    return K


def slijetanje():
    K = Krivulje(T2); t = K.t; E = T2
    K.r = np.full_like(t, R0); K.pan = np.zeros_like(t); K.dop = np.ones_like(t)
    K.load = K.k([(0, 1.0), (.6, 1.0), (.9, .68), (1.9, .7), (2.1, 1.15), (2.33, 1.2), (DODIR2, .4), (2.5, .25), (2.85, .25), (3.0, .2), (E, .1)], glad=.03)
    K.bvi = K.k([(0, .3), (.6, .3), (1.2, 1.0), (1.95, 1.0), (2.2, .35), (DODIR2, 0), (E, 0)])
    K.ground = K.k([(0, 0), (1.9, 0), (2.2, .6), (DODIR2, .9), (2.5, .6), (2.85, .55), (3.6, .2), (E, 0)])
    K.speed = K.k([(0, 1), (.6, 1), (2.0, .25), (DODIR2, 0), (E, 0)], glad=.1)
    K.power = K.k([(0, .95), (.7, .7), (2.0, .85), (2.35, 1.0), (2.45, .6), (2.85, .55), (3.1, .3), (E, .05)])
    K.tf = K.k([(0, .97), (DODIR2 - .3, 1.0), (DODIR2 + .1, .9), (2.85, .88), (E, .35)], glad=.12)
    # rotor se gasi nakon izlaska
    K.rpm = np.where(t < 2.85, 1.0, .42 + .58 * np.exp(-np.maximum(t - 2.85, 0) / 1.3))
    K.rpm = uniform_filter1d(K.rpm, 60, mode='nearest')
    K.thump = [(DODIR2, 1.0)]
    K.dyn = K.k([(0, 1), (DODIR2, 1), (DODIR2 + .08, .78), (E, .78)], glad=.03) * K.rpm ** 1.5
    K.alt = K.k([(0, 1), (.9, 1), (DODIR2, 0), (E, 0)], glad=.15)
    return K


def vlak(times, amps, N):
    """niz impulsa na decimalnim položajima (linearno između dva uzorka)"""
    x = np.zeros(N + 2); p = times * fs; i = np.floor(p).astype(int); f = p - i
    ok = (i >= 0) & (i < N)
    np.add.at(x, i[ok], amps[ok] * (1 - f[ok])); np.add.at(x, i[ok] + 1, amps[ok] * f[ok])
    return x[:N]


def conv_c(x, k):
    """konvolucija s jezgrom centriranom na sredini"""
    h = len(k) // 2
    return ss.fftconvolve(x, k)[h:h + len(x)]


def gder(s):
    """derivacija Gaussove krivulje: kratki tlačni udar, vrh 1"""
    tau = np.arange(-int(5 * s * fs), int(5 * s * fs) + 1) / fs
    k = -(tau / s) * np.exp(-tau ** 2 / (2 * s * s)); return k / np.max(np.abs(k))


def sintetiziraj(K, seed, ref=None):
    rng = np.random.default_rng(seed)
    N = int(K.T * fs); ta = np.arange(N) / fs
    up = lambda x: np.interp(ta, K.t, x)
    LOAD, BVI, GR, SPD, PWR, RPM, TF, DOP, R, PAN = map(up, (K.load, K.bvi, K.ground, K.speed, K.power, K.rpm, K.tf, K.dop, K.r, K.pan))
    bp = lambda x, a, b, o=2: ss.sosfilt(ss.butter(o, [a / (fs / 2), b / (fs / 2)], 'band', output='sos'), x)
    lp = lambda x, f, o=2: ss.sosfilt(ss.butter(o, f / (fs / 2), output='sos'), x)
    hp = lambda x, f, o=2: ss.sosfilt(ss.butter(o, f / (fs / 2), 'high', output='sos'), x)

    def pk(x, f, q, g=1.0):
        b, a = ss.iirpeak(f, q, fs); return g * ss.lfilter(b, a, x)

    # udarci lopatica glavnog rotora: faza rotora prelazi cijeli broj
    rate = FB * RPM * DOP
    phi = np.cumsum(rate) / fs
    fl = np.floor(phi); idx = np.nonzero(np.diff(fl))[0]
    kk = fl[idx + 1]; frac = (kk - phi[idx]) / (phi[idx + 1] - phi[idx])
    tev = (idx + frac) / fs
    tev = tev + rng.normal(0, .0006, len(tev))
    sb = np.where(kk.astype(int) % 2 == 0, 1.0, -1.0)        # dvije lopatice malo različito udaraju: "WOP-wop"
    L_e, B_e, R_e = np.interp(tev, ta, LOAD), np.interp(tev, ta, BVI), np.interp(tev, ta, RPM)
    jit = lambda s: 1 + rng.normal(0, s, len(tev))
    a_thick = (.3 + .7 * L_e) * (1 + .10 * sb) * jit(.03) * R_e ** 1.5
    a_chop = (.25 + .75 * L_e + .45 * B_e) * (1 + .14 * sb) * jit(.05) * R_e ** 2
    thick = conv_c(vlak(tev, a_thick, N), gder(.0022)) + .55 * conv_c(vlak(tev, a_thick, N), gder(.0009))
    # vrtlozi ispod rotora (spuštanje, slijetanje): dva do tri oštra pucnja u nekoliko milisekundi
    bt, ba = [], []
    for j, (t0, b, s) in enumerate(zip(tev, B_e, sb)):
        if b < .02: continue
        n = 3 if b > .5 else 2
        offs = np.concatenate([[0], np.cumsum(rng.uniform(.0018, .0032, n - 1))])
        for m, o in enumerate(offs):
            bt.append(t0 + .0015 + o); ba.append(b * (1 + .3 * s) * (1, .7, .45)[m] * rng.uniform(.85, 1.15))
    bt, ba = np.array(bt), np.array(ba)
    bvi_tr = vlak(bt, ba, N) if len(bt) else np.zeros(N)
    crack = conv_c(bvi_tr, gder(.00035)) + .5 * conv_c(bvi_tr, gder(.00015))
    # tijelo udarca: duboki "WHOMP" (prigušeni tonovi koji malo padnu), srednji "slap" koji se čuje i na mobitelu
    tau = np.arange(int(.16 * fs)) / fs
    f_b = 92 + 55 * np.exp(-tau / .012)
    k_body = (np.exp(-tau / .026) * np.sin(2 * np.pi * np.cumsum(f_b) / fs) + .95 * np.exp(-tau / .013) * np.sin(2 * np.pi * 390 * tau + .5)
              + .6 * np.exp(-tau / .005) * np.sin(2 * np.pi * 870 * tau + 1.2) + .18 * np.exp(-tau / .0025) * np.sin(2 * np.pi * 1750 * tau + 2))
    body = ss.fftconvolve(vlak(tev, a_thick, N), k_body)[:N]
    # šum udarca (zrak koji lopatica sječe): brzi napad, kratki rep
    env_k = (1 - np.exp(-tau / .0015)) * np.exp(-tau / .016)
    chop_env = ss.fftconvolve(vlak(tev, a_chop, N), env_k)[:N]
    wn = bp(rng.standard_normal(N), 200, 2400); wn /= np.std(wn)
    chop = wn * chop_env / 3
    # šum lopatica između udaraca (fijuk koji raste i pada s prolazom lopatice)
    m = ((1 + np.cos(2 * np.pi * phi)) / 2) ** 3
    whoosh = bp(rng.standard_normal(N), 120, 2600) * (.25 + .75 * m) * (.35 + .65 * LOAD) * RPM ** 2 / 3

    rot = .6 * thick + 1.25 * body + 1.15 * crack + .55 * chop + .35 * whoosh
    # prsa (oko 180 Hz) i srednji dio: tutnjava koja se čuje i na malom zvučniku mobitela
    rot = rot + pk(rot, 180, 1.0, .5) + pk(rot, 680, 1.2, .6) + pk(rot, 1400, 1.5, .3)

    # repni rotor: zujanje
    pht = np.cumsum(FT * RPM * DOP) / fs
    tail = bp(((1 + np.cos(2 * np.pi * pht)) / 2) ** 10 - .18, 300, 2400) * (.5 + .5 * PWR) * RPM ** 2
    # reduktor i turbina
    phg = 2 * np.pi * np.cumsum(1240 * RPM * DOP) / fs
    gear = (np.sin(phg) + .35 * np.sin(2 * phg + .5)) * (1 + .35 * np.cos(2 * np.pi * phi)) * (.5 + .5 * PWR) * RPM ** 2
    pht2 = 2 * np.pi * np.cumsum(5600 * TF * DOP + 9 * np.sin(2 * np.pi * 3.1 * ta)) / fs
    whine = (np.sin(pht2) + .5 * np.sin(1.5 * pht2 + 1.1) + .25 * np.sin(2 * pht2 + .3)) * TF ** 2
    roar = lp(rng.standard_normal(N), 380) * (.2 + .8 * PWR) + .35 * bp(rng.standard_normal(N), 400, 1600) * PWR
    roar /= 3
    # vjetar ispod rotora (prašina uz tlo) i vjetar u letu, s naletima
    gust = lambda s: .7 + .3 * np.interp(ta, np.arange(0, K.T + 1, .09), rng.uniform(-1, 1, len(np.arange(0, K.T + 1, .09))))
    wash = (bp(rng.standard_normal(N), 450, 7000) * .9 + lp(rng.standard_normal(N), 220) * .7) * GR * gust(0) * (.75 + .25 * m) / 3
    wind = bp(rng.standard_normal(N), 200, 1500) * SPD ** 2 * gust(1) / 3

    mix = rot + .45 * tail + .045 * gear + .025 * whine + .9 * roar + .45 * wash + .45 * wind
    # dodir s tlom: tup udarac skija i kratki zveket
    for tp, a in K.thump:
        n0 = int(tp * fs); L = min(int(.3 * fs), N - n0); tt = np.arange(L) / fs
        mix[n0:n0 + L] += a * (1.1 * np.sin(2 * np.pi * 52 * tt) * np.exp(-tt / .06)
                               + .4 * bp(rng.standard_normal(L), 90, 900) * np.exp(-tt / .015)
                               + .12 * sum(np.sin(2 * np.pi * f * tt + p) * np.exp(-tt / d) for f, p, d in ((910, 0, .09), (1437, 1, .07), (2213, 2, .05))))
    mix = hp(mix, 55)   # ispod 55 Hz mobitel ionako ne svira, a troši mjesto do vrha (prije zasićenja, da ne pravi vrhove)
    if ref is None: ref = float(np.percentile(np.abs(mix[int(6 * fs):]), 99.7))   # isto mjerilo za oba dijela (iz leta)
    mix = mix / ref * DRIVE
    mix = np.tanh(2.2 * mix) / np.tanh(2.2)   # zasićenje: hrapavije, deblje i glasnije
    mix = limiter(mix, GAIN_DB)
    # tek nakon limitera: ler na tlu tiši od leta, gašenje, pa udaljenost (inače bi ih limiter izravnao)
    mix *= up(K.dyn)

    # udaljenost: tiše i tamnije izdaleka (zrak guta visoke), jeka jača
    fc = np.clip(18000 * (R0 / R) ** .9, 700, 18000)
    gain = (R0 / R) ** .3
    if np.any(R > R0 + .5):
        cuts = [700, 1600, 3500, 8000, 18000]
        bank = [lp(mix, c, 4) for c in cuts[:-1]] + [mix]
        pos = np.interp(np.log(fc), np.log(cuts), np.arange(len(cuts)))
        dry = np.zeros(N)
        for i, b in enumerate(bank): dry += b * np.clip(1 - np.abs(pos - i), 0, 1)
    else:
        dry = mix
    dry *= gain
    th = (PAN + 1) * np.pi / 4
    Li = int(1.1 * fs); ti = np.arange(Li) / fs; wet = []
    for ch in range(2):
        ir = ss.lfilter(*ss.butter(1, 4200 / (fs / 2)), rng.standard_normal(Li) * np.exp(-ti * 6.9 / .9))
        ir[:int(.015 * fs)] = 0; ir[int((.021 + .005 * ch) * fs)] += 5
        wet.append(ss.fftconvolve(dry * (gain ** -.5), ir / np.sqrt(np.sum(ir ** 2)))[:N] * gain ** .5)
    wg = .17
    out = np.stack([dry * np.sqrt(2) * np.cos(th) + wg * wet[0], dry * np.sqrt(2) * np.sin(th) + wg * wet[1]], 1)
    return out, ref, tev


def limiter(x, gain_db):
    """glasno: brzi limiter na svaki udarac lopatice (vrh -2 dB)"""
    x = x * 10 ** (gain_db / 20)
    env = ss.filtfilt(*ss.butter(1, 40 / (fs / 2)), maximum_filter1d(np.abs(x), int(.012 * fs)))
    env = np.maximum(env, maximum_filter1d(np.abs(x), 45))   # zaglađena ovojnica ne smije pasti ispod vrha
    return np.clip(x * np.minimum(1, 10 ** (-2.0 / 20) / np.maximum(env, 1e-9)), -.995, .995)


def limiter_st(st, gain_db):
    """na kraju, za jeku i stereo: vrh -1,5 dB (nakon mp3 oko -1 dB)"""
    st = st * 10 ** (gain_db / 20)
    a = np.max(np.abs(st), 1)
    env = np.maximum(ss.filtfilt(*ss.butter(1, 40 / (fs / 2)), maximum_filter1d(a, int(.012 * fs))), maximum_filter1d(a, 45))
    return np.clip(st * np.minimum(1, 10 ** (-1.5 / 20) / np.maximum(env, 1e-9))[:, None], -.995, .995)


def spremi(name, x, fi=.01, fo=.25, br='112k'):
    x = x.copy(); nfi, nfo = int(fi * fs), int(fo * fs)
    if nfi: x[:nfi] *= np.linspace(0, 1, nfi)[:, None]
    if nfo: x[-nfo:] *= np.linspace(1, 0, nfo)[:, None] ** 1.5
    pcm = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(fs), '-ac', '2', '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', br, f'{OUT}/{name}.mp3'], input=pcm, check=True)


KA, KB = dolazak(), slijetanje()
A, ref, evA = sintetiziraj(KA, 71)
B, _, evB = sintetiziraj(KB, 72, ref)
peak = max(np.max(np.abs(A)), np.max(np.abs(B)))
A, B = limiter_st(A, 3.5), limiter_st(B, 3.5)
assert np.all(np.isfinite(A)) and np.all(np.isfinite(B))
spremi('heli-dolazak', A, fi=.02, fo=.05)
spremi('heli-slijetanje', B, fi=0, fo=.3)
# udarci lopatica u letu: po jedan u svakom dijelu (takt FB je isti), za pretapanje u istom taktu
FAZA1 = float(evA[np.searchsorted(evA, 6.0)])
FAZA2 = float(evB[np.searchsorted(evB, .2)])


# obična vožnja helikopterom (150 km), isto kao zvuk.js: dio 1 kreće s nagradom, dio 2 se pretopi prije spuštanja
def u_igri(d_ride=D_RIDE, xf=PRETOP):
    t_varr = NAGRADA; t_board = t_varr + VARR; t_ride = t_board + BOARD; t_un = t_ride + d_ride; t_vf = t_un + UNBOARD
    T = t_vf + VFADE + .15
    N = int(T * fs); out = np.zeros((N, 2))
    o1 = DODIR1 - VARR - NAGRADA                    # dio 1 na početku nagrade
    tx = t_ride + d_ride - vod(d_ride)              # tu kreće dio 2
    o2 = DODIR2 - vod(d_ride)
    x1 = o1 + tx; P = 1 / FB; f = ((x1 - FAZA1) - (o2 - FAZA2)) / P; o2 += (f - round(f)) * P
    nx, nxf = int(tx * fs), int(xf * fs)
    seg = A[int(o1 * fs):int(o1 * fs) + nx + nxf].copy()
    g = np.ones(len(seg)); g[:int(.3 * fs)] = np.linspace(0, 1, int(.3 * fs)); g[nx:] = np.linspace(1, 0, len(seg) - nx)
    out[:len(seg)] += seg * g[:, None]
    nb = min(N - nx, len(B) - int(o2 * fs)); gb = np.ones(nb); gb[:nxf] = np.linspace(0, 1, nxf)
    out[nx:nx + nb] += B[int(o2 * fs):int(o2 * fs) + nb] * gb[:, None]
    n0, nf = int(t_vf * fs), int(VFADE * fs)       # helikopter nestaje: stiša se
    out[n0:n0 + nf] *= np.linspace(1, 0, nf)[:, None] ** 1.2; out[n0 + nf:] = 0
    return out, dict(varr=t_varr, board=t_board, ride=t_ride, unboard=t_un, vfade=t_vf, T=round(T, 2), dio2=round(tx, 3), o1=o1, o2=round(o2, 4))


S, oz = u_igri()
spremi('proba-u-igri', np.clip(S, -.995, .995), fi=0, fo=.02)
# krivulje za probu (50 Hz, vrijeme od početka nagrade): visina, snaga rotora, udarci vrtloga
tt = np.arange(0, oz['T'], .02)
def iz(K, x, a): return float(np.interp(x, K.t, a))
rows = []
for x in tt:
    if x < oz['dio2']: K, y = KA, x + oz['o1']
    else: K, y = KB, x - oz['dio2'] + oz['o2']
    rows.append((round(iz(K, y, K.alt), 3), round(iz(K, y, K.load), 3), round(iz(K, y, K.bvi), 3), round(iz(K, y, K.r), 1)))
json.dump({'t': [round(x, 2) for x in tt], 'alt': [r[0] for r in rows], 'load': [r[1] for r in rows], 'bvi': [r[2] for r in rows],
           'r': [r[3] for r in rows], 'oznake': oz, 'dodir1': DODIR1, 'polet': POLET, 'dodir2': DODIR2, 'mirno': MIRNO,
           'fb': FB, 'faza1': round(FAZA1, 5), 'faza2': round(FAZA2, 5), 'T1': T1, 'T2': T2},
          open(f'{OUT}/krivulje.json', 'w'))
print('dolazak', T1, 's, slijetanje', round(T2, 2), 's, u igri', oz['T'], 's, dio 2 kreće', oz['dio2'], 's, FB', round(FB, 4),
      'FAZA1', round(FAZA1, 5), 'FAZA2', round(FAZA2, 5), 'peak', round(float(peak), 3))
