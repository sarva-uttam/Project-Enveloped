import { SITE } from '../content/site';
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { bindEnquiryButtons } from '../ui/enquiry';
import { ICON } from '../ui/icons';
import { envelopeHtml } from '../hero-v7/envelope';
import { mountOpening } from '../hero-v7/opening';
import { marqueeHtml, mountMarquee } from '../hero-v7/marquee';
import { comingUpSection } from './upcoming';
import { anatomySection, collectionRail, enquiryBand, faqSection, guestSection, mountAnatomy, mountCollection, mountStory, storySection, trailSection } from './sections';

export function homeView(): View {
  return {
    title: '',
    description: SITE.description,
    html: `
<section class="hero hx7" aria-labelledby="hero-title" data-hx7>
    <div class="container hx7__inner">
      <div class="hero__text">
        <h1 class="hero__title" id="hero-title">Make your invitation <em>an experience.</em></h1>
      </div>
      <div class="hx7__stage" data-hx7-stage aria-hidden="true">
        <div class="hx7__shadow" data-hx7-shadow></div>
        ${envelopeHtml()}
        <div class="hx7__sparks" data-hx7-sparks>${'<i></i>'.repeat(22)}</div>
      </div>
      <p class="hx7__caption" data-hx7-caption>A little world. A special celebration.</p>
      <div class="hx7__actions" data-hx7-actions>
        <span class="hx7__landing" data-hx7-landing aria-hidden="true"></span>
        <a class="btn btn--primary btn--lg" href="/templates">Browse templates ${ICON.arrowRight}</a>
        <a class="hero__alt text-link" href="/custom">Or ask for a custom design ${ICON.arrowRight}</a>
      </div>
    </div>
  </section>
  ${marqueeHtml()}
    ${comingUpSection()}
    ${collectionRail()}
    ${storySection()}
    ${anatomySection()}
    ${trailSection({ id: 'how-it-works', link: true })}
    ${guestSection()}
    ${enquiryBand()}
    ${faqSection({ only: ['labels', 'cost', 'revisions', 'hosting'], id: 'faq' })}
    `,
    mount(root) {
      revealIn(root);
      mountStory(root);
      mountAnatomy(root);
      bindEnquiryButtons(root, () => ({ templateName: null }));
      const offRail = mountCollection(root);
      root.classList.add('hx7-main');
      const hero = root.querySelector<HTMLElement>('[data-hx7]')!;
      const opening = mountOpening(hero, { below: Array.from(root.children).filter((el) => el !== hero) as HTMLElement[] });
      const marquee = mountMarquee(root.querySelector<HTMLElement>('[data-mq]')!);
      return () => { offRail(); opening.destroy(); marquee.destroy(); root.classList.remove('hx7-main'); };
    },
  };
}

