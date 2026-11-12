// Frame strip around the Stage 1 hand-motion hitch: consecutive 1/120 s frames of the reach, rendered by
// the Stage 1 build (row "before") and the current build (row "after") from the same deterministic
// journey moments. Writes one JPEG.
//
//   BEFORE=http://127.0.0.1:4174/ AFTER=http://127.0.0.1:4173/ node e2e/hitch-strip.mjs [out.jpg]
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';

const OUT = process.argv[2] ?? 'docs/reviews/graphics-comparison/hitch-strip.jpg';
const BUILDS = [['Stage 1 (23628f1)', process.env.BEFORE ?? 'http://127.0.0.1:4174/'], ['Refined', process.env.AFTER ?? 'http://127.0.0.1:4173/']];
/** Two windows of six consecutive 1/120 s frames in the reach: the push-out toggling (t ~ 0.33 s) and
 *  the elbow-branch flip (t ~ 0.55 s) found by e2e/motion.mjs in the Stage 1 build. */
const WINDOWS = [0.3333, 0.5333].map((t0) => Array.from({ length: 6 }, (_, i) => +(t0 + i / 120).toFixed(4)));
const DEVICE = { viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, isMobile: true, hasTouch: true };
const CLIP = { x: 0, y: 200, width: 384, height: 420 };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const rows = [];
for (const win of WINDOWS) {
  for (const [label, base] of BUILDS) {
    const ctx = await browser.newContext(DEVICE);
    const page = await ctx.newPage();
    await page.goto(`${base}dev.html?t=detailed&chrome=0&hud=0`);
    await page.waitForFunction(() => window.__app?.exp?.arms && window.__app.exp.pipeline.last.calls > 0, null, { timeout: 120000 });
    const shots = [];
    for (const t of win) {
      await page.evaluate((t) => { window.__app.seek({ phase: 'reach', t }, true); window.__app.exp.pose(); window.__app.exp.render(); }, t);
      shots.push((await page.screenshot({ clip: CLIP, type: 'jpeg', quality: 90 })).toString('base64'));
    }
    rows.push({ label: `${label} — reach t = ${win[0].toFixed(3)} … ${win[win.length - 1].toFixed(3)} s`, shots });
    await ctx.close();
  }
}
// compose in a blank page
const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
const page = await ctx.newPage();
const jpg = await page.evaluate(async (rows) => {
  const fw = 200, fh = Math.round(200 * 420 / 384), pad = 6, head = 26;
  const c = document.createElement('canvas');
  c.width = pad + rows[0].shots.length * (fw + pad);
  c.height = rows.length * (fh + head + pad) + pad;
  const g = c.getContext('2d');
  g.fillStyle = '#16121a'; g.fillRect(0, 0, c.width, c.height);
  for (let r = 0; r < rows.length; r++) {
    const y = pad + r * (fh + head + pad);
    g.fillStyle = '#f4e9da'; g.font = '600 16px system-ui, sans-serif'; g.fillText(rows[r].label, pad, y + 18);
    for (let i = 0; i < rows[r].shots.length; i++) {
      const img = new Image(); img.src = `data:image/jpeg;base64,${rows[r].shots[i]}`; await img.decode();
      g.drawImage(img, pad + i * (fw + pad), y + head, fw, fh);
    }
  }
  return c.toDataURL('image/jpeg', 0.88).split(',')[1];
}, rows);
writeFileSync(OUT, Buffer.from(jpg, 'base64'));
console.log('wrote', OUT);
await browser.close();
