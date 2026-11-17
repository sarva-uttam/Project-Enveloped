// Christmas room experiment 01, refinement pass 2: contact shadows. These are soft dark decals on the floor, rug
// and table top under the furniture and decorations, grounding them where the two shadow-casting lights do not
// reach. The decals are stepped pixel rings (three alpha bands with a dithered edge, not a smooth gradient), all
// in one instanced batch, so they cost one draw call.
import * as THREE from 'three';
import { Build, trs } from './core';
import { pixTexture } from './pixel';
import { ARMCHAIR, FORE, HORSE, ROOM, RUG, SHELF, SOFA, TABLE, TRAIN, TREE } from './layout';

/** [x, z, radius x, radius z, rotation y, on the table top] */
type Blob = [number, number, number, number, number, boolean?];

function blobTexture(): THREE.Texture {
  return pixTexture(32, 32, (p) => {
    p.clear();
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 16) / 16;
      const a = d < 0.45 ? 0.62 : d < 0.7 ? 0.42 : d < 0.88 ? 0.22 : d < 1 && (x + y) % 2 === 0 ? 0.12 : 0;
      if (a > 0) p.px(x, y, `rgba(10,4,6,${a})`);
    }
  }, { srgb: false, seed: 191 });
}

const onRug = (x: number, z: number): boolean => Math.abs(x - RUG.x) < RUG.w / 2 && z < RUG.z0 && z > RUG.z1;

export function addContactShadows(b: Build): number {
  const mat = b.reg.material(new THREE.MeshBasicMaterial({ map: b.tex('contactBlob', blobTexture), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mat.name = 'contactShadow';
  const geo = b.geo('contactPlane', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const sofaL = SOFA.z1 - SOFA.z0, tl = TABLE.l / 2;
  const blobs: Blob[] = [
    [SOFA.x, (SOFA.z0 + SOFA.z1) / 2, SOFA.d / 2 + 0.12, sofaL / 2 + 0.1, 0],
    [ARMCHAIR.x, ARMCHAIR.z, 0.56, 0.52, ARMCHAIR.rot],
    [TABLE.x, TABLE.z, TABLE.w / 2 + 0.14, tl + 0.12, 0],
    [TREE.x, TREE.z, TREE.r + 0.12, TREE.r + 0.12, 0],
    [TRAIN.x + 0.05, TRAIN.z, 0.3, 0.26, 0],
    [HORSE.x, HORSE.z, 0.5, 0.26, -HORSE.rot],
    [FORE.sideTable.x, FORE.sideTable.z, FORE.sideTable.r, FORE.sideTable.r, 0],
    [FORE.santa.x, FORE.santa.z, 0.24, 0.22, 0],
    [FORE.potL.x, FORE.potL.z, 0.28, 0.28, 0],
    [FORE.potR.x, FORE.potR.z, 0.24, 0.24, 0],
    [FORE.lanternsR.x + 0.08, FORE.lanternsR.z + 0.1, 0.22, 0.2, 0],
    [FORE.lanternsL.x - 0.08, FORE.lanternsL.z + 0.1, 0.22, 0.2, 0],
    [FORE.sleigh.x - 0.22, FORE.sleigh.z, 0.5, 0.18, 0],
    [(SHELF.x0 + SHELF.x1) / 2, ROOM.backZ + SHELF.d / 2, (SHELF.x1 - SHELF.x0) / 2 + 0.05, SHELF.d / 2 + 0.08, 0],
    // table top (relative to the table centre): lantern, mugs, bowl, plate, centrepiece
    [-0.2, tl - 0.2, 0.09, 0.09, 0, true], [-0.1, 0.12, 0.06, 0.06, 0, true], [0.12, 0.04, 0.06, 0.06, 0, true],
    [0.2, 0.36, 0.15, 0.15, 0, true], [-0.02, 0.42, 0.16, 0.16, 0, true], [0, -0.32, 0.2, 0.32, 0, true],
  ];
  for (const [x, z, rx, rz, ry, top] of blobs) {
    const wx = top ? TABLE.x + x : x, wz = top ? TABLE.z + z : z;
    const y = top ? TABLE.h + 0.003 : onRug(wx, wz) ? 0.016 : 0.006;
    b.instance('contactShadows', geo, mat, trs([wx, y, wz], [0, ry, 0], [rx * 2, 1, rz * 2]), 0xffffff, 'contactShadows');
  }
  return blobs.length;
}
