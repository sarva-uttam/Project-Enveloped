// Hinged door: three.js binding (component under development; not approved).
//
// Wraps a pivot object placed on the hinge axis. Whatever the scene parents to the pivot (the leaf, its
// handle, and any decoration mounted on the door: wreath, ribbon) turns with it; decoration on the frame or
// wall stays where the scene put it. Build the leaf closed (rotation 0) and let this class turn it.
//
// Static batching note: a scene that merges static meshes must leave the pivot's children unmerged.
import type * as THREE from 'three';
import { leafRotation, type HingeConfig } from './motion';

export class HingedDoor {
  private current = -1;

  constructor(readonly pivot: THREE.Object3D, readonly config: HingeConfig) { this.setOpen(0); }

  /** Opening fraction last applied (0 closed .. 1 fully open). */
  get fraction(): number { return this.current; }

  /** Turn the leaf to an opening fraction (cheap when unchanged). */
  setOpen(fraction: number): void {
    const f = Math.min(1, Math.max(0, fraction));
    if (f === this.current) return;
    this.current = f;
    this.pivot.rotation.y = leafRotation(f, this.config);
    this.pivot.updateMatrixWorld(true);
  }
}

export * from './motion';
