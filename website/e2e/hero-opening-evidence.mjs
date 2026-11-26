// Screenshots for the hero opening prototype v7 review (dev server). Writes PNG frames into OUT:
//   compact initial / settled at 360, 384, 412 and desktop; posed entrance and cascade frames at 384.
//   OUT=dir node e2e/hero-opening-evidence.mjs
import { chromium } from 'playwright-core';
const OUT = process.env.OUT; const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const URL0 = `${BASE}/prototype/hero-opening.html`;
const b = await chromium.launch();
const ctx = async (w, h, played = false) => { const c = await b.newContext({ viewport: { width: w, height: h } }); await c.addInitScript(([d, pl]) => { try { localStorage.setItem('enveloped.dev.preview', d); if (pl) sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } }, [w > 700 ? 'desktop' : 'mobile', played]); return c; };
for (const [w, h] of [[360, 740], [384, 832], [412, 915], [1366, 768]]) {
  const c = await ctx(w, h); const p = await c.newPage();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(600); // before the automatic start (1 s)
  await p.screenshot({ path: `${OUT}/${w}x${h}-initial.png` });
  await p.evaluate(() => window.hx.finish()); await p.waitForTimeout(3200); // the first cycle has opened and the letter is up
  await p.screenshot({ path: `${OUT}/${w}x${h}-settled.png` });
  await c.close();
}
{ // Posed entrance frames (seek), 384 × 832.
  const c = await ctx(384, 832); const p = await c.newPage();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(500);
  const times = (process.env.TIMES ?? '0.3,0.7,1.1,1.4,1.5,1.56,1.6,1.66,1.75,1.85,1.95,2.05,2.12,2.18,2.25,2.35,2.45,2.6,2.8,3.0').split(',').map(Number);
  for (const t of times) { await p.evaluate((v) => window.hx.seek(v), t); await p.waitForTimeout(60); await p.screenshot({ path: `${OUT}/f-${t.toFixed(2)}.png`, clip: { x: 0, y: 60, width: 384, height: 772 } }); }
  await c.close();
}
await b.close();

