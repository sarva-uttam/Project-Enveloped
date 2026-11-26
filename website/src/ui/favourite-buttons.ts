// Delegated favourite toggling for any [data-fav] button. Messages state plainly that favourites are kept on this
// device only, because no account provider exists yet.
import { findTemplate } from '../content/catalogue';
import { flyTo, popHeart } from '../lib/motion';
import { favourites } from '../state';
import { notify } from './notice';

let explained = false;

export function initFavouriteButtons(): void {
  document.addEventListener('click', (e) => {
    const btn = (e.target as Element | null)?.closest?.<HTMLButtonElement>('button[data-fav]');
    if (!btn) return;
    e.preventDefault();
    const slug = btn.dataset.fav!;
    const t = findTemplate(slug);
    if (!t) return;
    const saved = favourites.toggle(slug);
    if (saved) {
      popHeart(btn);
      flyTo(btn, document.querySelector('[data-saved-target]'), 'heart');
    }
    const where = favourites.enabled() ? 'on this device' : 'for this visit only';
    if (saved && !explained) {
      explained = true;
      notify(`Saved ${t.name} ${where}.`, { link: { href: '/favourites', label: 'Saved designs' } });
    } else {
      notify(saved ? `Saved ${t.name}.` : `Removed ${t.name}.`);
    }
  });

  favourites.subscribe(syncFavouriteButtons);
}

export function syncFavouriteButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('button[data-fav]').forEach((b) => {
    const t = findTemplate(b.dataset.fav!);
    if (!t) return;
    const saved = favourites.has(t.slug);
    b.classList.toggle('is-saved', saved);
    b.setAttribute('aria-pressed', String(saved));
    b.setAttribute('aria-label', saved ? `Remove ${t.name} from saved designs` : `Save ${t.name}`);
    const text = b.querySelector('[data-fav-text]');
    if (text) text.textContent = saved ? 'Saved' : 'Save';
  });
}

