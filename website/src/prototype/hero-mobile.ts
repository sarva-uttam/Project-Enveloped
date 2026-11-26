// Development-only prototype: the new hero scene placed in the real home-page opening (header, occasions, collection).
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/layout.css';
import '../styles/components.css';
import '../styles/hero.css';
import '../styles/pages.css';
import '../hero-scene/scene.css';
import '../hero-scene/hero-section.css';
import { headerHtml } from '../ui/header';
import { ICON } from '../ui/icons';
import { collectionRail, occasionStrip } from '../views/sections';
import { sceneHtml } from '../hero-scene/scene';
import { mountHeroScene } from '../hero-scene/mount';

document.getElementById('app')!.innerHTML = `${headerHtml()}<main id="main">
  <section class="hero hero--scene" aria-labelledby="hero-title">
    <div class="container hero__inner">
      <div class="hero__text">
        <h1 class="hero__title" id="hero-title">Make your invitation <em>an experience.</em></h1>
        <p class="hero__lead">Interactive 3D invitations for celebrations in Mauritius, opened through a simple link.</p>
      </div>
      <div class="hero__scene">${sceneHtml()}</div>
      <div class="hero__actions">
        <a class="btn btn--primary btn--lg" href="/templates">Browse templates ${ICON.arrowRight}</a>
        <a class="hero__alt text-link" href="/custom">Or ask for a custom design ${ICON.arrowRight}</a>
      </div>
    </div>
    ${occasionStrip()}
  </section>
  ${collectionRail()}
</main>`;
const { controller } = mountHeroScene(document);
(window as unknown as { heroScene: unknown }).heroScene = controller;

