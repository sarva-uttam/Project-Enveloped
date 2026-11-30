// Shared app state: the favourites store and the router instance (set at start-up).
import { TEMPLATES } from './content/catalogue';
import { browserStorage, createDeviceFavourites, type FavouritesStore } from './lib/favourites';
import type { Router } from './lib/router';

export const favourites: FavouritesStore = createDeviceFavourites(
  typeof window === 'undefined' ? null : browserStorage(),
  TEMPLATES.map((t) => t.slug),
);

let routerRef: Router | null = null;
export const setRouter = (r: Router): void => { routerRef = r; };
export const router = (): Router => {
  if (!routerRef) throw new Error('Router not started');
  return routerRef;
};

