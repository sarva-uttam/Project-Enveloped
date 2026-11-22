// Christmas review demo, Step 6 refinement checks (Chromium headless, SwiftShader): wrist volume, hand/sleeve
// clearance against the gift, lid and floor, guided/manual navigation, the envelope, the letter's single bottom
// entry and wavy flight, the medallion row ornament, reduced motion. Measured on the real skinned vertices.
//   URL (default http://127.0.0.1:5185/christmas-action.html)   OUT (default docs/experiments/christmas-action/step6)
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const URL = process.env.URL ?? 'http://127.0.0.1:5185/christmas-action.html';
const OUT = process.env.OUT ?? 'docs/experiments/christmas-action/step6';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results = { browser: `Chromium ${browser.version()} headless, SwiftShader (software WebGL)`, checks: {}, errors: [] };
const ok = (name, pass, detail) => { results.checks[name] = { pass: !!pass, ...(detail === undefined ? {} : { detail }) }; console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 320)}`); };

async function open({ w = 384, h = 832, query = '?frame=fill' } = {}) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage();
  page.setDefaultTimeout(300000);
  page.on('pageerror', (e) => results.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') results.errors.push(m.text()); });
  await page.goto(`${URL}${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ca?.ready, null, { timeout: 120000 });
  await page.evaluate(() => { window.__ca.stop(); window.__ca.step(0.05); });
  await page.evaluate(PEN);
  return page;
}

// in-page measurement helpers (skinned vertices in world space, depths in mm)
function PEN() {
  const a = window.__ca, A = a.action, c0 = a.room.camera, V3 = c0.position.constructor, M4 = c0.matrixWorld.constructor;
  const S = A.gift.s, wallH = S.h - S.lidH * 0.6, lw = S.w + 2 * (S.wall * 0.5 + S.overhang), ld = S.d + 2 * (S.wall * 0.5 + S.overhang), W = S.wall;
  const verts = (mesh) => {
    a.hands.group.updateWorldMatrix(true, true);
    const g = mesh.geometry, pos = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight');
    const mats = mesh.skeleton.bones.map((bn, i) => new M4().multiplyMatrices(bn.matrixWorld, mesh.skeleton.boneInverses[i]));
    const out = [], v = new V3();
    for (let i = 0; i < pos.count; i++) { const acc = new V3(); v.fromBufferAttribute(pos, i); for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > 0) acc.addScaledVector(v.clone().applyMatrix4(mats[si.getComponent(i, k)]), w); } out.push(acc); }
    return out;
  };
  const local = (pts, obj) => { obj.updateWorldMatrix(true, false); const inv = obj.matrixWorld.clone().invert(); return pts.map((q) => q.clone().applyMatrix4(inv)); };
  const base = (pts) => { let m = 0; for (const l of local(pts, A.gift.base)) if (Math.abs(l.x) < S.w / 2 && l.y > 0 && l.y < wallH && Math.abs(l.z) < S.d / 2) m = Math.max(m, Math.min(S.w / 2 - Math.abs(l.x), l.y, wallH - l.y, S.d / 2 - Math.abs(l.z))); return m * 1000; };
  // the lid: depth from its outer faces, for points in its walls or top (not in its open hollow)
  const lidPts = (pts) => local(pts, A.gift.lid).map((l) => { if (Math.abs(l.x) >= lw / 2 || Math.abs(l.z) >= ld / 2 || l.y <= 0 || l.y >= S.lidH) return 0; if (Math.abs(l.x) < lw / 2 - W && Math.abs(l.z) < ld / 2 - W && l.y < S.lidH - W) return 0; return Math.min(lw / 2 - Math.abs(l.x), ld / 2 - Math.abs(l.z), S.lidH - l.y) * 1000; });
  const visible = (q) => { const n = q.clone().project(c0); return Math.abs(n.x) < 1 && Math.abs(n.y) < 1 && n.z < 1; };
  window.__pen = { verts, base, lidPts, visible, V3, M4 };
}

// ------------------------------------------------------------------ 1. wrist volume
{
  const p = await open();
  const r = await p.evaluate(() => {
    const a = window.__ca, A = a.action, P = window.__pen, F = a.hands.anatomy.fore;
    a.begin(); a.step(1);
    const area = (pts, axis) => { const c = pts.reduce((s, q) => s.add(q), new P.V3()).multiplyScalar(1 / pts.length); const u = new P.V3(1, 0, 0); if (Math.abs(u.dot(axis)) > 0.9) u.set(0, 0, 1); u.sub(axis.clone().multiplyScalar(u.dot(axis))).normalize(); const w = axis.clone().cross(u);
      const Q = pts.map((q) => { const d = q.clone().sub(c); return [d.dot(u), d.dot(w)]; }).sort((p1, p2) => Math.atan2(p1[1], p1[0]) - Math.atan2(p2[1], p2[0])); let s = 0; for (let i = 0; i < Q.length; i++) { const [x1, y1] = Q[i], [x2, y2] = Q[(i + 1) % Q.length]; s += x1 * y2 - x2 * y1; } return Math.abs(s) / 2; };
    const ring = (arm, y0, y1) => { const g = arm.skin.geometry, by = g.getAttribute('aBindY'), ch = g.getAttribute('aChain'), pos = g.getAttribute('position'), def = P.verts(arm.skin), bind = [], d = []; for (let i = 0; i < pos.count; i++) { const y = by.getX(i); if (y < y0 || y > y1 || ch.getX(i) !== 5) continue; bind.push(new P.V3().fromBufferAttribute(pos, i)); d.push(def[i]); } return { bind, d }; };
    const cen = (pts) => pts.reduce((s, q) => s.add(q), new P.V3()).multiplyScalar(1 / pts.length);
    let worst = { v: 9 }; const stages = ['warm', 'lean', 'grip', 'draw', 'lift', 'settle', 'toTail', 'pinch', 'tug', 'toLid', 'lidGrip', 'lidLift', 'lidAway', 'regrip', 'shake'];
    let n = 0, below90 = 0;
    for (const s of stages) for (const f of [0.2, 0.6, 0.95]) { a.jump(A.at[s] + A.cfg.timing[s] * f);
      for (const [k, arm] of [['L', a.hands.left], ['R', a.hands.right]]) for (const yc of [F * 0.35, F * 0.6, F * 0.8, F - 0.02, F - 0.008, F + 0.004]) {
        const r = ring(arm, yc - 0.0025, yc + 0.0025), lo = ring(arm, yc - 0.03, yc - 0.024), hi = ring(arm, yc + 0.012, yc + 0.018);
        const v = area(r.d, cen(hi.d).sub(cen(lo.d)).normalize()) / area(r.bind, new P.V3(0, 1, 0)); n++; if (v < 0.9) below90++;
        if (v < worst.v) worst = { v: +v.toFixed(3), at: `${s}@${f} ${k}`, ring: +((yc - F) * 1000).toFixed(0) };
      } }
    return { worst, samples: n, below90 };
  });
  ok('forearms and wrists keep their volume through warming, reaching, gripping, the ribbon and the lid (every ring >= 75 % of rest, was 50 %; most >= 90 %)', r.worst.v >= 0.75 && r.below90 / r.samples < 0.1, r);
  await p.close();
}

// ------------------------------------------------------------------ 2. clearance: gift base, lid, floor (stepped like playback)
{
  const p = await open();
  const r = await p.evaluate(() => {
    const a = window.__ca, A = a.action, P = window.__pen; a.begin(); a.step(1);
    const out = { base: { mm: 0 }, lidVisible: { mm: 0 }, lidOffscreen: { mm: 0 }, floor: { mm: 0 } };
    a.jump(A.at.lean); a.setPaused(false);
    while (a.t() < A.at.hover) {
      a.step(1 / 30); const t = a.t();
      for (const [k, arm] of [['L', a.hands.left], ['R', a.hands.right]]) for (const [m, mesh] of [['skin', arm.skin], ['sleeve', arm.sleeve]]) {
        const v = P.verts(mesh), b = P.base(v); if (b > out.base.mm) out.base = { mm: +b.toFixed(1), t: +t.toFixed(2), at: `${A.stageAt(t)} ${k}.${m}` };
        const d = P.lidPts(v); d.forEach((x, i) => { if (x <= 0) return; const key = P.visible(v[i]) ? 'lidVisible' : 'lidOffscreen'; if (x > out[key].mm) out[key] = { mm: +x.toFixed(1), t: +t.toFixed(2), at: `${A.stageAt(t)} ${k}.${m}` }; });
        if (t < A.at.lift) for (const q of v) if (-q.y * 1000 > out.floor.mm) out.floor = { mm: +(-q.y * 1000).toFixed(1), t: +t.toFixed(2), at: `${A.stageAt(t)} ${k}.${m}` };
      }
    }
    return out;
  });
  ok('hands and sleeves never sink into the gift box (max overlap <= 1.5 mm, skin contact allowance; was 48 mm)', r.base.mm <= 1.5, r.base);
  ok('visible hand contact with the lid stays a grip contact (<= 3 mm into its 6 mm skirt; was through it)', r.lidVisible.mm <= 3, r.lidVisible);
  ok('hands stay above the floor while reaching down to the gift (was 41 mm below, in view)', r.floor.mm <= 0.5, r.floor);
  results.remaining = { lidOffscreen: r.lidOffscreen };
  console.log('remaining (off screen):', JSON.stringify(r.lidOffscreen));
  await p.close();
}

// ------------------------------------------------------------------ 3. guided / manual navigation
{
  const p = await open();
  const r = await p.evaluate(() => {
    const a = window.__ca, out = {}, nav = document.querySelector('.xcNav');
    out.beforePlay = nav.hidden;
    a.begin(); a.step(0.2);
    out.default = a.nav(); out.navShown = !nav.hidden && nav.getAttribute('aria-label');
    const cam = () => { const c = a.room.camera; return [c.position.x, c.position.z, c.rotation.y, c.rotation.x]; };
    let prev = cam(), maxStep = 0, maxTurn = 0;
    const tick = (input) => { a.step(1 / 60, input); const c = cam(); maxStep = Math.max(maxStep, Math.hypot(c[0] - prev[0], c[1] - prev[1])); let dy = Math.abs(c[2] - prev[2]); if (dy > Math.PI) dy = 2 * Math.PI - dy; maxTurn = Math.max(maxTurn, dy); prev = c; };
    for (let i = 0; i < 60 * 3; i++) tick();
    out.movedGuided = +a.journey.s.toFixed(2);
    // guided ignores walking input (one controller): the scripted input is dropped and the walker stays off
    const g0 = a.journey.s, p0 = cam(); tick({ forward: 1, strafe: 1 }); out.inputIgnored = a.walker.enabled === false && Math.abs(a.journey.s - g0) < 0.05 && Math.hypot(cam()[0] - p0[0], cam()[1] - p0[1]) < 0.03;
    const b1 = cam(); nav.click(); const s1 = cam();
    out.toManual = { nav: a.nav(), jump: +Math.hypot(s1[0] - b1[0], s1[1] - b1[1]).toFixed(5), turn: +Math.abs(s1[2] - b1[2]).toFixed(5), walker: a.walker.enabled, label: nav.getAttribute('aria-label') };
    for (let i = 0; i < 60; i++) tick({ forward: 0.5, strafe: 0.9, turn: 0.5 });
    const pause = document.querySelector('[data-control="pause"]');
    pause.click(); const pc = cam(); for (let i = 0; i < 30; i++) tick({ forward: 1 }); const pc2 = cam();
    out.pausedManual = +Math.hypot(pc2[0] - pc[0], pc2[1] - pc[1]).toFixed(6);
    pause.click();
    const sBefore = a.journey.s, b2 = cam(); nav.click(); const s2 = cam();
    out.toGuided = { nav: a.nav(), jump: +Math.hypot(s2[0] - b2[0], s2[1] - b2[1]).toFixed(5), walker: a.walker.enabled, rejoining: a.journey.rejoining };
    let pausedGuided = null;
    for (let i = 0; i < 60 * 16 && a.phase() === 'explore'; i++) { tick(); if (i === 30) { pause.click(); const c = cam(); for (let k = 0; k < 20; k++) a.step(1 / 60); const c2 = cam(); pausedGuided = +Math.hypot(c2[0] - c[0], c2[1] - c[1]).toFixed(6); pause.click(); prev = cam(); } }
    out.pausedGuided = pausedGuided;
    out.rejoinedForward = a.journey.s >= sBefore;
    out.trigger = { phase: a.phase(), events: a.trigger.events.length, src: a.trigger.events[0]?.source };
    out.navHiddenInAction = nav.hidden;
    out.maxStepCm = +(maxStep * 100).toFixed(2); out.maxTurnDeg = +(maxTurn * 57.3).toFixed(2);
    return out;
  });
  ok('navigation: guided walk by default after Play; the switch is hidden before Play and named for what it does; input ignored while guided', r.beforePlay && r.default === 'guided' && r.navShown === 'Explore freely' && r.movedGuided > 0.5 && r.inputIgnored, r);
  ok('guided -> manual: exploration starts at the current pose (no jump), walking input enabled, held input cleared', r.toManual.nav === 'manual' && r.toManual.jump < 1e-6 && r.toManual.turn < 1e-6 && r.toManual.walker && r.toManual.label === 'Return to the guided walk', r.toManual);
  ok('manual -> guided: rejoins the route ahead without a jump and resumes; one controller at a time', r.toGuided.nav === 'guided' && r.toGuided.jump < 1e-6 && !r.toGuided.walker && r.toGuided.rejoining && r.rejoinedForward, r.toGuided);
  ok('Pause freezes both navigation modes', r.pausedManual === 0 && r.pausedGuided === 0, { manual: r.pausedManual, guided: r.pausedGuided });
  ok('arrival at point 2 (after both modes) fires the one-shot trigger once; the switch is hidden during the action; no camera jumps', r.trigger.phase === 'action' && r.trigger.events === 1 && r.navHiddenInAction && r.maxStepCm < 3 && r.maxTurnDeg < 3, { ...r.trigger, nav: r.navHiddenInAction, step: r.maxStepCm, turn: r.maxTurnDeg });
  const g = await p.evaluate(() => { const a = window.__ca; a.replay(); a.begin(); for (let i = 0; i < 60 * 16 && a.phase() === 'explore'; i++) a.step(1 / 60); return { phase: a.phase(), events: a.trigger.events.length, nav: a.nav(), time: +a.clock().toFixed(1) }; });
  ok('a guided-only walk (after Replay) reaches point 2 and fires the trigger once', g.phase === 'action' && g.events === 2 && g.nav === 'guided', g);
  await p.close();
}

// ------------------------------------------------------------------ 4. envelope and the letter's exit through the opening
{
  const p = await open();
  const r = await p.evaluate(() => {
    const a = window.__ca, A = a.action, E = A.envelope, L = E.letter; a.begin(); a.step(1);
    const box = (o, rel) => { o.updateWorldMatrix(true, true); rel.updateWorldMatrix(true, false); const inv = rel.matrixWorld.clone().invert(); const g = o.geometry; g.computeBoundingBox(); return g.boundingBox.clone().applyMatrix4(o.matrixWorld.clone().premultiply(inv)); };
    a.jump(A.at.shake + 1);
    const inside = box(L.mesh, E.root), env = { w: 0.178, h: 0.118 };
    const stack = +((inside.max.z - inside.min.z) * 1000).toFixed(2);
    const fits = inside.min.x > -env.w / 2 && inside.max.x < env.w / 2 && inside.min.y > -env.h / 2 && inside.max.y < env.h / 2 && inside.min.z > -0.0021 && inside.max.z < 0.0021;
    a.jump(A.at.flap + A.cfg.timing.flap); const flapOpen = +(-E.flapPivot.rotation.x * 57.3).toFixed(0);
    a.jump(A.at.unfold); const out = box(L.mesh, E.root);
    const names = []; E.root.traverse((o) => { if (o.isMesh) names.push(o.geometry.type); });
    return { stackMm: stack, fitsInPocket: fits, flapOpenDeg: flapOpen, letterBottomAboveTopMm: +((out.min.y - env.h / 2) * 1000).toFixed(1), parts: names.length, extruded: names.filter((n) => n === 'ExtrudeGeometry').length };
  });
  ok('envelope: the folded letter (thin stack) sits wholly inside the pocket before it opens; flap, seams and a modelled seal (star and holly leaves)', r.fitsInPocket && r.stackMm < 4.2 && r.extruded >= 3 && r.parts >= 10, r);
  ok('the flap opens fully and the letter leaves through the opening, clear of the pocket before it unfolds', r.flapOpenDeg > 150 && r.letterBottomAboveTopMm > 0, r);
  await p.evaluate(() => { const a = window.__ca; a.jump(a.action.at.hover + 0.2); });
  await p.screenshot({ path: `${OUT}/envelope-hover.png` });
  await p.close();
}

// ------------------------------------------------------------------ 5. the letter: wavy flight, exactly one bottom entry, then whole-letter reading
{
  const p = await open();
  const r = await p.evaluate(() => {
    const a = window.__ca, A = a.action, L = A.envelope.letter, P = window.__pen, at = A.at, T = A.cfg.timing; a.begin(); a.step(1);
    a.jump(at.unfold); a.setPaused(false);
    const vh = innerHeight, samples = []; let maxWaveMm = 0, lenDev = 0;
    const geo = L.mesh.geometry, pos = geo.getAttribute('position'), cols = 5;
    while (a.t() < at.arrive + T.arrive + 0.2 && a.phase() !== 'reading') {
      a.step(1 / 30); const t = a.t();
      const sheet = A.sheetMode(t); let vis = false;
      if (!sheet) { L.mesh.updateWorldMatrix(true, false); for (let i = 0; i < pos.count; i += 7) { const q = new P.V3().fromBufferAttribute(pos, i).applyMatrix4(L.mesh.matrixWorld); if (P.visible(q)) { vis = true; break; } } }
      else { const rr = a.invitation.sheet.getBoundingClientRect(); vis = a.invitation.root.style.visibility !== 'hidden' && rr.top < vh && rr.bottom > 0; }
      samples.push({ t: +t.toFixed(2), sheet, vis });
      if (t > at.up && t < at.sweep) { // ripples: deviation of the centre column from its chord, and the length preserved
        const rows = pos.count / cols, mid = 2, P0 = new P.V3().fromBufferAttribute(pos, mid), P1 = new P.V3().fromBufferAttribute(pos, (rows - 1) * cols + mid); let len = 0, dev = 0, prev = P0.clone();
        for (let rw = 0; rw < rows; rw++) { const q = new P.V3().fromBufferAttribute(pos, rw * cols + mid); len += q.distanceTo(prev); prev = q; const on = P0.clone().lerp(P1, rw / (rows - 1)); dev = Math.max(dev, Math.abs(q.z - on.z)); }
        maxWaveMm = Math.max(maxWaveMm, dev * 1000); lenDev = Math.max(lenDev, Math.abs(len / L.h - 1));
      }
    }
    let left = false, entries = 0, prevVis = true, entryAt = null;
    for (const s of samples) { if (s.t < at.up) { prevVis = s.vis; continue; } if (!s.vis && prevVis) left = true; if (left && s.vis && !prevVis) { entries++; entryAt = s; } prevVis = s.vis; }
    const offs = []; for (let t = at.sweep; t <= at.arrive + T.arrive; t += 0.05) offs.push(A.sheetOffset(t).y);
    const monotonic = offs.every((y, i) => i === 0 || y <= offs[i - 1] + 1e-9);
    return { entries, entryAt, leftScreen: left, sheetRisesOnly: monotonic, startBelow: A.sheetBase.top + A.sheetOffset(at.sweep).y > vh, maxWaveMm: +maxWaveMm.toFixed(1), lengthDeviation: +(lenDev * 100).toFixed(2), reading: a.phase() };
  });
  ok('the letter finishes its flight below the view and enters the reading position from the bottom exactly once', r.leftScreen && r.entries === 1 && r.entryAt?.sheet && r.sheetRisesOnly && r.startBelow, r);
  ok('the flying letter ripples with travelling bends without stretching (paper, not rubber)', r.maxWaveMm > 3 && r.lengthDeviation < 1.5, { wave: r.maxWaveMm, lengthDevPercent: r.lengthDeviation });
  await p.close();
}

// ------------------------------------------------------------------ 6. medallions and the row ornament (384 x 832 and 360 x 740)
for (const [w, h] of [[384, 832], [360, 740]]) {
  const p = await open({ w, h });
  const r = await p.evaluate(() => {
    const app = getComputedStyle(document.getElementById('app')), side = parseFloat(app.getPropertyValue('--fo-side')), W = innerWidth;
    const orn = [...document.querySelectorAll('.xcOrn')].map((o) => { const b = o.getBoundingClientRect(); return { cls: o.getAttribute('class'), x: +b.x.toFixed(1), r: +b.right.toFixed(1), w: +b.width.toFixed(1), pe: getComputedStyle(o).pointerEvents, hidden: o.getAttribute('aria-hidden') }; });
    const btns = [...document.querySelectorAll('.xcRow .xcBtn')].map((b) => { const r = b.getBoundingClientRect(); return { id: b.dataset.control, x: r.x, r: r.right, w: r.width, h: r.height, round: getComputedStyle(b).borderRadius, rim: !!b.querySelector('.mRim'), icon: b.dataset.icon }; });
    const overlap = orn.some((o) => btns.some((b) => o.x < b.r - 0.5 && b.x < o.r - 0.5 && !o.cls.includes('xcOrnB')));
    return { side: +side.toFixed(1), W, orn, btns, overlap, inside: orn.every((o) => o.x >= side - 0.5 && o.r <= W - side + 0.5) };
  });
  const [eye, centre] = r.btns;
  ok(`medallions ${w}x${h}: circular, gold-rimmed, larger centre, distinct symbols`, r.btns.every((b) => b.round === '50%' && b.rim && b.w >= 44) && centre.w > eye.w * 1.25 && new Set(r.btns.map((b) => b.icon)).size === 3, r.btns.map((b) => [b.id, b.icon, b.w]));
  ok(`row ornament ${w}x${h}: three decorative pieces, inside the frame opening, clear of the buttons, not interactive`, r.orn.length === 3 && r.inside && !r.overlap && r.orn.every((o) => o.pe === 'none' && o.hidden === 'true'), { side: r.side, orn: r.orn });
  await p.screenshot({ path: `${OUT}/medallions-${w}x${h}.png` });
  await p.close();
}

// ------------------------------------------------------------------ 7. reduced motion, replay
{
  const p = await open({ query: '?frame=fill&motion=reduce' });
  const r = await p.evaluate(() => { const a = window.__ca; a.begin(); let n = 0; for (; n < 60 * 3 && a.phase() === 'explore'; n++) a.step(1 / 60); return { phase: a.phase(), seconds: +(n / 60).toFixed(2), nav: a.nav() }; });
  ok('reduced motion: the guided walk is a brief fade to point 2 (trigger within 1.5 s)', r.phase !== 'explore' && r.seconds < 1.5, r);
  await p.close();
  const q = await open();
  const rp = await q.evaluate(() => { const a = window.__ca; a.begin(); a.step(2); a.setNav('manual'); a.step(0.5, { forward: 1 }); a.replay(); a.begin(); a.step(0.2); return { nav: a.nav(), s: +a.journey.s.toFixed(3), walker: a.walker.enabled }; });
  ok('replay resets navigation to the guided walk from the start', rp.nav === 'guided' && rp.s < 0.2 && !rp.walker, rp);
  await q.close();
}

ok('no page errors', results.errors.length === 0, results.errors.slice(0, 5));
writeFileSync(`${OUT}/results-refine.json`, JSON.stringify(results, null, 2) + '\n');
const failed = Object.entries(results.checks).filter(([, v]) => !v.pass).map(([k]) => k);
console.log(failed.length ? `FAILED: ${failed.join(' | ')}` : 'ALL PASS');
await browser.close();
