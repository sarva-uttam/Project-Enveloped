// Christmas kit review: captures, checks and measurements against the review build (kit.html).
//
//   npm run build:review && npx vite preview --host 127.0.0.1 --port 4173 --outDir dist-review
//   node e2e/kit.mjs [outDir]          (default docs/reviews/christmas-kit)
// Env: BASE (default http://127.0.0.1:4173/), ONLY=captures|checks|measure, N (renders per timing, 4)
// The GPU here is SwiftShader (software): times are comparable only with each other.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[2] ?? 'docs/reviews/christmas-kit';
const ONLY = process.env.ONLY ?? '';
const N = Number(process.env.N ?? 5);
const PHONE = { viewport: { width: 384, height: 832 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const results = { date: new Date().toISOString(), base: BASE, browser: browser.version(), captureViewport: PHONE, captures: [], checks: [], measurements: {} };
const errors = [];
/** Every kit component (review order). */
const IDS = ['floor', 'wall', 'corner', 'trim', 'doorway', 'window', 'ceiling', 'wallPanel', 'console', 'pedestal', 'mantel', 'tree', 'wreath', 'garland', 'garlandCorner', 'garlandEnd', 'baubles', 'lights', 'gifts', 'candle', 'lantern', 'rug', 'baubleBowl', 'treeSkirt'];
const check = (name, pass, detail) => { results.checks.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}  ${JSON.stringify(detail).slice(0, 400)}`); };

async function open(query, ctx = PHONE) {
  const c = await browser.newContext(ctx);
  const page = await c.newPage();
  page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${query}: console ${m.text()}`); });
  await page.goto(`${BASE}kit.html?${query}`, { timeout: 180000 });
  await ready(page);
  return { c, page };
}
const ready = (page) => page.waitForFunction(() => window.__kit?.built && document.querySelector('.overlay')?.hidden, null, { timeout: 240000 });
const settle = (page) => page.evaluate(() => new Promise((r) => { window.__kit.dirty = true; requestAnimationFrame(() => requestAnimationFrame(r)); }));
const setState = async (page, s) => { await page.evaluate((s) => window.__kit.set(s), s); await settle(page); };

// ---------------------------------------------------------------- captures
if (!ONLY || ONLY === 'captures') {
  const { c, page } = await open('view=vignette&panel=0');
  const shot = async (file, s) => {
    await setState(page, s);
    const st = await page.evaluate(() => window.__kit.stats());
    await page.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 86 });
    results.captures.push({ file, state: s, stats: st });
    console.log('capture', file, st.calls, st.triangles);
  };
  await shot('vignette-evening.jpg', { view: 'vignette', light: 'evening', palette: 'christmas-luminous', glow: 'halo' });
  await shot('vignette-neutral.jpg', { light: 'neutral' });
  await shot('vignette-night.jpg', { light: 'night' });
  await shot('vignette-bloom.jpg', { light: 'evening', glow: 'bloom' });
  await shot('vignette-no-glow.jpg', { glow: 'none' });
  await shot('vignette-evergreen-brass.jpg', { glow: 'halo', palette: 'christmas-evergreen' });
  await shot('vignette-ivory-walnut.jpg', { palette: 'ivory-walnut' });
  await shot('top-down.jpg', { view: 'top', palette: 'christmas-luminous' });
  for (const d of [0, 0.5, 1]) await shot(`door-${d === 0 ? 'closed' : d === 1 ? 'open' : 'half'}.jpg`, { view: 'door', door: d });
  for (const k of ['foliage', 'gifts', 'wood', 'fabric', 'trim', 'invitation']) await shot(`close-${k}.jpg`, { view: 'close', c: k });
  for (const id of IDS) await shot(`component-${id}.jpg`, { view: 'component', c: id, v: '' });
  await c.close();
  // desktop window: portrait stage with the review panel beside it
  const d = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await d.newPage();
  p.on('pageerror', (e) => errors.push(`desktop: ${e.message}`));
  await p.goto(`${BASE}kit.html?view=vignette`);
  await ready(p); await settle(p);
  await p.screenshot({ path: join(OUT, 'desktop-kit-1440x900.png') });
  await d.close();
}

// ---------------------------------------------------------------- checks
if (!ONLY || ONLY === 'checks') {
  // 1. every component builds alone; cycling through all of them returns to the same resource counts
  {
    const { c, page } = await open('view=component&c=floor&panel=0');
    const ids = IDS;
    const first = await page.evaluate(() => window.__kit.stats());
    const seen = [];
    for (const id of [...ids.slice(1), ...ids]) {
      await setState(page, { view: 'component', c: id, v: '' });
      seen.push(await page.evaluate(() => { const s = window.__kit.stats(); return { c: s.c, geos: s.geometries, tex: s.textures, built: !!window.__kit.built, anchors: window.__kit.built.anchors.length, meshes: (() => { let n = 0; window.__kit.built.group.traverse((o) => { if (o.isMesh) n++; }); return n; })() }; }));
    }
    const again = seen[seen.length - ids.length];
    check(`all ${IDS.length} components build alone, each with anchors and meshes`, seen.every((s) => s.built && s.anchors > 0 && s.meshes > 0), seen.slice(0, ids.length - 1));
    check('switching through every component and back returns to the same GPU geometry/texture counts (resources disposed)', again.c === 'floor' && again.geos === first.geometries && again.tex === first.textures, { first: { geos: first.geometries, tex: first.textures }, again });
    // variants build
    const vars = [];
    for (const [id, v] of [['floor', 'small'], ['doorway', 'wide'], ['window', 'narrow'], ['console', 'narrow'], ['pedestal', 'low'], ['mantel', 'short'], ['tree', 'small'], ['tree', 'bare'], ['garland', 'swag'], ['garland', 'lit'], ['lights', 'dense'], ['garlandCorner', 'small'], ['garlandEnd', 'long'], ['rug', 'runner']]) {
      await setState(page, { view: 'component', c: id, v });
      vars.push(await page.evaluate(() => ({ c: window.__kit.state.c, v: window.__kit.state.v, size: window.__kit.built.size.toArray().map((x) => +x.toFixed(3)) })));
    }
    check(`dimensional variants build (${vars.length} variants across ${new Set(vars.map((x) => x.c)).size} components)`, vars.every((x) => x.v && x.size.every((n) => n > 0)), vars);
    await c.close();
  }
  // 2. assembled vignette: placement anchors match the surfaces objects stand on; nothing intersects
  {
    const { c, page } = await open('view=vignette&panel=0');
    const r = await page.evaluate(() => {
      const k = window.__kit, V = k.camera.position.constructor;
      const placed = k.vignette.placed;
      const byId = Object.fromEntries(placed.map((p) => [p.id, p]));
      const world = (p, a) => a.pos.clone().applyMatrix4(p.object.matrixWorld);
      // bounds recorded before static batching (batched pieces leave their component's group)
      const boxOf = (o) => { const p = placed.find((x) => x.object === o); return p?.bounds ? p.bounds.clone() : new k.__Box3().setFromObject(o); };
      const out = { supports: [], overlaps: [], insideRoom: [] };
      for (const p of placed) {
        if (!p.support) continue;
        const base = p.object.getWorldPosition(new V());
        const bb = boxOf(p.object);
        let surfaceY = 0, area = null;
        if (p.support.on === 'floor') surfaceY = 0;
        else { const host = byId[p.support.on]; const a = host.anchors.find((x) => x.name === p.support.anchor); const w = world(host, a); surfaceY = w.y; area = { x: w.x, z: w.z, sx: a.size?.[0] ?? 0, sz: a.size?.[1] ?? 0 }; }
        const within = !area || (bb.min.x >= area.x - area.sx / 2 - 0.005 && bb.max.x <= area.x + area.sx / 2 + 0.005 && bb.min.z >= area.z - area.sz / 2 - 0.005 && bb.max.z <= area.z + area.sz / 2 + 0.005);
        out.supports.push({ id: p.id, on: p.support.on, anchor: p.support.anchor, baseGapMm: +((base.y - surfaceY) * 1000).toFixed(2), lowestGapMm: +((bb.min.y - surfaceY) * 1000).toFixed(2), within });
      }
      // free-standing items must not overlap each other (gifts on the floor or the rug, tree stand, pedestal,
      // console); gifts standing on another surface are covered by the support check
      const solids = placed.filter((p) => p.id.startsWith('gift-') && ['floor', 'rug'].includes(p.support?.on) || ['pedestal', 'console'].includes(p.id));
      const stand = k.scene.getObjectByName('treeStand');
      const items = [...solids.map((p) => ({ id: p.id, b: boxOf(p.object) })), { id: 'treeStand', b: new k.__Box3().setFromObject(stand) }];
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i].b, b = items[j].b; if (a.intersectsBox(b)) { const ix = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x), iz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z); if (ix > 0.002 && iz > 0.002) out.overlaps.push([items[i].id, items[j].id, +ix.toFixed(3), +iz.toFixed(3)]); } }
      // each component inside its own floor area: the room, or (entrance pieces) the hall outside the door
      const AREA = { room: [-1.7, 1.7, -1.5, 1.5], hall: [-4.5, -1.84, -1.3, 0.8] };
      for (const p of placed) { if (['floor', 'ceiling', 'wall-left', 'wall-back', 'wall-right', 'doorway', 'window', 'wreath', 'mantel', 'night-view', 'hall-floor', 'hall-ceiling', 'hall-wall-a', 'hall-wall-b'].includes(p.id)) continue; const b = boxOf(p.object), [x0, x1, z0, z1] = AREA[p.area ?? 'room']; out.insideRoom.push({ id: p.id, area: p.area ?? 'room', ok: b.min.x >= x0 - 1e-3 && b.max.x <= x1 + 1e-3 && b.min.z >= z0 - 1e-3 && b.max.z <= z1 + 1e-3, min: b.min.toArray().map((x) => +x.toFixed(3)), max: b.max.toArray().map((x) => +x.toFixed(3)) }); }
      // the console's interaction zone holds only the invitation box
      const cons = byId.console, zone = cons.anchors.find((a) => a.name === 'interactionZone'), zw = world(cons, zone);
      // groups of separate pieces (panels, cornices, greenery runs) are tested piece by piece (recorded parts)
      const inZone = (b) => b.max.x > zw.x - zone.size[0] / 2 && b.min.x < zw.x + zone.size[0] / 2 && b.max.z > zw.z - zone.size[1] / 2 && b.min.z < zw.z + zone.size[1] / 2 && b.min.y < zw.y + 0.4 && b.max.y > zw.y;
      out.zoneIntruders = placed.filter((p) => !['console', 'invitation', 'floor', 'ceiling', 'wall-left', 'wall-back', 'wall-right', 'mantel', 'window'].includes(p.id)).filter((p) => (p.parts ?? [boxOf(p.object)]).some(inZone)).map((p) => p.id);
      return out;
    });
    check('placed objects rest on their anchors (base and lowest point within 1 mm of the surface) and inside the anchor area', r.supports.length >= 20 && r.supports.every((s) => Math.abs(s.baseGapMm) <= 1 && Math.abs(s.lowestGapMm) <= 1 && s.within), r.supports);
    check('free-standing items do not intersect (gifts on the floor and rug, tree stand, pedestal, console) and every placed component stays inside its area (room, or the entrance hall)', r.overlaps.length === 0 && r.insideRoom.every((x) => x.ok), { overlaps: r.overlaps, outside: r.insideRoom.filter((x) => !x.ok) });
    check('the console interaction zone is kept clear for the future hand interaction (only the invitation box)', r.zoneIntruders.length === 0, r.zoneIntruders);
    // coplanar visible faces (flicker): axis-aligned box meshes whose faces share a plane, face the same way and overlap
    const cp = await page.evaluate(() => {
      const k = window.__kit, boxes = [];
      // only meshes whose world orientation is axis-aligned (multiples of 90 degrees): their bounds are their faces
      const q = new k.camera.quaternion.constructor(), e = new (Object.getPrototypeOf(k.camera.rotation).constructor)();
      const aligned = (o) => { o.getWorldQuaternion(q); e.setFromQuaternion(q); return [e.x, e.y, e.z].every((a) => Math.abs(a / (Math.PI / 2) - Math.round(a / (Math.PI / 2))) < 0.005); };
      k.scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.visible) return; const t = o.geometry.type; if (t !== 'BoxGeometry' && t !== 'RoundedBoxGeometry') return; if (!aligned(o)) return; const b = new k.__Box3().setFromObject(o); boxes.push({ n: o.name, b }); });
      const hits = [];
      const E = 0.0005;
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const A = boxes[i].b, B = boxes[j].b;
        for (const ax of ['x', 'y', 'z']) for (const side of ['min', 'max']) {
          if (Math.abs(A[side][ax] - B[side][ax]) > E) continue;
          if (ax === 'y' && side === 'min' && Math.abs(A.min.y) < E) continue; // both resting on the floor: faces against it are hidden
          const o = ['x', 'y', 'z'].filter((q) => q !== ax).map((q) => Math.min(A.max[q], B.max[q]) - Math.max(A.min[q], B.min[q]));
          if (o[0] > 0.004 && o[1] > 0.004) {
            // same-facing coplanar faces overlap; skip when one box lies inside the other along the axis (hidden face)
            const inside = (P, Q) => P.min[ax] >= Q.min[ax] - E && P.max[ax] <= Q.max[ax] + E && ['x', 'y', 'z'].filter((q) => q !== ax).every((q) => P.min[q] >= Q.min[q] - E && P.max[q] <= Q.max[q] + E);
            if (!inside(A, B) && !inside(B, A)) hits.push([boxes[i].n, boxes[j].n, `${side}.${ax}`, o.map((x) => +x.toFixed(3))]);
          }
        }
      }
      return { boxes: boxes.length, hits };
    });
    // known benign: faces that coincide where both lie against a third surface are listed for review
    check('no coplanar, same-facing, overlapping faces between box meshes in the vignette (flicker risk)', cp.hits.length === 0, cp);
    // palette change in place
    const pal = await page.evaluate(async () => {
      const k = window.__kit, id = k.vignette.group.uuid, geos = k.stats().geometries;
      const fr = k.scene.getObjectByName('treeFronds'), before = fr.material.color.getHexString(), wallC = k.scene.getObjectByName('wallPiece').material.color.getHexString();
      k.set({ palette: 'ivory-walnut' });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { same: k.vignette.group.uuid === id, geosSame: k.stats().geometries === geos, foliage: [before, fr.material.color.getHexString()], wall: [wallC, k.scene.getObjectByName('wallPiece').material.color.getHexString()] };
    });
    check('palette change recolours the intended materials in place (same scene, no rebuild)', pal.same && pal.geosSame && pal.foliage[0] !== pal.foliage[1] && pal.wall[0] !== pal.wall[1], pal);
    // lighting preset change in place, no new shader programs
    const lp = await page.evaluate(async () => {
      const k = window.__kit, id = k.vignette.group.uuid, progs = k.stats().programs;
      for (const l of ['neutral', 'night', 'evening']) { k.set({ light: l }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
      return { same: k.vignette.group.uuid === id, progs: [progs, k.stats().programs] };
    });
    check('lighting presets switch in place without new shader programs', lp.same && lp.progs[0] === lp.progs[1], lp);
    // door: hinge at the correct edge, swings into the room, wreath follows; 3D leaf clear of the frame meshes
    const door = await page.evaluate(async () => {
      const k = window.__kit, out = [];
      for (const s of [0, 0.25, 0.5, 0.75, 1]) {
        k.set({ door: s }); k.scene.updateMatrixWorld(true);
        const leaf = k.scene.getObjectByName('doorLeaf'), hinge = k.scene.getObjectByName('doorHinge');
        const lb = new k.__Box3();
        // leaf's own parts only (exclude the wreath attached to it)
        leaf.children.filter((ch) => ch.isMesh).forEach((ch) => lb.union(new k.__Box3().setFromObject(ch)));
        const wr = k.scene.getObjectByName('wreath').getWorldPosition(new k.camera.position.constructor());
        out.push({ s, angle: +(-hinge.rotation.y * 180 / Math.PI).toFixed(1), leafMinX: +lb.min.x.toFixed(3), leafMaxX: +lb.max.x.toFixed(3), wreathX: +wr.x.toFixed(3) });
      }
      return out;
    });
    // (swing clearance against the frame is proven for every angle by the unit test on doorLayout)
    check('door swings 0..90 degrees into the room from the hinge edge and the wreath moves with the leaf', door[0].angle === 0 && door[4].angle === 90 && door[0].leafMaxX <= -1.7 + 0.06 /* knob */ && door[4].leafMaxX > door[0].leafMaxX + 0.6 && door[4].wreathX > door[0].wreathX + 0.3 && door.every((d) => d.leafMinX >= -1.7 - 0.14 - 0.001), door);
    // the door leaf clears the greenery framing the doorway at every angle (leaf parts' boxes vs each
    // greenery part's box recorded before batching)
    const dg = await page.evaluate(async () => {
      // both faces of the doorway (room side and the hall side of the entrance); every mesh on the leaf,
      // including the entrance wreath it carries
      const k = window.__kit, parts = ['door-greenery', 'door-greenery-hall'].flatMap((id) => k.vignette.placed.find((p) => p.id === id).parts), hits = [];
      let minGap = Infinity;
      for (let a = 0; a <= 1.0001; a += 1 / 18) {
        k.set({ door: a }); k.scene.updateMatrixWorld(true);
        const leaf = k.scene.getObjectByName('doorLeaf');
        const leafMeshes = []; leaf.traverse((ch) => { if (ch.isMesh) leafMeshes.push(ch); });
        leafMeshes.forEach((ch) => { const lb = new k.__Box3().setFromObject(ch); parts.forEach((pb, i) => { if (lb.intersectsBox(pb)) hits.push({ angle: +(a * 90).toFixed(0), part: i, mesh: ch.name }); else { const d = Math.max(pb.min.x - lb.max.x, lb.min.x - pb.max.x, pb.min.y - lb.max.y, lb.min.y - pb.max.y, pb.min.z - lb.max.z, lb.min.z - pb.max.z); minGap = Math.min(minGap, d); } }); });
      }
      k.set({ door: 0 });
      return { parts: parts.length, hits, minGapMm: +(minGap * 1000).toFixed(1) };
    });
    check('door leaf (every part and the wreath it carries, 0-90 degrees in 5 degree steps) never touches the greenery framing either face of the doorway', dg.parts >= 10 && dg.hits.length === 0 && dg.minGapMm > 5, dg);
    // glow modes switch in place (halo / bloom / none); bloom's render targets are released when it is switched off
    const gm = await page.evaluate(async () => {
      const k = window.__kit, id = k.vignette.group.uuid, f = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const t0 = k.stats().textures; const out = { halo: k.stats().haloCount };
      k.set({ glow: 'bloom' }); await f(); out.bloomTargets = k.postTargets().length; out.bloomTex = k.stats().textures;
      k.set({ glow: 'none' }); await f(); out.noneTex = k.stats().textures; out.halosHidden = !k.halos.points.visible;
      k.set({ glow: 'halo' }); await f(); out.haloTex = k.stats().textures; out.same = k.vignette.group.uuid === id; out.t0 = t0;
      return out;
    });
    check('glow modes switch in place; bloom adds its render targets and switching it off releases them', gm.same && gm.halo > 100 && gm.bloomTargets > 2 && gm.bloomTex > gm.t0 && gm.noneTex === gm.t0 && gm.haloTex === gm.t0 && gm.halosHidden, gm);
    // restart (rebuild the same view): same resource counts
    const rs = await page.evaluate(async () => { const k = window.__kit; const a = k.stats(); k.rebuild(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const b = k.stats(); k.rebuild(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const c = k.stats(); return { a: [a.geometries, a.textures], b: [b.geometries, b.textures], c: [c.geometries, c.textures] }; });
    check('restarting the review (rebuild) keeps GPU geometry/texture counts stable', rs.b[0] === rs.c[0] && rs.b[1] === rs.c[1], rs);
    await c.close();
  }
  // 3. desktop: portrait stage with the panel beside it; phone: panel collapses into a drawer inside the stage
  {
    const d = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await d.newPage(); p.on('pageerror', (e) => errors.push(`desktop kit: ${e.message}`));
    await p.goto(`${BASE}kit.html?view=component&c=tree`); await ready(p);
    const m = await p.evaluate(() => { const r = (s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && { x: b.x, y: b.y, w: b.width, h: b.height }; }; return { framed: document.body.classList.contains('framed'), app: r('#app'), canvas: r('#stage canvas'), panel: r('.kitPanel'), view: window.__kit.pipeline.view }; });
    const apart = m.panel.x + m.panel.w <= m.app.x || m.panel.x >= m.app.x + m.app.w;
    check('desktop kit route: centred 384x832 portrait stage, review panel beside it (not over it)', m.framed && Math.abs(m.app.w / m.app.h - 384 / 832) < 0.003 && Math.abs(m.canvas.w - m.app.w) < 0.5 && apart && m.view.cssW === 384, m);
    await d.close();
    const { c, page } = await open('view=vignette');
    const ph = await page.evaluate(() => { const r = (s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && { x: b.x, y: b.y, w: b.width, h: b.height }; }; const dr = document.querySelector('.kitDrawer'); return { framed: document.body.classList.contains('framed'), drawer: !!dr, open: dr?.open, inStage: document.getElementById('app').contains(dr), app: r('#app'), win: [innerWidth, innerHeight] }; });
    check('phone (emulated): kit stage fills the viewport; review panel is a collapsed drawer inside it', !ph.framed && ph.drawer && !ph.open && ph.inStage && ph.app.w === ph.win[0] && ph.app.h === ph.win[1], ph);
    await c.close();
  }
  // 4. failure handling: WebGL unavailable on the kit route
  {
    const ctx = await browser.newContext(PHONE);
    await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    const page = await ctx.newPage();
    await page.goto(`${BASE}kit.html`);
    await page.waitForSelector('.overlay[role=alert]', { timeout: 60000 });
    const msg = await page.textContent('.overlay[role=alert]');
    check('kit route without WebGL (simulated): readable error instead of a blank page', /WebGL/.test(msg), { msg });
    await ctx.close();
  }
}

// ---------------------------------------------------------------- measurements
if (!ONLY || ONLY === 'measure') {
  const { c, page } = await open('view=vignette&panel=0');
  const m = await page.evaluate(async (N) => {
    const k = window.__kit, r = k.pipeline.renderer, gl = r.getContext(), px = new Uint8Array(4);
    // one full frame (scene + glow); the review loop's own flicker renders are silenced while timing
    const frame = () => k.renderFrame();
    const time = () => { const keep = k.renderNow; k.renderNow = () => {}; frame(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const ts = []; for (let i = 0; i < N; i++) { const t0 = performance.now(); frame(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t0); } k.renderNow = keep; ts.sort((a, b) => a - b); return +ts[Math.floor(ts.length / 2)].toFixed(0); };
    const out = {};
    for (const [name, s] of [['vignette', { view: 'vignette' }], ['top', { view: 'top' }], ['door-open', { view: 'door', door: 1 }], ['close-foliage', { view: 'close', c: 'foliage' }]]) {
      k.set(s);
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      const st = k.stats();
      out[name] = { renderW: st.renderW, renderH: st.renderH, mainCalls: st.calls, mainTris: st.triangles, shadowCalls: st.shadowCalls, shadowTris: st.shadowTris, geometries: st.geometries, textures: st.textures, programs: st.programs, foliageInstances: st.foliageInstances, foliageTris: st.foliageTris, transparentMeshes: st.transparent, buildMs: st.buildMs, softwareMsPerFrame: time() };
    }
    out.batching = k.vignette?.batch ?? null;
    // texture memory estimate: every texture's image dimensions (the before/after comparison in
    // e2e/kit-compare.mjs adds the environment map and shadow map)
    let texPixels = 0; const seen = new Set();
    k.scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const mm of ms) for (const v of Object.values(mm)) if (v && v.isTexture && !seen.has(v.source)) { seen.add(v.source); const im = v.source.data; if (im?.width) texPixels += im.width * im.height; } });
    out.textureImages = { count: seen.size, megapixels: +(texPixels / 1e6).toFixed(2), approxGpuMB: +((texPixels * 4 * 1.33) / 1048576).toFixed(1) };
    return out;
  }, N);
  results.measurements = m;
  results.measurements.env = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl?.getExtension('WEBGL_debug_renderer_info'); return { renderer: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : null, dpr: devicePixelRatio, css: [innerWidth, innerHeight] }; });
  console.log(JSON.stringify(m, null, 1));
  await c.close();
  // first load: navigation to first rendered frame (nothing else open)
  const t0 = Date.now();
  const { c: c2, page: p2 } = await open('view=vignette&panel=0');
  results.measurements.firstLoadSeconds = +((Date.now() - t0) / 1000).toFixed(1);
  results.measurements.resources = await p2.evaluate(() => performance.getEntriesByType('resource').map((r) => ({ name: r.name.split('/').slice(-1)[0], bytes: r.encodedBodySize })));
  await c2.close();
}

results.pageErrors = errors;
try { results.buildKitAssets = readdirSync('dist-review/assets').map((f) => ({ f, bytes: statSync(join('dist-review/assets', f)).size })); } catch { /* not built */ }
const file = join(OUT, ONLY ? `results-${ONLY}.json` : 'results.json');
writeFileSync(file, JSON.stringify(results, null, 2));
console.log(`\nwrote ${file}; ${results.checks.filter((x) => x.pass).length}/${results.checks.length} checks passed; page errors: ${errors.length}`);
for (const e of errors) console.log('  error:', e);
await browser.close();
process.exit(results.checks.some((x) => !x.pass) || errors.length ? 1 : 0);
