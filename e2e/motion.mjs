// Motion probe: steps the journey deterministically at a fixed dt and records camera, prop, wrist,
// elbow, hand orientation and finger curls for both arms, then reports discontinuities in position,
// rotation, velocity and acceleration around every phase boundary. Rendering is not involved in the
// deterministic pass, so any spike it reports is an animation discontinuity, not uneven rendering.
// A second pass records real-time frame intervals per phase (rendering included).
//
//   BASE=http://127.0.0.1:5173/ node e2e/motion.mjs [outFile]   (dev server or review preview)
// Env: T (treatment, default detailed), PROP (box | lantern), DT (default 1/120), REALTIME=0 to skip the
// real-time pass.
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[2] ?? 'docs/reviews/graphics-comparison/motion.json';
const T = process.env.T ?? 'detailed';
const PROP = process.env.PROP ?? 'box';
const DT = Number(process.env.DT ?? 1 / 120);
const DEVICE = { viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125, isMobile: true, hasTouch: true };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const ctx = await browser.newContext(DEVICE);
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${BASE}dev.html?t=${T}&prop=${PROP}&chrome=0&hud=0`);
await page.waitForFunction(() => window.__app?.exp?.arms && window.__app.exp.pipeline.last.calls > 0, null, { timeout: 120000 });

// ------------------------------------------------------------ deterministic samples
const samples = await page.evaluate((dt) => {
  const app = window.__app, exp = app.exp;
  app.pause.set('user', true);
  exp.replay();
  const S = [];
  const v = (o) => { const p = o.getWorldPosition(new o.position.constructor()); return [p.x, p.y, p.z]; };
  const q = (o) => { const r = o.getWorldQuaternion(new o.quaternion.constructor()); return [r.x, r.y, r.z, r.w]; };
  // normalised device coordinates (|x|,|y| <= 1 and z < 1 = inside the frame)
  const ndc = (o) => { const p = o.getWorldPosition(new o.position.constructor()).project(exp.camera); return [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(4)]; };
  const arm = (a) => ({
    ndc: { wrist: ndc(a.b('hand')), tip: ndc(a.b('middle.03')), index: ndc(a.b('index.03')), thumb: ndc(a.b('thumb.03')), pinky: ndc(a.b('pinky.03')), elbow: ndc(a.b('forearm')) },
    wrist: v(a.b('hand')), elbow: v(a.b('forearm')), hq: q(a.b('hand')), uq: q(a.b('upperarm')), fq: q(a.b('forearm.twist')),
    tip: v(a.b('middle.03')), digits: { ...a.lastDigits }, pen: a.lastPenetration, reach: a.lastReach,
  });
  let time = 0;
  for (let i = 0; i < 6000; i++) {
    const j = exp.journey;
    if (j.phase === 'done') break;
    if (j.phase === 'intro' || j.phase === 'awaitPickup' || j.phase === 'awaitPlace') {
      // hold each await beat for 1.5 s (idle motion), then tap
      if (j.phase === 'intro' || j.t >= 1.5) exp.tap();
    }
    exp.advance(dt);
    time += dt;
    exp.pose();
    S.push({ i, time, phase: j.phase, t: j.t, owner: j.owner, cam: [exp.camera.position.x, exp.camera.position.y, exp.camera.position.z], camq: [exp.camera.quaternion.x, exp.camera.quaternion.y, exp.camera.quaternion.z, exp.camera.quaternion.w], box: v(exp.prop.root), boxq: q(exp.prop.root), lid: (exp.prop.lid?.rotation.x ?? 0), R: exp.arms.group.visible ? arm(exp.arms.right) : null, L: exp.arms.group.visible ? arm(exp.arms.left) : null });
  }
  return S;
}, DT);

const sub = (a, b) => a.map((x, i) => x - b[i]);
const len = (a) => Math.hypot(...a);
const qang = (a, b) => { const d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]); return 2 * Math.acos(Math.min(1, d)); };
const channels = {
  cam: (s) => s.cam, box: (s) => s.box,
  wristR: (s) => s.R?.wrist, wristL: (s) => s.L?.wrist, elbowR: (s) => s.R?.elbow, elbowL: (s) => s.L?.elbow, tipR: (s) => s.R?.tip, tipL: (s) => s.L?.tip,
};
const rot = { camq: (s) => s.camq, boxq: (s) => s.boxq, handR: (s) => s.R?.hq, handL: (s) => s.L?.hq, upperR: (s) => s.R?.uq, upperL: (s) => s.L?.uq, foreR: (s) => s.R?.fq, foreL: (s) => s.L?.fq };

// world-space speed (m/s) and acceleration (m/s^2) per channel; angular speed (deg/s) for rotations
const series = {};
for (const [name, f] of Object.entries(channels)) {
  const vel = [], acc = [];
  for (let i = 1; i < samples.length; i++) {
    const a = f(samples[i - 1]), b = f(samples[i]);
    vel.push(a && b ? len(sub(b, a)) / DT : null);
  }
  for (let i = 1; i < vel.length; i++) {
    // acceleration as the change of the velocity vector, not of speed
    const p0 = f(samples[i - 1]), p1 = f(samples[i]), p2 = f(samples[i + 1]);
    acc.push(p0 && p1 && p2 ? len(sub(sub(p2, p1), sub(p1, p0))) / (DT * DT) : null);
  }
  series[name] = { vel, acc };
}
for (const [name, f] of Object.entries(rot)) {
  const vel = [], acc = [];
  for (let i = 1; i < samples.length; i++) { const a = f(samples[i - 1]), b = f(samples[i]); vel.push(a && b ? (qang(a, b) * 180 / Math.PI) / DT : null); }
  for (let i = 1; i < vel.length; i++) acc.push(vel[i] != null && vel[i - 1] != null ? Math.abs(vel[i] - vel[i - 1]) / DT : null);
  series[name] = { vel, acc };
}
// finger curl rate (per second) — twitch detector
const digitRate = [];
for (let i = 1; i < samples.length; i++) {
  let m = 0;
  for (const s of ['R', 'L']) {
    const a = samples[i - 1][s]?.digits, b = samples[i][s]?.digits;
    if (!a || !b) continue;
    for (const k of Object.keys(b)) if (k in a) m = Math.max(m, Math.abs(b[k] - a[k]) / DT);
  }
  digitRate.push(m);
}
// digit-rate sign flips (twitch = curl going back and forth)
const flips = [];
for (const s of ['R', 'L']) for (const k of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
  let prev = 0, n = 0;
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1][s]?.digits?.[k], b = samples[i][s]?.digits?.[k];
    if (a == null || b == null) continue;
    const d = b - a;
    if (Math.abs(d) < 1e-4) continue;
    const sg = Math.sign(d);
    if (prev && sg !== prev) { n++; flips.push({ side: s, digit: k, i, phase: samples[i].phase, t: +samples[i].t.toFixed(3), d: +d.toFixed(4) }); }
    prev = sg;
  }
}

// worst spikes: acceleration far above the local median (robust jerk detector)
const spikes = [];
for (const [name, { acc }] of Object.entries(series)) {
  for (let i = 2; i < acc.length - 2; i++) {
    const x = acc[i];
    if (x == null) continue;
    const win = acc.slice(Math.max(0, i - 12), i + 13).filter((y, k) => y != null && Math.abs(k - Math.min(12, i)) > 1).sort((a, b) => a - b);
    const med = win[Math.floor(win.length / 2)] ?? 0;
    const s = samples[i + 1];
    const isRot = name in rot;
    const floor = isRot ? 200 : 0.6; // deg/s^2 or m/s^2 below which motion is imperceptible
    if (x > floor && x > 6 * (med + (isRot ? 20 : 0.05))) spikes.push({ channel: name, i: i + 1, phase: s.phase, t: +s.t.toFixed(3), acc: +x.toFixed(2), localMedian: +med.toFixed(2), vel: +(series[name].vel[i] ?? 0).toFixed(3) });
  }
}
spikes.sort((a, b) => b.acc / (b.localMedian + 1) - a.acc / (a.localMedian + 1));

// phase boundaries: velocity just before and after
const boundaries = [];
for (let i = 1; i < samples.length - 2; i++) {
  if (samples[i].phase === samples[i - 1].phase) continue;
  const row = { from: samples[i - 1].phase, to: samples[i].phase, i };
  for (const name of ['cam', 'box', 'wristR', 'tipR', 'handR', 'upperR', 'camq']) {
    const vv = series[name].vel;
    row[name] = [vv[i - 2], vv[i - 1], vv[i], vv[i + 1]].map((x) => x == null ? null : +x.toFixed(3));
  }
  boundaries.push(row);
}

const maxBy = (name) => { const { vel, acc } = series[name]; return { maxVel: +Math.max(...vel.filter((x) => x != null)).toFixed(3), maxAcc: +Math.max(...acc.filter((x) => x != null)).toFixed(2) }; };
const summary = Object.fromEntries(Object.keys(series).map((k) => [k, maxBy(k)]));

// ------------------------------------------------------------ real-time frame pacing per phase
let realtime = null;
if (process.env.REALTIME !== '0') {
  realtime = await page.evaluate(async () => {
    const app = window.__app, exp = app.exp;
    exp.replay();
    app.pause.set('user', false);
    const rows = [];
    let last = performance.now();
    const off = (info) => { const now = performance.now(); rows.push({ phase: info.phase, ms: now - last, calls: exp.pipeline.last.calls }); last = now; };
    app.onFrame.push(off);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const until = async (p, max = 60000) => { const t0 = performance.now(); while (exp.journey.phase !== p && performance.now() - t0 < max) await wait(20); };
    app.tap();
    await until('awaitPickup', 120000); await wait(800); app.tap();
    await until('awaitPlace', 60000); await wait(800); app.tap();
    await until('done', 60000);
    app.onFrame.splice(app.onFrame.indexOf(off), 1);
    const by = {};
    for (const r of rows) (by[r.phase] ??= []).push(r.ms);
    const st = (a) => { const s = [...a].sort((x, y) => x - y); return { n: s.length, p50: +s[Math.floor(s.length / 2)].toFixed(1), max: +s[s.length - 1].toFixed(1) }; };
    return { perPhase: Object.fromEntries(Object.entries(by).map(([k, a]) => [k, st(a)])), firstFrames: rows.slice(0, 3).map((r) => +r.ms.toFixed(1)), worst: [...rows].map((r, i) => ({ ...r, i })).sort((a, b) => b.ms - a.ms).slice(0, 8).map((r) => ({ i: r.i, phase: r.phase, ms: +r.ms.toFixed(1) })) };
  });
}

// framing: is any tracked hand point inside the frame on the first frame the arms become visible, and
// on the last frame before they hide (a visible pop otherwise)
const inFrame = (n) => Math.abs(n[0]) <= 1 && Math.abs(n[1]) <= 1 && n[2] < 1;
const anyIn = (s) => ['R', 'L'].some((k) => s[k] && Object.values(s[k].ndc).some(inFrame));
const firstVis = samples.findIndex((s) => s.R);
const lastVis = samples.length - 1 - [...samples].reverse().findIndex((s) => s.R);
const framing = { firstVisibleInFrame: firstVis >= 0 ? anyIn(samples[firstVis]) : null, lastVisibleInFrame: lastVis >= 0 ? anyIn(samples[lastVis]) : null, firstNdc: samples[firstVis]?.R?.ndc, lastNdc: samples[lastVis]?.R?.ndc };
const out = { framing, date: new Date().toISOString(), treatment: T, prop: PROP, dt: DT, frames: samples.length, summary, boundaries, spikes: spikes.slice(0, 40), spikeCount: spikes.length, digitFlips: flips.length, digitFlipsSample: flips.slice(0, 30), maxDigitRate: +Math.max(...digitRate).toFixed(3), realtime, errors };
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out, null, 1));
if (process.env.DUMP) writeFileSync(process.env.DUMP, JSON.stringify(samples));
console.log(JSON.stringify({ framing, spikeCount: spikes.length, top: spikes.slice(0, 25), digitFlips: flips.length, flipsByPhase: flips.reduce((m, f) => (m[f.phase] = (m[f.phase] ?? 0) + 1, m), {}), maxDigitRate: out.maxDigitRate, summary, realtime, errors }, null, 1));
await browser.close();
