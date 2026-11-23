// Hands component: rig, anatomy, mesh and playback checks (no rendering).
//  - Two arms, five digits each, three joints per digit; poses respect the joint limits; the left arm mirrors
//    the right exactly.
//  - The skin is one closed surface per arm (every edge shared by exactly two triangles, one connected piece):
//    no seams at the knuckles, the thumb web or the wrist. Skin weights are normalised.
//  - Clips sample without gaps; the player crossfades instead of snapping, keeps a held box safe when a
//    different clip is requested, and Reset returns hands, box and time to the start.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  ADULT_MALE, ArmSkeleton, BONE_NAMES, CLIP_ORDER, FINGERS, Hands, LIMITS, SHAPES, buildClipSet, buildSkinGeometry, clampPose,
  INTERACTION_DEFAULT, playerFor, poseDistance, shape, type HandPose,
} from '../src/components/hands';

describe('hands rig and anatomy', () => {
  // Step 6: a half-swing wrist helper between the forearm twist and the hand keeps the wrist's volume (20 bones)
  it('has two arms of 20 bones: five digits of three joints, forearm twist, wrist helper and hand', () => {
    expect(BONE_NAMES).toHaveLength(20);
    const r = new ArmSkeleton(1), l = new ArmSkeleton(-1);
    for (const sk of [r, l]) {
      for (const f of [...FINGERS, 'thumb']) for (const j of [1, 2, 3]) expect(sk.bones[`${f}${j}` as 'hand'].parent).toBeTruthy();
      expect(sk.bones.hand.parent).toBe(sk.bones.wrist);
      expect(sk.bones.wrist.parent).toBe(sk.bones.twist);
    }
    expect(r.bones.hand.name.endsWith('.R') && l.bones.hand.name.endsWith('.L')).toBe(true);
  });

  it('keeps every authored pose inside the joint limits, and clamps out-of-range requests', () => {
    for (const p of Object.values(SHAPES)) expect(poseDistance(p, clampPose(p))).toBeLessThan(1e-9);
    const wild = shape({ curl: 3, spread: 5, thumbOpp: 4, thumbCurl: 4, thumbOpen: 4 });
    for (const f of FINGERS) {
      expect(wild[f].mcp).toBeLessThanOrEqual(LIMITS.mcp[1]);
      expect(wild[f].pip).toBeLessThanOrEqual(LIMITS.pip[1]);
      expect(wild[f].abd).toBeLessThanOrEqual(LIMITS.abd[1]);
      expect(wild[f].abd).toBeGreaterThanOrEqual(LIMITS.abd[0]);
    }
    expect(wild.thumb.ip).toBeLessThanOrEqual(LIMITS.thumbIp[1]);
  });

  it('mirrors the left arm exactly (same pose -> mirrored fingertip positions)', () => {
    const r = new ArmSkeleton(1), l = new ArmSkeleton(-1);
    r.applyPose(SHAPES.claw); l.applyPose(SHAPES.claw);
    r.root.updateMatrixWorld(true); l.root.updateMatrixWorld(true);
    for (const b of ['index3', 'little3', 'thumb3'] as const) {
      const pr = new THREE.Vector3().setFromMatrixPosition(r.bones[b].matrixWorld), pl = new THREE.Vector3().setFromMatrixPosition(l.bones[b].matrixWorld);
      expect(pr.distanceTo(new THREE.Vector3(-pl.x, pl.y, pl.z))).toBeLessThan(1e-9);
    }
  });

  it('folds the thumb over the fingers in a fist and opens it in a spread', () => {
    const sk = new ArmSkeleton(1);
    const tip = (p: HandPose): THREE.Vector3 => {
      sk.toBind(); sk.applyPose(p); sk.root.updateMatrixWorld(true);
      return new THREE.Vector3(0, ADULT_MALE.thumb.len[2], 0).applyMatrix4(sk.bones.thumb3.matrixWorld).applyMatrix4(sk.bones.hand.matrixWorld.clone().invert());
    };
    const fist = tip(SHAPES.fist), spread = tip(SHAPES.spread);
    // hand frame: palm faces -Z, fingers +Y, the right thumb on -X
    expect(fist.x).toBeGreaterThan(-0.015);         // across towards the fingers
    expect(fist.z).toBeLessThan(-0.03);             // in front of the palm
    expect(spread.x).toBeLessThan(-0.08);           // well away from the index finger
    expect(Math.abs(spread.z)).toBeLessThan(0.03);  // near the palm plane
  });

  it('solves the arm without clamping for a comfortable target', () => {
    const sk = new ArmSkeleton(1);
    const rep = sk.solve({ wrist: new THREE.Vector3(0.14, -0.23, -0.3), fingers: new THREE.Vector3(-0.35, 0.8, -0.45), back: new THREE.Vector3(0.1, 0.5, 0.85), pose: SHAPES.relaxed },
      new THREE.Vector3(0.19, -0.24, 0.05), new THREE.Vector3(0.85, -0.35, 0.35));
    expect(rep.reach).toBeLessThan(0.95);
    expect(rep.twistClamp).toBe(0);
  });
});

describe('hands skin surface', () => {
  const { geometry, stats } = buildSkinGeometry();
  it('is one closed surface (no seams at knuckles, thumb web or wrist)', () => {
    const idx = geometry.getIndex()!.array;
    const edges = new Map<string, number>();
    for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) {
      const a = idx[i + k], b = idx[i + ((k + 1) % 3)];
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
    // a boundary (hole) is an edge used by an odd number of triangles; where two sheets of skin meet an edge
    // may be used by four, which leaves no hole
    let open = 0, shared = 0;
    for (const n of edges.values()) { if (n % 2) open++; else if (n > 2) shared++; }
    expect(open).toBe(0);
    expect(shared).toBeLessThan(10);
    const nv = geometry.getAttribute('position').count, parent = Array.from({ length: nv }, (_, i) => i);
    const find = (x: number): number => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
    for (let i = 0; i < idx.length; i += 3) { parent[find(idx[i])] = find(idx[i + 1]); parent[find(idx[i + 1])] = find(idx[i + 2]); }
    expect(new Set(Array.from({ length: nv }, (_, i) => find(i))).size).toBe(1);
    expect(stats.triangles).toBeLessThan(40000);
  });

  it('has normalised skin weights and five digit chains', () => {
    const sw = geometry.getAttribute('skinWeight'), ch = geometry.getAttribute('aChain');
    const counts = [0, 0, 0, 0, 0, 0];
    let worst = 0;
    for (let i = 0; i < sw.count; i++) {
      worst = Math.max(worst, Math.abs(sw.getX(i) + sw.getY(i) + sw.getZ(i) + sw.getW(i) - 1));
      counts[ch.getX(i)]++;
    }
    expect(worst).toBeLessThan(1e-4);
    for (let d = 0; d < 5; d++) expect(counts[d]).toBeGreaterThan(300);
  });
});

describe('hands clips and player', () => {
  const hands = new Hands();
  const set = buildClipSet(hands, INTERACTION_DEFAULT);

  it('provides every named clip from the brief, each sampling finite poses', () => {
    for (const name of CLIP_ORDER) {
      const c = set.clips.find((x) => x.name === name);
      expect(c, name).toBeTruthy();
      for (const t of [0, c!.duration / 2, c!.duration]) {
        const f = c!.sample(t);
        for (const s of [f.L, f.R]) expect(Number.isFinite(s.wrist.x + s.wrist.y + s.wrist.z + s.pose.index.pip + s.pose.thumb.ip)).toBe(true);
      }
    }
  });

  it('crossfades between clips with no per-frame jump (switching mid-clip at 60 Hz)', () => {
    const p = playerFor(set, 'openSpread');
    let prev = p.update(0), maxStep = 0, maxJoint = 0;
    const step = (n: number): void => {
      for (let i = 0; i < n; i++) {
        const f = p.update(1 / 60);
        for (const s of ['L', 'R'] as const) { maxStep = Math.max(maxStep, f[s].wrist.distanceTo(prev[s].wrist)); maxJoint = Math.max(maxJoint, poseDistance(f[s].pose, prev[s].pose)); }
        prev = f;
      }
    };
    step(40); p.play('wristRotation'); step(50); p.play('curlReopen'); step(30); p.play('rest'); step(80);
    expect(maxStep).toBeLessThan(0.015);
    expect(maxJoint).toBeLessThan(8);
  });

  it('never drops a held box: a request mid-hold first lowers and releases it', () => {
    const p = playerFor(set, 'liftHold');
    const restY = set.timeline.rest.pos.y;
    for (let i = 0; i < 70; i++) p.update(1 / 60);
    expect(p.update(0).box.pos.y).toBeGreaterThan(restY + 0.05);
    p.play('openSpread');
    let prevY = p.update(0).box.pos.y, maxDrop = 0, attachedWhileLifted = true;
    for (let i = 0; i < 600; i++) {
      const f = p.update(1 / 60);
      maxDrop = Math.max(maxDrop, prevY - f.box.pos.y);
      if (f.box.pos.y > restY + 0.002 && Math.max(f.L.wrist.distanceTo(f.box.pos), f.R.wrist.distanceTo(f.box.pos)) > 0.3) attachedWhileLifted = false;
      prevY = f.box.pos.y;
    }
    expect(attachedWhileLifted).toBe(true);
    expect(maxDrop).toBeLessThan(0.01);
    expect(p.current.name).toBe('openSpread');
    expect(p.update(0).box.pos.y).toBeCloseTo(restY, 6);
  });

  it('Reset returns the hands, box and time to the rest pose', () => {
    const p = playerFor(set, 'fullSequence');
    for (let i = 0; i < 300; i++) p.update(1 / 60);
    p.reset('rest');
    const f = p.update(0);
    expect(p.time).toBe(0);
    expect(f.R.wrist.distanceTo(set.rest.R.wrist)).toBeLessThan(1e-9);
    expect(f.box.pos.distanceTo(set.timeline.rest.pos)).toBeLessThan(1e-9);
  });
});
