// Christmas environment/decor kit (Stage 2 pass 2): the contract every kit component follows.
//
// Conventions for every component
//   Units metres, +y up. Origin at the component's base centre on its support (floor, tabletop, wall
//   face) unless stated. "Front" faces +z (toward the room / the guest). Wall-mounted pieces have their
//   back on z = 0 and extend toward +z. Doors and windows are built for a wall whose centre plane is z = 0.
//   Anchors are given in the component's local frame; `kind` says what may be placed there.
//
// Ownership of graphics resources: a component is built with the scene's Kit, so every geometry,
// material and texture it creates is tracked by that scene's Registry and released when the scene is
// disposed (switching component or view rebuilds the scene; nothing is cached across scenes except the
// CPU-side pattern images in src/render/textures.ts).
//
// These are development components assembled by the owner and Claude. Customers never place or edit
// them; palettes (material slots) are the only customer-facing variation.
import type * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { Slot } from '../render/registry';

export type Category = 'architecture' | 'furniture' | 'decoration';

export interface Anchor {
  name: string;
  /** Local position. */
  pos: THREE.Vector3;
  /** What it is for: a supported surface point, an attachment point, a hanging point, or an area kept
   *  clear for a future hand interaction. */
  kind: 'support' | 'attach' | 'hang' | 'clear';
  /** Usable size of a support or clear area (x, z), metres. */
  size?: [number, number];
  /** Surface normal / attachment direction (local). Defaults to +y. */
  normal?: THREE.Vector3;
}

export interface Built {
  group: THREE.Group;
  anchors: Anchor[];
  /** Overall size (x, y, z) for framing and the inventory. */
  size: THREE.Vector3;
  /** Optional animated state (door swing 0 = closed .. 1 = open; candle flicker time). */
  setState?(s: number): void;
  tick?(time: number): void;
}

export interface ComponentDef<O = Record<string, number>> {
  id: string;
  label: string;
  category: Category;
  /** Plain-language dimensions and orientation, for the inventory. */
  describe: string;
  /** Adjustable dimensions with defaults (the supported variations). */
  defaults: O;
  /** Palette slots its materials use. */
  slots: readonly Slot[];
  /** Named variants (option overrides) shown in the review. */
  variants?: Record<string, Partial<O>>;
  build(kit: Kit, opts?: Partial<O>): Built;
}
