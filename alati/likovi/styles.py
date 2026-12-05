"""Tri stila likova: A (chibi), B (realno), C (klasik)."""


import copy


class Style:
    def __init__(self, **kw):
        self.__dict__.update(kw)
        self.cx = self.W / 2
        self.hy_base = self.hy

    def variant(self, sex):
        """Kopija stila s mjerama za zadani spol (sex_over)."""
        v = copy.copy(self)
        ov = getattr(self, 'sex_over', {}).get(sex, {})
        for k, val in ov.items():
            if k == 'dy':
                continue
            cur = getattr(v, k, None)
            if isinstance(cur, dict):
                d = dict(cur)
                d[sex] = val
                setattr(v, k, d)
            else:
                setattr(v, k, val)
        for k, d in ov.get('dy', {}).items():
            setattr(v, k, getattr(v, k) + d)
        v.hy_base = self.hy
        v.oy = int(round(v.hy - self.hy))
        return v


STYLES = {
    # Krupna glava, velike oči
    'A': Style(
        key='A', ime='Chibi', W=64, H=96,
        hy=31.0, rx=15.0, ry=15.0, jaw=1.0, chin=1.0, ear=(1.6, 2.6, 4.0), hair_e=2.4, vf=-0.22,
        nhw=3.0, sh_y=48.0, shw={'m': 10.0, 'f': 9.2}, waist_y=60.0, whw={'m': 8.2, 'f': 7.0},
        hip_y=66.0, hhw={'m': 8.8, 'f': 9.4}, crotch_y=67.5, hdx={'m': 4.3, 'f': 4.5},
        knee_y=79.0, ankle_y=88.5, foot_h=5.5, thigh_w=7.6, knee_w=6.6, ankle_w=5.8,
        arm_y=51.0, elbow_y=58.5, wrist_y=65.0, upper_w=5.2, fore_w=4.8, hand_r=2.9,
        k=3, hl=True, side_hx=29, head_dx=1.8, side_rx=0.9, breath_y=60, deep=True,
        sex_over={
            'm': dict(shw=10.8, whw=8.8, hhw=8.6, nhw=3.4, upper_w=5.7, fore_w=5.3, hand_r=3.0,
                      thigh_w=8.0, knee_w=7.0, ankle_w=6.0, jaw=1.0),
            'f': dict(shw=8.4, whw=6.2, hhw=9.8, hdx=4.6, nhw=2.6, upper_w=4.6, fore_w=4.2, hand_r=2.6,
                      thigh_w=7.6, knee_w=6.0, ankle_w=5.0, rx=14.6, ry=14.8, jaw=0.94,
                      dy=dict(hy=2.0, sh_y=2.0, arm_y=2.0, elbow_y=1.8, wrist_y=1.5, waist_y=1.5, hip_y=1.0,
                              crotch_y=1.0, knee_y=0.5, breath_y=1.5)),
        },
    ),
    # Realnije proporcije, detaljno lice
    'B': Style(
        key='B', ime='Realno', W=64, H=96,
        hy=16.0, rx=6.6, ry=7.4, jaw=0.86, chin=1.1, ear=(1.2, 1.8, 0.6), hair_e=1.4, vf=-0.45,
        nhw=2.8, sh_y=27.5, shw={'m': 11.2, 'f': 9.4}, waist_y=43.0, whw={'m': 8.8, 'f': 6.8},
        hip_y=50.0, hhw={'m': 9.0, 'f': 9.8}, crotch_y=52.5, hdx={'m': 4.6, 'f': 4.9},
        knee_y=71.0, ankle_y=89.0, foot_h=5.0, thigh_w=8.0, knee_w=6.2, ankle_w=4.8,
        arm_y=30.0, elbow_y=41.5, wrist_y=52.0, upper_w=4.8, fore_w=4.2, hand_r=2.5,
        k=3, hl=True, side_hx=28, head_dx=1.4, side_rx=0.92, breath_y=42,
    ),
    # Novi: oblik glave i vrat kao B, oči kao A, malo veća glava
    'D': Style(
        key='D', ime='Novi', W=64, H=96,
        hy=19.0, rx=9.2, ry=9.6, jaw=0.86, chin=1.1, ear=(1.5, 2.3, 1.2), hair_e=1.8, vf=-0.42,
        nhw=3.0, sh_y=33.5, shw={'m': 10.8, 'f': 9.2}, waist_y=47.5, whw={'m': 8.6, 'f': 6.6},
        hip_y=54.0, hhw={'m': 8.8, 'f': 9.6}, crotch_y=56.5, hdx={'m': 4.5, 'f': 4.8},
        knee_y=73.5, ankle_y=89.0, foot_h=5.0, thigh_w=7.8, knee_w=6.0, ankle_w=4.8,
        arm_y=35.8, elbow_y=46.2, wrist_y=55.8, upper_w=4.7, fore_w=4.1, hand_r=2.5,
        k=3, hl=True, side_hx=28, head_dx=1.6, side_rx=0.92, breath_y=46,
        beard_v=0.62, beard_u=0.88, deep=True,
        sex_over={
            'm': dict(shw=12.0, whw=9.2, hhw=8.8, hdx=4.7, nhw=3.5, upper_w=5.4, fore_w=4.7, hand_r=2.8,
                      thigh_w=8.4, knee_w=6.6, ankle_w=5.1, jaw=0.93, chin=1.12),
            'f': dict(shw=8.4, whw=5.8, hhw=10.2, hdx=5.0, nhw=2.5, upper_w=4.0, fore_w=3.6, hand_r=2.2,
                      thigh_w=7.8, knee_w=5.4, ankle_w=4.2, rx=8.9, ry=9.4, jaw=0.8, chin=1.05,
                      dy=dict(hy=3.0, sh_y=3.0, arm_y=3.0, elbow_y=2.8, wrist_y=2.2, waist_y=2.2, hip_y=1.2,
                              crotch_y=1.2, knee_y=0.6, breath_y=2.2)),
        },
    ),
    # Isti format kao prije (48x64), detaljnije
    'C': Style(
        key='C', ime='Klasik', W=48, H=64,
        hy=14.5, rx=6.3, ry=6.8, jaw=0.94, chin=1.0, ear=(1.0, 1.6, 0.4), hair_e=1.2, vf=-0.36,
        nhw=2.2, sh_y=22.0, shw={'m': 8.0, 'f': 7.0}, waist_y=32.0, whw={'m': 7.0, 'f': 5.4},
        hip_y=36.0, hhw={'m': 7.2, 'f': 7.6}, crotch_y=37.5, hdx={'m': 3.4, 'f': 3.6},
        knee_y=48.0, ankle_y=58.5, foot_h=3.5, thigh_w=5.8, knee_w=4.8, ankle_w=3.8,
        arm_y=24.0, elbow_y=31.0, wrist_y=37.0, upper_w=3.6, fore_w=3.2, hand_r=1.8,
        k=2, hl=False, side_hx=21, head_dx=1.4, side_rx=0.9, breath_y=33,
    ),
}

# Mali chibi za scenu na putu (oko 30 px visok)
STYLES['S'] = Style(
    key='S', ime='Mali chibi', W=24, H=36,
    hy=11.4, rx=5.6, ry=5.6, jaw=1.0, chin=1.0, ear=(0.6, 1.0, 1.4), hair_e=1.0, vf=-0.25,
    nhw=1.2, sh_y=18.0, shw={'m': 4.0, 'f': 3.4}, waist_y=22.2, whw={'m': 3.3, 'f': 2.7},
    hip_y=24.6, hhw={'m': 3.4, 'f': 3.7}, crotch_y=25.2, hdx={'m': 1.6, 'f': 1.7},
    knee_y=29.6, ankle_y=33.2, foot_h=1.8, thigh_w=2.9, knee_w=2.5, ankle_w=2.2,
    arm_y=19.2, elbow_y=22.0, wrist_y=24.4, upper_w=2.0, fore_w=1.8, hand_r=1.1,
    k=1, hl=False, side_hx=10, head_dx=0.7, side_rx=0.9, breath_y=22, deep=False,
    sex_over={
        'm': dict(shw=4.2, upper_w=2.1),
        'f': dict(shw=3.2, hhw=3.8, rx=5.4, ry=5.4, upper_w=1.8, fore_w=1.6,
                  dy=dict(hy=0.8, sh_y=0.8, arm_y=0.8, elbow_y=0.7, wrist_y=0.6, waist_y=0.6, hip_y=0.3, crotch_y=0.3, breath_y=0.6)),
    },
)

# stilovi koji se izvoze (odabrani)
EXPORT = ['A']   # A: chibi za hodanje, vozila i ormar (mali stil S više se ne izvozi)
