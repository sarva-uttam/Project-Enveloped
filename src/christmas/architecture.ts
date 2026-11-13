// Architecture and surfaces: floor section, wall section (optional door/window opening), corner, skirting
// and rail trim, doorway with a hinged door, window, ceiling with beams.
//
// Conventions: walls are measured along x (centre at x = 0), stand on y = 0, and their centre plane is
// z = 0 with the room-side face at z = +t/2. Openings are real gaps in the wall. Trim sits on the room
// face. Pieces that touch share faces only where both faces are hidden; visible parallel surfaces are
// separated by at least 2 mm (no flicker).
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { Anchor, Built, ComponentDef } from './types';
import { kitMaterials } from './materials';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };

export const ARCH = {
  wallH: 2.6, wallT: 0.14,
  skirting: { h: 0.12, t: 0.016 }, rail: { y: 0.9, h: 0.045, t: 0.018 },
  door: { w: 0.86, h: 2.05, leafT: 0.042, gap: 0.003, lining: 0.022, casing: 0.075, casingT: 0.02, maxAngle: Math.PI / 2 },
  window: { w: 1.0, h: 1.1, sill: 0.95 },
} as const;

// ------------------------------------------------------------------ floor
export const floorSection: ComponentDef<{ w: number; d: number; t: number }> = {
  id: 'floor', label: 'Floor section', category: 'architecture',
  describe: 'Plank floor slab, w × d (default 2.4 × 2.0 m), 30 mm thick, top at y = 0, boards along x.',
  defaults: { w: 2.4, d: 2.0, t: 0.03 }, slots: ['floor'],
  variants: { small: { w: 1.2, d: 1.2 }, long: { w: 3.6, d: 1.6 } },
  build(kit, o) {
    const { w, d, t } = { ...this.defaults, ...o };
    const g = group('floor');
    const m = kitMaterials(kit);
    kit.mesh(kit.box(w, t, d, 0), m.floor(w, d), 0, -t / 2, 0, g, 'floorSlab');
    return { group: g, size: V(w, t, d), anchors: [{ name: 'surface', pos: V(0, 0, 0), kind: 'support', size: [w, d] }] };
  },
};

// ------------------------------------------------------------------ wall
export interface Opening { x: number; w: number; bottom: number; top: number }

/** Wall boxes around rectangular openings (left/right piers, head above, apron below). */
export function wallPieces(len: number, h: number, openings: Opening[]): { x: number; y: number; w: number; h: number }[] {
  const out: { x: number; y: number; w: number; h: number }[] = [];
  const ops = [...openings].sort((a, b) => a.x - b.x);
  let cursor = -len / 2;
  for (const o of ops) {
    const l = o.x - o.w / 2, r = o.x + o.w / 2;
    if (l > cursor + 1e-6) out.push({ x: (cursor + l) / 2, y: h / 2, w: l - cursor, h });
    if (o.top < h - 1e-6) out.push({ x: o.x, y: (o.top + h) / 2, w: o.w, h: h - o.top });
    if (o.bottom > 1e-6) out.push({ x: o.x, y: o.bottom / 2, w: o.w, h: o.bottom });
    cursor = r;
  }
  if (cursor < len / 2 - 1e-6) out.push({ x: (cursor + len / 2) / 2, y: h / 2, w: len / 2 - cursor, h });
  return out;
}

/** `inset`: where the trim stops short of the wall's ends (m). `buttStart`: the trim starts against
 *  another wall's trim at an inside corner, so each trim piece starts its own thickness in (skirting and
 *  rail meet without overlapping). */
export function buildWall(kit: Kit, len: number, h: number, t: number, openings: Opening[], trim = true, inset = { start: 0, end: 0, buttStart: false }): THREE.Group {
  const g = group('wall');
  const m = kitMaterials(kit);
  for (const p of wallPieces(len, h, openings)) kit.mesh(kit.box(p.w, p.h, t, 0), m.plaster(p.w, p.h), p.x, p.y, 0, g, 'wallPiece');
  if (trim) {
    // skirting and dado rail on the room face, interrupted at door openings (floor-level openings)
    const S = ARCH.skirting, R = ARCH.rail;
    const runs: [number, number][] = [];
    let c = -len / 2 + inset.start;
    for (const o of [...openings].sort((a, b) => a.x - b.x)) {
      if (o.bottom < 0.01) { runs.push([c, o.x - o.w / 2 - ARCH.door.casing]); c = o.x + o.w / 2 + ARCH.door.casing; }
    }
    runs.push([c, len / 2 - inset.end]);
    for (const [a0, b] of runs) {
      if (b - a0 < 0.02) continue;
      const a = a0 === -len / 2 + inset.start && inset.buttStart ? a0 + S.t : a0;
      kit.mesh(kit.box(b - a, S.h, S.t, 0.003), m.trim(b - a), (a + b) / 2, S.h / 2, t / 2 + S.t / 2, g, 'skirting');
      // rail skips window openings that reach below it
      const railRuns = openings.filter((o) => o.bottom > 0.01 && o.bottom < R.y + R.h).reduce<[number, number][]>((acc, o) => {
        const out: [number, number][] = [];
        for (const [x0, x1] of acc) { const l = o.x - o.w / 2 - 0.06, r = o.x + o.w / 2 + 0.06; if (r <= x0 || l >= x1) out.push([x0, x1]); else { if (l > x0) out.push([x0, l]); if (r < x1) out.push([r, x1]); } }
        return out;
      }, [[a0 === -len / 2 + inset.start && inset.buttStart ? a0 + R.t : a0, b]]);
      for (const [x0, x1] of railRuns) if (x1 - x0 > 0.02) kit.mesh(kit.box(x1 - x0, R.h, R.t, 0.004), m.trim(x1 - x0), (x0 + x1) / 2, R.y, t / 2 + R.t / 2, g, 'rail');
    }
  }
  return g;
}

export const wallSection: ComponentDef<{ len: number; h: number; t: number }> = {
  id: 'wall', label: 'Wall section', category: 'architecture',
  describe: 'Plastered wall, length along x (default 2.0 m), height 2.6 m, 140 mm thick, centre plane z = 0, room face +z. Skirting 120 mm and dado rail at 0.9 m on the room face.',
  defaults: { len: 2.0, h: ARCH.wallH, t: ARCH.wallT }, slots: ['wall', 'wallTrim'],
  variants: { short: { len: 1.0 }, tall: { h: 3.0 } },
  build(kit, o) {
    const { len, h, t } = { ...this.defaults, ...o };
    const g = buildWall(kit, len, h, t, []);
    g.name = 'wallSection';
    return { group: g, size: V(len, h, t), anchors: [{ name: 'roomFace', pos: V(0, 1.4, t / 2), kind: 'attach', normal: V(0, 0, 1) }] };
  },
};

/** Two walls meeting at a corner: the first runs the full outside length, the second butts against the
 *  first's room face (no overlapping visible faces). Skirting and rail meet at the inside corner. */
export const cornerWalls: ComponentDef<{ a: number; b: number; h: number; t: number }> = {
  id: 'corner', label: 'Wall corner (inside and outside)', category: 'architecture',
  describe: 'L of two walls (default 1.2 m and 1.0 m, 2.6 m high). Inside corner trim meets in the corner; the outside corner is a clean square edge. The corner is at the origin; walls run along -x and -z.',
  defaults: { a: 1.2, b: 1.0, h: ARCH.wallH, t: ARCH.wallT }, slots: ['wall', 'wallTrim'],
  build(kit, o) {
    const { a, b, h, t } = { ...this.defaults, ...o };
    const g = group('corner');
    // wall A along x, from x = -a .. +t (covers the outside corner), centre plane z = -t/2 (room face z = 0)
    const A = buildWall(kit, a + t, h, t, [], true, { start: 0, end: t, buttStart: false }); // trim stops at B's room face
    A.position.set(-(a + t) / 2 + t, 0, -t / 2);
    g.add(A);
    // wall B along z, butting A's room face: from z = 0 .. b, centre plane x = +t/2 (room face x = 0 facing -x)
    const B = buildWall(kit, b, h, t, [], true, { start: 0, end: 0, buttStart: true }); // trim butts against A's
    B.rotation.y = -Math.PI / 2;
    B.position.set(t / 2, 0, b / 2);
    g.add(B);
    return { group: g, size: V(a + t, h, b + t), anchors: [{ name: 'insideCorner', pos: V(0, 0, 0), kind: 'attach' }] };
  },
};

// ------------------------------------------------------------------ trim
export const skirtingTrim: ComponentDef<{ len: number }> = {
  id: 'trim', label: 'Skirting and rail trim', category: 'architecture',
  describe: 'Skirting board 120 × 16 mm with a 3 mm rounded top, dado rail 45 × 18 mm at 0.9 m. Back face on z = 0 (fixes to a wall room face), runs along x.',
  defaults: { len: 1.0 }, slots: ['wallTrim'],
  build(kit, o) {
    const { len } = { ...this.defaults, ...o };
    const g = group('trim');
    const m = kitMaterials(kit);
    const S = ARCH.skirting, R = ARCH.rail;
    kit.mesh(kit.box(len, S.h, S.t, 0.003), m.trim(len), 0, S.h / 2, S.t / 2, g, 'skirting');
    kit.mesh(kit.box(len, R.h, R.t, 0.004), m.trim(len), 0, R.y, R.t / 2, g, 'rail');
    return { group: g, size: V(len, R.y + R.h, R.t), anchors: [{ name: 'back', pos: V(0, 0, 0), kind: 'attach', normal: V(0, 0, -1) }] };
  },
};

// ------------------------------------------------------------------ doorway
export interface Box2 { name: string; cx: number; cz: number; hx: number; hz: number; rot?: number }

/** Door layout in the wall's frame (plan view, x along the wall, z out of the room face), pure numbers so
 *  the swing clearance can be tested without rendering. Pivot: the leaf's room-side hinge corner. */
export function doorLayout(w: number = ARCH.door.w, t: number = ARCH.wallT) {
  const D = ARCH.door;
  const leafW = w - 2 * D.gap;
  const pivot = { x: -w / 2 + D.gap, z: t / 2 };
  const frame: Box2[] = [
    { name: 'liningL', cx: -w / 2 - D.lining / 2, cz: 0, hx: D.lining / 2, hz: t / 2 + 0.001 },
    { name: 'liningR', cx: w / 2 + D.lining / 2, cz: 0, hx: D.lining / 2, hz: t / 2 + 0.001 },
    // door stop beads on the linings, behind the closed leaf (toward the outside)
    { name: 'stopL', cx: -w / 2 + 0.006, cz: t / 2 - D.leafT - 0.008, hx: 0.006, hz: 0.006 },
    { name: 'stopR', cx: w / 2 - 0.006, cz: t / 2 - D.leafT - 0.008, hx: 0.006, hz: 0.006 },
    // architraves on the room face, stopping 5 mm outside the opening
    { name: 'casingL', cx: -w / 2 - 0.005 - D.casing / 2, cz: t / 2 + D.casingT / 2, hx: D.casing / 2, hz: D.casingT / 2 },
    { name: 'casingR', cx: w / 2 + 0.005 + D.casing / 2, cz: t / 2 + D.casingT / 2, hx: D.casing / 2, hz: D.casingT / 2 },
    // the wall itself either side of the opening
    { name: 'wallL', cx: -w / 2 - 0.5, cz: 0, hx: 0.5 - D.lining, hz: t / 2 },
    { name: 'wallR', cx: w / 2 + 0.5, cz: 0, hx: 0.5 - D.lining, hz: t / 2 },
  ];
  /** Leaf rectangle (plan) at swing s (0 closed .. 1 = maxAngle), opening into the room (+z). */
  const leaf = (s: number): Box2 => {
    const a = s * D.maxAngle;
    // leaf local: x 0..leafW, z -leafT..0 about the pivot; rotated by -a about y (far edge swings to +z)
    const lx = leafW / 2, lz = -D.leafT / 2;
    const cx = pivot.x + lx * Math.cos(a) - lz * Math.sin(a);
    const cz = pivot.z + lx * Math.sin(a) + lz * Math.cos(a);
    return { name: 'leaf', cx, cz, hx: leafW / 2, hz: D.leafT / 2, rot: a };
  };
  return { leafW, pivot, frame, leaf };
}

/** Separating-axis overlap of two plan rectangles; returns the separation (m, > 0 = clear). */
export function separation(a: Box2, b: Box2): number {
  const axes = (r: Box2): [number, number][] => { const c = Math.cos(r.rot ?? 0), s = Math.sin(r.rot ?? 0); return [[c, s], [-s, c]]; };
  const proj = (r: Box2, ax: [number, number]): [number, number] => {
    const c = Math.cos(r.rot ?? 0), s = Math.sin(r.rot ?? 0);
    const ux: [number, number] = [c * r.hx, s * r.hx], uz: [number, number] = [-s * r.hz, c * r.hz];
    const m = r.cx * ax[0] + r.cz * ax[1], e = Math.abs(ux[0] * ax[0] + ux[1] * ax[1]) + Math.abs(uz[0] * ax[0] + uz[1] * ax[1]);
    return [m - e, m + e];
  };
  let best = -Infinity;
  for (const ax of [...axes(a), ...axes(b)]) {
    const [a0, a1] = proj(a, ax), [b0, b1] = proj(b, ax);
    best = Math.max(best, Math.max(b0 - a1, a0 - b1));
  }
  return best;
}

export function buildDoorway(kit: Kit, w: number = ARCH.door.w, h: number = ARCH.door.h, t: number = ARCH.wallT): Built {
  const D = ARCH.door;
  const m = kitMaterials(kit);
  const g = group('doorway');
  const L = doorLayout(w, t);
  // linings (jambs and head) through the wall thickness
  for (const s of [-1, 1]) kit.mesh(kit.box(D.lining, h + D.lining, t + 0.002, 0.002), m.walnut(0.1, h), s * (w / 2 + D.lining / 2), (h + D.lining) / 2, 0, g, 'lining');
  kit.mesh(kit.box(w, D.lining, t + 0.002, 0.002), m.walnut(w, 0.1), 0, h + D.lining / 2, 0, g, 'liningHead');
  // stop beads
  for (const s of [-1, 1]) kit.mesh(kit.box(0.012, h - 0.004, 0.012, 0.002), m.walnut(0.05, h), s * (w / 2 - 0.006), h / 2, t / 2 - D.leafT - 0.008, g, 'stop');
  kit.mesh(kit.box(w - 0.024, 0.012, 0.012, 0.002), m.walnut(w, 0.05), 0, h - 0.006, t / 2 - D.leafT - 0.008, g, 'stopHead');
  // architraves, room face (and the outside face)
  for (const face of [1, -1]) {
    const z = face * (t / 2 + D.casingT / 2);
    // verticals stop under the head piece (they meet, they do not overlap: no shared visible faces)
    for (const s of [-1, 1]) kit.mesh(kit.box(D.casing, h + 0.005, D.casingT, 0.004), m.trim(0.2), s * (w / 2 + 0.005 + D.casing / 2), (h + 0.005) / 2, z, g, 'architrave');
    kit.mesh(kit.box(w + 0.01 + 2 * D.casing, D.casing, D.casingT, 0.004), m.trim(w), 0, h + 0.005 + D.casing / 2, z, g, 'architraveHead');
  }
  // the leaf: a hinged group at the pivot, panelled (stiles, rails, two inset panels), hinges and knob
  const hinge = group('doorHinge');
  hinge.position.set(L.pivot.x, 0, L.pivot.z);
  g.add(hinge);
  const leaf = group('doorLeaf');
  hinge.add(leaf);
  const lw = L.leafW, lh = h - D.gap, lt = D.leafT, sw = 0.11;
  const wood = m.walnut(lw, lh, 4);
  const at = (x: number, y: number, z = -lt / 2): [number, number, number] => [x, y, z];
  kit.mesh(kit.box(sw, lh, lt, 0.003), wood, ...at(sw / 2, lh / 2), leaf, 'stile');
  kit.mesh(kit.box(sw, lh, lt, 0.003), wood, ...at(lw - sw / 2, lh / 2), leaf, 'stile');
  for (const [y, rh] of [[0.11, 0.22], [lh * 0.47, 0.14], [lh - 0.075, 0.15]] as const) kit.mesh(kit.box(lw - 2 * sw, rh, lt, 0.003), wood, ...at(lw / 2, y), leaf, 'rail');
  // recessed panels (thinner, set back from both faces by 8 mm: no coplanar faces with the stiles)
  const pw = lw - 2 * sw;
  for (const [y0, y1] of [[0.22, lh * 0.47 - 0.07], [lh * 0.47 + 0.07, lh - 0.15]] as const) kit.mesh(kit.box(pw + 0.004, y1 - y0 + 0.004, lt - 0.016, 0.004), m.walnut(pw, y1 - y0), ...at(lw / 2, (y0 + y1) / 2), leaf, 'panel');
  // hinges on the hinge edge (barrels on the room side, at the pivot line)
  for (const y of [0.25, lh / 2, lh - 0.25]) kit.mesh(kit.cyl(0.007, 0.007, 0.09, 0.4), m.brass(0.35), 0, y, 0.002, hinge, 'hingeBarrel');
  // knob both faces, latch side
  for (const z of [0.03, -lt - 0.03]) {
    kit.mesh(kit.sphere(0.022, 0.6), m.brass(0.28), lw - 0.065, 1.0, z, leaf, 'knob');
    const neck = kit.mesh(kit.cyl(0.008, 0.008, 0.03, 0.4), m.brass(0.3), lw - 0.065, 1.0, z > 0 ? 0.015 : -lt - 0.015, leaf, 'knobNeck');
    neck.rotation.x = Math.PI / 2;
  }
  const setState = (s: number): void => { hinge.rotation.y = -Math.min(1, Math.max(0, s)) * D.maxAngle; };
  setState(0);
  const anchors: Anchor[] = [
    { name: 'wreathHook', pos: V(lw / 2, 1.62, 0.004), kind: 'hang', normal: V(0, 0, 1) },
    { name: 'threshold', pos: V(0, 0, 0), kind: 'clear', size: [w, t] },
  ];
  // wreath hook follows the leaf: expose it in leaf space via a marker object
  const hook = new THREE.Object3D(); hook.name = 'wreathHook'; hook.position.copy(anchors[0].pos); leaf.add(hook);
  return { group: g, anchors, size: V(w + 2 * (D.casing + 0.005), h + D.casing + 0.005, t + 2 * D.casingT), setState };
}

export const doorway: ComponentDef<{ w: number; h: number; t: number; wallLen: number }> = {
  id: 'doorway', label: 'Doorway with hinged door', category: 'architecture',
  describe: 'Opening 0.86 × 2.05 m in a 140 mm wall: walnut linings, stop beads, 75 mm architraves both faces, four-panel walnut leaf 42 mm thick hinged on the left (pivot at the room-side hinge corner, 3 mm gaps), brass hinges and knobs. Opens into the room up to 90°. Built inside a wall section (default 2.2 m).',
  defaults: { w: ARCH.door.w, h: ARCH.door.h, t: ARCH.wallT, wallLen: 2.2 }, slots: ['wall', 'wallTrim', 'tableWood', 'metal'],
  variants: { wide: { w: 0.96 }, tall: { h: 2.15 } },
  build(kit, o) {
    const { w, h, t, wallLen } = { ...this.defaults, ...o };
    const g = group('doorwayInWall');
    g.add(buildWall(kit, wallLen, ARCH.wallH, t, [{ x: 0, w: w + 2 * ARCH.door.lining, bottom: 0, top: h + ARCH.door.lining }]));
    const d = buildDoorway(kit, w, h, t);
    g.add(d.group);
    return { group: g, anchors: d.anchors, size: V(wallLen, ARCH.wallH, t + 2 * ARCH.door.casingT), setState: d.setState };
  },
};

// ------------------------------------------------------------------ window
export function buildWindow(kit: Kit, w: number = ARCH.window.w, h: number = ARCH.window.h, t: number = ARCH.wallT): Built {
  const m = kitMaterials(kit);
  const g = group('window');
  const f = 0.05, fd = 0.07; // frame width and depth (set back from the room face)
  const z0 = -0.01; // frame centre plane
  const wood = m.walnut(w, h);
  // reveal linings
  for (const s of [-1, 1]) kit.mesh(kit.box(0.018, h, t + 0.002, 0.002), wood, s * (w / 2 + 0.009), h / 2, 0, g, 'reveal');
  kit.mesh(kit.box(w + 0.036, 0.018, t + 0.002, 0.002), wood, 0, h + 0.009, 0, g, 'revealHead');
  // frame and glazing bars (2 × 3 lights)
  for (const s of [-1, 1]) kit.mesh(kit.box(f, h, fd, 0.004), wood, s * (w / 2 - f / 2), h / 2, z0, g, 'frame');
  for (const y of [f / 2, h - f / 2]) kit.mesh(kit.box(w - 2 * f, f, fd, 0.004), wood, 0, y, z0, g, 'frame');
  kit.mesh(kit.box(0.028, h - 2 * f, fd * 0.7, 0.003), wood, 0, h / 2, z0, g, 'glazingBar');
  for (const k of [1, 2]) kit.mesh(kit.box(w - 2 * f, 0.022, fd * 0.6, 0.003), wood, 0, f + ((h - 2 * f) * k) / 3, z0, g, 'glazingBar'); // shallower than the upright: crossing faces never coincide
  const pane = new THREE.Mesh(kit.plane(w - 2 * f, h - 2 * f), m.glass());
  pane.position.set(0, h / 2, z0); pane.renderOrder = 2; pane.name = 'glass';
  g.add(pane);
  // sill: projects 55 mm into the room, 6 mm below the opening; exterior sill below
  const sillD = t / 2 + 0.055;
  kit.mesh(kit.box(w + 0.12, 0.035, sillD, 0.006), m.walnut(w, 0.2), 0, -0.0175 - 0.006, t / 2 + 0.055 - sillD / 2, g, 'sill');
  kit.mesh(kit.box(w + 0.08, 0.03, 0.09, 0.005), m.trim(w), 0, -0.04, -t / 2 - 0.03, g, 'outerSill');
  return {
    group: g, size: V(w + 0.12, h + 0.04, t + 0.12),
    anchors: [{ name: 'sill', pos: V(0, -0.006, t / 2 + 0.03), kind: 'support', size: [w, 0.05] }],
  };
}

export const windowUnit: ComponentDef<{ w: number; h: number; sill: number; wallLen: number }> = {
  id: 'window', label: 'Window with frame and sill', category: 'architecture',
  describe: 'Opening 1.0 × 1.1 m, sill at 0.95 m: walnut reveals, 50 mm frame with 2 × 3 glazing bars, glass, room sill projecting 55 mm, exterior sill. Built inside a wall section (default 2.0 m).',
  defaults: { w: ARCH.window.w, h: ARCH.window.h, sill: ARCH.window.sill, wallLen: 2.0 }, slots: ['wall', 'wallTrim', 'tableWood'],
  variants: { narrow: { w: 0.7 }, low: { sill: 0.75 } },
  build(kit, o) {
    const { w, h, sill, wallLen } = { ...this.defaults, ...o };
    const g = group('windowInWall');
    g.add(buildWall(kit, wallLen, ARCH.wallH, ARCH.wallT, [{ x: 0, w: w + 0.036, bottom: sill, top: sill + h + 0.018 }]));
    const win = buildWindow(kit, w, h);
    win.group.position.y = sill;
    g.add(win.group);
    return { group: g, size: V(wallLen, ARCH.wallH, ARCH.wallT + 0.12), anchors: win.anchors.map((a) => ({ ...a, pos: a.pos.clone().add(V(0, sill, 0)) })) };
  },
};

// ------------------------------------------------------------------ ceiling
export const ceiling: ComponentDef<{ w: number; d: number; h: number; beams: number; beamLen: number }> = {
  id: 'ceiling', label: 'Ceiling with beams', category: 'architecture',
  describe: 'Plaster ceiling w × d (default 2.4 × 2.0 m) at height 2.6 m (underside), walnut beams 120 × 160 mm across the width, spaced evenly, with a cornice strip at the walls.',
  defaults: { w: 2.4, d: 2.0, h: ARCH.wallH, beams: 3, beamLen: 0 }, slots: ['wall', 'tableWood', 'wallTrim'],
  build(kit, o) {
    const { w, d, h, beams, beamLen } = { ...this.defaults, ...o };
    const bl = beamLen || w - 0.01;
    const m = kitMaterials(kit);
    const g = group('ceiling');
    const slab = kit.mesh(kit.box(w, 0.06, d, 0), m.ceiling(w, d), 0, h + 0.03, 0, g, 'ceilingSlab');
    slab.castShadow = false;
    for (let i = 0; i < beams; i++) {
      const z = -d / 2 + (d * (i + 0.5)) / beams;
      // beams run into the slab (top 10 mm inside it) and end inside the walls (beamLen): no faces shared with either
      kit.mesh(kit.box(bl, 0.17, 0.12, 0.008), m.walnut(bl, 0.2), 0, h - 0.075, z, g, 'beam');
    }
    return { group: g, size: V(w, 0.22, d), anchors: [{ name: 'underside', pos: V(0, h, 0), kind: 'hang', normal: V(0, -1, 0) }] };
  },
};

// ------------------------------------------------------------------ framed wall panels (reference pass)
/** One box of a framed panel (local metres, back on z = 0): `mat` says which material it takes. */
export interface PanelPart { name: string; mat: 'field' | 'frame' | 'bead'; w: number; h: number; d: number; x: number; y: number; z: number }

export const PANEL = { frame: 0.065, frameD: 0.026, fieldD: 0.01, bead: 0.009, beadD: 0.007, gap: 0.001 } as const;

/** Panel boxes as data: a recessed field, a walnut moulding frame (stiles full height, rails between
 *  them), and a fine gold bead inside the frame on the field. Faces that could share a plane are kept
 *  1 mm apart or face each other (unit-tested with the gifts' coplanar rule). Origin: bottom centre. */
export function panelParts(w: number, h: number): PanelPart[] {
  const P = PANEL, f = P.frame, iw = w - 2 * f, ih = h - 2 * f;
  const parts: PanelPart[] = [
    { name: 'panelField', mat: 'field', w: iw + 0.02, h: ih + 0.02, d: P.fieldD, x: 0, y: h / 2, z: P.fieldD / 2 }, // tucked 10 mm under the frame
  ];
  for (const s of [-1, 1]) parts.push({ name: 'panelStile', mat: 'frame', w: f, h, d: P.frameD, x: s * (w / 2 - f / 2), y: h / 2, z: P.frameD / 2 });
  for (const y of [f / 2, h - f / 2]) parts.push({ name: 'panelRail', mat: 'frame', w: iw - 2 * P.gap, h: f, d: P.frameD - 0.002, x: 0, y, z: (P.frameD - 0.002) / 2 });
  // bead: sits on the field against the frame's inner edges; uprights full inner height, cross pieces
  // between them, each a little shallower so crossing faces never coincide
  const b = P.bead, bz = P.fieldD;
  for (const s of [-1, 1]) parts.push({ name: 'panelBead', mat: 'bead', w: b, h: ih - 2 * P.gap, d: P.beadD, x: s * (iw / 2 - b / 2 - P.gap), y: h / 2, z: bz + P.beadD / 2 });
  for (const y of [f + b / 2 + P.gap, h - f - b / 2 - P.gap]) parts.push({ name: 'panelBead', mat: 'bead', w: iw - 2 * b - 4 * P.gap, h: b, d: P.beadD - 0.0012, x: 0, y, z: bz + (P.beadD - 0.0012) / 2 });
  return parts;
}

/** Framed panel built from panelParts, merged to three meshes (field, frame, bead). */
export function buildPanel(kit: Kit, w: number, h: number): THREE.Group {
  const m = kitMaterials(kit);
  const g = group('wallPanel');
  const mats = { field: m.panel(w, h), frame: m.walnut(w, h), bead: m.brass(0.32) };
  const geos: Record<PanelPart['mat'], THREE.BufferGeometry[]> = { field: [], frame: [], bead: [] };
  for (const p of panelParts(w, h)) geos[p.mat].push(new THREE.BoxGeometry(p.w, p.h, p.d).translate(p.x, p.y, p.z));
  for (const k of ['field', 'frame', 'bead'] as const) {
    const merged = mergeGeometries(geos[k], false)!;
    geos[k].forEach((x) => x.dispose());
    const mesh = kit.mesh(kit.reg.geometry(merged), mats[k], 0, 0, 0, g, k === 'field' ? 'panelField' : k === 'frame' ? 'panelFrame' : 'panelBead');
    if (k === 'bead') mesh.castShadow = false;
  }
  return g;
}

export const wallPanel: ComponentDef<{ w: number; h: number }> = {
  id: 'wallPanel', label: 'Framed cranberry wall panel', category: 'architecture',
  describe: 'Wall panel w × h (default 1.1 × 1.3 m): cranberry field (panel slot) recessed in a 65 mm walnut moulding frame 26 mm deep, with a 9 mm gold bead inside the frame. Back on z = 0 (fixes to a wall room face), origin at the bottom centre. Three draw calls (field, frame, bead), batched with the other panels once assembled.',
  defaults: { w: 1.1, h: 1.3 }, slots: ['panel', 'tableWood', 'metal'],
  variants: { wainscot: { w: 1.1, h: 0.68 }, narrow: { w: 0.5 } },
  build(kit, o) {
    const { w, h } = { ...this.defaults, ...o };
    const g = buildPanel(kit, w, h);
    return { group: g, size: V(w, h, PANEL.frameD), anchors: [{ name: 'field', pos: V(0, h / 2, PANEL.fieldD), kind: 'attach', normal: V(0, 0, 1), size: [w - 2 * PANEL.frame, h - 2 * PANEL.frame] }] };
  },
};

/** Ivory crown moulding along the top of a wall: a stepped profile (three boxes) under the ceiling. Back on
 *  z = 0, runs along x, top at y = h. */
export function buildCornice(kit: Kit, len: number, h: number = ARCH.wallH): THREE.Group {
  const m = kitMaterials(kit);
  const g = group('cornice');
  const mat = m.ivory(0.5);
  const steps: [number, number, number][] = [[0.09, 0.03, h - 0.045], [0.05, 0.055, h - 0.115], [0.022, 0.075, h - 0.151]]; // [height, depth, centre y]
  steps.forEach(([sh, sd, y], i) => { const c = kit.mesh(kit.box(len - i * 0.002, sh, sd, 0.004), mat, 0, y, sd / 2, g, 'cornice'); c.castShadow = false; });
  return g;
}

// ------------------------------------------------------------------ night view through the window
/** A painted night beyond the window (procedural canvas, no image file): deep blue sky with stars and a
 *  soft moon glow, snowy ground and fir silhouettes with snow on their tiers. Restrained and cool, so the
 *  warm interior reads against it. Two planes for a little parallax: sky/hills far, firs nearer. */
export function buildNightView(kit: Kit, w = 3.2, h = 2.6): THREE.Group {
  const g = group('nightView');
  const paint = (W: number, H: number, draw: (c: CanvasRenderingContext2D) => void, alpha: boolean): THREE.CanvasTexture => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d')!;
    if (!alpha) { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); }
    draw(x);
    const t = kit.reg.texture(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  const rnd = seededNV(5);
  const sky = paint(512, 416, (c) => { c.scale(0.5, 0.5);
    const gr = c.createLinearGradient(0, 0, 0, 832);
    gr.addColorStop(0, '#08122b'); gr.addColorStop(0.55, '#14254a'); gr.addColorStop(0.8, '#253b66'); gr.addColorStop(1, '#2c4570');
    c.fillStyle = gr; c.fillRect(0, 0, 1024, 832);
    const moon = c.createRadialGradient(250, 170, 0, 250, 170, 230);
    moon.addColorStop(0, 'rgba(220,230,255,0.55)'); moon.addColorStop(0.08, 'rgba(200,215,250,0.25)'); moon.addColorStop(1, 'rgba(120,150,220,0)');
    c.fillStyle = moon; c.fillRect(0, 0, 1024, 832);
    c.fillStyle = '#eef3ff'; c.beginPath(); c.arc(250, 170, 16, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 260; i++) { const y = rnd() ** 1.6 * 560; c.globalAlpha = 0.25 + rnd() * 0.6; c.fillRect(rnd() * 1024, y, 1 + (rnd() > 0.93 ? 1 : 0), 1 + (rnd() > 0.93 ? 1 : 0)); }
    c.globalAlpha = 1;
    // distant snowy hills
    c.fillStyle = '#5d7299';
    c.beginPath(); c.moveTo(0, 640); for (let x = 0; x <= 1024; x += 16) c.lineTo(x, 610 + 26 * Math.sin(x / 140) + 12 * Math.sin(x / 47)); c.lineTo(1024, 832); c.lineTo(0, 832); c.fill();
    c.fillStyle = '#8fa3c6';
    c.beginPath(); c.moveTo(0, 700); for (let x = 0; x <= 1024; x += 16) c.lineTo(x, 690 + 14 * Math.sin(x / 90 + 1)); c.lineTo(1024, 832); c.lineTo(0, 832); c.fill();
    // a far row of small dark firs
    c.fillStyle = '#1b2a45';
    for (let i = 0; i < 40; i++) { const x = rnd() * 1024, s = 18 + rnd() * 26, y = 640 + rnd() * 30; c.beginPath(); c.moveTo(x, y - s * 2.2); c.lineTo(x + s * 0.55, y); c.lineTo(x - s * 0.55, y); c.fill(); }
  }, false);
  const firs = paint(768, 624, (c) => { c.scale(0.75, 0.75);
    c.fillStyle = '#c9d6ee'; c.fillRect(0, 760, 1024, 72); // snow ground in front
    for (const [x, s] of [[120, 1.0], [330, 0.75], [560, 1.15], [800, 0.85], [960, 1.05]] as const) {
      const base = 790, H = 520 * s, W = 210 * s;
      c.fillStyle = '#0f1d2c';
      for (let k = 0; k < 5; k++) { const t0 = k / 5, y = base - H * t0, ww = W * (1 - t0 * 0.8); c.beginPath(); c.moveTo(x, y - H * 0.32); c.lineTo(x + ww / 2, y); c.lineTo(x - ww / 2, y); c.fill(); }
      c.fillStyle = 'rgba(214,226,246,0.85)'; // snow on each tier
      for (let k = 0; k < 5; k++) { const t0 = k / 5, y = base - H * t0, ww = W * (1 - t0 * 0.8); c.beginPath(); c.moveTo(x - ww * 0.42, y - 4); c.quadraticCurveTo(x, y - H * 0.12, x + ww * 0.42, y - 4); c.quadraticCurveTo(x, y - H * 0.05, x - ww * 0.42, y - 4); c.fill(); }
    }
    c.fillStyle = 'rgba(235,242,255,0.8)';
    for (let i = 0; i < 160; i++) { c.beginPath(); c.arc(rnd() * 1024, rnd() * 760, 0.8 + rnd() * 1.6, 0, Math.PI * 2); c.fill(); } // falling snow
  }, true);
  const far = new THREE.Mesh(kit.plane(w * 1.5, h * 1.5), kit.reg.material(new THREE.MeshBasicMaterial({ map: sky, color: 0xb8c4dc, fog: false })));
  far.position.set(0, 0, -1.6); far.name = 'nightSky';
  const near = new THREE.Mesh(kit.plane(w, h), kit.reg.material(new THREE.MeshBasicMaterial({ map: firs, color: 0xb8c4dc, transparent: true, depthWrite: false, fog: false })));
  near.position.set(0, -0.15, -0.6); near.name = 'nightFirs'; near.renderOrder = 1;
  g.add(far, near);
  return g;
}
function seededNV(seed: number): () => number { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1_000_000) / 1_000_000; }; }
