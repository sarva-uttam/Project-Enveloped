// Derive the decorative border from the owner's reference: cream background keyed out, centre cleared,
// halved with nearest-neighbour sampling (pixel art stays crisp). Output: RGBA PNG.
import { chromium } from '/home/sarvauttam/projects/Big-Project-2026-experiments/christmas-room-pixel-01/node_modules/playwright-core/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const [src, out] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage();
const d = await p.evaluate(async (uri) => {
  const im = new Image(); im.src = uri; await im.decode();
  const W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const px = g.getImageData(0, 0, W, H), a = px.data;
  const bg = [250, 241, 224];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, dr = a[i] - bg[0], dg = a[i + 1] - bg[1], db = a[i + 2] - bg[2];
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    const inner = (x > 250 && x < W - 250 && y > 190 && y < H - 190) || (x > 170 && x < W - 170 && y > 250 && y < H - 254);
    if (inner || dist < 30) a[i + 3] = 0; else if (dist < 46) a[i + 3] = Math.round(255 * (dist - 30) / 16);
  }
  g.putImageData(px, 0, 0);
  const o = document.createElement('canvas'); o.width = W / 2; o.height = H / 2; const og = o.getContext('2d'); og.imageSmoothingEnabled = false; og.drawImage(c, 0, 0, W / 2, H / 2);
  return o.toDataURL('image/png');
}, 'data:image/png;base64,' + readFileSync(src).toString('base64'));
writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); await b.close();
