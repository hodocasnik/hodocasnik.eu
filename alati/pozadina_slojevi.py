"""Pokretanje: python3 alati/slozi_traku.py, zatim python3 alati/pozadina_slojevi.py <ime>  (npr. put_rim)
Rezanje naslikanih traka (alati/izvori/) na slojeve za živu pozadinu. Izlaz: pozadina/sl/<ime>.webp (atlas) i <ime>.json
  n  nebo s oblacima (petlja koja plovi; seže i iznad slike, za visoke ekrane)
  d  daleko: planine i daleki gradić (iza zaklonjenih dijelova popunjeno)
  s  sredina: brda, polja, ruševine, pinije (iza bližeg plana popunjeno)
  b  blizu: grmlje, cvijeće i trava uz put, i grad koji stoji uz put; sličice vjetra kao komadi u atlasu
"""
import sys, json, os, numpy as np, cv2
from PIL import Image
from collections import deque

KORIJEN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(KORIJEN, 'pozadina')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(SRC, 'sl')
PREGLED = os.environ.get('PREGLED', '/tmp')
F = 8   # sličica vjetra

def poly_rows(pts, W):
    """polilinija [(x,y)...] -> y za svaki stupac"""
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    return np.interp(np.arange(W), xs, ys)

def flood(start, allow):
    H, W = allow.shape; m = np.zeros_like(allow); q = deque()
    for y, x in zip(*np.nonzero(start & allow)): m[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < W and not m[yy, xx] and allow[yy, xx]:
                m[yy, xx] = True; q.append((yy, xx))
    return m

def in_boxes(shape, boxes):
    m = np.zeros(shape, bool)
    for x0, y0, x1, y1 in boxes: m[y0:y1, x0:x1] = True
    return m

def poly_mask(shape, polys):
    m = np.zeros(shape, np.uint8)
    for p in polys: cv2.fillPoly(m, [np.array(p, np.int32)], 1)
    return m.astype(bool)

def pal_from(key, boxes, minc=8):
    vals = np.concatenate([key[y0:y1, x0:x1].ravel() for x0, y0, x1, y1 in boxes])
    u, c = np.unique(vals, return_counts=True); return set(u[c >= minc].tolist())

def isin(key, pal): return np.isin(key, np.array(sorted(pal), dtype=key.dtype))

def mirror_fill_rows(img, known):
    """popuni nepoznate piksele (known=False) u svakom retku zrcaljenjem susjednih poznatih (lijevo/desno)"""
    H, W = known.shape; out = img.copy()
    for y in range(H):
        k = known[y]
        if k.all() or not k.any(): continue
        x = 0
        while x < W:
            if k[x]: x += 1; continue
            x0 = x
            while x < W and not k[x]: x += 1
            x1 = x; L = x0 > 0; R = x1 < W
            for xx in range(x0, x1):
                dl, dr = xx - x0 + 1, x1 - xx
                if L and (not R or dl <= dr):
                    s = x0 - dl
                    if s < 0 or not k[s]: s = x0 - 1
                else:
                    s = x1 - 1 + dr
                    if s >= W or not k[s]: s = x1
                out[y, xx] = img[y, s]
    return out

IZVORI = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'izvori')
def ucitaj(f): return np.array(Image.open(os.path.join(IZVORI, f)).convert('RGB'))

def run(n, C, im=None):
    if im is None: im = ucitaj(C['izvor']) if C.get('izvor') else np.array(Image.open(f'{SRC}/{n}.webp').convert('RGB'))
    if C.get('sirina'): im = im[:, :C['sirina']]
    H, W, _ = im.shape
    key = (im[..., 0].astype(np.int32) << 16) | (im[..., 1].astype(np.int32) << 8) | im[..., 2]
    hsv = cv2.cvtColor(im, cv2.COLOR_RGB2HSV_FULL).astype(np.int32)
    y0 = C['y0']
    # ---- nebo i oblaci ----
    kn = key[:C['nebo']]
    if C.get('nebo_stupci_bez'):   # stupci čiji vrh nije čisto nebo (kupola, zvonik) ne daju boje neba
        ok = np.ones(W, bool)
        for x0, x1 in C['nebo_stupci_bez']: ok[x0:x1] = False
        kn = kn[:, ok]
    u, c = np.unique(kn, return_counts=True); skypal = set(u[c >= 40].tolist())
    skyc = isin(key, skypal)
    if C.get('nebo_makni'): skyc &= ~poly_mask((H, W), C['nebo_makni'])
    top = np.zeros((H, W), bool); top[0] = True
    sky = flood(top, skyc)
    if C.get('nebo_makni'):   # uz rub zaštićenog obrisa nebo smije ući još dva piksela
        sc0 = isin(key, skypal)
        for _ in range(2): sky |= cv2.dilate(sky.astype(np.uint8), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8)).astype(bool) & sc0
    if C.get('rupe'):   # nebo kroz krošnje: zatvoreni komadi boja neba u zadanim okvirima
        cand = skyc & ~sky & in_boxes((H, W), C['rupe'])
        nl, lab, st, _ = cv2.connectedComponentsWithStats(cand.astype(np.uint8), connectivity=4)
        for i in range(1, nl):
            if st[i, 4] >= 2: sky |= lab == i
    nl, lab, st, _ = cv2.connectedComponentsWithStats((~sky).astype(np.uint8), connectivity=4)
    for i in range(1, nl):   # sitni otočići usred neba (rijetke boje) pripadaju nebu
        if st[i, 4] < 40 and hsv[..., 2][lab == i].mean() > 150: sky |= lab == i
    blue = sky & (hsv[..., 0] >= 125) & (hsv[..., 0] <= 165) & (hsv[..., 1] >= C.get('plavo_sat', 80))
    # mali zatvoreni komadi "plavog" unutar oblaka su sjene oblaka
    nl, lab, st, _ = cv2.connectedComponentsWithStats(blue.astype(np.uint8), connectivity=4)
    for i in range(1, nl):
        if st[i, 4] < C.get('plavo_min', 150): blue[lab == i] = False
    cloud = sky & ~blue
    skyrow = np.zeros((H, 3), np.float32); have = np.zeros(H, bool)
    for y in range(H):
        px = im[y][blue[y]]
        if len(px) >= 6:
            k = key[y][blue[y]]; uu, cc = np.unique(k, return_counts=True); v = int(uu[cc.argmax()])
            skyrow[y] = [(v >> 16) & 255, (v >> 8) & 255, v & 255]; have[y] = True
    ys = np.nonzero(have)[0]
    for ch in range(3): skyrow[:, ch] = np.interp(np.arange(H), ys, skyrow[ys, ch])
    sky_bot = int(np.nonzero(sky.any(1))[0].max())
    # nebo kao čisti prijelaz od plavog vrha do izmaglice na obzoru (oblaci su posebni likovi koji plove preko njega)
    top_c = skyrow[2].copy()
    above = np.zeros((H, W), bool)
    skyline = np.where(sky.any(0), H - 1 - np.argmax(sky[::-1], 0), 0)   # najniži redak neba u stupcu
    for x in range(W):
        b = skyline[x]
        if b > 20: above[max(0, b - 8):b + 1, x] = sky[max(0, b - 8):b + 1, x]
    hz = im[above & (hsv[..., 2] < 245)]
    hor_c = np.median(hz, 0) if len(hz) > 20 else skyrow[sky_bot]
    hor_y = int(np.median(skyline[skyline > 20])) if (skyline > 20).any() else sky_bot
    band = 9; nebo_rows = np.zeros((H, 3), np.float32)
    for y in range(H):
        t = min(1.0, max(0.0, y / max(1, hor_y))) ** 1.6
        q = np.floor(t * band) / band; q2 = min(1.0, q + 1.0 / band)
        nebo_rows[y] = top_c * (1 - q) + hor_c * q
        frac = t * band - np.floor(t * band)
    nebo = np.repeat(nebo_rows[:, None, :], W, 1).astype(np.uint8)
    # ---- daleko ----
    floor = poly_rows(C['daleko_dno'], W)
    rows = np.arange(H)[:, None] <= floor[None, :]
    seed = np.zeros((H, W), bool); seed[1:] = sky[:-1]; seed[:, 1:] |= sky[:, :-1]; seed[:, :-1] |= sky[:, 1:]
    hz = hsv[..., 0]; atm = (hz >= C.get('daleko_h', (112, 190))[0]) & (hz <= C.get('daleko_h', (112, 190))[1]) & (hsv[..., 1] >= 18) & (hsv[..., 2] >= 60)
    farallow = atm & rows & ~sky
    if C.get('daleko_makni'): farallow &= ~poly_mask((H, W), C['daleko_makni'])
    far = flood(seed & ~sky, farallow)
    if C.get('rupe_daleko'):
        cand = farallow & ~far & in_boxes((H, W), C['rupe_daleko'])
        nl, lab, st, _ = cv2.connectedComponentsWithStats(cand.astype(np.uint8), connectivity=4)
        for i in range(1, nl):
            if st[i, 4] >= 3: far |= lab == i
    if C.get('daleko_dodaj'): far |= poly_mask((H, W), C['daleko_dodaj']) & ~sky
    nl, lab, st, _ = cv2.connectedComponentsWithStats(far.astype(np.uint8), connectivity=4)
    for i in range(1, nl):   # mrvice "daljine" usred neba (sjene u oblacima) su nebo
        if (st[i, 4] < 8 or (st[i, 4] < 400 and st[i, 3] < 14)) and st[i, 1] + st[i, 3] < floor.min() - 20: far[lab == i] = False; sky[lab == i] = True
    if C.get('nebo_dodaj'):   # oblaci i izmaglica koje boje neba ne uhvate
        nd = poly_mask((H, W), C['nebo_dodaj']) & ~far; sky |= nd; cloud |= nd
    if C.get('nebo_sila'):   # svijetli obzor uz grad (boje kojih nema u gornjim redcima) je nebo bez obzira na boju; obrisi u nebo_sila_bez ostaju
        ns = poly_mask((H, W), C['nebo_sila'])
        if C.get('nebo_sila_bez'): ns &= ~poly_mask((H, W), C['nebo_sila_bez'])
        sky |= ns; far &= ~ns
    # ---- blizu ----
    ceil_ = poly_rows(C['blizu_strop'], W); gnd = poly_rows(C['blizu_tlo'], W)
    yy = np.arange(H)[:, None]
    below = yy >= ceil_[None, :]; ground = yy >= gnd[None, :]
    h_, s_, v_ = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    veg = ((h_ >= 28) & (h_ <= 115) & (s_ >= 45)) | (((h_ >= 225) | (h_ <= 8)) & (s_ >= 55) & (v_ >= 110))
    dark = v_ < 70
    vegd = cv2.dilate(veg.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    if C.get('snap'):   # strop se primakne tamnom obrubu grmlja u blizini
        r = C['snap']; c2 = ceil_.copy()
        bez = np.zeros(W, bool)
        for x0, x1 in C.get('snap_bez', []): bez[x0:x1] = True
        for x in range(W):
            if bez[x]: continue
            c = int(round(ceil_[x])); a0, a1 = max(0, c - r), min(H - 1, c + r)
            d = np.nonzero(v_[a0:a1 + 1, x] < 72)[0]
            if len(d): c2[x] = a0 + d[0]
        ceil_ = c2; below = yy >= ceil_[None, :]
    near = below | ground
    if C.get('blizu_dodaj'): near |= poly_mask((H, W), C['blizu_dodaj'])
    if C.get('blizu_makni'): near &= ~poly_mask((H, W), C['blizu_makni'])
    if C.get('blizu_bez_neba'):   # strop iznad grada na brdu: u bliži plan ide samo ono što nije nebo ni daleka planina
        near &= ~(poly_mask((H, W), C['blizu_bez_neba']) & (sky | far))
    if C.get('blizu_osim_neba'):   # postaja cijela u bližem planu (i svoje daljine), izuzme se samo nebo
        osim = poly_mask((H, W), C['blizu_osim_neba'])
        if C.get('nebo_magla'):   # svijetla izmaglica nad obzorom (iznad gorja i mora) je nebo
            lag = in_boxes((H, W), C['nebo_magla']) & (hsv[..., 1] <= C.get('magla_s', 70)) & (hsv[..., 2] >= 195) & ~sky
            if C.get('nebo_makni'): lag &= ~poly_mask((H, W), C['nebo_makni'])   # zaštićeni obrisi (planine, tornjevi) ostaju
            sky = flood(sky, sky | lag)
            cloud |= sky & lag
        if C.get('nebo_boje'):   # oblaci dorađeni u zakrpama imaju svoje boje koje gornji redci nemaju: te boje u okviru su nebo
            for okv, boje, prag in C['nebo_boje']:
                bm = np.zeros((H, W), bool)
                for b in boje: bm |= np.abs(im.astype(np.int16) - np.array(b, np.int16)).sum(2) <= prag
                lag2 = bm & in_boxes((H, W), [okv]) & ~sky
                sky = flood(sky, sky | lag2); cloud |= sky & lag2
        dod = osim & ~sky
        nl, lab, st, _ = cv2.connectedComponentsWithStats(dod.astype(np.uint8), connectivity=4)
        for i in range(1, nl):   # komadići usred neba (rubovi oblaka, ptice) ostaju nebo
            if st[i, 4] < 400 and st[i, 1] + st[i, 3] < 175: dod[lab == i] = False; m_ = lab == i; sky |= m_; cloud |= m_
        near = (near & ~osim) | dod   # strop i tlo ovdje ne vrijede: bliži plan je sve osim neba
    near = cv2.morphologyEx(near.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(bool) | ground
    if C.get('blizu_osim_neba'): near = (near & ~osim) | dod   # ovdje i tanki obrisi (vrhovi gorja) ostaju u bližem planu
    nl, lab, st, _ = cv2.connectedComponentsWithStats((~near & below).astype(np.uint8), connectivity=4)
    for i in range(1, nl):
        if st[i, 4] < C.get('otok', 6): near |= lab == i
    far &= ~near; sky &= ~near; cloud &= ~near
    mid = ~sky & ~far & ~near
    nl, lab, st, _ = cv2.connectedComponentsWithStats(mid.astype(np.uint8), connectivity=4)
    for i in range(1, nl):   # mrvice usred neba (ptice, rubovi oblaka) nisu krajolik
        if st[i, 4] < 25 and st[i, 1] + st[i, 3] < floor.min() - 20: mid[lab == i] = False; sky[lab == i] = True
    gone = np.zeros((H, W), bool)
    if C.get('pejzaz'):   # u zadanom okviru srednji plan zadržava samo stabla (maske i poligoni); brda i livade iza njih nestaju,
        P = C['pejzaz']   # da se u igri iza stabala vidi neprekidni krajolik
        x0, y0_, x1, y1 = P['okvir']; zone = np.zeros((H, W), bool); zone[y0_:y1, x0:x1] = True
        keep = np.zeros((H, W), bool)
        for fn, ox, oy in P.get('maske', []):
            mk = np.array(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maske', fn)).convert('L')) > 127
            h_, w_ = mk.shape; keep[oy:oy + h_, ox:ox + w_] |= mk[:H - oy, :W - ox]
        if P.get('poligoni'): keep |= poly_mask((H, W), P['poligoni'])
        gone = zone & mid & ~keep; mid &= ~gone
    return dict(im=im, key=key, sky=sky, cloud=cloud, blue=blue, nebo=nebo, far=far, mid=mid, near=near, gone=gone, H=H, W=W, sky_bot=sky_bot, strop=ceil_)

def vis(n, R):
    im = R['im'].astype(np.float32); out = im.copy()
    for m, col in ((R['cloud'], (255, 0, 255)), (R['blue'], (0, 255, 0)), (R['far'], (0, 120, 255)), (R['near'], (255, 140, 0))):
        out[m] = out[m] * .45 + np.array(col) * .55
    Image.fromarray(out.astype(np.uint8)).resize((R['W'] * 2, R['H'] * 2), Image.NEAREST).save(os.path.join(PREGLED, f'{n}_slojevi.png'))


# ======================= IZVOZ =======================
def fill_layer(rgb, opaque, transparent):
    """RGBA sloj: poznato neprozirno, poznato prozirno, ostalo (zaklonjeno) popunjeno zrcaljenjem u retku"""
    H, W = opaque.shape
    L = np.zeros((H, W, 4), np.uint8); L[..., :3] = rgb; L[..., 3] = np.where(opaque, 255, 0)
    known = opaque | transparent
    L[~known] = 0
    L = mirror_fill_rows(L, known)
    unk = ~known
    for y in range(1, H):   # zaklonjeno i još prazno: nastavi piksel iznad
        m = unk[y] & (L[y, :, 3] == 0) & (L[y - 1, :, 3] > 0)
        L[y, m] = L[y - 1, m]
    return L

def make_frames(L, D, F):
    """sličice vjetra: D[f] = pomak u stupcima za svaki piksel (0 = miruje)"""
    H, W = L.shape[:2]; op = L[..., 3] > 0; out = []
    for f in range(F):
        d = D[f]; mov = (d != 0) & op
        o = L.copy(); o[mov] = 0
        ys, xs = np.nonzero(mov); xt = xs + d[ys, xs]; ok = (xt >= 0) & (xt < W)
        written = np.zeros((H, W), bool)
        o[ys[ok], xt[ok]] = L[ys[ok], xs[ok]]; written[ys[ok], xt[ok]] = True
        gy, gx = np.nonzero(mov & ~written)
        for y, x in zip(gy, gx):
            n = x - int(np.sign(d[y, x]))
            if 0 <= n < W and op[y, n] and d[y, n] == 0: o[y, x] = L[y, x]
        out.append(o)
    return out

def chunks_of(frames, maxw=48):
    base = frames[0]; diff = np.zeros(base.shape[:2], bool)
    for fr in frames[1:]: diff |= (fr != base).any(2)
    cols = np.nonzero(diff.any(0))[0]; res = []
    if not len(cols): return res
    start = prev = cols[0]
    groups = []
    for c in cols[1:]:
        if c - prev > 2 or c - start >= maxw: groups.append((start, prev)); start = c
        prev = c
    groups.append((start, prev))
    for a, b in groups:
        rows = np.nonzero(diff[:, a:b + 1].any(1))[0]
        res.append((int(a), int(rows.min()), int(b - a + 1), int(rows.max() - rows.min() + 1)))
    return res

class Pack:
    def __init__(s, W): s.W = W; s.x = 0; s.y = 0; s.h = 0; s.items = []
    def add(s, img):
        h, w = img.shape[:2]
        if s.x + w > s.W: s.x = 0; s.y += s.h + 1; s.h = 0
        r = (s.x, s.y); s.items.append((r, img)); s.x += w + 1; s.h = max(s.h, h); return r
    def image(s):
        H = s.y + s.h; A = np.zeros((H, s.W, 4), np.uint8)
        for (x, y), im in s.items: A[y:y + im.shape[0], x:x + im.shape[1]] = im
        return A

def export(n, C, R, out):
    im, H, W = R['im'], R['H'], R['W']; hsv = cv2.cvtColor(im, cv2.COLOR_RGB2HSV_FULL).astype(np.int32)
    sky, cloud, far, mid, near = R['sky'], R['cloud'], R['far'], R['mid'], R['near']
    FADE = 48; fade = np.clip(np.arange(H) / FADE, 0, 1)
    # oblaci: zaklonjeni dio popunjen bojom izmaglice retka ako je redak većinom oblak
    # oblaci: zaklonjeni dijelovi (iza planina, kupole, krošnji) glatko dopunjeni, pa svedeni na boje oblaka
    occ = ~sky; blue = sky & ~cloud
    al = cv2.inpaint(np.where(cloud, 255, 0).astype(np.uint8), occ.astype(np.uint8), 4, cv2.INPAINT_TELEA)
    rgb = cv2.inpaint(im, (occ | blue).astype(np.uint8), 4, cv2.INPAINT_TELEA)
    cpal = np.unique(im[cloud].reshape(-1, 3), axis=0).astype(np.int32)
    q = rgb[occ].astype(np.int32); d = ((q[:, None, :] - cpal[None, :, :]) ** 2).sum(2); rgb[occ] = cpal[d.argmin(1)]
    O = np.zeros((H, W, 4), np.uint8); O[..., :3] = np.where(cloud[..., None], im, rgb)
    O[..., 3] = np.where(cloud, 255, np.where(occ & (al > 110), 255, 0))
    O[..., 3] = (O[..., 3] * fade[:, None]).astype(np.uint8)
    Dl = fill_layer(im, far, sky)
    Sl = fill_layer(im, mid, sky | far | R['gone'])
    Bl = np.zeros((H, W, 4), np.uint8); Bl[..., :3] = im; Bl[..., 3] = np.where(near, 255, 0)
    nebo = R['nebo'][:, :4]; NE = np.dstack([nebo, (255 * fade).astype(np.uint8)[:, None].repeat(4, 1)])
    F = C.get('F', 8)
    # vjetar u bližem planu: vrhovi raslinja
    veg = ((hsv[..., 0] >= 28) & (hsv[..., 0] <= 115) & (hsv[..., 1] >= 45)) | (((hsv[..., 0] >= 225) | (hsv[..., 0] <= 8)) & (hsv[..., 1] >= 55)) | (hsv[..., 2] < 70)
    top = np.where(near.any(0), near.argmax(0), H)
    yy = np.arange(H)[:, None]; dep = yy - top[None, :]
    wB = np.clip(1 - dep / C.get('vrh', 12), 0, 1) * (near & veg) * (yy < C['y0'] - 2)
    xs = np.arange(W)[None, :]
    DB = [np.rint(1.45 * wB * np.sin(2 * np.pi * f / F - xs / 34.0)).astype(int) for f in range(F)]
    framesB = make_frames(Bl, DB, F)
    # krošnje u srednjem planu
    DS = [np.zeros((H, W), int) for _ in range(F)]
    for k, (x0, y0_, x1, y1) in enumerate(C.get('krosnje', [])):
        m = np.zeros((H, W), bool); m[y0_:y1, x0:x1] = True
        m &= mid & (((hsv[..., 0] >= 28) & (hsv[..., 0] <= 115) & (hsv[..., 1] >= 35)) | (hsv[..., 2] < 75))
        w = np.clip(1 - .7 * (yy - y0_) / max(1, y1 - y0_), 0, 1) * m
        for f in range(F): DS[f] += np.rint(1.25 * w * np.sin(2 * np.pi * f / F + k * 1.7)).astype(int)
    framesS = make_frames(Sl, DS, F)
    def crop(L):
        rows = np.nonzero(L[..., 3].any(1))[0]; a, b = int(rows.min()), int(rows.max()) + 1; return L[a:b], a
    P = Pack(W); meta = dict(w=W, h=H, y0=C['y0'], F=F, sl={}, top='#%02x%02x%02x' % tuple(int(v) for v in R['nebo'][3, 0]))
    r = P.add(NE); meta['sl']['n'] = [r[0], r[1], 4, H, 0]
    for nm, L in (('o', O), ('d', Dl)):
        c, a = crop(L); r = P.add(c); meta['sl'][nm] = [r[0], r[1], W, c.shape[0], a]
    for nm, frs, ms in (('s', framesS, C.get('ms_s', 300)), ('b', framesB, C.get('ms_b', 170))):
        c, a = crop(frs[0]); r = P.add(c); meta['sl'][nm] = [r[0], r[1], W, c.shape[0], a]
        ch = []
        for (x, y, w, h) in chunks_of(frs):
            strip = np.concatenate([fr[y:y + h, x:x + w] for fr in frs[1:]], 1)
            rr = P.add(strip); ch.append([x, y, w, h, rr[0], rr[1]])
        meta['an_' + nm] = dict(ms=ms, ch=ch)
    meta['dim'] = C.get('dim', []); meta['svjetla'] = C.get('svjetla', [])
    A = P.image(); os.makedirs(out, exist_ok=True)
    Image.fromarray(A, 'RGBA').save(f'{out}/{n}.webp', lossless=True, quality=100, method=6)
    json.dump(meta, open(f'{out}/{n}.json', 'w'), separators=(',', ':'))
    # pregled slojeva
    prev = [NE.repeat(W // 4, 1), O, Dl, Sl, Bl]
    return A, meta, prev

# ======================= TRAKA (dugi krajolik s gradom uz put) =======================
def grad_maska(C, R):
    """Grad uz put: pikseli gdje se slika s gradom razlikuje od iste slike bez grada (bez neba i dalekih brda), očišćeno.
    Grad ide u bliži plan (ista brzina), a ispod grada se do stropa bližeg plana popuni, da grad nigdje ne lebdi."""
    G = C['grad']; A = ucitaj(G['s']); B = ucitaj(G['bez']); H, Wa = A.shape[:2]; W = R['W']
    RA = run(None, G['cfg'], A)
    m = (np.abs(A.astype(int) - B.astype(int)).sum(2) > G.get('prag', 40)) & ~RA['sky'] & ~RA['far']
    if G.get('do'): m[:, G['do']:] = False   # desno od ovoga su brda (ostaju samo stabla iz maski)
    if G.get('makni'): m &= ~poly_mask((H, Wa), G['makni'])
    keep = np.zeros_like(m)
    for fn, ox, oy in G.get('maske', []):
        mk = np.array(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maske', fn)).convert('L')) > 127
        h_, w_ = mk.shape; keep[oy:oy + h_, ox:ox + w_] |= mk[:H - oy, :Wa - ox]
    m |= keep & ~RA['sky']
    if G.get('dodaj'): m |= poly_mask((H, Wa), G['dodaj'])   # ručno zadani dijelovi (kupola, tlo ispod palače…)
    nl, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=4)
    for i in range(1, nl):
        if st[i, 4] < G.get('otok', 30): m[lab == i] = False
    nl, lab, st, _ = cv2.connectedComponentsWithStats((~m).astype(np.uint8), connectivity=4)
    for i in range(1, nl):   # zatvorene rupe u gradu (svijetli dijelovi kupole slični oblaku i sl.) se popune; nebo kroz krošnje ostaje
        x, y, w, h, a = st[i]
        if a < G.get('rupa', 600) and x > 0 and y > 0 and x + w < Wa and y + h < H and RA['sky'][lab == i].mean() < .5: m[lab == i] = True
    strop = R['strop']
    for x in range(min(Wa, W, G.get('popuna_do', Wa))):
        ys = np.nonzero(m[:, x])[0]
        if not len(ys): continue
        lo = ys.max() + 1; c = int(np.ceil(strop[x])) + 2
        if 0 < c - lo <= G.get('popuna', 40): m[lo:c, x] = True
    M = np.zeros((H, W), bool); M[:, :Wa] = m[:, :W]
    AA = R['im'].copy(); AA[:, :Wa] = np.where(m[:, :W, None], A[:, :W], AA[:, :Wa])
    return M, AA, A, RA

def traka_runs(n, C):
    """svaki plan trake ima svoju složenu sliku (alati/slozi_traku.py) i svoje postavke; zajedničke su y0 i nebo"""
    R = {}
    for k in 'dsb':
        if k not in C: continue   # traka može biti bez dalekog i srednjeg plana (samo nebo i bliži plan)
        Ck = dict(C[k]); Ck.setdefault('y0', C['y0']); R[k] = run(n, Ck)
    return R

# ===== živi krajolik: gdje je more (za odsjaje i galebove) i koji su prozori (noću se pale) =====
# more: plavo-tirkizne vodene boje s vodoravnim prugama, u ćelijama 8x4 piksela slike, samo veći komadi (ne plave planine ni
# sitne mrlje); zapisano po redovima ćelija kao [red, početak, duljina, početak, duljina, ...]
def zivo_podaci(Bl, Cb):
    rgb = np.ascontiguousarray(Bl[..., :3]); vid = Bl[..., 3] > 0; H, W = vid.shape
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV_FULL).astype(np.int32); Hh, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    voda = vid & (Hh >= 120) & (Hh <= 152) & (S >= 100) & (V >= 70)
    for x0, y0, x1, y1 in Cb.get('more_bez', []): voda[y0:y1, x0:x1] = False
    L = rgb.astype(np.int32).sum(2); dx = np.zeros(L.shape); dx[:, :-1] = np.abs(np.diff(L, axis=1)); dy = np.zeros(L.shape); dy[:-1] = np.abs(np.diff(L, axis=0))
    cw, chh = 8, 4; Hc, Wc = H // chh, W // cw
    cm = lambda a: a[:Hc * chh, :Wc * cw].reshape(Hc, chh, Wc, cw).mean((1, 3)).astype(np.float32)
    k = np.ones((3, 5), np.float32); SX = cv2.filter2D(cm(dx), -1, k); SY = cv2.filter2D(cm(dy), -1, k)
    cel = (cm(voda) >= .8) & ((SY >= SX * 1.15) | (SX + SY < 40))
    nn, lab, st, _ = cv2.connectedComponentsWithStats(cel.astype(np.uint8), connectivity=4)
    vel = np.zeros(nn, bool); vel[1:] = st[1:, cv2.CC_STAT_AREA] >= 40; cel = vel[lab]
    redovi = []
    for r in range(Hc):
        row = cel[r]; d = np.diff(np.concatenate([[0], row.astype(np.int8), [0]])); s0 = np.nonzero(d == 1)[0]; e0 = np.nonzero(d == -1)[0]
        if len(s0): redovi.append([int(r)] + [int(v) for a_, b_ in zip(s0, e0) for v in (a_, b_ - a_)])
    # prozori: male tamne mrlje (do 3x4) usred svijetlog zida, samo u zadanim okvirima (gradovi kroz koje se ide noću)
    proz = []
    for x0, y0, x1, y1 in Cb.get('prozori', []):
        tam = np.zeros((H, W), bool); tam[y0:y1, x0:x1] = (V[y0:y1, x0:x1] < 100) & vid[y0:y1, x0:x1]
        n2, lab2, st2, _ = cv2.connectedComponentsWithStats(tam.astype(np.uint8), connectivity=4)
        for i in range(1, n2):
            x, y, w, h, a = (int(v) for v in st2[i])
            if not (1 <= w <= 3 and 1 <= h <= 4 and a <= 10): continue
            ys, xs = slice(max(0, y - 1), y + h + 1), slice(max(0, x - 1), x + w + 1)
            ring = (lab2[ys, xs] != i); vv = V[ys, xs][ring]; ss = S[ys, xs][ring]
            if vv.size and np.mean(vv > 150) > .8 and np.mean(ss < 120) > .7: proz.append([x, y, w, h])
    return dict(more=dict(c=[cw, chh], r=redovi), prozori=proz, efekti=Cb.get('zivo', []))

def export_traka(n, C, R, out):
    """traka: n = nebo s oblacima (petlja koja plovi), d daleko, s sredina, b blizu (s gradovima uz put); sličice vjetra"""
    Rd, Rs, Rb = R.get('d'), R.get('s'), R['b']; H = Rb['H']; F = C.get('F', 8); yy = np.arange(H)[:, None]
    Cb = C['b']; grad = np.zeros((H, Rb['W']), bool); rgbB = Rb['im']
    if Cb.get('grad'): grad, rgbB, A, RA = grad_maska(Cb, Rb)
    NB = ucitaj(C['nebo_slika']); NE = np.dstack([NB, np.full(NB.shape[:2], 255, np.uint8)])
    Dl = fill_layer(Rd['im'], Rd['far'], Rd['sky']) if Rd else None
    Sl = fill_layer(Rs['im'], Rs['mid'], Rs['sky'] | Rs['far'] | Rs['gone']) if Rs else None
    W = Rb['W']; near = Rb['near']; front = near | grad
    Bl = np.zeros((H, W, 4), np.uint8); Bl[..., :3] = rgbB; Bl[..., 3] = np.where(front, 255, 0)
    for x0, x1, n_ in Cb.get('vrh_pretapanje', []):   # krošnja do gornjeg ruba slike: vrh se pretapa u nebo kao na ravnoj slici
        Bl[:, x0:x1, 3] = (Bl[:, x0:x1, 3] * np.clip((np.arange(H) + 1) / n_, 0, 1)[:, None]).astype(np.uint8)
    # vjetar u bližem planu: vrhovi raslinja uz put (ne gradovi, ne zadani stupci bez vjetra)
    hsvB = cv2.cvtColor(rgbB, cv2.COLOR_RGB2HSV_FULL).astype(np.int32)
    veg = ((hsvB[..., 0] >= 28) & (hsvB[..., 0] <= 115) & (hsvB[..., 1] >= 45)) | (((hsvB[..., 0] >= 225) | (hsvB[..., 0] <= 8)) & (hsvB[..., 1] >= 55)) | (hsvB[..., 2] < 70)
    top = np.where(near.any(0), near.argmax(0), H); dep = yy - top[None, :]; xs = np.arange(W)[None, :]
    mirno = np.zeros((H, W), bool)
    for x0, x1 in Cb.get('bez_vjetra', []): mirno[:, x0:x1] = True
    wB = np.clip(1 - dep / Cb.get('vrh', 12), 0, 1) * (near & ~grad & ~mirno & veg) * (yy < C['y0'] - 2)
    DB = [np.rint(1.45 * wB * np.sin(2 * np.pi * f / F - xs / 34.0)).astype(int) for f in range(F)]
    kro = [(b_, grad) for b_ in (Cb['grad'].get('krosnje', []) if Cb.get('grad') else [])] + [(b_, near) for b_ in Cb.get('krosnje', [])]
    for k, ((x0, y0_, x1, y1), dio) in enumerate(kro):   # krošnje u gradu i uz put
        m = np.zeros((H, W), bool); m[y0_:y1, x0:x1] = True
        m &= dio & (((hsvB[..., 0] >= 28) & (hsvB[..., 0] <= 115) & (hsvB[..., 1] >= 35)) | (hsvB[..., 2] < 75))
        w = np.clip(1 - .7 * (yy - y0_) / max(1, y1 - y0_), 0, 1) * m
        for f in range(F): DB[f] = DB[f] + np.rint(1.1 * w * np.sin(2 * np.pi * f / F + k * 1.7)).astype(int)
    framesB = make_frames(Bl, DB, F)
    Ws = Rs['W'] if Rs else 0; hsv = cv2.cvtColor(Rs['im'], cv2.COLOR_RGB2HSV_FULL).astype(np.int32) if Rs else None
    DS = [np.zeros((H, Ws), int) for _ in range(F)]
    for k, (x0, y0_, x1, y1) in enumerate(C['s'].get('krosnje', []) if Rs else []):
        m = np.zeros((H, Ws), bool); m[y0_:y1, x0:x1] = True
        m &= Rs['mid'] & (((hsv[..., 0] >= 28) & (hsv[..., 0] <= 115) & (hsv[..., 1] >= 35)) | (hsv[..., 2] < 75))
        w = np.clip(1 - .7 * (yy - y0_) / max(1, y1 - y0_), 0, 1) * m
        for f in range(F): DS[f] += np.rint(1.25 * w * np.sin(2 * np.pi * f / F + k * 1.7)).astype(int)
    framesS = make_frames(Sl, DS, F) if Rs else None
    def crop(L):
        rows = np.nonzero(L[..., 3].any(1))[0]; a, b = int(rows.min()), int(rows.max()) + 1; return L[a:b], a
    # WebP je najviše 16383 piksela širok: dulji sloj ide u atlas u komadima jednake širine, jedan ispod drugoga, a igra ga
    # iz njih slaže natrag (sl.<sloj>p: [x u atlasu, y u atlasu, stupac u sloju, širina])
    Wd = Rd['W'] if Rd else 0; MAXW = 16000; nk = -(-max(W, Ws, Wd) // MAXW); PW = -(-max(W, Ws, Wd) // nk)
    P = Pack(max(PW, NE.shape[1] + Wd + Ws + 3)); top_c = np.median(NB[0], 0).astype(int)
    meta = dict(h=H, y0=C['y0'], F=F, sl={}, top='#%02x%02x%02x' % tuple(top_c), nebo_petlja=1)
    meta['zivo'] = zivo_podaci(Bl, Cb)
    r = P.add(NE); meta['sl']['n'] = [r[0], r[1], NE.shape[1], NE.shape[0], -C.get('nebo_iznad', 0)]   # nebo seže i iznad slike (visoki ekrani)
    if Rd: c, a = crop(Dl); r = P.add(c); meta['sl']['d'] = [r[0], r[1], c.shape[1], c.shape[0], a]
    for nm, frs, ms in (('s', framesS, C.get('ms_s', 300)), ('b', framesB, C.get('ms_b', 170))):
        if frs is None: continue
        c, a = crop(frs[0])
        if c.shape[1] > PW:
            kom = []
            for sx in range(0, c.shape[1], PW):
                rr = P.add(c[:, sx:sx + PW]); kom.append([rr[0], rr[1], sx, min(PW, c.shape[1] - sx)])
            r = kom[0][:2]; meta['sl'][nm + 'p'] = kom
        else: r = P.add(c)
        meta['sl'][nm] = [r[0], r[1], c.shape[1], c.shape[0], a]
        ch = []
        for (x, y, w, h) in chunks_of(frs):
            strip = np.concatenate([fr[y:y + h, x:x + w] for fr in frs[1:]], 1)
            rr = P.add(strip); ch.append([x, y, w, h, rr[0], rr[1]])
        meta['an_' + nm] = dict(ms=ms, ch=ch)
    A_ = P.image(); os.makedirs(out, exist_ok=True)
    Image.fromarray(A_, 'RGBA').save(f'{out}/{n}.webp', lossless=True, quality=100, method=6)
    json.dump(meta, open(f'{out}/{n}.json', 'w'), separators=(',', ':'))
    return A_, meta, [Dl, Sl, Bl], grad

if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from pozadina_slojevi_cfg import CFG
    n = sys.argv[1]
    if CFG[n].get('traka'):
        R = traka_runs(n, CFG[n])
        for k in R: vis(f'{n}_{k}', R[k])
        A, meta, prev, grad = export_traka(n, CFG[n], R, OUT)
        print(n, 'atlas', A.shape, 'chunks s', len(meta.get('an_s', {}).get('ch', [])), 'b', len(meta['an_b']['ch']), 'KB', os.path.getsize(f'{OUT}/{n}.webp') // 1024)
        for k, L in zip('dsb', prev):
            if L is None: continue
            bg = np.zeros(L.shape[:2] + (3,), np.float32); bg[:] = (255, 0, 255); a = L[..., 3:4] / 255.
            Image.fromarray((L[..., :3] * a + bg * (1 - a)).astype(np.uint8)).save(os.path.join(PREGLED, f'{n}_sloj_{k}.png'))
        sys.exit()
    R = run(n, CFG[n]); vis(n, R)
    A, meta, prev = export(n, CFG[n], R, OUT)
    print(n, 'atlas', A.shape, 'chunks s', len(meta['an_s']['ch']), 'b', len(meta['an_b']['ch']), 'KB', os.path.getsize(f'{OUT}/{n}.webp') // 1024)
    # pregled: slojevi na magenta podlozi
    rows = []
    for L in prev:
        bg = np.zeros(L.shape[:2] + (3,), np.float32); bg[:] = (255, 0, 255); a = L[..., 3:4] / 255.
        rows.append((L[..., :3] * a + bg * (1 - a)).astype(np.uint8))
    Image.fromarray(np.concatenate(rows, 0)).save(os.path.join(PREGLED, f'{n}_pregled.png'))

