import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTE, routeAt, TABLE_POSES } from '../src/scene/route';
import { carrierFor, cameraFor, tableField } from '../src/scene/director';
import { tablePose, presentPose, boxStaging } from '../src/props/box';
import { PROP, TABLE } from '../src/scene/plan';

describe('camera route', () => {
  it('starts at the entrance and ends at the table lean pose', () => {
    const a = routeAt(0).pos, b = routeAt(1).pos;
    expect(a.distanceTo(new THREE.Vector3(...ROUTE[0].pos))).toBeLessThan(1e-6);
    expect(b.distanceTo(new THREE.Vector3(...TABLE_POSES.lean.pos))).toBeLessThan(1e-6);
  });

  it('is continuous (no jumps between samples)', () => {
    let prev = routeAt(0).pos.clone();
    for (let i = 1; i <= 400; i++) {
      const p = routeAt(i / 400).pos;
      expect(p.distanceTo(prev)).toBeLessThan(0.05);
      prev = p.clone();
    }
  });

  it('approach end matches the following table pose (no cut)', () => {
    const end = cameraFor('approach', 9, 1, false, 0, 0, boxStaging()).pos;
    const next = cameraFor('handsIn', 0, 0, false, 0, 0, boxStaging()).pos;
    expect(end.distanceTo(next)).toBeLessThan(0.011);
  });
});

describe('prop ownership', () => {
  it('Object3D.attach preserves the world transform at transfer (table -> carrier -> table)', () => {
    const scene = new THREE.Scene();
    const table = new THREE.Group(); table.position.set(0.3, 0, -0.2); table.rotation.y = 0.4;
    const carrier = new THREE.Group();
    scene.add(table, carrier);
    const box = new THREE.Group();
    table.add(box);
    box.position.set(0.1, 0.76, 0.05);
    scene.updateMatrixWorld(true);
    const before = box.matrixWorld.clone();
    box.getWorldPosition(carrier.position); box.getWorldQuaternion(carrier.quaternion);
    carrier.updateMatrixWorld(true);
    carrier.attach(box);
    scene.updateMatrixWorld(true);
    expect(box.matrixWorld.equals(before) || box.matrixWorld.elements.every((v, i) => Math.abs(v - before.elements[i]) < 1e-9)).toBe(true);
    carrier.position.y += 0.2;
    scene.updateMatrixWorld(true);
    const moved = box.matrixWorld.clone();
    table.attach(box);
    scene.updateMatrixWorld(true);
    expect(box.matrixWorld.elements.every((v, i) => Math.abs(v - moved.elements[i]) < 1e-9)).toBe(true);
  });

  it('the carrier path starts and ends exactly at the table rest pose', () => {
    const tp = tablePose();
    expect(carrierFor('lift', 0, 0, 0, boxStaging()).pos.distanceTo(tp.pos)).toBeLessThan(1e-9);
    expect(carrierFor('place', 1, 0, 0, boxStaging()).pos.distanceTo(tp.pos)).toBeLessThan(1e-9);
    expect(carrierFor('lift', 1, 0, 0, boxStaging()).pos.distanceTo(presentPose().pos)).toBeLessThan(1e-9);
  });

  it('the resting box sits on the runner, not inside the table', () => {
    expect(PROP.rest.y).toBeGreaterThanOrEqual(TABLE.h + 0.004 - 1e-9);
    expect(tableField(new THREE.Vector3(PROP.rest.x, PROP.rest.y + 0.01, PROP.rest.z), 0.005)).toBeLessThanOrEqual(0);
  });

});
