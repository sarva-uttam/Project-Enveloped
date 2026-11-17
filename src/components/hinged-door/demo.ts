// Hinged door component: development-only demo (hinged-door.html; built only by `npm run build:review`).
// A plain wall, frame and leaf, with no scene, decoration or art treatment, to show the hinge motion and entry
// sequencing working for any hinge side, swing, opening angle and timing. A marker walks through the doorway
// once planEntry() allows it (the minimum hold has passed and the leaf is open far enough).
//   ?side=left|right  ?swing=inward|outward  ?deg=105  ?dur=2.2  ?delay=0.25  ?hold=1.2  ?entry=0.7
import * as THREE from 'three';
import { HingedDoor, openFraction, planEntry, type HingeConfig } from './three';

const q = new URLSearchParams(location.search);
const num = (k: string, d: number): number => (Number.isFinite(Number(q.get(k))) && q.get(k) !== null ? Number(q.get(k)) : d);
const cfg: HingeConfig = { width: 0.9, openDeg: num('deg', 105), hingeSide: q.get('side') === 'right' ? 'right' : 'left', swing: q.get('swing') === 'outward' ? 'outward' : 'inward' };
const timing = { delay: num('delay', 0.25), duration: num('dur', 2.2) };
const plan = planEntry(timing, { minHold: num('hold', 1.2), entryFraction: num('entry', 0.7) });

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
document.body.style.margin = '0'; document.body.style.background = '#1b1410';
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xfff2e0, 0x302018, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(2, 4, 3); scene.add(sun);
const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 50);
camera.position.set(2.2, 3.4, 3.2); camera.lookAt(0, 0.6, -0.3);

const mat = (c: number): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number, parent: THREE.Object3D = scene): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); parent.add(m); return m;
};
box(6, 0.02, 6, 0x4a3426, 0, -0.01, 0); // floor (outside +z, inside -z)
for (const s of [-1, 1]) box(1.5, 2.4, 0.2, 0x8a6a50, s * (cfg.width / 2 + 0.75), 1.2, 0); // wall either side
box(cfg.width + 3, 0.25, 0.2, 0x8a6a50, 0, 2.275, 0); // lintel
// pivot at the hinge jamb's interior (or exterior, for an outward swing) face; the leaf extends across the opening
const dir = cfg.hingeSide === 'left' ? 1 : -1, face = cfg.swing === 'inward' ? -0.1 : 0.1;
const pivot = new THREE.Group(); pivot.position.set(-dir * cfg.width / 2, 0, face); scene.add(pivot);
const leaf = box(cfg.width, 2.1, 0.05, 0xb07a48, dir * cfg.width / 2, 1.05, -Math.sign(face) * 0.025, pivot);
box(0.06, 0.06, 0.1, 0x202020, dir * (cfg.width - 0.1), 1.0, 0, leaf); // handle (moves with the leaf)
const door = new HingedDoor(pivot, cfg);
const walker = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), mat(0x3a8ad8)); scene.add(walker);

const info = document.createElement('pre');
Object.assign(info.style, { position: 'fixed', left: '8px', top: '8px', margin: '0', color: '#f3e6d0', font: '12px monospace', background: '#0008', padding: '6px' });
const bar = document.createElement('div'); Object.assign(bar.style, { position: 'fixed', left: '8px', bottom: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' });
document.body.append(info, bar);
let t = 0, playing = true;
const button = (label: string, fn: () => void): void => { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; bar.append(b); };
button('replay', () => { t = 0; playing = true; });
for (const f of [0, 0.5, 1]) button(`fraction ${f}`, () => { playing = false; t = -1; door.setOpen(f); });
const link = (label: string, patch: Record<string, string>): void => button(label, () => { const n = new URLSearchParams(location.search); for (const [k, v] of Object.entries(patch)) n.set(k, v); location.search = n.toString(); });
link('left / inward', { side: 'left', swing: 'inward' }); link('right / inward', { side: 'right', swing: 'inward' });
link('left / outward', { side: 'left', swing: 'outward' }); link('right / outward', { side: 'right', swing: 'outward' });

const resize = (): void => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
let last = 0;
renderer.setAnimationLoop((now) => {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
  if (playing) { t += dt; door.setOpen(openFraction(t, timing)); }
  // the marker walks from 1.6 m outside to 1.6 m inside once the walk may begin (2 s at constant speed)
  const w = playing ? Math.min(1, Math.max(0, (t - plan.walkStart) / 2)) : 0;
  walker.position.set(0, 0.6, 1.6 - 3.2 * w);
  info.textContent = `hinged door (component under development, not approved)\nhinge ${cfg.hingeSide}, swing ${cfg.swing}, open ${cfg.openDeg} deg\n` +
    `door moves ${plan.doorStart.toFixed(2)}..${plan.doorOpen.toFixed(2)} s, walk may begin ${plan.walkStart.toFixed(2)} s\nt ${Math.max(0, t).toFixed(2)} s  fraction ${door.fraction.toFixed(2)}`;
  renderer.render(scene, camera);
});
