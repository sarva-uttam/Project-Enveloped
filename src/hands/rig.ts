// First-person arm rig: two-bone IK, forearm twist distribution, finger pose controls and a contact
// solve against a signed-distance "contact field".
//
// PORTED from Diva-2026 (sarva-uttam/Diva-2026, branch feature/couple-music-hud-fireworks @ 8e03b51,
// src/v3/chars/bloo/arms.ts). Changes: the character-specific bangles are removed, materials come from
// the active graphics treatment (src/hands/arms.ts), and the rig statistics are read from
// src/hands/rig-stats.json (copied from models/bloo_hands/v1/stats.json).
// Solver changes in the Stage 1 refinement (see docs/reviews/GRAPHICS-COMPARISON.md, "Hand-motion hitch"):
// the elbow hinge sign is fixed instead of switching per frame, and settleGrip() solves the contact grip
// (Stage 2: settleGrip() also offers a close-until-contact mode for wrap-around grips such as a handle)
// once at the final hand placement so the director can blend into it (no per-frame curl search).
// The mesh is Diva's "Bloo arms v1" (public/models/reference-hands/), used here as a PLACEHOLDER to
// prove the mechanism; production-hand approval is a separate owner decision.
import * as THREE from 'three';
import RIG from './rig-stats.json';


export type Side = 1 | -1; // +1 = right hand, -1 = left hand
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const D2R = Math.PI / 180;

/** Pose controls (all 0..1 unless noted). Curl order: index, middle, ring, little. */
export interface HandPose {
  curl: [number, number, number, number];
  /** Fan the fingers apart (+) or together (-), -1..1. */
  spread: number;
  /** Thumb rotates across toward the fingers / palm. */
  thumbOpp: number;
  thumbCurl: number;
  /** Thumb opens away from the index finger. */
  thumbOpen: number;
  /** Outer palm rolls in: the palm forms a shallow supporting bowl. */
  cup: number;
}

export const POSES: Record<'rest' | 'reach' | 'receive' | 'hold' | 'release' | 'open' | 'relaxed', HandPose> = {
  // soft staggered relaxed curl, never stiff or fully spread
  rest: { curl: [0.30, 0.36, 0.42, 0.50], spread: 0.0, thumbOpp: 0.30, thumbCurl: 0.30, thumbOpen: 0.15, cup: 0.25 },
  relaxed: { curl: [0.22, 0.27, 0.32, 0.38], spread: 0.05, thumbOpp: 0.2, thumbCurl: 0.2, thumbOpen: 0.25, cup: 0.25 },
  // empty reach: palms up and in, fingers softly curved
  reach: { curl: [0.16, 0.19, 0.23, 0.28], spread: 0.18, thumbOpp: 0.08, thumbCurl: 0.12, thumbOpen: 0.45, cup: 0.35 },
  // open enough to receive the bowl
  receive: { curl: [0.10, 0.12, 0.15, 0.19], spread: 0.22, thumbOpp: 0.0, thumbCurl: 0.08, thumbOpen: 0.6, cup: 0.45 },
  // starting point of the grip solve (the solve curls further until contact)
  hold: { curl: [0.12, 0.13, 0.15, 0.18], spread: -0.1, thumbOpp: 0.25, thumbCurl: 0.15, thumbOpen: 0.3, cup: 0.6 },
  release: { curl: [0.10, 0.11, 0.14, 0.18], spread: 0.25, thumbOpp: 0.0, thumbCurl: 0.06, thumbOpen: 0.65, cup: 0.3 },
  open: { curl: [0.03, 0.03, 0.05, 0.07], spread: 0.3, thumbOpp: 0.0, thumbCurl: 0.0, thumbOpen: 0.7, cup: 0.0 },
};

export function lerpPose(a: HandPose, b: HandPose, t: number): HandPose {
  const k = clamp01(t);
  const l = (x: number, y: number): number => x + (y - x) * k;
  return {
    curl: [l(a.curl[0], b.curl[0]), l(a.curl[1], b.curl[1]), l(a.curl[2], b.curl[2]), l(a.curl[3], b.curl[3])],
    spread: l(a.spread, b.spread), thumbOpp: l(a.thumbOpp, b.thumbOpp), thumbCurl: l(a.thumbCurl, b.thumbCurl),
    thumbOpen: l(a.thumbOpen, b.thumbOpen), cup: l(a.cup, b.cup),
  };
}

/** What the director asks of one arm this frame (world space). */
export interface ArmTarget {
  /** Wrist (hand-bone head) position. */
  wrist: THREE.Vector3;
  /** Hand frame: +Y toward the fingers, +Z out of the back of the hand. */
  q: THREE.Quaternion;
  pose: HandPose;
  /** 0..1: blend of the contact solve against `contact` (the grip forms progressively). */
  grip: number;
  /** Elbow pole direction (world). */
  pole: THREE.Vector3;
  /** Collision avoidance even without a grip (push-out and finger clearance only, no extra curl). */
  avoid?: boolean;
}

/** Collision query for the grip: penetration (m, > 0 = inside) of a sphere at a WORLD point. */
export type ContactField = (p: THREE.Vector3, r: number) => number;

const FINGERS = ['index', 'middle', 'ring', 'pinky'] as const;
type Finger = typeof FINGERS[number];
/** Joint ranges (degrees) at curl = 1, and per-finger stagger so the fingers never move as one comb. */
const CURL_MAX = [72, 92, 62];
const STAGGER: Record<Finger, number> = { index: 0.9, middle: 1.0, ring: 1.06, pinky: 1.12 };
const SPREAD_DEG: Record<Finger, number> = { index: -9, middle: -2, ring: 5, pinky: 11 };

/** Rest hand frame (authoring axes) in three.js: authoring (x, y, z) -> three (x, z, -y). */
const Q_A0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)));
const Q_A0_INV = Q_A0.clone().invert();

type Layout = Record<string, [number[], number[], number[]]>;
const LAYOUT = RIG.layout as unknown as Layout;
const RADII = RIG.radii as unknown as Record<string, number[]>;
export const ARM = {
  upper: 0.178, fore: 0.170,
  cuffEndY: RIG.cuff_end_y as number,
  palmContact: RIG.palm_contact as number[],
  palmSamples: RIG.palm_samples as unknown as [number[], number][],
} as const;

interface BoneInfo {
  bone: THREE.Bone;
  restQ: THREE.Quaternion; // local rest quaternion
  /** Bone's three-world rest quaternion expressed relative to the authoring frame (R_b = Q_A0^-1 Q_b0). */
  rb: THREE.Quaternion;
  /** Blender bone axes (X flexion, Y along, Z back) in this bone's LOCAL frame. */
  ax: { x: THREE.Vector3; y: THREE.Vector3; z: THREE.Vector3 };
  len: number;
}


export class ArmRig {
  readonly side: Side;
  readonly name: string;
  readonly bones: Record<string, BoneInfo> = {};
  readonly meshes: THREE.Mesh[] = [];
  /** Reach fraction of the last IK solve (> 1: the wrist target was out of reach and was clamped). */
  lastReach = 0;
  /** Wrist bend (deg) between forearm and hand in the last solve, and the twist given to the forearm. */
  lastWristBend = 0;
  lastTwist = 0;
  /** Max penetration (m) of finger/palm samples into the contact field after the last grip solve. */
  lastPenetration = -1;
  private root: THREE.Object3D;

  constructor(root: THREE.Object3D, side: Side) {
    this.side = side;
    this.name = side > 0 ? 'R' : 'L';
    this.root = root;
    root.updateMatrixWorld(true);
    const s = side;
    for (const key of Object.keys(LAYOUT)) {
      const bone = root.getObjectByName(`${key}.${this.name}`.replace(/\./g, '')) as THREE.Bone | undefined
        ?? root.getObjectByName(`${key}.${this.name}`) as THREE.Bone | undefined;
      if (!bone) throw new Error(`arm bone missing: ${key}.${this.name}`);
      const [h, t, z] = LAYOUT[key];
      const head = V(h[0] * s, h[1], h[2]), tail = V(t[0] * s, t[1], t[2]);
      const y = tail.clone().sub(head).normalize();
      let zh = V(z[0] * s, z[1], z[2]);
      zh = zh.sub(y.clone().multiplyScalar(zh.dot(y))).normalize();
      const x = new THREE.Vector3().crossVectors(y, zh).normalize();
      const qb0 = bone.getWorldQuaternion(new THREE.Quaternion());
      const toLocal = qb0.clone().invert().multiply(Q_A0);
      this.bones[key] = {
        bone, restQ: bone.quaternion.clone(), rb: Q_A0_INV.clone().multiply(qb0),
        ax: { x: x.applyQuaternion(toLocal).normalize(), y: y.clone().applyQuaternion(toLocal).normalize(), z: zh.applyQuaternion(toLocal).normalize() },
        len: tail.distanceTo(head),
      };
    }
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && !o.name.startsWith('Bangle')) this.meshes.push(m);
    });
  }

  b(key: string): THREE.Bone { return this.bones[key].bone; }

  /** Authoring-frame point (right-arm convention) mirrored for this side. */
  side3(p: number[]): THREE.Vector3 { return V(p[0] * this.side, p[1], p[2]); }

  /** Current world orientation of a bone's AUTHORING frame (x across, y along, z back). */
  authoringQ(key: string, out = new THREE.Quaternion()): THREE.Quaternion {
    const bi = this.bones[key];
    return bi.bone.getWorldQuaternion(out).multiply(bi.rb.clone().invert());
  }

  /** World position of a point given in the authoring frame of `key` (relative to the WRIST origin for
   *  hand-attached points: the authoring origin is the wrist for every bone). */
  handPoint(p: number[] | THREE.Vector3, out = new THREE.Vector3()): THREE.Vector3 {
    const hb = this.b('hand');
    const q = this.authoringQ('hand');
    const pv = Array.isArray(p) ? this.side3(p) : p;
    return out.copy(pv).applyQuaternion(q).add(hb.getWorldPosition(new THREE.Vector3()));
  }

  private setWorldQ(key: string, qAuthoring: THREE.Quaternion): void {
    const bi = this.bones[key];
    const qw = qAuthoring.clone().multiply(bi.rb);
    const pq = bi.bone.parent!.getWorldQuaternion(new THREE.Quaternion());
    bi.bone.quaternion.copy(pq.invert().multiply(qw));
  }

  /** Solve the arm to the target (no contact): IK + twist distribution + finger pose. */
  solveArm(shoulder: THREE.Vector3, t: ArmTarget): void {
    const L1 = ARM.upper, L2 = ARM.fore;
    const S = shoulder, W0 = t.wrist;
    const dv = W0.clone().sub(S);
    const dist = dv.length();
    this.lastReach = dist / (L1 + L2);
    const d = Math.min(L1 + L2 - 1e-4, Math.max(Math.abs(L1 - L2) + 0.02, dist));
    const dir = dv.normalize();
    const W = S.clone().addScaledVector(dir, d);
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const pole = t.pole.clone().sub(dir.clone().multiplyScalar(t.pole.dot(dir)));
    if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0);
    pole.normalize();
    const E = S.clone().addScaledVector(dir, a).addScaledVector(pole, h);
    // hand authoring frame
    const Xh = V(1, 0, 0).applyQuaternion(t.q), Yh = V(0, 1, 0).applyQuaternion(t.q);
    // upper arm: Y along, X = elbow hinge axis signed toward the hand's X (stable, no flips)
    const Yu = E.clone().sub(S).normalize();
    const Yf = W.clone().sub(E).normalize();
    let Xu = new THREE.Vector3().crossVectors(Yu, Yf);
    if (Xu.lengthSq() < 1e-6) Xu = Xh.clone().sub(Yu.clone().multiplyScalar(Xh.dot(Yu)));
    Xu.normalize();
    const xhp = Xh.clone().sub(Yf.clone().multiplyScalar(Xh.dot(Yf)));
    if (xhp.lengthSq() < 1e-6) xhp.copy(Xu);
    xhp.normalize();
    // Elbow hinge sign is fixed. The rig flexes about -X (as the fingers do in applyPose), so flexion
    // toward the palm side means X = -(Yu x Yf). Diva's solver negated X only when the hand's X disagreed
    // with it; along a reach whose forearm twist passes +-90 deg that choice switched branch in a single
    // frame and rolled the upper arm and forearm 180 deg (Stage 1 hitch, mid-reach and mid-withdraw), and
    // the unswitched branch bent the elbow mesh backwards. Twist is now taken up by the forearm bones only.
    Xu.negate();
    this.setWorldQ('upperarm', basisQ(Xu, Yu));
    // forearm twist spread: natural forearm X (upper arm X carried over the elbow) -> hand X
    const xn = Xu.clone().sub(Yf.clone().multiplyScalar(Xu.dot(Yf))).normalize();
    let th = Math.atan2(new THREE.Vector3().crossVectors(xn, xhp).dot(Yf), xn.dot(xhp));
    th = Math.max(-2.6, Math.min(2.6, th));
    this.lastTwist = th / D2R;
    this.setWorldQ('forearm', basisQ(xn.clone().applyAxisAngle(Yf, th * 0.35), Yf));
    this.setWorldQ('forearm.twist', basisQ(xn.clone().applyAxisAngle(Yf, th * 0.8), Yf));
    this.setWorldQ('hand', t.q);
    this.lastWristBend = Math.acos(Math.max(-1, Math.min(1, Yh.dot(Yf)))) / D2R;
    // the upper arm's head sits at the shoulder
    const ub = this.b('upperarm');
    ub.parent!.updateWorldMatrix(true, false);
    ub.position.copy(ub.parent!.worldToLocal(S.clone()));
    this.applyPose(t.pose);
    this.root.updateMatrixWorld(true);
  }

  /** Finger/thumb/palm controls -> local bone rotations (rest * delta about the Blender bone axes). */
  applyPose(p: HandPose, perFinger?: Partial<Record<Finger | 'thumb', number>>): void {
    const s = this.side;
    for (let i = 0; i < 4; i++) {
      const f = FINGERS[i];
      const c = perFinger?.[f] ?? p.curl[i] * STAGGER[f];
      for (let k = 0; k < 3; k++) {
        const bi = this.bones[`${f}.0${k + 1}`];
        // the distal joint follows the middle joint (coupled), slightly less on the index
        const ang = -c * CURL_MAX[k] * D2R * (k === 2 ? (f === 'index' ? 0.85 : 0.95) : 1);
        const q = bi.restQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(bi.ax.x, ang));
        if (k === 0) q.multiply(new THREE.Quaternion().setFromAxisAngle(bi.ax.z, -s * p.spread * SPREAD_DEG[f] * D2R));
        bi.bone.quaternion.copy(q);
      }
    }
    const tc = perFinger?.thumb ?? p.thumbOpp;
    const t1 = this.bones['thumb.01'], t2 = this.bones['thumb.02'], t3 = this.bones['thumb.03'];
    t1.bone.quaternion.copy(t1.restQ).multiply(new THREE.Quaternion().setFromAxisAngle(t1.ax.z, s * (p.thumbOpen * 22 - tc * 16) * D2R * (p.thumbOpen < 0 ? 1.5 : 1)))
      .multiply(new THREE.Quaternion().setFromAxisAngle(t1.ax.x, -(tc * 34 + p.thumbCurl * 6) * D2R))
      .multiply(new THREE.Quaternion().setFromAxisAngle(t1.ax.y, -s * tc * 28 * D2R));
    t2.bone.quaternion.copy(t2.restQ).multiply(new THREE.Quaternion().setFromAxisAngle(t2.ax.x, -(p.thumbCurl * 40 + tc * 8) * D2R));
    t3.bone.quaternion.copy(t3.restQ).multiply(new THREE.Quaternion().setFromAxisAngle(t3.ax.x, -(p.thumbCurl * 50 + tc * 6) * D2R));
    const po = this.bones['palm.outer'];
    po.bone.quaternion.copy(po.restQ).multiply(new THREE.Quaternion().setFromAxisAngle(po.ax.y, s * p.cup * 16 * D2R));
  }

  /** Sample spheres of one digit (world): joints, mid-segments and the fingertip pad. */
  digitSamples(f: Finger | 'thumb', out: { p: THREE.Vector3; r: number }[] = []): { p: THREE.Vector3; r: number }[] {
    out.length = 0;
    const keys = [`${f}.01`, `${f}.02`, `${f}.03`];
    const rad = RADII[f];
    for (let k = 0; k < 3; k++) {
      const bi = this.bones[keys[k]];
      bi.bone.updateWorldMatrix(true, false);
      const h = bi.bone.getWorldPosition(V());
      const dir = bi.ax.y.clone().transformDirection(bi.bone.matrixWorld);
      const r0 = rad[k] * 0.95, r1 = rad[k + 1] * 0.95;
      if (k > 0 || f === 'thumb') out.push({ p: h, r: r0 });
      out.push({ p: h.clone().addScaledVector(dir, bi.len * 0.5), r: (r0 + r1) / 2 });
      if (k === 2) out.push({ p: h.clone().addScaledVector(dir, bi.len - r1 * 0.6), r: r1 });
    }
    return out;
  }

  private digitPen(f: Finger | 'thumb', field: ContactField): number {
    let m = -1;
    for (const s of this.digitSamples(f, this._samp)) m = Math.max(m, field(s.p, s.r));
    return m;
  }
  private readonly _samp: { p: THREE.Vector3; r: number }[] = [];

  /** Max penetration of the palm sample spheres. */
  palmPen(field: ContactField): number {
    let m = -1;
    for (const [c, r] of ARM.palmSamples) m = Math.max(m, field(this.handPoint(c), r));
    return m;
  }

  /**
   * Contact solve, after solveArm(): push the hand out of the bowl along the palm normal until no palm
   * sample penetrates (re-solving the arm), then curl each finger and the thumb from the pose's values
   * up to `maxCurl` until they touch (binary search on the largest non-penetrating curl). `w` blends the
   * solved curls in (the grip forms progressively instead of snapping).
   */
  solveContact(shoulder: THREE.Vector3, t: ArmTarget, field: ContactField, w: number, frame?: THREE.Matrix4): void {
    if (w <= 0 && !t.avoid) return;
    w = Math.max(0, w);
    // steady hold: when the hand target relative to the held object (frame) and the weights are unchanged,
    // the previous solve is still exact; re-apply it instead of searching again
    let key = '';
    if (frame && w >= 1) {
      const inv = this._inv.copy(frame).invert();
      const lp = t.wrist.clone().applyMatrix4(inv);
      const lq = new THREE.Quaternion().setFromRotationMatrix(inv).multiply(t.q);
      key = [lp.x, lp.y, lp.z, lq.x, lq.y, lq.z, lq.w, t.pose.curl[0], t.pose.thumbOpp, t.pose.cup].map((v) => v.toFixed(5)).join(',');
      if (key === this._cacheKey && this._cacheWrist) {
        t.wrist.copy(this._cacheWrist).applyMatrix4(frame);
        this.solveArm(shoulder, t);
        this.applyPose(this._cachePose!, this._cachePer);
        this.root.updateMatrixWorld(true);
        return;
      }
    }
    // 1) the hand out of every solid it penetrates, along the field's gradient at the deepest sample
    //    (out of the bowl wall, up out of a tabletop), re-solving the arm each time
    const samples = (): { p: THREE.Vector3; r: number }[] => {
      const out = ARM.palmSamples.map(([c, r]) => ({ p: this.handPoint(c), r }));
      for (const f of [...FINGERS, 'thumb'] as const) {
        const ds = this.digitSamples(f, []);
        // digit roots move with the palm; while the grip is still forming (approach), whole fingers
        // count too, so an open hand is lifted clear of the tabletop instead of dragging through it
        if (w < 0.5) out.push(...ds); else out.push(ds[0], ds[1]);
      }
      return out;
    };
    for (let it = 0; it < 14; it++) {
      let worst = 0, wp: { p: THREE.Vector3; r: number } | null = null;
      for (const sm of samples()) { const pen = field(sm.p, sm.r); if (pen > worst) { worst = pen; wp = sm; } }
      if (!wp || worst <= 0.0002) break;
      const e = 0.0015, g = V(
        field(wp.p.clone().add(V(e, 0, 0)), wp.r) - field(wp.p.clone().add(V(-e, 0, 0)), wp.r),
        field(wp.p.clone().add(V(0, e, 0)), wp.r) - field(wp.p.clone().add(V(0, -e, 0)), wp.r),
        field(wp.p.clone().add(V(0, 0, e)), wp.r) - field(wp.p.clone().add(V(0, 0, -e)), wp.r));
      if (g.lengthSq() < 1e-12) g.set(0, 0, 1).applyQuaternion(t.q);
      t.wrist.addScaledVector(g.normalize().negate(), Math.min(0.03, worst + 0.0005));
      this.solveArm(shoulder, t);
    }
    // 2) fingers and thumb: the largest curl in [0, 1] that does not penetrate (binary search; the
    //    pose's own curl is the starting point, so an open hand only closes as far as the bowl allows)
    const per: Partial<Record<Finger | 'thumb', number>> = {};
    const TOL = 0.0003; // contact tolerance: touching counts as clear
    const pen = (f: Finger | 'thumb', c: number): number => { this.applyPose(t.pose, { ...per, [f]: c }); return this.digitPen(f, field); };
    const search = (f: Finger | 'thumb', c0: number): number => {
      const p0 = pen(f, c0);
      if (p0 <= TOL) {
        // clear: close further until the digit touches (largest clear curl)
        let lo = c0, hi = 1.0;
        for (let k = 0; k < 7; k++) { const mid = (lo + hi) / 2; if (pen(f, mid) > TOL) hi = mid; else lo = mid; }
        return lo;
      }
      // blocked at the pose: scan less curl (down to a slight hyperextension) and keep the best tested value
      let best = c0, bestPen = p0;
      for (let k = 1; k <= 8; k++) {
        const c = c0 - (c0 + 0.25) * (k / 8);
        const pc = pen(f, c);
        if (pc < bestPen) { best = c; bestPen = pc; }
        if (pc <= TOL) break;
      }
      return best;
    };
    for (let i = 0; i < 4; i++) {
      const f = FINGERS[i];
      const c0 = t.pose.curl[i] * STAGGER[f];
      const c = search(f, c0);
      per[f] = c < c0 ? c : c0 + (c - c0) * w; // blocked: open at once (never blended back into the bowl)
      // contact is not always monotonic in curl (a finger can pass under the foot): verify the blended
      // value and fall back to the searched one, then to the pose's own
      if (pen(f, per[f]!) > TOL) per[f] = pen(f, c) <= TOL ? c : (pen(f, c0) <= TOL ? c0 : c);
    }
    // thumb: if it touches the bowl even fully relaxed, it opens away (abducts) until clear first
    const tc0 = t.pose.thumbOpp;
    const pose0 = t.pose;
    this.applyPose(pose0, { ...per, thumb: 0 });
    if (this.digitPen('thumb', field) > 0) {
      // prefer folding in toward the index finger (the thumb then lies along the bowl's outer wall,
      // beside the rim); open away from the bowl only if folding cannot clear it
      let p2 = { ...pose0, curl: [...pose0.curl] as HandPose['curl'] };
      for (let k = 0; k < 9 && this.digitPen('thumb', field) > 0; k++) {
        p2.thumbOpen = p2.thumbOpen - 0.15;
        p2.thumbCurl = Math.min(0.5, p2.thumbCurl + 0.04);
        this.applyPose(p2, { ...per, thumb: 0 });
      }
      if (this.digitPen('thumb', field) > 0) {
        p2 = { ...pose0, curl: [...pose0.curl] as HandPose['curl'] };
        for (let k = 0; k < 8 && this.digitPen('thumb', field) > 0; k++) {
          p2.thumbOpen = Math.min(1.4, p2.thumbOpen + 0.15);
          this.applyPose(p2, { ...per, thumb: 0 });
        }
      }
      t.pose = p2;
    }
    const tcs = search('thumb', tc0);
    per.thumb = tcs < tc0 ? tcs : tc0 + (tcs - tc0) * w;
    if (pen('thumb', per.thumb) > TOL) per.thumb = pen('thumb', tcs) <= TOL ? tcs : tc0;
    this.applyPose(t.pose, per);
    this.root.updateMatrixWorld(true);
    let m = this.palmPen(field);
    for (const f of [...FINGERS, 'thumb'] as const) m = Math.max(m, this.digitPen(f, field));
    this.lastPenetration = m;
    this.lastDigits = per;
    if (key) {
      // cache the solved wrist relative to the frame so the next frame re-applies it exactly
      this._cacheKey = key;
      this._cacheWrist = t.wrist.clone().applyMatrix4(this._inv.copy(frame!).invert());
      this._cachePose = t.pose;
      this._cachePer = { ...per };
    } else this._cacheKey = '';
  }
  /**
   * Solve the contact grip once for a final hand placement and return it relative to `frame` (the held
   * object's world matrix): the wrist after push-out and a HandPose whose curls are the solved,
   * non-penetrating ones. The director then blends into and out of this pose, so the grip forms
   * smoothly instead of searching every frame (the per-frame search closed open fingers in the air,
   * then snapped them open as they reached the box: Stage 1 hitch).
   */
  settleGrip(shoulder: THREE.Vector3, t: ArmTarget, field: ContactField, frame: THREE.Matrix4, mode: 'bisect' | 'close' = 'bisect'): { wristLocal: THREE.Vector3; pose: HandPose; penetration: number } {
    const target: ArmTarget = { ...t, wrist: t.wrist.clone(), grip: 1, pose: t.pose };
    this._cacheKey = '';
    this.solveArm(shoulder, target);
    if (mode === 'close') this.closeOnto(shoulder, target, field);
    else this.solveContact(shoulder, target, field, 1);
    const per = this.lastDigits;
    const p = target.pose;
    const pose: HandPose = {
      curl: FINGERS.map((f, i) => (per[f] ?? p.curl[i] * STAGGER[f]) / STAGGER[f]) as HandPose['curl'],
      spread: p.spread, thumbOpp: per.thumb ?? p.thumbOpp, thumbCurl: p.thumbCurl, thumbOpen: p.thumbOpen, cup: p.cup,
    };
    const wristLocal = target.wrist.clone().applyMatrix4(this._inv.copy(frame).invert());
    return { wristLocal, pose, penetration: this.lastPenetration };
  }

  /**
   * Wrap-around contact (added for the lantern handle): push the palm and finger roots out of the solid,
   * then close each finger and the thumb from the pose's curl in small steps until it first touches, and
   * stop there. A bisection on "largest clear curl" can jump past a thin bar to a closed fist that clears
   * it; closing until first contact is what a real hand does around a handle.
   */
  private closeOnto(shoulder: THREE.Vector3, t: ArmTarget, field: ContactField): void {
    for (let it = 0; it < 14; it++) {
      this.applyPose(t.pose);
      this.root.updateMatrixWorld(true);
      const samples = ARM.palmSamples.map(([c, r]) => ({ p: this.handPoint(c), r }));
      for (const f of [...FINGERS, 'thumb'] as const) samples.push(this.digitSamples(f, [])[0]);
      let worst = 0, wp: { p: THREE.Vector3; r: number } | null = null;
      for (const sm of samples) { const pen = field(sm.p, sm.r); if (pen > worst) { worst = pen; wp = sm; } }
      if (!wp || worst <= 0.0002) break;
      const e = 0.0015, g = V(
        field(wp.p.clone().add(V(e, 0, 0)), wp.r) - field(wp.p.clone().add(V(-e, 0, 0)), wp.r),
        field(wp.p.clone().add(V(0, e, 0)), wp.r) - field(wp.p.clone().add(V(0, -e, 0)), wp.r),
        field(wp.p.clone().add(V(0, 0, e)), wp.r) - field(wp.p.clone().add(V(0, 0, -e)), wp.r));
      if (g.lengthSq() < 1e-12) g.set(0, 0, 1).applyQuaternion(t.q);
      t.wrist.addScaledVector(g.normalize().negate(), Math.min(0.03, worst + 0.0005));
      this.solveArm(shoulder, t);
    }
    const TOL = 0.0003, STEP = 0.02;
    const per: Partial<Record<Finger | 'thumb', number>> = {};
    const pen = (f: Finger | 'thumb', c: number): number => { this.applyPose(t.pose, { ...per, [f]: c }); return this.digitPen(f, field); };
    const close = (f: Finger | 'thumb', c0: number): number => {
      let c = c0;
      if (pen(f, c) > TOL) { while (c > -0.2 && pen(f, c) > TOL) c -= STEP; return c; } // blocked open: back off
      while (c + STEP <= 1 && pen(f, c + STEP) <= TOL) c += STEP;
      return c;
    };
    FINGERS.forEach((f, i) => { per[f] = close(f, t.pose.curl[i] * STAGGER[f]); });
    per.thumb = close('thumb', t.pose.thumbOpp);
    this.applyPose(t.pose, per);
    this.root.updateMatrixWorld(true);
    this.lastDigits = per;
    this.lastPenetration = this.penetration(field);
  }

  /** Max penetration (m) of palm and digit samples for the current pose. */
  penetration(field: ContactField): number {
    let m = this.palmPen(field);
    for (const f of [...FINGERS, 'thumb'] as const) m = Math.max(m, this.digitPen(f, field));
    return m;
  }

  private readonly _inv = new THREE.Matrix4();
  private _cacheKey = '';
  private _cacheWrist: THREE.Vector3 | null = null;
  private _cachePose: HandPose | null = null;
  private _cachePer: Partial<Record<Finger | 'thumb', number>> = {};
  lastDigits: Partial<Record<string, number>> = {};

  /** Development: penetration per digit and palm (mm) for the current pose. */
  penetrationReport(field: ContactField): Record<string, number> {
    const r: Record<string, number> = { palm: this.palmPen(field) * 1000 };
    for (const f of [...FINGERS, 'thumb'] as const) r[f] = this.digitPen(f, field) * 1000;
    return r;
  }

}

function basisQ(X: THREE.Vector3, Y: THREE.Vector3): THREE.Quaternion {
  const y = Y.clone().normalize();
  const x = X.clone().sub(y.clone().multiplyScalar(X.dot(y))).normalize();
  const z = new THREE.Vector3().crossVectors(x, y).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

/** Hand frame from a finger direction and a back-of-hand normal (both world). */
export function handFrame(fingers: THREE.Vector3, back: THREE.Vector3): THREE.Quaternion {
  const y = fingers.clone().normalize();
  const z = back.clone().sub(y.clone().multiplyScalar(back.dot(y))).normalize();
  const x = new THREE.Vector3().crossVectors(y, z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
