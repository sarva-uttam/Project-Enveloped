// Merry Christmas template: the reveal (refinement direction, 16 November 2026). Staged in the live camera's
// frame (the camera is calm and seated; it never tracks the envelope):
//
//   flight   the envelope escapes the open box, curls through the scene with a golden trail, darts out at
//            the top right, drops back in from above and settles at a slight diagonal, flap side (the gold
//            wax seal) toward the guest, the flap still closed
//   extract  it inches toward the guest; the flap swings up and BACK (behind the opening, never over the
//            letter); the folded letter slides up out of the envelope's top and clears it; the letter lifts
//            free while the envelope sinks away below the frame (into the guest's lap, off screen)
//   unfold   the letter turns square to the guest and unfolds (top third, then bottom third) with a magical
//            rise and a small dip, then glides toward the guest along a gentle arc, growing as it nears, to
//            the exact place where the reading paper will lie (refinement direction, 17 November 2026: the same
//            letter travels from the scene into the reading view; no excursion out of the frame)
//   arrive   the 3D letter rests on that rectangle: same frame, corners, colours and text (its face is drawn
//            from the reading paper's measured layout, letter.ts measureHandover). The live HTML paper fades in
//            over its aligned double in a fifth of a second, then the 3D letter is hidden; the room dims only
//            once the paper is opaque (no grey-to-cream step, no size jump, no gap, no offset second letter)
//
// The box was lowered out of the frame by the hands at the start of the flight (experience.ts).
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';
import type { Beat } from './timeline';
import { Envelope, FoldedLetter, Trail, ENV, LETTER } from './envelope';
import type { SelectedGift } from './gift';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const ease = (k: number): number => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
const win = (k: number, a: number, b: number): number => ease((k - a) / (b - a));
const bell = (k: number, a: number, b: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, (k - a) / (b - a))));

/** Settle and reading proportions (fractions of the screen width). */
export const REVEAL = { envSpan: 0.52, letterSpan: 0.62, diagonal: 0.14, inch: 0.06 } as const;
/** The handover inside the arrive beat (fractions of k): the HTML paper fades in over [fade0, fade1]; the room
 *  dims after it is opaque. */
export const HANDOVER = { fade0: 0.42, fade1: 0.62, dim0: 0.66 } as const;
/** Where the reading paper lies on screen (NDC): the left and right of its framed edge and its framed top. Set
 *  by the page from the live layout (default: the 384 x 832 reference portrait). */
export interface HandoverRect { x0: number; x1: number; yTop: number }

interface Frame { E: THREE.Vector3; f: THREE.Vector3; r: THREE.Vector3; u: THREE.Vector3; q: THREE.Quaternion; tx: number; ty: number }
export interface RevealState { enter: number; dim: number }
const DEFAULT_RECT: HandoverRect = { x0: -0.917, x1: 0.917, yTop: 1 - (2 * 121) / 832 };

export class Reveal {
  readonly envelope: Envelope;
  readonly letter: FoldedLetter;
  readonly trail: Trail;
  /** Diagnostics for the checks: letter-envelope separation (m), whether each is shown. */
  readonly diag = { separation: 0, envelopeShown: false, letterShown: false, fold: 0, letterNdcY: 0, letterRect: [0, 0, 0, 0] as number[] };
  /** The reading paper's screen rectangle (page.ts sets it from the measured layout on load and resize). */
  rect: HandoverRect = { ...DEFAULT_RECT };

  constructor(kit: Kit, private readonly scene: THREE.Scene, private readonly gift: SelectedGift) {
    this.envelope = new Envelope(kit);
    this.letter = new FoldedLetter(kit);
    this.trail = new Trail(kit);
    scene.add(this.trail.points);
    this.home();
  }

  /** At rest: the envelope lies face up inside the closed box, the folded letter inside the envelope. */
  home(): void {
    const e = this.envelope;
    if (e.root.parent !== this.gift.inside) this.gift.inside.add(e.root);
    e.root.position.set(0, ENV.t / 2 + 0.002, 0.004); e.root.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    e.root.scale.setScalar(1); e.setFlap(0); e.setGlow(0); e.root.visible = true;
    if (this.letter.root.parent !== e.root) e.root.add(this.letter.root);
    this.letter.root.position.set(0, 0, 0.0005); this.letter.root.quaternion.identity(); this.letter.setFold(0); this.letter.root.visible = true;
    this.trail.reset();
    Object.assign(this.diag, { separation: 0, envelopeShown: false, letterShown: false, fold: 0 });
  }

  private frame(cam: THREE.PerspectiveCamera): Frame {
    const E = cam.position.clone(), f = cam.getWorldDirection(V());
    const r = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, f.clone().negate()));
    const ty = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    return { E, f, r, u, q, tx: ty * cam.aspect, ty };
  }
  /** The 3D letter's resting pose at the handover: square to the camera, its framed width spanning the paper's
   *  width on screen and its framed top on the paper's top. */
  private handoverPose(F: Frame): { pos: THREE.Vector3; d: number } {
    const R = this.rect, d = LETTER.w / (F.tx * (R.x1 - R.x0));
    const cx = ((R.x0 + R.x1) / 2) * F.tx * d, top = R.yTop * F.ty * d;
    return { pos: this.at(F, cx, top - LETTER.h / 2, d), d };
  }
  private at(F: Frame, x: number, y: number, z: number): THREE.Vector3 { return F.E.clone().addScaledVector(F.r, x).addScaledVector(F.u, y).addScaledVector(F.f, z); }

  /** Pose the reveal for (beat, k). Returns the reading letter's entry (0..1) and the room dim. */
  pose(beat: Beat, k: number, cam: THREE.PerspectiveCamera, time: number): RevealState {
    const order: Beat[] = ['flight', 'extract', 'unfold', 'arrive', 'reading', 'lower', 'ending'];
    if (!order.includes(beat)) { this.home(); return { enter: 0, dim: 0 }; }
    const e = this.envelope, L = this.letter;
    const F = this.frame(cam);
    const dEnv = ENV.w / (REVEAL.envSpan * 2 * F.tx);
    const settle = this.at(F, 0, -0.03, dEnv);
    const qDiag = F.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), REVEAL.diagonal));
    if (beat === 'flight' || beat === 'extract' || beat === 'unfold') {
      if (e.root.parent !== this.scene) this.scene.add(e.root);
    }
    if (beat === 'flight') {
      const start = this.gift.inside.localToWorld(V(0, ENV.t, 0));
      const path = (kk: number): THREE.Vector3 => {
        if (kk < 0.14) return start.clone().lerp(this.at(F, 0.02, -0.08, 0.5), ease(kk / 0.14)).add(V(0, 0.06 * Math.sin(Math.PI * kk / 0.14), 0));
        if (kk < 0.5) return new THREE.CatmullRomCurve3([this.at(F, 0.02, -0.08, 0.5), this.at(F, 0.12, 0, 0.55), this.at(F, -0.13, 0.04, 0.55), this.at(F, 0.09, 0.14, 0.6)], false, 'centripetal').getPoint(ease((kk - 0.14) / 0.36));
        if (kk < 0.6) return this.at(F, 0.09, 0.14, 0.6).lerp(this.at(F, 0.42, 0.62, 0.8), ease((kk - 0.5) / 0.1));
        const top = this.at(F, -0.04, 0.62, dEnv + 0.04);
        if (kk < 0.64) return top;
        const dk = (kk - 0.64) / 0.36;
        return top.lerp(settle, 1 - (1 - dk) ** 3); // decelerating drop into the settle point
      };
      const spin = k < 0.6 ? (k / 0.6) * Math.PI * 4 : k < 0.64 ? 0 : (1 - ease((k - 0.64) / 0.36)) * Math.PI * 1.5;
      const calm = 1 - win(k, 0.64, 1);
      let q = qDiag.clone().slerp(F.q, calm).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(k * 9) * 0.5 * calm, spin, Math.sin(k * 13) * 0.35 * calm)));
      if (k < 0.14) q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)).premultiply(this.gift.root.quaternion).slerp(q, ease(k / 0.14));
      e.root.position.copy(path(k)); e.root.quaternion.copy(q); e.root.visible = true; e.setFlap(0);
      e.setGlow(0.75 * bell(k, 0.02, 0.98) + 0.2 * win(k, 0.8, 1));
      const samples: THREE.Vector3[] = [];
      for (let i = 0; i < 24; i++) { const kk = k - (i / 24) * 0.09; if (kk > 0.02 && !(kk > 0.6 && kk < 0.64)) samples.push(path(kk)); }
      this.trail.setFromPath(samples, 1 - win(k, 0.85, 1), time);
      this.letterInEnvelope();
      Object.assign(this.diag, { separation: 0, envelopeShown: true, letterShown: false, fold: 0 });
      return { enter: 0, dim: 0 };
    }
    if (beat === 'extract') {
      this.trail.reset();
      const d = dEnv - REVEAL.inch * ease(k / 0.3);
      const base = this.at(F, 0, -0.03, d);
      const sink = Math.max(0, (k - 0.72) / 0.28);
      const envPos = base.clone().addScaledVector(F.u, -0.34 * sink * sink);
      const envQ = qDiag.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.5 * sink));
      e.root.position.copy(envPos); e.root.quaternion.copy(envQ); e.root.visible = sink < 1;
      e.setFlap(win(k, 0.18, 0.42)); e.setGlow(0.2 * (1 - win(k, 0, 0.4)));
      // the folded letter: slides up out of the envelope (envelope frame), then lifts free in the camera frame
      const ph = LETTER.h / 3;
      const slide = win(k, 0.38, 0.72) * (ENV.h / 2 + ph / 2 + 0.012);
      if (L.root.parent !== this.scene) this.scene.add(L.root);
      const inEnv = V(0, slide, 0.0005).applyQuaternion(qDiag).add(base);
      const sep = win(k, 0.66, 1);
      const pos = inEnv.addScaledVector(F.u, 0.035 * sep).addScaledVector(F.f, -0.04 * sep);
      L.root.position.copy(pos); L.root.quaternion.copy(qDiag); L.root.visible = true; L.root.scale.setScalar(1); L.setFold(0);
      Object.assign(this.diag, { separation: pos.distanceTo(envPos), envelopeShown: e.root.visible, letterShown: true, fold: 0 });
      return { enter: 0, dim: 0 };
    }
    // after the extraction the envelope is out of the frame; it is set back in the box off screen
    this.envelopeAway();
    if (beat === 'unfold' || beat === 'arrive') {
      const ph = LETTER.h / 3;
      const dS = dEnv - REVEAL.inch;
      const p0 = this.at(F, 0, -0.03, dS).addScaledVector(V(0, ENV.h / 2 + ph / 2 + 0.012, 0).applyQuaternion(qDiag), 1).addScaledVector(F.u, 0.035).addScaledVector(F.f, -0.04);
      const dL = LETTER.w / (REVEAL.letterSpan * 2 * F.tx);
      const mid = this.at(F, 0, 0.8 * F.ty * dL - LETTER.h / 2, dL); // unfolded, its top stays inside the frame
      const ho = this.handoverPose(F);
      const pos = (kk: number): THREE.Vector3 => {
        if (kk < 0.5) return p0.clone().lerp(mid, ease(kk / 0.5)).addScaledVector(F.u, 0.03 * Math.sin((Math.PI * kk) / 0.5));
        if (kk < 0.62) return mid.clone().addScaledVector(F.u, -0.016 * Math.sin((Math.PI * (kk - 0.5)) / 0.12)); // the small magical dip
        // the glide toward the guest: a gentle sideways arc, growing as it nears (distance shrinks)
        const x = ease((kk - 0.62) / 0.38);
        return mid.clone().lerp(ho.pos, x).addScaledVector(F.r, 0.025 * Math.sin(Math.PI * x)).addScaledVector(F.u, 0.012 * Math.sin(Math.PI * x));
      };
      if (L.root.parent !== this.scene) this.scene.add(L.root);
      L.root.scale.setScalar(1);
      if (beat === 'unfold') {
        L.root.position.copy(pos(k));
        // turns square and unfolds; a slight tilt during the glide settles flat before the handover
        const tilt = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.05 * Math.sin(Math.PI * win(k, 0.62, 1)));
        L.root.quaternion.copy(qDiag.clone().slerp(F.q, ease(k / 0.5))).multiply(tilt);
        L.root.visible = true; L.setFold(win(k, 0.05, 0.6));
        const samples: THREE.Vector3[] = [];
        for (let i = 0; i < 20; i++) { const kk = k - (i / 20) * 0.12; if (kk > 0) samples.push(pos(kk).addScaledVector(F.u, -0.06)); }
        this.trail.setFromPath(samples, 0.75 * bell(k, 0.08, 1), time);
        this.recordLetter(cam);
        Object.assign(this.diag, { separation: 1, envelopeShown: false, letterShown: true, fold: win(k, 0.05, 0.6) });
        return { enter: 0, dim: 0 };
      }
      // arrive: at rest on the paper's rectangle; the live paper fades in over it, then the 3D letter hides
      this.trail.reset();
      L.root.position.copy(ho.pos); L.root.quaternion.copy(F.q); L.setFold(1);
      const fade = win(k, HANDOVER.fade0, HANDOVER.fade1);
      L.root.visible = fade < 1;
      this.recordLetter(cam);
      Object.assign(this.diag, { separation: 1, envelopeShown: false, letterShown: L.root.visible, fold: 1 });
      return { enter: fade, dim: 0.6 * win(k, HANDOVER.dim0, 1) };
    }
    // reading, lower, ending: the live HTML letter is the reading surface; the 3D letter is hidden
    this.letterAway();
    this.trail.reset();
    Object.assign(this.diag, { separation: 1, envelopeShown: false, letterShown: false, fold: 1 });
    if (beat === 'reading') return { enter: 1, dim: 0.6 };
    if (beat === 'lower') return { enter: 1, dim: 0.6 * (1 - win(k, 0, 0.55)) };
    return { enter: 0, dim: 0 };
  }

  /** The 3D letter's projected rectangle (NDC: x0, y0, x1, y1; the unfolded face spans +-w/2, +-h/2 about its
   *  origin), for the handover checks. */
  private recordLetter(cam: THREE.PerspectiveCamera): void {
    const L = this.letter.root;
    L.updateMatrixWorld(true);
    const tl = L.localToWorld(V(-LETTER.w / 2, LETTER.h / 2, 0)).project(cam), br = L.localToWorld(V(LETTER.w / 2, -LETTER.h / 2, 0)).project(cam);
    this.diag.letterRect = [tl.x, br.y, br.x, tl.y];
    this.diag.letterNdcY = L.position.clone().project(cam).y;
  }

  private letterInEnvelope(): void {
    const L = this.letter;
    if (L.root.parent !== this.envelope.root) this.envelope.root.add(L.root);
    L.root.position.set(0, 0, 0.0005); L.root.quaternion.identity(); L.setFold(0); L.root.visible = true;
  }
  /** The envelope, its job done, rests back inside the box (which is out of the frame). */
  private envelopeAway(): void {
    const e = this.envelope;
    if (e.root.parent !== this.gift.inside) this.gift.inside.add(e.root);
    e.root.position.set(0, ENV.t / 2 + 0.002, 0.004); e.root.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    e.setFlap(1); e.setGlow(0);
  }
  /** The letter has left through the top of the frame (it is now the HTML reading letter). */
  private letterAway(): void { this.letter.root.visible = false; }
}
