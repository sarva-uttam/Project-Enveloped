// Exports web-sized copies of the 53 owner-approved concept covers for the showroom catalogue.
// Source originals stay untouched in assets/catalogue/ (1024 × 1536 WebP). Output: public/images/covers/<slug>-<w>.webp.
// Resizing and WebP encoding run in headless Chromium (canvas, high-quality smoothing), so no extra image tool is needed.
//
// Usage (from website/): node tools/catalogue-covers/build.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../..');
const assets = resolve(repo, 'assets/catalogue');
const out = resolve(here, '../../public/images/covers');
const WIDTHS = [320, 480, 960];
const QUALITY = 0.82;

// The five covers approved first are stored under their concept-design slugs.
const EARLY = ['festival-of-lights', 'red-envelope', 'moonlit-welcome', 'garden-vows', 'birthday-surprise'];
const manifest = JSON.parse(readFileSync(resolve(assets, 'proposals-2026-11-28/manifest.json'), 'utf8'));
const sources = [
  ...EARLY.map((slug) => ({ slug, file: resolve(assets, slug, 'approved-cover.webp') })),
  ...manifest.map((m) => {
    if (m.status !== 'owner-approved') throw new Error(`${m.slug} is not owner-approved`);
    return { slug: m.slug, file: resolve(assets, 'proposals-2026-11-28', m.file) };
  }),
];
if (sources.length !== 53) throw new Error(`expected 53 approved covers, found ${sources.length}`);

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
let total = 0;
for (const { slug, file } of sources) {
  const dataUrl = `data:image/webp;base64,${readFileSync(file).toString('base64')}`;
  const encoded = await page.evaluate(async ({ dataUrl, widths, quality }) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    if (Math.abs(img.naturalWidth / img.naturalHeight - 2 / 3) > 0.005) throw new Error(`not 2:3: ${img.naturalWidth}x${img.naturalHeight}`);
    const results = [];
    for (const w of widths) {
      const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
      const canvas = new OffscreenCanvas(w, h);
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      const blob = await canvas.convertToBlob({ type: 'image/webp', quality });
      if (blob.type !== 'image/webp') throw new Error('this browser cannot encode WebP');
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      results.push({ w, b64: btoa(bin) });
    }
    return results;
  }, { dataUrl, widths: WIDTHS, quality: QUALITY });
  for (const { w, b64 } of encoded) {
    const buf = Buffer.from(b64, 'base64');
    total += buf.length;
    writeFileSync(resolve(out, `${slug}-${w}.webp`), buf);
  }
}
await browser.close();
console.log(`${sources.length} covers × ${WIDTHS.length} widths written to public/images/covers (${(total / 1048576).toFixed(1)} MB)`);
