// Hands component: object contact, measured on the skinned mesh across whole clips (shared with the demo's
// contact overlay through src/components/hands/validate.ts).
//  - No skin sinks into the box beyond the contact squeeze (1 mm) plus 0.6 mm, nothing enters the table, and
//    the two hands never intersect, in any frame of any clip at 60 Hz (30 Hz for the box variations).
//  - While gripping, the box is supported: both palms and at least three fingers of each hand touch it (within
//    2 mm); fingers arch, so a finger and the thumb (which wraps towards the front face) may keep a natural gap,
//    but the thumb stays within 8 mm. The box keeps a fixed pose relative to both hands (no sliding).
//  - The grip is complete before the box moves, and the fingers open only after it is back on the table.
//  - Nothing snaps: per-frame joint, wrist and hand-orientation changes stay within human speeds; the wrist
//    and forearm limits are not leaned on.
//  - The sleeve cloth stays out of the box and the table; different digits of one hand do not interpenetrate
//    (capsules at 85 % of the joint radii, at most 2 mm where the fist's thumb rests on the fingers).
//  - Switching between any two clips (at mid-clip) never sweeps a hand through the box, the table or the other
//    hand: the player's transit routing is audited through the real player.
//  - Modest changes of box size, placement and turn keep these properties without manual adjustment.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CLIP_ORDER, Hands, Measurer, STYLE_DEFAULT, auditClip, buildClipSet, cloneConfig, playerFor, INTERACTION_DEFAULT, type ClipSet, type FrameMeasure, type InteractionConfig } from '../src/components/hands';

const SQUEEZE_TOL = INTERACTION_DEFAULT.squeeze + 0.0006;
const TOUCH = 0.002, THUMB_NEAR = 0.008;
/** Per-frame (1/60 s) snap detectors: 8 deg of any joint (480 deg/s), 15 mm of wrist travel (0.9 m/s), 10 deg
 *  of hand orientation (600 deg/s). The references' gestures stay below these; a snap exceeds them. */
const MAX_JOINT = 8, MAX_WRIST = 0.015, MAX_TURN = 10;
const SELF_TOL = 0.002;

const hands = new Hands();

function holdFrames(set: ClipSet, frames: FrameMeasure[]): FrameMeasure[] {
  const ph = set.timeline.ph, hz = (frames.length - 1) / set.timeline.duration;
  return frames.filter((_, i) => { const t = i / hz; return t > ph.gripped + 0.02 && t < ph.releaseStart - 0.02; });
}

function checkTimeline(c: InteractionConfig, hz: number): void {
  const set = buildClipSet(hands, c);
  const m = new Measurer(hands, c);
  for (const s of ['L', 'R'] as const) expect(set.grips[s].report.touching.slice(0, 4).filter(Boolean).length, `grip solve ${s}`).toBeGreaterThanOrEqual(3);
  const { audit, frames } = auditClip(m, set.timeline, hz);
  expect(audit.maxBox).toBeLessThan(SQUEEZE_TOL);
  expect(audit.maxTable).toBeLessThanOrEqual(0);
  expect(audit.maxHands).toBeLessThanOrEqual(0);
  expect(audit.maxSelf).toBeLessThan(SELF_TOL);
  expect(audit.maxSleeveBox).toBeLessThan(SQUEEZE_TOL);
  expect(audit.maxSleeveTable).toBeLessThanOrEqual(0);
  // wrist and forearm limits: under 2 deg while touching the box; on a turned box the hovering approach may
  // lean on a limit by up to 3 deg (the hand is 5 cm off the face, nothing is in contact)
  const ph = set.timeline.ph, hzF = (frames.length - 1) / set.timeline.duration;
  frames.forEach((f, i) => {
    const t = i / hzF, touching = t >= ph.contact && t <= ph.releaseStart;
    expect(Math.max(f.clamp.wrist, f.clamp.twist), `clamp at ${t.toFixed(2)} s`).toBeLessThan(touching ? 2 : 3);
  });
  const hold = holdFrames(set, frames);
  expect(hold.length).toBeGreaterThan(10);
  for (const f of hold) for (const s of ['L', 'R'] as const) {
    expect(f.digitGap[s].slice(0, 4).filter((g) => g <= TOUCH).length).toBeGreaterThanOrEqual(3);
    expect(f.digitGap[s][4]).toBeLessThanOrEqual(THUMB_NEAR);
    expect(f.palmGap[s]).toBeLessThanOrEqual(TOUCH);
  }
  for (const s of ['L', 'R'] as const) {
    const ref = hold[0].handInBox[s];
    const p0 = new THREE.Vector3().setFromMatrixPosition(ref), q0 = new THREE.Quaternion().setFromRotationMatrix(ref);
    for (const f of hold) {
      expect(new THREE.Vector3().setFromMatrixPosition(f.handInBox[s]).distanceTo(p0)).toBeLessThan(0.001);
      expect((new THREE.Quaternion().setFromRotationMatrix(f.handInBox[s]).angleTo(q0) * 180) / Math.PI).toBeLessThan(0.5);
    }
  }
}

describe('box interaction (default configuration)', () => {
  const set = buildClipSet(hands, INTERACTION_DEFAULT);
  const m = new Measurer(hands, INTERACTION_DEFAULT);

  it('never sinks into the box or table, never crosses hands, never snaps, in any clip at 60 Hz', () => {
    for (const clip of set.clips) {
      const { audit: a } = auditClip(m, clip, 60);
      expect(a.maxBox, clip.name).toBeLessThan(SQUEEZE_TOL);
      expect(a.maxTable, clip.name).toBeLessThanOrEqual(0);
      expect(a.maxHands, clip.name).toBeLessThanOrEqual(0);
      expect(a.maxSelf, clip.name).toBeLessThan(SELF_TOL);
      expect(a.maxSleeveBox, clip.name).toBeLessThan(SQUEEZE_TOL);
      expect(a.maxSleeveTable, clip.name).toBeLessThanOrEqual(0);
      expect(a.maxJointStep, clip.name).toBeLessThan(MAX_JOINT);
      expect(a.maxWristStep, clip.name).toBeLessThan(MAX_WRIST);
      expect(a.maxTurnStep, clip.name).toBeLessThan(MAX_TURN);
      expect(a.maxTwistClamp, clip.name).toBeLessThan(2);
      expect(a.maxWristClamp, clip.name).toBeLessThan(2);
    }
  }, 300000);

  it('holds the box supported (palms and at least three fingers touching, thumb close), with no sliding', () => {
    checkTimeline(INTERACTION_DEFAULT, 30);
  }, 300000);

  it('never sweeps a hand through the box, table or other hand when switching between any two clips', () => {
    const fails: string[] = [];
    for (const A of CLIP_ORDER) for (const B of CLIP_ORDER) {
      const p = playerFor(set, A);
      for (let t = 0; t < p.get(A).duration * 0.5; t += 1 / 30) p.update(1 / 30);
      p.play(B);
      for (let i = 0; i < 30 * 14; i++) {
        const f = p.update(1 / 30);
        if (i % 3 === 0) {
          const r = m.measure(f);
          if (r.box > SQUEEZE_TOL || r.table > 0 || r.hands > 0) { fails.push(`${A}->${B} at ${(i / 30).toFixed(2)} s`); break; }
        }
        if (!p.blending && p.current.name === B && p.time > 0.3) break;
      }
    }
    expect(fails).toEqual([]);
  }, 900000);

  it('keeps a rolled sleeve clear of the table and the box through the whole sequence', () => {
    hands.setStyle({ ...STYLE_DEFAULT, sleeve: { ...STYLE_DEFAULT.sleeve, length: 'rolled' } });
    try { checkTimeline(INTERACTION_DEFAULT, 20); } finally { hands.setStyle(STYLE_DEFAULT); }
  }, 300000);

  it('completes the grip before the lift and releases only once the box is supported', () => {
    const tl = set.timeline, ph = tl.ph, restY = tl.rest.pos.y;
    for (let t = 0; t <= ph.gripped; t += 0.01) expect(tl.boxAt(t).pos.y).toBe(restY);
    expect(tl.gripState(ph.gripped).close).toBe(1);
    expect(tl.gripState(ph.gripped).standoff).toBe(0);
    for (let t = ph.gripped; t < ph.releaseStart; t += 0.01) expect(tl.gripState(t).close).toBe(1);
    expect(ph.releaseStart).toBeGreaterThan(ph.lowered);
    for (let t = ph.lowered; t <= tl.duration; t += 0.01) expect(Math.abs(tl.boxAt(t).pos.y - restY)).toBeLessThan(1e-9);
    // the box settles onto the table (no velocity jump at touchdown)
    const v = (t: number): number => (tl.boxAt(t + 0.001).pos.y - tl.boxAt(t).pos.y) / 0.001;
    expect(Math.abs(v(ph.lowered - 0.002))).toBeLessThan(0.05);
  });
});

describe('box interaction (modest variations, no manual adjustment)', () => {
  const variants: [string, (c: InteractionConfig) => void][] = [
    ['smaller box (20 x 15 x 16 cm), moved left', (c) => { c.box.size = [0.2, 0.15, 0.16]; c.box.position = [-0.02, -0.39]; }],
    ['larger box, further, turned 8 deg', (c) => { c.box.size = [0.26, 0.2, 0.21]; c.box.position = [0.02, -0.44]; c.box.yaw = 8; }],
    ['taller, narrower box', (c) => { c.box.size = [0.2, 0.22, 0.17]; c.box.position = [0, -0.42]; }],
  ];
  for (const [name, f] of variants) {
    it(name, () => { const c = cloneConfig(INTERACTION_DEFAULT); f(c); checkTimeline(c, 30); }, 300000);
  }
});
