// Christmas main action: framing and contact probe at 384x832 (Chromium headless, SwiftShader). Samples the
// action at 1/15 s and reports, per stage:
//   - upper arm (shoulder to elbow, inflated by the sleeve radius) inside the portrait view;
//   - which edge each forearm enters the view from (bottom, side, or already inside at the elbow);
//   - wrist and forearm-rotation amounts clamped away by the joint limits;
//   - the gift's projected box (lower-middle placement) and the trigger marker's visibility.
//   URL (default http://127.0.0.1:5185/christmas-action.html)   OUT (JSON path, optional)   FROM/TO (s, optional)
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';

const URL = process.env.URL ?? 'http://127.0.0.1:5185/christmas-action.html';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 1 });
const errors = [];
p.on('pageerror', (e) => errors.push(String(e)));
await p.goto(`${URL}?frame=fill`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ca?.ready, null, { timeout: 120000 });
const res = await p.evaluate(([from, to]) => {
  const a = window.__ca, A = a.action, cam = a.room.camera, V = (x, y, z) => cam.position.clone().set(x, y, z);
  a.stop(); a.begin(); a.step(1); a.jump(0); a.setPaused(true);
  const world = (o) => o.getWorldPosition(V(0, 0, 0));
  // camera-space test: inside the frustum, with the point inflated by r metres
  const view = (w, r = 0) => {
    const c = w.clone().applyMatrix4(cam.matrixWorldInverse), d = -c.z;
    const tv = Math.tan((cam.fov * Math.PI) / 360), th = tv * cam.aspect;
    return { d, x: c.x / (d * th), y: c.y / (d * tv), inside: d > 0.02 && Math.abs(c.x) - r < d * th && Math.abs(c.y) - r < d * tv, rx: (Math.abs(c.x) - r) / (d * th), ry: (Math.abs(c.y) - r) / (d * tv) };
  };
  const stages = {}, worst = [];
  const touch = (st) => (stages[st] ??= { n: 0, upperIn: 0, entry: { bottom: 0, side: 0, elbowIn: 0, none: 0 }, wristClamp: 0, twistClamp: 0, clampL: 0, clampR: 0, reach: 0, giftNdc: null, marker: 0 });
  for (let t = from; t <= Math.min(to, A.duration); t += 1 / 15) {
    a.jump(t); cam.updateMatrixWorld(true);
    const st = A.stageAt(t), s = touch(st); s.n++;
    for (const [k, arm] of [['L', a.hands.left], ['R', a.hands.right]]) {
      if (t < A.at.rise) continue;
      const sh = world(arm.skeleton.bones.upper), el = world(arm.skeleton.bones.fore), wr = world(arm.skeleton.bones.hand);
      let upperIn = false;
      for (let i = 0; i <= 10; i++) if (view(sh.clone().lerp(el, i / 10), 0.045).inside) upperIn = true;
      if (upperIn) { s.upperIn++; if (!worst.some((w) => w.st === st && w.arm === k)) worst.push({ t: +t.toFixed(2), st, arm: k, elbow: view(el) }); }
      // forearm: first inside sample from the elbow towards the wrist; classify the edge it crossed
      let entry = 'none', prev = view(el, 0.035);
      if (prev.inside) entry = 'elbowIn';
      else for (let i = 1; i <= 30; i++) { const v = view(el.clone().lerp(wr, i / 30), 0.035); if (v.inside) { entry = prev.ry >= 1 && prev.y < 0 && prev.rx < 1.0 ? 'bottom' : 'side'; break; } prev = v; }
      s.entry[entry]++;
      const rep = a.hands.reports?.[k];
      if (rep) { s['clamp' + k] = Math.max(s['clamp' + k], rep.wristClamp); s.wristClamp = Math.max(s.wristClamp, rep.wristClamp); s.twistClamp = Math.max(s.twistClamp, rep.twistClamp); s.reach = Math.max(s.reach, rep.reach); }
    }
    // gift projected bounds from its 8 base corners at full height
    const g = A.gift.s, m = A.gift.base.matrixWorld; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [-1, 1]) { const v = view(V(sx * g.w / 2, sy * g.h, sz * g.d / 2).applyMatrix4(m)); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    s.giftNdc = [+x0.toFixed(2), +x1.toFixed(2), +y0.toFixed(2), +y1.toFixed(2)];
    if (a.marker.ring?.visible || a.marker.sparks?.visible) s.marker++;
  }
  for (const s of Object.values(stages)) { s.wristClamp = +s.wristClamp.toFixed(1); s.clampL = +s.clampL.toFixed(1); s.clampR = +s.clampR.toFixed(1); s.twistClamp = +s.twistClamp.toFixed(1); s.reach = +s.reach.toFixed(3); }
  return { stages, worst };
}, [Number(process.env.FROM ?? 0), Number(process.env.TO ?? 999)]);
res.errors = errors;
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(res, null, 2));
for (const [st, s] of Object.entries(res.stages)) console.log(st.padEnd(9), `n=${s.n}`.padEnd(6), `upperIn=${s.upperIn}`.padEnd(11), JSON.stringify(s.entry), `clampL=${s.clampL} clampR=${s.clampR} twist=${s.twistClamp} reach=${s.reach}`, 'gift', JSON.stringify(s.giftNdc), s.marker ? `MARKER ${s.marker}` : '');
for (const w of res.worst) console.log('upper arm in view:', w.st, w.arm, 't=' + w.t, 'elbow ndc', w.elbow.x.toFixed(2), w.elbow.y.toFixed(2));
console.log('errors', errors.length ? errors.slice(0, 3) : 'none');
await b.close();
