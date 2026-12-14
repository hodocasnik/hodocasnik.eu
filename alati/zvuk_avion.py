"""Zvuk aviona za Hodočasnik: mlažnjak s naknadnim izgaranjem, bučan i gromoglasan. Sintetiziran, nije snimka.

Tri dijela koja zvuk.js slaže u ritmu leta (isti način kao auto i motor, vidi zvuk_auto.py):
  avion-prilaz.mp3       kreće s nagradom (pečat i konfeti): pokretač, paljenje (vuuum), turbina se zavrti do lera.
                         Od PETLJA_P se ler vrti u krug dok avion dolazi i dok sjedaju (zvuk.js ga još i "približi":
                         filtar i glasnoća se otvaraju dok avion dolazi, s lijeva na sredinu)
  avion-polijetanje.mp3  ler, a na oznaci POLIJETANJE (početak koraka ride) puni gas: turbina zaurla, pali se naknadno
                         izgaranje (udar), grmljavina i pucketanje mlaza. Od PETLJA se puni gas vrti u krug, pa let
                         može trajati koliko god treba (bonus kilometri, zadnji let do Jeruzalema)
  avion-slijetanje.mp3   puni gas, gas dolje i spuštanje (turbina se spušta), dodir piste na oznaci DODIR (kraj koraka
                         ride): dva cvrkuta guma, obrnuti potisak, ler i gašenje dok izlaze
Petlje su savršeno periodične (tonovi u cijelim titrajima, šum i odjek kružno), pa se u krug vrte bez klika.
Za probu i provjeru još: proba-u-igri.mp3 (obični let, 220 km, od nagrade do kraja) i oznake.json.

    python3 alati/zvuk_avion.py izlaz/      (numpy, scipy, ffmpeg)
"""
import json, subprocess, sys, os
import numpy as np
import scipy.signal as ss
from scipy.ndimage import maximum_filter1d

OUT = sys.argv[1] if len(sys.argv) > 1 else 'izlaz'
os.makedirs(OUT, exist_ok=True)
fs, CR = 44100, 1000
LER, PUNO = .3, 1.0                  # N1, okretaji ventilatora (udio najvećih)
# oznake u kojima zvuk.js usklađuje dijelove s animacijom
POLIJETANJE = 1.0                    # u avion-polijetanje: puni gas (početak koraka ride)
DODIR = 1.3                          # u avion-slijetanje: kotači na pisti (kraj koraka ride)
SPUST = .74                          # scena.js: avion se spušta od 74 % koraka ride (S.alt)
L_P, L_V = 2.0, 3.0                  # duljina petlje lera (prilaz) i punog gasa (polijetanje), s
A_P, A_V = 2.0, POLIJETANJE + 2.2    # odavde je šum periodičan (prije toga pretapanje)
PETLJA_P = (A_P + 1.0, A_P + 1.0 + L_P)
PETLJA_V = (A_V + 1.0, A_V + 1.0 + L_V)
D_RIDE = 1.8 + 220 / 70              # obični let u igri (scena.js TIERS: jet, d [1.8, 70], 220 km)

PASME = [(22, 55), (55, 130), (130, 320), (320, 800), (800, 2000), (2000, 5000), (5000, 12000)]
G_LER = np.array([.08, .13, .19, .22, .24, .20, .11])     # ler: šišti i zviždi
G_PUNO = np.array([.35, .55, .60, .50, .32, .18, .08])    # puni gas bez naknadnog izgaranja
G_AB = np.array([.45, .45, .30, .15, .08, .04, .02])      # naknadno izgaranje: duboka grmljavina
AM_DUB = np.array([.25, .22, .18, .12, .08, .05, .04])    # koliko "diše" (turbulencija) po pasmi


class Krivulje:
    def __init__(self, T):
        self.T = T; n = int(T * CR); self.t = np.arange(n) / CR
        self.n1 = np.zeros(n); self.ab = np.zeros(n); self.w = np.zeros(n); self.dogadaji = []

    def u(self, a, b): return np.clip((self.t - a) / (b - a), 0, 1)

    def put(self, niz, a, b, v0, v1, oblik=lambda x: x * x * (3 - 2 * x)):
        """od a do b glatko s v0 na v1, poslije b drži v1 (do sljedećeg poziva)"""
        m = self.t >= a; x = self.u(a, b)[m]
        niz[m] = v0 + (v1 - v0) * oblik(x)


def prilaz():
    K = Krivulje(A_P + 1.0 + L_P + .45)
    K.put(K.n1, .05, .45, 0, .12, lambda x: x ** 1.6)                 # pokretač
    K.put(K.n1, .45, 1.5, .12, LER, lambda x: 1 - (1 - x) ** 2.2)      # paljenje i zavrtanje do lera
    K.dogadaji.append(('paljenje', .38))
    return K


def polijetanje():
    K = Krivulje(A_V + 1.0 + L_V + .45)
    K.n1[:] = LER
    K.put(K.n1, POLIJETANJE, POLIJETANJE + .55, LER, PUNO, lambda x: 1 - (1 - x) ** 2.5 * (1 + 2.5 * x))   # turbina zaurla
    K.put(K.ab, POLIJETANJE + .18, POLIJETANJE + .35, 0, 1)
    K.put(K.w, POLIJETANJE + .3, POLIJETANJE + 2.0, 0, 1)
    K.dogadaji.append(('udar', POLIJETANJE + .18))
    return K


def slijetanje():
    K = Krivulje(DODIR + 2.6)
    K.n1[:] = PUNO; K.ab[:] = 1; K.w[:] = 1
    K.put(K.ab, .08, .2, 1, 0)
    K.put(K.n1, .1, .8, PUNO, .5)
    K.put(K.n1, .8, DODIR, .5, .45)
    K.put(K.w, .1, DODIR, 1, .55)
    K.put(K.n1, DODIR + .05, DODIR + .28, .45, .82)                    # obrnuti potisak
    K.put(K.n1, DODIR + .45, DODIR + 1.0, .82, LER)
    K.put(K.w, DODIR, DODIR + 1.2, .55, 0)
    K.put(K.n1, DODIR + 1.4, DODIR + 2.5, LER, 0, lambda x: x ** .8)   # gašenje
    K.dogadaji += [('dodir', DODIR, 1.0), ('dodir', DODIR + .16, .55)]
    for i, x in enumerate([.1, .13, .17, .2]): K.dogadaji.append(('pucanj', x, .7 - .12 * i))   # naknadno izgaranje se gasi
    return K


def maska(f, lo, hi, red=4):
    m = np.ones_like(f)
    if lo: m = m / np.sqrt(1 + (lo / np.maximum(f, 1e-6)) ** (2 * red))
    if hi: m = m / np.sqrt(1 + (f / hi) ** (2 * red))
    return m


def kruzno(x, lo, hi, red=4):
    """filtar kroz FFT: kružan, pa periodičan ulaz daje periodičan izlaz"""
    f = np.fft.rfftfreq(len(x), 1 / fs)
    return np.fft.irfft(np.fft.rfft(x) * maska(f, lo, hi, red), len(x))


def norm(x): return x / (np.std(x) + 1e-12)


def pucketanje(n, rng, p, am, klase):
    """mlaz pucketa: rijetki oštri udari tlaka (pozitivni), gustoća p po uzorku, nakupine po am"""
    out = np.zeros(n)
    p = np.clip(p * (1 + .7 * am), 0, .5)
    for tau, lo, hi, ud in klase:
        hit = rng.random(n) < p * ud
        imp = np.zeros(n); imp[hit] = rng.pareto(2.3, hit.sum()) + 1
        k = np.exp(-np.arange(int(8 * tau * fs) + 1) / (tau * fs))
        kk = np.zeros(n); kk[:len(k)] = k
        out += kruzno(np.fft.irfft(np.fft.rfft(imp) * np.fft.rfft(kk), n), lo, hi, 2)
    return out


def sumovi(n, rng, ab_p, cr_p):
    """svi šumovi jednog odsječka (kružni): pasme L/D, vjetar, turbulencija, pucketanje i grmljavina"""
    f = np.fft.rfftfreq(n, 1 / fs)
    W = [np.fft.rfft(rng.standard_normal(n)) for _ in range(3)]   # sredina, lijevo, desno
    S = {'L': [], 'D': []}
    for k, (lo, hi) in enumerate(PASME):
        m = maska(f, lo, hi)
        for c, Wc in (('L', W[1]), ('D', W[2])):
            Wk = W[0] if k < 4 else .6 * W[0] + .8 * Wc
            S[c].append(norm(np.fft.irfft(Wk * m, n)))
    S['vjetar'] = norm(kruzno(rng.standard_normal(n), 300, 2500, 2))
    S['am'] = norm(kruzno(rng.standard_normal(n), .5, 8, 2))
    am2 = norm(kruzno(rng.standard_normal(n), 2, 14, 2))
    S['puc'] = pucketanje(n, rng, cr_p, am2, [(.00025, 400, 14000, 1), (.0006, 300, 9000, .6), (.0014, 250, 6000, .35)])
    S['grom'] = pucketanje(n, rng, ab_p, am2, [(.006, 30, 900, 1)])
    return S


# mjerila pucketanja i grmljavine: njihova jakost na punom gasu s naknadnim izgaranjem (ista za sve dijelove)
_c = sumovi(2 * fs, np.random.default_rng(1), np.full(2 * fs, 30 / fs), np.full(2 * fs, 555 / fs))
C_PUC, C_GROM = float(np.std(_c['puc'])), float(np.std(_c['grom']))


def sintetiziraj(K, seed, a=None, L=None, X=.25):
    N = int(K.T * fs); t = np.arange(N) / fs
    n1 = np.interp(t, K.t, K.n1); ab = np.interp(t, K.t, K.ab); w = np.interp(t, K.t, K.w)
    thr = np.clip((n1 - LER) / (PUNO - LER), 0, 1)
    rng = np.random.default_rng(seed)
    p_puc = (35 * thr ** 2 + 520 * ab * thr ** 3) / fs; p_grom = (30 * ab * thr ** 2) / fs
    S = sumovi(N, rng, p_grom, p_puc)
    if a is not None:   # od a dalje periodični šum duljine L (stanje je tu stalno), s pretapanjem jednake snage
        nL, na = int(L * fs), int(a * fs); nX = int(X * fs)
        P = sumovi(nL, np.random.default_rng(seed + 100), np.full(nL, p_grom[-1]), np.full(nL, p_puc[-1]))
        idx = (np.arange(N) - (na - nX)) % nL
        u = np.clip((np.arange(N) - (na - nX)) / nX, 0, 1); gi, gp = np.cos(np.pi / 2 * u), np.sin(np.pi / 2 * u)
        for key in ('vjetar', 'am', 'puc', 'grom'): S[key] = S[key] * gi + P[key][idx] * gp
        for c in 'LD': S[c] = [x * gi + y[idx] * gp for x, y in zip(S[c], P[c])]

    # turbina: zvižduk ventilatora (s titranjem i udarima od 3 Hz), kompresor, bruj osovine; frekvencije su u
    # stalnim stanjima cijeli Hz (ler 1390, puno 3700), pa su u petljama cijeli titraji
    fw = 400 + 3300 * n1
    ph = 2 * np.pi * np.cumsum(fw + .002 * fw * np.sin(2 * np.pi * 6 * t)) / fs
    ph2 = 2 * np.pi * np.cumsum(fw + 3) / fs
    phc = 2 * np.pi * np.cumsum(2 * fw - 300) / fs
    Aw = (.16 + .12 * n1) * np.clip(n1 / .06, 0, 1)
    zvizd = Aw * (np.sin(ph) + .6 * np.sin(ph2 + 1.1) + .4 * np.sin(phc + .4) + .12 * np.sin(2 * ph + 2.3))
    fh = 60 + 160 * n1; phh = 2 * np.pi * np.cumsum(fh) / fs
    bruj = .5 * n1 ** 1.5 * sum(np.sin(k * phh + .7 * k) / k ** .8 for k in range(1, 9))

    G = G_LER[:, None] + (G_PUNO - G_LER)[:, None] * thr[None] ** 1.3 + G_AB[:, None] * ab[None]
    puc = .5 * (.55 * thr ** 2 + .5 * ab) * S['puc'] / C_PUC
    grom = .6 * ab * thr * S['grom'] / C_GROM
    dog = np.zeros(N)
    for d in K.dogadaji:
        n0 = int(d[1] * fs); tt = np.arange(N - n0) / fs; e = np.zeros(N)
        if d[0] == 'udar':   # naknadno izgaranje se pali: duboki udar i val niskog šuma
            sw = 2 * np.pi * np.cumsum(30 + 24 * np.exp(-tt / .12)) / fs
            e[n0:] = 3.2 * np.sin(sw) * np.exp(-tt / .3) * np.minimum(1, tt / .004)
            e[n0:] += 2.4 * norm(kruzno(rng.standard_normal(N - n0), 20, 380, 2)) * np.exp(-tt / .25) * np.minimum(1, tt / .01)
            e[n0:] += 1.4 * rng.standard_normal(N - n0) * np.exp(-tt / .004)
        elif d[0] == 'paljenje':   # paljenje u komori: vuuum
            e[n0:] = .9 * norm(kruzno(rng.standard_normal(N - n0), 30, 520, 2)) * np.exp(-tt / .28) * np.minimum(1, tt / .03)
            e[n0:] += .7 * np.sin(2 * np.pi * 68 * tt) * np.exp(-tt / .12) * np.minimum(1, tt / .01)
        elif d[0] == 'pucanj':
            e[n0:] = d[2] * 1.6 * norm(kruzno(rng.standard_normal(N - n0), 40, 1500, 2)) * np.exp(-tt / .012)
        elif d[0] == 'dodir':   # guma zacvili na pisti, kotač udari
            f0 = 1080 - 160 * np.minimum(1, tt / .13)
            ton = np.sin(2 * np.pi * np.cumsum(f0) / fs) + .35 * np.sin(4 * np.pi * np.cumsum(f0) / fs + .6)
            nb = norm(kruzno(rng.standard_normal(N - n0), 700, 2400, 3))
            env = np.minimum(1, tt / .006) * np.exp(-tt / .07) * (tt < .2)
            e[n0:] = d[2] * (1.1 * (.7 * ton + .6 * nb) * env + 1.6 * np.sin(2 * np.pi * 48 * tt) * np.exp(-tt / .06))
        dog += e

    out = []
    for c in 'LD':
        roar = sum(G[k] * S[c][k] * (1 + AM_DUB[k] * S['am']) for k in range(len(PASME)))
        out.append(roar + puc + grom + zvizd + bruj + .45 * w ** 1.5 * S['vjetar'] + dog)
    return np.stack(out, 1)


def obradi(x, ref, rng):
    """zasićenje (hrapavost, glasnoća na mobitelu), niski rez i odjek vani (kratki, kao kod motora)"""
    y = np.tanh(1.7 * x / ref) / np.tanh(1.7)
    y = ss.lfilter(*ss.butter(2, 30 / (fs / 2), 'high'), y, axis=0)
    N = len(y); Li = int(.9 * fs); ti = np.arange(Li) / fs; wet = []
    for ch in range(2):
        ir = ss.lfilter(*ss.butter(1, 4500 / (fs / 2)), rng.standard_normal(Li) * np.exp(-ti * 6.9 / .8))
        ir[:int(.015 * fs)] = 0; ir[int((.022 + .005 * ch) * fs)] += 5
        wet.append(ss.fftconvolve(y[:, ch], ir / np.sqrt(np.sum(ir ** 2)))[:N])
    return y + .22 * np.stack(wet, 1)


def limiter(st, gain_db, strop=-3.0):
    st = st * 10 ** (gain_db / 20)
    env = maximum_filter1d(np.max(np.abs(st), 1), int(.006 * fs))
    env = ss.filtfilt(*ss.butter(1, 40 / (fs / 2)), env)
    st = st * np.minimum(1, 10 ** (strop / 20) / np.maximum(env, 1e-9))[:, None]
    return np.clip(st, -.995, .995)


def spremi(name, x, fi=.01, fo=.25):
    x = x.copy(); nfi, nfo = int(fi * fs), int(fo * fs)
    if nfi: x[:nfi] *= np.linspace(0, 1, nfi)[:, None]
    if nfo: x[-nfo:] *= np.linspace(1, 0, nfo)[:, None] ** 1.5
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(fs), '-ac', '2', '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', '128k', f'{OUT}/{name}.mp3'], input=pcm, check=True)


KP, KV, KS = prilaz(), polijetanje(), slijetanje()
P = sintetiziraj(KP, 71, A_P, L_P)
V = sintetiziraj(KV, 72, A_V, L_V)
S = sintetiziraj(KS, 73)
ref = float(np.percentile(np.abs(V[int(PETLJA_V[0] * fs):int(PETLJA_V[1] * fs)]), 99.9))   # puni gas je mjerilo za sve
rng = np.random.default_rng(9)
P, V, S = obradi(P, ref, rng), obradi(V, ref, rng), obradi(S, ref, rng)
peak = max(np.max(np.abs(x)) for x in (P, V, S))
P, V, S = (limiter(x / peak, 5) for x in (P, V, S))
assert all(np.all(np.isfinite(x)) for x in (P, V, S))


def petlja_ok(x, a, L):
    """petlja je periodična: uzorci na početku petlje i odmah iza njezina kraja moraju biti isti"""
    i0, n = int(round(a * fs)), int(round(L * fs))
    return round(float(np.max(np.abs(x[i0:i0 + 2000] - x[i0 + n:i0 + n + 2000]))), 6)


print('petlja: najveća razlika prilaz', petlja_ok(P, PETLJA_P[0], L_P), ', polijetanje', petlja_ok(V, PETLJA_V[0], L_V))
spremi('avion-prilaz', P, fi=.005, fo=.3)
spremi('avion-polijetanje', V, fi=.01, fo=.3)
spremi('avion-slijetanje', S, fi=0, fo=.3)


# obični let u igri (220 km), isto pravilo kao zvuk.js: prilaz s nagradom (1,3 s, iz daljine), dolazak 1,1 s (približi se),
# ulazak 0,45 s (prijelaz u polijetanje), let D_RIDE (slijetanje u max(SPUST*d, d - DODIR), dodir na kraju), izlazak 0,45,
# a kad avion nestaje (vfade) stiša se za 0,3 s
def u_igri(t_nag=1.3, d_varr=1.1, d_board=.45, d_ride=D_RIDE, d_un=.45, xf=.15):
    t_var, t_brd = t_nag, t_nag + d_varr; t_ride = t_brd + d_board
    poc = max(SPUST * d_ride, d_ride - DODIR); od0 = DODIR - (d_ride - poc); t_sl = t_ride + poc
    t_fade = t_ride + d_ride + d_un; T = t_fade + .35
    N = int(T * fs); tt = np.arange(N) / fs; out = np.zeros((N, 2))
    # prilaz: iz daljine (tiše, mutnije, lijevo), dok avion dolazi otvori se do pune jasnoće na sredini
    seg = np.concatenate([P, P[int(PETLJA_P[0] * fs):int(PETLJA_P[1] * fs)]])[:N]
    mut = np.stack([ss.lfilter(*ss.butter(2, 1600 / (fs / 2)), seg[:, c]) for c in range(2)], 1)
    blizu = np.clip((tt[:len(seg)] - t_var) / d_varr, 0, 1); blizu = 1 - (1 - blizu) ** 3
    pan = -.6 * (1 - blizu); gl = .55 + .45 * blizu
    s = (mut * (1 - blizu)[:, None] + seg * blizu[:, None]) * gl[:, None]
    s[:, 0] *= np.sqrt(np.clip(1 - pan, 0, 2) / 1); s[:, 1] *= np.sqrt(np.clip(1 + pan, 0, 2) / 1)
    g = np.ones(len(s)); nb = int(t_brd * fs); nx = int(xf * fs); g[nb:nb + nx] = np.linspace(1, 0, nx); g[nb + nx:] = 0
    out[:len(s)] += s * g[:, None]
    # polijetanje od ulaska, s oznakom POLIJETANJE na početku leta
    vv = np.concatenate([V[:int(PETLJA_V[1] * fs)]] + [V[int(PETLJA_V[0] * fs):int(PETLJA_V[1] * fs)]] * 3)
    off = int((POLIJETANJE - d_board) * fs); ns = int(t_sl * fs) - nb
    seg = vv[off:off + ns + nx].copy(); g = np.ones(len(seg)); g[:nx] = np.linspace(0, 1, nx); g[ns:] = np.linspace(1, 0, len(seg) - ns)
    out[nb:nb + len(seg)] += seg * g[:, None]
    n0 = int(t_sl * fs); seg = S[int(od0 * fs):int(od0 * fs) + N - n0].copy(); g = np.ones(len(seg)); g[:nx] = np.linspace(0, 1, nx)
    out[n0:n0 + len(seg)] += seg * g[:, None]
    nf = int(t_fade * fs); out[nf:nf + int(.3 * fs)] *= np.linspace(1, 0, int(.3 * fs))[:, None]; out[nf + int(.3 * fs):] = 0
    return np.clip(out, -.995, .995), dict(nagrada=0, dolazak=t_var, ulazak=t_brd, polijetanje=t_ride, odlijepi=round(t_ride + .06 * d_ride, 3),
                                          visina=round(t_ride + .36 * d_ride, 3), spust=round(t_ride + SPUST * d_ride, 3),
                                          slijetanje_kreće=round(t_sl, 3), dodir=round(t_ride + d_ride, 3), izlazak=round(t_ride + d_ride, 3),
                                          nestaje=round(t_fade, 3), kraj=round(T, 3))


U, oz = u_igri()
spremi('proba-u-igri', U, fi=0, fo=.02)
json.dump({'oznake_u_igri': oz, 'POLIJETANJE': POLIJETANJE, 'DODIR': DODIR, 'SPUST': SPUST,
           'petlja_prilaz': PETLJA_P, 'petlja_polijetanje': PETLJA_V, 'D_RIDE': round(D_RIDE, 3),
           'trajanje': {'prilaz': KP.T, 'polijetanje': KV.T, 'slijetanje': KS.T}}, open(f'{OUT}/oznake.json', 'w'), ensure_ascii=False, indent=1)
print('prilaz', KP.T, 's, polijetanje', KV.T, 's, slijetanje', KS.T, 's;', oz)
