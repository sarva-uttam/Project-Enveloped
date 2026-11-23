// Christmas room 08: the covered porch, written for this demo from references 6, 7 and 8. A raised plank deck
// with a fascia down to the snow and three steps at the front; two stone pillars with snow caps at the front
// corners carrying timber posts; a front beam and side beams on curved-look braces; a gabled roof (planked
// underside, snow on top) with exposed rafters and a king post in the open gable; brass lanterns hanging from
// the braces beside the posts (reference 8) and on brackets either side of the door (reference 7); snow
// drifted along the deck edges and the steps.
import * as THREE from 'three';
import { Build, group } from '../christmas-room-01/core';
import { lantern, mats } from '../christmas-room-01/decor';
import { beamTex, floorTex, stoneTex } from '../christmas-room-01/textures';
import { tiledBox } from './fireplace';
import { hangingLantern } from './overhead';
import { quad, timber } from './shell';
import { DOOR, GROUND_Y, PORCH, STEPS } from './layout';
import { snowTex, vaultTex } from './textures8';

export function buildPorch(b: Build): THREE.Group {
  const g = group('porch');
  const { x0, x1, z1, eaveY, ridgeY, pillar, pillarH } = PORCH;
  const cx = (x0 + x1) / 2, box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  const beamM = b.std('beam', { map: beamTex(b), rough: 0.8 });
  const deckM = b.std('porchDeck8', { map: floorTex(b), color: 0xd0a070, rough: 0.75, kind: 'large' });
  const stoneM = b.std('stone', { map: stoneTex(b), rough: 0.92, kind: 'large' });
  const snowM = b.std('snowCap8', { map: snowTex(b), rough: 1, emissive: 0x5c6c9c, emissiveIntensity: 0.62 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, name: string): void => { const me = new THREE.Mesh(b.reg.geometry(geo), m); me.name = name; me.receiveShadow = true; g.add(me); };

  // deck, fascia and the step flight
  add(quad([[x0, 0, z1], [x1, 0, z1], [x1, 0, 0], [x0, 0, 0]], (x1 - x0) / 0.8, z1 / 0.8), deckM, 'porchDeck');
  const fh = -GROUND_Y;
  g.add(b.mesh(box, beamM, [cx, -fh / 2, z1 - 0.03], [0, 0, 0], [x1 - x0, fh, 0.06]));
  for (const x of [x0 + 0.03, x1 - 0.03]) g.add(b.mesh(box, beamM, [x, -fh / 2, z1 / 2], [0, 0, 0], [0.06, fh, z1]));
  for (let i = 0; i < STEPS.n; i++) {
    const top = -(i + 1) * STEPS.rise, zf = z1 + (i + 1) * STEPS.run;
    g.add(b.mesh(box, deckM, [DOOR.x, (top + GROUND_Y) / 2, zf - STEPS.run / 2], [0, 0, 0], [2 * STEPS.halfW, top - GROUND_Y, STEPS.run]));
    g.add(b.mesh(box, snowM, [DOOR.x, top + 0.012, zf - 0.04], [0, 0, 0], [2 * STEPS.halfW - 0.1, 0.025, 0.08])); // snow on the nosing
    for (const s of [-1, 1]) g.add(b.mesh(box, snowM, [DOOR.x + s * (STEPS.halfW - 0.08), top + 0.03, zf - STEPS.run / 2], [0, 0, 0], [0.16, 0.06, STEPS.run - 0.02]));
  }
  // drifted snow along the deck's open edges (clear of the walking line)
  for (const [x, z, w, d] of [[x0 + 0.12, z1 * 0.45, 0.22, z1 * 0.7], [x1 - 0.12, z1 * 0.45, 0.22, z1 * 0.7]] as const) g.add(b.mesh(box, snowM, [x, 0.03, z], [0, 0, 0], [w, 0.06, d]));
  for (const s of [-1, 1]) g.add(b.mesh(box, snowM, [DOOR.x + s * (STEPS.halfW + 0.35), 0.025, z1 - 0.1], [0, 0, 0], [0.5, 0.05, 0.16]));

  // stone pillars with snow caps, timber posts above them
  const pr = pillar / 2;
  for (const x of [x0 + pr, x1 - pr]) {
    const z = z1 - pr, h = pillarH - GROUND_Y;
    g.add(b.mesh(tiledBox(b, pillar, h, pillar, 0.42), stoneM, [x, GROUND_Y + h / 2, z]));
    g.add(b.mesh(tiledBox(b, pillar + 0.06, 0.07, pillar + 0.06, 0.42), stoneM, [x, pillarH + 0.035, z]));
    g.add(b.mesh(b.geo('snowCapGeo', () => new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)), snowM, [x, pillarH + 0.07, z], [0, 0, 0], [pr + 0.06, 0.09, pr + 0.06]));
    g.add(b.mesh(timber(b, eaveY - pillarH, 0.2, 0.2), beamM, [x, (eaveY + pillarH) / 2, z], [0, 0, Math.PI / 2]));
    // braces: from the post up to the front beam (towards the middle) and to the side beam (towards the wall)
    const inward = x < cx ? 1 : -1;
    g.add(b.mesh(timber(b, 0.85, 0.12, 0.14), beamM, [x + inward * 0.3, eaveY - 0.3, z], [0, 0, inward * Math.PI / 4]));
    g.add(b.mesh(timber(b, 0.85, 0.12, 0.14), beamM, [x, eaveY - 0.3, z - 0.3], [0, Math.PI / 2, -Math.PI / 4]));
    // lantern hanging from the brace beside the post (reference 8)
    const lx = x + inward * 0.55, lan = hangingLantern(b, 0.36);
    lan.position.set(lx, eaveY - 0.62, z); g.add(lan);
    g.add(b.mesh(b.geo('chain8', () => new THREE.CylinderGeometry(0.006, 0.006, 1, 4)), mats(b).brass, [lx, eaveY - 0.13, z], [0, 0, 0], [1, 0.12, 1]));
  }
  g.add(b.mesh(timber(b, x1 - x0 + 0.5, 0.22, 0.24), beamM, [cx, eaveY + 0.02, z1 - pr]));
  for (const x of [x0 + pr, x1 - pr]) g.add(b.mesh(timber(b, z1, 0.2, 0.22), beamM, [x, eaveY + 0.02, z1 / 2], [0, Math.PI / 2, 0]));

  // gabled roof: ridge along z over the door; planked underside, snow on top; rafters and king post in the gable
  const over = 0.3, zf = z1 + 0.35, xl = x0 - over, xr = x1 + over, ey = eaveY + 0.12 - over * ((ridgeY - eaveY) / (cx - x0));
  const under = b.std('porchCeil8', { map: vaultTex(b), rough: 0.9, kind: 'large', side: THREE.DoubleSide });
  add(quad([[xl, ey, zf], [cx, ridgeY + 0.12, zf], [cx, ridgeY + 0.12, 0], [xl, ey, 0]], zf / 0.8, (cx - xl) / 0.8), under, 'porchRoofW');
  add(quad([[cx, ridgeY + 0.12, zf], [xr, ey, zf], [xr, ey, 0], [cx, ridgeY + 0.12, 0]], zf / 0.8, (xr - cx) / 0.8), under, 'porchRoofE');
  const sy = 0.07;
  add(quad([[xl, ey + sy, 0], [cx, ridgeY + 0.12 + sy, 0], [cx, ridgeY + 0.12 + sy, zf], [xl, ey + sy, zf]], 2, 2), snowM, 'porchSnowW');
  add(quad([[cx, ridgeY + 0.12 + sy, 0], [xr, ey + sy, 0], [xr, ey + sy, zf], [cx, ridgeY + 0.12 + sy, zf]], 2, 2), snowM, 'porchSnowE');
  for (const z of [zf - 0.05, z1 * 0.5]) {
    const slope = Math.atan2(ridgeY - eaveY, cx - x0), len = Math.hypot(cx - xl, ridgeY + 0.12 - ey);
    for (const s of [-1, 1]) g.add(b.mesh(timber(b, len, 0.14, 0.16), beamM, [cx + s * (cx - xl) / 2, (ridgeY + 0.12 + ey) / 2 - 0.08, z], [0, 0, -s * slope]));
  }
  g.add(b.mesh(timber(b, ridgeY - eaveY, 0.16, 0.16), beamM, [cx, (ridgeY + eaveY) / 2 + 0.02, z1 - pr], [0, 0, Math.PI / 2]));
  g.add(b.mesh(timber(b, zf, 0.16, 0.18), beamM, [cx, ridgeY + 0.02, zf / 2], [0, Math.PI / 2, 0]));
  // fascia boards along the eaves, with icicle-white snow lips
  for (const s of [-1, 1]) g.add(b.mesh(box, snowM, [s < 0 ? xl : xr, ey + 0.02, zf / 2], [0, 0, 0], [0.12, 0.08, zf]));

  // wall lanterns on brackets either side of the door (reference 7)
  for (const s of [-1, 1]) {
    const x = DOOR.x + s * 0.95, l = lantern(b, 0.42, true);
    l.position.set(x, 1.45, 0.3); g.add(l);
    g.add(b.mesh(box, mats(b).black, [x, 1.95, 0.22], [0, 0, 0], [0.03, 0.03, 0.2]));
    g.add(b.mesh(box, mats(b).black, [x, 1.9, 0.14], [0, 0, 0], [0.08, 0.16, 0.02]));
  }
  return g;
}
