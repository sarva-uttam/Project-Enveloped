// Hands demo: the review stage (table, back wall, floor, lights and the simple test box). Demo-only.
// Body frame = world frame here: the eye is at the origin looking down -Z; the table top is 0.46 m below.
import * as THREE from 'three';
import type { InteractionConfig } from '../../components/hands';

/** Small nearest-filtered pixel texture from a draw function (demo surfaces). */
function pixelTexture(w: number, h: number, draw: (set: (x: number, y: number, c: string) => void) => void, repeat: [number, number] = [1, 1]): THREE.Texture {
  const data = new Uint8Array(w * h * 4);
  const col = new THREE.Color();
  draw((x, y, c) => { col.set(c); data.set([col.r * 255, col.g * 255, col.b * 255, 255], ((h - 1 - y) * w + x) * 4); });
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.needsUpdate = true;
  return t;
}

/** Cardboard, with a tape strip along the centre line for the top face. */
function cardboard(tape: boolean): THREE.Texture {
  return pixelTexture(16, 16, (set) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = (x * 7 + y * 3) % 11 === 0 ? '#93806a' : y % 4 === 0 ? '#a18c72' : '#ab967a';
      if (tape && x >= 6 && x <= 9) c = x === 6 || x === 9 ? '#c2a985' : '#cdb592';
      set(x, y, c);
    }
  });
}

export class Stage {
  readonly scene = new THREE.Scene();
  readonly box: THREE.Mesh;
  readonly key: THREE.DirectionalLight;

  constructor(readonly config: InteractionConfig) {
    const s = this.scene;
    s.background = new THREE.Color('#2a2230');
    s.add(new THREE.HemisphereLight('#f3e9e0', '#4a4258', 1.6));
    this.key = new THREE.DirectionalLight('#fff7ee', 2.9);
    this.key.position.set(-0.9, 1.4, 0.7);
    this.key.target.position.set(0, -0.4, -0.45);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    const sc = this.key.shadow.camera as THREE.OrthographicCamera;
    sc.left = -0.6; sc.right = 0.6; sc.top = 0.6; sc.bottom = -0.6; sc.near = 0.3; sc.far = 3;
    this.key.shadow.bias = -0.0008;
    this.key.shadow.normalBias = 0.01;
    s.add(this.key, this.key.target);
    const fill = new THREE.PointLight('#ffd6ad', 0.7, 3, 1.6);
    fill.position.set(0.7, 0.1, -0.2);
    s.add(fill);
    const t = config.table;
    // wall and floor (warm plaster, dark boards)
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshStandardMaterial({ color: '#5e5566', roughness: 0.95 }));
    wall.position.set(0, 0.2, -1.6);
    s.add(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ color: '#3b2a24', roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.2, -0.6);
    s.add(floor);
    // table: walnut top and legs
    const wood = pixelTexture(16, 16, (set) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) set(x, y, y % 5 === 0 ? '#5e4232' : (x + y * 3) % 13 === 0 ? '#80604a' : '#6e503c'); }, [6, 4]);
    const topMat = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.7 });
    const depth = t.front - t.back;
    const top = new THREE.Mesh(new THREE.BoxGeometry(t.halfWidth * 2, 0.035, depth), topMat);
    top.position.set(0, t.y - 0.0175, (t.front + t.back) / 2);
    top.receiveShadow = true;
    s.add(top);
    for (const [x, z] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), topMat);
      leg.position.set(x * (t.halfWidth - 0.05), t.y - 0.385, z ? t.back + 0.05 : t.front - 0.05);
      s.add(leg);
    }
    // the test box: a unit cube scaled to the configured size, its origin at the base centre
    const side = new THREE.MeshStandardMaterial({ map: cardboard(false), roughness: 0.85 });
    const topFace = new THREE.MeshStandardMaterial({ map: cardboard(true), roughness: 0.85 });
    this.box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), [side, side, topFace, side, side, side]);
    this.box.name = 'testBox';
    this.box.castShadow = this.box.receiveShadow = true;
    s.add(this.box);
    this.setBox(config);
  }

  setBox(c: InteractionConfig): void { this.box.scale.set(...c.box.size); }

  /** Place the box (pose from the clip frame). */
  poseBox(pos: THREE.Vector3, quat: THREE.Quaternion): void {
    this.box.position.copy(pos);
    this.box.quaternion.copy(quat);
  }
}
