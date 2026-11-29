/* Hodočasnik: zlatna točkica na gumbu „Stanje na putu” kad na stranici put.html ima nešto novo.
   Prvi posjet ne pali točkicu, nego samo zapamti postojeće vijesti. Stranica put.html pamti što je igrač vidio
   pod istim ključem. Radi odvojeno od igre: ako ova datoteka ne učita, igra radi kao i prije. */
(() => {
  const KEY = 'hodocasnik2:put-vidjeno';
  const btn = document.getElementById('putBtn');
  if (!btn) return;
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const set = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  const rijec = n => (n % 10 === 1 && n % 100 !== 11) ? 'nova vijest' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'nove vijesti' : 'novih vijesti';
  fetch('data/promjene.json', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : null)
    .then(L => {
      if (!Array.isArray(L) || !L.length) return;
      const ids = L.map(e => e && e.id).filter(Boolean), seen = get();
      if (!Array.isArray(seen)) { set(ids); return; }
      const n = ids.filter(id => !seen.includes(id)).length;
      if (!n) return;
      btn.classList.add('new');
      const t = `Stanje na putu: ${n} ${rijec(n)}`;
      btn.setAttribute('aria-label', t); btn.title = t;
    })
    .catch(() => {});
})();
