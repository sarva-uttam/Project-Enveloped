// Hands component demo (hands.html): scripted review captures and checks.
//   First-person portrait: 384 x 832 CSS px at DPR 2.8125 (the S24 Ultra's 1080 px buffer).
//   Inspection: 1280 x 720 CSS px at DPR 1 (both arms in view).
// Headless Chromium with SwiftShader software WebGL: timings are comparative only and say nothing about phone
// performance.
//   BASE (default http://127.0.0.1:5184/)  OUT (default docs/components/hands/review)  PERF=0 skips timing
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE || 'http://127.0.0.1:5184/';
const OUT = process.env.OUT || 'docs/components/hands/review';
const PERF = process.env.PERF !== '0';
for (const d of ['captures', 'compare']) mkdirSync(join(OUT, d), { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const result = { base: BASE, browser: `Chromium ${browser.version()} headless, SwiftShader (software WebGL)`, checks: {}, frames: {}, errors: [] };

async function open(viewport, dpr, query) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, ...(viewport.width < 500 ? { isMobile: true, hasTouch: true } : {}) });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => result.errors.push(e.stack || String(e)));
  page.on('console', (m) => { if (m.type() === 'error') result.errors.push(m.text()); });
  await page.goto(`${BASE}hands.html?${query}`);
  await page.waitForFunction(() => window.__hands && window.__hands.ready, null, { timeout: 300000 });
  return { ctx, page };
}
/** Show a clip at a time (paused, no blending) and capture. */
async function still(page, clip, t, view, path, extra = {}) {
  await page.evaluate(([clip, t, view, extra]) => {
    const H = window.__hands;
    H.freeze();
    if (extra.look) H.actions.look(...extra.look);
    H.player.reset(clip);
    H.actions.view(view);
    H.actions.overlay('skeleton', !!extra.skeleton);
    H.actions.overlay('contacts', !!extra.contacts);
    H.actions.seek(t);
  }, [clip, t, view, extra]);
  if (path) await page.screenshot({ path });
}

// ---------------------------------------------------------------------------------------- first person, portrait
{
  const { ctx, page } = await open({ width: 384, height: 832 }, 2.8125, 'panel=0&chrome=0');
  result.viewportPortrait = '384x832 CSS px, DPR 2.8125 (1080x2340 device px)';
  result.build = await page.evaluate(() => ({ pageBuildMs: Math.round(window.__hands.buildMs), meshTriangles: window.__hands.hands.triangles, meshBuildMs: Math.round(window.__hands.hands.stats.buildMs) }));
  const FP = [
    ['01-rest', 'rest', 0.6], ['02-claw', 'openSpread', 0.2], ['03-spread', 'openSpread', 1.4], ['04-fist', 'curlReopen', 0.5],
    ['05-palms-down', 'wristRotation', 0.74], ['06-palms-to-camera', 'wristRotation', 1.5],
    ['07-reach', 'fullSequence', 1.6], ['08-contact', 'fullSequence', 2.35], ['09-grip', 'fullSequence', 3.0], ['10-lift-hold', 'fullSequence', 4.6],
    ['11-lower', 'fullSequence', 6.5], ['12-release', 'fullSequence', 7.75], ['13-return', 'fullSequence', 9.2],
  ];
  for (const [name, clip, t] of FP) await still(page, clip, t, 'first person', join(OUT, 'captures', `fp-${name}.png`));
  for (const [name, look] of [['medium-rolled-navy', ['medium', 'rolled', 'plain', '#3f5a73']], ['deep-short-stone', ['deep', 'short', 'plain', '#c9c2b4']], ['tan-long-olive-knit', ['tan', 'long', 'knit', '#556b4f']]]) {
    await still(page, 'openSpread', 1.4, 'first person', join(OUT, 'captures', `look-${name}.png`), { look });
  }
  await still(page, 'rest', 0, 'first person', null, { look: ['light', 'long', 'plain', '#6b7280'] });
  // checks: the panel toggle, a clip change through the panel, reset, replay
  result.checks.portrait = await page.evaluate(() => {
    const H = window.__hands, out = {};
    const toggle = document.querySelector('.hpToggle');
    toggle.click(); out.panelOpens = !document.querySelector('.hpPanel').hidden; toggle.click(); out.panelCloses = document.querySelector('.hpPanel').hidden;
    const sel = document.querySelector('select[aria-label="Animation clip"]');
    sel.value = 'curlReopen'; sel.dispatchEvent(new Event('change'));
    out.clipSelected = H.player.requested === 'curlReopen';
    H.step(0.4);
    H.actions.reset();
    const f = H.frame();
    out.resetTime = H.player.time;
    out.resetBoxAtRest = f.box.pos.distanceTo(H.set.timeline.rest.pos) < 1e-9;
    out.resetHandsAtRest = f.R.wrist.distanceTo(H.set.rest.R.wrist) < 1e-9 && f.L.wrist.distanceTo(H.set.rest.L.wrist) < 1e-9;
    H.player.reset('fullSequence'); H.step(1.2); H.actions.replay();
    out.replayRestarts = H.player.time === 0 && H.player.current.name === 'fullSequence';
    return out;
  });
  await ctx.close();
}

// ---------------------------------------------------------------------------------------- inspection, 1280 x 720
{
  const { ctx, page } = await open({ width: 1280, height: 720 }, 1, 'panel=0&chrome=0');
  result.viewportWide = '1280x720 CSS px, DPR 1';
  const W = [
    ['wide-01-rest', 'fullSequence', 0.5, 'first person', {}], ['wide-02-contact', 'fullSequence', 2.35, 'first person', {}],
    ['wide-03-hold', 'fullSequence', 4.6, 'first person', {}], ['wide-04-hold-side', 'fullSequence', 4.6, 'side', {}],
    ['wide-05-hold-front', 'fullSequence', 4.6, 'front', {}], ['wide-06-hold-top', 'fullSequence', 4.6, 'top', {}],
    ['wide-07-grip-contact-right', 'fullSequence', 3.0, 'contact right', {}], ['wide-08-grip-contact-left-below', 'fullSequence', 3.0, 'contact left below', {}],
    ['wide-09-grip-overlays', 'fullSequence', 3.0, 'contact right', { skeleton: true, contacts: true }], ['wide-10-hold-overlays-side', 'fullSequence', 4.6, 'side', { skeleton: true, contacts: true }],
    ['wide-11-fist-skeleton', 'curlReopen', 0.5, 'first person', { skeleton: true }],
  ];
  for (const [name, clip, t, view, extra] of W) await still(page, clip, t, view, join(OUT, 'captures', `${name}.png`), extra);
  // model poses at the reference timestamps (paired with the reference frames outside Git by hands-compare.mjs)
  const CMP = [
    ['A-00.04-claw', 'openSpread', 0.1], ['A-01.00-spread', 'openSpread', 1.3], ['A-02.00-fist', 'curlReopen', 0.5], ['A-04.50-palms-down', 'wristRotation', 0.74], ['A-05.00-palms-to-camera', 'wristRotation', 1.5],
    ['B-00.04-rest', 'fullSequence', 0.3], ['B-01.50-reach', 'fullSequence', 1.5], ['B-02.50-grip', 'fullSequence', 2.6], ['B-04.50-hold', 'fullSequence', 4.6], ['B-07.00-lowered', 'fullSequence', 7.1], ['B-07.75-release', 'fullSequence', 7.75],
  ];
  for (const [name, clip, t] of CMP) await still(page, clip, t, 'first person', join(OUT, 'compare', `model-${name}.png`));
  // box variations (the grip adapts; no manual adjustment)
  const variants = { 'small-left': { size: [0.2, 0.15, 0.16], position: [-0.02, -0.39], yaw: 0 }, 'large-turned': { size: [0.26, 0.2, 0.21], position: [0.02, -0.44], yaw: 8 }, 'tall-narrow': { size: [0.2, 0.22, 0.17], position: [0, -0.42], yaw: 0 } };
  result.checks.variants = {};
  for (const [name, box] of Object.entries(variants)) {
    result.checks.variants[name] = await page.evaluate((box) => {
      const H = window.__hands, c = JSON.parse(JSON.stringify(H.config));
      c.box = box; H.configure(c);
      const g = H.set.grips;
      return { touchingL: g.L.report.touching, touchingR: g.R.report.touching, raisedMm: +(g.R.report.raised * 1000).toFixed(1), tiltR: g.R.report.tilt, tiltL: g.L.report.tilt };
    }, box);
    await still(page, 'fullSequence', 4.6, 'first person', join(OUT, 'captures', `variant-${name}-hold.png`));
  }
  await page.evaluate(() => { const H = window.__hands, c = JSON.parse(JSON.stringify(H.config)); c.box = { size: [0.22, 0.16, 0.18], position: [0, -0.41], yaw: 0 }; H.configure(c); });
  // reference poses in the panel: jump to a compared pose; with a locally chosen copy of reference A, the
  // reference frame at that timestamp is shown beside the model (played from disk, never served or bundled)
  {
    const refVideo = process.env.REF_VIDEO || '../references/hand-forearm-01/video/gemini_generated_video_a05a9db7.mp4';
    const pick = (i) => page.evaluate((i) => { const s = document.querySelector('select[aria-label="Reference pose"]'); s.value = String(i); s.dispatchEvent(new Event('change')); }, i);
    await pick(1);
    const jumped = await page.evaluate(() => ({ clip: window.__hands.player.requested, t: window.__hands.player.time }));
    await page.setInputFiles('input[aria-label="Local copy of reference A"]', refVideo);
    await pick(1);
    await page.waitForFunction(() => { const v = document.querySelector('.hpRef video'); return v && v.readyState >= 2 && Math.abs(v.currentTime - 1.0) < 0.05; }, null, { timeout: 30000 });
    // (this capture shows a frame of the owner's reference video, so it is written outside Git)
    await page.screenshot({ path: process.env.REF_CAPTURE || '../references/hand-forearm-01/compare/demo-reference-panel-A-1.00s.png' });
    result.checks.referencePanel = { jumpedTo: jumped, poseMatches: jumped.clip === 'openSpread' && Math.abs(jumped.t - 1.3) < 1e-6, localVideoShown: await page.evaluate(() => !document.querySelector('.hpRef').hidden), caption: await page.evaluate(() => document.querySelector('.hpRef figcaption').textContent) };
    await page.evaluate(() => { document.querySelector('.hpRef').hidden = true; });
  }
  // live contact readout at the hold (the same measurement the tests assert)
  result.checks.holdMeasure = await page.evaluate(() => {
    const H = window.__hands; H.player.reset('fullSequence'); H.actions.seek(4.6);
    const m = H.measure(), mm = (x) => +(x * 1000).toFixed(2);
    return { boxOverlapMm: mm(m.box), tableMm: mm(m.table), digitGapsLmm: m.digitGap.L.map(mm), digitGapsRmm: m.digitGap.R.map(mm), palmGapMm: [mm(m.palmGap.L), mm(m.palmGap.R)] };
  });
  await ctx.close();
}

// ---------------------------------------------------------------------------------------- live loop: hidden tab, resize, timing
{
  for (const [label, vp, dpr] of [['inspection 1280x720 @1', { width: 1280, height: 720 }, 1], ['portrait 384x832 @2.8125', { width: 384, height: 832 }, 2.8125]]) {
    const { ctx, page } = await open(vp, dpr, 'panel=0');
    if (label.startsWith('inspection')) {
      result.checks.hiddenTab = await page.evaluate(async () => {
        const H = window.__hands, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        const set = (v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
        H.player.reset('fullSequence'); H.player.playing = true; await sleep(1500);
        set(true); await sleep(200); const c0 = H.clock(), t0 = H.player.time, stopped = !H.running(); await sleep(1000);
        const frozen = H.clock() === c0 && H.player.time === t0;
        set(false); await sleep(2500);
        return { stopped, frozen, resumed: H.running() && H.clock() > c0 && H.player.time > t0 };
      });
      await page.setViewportSize({ width: 900, height: 900 }); await page.waitForTimeout(800);
      result.checks.resize = await page.evaluate(() => ({ canvas: [document.querySelector('canvas').clientWidth, document.querySelector('canvas').clientHeight], render: [window.__hands.pipeline.view.renderW, window.__hands.pipeline.view.renderH, window.__hands.pipeline.view.scale] }));
      await page.setViewportSize(vp); await page.waitForTimeout(400);
    }
    if (PERF) {
      result.frames[label] = await page.evaluate(async () => {
        const H = window.__hands, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        H.player.reset('fullSequence'); H.player.playing = true; await sleep(1500); H.frameTimes.length = 0; await sleep(6000);
        const f = [...H.frameTimes].sort((a, b) => a - b), at = (x) => f[Math.min(f.length - 1, Math.floor(f.length * x))];
        return { n: f.length, p50: +at(0.5).toFixed(1), p95: +at(0.95).toFixed(1), calls: H.pipeline.last.calls, triangles: H.pipeline.last.triangles, render: [H.pipeline.view.renderW, H.pipeline.view.renderH, H.pipeline.view.scale] };
      });
    }
    await ctx.close();
  }
}
writeFileSync(join(OUT, 'results.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ checks: result.checks, frames: result.frames, errors: result.errors }, null, 1));
await browser.close();
