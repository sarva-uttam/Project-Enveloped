// Christmas main action: the soft ribbon's constant length and the sequence controller's continuity.
import { describe, expect, test } from 'vitest';
import * as THREE from 'three';
import { BOW_ANCHORED, SoftRibbon, bowKeys, pathLength, resample } from '../src/experiments/christmas-action/ribbon';
import { GIFT_SIZE } from '../src/experiments/christmas-action/gift';
import { MainAction, STAGES } from '../src/experiments/christmas-action/action';
import { Hands } from '../src/components/hands';

describe('soft ribbon (controlled deformation)', () => {
  test('resampling keeps the requested length with equal spacing', () => {
    const path = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, 0, 0), new THREE.Vector3(0.1, 0.2, 0)];
    const r = resample(path, 31, 0.3);
    expect(pathLength(r)).toBeCloseTo(0.3, 4);
    const gaps = r.slice(1).map((p, i) => p.distanceTo(r[i]));
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1e-3);
  });

  test('the bow keeps one length through every blend from tied to settled', () => {
    const rb = new SoftRibbon(bowKeys(GIFT_SIZE, 1), new THREE.MeshBasicMaterial(), 0.022, 120, BOW_ANCHORED);
    for (let u = 0; u <= 5; u += 0.05) {
      rb.update(u);
      expect(Math.abs(pathLength(rb.points) - rb.L) / rb.L).toBeLessThan(0.01);
    }
  });

  test('while anchored, the far end stays tucked under the lid', () => {
    const rb = new SoftRibbon(bowKeys(GIFT_SIZE, 1), new THREE.MeshBasicMaterial(), 0.022, 120, BOW_ANCHORED);
    rb.update(0); const tucked = rb.points[rb.n - 1].clone();
    for (const u of [0.5, 1, 1.5, 2]) { rb.update(u); expect(rb.points[rb.n - 1].distanceTo(tucked)).toBeLessThan(0.003); }
  });

  test('once off the box the ribbon lies on or above the floor', () => {
    const rb = new SoftRibbon(bowKeys(GIFT_SIZE, 1), new THREE.MeshBasicMaterial(), 0.022, 120, BOW_ANCHORED);
    for (const u of [3, 4, 4.5, 5]) { rb.update(u); expect(Math.min(...rb.points.map((p) => p.y))).toBeGreaterThan(-0.001); }
  });
});

describe('sequence controller', () => {
  const hands = new Hands();
  const action = new MainAction(hands);
  const camera = new THREE.PerspectiveCamera(84, 384 / 832, 0.05, 200);
  // the guest arrives at the edge of point 2, facing away from the fire
  action.start({ pos: new THREE.Vector3(0.4, 1.6, -3.8), yaw: 2.8, pitch: 0.1, fov: 84 });

  test('stages run in order and add up to the duration', () => {
    const times = STAGES.map((s) => action.at[s]);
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

  test('the head turns towards the gift while the body frame (and so the arms) stays put', () => {
    const yawsBody: number[] = [], yawsCam: number[] = [];
    for (let t = action.at.notice; t < action.at.withdraw; t += 0.05) {
      action.apply(t, camera, t);
      yawsBody.push(new THREE.Euler().setFromQuaternion(hands.group.quaternion, 'YXZ').y);
      yawsCam.push(camera.rotation.y);
    }
    const span = (a: number[]): number => Math.max(...a) - Math.min(...a);
    expect(span(yawsBody)).toBeLessThan(1e-6);
    expect(span(yawsCam)).toBeGreaterThan(0.9);
  });

  test('while pinched, the ribbon end stays at the fingertips', () => {
    const pl = (action as unknown as { pinchLocal: THREE.Vector3 }).pinchLocal;
    let gap = 0;
    for (let t = action.at.pull; t < action.at.clear + action.cfg.timing.clear * 0.6; t += 0.05) {
      action.apply(t, camera, t); action.gift.root.updateMatrixWorld(true);
      const pinch = pl.clone().applyMatrix4(hands.right.skeleton.bones.hand.matrixWorld);
      gap = Math.max(gap, pinch.distanceTo(action.ribbon.end.clone().applyMatrix4(action.ribbon.mesh.matrixWorld)));
    }
    expect(gap).toBeLessThan(0.01);
  });

  test('the settled ribbon does not lie under the placed lid', () => {
    action.apply(action.duration, camera, 0); action.gift.root.updateMatrixWorld(true);
    const inv = action.gift.lid.matrixWorld.clone().invert(), s = action.gift.s;
    const inside = action.ribbon.points.filter((p) => { const q = p.clone().applyMatrix4(action.ribbon.mesh.matrixWorld).applyMatrix4(inv); return Math.abs(q.x) < s.w / 2 + 0.008 && Math.abs(q.z) < s.d / 2 + 0.008 && q.y < s.lidH + 0.005; });
    expect(inside.length).toBe(0);
  });

  test('closing returns the seated guest to face the fireplace with box and lid on the floor', () => {
    action.closeT = action.closeDuration;
    action.apply(action.duration, camera, 0);
    expect(Math.abs(camera.rotation.y)).toBeLessThan(0.05);
    expect(camera.position.y).toBeLessThan(1);
    const box = new THREE.Vector3(), lid = new THREE.Vector3();
    action.gift.base.getWorldPosition(box); action.gift.lid.getWorldPosition(lid);
    expect(box.y).toBeLessThan(0.002); expect(lid.y).toBeLessThan(0.002);
    action.closeT = null;
  });
});
