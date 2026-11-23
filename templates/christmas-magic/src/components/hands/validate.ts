// Hands component: measurements on the posed, skinned mesh (shared by the automated checks and the demo's
// contact overlay, so the overlay shows exactly what the tests assert).
import * as THREE from 'three';
import { FINGERS } from './anatomy';
import { boxContactField, bodyPositions, chainVertices, deepest, tableContactField, type InteractionConfig } from './contact';
import type { Clip, SceneFrame } from './clips';
import { skinnedPositions, type Hands } from './hands';
import { poseDistance } from './pose';
import type { Side } from './skeleton';

export interface FrameMeasure {
  /** Deepest skin overlap into the box / the table (m; negative = clear). */
  box: number;
  table: number;
  /** Deepest overlap of one arm's skin into the other arm's hand (m, capsule approximation). */
  hands: number;
  /** Deepest overlap between different digits of the same hand (middle and distal phalanges of the fingers,
   *  thumb proximal and distal; capsules at 85 % of the joint radii, m). */
  self: number;
  /** Deepest overlap of the sleeve cloth into the box / the table (m). */
  sleeveBox: number;
  sleeveTable: number;
  /** Per side, per digit (index..little, thumb): closest skin distance to the box surface (m; <= ~1 mm = touching). */
  digitGap: { L: number[]; R: number[] };
  palmGap: { L: number; R: number };
  /** Hand bone frames relative to the box (for the stability check). */
  handInBox: { L: THREE.Matrix4; R: THREE.Matrix4 };
  clamp: { twist: number; wrist: number };
}

interface Capsule { a: THREE.Vector3; b: THREE.Vector3; r: number }

/** Capsules approximating one arm's hand (palm and digits) from its current bones. */
function handCapsules(h: Hands, side: Side): Capsule[] {
  const sk = h.arm(side).skeleton, a = h.anatomy, inv = new THREE.Matrix4().copy(h.group.matrixWorld).invert();
  const at = (n: string, y = 0): THREE.Vector3 => new THREE.Vector3(0, y, 0).applyMatrix4(sk.bones[n as 'hand'].matrixWorld).applyMatrix4(inv);
  const out: Capsule[] = [];
  for (const f of FINGERS) {
    const s = a.fingers[f];
    out.push({ a: at(`${f}1`), b: at(`${f}2`), r: s.r[1] * 0.9 }, { a: at(`${f}2`), b: at(`${f}3`), r: s.r[2] * 0.9 }, { a: at(`${f}3`), b: at(`${f}3`, s.len[2] - s.r[3]), r: s.r[3] * 0.9 });
  }
  out.push({ a: at('thumb2'), b: at('thumb3'), r: a.thumb.r[2] * 0.9 }, { a: at('thumb3'), b: at('thumb3', a.thumb.len[2] - a.thumb.r[3]), r: a.thumb.r[3] * 0.9 });
  out.push({ a: at('hand', 0.03), b: at('hand', 0.075), r: 0.014 });
  return out;
}

/** Digit capsules of one hand for the self-intersection check: [digit, capsule]. */
function digitCapsules(h: Hands, side: Side): [number, Capsule][] {
  const sk = h.arm(side).skeleton, a = h.anatomy, inv = new THREE.Matrix4().copy(h.group.matrixWorld).invert();
  const at = (n: string, y = 0): THREE.Vector3 => new THREE.Vector3(0, y, 0).applyMatrix4(sk.bones[n as 'hand'].matrixWorld).applyMatrix4(inv);
  const out: [number, Capsule][] = [];
  FINGERS.forEach((f, d) => {
    const s = a.fingers[f];
    out.push([d, { a: at(`${f}2`), b: at(`${f}3`), r: s.r[2] * 0.85 }], [d, { a: at(`${f}3`), b: at(`${f}3`, s.len[2] - s.r[3]), r: s.r[3] * 0.85 }]);
  });
  out.push([4, { a: at('thumb2'), b: at('thumb3'), r: a.thumb.r[2] * 0.85 }], [4, { a: at('thumb3'), b: at('thumb3', a.thumb.len[2] - a.thumb.r[3]), r: a.thumb.r[3] * 0.85 }]);
  return out;
}

/** Closest distance between two segments. */
function segSeg(p1: THREE.Vector3, q1: THREE.Vector3, p2: THREE.Vector3, q2: THREE.Vector3): number {
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2);
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
  let s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
  let t = (b * s + f) / e;
  if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
  return p1.clone().addScaledVector(d1, s).distanceTo(p2.clone().addScaledVector(d2, t));
}

const segDist = (p: THREE.Vector3, c: Capsule): number => {
  const ab = c.b.clone().sub(c.a), t = Math.min(1, Math.max(0, p.clone().sub(c.a).dot(ab) / Math.max(1e-12, ab.lengthSq())));
  return p.distanceTo(c.a.clone().addScaledVector(ab, t));
};

export class Measurer {
  private readonly chains: number[][];
  private readonly handVerts: number[];
  private readonly all: number[];
  constructor(readonly h: Hands, readonly c: InteractionConfig) {
    this.chains = chainVertices(h);
    this.handVerts = [...this.chains[0], ...this.chains[1], ...this.chains[2], ...this.chains[3], ...this.chains[4]];
    this.all = this.chains.flat();
  }

  /** Pose the hands for a frame and measure it. */
  measure(f: SceneFrame): FrameMeasure {
    const h = this.h;
    const rep = h.apply(f);
    const box = boxContactField(this.c.box.size, f.box), table = tableContactField(this.c.table);
    const boxM = new THREE.Matrix4().compose(f.box.pos, f.box.quat, new THREE.Vector3(1, 1, 1));
    const boxInv = boxM.clone().invert(), groupInv = new THREE.Matrix4().copy(h.group.matrixWorld).invert();
    let boxPen = -Infinity, tablePen = -Infinity, handsPen = -Infinity, selfPen = -Infinity, sleeveBox = -Infinity, sleeveTable = -Infinity;
    const digitGap = { L: [] as number[], R: [] as number[] }, palmGap = { L: 0, R: 0 };
    const handInBox = { L: new THREE.Matrix4(), R: new THREE.Matrix4() };
    const caps = { L: handCapsules(h, -1), R: handCapsules(h, 1) };
    const p = new THREE.Vector3();
    for (const side of [-1, 1] as const) {
      const key = side > 0 ? 'R' : 'L';
      const pts = bodyPositions(h, side, this.all);
      boxPen = Math.max(boxPen, deepest(pts, box));
      tablePen = Math.max(tablePen, deepest(pts, table));
      for (let d = 0; d < 5; d++) digitGap[key].push(-deepest(bodyPositions(h, side, this.chains[d]), box));
      palmGap[key] = -deepest(bodyPositions(h, side, this.chains[5]), box);
      const other = caps[side > 0 ? 'L' : 'R'];
      const hp = bodyPositions(h, side, this.handVerts);
      for (let i = 0; i < hp.length; i += 3) {
        p.set(hp[i], hp[i + 1], hp[i + 2]);
        for (const cap of other) handsPen = Math.max(handsPen, cap.r - segDist(p, cap));
      }
      const dc = digitCapsules(h, side);
      for (let i = 0; i < dc.length; i++) for (let j = i + 1; j < dc.length; j++) {
        if (dc[i][0] === dc[j][0]) continue;
        const A = dc[i][1], B = dc[j][1];
        selfPen = Math.max(selfPen, A.r + B.r - segSeg(A.a, A.b, B.a, B.b));
      }
      const sl = skinnedPositions(h.arm(side).sleeve);
      for (let i = 0; i < sl.length; i += 3) { p.set(sl[i], sl[i + 1], sl[i + 2]).applyMatrix4(groupInv); sleeveBox = Math.max(sleeveBox, box(p, 0)); sleeveTable = Math.max(sleeveTable, table(p, 0)); }
      handInBox[key] = boxInv.clone().multiply(groupInv.clone().multiply(h.arm(side).skeleton.bones.hand.matrixWorld));
    }
    return { box: boxPen, table: tablePen, hands: handsPen, self: selfPen, sleeveBox, sleeveTable, digitGap, palmGap, handInBox, clamp: { twist: Math.max(rep.L.twistClamp, rep.R.twistClamp), wrist: Math.max(rep.L.wristClamp, rep.R.wristClamp) } };
  }
}

export interface ClipAudit {
  clip: string;
  frames: number;
  maxBox: number;
  maxTable: number;
  maxHands: number;
  maxSelf: number;
  maxSleeveBox: number;
  maxSleeveTable: number;
  maxTwistClamp: number;
  maxWristClamp: number;
  /** Largest per-frame change (60 Hz) of any finger/thumb joint (deg), of a wrist position (m) and of a
   *  hand's orientation (deg): the snapping check. */
  maxJointStep: number;
  maxWristStep: number;
  maxTurnStep: number;
}

/** Sample a clip at `hz` and audit every frame. */
export function auditClip(m: Measurer, clip: Clip, hz = 60): { audit: ClipAudit; frames: FrameMeasure[] } {
  const n = Math.max(2, Math.ceil(clip.duration * hz) + 1);
  let prev: SceneFrame | null = null;
  const prevQ = { L: new THREE.Quaternion(), R: new THREE.Quaternion() };
  const a: ClipAudit = { clip: clip.name, frames: n, maxBox: -Infinity, maxTable: -Infinity, maxHands: -Infinity, maxSelf: -Infinity, maxSleeveBox: -Infinity, maxSleeveTable: -Infinity, maxTwistClamp: 0, maxWristClamp: 0, maxJointStep: 0, maxWristStep: 0, maxTurnStep: 0 };
  const frames: FrameMeasure[] = [];
  for (let i = 0; i < n; i++) {
    const f = clip.sample((i / (n - 1)) * clip.duration);
    const r = m.measure(f);
    frames.push(r);
    a.maxBox = Math.max(a.maxBox, r.box); a.maxTable = Math.max(a.maxTable, r.table); a.maxHands = Math.max(a.maxHands, r.hands); a.maxSelf = Math.max(a.maxSelf, r.self); a.maxSleeveBox = Math.max(a.maxSleeveBox, r.sleeveBox); a.maxSleeveTable = Math.max(a.maxSleeveTable, r.sleeveTable);
    a.maxTwistClamp = Math.max(a.maxTwistClamp, r.clamp.twist); a.maxWristClamp = Math.max(a.maxWristClamp, r.clamp.wrist);
    for (const s of ['L', 'R'] as const) {
      const q = m.h.arm(s === 'R' ? 1 : -1).skeleton.bones.hand.getWorldQuaternion(new THREE.Quaternion());
      if (prev) {
        a.maxJointStep = Math.max(a.maxJointStep, poseDistance(prev[s].pose, f[s].pose));
        a.maxWristStep = Math.max(a.maxWristStep, prev[s].wrist.distanceTo(f[s].wrist));
        a.maxTurnStep = Math.max(a.maxTurnStep, (prevQ[s].angleTo(q) * 180) / Math.PI);
      }
      prevQ[s].copy(q);
    }
    prev = f;
  }
  return { audit: a, frames };
}
