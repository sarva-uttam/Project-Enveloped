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
const list = (process.env.BEATS || 'intro,approachDoor:2.4,approachDoor:3.3,reachKnob:0.5,reachKnob:1.25,openDoor:0.3,openDoor:0.55,openDoor:0.85,openDoor:1.3,walk:1.5,walk:3,walk:5.5,walk:8,walk:10.5,walk:12.5,walk:15,sit:1.4,watch,pokerReach:1.6,poke:1.6,poke:2.2,pokerLower:0.8,twinkle,awaitPickup,lean:1.2,grip:0.9,lift:1.4,lift:2.8,untie:0.6,untie:1.3,untie:1.85,untie:2.2,untie:2.45,untie:2.7,openLid:0.8,awaitEnvelope,flight:0.5,flight:1.6,flight:3.4,extract:0.6,extract:1.2,extract:1.7,extract:2.2,unfold:0.5,unfold:1.0,unfold:1.6,unfold:2.0,arrive:0.3,arrive:0.6,reading,lower:0.6,ending:2,ending:6').split(',');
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
