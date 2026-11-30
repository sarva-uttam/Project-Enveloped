// Exports web-sized copies of the four owner-approved "Inside an invitation" illustrations (30 Nov 2026).
// Originals: assets/story/inside-an-invitation-2026-11-30/*.png (untouched). Output: public/images/story/<name>-<w>.webp.
// Resizing and WebP encoding run in headless Chromium (canvas, high-quality smoothing), as for the catalogue covers.
//
// Usage (from website/): node tools/story-art/build.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, '../../../assets/story/inside-an-invitation-2026-11-30');
const out = resolve(here, '../../public/images/story');
const NAMES = ['1-enter', '2-explore', '3-discover', '4-read'];
const WIDTHS = [420, 840];
const QUALITY = 0.82;
mkdirSync(out, { recursive: true });

const b = await chromium.launch();
const p = await b.newPage();
for (const name of NAMES) {
  const dataUrl = 'data:image/png;base64,' + readFileSync(resolve(src, `${name}.png`)).toString('base64');
  for (const w of WIDTHS) {
    const webp = await p.evaluate(async ({ dataUrl, w, q }) => {
      const img = new Image(); img.src = dataUrl; await img.decode();
      const h = Math.round((img.naturalHeight / img.naturalWidth) * w);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      const blob = await new Promise((r) => c.toBlob(r, 'image/webp', q));
      return { h, data: Array.from(new Uint8Array(await blob.arrayBuffer())) };
    }, { dataUrl, w, q: QUALITY });
    writeFileSync(resolve(out, `${name}-${w}.webp`), Buffer.from(webp.data));
    console.log(`${name}-${w}.webp ${w}×${webp.h} ${webp.data.length} bytes`);
  }
}
await b.close();
