import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/hero.css';
import './styles/pages.css';
import './styles/motion.css';
import './hero-v7/envelope.css';
import './hero-v7/opening.css';
import './hero-v7/marquee.css';
import './styles/integration.css';
import './styles/catalogue.css';
import './styles/studio.css';

import { CONTACT, missingSettings } from './config/contact';
import { initMotion, revealIn } from './lib/motion';
import { closeDialog } from './lib/dialog';
import { Router } from './lib/router';
import { setRouter } from './state';
import { footerHtml, syncFooter } from './ui/footer';
import { headerHtml, updateFavCount, updateHeader } from './ui/header';
import { initFavouriteButtons, syncFavouriteButtons } from './ui/favourite-buttons';
import { favourites } from './state';
import { accountProfileView, accountProjectView, accountSavedView, accountSettingsView, accountView } from './views/account';
import { ownerSettingsView } from './views/owner';
import { ownerProjectView, ownerProjectsView } from './views/owner-projects';
import { signInView } from './views/sign-in';
import { accountState, hasStoredSession, startAccount, subscribeAccount } from './account/session';
import { refreshPublicSettings } from './config/public-settings';
import { catalogueView } from './views/catalogue';
import { contactView } from './views/contact';
import { customView } from './views/custom';
import { detailView } from './views/detail';
import { favouritesView } from './views/favourites';
import { homeView } from './views/home';
import { howView } from './views/how';
import { notFoundView } from './views/not-found';
import { occasionsView } from './views/occasions';
import { cookiesView, privacyView, refundsView, termsView } from './views/policies';


function startSite(): void {
  const app = document.getElementById('app')!;
  app.innerHTML = `${headerHtml()}<main id="main" tabindex="-1"></main>${footerHtml()}`;
  const main = document.getElementById('main')!;

  initMotion();
  initFavouriteButtons();
  favourites.subscribe(updateFavCount);
  syncFooter();

  // Header menu drawer (native <dialog>: focus stays inside, Escape closes, focus returns to the menu button).
  const menu = document.getElementById('site-menu') as HTMLDialogElement;
  document.querySelector('[data-open-menu]')?.addEventListener('click', () => menu.showModal());
  menu.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t.closest('a[href]')) { menu.close(); return; } // navigation: close at once so the page change is seen
    if (t === menu || t.closest('[data-close-dialog]')) closeDialog(menu);
  });
  // Escape also closes with the exit animation.
  document.addEventListener('cancel', (e) => {
    const d = e.target;
    if (d instanceof HTMLDialogElement) { e.preventDefault(); closeDialog(d); }
  }, true);
  // Header gains a hairline once the page scrolls under it.
  const header = document.querySelector<HTMLElement>('[data-header]');
  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 4);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  document.querySelector('[data-to-top]')?.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: document.documentElement.dataset.motion === 'reduce' ? 'instant' : 'smooth' });
    main.focus({ preventScroll: true });
  });

  const router = new Router({
    root: main,
    routes: [
      { pattern: /^\/$/, view: homeView },
      { pattern: /^\/templates$/, view: catalogueView },
      { pattern: /^\/templates\/([a-z0-9-]+)$/, keys: ['slug'], view: detailView },
      { pattern: /^\/occasions$/, view: occasionsView },
      { pattern: /^\/custom$/, view: customView },
      { pattern: /^\/how-it-works$/, view: howView },
      { pattern: /^\/favourites$/, view: favouritesView },
      { pattern: /^\/account$/, view: accountView },
      { pattern: /^\/account\/saved$/, view: accountSavedView },
      { pattern: /^\/account\/settings$/, view: accountSettingsView },
      { pattern: /^\/account\/profile$/, view: accountProfileView },
      { pattern: /^\/account\/sign-in$/, view: signInView },
      { pattern: /^\/account\/owner$/, view: ownerProjectsView },
      { pattern: /^\/account\/owner\/settings$/, view: ownerSettingsView },
      { pattern: /^\/account\/owner\/projects\/(new|[0-9a-f-]{36})$/, keys: ['id'], view: ownerProjectView },
      { pattern: /^\/account\/invitations\/([a-z0-9-]+)$/, keys: ['id'], view: accountProjectView },
      { pattern: /^\/contact$/, view: contactView },
      { pattern: /^\/privacy$/, view: privacyView },
      { pattern: /^\/terms$/, view: termsView },
      { pattern: /^\/refunds$/, view: refundsView },
      { pattern: /^\/cookies$/, view: cookiesView },
    ],
    notFound: notFoundView,
    beforeRender() {
      document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
    },
    afterRender(ctx) {
      // Account pages need the account layer; other pages load it only if this browser has a saved session.
      if (ctx.path.startsWith('/account')) void startAccount();
      updateHeader(ctx.path);
      syncFavouriteButtons();
      revealIn(main);
    },
  });
  setRouter(router);
  // Redraw account pages when the sign-in state or profile changes (the sign-in page manages its own form).
  let shown = '';
  const signature = () => { const a = accountState(); return `${a.status}|${JSON.stringify(a.profile)}`; };
  shown = signature();
  subscribeAccount(() => {
    const now = signature();
    if (now === shown) return;
    shown = now;
    const path = location.pathname;
    if (path.startsWith('/account') && path !== '/account/sign-in' && !path.startsWith('/account/owner')) router.refresh();
  });
  router.start();
  if (hasStoredSession()) void startAccount();
  // Owner-managed public values (WhatsApp, survey links, public email), when accounts are configured.
  void refreshPublicSettings();
  document.documentElement.classList.add('app-ready');
}

// Localhost review: on a PC the dev server shows the site in a 384 × 832 mobile frame by default (development only;
// the production build always boots the site directly).
if (import.meta.env.DEV) {
  // Review demonstration for the account studio (/account?demo=1): sample data, development server only.
  const [{ DEMO }, { registerDemo }] = await Promise.all([import('./account/demo-data'), import('./account/source')]);
  registerDemo(DEMO);
  const shell = await import('./dev/preview-shell');
  await import('./dev/preview-shell.css');
  if (shell.shouldShowFrame()) shell.mountFrame();
  else {
    startSite();
    if (shell.isFramed()) shell.mirrorToParent(); else shell.mountDesktopToggle();
  }
} else {
  startSite();
}

if (import.meta.env.DEV) {
  const missing = missingSettings(CONTACT);
  if (missing.length) console.info(`[Enveloped] Contact settings not configured: ${missing.join(', ')} (see website/.env.example)`);
}

