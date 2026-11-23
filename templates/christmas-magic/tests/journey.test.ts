import { describe, it, expect } from 'vitest';
import { Journey, phaseDuration } from '../src/scene/journey';
import { TIMING } from '../src/config/timing';

function runTo(j: Journey, phase: string): void {
  for (let i = 0; i < 2000 && j.phase !== phase; i++) {
    if (j.phase === 'intro' || j.phase === 'awaitPickup' || j.phase === 'awaitPlace') j.tap();
    else j.advance(0.05);
  }
  expect(j.phase).toBe(phase);
}

describe('journey state machine', () => {
  it('ignores taps outside interaction beats', () => {
    const j = new Journey();
    j.tap(); // start
    expect(j.phase).toBe('approach');
    expect(j.tap()).toEqual([]);
    j.advance(1);
    expect(j.tap()).toEqual([]);
    expect(j.counts.ignoredTaps).toBe(2);
  });

  it('repeated taps at the pickup beat cause exactly one pickup and one reveal', () => {
    const j = new Journey();
    runTo(j, 'awaitPickup');
    for (let i = 0; i < 10; i++) j.tap();
    expect(j.phase).toBe('reach');
    runTo(j, 'awaitPlace');
    for (let i = 0; i < 5; i++) j.tap();
    runTo(j, 'done');
    expect(j.counts.pickups).toBe(1);
    expect(j.counts.reveals).toBe(1);
    expect(j.counts.places).toBe(1);
    expect(j.counts.ignoredTaps).toBe(9 + 4);
  });

  it('transfers ownership at grip end and back at place end', () => {
    const j = new Journey();
    runTo(j, 'grip');
    expect(j.owner).toBe('table');
    const ev = j.advance(TIMING.grip + 0.001);
    expect(ev.map((e) => e.type)).toEqual(['attach', 'phase']);
    expect(j.owner).toBe('hands');
    runTo(j, 'place');
    const ev2 = j.advance(TIMING.place + 0.001);
    expect(ev2[0].type).toBe('detach');
    expect(j.owner).toBe('table');
  });

  it('a large time step crosses several phases with events in order and carries the remainder', () => {
    const j = new Journey();
    runTo(j, 'reach');
    const ev = j.advance(TIMING.reach + TIMING.grip + 0.25);
    expect(ev.filter((e) => e.type === 'phase').map((e) => (e as { phase: string }).phase)).toEqual(['grip', 'lift']);
    expect(j.t).toBeCloseTo(0.25, 6);
  });

  it('replay from any phase returns to the entrance with the prop on the table', () => {
    const j = new Journey();
    runTo(j, 'awaitPlace');
    expect(j.owner).toBe('hands');
    const ev = j.reset();
    expect(ev[0].type).toBe('detach');
    expect(j.phase).toBe('intro');
    expect(j.owner).toBe('table');
    expect(j.t).toBe(0);
  });

  it('does not advance on zero, negative or NaN time', () => {
    const j = new Journey();
    j.tap();
    j.advance(0); j.advance(-1); j.advance(Number.NaN);
    expect(j.t).toBe(0);
    expect(phaseDuration('approach')).toBe(TIMING.approach);
  });
});
