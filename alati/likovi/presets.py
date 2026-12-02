"""20 skinova za hodočasnika, Isus i Gospa: gotovi kompleti složeni iz ormara."""

KOZA = {
    'vrlo_svijetla': '#f8dcc0', 'svijetla': '#f3cfa8', 'srednja': '#e2aa7c', 'preplanula': '#cf9466',
}
KOSA = {
    'smeda': '#6b4226', 'tamnosmeda': '#45291a', 'crna': '#2b2127', 'plava': '#d8b25a', 'rida': '#a5492a',
    'seda': '#a9a9ad', 'bijela': '#e4e4e4',
}
OCI = {'smede': '#6a4226', 'plave': '#3f7fbf', 'zelene': '#4f8f4a', 'sive': '#7a8a96', 'tamne': '#3a2418'}


def K(boja):
    return ('koza', {'boja': KOZA[boja]})


def O(oci='smede'):
    return ('oci', {'oci': OCI[oci]})


PRESETS = [
    # ------------------------------------------------ MUŠKI
    ('m01_mladi_hodocasnik', 'Mladi hodočasnik', dict(
        spol='m', koza=K('svijetla'), lice=O('plave'), kosa=('kratka', {'boja': KOSA['smeda']}),
        gornji=('majica', {'boja': '#3a78c9'}), donji=('traperice', {'boja': '#4f6fa6'}),
        obuca=('tenisice', {'boja': '#e44a3a', 'boja2': '#ffffff'}), pokrivalo=('siltercica', {'boja': '#c0392b', 'boja2': '#9a2a20'}),
        ruksak=('mali', {'boja': '#d35f3a'}))),
    ('m02_planinar', 'Planinar', dict(
        spol='m', koza=K('srednja'), lice=O('smede'), kosa=('kratka', {'boja': KOSA['tamnosmeda']}), brada=('kratka', {'boja': KOSA['tamnosmeda']}),
        gornji=('jakna', {'boja': '#e0702f', 'boja2': '#5a5f6a'}), donji=('hlace', {'boja': '#6f7a46'}),
        obuca=('cizme', {'boja': '#6a4428'}), ruksak=('veliki', {'boja': '#3f6d4a', 'boja2': '#3a5f9a'}),
        rekvizit=('planinarski', {}))),
    ('m03_jakovski_hodocasnik', 'Jakovski hodočasnik', dict(
        spol='m', koza=K('svijetla'), lice=O('zelene'), kosa=('kratka', {'boja': KOSA['smeda']}), brada=('puna', {'boja': KOSA['smeda']}),
        gornji=('halja', {'boja': '#5d6b7d'}), pojas=('pojas', {'boja': '#4a3020'}), obuca=('sandale', {'boja': '#5a3a22'}),
        pokrivalo=('sesir', {'boja': '#6e4e30', 'skoljka': True}), ogrtac=('pelerina', {'boja': '#7a5636', 'skoljka': True}),
        rekvizit=('jakovski', {'boja': '#8a6238'}))),
    ('m04_franjevac', 'Franjevac', dict(
        spol='m', koza=K('srednja'), lice=O('smede'), kosa=('tonzura', {'boja': KOSA['tamnosmeda']}), brada=('kratka', {'boja': KOSA['tamnosmeda']}),
        gornji=('halja', {'boja': '#6e4b2f'}), pojas=('uze', {}), obuca=('sandale', {'boja': '#4a3020'}),
        u_ruci=('krunica', {}))),
    ('m05_svecenik', 'Svećenik', dict(
        spol='m', koza=K('svijetla'), lice=O('sive'), kosa=('kratka', {'boja': KOSA['crna']}),
        gornji=('halja', {'boja': '#2a2a33', 'gumbi': True}), vrat=('kolarin', {}), obuca=('cipele', {'boja': '#1e1e24'}),
        u_ruci=('knjiga', {'boja': '#7a1f2b'}))),
    ('m06_djed', 'Djed', dict(
        spol='m', koza=K('svijetla'), lice=O('plave'), kosa=('cela', {'boja': KOSA['seda']}), brada=('brkovi', {'boja': KOSA['bijela']}),
        gornji=('kosulja', {'boja': '#e8e4d8'}), prsluk=('prsluk', {'boja': '#6a4a32'}), donji=('hlace', {'boja': '#4a4a55'}),
        obuca=('cipele', {'boja': '#4a3020'}), pokrivalo=('kacket', {'boja': '#7a6a58'}), rekvizit=('hodanje', {'boja': '#7a5230'}))),
    ('m07_student', 'Student', dict(
        spol='m', koza=K('svijetla'), lice=O('tamne'), kosa=('kovrcava', {'boja': KOSA['crna']}),
        gornji=('hudica', {'boja': '#3f8f5f'}), donji=('traperice', {'boja': '#3e4f78'}),
        obuca=('tenisice', {'boja': '#2a2a2a', 'boja2': '#e44a3a'}), ruksak=('mali', {'boja': '#2e2e36'}))),
    ('m08_srednjovjekovni_hodocasnik', 'Srednjovjekovni hodočasnik', dict(
        spol='m', koza=K('srednja'), lice=O('smede'), kosa=('kratka', {'boja': KOSA['smeda']}), brada=('puna', {'boja': KOSA['smeda']}),
        gornji=('tunika', {'boja': '#4f6d3a'}), pojas=('pojas', {'boja': '#4a3020'}), donji=('tajice', {'boja': '#5a4330'}),
        obuca=('cizme', {'boja': '#3e2a1c'}), pokrivalo=('kukuljica', {'boja': '#a0322e'}), ruksak=('torba', {'boja': '#7a5a3a'}),
        rekvizit=('stap', {'boja': '#7a5230'}))),
    ('m09_pastir', 'Pastir', dict(
        spol='m', koza=K('preplanula'), lice=O('smede'), kosa=('kovrcava', {'boja': KOSA['tamnosmeda']}), brada=('puna', {'boja': KOSA['tamnosmeda']}),
        gornji=('tunika', {'boja': '#8a6a44'}), prsluk=('krzneni', {'boja': '#e9dfc6'}), pojas=('pojas', {'boja': '#4a3020'}),
        donji=('hlace', {'boja': '#5a4632'}), obuca=('sandale', {'boja': '#4a3020'}), rekvizit=('pastirski', {'boja': '#7a5230'}))),
    ('m10_narodna_nosnja', 'Hodočasnik u nošnji', dict(
        spol='m', koza=K('svijetla'), lice=O('smede'), kosa=('kratka', {'boja': KOSA['crna']}), brada=('brkovi', {'boja': KOSA['crna']}),
        gornji=('kosulja', {'boja': '#f2efe6'}), prsluk=('vezeni', {'boja': '#b8262d', 'boja2': '#e8c547'}), pojas=('pojas', {'boja': '#b8262d'}),
        donji=('siroke', {'boja': '#f2efe6'}), obuca=('cizme', {'boja': '#2a2226'}), pokrivalo=('likakapa', {'boja': '#c0262d'}))),
    # ------------------------------------------------ ŽENSKI
    ('z01_mlada_hodocasnica', 'Mlada hodočasnica', dict(
        spol='f', koza=K('svijetla'), lice=O('zelene'), kosa=('rep', {'boja': KOSA['smeda']}),
        gornji=('majica', {'boja': '#efb52c'}), donji=('traperice', {'boja': '#8fb3d9'}),
        obuca=('tenisice', {'boja': '#f2f2f2', 'boja2': '#efb52c'}), ruksak=('mali', {'boja': '#b06a3a'}))),
    ('z02_planinarka', 'Planinarka', dict(
        spol='f', koza=K('srednja'), lice=O('plave'), kosa=('pletenice', {'boja': KOSA['plava']}),
        gornji=('jakna', {'boja': '#2f8f8a', 'boja2': '#e8e4d8'}), donji=('tajice', {'boja': '#2e2e3a'}), obuca=('cizme', {'boja': '#6a4428'}),
        pokrivalo=('kapa', {'boja': '#c8323a'}), ruksak=('veliki', {'boja': '#e07a2f', 'boja2': '#7a4fa0'}),
        rekvizit=('planinarski', {}))),
    ('z03_jakovska_hodocasnica', 'Jakovska hodočasnica', dict(
        spol='f', koza=K('srednja'), lice=O('smede'), kosa=('duga', {'boja': KOSA['tamnosmeda']}),
        gornji=('haljina', {'boja': '#4f6a8a'}), pojas=('pojas', {'boja': '#4a3020'}), obuca=('sandale', {'boja': '#5a3a22'}),
        pokrivalo=('sesir', {'boja': '#7a5636', 'skoljka': True}), ogrtac=('pelerina', {'boja': '#7a5636', 'skoljka': True}),
        rekvizit=('jakovski', {'boja': '#8a6238'}))),
    ('z04_casna_sestra', 'Časna sestra', dict(
        spol='f', koza=K('svijetla'), lice=O('plave'), kosa=('kratka', {'boja': KOSA['smeda']}),
        gornji=('halja', {'boja': '#2a2a36'}), pokrivalo=('veo', {'boja': '#22222c'}), vrat=('kriz', {}),
        obuca=('cipele', {'boja': '#1e1e24'}), u_ruci=('krunica', {}))),
    ('z05_baka', 'Baka', dict(
        spol='f', koza=K('svijetla'), lice=O('sive'), kosa=('kratka', {'boja': KOSA['seda']}),
        gornji=('jakna', {'boja': '#8a2f3a', 'boja2': '#e8e4d8'}), donji=('suknja', {'boja': '#4a4a55'}),
        obuca=('cipele', {'boja': '#2a2226'}), pokrivalo=('marama', {'boja': '#3a4a7a'}), u_ruci=('krunica', {}))),
    ('z06_studentica', 'Studentica', dict(
        spol='f', koza=K('srednja'), lice=O('tamne'), kosa=('duga', {'boja': KOSA['crna']}),
        gornji=('hudica', {'boja': '#7a4fa0'}), donji=('traperice', {'boja': '#4f6fa6'}),
        obuca=('tenisice', {'boja': '#f2f2f2', 'boja2': '#7a4fa0'}), ruksak=('mali', {'boja': '#2e2e36'}))),
    ('z07_srednjovjekovna_hodocasnica', 'Srednjovjekovna hodočasnica', dict(
        spol='f', koza=K('svijetla'), lice=O('zelene'), kosa=('duga', {'boja': KOSA['rida']}),
        gornji=('haljina', {'boja': '#3f5f9f'}), pojas=('pojas', {'boja': '#6a4a2a'}), obuca=('cizme', {'boja': '#3e2a1c'}),
        pokrivalo=('kukuljica', {'boja': '#3f6a3a'}), rekvizit=('stap', {'boja': '#7a5230'}))),
    ('z08_pastirica', 'Pastirica', dict(
        spol='f', koza=K('srednja'), lice=O('smede'), kosa=('pletenice', {'boja': KOSA['smeda']}),
        gornji=('haljina_k', {'boja': '#8a5a3a'}), pregaca=('pregaca', {'boja': '#efe3c2', 'boja2': '#e0d0a8', 'duga': False}),
        obuca=('cizme_carape', {'boja': '#5a3a22', 'boja2': '#efe3c2'}), rekvizit=('pastirski', {'boja': '#7a5230'}))),
    ('z09_narodna_nosnja', 'Hodočasnica u nošnji', dict(
        spol='f', koza=K('svijetla'), lice=O('smede'), kosa=('kratka', {'boja': KOSA['crna']}),
        gornji=('bluza', {'boja': '#f4f2ea'}), prsluk=('vezeni', {'boja': '#b8262d', 'boja2': '#e8c547'}),
        donji=('suknja', {'boja': '#f4f2ea', 'boja2': '#c8323a'}), pregaca=('pregaca', {'boja': '#b8262d', 'boja2': '#e8c547'}),
        obuca=('cipele', {'boja': '#8a2a22'}), pokrivalo=('marama', {'boja': '#f4f2ea', 'boja2': '#c8323a'}))),
    ('z10_izvidjacica', 'Izviđačica', dict(
        spol='f', koza=K('vrlo_svijetla'), lice=O('tamne'), kosa=('pletenice', {'boja': KOSA['crna']}),
        gornji=('kosulja_k', {'boja': '#b5a06a'}), donji=('kratke', {'boja': '#5f6b3a'}),
        obuca=('cizme_carape', {'boja': '#6a4428', 'boja2': '#3f6d4a'}), vrat=('marama', {'boja': '#c8323a', 'boja2': '#f0c040'}),
        ruksak=('mali', {'boja': '#3f6d4a'}))),
    # ------------------------------------------------ ISUS
    ('isus', 'Isus', dict(
        spol='m', koza=K('srednja'), lice=O('smede'), kosa=('isusova', {'boja': '#5a3620'}), brada=('puna', {'boja': '#5a3620'}),
        gornji=('halja', {'boja': '#efe9dc'}), ogrtac=('isusov', {'boja': '#b02a35'}), obuca=('sandale', {'boja': '#6a4428'}),
        aureola=('aureola', {}))),
    # ------------------------------------------------ GOSPA (samo za scenu, nije skin)
    ('gospa', 'Gospa', dict(
        spol='f', koza=K('svijetla'), lice=O('smede'), kosa=('duga', {'boja': KOSA['tamnosmeda']}),
        gornji=('halja', {'boja': '#f2efe6'}), pokrivalo=('veo', {'boja': '#3a78c9'}), ogrtac=('isusov', {'boja': '#3a78c9'}),
        obuca=('sandale', {'boja': '#6a4428'}), aureola=('aureola', {}))),
]


_DONE = []


def _rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _dist(a, b):
    return sum((x - y) ** 2 for x, y in zip(_rgb(a), _rgb(b))) ** 0.5


def _snap(col, pal, thr=30):
    """Vrati boju iz palete (ako je blizu) ili je dodaj u paletu."""
    col = col.lower()
    vals = {v.lower(): k for k, v in pal.items()}
    if col in vals:
        return col
    best = min(pal.values(), key=lambda v: _dist(v, col))
    if _dist(best, col) < thr:
        return best.lower()
    base = vals[best.lower()]
    n = 2
    while f'{base} {n}' in pal:
        n += 1
    pal[f'{base} {n}'] = col
    return col


def presets_catalog():
    from build import to_catalog
    from catalog import ITEMS, PALETE, item
    out = [(pid, ime, to_catalog(o)) for pid, ime, o in PRESETS]
    if not _DONE:
        for it in ITEMS:
            for ch, sp in it['kanali'].items():
                sp['zadano'] = _snap(sp['zadano'], PALETE[sp['paleta']])
        _DONE.append(1)
    for pid, ime, o in out:
        for slot, spec in list(o.items()):
            if slot == 'spol':
                continue
            iid, cols = spec
            it = item(slot, iid)
            for ch in list(cols):
                cols[ch] = _snap(cols[ch], PALETE[it['kanali'][ch]['paleta']])
    return out
