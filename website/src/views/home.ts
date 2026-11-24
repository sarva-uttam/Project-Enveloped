import { SITE } from '../content/site';
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { bindEnquiryButtons } from '../ui/enquiry';
import { ICON } from '../ui/icons';
import { heroStage, mountHero } from './hero';
import { anatomySection, collectionRail, enquiryBand, faqSection, guestSection, mountAnatomy, mountCollection, mountStory, occasionStrip, storySection, trailSection } from './sections';

export function homeView(): View {
  return {
    title: '',
    description: SITE.description,
    html: `
    <section class="hero" aria-labelledby="hero-title">
      <div class="container hero__inner">
        <div class="hero__text">
          <p class="eyebrow">Personalised invitations and wishes</p>
          <h1 class="hero__title" id="hero-title">Make your invitation <em>an experience.</em></h1>
          <p class="hero__lead">Interactive 3D invitations for celebrations in Mauritius, opened through a simple link.</p>
          <div class="hero__actions">
            <a class="btn btn--primary btn--lg" href="/templates">Browse templates ${ICON.arrowRight}</a>
            <a class="hero__alt text-link" href="/custom">Or ask for a custom design ${ICON.arrowRight}</a>
          </div>
        </div>
        ${heroStage()}
      </div>
      ${occasionStrip()}
    </section>
    ${collectionRail()}
    ${storySection()}
    ${anatomySection()}
    ${trailSection({ id: 'how-it-works', link: true })}
    ${guestSection()}
    ${enquiryBand()}
    ${faqSection({ only: ['cost', 'time', 'change', 'account'], id: 'faq' })}
    `,
    mount(root) {
      revealIn(root);
      mountStory(root);
      mountAnatomy(root);
      bindEnquiryButtons(root, () => ({ templateName: null }));
      const offRail = mountCollection(root);
      const offHero = mountHero(root);
      return () => { offRail(); offHero(); };
    },
  };
}
