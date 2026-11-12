// Detailed 3D rendering-cost probe: splits main-pass and shadow-pass cost, lists shadow casters, and
// compares candidate settings at the matched review views. Each configuration renders the same frozen
// frame N times and reads back one pixel after each render (a 1-pixel readPixels waits for the frame to
// finish; gl.finish() alone returned before SwiftShader had rasterised), so the time covers CPU
// submission + rasterisation.
//
// IMPORTANT: in this environment the GPU is SwiftShader (software). Times are only comparable with each
// other on this machine; they say nothing about a phone's GPU. Draw calls and triangles are exact.
//
//   BASE=http://127.0.0.1:4173/ node e2e/perf.mjs [outFile]
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[2] ?? 'docs/reviews/stage-2/perf.json';
const PROPS = (process.env.PROPS ?? 'box,lantern').split(',');
const N = Number(process.env.N ?? 12);
const DEVICE = { viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, isMobile: true, hasTouch: true };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const ctx = await browser.newContext(DEVICE);
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const result = {};
for (const prop of PROPS) {
await page.goto(`${BASE}dev.html?t=detailed&prop=${prop}&chrome=0&hud=0`);
await page.waitForFunction(() => window.__app?.exp?.arms && window.__app.exp.pipeline.last.calls > 0, null, { timeout: 120000 });

result[prop] = await page.evaluate(async (N) => {
  const app = window.__app, exp = app.exp, r = exp.pipeline.renderer, gl = r.getContext();
  const px = new Uint8Array(4); const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const lights = []; exp.scene.traverse((o) => { if (o.isLight && o.castShadow) lights.push(o); });
  const spot = lights.find((l) => l.isSpotLight), sun = lights.find((l) => l.isDirectionalLight);
  const casters = []; exp.scene.traverse((o) => { if (o.isMesh && o.castShadow && o.visible !== false) casters.push(o); });
  const moving = new Set(); exp.prop.root.traverse((o) => o.isMesh && moving.add(o)); exp.arms?.group.traverse((o) => o.isMesh && moving.add(o));
  const tri = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const casterInfo = {
    total: casters.length, triangles: casters.reduce((s, m) => s + tri(m), 0),
    moving: casters.filter((m) => moving.has(m)).length, movingTriangles: casters.filter((m) => moving.has(m)).reduce((s, m) => s + tri(m), 0),
  };
  const css = [exp.pipeline.view.cssW, exp.pipeline.view.cssH];
  const state = () => ({ spotMap: spot.shadow.mapSize.x, sunMap: sun.shadow.mapSize.x, focus: spot.shadow.focus, sunAuto: sun.shadow.autoUpdate, spotAuto: spot.shadow.autoUpdate, renderW: exp.pipeline.view.renderW, renderH: exp.pipeline.view.renderH });
  // the build's own settings: every configuration starts from these
  const def = { focus: spot.shadow.focus, spotAuto: spot.shadow.autoUpdate, sunAuto: sun.shadow.autoUpdate, spotLayers: spot.shadow.camera.layers.mask, sunLayers: sun.shadow.camera.layers.mask };
  const reset = () => {
    r.shadowMap.autoUpdate = true;
    spot.shadow.autoUpdate = def.spotAuto; sun.shadow.autoUpdate = def.sunAuto; spot.shadow.focus = def.focus;
    spot.shadow.camera.layers.mask = def.spotLayers; sun.shadow.camera.layers.mask = def.sunLayers;
    exp.pipeline.resize(css[0], css[1], 2.8125);
  };
  const measure = () => {
    exp.pose(); exp.render(); sync(); // settle
    const ts = [];
    for (let i = 0; i < N; i++) { exp.pose(); const t0 = performance.now(); exp.render(); sync(); ts.push(performance.now() - t0); }
    ts.sort((a, b) => a - b);
    return { ms: +ts[Math.floor(ts.length / 2)].toFixed(1), calls: exp.pipeline.last.calls, triangles: exp.pipeline.last.triangles, ...state() };
  };
  const views = ['opening', 'contact', 'hold', 'place'];
  const out = { casters: casterInfo, defaults: def, views: {} };
  for (const name of views) {
    app.seekPreset(name);
    exp.pose();
    // unique geometry in the scene graph that is visible (before frustum culling and extra passes)
    let sceneTris = 0, sceneMeshes = 0;
    exp.camera.updateMatrixWorld();
    exp.scene.traverseVisible((o) => { if (o.isMesh) { sceneMeshes++; sceneTris += tri(o); } });
    const v = { uniqueVisibleMeshes: sceneMeshes, uniqueVisibleTriangles: sceneTris };
    reset(); v.asBuilt = measure();
    // main pass only: no shadow map is re-rendered this frame (existing maps are still sampled)
    reset(); r.shadowMap.autoUpdate = false; v.mainOnly = measure();
    reset(); exp.pipeline.resize(css[0], css[1], 1.5); v.asBuilt_pr15 = measure();
    reset(); r.shadowMap.autoUpdate = false; exp.pipeline.resize(css[0], css[1], 1.5); v.mainOnly_pr15 = measure();
    reset(); r.shadowMap.autoUpdate = false; exp.pipeline.resize(css[0], css[1], 1); v.mainOnly_pr1 = measure();
    reset();
    out.views[name] = v;
  }
  out.renderer = { gl: (() => { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); })(), programs: r.info.programs?.length };
  return out;
}, N);
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ date: new Date().toISOString(), base: BASE, device: DEVICE, browser: browser.version(), n: N, note: 'Software renderer timings (SwiftShader): relative only, not phone performance.', ...result, errors }, null, 1));
console.log(JSON.stringify(result, null, 1));
await browser.close();
