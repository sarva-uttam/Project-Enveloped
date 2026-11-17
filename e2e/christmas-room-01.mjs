// Christmas room experiment 01 (pass 4): scripted review captures and checks (review route, 384 x 832 CSS px portrait,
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
result.doorClearance = await page.evaluate(() => window.__exp.doorClear);
result.sequence = await page.evaluate(() => window.__exp.sequence);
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

// the closed-door establishing view: door closed, camera at the porch start
const pose = () => page.evaluate(() => { const c = window.__exp.room.camera; return { p: c.position.toArray().map((v) => +v.toFixed(6)), q: c.quaternion.toArray().map((v) => +v.toFixed(6)), fov: +c.fov.toFixed(4), door: window.__exp.room.door.fraction, t: window.__exp.room.rig.t, state: window.__exp.room.rig.state }; });
const initial = await pose();
result.checks.startsClosed = initial.door === 0 && initial.state === 'start' && initial.t === 0;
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
const afterTap = await page.evaluate(() => ({ state: window.__exp.room.rig.state, progress: window.__exp.room.rig.progress, t: window.__exp.room.rig.t, door: window.__exp.room.door.fraction, phase: window.__exp.room.rig.phase }));
result.checks.tapStartsMove = afterTap.state === 'moving';
result.checks.afterTap = afterTap;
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
  // resume: wait for at least one frame (software frames take ~0.3-0.5 s here)
  set(false); await new Promise((r) => setTimeout(r, 1500));
  return { stopped, clockFrozen: c1 === c0, moveFrozen: p1 === p0, resumed: e.running() && e.clock() > c1 };
});
result.checks.hiddenTab = hidden;

// let the move finish in real time (slow software frames: up to two minutes), then the end view
await page.waitForFunction(() => window.__exp.room.rig.state === 'end', null, { timeout: 300000 });
result.checks.moveCompletes = true;
result.checks.doorOpenAtEnd = await page.evaluate(() => window.__exp.room.door.fraction === 1);
await page.evaluate(() => window.__exp.freeze(2.0));
await shot('05-end');
if (!QUICK) result.frames.end = await sampleFrames(6000);

if (!QUICK) {
  // the move at three points (deterministic stills)
  // the camera stays still while the door opens (deterministic, on the sequence clock)
  result.checks.cameraHeldDuringDoor = await page.evaluate(() => {
    const e = window.__exp, c = e.room.camera, w = e.sequence.walkStart, out = [];
    for (const t of [0, 0.3, 0.8, w * 0.6, w - 0.02]) { e.at(t); out.push({ t: +t.toFixed(2), p: c.position.toArray(), door: +e.room.rig.doorFraction.toFixed(3) }); }
    const same = out.every((o) => o.p.every((v, i) => Math.abs(v - out[0].p[i]) < 1e-9));
    const opening = out.every((o, i) => i === 0 || o.door >= out[i - 1].door) && out[out.length - 1].door > 0.6;
    return { same, opening, samples: out.map((o) => ({ t: o.t, door: o.door })) };
  });
  // stills on the sequence clock (seconds after the tap; the door follows the same clock)
  const W0 = result.sequence.walkStart, T = result.sequence.total;
  const stills = [[1.0, '02-door-opening'], [W0, '02b-door-open-walk-begins'], [W0 + 2.4, '03-approach'], [W0 + 3.9, '03b-threshold'], [W0 + 5.6, '04-inside-turning-left'], [W0 + 6.7, '04b-window-and-tree'], [W0 + 8.3, '04c-turning-to-fireplace'], [W0 + 9.4, '04d-fireplace-armchair-shelving'], [W0 + 10.6, '04e-settling'], [T - 0.6, '04f-arriving']];
  for (const [t, name] of stills) { await page.evaluate((t) => { window.__exp.freeze(2.0); window.__exp.at(t); }, t); await page.waitForTimeout(450); await shot(name); }
  result.stillTimes = Object.fromEntries(stills.map(([t, n]) => [n, +t.toFixed(2)]));
  // development review views: every side of the room (REVIEWS=0 skips)
  if (process.env.REVIEWS !== '0') {
    const views = await page.evaluate(() => window.__exp.views);
    for (const [i, v] of views.entries()) { await page.evaluate((v) => { window.__exp.freeze(2.0); window.__exp.view(v); }, v); await shot(`review-${i + 1}-${v.replace(/[^a-z]+/g, '-').replace(/-+$/, '')}`); }
    // the door component at three opening states, from inside and above (development review)
    for (const f of [0, 0.5, 1]) for (const v of ['door (inside)', 'door from above']) { await page.evaluate(([v, f]) => { window.__exp.freeze(2.0); window.__exp.view(v); window.__exp.setDoor(f); }, [v, f]); await shot(`door-${v.includes('above') ? 'above' : 'inside'}-${String(f).replace('.', '')}`); }
    await page.evaluate(() => window.__exp.setDoor(null));
  }
  // replay from the start (development reset), then a second full replay begins on a tap; resize
  await page.evaluate(() => { window.__exp.reset(); window.__exp.unfreeze(); });
  await page.locator('.crEnter').tap(); await page.waitForTimeout(400);
  result.checks.replayStarts = await page.evaluate(() => window.__exp.room.rig.state === 'moving');
  // let the replay run a moment (the door is opening), then reset: camera, door and clock all back to the start
  await page.waitForFunction(() => window.__exp.room.rig.t > 0.8, null, { timeout: 60000 });
  result.checks.replayDoorMoving = await page.evaluate(() => window.__exp.room.door.fraction > 0);
  await page.evaluate(() => window.__exp.reset());
  const afterReset = await pose();
  result.checks.resetToStart = afterReset.state === 'start' && afterReset.t === 0;
  result.checks.resetRestoresDoorAndCamera = afterReset.door === 0 && JSON.stringify(afterReset.p) === JSON.stringify(initial.p) && JSON.stringify(afterReset.q) === JSON.stringify(initial.q) && afterReset.fov === initial.fov;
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
  result.checks.reducedMotionCut = await rm.evaluate(() => window.__exp.room.rig.state === 'end' && window.__exp.room.rig.progress === 1 && window.__exp.room.door.fraction === 1 && window.__exp.room.rig.footstep === 0);
  await rm.evaluate(() => window.__exp.reset());
  result.checks.reducedMotionReset = await rm.evaluate(() => window.__exp.room.rig.state === 'start' && window.__exp.room.door.fraction === 0);
  await rm.close();
}
result.errors = errors;
writeFileSync(join(OUT, 'results.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
await browser.close();
