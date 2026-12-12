/* Hodočasnik: spremanje datoteka igre na mobitelu (service worker), da se od drugog dana igra otvori gotovo odmah,
   i na sporoj vezi.
   - Datoteke s ?v= u adresi (skripte, slike, likovi, pozadina, karta) ne mijenjaju se dok im se ne promijeni broj verzije:
     daju se odmah iz spremišta, a s mreže se skidaju samo prvi put. Kad stigne nova verzija, stara se iz spremišta briše.
   - Stranice (index.html…) i podaci (data/*.json) uvijek se traže s mreže, da igrač vidi današnji put i najnoviju igru;
     spremljena kopija služi samo kad mreže nema. Tako se nikad ne vidi stara verzija igre.
   - Sve ostalo s ove adrese daje se odmah iz spremišta ako postoji, a u pozadini se osvježi.
   - Poslužitelj igre (Supabase) i sve druge adrese ne diraju se.
   Isključivanje, ako ikad zatreba: ovu datoteku zamijeni jednim redom
     self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', () => self.registration.unregister());
   i spremište se više ne koristi (vidi README). */
const SPREMISTE = 'hodocasnik-1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SPREMISTE) await caches.delete(k);
  await self.clients.claim();
})()));

async function spremi(req, res) {
  if (!res || res.status !== 200 || res.type !== 'basic') return;
  const c = await caches.open(SPREMISTE), u = new URL(req.url);
  // starije verzije iste datoteke (isti put, drugi ?v=) više ne trebaju
  if (u.searchParams.has('v')) for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) await c.delete(k); }
  await c.put(req, res);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.origin !== location.origin || u.pathname.endsWith('/sw.js')) return;
  const stranica = req.mode === 'navigate' || u.pathname.endsWith('.html') || u.pathname.endsWith('/');
  const podaci = u.pathname.includes('/data/') && u.pathname.endsWith('.json');
  if (stranica || podaci) {   // prvo mreža, spremljeno samo kad mreže nema
    e.respondWith(fetch(req).then(res => { e.waitUntil(spremi(req, res.clone())); return res; })
      .catch(async () => (await caches.match(req)) || Response.error()));
    return;
  }
  if (u.searchParams.has('v')) {   // verzionirano: prvo spremište
    e.respondWith(caches.match(req).then(h => h || fetch(req).then(res => { e.waitUntil(spremi(req, res.clone())); return res; })));
    return;
  }
  // ostalo: odmah iz spremišta, a u pozadini se osvježi
  e.respondWith(caches.match(req).then(h => {
    const m = fetch(req).then(res => { e.waitUntil(spremi(req, res.clone())); return res; });
    if (h) { e.waitUntil(m.catch(() => { })); return h; }
    return m;
  }));
});
