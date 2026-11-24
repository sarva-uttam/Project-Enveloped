import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { faqSection, personaliseSection, stepsSection, whatsappBand } from './sections';

export function howView(): View {
  return {
    title: 'How it works',
    description: 'How ordering a personalised interactive invitation from Enveloped works: choose, tell us, agree a quote, review.',
    html: `<section class="page-head">
      <div class="container">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">How it works</span></nav>
        <h1>How it works</h1>
        <p class="lead">An Enveloped invitation is a small interactive 3D experience. Your guests open it from a link on their phone, follow a short guided journey and find your message inside.</p>
      </div>
    </section>
    ${stepsSection({ heading: 'Ordering, step by step' })}
    ${personaliseSection()}
    ${faqSection({ id: 'faq' })}
    ${whatsappBand()}`,
    mount: (root) => revealIn(root),
  };
}
