// Christmas tree: trunk, dark inner mass, whorls of branches built from instanced fronds (main frond,
// paired side fronds, tip spray), baubles hanging from branch tips, warm bulbs sitting on branches, a
// brass star. The silhouette comes from a slightly concave envelope with per-whorl and per-branch
// variation, so it does not read as stacked cones or repeated identical branches.
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { Anchor, ComponentDef } from './types';
import { kitMaterials } from './materials';
import { FrondBatch, frondGeometry, seeded } from './greenery';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };

export interface BranchTip { pos: THREE.Vector3; dir: THREE.Vector3; h: number }

/** Bauble finishes: brass (metal), burgundy satin (berry), ivory matte (card). */
export const BAUBLE_FINISHES = [
  { name: 'brass', slot: 'metal', rough: 0.22, metal: 0.9 },
  { name: 'burgundy', slot: 'berry', rough: 0.32, metal: 0.35 },
  { name: 'ivory', slot: 'card', rough: 0.6, metal: 0 },
] as const;

export function baubleMaterial(kit: Kit, f: (typeof BAUBLE_FINISHES)[number]): THREE.Material {
  return kit.mat({ slot: f.slot, pattern: 'paint', roughness: f.rough, metalness: f.metal });
}

/** Instanced baubles (one InstancedMesh per finish) with brass caps; `at` is the hanging point. */
export function addBaubles(kit: Kit, parent: THREE.Object3D, points: { at: THREE.Vector3; r: number; finish: number }[]): void {
  const m = kitMaterials(kit);
  const sphere = kit.sphere(1, 0.7), cap = kit.cyl(1, 1, 1, 0.4), thread = kit.cyl(1, 1, 1, 0.25);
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
  const threads = new THREE.InstancedMesh(thread, m.brass(0.4), points.length);
  caps.name = 'baubleCaps'; threads.name = 'baubleThreads';
  points.forEach((p, i) => {
    caps.setMatrixAt(i, mat4.compose(p.at.clone().add(V(0, -0.022 - 0.004, 0)), q, V(p.r * 0.32, 0.01, p.r * 0.32)));
    threads.setMatrixAt(i, mat4.compose(p.at.clone().add(V(0, -0.009, 0)), q, V(0.0012, 0.022, 0.0012)));
  });
  caps.castShadow = threads.castShadow = false;
  parent.add(caps, threads);
}

/** Warm bulbs (instanced emissive spheres with a dark cap) at the given points. */
export function addBulbs(kit: Kit, parent: THREE.Object3D, points: THREE.Vector3[], r = 0.009): THREE.InstancedMesh {
  const m = kitMaterials(kit);
  const bulbs = new THREE.InstancedMesh(kit.sphere(1, 0.45), m.bulb(), points.length);
  const caps = new THREE.InstancedMesh(kit.cyl(1, 1, 1, 0.25), kit.mat({ slot: 'foliage', tint: 0.35, roughness: 0.6 }), points.length);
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
  describe: 'Fir, height 1.9 m to the star (default), base radius 0.62 m: walnut-stained trunk on a brass-banded stand, 14 whorls of instanced fronds over a dark inner mass, baubles in three finishes hung from branch tips, warm bulbs on the branches, brass star. Origin at the floor centre; front +z.',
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
    // dark inner mass (gaps read as depth)
    const core = kit.mesh(kit.reg.geometry(new THREE.ConeGeometry(R * 0.5, top - y0 - 0.15, 12, 1, true)), m.foliageCore(), 0, (top + y0 - 0.15) / 2, 0, g, 'treeCore');
    core.castShadow = false;
    const b = new FrondBatch();
    const tips: BranchTip[] = [];
    const whorls = 14;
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
        for (const f of [0.3, 0.52, 0.74]) {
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
    g.add(b.build(kit, frondGeometry(0.16, 0.46), m.foliage(), 'treeFronds'));
    // star
    const star = kit.mesh(kit.reg.geometry(starGeometry(0.075, 0.016)), m.brass(0.25), 0, top + 0.06, 0, g, 'star');
    star.castShadow = false;
    // baubles: every third branch tip below the top fifth, hung just inside the tip (attached to the frond)
    if (baubles) {
      const pts = tips.filter((tp, i) => i % 3 === 1 && tp.h < 0.82).map((tp, i) => ({ at: tp.pos.clone().addScaledVector(tp.dir, -0.04).add(V(0, -0.006, 0)), r: 0.026 + ((i * 7) % 5) * 0.004 + (1 - tp.h) * 0.008, finish: i % 3 }));
      addBaubles(kit, g, pts);
    }
    // bulbs: on top of branches (two thirds out), every second branch, so they sit on the fronds
    if (lights) {
      const pts = tips.filter((_, i) => i % 2 === 0).map((tp) => tp.pos.clone().addScaledVector(tp.dir, -0.12).add(V(0, 0.022, 0)));
      addBulbs(kit, g, pts);
      // one shared warm light inside the tree for the glow (not one per bulb), no shadows
      const glow = new THREE.PointLight(0xffffff, 0.55, 1.6, 2);
      kit.reg.bind(glow, 'bulb');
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
