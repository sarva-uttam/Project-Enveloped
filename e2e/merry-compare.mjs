// Merry Christmas template: matched before/after portrait captures and cost figures (review route,
// 384 x 832, DPR 2.8125, SwiftShader software rendering: timings are comparative only, not phone results).
// STATES=label=beat:t,... (beat names differ between revisions, so each run passes its own mapping)
// BASE (default http://127.0.0.1:5173), OUT (docs/reviews/merry-christmas/compare/<TAG>), TAG (after)
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const BASE = process.env.BASE || 'http://127.0.0.1:5173';
const TAG = process.env.TAG || 'after';
const OUT = process.env.OUT || `docs/reviews/merry-christmas/compare/${TAG}`;
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const DEFAULT = 'porch=intro:0,door=openDoor:0.9,walk-window=walk:7.5,seated=watch:0.8,poker=poke:1.6,held=awaitEnvelope:0,flight=flight:1.6,reading=reading:0,ending=ending:3';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const page = await browser.newPage({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
const t0 = Date.now();
await page.goto(`${BASE}/merry-christmas.html?panel=0&frame=fill`);
await page.waitForFunction(() => window.__page && window.__page.exp && window.__page.exp.ms.pipeline.last.calls > 0, null, { timeout: 240000 });
const readyMs = Date.now() - t0;
// estimated texture memory: every texture reachable from scene materials, width x height x 4 bytes, x4/3
// for mipmapped textures (an estimate from image sizes, not a driver measurement)
const texMem = await page.evaluate(() => {
  const seen = new Set(); let bytes = 0;
  window.__page.exp.ms.scene.traverse((o) => {
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) for (const k of Object.keys(m)) {
      const t = m[k];
      if (!t || !t.isTexture || seen.has(t)) continue;
      seen.add(t);
      const img = t.image; const w = img?.width || 0, h = img?.height || 0;
      bytes += w * h * 4 * (t.generateMipmaps && t.minFilter !== 1003 && t.minFilter !== 1006 ? 4 / 3 : 1);
    }
  });
  return { textures: seen.size, mb: +(bytes / 1048576).toFixed(2) };
});
const out = [];
for (const item of (process.env.STATES || DEFAULT).split(',')) {
  const [label, spec] = item.split('=');
  const [beat, t] = spec.split(':');
  await page.evaluate(([b, tt]) => window.__goto(b, Number(tt)), [beat, t]);
  await page.waitForTimeout(500);
  // frame timing: 12 renders of the paused frame (software; comparative only)
  const ms = await page.evaluate(() => { const a = []; for (let i = 0; i < 12; i++) { const s = performance.now(); window.__page.frame(); a.push(performance.now() - s); } a.sort((x, y) => x - y); return +a[6].toFixed(1); });
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(OUT, `${label}.jpg`), type: 'jpeg', quality: 82 });
  const st = await page.evaluate(() => window.__page.exp.stats());
  out.push({ label, beat, t: Number(t), calls: st.calls, triangles: st.triangles, frameMsP50: ms, geometries: st.geometries, textures: st.textures, programs: st.programs });
  console.log(label, beat, t, st.calls, st.triangles, ms);
}
writeFileSync(join(OUT, 'costs.json'), JSON.stringify({ date: new Date().toISOString(), tag: TAG, browser: browser.version(), method: 'SwiftShader software rendering, 384x832 CSS px, DPR 2.8125; frame ms = median of 12 synchronous paused-frame renders (comparative only); texture MB estimated from image sizes', readyMs, texMem, errors, out }, null, 2));
console.log('ready', readyMs, 'ms; textures', JSON.stringify(texMem), 'errors', errors.length, errors.slice(0, 4));
await browser.close();
