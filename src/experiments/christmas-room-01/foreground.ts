// Christmas room experiment 01: the pieces near the entrance (pass 3 placements from the floor plan). The round
// display table near the entrance on the left carries the gingerbread house, a snow globe and pine cones;
// beside it are the standing Santa with a lantern and a large poinsettia. A poinsettia stands inside the door
// on the right, lantern pairs flank the door on the porch, and the little sleigh drawn by two reindeer sits
// under the right entrance window.
import * as THREE from 'three';
import { Build, group, trs } from './core';
import { FORE } from './layout';
import { commitLeaves, lantern, mats, poinsettia, snowGlobe } from './decor';
import { present } from './tree';
import { gingerTex } from './textures';

export function buildForeground(b: Build): THREE.Group {
  const root = group('foreground');
  root.add(sideTable(b));
  root.add(santa(b));
  const potL = poinsettia(b, 0.78, 5); potL.position.set(FORE.potL.x, 0, FORE.potL.z); root.add(potL); commitLeaves(b, potL);
  root.add(sleigh(b));
  // porch lantern pairs either side of the door
  for (const [base, s] of [[FORE.lanternsR, 1], [FORE.lanternsL, -1]] as const) for (const [dx, dz, h] of [[0, 0, 0.44], [s * 0.15, 0.2, 0.3]] as const) { const l = lantern(b, h); l.position.set(base.x + dx, 0, base.z + dz); l.rotation.y = s * 0.4; root.add(l); }
  const potR = poinsettia(b, 0.62, 9); potR.position.set(FORE.potR.x, 0, FORE.potR.z); root.add(potR); commitLeaves(b, potR);
  return root;
}

function sideTable(b: Build): THREE.Group {
  const g = group('sideTable', [FORE.sideTable.x, 0, FORE.sideTable.z]);
  // the plan's round display table (larger than pass 1's side table): top, apron, four turned legs
  const m = mats(b), wood = b.std('sideWood', { color: 0x7a4422, rough: 0.6 }), h = 0.72, R = FORE.sideTable.r;
  g.add(b.mesh(b.geo('cyl24', () => new THREE.CylinderGeometry(1, 1, 1, 24)), wood, [0, h - 0.02, 0], [0, 0, 0], [R, 0.04, R]));
  g.add(b.mesh(b.geo('cyl24', () => new THREE.CylinderGeometry(1, 1, 1, 24)), b.std('darkWood', { color: 0x4a2a14, rough: 0.7 }), [0, h - 0.07, 0], [0, 0, 0], [R - 0.05, 0.06, R - 0.05]));
  const leg = b.geo('turnedLeg', () => new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.034, 0.03], [0.022, 0.08], [0.036, 0.14], [0.03, 0.2], [0.022, 0.26], [0.03, 0.31], [0.034, 0.36], [0.026, 0.4], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 10));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.add(b.mesh(leg, wood, [Math.cos(a) * (R - 0.12), 0, Math.sin(a) * (R - 0.12)], [0, 0, 0], [1.2, (h - 0.1) / 0.4, 1.2])); }
  // gingerbread house with icing roof
  const gm = b.std('ginger', { map: gingerTex(b), emissive: 0xffffff, emissiveMap: gingerTex(b), emissiveIntensity: 0.15, rough: 0.8 });
  g.add(b.mesh(b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), gm, [-0.06, h + 0.09, 0.02], [0, 0.5, 0], [0.24, 0.18, 0.18]));
  const roof = b.geo('roofPrism', () => { const s = new THREE.Shape(); s.moveTo(-0.6, 0); s.lineTo(0.6, 0); s.lineTo(0, 0.55); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); });
  g.add(b.mesh(roof, m.white, [-0.06, h + 0.18, 0.02], [0, 0.5 + Math.PI / 2, 0], [0.24, 0.26, 0.28]));
  for (let i = 0; i < 6; i++) g.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), i % 2 ? m.red : m.green, [-0.06 + Math.cos(0.5) * (-0.1 + i * 0.04), h + 0.2 + (i % 2) * 0.03, 0.02 - Math.sin(0.5) * (-0.1 + i * 0.04)], [0, 0, 0], 0.012));
  g.add(b.mesh(b.geo('chimneyBox', () => new THREE.BoxGeometry(1, 1, 1)), b.std('ginger', {}), [0.0, h + 0.28, -0.02], [0, 0.5, 0], [0.04, 0.07, 0.04]));
  const globe = snowGlobe(b, 0.085); globe.position.set(0.17, h, 0.08); g.add(globe);
  for (const [x, z] of [[0.1, -0.16], [0.18, -0.08], [-0.2, 0.17]] as const) g.add(b.mesh(b.geo('pinecone', () => new THREE.ConeGeometry(0.5, 1, 6, 2)), m.cone, [x, h + 0.04, z], [Math.PI / 2, x * 5, 0], [0.07, 0.1, 0.07]));
  for (let i = 0; i < 5; i++) b.instance('berries', b.geo('ico', () => new THREE.IcosahedronGeometry(1, 0)), m.berry, trs([FORE.sideTable.x - 0.15 + i * 0.015, h + 0.015, FORE.sideTable.z + 0.22 - (i % 2) * 0.02], [0, 0, 0], 0.014));
  return g;
}

/** Standing Santa figure (about 0.82 m) holding a lantern, facing the viewer. */
function santa(b: Build): THREE.Group {
  const g = group('santa', [FORE.santa.x, 0, FORE.santa.z], 1.2); // faces the walk
  const m = mats(b), ball = b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), cyl = b.geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12));
  const coat = b.geo('santaCoat', () => new THREE.LatheGeometry([[0, 0], [0.17, 0], [0.18, 0.04], [0.16, 0.2], [0.17, 0.32], [0.15, 0.42], [0.1, 0.48], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 14));
  for (const x of [-0.06, 0.06]) g.add(b.mesh(b.geo('boot', () => new THREE.BoxGeometry(1, 1, 1)), m.black, [x, 0.04, 0.03], [0, 0, 0], [0.08, 0.08, 0.13]));
  g.add(b.mesh(coat, m.red, [0, 0.07, 0]));
  g.add(b.mesh(b.geo('fur', () => new THREE.TorusGeometry(1, 0.25, 6, 16)), m.white, [0, 0.09, 0], [Math.PI / 2, 0, 0], 0.17));
  g.add(b.mesh(b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), m.white, [0, 0.3, 0.155], [0, 0, 0], [0.05, 0.38, 0.03]));
  g.add(b.mesh(cyl, m.black, [0, 0.33, 0], [0, 0, 0], [0.168, 0.04, 0.168]));
  g.add(b.mesh(b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), m.gold, [0, 0.33, 0.165], [0, 0, 0], [0.05, 0.05, 0.02]));
  for (const s of [-1, 1]) {
    g.add(b.mesh(b.geo('santaArm', () => new THREE.CapsuleGeometry(0.045, 0.2, 3, 8)), m.red, [s * 0.18, 0.42, 0.05], [0.7, 0, s * 0.35]));
    g.add(b.mesh(ball, m.white, [s * 0.22, 0.32, 0.14], [0, 0, 0], 0.05));
    g.add(b.mesh(ball, b.std('mitten', { color: 0x1f5a34, rough: 0.8 }), [s * 0.22, 0.3, 0.17], [0, 0, 0], 0.038));
  }
  g.add(b.mesh(ball, m.skin, [0, 0.66, 0.02], [0, 0, 0], 0.1));
  g.add(b.mesh(ball, m.white, [0, 0.59, 0.07], [0, 0, 0], [0.11, 0.12, 0.08]));
  g.add(b.mesh(ball, m.white, [0, 0.645, 0.1], [0, 0, 0], [0.06, 0.025, 0.03]));
  g.add(b.mesh(ball, b.std('nose', { color: 0xe08a7a, rough: 0.7 }), [0, 0.67, 0.115], [0, 0, 0], 0.02));
  for (const s of [-1, 1]) g.add(b.mesh(ball, m.black, [s * 0.035, 0.695, 0.1], [0, 0, 0], 0.011));
  g.add(b.mesh(b.geo('hatCone', () => new THREE.ConeGeometry(1, 1, 10)), m.red, [0.03, 0.82, 0], [0, 0, -0.35], [0.1, 0.22, 0.1]));
  g.add(b.mesh(b.geo('fur', () => new THREE.TorusGeometry(1, 0.25, 6, 16)), m.white, [0, 0.73, 0.01], [Math.PI / 2, 0, 0], 0.095));
  g.add(b.mesh(ball, m.white, [0.11, 0.9, 0], [0, 0, 0], 0.035));
  const lan = lantern(b, 0.16); lan.position.set(0.24, 0.13, 0.2); g.add(lan);
  return g;
}

/** Little red sleigh of presents with gold runners, drawn by two reindeer figurines. */
function sleigh(b: Build): THREE.Group {
  const g = group('sleigh', [FORE.sleigh.x, 0, FORE.sleigh.z], Math.PI); // reindeer leading towards the door
  const m = mats(b);
  const side = b.geo('sleighSide', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.2, 0.06); s.lineTo(0.12, 0.06); s.quadraticCurveTo(0.22, 0.06, 0.22, 0.16); s.lineTo(0.18, 0.2); s.lineTo(-0.08, 0.16); s.quadraticCurveTo(-0.2, 0.28, -0.24, 0.24); s.quadraticCurveTo(-0.26, 0.1, -0.2, 0.06);
    return new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false }).translate(0, 0, -0.09);
  });
  g.add(b.mesh(side, m.red, [0, 0, 0]));
  const runner = b.geo('sleighRunner', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.24, 0.02, 0], [0.2, 0.02, 0], [0.3, 0.06, 0], [0.3, 0.12, 0], [0.25, 0.12, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 16, 0.008, 4));
  for (const z of [-0.08, 0.08]) { g.add(b.mesh(runner, m.gold, [0, 0, z])); g.add(b.mesh(b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), m.gold, [-0.08, 0.04, z], [0, 0, 0], [0.012, 0.04, 0.012])); g.add(b.mesh(b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), m.gold, [0.1, 0.04, z], [0, 0, 0], [0.012, 0.04, 0.012])); }
  for (const [x, w, h, paper] of [[-0.08, 0.1, 0.1, 'green'], [0.05, 0.09, 0.08, 'cream'], [-0.02, 0.07, 0.07, 'gold']] as const) { const p = present(b, w, h, w, paper, 'red'); p.position.set(x, 0.12 + (paper === 'gold' ? 0.08 : 0), 0); g.add(p); }
  // two reindeer ahead of the sleigh (towards +x)
  const deerM = b.std('deer', { color: 0xd8b088, rough: 0.7 }), blanket = b.std('deerBlanket', { color: 0xb3122a, rough: 0.6 });
  const box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), cyl = b.geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12));
  for (const [dx, dz] of [[0.42, 0.06], [0.62, -0.06]] as const) {
    const d = group('reindeer', [dx, 0, dz]);
    d.add(b.mesh(b.geo('deerBody', () => new THREE.CapsuleGeometry(0.045, 0.12, 3, 8).rotateZ(Math.PI / 2)), deerM, [0, 0.16, 0]));
    for (const [lx, lz] of [[-0.06, -0.025], [-0.06, 0.025], [0.06, -0.025], [0.06, 0.025]] as const) d.add(b.mesh(cyl, deerM, [lx, 0.065, lz], [0, 0, 0], [0.01, 0.13, 0.01]));
    d.add(b.mesh(box, deerM, [0.1, 0.23, 0], [0, 0, -0.6], [0.035, 0.1, 0.035]));
    d.add(b.mesh(b.geo('deerHead', () => new THREE.CapsuleGeometry(0.025, 0.04, 3, 6).rotateZ(Math.PI / 2)), deerM, [0.14, 0.28, 0]));
    for (const s of [-1, 1]) { d.add(b.mesh(cyl, m.brass, [0.12, 0.33, s * 0.02], [s * 0.4, 0, 0.3], [0.004, 0.07, 0.004])); d.add(b.mesh(cyl, m.brass, [0.13, 0.35, s * 0.035], [s * 0.2, 0, -0.5], [0.003, 0.035, 0.003])); }
    d.add(b.mesh(box, blanket, [0, 0.2, 0], [0, 0, 0], [0.09, 0.02, 0.1]));
    d.add(b.mesh(box, m.gold, [0, 0.2, 0], [0, 0, 0], [0.092, 0.006, 0.102]));
    d.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m.red, [0.17, 0.28, 0], [0, 0, 0], 0.008));
    g.add(d);
  }
  return g;
}
