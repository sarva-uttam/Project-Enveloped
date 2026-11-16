// Merry Christmas template: paused captures at journey beats (review route), 384 x 832 portrait, DPR 2.8125.
// BASE (default http://127.0.0.1:5173), OUT (docs/reviews/merry-christmas/beats), BEATS=beat[:t],...
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const BASE = process.env.BASE || 'http://127.0.0.1:5173';
const OUT = process.env.OUT || 'docs/reviews/merry-christmas/beats';
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const page = await browser.newPage({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
const list = (process.env.BEATS || 'intro,approachDoor:2.2,push:0.9,push:1.5,enter,lookTree,window,toFire:2.5,toFire:4,sit:1.6,watch,pokerReach:1.6,poke:1.4,pokerLower:0.6,twinkle,toGift:2.4,awaitPickup,kneel:1.4,grip:0.8,lift:1.4,lift:2.4,untie:0.8,openLid:0.9,awaitEnvelope,flight:0.4,flight:1.4,flight:3.6,card:0.9,reading,lower:0.5,sitEnd:2.2,ending:2,ending:8').split(',');
await page.goto(`${BASE}/merry-christmas.html?panel=0&frame=fill`);
await page.waitForFunction(() => window.__page && window.__page.exp && window.__page.exp.ms.pipeline.last.calls > 0, null, { timeout: 180000 });
const out = [];
for (const item of list) {
  const [beat, t] = item.split(':');
  await page.evaluate(([b, tt]) => window.__goto(b, tt === undefined ? window.__page.exp.timeline.durations[b] * 0.5 : Number(tt)), [beat, t]);
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__page.frame());
  await page.waitForTimeout(300);
  const name = `${String(out.length).padStart(2, '0')}-${beat}${t ? '-' + t : ''}`;
  await page.screenshot({ path: join(OUT, `${name}.jpg`), type: 'jpeg', quality: 82 });
  const st = await page.evaluate(() => ({ ...window.__page.exp.stats(), hands: window.__page.exp.handsVisible }));
  out.push({ name, ...st });
  console.log(name, st.calls, st.triangles, JSON.stringify(st.hands));
}
writeFileSync(join(OUT, 'results.json'), JSON.stringify({ date: new Date().toISOString(), browser: browser.version(), errors, out }, null, 2));
console.log('errors', errors.length, errors.slice(0, 6));
await browser.close();
