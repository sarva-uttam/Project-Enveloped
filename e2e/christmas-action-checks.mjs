// Christmas main action: automated browser checks at 384x832 (Chromium headless, SwiftShader). Every check
// drives the real page through window.__ca with deterministic 1/60 s steps; results go to results.json.
//   URL (default http://127.0.0.1:5185/christmas-action.html)   OUT (default docs/experiments/christmas-action)
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const URL = process.env.URL ?? 'http://127.0.0.1:5185/christmas-action.html';
const OUT = process.env.OUT ?? 'docs/experiments/christmas-action';
// SECTIONS=5,6 reruns only those sections (results merge into the existing results.json)
const SECTIONS = process.env.SECTIONS ? process.env.SECTIONS.split(',').map(Number) : null;
const run = (n) => !SECTIONS || SECTIONS.includes(n);
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results = { browser: `Chromium ${browser.version()} headless, SwiftShader (software WebGL)`, viewport: '384x832 CSS px, DPR 1', checks: {}, errors: [] };
const ok = (name, pass, detail) => { results.checks[name] = { pass: !!pass, ...(detail === undefined ? {} : { detail }) }; console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 260)}`); };

async function open(query = '') {
  const page = await (await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 1 })).newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => results.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') results.errors.push(m.text()); });
  await page.goto(`${URL}?frame=fill${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ca?.ready, null, { timeout: 120000 });
  await page.evaluate(() => window.__ca.stop());
  await page.evaluate(HELPERS);
  return page;
}

// helpers evaluated in the page
function HELPERS() {
  const a = window.__ca;
  window.__h = {
    cam: () => { const c = a.room.camera; c.updateMatrixWorld(true); return { p: c.position.toArray(), q: c.quaternion.toArray(), yaw: c.rotation.y, pitch: c.rotation.x }; },
    world: (o) => { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; return [e[12], e[13], e[14]]; },
    ndc: (o) => { const c = a.room.camera; o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; const v = c.position.clone().set(e[12], e[13], e[14]).project(c); return [v.x, v.y, v.z]; },
    angle: (q1, q2) => { const d = Math.abs(q1[0] * q2[0] + q1[1] * q2[1] + q1[2] * q2[2] + q1[3] * q2[3]); return 2 * Math.acos(Math.min(1, d)); },
    // the decorative screen frame was removed: no element in the page may draw a border image or carry .caBorder
    noFrame: () => !document.querySelector('.caBorder') && ![...document.querySelectorAll('#app *')].some((el) => getComputedStyle(el).borderImageSource !== 'none'),
    // everything replay must restore, as evaluated (not as authored): transforms of every node under the props and
    // the hands, the ribbon's resampled points, the camera, overlays, trigger, marker and walker
    state: () => {
      const A = a.action, out = {};
      const tree = (key, root) => root.traverse((o) => { out[`${key}/${o.name || o.type}#${o.id - root.id}`] = [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray(), o.visible ? 1 : 0]; });
      tree('gift', A.gift.base); tree('glow', A.gift.glow); tree('envelope', A.envelope.root); tree('letter', A.envelope.letter.root); tree('hands', a.hands.group);
      out.ribbon = A.ribbon.points.flatMap((v) => v.toArray());
      out.ribbonMesh = [...A.ribbon.mesh.position.toArray(), ...A.ribbon.mesh.quaternion.toArray()];
      out.letterMaterial = [A.envelope.letter.material.opacity, A.envelope.letter.material.transparent ? 1 : 0];
      const c = a.room.camera; out.camera = [...c.position.toArray(), ...c.quaternion.toArray(), c.fov];
      const op = (sel) => +(document.querySelector(sel).style.opacity || 1);
      out.overlays = [op('.caDim'), op('.caBegin'), op('.caVeil'), document.querySelector('.caBegin').hidden ? 1 : 0, a.invitation.root.hidden ? 1 : 0, +(a.invitation.root.style.opacity || 0)];
      out.flags = [a.trigger.armed ? 1 : 0, a.marker.active ? 1 : 0, a.walker.enabled ? 1 : 0, a.hands.group.visible ? 1 : 0, A.closeT === null ? 1 : 0, a.t()];
      out.walker = [...a.walker.pos];
      out.phase = a.phase();
      return out;
    },
    diff: (s0, s1) => {
      let worst = { key: null, d: 0 }; const missing = [];
      for (const k of new Set([...Object.keys(s0), ...Object.keys(s1)])) {
        const x = s0[k], y = s1[k];
        if (x === undefined || y === undefined) { missing.push(k); continue; }
        if (typeof x === 'string') { if (x !== y) missing.push(k); continue; }
        if (x.length !== y.length) { missing.push(k); continue; }
        for (let i = 0; i < x.length; i++) { const d = Math.abs(x[i] - y[i]); if (d > worst.d) worst = { key: `${k}[${i}]`, d }; }
      }
      return { keys: Object.keys(s0).length, worst, missing };
    },
    ribbonLen: () => { const P = a.action.ribbon.points; let L = 0; for (let i = 1; i < P.length; i++) L += P[i].distanceTo(P[i - 1]); return L; },
  };
}

// ------------------------------------------------------------------ 1. opening, Begin, exploration, trigger
if (run(1)) {
  const p = await open();
  const o = await p.evaluate(() => { const a = window.__ca; a.step(0.05); const d = document.querySelector('.caDim'), btn = document.querySelector('.caBegin'); return { phase: a.phase(), noFrame: window.__h.noFrame(), dim: +d.style.opacity, begin: btn.textContent, beginVisible: !btn.hidden, walker: a.walker.enabled, toggleHidden: document.querySelector('.c8Toggle').hidden }; });
  ok('opening: light dimming and Begin shown, no decorative frame; exploration disabled', o.phase === 'opening' && o.noFrame && o.dim > 0.2 && o.dim < 0.45 && o.beginVisible && !o.walker && o.toggleHidden, o);
  await p.screenshot({ path: `${OUT}/01-opening.png` });
  await p.focus('.caBegin'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter');
  const b = await p.evaluate(() => { const a = window.__ca; a.step(1.0); const hit = (x, y) => document.elementFromPoint(x, y); const pts = [[192, 120], [192, 416], [60, 700], [330, 700]]; return { phase: a.phase(), noFrame: window.__h.noFrame(), dim: +document.querySelector('.caDim').style.opacity, walker: a.walker.enabled, beginHidden: document.querySelector('.caBegin').hidden, hits: pts.map(([x, y]) => hit(x, y)?.className), log: a.log.map((l) => l.phase) }; });
  ok('Begin (keyboard, pressed twice) fades the dimming once and enables exploration; nothing left over the canvas', b.phase === 'explore' && b.noFrame && b.hits.every((c) => c === 'c8Canvas' || c === 'c8Joy' || c === 'c8Knob') && b.dim < 0.01 && b.walker && b.beginHidden && b.log.filter((x) => x === 'explore').length === 1, b);
  await p.screenshot({ path: `${OUT}/02-exploring.png` });
  // walk to point 2 with the Part 1 route (forward from the door, a small right turn, forward)
  const route = [[0.8, 0, 0, 0], [2.6, 1, 0, 0], [0.34, 0, 0, 0.5], [2.4, 1, 0, 0], [2.2, 0, 0, 0]];
  const walk = await p.evaluate((route) => {
    const a = window.__ca, H = window.__h; let prev = H.cam(), maxStep = 0, maxTurn = 0, startedAt = null, minZ = 9;
    for (const [secs, f, s, turn] of route) for (let i = 0; i < Math.round(secs * 60); i++) {
      a.step(1 / 60, { forward: f, strafe: s, turn });
      const c = H.cam();
      if (a.phase() !== 'explore') {
        if (startedAt === null) startedAt = { t: +a.clock().toFixed(2), pos: c.p.map((v) => +v.toFixed(2)) };
        maxStep = Math.max(maxStep, Math.hypot(c.p[0] - prev.p[0], c.p[1] - prev.p[1], c.p[2] - prev.p[2]));
        maxTurn = Math.max(maxTurn, H.angle(c.q, prev.q));
        minZ = Math.min(minZ, c.p[2]);
      }
      prev = c;
    }
    return { phase: a.phase(), startedAt, events: a.trigger.events.length, walker: a.walker.enabled, toggleHidden: document.querySelector('.c8Toggle').hidden, joyHidden: document.querySelector('.c8Joy').hidden, markerActive: a.marker.active, maxStepCm: +(maxStep * 100).toFixed(2), maxTurnDeg: +(maxTurn * 57.3).toFixed(2), minZ: +minZ.toFixed(3) };
  }, route);
  ok('entering point 2 starts the action once; exploration controls disabled and hidden; marker fading', walk.phase === 'action' && walk.events === 1 && !walk.walker && walk.toggleHidden && walk.joyHidden && !walk.markerActive, walk);
  ok('takeover from the walk is smooth (no snapping) and stays clear of the hearth', walk.maxStepCm < 3 && walk.maxTurnDeg < 3 && walk.minZ > -4.6, { maxStepCm: walk.maxStepCm, maxTurnDeg: walk.maxTurnDeg, minZ: walk.minZ });
  const again = await p.evaluate(() => { const a = window.__ca; const r1 = a.trigger.start('journey'); const r2 = a.trigger.check(a.action.cfg.seat.x, a.action.cfg.seat.z); return { journey: r1, exploration: r2, events: a.trigger.events.length }; });
  ok('a second start (journey or re-entry) is refused while the action runs', !again.journey && !again.exploration && again.events === 1, again);
  await p.close();
}

// ------------------------------------------------------------------ 2. other entry directions (no snapping)
if (run(2)) {
  const p = await open();
  const dirs = await p.evaluate(() => {
    const a = window.__ca, H = window.__h, out = [];
    // [start x, z, facing yaw] around point 2: from the right, from the left, walking backwards, from the hearth side
    for (const [x, z, yaw] of [[0.6, -4.0, Math.PI / 2], [-0.6, -3.9, -Math.PI / 2], [0.1, -3.4, Math.PI], [0.45, -4.35, 2.6]]) {
      a.replay(); a.begin(); a.step(1.0);
      a.walker.pos = [x, z]; a.walker.yaw = yaw; a.walker.pitch = 0.1; a.walker.apply();
      let prev = H.cam(), maxStep = 0, maxTurn = 0, minZ = 9, n = 0;
      for (let i = 0; i < 400 && n < 200; i++) {
        const dz = a.action.cfg.seat.z - a.walker.pos[1], dx = a.action.cfg.seat.x - a.walker.pos[0];
        const f = -Math.sin(a.walker.yaw) * dx - Math.cos(a.walker.yaw) * dz, s = Math.cos(a.walker.yaw) * dx - Math.sin(a.walker.yaw) * dz, m = Math.hypot(f, s) || 1;
        a.step(1 / 60, a.phase() === 'explore' ? { forward: f / m, strafe: s / m } : {});
        const c = H.cam();
        if (a.phase() !== 'explore') { n++; maxStep = Math.max(maxStep, Math.hypot(c.p[0] - prev.p[0], c.p[1] - prev.p[1], c.p[2] - prev.p[2])); maxTurn = Math.max(maxTurn, H.angle(c.q, prev.q)); minZ = Math.min(minZ, c.p[2]); }
        prev = c;
      }
      out.push({ from: [x, z, +(yaw * 57.3).toFixed(0)], phase: a.phase(), maxStepCm: +(maxStep * 100).toFixed(2), maxTurnDeg: +(maxTurn * 57.3).toFixed(2), minZ: +minZ.toFixed(3) });
    }
    return out;
  });
  ok('takeover from four entry directions: smooth and clear of the hearth', dirs.every((d) => d.phase === 'action' && d.maxStepCm < 3 && d.maxTurnDeg < 3.5 && d.minZ > -4.6), dirs);
  await p.close();
}

// ------------------------------------------------------------------ 3. sequence invariants sampled over the action
if (run(3)) {
  const p = await open();
  const r = await p.evaluate(() => {
    const a = window.__ca, A = a.action, H = window.__h, T = A.cfg.timing, at = A.at;
    a.begin(); a.step(1.0); a.jump(0); a.setPaused(true);
    const s = { reachMax: 0, reachAt: '', ribbonDev: 0, lidFloat: 0, yawB: [], yawC: [], warmMinZ: 9, envInBox: 0, flightOff: 0, flightN: 0, wristClamp: 0, twistClamp: 0 };
    const L = A.ribbon.L;
    for (let t = 0; t <= A.duration; t += 1 / 30) {
      a.jump(t);
      const rep = a.hands.reports, st = A.stageAt(t);
      if (t > at.rise && rep) for (const k of ['L', 'R']) { if (rep[k].reach > s.reachMax) { s.reachMax = rep[k].reach; s.reachAt = `${st} ${t.toFixed(2)} ${k}`; } s.wristClamp = Math.max(s.wristClamp, rep[k].wristClamp); s.twistClamp = Math.max(s.twistClamp, rep[k].twistClamp); }
      s.ribbonDev = Math.max(s.ribbonDev, Math.abs(H.ribbonLen() - L) / L);
      const lidY = H.world(A.gift.lid)[1], boxY = H.world(A.gift.base)[1];
      if (t >= at.lidPlace + T.lidPlace) s.lidFloat = Math.max(s.lidFloat, Math.abs(lidY));
      else if (t < at.lidLift) s.lidFloat = Math.max(s.lidFloat, Math.abs(lidY - (boxY + A.gift.s.h - A.gift.s.lidH)));
      if (st === 'notice' || st === 'look') { const q = a.hands.group.quaternion; s.yawB.push(2 * Math.atan2(q.y, q.w)); s.yawC.push(H.cam().yaw); }
      if (st === 'warm') for (const arm of [a.hands.left, a.hands.right]) { const w = H.world(arm.skeleton.bones.hand); s.warmMinZ = Math.min(s.warmMinZ, w[2] - 0.2); }
      if (t < at.tremble) { const e = H.world(A.envelope.root), b = H.world(A.gift.base); s.envInBox = Math.max(s.envInBox, Math.hypot(e[0] - b[0], e[2] - b[2])); }
      if (st === 'flight' || st === 'flap' || st === 'slip') { s.flightN++; const n = H.ndc(A.envelope.root); if (Math.abs(n[0]) > 0.95 || Math.abs(n[1]) > 0.95 || n[2] > 1) s.flightOff++; }
    }
    const span = (arr) => (arr.length ? Math.max(...arr) - Math.min(...arr) : 0);
    return { ...s, yawB: undefined, yawC: undefined, bodySpan: +(span(s.yawB) * 57.3).toFixed(2), camSpan: +(span(s.yawC) * 57.3).toFixed(1) };
  });
  ok('arms stay within reach (no clamped targets) through the whole action', r.reachMax <= 1.0, { reachMax: +r.reachMax.toFixed(3), at: r.reachAt, wristClampDeg: +r.wristClamp.toFixed(1), twistClampDeg: +r.twistClamp.toFixed(1) });
  ok('head turns left while the body (arm frame) stays still', r.camSpan > 50 && r.bodySpan < 0.5, { camYawSpanDeg: r.camSpan, bodyYawSpanDeg: r.bodySpan });
  ok('warming hands stay outside the fire (wrist + 20 cm still in front of the hearth)', r.warmMinZ > -4.93, { minFingertipZ: +r.warmMinZ.toFixed(3), hearthFront: -4.93 });
  ok('ribbon keeps its length at every sampled time', r.ribbonDev < 0.01, { maxLengthDeviation: `${(r.ribbonDev * 100).toFixed(2)}%` });
  ok('lid never floats: seated on the box before the lift, on the floor after placing', r.lidFloat < 0.002, { maxGapMm: +(r.lidFloat * 1000).toFixed(2) });
  ok('envelope stays in the box until the tremble', r.envInBox < 0.05, { maxOffsetM: +r.envInBox.toFixed(3) });
  ok('envelope flight stays visible in portrait', r.flightOff === 0, { samples: r.flightN, offscreen: r.flightOff });
  await p.close();
}

// ------------------------------------------------------------------ 4. invitation panel, close, ending, replay
if (run(4)) {
  const p = await open();
  const initial = await p.evaluate(() => { window.__ca.step(0.1); return window.__h.state(); });
  const blend = await p.evaluate(() => {
    const a = window.__ca, A = a.action; a.begin(); a.step(1); a.jump(A.at.handoff - 0.05); a.setPaused(false); a.step(0.3);
    const L = A.envelope.letter;
    return { phase: a.phase(), panel: +(+a.invitation.root.style.opacity).toFixed(2), letterVisible: L.root.visible, letterOpaque: L.material.opacity === 1 };
  });
  ok('the flying letter blends into the panel (panel fading in over the still-visible letter)', blend.panel > 0.2 && blend.panel < 0.9 && blend.letterVisible && blend.letterOpaque, blend);
  await p.evaluate(() => { const a = window.__ca; a.step(0.4); a.step(0.7); });
  const inv = await p.evaluate(() => {
    const a = window.__ca, r = document.querySelector('.caInviteCard').getBoundingClientRect(), c = document.querySelector('.caInviteClose');
    return { phase: a.phase(), role: a.invitation.root.getAttribute('role'), modal: a.invitation.root.getAttribute('aria-modal'), closeName: c.getAttribute('aria-label'), focused: document.activeElement === c, wFrac: +(r.width / innerWidth).toFixed(2), hFrac: +(r.height / innerHeight).toFixed(2), more: a.invitation.moreBelow, selectable: getComputedStyle(a.invitation.scroller).userSelect, opacity: +a.invitation.root.style.opacity };
  });
  ok('invitation: dialog with accessible close, focus on close, about 90% of the screen, selectable text, more-below indicator', inv.phase === 'reading' && inv.role === 'dialog' && inv.modal === 'true' && inv.closeName === 'Close invitation' && inv.focused && inv.hFrac >= 0.85 && inv.wFrac >= 0.85 && inv.more && inv.selectable !== 'none' && inv.opacity > 0.99, inv);
  await p.screenshot({ path: `${OUT}/05-invitation.png` });
  const cam0 = await p.evaluate(() => window.__h.cam());
  await p.mouse.move(192, 500); await p.mouse.wheel(0, 2400); await p.waitForTimeout(400);
  await p.mouse.move(192, 450); await p.mouse.down(); await p.mouse.move(120, 300, { steps: 6 }); await p.mouse.up();
  const sc = await p.evaluate(() => { const a = window.__ca; a.step(0.2); const c = document.querySelector('.caInviteClose').getBoundingClientRect(); return { scrollTop: a.invitation.scroller.scrollTop, more: a.invitation.moreBelow, closeVisible: c.top >= 0 && c.bottom <= innerHeight && c.right <= innerWidth, phase: a.phase(), cam: window.__h.cam() }; });
  const camMoved = Math.hypot(...sc.cam.p.map((v, i) => v - cam0.p[i])) + Math.abs(sc.cam.yaw - cam0.yaw) + Math.abs(sc.cam.pitch - cam0.pitch);
  ok('scrolling reaches the end, hides the indicator, keeps × visible and does not move the camera; no auto-close', sc.scrollTop > 50 && !sc.more && sc.closeVisible && sc.phase === 'reading' && camMoved < 0.02, { scrollTop: sc.scrollTop, more: sc.more, closeVisible: sc.closeVisible, phase: sc.phase, camChange: +camMoved.toFixed(4) });
  await p.screenshot({ path: `${OUT}/06-invitation-scrolled.png` });
  await p.evaluate(() => { window.__ca.invitation.scroller.scrollTop = 0; });
  await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
  const trap = await p.evaluate(() => !!document.activeElement?.closest('.caInvite'));
  ok('keyboard focus stays inside the invitation', trap);
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  const cl = await p.evaluate(() => { const a = window.__ca; const at0 = +a.invitation.root.style.opacity; a.step(0.25); const mid = +a.invitation.root.style.opacity; a.step(0.4); return { phase: a.phase(), opacityAtClose: at0, opacityMid: +mid.toFixed(2), hidden: a.invitation.root.hidden, closings: a.log.filter((l) => l.phase === 'closing').length }; });
  ok('Escape closes the invitation (from the top) with a gentle fade; a second Escape does nothing extra', cl.phase === 'closing' && cl.opacityMid > 0.05 && cl.opacityMid < 0.95 && cl.hidden && cl.closings === 1, cl);
  const end = await p.evaluate(() => {
    const a = window.__ca, H = window.__h; let prev = H.cam(), maxTurn = 0;
    for (let i = 0; i < 60 * 5.4; i++) { a.step(1 / 60); const c = H.cam(); maxTurn = Math.max(maxTurn, H.angle(c.q, prev.q)); prev = c; }
    const c = H.cam(), box = H.world(a.action.gift.base), lid = H.world(a.action.gift.lid);
    return { phase: a.phase(), noFrame: window.__h.noFrame(), dim: +document.querySelector('.caDim').style.opacity, eyeY: +c.p[1].toFixed(3), yawDeg: +(c.yaw * 57.3).toFixed(1), maxTurnDeg: +(maxTurn * 57.3).toFixed(2), boxY: +box[1].toFixed(4), lidY: +lid[1].toFixed(4) };
  });
  ok('close: box and lid at rest on the floor, guest seated facing the fireplace, the dimming returns (no frame)', end.phase === 'ending' && end.noFrame && end.dim > 0.2 && end.eyeY < 1.0 && Math.abs(end.yawDeg) < 3 && end.boxY < 0.002 && end.lidY < 0.002 && end.maxTurnDeg < 3, end);
  await p.screenshot({ path: `${OUT}/07-ending.png` });
  const still = await p.evaluate(() => { const a = window.__ca; a.step(10); return { phase: a.phase(), events: a.trigger.events.length }; });
  ok('the ending holds: no restart or auto-replay after 10 s', still.phase === 'ending' && still.events === 1, still);
  // replay is compared with the state evaluated at page load (same 0.1 s step), not with authored keyframes
  const rep = await p.evaluate(() => {
    const a = window.__ca, H = window.__h, A = a.action; a.replay(); a.step(0.1);
    const g = H.world(A.gift.base), lid = H.world(A.gift.lid), env = H.world(A.envelope.root), L = A.envelope.letter;
    return {
      now: H.state(),
      phase: a.phase(), armed: a.trigger.armed, handsVisible: a.hands.group.visible,
      lidSeated: Math.abs(lid[1] - (g[1] + A.gift.s.h - A.gift.s.lidH)) < 1e-4 && Math.hypot(lid[0] - g[0], lid[2] - g[2]) < 1e-4,
      envelopeInBox: Math.hypot(env[0] - g[0], env[2] - g[2]) < 0.02 && env[1] < 0.03, flap: A.envelope.flapPivot.rotation.x,
      letter: { visible: L.root.visible, opaque: L.material.opacity === 1 && !L.material.transparent },
      walkerOff: !a.walker.enabled, dim: +document.querySelector('.caDim').style.opacity, noFrame: H.noFrame(),
      invHidden: a.invitation.root.hidden, marker: a.marker.active, closeT: A.closeT,
    };
  });
  const d = await p.evaluate(([s0, s1]) => window.__h.diff(s0, s1), [initial, rep.now]);
  delete rep.now;
  const repDetail = { ...rep, comparedValues: d.keys, worstDifference: { key: d.worst.key, value: d.worst.d }, missing: d.missing };
  ok('development replay restores the page-load state: trigger, gift, lid, ribbon, envelope, letter, hands, camera and overlays (every evaluated value within 1e-6)',
    d.worst.d < 1e-6 && d.missing.length === 0 && rep.phase === 'opening' && rep.armed && !rep.handsVisible && rep.lidSeated && rep.envelopeInBox && rep.flap === 0 && rep.letter.visible && rep.letter.opaque && rep.walkerOff && rep.dim > 0.2 && rep.noFrame && rep.invHidden && rep.marker && rep.closeT === null, repDetail);
  const second = await p.evaluate(() => {
    const a = window.__ca; a.begin(); a.step(1); a.walker.pos = [0, -3.7]; a.walker.apply();
    for (let i = 0; i < 120 && a.phase() === 'explore'; i++) a.step(1 / 60, { forward: 1 });
    return { phase: a.phase(), events: a.trigger.events.length, n: a.trigger.events.at(-1)?.n };
  });
  ok('after replay the action can be activated again (once)', second.phase === 'action' && second.events === 2, second);
  await p.close();
}

// touch: scroll the invitation with a touch gesture and close it with a tap
if (run(4)) {
  const ctx = await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(120000);
  p.on('pageerror', (e) => results.errors.push(String(e)));
  await p.goto(`${URL}?frame=fill`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__ca?.ready, null, { timeout: 120000 });
  await p.evaluate(() => { const a = window.__ca; a.stop(); a.begin(); a.step(1); a.jump(a.action.duration); a.step(0.8); });
  const cdp = await ctx.newCDPSession(p);
  const before = await p.evaluate(() => ({ top: window.__ca.invitation.scroller.scrollTop, cam: window.__ca.room.camera.position.toArray() }));
  // an upward finger swipe as raw touch events (CDP Input.dispatchTouchEvent; emulated touch, not a physical phone)
  const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 192, y, id: 1 }] });
  await touch('touchStart', 650);
  for (let y = 635; y >= 250; y -= 15) { await touch('touchMove', y); await p.waitForTimeout(16); }
  await touch('touchEnd');
  await p.waitForTimeout(500);
  const after = await p.evaluate(() => ({ top: window.__ca.invitation.scroller.scrollTop, cam: window.__ca.room.camera.position.toArray(), phase: window.__ca.phase() }));
  const box = await p.locator('.caInviteClose').boundingBox();
  await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  const closed = await p.evaluate(() => { window.__ca.step(0.8); return { phase: window.__ca.phase(), hidden: window.__ca.invitation.root.hidden }; });
  const camMoved = Math.hypot(...after.cam.map((v, i) => v - before.cam[i]));
  ok('touch (emulated: CDP touch events, isMobile context): a swipe scrolls the invitation (camera unchanged) and a tap on × closes it', after.top > before.top + 50 && after.phase === 'reading' && camMoved < 1e-6 && closed.phase === 'closing' && closed.hidden, { scrolled: [before.top, after.top], camMoved, closed });
  await ctx.close();
}

// ------------------------------------------------------------------ 5. hidden tab, resize, reduced motion
if (run(5)) {
  const p = await open();
  await p.evaluate(() => { const a = window.__ca; a.begin(); a.step(1); a.jump(12); a.setPaused(false); a.start(); });
  await p.waitForTimeout(800);
  const before = await p.evaluate(() => { const r = { t: window.__ca.t(), runningBefore: window.__ca.running() }; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); return { ...r, t: window.__ca.t() }; });
  await p.waitForTimeout(1500);
  const hid = await p.evaluate(() => ({ t: window.__ca.t(), running: window.__ca.running() }));
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(1200);
  const back = await p.evaluate(() => { const a = window.__ca, H = window.__h; a.stop(); const t = a.t(); const c1 = H.cam(); a.jump(t); const c2 = H.cam(); return { t, sync: Math.hypot(...c1.p.map((v, i) => v - c2.p[i])) + Math.abs(c1.yaw - c2.yaw) }; });
  ok('hidden tab pauses the action and resumes in sync', before.runningBefore && !hid.running && Math.abs(hid.t - before.t) < 0.06 && back.t > hid.t && back.sync < 1e-6, { before, hidden: hid, after: back });
  await p.setViewportSize({ width: 412, height: 915 });
  await p.waitForFunction(() => Math.abs(window.__ca.room.camera.aspect - 412 / 915) < 0.005, null, { timeout: 60000 }).catch(() => {});
  const rs = await p.evaluate(() => { const a = window.__ca, H = window.__h; a.setPaused(false); const t = a.t(); a.step(0.5); const c1 = H.cam(); const t2 = a.t(); a.jump(t2); const c2 = H.cam(); const s = a.room.stats(); return { t, t2, phase: a.phase(), aspect: +a.room.camera.aspect.toFixed(3), sync: Math.hypot(...c1.p.map((v, i) => v - c2.p[i])), render: `${s.renderW}x${s.renderH}` }; });
  ok('resize during the action keeps the timeline and camera (new aspect applied)', rs.phase === 'action' && rs.t2 > rs.t && Math.abs(rs.aspect - 412 / 915) < 0.01 && rs.sync < 1e-6, rs);
  await p.close();
}
if (run(5)) {
  const p = await open('&motion=reduce');
  const r = await p.evaluate(() => {
    const a = window.__ca; a.begin(); a.step(1);
    a.walker.pos = [0, -3.7]; a.walker.apply();
    let frames = 0;
    for (let i = 0; i < 60 * 3 && a.phase() !== 'reading'; i++) { a.step(1 / 60, { forward: 1 }); frames++; }
    const reading = a.phase();
    a.closeInvitation();
    for (let i = 0; i < 60 * 3 && a.phase() !== 'ending'; i++) a.step(1 / 60);
    a.step(2);
    return { reading, ending: a.phase(), dim: +document.querySelector('.caDim').style.opacity, noFrame: window.__h.noFrame(), framesToInvitation: frames };
  });
  ok('reduced motion: brief fades to the invitation and to the ending (both kept)', r.reading === 'reading' && r.ending === 'ending' && r.dim > 0.2 && r.noFrame && r.framesToInvitation < 90, r);
  await p.close();
}

// ------------------------------------------------------------------ 6. timing sample (software renderer; not phone performance)
if (run(6)) {
  const p = await open();
  const perf = await p.evaluate(async () => {
    const a = window.__ca; a.begin(); a.step(1); a.jump(10); a.setPaused(false);
    const times = [];
    for (let i = 0; i < 40; i++) { const t0 = performance.now(); a.step(1 / 30); await new Promise(requestAnimationFrame); times.push(performance.now() - t0); }
    times.sort((x, y) => x - y); const s = a.room.stats();
    return { method: 'step(1/30)+render per sample, 40 samples during the reach', p50ms: +times[20].toFixed(1), p90ms: +times[36].toFixed(1), render: `${s.renderW}x${s.renderH} x${s.scale}`, calls: s.calls, triangles: s.triangles, handTriangles: a.hands.triangles };
  });
  ok('timing sample recorded (software renderer, not phone performance)', true, perf);
  results.performance = perf;
  await p.close();
}

ok('no page errors', results.errors.length === 0, results.errors.slice(0, 5));
if (SECTIONS) { try { const prev = JSON.parse(readFileSync(`${OUT}/results.json`, 'utf8')); results.checks = { ...prev.checks, ...results.checks }; results.performance ??= prev.performance; } catch { /* no earlier results to merge */ } }
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2) + '\n');
const failed = Object.entries(results.checks).filter(([, v]) => !v.pass).map(([k]) => k);
console.log(failed.length ? `FAILED: ${failed.join(' | ')}` : 'ALL PASS');
await browser.close();
