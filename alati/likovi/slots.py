"""Crtanje odjeće i dodataka po utorima."""
import math
import numpy as np
from px2 import *
from lik import R, SHELL, GOLD, WHITE, lerp
from detalji import Detalji


class Lik(Detalji, R):
    # ------------------------------------------------------------------ pomoćno
    @property
    def sc(self):  # mjerilo glave
        return self.st.rx / 6.3

    @property
    def sb(self):  # mjerilo tijela
        return self.st.thigh_w / 5.8

    def strands(self, m, C, pas, slot, dens=3):
        """Pramenovi i sjaj kose."""
        st = self.st
        if st.key == 'C':
            inner = erode(m)
        else:
            inner = erode(m)
        if self.side:
            ox, oy = self.HX + self.hcx - self.rxs * 0.3, self.HY + self.hcy - self.ry * 1.7
        else:
            ox, oy = self.hx, self.hy - self.ry * 1.7
        ang = np.arctan2(CV.PCX - ox, CV.PCY - oy)
        K = {'C': 9, 'B': 14, 'D': 16, 'S': 5}.get(st.key, 22)
        lines = inner & ((np.floor(ang * K) % dens) == 0) & erode(inner)
        if st.key != 'C':
            cy = (self.HY + self.hcy) if self.side else self.hy
            lines &= CV.PCY > cy - self.ry * 0.78
        self.add(lines, dark(C, 0.82), pas, slot, ol=False, sh=None)
        if CV.detalji and st.key != 'C':   # svijetli pramenovi između tamnih, u gornjem dijelu kose
            cy = (self.HY + self.hcy) if self.side else self.hy
            sv = inner & ((np.floor(ang * K) % dens) == dens - 1) & erode(inner) & (CV.PCY < cy - self.ry * 0.1) & (CV.PCY > cy - self.ry * 0.95)
            self.add(sv, light(C, 0.2), pas, slot, ol=False, sh=None)
        # sjaj
        if self.side:
            band = inner & (np.abs(np.hypot(CV.PCX - (self.HX + self.hcx), CV.PCY - (self.HY + self.hcy)) - (self.ry + 0.2)) < 0.9 + 0.25 * self.sc)
            band &= (CV.PCY < self.HY + self.hcy - self.ry * 0.45) & (CV.PCX > self.HX + self.hcx - self.rxs * 0.4)
        else:
            band = inner & (np.abs(np.hypot((CV.PCX - self.hx) * 1.0, CV.PCY - self.hy) - (self.ry + 0.4)) < 0.9 + 0.25 * self.sc)
            band &= (CV.PCX < self.hx + self.rx * 0.1) & (CV.PCX > self.hx - self.rx * 0.75) & (CV.PCY < self.hy - self.ry * 0.5)
        self.add(band & ~lines, light(C, 0.28), pas, slot, ol=False, sh=None)
        if st.key in ('D', 'A'):
            self.add(zrno(band & ~lines & (((CV.XX * 2 + CV.YY) % 5) == 0)), light(C, 0.5), pas, slot, ol=False, sh=None)

    # ===================================================================== KOSA
    def r_kosa(self, vrsta, boja='#6b4226', tie='#d94a5a'):
        st, C, e = self.st, hx(boja), self.st.hair_e
        G, L = 'glava', 'ledja'
        vf = st.vf
        hlfn = None
        if not self.side:
            hx_, hy_, rx, ry, cx = self.hx, self.hy, self.rx, self.ry, self.cx
            U, V = self.U, self.V
            Ua = np.abs(U)

            def shell(ee):
                return ell(hx_, hy_ - ee * 0.3, rx + ee, ry + ee)
            sh_ = shell(e)
            cap = sh_ & (V < vf)
            sides = sh_ & (Ua > 0.8) & (V < 0.12)
            bangs = sh_ & (V < vf + 0.14 + 0.13 * (-U)) & (U < 0.3)
            front, back = M(), M()
            yend = st.sh_y + (st.waist_y - st.sh_y) * 0.5
            shw = self.shw

            def curtain(y_end, inner_top=0.74, inner_mid=0.86, flat=False):
                pl = [(hx_ - rx - e, hy_ - 0.3 * ry), (hx_ - inner_top * rx, hy_ - 0.3 * ry), (hx_ - inner_mid * rx, hy_ + 0.7 * ry)]
                if flat:
                    pl += [(hx_ - inner_mid * rx, y_end), (hx_ - rx - e, y_end)]
                else:
                    pl += [(cx - shw * 0.5, y_end - 1.5 * self.sb), (cx - shw * 0.66, y_end), (cx - shw - 0.6, y_end - 1.2 * self.sb), (cx - shw - 0.9, st.sh_y)]
                return sym(poly(pl))

            if vrsta == 'kratka':
                front = cap | sides | bangs
            elif vrsta == 'jez':
                front = (shell(e * 0.45) & (V < vf - 0.04)) | (shell(e * 0.45) & (Ua > 0.86) & (V < 0.0))
            elif vrsta in ('duga', 'isusova'):
                ye = yend if vrsta == 'duga' else yend + (st.waist_y - st.sh_y) * 0.15
                part = (V < vf) & (np.abs(CV.PCX - hx_) < 0.6) if vrsta == 'isusova' else M()
                front = cap | curtain(ye) | (bangs & (U < -0.2) if vrsta == 'duga' else M())
                back = poly([(hx_ - rx - e, hy_ - 0.2 * ry), (hx_ + rx + e, hy_ - 0.2 * ry), (cx + shw + 0.6, ye - 1), (cx - shw - 0.6, ye - 1)])
                if vrsta == 'isusova':
                    self.add(part & cap, dark(C, 0.7), G, 'kosa', ol=False, sh=None) if False else None
            elif vrsta == 'bob':
                front = cap | bangs | curtain(hy_ + ry * 1.0, flat=True)
                back = poly([(hx_ - rx - e, hy_ - 0.2 * ry), (hx_ + rx + e, hy_ - 0.2 * ry), (hx_ + rx + e, hy_ + ry * 1.0), (hx_ - rx - e, hy_ + ry * 1.0)])
            elif vrsta == 'rep':
                front = cap | sides | bangs
                back = ell(hx_ + rx * 0.98 + e * 0.5, hy_ + ry * 0.2, rx * 0.34 + 0.6, ry * 0.68) | ell(hx_ + rx * 0.85, hy_ - ry * 0.25, rx * 0.25 + 0.5, ry * 0.3)
            elif vrsta == 'punda':
                front = cap | sides | bangs
                back = disc(hx_, hy_ - ry - e * 0.4, rx * 0.4 + 0.4)
            elif vrsta == 'pletenice':
                front = cap | sides
                y_end = st.sh_y + (st.waist_y - st.sh_y) * 0.6
                bw = rx * 0.3 + 0.7
                br = sym(taper((hx_ - rx - e * 0.2, hy_ + 0.1 * ry), (hx_ - rx - e * 0.1 - 0.3, y_end), bw, bw * 0.8))
            elif vrsta == 'kovrcava':
                big = shell(e * 1.8)
                front = big & ((V < vf + 0.08) | ((Ua > 0.78) & (V < 0.35)))
            elif vrsta == 'tonzura':
                front = (sh_ & (V > -0.8) & (V < vf + 0.1)) | (sh_ & (Ua > 0.82) & (V < 0.15) & (V > -0.85))
            elif vrsta == 'cela':
                front = sh_ & (Ua > 0.8) & (V < 0.15) & (V > -0.55)
            back, front = self.jag(back), self.jag(front)
            S_ = getattr(self, '_koza', None)
            if CV.detalji and S_ is not None and front.any():   # sjena kose na čelu
                sj = ishift(front, 0, CV.R) & ~front & self.head_mask() & (CV.PCY > hy_ - ry * 0.8)
                self.add(sj, dark(S_, 0.86), G, 'koza', ol=False, sh=None)
            if back.any():
                self.add(back, dark(C, 0.9), L, 'kosa', k=1)
            if front.any():
                self.add(front, C, G, 'kosa', k=1 if st.key == 'C' else 2)
                self.strands(front, C, G, 'kosa')
                if vrsta == 'isusova':
                    self.add(front & (np.abs(CV.PCX - hx_) < 0.6) & (V < vf), dark(C, 0.65), G, 'kosa', ol=False, sh=None)
                if vrsta == 'kovrcava':
                    tex = erode(front) & ((((CV.XX * 3 + CV.YY * 2) % 5) == 0) | (((CV.XX * 3 + CV.YY * 2) % 7) == 3))
                    self.add(tex, dark(C, 0.72), G, 'kosa', ol=False, sh=None)
            if vrsta == 'rep':
                self.px([(int(hx_ + rx * 0.8), int(hy_ - ry * 0.15)), (int(hx_ + rx * 0.8) + 1, int(hy_ - ry * 0.15)),
                         (int(hx_ + rx * 0.8), int(hy_ - ry * 0.15) + 1)], tie, L, 'kosa')
            if vrsta == 'pletenice':
                self.add(br, C, G, 'kosa', k=1, extra=[(((CV.YY // max(1, int(2 * self.sc))) % 2) == 0, dark(C, 0.78))])
                ty = int(y_end - 2 * self.sb)
                self.add(sym(rect(hx_ - rx - e * 0.2 - bw / 2, ty, hx_ - rx - e * 0.2 + bw / 2 - 1, ty + max(0, int(self.sc) - 1))) & br, tie, G, 'kosa', ol=False, sh=None)
        else:
            hc, vc, rx, ry = self.hcx, self.hcy, self.rxs, self.ry
            Us, Vs = self.Us, self.Vs
            sw = self.sw

            def shell(ee):
                return self.E(hc - ee * 0.35, vc - ee * 0.3, rx + ee, ry + ee)
            sh_ = shell(e)
            short = sh_ & (Vs < 0.6) & ((Vs < vf + 0.02) | (Us < -0.3) | ((Vs < -0.12) & (Us < 0.3)))
            front, back = M(), M()
            ys, yw = self.ys, self.yw
            bx = -0.56 * self.Dsh
            if vrsta == 'kratka':
                front = short
            elif vrsta == 'jez':
                front = shell(e * 0.45) & (Vs < 0.45) & ((Vs < vf - 0.04) | (Us < -0.35))
            elif vrsta in ('duga', 'isusova'):
                front = sh_ & (Vs < 0.85) & ((Vs < vf + 0.02) | (Us < 0.15))
                ye = ys + (yw - ys) * (0.5 if vrsta == 'duga' else 0.65)
                back = self.P([(hc - rx - e, vc - 0.2 * ry), (hc + 0.1 * rx, vc - 0.2 * ry), (hc + 0.15 * rx, vc + 0.95 * ry),
                               (bx + 1.5 * self.sb, ye - 1), (bx - 0.5 + sw * 0.6, ye), (hc - rx - e * 0.8, vc + 0.6 * ry)])
            elif vrsta == 'bob':
                front = sh_ & (Vs < 1.0) & ((Vs < vf + 0.02) | (Us < 0.2))
            elif vrsta == 'rep':
                front = short
                w1, w2 = rx * 0.48 + 0.6, rx * 0.36 + 0.5
                p0 = (hc - rx * 0.85, vc - ry * 0.45)
                p1 = (hc - rx * 1.4 + sw, vc + ry * 0.15)
                p2 = (hc - rx * 1.3 + sw * 1.6, vc + ry * 0.95)
                back = self.T(p0, p1, w1, w1 * 0.9) | self.T(p1, p2, w1 * 0.9, w2)
            elif vrsta == 'punda':
                front = short
                back = self.D(hc - rx * 0.72, vc - ry * 0.72, rx * 0.42 + 0.4)
            elif vrsta == 'pletenice':
                front = short
            elif vrsta == 'kovrcava':
                front = shell(e * 1.8) & (Vs < 0.75) & ((Vs < vf + 0.1) | (Us < -0.2) | ((Vs < -0.1) & (Us < 0.35)))
            elif vrsta == 'tonzura':
                front = sh_ & (Vs > -0.78) & (Vs < 0.55) & ((Us < -0.3) | ((Vs < vf + 0.1) & (Us < 0.45)))
            elif vrsta == 'cela':
                front = sh_ & (Us < -0.32) & (Vs > -0.55) & (Vs < 0.55)
            back, front = self.jag(back), self.jag(front)
            S_ = getattr(self, '_koza', None)
            if CV.detalji and S_ is not None and front.any():   # sjena kose na čelu
                sj = ishift(front, 0, CV.R) & ~front & self.head_mask() & (CV.PCY > self.HY + vc - ry * 0.8)
                self.add(sj, dark(S_, 0.86), G, 'koza', ol=False, sh=None)
            if back.any():
                self.add(back, dark(C, 0.9) if vrsta != 'rep' else C, L, 'kosa', k=1)
            if front.any():
                self.add(front, C, G, 'kosa', k=1 if st.key == 'C' else 2)
                self.strands(front, C, G, 'kosa')
                if vrsta == 'kovrcava':
                    tex = erode(front) & ((((CV.XX * 3 + CV.YY * 2) % 5) == 0) | (((CV.XX * 3 + CV.YY * 2) % 7) == 3))
                    self.add(tex, dark(C, 0.72), G, 'kosa', ol=False, sh=None)
            if vrsta == 'rep':
                tx, ty = int(self.HX + hc - rx * 0.85), int(self.HY + vc - ry * 0.45)
                self.px([(tx, ty), (tx, ty + 1)], tie, L, 'kosa')
            if vrsta == 'pletenice':
                bw = rx * 0.34 + 0.8
                p0, p1 = (hc - rx * 0.25, vc + 0.4 * ry), (hc - rx * 0.35 + sw * 0.4, ys + (yw - ys) * 0.55)
                br = self.T(p0, p1, bw, bw * 0.8)
                self.add(br, C, G, 'kosa', k=1, extra=[(((CV.YY // max(1, int(2 * self.sc))) % 2) == 0, dark(C, 0.78))])
                self.add(self.T(lerp(p0, p1, 0.86), lerp(p0, p1, 0.9), bw * 0.9) & br, tie, G, 'kosa', ol=False, sh=None)

    # ==================================================================== BRADA
    def r_brada(self, vrsta, boja='#5a3620'):
        st, C = self.st, hx(boja)
        head = self.head_mask()
        mv = {'A': 0.65, 'B': 0.74, 'C': 0.73, 'D': 0.86, 'S': 0.7}[st.key]
        exv, exu = getattr(st, 'beard_v', mv - 0.12), getattr(st, 'beard_u', 0.6)
        if not self.side:
            U, V = self.U, self.V
            Ua = np.abs(U)
            ext = head | ell(self.hx, self.hy + self.ry * 0.95, self.rx * 0.5, self.ry * 0.32)
            mouth = ell(self.hx, self.hy + self.ry * mv + 0.3, self.rx * 0.24, max(0.6, self.ry * 0.07))
            side_b = head & (Ua > 0.8) & (V > -0.15)
            if CV.R > 1 and vrsta in ('puna', 'kratka'):
                # gušći stilovi: gornji rub brade ide koso od zalizaka prema kutovima usta, brkovi su zaseban oblik,
                # a puna brada završava zaobljeno ispod brade, sa šiljastim pramenovima
                gore = V > (0.46 + 0.28 * np.clip(1 - Ua, 0, 1))
                zal = head & (Ua > 0.86) & (V > 0.0)
                my = self.hy + self.ry * mv + 0.3
                brk = taper((self.hx - 0.2, my - 1.3), (self.hx - self.rx * 0.3, my + 0.4), 1.5, 0.7)
                brk = (brk | mirror(brk)) & head
                if vrsta == 'puna':
                    ext2 = head | ell(self.hx, self.hy + self.ry * 0.98, self.rx * 0.44, self.ry * 0.34)
                    m = (ext2 & gore) | zal | brk
                    col = C
                else:
                    m = (head & gore & (V > 0.3)) | (zal & (V > 0.1)) | brk
                    col = q(mix(C, (200, 160, 130), 0.18))
                m &= ~mouth
                if vrsta == 'puna':
                    m = self.jag(m)
            elif vrsta == 'puna':
                m = (ext & (V > 0.28) & ~((V < exv) & (Ua < exu))) | side_b
                m &= ~mouth
                col = C
            elif vrsta == 'kratka':
                m = (head & (V > 0.35) & ~((V < max(exv, mv - 0.1)) & (Ua < exu))) | (side_b & (V > 0.1))
                m &= ~mouth
                col = q(mix(C, (200, 160, 130), 0.18))
            else:  # brkovi
                m = head & (V > mv - 0.17) & (V < mv - 0.02) & (Ua < (0.26 if st.key == 'A' else 0.4))
                col = C
            self.add(m, col, 'glava', 'brada', k=1, olclip=head)
            if vrsta == 'puna' and st.key != 'C':
                self.strands(m, C, 'glava', 'brada', dens=4)
            if CV.detalji >= 2:
                self.brada_det(m, col, vrsta)
        else:
            hc, vc, rx, ry = self.hcx, self.hcy, self.rxs, self.ry
            if vrsta in ('puna', 'kratka') and CV.R > 1:
                # gušći stilovi: brada prati čeljust, ne prekriva usta i završava zaobljenim šiljkom
                ext = 1.0 if vrsta == 'puna' else 0.0
                m = self.P([(hc - 0.2 * rx, vc + 0.15 * ry), (hc + 0.25 * rx, vc + 0.52 * ry), (hc + 0.72 * rx, vc + 0.58 * ry),
                            (hc + 0.98 * rx, vc + 0.6 * ry), (hc + 1.03 * rx, vc + 0.8 * ry), (hc + (0.9 + 0.05 * ext) * rx, vc + (0.95 + 0.14 * ext) * ry),
                            (hc + 0.58 * rx, vc + (1.0 + 0.2 * ext) * ry), (hc + 0.22 * rx, vc + (0.98 + 0.08 * ext) * ry), (hc - 0.15 * rx, vc + 0.75 * ry),
                            (hc - 0.3 * rx, vc + 0.4 * ry)])
                fx = int(math.floor(self.HX + hc + rx - 0.5))
                iy = int(math.floor(self.HY + vc))
                m &= ~ell(fx - 2.0, iy + 10.1, 1.25, 0.65)
                col = C if vrsta == 'puna' else q(mix(C, (200, 160, 130), 0.18))
                if ext:
                    m = self.jag(m)
                self.add(m, col, 'glava', 'brada', k=1, olclip=head)
                if vrsta == 'puna' and st.key != 'C':
                    self.strands(m, C, 'glava', 'brada', dens=4)
                if CV.detalji >= 2:
                    self.brada_det(m, col, vrsta)
            elif vrsta in ('puna', 'kratka'):
                ext = 1.0 if vrsta == 'puna' else 0.0
                m = self.P([(hc - 0.15 * rx, vc + 0.12 * ry), (hc + 0.35 * rx, vc + 0.36 * ry), (hc + 1.02 * rx, vc + 0.42 * ry),
                            (hc + (1.05 + 0.05 * ext) * rx, vc + 0.85 * ry), (hc + 0.72 * rx, vc + (1.05 + 0.15 * ext) * ry),
                            (hc + 0.15 * rx, vc + (1.0 + 0.1 * ext) * ry), (hc - 0.25 * rx, vc + 0.6 * ry)])
                col = C if vrsta == 'puna' else q(mix(C, (200, 160, 130), 0.18))
                self.add(m, col, 'glava', 'brada', k=1, olclip=head)
                if vrsta == 'puna' and st.key != 'C':
                    self.strands(m, C, 'glava', 'brada', dens=4)
                if CV.detalji >= 2:
                    self.brada_det(m, col, vrsta)
            else:
                m = head & (self.Vs > 0.52) & (self.Vs < 0.66) & (self.Us > 0.55)
                self.add(m, C, 'glava', 'brada', ol=False, sh=None)
                if CV.detalji >= 2:
                    self.brada_det(m, C, vrsta)

    def brada_det(self, m, col, vrsta):
        """Svijetli pramenovi u bradi; brkovi dobiju svijetli gornji rub."""
        if vrsta == 'brkovi':
            self.add(m & ~ishift(m, 0, CV.T), light(col, 0.3), 'glava', 'brada', ol=False, sh=None)
            return
        if self.side:
            ox, oy = self.HX + self.hcx + self.rxs * 0.3, self.HY + self.hcy - self.ry * 0.4
        else:
            ox, oy = self.hx, self.hy - self.ry * 0.4
        ang = np.arctan2(CV.PCX - ox, CV.PCY - oy)
        sv = erode(m) & ((np.floor(ang * 26) % 4) == 2) & ~(erode(erode(m)) & ((np.floor(ang * 26) % 4) == 0))
        self.add(sv, light(col, 0.24), 'glava', 'brada', ol=False, sh=None)

    # ================================================================== GORNJI
    def r_gornji(self, vrsta, boja='#3a78c9', boja2='#d8d8d8', gumbi=False):
        st, C, C2 = self.st, hx(boja), hx(boja2)
        T, RU = 'tijelo', 'ruka'
        sb = self.sb
        short = vrsta in ('majica', 'kosulja_k')
        long_g = vrsta in ('halja', 'haljina')
        knee_g = vrsta in ('haljina_k',)
        sleeve_wadd = {'halja': 0.9, 'bluza': 1.4}.get(vrsta, 0.6)
        sleeve_flare = {'halja': 1.6 * sb, 'haljina': 0.6}.get(vrsta, 0.0)
        cuff = vrsta in ('kosulja', 'hudica', 'jakna', 'bluza')
        if not self.side:
            cx = self.cx
            if long_g:
                hem = st.ankle_y - 0.5
                body = self.torso_f(hem, flare=self.hhw * 0.3 + 1.2 * sb)
            elif knee_g:
                body = self.torso_f(st.knee_y + 1, flare=2.0 * sb)
            elif vrsta == 'tunika':
                body = self.torso_f(st.crotch_y + (st.knee_y - st.crotch_y) * 0.42, flare=1.4 * sb)
            elif vrsta == 'hudica':
                body = self.torso_f(st.hip_y + 0.8, wide=0.5)
            elif vrsta == 'jakna':
                body = self.torso_f(st.hip_y + 0.6, wide=0.6)
            else:
                body = self.torso_f(st.hip_y - 0.3)
            ext = []
            # dekolte / izrez
            neck = ell(cx, st.sh_y - 1.2, st.nhw + 0.6, 2.2 * self.sc ** 0.5)
            if vrsta in ('majica', 'haljina', 'haljina_k', 'bluza', 'halja', 'tunika'):
                body &= ~neck
            if vrsta == 'hudica':
                hood = poly([(cx - st.nhw - 2.5 * sb, st.sh_y - 2.2 * sb), (cx + st.nhw + 2.5 * sb, st.sh_y - 2.2 * sb),
                             (cx + self.shw - 1, st.sh_y + 1), (cx - self.shw + 1, st.sh_y + 1)])
                self.add(hood, C, 'ledja', 'gornji', k=1)
            self.add(body, C, T, 'gornji', big=True)
            Cd = dark(C, 0.78)
            self.det_top_f(vrsta, C, C2, body, neck)
            # detalji
            if vrsta == 'majica':
                self.add(dilate(neck) & body & ~neck, Cd, T, 'gornji', ol=False, sh=None)
            if vrsta in ('kosulja', 'kosulja_k'):
                col = poly([(cx - st.nhw - 1.2, st.sh_y - 1.2), (cx - 0.3, st.sh_y + 1.6 * sb), (cx - st.nhw - 1.8, st.sh_y + 1.2 * sb)])
                self.add(sym(col), light(C, 0.45), T, 'gornji', k=1, sh=None)
                self.px([(cx - 0.5, y) for y in np.arange(st.sh_y + 3 * sb, st.hip_y - 1, 2.5 * sb)], Cd, T, 'gornji')
                if vrsta == 'kosulja_k':
                    pk = sym(rect(cx - self.shw * 0.62, st.sh_y + 4 * sb, cx - self.shw * 0.25, st.sh_y + 6.5 * sb))
                    self.add(pk, C, T, 'gornji', k=1, sh='b', olcol=Cd)
            if vrsta == 'hudica':
                pocket = poly([(cx - self.whw * 0.55, st.waist_y - 0.5), (cx + self.whw * 0.55, st.waist_y - 0.5),
                               (cx + self.whw * 0.75, st.hip_y - 0.8), (cx - self.whw * 0.75, st.hip_y - 0.8)])
                self.add(pocket, C, T, 'gornji', k=1, olcol=Cd, sh='b')
                self.px([(cx - 1.6 * sb, y) for y in np.arange(st.sh_y + 0.5, st.sh_y + 4 * sb)] +
                        [(cx + 1.6 * sb - 1, y) for y in np.arange(st.sh_y + 0.5, st.sh_y + 4 * sb)], WHITE if False else '#f0f0f0', T, 'gornji')
                self.add(body & (CV.PCY > st.hip_y - 0.2), Cd, T, 'gornji', ol=False, sh=None)
            if vrsta == 'jakna':
                strip = rect(cx - 1.6 * sb, st.sh_y - 0.5, cx + 1.6 * sb - 1, st.hip_y + 1) & body
                self.add(strip, C2, T, 'gornji', ol=True, olcol=Cd, sh='r', k=1)
                lap = sym(poly([(cx - st.nhw - 1.5, st.sh_y - 1.5), (cx - 1.4 * sb, st.sh_y + 2.5 * sb), (cx - st.nhw - 2.6 * sb, st.sh_y + 2.5 * sb)]))
                self.add(lap, C, T, 'gornji', k=1, sh='r')
                pk = sym(rect(cx - self.whw * 0.85, st.waist_y + 1.5 * sb, cx - self.whw * 0.45, st.waist_y + 1.5 * sb))
                self.add(pk & body, Cd, T, 'gornji', ol=False, sh=None)
            if vrsta in ('halja', 'haljina') or gumbi:
                folds = sym(rect(cx - self.hhw * 0.5, st.crotch_y + 2 * sb, cx - self.hhw * 0.5, st.ankle_y - 2))
                folds |= sym(rect(cx - self.hhw * 0.95, st.knee_y, cx - self.hhw * 0.95, st.ankle_y - 2))
                self.add(folds & body, Cd, T, 'gornji', ol=False, sh=None)
            if gumbi:
                self.px([(cx - 0.5, y) for y in np.arange(st.sh_y + 2 * sb, st.ankle_y - 2, 2 * sb)], dark(C, 0.55), T, 'gornji')
            if vrsta == 'tunika':
                slit = rect(cx - 0.5, st.sh_y - 0.5, cx - 0.5, st.sh_y + 3 * sb)
                self.add(slit & body, Cd, T, 'gornji', ol=False, sh=None)
                self.add(body & ~shift(body, 0, -1), Cd, T, 'gornji', ol=False, sh=None)
            if vrsta == 'bluza':
                emb = sym(rect(cx - st.nhw - 2.2, st.sh_y + 0.5, cx - st.nhw - 1.2, st.sh_y + 3.5 * sb))
                self.add(emb & body & ((CV.YY % 2) == 0), '#c8323a', T, 'gornji', ol=False, sh=None)
            # rukavi
            frac = (0.0, 0.3) if short else (0.0, 0.94)
            for sd in ('L', 'R'):
                sl = self.arm_f_mask(w_add=sleeve_wadd, frac=frac, side=sd, flare=sleeve_flare)
                self.add(sl, C, RU, 'gornji', sh2='b' if short else None)
                self.det_sleeve_f(vrsta, C, sl, sd, short)
                # manžeta na kraju rukava; halja ima zvonasti rukav, pa bi manžeta bila okrugla mrlja preko šake
                if CV.detalji >= 3 and not short and not cuff and vrsta != 'halja':
                    cm = self.arm_f_mask(w_add=sleeve_wadd + 0.1, frac=(0.84, 0.94), side=sd, flare=sleeve_flare)
                    self.add(cm & sl, dark(C, 0.86), RU, 'gornji', ol=False, sh=None)
                    self.add((cm & sl) & ~ishift(cm & sl, 0, CV.T), light(C, 0.2), RU, 'gornji', ol=False, sh=None)
                if cuff and not short:
                    cm = self.arm_f_mask(w_add=sleeve_wadd + 0.1, frac=(0.86, 0.94), side=sd)
                    self.add(cm & sl, Cd if vrsta != 'bluza' else '#c8323a', RU, 'gornji', ol=False, sh=None)
        else:
            ys, yw = self.ys, self.yw
            if long_g:
                sk, gf = self.skirt_s(st.ankle_y - st.crotch_y - 1.0, top=yw - 1)
                body = self.torso_s() | sk
            elif knee_g:
                sk, gf = self.skirt_s(st.knee_y - st.crotch_y + 1, top=yw - 1)
                body = self.torso_s() | sk
            elif vrsta == 'tunika':
                sk, gf = self.skirt_s((st.knee_y - st.crotch_y) * 0.42, top=yw - 1)
                body = self.torso_s() | sk
            elif vrsta in ('hudica', 'jakna'):
                body = self.torso_s(hem=self.yh + 1.2, wide=0.6)
            else:
                body = self.torso_s(hem=self.yh + 0.3)
            if vrsta == 'hudica':
                hood = self.P([(-0.6 * self.Dsh, ys - 2.5 * sb), (-0.05 * self.Dsh, ys - 2.5 * sb), (0.0, ys + 1),
                               (-0.62 * self.Dsh, ys + 2.8 * sb)])
                self.add(hood, C, 'ledja', 'gornji', k=1)
            self.add(body, C, T, 'gornji', big=True)
            Cd = dark(C, 0.78)
            self.det_top_s(vrsta, C, C2, body)
            if vrsta == 'jakna':
                self.add(body & (self.BX > 0.3 * self.Dsh) & (self.BY < self.yh), C2, T, 'gornji', ol=False, sh=None)
                self.add(body & (np.abs(self.BX - 0.3 * self.Dsh) < 0.5) & (self.BY < self.yh), Cd, T, 'gornji', ol=False, sh=None)
            if vrsta == 'hudica':
                pk = self.P([(0.05 * self.Dw, yw - 1), (0.45 * self.Dw, yw - 1), (0.45 * self.Dh, self.yh - 0.5), (0.0, self.yh - 0.5)])
                self.add(pk & body, C, T, 'gornji', k=1, olcol=Cd, sh='l')
                self.add(body & (self.BY > self.yh + 0.2), Cd, T, 'gornji', ol=False, sh=None)
            if vrsta in ('kosulja', 'kosulja_k'):
                self.add(self.P([(0.0, ys - 0.8), (0.42 * self.Dsh, ys - 0.8), (0.3 * self.Dsh, ys + 1.6 * sb)]), light(C, 0.45), T, 'gornji', k=1, sh=None)
                if vrsta == 'kosulja_k':
                    pk = self.P([(0.05 * self.Dsh, ys + 3.5 * sb), (0.4 * self.Dsh, ys + 3.5 * sb), (0.4 * self.Dsh, ys + 6 * sb), (0.05 * self.Dsh, ys + 6 * sb)])
                    self.add(pk & body, C, T, 'gornji', k=1, olcol=Cd, sh='b')
            if vrsta in ('halja', 'haljina', 'haljina_k', 'tunika'):
                nh, nk, na = self.nl
                fold = self.T((0.15 * self.Dh, self.yh + 1), (nk[0] + 0.4, nk[1]), 0.9) | self.T((nk[0] + 0.4, nk[1]), (na[0] + 0.8, na[1] - 3), 0.9)
                self.add(fold & erode(body) & (self.BY > self.yh + 1), Cd, T, 'gornji', ol=False, sh=None)
                if vrsta == 'tunika':
                    self.add(body & ~shift(body, 0, -1) & (self.BY > 0), Cd, T, 'gornji', ol=False, sh=None)
            if gumbi:
                self.px([(self.HX + 0.42 * self.Dsh, self.HY + y) for y in np.arange(ys + 2 * sb, yw, 2 * sb)], dark(C, 0.55), T, 'gornji')
            frac = (0.0, 0.3) if short else (0.0, 0.94)
            for ap, pas, col in ((self.farm, 'daleko', far(C)), (self.narm, 'ruka', C)):
                sl = self.arm_s_mask(ap, w_add=sleeve_wadd, frac=frac, flare=sleeve_flare)
                self.add(sl, col, pas, 'gornji')
                self.det_sleeve_s(vrsta, col, sl, ap, pas, short)
                if cuff and not short:
                    cm = self.arm_s_mask(ap, w_add=sleeve_wadd + 0.1, frac=(0.86, 0.94))
                    self.add(cm & sl, dark(col, 0.78) if vrsta != 'bluza' else '#c8323a', pas, 'gornji', ol=False, sh=None)

    # ================================================================== PRSLUK
    def r_prsluk(self, vrsta, boja='#6a4a32', boja2='#e8c547'):
        st, C = self.st, hx(boja)
        if not self.side:
            cx = self.cx
            v = self.torso_f(st.hip_y - 0.8, wide=0.4) & ~rect(cx - st.nhw - 0.4, 0, cx + st.nhw - 0.6, st.H)
            v &= ~poly([(cx - st.nhw - 1, st.sh_y - 2), (cx + st.nhw + 1, st.sh_y - 2), (cx + 0.5, st.waist_y - 2), (cx - 0.5, st.waist_y - 2)])
            ext = []
            if vrsta == 'vezeni':
                ext = [(v & (~shift(v, 1, 0) | ~shift(v, -1, 0) | ~shift(v, 0, -1)), boja2)]
            self.add(v, C, 'tijelo', 'prsluk', big=True, extra=ext)
            if vrsta == 'krzneni':
                tex = erode(v) & (((CV.XX + CV.YY * 2) % 4) == 0)
                self.add(tex, light(C, 0.45), 'tijelo', 'prsluk', ol=False, sh=None)
                self.add(erode(v) & (((CV.XX * 2 + CV.YY) % 5) == 2), dark(C, 0.85), 'tijelo', 'prsluk', ol=False, sh=None)
            if vrsta == 'vezeni':
                dots = erode(erode(v)) & ((CV.XX + CV.YY) % 4 == 0) & ((CV.YY % 2) == 0)
                self.add(dots, boja2, 'tijelo', 'prsluk', ol=False, sh=None)
            if CV.detalji >= 3 and vrsta == 'prsluk':   # gumbi i džepovi
                xb = cx + st.nhw + 0.4
                self.add(zrno(pts([(xb, y) for y in np.arange(st.waist_y - 6.5 * self.sb, st.hip_y - 2, 2.2 * self.sb)])) & v, light(C, 0.45), 'tijelo', 'prsluk', ol=False, sh=None)
                pk = sym(taper((cx - self.whw * 0.85, st.waist_y + 1.2), (cx - self.whw * 0.35, st.waist_y + 0.9), 0.6, 0.6))
                self.add(pk & erode(v), dark(C, 0.7), 'tijelo', 'prsluk', ol=False, sh=None)
        else:
            v = self.torso_s(hem=self.yh - 0.5, wide=0.5) & (self.BX < 0.28 * self.Dsh)
            ext = [(v & ~shift(v, -1, 0), boja2)] if vrsta == 'vezeni' else []
            self.add(v, C, 'tijelo', 'prsluk', big=True, extra=ext)
            if vrsta == 'krzneni':
                self.add(erode(v) & (((CV.XX + CV.YY * 2) % 4) == 0), light(C, 0.45), 'tijelo', 'prsluk', ol=False, sh=None)
            if vrsta == 'vezeni':
                self.add(erode(erode(v)) & ((CV.XX + CV.YY) % 4 == 0) & ((CV.YY % 2) == 0), boja2, 'tijelo', 'prsluk', ol=False, sh=None)

    # =================================================================== DONJI
    def r_donji(self, vrsta, boja='#4f6fa6', boja2=None):
        st, C = self.st, hx(boja)
        Cd = dark(C, 0.8)
        if vrsta in ('suknja', 'suknja_k'):
            hem = st.ankle_y - 0.5 if vrsta == 'suknja' else st.knee_y + 1
            if not self.side:
                cx = self.cx
                sk = poly([(cx - self.whw - 0.3, st.waist_y - 0.6), (cx + self.whw + 0.3, st.waist_y - 0.6),
                           (cx + self.hhw + (2.6 if vrsta == 'suknja' else 1.6) * self.sb, hem), (cx - self.hhw - (2.6 if vrsta == 'suknja' else 1.6) * self.sb, hem)])
                self.add(sk, C, 'tijelo', 'donji', big=True,
                         extra=[(sk & ~shift(sk, 0, -2), boja2 or Cd)] if boja2 else [])
                if CV.detalji >= 3:   # ukrasni porub
                    R_ = CV.R
                    pb = (sk & ~ishift(sk, 0, -3 * R_)) & ishift(sk, 0, -2 * R_)
                    self.add(zrno(pb & (((CV.XX + CV.YY) % 2) == 0)), light(C, 0.35) if boja2 is None else hx(boja2), 'tijelo', 'donji', ol=False, sh=None)
                fold = sym(rect(cx - self.hhw * 0.5, st.hip_y + 2, cx - self.hhw * 0.5, hem - 2))
                self.add(fold & sk, Cd, 'tijelo', 'donji', ol=False, sh=None)
            else:
                sk, _ = self.skirt_s(hem - st.crotch_y, top=self.yw - 0.6)
                self.add(sk, C, 'tijelo', 'donji', big=True, extra=[(sk & ~shift(sk, 0, -2), boja2)] if boja2 else [])
            return
        frac = (0, 0.6) if vrsta == 'kratke' else (0, 1.0)
        wadd = {'tajice': 0.0, 'siroke': 1.0, 'kratke': 1.0}.get(vrsta, 0.6)
        flare = 1.4 * self.sb if vrsta == 'siroke' else 0.0
        jeans = vrsta == 'traperice'
        if not self.side:
            legs = self.leg_f_mask(frac=frac, w_add=wadd, flare=flare) & (CV.PCY < st.ankle_y + 0.6)
            m = self.pelvis_f() | legs
            self.add(m, C, 'tijelo', 'donji', big=True)
            self.det_pants_f(vrsta, C, m)
            # šav između nogu i detalji
            cx = self.cx
            self.add(rect(cx - 0.5, st.waist_y + 1, cx - 0.5, st.crotch_y) & m, Cd, 'tijelo', 'donji', ol=False, sh=None)
            if jeans:
                seam = sym(taper((self.leg['hip'][0] - st.thigh_w * 0.32, st.hip_y), (self.leg['ank'][0] - st.ankle_w * 0.3, st.ankle_y), 0.8, 0.8)) & erode(m)
                self.add(seam, light(C, 0.25), 'tijelo', 'donji', ol=False, sh=None)
                cuffm = m & (CV.PCY > st.ankle_y - 1.0 * self.sb)
                self.add(cuffm, light(C, 0.15), 'tijelo', 'donji', ol=False, sh=None)
                if CV.detalji >= 2:   # dijagonalno tkanje
                    self.add(erode(m) & (((CV.IX + CV.IY) % 4) == 0) & (CV.PCY < st.ankle_y - 1.0 * self.sb), light(C, 0.1), 'tijelo', 'donji', ol=False, sh=None)
            if vrsta == 'kratke':
                self.add(m & ~shift(m, 0, -1) & (CV.PCY > st.crotch_y), Cd, 'tijelo', 'donji', ol=False, sh=None)
            self.add(rect(0, st.waist_y - 0.6, st.W, st.waist_y + 0.4 * self.sb) & m, Cd, 'tijelo', 'donji', ol=False, sh=None)
        else:
            for leg, pas, col in ((self.fl, 'daleko', far(C)), (self.nl, 'tijelo', C)):
                lm = self.leg_s_mask(leg, frac=frac, w_add=wadd, flare=flare) & (CV.PCY < self.HY + leg[2][1] + 0.6)
                if pas == 'tijelo':
                    lm |= self.pelvis_s()
                self.add(lm, col, pas, 'donji', big=(pas == 'tijelo'))
                self.det_pants_s(vrsta, col, lm, leg, pas)
                if jeans:
                    hip, knee, ank = leg
                    seam = self.T((hip[0] + 0.1, hip[1] + 1), (knee[0] + 0.2, knee[1]), 0.8) | self.T((knee[0] + 0.2, knee[1]), (ank[0] + 0.2, ank[1]), 0.8)
                    self.add(seam & erode(lm), light(col, 0.25), pas, 'donji', ol=False, sh=None)
                    if CV.detalji >= 2:   # dijagonalno tkanje
                        self.add(erode(lm) & (((CV.IX + CV.IY) % 4) == 0) & ~seam, light(col, 0.1), pas, 'donji', ol=False, sh=None)
                if vrsta == 'kratke':
                    self.add(lm & ~shift(lm, 0, -1) & (self.BY > 2), dark(col, 0.8), pas, 'donji', ol=False, sh=None)

    # =================================================================== OBUĆA
    def r_obuca(self, vrsta, boja='#3a2a22', boja2='#3f6d4a'):
        st, C = self.st, hx(boja)
        sb = self.sb
        sole_c = '#f2f2f2' if vrsta == 'tenisice' else dark(C, 0.55)
        if not self.side:
            ax, ay = self.leg['ank']
            sw = st.ankle_w / 2 + 0.9
            g = self.ground
            top = ay - (0.8 if vrsta != 'cizme' else (st.ankle_y - st.knee_y) * -0.38)
            if vrsta in ('cizme', 'cizme_carape'):
                top = ay - (st.ankle_y - st.knee_y) * (0.38 if vrsta == 'cizme' else 0.18)
            shoe = poly([(ax - sw + 0.3, top), (ax + sw - 0.3, top), (ax + sw + 0.5, g - 1.6 * sb), (ax + sw + 0.3, g),
                         (ax - sw - 0.3, g), (ax - sw - 0.5, g - 1.6 * sb)])
            if vrsta == 'cizme_carape':
                sock = taper(self.leg['knee'], (ax, ay), st.knee_w + 0.3, st.ankle_w + 0.4) & (CV.PCY > st.knee_y + 1.5 * sb)
                self.add(sym(sock), boja2, 'tijelo', 'obuca', k=1, extra=[(rect(0, st.knee_y + 1.5 * sb, st.W, st.knee_y + 2.4 * sb), light(hx(boja2), 0.3))])
            if vrsta == 'sandale':
                straps = shoe & ((np.abs(CV.PCY - (g - st.foot_h * 0.55)) < 0.6 * sb) | (CV.PCY > g - 1.0 * sb))
                self.add(sym(straps), C, 'tijelo', 'obuca', k=1, sh=None, ol=False)
                return
            sole = (CV.PCY > g - 1.1 * sb)
            ext = [(sole, sole_c)]
            if vrsta == 'tenisice':
                ext.append((pts([(ax - 1, ay + 0.5), (ax, ay + 0.5), (ax - 1, ay + 1.5 + (sb > 1.2)), (ax, ay + 1.5 + (sb > 1.2))]), '#f2f2f2'))
                ext.append(((CV.PCY > g - 1.1 * sb - 1) & (CV.PCY <= g - 1.1 * sb), boja2))
            if vrsta in ('cizme', 'cizme_carape'):
                ext.append((rect(0, top, st.W, top + 0.6 * sb), dark(C, 0.75)))
            self.add(sym(shoe), C, 'tijelo', 'obuca', k=1, extra=ext)
            self.det_shoe_f(vrsta, C, shoe, ax, ay, top)
            if CV.detalji >= 2:   # utori na đonu
                ut = sym(shoe) & (CV.PCY > g - 0.6 * sb) & ((CV.IX % 3) == 0)
                self.add(ut, dark(hx(sole_c), 0.7), 'tijelo', 'obuca', ol=False, sh=None)
            if CV.detalji:   # sjaj na vrhu cipele
                sj = ell(ax - sw * 0.28, g - 1.1 * sb - 1.0, 0.85, 0.38) & erode(shoe)
                self.add(sym(sj), light(C, 0.5), 'tijelo', 'obuca', ol=False, sh=None)
        else:
            for leg, pas in ((self.fl, 'daleko'), (self.nl, 'tijelo')):
                col = far(C) if pas == 'daleko' else C
                hip, knee, ank = leg
                ax, ay = ank
                fw, fh = st.ankle_w, st.foot_h
                foot = [(ax + fw * 0.45, ay - 1.0), (ax + fw * 1.2, ay + fh * 0.45), (ax + fw * 1.25, ay + fh - 0.4), (ax - fw * 0.7, ay + fh - 0.4), (ax - fw * 0.6, ay - 1.0)]
                if vrsta in ('cizme', 'cizme_carape'):
                    t = 0.38 if vrsta == 'cizme' else 0.18
                    kt = lerp(ank, knee, t)
                    shaft = self.T(kt, ank, st.ankle_w + 1.2 + (st.knee_w - st.ankle_w) * t, st.ankle_w + 1.2)
                    m = self.P(foot) | shaft
                else:
                    m = self.P(foot)
                if vrsta == 'cizme_carape':
                    sk = self.T(lerp(knee, ank, 0.12), ank, st.knee_w + 0.3, st.ankle_w + 0.4)
                    self.add(sk, far(boja2) if pas == 'daleko' else boja2, pas, 'obuca', k=1)
                sole = (self.BY > ay + fh - 1.4 * sb)
                if vrsta == 'sandale':
                    straps = m & (sole | (np.abs(self.BY - (ay + fh * 0.2)) < 0.6 * sb))
                    self.add(straps, col, pas, 'obuca', ol=False, sh=None)
                    continue
                ext = [(sole, sole_c if pas == 'tijelo' else far(sole_c))]
                if vrsta == 'tenisice':
                    ext.append((self.P(foot) & (np.abs(self.BY - (ay + 0.6)) < 0.6) & (self.BX > ax), '#f2f2f2' if pas == 'tijelo' else far('#f2f2f2')))
                self.add(m, col, pas, 'obuca', k=1, extra=ext)
                self.det_shoe_s(vrsta, col, m, ank, pas)
                if CV.detalji >= 2 and pas == 'tijelo':   # utori na đonu
                    ut = m & (self.BY > ay + fh - 0.9 * sb) & ((CV.IX % 3) == 0)
                    self.add(ut, dark(hx(sole_c), 0.7), pas, 'obuca', ol=False, sh=None)
                if CV.detalji and pas == 'tijelo':   # sjaj na vrhu cipele
                    sj = self.E(ax + fw * 0.75, ay + fh * 0.3, 0.85, 0.38) & erode(m) & ~sole
                    self.add(sj, light(col, 0.5), pas, 'obuca', ol=False, sh=None)

    # ============================================================== POKRIVALO
    def r_pokrivalo(self, vrsta, boja='#c0392b', boja2=None, skoljka=False):
        st, C = self.st, hx(boja)
        G = 'glava'
        sc, sb = self.sc, self.sb
        e = st.hair_e
        C2 = hx(boja2) if boja2 is not None else dark(C, 0.78)
        if not self.side:
            hx_, hy_, rx, ry, cx = self.hx, self.hy, self.rx, self.ry, self.cx
            U, V = self.U, self.V
            if vrsta == 'siltercica':
                dome = ell(hx_, hy_ - 0.05 * ry, rx + e * 0.9, ry + e * 0.9) & (V < -0.32)
                self.add(dome, C, G, 'pokrivalo', k=2 if st.key != 'C' else 1, hl='l' if st.hl else None)
                seam = dome & (np.abs(CV.PCX - hx_) < 0.6)
                self.add(seam, dark(C, 0.8), G, 'pokrivalo', ol=False, sh=None)
                bill = ell(hx_, hy_ - 0.3 * ry, rx + e + 1.2 * sc, 0.17 * ry + 0.6) & (CV.PCY > hy_ - 0.38 * ry)
                self.add(bill, C2, G, 'pokrivalo', k=1, sh='b')
                if CV.detalji >= 3:
                    yt = hy_ - 0.05 * ry - (ry + e * 0.9)
                    self.add(ell(hx_, yt + 0.5, 1.4, 0.75), dark(C, 0.75), G, 'pokrivalo', k=1, sh=None)
                    self.add(sym(disc(hx_ - rx * 0.45, hy_ - ry * 0.85, 0.42)) & dome, dark(C, 0.6), G, 'pokrivalo', ol=False, sh=None)
                    sv = sym(bez((hx_ - rx * 0.15, yt + 1.2), (hx_ - rx * 0.55, hy_ - ry * 0.9), (hx_ - rx * 0.65, hy_ - ry * 0.42), 0.5, 0.5)) & erode(dome)
                    self.add(sv, dark(C, 0.85), G, 'pokrivalo', ol=False, sh=None)
                    self.add(erode(bill) & ~ishift(erode(bill), 0, -CV.T) & ((CV.IX // max(1, CV.R // 2)) % 3 != 2), light(C2, 0.3), G, 'pokrivalo', ol=False, sh=None)
            elif vrsta == 'sesir':
                crown = poly([(hx_ - rx * 0.72, hy_ - ry * 1.45), (hx_ + rx * 0.72, hy_ - ry * 1.45), (hx_ + rx * 0.82, hy_ - ry * 0.62), (hx_ - rx * 0.82, hy_ - ry * 0.62)])
                band = crown & (CV.PCY > hy_ - ry * 0.82)
                self.add(crown, C, G, 'pokrivalo', k=2, extra=[(band, dark(C, 0.65))])
                brim = ell(hx_, hy_ - ry * 0.55, rx * 1.75, ry * 0.2 + 0.5)
                self.add(brim, C, G, 'pokrivalo', k=2, sh2='b')
                if CV.detalji >= 3:
                    self.add(band & ~ishift(band, 0, CV.T), light(dark(C, 0.65), 0.35), G, 'pokrivalo', ol=False, sh=None)
                    rub = erode(brim) & ~ishift(erode(brim), 0, -CV.T) & ((CV.IX // max(1, CV.R // 2)) % 3 != 2)
                    self.add(rub, light(C, 0.25), G, 'pokrivalo', ol=False, sh=None)
                if skoljka:
                    self.shell_mark(hx_ - 1, hy_ - ry * 1.15, G, 'pokrivalo')
            elif vrsta == 'kapa':
                dome = ell(hx_, hy_ - 0.1 * ry, rx + e, ry + e) & (V < -0.25)
                fold = dome & (V > -0.48)
                rib = fold & ((CV.XX % 2) == 0)
                self.add(dome, C, G, 'pokrivalo', k=2 if st.key != 'C' else 1, extra=[(rib, dark(C, 0.8))])
                pom = disc(hx_, hy_ - ry - e - 1.2 * sc, 1.6 * sc + 0.5)
                self.add(pom, C2 if boja2 else '#f4f4f4', G, 'pokrivalo', k=1)
                if CV.detalji >= 3:
                    pr = dome & (V > -0.78) & (V < -0.66)
                    self.add(pr, '#f4f4f4' if boja2 is None else C2, G, 'pokrivalo', ol=False, sh=None)
                    self.add(zrno(erode(pom) & (((CV.XX * 2 + CV.YY) % 3) == 0)), dark(hx(C2 if boja2 else '#f4f4f4'), 0.88), G, 'pokrivalo', ol=False, sh=None)
            elif vrsta == 'kacket':
                cap = ell(hx_, hy_ - 0.15 * ry, rx + e * 0.9, ry * 0.95) & (V < -0.4)
                self.add(cap, C, G, 'pokrivalo', k=1)
                bill = ell(hx_, hy_ - 0.42 * ry, rx + e + 0.6, 0.12 * ry + 0.6) & (CV.PCY > hy_ - 0.47 * ry)
                self.add(bill, dark(C, 0.8), G, 'pokrivalo', k=1, sh=None)
                if CV.detalji >= 3:
                    self.add(ell(hx_, hy_ - 0.15 * ry - ry * 0.95 + 0.6, 1.2, 0.6), dark(C, 0.7), G, 'pokrivalo', k=1, sh=None)
                    self.add(bez((hx_ - rx * 0.8, hy_ - ry * 0.55), (hx_, hy_ - ry * 0.72), (hx_ + rx * 0.8, hy_ - ry * 0.55), 0.5, 0.5) & erode(cap), dark(C, 0.82), G, 'pokrivalo', ol=False, sh=None)
            elif vrsta == 'likakapa':
                cyl = rect(hx_ - rx * 0.85, hy_ - ry * 1.32, hx_ + rx * 0.85 - 1, hy_ - ry * 0.62)
                cyl &= ~(pts([(hx_ - rx * 0.85, hy_ - ry * 1.32), (hx_ + rx * 0.85 - 1, hy_ - ry * 1.32)]))
                top = cyl & (CV.PCY < hy_ - ry * 1.12)
                self.add(cyl, '#2a2226', G, 'pokrivalo', k=1, extra=[(top, C)])
                fr = rect(hx_ + rx * 0.85 - 1, hy_ - ry * 1.05, hx_ + rx * 0.85 - 1 + sc, hy_ - ry * 0.6)
                self.add(fr, '#2a2226', G, 'pokrivalo', ol=False, sh=None)
                if CV.detalji >= 3:
                    self.add(zrno(top & erode(top) & (((CV.XX + CV.YY) % 3) == 0)), '#e8c547', G, 'pokrivalo', ol=False, sh=None)
            elif vrsta == 'kaciga':
                dome = ell(hx_, hy_ - 0.1 * ry, rx + e + 0.8, ry + e + 0.6) & (V < 0.3)
                dome &= ~((V > -0.18) & (np.abs(U) < 0.82))
                visor = dome & (V > -0.5) & (np.abs(U) < 0.82)
                self.add(dome, C, G, 'pokrivalo', k=2 if st.key not in ('C', 'S') else 1, extra=[(visor, '#5a1a1a')])
                if CV.detalji >= 3:
                    self.add(bez((hx_ - rx * 0.75, hy_ - ry * 0.55), (hx_ - rx * 0.55, hy_ - ry * 1.15), (hx_ + rx * 0.1, hy_ - ry * 1.3), 0.7, 0.5) & erode(dome) & ~visor, light(C, 0.6), G, 'pokrivalo', ol=False, sh=None)
                    ot = M()
                    for dx_ in (-0.35, 0.0, 0.35):
                        ot |= taper((hx_ + rx * dx_, hy_ - ry * 1.12), (hx_ + rx * dx_, hy_ - ry * 0.85), 0.6, 0.6)
                    self.add(ot & dome & ~visor, dark(C, 0.6), G, 'pokrivalo', ol=False, sh=None)
            elif vrsta in ('veo', 'marama', 'kukuljica'):
                face = ell(hx_, hy_ + 0.1 * ry, rx * 0.8, ry * 0.86) & (CV.PCY > hy_ - 0.55 * ry)
                if vrsta == 'veo':
                    outer = ell(hx_, hy_ - 0.05 * ry, rx + e * 1.4, ry + e * 1.2) | rect(hx_ - rx - e * 1.4, hy_, hx_ + rx + e * 1.4 - 1, st.sh_y + 1)
                    self.add(rect(hx_ - rx - e * 1.6, hy_ - 0.2 * ry, hx_ + rx + e * 1.6 - 1, st.sh_y + (st.waist_y - st.sh_y) * 0.4), C, 'ledja', 'pokrivalo', k=2)
                    self.add(outer & ~face, C, G, 'pokrivalo', k=2, hl='l' if st.hl else None)
                    coif = (dilate(dilate(face)) & ~face & ~(CV.PCY > hy_ + 0.6 * ry)) | (ell(hx_, hy_ - 0.55 * ry, rx * 0.95, ry * 0.18))
                    self.add(coif & ell(hx_, hy_, rx + e * 1.4, ry + e * 1.4), WHITE, G, 'pokrivalo', k=1)
                    wimple = ell(hx_, hy_ + ry * 1.1, rx * 0.95, ry * 0.32)
                    self.add(wimple, WHITE, G, 'pokrivalo', k=1)
                    if CV.detalji >= 2:
                        self.nabori_vela(outer & ~face & ~coif, C, hx_, hy_, rx, ry, e * 1.4, st.sh_y + 1)
                elif vrsta == 'marama':
                    outer = ell(hx_, hy_ - 0.05 * ry, rx + e * 1.1, ry + e) & (CV.PCY < hy_ + 0.9 * ry)
                    scm = outer & ~face
                    ext = []
                    if boja2 is not None:
                        ext = [(scm & dilate(face), boja2)]
                    else:
                        ext = [(scm & ((((CV.XX + CV.YY) % 4) == 0)), light(C, 0.25))]
                    self.add(scm, C, G, 'pokrivalo', k=2, extra=ext)
                    knot = ell(hx_, hy_ + ry * 1.0, rx * 0.32, ry * 0.18) | ell(hx_ + rx * 0.25, hy_ + ry * 1.2, rx * 0.18, ry * 0.2)
                    self.add(knot, C, G, 'pokrivalo', k=1, extra=[(knot, boja2)] if boja2 else [])
                    if CV.detalji >= 2:   # nabori od čvora prema tjemenu
                        nb = M()
                        for k_ in (0.45, 0.8):
                            nb |= bez((hx_ - rx * 0.25, hy_ + ry * 0.95), (hx_ - rx * (0.6 + k_ * 0.4), hy_ + ry * 0.75), (hx_ - rx - e * k_, hy_ + ry * (0.05 + 0.25 * k_)), 0.55, 0.4)
                        self.add(sym(nb) & erode(scm), dark(C, 0.8), G, 'pokrivalo', ol=False, sh=None)
                else:  # kukuljica
                    outer = ell(hx_, hy_ - 0.05 * ry, rx + e * 1.6, ry + e * 1.4) | rect(hx_ - rx - e * 1.6, hy_, hx_ + rx + e * 1.6 - 1, hy_ + ry)
                    self.add(rect(hx_ - rx - e * 1.6, hy_ - 0.3 * ry, hx_ + rx + e * 1.6 - 1, st.sh_y + 2), C, 'ledja', 'pokrivalo', k=2)
                    self.add(outer & ~face, C, G, 'pokrivalo', k=2, hl='l' if st.hl else None)
                    self.add(dilate(face) & ~face & outer, dark(C, 0.7), G, 'pokrivalo', ol=False, sh=None)
                    if CV.detalji >= 2:
                        self.nabori_vela(outer & ~dilate(face), C, hx_, hy_, rx, ry, e * 1.6, hy_ + ry)
                    cape = self.capelet_f()
                    self.add(cape, C, 'ruka', 'pokrivalo', k=2, sh2='b')
        else:
            hc, vc, rx, ry = self.hcx, self.hcy, self.rxs, self.ry
            Us, Vs = self.Us, self.Vs
            sw = self.sw
            if vrsta == 'siltercica':
                dome = self.E(hc - 0.3, vc - 0.1 * ry, rx + e * 0.9, ry + e * 0.9) & (Vs < -0.32)
                self.add(dome, C, G, 'pokrivalo', k=2 if st.key != 'C' else 1)
                bill = self.P([(hc + rx * 0.55, vc - 0.42 * ry), (hc + rx * 1.55 + 0.6, vc - 0.38 * ry), (hc + rx * 1.55 + 0.6, vc - 0.38 * ry + 1.2 * sc), (hc + rx * 0.55, vc - 0.2 * ry)])
                self.add(bill, C2, G, 'pokrivalo', k=1, sh='b')
            elif vrsta == 'sesir':
                crown = self.P([(hc - rx * 0.62, vc - ry * 1.45), (hc + rx * 0.72, vc - ry * 1.45), (hc + rx * 0.82, vc - ry * 0.62), (hc - rx * 0.72, vc - ry * 0.62)])
                self.add(crown, C, G, 'pokrivalo', k=2, extra=[(self.BY > vc - ry * 0.82, dark(C, 0.65))])
                brim = self.P([(hc - rx * 1.6, vc - ry * 0.66), (hc + rx * 1.75, vc - ry * 0.66), (hc + rx * 1.85, vc - ry * 0.5), (hc - rx * 1.7, vc - ry * 0.5)])
                self.add(brim, C, G, 'pokrivalo', k=2, sh2='b')
                if skoljka:
                    self.shell_mark(self.HX + hc + rx * 0.35, self.HY + vc - ry * 1.15, G, 'pokrivalo')
            elif vrsta == 'kapa':
                dome = self.E(hc - 0.3, vc - 0.15 * ry, rx + e, ry + e) & (Vs < -0.25)
                self.add(dome, C, G, 'pokrivalo', k=2 if st.key != 'C' else 1, extra=[(dome & (Vs > -0.48) & ((CV.XX % 2) == 0), dark(C, 0.8))])
                self.add(self.D(hc - 0.3 * rx, vc - ry - e - 1.2 * sc, 1.6 * sc + 0.5), C2 if boja2 else '#f4f4f4', G, 'pokrivalo', k=1)
            elif vrsta == 'kacket':
                m = self.P([(hc - rx * 1.0, vc - ry * 1.12), (hc + rx * 0.6, vc - ry * 1.2), (hc + rx * 1.1, vc - ry * 0.75),
                            (hc + rx * 1.65, vc - ry * 0.5), (hc + rx * 1.6, vc - ry * 0.32), (hc - rx * 1.05, vc - ry * 0.32)])
                self.add(m, C, G, 'pokrivalo', k=1)
            elif vrsta == 'likakapa':
                cyl = self.P([(hc - rx * 0.55, vc - ry * 1.32), (hc + rx * 0.75, vc - ry * 1.32), (hc + rx * 0.75, vc - ry * 0.62), (hc - rx * 0.55, vc - ry * 0.62)])
                self.add(cyl, '#2a2226', G, 'pokrivalo', k=1, extra=[(self.BY < vc - ry * 1.12, C)])
                fr = self.P([(hc - rx * 0.55, vc - ry * 1.05), (hc - rx * 0.75 - sc, vc - ry * 0.75), (hc - rx * 0.75 - sc, vc - ry * 0.55), (hc - rx * 0.55, vc - ry * 0.7)])
                self.add(fr, '#2a2226', G, 'pokrivalo', ol=False, sh=None)
            elif vrsta == 'veo':
                m = self.P([(hc - rx * 0.2, vc - ry * 1.28), (hc + rx * 0.7, vc - ry * 1.22), (hc + rx * 1.1, vc - ry * 0.8), (hc + rx * 0.16, vc - ry * 0.72),
                            (hc + rx * 0.08, vc + ry * 0.85), (hc - rx * 0.1, vc + ry * 1.3), (-0.3 * self.Dsh, self.ys + (self.yw - self.ys) * 0.35),
                            (-0.75 * self.Dsh + sw, self.ys + (self.yw - self.ys) * 0.7), (-0.8 * self.Dsh + sw * 0.5, self.ys - 1), (hc - rx * 1.2, vc + ry * 0.2), (hc - rx * 1.05, vc - ry * 0.9)])
                self.add(m, C, G, 'pokrivalo', k=2)
                band = self.T((hc + rx * 0.3, vc - ry * 0.85), (hc + rx * 0.2, vc + ry * 0.85), 1.1 * sc + 0.6)
                self.add(band, WHITE, G, 'pokrivalo', k=1, sh=None)
                wim = self.P([(hc + rx * 0.2, vc + ry * 0.82), (hc + rx * 1.1, vc + ry * 0.82), (hc + rx * 0.95, vc + ry * 1.45), (hc - rx * 0.1, vc + ry * 1.45)])
                self.add(wim, WHITE, G, 'pokrivalo', k=1)
            elif vrsta == 'marama':
                m = self.P([(hc - rx * 0.2, vc - ry * 1.25), (hc + rx * 0.7, vc - ry * 1.2), (hc + rx * 1.12, vc - ry * 0.75), (hc + rx * 0.3, vc - ry * 0.7),
                            (hc + rx * 0.24, vc + ry * 0.75), (hc + rx * 0.8, vc + ry * 1.0), (hc + rx * 0.5, vc + ry * 1.22), (hc - rx * 0.2, vc + ry * 0.95),
                            (hc - rx * 0.85, vc + ry * 0.8), (hc - rx * 1.15, vc), (hc - rx * 0.95, vc - ry * 0.85)])
                tail = self.P([(hc - rx * 0.85, vc + ry * 0.6), (hc - rx * 1.4 + sw, vc + ry * 1.05), (hc - rx * 1.0, vc + ry * 1.2)])
                ext = []
                if boja2 is not None:
                    ext = [(m & ~shift(m, -1, 0) & (self.BX > hc), boja2), (m & ~shift(m, 0, -1), boja2)]
                else:
                    ext = [((((CV.XX + CV.YY) % 4) == 0), light(C, 0.25))]
                self.add(m | tail, C, G, 'pokrivalo', k=2, extra=ext)
            elif vrsta == 'kaciga':
                dome = self.E(hc - 0.2, vc - 0.1 * ry, rx + e + 0.8, ry + e + 0.6) & (Vs < 0.3)
                dome &= ~((self.BX > hc + 0.1 * rx) & (Vs > -0.18))
                visor = dome & (Vs > -0.5) & (self.BX > hc + 0.2 * rx)
                self.add(dome, C, G, 'pokrivalo', k=1 if st.key in ('C', 'S') else 2, extra=[(visor, '#5a1a1a')])
            elif vrsta == 'kukuljica':
                m = self.P([(hc - rx * 0.15, vc - ry * 1.38), (hc + rx * 0.62, vc - ry * 1.32), (hc + rx * 1.18, vc - ry * 0.9), (hc + rx * 0.22, vc - ry * 0.78),
                            (hc + rx * 0.12, vc + ry * 0.62), (hc + rx * 0.8, vc + ry * 1.05), (hc - rx * 0.5, vc + ry * 1.2), (hc - rx * 1.2, vc + ry * 0.95),
                            (hc - rx * 1.25, vc), (hc - rx * 0.95, vc - ry * 1.0)])
                self.add(m, C, G, 'pokrivalo', k=2)
                self.add(self.capelet_s(), C, 'ruka', 'pokrivalo', k=2, sh2='b')

    def nabori_vela(self, m, C, hx_, hy_, rx, ry, e, y_end):
        """Okomiti nabori na velu ili kukuljici sa strane lica (sprijeda)."""
        nb = M()
        for f_ in (0.35, 0.75):
            x_ = hx_ - rx - e * f_
            nb |= bez((x_ + 0.6, hy_ - ry * 0.35), (x_ - 0.4, (hy_ + y_end) / 2), (x_ + 0.2, y_end - 0.5), 0.55, 0.45)
        self.add(sym(nb) & erode(m), dark(C, 0.68), 'glava', 'pokrivalo', ol=False, sh=None)

    # ================================================================= OGRTAČ
    def capelet_f(self):
        st, cx = self.st, self.cx
        y0, y1 = st.sh_y - 1.5, st.sh_y + (st.waist_y - st.sh_y) * 0.6
        w = self.shw + st.upper_w + 0.8
        return poly([(cx - st.nhw - 1.5, y0), (cx + st.nhw + 1.5, y0), (cx + w, st.sh_y + 2.5), (cx + w + 0.6, y1), (cx - w - 0.6, y1), (cx - w, st.sh_y + 2.5)])

    def capelet_s(self):
        ys, yw = self.ys, self.yw
        y1 = ys + (yw - ys) * 0.6
        return self.P([(-0.7 * self.Dsh, ys - 1.5), (0.45 * self.Dsh, ys - 1.5), (0.75 * self.Dsh, ys + 2.5), (0.8 * self.Dsh, y1),
                       (-0.82 * self.Dsh, y1 + 0.5), (-0.85 * self.Dsh, ys + 2.5)])

    def shell_mark(self, x, y, pas, slot):
        s = max(1, int(round(self.sc)))
        x, y = int(x), int(y)
        if s == 1:
            p = [(x + 1, y), (x, y + 1), (x + 1, y + 1), (x + 2, y + 1), (x, y + 2), (x + 1, y + 2), (x + 2, y + 2)]
            self.add(pts(p), SHELL, pas, slot, sh=None)
        else:
            m = ell(x + 2.5, y + 2.8, 2.6, 2.3) & (CV.PCY > y + 0.6) | rect(x + 1.5, y + 4.5, x + 3.5, y + 5.5)
            ribs = m & (((CV.XX - x) % 2) == 1) & (CV.PCY < y + 4.6)
            self.add(m, SHELL, pas, slot, sh=None, extra=[(ribs, '#d8c8a0')])

    def r_ogrtac(self, vrsta, boja='#7a5636', skoljka=False):
        st, C = self.st, hx(boja)
        sb = self.sb
        if not self.side:
            cx = self.cx
            if vrsta == 'pelerina':
                cape = self.capelet_f()
                self.add(cape, C, 'ruka', 'ogrtac', k=2, sh2='b', hl='l' if st.hl else None)
                self.add(dilate(rect(cx - 0.5, st.sh_y - 1, cx - 0.5, st.sh_y + 4 * sb)) & cape & False if False else M(), C, 'ruka', 'ogrtac')
                if CV.detalji >= 3:   # kopča i uzica na vratu
                    self.add(taper((cx - 1.6 * sb, st.sh_y - 0.4), (cx + 1.6 * sb, st.sh_y - 0.4), 0.55, 0.55) & cape, '#e8dcc0', 'ruka', 'ogrtac', ol=False, sh=None)
                    self.add(disc(cx - 0.5, st.sh_y + 0.3, 0.95), GOLD, 'ruka', 'ogrtac', k=1, sh=None)
                if skoljka:
                    self.shell_mark(cx - self.shw * 0.6, st.sh_y + 2 * sb, 'ruka', 'ogrtac')
            elif vrsta == 'plast':
                w0, w1 = self.shw + st.upper_w + 1.5, self.shw + st.upper_w + 4 * sb
                cl = poly([(cx - st.nhw - 2, st.sh_y - 1.5), (cx + st.nhw + 2, st.sh_y - 1.5), (cx + w0, st.sh_y + 2), (cx + w1, st.ankle_y - 6 * sb),
                           (cx - w1, st.ankle_y - 6 * sb), (cx - w0, st.sh_y + 2)])
                self.add(cl, C, 'iza', 'ogrtac', k=2)
                self.add(sym(rect(cx - st.nhw - 1.5, st.sh_y - 1, cx - st.nhw - 0.5, st.sh_y)), GOLD, 'tijelo', 'ogrtac', ol=False, sh=None)
                if CV.detalji >= 3:   # lančić između kopči i nabori plašta
                    self.add(zrno(pts([(x_, st.sh_y + 0.2 + 0.25 * abs(x_ - cx + 0.5)) for x_ in np.arange(cx - st.nhw - 0.5, cx + st.nhw - 0.4, 1.0)])), GOLD, 'tijelo', 'ogrtac', ol=False, sh=None)
                    nb = M()
                    for f_ in (0.55, 0.85):
                        nb |= bez((cx - w0 * f_, st.sh_y + 4), (cx - w1 * f_ * 0.95, (st.sh_y + st.ankle_y) / 2), (cx - w1 * f_, st.ankle_y - 6.5 * sb), 0.55, 0.5)
                    self.add(sym(nb) & erode(cl), dark(C, 0.78), 'iza', 'ogrtac', ol=False, sh=None)
            elif vrsta == 'isusov':
                # lenta preko prsa
                sash = poly([(cx + self.shw * 0.55, st.sh_y - 1.2), (cx + self.shw + 0.6, st.sh_y + 0.6), (cx - self.whw * 0.4, st.hip_y + 1.5 * sb),
                             (cx - self.hhw - 0.4, st.hip_y + 0.8 * sb)])
                self.add(sash, C, 'tijelo', 'ogrtac', k=2)
                a = self.arm
                w = st.upper_w + 2.2 * sb
                drape = mirror(poly([(a['sh'][0] - w / 2, st.sh_y - 0.8), (a['sh'][0] + w / 2 + 0.6, st.sh_y - 0.8), (a['sh'][0] + w / 2 + 0.6, st.knee_y + 2),
                                     (a['sh'][0] - w / 2 - 0.4, st.knee_y + 4 * sb)]))
                self.add(drape, C, 'ruka', 'ogrtac', k=2)
                if CV.detalji >= 3:   # nabori na plaštu preko ruke
                    nb = M()
                    for f_ in (-0.2, 0.25):
                        x_ = a['sh'][0] + w * f_
                        nb |= bez((x_, st.sh_y + 2), (x_ + 0.6, (st.sh_y + st.knee_y) / 2), (x_ + 0.1, st.knee_y + 1), 0.55, 0.5)
                    self.add(mirror(nb) & erode(drape), dark(C, 0.8), 'ruka', 'ogrtac', ol=False, sh=None)
                back = poly([(cx - self.shw - 1, st.sh_y), (cx + self.shw + 1, st.sh_y), (cx + self.shw + 2.5 * sb, st.knee_y), (cx - self.shw - 2.5 * sb, st.knee_y)])
                self.add(back, dark(C, 0.88), 'iza', 'ogrtac', k=2)
        else:
            ys, yw = self.ys, self.yw
            sw = self.sw
            if vrsta == 'pelerina':
                self.add(self.capelet_s(), C, 'ruka', 'ogrtac', k=2, sh2='b')
                if skoljka:
                    self.shell_mark(self.HX + 0.25 * self.Dsh, self.HY + ys + 2 * sb, 'ruka', 'ogrtac')
            elif vrsta == 'plast':
                cl = self.P(self.sjed([(-0.4 * self.Dsh, ys - 1.5), (0.2 * self.Dsh, ys - 1.5), (-0.2 * self.Dsh, ys + 4 * sb), (-0.4 * self.Dh, (st.knee_y - st.crotch_y) * 0.8),
                             (-1.15 * self.Dh + sw * 1.5, (st.knee_y - st.crotch_y) * 1.05), (-1.25 * self.Dh + sw * 1.2, (st.knee_y - st.crotch_y) * 0.3), (-0.9 * self.Dsh, ys + (yw - ys) * 0.5),
                             (-0.7 * self.Dsh, ys)]))
                self.add(cl, C, 'iza', 'ogrtac', k=2)
            elif vrsta == 'isusov':
                back = self.P(self.sjed([(-0.4 * self.Dsh, ys - 1.2), (0.15 * self.Dsh, ys - 1.2), (-0.25 * self.Dsh, ys + 4 * sb), (-0.4 * self.Dh, (st.knee_y - st.crotch_y) * 0.6),
                               (-1.0 * self.Dh + sw * 1.2, (st.knee_y - st.crotch_y) * 0.85), (-1.1 * self.Dh + sw, 0), (-0.85 * self.Dsh, ys + (yw - ys) * 0.5), (-0.65 * self.Dsh, ys)]))
                self.add(back, C, 'iza', 'ogrtac', k=2)
                sash = self.P([(-0.55 * self.Dsh, ys - 0.8), (-0.05 * self.Dsh, ys - 0.8), (0.47 * self.Dw, yw + 1), (0.47 * self.Dh, self.yh + 1.5 * sb),
                               (0.1 * self.Dh, self.yh + 1.5 * sb), (-0.58 * self.Dsh, ys + (yw - ys) * 0.55)])
                self.add(sash & dilate(self.torso_s(wide=0.6)), C, 'tijelo', 'ogrtac', k=2)

    # ================================================================== RUKSAK
    def r_ruksak(self, vrsta, boja='#d35f3a', boja2='#3a5f9a', skoljka=False):
        st, C = self.st, hx(boja)
        sb = self.sb
        Cd = dark(C, 0.75)
        if not self.side:
            cx = self.cx
            if vrsta in ('mali', 'veliki'):
                sx0 = cx - self.shw * 0.55
                straps = sym(rect(sx0, st.sh_y - 0.5, sx0 + max(1, sb * 1.6) - 0.01, st.waist_y - 1.5 * sb))
                self.add(straps, Cd, 'tijelo', 'ruksak', k=1, sh=None)
                if st.key != 'C':
                    self.add(sym(rect(sx0, st.waist_y - 3 * sb, sx0 + sb * 1.6 - 0.01, st.waist_y - 2.2 * sb)), '#c8c8c8', 'tijelo', 'ruksak', ol=False, sh=None)
                if CV.detalji >= 2:   # prsni remen s kopčom
                    yb = st.sh_y + 3.4 * sb
                    rem = rect(sx0 + sb * 1.6, yb, st.W - 1 - sx0 - sb * 1.6, yb + 0.5 * sb) & self.torso_f(st.hip_y, wide=0.3)
                    self.add(rem, Cd, 'tijelo', 'ruksak', ol=False, sh=None)
                    self.add(ell(cx, yb + 0.3 * sb, 1.1 * sb, 0.7 * sb), '#d8d8dc', 'tijelo', 'ruksak', k=1, sh=None)
                if vrsta == 'veliki':
                    pack = rect(cx - self.shw - 1, st.sh_y - 4 * sb, cx + self.shw, st.waist_y + 2)
                    self.add(pack, C, 'ledja', 'ruksak', k=2)
                    roll = ell(cx, st.sh_y - 5.5 * sb, self.shw + 2, 2.2 * sb + 0.4)
                    self.add(roll, boja2, 'ledja', 'ruksak', k=2, sh2='b', extra=[(roll & ((CV.XX % max(2, int(3 * sb))) == 0), dark(hx(boja2), 0.8))])
            elif vrsta == 'torba':
                strap = poly([(cx - self.shw + 1, st.sh_y - 1), (cx - self.shw + 1 + 1.6 * sb, st.sh_y - 1), (cx + self.hhw + 0.5, st.hip_y), (cx + self.hhw - 1.1 * sb, st.hip_y)])
                self.add(strap & self.torso_f(st.hip_y, wide=0.3), '#6a4a2a', 'tijelo', 'ruksak', ol=False, sh=None)
                bag = rect(cx + self.hhw - 2.5 * sb, st.hip_y - 1, cx + self.hhw + 2.4 * sb, st.hip_y + 5 * sb)
                self.add(bag, C, 'ispred', 'ruksak', k=1, extra=[(bag & (CV.PCY < st.hip_y + 1.2 * sb), Cd)])
                if CV.detalji >= 3:
                    bx_ = cx + self.hhw - 0.05 * sb
                    self.add(rect(bx_ - 0.6, st.hip_y + 0.8 * sb, bx_ + 0.6, st.hip_y + 1.8 * sb) & bag, '#d8c890', 'ispred', 'ruksak', k=1, sh=None)
                    sv = erode(bag) & (np.abs(CV.PCY - (st.hip_y + 2.6 * sb)) < 0.3) & ((CV.IX // max(1, CV.R // 2)) % 3 != 2)
                    self.add(sv, light(C, 0.3), 'ispred', 'ruksak', ol=False, sh=None)
                if skoljka:
                    self.shell_mark(cx + self.hhw - 1.2 * sb, st.hip_y + 1.6 * sb, 'ispred', 'ruksak')
        else:
            ys, yw = self.ys, self.yw
            back = -0.56 * self.Dsh
            if vrsta == 'mali':
                pk = self.P([(back - 5.5 * sb, ys + 0.5), (back - 1, ys), (back + 0.3, ys + 1.5), (back + 0.3, yw - 0.5), (back - 1, yw + 0.5),
                             (back - 5.5 * sb, yw), (back - 6.5 * sb, yw - 1.5), (back - 6.5 * sb, ys + 2)])
                self.add(pk, C, 'ledja', 'ruksak', k=2, extra=[(np.abs(self.BY - (ys + (yw - ys) * 0.35)) < 0.5 * sb, Cd)])
            elif vrsta == 'veliki':
                pk = self.P([(back - 7.5 * sb, ys - 2.5 * sb), (back - 1, ys - 3 * sb), (back + 0.3, ys - 1), (back + 0.3, yw + 2), (back - 1, yw + 3 * sb),
                             (back - 7.5 * sb, yw + 2.5 * sb), (back - 8.5 * sb, yw + 1), (back - 8.5 * sb, ys - 1)])
                self.add(pk, C, 'ledja', 'ruksak', k=2, extra=[(np.abs(self.BY - (ys + (yw - ys) * 0.3)) < 0.5 * sb, Cd)])
                roll = self.E(back - 4 * sb, ys - 4.6 * sb, 5 * sb, 2.3 * sb)
                self.add(roll, boja2, 'ledja', 'ruksak', k=1, sh2='b')
            if vrsta in ('mali', 'veliki') and CV.detalji >= 2:   # patentni zatvarač s privjeskom
                d_ = 5.0 if vrsta == 'mali' else 7.0
                y0_, y1_ = (ys + 1.0, yw - 0.8) if vrsta == 'mali' else (ys - 2.0 * sb, yw + 1.5 * sb)
                zip_ = self.T((back - d_ * sb, y0_), (back - (d_ + 0.4) * sb, y1_), 0.55) & pk
                self.add(zip_ & ((CV.IY % 2) == 0), light(C, 0.45), 'ledja', 'ruksak', ol=False, sh=None)
                self.add(zip_ & ((CV.IY % 2) == 1), dark(C, 0.6), 'ledja', 'ruksak', ol=False, sh=None)
                self.add(self.E(back - d_ * sb - 0.6, y0_ + 1.6, 0.45, 0.85), '#d8d8dc', 'ledja', 'ruksak', ol=False, sh=None)
            if vrsta in ('mali', 'veliki'):
                s1 = self.T((back + 0.5, ys + 0.2), (0.25 * self.Dsh, ys - 0.2), 1.2 * sb) | self.T((0.25 * self.Dsh, ys - 0.2), (0.38 * self.Dsh, yw - 1.5 * sb), 1.2 * sb)
                self.add(s1 & dilate(self.torso_s(wide=0.6)), Cd, 'tijelo', 'ruksak', ol=False, sh=None)
            elif vrsta == 'torba':
                s1 = self.T((-0.45 * self.Dsh, ys - 0.2), (0.35 * self.Dh, self.yh - 1), 1.2 * sb)
                self.add(s1 & self.torso_s(wide=0.3), '#6a4a2a', 'tijelo', 'ruksak', ol=False, sh=None)
                bag = self.P([(-0.15 * self.Dh, self.yh - 1), (0.5 * self.Dh, self.yh - 1), (0.55 * self.Dh, self.yh + 5 * sb), (-0.1 * self.Dh, self.yh + 5 * sb)])
                self.add(bag, C, 'ispred', 'ruksak', k=1, extra=[(self.BY < self.yh + 0.5 * sb, Cd)])
                if skoljka:
                    self.shell_mark(self.HX + 0.05 * self.Dh, self.HY + self.yh + 1.2 * sb, 'ispred', 'ruksak')

    # ================================================================ REKVIZIT
    def r_rekvizit(self, vrsta, boja='#7a5230'):
        st, C = self.st, hx(boja)
        sb, sc = self.sb, self.sc
        I = 'ispred'
        sw_ = max(1.6, 1.4 * sb)
        if not self.side:
            x, y = self.arm['hd']
            sx = x - 0.5
            top = self.hy - self.ry - 1.5 * sc if st.key != 'A' else self.hy + self.ry * 0.8
            if vrsta == 'hodanje':
                m = rect(sx - sw_ / 2, y - 1, sx + sw_ / 2 - 0.01, self.ground - 1) | rect(sx - sw_ / 2, y - 2.2 * sb, sx + 3.2 * sb, y - 1.2 * sb)
            elif vrsta == 'planinarski':
                m = rect(sx - 0.5, y - 3 * sb, sx + 0.49, self.ground - 1)
                self.add(m, '#b8bcc6', I, 'rekvizit', k=1, sh=None)
                self.add(rect(sx - 0.8 * sb, y - 3 * sb, sx + 0.8 * sb, y + 0.5), '#2a2a30', I, 'rekvizit', ol=False, sh=None)
                return
            else:
                m = rect(sx - sw_ / 2, top, sx + sw_ / 2 - 0.01, self.ground - 1)
            if vrsta == 'pastirski':
                hook = taper((sx, top), (sx, top - 3 * sc), sw_, sw_) | taper((sx, top - 3 * sc), (sx + 3.5 * sc, top - 4 * sc), sw_, sw_) | taper((sx + 3.5 * sc, top - 4 * sc), (sx + 4.5 * sc, top - 1 * sc), sw_, sw_)
                m |= hook
            self.add(m, C, I, 'rekvizit', k=1, extra=[(m & (((CV.YY * 7) % 11) == 0) & (CV.PCY > top + 2), dark(C, 0.8))])
            if CV.detalji >= 2:   # žila drveta i dva čvora
                zila = taper((sx - sw_ * 0.2, top + 1.5), (sx - sw_ * 0.2, self.ground - 2.5), 0.5, 0.5) & ((CV.YY % 9) < 6)
                L_ = self.ground - top
                cv_ = ell(sx + 0.15, top + L_ * 0.38, 0.55, 0.4) | ell(sx + 0.15, top + L_ * 0.72, 0.55, 0.4)
                self.add(zila & m, light(C, 0.32), I, 'rekvizit', ol=False, sh=None)
                self.add(cv_ & m, dark(C, 0.6), I, 'rekvizit', ol=False, sh=None)
            if vrsta == 'jakovski':
                g = ell(sx - 2.2 * sc, top + 6 * sc, 1.7 * sc, 2.6 * sc) | ell(sx - 2.0 * sc, top + 2.8 * sc, 1.0 * sc, 1.3 * sc)
                self.add(g, '#c8742c', I, 'rekvizit', k=1)
                if CV.detalji >= 3:   # odsjaj i uzica oko vrata tikvice
                    self.add(ell(sx - 2.8 * sc, top + 5.2 * sc, 0.5 * sc, 1.0 * sc) & g, '#f0b070', I, 'rekvizit', ol=False, sh=None)
                    self.add(taper((sx - 3.0 * sc, top + 4.0 * sc), (sx - 1.0 * sc, top + 4.0 * sc), 0.55, 0.55) & g, '#6a4a2a', I, 'rekvizit', ol=False, sh=None)
                self.add(rect(sx - 2.0 * sc, top + 1.0 * sc, sx - 2.0 * sc, top + 1.8 * sc), '#6a4a2a', I, 'rekvizit', ol=False, sh=None)
        else:
            if self.pose != 'stap':
                return
            hx_, hy_ = self.narm['hd']
            GB = self.GB
            top_y = self.hcy - self.ry - 1.5 * sc if st.key != 'A' else self.hcy + self.ry * 1.05
            if vrsta == 'planinarski':
                kk = -0.22
                t = (hx_ + kk * (-3 * sb), hy_ - 3 * sb)
                b = (hx_ + kk * (GB - hy_), GB)
                self.add(self.T(t, b, 1.5), '#b8bcc6', I, 'rekvizit', k=1, sh=None)
                self.add(self.T((hx_ + 0.2, hy_ - 3.2 * sb), (hx_, hy_ + 0.5), 1.8 * sb), '#2a2a30', I, 'rekvizit', ol=False, sh=None)
            elif vrsta == 'hodanje':
                kk = 0.12
                b = (hx_ + kk * (GB - hy_), GB)
                m = self.T((hx_, hy_ - 1), b, sw_) | self.T((hx_ - 0.5, hy_ - 1.5 * sb), (hx_ + 3.5 * sb, hy_ - 1.5 * sb), sw_)
                self.add(m, C, I, 'rekvizit', k=1)
            else:
                kk = -0.05
                t = (hx_ - kk * (hy_ - top_y), top_y)
                b = (hx_ + kk * (GB - hy_), GB)
                m = self.T(t, b, sw_)
                if vrsta == 'pastirski':
                    tx, ty = t
                    m |= self.T((tx, ty), (tx + 0.5 * sc, ty - 3 * sc), sw_) | self.T((tx + 0.5 * sc, ty - 3 * sc), (tx + 3.5 * sc, ty - 4 * sc), sw_) | self.T((tx + 3.5 * sc, ty - 4 * sc), (tx + 4.5 * sc, ty - 1 * sc), sw_)
                self.add(m, C, I, 'rekvizit', k=1, sh='r')
                if CV.detalji >= 2:   # žila drveta i dva čvora
                    (tx, ty), (bx_, by_) = t, b
                    zila = self.T((tx - sw_ * 0.2, ty + 1.5), (bx_ - sw_ * 0.2, by_ - 2.5), 0.5) & ((CV.YY % 9) < 6)
                    cv_ = self.E(tx + (bx_ - tx) * 0.38 + 0.15, ty + (by_ - ty) * 0.38, 0.55, 0.4) | self.E(tx + (bx_ - tx) * 0.72 + 0.15, ty + (by_ - ty) * 0.72, 0.55, 0.4)
                    self.add(zila & m, light(C, 0.32), I, 'rekvizit', ol=False, sh=None)
                    self.add(cv_ & m, dark(C, 0.6), I, 'rekvizit', ol=False, sh=None)
                if vrsta == 'jakovski':
                    tx, ty = t
                    self.add(self.E(tx + 2.0 * sc, ty + 6 * sc, 1.7 * sc, 2.6 * sc) | self.E(tx + 1.9 * sc, ty + 2.8 * sc, 1.1 * sc, 1.3 * sc), '#c8742c', I, 'rekvizit', k=1)

    # ================================================================= U RUCI
    def r_u_ruci(self, vrsta, boja='#7a1f2b'):
        st = self.st
        sb = self.sb
        I = 'ispred'
        if not self.side:
            x, y = self.arm['hd']
            x = st.W - x  # desna ruka (s gledateljeve desne)
            if vrsta == 'krunica':
                bead = '#6a3e2a'
                n = 5 if st.key == 'C' else 7
                p = [(x - 0.5 + (i % 2), y + 1.6 * sb + i * 1.0 * sb) for i in range(n)]
                self.add(pts(p), bead, I, 'u_ruci', ol=False, sh=None)
                cxp, cyp = x - 0.5, y + 1.6 * sb + n * sb
                s = max(1, int(round(sb)))
                cr = rect(cxp, cyp, cxp + s - 1, cyp + 3 * s) | rect(cxp - s, cyp + s, cxp + 2 * s - 1, cyp + 2 * s - 1)
                self.add(cr, '#e0c050', I, 'u_ruci', k=1, sh=None)
                if CV.detalji >= 2:
                    self.sjaj_krunice(pts(p), bead, cr, '#e0c050', I)
            elif vrsta == 'knjiga':
                bk = rect(x - 2 * sb, y - 4 * sb, x + 1.6 * sb, y + 1.2 * sb)
                self.add(bk, boja, I, 'u_ruci', k=1, extra=[(bk & (CV.PCY < y - 4 * sb + 1), '#efe3c2'), (bk & (np.abs(CV.PCX - x) < 0.6) & (CV.PCY > y - 2.5 * sb) & (CV.PCY < y - 0.5), GOLD)])
                if CV.detalji >= 3:   # listovi i vrpca
                    ls = bk & (CV.PCY < y - 4 * sb + 1) & ((CV.IX % 2) == 0)
                    self.add(ls, '#cfc2a0', I, 'u_ruci', ol=False, sh=None)
                    self.add(taper((x + 0.9 * sb, y + 1.0 * sb), (x + 1.1 * sb, y + 3.0 * sb), 0.6, 0.5), '#c8323a', I, 'u_ruci', ol=False, sh=None)
        else:
            hx_, hy_ = self.narm['hd']
            if vrsta == 'krunica' and self.pose == 'slobodno':
                n = 4 if st.key == 'C' else 6
                p = [(self.HX + hx_ - (i % 2), self.HY + hy_ + 1.5 * sb + i * sb) for i in range(n)]
                self.add(pts(p), '#6a3e2a', I, 'u_ruci', ol=False, sh=None)
                cxp, cyp = self.HX + hx_, self.HY + hy_ + 1.5 * sb + n * sb
                s = max(1, int(round(sb)))
                cr = rect(cxp, cyp, cxp + s - 1, cyp + 3 * s) | rect(cxp - s, cyp + s, cxp + 2 * s - 1, cyp + 2 * s - 1)
                self.add(cr, '#e0c050', I, 'u_ruci', k=1, sh=None)
                if CV.detalji >= 2:
                    self.sjaj_krunice(pts(p), '#6a3e2a', cr, '#e0c050', I)
            elif vrsta == 'knjiga' and self.pose == 'knjiga':
                bx, by = self.HX + hx_, self.HY + hy_
                bk = rect(bx - 1.2 * sb, by - 4.5 * sb, bx + 2.4 * sb, by + 0.5)
                self.add(bk, boja, I, 'u_ruci', k=1, sh='r', extra=[(bk & (CV.PCX > bx + 2.4 * sb - 1), '#efe3c2')])
                self.add(disc(bx, by, st.hand_r * 0.9), 'skin', I, 'u_ruci') if False else None

    def sjaj_krunice(self, zrna, boja_z, cr, boja_k, pas, slot='u_ruci'):
        """Svaka zrnca krunice dobije svijetlu točkicu, a križ svijetli gornji i lijevi rub i bijelu iskru u sredini."""
        if zrna.any():
            self.add(zrna & ((CV.IX % CV.R) == 0) & ((CV.IY % CV.R) == 0), light(hx(boja_z), 0.5), pas, slot, ol=False, sh=None)
        rub = cr & (~ishift(cr, 0, CV.T) | ~ishift(cr, CV.T, 0))
        self.add(rub, light(hx(boja_k), 0.55), pas, slot, ol=False, sh=None)
        ys_, xs_ = np.nonzero(cr)
        if len(ys_):
            # iskra na sjecištu krakova
            yc, xc = int(np.median(ys_)), int(np.median(xs_))
            isk = M()
            isk[max(0, yc - 1):yc + 1, max(0, xc - 1):xc + 1] = True
            self.add(isk & cr, '#ffffff', pas, slot, ol=False, sh=None)

    # =========================================================== POJAS / VRAT
    def r_pojas(self, vrsta, boja='#5a3a22'):
        st, C = self.st, hx(boja)
        sb = self.sb
        T = 'tijelo'
        cord = vrsta == 'uze'
        col = '#efe8d8' if cord else C
        if not self.side:
            cx = self.cx
            w = self.whw + 0.9
            band = rect(cx - w, st.waist_y - 0.6 * sb, cx + w - 1, st.waist_y + (0.6 if cord else 1.0) * sb)
            self.add(band, col, T, 'pojas', k=1, ol=not cord or st.key != 'C', sh=None if cord else 'r')
            if cord:
                strand = rect(cx - w * 0.45, st.waist_y + sb, cx - w * 0.45 + max(1, sb) - 0.01, st.knee_y - 2 * sb)
                knots = strand & ((((CV.YY - int(st.waist_y)) % max(3, int(4 * sb))) == 0))
                self.add(strand, col, T, 'pojas', ol=st.key != 'C', sh=None, extra=[(knots, '#c8bea8')])
            else:
                bk = rect(cx - 1.0 * sb, st.waist_y - 0.6 * sb, cx + 1.0 * sb - 0.01, st.waist_y + 1.0 * sb)
                self.add(bk, GOLD, T, 'pojas', k=1, sh=None, ol=st.key != 'C')
                if CV.detalji >= 2:
                    yc = st.waist_y + 0.2 * sb
                    rup = M()
                    for dx_ in (2.2, 3.6, 5.0):
                        rup |= disc(cx + dx_ * sb, yc, 0.32)
                    self.add(rup & band, dark(C, 0.5), T, 'pojas', ol=False, sh=None)
                    self.add(bk & ~ishift(bk, CV.T, 0) & ~ishift(bk, 0, CV.T), light(hx(GOLD), 0.6), T, 'pojas', ol=False, sh=None)
                    self.add(taper((cx + 0.1, st.waist_y - 0.3 * sb), (cx + 0.1, st.waist_y + 0.7 * sb), 0.5, 0.5) & bk, dark(hx(GOLD), 0.6), T, 'pojas', ol=False, sh=None)
        else:
            band = self.torso_s(wide=0.7) & (self.BY > self.yw - 0.6 * sb) & (self.BY < self.yw + (0.6 if cord else 1.0) * sb)
            self.add(band, col, T, 'pojas', ol=False, sh=None)
            if cord:
                nh, nk, na = self.nl
                self.add(self.T((0.4 * self.Dw, self.yw + 0.5), (0.45 * self.Dw + 0.05 * nk[0] * 3, (st.knee_y - st.crotch_y) - 2), max(1.0, sb)), col, T, 'pojas', ol=False, sh=None)
            else:
                self.add(band & (self.BX > 0.3 * self.Dw), GOLD, T, 'pojas', ol=False, sh=None)
                if CV.detalji >= 2:
                    zl = band & (self.BX > 0.3 * self.Dw)
                    self.add(zl & ~ishift(zl, 0, CV.T), light(hx(GOLD), 0.6), T, 'pojas', ol=False, sh=None)
                    rup = M()
                    for dx_ in (0.0, -1.4, -2.8):
                        rup |= self.D(0.3 * self.Dw - 1.2 + dx_, self.yw + 0.2 * sb, 0.32)
                    self.add(rup & band, dark(C, 0.5), T, 'pojas', ol=False, sh=None)

    def r_vrat(self, vrsta, boja='#c8323a', boja2='#f0c040'):
        st = self.st
        sb = self.sb
        T = 'tijelo'
        if not self.side:
            cx = self.cx
            if vrsta == 'marama':
                tri = poly([(cx - st.nhw - 2.5 * sb, st.sh_y - 1.2), (cx + st.nhw + 2.5 * sb, st.sh_y - 1.2), (cx, st.sh_y + 4.5 * sb)])
                self.add(tri, boja, T, 'vrat', k=1, extra=[(tri & (CV.PCY < st.sh_y - 1.2 + 1.0 * sb), boja2)])
                if CV.detalji >= 3:
                    nb = sym(bez((cx - st.nhw - 1.2 * sb, st.sh_y), (cx - 1.2 * sb, st.sh_y + 1.5 * sb), (cx - 0.4, st.sh_y + 3.5 * sb), 0.5, 0.45))
                    self.add(nb & erode(tri), dark(hx(boja), 0.78), T, 'vrat', ol=False, sh=None)
                self.add(ell(cx, st.sh_y + 1.2 * sb, 1.1 * sb + 0.3, 0.9 * sb + 0.3), '#7a5030', T, 'vrat', k=1, sh=None)
            elif vrsta == 'kriz':
                s = max(1, int(round(sb)))
                x0, y0 = int(cx) - s, int(st.sh_y + 2.5 * sb)
                cr = rect(x0 + 0.01, y0, x0 + 2 * s - 0.99 + 0.0, y0 + 4 * s) | rect(x0 - s, y0 + s, x0 + 3 * s - 1, y0 + 2 * s - 1)
                self.add(cr, '#d8dde6', T, 'vrat', k=1, sh=None, ol=st.key != 'C')
                if CV.detalji >= 2:
                    self.sjaj_krunice(M(), None, cr, '#d8dde6', T, 'vrat')
            elif vrsta == 'kolarin':
                self.add(rect(cx - 1.0 * sb, st.sh_y - 1.2, cx + 1.0 * sb - 0.01, st.sh_y - 0.2 + 0.3 * sb), '#ffffff', T, 'vrat', ol=False, sh=None)
        else:
            ys = self.ys
            if vrsta == 'marama':
                tri = self.P([(-0.6 * self.Dsh, ys - 1.2), (-0.05 * self.Dsh, ys - 1.2), (-0.38 * self.Dsh, ys + 4.5 * sb)])
                self.add(tri, boja, T, 'vrat', k=1)
                self.add(self.P([(0.1 * self.Dsh, ys - 1.4), (0.42 * self.Dsh, ys - 1.4), (0.42 * self.Dsh, ys + 1.5 * sb), (0.1 * self.Dsh, ys + 0.8 * sb)]), boja, T, 'vrat', ol=False, sh=None)
            elif vrsta == 'kriz':
                s = max(1, int(round(sb)))
                x0, y0 = int(self.HX + 0.42 * self.Dsh), int(self.HY + ys + 2.5 * sb)
                cr = rect(x0, y0, x0 + s - 1, y0 + 4 * s) | rect(x0 - s, y0 + s, x0 + 2 * s - 1, y0 + 2 * s - 1)
                self.add(cr, '#d8dde6', T, 'vrat', ol=False, sh=None)
                if CV.detalji >= 2:
                    self.sjaj_krunice(M(), None, cr, '#d8dde6', T, 'vrat')
            elif vrsta == 'kolarin':
                self.add(self.P([(0.2 * self.Dsh, ys - 1.6), (0.42 * self.Dsh, ys - 1.6), (0.42 * self.Dsh, ys + 0.2), (0.2 * self.Dsh, ys + 0.2)]), '#ffffff', T, 'vrat', ol=False, sh=None)

    def r_pregaca(self, vrsta, boja='#efe3c2', boja2='#e0d0a8', duga=True):
        st = self.st
        sb = self.sb
        end = st.ankle_y - 4 * sb if duga else st.knee_y - 1
        if not self.side:
            cx = self.cx
            ap = poly([(cx - self.whw * 0.62, st.waist_y - 0.5), (cx + self.whw * 0.62, st.waist_y - 0.5), (cx + self.hhw * 0.8, end), (cx - self.hhw * 0.8, end)])
        elif self.spec.get('kind') == 'seat':
            # pregača leži u krilu i pada niz potkoljenice, samo s prednje strane
            sk, _ = self.skirt_s(end - st.crotch_y, top=self.yw - 0.5)
            ap = sk & (self.BX > 0.05 * self.Dw)
        else:
            nh, nk, na = self.nl
            fh, fk, fa = self.fl
            fx = max(nk[0], fk[0], 0.5 * self.Dh) + 1.5 * sb
            ap = self.P([(0.05 * self.Dw, self.yw - 0.5), (0.48 * self.Dw, self.yw - 0.5), (fx, end - st.crotch_y), (fx - 4.5 * sb, end - st.crotch_y)])
        self.add(ap, boja, 'tijelo', 'pregaca', k=1, extra=[((CV.YY % max(3, int(4 * sb))) == 0, boja2)])
        if CV.detalji >= 3:   # čipka na donjem rubu i vrpce oko struka
            R_ = CV.R
            pb = (ap & ~ishift(ap, 0, -2 * R_)) & ishift(ap, 0, -R_)
            self.add(zrno(pb & ((CV.XX % 2) == 0)), '#fffaf0', 'tijelo', 'pregaca', ol=False, sh=None)
            if not self.side:
                cx = self.cx
                vr = sym(taper((cx - self.whw * 0.62, st.waist_y - 0.2), (cx - self.whw * 1.05, st.waist_y + 0.3), 0.7, 0.6))
                self.add(vr, hx(boja2), 'tijelo', 'pregaca', ol=False, sh=None)

    def r_aureola(self, vrsta='aureola', boja='#f5d76e'):
        st = self.st
        w = 1.6 if st.key == 'C' else 2.2
        if not self.side:
            r = self.rx * 1.7 + 1
            m = disc(self.hx, self.hy - 0.05 * self.ry, r) & ~disc(self.hx, self.hy - 0.05 * self.ry, r - w)
        else:
            r = self.rxs * 1.75 + 1
            cxh, cyh = self.HX + self.hcx - self.rxs * 0.25, self.HY + self.hcy
            m = disc(cxh, cyh, r) & ~disc(cxh, cyh, r - w)
        self.add(m, boja, 'iza', 'aureola', ol=False, sh=None, extra=[(m & (CV.PCY < (self.hy if not self.side else self.HY + self.hcy) - 1), light(hx(boja), 0.4))])
        if CV.detalji >= 2:   # svijetli unutarnji rub i četiri iskrice
            cx_, cy_ = (self.hx, self.hy - 0.05 * self.ry) if not self.side else (cxh, cyh)
            unut = disc(cx_, cy_, r - w + 0.55) & ~disc(cx_, cy_, r - w)
            self.add(unut & (CV.PCY < cy_ + r * 0.2), light(hx(boja), 0.65), 'iza', 'aureola', ol=False, sh=None)
            isk = M()
            for a in (-2.35, -1.2, -0.35, 3.6):
                px_, py_ = cx_ + math.cos(a) * (r - w / 2), cy_ + math.sin(a) * (r - w / 2)
                isk |= taper((px_ - 1.1, py_), (px_ + 1.1, py_), 0.5, 0.5) | taper((px_, py_ - 1.1), (px_, py_ + 1.1), 0.5, 0.5)
            if self.f:   # Gospa: kruna od dvanaest zvjezdica uz aureolu
                zv, sr = M(), M()
                for i in range(12):
                    a = math.radians(-212 + i * 244 / 11)
                    px_, py_ = cx_ + math.cos(a) * (r + 0.4), cy_ + math.sin(a) * (r + 0.4)
                    zv |= poly([(px_ + (1.7 if j % 2 == 0 else 0.7) * math.cos(math.radians(-90 + j * 36)),
                                 py_ + (1.7 if j % 2 == 0 else 0.7) * math.sin(math.radians(-90 + j * 36))) for j in range(10)])
                    sr |= disc(px_, py_, 0.45)
                self.add(zv, '#ffd84a', 'iza', 'aureola', ol=False, sh=None)
                self.add(sr & zv, '#fffbe8', 'iza', 'aureola', ol=False, sh=None)
            else:
                self.add(isk, '#fffbe8', 'iza', 'aureola', ol=False, sh=None)
