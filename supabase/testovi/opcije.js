/* Sve mogućnosti pitanja i pogrešnog unosa u pregledniku, na računalu i na mobitelu: „Misliš na X?” (Da, Ne, Esc, promjena
   unosa, držani Enter), ponovljeni odgovor, više odgovora, brojevi, poznati krivi, istek, spor poslužitelj i prekid veze.
   Upotreba: PG_URL=... PLAYWRIGHT=playwright node supabase/testovi/opcije.js [--slike mapa] */
'use strict';
const path = require('path'), { baza, pokreni } = require('./stog.js'), { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const slike = process.argv.includes('--slike') ? process.argv[process.argv.indexOf('--slike') + 1] : null;
const DAN = ['apostoli', 'biblija-m', 'svetiimenomstjepan', 'zastitnicieuropgr', 'abraham', 'rijeci', 'pape', 'q030-od-bozica-do-bogojavljenja'];
let ok = 0; const palo = [];
const t = (ime, uvjet, sto) => { if (uvjet) { ok++; console.log('  DA ', ime); } else { palo.push(ime); console.log('  NE ', ime, sto === undefined ? '' : JSON.stringify(sto).slice(0, 400)); } };

(async () => {
  const db = await baza('hod_opcije'), q = async (s, p) => (await db.query(s, p)).rows;
  await db.query('delete from igra.raspored where dan = igra.danas()');
  await db.query('insert into igra.raspored select igra.danas(), o, i from unnest($1::text[]) with ordinality x(i, o)', [DAN]);
  const st = await pokreni(db, { port: 54391, sudac: 54392, stranica: path.join(__dirname, '../..') }), b = await chromium.launch();
  const { defaultBrowserType: _, ...mob } = devices['iPhone 13'];
  try {
    for (const [ime, o] of [['računalo', { viewport: { width: 1280, height: 800 } }], ['mobitel', mob]]) {
      console.log('\n' + ime);
      const greske = [], ctx = await b.newContext({ ...o, reducedMotion: 'reduce' }), p = await ctx.newPage();
      p.on('pageerror', e => greske.push(e.message));
      await p.goto(st.adresa + '/');
      await p.waitForFunction(() => { const u = document.querySelector('#ucitavanje'); return !u || u.classList.contains('gotovo'); });
      const uvod = p.getByRole('button', { name: 'Preskoči', exact: true }); if (await uvod.isVisible({ timeout: 2500 }).catch(() => false)) await uvod.click();
      await p.locator('#go').click();

      const cekaj = s => p.waitForSelector(s, { timeout: 9000 }), mir = () => p.waitForTimeout(450);   // igrač pročita pitanje
      const upisi = async u => { await p.fill('#ans', u); await p.press('#ans', 'Enter'); };
      const pre = () => p.evaluate(() => (document.querySelector('#pre') || {}).innerText || ''), err = () => p.innerText('#err'), pokusaji = () => p.locator('#tried li').allInnerTexts();
      const tekst = (s, re) => p.waitForFunction(([s, r]) => new RegExp(r, 'i').test((document.querySelector(s) || {}).innerText || ''), [s, re.source], { timeout: 9000 });
      const kutija = async () => { await cekaj('#nx'); return p.innerText('#kutija'); }, dalje = async () => { await p.locator('#nx').click(); await cekaj('#ans'); };
      const slika = n => slike && p.screenshot({ path: path.join(slike, `opcije-${ime}-${n}.png`) });

      // 1. držani Enter i gumb Da
      await cekaj('#ans'); await p.fill('#ans', 'Tmoa'); await p.focus('#ans');
      for (let i = 0; i < 28; i++) { await p.keyboard.down('Enter'); await p.waitForTimeout(35); } await p.keyboard.up('Enter'); await p.waitForTimeout(150);
      t('držani Enter ne prihvaća prijedlog sam od sebe', await p.locator('#pda').count() === 1 && /Toma/.test(await pre()), await pre()); await slika('pitanje');
      t('polje ostaje odabrano dok stoji pitanje', await p.evaluate(() => document.activeElement.id) === 'ans');
      await mir(); await p.locator('#pda').click();
      t('Da: priznat Toma, bez krivog pokušaja', /Toma/.test(await kutija()) && !/Prije toga/.test(await kutija())); await dalje();

      // 2. prazan unos, pa točno ime
      await upisi(''); await upisi('    '); t('prazan unos i razmaci ništa ne rade', (await pokusaji()).length === 0 && await p.locator('#ans').count() === 1);
      await upisi('marija magdalena'); t('točno ime od dvije riječi nije nabrajanje', /Marija Magdalena/.test(await kutija()) && !/više pojmova/.test(await kutija())); await dalje();

      // 3. Esc šalje kako piše
      await upisi('stjepan uagrski'); await cekaj('#pne'); t('bez „sv.” i s tipfelerom pita za pravoga', /Stjepan Ugarski/.test(await pre()), await pre());
      await p.press('#ans', 'Escape'); t('Esc šalje kako piše: judge prizna Prvomučenika', /Prvomučenik/.test(await kutija()), await kutija()); await dalje();

      // 4. promjena unosa, Ne tipkovnicom, ponovljeni odgovor
      await upisi('u Bariju'); await cekaj('#pda'); await p.focus('#ans'); await p.keyboard.press('End'); await p.keyboard.type('x');
      t('promjena unosa briše pitanje', (await pre()).trim() === '' && await p.locator('#pda').count() === 0);
      await p.keyboard.press('Backspace'); await p.press('#ans', 'Enter'); await cekaj('#pne'); await mir(); await p.locator('#pne').focus(); await p.keyboard.press('Enter'); await cekaj('#tried li');
      t('Ne tipkovnicom: krivi pokušaj je na popisu', (await pokusaji()).join() === 'u Bariju' && /nema na našem popisu/.test(await err()), [await pokusaji(), await err()]);
      await upisi('U BARIJU!'); await tekst('#err', /već bio/); t('isti odgovor drukčije napisan se ne broji i ne ispisuje', (await pokusaji()).length === 1, await pokusaji());
      await upisi('Bari'); t('kratko ime, uz prijašnji pokušaj', /Bari/.test(await kutija()) && /Prije toga: u Bariju/.test(await kutija()), await kutija()); await dalje();

      // 5. nabrajanje
      await upisi('Sara Izak Lot'); t('nabrajanje: broji se najčešći, uz objašnjenje', /više pojmova/.test(await kutija()), await kutija()); await dalje();

      // 6. više odgovora
      await upisi('oce'); await tekst('#pre', /više odgovora/); t('više odgovora: traži još koju riječ i ne otkriva imena', !/oprosti|ruke/.test(await pre()) && (await pokusaji()).length === 0, await pre());
      await mir(); await p.press('#ans', 'Enter'); await cekaj('#tried li'); t('drugi Enter šalje unos', (await pokusaji()).join() === 'oce' && (await pre()).trim() === '');
      await upisi('<img src=x onerror=alert(1)>'); await p.waitForFunction(() => document.querySelectorAll('#tried li').length === 2); t('HTML u unosu je samo tekst', await p.locator('#tried img').count() === 0);
      await upisi('Bože moj'); await cekaj('#pda'); t('početak rečenice: pita za cijelu', /zašto si me ostavio/.test(await pre()) && (await pokusaji()).length === 2, await pre());
      await upisi('Bože'); await cekaj('#pda'); t('jedna riječ kojom odgovor počinje: pita za cijeli, s jednim upitnikom', /zašto si me ostavio\? /.test(await pre()) && (await pokusaji()).length === 2, await pre());
      await upisi('žedan sam'); await kutija(); await dalje();

      // 7. broj uz ime, spor poslužitelj i prekid veze
      await upisi('Ivan Pavao III'); await cekaj('#tried li'); t('papa s krivim brojem ne prolazi i ne nudi se', (await pokusaji()).length === 1 && await p.locator('#pda').count() === 0);
      await upisi('Pavao'); await tekst('#pre', /više odgovora/); t('početak koji imaju tri pape: traži još koju riječ, ne otkriva imena', !/VI|II/.test(await pre()) && (await pokusaji()).length === 1, await pre());
      const SUD = /\/functions\/v1\/sudac/, RPC = /\/rpc\/potvrdi_prijedlog/;
      await p.route(SUD, async r => { if (r.request().method() === 'POST') await new Promise(x => setTimeout(x, 1200)); await r.continue(); });
      await upisi('Grugr'); await tekst('#pre', /Provjeravam/); await p.keyboard.type('xyz'); await p.keyboard.press('Enter');
      t('spor poslužitelj: piše „Provjeravam…”, a tipke ne mijenjaju poslani unos', await p.inputValue('#ans') === 'Grugr'); await p.waitForFunction(() => !document.querySelector('#ans').readOnly); await p.unroute(SUD);
      await p.route(SUD, async r => { if (r.request().method() === 'POST') { await r.fetch(); await r.abort(); } else await r.continue(); });   // presuđeno kao krivo, a odgovor se izgubio
      await upisi('Brzgr'); await tekst('#pre', /Nema veze/); await p.unroute(SUD); await p.press('#ans', 'Enter'); await p.waitForFunction(() => document.querySelectorAll('#tried li').length === 3);
      t('izgubljen odgovor nakon krivog: ponovno slanje ga pokaže jednom', (await pokusaji()).filter(x => x === 'Brzgr').length === 1);
      const n7 = (await pokusaji()).length; await p.route(SUD, r => r.request().method() === 'POST' ? r.abort() : r.continue());
      await upisi('Benedkit XVI'); await tekst('#pre', /Nema veze/); t('prekid veze nije krivi pokušaj i unos ostaje u polju', (await pokusaji()).length === n7 && await p.inputValue('#ans') === 'Benedkit XVI'); await p.unroute(SUD);
      await p.press('#ans', 'Enter'); await cekaj('#pda'); t('ponovno slanje nakon prekida: pita za pravoga', /Benedikt XVI/.test(await pre()), await pre()); await mir();
      await p.route(RPC, async r => { if (r.request().method() === 'POST') { await r.fetch(); await r.abort(); } else await r.continue(); });   // baza je prihvatila, a odgovor se izgubio
      await p.press('#ans', 'Enter'); await tekst('#pre', /Nema veze/); await p.unroute(RPC); await mir(); await p.press('#ans', 'Enter');
      t('izgubljen odgovor nakon Da: ponovljeni Enter pokaže priznat odgovor', /Benedikt XVI/.test(await kutija()), await kutija()); await dalje();

      // 8. poznati krivi, pa istek ili preskakanje
      await upisi('Božić'); await cekaj('#tried li'); const e8 = await err(); t('poznati krivi: objašnjenje autora', e8.length > 20 && !/nema na našem popisu/.test(e8), e8);
      if (ime === 'računalo') {
        await p.waitForSelector('#nx', { timeout: 45000 }); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
        t('Enter u trenutku isteka ne preskače odgovor', await p.locator('#nx').isEnabled() && /Vrijeme je isteklo/.test(await kutija()));
        t('istek: pokušaj ostaje zapisan', /Pokušaji: Božić/.test(await kutija()), await kutija());
      } else { await p.locator('#skip').click(); t('preskakanje nakon krivog pokušaja', /Preskočeno/.test(await kutija())); }
      await p.locator('#nx').click(); await p.getByRole('button', { name: /Rezultat/ }).click({ timeout: 15000 }); await cekaj('#rez'); await p.waitForTimeout(400);

      // zapis u bazi
      const ig = (await q(`select id, km from igra.igre where nacin = 'dnevni' order by created_at desc limit 1`))[0];
      const z = await q('select kategorija_id k, unos, ishod from igra.pokusaji where igra_id = $1 order by kategorija_id, redni', [ig.id]), na = k => z.filter(x => x.k === k).map(x => x.ishod + (x.unos ? ':' + x.unos : '')).join(' > ');
      t('baza: svaki pokušaj i ishod točno jednom', na('apostoli') === 'tocno:Tmoa' && na('zastitnicieuropgr') === 'nepoznato:u Bariju > tocno:Bari' && /^(nepoznato|krivo_poznato):oce > nepoznato:<img src=x onerror=alert\(1\)> > tocno:žedan sam$/.test(na('rijeci'))
        && na('pape') === 'nepoznato:Ivan Pavao III > nepoznato:Grugr > nepoznato:Brzgr > tocno:Benedkit XVI' && na(DAN[7]) === 'krivo_poznato:Božić > ' + (ime === 'računalo' ? 'isteklo' : 'preskoceno'), DAN.map(k => k + ' = ' + na(k)));
      t('kilometri na ekranu i u bazi su isti', parseInt(await p.innerText('.rezkm'), 10) === ig.km);
      t('bez grešaka na stranici', !greske.length, greske); await ctx.close();
    }
  } catch (e) { palo.push('iznimka: ' + e.message); console.error(e); }
  await b.close(); await st.ugasi();
  console.log(`\nProšlo ${ok}, palo ${palo.length}${palo.length ? ': ' + palo.join(' | ') : ''}`); process.exit(palo.length ? 1 : 0);
})();
