import { OCCASIONS, countByOccasion, TEMPLATES } from '../content/catalogue';
import { esc } from '../lib/dom';
import { brandLogo } from './brand';
import { ICON, OCCASION_ICON } from './icons';
import { favourites } from '../state';

const NAV = [
  { href: '/templates', label: 'Templates', match: /^\/templates/ },
  { href: '/custom', label: 'Custom request', match: /^\/custom/ },
  { href: '/how-it-works', label: 'How it works', match: /^\/how-it-works/ },
  { href: '/contact', label: 'Contact', match: /^\/contact/ },
];

/** Occasions that have at least one design ready to order. Concepts stay discoverable through /occasions. */
function readyOccasions() {
  return OCCASIONS.filter((o) => TEMPLATES.some((t) => t.occasion === o.slug && t.availability === 'available'));
}

export function headerHtml(): string {
  const ready = readyOccasions();
  const conceptOccasions = OCCASIONS.filter((o) => !ready.includes(o) && countByOccasion(TEMPLATES, o.slug) > 0).length;
  return `<a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header" data-header>
    <div class="container site-header__bar">
      <button type="button" class="icon-btn site-header__menu" data-open-menu aria-haspopup="dialog" aria-controls="site-menu" aria-label="Open menu" data-tip="Menu" data-tip-align="start">${ICON.menu}</button>
      <a class="site-header__logo" href="/" aria-label="Enveloped home">${brandLogo('sm')}</a>
      <nav class="site-nav" aria-label="Main">
        <ul>${NAV.map((n) => `<li><a href="${n.href}" data-nav="${n.href}">${esc(n.label)}</a></li>`).join('')}</ul>
      </nav>
      <div class="site-header__actions">
        <a class="icon-btn site-header__account" href="/account" aria-label="Account" data-tip="Account" data-nav="/account">${ICON.user}</a>
        <a class="saved-link site-header__fav" href="/favourites" aria-label="Saved designs" data-nav="/favourites" data-saved-target>${ICON.heart}<span class="saved-link__label">Saved</span><span class="count-dot" data-fav-count hidden></span></a>
        <a class="btn btn--primary btn--sm site-header__cta" href="/templates">Browse templates</a>
      </div>
    </div>
  </header>
  <dialog class="drawer" id="site-menu" aria-label="Menu">
    <div class="drawer__head">
      ${brandLogo('sm')}
      <button type="button" class="icon-btn" data-close-dialog aria-label="Close menu" data-tip="Close" data-tip-align="end">${ICON.close}</button>
    </div>
    <nav class="drawer__nav" aria-label="Menu">
      <ul class="drawer__main">
        <li><a href="/templates"><span>Templates</span>${ICON.arrowRight}</a></li>
        <li><a href="/custom"><span>Custom request</span>${ICON.arrowRight}</a></li>
        <li><a href="/how-it-works"><span>How it works</span>${ICON.arrowRight}</a></li>
        <li><a href="/favourites"><span>Saved designs</span><span class="count-dot count-dot--inline" data-fav-count hidden></span></a></li>
        <li><a href="/account"><span>Account</span>${ICON.arrowRight}</a></li>
      </ul>
      <p class="drawer__label">Ready to personalise</p>
      <ul class="drawer__occasions">${ready.map((o) => {
        const n = TEMPLATES.filter((t) => t.occasion === o.slug && t.availability === 'available').length;
        return `<li><a href="/templates?occasion=${o.slug}"><span class="drawer__icon">${OCCASION_ICON[o.slug] ?? ''}</span><span>${esc(o.name)}</span><span class="drawer__count">${n} design${n > 1 ? 's' : ''}</span></a></li>`;
      }).join('')}</ul>
      <a class="drawer__more" href="/occasions">All occasions<span>${conceptOccasions} design concepts · annual, family and personal occasions</span></a>
      <div class="drawer__custom">
        <p>Celebrating something else?</p>
        <a class="btn btn--ghost btn--sm" href="/custom">Request a design</a>
      </div>
      <ul class="drawer__small">
        <li><a href="/contact">Contact</a></li>
        <li><a href="/privacy">Privacy</a></li>
      </ul>
    </nav>
  </dialog>`;
}

export function updateHeader(path: string): void {
  document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((a) => {
    const nav = NAV.find((n) => n.href === a.dataset.nav);
    const active = nav ? nav.match.test(path) : a.dataset.nav === path || (a.dataset.nav === '/account' && path.startsWith('/account/'));
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  updateFavCount();
}

export function updateFavCount(): void {
  const n = favourites.list().length;
  document.querySelectorAll<HTMLElement>('[data-fav-count]').forEach((el) => {
    el.hidden = n === 0;
    el.textContent = n ? String(n) : '';
  });
  const link = document.querySelector('.site-header__fav');
  link?.setAttribute('aria-label', n ? `Saved designs (${n})` : 'Saved designs');
}

