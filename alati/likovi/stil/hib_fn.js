function scale2x(src) {
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
  const g = c.getContext('2d'), out = g.createImageData(w * 2, h * 2), o = out.data, px = (x, y) => { x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y)); return (y * w + x) * 4; };
  const eq = (i, j) => d[i] === d[j] && d[i + 1] === d[j + 1] && d[i + 2] === d[j + 2] && d[i + 3] === d[j + 3];
  const put = (x, y, i) => { const k = (y * w * 2 + x) * 4; o[k] = d[i]; o[k + 1] = d[i + 1]; o[k + 2] = d[i + 2]; o[k + 3] = d[i + 3]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const E = px(x, y), B = px(x, y - 1), Dd = px(x - 1, y), F = px(x + 1, y), H = px(x, y + 1);
    const ok = !eq(B, H) && !eq(Dd, F);
    put(x * 2, y * 2, ok && eq(Dd, B) ? Dd : E); put(x * 2 + 1, y * 2, ok && eq(B, F) ? F : E);
    put(x * 2, y * 2 + 1, ok && eq(Dd, H) ? Dd : E); put(x * 2 + 1, y * 2 + 1, ok && eq(H, F) ? F : E);
  }
  g.putImageData(out, 0, 0); return c;
}
function dorada(A, D) {
  const W = A.width, Hh = A.height, g = A.getContext('2d');
  const mkc = () => { const c = document.createElement('canvas'); c.width = W; c.height = Hh; return c; };
  const d = .7 * D, rim = mkc(), rg = rim.getContext('2d');
  rg.drawImage(A, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#ffffff'; rg.fillRect(0, 0, W, Hh);
  rg.globalCompositeOperation = 'destination-out'; rg.drawImage(A, -d, d);
  const sh = mkc(), sg = sh.getContext('2d');
  sg.drawImage(A, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#1a1030'; sg.fillRect(0, 0, W, Hh);
  sg.globalCompositeOperation = 'destination-out'; sg.drawImage(A, d * 1.4, -d * 1.4);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .38; g.drawImage(rim, 0, 0); g.globalAlpha = .16; g.drawImage(sh, 0, 0); g.restore();
  const out = mkc(), og = out.getContext('2d'), t = .6 * D;
  for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; og.drawImage(A, Math.cos(a) * t, Math.sin(a) * t); }
  og.globalCompositeOperation = 'source-in'; og.fillStyle = '#2a2032'; og.fillRect(0, 0, W, Hh);
  og.globalCompositeOperation = 'source-over'; og.drawImage(A, 0, 0);
  return out;
}
