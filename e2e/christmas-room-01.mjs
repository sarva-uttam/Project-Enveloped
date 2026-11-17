// Christmas room experiment 01: scripted review captures and checks (review route, 384 x 832 CSS px portrait,
// DPR 2.8125 = the S24 Ultra's 1080 px wide buffer, SwiftShader software rendering: timings are comparative
// only and say nothing about phone performance).
//   BASE (default http://127.0.0.1:5181/)  OUT (default docs/experiments/christmas-room-01/first-delivery)
//   W (internal art width, default 360)     QUICK=1 start/end stills only (iteration)
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE || 'http://127.0.0.1:5181/';
const OUT = process.env.OUT || 'docs/experiments/christmas-room-01/first-delivery';
const W = process.env.W || '360';
const QUICK = process.env.QUICK === '1';
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const context = await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, isMobile: true, hasTouch: true });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.stack || String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
const t0 = Date.now();
await page.goto(`${BASE}christmas-room-01.html?panel=0&frame=fill&w=${W}`);
await page.waitForFunction(() => window.__exp && window.__exp.ready && window.__exp.room.pipeline.last.calls > 0, null, { timeout: 300000 });
const readyMs = Date.now() - t0;
const shot = async (name) => { await page.screenshot({ path: join(OUT, `${name}.png`) }); };
const sampleFrames = async (ms) => page.evaluate(async (ms) => {
  const e = window.__exp; e.unfreeze(); e.frameTimes.length = 0;
  await new Promise((r) => setTimeout(r, ms));
  const f = [...e.frameTimes].sort((a, b) => a - b), at = (x) => f[Math.min(f.length - 1, Math.floor(f.length * x))];
  return { frames: f.length, p50: +at(0.5).toFixed(1), p95: +at(0.95).toFixed(1), stats: e.room.stats() };
}, ms);

const result = { base: BASE, viewport: '384x832 CSS px, DPR 2.8125 (1080x2340 device px)', browser: `Chromium ${browser.version()} headless, SwiftShader (software WebGL)`, artWidth: Number(W), readyMs, checks: {}, frames: {} };
result.clearance = await page.evaluate(() => window.__exp.clearance);
result.buildMs = await page.evaluate(() => +window.__exp.room.buildMs.toFixed(0));
result.merge = await page.evaluate(() => window.__exp.room.merge);
result.texture = await page.evaluate(() => {
  const seen = new Set(); let bytes = 0;
  window.__exp.room.scene.traverse((o) => {
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) for (const k of Object.keys(m)) { const t = m[k]; if (!t || !t.isTexture || seen.has(t)) continue; seen.add(t); const img = t.image; bytes += (img?.width || 0) * (img?.height || 0) * 4 * (t.generateMipmaps ? 4 / 3 : 1); }
  });
  return { textures: seen.size, mbEstimate: +(bytes / 1048576).toFixed(2), note: 'width x height x 4 bytes (x4/3 when mipmapped) from image sizes; not a driver measurement' };
});

await page.evaluate(() => window.__exp.freeze(2.0));
await shot('01-start');
if (!QUICK) result.frames.start = await sampleFrames(6000);

// the guest control: a real tap, then a second tap while moving (must be ignored)
await page.evaluate(() => window.__exp.freeze(2.0));
const btn = page.locator('.crEnter');
result.checks.enterVisible = await btn.isVisible();
await page.evaluate(() => window.__exp.unfreeze());
await btn.tap();
await page.waitForTimeout(300);
const afterTap = await page.evaluate(() => ({ state: window.__exp.room.rig.state, progress: window.__exp.room.rig.progress }));
result.checks.tapStartsMove = afterTap.state === 'moving';
await page.evaluate(() => window.__exp.enter()); // repeated tap: ignored by the rig
result.checks.repeatTapIgnored = await page.evaluate((p) => window.__exp.room.rig.state === 'moving' && window.__exp.room.rig.progress >= p, afterTap.progress);
result.checks.buttonHiddenDuringMove = !(await btn.isVisible()) || (await btn.evaluate((el) => getComputedStyle(el).pointerEvents === 'none'));

// frame times while the journey is moving (real-time playback; software frames are slow, so the move is still
// under way after this sample)
if (!QUICK) result.frames.moving = await page.evaluate(async () => {
  const e = window.__exp; e.frameTimes.length = 0;
  await new Promise((r) => setTimeout(r, 5000));
  const f = [...e.frameTimes].sort((a, b) => a - b), at = (x) => f[Math.min(f.length - 1, Math.floor(f.length * x))];
  return { frames: f.length, p50: +at(0.5).toFixed(1), p95: +at(0.95).toFixed(1), state: e.room.rig.state, progress: +e.room.rig.progress.toFixed(2), stats: e.room.stats() };
});
// hidden tab: the loop stops and the clock does not advance; it resumes on return
const hidden = await page.evaluate(async () => {
  const e = window.__exp, set = (v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
  set(true); const c0 = e.clock(), p0 = e.room.rig.progress, stopped = !e.running();
  await new Promise((r) => setTimeout(r, 800));
  const c1 = e.clock(), p1 = e.room.rig.progress;
  set(false); await new Promise((r) => setTimeout(r, 400));
  return { stopped, clockFrozen: c1 === c0, moveFrozen: p1 === p0, resumed: e.running() && e.clock() > c1 };
});
result.checks.hiddenTab = hidden;

// let the move finish in real time (slow software frames: up to two minutes), then the end view
await page.waitForFunction(() => window.__exp.room.rig.state === 'end', null, { timeout: 240000 });
result.checks.moveCompletes = true;
await page.evaluate(() => window.__exp.freeze(2.0));
await shot('05-end');
if (!QUICK) result.frames.end = await sampleFrames(6000);

if (!QUICK) {
  // the move at three points (deterministic stills)
  for (const [k, name] of [[0.15, '02-journey-15'], [0.3, '03-journey-30'], [0.45, '04-journey-45'], [0.6, '04b-journey-60'], [0.75, '04c-journey-75'], [0.9, '04d-journey-90']]) { await page.evaluate((k) => { window.__exp.freeze(2.0); window.__exp.seek(k); }, k); await shot(name); }
  // development review views: every side of the room (REVIEWS=0 skips)
  if (process.env.REVIEWS !== '0') {
    const views = await page.evaluate(() => window.__exp.views);
    for (const [i, v] of views.entries()) { await page.evaluate((v) => { window.__exp.freeze(2.0); window.__exp.view(v); }, v); await shot(`review-${i + 1}-${v.replace(/[^a-z]+/g, '-').replace(/-+$/, '')}`); }
  }
  // replay from the start (development reset), then a second full replay begins on a tap; resize
  await page.evaluate(() => { window.__exp.reset(); window.__exp.unfreeze(); });
  await page.locator('.crEnter').tap(); await page.waitForTimeout(400);
  result.checks.replayStarts = await page.evaluate(() => window.__exp.room.rig.state === 'moving');
  await page.evaluate(() => window.__exp.reset());
  result.checks.resetToStart = await page.evaluate(() => window.__exp.room.rig.state === 'start');
  await page.setViewportSize({ width: 412, height: 915 }); await page.waitForTimeout(500);
  result.checks.resize = await page.evaluate(() => ({ ...window.__exp.room.stats(), canvasCss: [document.querySelector('canvas').clientWidth, document.querySelector('canvas').clientHeight] }));
  await page.setViewportSize({ width: 384, height: 832 }); await page.waitForTimeout(300);
  // reduced motion: a cut, no travel
  const rm = await context.newPage();
  rm.on('pageerror', (e) => errors.push(`reduced: ${e.stack || e}`));
  await rm.goto(`${BASE}christmas-room-01.html?panel=0&frame=fill&w=${W}&reduced=1`);
  await rm.waitForFunction(() => window.__exp && window.__exp.room.pipeline.last.calls > 0, null, { timeout: 300000 });
  await rm.locator('.crEnter').tap();
  await rm.waitForTimeout(700);
  result.checks.reducedMotionCut = await rm.evaluate(() => window.__exp.room.rig.state === 'end' && window.__exp.room.rig.progress === 1);
  await rm.close();
}
result.errors = errors;
writeFileSync(join(OUT, 'results.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
await browser.close();
