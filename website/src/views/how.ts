import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { bindEnquiryButtons } from '../ui/enquiry';
import { anatomySection, enquiryBand, faqSection, guestSection, mountAnatomy, mountStory, storySection, trailSection } from './sections';

export function howView(): View {
  return {
    title: 'How it works',
    description: 'How ordering a personalised interactive invitation from Enveloped works: choose, tell us, agree a quote, review.',
    html: `<section class="page-head">
      <div class="container">
        <h1>How it works</h1>
        <p class="lead">Your guests open a link on their phone, follow a short guided journey and find your message inside.</p>
      </div>
    </section>
    ${trailSection({ heading: 'Ordering, step by step' })}
    ${storySection()}
    ${anatomySection()}
    ${guestSection()}
    ${faqSection({ id: 'faq' })}
    ${enquiryBand()}`,
    mount(root) {
      revealIn(root);
      const offStory = mountStory(root);
      const offAnatomy = mountAnatomy(root);
      bindEnquiryButtons(root, () => ({ templateName: null }));
      return () => { offStory(); offAnatomy(); };
    },
  };
}

