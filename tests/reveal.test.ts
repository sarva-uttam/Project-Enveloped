// Invitation reveal components (Stage 2): room-arrival look-around, palm-supported carry path, card reveal
// and the structured invitation content, checked without rendering.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ArrivalCamera, arrivalTimeline } from '../src/scene/arrival';
import { CHRISTMAS_ARRIVAL, CHRISTMAS_HOLD, CHRISTMAS_REVEAL, CHRISTMAS_JOURNEY, christmasStaging, arrivalVariant } from '../src/christmas/journey';
import { palmTransfer } from '../src/props/palm-hold';
import { revealState, readingPose, flightEase } from '../src/props/reveal';
import { SAMPLE_CONTENT, LONG_SAMPLE_CONTENT, ALL_READER_SECTIONS, visibleSections, contentText, cardText } from '../src/config/invitation-content';
import { PROP } from '../src/scene/plan';
import type { Phase } from '../src/scene/journey';

const yawOf = (pos: THREE.Vector3, look: THREE.Vector3): number => Math.atan2(look.x - pos.x, -(look.z - pos.z));

describe('room-arrival look-around', () => {
  const cam = new ArrivalCamera(CHRISTMAS_ARRIVAL);
  it('is continuous in position and gaze across every segment join, and every join is at rest', () => {
    const dt = 1 / 240;
    let prev = cam.at(0, false), prevPos = prev.pos.clone(), prevLook = prev.look.clone();
    let maxStep = 0, maxLookStep = 0;
    for (let t = dt; t <= cam.total; t += dt) {
      const p = cam.at(t, false);
      maxStep = Math.max(maxStep, p.pos.distanceTo(prevPos));
      maxLookStep = Math.max(maxLookStep, p.look.distanceTo(prevLook));
      prevPos = p.pos.clone(); prevLook = p.look.clone();
    }
    expect(maxStep / dt).toBeLessThan(1.2); // m/s: a walk, never a cut
    expect(maxLookStep / dt).toBeLessThan(2.5); // the gaze target never jumps
    for (const seg of arrivalTimeline(CHRISTMAS_ARRIVAL).slice(1)) {
      // speed near each join is close to zero (both sides ease)
      const a = cam.at(seg.t0 - 0.02, false), b = cam.at(seg.t0 + 0.02, false);
      expect(a.pos.distanceTo(b.pos) / 0.04).toBeLessThan(0.05);
      expect(a.look.distanceTo(b.look) / 0.04).toBeLessThan(0.12);
    }
  });
  it('the look-around is a modest sweep from one place: no full spin, no reversal, little head travel', () => {
    const seg = arrivalTimeline(CHRISTMAS_ARRIVAL).find((s) => s.kind === 'look')!;
    let prevYaw: number | null = null, total = 0, sign = 0, reversals = 0;
    const start = cam.at(seg.t0, false).pos.clone();
    let maxTravel = 0;
    for (let t = seg.t0; t <= seg.t1; t += 0.02) {
      const p = cam.at(t, false), y = yawOf(p.pos, p.look);
      maxTravel = Math.max(maxTravel, p.pos.distanceTo(start));
      if (prevYaw !== null) {
        const d = y - prevYaw;
        total += Math.abs(d);
        const sg = Math.sign(d);
        if (Math.abs(d) > 1e-4) { if (sign && sg !== sign) reversals++; sign = sg; }
      }
      prevYaw = y;
    }
    expect(THREE.MathUtils.radToDeg(total)).toBeGreaterThan(30);
    expect(THREE.MathUtils.radToDeg(total)).toBeLessThan(100);
    expect(reversals).toBe(0);
    expect(maxTravel).toBeLessThan(0.1);
  });
  it('phase durations come from the preset; the walk ends exactly at the console lean', () => {
    const a = CHRISTMAS_ARRIVAL.segments.filter((s) => s.phase === 'arrive').reduce((x, s) => x + s.dur, 0);
    expect(CHRISTMAS_JOURNEY.durations.arrive).toBeCloseTo(a, 9);
    const end = cam.at(cam.total, false);
    expect(end.pos.toArray().map((x) => +x.toFixed(6))).toEqual([...CHRISTMAS_JOURNEY.stops.lean.pos].map((x) => +x.toFixed(6)));
  });
  it('variants: a shorter look-around, or none, still end at the console', () => {
    for (const v of ['short', '0']) {
      const p = arrivalVariant(v), c = new ArrivalCamera(p);
      expect(c.total).toBeLessThan(cam.total);
      expect(c.at(c.total, false).pos.distanceTo(new THREE.Vector3(...CHRISTMAS_JOURNEY.stops.lean.pos))).toBeLessThan(1e-6);
    }
    expect(arrivalVariant('0').segments.some((s) => s.kind === 'look')).toBe(false);
  });
  it('reduced motion: held shots joined by fades, no travel within a shot', () => {
    const T = cam.total, n = CHRISTMAS_ARRIVAL.reduced.shots.length;
    const a = cam.at(0.1, true), b = cam.at(T / n - 0.5, true);
    expect(a.pos.equals(b.pos)).toBe(true);
    expect(cam.at(T / n, true).fade).toBeCloseTo(1, 6);
  });
});

describe('palm-supported carry', () => {
  const st = christmasStaging(), carry = st.carrier!;
  const at = (ph: Phase, k: number) => carry(ph, k, 0, 0);
  it('the carry path is continuous at every phase change and ends exactly on the support', () => {
    const pairs: [Phase, Phase][] = [['lift', 'reveal'], ['reveal', 'awaitPlace'], ['awaitPlace', 'carry'], ['carry', 'place']];
    for (const [a, b] of pairs) {
      const x = at(a, 1), y = at(b, 0);
      expect(x.pos.distanceTo(y.pos)).toBeLessThan(1e-6);
      expect(x.q.angleTo(y.q)).toBeLessThan(1e-6);
    }
    expect(at('lift', 0).pos.distanceTo(st.rest.pos)).toBeLessThan(1e-9);
    expect(at('place', 1).pos.distanceTo(st.place.pos)).toBeLessThan(1e-9);
  });
  it('lifts clear of the console before travelling toward the viewer, and is drawn toward the viewer', () => {
    const r = st.rest.pos, early = at('lift', 0.2).pos;
    expect(early.y - r.y).toBeGreaterThan(0.012);
    expect(Math.abs(early.z - r.z)).toBeLessThan(early.y - r.y);
    expect(st.hold.pos.z - r.z).toBeGreaterThan(0.12); // toward the viewer (+z)
  });
  it('tilt stays gentle: never more than 25 degrees from upright while held', () => {
    let max = 0;
    for (const ph of ['lift', 'reveal', 'awaitPlace', 'carry', 'place'] as Phase[]) for (let k = 0; k <= 1; k += 0.05) {
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(at(ph, k).q);
      max = Math.max(max, THREE.MathUtils.radToDeg(up.angleTo(new THREE.Vector3(0, 1, 0))));
    }
    expect(max).toBeLessThan(25);
  });
  it('hands roll to the support grip during the lift and back before setting down', () => {
    expect(palmTransfer(CHRISTMAS_HOLD, 'grip', 1)).toBe(0);
    expect(palmTransfer(CHRISTMAS_HOLD, 'lift', CHRISTMAS_HOLD.transfer.lift[0])).toBe(0);
    expect(palmTransfer(CHRISTMAS_HOLD, 'lift', 1)).toBe(1);
    expect(palmTransfer(CHRISTMAS_HOLD, 'awaitPlace', 0)).toBe(1);
    expect(palmTransfer(CHRISTMAS_HOLD, 'place', 1)).toBe(0);
    expect(palmTransfer(CHRISTMAS_HOLD, 'release', 0.5)).toBe(0);
  });
});

describe('card reveal', () => {
  const P = CHRISTMAS_REVEAL;
  it('opens, rises, makes exactly one turn, settles, hands over and unfolds; reading is fully open', () => {
    const end = revealState(P, 'reveal', 1, false);
    expect(end).toMatchObject({ lid: 1, flight: 1, panel: 1, unfold: 1, card3d: false });
    expect(end.turn).toBeCloseTo(2 * Math.PI * P.turns, 9);
    expect(revealState(P, 'awaitPlace', 0, false)).toMatchObject({ panel: 1, unfold: 1, card3d: false });
    // the turn is over before the flight ends (the card arrives face-on and only decelerates)
    const late = revealState(P, 'reveal', P.open.flight[1] - 0.08, false);
    expect(late.turn).toBeCloseTo(2 * Math.PI, 3);
    // monotonic flight and panel; the HTML panel only appears once the flight has settled
    let prev = revealState(P, 'reveal', 0, false);
    for (let k = 0.01; k <= 1.0001; k += 0.01) {
      const s = revealState(P, 'reveal', k, false);
      expect(s.flight).toBeGreaterThanOrEqual(prev.flight - 1e-12);
      expect(s.panel).toBeGreaterThanOrEqual(prev.panel - 1e-12);
      if (s.panel > 0) expect(s.flight).toBeGreaterThan(0.995);
      prev = s;
    }
  });
  it('decelerates smoothly into the reading view (zero speed at both ends of the flight)', () => {
    expect((flightEase(1e-4) - flightEase(0)) / 1e-4).toBeLessThan(0.01);
    expect((flightEase(1) - flightEase(1 - 1e-4)) / 1e-4).toBeLessThan(0.01);
  });
  it('close reverses without the flourish and ends with the card in the box and the lid shut', () => {
    for (let k = 0; k <= 1; k += 0.05) expect(revealState(P, 'carry', k, false).turn).toBe(0);
    expect(revealState(P, 'carry', 1, false)).toMatchObject({ lid: 0, lift: 0, flight: 0, panel: 0 });
    expect(revealState(P, 'carry', 0, false)).toMatchObject({ panel: 1, unfold: 1 });
  });
  it('reduced motion reaches the same readable view without flight or turn', () => {
    for (let k = 0; k <= 1; k += 0.05) { const s = revealState(P, 'reveal', k, true); expect(s.flight).toBe(0); expect(s.turn).toBe(0); }
    expect(revealState(P, 'reveal', 1, true)).toMatchObject({ panel: 1, unfold: 1, card3d: false });
  });
  it('the reading pose puts the card face exactly over the requested screen rectangle, facing the camera', () => {
    const cam = new THREE.PerspectiveCamera(76.5, 384 / 832, 0.02, 40);
    cam.position.set(0.3, 1.2, 0.5); cam.lookAt(0, 0.8, -0.5); cam.updateMatrixWorld();
    const rect = { cx: 0, cy: 0.05, w: 1.82, h: 1.82 * (384 / 832) / (PROP.card.w / PROP.card.h) };
    const out = readingPose(cam, rect, PROP.card, { pos: new THREE.Vector3(), q: new THREE.Quaternion() });
    // card corners in the group frame: x across, -z up from the bottom edge
    const m = new THREE.Matrix4().compose(out.pos, out.q, new THREE.Vector3(1, 1, 1));
    const corner = (x: number, z: number) => new THREE.Vector3(x, 0, z).applyMatrix4(m).project(cam);
    const bl = corner(-PROP.card.w / 2, 0), tr = corner(PROP.card.w / 2, -PROP.card.h);
    expect(bl.x).toBeCloseTo(rect.cx - rect.w / 2, 4); expect(tr.x).toBeCloseTo(rect.cx + rect.w / 2, 4);
    expect(bl.y).toBeCloseTo(rect.cy - rect.h / 2, 4); expect(tr.y).toBeCloseTo(rect.cy + rect.h / 2, 4);
    const n = new THREE.Vector3(0, 1, 0).applyQuaternion(out.q), toCam = cam.position.clone().sub(out.pos).normalize();
    expect(n.dot(toCam)).toBeGreaterThan(0.95);
  });
});

describe('invitation content', () => {
  it('optional sections stay optional: absent fields are not shown', () => {
    const c = { ...SAMPLE_CONTENT, family: undefined, dressCode: undefined };
    const v = visibleSections(c, ALL_READER_SECTIONS);
    expect(v).not.toContain('family');
    expect(v).not.toContain('dressCode');
    expect(v).toContain('when');
    expect(visibleSections(SAMPLE_CONTENT, ['when', 'rsvp'])).toEqual(['when', 'rsvp']);
  });
  it('sample content is labelled and uses placeholders; RSVP says nothing is collected', () => {
    expect(SAMPLE_CONTENT.sampleLabel).toMatch(/sample/i);
    for (const k of ['hosts', 'family', 'invitees', 'venue', 'address'] as const) expect(SAMPLE_CONTENT[k]).toMatch(/^\[.*\]$/);
    expect(SAMPLE_CONTENT.rsvp!.note).toMatch(/not collected/);
  });
  it('the full text and the card text come from the same data', () => {
    const t = contentText(LONG_SAMPLE_CONTENT, ALL_READER_SECTIONS);
    expect(t).toContain(LONG_SAMPLE_CONTENT.address);
    expect(t).toContain(LONG_SAMPLE_CONTENT.message!);
    expect(cardText(SAMPLE_CONTENT).hosts).toBe(SAMPLE_CONTENT.hosts);
  });
});
