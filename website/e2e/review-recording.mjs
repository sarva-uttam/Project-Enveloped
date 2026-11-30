// Normal-speed portrait recording of the review candidate (384 × 832): automatic hero entrance, impact and settle,
// the first letter cycle, then Browse templates → catalogue → one concept detail → its enquiry panel.
// Headless desktop Chromium, software rendering; not a phone or frame-rate result.
//   npm run build && npm run preview (or npm run dev), then: BASE=… OUT=dir node e2e/review-recording.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/review-recording';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 384, height: 832 }, recordVideo: { dir: OUT, size: { width: 384, height: 832 } } });
const p = await c.newPage();
const marks = []; const t0 = Date.now(); const mark = (what) => marks.push({ s: +((Date.now() - t0) / 1000).toFixed(1), what });

await p.goto(BASE + '/'); mark('home: compact start; the entrance begins by itself');
await p.waitForTimeout(4500); mark('settled: envelope floating');
await p.waitForTimeout(7000); mark('first letter cycle');
const btn = p.locator('.hx7 .btn').first();
const box = await btn.boundingBox();
await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 }); await p.waitForTimeout(300);
await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2); mark('Browse templates');
await p.waitForTimeout(1500);
for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 260); await p.waitForTimeout(450); }
mark('catalogue: annual celebrations');
await p.goto(BASE + '/templates/holi'); mark('concept detail: Colours in the Courtyard');
await p.waitForTimeout(1500);
for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 220); await p.waitForTimeout(500); }
await p.locator('.detail__cta [data-enquire]').click(); mark('enquiry panel');
await p.waitForTimeout(2500);
const wall = (Date.now() - t0) / 1000;
const video = p.video();
await c.close();
const raw = await video.path();
renameSync(raw, `${OUT}/384x832-review-candidate.webm`);
writeFileSync(`${OUT}/marks.json`, JSON.stringify({ wallClockSeconds: +wall.toFixed(1), marks, method: 'Headless desktop Chromium, software rendering, recorded at normal speed.' }, null, 2));
await b.close();
console.log('wall clock', wall.toFixed(1), 's');
