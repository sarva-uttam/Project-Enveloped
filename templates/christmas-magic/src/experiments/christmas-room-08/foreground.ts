// Christmas room 08 (adapted from experiment 01's foreground.ts): the round side table by the door with the
// gingerbread house, snow globe and pine cones, and a poinsettia in a brass pot below the window (references
// 2, 4, 6). Experiment 01's Santa, sleigh and floor lanterns are not in any of the eight references: removed.
import * as THREE from 'three';
import { Build, group, trs } from '../christmas-room-01/core';
import { FORE } from './layout';
import { commitLeaves, mats, poinsettia, snowGlobe } from '../christmas-room-01/decor';
import { gingerTex } from '../christmas-room-01/textures';

export function buildForeground(b: Build): THREE.Group {
  const root = group('foreground');
  root.add(sideTable(b));
  const potL = poinsettia(b, 0.72, 5); potL.position.set(FORE.potL.x, 0, FORE.potL.z); root.add(potL); commitLeaves(b, potL);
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
