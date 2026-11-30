import { describe, expect, it } from 'vitest';
import { planSync, syncInputs } from '../src/lib/account';

describe('saved designs: device and account sync (planSync)', () => {
  it('first sign-in adds every device save to the account and loses nothing', () => {
    expect(planSync(['a', 'b'], ['c', 'a', 'd'], null)).toEqual({ add: ['c', 'd'], remove: [], result: ['a', 'b', 'c', 'd'] });
  });
  it('first sign-in with an empty account keeps the device order', () => {
    expect(planSync([], ['x', 'y'], null)).toEqual({ add: ['x', 'y'], remove: [], result: ['x', 'y'] });
  });
  it('never sends a duplicate, even when the device list repeats a design', () => {
    expect(planSync(['a'], ['a', 'b', 'b'], null).add).toEqual(['b']);
  });
  it('later visits send only what changed on this device since the last sync', () => {
    // Synced: a, b. Since then: b removed here, c saved here; another device added z.
    expect(planSync(['a', 'b', 'z'], ['a', 'c'], ['a', 'b'])).toEqual({ add: ['c'], remove: ['b'], result: ['a', 'z', 'c'] });
  });
  it('keeps designs added on another device that this device has never seen', () => {
    expect(planSync(['a', 'z'], ['a'], ['a'])).toEqual({ add: [], remove: [], result: ['a', 'z'] });
  });
  it('does not try to remove what another device already removed', () => {
    expect(planSync(['a'], ['a'], ['a', 'b'])).toEqual({ add: [], remove: [], result: ['a'] });
  });
});

describe('saved designs: what the device contributes (syncInputs)', () => {
  it('with saving switched off, an empty device list never removes account saves', () => {
    const input = syncInputs('u1', [], { user: 'u1', slugs: ['a', 'b'] }, false);
    expect(planSync(['a', 'b'], input.device, input.synced)).toEqual({ add: [], remove: [], result: ['a', 'b'] });
  });
  it('a design this version of the site does not know is never removed from the account', () => {
    // Account holds "retired"; the device could not keep it, so the snapshot (what the device holds) lacks it too.
    const input = syncInputs('u1', ['a'], { user: 'u1', slugs: ['a'] }, true);
    expect(planSync(['a', 'retired'], input.device, input.synced).remove).toEqual([]);
  });
  it('on a shared device, the previous person’s saves are not added to the next account', () => {
    const input = syncInputs('b', ['a1', 'a2', 'new'], { user: 'a', slugs: ['a1', 'a2'] }, true);
    expect(planSync([], input.device, input.synced)).toEqual({ add: ['new'], remove: [], result: ['new'] });
  });
  it('the same account on its own device uses its snapshot', () => {
    expect(syncInputs('u1', ['a'], { user: 'u1', slugs: ['a', 'b'] }, true)).toEqual({ device: ['a'], synced: ['a', 'b'] });
  });
});
