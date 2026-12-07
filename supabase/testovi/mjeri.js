/* Vrijeme odgovora poslužitelja (p50, p95) za poziv „odgovori” i za RPC, mjereno izvana kao što ga osjeti igrač.
   Lokalno (baza i Deno na istom računalu):      PG_URL=… DENO=… node supabase/testovi/mjeri.js
   Na pravoj adresi, tek uz odobrenje vlasnika:  ADRESA=https://….supabase.co KLJUC=sb_publishable_… node supabase/testovi/mjeri.js --broj 200
   Na pravoj adresi napravi jednu anonimnu prijavu i najviše 5 vježbi (nepoznati unosi ostaju u igra.pokusaji s unosom „mjerenje …”).
   Nije test opterećenja: pozivi idu jedan po jedan. */
'use strict';
const { baza, pokreni, Igrac } = require('./stog.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const pc = (L, p) => L.slice().sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(L.length * p))];
(async () => {
  const van = process.env.ADRESA, st = van ? { adresa: van, JAVNI: process.env.KLJUC, ugasi: async () => {} } : await pokreni(await baza('hod_mjerenje'), { port: 54371, sudac: 54372 });
  const broj = Math.min(van ? 200 : 2000, +arg('--broj', 200)), x = new Igrac(st), T = { odgovori: [], pocni: [], put: [] };
  const mjeri = async (k, f) => { const t = performance.now(), r = await f(); T[k].push(performance.now() - t); return r; };
  const sudac = '/functions/v1/sudac' + (van ? '?forceFunctionRegion=eu-central-1' : '');
  await x.prijavi(); let prvi = null, n = 0;
  while (n < broj) {
    const g = await mjeri('put', () => x.rpc('put_vjezbe', {})); if (g.status !== 200) break;
    for (const c of g.d.kategorije) {
      if (n >= broj) break;
      await mjeri('pocni', () => x.rpc('pocni_kategoriju', { p_igra: g.d.igra, p_kategorija: c.id }));
      for (let i = 0; i < 5 && n < broj; i++, n++) {
        const t = performance.now(), r = await x.zovi(sudac, { radnja: 'odgovori', igra: g.d.igra, kategorija: c.id, unos: 'mjerenje ' + 'qwxzvbn'[i] + 'qx' }), ms = performance.now() - t;
        if (r.status !== 200) throw new Error(JSON.stringify(r)); if (prvi === null) prvi = ms; else T.odgovori.push(ms);
      }
      await x.rpc('zavrsi_kategoriju', { p_igra: g.d.igra, p_kategorija: c.id });
    }
  }
  console.log(`| Poziv (${van ? 'na adresi ' + van : 'lokalno'}) | n | p50 | p95 |\n|---|---|---|---|`);
  for (const [k, ime] of [['odgovori', 'odgovori (Edge funkcija + 2 poziva baze)'], ['pocni', 'pocni_kategoriju (baza)'], ['put', 'put_vjezbe (baza)']]) if (T[k].length) console.log(`| ${ime} | ${T[k].length} | ${pc(T[k], .5).toFixed(1)} ms | ${pc(T[k], .95).toFixed(1)} ms |`);
  console.log(`\nPrvi odgovor (hladna kategorija${van ? ' i možda hladna funkcija' : ''}): ${prvi.toFixed(1)} ms`);
  await st.ugasi();
})().catch(e => { console.error(e); process.exit(1); });
