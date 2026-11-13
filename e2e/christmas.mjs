// Christmas camera/reveal demonstration: beat captures, measurements and checks (headless Chromium via
// playwright-core, software WebGL).
//
//   npm run build:review && npm run preview -- --outDir dist-review   (serves http://127.0.0.1:4173/)
//   node e2e/christmas.mjs [outDir]          (default docs/reviews/christmas-kit/journey)
// Env: BASE (default http://127.0.0.1:4173/), ONLY=captures|measure|checks, EXTRA=style=crisp (Crisp Pixel), DPR (default 2.8125: the S24
// Ultra emulation of earlier stages; 2 for quicker iteration).
// GPU = SwiftShader (software): timings compare runs on this machine only and say nothing about a phone.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[2] ?? 'docs/reviews/christmas-kit/journey';
const ONLY = process.env.ONLY ?? '';
// EXTRA: query added to every page (EXTRA=style=crisp runs every check on the Crisp Pixel treatment)
const EXTRA = process.env.EXTRA ? `&${process.env.EXTRA}` : '';
const DEVICE = { viewport: { width: 384, height: 832 }, deviceScaleFactor: Number(process.env.DPR ?? 2.8125), isMobile: true, hasTouch: true };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
const BEATS = ['opening', 'arrival', 'approach', 'contact', 'lift', 'reveal', 'placement', 'closing'];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const results = { date: new Date().toISOString(), base: BASE, device: DEVICE, browser: browser.version(), args: ARGS, captures: [], measurements: {}, checks: [] };
const errors = [];
const check = (name, pass, detail) => { results.checks.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}  ${JSON.stringify(detail).slice(0, 600)}`); };

async function open(query, ctxOpts = DEVICE, init) {
  const ctx = await browser.newContext(ctxOpts);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${query}: console ${m.text()}`); });
  const t0 = Date.now();
  await page.goto(`${BASE}christmas.html?${query}${EXTRA}`, { timeout: 240000 });
  return { ctx, page, t0 };
}
const ready = (page) => page.waitForFunction(() => window.__app?.exp && window.__app.exp.pipeline.last.calls > 0 && document.querySelector('.overlay')?.hidden, null, { timeout: 240000 });

// ---------------------------------------------------------------- beat captures (paused presets)
if (!ONLY || ONLY === 'captures') {
  const { ctx, page } = await open('chrome=0&panel=0');
  await ready(page);
  for (const v of BEATS) {
    await page.evaluate((v) => window.__app.applyView(v), v);
    await page.waitForTimeout(700);
    const st = await page.evaluate(() => { const e = window.__app.exp; return { ...e.stats(), phase: e.journey.phase, t: +e.journey.t.toFixed(3), cam: e.camera.position.toArray().map((x) => +x.toFixed(3)) }; });
    const file = `beat-${BEATS.indexOf(v) + 1}-${v}.jpg`;
    await page.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 86 });
    results.captures.push({ view: v, file, stats: st });
    console.log('capture', file, st.phase, st.t, st.calls, st.triangles);
  }
  await ctx.close();
}

// ---------------------------------------------------------------- measurements (software renderer)
if (!ONLY || ONLY === 'measure') {
  const { ctx, page, t0 } = await open('chrome=0&panel=0');
  await ready(page);
  const loadSeconds = +((Date.now() - t0) / 1000).toFixed(1);
  results.measurements.load = { navigationToFirstFrameSeconds: loadSeconds, ...(await page.evaluate(() => ({ warmUpMs: Math.round(window.__app.warmUpMs), programs: window.__app.exp.pipeline.renderer.info.programs.length, resources: performance.getEntriesByType('resource').filter((r) => r.encodedBodySize > 20000).map((r) => ({ name: r.name.split('/').slice(-1)[0], kB: Math.round(r.encodedBodySize / 1024) })) }))) };
  // per beat: main pass and (where the box/hands move) the per-frame key shadow, separated
  results.measurements.beats = await page.evaluate(async (beats) => {
    const app = window.__app, e = app.exp, r = e.pipeline.renderer, out = {};
    for (const v of beats) {
      app.seekPreset(v); e.pose();
      e.render(); const withShadow = { ...e.pipeline.last };
      const inv = e.set.lighting.invalidate; e.set.lighting.invalidate = () => {}; // same frame without the shadow pass
      e.set.lighting.key.shadow.needsUpdate = false; e.render(); const main = { ...e.pipeline.last }; e.set.lighting.invalidate = inv;
      const gl = r.getContext(), px = new Uint8Array(4), ts = [];
      for (let i = 0; i < 3; i++) { const a = performance.now(); e.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - a); }
      ts.sort((a, b) => a - b);
      out[v] = { phase: e.journey.phase, mainCalls: main.calls, mainTris: main.triangles, shadowCalls: withShadow.calls - main.calls, shadowTris: withShadow.triangles - main.triangles, softwareMsPerFrame: Math.round(ts[1]) };
    }
    return out;
  }, BEATS);
  for (const [k, v] of Object.entries(results.measurements.beats)) console.log('beat', k, JSON.stringify(v));
  // estimated GPU texture memory (same method as e2e/kit-compare.mjs)
  results.measurements.textures = await page.evaluate(() => {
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
      for (const m of ms) for (const key of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'metalnessMap', 'bumpMap']) add(m[key], key);
      const sh = o.isLight && o.castShadow ? o.shadow : null;
      if (sh?.map) { const s = sh.mapSize; seen.set(sh, { kind: 'shadowMap', w: s.x, h: s.y, bytes: s.x * s.y * 4 }); }
    });
    const env = e.set.lighting.envTarget; seen.set(env, { kind: 'environment', w: env.width, h: env.height, bytes: env.width * env.height * 8 });
    const list = [...seen.values()], mb = (f) => +(list.filter(f).reduce((a, x) => a + x.bytes, 0) / 1048576).toFixed(1);
    return { images: list.length, totalMB: mb(() => true), materialMB: mb((x) => !['environment', 'shadowMap'].includes(x.kind)), environmentMB: mb((x) => x.kind === 'environment'), shadowMB: mb((x) => x.kind === 'shadowMap'), rendererTextureCount: e.pipeline.renderer.info.memory.textures, geometries: e.pipeline.renderer.info.memory.geometries };
  });
  console.log('textures', JSON.stringify(results.measurements.textures));
  // (a real-time run is not measured here: the software renderer draws ~0.5 frames per second, so it says
  //  nothing useful; e2e/record.mjs renders the journey frame by frame at exact normal speed instead)
  await ctx.close();
}

// ---------------------------------------------------------------- behaviour checks
if (!ONLY || ONLY === 'checks') {
  // 1. camera clearance along the whole route: the camera never comes within 0.2 m of any placed
  //    component (bounds recorded before batching; greenery frames by part), the door leaf at its live
  //    swing, or a wall piece; the near plane (0.02 m) is far inside that margin
  {
    const { ctx, page } = await open('chrome=0&panel=0');
    await ready(page);
    const r = await page.evaluate(() => {
      const app = window.__app, e = app.exp, v = e.set.vignette, Box3 = window.__THREE.Box3;
      const boxes = [];
      // the door wreath rides on the leaf: measured live with it (its recorded bounds are the closed door's)
      const skip = new Set(['floor', 'hall-floor', 'ceiling', 'hall-ceiling', 'wall-left', 'wall-back', 'wall-right', 'hall-wall-a', 'hall-wall-b', 'doorway', 'night-view', 'wreath']);
      for (const p of v.placed) {
        if (skip.has(p.id)) continue;
        if (p.parts) p.parts.forEach((b, i) => boxes.push({ id: `${p.id}#${i}`, b }));
        else boxes.push({ id: p.id, b: p.bounds });
      }
      // the shell: wall pieces, door linings and architraves (unbatched boxes); panels and cornices come
      // per part from the room's recorded bounds above
      e.scene.updateMatrixWorld(true);
      e.scene.traverse((o) => { if (o.isMesh && ['wallPiece', 'architrave', 'architraveHead', 'lining', 'liningHead'].includes(o.name)) boxes.push({ id: o.name, b: new Box3().setFromObject(o) }); });
      const leaf = v.door.group.getObjectByName('doorLeaf');
      const dist = (b, p) => { const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x), dy = Math.max(b.min.y - p.y, 0, p.y - b.max.y), dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z); return Math.hypot(dx, dy, dz); };
      app.replay(); e.pose();
      let min = Infinity, at = '', minDoor = Infinity, atDoor = '', samples = 0;
      const step = (label) => {
        e.pose(); e.scene.updateMatrixWorld(true); const p = e.camera.position; samples++;
        for (const x of boxes) { const d = dist(x.b, p); if (d < min) { min = d; at = `${x.id} @ ${label}`; } }
        const lb = new Box3().setFromObject(leaf); const d = dist(lb, p); if (d < minDoor) { minDoor = d; atDoor = label; }
      };
      step('intro');
      e.tap();
      for (let i = 0; i < 4000 && e.journey.phase !== 'handsIn'; i++) { e.advance(1 / 30); step(`${e.journey.phase} ${e.journey.t.toFixed(2)}`); }
      // closing move (placement lean -> closing view)
      app.seek({ phase: 'withdraw', t: 0 }, true);
      for (let i = 0; i < 400 && e.journey.phase !== 'done'; i++) { e.advance(1 / 30); step(`${e.journey.phase} ${e.journey.t.toFixed(2)}`); }
      return { minClearance: +min.toFixed(3), at, minDoorClearance: +minDoor.toFixed(3), atDoor, near: e.camera.near, boxes: boxes.length, samples };
    });
    check('camera route (entrance -> console, and the closing move) keeps >= 0.2 m from every component, wall piece and the swinging door; near plane 0.02 m', r.minClearance >= 0.2 && r.minDoorClearance >= 0.2 && r.near <= 0.02 && r.boxes > 40, r);
    // 2. box rest: the journey's box rests exactly on the room's runner anchor; the door is closed at the
    //    opening and open before the camera reaches the doorway
    const d = await page.evaluate(() => {
      const app = window.__app, e = app.exp, v = e.set.vignette;
      const rest = e.prop.staging.rest.pos, anchor = v.boxRest;
      const hinge = v.door.group.getObjectByName('doorHinge');
      app.replay(); e.pose(); const closed = +(-hinge.rotation.y * 180 / Math.PI).toFixed(1);
      // first moment the camera crosses the wall's hall face (x = -1.84)
      e.tap(); let atCross = null;
      for (let i = 0; i < 4000 && e.journey.phase !== 'handsIn'; i++) { e.advance(1 / 60); e.pose(); if (e.camera.position.x > -1.84 - 0.25 && atCross === null) atCross = { angle: +(-hinge.rotation.y * 180 / Math.PI).toFixed(1), phase: e.journey.phase, t: +e.journey.t.toFixed(2) }; }
      return { restDelta: rest.distanceTo(anchor), support: (() => { e.pose(); return e.measureSupport(); })(), closed, atCross };
    });
    check('the box rests on the runner anchor (exact), door closed at the opening and fully open (90 deg) before the camera is within 0.25 m of the doorway', d.restDelta < 1e-6 && Math.abs(d.support.gap) < 0.001 && d.support.onTable && d.closed === 0 && d.atCross && d.atCross.angle === 90, d);
    await ctx.close();
  }
  // 3. interaction continuity on the console: one box instance, world transform preserved at both
  //    ownership changes, resting on the runner before the hands let go, contact clean while holding
  {
    const { ctx, page } = await open('chrome=0&panel=0');
    await ready(page);
    const r = await page.evaluate(() => {
      const app = window.__app, e = app.exp, dur = (ph) => e.journey.durations[ph] ?? { grip: 0.6, place: 1.4, release: 0.6, lift: 1.5, reveal: 1.8, carry: 0.6 }[ph];
      const id = e.prop.root.uuid, mat = () => e.prop.root.matrixWorld.elements.slice(), diff = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
      const out = {};
      app.seek({ phase: 'grip', t: dur('grip') - 0.0004 }, true); e.pose(); const a = mat(), ownerA = e.journey.owner;
      e.advance(0.001); e.pose(); out.attach = { ownerBefore: ownerA, ownerAfter: e.journey.owner, maxDelta: diff(a, mat()), parent: e.prop.root.parent.name };
      app.seek({ phase: 'place', t: dur('place') - 0.02 }, true); e.pose(); const c = mat();
      e.advance(0.03); e.pose(); out.detach = { ownerAfter: e.journey.owner, maxDelta: diff(c, mat()), parent: e.prop.root.parent.name, support: e.lastPlacement };
      out.sameInstance = e.prop.root.uuid === id;
      let maxPen = -1, maxReach = 0;
      for (const phase of ['grip', 'lift', 'reveal', 'awaitPlace', 'carry', 'place']) for (let k = 0; k <= 4; k++) {
        app.seek({ phase, t: ((phase === 'awaitPlace' ? 1 : dur(phase)) * k) / 4 * 0.999 }, true); e.pose();
        const s = e.stats(); if (phase !== 'grip' || k === 4) maxPen = Math.max(maxPen, s.penR, s.penL); maxReach = Math.max(maxReach, s.reachR, s.reachL);
      }
      out.maxPenetrationMm = maxPen; out.maxReach = maxReach;
      return out;
    });
    check('console: one box instance; world transform preserved at the table->hands transfer', r.sameInstance && r.attach.ownerBefore === 'table' && r.attach.ownerAfter === 'hands' && r.attach.parent === 'carrier' && r.attach.maxDelta < 1e-4, r.attach);
    check('console: box resting on the runner (gap < 1 mm, on the console, upright) at the hands->table transfer', r.detach.ownerAfter === 'table' && r.detach.parent === 'tableAnchor' && Math.abs(r.detach.support.gap) < 0.001 && r.detach.support.onTable && r.detach.support.tilt < 1, r.detach);
    check('console: hand contact while holding < 2 mm; reach <= 1', r.maxPenetrationMm < 2 && r.maxReach <= 1, r);
    // 4. hand motion continuity and arm framing at every action beat
    const m = await page.evaluate(() => {
      const app = window.__app, e = app.exp, dt = 1 / 120;
      app.seek({ phase: 'awaitPickup', t: 0.5 }, true); e.pose();
      const V = () => new e.camera.position.constructor(), Q = () => new e.camera.quaternion.constructor();
      const snap = () => { const o = {}; for (const [k, a] of [['R', e.arms.right], ['L', e.arms.left]]) o[k] = { up: a.b('upperarm').getWorldQuaternion(Q()), w: a.b('hand').getWorldPosition(V()), pen: a.lastPenetration }; o.box = e.prop.root.getWorldPosition(V()); return o; };
      const ang = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 180 / Math.PI;
      const inFrame = () => [e.arms.right, e.arms.left].some((a) => ['hand', 'middle.03', 'index.03', 'thumb.03'].some((b) => { const p = a.b(b).getWorldPosition(V()).project(e.camera); return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z < 1; }));
      let prev = snap(), maxBone = 0, maxWrist = 0, maxBox = 0, maxPenFree = -1, lastVisibleIn = null;
      e.tap();
      for (let i = 0; i < 3000 && e.journey.phase !== 'done'; i++) {
        if (e.journey.phase === 'awaitPlace' && e.journey.t > 0.5) e.tap();
        e.advance(dt); e.pose();
        if (!e.arms.group.visible) continue;
        const s = snap(), ph = e.journey.phase;
        for (const k of ['R', 'L']) { maxBone = Math.max(maxBone, ang(prev[k].up, s[k].up)); maxWrist = Math.max(maxWrist, prev[k].w.distanceTo(s[k].w) * 1000); if (!['grip', 'lift', 'reveal', 'awaitPlace', 'carry', 'place', 'release'].includes(ph)) maxPenFree = Math.max(maxPenFree, s[k].pen * 1000); }
        maxBox = Math.max(maxBox, prev.box.distanceTo(s.box) * 1000);
        if (ph === 'withdraw') lastVisibleIn = inFrame();
        prev = s;
      }
      app.seek({ phase: 'approach', t: e.journey.durations.approach - 1e-4 }, true); e.advance(2e-4); e.pose();
      const firstVisibleIn = e.arms.group.visible ? inFrame() : null;
      const rows = [], D = { handsIn: 0.9, reach: 1.1, lift: 1.5, carry: 0.6 };
      const beats = [['awaitPickup', null, 0.5], ['reach', 0.5], ['contact'], ['lift', 0.5], ['reveal'], ['carry', 0.5], ['placement'], ['release', 0.5], ['handsIn', 0.5]];
      for (const [ph, k, t] of beats) {
        if (k === undefined) app.seekPreset(ph); else app.seek({ phase: ph, t: t ?? k * (e.journey.durations[ph] ?? D[ph] ?? 0.6) }, true);
        e.pose();
        const f = e.armFraming(); if (!f) { rows.push({ beat: ph, hidden: true }); continue; }
        const pc = (p) => (p.total ? Math.round((1000 * p.visible) / p.total) / 10 : 0);
        const sides = ['R', 'L'].filter((x) => pc(f[x].hand) > 20);
        rows.push({ beat: ph, upper: Math.max(pc(f.R.upper), pc(f.L.upper)), foreMin: sides.length ? Math.min(...sides.map((x) => pc(f[x].fore))) : null });
      }
      return { maxBoneDegPerStep: +maxBone.toFixed(2), maxWristMmPerStep: +maxWrist.toFixed(2), maxBoxMmPerStep: +maxBox.toFixed(2), maxPenetrationFreeMm: +maxPenFree.toFixed(2), firstVisibleIn, lastVisibleIn, rows };
    });
    check('console: hand motion continuous from pickup to withdraw; hands clear of the console and box outside the grip', m.maxBoneDegPerStep < 3 && m.maxWristMmPerStep < 15 && m.maxBoxMmPerStep < 5 && m.maxPenetrationFreeMm <= 0.5, m);
    check('console: hands enter and leave outside the frame (no pop-in)', m.firstVisibleIn === false && m.lastVisibleIn === false, { first: m.firstVisibleIn, last: m.lastVisibleIn });
    const upperMax = Math.max(...m.rows.map((x) => x.upper ?? 0)), foreMin = Math.min(...m.rows.filter((x) => x.foreMin != null && x.beat !== 'handsIn').map((x) => x.foreMin));
    check('console: arm framing at every beat: upper arm/shoulder <= 1% of its mesh in frame; forearm >= 25% while its hand is in view', upperMax <= 1 && foreMin >= 25, { upperMax, foreMin, rows: m.rows });
    // 5. reveal readability: card inside the frame, large enough, unobstructed (rays from the camera to a
    //    5 x 4 grid on the card hit the card first: no lid, finger, decoration or interface), camera still
    const rv = await page.evaluate(() => {
      const app = window.__app, e = app.exp;
      app.seekPreset('reveal'); e.pose(); e.render();
      const card = e.prop.root.getObjectByName('card'), cam = e.camera, V = cam.position.constructor;
      card.geometry.computeBoundingBox();
      const bb = card.geometry.boundingBox, pts = [];
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) pts.push(new V(bb.min.x + (bb.max.x - bb.min.x) * (0.1 + 0.8 * i / 4), bb.min.y + (bb.max.y - bb.min.y) * (0.12 + 0.76 * j / 3), 0).applyMatrix4(card.matrixWorld));
      const corners = [[bb.min.x, bb.min.y], [bb.max.x, bb.min.y], [bb.min.x, bb.max.y], [bb.max.x, bb.max.y]].map(([x, y]) => new V(x, y, 0).applyMatrix4(card.matrixWorld).project(cam));
      const xs = corners.map((c) => c.x), ys = corners.map((c) => c.y);
      const w = innerWidth, h = innerHeight;
      const rect = { x0: (Math.min(...xs) * 0.5 + 0.5) * w, x1: (Math.max(...xs) * 0.5 + 0.5) * w, y0: (-Math.max(...ys) * 0.5 + 0.5) * h, y1: (-Math.min(...ys) * 0.5 + 0.5) * h };
      return { rect, pts: pts.map((p) => p.toArray()), camA: cam.position.toArray() };
    });
    // raycast in the page with three's Raycaster (exposed by the development route; skinned hands raycast
    // with their current bone pose)
    const occl = await page.evaluate(async (pts) => {
      const app = window.__app, e = app.exp, cam = e.camera, V = cam.position.constructor;
      const rc = new window.__THREE.Raycaster(); rc.near = 0.02;
      e.scene.updateMatrixWorld(true);
      const blockers = {};
      let ok = 0;
      for (const a of pts) {
        const p = new V(...a), dir = p.clone().sub(cam.position).normalize();
        rc.set(cam.position, dir); rc.far = cam.position.distanceTo(p) + 0.003;
        const hits = rc.intersectObject(e.scene, true).filter((h) => h.object.visible && h.object.name !== 'halos');
        const first = hits[0]?.object;
        if (first && first.name === 'card') ok++; else { const n = first?.name || first?.type || 'none'; blockers[n] = (blockers[n] ?? 0) + 1; }
      }
      return { ok, total: pts.length, blockers };
    }, rv.pts);
    const still = await page.evaluate(() => { const app = window.__app, e = app.exp; const at = (t) => { app.seek({ phase: 'awaitPlace', t }, true); e.pose(); return e.camera.position.toArray().map((x) => +x.toFixed(6)); }; return [at(0.3), at(2.0), at(6.0)]; });
    const cssH = rv.rect.y1 - rv.rect.y0, cssW = rv.rect.x1 - rv.rect.x0;
    check('reveal: card fully in frame and at least 40% of the frame width; every sampled point of the card is unobstructed (no lid, finger, decoration or interface); camera still while reading', rv.rect.x0 > 0 && rv.rect.x1 < 384 && rv.rect.y0 > 0 && rv.rect.y1 < 832 && cssW >= 0.4 * 384 && occl.ok === occl.total && JSON.stringify(still[0]) === JSON.stringify(still[1]) && JSON.stringify(still[1]) === JSON.stringify(still[2]), { rect: rv.rect, cssW: +cssW.toFixed(0), cssH: +cssH.toFixed(0), occl, still });
    await ctx.close();
  }
  // 6. tap gating: repeated taps never skip or duplicate an action; taps during the arrival are ignored
  {
    const { ctx, page } = await open('panel=0');
    await ready(page);
    const box = await page.locator('#stage').boundingBox();
    const tap = async (n) => { for (let i = 0; i < n; i++) await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.45, { delay: 10 }); };
    await tap(6);
    const a = await page.evaluate(() => ({ phase: window.__app.exp.journey.phase, ...window.__app.exp.journey.counts }));
    await page.evaluate(() => window.__app.seek({ phase: 'awaitPickup', t: 0.2 }, false));
    await tap(8);
    await page.waitForFunction(() => window.__app.exp.journey.phase === 'awaitPlace', null, { timeout: 240000 }).catch(() => undefined);
    await tap(8);
    await page.waitForFunction(() => window.__app.exp.journey.phase === 'done', null, { timeout: 240000 }).catch(() => undefined);
    const b = await page.evaluate(() => ({ phase: window.__app.exp.journey.phase, ...window.__app.exp.journey.counts }));
    check('6 rapid taps at the opening start the arrival exactly once; 8 at each beat give one pickup, one reveal, one placement', a.phase === 'arrive' && a.starts === 1 && a.ignoredTaps >= 5 && b.phase === 'done' && b.pickups === 1 && b.reveals === 1 && b.places === 1, { a, b });
    // 7. replay: door closed, camera at the entrance, box on the runner, hands hidden, Replay offered at the end
    const prompt = await page.evaluate(() => document.querySelector('.prompt')?.textContent);
    await page.click('.prompt');
    // the next rendered frame poses the replayed state (software frames take ~1 s here)
    await page.waitForFunction(() => window.__app.exp.camera.position.x < -4, null, { timeout: 60000 }).catch(() => undefined);
    const rp = await page.evaluate(() => { const e = window.__app.exp, V = e.camera.position.constructor; const p = e.prop.root.getWorldPosition(new V()); const hinge = e.set.vignette.door.group.getObjectByName('doorHinge'); return { phase: e.journey.phase, owner: e.journey.owner, parent: e.prop.root.parent.name, lid: e.prop.lid.rotation.x, hands: e.arms.group.visible, door: hinge.rotation.y, box: p.toArray().map((x) => +x.toFixed(4)), camX: +e.camera.position.x.toFixed(2), gap: +(e.measureSupport().gap * 1000).toFixed(2) }; });
    check('closing offers Replay; replay returns to the entrance: door closed, box on the runner with the lid shut, hands hidden', prompt === 'Replay' && rp.phase === 'intro' && rp.owner === 'table' && rp.parent === 'tableAnchor' && rp.lid === 0 && !rp.hands && rp.door === 0 && Math.abs(rp.gap) < 1 && rp.camX < -4, { prompt, rp });
    await ctx.close();
  }
  // 8. pause/resume, hidden tab, audio
  {
    const { ctx, page } = await open('panel=0');
    await ready(page);
    await page.click('.prompt'); // the start tap: audio starts from this gesture
    await page.waitForFunction(() => window.__app.audio.state === 'running', null, { timeout: 30000 }).catch(() => undefined);
    const au = await page.evaluate(() => ({ state: window.__app.audio.state, track: window.__app.audio.trackId, phase: window.__app.exp.journey.phase }));
    await page.click('.controls button:nth-child(1)'); // pause
    const t1 = await page.evaluate(() => window.__app.exp.journey.t);
    await page.waitForTimeout(1200);
    const t2 = await page.evaluate(() => ({ t: window.__app.exp.journey.t, audio: window.__app.audio.state }));
    await page.click('.controls button:nth-child(1)'); // resume
    // software frames at DPR 2.8 take over a second here: wait for the next advanced frame (up to 60 s)
    await page.waitForFunction((t) => window.__app.exp.journey.t > t, t2.t, { timeout: 60000 }).catch(() => undefined);
    const t3 = await page.evaluate(() => window.__app.exp.journey.t);
    check('audio starts from the start tap; pause freezes the journey and suspends audio; resume continues', au.state === 'running' && au.phase === 'arrive' && t1 === t2.t && t2.audio === 'suspended' && t3 > t2.t, { au, t1, t2, t3 });
    const setVis = (v) => page.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await setVis('hidden');
    const h1 = await page.evaluate(() => ({ paused: window.__app.pause.paused, reasons: window.__app.pause.list(), t: window.__app.exp.journey.t }));
    await page.waitForTimeout(800);
    const h2 = await page.evaluate(() => window.__app.exp.journey.t);
    await setVis('visible');
    await page.waitForFunction((t) => window.__app.exp.journey.t > t, h2, { timeout: 60000 }).catch(() => undefined);
    const h3 = await page.evaluate(() => ({ paused: window.__app.pause.paused, t: window.__app.exp.journey.t }));
    await page.click('.controls button:nth-child(2)');
    const muted = await page.evaluate(() => window.__app.audio.muted);
    check('hidden tab pauses and visible resumes; mute toggles', h1.paused && h1.reasons.includes('hidden') && h2 === h1.t && !h3.paused && h3.t > h2 && muted === true, { h1, h2, h3, muted });
    await ctx.close();
  }
  // 9. reduced motion: held shots joined by fades instead of travel (the door still opens)
  {
    const ctx = await browser.newContext({ ...DEVICE, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${BASE}christmas.html?chrome=0&panel=0${EXTRA}`, { timeout: 240000 });
    await ready(page);
    const r = await page.evaluate(() => {
      const app = window.__app, e = app.exp;
      const at = (phase, t) => { app.seek({ phase, t }, true); const i = e.pose(); return { x: +e.camera.position.x.toFixed(4), z: +e.camera.position.z.toFixed(4), fade: +i.fade.toFixed(3) }; };
      const hinge = e.set.vignette.door.group.getObjectByName('doorHinge');
      const a = at('arrive', 0.5), b = at('arrive', 2.5); const doorB = hinge.rotation.y;
      // the cut points of the three held shots, by scanning for the fade peaks
      let peaks = 0, prev = 0, rising = false, moves = 0, last = null;
      for (let t = 0; t < 9.6; t += 0.05) { const ph = t < 6.2 ? 'arrive' : 'approach', s = at(ph, ph === 'arrive' ? t : t - 6.2); if (s.fade > prev) rising = true; else if (rising && s.fade < prev) { if (prev > 0.9) peaks++; rising = false; } prev = s.fade; if (last && (s.x !== last.x || s.z !== last.z)) moves++; last = s; }
      return { reduced: e.reduced, a, b, doorOpen: Math.abs(doorB) > 1.5, peaks, cameraChanges: moves };
    });
    check('reduced motion: the camera holds shots (two cuts, each through a fade) instead of travelling; the door still opens', r.reduced && r.a.x === r.b.x && r.a.z === r.b.z && r.doorOpen && r.peaks === 2 && r.cameraChanges === 2, r);
    await ctx.close();
  }
  // 10. no WebGL: error plus accessible route to the invitation details; asset failure recovers
  {
    const { ctx, page } = await open('panel=0', DEVICE, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/.test(type) ? null : g.call(this, type, ...a); }; });
    await page.waitForSelector('.overlay[role=alert]:not([hidden])', { timeout: 60000 });
    const kind = await page.getAttribute('.overlay[role=alert]', 'data-kind');
    await page.click('.overlay[role=alert] .show');
    const shown = await page.evaluate(() => { const d = document.querySelector('.details'); return { hidden: d.hidden, text: d.textContent.includes('Asha') }; });
    check('no WebGL: error shown and the invitation details remain reachable', kind === 'webgl' && !shown.hidden && shown.text, { kind, shown });
    await ctx.close();
    const ctx2 = await browser.newContext(DEVICE);
    let block = true;
    await ctx2.route('**/bloo-arms-v1.glb', (route) => (block ? route.abort() : route.continue()));
    const p2 = await ctx2.newPage();
    p2.on('pageerror', (e) => errors.push(`asset: ${e.message}`));
    await p2.goto(`${BASE}christmas.html?panel=0${EXTRA}`, { timeout: 240000 });
    await p2.waitForSelector('.overlay[role=alert]:not([hidden])', { timeout: 60000 });
    const msg = await p2.textContent('.overlay[role=alert] .msg');
    block = false;
    await p2.click('.overlay[role=alert] .retry');
    await ready(p2);
    const ok = await p2.evaluate(() => !!window.__app.exp?.set && document.querySelectorAll('#stage canvas').length === 1);
    check('asset failure shows an actionable error; retry recovers the Christmas scene', !!msg && ok, { msg });
    await ctx2.close();
  }
  // 11. resources: replays and palette/lighting changes do not grow GPU geometry/texture counts or rebuild
  {
    const { ctx, page } = await open('chrome=0&panel=0');
    await ready(page);
    const r = await page.evaluate(async () => {
      const app = window.__app, e = app.exp, info = e.pipeline.renderer.info.memory;
      const snap = () => [info.geometries, info.textures];
      app.seekPreset('reveal'); e.pose(); e.render(); const a = snap();
      for (let i = 0; i < 3; i++) { app.replay(); app.seekPreset('reveal'); e.pose(); e.render(); }
      const b = snap();
      app.setPalette('christmas-evergreen'); e.set.setPreset('night'); e.pose(); e.render(); app.setPalette('christmas-luminous'); e.set.setPreset('evening'); e.pose(); e.render();
      return { a, b, c: snap(), same: app.exp === e, programs: e.pipeline.renderer.info.programs.length };
    });
    check('repeated replays and palette/lighting changes keep one scene and stable GPU geometry/texture counts', r.same && r.a[0] === r.b[0] && r.a[1] === r.b[1] && r.b[0] === r.c[0] && r.b[1] === r.c[1], r);
    await ctx.close();
  }
  // 12. presentation: desktop portrait with the review panel beside it; phone fill with a drawer
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`desktop: ${e.message}`));
    await page.goto(`${BASE}christmas.html?${EXTRA}`, { timeout: 240000 });
    await ready(page);
    const m = await page.evaluate(() => { const box = (sel) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null; }; return { win: [innerWidth, innerHeight], framed: document.body.classList.contains('framed'), app: box('#app'), canvas: box('#stage canvas'), panel: box('.kitPanel'), view: window.__app.exp.pipeline.view }; });
    await page.screenshot({ path: join(OUT, 'desktop-christmas-1440x900.png') });
    const apart = m.panel && m.panel.x + m.panel.w <= m.app.x;
    check('desktop: centred 384x832 portrait stage, review panel beside it (not over it)', m.framed && Math.abs(m.app.w / m.app.h - 384 / 832) < 0.003 && Math.abs(m.app.x + m.app.w / 2 - m.win[0] / 2) < 1.5 && Math.abs(m.canvas.w - m.app.w) < 0.5 && apart && m.view.cssW === 384 && m.view.cssH === 832, m);
    await ctx.close();
    const ctx2 = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
    const p2 = await ctx2.newPage();
    await p2.goto(`${BASE}christmas.html?${EXTRA}`, { timeout: 240000 });
    await ready(p2);
    const ph = await p2.evaluate(() => { const box = (sel) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null; }; const d = document.querySelector('.kitDrawer'); return { framed: document.body.classList.contains('framed'), win: [innerWidth, innerHeight], app: box('#app'), drawer: !!d, open: d?.open ?? null, inStage: !!d && document.getElementById('app').contains(d), prompt: box('.prompt'), controls: box('.controls') }; });
    const inside = (b) => b && b.x >= 4 && b.y >= 4 && b.x + b.w <= ph.win[0] - 4 && b.y + b.h <= ph.win[1] - 4;
    check('phone 412x915 (emulated): stage fills the viewport; review panel is a collapsed drawer; prompt and controls inside', !ph.framed && ph.app.w === ph.win[0] && ph.app.h === ph.win[1] && ph.drawer && !ph.open && ph.inStage && inside(ph.prompt) && inside(ph.controls), ph);
    await ctx2.close();
  }
}

results.pageErrors = errors;
const file = join(OUT, ONLY ? `results-${ONLY}.json` : 'results.json');
writeFileSync(file, JSON.stringify(results, null, 2));
console.log(`\nwrote ${file}; ${results.checks.filter((c) => c.pass).length}/${results.checks.length} checks passed; page errors: ${errors.length}`);
for (const e of errors) console.log('  error:', e);
await browser.close();
process.exit(results.checks.some((c) => !c.pass) || errors.length ? 1 : 0);
