// Merry Christmas template: living-room pieces that the shared Christmas kit does not have (fireplace and
// fire, poker and stand, upholstered seating, coffee table, fireside cushion, floor lamp, firewood basket,
// stockings, mantel village, pillar candles, curtains, large window, poinsettia, music box, teddy bear,
// Santa Claus balloon, framed painting). Procedural geometry; colours from palette slots where the kit has
// one, fixed design colours otherwise (paint.ts). Origins at the base centre on their support, front +z,
// unless stated. Called by set.ts.
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';
import { kitMaterials } from '../../christmas/materials';
import { canvasTexture, fixedMat, seeded, stockingTexture, paintingTexture } from './paint';
import { fieldstoneTexture, hearthTexture } from './parts-surfaces';
import { FIREPLACE, POKER } from './plan';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };

/** A piece with optional animation (fire flicker, candle, balloon bob). */
export interface Piece { group: THREE.Group; tick?(time: number): void }

/** Plush upholstery bound to a palette slot: matte pile with a soft sheen at grazing angles. */
export function upholstery(kit: Kit, slot: 'berry' | 'velvet' | 'giftA' = 'berry', tint = 0.82): THREE.MeshPhysicalMaterial {
  const m = kit.reg.material(new THREE.MeshPhysicalMaterial({ roughness: 0.88, metalness: 0, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffc8c0) }));
  kit.reg.bind(m, slot, tint);
  return m;
}

function stoneMat(kit: Kit, base: THREE.Texture, w: number, h: number, tile = 0.9, color = 0xffffff): THREE.MeshStandardMaterial {
  const t = base.clone(); t.needsUpdate = true; kit.reg.texture(t);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(0.3, w / tile), Math.max(0.3, h / tile));
  return fixedMat(kit, t, { rough: 0.95, color });
}

// ------------------------------------------------------------------ fireplace
/** Stone chimney breast to the ceiling with a real firebox opening, raised hearth slab and a walnut mantel.
 *  Origin: floor, centre of the breast's back face (on the back wall's room face); front +z. */
export function fireplace(kit: Kit, ceilingH: number): Piece & { fire: Fire; mantelTop: number; front: number } {
  const F = FIREPLACE, g = group('fireplace'), m = kitMaterials(kit);
  const stoneTex = fieldstoneTexture(kit);
  const flags = hearthTexture(kit);
  const bw = F.breastW, bd = F.breastD, fb = F.firebox;
  const sideW = (bw - fb.w) / 2;
  for (const s of [-1, 1]) kit.mesh(kit.box(sideW, ceilingH, bd, 0.01), stoneMat(kit, stoneTex, sideW, ceilingH), s * (fb.w / 2 + sideW / 2), ceilingH / 2, bd / 2, g, 'breastSide');
  kit.mesh(kit.box(fb.w, ceilingH - fb.h, bd, 0.01), stoneMat(kit, stoneTex, fb.w, ceilingH - fb.h), 0, fb.h + (ceilingH - fb.h) / 2, bd / 2, g, 'breastTop');
  // firebox: soot-dark brick back, sides and floor
  const soot = fixedMat(kit, canvasTexture(kit, 64, 64, (c, w, h) => {
    c.fillStyle = '#2a1712'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < w; x += 16) { c.fillStyle = `rgb(${60 + ((x * 7 + y) % 20)},${30 + ((x + y) % 10)},22)`; c.fillRect(x + 1, y + 1, 14, 6); }
  }, { repeat: [2, 2] }), { rough: 1 });
  const back = bd - fb.d;
  kit.mesh(kit.box(fb.w, fb.h, 0.02), soot, 0, fb.h / 2, back, g, 'fireboxBack');
  for (const s of [-1, 1]) kit.mesh(kit.box(0.02, fb.h, fb.d), soot, s * (fb.w / 2 - 0.012), fb.h / 2, back + fb.d / 2, g, 'fireboxSide');
  kit.mesh(kit.box(fb.w - 0.03, 0.02, fb.d), soot, 0, 0.1, back + fb.d / 2, g, 'fireboxFloor');
  // stepped arch stones over the opening (keystone in the middle)
  const lintel = stoneMat(kit, stoneTex, fb.w + 0.2, 0.16);
  kit.mesh(kit.box(fb.w + 0.24, 0.17, 0.05, 0.008), lintel, 0, fb.h + 0.085, bd + 0.025, g, 'lintel');
  // hearth slab (raised stone), in front of the breast
  const H = F.hearth;
  kit.mesh(kit.box(H.w, H.h, H.d, 0.01), stoneMat(kit, flags, H.w, H.d, 0.6, 0x9a8c84), 0, H.h / 2, bd + H.d / 2, g, 'hearth');
  kit.mesh(kit.box(fb.w - 0.04, H.h, bd - back - 0.01), stoneMat(kit, flags, fb.w, 0.3, 0.6, 0x7a6e68), 0, H.h / 2, back + (bd - back) / 2, g, 'hearthInner');
  // iron grate holding the logs
  const iron = fixedMat(kit, null, { color: 0x1c1a1c, rough: 0.6, metal: 0.6 });
  for (const s of [-1, 1]) { kit.mesh(kit.box(0.03, 0.16, 0.03, 0.004), iron, s * 0.28, H.h + 0.08, bd - 0.05, g, 'grateDog'); kit.mesh(kit.sphere(0.025, 0.5), iron, s * 0.28, H.h + 0.18, bd - 0.05, g, 'grateFinial'); }
  for (let i = 0; i < 5; i++) kit.mesh(kit.box(0.6, 0.012, 0.012, 0.002), iron, 0, H.h + 0.035, back + 0.06 + i * 0.05, g, 'grateBar');
  kit.mesh(kit.box(0.62, 0.015, 0.015, 0.002), iron, 0, H.h + 0.12, bd - 0.05, g, 'grateFront');
  // walnut mantel shelf on corbels
  const M = F.mantel;
  kit.mesh(kit.box(M.w, M.t, M.d, 0.008), m.walnut(M.w, M.d), 0, M.y - M.t / 2, bd + M.d / 2 - 0.03, g, 'mantel');
  for (const s of [-1, 1]) kit.mesh(kit.box(0.08, 0.16, 0.12, 0.006), m.walnut(0.1, 0.2), s * (M.w / 2 - 0.14), M.y - M.t - 0.08, bd + 0.06, g, 'corbel');
  const fire = new Fire(kit);
  fire.group.position.set(0, H.h + 0.05, back + fb.d * 0.5);
  g.add(fire.group);
  return { group: g, fire, mantelTop: M.y, front: bd + M.d - 0.03, tick: (t) => fire.tick(t) };
}

/** Burning logs: bark-textured logs on the grate, a glowing ember bed, stepped pixel flames (crossed planes
 *  with an animated shader: pale-gold core, gold, orange, red edge), a few rising sparks. Gentle flicker
 *  (Q42); `glow` is read by the lighting for the fire light. `stir` (0..1, set by the poker) flares it. */
export class Fire {
  readonly group = group('fire');
  glow = 1;
  stir = 0;
  private readonly flames: THREE.ShaderMaterial;
  private readonly sparks: THREE.Points;
  private readonly sparkSeed: Float32Array;
  private readonly embers: THREE.MeshBasicMaterial;
  readonly logs: THREE.Group = group('logs');

  constructor(kit: Kit) {
    const bark = kitMaterials(kit).bark();
    const endMat = fixedMat(kit, null, { color: 0xc8a070, rough: 1 });
    this.group.add(this.logs);
    const logs: [number, number, number, number, number][] = [[-0.06, 0.05, 0.02, 0.55, 0.15], [0.07, 0.05, -0.04, 0.52, -0.2], [0, 0.12, 0, 0.5, 0.05]];
    for (const [x, y, z, len, rot] of logs) {
      const holder = new THREE.Group(); holder.position.set(x, y, z); holder.rotation.y = rot; this.logs.add(holder);
      const l = kit.mesh(kit.cyl(0.055, 0.06, len, 0.6), bark, 0, 0, 0, holder, 'log');
      l.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) { const end = kit.mesh(kit.cyl(0.05, 0.05, 0.004, 0.6), endMat, 0, s * (len / 2 + 0.002), 0, l, 'logEnd'); end.castShadow = false; }
    }
    this.embers = kit.reg.material(new THREE.MeshBasicMaterial({ color: 0xff5a1a, toneMapped: false }));
    const bed = new THREE.Mesh(kit.box(0.5, 0.02, 0.22, 0), this.embers);
    bed.position.set(0, 0.0, 0); bed.name = 'emberBed'; this.group.add(bed);
    this.flames = kit.reg.material(new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, power: { value: 1 } },
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float time; uniform float power; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          // Crisp Pixel fire (refinement): the flame is sampled on a coarse cell grid (stepped silhouettes)
          // and its shape advances in small time steps (coherent pixel-art flicker, not noisy flashing)
          vec2 p = (floor(vUv * vec2(22.0, 26.0)) + 0.5) / vec2(22.0, 26.0);
          float tq = floor(time * 12.0) / 12.0;
          float y = p.y;
          float sway = (n(vec2(y*2.6 - tq*1.4, tq*0.35)) - 0.5) * 0.2 * y;
          float x = (p.x - 0.5 - sway) * 2.0;
          float body = (1.0 - y) * (0.6 + 0.4 * n(vec2(p.x*4.0, y*3.0 - tq*1.9))) * power;
          float shape = body - abs(x) * (0.72 + y*0.65) + (n(vec2(p.x*6.0, y*5.0 - tq*2.8)) - 0.5) * 0.18;
          if (shape < 0.03) discard;
          vec3 c = shape > 0.5 ? vec3(1.3,1.12,0.66) : shape > 0.3 ? vec3(1.28,0.86,0.24) : shape > 0.15 ? vec3(1.12,0.46,0.08) : vec3(0.72,0.15,0.04);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    const geo = kit.plane(0.5, 0.5);
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(geo, this.flames);
      const sy = 0.85 + (i === 1 || i === 2 ? 0.25 : 0);
      f.position.set((i - 1.5) * 0.09, 0.03 + 0.25 * sy, (i % 2) * 0.03 - 0.015);
      f.rotation.y = (i % 2 ? 0.5 : -0.5) + i * 0.2;
      f.scale.set(0.6 + (i % 2) * 0.2, sy, 1);
      f.name = 'fireFlame'; f.castShadow = false; f.receiveShadow = false;
      this.group.add(f);
    }
    // small emitters for the stepped halo glow (the halo pass collects meshes named 'flame')
    for (const x of [-0.07, 0.08]) { const e = new THREE.Mesh(kit.sphere(0.012, 0.4), this.embers); e.position.set(x, 0.16, 0.02); e.name = 'flame'; e.scale.setScalar(0.5); this.group.add(e); }
    const N = 18, pos = new Float32Array(N * 3);
    this.sparkSeed = new Float32Array(N);
    const r = seeded(5);
    for (let i = 0; i < N; i++) this.sparkSeed[i] = r();
    const sg = kit.reg.geometry(new THREE.BufferGeometry());
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.sparks = new THREE.Points(sg, kit.reg.material(new THREE.PointsMaterial({ color: 0xffb040, size: 0.004, sizeAttenuation: true, toneMapped: false })));
    this.sparks.name = 'sparks'; this.sparks.frustumCulled = false;
    this.group.add(this.sparks);
  }

  tick(time: number): void {
    const flick = 0.92 + 0.05 * Math.sin(time * 7.3) * Math.sin(time * 2.9 + 1.3) + 0.03 * Math.sin(time * 17.1);
    this.glow = flick * (1 + 0.2 * this.stir);
    this.flames.uniforms.time.value = time;
    this.flames.uniforms.power.value = 1 + 0.18 * this.stir;
    this.embers.color.setRGB(1, 0.32 + 0.08 * Math.sin(time * 3.1) + 0.15 * this.stir, 0.08);
    const p = this.sparks.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.sparkSeed.length; i++) {
      const s = this.sparkSeed[i], period = 2.2 + s * 2.5;
      const k = ((time + s * 13) % period) / period;
      const active = i < 4 || (this.stir > 0.15 && i < 4 + Math.round(this.stir * 10)); // a few sparks; a small, restrained burst when stirred
      p.setXYZ(i, (s - 0.5) * 0.3 + Math.sin(time * 2 + s * 20) * 0.03 * k, active ? 0.1 + k * (0.35 + s * 0.25) : -10, ((s * 7) % 1 - 0.5) * 0.1);
    }
    p.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ poker and stand
/** Fire poker (reference "Pixel art fireplace poker"): brass oval loop handle with a turned collar, dark
 *  iron shaft, hooked tip. Origin at the grip (where the hand closes, just under the loop); the shaft runs
 *  down -y, the hook points +z. A child 'pokerTip' marks the tip. */
export function poker(kit: Kit): THREE.Group {
  const g = group('poker');
  const m = kitMaterials(kit);
  const iron = fixedMat(kit, null, { color: 0x2a2624, rough: 0.55, metal: 0.7 });
  const loop = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.03, 0.007, 6, 16)), m.brass(0.25), 0, 0.075, 0, g, 'pokerLoop');
  loop.scale.set(0.85, 1.25, 1);
  kit.mesh(kit.cyl(0.012, 0.012, 0.07, 0.5), m.brass(0.3), 0, 0.01, 0, g, 'pokerGrip');
  kit.mesh(kit.cyl(0.016, 0.013, 0.02, 0.5), m.brass(0.25), 0, -0.03, 0, g, 'pokerCollar');
  const L = POKER.len - 0.12;
  kit.mesh(kit.cyl(0.0065, 0.0065, L, 0.4), iron, 0, -0.04 - L / 2, 0, g, 'pokerShaft');
  const hook = kit.mesh(kit.cyl(0.006, 0.004, 0.05, 0.4), iron, 0, -0.04 - L + 0.012, 0.022, g, 'pokerHook');
  hook.rotation.x = Math.PI / 2 - 0.5;
  const tip = new THREE.Object3D(); tip.name = 'pokerTip'; tip.position.set(0, -0.04 - L, 0.02); g.add(tip);
  return g;
}

/** Low brass fireside stand: weighted base, post and a hook arm (pointing +x) that the poker's collar rests
 *  in while the poker leans away. Origin at the floor centre; `cradle` is where the poker's grip origin
 *  rests (local). */
export function pokerStand(kit: Kit, h = POKER.standH): { group: THREE.Group; cradle: THREE.Vector3 } {
  const g = group('pokerStand');
  const m = kitMaterials(kit);
  kit.mesh(kit.cyl(0.085, 0.095, 0.025, 0.7), m.brass(0.3), 0, 0.0125, 0, g, 'standBase');
  kit.mesh(kit.cyl(0.009, 0.011, h, 0.4), m.brass(0.28), 0, h / 2 + 0.02, 0, g, 'standPost');
  kit.mesh(kit.sphere(0.018, 0.5), m.brass(0.22), 0, h + 0.03, 0, g, 'standFinial');
  kit.mesh(kit.box(0.06, 0.012, 0.012, 0.002), m.brass(0.3), 0.03, h - 0.06, 0, g, 'standArm');
  return { group: g, cradle: V(0.055, h - 0.03, 0) };
}

// ------------------------------------------------------------------ seating
/** Rolled-arm upholstered sofa (armchair with seats = 1): plinth, seat cushions, back cushions, rolled
 *  arms, walnut feet, brass nailheads. Origin at the floor centre, facing +z. */
export function sofa(kit: Kit, w: number, d: number, seats: number): THREE.Group {
  const g = group(seats > 1 ? 'sofa' : 'armchair');
  const up = upholstery(kit), m = kitMaterials(kit), wood = m.walnut(0.2, 0.2), brass = m.brass(0.3);
  const armW = 0.16, seatH = 0.44, baseH = 0.3, backT = 0.2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.mesh(kit.cyl(0.025, 0.018, 0.09, 0.5), wood, sx * (w / 2 - 0.08), 0.045, sz * (d / 2 - 0.08), g, 'foot');
  kit.mesh(kit.box(w, baseH - 0.09, d, 0.04), up, 0, 0.09 + (baseH - 0.09) / 2, 0, g, 'plinth');
  const inner = w - 2 * armW, cw = inner / seats;
  for (let i = 0; i < seats; i++) {
    const x = -inner / 2 + cw * (i + 0.5);
    kit.mesh(kit.box(cw - 0.012, seatH - baseH + 0.04, d - backT - 0.02, 0.05), up, x, baseH + (seatH - baseH) / 2, backT / 2, g, 'seatCushion');
    const bc = kit.mesh(kit.box(cw - 0.02, 0.4, 0.15, 0.06), up, x, seatH + 0.2, -d / 2 + backT + 0.07, g, 'backCushion');
    bc.rotation.x = -0.12;
  }
  kit.mesh(kit.box(w, 0.5, backT, 0.05), up, 0, baseH + 0.25, -d / 2 + backT / 2, g, 'back');
  for (const s of [-1, 1]) {
    const ax = s * (w / 2 - armW / 2);
    kit.mesh(kit.box(armW, 0.3, d, 0.04), up, ax, baseH + 0.1, 0, g, 'arm');
    const roll = kit.mesh(kit.cyl(0.09, 0.09, d, 0.8), up, ax, baseH + 0.27, 0, g, 'armRoll');
    roll.rotation.x = Math.PI / 2;
    for (let k = 0; k < 9; k++) kit.mesh(kit.sphere(0.006, 0.3), brass, ax + s * 0.085, baseH + 0.2, -d / 2 + 0.06 + (k * (d - 0.12)) / 8, g, 'nailhead');
  }
  return g;
}

/** Throw cushion (square, rounded) with the given material (tartan, snowflake, plain). */
export function cushion(kit: Kit, s: number, mat: THREE.Material): THREE.Mesh {
  const c = new THREE.Mesh(kit.box(s, s, 0.12, 0.05), mat);
  c.name = 'throwCushion'; c.castShadow = true; c.receiveShadow = true;
  return c;
}

/** Cream knitted blanket draped over a sofa arm: a slab over the arm, a fall down the outside with a
 *  fringe, a fold onto the seat. Origin at the arm top; the fall hangs toward +x. */
export function blanket(kit: Kit, d: number): THREE.Group {
  const g = group('blanket');
  const knit = kit.mat({ slot: 'card', pattern: 'fabric', repeat: [2, 2], tint: 0.95, roughness: 0.97, bump: 1.2, close: 2 });
  kit.mesh(kit.box(0.3, 0.03, d, 0.012), knit, 0, 0.015, 0, g, 'blanketTop');
  const fall = kit.mesh(kit.box(0.03, 0.42, d * 0.92, 0.012), knit, 0.165, -0.19, 0, g, 'blanketFall');
  fall.rotation.z = 0.08;
  const fold = kit.mesh(kit.box(0.22, 0.025, d * 0.95, 0.01), knit, -0.2, -0.08, 0, g, 'blanketSeat');
  fold.rotation.z = -0.35;
  for (let i = 0; i < 14; i++) kit.mesh(kit.box(0.008, 0.05, 0.008, 0), knit, 0.195, -0.43, -d * 0.44 + (i * d * 0.88) / 13, g, 'fringe');
  return g;
}

/** Fireside floor cushion (owner choice, 16 Nov 2026): round tartan cushion with gold piping and a
 *  tufted button. */
export function floorCushion(kit: Kit, r: number, h: number): THREE.Group {
  const g = group('floorCushion');
  const m = kitMaterials(kit);
  const tartan = kit.mat({ slot: 'giftA', pattern: 'fabric', repeat: [2, 2], tint: 0.85, roughness: 0.95, bump: 1 }); // plain evergreen (calm in the seated views)
  kit.mesh(kit.reg.geometry(new THREE.CylinderGeometry(r, r * 1.02, h, 24)), tartan, 0, h / 2, 0, g, 'cushionBody');
  const top = kit.mesh(kit.sphere(r * 0.98, 1), tartan, 0, h, 0, g, 'cushionDome');
  top.scale.y = 0.14;
  const pipe = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(r, 0.012, 6, 24)), m.ribbon('metal'), 0, h, 0, g, 'cushionPiping');
  pipe.rotation.x = Math.PI / 2;
  kit.mesh(kit.sphere(0.02, 0.5), m.ribbon('metal'), 0, h + r * 0.13, 0, g, 'cushionButton');
  return g;
}

// ------------------------------------------------------------------ coffee table and details
/** Narrow walnut coffee table (long axis z): top, apron, legs, lower shelf with books and a woven basket. */
export function coffeeTable(kit: Kit, w: number, d: number, h: number): THREE.Group {
  const g = group('coffeeTable');
  const m = kitMaterials(kit);
  const wood = m.walnut(w, d);
  kit.mesh(kit.box(w, 0.045, d, 0.01), wood, 0, h - 0.0225, 0, g, 'tableTop');
  kit.mesh(kit.box(w - 0.08, 0.07, d - 0.08, 0.004), wood, 0, h - 0.08, 0, g, 'apron');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.mesh(kit.box(0.055, h - 0.045, 0.055, 0.006), wood, sx * (w / 2 - 0.06), (h - 0.045) / 2, sz * (d / 2 - 0.06), g, 'leg');
  kit.mesh(kit.box(w - 0.1, 0.025, d - 0.1, 0.004), wood, 0, 0.1, 0, g, 'shelf');
  let y = 0.1125;
  for (const [bh, slot] of [[0.05, 'giftB'], [0.04, 'giftA'], [0.045, 'berry']] as const) { kit.mesh(kit.box(0.2, bh, 0.28, 0.004), m.paper(slot), -0.06, y + bh / 2, -0.3, g, 'book'); y += bh; }
  const basket = kit.mat({ slot: 'tableWood', pattern: 'fabric', repeat: [3, 2], tint: 1.6, roughness: 0.95, bump: 1.5 });
  kit.mesh(kit.box(0.22, 0.12, 0.2, 0.01), basket, 0.02, 0.1125 + 0.06, 0.3, g, 'shelfBasket');
  return g;
}

/** Cream pillar candle in a brass dish with a gently flickering flame (named 'flame' for the halo pass). */
export function pillarCandle(kit: Kit, h = 0.12, r = 0.035, seed = 0): Piece {
  const g = group('pillarCandle');
  const m = kitMaterials(kit);
  kit.mesh(kit.cyl(r * 1.7, r * 1.9, 0.014, 0.7), m.brass(0.24), 0, 0.007, 0, g, 'candleDish');
  kit.mesh(kit.cyl(r, r, h, 0.6), m.ivory(0.5), 0, 0.014 + h / 2, 0, g, 'pillar');
  const flame = new THREE.Mesh(kit.sphere(0.008, 0.5), kit.reg.material(new THREE.MeshBasicMaterial({ color: 0xffb04a, toneMapped: false })));
  flame.position.set(0, 0.014 + h + 0.015, 0); flame.name = 'flame'; flame.castShadow = false;
  g.add(flame);
  return { group: g, tick: (t) => { const f = 1 + 0.07 * Math.sin((t + seed) * 8.7) * Math.sin((t + seed) * 3.3 + 1); flame.scale.set(0.8 * f, 1.9 * f, 0.8 * f); } };
}

/** Music box (Q10): small walnut casket, brass corners, open lid, velvet lining, tiny brass tree, key. */
export function musicBox(kit: Kit): THREE.Group {
  const g = group('musicBox');
  const m = kitMaterials(kit);
  const wood = m.walnut(0.15, 0.1);
  kit.mesh(kit.box(0.15, 0.07, 0.1, 0.006), wood, 0, 0.035, 0, g, 'musicBoxBody');
  kit.mesh(kit.box(0.13, 0.004, 0.08, 0), m.velvet(), 0, 0.071, 0, g, 'musicBoxLining');
  const lid = kit.mesh(kit.box(0.15, 0.1, 0.012, 0.004), wood, 0, 0.07 + 0.048, -0.056, g, 'musicBoxLid');
  lid.rotation.x = -0.2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.mesh(kit.box(0.014, 0.072, 0.014, 0.002), m.brass(0.25), sx * 0.069, 0.036, sz * 0.044, g, 'musicBoxCorner');
  kit.mesh(kit.reg.geometry(new THREE.ConeGeometry(0.018, 0.05, 8)), m.brass(0.22), 0, 0.073 + 0.025, 0.01, g, 'musicBoxTree');
  const key = kit.mesh(kit.box(0.004, 0.03, 0.018, 0.001), m.brass(0.25), 0.082, 0.04, 0, g, 'musicBoxKey');
  key.rotation.x = 0.4;
  return g;
}

/** Woven firewood basket with split logs. */
export function firewoodBasket(kit: Kit): THREE.Group {
  const g = group('firewoodBasket');
  const weave = kit.mat({ slot: 'tableWood', pattern: 'fabric', repeat: [4, 2], tint: 1.5, roughness: 0.95, bump: 1.5 });
  kit.mesh(kit.cyl(0.21, 0.18, 0.26, 0.9), weave, 0, 0.13, 0, g, 'basket');
  const bark = kitMaterials(kit).bark();
  for (let i = 0; i < 6; i++) { const l = kit.mesh(kit.cyl(0.035, 0.04, 0.42, 0.5), bark, -0.1 + (i % 3) * 0.1, 0.27 + Math.floor(i / 3) * 0.065, (i % 2) * 0.04 - 0.02, g, 'basketLog'); l.rotation.x = Math.PI / 2; l.rotation.y = 0.08 * (i - 2.5); }
  return g;
}

/** Knitted stocking on a brass hook: extruded stocking silhouette, knit texture with cuff and snowflake.
 *  Origin at the hook point. */
export function stocking(kit: Kit, variant: number): THREE.Group {
  const g = group('stocking');
  const s = new THREE.Shape();
  s.moveTo(-0.07, 0); s.lineTo(0.07, 0); s.lineTo(0.07, -0.26); s.quadraticCurveTo(0.07, -0.33, 0.13, -0.35); s.quadraticCurveTo(0.17, -0.37, 0.15, -0.41); s.quadraticCurveTo(0.12, -0.44, 0.02, -0.43); s.quadraticCurveTo(-0.07, -0.42, -0.07, -0.33); s.lineTo(-0.07, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 6 });
  const p = geo.attributes.position as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + 0.08) / 0.26; uv[i * 2 + 1] = 1 + p.getY(i) / 0.45; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  kit.mesh(kit.reg.geometry(geo), fixedMat(kit, stockingTexture(kit, variant), { rough: 0.95 }), 0, -0.03, -0.02, g, 'stockingBody');
  kit.mesh(kit.box(0.012, 0.035, 0.03, 0.002), kitMaterials(kit).brass(0.25), 0, -0.012, 0, g, 'stockingHook');
  return g;
}

/** Miniature Christmas village for the mantel (Q36): four little houses, snowy roofs, warm windows, two
 *  small trees. Origin at the shelf centre. */
export function mantelVillage(kit: Kit): THREE.Group {
  const g = group('mantelVillage');
  const m = kitMaterials(kit);
  const snow = fixedMat(kit, null, { color: 0xeef2fa, rough: 0.9 });
  const warm = kit.reg.material(new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false }));
  const walls = ['giftB', 'card', 'giftA', 'giftB'] as const;
  ([[-0.2, 0.09, 0.07, 0.08], [-0.08, 0.07, 0.1, 0.07], [0.06, 0.08, 0.075, 0.1], [0.19, 0.06, 0.06, 0.06]] as const).forEach(([x, w, h, d], i) => {
    kit.mesh(kit.box(w, h, d, 0.003), m.paper(walls[i]), x, h / 2, 0, g, 'villageHouse');
    const roof = kit.mesh(kit.reg.geometry(new THREE.ConeGeometry(w * 0.75, w * 0.5, 4)), snow, x, h + w * 0.25, 0, g, 'villageRoof');
    roof.rotation.y = Math.PI / 4; roof.scale.z = d / w;
    const win = new THREE.Mesh(kit.plane(w * 0.25, h * 0.3), warm); win.position.set(x, h * 0.5, d / 2 + 0.001); win.name = 'villageWindow'; g.add(win);
  });
  for (const x of [-0.27, 0.26]) kit.mesh(kit.reg.geometry(new THREE.ConeGeometry(0.025, 0.09, 6)), m.foliage(), x, 0.045, 0.01, g, 'villageTree');
  return g;
}

/** Floor lamp beside the sofa (Q38): brass base and pole, cream shade glowing warm. */
export function floorLamp(kit: Kit): { group: THREE.Group; bulb: THREE.Vector3 } {
  const g = group('floorLamp');
  const m = kitMaterials(kit);
  kit.mesh(kit.cyl(0.14, 0.16, 0.035, 0.8), m.brass(0.28), 0, 0.0175, 0, g, 'lampBase');
  kit.mesh(kit.cyl(0.012, 0.012, 1.42, 0.4), m.brass(0.26), 0, 0.73, 0, g, 'lampPole');
  const shade = kit.reg.material(new THREE.MeshStandardMaterial({ color: 0xf6e2b8, roughness: 0.9, emissive: 0xffc070, emissiveIntensity: 0.55, side: THREE.DoubleSide }));
  const sh = kit.mesh(kit.reg.geometry(new THREE.CylinderGeometry(0.13, 0.22, 0.28, 16, 1, true)), shade, 0, 1.52, 0, g, 'lampShade');
  sh.castShadow = false;
  return { group: g, bulb: V(0, 1.45, 0) };
}

/** Cranberry velvet curtain panel: vertical folds, gathered by a gold tasselled tie-back. Origin at the
 *  rail point, hanging down; `side` gathers toward -x (-1) or +x (+1). */
export function curtain(kit: Kit, w: number, h: number, side: 1 | -1): THREE.Group {
  const g = group('curtain');
  const geo = new THREE.PlaneGeometry(w, h, 18, 8);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), v = (y + h / 2) / h;
    const gather = 1 - 0.45 * Math.exp(-((v - 0.38) ** 2) / 0.02);
    p.setXYZ(i, x * gather + side * (1 - gather) * w * 0.25, y, Math.sin((x / w) * Math.PI * 7) * 0.035 * (1.2 - 0.4 * v));
  }
  geo.computeVertexNormals();
  const mat = upholstery(kit, 'berry', 0.62);
  mat.side = THREE.DoubleSide;
  kit.mesh(kit.reg.geometry(geo), mat, 0, -h / 2, 0.05, g, 'curtainPanel');
  const m = kitMaterials(kit);
  const tie = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.06, 0.012, 5, 12)), m.ribbon('metal'), side * w * 0.12, -h * 0.62, 0.07, g, 'tieBack');
  tie.scale.set(1.3, 0.5, 1);
  kit.mesh(kit.cyl(0.012, 0.03, 0.12, 0.5), m.ribbon('metal'), side * w * 0.12, -h * 0.62 - 0.1, 0.08, g, 'tassel');
  kit.mesh(kit.cyl(0.015, 0.015, w + 0.1, 0.4), m.brass(0.3), 0, 0.02, 0.05, g, 'curtainRod').rotation.z = Math.PI / 2;
  return g;
}

/** Large window (left wall): walnut frame with two mullions and two transoms, a faintly tinted pane with
 *  frosted edges (the view is softened by the glass, Q41), a deep sill. For a wall whose centre plane is
 *  z = 0 with the room face at +t/2; origin at the sill centre. */
export function bigWindow(kit: Kit, w: number, h: number, t: number): THREE.Group {
  const g = group('bigWindow');
  const wood = kitMaterials(kit).walnut(w, h);
  const f = 0.06, fd = 0.08;
  for (const s of [-1, 1]) kit.mesh(kit.box(0.02, h, t + 0.004, 0.002), wood, s * (w / 2 + 0.01), h / 2, 0, g, 'reveal');
  kit.mesh(kit.box(w + 0.04, 0.02, t + 0.004, 0.002), wood, 0, h + 0.01, 0, g, 'revealHead');
  for (const s of [-1, 1]) kit.mesh(kit.box(f, h, fd, 0.005), wood, s * (w / 2 - f / 2), h / 2, 0, g, 'frame');
  for (const y of [f / 2, h - f / 2]) kit.mesh(kit.box(w - 2 * f, f, fd, 0.005), wood, 0, y, 0, g, 'frame');
  for (const x of [-w / 6, w / 6]) kit.mesh(kit.box(0.035, h - 2 * f, fd * 0.8, 0.004), wood, x, h / 2, 0, g, 'mullion');
  for (const y of [h * 0.36, h * 0.74]) kit.mesh(kit.box(w - 2 * f, 0.03, fd * 0.7, 0.004), wood, 0, y, 0, g, 'transom');
  // cold glass (refinement): clear in the middle so the sky and bushes read, frosted toward the edges with
  // stepped ice crystals in the corners and condensation along the bottom (one transparent layer)
  const frost = canvasTexture(kit, 128, 128, (c, W, H) => {
    const r = seeded(31);
    const gr = c.createRadialGradient(W / 2, H * 0.42, W * 0.22, W / 2, H * 0.42, W * 0.75);
    gr.addColorStop(0, 'rgba(220,232,255,0.03)'); gr.addColorStop(1, 'rgba(236,243,255,0.55)');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    const fern = (x: number, y: number, dx: number, dy: number, len: number): void => {
      for (let i = 0; i < len; i++) {
        const px = x + dx * i, py = y + dy * i, a = 0.7 * (1 - i / len);
        c.fillStyle = `rgba(245,250,255,${a.toFixed(2)})`; c.fillRect(Math.round(px), Math.round(py), 2, 2);
        if (i % 3 === 0) { c.fillRect(Math.round(px + dy * 3), Math.round(py - dx * 3), 2, 2); c.fillRect(Math.round(px - dy * 3), Math.round(py + dx * 3), 2, 2); }
      }
    };
    for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]] as const) for (let k = 0; k < 5; k++) { const a = (k / 4) * (Math.PI / 2); fern(cx, cy, sx * Math.cos(a) * 1.6, sy * Math.sin(a) * 1.6, 10 + Math.floor(r() * 10)); }
    for (let x = 0; x < W; x += 3) { const h = 6 + Math.floor(r() * 10); c.fillStyle = 'rgba(232,240,255,0.42)'; c.fillRect(x, H - h, 3, h); } // condensation
  });
  const glass = kit.reg.material(new THREE.MeshBasicMaterial({ map: frost, color: 0xcfe0ff, transparent: true, opacity: 0.7, depthWrite: false }));
  const pane = new THREE.Mesh(kit.plane(w - 2 * f, h - 2 * f), glass);
  pane.position.set(0, h / 2, 0.012); pane.renderOrder = 2; pane.name = 'glass';
  g.add(pane);
  kit.mesh(kit.box(w + 0.16, 0.04, t / 2 + 0.09, 0.008), wood, 0, -0.02, (t / 2 + 0.09) / 2, g, 'sill');
  return g;
}

/** Poinsettia in a woven pot on a small stool (Q36: beside the entrance). */
export function poinsettia(kit: Kit): THREE.Group {
  const g = group('poinsettia');
  const m = kitMaterials(kit);
  const wood = m.walnut(0.3, 0.3);
  kit.mesh(kit.box(0.34, 0.03, 0.34, 0.006), wood, 0, 0.36, 0, g, 'stoolTop');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.mesh(kit.box(0.03, 0.345, 0.03, 0.004), wood, sx * 0.14, 0.1725, sz * 0.14, g, 'stoolLeg');
  const pot = kit.mat({ slot: 'card', pattern: 'fabric', repeat: [3, 2], tint: 0.85, roughness: 0.95, bump: 1.4 });
  kit.mesh(kit.cyl(0.13, 0.1, 0.2, 0.8), pot, 0, 0.475, 0, g, 'pot');
  const red = kit.mat({ slot: 'berry', pattern: 'paint', roughness: 0.7, side: THREE.DoubleSide });
  const leaf = m.foliage();
  const bract = kit.reg.geometry(new THREE.ConeGeometry(0.035, 0.16, 4, 1));
  const r = seeded(17);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, tilt = 0.6 + r() * 0.7;
    const b = kit.mesh(bract, i < 20 ? red : leaf, Math.cos(a) * 0.06, (i < 9 ? 0.7 : 0.62) + r() * 0.08, Math.sin(a) * 0.06, g, 'bract');
    b.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt); b.scale.set(1, 1, 0.25);
  }
  kit.mesh(kit.sphere(0.02, 0.4), m.brass(0.3), 0, 0.72, 0, g, 'poinsettiaCentre');
  return g;
}

/** Plush teddy bear sitting (Q10): body, head, ears, muzzle, limbs in warm brown fur, a satin bow. */
export function teddyBear(kit: Kit, s = 1, bow: 'berry' | 'metal' = 'berry'): THREE.Group {
  const g = group('teddyBear');
  const fur = fixedMat(kit, canvasTexture(kit, 32, 32, (c, w, h) => { const r = seeded(3); c.fillStyle = '#8a5a34'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = r() > 0.5 ? '#9c6a40' : '#74482a'; c.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 2); } }, { repeat: [2, 2] }), { rough: 1 });
  const muzzleM = fixedMat(kit, null, { color: 0xd8b088, rough: 1 });
  const dark = fixedMat(kit, null, { color: 0x1a1210, rough: 0.4 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, name = 'bearPart'): THREE.Mesh => { const o = kit.mesh(geo, mat, x * s, y * s, z * s, g, name); o.scale.set(sx, sy, sz); return o; };
  add(kit.sphere(0.075 * s, 0.7), fur, 0, 0.08, 0, 1, 1.1, 0.9, 'bearBody');
  add(kit.sphere(0.055 * s, 0.7), fur, 0, 0.2, 0.01, 1, 1, 1, 'bearHead');
  for (const sx of [-1, 1]) {
    add(kit.sphere(0.022 * s, 0.5), fur, sx * 0.04, 0.25, 0, 1, 1, 0.6, 'bearEar');
    add(kit.sphere(0.03 * s, 0.5), fur, sx * 0.06, 0.1, 0.045, 0.9, 1.3, 0.9, 'bearArm');
    add(kit.sphere(0.035 * s, 0.5), fur, sx * 0.045, 0.03, 0.06, 1, 0.8, 1.5, 'bearLeg');
    add(kit.sphere(0.006 * s, 0.3), dark, sx * 0.02, 0.215, 0.05, 1, 1, 1, 'bearEye');
  }
  add(kit.sphere(0.022 * s, 0.5), muzzleM, 0, 0.19, 0.05, 1, 0.8, 0.8, 'bearMuzzle');
  add(kit.sphere(0.007 * s, 0.3), dark, 0, 0.197, 0.068, 1, 0.8, 1, 'bearNose');
  const rb = kitMaterials(kit).ribbon(bow);
  for (const sx of [-1, 1]) add(kit.box(0.03 * s, 0.022 * s, 0.01 * s, 0.003), rb, sx * 0.016, 0.152, 0.05, 1, 1, 1, 'bearBow').rotation.z = sx * 0.4;
  return g;
}

/** Floating Santa Claus foil balloon (Q10): round foil balloon with a painted Santa (hat, face, beard), a
 *  ribbon string to a small gift weight. Origin at the weight; the balloon floats `lift` above. Almost
 *  imperceptible bob (Q42). */
export function santaBalloon(kit: Kit, lift: number, r = 0.2, seed = 1): Piece {
  const g = group('santaBalloon');
  const face = canvasTexture(kit, 128, 128, (c, w, h) => {
    c.fillStyle = '#c8202e'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f2c8a0'; c.beginPath(); c.ellipse(w / 2, h * 0.52, w * 0.27, h * 0.22, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f6f2ea'; c.beginPath(); c.ellipse(w / 2, h * 0.72, w * 0.32, h * 0.2, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f6f2ea'; c.fillRect(w * 0.3, h * 0.6, w * 0.4, h * 0.06);
    c.fillStyle = '#e07a7a'; c.beginPath(); c.arc(w * 0.5, h * 0.56, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1a1010'; c.fillRect(w * 0.39, h * 0.45, 7, 7); c.fillRect(w * 0.55, h * 0.45, 7, 7);
    c.fillStyle = '#c8202e'; c.beginPath(); c.moveTo(w * 0.2, h * 0.36); c.lineTo(w * 0.62, h * 0.04); c.lineTo(w * 0.8, h * 0.36); c.fill();
    c.fillStyle = '#f6f2ea'; c.fillRect(w * 0.18, h * 0.33, w * 0.64, h * 0.08); c.beginPath(); c.arc(w * 0.64, h * 0.07, 8, 0, Math.PI * 2); c.fill();
  });
  const foil = kit.reg.material(new THREE.MeshStandardMaterial({ map: face, roughness: 0.3, metalness: 0.3 }));
  const balloon = new THREE.Group(); balloon.name = 'balloon';
  const body = kit.mesh(kit.sphere(r, 1), foil, 0, 0, 0, balloon, 'balloonFoil');
  body.scale.z = 0.38;
  kit.mesh(kit.cyl(0.006, 0.012, 0.03, 0.4), foil, 0, -r - 0.012, 0, balloon, 'balloonKnot');
  g.add(balloon);
  const string = new THREE.Mesh(kit.cyl(0.0015, 0.0015, 1, 0.3), kitMaterials(kit).ribbon('card'));
  string.name = 'balloonString'; string.castShadow = false; g.add(string);
  kit.mesh(kit.box(0.09, 0.08, 0.09, 0.01), kitMaterials(kit).paper('giftA'), 0, 0.04, 0, g, 'balloonWeight');
  const up = V(0, 1, 0);
  const pose = (t: number): void => {
    balloon.position.set(Math.sin(t * 0.37 + seed) * 0.012, lift + Math.sin(t * 0.53 + seed * 2) * 0.01, Math.cos(t * 0.31 + seed) * 0.01);
    balloon.rotation.y = Math.sin(t * 0.21 + seed) * 0.25;
    const top = balloon.position.clone().add(V(0, -r - 0.024, 0)), bot = V(0, 0.08, 0);
    const dir = top.clone().sub(bot);
    string.position.copy(top).add(bot).multiplyScalar(0.5);
    string.scale.set(1, dir.length(), 1);
    string.quaternion.setFromUnitVectors(up, dir.normalize());
  };
  pose(0);
  return { group: g, tick: pose };
}

/** Framed winter painting (Q10) in a gilded frame. Back on z = 0, centre at the origin. */
export function wallPainting(kit: Kit, w: number, h: number): THREE.Group {
  const g = group('wallPainting');
  const m = kitMaterials(kit);
  const f = 0.06;
  for (const s of [-1, 1]) {
    kit.mesh(kit.box(f, h + 2 * f, 0.04, 0.008), m.brass(0.35), s * (w / 2 + f / 2), 0, 0.02, g, 'paintingFrame');
    kit.mesh(kit.box(w, f, 0.04, 0.008), m.brass(0.35), 0, s * (h / 2 + f / 2), 0.02, g, 'paintingFrame');
  }
  const canvas = new THREE.Mesh(kit.plane(w, h), fixedMat(kit, paintingTexture(kit), { rough: 0.8 }));
  canvas.position.z = 0.012; canvas.name = 'paintingCanvas'; canvas.receiveShadow = true;
  g.add(canvas);
  return g;
}
