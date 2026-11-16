// Merry Christmas template: decoration added in the refinement pass (owner direction of 16 November 2026):
// the selected gift's walnut footstool, a brass chandelier with greenery, miniature Santa figures, brass
// bell clusters, a candy-cane jar, and arranged gift stacks. Built as substantial, grounded blocks (5 cm
// construction module where it matters) with stepped detail rather than fine noise, so they stay readable
// at the portrait's 270 art pixels. Origins at the base centre on their support, front +z. Called by set.ts.
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';
import { kitMaterials } from '../../christmas/materials';
import { buildGift, type GiftOpts } from '../../christmas/decor';
import { buildGarlandPath } from '../../christmas/greenery';
import { fixedMat } from './paint';
import type { Piece } from './parts-room';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };

/** Low round walnut footstool with a tartan-cushioned top and four turned legs (the selected gift's support).
 *  Top surface at `h`. */
export function footstool(kit: Kit, r: number, h: number): THREE.Group {
  const g = group('footstool');
  const m = kitMaterials(kit);
  const wood = m.walnut(0.3, 0.3);
  const legH = h - 0.1;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    kit.mesh(kit.cyl(0.022, 0.016, legH, 0.5), wood, Math.cos(a) * r * 0.68, legH / 2, Math.sin(a) * r * 0.68, g, 'stoolLeg');
  }
  kit.mesh(kit.cyl(r, r, 0.04, 0.8), wood, 0, legH + 0.02, 0, g, 'stoolApron');
  const top = m.wrap('berry', 'giftA', 'metal', 'plaid', [1, 1], { relief: 'fabric', rough: 0.9 });
  kit.mesh(kit.cyl(r * 0.98, r, 0.06, 0.8), top, 0, legH + 0.04 + 0.03, 0, g, 'stoolCushion');
  const pipe = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(r * 0.99, 0.008, 5, 24)), m.ribbon('metal'), 0, h - 0.002, 0, g, 'stoolPiping');
  pipe.rotation.x = Math.PI / 2;
  return g;
}

/** Brass chandelier: ceiling rose, chain, central column, six curved arms with candle bulbs and drip cups,
 *  a greenery ring with cranberry bows and gold baubles. `drop` from the ceiling (origin at the ceiling
 *  rose). The candle tips are 'flame' emitters for the stepped halo pass (no real light per bulb). */
export function chandelier(kit: Kit, r: number, drop: number): Piece {
  const g = group('chandelier');
  const m = kitMaterials(kit), brass = m.brass(0.22);
  kit.mesh(kit.cyl(0.07, 0.09, 0.03, 0.6), brass, 0, -0.015, 0, g, 'ceilingRose');
  const chainLen = drop - 0.32;
  for (let i = 0; i < Math.round(chainLen / 0.05); i++) {
    const link = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.014, 0.004, 4, 8)), brass, 0, -0.04 - i * 0.05, 0, g, 'chainLink');
    link.rotation.y = (i % 2) * (Math.PI / 2);
  }
  const yc = -drop + 0.2; // arm level
  kit.mesh(kit.cyl(0.035, 0.05, 0.22, 0.6), brass, 0, yc + 0.05, 0, g, 'column');
  kit.mesh(kit.sphere(0.06, 0.7), brass, 0, yc - 0.06, 0, g, 'columnBall');
  kit.mesh(kit.cyl(0.012, 0.02, 0.08, 0.5), brass, 0, yc - 0.15, 0, g, 'finial');
  const wax = m.ivory(0.5);
  const flameMat = kit.reg.material(new THREE.MeshBasicMaterial({ color: 0xffc060, toneMapped: false }));
  const N = 6;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    // S-curved arm: three straight brass segments (a stepped curve)
    const pts = [V(0.04 * c, yc, 0.04 * s), V(r * 0.5 * c, yc - 0.06, r * 0.5 * s), V(r * 0.9 * c, yc - 0.02, r * 0.9 * s), V(r * c, yc + 0.06, r * s)];
    for (let j = 0; j + 1 < pts.length; j++) {
      const p0 = pts[j], p1 = pts[j + 1], len = p0.distanceTo(p1);
      const seg = kit.mesh(kit.cyl(0.009, 0.009, len, 0.4), brass, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2, g, 'chandelierArm');
      seg.quaternion.setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize());
    }
    const tip = pts[3];
    kit.mesh(kit.cyl(0.03, 0.02, 0.02, 0.6), brass, tip.x, tip.y + 0.01, tip.z, g, 'dripCup');
    kit.mesh(kit.cyl(0.013, 0.013, 0.09, 0.4), wax, tip.x, tip.y + 0.065, tip.z, g, 'candleBulb');
    const f = new THREE.Mesh(kit.sphere(0.009, 0.5), flameMat);
    f.position.set(tip.x, tip.y + 0.125, tip.z); f.scale.set(0.8, 1.7, 0.8); f.name = 'flame'; f.castShadow = false;
    g.add(f);
  }
  // greenery ring under the arms, with bows and baubles at alternating arms
  const ring: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2; ring.push(V(Math.cos(a) * r * 0.62, yc - 0.05, Math.sin(a) * r * 0.62)); }
  g.add(buildGarlandPath(kit, ring, { lightSpacing: 0.09, thick: 0.9 }).group);
  const berry = m.ribbon('berry'), gold = m.brass(0.18);
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    if (i % 2 === 0) { const b = kit.mesh(kit.box(0.06, 0.035, 0.02, 0.008), berry, c * r * 0.64, yc - 0.06, s * r * 0.64, g, 'chandelierBow'); b.rotation.y = -a + Math.PI / 2; }
    else kit.mesh(kit.sphere(0.022, 0.6), gold, c * r * 0.6, yc - 0.12, s * r * 0.6, g, 'chandelierBauble');
  }
  return { group: g };
}

/** Miniature Santa figure (about 15 cm at s = 1): stepped red coat with white trim, black belt with a gold
 *  buckle, boots, face, white beard and hat with a bobble, a small sack. */
export function santaFigure(kit: Kit, s = 1): THREE.Group {
  const g = group('santaFigure');
  const m = kitMaterials(kit);
  const red = m.berry(0.5), white = fixedMat(kit, null, { color: 0xf4efe6, rough: 0.9 }), black = fixedMat(kit, null, { color: 0x1a1414, rough: 0.6 });
  const skin = fixedMat(kit, null, { color: 0xe8b896, rough: 0.8 }), sack = fixedMat(kit, null, { color: 0x8a6a44, rough: 0.95 });
  const k = s;
  for (const sx of [-1, 1]) kit.mesh(kit.box(0.022 * k, 0.02 * k, 0.03 * k, 0.004), black, sx * 0.014 * k, 0.01 * k, 0.004 * k, g, 'santaBoot');
  kit.mesh(kit.cyl(0.03 * k, 0.04 * k, 0.07 * k, 0.6), red, 0, 0.055 * k, 0, g, 'santaCoat');
  kit.mesh(kit.cyl(0.041 * k, 0.041 * k, 0.012 * k, 0.6), white, 0, 0.022 * k, 0, g, 'santaHem');
  kit.mesh(kit.cyl(0.033 * k, 0.033 * k, 0.01 * k, 0.6), black, 0, 0.065 * k, 0, g, 'santaBelt');
  kit.mesh(kit.box(0.014 * k, 0.012 * k, 0.006 * k, 0), m.brass(0.2), 0, 0.065 * k, 0.033 * k, g, 'santaBuckle');
  kit.mesh(kit.sphere(0.024 * k, 0.6), skin, 0, 0.108 * k, 0, g, 'santaFace');
  const beard = kit.mesh(kit.sphere(0.022 * k, 0.6), white, 0, 0.096 * k, 0.012 * k, g, 'santaBeard'); beard.scale.set(1, 1.1, 0.7);
  kit.mesh(kit.cyl(0.026 * k, 0.026 * k, 0.008 * k, 0.6), white, 0, 0.126 * k, 0, g, 'santaHatBrim');
  const hat = kit.mesh(kit.reg.geometry(new THREE.ConeGeometry(0.022 * k, 0.04 * k, 8)), red, 0.004 * k, 0.148 * k, 0, g, 'santaHat'); hat.rotation.z = -0.35;
  kit.mesh(kit.sphere(0.008 * k, 0.5), white, 0.014 * k, 0.166 * k, 0, g, 'santaBobble');
  const sk = kit.mesh(kit.sphere(0.026 * k, 0.6), sack, -0.034 * k, 0.075 * k, -0.016 * k, g, 'santaSack'); sk.scale.set(0.8, 1.1, 0.8);
  return g;
}

/** A cluster of three brass bells on a cranberry bow (hung from a mantel edge or a garland). Origin at the
 *  bow knot, bells hanging below. */
export function bellCluster(kit: Kit, s = 1): THREE.Group {
  const g = group('bellCluster');
  const m = kitMaterials(kit), brass = m.brass(0.2), bow = m.ribbon('berry');
  kit.mesh(kit.box(0.06 * s, 0.03 * s, 0.015 * s, 0.006), bow, 0, 0, 0, g, 'bellBow');
  for (const [x, y, r] of [[-0.022, -0.05, 0.022], [0.022, -0.055, 0.02], [0, -0.075, 0.025]] as const) {
    kit.mesh(kit.reg.geometry(new THREE.CylinderGeometry(0.008 * s, r * s, 0.034 * s, 10)), brass, x * s, y * s, 0.006 * s, g, 'bell');
    kit.mesh(kit.sphere(0.009 * s, 0.4), brass, x * s, (y - 0.018) * s, 0.006 * s, g, 'bellClapper');
  }
  return g;
}

/** Glass jar of striped candy canes (a table trinket). */
export function candyJar(kit: Kit): THREE.Group {
  const g = group('candyJar');
  const m = kitMaterials(kit);
  const red = m.berry(0.4), white = fixedMat(kit, null, { color: 0xf6f0e6, rough: 0.5 });
  kit.mesh(kit.cyl(0.045, 0.045, 0.1, 0.6), fixedMat(kit, null, { color: 0xcfe3e8, rough: 0.1 }), 0, 0.05, 0, g, 'jarGlass');
  kit.mesh(kit.cyl(0.048, 0.048, 0.012, 0.6), m.brass(0.25), 0, 0.106, 0, g, 'jarRim');
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3, x = Math.cos(a) * 0.02, z = Math.sin(a) * 0.02;
    for (let j = 0; j < 4; j++) kit.mesh(kit.cyl(0.005, 0.005, 0.03, 0.3), j % 2 ? white : red, x, 0.1 + j * 0.03, z, g, 'cane');
    const hook = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.012, 0.005, 4, 8, Math.PI)), red, x + 0.012 * Math.cos(a), 0.22, z + 0.012 * Math.sin(a), g, 'caneHook');
    hook.rotation.y = -a;
  }
  return g;
}

/** A deliberate stack of wrapped gifts: each entry rests on the one below (offset and turned slightly). */
export function giftStack(kit: Kit, items: { o: GiftOpts; dx?: number; dz?: number; rot?: number }[]): THREE.Group {
  const g = group('giftStack');
  let y = 0;
  for (const it of items) {
    const b = buildGift(kit, it.o);
    b.group.position.set(it.dx ?? 0, y, it.dz ?? 0);
    b.group.rotation.y = it.rot ?? 0;
    g.add(b.group);
    y += it.o.h + 0.004; // + lid overhang
  }
  return g;
}
