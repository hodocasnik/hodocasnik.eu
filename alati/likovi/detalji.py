"""Dodatni detalji odjeće, kose, kože i obuće (za stilove D i A, rade i za ostale)."""
import math
import numpy as np
from px2 import *

GRAY = '#c9c9cf'
CORD = '#e3d6b4'


class Detalji:
    # -------------------------------------------------------------- kosa
    def jag(self, m):
        """Šiljasti vrhovi pramenova na donjem rubu kose."""
        if self.st.key in ('C', 'S'):
            return m
        y0 = (self.HY + self.hcy) if self.side else self.hy
        if CV.R > 1:
            # u gušćim stilovima: šiljasti vrhovi (V-zarezi) umjesto izrezanih piksela
            D = max(2, int(round(CV.R * 1.15)))
            tri = 1 - np.abs(((CV.PCX + 0.5) / 3.0) % 1.0 * 2 - 1)
            dub = np.clip((tri - 0.3) / 0.7, 0, 1) * D
            cut = M()
            for k in range(1, D + 1):
                cut |= m & ~ishift(m, 0, -k) & (dub >= k)
            return m & ~(cut & (CV.PCY > y0 - self.ry * 0.35))
        bot = m & ~shift(m, 0, -1)
        cut = bot & (((CV.XX + (CV.YY // 2)) % 3) == 0) & (CV.PCY > y0 - self.ry * 0.35)
        return m & ~cut

    # -------------------------------------------------------------- koža
    def det_koza_f(self, S, neck):
        if self.st.key == 'S':
            return
        st = self.st
        chin = self.hy + self.ry * st.chin
        self.add(neck & (CV.PCY < chin + 1.0), dark(S, 0.76), 'tijelo', 'koza', ol=False, sh=None)
        # palac
        x, y = self.arm['hd']
        r = st.hand_r
        th = pts([(x + r * 0.45, y - r * 0.15)])
        if self.pose != 'stap':
            self.add(th, dark(S, 0.8), 'ruka', 'koza', ol=False, sh=None)
        x, y = self.arm_r['hd']
        self.add(mirror(pts([(x + r * 0.45, y - r * 0.15)])), dark(S, 0.8), 'ruka', 'koza', ol=False, sh=None)
        # prsti na nogama (vidljivi uz sandale)
        ax = self.leg['ank'][0]
        toes = pts([(ax - 1.2, self.ground - 1), (ax + 0.8, self.ground - 1)])
        self.add(sym(toes), dark(S, 0.8), 'tijelo', 'koza', ol=False, sh=None)

    def det_koza_s(self, S, neck):
        if self.st.key == 'S':
            return
        st = self.st
        chin_y = self.HY + self.hcy + self.ry * st.chin * 0.9
        self.add(neck & (CV.PCY < chin_y + 1.0), dark(S, 0.76), 'tijelo', 'koza', ol=False, sh=None)

    # -------------------------------------------------------------- gornji dio
    def det_top_f(self, vrsta, C, C2, body, neck):
        if self.st.key == 'S':
            return
        st, cx, sb = self.st, self.cx, self.sb
        T, G = 'tijelo', 'gornji'
        Cd, Cl = dark(C, 0.78), light(C, 0.4)
        inner = erode(body)
        # sjaj na ramenima
        top = body & ~shift(body, 0, 1) & (np.abs(CV.PCX - cx) > st.nhw + 1.5)
        self.add(shift(top, 0, 1) & inner & ~(CV.PCX > cx + self.shw - 2.5), light(C, 0.16), T, G, ol=False, sh=None)
        # poprsje (žene)
        if self.f and vrsta not in ('jakna',):
            yb = st.sh_y + (st.waist_y - st.sh_y) * 0.45
            for sg in (-1, 1):
                c0 = cx + sg * self.shw * 0.42
                e1 = ell(c0, yb - 1.0 * sb, self.shw * 0.4, 1.5 * sb)
                arc = e1 & ~shift(e1, 0, 1) & (CV.PCY > yb - 1.0 * sb)
                self.add(arc & inner, Cd, T, G, ol=False, sh=None)
        if vrsta in ('majica', 'kosulja', 'kosulja_k', 'hudica', 'tunika', 'bluza'):
            self.add(body & ~shift(body, 0, -1), Cd, T, G, ol=False, sh=None)
        if vrsta == 'majica':
            x, y = int(cx + self.shw * 0.3), int(st.sh_y + 3.5 * sb)
            s = max(1, int(round(sb * 0.8)))
            cr = rect(x, y, x + s - 1, y + 4 * s - 1) | rect(x - s, y + s, x + 2 * s - 1, y + 2 * s - 1)
            self.add(cr & inner, Cl, T, G, ol=False, sh=None)
        if vrsta in ('kosulja', 'kosulja_k'):
            xc = int(math.floor(cx))
            self.add(rect(xc, st.sh_y + 1.5 * sb, xc, st.hip_y - 1.5) & body, Cd, T, G, ol=False, sh=None)
            self.px([(xc - 1, y) for y in np.arange(st.sh_y + 3 * sb, st.hip_y - 1, 2.5 * sb)], light(C, 0.55), T, G)
            if vrsta == 'kosulja':
                pk = rect(cx + self.shw * 0.25, st.sh_y + 3.5 * sb, cx + self.shw * 0.62, st.sh_y + 6.5 * sb)
                self.add(pk & inner, C, T, G, k=1, sh='b', olcol=Cd)
        if vrsta == 'hudica':
            band = body & (CV.PCY > st.hip_y - 0.2)
            self.add(band & ((CV.XX % 2) == 0), dark(C, 0.68), T, G, ol=False, sh=None)
            rim = ell(cx, st.sh_y - 0.6, st.nhw + 1.8 * sb, 2.4 * sb)
            self.add(rim & ~shift(rim, 0, -1) & body, Cd, T, G, ol=False, sh=None)
            ay = st.sh_y + 4 * sb
            self.px([(cx - 1.6 * sb, ay), (cx + 1.6 * sb - 1, ay)], GRAY, T, G)
        if vrsta == 'jakna':
            for xe in (cx - 1.6 * sb - 0.5, cx + 1.6 * sb - 0.5):
                z = rect(xe, st.sh_y + 1, xe, st.hip_y) & body & ((CV.YY % 2) == 0)
                self.add(z, GRAY, T, G, ol=False, sh=None)
            pk = taper((cx + self.shw * 0.3, st.sh_y + 4 * sb), (cx + self.shw * 0.7, st.sh_y + 3 * sb), 0.9, 0.9) & inner
            self.add(pk, GRAY, T, G, ol=False, sh=None)
            self.add(body & (CV.PCY > st.hip_y - 1.0 * sb), Cd, T, G, ol=False, sh=None)
        if vrsta == 'halja':
            col = ell(cx, st.sh_y + 0.6 * sb, st.nhw + 3.6 * sb, 2.6 * sb) & ~neck
            self.add(col & body, C, T, G, k=1, sh='b', olcol=Cd, extra=[(col & ((CV.YY % 3) == 0) & erode(col), dark(C, 0.88))])
            for sg in (-1, 1):
                for fx, y0 in ((0.25, st.knee_y + 2), (0.75, st.knee_y + 5)):
                    f = taper((cx + sg * self.hhw * fx, y0), (cx + sg * self.hhw * (fx + 0.12), st.ankle_y - 2), 0.8, 0.8)
                    self.add(f & inner, Cd, T, G, ol=False, sh=None)
        if vrsta in ('haljina', 'haljina_k'):
            self.add(body & (np.abs(CV.PCY - st.waist_y) < 0.5), Cd, T, G, ol=False, sh=None)
            self.add(dilate(neck) & body & ~neck, Cl, T, G, ol=False, sh=None)
            xc = int(math.floor(cx))
            lace = [(xc - 1 + (int(y) % 2), y) for y in np.arange(st.sh_y + 2.5 * sb, st.waist_y - 1, 1.0)]
            self.px(lace, CORD, T, G)
            for sg in (-1, 1):
                f = taper((cx + sg * self.whw * 0.5, st.waist_y + 2), (cx + sg * self.hhw * 0.9, st.knee_y if vrsta == 'haljina_k' else st.ankle_y - 2), 0.8, 0.8)
                self.add(f & inner, Cd, T, G, ol=False, sh=None)
        if vrsta == 'tunika':
            xc = int(math.floor(cx))
            self.px([(xc - 1, st.sh_y + 0.5 * sb + i) for i in range(0, int(3 * sb), 2)] + [(xc, st.sh_y + 1.5 * sb + i) for i in range(0, int(3 * sb), 2)], CORD, T, G)
        if CV.detalji >= 3:
            self.det_top_f3(vrsta, C, C2, body, neck, inner)

    def det_top_f3(self, vrsta, C, C2, body, neck, inner):
        """Treći krug detalja za gornji dio (sprijeda)."""
        st, cx, sb, R = self.st, self.cx, self.sb, CV.R
        T, G = 'tijelo', 'gornji'
        Cd = dark(C, 0.8)
        def porub(od, do):   # vodoravna traka od..do piksela lika iznad donjeg ruba
            return (body & ~ishift(body, 0, -int(do * R))) & ishift(body, 0, -int(od * R))
        if vrsta in ('majica', 'hudica', 'tunika'):   # rebrasti ovratnik
            rib = idilate(neck, R) & body & ~neck
            self.add(rib, dark(C, 0.86), T, G, ol=False, sh=None)
            self.add(rib & (((CV.IX // max(1, R // 2)) % 2) == 0), light(C, 0.12), T, G, ol=False, sh=None)
        if vrsta in ('kosulja', 'kosulja_k'):   # šiljci ovratnika
            ov = sym(poly([(cx - 0.4, st.sh_y - 0.9), (cx - st.nhw - 1.9 * sb, st.sh_y - 0.9), (cx - 1.2 * sb, st.sh_y + 2.4 * sb)]))
            self.add(ov & body, light(C, 0.14), T, G, k=1, sh=None, olcol=Cd)
        if vrsta == 'hudica':   # vezice i džep klokan
            for sg in (-1, 1):
                x_ = cx + sg * 1.6 * sb - (0.5 if sg > 0 else 0)
                self.add(taper((x_, st.sh_y + 0.4), (x_, st.sh_y + 4 * sb - 0.4), 0.55, 0.55) & body, '#eeeeee', T, G, ol=False, sh=None)
            pk = poly([(cx - self.whw * 0.62, st.waist_y - 1.0), (cx + self.whw * 0.62, st.waist_y - 1.0), (cx + self.whw * 0.95, st.hip_y - 0.6), (cx - self.whw * 0.95, st.hip_y - 0.6)])
            self.add((pk & ~erode(pk)) & inner & ~(CV.PCY > st.hip_y - 1.0), Cd, T, G, ol=False, sh=None)
        if vrsta == 'jakna':   # stojeći ovratnik i jezičac patentnog zatvarača
            ov = idilate(neck, R) & body & ~neck
            self.add(ov, C2, T, G, ol=False, sh=None)
            self.add(ell(cx - 1.6 * sb, st.sh_y + 2.6, 0.5, 0.8) & body, '#e8e8ec', T, G, ol=False, sh=None)
        if vrsta in ('haljina', 'haljina_k'):   # ukrasni porub
            self.add(porub(2, 3), light(C, 0.28), T, G, ol=False, sh=None)
        if vrsta == 'tunika':   # vezeni porub od točkica
            self.add(zrno(porub(1.5, 2.5) & (((CV.XX + CV.YY) % 2) == 0)), light(C, 0.38), T, G, ol=False, sh=None)
        if vrsta == 'bluza':   # sitni gumbi do vrata
            xc = cx - 0.5
            self.add(zrno(pts([(xc, y) for y in np.arange(st.sh_y + 1.5, st.waist_y - 1, 2.2 * sb)])) & body, '#c8323a', T, G, ol=False, sh=None)

    def det_sleeve_f(self, vrsta, C, sl, sd, short):
        if self.st.key == 'S':
            return
        st, a = self.st, (self.arm if sd == 'L' else self.arm_r)
        if short or a is not self.arm_r:
            return   # podignuta ruka (mahanje) nema nabor na laktu
        Cd = dark(C, 0.78)
        ex = a['el'][0]
        w = st.upper_w
        if sd == 'L':
            cr = sl & (np.abs(CV.PCY - st.elbow_y) < 0.6) & (CV.PCX > ex) & (CV.PCX < ex + w * 0.5)
            cr |= sl & (np.abs(CV.PCY - st.elbow_y - 1.2) < 0.6) & (CV.PCX > ex + w * 0.1) & (CV.PCX < ex + w * 0.4)
        else:
            cr = M()
            L = sl[:, ::-1]
            cr = (L & (np.abs(CV.PCY - st.elbow_y) < 0.6) & (CV.PCX > ex) & (CV.PCX < ex + w * 0.5))[:, ::-1]
        self.add(cr, Cd, 'ruka', 'gornji', ol=False, sh=None)
        if vrsta == 'bluza':
            yb = st.arm_y + (st.elbow_y - st.arm_y) * 0.55
            self.add(sl & (np.abs(CV.PCY - yb) < 0.6) & ((CV.XX % 2) == 0), '#c8323a', 'ruka', 'gornji', ol=False, sh=None)

    def det_top_s(self, vrsta, C, C2, body):
        if self.st.key == 'S':
            return
        st, sb = self.st, self.sb
        T, G = 'tijelo', 'gornji'
        Cd = dark(C, 0.78)
        inner = erode(body)
        top = body & ~shift(body, 0, 1)
        self.add(shift(top, 0, 1) & inner, light(C, 0.16), T, G, ol=False, sh=None)
        if vrsta in ('majica', 'kosulja', 'kosulja_k', 'hudica', 'tunika', 'bluza'):
            self.add(body & ~shift(body, 0, -1) & (self.BY > self.yw), Cd, T, G, ol=False, sh=None)
        if vrsta in ('haljina', 'haljina_k'):
            self.add(body & (np.abs(self.BY - self.yw) < 0.5), Cd, T, G, ol=False, sh=None)
        if vrsta == 'hudica':
            self.add(body & (self.BY > self.yh + 0.2) & ((CV.XX % 2) == 0), dark(C, 0.68), T, G, ol=False, sh=None)
        if vrsta == 'jakna':
            self.add(body & (self.BY > self.yh + 1.2 - 1.0 * sb), Cd, T, G, ol=False, sh=None)
        if vrsta == 'halja':
            col = self.P([(-0.62 * self.Dsh, self.ys - 1.2), (0.25 * self.Dsh, self.ys - 1.2), (0.15 * self.Dsh, self.ys + 2.4 * sb), (-0.66 * self.Dsh, self.ys + 2.8 * sb)])
            self.add(col & body, C, T, G, k=1, sh='b', olcol=Cd)

    def det_sleeve_s(self, vrsta, col, sl, ap, pas, short):
        if self.st.key == 'S':
            return
        if short:
            return
        el = ap['el']
        bend = math.degrees(ap['b']) - math.degrees(math.atan2(el[0] - ap['sh'][0], el[1] - ap['sh'][1]))
        if bend > 18:
            ex, ey = self.HX + el[0] + 0.9 * self.sb, self.HY + el[1]
            self.add(sl & disc(ex, ey, 1.0) , dark(col, 0.78), pas, 'gornji', ol=False, sh=None)

    # -------------------------------------------------------------- hlače
    def det_pants_f(self, vrsta, C, m):
        if self.st.key == 'S':
            return
        st, sb = self.st, self.sb
        T, G = 'tijelo', 'donji'
        Cd = dark(C, 0.8)
        inner = erode(m)
        kx = self.leg['knee'][0]
        if vrsta != 'kratke':
            kc = (np.abs(CV.PCY - st.knee_y) < 0.6) & (np.abs(CV.PCX - kx) < st.knee_w * 0.28)
            kc |= (np.abs(CV.PCY - st.knee_y - 1.5) < 0.6) & (np.abs(CV.PCX - kx - 0.4) < st.knee_w * 0.18)
            self.add(sym(kc) & inner, Cd, T, G, ol=False, sh=None)
        if vrsta == 'hlace':
            cr = (np.abs(CV.PCX - kx) < 0.5) & (CV.PCY > st.knee_y + 2.5) & (CV.PCY < st.ankle_y - 1.5)
            self.add(sym(cr) & inner, light(C, 0.16), T, G, ol=False, sh=None)
        if vrsta == 'traperice':
            hx_ = self.leg['hip'][0]
            fade = ell(hx_ + 0.3, (st.hip_y + st.knee_y) / 2 + 1, st.thigh_w * 0.22, (st.knee_y - st.hip_y) * 0.3)
            self.add(sym(fade) & inner, light(C, 0.13), T, G, ol=False, sh=None)
            pocket = taper((self.cx - self.whw + 1.2 * sb, st.waist_y + 0.6), (self.cx - self.hhw + 0.6, st.hip_y - 0.5 * sb), 0.8, 0.8)
            self.add(sym(pocket) & inner, Cd, T, G, ol=False, sh=None)
            loops = rect(self.cx - self.whw * 0.55, st.waist_y - 0.6, self.cx - self.whw * 0.55, st.waist_y + 0.4 * sb)
            self.add(sym(loops) & m, light(C, 0.25), T, G, ol=False, sh=None)
            self.px([(self.cx - self.hhw + 1.0, st.hip_y - 0.6 * sb)], '#d8b04a', T, G)
        if CV.detalji >= 3 and vrsta in ('hlace', 'tajice', 'siroke', 'kratke'):   # džepovi i petlje za remen
            pocket = taper((self.cx - self.whw + 1.2 * sb, st.waist_y + 0.6), (self.cx - self.hhw + 0.6, st.hip_y - 0.5 * sb), 0.6, 0.6)
            self.add(sym(pocket) & inner, Cd, T, G, ol=False, sh=None)
            if vrsta != 'tajice':
                loops = rect(self.cx - self.whw * 0.55, st.waist_y - 0.6, self.cx - self.whw * 0.55, st.waist_y + 0.4 * sb)
                self.add(sym(loops) & m, light(C, 0.22), T, G, ol=False, sh=None)
        if vrsta == 'siroke':
            for o in (-0.25, 0.3):
                f = (np.abs(CV.PCX - (kx + o * st.knee_w)) < 0.5) & (CV.PCY > st.knee_y) & (CV.PCY < st.ankle_y - 1)
                self.add(sym(f) & inner, Cd, T, G, ol=False, sh=None)

    def det_pants_s(self, vrsta, col, lm, leg, pas):
        if self.st.key == 'S':
            return
        st, sb = self.st, self.sb
        hip, knee, ank = leg
        inner = erode(lm)
        if vrsta != 'kratke':
            kx, ky = self.HX + knee[0] - st.knee_w * 0.32, self.HY + knee[1]
            self.add(inner & disc(kx, ky, 1.0), dark(col, 0.8), pas, 'donji', ol=False, sh=None)
        if vrsta == 'traperice' and pas == 'tijelo':
            pk = self.P([(-0.5 * self.Dh, self.yh - 1.0), (-0.12 * self.Dh, self.yh - 1.0), (-0.12 * self.Dh, self.yh + 2.6 * sb), (-0.5 * self.Dh, self.yh + 2.6 * sb)])
            self.add(pk & inner, col, pas, 'donji', k=1, olcol=dark(col, 0.78), sh='b')

    # -------------------------------------------------------------- obuća
    def det_shoe_f(self, vrsta, C, shoe, ax, ay, top):
        if self.st.key == 'S':
            return
        st, sb = self.st, self.sb
        g = self.ground
        inner = erode(shoe)
        if vrsta == 'cipele':
            self.add(sym(pts([(ax - st.ankle_w * 0.25, g - 2.4 * sb)])) & sym(inner), light(C, 0.5), 'tijelo', 'obuca', ol=False, sh=None)
        if vrsta in ('cizme', 'cizme_carape'):
            lace = [(ax - 0.5 + (int(y) % 2 * 0.0), y) for y in np.arange(top + 1.5, ay + 0.5, 2.0)]
            self.add(sym(pts(lace)) & sym(inner), light(C, 0.42), 'tijelo', 'obuca', ol=False, sh=None)
        if vrsta == 'tenisice':
            self.add(sym(pts([(ax - 1.5, ay + 0.5)])), dark(C, 0.8), 'tijelo', 'obuca', ol=False, sh=None)

    def det_shoe_s(self, vrsta, col, m, ank, pas):
        if self.st.key == 'S':
            return
        st, sb = self.st, self.sb
        ax, ay = ank
        fh = st.foot_h
        heel = m & (self.BX < ax - st.ankle_w * 0.25) & (self.BY > ay + fh - 1.6 * sb)
        if vrsta in ('cizme', 'cizme_carape', 'cipele'):
            self.add(heel, dark(col, 0.6), pas, 'obuca', ol=False, sh=None)
        if vrsta in ('cizme', 'cizme_carape'):
            front_edge = m & ~shift(m, -1, 0) & (self.BY < ay) & ((CV.YY % 2) == 0)
            self.add(shift(front_edge, -1, 0) & m, light(col, 0.42), pas, 'obuca', ol=False, sh=None)
        if vrsta == 'cipele':
            self.add(pts([(self.HX + ax + st.ankle_w * 0.8, self.HY + ay + fh * 0.3)]) & m, light(col, 0.5), pas, 'obuca', ol=False, sh=None)
