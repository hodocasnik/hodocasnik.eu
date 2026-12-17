/* Igra u pregledniku protiv lokalnog poslužitelja: cijeli dan na desktopu i mobitelu, „Misliš na X?” s Da i Ne, osvježavanje usred
   pitanja, kraj dana, vježba, rad bez veze i stara inačica igre nakon zaključavanja. Na kraju se provjeri što je u bazi.
   Pokretanje: PG_URL=… DENO=… PLAYWRIGHT=put/do/playwright node supabase/testovi/preglednik.js [--slike mapa] [--stara mapa s radnom kopijom stare igre] */
'use strict';
const path = require('path');
const { baza, zakljucaj, pokreni, KORIJEN } = require('./stog.js');
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const M = require(KORIJEN + '/motor.js');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
let proslo = 0; const palo = [];
const t = (ime, ok, d) => { if (ok) { proslo++; console.log('  DA ', ime); } else { palo.push(ime); console.log('  NE ', ime, d === undefined ? '' : JSON.stringify(d).slice(0, 500)); } };

(async () => {
  const db = await baza('hod_preglednik'), st = await pokreni(db, { port: 54331, sudac: 54332, stranica: KORIJEN }), b = await chromium.launch();
  const q = async (s, p) => (await db.query(s, p)).rows, slika = async (p, ime) => { if (arg('--slike')) await p.screenshot({ path: path.join(arg('--slike'), ime + '.png') }); };
  const kat = async id => M.parse((await q('select igra.kategorija_json($1) j', [id]))[0].j);
  const premet = c => { for (const e of c.A) { const n = e.n.split(/[,(–]/)[0].trim(); for (let i = 1; i < n.length - 2; i++) { const u = n.slice(0, i) + n[i + 1] + n[i] + n.slice(i + 2), p = M.pregled(c, u, null); if (p && p.stanje === 'pitaj' && M.judge(c, u).kind === 'none') return { u, n: p.e.n }; } } return null; };
  const uredaji = [['desktop', { viewport: { width: 1280, height: 800 } }], ['mobitel', (({ defaultBrowserType, ...x }) => x)(devices['iPhone 13'])]];
  async function otvori(o, greske) {
    const ctx = await b.newContext({ ...o, reducedMotion: 'reduce' }), p = await ctx.newPage();
    p.on('pageerror', e => greske.push(e.message));
    return { ctx, p };
  }
  const uvod = async p => { const g = p.getByRole('button', { name: 'Preskoči', exact: true }); if (await g.waitFor({ state: 'visible', timeout: 3000 }).then(() => true, () => false)) await g.click(); };   // uvod dolazi tek kad se skloni zaslon učitavanja
  // kraj dana otvara slojeve jedan za drugim (vatrica, dio albuma); zatvori ih da se vidi rezultat
  const slojevi = async p => {
    for (let i = 0, mirno = 0; i < 60 && mirno < 8; i++) {
      const sl = p.locator('.sl .sl-btn');
      if (await sl.isVisible()) { await sl.click().catch(() => {}); mirno = 0; }
      else if (await p.evaluate(() => { const a = document.querySelector('#album'); if (a && !a.hidden && window.Album) { Album.zatvori(); return true; } return false; })) mirno = 0;
      else mirno++;
      await p.waitForTimeout(250);
    }
  };
  const spremno = p => p.waitForFunction(() => { const u = document.querySelector('#ucitavanje'); return !u || u.classList.contains('gotovo'); });
  try {
    for (const [ime, o] of uredaji) {
      console.log('\n' + ime);
      const greske = [], promet = [], { ctx, p } = await otvori(o, greske);
      p.on('response', async r => { if (/\/rest\/v1\/|\/functions\/v1\/|\/data\//.test(r.url())) promet.push({ url: r.url(), t: Date.now(), x: await r.text().catch(() => '') }); });
      await p.goto(st.adresa + '/'); await spremno(p); await uvod(p); await slika(p, ime + '-1-uvod');
      const g = (await q(`select id, igrac from igra.igre where nacin = 'dnevni' order by created_at desc limit 1`))[0], K = (await q('select kategorija_id k from igra.igra_kategorije where igra_id = $1 order by redni', [g.id])).map(x => x.k);
      t('window.HOD ne postoji, a javna banka se ne skida', await p.evaluate(() => window.HOD === undefined) && !promet.some(x => /\/data\/kategorije/.test(x.url)));
      await p.locator('#go').click(); await p.waitForSelector('#ans'); await slika(p, ime + '-2-pitanje');
      const odgovori = async u => { await p.fill('#ans', u); await p.press('#ans', 'Enter'); };
      const gotovo = () => p.waitForSelector('#nx', { timeout: 20000 }), dalje = async () => { await p.locator('#nx').click(); };
      let pitanoDa = false, pitanoNe = false, bezOdgovora = true, od = 0;   // od: promet od otvaranja ove kategorije (isti odgovor smije biti u rezultatu ranije kategorije)
      for (let i = 0; i < 8; i++) {
        await p.waitForSelector('#ans'); const c = await kat(K[i]), x = premet(c), prije = promet.slice(od).map(z => z.x).join('\n');
        // do ovog trenutka u prometu ne smije biti nijedan dulji odgovor ove kategorije
        const c2 = c.A.map(e => e.n).filter(n => n.length > 7); if (c2.some(n => prije.includes('"' + n + '"'))) bezOdgovora = false;
        if (x && !pitanoDa) {
          await odgovori(x.u); await p.waitForSelector('#pda'); const tx = await p.innerText('#pre'); await slika(p, ime + '-3-mislis-na');
          t('pita „Misliš na X?”, a nije krivi pokušaj', tx.includes(x.n) && (await p.innerText('#tried')) === '', tx); await p.waitForTimeout(450); await p.press('#ans', 'Enter'); await gotovo();
          t('Enter (Da) prihvaća', (await p.innerText('#kutija')).includes(x.n)); pitanoDa = true; await slika(p, ime + '-4-tocno');
        } else if (x && !pitanoNe) {
          await odgovori(x.u); await p.waitForSelector('#pne'); await p.locator('#pne').click(); await p.waitForSelector('#tried li'); t('Ne šalje kako piše: krivi pokušaj', (await p.innerText('#tried')).includes(x.u) && /nema na našem popisu/.test(await p.innerText('#err'))); pitanoNe = true;
          await p.reload(); await spremno(p); await p.waitForSelector('#ans'); t('osvježena stranica usred pitanja: pitanje i pokušaji su tu, vrijeme teče', (await p.innerText('#tried')).includes(x.u) && +(await p.innerText('#secs')) < 33, await p.innerText('#secs'));
          await odgovori(c.A[0].n); await gotovo();
        } else if (i === 6) { await p.locator('#skip').click(); await gotovo(); t('preskočeno: primjeri točnih odgovora', /Točno bi bilo npr/.test(await p.innerText('#kutija'))); }
        else if (i === 7) { await db.query(`update igra.igra_kategorije set pocetak = now() - interval '37 seconds' where igra_id = $1 and redni = 8`, [g.id]); await odgovori(c.A[0].n); await gotovo(); t('kasni odgovor: vrijeme je isteklo', /Vrijeme je isteklo/.test(await p.innerText('#kutija'))); }
        else { await odgovori(c.A[0].n); await gotovo(); }
        od = promet.length; await dalje();
      }
      t('prije kraja kategorije njezini odgovori nisu nijednom stigli u preglednik', bezOdgovora && pitanoDa && pitanoNe);
      await p.waitForSelector('#rez', { timeout: 15000 }); const nastavi = p.locator('#karta [data-a="x"]');   // karta dana se otvori sama, rezultat je ispod nje
      if (await nastavi.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false)) { const kraj = p.locator('#karta [data-a="kraj"]'); if (await kraj.isVisible()) await kraj.click(); await nastavi.click(); }
      await p.waitForFunction(() => document.querySelector('#karta').hidden);
      await slojevi(p);
      await slika(p, ime + '-5-kraj');
      const R = (await q('select * from igra.igre where id = $1', [g.id]))[0], kmUI = parseInt((await p.innerText('.rezkm')), 10);
      t(`kraj dana: isti kilometri na ekranu i u bazi (${R.km})`, kmUI === R.km && !!R.zavrseno_at, { kmUI, baza: R.km });
      await p.locator('.odgovori summary').first().click(); await p.waitForSelector('.olista li'); t('odgovori završene kategorije se vide', (await p.locator('.olista').first().locator('li').count()) === (await kat(K[0])).A.length);
      const z = await q('select ishod, prihvacen, count(*)::int n from igra.pokusaji where igra_id = $1 group by 1, 2', [g.id]), n = (i, f) => z.filter(y => y.ishod === i && (f === undefined || y.prihvacen === f)).reduce((s, y) => s + y.n, 0);
      t('zapis u bazi: 6 točnih (1 prihvaćen prijedlog), 1 odbijen prijedlog, preskočeno i isteklo', n('tocno') === 6 && n('tocno', true) === 1 && n('nepoznato', false) === 1 && n('preskoceno') === 1 && n('isteklo') === 1, z);
      t('rezultat dana i broj pokušaja', (await q('select km, tocnih, pokusaja from igra.rezultati where igra_id = $1', [g.id])).every(y => y.km === R.km && y.tocnih === 6 && y.pokusaja === 7));
      await p.evaluate(() => { const k = Object.keys(localStorage).find(x => /^hodocasnik2:\d{4}-\d{2}-\d{2}$/.test(x)), v = JSON.parse(localStorage.getItem(k)); v.km = 1200; localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem('hodocasnik2:2027-12-31', JSON.stringify({ ...v, srv: undefined })); });
      await p.reload(); await spremno(p); await p.waitForSelector('#rez'); await p.waitForTimeout(800);
      t('izmijenjeni i izmišljeni dan u pregledniku zamijeni poslužitelj', await p.evaluate(km => { const L = Object.keys(localStorage).filter(x => /^hodocasnik2:\d{4}-\d{2}-\d{2}$/.test(x)).map(k => JSON.parse(localStorage.getItem(k))); return L.length === 1 && L[0].km === km; }, R.km) && parseInt(await p.innerText('.rezkm'), 10) === R.km);
      t('nakon dnevnog puta nema vježbe (uklonjena 14. 12. 2026.)', await p.locator('#prac').count() === 0);
      t('bez grešaka na stranici', greske.length === 0, greske);
      await ctx.close();
    }

    console.log('\nBez veze');
    { const greske = [], { ctx, p } = await otvori(uredaji[1][1], greske);
      await p.route(/\/(rest|auth|functions)\/v1\//, r => r.abort()); await p.goto(st.adresa + '/'); await spremno(p); await uvod(p); await slika(p, 'bez-veze');
      t('nema dnevnog puta, ali se može vježbati', /Dnevni put nije dostupan/i.test(await p.innerText('#uvod')) && await p.locator('#go').count() === 0);
      await p.locator('#prac').click(); await p.waitForSelector('#ans');
      const q0 = await p.evaluate(async () => { const L = await (await fetch('data/kategorije.json')).json(), x = document.querySelector('.qban .q').textContent, c = Motor.parse(L.find(c => c.q === x)); return c.A[0].n; });
      await p.fill('#ans', q0); await p.press('#ans', 'Enter'); await p.waitForSelector('#nx', { timeout: 20000 }); t('presuđuje motor u pregledniku', (await p.innerText('#kutija')).includes(q0)); t('bez grešaka na stranici', !greske.length, greske); await ctx.close(); }

    console.log('\nPrekid veze usred pitanja');
    { const greske = [], { ctx, p } = await otvori(uredaji[0][1], greske); await p.goto(st.adresa + '/'); await spremno(p); await uvod(p); await p.locator('#go').click(); await p.waitForSelector('#ans');
      const id = (await q(`select x.kategorija_id k from igra.igra_kategorije x join igra.igre g on g.id = x.igra_id where x.pocetak is not null and x.kraj is null and g.nacin = 'dnevni' order by g.created_at desc limit 1`))[0].k, odg = (await kat(id)).A[0].n;
      await p.route(/\/functions\/v1\//, r => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' })); await p.fill('#ans', odg); await p.press('#ans', 'Enter');
      t('pad poslužitelja (503): poruka da nije do igračeve veze', await p.waitForFunction(() => /nije do tvoje veze/.test(document.querySelector('#pre').textContent), null, { timeout: 10000 }).then(() => true, () => false)); await p.unroute(/\/functions\/v1\//);
      await p.route(/\/functions\/v1\//, r => r.abort()); await p.fill('#ans', odg); await p.press('#ans', 'Enter'); await p.waitForFunction(() => /Nema veze/.test(document.querySelector('#pre').textContent)); t('poruka, a upisani odgovor ostaje u polju', (await p.inputValue('#ans')) === odg);
      await p.unroute(/\/functions\/v1\//); await p.press('#ans', 'Enter'); await p.waitForSelector('#nx', { timeout: 20000 }); t('ponovni Enter prolazi', (await p.innerText('#kutija')).includes(odg));
      await p.route(/\/rest\/v1\//, r => r.abort()); await p.locator('#nx').click(); await p.waitForSelector('#vezaOpet'); await slika(p, 'prekid-veze'); t('bez veze nema sljedećeg pitanja, ali ni gubitka', /Nema veze/.test(await p.innerText('#card')));
      await p.unroute(/\/rest\/v1\//); await p.locator('#vezaOpet').click(); await p.waitForSelector('#ans'); t('„Pokušaj ponovno” otvara pitanje', /Kategorija 2 od 8/.test(await p.innerText('.qban'))); t('bez grešaka na stranici', !greske.length, greske); await ctx.close(); }

    console.log('\nProfil na dva uređaja');
    { const greske = [], A = await otvori(uredaji[0][1], greske); await A.p.goto(st.adresa + '/'); await spremno(A.p); await uvod(A.p); await A.p.locator('#go').click(); await A.p.waitForSelector('#ans');
      const g = (await q(`select id, igrac from igra.igre where nacin = 'dnevni' order by created_at desc limit 1`))[0], k1 = (await q('select kategorija_id k from igra.igra_kategorije where igra_id = $1 and redni = 1', [g.id]))[0].k, odg = (await kat(k1)).A[0].n;
      await A.p.fill('#ans', odg); await A.p.press('#ans', 'Enter'); await A.p.waitForSelector('#nx', { timeout: 20000 }); await A.p.reload(); await spremno(A.p);
      await A.p.locator('#uProf').click(); await A.p.fill('#pNad', 'Test Preglednik'); await A.p.press('#pNad', 'Enter'); await A.p.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('hodocasnik2:profil') || 'null'); return x && x.kljuc; });
      const kljuc = await A.p.evaluate(() => JSON.parse(localStorage.getItem('hodocasnik2:profil')).kljuc);
      let vez = []; for (let i = 0; i < 30 && !vez.length; i++) { vez = await q('select * from igra.identiteti where igrac = $1', [g.igrac]); await A.p.waitForTimeout(100); } t('novi profil je vezan na prijavu uređaja', vez.length === 1);
      const B = await otvori(uredaji[1][1], greske); await B.p.goto(st.adresa + '/#kljuc-' + kljuc); await spremno(B.p);
      let ista = false; for (let i = 0; i < 60 && !ista; i++) { ista = await B.p.evaluate(id => { const k = Object.keys(localStorage).find(x => /^hodocasnik2:\d{4}-\d{2}-\d{2}$/.test(x)); return !!k && JSON.parse(localStorage.getItem(k)).igra === id; }, g.id).catch(() => false); await B.p.waitForTimeout(150); }
      t('drugi uređaj s ključem nastavlja isti započeti dnevni put', ista); t('bez grešaka na stranici', !greske.length, greske); await A.ctx.close(); await B.ctx.close(); }

    if (arg('--stara')) {
      console.log('\nStara inačica igre iz predmemorije');
      const st2 = await pokreni(await (async () => { const x = await baza('hod_stara'); return x; })(), { port: 54341, sudac: 54342, stranica: path.resolve(arg('--stara')) });
      const proba = async (naziv, fn) => { const greske = [], { ctx, p } = await otvori(uredaji[0][1], greske); await p.goto(st2.adresa + '/'); await spremno(p); await uvod(p); await p.locator('#go').click(); await p.waitForSelector('#ans'); const izvor = await p.evaluate(() => HOD.SRC), a = await p.evaluate(() => HOD.CATS.find(c => c.id === HOD.S.cats[HOD.S.i]).A[0].n); await p.fill('#ans', a); await p.press('#ans', 'Enter'); await p.waitForSelector('#nx', { timeout: 20000 }); t(naziv, fn(izvor) && !greske.length, { izvor, greske }); await ctx.close(); };
      await proba('tijekom prijelaza radi kao i dosad (iz baze)', i => i === 'baza');
      const { Pool } = require('pg'), u = new URL(process.env.PG_URL || 'postgres://postgres@127.0.0.1:5432/postgres'); u.pathname = '/hod_stara'; const d2 = new Pool({ connectionString: u.href }); await zakljucaj(d2); await d2.end();
      await proba('nakon zaključavanja se ne ruši, igra iz datoteka', i => i === 'datoteke');
      await st2.ugasi();
    }
  } catch (e) { palo.push('iznimka: ' + e.message); console.error(e); }
  await b.close(); await st.ugasi();
  console.log(`\nProšlo ${proslo}, palo ${palo.length}${palo.length ? ': ' + palo.join(' | ') : ''}`);
  process.exit(palo.length ? 1 : 0);
})();
