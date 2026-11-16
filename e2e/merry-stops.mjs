// Merry Christmas template: captures the review stops of the set (checkpoint 1) at the 384 x 832 portrait.
// BASE (default http://127.0.0.1:5173), OUT (default docs/reviews/merry-christmas/stops), STOPS=a,b,c.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const BASE = process.env.BASE || 'http://127.0.0.1:5173';
const OUT = process.env.OUT || 'docs/reviews/merry-christmas/stops';
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const page = await browser.newPage({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const stops = (process.env.STOPS || 'porch,reach,sofa,tree,window,approach,seated,poker,gifts,collect,kneel,overview,top').split(',');
const out = [];
for (const s of stops) {
  await page.goto(`${BASE}/merry-christmas.html?stops=1&view=${s}&panel=0&frame=fill`);
  await page.waitForFunction(() => window.__merry && window.__merry.pipeline.last.calls > 0, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  const st = await page.evaluate(() => ({ calls: window.__merry.pipeline.last.calls, tris: window.__merry.pipeline.last.triangles, view: window.__merry.pipeline.view }));
  await page.screenshot({ path: join(OUT, `${s}.jpg`), type: 'jpeg', quality: 82 });
  out.push({ stop: s, ...st });
  console.log(s, st.calls, st.tris);
}
writeFileSync(join(OUT, 'results.json'), JSON.stringify({ date: new Date().toISOString(), browser: browser.version(), errors, out }, null, 2));
console.log('errors', errors.length, errors.slice(0, 5));
await browser.close();
