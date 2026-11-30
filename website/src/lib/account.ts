// Account status. No sign-in provider has been chosen or configured (an open owner decision, see
// docs/project/OPEN-DECISIONS.md), so accounts are reported as unavailable rather than imitated: no sign-in button,
// no stored identity. Replace `ACCOUNT` when a provider is approved and configured.

export interface AccountStatus {
  available: boolean;
  /** Plain-language reason shown to visitors. */
  reason: string;
}

export const ACCOUNT: AccountStatus = {
  available: false,
  reason: 'Signing in is not available yet. Customer accounts are planned for a later version of the website.',
};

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

