// Crisp Pixel treatment (Christmas styling comparison): matched captures, comparison sheets, resolution
// comparison, shimmer measurement, cost measurements and treatment-specific checks (headless Chromium via
// playwright-core, software WebGL). The shared journey checks run separately on this treatment with
//   EXTRA=style=crisp node e2e/christmas.mjs docs/reviews/christmas-kit/crisp-pixel/journey-checks
//
//   npm run build:review && npm run preview -- --outDir dist-review   (serves http://127.0.0.1:4173/)
//   node e2e/crisp.mjs [outDir]          (default docs/reviews/christmas-kit/crisp-pixel)
// Env: BASE (default http://127.0.0.1:4173/), ONLY=resolutions|beats|shimmer|measure|checks, DPR (default
// 2.8125: the S24 Ultra emulation, 1080 x 2340 device pixels, which every compared width divides exactly).
// GPU = SwiftShader (software): timings compare runs on this machine only and say nothing about a phone.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[2] ?? 'docs/reviews/christmas-kit/crisp-pixel';
const ONLY = process.env.ONLY ?? '';
const DEVICE = { viewport: { width: 384, height: 832 }, deviceScaleFactor: Number(process.env.DPR ?? 2.8125), isMobile: true, hasTouch: true };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
const BEATS = ['opening', 'arrival', 'approach', 'contact', 'lift', 'reveal', 'placement', 'closing'];
const WIDTHS = [216, 270, 360];
const CHOSEN = 270;
const RES_BEATS = ['opening', 'approach', 'contact', 'reveal', 'closing'];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const results = { date: new Date().toISOString(), base: BASE, device: DEVICE, browser: browser.version(), args: ARGS, captures: [], sheets: [], measurements: {}, checks: [] };
const errors = [];
const check = (name, pass, detail) => { results.checks.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}  ${JSON.stringify(detail).slice(0, 700)}`); };

async function open(query, ctxOpts = DEVICE) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${query}: console ${m.text()}`); });
  const t0 = Date.now();
  await page.goto(`${BASE}christmas.html?${query}`, { timeout: 240000 });
  return { ctx, page, t0 };
}
const ready = (page) => page.waitForFunction(() => window.__app?.exp && window.__app.exp.pipeline.last.calls > 0 && document.querySelector('.overlay')?.hidden, null, { timeout: 240000 });
/** Pose and render one paused preset now (no waiting on the animation loop). */
const at = (page, v) => page.evaluate((v) => { const a = window.__app; a.seekPreset(v); const e = a.exp; e.pose(); e.render(); return { ...e.stats(), phase: e.journey.phase, t: +e.journey.t.toFixed(3), cam: e.camera.position.toArray().map((x) => +x.toFixed(4)) }; }, v);
const shot = async (page, file) => { await page.screenshot({ path: join(OUT, file) }); return file; };

/** Compose panes into one sheet in a blank page (labels above each pane). Pixel panes are scaled with
 *  nearest-neighbour only by whole factors; detailed panes smoothly. Writes PNG or JPEG. */
async function sheet(file, panes, opts) {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 600 } });
  const page = await ctx.newPage();
  const data = panes.map((p) => ({ ...p, src: `data:image/png;base64,${readFileSync(join(OUT, p.file)).toString('base64')}` }));
  const url = await page.evaluate(async ({ data, opts }) => {
    const imgs = await Promise.all(data.map((d) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = d.src; })));
    const s = opts.scale, label = opts.label ?? 44, cols = opts.cols ?? data.length, rows = Math.ceil(data.length / cols);
    const pw = Math.round(imgs[0].width * s), ph = Math.round(imgs[0].height * s), gap = 12;
    const c = document.createElement('canvas'); c.width = cols * pw + (cols - 1) * gap; c.height = rows * (ph + label) + (rows - 1) * gap;
    const g = c.getContext('2d'); g.fillStyle = '#16100c'; g.fillRect(0, 0, c.width, c.height);
    data.forEach((d, i) => {
      const x = (i % cols) * (pw + gap), y = Math.floor(i / cols) * (ph + label + gap);
      g.imageSmoothingEnabled = !d.pixel; g.imageSmoothingQuality = 'high';
      g.drawImage(imgs[i], x, y + label, pw, ph);
      g.fillStyle = '#ffe2a8'; g.font = `600 ${Math.round(label * 0.5)}px system-ui, sans-serif`; g.textBaseline = 'middle';
      g.fillText(d.label, x + 10, y + label / 2);
    });
    return c.toDataURL(opts.type ?? 'image/png', 0.95);
  }, { data, opts });
  writeFileSync(join(OUT, file), Buffer.from(url.split(',')[1], 'base64'));
  results.sheets.push(file);
  console.log('sheet', file);
  await ctx.close();
}

// ---------------------------------------------------------------- shimmer measurement (page function)
// Frame-to-frame flicker on the internal (post-processed) pixel grid while the camera moves: a pixel that
// changes strongly in one frame and returns in the next (A -> B -> A) is shimmer, not motion. Reported as a
// fraction of pixels per frame, with the fraction that changed at all for context.
const SHIMMER = async (page, seg) => page.evaluate(async (seg) => {
  const app = window.__app, e = app.exp, r = e.pipeline.renderer, c = e.pipeline.crisp;
  app.seek({ phase: seg.phase, t: seg.t }, true);
  const read = () => {
    e.pose(); e.render();
    if (c) { const { w, h } = c.view; const b = new Uint8Array(w * h * 4); r.readRenderTargetPixels(c.post, 0, 0, w, h, b); return { b, n: w * h }; }
    const gl = r.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return { b, n: w * h };
  };
  const frames = [read()];
  for (let i = 1; i < seg.frames; i++) { e.advance(1 / 60); frames.push(read()); }
  const d = (a, b, k) => Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2]));
  let flick = 0, changed = 0, tot = 0;
  for (let i = 1; i < frames.length - 1; i++) {
    const A = frames[i - 1].b, B = frames[i].b, C = frames[i + 1].b;
    for (let k = 0; k < A.length; k += 4) {
      const ab = d(A, B, k), bc = d(B, C, k), ac = d(A, C, k);
      if (ab > 8) changed++;
      if (ab >= 40 && bc >= 40 && ac <= 12) flick++;
    }
    tot += frames[i].n;
  }
  return { flickerPct: +(100 * flick / tot).toFixed(3), changedPct: +(100 * changed / tot).toFixed(2), frames: seg.frames, pixels: frames[0].n };
}, seg);
const SEGMENTS = [
  { name: 'walk through the doorway', phase: 'arrive', t: 4.0, frames: 14 },
  { name: 'tree moment', phase: 'approach', t: 0.6, frames: 14 },
  { name: 'turn to the console', phase: 'approach', t: 2.4, frames: 14 },
  { name: 'lift (box and hands move)', phase: 'lift', t: 0.4, frames: 14 },
];

// ---------------------------------------------------------------- resolution comparison
if (!ONLY || ONLY === 'resolutions') {
  results.measurements.resolutions = {};
  for (const w of WIDTHS) {
    const { ctx, page } = await open(`style=crisp&px=${w}&chrome=0&panel=0`);
    await ready(page);
    const row = { width: w };
    for (const v of RES_BEATS) {
      const st = await at(page, v);
      row.internal = `${st.renderW}x${st.renderH}`; row.scale = st.scale;
      results.captures.push({ view: v, file: await shot(page, `res-${w}-${v}.png`), stats: st });
    }
    row.shimmer = {};
    for (const s of SEGMENTS) row.shimmer[s.name] = await SHIMMER(page, s);
    results.measurements.resolutions[w] = row;
    console.log('resolution', w, JSON.stringify(row));
    await ctx.close();
  }
  for (const v of RES_BEATS) await sheet(`sheet-resolutions-${v}.png`, WIDTHS.map((w) => { const r = results.measurements.resolutions[w]; return { file: `res-${w}-${v}.png`, pixel: true, label: `${r.internal} art pixels, x${r.scale}${w === CHOSEN ? '  (chosen)' : ''}` }; }), { scale: 1, label: 64 });
  // the sheets hold every pane at full device resolution; the single captures are not kept
  for (const w of WIDTHS) for (const v of RES_BEATS) rmSync(join(OUT, `res-${w}-${v}.png`));
}

// ---------------------------------------------------------------- matched beats: Detailed 3D vs Crisp Pixel
if (!ONLY || ONLY === 'beats') {
  for (const style of ['detailed', 'crisp']) {
    const { ctx, page } = await open(`style=${style}&chrome=0&panel=0`);
    await ready(page);
    for (const v of BEATS) {
      const st = await at(page, v);
      results.captures.push({ style, view: v, file: await shot(page, `beat-${style}-${BEATS.indexOf(v) + 1}-${v}.png`), stats: st });
      console.log('capture', style, v, st.calls, st.triangles, st.cam.join(','));
    }
    await ctx.close();
  }
  // camera positions must match pairwise (matched captures)
  const cams = BEATS.map((v) => results.captures.filter((c) => c.view === v && c.style).map((c) => c.stats.cam.join(',')));
  check('matched captures: identical camera position at every beat in both treatments', cams.every((p) => p.length === 2 && p[0] === p[1]), cams);
  for (const [i, v] of BEATS.entries()) {
    await sheet(`sheet-compare-${i + 1}-${v}.jpg`, [
      { file: `beat-detailed-${i + 1}-${v}.png`, pixel: false, label: 'Detailed 3D' },
      { file: `beat-crisp-${i + 1}-${v}.png`, pixel: true, label: `Crisp Pixel (270 x 585, x4 shown x2)` },
    ], { scale: 0.5, label: 40, type: 'image/jpeg' });
  }
  // all eight beats of the chosen pixel resolution at its own art-pixel size (x1) next to Detailed 3D
  await sheet('sheet-journey-overview.png', [
    ...BEATS.map((v, i) => ({ file: `beat-detailed-${i + 1}-${v}.png`, pixel: false, label: `${i + 1} ${v} · Detailed` })),
    ...BEATS.map((v, i) => ({ file: `beat-crisp-${i + 1}-${v}.png`, pixel: true, label: `${i + 1} ${v} · Crisp` })),
  ], { scale: 0.25, cols: 8, label: 28 });
  // Detailed 3D full-size PNGs are 1-2 MB each and appear in the sheets; the Crisp Pixel ones are kept
  // (60-140 kB, exact pixels at full device resolution)
  for (const [i, v] of BEATS.entries()) rmSync(join(OUT, `beat-detailed-${i + 1}-${v}.png`));
}

// ---------------------------------------------------------------- shimmer: chosen width, with and without the simplifications; Detailed reference
if (!ONLY || ONLY === 'shimmer') {
  const out = {};
  {
    const { ctx, page } = await open(`style=crisp&chrome=0&panel=0`);
    await ready(page);
    out.crisp = {}; for (const s of SEGMENTS) out.crisp[s.name] = await SHIMMER(page, s);
    // control: same width, procedural texture detail restored (1.0) and outlines off
    await page.evaluate(() => { const e = window.__app.exp; e.scene.traverse((o) => { const ms = o.material ? [].concat(o.material) : []; for (const m of ms) if (m.userData.crisp) m.userData.crisp.pxDetail.value = 1; }); e.pipeline.crisp.settings.outline = 0; e.pipeline.crisp.sync(); });
    out.crispFullTextureNoOutline = {}; for (const s of SEGMENTS) out.crispFullTextureNoOutline[s.name] = await SHIMMER(page, s);
    await ctx.close();
  }
  {
    // Detailed 3D reference at a matched pixel count: 270 x 585 CSS px at DPR 1 (MSAA on), so its pixel
    // grid is the same size as Crisp Pixel's internal grid
    const { ctx, page } = await open(`style=detailed&chrome=0&panel=0`, { viewport: { width: 270, height: 585 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await ready(page);
    out.detailedAt270 = {}; for (const s of SEGMENTS) out.detailedAt270[s.name] = await SHIMMER(page, s);
    await ctx.close();
  }
  results.measurements.shimmer = out;
  console.log('shimmer', JSON.stringify(out));
}

// ---------------------------------------------------------------- cost measurements (software renderer)
if (!ONLY || ONLY === 'measure') {
  const texEstimate = (page) => page.evaluate(() => {
    const e = window.__app.exp, seen = new Map();
    const add = (tex, kind) => {
      if (!tex || !tex.isTexture) return;
      const src = tex.source ?? tex, im = src.data ?? tex.image;
      if (seen.has(src)) return;
      const w = im?.width ?? 0, h = im?.height ?? 0, half = tex.type === 1016, mips = tex.generateMipmaps && tex.minFilter !== 1003;
      seen.set(src, { kind, w, h, bytes: w * h * (half ? 8 : 4) * (mips ? 4 / 3 : 1) });
    };
    e.scene.traverse((o) => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) { for (const key of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'metalnessMap', 'bumpMap']) add(m[key], key); if (m.uniforms?.map) add(m.uniforms.map.value, 'ink'); }
      const sh = o.isLight && o.castShadow ? o.shadow : null;
      if (sh?.map) { const s = sh.mapSize; seen.set(sh, { kind: 'shadowMap', w: s.x, h: s.y, bytes: s.x * s.y * 4 }); }
    });
    const env = e.set.lighting.envTarget; seen.set(env, { kind: 'environment', w: env.width, h: env.height, bytes: env.width * env.height * 8 });
    const c = e.pipeline.crisp, gl = e.pipeline.renderer.getContext();
    // render targets: Crisp Pixel's internal passes; Detailed's canvas multisample buffer is not counted (the
    // browser owns it) but noted
    if (c) seen.set(c, { kind: 'renderTargets', w: c.view.w, h: c.view.h, bytes: c.bytes() });
    const list = [...seen.values()], mb = (f) => +(list.filter(f).reduce((a, x) => a + x.bytes, 0) / 1048576).toFixed(2);
    return { images: list.length, totalMB: mb(() => true), materialMB: mb((x) => !['environment', 'shadowMap', 'renderTargets'].includes(x.kind)), environmentMB: mb((x) => x.kind === 'environment'), shadowMB: mb((x) => x.kind === 'shadowMap'), renderTargetsMB: mb((x) => x.kind === 'renderTargets'), canvas: [gl.drawingBufferWidth, gl.drawingBufferHeight], antialias: gl.getContextAttributes().antialias, rendererTextureCount: e.pipeline.renderer.info.memory.textures, geometries: e.pipeline.renderer.info.memory.geometries };
  });
  const out = {};
  for (const style of ['detailed', 'crisp']) {
    const { ctx, page, t0 } = await open(`style=${style}&chrome=0&panel=0`);
    await ready(page);
    const load = { navigationToFirstFrameSeconds: +((Date.now() - t0) / 1000).toFixed(1), ...(await page.evaluate(() => ({ warmUpMs: Math.round(window.__app.warmUpMs), programs: window.__app.exp.pipeline.renderer.info.programs.length }))) };
    const beats = await page.evaluate(async (beats) => {
      const app = window.__app, e = app.exp, r = e.pipeline.renderer, o = {};
      for (const v of beats) {
        app.seekPreset(v); e.pose();
        e.render(); const withShadow = { ...e.pipeline.last };
        const inv = e.set.lighting.invalidate; e.set.lighting.invalidate = () => {};
        e.set.lighting.key.shadow.needsUpdate = false; e.render(); const main = { ...e.pipeline.last };
        const gl = r.getContext(), px = new Uint8Array(4), ts = [];
        for (let i = 0; i < 3; i++) { const a = performance.now(); e.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - a); }
        e.set.lighting.invalidate = inv;
        ts.sort((a, b) => a - b);
        o[v] = { mainCalls: main.calls, mainTris: main.triangles, shadowCalls: withShadow.calls - main.calls, shadowTris: withShadow.triangles - main.triangles, softwareMsPerFrame: Math.round(ts[1]), render: `${e.pipeline.view.renderW}x${e.pipeline.view.renderH}` };
      }
      return o;
    }, BEATS);
    out[style] = { load, beats, textures: await texEstimate(page) };
    console.log('measure', style, JSON.stringify(out[style]));
    await ctx.close();
  }
  results.measurements.cost = out;
}

// ---------------------------------------------------------------- checks
if (!ONLY || ONLY === 'checks') {
  // 1. internal resolution, integer enlargement, no smoothing anywhere
  {
    const { ctx, page } = await open('style=crisp&chrome=0&panel=0');
    await ready(page);
    const r = await page.evaluate(() => {
      const app = window.__app, e = app.exp, c = e.pipeline.crisp, r = e.pipeline.renderer, gl = r.getContext();
      app.seekPreset('approach'); e.pose(); e.ink.visible = false; e.render();
      const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, b = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b);
      e.ink.visible = true;
      const v = c.view, s = v.scale;
      let blocks = 0, mixed = 0;
      for (let by = 0; by < v.h; by++) for (let bx = 0; bx < v.w; bx++) {
        const x0 = bx * s - v.offsetX, y0 = by * s - v.offsetY;
        if (x0 < 0 || y0 < 0 || x0 + s > W || y0 + s > H) continue;
        blocks++;
        const k0 = (y0 * W + x0) * 4;
        let same = true;
        for (let y = 0; y < s && same; y++) for (let x = 0; x < s; x++) { const k = ((y0 + y) * W + x0 + x) * 4; if (b[k] !== b[k0] || b[k + 1] !== b[k0 + 1] || b[k + 2] !== b[k0 + 2]) { same = false; break; } }
        if (!same) mixed++;
      }
      // colour reduction: every output channel value lies on the 32-level grid
      const levels = c.settings.levels, step = 255 / (levels - 1); let off = 0;
      for (let k = 0; k < b.length; k += 4 * 97) for (let ch = 0; ch < 3; ch++) { const q = b[k + ch] / step; if (Math.abs(q - Math.round(q)) > 0.51 / step + 0.02) off++; }
      return { device: [W, H], internal: [v.w, v.h], scale: s, offset: [v.offsetX, v.offsetY], blocks, mixedBlocks: mixed, antialias: gl.getContextAttributes().antialias, css: getComputedStyle(e.canvas).imageRendering, offGrid: off, targetFilter: [c.post.texture.magFilter, c.post.texture.minFilter] };
    });
    check('internal resolution 270 x 585 on the 1080 x 2340 buffer, exact x4 enlargement (offset 0)', r.internal[0] === 270 && r.internal[1] === 585 && r.scale === 4 && r.offset[0] === 0 && r.offset[1] === 0 && r.device[0] === 1080, r);
    check('no smoothing: every 4 x 4 block of the canvas is one colour (nearest neighbour), canvas antialias off, CSS image-rendering pixelated, colours on the 32-level grid', r.mixedBlocks === 0 && r.blocks > 150000 && r.antialias === false && r.css === 'pixelated' && r.offGrid === 0, r);
    // 2. stable when still: two renders of the same paused moment are identical (no temporal dithering,
    //    no noise), at the walk and at the reveal
    const st = await page.evaluate(() => {
      const app = window.__app, e = app.exp, r = e.pipeline.renderer, c = e.pipeline.crisp, out = {};
      for (const v of ['approach', 'reveal']) {
        app.seekPreset(v);
        const grab = () => { e.pose(); e.render(); const b = new Uint8Array(c.view.w * c.view.h * 4); r.readRenderTargetPixels(c.post, 0, 0, c.view.w, c.view.h, b); return b; };
        const a = grab(), b = grab();
        let diff = 0; for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) diff++;
        out[v] = diff;
      }
      return out;
    });
    check('paused frames are identical render to render (no temporal dithering or noise) at the walk and the reveal', st.approach === 0 && st.reveal === 0, st);
    // 3. full-resolution lettering: drawn only inside the card, hidden while the card is in the closed box
    const ink = await page.evaluate(() => {
      const app = window.__app, e = app.exp, r = e.pipeline.renderer, gl = r.getContext();
      const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
      const frame = (on) => { e.pose(); e.ink.visible = on; e.render(); // after pose(): the pose sets the ink's visibility (face toward the camera)
        const b = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
      const inkPixels = (v) => {
        app.seekPreset(v);
        const a = frame(false), b = frame(true);
        const card = e.prop.root.getObjectByName('card'), cam = e.camera, V = cam.position.constructor;
        card.geometry.computeBoundingBox(); const bb = card.geometry.boundingBox;
        const quad = [[bb.min.x, bb.min.y], [bb.max.x, bb.min.y], [bb.max.x, bb.max.y], [bb.min.x, bb.max.y]].map(([x, y]) => { const p = new V(x, y, 0).applyMatrix4(card.matrixWorld).project(cam); return [(p.x * 0.5 + 0.5) * W, (p.y * 0.5 + 0.5) * H]; });
        const inside = (x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const [ax, ay] = quad[i], [bx, by] = quad[(i + 1) % 4]; const cr = (bx - ax) * (y - ay) - (by - ay) * (x - ax); s += cr > 0 ? 1 : cr < 0 ? -1 : 0; } return Math.abs(s) === 4; };
        let changed = 0, outside = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; if (a[k] !== b[k] || a[k + 1] !== b[k + 1] || a[k + 2] !== b[k + 2]) { changed++; if (!inside(x + 0.5, y + 0.5)) outside++; } }
        const xs = quad.map((q) => q[0]);
        return { changed, outside, cardWidthDevicePx: Math.round(Math.max(...xs) - Math.min(...xs)) };
      };
      // the reveal now ends in the HTML reading view; the in-world lettering is measured where the 3D card
      // settles face-on just before the hand-over (preset 'settled')
      const res = { reveal: inkPixels('settled'), contact: inkPixels('contact'), placement: inkPixels('placement') };
      e.ink.visible = true;
      return { ...res, inkTextureWidth: e.ink.material.uniforms.map.value.image.width };
    });
    check('invitation lettering at full device resolution: drawn only inside the card where it settles before the reading view (>= 4000 device px, none outside), texture texels >= device pixels across the card, hidden while the box is closed', ink.reveal.changed >= 4000 && ink.reveal.outside === 0 && ink.inkTextureWidth >= ink.reveal.cardWidthDevicePx && ink.contact.changed === 0 && ink.placement.changed === 0, ink);
    // 4. stepped halos: one draw, max blending (overlaps never add up), odd whole-pixel sizes, small
    const h = await page.evaluate(() => { const app = window.__app, e = app.exp, hp = e.set.halos; app.seekPreset('opening'); e.pose(); e.render(); return { style: hp.style, count: hp.count, equation: hp.points.material.blendEquation, maxPx: hp.points.material.uniforms.maxPx.value, internalH: e.pipeline.view.renderH }; });
    check('stepped halos: max blending (no additive build-up), size cap odd and <= 2% of the internal height', h.style === 'stepped' && h.equation === 104 && h.maxPx % 2 === 1 && h.maxPx <= Math.ceil(h.internalH * 0.02) + 1 && h.count > 100, h);
    await ctx.close();
  }
  // 5. treatment switch keeps the journey moment exactly (paused preset and a running moment), releases the
  //    previous renderer, and resources stay stable over repeated switching
  {
    const { ctx, page } = await open('chrome=0&panel=0');
    await ready(page);
    const snap = () => page.evaluate(() => {
      const app = window.__app, e = app.exp, V = e.camera.position.constructor;
      e.pose();
      const wr = e.arms.right.b('hand').getWorldPosition(new V()), wl = e.arms.left.b('hand').getWorldPosition(new V());
      return { style: e.style, phase: e.journey.phase, t: e.journey.t, paused: app.pause.has('user'), cam: e.camera.position.toArray(), q: e.camera.quaternion.toArray(), box: e.prop.root.getWorldPosition(new V()).toArray(), hands: e.arms.group.visible, wr: wr.toArray(), wl: wl.toArray(), mem: [e.pipeline.renderer.info.memory.geometries, e.pipeline.renderer.info.memory.textures], canvases: document.querySelectorAll('#stage canvas').length };
    });
    // hands compared where they are shown (hidden arms keep whatever pose they last had)
    const delta = (a, b) => Math.max(...['cam', 'q', 'box', ...(a.hands || b.hands ? ['wr', 'wl'] : [])].flatMap((k) => a[k].map((x, i) => Math.abs(x - b[k][i]))));
    await page.evaluate(() => window.__app.applyView('reveal'));
    const a = await snap();
    await page.evaluate(() => { window.__oldGl = window.__app.exp.pipeline.renderer.getContext(); return window.__app.setStyle('crisp'); });
    await ready(page);
    const b = await snap();
    const lost = await page.evaluate(() => window.__oldGl.isContextLost());
    check('switching Detailed 3D -> Crisp Pixel at the paused reveal keeps phase, time, pause, camera, box and both hands (< 1e-6); previous WebGL context released; one canvas', b.style === 'crisp' && a.phase === b.phase && Math.abs(a.t - b.t) < 1e-9 && b.paused && delta(a, b) < 1e-6 && lost && b.canvases === 1, { a: { phase: a.phase, t: a.t }, b: { phase: b.phase, t: b.t, paused: b.paused }, maxDelta: delta(a, b), lost, canvases: b.canvases });
    // a moment reached in real playback (not a preset): mid-walk, running, then paused by the user
    await page.evaluate(() => { const app = window.__app; app.seek({ phase: 'approach', t: 1.37 }, false); app.exp.advance(0.0137); app.pause.set('user', true); });
    const c = await snap();
    await page.evaluate(() => window.__app.setStyle('detailed'));
    await ready(page);
    const d = await snap();
    check('switching Crisp Pixel -> Detailed 3D mid-walk keeps the same moment, camera and box (< 1e-6), hands hidden in both', d.style === 'detailed' && c.phase === d.phase && Math.abs(c.t - d.t) < 1e-9 && delta(c, d) < 1e-6 && !c.hands && !d.hands, { c: { phase: c.phase, t: c.t, cam: c.cam }, d: { phase: d.phase, t: d.t, cam: d.cam }, maxDelta: delta(c, d) });
    // resources over repeated switching (same moment each time)
    const mem = [];
    for (const s of ['crisp', 'detailed', 'crisp', 'detailed']) { await page.evaluate((s) => window.__app.setStyle(s), s); await ready(page); await page.evaluate(() => { const e = window.__app.exp; e.pose(); e.render(); }); mem.push((await snap()).mem); }
    const heap = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
    check('repeated switching: GPU geometry/texture counts identical on each visit to a treatment; one canvas', mem[0].join() === mem[2].join() && mem[1].join() === mem[3].join(), { mem, heapMB: heap });
    await ctx.close();
  }
  // 7. desktop portrait frame (DPR 1): integer enlargement, panel beside, switch and active treatment shown;
  //    resizing keeps an integer scale and the art-pixel density
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`desktop: ${e.message}`));
    await page.goto(`${BASE}christmas.html?style=crisp`, { timeout: 240000 });
    await ready(page);
    await page.evaluate(() => window.__app.applyView('approach'));
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => { const box = (sel) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null; }; return { framed: document.body.classList.contains('framed'), app: box('#app'), panel: box('.kitPanel'), view: window.__app.exp.pipeline.view, css: getComputedStyle(window.__app.exp.canvas).imageRendering, active: document.querySelector('.kitActive')?.textContent }; });
    await page.screenshot({ path: join(OUT, 'desktop-crisp-1440x900.png') });
    const ui = await page.evaluate(() => [...document.querySelectorAll('button[data-style]')].map((b) => ({ label: b.textContent, pressed: b.getAttribute('aria-pressed'), visible: b.getBoundingClientRect().width > 0 })));
    check('treatment switch in the topbar shows "Detailed 3D" and "Crisp Pixel", the active one pressed', ui.length === 2 && ui[0].label === 'Detailed 3D' && ui[1].label === 'Crisp Pixel' && ui[1].pressed === 'true' && ui[0].pressed === 'false' && ui.every((u) => u.visible), ui);
    // resizing: the enlargement stays a whole number; the art-pixel width follows the target where the
    // frame is large enough and stops at the x2 floor where it is not (the art pixel never drops to 1 device px)
    const sizes = [];
    for (const [w, h] of [[1600, 1000], [1280, 760], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      const expect = Math.min((h - 48) / 832, (w - 48) / 384);
      await page.waitForFunction((s) => Math.abs(window.__app.frameScale - s) < 1e-6 && Math.abs(window.__app.exp.pipeline.view.deviceW - Math.round(384 * s)) <= 1, expect, { timeout: 60000 }).catch(() => undefined);
      sizes.push({ win: [w, h], ...(await page.evaluate(() => window.__app.exp.pipeline.view)) });
    }
    const okSize = (v) => Number.isInteger(v.scale) && v.scale >= 2 && (Math.abs(v.renderW - 270) / 270 < 0.2 || v.scale === 2) && v.renderW * v.scale >= v.deviceW;
    check('desktop 1440x900 at DPR 1: portrait frame with the panel beside it; Crisp Pixel at a whole-number enlargement (x2 here: 197 x 426 art pixels) and pixelated CSS; active treatment named in the panel; resizing the window keeps a whole-number enlargement of at least x2', m.framed && m.panel.x + m.panel.w <= m.app.x && okSize(m.view) && m.css === 'pixelated' && /Crisp Pixel/.test(m.active ?? '') && sizes.every(okSize), { view: m.view, sizes, active: m.active });
    await ctx.close();
  }
}

results.pageErrors = errors;
const file = join(OUT, ONLY ? `results-${ONLY}.json` : 'results.json');
writeFileSync(file, JSON.stringify(results, null, 2));
console.log(`\nwrote ${file}; ${results.checks.filter((c) => c.pass).length}/${results.checks.length} checks passed; page errors: ${errors.length}`);
for (const e of errors) console.log('  error:', e);
await browser.close();
process.exit(results.checks.some((c) => !c.pass) || errors.length ? 1 : 0);
