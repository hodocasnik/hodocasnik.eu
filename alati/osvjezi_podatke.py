#!/usr/bin/env python3
"""Osvježava pričuvu data/kategorije.json iz baze (Supabase).

Uzima sve kategorije iz data/raspored.json (i one koje su već u data/kategorije.json),
dohvaća ih javnom funkcijom kategorije_po_id (po 64) i zapisuje u istom obliku kao dosad.
Baza vraća samo poslužene kategorije (u_banci / odobreno), pa povučene ispadaju same.
Pokretanje: python3 alati/osvjezi_podatke.py
"""
import json, os, sys, urllib.request

URL = 'https://tmpfbnpftxolfasczxed.supabase.co/rest/v1/rpc/kategorije_po_id'
KEY = 'sb_publishable_ufx6n1lR9Zxmdm0ZQWVnLg_s8kXQPXM'
KORIJEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
KAT = os.path.join(KORIJEN, 'data', 'kategorije.json')
RAS = os.path.join(KORIJEN, 'data', 'raspored.json')
REDOSLIJED = ['id', 'k', 'tema', 'q', 'a', 'w', 'razine', 'skupina', 'serija']


def dohvati(ids):
    req = urllib.request.Request(URL, data=json.dumps({'p_ids': ids}).encode(), method='POST',
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
                                          'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)['kategorije']


def main():
    raspored = json.load(open(RAS, encoding='utf-8'))
    stare = json.load(open(KAT, encoding='utf-8'))
    ids = sorted({i for dan in raspored.values() for i in dan} | {k['id'] for k in stare})
    nove = []
    for p in range(0, len(ids), 64):
        nove += dohvati(ids[p:p + 64])
    if len(nove) < 50:
        sys.exit('Baza je vratila premalo kategorija (%d) – datoteku ne diram.' % len(nove))
    nove = [{**{k: c[k] for k in REDOSLIJED if k in c}, **{k: v for k, v in c.items() if k not in REDOSLIJED}}
            for c in sorted(nove, key=lambda c: c['id'])]
    nedostaje = sorted({i for dan in raspored.values() for i in dan} - {c['id'] for c in nove})
    if nedostaje:
        sys.exit('U rasporedu su kategorije koje baza ne poslužuje: ' + ', '.join(nedostaje))
    open(KAT, 'w', encoding='utf-8').write(json.dumps(nove, ensure_ascii=False, indent=0))
    print('Zapisano %d kategorija (prije %d).' % (len(nove), len(stare)))


if __name__ == '__main__':
    main()
