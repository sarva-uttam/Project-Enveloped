// Homepage cascade review at 360 × 740, 384 × 832 and 412 × 915: layout-shift entries (what moved, how far, when)
// and a frame strip of the natural run. Records the movement for the owner's judgement; it changes nothing.
// Headless desktop Chromium, software rendering: timings and frames are indicative, not a phone result.
//   npm run dev, then: OUT=dir node e2e/cascade-review.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/cascade-review';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const report = [];
// Times after page load (ms): compact start, envelope flying, just after impact, mid-fall, landing, settled.
const FRAMES = [700, 1900, 2750, 2950, 3250, 4600];

for (const [w, h] of [[360, 740], [384, 832], [412, 915]]) {
  const c = await b.newContext({ viewport: { width: w, height: h } });
  await c.addInitScript(() => {
    window.__shifts = [];
    const label = (n) => (n && n.nodeType === 1 ? `${n.tagName.toLowerCase()}${n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/)[0] : ''}` : String(n?.nodeName ?? ''));
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__shifts.push({ t: Math.round(e.startTime), value: +e.value.toFixed(4), input: e.hadRecentInput, sources: (e.sources || []).map((s) => ({ node: label(s.node), from: Math.round(s.previousRect.top), to: Math.round(s.currentRect.top), height: Math.round(s.currentRect.height) })) }); }).observe({ type: 'layout-shift', buffered: true });
  });
  const p = await c.newPage();
  const t0 = Date.now(); await p.goto(BASE + '/');
  const shots = [];
  for (const at of FRAMES) {
    const wait = at - (Date.now() - t0); if (wait > 0) await p.waitForTimeout(wait);
    const path = `${OUT}/${w}x${h}-${String(at).padStart(4, '0')}ms.jpg`;
    await p.screenshot({ path, type: "jpeg", quality: 80 }); shots.push({ at, actualMs: Date.now() - t0, path });
  }
  const shifts = await p.evaluate(() => window.__shifts);
  const cls = +shifts.filter((s) => !s.input).reduce((a, s) => a + s.value, 0).toFixed(3);
  const viewportShare = await p.evaluate(() => {
    const hero = document.querySelector('[data-hx7]').getBoundingClientRect();
    return { heroBottom: Math.round(hero.bottom), viewport: innerHeight };
  });
  report.push({ size: `${w}x${h}`, cls, shifts, shots, ...viewportShare });
  console.log(`${w}x${h} CLS ${cls}`, JSON.stringify(shifts.map((s) => ({ t: s.t, v: s.value, moved: s.sources.map((x) => `${x.node} ${x.from}→${x.to}`) }))));
  await c.close();
}
await b.close();
writeFileSync(`${OUT}/results.json`, JSON.stringify(report, null, 2));
