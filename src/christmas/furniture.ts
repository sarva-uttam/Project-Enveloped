// Furniture and presentation surfaces: console table, display pedestal, mantel shelf. Each exposes its
// usable support surfaces as anchors (top height and the area that can hold objects) and keeps a clear
// zone for a future hand interaction, so decorative dressing has a stated boundary.
import * as THREE from 'three';
import type { ComponentDef } from './types';
import { kitMaterials } from './materials';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RUNNER_SHAPE } from '../render/textures';
import type { Kit } from '../scene/kit';

/** Runner thickness and width (m): the invitation box rests on it. */
export const RUNNER_T = 0.004;
export const RUNNER_W = RUNNER_SHAPE.w;

/** Burgundy velvet runner across the console from the back edge, over the front edge and down into a
 *  point, with a gold border drawn to follow its outline and a small gold tassel at the point. One mesh
 *  (flat part and drape share one unfolded mask image), one tassel. Origin: console top centre. */
export function buildRunner(kit: Kit, depth: number): THREE.Group {
  const S = RUNNER_SHAPE, t = RUNNER_T, L = S.top + S.drape;
  const g = group('runner');
  const back = -depth / 2 + 0.012, flat = depth / 2 - back; // flat length on the top
  const top = new THREE.BoxGeometry(S.w, t, flat).translate(0, t / 2, back + flat / 2);
  const sh = new THREE.Shape();
  sh.moveTo(-S.w / 2, 0); sh.lineTo(S.w / 2, 0); sh.lineTo(S.w / 2, -(S.drape - S.point)); sh.lineTo(0, -S.drape); sh.lineTo(-S.w / 2, -(S.drape - S.point)); sh.closePath();
  const drape = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }).translate(0, t, depth / 2 + 0.001);
  // unfolded mask coordinates: v runs from the back end (image top) along the flat part, then down the drape
  const uvTop = (g2: THREE.BufferGeometry, along: (x: number, y: number, z: number) => number): THREE.BufferGeometry => {
    const ng = g2.index ? g2.toNonIndexed() : g2;
    const p = ng.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + S.w / 2) / S.w; uv[i * 2 + 1] = 1 - Math.min(1, Math.max(0, along(p.getX(i), p.getY(i), p.getZ(i)) / L)); }
    ng.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return ng;
  };
  const a = uvTop(top, (_x, _y, z) => ((z - back) / flat) * S.top);
  const b = uvTop(drape, (_x, y) => S.top + (t - y));
  for (const x of [a, b]) for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k);
  const merged = mergeGeometries([a, b], false)!;
  [top, drape, a, b].forEach((x) => x.dispose());
  const mat = kitMaterials(kit).wrap('velvet', 'velvet', 'metal', 'runner', [1, 1], { velvet: true, aspect: L / S.w, size: 512, foilMetal: 0.75, foilRough: 0.32, relief: 'fabric' });
  const mesh = kit.mesh(kit.reg.geometry(merged), mat, 0, 0, 0, g, 'runnerCloth');
  mesh.castShadow = false;
  // tassel: cap and fringe cone at the point
  const brass = kitMaterials(kit).brass(0.3);
  const tz = depth / 2 + 0.001 + t / 2, ty = t - S.drape;
  kit.mesh(kit.sphere(0.007, 0.4), brass, 0, ty - 0.004, tz, g, 'tasselCap').castShadow = false;
  const fr = kit.mesh(kit.cyl(0.004, 0.009, 0.034, 0.35), brass, 0, ty - 0.026, tz, g, 'tassel');
  fr.castShadow = false;
  return g;
}

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };

/** Console table: walnut top with a rounded edge, apron with a drawer front, square tapered legs, lower
 *  shelf. Back against a wall: back edge at z = -d/2. */
export const consoleTable: ComponentDef<{ w: number; d: number; h: number; runner: number }> = {
  id: 'console', label: 'Console table', category: 'furniture',
  describe: 'Walnut console, w × d × h (default 1.10 × 0.40 × 0.80 m), 35 mm top with rounded edge, 90 mm apron with a drawer front and brass pull, 50 mm square legs, lower shelf at 0.18 m. Optional burgundy velvet runner (34 cm wide, 4 mm) from the back edge over the front into a pointed drape with a gold border and tassel; the invitation box rests on it. Back edge on z = −d/2 for wall placement.',
  defaults: { w: 1.1, d: 0.4, h: 0.8, runner: 0 }, slots: ['tableWood', 'metal', 'velvet'],
  variants: { narrow: { w: 0.9 }, deep: { d: 0.48 }, runner: { runner: 1 } },
  build(kit, o) {
    const { w, d, h, runner } = { ...this.defaults, ...o };
    const m = kitMaterials(kit);
    const g = group('console');
    const top = 0.035, legS = 0.05, apronH = 0.09; // aprons sit between the legs, 6 mm in from their faces
    kit.mesh(kit.box(w, top, d, 0.008), m.walnut(w, d, 4), 0, h - top / 2, 0, g, 'consoleTop');
    const lx = w / 2 - 0.05, lz = d / 2 - 0.045;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      kit.mesh(kit.box(legS, h - top, legS, 0.005), m.walnut(0.05, h), sx * lx, (h - top) / 2, sz * lz, g, 'leg');
    }
    // aprons set 6 mm in from the leg faces (no shared visible faces)
    // aprons stop 2 mm under the top's underside (the legs reach it): no coincident faces
    kit.mesh(kit.box(2 * lx - legS * 0.6, apronH - 0.002, 0.022, 0.003), m.walnut(w, 0.1), 0, h - top - apronH / 2 - 0.001, lz - 0.006, g, 'apronFront');
    kit.mesh(kit.box(2 * lx - legS * 0.6, apronH - 0.002, 0.022, 0.003), m.walnut(w, 0.1), 0, h - top - apronH / 2 - 0.001, -lz + 0.006, g, 'apronBack');
    for (const s of [-1, 1]) kit.mesh(kit.box(0.022, apronH - 0.002, 2 * lz - legS * 0.6, 0.003), m.walnut(d, 0.1), s * (lx - 0.006), h - top - apronH / 2 - 0.001, 0, g, 'apronSide');
    // drawer front proud of the apron by 4 mm, brass pull
    kit.mesh(kit.box(w * 0.42, apronH - 0.022, 0.012, 0.003), m.walnut(w * 0.4, 0.08), 0, h - top - apronH / 2, lz + 0.009, g, 'drawer');
    const pull = kit.mesh(kit.cyl(0.006, 0.006, 0.09, 0.4), m.brass(0.3), 0, h - top - apronH / 2, lz + 0.025, g, 'pull');
    pull.rotation.z = Math.PI / 2;
    kit.mesh(kit.box(2 * lx - 0.02, 0.022, 2 * lz - 0.02, 0.004), m.walnut(w, d), 0, 0.18, 0, g, 'lowerShelf');
    const usable: [number, number] = [w - 0.04, d - 0.04];
    const rt = runner ? RUNNER_T : 0;
    if (runner) { const r = buildRunner(kit, d); r.position.y = h; g.add(r); }
    return {
      group: g, size: V(w, h, d),
      anchors: [
        { name: 'top', pos: V(0, h, 0), kind: 'support', size: usable },
        // centre third of the top kept free of decoration for the future hand interaction (invitation)
        // (with the runner, the box rests on the cloth: the zone's surface is the runner's top)
        { name: 'interactionZone', pos: V(0, h + rt, 0.02), kind: 'clear', size: [0.36, 0.3] },
        { name: 'topLeft', pos: V(-w * 0.34, h, -0.02), kind: 'support', size: [w * 0.26, d - 0.08] },
        { name: 'topRight', pos: V(w * 0.34, h, -0.02), kind: 'support', size: [w * 0.26, d - 0.08] },
        { name: 'lowerShelf', pos: V(0, 0.191, 0), kind: 'support', size: [2 * lx - 0.06, 2 * lz - 0.06] },
      ],
    };
  },
};

/** Display pedestal: square plinth, fluted-look column (12-sided), square cap with an evergreen cloth top. */
export const pedestal: ComponentDef<{ h: number; top: number }> = {
  id: 'pedestal', label: 'Display pedestal', category: 'furniture',
  describe: 'Walnut pedestal, height 0.95 m (default), 0.32 m square cap with a 4 mm evergreen cloth inset, 12-sided column, stepped plinth. Origin at the floor centre.',
  defaults: { h: 0.95, top: 0.32 }, slots: ['tableWood', 'tableCloth', 'metal'],
  variants: { low: { h: 0.7 }, wide: { top: 0.4 } },
  build(kit, o) {
    const { h, top } = { ...this.defaults, ...o };
    const m = kitMaterials(kit);
    const g = group('pedestal');
    kit.mesh(kit.box(top + 0.06, 0.06, top + 0.06, 0.008), m.walnut(top, top), 0, 0.03, 0, g, 'plinth');
    kit.mesh(kit.box(top + 0.02, 0.04, top + 0.02, 0.006), m.walnut(top, top), 0, 0.08, 0, g, 'plinthStep');
    kit.mesh(kit.cyl(top * 0.3, top * 0.34, h - 0.16, 0.43), m.walnut(0.3, h), 0, 0.1 + (h - 0.16) / 2, 0, g, 'column');
    kit.mesh(kit.box(top, 0.06, top, 0.008), m.walnut(top, top), 0, h - 0.03, 0, g, 'cap');
    kit.mesh(kit.box(top - 0.04, 0.004, top - 0.04, 0), m.evergreenCloth(top, top), 0, h + 0.002, 0, g, 'capCloth');
    kit.mesh(kit.box(top + 0.004, 0.012, top + 0.004, 0.003), m.brass(0.35), 0, h - 0.066, 0, g, 'brassBand');
    return { group: g, size: V(top + 0.06, h + 0.004, top + 0.06), anchors: [{ name: 'top', pos: V(0, h + 0.004, 0), kind: 'support', size: [top - 0.05, top - 0.05] }] };
  },
};

/** Mantel-style wall shelf: walnut board with a moulded front edge on two corbels. Back on z = 0. */
export const mantelShelf: ComponentDef<{ w: number; d: number; y: number }> = {
  id: 'mantel', label: 'Mantel shelf', category: 'furniture',
  describe: 'Wall-mounted walnut shelf, w × d (default 1.20 × 0.20 m), 45 mm board at height y (default 1.25 m, top surface) on two corbels; back face on z = 0. Garland hooks under the front edge.',
  defaults: { w: 1.2, d: 0.2, y: 1.25 }, slots: ['tableWood', 'metal'],
  variants: { short: { w: 0.8 }, low: { y: 1.05 } },
  build(kit, o) {
    const { w, d, y } = { ...this.defaults, ...o };
    const m = kitMaterials(kit);
    const g = group('mantel');
    const t = 0.045;
    kit.mesh(kit.box(w, t, d, 0.008), m.walnut(w, d, 4), 0, y - t / 2, d / 2, g, 'shelfBoard');
    kit.mesh(kit.box(w - 0.02, 0.022, 0.02, 0.006), m.walnut(w, 0.05), 0, y - t - 0.011, d - 0.012, g, 'shelfMoulding');
    for (const s of [-1, 1]) {
      kit.mesh(kit.box(0.05, 0.2, d - 0.03, 0.006), m.walnut(0.05, 0.2), s * (w / 2 - 0.12), y - t - 0.1 - 0.002, (d - 0.03) / 2, g, 'corbel');
    }
    for (const s of [-1, 1]) kit.mesh(kit.sphere(0.006, 0.3), m.brass(0.35), s * (w / 2 - 0.03), y - t - 0.008, d - 0.01, g, 'garlandHook');
    return {
      group: g, size: V(w, 0.26, d),
      anchors: [
        { name: 'top', pos: V(0, y, d / 2), kind: 'support', size: [w - 0.04, d - 0.03] },
        { name: 'garlandL', pos: V(-(w / 2 - 0.03), y - t - 0.014, d - 0.01), kind: 'attach' },
        { name: 'garlandR', pos: V(w / 2 - 0.03, y - t - 0.014, d - 0.01), kind: 'attach' },
      ],
    };
  },
};
