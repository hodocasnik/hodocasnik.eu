#!/usr/bin/env python3
"""Osvježava javnu banku za vježbu bez veze, data/kategorije.json.

U njoj su samo kategorije koje su već bile dnevni put i nisu više na rasporedu. Koje su to, odlučuje baza (javna funkcija
javna_banka), a ne ova skripta: dnevne i nove kategorije nikad ne izlaze s poslužitelja prije nego ih igrač završi.
Skripta ne čita raspored i ne treba nijedan tajni ključ.
Pokretanje: python3 alati/osvjezi_podatke.py
"""
import json, os, sys, urllib.request

URL = 'https://tmpfbnpftxolfasczxed.supabase.co/rest/v1/rpc/javna_banka'
KEY = 'sb_publishable_ufx6n1lR9Zxmdm0ZQWVnLg_s8kXQPXM'
KAT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'kategorije.json')
REDOSLIJED = ['id', 'k', 'tema', 'q', 'a', 'w', 'razine', 'skupina', 'serija']


def main():
    req = urllib.request.Request(URL, data=b'{}', method='POST', headers={'apikey': KEY, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        nove = json.load(r)
    stare = json.load(open(KAT, encoding='utf-8'))
    if len(nove) < 8:
        sys.exit('Baza je vratila premalo kategorija (%d) – datoteku ne diram.' % len(nove))
    nove = [{**{k: c[k] for k in REDOSLIJED if k in c}, **{k: v for k, v in c.items() if k not in REDOSLIJED}}
            for c in sorted(nove, key=lambda c: c['id'])]
    open(KAT, 'w', encoding='utf-8').write(json.dumps(nove, ensure_ascii=False, indent=0))
    print('Zapisano %d kategorija (prije %d).' % (len(nove), len(stare)))


if __name__ == '__main__':
    main()
