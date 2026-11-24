// /account has no sign-in to offer yet, so it opens the useful destination: saved designs and the data controls.
// Proper accounts can replace this view when an account system is configured (see lib/account.ts).
import type { View } from '../lib/router';
import { favouritesView } from './favourites';

export function accountView(): View {
  return favouritesView();
}
