import { OCCASIONS, countByOccasion, TEMPLATES } from '../content/catalogue';
import { esc } from '../lib/dom';
import { brandLogo } from './brand';
import { ICON, OCCASION_ICON } from './icons';
import { favourites } from '../state';

const NAV = [
  { href: '/templates', label: 'Templates', match: /^\/templates/ },
  { href: '/occasions', label: 'Occasions', match: /^\/occasions/ },
  { href: '/custom', label: 'Custom request', match: /^\/custom/ },
  { href: '/how-it-works', label: 'How it works', match: /^\/how-it-works/ },
  { href: '/contact', label: 'Contact', match: /^\/contact/ },
];

export function headerHtml(): string {
  return `<a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header" data-header>
    <div class="container site-header__bar">
      <button type="button" class="icon-btn site-header__menu" data-open-menu aria-haspopup="dialog" aria-controls="site-menu" aria-label="Open menu">${ICON.menu}</button>
      <a class="site-header__logo" href="/" aria-label="Enveloped home">${brandLogo('sm')}</a>
      <nav class="site-nav" aria-label="Main">
        <ul>${NAV.map((n) => `<li><a href="${n.href}" data-nav="${n.href}">${esc(n.label)}</a></li>`).join('')}</ul>
      </nav>
      <div class="site-header__actions">
        <a class="icon-btn site-header__fav" href="/favourites" aria-label="Favourites" data-nav="/favourites">${ICON.heart}<span class="count-dot" data-fav-count hidden></span></a>
        <a class="icon-btn" href="/account" aria-label="Account" data-nav="/account">${ICON.user}</a>
        <a class="btn btn--primary btn--sm site-header__cta" href="/templates">Browse templates</a>
      </div>
    </div>
  </header>
  <dialog class="drawer" id="site-menu" aria-label="Menu">
    <div class="drawer__head">
      ${brandLogo('sm')}
      <button type="button" class="icon-btn" data-close-dialog aria-label="Close menu">${ICON.close}</button>
    </div>
    <nav class="drawer__nav" aria-label="Menu">
      <a class="drawer__big" href="/templates">Browse templates ${ICON.arrowRight}</a>
      <details class="drawer__group" open>
        <summary>Occasions</summary>
        <ul>${OCCASIONS.map((o) => {
          const n = countByOccasion(TEMPLATES, o.slug);
          return `<li><a href="/templates?occasion=${o.slug}"><span class="drawer__icon">${OCCASION_ICON[o.slug] ?? ''}</span>${esc(o.name)}<span class="drawer__count">${n ? `${n}` : 'Soon'}</span></a></li>`;
        }).join('')}</ul>
      </details>
      <ul class="drawer__links">
        <li><a href="/custom">Custom request</a></li>
        <li><a href="/how-it-works">How it works</a></li>
        <li><a href="/favourites">Favourites</a></li>
        <li><a href="/account">Account</a></li>
        <li><a href="/contact">Contact</a></li>
      </ul>
    </nav>
  </dialog>`;
}

export function updateHeader(path: string): void {
  document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((a) => {
    const nav = NAV.find((n) => n.href === a.dataset.nav);
    const active = nav ? nav.match.test(path) : a.dataset.nav === path;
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
  link?.setAttribute('aria-label', n ? `Favourites (${n} saved on this device)` : 'Favourites');
}
