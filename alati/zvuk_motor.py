"""Zvukovi motora za Hodočasnik, sintetizirani (nisu snimke). Tri modela:

  motogp  trkaći motor u stilu MotoGP-a: četverocilindraš 1000 ccm s nejednakim paljenjem (270-180-90-180, hrapavi
          "big bang" zvuk), crvena granica 18 000 o/min, puno pucketanja
  h2      hipersportski motor u stilu Kawasakija H2: redni četverocilindraš s kompresorom, jednako paljenje (svakih 180°,
          glatko zavijanje), crvena granica 14 000 o/min, zvižduk kompresora koji raste s okretajima i gasom, a kad se
          gas pusti, kompresor "cvrkuće" (nekoliko brzih zviždaja koji padaju)
  r1      superbike u stilu Yamahe R1: redni četverocilindraš s križnom radilicom (isti nejednaki razmak paljenja
          270-180-90-180 kao MotoGP), crvena granica 14 000 o/min, dubok i hrapav, s jakim usisom (huk iz kutije zraka
          na visokim okretajima) i umjerenim pucketanjem

Svi imaju dva dijela koja zvuk.js slaže u ritmu vožnje motorom (kao auto, vidi zvuk_auto.py):
  ubrzanje  ulazak (ler, jedan gas, kontrola starta koja drži okretaje), na 0,45 s kvačilo i start,
            pa quickshifter: 1. (do 1,00 s), 2. (do 1,65 s), 3. duga (u običnoj vožnji do oko 2,44 s),
            dalje 4., 5., 6. za dulje vožnje (bonus kilometri)
  kocenje   puni gas u 3., puštanje gasa, kočenje s automatskim međugasom 3 -> 2 -> 1,
            stop na 1,45 s, pa ler i jedan gas dok izlaze
Datoteke: motor-ubrzanje.mp3 i motor-kocenje.mp3 (motogp), motor-h2-*.mp3 (h2), motor-r1-*.mp3 (r1).
Za probu i provjeru još: proba-u-igri(-h2, -r1).mp3 (obična vožnja motorom, 120 km) i krivulje(-h2, -r1).json.

    python3 alati/zvuk_motor.py izlaz/ [motogp|h2|r1]      (numpy, scipy, ffmpeg; bez modela: motogp)
"""
import json, subprocess, sys, os
import numpy as np
import scipy.signal as ss
from scipy.ndimage import maximum_filter1d

OUT = sys.argv[1] if len(sys.argv) > 1 else 'izlaz'
MODEL = sys.argv[2] if len(sys.argv) > 2 else 'motogp'
os.makedirs(OUT, exist_ok=True)
fs, CR = 44100, 1000

MODELI = {
    'motogp': dict(
        ime='motor', idle=4200.0, red=18000.0, seed=(56, 57),
        vred={1: 135, 2: 172, 3: 205, 4: 240, 5: 278, 6: 325},   # brzina na crvenoj granici po brzini (km/h)
        paljenje=[0, 270, 450, 540],                              # kutovi paljenja u ciklusu od 720°
        cyl_off=[.8, -.5, .3, -.9], imb=([4000, 9000, 18000], [.16, .08, .04]), sirina=(5.0, .26, 2.2),
        gas=(11500, 7800),                       # gas u leru na ulasku: vrh i okretaji poslije
        start=(11000, 260, 17, .55, .45),        # kontrola starta: okretaji, njihanje, Hz, prag reza, pucanj
        start_pad=1500, prva=9500, rez=.035, rez_pucanj=(.9, .5),
        r6=17000, dolje=16800, kvacilo_rpm=6000, gas_izlaz=9800, kocenje_motorom=6000, misfire=.06,
        pucketanje=((26, 1.3), (14, .9), (5, .5)),   # (gustoća /s, jačina): puštanje gasa, kočenje, kvačilo
        pucanj_dolje=1.0, pucanj_gas=.6,
        ispuh=((140, .9, 1.0), (360, 2, .85), (720, 2.5, .75), (1450, 3, .6), (2700, 3, .45), (4500, 2.5, .3)), lp=(2400, 9500),
        usis=((1000, 1.4, 1.0), (2000, 2, .6), (3800, 2.5, .35)), usis_g=.8, kompresor=None),
    'h2': dict(
        ime='motor-h2', idle=1150.0, red=14000.0, seed=(62, 63),
        vred={1: 150, 2: 195, 3: 235, 4: 270, 5: 300, 6: 330},
        paljenje=[0, 180, 360, 540],
        cyl_off=[.5, -.3, .2, -.4], imb=([1000, 6000, 14000], [.10, .05, .03]), sirina=(5.5, .30, 3.0),
        gas=(9000, 5200), start=(7600, 150, 12, .75, .2), start_pad=1000, prva=6600, rez=.045, rez_pucanj=(.35, 0),
        r6=13400, dolje=13000, kvacilo_rpm=3500, gas_izlaz=8000, kocenje_motorom=1700, misfire=.03,
        pucketanje=((7, .6), (4, .45), (2, .3)), pucanj_dolje=.5, pucanj_gas=.25,
        ispuh=((110, .9, 1.0), (280, 2, .85), (560, 2.5, .7), (1150, 3, .55), (2200, 3, .4), (3600, 2.5, .25)), lp=(2000, 8000),
        usis=((900, 1.4, .8), (1800, 2, .5), (3400, 2.5, .3)), usis_g=.6,
        # kompresor: kolo se vrti 9,2 × brže od radilice; zvižduk na kolu i harmonicima, viši ton pogona (20 ×)
        kompresor=dict(omjer=9.2, glas=.13, ton=20)),
    'r1': dict(
        ime='motor-r1', idle=1300.0, red=14000.0, seed=(71, 72),
        vred={1: 158, 2: 198, 3: 232, 4: 262, 5: 285, 6: 305},
        paljenje=[0, 270, 450, 540],             # križna radilica: isti nejednaki razmak kao MotoGP, ali niže okretaje
        cyl_off=[.7, -.45, .3, -.8], imb=([1300, 6000, 14000], [.15, .08, .04]), sirina=(5.5, .32, 3.0),
        gas=(9500, 5500), start=(8500, 200, 15, .6, .35), start_pad=1200, prva=7300, rez=.04, rez_pucanj=(.7, .35),
        r6=13500, dolje=13000, kvacilo_rpm=3500, gas_izlaz=8500, kocenje_motorom=1900, misfire=.05,
        pucketanje=((16, 1.0), (9, .75), (3, .4)), pucanj_dolje=.8, pucanj_gas=.45,
        ispuh=((120, .9, 1.1), (300, 2, .9), (620, 2.5, .75), (1250, 3, .6), (2400, 3, .42), (4000, 2.5, .28)), lp=(2200, 9000),
        # jak usis: kutija zraka huči na visokim okretajima
        usis=((850, 1.3, 1.0), (1700, 2, .7), (3300, 2.5, .4)), usis_g=1.0, kompresor=None),
}
M = MODELI[MODEL]
IDLE, RED = M['idle'], M['red']
VRED = M['vred']
vpr = {g: v / 3.6 / RED for g, v in VRED.items()}   # m/s po o/min
VMAX3 = RED * vpr[3]
PALJENJE = np.array(M['paljenje']) / 360            # okretaji radilice u ciklusu od 720°
# oznake u kojima zvuk.js usklađuje dijelove s vožnjom
KVACILO = .45      # u ubrzanju: start (početak koraka ride)
STOP = 1.45        # u kočenju: motor stoji (kraj koraka ride)
D_RIDE = 1.3 + 120 / 56                          # obična vožnja motorom u igri (scena.js TIERS: moto, d [1.3, 56], 120 km)
T_KOC = KVACILO + max(.45 * D_RIDE, D_RIDE - STOP)   # u ubrzanju: tu u običnoj vožnji kreće kočenje


class Krivulje:
    def __init__(self, T):
        self.T = T; n = int(T * CR); self.t = np.arange(n) / CR
        self.rpm = np.full(n, IDLE); self.thr = np.zeros(n); self.v = np.zeros(n); self.gear = np.zeros(n, int)
        self.cut = np.zeros(n); self.chirp = np.zeros(n); self.pops = []; self.thump = None
        self.cvrkut = []   # kompresor kad se gas pusti: (početak, jačina, broj zviždaja)

    def seg(self, a, b): return (self.t >= a) & (self.t < b)
    def u(self, a, b): return np.clip((self.t - a) / (b - a), 0, 1)


def ler(K, a, b, thr=.04):
    m = K.seg(a, b); t = K.t[m]; k = IDLE / 4200
    K.rpm[m] = IDLE + 140 * k * np.sin(2 * np.pi * 2.3 * t) + 90 * k * np.sin(2 * np.pi * 5.1 * t + 1); K.thr[m] = thr


def gas(K, a, vrh, b, r0=IDLE, r1=IDLE):
    """kratak gas u leru: brzo gore do vrh, pa polako dolje"""
    tp = a + .06
    m = K.seg(a, tp); x = K.u(a, tp)[m]; K.rpm[m] = r0 + (vrh - r0) * np.sin(np.pi / 2 * x) ** 1.4; K.thr[m] = 1
    m = K.seg(tp, b); t = K.t[m]; K.rpm[m] = r1 + (vrh - r1) * np.exp(-(t - tp) / .07); K.thr[m] = 0
    rng = np.random.default_rng(int(a * 1000))
    for x in tp + .02 + np.cumsum(rng.exponential(1 / 30, 5)):
        if x < b: K.pops.append((x, M['pucanj_gas'] * rng.uniform(.5, 1)))
    K.cvrkut.append((tp + .015, .7, 5))


def ubrzanje():
    K = Krivulje(6.5); t = K.t
    ler(K, 0, .06)
    gas(K, .06, M['gas'][0], .20, r1=M['gas'][1])
    # kontrola starta drži okretaje (rezanje paljenja, brzo pucketanje)
    L, nj, f, prag, puc = M['start']; r1 = M['gas'][1]
    m = K.seg(.20, .27); K.rpm[m] = r1 + (L - r1) * np.sin(np.pi / 2 * K.u(.20, .27)[m]); K.thr[m] = 1
    m = K.seg(.27, KVACILO); K.rpm[m] = L + nj * np.sin(2 * np.pi * f * (t[m] - .27)); K.thr[m] = 1
    K.cut[m] = (np.sin(2 * np.pi * f * (t[m] - .27)) > prag).astype(float)
    for x in np.arange(.285, KVACILO, 1 / f): K.pops.append((x, puc))
    # kvačilo: okretaji padnu, pa vuče 1. brzinu (stražnja guma malo zacvili)
    m = K.seg(KVACILO, KVACILO + .07); K.rpm[m] = L - M['start_pad'] * np.sin(np.pi / 2 * K.u(KVACILO, KVACILO + .07)[m]); K.thr[m] = 1; K.gear[m] = 1
    m = K.seg(KVACILO, KVACILO + .22); K.chirp[m] = np.sin(np.pi * K.u(KVACILO, KVACILO + .22)[m]) ** .8

    def pull(a, b, r_a, g, r_b=RED):
        m = K.seg(a, b); x = K.u(a, b)[m]
        s = .85 * x + .15 * (1 - (1 - x) ** 2)
        K.rpm[m] = r_a + (r_b - r_a) * s; K.thr[m] = 1; K.gear[m] = g; K.v[m] = K.rpm[m] * vpr[g]

    def shift(a, g_new, d=M['rez']):
        """quickshifter: paljenje se kratko reže, okretaji padnu na novu brzinu, pucanj"""
        r_to = RED * VRED[g_new - 1] / VRED[g_new]
        m = K.seg(a, a + d); K.rpm[m] = r_to + (RED - r_to) * np.exp(-(t[m] - a) / .009); K.thr[m] = 0; K.cut[m] = 1
        K.gear[m] = g_new; K.v[m] = RED * vpr[g_new - 1]
        p1, p2 = M['rez_pucanj']
        K.pops.append((a + .006, p1))
        if p2: K.pops.append((a + .022, p2))
        K.cvrkut.append((a + .008, .35, 2))
        return a + d, r_to

    pull(KVACILO + .07, 1.00, M['prva'], 1)
    m = K.seg(KVACILO, .62); K.v[m] = (K.rpm[int(.62 * CR)] * vpr[1]) * K.u(KVACILO, .62)[m] ** 1.3
    # kontrola propinjanja u 1. brzini: dva kratka reza paljenja
    for x in (.66, .74):
        m = K.seg(x, x + .018); K.cut[m] = 1; K.pops.append((x + .004, .35))
    a, r = shift(1.00, 2); pull(a, 1.65, r, 2)
    # 3. je duga: u običnoj vožnji (kočenje na 2,44 s) čuje se 0,76 s i stigne blizu crvene granice;
    # u duljoj vožnji ide do kraja, pa 4., 5., 6.
    a, r = shift(1.65, 3); pull(a, 2.65, r, 3)
    a, r = shift(2.65, 4); pull(a, 3.55, r, 4)
    a, r = shift(3.55, 5); pull(a, 4.75, r, 5)
    a, r = shift(4.75, 6); pull(a, K.T, r, 6, M['r6'])
    return K


def kocenje(R_KOC):
    K = Krivulje(6.6); t = K.t
    # počinje u 3. brzini na R_KOC, kao ubrzanje u trenutku kad u običnoj vožnji kreće kočenje
    TB0 = .08; V0 = R_KOC * vpr[3]; A = V0 / (STOP - TB0)
    m = K.seg(0, .04); K.rpm[m] = R_KOC + 60 * K.u(0, .04)[m]; K.thr[m] = 1; K.gear[m] = 3
    m = K.seg(.04, TB0); K.thr[m] = 1 - K.u(.04, TB0)[m]
    K.v[:] = np.clip(V0 - A * np.clip(t - TB0, 0, None), 0, None)
    tv = lambda x: max(0., V0 - A * max(0., x - TB0))
    m = K.seg(.04, K.T); K.rpm[m] = K.v[m] / vpr[3]; K.gear[m] = 3
    K.cvrkut.append((.07, 1.0, 7))   # gas pušten na punim okretajima

    def dolje(a, g_from, g_to, d=.11):
        """automatski međugas: kratko kvačilo, gas skoči okretaje na nižu brzinu, pucketanje"""
        b = a + d; m = K.seg(a, b); x = K.u(a, b)[m]
        r_a, r_b = tv(a) / vpr[g_from], tv(b) / vpr[g_to]
        base = r_a - 700 * np.sin(np.pi * np.clip(x / .25, 0, 1)) * (x < .25)
        bl = np.clip((t[m] - a - .02) / .05, 0, 1)
        bump = np.where(t[m] < a + .02, 0, np.sin(np.pi / 2 * bl) ** 1.5)
        top = r_b * 1.05 + (r_b - r_b * 1.05) * np.clip((t[m] - a - .08) / .03, 0, 1)
        K.rpm[m] = base * (1 - bump) + top * bump
        K.thr[m] = np.where((t[m] >= a + .02) & (t[m] < a + .07), .9, 0)
        m2 = K.seg(b, K.T); K.rpm[m2] = K.v[m2] / vpr[g_to]; K.gear[m2] = g_to
        m3 = K.seg(a + .05, a + .13); K.chirp[m3] = np.maximum(K.chirp[m3], .55 * np.sin(np.pi * K.u(a + .05, a + .13)[m3]))
        for x in (a + .075, a + .09, a + .105): K.pops.append((x, M['pucanj_dolje']))
        K.cvrkut.append((a + .075, .5, 3))
        return b

    td1 = TB0 + (V0 - M['dolje'] * vpr[2]) / A
    dolje(td1, 3, 2)
    td2 = TB0 + (V0 - M['dolje'] * vpr[1]) / A
    dolje(td2, 2, 1)
    # kvačilo kad 1. padne nisko, pa ler
    tcl = TB0 + (V0 - M['kvacilo_rpm'] * vpr[1]) / A
    rc = tv(tcl) / vpr[1]
    m = K.seg(tcl, K.T); K.rpm[m] = IDLE + (rc - IDLE) * np.exp(-(t[m] - tcl) / .12); K.thr[m] = .04 * K.u(tcl, tcl + .3)[m]; K.gear[m] = 0
    ler(K, tcl + .45, K.T)
    m = K.seg(tcl + .3, tcl + .45); K.rpm[m] = np.interp(t[m], [tcl + .3, tcl + .45], [K.rpm[int((tcl + .3) * CR) - 1], IDLE])
    # dok izlaze: jedan gas u leru
    gas(K, STOP + .14, M['gas_izlaz'], STOP + .42)
    m = K.seg(STOP + .42, STOP + .7); K.rpm[m] = np.maximum(K.rpm[m], IDLE + (K.rpm[int((STOP + .42) * CR) - 1] - IDLE) * np.exp(-(t[m] - STOP - .42) / .1))
    rng = np.random.default_rng(11)
    (g1, s1), (g2, s2), (g3, s3) = M['pucketanje']
    for lo, hi, rate, s in ((.05, .30, g1, s1), (.30, tcl, g2, s2), (tcl, tcl + .25, g3, s3)):
        x = lo
        while True:
            x += rng.exponential(1 / rate)
            if x > hi: break
            K.pops.append((x, s * rng.uniform(.45, 1)))
    K.thump = STOP
    K.oznake = {'td1': td1, 'td2': td2, 'tcl': tcl}
    return K


def sintetiziraj(K, seed, ref=None):
    rng = np.random.default_rng(seed)
    sm = lambda a, ms: ss.filtfilt(*ss.butter(1, 1000 / (np.pi * ms) / (CR / 2)), a)
    rpm = sm(K.rpm, 5); thr = np.clip(sm(K.thr, 5), 0, 1); v = np.clip(sm(K.v, 30), 0, None)
    chirp = np.clip(sm(K.chirp, 10), 0, 1)
    N = int(K.T * fs); ta = np.arange(N) / fs
    up = lambda a: np.interp(ta, K.t, a)
    RPM, THR, V, CH = up(rpm), up(thr), up(v), up(chirp)
    CUT = np.interp(ta, K.t, K.cut) > .5

    # paljenja: četiri cilindra po kutovima iz modela
    theta = np.cumsum(RPM / 60 / fs)
    ev = []
    for c, o in enumerate(PALJENJE):
        x = (theta - o) / 2
        idx = np.nonzero(np.diff(np.floor(x)) > 0)[0]
        for n in idx:
            fr = (np.floor(x[n + 1]) - x[n]) / (x[n + 1] - x[n])
            ev.append((n + fr, c, n))
    ev.sort()
    cyl_off = np.array(M['cyl_off'])
    e = np.zeros(N + 4000); nz_sig = np.zeros(N + 4000); crack = np.zeros(N + 4000)

    def add_pulse(t0, amp, w, nzamt, r=.00008):
        n0 = int(np.floor(t0 * fs)); frac = t0 * fs - n0
        if n0 < 0 or n0 >= N: return
        L = int(8.5 * w * fs) + 4
        tau = np.maximum((np.arange(L) - frac) / fs, 0)
        p = (1 - np.exp(-tau / r)) * np.exp(-tau / w)
        d = 1.5 * w; t2 = np.maximum(tau - d, 0)
        p2 = (1 - np.exp(-t2 / r)) * np.exp(-t2 / (2 * w)) * (tau > d)
        e[n0:n0 + L] += amp * (p - .5 * p2)
        nz_sig[n0:n0 + L] += amp * nzamt * rng.standard_normal(L) * np.exp(-tau / (1.2 * w)) * (1 - np.exp(-tau / r))

    sw, smin, smax = M['sirina']
    for pos, c, n in ev:
        r_, th = RPM[n], THR[n]
        t0 = pos / fs + rng.normal(0, .0015) / (r_ / 60 * 2)
        imb = np.interp(r_, *M['imb'])
        amp = (.15 + .85 * th) * (.5 + .5 * r_ / RED) * (1 + imb * cyl_off[c]) * (1 + rng.normal(0, .04))
        if CUT[n]:
            amp *= .06
        elif th < .15 and r_ > M['kocenje_motorom']:
            amp *= rng.uniform(.35, 1.4)   # kočenje motorom: okretaji se čuju kako padaju kroz brzine
            if rng.random() < M['misfire']: amp = 0
        add_pulse(t0, amp, np.clip(sw / r_ * 1000, smin, smax) / 1000, .07 + .14 * th)
    for tp, s in K.pops:
        add_pulse(tp, 2.0 * s, .0009, 1.7)
        n0 = int(tp * fs); L = int(.006 * fs)
        if 0 <= n0 < N: crack[n0:n0 + L] += s * rng.standard_normal(L) * np.exp(-np.arange(L) / (.0010 * fs))
    e, nz_sig, crack = e[:N], nz_sig[:N], crack[:N]

    def bp(x, f, q, g=1.0):
        b, a = ss.iirpeak(f, q, fs); return g * ss.lfilter(b, a, x)
    lp = lambda x, f: ss.lfilter(*ss.butter(2, f / (fs / 2)), x)
    exc = e + nz_sig
    ex = .25 * exc
    for f, q, g in M['ispuh']: ex = ex + bp(exc, f, q, g)
    bri = np.clip(.25 + .75 * THR, 0, 1) * (.55 + .45 * RPM / RED)
    exhaust = lp(ex, M['lp'][0]) * (1 - bri) + lp(ex, M['lp'][1]) * bri
    (f1, q1, g1), *ostali = M['usis']
    intake = bp(exc, f1, q1, g1)
    for f, q, g in ostali: intake = intake + bp(exc, f, q, g)
    intake = intake * M['usis_g'] * THR * (RPM / RED) ** 1.5
    hiss = ss.lfilter(*ss.butter(2, [1500 / (fs / 2), 7000 / (fs / 2)], 'band'), rng.standard_normal(N))
    intake += .5 * hiss * lp(np.abs(e), 400) * THR * (RPM / RED) ** 2
    engine = exhaust + intake + .25 * ss.lfilter(*ss.butter(2, [1500 / (fs / 2), 8000 / (fs / 2)], 'band'), crack)
    ref = ref or float(np.percentile(np.abs(engine), 99.9))   # isto mjerilo za oba dijela (iz ubrzanja)
    engine /= ref
    engine = np.tanh(1.5 * engine) / np.tanh(1.5)

    # cvrkut stražnje gume (start i međugas) i vjetar
    tires = np.zeros(N)
    if CH.max() > 0:
        f0 = 1150 + 30 * np.sin(2 * np.pi * 9 * ta)
        ph = 2 * np.pi * np.cumsum(f0) / fs
        tone = np.sin(ph) + .4 * np.sin(2 * ph + .7) + .15 * np.sin(3 * ph + 1.9)
        wn = rng.standard_normal(N); nb = bp(wn, 1150, 9); nb /= np.std(nb)
        tires = .16 * (.6 * tone + .5 * nb) * CH
    vn = np.clip(V / VMAX3, 0, 1)
    wind = ss.lfilter(*ss.butter(2, [300 / (fs / 2), 2200 / (fs / 2)], 'band'), rng.standard_normal(N)); wind /= np.std(wind)
    mix = engine + tires + .05 * wind * vn ** 2

    KP = M['kompresor']
    if KP:
        # zvižduk kompresora: jači s gasom i okretajima; kad se gas pusti, smiruje se sporije nego što raste
        cilj = (RPM / RED) ** 2 * (.3 + .7 * THR)
        a_up, a_dn = 1 - np.exp(-1 / (.05 * fs)), 1 - np.exp(-1 / (.18 * fs))
        nap = np.maximum(ss.lfilter([a_dn], [1, a_dn - 1], cilj), ss.lfilter([a_up], [1, a_up - 1], cilj))
        ph1 = 2 * np.pi * np.cumsum(RPM / 60 * KP['omjer']) / fs
        ph3 = 2 * np.pi * np.cumsum(RPM / 60 * KP['ton']) / fs
        wob = 1 + .04 * np.sin(2 * np.pi * 5.3 * ta)
        whine = (np.sin(ph1) + .45 * np.sin(2 * ph1 + .4) + .2 * np.sin(3 * ph1 + 1.3)) * wob + .35 * np.sin(ph3)
        sh = bp(rng.standard_normal(N), 3000, 1.2); sh /= np.std(sh)
        mix += KP['glas'] * nap * (whine + .25 * sh)
        # cvrkut kad se gas pusti: brzi niz zviždaja koji padaju, svaki slabiji (jači što su okretaji bili viši)
        cv = np.zeros(N)
        for t0, jac, n in K.cvrkut:
            r0 = float(np.interp(t0, K.t, K.rpm))
            jac *= np.clip((r0 - 3000) / (RED - 3000), 0, 1) ** .8
            if jac <= .02: continue
            for i in range(n):
                ti = t0 + i / 15.5 + rng.normal(0, .003); n0 = int(ti * fs); L = int(.07 * fs)
                if n0 < 0 or n0 + L >= N: continue
                tt = np.arange(L) / fs
                fz = (2900 - 150 * i) * (1 - .32 * (tt / .07)) * (.85 + .15 * r0 / RED)
                ph = 2 * np.pi * np.cumsum(fz) / fs
                env = (1 - np.exp(-tt / .003)) * np.exp(-tt / .022)
                nzs = bp(rng.standard_normal(L), float(fz[0]), 6); nzs /= np.std(nzs) + 1e-9
                cv[n0:n0 + L] += jac * .72 ** i * env * (np.sin(ph) + .25 * np.sin(2 * ph) + .35 * nzs)
        mix += .32 * cv

    if K.thump is not None:
        n0 = int(K.thump * fs); L = min(int(.25 * fs), N - n0); tt = np.arange(L) / fs
        mix[n0:n0 + L] += .14 * np.sin(2 * np.pi * 46 * tt) * np.exp(-tt / .05)
    mix = ss.lfilter(*ss.butter(2, 35 / (fs / 2), 'high'), mix)

    Li = int(.9 * fs); ti = np.arange(Li) / fs; wet = []
    for ch in range(2):
        ir = ss.lfilter(*ss.butter(1, 5000 / (fs / 2)), rng.standard_normal(Li) * np.exp(-ti * 6.9 / .7))
        ir[:int(.012 * fs)] = 0; ir[int((.018 + .004 * ch) * fs)] += 6
        wet.append(ss.fftconvolve(mix, ir / np.sqrt(np.sum(ir ** 2)))[:N])
    return np.stack([mix + .2 * wet[0], mix + .2 * wet[1]], 1), ref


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


KA = ubrzanje()
R_KOC = float(np.interp(T_KOC, KA.t, KA.rpm))
KB = kocenje(R_KOC)
A, ref = sintetiziraj(KA, M['seed'][0])
B, _ = sintetiziraj(KB, M['seed'][1], ref)
peak = max(np.max(np.abs(A)), np.max(np.abs(B)))
A, B = limiter(A / peak, 4), limiter(B / peak, 4)
assert np.all(np.isfinite(A)) and np.all(np.isfinite(B))
spremi(M['ime'] + '-ubrzanje', A, fi=.01, fo=.05)
spremi(M['ime'] + '-kocenje', B, fi=0, fo=.3)


# obična vožnja motorom (120 km): ulazak .45 s, vožnja 1,3 + 120/56 s, izlazak .45 s, pa se stiša
# isto pravilo kao zvuk.js: kočenje kreće u max(0,45 * d, d - STOP) od početka vožnje
def u_igri(d_board=.45, d_ride=D_RIDE, d_un=.45, xf=.04):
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
sfx = '' if MODEL == 'motogp' else '-' + MODEL
spremi('proba-u-igri' + sfx, np.clip(S, -.995, .995), fi=0, fo=.02)
# krivulje za obrtomjer na probi (50 Hz, vrijeme od ulaska na motor)
tt = np.arange(0, T, .02)
off = KVACILO - .45
src = lambda K, x: (int(np.interp(x, K.t, K.rpm)), round(float(np.interp(x, K.t, K.v)) * 3.6, 1), int(K.gear[min(len(K.t) - 1, int(x * CR))]))
rows = [src(KA, x + off) if x < t_br else src(KB, x - t_br) for x in tt]
json.dump({'t': [round(x, 2) for x in tt], 'rpm': [r[0] for r in rows], 'kmh': [r[1] for r in rows], 'gear': [r[2] for r in rows],
           'kocenje': round(t_br, 3), 'T': round(T, 2), 'kvacilo': KVACILO, 'stop': STOP, 'red': RED,
           'dolje': [round(t_br + KB.oznake['td1'], 3), round(t_br + KB.oznake['td2'], 3)], 'kvacilo_koc': round(t_br + KB.oznake['tcl'], 3)},
          open(f'{OUT}/krivulje{sfx}.json', 'w'))
print(MODEL, 'ubrzanje', KA.T, 's, kočenje', KB.T, 's, u igri', round(T, 2), 's, kočenje kreće', round(t_br, 3), 's nakon ulaska,',
      'R_KOC', int(R_KOC), ', međugas', {k: round(v, 3) for k, v in KB.oznake.items()})
