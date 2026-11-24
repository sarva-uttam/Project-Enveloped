import { TEMPLATES } from '../content/catalogue';
import { SITE } from '../content/site';
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { customRequestCard, templateCard } from '../ui/card';
import { ICON } from '../ui/icons';
import { favourites } from '../state';
import { customBand, faqSection, occasionTiles, personaliseSection, stepsSection, whatsappBand } from './sections';

/** The hero's animated feature: an envelope opens and a portrait invitation rises out of it. */
function heroArt(): string {
  return `<div class="hero-art" aria-hidden="true" data-hero-art>
    <div class="hero-art__glow"></div>
    <div class="hero-art__stage">
      <div class="hero-env">
        <div class="hero-env__back"></div>
        <div class="hero-card">
          <img src="/images/templates/christmas-magic-card-400.webp" alt="" width="400" height="560" decoding="async" fetchpriority="high">
          <span class="hero-card__label">Christmas Magic · still preview</span>
        </div>
        <div class="hero-env__front"></div>
        <div class="hero-env__flap"></div>
        <span class="hero-env__seal">${ICON.sparkle}</span>
      </div>
    </div>
  </div>`;
}

export function homeView(): View {
  const featured = TEMPLATES.filter((t) => t.featured);
  return {
    title: '',
    description: SITE.description,
    html: `
    <section class="hero">
      <div class="container hero__inner">
        <div class="hero__text">
          <p class="eyebrow hero__eyebrow">Interactive invitations and wishes</p>
          <h1 class="hero__title">Personalised <span class="accent">3D invitations</span> and wishes your guests open through a link</h1>
          <p class="hero__lead">Guests tap your link and step into a small animated world on their phone — then find your message inside. Made for festivals and family celebrations in Mauritius.</p>
          <div class="hero__actions">
            <a class="btn btn--primary btn--lg" href="/templates">Browse templates ${ICON.arrowRight}</a>
            <a class="btn btn--ghost btn--lg" href="/custom">Custom request</a>
          </div>
          <p class="hero__note small">No account needed to browse or enquire.</p>
        </div>
        ${heroArt()}
      </div>
    </section>

    <section class="section section--compact" aria-labelledby="occasions-title">
      <div class="container">
        <div class="section__head section__head--row" data-reveal>
          <h2 id="occasions-title">Browse by occasion</h2>
          <a class="text-link" href="/occasions">All occasions ${ICON.arrowRight}</a>
        </div>
        ${occasionTiles()}
      </div>
    </section>

    <section class="section section--tint" aria-labelledby="featured-title">
      <div class="container">
        <div class="section__head section__head--row" data-reveal>
          <div>
            <h2 id="featured-title">From the collection</h2>
            <p class="lead">One design ready today, more in the making. Previews here are still images.</p>
          </div>
          <a class="text-link" href="/templates">See all templates ${ICON.arrowRight}</a>
        </div>
        <div class="card-grid card-grid--featured" data-stagger>${featured.map((t) => templateCard(t, favourites.has(t.slug))).join('')}${customRequestCard()}</div>
      </div>
    </section>

    ${stepsSection({ id: 'how-it-works', link: true })}
    ${personaliseSection()}
    ${customBand()}
    ${whatsappBand()}
    ${faqSection({ limit: 5, id: 'faq' })}
    `,
    mount(root) {
      revealIn(root);
      const art = root.querySelector<HTMLElement>('[data-hero-art]');
      if (!art) return;
      // Play the opening once, then pause the idle float whenever the hero is off-screen.
      requestAnimationFrame(() => art.classList.add('is-open'));
      if (!('IntersectionObserver' in window)) return;
      const io = new IntersectionObserver(([e]) => art.classList.toggle('is-paused', !e.isIntersecting));
      io.observe(art);
      return () => io.disconnect();
    },
  };
}
