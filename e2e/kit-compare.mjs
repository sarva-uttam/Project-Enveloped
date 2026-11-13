// Matched before/after captures and measurements for the Christmas kit refinement.
//
//   node e2e/kit-compare.mjs <label> [outDir]
// Env: BASE (default http://127.0.0.1:4173/), PALETTE (default christmas-evergreen), SHOTS (comma list), GLOW (after builds:
// none|halo|bloom, passed as &glow=), N (renders per timing, default 4).
//
// The cameras are defined HERE, not taken from the build, so the before (30eb9f4) and after builds are
// photographed from identical positions at the same 384 x 832 CSS px, DPR 2 portrait viewport. Every
// shot uses the vignette scene with the door closed. GPU = SwiftShader (software): timings compare runs
// on this machine with each other only and say nothing about a phone.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LABEL = process.argv[2] ?? 'after';
const OUT = process.argv[3] ?? 'docs/reviews/christmas-kit/refinement';
const BASE = process.env.BASE ?? 'http://127.0.0.1:4173/';
const PALETTE = process.env.PALETTE ?? 'christmas-evergreen';
const GLOW = process.env.GLOW ?? '';
const N = Number(process.env.N ?? 5);
const PHONE = { viewport: { width: 384, height: 832 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

/** name -> [position, look-at, light preset]. */
export const CAMERAS = {
  vignette: [[0.55, 1.55, 2.55], [0.3, 0.88, -0.9], 'evening'],
  doorway: [[0.55, 1.45, 0.75], [-1.7, 1.05, -0.25], 'evening'],
  tree: [[0.15, 1.25, 1.05], [0.95, 0.98, -0.78], 'evening'],
  gifts: [[0.62, 0.72, 0.55], [0.95, 0.12, -0.35], 'evening'],
  invitation: [[-0.15, 1.28, -0.5], [-0.15, 0.84, -1.3], 'evening'],
  'vignette-neutral': [[0.55, 1.55, 2.55], [0.3, 0.88, -0.9], 'neutral'],
  // reference pass: the decorated entrance (from the hall) and the console's focal composition
  entrance: [[-4.15, 1.45, -0.25], [-1.84, 1.18, -0.25], 'evening'],
  focal: [[-0.15, 1.45, 0.35], [-0.15, 1.35, -1.5], 'evening'],
};
const ONLY_SHOTS = process.env.SHOTS ? process.env.SHOTS.split(',') : null;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const errors = [];
const ready = (page) => page.waitForFunction(() => window.__kit?.built && document.querySelector('.overlay')?.hidden, null, { timeout: 240000 });
const query = `view=vignette&panel=0&palette=${PALETTE}&light=evening${GLOW ? `&glow=${GLOW}` : ''}`;

async function open() {
  const c = await browser.newContext(PHONE);
  const page = await c.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console ${m.text()}`); });
  const t0 = Date.now();
  await page.goto(`${BASE}kit.html?${query}`, { timeout: 180000 });
  await ready(page);
  return { c, page, loadSeconds: +((Date.now() - t0) / 1000).toFixed(1) };
}

const out = { label: LABEL, date: new Date().toISOString(), base: BASE, palette: PALETTE, glow: GLOW || null, browser: browser.version(), viewport: PHONE, shots: {}, textures: null, load: null };

// first load in a fresh context (nothing else open)
{
  const { c, page, loadSeconds } = await open();
  out.load = { navigationToFirstFrameSeconds: loadSeconds, ...(await page.evaluate(() => { const k = window.__kit, s = k.stats(); return { buildMs: s.buildMs, programs: s.programs, compileMs: k.compileMs ?? null }; })) };
  await c.close();
}

const { c, page } = await open();
for (const [name, [pos, look, light]] of Object.entries(CAMERAS).filter(([n]) => !ONLY_SHOTS || ONLY_SHOTS.includes(n))) {
  const r = await page.evaluate(async ({ pos, look, light, N }) => {
    const k = window.__kit;
    if (k.state.light !== light) k.set({ light });
    k.camera.position.set(...pos); k.camera.lookAt(...look); k.camera.updateMatrixWorld();
    // the review loop re-renders on its own (~8 times a second for the flame flicker): silence it while
    // measuring so queued frames do not inflate the timings (works on both builds)
    if (!k.__renderNow) { k.__renderNow = k.renderNow; k.renderNow = () => {}; }
    // force the static shadow to re-render on this frame: measures the shadow pass separately
    k.__renderNow(true);
    const shadow = { ...k.shadowPass };
    const st = k.stats();
    const r = k.pipeline.renderer, gl = r.getContext(), px = new Uint8Array(4);
    const frame = () => (k.renderFrame ? k.renderFrame() : k.pipeline.render(k.scene, k.activeCamera));
    const ts = [];
    frame(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // drain queued work first
    for (let i = 0; i < N; i++) { const t0 = performance.now(); frame(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t0); }
    ts.sort((a, b) => a - b);
    k.dirty = false;
    return { calls: st.calls, triangles: st.triangles, shadowCalls: shadow.calls, shadowTris: shadow.triangles, glow: st.glow ?? null, transparent: st.transparent, softwareMsPerFrame: +ts[Math.floor(ts.length / 2)].toFixed(0) };
  }, { pos, look, light, N });
  // the review loop must not re-place the camera before the screenshot
  await page.screenshot({ path: join(OUT, `${LABEL}-${name}.jpg`), type: 'jpeg', quality: 88 });
  out.shots[name] = r;
  console.log(name, JSON.stringify(r));
}

// estimated GPU texture memory: every distinct image source the scene uses (materials, environment map,
// shadow maps). RGBA8 canvases 4 B/px, x4/3 with mipmaps; PMREM environment HalfFloat RGBA 8 B/px;
// shadow maps 4 B/px depth. Render buffers (the canvas itself, post-processing targets) listed apart.
out.textures = await page.evaluate(() => {
  const k = window.__kit, seen = new Map();
  const add = (tex, kind) => {
    if (!tex || !tex.isTexture) return;
    const src = tex.source ?? tex, im = src.data ?? tex.image;
    if (seen.has(src)) { seen.get(src).uses++; return; }
    const w = im?.width ?? tex.image?.width ?? 0, h = im?.height ?? tex.image?.height ?? 0;
    const half = tex.type === 1016 /* HalfFloatType */, mips = tex.generateMipmaps && tex.minFilter !== 1003 /* Nearest */;
    const bytes = w * h * (half ? 8 : 4) * (mips ? 4 / 3 : 1);
    seen.set(src, { kind, w, h, bytes, uses: 1, name: tex.name || '' });
  };
  k.scene.traverse((o) => {
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) for (const key of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'metalnessMap', 'bumpMap']) add(m[key], key);
    if (o.isPoints && o.material?.map) add(o.material.map, 'halo');
    const sh = o.isLight && o.castShadow ? o.shadow : null;
    if (sh?.map) { const s = sh.mapSize; seen.set(sh, { kind: 'shadowMap', w: s.x, h: s.y, bytes: s.x * s.y * 4, uses: 1 }); }
  });
  const envRT = k.lighting?.envTarget;
  if (envRT) seen.set(envRT, { kind: 'environment', w: envRT.width, h: envRT.height, bytes: envRT.width * envRT.height * 8, uses: 1 });
  else if (k.scene.environment) add(k.scene.environment, 'environment');
  const list = [...seen.values()];
  const sum = (f) => +(list.filter(f).reduce((a, x) => a + x.bytes, 0) / 1048576).toFixed(1);
  const rt = k.postTargets ? k.postTargets() : [];
  return {
    images: list.length,
    materialMB: sum((x) => !['environment', 'shadowMap'].includes(x.kind)),
    environmentMB: sum((x) => x.kind === 'environment'),
    shadowMB: sum((x) => x.kind === 'shadowMap'),
    totalMB: sum(() => true),
    renderTargetsMB: +(rt.reduce((a, x) => a + x.bytes, 0) / 1048576).toFixed(1),
    renderTargets: rt,
    bySize: Object.entries(list.reduce((a, x) => { const key = `${x.kind}:${x.w}x${x.h}`; a[key] = (a[key] ?? 0) + 1; return a; }, {})).sort(),
    rendererTextureCount: k.pipeline.renderer.info.memory.textures,
  };
});
console.log('textures', JSON.stringify(out.textures));
await c.close();
out.pageErrors = errors;
writeFileSync(join(OUT, `${LABEL}.json`), JSON.stringify(out, null, 2));
console.log(`wrote ${join(OUT, `${LABEL}.json`)}; page errors ${errors.length}`);
for (const e of errors) console.log('  error:', e);
await browser.close();
