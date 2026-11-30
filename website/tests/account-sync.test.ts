import { describe, expect, it } from 'vitest';
import { planSync } from '../src/lib/account';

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
