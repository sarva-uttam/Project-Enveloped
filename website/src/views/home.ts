import { SITE } from '../content/site';
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { bindEnquiryButtons } from '../ui/enquiry';
import { ICON } from '../ui/icons';
import { heroStage, mountHero } from './hero';
import { anatomySection, celebrationsSection, collectionRail, enquiryFinale, faqSection, mountAnatomy, mountStory, storySection, trailSection } from './sections';

export function homeView(): View {
  return {
    title: '',
    description: SITE.description,
    html: `
    <section class="hero" aria-labelledby="hero-title">
      <div class="container hero__inner">
        <div class="hero__text">
          <p class="eyebrow">Celebrations in Mauritius</p>
          <h1 class="hero__title" id="hero-title">Make your invitation <em>an experience.</em></h1>
          <p class="hero__lead">Personalised 3D invitations and wishes, opened through a simple link.</p>
          <div class="hero__actions">
            <a class="btn btn--primary btn--lg" href="/templates">Browse templates ${ICON.arrowRight}</a>
            <a class="hero__alt text-link" href="/custom">Or ask for a custom design ${ICON.arrowRight}</a>
          </div>
        </div>
        ${heroStage()}
      </div>
    </section>
    ${collectionRail()}
    ${storySection()}
    ${anatomySection()}
    ${trailSection({ id: 'how-it-works', link: true })}
    ${celebrationsSection()}
    ${enquiryFinale()}
    ${faqSection({ limit: 4, id: 'faq' })}
    `,
    mount(root) {
      revealIn(root);
      mountStory(root);
      mountAnatomy(root);
      bindEnquiryButtons(root, () => ({ templateName: null }));
      return mountHero(root);
    },
  };
}
