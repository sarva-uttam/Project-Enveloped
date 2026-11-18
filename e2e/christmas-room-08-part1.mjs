// Christmas room 08, Part 1: exploration and camera-planning controls, the point-2 marker and trigger.
// 384 x 832 CSS px at DPR 2.8125, headless Chromium with SwiftShader (timings comparative only).
//   BASE (default http://127.0.0.1:5183/)  OUT (default docs/experiments/christmas-room-08/part1)
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE || 'http://127.0.0.1:5183/';
const OUT = process.env.OUT || 'docs/experiments/christmas-room-08/part1';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const result = { browser: `Chromium ${browser.version()} headless, SwiftShader`, viewport: '384x832 CSS px, DPR 2.8125', checks: {}, errors: [] };
async function open(query = '', opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => result.errors.push(e.stack || String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) result.errors.push(m.text()); });
  await page.goto(`${BASE}christmas-room-08.html?frame=fill${query}`);
  await page.waitForFunction(() => window.__demo && window.__demo.ready && window.__demo.room.pipeline.last.calls > 0, null, { timeout: 300000 });
  return { ctx, page };
}
const shot = (page, name) => page.screenshot({ path: join(OUT, `${name}.png`) });

// ---------------------------------------------------------------- controls, settings, persistence, poses
{
  const { ctx, page } = await open('&panel=1');
  await page.evaluate(() => window.localStorage.clear());
  await shot(page, '01-panel');
  result.checks.toggle = await page.evaluate(() => { const t = document.querySelector('.c8Toggle'), r = t.getBoundingClientRect(); return { label: t.getAttribute('aria-label'), text: t.textContent.trim(), left: r.left, top: r.top }; });
  result.checks.settings = await page.evaluate(() => {
    const d = window.__demo, out = {};
    d.freeze(1);
    d.setSettings({ ...d.settings(), speed: 2.0 }); d.walker.lookAt({ pos: [-1, 1.6, -1], look: [-1, 1.6, -5], label: '', ref: '' });
    const a = d.pose().pos[1]; d.step({ forward: 1 }, 0.5); out.fastMetres = +(a - d.pose().pos[1]).toFixed(3);
    d.setSettings({ ...d.settings(), speed: 0.5 }); const b = d.pose().pos[1]; d.step({ forward: 1 }, 0.5); out.slowMetres = +(b - d.pose().pos[1]).toFixed(3);
    d.setSettings({ ...d.settings(), eye: 1.3, fov: 70 }); out.eye = +d.pose().eye.toFixed(3); out.fov = d.pose().fov;
    const drag = (k) => { d.setSettings({ ...d.settings(), lookH: k }); const y0 = d.walker.yaw; const ev = (t, x) => document.querySelector('.c8Canvas').dispatchEvent(new PointerEvent(t, { pointerId: 3, pointerType: 'mouse', clientX: x, clientY: 400, bubbles: true })); ev('pointerdown', 100); ev('pointermove', 140); ev('pointerup', 140); return d.walker.yaw - y0; };
    out.lookRatio = +(drag(2) / drag(1)).toFixed(2);
    return out;
  });
  // walking and looking together (key held while dragging), then release on blur
  result.checks.simultaneous = await page.evaluate(async () => {
    const d = window.__demo; d.unfreeze(); d.setSettings({ ...d.settings(), speed: 1.3, lookH: 1, eye: 1.6, fov: 84 });
    d.walker.lookAt({ pos: [-1, 1.6, -0.8], look: [-1, 1.6, -5], label: '', ref: '' });
    const p0 = d.pose(); const c = document.querySelector('.c8Canvas');
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
    c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 4, pointerType: 'mouse', clientX: 200, clientY: 400, bubbles: true }));
    for (let i = 0; i < 6; i++) { c.dispatchEvent(new PointerEvent('pointermove', { pointerId: 4, pointerType: 'mouse', clientX: 200 + i * 8, clientY: 400, bubbles: true })); await new Promise((r) => setTimeout(r, 150)); }
    const p1 = d.pose();
    window.dispatchEvent(new Event('blur'));
    await new Promise((r) => setTimeout(r, 400)); const p2 = d.pose(); await new Promise((r) => setTimeout(r, 400)); const p3 = d.pose();
    c.dispatchEvent(new PointerEvent('pointerup', { pointerId: 4, pointerType: 'mouse', clientX: 248, clientY: 400, bubbles: true }));
    return { moved: Math.hypot(p1.pos[0] - p0.pos[0], p1.pos[1] - p0.pos[1]) > 0.05, turned: Math.abs(p1.yaw - p0.yaw) > 0.05, stoppedAfterBlur: Math.hypot(p3.pos[0] - p2.pos[0], p3.pos[1] - p2.pos[1]) < 1e-6 };
  });
  // panel interaction does not move the camera
  result.checks.panelIsolation = await page.evaluate(async () => {
    const d = window.__demo, p0 = d.pose(); const s = document.querySelector('#c8-s-speed'); s.focus();
    s.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp', bubbles: true })); await new Promise((r) => setTimeout(r, 500));
    s.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp', bubbles: true })); s.blur();
    document.querySelector('.c8Panel').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 5, pointerType: 'mouse', clientX: 300, clientY: 200, bubbles: true }));
    const p1 = d.pose(); return { stayed: Math.hypot(p1.pos[0] - p0.pos[0], p1.pos[1] - p0.pos[1]) < 1e-6 && p1.yaw === p0.yaw };
  });
  // collision holds with the eye raised and the widest field of view
  result.checks.collision = await page.evaluate(() => {
    const d = window.__demo; d.freeze(1); d.setSettings({ ...d.settings(), eye: 1.85, fov: 95 });
    d.walker.lookAt({ pos: [0.9, 1.85, -4.6], look: [5, 1.85, -4.6], label: '', ref: '' }); d.step({ forward: 1 }, 4); const east = d.pose().pos[0];
    d.walker.lookAt({ pos: [0, 1.85, -3.6], look: [0, 1.85, -9], label: '', ref: '' }); d.step({ forward: 1 }, 4); const hearth = d.pose().pos[1];
    return { eastWallHolds: east <= 2.6 - 0.24 + 1e-3, hearthHolds: hearth >= -5.38 + 0.45 + 0.24 - 1e-3, eye: +d.pose().eye.toFixed(2) };
  });
  // poses: capture three, export, clear by importing an empty list, import again: same order
  result.checks.poses = await page.evaluate(() => {
    const d = window.__demo; d.setSettings({ ...d.settings(), eye: 1.6, fov: 80 });
    for (const [x, z] of [[-1, 1.5], [-0.5, -2], [0.4, -3.2]]) { d.walker.lookAt({ pos: [x, 1.6, z], look: [0, 1.2, -5], label: '', ref: '' }); d.capturePose(); }
    const json = d.exportJson(), before = d.poses().map((p) => [p.n, +p.pos[2].toFixed(2), p.fov]);
    d.importJson(JSON.stringify({ ...JSON.parse(json), poses: [] }));
    const cleared = d.poses().length;
    d.importJson(json);
    const after = d.poses().map((p) => [p.n, +p.pos[2].toFixed(2), p.fov]);
    const one = d.poses()[0];
    return { before, cleared, sameOrder: JSON.stringify(before) === JSON.stringify(after), hasFields: Array.isArray(one.pos) && typeof one.yaw === 'number' && typeof one.pitch === 'number' && Array.isArray(one.dir) && typeof one.fov === 'number' };
  });
  await page.evaluate(() => window.__demo.panel().refresh());
  await shot(page, '02-panel-with-poses');
  await page.evaluate(() => window.__demo.setSettings({ ...window.__demo.settings(), speed: 1.1, lookV: 1.4 }));
  await page.reload();
  await page.waitForFunction(() => window.__demo && window.__demo.ready, null, { timeout: 300000 });
  result.checks.persistence = await page.evaluate(() => ({ speed: window.__demo.settings().speed, lookV: window.__demo.settings().lookV, poses: window.__demo.poses().length }));
  result.checks.resetAndDefaults = await page.evaluate(() => {
    const d = window.__demo; d.togglePanel(true);
    [...document.querySelectorAll('.c8Panel button')].find((b) => b.textContent === 'Restore default settings').click();
    d.walker.lookAt({ pos: [0.5, 1.6, -2], look: [0, 1.6, -5], label: '', ref: '' });
    [...document.querySelectorAll('.c8Panel button')].find((b) => b.textContent === 'Reset to starting position').click();
    return { settings: d.settings(), atStart: d.pose().pos[1] > 2 };
  });
  // storage blocked: changes still apply for the visit, nothing throws
  result.checks.storageBlocked = await page.evaluate(() => {
    const orig = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('QuotaExceededError'); };
    const d = window.__demo; let ok = true;
    try { d.setSettings({ ...d.settings(), speed: 0.8 }); d.capturePose(); } catch { ok = false; }
    Storage.prototype.setItem = orig;
    return { noThrow: ok, applied: d.settings().speed === 0.8 };
  });
  await page.evaluate(() => window.localStorage.clear());
  await ctx.close();
}

// ---------------------------------------------------------------- marker and trigger
{
  const { ctx, page } = await open();
  await page.evaluate(() => { const d = window.__demo; if (d.joystickVisible()) document.querySelector('.c8Toggle').click(); });
  for (const [name, pos, look, t] of [['03-marker-approach', [0, 1.6, -1.6], [0, 0.2, -4.3], 3], ['04-marker-near', [0.35, 1.6, -2.9], [0, 0, -4.0], 4.6], ['05-marker-from-side', [-1.1, 1.6, -3.3], [0.1, 0, -4.1], 5.2]]) {
    await page.evaluate(([pos, look, t]) => { const d = window.__demo; d.freeze(t); d.walker.lookAt({ pos, look, label: '', ref: '' }); d.room.render(); }, [pos, look, t]);
    await shot(page, name);
  }
  // entry from three directions; one activation per run; fade; re-arm
  result.checks.trigger = await page.evaluate(() => {
    const d = window.__demo, runs = [];
    for (const [from, look] of [[[0, -2.9], [0, -5]], [[-0.9, -3.4], [0.2, -4.2]], [[0.85, -3.3], [-0.1, -4.2]]]) {
      d.rearm();
      const n0 = d.actionLog.length;
      d.walker.lookAt({ pos: [from[0], 1.6, from[1]], look: [look[0], 1.6, look[1]], label: '', ref: '' });
      const lookedOnly = d.actionLog.length === n0 && d.trigger.armed;
      d.step({ forward: 1 }, 1.6);
      const fired = d.actionLog.length - n0;
      d.step({ forward: 0.3 }, 0.6); d.step({ strafe: 0.5 }, 0.6);
      const stillOne = d.actionLog.length - n0;
      d.step({}, 1.6);
      runs.push({ lookingAtItDidNothing: lookedOnly, fired, stillOne, source: d.actionLog[d.actionLog.length - 1]?.source, markerFaded: !d.marker.active, explorationContinues: d.walker.enabled });
    }
    const journey = d.trigger.start('journey');
    d.rearm();
    return { runs, secondCallerRefused: journey === false, rearmed: d.trigger.armed && d.marker.active };
  });
  await page.evaluate(() => { const d = window.__demo; d.walker.lookAt({ pos: [0, 1.6, -3.0], look: [0, 0.3, -4.6], label: '', ref: '' }); d.step({ forward: 1 }, 0.9); d.marker.bounds.visible = true; d.freeze(d.clock()); d.room.render(); });
  await shot(page, '06-after-activation-fading-with-dev-bounds');
  result.checks.hiddenTab = await page.evaluate(async () => {
    const d = window.__demo; d.unfreeze();
    const set = (v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
    set(true); const c0 = d.clock(), stopped = !d.running(); await new Promise((r) => setTimeout(r, 700)); const frozen = d.clock() === c0;
    set(false); await new Promise((r) => setTimeout(r, 1200));
    return { stopped, frozen, resumed: d.running() && d.clock() > c0 };
  });
  await page.setViewportSize({ width: 412, height: 915 }); await page.waitForTimeout(700);
  result.checks.resize = await page.evaluate(() => ({ canvas: [document.querySelector('canvas').clientWidth, document.querySelector('canvas').clientHeight], calls: window.__demo.room.pipeline.last.calls }));
  await ctx.close();
}
// reduced motion: a quiet static marker
{
  const { ctx, page } = await open('', { reducedMotion: 'reduce' });
  await page.evaluate(() => { const d = window.__demo; if (d.joystickVisible()) document.querySelector('.c8Toggle').click(); d.walker.lookAt({ pos: [0.35, 1.6, -2.9], look: [0, 0, -4.0], label: '', ref: '' }); d.freeze(3); d.room.render(); });
  result.checks.reducedMotion = await page.evaluate(() => { const d = window.__demo; return { flagged: d.marker.reducedMotion, sparklesHidden: !d.marker.group.children[1].visible }; });
  await shot(page, '07-marker-reduced-motion');
  await ctx.close();
}
// regression smoke: the other routes still load without errors
{
  const ctx = await browser.newContext({ viewport: { width: 384, height: 832 } });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  result.checks.otherRoutes = {};
  for (const r of ['index.html', 'christmas-room-01.html', 'merry-christmas.html']) {
    errs.length = 0; const resp = await page.goto(`${BASE}${r}`); await page.waitForTimeout(5000);
    result.checks.otherRoutes[r] = { status: resp?.status(), pageErrors: errs.length };
  }
  await ctx.close();
}
writeFileSync(join(OUT, 'results.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 1));
await browser.close();
