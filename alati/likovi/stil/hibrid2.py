"""Zaglađivanje iz igre (Scale2x i dorada) na trakama: python3 hibrid2.py ULAZ IZLAZ D [scale2x 0/1]"""
import os, sys, base64, glob
from playwright.sync_api import sync_playwright
SRC, OUT, D, S2X = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4] == '1'
os.makedirs(OUT, exist_ok=True)
FN = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hib_fn.js')).read()
JS = FN + """
async function obradi(url, n, D, s2x) {
  const img = new Image(); img.src = url; await img.decode();
  const W = img.width / n, H = img.height, P = 3;
  const k = s2x ? D : 1;   // s2x: ulaz su pikseli (jedan piksel -> D), inače ulaz već ima konačnu veličinu
  const out = document.createElement('canvas'); out.width = W * k * n; out.height = H * k; const og = out.getContext('2d');
  for (let i = 0; i < n; i++) {
    const c = document.createElement('canvas'); c.width = W + 2 * P; c.height = H + 2 * P;
    c.getContext('2d').drawImage(img, i * W, 0, W, H, P, P, W, H);
    let A;
    if (s2x) {
      const up = scale2x(scale2x(c)); A = document.createElement('canvas'); A.width = c.width * D; A.height = c.height * D;
      const g = A.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(up, 0, 0, A.width, A.height);
    } else A = c;
    const r = dorada(A, D);
    og.drawImage(r, P * k, P * k, W * k, H * k, i * W * k, 0, W * k, H * k);
  }
  return out.toDataURL('image/png');
}
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.set_content('<!DOCTYPE html><html><body></body></html>'); pg.add_script_tag(content=JS)
    fs = sorted(glob.glob(SRC + '/*.png'))
    for f in fs:
        url = 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
        res = pg.evaluate('([u, n, D, s]) => obradi(u, n, D, s)', [url, 12, D, S2X])
        open(os.path.join(OUT, os.path.basename(f)), 'wb').write(base64.b64decode(res.split(',')[1]))
    print(len(fs), OUT, errs or 'bez grešaka')
    b.close()
