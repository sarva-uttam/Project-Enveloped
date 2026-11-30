// The signed-in state shared by the account screens, and the saved-design sync.
//
// States: 'off' (accounts not configured: today's production), 'loading', 'signed-out', 'signed-in', 'expired'
// (a session that existed has ended or could not be refreshed), 'error' (the account service could not be reached;
// a retry is offered). Browsing and saving designs on this device work in every state.
//
// Saved designs: this device keeps its own list (lib/favourites.ts) whether or not anyone is signed in. While
// signed in, changes are sent to the account, and on sign-in or restore the two lists are brought together with
// planSync (lib/account.ts): nothing saved on the device is lost and duplicates are never stored. The device list is
// replaced only after the account has confirmed the write. Signing out leaves the device list as it is.
import { planSync, syncInputs, type SyncSnapshot } from '../lib/account';
import { favourites } from '../state';
import { ACCOUNT_CONFIG, AccountError, loadBackend, type AccountBackend, type AccountProfile, type AccountUser } from './backend';

export type AccountStatus = 'off' | 'loading' | 'signed-out' | 'signed-in' | 'expired' | 'error';
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface AccountState {
  status: AccountStatus;
  user: AccountUser | null;
  profile: AccountProfile | null;
  /** Customer wording for the 'error' state. */
  error: string | null;
  sync: SyncStatus;
}

const AUTH_KEY = 'enveloped.auth';
const SYNCED_KEY = 'enveloped.favourites.synced.v1';

function storedSession(): boolean {
  if (!ACCOUNT_CONFIG) return false;
  try { return !!localStorage.getItem(AUTH_KEY); } catch { return false; }
}

// Captured at module load: a stored session that then fails to restore means "your session ended", not "signed out".
const hadSessionBefore = storedSession();

let state: AccountState = { status: !ACCOUNT_CONFIG ? 'off' : hadSessionBefore ? 'loading' : 'signed-out', user: null, profile: null, error: null, sync: 'idle' };
const listeners = new Set<(s: AccountState) => void>();
let backend: AccountBackend | null = null;
let started: Promise<void> | null = null;
let applying = false;
let pushing: Promise<void> = Promise.resolve();

const set = (patch: Partial<AccountState>) => {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
};

export const accountState = (): AccountState => state;
export function subscribeAccount(fn: (s: AccountState) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Whether this browser holds a saved session (so the account should be restored at start-up). */
export const hasStoredSession = (): boolean => storedSession();

/** The loaded backend for screens that need it (sign-in, profile, owner settings). */
export async function accountBackend(): Promise<AccountBackend> {
  await startAccount();
  if (!backend) throw new AccountError('unconfigured', 'Signing in is not available yet.');
  return backend;
}

/** Starts the account layer once (loads the backend, restores any session). Safe to call repeatedly. */
export function startAccount(): Promise<void> {
  if (!ACCOUNT_CONFIG) return Promise.resolve();
  started ??= (async () => {
    set({ status: 'loading', error: null });
    try {
      backend = await loadBackend();
    } catch {
      started = null;
      set({ status: 'error', error: 'The account service could not be loaded. Check your connection and try again.' });
      return;
    }
    backend.onChange((change, user) => {
      if (change === 'expired') set({ status: 'expired', user: null, profile: null, sync: 'idle' });
      else if (change === 'signed-out') set({ status: 'signed-out', user: null, profile: null, sync: 'idle' });
      else if (change === 'signed-in' && user && state.user?.id !== user.id) void enter(user);
    });
    favourites.subscribe(onDeviceChange);
    await restore();
  })();
  return started;
}

async function restore(): Promise<void> {
  if (!backend) return;
  set({ status: 'loading', error: null });
  try {
    const user = await backend.restore();
    if (user) await enter(user);
    else set({ status: hadSessionBefore ? 'expired' : 'signed-out', user: null, profile: null });
  } catch (e) {
    const err = e instanceof AccountError ? e : new AccountError('unknown', 'Your account could not be loaded.');
    if (err.code === 'session') set({ status: 'expired', user: null, profile: null });
    else set({ status: 'error', error: err.message });
  }
}

/** Try again after an error. */
export function retryAccount(): Promise<void> {
  if (!backend) { started = null; return startAccount(); }
  return restore();
}

/** Called after a successful sign-in, or when a session is restored. */
async function enter(user: AccountUser): Promise<void> {
  if (!backend) return;
  set({ status: 'loading', user, error: null });
  try {
    const profile = await backend.loadProfile();
    set({ status: 'signed-in', user, profile });
  } catch (e) {
    const err = e instanceof AccountError ? e : new AccountError('unknown', 'Your profile could not be loaded.');
    if (err.code === 'session') { set({ status: 'expired', user: null, profile: null }); return; }
    set({ status: 'error', error: err.message });
    return;
  }
  await syncSaved();
}

export async function signInWithCode(email: string, code: string): Promise<void> {
  const b = await accountBackend();
  const user = await b.verifyCode(email, code);
  await enter(user);
}

export async function signOutAccount(): Promise<void> {
  const b = await accountBackend();
  await pushing.catch(() => { /* a failed push is retried at the next sign-in */ });
  await b.signOut();
  set({ status: 'signed-out', user: null, profile: null, sync: 'idle' });
}

export function setProfile(profile: AccountProfile): void {
  if (state.status === 'signed-in') set({ profile });
}

// ── Saved designs ─────────────────────────────────────────────────────────────────────────────────────────────
function readSnapshot(): SyncSnapshot | null {
  try {
    const v = JSON.parse(localStorage.getItem(SYNCED_KEY) ?? 'null') as { user?: unknown; slugs?: unknown } | null;
    return v && typeof v.user === 'string' && Array.isArray(v.slugs) ? { user: v.user, slugs: v.slugs.filter((s): s is string => typeof s === 'string') } : null;
  } catch { return null; }
}
function readSynced(userId: string): string[] | null {
  const snap = readSnapshot();
  return snap && snap.user === userId ? snap.slugs : null;
}
function writeSynced(userId: string, slugs: string[]): void {
  try { localStorage.setItem(SYNCED_KEY, JSON.stringify({ user: userId, slugs })); } catch { /* storage blocked: next visit merges again, still without losses */ }
}

/** Brings the device list and the account list together (see planSync). */
export async function syncSaved(): Promise<void> {
  const b = backend, user = state.user;
  if (!b || !user || state.status !== 'signed-in') return;
  set({ sync: 'syncing' });
  try {
    const account = await b.listSaved();
    const input = syncInputs(user.id, favourites.list(), readSnapshot(), favourites.enabled());
    const plan = planSync(account, input.device, input.synced);
    await b.addSaved(plan.add);
    await b.removeSaved(plan.remove);
    // Only now, with the account confirmed, does the device take the combined list. The snapshot records what the
    // device actually holds (designs unknown to this version of the site are left alone in the account).
    applying = true;
    try { favourites.replaceAll(plan.result); } finally { applying = false; }
    writeSynced(user.id, favourites.list());
    set({ sync: 'synced' });
  } catch {
    set({ sync: 'error' });
  }
}

/** A heart tapped while signed in: send just that change; on failure the next sync catches up. */
function onDeviceChange(): void {
  if (applying || state.status !== 'signed-in' || !backend || !state.user) return;
  const b = backend, userId = state.user.id;
  const synced = readSynced(userId) ?? [];
  const now = favourites.list();
  const add = now.filter((s) => !synced.includes(s));
  const remove = synced.filter((s) => !now.includes(s));
  if (!add.length && !remove.length) return;
  set({ sync: 'syncing' });
  pushing = pushing.catch(() => undefined).then(async () => {
    try {
      await b.addSaved(add);
      await b.removeSaved(remove);
      writeSynced(userId, now);
      set({ sync: 'synced' });
    } catch {
      set({ sync: 'error' });
    }
  });
}
