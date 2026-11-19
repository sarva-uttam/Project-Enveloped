// Christmas main action: the soft ribbon's constant length and the sequence controller's continuity, contact,
// support and joint-limit behaviour.
import { describe, expect, test } from 'vitest';
import * as THREE from 'three';
import { BOW_ANCHORED, SoftRibbon, bowKeys, pathLength, resample, type RibbonRest } from '../src/experiments/christmas-action/ribbon';
import { GIFT_SIZE } from '../src/experiments/christmas-action/gift';
import { MainAction, STAGES } from '../src/experiments/christmas-action/action';
import { SEATED, lapTop } from '../src/experiments/christmas-action/seated';
import { BODY_DEFAULT, Hands } from '../src/components/hands';
import { Letter, READING } from '../src/experiments/christmas-action/letter';
import { ENV } from '../src/experiments/christmas-action/envelope';

/** A plausible resting place for unit tests of the ribbon alone (box frame: knee beyond the box's right side). */
const REST: RibbonRest = { knee: new THREE.Vector3(0.115, -0.01, -0.06), out: new THREE.Vector3(1, 0, 0), floorY: -0.54 };

describe('soft ribbon (controlled deformation)', () => {
  test('resampling keeps the requested length with equal spacing', () => {
    const path = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, 0, 0), new THREE.Vector3(0.1, 0.2, 0)];
    const r = resample(path, 31, 0.3);
    expect(pathLength(r)).toBeCloseTo(0.3, 4);
    const gaps = r.slice(1).map((p, i) => p.distanceTo(r[i]));
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1e-3);
  });

  test('the bow keeps one length through every blend from tied to settled', () => {
    const rb = new SoftRibbon(bowKeys(GIFT_SIZE, REST, 1), new THREE.MeshBasicMaterial(), 0.027, 140, BOW_ANCHORED);
    for (let u = 0; u <= 5; u += 0.05) {
      rb.update(u);
      expect(Math.abs(pathLength(rb.points) - rb.L) / rb.L).toBeLessThan(0.01);
    }
  });

  test('while anchored, the far end stays tucked under the lid', () => {
    const rb = new SoftRibbon(bowKeys(GIFT_SIZE, REST, 1), new THREE.MeshBasicMaterial(), 0.027, 140, BOW_ANCHORED);
    rb.update(0); const tucked = rb.points[rb.n - 1].clone();
    for (const u of [0.5, 1, 1.5, 2]) { rb.update(u); expect(rb.points[rb.n - 1].distanceTo(tucked)).toBeLessThan(0.003); }
  });

  test('loose fabric folds softly; the tied bow lies flat', () => {
    const rb = new SoftRibbon(bowKeys(GIFT_SIZE, REST, 1), new THREE.MeshBasicMaterial(), 0.027, 140, BOW_ANCHORED);
    rb.update(0); expect(rb.fold).toBe(0);
    rb.update(4); expect(rb.fold).toBeGreaterThan(0.2);
  });

  test('once off the box the ribbon lies on or above the floor', () => {
    const rb = new SoftRibbon(bowKeys(GIFT_SIZE, REST, 1), new THREE.MeshBasicMaterial(), 0.027, 140, BOW_ANCHORED);
    rb.floorY = REST.floorY;
    for (const u of [3, 4, 4.5, 5]) { rb.update(u); expect(Math.min(...rb.points.map((p) => p.y))).toBeGreaterThan(REST.floorY - 0.001); }
  });
});

describe('the letter (one continuous sheet)', () => {
  const rows = (L: Letter): THREE.Vector3[] => {
    const pos = (L.root.children[0] as THREE.Mesh).geometry.getAttribute('position') as THREE.BufferAttribute, out: THREE.Vector3[] = [];
    for (let i = 2; i < pos.count; i += 5) out.push(new THREE.Vector3().fromBufferAttribute(pos, i)); // centre column
    return out;
  };
  const length = (p: THREE.Vector3[]): number => p.slice(1).reduce((s, q, i) => s + q.distanceTo(p[i]), 0);

  test('takes the reading sheet\'s aspect at a fixed physical width, in panels that fit the envelope', () => {
    const L = new Letter(); L.resize(338, 1010);
    expect(L.w).toBe(READING.paperWidth);
    expect(L.h).toBeCloseTo(READING.paperWidth * (1010 / 338), 6);
    expect(L.panel).toBeLessThanOrEqual(READING.maxPanel);
    L.setUnfold(0, 0);
    const p = rows(L), ys = p.map((v) => v.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(ENV.h);
    expect(L.w).toBeLessThan(ENV.w);
  });

  test('lies flat for reading and keeps its length while folding and flexing', () => {
    const L = new Letter(); L.resize(338, 1010);
    L.setUnfold(1, 0);
    const flat = rows(L);
    expect(Math.max(...flat.map((v) => Math.abs(v.z)))).toBeLessThan(1e-6);
    expect(flat[0].y - flat[flat.length - 1].y).toBeCloseTo(L.h, 4);
    for (const [k, f] of [[0.3, 1.2], [0.7, 0.8], [0, 0]]) { L.setUnfold(k, f); expect(length(rows(L))).toBeCloseTo(L.h, 3); }
  });
});

describe('sequence controller', () => {
  const hands = new Hands();
  const action = new MainAction(hands);
  const camera = new THREE.PerspectiveCamera(84, 384 / 832, 0.05, 200);
  const T = action.cfg.timing, at = action.at;
  // the guest arrives at the edge of point 2, facing away from the fire
  action.start({ pos: new THREE.Vector3(0.4, 1.6, -3.8), yaw: 2.8, pitch: 0.1, fov: 84 });
  const world = (o: THREE.Object3D): THREE.Vector3 => { o.updateWorldMatrix(true, false); return o.getWorldPosition(new THREE.Vector3()); };

  test('the scene passes its own seated body to the hands and leaves the component default untouched', () => {
    expect(hands.body).toBe(action.cfg.body);
    expect(BODY_DEFAULT.shoulder).toEqual([0.2, -0.27, 0.1]);
  });

  test('stages run in order and add up to the duration', () => {
    const times = STAGES.map((s) => at[s]);
    expect(times.every((t, i) => i === 0 || t > times[i - 1])).toBe(true);
    expect(action.duration).toBeGreaterThan(times[times.length - 1]);
  });

  test('camera moves continuously through the whole action (no snaps between stages)', () => {
    let prev: { p: THREE.Vector3; q: THREE.Quaternion } | null = null, maxStep = 0, maxTurn = 0;
    for (let t = 0; t <= action.duration; t += 1 / 60) {
      action.apply(t, camera, t);
      const cur = { p: camera.position.clone(), q: camera.quaternion.clone() };
      if (prev) { maxStep = Math.max(maxStep, cur.p.distanceTo(prev.p)); maxTurn = Math.max(maxTurn, cur.q.angleTo(prev.q)); }
      prev = cur;
    }
    expect(maxStep).toBeLessThan(0.03);
    expect((maxTurn * 180) / Math.PI).toBeLessThan(3.5);
  });

  test('the seated eye stays at the close fireside seat (no retreat from the fireplace)', () => {
    for (const t of [at.warm, at.notice, at.place + T.place, at.pull, at.tremble, at.handoff]) {
      action.apply(t, camera, t);
      expect(camera.position.z).toBeCloseTo(action.cfg.seat.z, 6);
      expect(camera.position.y).toBeCloseTo(action.cfg.seat.eye, 6);
    }
  });

  test('the head turns towards the gift while the body frame (and so the arms) stays put', () => {
    const yawsBody: number[] = [], yawsCam: number[] = [];
    for (let t = at.notice; t < at.withdraw; t += 0.05) {
      action.apply(t, camera, t);
      yawsBody.push(new THREE.Euler().setFromQuaternion(hands.group.quaternion, 'YXZ').y);
      yawsCam.push(camera.rotation.y);
    }
    const span = (a: number[]): number => Math.max(...a) - Math.min(...a);
    expect(span(yawsBody)).toBeLessThan(1e-6);
    expect(span(yawsCam)).toBeGreaterThan(0.4);
  });

  test('contact precedes movement: the box stays on the floor until both hands have closed on it', () => {
    action.apply(at.lift - 1e-3, camera, 0);
    expect(world(action.gift.base).distanceTo(action.giftPose.pos)).toBeLessThan(1e-6);
    expect(hands.reports!.L.reach).toBeLessThan(1); expect(hands.reports!.R.reach).toBeLessThan(1);
    action.apply(at.grip - 1e-3, camera, 0);
    expect(world(action.gift.base).distanceTo(action.giftPose.pos)).toBeLessThan(1e-6);
  });

  test('after the carry the gift is supported on the lap, at thigh height, until the close', () => {
    const lapY = lapTop(SEATED, action.cfg.lap.z - action.gift.s.d / 2);
    for (const t of [at.place + T.place, at.pull, at.lidPlace, at.peer, at.handoff]) {
      action.apply(t, camera, 0);
      const b = world(action.gift.base);
      expect(b.y).toBeCloseTo(lapY, 3);
      expect(b.y).toBeGreaterThan(0.4);
    }
  });

  test('the ribbon pinch and the lid grip keep the right wrist within its limits', () => {
    let clamp = 0;
    for (let t = at.toTail; t < at.peer; t += 1 / 30) { action.apply(t, camera, 0); clamp = Math.max(clamp, hands.reports!.R.wristClamp); }
    expect(clamp).toBeLessThan(25);
    let pull = 0;
    for (let t = at.pinch; t < at.back; t += 1 / 30) { action.apply(t, camera, 0); pull = Math.max(pull, hands.reports!.R.wristClamp); }
    expect(pull).toBeLessThan(3);
  });

  test('while pinched, the ribbon end stays at the fingertips', () => {
    const pl = (action as unknown as { pinchLocal: THREE.Vector3 }).pinchLocal;
    let gap = 0;
    for (let t = at.pull; t < at.back; t += 0.05) {
      action.apply(t, camera, t); action.gift.root.updateMatrixWorld(true);
      const pinch = pl.clone().applyMatrix4(hands.right.skeleton.bones.hand.matrixWorld);
      gap = Math.max(gap, pinch.distanceTo(action.ribbon.end.clone().applyMatrix4(action.ribbon.mesh.matrixWorld)));
    }
    expect(gap).toBeLessThan(0.01);
  });

  test('the lid rests on the footstool beside the seat, and the settled ribbon is not under it', () => {
    action.apply(action.duration, camera, 0); action.gift.root.updateMatrixWorld(true);
    expect(world(action.gift.lid).y).toBeCloseTo(SEATED.stool.top, 4);
    const inv = action.gift.lid.matrixWorld.clone().invert(), s = action.gift.s;
    const inside = action.ribbon.points.filter((p) => { const q = p.clone().applyMatrix4(action.ribbon.mesh.matrixWorld).applyMatrix4(inv); return Math.abs(q.x) < s.w / 2 + 0.008 && Math.abs(q.z) < s.d / 2 + 0.008 && q.y < s.lidH + 0.005; });
    expect(inside.length).toBe(0);
  });

  test('closing returns the seated guest to face the fireplace with the box still on the lap', () => {
    action.closeT = action.closeDuration;
    action.apply(action.duration, camera, 0);
    expect(Math.abs(camera.rotation.y)).toBeLessThan(0.05);
    expect(camera.position.y).toBeLessThan(1);
    expect(world(action.gift.base).distanceTo(action.lapPose.pos)).toBeLessThan(1e-6);
    expect(world(action.gift.lid).y).toBeCloseTo(SEATED.stool.top, 4);
    action.closeT = null;
  });
});
