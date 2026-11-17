// Christmas room 08 (eight-reference demo): scripted review captures and checks. 384 x 832 CSS px portrait,
// DPR 2.8125 (the S24 Ultra's 1080 px buffer), headless Chromium with SwiftShader software WebGL: timings are
// comparative only and say nothing about phone performance.
//   BASE (default http://127.0.0.1:5183/)  OUT (default docs/experiments/christmas-room-08/captures)
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE || 'http://127.0.0.1:5183/';
const OUT = process.env.OUT || 'docs/experiments/christmas-room-08/captures';
const PERF = process.env.PERF !== '0';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, isMobile: true, hasTouch: true });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.stack || String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
const t0 = Date.now();
await page.goto(`${BASE}christmas-room-08.html?frame=fill`);
await page.waitForFunction(() => window.__demo && window.__demo.ready && window.__demo.room.pipeline.last.calls > 0, null, { timeout: 300000 });
const result = { base: BASE, viewport: '384x832 CSS px, DPR 2.8125 (1080x2340 device px)', browser: `Chromium ${browser.version()} headless, SwiftShader (software WebGL)`, readyMs: Date.now() - t0, checks: {}, frames: {} };
result.build = await page.evaluate(() => ({ buildMs: +window.__demo.room.buildMs.toFixed(0), merge: window.__demo.room.merge, colliders: window.__demo.colliders, stats: window.__demo.room.stats() }));
const pose = () => page.evaluate(() => window.__demo.pose());
const shot = (name) => page.screenshot({ path: join(OUT, `${name}.png`) });

// the joystick toggle: top left, icon only, accessible name and state, 44 px target, toggles the joystick
result.checks.toggle = await page.evaluate(() => {
  const t = document.querySelector('.c8Toggle'), r = t.getBoundingClientRect(), before = window.__demo.joystickVisible();
  t.click(); const after = window.__demo.joystickVisible(); t.click();
  return { label: t.getAttribute('aria-label'), pressed: t.getAttribute('aria-pressed'), visibleText: t.textContent.trim(), left: r.left, top: r.top, w: r.width, h: r.height, toggles: before !== after && window.__demo.joystickVisible() === before };
});

// start: on the porch facing the door, standing eye height
const start = await pose();
result.checks.start = { ...start, onPorch: start.pos[1] > 0.5, eye: start.eye };

// real inputs (one smoke test each): keys, mouse drag, touch joystick, touch drag to look
await page.evaluate(() => window.__demo.unfreeze());
const p0 = await pose();
await page.keyboard.down('KeyW'); await page.waitForTimeout(2500); await page.keyboard.up('KeyW');
const p1 = await pose();
result.checks.keyW = { movedForward: p1.pos[1] < p0.pos[1] - 0.02, dz: +(p1.pos[1] - p0.pos[1]).toFixed(3) };
await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(2000); await page.keyboard.up('ArrowLeft');
const p2 = await pose();
result.checks.arrowLeft = { strafedLeft: p2.pos[0] < p1.pos[0] - 0.02, dx: +(p2.pos[0] - p1.pos[0]).toFixed(3), scrollY: await page.evaluate(() => window.scrollY) };
await page.mouse.move(190, 420); await page.mouse.down(); await page.mouse.move(250, 400, { steps: 6 }); await page.mouse.up();
const p3 = await pose();
result.checks.mouseDragLook = { yawChanged: Math.abs(p3.yaw - p2.yaw) > 0.05, pitchChanged: Math.abs(p3.pitch - p2.pitch) > 0.01 };
// touch: dispatch pointer events in the page (the joystick must be visible; mobile emulation shows it by default)
const touch = (sel, pts, holdMs) => page.evaluate(async ([sel, pts, holdMs]) => {
  const el = document.querySelector(sel), fire = (type, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true }));
  fire('pointerdown', pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) { fire('pointermove', x, y); await new Promise((r) => setTimeout(r, 30)); }
  await new Promise((r) => setTimeout(r, holdMs));
  const [lx, ly] = pts[pts.length - 1]; fire('pointerup', lx, ly);
}, [sel, pts, holdMs]);
if (!(await page.evaluate(() => window.__demo.joystickVisible()))) await page.click('.c8Toggle');
await page.evaluate(() => { window.__demo.walker.lookAt({ pos: [-1.0, 1.6, 1.4], look: [-1.0, 1.4, -3], label: '', ref: '' }); });
const joyBox = await page.evaluate(() => { const r = document.querySelector('.c8Joy').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
const q0 = await pose();
await touch('.c8Joy', [joyBox, [joyBox[0], joyBox[1] - 20], [joyBox[0], joyBox[1] - 45]], 2500);
const q1 = await pose();
result.checks.touchJoystick = { movedForward: q1.pos[1] < q0.pos[1] - 0.02, dz: +(q1.pos[1] - q0.pos[1]).toFixed(3) };
await touch('.c8Canvas', [[250, 300], [220, 300], [180, 310], [150, 320]], 50);
const q2 = await pose();
result.checks.touchDragLook = { yawChanged: Math.abs(q2.yaw - q1.yaw) > 0.05 };

// collision, deterministically (the real controller and collision, explicit inputs)
const run = (setup, input, seconds) => page.evaluate(([setup, input, seconds]) => { const d = window.__demo; d.walker.lookAt(setup); d.step(input, seconds); return d.pose(); }, [setup, input, seconds]);
const P = (x, z, lx, lz) => ({ pos: [x, 1.6, z], look: [lx, 1.6, lz], label: '', ref: '' });
const r1 = await run(P(0.9, -4.6, 5, -4.6), { forward: 1 }, 5);
const r2 = await run(P(-1.0, 2.4, -1.0, -5), { forward: 1 }, 4);
const r3 = await run(P(-1.0, 1.0, -1.0, 9), { forward: 1 }, 4);
const r4 = await run(P(-1.6, -1.8, 0.45, -1.85), { forward: 1 }, 4);
const r5 = await run(P(-2.0, 1.2, -6, 1.2), { forward: 1 }, 4);
const r6 = await run(P(0.5, -3.6, 0.5, -9), { forward: 1 }, 5);
result.checks.collision = {
  eastWallStops: r1.pos[0] <= 2.6 - 0.24 + 1e-3,
  doorwayTraversable: r2.pos[1] < -0.8,
  porchFrontEdgeHolds: r3.pos[1] <= 2.7 - 0.24 + 1e-3,
  coffeeTableStops: r4.pos[0] <= 0.45 - 0.39 - 0.24 + 1e-3,
  porchSideEdgeHolds: r5.pos[0] >= -2.45 + 0.24 - 1e-3,
  hearthStops: r6.pos[1] >= -5.38 + 0.45 + 0.24 - 1e-3,
  eyeHeightConstant: [r1, r2, r3, r4, r5, r6].every((r) => Math.abs(r.eye - 1.6) < 1e-9),
  samples: { r1: r1.pos, r2: r2.pos, r3: r3.pos, r4: r4.pos, r5: r5.pos, r6: r6.pos },
};

// the eight reference-matched views (joystick hidden for clean stills), and exploration stills between them
if (await page.evaluate(() => window.__demo.joystickVisible())) await page.click('.c8Toggle');
const names = ['1-fireplace-wall', '2-window-and-tree-wall', '3-seating-and-shelving-wall', '4-entrance-wall-inside', '5-ceiling', '6-floor-and-layout', '7-porch-facing-door', '8-porch-looking-outward'];
for (let i = 0; i < 8; i++) { await page.evaluate((i) => { window.__demo.freeze(2); window.__demo.view(i); }, i); await shot(`ref-${names[i]}`); }
const between = { 'explore-a-doorway-threshold': P(-1.0, 0.25, -1.4, -4), 'explore-b-tree-corner': P(-0.4, -2.9, -2.4, -4.9), 'explore-c-shelving-armchair': P(0.6, -3.4, 2.2, -5.4), 'explore-d-sofa-to-door': P(1.25, -3.6, -1.0, 0.2), 'explore-e-house-corner-west': P(-2.05, 2.2, -5, -2.5), 'explore-f-house-corner-east': P(0.05, 2.2, 4, -3) };
// walk straight into the porch wall lantern and the east-wall sconce, then look at them from the closest reachable point
for (const [name, from, to] of [['explore-g-closest-porch-lantern', [-1.95, 1.4], [-1.95, -1]], ['explore-h-closest-sconce', [1.4, -3.6], [4, -3.6]]]) {
  const end = await run(P(from[0], from[1], to[0], to[1]), { forward: 1 }, 3);
  result.checks[name] = end.pos;
  await page.evaluate(() => { window.__demo.freeze(2); window.__demo.room.render(); });
  await shot(name);
}
for (const [name, p] of Object.entries(between)) { await page.evaluate((p) => { window.__demo.freeze(2); window.__demo.walker.lookAt(p); window.__demo.room.render(); }, p); await shot(name); }

// performance at the eight views and one exterior-heavy view (5 s each)
if (PERF) {
  for (const [i, name] of names.entries()) {
    result.frames[name] = await page.evaluate(async (i) => {
      const d = window.__demo; d.view(i); d.unfreeze(); await new Promise((r) => setTimeout(r, 1200)); d.frameTimes.length = 0; await new Promise((r) => setTimeout(r, 5000));
      const f = [...d.frameTimes].sort((a, b) => a - b), at = (x) => f[Math.min(f.length - 1, Math.floor(f.length * x))], s = d.room.stats();
      return { n: f.length, p50: +at(0.5).toFixed(1), p95: +at(0.95).toFixed(1), calls: s.calls, triangles: s.triangles };
    }, i);
  }
}
// pause and resume (hidden tab), resize
result.checks.hiddenTab = await page.evaluate(async () => {
  const d = window.__demo, set = (v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
  d.unfreeze(); set(true); const c0 = d.clock(), stopped = !d.running();
  await new Promise((r) => setTimeout(r, 800)); const c1 = d.clock();
  set(false); await new Promise((r) => setTimeout(r, 1500));
  return { stopped, clockFrozen: c1 === c0, resumed: d.running() && d.clock() > c1 };
});
await page.setViewportSize({ width: 412, height: 915 }); await page.waitForTimeout(800);
result.checks.resize = await page.evaluate(() => ({ ...window.__demo.room.stats(), canvasCss: [document.querySelector('canvas').clientWidth, document.querySelector('canvas').clientHeight] }));
result.errors = errors;
writeFileSync(join(OUT, 'results.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ checks: result.checks, errors }, null, 1));
await browser.close();
