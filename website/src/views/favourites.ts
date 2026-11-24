// Saved designs: the useful destination for anything account-like. Saving is honest about where it lives (this
// browser). When a real account system is configured later (lib/account.ts), sign-in can be offered here.
import { TEMPLATES } from '../content/catalogue';
import { ACCOUNT } from '../lib/account';
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { templateCard } from '../ui/card';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { favourites } from '../state';

function list(): string {
  const saved = TEMPLATES.filter((t) => favourites.has(t.slug));
  if (!saved.length) {
    return `<div class="empty" data-reveal>
      <div class="empty__art empty__art--heart" aria-hidden="true">${ICON.heart}</div>
      <h2>Nothing saved yet</h2>
      <p>Tap the heart on any design to keep it here while you decide.</p>
      <div class="empty__actions"><a class="btn btn--primary" href="/templates">Browse templates</a></div>
    </div>`;
  }
  return `<div class="card-grid" data-stagger>${saved.map((t) => templateCard(t, true)).join('')}</div>`;
}

function deviceNote(): string {
  return favourites.enabled()
    ? 'Saved in this browser, on this device.'
    : 'Saving on this device is switched off, so designs are kept for this visit only.';
}

export function favouritesView(): View {
  return {
    title: 'Saved designs',
    description: 'Designs you have saved in this browser.',
    html: `<section class="page-head page-head--saved"><div class="container">
      <h1>Saved <em>designs</em></h1>
      <p class="saved-note" data-device-note>${ICON.heart}<span>${deviceNote()}</span></p>
    </div></section>
    <section class="section section--flush"><div class="container" data-fav-body>${list()}</div></section>
    <section class="section section--compact section--tight-top" id="your-data" aria-labelledby="data-title"><div class="container">
      <div class="data-panel" data-reveal>
        <div>
          <h2 id="data-title" class="h4">Your data on this device</h2>
          <p>No sign-in is needed${ACCOUNT.available ? '' : ', and we hold no account for you'}. The only thing this website keeps is your list of saved designs, in this browser. Details you send through Google Forms or WhatsApp are covered by our <a href="/privacy">privacy information</a>.</p>
        </div>
        <div class="data-panel__actions">
          <button type="button" class="btn btn--ghost btn--sm" data-clear-device>Clear saved designs</button>
          <a class="text-link" href="/cookies">Storage settings ${ICON.arrowRight}</a>
        </div>
      </div>
    </div></section>`,
    mount(root) {
      const host = root.querySelector<HTMLElement>('[data-fav-body]')!;
      revealIn(host);
      root.querySelector('[data-clear-device]')?.addEventListener('click', () => {
        if (!favourites.list().length) { notify('There are no saved designs on this device.'); return; }
        favourites.clear();
        notify('Saved designs cleared from this device.');
      });
      // Removing a heart here updates the list after the pop finishes.
      let t = 0;
      const off = favourites.subscribe(() => {
        clearTimeout(t);
        t = window.setTimeout(() => { host.innerHTML = list(); revealIn(host); }, 350);
      });
      return () => { off(); clearTimeout(t); };
    },
  };
}
