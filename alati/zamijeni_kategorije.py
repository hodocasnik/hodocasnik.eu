#!/usr/bin/env python3
"""Osvježi pričuvnu datoteku data/kategorije.json kategorijama iz baze.
Upotreba: python3 alati/zamijeni_kategorije.py nove.json
nove.json: JSON niz objekata kakve vraća  select igra.kategorija_json('<id>')  (samo promijenjene kategorije).
Zamjenjuje postojeće po id-u (ili dodaje nove na kraj), zadržava redoslijed ključeva iz datoteke
i ispušta ključ 'skupina', kojega u datoteci nema. Ispisuje što je promijenjeno."""
import json, sys, os
DAT = os.path.join(os.path.dirname(__file__), '..', 'data', 'kategorije.json')
K = json.load(open(DAT, encoding='utf-8'))
nove = json.load(open(sys.argv[1], encoding='utf-8'))
red = ['id', 'k', 'tema', 'q', 'a', 'w', 'razine', 'serija']
idx = {c['id']: i for i, c in enumerate(K)}
for n in nove:
    n.pop('skupina', None)
    if n.get('razine') != 7: n.pop('razine', None)
    stari = K[idx[n['id']]] if n['id'] in idx else None
    if not n.get('w') and (stari is None or 'w' not in stari): n.pop('w', None)
    kljucevi = list(stari.keys()) if stari else red
    o = {k: n[k] for k in kljucevi if k in n}
    o.update({k: v for k, v in n.items() if k not in o})
    if stari is None:
        K.append(o); print('dodana', n['id'], len(o['a']), 'odgovora')
    elif stari != o:
        K[idx[n['id']]] = o; print('promijenjena', n['id'], len(stari['a']), '→', len(o['a']), 'odgovora')
    else:
        print('ista', n['id'])
open(DAT, 'w', encoding='utf-8').write(json.dumps(K, ensure_ascii=False, indent=0))
