// Static batching for an assembled Christmas scene. Repeated decorations are built per component (each
// garland run, corner cluster, bowl and the tree has its own instanced bulbs, baubles and fronds), which is
// right for reviewing a component alone but costs one draw call per piece per component once assembled.
// After assembly, pieces that never move and share a geometry and material are combined:
//   - instanced meshes with the same geometry + material  -> one instanced mesh (instances re-based)
//   - plain meshes with the same material                  -> one merged mesh (transforms baked)
// Anything animated or interactive is excluded by the caller (door leaf, invitation box, lantern,
// candles), and gifts keep their own meshes. Bounds of every placed component are recorded BEFORE
// batching so the placement checks still see each component's full extent.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Kit } from '../scene/kit';

/** Per-kit cache of shared unit geometries (bulb, bauble, cap, frond...), so identical pieces in different
 *  components share one geometry and can be batched. */
const cache = new WeakMap<Kit, Map<string, THREE.BufferGeometry>>();
export function sharedGeometry(kit: Kit, key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let m = cache.get(kit);
  if (!m) cache.set(kit, (m = new Map()));
  let g = m.get(key);
  if (!g) { g = kit.reg.geometry(make()); m.set(key, g); }
  return g;
}

export interface BatchReport { instancedBefore: number; instancedAfter: number; meshesBefore: number; meshesAfter: number }

/** Batch the static pieces found under `members` into new meshes parented to `root`. */
export function batchStatic(kit: Kit, root: THREE.Object3D, members: THREE.Object3D[]): BatchReport {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const inst = new Map<string, THREE.InstancedMesh[]>(), plain = new Map<string, THREE.Mesh[]>();
  for (const mem of members) mem.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || Array.isArray(m.material) || o.name === 'flame') return;
    const flags = `${m.castShadow ? 1 : 0}${m.receiveShadow ? 1 : 0}`;
    if ((o as THREE.InstancedMesh).isInstancedMesh) {
      const k = `${m.geometry.uuid}:${m.material.uuid}:${flags}`;
      (inst.get(k) ?? inst.set(k, []).get(k)!).push(o as THREE.InstancedMesh);
    } else if (!(m as THREE.SkinnedMesh).isSkinnedMesh && m.geometry.attributes.uv && m.geometry.attributes.normal) {
      const k = `${m.material.uuid}:${flags}:${Object.keys(m.geometry.attributes).sort().join(',')}`;
      (plain.get(k) ?? plain.set(k, []).get(k)!).push(m);
    }
  });
  const r: BatchReport = { instancedBefore: 0, instancedAfter: 0, meshesBefore: 0, meshesAfter: 0 };
  const mtx = new THREE.Matrix4(), local = new THREE.Matrix4(), col = new THREE.Color();
  for (const list of inst.values()) {
    r.instancedBefore += list.length;
    if (list.length < 2) { r.instancedAfter++; continue; }
    const total = list.reduce((s, x) => s + x.count, 0);
    const first = list[0];
    const out = new THREE.InstancedMesh(first.geometry, first.material, total);
    out.name = first.name;
    out.castShadow = first.castShadow; out.receiveShadow = first.receiveShadow;
    out.layers.mask = first.layers.mask;
    const coloured = list.some((x) => x.instanceColor);
    let i = 0;
    for (const x of list) {
      local.multiplyMatrices(inv, x.matrixWorld);
      for (let k = 0; k < x.count; k++) {
        x.getMatrixAt(k, mtx);
        out.setMatrixAt(i, mtx.premultiply(local));
        if (coloured) out.setColorAt(i, x.instanceColor ? (x.getColorAt(k, col), col) : col.setRGB(1, 1, 1));
        i++;
      }
      x.removeFromParent();
    }
    out.instanceMatrix.needsUpdate = true;
    if (out.instanceColor) out.instanceColor.needsUpdate = true;
    out.computeBoundingSphere();
    root.add(out);
    r.instancedAfter++;
  }
  for (const list of plain.values()) {
    r.meshesBefore += list.length;
    if (list.length < 2) { r.meshesAfter++; continue; }
    const geos = list.map((x) => { local.multiplyMatrices(inv, x.matrixWorld); const g = x.geometry.index ? x.geometry.toNonIndexed() : x.geometry.clone(); return g.applyMatrix4(local); });
    // only attributes every geometry has (some carry extras, e.g. tangents)
    const keep = Object.keys(geos[0].attributes).filter((a) => geos.every((g) => g.attributes[a]));
    for (const g of geos) for (const a of Object.keys(g.attributes)) if (!keep.includes(a)) g.deleteAttribute(a);
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) { r.meshesAfter += list.length; continue; }
    const first = list[0];
    const out = new THREE.Mesh(kit.reg.geometry(merged), first.material);
    out.name = `batched:${first.name}`;
    out.castShadow = first.castShadow; out.receiveShadow = first.receiveShadow;
    out.layers.mask = first.layers.mask;
    for (const x of list) x.removeFromParent();
    root.add(out);
    r.meshesAfter++;
  }
  return r;
}
