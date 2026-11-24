import { ACCOUNT } from '../lib/account';
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { favourites } from '../state';

export function accountView(): View {
  return {
    title: 'Account',
    description: 'Account, favourites and privacy on the Enveloped website.',
    html: `<section class="page-head"><div class="container">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Account</span></nav>
      <h1>Account</h1>
    </div></section>
    <section class="section section--flush"><div class="container container--narrow stack">
      <div class="panel" data-reveal>
        <div class="panel__head">${ICON.user}<h2 class="h3">Signing in is not available yet</h2></div>
        <p>${ACCOUNT.reason} You do not need an account to browse designs or send us an enquiry.</p>
        <p class="muted">When accounts arrive, signing in will let you keep favourites across your devices.</p>
        <button type="button" class="btn btn--ghost" disabled aria-describedby="signin-note">Sign in</button>
        <p id="signin-note" class="small muted">Unavailable in this version.</p>
      </div>
      <div class="panel" data-reveal>
        <div class="panel__head">${ICON.heart}<h2 class="h3">Favourites on this device</h2></div>
        <p data-fav-summary></p>
        <a class="btn btn--primary" href="/favourites">View favourites</a>
      </div>
      <div class="panel" data-reveal>
        <div class="panel__head">${ICON.lock}<h2 class="h3">Privacy and your data</h2></div>
        <p>We do not hold an account for you, and this website does not collect personal details. The only thing it keeps is your list of favourite designs, stored in this browser.</p>
        <p><button type="button" class="btn btn--ghost" data-clear-device>Delete favourites from this device</button></p>
        <p class="small muted">Details you send through Google Forms or WhatsApp are handled as described in our <a href="/privacy">privacy information</a>. To ask us to delete them, <a href="/contact">contact us</a>.</p>
        <p class="small"><a href="/cookies">Cookies and storage settings</a></p>
      </div>
    </div></section>`,
    mount(root) {
      const summary = root.querySelector<HTMLElement>('[data-fav-summary]')!;
      const sync = () => {
        const n = favourites.list().length;
        summary.textContent = n ? `You have ${n} favourite${n > 1 ? 's' : ''} saved in this browser.` : 'You have not saved any favourites in this browser.';
      };
      sync();
      const off = favourites.subscribe(sync);
      root.querySelector('[data-clear-device]')?.addEventListener('click', () => {
        favourites.clear();
        notify('Favourites deleted from this device.');
      });
      revealIn(root);
      return off;
    },
  };
}
