// Merry Christmas template: the journey's state machine, camera continuity, the walk's kinematics and the
// flexible ribbon, checked without rendering.
//
// Changed expectations (refinement direction of 16 November 2026), with the reasons:
//  - beats: the palm push became a knob grasp and turn (reachKnob, openDoor); the four scenic walks with stops
//    (enter, lookTree, window, toFire) became one continuous walk; rise/toGift/kneel became a seated lean;
//    toSeat/sitEnd are gone (the guest never stands after sitting); the card handover became extract, unfold
//    and arrive. The tap sequence (start, gift, envelope) and the close are unchanged.
//  - the plan check now asserts the armchair faces the table, the seat reaches the poker and the gift, and
//    the room size; the old "gift between tree and fireplace at a kneeling reach" check moved to the stool.
// Unchanged assertions: continuity of every join, the walking-speed and 62 deg/s turn limits, wall clearance.
//
// Changed expectations (art and interaction pass, refinement direction of 17 November 2026), with the reasons:
//  - the ribbon no longer vanishes 0.5 s after release: it keeps deforming as it falls out of the bottom of the
//    frame and its fall carries on into the lid beat (no pop). The check is now that it is hidden after
//    RIBBON_FALL.gone seconds and before the lid begins to open (so it still never obstructs the opened box).
//  - the entrance is one continuous move (approachDoor, reachKnob, openDoor) that hands its velocity to the walk;
//    new checks: no stationary interval between the start tap and the seat, and the knob stays within the
//    left hand's reach while it is held. The old joins and limits are unchanged and still apply.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Timeline, BEAT_ORDER, MERRY_BEATS, TAP_BEATS, atOrAfter, type Beat } from '../src/templates/merry-christmas/timeline';
import { cameraFor, WALK, walkOffset, MERRY_WALK, ENTRANCE, ENTRANCE_DURATION, entranceTime } from '../src/templates/merry-christmas/camera';
import { SHOULDER } from '../src/hands/arms';
import { ROOM, WALL_T, DOOR, CUSHION, SEAT_EYE, POKER, HEARTH_FRONT, STOOL, TREE, SOFA, ARMCHAIR, TABLE, EYE, DOOR_SWING, doorState, knobWorld, RUG, ENTRY_RUG } from '../src/templates/merry-christmas/plan';
import { Ribbon, RIBBON, RIBBON_FALL } from '../src/templates/merry-christmas/ribbon';
import { DemoRsvpStore } from '../src/templates/merry-christmas/rsvp-demo';
import type { Kit } from '../src/scene/kit';

const run = (tl: Timeline, seconds: number): void => { for (let t = 0; t < seconds; t += 0.05) tl.advance(0.05); };
const at = (b: Beat, k: number, reduced = false) => cameraFor(b, k, 0, reduced, { pos: new THREE.Vector3(), look: new THREE.Vector3(), fade: 0 });
const dir = (c: { pos: THREE.Vector3; look: THREE.Vector3 }): THREE.Vector3 => c.look.clone().sub(c.pos).normalize();
const deg = (r: number): number => (r * 180) / Math.PI;

describe('Merry Christmas timeline', () => {
  it('follows the clarified tap sequence: start, gift pickup, envelope; everything between is automatic', () => {
    expect(Object.keys(TAP_BEATS)).toEqual(['intro', 'awaitPickup', 'awaitEnvelope']);
    const tl = new Timeline();
    run(tl, 5); expect(tl.beat).toBe('intro');
    expect(tl.tap().some((e) => e.type === 'start')).toBe(true);
    run(tl, 120); expect(tl.beat).toBe('awaitPickup');
    tl.tap(); run(tl, 60); expect(tl.beat).toBe('awaitEnvelope');
    tl.tap(); run(tl, 60); expect(tl.beat).toBe('reading'); // waits for Close
    tl.close(); run(tl, 60); expect(tl.beat).toBe('ending'); // stays at the fireplace
    expect(tl.counts).toMatchObject({ starts: 1, pickups: 1, reveals: 1, closes: 1 });
  });

  it('repeated taps never duplicate an action or skip a step, and taps between beats are ignored', () => {
    const tl = new Timeline();
    for (let i = 0; i < 6; i++) tl.tap();
    expect(tl.counts.starts).toBe(1);
    expect(tl.counts.ignoredTaps).toBe(5);
    expect(tl.beat).toBe('approachDoor'); // the extra taps did not skip ahead
    tl.seek('awaitPickup');
    for (let i = 0; i < 8; i++) tl.tap();
    expect(tl.beat).toBe('lean');
    run(tl, MERRY_BEATS.lean + MERRY_BEATS.grip * 0.5);
    expect(tl.counts.pickups).toBe(1);
    // the tap that started the pickup cannot also start the reveal: the reveal waits for its own beat
    expect(tl.counts.reveals).toBe(0);
    for (const b of ['untie', 'openLid', 'extract', 'unfold'] as Beat[]) { tl.seek(b); expect(tl.tap()).toEqual([]); }
    expect(tl.close()).toEqual([]); // Close only while reading
  });

  it('replay returns to the porch', () => {
    const tl = new Timeline();
    tl.tap(); run(tl, 30); tl.reset();
    expect(tl.beat).toBe('intro'); expect(tl.t).toBe(0);
  });
});

describe('Merry Christmas camera', () => {
  const idle: Beat[] = ['intro', 'awaitPickup', 'awaitEnvelope', 'watch', 'ending'];

  it('every beat starts where the previous one ended (no cuts, no teleports)', () => {
    for (let i = 0; i + 1 < BEAT_ORDER.length; i++) {
      const a = BEAT_ORDER[i], b = BEAT_ORDER[i + 1];
      const end = at(a, 1), start = at(b, 0);
      expect(end.pos.distanceTo(start.pos), `${a} -> ${b} position`).toBeLessThan(0.006);
      if (!idle.includes(a) && !idle.includes(b)) expect(deg(dir(end).angleTo(dir(start))), `${a} -> ${b} gaze`).toBeLessThan(1);
    }
  });

  it('moves gently: no faster than a walk, gaze turning under ~60 deg/s (except the startle)', () => {
    for (const b of BEAT_ORDER) {
      const d = MERRY_BEATS[b];
      if (d === 0 || b === 'flight') continue;
      let prev = at(b, 0);
      const n = 300;
      for (let i = 1; i <= n; i++) {
        const c = at(b, i / n), dt = d / n;
        expect(c.pos.distanceTo(prev.pos) / dt, `${b} speed`).toBeLessThan(1.4);
        expect(deg(dir(c).angleTo(dir(prev))) / dt, `${b} turn`).toBeLessThan(62);
        prev = c;
      }
    }
  });

  it('the walk is continuous: no stops between the doorway and the seat, smooth speed and turning', () => {
    const D = MERRY_BEATS.walk, n = 800;
    let prevV = 0, prevW = 0;
    for (let i = 1; i < n; i++) {
      const u = i / n;
      const v = WALK.speedAt(u);
      if (u > MERRY_WALK.speed.rampIn) expect(v, `speed at u=${u.toFixed(3)}`).toBeGreaterThan(0.08); // keeps moving
      // acceleration and angular acceleration stay gentle (no stop-start at route keyframes)
      if (i > 1) expect(Math.abs(v - prevV) / (D / n), `accel at ${u.toFixed(3)}`).toBeLessThan(0.45);
      const d0 = WALK.dirAt(u - 1 / n, new THREE.Vector3()), d1 = WALK.dirAt(u, new THREE.Vector3());
      const w = deg(d0.angleTo(d1)) / (D / n);
      if (i > 2) expect(Math.abs(w - prevW) / (D / n), `angular accel at ${u.toFixed(3)}`).toBeLessThan(90);
      prevV = v; prevW = w;
    }
    // it ends still moving (into the sit), and the sit continues that velocity (C1 join)
    const vEnd = WALK.speedAt(1);
    expect(vEnd).toBeGreaterThan(0.05);
    const h = 1e-3;
    const p0 = at('sit', 0).pos.setY(0), p1 = at('sit', h).pos.setY(0);
    const vSit = p1.distanceTo(p0) / (h * MERRY_BEATS.sit);
    expect(Math.abs(vSit - vEnd) / vEnd).toBeLessThan(0.08);
  });

  it('walking offset: small, vertical only, scaled by speed, gone when seated or in reduced motion', () => {
    let max = 0;
    for (let i = 0; i <= 400; i++) max = Math.max(max, Math.abs(walkOffset(i / 400)));
    expect(max).toBeLessThanOrEqual(MERRY_WALK.bob.amp + 1e-9);
    expect(max).toBeGreaterThan(MERRY_WALK.bob.amp * 0.5); // present while walking
    expect(Math.abs(walkOffset(0))).toBeLessThan(1e-4); // fades in from rest
    expect(Math.abs(walkOffset(1))).toBeLessThan(MERRY_WALK.bob.amp * 0.2); // faded by the time the sit begins
    for (const b of ['watch', 'poke', 'untie', 'reading', 'ending'] as Beat[]) expect(at(b, 0.5).pos.y).toBeLessThan(EYE.seated + 0.02);
    for (let i = 0; i <= 20; i++) expect(at('walk', i / 20, true).pos.y).toBe(EYE.stand); // reduced: no offset
  });

  it('never stands up between the poker and the gift, through the reveal, reading and the ending', () => {
    for (const b of BEAT_ORDER) {
      if (!atOrAfter(b, 'watch')) continue;
      for (let i = 0; i <= 20; i++) expect(at(b, i / 20).pos.y, `${b}`).toBeLessThan(EYE.seated + 0.03);
    }
  });

  it('stays clear of the side walls, through the doorway centre and clear of the open door leaf', () => {
    for (const b of BEAT_ORDER) for (let i = 0; i <= 60; i++) {
      const p = at(b, i / 60).pos;
      expect(p.x).toBeGreaterThan(ROOM.x0 + 0.25); expect(p.x).toBeLessThan(ROOM.x1 - 0.25);
      // within the wall's thickness (the doorway itself) the camera passes inside the opening with a 0.2 m margin
      // (the band used to extend 0.25 m onto the porch; the knob stance now stands there, beside the opening)
      if (p.z > ROOM.z1 - 0.15 && p.z < ROOM.z1 + WALL_T) expect(Math.abs(p.x - DOOR.x), `${b} doorway`).toBeLessThan(DOOR.w / 2 - 0.2);
      // the open leaf lies into the room along the hinge (right) jamb: x ~ DOOR.x + w/2, z1 - w .. z1
      if (p.z < ROOM.z1 && p.z > ROOM.z1 - DOOR.w - 0.05) expect(DOOR.x + DOOR.w / 2 - p.x, `${b} leaf`).toBeGreaterThan(0.25);
    }
  });

  it('the entrance is one continuous action: no stationary interval from the start tap to the seat', () => {
    // approachDoor, reachKnob and openDoor (the entrance), then the walk: the camera keeps moving throughout
    for (let i = 3; i <= 400; i++) {
      const t = (i / 400) * ENTRANCE_DURATION;
      expect(ENTRANCE.speedAt(t), `entrance at ${t.toFixed(2)} s`).toBeGreaterThan(0.03);
    }
    expect(Math.abs(ENTRANCE.speedAt(ENTRANCE_DURATION - 1e-3) - WALK.speedAt(0)) / WALK.speedAt(0)).toBeLessThan(0.06); // velocity handed to the walk
    for (let i = 0; i <= 400; i++) expect(WALK.speedAt(i / 400), `walk at u=${i / 400}`).toBeGreaterThan(0.06);
  });

  it('the left hand reaches the knob without a lean: within the arm while held, standing at full height', () => {
    // shoulder as experience.ts places it (the shared SHOULDER, 0.09 m forward for this template), left side
    const arm = 0.178 + 0.17, fwd = 0.09;
    const held: [string, number][] = [];
    for (let i = 0; i <= 20; i++) held.push(['reachKnob', 0.62 + (0.38 * i) / 20]);
    for (let i = 0; i <= 20; i++) held.push(['openDoor', (DOOR_SWING.release / MERRY_BEATS.openDoor) * (i / 20)]);
    for (const [b, k] of held) {
      const c = at(b as Beat, k), d = c.look.clone().sub(c.pos), yaw = Math.atan2(-d.x, -d.z);
      const sh = new THREE.Vector3(-SHOULDER.x, SHOULDER.y, SHOULDER.z - fwd).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(c.pos);
      const T = b === 'openDoor' ? k * MERRY_BEATS.openDoor : 0;
      const kn = new THREE.Vector3(...knobWorld(doorState(T)));
      expect(sh.distanceTo(kn), `${b} ${k.toFixed(2)}`).toBeLessThan(arm * 0.97);
      expect(c.pos.y, `${b} ${k.toFixed(2)} no dip`).toBeGreaterThan(EYE.stand - 0.012);
    }
  });

  it('keeps clear of the swinging door leaf while passing through (and the leaf stays ahead of the camera)', () => {
    const hx = DOOR.x + DOOR.w / 2 - DOOR.gap, hz = ROOM.z1 + WALL_T - DOOR.leafT;
    for (const b of ['openDoor', 'walk'] as Beat[]) for (let i = 0; i <= 200; i++) {
      const k = i / 200, c = at(b, k);
      const T = b === 'openDoor' ? k * MERRY_BEATS.openDoor : MERRY_BEATS.openDoor + k * MERRY_BEATS.walk;
      const phi = doorState(T) * DOOR.maxAngle, dx = c.pos.x - hx, dz = c.pos.z - hz, r = Math.hypot(dx, dz);
      if (dz >= 0 || r > DOOR.w + 0.15) continue; // on the porch side of the wall line, or beyond the leaf's reach
      const camAngle = Math.atan2(-dz, -dx); // from the closed leaf's line, swinging into the room
      // the leaf (and its porch-face knob) is at least ~0.15 m ahead along the arc
      expect((phi - camAngle) * r, `${b} ${k.toFixed(3)}`).toBeGreaterThan(0.15);
    }
    expect(entranceTime('walk', 0)).toBe(-1);
  });

  it('reduced motion keeps the same destinations: the porch, the knob, the seat, the gift, the reading view', () => {
    for (const b of ['intro', 'reachKnob', 'watch', 'awaitPickup', 'reading', 'ending'] as Beat[]) {
      const n = at(b, 0.5), r = at(b, 0.5, true);
      expect(r.pos.distanceTo(n.pos), b).toBeLessThan(0.08);
      expect(deg(dir(r).angleTo(dir(n))), b).toBeLessThan(12);
    }
    expect(at('walk', 0.5, true).fade).toBe(0); // calm held shot, a fade only at the start
  });
});

describe('Merry Christmas plan', () => {
  it('the armchair follows the floor plan: it faces the table', () => {
    expect(ARMCHAIR.rot).toBe(0); // facing +z
    expect(TABLE.z).toBeGreaterThan(ARMCHAIR.z); // the table is in front of it
    expect(Math.abs(TABLE.x - ARMCHAIR.x)).toBeLessThan(0.2);
    expect(SOFA.x + SOFA.d / 2).toBeLessThanOrEqual(ROOM.x1 + 1e-9);
  });
  it('the room is enlarged but not sparse, and the seat reaches the poker and the gift', () => {
    const area = (ROOM.x1 - ROOM.x0) * (ROOM.z1 - ROOM.z0);
    expect(area).toBeGreaterThan(4.6 * 4.4); expect(area).toBeLessThan(32);
    expect(Math.hypot(POKER.x - SEAT_EYE.x, POKER.z - SEAT_EYE.z)).toBeLessThan(0.8);
    expect(Math.hypot(STOOL.x - SEAT_EYE.x, STOOL.z - SEAT_EYE.z)).toBeLessThan(0.5);
    expect(POKER.z).toBeGreaterThan(HEARTH_FRONT + 0.05);
    expect(STOOL.x).toBeGreaterThan(TREE.x + TREE.r); // between the tree and the fireplace, apart from the tree's gifts
    // the cushion sits clear of the armchair and the hearth
    expect(ARMCHAIR.x - ARMCHAIR.w / 2).toBeGreaterThan(CUSHION.x + CUSHION.r);
    expect(CUSHION.z - CUSHION.r).toBeGreaterThan(HEARTH_FRONT);
  });
});

describe('Merry Christmas ribbon (flexible, authored)', () => {
  const fakeKit = { reg: { geometry: <T>(g: T): T => g } } as unknown as Kit;
  const dims = { w: 0.24, d: 0.2, top: 0.17, lidH: 0.05 };
  const make = (): Ribbon => new Ribbon(fakeKit, dims, new THREE.MeshBasicMaterial());
  const handAt = (r: Ribbon, u: number): THREE.Vector3 => {
    if (u < RIBBON.pinch) return r.tailEnd.clone();
    const pulled = r.tailEnd.clone().add(new THREE.Vector3(0.05, 0.02, 0));
    const lifted = new THREE.Vector3(r.handEnd.x - 0.05, r.handEnd.y - 0.03, 0);
    if (u < RIBBON.pulled) return r.tailEnd.clone().lerp(pulled, (u - RIBBON.pinch) / (RIBBON.pulled - RIBBON.pinch));
    if (u < RIBBON.liftEnd) return pulled.clone().lerp(lifted, (u - RIBBON.pulled) / (RIBBON.liftEnd - RIBBON.pulled));
    return lifted.clone().lerp(r.handEnd, Math.min(1, (u - RIBBON.liftEnd) / (RIBBON.hang - RIBBON.liftEnd)));
  };

  it('never passes through the lid or the box walls while it comes off', () => {
    const r = make(), eps = 1e-4;
    const hx = dims.w / 2 + 0.004, hz = dims.d / 2 + 0.004, bx = dims.w / 2, bz = dims.d / 2, under = dims.top - dims.lidH;
    for (let i = 0; i <= 100; i++) {
      const u = (i / 100) * RIBBON.hang;
      r.update(u, handAt(r, u));
      for (const p of r.points()) {
        const insideLid = Math.abs(p.x) < hx - eps && Math.abs(p.z) < hz - eps && p.y < dims.top - eps && p.y > under + eps;
        const insideBody = Math.abs(p.x) < bx - eps && Math.abs(p.z) < bz - eps && p.y < under + eps && p.y > eps;
        expect(insideLid || insideBody, `u=${u.toFixed(2)} ${p.toArray().map((x) => x.toFixed(3))}`).toBe(false);
      }
    }
  });

  it('keeps its length (no implausible stretch) and clears the lid before the lid opens', () => {
    const r = make();
    r.update(0, r.tailEnd);
    expect(r.onLid).toBe(1);
    r.update(RIBBON.liftEnd + 0.01, handAt(r, RIBBON.liftEnd + 0.01));
    expect(r.onLid).toBe(0); // nothing left lying on the lid
    // band strips (the first four) keep their rest length within 12 % at every stage
    const len = (pts: THREE.Vector3[]): number => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);
    r.update(0, r.tailEnd);
    const rest = [0, 1, 2, 3].map((b) => len(r.points().slice(b * 16, b * 16 + 16)));
    for (const u of [0.4, 0.5, 0.6, 0.7, 0.8]) {
      r.update(u, handAt(r, u));
      const now = [0, 1, 2, 3].map((b) => len(r.points().slice(b * 16, b * 16 + 16)));
      now.forEach((l, b) => expect(Math.abs(l - rest[b]) / rest[b], `band ${b} at u=${u}`).toBeLessThan(0.12));
    }
  });

  it('falls away after release, still deforming, and is gone before the lid opens (never obstructs the box)', () => {
    const r = make();
    r.update(RIBBON.hang, r.handEnd, 0.1);
    expect(r.gone).toBe(false);
    // the strands keep changing shape while falling (not a rigid drop): compare shapes relative to their centre
    const shape = (f: number): THREE.Vector3[] => { r.update(1, r.handEnd, f); const pts = r.points().slice(0, 16); const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length); return pts.map((p) => p.clone().sub(c)); };
    const a = shape(0.15), b = shape(0.4);
    const change = a.reduce((m, p, i) => Math.max(m, p.distanceTo(b[i])), 0);
    expect(change).toBeGreaterThan(0.02);
    r.update(1, r.handEnd, RIBBON_FALL.gone + 0.05);
    expect(r.gone).toBe(true);
    expect(r.mesh.visible).toBe(false);
    // the lid starts opening 0.2 of the way into its beat; by then the ribbon has been falling longer than `gone`
    expect((1 - RIBBON.hang) * MERRY_BEATS.untie + 0.2 * MERRY_BEATS.openLid).toBeGreaterThan(RIBBON_FALL.gone);
  });
});

describe('Merry Christmas attendance demonstration', () => {
  it('keeps the choice in memory only and resets for replay', () => {
    const s = new DemoRsvpStore();
    expect(s.choice).toBeNull();
    s.choose('attending'); expect(s.choice).toBe('attending');
    s.choose('not-attending'); expect(s.choice).toBe('not-attending');
    s.reset(); expect(s.choice).toBeNull();
    expect(Object.keys(s)).toEqual(['choice']); // no endpoint, no identity, nothing else held
  });
});

describe('Merry Christmas visual refinement: the second rug', () => {
  // added 17 November 2026 with the entry-side rug: it must stay clear of the door's swing (a leaf brushing a
  // rug edge would read as a collision), of the main rug (no overlapping layers) and of the tree skirt
  const r = { x0: ENTRY_RUG.x - ENTRY_RUG.w / 2, x1: ENTRY_RUG.x + ENTRY_RUG.w / 2, z0: ENTRY_RUG.z - ENTRY_RUG.d / 2, z1: ENTRY_RUG.z + ENTRY_RUG.d / 2 };
  it('lies outside the door leaf\'s swept quarter circle', () => {
    const hx = DOOR.x + DOOR.w / 2, hz = ROOM.z1; // hinge at the right jamb, leaf sweeps toward +x into the room
    const cx = Math.min(Math.max(hx, r.x0), r.x1), cz = Math.min(Math.max(hz, r.z0), r.z1); // nearest rug point to the hinge
    expect(Math.hypot(cx - hx, cz - hz)).toBeGreaterThan(DOOR.w + 0.02);
  });
  it('does not overlap the main rug, and stays off the tree skirt and inside the room', () => {
    expect(r.x1).toBeLessThanOrEqual(RUG.x - RUG.w / 2);
    const nx = Math.min(Math.max(TREE.x, r.x0), r.x1), nz = Math.min(Math.max(TREE.z, r.z0), r.z1);
    expect(Math.hypot(nx - TREE.x, nz - TREE.z)).toBeGreaterThan(TREE.r + 0.2);
    expect(r.x0).toBeGreaterThan(ROOM.x0); expect(r.z0).toBeGreaterThan(HEARTH_FRONT);
  });
});
