import type { View } from '../lib/router';
import { ICON } from '../ui/icons';

export function notFoundView(): View {
  return {
    title: 'Page not found',
    description: 'This page could not be found.',
    html: `<section class="section"><div class="container container--narrow center not-found">
      <div class="empty__art" aria-hidden="true">${ICON.envelope}</div>
      <h1>This envelope is empty</h1>
      <p class="lead">We could not find that page. It may have moved, or the link may be incomplete.</p>
      <div class="empty__actions">
        <a class="btn btn--primary" href="/templates">Browse templates</a>
        <a class="btn btn--ghost" href="/">Go to the homepage</a>
      </div>
    </div></section>`,
  };
}

