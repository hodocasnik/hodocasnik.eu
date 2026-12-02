"""Katalog ormara: utori, predmeti, kanali boja i palete."""

PALETE = {
    'koza': {
        # samo svijetli i svijetlo smeđi tonovi: igra se odvija u Hrvatskoj i na putu do Jeruzalema
        'vrlo svijetla': '#f8dcc0', 'svijetla': '#f3cfa8', 'svijetlo smeđa': '#e2aa7c', 'preplanula': '#cf9466',
    },
    'kosa': {
        'smeđa': '#6b4226', 'tamnosmeđa': '#45291a', 'crna': '#2b2127', 'plava': '#d8b25a', 'svijetloplava': '#ecd38e',
        'riđa': '#a5492a', 'sijeda': '#a9a9ad', 'bijela': '#e4e4e4', 'kestenjasta': '#5a3620',
    },
    'oci': {'smeđe': '#6a4226', 'plave': '#3f7fbf', 'zelene': '#4f8f4a', 'sive': '#7a8a96', 'tamne': '#3a2418'},
    'odjeca': {
        'crvena': '#c0392b', 'tamnocrvena': '#8a2f3a', 'narančasta': '#e0702f', 'žuta': '#efb52c', 'zelena': '#3f8f5f',
        'maslinasta': '#6f7a46', 'tamnozelena': '#3f6d4a', 'tirkizna': '#2f8f8a', 'plava': '#3a78c9', 'tamnoplava': '#3a4a7a',
        'ljubičasta': '#7a4fa0', 'smeđa': '#6e4b2f', 'svijetlosmeđa': '#8a6a44', 'bež': '#b5a06a', 'krem': '#efe3c2',
        'bijela': '#f2efe6', 'siva': '#5d6b7d', 'tamnosiva': '#4a4a55', 'crna': '#2a2a33',
    },
    'traper': {'svijetli': '#8fb3d9', 'srednji': '#4f6fa6', 'tamni': '#3e4f78', 'crni': '#34343e'},
    'drvo': {'svijetlo': '#9a7044', 'srednje': '#7a5230', 'tamno': '#5a3a22'},
}

# utori: (id, ime, obavezan)
UTORI = [
    ('koza', 'Koža', True), ('lice', 'Oči', True), ('kosa', 'Kosa', False), ('brada', 'Brada', False),
    ('gornji', 'Gornji dio', False), ('prsluk', 'Prsluk', False), ('donji', 'Donji dio', False), ('obuca', 'Obuća', False),
    ('pokrivalo', 'Pokrivalo', False), ('ogrtac', 'Ogrtač', False), ('ruksak', 'Torba', False), ('rekvizit', 'Štap', False),
    ('u_ruci', 'U ruci', False), ('pojas', 'Pojas', False), ('vrat', 'Oko vrata', False), ('pregaca', 'Pregača', False),
    ('aureola', 'Aureola', False),
]


def I(slot, id_, ime, vrsta=None, kw=None, **kanali):
    """kanali: ime_kanala=(zadana_boja, paleta)"""
    return dict(slot=slot, id=id_, ime=ime, vrsta=vrsta or id_, kw=kw or {},
                kanali={k: {'zadano': v[0], 'paleta': v[1]} for k, v in kanali.items()})


O_ = 'odjeca'
ITEMS = [
    I('koza', 'tijelo', 'Tijelo', boja=('#e2aa7c', 'koza')),
    I('lice', 'oci', 'Oči', oci=('#6a4226', 'oci'), obrve=('#6b4226', 'kosa')),
    # kosa
    *[I('kosa', k, n, boja=('#6b4226', 'kosa')) for k, n in [
        ('kratka', 'Kratka'), ('jez', 'Na ježa'), ('duga', 'Duga'), ('bob', 'Bob'), ('rep', 'Rep'), ('punda', 'Punđa'),
        ('pletenice', 'Pletenice'), ('kovrcava', 'Kovrčava'), ('tonzura', 'Tonzura'), ('cela', 'Ćela'), ('isusova', 'Duga s razdjeljkom')]],
    *[I('brada', k, n, boja=('#6b4226', 'kosa')) for k, n in [('puna', 'Puna brada'), ('kratka', 'Kratka brada'), ('brkovi', 'Brkovi')]],
    # gornji dio
    I('gornji', 'majica', 'Majica', boja=('#3a78c9', O_)),
    I('gornji', 'kosulja', 'Košulja', boja=('#e8e4d8', O_)),
    I('gornji', 'kosulja_k', 'Košulja kratkih rukava', boja=('#b5a06a', O_)),
    I('gornji', 'hudica', 'Hudica', boja=('#3f8f5f', O_)),
    I('gornji', 'jakna', 'Jakna', boja=('#e0702f', O_), boja2=('#5d6b7d', O_)),
    I('gornji', 'tunika', 'Tunika', boja=('#4f6d3a', O_)),
    I('gornji', 'halja', 'Halja', boja=('#6e4b2f', O_)),
    I('gornji', 'mantija', 'Mantija', vrsta='halja', kw={'gumbi': True}, boja=('#2a2a33', O_)),
    I('gornji', 'haljina', 'Duga haljina', boja=('#3f5f9f', O_)),
    I('gornji', 'haljina_k', 'Haljina do koljena', boja=('#8a5a3a', O_)),
    I('gornji', 'bluza', 'Vezena bluza', boja=('#f4f2ea', O_)),
    # prsluk
    I('prsluk', 'prsluk', 'Prsluk', boja=('#6a4a32', O_)),
    I('prsluk', 'krzneni', 'Krzneni prsluk', boja=('#e9dfc6', O_)),
    I('prsluk', 'vezeni', 'Vezeni prsluk', boja=('#b8262d', O_)),
    # donji dio
    I('donji', 'traperice', 'Traperice', boja=('#4f6fa6', 'traper')),
    I('donji', 'hlace', 'Hlače', boja=('#4a4a55', O_)),
    I('donji', 'kratke', 'Kratke hlače', boja=('#5f6b3a', O_)),
    I('donji', 'tajice', 'Tajice', boja=('#2e2e3a', O_)),
    I('donji', 'siroke', 'Široke gaće', boja=('#f2efe6', O_)),
    I('donji', 'suknja', 'Duga suknja', boja=('#4a4a55', O_)),
    I('donji', 'suknja_obrub', 'Suknja s obrubom', vrsta='suknja', boja=('#f4f2ea', O_), boja2=('#c8323a', O_)),
    I('donji', 'suknja_k', 'Suknja do koljena', boja=('#3a4a7a', O_)),
    # obuća
    I('obuca', 'tenisice', 'Tenisice', boja=('#e44a3a', O_), boja2=('#ffffff', O_)),
    I('obuca', 'cipele', 'Cipele', boja=('#3a2a22', O_)),
    I('obuca', 'cizme', 'Čizme', boja=('#6a4428', O_)),
    I('obuca', 'sandale', 'Sandale', boja=('#5a3a22', O_)),
    I('obuca', 'cizme_carape', 'Čizme i dokoljenke', boja=('#6a4428', O_), boja2=('#3f6d4a', O_)),
    # pokrivala
    I('pokrivalo', 'siltercica', 'Šilterica', boja=('#c0392b', O_), boja2=('#8a2f3a', O_)),
    I('pokrivalo', 'sesir', 'Hodočasnički šešir', kw={'skoljka': True}, boja=('#6e4e30', O_)),
    I('pokrivalo', 'kapa', 'Zimska kapa', boja=('#c8323a', O_), boja2=('#f4f4f4', O_)),
    I('pokrivalo', 'kacket', 'Kačket', boja=('#7a6a58', O_)),
    I('pokrivalo', 'likakapa', 'Lička kapa', boja=('#c0262d', O_)),
    I('pokrivalo', 'veo', 'Redovnički veo', boja=('#22222c', O_)),
    I('pokrivalo', 'marama', 'Marama', boja=('#3a4a7a', O_)),
    I('pokrivalo', 'marama_obrub', 'Marama s obrubom', vrsta='marama', boja=('#f4f2ea', O_), boja2=('#c8323a', O_)),
    I('pokrivalo', 'kukuljica', 'Kukuljica', boja=('#a0322e', O_)),
    I('pokrivalo', 'kaciga', 'Kaciga', boja=('#d23b3b', O_)),
    # ogrtači
    I('ogrtac', 'pelerina', 'Pelerina sa školjkom', kw={'skoljka': True}, boja=('#7a5636', O_)),
    I('ogrtac', 'plast', 'Plašt', boja=('#5a4a6a', O_)),
    I('ogrtac', 'isusov', 'Crveni plašt', boja=('#b02a35', O_)),
    # torbe
    I('ruksak', 'mali', 'Mali ruksak', boja=('#d35f3a', O_)),
    I('ruksak', 'veliki', 'Veliki ruksak', boja=('#3f6d4a', O_), boja2=('#3a5f9a', O_)),
    I('ruksak', 'torba', 'Torba sa školjkom', kw={'skoljka': True}, boja=('#7a5a3a', O_)),
    # štapovi
    I('rekvizit', 'stap', 'Hodočasnički štap', boja=('#7a5230', 'drvo')),
    I('rekvizit', 'jakovski', 'Štap s tikvicom', boja=('#8a6238', 'drvo')),
    I('rekvizit', 'pastirski', 'Pastirski štap', boja=('#7a5230', 'drvo')),
    I('rekvizit', 'hodanje', 'Štap za hodanje', boja=('#7a5230', 'drvo')),
    I('rekvizit', 'planinarski', 'Planinarski štap'),
    # u ruci
    I('u_ruci', 'krunica', 'Krunica'),
    I('u_ruci', 'knjiga', 'Molitvenik', boja=('#7a1f2b', O_)),
    # pojas, vrat, pregača, aureola
    I('pojas', 'pojas', 'Pojas', boja=('#4a3020', O_)),
    I('pojas', 'uze', 'Franjevački pojas'),
    I('vrat', 'marama', 'Marama za vrat', boja=('#c8323a', O_), boja2=('#efb52c', O_)),
    I('vrat', 'kriz', 'Križ'),
    I('vrat', 'kolarin', 'Kolarin'),
    I('pregaca', 'pregaca', 'Duga pregača', kw={'duga': True}, boja=('#b8262d', O_), boja2=('#efb52c', O_)),
    I('pregaca', 'pregaca_k', 'Kratka pregača', vrsta='pregaca', kw={'duga': False}, boja=('#efe3c2', O_), boja2=('#b5a06a', O_)),
    I('aureola', 'aureola', 'Aureola'),
]

BY_ID = {(it['slot'], it['id']): it for it in ITEMS}


def item(slot, id_):
    return BY_ID[(slot, id_)]
