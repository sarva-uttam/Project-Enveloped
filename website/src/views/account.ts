// Account and profile. Kept separate from Saved designs: an account is identity, settings and privacy; saved designs
// are favourite templates; browsing needs neither. No sign-in provider is configured yet (lib/account.ts), so this
// page says so plainly, shows what accounts will hold, and offers what works today. There is no sign-in control.
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { favourites } from '../state';

const ACCOUNT_TITLE = 'Signing in is not available yet';

const PLANNED = [
  ['Profile', 'Your name and how we can contact you, so enquiries do not start from scratch.'],
  ['Settings and privacy', 'Your contact preferences, and a way to see or delete what we hold.'],
  ['Saved designs everywhere', 'Designs you save would follow you to another phone or computer.'],
] as const;

function savedSummary(): string {
  const n = favourites.list().length;
  return n ? `${n} saved design${n > 1 ? 's' : ''} in this browser` : 'No saved designs in this browser yet';
}

export function accountView(): View {
  return {
    title: 'Account',
    description: 'Your Enveloped account: what is available today and what accounts will include.',
    html: `<section class="page-head"><div class="container container--narrow">
      <p class="eyebrow">Account</p>
      <h1>Your account</h1>
      <p class="lead">You can browse, save designs and enquire without an account.</p>
    </div></section>
    <section class="section section--flush"><div class="container container--narrow account">
      <div class="panel account__status" data-reveal>
        <span class="account__icon" aria-hidden="true">${ICON.user}</span>
        <div>
          <h2 class="h4">${ACCOUNT_TITLE}</h2>
          <p>Customer accounts are planned for a later version of the website. We will not ask you to create one until it works properly.</p>
        </div>
      </div>

      <h2 class="h3 account__heading" data-reveal>Available today</h2>
      <ul class="account__today" data-stagger>
        <li class="panel"><h3 class="h4">Saved designs</h3><p data-saved-summary>${savedSummary()}</p><a class="text-link" href="/favourites">Open saved designs ${ICON.arrowRight}</a></li>
        <li class="panel"><h3 class="h4">Your data on this device</h3><p>This website keeps only your saved designs, in this browser. Nothing is sent to us until you open the form or WhatsApp.</p><button type="button" class="btn btn--ghost btn--sm" data-clear-device>Clear saved designs</button></li>
        <li class="panel"><h3 class="h4">Privacy</h3><p>How we handle the details you send through Google Forms or WhatsApp.</p><a class="text-link" href="/privacy">Privacy information ${ICON.arrowRight}</a></li>
      </ul>

      <h2 class="h3 account__heading" data-reveal>Planned for accounts</h2>
      <ul class="account__planned" data-stagger>${PLANNED.map(([t, d]) => `<li><h3 class="h4">${t}</h3><p>${d}</p></li>`).join('')}</ul>
      <p class="small muted" data-reveal>When accounts arrive, designs saved on this device can be added to your account. Nothing you saved will be lost.</p>
    </div></section>`,
    mount(root) {
      revealIn(root);
      const summary = root.querySelector<HTMLElement>('[data-saved-summary]');
      const off = favourites.subscribe(() => { if (summary) summary.textContent = savedSummary(); });
      root.querySelector('[data-clear-device]')?.addEventListener('click', () => {
        if (!favourites.list().length) { notify('There are no saved designs on this device.'); return; }
        favourites.clear();
        notify('Saved designs cleared from this device.');
      });
      return off;
    },
  };
}

