// Saved designs, shared by the account's Saved tab (views/account.ts) and the Saved designs page (views/favourites.ts):
// one quiet information control saying where the list is kept, and a confirmed "Clear saved designs".
import { esc } from '../lib/dom';
import { favourites } from '../state';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { confirmDialog } from '../ui/confirm';
import { accountState } from './session';

export const plural = (n: number): string => `${n} saved design${n === 1 ? '' : 's'}`;

const signedIn = (): boolean => accountState().status === 'signed-in';

/** Where saved designs are kept, reflecting whether the visitor is signed in or saving on this device only. */
export function storageText(): string {
  if (signedIn()) return 'Saved to your account, so they appear wherever you sign in. A copy is kept in this browser.';
  if (!favourites.enabled()) return 'Saving on this device is switched off, so designs are kept for this visit only. You can switch it on in Settings.';
  if (accountState().status === 'off') return 'Kept in this browser, on this device only. Nothing is sent to us.';
  return 'Kept in this browser, on this device only. When you sign in, they are added to your account; nothing is lost.';
}

export function storageInfo(): string {
  return `<details class="info-tip" data-storage-info><summary aria-label="Where saved designs are kept">${ICON.info}</summary><p>${esc(storageText())}</p></details>`;
}

/** Clearing is confirmed first. Signed in, the removal also reaches the account (the normal sync sends it). */
export async function clearSaved(): Promise<void> {
  const n = favourites.list().length;
  if (!n) { notify('There are no saved designs to clear.'); return; }
  const where = signedIn() ? 'from this device and your account' : 'from this device';
  const yes = await confirmDialog({ title: 'Clear saved designs?', message: `Remove ${plural(n)} ${where}? This cannot be undone.`, confirm: 'Clear' });
  if (!yes) return;
  favourites.clear();
  notify(`Saved designs cleared ${where}.`);
}
