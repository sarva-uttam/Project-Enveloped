import { TEMPLATES } from '../content/catalogue';
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { templateCard } from '../ui/card';
import { ICON } from '../ui/icons';
import { favourites } from '../state';

function body(): string {
  const saved = TEMPLATES.filter((t) => favourites.has(t.slug));
  const note = favourites.enabled()
    ? `${ICON.info}<span>Favourites are saved <strong>on this device only</strong>, in this browser. Accounts are not available yet, so they will not appear on your other devices. <a href="/cookies">Storage settings</a></span>`
    : `${ICON.info}<span>Saving on this device is switched off, so favourites last for this visit only. <a href="/cookies">Change this</a></span>`;
  if (!saved.length) {
    return `<p class="device-note">${note}</p>
    <div class="empty" data-reveal>
      <div class="empty__art empty__art--heart" aria-hidden="true">${ICON.heart}</div>
      <h2>No favourites yet</h2>
      <p>Tap the heart on any design to keep it here while you decide.</p>
      <div class="empty__actions"><a class="btn btn--primary" href="/templates">Browse templates</a></div>
    </div>`;
  }
  return `<p class="device-note">${note}</p>
    <div class="card-grid" data-stagger>${saved.map((t) => templateCard(t, true)).join('')}</div>`;
}

export function favouritesView(): View {
  return {
    title: 'Favourites',
    description: 'Designs you have saved on this device.',
    html: `<section class="page-head"><div class="container">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Favourites</span></nav>
      <h1>Favourites</h1>
    </div></section>
    <section class="section section--flush"><div class="container" data-fav-body>${body()}</div></section>`,
    mount(root) {
      const host = root.querySelector<HTMLElement>('[data-fav-body]')!;
      revealIn(host);
      // Removing a heart here updates the list (after the pop finishes).
      let t = 0;
      const off = favourites.subscribe(() => {
        clearTimeout(t);
        t = window.setTimeout(() => { host.innerHTML = body(); revealIn(host); }, 350);
      });
      return () => { off(); clearTimeout(t); };
    },
  };
}
