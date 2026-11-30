// Favourites. In this version there is no account provider, so favourites live in this browser's local storage and
// the interface says "saved on this device only". The store interface lets an account-backed store replace it later.

export interface FavouritesStore {
  /** Where favourites are kept, so the interface can describe it truthfully. */
  readonly location: 'device' | 'account';
  list(): string[];
  has(slug: string): boolean;
  /** Returns the new state (true = saved). */
  toggle(slug: string): boolean;
  clear(): void;
  /** Replaces the whole list (used when the account's list is brought onto this device). Unknown designs are skipped. */
  replaceAll(slugs: readonly string[]): void;
  /** Whether saving on this device is switched on (cookie/storage preference). */
  enabled(): boolean;
  setEnabled(on: boolean): void;
  subscribe(fn: () => void): () => void;
}

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const FAVOURITES_KEY = 'enveloped.favourites.v1';
export const FAVOURITES_OFF_KEY = 'enveloped.favourites.off';

/** In-memory fallback when storage is unavailable (private mode, blocked storage). */
function memoryStorage(): KeyValueStorage {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

export function createDeviceFavourites(storage: KeyValueStorage | null, knownSlugs: readonly string[]): FavouritesStore {
  const store = storage ?? memoryStorage();
  const listeners = new Set<() => void>();
  const known = new Set(knownSlugs);
  const emit = () => listeners.forEach((fn) => fn());

  const read = (): string[] => {
    try {
      const parsed: unknown = JSON.parse(store.getItem(FAVOURITES_KEY) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string' && known.has(s)) : [];
    } catch {
      return [];
    }
  };
  const write = (slugs: string[]) => {
    try { store.setItem(FAVOURITES_KEY, JSON.stringify(slugs)); } catch { /* storage full or blocked: keep UI state only */ }
  };
  let memory = read();
  const enabled = () => store.getItem(FAVOURITES_OFF_KEY) !== '1';

  return {
    location: 'device',
    list: () => [...memory],
    has: (slug) => memory.includes(slug),
    toggle(slug) {
      if (!known.has(slug)) return false;
      const saved = !memory.includes(slug);
      memory = saved ? [...memory, slug] : memory.filter((s) => s !== slug);
      if (enabled()) write(memory);
      emit();
      return saved;
    },
    clear() {
      memory = [];
      try { store.removeItem(FAVOURITES_KEY); } catch { /* ignore */ }
      emit();
    },
    replaceAll(slugs) {
      const next = [...new Set(slugs)].filter((s) => known.has(s));
      if (next.length === memory.length && next.every((s, i) => s === memory[i])) return;
      memory = next;
      if (enabled()) write(memory);
      emit();
    },
    enabled,
    setEnabled(on) {
      try {
        if (on) { store.removeItem(FAVOURITES_OFF_KEY); write(memory); }
        else { store.setItem(FAVOURITES_OFF_KEY, '1'); store.removeItem(FAVOURITES_KEY); }
      } catch { /* ignore */ }
      emit();
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

export function browserStorage(): KeyValueStorage | null {
  try {
    const s = window.localStorage;
    const probe = '__enveloped_probe__';
    s.setItem(probe, '1'); s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

