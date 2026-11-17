// Merry Christmas template: the floor plan and camera route drawn from the live plan and camera data (the
// diagram cannot drift from the code). Loads the template's TypeScript modules through the dev server.
//   node e2e/merry-plan.mjs [out.svg]     (default docs/reviews/merry-christmas/plan-route.svg; dev server running)
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:5173';
const OUT = process.argv[2] || 'docs/reviews/merry-christmas/plan-route.svg';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath() });
const page = await browser.newPage();
await page.goto(`${BASE}/src/templates/merry-christmas/plan.ts`);
const svg = await page.evaluate(async () => {
  const P = await import('/src/templates/merry-christmas/plan.ts');
  const C = await import('/src/templates/merry-christmas/camera.ts');
  const T = { Vector3: C.WALK.path.getPointAt(0).constructor }; // three's Vector3, from the live route
  const S = 100, pad = 70, R = P.ROOM, x0 = R.x0 - 0.4, z0 = R.z0 - 0.5, W = (R.x1 - R.x0 + 0.8) * S + pad * 2, H = (P.PORCH.z1 - R.z0 + 0.9) * S + pad * 2 + 40;
  const X = (x) => pad + (x - x0) * S, Z = (z) => pad + (z - z0) * S;
  const el = [];
  const rect = (cx, cz, w, d, fill, label, stroke = '#5a3a28', rot = 0) => { el.push(`<g transform="translate(${X(cx)},${Z(cz)}) rotate(${(-rot * 180) / Math.PI})"><rect x="${(-w / 2) * S}" y="${(-d / 2) * S}" width="${w * S}" height="${d * S}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/></g>`); if (label) el.push(`<text x="${X(cx)}" y="${Z(cz) + 4}" class="l">${label}</text>`); };
  const circ = (cx, cz, r, fill, label) => { el.push(`<circle cx="${X(cx)}" cy="${Z(cz)}" r="${r * S}" fill="${fill}" stroke="#3a2a1a" stroke-width="1.2"/>`); if (label) el.push(`<text x="${X(cx)}" y="${Z(cz) + 4}" class="l">${label}</text>`); };
  const arrow = (x, z, dx, dz, col, w = 2) => el.push(`<line x1="${X(x)}" y1="${Z(z)}" x2="${X(x + dx)}" y2="${Z(z + dz)}" stroke="${col}" stroke-width="${w}" marker-end="url(#a${col.slice(1)})"/>`);
  // porch, room, walls
  rect((P.PORCH.x0 + P.PORCH.x1) / 2, (P.PORCH.z0 + P.PORCH.z1) / 2, P.PORCH.x1 - P.PORCH.x0, P.PORCH.z1 - P.PORCH.z0, '#e7dccb', '');
  el.push(`<text x="${X(P.PORCH.x0 + 0.5)}" y="${Z(P.PORCH.z1 - 0.15)}" class="l">covered porch</text>`);
  rect(0, 0, R.x1 - R.x0, R.z1 - R.z0, '#f3e6cf', '', '#3a2418');
  rect(P.RUG.x, P.RUG.z, P.RUG.w, P.RUG.d, '#e9c3b8', '');
  // door: opening, hinge (right, seen from the porch), the open leaf and its swing
  const D = P.DOOR, hx = D.x + D.w / 2, hz = R.z1;
  el.push(`<line x1="${X(D.x - D.w / 2)}" y1="${Z(R.z1)}" x2="${X(D.x + D.w / 2)}" y2="${Z(R.z1)}" stroke="#f3e6cf" stroke-width="10"/>`);
  const a = D.maxAngle, lx = hx - Math.cos(a) * D.w, lz = hz - Math.sin(a) * D.w;
  el.push(`<path d="M${X(D.x - D.w / 2)},${Z(hz)} A${D.w * S},${D.w * S} 0 0 1 ${X(lx)},${Z(lz)}" fill="none" stroke="#9a7a5a" stroke-dasharray="4 3"/>`);
  el.push(`<line x1="${X(hx)}" y1="${Z(hz)}" x2="${X(lx)}" y2="${Z(lz)}" stroke="#7a4a2a" stroke-width="5"/>`);
  el.push(`<circle cx="${X(hx)}" cy="${Z(hz)}" r="4" fill="#c9a046"/><text x="${X(hx) + 8}" y="${Z(hz) + 16}" class="s">hinges</text>`);
  el.push(`<circle cx="${X(D.x - D.w / 2 + D.knobInset)}" cy="${Z(R.z1 + 0.1)}" r="4" fill="#c9a046"/><text x="${X(D.x - D.w / 2) - 34}" y="${Z(R.z1 + 0.28)}" class="s">knob</text>`);
  // window
  el.push(`<rect x="${X(R.x0) - 5}" y="${Z(P.WINDOW.z - P.WINDOW.w / 2)}" width="10" height="${P.WINDOW.w * S}" fill="#a9c6e8" stroke="#3a2418"/><text x="${X(R.x0) - 12}" y="${Z(P.WINDOW.z)}" class="l" transform="rotate(-90 ${X(R.x0) - 12} ${Z(P.WINDOW.z)})">window</text>`);
  el.push(`<text x="${X(R.x0) - 62}" y="${Z(P.WINDOW.z - P.WINDOW.w / 2) - 6}" class="s">fence, bushes outside</text>`);
  // fireplace and hearth
  rect(P.FIREPLACE.x, R.z0 + P.FIREPLACE.breastD / 2, P.FIREPLACE.breastW, P.FIREPLACE.breastD, '#b9b0a2', 'fireplace');
  rect(P.FIREPLACE.x, P.BREAST_FRONT + P.FIREPLACE.hearth.d / 2, P.FIREPLACE.hearth.w, P.FIREPLACE.hearth.d, '#d8cfc0', 'hearth');
  // seated cluster
  circ(P.CUSHION.x, P.CUSHION.z, P.CUSHION.r, '#3d7a52', 'seat');
  circ(P.STOOL.x, P.STOOL.z, P.STOOL.r, '#8a5a3a', 'gift');
  circ(P.POKER.x, P.POKER.z, 0.07, '#c9a046', '');
  el.push(`<line x1="${X(P.POKER.x)}" y1="${Z(P.POKER.z)}" x2="${X(P.POKER.x + 0.58)}" y2="${Z(P.POKER.z)}" stroke="#2a2624" stroke-width="3"/><text x="${X(P.POKER.x) + 6}" y="${Z(P.POKER.z) - 8}" class="s">poker (leaning)</text>`);
  // tree and gifts, seating, table, lamp, chandelier
  circ(P.TREE.x, P.TREE.z, P.TREE.r, '#2f6a44', 'tree');
  for (const [dx, dz] of [[0.62, 0.55], [-0.45, 0.62], [0.75, -0.25], [0.15, 0.78], [0.95, 0.2], [-0.1, 0.45]]) rect(P.TREE.x + dx, P.TREE.z + dz, 0.22, 0.2, '#c0303c', '');
  rect(P.ARMCHAIR.x, P.ARMCHAIR.z, P.ARMCHAIR.w, P.ARMCHAIR.d, '#a8283a', 'armchair', '#5a1018', P.ARMCHAIR.rot);
  arrow(P.ARMCHAIR.x, P.ARMCHAIR.z + 0.2, 0, 0.5, '#5a1018');
  rect(P.TABLE.x, P.TABLE.z, P.TABLE.w, P.TABLE.d, '#7a5236', 'table');
  rect(P.SOFA.x, P.SOFA.z, P.SOFA.d, P.SOFA.len, '#a8283a', 'sofa', '#5a1018');
  arrow(P.SOFA.x - 0.2, P.SOFA.z, -0.5, 0, '#5a1018');
  circ(P.FLOOR_LAMP.x, P.FLOOR_LAMP.z, 0.14, '#f0d080', '');
  rect(P.BOOKSHELF.x, R.z0 + P.BOOKSHELF.d / 2, P.BOOKSHELF.w, P.BOOKSHELF.d, '#6a4428', 'shelf');
  rect(P.ROCKING_HORSE.x, P.ROCKING_HORSE.z, 0.72, 0.22, '#e8dcc4', 'horse', '#8e1426', P.ROCKING_HORSE.rot);
  el.push(`<circle cx="${X(P.CHANDELIER.x)}" cy="${Z(P.CHANDELIER.z)}" r="${P.CHANDELIER.r * S}" fill="none" stroke="#c9a046" stroke-dasharray="3 3"/><text x="${X(P.CHANDELIER.x)}" y="${Z(P.CHANDELIER.z) + 4}" class="s">chandelier (overhead)</text>`);
  // camera route: approach, the continuous walk (sampled from the live route), the sit
  const K = C.MERRY_CAMERA;
  const ent = [];
  for (let i = 0; i <= 80; i++) { const v = C.ENTRANCE.posAt((i / 80) * C.ENTRANCE_DURATION, new T.Vector3()); ent.push(`${X(v.x)},${Z(v.z)}`); }
  el.push(`<polyline points="${ent.join(' ')}" fill="none" stroke="#c0182a" stroke-width="3" stroke-dasharray="7 4"/>`);
  const pts = [];
  for (let i = 0; i <= 120; i++) { const v = C.WALK.posAtU(i / 120, new T.Vector3()); pts.push(`${X(v.x)},${Z(v.z)}`); }
  el.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="#c0182a" stroke-width="3.5"/>`);
  el.push(`<polyline points="${X(C.WALK.posAtU(1, new T.Vector3()).x)},${Z(C.WALK.posAtU(1, new T.Vector3()).z)} ${X(K.seated.pos[0])},${Z(K.seated.pos[2])}" fill="none" stroke="#c0182a" stroke-width="3.5"/>`);
  // gaze while walking (blue): the keyed subjects, from where the camera is at each key
  for (const g of C.MERRY_WALK.gaze.slice(0, -1)) { const p = C.WALK.posAtU(g.f, new T.Vector3()); const dx = g.look[0] - p.x, dz = g.look[2] - p.z, l = Math.hypot(dx, dz); arrow(p.x, p.z, (dx / l) * 0.6, (dz / l) * 0.6, '#2a5aa8'); el.push(`<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="3" fill="#2a5aa8"/><text x="${X(p.x) + 5}" y="${Z(p.z) - 5}" class="s b">${Math.round(g.f * C.WALK.duration)} s</text>`); }
  // stops: the knob action and the seat (intentional pauses for physical actions)
  for (const [p, t] of [[K.porch.pos, 'start'], [K.knob.pos, 'knob: left hand (slows, never stops)'], [K.seated.pos, 'seated: poker, gift, letter, ending']]) el.push(`<circle cx="${X(p[0])}" cy="${Z(p[2])}" r="6" fill="#fff" stroke="#c0182a" stroke-width="3"/><text x="${X(p[0]) + 9}" y="${Z(p[2]) + 18}" class="s r">${t}</text>`);
  const title = `<text x="${pad}" y="34" class="t">Merry Christmas: floor plan and camera route (drawn from plan.ts and camera.ts)</text><text x="${pad}" y="54" class="s">1 grid square = 0.5 m. Red: camera route (dashed: the entrance, porch to doorway; solid: one continuous walk, then the sit). Blue: gaze while walking (time into the walk).</text>`;
  let grid = '';
  for (let x = Math.ceil(x0 * 2) / 2; x < x0 + (W - 2 * pad) / S; x += 0.5) grid += `<line x1="${X(x)}" y1="${pad}" x2="${X(x)}" y2="${H - pad}" stroke="#0000000d"/>`;
  for (let z = Math.ceil(z0 * 2) / 2; z < z0 + (H - 2 * pad) / S; z += 0.5) grid += `<line x1="${pad}" y1="${Z(z)}" x2="${W - pad}" y2="${Z(z)}" stroke="#0000000d"/>`;
  const marker = (c) => `<marker id="a${c}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#${c}"/></marker>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Georgia, serif"><defs>${['5a1018', '2a5aa8', 'c0182a'].map(marker).join('')}<style>.l{font-size:12px;text-anchor:middle;fill:#2a1a10}.s{font-size:11px;fill:#3a2a1a}.b{fill:#2a5aa8}.r{fill:#9a1020;font-weight:bold}.t{font-size:16px;font-weight:bold;fill:#2a1a10}</style></defs><rect width="100%" height="100%" fill="#fbf6ee"/>${title}${grid}${el.join('')}</svg>`;
});
writeFileSync(OUT, svg);
console.log('wrote', OUT, svg.length);
await browser.close();
