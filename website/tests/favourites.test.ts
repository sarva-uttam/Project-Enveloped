import { describe, expect, it } from 'vitest';
import { createDeviceFavourites, FAVOURITES_KEY, type KeyValueStorage } from '../src/lib/favourites';

function memory(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

describe('device favourites', () => {
  it('saves, removes and persists favourites on the device', () => {
    const s = memory();
    const f = createDeviceFavourites(s, ['a', 'b']);
    expect(f.location).toBe('device');
    expect(f.toggle('a')).toBe(true);
    expect(createDeviceFavourites(s, ['a', 'b']).list()).toEqual(['a']);
    expect(f.toggle('a')).toBe(false);
    expect(f.list()).toEqual([]);
  });

  it('ignores unknown slugs and corrupted storage', () => {
    const s = memory();
    s.setItem(FAVOURITES_KEY, '{not json');
    const f = createDeviceFavourites(s, ['a']);
    expect(f.list()).toEqual([]);
    expect(f.toggle('zzz')).toBe(false);
    s.setItem(FAVOURITES_KEY, JSON.stringify(['a', 'gone', 3]));
    expect(createDeviceFavourites(s, ['a']).list()).toEqual(['a']);
  });

  it('stops writing to the device when saving is switched off, and clears on request', () => {
    const s = memory();
    const f = createDeviceFavourites(s, ['a', 'b']);
    f.toggle('a');
    f.setEnabled(false);
    expect(s.data.has(FAVOURITES_KEY)).toBe(false);
    f.toggle('b');
    expect(s.data.has(FAVOURITES_KEY)).toBe(false);
    expect(f.list()).toEqual(['a', 'b']);
    f.clear();
    expect(f.list()).toEqual([]);
  });

  it('works without storage (blocked or private mode)', () => {
    const f = createDeviceFavourites(null, ['a']);
    expect(f.toggle('a')).toBe(true);
    expect(f.has('a')).toBe(true);
  });
});

