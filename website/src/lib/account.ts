// Account status. Accounts are available only when the account service's public address and publishable key are
// configured (account/backend.ts). Without them (the production build today: no provider is approved yet) accounts
// are reported as unavailable rather than imitated: no sign-in button, no stored identity.
import { ACCOUNT_CONFIG } from '../account/backend';

export interface AccountStatus {
  available: boolean;
  /** Plain-language reason shown to visitors. */
  reason: string;
}

export const ACCOUNT: AccountStatus = ACCOUNT_CONFIG
  ? { available: true, reason: '' }
  : { available: false, reason: 'Signing in is not available yet. Customer accounts are planned for a later version of the website.' };

/**
 * The agreed rule for when accounts arrive: designs saved anonymously on a device are added to the signed-in
 * account's list, never replacing it and never dropping anything. Account order comes first, then device-only
 * designs in the order they were saved; duplicates appear once. The caller keeps the device copy until the account
 * copy has been confirmed as stored, and only ever merges into the account that just signed in on this device.
 */
export function mergeFavourites(account: readonly string[], device: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const slug of [...account, ...device]) {
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
  }
  return out;
}


export interface SyncPlan {
  /** Designs to add to the account (never already there). */
  add: string[];
  /** Designs to remove from the account (removed on this device since the last sync). */
  remove: string[];
  /** The list this device and the account hold once the plan is applied. */
  result: string[];
}

/**
 * Plans how this device's saved designs and the account's list come together.
 * - First sign-in on this device for this account (`synced` is null): every device save is added to the account,
 *   nothing is removed, account order first (mergeFavourites). Nothing saved on the device is lost.
 * - Later visits: `synced` is the account list as this device last confirmed it. Designs saved on the device since
 *   then are added; designs the customer removed on this device since then are removed from the account; changes
 *   made on other devices (present in `account`, unknown to `synced`) are kept.
 * Duplicates never arise: the database stores each (account, design) pair once.
 */
export function planSync(account: readonly string[], device: readonly string[], synced: readonly string[] | null): SyncPlan {
  const onAccount = new Set(account);
  if (synced === null) {
    return { add: [...new Set(device)].filter((s) => s && !onAccount.has(s)), remove: [], result: mergeFavourites(account, device) };
  }
  const before = new Set(synced);
  const now = new Set(device);
  const localAdds = device.filter((s) => s && !before.has(s));
  const remove = [...before].filter((s) => !now.has(s) && onAccount.has(s));
  const removed = new Set(remove);
  const add = [...new Set(localAdds)].filter((s) => !onAccount.has(s));
  return { add, remove, result: mergeFavourites(account.filter((s) => !removed.has(s)), localAdds) };
}
