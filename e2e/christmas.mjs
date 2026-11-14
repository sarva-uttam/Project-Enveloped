// Christmas camera/reveal demonstration: beat captures, measurements and checks (headless Chromium via
// playwright-core, software WebGL).
//
//   npm run build:review && npm run preview -- --outDir dist-review   (serves http://127.0.0.1:4173/)
//   node e2e/christmas.mjs [outDir]          (default docs/reviews/christmas-kit/invitation-reveal/journey-checks)
// Env: BASE (default http://127.0.0.1:4173/), ONLY=captures|measure|checks, EXTRA=style=crisp (Crisp Pixel), DPR (default 2.8125: the S24
// Ultra emulation of earlier stages; 2 for quicker iteration).
// GPU = SwiftShader (software): timings compare runs on this machine only and say nothing about a phone.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[2] ?? 'docs/reviews/christmas-kit/invitation-reveal/journey-checks';
const ONLY = process.env.ONLY ?? '';
// EXTRA: query added to every page (EXTRA=style=crisp runs every check on the Crisp Pixel treatment)
const EXTRA = process.env.EXTRA ? `&${process.env.EXTRA}` : '';
const DEVICE = { viewport: { width: 384, height: 832 }, deviceScaleFactor: Number(process.env.DPR ?? 2.8125), isMobile: true, hasTouch: true };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
const BEATS = ['opening', 'arrival', 'lookaround', 'approach', 'reach', 'contact', 'hold', 'emerging', 'midflip', 'reading', 'placement', 'closing'];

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
      // the held beat (lean -> present while lifting, present -> lean while closing and placing)
      app.seek({ phase: 'lift', t: 0 }, true);
      for (let i = 0; i < 400 && e.journey.phase !== 'awaitPlace'; i++) { e.advance(1 / 30); step(`${e.journey.phase} ${e.journey.t.toFixed(2)}`); }
      app.seek({ phase: 'carry', t: 0 }, true);
      for (let i = 0; i < 400 && e.journey.phase !== 'release'; i++) { e.advance(1 / 30); step(`${e.journey.phase} ${e.journey.t.toFixed(2)}`); }
      // closing move (placement lean -> closing view)
      app.seek({ phase: 'withdraw', t: 0 }, true);
      for (let i = 0; i < 400 && e.journey.phase !== 'done'; i++) { e.advance(1 / 30); step(`${e.journey.phase} ${e.journey.t.toFixed(2)}`); }
      return { minClearance: +min.toFixed(3), at, minDoorClearance: +minDoor.toFixed(3), atDoor, near: e.camera.near, boxes: boxes.length, samples };
    });
    check('camera route (entrance -> look-around -> console, the held beat, and the closing move) keeps >= 0.2 m from every component, wall piece and the swinging door; near plane 0.02 m', r.minClearance >= 0.2 && r.minDoorClearance >= 0.2 && r.near <= 0.02 && r.boxes > 40, r);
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
      // the held beat is now the supported hold (preset 'hold'); 'reading' has the reading panel over the scene
      const beats = [['awaitPickup', null, 0.5], ['reach', 0.5], ['contact'], ['lift', 0.5], ['hold'], ['reading'], ['carry', 0.5], ['placement'], ['release', 0.5], ['handsIn', 0.5]];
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
    // 5. palm support: at the supported hold both palms are under the box's base, inside its footprint,
    //    touching it (< 4 mm) without entering it; the fingertips curl up past the back edge; the box sits
    //    clear of the console, drawn toward the viewer, gently tilted
    const ps = await page.evaluate(() => {
      const app = window.__app, e = app.exp, V = e.camera.position.constructor;
      app.seekPreset('hold'); e.pose();
      const inv = e.prop.root.matrixWorld.clone().invert(), out = {};
      for (const [k, a] of [['R', e.arms.right], ['L', e.arms.left]]) {
        const palm = a.handPoint([0, 0.034, -0.0135]).applyMatrix4(inv); // palm centre (palm side), box-local
        const tips = ['index.03', 'middle.03', 'ring.03'].map((b) => a.b(b).localToWorld(new V(0, a.bones[b].len, 0)).applyMatrix4(inv));
        out[k] = { palm: palm.toArray().map((x) => +x.toFixed(4)), palmGapMm: +(-a.palmPen(e.prop.field) * 1000).toFixed(2), tipsZ: tips.map((t) => +t.z.toFixed(4)), tipsY: tips.map((t) => +t.y.toFixed(4)), pen: +(a.penetration(e.prop.field) * 1000).toFixed(2) };
      }
      const box = e.prop.root.getWorldPosition(new V()), up = new V(0, 1, 0).applyQuaternion(e.prop.root.getWorldQuaternion(e.prop.root.quaternion.clone()));
      return { ...out, boxAboveConsole: +(box.y - e.set.supportHeight(box.x, box.z)).toFixed(3), towardViewer: +(box.z - e.prop.staging.rest.pos.z).toFixed(3), tiltDeg: +(Math.acos(up.y) * 180 / Math.PI).toFixed(1), W: 0.15, D: 0.105 };
    });
    // palm under the base: the palm centre below it (a cupped palm: its centre sits a little lower than the
    // heel and edges that carry the box) and the palm's contact spheres within 4 mm of the base
    const under = (h, side) => h.palm[1] < 0 && h.palm[1] > -0.015 && h.palmGapMm >= -0.5 && h.palmGapMm < 4 && Math.abs(h.palm[0]) < 0.075 && side * h.palm[0] > 0.01 && Math.abs(h.palm[2]) < 0.0525 && h.pen < 0.5 && h.tipsZ.some((z) => z < -0.0525) && h.tipsY.some((y) => y > 0.0);
    check('palm hold: both palms under the base inside the footprint, palm contact within 4 mm of it and no penetration, fingertips curled up past the back edge; box clear of the console, drawn toward the viewer, tilt <= 25 deg', under(ps.R, 1) && under(ps.L, -1) && ps.boxAboveConsole > 0.05 && ps.towardViewer > 0.12 && ps.tiltDeg > 5 && ps.tiltDeg <= 25, ps);
    // 6. reveal: the card leaves the box unobstructed (rays from the camera to a 5 x 4 grid on the card hit
    //    the card first where it settles: no lid, finger or decoration), it makes one turn, and the HTML panel
    //    takes over exactly where the 3D card is (same rectangle, < 2 px), so there is no gap or jump
    const rv = await page.evaluate(() => {
      const app = window.__app, e = app.exp, P = e.prop.staging.reveal, cam = e.camera, V = cam.position.constructor;
      const card = e.prop.root.getObjectByName('card');
      card.geometry.computeBoundingBox();
      const bb = card.geometry.boundingBox;
      const rectOf = () => { e.scene.updateMatrixWorld(true); const cs = [[bb.min.x, bb.min.y], [bb.max.x, bb.min.y], [bb.min.x, bb.max.y], [bb.max.x, bb.max.y]].map(([x, y]) => new V(x, y, 0).applyMatrix4(card.matrixWorld).project(cam)); const xs = cs.map((c) => c.x), ys = cs.map((c) => c.y); return { x0: (Math.min(...xs) * 0.5 + 0.5) * innerWidth, x1: (Math.max(...xs) * 0.5 + 0.5) * innerWidth, y0: (-Math.max(...ys) * 0.5 + 0.5) * innerHeight, y1: (-Math.min(...ys) * 0.5 + 0.5) * innerHeight }; };
      app.seek({ phase: 'reveal', t: P.open.handoff[0] * e.journey.durations.reveal }, true); e.pose();
      const r3 = rectOf(), rd = app.reader.cardRect;
      const pts = [];
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) pts.push(new V(bb.min.x + (bb.max.x - bb.min.x) * (0.1 + 0.8 * i / 4), bb.min.y + (bb.max.y - bb.min.y) * (0.12 + 0.76 * j / 3), 0).applyMatrix4(card.matrixWorld).toArray());
      // the turn: maximum angle of the card's face away from the camera during the flight
      let maxAway = 0, turnEnd = 0;
      for (let k = P.open.flight[0]; k <= P.open.flight[1]; k += 0.01) { app.seek({ phase: 'reveal', t: k * e.journey.durations.reveal }, true); e.pose(); const n = new V(0, 1, 0).transformDirection(card.matrixWorld), to = cam.position.clone().sub(card.getWorldPosition(new V())).normalize(); maxAway = Math.max(maxAway, Math.acos(Math.max(-1, Math.min(1, n.dot(to))))); turnEnd = e.lastReveal.turn; }
      return { r3, rd: { x0: rd.x, x1: rd.x + rd.w, y0: rd.y, y1: rd.y + rd.h }, pts, maxAwayDeg: +(maxAway * 180 / Math.PI).toFixed(0), turns: +(turnEnd / (2 * Math.PI)).toFixed(3) };
    });
    const occl = await page.evaluate(async (pts) => {
      const app = window.__app, e = app.exp, cam = e.camera, V = cam.position.constructor;
      const rc = new window.__THREE.Raycaster(); rc.near = 0.02;
      app.seek({ phase: 'reveal', t: e.prop.staging.reveal.open.handoff[0] * e.journey.durations.reveal }, true); e.pose();
      e.scene.updateMatrixWorld(true);
      const blockers = {}; let ok = 0;
      for (const a of pts) {
        const p = new V(...a), dir = p.clone().sub(cam.position).normalize();
        rc.set(cam.position, dir); rc.far = cam.position.distanceTo(p) + 0.003;
        const first = rc.intersectObject(e.scene, true).filter((h) => h.object.visible && h.object.name !== 'halos')[0]?.object;
        if (first && first.name === 'card') ok++; else { const n = first?.name || first?.type || 'none'; blockers[n] = (blockers[n] ?? 0) + 1; }
      }
      return { ok, total: pts.length, blockers };
    }, rv.pts);
    const gap = Math.max(...['x0', 'x1', 'y0', 'y1'].map((k) => Math.abs(rv.r3[k] - rv.rd[k])));
    check('reveal: the card rises out of the open box unobstructed (every sampled point visible where it settles), makes exactly one turn (its back faces the camera mid-flight: face more than 90 deg away), and the HTML panel takes over on the same rectangle (< 2 px)', occl.ok === occl.total && rv.turns === 1 && rv.maxAwayDeg > 90 && gap < 2, { occl, turns: rv.turns, maxAwayDeg: rv.maxAwayDeg, gapPx: +gap.toFixed(2), r3: rv.r3, rd: rv.rd });
    // 7. hand-over continuity: the panel's rectangle and opacity change smoothly from the card's size to the
    //    full reading size (no step larger than the motion allows at 60 fps), and the 3D card disappears
    //    only once the panel fully covers it (never two cards, never none)
    const ho = await page.evaluate(() => {
      const app = window.__app, e = app.exp, P = e.prop.staging.reveal, D = e.journey.durations.reveal, dt = 1 / 60;
      let prev = null, maxStep = 0, both = 0, none = 0, frames = 0;
      for (let t = P.open.handoff[0] * D - 0.05; t <= D; t += dt) {
        app.seek({ phase: 'reveal', t }, true); const i = e.pose(); app.reader.apply(i.reader);
        const c = app.reader.card, r = c.hidden || app.reader.el.hidden ? null : { x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight };
        const op = r ? +c.style.opacity : 0, card3d = e.prop.card.visible;
        if (op >= 1 && card3d) both++;
        if (op < 1 && !card3d) none++;
        if (prev && r && prev.r) maxStep = Math.max(maxStep, ...['x', 'y', 'w', 'h'].map((k) => Math.abs(r[k] - prev.r[k])));
        prev = { r }; frames++;
      }
      return { maxStepPx: maxStep, both, none, frames };
    });
    check('hand-over: panel rectangle changes smoothly (<= 40 px per 60 fps frame), never two opaque cards and never no card', ho.maxStepPx <= 40 && ho.both === 0 && ho.none === 0, ho);
    // 8. reading view: live HTML text, ~80% of the usable portrait, margins showing the room, scrollable,
    //    the 3D card hidden (one card), the stage inert underneath, focus inside; camera still while reading
    const rd = await page.evaluate(async () => {
      const app = window.__app, e = app.exp;
      app.seekPreset('reading'); const i = e.pose(); app.reader.apply(i.reader); e.render();
      await new Promise((r) => setTimeout(r, 50));
      const c = app.reader.card.getBoundingClientRect(), A = document.getElementById('app').getBoundingClientRect(), sc = app.reader.scroll;
      const before = sc.scrollTop; sc.scrollTop = 200; const scrolled = sc.scrollTop - before; sc.scrollTop = 0;
      const text = app.reader.el.textContent;
      return { area: +(c.width * c.height / (A.width * A.height)).toFixed(3), margins: [c.left - A.left, c.top - A.top, A.right - c.right, A.bottom - c.bottom].map((x) => +x.toFixed(1)), scrollable: sc.scrollHeight > sc.clientHeight, scrolled, hasHosts: text.includes('[Host names]'), hasRsvpNote: text.includes('not collected'), sample: text.includes('Sample invitation'), images: app.reader.el.querySelectorAll('img, canvas, svg image').length, card3d: e.prop.card.visible, stageInert: document.getElementById('stage').inert, focusInside: app.reader.el.contains(document.activeElement), bodyFont: getComputedStyle(app.reader.el.querySelector('.readerSec p')).fontSize, reading: app.reader.isReading };
    });
    const still = await page.evaluate(() => { const app = window.__app, e = app.exp; const at = (t) => { app.seek({ phase: 'awaitPlace', t }, true); e.pose(); return e.camera.position.toArray().map((x) => +x.toFixed(6)); }; return [at(0.3), at(2.0), at(6.0)]; });
    check('reading view: live HTML text (sample label, RSVP placeholder), 72-88% of the portrait with the room visible around it (margins >= 12 px), scrolls, one card (3D card hidden), scene inert, focus inside, camera still', rd.area >= 0.72 && rd.area <= 0.88 && rd.margins.every((m) => m >= 12) && rd.scrollable && rd.scrolled > 0 && rd.hasHosts && rd.hasRsvpNote && rd.sample && rd.images === 0 && !rd.card3d && rd.stageInert && rd.focusInside && rd.reading && JSON.stringify(still[0]) === JSON.stringify(still[1]) && JSON.stringify(still[1]) === JSON.stringify(still[2]), { ...rd, still });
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
    await page.waitForFunction(() => window.__app.exp.journey.phase === 'awaitPlace' && window.__app.reader.isReading, null, { timeout: 240000 }).catch(() => undefined);
    // reading view: taps on the scene around the panel do nothing; Close (clicked 8 times quickly) is the one action
    await tap(4);
    const rdPhase = await page.evaluate(() => window.__app.exp.journey.phase);
    const cb = await page.locator('.readerClose').boundingBox();
    for (let i = 0; i < 8; i++) await page.mouse.click(cb.x + cb.width / 2, cb.y + cb.height / 2, { delay: 10 });
    await page.waitForFunction(() => window.__app.exp.journey.phase === 'done', null, { timeout: 240000 }).catch(() => undefined);
    const b = await page.evaluate(() => ({ phase: window.__app.exp.journey.phase, ...window.__app.exp.journey.counts }));
    check('6 rapid taps at the opening start the arrival exactly once; 8 at the pickup give one pickup and one reveal; taps on the scene while reading do nothing; 8 rapid Close clicks give one placement', a.phase === 'arrive' && a.starts === 1 && a.ignoredTaps >= 5 && rdPhase === 'awaitPlace' && b.phase === 'done' && b.pickups === 1 && b.reveals === 1 && b.places === 1, { a, rdPhase, b });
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
      const A = e.journey.durations.arrive, T = A + e.journey.durations.approach;
      for (let t = 0; t < T; t += 0.05) { const ph = t < A ? 'arrive' : 'approach', s = at(ph, ph === 'arrive' ? t : t - A); if (s.fade > prev) rising = true; else if (rising && s.fade < prev) { if (prev > 0.9) peaks++; rising = false; } prev = s.fade; if (last && (s.x !== last.x || s.z !== last.z)) moves++; last = s; }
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
    const shown = await page.evaluate(() => { const d = document.querySelector('.reader'), t = d.innerText; return { hidden: d.hidden, sections: d.querySelectorAll('.readerSec').length, text: ['[Host names]', '[Invitee names]', '[Names of parents / family]', '[Weekday, date]', '[Venue address, town]', '[Dress code]', '[RSVP contact or link]'].every((x) => t.includes(x)), focus: d.contains(document.activeElement) }; });
    await page.keyboard.press('Escape');
    const back = await page.evaluate(() => ({ readerHidden: document.querySelector('.reader').hidden, errorShown: !document.querySelector('.overlay[role=alert]').hidden }));
    check('no WebGL: error shown and the complete invitation is reachable in the reading view (all 7 sections), focus moves in; Escape returns to the error', kind === 'webgl' && !shown.hidden && shown.text && shown.sections === 7 && shown.focus && back.readerHidden && back.errorShown, { kind, shown, back });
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
  // 13. reading view lifecycle: keyboard and focus, Escape/Close, repeated open/close without duplication,
  //     reading again at the end, pause mid-flip, treatment switch mid-flip
  {
    const { ctx, page } = await open('panel=0');
    await ready(page);
    const k = await page.evaluate(async () => {
      const app = window.__app, e = app.exp, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const frame = async () => { const t = e.journey.t, ph = e.journey.phase; for (let i = 0; i < 200; i++) { await wait(20); if (e.journey.t !== t || e.journey.phase !== ph || app.pause.paused) break; } };
      app.seek({ phase: 'awaitPlace', t: 0.3 }, false); await wait(60); await frame();
      const r = { focus0: app.reader.el.contains(document.activeElement) && document.activeElement === app.reader.scroll };
      return r;
    });
    await page.keyboard.press('Tab');
    const tab1 = await page.evaluate(() => document.activeElement?.className);
    await page.keyboard.press('Tab');
    const tab2 = await page.evaluate(() => document.activeElement?.className);
    await page.keyboard.press(' '); // space on the scroll region scrolls; never a scene tap
    const afterSpace = await page.evaluate(() => window.__app.exp.journey.phase);
    await page.keyboard.press('Escape');
    const afterEsc = await page.evaluate(() => window.__app.exp.journey.phase);
    await page.waitForFunction(() => window.__app.reader.el.hidden, null, { timeout: 120000 }).catch(() => undefined);
    const focusBack = await page.evaluate(() => document.activeElement?.id);
    check('reading view keyboard: focus moves in; Tab cycles scroll region <-> Close; Space never acts on the scene; Escape closes (card returns); focus returns to the stage', k.focus0 && tab1 === 'readerClose' && tab2 === 'readerScroll' && afterSpace === 'awaitPlace' && afterEsc === 'carry' && focusBack === 'stage', { ...k, tab1, tab2, afterSpace, afterEsc, focusBack });
    const cyc = await page.evaluate(async () => {
      const app = window.__app, e = app.exp, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const dom = () => ({ readers: document.querySelectorAll('.reader').length, sections: document.querySelectorAll('.readerSec').length, buttons: document.querySelectorAll('.readerClose').length, nodes: app.reader.el.getElementsByTagName('*').length });
      const before = { ...app.reader.counts }, d0 = dom();
      for (let i = 0; i < 3; i++) {
        app.seek({ phase: 'awaitPlace', t: 0.2 }, true); let f = e.pose(); app.reader.apply(f.reader);
        app.reader.closeBtn.click(); // Close (the user pause is lifted, the journey continues)
        app.pause.set('user', true);
        app.seek({ phase: 'place', t: 0.1 }, true); f = e.pose(); app.reader.apply(f.reader);
      }
      const after = { ...app.reader.counts }, d1 = dom();
      // reading again at the end of the journey (static), Close returns focus to the button
      app.seek({ phase: 'done', t: 0.5 }, true); const f = e.pose(); app.reader.apply(f.reader); app.updateOverlay?.(f);
      await wait(50);
      const btn = document.querySelector('.readBtn'); const btnShown = !btn.hidden; btn.focus(); btn.click(); await wait(30);
      const staticOpen = !app.reader.el.hidden && app.reader.isReading;
      app.reader.closeBtn.click(); await wait(30);
      return { before, after, d0, d1, btnShown, staticOpen, staticClosed: app.reader.el.hidden, focusBack: document.activeElement === btn };
    });
    check('open/close 3 times plus reading again at the end: one panel, same content and node count each time, opens = closes, focus returns to the button', cyc.d0.readers === 1 && JSON.stringify(cyc.d0) === JSON.stringify(cyc.d1) && cyc.after.opens - cyc.before.opens === 3 && cyc.after.closes - cyc.before.closes === 3 && cyc.btnShown && cyc.staticOpen && cyc.staticClosed && cyc.focusBack, cyc);
    // pause mid-flip: nothing moves while paused; resuming continues from the same point
    const pz = await page.evaluate(async () => {
      const app = window.__app, e = app.exp, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      app.seekPreset('midflip'); app.pause.set('user', false); await wait(30); app.pause.set('user', true);
      // posed from the journey state each time (as every rendered frame is)
      const m = () => { e.pose(); return { t: e.journey.t, phase: e.journey.phase, card: e.prop.card.matrixWorld.elements.slice() }; };
      const a = m(); await wait(1500); const b = m();
      app.pause.set('user', false);
      for (let i = 0; i < 300 && e.journey.t === b.t; i++) await wait(20);
      const c = m();
      return { same: a.t === b.t && a.card.every((x, i) => x === b.card[i]), resumedFrom: b.t, after: c.t, phase: c.phase };
    });
    check('pause during the card turn freezes it exactly; resume continues from the same point', pz.same && pz.after > pz.resumedFrom && pz.phase === 'reveal', pz);
    // treatment switch mid-flip keeps the card exactly where it was
    const sw = await page.evaluate(async () => {
      const app = window.__app; app.seekPreset('midflip');
      const m = () => { const e = app.exp; e.pose(); return { style: e.style, t: e.journey.t, card: e.prop.card.matrixWorld.elements.slice() }; };
      const a = m(); await app.setStyle(app.designOpts.style === 'crisp' ? 'detailed' : 'crisp'); const b = m();
      return { a: a.style, b: b.style, dt: Math.abs(a.t - b.t), maxDelta: Math.max(...a.card.map((x, i) => Math.abs(x - b.card[i]))), canvases: document.querySelectorAll('#stage canvas').length };
    });
    check('switching treatment mid-turn keeps the card exactly (< 1e-6) and one canvas', sw.a !== sw.b && sw.dt < 1e-9 && sw.maxDelta < 1e-6 && sw.canvases === 1, sw);
    await ctx.close();
  }
  // 14. long content: long names, address and translations wrap naturally; the type is not shrunk; it scrolls
  {
    const { ctx, page } = await open('chrome=0&panel=0&content=long&view=reading');
    await ready(page);
    await page.waitForFunction(() => window.__app.reader?.isReading, null, { timeout: 120000 }).catch(() => undefined);
    const lc = await page.evaluate(() => {
      const r = window.__app.reader, sc = r.scroll, h2 = r.el.querySelector('#readerTitle'), p = r.el.querySelector('.readerSec p');
      const lh = parseFloat(getComputedStyle(h2).lineHeight);
      const over = [...r.el.querySelectorAll('.readerScroll *')].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== 'visible').length;
      return { scrollW: sc.scrollWidth, clientW: sc.clientWidth, scrollH: sc.scrollHeight, clientH: sc.clientHeight, titleLines: +(h2.getBoundingClientRect().height / lh).toFixed(1), bodyFont: getComputedStyle(p).fontSize, over, address: r.el.innerText.includes('postal code') };
    });
    check('long content: wraps without horizontal overflow, body text stays 17 px, the long title wraps to several lines, the view scrolls, the full address is present', lc.scrollW <= lc.clientW + 1 && lc.bodyFont === '17px' && lc.titleLines >= 2 && lc.scrollH > lc.clientH * 1.5 && lc.over === 0 && lc.address, lc);
    await page.screenshot({ path: join(OUT, 'reading-long-content.png') });
    await ctx.close();
  }
  // 15. reduced motion: the same readable invitation without the flight or the turn
  {
    const ctx = await browser.newContext({ ...DEVICE, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${BASE}christmas.html?chrome=0&panel=0${EXTRA}`, { timeout: 240000 });
    await ready(page);
    const r = await page.evaluate(() => {
      const app = window.__app, e = app.exp, D = e.journey.durations.reveal;
      let maxCardOffset = 0, maxTurn = 0;
      for (let t = 0; t <= D; t += D / 40) { app.seek({ phase: 'reveal', t }, true); e.pose(); maxCardOffset = Math.max(maxCardOffset, e.prop.card.position.distanceTo(e.prop.card.position.clone().setY(e.prop.card.position.y)) , Math.abs(e.prop.card.position.z - 0.0435)); maxTurn = Math.max(maxTurn, Math.abs(e.lastReveal.turn)); }
      app.seekPreset('reading'); const f = e.pose(); app.reader.apply(f.reader);
      return { reduced: e.reduced, maxCardOffset: +maxCardOffset.toFixed(4), maxTurn, flight: e.lastReveal.flight, reading: app.reader.isReading, card3d: e.prop.card.visible };
    });
    check('reduced motion: the card stays in the box (no flight, no turn) and the same reading view opens', r.reduced && r.maxCardOffset < 1e-3 && r.maxTurn === 0 && r.reading && !r.card3d, r);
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
