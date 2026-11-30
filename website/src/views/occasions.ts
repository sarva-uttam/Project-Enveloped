import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { occasionTiles } from './sections';

export function occasionsView(): View {
  return {
    title: 'Occasions',
    description: 'Annual celebrations, family occasions and personal messages that Enveloped designs interactive invitations and wishes for.',
    html: `<section class="page-head">
      <div class="container">
        <h1>Occasions</h1>
        <p class="lead">Annual celebrations first, then personal and family occasions, then messages without an event. Christmas Magic is ready to personalise; every other occasion has a design concept shown with its cover artwork.</p>
      </div>
    </section>
    <section class="section section--flush"><div class="container">${occasionTiles()}</div></section>
    <section class="section"><div class="container container--narrow center" data-reveal>
      <h2>Celebrating something else?</h2>
      <p>Tell us about your occasion and we will see what we can make.</p>
      <a class="btn btn--primary" href="/custom">Request a custom design</a>
    </div></section>`,
    mount: (root) => revealIn(root),
  };
}

