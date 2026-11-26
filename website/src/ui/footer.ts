import { brandLogo } from './brand';

const GROUPS: { title: string; links: [string, string][] }[] = [
  { title: 'Browse', links: [['/templates', 'Templates'], ['/occasions', 'Occasions'], ['/custom', 'Custom request']] },
  { title: 'Help', links: [['/how-it-works', 'How it works'], ['/how-it-works#faq', 'Questions'], ['/contact', 'Contact']] },
  { title: 'Your account', links: [['/account', 'Account'], ['/favourites', 'Saved designs']] },
  { title: 'Policies', links: [['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/refunds', 'Refunds and cancellations'], ['/cookies', 'Cookies and storage']] },
];

export function footerHtml(): string {
  return `<footer class="site-footer">
    <div class="container site-footer__inner">
      <div class="site-footer__brand">
        <a href="/" aria-label="Enveloped home">${brandLogo('lg', 'light')}</a>
        <p class="brand-signature">Every wish has a world inside.</p><p>Interactive 3D invitations and greetings for celebrations in Mauritius.</p>
      </div>
      <div class="site-footer__groups">
        ${GROUPS.map((g) => `<details class="site-footer__group" data-footer-group>
          <summary>${g.title}</summary>
          <ul>${g.links.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul>
        </details>`).join('')}
      </div>
    </div>
    <div class="container site-footer__base">
      <p>© ${new Date().getFullYear()} Enveloped${import.meta.env.DEV ? ' · review build' : ''}</p>
      <a href="#main" data-to-top>Back to top</a>
    </div>
  </footer>`;
}

/** Footer groups are collapsible on phones and always open on wider screens. */
export function syncFooter(): void {
  const wide = matchMedia('(min-width: 860px)');
  const apply = () => document.querySelectorAll<HTMLDetailsElement>('[data-footer-group]').forEach((d) => {
    d.open = wide.matches;
    // On wide screens the headings are plain labels, not toggles.
    const sum = d.querySelector('summary');
    if (sum) { if (wide.matches) sum.setAttribute('tabindex', '-1'); else sum.removeAttribute('tabindex'); }
  });
  apply();
  wide.addEventListener('change', apply);
}

