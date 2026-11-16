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
//            rise, a small dip, then sweeps up and out through the top of the frame
//   arrive   the HTML reading letter re-enters from the top and settles (letter.ts); the 3D letter is gone,
//            so the two are never on screen together (no doubled text, no ghosting, no size jump)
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
const easeOutBack = (k: number): number => { const x = Math.min(1, Math.max(0, k)), c = 1.25; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };

/** Settle and reading proportions (fractions of the screen width). */
export const REVEAL = { envSpan: 0.42, letterSpan: 0.62, diagonal: 0.14, inch: 0.06 } as const;

interface Frame { E: THREE.Vector3; f: THREE.Vector3; r: THREE.Vector3; u: THREE.Vector3; q: THREE.Quaternion; tx: number; ty: number }
export interface RevealState { enter: number; dim: number }

export class Reveal {
  readonly envelope: Envelope;
  readonly letter: FoldedLetter;
  readonly trail: Trail;
  /** Diagnostics for the checks: letter-envelope separation (m), whether each is shown. */
  readonly diag = { separation: 0, envelopeShown: false, letterShown: false, fold: 0, letterNdcY: 0 };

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
    if (beat === 'unfold') {
      const ph = LETTER.h / 3;
      const dS = dEnv - REVEAL.inch;
      const p0 = this.at(F, 0, -0.03, dS).addScaledVector(V(0, ENV.h / 2 + ph / 2 + 0.012, 0).applyQuaternion(qDiag), 1).addScaledVector(F.u, 0.035).addScaledVector(F.f, -0.04);
      const dL = LETTER.w / (REVEAL.letterSpan * 2 * F.tx);
      const pos = (kk: number): THREE.Vector3 => {
        if (kk < 0.55) return p0.clone().lerp(this.at(F, 0, 0.02, dL), ease(kk / 0.55)).addScaledVector(F.u, 0.03 * Math.sin((Math.PI * kk) / 0.55));
        if (kk < 0.7) return this.at(F, 0, 0.02 - 0.022 * Math.sin((Math.PI * (kk - 0.55)) / 0.15), dL);
        const x = (kk - 0.7) / 0.3;
        return this.at(F, 0, 0.02 + 0.95 * x * x, dL);
      };
      if (L.root.parent !== this.scene) this.scene.add(L.root);
      L.root.position.copy(pos(k)); L.root.quaternion.copy(qDiag.clone().slerp(F.q, ease(k / 0.5)));
      L.root.visible = true; L.setFold(win(k, 0.05, 0.62));
      const samples: THREE.Vector3[] = [];
      for (let i = 0; i < 20; i++) { const kk = k - (i / 20) * 0.12; if (kk > 0) samples.push(pos(kk).addScaledVector(F.u, -0.13)); }
      this.trail.setFromPath(samples, 0.8 * bell(k, 0.1, 1), time);
      const ndc = L.root.position.clone().project(cam);
      Object.assign(this.diag, { separation: 1, envelopeShown: false, letterShown: true, fold: win(k, 0.05, 0.62), letterNdcY: ndc.y });
      return { enter: 0, dim: 0.25 * win(k, 0.7, 1) }; // the room dims only as the letter leaves
    }
    // arrive, reading, lower, ending: the 3D letter has left; the HTML letter is the reading surface
    this.letterAway();
    this.trail.reset();
    Object.assign(this.diag, { separation: 1, envelopeShown: false, letterShown: false, fold: 1 });
    if (beat === 'arrive') return { enter: easeOutBack(k), dim: 0.25 + 0.35 * win(k, 0, 0.7) };
    if (beat === 'reading') return { enter: 1, dim: 0.6 };
    if (beat === 'lower') return { enter: 1, dim: 0.6 * (1 - win(k, 0, 0.55)) };
    return { enter: 0, dim: 0 };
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
