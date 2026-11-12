// Stage 1 review capture and behaviour checks (headless Chromium via playwright-core).
//
//   npm run build:review && npm run preview -- --outDir dist-review   (serves http://127.0.0.1:4173/)
//   node e2e/review.mjs [outDir]                                      (default docs/reviews/graphics-comparison)
//
// Env: BASE (default http://127.0.0.1:4173/), CHROMIUM_PATH (default: playwright-core's managed Chromium),
//      ONLY=captures|measure|checks to run one section.
// Uses the development route (dev.html) for probes; the rendered scene is the same as the comparison page.
// All timings here come from a software renderer unless the WebGL renderer string says otherwise.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[2] ?? 'docs/reviews/stage-2';
const ONLY = process.env.ONLY ?? '';
const TREATMENTS = ['pixel', 'soft', 'detailed'];
const VIEWS = ['opening', 'reach', 'contact', 'lift', 'hold', 'place', 'release'];
const PROPS = ['box', 'lantern'];
/** Emulated Samsung S24 Ultra portrait (default FHD+ 1080x2340 at DPR 2.8125). */
const DEVICE = { viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, isMobile: true, hasTouch: true };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const results = { date: new Date().toISOString(), base: BASE, device: DEVICE, browser: browser.version(), args: ARGS, env: {}, captures: [], measurements: [], checks: [] };
const errors = [];

async function open(query, ctxOpts = DEVICE, init) {
  const ctx = await browser.newContext(ctxOpts);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${query}: console ${m.text()}`); });
  await page.goto(`${BASE}dev.html?${query}`);
  return { ctx, page };
}
const ready = (page) => page.waitForFunction(() => window.__app?.exp && window.__app.exp.pipeline.last.calls > 0 && document.querySelector('.overlay')?.hidden, null, { timeout: 120000 });
const check = (name, pass, detail) => { results.checks.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}  ${JSON.stringify(detail)}`); };

// ---------------------------------------------------------------- environment
{
  const { ctx, page } = await open('t=soft&chrome=0&hud=0');
  await ready(page);
  results.env = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return {
      userAgent: navigator.userAgent, dpr: devicePixelRatio, css: [innerWidth, innerHeight],
      glRenderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER),
      glVendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl?.getParameter(gl.VENDOR),
    };
  });
  console.log('env', results.env);
  await ctx.close();
}

// ---------------------------------------------------------------- matched captures
// Detailed 3D: every preset for both props (marigold), the held beat in the second palette. Pixel and
// Soft 3D (kept as comparison options): the contact and held beats for both props.
if (!ONLY || ONLY === 'captures') {
  const plan = [];
  for (const prop of PROPS) {
    plan.push({ t: 'detailed', prop, palette: 'marigold-dusk', views: VIEWS });
    plan.push({ t: 'detailed', prop, palette: 'ivory-walnut', views: ['hold'] });
    for (const t of ['pixel', 'soft']) plan.push({ t, prop, palette: 'marigold-dusk', views: ['contact', 'hold'] });
  }
  for (const c of plan) {
    const { ctx, page } = await open(`t=${c.t}&prop=${c.prop}&palette=${c.palette}&chrome=0&hud=0`);
    await ready(page);
    for (const v of c.views) {
      await page.evaluate((v) => window.__app.applyView(v), v);
      await page.waitForTimeout(600);
      const stats = await page.evaluate(() => ({ ...window.__app.exp.stats(), phase: window.__app.exp.journey.phase, t: +window.__app.exp.journey.t.toFixed(3) }));
      const file = `${c.prop}-${c.t}-${v}${c.palette === 'marigold-dusk' ? '' : '-ivory'}.jpg`;
      await page.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 85 });
      results.captures.push({ treatment: c.t, prop: c.prop, view: v, palette: c.palette, file, stats });
      console.log('capture', file, stats.calls, stats.triangles);
    }
    await ctx.close();
  }
}

// ---------------------------------------------------------------- real-time measurements (software renderer)
if (!ONLY || ONLY === 'measure') {
  for (const [t, prop] of [['pixel', 'box'], ['soft', 'box'], ['detailed', 'box'], ['detailed', 'lantern']]) {
    const { ctx, page } = await open(`t=${t}&prop=${prop}&chrome=0&hud=0`);
    await ready(page);
    const resources = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => ({ name: r.name.split('/').slice(-1)[0], bytes: r.encodedBodySize, transfer: r.transferSize })));
    const segment = async (label, start, endPhase, timeoutMs) => {
      await page.evaluate(() => { window.__app.frameTimes.length = 0; window.__peak = { calls: 0, triangles: 0 }; window.__app.onFrame.push(() => { const s = window.__app.exp.pipeline.last; window.__peak.calls = Math.max(window.__peak.calls, s.calls); window.__peak.triangles = Math.max(window.__peak.triangles, s.triangles); }); });
      const t0 = Date.now();
      await page.evaluate(start);
      await page.waitForFunction((p) => window.__app.exp.journey.phase === p, endPhase, { timeout: timeoutMs }).catch(() => undefined);
      const wall = (Date.now() - t0) / 1000;
      const r = await page.evaluate(() => ({ frames: window.__app.frameStats(), peak: window.__peak, phase: window.__app.exp.journey.phase, view: window.__app.exp.pipeline.view }));
      results.measurements.push({ treatment: t, prop, segment: label, wallSeconds: +wall.toFixed(2), ...r, resources: label === 'approach' ? resources : undefined });
      console.log('measure', t, prop, label, JSON.stringify(r.frames), JSON.stringify(r.peak), `wall ${wall.toFixed(1)}s`);
    };
    await segment('approach', () => window.__app.tap(), 'awaitPickup', 240000);
    await segment('pickup-to-reveal', () => window.__app.tap(), 'awaitPlace', 240000);
    await ctx.close();
  }
}

// ---------------------------------------------------------------- behaviour checks
if (!ONLY || ONLY === 'checks') {
  // 1. palette variation updates materials without rebuilding the world
  {
    const { ctx, page } = await open('t=soft&view=reveal&hud=0');
    await ready(page);
    const before = await page.evaluate(() => { window.__prevExp = window.__app.exp; const e = window.__app.exp; return { box: e.prop.root.uuid, bound: e.reg.boundCount, wall: e.scene.getObjectByName('wall').material.color.getHexString(), geos: e.pipeline.renderer.info.memory.geometries }; });
    const shotA = await page.screenshot();
    await page.click('[data-palette="ivory-walnut"]');
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => { const e = window.__app.exp; return { same: e === window.__prevExp, box: e.prop.root.uuid, bound: e.reg.boundCount, wall: e.scene.getObjectByName('wall').material.color.getHexString(), geos: e.pipeline.renderer.info.memory.geometries, canvases: document.querySelectorAll('#stage canvas').length, url: location.search }; });
    const shotB = await page.screenshot();
    check('palette change recolours in place (same scene, same objects, colours changed)', after.same && after.box === before.box && after.bound === before.bound && after.wall !== before.wall && after.geos === before.geos && after.canvases === 1 && !shotA.equals(shotB), { before, after });
    await ctx.close();
  }
  // 2. interaction continuity for both props: one prop instance, world transform preserved at both
  //    ownership changes, resting on its support (and over the table) before the hands let go, contact
  //    and reach while holding
  for (const prop of PROPS) {
    const { ctx, page } = await open(`t=detailed&prop=${prop}&hud=0&chrome=0`);
    await ready(page);
    const r = await page.evaluate(() => {
      const app = window.__app, e = app.exp;
      const D = { grip: 0.6, lift: 1.5, reveal: 1.8, carry: 0.6, place: 1.4, release: 0.6 };
      const dur = (ph) => e.journey.durations[ph] ?? D[ph];
      const id = e.prop.root.uuid;
      const mat = () => e.prop.root.matrixWorld.elements.slice();
      const diff = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
      const out = {};
      app.seek({ phase: 'grip', t: dur('grip') - 0.0004 }, true); e.pose(); const a = mat(); const ownerA = e.journey.owner;
      e.advance(0.001); e.pose(); const b = mat();
      out.attach = { ownerBefore: ownerA, ownerAfter: e.journey.owner, maxDelta: diff(a, b), parent: e.prop.root.parent.name };
      // real-time order: the last posed frame before the hand-over falls short of the placement's end
      app.seek({ phase: 'place', t: dur('place') - 0.02 }, true); e.pose(); const c = mat();
      e.advance(0.03); e.pose(); const d = mat();
      out.detach = { ownerAfter: e.journey.owner, maxDelta: diff(c, d), parent: e.prop.root.parent.name, support: e.lastPlacement };
      // stays exactly there while the fingers open
      app.seek({ phase: 'release', t: dur('release') * 0.9 }, true); e.pose(); out.afterRelease = { delta: diff(d, mat()), support: e.measureSupport() };
      out.sameInstance = e.prop.root.uuid === id;
      let maxPen = -1, maxReach = 0;
      for (const phase of ['grip', 'lift', 'reveal', 'awaitPlace', 'carry', 'place']) {
        for (let k = 0; k <= 4; k++) {
          app.seek({ phase, t: ((phase === 'awaitPlace' ? 1 : dur(phase)) * k) / 4 * 0.999 }, true); e.pose();
          const s = e.stats();
          if (phase !== 'grip' || k === 4) maxPen = Math.max(maxPen, s.penR, s.penL);
          maxReach = Math.max(maxReach, s.reachR, s.reachL);
        }
      }
      out.maxPenetrationMm = maxPen; out.maxReach = maxReach;
      return out;
    });
    check(`${prop}: one prop instance; world transform preserved at table->hands transfer`, r.sameInstance && r.attach.ownerBefore === 'table' && r.attach.ownerAfter === 'hands' && r.attach.parent === 'carrier' && r.attach.maxDelta < 1e-4, r.attach);
    check(`${prop}: resting on its support (gap < 1 mm, over the table, upright) at the hands->table transfer, and unmoved while the fingers open`, r.detach.ownerAfter === 'table' && r.detach.parent === 'tableAnchor' && Math.abs(r.detach.support.gap) < 0.001 && r.detach.support.onTable && r.detach.support.tilt < 1 && r.afterRelease.delta < 1e-6, r);
    check(`${prop}: hand contact while holding < 2 mm; reach <= 1`, r.maxPenetrationMm < 2 && r.maxReach <= 1, { maxPenetrationMm: r.maxPenetrationMm, maxReach: r.maxReach });
    await ctx.close();
  }
  // 3. repeated real taps at the pickup beat
  {
    const { ctx, page } = await open('t=pixel&hud=0');
    await ready(page);
    await page.evaluate(() => window.__app.seek({ phase: 'awaitPickup', t: 0.1 }, false));
    const box = await page.locator('#stage').boundingBox();
    for (let i = 0; i < 8; i++) await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.45, { delay: 10 });
    await page.waitForFunction(() => window.__app.exp.journey.phase === 'awaitPlace', null, { timeout: 120000 }).catch(() => undefined);
    const c = await page.evaluate(() => ({ phase: window.__app.exp.journey.phase, ...window.__app.exp.journey.counts }));
    check('8 rapid taps at the pickup beat start exactly one pickup and one reveal', c.phase === 'awaitPlace' && c.pickups === 1 && c.reveals === 1 && c.ignoredTaps >= 7, c);
    // 4. replay resets prop ownership, hands and camera
    await page.click('.controls button:nth-child(3)');
    await page.waitForTimeout(300);
    const rp = await page.evaluate(() => {
      const e = window.__app.exp; const p = e.prop.root.getWorldPosition(new e.camera.position.constructor());
      return { phase: e.journey.phase, owner: e.journey.owner, parent: e.prop.root.parent.name, lid: (e.prop.lid?.rotation.x ?? 0), handsVisible: e.arms.group.visible, boxY: +p.y.toFixed(4), boxZ: +p.z.toFixed(4), camZ: +e.camera.position.z.toFixed(3) };
    });
    check('replay returns to the entrance with the prop on the table, lid closed, hands hidden', rp.phase === 'intro' && rp.owner === 'table' && rp.parent === 'tableAnchor' && rp.lid === 0 && !rp.handsVisible && Math.abs(rp.boxZ + 0.86) < 1e-3 && rp.camZ > 3, rp);
    await ctx.close();
  }
  // 5. pause/resume and hidden tab
  {
    const { ctx, page } = await open('t=soft&hud=0');
    await ready(page);
    await page.evaluate(() => window.__app.seek({ phase: 'approach', t: 2 }, false));
    await page.click('.controls button:nth-child(1)'); // pause
    const t1 = await page.evaluate(() => window.__app.exp.journey.t);
    await page.waitForTimeout(1200);
    const t2 = await page.evaluate(() => window.__app.exp.journey.t);
    await page.click('.controls button:nth-child(1)'); // resume
    await page.waitForTimeout(1200);
    const t3 = await page.evaluate(() => window.__app.exp.journey.t);
    check('pause freezes the journey; resume continues it', t1 === t2 && t3 > t2, { t1, t2, t3 });
    const setVis = (v) => page.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await setVis('hidden');
    const h1 = await page.evaluate(() => ({ paused: window.__app.pause.paused, reasons: window.__app.pause.list(), t: window.__app.exp.journey.t }));
    await page.waitForTimeout(800);
    const h2 = await page.evaluate(() => window.__app.exp.journey.t);
    await setVis('visible');
    await page.waitForTimeout(800);
    const h3 = await page.evaluate(() => ({ paused: window.__app.pause.paused, t: window.__app.exp.journey.t }));
    check('hidden tab pauses (simulated visibilitychange) and visible resumes', h1.paused && h1.reasons.includes('hidden') && h2 === h1.t && !h3.paused && h3.t > h2, { h1, h2, h3 });
    await page.click('.controls button:nth-child(1)'); // user pause
    await setVis('hidden'); await setVis('visible');
    const h4 = await page.evaluate(() => ({ paused: window.__app.pause.paused, reasons: window.__app.pause.list() }));
    check('returning to a visible tab does not override an explicit pause', h4.paused && h4.reasons.includes('user'), h4);
    await ctx.close();
  }
  // 6. resize / orientation
  {
    const { ctx, page } = await open('t=pixel&view=interaction&hud=0');
    await ready(page);
    const a = await page.evaluate(() => ({ view: window.__app.exp.pipeline.view, aspect: window.__app.exp.camera.aspect }));
    await page.setViewportSize({ width: 832, height: 384 });
    await page.waitForTimeout(600);
    const b = await page.evaluate(() => ({ view: window.__app.exp.pipeline.view, aspect: +window.__app.exp.camera.aspect.toFixed(3), fov: +window.__app.exp.camera.fov.toFixed(1) }));
    await page.screenshot({ path: join(OUT, 'check-resize-landscape-pixel.jpg'), type: 'jpeg', quality: 85 });
    await page.setViewportSize({ width: 384, height: 832 });
    await page.waitForTimeout(600);
    const c = await page.evaluate(() => ({ view: window.__app.exp.pipeline.view, aspect: +window.__app.exp.camera.aspect.toFixed(3) }));
    check('resize updates drawing buffer, integer pixel scale and camera aspect', b.view.cssW === 832 && Math.abs(b.aspect - 832 / 384) < 0.01 && c.view.cssW === 384 && c.view.deviceW === a.view.deviceW && Number.isInteger(b.view.scale), { a, b, c });
    await ctx.close();
  }
  // 7. asset failure and retry
  {
    const ctx = await browser.newContext(DEVICE);
    let block = true;
    await ctx.route('**/bloo-arms-v1.glb', (route) => (block ? route.abort() : route.continue()));
    const page = await ctx.newPage();
    await page.goto(`${BASE}dev.html?t=soft&hud=0`);
    await page.waitForSelector('.overlay[role=alert]:not([hidden])', { timeout: 60000 });
    const msg = await page.textContent('.overlay[role=alert] .msg');
    block = false;
    await page.click('.overlay[role=alert] .retry');
    await ready(page);
    const ok = await page.evaluate(() => !!window.__app.exp && document.querySelectorAll('#stage canvas').length === 1);
    check('asset failure shows an actionable error; retry recovers', !!msg && ok, { msg });
    await ctx.close();
  }
  // 8. WebGL unavailable: error plus accessible route to the invitation details
  {
    const { ctx, page } = await open('t=soft&hud=0', DEVICE, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/.test(type) ? null : g.call(this, type, ...a); }; });
    await page.waitForSelector('.overlay[role=alert]:not([hidden])', { timeout: 60000 });
    const kind = await page.getAttribute('.overlay[role=alert]', 'data-kind');
    await page.click('.overlay[role=alert] .show');
    const shown = await page.evaluate(() => { const d = document.querySelector('.details'); return { hidden: d.hidden, display: getComputedStyle(d).display, text: d.textContent.includes('Asha') }; });
    await page.screenshot({ path: join(OUT, 'check-webgl-failure-details.jpg'), type: 'jpeg', quality: 85 });
    check('WebGL failure shows an error and the invitation details remain reachable', kind === 'webgl' && !shown.hidden && shown.display !== 'none' && shown.text, { kind, shown });
    await ctx.close();
  }
  // 9. treatment switching disposes the previous renderer and keeps the journey moment
  {
    const { ctx, page } = await open('t=pixel&view=reveal&hud=0');
    await ready(page);
    const seq = ['soft', 'detailed', 'pixel', 'detailed', 'soft', 'pixel'];
    const seen = [];
    for (const t of seq) {
      await page.click(`[data-treatment="${t}"]`);
      await ready(page);
      await page.waitForFunction((t) => window.__app.exp.treatment.id === t, t);
      seen.push(await page.evaluate(() => ({ t: window.__app.exp.treatment.id, phase: window.__app.exp.journey.phase, canvases: document.querySelectorAll('#stage canvas').length, geos: window.__app.exp.pipeline.renderer.info.memory.geometries, tex: window.__app.exp.pipeline.renderer.info.memory.textures })));
    }
    const firstPixel = seen[2], lastPixel = seen[5];
    check('treatment switches leave one canvas, keep the journey moment, and do not accumulate resources', seen.every((s) => s.canvases === 1 && s.phase === 'awaitPlace') && lastPixel.geos === firstPixel.geos && lastPixel.tex === firstPixel.tex, seen);
    await ctx.close();
  }
  // 10. reduced motion: cuts with fades instead of travel, no bob
  {
    const ctx = await browser.newContext({ ...DEVICE, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${BASE}dev.html?t=soft&hud=0`);
    await ready(page);
    const r = await page.evaluate(() => {
      const app = window.__app, e = app.exp;
      const at = (t) => { app.seek({ phase: 'approach', t }, true); const i = e.pose(); return { z: +e.camera.position.z.toFixed(4), y: +e.camera.position.y.toFixed(4), fade: +i.fade.toFixed(3) }; };
      return { reduced: e.reduced, t05: at(0.5), t15: at(1.5), t30: at(3.0), t45: at(4.5) };
    });
    check('reduced motion holds keyframe shots and joins them with fades', r.reduced && r.t05.z === r.t15.z && r.t05.y === r.t15.y && r.t30.fade > 0.9 && r.t45.z !== r.t05.z, r);
    await ctx.close();
  }
  // 12. hand-motion continuity (Stage 1 hitch regression): step pickup -> withdraw at 120 Hz and bound
  //     the per-step change of every arm bone, wrist and fingertip; contact must stay clean outside the
  //     settled grip, and the hands must appear and disappear outside the frame
  for (const prop of PROPS) {
    const { ctx, page } = await open(`t=detailed&prop=${prop}&hud=0&chrome=0`);
    await ready(page);
    const r = await page.evaluate(() => {
      const app = window.__app, e = app.exp, dt = 1 / 120;
      app.seek({ phase: 'awaitPickup', t: 0.5 }, true); e.pose();
      const V = () => new e.camera.position.constructor(), Q = () => new e.camera.quaternion.constructor();
      const snap = () => { const o = {}; for (const [k, a] of [['R', e.arms.right], ['L', e.arms.left]]) { o[k] = { up: a.b('upperarm').getWorldQuaternion(Q()), fo: a.b('forearm.twist').getWorldQuaternion(Q()), w: a.b('hand').getWorldPosition(V()), tip: a.b('middle.03').getWorldPosition(V()), pen: a.lastPenetration }; } o.box = e.prop.root.getWorldPosition(V()); return o; };
      const inFrame = () => [e.arms.right, e.arms.left].some((a) => ['hand', 'middle.03', 'index.03', 'thumb.03', 'pinky.03'].some((b) => { const p = a.b(b).getWorldPosition(V()).project(e.camera); return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z < 1; }));
      const ang = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 180 / Math.PI;
      let prev = snap(), maxBone = 0, maxWrist = 0, maxTip = 0, maxBox = 0, maxPenFree = -1, maxPenHeld = -1, at = '';
      e.tap();
      let firstVisibleIn = null, lastVisibleIn = null;
      for (let i = 0; i < 2000 && e.journey.phase !== 'done'; i++) {
        if (e.journey.phase === 'awaitPlace' && e.journey.t > 0.5) e.tap();
        e.advance(dt); e.pose();
        if (!e.arms.group.visible) continue;
        const s = snap(), ph = e.journey.phase;
        for (const k of ['R', 'L']) {
          const b = Math.max(ang(prev[k].up, s[k].up), ang(prev[k].fo, s[k].fo));
          if (b > maxBone) { maxBone = b; at = `${ph} ${e.journey.t.toFixed(3)}`; }
          maxWrist = Math.max(maxWrist, prev[k].w.distanceTo(s[k].w) * 1000);
          maxTip = Math.max(maxTip, prev[k].tip.distanceTo(s[k].tip) * 1000);
          if (['grip', 'lift', 'reveal', 'awaitPlace', 'carry', 'place', 'release'].includes(ph)) maxPenHeld = Math.max(maxPenHeld, s[k].pen * 1000);
          else maxPenFree = Math.max(maxPenFree, s[k].pen * 1000);
        }
        maxBox = Math.max(maxBox, prev.box.distanceTo(s.box) * 1000);
        if (ph === 'withdraw') lastVisibleIn = inFrame();
        prev = s;
      }
      // appearance: first visible frame of the hand beat
      app.seek({ phase: 'approach', t: 9 - 1e-4 }, true); e.advance(2e-4); e.pose(); firstVisibleIn = e.arms.group.visible ? inFrame() : null;
      const r2 = (x) => +x.toFixed(2);
      return { maxBoneDegPerStep: r2(maxBone), at, maxWristMmPerStep: r2(maxWrist), maxTipMmPerStep: r2(maxTip), maxBoxMmPerStep: r2(maxBox), maxPenetrationHeldMm: r2(maxPenHeld), maxPenetrationFreeMm: r2(maxPenFree), firstVisibleInFrame: firstVisibleIn, lastVisibleInFrame: lastVisibleIn, phase: e.journey.phase };
    });
    // bounds: Stage 1 measured 178 deg and 125 mm single-step jumps here; smooth motion at the current
    // timings stays below 1.5 deg and ~10 mm per 1/120 s step
    check(`${prop}: hand motion is continuous from pickup to withdraw (no IK flips, no solver jumps)`, r.maxBoneDegPerStep < 3 && r.maxWristMmPerStep < 15 && r.maxTipMmPerStep < 15 && r.maxBoxMmPerStep < 5, r);
    check(`${prop}: grip contact settles cleanly and the hands stay clear of table and prop outside it`, r.maxPenetrationHeldMm < 2 && r.maxPenetrationFreeMm <= 0.5, r);
    check(`${prop}: hands enter and leave outside the frame (no pop-in)`, r.firstVisibleInFrame === false && r.lastVisibleInFrame === false, r);
    await ctx.close();
  }
  // 13. reveal: the printed card is the focus; the HTML details are announced and open only on request
  {
    const { ctx, page } = await open('t=detailed&view=reveal&hud=0');
    await ready(page);
    await page.waitForTimeout(500);
    const a = await page.evaluate(() => ({ sheetHidden: document.querySelector('.details').hidden, button: !document.querySelector('.detailsBtn').hidden, status: document.querySelector('.srOnly[role=status]').textContent }));
    await page.evaluate(() => window.__app.pause.set('user', false));
    await page.click('.detailsBtn');
    const b = await page.evaluate(() => ({ sheetHidden: document.querySelector('.details').hidden, phase: window.__app.exp.journey.phase }));
    await page.screenshot({ path: join(OUT, 'check-reveal-details-open.jpg'), type: 'jpeg', quality: 85 });
    const box = await page.locator('#stage').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.3);
    const c = await page.evaluate(() => ({ sheetHidden: document.querySelector('.details').hidden, phase: window.__app.exp.journey.phase }));
    check('reveal shows the card only; details are announced, open on request and close without advancing', a.sheetHidden && a.button && a.status.includes('Asha') && !b.sheetHidden && b.phase === 'awaitPlace' && c.sheetHidden && c.phase === 'awaitPlace', { a, b, c });
    await ctx.close();
  }
  // 14. arm framing at every action beat, both props, measured on the skinned mesh: upper arms and
  //     shoulders outside the frame; forearms visible while a hand is in view
  for (const prop of PROPS) {
    const { ctx, page } = await open(`t=detailed&prop=${prop}&hud=0&chrome=0`);
    await ready(page);
    const r = await page.evaluate(() => {
      const app = window.__app, e = app.exp, rows = [];
      const D = { handsIn: 0.9, reach: 1.1, lift: 1.5, carry: 0.6, withdraw: 0.9 };
      const dur = (ph) => e.journey.durations[ph] ?? D[ph];
      const beats = [['awaitPickup', null, 0.5], ['reach', 0.5], ['contact'], ['lift', 0.5], ['hold'], ['carry', 0.5], ['place'], ['release'], ['handsIn', 0.5], ['withdraw', 0.5]];
      for (const [ph, k, t] of beats) {
        if (k === undefined) app.seekPreset(ph); else app.seek({ phase: ph, t: t ?? k * dur(ph) }, true);
        e.pose();
        const f = e.armFraming();
        if (!f) { rows.push({ beat: ph, hidden: true }); continue; }
        const pc = (p) => (p.total ? Math.round((1000 * p.visible) / p.total) / 10 : 0);
        const sides = ['R', 'L'].filter((s) => pc(f[s].hand) > 20); // hands actually in view
        rows.push({ beat: ph, upper: Math.max(pc(f.R.upper), pc(f.L.upper)), foreMin: sides.length ? Math.min(...sides.map((s) => pc(f[s].fore))) : null, handsInView: sides.join('') });
      }
      return rows;
    });
    const upperMax = Math.max(...r.map((x) => x.upper ?? 0));
    const foreMin = Math.min(...r.filter((x) => x.foreMin !== null && x.foreMin !== undefined && !['handsIn', 'withdraw'].includes(x.beat)).map((x) => x.foreMin));
    check(`${prop}: arm framing at every beat: upper arm/shoulder <= 1% of its mesh in frame; forearm >= 25% while its hand is in view`, upperMax <= 1 && foreMin >= 25, { upperMax, foreMin, beats: r });
    await ctx.close();
  }
  // 15. desktop review shows the phone portrait, centred, scaled as a whole; canvas and overlays aligned
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`desktop: ${e.message}`));
    await page.goto(`${BASE}dev.html?t=detailed&hud=0`); // the comparison page plus the measurement hook, panel hidden
    await ready(page);
    const measure = () => page.evaluate(() => {
      const box = (sel) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null; };
      return { win: [innerWidth, innerHeight], framed: document.body.classList.contains('framed'), app: box('#app'), canvas: box('#stage canvas'), controls: box('.controls'), prompt: box('.prompt'), topbar: box('.topbar'), view: window.__app.exp.pipeline.view, aspect: window.__app.exp.camera.aspect };
    });
    const ok = (m) => {
      const a = m.app, c = m.canvas, inside = (b) => b && b.x >= a.x + 4 && b.y >= a.y + 4 && b.x + b.w <= a.x + a.w - 4 && b.y + b.h <= a.y + a.h - 4;
      return m.framed && Math.abs(a.w / a.h - 384 / 832) < 0.003 && Math.abs(a.x + a.w / 2 - m.win[0] / 2) < 1.5 && Math.abs(a.y + a.h / 2 - m.win[1] / 2) < 1.5 && a.h <= m.win[1] && Math.abs(c.x - a.x) < 0.5 && Math.abs(c.w - a.w) < 0.5 && Math.abs(c.h - a.h) < 0.5 && inside(m.controls) && inside(m.prompt) && inside(m.topbar) && m.view.cssW === 384 && m.view.cssH === 832 && Math.abs(m.aspect - 384 / 832) < 1e-6;
    };
    const a = await measure();
    await page.screenshot({ path: join(OUT, 'desktop-portrait-1440x900.png') });
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(500);
    const b = await measure();
    await page.setViewportSize({ width: 900, height: 600 });
    await page.waitForTimeout(500);
    const c = await measure();
    check('desktop: centred 384x832 portrait stage scaled to fit (1440x900, 1920x1080, 900x600); canvas, controls and prompt aligned inside it; same camera aspect as the phone', ok(a) && ok(b) && ok(c), { a, b, c });
    await ctx.close();
  }
  // 16. phone-sized viewports (emulated): the stage fills the viewport; controls inside, clear of edges
  for (const vp of [{ width: 360, height: 780 }, { width: 412, height: 915 }, { width: 384, height: 832 }]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(`${BASE}dev.html?t=detailed&hud=0`); // the comparison page plus the measurement hook, panel hidden
    await ready(page);
    const m = await page.evaluate(() => {
      const box = (sel) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null; };
      return { framed: document.body.classList.contains('framed'), app: box('#app'), canvas: box('#stage canvas'), controls: box('.controls'), prompt: box('.prompt'), topbar: box('.topbar'), win: [innerWidth, innerHeight] };
    });
    const inside = (b) => b && b.x >= 4 && b.y >= 4 && b.x + b.w <= m.win[0] - 4 && b.y + b.h <= m.win[1] - 4;
    check(`phone ${vp.width}x${vp.height} (emulated): stage fills the viewport, canvas aligned, controls inside`, !m.framed && m.app.w === m.win[0] && m.app.h === m.win[1] && m.canvas.w === m.win[0] && m.canvas.h === m.win[1] && inside(m.controls) && inside(m.prompt) && inside(m.topbar), m);
    await ctx.close();
  }
  // 17. switching props rebuilds cleanly: one canvas, journey moment kept, no resource growth
  {
    const { ctx, page } = await open('t=detailed&view=hold&hud=0');
    await ready(page);
    const seen = [];
    for (const p of ['lantern', 'box', 'lantern', 'box']) {
      await page.evaluate((p) => window.__app.setProp(p), p);
      await ready(page);
      seen.push(await page.evaluate(() => ({ prop: window.__app.exp.prop.id, phase: window.__app.exp.journey.phase, owner: window.__app.exp.journey.owner, canvases: document.querySelectorAll('#stage canvas').length, geos: window.__app.exp.pipeline.renderer.info.memory.geometries, tex: window.__app.exp.pipeline.renderer.info.memory.textures, url: location.search })));
    }
    check('prop switches: one canvas, same beat kept, no growth in GPU geometries/textures for a repeated prop', seen.every((s) => s.canvases === 1 && s.phase === 'awaitPlace' && s.owner === 'hands') && seen[2].geos === seen[0].geos && seen[2].tex === seen[0].tex && seen[3].geos === seen[1].geos && seen[3].tex === seen[1].tex && seen[0].url.includes('prop=lantern') && !seen[1].url.includes('prop='), seen);
    await ctx.close();
  }
  // 11. audio starts from the guest's tap; mute and pause control it
  {
    const { ctx, page } = await open('t=soft&hud=0');
    await ready(page);
    await page.click('.prompt');
    await page.waitForFunction(() => window.__app.audio.state === 'running' && window.__app.audio.trackId, null, { timeout: 30000 }).catch(() => undefined);
    const a = await page.evaluate(() => ({ state: window.__app.audio.state, track: window.__app.audio.trackId, failed: window.__app.audio.failed }));
    await page.click('.controls button:nth-child(1)');
    await page.waitForTimeout(400);
    const b = await page.evaluate(() => window.__app.audio.state);
    await page.click('.controls button:nth-child(1)');
    await page.click('.controls button:nth-child(2)');
    const m = await page.evaluate(() => window.__app.audio.muted);
    check('audio starts from the start tap; pause suspends it; mute toggles', a.state === 'running' && a.track === 'bells-loop' && b === 'suspended' && m === true, { a, pausedState: b, muted: m });
    await ctx.close();
  }
}

results.pageErrors = errors;
// production build sizes (if built)
for (const dir of ['dist', 'dist-review']) {
  try {
    const files = [];
    const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else files.push({ file: p.slice(dir.length + 1), bytes: statSync(p).size }); } };
    walk(dir);
    results[`build_${dir}`] = files;
  } catch { /* not built */ }
}
const file = join(OUT, ONLY ? `results-${ONLY}.json` : 'results.json');
writeFileSync(file, JSON.stringify(results, null, 2));
console.log(`\nwrote ${file}; ${results.checks.filter((c) => c.pass).length}/${results.checks.length} checks passed; page errors: ${errors.length}`);
for (const e of errors) console.log('  error:', e);
await browser.close();
process.exit(results.checks.some((c) => !c.pass) ? 1 : 0);
