import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { occasionTiles } from './sections';

export function occasionsView(): View {
  return {
    title: 'Occasions',
    description: 'Festivals and family celebrations in Mauritius that Enveloped designs interactive invitations and wishes for.',
    html: `<section class="page-head">
      <div class="container">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Occasions</span></nav>
        <h1>Occasions</h1>
        <p class="lead">Festivals and family celebrations in Mauritius. Some have designs today; for others we can discuss a custom design.</p>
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
