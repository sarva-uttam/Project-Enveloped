// The boundary between the account screens and whatever stores accounts. The screens only use this interface; the
// Supabase implementation (./supabase-backend.ts) is loaded on demand, so visitors who never sign in never download
// it. Accounts switch on only when both public values are configured:
//   VITE_SUPABASE_URL              the project address (public)
//   VITE_SUPABASE_PUBLISHABLE_KEY  the publishable ("anon") key, which is designed to be public: every access rule is
//                                  enforced by the database (supabase/migrations/), not by hiding this key.
// Server keys (service role / secret keys) are never read here and must never be given a VITE_ name.
import type { PhotoKind } from './model';

export interface AccountUser { id: string; email: string }

export interface AccountProfile {
  displayName: string;
  username: string | null;
  /** Where quotes and the guest link go; null means the sign-in email. */
  contactEmail: string | null;
  platform: string;
  language: string;
  notify: { progress: boolean; preview: boolean; hosting: boolean };
  /** Short-lived signed addresses of the private pictures, or null. */
  avatarUrl: string | null;
  coverUrl: string | null;
}

export type ProfilePatch = Partial<Omit<AccountProfile, 'avatarUrl' | 'coverUrl'>>;

/** Values shown to every visitor (owner settings). Never credentials. */
export interface PublicSettings {
  publicEmail: string | null;
  whatsappNumber: string | null;
  quickSurveyUrl: string | null;
  detailedSurveyUrl: string | null;
}

/** Owner access: the account is listed as the owner, and how far two-step sign-in has got in this session. */
export interface OwnerStatus { owner: boolean; twoStep: 'none' | 'enrolled' | 'verified' }

export type SessionChange = 'signed-in' | 'signed-out' | 'expired' | 'refreshed';

/** A refusal or failure with wording that can be shown to the customer. */
export class AccountError extends Error {
  readonly code: string;
  constructor(code: string, message: string) { super(message); this.code = code; }
}

export interface AccountBackend {
  /** Restores a saved session (refreshing it if needed). null when nobody is signed in. */
  restore(): Promise<AccountUser | null>;
  onChange(fn: (change: SessionChange, user: AccountUser | null) => void): () => void;
  /** Emails a 6-digit sign-in code (creating the account on first use). */
  requestCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<AccountUser>;
  signOut(): Promise<void>;

  loadProfile(): Promise<AccountProfile>;
  saveProfile(patch: ProfilePatch): Promise<AccountProfile>;

  listSaved(): Promise<string[]>;
  addSaved(slugs: readonly string[]): Promise<void>;
  removeSaved(slugs: readonly string[]): Promise<void>;

  /** Sends the editor's cropped JPEG to the validating server function. Returns the new signed address. */
  uploadPhoto(kind: PhotoKind, jpeg: Blob, signal?: AbortSignal): Promise<string>;
  removePhoto(kind: PhotoKind, signal?: AbortSignal): Promise<void>;

  ownerStatus(): Promise<OwnerStatus>;
  /** Starts authenticator-app enrolment: returns the QR code (SVG data address) and the secret for manual entry. */
  enrolTwoStep(): Promise<{ factorId: string; qr: string; secret: string }>;
  verifyTwoStep(code: string, factorId?: string): Promise<void>;
  loadPublicSettings(): Promise<PublicSettings>;
  savePublicSettings(s: PublicSettings): Promise<PublicSettings>;
}

export interface AccountConfig { url: string; key: string }

/** Reads the two public values; anything missing or malformed leaves accounts switched off. */
export function accountConfig(env: Partial<Record<string, string | undefined>>): AccountConfig | null {
  const rawUrl = env.VITE_SUPABASE_URL?.trim();
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!rawUrl || !key || key.length < 20) return null;
  try {
    const u = new URL(rawUrl);
    const local = u.hostname === '127.0.0.1' || u.hostname === 'localhost';
    if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) return null;
    return { url: u.origin, key };
  } catch {
    return null;
  }
}

/** Development server only: VITE_ACCOUNT_BACKEND=memory uses the in-memory stand-in (./memory-backend.ts) to check
 *  the screens without the local service. Production builds remove this branch entirely. */
const MEMORY = import.meta.env.DEV && import.meta.env.VITE_ACCOUNT_BACKEND === 'memory';

export const ACCOUNT_CONFIG: AccountConfig | null = MEMORY
  ? { url: 'http://127.0.0.1:0', key: 'development-memory-stand-in' }
  : accountConfig(import.meta.env as Partial<Record<string, string | undefined>>);

let pending: Promise<AccountBackend> | null = null;
/** Loads the Supabase implementation the first time it is needed. */
export function loadBackend(): Promise<AccountBackend> {
  if (!ACCOUNT_CONFIG) return Promise.reject(new AccountError('unconfigured', 'Signing in is not available yet.'));
  const cfg = ACCOUNT_CONFIG;
  if (import.meta.env.DEV && MEMORY) pending ??= import('./memory-backend').then((m) => m.createMemoryBackend());
  pending ??= import('./supabase-backend').then((m) => m.createSupabaseBackend(cfg));
  return pending;
}
