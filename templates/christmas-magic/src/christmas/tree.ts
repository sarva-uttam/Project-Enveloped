// Christmas tree: trunk, dark inner mass, whorls of branches built from instanced fronds (main frond,
// paired side fronds, tip spray), baubles hanging from branch tips, warm bulbs sitting on branches, a
// brass star. The silhouette comes from a slightly concave envelope with per-whorl and per-branch
// variation, so it does not read as stacked cones or repeated identical branches.
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { Anchor, ComponentDef } from './types';
import { kitMaterials } from './materials';
import { FrondBatch, frondGeometry, seeded } from './greenery';
import { sharedGeometry } from './batch';
import { addBows } from './decor';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };

export interface BranchTip { pos: THREE.Vector3; dir: THREE.Vector3; h: number }

/** Bauble finishes (five, visibly different under the same light): mirror gold, glossy cranberry, deep
 *  ruby (reference pass: replaces the ivory pearl, which read grey-beige under the evening light),
 *  champagne gold, matte cranberry velvet. */
export const BAUBLE_FINISHES = [
  { name: 'gold', slot: 'metal', rough: 0.14, metal: 1 },
  { name: 'cranberry', slot: 'berry', rough: 0.1, metal: 0 },
  { name: 'ruby', slot: 'velvet', rough: 0.12, metal: 0.55 },
  { name: 'champagne', slot: 'champagne', rough: 0.3, metal: 1 },
  { name: 'velvet', slot: 'berry', rough: 0.8, metal: 0 },
] as const;

export function baubleMaterial(kit: Kit, f: (typeof BAUBLE_FINISHES)[number]): THREE.Material {
  return kit.mat({ slot: f.slot, pattern: 'paint', roughness: f.rough, metalness: f.metal, tint: f.name === 'velvet' ? 0.82 : f.name === 'ruby' ? 1.25 : 1 });
}

/** Instanced baubles (one InstancedMesh per finish) with brass caps; `at` is the hanging point (or, with
 *  hang = false, the bauble's centre plus the cap allowance: resting baubles, cap up, no thread). */
export function addBaubles(kit: Kit, parent: THREE.Object3D, points: { at: THREE.Vector3; r: number; finish: number }[], hang = true): void {
  const m = kitMaterials(kit);
  // shared unit geometries (batched across components once assembled); same tessellation as before
  const sphere = sharedGeometry(kit, 'bauble', () => new THREE.SphereGeometry(1, 16, 10)), cap = sharedGeometry(kit, 'baubleCap', () => new THREE.CylinderGeometry(1, 1, 1, 11)), thread = sharedGeometry(kit, 'thread', () => new THREE.CylinderGeometry(1, 1, 1, 7));
  const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  BAUBLE_FINISHES.forEach((f, fi) => {
    const pts = points.filter((p) => p.finish === fi);
    if (!pts.length) return;
    const balls = new THREE.InstancedMesh(sphere, baubleMaterial(kit, f), pts.length);
    balls.name = `baubles-${f.name}`;
    pts.forEach((p, i) => balls.setMatrixAt(i, mat4.compose(p.at.clone().add(V(0, -0.022 - p.r, 0)), q, V(p.r, p.r, p.r))));
    balls.castShadow = balls.receiveShadow = kit.t.renderer.shadows;
    parent.add(balls);
  });
  const caps = new THREE.InstancedMesh(cap, m.brass(0.3), points.length);
  caps.name = 'baubleCaps';
  points.forEach((p, i) => caps.setMatrixAt(i, mat4.compose(p.at.clone().add(V(0, -0.022 - 0.004, 0)), q, V(p.r * 0.32, 0.01, p.r * 0.32))));
  caps.castShadow = false;
  parent.add(caps);
  if (hang) {
    const threads = new THREE.InstancedMesh(thread, m.brass(0.4), points.length);
    threads.name = 'baubleThreads';
    points.forEach((p, i) => threads.setMatrixAt(i, mat4.compose(p.at.clone().add(V(0, -0.009, 0)), q, V(0.0012, 0.022, 0.0012))));
    threads.castShadow = false;
    parent.add(threads);
  }
}

/** One shared emissive bulb material per scene (every string, garland and the tree use it). */
const bulbMats = new WeakMap<Kit, THREE.MeshStandardMaterial>();
function bulbMaterial(kit: Kit): THREE.MeshStandardMaterial {
  let m = bulbMats.get(kit);
  if (!m) bulbMats.set(kit, (m = kitMaterials(kit).bulb()));
  return m;
}

/** Warm bulbs (instanced emissive spheres with a dark cap) at the given points. */
export function addBulbs(kit: Kit, parent: THREE.Object3D, points: THREE.Vector3[], r = 0.009): THREE.InstancedMesh {
  // bulbs are 2-4 px across at room distance and sit under their halo: 6 x 4 segments (13 x 8 before the
  // refinement pass, 8 x 5 after it), open 5-sided caps; shared and batched
  const bulbs = new THREE.InstancedMesh(sharedGeometry(kit, 'bulb', () => new THREE.SphereGeometry(1, 6, 4)), bulbMaterial(kit), points.length);
  const caps = new THREE.InstancedMesh(sharedGeometry(kit, 'bulbCap', () => new THREE.CylinderGeometry(1, 1, 1, 5, 1, true)), kit.mat({ slot: 'foliage', tint: 0.35, roughness: 0.6 }), points.length);
  bulbs.name = 'bulbs'; caps.name = 'bulbCaps';
  const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  points.forEach((p, i) => {
    bulbs.setMatrixAt(i, mat4.compose(p, q, V(r, r * 1.35, r)));
    caps.setMatrixAt(i, mat4.compose(p.clone().add(V(0, -r * 1.3, 0)), q, V(r * 0.75, r * 0.7, r * 0.75)));
  });
  bulbs.castShadow = caps.castShadow = false;
  parent.add(bulbs, caps);
  return bulbs;
}

function starGeometry(r: number, depth: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: r * 0.06, bevelSegments: 1 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export const christmasTree: ComponentDef<{ h: number; r: number; baubles: number; lights: number }> = {
  id: 'tree', label: 'Christmas tree', category: 'decoration',
  describe: 'Fir, height 1.9 m to the star (default), base radius 0.62 m: walnut-stained trunk on a brass-banded stand, 17 whorls of instanced fronds (four side pairs per branch) over a ruffled, needle-textured inner mass, baubles in five finishes hung from branch tips (single and in clusters of three), a champagne bead garland draped in a spiral, burgundy velvet bows on branch tips, warm bulbs on and inside the branches, brass star. Origin at the floor centre; front +z.',
  defaults: { h: 1.9, r: 0.62, baubles: 1, lights: 1 }, slots: ['foliage', 'tableWood', 'metal', 'berry', 'card', 'bulb'],
  variants: { small: { h: 1.4, r: 0.46 }, bare: { baubles: 0, lights: 0 } },
  build(kit, o) {
    const { h, r: R, baubles, lights } = { ...this.defaults, ...o };
    const m = kitMaterials(kit);
    const g = group('tree');
    const rnd = seeded(7);
    const y0 = 0.3, top = h - 0.14;
    // stand and trunk
    kit.mesh(kit.cyl(0.16, 0.19, 0.16, 0.6), m.walnut(0.4, 0.2), 0, 0.08, 0, g, 'treeStand');
    kit.mesh(kit.cyl(0.165, 0.165, 0.02, 0.6), m.brass(0.3), 0, 0.15, 0, g, 'treeStandBand');
    kit.mesh(kit.cyl(0.024, 0.04, top, 0.35), m.bark(), 0, top / 2, 0, g, 'trunk');
    const env = (y: number): number => { const t = (y - y0) / (top - y0); return R * Math.pow(Math.max(0, 1 - t), 0.92) + 0.03; };
    // inner mass (reference pass: wider and needle-textured, so the gaps between branches read as dense
    // foliage in shadow rather than as the trunk and an empty core)
    const coreGeo = new THREE.ConeGeometry(R * 0.8, top - y0 - 0.1, 20, 10, true);
    {
      // ruffled, not a smooth cone: radial scallops round the tree and a bulge at every whorl
      const p = coreGeo.attributes.position, hh = top - y0 - 0.1;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), u = y / hh + 0.5;
        const k = 1 + 0.1 * Math.sin(a * 7 + u * 9) + 0.08 * Math.sin(u * Math.PI * 2 * 7.5);
        p.setXYZ(i, x * k, y, z * k);
      }
      coreGeo.computeVertexNormals();
    }
    const core = kit.mesh(kit.reg.geometry(coreGeo), m.foliageMass(), 0, (top + y0 - 0.1) / 2, 0, g, 'treeCore');
    core.castShadow = false;
    const b = new FrondBatch();
    const tips: BranchTip[] = [];
    const whorls = 17; // reference pass: 14 -> 17 whorls and four side pairs per branch for a fuller tree
    let base = rnd() * Math.PI * 2;
    for (let w = 0; w < whorls; w++) {
      const t = w / (whorls - 1);
      const y = y0 + (top - 0.1 - y0) * Math.pow(t, 0.92) + (rnd() - 0.5) * 0.02;
      const n = Math.round(7 + 10 * (1 - t) + rnd() * 2);
      base += 2.39996 + (rnd() - 0.5) * 0.3; // golden angle between whorls
      for (let i = 0; i < n; i++) {
        const a = base + (i / n) * Math.PI * 2 + (rnd() - 0.5) * (Math.PI / n);
        const len = env(y) * (0.85 + rnd() * 0.3);
        const lift = 0.05 + 0.45 * t - 0.12 * (1 - t) + (rnd() - 0.5) * 0.12; // lower branches level/drooping, upper rising
        const out = V(Math.cos(a), lift, Math.sin(a)).normalize();
        const start = V(Math.cos(a) * 0.03, y, Math.sin(a) * 0.03);
        const tone = 0.86 + rnd() * 0.2;
        b.add(start, out, len * 1.04, (rnd() - 0.5) * 0.5, tone);
        const side = V(-Math.sin(a), 0, Math.cos(a));
        for (const f of [0.24, 0.42, 0.6, 0.78]) {
          const p = start.clone().addScaledVector(out, len * f);
          for (const s of [-1, 1]) {
            const dir = out.clone().multiplyScalar(0.7).addScaledVector(side, s * 0.75).add(V(0, 0.1 + rnd() * 0.08, 0));
            b.add(p, dir, len * (0.48 - f * 0.25) * (0.85 + rnd() * 0.3), s * 0.6 + (rnd() - 0.5) * 0.4, tone * (0.92 + rnd() * 0.12));
          }
        }
        const tip = start.clone().addScaledVector(out, len * 0.86);
        b.add(tip, out.clone().add(V(0, 0.15, 0)), len * 0.25, rnd() * 3, tone * 1.05);
        tips.push({ pos: tip, dir: out, h: t });
      }
    }
    // leader at the top
    for (let i = 0; i < 5; i++) b.add(V(0, top - 0.12, 0), V(Math.cos(i * 1.26) * 0.25, 1, Math.sin(i * 1.26) * 0.25), 0.18 + rnd() * 0.05, i, 0.95);
    g.add(b.build(kit, frondGeometry(0.16, 0.6), m.foliage(), 'treeFronds')); // wider fronds: fuller cover for the same triangles
    // star
    // two crossed stars so it reads as a star from every side (the camera now sees the tree from the door)
    const sg = starGeometry(0.075, 0.016), sg2 = sg.clone().rotateY(Math.PI / 2);
    const starGeo = mergeGeometries([sg.index ? sg.toNonIndexed() : sg, sg2.index ? sg2.toNonIndexed() : sg2], false)!;
    sg.dispose(); sg2.dispose();
    const star = kit.mesh(kit.reg.geometry(starGeo), m.brass(0.25), 0, top + 0.06, 0, g, 'star');
    star.castShadow = false;
    // baubles: every second branch tip below the top tenth, hung just inside the tip (attached to the frond);
    // every fifth of those is a cluster of three (large, medium, small in three finishes) for deliberate
    // groupings rather than an even scatter
    if (baubles) {
      const pts: { at: THREE.Vector3; r: number; finish: number }[] = [];
      tips.filter((tp, i) => i % 2 === 1 && tp.h < 0.9).forEach((tp, i) => {
        const at = tp.pos.clone().addScaledVector(tp.dir, -0.04).add(V(0, -0.006, 0));
        const r = 0.024 + ((i * 7) % 5) * 0.004 + (1 - tp.h) * 0.01;
        // reference balance: gold and champagne lead (5 of 8), ruby, cranberry and velvet reds follow
        const cycle = [0, 1, 3, 0, 2, 3, 0, 4];
        pts.push({ at, r, finish: cycle[i % 8] });
        if (i % 5 === 2 && tp.h < 0.75) {
          const side = V(-tp.dir.z, 0, tp.dir.x).normalize();
          pts.push({ at: at.clone().addScaledVector(side, r * 1.7).add(V(0, 0.012, 0)), r: r * 0.7, finish: cycle[(i + 3) % 8] });
          pts.push({ at: at.clone().addScaledVector(side, -r * 1.5).add(V(0, -0.006, 0)).addScaledVector(tp.dir, -0.01), r: r * 0.55, finish: cycle[(i + 5) % 8] });
        }
      });
      addBaubles(kit, g, pts);
      // champagne bead garland: swags draped between branch tips on a spiral round the tree (one instanced
      // mesh of small beads)
      const beads: THREE.Vector3[] = [];
      const turns = 4.2, swags = 7; // swags per turn
      const span = (top - 0.3) - (y0 + 0.12);
      const pAt = (u: number): THREE.Vector3 => { const y = y0 + 0.12 + span * u, a = u * turns * Math.PI * 2 + 0.6; const rr = env(y) * 0.86 + 0.02; return V(Math.cos(a) * rr, y, Math.sin(a) * rr); };
      const nSw = Math.round(turns * swags);
      for (let k = 0; k < nSw; k++) {
        const a = pAt(k / nSw), b2 = pAt((k + 1) / nSw), L = a.distanceTo(b2), nb = Math.max(4, Math.round(L / 0.017));
        for (let j = 0; j < nb; j++) { const t = j / nb; beads.push(a.clone().lerp(b2, t).add(V(0, -0.045 * 4 * t * (1 - t) * Math.min(1, L / 0.25), 0))); }
      }
      const bm = new THREE.InstancedMesh(sharedGeometry(kit, 'bead', () => new THREE.SphereGeometry(1, 6, 3)), m.champagne(0.22), beads.length);
      const mtx = new THREE.Matrix4(), q0 = new THREE.Quaternion();
      beads.forEach((p, i) => bm.setMatrixAt(i, mtx.compose(p, q0, V(0.0055, 0.0055, 0.0055))));
      bm.name = 'beadGarland'; bm.castShadow = false; bm.receiveShadow = kit.t.renderer.shadows;
      g.add(bm);
      // burgundy velvet bows tied on branch tips (every ninth tip between the lowest and the top fifth),
      // the same bow as the garland clusters: ribbon repeated through the room
      const bows = tips.filter((tp, i) => i % 9 === 4 && tp.h > 0.08 && tp.h < 0.82).map((tp) => ({ pos: tp.pos.clone().addScaledVector(tp.dir, -0.07).add(V(0, 0.03, 0)), dir: tp.dir, s: 0.85 + (1 - tp.h) * 0.3, roll: 0 }));
      addBows(kit, g, bows);
    }
    // bulbs: on top of every branch (two thirds out) and part way in on alternate branches, so the tree
    // glows from inside as well as at the surface
    if (lights) {
      const pts = tips.map((tp) => tp.pos.clone().addScaledVector(tp.dir, -0.12).add(V(0, 0.022, 0)));
      tips.forEach((tp, i) => { if (i % 2 === 1 && tp.h < 0.8) pts.push(tp.pos.clone().addScaledVector(tp.dir, -0.26).add(V(0, 0.03, 0))); });
      addBulbs(kit, g, pts);
      // one shared warm light inside the tree for the glow (not one per bulb), no shadows
      const glow = new THREE.PointLight(0xffffff, 0.55, 2.6, 2);
      kit.reg.bind(glow, 'lightWarm'); // the room light colour (paler than the bulbs' amber: no orange wash on walls and gifts)
      glow.position.set(0, h * 0.42, 0);
      glow.name = 'treeGlow';
      g.add(glow);
    }
    const anchors: Anchor[] = [
      { name: 'giftsFront', pos: V(0, 0.16, R * 0.75), kind: 'support', size: [R * 1.1, 0.35] },
      { name: 'giftsLeft', pos: V(-R * 0.7, 0, R * 0.3), kind: 'support', size: [0.35, 0.35] },
      { name: 'giftsRight', pos: V(R * 0.7, 0, R * 0.3), kind: 'support', size: [0.35, 0.35] },
      { name: 'star', pos: V(0, top + 0.06, 0), kind: 'attach' },
    ];
    // gifts sit on the floor around the stand: the front anchor is on the floor too
    anchors[0].pos.y = 0;
    return { group: g, anchors, size: V(2 * R + 0.06, h, 2 * R + 0.06) };
  },
};
