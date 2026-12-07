-- Igra ne koristi prijavu, pa funkcije smije pozivati samo anonimna uloga.
revoke execute on function public.dnevni_put(date), public.vjezba(int), public.zabiljezi(jsonb),
  public.zavrsi_put(jsonb), public.statistika_dana(date) from authenticated;
comment on function public.dnevni_put(date) is 'Javno: osam kategorija dana (najviše sutrašnji dan, zbog vremenskih zona) i šale.';
comment on function public.vjezba(int) is 'Javno: nasumične kategorije za vježbu.';
comment on function public.zabiljezi(jsonb) is 'Javno: anonimni upisi igrača za jednu kategoriju.';
comment on function public.zavrsi_put(jsonb) is 'Javno: anonimni zbroj završenoga puta.';
comment on function public.statistika_dana(date) is 'Javno: zbrojevi dana, bez pojedinačnih upisa.';