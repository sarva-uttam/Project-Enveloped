// Christmas room experiment 01: static batching. After the room is built, every static single-material mesh
// is baked into world space and merged with the others that share its material and shadow flags, so the
// room draws in a few hundred calls instead of well over a thousand (each merged mesh is also drawn once in
// the spot light's shadow pass). Animated or sorted pieces stay separate: flames (flicker, halos), the
// swaying hangings, the door leaf and everything mounted on it (doorPivot), transparent glass, instanced batches, points and multi-material meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Registry } from '../../render/registry';

export interface MergeReport { meshesBefore: number; mergedMeshes: number; groups: number }

function keep(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.name === 'flame' || p.name === 'hang' || p.name === 'doorPivot') return true;
  return false;
}

export function mergeStatic(root: THREE.Object3D, reg: Registry): MergeReport {
  root.updateMatrixWorld(true);
  const groups = new Map<string, { mat: THREE.Material; cast: boolean; receive: boolean; geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
  let before = 0;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return;
    before++;
    if (Array.isArray(m.material) || m.material.transparent || keep(m)) return;
    const g = m.geometry;
    if (!g.getAttribute('position') || !g.getAttribute('normal') || !g.getAttribute('uv')) return;
    const key = `${m.material.uuid}|${m.castShadow}|${m.receiveShadow}`;
    let entry = groups.get(key);
    if (!entry) { entry = { mat: m.material, cast: m.castShadow, receive: m.receiveShadow, geos: [], meshes: [] }; groups.set(key, entry); }
    const baked = (g.index ? g.toNonIndexed() : g.clone());
    for (const name of Object.keys(baked.attributes)) if (!['position', 'normal', 'uv'].includes(name)) baked.deleteAttribute(name);
    baked.applyMatrix4(m.matrixWorld);
    entry.geos.push(baked); entry.meshes.push(m);
  });
  let merged = 0;
  for (const e of groups.values()) {
    if (e.meshes.length < 2) { e.geos[0].dispose(); continue; }
    const geo = mergeGeometries(e.geos, false);
    e.geos.forEach((g) => g.dispose());
    if (!geo) continue; // incompatible attributes: leave these meshes as they were
    const mesh = new THREE.Mesh(reg.geometry(geo), e.mat);
    mesh.name = `merged:${e.mat.name}`; mesh.castShadow = e.cast; mesh.receiveShadow = e.receive;
    for (const m of e.meshes) m.removeFromParent();
    root.add(mesh);
    merged += e.meshes.length;
  }
  return { meshesBefore: before, mergedMeshes: merged, groups: groups.size };
}
