// Labelled top-down plan capture of the Christmas room with the demonstration's camera passage and stops.
//   node e2e/kit-plan.mjs [outFile]   Env: BASE (default http://127.0.0.1:4173/)
import { chromium } from 'playwright-core';
const BASE = process.env.BASE ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[2] ?? 'docs/reviews/christmas-kit/journey/plan-top-down.jpg';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2 })).newPage();
await page.goto(`${BASE}kit.html?view=top&panel=0&markers=0&light=neutral`, { timeout: 240000 });
await page.waitForFunction(() => window.__kit?.built && document.querySelector('.overlay')?.hidden && document.querySelector('.kitStop'), null, { timeout: 240000 });
await page.waitForTimeout(500);
await page.screenshot({ path: OUT, type: 'jpeg', quality: 90 });
console.log('wrote', OUT);
await browser.close();
