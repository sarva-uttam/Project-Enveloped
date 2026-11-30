// Saved designs (the header heart). Mobile first and quiet: the heading carries one information control that says
// where the list is kept (account or this device, account/saved-info.ts); cards show artwork, heart, name and one
// availability label; clearing is a secondary, confirmed action at the end.
import { TEMPLATES } from '../content/catalogue';
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { templateCard } from '../ui/card';
import { ICON } from '../ui/icons';
import { favourites } from '../state';
import { clearSaved, storageInfo } from '../account/saved-info';

function list(): string {
  const saved = TEMPLATES.filter((t) => favourites.has(t.slug));
  if (!saved.length) {
    return `<div class="studio-empty-compact" data-reveal>
      <div class="studio-empty-compact__art studio-empty-compact__art--heart" aria-hidden="true">${ICON.heart}</div>
      <h2 class="h4">Nothing saved yet</h2>
      <p>Tap the heart on any design to keep it here.</p>
      <a class="btn btn--primary" href="/templates">Browse templates</a>
    </div>`;
  }
  return `<div class="card-grid" data-stagger>${saved.map((t) => templateCard(t, true, undefined, { compact: true })).join('')}</div>`;
}

const tools = (): string => favourites.list().length
  ? `<div class="saved-tools"><button type="button" class="btn btn--ghost btn--sm" data-clear-device>Clear saved designs</button></div>`
  : '';

export function favouritesView(): View {
  return {
    title: 'Saved designs',
    description: 'Designs you have saved.',
    html: `<section class="page-head page-head--saved"><div class="container">
      <div class="page-head__row"><h1>Saved designs</h1>${storageInfo()}</div>
    </div></section>
    <section class="section section--flush"><div class="container"><div data-fav-body>${list()}</div><div data-fav-tools>${tools()}</div></div></section>`,
    mount(root) {
      const host = root.querySelector<HTMLElement>('[data-fav-body]')!;
      const toolHost = root.querySelector<HTMLElement>('[data-fav-tools]')!;
      revealIn(host);
      root.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-clear-device]')) void clearSaved(); });
      // Removing a heart here updates the list after the pop finishes.
      let t = 0;
      const off = favourites.subscribe(() => {
        clearTimeout(t);
        t = window.setTimeout(() => { host.innerHTML = list(); toolHost.innerHTML = tools(); revealIn(host); }, 350);
      });
      return () => { off(); clearTimeout(t); };
    },
  };
}
