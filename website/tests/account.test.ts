import { describe, expect, it } from 'vitest';
import { ACCOUNT, mergeFavourites } from '../src/lib/account';

describe('account status', () => {
  it('reports accounts as unavailable until a provider is configured', () => {
    expect(ACCOUNT.available).toBe(false);
    expect(ACCOUNT.reason).toMatch(/not available yet/);
  });
});

describe('mergeFavourites', () => {
  it('keeps every account design and adds device-only designs after them', () => {
    expect(mergeFavourites(['a', 'b'], ['c', 'a', 'd'])).toEqual(['a', 'b', 'c', 'd']);
  });

  it('never loses device designs when the account list is empty', () => {
    expect(mergeFavourites([], ['x', 'y'])).toEqual(['x', 'y']);
  });

  it('removes duplicates and empty entries without changing the inputs', () => {
    const account = ['a', '', 'a'];
    const device = ['b', 'b'];
    expect(mergeFavourites(account, device)).toEqual(['a', 'b']);
    expect(account).toEqual(['a', '', 'a']);
    expect(device).toEqual(['b', 'b']);
  });
});

