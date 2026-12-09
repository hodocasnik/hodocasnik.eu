"""Parametarski crtač likova po slojevima (prolaz + utor)."""
import math
import numpy as np
from px2 import *
from styles import STYLES
import lica

LEG_T = [22, 12, 2, -10, -20, -10, 8, 20]
LEG_K = [2, 12, 4, 3, 18, 50, 45, 15]
SWAY = [0, 0.5, 1, 0.5, 0, -0.5, -1, -0.5]
SHELL = '#f4ead0'
GOLD = '#e8c547'
EYE_K = '#241a24'
WHITE = '#f6f4ee'

# redoslijed slaganja slojeva (prolaz, utor)
ORDER = [
    ('iza', 'aureola'), ('iza', 'ogrtac'),
    ('daleko', 'koza'), ('daleko', 'donji'), ('daleko', 'obuca'), ('daleko', 'gornji'),
    ('ledja', 'ruksak'), ('ledja', 'kosa'), ('ledja', 'pokrivalo'), ('ledja', 'gornji'),
    ('tijelo', 'koza'), ('tijelo', 'donji'), ('tijelo', 'obuca'), ('tijelo', 'gornji'), ('tijelo', 'prsluk'),
    ('tijelo', 'pregaca'), ('tijelo', 'pojas'), ('tijelo', 'vrat'), ('tijelo', 'ruksak'), ('tijelo', 'ogrtac'),
    ('ruka', 'koza'), ('ruka', 'gornji'), ('ruka', 'ogrtac'), ('ruka', 'pokrivalo'),
    ('glava', 'koza'), ('glava', 'lice'), ('glava', 'brada'), ('glava', 'kosa'), ('glava', 'pokrivalo'),
    ('ispred', 'rekvizit'), ('ispred', 'koza'), ('ispred', 'gornji'), ('ispred', 'ogrtac'), ('ispred', 'pokrivalo'),
    ('ispred', 'u_ruci'), ('ispred', 'ruksak'),
]


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


class R:
    """Crtač za jedan (stil, tijelo, pogled, frame, poza)."""

    def __init__(self, st, sex, view='front', frame=0, pose='slobodno', spec=None):
        st = st.variant(sex)
        self.spec = spec or {}
        CV.set(st.W, st.H)
        self.st, self.sex, self.f = st, sex, sex == 'f'
        self.side = view == 'side'
        self.fr = frame
        self.pose = pose
        self.parts = []
        self.sw = SWAY[frame] if self.side else 0
        if self.side:
            self._side_geo()
        else:
            self._front_geo()

    # ------------------------------------------------------------------ util
    def add(self, m, col, pas, slot, **kw):
        if pas == 'ruka' and self.side and self.spec.get('arm') == 'up':
            pas = 'ispred'
        kw.setdefault('sh', 'l' if self.side else 'r')
        big = kw.pop('big', False)
        if big:
            kw.setdefault('k', self.st.k)
            if self.st.hl:
                kw.setdefault('hl', 'r' if self.side else 'l')
            if getattr(self.st, 'deep', False):
                kw.setdefault('deep', True)
        self.parts.append(Part(m, col, pas=pas, slot=slot, **kw))

    def px(self, lst, col, pas, slot):
        self.add(pts(lst), col, pas, slot, ol=False, sh=None)

    # ------------------------------------------------------------- geometrija
    def _front_geo(self):
        st, s = self.st, self.sex
        cx = st.cx
        self.cx = cx
        self.hx, self.hy, self.rx, self.ry = cx, st.hy, st.rx, st.ry
        self.shw, self.whw, self.hhw = st.shw[s], st.whw[s], st.hhw[s]
        ax = cx - (self.shw + st.upper_w * 0.5 - 1.0)
        self.arm = dict(sh=(ax, st.arm_y), el=(ax - 0.4, st.elbow_y), wr=(ax - 0.3, st.wrist_y))
        self.arm['hd'] = (ax - 0.3, st.wrist_y + st.hand_r * 0.75)
        self.arm_r = self.arm   # desna ruka (prije zrcaljenja) uvijek visi
        if self.spec.get('arm') == 'up':
            # mahanje sprijeda: ruka podignuta u stranu, šaka pokraj glave (dvije sličice)
            A, B = math.radians(125), math.radians(145 if not self.spec.get('w') else 178)
            up, fo = st.elbow_y - st.arm_y, st.wrist_y - st.elbow_y
            sh = (ax, st.arm_y)
            el = (sh[0] - up * math.sin(A), sh[1] + up * math.cos(A))
            wr = (el[0] - fo * math.sin(B), el[1] + fo * math.cos(B))
            hd = (wr[0] - st.hand_r * 0.75 * math.sin(B), wr[1] + st.hand_r * 0.75 * math.cos(B))
            self.arm = dict(sh=sh, el=el, wr=wr, hd=hd)
        hdx = st.hdx[s]
        self.leg = dict(hip=(cx - hdx, st.crotch_y), knee=(cx - hdx - 0.15, st.knee_y), ank=(cx - hdx - 0.3, st.ankle_y))
        self.ground = st.ankle_y + st.foot_h
        self.U = (CV.PCX - self.hx) / self.rx
        self.V = (CV.PCY - self.hy) / self.ry

    def leg_pose(self, i):
        st = self.st
        t, k = math.radians(LEG_T[i]), math.radians(LEG_K[i])
        th, sh = st.knee_y - st.crotch_y, st.ankle_y - st.knee_y
        hip = (0.0, 0.0)
        knee = (th * math.sin(t), th * math.cos(t))
        ank = (knee[0] + sh * math.sin(t - k), knee[1] + sh * math.cos(t - k))
        return hip, knee, ank

    def leg_angles(self, t_deg, k_deg):
        st = self.st
        t, k = math.radians(t_deg), math.radians(k_deg)
        th, sh = st.knee_y - st.crotch_y, st.ankle_y - st.knee_y
        knee = (th * math.sin(t), th * math.cos(t))
        ank = (knee[0] + sh * math.sin(t - k), knee[1] + sh * math.cos(t - k))
        return (0.0, 0.0), knee, ank

    def _side_geo(self):
        st, s = self.st, self.sex
        ni, fi = self.fr, (self.fr + 4) % 8
        kind = self.spec.get('kind')
        if kind == 'stand':
            self.nl, self.fl = self.leg_angles(3, 2), self.leg_angles(-3, 2)
        elif kind == 'seat':
            self.nl, self.fl = self.leg_angles(84, 86), self.leg_angles(78, 82)
        else:
            self.nl, self.fl = self.leg_pose(ni), self.leg_pose(fi)
        low = max(self.nl[2][1], self.fl[2][1]) + st.foot_h
        self.ground = st.ankle_y + st.foot_h
        self.HX = st.side_hx
        self.HY = int(round(self.ground - low))
        self.BX = CV.PCX - self.HX
        self.BY = CV.PCY - self.HY
        self.shw, self.whw, self.hhw = st.shw[s], st.whw[s], st.hhw[s]
        self.ys = st.sh_y - st.crotch_y
        self.yw = st.waist_y - st.crotch_y
        self.yh = st.hip_y - st.crotch_y
        self.Dsh, self.Dw, self.Dh = self.shw * 1.15, self.whw * 1.25, self.hhw * 1.15
        self.hcx, self.hcy = st.head_dx, st.hy - st.crotch_y
        self.rxs, self.ry = st.rx * st.side_rx, st.ry
        self.rx = st.rx
        self.Us = (self.BX - self.hcx) / self.rxs
        self.Vs = (self.BY - self.hcy) / self.ry
        n_sw = -0.85 * LEG_T[ni]
        f_sw = -0.85 * LEG_T[fi]
        if kind in ('stand', 'seat'):
            n_sw, f_sw = 4, -4
        arm = self.spec.get('arm')
        if arm == 'up':
            self.narm = self.arm_pose(80, 40) if not self.spec.get('w') else self.arm_pose(72, 66)   # šaka ispred, ispod brade
        elif arm == 'fwd':
            self.narm = self.arm_pose(62, 18)
        elif self.pose == 'stap':
            self.narm = self.arm_pose(10 + 0.3 * n_sw, 50)
        elif self.pose == 'knjiga':
            self.narm = self.arm_pose(5 + 0.2 * n_sw, 70)
        else:
            self.narm = self.arm_pose(n_sw, 10 + max(0, n_sw) * 0.8)
        self.farm = self.arm_pose(f_sw, 10 + max(0, f_sw) * 0.8) if arm != 'fwd' else self.arm_pose(56, 18)
        self.GB = self.ground - 0.4 - self.HY

    def arm_pose(self, alpha, beta):
        st = self.st
        a, b = math.radians(alpha), math.radians(alpha + beta)
        up, fo = st.elbow_y - st.arm_y, st.wrist_y - st.elbow_y
        sh = (0.05 * self.Dsh, st.arm_y - st.crotch_y)
        el = (sh[0] + up * math.sin(a), sh[1] + up * math.cos(a))
        wr = (el[0] + fo * math.sin(b), el[1] + fo * math.cos(b))
        hd = (wr[0] + st.hand_r * 0.6 * math.sin(b), wr[1] + st.hand_r * 0.6 * math.cos(b))
        return dict(sh=sh, el=el, wr=wr, hd=hd, b=b)

    # side helpers (koordinate tijela -> platno)
    def P(self, pl):
        return poly([(self.HX + x, self.HY + y) for x, y in pl])

    def T(self, p0, p1, w0, w1=None):
        return taper((self.HX + p0[0], self.HY + p0[1]), (self.HX + p1[0], self.HY + p1[1]), w0, w0 if w1 is None else w1)

    def D(self, x, y, r):
        return disc(self.HX + x, self.HY + y, r)

    def E(self, x, y, rx, ry):
        return ell(self.HX + x, self.HY + y, rx, ry)

    # ------------------------------------------------------------ oblici tijela
    def head_mask(self):
        st = self.st
        if not self.side:
            up = ell(self.hx, self.hy, self.rx, self.ry) & (CV.PCY <= self.hy)
            lo = ell(self.hx, self.hy, self.rx * st.jaw, self.ry * st.chin) & (CV.PCY > self.hy)
            return up | lo
        hc, vc, rx, ry = self.hcx, self.hcy, self.rxs, self.ry
        m = self.E(hc, vc, rx, ry)
        m |= self.P([(hc - 0.1 * rx, vc + 0.3 * ry), (hc + 0.97 * rx, vc + 0.3 * ry), (hc + 0.95 * rx, vc + 0.75 * ry * st.chin),
                     (hc + 0.5 * rx, vc + 0.98 * ry * st.chin), (hc - 0.1 * rx, vc + 0.92 * ry)])
        return m

    def torso_f(self, hem, flare=0.0, wide=0.0):
        st, cx = self.st, self.cx
        sh = st.sh_y
        shw, whw, hhw = self.shw + wide, self.whw + wide * 0.7, self.hhw + wide * 0.7
        anch = [(sh - 1.0, st.nhw + 1.2), (sh - 0.6, shw - 1.8), (sh + 1.6, shw), (sh + (st.waist_y - sh) * 0.35, shw - 0.4),
                (st.waist_y, whw), (st.hip_y, hhw)]
        if hem > st.hip_y:
            anch.append((hem, hhw + flare))
        L = []
        for i, (y, w) in enumerate(anch):
            if y <= hem:
                L.append((cx - w, y))
            else:
                y0, w0 = anch[i - 1]
                t = (hem - y0) / (y - y0)
                L.append((cx - (w0 + (w - w0) * t), hem))
                break
        Rr = [(2 * cx - x, y) for x, y in reversed(L)]
        return poly(L + Rr)

    def torso_s(self, hem=None, wide=0.0):
        st = self.st
        ys, yw, yh = self.ys, self.yw, self.yh
        Ds, Dw, Dh = self.Dsh + wide, self.Dw + wide, self.Dh + wide
        bust = (0.12 * self.shw + 0.6) if self.f else 0
        pl = [(-0.45 * Ds, ys - 0.6), (0.22 * Ds, ys - 0.6), (0.45 * Ds, ys + 1.4),
              (0.47 * Ds + bust, ys + (yw - ys) * 0.33), (0.45 * Ds + bust * 0.3, ys + (yw - ys) * 0.6),
              (0.43 * Dw, yw), (0.45 * Dh, yh + 0.5), (0.45 * Dh, 0.8),
              (-0.55 * Dh - (0.4 if self.f else 0), 0.8), (-0.55 * Dh - (0.4 if self.f else 0), yh), (-0.5 * Dw, yw),
              (-0.56 * Ds, ys + (yw - ys) * 0.45), (-0.56 * Ds, ys + 1.5)]
        m = self.P(pl)
        if hem is not None:
            m &= (self.BY < hem)
        return m

    def arm_f_mask(self, w_add=0.0, frac=(0.0, 1.0), side='L', flare=0.0):
        st, a = self.st, (self.arm if side == 'L' else self.arm_r)
        pts_ = [a['sh'], a['el'], a['wr']]
        m = M()
        segs = [(a['sh'], a['el'], st.upper_w + w_add, st.upper_w * 0.96 + w_add, 0.0, 0.5),
                (a['el'], a['wr'], st.fore_w + w_add, st.fore_w * 0.92 + w_add + flare, 0.5, 1.0)]
        for p0, p1, w0, w1, t0, t1 in segs:
            a0, a1 = max(frac[0], t0), min(frac[1], t1)
            if a1 <= a0:
                continue
            u0, u1 = (a0 - t0) / (t1 - t0), (a1 - t0) / (t1 - t0)
            m |= taper(lerp(p0, p1, u0), lerp(p0, p1, u1), w0 + (w1 - w0) * u0, w0 + (w1 - w0) * u1)
        return m if side == 'L' else mirror(m)

    def arm_s_mask(self, ap, w_add=0.0, frac=(0.0, 1.0), flare=0.0):
        st = self.st
        m = M()
        segs = [(ap['sh'], ap['el'], st.upper_w + w_add, st.upper_w * 0.96 + w_add, 0.0, 0.5),
                (ap['el'], ap['wr'], st.fore_w + w_add, st.fore_w * 0.92 + w_add + flare, 0.5, 1.0)]
        for p0, p1, w0, w1, t0, t1 in segs:
            a0, a1 = max(frac[0], t0), min(frac[1], t1)
            if a1 <= a0:
                continue
            u0, u1 = (a0 - t0) / (t1 - t0), (a1 - t0) / (t1 - t0)
            m |= self.T(lerp(p0, p1, u0), lerp(p0, p1, u1), w0 + (w1 - w0) * u0, w0 + (w1 - w0) * u1)
        return m

    def leg_f_mask(self, frac=(0.0, 1.0), w_add=0.0, flare=0.0):
        st, l = self.st, self.leg
        m = M()
        segs = [(l['hip'], l['knee'], st.thigh_w + w_add, st.knee_w + w_add, 0.0, 0.5),
                (l['knee'], l['ank'], st.knee_w + w_add, st.ankle_w + w_add + flare, 0.5, 1.0)]
        for p0, p1, w0, w1, t0, t1 in segs:
            a0, a1 = max(frac[0], t0), min(frac[1], t1)
            if a1 <= a0:
                continue
            u0, u1 = (a0 - t0) / (t1 - t0), (a1 - t0) / (t1 - t0)
            m |= taper(lerp(p0, p1, u0), lerp(p0, p1, u1), w0 + (w1 - w0) * u0, w0 + (w1 - w0) * u1)
        return sym(m)

    def leg_s_mask(self, leg, frac=(0.0, 1.0), w_add=0.0, flare=0.0):
        st = self.st
        hip, knee, ank = leg
        m = M()
        segs = [(hip, knee, st.thigh_w + w_add, st.knee_w + w_add, 0.0, 0.5),
                (knee, ank, st.knee_w + w_add, st.ankle_w + w_add + flare, 0.5, 1.0)]
        for p0, p1, w0, w1, t0, t1 in segs:
            a0, a1 = max(frac[0], t0), min(frac[1], t1)
            if a1 <= a0:
                continue
            u0, u1 = (a0 - t0) / (t1 - t0), (a1 - t0) / (t1 - t0)
            m |= self.T(lerp(p0, p1, u0), lerp(p0, p1, u1), w0 + (w1 - w0) * u0, w0 + (w1 - w0) * u1)
        return m

    def pelvis_f(self, low=0.8):
        st, cx = self.st, self.cx
        hdx = st.hdx[self.sex]
        return poly([(cx - self.whw + 0.4, st.waist_y - 0.6), (cx + self.whw - 0.4, st.waist_y - 0.6), (cx + self.hhw, st.hip_y),
                     (cx + hdx + st.thigh_w * 0.5, st.crotch_y + low), (cx - hdx - st.thigh_w * 0.5, st.crotch_y + low), (cx - self.hhw, st.hip_y)])

    def pelvis_s(self):
        return self.P([(-0.52 * self.Dh - (0.5 if self.f else 0), self.yw - 0.5), (0.42 * self.Dw, self.yw - 0.5),
                       (0.45 * self.Dh, self.yh + 0.5), (0.4 * self.Dh, 2.5), (-0.5 * self.Dh - (0.4 if self.f else 0), 2.5)])

    def skirt_s(self, hem, top=None, extra=0.0):
        """Suknja/halja koja prati noge (bočno). Vraća (maska, x prednjeg ruba na dnu).
        Kad lik sjedi, hem je duljina niz nogu od kuka: odjeća leži preko bedara i pada niz potkoljenice."""
        st = self.st
        top = self.yw - 0.5 if top is None else top
        nh, nk, na = self.nl
        fh, fk, fa = self.fl
        if self.spec.get('kind') == 'seat':
            return self._skirt_seat(hem, top, extra)
        xs = [nk[0], na[0], fk[0], fa[0]]
        kx = [nk[0], fk[0]]
        sc = st.thigh_w / 5.8
        front = max(max(xs) + 2.2 * sc, 0.6 * self.Dh) + extra
        back = min(min(xs) - 2.2 * sc, -0.72 * self.Dh) - extra
        kf = max(max(kx) + 2.6 * sc, 0.55 * self.Dh)
        kb = min(min(kx) - 2.6 * sc, -0.66 * self.Dh)
        ky = min(nk[1], fk[1])
        tf, tb = 0.43 * self.Dw, -0.52 * self.Dw - (0.5 if self.f else 0)
        if hem <= ky + 1:
            t = (hem - top) / (ky - top)
            fr_ = tf + (kf - tf) * t
            bk_ = tb + (kb - tb) * t
            return self.P([(tb, top), (tf, top), (fr_ + 0.8 * sc + extra, hem), (bk_ - 0.8 * sc - extra, hem)]), fr_ + extra
        return self.P([(tb, top), (tf, top), (kf, ky), (front, hem), (back, hem), (kb, ky)]), front

    def _skirt_seat(self, hem, top, extra):
        st = self.st
        nh, nk, na = self.nl
        fh, fk, fa = self.fl
        sc = st.thigh_w / 5.8
        th = st.knee_y - st.crotch_y
        kx, ky = max(nk[0], fk[0]), min(nk[1], fk[1])
        tw = st.thigh_w * 0.5 + 0.8 * sc
        tf, tb = 0.43 * self.Dw, -0.52 * self.Dw - (0.5 if self.f else 0)
        seat = -0.55 * self.Dh - (0.4 if self.f else 0) - extra
        if hem <= th + 1:
            u = max(0.0, hem) / th
            ex = max(0.5 * self.Dh, kx * u) + 1.0 * sc + extra
            ey = ky * u
            pl = [(tb, top), (tf, top), (0.47 * self.Dh, -tw), (ex, ey - tw), (ex + 0.6 * sc, ey), (ex, ey + tw), (seat + 1.0, tw), (seat, 0.0)]
            return self.P(pl), ex
        shin = math.hypot(na[0] - nk[0], na[1] - nk[1]) or 1.0
        u = min(1.0, (hem - th) / shin)
        hxp, hyp = nk[0] + (na[0] - nk[0]) * u, nk[1] + (na[1] - nk[1]) * u
        front = max(kx, hxp) + 2.4 * sc + extra
        back = min(nk[0], fk[0], hxp) - 2.2 * sc - extra
        pl = [(tb, top), (tf, top), (0.47 * self.Dh, -tw), (kx + 0.5 * sc, ky - tw), (kx + 2.6 * sc, ky + 0.5), (front, hyp),
              (back, hyp), (back + 0.5 * sc, ky + tw + 0.5), (seat + 1.0, tw), (seat, 0.0)]
        return self.P(pl), front

    def sjed(self, pl):
        """Kad lik sjedi, ogrtač ne visi ispod sjedala: donji dio se skrati na visinu bedara."""
        if self.spec.get('kind') != 'seat':
            return pl
        tw = self.st.thigh_w * 0.5
        return [(x - (0.4 * y if y > tw else 0.0), min(y, tw)) for x, y in pl]

    # =================================================================== KOŽA
    def r_koza(self, skin, under='#d9d4c8'):
        st, S = self.st, hx(skin)
        self._koza = S
        SD = dark(S, 0.84)
        if not self.side:
            # noge
            legs = self.leg_f_mask()
            self.add(legs & (CV.PCY > st.crotch_y + (st.knee_y - st.crotch_y) * 0.55), S, 'tijelo', 'koza')
            feet = sym(ell(self.leg['ank'][0], st.ankle_y + st.foot_h * 0.45, st.ankle_w * 0.62 + 0.4, st.foot_h * 0.62))
            self.add(feet, S, 'tijelo', 'koza')
            # donje rublje (neutralno)
            self.add(self.pelvis_f() | self.leg_f_mask(frac=(0, 0.28)), under, 'tijelo', 'koza')
            # vrat
            neck = rect(self.cx - st.nhw, self.hy + self.ry * 0.45, self.cx + st.nhw - 1, st.sh_y + 1.5)
            self.add(neck, SD, 'tijelo', 'koza', sh=None)
            self.det_koza_f(S, neck)
            self.add(self.torso_f(st.waist_y + 1), under, 'tijelo', 'koza', big=True,
                     extra=[(CV.PCY < st.sh_y + 2.2 * (st.rx / 6.3) ** 0.5, S)])
            # ruke
            for sd in ('L', 'R'):
                self.add(self.arm_f_mask(side=sd), S, 'ruka', 'koza')
                hold = (sd == 'L' and self.pose == 'stap')
                x, y = (self.arm if sd == 'L' else self.arm_r)['hd']
                if hold:
                    hm = ell(x - 0.5, y - st.hand_r * 0.3, st.hand_r * 1.1, st.hand_r * 1.0)
                    self.add(hm, S, 'ispred', 'koza')
                else:
                    hm = ell(x, y, st.hand_r * 0.95, st.hand_r * 1.12)
                    self.add(hm if sd == 'L' else mirror(hm), S, 'ruka', 'koza')
                    if CV.detalji and not (sd == 'L' and self.spec.get('arm') == 'up'):   # prsti
                        r_ = st.hand_r
                        pr = (taper((x - r_ * 0.28, y + r_ * 0.2), (x - r_ * 0.3, y + r_ * 0.95), 0.4, 0.35) |
                              taper((x + r_ * 0.22, y + r_ * 0.25), (x + r_ * 0.2, y + r_ * 1.0), 0.4, 0.35)) & erode(hm)
                        self.add(pr if sd == 'L' else mirror(pr), dark(S, 0.8), 'ruka', 'koza', ol=False, sh=None)
            # glava
            head = self.head_mask()
            e1, e2, edy = st.ear
            ears = sym(ell(self.hx - self.rx + 0.3, self.hy + edy, e1, e2))
            self.add(head | ears, S, 'glava', 'koza', k=1 if st.key == 'C' else 2)
            self.face_skin(S)
        else:
            nh, nk, na = self.nl
            fh, fk, fa = self.fl
            for leg, pas in ((self.fl, 'daleko'), (self.nl, 'tijelo')):
                col = far(S) if pas == 'daleko' else S
                hip, knee, ank = leg
                self.add(self.leg_s_mask(leg, frac=(0.35, 1.0)), col, pas, 'koza')
                ax_, ay_ = ank
                fw = st.ankle_w
                foot = self.P([(ax_ - fw * 0.5, ay_ - 0.8), (ax_ + fw * 0.4, ay_ - 0.8), (ax_ + fw * 1.15, ay_ + st.foot_h * 0.45),
                               (ax_ + fw * 1.15, ay_ + st.foot_h - 0.6), (ax_ - fw * 0.6, ay_ + st.foot_h - 0.6)])
                self.add(foot, col, pas, 'koza')
                if pas == 'tijelo':
                    self.add(self.pelvis_s() | self.leg_s_mask(leg, frac=(0, 0.25)), under, 'tijelo', 'koza')
            self.add(self.leg_s_mask(self.fl, frac=(0, 0.25)), far(under), 'daleko', 'koza')
            # ruke
            self.add(self.arm_s_mask(self.farm), far(S), 'daleko', 'koza')
            self.add(self.D(*self.farm['hd'], st.hand_r * 0.95), far(S), 'daleko', 'koza')
            self.add(self.arm_s_mask(self.narm), S, 'ruka', 'koza')
            hx_, hy_ = self.narm['hd']
            if self.pose in ('stap', 'knjiga'):
                self.add(self.D(hx_, hy_, st.hand_r * 1.02), S, 'ispred', 'koza')
            else:
                hm = self.D(hx_, hy_, st.hand_r * 0.95)
                self.add(hm, S, 'ruka', 'koza')
                if CV.detalji and self.spec.get('arm') != 'up':   # prsti
                    r_ = st.hand_r
                    pr = (self.T((hx_ + r_ * 0.1, hy_ + r_ * 0.15), (hx_ + r_ * 0.35, hy_ + r_ * 0.85), 0.4, 0.35) |
                          self.T((hx_ - r_ * 0.35, hy_ + r_ * 0.25), (hx_ - r_ * 0.25, hy_ + r_ * 0.85), 0.4, 0.35)) & erode(hm)
                    self.add(pr, dark(S, 0.8), 'ruka', 'koza', ol=False, sh=None)
            # vrat, trup
            neck = self.P([(-st.nhw * 0.7, self.hcy + self.ry * 0.3), (st.nhw * 1.0, self.hcy + self.ry * 0.3),
                           (st.nhw * 1.0, self.ys + 1.5), (-st.nhw * 0.7, self.ys + 1.5)])
            self.add(neck, SD, 'tijelo', 'koza', sh=None)
            self.det_koza_s(S, neck)
            self.add(self.torso_s(hem=self.yw + 1), under, 'tijelo', 'koza', big=True)
            self.add(self.head_mask(), S, 'glava', 'koza', k=1 if st.key == 'C' else 2)
            self.face_skin(S)

    # ------------------------------------------------------------------ LICE
    def face_anchor_f(self):
        return int(math.floor(self.hx)), int(math.floor(self.hy))

    def face_skin(self, S):
        """Nos, usta, rumenilo, uho (ovisi o boji kože)."""
        if self.st.key in ('D', 'A', 'S'):
            return lica.koza(self, S)
        st = self.st
        k = st.key
        W = st.W
        mouth = q(mix(S, (150, 55, 65), 0.5 if self.f else 0.35))
        shade = dark(S, 0.86)
        blush = q(mix(S, (235, 120, 130), 0.38))
        G = 'glava'
        if not self.side:
            def mir(lst):
                return lst + [(W - 1 - x, y) for x, y in lst]
            if k == 'C':
                self.px([(24, 17)], shade, G, 'koza')
                self.px([(23, 19), (24, 19)], mouth, G, 'koza')
                if self.f:
                    self.px(mir([(20, 17)]), blush, G, 'koza')
            elif k == 'B':
                self.px([(32, 17), (32, 18)], shade, G, 'koza')
                self.px([(31, 19)], dark(S, 0.8), G, 'koza')
                self.px([(30, 21), (31, 21), (32, 21), (33, 21)], mouth, G, 'koza')
                self.px([(31, 22), (32, 22)], q(mix(S, mouth, 0.35)), G, 'koza')
                if self.f:
                    self.px(mir([(27, 19), (28, 19)]), blush, G, 'koza')
                # sjena brade/čeljusti
                self.px([(31, 24), (32, 24), (33, 24)], shade, G, 'koza')
            elif k == 'D':
                self.px([(32, 24), (32, 25)], shade, G, 'koza')
                self.px([(31, 26)], dark(S, 0.8), G, 'koza')
                self.px([(30, 26), (31, 27), (32, 27), (33, 26)], mouth, G, 'koza')
                if self.f:
                    self.px(mir([(24, 25), (25, 25), (26, 25)]), blush, G, 'koza')
            else:  # A
                self.px([(32, 38)], shade, G, 'koza')
                self.px([(30, 40), (31, 41), (32, 41), (33, 40)], mouth, G, 'koza')
                self.px(mir([(19, 39), (20, 39), (21, 39)]), blush, G, 'koza')
                # uho detalj
                self.px(mir([(16, 33), (16, 34)]), shade, G, 'koza')
        else:
            ix = int(math.floor(self.HX + self.hcx))
            iy = int(math.floor(self.HY + self.hcy))
            if k == 'C':
                self.px([(ix + 6, iy + 1)], S, G, 'koza')
                self.px([(ix + 4, iy + 5)], mouth, G, 'koza')
                self.px([(ix - 1, iy), (ix, iy), (ix - 1, iy + 1)], shade, G, 'koza')
                self.px([(ix, iy + 1)], dark(S, 0.7), G, 'koza')
                if self.f:
                    self.px([(ix + 2, iy + 3)], blush, G, 'koza')
            elif k == 'B':
                self.px([(ix + 6, iy + 1), (ix + 6, iy + 2)], S, G, 'koza')
                self.px([(ix + 5, iy + 3)], shade, G, 'koza')
                self.px([(ix + 4, iy + 5), (ix + 5, iy + 5)], mouth, G, 'koza')
                self.px([(ix - 1, iy), (ix, iy), (ix - 1, iy + 1), (ix, iy + 2), (ix - 1, iy + 2)], shade, G, 'koza')
                self.px([(ix, iy + 1)], dark(S, 0.7), G, 'koza')
                if self.f:
                    self.px([(ix + 2, iy + 3), (ix + 3, iy + 3)], blush, G, 'koza')
            elif k == 'D':
                self.px([(ix + 9, iy + 5), (ix + 9, iy + 6)], S, G, 'koza')
                self.px([(ix + 8, iy + 7)], shade, G, 'koza')
                self.px([(ix + 6, iy + 8), (ix + 7, iy + 8)], mouth, G, 'koza')
                self.px([(ix - 2, iy + 1), (ix - 1, iy + 1), (ix - 2, iy + 2), (ix - 2, iy + 3), (ix - 1, iy + 3)], shade, G, 'koza')
                self.px([(ix - 1, iy + 2)], dark(S, 0.72), G, 'koza')
                if self.f:
                    self.px([(ix + 3, iy + 6), (ix + 4, iy + 6)], blush, G, 'koza')
            else:
                self.px([(ix + 13, iy + 6)], S, G, 'koza')
                self.px([(ix + 10, iy + 10), (ix + 11, iy + 10), (ix + 11, iy + 9)], mouth, G, 'koza')
                self.px([(ix + 6, iy + 8), (ix + 7, iy + 8), (ix + 8, iy + 8)], blush, G, 'koza')
                self.px([(ix - 2, iy + 2), (ix - 1, iy + 2), (ix - 2, iy + 3), (ix - 2, iy + 4), (ix - 1, iy + 5)], shade, G, 'koza')
                self.px([(ix - 1, iy + 3), (ix - 1, iy + 4)], dark(S, 0.72), G, 'koza')

    def r_lice(self, oci='#5a3a22', obrve='#3a2418'):
        """Oči i obrve."""
        if self.st.key in ('D', 'A', 'S'):
            return lica.lice(self, oci, obrve)
        st, k, W = self.st, self.st.key, self.st.W
        I = hx(oci)
        ID, IL = dark(I, 0.6), light(I, 0.35)
        BR = dark(hx(obrve), 0.85)
        G = 'glava'
        if not self.side:
            def mir(lst):
                return lst + [(W - 1 - x, y) for x, y in lst]
            if k == 'C':
                self.px(mir([(20, 14), (21, 14)]), EYE_K, G, 'lice')
                self.px(mir([(20, 15)]), WHITE, G, 'lice')
                self.px(mir([(21, 15)]), I, G, 'lice')
                if self.f:
                    self.px(mir([(19, 14)]), EYE_K, G, 'lice')
                self.px(mir([(20, 12), (21, 12)] + ([(19, 12)] if not self.f else [])), BR, G, 'lice')
            elif k == 'B':
                self.px(mir([(27, 15), (28, 15), (29, 15)]), EYE_K, G, 'lice')
                self.px(mir([(27, 16), (29, 16)]), WHITE, G, 'lice')
                self.px(mir([(28, 16)]), I, G, 'lice')
                if self.f:
                    self.px(mir([(26, 15), (26, 14)]), EYE_K, G, 'lice')
                brow = [(27, 13), (28, 13), (29, 13)] + ([(26, 13), (28, 12)] if not self.f else [(27, 12), (28, 12)])
                self.px(mir(brow if not self.f else [(26, 13), (27, 12), (28, 12), (29, 12)]), BR, G, 'lice')
            elif k == 'D':
                x0, y0 = 25, 18
                K = [(1, 0), (2, 0), (0, 1), (3, 1), (0, 2), (3, 2), (0, 3), (3, 3), (0, 4), (3, 4), (1, 5), (2, 5)]
                self.px(mir([(x0 + a, y0 + b) for a, b in K]), EYE_K, G, 'lice')
                self.px(mir([(x0 + 1, y0 + 1), (x0 + 2, y0 + 1), (x0 + 2, y0 + 2)]), ID, G, 'lice')
                self.px(mir([(x0 + 1, y0 + 2)]), WHITE, G, 'lice')
                self.px(mir([(x0 + 1, y0 + 3), (x0 + 2, y0 + 3), (x0 + 1, y0 + 4)]), I, G, 'lice')
                self.px(mir([(x0 + 2, y0 + 4)]), IL, G, 'lice')
                if self.f:
                    self.px(mir([(x0 - 1, y0 + 1), (x0 - 1, y0), (x0, y0)]), EYE_K, G, 'lice')
                    self.px(mir([(24, 17), (25, 16), (26, 16), (27, 16)]), BR, G, 'lice')
                else:
                    self.px(mir([(24, 17), (25, 16), (26, 16), (27, 16), (28, 16), (25, 15), (26, 15), (27, 15)]), BR, G, 'lice')
            else:
                # velike oči 4x7
                x0, y0 = 22, 31
                K = [(1, 0), (2, 0), (0, 1), (3, 1), (0, 2), (3, 2), (0, 3), (3, 3), (0, 4), (3, 4), (0, 5), (3, 5), (1, 6), (2, 6)]
                self.px(mir([(x0 + a, y0 + b) for a, b in K]), EYE_K, G, 'lice')
                self.px(mir([(x0 + 1, y0 + 1), (x0 + 2, y0 + 1), (x0 + 2, y0 + 2), (x0 + 1, y0 + 3), (x0 + 2, y0 + 3)]), ID, G, 'lice')
                self.px(mir([(x0 + 1, y0 + 2)]), WHITE, G, 'lice')
                self.px(mir([(x0 + 1, y0 + 4), (x0 + 2, y0 + 4), (x0 + 1, y0 + 5)]), I, G, 'lice')
                self.px(mir([(x0 + 2, y0 + 5)]), IL, G, 'lice')
                if self.f:
                    self.px(mir([(x0 - 1, y0 + 1), (x0 - 1, y0), (x0, y0)]), EYE_K, G, 'lice')
                    self.px(mir([(21, 28), (22, 27), (23, 27), (24, 27)]), BR, G, 'lice')
                else:
                    self.px(mir([(21, 28), (22, 27), (23, 27), (24, 27), (25, 27), (22, 28), (23, 28), (24, 28)]), BR, G, 'lice')
        else:
            ix = int(math.floor(self.HX + self.hcx))
            iy = int(math.floor(self.HY + self.hcy))
            if k == 'C':
                self.px([(ix + 3, iy - 1)], EYE_K, G, 'lice')
                self.px([(ix + 3, iy)], I, G, 'lice')
                self.px([(ix + 4, iy)], WHITE, G, 'lice')
                if self.f:
                    self.px([(ix + 4, iy - 1)], EYE_K, G, 'lice')
                self.px([(ix + 3, iy - 3), (ix + 4, iy - 3)], BR, G, 'lice')
            elif k == 'B':
                self.px([(ix + 3, iy - 1), (ix + 4, iy - 1)], EYE_K, G, 'lice')
                self.px([(ix + 3, iy)], I, G, 'lice')
                self.px([(ix + 4, iy)], WHITE, G, 'lice')
                if self.f:
                    self.px([(ix + 5, iy - 1), (ix + 5, iy - 2)], EYE_K, G, 'lice')
                self.px([(ix + 2, iy - 3), (ix + 3, iy - 3), (ix + 4, iy - 3)] + ([(ix + 5, iy - 3)] if not self.f else [(ix + 4, iy - 4)]), BR, G, 'lice')
            elif k == 'D':
                x0, y0 = ix + 4, iy - 1
                self.px([(x0, y0), (x0 + 1, y0), (x0 + 2, y0 + 1), (x0 + 2, y0 + 2), (x0 + 2, y0 + 3), (x0 + 2, y0 + 4),
                         (x0, y0 + 5), (x0 + 1, y0 + 5)], EYE_K, G, 'lice')
                self.px([(x0, y0 + 1), (x0 + 1, y0 + 1), (x0 + 1, y0 + 2)], ID, G, 'lice')
                self.px([(x0, y0 + 2)], WHITE, G, 'lice')
                self.px([(x0, y0 + 3), (x0 + 1, y0 + 3), (x0, y0 + 4)], I, G, 'lice')
                self.px([(x0 + 1, y0 + 4)], IL, G, 'lice')
                if self.f:
                    self.px([(x0 + 2, y0), (x0 + 3, y0 - 1)], EYE_K, G, 'lice')
                    self.px([(x0 - 1, y0 - 2), (x0, y0 - 2), (x0 + 1, y0 - 2), (x0 + 2, y0 - 2)], BR, G, 'lice')
                else:
                    self.px([(x0 - 1, y0 - 2), (x0, y0 - 2), (x0 + 1, y0 - 2), (x0 + 2, y0 - 2), (x0, y0 - 3), (x0 + 1, y0 - 3)], BR, G, 'lice')
            else:
                x0, y0 = ix + 8, iy - 1
                self.px([(x0, y0), (x0 + 1, y0), (x0 + 2, y0 + 1), (x0 + 2, y0 + 2), (x0 + 2, y0 + 3), (x0 + 2, y0 + 4), (x0 + 2, y0 + 5),
                         (x0, y0 + 6), (x0 + 1, y0 + 6)], EYE_K, G, 'lice')
                self.px([(x0, y0 + 1), (x0 + 1, y0 + 1), (x0 + 1, y0 + 2), (x0, y0 + 3), (x0 + 1, y0 + 3)], ID, G, 'lice')
                self.px([(x0, y0 + 2)], WHITE, G, 'lice')
                self.px([(x0, y0 + 4), (x0 + 1, y0 + 4), (x0, y0 + 5)], I, G, 'lice')
                self.px([(x0 + 1, y0 + 5)], IL, G, 'lice')
                if self.f:
                    self.px([(x0 + 2, y0), (x0 + 3, y0 - 1)], EYE_K, G, 'lice')
                    self.px([(x0 - 1, y0 - 3), (x0, y0 - 4), (x0 + 1, y0 - 4), (x0 + 2, y0 - 4)], BR, G, 'lice')
                else:
                    self.px([(x0 - 1, y0 - 3), (x0, y0 - 3), (x0, y0 - 4), (x0 + 1, y0 - 4), (x0 + 2, y0 - 4), (x0 + 1, y0 - 3), (x0 + 2, y0 - 3)], BR, G, 'lice')
