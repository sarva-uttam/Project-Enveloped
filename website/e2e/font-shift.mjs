// Separates headline font-loading movement from the approved cascade on the production build.
// Each width runs RUNS times twice: once with the Fraunces .woff2 requests blocked (fallback font only, no swap: the
// cascade's own score) and once normally. The difference is the font's share. Also lists layout shifts whose
// sources include the hero title and reports which local fallback the headline used before Fraunces arrived.
// Headless desktop Chromium on Linux (fallback DejaVu Serif): phones have Georgia (iPhone) or Noto Serif (Android).
//   npm run build && npm run preview, then: BASE=http://127.0.0.1:4190 OUT=dir node e2e/font-shift.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4190';
const OUT = process.env.OUT ?? 'docs/evidence/font-shift';
const RUNS = Number(process.env.RUNS ?? 3);
const DELAY = Number(process.env.DELAY ?? 0);
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();

async function run(w, h, blockFonts) {
  const c = await b.newContext({ viewport: { width: w, height: h } });
  if (blockFonts) await c.route(/\.woff2(\?|$)/, (r) => r.abort());
  // DELAY=ms: fonts still arrive, but late (a slow phone connection), so the swap really happens mid-entrance.
  else if (DELAY) await c.route(/\.woff2(\?|$)/, async (r) => { await new Promise((res) => setTimeout(res, DELAY)); await r.continue(); });
  await c.addInitScript(() => {
    window.__shifts = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shifts.push({ t: Math.round(e.startTime), v: e.value, title: (e.sources || []).some((s) => s.node && s.node.closest && s.node.closest('.hero__title')) }); }).observe({ type: 'layout-shift', buffered: true });
  });
  const p = await c.newPage();
  await p.goto(BASE + '/');
  await p.waitForTimeout(5200);
  const r = await p.evaluate(() => ({
    shifts: window.__shifts,
    fontsLoaded: [...document.fonts].filter((f) => f.family.includes('Fraunces') && f.status === 'loaded').map((f) => f.style),
  }));
  await c.close();
  const total = r.shifts.reduce((a, s) => a + s.v, 0);
  const early = r.shifts.filter((s) => s.t < 1500).reduce((a, s) => a + s.v, 0); // before the impact at ~1.6 s
  return { total: +total.toFixed(4), beforeImpact: +early.toFixed(4), titleSources: +r.shifts.filter((s) => s.title).reduce((a, s) => a + s.v, 0).toFixed(4), fontsLoaded: r.fontsLoaded };
}

const report = [];
for (const [w, h] of [[360, 740], [384, 832], [412, 915]]) {
  const normal = []; const blocked = [];
  for (let i = 0; i < RUNS; i++) { normal.push(await run(w, h, false)); blocked.push(await run(w, h, true)); }
  const med = (a, k) => { const v = a.map((x) => x[k]).sort((x, y) => x - y); return v[Math.floor(v.length / 2)]; };
  const row = { size: `${w}x${h}`, normalMedian: med(normal, 'total'), cascadeOnlyMedian: med(blocked, 'total'), fontShare: +(med(normal, 'total') - med(blocked, 'total')).toFixed(4), normalBeforeImpactMedian: med(normal, 'beforeImpact'), normal, blocked };
  report.push(row);
  console.log(row.size, 'normal', row.normalMedian, 'cascade-only', row.cascadeOnlyMedian, 'font share', row.fontShare, 'pre-impact', row.normalBeforeImpactMedian, 'loaded', JSON.stringify(normal[0].fontsLoaded));
}
await b.close();
writeFileSync(`${OUT}/results.json`, JSON.stringify({ method: `production preview, headless Chromium, Linux fallback fonts${DELAY ? `, font files delayed ${DELAY} ms` : ''}`, runs: RUNS, report }, null, 2));
