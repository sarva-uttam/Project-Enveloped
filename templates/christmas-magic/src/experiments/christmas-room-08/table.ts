// Christmas room 08 (copied from experiment 01, positions from this demo's layout; the rug now uses this demo's gold-snowflake texture). Experiment 01's description: Christmas room experiment 01: the centre of the room. The long snowflake rug from the hall to the hearth,
// and the wooden coffee table on turned legs with its holly runner and tassels, an evergreen centrepiece with
// three pillar candles, a brass lantern, two mugs of cocoa, a plate of biscuits and a bowl of baubles.
import * as THREE from 'three';
import { Build, group, seeded } from '../christmas-room-01/core';
import { RUG, TABLE } from './layout';
import { bauble, candle, garland, lantern, mats } from '../christmas-room-01/decor';
import { beamTex, cookiesTex, mugTex, runnerTex } from '../christmas-room-01/textures';
import { snowRugTex } from './textures8';

export function buildCentre(b: Build): THREE.Group {
  const root = group('centre');
  // rug (alpha-tested fringe), a slightly larger dark underlay so the edge reads as thickness
  const len = RUG.z0 - RUG.z1;
  const rug = b.mesh(b.geo('rugPlane', () => new THREE.PlaneGeometry(RUG.w, len)), b.std('rug', { map: snowRugTex(b), rough: 0.95, kind: 'cloth', alphaTest: 0.5 }), [RUG.x, 0.012, (RUG.z0 + RUG.z1) / 2], [-Math.PI / 2, 0, 0]);
  rug.castShadow = false; rug.name = 'rug';
  root.add(rug);
  const under = b.mesh(b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), b.std('rugUnder', { color: 0x5a0a16, rough: 1 }), [RUG.x, 0.005, (RUG.z0 + RUG.z1) / 2], [0, 0, 0], [RUG.w - 0.02, 0.01, len - 0.1]);
  under.castShadow = false; root.add(under);
  root.add(buildTable(b));
  return root;
}

function buildTable(b: Build): THREE.Group {
  const g = group('coffeeTable', [TABLE.x, 0, TABLE.z]);
  const m = mats(b), box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  const top = b.std('tableTop', { map: beamTex(b), color: 0xd09a64, rough: 0.55 });
  const { w, l, h } = TABLE;
  g.add(b.mesh(box, top, [0, h - 0.025, 0], [0, Math.PI / 2, 0], [l, 0.05, w]));
  g.add(b.mesh(box, m.darkWood, [0, h - 0.08, 0], [0, 0, 0], [w - 0.1, 0.07, l - 0.1]));
  const leg = b.geo('turnedLeg', () => new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.034, 0.03], [0.022, 0.08], [0.036, 0.14], [0.03, 0.2], [0.022, 0.26], [0.03, 0.31], [0.034, 0.36], [0.026, 0.4], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 10));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(b.mesh(leg, b.std('legWood', { color: 0x6a3a1a, rough: 0.6 }), [sx * (w / 2 - 0.07), 0, sz * (l / 2 - 0.08)], [0, 0, 0], [1, (h - 0.05) / 0.4, 1]));
  // runner along the table, hanging over the near end with gold tassels
  const runnerM = b.std('runner', { map: runnerTex(b), rough: 0.85, kind: 'cloth', side: THREE.DoubleSide });
  const rw = 0.34, rl = l - 0.1;
  g.add(b.mesh(b.geo('runnerTop', () => new THREE.PlaneGeometry(rw, rl)), runnerM, [0, h + 0.002, -0.05], [-Math.PI / 2, 0, 0]));
  const drop = b.geo('runnerDrop', () => { const s = new THREE.Shape(); s.moveTo(-rw / 2, 0); s.lineTo(rw / 2, 0); s.lineTo(rw / 2, -0.12); s.lineTo(0, -0.22); s.lineTo(-rw / 2, -0.12); s.closePath(); const sg = new THREE.ShapeGeometry(s); const uv = sg.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / rw + 0.5, 1 + uv.getY(i) / rl); return sg; });
  g.add(b.mesh(drop, runnerM, [0, h + 0.002, l / 2 + 0.002], [0, 0, 0]));
  const tassel = b.geo('tassel', () => new THREE.ConeGeometry(0.03, 0.12, 6));
  for (let i = 0; i < 5; i++) { const x = -rw / 2 + (i / 4) * rw; const y = h - (i === 2 ? 0.27 : Math.abs(x) > 0.15 ? 0.17 : 0.22); g.add(b.mesh(tassel, m.gold, [x * 0.95, y, l / 2 + 0.012], [0, 0, 0], [0.6, 0.7, 0.6])); }
  // world-space positions on the table top
  const at = (x: number, z: number, y = 0): THREE.Vector3 => new THREE.Vector3(TABLE.x + x, h + y, TABLE.z + z);
  // centrepiece: evergreen ring with candles, cones, berries, baubles and lights
  const cz = -0.32, rnd = seeded(181);
  const ring = new THREE.CatmullRomCurve3(Array.from({ length: 10 }, (_, i) => at(Math.cos(i / 10 * Math.PI * 2) * 0.16, cz + Math.sin(i / 10 * Math.PI * 2) * 0.28, 0.04)), true);
  garland(b, ring, { density: 70, len: 0.14, thick: 0.07, bulbs: 0.07, berries: 10, cones: 4, baubles: 4, away: new THREE.Vector3(0, 1, 0), seed: 182 });
  for (const [x, z, hh] of [[0.0, cz - 0.08, 0.28], [-0.06, cz + 0.1, 0.2], [0.07, cz + 0.07, 0.16]] as const) { const c = candle(b, hh, 0.04); c.position.set(x, h, z); g.add(c); }
  for (let i = 0; i < 5; i++) bauble(b, at((rnd() - 0.5) * 0.18, cz + (rnd() - 0.5) * 0.4, 0.06), 0.028, i % 2 ? 0xc81828 : 0xe8b040);
  // lantern at the near-left corner
  const lan = lantern(b, 0.3); lan.position.set(-0.2, h, l / 2 - 0.2); g.add(lan);
  // two mugs of cocoa with marshmallows
  const mug = b.geo('mug', () => new THREE.CylinderGeometry(0.045, 0.04, 0.1, 14));
  const mugM = b.std('mug', { map: mugTex(b), rough: 0.5 });
  const cocoa = b.std('cocoa', { color: 0x6a3a1e, rough: 0.6 });
  for (const [x, z] of [[-0.1, 0.12], [0.12, 0.04]] as const) {
    g.add(b.mesh(mug, mugM, [x, h + 0.05, z]));
    g.add(b.mesh(b.geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12)), cocoa, [x, h + 0.098, z], [0, 0, 0], [0.04, 0.004, 0.04]));
    for (let k = 0; k < 4; k++) g.add(b.mesh(b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), m.white, [x + (k % 2 - 0.5) * 0.03, h + 0.106, z + (Math.floor(k / 2) - 0.5) * 0.03], [0, k, 0], 0.016));
    g.add(b.mesh(b.geo('handle', () => new THREE.TorusGeometry(0.025, 0.007, 4, 10)), mugM, [x + 0.05, h + 0.05, z], [0, 0, 0]));
  }
  // plate of biscuits (front), bowl of baubles (front right)
  g.add(b.mesh(b.geo('plate', () => new THREE.CylinderGeometry(0.15, 0.12, 0.02, 20)), m.white, [-0.02, h + 0.012, 0.42]));
  const cookies = b.mesh(b.geo('plane', () => new THREE.PlaneGeometry(1, 1)), b.std('cookies', { map: cookiesTex(b), alphaTest: 0.5, rough: 0.8 }), [-0.02, h + 0.024, 0.42], [-Math.PI / 2, 0, 0.3], [0.3, 0.3, 1]);
  cookies.castShadow = false; g.add(cookies);
  const bowl = b.geo('bowl', () => new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.06, 0.02], [0.12, 0.06], [0.15, 0.11], [0.145, 0.115], [0.11, 0.07], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 16));
  g.add(b.mesh(bowl, m.gold, [0.2, h, 0.36]));
  for (let i = 0; i < 9; i++) { const a = i * 2.1, r = i ? 0.07 : 0; bauble(b, at(0.2 + Math.cos(a) * r, 0.36 + Math.sin(a) * r, 0.1 + (i ? 0 : 0.03)), 0.04, i % 3 ? 0xc81828 : 0xe8b040); }
  return g;
}

