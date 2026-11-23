// Christmas room 08 (copied from experiment 01, positions from this demo's layout). Experiment 01's description: Christmas room experiment 01, refinement pass 2: upholstered seating. The pass-1 box sofa and armchair are
// replaced with softer pieces:
// - rounded, crowned seat and back cushions with thin piping;
// - a button-tufted back frame and rolled arms with scroll faces;
// - a velvet base with a gold piping line, on turned bun feet;
// - layered puffy pillows (tartan, snowflake, holly);
// - knitted throws built along drape paths, so they rest on the seat and arm, fold over the edges and hang to the
//   floor with fringe.
// Positions come from layout.ts (SOFA, ARMCHAIR) as before; only the pieces changed.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Build, group } from '../christmas-room-01/core';
import { ARMCHAIR, SOFA } from './layout';
import { mats, teddy } from '../christmas-room-01/decor';
import { cushionTex, knitTex, plaidTex, tuftTex, velvetTex } from '../christmas-room-01/textures';

/** Rounded box whose top face is crowned (cushion fill), cached per size. */
function cushionGeo(b: Build, w: number, h: number, d: number, r: number, crown: number): THREE.BufferGeometry {
  return b.geo(`cushion-${w.toFixed(3)}-${h.toFixed(3)}-${d.toFixed(3)}-${r}-${crown}`, () => {
    const g = new RoundedBoxGeometry(w, h, d, 3, r), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (w / 2), y = p.getY(i), z = p.getZ(i) / (d / 2);
      if (y > 0) p.setY(i, y + crown * Math.max(0, 1 - x * x) * Math.max(0, 1 - z * z) * (y / (h / 2)));
    }
    g.computeVertexNormals();
    return g;
  });
}

/** Puffy pillow (unit square, faces +z): full in the middle, thin at the seams, corners drawn out to points. */
function pillowGeo(b: Build): THREE.BufferGeometry {
  return b.geo('pillow2', () => {
    const g = new THREE.BoxGeometry(1, 1, 1, 10, 10, 3), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = Math.cos(x * Math.PI * 0.98) * Math.cos(y * Math.PI * 0.98);
      const pinch = 1 - 0.14 * (1 - 4 * x * x) * (4 * y * y) - 0.14 * (1 - 4 * y * y) * (4 * x * x); // concave edges
      p.setXYZ(i, x * pinch, y * pinch, z * (0.12 + 0.88 * Math.sqrt(Math.max(0, k))));
    }
    g.computeVertexNormals();
    return g;
  });
}

export interface DrapeOpts { width: number; folds: number; amp: number; tile?: number; phase?: number }

/** Cloth strip along a path (local points), across a unit direction, folding more as it hangs down. */
export function drapeGeo(points: THREE.Vector3[], across: THREE.Vector3, o: DrapeOpts): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const nu = 14, ns = 28, len = curve.getLength(), tile = o.tile ?? 0.18, phase = o.phase ?? 0;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const t = new THREE.Vector3(), n = new THREE.Vector3(), pt = new THREE.Vector3();
  const y0 = points[0].y, yMin = Math.min(...points.map((q) => q.y));
  for (let j = 0; j <= ns; j++) {
    const s = j / ns;
    curve.getPointAt(s, pt); curve.getTangentAt(s, t);
    n.crossVectors(t, across).normalize();
    const hang = THREE.MathUtils.clamp((y0 - pt.y) / Math.max(0.05, y0 - yMin), 0, 1); // 0 resting, 1 hanging
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const fold = Math.sin(u * Math.PI * 2 * o.folds + phase + s * 1.3) * o.amp * (0.25 + 0.75 * hang ** 1.2);
      const hem = j === ns ? Math.sin(u * Math.PI * 3 + phase) * 0.015 : 0;
      pos.push(...pt.clone().addScaledVector(across, (u - 0.5) * o.width).addScaledVector(n, fold).add(new THREE.Vector3(0, hem, 0)).toArray());
      uv.push(u * o.width / tile, s * len / tile);
    }
  }
  for (let j = 0; j < ns; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Fringe tassels along the last row of a drape (local positions), as small meshes in `g`. */
function fringe(b: Build, g: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material): void {
  const p = geo.getAttribute('position'), nu = 14, last = p.count - (nu + 1);
  const tassel = b.geo('fringeTassel', () => new THREE.CylinderGeometry(0.006, 0.004, 0.07, 4).translate(0, -0.035, 0));
  for (let i = 0; i <= nu; i++) { const k = last + i; g.add(b.mesh(tassel, mat, [p.getX(k), p.getY(k), p.getZ(k)])); }
}

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** The tufting texture tiled for the rounded backs (their UVs run 0..1 per face). */
function tuftTile(b: Build): THREE.Texture {
  return b.tex('tuftTiled', () => { const t = tuftTex(b).clone(); t.repeat.set(5, 3); t.needsUpdate = true; return t; });
}

interface Fabrics { velvet: THREE.Material; deep: THREE.Material; tuft: THREE.Material; piping: THREE.Material }
function fabrics(b: Build): Fabrics {
  return {
    velvet: b.std('upVelvet', { map: velvetTex(b), rough: 0.62, kind: 'cloth' }),
    deep: b.std('upDeep', { map: velvetTex(b, 'deep'), rough: 0.7, kind: 'cloth' }),
    tuft: b.std('upTuft', { map: tuftTile(b), rough: 0.62, kind: 'cloth' }),
    piping: b.std('upPiping', { color: 0x5e0a18, rough: 0.5 }),
  };
}

/** A rolled arm along z at local x: panel, roll, front scroll face with piping and a gold button. */
function rolledArm(b: Build, g: THREE.Group, f: Fabrics, x: number, d: number, top: number, side: number): void {
  const m = mats(b);
  g.add(b.mesh(cushionGeo(b, 0.17, top - 0.22, d - 0.1, 0.04, 0), f.velvet, [x, 0.22 + (top - 0.22) / 2, 0.0]));
  const roll = b.geo('armRoll', () => new THREE.CylinderGeometry(1, 1, 1, 14));
  g.add(b.mesh(roll, f.velvet, [x + side * 0.02, top, 0.0], [Math.PI / 2, 0, 0], [0.11, d - 0.06, 0.11]));
  g.add(b.mesh(roll, f.deep, [x + side * 0.02, top - 0.02, d / 2 - 0.03], [Math.PI / 2, 0, 0], [0.095, 0.03, 0.095]));
  g.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m.gold, [x + side * 0.02, top - 0.02, d / 2 - 0.01], [0, 0, 0], 0.022));
  g.add(b.mesh(b.geo('armPiping', () => new THREE.TorusGeometry(1, 0.08, 4, 16)), f.piping, [x + side * 0.02, top - 0.02, d / 2 - 0.015], [0, 0, 0], 0.096));
}

/** Diamond-tufting buttons on the front of a back frame (centre cx, cy; front face at z; tilted about x). */
function buttons(b: Build, g: THREE.Group, cx: number, cy: number, z: number, w: number, h: number, tilt: number): void {
  const m = b.std('tuftButton', { color: 0x3e0610, rough: 0.5 }), ball = b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7));
  for (let r = 0; r < 3; r++) for (let c = 0; c < Math.round(w / 0.2); c++) {
    const x = cx - w / 2 + 0.1 + c * 0.2 + (r % 2) * 0.1;
    if (x > cx + w / 2 - 0.06) continue;
    const y = cy - h / 2 + 0.12 + r * (h - 0.22) / 2;
    g.add(b.mesh(ball, m, [x, y, z + Math.sin(-tilt) * (y - cy)], [0, 0, 0], 0.016));
  }
}

/** Sofa along the right wall, seat facing the room (local +z), near end at local +x. */
export function buildSofa(b: Build): THREE.Group {
  const L = SOFA.z1 - SOFA.z0, d = SOFA.d;
  const g = group('sofa', [SOFA.x, 0, (SOFA.z0 + SOFA.z1) / 2], -Math.PI / 2);
  const f = fabrics(b), m = mats(b);
  // base with a gold piping line, bun feet
  g.add(b.mesh(cushionGeo(b, L - 0.08, 0.24, d - 0.06, 0.05, 0), f.deep, [0, 0.21, 0]));
  g.add(b.mesh(b.geo('pipeX', () => new THREE.CylinderGeometry(1, 1, 1, 6)), m.gold, [0, 0.11, d / 2 - 0.035], [0, 0, Math.PI / 2], [0.008, L - 0.14, 0.008]));
  const bun = b.geo('bunFoot', () => new THREE.LatheGeometry([[0, 0], [0.035, 0], [0.045, 0.03], [0.04, 0.06], [0.03, 0.09], [0, 0.09]].map(([x, y]) => new THREE.Vector2(x, y)), 10));
  for (const x of [-L / 2 + 0.12, 0, L / 2 - 0.12]) for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) g.add(b.mesh(bun, m.darkWood, [x, 0, z]));
  // back frame (tufted, buttons) with a top roll
  const backW = L - 0.32, backH = 0.6, tilt = -0.1, bz = -d / 2 + 0.12;
  g.add(b.mesh(cushionGeo(b, backW, backH, 0.2, 0.06, 0), f.tuft, [0, 0.66, bz], [tilt, 0, 0]));
  buttons(b, g, 0, 0.66, bz + 0.105, backW - 0.1, backH - 0.1, tilt);
  g.add(b.mesh(b.geo('armRoll', () => new THREE.CylinderGeometry(1, 1, 1, 14)), f.velvet, [0, 0.97, bz - 0.03], [0, 0, Math.PI / 2], [0.09, backW + 0.02, 0.09]));
  for (const s of [-1, 1]) rolledArm(b, g, f, s * (L / 2 - 0.12), d, 0.64, s);
  // three crowned seat cushions with front piping; three back cushions leaning on the frame
  const cw = (L - 0.5) / 3;
  for (let i = 0; i < 3; i++) {
    const x = -L / 2 + 0.25 + (i + 0.5) * cw;
    g.add(b.mesh(cushionGeo(b, cw - 0.015, 0.17, d - 0.3, 0.06, 0.025), f.velvet, [x, 0.415, 0.08]));
    g.add(b.mesh(b.geo('pipeX', () => new THREE.CylinderGeometry(1, 1, 1, 6)), f.piping, [x, 0.49, d / 2 - 0.08], [0, 0, Math.PI / 2], [0.009, cw - 0.09, 0.009]));
    g.add(b.mesh(cushionGeo(b, cw - 0.03, 0.42, 0.15, 0.06, 0.03), f.velvet, [x, 0.7, -d / 2 + 0.29], [-0.2, 0, 0]));
  }
  // layered pillows against the back cushions (far to near), one leaning on the near arm
  const pillow = pillowGeo(b);
  const pl = (tex: THREE.Texture, key: string): THREE.Material => b.std(key, { map: tex, rough: 0.85, kind: 'cloth' });
  const plaidR = pl(plaidTex(b), 'pilPlaidR'), plaidG = pl(plaidTex(b, 'green'), 'pilPlaidG'), snow = pl(cushionTex(b, 'snow'), 'pilSnow'), holly = pl(cushionTex(b, 'holly'), 'pilHolly');
  const pillows: [number, number, number, number, number, THREE.Material, number][] = [
    // x, y, z, size, thickness, material, roll
    [-0.78, 0.72, -0.13, 0.46, 0.17, plaidR, 0.08], [-0.45, 0.66, -0.03, 0.38, 0.15, plaidG, -0.1],
    [0.02, 0.72, -0.12, 0.44, 0.16, snow, 0.05], [0.33, 0.67, -0.02, 0.36, 0.14, plaidR, -0.14],
    [0.6, 0.7, -0.08, 0.4, 0.15, holly, 0.1],
  ];
  for (const [x, y, z, size, t, mat, roll] of pillows) g.add(b.mesh(pillow, mat, [x, y, z], [-0.32, roll * 0.6, roll], [size, size, t]));
  g.add(b.mesh(pillow, plaidG, [L / 2 - 0.3, 0.66, 0.12], [-0.15, -1.15, 0.12], [0.36, 0.36, 0.14]));
  // throws: cream cable knit across the near seat and over its front edge; red knit over the near arm
  const cream = b.std('throwCream2', { map: knitTex(b, 'cream'), rough: 0.95, kind: 'cloth', side: THREE.DoubleSide });
  const red = b.std('throwRed2', { map: knitTex(b, 'red'), rough: 0.95, kind: 'cloth', side: THREE.DoubleSide });
  const cx = L / 2 - 0.62;
  const t1 = b.reg.geometry(drapeGeo([V(0, 0.84, -0.3), V(0, 0.66, -0.12), V(0, 0.565, 0.12), V(0, 0.56, 0.33), V(0, 0.49, 0.44), V(0, 0.28, 0.48), V(0, 0.05, 0.51)], V(1, 0, 0), { width: 0.62, folds: 2.5, amp: 0.035, phase: 0.4 }));
  const c1 = group('throwCream', [cx, 0, 0]); c1.add(b.mesh(t1, cream)); fringe(b, c1, t1, cream); g.add(c1);
  const ax = L / 2 - 0.12;
  const t2 = b.reg.geometry(drapeGeo([V(ax - 0.26, 0.53, 0), V(ax - 0.1, 0.7, 0), V(ax + 0.04, 0.77, 0), V(ax + 0.15, 0.66, 0), V(ax + 0.19, 0.4, 0), V(ax + 0.2, 0.05, 0)], V(0, 0, 1), { width: 0.72, folds: 3, amp: 0.03, phase: 1.1 }));
  const c2 = group('throwRed', [0, 0, 0.02]); c2.add(b.mesh(t2, red)); fringe(b, c2, t2, red); g.add(c2);
  return g;
}

/** Wingback armchair near the back corner, with a teddy, a tartan pillow and a Santa hat on the back. */
export function buildArmchair(b: Build): THREE.Group {
  const g = group('armchair', [ARMCHAIR.x, 0, ARMCHAIR.z], ARMCHAIR.rot);
  const f = fabrics(b), m = mats(b), W = 0.92, D = 0.86;
  g.add(b.mesh(cushionGeo(b, W - 0.1, 0.26, D - 0.06, 0.05, 0), f.deep, [0, 0.22, 0]));
  const bun = b.geo('bunFoot', () => new THREE.LatheGeometry([[0, 0], [0.035, 0], [0.045, 0.03], [0.04, 0.06], [0.03, 0.09], [0, 0.09]].map(([x, y]) => new THREE.Vector2(x, y)), 10));
  for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) for (const z of [-D / 2 + 0.1, D / 2 - 0.1]) g.add(b.mesh(bun, m.darkWood, [x, 0, z]));
  g.add(b.mesh(cushionGeo(b, W - 0.36, 0.16, D - 0.26, 0.06, 0.025), f.velvet, [0, 0.43, 0.07]));
  g.add(b.mesh(cushionGeo(b, W - 0.14, 0.82, 0.18, 0.07, 0), f.tuft, [0, 0.8, -D / 2 + 0.1], [-0.08, 0, 0]));
  buttons(b, g, 0, 0.8, -D / 2 + 0.195, W - 0.3, 0.7, -0.08);
  g.add(b.mesh(b.geo('armRoll', () => new THREE.CylinderGeometry(1, 1, 1, 14)), f.velvet, [0, 1.22, -D / 2 + 0.08], [0, 0, Math.PI / 2], [0.09, W - 0.12, 0.09]));
  for (const s of [-1, 1]) {
    rolledArm(b, g, f, s * (W / 2 - 0.09), D, 0.64, s);
    g.add(b.mesh(cushionGeo(b, 0.12, 0.5, 0.32, 0.05, 0), f.velvet, [s * (W / 2 - 0.07), 0.98, -D / 2 + 0.22], [0, s * 0.3, 0])); // wings
  }
  g.add(b.mesh(pillowGeo(b), b.std('pilPlaidR', { map: plaidTex(b), rough: 0.85, kind: 'cloth' }), [0.16, 0.66, -D / 2 + 0.3], [-0.25, -0.3, 0.1], [0.38, 0.38, 0.15]));
  const bear = teddy(b, 0.36, false); bear.position.set(-0.16, 0.5, 0.02); bear.rotation.y = 0.2; g.add(bear);
  g.add(b.mesh(b.geo('hatCone', () => new THREE.ConeGeometry(1, 1, 10)), m.red, [0.22, 1.38, -D / 2 + 0.1], [0, 0, -1.0], [0.12, 0.26, 0.12]));
  g.add(b.mesh(b.geo('hatBrim', () => new THREE.TorusGeometry(1, 0.35, 6, 14)), m.white, [0.16, 1.32, -D / 2 + 0.1], [Math.PI / 2, 0.3, 0], 0.11));
  g.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m.white, [0.42, 1.32, -D / 2 + 0.12], [0, 0, 0], 0.045));
  return g;
}
